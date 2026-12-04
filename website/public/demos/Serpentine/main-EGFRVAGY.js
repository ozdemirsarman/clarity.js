import{_aiAuditRecord as ot,_aiCall as yn,_aiCopy as Ze,_aiThrowForbidden as wn,_attr as yt,_child as ze,_class as rt,_component as Rt,_list as xn,_nodes as At,_onMount as Mn,_style as En,_toNode as _n,_when as wt,aiDiscover as Vt,batch as Tn,computed as $e,effect as Oe,getAIAuditLog as kn,getOwner as Rn,isReactive as Pt,mount as Pn,onDispose as Xt,onMount as Sn,signal as Ie,untrack as Yt}from"./chunk-FEJS2BZW.js";var Ke={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,r){const i=Math.sin(r/2);return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=Math.cos(r/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,r){const i=n[0],t=n[1],s=n[2],a=n[3],f=r[0],c=r[1],p=r[2],m=r[3];return e[0]=i*m+a*f+t*p-s*c,e[1]=t*m+a*c+s*f-i*p,e[2]=s*m+a*p+i*c-t*f,e[3]=a*m-i*f-t*c-s*p,e},slerp(e,n,r,i){let t=r[0],s=r[1],a=r[2],f=r[3],c=n[0]*t+n[1]*s+n[2]*a+n[3]*f;c<0&&(c=-c,t=-t,s=-s,a=-a,f=-f);let p=1-i,m=i;if(c<.9995){const R=Math.acos(c),O=Math.sin(R);p=Math.sin((1-i)*R)/O,m=Math.sin(i*R)/O}const w=n[0]*p+t*m,P=n[1]*p+s*m,v=n[2]*p+a*m,y=n[3]*p+f*m,T=Math.hypot(w,P,v,y)||1;return e[0]=w/T,e[1]=P/T,e[2]=v/T,e[3]=y/T,e},look(e,n,r=[0,1,0]){let i=n[0],t=n[1],s=n[2],a=Math.hypot(i,t,s);if(a<1e-9)return e;i/=a,t/=a,s/=a;let f=r[1]*s-r[2]*t,c=r[2]*i-r[0]*s,p=r[0]*t-r[1]*i;a=Math.hypot(f,c,p),a<1e-6&&(f=1,c=0,p=0,a=1),f/=a,c/=a,p/=a;const m=t*p-s*c,w=s*f-i*p,P=i*c-t*f,v=f+w+s;if(v>0){const y=Math.sqrt(v+1)*2;e[3]=y/4,e[0]=(P-t)/y,e[1]=(i-p)/y,e[2]=(c-m)/y}else if(f>w&&f>s){const y=Math.sqrt(1+f-w-s)*2;e[3]=(P-t)/y,e[0]=y/4,e[1]=(m+c)/y,e[2]=(i+p)/y}else if(w>s){const y=Math.sqrt(1+w-f-s)*2;e[3]=(i-p)/y,e[0]=(m+c)/y,e[1]=y/4,e[2]=(t+P)/y}else{const y=Math.sqrt(1+s-f-w)*2;e[3]=(c-m)/y,e[0]=(i+p)/y,e[1]=(t+P)/y,e[2]=y/4}return e},fromEulerYXZ(e,n,r,i){const t=Math.cos(n/2),s=Math.cos(r/2),a=Math.cos(i/2),f=Math.sin(n/2),c=Math.sin(r/2),p=Math.sin(i/2);return e[0]=f*s*a+t*c*p,e[1]=t*c*a-f*s*p,e[2]=t*s*p-f*c*a,e[3]=t*s*a+f*c*p,e}},we={create(){const e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,r){const i=n[0],t=n[1],s=n[2],a=n[3],f=n[4],c=n[5],p=n[6],m=n[7],w=n[8],P=n[9],v=n[10],y=n[11],T=n[12],R=n[13],O=n[14],G=n[15];for(let V=0;V<4;V++){const ie=r[V*4],ee=r[V*4+1],X=r[V*4+2],te=r[V*4+3];e[V*4]=i*ie+f*ee+w*X+T*te,e[V*4+1]=t*ie+c*ee+P*X+R*te,e[V*4+2]=s*ie+p*ee+v*X+O*te,e[V*4+3]=a*ie+m*ee+y*X+G*te}return e},invert(e,n){const r=n[0],i=n[1],t=n[2],s=n[3],a=n[4],f=n[5],c=n[6],p=n[7],m=n[8],w=n[9],P=n[10],v=n[11],y=n[12],T=n[13],R=n[14],O=n[15],G=r*f-i*a,V=r*c-t*a,ie=r*p-s*a,ee=i*c-t*f,X=i*p-s*f,te=t*p-s*c,ce=m*T-w*y,se=m*R-P*y,he=m*O-v*y,ge=w*R-P*T,Z=w*O-v*T,ne=P*O-v*R;let ae=G*ne-V*Z+ie*ge+ee*he-X*se+te*ce;return ae?(ae=1/ae,e[0]=(f*ne-c*Z+p*ge)*ae,e[1]=(t*Z-i*ne-s*ge)*ae,e[2]=(T*te-R*X+O*ee)*ae,e[3]=(P*X-w*te-v*ee)*ae,e[4]=(c*he-a*ne-p*se)*ae,e[5]=(r*ne-t*he+s*se)*ae,e[6]=(R*ie-y*te-O*V)*ae,e[7]=(m*te-P*ie+v*V)*ae,e[8]=(a*Z-f*he+p*ce)*ae,e[9]=(i*he-r*Z-s*ce)*ae,e[10]=(y*X-T*ie+O*G)*ae,e[11]=(w*ie-m*X-v*G)*ae,e[12]=(f*se-a*ge-c*ce)*ae,e[13]=(r*ge-i*se+t*ce)*ae,e[14]=(T*V-y*ee-R*G)*ae,e[15]=(m*ee-w*V+P*G)*ae,e):we.identity(e)},perspective(e,n,r,i,t){const s=1/Math.tan(n/2),a=1/(i-t);return e.fill(0),e[0]=s/r,e[5]=s,e[10]=t===1/0?-1:(t+i)*a,e[11]=-1,e[14]=t===1/0?-2*i:2*t*i*a,e},ortho(e,n,r,i,t,s,a){const f=1/(n-r),c=1/(i-t),p=1/(s-a);return e.fill(0),e[0]=-2*f,e[5]=-2*c,e[10]=2*p,e[12]=(n+r)*f,e[13]=(t+i)*c,e[14]=(a+s)*p,e[15]=1,e},compose(e,n,r,i){const t=r[0],s=r[1],a=r[2],f=r[3],c=t+t,p=s+s,m=a+a,w=t*c,P=t*p,v=t*m,y=s*p,T=s*m,R=a*m,O=f*c,G=f*p,V=f*m;return e[0]=(1-(y+R))*i[0],e[1]=(P+V)*i[0],e[2]=(v-G)*i[0],e[3]=0,e[4]=(P-V)*i[1],e[5]=(1-(w+R))*i[1],e[6]=(T+O)*i[1],e[7]=0,e[8]=(v+G)*i[2],e[9]=(T-O)*i[2],e[10]=(1-(w+y))*i[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,r,i=[0,1,0]){let t=n[0]-r[0],s=n[1]-r[1],a=n[2]-r[2],f=Math.hypot(t,s,a)||1;t/=f,s/=f,a/=f;let c=i[1]*a-i[2]*s,p=i[2]*t-i[0]*a,m=i[0]*s-i[1]*t;f=Math.hypot(c,p,m),f<1e-6&&(c=1,p=0,m=0,f=1),c/=f,p/=f,m/=f;const w=s*m-a*p,P=a*c-t*m,v=t*p-s*c;return e[0]=c,e[1]=p,e[2]=m,e[3]=0,e[4]=w,e[5]=P,e[6]=v,e[7]=0,e[8]=t,e[9]=s,e[10]=a,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,r){const i=r[0],t=r[1],s=r[2],a=n[3]*i+n[7]*t+n[11]*s+n[15]||1;return e[0]=(n[0]*i+n[4]*t+n[8]*s+n[12])/a,e[1]=(n[1]*i+n[5]*t+n[9]*s+n[13])/a,e[2]=(n[2]*i+n[6]*t+n[10]*s+n[14])/a,e}},Jt=`#version 300 es
`,Zt=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
precision highp sampler2DArray;
`,St=0,ut=class{constructor({attributes:e={},index:n=null,count:r,instances:i,mode:t="triangles"}={}){this.id=++St,this.mode=t,this.attributes={};for(const[a,f]of Object.entries(e))this.attributes[a]={size:3,instanced:!1,dynamic:!1,version:1,...f,data:Array.isArray(f.data)?new Float32Array(f.data):f.data};this.index=n?{data:n,version:1}:null;const s=Object.values(this.attributes).find(a=>!a.instanced&&a.data);this.count=r??(n?n.length:s?s.data.length/s.size:0),this.instances=i,this._gpu=null,this._bounds=null,this._boundsOf=0,this._given=null}get bounds(){return this._given||this._measure()}_measure(){const e=this.attributes.position;if(!e||!e.data||e.instanced||e.size<3)return null;if(this._bounds&&this._boundsOf===e.version)return this._bounds;const n=e.data,r=e.size;let i=1/0,t=1/0,s=1/0,a=-1/0,f=-1/0,c=-1/0;for(let v=0;v+2<n.length;v+=r){const y=n[v],T=n[v+1],R=n[v+2];y<i&&(i=y),y>a&&(a=y),T<t&&(t=T),T>f&&(f=T),R<s&&(s=R),R>c&&(c=R)}if(i>a)return null;const p=(i+a)/2,m=(t+f)/2,w=(s+c)/2;let P=0;for(let v=0;v+2<n.length;v+=r){const y=(n[v]-p)**2+(n[v+1]-m)**2+(n[v+2]-w)**2;y>P&&(P=y)}return this._boundsOf=e.version,this._bounds={min:[i,t,s],max:[a,f,c],center:[p,m,w],radius:Math.sqrt(P)}}set bounds(e){if(!e){this._given=null;return}const n=e.center||(e.min&&e.max?[(e.min[0]+e.max[0])/2,(e.min[1]+e.max[1])/2,(e.min[2]+e.max[2])/2]:[0,0,0]),r=e.radius??(e.min&&e.max?Math.hypot(e.max[0]-e.min[0],e.max[1]-e.min[1],e.max[2]-e.min[2])/2:0);this._given={min:e.min||n.map(i=>i-r),max:e.max||n.map(i=>i+r),center:n,radius:r,given:!0}}touch(e){return this.attributes[e].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function it({vertex:e,fragment:n,uniforms:r={},defines:i={},blend:t=null,depthTest:s=!0,depthWrite:a=!0,cull:f="back",polygonOffset:c=null,colorWrite:p=!0,feedback:m=null}){const w={id:++St,vertex:e,fragment:n,uniforms:r,defines:i,blend:t,depthTest:s,depthWrite:a,cull:f,polygonOffset:c,colorWrite:p,feedback:m,_key:null};return Fn?.(w),w}var Fn=null,xt=class{constructor({width:e,height:n=e,depth:r=0,data:i,format:t=r?"r8":"rgba8",filter:s="linear",wrap:a=r?"repeat":"clamp",mipmap:f=!1,srgb:c=!1,anisotropy:p=1}){this.width=e,this.height=n,this.depth=r,this.data=i,this.format=t,this.filter=s,this.wrap=a,this.mipmap=f,this.srgb=c,this.anisotropy=p,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},je=class{constructor(e=null,n=null){this.geometry=e,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.cull=void 0,this.bounds=null,this.skin=null,this.world=we.create(),this._local=we.create(),this._q=Ke.create()}add(...e){for(const n of e)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(e){const n=this.children.indexOf(e);return n>=0&&(this.children.splice(n,1),e.parent=null),this}updateWorld(e){we.compose(this._local,this.position,this.quaternion||Ke.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),e?we.multiply(this.world,e,this._local):this.world.set(this._local);for(const n of this.children)n.updateWorld(this.world)}},Ft=class{constructor(){this.projection=we.create(),this.world=we.create(),this.view=we.create(),this.viewProjection=we.create(),this.inverseProjection=we.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(e=this.fov,n=this.aspect,r=this.near,i=this.far){return this.fov=e,this.aspect=n,this.near=r,this.far=i,this.isOrtho=!1,we.perspective(this.projection,e*Math.PI/180,n,r,i),this._made=[0,e,n,r,i,this.projection[10],this.projection[14]],this._sync()}ortho(e,n,r,i,t,s){return this.isOrtho=!0,this.near=t,this.far=s,we.ortho(this.projection,e,n,r,i,t,s),this._made=[1,e,n,r,i,t,s,this.projection[10],this.projection[14]],this._sync()}get reversedProjection(){const e=this.projection,n=this._revM??(this._revM=we.create()),r=this._made;if(n.set(e),r&&e[10]===r[r.length-2]&&e[14]===r[r.length-1]){const i=r[0]?r[5]:r[3],t=r[0]?r[6]:r[4];n[2]=0,n[6]=0,r[0]?(n[10]=1/(t-i),n[14]=t/(t-i)):(n[10]=t===1/0?0:i/(t-i),n[14]=t===1/0?i:t*i/(t-i))}else for(let i=0;i<4;i++)n[i*4+2]=(e[i*4+3]-e[i*4+2])/2;return n}place(e,n,r){return this.position[0]=e[0],this.position[1]=e[1],this.position[2]=e[2],we.lookAt(this.world,e,n,r),this._sync()}shift(e,n,r){return this.position[0]+=e,this.position[1]+=n,this.position[2]+=r,this.world[12]+=e,this.world[13]+=n,this.world[14]+=r,this._sync()}_sync(){return we.invert(this.view,this.world),we.multiply(this.viewProjection,this.projection,this.view),we.invert(this.inverseProjection,this.projection),this._planes=null,this}sees(e){if(e.cull===!1)return!0;const n=e.geometry,r=e.bounds||n&&n.bounds;if(!r||e.cull!==!0&&!e.bounds&&!r.given&&!(e.material&&e.material.still&&!e.skin&&!n.instances))return!0;let i=this._planes;if(!i){i=this._planes=new Float32Array(24);const m=this.viewProjection;for(let w=0;w<6;w++){const P=w>>1,v=w&1?-1:1,y=m[3]+v*m[P],T=m[7]+v*m[4+P],R=m[11]+v*m[8+P],O=m[15]+v*m[12+P],G=Math.hypot(y,T,R)||1;i[w*4]=y/G,i[w*4+1]=T/G,i[w*4+2]=R/G,i[w*4+3]=O/G}}const t=e.world,s=r.center,a=t[0]*s[0]+t[4]*s[1]+t[8]*s[2]+t[12],f=t[1]*s[0]+t[5]*s[1]+t[9]*s[2]+t[13],c=t[2]*s[0]+t[6]*s[1]+t[10]*s[2]+t[14],p=r.radius*Math.sqrt(Math.max(t[0]*t[0]+t[1]*t[1]+t[2]*t[2],t[4]*t[4]+t[5]*t[5]+t[6]*t[6],t[8]*t[8]+t[9]*t[9]+t[10]*t[10]));for(let m=0;m<24;m+=4)if(i[m]*a+i[m+1]*f+i[m+2]*c+i[m+3]<-p)return!1;return!0}project(e,n=[0,0,0]){return we.transformPoint(n,this.viewProjection,e)}ray(e,n,r=[0,0,0],i=[0,0,0]){const t=we.invert($t,this.viewProjection),s=we.transformPoint(en,t,[e,n,-1]),a=we.transformPoint(tn,t,[e,n,0]),f=a[0]-s[0],c=a[1]-s[1],p=a[2]-s[2],m=Math.hypot(f,c,p)||1;return r[0]=s[0],r[1]=s[1],r[2]=s[2],i[0]=f/m,i[1]=c/m,i[2]=p/m,{origin:r,direction:i}}toGround(e,n,r=0,i=[0,0,0]){const t=we.invert($t,this.viewProjection),s=we.transformPoint(en,t,[e,n,-1]),a=we.transformPoint(tn,t,[e,n,0]),f=a[1]-s[1];if(Math.abs(f)<1e-9)return null;const c=(r-s[1])/f;return c<0?null:(i[0]=s[0]+(a[0]-s[0])*c,i[1]=r,i[2]=s[2]+(a[2]-s[2])*c,i)}},$t=we.create(),en=[0,0,0],tn=[0,0,0],Ct=null,Cn=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT],depth32f:[e.DEPTH_COMPONENT32F,e.DEPTH_COMPONENT,e.FLOAT]});function zn(e,{alpha:n=!1,antialias:r=!1,preserveDrawingBuffer:i=!1}={}){const t=e.getContext("webgl2",{alpha:n,antialias:r,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");const s=Cn(t),a=l=>{throw new Error(`[clarity-gl] '${l}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},f=new Map,c={calls:0,triangles:0,programs:0,frames:0,restored:0,culled:0};let p=null,m=null,w=e.width,P=e.height,v=null,y=!1,T=!1,R=0,O=null;const G=new Set,V=new Set,ie=()=>{T=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),O=t.getExtension("EXT_clip_control"),O&&typeof O.clipControlEXT!="function"&&(O=null),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};ie(),e.addEventListener("webglcontextlost",l=>{l.preventDefault(),y=!0}),e.addEventListener("webglcontextrestored",()=>{ie(),R++,f.clear(),c.programs=0,c.restored++,v=null,p=null;for(const l in le)le[l]=void 0;for(const l of G)l._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,w,P),y=!1;for(const l of V)try{l()}catch(z){console.error("[clarity-gl] onRestore:",z)}});function ee(l,z,Y,g){const L=t.createShader(l);if(t.shaderSource(L,z),t.compileShader(L),!t.getShaderParameter(L,t.COMPILE_STATUS)){const o=t.getShaderInfoLog(L)||"",h=+(o.match(/ERROR: \d+:(\d+)/)||[])[1],u=z.split(`
`),d=h?u.slice(Math.max(0,h-3),h+2).map((E,F)=>`${Math.max(1,h-2)+F}: ${E}`).join(`
`):"";throw t.deleteShader(L),Object.assign(new Error(`[clarity-gl] ${Y} shader did not compile
${o}
${d}`),{shader:{backend:"webgl2",stage:Y,log:o,line:h,source:z,material:g}})}return L}function X(l){l._key||(l._key=Object.entries(l.defines).map(([u,d])=>`#define ${u} ${d}
`).join("")+"\0"+l.vertex+"\0"+l.fragment+(l.feedback?"\0"+Object.keys(l.feedback).join():""));let z=f.get(l._key);if(z)return z;const Y=Object.entries(l.defines).map(([u,d])=>`#define ${u} ${d}
`).join(""),g=ee(t.VERTEX_SHADER,Jt+Y+Zt+l.vertex,"vertex",l),L=ee(t.FRAGMENT_SHADER,Jt+Y+Zt+l.fragment,"fragment",l),o=t.createProgram();if(t.attachShader(o,g),t.attachShader(o,L),l.feedback&&t.transformFeedbackVaryings(o,Object.keys(l.feedback),t.SEPARATE_ATTRIBS),t.linkProgram(o),t.deleteShader(g),t.deleteShader(L),!t.getProgramParameter(o,t.LINK_STATUS)){const u=t.getProgramInfoLog(o)||"";throw Object.assign(new Error(`[clarity-gl] program did not link
`+u),{shader:{backend:"webgl2",stage:"link",log:u,material:l}})}z={id:++St,handle:o,uniforms:[],attributes:[],builtin:{}};let h=0;for(let u=0,d=t.getProgramParameter(o,t.ACTIVE_UNIFORMS);u<d;u++){const E=t.getActiveUniform(o,u),F=E.name.replace(/\[0\]$/,""),I=t.getUniformLocation(o,E.name),M=E.type;let A,_=null;if(M===t.SAMPLER_2D||M===t.SAMPLER_2D_SHADOW||M===t.SAMPLER_3D||M===t.SAMPLER_CUBE||M===t.SAMPLER_2D_ARRAY)_={unit:h++,target:M===t.SAMPLER_3D?t.TEXTURE_3D:M===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:M===t.SAMPLER_2D_ARRAY?t.TEXTURE_2D_ARRAY:t.TEXTURE_2D};else if(M===t.FLOAT)A=E.size>1?b=>t.uniform1fv(I,b):b=>t.uniform1f(I,b);else if(M===t.FLOAT_VEC2)A=b=>t.uniform2fv(I,b);else if(M===t.FLOAT_VEC3)A=b=>t.uniform3fv(I,b);else if(M===t.FLOAT_VEC4)A=b=>t.uniform4fv(I,b);else if(M===t.FLOAT_MAT4)A=b=>t.uniformMatrix4fv(I,!1,b);else if(M===t.FLOAT_MAT3)A=b=>t.uniformMatrix3fv(I,!1,b);else if(M===t.INT||M===t.BOOL)A=b=>t.uniform1i(I,b);else if(M===t.INT_VEC2)A=b=>t.uniform2iv(I,b);else continue;const S={name:F,loc:I,set:A,sampler:_};F==="modelMatrix"||F==="viewMatrix"||F==="projectionMatrix"||F==="cameraPosition"||F==="tBones"?z.builtin[F]=S:z.uniforms.push(S)}for(let u=0,d=t.getProgramParameter(o,t.ACTIVE_ATTRIBUTES);u<d;u++){const E=t.getActiveAttrib(o,u);E.name.startsWith("gl_")||z.attributes.push({name:E.name,loc:t.getAttribLocation(o,E.name),columns:E.type===t.FLOAT_MAT4?4:1})}return f.set(l._key,z),c.programs++,z}function te(l){if(l._gpu&&l._gpu.gl===t&&l._gpu.gen===R)return l._gpu;const z=new Map,Y=new Map,g=new Map;let L=null,o=0,h=0;return l._gpu={vaos:Y,gl:t,gen:R,lookups:g,buffer(u){const d=l.attributes[u];if(d.shared)return te(d.shared[0]).buffer(d.shared[1]);let E=z.get(u);return E||(E={handle:t.createBuffer(),version:0},z.set(u,E)),E.version!==d.version&&(t.bindBuffer(t.ARRAY_BUFFER,E.handle),E.version===0||E.bytes!==d.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,d.data,d.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),E.bytes=d.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,d.data),E.version=d.version),E.handle},index(){return l.index?(L||(L=t.createBuffer()),o!==l.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L),t.bufferData(t.ELEMENT_ARRAY_BUFFER,l.index.data,t.STATIC_DRAW),o=l.index.version,h=l.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),h):0},get indexBuf(){return L},free(){for(const u of z.values())t.deleteBuffer(u.handle);for(const u of Y.values())t.deleteVertexArray(u);L&&t.deleteBuffer(L);for(const u of g.values())u.dispose()}}}function ce(l,z){const Y=te(l);let g=Y.vaos.get(z.id);const L=!g;L&&(g=t.createVertexArray(),Y.vaos.set(z.id,g)),t.bindVertexArray(g);for(const h of z.attributes){const u=l.attributes[h.name];if(!u){if(h.columns===4)for(let I=0;I<4;I++)t.vertexAttrib4f(h.loc+I,I===0?1:0,I===1?1:0,I===2?1:0,I===3?1:0);else{const I=h.name==="color"||h.name==="instanceColor"?1:0;t.vertexAttrib4f(h.loc,I,I,I,h.name==="skinWeight"?0:1)}continue}const d=Y.buffer(h.name);if(!L)continue;t.bindBuffer(t.ARRAY_BUFFER,d);const E=u.size/h.columns,F=h.columns>1?u.size*4:0;for(let I=0;I<h.columns;I++)t.enableVertexAttribArray(h.loc+I),t.vertexAttribPointer(h.loc+I,E,t.FLOAT,!1,F,I*E*4),t.vertexAttribDivisor(h.loc+I,u.instanced?1:0)}const o=Y.index();return L&&l.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,Y.indexBuf),o}const se=(l,z,Y,g,L=1)=>{const o=z==="nearest"?t.NEAREST:t.LINEAR,h=Y==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;if(L>1&&g&&z!=="nearest"){const u=t.getExtension("EXT_texture_filter_anisotropic");u&&t.texParameterf(l,u.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(L,t.getParameter(u.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1))}t.texParameteri(l,t.TEXTURE_MIN_FILTER,g?t.LINEAR_MIPMAP_LINEAR:o),t.texParameteri(l,t.TEXTURE_MAG_FILTER,o),t.texParameteri(l,t.TEXTURE_WRAP_S,h),t.texParameteri(l,t.TEXTURE_WRAP_T,h),l===t.TEXTURE_3D&&t.texParameteri(l,t.TEXTURE_WRAP_R,h)};function he({width:l,height:z,data:Y=null,format:g="rgba8",filter:L="linear",wrap:o="clamp",compare:h=!1,mipmap:u=!1,srgb:d=!1,anisotropy:E=1}){const F=Ct&&Ct.formats[g],[I,M,A]=F?[]:s[g]||a(g);let _=Y;const S={tex:null,target:t.TEXTURE_2D,width:l,height:z,update(b){if(_=b,F){t.deleteTexture(S.tex),S._make();return}t.bindTexture(t.TEXTURE_2D,S.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,l,z,M,A,b),u&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(S.tex),G.delete(S)},_make(){if(S.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,S.tex),F){Ct.upload(t,F,{width:l,height:z,format:g,srgb:d,levels:Array.isArray(_)?_:[_]}),se(t.TEXTURE_2D,L,o,Array.isArray(_)&&_.length>1,E);return}t.texImage2D(t.TEXTURE_2D,0,I,l,z,0,M,A,_),u&&t.generateMipmap(t.TEXTURE_2D),se(t.TEXTURE_2D,(g==="depth"||g==="depth32f")&&!h?"nearest":L,o,u,E),h&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return S._make(),G.add(S),S}function ge({size:l,width:z=l,height:Y=l,depth:g=l,data:L,filter:o="linear",wrap:h="repeat",format:u="r8"}){const[d,E,F]=s[u];let I=L;const M={tex:null,target:t.TEXTURE_3D,width:z,height:Y,depth:g,update(A){I=A,t.bindTexture(t.TEXTURE_3D,M.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,z,Y,g,E,F,A)},dispose(){t.deleteTexture(M.tex),G.delete(M)},_make(){M.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,M.tex),t.texImage3D(t.TEXTURE_3D,0,d,z,Y,g,0,E,F,I),se(t.TEXTURE_3D,o,h)}};return M._make(),G.add(M),M}function Z(l){let z=l._gpu;return!z||z.gl!==t?(z=l._gpu=l.depth?ge({width:l.width,height:l.height,depth:l.depth,data:l.data,filter:l.filter,wrap:l.wrap,format:l.format}):he(l),z.version=l.version,z.gl=t):z.version!==l.version&&(z.update(l.data),z.version=l.version),z}function ne(l,z,{format:Y="rgba16f",depth:g=!1,samples:L=0,filter:o="linear",wrap:h="clamp",reversed:u=!1}={}){l=Math.max(1,l|0),z=Math.max(1,z|0),Y==="rgba16f"&&!T&&(Y="rgba8");const d=g==="shadow",E=!!(u&&g&&!d&&O),F=E?t.DEPTH_COMPONENT32F:t.DEPTH_COMPONENT24;let I=[];const M={width:l,height:z,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,reversed:E,dispose(){I.forEach(A=>A()),I=[],M.texture?.dispose(),M.depthTexture?.dispose(),G.delete(M)},_make(){const A=t.createFramebuffer();if(I=[()=>t.deleteFramebuffer(A)],M.fbo=M.draw=A,M.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,A),d?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,M.texture.tex,0),M.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,M.depthTexture.tex,0);else if(g){const _=t.createRenderbuffer();I.push(()=>t.deleteRenderbuffer(_)),t.bindRenderbuffer(t.RENDERBUFFER,_),t.renderbufferStorage(t.RENDERBUFFER,F,l,z),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,_)}if(L>0&&!d){const _=t.createFramebuffer(),S=t.createRenderbuffer(),b=Math.min(L,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,_),t.bindRenderbuffer(t.RENDERBUFFER,S),t.renderbufferStorageMultisample(t.RENDERBUFFER,b,s[Y][0],l,z),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,S);let x=null;g&&(x=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,x),t.renderbufferStorageMultisample(t.RENDERBUFFER,b,F,l,z),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,x)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(M.draw=_,M.resolveBits=t.COLOR_BUFFER_BIT|(g==="texture"?t.DEPTH_BUFFER_BIT:0),I.push(()=>{t.deleteFramebuffer(_),t.deleteRenderbuffer(S),x&&t.deleteRenderbuffer(x)})):(t.deleteFramebuffer(_),t.deleteRenderbuffer(S),x&&t.deleteRenderbuffer(x))}t.bindFramebuffer(t.FRAMEBUFFER,p?p.draw:null)}};return d||(M.texture=he({width:l,height:z,format:Y,filter:o,wrap:h})),(g==="texture"||d)&&(M.depthTexture=he({width:l,height:z,format:E?"depth32f":"depth",compare:d,filter:d?"linear":"nearest"})),M._make(),G.add(M),M}function ae(l){!l||l.draw===l.fbo||!l.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,l.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,l.fbo),t.blitFramebuffer(0,0,l.width,l.height,0,0,l.width,l.height,l.resolveBits,t.NEAREST),l.dirty=!1)}function me(l=null){l!==p&&ae(p),p=l,t.bindFramebuffer(t.FRAMEBUFFER,l?l.draw:m?m.fbo:null),!l&&m?J(m.x,m.y,m.width,m.height):(t.viewport(0,0,l?l.width:w,l?l.height:P),t.disable(t.SCISSOR_TEST)),l&&(l.dirty=!0)}const J=(l,z,Y,g)=>{t.viewport(l,z,Y,g),t.enable(t.SCISSOR_TEST),t.scissor(l,z,Y,g)};function de(l,z,Y,g){if(l===void 0){!p&&m?J(m.x,m.y,m.width,m.height):(t.viewport(0,0,p?p.width:w,p?p.height:P),t.disable(t.SCISSOR_TEST));return}J(l,z,Y,g)}function pe(l=0,z=0,Y=0,g=1,L=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(l,z,Y,g),L&&t.clearDepth(p&&p.reversed?0:1),t.clear(t.COLOR_BUFFER_BIT|(L?t.DEPTH_BUFFER_BIT:0)),le.depthWrite=!0,le.colorWrite=!0}const le={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0,reversed:!1,offsetSign:1};function re(l){le.blend!==l.blend&&(le.blend=l.blend,l.blend?(t.enable(t.BLEND),l.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),le.depthTest!==l.depthTest&&(le.depthTest=l.depthTest,l.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(le.reversed?t.GEQUAL:t.LEQUAL)),le.depthWrite!==l.depthWrite&&(le.depthWrite=l.depthWrite,t.depthMask(l.depthWrite)),le.colorWrite!==l.colorWrite&&(le.colorWrite=l.colorWrite,t.colorMask(l.colorWrite,l.colorWrite,l.colorWrite,l.colorWrite)),le.cull!==l.cull&&(le.cull=l.cull,l.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(l.cull==="front"?t.FRONT:t.BACK)));const z=l.polygonOffset,Y=z&&le.reversed?-1:1;(le.offset!==z||le.offsetSign!==Y)&&(le.offset=z,le.offsetSign=Y,z?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(z[0]*Y,z[1]*Y)):t.disable(t.POLYGON_OFFSET_FILL))}function ue(l,z){for(const Y of l.uniforms){const g=z[Y.name];if(!g)continue;const L=typeof g=="function"?g():g.peek?g.peek():g.value;Y.sampler?(t.activeTexture(t.TEXTURE0+Y.sampler.unit),t.bindTexture(Y.sampler.target,L?L.tex||Z(L).tex:null),t.uniform1i(Y.loc,Y.sampler.unit)):L!=null&&Y.set(L)}}function Me(l,z){const Y=ce(l,z),g=l.count,L=l.mode==="lines"?t.LINES:l.mode==="points"?t.POINTS:t.TRIANGLES;if(l.instances!==void 0){if(l.instances<=0)return;l.index?t.drawElementsInstanced(L,g,Y,0,l.instances):t.drawArraysInstanced(L,0,g,l.instances),L===t.TRIANGLES&&(c.triangles+=g/3*l.instances)}else l.index?t.drawElements(L,g,Y,0):t.drawArrays(L,0,g),L===t.TRIANGLES&&(c.triangles+=g/3);c.calls++}let Ee=null,ye=0;function ke(l,z){z&&z._stamp!==ye&&(z._stamp=ye,z.update()),Ee??(Ee=new xt({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+l.sampler.unit),t.bindTexture(t.TEXTURE_2D,Z(z?z.texture:Ee).tex),t.uniform1i(l.loc,l.sampler.unit)}const _e=[];let Fe=null;function xe(l){if(l.visible){l.geometry&&l.material&&_e.push(l);for(const z of l.children)xe(z)}}function Ne(l){le.reversed!==l&&(le.reversed=l,O&&O.clipControlEXT(O.LOWER_LEFT_EXT,l?O.ZERO_TO_ONE_EXT:O.NEGATIVE_ONE_TO_ONE_EXT),t.depthFunc(l?t.GEQUAL:t.LEQUAL))}function Te(l,z,{override:Y=null,layers:g=1}={}){if(y)return;const L=!!(p&&p.reversed);Ne(L);const o=L&&z.reversedProjection||z.projection;l.updateWorld(null),ye++,_e.length=0,xe(l),_e.sort((h,u)=>!!h.material.blend-!!u.material.blend||h.order-u.order);for(const h of _e){if(!(h.layers&g))continue;if(z.sees&&!z.sees(h)){c.culled++;continue}const u=Y?Y.depthOnly&&h.material.cast||Y:h.material,d=X(u);v!==d&&(t.useProgram(d.handle),v=d),re(u);const E=d.builtin;E.modelMatrix&&E.modelMatrix.set(h.world),E.viewMatrix&&E.viewMatrix.set(z.view),E.projectionMatrix&&E.projectionMatrix.set(o),E.cameraPosition&&E.cameraPosition.set(z.position),E.tBones&&ke(E.tBones,h.skin),Fe=h,ue(d,u.uniforms),Me(h.geometry,d)}Fe=null,t.bindVertexArray(null)}function Re(l,z){if(y)return;const Y=X(z);v!==Y&&(t.useProgram(Y.handle),v=Y),Ne(!!(p&&p.reversed)),re(z),Y.builtin.tBones&&ke(Y.builtin.tBones,null),ue(Y,z.uniforms),Me(l,Y),t.bindVertexArray(null)}return{backend:"webgl2",gl:t,canvas:e,stats:c,texture:he,texture3D:ge,target:ne,setTarget:me,viewport:de,clear:pe,render:Te,draw:Re,program:X,get floatTargets(){return T},get drawing(){return Fe},get reversedDepth(){return!!O},flush(){},_k:{use(l){const z=X(l);return v!==z&&(t.useProgram(z.handle),v=z),ue(z,l.uniforms),z},bind:ce,gpu:te},get lost(){return y},onRestore(l){return V.add(l),()=>V.delete(l)},setSize(l,z){w=e.width=Math.max(1,Math.round(l)),P=e.height=Math.max(1,Math.round(z)),p||t.viewport(0,0,w,P)},get width(){return m?m.width:w},get height(){return m?m.height:P},screen(l=null){m=l,p||me(null)},dispose(){for(const l of f.values())t.deleteProgram(l.handle);f.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function Ln(e,n,r=10,{top:i=e,open:t=!1}={}){const s=n/2,a=[];for(let f=0;f<r;f++){const c=f/r*Math.PI*2,p=(f+1)/r*Math.PI*2,m=Math.sin(c),w=Math.cos(c),P=Math.sin(p),v=Math.cos(p),y=m*e,T=w*e,R=P*e,O=v*e,G=m*i,V=w*i,ie=P*i,ee=v*i;e>0&&a.push(y,-s,T,R,-s,O,ie,s,ee),i>0&&a.push(y,-s,T,ie,s,ee,G,s,V),!t&&(i>0&&a.push(0,s,0,G,s,V,ie,s,ee),e>0&&a.push(0,-s,0,R,-s,O,y,-s,T))}return a}function Dn(e=1,n=2){const r=(1+Math.sqrt(5))/2,i=[],t=n+1,s=[[-1,r,0],[1,r,0],[-1,-r,0],[1,-r,0],[0,-1,r],[0,1,r],[0,-1,-r],[0,1,-r],[r,0,-1],[r,0,1],[-r,0,-1],[-r,0,1]],a=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],f=(p,m,w)=>[p[0]+(m[0]-p[0])*w,p[1]+(m[1]-p[1])*w,p[2]+(m[2]-p[2])*w],c=p=>{const m=e/Math.hypot(p[0],p[1],p[2]);i.push(p[0]*m,p[1]*m,p[2]*m)};for(let p=0;p<a.length;p+=3){const m=s[a[p]],w=s[a[p+1]],P=s[a[p+2]],v=[];for(let y=0;y<=t;y++){const T=f(m,P,y/t),R=f(w,P,y/t),O=t-y,G=[];for(let V=0;V<=O;V++)G.push(O===0?T:f(T,R,V/O));v.push(G)}for(let y=0;y<t;y++)for(let T=0;T<2*(t-y)-1;T++){const R=T>>1;T%2===0?(c(v[y][R+1]),c(v[y+1][R]),c(v[y][R])):(c(v[y][R+1]),c(v[y+1][R+1]),c(v[y+1][R]))}}return i}function Nn(e,n){const r=Math.cos(n),i=Math.sin(n);for(let t=0;t<e.length;t+=3){const s=e[t],a=e[t+1];e[t]=s*r-a*i,e[t+1]=s*i+a*r}return e}function Bn(e,n=0){const r=e.length/3,i=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let f=0;f<e.length;f+=9){const c=e[f+3]-e[f],p=e[f+4]-e[f+1],m=e[f+5]-e[f+2],w=e[f+6]-e[f],P=e[f+7]-e[f+1],v=e[f+8]-e[f+2];t[f/3]=p*v-m*P,t[f/3+1]=m*w-c*v,t[f/3+2]=c*P-p*w}if(n<=0){for(let f=0;f<r;f++){const c=Math.floor(f/3)*3,p=Math.hypot(t[c],t[c+1],t[c+2])||1;i[f*3]=t[c]/p,i[f*3+1]=t[c+1]/p,i[f*3+2]=t[c+2]/p}return i}const s=Math.cos(n*Math.PI/180),a=new Map;for(let f=0;f<r;f++){const c=Math.round(e[f*3]*1e4)+","+Math.round(e[f*3+1]*1e4)+","+Math.round(e[f*3+2]*1e4),p=a.get(c);p?p.push(f):a.set(c,[f])}for(const f of a.values())for(const c of f){const p=Math.floor(c/3)*3,m=Math.hypot(t[p],t[p+1],t[p+2])||1;let w=0,P=0,v=0;for(const T of f){const R=Math.floor(T/3)*3,O=Math.hypot(t[R],t[R+1],t[R+2]);O>0&&(t[p]*t[R]+t[p+1]*t[R+1]+t[p+2]*t[R+2])/(m*O)>=s&&(w+=t[R],P+=t[R+1],v+=t[R+2])}const y=Math.hypot(w,P,v)||1;i[c*3]=w/y,i[c*3+1]=P/y,i[c*3+2]=v/y}return i}var On=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,nn=null,In=()=>nn||(nn=new ut({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function zt(e,n={},{defines:r={},blend:i=null}={}){const t=it({vertex:On,fragment:e,uniforms:n,defines:r,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(s,a=null,f=null){s.setTarget(a),f&&s.viewport(f[0],f[1],f[2],f[3]),s.draw(In(),t),f&&s.viewport()}}}var Be=8,Ja=Be*6,Un=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],Hn=e=>Math.abs(e[1])>.99?[0,0,1]:[0,1,0],Za=Un.map(e=>{const n=Hn(e),r=[-e[0],-e[1],-e[2]],i=[n[1]*r[2]-n[2]*r[1],n[2]*r[0]-n[0]*r[2],n[0]*r[1]-n[1]*r[0]],t=[r[1]*i[2]-r[2]*i[1],r[2]*i[0]-r[0]*i[2],r[0]*i[1]-r[1]*i[0]];return[i,t,e]});function Lt(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let r=e.replace("#","");r.length===3&&(r=r[0]+r[0]+r[1]+r[1]+r[2]+r[2]),n=parseInt(r,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function We(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Lt(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function Gn(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):Lt(e)}function Qn(){const e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:new Float32Array(64)},uSunTile:{value:new Float32Array([0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1])},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(Be*4)},uPointLight:{value:new Float32Array(Be*4)},uPointDir:{value:new Float32Array(Be*4).fill(-2)},uPointCone:{value:new Float32Array(Be*4)},uLampVP:{value:new Float32Array(Be*16)},uLampTile:{value:new Float32Array(Be*4)},tLampShadow:{value:null},uLampMap:{value:1},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1},uF0More:{value:[0,0,0]}};let n=null,r=[0,0,0],i=[0,0,0],t=[0,0,0],s=null,a=null,f=[5,10,5],c=[0,0,0];const p=()=>{for(let v=0;v<3;v++)e.uSkyLight.value[v]=i[v]+r[v],e.uGroundLight.value[v]=t[v]+r[v]},m=Array.from({length:Be},()=>({on:!1,cone:!1,position:[0,0,0],dir:[0,-1,0],angle:0,reach:0})),w=v=>((!a||a.of!==v)&&(a?.tex.dispose(),a={of:v,tex:v.texture({width:1,height:1,format:"depth",compare:!0})}),a.tex),P={uniforms:e,_lit:[],_env:null,_owned:new Set,_lamps:m,get _sun(){return{from:f,to:c}},_lampless(v){const y=e.uPointCone.value;for(let T=0;T<Be;T++)y[T*4+1]=y[T*4+2]=0;return e.tLampShadow.value=w(v),P},sky(v="#ffffff",y="#000000",T=1){return i=We(v).map(R=>R*T),t=We(y).map(R=>R*T),p(),P},ambient(v="#ffffff",y=0){return r=We(v).map(T=>T*y),p(),P},sun(v=[5,10,5],y="#ffffff",T=1,R=[0,0,0]){const O=[v[0]-R[0],v[1]-R[1],v[2]-R[2]],G=Math.hypot(O[0],O[1],O[2])||1,V=We(y);return e.uSunDir.value=[O[0]/G,O[1]/G,O[2]/G],e.uSunLight.value=[V[0]*T,V[1]*T,V[2]*T],f=[v[0],v[1],v[2]],c=[R[0],R[1],R[2]],P},point(v,y,T="#ffffff",R=1,O=0,G=2){if(v<0||v>=Be)return P;const V=We(T);e.uPointPos.value.set([y[0],y[1],y[2],O],v*4),e.uPointLight.value.set([V[0]*R,V[1]*R,V[2]*R,G],v*4),e.uPointDir.value[v*4+3]=-2;const ie=m[v];return ie.on=R>0,ie.cone=!1,ie.reach=O,ie.position[0]=y[0],ie.position[1]=y[1],ie.position[2]=y[2],P},spot(v,y,T=[0,0,0],R="#ffffff",O=1,{angle:G=30,penumbra:V=.2,reach:ie=0,decay:ee=2}={}){if(v<0||v>=Be)return P;P.point(v,y,R,O,ie,ee);const X=[T[0]-y[0],T[1]-y[1],T[2]-y[2]],te=Math.hypot(X[0],X[1],X[2])||1,ce=Math.min(89,Math.max(1,G))*Math.PI/180,se=Math.cos(ce),he=Math.max(se+1e-4,Math.cos(ce*(1-Math.min(1,Math.max(0,V)))));e.uPointDir.value.set([X[0]/te,X[1]/te,X[2]/te,se],v*4),e.uPointCone.value[v*4]=he;const ge=m[v];return ge.cone=!0,ge.angle=ce*180/Math.PI,ge.dir[0]=X[0]/te,ge.dir[1]=X[1]/te,ge.dir[2]=X[2]/te,P},fog(v,{near:y=0,far:T=0,density:R=0}={}){return n=v??null,e.uFog.value=v==null?[0,0,0]:[y,T,R],P.toScreen(e.uScreen.value>.5)},castShadows(v,y,{size:T=1024,extent:R=10,near:O=.5,far:G=200,layers:V=2,bias:ie=.04}={}){(!s||s.size!==T||s.of!==v)&&(s?.target.dispose(),s={size:T,of:v,target:v.target(T,T,{depth:"shadow"}),camera:new Ft,depth:qn()});const ee=e.uSunDir.value,X=s.camera,te=Math.hypot(f[0]-c[0],f[1]-c[1],f[2]-c[2])||20;return X.ortho(-R,R,-R,R,O,G),X.place([c[0]+ee[0]*te,c[1]+ee[1]*te,c[2]+ee[2]*te],c,Math.abs(ee[1])>.99?[0,0,1]:[0,1,0]),v.setTarget(s.target),v.clear(0,0,0,0),v.render(y,X,{override:s.depth,layers:V}),e.uSunVP.value.set(X.viewProjection,0),e.uSunTile.value.set([0,0,1,1],0),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/T,ie],e.tLampShadow.value||P._lampless(v),P},noShadows(v){const y=a&&a.tex;return e.tSunShadow.value=w(v),e.uSunShadow.value=[0,0,0],(!e.tLampShadow.value||e.tLampShadow.value===y)&&P._lampless(v),P},dispose(){s?.target.dispose(),a?.tex.dispose(),s=a=null;for(const v of[...P._owned])v.dispose();P._owned.clear()},toScreen(v){return e.uScreen.value=v?1:0,n!=null&&(e.uFogColor.value=v?Gn(n):We(n)),P}};return P}var jn=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,Wn=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${jn}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,qn=()=>{const e=it({vertex:Wn,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});return e.depthOnly=!0,e},Kn=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16),Vn=e=>typeof globalThis.cancelAnimationFrame=="function"?globalThis.cancelAnimationFrame(e):clearTimeout(e),Xn=.1,qe=[],Mt=new Set,st=Ie(!!globalThis.__clarityCheck),et=null,ft=0,dt=0,Dt=1,Nt=!1,vt=null,Bt=0;function Ot(e){if(!qe.length)return;const n=qe.slice();Tn(()=>{for(const r of n)if(!r.dead)try{r.fn(e,dt)}catch(i){console.error("[Clarity frame]",i)}})}function It(e,n){for(const r of[...Mt])try{r.render(e,n)}catch(i){console.error("[Clarity renderer]",i)}}function an(){if(Nt||qe.length&&!st.peek())return!0;for(const e of Mt)if(e.needsFrame&&e.needsFrame())return!0;return!1}function ht(){if(et!=null)return;if(!vt){et=Kn(on);return}const e=Bt;et=-1,vt(n=>{e===Bt&&on(n)})}function on(e){et=null;const n=ft?Math.max(0,(e-ft)/1e3):0;ft=e,Nt=!1;const r=st.peek(),i=r?0:Math.min(n,Xn)*Dt;r||(dt+=i,Ot(i)),It(i,!r&&qe.length>0),an()?ht():ft=0}function Yn(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");const r={fn:e,priority:Number(n.priority)||0,dead:!1};let i=qe.findIndex(s=>s.priority>r.priority);i<0&&(i=qe.length),qe.splice(i,0,r);const t=()=>{if(r.dead)return;r.dead=!0;const s=qe.indexOf(r);s>=0&&qe.splice(s,1)};return n.own!==!1&&Rn()&&Xt(t),ht(),t}var Ve={get paused(){return st.get()},pause(){st.set(!0)},resume(){st.peek()&&(st.set(!1),ft=0,ht())},toggle(){st.peek()?Ve.resume():Ve.pause()},get timeScale(){return Dt},set timeScale(e){const n=Number(e);Dt=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return dt},set elapsed(e){const n=Number(e);Number.isFinite(n)&&n>=0&&(dt=n)},get running(){return et!=null},get callbacks(){return qe.length},step(e=1/60){const n=Math.max(0,Number(e)||0);dt+=n,Ot(n),It(n,qe.length>0)},advance(e,n=1/60){const r=Math.max(1e-4,Number(n)||.016666666666666666);let i=Math.max(0,Number(e)||0),t=0;for(;i>1e-9&&t<1e6;){const s=Math.min(r,i);dt+=s,Ot(s),i-=s,t++}return It(0,qe.length>0),t},request(){Nt=!0,ht()},drive(e){et!=null&&!vt&&Vn(et),Bt++,et=null,ft=0,vt=typeof e=="function"?e:null,an()&&ht()},get driven(){return vt!=null}};function Jn(e){return Mt.add(e),ht(),()=>{Mt.delete(e)}}var Ut="clarity-gl",gt=2,rn=e=>Pt(e)||typeof e=="function",Le=e=>Pt(e)?e.get():typeof e=="function"?e():e;function De(e,n,r,i){n!==void 0&&(rn(n)?Oe(()=>{const t=Le(n);Yt(()=>r(t)),e.__glctx?.invalidate(e,i)}):r(n))}function He(e){return Pt(e)&&(e=e.peek()),typeof e=="function"?e:null}var tt=(e,n=0)=>{const r=Number(e);return Number.isFinite(r)?r:n};function Zn(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=tt(n[0]),e[1]=tt(n[1]),e[2]=tt(n[2]);return}"x"in n&&(e[0]=tt(n.x)),"y"in n&&(e[1]=tt(n.y)),"z"in n&&(e[2]=tt(n.z))}}function $n(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function sn(e){const n=e.__glnode;if(!n||e.__glkind==="scene")return;const r=$n(e);if(!r){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==r.__glnode&&r.__glnode.add(n),e.__glparent=r.__glnode,e.__glctx=r.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate(e,"added")}function ln(e){const n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(e,"removed"),e.__glparent=null,e.__glctx=null)}var cn=!1;function un(e,n){!cn&&typeof customElements<"u"&&(customElements.get(Ut)||customElements.define(Ut,class extends HTMLElement{connectedCallback(){sn(this)}disconnectedCallback(){ln(this)}}),cn=!0);const r=document.createElement(Ut);return r.setAttribute("data-kind",e),r.style.display="none",r.__glnode=n,r.__glkind=e,n.kind??(n.kind=e),n._el=r,r}function fn(e,n){const r=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],i=_n(r);i&&e.appendChild(i)}var ea=/^(position|rotation|scale)-([xyz])$/,ta=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|poke(?:move|end)?|focus|blur|key(?:down|up))$/i;function na(e,n,r){const i=un(e,n);De(i,r.name,s=>{n.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",n.name)});for(const s of["position","rotation","scale"])r[s]!==void 0&&De(i,r[s],a=>Zn(n[s],a),s);for(const s of Object.keys(r)){const a=ea.exec(s),f=!a&&ta.exec(s),c=f&&He(r[s]);if(a)De(i,r[s],p=>{n[a[1]]["xyz".indexOf(a[2])]=tt(p)},s);else if(c){const p=f[1].toLowerCase().replace("double","dbl");(n.on??(n.on={}))[p]=c,/^(focus|blur|key)/.test(p)||(i.__glon=!0)}}for(const s of["label","role","focusable","aria"])r[s]!==void 0&&De(i,r[s],a=>{(n.a11y??(n.a11y={}))[s]=a});De(i,r.pickable,s=>{n.pickable=s!==!1}),De(i,r.visible,s=>{n.visible=s!==!1},"visible"),De(i,r.castShadow,s=>{n.layers=s?n.layers|gt:n.layers&~gt}),De(i,r.renderOrder,s=>{n.order=tt(s)}),r.bake!==void 0&&De(i,r.bake,s=>{n.bake=s!==!1});const t=r.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),i}function aa(e={}){return Rt(()=>{const n=na("primitive",Le(e.object)??new je,{...e,object:void 0});return rn(e.object)&&De(n,e.object,r=>{const i=r??new je;if(n.__glnode===i)return;const t=n.isConnected&&n.__glparent;t&&ln(n),n.__glon&&(i.on=n.__glnode.on),n.__glnode=i,t&&sn(n)}),fn(n,e.children),n},"Primitive")}var dn=null,oa="in vec2 position; out vec2 vUv; void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }",ra="in vec2 vUv; out vec4 o; uniform sampler2D tMap; void main() { o = texture(tMap, vUv); }",Ht=globalThis.__clarityCheck;function ia(e){dn=typeof e=="function"?e:null}var sa=(e,n)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-QD24FHXD.js").then(r=>r.webgpu(e,n)):null,hn=()=>import(import.meta.url).catch(()=>null),mn=new WeakMap;function la(e={}){return Rt(()=>{const n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+Le(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";const r=document.createElement("canvas");r.style.display="block",r.style.width="100%",r.style.height="100%",r.style.outline="none",n.appendChild(r);const i=new Ft,t=Le(e.camera)||{};i.perspective(t.fov??50,1,t.near??.1,t.far??1e3);const s=e.root||new je,a=Le(e.lights)||Qn(),f=Le(e.quality);let c=null,p=null,m=!1,w=!0,P=0,v=null,y=null,T=[0,0,0],R=!1,O=null,G=!1,V=null,ie=null,ee=!1;const X=new Set;let te=[],ce=[],se=null,he=null;const ge=[],Z=(g="invalidate()",L)=>{let o=0;for(;o<te.length&&(te[o]!==g||te[o+1]!==L);)o+=3;o<36&&(te[o]=g,te[o+1]=L,te[o+2]=(te[o+2]||0)+1)};let ne=null;const ae=()=>{if(ne){const g=ne;ne=null,J.invalidate(g[0],g[1])}},me=(g,L)=>(g&&g.__glkind?g.__glkind+(g.__glnode&&g.__glnode.name?' "'+g.__glnode.name+'"':""):String(g))+(L?": "+L:""),J={canvas:r,el:n,camera:i,scene:s,lights:a,get name(){return Le(e.name)??""},quality:f,get renderer(){return c},get backend(){return c?c.backend:null},get effects(){return p},get renders(){return P},get stats(){return c?c.stats:null},invalidate(g,L){w=!0,Z(g,L),c&&Ve.request()},render(){c&&(Z("render()"),z(0))},get why(){const g=[];for(let L=0;L<ce.length;L+=3)g.push(me(ce[L],ce[L+1])+(ce[L+2]>1?" ×"+ce[L+2]:""));return g},watch(g){return(se??(se=new Set)).add(g),()=>se.delete(g)},screenshot(g="image/png",L){return J.render(),c?r.toDataURL(g,L):""},inspect:()=>hn().then(g=>g&&g.inspectScene?g.inspectScene(J):null),announce(g,L){V?V.announce(g,L):ie=[g,L]},get a11y(){return V}};n.__glscene=J,mn.set(J,{parts:{api:J,clock:Ve,lightNodes:X,lights:a,lamps:Be},tools:null,live:null});const de={clock:Ve,pinned:Le(e.backend)===!1,without:!1};Ht?.scene?.(J,de);const pe=new Set,le={lights:a,camera:i,canvas:r,invalidate:J.invalidate,beforeRender(g){return pe.add(g),()=>pe.delete(g)},later(g,L){Ve.paused?ne=[g,L]:J.invalidate(g,L)},xr(g){he?g(he):e.xr&&ge.push(g)},_attached(g){g.__glon&&!e.events&&!e.xr&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),g.__glnode.a11y&&g.__glkind!=="text"&&!e.a11y&&!n.__glwarned&&(n.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),re(g.__glnode,L=>{L.light&&X.add(L)})},_detached(g){re(g.__glnode,L=>X.delete(L))}},re=(g,L)=>{L(g);for(const o of g.children)re(o,L)},ue=un("scene",s);ue.__glctx=le;const Me=[0,2,6],Ee=[0,0,0];i.place(Me,Ee),De(ue,e.camera,g=>{g&&((g.fov!=null||g.near!=null||g.far!=null)&&i.perspective(g.fov??i.fov,i.aspect,g.near??i.near,g.far??i.far),g.position&&(Me[0]=g.position[0],Me[1]=g.position[1],Me[2]=g.position[2]),g.lookAt&&(Ee[0]=g.lookAt[0],Ee[1]=g.lookAt[1],Ee[2]=g.lookAt[2]),(g.position||g.lookAt)&&i.place(Me,Ee))}),De(ue,e.background,g=>{T=g==null||g===!1?[0,0,0]:Lt(g)}),De(ue,e.fog,g=>{g?a.fog(g.color??"#000000",{near:g.near??0,far:g.far??0,density:g.density??0}):a.fog(null)}),De(ue,e.shadows,g=>{R=!!g}),De(ue,e.label,g=>{g==null||g===""?(r.removeAttribute("aria-label"),r.removeAttribute("role")):(r.setAttribute("role","img"),r.setAttribute("aria-label",String(g)))});let ye;De(ue,e.announce,g=>{g!==ye&&(ye=g,g!=null&&g!==""&&J.announce(g))}),f&&De(ue,f.level,()=>Y()),fn(ue,e.children),n.appendChild(ue);const ke=[0,0,0],_e=[];let Fe=!1,xe=!1;function Ne(){s.updateWorld(null);let g=null,L=null,o=null,h=0,u=0;_e.length=0;let d=0;for(const I of X){const M=I.light;!I.visible||M.off||(M.kind==="sky"?g=M:M.kind==="ambient"?L=M:M.kind==="sun"?o=I:(M.kind==="point"||M.kind==="spot")&&u++<Be&&(ke[0]=I.world[12],ke[1]=I.world[13],ke[2]=I.world[14],M.kind==="spot"?a.spot(h,ke,M.target,M.color,M.intensity,M):a.point(h,ke,M.color,M.intensity,M.distance,M.decay),M.castShadow&&M.intensity>0&&(_e.push(h),d=Math.max(d,M.mapSize)),h++))}const E=He(e.manyLamps);for(E?[h,d]=E(a)._take(X,a,i,_e):(a._many?.clear(),u>Be&&!xe&&(xe=!0,console.warn("[clarity-gl] over 8 lamps: use manyLamps")));h<Be;h++)a.point(h,ke,"#000000",0);if(g?a.sky(g.color,g.groundColor,g.intensity):a.sky("#000000","#000000",0),L?a.ambient(L.color,L.intensity):a.ambient("#000000",0),o?a.sun([o.world[12],o.world[13],o.world[14]],o.light.color,o.light.intensity,o.light.target):a.sun([0,1,0],"#000000",0),o&&o.light.castShadow&&R&&(!f||f.get("shadows"))){const I=f?Math.min(o.light.mapSize,f.get("shadowMapSize")):o.light.mapSize,M=o.light.cascades>1&&He(e.cascades);o.light.cascades>1&&!M&&!ee&&(ee=!0,console.warn("[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from '@clarity-js/gl'): the sun has one shadow map without it.")),M?M(a,c,s,{cascades:o.light.cascades,camera:i,distance:o.light.distance,size:I,layers:gt}):a.castShadows(c,s,{size:I,extent:o.light.extent,layers:gt})}else a.noShadows(c);const F=_e.length&&R&&(!f||f.get("shadows"))?He(e.lamps):null;_e.length&&R&&!He(e.lamps)&&!Fe&&(Fe=!0,console.warn("[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>")),F?F(a,c,s,{which:_e,size:f?Math.min(d,f.get("shadowMapSize")):d,layers:gt}):a._lampless(c)}J.light=Ne;let Te=null,Re=null;const l=()=>p&&(G||!f||f.get("effects"))?p:null;function z(g){const L=c.stats,o=L.calls,h=L.triangles,u=L.culled,d=ce;ce=te,te=d,te.length=0,Ne(),f?.tick();for(const E of pe)E(g,c);if(he&&he.session)he._draw(()=>c.render(s,i),G?null:l(),g),a.toScreen(!l());else if(l())p.render(g);else if(J.reversedDepth){const E=c.width,F=c.height;(!Te||Te.width!==E||Te.height!==F)&&(Te?.dispose(),Te=c.target(E,F,{format:"rgba8",depth:!0,reversed:!0,samples:Le(e.antialias)?4:0})),c.setTarget(Te),c.clear(T[0],T[1],T[2],1),c.render(s,i),Re??(Re=[new ut({attributes:{position:{data:new Float32Array([-1,-1,3,-1,-1,3]),size:2}}}),it({vertex:oa,fragment:ra,uniforms:{tMap:{value:null}},depthTest:!1,depthWrite:!1,cull:"none"})]),Re[1].uniforms.tMap.value=Te.texture,c.setTarget(null),c.draw(Re[0],Re[1])}else c.setTarget(null),c.clear(T[0],T[1],T[2],1),c.render(s,i);if(c.flush(),L.frames++,P++,se){const E={frame:P,time:performance.now(),dt:g,why:J.why,calls:L.calls-o,triangles:L.triangles-h,culled:L.culled-u};for(const F of se)F(E)}V?.place()}function Y(){if(!c)return;const g=n.clientWidth||300,L=n.clientHeight||150,o=Math.min(globalThis.devicePixelRatio||1,Number(Le(e.dpr))||2)*(f&&!G?f.get("scale"):1);a.toScreen(!l()),c.setSize(g*o,L*o),i.perspective(i.fov,g/L,i.near,i.far),p?.setPixelRatio?.(o),p?.setSize?.(g,L),J.invalidate("resize")}return Sn(async()=>{const g=Ht&&Ht.backend,L={antialias:!!Le(e.antialias),alpha:!!Le(e.alpha)};let o=g==="webgl2"||Le(e.backend)===!1?null:e.xr?globalThis.XRGPUBinding&&He(e.backend)||null:He(e.backend)||dn;if(!o&&g==="webgpu"&&!de.pinned&&!e.xr){if(o=(await hn())?.webgpu||null,m)return;o||(de.without=!0)}if(o){try{c=await o(r,e.xr?{...L,xr:!0}:L)||null}catch(A){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",A?.message??A),c=null}if(m){c?.dispose(),c=null;return}}if(!c)try{c=zn(r,L)}catch(A){console.error(A?.message??A);return}c.onRestore(()=>J.invalidate("the context came back")),a.noShadows(c);const h=Le(e.depth)==="reversed"&&!!c.reversedDepth;J.reversedDepth=h;const u=He(e.effects),d=He(e.upscale),E=u||d;if(u&&d&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),E){try{p=await E({renderer:c,scene:s,camera:i,canvas:r,lights:a,quality:f,invalidate:J.invalidate,background:()=>T,reversed:h}),G=!!p&&!u}catch(A){console.error("[clarity-gl] the lens failed, drawing without it:",A?.message??A),p=null}if(m){p?.dispose?.();return}}typeof ResizeObserver<"u"?(y=new ResizeObserver(()=>Y()),y.observe(n)):addEventListener("resize",Y),Y(),v=Jn({needsFrame:()=>w||!!(he&&he.session)||Le(e.frameloop)==="always",render(A,_){if(!c)return;const S=Le(e.frameloop)??"auto";A>0&&ae(),(w||S==="always"||S==="auto"&&_)&&(S==="always"?Z('frameloop="always"'):S==="auto"&&_&&Z("frame() callbacks are running"),w=!1,z(A))}});const F=He(e.a11y);F&&(V=F({canvas:r,el:n,camera:i,scene:s}),ie&&(V.announce(...ie),ie=null));const I=He(e.events);if(I){const A=I({canvas:r,camera:i,scene:s,cursor:()=>Le(e.cursor)!==!1});O=A.stop,J.pick=A.pick}const M=He(e.xr);if(M){he=J.xr=M({api:J,canvas:r,camera:i,scene:s,renderer:c,lights:a,resize:Y,background:()=>T});for(const A of ge.splice(0))A(he)}J.invalidate("the scene started"),He(e.onCreated)?.(J)}),Oe(()=>{Ve.paused||Yt(ae)}),Xt(()=>{m=!0;const g=mn.get(J);g.live?g.live.dispose():g.tools?.then(L=>L.dispose()),he?.dispose(),he=null,v?.(),y?.disconnect(),O?.(),V?.stop(),V=null,!y&&typeof removeEventListener=="function"&&removeEventListener("resize",Y),p?.dispose?.(),p=null,Te?.dispose(),Te=null,a.dispose(),c?.dispose(),c=null}),n},"Scene")}var ca=14,mt=1/60,ua=3,Gt=.34,Qt=1.7;function jt(e=1){let n=e>>>0||1;return()=>(n^=n<<13,n^=n>>>17,n^=n<<5,(n>>>0)/4294967296)}var Xe=(e,n)=>{const r=Math.hypot(e,n);return .07*r*r+(r>Qt?.32*(r-Qt)*(r-Qt):0)};function fa(e,{seed:n=7,spacing:r=.06}={}){const i=jt(n),t=[];let s=0;for(const o of e){const h=Math.max(12,Math.round(o.length/r)+1);t.push({sp:o,start:s,n:h,spacing:o.length/(h-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:o.speed,bias:0,biasT:0}),s+=h}const a=new Float32Array(s*3),f=new Float32Array(s*3),c=new Float32Array(s),p=new Float32Array(s),m=new Uint16Array(s),w=new Uint16Array(s),P=new Uint8Array(s),v=(o,h)=>{const u=o.radius;if(h>.78)return u*(.18+.82*Math.pow((1-h)/.22,.85));const d=o.headLen*u/o.length;return h<d?u*(.82+.25*Math.sin(Math.PI*Math.min(1,h/d))):h<d*1.6?u*.86:u*(.9+.1*Math.sin(Math.PI*Math.min(1,(h-d)/.6)))};t.forEach((o,h)=>{o.bendMax=new Float32Array(o.n),o.strut=[new Float32Array(o.n),new Float32Array(o.n)];const u=o.sp.radius;o.nHead=Math.max(2,Math.round(o.sp.headLen*u/o.spacing)),o.trailTurn=o.spacing/(2.2*u),o.neck=Math.min(o.n-2,Math.max(o.nHead+6,Math.round(Math.sqrt(15*(2.4*u+.06)*u)/o.spacing)));for(let d=0;d<o.n;d++){const E=o.start+d;m[E]=h,w[E]=d;const F=v(o.sp,d/(o.n-1));c[E]=F,p[E]=1/(.4+(o.sp.radius/.1)**2);const I=Math.max(2,Math.round(o.sp.headLen*o.sp.radius/o.spacing)),M=d<=I+3?o.sp.radius*1.25:Math.max(F,o.sp.radius*.6),A=Math.min(1.1,o.spacing/(M*2.3));o.bendMax[d]=o.spacing*Math.sin(A/2);const _=o.spacing/A;o.strut[0][d]=2*_*Math.sin(Math.min(Math.PI/2,2*o.spacing/(2*_)))*.98,o.strut[1][d]=2*_*Math.sin(Math.min(Math.PI/2,3*o.spacing/(2*_)))*.98}}),t.forEach((o,h)=>{const u=(i()-.5)*.5,d=(i()-.5)*.5;let E=i()*Math.PI*2,F=Math.max(.25+i()*.3,o.sp.radius*2.6);const I=i()<.5?1:-1,M=.25+h*.22;for(let S=0;S<o.n;S++){const b=(o.start+S)*3,x=o.spacing/Math.max(.2,F);E+=I*x,F=Math.min(1,F+.0035+(i()-.5)*.004),a[b]=u+Math.cos(E)*F,a[b+2]=d+Math.sin(E)*F,a[b+1]=M+Math.sin(S*.11+h)*.06}const A=o.start*3,_=(o.start+1)*3;o.heading=Math.atan2(a[A+2]-a[_+2],a[A]-a[_]),y(o)}),f.set(a);function y(o){const h=o.n+16;o.trail||(o.trail=new Float32Array(h*3)),o.trailLen=0,o.trailHead=0,o.tp=null;for(let u=o.n-1;u>=1;u--)T(o,a[(o.start+u)*3],a[(o.start+u)*3+1],a[(o.start+u)*3+2],!0)}function T(o,h,u,d,E=!1){if(!Number.isFinite(h+u+d))return!1;if(!E&&o.trailLen>=2){const F=O(o,0),I=O(o,1),M=o.trail;let A=M[F]-M[I],_=M[F+1]-M[I+1],S=M[F+2]-M[I+2];const b=Math.hypot(A,_,S);let x=h-M[F],D=u-M[F+1],C=d-M[F+2];const N=Math.hypot(x,D,C);if(b>1e-6&&N>1e-6){A/=b,_/=b,S/=b,x/=N,D/=N,C/=N;const U=Math.max(-1,Math.min(1,A*x+_*D+S*C)),B=Math.acos(U),W=Math.min(N,o.spacing*1.25),oe=o.trailTurn*(W/o.spacing);if(B>oe){if(B>1.75)return!1;let j=x-A*U,k=D-_*U,K=C-S*U;const Q=Math.hypot(j,k,K)||1;j/=Q,k/=Q,K/=Q;const H=o.spacing/o.trailTurn,$=M[F]+j*H-h,fe=M[F+1]+k*H-u,Ae=M[F+2]+K*H-d;if($*$+fe*fe+Ae*Ae<H*H*.96)return!1;const be=Math.cos(oe),Qe=Math.sin(oe);h=M[F]+(A*be+j*Qe)*W,u=M[F+1]+(_*be+k*Qe)*W,d=M[F+2]+(S*be+K*Qe)*W}else N>W&&(h=M[F]+x*W,u=M[F+1]+D*W,d=M[F+2]+C*W)}}return R(o,h,u,d),!0}function R(o,h,u,d){const E=o.trail.length/3;o.trailHead=(o.trailHead+1)%E;const F=o.trailHead*3;o.trail[F]=h,o.trail[F+1]=u,o.trail[F+2]=d,o.trailLen=Math.min(E,o.trailLen+1)}function O(o,h){const u=o.trail.length/3;return((o.trailHead-Math.min(h,o.trailLen-1))%u+u)%u*3}const G=16,V=10,ie=16,ee=-G*Gt/2,X=-.6,te=-ie*Gt/2,ce=G*V*ie,se=new Int32Array(ce+1),he=new Int32Array(s),ge=new Int32Array(s),Z=(o,h,u)=>Math.max(0,Math.min(u-1,Math.floor((o-h)/Gt)));function ne(){se.fill(0);for(let h=0;h<s;h++){const u=(Z(a[h*3+1],X,V)*ie+Z(a[h*3+2],te,ie))*G+Z(a[h*3],ee,G);he[h]=u,se[u+1]++}for(let h=0;h<ce;h++)se[h+1]+=se[h];const o=se.slice(0,ce);for(let h=0;h<s;h++)ge[o[he[h]]++]=h}function ae(){ne(),P.fill(0);for(let o=0;o<s;o++){const h=a[o*3],u=a[o*3+1],d=a[o*3+2],E=Z(h,ee,G),F=Z(u,X,V),I=Z(d,te,ie),M=m[o],A=w[o];for(let _=-1;_<=1;_++){const S=F+_;if(!(S<0||S>=V))for(let b=-1;b<=1;b++){const x=I+b;if(!(x<0||x>=ie))for(let D=-1;D<=1;D++){const C=E+D;if(C<0||C>=G)continue;const N=(S*ie+x)*G+C;for(let U=se[N];U<se[N+1];U++){const B=ge[U];if(B<=o)continue;const W=c[o]+c[B];if(m[B]===M&&Math.abs(w[B]-A)*t[M].spacing<W*1.6+.02)continue;const oe=a[B*3]-h,j=a[B*3+1]-u,k=a[B*3+2]-d,K=oe*oe+j*j+k*k;if(K>=W*W||K<1e-12)continue;const Q=Math.sqrt(K),H=(W-Q)/Q;let $=p[o]/(p[o]+p[B]);A===0&&t[M].held<0?$*=.5:w[B]===0&&t[m[B]].held<0&&($=1-(1-$)*.5);const fe=1-$;a[o*3]-=oe*H*$,a[o*3+1]-=j*H*$,a[o*3+2]-=k*H*$,a[B*3]+=oe*H*fe,a[B*3+1]+=j*H*fe,a[B*3+2]+=k*H*fe,P[o]=1,P[B]=1,A===0&&(a[o*3+1]+=(W-Q)*.3),w[B]===0&&(a[B*3+1]+=(W-Q)*.3)}}}}}}function me(){for(const o of t)for(let h=0;h<2*(o.n-1);h++){const u=h<o.n-1?h:2*(o.n-1)-1-h,d=(o.start+u)*3,E=d+3,F=a[E]-a[d],I=a[E+1]-a[d+1],M=a[E+2]-a[d+2],A=Math.hypot(F,I,M)||1e-6,_=(A-o.spacing)/A,S=o.held>=0?.5:u===0?0:.5,b=1-S;a[d]+=F*_*S,a[d+1]+=I*_*S,a[d+2]+=M*_*S,a[E]-=F*_*b,a[E+1]-=I*_*b,a[E+2]-=M*_*b}}function J(){for(const o of t){{const h=o.nHead,u=o.start*3,d=(o.start+h)*3;for(let E=1;E<h;E++){const F=E/h,I=(o.start+E)*3;for(let M=0;M<3;M++)a[I+M]+=(a[u+M]+(a[d+M]-a[u+M])*F-a[I+M])*.6}}for(let h=2;h<=3;h++)for(let u=0;u<o.n-h;u++){const d=(o.start+u)*3,E=d+h*3,F=a[E]-a[d],I=a[E+1]-a[d+1],M=a[E+2]-a[d+2],A=Math.hypot(F,I,M),_=o.strut[h-2][u];if(A>=_||A<1e-7)continue;const S=(A-_)/A*.5,b=u===0&&o.held<0?0:.5,x=1-b;a[d]+=F*S*b*2,a[d+1]+=I*S*b*2,a[d+2]+=M*S*b*2,a[E]-=F*S*x*2,a[E+1]-=I*S*x*2,a[E+2]-=M*S*x*2}for(let h=0;h<2;h++)for(let u=1;u<o.n-1;u++){const d=h===0?u:o.n-1-u,E=(o.start+d-1)*3,F=E+3,I=E+6,M=(a[E]+a[I])*.5,A=(a[E+1]+a[I+1])*.5,_=(a[E+2]+a[I+2])*.5,S=a[F]-M,b=a[F+1]-A,x=a[F+2]-_,D=Math.hypot(S,b,x),C=o.bendMax[d];if(D<=C)continue;const N=(D-C)/D,U=d-1===0&&o.held<0?0:.25;a[F]-=S*N*.5,a[F+1]-=b*N*.5,a[F+2]-=x*N*.5,a[E]+=S*N*U,a[E+1]+=b*N*U,a[E+2]+=x*N*U,a[I]+=S*N*.25,a[I+1]+=b*N*.25,a[I+2]+=x*N*.25}}}function de(o,h){for(let u=0;u<2;u++){const d=h,E=u===0?1:-1;for(let F=d;F>=0&&F<o.n-1&&F+E>=0&&F+E<o.n;F+=E){const I=(o.start+F)*3,M=(o.start+F+E)*3,A=a[M]-a[I],_=a[M+1]-a[I+1],S=a[M+2]-a[I+2],b=Math.hypot(A,_,S)||1e-6;if(b<=o.spacing*1.02)continue;const x=(b-o.spacing)/b;a[M]-=A*x,a[M+1]-=_*x,a[M+2]-=S*x}}}function pe(){for(let o=0;o<s;o++){const h=o*3,u=a[h],d=a[h+2],E=Xe(u,d)+c[o]*.72;a[h+1]<E&&(a[h+1]=E,f[h]+=(a[h]-f[h])*.35,f[h+2]+=(a[h+2]-f[h+2])*.35,P[o]=1);const F=Math.hypot(u,d);F>2.3&&(a[h]*=2.3/F,a[h+2]*=2.3/F)}}const le={active:!1,x:0,y:0,z:0},re={snake:-1,node:-1,x:0,y:0,z:0};let ue=0;function Me(o,h,u){if(o.held>=0)return;const d=o.start*3,E=a[d],F=a[d+2];o.wander+=u*.35,o.goalA+=u*.05*(h%2?1:-1);const I=Math.cos(o.goalA)*o.goalR,M=Math.sin(o.goalA)*o.goalR;let A=Math.atan2(M-F,I-E),_=.6;const S=Math.hypot(E,F);if(S>.95&&(A=Math.atan2(-F,-E),_=2.4*(S-.95)/.4+.6),o.curious=0,le.active&&o.sp.id!=="gaboon"){const H=Math.hypot(le.x-E,le.z-F);H<1.1&&(o.curious=1-H/1.1,A=Math.atan2(le.z-F,le.x-E),_=1.6*o.curious)}let b=A-o.heading;b=Math.atan2(Math.sin(b),Math.cos(b));const x=Math.sin(o.wander*1.7+h)*.8+Math.sin(o.wander*.63+h*3.1)*.6,D=Math.min(1.6,Math.max(.18,o.adv/(2.4*o.sp.radius)));o.biasT>0&&(o.biasT-=u),o.heading+=Math.max(-D,Math.min(D,b*_+x*.9+(o.biasT>0?o.bias*2.5:0)))*u,o.nextPause-=u,o.pause>0?(o.pause-=u,o.pause<=0&&(o.nextPause=4+i()*10)):o.nextPause<=0&&(o.pause=1.5+i()*3.5);const C=o.pause>0?0:1;o.speedMul+=(C-o.speedMul)*Math.min(1,u*2.5),o.liftTarget=o.pause>0?.6:o.curious>.2?.8*o.curious:.08,o.lift+=(o.liftTarget-o.lift)*Math.min(1,u*1.5);const N=o.sp.speed*o.speedMul*(1+o.curious*.4);o.want=N*u;const U=Math.cos(o.heading)*N*u,B=Math.sin(o.heading)*N*u;a[d]+=U,f[d]+=U,a[d+2]+=B,f[d+2]+=B,o.moved+=N*u,o.tp||(o.tp=[a[d],a[d+1],a[d+2]]);const W=Math.min(1,(N*u+.002)/(o.sp.radius*.9));o.tp[0]+=(a[d]-o.tp[0])*W,o.tp[1]+=(a[d+1]-o.tp[1])*W,o.tp[2]+=(a[d+2]-o.tp[2])*W;const oe=O(o,0),j=o.tp[0]-o.trail[oe],k=o.tp[1]-o.trail[oe+1],K=o.tp[2]-o.trail[oe+2],Q=j*j+k*k+K*K;if(Q>=o.spacing*o.spacing&&!T(o,o.tp[0],o.tp[1],o.tp[2])&&Q>o.spacing*o.spacing*36){const $=o.tp;y(o),o.tp=$}o.flickRate=1+o.curious*3+(o.pause>0?1:0),o.nextFlick-=u*o.flickRate,o.flick>0&&(o.flick=Math.max(0,o.flick-u*2.2)),o.nextFlick<=0&&(o.flick=1,o.nextFlick=1.2+i()*3)}function Ee(o){if(o.held>=0)return;let h=a[o.start*3],u=a[o.start*3+1],d=a[o.start*3+2],E=0,F=O(o,0);const I=Math.cos(o.heading),M=Math.sin(o.heading);for(;E<o.trailLen-2&&E<12&&(h-o.trail[F])*I+(d-o.trail[F+2])*M<o.spacing*.35;)E++,F=O(o,E);let A=o.trail[F],_=o.trail[F+1],S=o.trail[F+2],b=Math.hypot(A-h,_-u,S-d),x=0;for(let B=1;B<o.n;B++){let W=o.spacing;for(;b-x<W&&E<o.trailLen-1;)W-=b-x,h=A,u=_,d=S,E++,F=O(o,E),A=o.trail[F],_=o.trail[F+1],S=o.trail[F+2],b=Math.hypot(A-h,_-u,S-d),x=0;x+=W;const oe=b>1e-6?Math.min(1,x/b):0,j=h+(A-h)*oe,k=u+(_-u)*oe,K=d+(S-d)*oe,Q=(o.start+B)*3,H=.22,$=.08,fe=(j-a[Q])*H,Ae=(K-a[Q+2])*H,be=(k-a[Q+1])*$;a[Q]+=fe,f[Q]+=fe,a[Q+2]+=Ae,f[Q+2]+=Ae,a[Q+1]+=be,f[Q+1]+=be}const D=o.neck,C=a[(o.start+D)*3+1],N=o.sp.radius,U=o.lift*N*(o.sp.id==="gaboon"?0:1.2)+o.climb*(.06+N*1.2);for(let B=0;B<D;B++){const W=(o.start+B)*3+1,oe=1-B/D,j=C+U*oe*oe*(3-2*oe);if(a[W]<j){const k=(j-a[W])*.12;a[W]+=k,f[W]+=k}}}function ye(o=mt){ue+=o;const h=.985;for(const u of t){const d=u.start*3;u.hx0=a[d],u.hz0=a[d+2]}for(let u=0;u<s;u++){const d=u*3,F=t[m[u]].held>=0?h:w[u]===0?0:.55,I=(a[d]-f[d])*F,M=(a[d+1]-f[d+1])*h,A=(a[d+2]-f[d+2])*F;f[d]=a[d],f[d+1]=a[d+1],f[d+2]=a[d+2],a[d]+=I,a[d+1]+=M-ca*o*o,a[d+2]+=A}t.forEach((u,d)=>Me(u,d,o));for(const u of t)Ee(u);if(re.snake>=0){const u=(t[re.snake].start+re.node)*3;a[u]+=(re.x-a[u])*.6,a[u+1]+=(re.y-a[u+1])*.6,a[u+2]+=(re.z-a[u+2])*.6}for(let u=0;u<ua;u++)me(),ae(),pe(),me(),J();if(me(),re.snake>=0){const u=t[re.snake],d=(u.start+re.node)*3,E=Math.max(re.y,Xe(re.x,re.z)+c[d/3]);let F=re.x-a[d],I=E-a[d+1],M=re.z-a[d+2];const A=Math.hypot(F,I,M),_=.05;A>_&&(F*=_/A,I*=_/A,M*=_/A),a[d]+=F,a[d+1]+=I,a[d+2]+=M;for(let S=0;S<6;S++)de(u,re.node)}for(let u=0;u<s;u++){const d=u*3,E=t[m[u]].held>=0?.06:.022,F=a[d]-f[d],I=a[d+1]-f[d+1],M=a[d+2]-f[d+2],A=Math.hypot(F,I,M);if(A>E){const _=E/A;a[d]=f[d]+F*_,a[d+1]=f[d+1]+I*_,a[d+2]=f[d+2]+M*_}a[d+1]-f[d+1]>.012&&(f[d+1]=a[d+1]-.012)}for(const u of t){if(u.held>=0||u.want<1e-5){u.climb*=.97;continue}const d=u.start*3,E=((a[d]-u.hx0)*Math.cos(u.heading)+(a[d+2]-u.hz0)*Math.sin(u.heading))/u.want;u.block+=((E<.45?1:0)-u.block)*.06,u.climb+=((u.block>.35?1:0)-u.climb)*(u.block>.35?.05:.015),u.adv+=(Math.max(0,E)*u.want/o-u.adv)*.08,u.stuck=u.block>.8?u.stuck+o:0,u.stuck>2.5&&(u.bias=i()<.5?-1:1,u.biasT=3,u.stuck=0)}for(const u of t)if(u.held>=0){const d=u.start*3,E=d+3;u.heading=Math.atan2(a[d+2]-a[E+2],a[d]-a[E])}}let ke=0;function _e(o){ke+=Math.min(o,.1);let h=0;for(;ke>=mt&&h<4;)ye(mt),ke-=mt,h++;return h===4&&(ke=0),h}function Fe(o,h,u,d,E,F,I=1.25){let M=null;for(let A=0;A<s;A++){const _=a[A*3]-o,S=a[A*3+1]-h,b=a[A*3+2]-u,x=_*d+S*E+b*F;if(x<=0)continue;const D=_-d*x,C=S-E*x,N=b-F*x,U=c[A]*I,B=D*D+C*C+N*N;if(B>U*U)continue;const W=x-Math.sqrt(U*U-B)/I;(!M||W<M.t)&&(M={t:W,snake:m[A],node:w[A],x:o+d*W,y:h+E*W,z:u+F*W})}return M}function xe(o,h,u,d,E){const F=t[o];F.held=h,F.pause=0,re.snake=o,re.node=h,re.x=u,re.y=d,re.z=E}function Ne(o,h,u){re.x=o,re.y=h,re.z=u}function Te(){if(re.snake<0)return;const o=t[re.snake];o.held=-1;const h=o.start*3,u=h+3;o.heading=Math.atan2(a[h+2]-a[u+2],a[h]-a[u]),o.pause=.6,o.liftTarget=.5,y(o),re.snake=-1,re.node=-1}function Re(o,h=0,u=0,d=0){le.active=o,le.x=h,le.y=u,le.z=d}function l(){return Array.from(a,o=>Math.round(o*1e3))}function z(o){if(!o||o.length!==a.length)return!1;for(let h=0;h<a.length;h++)a[h]=o[h]/1e3;f.set(a);for(const h of t){const u=h.start*3,d=u+3;h.heading=Math.atan2(a[u+2]-a[d+2],a[u]-a[d]),h.held=-1,h.pause=0,h.lift=0,h.climb=0,h.block=0,h.stuck=0,y(h)}return!0}function Y(o){const h=Math.round(o/mt);for(let u=0;u<h;u++)ye(mt)}function g(o){const h=t[o],u=h.start*3;return{x:a[u],y:a[u+1],z:a[u+2]}}function L(){let o=1/0,h=-1/0,u=0;for(let d=0;d<s;d++)o=Math.min(o,a[d*3+1]),h=Math.max(h,a[d*3+1]),u=Math.max(u,Math.hypot(a[d*3],a[d*3+2]));return{minY:o,maxY:h,maxR:u}}return{snakes:t,pos:a,rad:c,owner:m,index:w,total:s,pointer:le,grab:re,get time(){return ue},step:ye,update:_e,warmup:Y,save:l,restore:z,pick:Fe,startGrab:xe,moveGrab:Ne,endGrab:Te,setPointer:Re,headOf:g,bounds:L,radiusAt:v}}var Wt=`
uniform vec3 uKeyDir; uniform vec3 uKeyLight;
uniform vec3 uRimDir; uniform vec3 uRimLight;
uniform vec3 uSkyLight; uniform vec3 uGroundLight;
uniform mat4 uKeyVP; uniform sampler2DShadow tKeyShadow;
uniform vec3 uKeyShadow;         // one texel · how far to step off the surface · 1: on
uniform float uStudio;           // how bright the room is
uniform vec4 uFog;               // colour, density
const float PI = 3.14159265;

// ── the studio ───────────────────────────────────────────────────────────────────────────
// A soft box seen from the middle of the room: a blob of light. v0: its own size, v: how
// much the surface blurs what it mirrors (both as variances, radians²). Blur spreads the
// same light wider, it does not add any.
float lamp(vec3 d, vec3 c, float flux, float v0, float v) { float w = v0 + v; return flux / (6.2832 * w) * exp(-(1.0 - dot(d, c)) / w); }
float lobe(float a, float v0, float x, float v) { float w = v0 + v; return a * v0 / w * exp(-x / w); }
float band(float a, float c, float w0, float el, float v) { float w = w0 * w0 + v; return a * w0 / sqrt(w) * exp(-(el - c) * (el - c) / (2.0 * w)); }
vec3 studio(vec3 d, float v) {
  float e = d.y, el = asin(clamp(e, -1.0, 1.0));
  // the room: a pale floor, darker where the walls meet it, a lighter band up the walls, a bright ceiling
  float l = 0.4607 + lobe(0.1912, 0.2985, 1.0 + e, v) + lobe(1.5122, 0.0361, 1.0 - e, v) + lobe(0.3082, 0.3621, 1.0 - e, v)
          + band(0.2167, 0.608, 0.1405, el, v) - band(0.203, -0.1808, 0.1335, el, v);
  // the soft boxes: a large one in front, two small ones to the left, a wide one to the right, one behind, one overhead
  l += lamp(d, vec3(-0.0278, 0.3453, 0.9381), 3.549, 0.01166, v);
  l += lamp(d, vec3(-0.7690, 0.5165, 0.3767), 0.467, 0.00084, v);
  l += lamp(d, vec3(-0.6976, 0.6239, -0.3524), 0.253, 0.00022, v);
  l += lamp(d, vec3(0.8613, 0.4985, -0.0981), 1.082, 0.00884, v);
  l += lamp(d, vec3(0.1993, 0.5402, -0.8176), 0.332, 0.00194, v);
  l += lamp(d, vec3(0.0, 1.0, 0.0), 0.313, 0.00014, v);
  return vec3(l * uStudio);
}
// how far a surface of this roughness smears the room (variance): mirror-sharp up to matte
float blurOf(float r) { float s = r < 0.4 ? 1.3456 * r * r : r < 0.8 ? 0.215 + (r - 0.4) * 0.7775 : 0.526 + (r - 0.8) * 0.28; return s * s + 0.0016; }

// ── the key light's shadow: nine looks, each already smoothed by the GPU ───────────────────────
float keyShadow(vec3 P, vec3 N) {
  if (uKeyShadow.z < 0.5) return 1.0;
  vec4 c = uKeyVP * vec4(P + N * uKeyShadow.y, 1.0);
  vec3 s = c.xyz / c.w * 0.5 + 0.5;
  if (s.x <= 0.0 || s.x >= 1.0 || s.y <= 0.0 || s.y >= 1.0 || s.z >= 1.0) return 1.0;
  float t = uKeyShadow.x, sum = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) sum += texture(tKeyShadow, vec3(s.xy + vec2(float(i), float(j)) * t, s.z));
  return sum / 9.0;
}

