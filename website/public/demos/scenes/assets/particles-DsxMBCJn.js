import{b as G,N as L,a0 as U,a2 as $,a1 as P,a3 as j,G as N,E as _,ag as R,U as E,R as T}from"./exhibits-BHNi6Nxi.js";const B=`
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint h) { return float(pcg(h) >> 8u) * (1.0 / 16777216.0); }
vec3 rand3(uint h) { return vec3(rnd(h), rnd(h + 1u), rnd(h + 2u)); }
`,I=t=>Object.entries(t).map(([o,r])=>{const f=typeof r=="function"?r():r?.peek?r.peek():r?.value,a=f?.length,c=typeof f=="number"?"float":a===2?"vec2":a===3?"vec3":a===4?"vec4":a===16?"mat4":f&&f.width?f.depth?"sampler3D":"sampler2D":null;return c?`uniform ${c==="sampler3D"?"highp ":""}${c} ${o};
`:""}).join(""),O=(t,o)=>`
in vec4 aPos;                    // where it is · its age
in vec4 aVel;                    // how fast it moves · how long it lives (0: not born yet)
out vec4 oPos; out vec4 oVel;
uniform vec4 uStep;              // seconds this frame · time · a number for chance (the seed and the frame) · how many there are
uniform vec2 uSpawn;             // the first one born this frame · how many are
uniform mat4 uEmitter;           // where the emitter is, in the world
uniform vec4 uShape;             // a box (its half size) · a ball (its radius)
uniform vec3 uVelocity; uniform vec3 uVelSpread; uniform vec2 uLife;
uniform vec3 uGravity;
uniform vec4 uAir;               // drag · turbulence · its grain · its pace
uniform vec3 uFloor;             // on · height · bounce
${o}${B}
// a field that swirls: three waves at right angles, moving
vec3 swirl(vec3 p, float t) { return vec3(sin(p.y * 1.7 + t) + sin(p.z * 1.3 - t * 0.7), sin(p.z * 1.9 + t * 1.1) + sin(p.x * 1.1 + t * 0.6), sin(p.x * 1.5 - t * 0.9) + sin(p.y * 1.2 + t * 1.3)) * 0.5; }
void main() {
  float dt = uStep.x, id = float(gl_VertexID), k = mod(id - uSpawn.x + uStep.w, uStep.w);
  vec3 pos = aPos.xyz, vel = aVel.xyz; float age = aPos.w, life = aVel.w;
  if (k < uSpawn.y) {
    uint h = pcg(uint(gl_VertexID) ^ (uint(uStep.z) * 0x9E3779B9u));
    vec3 r = rand3(h), r2 = rand3(h + 7u);
    vec3 at = (r * 2.0 - 1.0) * uShape.xyz;
    if (uShape.w > 0.0) { float z = r.x * 2.0 - 1.0, a = r.y * 6.2831853, s = sqrt(1.0 - z * z); at = vec3(s * cos(a), z, s * sin(a)) * uShape.w * pow(r.z, 0.3333); }
    pos = (uEmitter * vec4(at, 1.0)).xyz;
    vel = mat3(uEmitter) * (uVelocity + (r2 * 2.0 - 1.0) * uVelSpread);
    life = mix(uLife.x, uLife.y, rnd(h + 13u));
    age = (k + 0.5) / uSpawn.y * dt;                 // born at some moment within the frame, not all at its start: an even stream
    pos += vel * age;
  } else if (age < life) {
    vel += uGravity * dt;
    if (uAir.y > 0.0) vel += swirl(pos * uAir.z, uStep.y * uAir.w + id * 0.001) * uAir.y * dt;
    ${t}
    vel *= exp(-uAir.x * dt);
    pos += vel * dt;
    if (uFloor.x > 0.5 && pos.y < uFloor.y) { pos.y = uFloor.y + (uFloor.y - pos.y) * uFloor.z; vel.y = abs(vel.y) * uFloor.z; vel.xz *= 0.8; }
    age += dt;
  }
  oPos = vec4(pos, age); oVel = vec4(vel, life);
  gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
}`,W="out vec4 o; void main() { o = vec4(0.0); }",q=`
in vec2 corner;
in vec4 aPos; in vec4 aVel;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uSize;              // at birth · at death · stretched along its way by this much
uniform vec4 uColorA; uniform vec4 uColorB;
out vec2 vUv; out vec4 vColor; out float vDepth;
void main() {
  float life = aVel.w, age = aPos.w;
  if (life <= 0.0 || age >= life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vColor = vec4(0.0); vDepth = 0.0; return; }
  float t = clamp(age / life, 0.0, 1.0), size = mix(uSize.x, uSize.y, t);
  vec4 e = viewMatrix * vec4(aPos.xyz, 1.0);
  vec2 off = corner * size;
  if (uSize.z > 0.0) {
    vec3 v = mat3(viewMatrix) * aVel.xyz; float sp = length(v.xy);
    if (sp > 1e-4) { vec2 d = v.xy / sp; off = d * (corner.y * size * (1.0 + sp * uSize.z)) + vec2(-d.y, d.x) * (corner.x * size); }
  }
  e.xy += off;
  vUv = corner + 0.5; vColor = mix(uColorA, uColorB, t); vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}`,H=`
in vec2 vUv; in vec4 vColor; in float vDepth; out vec4 o;
uniform sampler2D tSprite; uniform float uSprite;
${T}
void main() {
  vec2 c = vUv - 0.5;
  vec4 s = uSprite > 0.5 ? texture(tSprite, vUv) : vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.12, length(c)));     // no picture: a soft round dot
  float a = s.a * vColor.a;
  if (a < 0.003) discard;
  vec3 rgb = finish(vColor.rgb * s.rgb, vDepth);
#ifdef ADD
  o = vec4(rgb * a, 1.0);
#else
  o = vec4(rgb, a);
#endif
}`,D=(t,o,r)=>Array.isArray(t)?[Number(t[0]),Number(t[1])]:t==null?[o,r]:[Number(t),Number(t)],A=(t,o)=>Array.isArray(t)?[Number(t[0]),Number(t[1]),Number(t[2])]:t==null?o:[Number(t),Number(t),Number(t)],k=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Y(t,o={}){const r=Math.max(1,Math.floor(o.count??4096)),f=o.blend==="alpha"?"alpha":"add",a=()=>({aPos:{data:new Float32Array(r*4),size:4,dynamic:!0},aVel:{data:new Float32Array(r*4),size:4,dynamic:!0}}),c=[new N({attributes:a(),count:r,mode:"points"}),new N({attributes:a(),count:r,mode:"points"})],s=new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),n=c.map(e=>new N({attributes:{corner:{data:s,size:2},aPos:{size:4,instanced:!0,shared:[e,"aPos"]},aVel:{size:4,instanced:!0,shared:[e,"aVel"]}},count:6,instances:r})),l={uStep:{value:[0,0,0,r]},uSpawn:{value:[0,0]},uEmitter:{value:k},uShape:{value:[0,0,0,0]},uVelocity:{value:[0,2,0]},uVelSpread:{value:[.5,.5,.5]},uLife:{value:[1,2]},uGravity:{value:[0,-3,0]},uAir:{value:[0,0,1,1]},uFloor:{value:[0,0,.4]},...o.uniforms||{}},b=_({vertex:O(o.force||"",I(o.uniforms||{})),fragment:W,uniforms:l,feedback:{oPos:"aPos",oVel:"aVel"},depthTest:!1,depthWrite:!1,cull:"none"}),m={...t.uniforms,uSize:{value:[.15,0,0,0]},uColorA:{value:[1,1,1,1]},uColorB:{value:[1,1,1,0]},tSprite:{value:null},uSprite:{value:0}},M=_({vertex:q,fragment:H,uniforms:m,defines:f==="add"?{ADD:1}:{},blend:f,depthWrite:!1,cull:"none"}),h=new L(n[0],M);h.pickable=!1,h.order=4;const i={rate:null,lifetime:[1,2],color:"#ffffff",opacity:[1,0],size:[.15,0]};let y=0,g=0,S=0,w=0,F=0,p=0,C=0,x=0;const v={node:h,count:r,material:M,step:b,get rate(){return i.rate??r/l.uLife.value[1]},get busy(){return p},get emitting(){return i.emitting!==!1&&v.rate>0},set(e={}){if(Object.assign(i,e),e.lifetime!==void 0&&(l.uLife.value=D(e.lifetime,1,2)),e.spread!==void 0||e.radius!==void 0){const u=A(i.spread,[0,0,0]);l.uShape.value=[u[0],u[1],u[2],Number(i.radius??0)]}if(e.velocity!==void 0&&(l.uVelocity.value=A(e.velocity,[0,2,0])),e.velocitySpread!==void 0&&(l.uVelSpread.value=A(e.velocitySpread,[.5,.5,.5])),e.gravity!==void 0&&(l.uGravity.value=A(e.gravity,[0,-3,0])),(e.drag!==void 0||e.turbulence!==void 0||e.turbulenceScale!==void 0||e.turbulenceSpeed!==void 0)&&(l.uAir.value=[Number(i.drag??0),Number(i.turbulence??0),Number(i.turbulenceScale??1),Number(i.turbulenceSpeed??1)]),(e.floor!==void 0||e.bounce!==void 0)&&(l.uFloor.value=[i.floor==null?0:1,Number(i.floor??0),Number(i.bounce??.4)]),e.size!==void 0||e.stretch!==void 0){const u=D(i.size,.15,0);m.uSize.value=[u[0],u[1],Number(i.stretch??0),0]}if(e.color!==void 0||e.opacity!==void 0){const u=Array.isArray(i.color)&&typeof i.color[0]!="number"?i.color:[i.color,i.color],z=D(i.opacity,1,0),d=E(u[0]),V=E(u[1]);m.uColorA.value=[d[0],d[1],d[2],z[0]],m.uColorB.value=[V[0],V[1],V[2],z[1]]}return e.texture!==void 0&&(m.tSprite.value=e.texture||null,m.uSprite.value=e.texture?1:0),e.seed!==void 0&&(x=Math.abs(Math.floor(Number(e.seed)))||0),v},emit(e=r){return S+=Math.max(0,Math.floor(e)),v},update(e,u){u=Math.min(Math.max(u,0),.1);const z=i.emitting===!1?0:v.rate;g+=z*u;let d=Math.floor(g);if(g-=d,d=Math.min(r,d+S),S=0,d>0)p=Math.max(p,l.uLife.value[1]*1.001+.001+u);else if(p<=0)return v;return p-=u,F+=u,l.uEmitter.value=h.world||k,l.uStep.value=[u,F,(x+ ++C)%16777216,r],l.uSpawn.value=[w,d],w=(w+d)%r,R(e,c[y],c[1-y],b),y=1-y,h.geometry=n[y],v},reset(){for(const e of c)e.touch("aPos").touch("aVel");return g=S=w=C=0,p=0,v},dispose(){for(const e of c)e.dispose();for(const e of n)e.dispose()}};return v.set({lifetime:[1,2],size:[.15,0],color:"#ffffff",opacity:[1,0],...o})}const J=["emitting","rate","lifetime","spread","radius","velocity","velocitySpread","gravity","drag","turbulence","turbulenceScale","turbulenceSpeed","floor","bounce","size","stretch","color","opacity","texture","seed"];function Q(t={}){return G(()=>{const o=new L,r=U("particles",o,{...t,ref:void 0}),f={};let a=null,c=null;for(const s of J)t[s]!==void 0&&$(r,t[s],n=>{f[s]=n,a?.set({[s]:n})},s);return r.__glonAttach=s=>{if(a)return;a=Y(s.lights,{count:P(t.count),blend:P(t.blend),force:P(t.force),uniforms:t.uniforms,...f}),o.add(a.node);const n=t.ref;typeof n=="function"?n(a):n&&n._type==="signal"?n.set(a):n&&typeof n=="object"&&"current"in n&&(n.current=a),c=s.beforeRender((l,b)=>{a.update(b,l),(a.busy>0||a.emitting)&&(s.later||s.invalidate)(r,a.emitting?"particles are being born":"particles are alive")}),s.invalidate(r,"added")},j(()=>{c?.(),a?.dispose()}),r},"Particles")}export{Q as P};
