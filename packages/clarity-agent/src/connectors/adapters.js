// @clarity-js/agent — the services that make assets, each as an adapter:
//
//   { id, name, kinds, keyEnv, local?, docs, models: { kind: default }, estimate(req) → { usd, note },
//     generate(req, { key, fetchImpl, signal, onProgress, config }) → { files: [{ bytes | url, ext }], usd?, meta } }
//
// req: { kind, prompt, negative?, aspect?, seconds?, voice?, model?, refs?, options? }. kind is one of KINDS in
// index.js (image, sprite, texture, vector, video, model3d, voice, sfx, music). The endpoints follow each
// service's own reference (linked in `docs`); a model that changes is a setting, not a code change.

import { client, waitFor, b64, hex, form, extOf, ConnectorError } from './http.js';
import { MORE_ADAPTERS } from './more.js';   // more connectors; they use the helpers below only inside their functions

export const ASPECT_SIZE = { '1:1': '1024x1024', '16:9': '1536x1024', '3:2': '1536x1024', '4:3': '1536x1024', '9:16': '1024x1536', '2:3': '1024x1536', '3:4': '1024x1536' };
export const sizeOf = (aspect, fallback = '1024x1024') => (ASPECT_SIZE[aspect] ?? fallback).split('x').map(Number);
export const unknown = (note = 'the price is not known in advance; the service charges its own rate') => ({ usd: null, note });
export const fixed = (usd, note) => ({ usd, note });

