import{a as Ct,G as ve,N as $,M as Ra,a0 as He,Q as De,O as Va,r as de,R as Ua,T as Xe,L as Ba,X as Ha,P as Oa,S as Ga,i as Jt,j as Zt,z as Te,B as Pe,A as $a,s as he,d as Ut,e as N,b as B,c as Oe,g as Z,f as Ya,l as Se,x as Bt,m as Ka,y as Le,v as Ht,h as vt}from"./Scene-DoSXU_Wf.js";import{l as ea}from"./pack-DBj5YB0I.js";import{a as qe,p as bt,t as dt,b as lt}from"./craftSolid-C6SkJ0DG.js";import{t as We}from"./tugHull-DJN8en_a.js";import{B as ta,b as Ae,u as Xa,T as Qa}from"./land-D1LXvfpu.js";import{a as st,r as Ja}from"./audio-C4-km5kM.js";const we=1024,Za=2048,eo=[0,3,8,15];function aa({count:a,position:s,scale:o,rotation:e=()=>[1,0,0,0],color:t,degree:n=0,sh:c=null,shRange:r=4}){const p=Math.max(1,Math.ceil(a/we)),d=we*p*4;let i=c?Math.max(0,Math.min(3,Math.floor(n))):0;i&&p>Za&&(i=0);const u=eo[i],f=we*p,w=u?new Uint8Array(f*u*4):null,g=127/r,h=new Float32Array(d),v=new Float32Array(d),m=new Float32Array(d),x=new Float32Array(a*3),y=[1/0,1/0,1/0],E=[-1/0,-1/0,-1/0],C=M=>Math.max(0,Math.min(255,Math.round(M*255)));for(let M=0;M<a;M++){const b=s(M),S=o(M),T=e(M),_=t(M),A=M*4,V=Math.hypot(T[0],T[1],T[2],T[3])||1,U=T[0]/V,H=T[1]/V,I=T[2]/V,z=T[3]/V,j=[(1-2*(I*I+z*z))*S[0],2*(H*I+U*z)*S[0],2*(H*z-U*I)*S[0],2*(H*I-U*z)*S[1],(1-2*(H*H+z*z))*S[1],2*(I*z+U*H)*S[1],2*(H*z+U*I)*S[2],2*(I*z-U*H)*S[2],(1-2*(H*H+I*I))*S[2]],O=(F,K)=>j[F]*j[K]+j[3+F]*j[3+K]+j[6+F]*j[6+K];x[M*3]=b[0],x[M*3+1]=b[1],x[M*3+2]=b[2],h[A]=b[0],h[A+1]=b[1],h[A+2]=b[2],h[A+3]=O(2,2),v[A]=O(0,0),v[A+1]=O(0,1),v[A+2]=O(0,2),v[A+3]=O(1,1),m[A]=O(1,2),m[A+1]=C(_[0])+C(_[1])*256,m[A+2]=C(_[2])+C(_[3]??1)*256;for(let F=0;F<3;F++)b[F]<y[F]&&(y[F]=b[F]),b[F]>E[F]&&(E[F]=b[F]);for(let F=0;F<u;F++){const K=c(M,F),G=(F*f+M)*4;w[G]=Math.max(1,Math.min(255,Math.round(K[0]*g)+128)),w[G+1]=Math.max(1,Math.min(255,Math.round(K[1]*g)+128)),w[G+2]=Math.max(1,Math.min(255,Math.round(K[2]*g)+128)),w[G+3]=255}}const P={count:a,centers:x,bounds:a?{min:y,max:E}:{min:[0,0,0],max:[0,0,0]},degree:i,_width:we,_height:p,_a:h,_b:v,_c:m};return u&&(P._sh=w,P._terms=u,P._reach=r),P}function Ot(a,s,o,e){if(e=e||new Uint32Array(s),!s)return e;const t=new Float32Array(s);let n=1/0,c=-1/0;for(let i=0;i<s;i++){const u=o[0]*a[i*3]+o[1]*a[i*3+1]+o[2]*a[i*3+2];t[i]=u,u<n&&(n=u),u>c&&(c=u)}const r=65536,p=c>n?(r-1)/(c-n):0,d=new Uint32Array(r+1);for(let i=0;i<s;i++)d[((t[i]-n)*p|0)+1]++;for(let i=1;i<=r;i++)d[i]+=d[i-1];for(let i=0;i<s;i++)e[d[(t[i]-n)*p|0]++]=i;return e}const to=`
uniform sampler3D tSH; uniform vec4 uSH;             // the terms (a layer each); how many there are, the largest one can be
uniform vec3 uEye;                                   // the eye, in the splats' own space
vec3 shTerm(ivec2 at, int k) { return (texelFetch(tSH, ivec3(at, k), 0).rgb * 255.0 - 128.0) * (uSH.y / 127.0); }
vec3 seen(vec3 base, vec3 centre, ivec2 at) {
  vec3 c = base;
  if (uSH.x > 2.5) {
    vec3 d = normalize(centre - uEye);
    float x = d.x, y = d.y, z = d.z;
    c += 0.4886025119029199 * (-y * shTerm(at, 0) + z * shTerm(at, 1) - x * shTerm(at, 2));
    if (uSH.x > 7.5) {
      float xx = x * x, yy = y * y, zz = z * z, xy = x * y, yz = y * z, xz = x * z;
      c += 1.0925484305920792 * xy * shTerm(at, 3) - 1.0925484305920792 * yz * shTerm(at, 4) + 0.31539156525252005 * (2.0 * zz - xx - yy) * shTerm(at, 5)
         - 1.0925484305920792 * xz * shTerm(at, 6) + 0.5462742152960396 * (xx - yy) * shTerm(at, 7);
      if (uSH.x > 14.5) {
        c += -0.5900435899266435 * y * (3.0 * xx - yy) * shTerm(at, 8) + 2.890611442640554 * xy * z * shTerm(at, 9) - 0.4570457994644658 * y * (4.0 * zz - xx - yy) * shTerm(at, 10)
           + 0.3731763325901154 * z * (2.0 * zz - 3.0 * xx - 3.0 * yy) * shTerm(at, 11) - 0.4570457994644658 * x * (4.0 * zz - xx - yy) * shTerm(at, 12)
           + 1.445305721320277 * z * (xx - yy) * shTerm(at, 13) - 0.5900435899266435 * x * (xx - 3.0 * yy) * shTerm(at, 14);
      }
    }
  }
  return max(c, vec3(0.0));
}`,ao=`
in vec2 position; in float splatIndex;
uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tC;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec2 uViewport; uniform float uSize;
${to}
out vec4 vColor; out vec2 vP; out vec3 vCentre;
void main() {
  int i = int(splatIndex + 0.5); ivec2 at = ivec2(i % ${we}, i / ${we});
  vec4 a = texelFetch(tA, at, 0), b = texelFetch(tB, at, 0), c = texelFetch(tC, at, 0);
  mat4 mv = viewMatrix * modelMatrix;
  vec4 eye = mv * vec4(a.xyz, 1.0), clip = projectionMatrix * eye;
  float edge = 1.3 * clip.w;
  vColor = vec4(0.0); vP = vec2(0.0); vCentre = vec3(0.0);
  if (clip.w <= 0.0 || clip.z < -clip.w || abs(clip.x) > edge || abs(clip.y) > edge) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  // the ellipsoid in the camera's space, then flattened onto the screen (in pixels)
  mat3 shape = mat3(b.x, b.y, b.z, b.y, b.w, c.x, b.z, c.x, a.w), w = mat3(mv);
  vec2 focal = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * uViewport * 0.5;
  float z = -eye.z;
  mat3 j = mat3(focal.x / z, 0.0, 0.0, 0.0, focal.y / z, 0.0, focal.x * eye.x / (z * z), focal.y * eye.y / (z * z), 0.0);
  mat3 t = j * w, seenAs = t * shape * transpose(t);
  float xx = seenAs[0][0] + 0.3, xy = seenAs[0][1], yy = seenAs[1][1] + 0.3;
  float mid = 0.5 * (xx + yy), spread = length(vec2(0.5 * (xx - yy), xy));
  float big = mid + spread, small = max(mid - spread, 0.1);
  // which way the long side lies. Of the two ways to write it, the one that cannot come out as nothing: a shape that lies
  // exactly along the screen's axes has no slant (xy is 0), and the other way then has no length to it
  vec2 dir = spread < 1e-6 ? vec2(1.0, 0.0) : normalize(xx > yy ? vec2(big - yy, xy) : vec2(xy, big - xx));
  vec2 major = min(sqrt(2.0 * big), 1024.0) * dir, minor = min(sqrt(2.0 * small), 1024.0) * vec2(dir.y, -dir.x);
  float g = floor(c.y / 256.0), al = floor(c.z / 256.0);
  vColor = vec4(seen(vec3(c.y - g * 256.0, g, c.z - al * 256.0) / 255.0, a.xyz, at), al / 255.0);
  vP = position;
  vCentre = (modelMatrix * vec4(a.xyz, 1.0)).xyz;
  vec2 centre = clip.xy / clip.w;
  gl_Position = vec4(centre + (position.x * major + position.y * minor) * uSize * 2.0 / uViewport, clip.z / clip.w, 1.0);
}`,oo=a=>`
in vec4 vColor; in vec2 vP; in vec3 vCentre; out vec4 o;
uniform float uOpacity; uniform vec2 uShade;
${a?Ba:"uniform float uScreen;"}
void main() {
  float d = -dot(vP, vP);
  if (d < -4.0) discard;
  float a = exp(d) * vColor.a * uOpacity;
  vec3 c = vColor.rgb;
${a?"  c *= mix(1.0, sunShadow(vCentre, uSunDir), uShade.x);          // the sun's shadow, as dark as `shadow` says: the capture has its own light already":""}
  if (uScreen < 0.5) c = pow(c, vec3(2.2));            // a lens wants linear light; straight to the screen the colours go as captured
  o = vec4(c, a);
}`,no=`
in vec2 position; in float splatIndex;
uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tC;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uSize;
out float vAlpha; out vec2 vP;
void main() {
  int i = int(splatIndex + 0.5); ivec2 at = ivec2(i % ${we}, i / ${we});
  vec4 a = texelFetch(tA, at, 0), b = texelFetch(tB, at, 0), c = texelFetch(tC, at, 0);
  mat4 mv = viewMatrix * modelMatrix;
  vec4 eye = mv * vec4(a.xyz, 1.0), clip = projectionMatrix * eye;
  vAlpha = floor(c.z / 256.0) / 255.0; vP = position;
  if (clip.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  // the ellipsoid as the light sees it, measured in the picture's own halves (no pixels: a shadow map's size is not known here)
  mat3 shape = mat3(b.x, b.y, b.z, b.y, b.w, c.x, b.z, c.x, a.w), w = mat3(mv);
  vec2 f = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  float z = -eye.z, level = step(0.5, projectionMatrix[3][3]);          // a sun sees with no vanishing point, a lamp with one
  mat3 j = level > 0.5 ? mat3(f.x, 0.0, 0.0, 0.0, f.y, 0.0, 0.0, 0.0, 0.0) : mat3(f.x / z, 0.0, 0.0, 0.0, f.y / z, 0.0, f.x * eye.x / (z * z), f.y * eye.y / (z * z), 0.0);
  mat3 t = j * w, seenAs = t * shape * transpose(t);
  float xx = seenAs[0][0], xy = seenAs[0][1], yy = seenAs[1][1];
  float mid = 0.5 * (xx + yy), spread = length(vec2(0.5 * (xx - yy), xy));
  float big = mid + spread, small = max(mid - spread, 1e-9);
  vec2 dir = spread < 1e-12 ? vec2(1.0, 0.0) : normalize(xx > yy ? vec2(big - yy, xy) : vec2(xy, big - xx));
  vec2 major = sqrt(2.0 * big) * dir, minor = sqrt(2.0 * small) * vec2(dir.y, -dir.x);
  gl_Position = vec4(clip.xy / clip.w + (position.x * major + position.y * minor) * uSize, clip.z / clip.w, 1.0);
}`,io=`
in float vAlpha; in vec2 vP; out vec4 o;
uniform float uCut;
void main() { if (exp(-dot(vP, vP)) * vAlpha < uCut) discard; o = vec4(0.0); }`;function Gt(a={}){return Ct(()=>{const s=new Float32Array([-2,-2,2,-2,2,2,-2,-2,2,2,-2,2]),o=new ve({attributes:{position:{data:s,size:2},splatIndex:{data:new Float32Array(1),size:1,instanced:!0,dynamic:!0}},instances:0}),e=new $(o,null);e.order=3,e.pickable=!1;const t=Ra("splats",e,a),n={tA:{value:null},tB:{value:null},tC:{value:null},tSH:{value:null},uSH:{value:[0,1,0,0]},uOpacity:{value:1},uSize:{value:1},uScreen:{value:1},uShade:{value:[.6,0]},uViewport:()=>[1,1]},c={tA:n.tA,tB:n.tB,tC:n.tC,uSize:n.uSize,uCut:{value:.35}};let r=null,p=[],d=null,i=null,u=!1,f=!1,w=0,g=null;const h=He.create(),v=[0,0,0];n.uEye=()=>(d&&(He.invert(h,e.world),He.transformPoint(v,h,d.camera.position)),v);const m=[NaN,NaN,NaN],x=[0,0,0],y=He.create(),E=b=>{if(!r||b.length!==r.count)return;const S=o.attributes.splatIndex.data;for(let T=0;T<b.length;T++)S[T]=b[T];o.touch("splatIndex"),Ha(a.onSort)?.(performance.now()-w),d?.invalidate("splats")},C=()=>{if(!(!r||!r.count)){if(u){f=!0;return}w=performance.now(),i?(u=!0,i.postMessage({row:x.slice()})):E(Ot(r.centers,r.count,x))}},P=()=>{!d||!r||(He.multiply(y,d.camera.view,e.world),x[0]=y[2],x[1]=y[6],x[2]=y[10],(Math.abs(x[0]-m[0])+Math.abs(x[1]-m[1])+Math.abs(x[2]-m[2])>.01||Number.isNaN(m[0]))&&(m[0]=x[0],m[1]=x[1],m[2]=x[2],C()))};n.uViewport=()=>(P(),[d?d.canvas.width:1,d?d.canvas.height:1]);const M=b=>{for(const _ of p)_.dispose();if(p=[],r=b||null,m[0]=NaN,i?.terminate(),i=null,u=!1,g??=new Xe({width:1,height:1,depth:1,data:new Uint8Array([128,128,128,255]),format:"rgba8",filter:"nearest",wrap:"clamp"}),n.tSH.value=g,n.uSH.value=[0,1,0,0],!r){o.instances=0,n.tA.value=n.tB.value=n.tC.value=null;return}const S=_=>{const A=new Xe({width:r._width,height:r._height,data:_,format:"rgba32f",filter:"nearest"});return p.push(A),A};if(n.tA.value=S(r._a),n.tB.value=S(r._b),n.tC.value=S(r._c),r._sh){const _=new Xe({width:r._width,height:r._height,depth:r._terms,data:r._sh,format:"rgba8",filter:"nearest",wrap:"clamp"});p.push(_),n.tSH.value=_,n.uSH.value=[r._terms,r._reach,0,0]}const T=new Float32Array(Math.max(1,r.count));for(let _=0;_<r.count;_++)T[_]=_;if(o.attributes.splatIndex.data=T,o.touch("splatIndex"),o.instances=r.count,r.count>2e4&&typeof Worker<"u"&&typeof Blob<"u"&&typeof URL<"u"&&URL.createObjectURL)try{const _=`const sortSplats = ${Ot.toString()}; let centers = null, count = 0; onmessage = (e) => { if (e.data.centers) { centers = e.data.centers; count = e.data.count; return; } const order = sortSplats(centers, count, e.data.row); postMessage({ order }, [order.buffer]); };`;i=new Worker(URL.createObjectURL(new Blob([_],{type:"text/javascript"}))),i.onmessage=A=>{u=!1,E(A.data.order),f&&(f=!1,C())},i.onerror=()=>{i?.terminate(),i=null,u=!1,C()},i.postMessage({centers:r.centers.slice(),count:r.count})}catch{i=null}};return De(t,a.data,b=>M(b)),De(t,a.opacity,b=>{n.uOpacity.value=Number(b??1)}),De(t,a.size,b=>{n.uSize.value=Number(b??1)}),De(t,a.shadow,b=>{n.uShade.value=[Math.max(0,Math.min(1,Number(b??.6))),0]}),De(t,a.shadowCut,b=>{c.uCut.value=Number(b??.35)}),De(t,a.castShadow,b=>{e.layers=b?3:1}),t.__glonAttach=b=>{d=b;const S=!!Va(a.receiveShadow);S?Object.assign(n,{...b.lights.uniforms,...n,uScreen:b.lights.uniforms.uScreen}):n.uScreen=b.lights.uniforms.uScreen,e.material=de({vertex:ao,fragment:oo(S),uniforms:n,blend:"alpha",depthWrite:!1,cull:"none"}),e.material.cast=de({vertex:no,fragment:io,uniforms:c,cull:"none"}),e.material.cast.depthOnly=!0},Ua(()=>{for(const b of p)b.dispose();g?.dispose(),i?.terminate(),o.dispose()}),t},"Splats")}const oa="/demos/scenes/assets/cavern-BVokwT9-.webp",so="/demos/scenes/assets/cavern-field-CzwB8wOO.webp",ro="/demos/scenes/assets/cavern-vault-BMlo_xwh.webp",lo="/demos/scenes/assets/cavern-vault-depth-DjLQvLKW.webp",na=Math.hypot(8.5,.75),Mt=.75/na,zt=8.5/na,Pt=Math.tan(21*Math.PI/180),co=Pt*16/9,ia=1/70,po=1/3.1-ia,Ge=a=>({value:a}),ct=(a,s,o)=>Math.min(o,Math.max(s,a));function sa(a,s,o){const e=(2*a-1)*co,t=(1-2*s)*Pt;return[o*e,2.45+o*(-Mt+t*zt),8.5+o*(-zt-t*Mt)]}function $t(a){const s=document.createElement("canvas");s.width=a.width,s.height=a.height;const o=s.getContext("2d",{willReadFrequently:!0});o.drawImage(a,0,0);const e=o.getImageData(0,0,s.width,s.height).data,t=s.width,n=s.height;return function(r,p){const d=ct(r,0,.999999)*(t-1),i=ct(p,0,.999999)*(n-1),u=Math.floor(d),f=Math.floor(i),w=d-u,g=i-f,h=(u+f*t)*4,v=e[h]+(e[h+4]-e[h])*w,m=e[h+4*t]+(e[h+4*t+4]-e[h+4*t])*w;return 1/(ia+(v+(m-v)*g)*po/255)}}const Ye=[.03479,.259668,.930656,.523694],Yt=a=>1-Math.abs(1-(a%2+2)%2);function mo(a,s){const o=$t(a),e=$t(s);function t(v,m){const x=o(v,m),y=Math.max(-v,v-1,-m,m-1);if(y<=0)return x;const E=Yt(Ye[0]+Ye[2]*v),C=Yt(Ye[1]+Ye[3]*m),P=ct((m-1.03)*8,0,1),M=Mt-(1-2*m)*Pt*zt,b=e(E,C)*(1-P)+P*2.58/Math.max(.1,M);return x+(b-x)*ct(y*37,0,1)}const n=(v,m)=>sa(v,m,t(v,m)),c=[.008,.018,.034,.055,.08,.12,.16,.2,.25,.3,.36,.43,.52,.64,.8,1.02,1.36,1.72,2.1],r=v=>[...c.toReversed().map(m=>-m),...Array.from({length:v+1},(m,x)=>x/v),...c.map(m=>1+m)],p=r(246),d=r(137),i=p.length,u=d.length,f=new Float32Array(i*u*3),w=new Float32Array(i*u*2),g=new Uint16Array((i-1)*(u-1)*6);let h=0;for(let v=0;v<u;v++)for(let m=0;m<i;m++){const x=v*i+m,y=p[m],E=d[v];if(f.set(n(y,E),3*x),w.set([y,E],2*x),m===0||v===0)continue;const C=x-i-1,P=x-i,M=x-1;Math.abs(f[3*C+2]-f[3*x+2])<Math.abs(f[3*P+2]-f[3*M+2])?g.set([C,M,x,C,x,P],h):g.set([C,M,P,P,M,x],h),h+=6}return{geometry:new ve({attributes:{position:{size:3,data:f},uv:{size:2,data:w}},index:g}),project:n}}const uo=`
in vec3 position;in vec2 uv;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 night,tones;
out vec2 vSite;out vec3 vWorld;
float footprint(vec2 q,vec2 center,vec2 halfAxes){vec2 p=(q-center)/halfAxes;return exp(-dot(p,p)*1.72);}
void main(){
 vec3 p=position;float t=night.x;
 // As the mycelium responds, the stems bend towards the cavern mouth.
 // Modulate around the stem attachments so the rock beneath them stays put.
 float high=footprint(uv,vec2(.286,.205),vec2(.195,.116));
 float farCap=footprint(uv,vec2(.383,.431),vec2(.063,.052));
 float movement=sin(t*.74+uv.x*4.4)*.012+sin(t*.39)*.006;
 p.x+=(high+farCap)*night.w*(movement+.021*tones.x*sin(t*3.6));
 p.y+=high*night.w*(.008*sin(t*.78+uv.y*6.)+.016*tones.y);
 vWorld=p;vSite=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,fo=`
