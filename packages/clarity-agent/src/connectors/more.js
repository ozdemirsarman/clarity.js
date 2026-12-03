// @clarity-js/agent — the second wave of asset connectors, each written against its service's published API (the
// docs URL is on each one). Same shape as adapters.js: generate(req, ctx) → { files: [{ url | bytes, ext }], usd?, meta? }.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { client, waitFor, b64, form, extOf, ConnectorError } from './http.js';
import { sizeOf, unknown, fixed, findFiles } from './adapters.js';

const ratioOf = (aspect, pairs) => pairs[aspect] ?? Object.values(pairs)[0];
const fail = (name, id, what, body) => { throw new ConnectorError(`${name}: ${what}.`, { connector: id, body }); };

// ── Runway: Gen-4.5 video, Gen-4 images, sound effects and music ─────────────────────────────
const runway = {
  id: 'runway', name: 'Runway (Gen-4.5 video, images, sound, music)', kinds: ['video', 'image', 'sfx', 'music'], keyEnv: 'RUNWAYML_API_SECRET', docs: 'https://docs.dev.runwayml.com',
  models: { video: 'gen4.5', image: 'gen4_image_turbo', sfx: 'eleven_text_to_sound_v2', music: 'eleven_music_v2_5' }, version: '2024-11-06',
  estimate: (req) => req.kind === 'video' ? fixed(+(0.12 * Math.min(10, Math.max(2, Math.round(req.seconds ?? 5)))).toFixed(2), 'Gen-4.5: $0.12 a second') : req.kind === 'image' ? fixed(0.02, 'gen4_image_turbo: $0.02 an image') : unknown('Runway bills sound and music in credits'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.dev.runwayml.com/v1', api = client({ name: 'Runway', headers: { authorization: `Bearer ${key}`, 'x-runway-version': config.version ?? this.version }, fetchImpl, signal });
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];
    const body = req.kind === 'video' ? { model, promptText: req.prompt, ratio: req.aspect === '9:16' ? '720:1280' : '1280:720', duration: Math.min(10, Math.max(2, Math.round(req.seconds ?? 5))) }
      : req.kind === 'image' ? { model, promptText: req.prompt, ratio: ratioOf(req.aspect, { '16:9': '1920:1080', '9:16': '1080:1920', '1:1': '1024:1024', '4:3': '1440:1080', '3:4': '1080:1440' }) }
      : { model, promptText: req.prompt, ...(req.seconds ? { duration: req.kind === 'sfx' ? Math.min(30, Math.max(0.5, req.seconds)) : req.seconds } : {}) };
    const path_ = { video: 'text_to_video', image: 'text_to_image', sfx: 'sound_effect', music: 'text_to_music' }[req.kind];
    const sent = await api.post(`${base}/${path_}`, { ...body, ...(req.options ?? {}) });
    if (!sent?.id) fail('Runway', 'runway', 'no task came back', sent);
    const task = await waitFor(async () => { const t = await api.get(`${base}/tasks/${encodeURIComponent(sent.id)}`); if (t.status === 'SUCCEEDED') return t; if (['FAILED', 'CANCELLED'].includes(t.status)) fail('Runway', 'runway', `the task ${t.status.toLowerCase()}${t.failure ? `: ${t.failure}` : ''}`, t); return undefined; }, { every: 3000, signal, onProgress });
    const ext = { video: 'mp4', image: 'png', sfx: 'mp3', music: 'mp3' }[req.kind];
    return { files: (task.output ?? []).map((url) => ({ url, ext: extOf(url, ext) })), meta: { task: sent.id, model } };
  },
};

// ── Luma: Ray video, Photon images ───────────────────────────────────────────────────────────
const luma = {
  id: 'luma', name: 'Luma (Ray video, Photon images)', kinds: ['video', 'image'], keyEnv: 'LUMAAI_API_KEY', docs: 'https://docs.lumalabs.ai', models: { video: 'ray-2', image: 'photon-1' },
  estimate: () => unknown('Luma bills each generation by model, length and resolution'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.lumalabs.ai/dream-machine/v1', api = client({ name: 'Luma', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];
    const aspect = ['1:1', '16:9', '9:16', '4:3', '3:4', '21:9', '9:21'].includes(req.aspect) ? req.aspect : '16:9';
    const sent = await api.post(`${base}/generations/${req.kind === 'video' ? 'video' : 'image'}`, { model, prompt: req.prompt, aspect_ratio: aspect, ...(req.kind === 'video' ? { duration: (req.seconds ?? 5) > 6 ? '9s' : '5s' } : {}), ...(req.options ?? {}) });
    if (!sent?.id) fail('Luma', 'luma', 'no generation came back', sent);
    const g = await waitFor(async () => { const r = await api.get(`${base}/generations/${encodeURIComponent(sent.id)}`); if (r.state === 'completed') return r; if (r.state === 'failed') fail('Luma', 'luma', `the generation failed${r.failure_reason ? `: ${r.failure_reason}` : ''}`, r); return undefined; }, { every: 3000, signal, onProgress });
    const url = req.kind === 'video' ? g.assets?.video : g.assets?.image;
    if (!url) fail('Luma', 'luma', 'the generation finished with no file', g);
    return { files: [{ url, ext: extOf(url, req.kind === 'video' ? 'mp4' : 'jpg') }], meta: { generation: sent.id, model } };
  },
};