// ── the surface ──────────────────────────────────────────────────────────────────────────
float pow2(float x) { return x * x; }
vec3 pow2(vec3 x) { return x * x; }
float ggxD(float a2, float NdH) { float d = NdH * NdH * (a2 - 1.0) + 1.0; return a2 / (PI * d * d); }
float ggxV(float a2, float NdL, float NdV) { return 0.5 / max(NdL * sqrt(a2 + (1.0 - a2) * NdV * NdV) + NdV * sqrt(a2 + (1.0 - a2) * NdL * NdL), 1e-6); }
vec3 fresnel(vec3 f0, float f90, float c) { float f = pow(clamp(1.0 - c, 0.0, 1.0), 5.0); return f0 * (1.0 - f) + f90 * f; }
// how much of a mirrored room a rough surface hands on, at this angle (Karis' fit): scale and bias on f0
vec2 handsOn(float NdV, float r) {
  vec4 k = r * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(k.x * k.x, exp2(-9.28 * NdV)) * k.x + k.y;
  return vec2(-1.04, 1.04) * a + k.zw;
}

// A thin transparent film on the surface: light mirrored at its top and at its bottom meets
// itself out of step, and which colours survive depends on the film's thickness (nm) and on
// the angle. Returns the reflectance, colour by colour.
vec3 filmSense(float opd, vec3 shift) {
  float phase = 2.0 * PI * opd * 1.0e-9;
  vec3 val = vec3(5.4856e-13, 4.4201e-13, 5.2481e-13), pos = vec3(1.6810e+06, 1.7953e+06, 2.2084e+06), var = vec3(4.3278e+09, 9.3046e+09, 6.6121e+09);
  vec3 xyz = val * sqrt(2.0 * PI * var) * cos(pos * phase + shift) * exp(-phase * phase * var);
  xyz.x += 9.7470e-14 * sqrt(2.0 * PI * 4.5282e+09) * cos(2.2399e+06 * phase + shift.x) * exp(-4.5282e+09 * phase * phase);
  xyz /= 1.0685e-7;
  return mat3(3.2404542, -0.9692660, 0.0556434, -1.5371385, 1.8760108, -0.2040259, -0.4985314, 0.0415560, 1.0572252) * xyz;
}
vec3 filmFresnel(float ior, float cos1, float thickness, vec3 f0) {
  float n = mix(1.0, ior, smoothstep(0.0, 0.03, thickness));
  float cos2sq = 1.0 - pow2(1.0 / n) * (1.0 - cos1 * cos1);
  if (cos2sq < 0.0) return vec3(1.0);
  float cos2 = sqrt(cos2sq);
  float r0 = pow2((n - 1.0) / (n + 1.0)), r12 = fresnel(vec3(r0), 1.0, cos1).x, t121 = 1.0 - r12;
  float phi21 = n < 1.0 ? 0.0 : PI;
  vec3 root = sqrt(clamp(f0, 0.0, 0.9999)), under = (1.0 + root) / (1.0 - root);          // what the surface below is made of
  vec3 r23 = fresnel(pow2((under - n) / (under + n)), 1.0, cos2);
  vec3 phi = vec3(phi21) + vec3(under.x < n ? PI : 0.0, under.y < n ? PI : 0.0, under.z < n ? PI : 0.0);
  float opd = 2.0 * n * thickness * cos2;
  vec3 r123 = clamp(r12 * r23, 1e-5, 0.9999), root123 = sqrt(r123);
  vec3 rs = t121 * t121 * r23 / (1.0 - r123);
  vec3 sum = r12 + rs, cm = rs - t121;
  for (int m = 1; m <= 2; m++) { cm *= root123; sum += cm * 2.0 * filmSense(float(m) * opd, float(m) * phi); }
  return max(sum, 0.0);
}