in vec2 vSite;in vec3 vWorld;
uniform vec3 cameraPosition;uniform sampler2D caveColor,caveDepth,caveVault;
uniform vec4 night,tones;
out vec4 pixel;
float field(vec2 p,vec2 center,vec2 radius){
 vec2 q=(p-center)/radius;return exp(-dot(q,q));
}
float cone(vec3 pos,vec3 axis,float width,float spread,vec3 rd,float travel){
 // Integrate the glowing core across the view segment, shortening the path
 // automatically when a stalactite or the near bank crosses the shaft.
 vec3 offset=cameraPosition-pos;
 vec3 q=offset-axis*dot(axis,offset),v=rd-axis*dot(axis,rd);
 float ray=clamp(-dot(q,v)/max(dot(v,v),.0001),0.,travel);
 float along=dot(offset+ray*rd,axis);
 float radius=width+spread*max(0.,along);
 vec3 perp=q+v*ray;
 return exp(-dot(perp,perp)/max(radius*radius,.004))*smoothstep(0.,1.8,along)
       *(1.-smoothstep(5.,15.,along))*smoothstep(.1,1.6,ray)*min(1.,radius/max(.15,length(v)));
}
void main(){
 vec2 uv=vSite;vec3 maps=texture(caveDepth,uv).rgb;
 vec3 c=texture(caveColor,uv).rgb;
 float fringe=max(max(-uv.x,uv.x-1.),max(-uv.y,uv.y-1.));
 // Only the original central image carries the high-frequency scene detail.
 // Overscan fades to the registered photographic extension instead of reflecting the canopy.
 if(fringe>-.002) {
  vec2 outer=vec2(.034790,.259668)+uv*vec2(.930656,.523694);
  outer=1.-abs(1.-mod(outer+2.,2.));
  c=mix(c,texture(caveVault,outer).rgb,smoothstep(-.002,.007,fringe));
  maps.b*=1.-smoothstep(.0,.02,fringe);
 }
 float t=night.x,s=night.w,excitation=night.y,em=maps.b;
 float blue=field(uv,vec2(.278,.218),vec2(.197,.132));
 float reed=field(uv,vec2(.248,.442),vec2(.136,.078));
 float ember=field(uv,vec2(.092,.565),vec2(.136,.113));
 float glass=field(uv,vec2(.383,.444),vec2(.082,.076));
 // Follow real radial gill direction outward from the stem–cap junction.
 vec2 q=uv-vec2(.254,.267);q.x*=1.7778;
 float radius=length(q);float ray=atan(q.y,q.x);
 float traveling=.5+.5*sin(radius*54.-t*2.20+sin(ray*4.)*.62);
 float small=.5+.5*sin(t*.88+radius*8.+uv.y*7.);
 float light=blue*(.046*small+tones.y*(.09+.20*traveling)+excitation*.060)
            +reed*(.039*small+tones.x*.28)+glass*(.03+tones.y*.21);
 c+=light*em*vec3(.30,.65,.79)*(1.-c*.50);
 c+=ember*em*(.05*small+tones.z*(.13+.26*traveling))*vec3(.83,.43,.105);
 // Amber and aquamarine bleed into nearby rock on every call.
 c+=vec3(.043,.030,.010)*tones.z*field(uv,vec2(.21,.56),vec2(.39,.38))*(1.-maps.g);
 c+=vec3(.008,.037,.054)*tones.y*field(uv,vec2(.25,.29),vec2(.36,.35))*(1.-maps.g);
 vec3 delta=vWorld-cameraPosition;float travel=length(delta);vec3 rd=delta/max(.001,travel);
 float shaft=cone(vec3(8.6,4.38,-12.2),normalize(vec3(-.53,-.54,.41)),.23,.09,rd,travel)
           +.42*cone(vec3(8.95,4.34,-12.4),normalize(vec3(-.57,-.54,.4)),.10,.065,rd,travel);
 float mist=field(uv,vec2(.755,.484),vec2(.17,.080));
 float drift=sin(vWorld.x*.49-vWorld.z*.31+t*.19)+.42*cos(vWorld.z*.50+t*.25);
 c+=vec3(.094,.072,.040)*shaft*(.61+.15*drift)*s;
 c+=vec3(.024,.046,.057)*mist*(.32+.14*drift+.34*excitation)*s;
 pixel=vec4(c*mix(1.,.32,night.z),1.);
}`,ho=`
in vec3 position;in vec4 spawn;in vec4 drift;
uniform mat4 viewMatrix,projectionMatrix;uniform vec4 night,tones;
out vec2 vUv;out vec3 vTint;out float vPower;
void main(){
 float t=night.x,phase=drift.x*6.28318,excitation=night.y;
 vec3 p=spawn.xyz;float driftTime=t*mix(.038,.077,drift.w);
 float rise=fract(driftTime+drift.w);
 p.y+=rise*(.32+.65*drift.y);
 p.x+=sin(t*.39+phase+p.z)*(.05+.13*drift.y);
 p.z+=cos(t*.32+phase+p.x)*.16;
 vec4 q=viewMatrix*vec4(p,1.);
 float flash=.5+.5*sin(t*1.11+phase+rise*2.);
 float fade=smoothstep(0.,.20,rise)*(1.-smoothstep(.77,1.,rise));
 float r=(.006+.009*drift.y)*(.7+.35*flash);
 r=max(r,-q.z*.00055);
 q.xy+=position.xy*r*vec2(1.0+.34*drift.x,.94);
 gl_Position=projectionMatrix*q;vUv=position.xy;
 vec3 tint=mix(vec3(.34,.92,.90),vec3(.98,.64,.34),spawn.w);
 vTint=mix(tint,vec3(.73,.68,1.),smoothstep(.87,.99,drift.z)*.73);
 vPower=fade*(.26+.41*flash+.24*excitation)*night.w;
}`,vo=`
in vec2 vUv;in vec3 vTint;in float vPower;out vec4 pixel;
void main(){float d=dot(vUv,vUv);if(d>1.)discard;
 float a=vPower*(exp(-d*12.)+.24*exp(-d*3.))*(1.-smoothstep(.5,1.,d));
 pixel=vec4(vTint*a,a);
}`;function xo(a,s){let o=672039;const e=()=>(o=Math.imul(o,1664525)+1013904223>>>0,o/4294967296),t=[[.253,.32,.23,.2],[.12,.479,.16,.18],[.415,.439,.14,.11],[.677,.48,.28,.14]],n=155,c=[],r=[];for(let i=0;i<n;i++){const u=t[Math.floor(e()*t.length)],f=u[0]+(e()-.5)*u[2],w=u[1]+(e()-.5)*u[3],g=a(f,w),h=.72+e()*.23,v=[g[0]*h,2.45+(g[1]-2.45)*h,8.5+(g[2]-8.5)*h];c.push(...v,Math.min(1,Math.max(0,(.52-f)*1.65+e()*.42))),r.push(e(),e(),e(),e())}const p=new ve({instances:n,attributes:{position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},spawn:{size:4,instanced:!0,data:Float32Array.from(c)},drift:{size:4,instanced:!0,data:Float32Array.from(r)}}}),d=new $(p,de({vertex:ho,fragment:vo,uniforms:s,blend:"add",depthWrite:!1,cull:"none"}));return d.cull=!1,d.name="Fungal spore fall",d.order=18,d}function go(){const a=new $,s=Ge([0,0,0,1]),o=Ge([0,0,0,0]),e={caveColor:Ge(null),caveDepth:Ge(null),caveVault:Ge(null),night:s,tones:o};let t=!1,n,c,r=(i,u)=>sa(i,u,12);const p=i=>{i?.dispose(),i?.data?.close?.()},d=Promise.all([oa,so,ro,lo].map(i=>ea(i,{srgb:!1,wrap:"clamp",anisotropy:4}))).then(([i,u,f,w])=>{if(t){[i,u,f,w].forEach(p);return}e.caveColor.value=i,e.caveDepth.value=u,e.caveVault.value=f;const g=mo(u.data,w.data);p(w),r=g.project,n=new $(g.geometry,de({vertex:uo,fragment:fo,uniforms:e,cull:"none"})),n.cull=!1,n.order=-28,n.name="Mere banks, canopy and cave vault",c=xo(r,{night:s,tones:o}),a.add(n,c)});return{root:a,ready:d,get reflection(){return e.caveColor.value},get field(){return e.caveDepth.value},get vault(){return e.caveVault.value},vaultFrame:Ye,project(i,u){return r(i,u)},update(i,u={}){s.value=[i,u.signal??0,u.lens??0,u.soft?.42:1];const f=u.chimes??[-100,-100,-100];o.value=[...f.map(w=>Math.exp(-Math.max(0,i-w)*1.05)),0]},dispose(){t=!0,n?.geometry.dispose(),c?.geometry.dispose(),p(e.caveColor.value),p(e.caveDepth.value),p(e.caveVault.value)}}}const yo="/demos/scenes/assets/opal-BtQ2IM33.webp",xt=Math.PI*2,kt=(a,s,o)=>Math.max(s,Math.min(o,a)),Ee=a=>{const s=kt(a,0,1);return s*s*(3-2*s)},rt=a=>({value:a});function gt(a,s,o){const e=Math.abs(a),t=Math.sin(Math.PI*s),n=1.57*a,c=.675-.1*e-.53*e**1.49-.49*e**3,r=.039*Math.sin(34*e+1.12)*Math.sin(Math.PI*e)**1.7,p=-.97+.47*e-.08*Math.sin(1.49*Math.PI*e)**2+.3*Math.sin(Math.PI*e)**1.55+r*.69,d=(c+p)*.5,i=(c-p)*.5*(1-Ee((e-.785)/.215)),u=d+i*(1-2*s),f=Math.exp(-((e/.184)**2.04)),w=.058*(1-e)*Math.sin(Math.PI*(.91*s+.055)),g=(.039*(1-e*e)+.149*f)*Math.pow(Math.max(0,t),.68);return[n,w+o*g+.035*e*e-.043*e*s,u]}function wo(){const a=[],s=[],o=[],e=(d,i,u,f,w=1)=>(a.push(...d),s.push(i,u,f,w),a.length/3-1),t=(d,i,u,f=!1)=>{const w=a.length/3;for(let g=0;g<=i;g++)for(let h=0;h<=d;h++)if(u(h/d,g/i),h&&g){const v=w+g*(d+1)+h,m=v-1,x=v-d-1,y=x-1;f?o.push(y,v,x,y,m,v):o.push(y,x,v,y,v,m)}};for(const d of[1,-1])t(96,36,(i,u)=>{const f=2*i-1;e(gt(f,u,d),f,u,0,d)},d<0);function n(d,i,u,f,w,g,h=1){t(g,w,(v,m)=>{const x=d(m),y=d(Math.max(0,m-.001)),E=d(Math.min(1,m+.001));let C=E[0]-y[0],P=E[1]-y[1],M=E[2]-y[2];const b=Math.hypot(C,P,M)||1;C/=b,P/=b,M/=b;const S=Math.hypot(C,M)||1,T=M/S,_=-C/S,A=P*_,V=M*T-C*_,U=-P*T,H=i(m),I=Math.cos(xt*v)*H,z=Math.sin(xt*v)*H*h;e([x[0]+I*T+z*A,x[1]+z*V,x[2]+I*_+z*U],v,m,u,f)})}for(const d of[-1,1]){n(i=>[d*(.142+.148*Math.sin(i*2.8)),.014+.088*i+.102*i**2+.019*Math.sin(i*4),.525+.291*Math.sin(i*2.45)],i=>.065*(1-i)**.74+5e-4,1,d,36,12,.59);for(let i=0;i<5;i++)n(u=>{const f=d*(.095+.104*u),w=.36+i*.055-.09*u*u,g=gt(f,w,-1);return g[1]-=.002,g},u=>.009*(Math.sin(Math.PI*u)**.65+.04),6,d,20,6,.62);n(i=>[d*(.044+.042*i+.14*i*i+.049*Math.sin(4.3*i)),.027-.051*i+.12*i*i,-.58-1.49*i-.17*i*i],i=>.044*(1-i)**.79+.0014,3,d,66,10,.72),t(22,8,(i,u)=>{const f=Math.sin(Math.PI*i)**1.35*u*(1-u*.48);e([d*(.034+.047*u+.055*i),.113-.125*i+f*.28,-.26-.54*i],i,u,5,d)})}n(d=>[(d-.5)*.28,-.004-.021*Math.sin(Math.PI*d),.669+.02*Math.cos((d-.5)*Math.PI)],d=>.0095*(.12+Math.sin(Math.PI*d)),6,1,22,7,.6);function r(d){const i=gt(.117*d,.16,1),u=[i[0]+.008*d,i[1]+.012,i[2]+.024];t(25,14,(f,w)=>{const g=xt*f,h=Math.PI*w,v=Math.sin(h),m=Math.cos(g)*v,x=Math.cos(h),y=Math.sin(g)*v;e([u[0]+.061*m,u[1]+.048*x,u[2]+.058*y],m*d,x,2,y)})}r(-1),r(1);const p=new ve({attributes:{position:{data:new Float32Array(a)},detail:{size:4,data:new Float32Array(s)}},index:new Uint16Array(o)});return p.bounds={center:[0,0,-.45],radius:2.4},p}const bo=`
in vec3 position;
in vec4 detail;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 current;
uniform float mirror;
uniform vec3 cameraPosition;
out vec3 vWorld,vLocal;
out vec4 vSkin;
void main(){
 vec3 p=position;
 float t=current.x,s=abs(p.x)*.637;
 float flap=t*2.20+.49*sin(t*.67)+current.z*.71;
 float span=pow(s,1.32);
 float side=sign(p.x);
 float chord=mix(detail.y,.48,smoothstep(.79,1.,s));
 float wave=sin(flap-2.11*s+side*.085-1.35*chord);
 float second=sin(flap*.5-2.3*s+1.68*chord);
 if(detail.z<.5){
   float fold=.18+.35*wave+.11*second;
   p.y+=span*fold+span*.27*current.z+.085*s*chord*sin(flap-3.3*s-2.31*chord);
   p.z+=.105*span*sin(flap-3.33*s-2.09*chord);
   p.x*=1.-.063*span*(1.-wave)*.5;
 }else if(detail.z>2.5&&detail.z<3.5){
   float u=chord;
   p.x+=u*u*(.29*sin(t*1.57-5.8*u+.43*detail.w)+.147*detail.w*sin(t*.81-5.5*u));
   p.y+=u*u*(.19*sin(t*1.74-4.56*u+.59*detail.w)+.14*detail.w)+.10*u*current.z;
   if(detail.w>0.){p.z+=.39*u*u*(1.-current.z);p.x+=.16*u*u*(1.-current.z);}
 }else if(detail.z>.5&&detail.z<1.5){
   p.x+=detail.w*.012*chord*sin(t*2.4+.8*detail.w);
   p.y+=.012*chord*cos(t*2.3);
 }
 vec4 w=modelMatrix*vec4(p,1.);
 if(detail.z>2.5&&detail.z<3.5){
   // The filament drags through the water after the trunk has turned. Solve its
   // elevation in world space to retain buoyancy as the body banks over it.
   float signY=1.-2.*mirror;
   float centre=(modelMatrix*vec4(0.,0.,0.,1.)).y;
   float bath=(detail.w>0.?.55:.21)*detail.y*(1.-current.z);
   float freeEnd=centre+signY*(.035+.082*sin(t*1.3-detail.y*4.+detail.w*.65)-bath-.96*current.z*detail.y);
   w.y=mix(w.y,freeEnd,smoothstep(.05,.96,detail.y)*.90);
 }
 vWorld=w.xyz;vLocal=position;vSkin=detail;
 if(mirror>.5){w.x+=.021*sin(w.z*15.+w.x*5.-t*1.7)+.014*sin(w.z*37.+t*1.2);}
 vec4 clip=projectionMatrix*viewMatrix*w;
 if(mirror>.5||w.y<-.018){
   // The terrain plate reconstructs very shallow water. Depth-test against the
   // real shore along the eye ray while retaining the ray's refracted image.
   float inset=mirror>.5?.022:.035+.020*clamp(-w.y,0.,1.);
   float k=(cameraPosition.y+inset)/max(.01,cameraPosition.y-w.y);
   vec3 hit=mix(cameraPosition,w.xyz,k);
   vec4 surface=projectionMatrix*viewMatrix*vec4(hit,1.);
   clip.z=surface.z*clip.w/surface.w;
 }
 gl_Position=clip;
}`,Mo=`
in vec3 vWorld,vLocal;
in vec4 vSkin;
uniform vec4 current;
uniform vec3 cameraPosition;
uniform float mirror;
uniform sampler2D opal;
out vec4 pixel;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.73,291.35)))*15374.324);}
void main(){
 float t=current.x,call=current.y,reveal=current.z,lum=current.w;
 float kind=vSkin.z,s=abs(vSkin.x),v=vSkin.y,side=vSkin.w;
 vec3 V=normalize(cameraPosition-vWorld);
 vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));if(dot(N,V)<0.)N=-N;
 vec3 L=normalize(vec3(-.42,.81,.37)),H=normalize(L+V);
 float fres=pow(1.-max(0.,dot(N,V)),2.1);
 float key=max(0.,dot(N,L)),gloss=pow(max(0.,dot(N,H)),38.);
 vec3 col=vec3(.1,.3,.34);
 float a=1.;
 if(kind<.5){
   float wave0=sin(s*12.4-v*6.3+sin(v*9.+s*4.)*.54);
   float irid=.5+.5*sin(s*7.5+v*2.19+N.x*3.4+fres*2.1+.38*wave0);
   vec3 lapis=vec3(.028,.102,.174),teal=vec3(.064,.32,.36),violet=vec3(.279,.222,.453);
   col=mix(lapis,mix(teal,violet,irid),.30+.63*key);
   // An original dorsal pigment atlas follows the chord of the moving fin.
   vec2 coord=vec2(.04+.87*s+.029*sin(v*3.3)*v,.05+.87*v+.035*sin(s*5.8));
   coord+=sign(vSkin.x)*.015*vec2(sin(5.*v),cos(3.*s));
   vec3 film=texture(opal,coord).rgb;
   float pigment=dot(film,vec3(.24,.65,.11)), light=.54+.6*key;
   vec3 dyed=film*vec3(.89,1.11,1.13)*light;
   col=mix(col,dyed,.76)+max(0.,pigment-.32)*vec3(.04,.17,.18);
   // Tendons fan backwards from each shoulder. Finer rays branch between them;
   // their depth under the epidermis changes the local light transmission.
   float q=(s+.09*v+.039*sin(v*3.7+s*3.)+.071*v*v*(1.-s))*22.5;
   float ribD=abs(fract(q+.5)-.5);
   float ribs=exp(-ribD*22.)*smoothstep(.042,.22,v)*smoothstep(.07,.26,s);
   float ribPhase=q*2.+v*.941+.27*sin(v*8.+s*8.);
   float rays=exp(-abs(fract(ribPhase+.5)-.5)*24.)*smoothstep(.27,.87,v);
   float scute=(.5+.5*cos((s*98.+v*2.)*6.283))*(.5+.5*cos((v*38.+s*3.)*6.283));
   float pores=hash(floor(vec2(s*438.,v*203.)))-.5;
   float etched=ribs+ .30*rays;
   col*=.93+.036*scute+pores*.067-etched*.16;
   col+=etched*mix(vec3(.044,.111,.097),vec3(.076,.169,.19),irid);
   float pulse=exp(-pow((v+s*.67-fract(t*.24)*1.86+.17)*5.8,2.));
   float scallop=.011*sin(s*31.)+.007*sin(s*82.);
   float trim=exp(-pow((v-.909-scallop)*54.,2.))*smoothstep(.19,.33,s);
   float leading=exp(-pow((v-.023)*62.,2.))*.40+exp(-pow((v-.087-.026*sin(s*13.))*54.,2.))*.16;
   float dusk=1.-smoothstep(.005,.36,s);
   col*=1.-.26*dusk;
   col+=trim*vec3(.25,.32,.36)*(.45+.60*pulse+.28*call);
   col+=leading*mix(vec3(.31,.24,.105),vec3(.14,.33,.39),s)*(.38+.79*key);
   // Three constellations of irregular photophores; low-tide marks run along
   // the margin, with a sparser, blue-green population across the shoulder.
   float arc=.55+.155*sin(s*5.25+.36)-.12*s+.035*sin(s*18.);
   vec2 cells=vec2(s*15.5,(v-arc)*16.);
   vec2 id=floor(cells+.5),vcell=fract(cells+.5)-.5;
   float seed=hash(id+vec2(14.2,7.2));
   vcell-=vec2(.10*sin(seed*71.3),.19*cos(seed*43.1));
   vcell.x*=.85;vcell.y*=1.22;
   float radius=(.068+.133*seed)*clamp(1.-abs(id.y)*.13,.25,1.);
   float keep=step(.56,seed)+step(abs(id.y),.1);
   float dots=(1.-smoothstep(radius,radius+.070,length(vcell)))*min(1.,keep)*smoothstep(.11,.25,s)*smoothstep(.02,.16,v)*(1.-smoothstep(.89,.99,v));
   float halo=exp(-dot(vcell,vcell)/(.012+radius*.10))*min(1.,keep)*smoothstep(.19,.34,s)*smoothstep(.14,.31,v)*(1.-smoothstep(.77,.98,v))*.12;
   vec3 fire=mix(vec3(.16,.85,.70),vec3(.93,.67,.39),smoothstep(.68,.93,seed));
   col+=(dots+halo)*fire*(.26+.62*pulse+.69*call+.18*reveal);
   // A broken lunar ocellus sits amongst the real opalescent skin grains.
   vec2 oval=(vec2(s,v)-vec2(.55,.60))*vec2(7.7,12.6);
   oval.y+=.44*oval.x+.19*oval.x*oval.x;
   float ringR=length(oval)+.040*sin(oval.x*8.+oval.y*3.);
   float ring=exp(-pow((ringR-.95)*8.4,2.))*.47+exp(-pow((ringR-1.19)*14.,2.))*.22;
   float crescent=clamp(.47-.48*oval.y+.14*sin(oval.x*4.),.03,1.);
   col+=ring*crescent*mix(vec3(.07,.29,.29),vec3(.48,.29,.13),.39+.4*irid)*(.52+.59*call+.47*pulse);
   col+=exp(-dot(oval,oval)*11.)*vec3(.25,.75,.68)*(.36+.62*call);
   // Raised dorsal crest; pigments along the trunk taper smoothly into the tail.
   float ridge=exp(-s*s*630.)*sin(v*3.14);
   float chevrons=exp(-pow(sin(v*23.+s*28.)*5.,2.))*exp(-pow((s-.13)*6.9,2.));
   col+=ridge*vec3(.14,.37,.34)*(.61+.22*cos(t*1.31-v*17.))+.066*chevrons*vec3(1.,.82,.63);
   float thin=smoothstep(.43,.96,s)*smoothstep(.33,.92,v);
   col+=thin*mix(vec3(.05,.12,.21),vec3(.20,.115,.27),fres);
   if(side<0.)col=col*vec3(.49,.62,.72)+vec3(.007,.021,.029);
   a=1.-.27*thin;
 }else if(kind<1.5){
   float fold=.5+.5*cos(vSkin.x*18.85);
   col=mix(vec3(.038,.095,.125),vec3(.36,.58,.50),.11+.82*fold*fold)+vec3(.25,.132,.037)*v*v;
 }else if(kind<2.5){
   vec3 d=normalize(vec3(vSkin.x,vSkin.y,vSkin.w));
   float dist=length((d-vec3(.38,.75,.53)).xz);
   float ring=1.-smoothstep(.04,.20,abs(dist-.46));
   col=mix(vec3(.006,.016,.025),vec3(1.,.69,.30),ring);
   float glint=exp(-dot(d-vec3(.20,.91,.37),d-vec3(.20,.91,.37))*13.);
   col+=glint*vec3(.67,.97,1.)+vec3(.016,.07,.085)*pow(max(d.y,0.),3.);
   float catchlight=pow(max(0.,dot(N,H)),92.);
   col+=vec3(.92,.99,.96)*catchlight;
 }else if(kind<3.5){
   float pearl=pow(.5+.5*cos(v*75.-t*2.2+side),12.);
   col=mix(vec3(.11,.26,.32),vec3(.30,.73,.68),v)+vec3(.42,.29,.15)*pearl*(.42+.61*reveal);
 }else if(kind<5.5){
   float ray=.5+.5*cos(vSkin.x*43.);
   col=mix(vec3(.054,.15,.19),vec3(.24,.55,.53),ray*.26+vSkin.y*.48);
 }else{ col=vec3(.016,.057,.088); }
 col*=.75+.31*key;
 col+=gloss*vec3(.23,.27,.25)+fres*vec3(.05,.094,.13);
 col*=.90+.20*lum;
 if(mirror<.5){
   float bath=1.-exp(-max(0.,-vWorld.y-.025)*1.86);
   col=mix(col,vec3(.021,.081,.101),bath*.63);
   a*=1.-.39*bath;
 }
 if(mirror>.5){
   float y=-vWorld.y;if(y<.04)discard;
   float ripple=.43+.23*sin(vWorld.z*28.+vWorld.x*3.-t*1.9)+.13*sin(vWorld.z*63.+t*2.);
   col=mix(col,col*vec3(.41,.63,.87),.67);
   a*=clamp(ripple*smoothstep(.04,.43,y)*(.18+.47*reveal),0.,.55);
 }
 pixel=vec4(col,a);
}`;function zo(a,s){let o=73019;const e=()=>(o=Math.imul(o,1664525)+1013904223>>>0,o/4294967296),t=128,n=Float32Array.from({length:t*4},e),c=new ve({instances:t,attributes:{position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},seed:{size:4,instanced:!0,data:n}}}),r=`
    in vec3 position;
    in vec4 seed;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    uniform vec4 current;uniform float emission;
    out vec2 vCut;
    out float life,hot;
    out vec3 tint;
    void main(){
      float t=current.x,call=current.y,rise=current.z;
      float u=fract(t*(.37+.24*seed.w)+seed.z),side=seed.y<.5?-1.:1.;
      float span=.17+.83*seed.x;
      float beat=t*2.20+.49*sin(t*.67)+rise*.71;
      float angle=beat-2.11*span-1.35*.67+side*.085;
      vec3 edge=vec3(side*1.53*span,.025+pow(span,1.32)*(.18+.35*sin(angle)+rise*.25),-.46-.11*span);
      edge.x+=side*u*(.13+.53*seed.z)*(.51+.85*rise);
      edge.z-=u*(.30+.80*seed.y);
      vec3 w=(modelMatrix*vec4(edge,1.)).xyz;
      w.x+=u*.18*sin(t*.90+seed.z*13.);
      w.y+=(.20+.88*rise)*sin(3.14159*u)*(.23+.87*seed.w)-u*u*(.29+.67*rise);
      vec4 eye=viewMatrix*vec4(w,1.);
      float size=(.010+.034*seed.y*seed.y)*(.79+.36*rise)*(.45+.55*sin(3.14159*u));
      eye.xy+=position.xy*size;
      gl_Position=projectionMatrix*eye;vCut=position.xy;
      life=smoothstep(.02,.18,u)*(1.-smoothstep(.55,1.,u))*
          emission*(.19*call+.61*rise)*(.30+.70*seed.z);
      hot=.47+.53*pow(.5+.5*sin(t*(1.45+2.*seed.y)+seed.z*28.),2.);
      tint=mix(vec3(.25,.88,.90),vec3(.82,.55,1.),seed.y);
      if(seed.w>.81)tint=mix(tint,vec3(1.,.83,.53),.8);
    }`,p=`
    in vec2 vCut;in float life,hot;in vec3 tint;out vec4 pixel;
    void main(){float r=dot(vCut,vCut);if(r>1.)discard;
      float core=exp(-r*17.),halo=exp(-r*3.9);
      float glow=(core+.26*halo)*(1.-smoothstep(.71,1.,r))*life*hot;
      pixel=vec4(tint*glow,glow);}
    `,d=new $(c,de({vertex:r,fragment:p,uniforms:{current:a,emission:s},blend:"add",depthWrite:!1,cull:"none"}));return d.name="Vesper ray · phosphorescent wake",d.cull=!1,d.order=16,d}function ko(){const a=new $,s=new $,o=new $,e=new $,t=wo(),n=rt([0,0,0,.39]),c=rt(null);let r=!1;const p=ea(yo,{srgb:!1,wrap:"clamp",anisotropy:4}).then(m=>{r?(m.dispose(),m.data?.close?.()):c.value=m}),d=m=>de({vertex:bo,fragment:Mo,uniforms:{current:n,mirror:rt(m),opal:c},blend:"alpha",cull:"none",depthWrite:!m}),i=new $(t,d(0)),u=new $(t,d(1));i.order=13,u.order=10,i.cull=!1,u.cull=!1,i.name="Vesper ray · opaline membrane",u.name="Vesper ray · reflected light",s.name="Vesper ray",s.add(i),e.add(u),o.add(e),o.scale=[1,-1,1];const f=rt(0),w=zo(n,f);s.add(w),a.add(o,s);const g=[0,0,0],h=[0,0,0];s.position=e.position=g,s.rotation=e.rotation=h;function v(m,x={}){const y=kt(x.breach||0,0,1),E=kt(x.signal||0,0,1),C=x.arrival??-1,P=C>=0?Ee((C-1.5)/6.7):0,M=Math.sin(Math.PI*P),b=m*.37,S=.52*Math.sin(b)+.13*Math.sin(.73*b+.34);g[0]=-.44+S+y*(-.72+1.23*P+.12*Math.sin(m*.77)),g[1]=-.102+.039*Math.sin(m*.84)+y*(1.18+.18*M),g[2]=.61+.47*Math.cos(b)+.22*Math.sin(.66*b)+y*(.13+.48*M);const T=1-Ee((C-1.35)/2.1),_=Ee((C-6.6)/2.3);h[0]=.34+.2*Math.cos(b-.45)+y*(-.98*T+.13*M+.36*_),h[1]=.49+.2*Math.sin(m*.8)+y*(-.59+.71*P),h[2]=-.17+.16*Math.cos(b+.66)+y*.62*Math.sin(2.6*P+.3),h[0]-=(.3+.038*Math.cos(b))*(1-y),h[1]+=.27*(1-y),h[2]-=.32*(1-y);const A=.93-.13*(1-Ee(((x.aspect??1.78)-.47)/.53));s.scale=e.scale=[A,A,A];const V=.38+.22*(1+Math.sin(m*1.3))*.5+y*.31+E*.11;return n.value=[m,E,y,V],f.value=Ee((C-2.4)/1.15)*(1-Ee((C-6.7)/1.2)),w.visible=f.value>.005,o.visible=y>.04,{p:g,intensity:V}}return v(0),{root:a,ready:p,update:v,dispose(){r=!0,t.dispose(),w.geometry.dispose(),c.value?.dispose(),c.value?.data?.close?.()}}}const Re=[.37,.175,.082],_t=[.25,.084,.045],Ke=[.088,.063,.049],Q=[.71,.446,.175],_o=[.14,.34,.32],Ne=[.64,.282,.125],Qe=[.51,.376,.2],ee=1,Co=2,Po=3,Je=4,So=5,ra=[[-.28,1.055,-.047],[.11,1.104,-.047],[.48,1.12,-.047]],la=[1.07,.94,.83],ca=[-.62,.673,.018],Eo=a=>[0,-.202*la[a],0];function Y(a,s,o,e,t=ee,n=9){dt(a,s,s.map(()=>o),e,t,n)}function ye(a,s,o,e=0){const t=Math.abs(a),n=Math.pow(Math.max(0,1-t**2.15),.72),c=.222+.147*t**2.4+(a<0?.181:.125)*t**7,r=-.152+.172*t**2.85,p=(.075+.271*Math.sin(s*1.29)+.017*s)*n*(1-e*.072);return[a*1.116,r+(c-r)*s,o*p]}function $e(a,s,o=0){return Array.from({length:55},(e,t)=>ye(-1+t/27,a,s,o))}function To(a){for(const e of[-1,1]){for(let t=0;t<6;t++){const n=t/6,c=(t+1)/6,r=Ae(_t,Re,.16+.12*t+.095*Math.sin(t*4.3));for(let p=0;p<48;p++){const d=-1+2*p/48,i=-1+2*(p+1)/48,u=[ye(d,n,e),ye(i,n,e),ye(i,c,e),ye(d,c,e)],f=Xa([((d+i)*.5)**3*.76,-.64+.24*c,e]);a.face(u,r,0,1,null,f);const w=u.map(g=>[g[0],g[1],g[2]*.936]);a.face(w,Ae(r,Ke,.18),0,1,null,[-f[0],.65,-f[2]])}t>0&&Y(a,$e(n,e),.0052,Ae(r,Ke,.51),0,5)}Y(a,$e(.97,e),.0176,Re,0,9),Y(a,$e(.964,e),.0061,Q,ee,7),Y(a,$e(.78,e),.0045,Ne,ee,6),Y(a,$e(.72,e),.0053,_o,ee,6);for(let t=1;t<19;t++){const n=-1+t/10;for(const c of[.46,.83]){const r=ye(n,c,e);r[2]+=e*.0037,bt(a,r,[.007,.007,.0048],Q,ee)}}for(let t=0;t<22;t++){const n=-.9+.082*t,c=[];for(let r=0;r<9;r++)c.push(ye(n,r/8,e,1.06));Y(a,c,.0082,Ke,0,7)}}for(const e of[-1,1]){const t=Array.from({length:23},(n,c)=>{const r=c/22;return[e*(.93+.186*r),-.045+.315*r+.258*r*r+(e===1?-.045*r:0),0]});dt(a,t,t.map((n,c)=>.03-.013*c/22),Q,ee,10)}Y(a,[[-1.111,.528,0],[-1.124,.574,0],[-1.101,.612,0],[-1.064,.619,0],[-1.045,.6,0],[-1.053,.58,0]],.012,Ne);for(const e of[-.55,0,.57]){const t=ye(e,.83,1,!0),n=Math.abs(t[2])*.975;lt(a,[e*1.116,.168+.045*Math.abs(e),0],[.131,.025,2*n],Ae(Re,Q,.13));for(const c of[-1,1])bt(a,[e*1.116,.186+.045*Math.abs(e),c*n*.76],[.009,.004,.009],Q,ee)}lt(a,[0,.018,0],[1.71,.033,.22],Ke)}function Ao(a){const[s,o,e]=ca;qe(a,[s,o-.154,e],[[-.036,.079,.079],[-.025,.126,.126],[-.01,.141,.141],[.007,.141,.141],[.021,.112,.112],[.032,.109,.109]],Q,ee,0,12),qe(a,[s,o,e],[[-.128,.075,.075],[-.103,.104,.104],[.05,.104,.104],[.112,.079,.079]],[.83,.47,.16],So,0,12);for(const n of[-.1,-.075,-.05,-.025,0,.025,.05,.074,.097])We(a,[s,o+n,e],[0,1,0],.094+(.04-Math.abs(n))*.105,.003,[.94,.57,.22],6,24,5);qe(a,[s,o,e],[[.102,.081,.081],[.113,.136,.136],[.128,.143,.143],[.139,.123,.123],[.16,.108,.108],[.207,.066,.066],[.214,.054,.054],[.221,.048,.048],[.231,.017,.017]],Ne,ee,0,12);for(let n=0;n<6;n++){const c=Qa*n/6,r=Math.cos(c),p=Math.sin(c);Y(a,[[s+r*.106,o-.137,e+p*.106],[s+r*.13,o-.118,e+p*.13],[s+r*.125,o+.086,e+p*.125],[s+r*.113,o+.117,e+p*.113]],.006,Q)}qe(a,[s,o-.018,e],[[-.09,.03,.03],[-.05,.04,.04],[.018,.034,.034],[.092,.007,.007]],[1,.78,.35],Co),We(a,[s,o+.255,e],[0,0,1],.034,.006,Q);const t=o+.289;for(let n=0;n<4;n++)We(a,[s,t+.028*n,e],n%2?[1,0,0]:[0,0,1],.017,.0038,Q,ee,12,6)}function No(a){const s=[[-.8,.22,-.061],[-.835,.41,-.061],[-.833,.665,-.061],[-.805,.901,-.061],[-.744,1.026,-.061],[-.645,1.103,-.061],[-.489,1.142,-.061],[-.22,1.167,-.061],[.14,1.184,-.061],[.47,1.176,-.061],[.68,1.139,-.061],[.727,1.1,-.061],[.706,1.067,-.061],[.669,1.079,-.061]];dt(a,s,s.map((e,t)=>.029-.017*t/(s.length-1)),Re,0,13),Y(a,s.map(([e,t,n])=>[e,t-.004,n+.018]),.0054,Q),Y(a,[[-.95,.249,0],[-.91,.46,-.042],[-.874,.528,-.06],[-.837,.541,-.06]],.011,Ne);for(let e=0;e<8;e++)We(a,[-.831,.34+e*.021,-.06],[0,1,0],.029,.004,Qe,Je,14,6);Y(a,[[-.7,.27,-.192],[-.745,.546,-.106],[-.805,.932,-.061]],.006,Qe,Je),Y(a,[[-.79,.27,.151],[-.815,.633,.004],[-.804,.926,-.061]],.005,Qe,Je);for(const e of ra)Y(a,[[e[0],1.166,-.061],e],.0058,Q);Y(a,[[-.661,1.1,-.061],[-.634,1.054,.018],[-.619,1.045,.018]],.0098,Q)}function jo(a){const s=[];for(let t=0;t<=150;t++){const n=.31*t,c=.035+64e-5*t;s.push([.51+c*Math.cos(n)*1.14,.167+.0025*Math.sin(t*1.14),.028+c*.77*Math.sin(n)])}Y(a,s,.007,Qe,Je,7),Y(a,[[.6,.17,.055],[.701,.161,.13],[.75,.191,.148],[.805,.227,.15],[.91,.27,.12]],.007,Qe,Je),lt(a,[.25,.167,-.1],[.26,.129,.19],_t,0,-.14);for(const t of[.17,.33])lt(a,[t,.2335,-.1],[.02,.007,.179],Ne,ee,-.14);for(let t=0;t<5;t++){const n=Array.from({length:17},(c,r)=>{const p=r/16;return[-.41+.27*p,.2+.023*Math.sin(p*3.14)**2+.014*Math.cos(t*2.7+p*2),-.145+t*.027+.011*Math.sin(p*6+t)]});dt(a,n,n.map(()=>.024),Ae([.23,.33,.29],[.42,.4,.28],.13*t),Po,10)}const o=[[-.45,.27,-.22],[-.18,.238,-.07],[.27,.25,.13],[.61,.297,.28],[.86,.3,.406],[1.13,.288,.541]];Y(a,o,.013,Re,0,9);const e=[[.87,.306,.401],[.91,.296,.389],[1.17,.275,.468],[1.3,.263,.548],[1.32,.261,.596],[1.276,.265,.622],[1.16,.275,.58],[.975,.299,.479]];a.face(e,Ae(Re,Q,.13),0,1,null,[.03,.96,.2]),Y(a,[o[4],o[5],[1.29,.27,.579]],.008,_t,0,6)}function Fo(){const a=new ta;return To(a),No(a),Ao(a),jo(a),a.geometry()}function Io(a){const s=new ta,o=la[a];qe(s,[0,0,0],[[-.265,.078],[-.262,.095],[-.249,.102],[-.238,.098],[-.227,.085],[-.205,.07],[-.171,.061],[-.116,.055],[-.09,.048],[-.077,.034],[-.072,.014]].map(([n,c])=>[n*o,c*o,c*o]),Ae(Q,Ne,a*.2),ee,.075,28),qe(s,[0,0,0],[[-.263*o,.081*o,.081*o],[-.261*o,.014*o,.014*o]],Ke,0,0,22);for(const[n,c]of[[-.245,.099],[-.163,.06],[-.109,.0555]])We(s,[0,n*o,0],[0,1,0],c*o,.0035*o,Q,ee,24,5);return Y(s,[[0,-.12*o,0],[0,-.275*o,0]],.007,Ne),bt(s,[0,-.277*o,0],[.025*o,.021*o,.025*o],Q,ee),Y(s,[[0,0,0],[0,-.076*o,0]],.0065,Q),We(s,[0,-.022*o,0],[0,0,1],.018*o,.0043,Q,ee,13,5),s.geometry()}const Kt=`