// ── Leonardo.ai ──────────────────────────────────────────────────────────────────────────────
const leonardo = {
  id: 'leonardo', name: 'Leonardo.ai (images)', kinds: ['image', 'sprite', 'texture'], keyEnv: 'LEONARDO_API_KEY', docs: 'https://docs.leonardo.ai', models: { image: '6bef9f1b-29cb-40c7-b9df-32b51c1f67d3' },
  estimate: () => unknown('Leonardo bills in API credits by size, model and features'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://cloud.leonardo.ai/api/rest/v1', api = client({ name: 'Leonardo', headers: { authorization: `Bearer ${key}`, accept: 'application/json' }, fetchImpl, signal });
    const [w, h] = sizeOf(req.aspect).map((n) => Math.round(n / 2 / 8) * 8);   // 768x512 and the like: Leonardo's sizes go in steps of 8
    const sent = await api.post(`${base}/generations`, { prompt: req.prompt, modelId: req.model ?? config.model ?? this.models.image, width: w, height: h, num_images: 1, ...(req.negative ? { negative_prompt: req.negative } : {}), ...(req.options ?? {}) });
    const id = sent?.sdGenerationJob?.generationId;
    if (!id) fail('Leonardo', 'leonardo', 'no generation came back', sent);
    const g = await waitFor(async () => { const r = (await api.get(`${base}/generations/${encodeURIComponent(id)}`))?.generations_by_pk; if (r?.status === 'COMPLETE') return r; if (r?.status === 'FAILED') fail('Leonardo', 'leonardo', 'the generation failed', r); return undefined; }, { every: 2500, signal, onProgress });
    return { files: (g.generated_images ?? []).map((i) => ({ url: i.url, ext: extOf(i.url, 'jpg') })), meta: { generation: id } };
  },
};

// ── Runware: hundreds of models, one call ────────────────────────────────────────────────────
const runware = {
  id: 'runware', name: 'Runware (images, video by model id)', kinds: ['image', 'sprite', 'texture', 'video'], keyEnv: 'RUNWARE_API_KEY', docs: 'https://runware.ai/docs', models: { image: 'runware:101@1' },
  estimate: () => unknown('Runware bills each model at its own rate; the answer says what it cost'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.runware.ai/v1', api = client({ name: 'Runware', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];
    if (!model) fail('Runware', 'runware', `say which ${req.kind} model (model: "provider:id@version", from runware.ai/models)`);
    const taskUUID = randomUUID(), [w, h] = sizeOf(req.aspect).map((n) => Math.round(n / 64) * 64);
    const task = req.kind === 'video' ? { taskType: 'videoInference', taskUUID, positivePrompt: req.prompt, model, deliveryMethod: 'async', ...(req.seconds ? { duration: req.seconds } : {}) }
      : { taskType: 'imageInference', taskUUID, positivePrompt: req.prompt, model, width: w, height: h, numberResults: 1, outputType: 'URL', includeCost: true, ...(req.negative ? { negativePrompt: req.negative } : {}) };
    const first = await api.post(base, [{ ...task, ...(req.options ?? {}) }]);
    if (first?.errors?.length) fail('Runware', 'runware', first.errors[0].message ?? 'the task was refused', first);
    const done = (r) => (r?.data ?? []).find((d) => d.taskUUID === taskUUID && (d.imageURL || d.videoURL || d.status === 'success'));
    let row = done(first);
    if (!row) row = await waitFor(async () => { const r = await api.post(base, [{ taskType: 'getResponse', taskUUID }]); if (r?.errors?.length) fail('Runware', 'runware', r.errors[0].message ?? 'the task failed', r); return done(r); }, { every: 3000, signal, onProgress });
    const url = row.imageURL ?? row.videoURL;
    return { files: [{ url, ext: extOf(url, req.kind === 'video' ? 'mp4' : 'jpg') }], usd: typeof row.cost === 'number' ? row.cost : null, meta: { task: taskUUID, model } };
  },
};