// every { url } (or url-like string) in a result, with the type it says it is
export function findFiles(o, out = [], key = '') {
  if (!o) return out;
  if (typeof o === 'string') { if (/^https?:\/\//.test(o)) out.push({ url: o, key }); return out; }
  if (Array.isArray(o)) { o.forEach((v) => findFiles(v, out, key)); return out; }
  if (typeof o === 'object') {
    if (typeof o.url === 'string' && /^https?:\/\//.test(o.url)) { out.push({ url: o.url, key, type: o.content_type ?? o.contentType ?? null, name: o.file_name ?? null }); return out; }
    for (const [k, v] of Object.entries(o)) if (!/^(logs|metrics|input|urls)$/.test(k)) findFiles(v, out, k);
  }
  return out;
}

// ── OpenAI images ────────────────────────────────────────────────────────────────────────────
const openaiImages = {
  id: 'openai', name: 'OpenAI images', kinds: ['image', 'sprite', 'texture'], keyEnv: 'OPENAI_API_KEY', docs: 'https://platform.openai.com/docs/api-reference/images', models: { image: 'gpt-image-1' },
  estimate: () => unknown('OpenAI bills images by size and quality'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const api = client({ name: 'OpenAI images', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const r = await api.post(`${config.baseUrl ?? 'https://api.openai.com/v1'}/images/generations`, { model: req.model ?? this.models.image, prompt: req.prompt, size: ASPECT_SIZE[req.aspect] ?? '1024x1024', n: 1, ...(req.options ?? {}) });
    const d = r?.data?.[0] ?? {};
    return { files: [d.b64_json ? { bytes: b64(d.b64_json), ext: 'png' } : { url: d.url, ext: 'png' }], meta: { revised: d.revised_prompt ?? null } };
  },
};

// ── Google Gemini: images, video (Omni) and speech, with the same key as its models ─────────────
// video and speech go through the Interactions API: the output is a step of type model_output whose content holds
// the file (base64 in `data`, or a `uri` to fetch with the key)
async function geminiInteraction(api, base, body, want, key) {
  const r = await api.post(`${base}/interactions`, body);
  const items = (r?.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []);
  const item = items.find((c) => c.type === want && (c.data || c.uri));
  if (!item) throw new ConnectorError(`Gemini: no ${want} came back (the prompt may have been refused).`, { connector: 'gemini', body: r });
  if (item.data) return { bytes: b64(item.data), mime: item.mime_type ?? '' };
  const id = /files\/([^/:?]+)/.exec(item.uri)?.[1];
  return { bytes: await api.bytes(id ? `${base}/files/${id}:download?alt=media` : item.uri, { 'x-goog-api-key': key }), mime: item.mime_type ?? '' };
}
const geminiImages = {
  id: 'gemini', name: 'Google Gemini (images, Omni video, speech, Lyria music)', kinds: ['image', 'sprite', 'texture', 'video', 'voice', 'music'], keyEnv: 'GEMINI_API_KEY', docs: 'https://ai.google.dev/gemini-api/docs', models: { image: 'gemini-2.5-flash-image', video: 'gemini-omni-1.2-flash', voice: 'gemini-3.8-flash-tts', music: 'lyria-3-clip-preview' }, voice: 'Kore',
  estimate: (req) => unknown(req.kind === 'video' ? 'Google bills Omni video by length and resolution' : req.kind === 'voice' ? 'Google bills speech by tokens' : req.kind === 'music' ? 'Google bills Lyria per clip or song' : 'Google bills image output by tokens'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const base = config.baseUrl ?? 'https://generativelanguage.googleapis.com/v1beta', api = client({ name: 'Gemini', headers: { 'x-goog-api-key': key }, fetchImpl, signal });
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind] ?? this.models.image;
    if (req.kind === 'video') {
      const seconds = Math.min(15, Math.max(3, Math.round(req.seconds ?? 8)));
      const v = await geminiInteraction(api, base, { model, input: req.prompt, response_format: { type: 'video', aspect_ratio: req.aspect === '9:16' ? '9:16' : '16:9', duration: `${seconds}s`, ...(req.options ?? {}) } }, 'video', key);
      return { files: [{ bytes: v.bytes, ext: 'mp4' }], meta: { model, seconds } };
    }
    if (req.kind === 'music') {
      // Lyria 3 Clip makes 30 seconds; Lyria 3.5 (model: 'lyria-3.5') takes its length from the prompt
      const m = await geminiInteraction(api, base, { model, input: req.prompt + (req.seconds && model !== 'lyria-3-clip-preview' ? ` (${req.seconds} seconds long)` : ''), ...(req.options ?? {}) }, 'audio', key);
      return { files: [{ bytes: m.bytes, ext: /wav/.test(m.mime) ? 'wav' : 'mp3' }], meta: { model } };
    }
    if (req.kind === 'voice') {
      const a = await geminiInteraction(api, base, { model, input: [{ type: 'user_input', content: [{ type: 'text', text: req.prompt }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: req.voice ?? config.voice ?? this.voice }] }, ...(req.options ?? {}) }, 'audio', key);
      return { files: [{ bytes: a.bytes, ext: /mpeg|mp3/.test(a.mime) ? 'mp3' : 'wav' }], meta: { model } };
    }
    const r = await api.post(`${base}/models/${encodeURIComponent(model)}:generateContent`, { contents: [{ parts: [{ text: req.prompt + (req.aspect ? ` (aspect ratio ${req.aspect})` : '') }] }], generationConfig: { responseModalities: ['IMAGE'] } });
    const part = (r?.candidates?.[0]?.content?.parts ?? []).find((p) => p.inlineData?.data);
    if (!part) throw new ConnectorError('Gemini: no image came back (the prompt may have been refused).', { connector: 'gemini', body: r });
    return { files: [{ bytes: b64(part.inlineData.data), ext: /jpe?g/.test(part.inlineData.mimeType ?? '') ? 'jpg' : 'png' }], meta: { model } };
  },
};

// ── MiniMax: images and video ────────────────────────────────────────────────────────────────
const minimaxOk = (r, name = 'MiniMax') => { const c = r?.base_resp?.status_code; if (c && c !== 0) throw new ConnectorError(`${name}: ${c} ${r.base_resp.status_msg ?? ''}`.trim(), { connector: 'minimax', body: r }); return r; };
const minimax = {
  id: 'minimax', name: 'MiniMax (images, Hailuo video, speech)', kinds: ['image', 'video', 'voice'], keyEnv: 'MINIMAX_API_KEY', docs: 'https://platform.minimax.io/docs/api-reference/video-generation-t2v', models: { image: 'image-01', video: 'MiniMax-Hailuo-2.3', voice: 'speech-2.8-hd' }, voice: 'English_expressive_narrator',
  estimate: (req) => unknown(req.kind === 'video' ? 'MiniMax bills video by length and resolution' : req.kind === 'voice' ? 'MiniMax bills speech by characters' : 'MiniMax bills per image'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.minimax.io', api = client({ name: 'MiniMax', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    if (req.kind === 'voice') {
      // t2a_v2: the audio comes back as hex in data.audio
      const r = minimaxOk(await api.post(`${base}/v1/t2a_v2`, { model: req.model ?? this.models.voice, text: req.prompt, stream: false, voice_setting: { voice_id: req.voice ?? config.voice ?? this.voice }, audio_setting: { format: 'mp3' }, output_format: 'hex', ...(req.options ?? {}) }));
      if (!r?.data?.audio) throw new ConnectorError('MiniMax: no audio came back.', { connector: 'minimax', body: r });
      return { files: [{ bytes: hex(r.data.audio), ext: 'mp3' }], meta: { trace: r.trace_id ?? null } };
    }
    if (req.kind !== 'video') {
      const r = minimaxOk(await api.post(`${base}/v1/image_generation`, { model: req.model ?? this.models.image, prompt: req.prompt, aspect_ratio: req.aspect ?? '1:1', response_format: 'base64', n: 1, ...(req.options ?? {}) }));
      const img = r?.data?.image_base64?.[0];
      if (!img) throw new ConnectorError('MiniMax: no image came back.', { connector: 'minimax', body: r });
      return { files: [{ bytes: b64(img), ext: 'jpg' }], meta: { id: r.id } };
    }
    const started = minimaxOk(await api.post(`${base}/v1/video_generation`, { model: req.model ?? this.models.video, prompt: req.prompt, duration: req.seconds && req.seconds > 6 ? 10 : 6, ...(req.options ?? {}) }));
    const fileId = await waitFor(async () => { const q = minimaxOk(await api.get(`${base}/v1/query/video_generation?task_id=${encodeURIComponent(started.task_id)}`)); if (q.status === 'Success') return q.file_id; if (q.status === 'Fail') throw new ConnectorError('MiniMax: the video failed.', { connector: 'minimax', body: q }); return undefined; }, { every: 8000, signal, onProgress });
    const f = minimaxOk(await api.get(`${base}/v1/files/retrieve?file_id=${encodeURIComponent(fileId)}`));
    return { files: [{ url: f?.file?.download_url, ext: 'mp4' }], meta: { task: started.task_id, file: fileId } };
  },
};

// ── ElevenLabs: voice, sound effects, music ──────────────────────────────────────────────────
const elevenlabs = {
  id: 'elevenlabs', name: 'ElevenLabs (voice, sound effects, music)', kinds: ['voice', 'sfx', 'music'], keyEnv: 'ELEVENLABS_API_KEY', docs: 'https://elevenlabs.io/docs/api-reference', models: { voice: 'eleven_multilingual_v2', sfx: 'eleven_text_to_sound_v2', music: 'music_v2' }, voice: 'JBFqnCBsd6RMkjVDRZzb',
  estimate: (req) => unknown(req.kind === 'voice' ? 'ElevenLabs bills speech by characters' : 'ElevenLabs bills by length'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const base = config.baseUrl ?? 'https://api.elevenlabs.io', api = client({ name: 'ElevenLabs', headers: { 'xi-api-key': key, accept: 'audio/mpeg' }, fetchImpl, signal }), fmt = 'output_format=mp3_44100_128';
    let r;
    if (req.kind === 'voice') r = await api.post(`${base}/v1/text-to-speech/${encodeURIComponent(req.voice ?? config.voice ?? this.voice)}?${fmt}`, { text: req.prompt, model_id: req.model ?? this.models.voice, ...(req.options ?? {}) });
    else if (req.kind === 'sfx') r = await api.post(`${base}/v1/sound-generation?${fmt}`, { text: req.prompt, model_id: req.model ?? this.models.sfx, ...(req.seconds ? { duration_seconds: Math.min(30, Math.max(0.5, req.seconds)) } : {}), ...(req.options ?? {}) });
    else r = await api.post(`${base}/v1/music?${fmt}`, { prompt: req.prompt, model_id: req.model ?? this.models.music, ...(req.seconds ? { music_length_ms: Math.min(600000, Math.max(3000, Math.round(req.seconds * 1000))) } : {}), ...(req.options ?? {}) });
    if (!r?.bytes) throw new ConnectorError('ElevenLabs: no audio came back.', { connector: 'elevenlabs', body: r });
    return { files: [{ bytes: r.bytes, ext: 'mp3' }] };
  },
};

// ── Tripo: 3D models ─────────────────────────────────────────────────────────────────────────
const tripo = {
  id: 'tripo', name: 'Tripo (3D models)', kinds: ['model3d'], keyEnv: 'TRIPO_API_KEY', docs: 'https://developers.tripo3d.ai/en/docs', models: { model3d: 'v3.1-20260211' },
  estimate: () => unknown('Tripo bills in credits; the task reports what it cost'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://openapi.tripo3d.ai/v3', api = client({ name: 'Tripo', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const made = await api.post(`${base}/generation/text-to-model`, { prompt: req.prompt, model: req.model ?? this.models.model3d, texture: true, pbr: true, texture_quality: 'standard', ...(req.negative ? { negative_prompt: req.negative } : {}), ...(req.options ?? {}) });
    const id = made?.data?.task_id ?? made?.task_id;
    if (!id) throw new ConnectorError('Tripo: no task came back.', { connector: 'tripo', body: made });
    const task = await waitFor(async () => { const q = await api.get(`${base}/tasks/${encodeURIComponent(id)}`); const t = q?.data ?? q; if (t.status === 'success') return t; if (['failed', 'cancelled', 'banned', 'expired'].includes(t.status)) throw new ConnectorError(`Tripo: the task ${t.status}${t.error_message ? `: ${t.error_message}` : ''}.`, { connector: 'tripo', body: t }); return undefined; }, { every: 5000, signal, onProgress });
    return { files: [{ url: task.output.model_url, ext: extOf(task.output.model_url, 'glb') }, ...(task.output.rendered_image_url ? [{ url: task.output.rendered_image_url, ext: extOf(task.output.rendered_image_url, 'webp'), preview: true }] : [])], usd: task.currency === 'USD' ? task.cost_amount ?? null : null, meta: { task: id, credits: task.credits_consumed ?? null } };
  },
};

// ── Meshy: 3D models (a preview, then its textures) ──────────────────────────────────────────
const meshy = {
  id: 'meshy', name: 'Meshy (3D models)', kinds: ['model3d'], keyEnv: 'MESHY_API_KEY', docs: 'https://docs.meshy.ai/en/api/text-to-3d', models: { model3d: 'latest' },
  estimate: () => unknown('Meshy bills in credits; the task reports what it used'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.meshy.ai', api = client({ name: 'Meshy', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const done = (id) => waitFor(async () => { const t = await api.get(`${base}/openapi/v2/text-to-3d/${encodeURIComponent(id)}`); if (t.status === 'SUCCEEDED') return t; if (t.status === 'FAILED' || t.status === 'CANCELED') throw new ConnectorError(`Meshy: the task ${t.status.toLowerCase()}${t.task_error?.message ? `: ${t.task_error.message}` : ''}.`, { connector: 'meshy', body: t }); return undefined; }, { every: 5000, signal, onProgress });
    const preview = await api.post(`${base}/openapi/v2/text-to-3d`, { mode: 'preview', prompt: req.prompt, ai_model: req.model ?? this.models.model3d, ...(req.options?.topology ? { topology: req.options.topology } : {}) });
    let task = await done(preview.result), credits = task.consumed_credits ?? 0;
    if (req.options?.texture !== false) {
      const refine = await api.post(`${base}/openapi/v2/text-to-3d`, { mode: 'refine', preview_task_id: preview.result, enable_pbr: true });
      task = await done(refine.result); credits += task.consumed_credits ?? 0;
    }
    return { files: [{ url: task.model_urls?.glb, ext: 'glb' }, ...(task.thumbnail_url ? [{ url: task.thumbnail_url, ext: extOf(task.thumbnail_url, 'png'), preview: true }] : [])], meta: { task: task.id, credits } };
  },
};

// ── Higgsfield: many image and video models behind one key ───────────────────────────────────
const higgsfield = {
  id: 'higgsfield', name: 'Higgsfield (image and video models)', kinds: ['image', 'video'], keyEnv: 'HIGGSFIELD_API_KEY', keyHint: 'the key id and its secret, as id:secret', docs: 'https://docs.higgsfield.ai', models: { image: 'higgsfield-ai/soul/v2/standard', video: null },
  estimate: () => unknown('Higgsfield bills each model at its own rate'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];
    if (!model) throw new ConnectorError(`Higgsfield: say which ${req.kind} model to use (its path in the catalogue, as model: "…"), or set it once with clarity keys config higgsfield.models.${req.kind}.`, { connector: 'higgsfield' });
    const base = config.baseUrl ?? 'https://api.higgsfield.ai', api = client({ name: 'Higgsfield', headers: { authorization: `Key ${key}` }, fetchImpl, signal });
    const sent = await api.post(`${base}/${String(model).replace(/^\//, '')}`, { prompt: req.prompt, ...(req.aspect ? { aspect_ratio: req.aspect } : {}), ...(req.seconds ? { duration: req.seconds } : {}), ...(req.refs?.length ? { image_urls: req.refs } : {}), ...(req.options ?? {}) });
    const url = sent.status_url ?? `${base}/requests/${sent.request_id}/status`;
    const done = await waitFor(async () => { const s = await api.get(url); if (s.status === 'completed') return s; if (['failed', 'nsfw', 'canceled'].includes(s.status)) throw new ConnectorError(`Higgsfield: ${s.status === 'nsfw' ? 'refused by its content filter' : s.status}${s.error ? `: ${s.error}` : ''}.`, { connector: 'higgsfield', body: s }); return undefined; }, { every: 4000, signal, onProgress });
    const urls = [...(done.images ?? []).map((i) => i.url), done.video?.url, done.audio?.url, ...(done.audios ?? []).map((a) => a.url)].filter(Boolean);
    return { files: urls.map((u) => ({ url: u, ext: extOf(u, req.kind === 'video' ? 'mp4' : 'png') })), meta: { request: sent.request_id, model } };
  },
};

// ── fal: a queue in front of hundreds of models (FLUX, Rodin, Kling, Wan …) ─────────────────
const fal = {
  id: 'fal', name: 'fal (FLUX, Rodin, Kling, Wan and more)', kinds: ['image', 'video', 'model3d', 'sfx', 'music', 'voice', 'sprite', 'texture'], keyEnv: 'FAL_KEY', docs: 'https://fal.ai/docs/model-endpoints/queue', models: { image: 'fal-ai/flux/schnell', model3d: 'fal-ai/hyper3d/rodin', sprite: 'fal-ai/flux/schnell', texture: 'fal-ai/flux/schnell' },
  estimate: (req) => ((req.model ?? fal.models[req.kind]) === 'fal-ai/hyper3d/rodin' ? fixed(0.4, 'Rodin on fal: about $0.40 a model') : unknown('fal bills each model at its own rate')),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];
    if (!model) throw new ConnectorError(`fal: say which ${req.kind} model to use (its id on fal, as model: "…").`, { connector: 'fal' });
    const base = config.baseUrl ?? 'https://queue.fal.run', api = client({ name: 'fal', headers: { authorization: `Key ${key}` }, fetchImpl, signal });
    const input = model.includes('rodin') ? { prompt: req.prompt, geometry_file_format: 'glb', ...(req.refs?.length ? { input_image_urls: req.refs } : {}) } : { prompt: req.prompt, ...(req.aspect ? { aspect_ratio: req.aspect } : {}), ...(req.seconds ? { duration: req.seconds } : {}), ...(req.refs?.[0] ? { image_url: req.refs[0] } : {}) };
    const sent = await api.post(`${base}/${model}`, { ...input, ...(req.options ?? {}) });
    await waitFor(async () => { const s = await api.get(sent.status_url); if (s.status === 'COMPLETED') return s; if (s.error) throw new ConnectorError(`fal: ${s.error}`, { connector: 'fal', body: s }); return undefined; }, { every: 3000, signal, onProgress });
    const result = await api.get(sent.response_url);
    const files = findFiles(result).map((f) => ({ url: f.url, ext: extOf(f.name ?? f.url, req.kind === 'model3d' ? 'glb' : req.kind === 'video' ? 'mp4' : 'png') }));
    if (!files.length) throw new ConnectorError('fal: the result held no file.', { connector: 'fal', body: result });
    return { files, usd: model.includes('rodin') ? 0.4 : null, meta: { request: sent.request_id, model } };
  },
};

