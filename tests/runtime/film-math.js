/**
 * The arithmetic of a thin film and of a surface rougher one way than the other, in numbers:
 * what packages/clarity-gl/src/surfaces.js does in its shader, kept beside it line for line.
 * The unit tests hold it to what such a film and such a surface must do (tests/runtime/film.js);
 * the GPU tests hold the shader to it (tests/e2e/run.mjs, "Film and brushing").
 */

// surfaces.js: filmEye() and filmColour()
export function filmColour(cos1, ior, nm, f0) {
  const PI2 = 6.2831853, mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const eye = (gap, turn) => {
    const ph = PI2 * gap * 1e-9, wide = [4.3278e9, 9.3046e9, 6.6121e9], val = [5.4856e-13, 4.4201e-13, 5.2481e-13], pos = [1.6810e6, 1.7953e6, 2.2084e6];
    const xyz = [0, 1, 2].map((i) => val[i] * Math.sqrt(PI2 * wide[i]) * Math.cos(pos[i] * ph + turn[i]) * Math.exp(-ph * ph * wide[i]));
    xyz[0] += 9.7470e-14 * Math.sqrt(PI2 * 4.5282e9) * Math.cos(2.2399e6 * ph + turn[0]) * Math.exp(-4.5282e9 * ph * ph);
    const [x, y, z] = xyz.map((v) => v / 1.0685e-7);
    return [3.2404542 * x - 1.5371385 * y - 0.4985314 * z, -0.9692660 * x + 1.8760108 * y + 0.0415560 * z, 0.0556434 * x - 0.2040259 * y + 1.0572252 * z];
  };
  const n2 = mix(1, ior, smooth(0, 0.03, nm)), sin2 = (1 - cos1 * cos1) / (n2 * n2);
  if (sin2 > 1) return [1, 1, 1];
  const cos2 = Math.sqrt(1 - sin2), r0 = (n2 - 1) / (n2 + 1), top = r0 * r0 + (1 - r0 * r0) * Math.pow(1 - cos1, 5), through = 1 - top;
  const out = [0, 0, 0], turn = [0, 0, 0], more = [0, 0, 0], each = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const root = Math.sqrt(Math.min(0.9999, Math.max(0, f0[i]))), under = (1 + root) / (1 - root);
    let r1 = (under - n2) / (under + n2); r1 *= r1;
    const bottom = r1 + (1 - r1) * Math.pow(1 - cos2, 5), both = Math.min(0.9999, Math.max(0, top * bottom)), back = through * through * bottom / (1 - both);
    turn[i] = (n2 < 1 ? 0 : Math.PI) + (under < n2 ? Math.PI : 0); each[i] = Math.sqrt(both); out[i] = top + back; more[i] = back - through;
  }
  const gap = 2 * n2 * nm * cos2, e1 = eye(gap, turn), e2 = eye(2 * gap, turn.map((v) => 2 * v));
  for (let i = 0; i < 3; i++) { more[i] *= each[i]; out[i] += more[i] * 2 * e1[i]; more[i] *= each[i]; out[i] += more[i] * 2 * e2[i]; out[i] = Math.min(1, Math.max(0, out[i])); }
  return out;
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

// surfaces.js: glintShare(): how much of one light a surface sends on to the eye as a glint, before the share it throws back
export function glintShare(L, N, V, T, B, at, ab) {
  const NdL = dot(N, L);
  if (NdL <= 0) return 0;
  const H = unit([L[0] + V[0], L[1] + V[1], L[2] + V[2]]), NdV = Math.max(dot(N, V), 1e-4), NdH = Math.max(dot(N, H), 0), TH = dot(T, H) / at, BH = dot(B, H) / ab, k = TH * TH + BH * BH + NdH * NdH;
  const vis = 0.5 / Math.max(NdL * Math.hypot(at * dot(T, V), ab * dot(B, V), NdV) + NdV * Math.hypot(at * dot(T, L), ab * dot(B, L), NdL), 1e-5);
  return NdL * vis / (Math.PI * at * ab * k * k);
}

// lit.js: glint(), the round one, without the light and the share thrown back
export function roundShare(L, N, V, a2) {
  const NdL = dot(N, L);
  if (NdL <= 0) return 0;
  const H = unit([L[0] + V[0], L[1] + V[1], L[2] + V[2]]), NdV = Math.max(dot(N, V), 1e-4), NdH = Math.max(dot(N, H), 0), d = NdH * NdH * (a2 - 1) + 1;
  return NdL * a2 / (Math.PI * d * d) * 0.5 / Math.max(NdL * Math.sqrt(a2 + (1 - a2) * NdV * NdV) + NdV * Math.sqrt(a2 + (1 - a2) * NdL * NdL), 1e-5);
}

// the share a bare surface throws back of a light, by the angle between the eye and the light
export function thrown(L, V, f0) { const H = unit([L[0] + V[0], L[1] + V[1], L[2] + V[2]]), k = Math.pow(1 - Math.max(dot(V, H), 0), 5); return f0.map((f) => f + (1 - f) * k); }

// env.js: envLight()'s fit: of the surroundings a surface mirrors, [the share that goes by what it throws back, the share it adds whatever it is]
export function envFit(rough, NdV) {
  const r = [1 - rough, 0.0425 - 0.0275 * rough, 1.04 - 0.572 * rough, 0.022 * rough - 0.04], a = Math.min(r[0] * r[0], Math.pow(2, -9.28 * NdV)) * r[0] + r[1];
  return [-1.04 * a + r[2], 1.04 * a + r[3]];
}
export { unit };