// ── WaveSpeedAI: a model id, its inputs, the result ──────────────────────────────────────────
const wavespeed = {
  id: 'wavespeed', name: 'WaveSpeedAI (any model by id)', kinds: ['image', 'sprite', 'texture', 'video', 'voice', 'sfx', 'music', 'model3d'], keyEnv: 'WAVESPEED_API_KEY', docs: 'https://wavespeed.ai/docs', models: { image: 'wavespeed-ai/z-image/turbo' },
  estimate: () => unknown('each WaveSpeed model page lists its price'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.wavespeed.ai/api/v3', api = client({ name: 'WaveSpeed', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];
    if (!model) fail('WaveSpeed', 'wavespeed', `say which ${req.kind} model (model: "owner/model/variant", from wavespeed.ai/models)`);
    // a submitted job may be billed even if the answer is lost: never resend it, only ask for its result again
    const sent = await api.post(`${base}/${String(model).replace(/^\//, '')}`, { prompt: req.prompt, ...(req.kind === 'image' || req.kind === 'sprite' || req.kind === 'texture' ? { size: sizeOf(req.aspect).join('*') } : {}), ...(req.seconds ? { duration: req.seconds } : {}), ...(req.refs?.[0] ? { image: req.refs[0] } : {}), ...(req.options ?? {}) });
    const id = sent?.data?.id ?? sent?.id;
    if (!id) fail('WaveSpeed', 'wavespeed', 'no prediction came back', sent);
    const r = await waitFor(async () => { const q = (await api.get(`${base}/predictions/${encodeURIComponent(id)}/result`))?.data ?? {}; if (q.status === 'completed') return q; if (q.status === 'failed') fail('WaveSpeed', 'wavespeed', `the prediction failed${q.error ? `: ${q.error}` : ''}`, q); return undefined; }, { every: 2000, signal, onProgress });
    const urls = (r.outputs ?? []).filter((u) => typeof u === 'string');
    if (!urls.length) fail('WaveSpeed', 'wavespeed', 'the prediction finished with no file', r);
    return { files: urls.map((u) => ({ url: u, ext: extOf(u, req.kind === 'video' ? 'mp4' : 'png') })), meta: { prediction: id, model } };
  },
};

// ── PixVerse: video ──────────────────────────────────────────────────────────────────────────
const pixverse = {
  id: 'pixverse', name: 'PixVerse (video)', kinds: ['video'], keyEnv: 'PIXVERSE_API_KEY', docs: 'https://docs.platform.pixverse.ai', models: { video: 'v6' },
  estimate: () => unknown('PixVerse bills in credits by model, length and quality'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://app-api.pixverse.ai/openapi/v2', trace = randomUUID();
    const api = client({ name: 'PixVerse', headers: { 'API-KEY': key, 'Ai-trace-id': trace }, fetchImpl, signal });
    const ok = (r) => { if (r?.ErrCode !== 0) fail('PixVerse', 'pixverse', `${r?.ErrCode ?? '?'} ${r?.ErrMsg ?? 'refused'} (trace ${trace})`, r); return r.Resp; };
    const sent = ok(await api.post(`${base}/video/text/generate`, { model: req.model ?? this.models.video, prompt: req.prompt, duration: Math.round(req.seconds ?? 5), quality: '720p', aspect_ratio: ['16:9', '9:16', '4:3', '3:4', '1:1'].includes(req.aspect) ? req.aspect : '16:9', ...(req.options ?? {}) }));
    const r = await waitFor(async () => { const q = ok(await api.get(`${base}/video/result/${encodeURIComponent(sent.video_id)}`)); if (q.status === 1 && q.url) return q; if (q.status === 7) fail('PixVerse', 'pixverse', 'the prompt did not pass moderation', q); if (q.status === 8) fail('PixVerse', 'pixverse', `the video failed (trace ${trace})`, q); return undefined; }, { every: 4000, signal, onProgress });
    return { files: [{ url: r.url, ext: 'mp4' }], meta: { video: sent.video_id } };
  },
};