struct Surface {
  vec3 albedo;                   // matte colour (linear)
  float rough;
  vec3 f0; float f90;            // how much it mirrors head-on, and at a glancing angle
  float coat; float coatRough;   // clear coat: amount and its own roughness
  float film; float thickness;   // thin film: amount and thickness in nanometres
  float ao;                      // how open to light this spot is (the gaps between scales are not)
  vec3 N; vec3 Nc;               // which way the surface faces, and its coat (smoother)
  vec3 glow;
};

// P: where, V: towards the eye, lit: how much of the key light gets here (keyShadow)
vec3 shade(Surface s, vec3 V, float lit) {
  vec3 N = s.N, Nc = s.Nc;
  float NdV = clamp(dot(N, V), 0.0, 1.0), a = s.rough * s.rough, a2 = a * a, ac = s.coatRough * s.coatRough, ac2 = ac * ac;
  vec3 film = vec3(0.0), filmF0 = s.f0;
  bool filmed = s.film > 0.0 && s.thickness > 0.0;
  if (filmed) {
    film = filmFresnel(1.55, NdV, s.thickness, s.f0);
    float x5 = clamp(pow(1.0 - NdV, 5.0), 0.0, 0.9999);
    filmF0 = mix(s.f0, (film - x5) / (1.0 - x5), s.film);
  }
  vec3 matte = vec3(0.0), spec = vec3(0.0), coat = vec3(0.0);
  vec3 under = s.albedo * (1.0 - max(max(s.f0.r, s.f0.g), s.f0.b)) / PI;            // what is mirrored is not there to be scattered
  // the two lamps
  for (int i = 0; i < 2; i++) {
    vec3 L = i == 0 ? uKeyDir : uRimDir, light = i == 0 ? uKeyLight * lit : uRimLight;
    vec3 H = normalize(L + V);
    float NdL = clamp(dot(N, L), 0.0, 1.0), VdH = clamp(dot(V, H), 0.0, 1.0);
    if (NdL > 0.0) {
      vec3 F = fresnel(s.f0, s.f90, VdH);
      if (filmed) F = mix(F, film, s.film);
      spec += light * NdL * F * (ggxV(a2, NdL, NdV) * ggxD(a2, clamp(dot(N, H), 0.0, 1.0)));
      matte += light * NdL * under;
    }
    float NcL = clamp(dot(Nc, L), 0.0, 1.0);
    if (s.coat > 0.0 && NcL > 0.0) coat += light * NcL * fresnel(vec3(0.04), 1.0, VdH) * (ggxV(ac2, NcL, clamp(dot(Nc, V), 0.0, 1.0)) * ggxD(ac2, clamp(dot(Nc, H), 0.0, 1.0)));
  }
  vec3 matteDirect = matte * mix(1.0, s.ao, 0.55), specDirect = spec * mix(1.0, s.ao, 0.75), coatDirect = coat * mix(1.0, s.ao, 0.8);
  // sky and ground, and the room: what it lights, and what the surface mirrors of it
  vec3 around = s.albedo / PI * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y);
  vec3 soft = studio(N, 0.3399);                                                    // the room, smeared as a matte surface sees it
  vec3 mirrored = studio(normalize(mix(reflect(-V, N), N, a)), blurOf(s.rough));
  vec2 k = handsOn(NdV, s.rough);
  vec3 once = filmF0 * k.x + s.f90 * k.y;
  float lost = 1.0 - (k.x + k.y);
  vec3 mean = filmF0 + (1.0 - filmF0) * 0.047619, again = once * mean / (1.0 - lost * mean) * lost;      // light that bounces between the bumps comes out too
  vec3 total = once + again;
  around += s.albedo * (1.0 - max(max(total.r, total.g), total.b)) * soft;
  vec3 c = matteDirect + specDirect + (around + mirrored * once + again * soft) * s.ao + s.glow;
  if (s.coat > 0.0) {
    float NcV = clamp(dot(Nc, V), 0.0, 1.0);
    vec2 kc = handsOn(NcV, s.coatRough);
    vec3 coatRoom = studio(normalize(mix(reflect(-V, Nc), Nc, ac)), blurOf(s.coatRough)) * (0.04 * kc.x + kc.y) * s.ao;
    c = c * (1.0 - s.coat * fresnel(vec3(0.04), 1.0, NcV)) + (coatDirect + coatRoom) * s.coat;
  }
  return c;
}
// A plain surface: colour, roughness, nothing on top.
Surface plain(vec3 albedo, float rough, vec3 N) { return Surface(albedo, clamp(rough, 0.0525, 1.0), vec3(0.04), 1.0, 0.0, 0.0525, 0.0, 0.0, 1.0, N, N, vec3(0.0)); }
// The air between the lens and the thing: clear close by, the dark closing in behind.
vec3 intoFog(vec3 c, float depth) { float d = uFog.a * depth; return mix(uFog.rgb, c, exp(-d * d)); }
`;function da({shadowSize:e=2048}={}){const n=[-2.4,4.2,1.8],r=[2.2,2,-3.2],i=c=>{const p=Math.hypot(c[0],c[1],c[2]);return[c[0]/p,c[1]/p,c[2]/p]},t=(c,p)=>We(c).map(m=>m*p),s=We("#0a0908"),a=new Ft;return a.ortho(-2.4,2.4,-2.4,2.4,.5,10),a.place(n,[0,0,0]),{uniforms:{uKeyDir:{value:i(n)},uKeyLight:{value:t("#ffe2c0",3.2)},uRimDir:{value:i(r)},uRimLight:{value:t("#bcd2ff",2.8)},uSkyLight:{value:t("#9fb0c8",.42)},uGroundLight:{value:t("#3a2616",.42)},uKeyVP:{value:we.copy(we.create(),a.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:a,shadowSize:e,background:s}}var ha={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},ma={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},pa={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},pn={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},An={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},Aa={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},va={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},ga={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},qt=(e,n,r)=>{const i=Math.min(1,Math.max(0,(r-e)/(n-e)));return i*i*(3-2*i)};function Kt(e,n){const r=e.radius,i=e.length,t=e.headLen*r,s=ha[e.id]??1,a=ma[e.id]??.74,f=pa[e.id]??.42;let c,p,m;const w=n/t;if(w<=1)c=r*(f+(s-f)*Math.pow(qt(0,.82,w),.75)),p=r*(.36+(a-.36)*qt(0,.62,w)),m=.62;else if(w<=1.7){const T=qt(1,1.7,w);c=r*(s+(.86-s)*T),p=r*(a+(.826-a)*T),m=.62+(.86-.62)*T}else{const T=n/i,R=1.7*t/i,O=Math.sin(Math.PI*Math.min(1,Math.max(0,(T-R)/(.8-R))));c=r*(.86+.14*O),p=c*.96,m=.86}const P=n/i;if(P>.76){const T=Math.pow(Math.max(0,(1-P)/.24),.72);c*=Math.max(T,0),p*=Math.max(T,0)}const v=Math.sqrt(Math.min(1,n/(.32*r))),y=Math.sqrt(Math.min(1,(i-n)/(.08*r)));return[c*v*y,p*v*y,m]}var vn=`
uniform sampler2D uCurve;
uniform float uBreath;
in float aRow;
in float aAng;
in vec4 aProf;   // half-width, half-height, -dr/ds, scale-row coordinate
in vec2 aTS;      // t (0..1 along body), s (arc length from the nose)
in float aBelly; // underside height ÷ upper height
uniform float uK;        // scales around the body
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vAlong; out vec3 vAround; out float vDepth;
out vec2 vScale;
out float vAngle;
out vec2 vTS;
out vec2 vWH;

