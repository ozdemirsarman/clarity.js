// dustup/glsl.js — what every surface of the evening agrees on: where the dust is, how the low
// sun (and later the moon) reaches a point through rocks and dust, and what the lamps add.

export const LAMPS = 10;

/** Uniforms + dustAt / sunShadow / dustShadow / lamps / evening. */
export const LIGHT = /* glsl */`
precision highp sampler2DShadow;
uniform sampler2D tDust;        // r: dust per square metre, g: dust × how high it has risen, b: smoke
uniform vec4 uDustWin;          // xy: centre of the map on the flat (x, z); z: 1 / its size in metres
uniform vec3 uSunDir;           // towards the key light: the sun, and after sunset the moon
uniform vec3 uSunColor;
uniform vec3 uSkyColor;         // light from above
uniform vec3 uBounce;           // light off the ground
uniform sampler2DShadow tSun;   // what the key light can see (compared and filtered by the GPU)
uniform mat4 uSunVP;
uniform float uSunTexel;
uniform float uDustShade;
uniform vec3 uLampPos[LAMPS];
uniform vec4 uLampDir[LAMPS];   // xyz: where it points; w: 1 a headlamp, 0 a fire (all round)
uniform vec3 uLampColor[LAMPS];

vec3 dustAt(vec2 xz) { return texture(tDust, (xz - uDustWin.xy) * uDustWin.z + 0.5).rgb; }
float dustTop(vec3 d) { return clamp(d.g / max(d.r, 1e-4), 1.2, 9.0); }
// dust per cubic metre at height y, for a column that holds d.r per square metre
float dustDensity(vec3 d, float y) { float top = dustTop(d); return d.r * smoothstep(top, top * 0.25, y) / (0.625 * top); }

float sunShadow(vec3 p) {
  vec4 q = uSunVP * vec4(p, 1.0);
  vec3 s = q.xyz * 0.5 + 0.5;
  if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float z = s.z - 0.0009, t = uSunTexel * 1.1, lit = 0.0;
  lit += texture(tSun, vec3(s.xy + vec2(-t, -t * 0.4), z));
  lit += texture(tSun, vec3(s.xy + vec2(t * 0.4, -t), z));
  lit += texture(tSun, vec3(s.xy + vec2(-t * 0.4, t), z));
  lit += texture(tSun, vec3(s.xy + vec2(t, t * 0.4), z));
  return lit * 0.25;
}

// how much of the key light gets through the dust on its way to p: with the sun this low a
// wall of dust lays a shadow many car lengths long
float dustTau(vec3 p) {
  float flat_ = max(length(uSunDir.xz), 1e-3);
  vec2 dir = uSunDir.xz / flat_;
  float rise = uSunDir.y / flat_, tau = 0.0, len = 2.5, s = 1.2;
  for (int i = 0; i < DUST_TAPS; i++) {
    float y = p.y + s * rise;
    if (y > 9.0) break;
    tau += dustDensity(dustAt(p.xz + dir * s), y) * len;
    s += len; len *= 1.5;
  }
  return tau;
}
float dustShadow(vec3 p) { return exp(-dustTau(p) * uDustShade); }

vec3 lamps(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    vec3 l = p - uLampPos[i];
    float d2 = dot(l, l);
    if (d2 > 4200.0) continue;
    vec3 ld = l * inversesqrt(d2);
    float cone = mix(1.0, smoothstep(0.85, 0.975, dot(ld, uLampDir[i].xyz)), uLampDir[i].w);
    sum += uLampColor[i] * cone * (0.22 + 0.78 * max(dot(n, -ld), 0.0)) / (1.0 + 0.02 * d2);
  }
  return sum;
}

vec3 evening(vec3 albedo, vec3 n, vec3 p, float key) {
  vec3 light = uSunColor * max(dot(n, uSunDir), 0.0) * key
             + uSkyColor * (0.55 + 0.45 * n.y) + uBounce * (0.5 - 0.5 * n.y)
             + lamps(p, n);
  return albedo * light;
}
`;

/** Value noise, fbm and cell noise on the flat (world metres in, 0…1 out). */
export const NOISE = /* glsl */`
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { return vnoise(p) * 0.55 + vnoise(p * 2.13 + 7.1) * 0.29 + vnoise(p * 4.37 - 3.7) * 0.16; }
// x: distance to the nearest cell wall (a crack), y: a number for the cell
vec2 cracks(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), o = h22(i + g);
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = h21(i + g + 3.3); } else if (d < d2) d2 = d;
  }
  return vec2(d2 - d1, id);
}
`;