// ── Atlas Cloud: image and video models from many companies, one key ─────────────────────────
const atlas = {
  id: 'atlas', name: 'Atlas Cloud (image and video by model id)', kinds: ['image', 'sprite', 'texture', 'video'], keyEnv: 'ATLASCLOUD_API_KEY', docs: 'https://www.atlascloud.ai/docs', models: { video: 'bytedance/seedance-2.0/text-to-video' },
  estimate: () => unknown('each Atlas Cloud model lists its price in its llms.txt'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.atlascloud.ai/api/v1/model', api = client({ name: 'Atlas Cloud', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];
    if (!model) fail('Atlas Cloud', 'atlas', `say which ${req.kind} model (model: "provider/model/task", from atlascloud.ai/models)`);
    const sent = await api.post(`${base}/${req.kind === 'video' ? 'generateVideo' : 'generateImage'}`, { model, prompt: req.prompt, ...(req.aspect ? { aspect_ratio: req.aspect } : {}), ...(req.seconds ? { duration: req.seconds } : {}), ...(req.options ?? {}) });
    const id = sent?.data?.id ?? sent?.data?.prediction_id;
    if (!id) fail('Atlas Cloud', 'atlas', 'no prediction came back', sent);
    const r = await waitFor(async () => { const q = (await api.get(`${base}/prediction/${encodeURIComponent(id)}`))?.data ?? {}; if (['completed', 'succeeded'].includes(q.status)) return q; if (q.status === 'failed') fail('Atlas Cloud', 'atlas', `the prediction failed${q.error ? `: ${q.error}` : ''}`, q); return undefined; }, { every: 3000, signal, onProgress });
    const urls = (r.outputs ?? []).filter((u) => typeof u === 'string');
    if (!urls.length) fail('Atlas Cloud', 'atlas', 'the prediction finished with no file', r);
    return { files: urls.map((u) => ({ url: u, ext: extOf(u, req.kind === 'video' ? 'mp4' : 'png') })), meta: { prediction: id, model } };
  },
};

// ── Ideogram: images with good lettering ─────────────────────────────────────────────────────
const ideogram = {
  id: 'ideogram', name: 'Ideogram (images, lettering)', kinds: ['image', 'texture'], keyEnv: 'IDEOGRAM_API_KEY', docs: 'https://developer.ideogram.ai/v2/api-reference/images/generate/auto', models: { image: 'auto' },
  estimate: () => unknown('Ideogram bills each model and speed at its own rate'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const base = config.baseUrl ?? 'https://api.ideogram.ai/v2/image/generate', api = client({ name: 'Ideogram', headers: { 'Api-Key': key }, fetchImpl, signal });
    const r = await api.post(`${base}/${req.model ?? config.model ?? this.models.image}`, form({ prompt: req.prompt, negative_prompt: req.negative, aspect_ratio: req.aspect ? req.aspect.replace(':', 'x') : undefined, ...(req.options ?? {}) }));
    const imgs = (r?.data ?? []).filter((d) => d.url);
    if (!imgs.length) fail('Ideogram', 'ideogram', r?.data?.length ? 'the image did not pass the safety check' : 'no image came back', r);
    return { files: imgs.map((d) => ({ url: d.url, ext: extOf(d.url, 'png') })) };   // the links expire: the generator downloads them at once
  },
};

// ── Krea: Flux, Krea's own and other image models ────────────────────────────────────────────
const krea = {
  id: 'krea', name: 'Krea (images)', kinds: ['image', 'texture', 'sprite'], keyEnv: 'KREA_API_TOKEN', docs: 'https://www.krea.ai/docs/developers', models: { image: 'bfl/flux-1-dev' },
  estimate: () => unknown('Krea bills each model in compute units'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.krea.ai', api = client({ name: 'Krea', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const [width, height] = req.aspect === '16:9' ? [1024, 576] : req.aspect === '9:16' ? [576, 1024] : [1024, 1024];
    const job = await api.post(`${base}/generate/image/${req.model ?? config.model ?? this.models.image}`, { prompt: req.prompt, width, height, ...(req.options ?? {}) });
    if (!job?.job_id) fail('Krea', 'krea', 'no job came back', job);
    const r = await waitFor(async () => { const j = await api.get(`${base}/jobs/${encodeURIComponent(job.job_id)}`); if (j.status === 'completed') return j; if (['failed', 'cancelled'].includes(j.status)) fail('Krea', 'krea', `the job ${j.status}`, j); return undefined; }, { every: 2000, signal, onProgress });
    return { files: (r.result?.urls ?? []).map((u) => ({ url: u, ext: extOf(u, 'png') })), meta: { job: job.job_id } };
  },
};