void snakeVertex(out vec3 pos, out vec3 nrm, out vec3 along, out vec3 around) {
  ivec2 c = ivec2(int(aRow), 0);
  vec3 P  = texelFetch(uCurve, c, 0).xyz;
  vec3 SD = texelFetch(uCurve, c + ivec2(0, 1), 0).xyz;
  vec3 DR = texelFetch(uCurve, c + ivec2(0, 2), 0).xyz;
  vec3 TT = texelFetch(uCurve, c + ivec2(0, 3), 0).xyz;
  float th = aAng * 6.28318530718;
  float cw = cos(th), sw = sin(th);
  float br = mix(1.0, uBreath, smoothstep(0.08, 0.2, aTS.x) * smoothstep(0.75, 0.55, aTS.x));
  float w = aProf.x * br;
  float h = aProf.y * br;
  float hb = sw < 0.0 ? h * aBelly : h;          // thin lower jaw, slightly flattened belly
  vec3 off = SD * (cw * w) + DR * (sw * hb);
  // inside a tight bend the ring may not reach past the bend's centre, or the skin folds
  // over itself (the "paper ribbon" look): squeeze the inner side instead
  vec3 K = texelFetch(uCurve, c + ivec2(0, 4), 0).xyz;
  float kl = length(K);
  if (kl > 1e-4) {
    float into = dot(off, K);                       // = offset towards the centre × curvature
    if (into > 0.62) off -= (K / kl) * ((into - 0.62) * 0.85 / kl);
  }
  pos = P + off;
  nrm = normalize(SD * (cw / max(w, 1e-5)) + DR * (sw / max(hb, 1e-5)) + TT * (aProf.z * 1.0));
  along = TT;
  around = normalize(-SD * sw * w + DR * cw * hb + 1e-6);
}
void main() {
  vec3 p, n, along, around;
  snakeVertex(p, n, along, around);
  vec4 e = viewMatrix * vec4(p, 1.0);
  vW = p; vN = n; vAlong = along; vAround = around; vDepth = -e.z;
  vScale = vec2(aAng * uK, aProf.w); vAngle = aAng; vTS = aTS; vWH = aProf.xy;
  gl_Position = projectionMatrix * e;
}
`,ba=`
uniform float uPattern;
uniform float uK;
uniform float uRowsTotal;
uniform float uHeadRows;
uniform float uKeel;
uniform float uHeadS;
uniform float uHeadK;     // head scales around the head (even)
uniform float uHeadLen;   // head scale length ÷ body scale length
uniform vec3 uBelly;
uniform float uDetail;
uniform float uEyeS;      // arc length of the eyes from the snout
uniform float uEyeTh;     // angle of the right eye above the side line (left = π − it)
uniform float uEyeR;      // eye radius (world)
uniform vec3 uIris;
uniform float uSlit;
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth;
in vec2 vWH;
in vec2 vScale;
in float vAngle;
in vec2 vTS;