// ── Replicate: models by owner/name ──────────────────────────────────────────────────────────
const replicate = {
  id: 'replicate', name: 'Replicate (open models by name)', kinds: ['image', 'video', 'model3d', 'music', 'voice', 'sfx', 'sprite', 'texture'], keyEnv: 'REPLICATE_API_TOKEN', docs: 'https://replicate.com/docs/reference/http', models: { image: 'black-forest-labs/flux-schnell', sprite: 'black-forest-labs/flux-schnell', texture: 'black-forest-labs/flux-schnell' },
  estimate: () => unknown('Replicate bills each model by time or by output'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];
    if (!model) throw new ConnectorError(`Replicate: say which ${req.kind} model to use (owner/name).`, { connector: 'replicate' });
    const base = config.baseUrl ?? 'https://api.replicate.com/v1', api = client({ name: 'Replicate', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    let p = await api.post(`${base}/models/${model}/predictions`, { input: { prompt: req.prompt, ...(req.aspect ? { aspect_ratio: req.aspect } : {}), ...(req.options ?? {}) } }, { prefer: 'wait=60' });
    if (p.status !== 'succeeded') p = await waitFor(async () => { const q = await api.get(p.urls?.get ?? `${base}/predictions/${p.id}`); if (q.status === 'succeeded') return q; if (q.status === 'failed' || q.status === 'canceled') throw new ConnectorError(`Replicate: ${q.status}${q.error ? `: ${q.error}` : ''}.`, { connector: 'replicate', body: q }); return undefined; }, { every: 2500, signal, onProgress });
    const files = findFiles(p.output).map((f) => ({ url: f.url, ext: extOf(f.url, 'png') }));
    if (!files.length) throw new ConnectorError('Replicate: the prediction held no file.', { connector: 'replicate', body: p });
    return { files, meta: { prediction: p.id, model } };
  },
};

// ── Black Forest Labs: FLUX.2 ────────────────────────────────────────────────────────────────
const bfl = {
  id: 'bfl', name: 'Black Forest Labs (FLUX.2)', kinds: ['image', 'sprite', 'texture'], keyEnv: 'BFL_API_KEY', docs: 'https://docs.bfl.ai', models: { image: 'flux-2-pro-preview' },
  estimate: () => unknown('BFL bills each FLUX.2 model per image (by megapixels)'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.bfl.ai/v1', api = client({ name: 'BFL', headers: { 'x-key': key, accept: 'application/json' }, fetchImpl, signal });
    const model = req.model ?? config.model ?? this.models.image, [width, height] = sizeOf(req.aspect);
    const sent = await api.post(`${base}/${model}`, { prompt: req.prompt, width, height, ...(req.options ?? {}) });
    if (!sent?.polling_url) throw new ConnectorError('BFL: no task came back.', { connector: 'bfl', body: sent });
    // the result is a signed link that lasts ten minutes: the generator fetches it straight away
    const done = await waitFor(async () => { const q = await api.get(sent.polling_url); if (q.status === 'Ready') return q; if (['Error', 'Failed', 'Content Moderated', 'Request Moderated'].includes(q.status)) throw new ConnectorError(`BFL: ${q.status}.`, { connector: 'bfl', body: q }); return undefined; }, { every: 1500, signal, onProgress });
    return { files: [{ url: done.result.sample, ext: extOf(done.result.sample, 'jpg') }], usd: typeof done.cost === 'number' ? done.cost : null, meta: { id: sent.id, model } };
  },
};

// ── Recraft: images and SVG vectors (icons, logos, illustrations) ────────────────────────────
const recraft = {
  id: 'recraft', name: 'Recraft (images, SVG vectors)', kinds: ['vector', 'image', 'texture'], keyEnv: 'RECRAFT_API_TOKEN', docs: 'https://www.recraft.ai/docs', models: { vector: 'recraftv4_1_vector' },
  estimate: () => unknown('Recraft bills in credits per image'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const base = config.baseUrl ?? 'https://external.api.recraft.ai/v1', api = client({ name: 'Recraft', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const model = req.model ?? config.models?.[req.kind] ?? this.models[req.kind];   // no model: Recraft's default
    const r = await api.post(`${base}/images/generations`, { prompt: req.prompt, ...(model ? { model } : {}), ...(req.options ?? {}) });
    const url = r?.data?.[0]?.url;
    if (!url) throw new ConnectorError('Recraft: no image came back.', { connector: 'recraft', body: r });
    return { files: [{ url, ext: req.kind === 'vector' ? 'svg' : extOf(url, 'webp') }], meta: { image: r.data[0].image_id ?? null, credits: r.credits ?? null } };
  },
};

// ── PixelLab: pixel art (sprites, tiles) ─────────────────────────────────────────────────────
const pixellab = {
  id: 'pixellab', name: 'PixelLab (pixel art)', kinds: ['sprite', 'texture', 'image'], keyEnv: 'PIXELLAB_API_KEY', keyEnvAlt: ['PIXELLAB_API_TOKEN', 'PIXELLAB_SECRET'], docs: 'https://api.pixellab.ai/v2/llms.txt', models: { sprite: 'create-image-pixflux' },
  estimate: () => unknown('PixelLab bills per image; the answer says what it cost'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const base = config.baseUrl ?? 'https://api.pixellab.ai/v2', api = client({ name: 'PixelLab', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal });
    const side = Number(req.options?.size ?? config.size ?? (req.kind === 'texture' ? 64 : 128)), [w, h] = req.aspect === '16:9' ? [side, Math.round(side * 9 / 16)] : req.aspect === '9:16' ? [Math.round(side * 9 / 16), side] : [side, side];
    const { size: _size, ...rest } = req.options ?? {};
    const r = await api.post(`${base}/${req.model ?? this.models.sprite}`, { description: req.prompt, image_size: { width: w, height: h }, no_background: req.kind === 'sprite', ...rest });
    const data = r?.image?.base64;
    if (!data) throw new ConnectorError('PixelLab: no image came back.', { connector: 'pixellab', body: r });
    return { files: [{ bytes: b64(String(data).replace(/^data:[^,]+,/, '')), ext: 'png' }], usd: r.usage?.type === 'usd' ? r.usage.usd ?? null : null, meta: { size: [w, h] } };
  },
};

// ── Retro Diffusion: pixel art, animations, tilesets ─────────────────────────────────────────
const retrodiffusion = {
  id: 'retrodiffusion', name: 'Retro Diffusion (pixel art)', kinds: ['sprite', 'texture', 'image'], keyEnv: 'RETRODIFFUSION_API_KEY', docs: 'https://github.com/Retro-Diffusion/api-examples', models: { sprite: 'rd_core__default', texture: 'rd_core__default', image: 'rd_pro__default' },
  estimate: (req) => ({ rd_lite: fixed(0.05, 'RD Lite: about $0.05 an image'), rd_core: fixed(0.1, 'RD Core: about $0.10 an image'), rd_pro: fixed(0.18, 'RD Pro: about $0.18 an image') })[String(req.model ?? retrodiffusion.models[req.kind]).split('__')[0]] ?? unknown('Retro Diffusion bills each style at its own rate'),
  async generate(req, { key, fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://api.retrodiffusion.ai/v2', api = client({ name: 'Retro Diffusion', headers: { 'x-rd-token': key }, fetchImpl, signal });
    const side = Number(req.options?.size ?? config.size ?? 128), { size: _size, ...rest } = req.options ?? {};
    const sent = await api.post(`${base}/inferences`, { prompt: req.prompt, prompt_style: req.model ?? config.models?.[req.kind] ?? this.models[req.kind], width: side, height: side, num_images: 1, remove_bg: req.kind === 'sprite', ...rest });
    const id = sent?.task_id ?? sent?.id;
    const task = sent?.result?.base64_images ? sent : await waitFor(async () => { const t = await api.get(`${base}/inferences/tasks/${encodeURIComponent(id)}`); if (t.status === 'succeeded') return t; if (['failed', 'error', 'cancelled'].includes(t.status)) throw new ConnectorError(`Retro Diffusion: the task ${t.status}${t.error ? `: ${t.error}` : ''}.`, { connector: 'retrodiffusion', body: t }); return undefined; }, { every: 2000, signal, onProgress });
    const imgs = task.result?.base64_images ?? [];
    if (!imgs.length) throw new ConnectorError('Retro Diffusion: no image came back.', { connector: 'retrodiffusion', body: task });
    return { files: imgs.map((d) => { const bytes = b64(d); return { bytes, ext: bytes[0] === 0x47 ? 'gif' : 'png' }; }), usd: task.balance_cost ?? task.result?.balance_cost ?? null, meta: { task: id, model: task.model ?? null } };
  },
};

// ── Stability AI: Stable Image ───────────────────────────────────────────────────────────────
const stability = {
  id: 'stability', name: 'Stability AI (Stable Image, Stable Fast 3D)', kinds: ['image', 'texture', 'sprite', 'model3d'], keyEnv: 'STABILITY_API_KEY', docs: 'https://docs.stability.ai/api-reference', models: { image: 'core' },
  estimate: (req) => req.kind === 'model3d' ? unknown('Stability bills Stable Fast 3D in credits (plus the picture when none is given)') : ({ core: fixed(0.03, 'Stable Image Core: $0.03 an image'), ultra: fixed(0.08, 'Stable Image Ultra: $0.08 an image') })[req.model ?? 'core'] ?? unknown('Stability bills in credits per image'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const base = config.baseUrl ?? 'https://api.stability.ai/v2beta', api = client({ name: 'Stability', headers: { authorization: `Bearer ${key}`, accept: 'image/*' }, fetchImpl, signal });
    if (req.kind === 'model3d') {
      // Stable Fast 3D turns one picture into a glb: the reference image, or one made first with Stable Image Core
      let image = null;
      if (req.refs?.[0]) image = new Blob([await client({ name: 'Stability', fetchImpl, signal }).bytes(req.refs[0])]);
      else { const pic = await api.post(`${base}/stable-image/generate/core`, form({ prompt: `${req.prompt}, a single object centred on a plain white background`, output_format: 'png' })); image = new Blob([pic.bytes], { type: 'image/png' }); }
      const glb = await client({ name: 'Stability', headers: { authorization: `Bearer ${key}` }, fetchImpl, signal }).post(`${base}/3d/stable-fast-3d`, form({ image, ...(req.options ?? {}) }));
      if (!glb?.bytes) throw new ConnectorError('Stability: no model came back.', { connector: 'stability', body: glb });
      return { files: [{ bytes: glb.bytes, ext: 'glb' }], meta: { model: 'stable-fast-3d' } };
    }
    const model = req.model ?? config.model ?? this.models.image;
    const r = await api.post(`${base}/stable-image/generate/${model}`, form({ prompt: req.prompt, aspect_ratio: req.aspect, negative_prompt: req.negative, output_format: 'png', ...(req.options ?? {}) }));
    if (!r?.bytes) throw new ConnectorError('Stability: no image came back.', { connector: 'stability', body: r });
    return { files: [{ bytes: r.bytes, ext: /jpe?g/.test(r.type) ? 'jpg' : /webp/.test(r.type) ? 'webp' : 'png' }], meta: { model } };
  },
};

// ── Cartesia: voices ─────────────────────────────────────────────────────────────────────────
const cartesia = {
  id: 'cartesia', name: 'Cartesia (voices)', kinds: ['voice'], keyEnv: 'CARTESIA_API_KEY', docs: 'https://docs.cartesia.ai/api-reference/tts/bytes', models: { voice: 'sonic-3.6' }, voice: 'db6b0ed5-d5d3-463d-ae85-518a07d3c2b4', version: '2026-08-14',
  estimate: () => unknown('Cartesia bills speech by characters (credits)'),
  async generate(req, { key, fetchImpl, signal, config = {} }) {
    const base = config.baseUrl ?? 'https://api.cartesia.ai', api = client({ name: 'Cartesia', headers: { authorization: `Bearer ${key}`, 'cartesia-version': config.version ?? this.version }, fetchImpl, signal });
    const r = await api.post(`${base}/tts/bytes`, { model_id: req.model ?? this.models.voice, transcript: req.prompt, voice: { id: req.voice ?? config.voice ?? this.voice }, output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 128000 }, ...(req.options ?? {}) });
    if (!r?.bytes) throw new ConnectorError('Cartesia: no audio came back.', { connector: 'cartesia', body: r });
    return { files: [{ bytes: r.bytes, ext: 'mp3' }] };
  },
};

// ── ComfyUI on this computer ─────────────────────────────────────────────────────────────────
// a plain text-to-image graph in ComfyUI's API format; a workflow of one's own (exported with "Save (API)") can
// be given instead, with {{prompt}} and {{negative}} where the words go
export function comfyGraph({ prompt, negative = 'blurry, low quality, watermark, text', checkpoint, width = 1024, height = 1024, steps = 25, seed = Math.floor(Math.random() * 2 ** 31) }) {
  return {
    3: { class_type: 'KSampler', inputs: { seed, steps, cfg: 6.5, sampler_name: 'euler', scheduler: 'normal', denoise: 1, model: ['4', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['5', 0] } },
    4: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: checkpoint } },
    5: { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } },
    6: { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['4', 1] } },
    7: { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['4', 1] } },
    8: { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['4', 2] } },
    9: { class_type: 'SaveImage', inputs: { filename_prefix: 'clarity', images: ['8', 0] } },
  };
}
export const fill = (graph, words) => JSON.parse(JSON.stringify(graph).replace(/\{\{(prompt|negative)\}\}/g, (_, k) => JSON.stringify(words[k] ?? '').slice(1, -1)));
const comfyui = {
  id: 'comfyui', name: 'ComfyUI (this computer)', kinds: ['image', 'sprite', 'texture', 'video'], local: true, docs: 'https://docs.comfy.org', models: {},
  estimate: () => fixed(0, 'runs on this computer: free'),
  async generate(req, { fetchImpl, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'http://127.0.0.1:8188', api = client({ name: 'ComfyUI', fetchImpl, signal });
    const dims = (ASPECT_SIZE[req.aspect] ?? '1024x1024').split('x').map(Number);
    let graph;
    if (config.workflow) graph = fill(typeof config.workflow === 'string' ? JSON.parse(config.workflow) : config.workflow, { prompt: req.prompt, negative: req.negative });
    else {
      let checkpoint = req.model ?? config.checkpoint;
      if (!checkpoint) { const info = await api.get(`${base}/object_info/CheckpointLoaderSimple`); checkpoint = info?.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0]?.[0]; }
      if (!checkpoint) throw new ConnectorError('ComfyUI: it has no checkpoint to draw with. Put one in its models/checkpoints folder, or give a workflow of your own.', { connector: 'comfyui' });
      graph = comfyGraph({ prompt: req.prompt, negative: req.negative, checkpoint, width: dims[0], height: dims[1] });
    }
    const sent = await api.post(`${base}/prompt`, { prompt: graph, client_id: 'clarity-agent' });
    if (sent?.node_errors && Object.keys(sent.node_errors).length) throw new ConnectorError(`ComfyUI: the workflow has errors: ${JSON.stringify(sent.node_errors).slice(0, 300)}`, { connector: 'comfyui', body: sent });
    const outputs = await waitFor(async () => { const h = await api.get(`${base}/history/${sent.prompt_id}`); const e = h?.[sent.prompt_id]; if (e?.status?.status_str === 'error') throw new ConnectorError('ComfyUI: the workflow failed.', { connector: 'comfyui', body: e.status }); return e?.outputs && Object.keys(e.outputs).length ? e.outputs : undefined; }, { every: 1500, signal, onProgress });
    const files = [];
    for (const out of Object.values(outputs)) for (const f of [...(out.images ?? []), ...(out.gifs ?? []), ...(out.videos ?? [])]) {
      const q = new URLSearchParams({ filename: f.filename, subfolder: f.subfolder ?? '', type: f.type ?? 'output' });
      files.push({ bytes: await api.bytes(`${base}/view?${q}`), ext: extOf(f.filename, 'png') });
    }
    return { files, usd: 0, meta: { prompt: sent.prompt_id } };
  },
};