// ── Adobe Firefly ────────────────────────────────────────────────────────────────────────────
// the key is the Developer Console project's "client id:client secret"; a token is fetched for each run
const firefly = {
  id: 'firefly', name: 'Adobe Firefly (images)', kinds: ['image', 'texture'], keyEnv: 'FIREFLY_CREDENTIALS', docs: 'https://developer.adobe.com/firefly-services/docs/firefly-api/', keyHint: 'client id:client secret',
  estimate: () => unknown('Firefly is billed by your Adobe Firefly Services agreement'),
  async generate(req, { key, fetchImpl = globalThis.fetch, signal, config = {} }) {
    const [id, secret] = String(key).split(':');
    if (!secret) fail('Firefly', 'firefly', 'the key is "client id:client secret" from the Adobe Developer Console project');
    const tokenRes = await fetchImpl(config.tokenUrl ?? 'https://ims-na1.adobelogin.com/ims/token/v3', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret, scope: 'openid,AdobeID,session,additional_info,read_organizations,firefly_api,ff_apis' }).toString(), signal });
    const token = (await tokenRes.json().catch(() => ({})))?.access_token;
    if (!token) fail('Firefly', 'firefly', `no token (${tokenRes.status}): check the client id and secret`);
    const api = client({ name: 'Firefly', headers: { 'x-api-key': id, authorization: `Bearer ${token}` }, fetchImpl, signal });
    const [width, height] = req.aspect === '16:9' ? [2304, 1792] : req.aspect === '9:16' ? [1792, 2304] : [2048, 2048];
    const r = await api.post(config.baseUrl ?? 'https://firefly-api.adobe.io/v2/images/generate', { prompt: req.prompt, n: 1, size: { width, height }, ...(req.negative ? { negativePrompt: req.negative } : {}), ...(req.options ?? {}) });
    const urls = (r?.outputs ?? []).map((o) => o.image?.presignedUrl).filter(Boolean);
    if (!urls.length) fail('Firefly', 'firefly', 'no image came back', r);
    return { files: urls.map((u) => ({ url: u, ext: extOf(u, 'jpg') })) };
  },
};

// ── Stable Diffusion WebUI (Forge, A1111) and Draw Things: on this computer ──────────────────
function sdWebui(id, name, port, docs) {
  return {
    id, name, kinds: ['image', 'sprite', 'texture'], local: true, docs,
    estimate: () => fixed(0, 'runs on this computer'),
    async generate(req, { fetchImpl, signal, config = {} }) {
      const base = config.baseUrl ?? `http://127.0.0.1:${port}`, api = client({ name, fetchImpl, signal });
      const [width, height] = sizeOf(req.aspect).map((n) => Math.round(n * 0.75 / 64) * 64);
      const r = await api.post(`${base}/sdapi/v1/txt2img`, { prompt: req.prompt, negative_prompt: req.negative ?? '', width, height, steps: config.steps ?? 25, ...(req.model ? { override_settings: { sd_model_checkpoint: req.model } } : {}), ...(req.options ?? {}) });
      if (!r?.images?.length) fail(name, id, 'no image came back', r);
      return { files: r.images.map((d) => ({ bytes: b64(String(d).replace(/^data:[^,]+,/, '')), ext: 'png' })) };
    },
  };
}
const forge = sdWebui('forge', 'Stable Diffusion WebUI Forge / A1111 (this computer, --api)', 7860, 'https://github.com/lllyasviel/stable-diffusion-webui-forge');
const drawthings = sdWebui('drawthings', 'Draw Things (this Mac, HTTP API server on)', 7860, 'https://drawthings.ai');

// ── Vidu: video ──────────────────────────────────────────────────────────────────────────────
const vidu = {
  id: 'vidu', name: 'Vidu (video)', kinds: ['video'], keyEnv: 'VIDU_API_KEY', docs: 'https://platform.vidu.com/docs', models: { video: 'viduq2' },
  estimate: () => unknown('Vidu bills in credits by model, length and resolution'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.vidu.com/ent/v2', api = client({ name: 'Vidu', headers: { authorization: `Token ${key}` }, fetchImpl, signal });
    const sent = await api.post(`${base}/text2video`, { model: req.model ?? this.models.video, prompt: req.prompt, duration: Math.round(req.seconds ?? 5), aspect_ratio: ['16:9', '9:16', '1:1'].includes(req.aspect) ? req.aspect : '16:9', ...(req.options ?? {}) });
    if (!sent?.task_id) fail('Vidu', 'vidu', 'no task came back', sent);
    const r = await waitFor(async () => { const q = await api.get(`${base}/tasks/${encodeURIComponent(sent.task_id)}/creations`); if (q.state === 'success') return q; if (q.state === 'failed') fail('Vidu', 'vidu', `the task failed${q.err_code ? `: ${q.err_code}` : ''}`, q); return undefined; }, { every: 4000, signal, onProgress });
    const urls = (r.creations ?? []).map((c) => c.url).filter(Boolean);
    if (!urls.length) fail('Vidu', 'vidu', 'the task finished with no file', r);
    return { files: urls.map((u) => ({ url: u, ext: 'mp4' })), meta: { task: sent.task_id } };
  },
};