// per-scale results shared by the later chunks
vec3 sCol; float sAO; float sRough; vec2 sGrad; float sHash; float sEdge; float sEye; float sEyeCatch;

float h12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 h22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }

// cellular noise: F1 and F2
vec2 cells(vec2 p) {
  vec2 n = floor(p), f = fract(p);
  float f1 = 8.0, f2 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = h22(n + g);
    float d = length(g + o - f);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return vec2(f1, f2);
}

vec3 srgb(vec3 c) { return pow(c, vec3(2.2)); }

// Species pattern, evaluated once per scale at its centre.
// row: scale row (nose → tail), m: 0 on the spine … 1 on the belly, t: 0..1 along the body,
// head: 1 on the head shields, hs: per-scale random, side: ±1
vec3 pattern(float row, float m, float t, float head, float hs, float side) {
  vec3 c;
  int P = int(uPattern + 0.5);
  if (P == 0) {               // albino Burmese python: golden blotches in a white network
    vec2 f = cells(vec2(row / 7.5, m * 3.4 + 7.0));
    float net = 1.0 - smoothstep(0.06, 0.2, f.y - f.x);
    vec3 gold = mix(srgb(vec3(1.0, 0.80, 0.27)), srgb(vec3(1.0, 0.60, 0.10)), smoothstep(0.55, 0.05, f.x));
    c = mix(gold, srgb(vec3(1.0, 0.96, 0.86)), net);
    c = mix(c, srgb(vec3(1.0, 0.93, 0.70)), smoothstep(0.62, 0.9, m) * 0.7);
    if (head > 0.5) c = mix(srgb(vec3(1.0, 0.83, 0.36)), srgb(vec3(1.0, 0.95, 0.82)), step(0.88, hs) + smoothstep(0.55, 0.75, m));
    c *= 0.92 + 0.12 * hs;
  } else if (P == 1) {        // Honduran milk snake: red – black – yellow – black
    float u = mod(row + (hs - 0.5) * 0.9 + m * 1.2, 30.0);
    vec3 red = srgb(vec3(0.86, 0.13, 0.09)), blk = srgb(vec3(0.07, 0.05, 0.05)), yel = srgb(vec3(0.98, 0.70, 0.18));
    c = u < 15.0 ? red : u < 18.0 ? blk : u < 23.0 ? yel : u < 26.0 ? blk : red;
    if (u < 15.0 || u >= 26.0) c = mix(c, blk, step(0.86, hs) * 0.85);       // black-tipped scales
    if (head > 0.5) c = row > uHeadRows * 0.55 ? yel : blk;
    c = mix(c, c * 0.8 + 0.08, smoothstep(0.75, 0.95, m));
    c *= 0.9 + 0.15 * hs;
  } else if (P == 2) {        // green tree python
    vec3 g = mix(srgb(vec3(0.10, 0.62, 0.30)), srgb(vec3(0.12, 0.55, 0.42)), smoothstep(0.4, 0.0, m) * 0.4);
    g = mix(g, srgb(vec3(0.62, 0.80, 0.18)), smoothstep(0.55, 0.85, m));
    c = g * (0.85 + 0.25 * hs);
    float spine = step(m, 0.06) * step(0.42, fract(row * 0.137 + hs * 0.3));
    c = mix(c, srgb(vec3(0.95, 0.96, 0.82)), max(spine, step(0.972, hs) * step(m, 0.6)));
    if (head > 0.5) c = mix(g, srgb(vec3(0.75, 0.85, 0.30)), smoothstep(0.5, 0.8, m)) * (0.9 + 0.2 * hs);
  } else if (P == 3) {        // Brazilian rainbow boa: rings along the back, spots on the flanks
    vec3 base = mix(srgb(vec3(0.74, 0.34, 0.14)), srgb(vec3(0.86, 0.50, 0.24)), smoothstep(0.2, 0.7, m));
    float k = floor(row / 9.0 + 0.5);
    float d = length(vec2((row - k * 9.0) / 3.2, m * 8.0));
    float ring = smoothstep(1.15, 0.95, d) * smoothstep(0.55, 0.75, d);
    c = mix(base, srgb(vec3(0.20, 0.09, 0.05)), ring);
    c = mix(c, srgb(vec3(0.85, 0.48, 0.22)), smoothstep(0.6, 0.3, d));
    float k2 = floor(row / 9.0) + 0.5;
    float d2 = length(vec2((row - k2 * 9.0) / 2.4, (m - 0.52) * 9.0));
    c = mix(c, srgb(vec3(0.16, 0.07, 0.04)), smoothstep(1.0, 0.8, d2));
    c = mix(c, srgb(vec3(0.95, 0.72, 0.46)), smoothstep(1.35, 1.1, length(vec2((row - k2 * 9.0) / 2.4, (m - 0.42) * 9.0))) * (1.0 - smoothstep(1.0, 0.8, d2)));
    if (head > 0.5) c = mix(base, srgb(vec3(0.22, 0.1, 0.05)), step(abs(abs(side * m * 6.0) - 0.5), 0.18) * step(m, 0.5));
    c *= 0.9 + 0.16 * hs;
  } else if (P == 4) {        // sunbeam snake: glossy near-black, white belly
    c = srgb(vec3(0.09, 0.07, 0.062)) * (0.85 + 0.3 * hs);
    c = mix(c, srgb(vec3(0.66, 0.64, 0.60)), smoothstep(0.78, 0.84, m));
    if (head > 0.5) c = mix(c, srgb(vec3(0.62, 0.6, 0.56)), smoothstep(0.62, 0.72, m));
  } else if (P == 5) {        // Gaboon viper: tan rectangles, brown hourglasses, purple triangles
    float u = mod(row + 3.0, 13.0) - 6.5;
    vec3 tan = srgb(vec3(0.86, 0.76, 0.58)), brn = srgb(vec3(0.27, 0.16, 0.11)), pur = srgb(vec3(0.36, 0.28, 0.33)), crm = srgb(vec3(0.80, 0.70, 0.52));
    c = brn;
    if (m < 0.2 && abs(u) < 3.6) c = mix(tan, srgb(vec3(0.95, 0.88, 0.72)), step(abs(u), 1.2) * step(m, 0.08));
    float tri = abs(u) / 6.5 + (0.62 - m) / 0.36;
    if (m > 0.22 && m < 0.66 && tri < 1.0) c = pur;
    float dia = abs(mod(row + 9.5, 13.0) - 6.5) / 4.2 + abs(m - 0.42) / 0.16;
    if (dia < 1.0) c = mix(crm, brn, step(0.72, dia));
    if (m > 0.68) c = mix(crm, brn, step(0.8, hs) * 0.6);
    if (head > 0.5) {
      c = srgb(vec3(0.80, 0.70, 0.53));
      if (m < 0.035) c = brn;                                                   // median line
      float tri = (row / max(uHeadRows, 1.0) - 0.42) * 1.6;                     // widens towards the back
      if (tri > 0.0 && abs(m - 0.47) < 0.05 + 0.2 * tri) c = mix(brn, pur, 0.3);
    }
    c *= 0.88 + 0.2 * hs;
  } else if (P == 6) {        // blue Malayan coral snake
    vec3 red = srgb(vec3(0.92, 0.20, 0.12)), blk = srgb(vec3(0.03, 0.035, 0.07)), blu = srgb(vec3(0.10, 0.42, 1.0));
    c = blk;
    if (abs(m - 0.46) < 0.075) c = blu;
    if (abs(m - 0.46) < 0.022) c = mix(blu, vec3(0.75, 0.88, 1.0), 0.3);
    if (m > 0.74) c = red;
    if (head > 0.5 || t < 0.06 || t > 0.86) c = red;
    c *= 0.9 + 0.14 * hs;
  } else {                    // Mandarin rat snake: yellow-hearted black diamonds on grey
    float u = mod(row, 12.0) - 6.0;
    float dd = abs(u) / 4.2 + m / 0.5;
    vec3 gry = srgb(vec3(0.58, 0.55, 0.50)), blk = srgb(vec3(0.05, 0.05, 0.05)), yel = srgb(vec3(0.95, 0.80, 0.24));
    c = gry;
    if (dd < 1.15) c = yel;
    if (dd < 1.0) c = blk;
    if (dd < 0.5) c = yel;
    float l = abs(mod(row + 6.0, 12.0) - 6.0) / 2.2 + abs(m - 0.62) / 0.12;
    if (l < 1.0) c = blk;
    if (m > 0.72) c = mix(srgb(vec3(0.93, 0.88, 0.70)), blk, step(0.78, hs));
    if (head > 0.5) c = mod(floor(row / max(1.0, uHeadRows * 0.28)), 2.0) < 0.5 ? blk : yel;
    c *= 0.9 + 0.15 * hs;
  }
  return c;
}

// Imbricate lattice: candidate scales around p; the most anterior one that covers p wins
void lattice(vec2 p, vec2 rad, out vec2 cid, out vec2 q, out float e, out float found) {
  float i0 = floor(p.x);
  found = 0.0; e = 9.0; cid = vec2(0.0); q = vec2(0.0);
  float bestY = 1e9, nearE = 9.0; vec2 nearC = vec2(0.0), nearQ = vec2(0.0);
  for (int di = -1; di <= 1; di++) {
    float ci = i0 + float(di);
    float off = 0.5 * mod(ci, 2.0);
    float j0 = floor(p.y - off);
    for (int dj = -1; dj <= 1; dj++) {
      float cj = j0 + float(dj);
      vec2 c = vec2(ci + 0.5, cj + 0.5 + off);
      vec2 d = (p - c) / rad;
      float ee = length(d);
      if (ee < 1.0 && c.y < bestY) { bestY = c.y; cid = vec2(ci, cj + off); q = d; e = ee; found = 1.0; }
      if (ee < nearE) { nearE = ee; nearC = vec2(ci, cj + off); nearQ = d; }
    }
  }
  if (found < 0.5) { cid = nearC; q = nearQ; e = nearE; }
}

void snakeEye();
void snakeSkin() {
  float m = abs(fract(vAngle - 0.25 + 0.5) - 0.5) * 2.0;     // 0 spine … 1 belly
  float sideSign = cos(vAngle * 6.28318530718) >= 0.0 ? 1.0 : -1.0;
  bool onHead = vTS.y < uHeadS * 0.9;
  sEye = 0.0; sEyeCatch = 0.0;
  vec2 fw = fwidth(vScale);
  float detail = clamp(1.6 - max(fw.x, fw.y) * 1.4, 0.0, 1.0) * uDetail;   // fade micro-relief when scales get tiny on screen

  vec2 cid, q; float e, found;
  float head = 0.0;
  float rowC;
  if (m > 0.84 && !onHead) {
    // ventral scutes: one wide plate per row
    float r = vScale.y * 0.78;
    float j = floor(r);
    float fy = fract(r) * 2.0 - 1.0;
    float fx = (m - 0.84) / 0.16;
    q = vec2(fx * 0.3, fy);
    e = max(abs(fy), fx * fx * 0.6);
    found = 1.0;
    cid = vec2(-1.0, j);
    rowC = (j + 0.5) / 0.78;
    sHash = h12(vec2(j, 3.1));
    sCol = uBelly * (0.92 + 0.1 * sHash);
    float hgt = 0.35 + 0.65 * (fy * 0.5 + 0.5);
    sGrad = vec2(0.0, 0.25 * (fy * 0.5 + 0.5)) * detail;
    sEdge = smoothstep(0.82, 1.0, abs(fy));
    sAO = mix(1.0, mix(0.72, 1.0, smoothstep(-1.0, -0.6, fy)), detail);
    sRough = 0.0;
    return;
  }
  if (onHead) {
    head = 1.0;
    vec2 ph = vec2(vAngle * uHeadK, vScale.y / uHeadLen);
    lattice(ph, vec2(0.7, 0.78), cid, q, e, found);
    rowC = (cid.y + 0.5) * uHeadLen;
    sHash = h12(vec2(mod(cid.x, uHeadK), cid.y) + 17.0);
  } else {
    lattice(vScale, vec2(0.66, 0.8), cid, q, e, found);
    rowC = cid.y + 0.5;
    sHash = h12(vec2(mod(cid.x, uK), cid.y));
  }
  float mc = abs(fract((cid.x + 0.5) / (head > 0.5 ? uHeadK : uK) - 0.25 + 0.5) - 0.5) * 2.0;
  sCol = pattern(rowC, mc, rowC / uRowsTotal, head, sHash, sideSign);
  if (head > 0.5) sCol = mix(sCol, uBelly * (0.9 + 0.12 * sHash), smoothstep(0.7, 0.78, mc));   // chin and throat

  // relief: a dome that rises towards the free tip, plus an optional keel
  float ins = found;
  // height = (1 - e²) · (0.4 + 0.6·tip): zero slope-blowup at the rim, highest near the free tip
  float tip = 0.5 + 0.5 * clamp(q.y, -1.0, 1.0);
  float body = max(1.0 - e * e, 0.0);
  vec2 g = -2.0 * q * (0.4 + 0.6 * tip) + vec2(0.0, 0.3) * body;
  g *= 0.24;
  float keel = uKeel * (1.0 - head) * exp(-q.x * q.x / 0.018) * smoothstep(-0.9, 0.2, q.y);
  g.x += -uKeel * (1.0 - head) * exp(-q.x * q.x / 0.018) * (2.0 * q.x / 0.018) * 0.05 * smoothstep(-0.9, 0.2, q.y);
  sGrad = g * ins * detail;
  sEdge = smoothstep(0.78, 1.0, e) * ins + (1.0 - ins);
  // shadow under the tip of the scale in front, darker skin in the gaps
  float under = mix(0.5, 1.0, smoothstep(-0.95, -0.25, q.y));
  float rim = mix(1.0, 0.72, smoothstep(0.82, 1.0, e));
  sAO = ins > 0.5 ? under * rim : 0.42;
  sAO = mix(1.0, sAO, detail * 0.9 + 0.1);
  sCol = mix(sCol, sCol * 0.55 + 0.01, (1.0 - ins) * 0.85);
  sRough = (1.0 - ins) * 0.35 + sEdge * 0.12 + keel * 0.08;

  // head details: lips, mouth line, heat pits
  if (vTS.y < uHeadS) {
    float y = sin(vAngle * 6.28318530718);
    float along = vTS.y / uHeadS;
    float lip = smoothstep(-0.1, -0.35, y) * step(along, 0.95);
    sCol = mix(sCol, sCol * 0.85 + vec3(0.06, 0.05, 0.04), lip * 0.25);
    sAO = mix(sAO, 1.0, lip * 0.5);                 // labial scales: no deep gaps (they read as teeth)
    float mouth = smoothstep(0.05, 0.0, abs(y + 0.28 + along * 0.06)) * smoothstep(0.92, 0.75, along);
    sCol *= 1.0 - mouth * 0.85; sAO *= 1.0 - mouth * 0.6;
    if (uPattern < 0.5 || abs(uPattern - 2.0) < 0.5 || abs(uPattern - 3.0) < 0.5) {
      float pit = step(fract(along * 9.0 + 0.3), 0.22) * smoothstep(0.035, 0.0, abs(y + 0.46)) * step(along, 0.7);
      sCol *= 1.0 - pit * 0.5; sAO *= 1.0 - pit * 0.3;
    }
    float nostril = smoothstep(0.035, 0.0, length(vec2(along - 0.09, (abs(y - 0.25)) * 0.35)));
    sCol *= 1.0 - nostril * 0.9;
    snakeEye();
  }
}

