import{ad as x,U as v,ae as h}from"./exhibits-BD7atfrX.js";const M=`
uniform vec4 uCoat;              // how much coat, how rough it is · how rough the sheen is
uniform vec3 uSheen;
#ifdef COAT_MAP
uniform sampler2D tCoatMap; uniform vec2 uCoatMap;       // a picture of the coat: its red is how much (where x is 1), its green how rough (where y is 1)
#endif
#ifdef FILM_MAP
uniform sampler2D tFilmMap; uniform vec3 uFilmMap;       // a picture of the film: its red is how much (x), its green how thick, from z nanometres up (y)
#endif
vec3 coatGlint(vec3 N, vec3 P, vec3 V, float rough, float sunlit) {
  float a = max(rough, 0.0525); a *= a; float a2 = a * a;
  vec3 c = glint(uSunDir, uSunLight * sunlit, N, V, vec3(0.0), vec3(0.04), a2);
  for (int i = 0; i < ${h}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += glint(normalize(uPointPos[i].xyz - P), light, N, V, vec3(0.0), vec3(0.04), a2);
  }
  float F = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
#ifdef ENV
  c += envMirror(reflect(-V, N), rough) * (F * uEnv.x);
#else
  c += mix(uGroundLight, uSkyLight, 0.5 + 0.5 * reflect(-V, N).y) * (F / PI);
#endif
  return c;
}
vec3 sheenOf(vec3 L, vec3 light, vec3 N, vec3 V, float r) {
  float NdL = dot(N, L);
  if (NdL <= 0.0) return vec3(0.0);
  float NdV = max(dot(N, V), 1e-4), NdH = max(dot(N, normalize(L + V)), 0.0), inv = 1.0 / max(r * r, 1e-3);
  float D = (2.0 + inv) * pow(max(1.0 - NdH * NdH, 0.0), inv * 0.5) / (2.0 * PI);
  return light * (NdL * D / (4.0 * (NdL + NdV - NdL * NdV)));
}
vec3 sheenGlint(vec3 N, vec3 P, vec3 V, float r, float sunlit) {
  vec3 c = sheenOf(uSunDir, uSunLight * sunlit, N, V, r);
  for (int i = 0; i < ${h}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += sheenOf(normalize(uPointPos[i].xyz - P), light, N, V, r);
  }
  // from all round: the edge of the shape catches the sky
  return c + mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y) * (pow(1.0 - max(dot(N, V), 0.0), 3.0) / PI);
}
`,b=`
uniform vec4 uFilm;              // a film on the surface: how much · how it bends light · its thickness in nm
uniform vec4 uBrush;             // glints drawn out: how much · the direction they are drawn out along, as cos and sin of its turn from the picture's u
#ifdef GLINTS
// how much of one light a surface sends on to the eye as a glint, before the share it throws back:
// rougher along T (at) than along B (ab), or as rough both ways (then it is the round glint of glint())
float glintShare(vec3 L, vec3 N, vec3 V, vec3 T, vec3 B, float at, float ab) {
  float NdL = dot(N, L);
  if (NdL <= 0.0) return 0.0;
  vec3 H = normalize(L + V);
  float NdV = max(dot(N, V), 1e-4), NdH = max(dot(N, H), 0.0), TH = dot(T, H) / at, BH = dot(B, H) / ab, k = TH * TH + BH * BH + NdH * NdH;
  float vis = 0.5 / max(NdL * length(vec3(at * dot(T, V), ab * dot(B, V), NdV)) + NdV * length(vec3(at * dot(T, L), ab * dot(B, L), NdL)), 1e-5);
  return NdL * vis / (PI * at * ab * k * k);
}
// one light's glint as this surface gives it, less the round, bare one shade() has already put in.
// seen: what the film throws back (rgb) and how much of the surface it covers (a)
vec3 glintMore(vec3 L, vec3 light, vec3 N, vec3 V, vec3 T, vec3 B, vec3 f0, float at, float ab, vec4 seen) {
  float s = glintShare(L, N, V, T, B, at, ab);
  if (s <= 0.0) return vec3(0.0);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - max(dot(V, normalize(L + V)), 0.0), 5.0);
#ifdef ANISOTROPY
  return light * mix(F, seen.rgb, seen.a) * s - glint(L, light, N, V, vec3(0.0), f0, ab * ab);
#else
  return light * (seen.rgb - F) * (seen.a * s);
#endif
}
#endif
#ifdef IRIDESCENCE
// what the eye makes of light whose two reflections are this far out of step (nm), for red, green and blue
vec3 filmEye(float gap, vec3 turn) {
  float ph = 6.2831853 * gap * 1e-9;
  vec3 wide = vec3(4.3278e9, 9.3046e9, 6.6121e9);
  vec3 xyz = vec3(5.4856e-13, 4.4201e-13, 5.2481e-13) * sqrt(6.2831853 * wide) * cos(vec3(1.6810e6, 1.7953e6, 2.2084e6) * ph + turn) * exp(-ph * ph * wide);
  xyz.x += 9.7470e-14 * sqrt(6.2831853 * 4.5282e9) * cos(2.2399e6 * ph + turn.x) * exp(-4.5282e9 * ph * ph);
  xyz /= 1.0685e-7;
  return vec3(3.2404542 * xyz.x - 1.5371385 * xyz.y - 0.4985314 * xyz.z, -0.9692660 * xyz.x + 1.8760108 * xyz.y + 0.0415560 * xyz.z, 0.0556434 * xyz.x - 0.2040259 * xyz.y + 1.0572252 * xyz.z);
}
// the share of light a surface throws back with a thin film on it: light mirrored by the film's top meets
// light mirrored where the film ends, in step for some colours and out of step for others
vec3 filmColour(float cos1, float ior, float nm, vec3 f0) {
  float n2 = mix(1.0, ior, smoothstep(0.0, 0.03, nm)), sin2 = (1.0 - cos1 * cos1) / (n2 * n2);
  if (sin2 > 1.0) return vec3(1.0);
  float cos2 = sqrt(1.0 - sin2), r0 = (n2 - 1.0) / (n2 + 1.0);
  float top = r0 * r0 + (1.0 - r0 * r0) * pow(1.0 - cos1, 5.0), through = 1.0 - top;       // thrown back by the film's top, and let through it
  vec3 root = sqrt(clamp(f0, 0.0, 0.9999)), under = (1.0 + root) / (1.0 - root);                // how what is under the film bends light, from how much it throws back
  vec3 r1 = (under - n2) / (under + n2); r1 *= r1;
  vec3 bottom = r1 + (1.0 - r1) * pow(1.0 - cos2, 5.0);                                         // thrown back where the film meets what is under it
  vec3 turn = vec3(n2 < 1.0 ? 0.0 : 3.14159265) + vec3(under.x < n2 ? 3.14159265 : 0.0, under.y < n2 ? 3.14159265 : 0.0, under.z < n2 ? 3.14159265 : 0.0);
  vec3 both = clamp(top * bottom, 0.0, 0.9999), each = sqrt(both), back = through * through * bottom / (1.0 - both);
  vec3 sum = top + back, more = back - through;
  float gap = 2.0 * n2 * nm * cos2;
  more *= each; sum += more * 2.0 * filmEye(gap, turn);
  more *= each; sum += more * 2.0 * filmEye(2.0 * gap, 2.0 * turn);
  return clamp(sum, 0.0, 1.0);        // colours no screen can show come out of this: never less than nothing thrown back, nor more than arrives
}
#endif
`,y=`
#ifdef GLINTS
  {
    vec3 f0g = mix(vec3(0.04) + uF0More, base.rgb, metal), T = normalize(cross(abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), N));
    float ab = max(rough, 0.0525); ab *= ab;
    float at = ab, NdVg = max(dot(N, V), 1e-4);
    vec4 seen = vec4(0.0);
#ifdef ANISOTROPY
    // which way the glints are drawn out: along the picture's u on the surface, turned as asked; with no picture laid on the shape, level round it
    vec3 q1 = dFdx(vW), q2 = dFdy(vW); vec2 e1 = dFdx(vUv), e2 = dFdy(vUv);
    vec3 Tu = cross(q2, N) * e1.x + cross(N, q1) * e2.x; Tu -= N * dot(N, Tu);
    if (dot(Tu, Tu) > 1e-14) T = normalize(Tu);
    T = T * uBrush.y + cross(N, T) * uBrush.z;
    at = mix(ab, 1.0, uBrush.x * uBrush.x);
#endif
    vec3 B = cross(N, T);
#ifdef IRIDESCENCE
    vec2 film = vec2(uFilm.x, uFilm.z);
#ifdef FILM_MAP
    vec4 fm = texture(tFilmMap, vUv);
    film = vec2(film.x * mix(1.0, fm.r, uFilmMap.x), mix(film.y, mix(uFilmMap.z, film.y, fm.g), uFilmMap.y));
#endif
    seen = vec4(filmColour(NdVg, uFilm.y, film.y, f0g), film.x);
#endif
    c += glintMore(uSunDir, uSunLight * sunlit, N, V, T, B, f0g, at, ab, seen);
    for (int i = 0; i < ${h}; i++) {
      vec3 light = lampLight(i, vW, N);
      if (light.r + light.g + light.b > 0.0) c += glintMore(normalize(uPointPos[i].xyz - vW), light, N, V, T, B, f0g, at, ab, seen);
    }
    // a metal mirrors the sky and the ground (shade() has put that in): the film colours it; on anything else it can only add
    c += max(seen.rgb - f0g, -f0g * metal) * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * mix(reflect(-V, N).y, N.y, rough)) * (seen.a * open / PI);
#ifdef ENV
    // the surroundings it mirrors: envLight()'s own fit says what share of them goes by what the surface throws back
    vec4 r4 = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
    vec2 fit = vec2(-1.04, 1.04) * (min(r4.x * r4.x, exp2(-9.28 * NdVg)) * r4.x + r4.y) + r4.zw;
    vec3 far = envMirror(reflect(-V, N), rough);
#ifdef ANISOTROPY
    // drawn out the same way: as if the surface leaned towards the eye across the brushing
    vec3 drawn = envMirror(reflect(-V, normalize(mix(N, cross(cross(B, V), B), uBrush.x * clamp(5.0 * rough, 0.0, 1.0)))), rough);
    c += (drawn - far) * (f0g * fit.x + fit.y) * (uEnv.x * open);
    far = drawn;
#endif
    c += far * (seen.rgb - f0g) * (seen.a * fit.x * uEnv.x * open);
#endif
  }
#endif
`,w=y+`
  if (uSheen.r + uSheen.g + uSheen.b > 0.0) c += uSheen * sheenGlint(N, vW, V, uCoat.z, sunlit);
  vec2 coat = uCoat.xy;
#ifdef COAT_MAP
  { vec4 cm = texture(tCoatMap, vUv); coat *= vec2(mix(1.0, cm.r, uCoatMap.x), mix(1.0, cm.g, uCoatMap.y)); }
#endif
  if (coat.x > 0.0) {
    float Fc = 0.04 + 0.96 * pow(1.0 - max(dot(Ng, V), 0.0), 5.0);
    c = c * (1.0 - coat.x * Fc) + coatGlint(Ng, vW, V, coat.y, sunlit) * coat.x;
    glow *= 1.0 - coat.x * Fc;
  }
`;function T(g,l={}){const e={clearcoat:0,clearcoatRoughness:.05,sheen:"#000000",sheenRoughness:.5,iridescence:0,iridescenceIOR:1.3,iridescenceThickness:400,iridescenceThicknessMinimum:100,anisotropy:0,anisotropyRotation:0,ior:1.5,specular:1,specularColor:"#ffffff",clearcoatMap:null,clearcoatRoughnessMap:null,iridescenceMap:null,iridescenceThicknessMap:null,...l},i=x(g,l),t=i.uniforms,p=i.set;return t.uCoat={value:[0,.05,.5,0]},t.uSheen={value:[0,0,0]},t.uFilm={value:[0,1.3,400,0]},t.uBrush={value:[0,1,0,0]},t.uF0More={value:[0,0,0]},t.tCoatMap={value:null},t.uCoatMap={value:[0,0]},t.tFilmMap={value:null},t.uFilmMap={value:[0,0,100]},i.fragment=i.fragment.replace("/*more-decl*/",M+b).replace("/*more-normal*/","vec3 Ng = N;").replace("/*more-use*/",w),i._key=null,i.set=(f={})=>{p(f),Object.assign(e,f),t.uCoat.value=[Number(e.clearcoat),Number(e.clearcoatRoughness),Number(e.sheenRoughness),0],t.uSheen.value=v(e.sheen);const o=Number(e.iridescenceThickness)>0?Math.min(1,Math.max(0,Number(e.iridescence)||0)):0,r=Math.min(1,Math.max(0,Number(e.anisotropy)||0)),m=Number(e.anisotropyRotation)||0;t.uFilm.value=[o,Math.max(1,Number(e.iridescenceIOR)||1),Math.max(0,Number(e.iridescenceThickness)||0),0],t.uBrush.value=[r,Math.cos(m),Math.sin(m),0];const d=Math.max(1,Number(e.ior)||1.5),n=((d-1)/(d+1))**2*Math.min(1,Math.max(0,Number(e.specular??1))),c=v(e.specularColor);t.uF0More.value=[Math.min(1,n*c[0])-.04,Math.min(1,n*c[1])-.04,Math.min(1,n*c[2])-.04];const s=e.clearcoatMap||e.clearcoatRoughnessMap,u=e.iridescenceMap||e.iridescenceThicknessMap;t.tCoatMap.value=s||null,t.uCoatMap.value=[e.clearcoatMap?1:0,e.clearcoatRoughnessMap?1:0],t.tFilmMap.value=u||null,t.uFilmMap.value=[e.iridescenceMap?1:0,e.iridescenceThicknessMap?1:0,Math.max(0,Number(e.iridescenceThicknessMinimum)||0)];const a={...i.defines||{}},N=!!a.IRIDESCENCE+2*!!a.ANISOTROPY+4*!!a.COAT_MAP+8*!!a.FILM_MAP;return delete a.IRIDESCENCE,delete a.ANISOTROPY,delete a.GLINTS,delete a.COAT_MAP,delete a.FILM_MAP,o>0&&(a.IRIDESCENCE=a.GLINTS=1),r>0&&(a.ANISOTROPY=a.GLINTS=1),s&&(a.COAT_MAP=1),u&&o>0&&(a.FILM_MAP=1),N!==(o>0)+2*(r>0)+4*!!s+8*!!(u&&o>0)&&(i.defines=a,i._key=null),i},i.set({})}export{T as p};