// ── 3D AI Studio: Hunyuan 3D and other 3D models ─────────────────────────────────────────────
const studio3d = {
  id: '3daistudio', name: '3D AI Studio (Hunyuan 3D and more)', kinds: ['model3d'], keyEnv: 'THREEDAI_API_KEY', docs: 'https://www.3daistudio.com/Platform/API/Documentation', models: { model3d: '3.1' },
  estimate: () => unknown('3D AI Studio bills in credits per model'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.3daistudio.com/v1', api = client({ name: '3D AI Studio', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const sent = await api.post(`${base}/3d-models/tencent/generate/pro/`, { model: req.model ?? this.models.model3d, prompt: req.prompt, enable_pbr: true, ...(req.options ?? {}) });
    if (!sent?.task_id) fail('3D AI Studio', '3daistudio', 'no task came back', sent);
    const r = await waitFor(async () => { const q = await api.get(`${base}/generation-request/${encodeURIComponent(sent.task_id)}/status/`); if (q.status === 'FINISHED') return q; if (['FAILED', 'ERROR', 'CANCELLED'].includes(q.status) || q.failure_reason) fail('3D AI Studio', '3daistudio', `the task failed${q.failure_reason ? `: ${q.failure_reason}` : ''}`, q); return undefined; }, { every: 5000, signal, onProgress });
    const model = (r.results ?? []).find((x) => x.asset_type === '3D_MODEL') ?? r.results?.[0];
    if (!model?.asset) fail('3D AI Studio', '3daistudio', 'the task finished with no model', r);
    return { files: [{ url: model.asset, ext: extOf(model.asset, 'glb') }], meta: { task: sent.task_id } };
  },
};

// ── voices: Inworld, Groq (Orpheus); music: Beatoven; Piper on this computer ─────────────────
const inworld = {
  id: 'inworld', name: 'Inworld TTS (voices)', kinds: ['voice'], keyEnv: 'INWORLD_API_KEY', docs: 'https://docs.inworld.ai/api-reference/ttsAPI/texttospeech/synthesize-speech', models: { voice: 'inworld-tts-2' }, voice: 'Ashley', keyHint: 'the Base64 credential from Inworld Portal',
  estimate: () => unknown('Inworld bills speech by characters'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const api = client({ name: 'Inworld', headers: { authorization: `Basic ${key}` }, fetchImpl, signal });
    const r = await api.post(config.baseUrl ?? 'https://api.inworld.ai/tts/v1/voice', { text: req.prompt, voiceId: req.voice ?? config.voice ?? this.voice, modelId: req.model ?? this.models.voice, audioConfig: { audioEncoding: 'MP3' }, ...(req.options ?? {}) });
    if (!r?.audioContent) fail('Inworld', 'inworld', 'no audio came back', r);
    return { files: [{ bytes: b64(r.audioContent), ext: 'mp3' }], meta: { characters: r.usage?.processedCharactersCount ?? null } };
  },
};
const groqTts = {
  id: 'groq', name: 'Groq (Orpheus voices)', kinds: ['voice'], keyEnv: 'GROQ_API_KEY', docs: 'https://console.groq.com/docs/text-to-speech', models: { voice: 'canopylabs/orpheus-v1-english' }, voice: 'austin',
  estimate: () => unknown('Groq bills speech by characters'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const api = client({ name: 'Groq', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const r = await api.post(config.baseUrl ?? 'https://api.groq.com/openai/v1/audio/speech', { model: req.model ?? this.models.voice, voice: req.voice ?? config.voice ?? this.voice, input: req.prompt, response_format: 'wav', ...(req.options ?? {}) });
    if (!r?.bytes) fail('Groq', 'groq', 'no audio came back', r);
    return { files: [{ bytes: r.bytes, ext: 'wav' }] };
  },
};
const beatoven = {
  id: 'beatoven', name: 'Beatoven.ai (music, royalty-free)', kinds: ['music'], keyEnv: 'BEATOVEN_API_KEY', docs: 'https://github.com/Beatoven/public-api/blob/main/docs/api-spec.md',
  estimate: () => unknown('Beatoven bills per track'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://public-api.beatoven.ai/api/v1', api = client({ name: 'Beatoven', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const sent = await api.post(`${base}/tracks/compose`, { prompt: { text: req.prompt + (req.seconds ? ` (${req.seconds} seconds)` : '') }, format: 'mp3', looping: !!req.options?.loop, ...(req.options ?? {}) });
    if (!sent?.task_id) fail('Beatoven', 'beatoven', 'no task came back', sent);
    const r = await waitFor(async () => { const q = await api.get(`${base}/tasks/${encodeURIComponent(sent.task_id)}`); if (q.status === 'composed') return q; if (q.status === 'failed') fail('Beatoven', 'beatoven', 'the track failed', q); return undefined; }, { every: 5000, signal, onProgress });
    const url = r.meta?.track_url;
    if (!url) fail('Beatoven', 'beatoven', 'the track finished with no file', r);
    return { files: [{ url, ext: extOf(url, 'mp3') }], meta: { task: sent.task_id, stems: r.meta?.stems_url ?? null } };
  },
};
const piper = {
  id: 'piper', name: 'Piper (voices on this computer)', kinds: ['voice'], local: true, needs: ['voice'], docs: 'https://github.com/OHF-Voice/piper1-gpl',
  estimate: () => fixed(0, 'runs on this computer'),
  async generate(req, { signal, config = {} }) {
    const voice = req.voice ?? config.voice;
    if (!voice) fail('Piper', 'piper', 'say which voice model (a .onnx file): "connectors": { "piper": { "voice": "~/voices/en_US-lessac-medium.onnx" } }');
    const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'piper-')), 'line.wav');
    await new Promise((resolve, reject) => {
      const p = spawn(config.command ?? 'piper', ['--model', voice.replace(/^~(?=\/)/, os.homedir()), '--output_file', out], { signal, stdio: ['pipe', 'ignore', 'pipe'] });
      let err = ''; p.stderr.on('data', (d) => { err += d; });
      p.on('error', (e) => reject(new ConnectorError(e.code === 'ENOENT' ? 'Piper is not installed (pip install piper-tts).' : e.message, { connector: 'piper' })));
      p.on('close', (code) => (code === 0 ? resolve() : reject(new ConnectorError(`Piper stopped (${code}): ${err.slice(-300)}`, { connector: 'piper' }))));
      p.stdin.end(req.prompt);
    });
    const bytes = new Uint8Array(fs.readFileSync(out));
    fs.rmSync(path.dirname(out), { recursive: true, force: true });
    return { files: [{ bytes, ext: 'wav' }] };
  },
};