// ── Comfy Cloud: the same workflows on Comfy's GPUs ──────────────────────────────────────────
// a job is sent like ComfyUI's, watched at /api/jobs/{id}; /api/view answers with a redirect to a signed link,
// which is fetched without the key (the key must not go to the storage host)
const comfyCloud = {
  id: 'comfy-cloud', name: 'Comfy Cloud (ComfyUI workflows, hosted)', kinds: ['image', 'sprite', 'texture', 'video'], keyEnv: 'COMFY_CLOUD_API_KEY', docs: 'https://docs.comfy.org/development/cloud/api-reference', models: {},
  estimate: () => unknown('Comfy Cloud bills GPU time from the subscription\'s credits'),
  async generate(req, { key, fetchImpl = globalThis.fetch, signal, onProgress, config = {} }) {
    const base = config.baseUrl ?? 'https://cloud.comfy.org', api = client({ name: 'Comfy Cloud', headers: { 'x-api-key': key }, fetchImpl, signal });
    const [width, height] = sizeOf(req.aspect);
    let graph;
    if (config.workflow) graph = fill(typeof config.workflow === 'string' ? JSON.parse(config.workflow) : config.workflow, { prompt: req.prompt, negative: req.negative });
    else {
      let checkpoint = req.model ?? config.checkpoint;
      if (!checkpoint) { const info = await api.get(`${base}/api/object_info`); checkpoint = info?.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0]?.[0]; }
      if (!checkpoint) throw new ConnectorError('Comfy Cloud: no checkpoint found. Give one (model: "…") or a workflow of your own.', { connector: 'comfy-cloud' });
      graph = comfyGraph({ prompt: req.prompt, negative: req.negative, checkpoint, width, height });
    }
    const sent = await api.post(`${base}/api/prompt`, { prompt: graph, ...(config.partnerKey ? { extra_data: { api_key_comfy_org: config.partnerKey } } : {}) });
    if (sent?.error || !sent?.prompt_id) throw new ConnectorError(`Comfy Cloud: the workflow was not accepted${sent?.error ? `: ${JSON.stringify(sent.error).slice(0, 300)}` : ''}.`, { connector: 'comfy-cloud', body: sent });
    const job = await waitFor(async () => { const j = await api.get(`${base}/api/jobs/${encodeURIComponent(sent.prompt_id)}`); if (j.status === 'completed') return j; if (['failed', 'cancelled', 'error'].includes(j.status)) throw new ConnectorError(`Comfy Cloud: the job ${j.status}${j.execution_error?.exception_message ? `: ${j.execution_error.exception_message}` : ''}.`, { connector: 'comfy-cloud', body: j }); return undefined; }, { every: 2500, signal, onProgress });
    const files = [];
    for (const out of Object.values(job.outputs ?? {})) for (const f of [...(out.images ?? []), ...(out.video ?? []), ...(out.videos ?? []), ...(out.gifs ?? [])]) {
      const q = new URLSearchParams({ filename: f.filename, subfolder: f.subfolder ?? '', type: f.type ?? 'output' });
      const res = await fetchImpl(`${base}/api/view?${q}`, { headers: { 'x-api-key': key }, redirect: 'manual', signal });
      const to = res.headers.get?.('location');
      files.push(to ? { url: new URL(to, base).href, ext: extOf(f.filename, 'png') } : { bytes: new Uint8Array(await res.arrayBuffer()), ext: extOf(f.filename, 'png') });
    }
    if (!files.length) throw new ConnectorError('Comfy Cloud: the job finished with no file.', { connector: 'comfy-cloud', body: job });
    return { files, meta: { job: sent.prompt_id } };
  },
};

export const ADAPTERS = [comfyui, comfyCloud, higgsfield, minimax, elevenlabs, cartesia, tripo, meshy, bfl, recraft, pixellab, retrodiffusion, stability, fal, replicate, openaiImages, geminiImages, ...MORE_ADAPTERS];
