import{_ as x,N as y,G as w,W as S,Y as g,J as D,Z as M,E as b,$ as p,ae as k,K as N,L as z,X as E}from"./exhibits-BD8S6Q13.js";function L(s,r,a=null){const[e,o,n]=typeof s=="number"?[s,s,s]:s,i=a?2:1,t=new Uint8Array(e*o*n*i),l=f=>f<=0?0:f>=1?255:Math.round(f*255);let u=0;for(let f=0;f<n;f++)for(let d=0;d<o;d++)for(let c=0;c<e;c++){const h=(c+.5)/e,v=(d+.5)/o,m=(f+.5)/n;t[u++]=l(r(h,v,m)),a&&(t[u++]=l(a(h,v,m)))}return{size:[e,o,n],data:t,channels:i}}function P(s){const r=(o,n,i)=>{let t=Math.imul(o,374761393)^Math.imul(n,668265263)^Math.imul(i,1274126177)^Math.imul(s,1442695041);return t=Math.imul(t^t>>>13,1103515245),((t^t>>>16)>>>0)/4294967296},a=o=>o*o*(3-2*o),e=(o,n,i)=>o+(n-o)*i;return(o,n,i)=>{const t=Math.floor(o),l=Math.floor(n),u=Math.floor(i),f=a(o-t),d=a(n-l),c=a(i-u);return e(e(e(r(t,l,u),r(t+1,l,u),f),e(r(t,l+1,u),r(t+1,l+1,u),f),d),e(e(r(t,l,u+1),r(t+1,l,u+1),f),e(r(t,l+1,u+1),r(t+1,l+1,u+1),f),d),c)}}function V({size:s=48,seed:r=1,cover:a=.5,lumps:e=3}={}){const o=P(r|0);return L(s,(n,i,t)=>{const l=n-.5,u=(i-.42)*1.5,f=t-.5,d=1-Math.min(1,Math.hypot(l,u,f)*2.1),c=o(n*e,i*e,t*e)*.6+o(n*e*2.7,i*e*2.7,t*e*2.7)*.28+o(n*e*6.1,i*e*6.1,t*e*6.1)*.12;return Math.max(0,(c-(.62-a*.36))*3.2)*Math.min(1,d*3)*(i<.12?i/.12:1)})}const G=(()=>{const s=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],r=[[1,0,3,2],[4,5,6,7],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]],a=[];for(const[e,o,n,i]of r)for(const t of[e,o,n,e,n,i])a.push(...s[t]);return a})(),T=`
in vec3 position;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec3 cameraPosition; uniform vec3 uSunDir;
out vec3 vP; out float vDepth; flat out vec3 vEye; flat out vec3 vSun; flat out vec3 vSize;
void main() {
  mat4 inv = inverse(modelMatrix);
  vP = position; vEye = (inv * vec4(cameraPosition, 1.0)).xyz; vSun = normalize(mat3(inv) * uSunDir);
  vSize = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
  vec4 e = viewMatrix * modelMatrix * vec4(position, 1.0);
  vDepth = -e.z; gl_Position = projectionMatrix * e;
}`,_=`
in vec3 vP; in float vDepth; flat in vec3 vEye; flat in vec3 vSun; flat in vec3 vSize; out vec4 o;
uniform sampler3D tDensity; uniform sampler3D tNoise;
uniform vec3 uColor;
uniform vec4 uLook;              // density, steps, steps towards the sun, 1: the second channel is heat
uniform vec4 uGlow;              // fire: how strongly it glows · where glowing starts · unused · opacity
uniform vec4 uDetail;            // how much noise eats away, its size, and how sharply
uniform vec3 uDrift;             // where the noise has drifted to
${z}
float dense(vec3 p) {
  float d = texture(tDensity, p).r;
  if (uDetail.x > 0.0 && d > 0.0) {
    float n = texture(tNoise, p * uDetail.y + uDrift).r * 0.65 + texture(tNoise, p * uDetail.y * 2.3 - uDrift * 1.7).r * 0.35;
    d = max(0.0, d - uDetail.x * n * (1.0 - d * 0.6));
  }
  return d;
}
void main() {
  vec3 rd = normalize(vP - vEye), inv = 1.0 / rd;
  vec3 a = -vEye * inv, b = (1.0 - vEye) * inv, lo = min(a, b), hi = max(a, b);
  float t0 = max(max(max(lo.x, lo.y), lo.z), 0.0), t1 = min(min(hi.x, hi.y), hi.z);
  if (t1 <= t0) discard;
  float n = clamp(uLook.y, 4.0, float(STEPS)), dt = (t1 - t0) / n, world = length(rd * vSize) * dt;
  float sunStep = 0.5 / max(uLook.z, 1.0), sunWorld = length(vSun * vSize) * sunStep;
  vec3 p = vEye + rd * (t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453));
  float through = 1.0; vec3 light = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    if (float(i) >= n || through < 0.01) break;
    float d = dense(p);
    if (d > 0.004) {
      float towards = 0.0; vec3 q = p;
      for (int j = 0; j < SUN_STEPS; j++) { if (float(j) >= uLook.z) break; q += vSun * sunStep; towards += dense(q); }
      vec3 c = uColor * (uSunLight * exp(-towards * uLook.x * sunWorld) + mix(uGroundLight, uSkyLight, clamp(p.y, 0.0, 1.0)) * 0.6);
      float heat = uLook.w > 0.5 ? texture(tDensity, p).g : d, hot = smoothstep(uGlow.y, 1.0, heat);
      c += uGlow.x * hot * mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.7, 0.25), hot * hot) * (1.0 + hot);
      float took = 1.0 - exp(-d * uLook.x * world);
      light += through * took * c; through *= 1.0 - took;
    }
    p += rd * dt;
  }
  float alpha = (1.0 - through) * uGlow.w;
  if (alpha < 0.003) discard;
  o = vec4(finish(light / max(1.0 - through, 1e-4), vDepth), alpha);
}
`;function j(s,r={}){const a={data:null,color:"#ffffff",density:4,steps:48,sunSteps:5,fire:0,fireFrom:.25,detail:0,detailScale:2,opacity:1,...r},e={...s.uniforms,tDensity:{value:null},tNoise:{value:null},uColor:{value:[1,1,1]},uLook:{value:[4,48,5,0]},uGlow:{value:[0,.25,0,1]},uDetail:{value:[0,2,0,0]},uDrift:{value:[0,0,0]}},o=b({vertex:T,fragment:_,uniforms:e,defines:{STEPS:96,SUN_STEPS:8},blend:"alpha",depthWrite:!1,cull:"front"});let n=null,i=null,t=null;return o.set=l=>{if(Object.assign(a,l),a.data!==t){if(n?.dispose(),t=a.data,n=null,t){const[u,f,d]=t.size;n=new p({width:u,height:f,depth:d,data:t.data,format:t.channels===2?"rg8":"r8",filter:"linear",wrap:"clamp"})}e.tDensity.value=n}return i||(i=new p({width:32,depth:32,data:k(32,7),format:"r8",filter:"linear",wrap:"repeat"}),e.tNoise.value=i),e.uColor.value=N(a.color),e.uLook.value=[Number(a.density),Number(a.steps),Math.min(8,Number(a.sunSteps)),t&&t.channels===2?1:0],e.uGlow.value=[Number(a.fire),Number(a.fireFrom),0,Number(a.opacity)],e.uDetail.value=[Number(a.detail),Number(a.detailScale),0,0],o},o.drift=(l,u,f)=>{e.uDrift.value[0]=l,e.uDrift.value[1]=u,e.uDrift.value[2]=f},o.dispose=()=>{n?.dispose(),i?.dispose(),n=i=null},o.set({})}const C=["data","color","density","steps","sunSteps","fire","fireFrom","detail","detailScale","opacity"];function A(s={}){return x(()=>{const r=new y(new w({attributes:{position:{data:new Float32Array(G)}}}),null);r.order=2,r.pickable=!1;const a=S("volume",r,s),e={};let o=null,n=null;for(const i of C)s[i]!==void 0&&g(a,s[i],t=>{e[i]=i==="steps"&&t<=4?t*48:t,o?.set({[i]:e[i]})});return a.__glonAttach=i=>{if(o)return;o=r.material=j(i.lights,e);const t=[0,0,0];s.wind!==void 0&&(n=D(l=>{const u=E(s.wind)||[0,0,0];t[0]+=u[0]*l,t[1]+=u[1]*l,t[2]+=u[2]*l,o.drift(t[0],t[1],t[2]),i.invalidate()}))},M(()=>{n?.(),o?.dispose(),r.geometry.dispose()}),a},"Volume")}export{A as V,V as c,L as m};