// ── Scenario: game art, with your own trained styles ─────────────────────────────────────────
const scenario = {
  id: 'scenario', name: 'Scenario (game art, your own styles)', kinds: ['image', 'sprite', 'texture'], keyEnv: 'SCENARIO_API_KEY', docs: 'https://docs.scenario.com', models: { image: 'model_bfl-flux-2-dev' }, keyHint: 'API key:API secret',
  estimate: () => unknown('Scenario bills in compute units per model'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    if (!String(key).includes(':')) fail('Scenario', 'scenario', 'the key is "API key:API secret"');
    const base = config.baseUrl ?? 'https://api.cloud.scenario.com/v1', api = client({ name: 'Scenario', headers: { authorization: `Basic ${Buffer.from(key).toString('base64')}` }, fetchImpl, signal });
    const [width, height] = req.aspect === '16:9' ? [1344, 768] : req.aspect === '9:16' ? [768, 1344] : [1024, 1024];
    const sent = await api.post(`${base}/generate/custom/${encodeURIComponent(req.model ?? config.model ?? this.models.image)}`, { prompt: req.prompt, width, height, ...(req.options ?? {}) });
    const jobId = sent?.job?.jobId;
    if (!jobId) fail('Scenario', 'scenario', 'no job came back', sent);
    const job = await waitFor(async () => { const j = (await api.get(`${base}/jobs/${encodeURIComponent(jobId)}`))?.job; if (j?.status === 'success') return j; if (['failure', 'canceled'].includes(j?.status)) fail('Scenario', 'scenario', `the job ended: ${j.status}`, j); return undefined; }, { every: 2500, signal, onProgress });
    const files = [];
    for (const a of job.metadata?.assetIds ?? []) { const url = (await api.get(`${base}/assets/${encodeURIComponent(a)}`))?.asset?.url; if (url) files.push({ url, ext: extOf(url, 'png') }); }
    if (!files.length) fail('Scenario', 'scenario', 'the job finished with no asset', job);
    return { files, meta: { job: jobId } };
  },
};