in vec3 position,normal,paint;
in vec4 spec;
uniform mat4 viewMatrix,modelMatrix,projectionMatrix;
uniform vec4 boatTime;
uniform vec3 cameraPosition;
uniform float mirrored;
out vec3 originalP,worldP,hullNormal,timber;
out float finish;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 originalP=position;worldP=p.xyz;hullNormal=normalize(mat3(modelMatrix)*normal);
 timber=paint;finish=spec.x;
 if(mirrored>.5){
  p.y=-p.y-.012;
  float height=max(0.,-p.y);
  p.x+=height*(.009*sin(p.z*15.+boatTime.x*1.44)+.013*sin(p.y*23.-boatTime.x*1.85));
  p.z+=.015*height*cos(boatTime.x*1.36+p.x*14.);
 }
 vec4 clip=projectionMatrix*viewMatrix*p;
 if(mirrored>.5){
  // The photographed lakebed is a shallow opaque relief. The eye sees a
  // reflected point THROUGH the surface beneath it, not through that lakebed.
  // Write the point at the ray/surface intersection while retaining the
  // reflected clip x,y. Real banks and objects still occlude it normally.
  float k=(cameraPosition.y+.022)/max(.01,cameraPosition.y-p.y);
  vec3 hit=mix(cameraPosition,p.xyz,k);
  vec4 atSurface=projectionMatrix*viewMatrix*vec4(hit,1.);
  clip.z=atSurface.z*clip.w/atSurface.w;
 }
 gl_Position=clip;
}`,Xt=`
in vec3 originalP,worldP,hullNormal,timber;
in float finish;
uniform vec4 boatTime,lamp;
uniform float mirrored;
uniform vec3 cameraPosition;
out vec4 ink;
float noise3(vec3 p){p=fract(p*.103);p+=dot(p,p.zyx+31.7);return fract((p.x+p.y)*p.z);}
void main(){
 if(mirrored>.5&&worldP.y<0.)discard;
 vec3 n=normalize(hullNormal),v=normalize(cameraPosition-worldP);
 vec3 delta=lamp.xyz-worldP;
 float r2=dot(delta,delta);
 vec3 light=normalize(delta+vec3(.00001)),moon=normalize(vec3(-.51,.68,.70));
 float lambert=max(0.,dot(n,light)),key=max(0.,dot(n,moon));
 float attenuation=1.17/(1.+r2*3.25);
 float facing=abs(dot(v,n)),edge=pow(1.-min(facing,1.),2.7);
 vec3 reflected=reflect(-v,n);
 float grazing=pow(max(0.,dot(n,normalize(light+v))),38.);
 float tiny=pow(max(0.,dot(n,normalize(moon+v))),73.);
 vec3 warm=vec3(1.,.63,.29)*lamp.w;
 vec3 sky=vec3(.21,.32,.37)+vec3(.28,.36,.42)*key;
 vec3 c=timber*sky+timber*warm*(.21+1.53*lambert)*attenuation;
 float fiber=.5+.5*sin(originalP.x*13.+sin(16.*originalP.z+8.*originalP.x)+originalP.y*295.);
 if(finish<.5){
  c*=.90+.15*fiber+.037*noise3(floor(originalP*350.));
  c+=vec3(.009,.025,.030)*edge+warm*grazing*attenuation*.21;
  float lampFoot=exp(-abs(worldP.x-lamp.x)*2.7-abs(worldP.z-lamp.z)*1.55);
  c+=vec3(.125,.056,.016)*lampFoot*smoothstep(.02,.27,worldP.y);
  float waterEdge=.016*sin(worldP.x*10.3+boatTime.x*1.05)+.009*sin(worldP.z*24.-boatTime.x*1.7);
  float wet=1.-smoothstep(waterEdge-.014,waterEdge+.048,worldP.y);
  c*=1.-.25*wet;
  c+=exp(-abs(worldP.y-waterEdge-.016)*95.)*(.17+.55*lampFoot)*vec3(.126,.195,.198);
 }else if(finish<1.5){
  float left=.5+.5*sin(4.8*reflected.x-2.1*reflected.z);
  float grotto=exp(-abs(reflected.y-.37-.16*sin(reflected.x*8.))*7.)*(.35+.65*left);
  c=timber*vec3(.21,.23,.27)+timber*(.33*key+grotto*.74)+vec3(.10,.26,.32)*edge;
  c+=warm*attenuation*(.18+lambert*.58+2.0*grazing)+vec3(.48,.71,.75)*tiny;
  float band=sin(originalP.y*490.+originalP.x*4.);
  c*=.967+.027*band;
 }else if(finish<2.5){c=vec3(1.31,1.09,.68)*lamp.w;}
 else if(finish<3.5){c*=.96+.07*sin(originalP.x*366.)*cos(originalP.z*347.);}
 else if(finish<4.5){c*=.91+.13*cos(originalP.x*284.+originalP.z*260.+originalP.y*331.);}
 else if(finish<5.5){
  float glassRim=pow(1.-facing,1.4);
  // The flame is seen through a six-sided amber chimney. Measure the
  // silhouette projected perpendicular to the view to retain the bright
  // central flame and the smoked glass whichever side the lens approaches.
  vec3 offset=worldP-lamp.xyz;
  float across=dot(offset.xz,normalize(vec2(v.z,-v.x)));
  float h=offset.y;
  float flicker=.005*sin(boatTime.x*5.4+h*15.);
  float width=.026*clamp(1.-2.8*(h+.025),.24,1.4);
  float core=exp(-pow((across-flicker)/width,2.)-pow((h+.012)/.090,4.));
  float aura=exp(-across*across/.0047-pow((h+.007)/.18,2.));
  float rail=.5+.5*cos(19.*atan(offset.z,offset.x));
  c=mix(vec3(.51,.248,.078),vec3(1.12,.617,.19),.61*aura+.15*rail+.23*glassRim);
  c+=core*vec3(.53,.55,.43)+glassRim*vec3(.063,.084,.077)+vec3(.13,.19,.16)*tiny;
  c*=lamp.w;
 }else{
  c=vec3(.72,.41,.16)*(.61+.34*key+.18*edge)+vec3(.09,.17,.12)*grazing;
 }
 if(mirrored>.5){
  float mm=worldP.y;
  float fleck=.58+.23*sin(worldP.y*69.+worldP.x*5.+boatTime.x*1.7)+.16*sin(worldP.y*118.-worldP.x*8.-boatTime.x*2.3);
  float glassLine=smoothstep(.20,.76,fleck);
  if(finish>1.5&&finish<2.5||finish>4.5)fleck*=.23+.91*glassLine;
  c=mix(vec3(.017,.055,.063),c*vec3(.72,.79,.81),.81);
  ink=vec4(c,clamp((.78-.17*mm)*fleck,.035,.78));
 }else{ink=vec4(clamp(c,vec3(0.),vec3(1.40)),1.);}
}`,Do=`
in vec3 position;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 surfaceP;
void main(){vec4 p=modelMatrix*vec4(position,1.);surfaceP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,Lo=`
in vec3 surfaceP;
uniform vec3 cameraPosition;
uniform vec4 boatTime,lamp,body,ringA,ringB,ringC,ringD,impact;
uniform sampler2D lakePlate,lakeField,lakeVault;
uniform vec4 vaultFrame;
out vec4 ink;
vec2 reference(vec3 q){
 vec3 v=q-vec3(0.,2.45,8.5);
 float depth=max(.35,dot(v,vec3(0.,-.087894,-.99613)));
 return vec2(.5+.5*v.x/(depth*.682425),.5-.5*dot(v,vec3(0.,.99613,-.087894))/(depth*.383864));
}
float filmNoise(vec2 x){
 x=fract(x*vec2(.1231,.1127));x+=dot(x,x.yx+23.71);return fract((x.x+.12)*x.y);}
vec3 ringWave(vec2 p,vec4 ev,float t){
 float time=t-ev.z;
 float dist=distance(p,ev.xy);
 float r=(1.03+.084*ev.w)*time;
 float bead=dist-r;
 float w=.035+.025*max(time,0.);
 float env=smoothstep(0.,.13,time)*(1.-smoothstep(2.0,4.8,time))*exp(-max(0.,time)*.35);
 float crest=exp(-bead*bead/(w*w))*env;
 float train=dist-r+.16+.045*time;
 float echo=exp(-train*train/(w*w*.85))*env*.48;
 vec2 dir=(p-ev.xy)/max(.03,dist);
 return vec3(dir*(crest-echo),crest+echo);
}
void main(){
 vec2 p=surfaceP.xz;
 vec2 uv=reference(surfaceP);
 float watermask=mix(texture(lakeField,uv).g,.93,smoothstep(1.0,1.20,uv.y));
 if(watermask<.012)discard;
 float t=boatTime.x;
 float dist=length(cameraPosition-surfaceP);
 float farfade=clamp(8./max(3.,dist),.10,1.);
 float a=sin(p.x*5.7+p.y*7.2-t*1.13+.53*sin(p.y*2.3+t*.32));
 float b=sin(p.y*14.1-p.x*1.8+t*1.32+.65*sin(p.x*1.83+p.y*3.9));
 float c=sin(p.y*28.1+p.x*2.9-t*1.86+.57*sin(p.x*6.9-t*.55));
 vec2 slope=vec2(.61*a+.28*b,.30*a+.46*b+.24*c);
 vec3 rings=ringWave(p,ringA,t)+ringWave(p,ringB,t)+ringWave(p,ringC,t)+ringWave(p,ringD,t);
 rings+=ringWave(p,impact,t)*.84;
 float bodyDist=distance(p,body.xz);
 float drift=bodyDist*11.-t*2.44;
 float wake=exp(-bodyDist*.92)*smoothstep(.15,.55,bodyDist)*(.29+.71*body.w);
 slope+=wake*vec2(cos(drift),sin(drift))*.47+rings.xy*1.24;
 vec2 warp=farfade*slope*vec2(.0023,.0087);
 vec2 uv2=clamp(uv+warp,vec2(.002),vec2(.998));
 vec3 source=texture(lakePlate,uv2).rgb;
 vec3 nearcol=texture(lakePlate,uv2+vec2(.0008*farfade,-.0007)).rgb;
 vec2 full=vaultFrame.xy+vaultFrame.zw*(uv+warp);
 float outside=max(max(-uv.x,uv.x-1.),max(-uv.y,uv.y-1.));
 float rim=max(max(-full.x,full.x-1.),max(-full.y,full.y-1.));
 vec3 portrait=mix(texture(lakeVault,clamp(full,vec2(.001),vec2(.999))).rgb,vec3(.014,.039,.057),smoothstep(-.002,.20,rim));
 vec3 waterColor=mix(mix(source,nearcol,.21),portrait,smoothstep(-.003,.015,outside));
 // The ripple changes which glints of the grotto are returned to the eye.
 float silver=pow(max(0.,b*.50+c*.50),10.)*farfade;
 waterColor+=vec3(.031,.073,.077)*silver;
 vec3 fromLamp=cameraPosition-vec3(lamp.x,-lamp.y,lamp.z);
 vec2 lightPoint=cameraPosition.xz-fromLamp.xz*cameraPosition.y/fromLamp.y;
 vec2 blot=p-lightPoint;
 float elong=exp(-blot.x*blot.x/(.016+.067*abs(blot.y))-.52*blot.y*blot.y);
 float line=pow(clamp(.49+.32*b+.22*c+.11*a,0.,1.),5.);
 float gild=elong*line*(.54+.46*smoothstep(-.3,.9,blot.y));
 waterColor+=lamp.w*vec3(.94,.50,.168)*(gild*.79+elong*.046);
 float ringCut=.50+.27*sin(6.85*p.x+2.32*p.y+.55*sin(9.9*p.y-.40*t))+.23*sin(4.2*p.y-4.37*p.x+.46*t);
 float silverRing=(.22+.78*smoothstep(.20,.70,ringCut))*(.62+.22*b+.16*sin(p.x*4.+p.y*3.5));
 waterColor+=rings.z*silverRing*(vec3(.16,.42,.48)+vec3(.24,.09,.0)*elong*.8);
 waterColor+=vec3(.025,.108,.131)*exp(-1.7*bodyDist)*body.w*(.47+.53*silver);
 // Alpha varies physically with the swimmer's clearance from the film. The
 // original painted darkness remains visible where the mirror is unlit.
 float drifter=exp(-pow(bodyDist/1.25,3.))*(1.-smoothstep(.10,.48,body.y));
 float base=mix(.62,.27,drifter);
 vec2 boatShadow=(p-vec2(lamp.x+.61,lamp.z-.04))/vec2(1.28,.77);
 float mirrorOpen=exp(-dot(boatShadow,boatShadow)*1.28);
 base*=1.-.54*mirrorOpen;
 base=mix(base,.99,smoothstep(1.15,1.80,uv.y));
 float alpha=watermask*(base+min(.37,.66*rings.z+.49*gild));
 ink=vec4(waterColor,min(.97,alpha));
}`,qo=`
in vec3 position;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 lamp;
out vec2 point;
void main(){
 point=position.xy;vec4 pos=viewMatrix*vec4(lamp.xyz,1.);
 pos.xy+=point*.36;
 gl_Position=projectionMatrix*pos;
}`,Wo=`
in vec2 point;uniform vec4 lamp;out vec4 ink;
void main(){
 float d=length(point);if(d>1.)discard;
 float s=(1.-smoothstep(.55,1.,d))*(.078*exp(-d*d*3.8)+.082*exp(-d*d*20.));
 ink=vec4(vec3(1.,.55,.225)*s*lamp.w,1.);
}`,Ro=`
in vec3 position;in vec4 droplet;
uniform vec4 boatTime,impact;
uniform mat4 projectionMatrix,viewMatrix;
out vec2 uvDrop;out float life,weight;
void main(){
 float age=boatTime.x-impact.z-droplet.w*.18;
 float t=max(0.,age),side=droplet.x<.5?-1.:1.;
 float phi=(droplet.x-.5)*5.0;
 vec2 dir=normalize(vec2(side*(.66+.38*droplet.y),sin(phi*4.)*.72));
 vec2 radial=vec2(side*.34,.32)+dir*(.38+droplet.y*.94);
 vec2 locus=impact.xy+radial+t*dir*(.11+.81*droplet.z);
 float speed=(1.02+1.97*droplet.z)*(impact.w<.5?1.:.80);
 float y=.015+speed*t-2.31*t*t;
 life=smoothstep(.005,.046,age)*(1.-smoothstep(speed/2.31-.085,speed/2.31+.025,t))*step(.008,y);
 vec4 eye=viewMatrix*vec4(locus.x,y,locus.y,1.);
 vec2 axis=normalize(vec2(dir.x*.55,speed-4.62*t)+vec2(.0001,0.));
 vec2 across=vec2(-axis.y,axis.x);
 float size=(.0068+.0083*droplet.y)*(1.+.22*droplet.z);
 eye.xy+=(position.x*across+position.y*axis*(1.28+.62*abs(speed-4.62*t)))*size;
 uvDrop=position.xy;weight=droplet.w;
 gl_Position=projectionMatrix*eye;
}`,Vo=`
in vec2 uvDrop;in float life,weight;out vec4 ink;
void main(){
 float r=dot(uvDrop,uvDrop);if(r>1.||life<.008)discard;
 float rim=smoothstep(.31,.77,r);
 float spark=exp(-dot(uvDrop-vec2(-.33,.37),uvDrop-vec2(-.33,.37))*6.7);
 vec3 c=mix(vec3(.061,.245,.29),vec3(.41,.75,.77),rim)+vec3(.62,.64,.56)*spark;
 c=mix(c,c*vec3(1.23,1.,.73),weight*.53);
 ink=vec4(c,(.28+.51*rim+.29*spark)*(1.-smoothstep(.82,1.,r))*life);
}`,Uo=`
in vec3 position;
uniform vec4 boatTime,impact;
uniform mat4 viewMatrix,projectionMatrix;
out vec2 foamUv;out float fallTime;
void main(){
 float age=boatTime.x-impact.z;
 float t=clamp(age,0.,1.6);
 float a=position.x,y=position.y,side=position.z;
 float phase=(a-.45)*2.21;
 float crestShape=sin(a*3.14159);
 float crestSpeed=1.03+1.46*crestShape+.32*sin(16.6*a+side*1.7)+.14*cos(33.*a+side);
 float scallop=.25+.75*pow(.5+.5*cos(a*26.7+1.2*sin(a*7.81+side)),.70);
 float crest=.50*clamp(crestSpeed*t-2.12*t*t,0.,1.3)*scallop;
 vec2 d=vec2(cos(phase)*side,sin(phase)*.71);
 vec2 p=impact.xy+vec2(side*.42,.31)+d*((.48+.49*a)+(.34+.51*y)*t);
 p+=d*(.11*crest*sin(1.39*y));
 foamUv=vec2(a,y);fallTime=age;
 gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.005+crest*y,p.y,1.);
}`,Bo=`
in vec2 foamUv;in float fallTime;out vec4 ink;
void main(){
 float a=foamUv.x,y=foamUv.y;
 float splitAt=.5+.5*cos(a*26.7+1.2*sin(a*7.81)+.32*y);
 if(splitAt<.17+.11*y)discard;
 float life=smoothstep(.025,.15,fallTime)*(1.-smoothstep(.59,1.06,fallTime));
 float tapered=smoothstep(0.,.16,a)*(1.-smoothstep(.83,1.,a));
 float lane=.5+.5*sin(37.*a+2.7*sin(17.2*a)+2.6*y);
 float tear=smoothstep(.1,.62,lane+.4*(1.-y)-.43*fallTime);
 float edge=1.-.12*(.5+.5*sin(37.*a+3.1*sin(16.6*a)+1.3*fallTime));
 if(y>edge)discard;
 float rim=exp(-pow((edge-y)*10.,2.));
 float fillet=pow(lane,7.)*smoothstep(.13,.7,y);
 float split=.5+.5*sin(29.*a+4.4*sin(11.3*a+.47)+.55*y);
 float lace=mix(1.,smoothstep(.22,.72,split),smoothstep(.25,.94,y));
 float alpha=life*tapered*tear*lace*(.17+.50*rim+.36*fillet);
 if(alpha<.008)discard;
 ink=vec4(mix(vec3(.078,.30,.34),vec3(.77,.95,.94),.73*rim+.25*fillet),alpha);
}`,ce=a=>({value:a}),da=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]);function Qt(a,s){return[0,1,2].map(o=>a[o]*s[0]+a[4+o]*s[1]+a[8+o]*s[2]+a[12+o])}const yt=[0,0,-1e3,0];function Ho(){const a=[];for(let o=0;o<88;o++)a.push((o+.5)/88,(o*.618034+.32)%1,(o*.414214+.19)%1,(o*.732051+.11)%1);return new ve({instances:88,attributes:{position:{data:da},droplet:{size:4,instanced:!0,data:new Float32Array(a)}}})}function Oo(){const a=[];for(const o of[-1,1])for(let e=0;e<70;e++){const t=e/70,n=(e+1)/70;a.push(t,0,o,n,0,o,n,1,o,t,0,o,n,1,o,t,1,o)}return new ve({attributes:{position:{data:a}}})}function Go(a=null){const s=new $,o=new $;o.name="Vesper / hand-built listening skiff";const e=ce([0,0,0,0]),t=ce([1.19,.67,.66,1]),n=ce([0,-.1,.8,.25]),c=de({vertex:Kt,fragment:Xt,cull:"none",uniforms:{boatTime:e,lamp:t,mirrored:ce(0)}}),r=de({vertex:Kt,fragment:Xt,blend:"alpha",depthWrite:!1,cull:"none",uniforms:{boatTime:e,lamp:t,mirrored:ce(1)}}),p=[];function d(z,j){p.push(z);const O=new $,F=new $(z,c),K=new $(z,r);return K.cull=!1,K.order=4,F.name=j,K.name=j+" / reflection",O.add(F,K)}const i=d(Fo(),"Copper-stitched strakes and lantern");o.add(i);const u=ra.map((z,j)=>{const O=d(Io(j),"Tuned bronze bell "+(j+1));return O.position=[...z],o.add(O),O}),f=new Xe({width:1,height:1,data:new Uint8Array([9,20,26,255])}),w=new Xe({width:1,height:1,data:new Uint8Array([0,255,0,255])}),g=ce(f),h=ce(w),v=ce(f),m=ce([.03479,.259668,.930656,.523694]),x=Array.from({length:4},()=>ce(yt)),y=ce(yt),E=new ve({attributes:{position:{data:[-90,0,44,90,0,44,90,0,-125,-90,0,44,90,0,-125,-90,0,-125]}}}),C=de({vertex:Do,fragment:Lo,blend:"alpha",depthWrite:!1,cull:"none",uniforms:{lakePlate:g,lakeField:h,lakeVault:v,vaultFrame:m,boatTime:e,lamp:t,body:n,impact:y,ringA:x[0],ringB:x[1],ringC:x[2],ringD:x[3]}}),P=new $(E,C);P.name="Vesper / blackwater reflection and capillary waves",P.order=18,P.cull=!1;const M=new ve({attributes:{position:{data:da}}}),b=Ho(),S=Oo(),T=(z,j,O)=>new $(z,de({vertex:j,fragment:O,uniforms:{boatTime:e,impact:y},blend:"alpha",depthWrite:!1,cull:"none"})),_=T(b,Ro,Vo),A=T(S,Uo,Bo);_.order=25,A.order=24,_.cull=A.cull=!1,_.visible=A.visible=!1,_.name="Twin fans of water droplets",A.name="Breaking capillary sheets";const V=new $(M,de({vertex:qo,fragment:Wo,uniforms:{lamp:t},blend:"add",depthWrite:!1,cull:"none"}));V.name="Amber oil-light scattering",V.order=26,V.cull=!1,s.add(o,P,V,A,_),p.push(E,M,b,S);let U=a,H=[[1.5,.84,.68],[1.88,.91,.6],[2.27,.96,.57]],I=0;return{root:s,linkHabitat(z){U=z},bells(){return H},update(z,j={},O={}){const F=j.signal??0,K=j.breach??0,G=j.soft?.24:1;e.value=[z,F,K,j.stage??0],U?.reflection&&(g.value=U.reflection),U?.field&&(h.value=U.field),U?.vault&&(v.value=U.vault,m.value=U.vaultFrame);const q=j.chimes??[],W=O?.p??[-.25,-.12,1.1];n.value=[W[0],W[1],W[2],O?.intensity??.32],j.arrival===void 0||j.arrival<0?I=0:(I===0&&W[1]>.018||I===1&&j.arrival>7&&W[1]<.063)&&(y.value=[W[0],W[2],z,I],I++);const ae=z-y.value[2];_.visible=A.visible=!j.soft&&ae>=0&&ae<1.4;const le=j.rings??[];for(let D=0;D<x.length;D++){const R=le[le.length-1-D];x[D].value=R?[R.x,R.z,R.time,R.note]:yt}const oe=G*(.012*Math.sin(z*1.12)+.0066*Math.sin(z*1.83)+F*.01*Math.sin(z*2.1));o.position=[1.82+.034*G*Math.sin(z*.32),.01+oe,.69+.026*G*Math.sin(z*.52)],o.rotation=[G*.013*Math.sin(z*.91+.6),-.16+.026*G*Math.sin(z*.38),G*.013*Math.sin(z*1.02+.53)];for(let D=0;D<u.length;D++){const R=z-(q[D]??-100),ne=R>=0&&R<3?Math.exp(-R*2)*Math.sin(R*(11+D*1.55)):0;u[D].rotation=[.041*ne+.009*Math.sin(z*.77+D),0,G*(.51*ne+.017*Math.sin(z*.65+D*.9))]}o.updateWorld(null);const X=Qt(o.world,ca),te=.986+.03*Math.sin(5.7*z+.34*Math.sin(1.7*z))+.017*Math.cos(8.8*z)+.075*F;t.value=[...X,te],H=u.map((D,R)=>Qt(D.world,Eo(R)))},dispose(){for(const z of p)z.dispose();f.dispose(),w.dispose()}}}function $o(){let a=9713;const s=()=>(a=Math.imul(1664525,a)+1013904223>>>0)/4294967296,o=[],e=(t,n,c,r,p=0)=>o.push({p:t,s:n,c:[...c,r],q:[Math.cos(p/2),0,0,Math.sin(p/2)]});for(const t of[-1,1]){for(let n=0;n<2;n++)for(let c=0;c<840;c++){const r=Math.sqrt(s()),p=s(),d=n===1,i=d?-.18:.16,u=(d?.28:.43)*r,f=(d?.17:.185)*Math.pow(Math.sin(Math.PI*(.04+r*.93)),.72),w=i*r+(p-.38)*f-.035*Math.sin(Math.PI*r),g=Math.abs(Math.sin((p*5.8+Math.sin(r*4+p*2)*.19)*Math.PI)),h=Math.min(p,1-p),v=Math.exp(-((r-.77)**2/.019+(p-.58)**2/.017)),m=g<.12||h<.036;e([t*(.017+u),w,(.08+.04*Math.sin(p*Math.PI))*r+.018*Math.sin(Math.PI*r)],[.008+r*.003,.004+.003*s(),.004],v>.61?[.96,.78,.4]:m?[.66,.97,.9]:[.27+.32*p,.55+.19*r,.7+.21*p],m?.62:.14+.16*v,t*(d?-.6:.48))}for(let n=0;n<42;n++){const c=n/41;e([t*(.012+.085*c),.056+.113*c-.04*c*c,.005],[.004,.005,.004],[.89,.74,.42],.84)}}for(let t=0;t<154;t++){const n=(s()-.54)*.27,c=.014*(1-Math.min(.93,Math.abs(n)*5));e([(s()-.5)*c*2,n,(s()-.5)*c*2],[.011,.015,.011],[.28,.55,.56],.74)}return aa({count:o.length,position:t=>o[t].p,scale:t=>o[t].s,rotation:t=>o[t].q,color:t=>o[t].c})}function Yo(a){const s=a.reflection?.data,o=a.field?.data;if(!s||!o||typeof a.project!="function")throw Error("Missing cave projection");const e=318,t=Math.round(e*s.height/s.width);function n(f){const w=document.createElement("canvas");w.width=e,w.height=t;const g=w.getContext("2d",{willReadFrequently:!0});return g.drawImage(f,0,0,e,t),g.getImageData(0,0,e,t).data}const c=n(s),r=n(o),p=[];let d=8014;const i=()=>(d=Math.imul(1664525,d)+1013904223>>>0)/4294967296,u=f=>.2126*c[f]+.7152*c[f+1]+.0722*c[f+2];for(let f=1;f<t-1;f++)for(let w=1;w<e-1;w++){const g=(f*e+w)*4;if(r[g+1]>100)continue;const h=u(g+4)-u(g-4),v=u(g+e*4)-u(g-e*4),m=Math.hypot(h,v),x=r[g+2]/255;if(i()>.38+Math.min(.48,m*.009)+x*.12)continue;const y=w-.15+i()*1.3,E=f-.15+i()*1.3,C=y/e,P=E/t,M=a.project(C,P),S=Math.hypot(M[0],M[1]-2.45,M[2]-8.5)*.0026,T=m>13?Math.atan2(-v,h)+Math.PI*.5+(i()-.5)*.3:i()*Math.PI,_=.965;p.push({p:[M[0]*_,2.45+(M[1]-2.45)*_,8.5+(M[2]-8.5)*_],s:[S*(m>14?1.25:1.06),S*(m>14?.46:.76),S*.32],q:[Math.cos(T/2),0,0,Math.sin(T/2)],c:[c[g]/255,c[g+1]/255,c[g+2]/255,.73+.18*x]})}return aa({count:p.length,position:f=>p[f].p,scale:f=>p[f].s,rotation:f=>p[f].q,color:f=>p[f].c})}const St=[{name:"Reed",tr:"Kamış",pitch:"D",hz:293.665,color:"#94ead1"},{name:"Glass",tr:"Cam",pitch:"A",hz:440,color:"#96c6ff"},{name:"Ember",tr:"Köz",pitch:"E",hz:659.255,color:"#ffc88e"}],Ko=13,pa=a=>Math.max(0,Math.min(1,a)),wt=a=>{const s=pa(a);return s*s*(3-2*s)};function Xo(){return{mask:0,chimes:[-100,-100,-100],rings:[],started:-100,encounters:0,last:-100}}function Qo(a,s,o,e){if(!Number.isInteger(s)||s<0||s>=St.length||o-a.last<.105)return a;const t=a.mask|1<<s,n=[...a.chimes];n[s]=o;const c=t===7&&a.mask!==7,r=[...a.rings.filter(p=>o-p.time<8),{time:o,note:s,x:e.x,z:e.z}].slice(-10);return{...a,mask:t,chimes:n,rings:r,last:o,started:c?o:a.started,encounters:a.encounters+Number(c)}}function Jo(a,s){return a.mask===7&&s-a.started>=Ko?{...a,mask:0,started:-100}:a}function Zo(a,s){const o=+!!(a.mask&1)+ +!!(a.mask&2)+ +!!(a.mask&4),e=a.mask===7?Math.max(0,s-a.started):-1,t=e<0?0:wt(e/2.1)*(1-wt((e-7)/3.2)),n=a.chimes.reduce((r,p)=>r+Math.exp(-Math.max(0,s-p)*.76),0),c=e<0?1:1-wt((e-9)/4);return{stage:o,arrival:e,breach:t,signal:pa((o*.16+n*.2)*c)}}function en({controls:a,song:s,onLoad:o,onConnect:e,onTick:t,children:n}={}){return Ct(()=>{const c=go(),r=ko(),p=Go(c),d=$o(),i=new $().add(c.root,r.root,p.root),u={position:[0,2.45,8.5],lookAt:[0,1.7,0],fov:42,near:.05,far:160},f=he(null),w=he({alpha:.08,size:1}),g=he({position:[-1,.95,-.55],rotation:[.1,.1,.1],scale:[.65,.65,.65]});let h,v=!1,m=!1,x=0,y=-1,E,C,P,M,b,S=null,T=0,_=0,A=1,V=0;function U(){return p.bells?.()||[[1.58,.73,.6],[1.94,.73,.6],[2.28,.73,.6]]}function H(G,q){if(!m)return null;const W=h.canvas.getBoundingClientRect(),ae=2*(G-W.left)/W.width-1,le=1-2*(q-W.top)/W.height;let oe=null,X=Math.max(14,Math.min(28,W.width*.021));if(U().forEach((ne,L)=>{const be=h.camera.project(ne),Me=Math.hypot((be[0]-ae)*W.width/2,(be[1]-le)*W.height/2);Me<X&&(X=Me,oe=L)}),oe!==null)return{note:oe,point:U()[oe]};const te=h.camera.ray(ae,le),D=-te.origin[1]/te.direction[1];if(!Number.isFinite(D)||D<0)return null;const R=te.origin.map((ne,L)=>ne+te.direction[L]*D);return R[2]<-7.5||R[2]>7||Math.abs(R[0])>8?null:{note:null,point:R}}function I(G){if(!h||v||document.hidden)return;const q=Pe(a),W=Pe(s),ae=Math.max(0,Math.min(.12,G)),le=Math.abs(T-q.yaw)+Math.abs(_-q.tilt)+Math.abs(A-q.zoom)+Math.abs(V-Number(q.lens))>4e-4;if(ae>0&&m&&q.paused&&!le&&q===M&&W===b)return;M=q,b=W,m&&!q.paused&&(x+=ae);const oe=q.soft||ae===0?1:1-Math.exp(-ae*9);T+=(q.yaw-T)*oe,_+=(q.tilt-_)*oe,A+=(q.zoom-A)*oe,V+=(Number(q.lens)-V)*oe;const X=.08+V*.92;Math.abs(X-w.get().alpha)>1e-4&&w.set({alpha:X,size:1-.29*V});const te=h.canvas.clientWidth/Math.max(1,h.canvas.clientHeight),D=Math.min(1,Math.max(0,(1.18-te)/.64)),R=Zo(W,x),ne=q.soft?0:1,L=x,be=[.45*D+T*.57+.13*Math.sin(L*.105)*ne,2.45+.38*D+_*.2+.025*Math.sin(L*.23)*ne,8.5+D*3.95+(1/A-1)*2.1-.18*R.breach],Me=[.25*D+T*1.54+.065*Math.sin(L*.11)*ne,1.7-.41*D+_*.83+.065*R.breach,-.12*R.breach],Ve=42+D*19;(Math.abs(h.camera.aspect-te)>1e-4||Math.abs(h.camera.fov-Ve)>1e-4)&&h.camera.perspective(Ve,te,.05,160),h.camera.place(be,Me);const Ue={...R,lens:V,camera:be,look:Me,fov:Ve,aspect:te,dt:ae,soft:q.soft,chimes:W.chimes,rings:W.rings};c.update(L,Ue),S=r.update(L,Ue),p.update(L,Ue,S);const pe=Math.max(...W.chimes),Ze=pe<0?0:Math.exp(-(L-pe)*.28),ze=q.soft?0:L;g.set({position:[-.85+.67*Math.sin(L*.47)+Ze*.38,1.12+.19*Math.sin(L*.83)+.2*Ze,-1.12+.4*Math.cos(L*.37)],rotation:[.28+.24*Math.sin(ze*.79),.48*Math.cos(ze*.79),.17*Math.sin(ze*1.5)],scale:[.52,.29+.24*(.5+.5*Math.sin(ze*8.4)),.57]}),h.invalidate("blackwater"),m&&Math.floor(L*10)!==y&&(y=Math.floor(L*10),Pe(t)(L))}function z(G){h=G,clearTimeout(C),P=new ResizeObserver(()=>I(0)),P.observe(h.canvas),Pe(e)({time:()=>x,bells:U,pick:H,look:()=>S}),I(0),Promise.all([c.ready,r.ready,p.ready]).then(()=>{v||(f.set(Yo(c)),m=!0,I(0),h.render(),Pe(o)("live"))}).catch(q=>{v||(console.error("Vesper Mere",q),Pe(o)("failed"))})}const j=Oa({object:i}),O=Gt({data:f,opacity:Te(()=>w.get().alpha),size:Te(()=>w.get().size)}),F=Gt({data:d,position:Te(()=>g.get().position),rotation:Te(()=>g.get().rotation),scale:Te(()=>g.get().scale),opacity:.9}),K=Ga({camera:u,label:"Vesper Mere",background:"#071825",frameloop:"demand",dpr:1.25,antialias:!0,onCreated:z,children:{default:[j,O,F]}});return Jt(()=>{C=setTimeout(()=>{!h&&!v&&Pe(o)("still")},4800),E=$a(I)}),Zt(()=>{v=!0,clearTimeout(C),E?.(),P?.disconnect(),c.dispose(),r.dispose(),p.dispose()}),K},"World")}function tn(){const s=new Map,o=new Set,e=[];let t=!1,n=!1,c=0,r=!1;function p(h,v,m=!1){if(s.has(h))return s.get(h);let x=Ja({layers:v},24e3);if(m){const C=x.length-1600,P=x.slice(0,C);for(let M=0;M<1600;M++)P[M]=x[C+M]*(1-M/1600)+P[M]*M/1600;x=P}const y=st.sound(x,{name:"Vesper Mere / "+h,sampleRate:24e3});return s.set(h,y),y}function d(){for(const h of e.splice(0))h.stop(.16);for(const h of o)h.stop(.09);o.clear()}function i(h,v){const m=h.play(v);o.add(m),m.ended.then(()=>o.delete(m))}function u(h){const v=St[h].hz;return[[1,.5,3.1],[2.4,.19,1.95],[3.02,.13,1.7],[4.21,.082,.94],[5.52,.028,.57]].map(([m,x,y],E)=>({wave:"sine",freq:v*m,at:E*.0013,attack:.003+E*8e-4,release:y*.95,time:y,volume:x}))}async function f(h){t=h;const v=++c;if(!h){d();return}try{await st.unlock()}catch{}v===c&&t&&w(r)}function w(h){if(r=h,!t||n||h||document.hidden){(e.length||o.size)&&d();return}if(st.state!=="running"||e.length)return;const v=p("blackwater",[{wave:"noise",seed:408,time:4.8,volume:.52,filter:640,highpass:58},{wave:"sine",time:4.8,freq:52,volume:.075}],!0),m=p("limestone air",[{wave:"noise",time:5.6,seed:182,highpass:720,filter:1680,volume:.26}],!0);e.push(v.play({loop:!0,volume:.28,pan:-.24,fadeIn:.65}),m.play({loop:!0,volume:.19,pan:.34,fadeIn:.85}))}async function g(h,v){const m=c;if(!t||n||document.hidden)return;try{await st.unlock()}catch{return}if(!t||m!==c||n||document.hidden)return;const x=[-.48,.05,.49][h],y=u(h);if(i(p("bell "+h,y),{volume:.58,pan:x}),i(p("cave return "+h,y.map(E=>({...E,at:E.at+.29,volume:E.volume*.75,filter:1500}))),{volume:.23,pan:-x}),v){const E=p("ray answer",[{wave:"sine",freq:[116,174],time:2.35,at:.42,attack:.67,release:1.38,volume:.46},{wave:"triangle",freq:[234,264],time:2.65,at:.8,attack:1.15,release:1.3,filter:760,volume:.21},{wave:"noise",seed:42,filter:880,time:1.52,at:1.1,attack:.58,release:.83,volume:.17}]);i(E,{volume:.55,pan:-.16})}}return{set:f,bell:g,ambience:w,dispose(){n=!0,t=!1,c++,d(),s.clear()}}}function dn({children:a}={}){return Ct(()=>{const s=matchMedia("(prefers-reduced-motion: reduce)"),o=tn(),e=new Map,t=he(!1),n=he({paused:s.matches,soft:s.matches,yaw:0,tilt:0,zoom:1,lens:!1}),c=he(Xo()),r=he("loading"),p=he(!1),d=he(!1);let i,u=!1,f=null,w=null,g=!1,h=!1,v=null;const m=Te(()=>+!!(c.get().mask&1)+ +!!(c.get().mask&2)+ +!!(c.get().mask&4)),x=Te(()=>r.get()==="failed"||r.get()==="still"?t.get()?"Canlı sahne için grafik hızlandırmayı etkinleştir.":"Enable graphics acceleration for the live scene.":m.get()===3?t.get()?"Vatoz yüzeye çıkıyor.":"The ray is surfacing.":m.get()===2?t.get()?"Bir çan daha. Suya bak.":"One more chime. Watch the water.":m.get()===1?t.get()?"Şimdi başka bir çan çal.":"Try a different chime.":c.get().encounters>0?t.get()?"Vatozu yeniden çağırmak için üç çanı çal.":"Ring all three to call the ray back.":t.get()?"Vatozu çağırmak için üç çanı çal.":"Ring all three chimes to call the ray.");function y(l){n.set({...n.get(),...l})}function E(l){i=l}function C(l){h||r.set(l)}function P(l){const k=Jo(c.get(),l);k!==c.get()&&c.set(k),o.ambience(n.get().paused)}function M(){u=!0,p.set(!p.get()),o.set(p.get()),o.ambience(n.get().paused)}function b(){r.get()==="live"&&(y({paused:!n.get().paused}),o.ambience(n.get().paused))}function S(l,k){if(r.get()!=="live"||!i)return;const ue=i.time(),se=k||i.bells()[l],fe=Qo(c.get(),l,ue,{x:se[0],z:se[2]});if(fe===c.get())return;const ht=fe.encounters>c.get().encounters;n.get().paused&&y({paused:!1}),!u&&!p.get()&&(p.set(!0),o.set(!0)),c.set(fe),o.bell(l,ht)}function T(){r.get()==="live"&&y({lens:!n.get().lens})}function _(){t.set(!t.get()),document.documentElement.lang=t.get()?"tr":"en"}function A(){v=document.querySelector(".vm-notes"),g=n.get().paused,y({paused:!0}),o.ambience(!0),v.showModal()}function V(){v?.close()}function U(){y({paused:g}),o.ambience(g),v=null}function H(){o.ambience(document.hidden||n.get().paused)}function I(l){y({soft:l.matches,paused:l.matches||n.get().paused})}function z(l,k,ue){return Math.max(k,Math.min(ue,l))}function j(){const[l,k]=e.values();return Math.max(1,Math.hypot(l[0]-k[0],l[1]-k[1]))}function O(l){if(!(r.get()!=="live"||l.button!==0)){if(l.currentTarget.setPointerCapture(l.pointerId),l.pointerType==="touch"&&(e.set(l.pointerId,[l.clientX,l.clientY]),e.size===2)){w={d:j(),z:n.get().zoom},f=null;return}l.isPrimary&&(f={id:l.pointerId,x:l.clientX,y:l.clientY,a:n.get().yaw,b:n.get().tilt,moved:!1})}}function F(l){if(e.has(l.pointerId)&&e.set(l.pointerId,[l.clientX,l.clientY]),w&&e.size>=2){y({zoom:z(w.z*j()/w.d,.8,1.37)});return}if(!f||f.id!==l.pointerId)return;const k=l.clientX-f.x,ue=l.clientY-f.y;Math.abs(k)+Math.abs(ue)>6&&(f.moved=!0),f.moved&&y({yaw:z(f.a-k/l.currentTarget.clientWidth*2,-1,1),tilt:z(f.b+ue/l.currentTarget.clientHeight*2,-1,1)})}function K(l,k=!1){if(e.delete(l.pointerId),e.size<2&&(w=null),f?.id!==l.pointerId)return;const ue=!k&&!f.moved;if(f=null,ue){const se=i?.pick(l.clientX,l.clientY);if(!se)return;const fe=se.note??(se.point[0]<-.7?0:se.point[0]>.9?2:1);S(fe,se.point)}}function G(l){l.preventDefault(),y({zoom:z(n.get().zoom-Math.sign(l.deltaY)*.055,.8,1.37)})}function q(l){if(l.ctrlKey||l.altKey||l.metaKey||v?.open||l.repeat)return;const k=l.key.toLowerCase();if(k==="escape"){d.set(!1);return}if(k==="f"){d.set(!d.get());return}if(k==="i"){A();return}if(k==="m"){M();return}if(k==="l"){T();return}if(r.get()==="live"){if(/^[1-3]$/.test(k)){l.preventDefault(),S(Number(k)-1);return}if(k==="p"||k===" "&&!l.target?.closest?.("button")){l.preventDefault(),b();return}k==="home"&&(l.preventDefault(),y({yaw:0,tilt:0,zoom:1})),(k==="arrowright"||k==="arrowleft")&&(l.preventDefault(),y({yaw:z(n.get().yaw+(k==="arrowright"?.17:-.17),-1,1)})),(k==="arrowup"||k==="arrowdown")&&(l.preventDefault(),y({tilt:z(n.get().tilt+(k==="arrowup"?.16:-.16),-1,1)}))}}function W(l){S(z(Math.floor(Number(l)||0),0,2))}const ae=en({controls:n,song:c,onLoad:C,onConnect:E,onTick:P}),le=document.createElement("div");le.className="vm-world",le.appendChild(ae);const oe=Ut(()=>r.get()!=="live",()=>{const l=document.createElement("div");return l.className="vm-still",Ht(l,"background-image:url("+oa+")"),vt(l)}),X=document.createElement("div");X.className="vm-touch",X.setAttribute("tabindex","0"),X.setAttribute("role","group"),N(()=>{B(X,"aria-label",t.get()?"Etrafa bakmak için sürükle; suya dokununca çan çalar.":"Drag to look around. Tap the water to sound a chime.")}),X.addEventListener("pointerdown",l=>{O(l)}),X.addEventListener("pointermove",l=>{F(l)}),X.addEventListener("pointerup",l=>{K(l)}),X.addEventListener("pointercancel",l=>{K(l,!0)}),X.addEventListener("wheel",l=>{G(l)});const te=document.createElement("i");te.setAttribute("aria-hidden","true");const D=document.createTextNode("Clarity"),R=document.createTextNode("GL"),ne=document.createElement("sup");ne.appendChild(R);const L=document.createElement("button");L.className="vm-brand",L.addEventListener("click",l=>{A()}),N(()=>{B(L,"aria-label",t.get()?"Clarity · Saha notları":"Clarity · Field notes")}),L.appendChild(te),L.appendChild(D),L.appendChild(ne);const be=document.createElement("b"),Me=document.createElement("b"),Ve=document.createElement("b"),Ue=document.createElement("b"),pe=document.createElement("i");N(()=>Oe(pe,"vm-wave"+(p.get()?" sounding":""))),pe.setAttribute("aria-hidden","true"),pe.appendChild(be),pe.appendChild(Me),pe.appendChild(Ve),pe.appendChild(Ue);const Ze=Z(()=>p.get()?t.get()?"Ses açık":"Sound on":t.get()?"Ses kapalı":"Sound off"),ze=document.createElement("span");ze.appendChild(Ze);const ke=document.createElement("button");ke.className="vm-sound",ke.addEventListener("click",l=>{M()}),N(()=>{B(ke,"aria-pressed",p.get()?"true":"false")}),N(()=>{B(ke,"aria-label",t.get()?"Sesi aç veya kapat":"Toggle sound")}),ke.appendChild(pe),ke.appendChild(ze);const pt=document.createElement("i");N(()=>Oe(pt,n.get().paused?"vm-play":"vm-stop")),pt.setAttribute("aria-hidden","true");const xe=document.createElement("button");xe.className="vm-pause",N(()=>{r.get()!=="live"?xe.setAttribute("disabled",""):xe.removeAttribute("disabled")}),xe.addEventListener("click",l=>{b()}),N(()=>{B(xe,"aria-label",n.get().paused?t.get()?"Sürdür":"Resume":t.get()?"Duraklat":"Pause")}),N(()=>{B(xe,"title",n.get().paused?"Play (P)":"Pause (P)")}),xe.appendChild(pt);const ma=Z(()=>t.get()?"EN":"TR"),Be=document.createElement("button");Be.className="vm-locale",Be.addEventListener("click",l=>{_()}),N(()=>{B(Be,"aria-label",t.get()?"English":"Türkçe")}),Be.appendChild(ma);const Et=document.createElement("i");Et.setAttribute("aria-hidden","true");const _e=document.createElement("button");_e.className="vm-focus",_e.addEventListener("click",l=>{d.set(!d.get())}),N(()=>{B(_e,"aria-pressed",d.get()?"true":"false")}),N(()=>{B(_e,"aria-label",d.get()?t.get()?"Kontrolleri göster":"Show controls":t.get()?"Sinema görünümü":"Cinema view")}),_e.setAttribute("title","Cinema (F)"),_e.appendChild(Et);const Ce=document.createElement("nav");Ce.className="vm-tools",N(()=>{B(Ce,"aria-label",t.get()?"Sahne kontrolleri":"Scene controls")}),Ce.appendChild(ke),Ce.appendChild(xe),Ce.appendChild(Be),Ce.appendChild(_e);const et=document.createElement("header");et.className="vm-head",et.appendChild(L),et.appendChild(Ce);const ua=Ut(()=>r.get()==="loading",()=>{const l=Z(()=>t.get()?"Göl açılıyor…":"Opening the lake…"),k=document.createElement("div");return k.className="vm-loading",k.setAttribute("role","status"),k.appendChild(l),vt(k)}),fa=document.createTextNode("Vesper "),ha=document.createTextNode("Mere"),Tt=document.createElement("em");Tt.appendChild(ha);const mt=document.createElement("h1");mt.appendChild(fa),mt.appendChild(Tt);const va=Z(()=>x.get()),ut=document.createElement("p");ut.setAttribute("aria-live","polite"),ut.appendChild(va);const tt=document.createElement("div");tt.className="vm-title",tt.appendChild(mt),tt.appendChild(ut);const xa=Ya(()=>St,null,(l,k)=>{const ue=Z(()=>k.get()+1),se=document.createElement("span");se.className="vm-key",se.appendChild(ue);const fe=document.createElement("i");N(()=>Oe(fe,"vm-bell vm-bell-"+k.get())),fe.setAttribute("aria-hidden","true");const ht=Z(()=>t.get()?l.get().tr:l.get().name),Rt=document.createElement("span");Rt.appendChild(ht);const Vt=document.createElement("b");Vt.setAttribute("aria-hidden","true");const re=document.createElement("button");return N(()=>Oe(re,"vm-note"+(c.get().mask&1<<k.get()?" struck":""))),N(()=>{r.get()!=="live"?re.setAttribute("disabled",""):re.removeAttribute("disabled")}),N(()=>{B(re,"data-note",k.get())}),N(()=>{B(re,"aria-label",(t.get()?l.get().tr:l.get().name)+" ("+(k.get()+1)+")")}),re.addEventListener("click",an=>{S(k.get())}),N(()=>Ht(re,"--note:"+l.get().color)),re.appendChild(se),re.appendChild(fe),re.appendChild(Rt),re.appendChild(Vt),vt(re)}),ft=document.createElement("div");ft.className="vm-notesrow",ft.appendChild(xa);const At=document.createElement("i");At.setAttribute("aria-hidden","true");const ga=Z(()=>t.get()?"Splat görünümü":"Splat view"),ge=document.createElement("button");ge.className="vm-lens",N(()=>{r.get()!=="live"?ge.setAttribute("disabled",""):ge.removeAttribute("disabled")}),N(()=>{B(ge,"aria-pressed",n.get().lens?"true":"false")}),ge.addEventListener("click",l=>{T()}),ge.appendChild(At),ge.appendChild(ga);const ya=Z(()=>t.get()?"Saha notları":"Field notes"),wa=document.createTextNode(" "),ba=document.createTextNode("↗"),Nt=document.createElement("span");Nt.appendChild(ba);const je=document.createElement("button");je.className="vm-info",je.addEventListener("click",l=>{A()}),je.appendChild(ya),je.appendChild(wa),je.appendChild(Nt);const at=document.createElement("div");at.className="vm-lower",at.appendChild(ge),at.appendChild(je);const Fe=document.createElement("div");Fe.className="vm-instrument",Fe.setAttribute("role","group"),N(()=>{B(Fe,"aria-label",t.get()?"Kayığın üç çanı":"The three skiff chimes")}),Fe.appendChild(ft),Fe.appendChild(at);const ot=document.createElement("footer");ot.className="vm-foot",ot.appendChild(tt),ot.appendChild(Fe);const Ma=Z(()=>t.get()?"Saha notları":"Field notes"),jt=document.createElement("h2");jt.appendChild(Ma);const za=document.createTextNode("×"),nt=document.createElement("button");N(()=>{B(nt,"aria-label",t.get()?"Kapat":"Close")}),nt.addEventListener("click",l=>{V()}),nt.appendChild(za);const it=document.createElement("div");it.className="vm-noteshead",it.appendChild(jt),it.appendChild(nt);const ka=Z(()=>t.get()?"Sedefli vatoz kayığın üç farklı sesini tanır. Çanları istediğin sırayla çal ve kanatlarının suyu yardığı yere bak.":"The opaline ray knows the three voices of the skiff. Play them in any order and watch where its wings break the water."),Ft=document.createElement("p");Ft.appendChild(ka);const _a=Z(()=>t.get()?"Etrafa bakmak için sürükle. Yakınlaşmak için kaydır veya iki parmağını kullan. Suyun farklı noktalarına dokunarak da çanları çalabilirsin.":"Drag to look around. Scroll or pinch to move closer. You can also sound the chimes by touching different parts of the lake."),It=document.createElement("p");It.appendChild(_a);const Ca=Z(()=>t.get()?"Splat görünümü mağaranın renk ve derinliğinden üretilen üç boyutlu elipsleri açığa çıkarır. Vatoz, kayık ve su ayrı ayrı canlandırılır.":"Splat view reveals 3D ellipses sampled from the painted cave and its depth. The ray, skiff and moving water are rendered separately."),Dt=document.createElement("p");Dt.appendChild(Ca);const Pa=document.createTextNode("1 / 2 / 3"),Lt=document.createElement("span");Lt.appendChild(Pa);const Sa=document.createTextNode(" "),Ea=Z(()=>t.get()?"Çanlar":"Chimes"),Ta=document.createTextNode(" "),Aa=document.createTextNode("L"),qt=document.createElement("span");qt.appendChild(Aa);const Na=document.createTextNode(" "),ja=Z(()=>t.get()?"Splat":"Splat view"),Fa=document.createTextNode(" "),Ia=document.createTextNode("F"),Wt=document.createElement("span");Wt.appendChild(Ia);const Da=document.createTextNode(" "),La=Z(()=>t.get()?"Sinema":"Cinema"),ie=document.createElement("div");ie.className="vm-shortcuts",ie.appendChild(Lt),ie.appendChild(Sa),ie.appendChild(Ea),ie.appendChild(Ta),ie.appendChild(qt),ie.appendChild(Na),ie.appendChild(ja),ie.appendChild(Fa),ie.appendChild(Wt),ie.appendChild(Da),ie.appendChild(La);const qa=Z(()=>t.get()?"Görsel esin kaynağı · Shanef3d":"Visual inspiration · Shanef3d"),Wa=document.createTextNode(" ↗"),Ie=document.createElement("a");Ie.setAttribute("href","https://x.com/shanef3d/status/2128947322759561479"),Ie.setAttribute("target","_blank"),Ie.setAttribute("rel","noopener noreferrer"),Ie.appendChild(qa),Ie.appendChild(Wa);const me=document.createElement("dialog");me.className="vm-notes",N(()=>{B(me,"aria-label",t.get()?"Saha notları":"Field notes")}),me.addEventListener("close",l=>{U()}),me.appendChild(it),me.appendChild(Ft),me.appendChild(It),me.appendChild(Dt),me.appendChild(ie),me.appendChild(Ie);const J=document.createElement("article");return N(()=>Oe(J,"vm"+(d.get()?" vm-cinema":""))),N(()=>{B(J,"lang",t.get()?"tr":"en")}),N(()=>{B(J,"data-mode",r.get())}),N(()=>{B(J,"data-chord",c.get().mask)}),N(()=>{B(J,"data-encounters",c.get().encounters)}),N(()=>{B(J,"data-lens",n.get().lens?"on":"off")}),N(()=>{B(J,"data-paused",n.get().paused?"yes":"no")}),J.appendChild(le),J.appendChild(oe),J.appendChild(X),J.appendChild(et),J.appendChild(ua),J.appendChild(ot),J.appendChild(me),Jt(()=>{window.addEventListener("keydown",q),document.addEventListener("visibilitychange",H),s.addEventListener("change",I)}),Zt(()=>{h=!0,o.dispose(),window.removeEventListener("keydown",q),document.removeEventListener("visibilitychange",H),s.removeEventListener("change",I)}),J.__clarity_ai__={component:"Experience",readable:{song:()=>{const l=Le(c.get());return Se({type:"read",component:"Experience",field:"song",value:l}),l},count:()=>{const l=Le(m.get());return Se({type:"read",component:"Experience",field:"count",value:l}),l},mode:()=>{const l=Le(r.get());return Se({type:"read",component:"Experience",field:"mode",value:l}),l}},snapshot:()=>{const l={song:Le(c.get()),count:Le(m.get()),mode:Le(r.get())};return Se({type:"snapshot",component:"Experience",value:l}),l},read(l){if(Object.prototype.hasOwnProperty.call(this.readable,l))return this.readable[l]();Ka("Experience",l,"read")},actionable:{chime:(...l)=>(Se({type:"act",component:"Experience",action:"chime",args:l}),Bt(()=>W(...l))),chooseLens:(...l)=>(Se({type:"act",component:"Experience",action:"chooseLens",args:l}),Bt(()=>T(...l)))},act(l,...k){if(Object.prototype.hasOwnProperty.call(this.actionable,l))return this.actionable[l](...k);throw Se({type:"unknown_action",component:"Experience",action:l}),new Error("[Clarity AI] Unknown action '"+l+"' on Experience. Declared: chime, chooseLens")},params:{},batch(l){return l(this)},forbidden:[]},J},"Experience")}export{dn as Experience,dn as default};
