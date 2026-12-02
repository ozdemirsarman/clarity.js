import{a4 as d,a3 as w}from"./exhibits-Cbh94wpL.js";const m=e=>typeof e=="function"?e():e&&typeof e=="object"&&typeof e.get=="function"?e.get():e,h=`
uniform sampler2D tDepth; uniform mat4 uProj;
float viewZ(vec2 uv) { float n = texture(tDepth, uv).x * 2.0 - 1.0; return (uProj[3][2] - n * uProj[3][3]) / (n * uProj[2][3] - uProj[2][2]); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) * (uProj[2][3] * z + uProj[3][3]) - uProj[2].xy * z - uProj[3].xy) / vec2(uProj[0][0], uProj[1][1]), z); }
`;function y(e,{uniforms:i={},stage:x="light",depth:n=!1,defines:v={},update:p=null,name:l="",kind:s="pass"}={}){const r=({renderer:P})=>{const t={...i,tColor:{value:null},uPixel:{value:[1,1]}};n&&(t.tDepth={value:null},t.uProj={value:null});const c=d(e,t,{defines:v});return{stage:x,depth:n,kind:s,name:l,setSize(o,u){t.uPixel.value=[1/o,1/u]},render(o,u,a){t.tColor.value=o,n&&(t.tDepth.value=a.depth,t.uProj.value=a.camera.projection),p?.(a),c.render(P,u)}}};return r.uniforms=i,r}const U=`
in vec2 vUv; out vec4 o;
uniform vec2 uPixel; uniform vec3 uAO;
${h}${w.ign}
vec3 at(vec2 uv) { return viewAt((floor(uv / uPixel + 0.01) + 0.5) * uPixel); }
void main() {
  if (texture(tDepth, vUv).x >= 1.0) { o = vec4(1.0); return; }
  vec3 P = at(vUv);
  vec3 r = at(vUv + vec2(uPixel.x, 0.0)) - P, l = P - at(vUv - vec2(uPixel.x, 0.0));
  vec3 t = at(vUv + vec2(0.0, uPixel.y)) - P, b = P - at(vUv - vec2(0.0, uPixel.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  vec2 reach = 0.5 * uAO.x * vec2(uProj[0][0], uProj[1][1]) / (uProj[2][3] * P.z + uProj[3][3]);
  reach *= min(1.0, 0.15 / reach.y);
  float turn = ign(gl_FragCoord.xy) * 6.2832, shut = 0.0;
  for (int i = 0; i < TAPS; i++) {
    float k = (float(i) + 0.5) / float(TAPS), a = turn + float(i) * 2.39996;
    vec3 v = at(vUv + vec2(cos(a), sin(a)) * reach * k) - P;
    float vv = dot(v, v);
    shut += max(dot(N, v) * inversesqrt(vv + 0.000001) - uAO.y, 0.0) * max(1.0 - vv / (uAO.x * uAO.x), 0.0);
  }
  o = vec4(clamp(1.0 - shut / float(TAPS) * 4.0 * uAO.z, 0.0, 1.0));
}`,b=`
in vec2 vUv; out vec4 o;
uniform sampler2D tAO; uniform vec2 uStep; uniform vec3 uAO;
#ifdef LAST
uniform sampler2D tColor;
#endif
${h}
void main() {
  float z = viewZ(vUv), sum = 0.0, n = 0.0;
  for (int i = -4; i <= 4; i++) {
    vec2 q = vUv + uStep * float(i);
    float w = max(1.0 - abs(viewZ(q) - z) / (0.25 * uAO.x - 0.01 * z), 0.0) + 0.0001;
    sum += texture(tAO, q).x * w; n += w;
  }
#ifdef LAST
  vec4 c = texture(tColor, vUv);
  o = LAST == 2 ? vec4(vec3(sum / n), 1.0) : vec4(c.rgb * (sum / n), c.a);
#else
  o = vec4(sum / n);
#endif
}`;function z({radius:e=.5,strength:i=1,bias:x=.03,samples:n=12,scale:v=1,only:p=!1}={}){return({renderer:l})=>{const s={value:[.5,.03,1]},r={tDepth:{value:null},uProj:{value:null}},P=d(U,{...r,uPixel:{value:[1,1]},uAO:s},{defines:{TAPS:Math.max(1,n|0)}}),t=d(b,{...r,tAO:{value:null},uStep:{value:[0,0]},uAO:s}),c=d(b,{...r,tAO:{value:null},tColor:{value:null},uStep:{value:[0,0]},uAO:s},{defines:{LAST:p?2:1}});let o=null,u=null;return{stage:"light",depth:!0,kind:"ambientOcclusion",setSize(a,g){o?.dispose(),u?.dispose();const f=Math.max(2,Math.round(a*v)),A=Math.max(2,Math.round(g*v));o=l.target(f,A,{format:"rgba8"}),u=l.target(f,A,{format:"rgba8"}),P.uniforms.uPixel.value=[1/a,1/g],t.uniforms.uStep.value=[1/f,0],c.uniforms.uStep.value=[0,1/A]},render(a,g,f){s.value=[m(e),m(x),m(i)],r.tDepth.value=f.depth,r.uProj.value=f.camera.projection,P.render(l,o),t.uniforms.tAO.value=o.texture,t.render(l,u),c.uniforms.tAO.value=u.texture,c.uniforms.tColor.value=a,c.render(l,g)},dispose(){o?.dispose(),u?.dispose()}}}}const O=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec3 uLens;
${h}${w.ign}
float blurAt(vec2 uv) { float d = -viewZ(uv); return clamp(uLens.y * (d - uLens.x) / max(d, 0.0001), -uLens.z, uLens.z); }
void main() {
  float mine = blurAt(vUv), turn = ign(gl_FragCoord.xy) * 6.2832, n = 1.0;
  vec4 c = texture(tColor, vUv);
  vec3 sum = c.rgb;
  vec2 wide = vec2(uPixel.x / uPixel.y, 1.0);
  for (int i = 0; i < TAPS; i++) {
    float far = sqrt((float(i) + 0.5) / float(TAPS)) * uLens.z, a = turn + float(i) * 2.39996;
    vec2 q = (floor((vUv + vec2(cos(a), sin(a)) * far * wide) / uPixel) + 0.5) * uPixel;
    float theirs = blurAt(q);
    if (theirs > mine) theirs = min(abs(theirs), abs(mine) * 2.0);
    float w = smoothstep(far - uPixel.y, far + uPixel.y, abs(theirs));
    sum += texture(tColor, q).rgb * w; n += w;
  }
  o = vec4(sum / n, c.a);
}`;function C({focus:e=5,aperture:i=.015,most:x=.02,samples:n=24}={}){const v={value:[5,.015,.02]};return y(O,{kind:"depthOfField",depth:!0,uniforms:{uLens:v},defines:{TAPS:Math.max(1,n|0)},update(){v.value=[m(e),m(i),m(x)]}})}const j=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel;
float grey(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float greyAt(vec2 at) { return grey(texture(tColor, at).rgb); }
void main() {
  vec4 c = texture(tColor, vUv);
  float m = grey(c.rgb), nw = greyAt(vUv + vec2(-uPixel.x, uPixel.y)), ne = greyAt(vUv + uPixel), sw = greyAt(vUv - uPixel), se = greyAt(vUv + vec2(uPixel.x, -uPixel.y));
  float lo = min(m, min(min(nw, ne), min(sw, se))), hi = max(m, max(max(nw, ne), max(sw, se)));
  if (hi - lo < max(0.04, hi * 0.125)) { o = c; return; }
  vec2 along = vec2((sw + se) - (nw + ne), (nw + sw) - (ne + se));
  along = clamp(along / (min(abs(along.x), abs(along.y)) + max((nw + ne + sw + se) * 0.03125, 0.0078125)), -8.0, 8.0) * uPixel;
  vec3 near = 0.5 * (texture(tColor, vUv - along / 6.0).rgb + texture(tColor, vUv + along / 6.0).rgb);
  vec3 both = 0.5 * near + 0.25 * (texture(tColor, vUv - along * 0.5).rgb + texture(tColor, vUv + along * 0.5).rgb);
  float g = grey(both);
  o = vec4(g < lo || g > hi ? near : both, c.a);
}`;function L(){return y(j,{kind:"fxaa",stage:"screen"})}export{z as a,C as d,L as f};