// ── Ludo.ai: game assets of every kind ───────────────────────────────────────────────────────
const ludo = {
  id: 'ludo', name: 'Ludo.ai (sprites, icons, backgrounds, sound, music, voices)', kinds: ['image', 'sprite', 'texture', 'vector', 'sfx', 'music', 'voice'], keyEnv: 'LUDO_API_KEY', docs: 'https://api.ludo.ai/api-documentation',
  estimate: () => unknown('Ludo bills in credits; the job says what it charged'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.ludo.ai/api', api = client({ name: 'Ludo', headers: { authorization: `ApiKey ${key}` }, fetchImpl, signal });
    const aspect = { '1:1': 'ar_1_1', '4:3': 'ar_4_3', '16:9': 'ar_16_9', '3:4': 'ar_3_4', '9:16': 'ar_9_16' }[req.aspect] ?? 'default';
    const [route, body, ext] = req.kind === 'sfx' ? ['/audio/sound-effect', { description: req.prompt, ...(req.seconds ? { duration: req.seconds } : {}) }, 'mp3']
      : req.kind === 'music' ? ['/audio/music', { description: req.prompt, ...(req.seconds ? { duration: req.seconds } : {}) }, 'mp3']
      : req.kind === 'voice' ? ['/audio/voice', { text: req.prompt, ...(req.voice ? { voice_description: req.voice } : {}) }, 'mp3']
      : ['/assets/image', { prompt: req.prompt, image_type: req.options?.image_type ?? { sprite: 'sprite', texture: 'texture', vector: 'icon', image: 'asset' }[req.kind], aspect_ratio: aspect, n: 1 }, 'png'];
    const { image_type: _t, ...rest } = req.options ?? {};
    let r = await api.post(`${base}${route}`, { ...body, ...rest });
    if (r?.id && r?.status) {   // 202: a job to wait for
      const id = r.id;
      r = await waitFor(async () => { const j = await api.get(`${base}/assets/jobs/${encodeURIComponent(id)}?wait=30`); if (j.status === 'succeeded') return j.result; if (['failed', 'canceled'].includes(j.status)) fail('Ludo', 'ludo', `the job ${j.status}${j.error?.message ? `: ${j.error.message}` : ''}`, j); return undefined; }, { every: 1000, signal, onProgress });
    }
    const urls = [...new Set(findFiles(r).map((f) => f.url ?? f).filter((u) => typeof u === 'string' && /^https?:/.test(u)))].filter((u) => !/normal/.test(u));
    if (!urls.length) fail('Ludo', 'ludo', 'no file came back', r);
    return { files: urls.slice(0, 4).map((u) => ({ url: u, ext: extOf(u, ext) })) };
  },
};

// ── Figma: frames and icons from a design file, as SVG or PNG ────────────────────────────────
// the "prompt" is a Figma link with a node (…/design/<file>/…?node-id=1-2), or "<file key> <node id>"
const figma = {
  id: 'figma', name: 'Figma (export frames and icons)', kinds: ['vector', 'image'], keyEnv: 'FIGMA_TOKEN', docs: 'https://www.figma.com/developers/api#get-images-endpoint',
  estimate: () => fixed(0, 'exports from your own Figma file'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const m = /figma\.com\/(?:design|file|proto)\/([A-Za-z0-9]+)[^?]*\?(?:.*&)?node-id=([0-9]+[-:][0-9]+)/.exec(req.prompt) ?? /^([A-Za-z0-9]{10,})\s+([0-9]+[-:][0-9]+)$/.exec(req.prompt.trim());
    if (!m) fail('Figma', 'figma', 'give a Figma link with a node-id (right-click a frame → Copy link)');
    const [, file, node] = m, id = node.replace('-', ':'), format = req.kind === 'vector' ? 'svg' : 'png';
    const api = client({ name: 'Figma', headers: { 'X-Figma-Token': key }, fetchImpl, signal });
    const r = await api.get(`${config.baseUrl ?? 'https://api.figma.com/v1'}/images/${file}?ids=${encodeURIComponent(id)}&format=${format}${format === 'png' ? '&scale=2' : ''}`);
    const url = r?.images?.[id];
    if (!url) fail('Figma', 'figma', r?.err ? String(r.err) : 'that node did not export (is it a frame or a component?)', r);
    return { files: [{ url, ext: format }], meta: { file, node: id } };
  },
};

export const MORE_ADAPTERS = [runway, luma, leonardo, runware, wavespeed, pixverse, atlas, ideogram, krea, firefly, forge, drawthings, vidu, studio3d, inworld, groqTts, beatoven, piper, scenario, ludo, figma];