// The eyes are part of the skin, not objects on it: a glossy, slightly domed spectacle
// over the iris, set in a ring of small scales and shaded from above by the brow scale.
void snakeEye() {
  float th = vAngle * 6.28318530718;
  float dR = th - uEyeTh;
  dR -= 6.28318530718 * floor((dR + 3.14159265) / 6.28318530718);
  float dL = th - (3.14159265 - uEyeTh);
  dL -= 6.28318530718 * floor((dL + 3.14159265) / 6.28318530718);
  bool right = abs(dR) < abs(dL);
  float dth = right ? dR : dL;
  float rl = length(vec2(vWH.x * sin(th), vWH.y * cos(th)));        // arc length per radian here
  vec2 q = vec2(vTS.y - uEyeS, dth * rl) / uEyeR;                   // x: along the body, y: around
  float up = right ? q.y : -q.y;                                    // towards the spine
  float d = length(q * vec2(0.94, 1.0));
  if (d > 1.45) return;
  // circumorbital scales: a darker ring with a crease right at the eye
  float ring = smoothstep(1.22, 1.03, d);
  sCol = mix(sCol, sCol * 0.82, ring * 0.3);
  sAO = mix(sAO, sAO * 0.8, smoothstep(1.12, 1.0, d) * step(1.0, d));
  if (d >= 1.0) return;
  sEye = smoothstep(1.0, 0.9, d);
  float a = atan(q.y, q.x);
  float fib = 0.6 + 0.4 * h12(vec2(floor(a * 22.0), 7.0)) + 0.2 * sin(a * 61.0 + d * 9.0);
  vec3 iris = uIris * 1.7 * fib * mix(1.3, 0.75, d);
  iris = mix(iris, uIris * 0.3, smoothstep(0.84, 0.99, d));                     // limbal ring
  float pupil = uSlit > 0.5
    ? step(abs(q.x) * 6.5 + q.y * q.y * 0.55, 0.62) * step(abs(q.y), 0.86)
    : step(d, 0.42);
  vec3 c = mix(iris, vec3(0.004), pupil);
  c *= mix(1.0, 0.72, smoothstep(0.35, 0.98, up));                            // brow shadow
  // a catchlight: the wet spectacle always mirrors a bit of sky, up and to the front
  sEyeCatch = smoothstep(0.17, 0.06, length(q - vec2(-0.28, 0.0) - vec2(0.0, 0.34) * (right ? 1.0 : -1.0))) * sEye;
  sCol = mix(sCol, c, sEye);
  // dome of the spectacle
  vec2 g = -q / sqrt(max(1.0 - d * d, 0.08)) * 0.32;
  sGrad = mix(sGrad, vec2(g.y, g.x), sEye);
  sAO = mix(sAO, 1.0, sEye);
}
`,ya=ba+`
uniform vec3 cameraPosition;
uniform vec4 uCoat;       // roughness, clear coat, its roughness, thin film
out vec4 o;
${Wt}
void main() {
  snakeSkin();
  vec3 Ng = normalize(vN);
  vec3 N = normalize(Ng - (sGrad.x * normalize(vAround) + sGrad.y * normalize(vAlong)));
  // a surface that curves fast across one pixel cannot be mirror-smooth there: it would glitter
  vec3 turn = max(abs(dFdx(Ng)), abs(dFdy(Ng)));
  float curved = max(max(turn.x, turn.y), turn.z);
  Surface s;
  s.albedo = sCol;
  s.rough = min(max(mix(clamp(uCoat.x + sRough + (sHash - 0.5) * 0.06, 0.04, 1.0), 0.045, sEye), 0.0525) + curved, 1.0);
  s.f0 = vec3(0.028); s.f90 = 0.7;
  s.coat = uCoat.y; s.coatRough = min(max(uCoat.z, 0.0525) + curved, 1.0);
  // film thickness drifts slowly along the body (broad rainbow bands that slide as the snake
  // moves), with only a little per-scale jitter
  s.film = uCoat.w * mix(0.7, 1.0, 1.0 - sEdge) * (1.0 - sEye);
  s.thickness = mix(180.0, 560.0, 0.5 + 0.38 * sin(vTS.y * 2.3 + vAngle * 3.1) + (sHash - 0.5) * 0.12);
  s.ao = sAO;
  s.N = N; s.Nc = normalize(mix(Ng, N, 0.8));
  s.glow = vec3(0.9, 0.95, 1.0) * sEyeCatch * 0.9;
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), keyShadow(vW, Ng)), vDepth), 1.0);
}
`,wa=`
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth; in vec2 vWH; in vec2 vScale; in float vAngle; in vec2 vTS;
out vec4 o;
void main() { o = vec4(0.0); }
`,gn=e=>We(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));function xa(e,n,r){const i=An[e.id]??30,t={...r.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(pn[e.id]??2.6)/2))},uHeadLen:{value:(pn[e.id]??2.6)*.85},uBelly:{value:gn(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(va[e.id]??.36)},uEyeTh:{value:Math.asin(ga[e.id]??.45)},uEyeR:{value:(Aa[e.id]??.2)*e.radius},uIris:{value:gn(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=it({vertex:vn,fragment:ya,uniforms:t}),a=it({vertex:vn,fragment:wa,uniforms:t,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:a,uniforms:t}}function Ma(e,n){const r=e.length,i=e.headLen*e.radius,t=Math.min(r*.3,i*2.2),s=Math.max(26,Math.round(n*.16)),a=[];for(let c=0;c<s;c++){const p=c/s;a.push((p*p*.35+p*.65)*t/r)}const f=n;for(let c=0;c<=f;c++)a.push((t+(r-t)*(c/f))/r);return a}function Ea(e,n,r,{quality:i,light:t,limit:s=!0}){const a=r.snakes[n],f=i==="high",c=f?26:18,p=Math.round((a.n-1)*(f?3:2)),m=Ma(e,p),w=m.length,P=An[e.id]??30,v=new Float32Array(w*4),y=new Float32Array(w);let T=0;for(let b=0;b<w;b++){const x=m[b]*e.length,[D,C,N]=Kt(e,x);y[b]=N;const U=.004,[B]=Kt(e,Math.min(e.length,x+U));if(b>0){const W=m[b-1]*e.length,oe=Math.max(.55*e.radius,(D+C)*.5);T+=(x-W)/(2*Math.PI*oe/P*.84)}v[b*4]=D,v[b*4+1]=C,v[b*4+2]=-(B-D)/U,v[b*4+3]=T}const R=m.findIndex(b=>b*e.length>e.headLen*e.radius),O=w*(c+1),G=new Float32Array(O),V=new Float32Array(O),ie=new Float32Array(O*4),ee=new Float32Array(O*2),X=new Float32Array(O);for(let b=0;b<w;b++)for(let x=0;x<=c;x++){const D=b*(c+1)+x;G[D]=b,V[D]=x/c,ie.set(v.subarray(b*4,b*4+4),D*4),ee[D*2]=m[b],ee[D*2+1]=m[b]*e.length,X[D]=y[b]}const te=[];for(let b=0;b<w-1;b++)for(let x=0;x<c;x++){const D=b*(c+1)+x,C=D+c+1;te.push(D,C,D+1,C,C+1,D+1)}const ce=new ut({attributes:{aRow:{data:G,size:1},aAng:{data:V,size:1},aProf:{data:ie,size:4},aTS:{data:ee,size:2},aBelly:{data:X,size:1}},index:O>65535?new Uint32Array(te):new Uint16Array(te)}),se=new Float32Array(w*5*4),he=new xt({width:w,height:5,data:se,format:"rgba32f",filter:"nearest"}),{mat:ge,depth:Z,uniforms:ne}=xa(e,n,t);ne.uCurve.value=he,ne.uRowsTotal.value=T,ne.uHeadRows.value=v[Math.max(0,R)*4+3];const ae=new je(ce,ge);ae.name="snake-"+e.id;const me=new je(ce,Z),J=new je(Ra(),ka(t,e.tongue));J.visible=!1,J.quaternion=Ke.create();const de=new je;de.add(ae,J);const pe=new Float32Array(w*3),le=new Float32Array(w*3),re=new Float32Array(w*3),ue=new Float32Array(w*3);let Me=0;const Ee=new Float32Array(w*3),ye=new Float32Array(w*3);let ke=!1;const _e=[0,0,0],Fe=[0,0,0],xe=new Float32Array(a.n*3),Ne=new Float32Array(a.n*3),Te=Math.round(Math.min(10,Math.max(2,(e.radius/a.spacing)**2*1.2)));function Re(){const b=a.n,x=r.pos;for(let D=0;D<b;D++)for(let C=0;C<3;C++)xe[D*3+C]=x[(a.start+D)*3+C];for(let D=0;D<Te;D++){for(let C=0;C<b;C++)for(let N=0;N<3;N++){const U=xe[Math.max(0,C-1)*3+N],B=xe[C*3+N],W=xe[Math.min(b-1,C+1)*3+N];Ne[C*3+N]=C<=a.nHead||C===b-1?B:(U+2*B+W)*.25}xe.set(Ne)}}const l=new Float32Array(a.n*3),z=new Float32Array(a.n),Y=new Float32Array(a.n);let g=!1;for(let b=0;b<a.n;b++){let x=e.radius*.6;for(let C=-1;C<=1;C++)x=Math.max(x,Kt(e,Math.min(e.length,Math.max(0,(b+C)*a.spacing)))[0]);const D=Math.min(.9,a.spacing/(1.9*x));z[b]=a.spacing*Math.sin(D/2),Y[b]=a.spacing/D}const L=[2,3,5,8],o=L.map(b=>{const x=new Float32Array(a.n);for(let D=0;D<a.n;D++){const C=Math.max(Y[D],Y[Math.min(a.n-1,D+b)]);x[D]=2*C*Math.sin(Math.min(Math.PI/2,b*a.spacing/(2*C)))*.985}return x});function h(b,x,D,C){const N=(C??Math.min(b-1,x+Math.max(2,Math.round(x*.6))))*3;let U=l[0]-l[N],B=l[1]-l[N+1],W=l[2]-l[N+2];const oe=Math.hypot(U,B,W)||1;U/=oe,B/=oe,W/=oe;for(let j=1;j<=x;j++)l[j*3]=l[0]-U*j*D,l[j*3+1]=l[1]-B*j*D,l[j*3+2]=l[2]-W*j*D}function u(b){const x=a.n,D=Math.min(x-3,a.nHead),C=a.spacing;for(let N=0;N<b;N++){h(x,D,C);for(let U=L.length-1;U>=0;U--){const B=L[U],W=o[U];for(let oe=Math.max(0,D-B+1);oe<x-B;oe++){const j=oe*3,k=j+B*3;let K=l[k]-l[j],Q=l[k+1]-l[j+1],H=l[k+2]-l[j+2],$=Math.hypot(K,Q,H);if($>=W[oe])continue;$<1e-7&&(K=l[j]-l[Math.max(0,j-3)],Q=l[j+1]-l[Math.max(1,j-2)],H=l[j+2]-l[Math.max(2,j-1)],$=Math.hypot(K,Q,H)||1);const fe=(W[oe]-$)/$,Ae=oe<=D?0:.5,be=1-Ae;l[j]-=K*fe*Ae,l[j+1]-=Q*fe*Ae,l[j+2]-=H*fe*Ae,l[k]+=K*fe*be,l[k+1]+=Q*fe*be,l[k+2]+=H*fe*be}}for(let U=D;U<x-1;U++){const B=N&1?x-1-U+D:U;if(B<D||B>x-2)continue;const W=(B-1)*3,oe=B*3,j=(B+1)*3,k=l[oe]-(l[W]+l[j])*.5,K=l[oe+1]-(l[W+1]+l[j+1])*.5,Q=l[oe+2]-(l[W+2]+l[j+2])*.5,H=Math.hypot(k,K,Q);if(H<=z[B]||H<1e-9)continue;const $=(H-z[B])/H;let fe=.25,Ae=.5,be=.25;B===D?(fe=0,Ae=0,be=1.6):B===D+1&&(fe=0,Ae=.6,be=.4),l[oe]-=k*$*Ae,l[oe+1]-=K*$*Ae,l[oe+2]-=Q*$*Ae,l[W]+=k*$*fe,l[W+1]+=K*$*fe,l[W+2]+=Q*$*fe,l[j]+=k*$*be,l[j+1]+=K*$*be,l[j+2]+=Q*$*be}for(let U=D;U<x-1;U++){const B=U*3,W=B+3,oe=l[W]-l[B],j=l[W+1]-l[B+1],k=l[W+2]-l[B+2],K=Math.hypot(oe,j,k)||1e-9,Q=(K-C)/K,H=U===D?0:.5,$=1-H;l[B]+=oe*Q*H,l[B+1]+=j*Q*H,l[B+2]+=k*Q*H,l[W]-=oe*Q*$,l[W+1]-=j*Q*$,l[W+2]-=k*Q*$}}}const d=new Float32Array(a.n*3);function E(b){const x=a.n;if(!g){l.set(xe),u(120),d.set(l),g=!0;return}l[0]=xe[0],l[1]=xe[1],l[2]=xe[2];for(let C=3;C<x*3;C++)l[C]+=(xe[C]-l[C])*.4;u(8);const D=(a.held>=0?4:1.3)*b;for(let C=0;C<x*3;C+=3){const N=l[C]-d[C],U=l[C+1]-d[C+1],B=l[C+2]-d[C+2],W=Math.hypot(N,U,B);if(W>D){const oe=D/W;l[C]=d[C]+N*oe,l[C+1]=d[C+1]+U*oe,l[C+2]=d[C+2]+B*oe}}{const C=Math.min(x-3,a.nHead);h(x,C,a.spacing,C)}d.set(l)}function F(b,x,D){const C=a.n,N=l,U=0,B=Math.min(C-2,Math.max(0,Math.floor(b))),W=Math.min(1,Math.max(0,b-B)),oe=Math.max(0,B-1),j=Math.min(C-1,B+1),k=Math.min(C-1,B+2),K=W*W,Q=K*W;for(let H=0;H<3;H++){const $=N[(U+oe)*3+H],fe=N[(U+B)*3+H],Ae=N[(U+j)*3+H],be=N[(U+k)*3+H];x[D+H]=.5*(2*fe+(-$+Ae)*W+(2*$-5*fe+4*Ae-be)*K+(-$+3*fe-3*Ae+be)*Q)}}function I(b){const x=a.n;Re();const D=Math.min(.05,Math.max(1/120,b-Me||1/60));Me=b,s?E(D):l.set(xe);for(let k=0;k<w;k++)F(m[k]*(x-1),pe,k*3);for(let k=0;k<w;k++){const K=Math.max(0,k-1),Q=Math.min(w-1,k+1);let H=pe[Q*3]-pe[K*3],$=pe[Q*3+1]-pe[K*3+1],fe=pe[Q*3+2]-pe[K*3+2];const Ae=Math.hypot(H,$,fe)||1;ue[k*3]=H/Ae,ue[k*3+1]=$/Ae,ue[k*3+2]=fe/Ae}const C=!ke;let N=0,U=1,B=0;for(let k=0;k<w;k++){const K=ue[k*3],Q=ue[k*3+1],H=ue[k*3+2];k===0&&!C&&(N=Ee[0],U=Ee[1],B=Ee[2]);let $=N*K+U*Q+B*H;N-=K*$,U-=Q*$,B-=H*$;let fe=Math.hypot(N,U,B);if(fe<1e-4){const Ue=Math.abs(K)<.9?1:0,Ce=Ue?0:1;N=Ce*H-0,U=0*K-Ue*H,B=Ue*Q-Ce*K,fe=Math.hypot(N,U,B)||1}N/=fe,U/=fe,B/=fe,!C&&k>0&&W(K,Q,H,Ee[k*3],Ee[k*3+1],Ee[k*3+2],.5,3.2);const Ae=-K*Q,be=1-Q*Q,Qe=-H*Q,Se=Math.hypot(Ae,be,Qe);if(Se>.15){const Ue=(C&&k===0?1:k===0?.06:.22)*Math.min(1,Se*Se*1.4);W(K,Q,H,Ae/Se,be/Se,Qe/Se,Ue,C&&k===0?3.2:.3)}re[k*3]=N,re[k*3+1]=U,re[k*3+2]=B,le[k*3]=Q*B-H*U,le[k*3+1]=H*N-K*B,le[k*3+2]=K*U-Q*N}Ee.set(re),ke=!0;function W(k,K,Q,H,$,fe,Ae,be){let Qe=H*k+$*K+fe*Q;H-=k*Qe,$-=K*Qe,fe-=Q*Qe;const Se=Math.hypot(H,$,fe);if(Se<1e-4)return;H/=Se,$/=Se,fe/=Se;const Ue=U*fe-B*$,Ce=B*H-N*fe,q=N*$-U*H,ve=Math.atan2(Ue*k+Ce*K+q*Q,N*H+U*$+B*fe),Pe=Math.max(-be,Math.min(be,ve*Ae)),Ye=Math.cos(Pe),pt=Math.sin(Pe),lt=K*B-Q*U,Tt=Q*N-k*B,ct=k*U-K*N,Je=N*Ye+lt*pt,at=U*Ye+Tt*pt,bt=B*Ye+ct*pt,kt=Math.hypot(Je,at,bt)||1;N=Je/kt,U=at/kt,B=bt/kt}for(let k=0;k<w;k++){se[k*4]=pe[k*3],se[k*4+1]=pe[k*3+1],se[k*4+2]=pe[k*3+2];const K=(w+k)*4,Q=(2*w+k)*4,H=(3*w+k)*4;se[K]=le[k*3],se[K+1]=le[k*3+1],se[K+2]=le[k*3+2],se[Q]=re[k*3],se[Q+1]=re[k*3+1],se[Q+2]=re[k*3+2],se[H]=ue[k*3],se[H+1]=ue[k*3+1],se[H+2]=ue[k*3+2]}for(let k=0;k<w;k++){const K=Math.max(0,k-1),Q=Math.min(w-1,k+1),H=Math.hypot(pe[Q*3]-pe[K*3],pe[Q*3+1]-pe[K*3+1],pe[Q*3+2]-pe[K*3+2])||1;ye[k*3]=(ue[Q*3]-ue[K*3])/H,ye[k*3+1]=(ue[Q*3+1]-ue[K*3+1])/H,ye[k*3+2]=(ue[Q*3+2]-ue[K*3+2])/H}for(let k=0;k<3;k++){let K=ye[0],Q=ye[1],H=ye[2];for(let $=1;$<w-1;$++){const fe=ye[$*3],Ae=ye[$*3+1],be=ye[$*3+2];ye[$*3]=(K+2*fe+ye[$*3+3])*.25,ye[$*3+1]=(Q+2*Ae+ye[$*3+4])*.25,ye[$*3+2]=(H+2*be+ye[$*3+5])*.25,K=fe,Q=Ae,H=be}}for(let k=0;k<w;k++){const K=(4*w+k)*4;se[K]=ye[k*3],se[K+1]=ye[k*3+1],se[K+2]=ye[k*3+2]}he.touch(),ne.uBreath.value=1+.02*Math.sin(b*(1.1+n*.07)+n);const oe=a.flick,j=oe>0?Math.sin(Math.PI*Math.min(1,(1-oe)*1.15)):0;if(J.visible=j>.03,J.visible){const k=A(.1*e.radius/e.length),K=Math.sin(b*34+n)*.3*j;for(let H=0;H<3;H++)Fe[H]=k.dr[H],_e[H]=-k.t[H]+k.dr[H]*(-.18+K);Ke.look(J.quaternion,_e,Fe);for(let H=0;H<3;H++)J.position[H]=k.p[H]-k.dr[H]*e.radius*.07;const Q=e.radius*1.25;J.scale[0]=Q*(.55+.45*j),J.scale[1]=Q,J.scale[2]=e.radius*1.5*j}}const M={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function A(b){let x=0,D=w-1;for(;D-x>1;){const N=x+D>>1;m[N]<=b?x=N:D=N}const C=m[D]>m[x]?Math.min(1,Math.max(0,(b-m[x])/(m[D]-m[x]))):0;for(let N=0;N<3;N++)M.p[N]=pe[x*3+N]+(pe[D*3+N]-pe[x*3+N])*C,M.sd[N]=le[x*3+N]+(le[D*3+N]-le[x*3+N])*C,M.dr[N]=re[x*3+N]+(re[D*3+N]-re[x*3+N])*C,M.t[N]=ue[x*3+N]+(ue[D*3+N]-ue[x*3+N])*C;return M}function _(){const b=A(e.headLen*e.radius*.45/e.length);return{x:b.p[0]+b.dr[0]*e.radius*.3,y:b.p[1]+b.dr[1]*e.radius*.3,z:b.p[2]+b.dr[2]*e.radius*.3}}function S(){ce.dispose(),he.dispose(),J.geometry.dispose()}return{sp:e,k:n,group:de,mesh:ae,shadow:me,update:I,headPoint:_,frameAt:A,dispose:S,rows:w,verts:O,chain:l}}var _a=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(modelMatrix);
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,Ta=`
in vec3 vW; in vec3 vN; in float vDepth; out vec4 o;
uniform vec3 cameraPosition; uniform vec3 uColor;
${Wt}
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  Surface s = plain(uColor, 0.4, N);
  s.coat = 0.5;
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), 1.0), vDepth), 1.0);
}
`;function ka(e,n){return it({vertex:_a,fragment:Ta,uniforms:{...e.uniforms,uColor:{value:We(n)}},cull:"none"})}function Ra(){const r=[],i=[];for(const s of[1,-1]){const a=r.length/3;for(let f=0;f<=14;f++){const c=f/14,p=Math.pow(Math.max(0,(c-.58)/.42),1.3),m=-.05*Math.sin(Math.PI*c)+.07*p,w=s*(.012+.16*p),P=.05*(1-.9*c*c);for(let v=0;v<5;v++){const y=v/5*Math.PI*2;r.push(w-Math.cos(y)*P,m+Math.sin(y)*P*.55,c)}}for(let f=0;f<14;f++)for(let c=0;c<5;c++){const p=a+f*5+c,m=a+f*5+(c+1)%5,w=p+5,P=m+5;i.push(p,w,m,m,w,P)}}const t=new Float32Array(r.length);for(let s=0;s<i.length;s+=3){const a=i[s]*3,f=i[s+1]*3,c=i[s+2]*3,p=r[f]-r[a],m=r[f+1]-r[a+1],w=r[f+2]-r[a+2],P=r[c]-r[a],v=r[c+1]-r[a+1],y=r[c+2]-r[a+2],T=m*y-w*v,R=w*P-p*y,O=p*v-m*P;for(const G of[a,f,c])t[G]+=T,t[G+1]+=R,t[G+2]+=O}for(let s=0;s<t.length;s+=3){const a=Math.hypot(t[s],t[s+1],t[s+2])||1;t[s]/=a,t[s+1]/=a,t[s+2]/=a}return new ut({attributes:{position:{data:new Float32Array(r)},normal:{data:t}},index:new Uint16Array(i)})}function bn(e,n,{repeat:r=!1}={}){const i=document.createElement("canvas");i.width=i.height=e;const t=i.getContext("2d",{willReadFrequently:!0});n(t,e);const s=t.getImageData(0,0,e,e).data;return new xt({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:r?"repeat":"clamp",mipmap:!0})}function Pa(e){return bn(512,(n,r)=>{n.fillStyle="#16110d",n.fillRect(0,0,r,r);for(let i=0;i<7e3;i++){const t=e()*r,s=e()*r,a=.8+e()*3.2,f=8+e()*16;n.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${f}%)`,n.globalAlpha=.3+e()*.5,n.beginPath(),n.ellipse(t,s,a,a*(.4+e()*.6),e()*3.14,0,6.283),n.fill()}n.globalAlpha=1},{repeat:!0})}function Sa(){const e=jt(11);return bn(256,(n,r)=>{n.clearRect(0,0,r,r);const i=n.createLinearGradient(0,0,r,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),n.fillStyle=i,n.beginPath(),n.moveTo(8,r/2),n.bezierCurveTo(r*.3,r*.02,r*.75,r*.08,r-6,r/2),n.bezierCurveTo(r*.75,r*.92,r*.3,r*.98,8,r/2),n.fill(),n.strokeStyle="rgba(80,55,35,0.55)",n.lineWidth=3,n.beginPath(),n.moveTo(8,r/2),n.lineTo(r-10,r/2),n.stroke(),n.lineWidth=1.4;for(let t=1;t<9;t++){const s=t/9*r*.9;n.beginPath(),n.moveTo(s,r/2),n.quadraticCurveTo(s+18,r/2-30,s+34,r*.2+t*2),n.stroke(),n.beginPath(),n.moveTo(s,r/2),n.quadraticCurveTo(s+18,r/2+30,s+34,r*.8-t*2),n.stroke()}for(let t=0;t<400;t++)n.fillStyle=`rgba(60,40,25,${e()*.25})`,n.fillRect(e()*r,e()*r,2,2)})}var Fa=`
in vec3 position; in vec3 normal;
in mat4 instanceMatrix; in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vO; out vec3 vTint; out float vDepth;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);
  vW = w.xyz; vO = position; vTint = instanceColor; vDepth = -e.z;
  vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal;
  gl_Position = projectionMatrix * e;
}
`,Ca=`
in vec3 vW; in vec3 vN; in vec3 vO; in vec3 vTint; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform float uRough; uniform sampler2D tMap;
${Wt}
void main() {
  vec3 albedo = uColor * vTint;
#ifdef SOIL
  albedo *= texture(tMap, vW.xz * 0.5).rgb;
#endif
#ifdef LEAF
  vec4 leaf = texture(tMap, vec2(vO.x + 0.5, 0.5 - vO.z * 2.0));
  if (leaf.a < 0.5) discard;
  albedo *= leaf.rgb;
#endif
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 turn = max(abs(dFdx(N)), abs(dFdy(N)));
  Surface s = plain(albedo, uRough + max(max(turn.x, turn.y), turn.z), N);
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), keyShadow(vW, N)), vDepth), 1.0);
}
`,za=(e,n,r)=>{const i=t=>{const s=(t+e*12)%12,a=n*Math.min(r,1-r);return r-a*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function La(e,{quality:n,seed:r=3}){const i=jt(r),t=n==="high",s=new je,a=(Z,ne={},ae={})=>it({vertex:Fa,fragment:Ca,defines:ne,uniforms:{...e.uniforms,uColor:{value:We(Z.color??"#ffffff")},uRough:{value:Z.roughness??1},tMap:{value:Z.map??null}},...ae}),f=t?160:96,c=f+1,p=12/f,m=new Float32Array(c*c*3),w=new Float32Array(c*c*3),P=(Z,ne)=>Xe(Z,ne)+Math.sin(Z*7.1+ne*3.3)*.006+Math.sin(Z*17.3-ne*13.1)*.003-.004;for(let Z=0;Z<c;Z++)for(let ne=0;ne<c;ne++){const ae=(Z*c+ne)*3,me=(ne/f-.5)*12,J=(Z/f-.5)*12;m[ae]=me,m[ae+1]=P(me,J),m[ae+2]=J;const de=(P(me-p,J)-P(me+p,J))/(2*p),pe=(P(me,J-p)-P(me,J+p))/(2*p),le=Math.hypot(de,1,pe);w[ae]=de/le,w[ae+1]=1/le,w[ae+2]=pe/le}const v=new Uint32Array(f*f*6);for(let Z=0,ne=0;Z<f;Z++)for(let ae=0;ae<f;ae++){const me=Z*c+ae,J=me+1,de=me+c,pe=de+1;v[ne++]=me,v[ne++]=de,v[ne++]=J,v[ne++]=J,v[ne++]=de,v[ne++]=pe}const y=Pa(i);s.add(new je(new ut({attributes:{position:{data:m},normal:{data:w}},index:v}),a({map:y,roughness:.96,color:"#b8a898"},{SOIL:1})));const T=we.create(),R=Ke.create(),O=Ke.create(),G=[1,0,0],V=[0,1,0],ie=[0,0,1],ee=(Z,ne,ae)=>(Ke.fromAxisAngle(R,G,Z),Ke.multiply(R,R,Ke.fromAxisAngle(O,V,ne)),Ke.multiply(R,R,Ke.fromAxisAngle(O,ie,ae)));function X(Z,ne,ae,me,J,de){const pe=new Float32Array(me*16),le=de?new Float32Array(me*3):null;for(let ue=0;ue<me;ue++){const Me=J(ue);pe.set(we.compose(T,Me.at,ee(Me.turn[0],Me.turn[1],Me.turn[2]),Me.size),ue*16),le&&le.set(Me.tint,ue*3)}const re={position:{data:new Float32Array(Z)},normal:{data:Bn(Z,ne)},instanceMatrix:{data:pe,size:16,instanced:!0}};le&&(re.instanceColor={data:le,size:3,instanced:!0}),s.add(new je(new ut({attributes:re,instances:me}),ae))}const te=[],ce=8,se=2,he=(Z,ne)=>{const ae=Z/ce-.5,me=(ne/se-.5)*.5;return[ae,-Math.abs(me)*.35+ae*ae*.18,me]};for(let Z=0;Z<se;Z++)for(let ne=0;ne<ce;ne++){const ae=he(ne,Z),me=he(ne+1,Z),J=he(ne+1,Z+1),de=he(ne,Z+1);te.push(...ae,...J,...me,...ae,...de,...J)}const ge=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return X(te,180,a({map:Sa(),roughness:.85},{LEAF:1},{cull:"none"}),t?340:180,()=>{const Z=.3+Math.pow(i(),.8)*3.8,ne=i()*Math.PI*2,ae=Math.cos(ne)*Z,me=Math.sin(ne)*Z,J=.14+i()*.22,de=[ae,Xe(ae,me)+.008+i()*.02,me],pe=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],le=[J,J,J*(.8+i()*.4)],re=We(ge[Math.floor(i()*ge.length)]),ue=.6+i()*.5;return{at:de,turn:pe,size:le,tint:[re[0]*ue,re[1]*ue,re[2]*ue]}},!0),X(Nn(Ln(.018,1,6,{top:.012}),Math.PI/2),70,a({color:"#3b2a1e",roughness:.9}),t?60:30,()=>{const Z=.8+i()*3.4,ne=i()*Math.PI*2,ae=Math.cos(ne)*Z,me=Math.sin(ne)*Z,J=.25+i()*.7,de=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[ae,Xe(ae,me)+.012,me],turn:de,size:[J,.7+i()*.8,.7+i()*.8]}},!1),X(Dn(1,2),180,a({color:"#6d655c",roughness:.7}),36,()=>{const Z=1.6+i()*2.8,ne=i()*Math.PI*2,ae=Math.cos(ne)*Z,me=Math.sin(ne)*Z,J=.03+i()*.07,de=[i()*3,i()*3,i()*3],pe=[J*(1+i()*.6),J*.6,J];return{at:[ae,Xe(ae,me)+J*.3,me],turn:de,size:pe,tint:za(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density(Z){e.uniforms.uFog.value[3]=Z}}}}var Et={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function Da(e){const n=atob(e),r=new Uint8Array(n.length);for(let i=0;i<n.length;i++)r[i]=n.charCodeAt(i);return new Int16Array(r.buffer)}function Na({species:e,quality:n,seed:r=Et?.seed??7,warmSeconds:i=9}){const t=fa(e,{seed:r});let s=!1;try{s=!!Et&&Et.counts.join()===t.snakes.map(G=>G.n).join()&&t.restore(Da(Et.q))}catch{s=!1}const a=da({shadowSize:n==="high"?2048:1024}),f=La(a,{quality:n}),c=e.map((G,V)=>Ea(G,V,t,{quality:n,light:a})),p=new je;p.add(f.root);for(const G of c)p.add(G.group);const m=new je;for(const G of c)m.add(G.shadow);const w=s?40:Math.round(i*60);let P=0;function v(G=12){const V=performance.now();for(;P<w&&performance.now()-V<G;)t.step(),P++;return P/w}let y=0;const T=e.map((G,V)=>t.headOf(V));function R(G,V){t.update(G);for(const ee of c)ee.update(V);let ie=0;e.forEach((ee,X)=>{const te=t.headOf(X);ie+=Math.hypot(te.x-T[X].x,te.y-T[X].y,te.z-T[X].z),T[X]=te}),y+=(Math.min(1,ie/Math.max(G,.001)/1.4)-y)*Math.min(1,G*3)}function O(){return e.map((G,V)=>{const ie=t.headOf(V),ee=t.snakes[V];return{id:G.id,x:Math.round(ie.x*100)/100,y:Math.round(ie.y*100)/100,z:Math.round(ie.z*100)/100,state:ee.held>=0?"held":ee.pause>0?"resting":ee.curious>.2?"curious":"crawling"}})}return{sim:t,world:f,bodies:c,root:p,shadows:m,light:a,grown:s,get warm(){return P>=w},get activity(){return y},warmSlice:v,update:R,snapshot:O}}var Ba=`
in vec2 vUv;
out vec4 outColor;
uniform sampler2D tDepth;
uniform mat4 uProjInv;
uniform float uRadius;
uniform float uProjY;
vec3 viewPos(vec2 uv) {
  float d = texture(tDepth, uv).x;
  vec4 p = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float d = texture(tDepth, vUv).x;
  if (d >= 1.0) { outColor = vec4(1.0); return; }
  vec3 P = viewPos(vUv);
  vec3 N = normalize(cross(dFdx(P), dFdy(P)));
  float rPix = uRadius * uProjY / max(-P.z, 0.05) * 0.5;      // world radius → uv radius
  float occ = 0.0;
  float a0 = h12(gl_FragCoord.xy) * 6.2831;
  const int S = 12;
  for (int i = 0; i < S; i++) {
    float f = (float(i) + 0.5) / float(S);
    float a = a0 + float(i) * 2.39996;
    vec2 o = vec2(cos(a), sin(a)) * rPix * sqrt(f);
    vec3 Q = viewPos(vUv + o);
    vec3 v = Q - P;
    float dist = length(v);
    float c = max(0.0, dot(v / max(dist, 1e-4), N) - 0.08);
    occ += c * smoothstep(uRadius * 1.6, uRadius * 0.4, dist);
  }
  float ao = clamp(1.0 - occ / float(S) * 1.9, 0.0, 1.0);
  outColor = vec4(ao, ao, ao, 1.0);
}
`,Oa=`
in vec2 vUv;
out vec4 outColor;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tAO;
uniform vec2 uTexel;          // full-resolution texel
uniform float uFocus;
uniform float uAperture;
uniform float uMaxR;          // full-resolution pixels
uniform float uNear;
uniform float uFar;
uniform float uUseAO;
float linZ(float d) { float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
float coc(float z) { return clamp(abs(1.0 / uFocus - 1.0 / z) * uAperture, 0.0, 1.0) * uMaxR; }
vec3 src(vec2 uv) {
  vec3 c = texture(tColor, uv).rgb;
  if (uUseAO > 0.5) c *= mix(1.0, texture(tAO, uv).r, 0.85);
  return min(c, vec3(24.0));
}
void main() {
  float cz = linZ(texture(tDepth, vUv).x);
  float cc = coc(cz);
  vec3 col = src(vUv);
  float tot = 1.0;
  float spill = 0.0;          // blur that spills over this pixel from something in FRONT of it
  // golden-angle spiral, evenly spread over the disc; interleaved-gradient rotation
  float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  for (int i = 0; i < TAPS; i++) {
    float radius = uMaxR * sqrt((float(i) + 0.5) / float(TAPS));
    vec2 tc = vUv + vec2(cos(ang), sin(ang)) * uTexel * radius;
    vec3 s = src(tc);
    float sz = linZ(texture(tDepth, tc).x);
    float sc = coc(sz);
    if (sz > cz) sc = clamp(sc, 0.0, cc * 2.0);
    float m = smoothstep(radius - 1.0, radius + 1.0, sc);
    col += mix(col / tot, s, m);
    tot += 1.0;
    if (sz < cz) spill = max(spill, sc * m);
    ang += 2.39996323;
  }
  outColor = vec4(col / tot, spill / max(uMaxR, 1.0));
}
`,Ia=`
in vec2 vUv;
out vec4 outColor;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tAO;
uniform sampler2D tDof;
uniform float uFocus;
uniform float uAperture;
uniform float uMaxR;
uniform float uNear;
uniform float uFar;
uniform float uTime;
uniform float uUseAO;
uniform float uExposure;

float linZ(float d) { float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
float coc(float z) { return clamp(abs(1.0 / uFocus - 1.0 / z) * uAperture, 0.0, 1.0) * uMaxR; }
vec3 aces(vec3 x) {
  // ACES fitted (Stephen Hill)
  const mat3 m1 = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 m2 = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  vec3 v = m1 * x;
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return clamp(m2 * (a / b), 0.0, 1.0);
}
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 sharp = min(texture(tColor, vUv).rgb, vec3(24.0));
  if (uUseAO > 0.5) sharp *= mix(1.0, texture(tAO, vUv).r, 0.85);
  float cc = coc(linZ(texture(tDepth, vUv).x));
  vec4 d = texture(tDof, vUv);
  // the pixel's own circle of confusion at full resolution decides, plus any blur from
  // the foreground spilling over it; the half-resolution buffer is never used for sharp
  // pixels, so edges stay crisp instead of fraying
  float k = smoothstep(1.2, 3.2, max(cc, d.a * uMaxR));
  vec3 col = mix(sharp, d.rgb, k);

  col *= uExposure;
  vec3 c = aces(col);
  // grade: a touch of warmth in the mids, cool in the deep shadows
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, c * vec3(1.03, 1.0, 0.95), smoothstep(0.1, 0.6, l));
  c = mix(c, c * vec3(0.94, 0.98, 1.06), smoothstep(0.12, 0.0, l));
  vec2 q = vUv - 0.5;
  float vig = smoothstep(0.92, 0.28, length(q * vec2(1.05, 1.2)));
  c *= mix(0.55, 1.0, vig);
  c = toSRGB(c);
  c += (h12(vUv * 1931.0 + fract(uTime * 7.31)) - 0.5) * 0.018;
  outColor = vec4(c, 1.0);
}
`;function Ua({quality:e,nest:n}){const r=e==="high";return function({renderer:t,scene:s,camera:a}){const f=n.light,c=f.background,p=t.target(f.shadowSize,f.shadowSize,{depth:"shadow"});f.uniforms.tKeyShadow.value=p.depthTexture,f.uniforms.uKeyShadow.value[2]=1;const m={uFocus:{value:2},uAperture:{value:r?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:r?1:0}},w=new xt({width:1,height:1,data:new Uint8Array([255,255,255,255])}),P=zt(Ba,{tDepth:{value:null},uProjInv:{value:a.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),v=zt(Oa,{tColor:{value:null},tDepth:{value:null},tAO:{value:w},uTexel:{value:[0,0]},...m},{defines:{TAPS:r?96:56}}),y=zt(Ia,{tColor:{value:null},tDepth:{value:null},tAO:{value:w},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...m});let T=null,R=null,O=null,G=1,V=1,ie=1;function ee(){T?.dispose(),R?.dispose(),O?.dispose(),R=null;const X=Math.max(1,Math.round(G*ie)),te=Math.max(1,Math.round(V*ie));T=t.target(X,te,{depth:"texture",samples:4}),O=t.target(Math.ceil(X/2),Math.ceil(te/2));for(const ce of[v,y])ce.uniforms.tColor.value=T.texture,ce.uniforms.tDepth.value=T.depthTexture;v.uniforms.uTexel.value=[1/X,1/te],y.uniforms.tDof.value=O.texture,m.uMaxR.value=(r?24:16)*Math.max(.6,te/900),r&&(R=t.target(Math.ceil(X/2),Math.ceil(te/2),{format:"rgba8"}),P.uniforms.tDepth.value=T.depthTexture,v.uniforms.tAO.value=R.texture,y.uniforms.tAO.value=R.texture)}return{uniforms:m,render(X){T||ee(),y.uniforms.uTime.value+=X||.016,m.uNear.value=a.near,m.uFar.value=a.far,t.setTarget(p),t.clear(0,0,0,0),t.render(n.shadows,f.shadowCamera),t.setTarget(T),t.clear(c[0],c[1],c[2],1),t.render(s,a),R&&(P.uniforms.uProjY.value=a.projection[5],P.render(t,R)),v.render(t,O),y.render(t,null)},setPixelRatio(X){ie=X,T&&ee()},setSize(X,te){G=X,V=te,ee()},dispose(){T?.dispose(),R?.dispose(),O?.dispose(),p.dispose(),w.dispose()}}}}var Ge=class{constructor(e=0,n=0,r=0){this.x=e,this.y=n,this.z=r}set(e,n,r){return this.x=e,this.y=n,this.z=r,this}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}times(e){return this.x*=e,this.y*=e,this.z*=e,this}lerp(e,n){return this.x+=(e.x-this.x)*n,this.y+=(e.y-this.y)*n,this.z+=(e.z-this.z)*n,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(e){return Math.hypot(this.x-e.x,this.y-e.y,this.z-e.z)}},_t=(e,n,r)=>e<n?n:e>r?r:e;function Ha({nest:e,camera:n,canvas:r,fog:i,lens:t,onHero:s,onGrab:a,onFirstTouch:f}){const{sim:c,bodies:p}=e,m=new Ge(n.position[0],n.position[1],n.position[2]),w=()=>new Ge(-n.world[8],-n.world[9],-n.world[10]),P=new Ge(0,.25,0),v=new Ge,y=new Ge(0,.25,0),T={r:2.2,theta:.6,phi:.95},R={r:1.5,theta:.6,phi:.95};let O="cinematic",G=0,V=0,ie=0,ee=!1,X=!0,te=0;const ce={x:0,y:.3,z:0,r:1.4,set:!1};function se(A){let _=0,S=0,b=0;const x=c.pos,D=c.total;for(let B=0;B<D;B++)_+=x[B*3],S+=x[B*3+1],b+=x[B*3+2];_/=D,S/=D,b/=D;let C=0;for(let B=0;B<D;B++){const W=x[B*3]-_,oe=x[B*3+1]-S,j=x[B*3+2]-b,k=W*W+oe*oe+j*j;k>C&&(C=k)}const N=Math.sqrt(C)+.16,U=ce.set?1-Math.exp(-A*1.5):1;ce.x+=(_-ce.x)*U,ce.y+=(S-ce.y)*U,ce.z+=(b-ce.z)*U,ce.r+=(N-ce.r)*U,ce.set=!0}function he(){const A=n.fov*Math.PI/360,_=Math.atan(Math.tan(A)*(r.clientWidth/Math.max(1,r.clientHeight)));return ce.r/Math.sin(Math.min(A,_))*.88}function ge(A="user"){X=!0,V=0,ee=!1,ne="knot",O==="free"&&(R.r=he(),R.phi=.84),s?.(-1,A)}let Z=2,ne="knot",ae=!0,me=!1;const J=new Map;let de=null,pe=0,le=0;const re={n:new Ge(0,0,1),p:new Ge},ue=new Ge,Me={origin:new Ge,direction:new Ge};function Ee(A){const _=r.getBoundingClientRect(),S=n.ray((A.clientX-_.left)/_.width*2-1,-((A.clientY-_.top)/_.height)*2+1);return Me.origin.set(S.origin[0],S.origin[1],S.origin[2]),Me.direction.set(S.direction[0],S.direction[1],S.direction[2]),Me}function ye(A,_){const S=A.direction.dot(re.n);if(Math.abs(S)<1e-9)return null;const b=((re.p.x-A.origin.x)*re.n.x+(re.p.y-A.origin.y)*re.n.y+(re.p.z-A.origin.z)*re.n.z)/S;return b<0?null:_.set(A.origin.x+A.direction.x*b,A.origin.y+A.direction.y*b,A.origin.z+A.direction.z*b)}function ke(A){const _=Ee(A);return c.pick(_.origin.x,_.origin.y,_.origin.z,_.direction.x,_.direction.y,_.direction.z)}function _e(A){const _=Ee(A);for(let S=.05;S<30;S+=.02){const b=_.origin.x+_.direction.x*S,x=_.origin.y+_.direction.y*S,D=_.origin.z+_.direction.z*S;if(x<=Xe(b,D)+.02)return new Ge(b,x,D)}return null}function Fe(){ie=0,me||(me=!0,f?.())}function xe(A,_="user"){const S=X;G=(A+p.length)%p.length,X=!1,V=0,ee=!0,ne="hero",S&&O==="free"&&(R.r=Math.min(R.r,1.5)),s?.(G,_)}function Ne(){const A=p[G],_=A.sp,S=A.frameAt(_.headLen*_.radius*.45/_.length),b=c.headOf(G),x=Math.hypot(b.x,b.z)||1,D=(S.sd[0]*b.x+S.sd[2]*b.z)/x>=0?1:-1;let C=S.sd[0]*D*.8+S.dr[0]*.75-S.t[0]*.2,N=S.sd[1]*D*.8+S.dr[1]*.75-S.t[1]*.2,U=S.sd[2]*D*.8+S.dr[2]*.75-S.t[2]*.2;N=Math.max(N,.4);const B=Math.hypot(C,N,U)||1;return{theta:Math.atan2(U/B,C/B),phi:Math.acos(N/B)}}function Te(){let A=(G+1)%p.length,_=-1e9;for(let S=0;S<p.length;S++){if(S===G)continue;const b=c.headOf(S);let x=0;for(let C=0;C<c.total;C++){if(c.owner[C]===S)continue;const N=c.pos[C*3]-b.x,U=c.pos[C*3+2]-b.z;N*N+U*U<.03&&c.pos[C*3+1]>b.y+.02&&x++}const D=b.y*2+Math.hypot(b.x,b.z)*.4-x*.6+Math.random()*.3+(S===(G+1)%p.length?.15:0);D>_&&(_=D,A=S)}return A}function Re(A){if(r.setPointerCapture?.(A.pointerId),J.set(A.pointerId,{x:A.clientX,y:A.clientY}),Fe(),J.size===2){de?.kind==="grab"&&(c.endGrab(),a?.(-1));const[S,b]=[...J.values()];pe=Math.hypot(S.x-b.x,S.y-b.y),le=R.r,de={kind:"pinch"};return}const _=ke(A);_?(O="free",re.n.copy(w()).times(-1),re.p.set(_.x,_.y,_.z),c.startGrab(_.snake,_.node,_.x,_.y,_.z),de={kind:"grab",x:A.clientX,y:A.clientY,t:performance.now(),moved:0,snake:_.snake,point:_},a?.(_.snake)):de={kind:"orbit",x:A.clientX,y:A.clientY,t:performance.now(),moved:0}}function l(A){const _=J.get(A.pointerId);if(A.pointerType==="mouse"&&!de){const x=_e(A);x&&c.setPointer(!0,x.x,x.y,x.z)}if(!_)return;const S=A.clientX-_.x,b=A.clientY-_.y;if(_.x=A.clientX,_.y=A.clientY,!!de){if(Fe(),de.kind==="pinch"&&J.size>=2){const[x,D]=[...J.values()],C=Math.hypot(x.x-D.x,x.y-D.y);R.r=_t(le*(pe/Math.max(C,1)),.75,8),O="free";return}if(de.moved+=Math.abs(S)+Math.abs(b),de.kind==="grab"){const x=Ee(A);if(ye(x,ue)){const D=Xe(ue.x,ue.z)+.05;c.moveGrab(ue.x,Math.max(ue.y,D),ue.z),c.setPointer(!0,ue.x,ue.y,ue.z)}}else if(de.kind==="orbit"&&de.moved>4){O="free",X||(ee=!1),R.theta-=S*.0062,R.phi=_t(R.phi-b*.0048,.28,1.38);const x=_e(A);x&&c.setPointer(!0,x.x,x.y,x.z)}}}function z(A){if(J.delete(A.pointerId),!de)return;const _=performance.now()-(de.t??0)<320&&(de.moved??0)<8;if(de.kind==="grab")c.endGrab(),a?.(-1),_&&(O="free",xe(de.snake,"tap"));else if(de.kind==="orbit"&&_){const S=_e(A);S&&!X&&(y.copy(S),ne="point",ee=!1,O="free")}J.size===0&&(de=null,A.pointerType!=="mouse"&&c.setPointer(!1))}function Y(A){A.preventDefault(),Fe(),O="free",R.r=_t(R.r*Math.exp(A.deltaY*.0012),.75,8)}function g(){de||c.setPointer(!1)}r.style.touchAction="none",r.addEventListener("pointerdown",Re),r.addEventListener("pointermove",l),r.addEventListener("pointerup",z),r.addEventListener("pointercancel",z),r.addEventListener("pointerleave",g),r.addEventListener("wheel",Y,{passive:!1});const L=new Ge,o=new Ge,h=()=>r.clientHeight>r.clientWidth*1.15;let u=0,d=!0,E=!1;function F(A){const _=m.x,S=m.y,b=m.z,x=A.x-_,D=A.y-S,C=A.z-b,N=x*x+D*D+C*C;if(N<1e-6)return!1;for(let U=0;U<c.total;U++){if(c.owner[U]===G&&c.index[U]<14)continue;const B=c.pos[U*3]-_,W=c.pos[U*3+1]-S,oe=c.pos[U*3+2]-b,j=(B*x+W*D+oe*C)/N;if(j<=.04||j>=.9)continue;const k=B-x*j,K=W-D*j,Q=oe-C*j,H=c.rad[U]*.9;if(k*k+K*K+Q*Q<H*H)return!0}return!1}function I(A,_){ie+=A,O==="free"&&ae&&ie>16&&!de&&(O="cinematic",X||(ee=!0,ne="hero"));const S=r.clientWidth/Math.max(1,r.clientHeight),b=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(S,.2))*180/Math.PI);if(Math.abs(n.fov-b)>.05&&n.perspective(b),se(A),O==="cinematic"&&X)V+=A,V>(te===0?10:7)&&(te=1,xe(Te(),"auto")),R.theta+=A*.09,R.r=he(),R.phi=.84+.05*Math.sin(_*.11);else if(O==="cinematic"){V+=A,V>11&&(++te%4===0?ge("auto"):xe(Te(),"auto"));const j=Ne(),k=.3*Math.sin(_*.05+G);let K=j.theta+k-R.theta;K=Math.atan2(Math.sin(K),Math.cos(K)),R.theta+=K*Math.min(1,A*.5),R.r=1.05+.25*Math.sin(_*.13),R.phi=Math.min(1.2,Math.max(.55,j.phi))+.08*Math.sin(_*.09)}const x=p[G].headPoint();if(d&&X)P.set(ce.x,ce.y,ce.z),v.copy(P),T.r=R.r=he(),T.phi=R.phi=.84,T.theta=R.theta=.9;else if(d){P.copy(x),v.copy(x);const j=Ne();R.theta=T.theta=j.theta,T.r=R.r=1.15,T.phi=R.phi=Math.min(1.2,Math.max(.55,j.phi))}X?v.set(ce.x,ce.y,ce.z):ee&&O==="free"&&T.r>2.2?v.set(0,.3,0).lerp(x,_t((3.2-T.r)/1,0,1)):ee?v.copy(x):O==="free"&&ne==="point"?v.lerp(y,Math.min(1,A*.8)):v.copy(P);const D=E?1:1-Math.exp(-A*(O==="cinematic"?1.4:2.6)),C=E?1:1-Math.exp(-A*2.2);if(E&&!X&&O==="cinematic"){const j=Ne();R.theta=j.theta,R.phi=Math.min(1.2,Math.max(.55,j.phi)),R.r=1.15}if(P.lerp(v,D),T.r+=(R.r-T.r)*C,T.phi+=(R.phi-T.phi)*C,T.theta+=(R.theta-T.theta)*C,d&&X&&(Z=T.r,d=!1),d){for(let j=0;j<14;j++){const k=Math.max(.22,T.phi+u);if(m.set(P.x+T.r*Math.sin(k)*Math.cos(T.theta),P.y+T.r*Math.cos(k),P.z+T.r*Math.sin(k)*Math.sin(T.theta)),!F(x))break;u=Math.max(-.62,u-.05)}Z=m.distanceTo(x),d=!1}if(X)u+=(0-u)*Math.min(1,A*2);else if(O==="cinematic"||ee&&!de){const j=F(x);u+=j?-A*(O==="cinematic"?.55:.3):A*.12,u=Math.max(-.62,Math.min(0,u))}else u+=(0-u)*Math.min(1,A);const N=Math.max(.22,T.phi+u);m.set(P.x+T.r*Math.sin(N)*Math.cos(T.theta),P.y+T.r*Math.cos(N),P.z+T.r*Math.sin(N)*Math.sin(T.theta));const U=Xe(m.x,m.z)+(O==="cinematic"?.32:.12);m.y<U&&(m.y=U);for(let j=0;j<2;j++)for(let k=0;k<c.total;k++){const K=m.x-c.pos[k*3],Q=m.y-c.pos[k*3+1],H=m.z-c.pos[k*3+2],$=c.rad[k]+n.near*2+.05,fe=K*K+Q*Q+H*H;if(fe>=$*$||fe<1e-10)continue;const Ae=Math.sqrt(fe),be=($-Ae)/Ae;m.x+=K*be,m.y+=Q*be,m.z+=H*be}const B=X?T.r*(h()?.075:0):T.r*(h()?.1:.08);n.place([m.x,m.y,m.z],[P.x,P.y-B,P.z]),i&&(i.density=.23/Math.max(1,m.distanceTo(P)));let W=y;if(ne==="knot")W=o.set(ce.x,ce.y,ce.z);else if(ne==="hero"){W=o.copy(m).sub(x);const j=W.length()||1;W.times(Math.min(j*.5,p[G].sp.radius*.45)/j).add(x)}const oe=L.copy(W).sub(m).dot(w());Z+=(Math.max(.15,oe)-Z)*(1-Math.exp(-A*3.2)),E&&(Z=Math.max(.15,oe)),t&&(t.uniforms.uFocus.value=Z),E=!1}function M(){r.removeEventListener("pointerdown",Re),r.removeEventListener("pointermove",l),r.removeEventListener("pointerup",z),r.removeEventListener("pointercancel",z),r.removeEventListener("pointerleave",g),r.removeEventListener("wheel",Y)}return{update:I,dispose:M,setHero:xe,setOverview:ge,pickVisible:()=>Te(),cut(){E=!0},get hero(){return X?-1:G},get overview(){return X},get mode(){return O},get focus(){return Z},setCinematic(A){ae=A,O=A?"cinematic":"free",A&&!X&&(ee=!0,ne="hero")},nudge(A){const _=p.length,S=X?-1:G,b=((S+1+A)%(_+1)+(_+1))%(_+1)-1;b<0?ge("user"):(xe(b,"user"),O==="free"&&(ee=!0))},get lens(){return t},set lens(A){t=A}}}function Ga(){let e=null,n=null,r=null,i=null,t=!1,s=null;function a(){const m=e.sampleRate*2,w=e.createBuffer(1,m,e.sampleRate),P=w.getChannelData(0);let v=0;for(let y=0;y<m;y++){const T=Math.random()*2-1;v=.97*v+.03*T,P[y]=v*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return w}function f(){if(e)return;const m=globalThis.AudioContext||globalThis.webkitAudioContext;if(!m)return;e=new m,n=e.createGain(),n.gain.value=t?0:.8,n.connect(e.destination),s=a();const w=e.createBufferSource();w.buffer=s,w.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,r=e.createGain(),r.gain.value=0,w.connect(i).connect(r).connect(n),w.start();const P=e.createBufferSource();P.buffer=s,P.loop=!0,P.playbackRate.value=.5;const v=e.createBiquadFilter();v.type="lowpass",v.frequency.value=160;const y=e.createGain();y.gain.value=.05,P.connect(v).connect(y).connect(n),P.start()}function c(m){if(!e||!r)return;const w=e.currentTime;r.gain.setTargetAtTime(.015+m*.16,w,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,w,.3)}function p(){if(!e||t)return;const m=e.currentTime,w=e.createBufferSource();w.buffer=s,w.playbackRate.value=1.6;const P=e.createBiquadFilter();P.type="highpass",P.frequency.value=3500;const v=e.createBiquadFilter();v.type="peaking",v.frequency.value=6e3,v.gain.value=8;const y=e.createGain();y.gain.setValueAtTime(0,m),y.gain.linearRampToValueAtTime(.35,m+.06),y.gain.exponentialRampToValueAtTime(.001,m+.9),w.connect(P).connect(v).connect(y).connect(n),w.start(m,Math.random()),w.stop(m+1)}return{start:f,update:c,hiss:p,resume(){e?.resume?.()},setMuted(m){t=m,n&&n.gain.setTargetAtTime(m?0:.8,e.currentTime,.05)},get started(){return!!e}}}var nt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],Qa={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function ja(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function Wa(e,n={}){globalThis.clarity={aiDiscover:Vt,getAIAuditLog:kn,clock:Ve,game:()=>Vt().find(r=>r.component===e)??null,...n}}function qa(){try{const e=location.hash.slice(1);if(e==="high"||e==="low")return e;const n=new URLSearchParams(location.search).get("q");if(n==="high"||n==="low")return n}catch{}return"high"}function Ka(e){const n=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?n?1.5:1.75:n?1.25:1.5}function Va(){try{return window.top===window.self}catch{return!1}}function Xa({children:e}={}){return Rt(()=>{const n=Ie(qa()),r=Ie(Va()),i=Ie(-1),t=Ie(!0),s=Ie(!1),a=Ie(0),f=Ie(!0),c=Ie(-1),p=Ie(!0),m=Ie(!1),w=Ie([]),P=Ie(ja()),v=Ie(!0),y=$e(()=>Qa.en),T=$e(()=>i.get()<0?y.get().knot:nt[i.get()].en.name),R=$e(()=>i.get()<0?y.get().knotSub:nt[i.get()].latin),O=$e(()=>i.get()<0?y.get().knotFact:nt[i.get()].en.fact),G=$e(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),V=$e(()=>c.get()>=0?nt[c.get()].en.name:""),ie=$e(()=>[{k:-1,id:"knot",name:y.get().knot,on:i.get()<0}].concat(nt.map((q,ve)=>({k:ve,id:q.id,name:q.en.name,on:ve===i.get()})))),ee=Na({species:nt,quality:n.get(),warmSeconds:n.get()==="high"?9:7}),X=Ua({quality:n.get(),nest:ee}),te=Ga();let ce=null,se=null,he=0,ge=0,Z=0;function ne(q){se&&(q<0?se.setOverview("user"):se.setHero(q,"user"))}function ae(q){se&&se.nudge(q)}function me(){v.set(!v.get()),ge=0}function J(){t.set(!t.get()),se&&se.setCinematic(t.get())}function de(){f.set(!f.get()),te.setMuted(!f.get()),f.get()&&(te.start(),te.resume())}function pe(q){if(q!==n.get()){try{const ve=new URL(location.href);ve.searchParams.delete("q"),ve.hash=q,history.replaceState(null,"",ve.toString())}catch{}location.reload()}}function le(){if(!ce)return;const q=document.createElement("a");q.href=ce.screenshot("image/png"),q.download="serpentine-"+(i.get()<0?"knot":nt[i.get()].id)+".png",q.click()}function re(q){ce=q,se=Ha({nest:ee,camera:q.camera,canvas:q.canvas,fog:ee.world.fog,lens:q.effects,onHero:ve=>{i.set(ve),v.set(!0),ge=0},onGrab:ve=>{c.set(ve),ve>=0&&te.hiss()},onFirstTouch:()=>{p.set(!1),f.get()&&(te.start(),te.resume())}})}function ue(q){if(!ee.warm){a.set(Math.round(ee.warmSlice(14)*100));return}!s.get()&&se&&(w.set(ee.snapshot()),s.set(!0)),ee.update(q,Ve.elapsed),se&&se.update(q,Ve.elapsed),te.update(ee.activity),ge=ge+q,v.get()&&ge>7&&v.set(!1),he=he+q,he>.5&&(he=0,w.set(ee.snapshot()))}function Me(q){if(!se)return;if(q==="knot"||q==="all"||q===-1){se.setOverview("agent");return}const ve=nt.findIndex(Pe=>Pe.id===q||Pe.en.name===q);ve>=0&&se.setHero(ve,"agent")}const Ee=aa({object:ee.root}),ye=la({class:"serp-scene",dpr:$e(()=>Ka(n.get())),camera:{fov:30,near:.05,far:40},effects:X,onCreated:q=>re(q),children:{default:[Ee]}}),ke=ze(()=>y.get().title),_e=document.createElement("b");_e.appendChild(ke);const Fe=ze(()=>y.get().tagline),xe=document.createElement("i");xe.appendChild(Fe);const Ne=document.createTextNode("Clarity.js · its own renderer"),Te=document.createElement("span");Te.appendChild(Ne);const Re=document.createElement("div");Re.className="serp-plate",Re.appendChild(_e),Re.appendChild(xe),Re.appendChild(Te);const l=ze(()=>f.get()?"🔊":"🔇"),z=document.createElement("button");z.className="serp-chip",z.addEventListener("click",q=>{de()}),Oe(()=>{yt(z,"aria-label",y.get().sound)}),z.appendChild(l);const Y=wt(()=>r.get(),()=>{const q=document.createTextNode("📷"),ve=document.createElement("button");return ve.className="serp-chip",ve.setAttribute("data-testid","photo"),ve.addEventListener("click",Pe=>{le()}),Oe(()=>{yt(ve,"aria-label",y.get().photo)}),ve.appendChild(q),At(ve)}),g=document.createTextNode("?"),L=document.createElement("button");L.className="serp-chip",L.addEventListener("click",q=>{m.set(!m.get())}),L.appendChild(g);const o=document.createElement("div");o.className="serp-top",o.appendChild(z),o.appendChild(Y),o.appendChild(L);const h=wt(()=>m.get(),()=>{const q=ze(()=>y.get().about),ve=document.createElement("p");ve.appendChild(q);const Pe=ze(()=>y.get().quality),Ye=document.createElement("span");Ye.appendChild(Pe);const pt=ze(()=>y.get().high),lt=document.createElement("button");Oe(()=>rt(lt,n.get()==="high"?"on":"")),lt.addEventListener("click",bt=>{pe("high")}),lt.appendChild(pt);const Tt=ze(()=>y.get().low),ct=document.createElement("button");Oe(()=>rt(ct,n.get()==="low"?"on":"")),ct.addEventListener("click",bt=>{pe("low")}),ct.appendChild(Tt);const Je=document.createElement("div");Je.className="serp-seg",Je.appendChild(Ye),Je.appendChild(lt),Je.appendChild(ct);const at=document.createElement("div");return at.className="serp-about",at.appendChild(ve),at.appendChild(Je),At(at)}),u=ze(()=>G.get()),d=document.createElement("div");d.className="serp-card-k",d.appendChild(u);const E=ze(()=>T.get()),F=document.createElement("h2");F.appendChild(E);const I=ze(()=>R.get()),M=document.createElement("em");M.appendChild(I);const A=ze(()=>O.get()),_=document.createElement("p");_.appendChild(A);const S=xn(()=>ie.get(),q=>q?.id,(q,ve)=>{const Pe=document.createElement("button");return Oe(()=>rt(Pe,"serp-dot d-"+q.get().id+(q.get().on?" on":""))),Oe(()=>{yt(Pe,"title",q.get().name)}),Oe(()=>{yt(Pe,"aria-label",q.get().name)}),Pe.addEventListener("click",Ye=>{Ye.stopPropagation(),ne(q.get().k)}),At(Pe)},ie),b=document.createElement("div");b.className="serp-dots",b.appendChild(S);const x=document.createElement("div");Oe(()=>rt(x,"serp-card"+(v.get()?"":" collapsed"))),x.setAttribute("data-testid","species-card"),x.addEventListener("click",q=>{me()}),x.appendChild(d),x.appendChild(F),x.appendChild(M),x.appendChild(_),x.appendChild(b);const D=document.createTextNode("‹"),C=document.createElement("button");C.className="serp-chip",C.addEventListener("click",q=>{ae(-1)}),C.setAttribute("aria-label","previous"),C.appendChild(D);const N=ze(()=>t.get()?"● "+y.get().cinematic:"○ "+y.get().free),U=document.createElement("button");Oe(()=>rt(U,"serp-chip wide"+(t.get()?" on":""))),U.setAttribute("data-testid","cinematic"),U.addEventListener("click",q=>{J()}),U.appendChild(N);const B=document.createTextNode("›"),W=document.createElement("button");W.className="serp-chip",W.addEventListener("click",q=>{ae(1)}),W.setAttribute("aria-label","next"),W.appendChild(B);const oe=document.createElement("div");oe.className="serp-nav",oe.appendChild(C),oe.appendChild(U),oe.appendChild(W);const j=wt(()=>c.get()>=0,()=>{const q=document.createTextNode("✋ "),ve=ze(()=>V.get()),Pe=document.createElement("div");return Pe.className="serp-held",Pe.appendChild(q),Pe.appendChild(ve),At(Pe)}),k=wt(()=>p.get()&&s.get(),()=>{const q=ze(()=>P.get()?y.get().hintTouch:y.get().hint),ve=document.createElement("div");return ve.className="serp-hint",ve.appendChild(q),At(ve)}),K=ze(()=>y.get().title),Q=document.createElement("div");Q.className="serp-loading-word",Q.appendChild(K);const H=document.createElement("i");Oe(()=>En(H,`width:${a.get()}%`));const $=document.createElement("div");$.className="serp-bar",$.appendChild(H);const fe=ze(()=>y.get().loading),Ae=document.createTextNode(" · "),be=ze(()=>a.get()),Qe=document.createTextNode("%"),Se=document.createElement("div");Se.className="serp-loading-label",Se.appendChild(fe),Se.appendChild(Ae),Se.appendChild(be),Se.appendChild(Qe);const Ue=document.createElement("div");Oe(()=>rt(Ue,"serp-loading"+(s.get()?" gone":""))),Ue.appendChild(Q),Ue.appendChild($),Ue.appendChild(Se);const Ce=document.createElement("div");return Oe(()=>rt(Ce,"serp"+(s.get()?" is-ready":"")+(c.get()>=0?" is-holding":""))),Ce.appendChild(ye),Ce.appendChild(Re),Ce.appendChild(o),Ce.appendChild(h),Ce.appendChild(x),Ce.appendChild(oe),Ce.appendChild(j),Ce.appendChild(k),Ce.appendChild(Ue),Mn(()=>{Wa("Serpentine",{nest:ee,sim:ee.sim,rig:()=>se,scene:()=>ce}),Yn(q=>ue(q))}),Ce.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{const q=Ze(i.get());return ot({type:"read",component:"Serpentine",field:"hero",value:q}),q},snakes:()=>{const q=Ze(w.get());return ot({type:"read",component:"Serpentine",field:"snakes",value:q}),q},held:()=>{const q=Ze(c.get());return ot({type:"read",component:"Serpentine",field:"held",value:q}),q},cinematic:()=>{const q=Ze(t.get());return ot({type:"read",component:"Serpentine",field:"cinematic",value:q}),q}},snapshot:()=>{const q={hero:Ze(i.get()),snakes:Ze(w.get()),held:Ze(c.get()),cinematic:Ze(t.get())};return ot({type:"snapshot",component:"Serpentine",value:q}),q},read(q){if(Object.prototype.hasOwnProperty.call(this.readable,q))return this.readable[q]();wn("Serpentine",q,"read")},actionable:{focus:(...q)=>(ot({type:"act",component:"Serpentine",action:"focus",args:q}),yn(()=>Me(...q)))},act(q,...ve){if(Object.prototype.hasOwnProperty.call(this.actionable,q))return this.actionable[q](...ve);throw ot({type:"unknown_action",component:"Serpentine",action:q}),new Error("[Clarity AI] Unknown action '"+q+"' on Serpentine. Declared: focus")},params:{focus:["id"]},docs:{focus:"── what an agent (or a person) can do ──────────────────────────────────────"},batch(q){return q(this)},forbidden:[]},Ce},"Serpentine")}/[?&]gpu\b/.test(location.search)&&ia(sa),(document.modelContext||navigator.modelContext)&&import("./webmcp-FIGU24J5.js").then(e=>e.autoWebMCP()),Pn(Xa,document.getElementById("app"));
