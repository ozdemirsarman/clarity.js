import{_aiAuditRecord as ot,_aiCall as wn,_aiCopy as Ze,_aiThrowForbidden as xn,_attr as yt,_child as Ce,_class as rt,_component as Rt,_list as Mn,_nodes as At,_onMount as En,_style as _n,_toNode as Tn,_when as wt,aiDiscover as Vt,batch as kn,computed as $e,effect as Be,getAIAuditLog as Rn,getOwner as Pn,isReactive as Pt,mount as Sn,onDispose as Xt,onMount as Fn,signal as Oe,untrack as Yt}from"./chunk-G5UCQDJK.js";var Ke={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,r){const i=Math.sin(r/2);return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=Math.cos(r/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,r){const i=n[0],t=n[1],s=n[2],a=n[3],u=r[0],l=r[1],p=r[2],m=r[3];return e[0]=i*m+a*u+t*p-s*l,e[1]=t*m+a*l+s*u-i*p,e[2]=s*m+a*p+i*l-t*u,e[3]=a*m-i*u-t*l-s*p,e},slerp(e,n,r,i){let t=r[0],s=r[1],a=r[2],u=r[3],l=n[0]*t+n[1]*s+n[2]*a+n[3]*u;l<0&&(l=-l,t=-t,s=-s,a=-a,u=-u);let p=1-i,m=i;if(l<.9995){const P=Math.acos(l),O=Math.sin(P);p=Math.sin((1-i)*P)/O,m=Math.sin(i*P)/O}const x=n[0]*p+t*m,S=n[1]*p+s*m,v=n[2]*p+a*m,y=n[3]*p+u*m,T=Math.hypot(x,S,v,y)||1;return e[0]=x/T,e[1]=S/T,e[2]=v/T,e[3]=y/T,e},look(e,n,r=[0,1,0]){let i=n[0],t=n[1],s=n[2],a=Math.hypot(i,t,s);if(a<1e-9)return e;i/=a,t/=a,s/=a;let u=r[1]*s-r[2]*t,l=r[2]*i-r[0]*s,p=r[0]*t-r[1]*i;a=Math.hypot(u,l,p),a<1e-6&&(u=1,l=0,p=0,a=1),u/=a,l/=a,p/=a;const m=t*p-s*l,x=s*u-i*p,S=i*l-t*u,v=u+x+s;if(v>0){const y=Math.sqrt(v+1)*2;e[3]=y/4,e[0]=(S-t)/y,e[1]=(i-p)/y,e[2]=(l-m)/y}else if(u>x&&u>s){const y=Math.sqrt(1+u-x-s)*2;e[3]=(S-t)/y,e[0]=y/4,e[1]=(m+l)/y,e[2]=(i+p)/y}else if(x>s){const y=Math.sqrt(1+x-u-s)*2;e[3]=(i-p)/y,e[0]=(m+l)/y,e[1]=y/4,e[2]=(t+S)/y}else{const y=Math.sqrt(1+s-u-x)*2;e[3]=(l-m)/y,e[0]=(i+p)/y,e[1]=(t+S)/y,e[2]=y/4}return e},fromEulerYXZ(e,n,r,i){const t=Math.cos(n/2),s=Math.cos(r/2),a=Math.cos(i/2),u=Math.sin(n/2),l=Math.sin(r/2),p=Math.sin(i/2);return e[0]=u*s*a+t*l*p,e[1]=t*l*a-u*s*p,e[2]=t*s*p-u*l*a,e[3]=t*s*a+u*l*p,e}},xe={create(){const e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,r){const i=n[0],t=n[1],s=n[2],a=n[3],u=n[4],l=n[5],p=n[6],m=n[7],x=n[8],S=n[9],v=n[10],y=n[11],T=n[12],P=n[13],O=n[14],G=n[15];for(let V=0;V<4;V++){const se=r[V*4],te=r[V*4+1],X=r[V*4+2],ne=r[V*4+3];e[V*4]=i*se+u*te+x*X+T*ne,e[V*4+1]=t*se+l*te+S*X+P*ne,e[V*4+2]=s*se+p*te+v*X+O*ne,e[V*4+3]=a*se+m*te+y*X+G*ne}return e},invert(e,n){const r=n[0],i=n[1],t=n[2],s=n[3],a=n[4],u=n[5],l=n[6],p=n[7],m=n[8],x=n[9],S=n[10],v=n[11],y=n[12],T=n[13],P=n[14],O=n[15],G=r*u-i*a,V=r*l-t*a,se=r*p-s*a,te=i*l-t*u,X=i*p-s*u,ne=t*p-s*l,ue=m*T-x*y,le=m*P-S*y,me=m*O-v*y,be=x*P-S*T,$=x*O-v*T,ae=S*O-v*P;let oe=G*ae-V*$+se*be+te*me-X*le+ne*ue;return oe?(oe=1/oe,e[0]=(u*ae-l*$+p*be)*oe,e[1]=(t*$-i*ae-s*be)*oe,e[2]=(T*ne-P*X+O*te)*oe,e[3]=(S*X-x*ne-v*te)*oe,e[4]=(l*me-a*ae-p*le)*oe,e[5]=(r*ae-t*me+s*le)*oe,e[6]=(P*se-y*ne-O*V)*oe,e[7]=(m*ne-S*se+v*V)*oe,e[8]=(a*$-u*me+p*ue)*oe,e[9]=(i*me-r*$-s*ue)*oe,e[10]=(y*X-T*se+O*G)*oe,e[11]=(x*se-m*X-v*G)*oe,e[12]=(u*le-a*be-l*ue)*oe,e[13]=(r*be-i*le+t*ue)*oe,e[14]=(T*V-y*te-P*G)*oe,e[15]=(m*te-x*V+S*G)*oe,e):xe.identity(e)},perspective(e,n,r,i,t){const s=1/Math.tan(n/2),a=1/(i-t);return e.fill(0),e[0]=s/r,e[5]=s,e[10]=t===1/0?-1:(t+i)*a,e[11]=-1,e[14]=t===1/0?-2*i:2*t*i*a,e},ortho(e,n,r,i,t,s,a){const u=1/(n-r),l=1/(i-t),p=1/(s-a);return e.fill(0),e[0]=-2*u,e[5]=-2*l,e[10]=2*p,e[12]=(n+r)*u,e[13]=(t+i)*l,e[14]=(a+s)*p,e[15]=1,e},compose(e,n,r,i){const t=r[0],s=r[1],a=r[2],u=r[3],l=t+t,p=s+s,m=a+a,x=t*l,S=t*p,v=t*m,y=s*p,T=s*m,P=a*m,O=u*l,G=u*p,V=u*m;return e[0]=(1-(y+P))*i[0],e[1]=(S+V)*i[0],e[2]=(v-G)*i[0],e[3]=0,e[4]=(S-V)*i[1],e[5]=(1-(x+P))*i[1],e[6]=(T+O)*i[1],e[7]=0,e[8]=(v+G)*i[2],e[9]=(T-O)*i[2],e[10]=(1-(x+y))*i[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,r,i=[0,1,0]){let t=n[0]-r[0],s=n[1]-r[1],a=n[2]-r[2],u=Math.hypot(t,s,a)||1;t/=u,s/=u,a/=u;let l=i[1]*a-i[2]*s,p=i[2]*t-i[0]*a,m=i[0]*s-i[1]*t;u=Math.hypot(l,p,m),u<1e-6&&(l=1,p=0,m=0,u=1),l/=u,p/=u,m/=u;const x=s*m-a*p,S=a*l-t*m,v=t*p-s*l;return e[0]=l,e[1]=p,e[2]=m,e[3]=0,e[4]=x,e[5]=S,e[6]=v,e[7]=0,e[8]=t,e[9]=s,e[10]=a,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,r){const i=r[0],t=r[1],s=r[2],a=n[3]*i+n[7]*t+n[11]*s+n[15]||1;return e[0]=(n[0]*i+n[4]*t+n[8]*s+n[12])/a,e[1]=(n[1]*i+n[5]*t+n[9]*s+n[13])/a,e[2]=(n[2]*i+n[6]*t+n[10]*s+n[14])/a,e}},Jt=`#version 300 es
`,Zt=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,St=0,ut=class{constructor({attributes:e={},index:n=null,count:r,instances:i,mode:t="triangles"}={}){this.id=++St,this.mode=t,this.attributes={};for(const[a,u]of Object.entries(e))this.attributes[a]={size:3,instanced:!1,dynamic:!1,version:1,...u,data:Array.isArray(u.data)?new Float32Array(u.data):u.data};this.index=n?{data:n,version:1}:null;const s=Object.values(this.attributes).find(a=>!a.instanced&&a.data);this.count=r??(n?n.length:s?s.data.length/s.size:0),this.instances=i,this._gpu=null,this._bounds=null,this._boundsOf=0,this._given=null}get bounds(){return this._given||this._measure()}_measure(){const e=this.attributes.position;if(!e||!e.data||e.instanced||e.size<3)return null;if(this._bounds&&this._boundsOf===e.version)return this._bounds;const n=e.data,r=e.size;let i=1/0,t=1/0,s=1/0,a=-1/0,u=-1/0,l=-1/0;for(let v=0;v+2<n.length;v+=r){const y=n[v],T=n[v+1],P=n[v+2];y<i&&(i=y),y>a&&(a=y),T<t&&(t=T),T>u&&(u=T),P<s&&(s=P),P>l&&(l=P)}if(i>a)return null;const p=(i+a)/2,m=(t+u)/2,x=(s+l)/2;let S=0;for(let v=0;v+2<n.length;v+=r){const y=(n[v]-p)**2+(n[v+1]-m)**2+(n[v+2]-x)**2;y>S&&(S=y)}return this._boundsOf=e.version,this._bounds={min:[i,t,s],max:[a,u,l],center:[p,m,x],radius:Math.sqrt(S)}}set bounds(e){if(!e){this._given=null;return}const n=e.center||(e.min&&e.max?[(e.min[0]+e.max[0])/2,(e.min[1]+e.max[1])/2,(e.min[2]+e.max[2])/2]:[0,0,0]),r=e.radius??(e.min&&e.max?Math.hypot(e.max[0]-e.min[0],e.max[1]-e.min[1],e.max[2]-e.min[2])/2:0);this._given={min:e.min||n.map(i=>i-r),max:e.max||n.map(i=>i+r),center:n,radius:r,given:!0}}touch(e){return this.attributes[e].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function it({vertex:e,fragment:n,uniforms:r={},defines:i={},blend:t=null,depthTest:s=!0,depthWrite:a=!0,cull:u="back",polygonOffset:l=null,colorWrite:p=!0,feedback:m=null}){const x={id:++St,vertex:e,fragment:n,uniforms:r,defines:i,blend:t,depthTest:s,depthWrite:a,cull:u,polygonOffset:l,colorWrite:p,feedback:m,_key:null};return Cn?.(x),x}var Cn=null,xt=class{constructor({width:e,height:n=e,depth:r=0,data:i,format:t=r?"r8":"rgba8",filter:s="linear",wrap:a=r?"repeat":"clamp",mipmap:u=!1,srgb:l=!1,anisotropy:p=1}){this.width=e,this.height=n,this.depth=r,this.data=i,this.format=t,this.filter=s,this.wrap=a,this.mipmap=u,this.srgb=l,this.anisotropy=p,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Qe=class{constructor(e=null,n=null){this.geometry=e,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.cull=void 0,this.bounds=null,this.skin=null,this.world=xe.create(),this._local=xe.create(),this._q=Ke.create()}add(...e){for(const n of e)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(e){const n=this.children.indexOf(e);return n>=0&&(this.children.splice(n,1),e.parent=null),this}updateWorld(e){xe.compose(this._local,this.position,this.quaternion||Ke.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),e?xe.multiply(this.world,e,this._local):this.world.set(this._local);for(const n of this.children)n.updateWorld(this.world)}},Ft=class{constructor(){this.projection=xe.create(),this.world=xe.create(),this.view=xe.create(),this.viewProjection=xe.create(),this.inverseProjection=xe.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(e=this.fov,n=this.aspect,r=this.near,i=this.far){return this.fov=e,this.aspect=n,this.near=r,this.far=i,this.isOrtho=!1,xe.perspective(this.projection,e*Math.PI/180,n,r,i),this._made=[0,e,n,r,i,this.projection[10],this.projection[14]],this._sync()}ortho(e,n,r,i,t,s){return this.isOrtho=!0,this.near=t,this.far=s,xe.ortho(this.projection,e,n,r,i,t,s),this._made=[1,e,n,r,i,t,s,this.projection[10],this.projection[14]],this._sync()}get reversedProjection(){const e=this.projection,n=this._revM??(this._revM=xe.create()),r=this._made;if(n.set(e),r&&e[10]===r[r.length-2]&&e[14]===r[r.length-1]){const i=r[0]?r[5]:r[3],t=r[0]?r[6]:r[4];n[2]=0,n[6]=0,r[0]?(n[10]=1/(t-i),n[14]=t/(t-i)):(n[10]=t===1/0?0:i/(t-i),n[14]=t===1/0?i:t*i/(t-i))}else for(let i=0;i<4;i++)n[i*4+2]=(e[i*4+3]-e[i*4+2])/2;return n}place(e,n,r){return this.position[0]=e[0],this.position[1]=e[1],this.position[2]=e[2],xe.lookAt(this.world,e,n,r),this._sync()}shift(e,n,r){return this.position[0]+=e,this.position[1]+=n,this.position[2]+=r,this.world[12]+=e,this.world[13]+=n,this.world[14]+=r,this._sync()}_sync(){return xe.invert(this.view,this.world),xe.multiply(this.viewProjection,this.projection,this.view),xe.invert(this.inverseProjection,this.projection),this._planes=null,this}sees(e){if(e.cull===!1)return!0;const n=e.geometry,r=e.bounds||n&&n.bounds;if(!r||e.cull!==!0&&!e.bounds&&!r.given&&!(e.material&&e.material.still&&!e.skin&&!n.instances))return!0;let i=this._planes;if(!i){i=this._planes=new Float32Array(24);const m=this.viewProjection;for(let x=0;x<6;x++){const S=x>>1,v=x&1?-1:1,y=m[3]+v*m[S],T=m[7]+v*m[4+S],P=m[11]+v*m[8+S],O=m[15]+v*m[12+S],G=Math.hypot(y,T,P)||1;i[x*4]=y/G,i[x*4+1]=T/G,i[x*4+2]=P/G,i[x*4+3]=O/G}}const t=e.world,s=r.center,a=t[0]*s[0]+t[4]*s[1]+t[8]*s[2]+t[12],u=t[1]*s[0]+t[5]*s[1]+t[9]*s[2]+t[13],l=t[2]*s[0]+t[6]*s[1]+t[10]*s[2]+t[14],p=r.radius*Math.sqrt(Math.max(t[0]*t[0]+t[1]*t[1]+t[2]*t[2],t[4]*t[4]+t[5]*t[5]+t[6]*t[6],t[8]*t[8]+t[9]*t[9]+t[10]*t[10]));for(let m=0;m<24;m+=4)if(i[m]*a+i[m+1]*u+i[m+2]*l+i[m+3]<-p)return!1;return!0}project(e,n=[0,0,0]){return xe.transformPoint(n,this.viewProjection,e)}ray(e,n,r=[0,0,0],i=[0,0,0]){const t=xe.invert($t,this.viewProjection),s=xe.transformPoint(en,t,[e,n,-1]),a=xe.transformPoint(tn,t,[e,n,0]),u=a[0]-s[0],l=a[1]-s[1],p=a[2]-s[2],m=Math.hypot(u,l,p)||1;return r[0]=s[0],r[1]=s[1],r[2]=s[2],i[0]=u/m,i[1]=l/m,i[2]=p/m,{origin:r,direction:i}}toGround(e,n,r=0,i=[0,0,0]){const t=xe.invert($t,this.viewProjection),s=xe.transformPoint(en,t,[e,n,-1]),a=xe.transformPoint(tn,t,[e,n,0]),u=a[1]-s[1];if(Math.abs(u)<1e-9)return null;const l=(r-s[1])/u;return l<0?null:(i[0]=s[0]+(a[0]-s[0])*l,i[1]=r,i[2]=s[2]+(a[2]-s[2])*l,i)}},$t=xe.create(),en=[0,0,0],tn=[0,0,0],Ct=null,zn=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT],depth32f:[e.DEPTH_COMPONENT32F,e.DEPTH_COMPONENT,e.FLOAT]});function Ln(e,{alpha:n=!1,antialias:r=!1,preserveDrawingBuffer:i=!1}={}){const t=e.getContext("webgl2",{alpha:n,antialias:r,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");const s=zn(t),a=h=>{throw new Error(`[clarity-gl] '${h}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},u=new Map,l={calls:0,triangles:0,programs:0,frames:0,restored:0,culled:0};let p=null,m=null,x=e.width,S=e.height,v=null,y=!1,T=!1,P=0,O=null;const G=new Set,V=new Set,se=()=>{T=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),O=t.getExtension("EXT_clip_control"),O&&typeof O.clipControlEXT!="function"&&(O=null),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};se(),e.addEventListener("webglcontextlost",h=>{h.preventDefault(),y=!0}),e.addEventListener("webglcontextrestored",()=>{se(),P++,u.clear(),l.programs=0,l.restored++,v=null,p=null;for(const h in ce)ce[h]=void 0;for(const h of G)h._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,x,S),y=!1;for(const h of V)try{h()}catch(A){console.error("[clarity-gl] onRestore:",A)}});function te(h,A,Y,Z){const b=t.createShader(h);if(t.shaderSource(b,A),t.compileShader(b),!t.getShaderParameter(b,t.COMPILE_STATUS)){const I=t.getShaderInfoLog(b)||"",o=+(I.match(/ERROR: \d+:(\d+)/)||[])[1],d=A.split(`
`),c=o?d.slice(Math.max(0,o-3),o+2).map((f,F)=>`${Math.max(1,o-2)+F}: ${f}`).join(`
`):"";throw t.deleteShader(b),Object.assign(new Error(`[clarity-gl] ${Y} shader did not compile
${I}
${c}`),{shader:{backend:"webgl2",stage:Y,log:I,line:o,source:A,material:Z}})}return b}function X(h){h._key||(h._key=Object.entries(h.defines).map(([d,c])=>`#define ${d} ${c}
`).join("")+"\0"+h.vertex+"\0"+h.fragment+(h.feedback?"\0"+Object.keys(h.feedback).join():""));let A=u.get(h._key);if(A)return A;const Y=Object.entries(h.defines).map(([d,c])=>`#define ${d} ${c}
`).join(""),Z=te(t.VERTEX_SHADER,Jt+Y+Zt+h.vertex,"vertex",h),b=te(t.FRAGMENT_SHADER,Jt+Y+Zt+h.fragment,"fragment",h),I=t.createProgram();if(t.attachShader(I,Z),t.attachShader(I,b),h.feedback&&t.transformFeedbackVaryings(I,Object.keys(h.feedback),t.SEPARATE_ATTRIBS),t.linkProgram(I),t.deleteShader(Z),t.deleteShader(b),!t.getProgramParameter(I,t.LINK_STATUS)){const d=t.getProgramInfoLog(I)||"";throw Object.assign(new Error(`[clarity-gl] program did not link
`+d),{shader:{backend:"webgl2",stage:"link",log:d,material:h}})}A={id:++St,handle:I,uniforms:[],attributes:[],builtin:{}};let o=0;for(let d=0,c=t.getProgramParameter(I,t.ACTIVE_UNIFORMS);d<c;d++){const f=t.getActiveUniform(I,d),F=f.name.replace(/\[0\]$/,""),M=t.getUniformLocation(I,f.name),B=f.type;let C,g=null;if(B===t.SAMPLER_2D||B===t.SAMPLER_2D_SHADOW||B===t.SAMPLER_3D||B===t.SAMPLER_CUBE)g={unit:o++,target:B===t.SAMPLER_3D?t.TEXTURE_3D:B===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(B===t.FLOAT)C=f.size>1?k=>t.uniform1fv(M,k):k=>t.uniform1f(M,k);else if(B===t.FLOAT_VEC2)C=k=>t.uniform2fv(M,k);else if(B===t.FLOAT_VEC3)C=k=>t.uniform3fv(M,k);else if(B===t.FLOAT_VEC4)C=k=>t.uniform4fv(M,k);else if(B===t.FLOAT_MAT4)C=k=>t.uniformMatrix4fv(M,!1,k);else if(B===t.FLOAT_MAT3)C=k=>t.uniformMatrix3fv(M,!1,k);else if(B===t.INT||B===t.BOOL)C=k=>t.uniform1i(M,k);else if(B===t.INT_VEC2)C=k=>t.uniform2iv(M,k);else continue;const E={name:F,loc:M,set:C,sampler:g};F==="modelMatrix"||F==="viewMatrix"||F==="projectionMatrix"||F==="cameraPosition"||F==="tBones"?A.builtin[F]=E:A.uniforms.push(E)}for(let d=0,c=t.getProgramParameter(I,t.ACTIVE_ATTRIBUTES);d<c;d++){const f=t.getActiveAttrib(I,d);f.name.startsWith("gl_")||A.attributes.push({name:f.name,loc:t.getAttribLocation(I,f.name),columns:f.type===t.FLOAT_MAT4?4:1})}return u.set(h._key,A),l.programs++,A}function ne(h){if(h._gpu&&h._gpu.gl===t&&h._gpu.gen===P)return h._gpu;const A=new Map,Y=new Map,Z=new Map;let b=null,I=0,o=0;return h._gpu={vaos:Y,gl:t,gen:P,lookups:Z,buffer(d){const c=h.attributes[d];if(c.shared)return ne(c.shared[0]).buffer(c.shared[1]);let f=A.get(d);return f||(f={handle:t.createBuffer(),version:0},A.set(d,f)),f.version!==c.version&&(t.bindBuffer(t.ARRAY_BUFFER,f.handle),f.version===0||f.bytes!==c.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,c.data,c.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),f.bytes=c.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,c.data),f.version=c.version),f.handle},index(){return h.index?(b||(b=t.createBuffer()),I!==h.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,b),t.bufferData(t.ELEMENT_ARRAY_BUFFER,h.index.data,t.STATIC_DRAW),I=h.index.version,o=h.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),o):0},get indexBuf(){return b},free(){for(const d of A.values())t.deleteBuffer(d.handle);for(const d of Y.values())t.deleteVertexArray(d);b&&t.deleteBuffer(b);for(const d of Z.values())d.dispose()}}}function ue(h,A){const Y=ne(h);let Z=Y.vaos.get(A.id);const b=!Z;b&&(Z=t.createVertexArray(),Y.vaos.set(A.id,Z)),t.bindVertexArray(Z);for(const o of A.attributes){const d=h.attributes[o.name];if(!d){if(o.columns===4)for(let M=0;M<4;M++)t.vertexAttrib4f(o.loc+M,M===0?1:0,M===1?1:0,M===2?1:0,M===3?1:0);else{const M=o.name==="color"||o.name==="instanceColor"?1:0;t.vertexAttrib4f(o.loc,M,M,M,o.name==="skinWeight"?0:1)}continue}const c=Y.buffer(o.name);if(!b)continue;t.bindBuffer(t.ARRAY_BUFFER,c);const f=d.size/o.columns,F=o.columns>1?d.size*4:0;for(let M=0;M<o.columns;M++)t.enableVertexAttribArray(o.loc+M),t.vertexAttribPointer(o.loc+M,f,t.FLOAT,!1,F,M*f*4),t.vertexAttribDivisor(o.loc+M,d.instanced?1:0)}const I=Y.index();return b&&h.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,Y.indexBuf),I}const le=(h,A,Y,Z,b=1)=>{const I=A==="nearest"?t.NEAREST:t.LINEAR,o=Y==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;if(b>1&&Z&&A!=="nearest"){const d=t.getExtension("EXT_texture_filter_anisotropic");d&&t.texParameterf(h,d.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(b,t.getParameter(d.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1))}t.texParameteri(h,t.TEXTURE_MIN_FILTER,Z?t.LINEAR_MIPMAP_LINEAR:I),t.texParameteri(h,t.TEXTURE_MAG_FILTER,I),t.texParameteri(h,t.TEXTURE_WRAP_S,o),t.texParameteri(h,t.TEXTURE_WRAP_T,o),h===t.TEXTURE_3D&&t.texParameteri(h,t.TEXTURE_WRAP_R,o)};function me({width:h,height:A,data:Y=null,format:Z="rgba8",filter:b="linear",wrap:I="clamp",compare:o=!1,mipmap:d=!1,srgb:c=!1,anisotropy:f=1}){const F=Ct&&Ct.formats[Z],[M,B,C]=F?[]:s[Z]||a(Z);let g=Y;const E={tex:null,target:t.TEXTURE_2D,width:h,height:A,update(k){if(g=k,F){t.deleteTexture(E.tex),E._make();return}t.bindTexture(t.TEXTURE_2D,E.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,h,A,B,C,k),d&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(E.tex),G.delete(E)},_make(){if(E.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,E.tex),F){Ct.upload(t,F,{width:h,height:A,format:Z,srgb:c,levels:Array.isArray(g)?g:[g]}),le(t.TEXTURE_2D,b,I,Array.isArray(g)&&g.length>1,f);return}t.texImage2D(t.TEXTURE_2D,0,M,h,A,0,B,C,g),d&&t.generateMipmap(t.TEXTURE_2D),le(t.TEXTURE_2D,(Z==="depth"||Z==="depth32f")&&!o?"nearest":b,I,d,f),o&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return E._make(),G.add(E),E}function be({size:h,width:A=h,height:Y=h,depth:Z=h,data:b,filter:I="linear",wrap:o="repeat",format:d="r8"}){const[c,f,F]=s[d];let M=b;const B={tex:null,target:t.TEXTURE_3D,width:A,height:Y,depth:Z,update(C){M=C,t.bindTexture(t.TEXTURE_3D,B.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,A,Y,Z,f,F,C)},dispose(){t.deleteTexture(B.tex),G.delete(B)},_make(){B.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,B.tex),t.texImage3D(t.TEXTURE_3D,0,c,A,Y,Z,0,f,F,M),le(t.TEXTURE_3D,I,o)}};return B._make(),G.add(B),B}function $(h){let A=h._gpu;return!A||A.gl!==t?(A=h._gpu=h.depth?be({width:h.width,height:h.height,depth:h.depth,data:h.data,filter:h.filter,wrap:h.wrap,format:h.format}):me(h),A.version=h.version,A.gl=t):A.version!==h.version&&(A.update(h.data),A.version=h.version),A}function ae(h,A,{format:Y="rgba16f",depth:Z=!1,samples:b=0,filter:I="linear",wrap:o="clamp",reversed:d=!1}={}){h=Math.max(1,h|0),A=Math.max(1,A|0),Y==="rgba16f"&&!T&&(Y="rgba8");const c=Z==="shadow",f=!!(d&&Z&&!c&&O),F=f?t.DEPTH_COMPONENT32F:t.DEPTH_COMPONENT24;let M=[];const B={width:h,height:A,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,reversed:f,dispose(){M.forEach(C=>C()),M=[],B.texture?.dispose(),B.depthTexture?.dispose(),G.delete(B)},_make(){const C=t.createFramebuffer();if(M=[()=>t.deleteFramebuffer(C)],B.fbo=B.draw=C,B.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,C),c?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,B.texture.tex,0),B.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,B.depthTexture.tex,0);else if(Z){const g=t.createRenderbuffer();M.push(()=>t.deleteRenderbuffer(g)),t.bindRenderbuffer(t.RENDERBUFFER,g),t.renderbufferStorage(t.RENDERBUFFER,F,h,A),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,g)}if(b>0&&!c){const g=t.createFramebuffer(),E=t.createRenderbuffer(),k=Math.min(b,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,g),t.bindRenderbuffer(t.RENDERBUFFER,E),t.renderbufferStorageMultisample(t.RENDERBUFFER,k,s[Y][0],h,A),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,E);let w=null;Z&&(w=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,w),t.renderbufferStorageMultisample(t.RENDERBUFFER,k,F,h,A),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,w)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(B.draw=g,B.resolveBits=t.COLOR_BUFFER_BIT|(Z==="texture"?t.DEPTH_BUFFER_BIT:0),M.push(()=>{t.deleteFramebuffer(g),t.deleteRenderbuffer(E),w&&t.deleteRenderbuffer(w)})):(t.deleteFramebuffer(g),t.deleteRenderbuffer(E),w&&t.deleteRenderbuffer(w))}t.bindFramebuffer(t.FRAMEBUFFER,p?p.draw:null)}};return c||(B.texture=me({width:h,height:A,format:Y,filter:I,wrap:o})),(Z==="texture"||c)&&(B.depthTexture=me({width:h,height:A,format:f?"depth32f":"depth",compare:c,filter:c?"linear":"nearest"})),B._make(),G.add(B),B}function oe(h){!h||h.draw===h.fbo||!h.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,h.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,h.fbo),t.blitFramebuffer(0,0,h.width,h.height,0,0,h.width,h.height,h.resolveBits,t.NEAREST),h.dirty=!1)}function pe(h=null){h!==p&&oe(p),p=h,t.bindFramebuffer(t.FRAMEBUFFER,h?h.draw:m?m.fbo:null),!h&&m?J(m.x,m.y,m.width,m.height):(t.viewport(0,0,h?h.width:x,h?h.height:S),t.disable(t.SCISSOR_TEST)),h&&(h.dirty=!0)}const J=(h,A,Y,Z)=>{t.viewport(h,A,Y,Z),t.enable(t.SCISSOR_TEST),t.scissor(h,A,Y,Z)};function he(h,A,Y,Z){if(h===void 0){!p&&m?J(m.x,m.y,m.width,m.height):(t.viewport(0,0,p?p.width:x,p?p.height:S),t.disable(t.SCISSOR_TEST));return}J(h,A,Y,Z)}function Ae(h=0,A=0,Y=0,Z=1,b=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(h,A,Y,Z),b&&t.clearDepth(p&&p.reversed?0:1),t.clear(t.COLOR_BUFFER_BIT|(b?t.DEPTH_BUFFER_BIT:0)),ce.depthWrite=!0,ce.colorWrite=!0}const ce={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0,reversed:!1,offsetSign:1};function ie(h){ce.blend!==h.blend&&(ce.blend=h.blend,h.blend?(t.enable(t.BLEND),h.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),ce.depthTest!==h.depthTest&&(ce.depthTest=h.depthTest,h.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(ce.reversed?t.GEQUAL:t.LEQUAL)),ce.depthWrite!==h.depthWrite&&(ce.depthWrite=h.depthWrite,t.depthMask(h.depthWrite)),ce.colorWrite!==h.colorWrite&&(ce.colorWrite=h.colorWrite,t.colorMask(h.colorWrite,h.colorWrite,h.colorWrite,h.colorWrite)),ce.cull!==h.cull&&(ce.cull=h.cull,h.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(h.cull==="front"?t.FRONT:t.BACK)));const A=h.polygonOffset,Y=A&&ce.reversed?-1:1;(ce.offset!==A||ce.offsetSign!==Y)&&(ce.offset=A,ce.offsetSign=Y,A?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(A[0]*Y,A[1]*Y)):t.disable(t.POLYGON_OFFSET_FILL))}function fe(h,A){for(const Y of h.uniforms){const Z=A[Y.name];if(!Z)continue;const b=typeof Z=="function"?Z():Z.peek?Z.peek():Z.value;Y.sampler?(t.activeTexture(t.TEXTURE0+Y.sampler.unit),t.bindTexture(Y.sampler.target,b?b.tex||$(b).tex:null),t.uniform1i(Y.loc,Y.sampler.unit)):b!=null&&Y.set(b)}}function Ee(h,A){const Y=ue(h,A),Z=h.count,b=h.mode==="lines"?t.LINES:h.mode==="points"?t.POINTS:t.TRIANGLES;if(h.instances!==void 0){if(h.instances<=0)return;h.index?t.drawElementsInstanced(b,Z,Y,0,h.instances):t.drawArraysInstanced(b,0,Z,h.instances),b===t.TRIANGLES&&(l.triangles+=Z/3*h.instances)}else h.index?t.drawElements(b,Z,Y,0):t.drawArrays(b,0,Z),b===t.TRIANGLES&&(l.triangles+=Z/3);l.calls++}let _e=null,we=0;function Re(h,A){A&&A._stamp!==we&&(A._stamp=we,A.update()),_e??(_e=new xt({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+h.sampler.unit),t.bindTexture(t.TEXTURE_2D,$(A?A.texture:_e).tex),t.uniform1i(h.loc,h.sampler.unit)}const Te=[];function Ne(h){if(h.visible){h.geometry&&h.material&&Te.push(h);for(const A of h.children)Ne(A)}}function Me(h){ce.reversed!==h&&(ce.reversed=h,O&&O.clipControlEXT(O.LOWER_LEFT_EXT,h?O.ZERO_TO_ONE_EXT:O.NEGATIVE_ONE_TO_ONE_EXT),t.depthFunc(h?t.GEQUAL:t.LEQUAL))}function De(h,A,{override:Y=null,layers:Z=1}={}){if(y)return;const b=!!(p&&p.reversed);Me(b);const I=b&&A.reversedProjection||A.projection;h.updateWorld(null),we++,Te.length=0,Ne(h),Te.sort((o,d)=>!!o.material.blend-!!d.material.blend||o.order-d.order);for(const o of Te){if(!(o.layers&Z))continue;if(A.sees&&!A.sees(o)){l.culled++;continue}const d=Y||o.material,c=X(d);v!==c&&(t.useProgram(c.handle),v=c),ie(d);const f=c.builtin;f.modelMatrix&&f.modelMatrix.set(o.world),f.viewMatrix&&f.viewMatrix.set(A.view),f.projectionMatrix&&f.projectionMatrix.set(I),f.cameraPosition&&f.cameraPosition.set(A.position),f.tBones&&Re(f.tBones,o.skin),fe(c,d.uniforms),Ee(o.geometry,c)}t.bindVertexArray(null)}function ke(h,A){if(y)return;const Y=X(A);v!==Y&&(t.useProgram(Y.handle),v=Y),Me(!!(p&&p.reversed)),ie(A),Y.builtin.tBones&&Re(Y.builtin.tBones,null),fe(Y,A.uniforms),Ee(h,Y),t.bindVertexArray(null)}return{backend:"webgl2",gl:t,canvas:e,stats:l,texture:me,texture3D:be,target:ae,setTarget:pe,viewport:he,clear:Ae,render:De,draw:ke,program:X,get floatTargets(){return T},get reversedDepth(){return!!O},flush(){},_k:{use(h){const A=X(h);return v!==A&&(t.useProgram(A.handle),v=A),fe(A,h.uniforms),A},bind:ue,gpu:ne},get lost(){return y},onRestore(h){return V.add(h),()=>V.delete(h)},setSize(h,A){x=e.width=Math.max(1,Math.round(h)),S=e.height=Math.max(1,Math.round(A)),p||t.viewport(0,0,x,S)},get width(){return m?m.width:x},get height(){return m?m.height:S},screen(h=null){m=h,p||pe(null)},dispose(){for(const h of u.values())t.deleteProgram(h.handle);u.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function Nn(e,n,r=10,{top:i=e,open:t=!1}={}){const s=n/2,a=[];for(let u=0;u<r;u++){const l=u/r*Math.PI*2,p=(u+1)/r*Math.PI*2,m=Math.sin(l),x=Math.cos(l),S=Math.sin(p),v=Math.cos(p),y=m*e,T=x*e,P=S*e,O=v*e,G=m*i,V=x*i,se=S*i,te=v*i;e>0&&a.push(y,-s,T,P,-s,O,se,s,te),i>0&&a.push(y,-s,T,se,s,te,G,s,V),!t&&(i>0&&a.push(0,s,0,G,s,V,se,s,te),e>0&&a.push(0,-s,0,P,-s,O,y,-s,T))}return a}function Dn(e=1,n=2){const r=(1+Math.sqrt(5))/2,i=[],t=n+1,s=[[-1,r,0],[1,r,0],[-1,-r,0],[1,-r,0],[0,-1,r],[0,1,r],[0,-1,-r],[0,1,-r],[r,0,-1],[r,0,1],[-r,0,-1],[-r,0,1]],a=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],u=(p,m,x)=>[p[0]+(m[0]-p[0])*x,p[1]+(m[1]-p[1])*x,p[2]+(m[2]-p[2])*x],l=p=>{const m=e/Math.hypot(p[0],p[1],p[2]);i.push(p[0]*m,p[1]*m,p[2]*m)};for(let p=0;p<a.length;p+=3){const m=s[a[p]],x=s[a[p+1]],S=s[a[p+2]],v=[];for(let y=0;y<=t;y++){const T=u(m,S,y/t),P=u(x,S,y/t),O=t-y,G=[];for(let V=0;V<=O;V++)G.push(O===0?T:u(T,P,V/O));v.push(G)}for(let y=0;y<t;y++)for(let T=0;T<2*(t-y)-1;T++){const P=T>>1;T%2===0?(l(v[y][P+1]),l(v[y+1][P]),l(v[y][P])):(l(v[y][P+1]),l(v[y+1][P+1]),l(v[y+1][P]))}}return i}function Bn(e,n){const r=Math.cos(n),i=Math.sin(n);for(let t=0;t<e.length;t+=3){const s=e[t],a=e[t+1];e[t]=s*r-a*i,e[t+1]=s*i+a*r}return e}function On(e,n=0){const r=e.length/3,i=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let u=0;u<e.length;u+=9){const l=e[u+3]-e[u],p=e[u+4]-e[u+1],m=e[u+5]-e[u+2],x=e[u+6]-e[u],S=e[u+7]-e[u+1],v=e[u+8]-e[u+2];t[u/3]=p*v-m*S,t[u/3+1]=m*x-l*v,t[u/3+2]=l*S-p*x}if(n<=0){for(let u=0;u<r;u++){const l=Math.floor(u/3)*3,p=Math.hypot(t[l],t[l+1],t[l+2])||1;i[u*3]=t[l]/p,i[u*3+1]=t[l+1]/p,i[u*3+2]=t[l+2]/p}return i}const s=Math.cos(n*Math.PI/180),a=new Map;for(let u=0;u<r;u++){const l=Math.round(e[u*3]*1e4)+","+Math.round(e[u*3+1]*1e4)+","+Math.round(e[u*3+2]*1e4),p=a.get(l);p?p.push(u):a.set(l,[u])}for(const u of a.values())for(const l of u){const p=Math.floor(l/3)*3,m=Math.hypot(t[p],t[p+1],t[p+2])||1;let x=0,S=0,v=0;for(const T of u){const P=Math.floor(T/3)*3,O=Math.hypot(t[P],t[P+1],t[P+2]);O>0&&(t[p]*t[P]+t[p+1]*t[P+1]+t[p+2]*t[P+2])/(m*O)>=s&&(x+=t[P],S+=t[P+1],v+=t[P+2])}const y=Math.hypot(x,S,v)||1;i[l*3]=x/y,i[l*3+1]=S/y,i[l*3+2]=v/y}return i}var In=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,nn=null,Un=()=>nn||(nn=new ut({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function zt(e,n={},{defines:r={},blend:i=null}={}){const t=it({vertex:In,fragment:e,uniforms:n,defines:r,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(s,a=null){s.setTarget(a),s.draw(Un(),t)}}}var je=8,an=6;function Lt(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let r=e.replace("#","");r.length===3&&(r=r[0]+r[0]+r[1]+r[1]+r[2]+r[2]),n=parseInt(r,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function We(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Lt(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function Hn(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):Lt(e)}function Gn(){const e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:new Float32Array(64)},uSunTile:{value:new Float32Array([0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1])},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(je*4)},uPointLight:{value:new Float32Array(je*4)},uPointDir:{value:new Float32Array(je*4).fill(-2)},uPointCone:{value:new Float32Array(je*4)},uLampVP:{value:new Float32Array(an*16)},uLampTile:{value:new Float32Array(an*4)},tLampShadow:{value:null},uLampMap:{value:1},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}};let n=null,r=[0,0,0],i=[0,0,0],t=[0,0,0],s=null,a=null,u=[5,10,5],l=[0,0,0];const p=()=>{for(let v=0;v<3;v++)e.uSkyLight.value[v]=i[v]+r[v],e.uGroundLight.value[v]=t[v]+r[v]},m=Array.from({length:je},()=>({on:!1,cone:!1,position:[0,0,0],dir:[0,-1,0],angle:0,reach:0})),x=v=>((!a||a.of!==v)&&(a?.tex.dispose(),a={of:v,tex:v.texture({width:1,height:1,format:"depth",compare:!0})}),a.tex),S={uniforms:e,_lit:[],_env:null,_owned:new Set,_lamps:m,_lampless(v){const y=e.uPointCone.value;for(let T=0;T<je;T++)y[T*4+1]=y[T*4+2]=0;return e.tLampShadow.value=x(v),S},sky(v="#ffffff",y="#000000",T=1){return i=We(v).map(P=>P*T),t=We(y).map(P=>P*T),p(),S},ambient(v="#ffffff",y=0){return r=We(v).map(T=>T*y),p(),S},sun(v=[5,10,5],y="#ffffff",T=1,P=[0,0,0]){const O=[v[0]-P[0],v[1]-P[1],v[2]-P[2]],G=Math.hypot(O[0],O[1],O[2])||1,V=We(y);return e.uSunDir.value=[O[0]/G,O[1]/G,O[2]/G],e.uSunLight.value=[V[0]*T,V[1]*T,V[2]*T],u=[v[0],v[1],v[2]],l=[P[0],P[1],P[2]],S},point(v,y,T="#ffffff",P=1,O=0,G=2){if(v<0||v>=je)return S;const V=We(T);e.uPointPos.value.set([y[0],y[1],y[2],O],v*4),e.uPointLight.value.set([V[0]*P,V[1]*P,V[2]*P,G],v*4),e.uPointDir.value[v*4+3]=-2;const se=m[v];return se.on=P>0,se.cone=!1,se.reach=O,se.position[0]=y[0],se.position[1]=y[1],se.position[2]=y[2],S},spot(v,y,T=[0,0,0],P="#ffffff",O=1,{angle:G=30,penumbra:V=.2,reach:se=0,decay:te=2}={}){if(v<0||v>=je)return S;S.point(v,y,P,O,se,te);const X=[T[0]-y[0],T[1]-y[1],T[2]-y[2]],ne=Math.hypot(X[0],X[1],X[2])||1,ue=Math.min(89,Math.max(1,G))*Math.PI/180,le=Math.cos(ue),me=Math.max(le+1e-4,Math.cos(ue*(1-Math.min(1,Math.max(0,V)))));e.uPointDir.value.set([X[0]/ne,X[1]/ne,X[2]/ne,le],v*4),e.uPointCone.value[v*4]=me;const be=m[v];return be.cone=!0,be.angle=ue*180/Math.PI,be.dir[0]=X[0]/ne,be.dir[1]=X[1]/ne,be.dir[2]=X[2]/ne,S},fog(v,{near:y=0,far:T=0,density:P=0}={}){return n=v??null,e.uFog.value=v==null?[0,0,0]:[y,T,P],S.toScreen(e.uScreen.value>.5)},castShadows(v,y,{size:T=1024,extent:P=10,near:O=.5,far:G=200,layers:V=2,bias:se=.04}={}){(!s||s.size!==T||s.of!==v)&&(s?.target.dispose(),s={size:T,of:v,target:v.target(T,T,{depth:"shadow"}),camera:new Ft,depth:Wn()});const te=e.uSunDir.value,X=s.camera,ne=Math.hypot(u[0]-l[0],u[1]-l[1],u[2]-l[2])||20;return X.ortho(-P,P,-P,P,O,G),X.place([l[0]+te[0]*ne,l[1]+te[1]*ne,l[2]+te[2]*ne],l,Math.abs(te[1])>.99?[0,0,1]:[0,1,0]),v.setTarget(s.target),v.clear(0,0,0,0),v.render(y,X,{override:s.depth,layers:V}),e.uSunVP.value.set(X.viewProjection,0),e.uSunTile.value.set([0,0,1,1],0),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/T,se],e.tLampShadow.value||S._lampless(v),S},noShadows(v){const y=a&&a.tex;return e.tSunShadow.value=x(v),e.uSunShadow.value=[0,0,0],(!e.tLampShadow.value||e.tLampShadow.value===y)&&S._lampless(v),S},dispose(){s?.target.dispose(),a?.tex.dispose(),s=a=null;for(const v of[...S._owned])v.dispose();S._owned.clear()},toScreen(v){return e.uScreen.value=v?1:0,n!=null&&(e.uFogColor.value=v?Hn(n):We(n)),S}};return S}var Qn=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,jn=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${Qn}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,Wn=()=>it({vertex:jn,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]}),qn=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16),Kn=e=>typeof globalThis.cancelAnimationFrame=="function"?globalThis.cancelAnimationFrame(e):clearTimeout(e),Vn=.1,qe=[],Mt=new Set,st=Oe(!!globalThis.__clarityCheck),et=null,ft=0,dt=0,Nt=1,Dt=!1,vt=null,Bt=0;function Ot(e){if(!qe.length)return;const n=qe.slice();kn(()=>{for(const r of n)if(!r.dead)try{r.fn(e,dt)}catch(i){console.error("[Clarity frame]",i)}})}function It(e,n){for(const r of[...Mt])try{r.render(e,n)}catch(i){console.error("[Clarity renderer]",i)}}function on(){if(Dt||qe.length&&!st.peek())return!0;for(const e of Mt)if(e.needsFrame&&e.needsFrame())return!0;return!1}function ht(){if(et!=null)return;if(!vt){et=qn(rn);return}const e=Bt;et=-1,vt(n=>{e===Bt&&rn(n)})}function rn(e){et=null;const n=ft?Math.max(0,(e-ft)/1e3):0;ft=e,Dt=!1;const r=st.peek(),i=r?0:Math.min(n,Vn)*Nt;r||(dt+=i,Ot(i)),It(i,!r&&qe.length>0),on()?ht():ft=0}function Xn(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");const r={fn:e,priority:Number(n.priority)||0,dead:!1};let i=qe.findIndex(s=>s.priority>r.priority);i<0&&(i=qe.length),qe.splice(i,0,r);const t=()=>{if(r.dead)return;r.dead=!0;const s=qe.indexOf(r);s>=0&&qe.splice(s,1)};return Pn()&&Xt(t),ht(),t}var Ve={get paused(){return st.get()},pause(){st.set(!0)},resume(){st.peek()&&(st.set(!1),ft=0,ht())},toggle(){st.peek()?Ve.resume():Ve.pause()},get timeScale(){return Nt},set timeScale(e){const n=Number(e);Nt=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return dt},set elapsed(e){const n=Number(e);Number.isFinite(n)&&n>=0&&(dt=n)},get running(){return et!=null},get callbacks(){return qe.length},step(e=1/60){const n=Math.max(0,Number(e)||0);dt+=n,Ot(n),It(n,qe.length>0)},advance(e,n=1/60){const r=Math.max(1e-4,Number(n)||.016666666666666666);let i=Math.max(0,Number(e)||0),t=0;for(;i>1e-9&&t<1e6;){const s=Math.min(r,i);dt+=s,Ot(s),i-=s,t++}return It(0,qe.length>0),t},request(){Dt=!0,ht()},drive(e){et!=null&&!vt&&Kn(et),Bt++,et=null,ft=0,vt=typeof e=="function"?e:null,on()&&ht()},get driven(){return vt!=null}};function Yn(e){return Mt.add(e),ht(),()=>{Mt.delete(e)}}var Ut="clarity-gl",gt=2,sn=e=>Pt(e)||typeof e=="function",ze=e=>Pt(e)?e.get():typeof e=="function"?e():e;function Le(e,n,r,i){n!==void 0&&(sn(n)?Be(()=>{const t=ze(n);Yt(()=>r(t)),e.__glctx?.invalidate(e,i)}):r(n))}function Ue(e){return Pt(e)&&(e=e.peek()),typeof e=="function"?e:null}var tt=(e,n=0)=>{const r=Number(e);return Number.isFinite(r)?r:n};function Jn(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=tt(n[0]),e[1]=tt(n[1]),e[2]=tt(n[2]);return}"x"in n&&(e[0]=tt(n.x)),"y"in n&&(e[1]=tt(n.y)),"z"in n&&(e[2]=tt(n.z))}}function Zn(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function ln(e){const n=e.__glnode;if(!n||e.__glkind==="scene")return;const r=Zn(e);if(!r){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==r.__glnode&&r.__glnode.add(n),e.__glparent=r.__glnode,e.__glctx=r.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate(e,"added")}function cn(e){const n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(e,"removed"),e.__glparent=null,e.__glctx=null)}var un=!1;function fn(e,n){!un&&typeof customElements<"u"&&(customElements.get(Ut)||customElements.define(Ut,class extends HTMLElement{connectedCallback(){ln(this)}disconnectedCallback(){cn(this)}}),un=!0);const r=document.createElement(Ut);return r.setAttribute("data-kind",e),r.style.display="none",r.__glnode=n,r.__glkind=e,n.kind??(n.kind=e),n._el=r,r}function dn(e,n){const r=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],i=Tn(r);i&&e.appendChild(i)}var $n=/^(position|rotation|scale)-([xyz])$/,ea=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|focus|blur|key(?:down|up))$/i;function ta(e,n,r){const i=fn(e,n);Le(i,r.name,s=>{n.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",n.name)});for(const s of["position","rotation","scale"])r[s]!==void 0&&Le(i,r[s],a=>Jn(n[s],a),s);for(const s of Object.keys(r)){const a=$n.exec(s),u=!a&&ea.exec(s),l=u&&Ue(r[s]);if(a)Le(i,r[s],p=>{n[a[1]]["xyz".indexOf(a[2])]=tt(p)},s);else if(l){const p=u[1].toLowerCase().replace("double","dbl");(n.on??(n.on={}))[p]=l,/^(focus|blur|key)/.test(p)||(i.__glon=!0)}}for(const s of["label","role","focusable","aria"])r[s]!==void 0&&Le(i,r[s],a=>{(n.a11y??(n.a11y={}))[s]=a});Le(i,r.pickable,s=>{n.pickable=s!==!1}),Le(i,r.visible,s=>{n.visible=s!==!1},"visible"),Le(i,r.castShadow,s=>{n.layers=s?n.layers|gt:n.layers&~gt}),Le(i,r.renderOrder,s=>{n.order=tt(s)}),r.bake!==void 0&&Le(i,r.bake,s=>{n.bake=s!==!1});const t=r.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),i}function na(e={}){return Rt(()=>{const n=ta("primitive",ze(e.object)??new Qe,{...e,object:void 0});return sn(e.object)&&Le(n,e.object,r=>{const i=r??new Qe;if(n.__glnode===i)return;const t=n.isConnected&&n.__glparent;t&&cn(n),n.__glon&&(i.on=n.__glnode.on),n.__glnode=i,t&&ln(n)}),dn(n,e.children),n},"Primitive")}var hn=null,aa="in vec2 position; out vec2 vUv; void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }",oa="in vec2 vUv; out vec4 o; uniform sampler2D tMap; void main() { o = texture(tMap, vUv); }",Ht=globalThis.__clarityCheck;function ra(e){hn=typeof e=="function"?e:null}var ia=(e,n)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-TK66E3JT.js").then(r=>r.webgpu(e,n)):null,mn=()=>import(import.meta.url).catch(()=>null),pn=new WeakMap;function sa(e={}){return Rt(()=>{const n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+ze(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";const r=document.createElement("canvas");r.style.display="block",r.style.width="100%",r.style.height="100%",r.style.outline="none",n.appendChild(r);const i=new Ft,t=ze(e.camera)||{};i.perspective(t.fov??50,1,t.near??.1,t.far??1e3);const s=e.root||new Qe,a=ze(e.lights)||Gn(),u=ze(e.quality);let l=null,p=null,m=!1,x=!0,S=0,v=null,y=null,T=[0,0,0],P=!1,O=null,G=!1,V=null,se=null,te=!1;const X=new Set;let ne=[],ue=[],le=null,me=null;const be=[],$=(b="invalidate()",I)=>{let o=0;for(;o<ne.length&&(ne[o]!==b||ne[o+1]!==I);)o+=3;o<36&&(ne[o]=b,ne[o+1]=I,ne[o+2]=(ne[o+2]||0)+1)};let ae=null;const oe=()=>{if(ae){const b=ae;ae=null,J.invalidate(b[0],b[1])}},pe=(b,I)=>(b&&b.__glkind?b.__glkind+(b.__glnode&&b.__glnode.name?' "'+b.__glnode.name+'"':""):String(b))+(I?": "+I:""),J={canvas:r,el:n,camera:i,scene:s,lights:a,get name(){return ze(e.name)??""},quality:u,get renderer(){return l},get backend(){return l?l.backend:null},get effects(){return p},get renders(){return S},get stats(){return l?l.stats:null},invalidate(b,I){x=!0,$(b,I),l&&Ve.request()},render(){l&&($("render()"),Y(0))},get why(){const b=[];for(let I=0;I<ue.length;I+=3)b.push(pe(ue[I],ue[I+1])+(ue[I+2]>1?" ×"+ue[I+2]:""));return b},watch(b){return(le??(le=new Set)).add(b),()=>le.delete(b)},screenshot(b="image/png",I){return J.render(),l?r.toDataURL(b,I):""},inspect:()=>mn().then(b=>b&&b.inspectScene?b.inspectScene(J):null),announce(b,I){V?V.announce(b,I):se=[b,I]},get a11y(){return V}};n.__glscene=J,pn.set(J,{parts:{api:J,clock:Ve,lightNodes:X,lights:a,lamps:je},tools:null,live:null});const he={clock:Ve,pinned:ze(e.backend)===!1,without:!1};Ht?.scene?.(J,he);const Ae=new Set,ce={lights:a,camera:i,canvas:r,invalidate:J.invalidate,beforeRender(b){return Ae.add(b),()=>Ae.delete(b)},later(b,I){Ve.paused?ae=[b,I]:J.invalidate(b,I)},xr(b){me?b(me):e.xr&&be.push(b)},_attached(b){b.__glon&&!e.events&&!e.xr&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),b.__glnode.a11y&&b.__glkind!=="text"&&!e.a11y&&!n.__glwarned&&(n.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),ie(b.__glnode,I=>{I.light&&X.add(I)})},_detached(b){ie(b.__glnode,I=>X.delete(I))}},ie=(b,I)=>{I(b);for(const o of b.children)ie(o,I)},fe=fn("scene",s);fe.__glctx=ce;const Ee=[0,2,6],_e=[0,0,0];i.place(Ee,_e),Le(fe,e.camera,b=>{b&&((b.fov!=null||b.near!=null||b.far!=null)&&i.perspective(b.fov??i.fov,i.aspect,b.near??i.near,b.far??i.far),b.position&&(Ee[0]=b.position[0],Ee[1]=b.position[1],Ee[2]=b.position[2]),b.lookAt&&(_e[0]=b.lookAt[0],_e[1]=b.lookAt[1],_e[2]=b.lookAt[2]),(b.position||b.lookAt)&&i.place(Ee,_e))}),Le(fe,e.background,b=>{T=b==null||b===!1?[0,0,0]:Lt(b)}),Le(fe,e.fog,b=>{b?a.fog(b.color??"#000000",{near:b.near??0,far:b.far??0,density:b.density??0}):a.fog(null)}),Le(fe,e.shadows,b=>{P=!!b}),Le(fe,e.label,b=>{b==null||b===""?(r.removeAttribute("aria-label"),r.removeAttribute("role")):(r.setAttribute("role","img"),r.setAttribute("aria-label",String(b)))});let we;Le(fe,e.announce,b=>{b!==we&&(we=b,b!=null&&b!==""&&J.announce(b))}),u&&Le(fe,u.level,()=>Z()),dn(fe,e.children),n.appendChild(fe);const Re=[0,0,0],Te=[];let Ne=!1,Me=!1;function De(){s.updateWorld(null);let b=null,I=null,o=null,d=0,c=0;Te.length=0;let f=0;for(const B of X){const C=B.light;!B.visible||C.off||(C.kind==="sky"?b=C:C.kind==="ambient"?I=C:C.kind==="sun"?o=B:(C.kind==="point"||C.kind==="spot")&&c++<je&&(Re[0]=B.world[12],Re[1]=B.world[13],Re[2]=B.world[14],C.kind==="spot"?a.spot(d,Re,C.target,C.color,C.intensity,C):a.point(d,Re,C.color,C.intensity,C.distance,C.decay),C.castShadow&&C.intensity>0&&(Te.push(d),f=Math.max(f,C.mapSize)),d++))}const F=Ue(e.manyLamps);for(F?[d,f]=F(a)._take(X,a,i,Te):(a._many?.clear(),c>je&&!Me&&(Me=!0,console.warn("[clarity-gl] over 8 lamps: use manyLamps")));d<je;d++)a.point(d,Re,"#000000",0);if(b?a.sky(b.color,b.groundColor,b.intensity):a.sky("#000000","#000000",0),I?a.ambient(I.color,I.intensity):a.ambient("#000000",0),o?a.sun([o.world[12],o.world[13],o.world[14]],o.light.color,o.light.intensity,o.light.target):a.sun([0,1,0],"#000000",0),o&&o.light.castShadow&&P&&(!u||u.get("shadows"))){const B=u?Math.min(o.light.mapSize,u.get("shadowMapSize")):o.light.mapSize,C=o.light.cascades>1&&Ue(e.cascades);o.light.cascades>1&&!C&&!te&&(te=!0,console.warn("[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from '@clarity-js/gl'): the sun has one shadow map without it.")),C?C(a,l,s,{cascades:o.light.cascades,camera:i,distance:o.light.distance,size:B,layers:gt}):a.castShadows(l,s,{size:B,extent:o.light.extent,layers:gt})}else a.noShadows(l);const M=Te.length&&P&&(!u||u.get("shadows"))?Ue(e.lamps):null;Te.length&&P&&!Ue(e.lamps)&&!Ne&&(Ne=!0,console.warn("[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>")),M?M(a,l,s,{which:Te,size:u?Math.min(f,u.get("shadowMapSize")):f,layers:gt}):a._lampless(l)}J.light=De;let ke=null,h=null;const A=()=>p&&(G||!u||u.get("effects"))?p:null;function Y(b){const I=l.stats,o=I.calls,d=I.triangles,c=I.culled,f=ue;ue=ne,ne=f,ne.length=0,De(),u?.tick();for(const F of Ae)F(b,l);if(me&&me.session)me._draw(()=>l.render(s,i),G?null:A(),b),a.toScreen(!A());else if(A())p.render(b);else if(J.reversedDepth){const F=l.width,M=l.height;(!ke||ke.width!==F||ke.height!==M)&&(ke?.dispose(),ke=l.target(F,M,{format:"rgba8",depth:!0,reversed:!0,samples:ze(e.antialias)?4:0})),l.setTarget(ke),l.clear(T[0],T[1],T[2],1),l.render(s,i),h??(h=[new ut({attributes:{position:{data:new Float32Array([-1,-1,3,-1,-1,3]),size:2}}}),it({vertex:aa,fragment:oa,uniforms:{tMap:{value:null}},depthTest:!1,depthWrite:!1,cull:"none"})]),h[1].uniforms.tMap.value=ke.texture,l.setTarget(null),l.draw(h[0],h[1])}else l.setTarget(null),l.clear(T[0],T[1],T[2],1),l.render(s,i);if(l.flush(),I.frames++,S++,le){const F={frame:S,time:performance.now(),dt:b,why:J.why,calls:I.calls-o,triangles:I.triangles-d,culled:I.culled-c};for(const M of le)M(F)}V?.place()}function Z(){if(!l)return;const b=n.clientWidth||300,I=n.clientHeight||150,o=Math.min(globalThis.devicePixelRatio||1,Number(ze(e.dpr))||2)*(u&&!G?u.get("scale"):1);a.toScreen(!A()),l.setSize(b*o,I*o),i.perspective(i.fov,b/I,i.near,i.far),p?.setPixelRatio?.(o),p?.setSize?.(b,I),J.invalidate("resize")}return Fn(async()=>{const b=Ht&&Ht.backend,I={antialias:!!ze(e.antialias),alpha:!!ze(e.alpha)};let o=b==="webgl2"||ze(e.backend)===!1?null:e.xr?globalThis.XRGPUBinding&&Ue(e.backend)||null:Ue(e.backend)||hn;if(!o&&b==="webgpu"&&!he.pinned&&!e.xr){if(o=(await mn())?.webgpu||null,m)return;o||(he.without=!0)}if(o){try{l=await o(r,e.xr?{...I,xr:!0}:I)||null}catch(g){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",g?.message??g),l=null}if(m){l?.dispose(),l=null;return}}if(!l)try{l=Ln(r,I)}catch(g){console.error(g?.message??g);return}l.onRestore(()=>J.invalidate("the context came back")),a.noShadows(l);const d=ze(e.depth)==="reversed"&&!!l.reversedDepth;J.reversedDepth=d;const c=Ue(e.effects),f=Ue(e.upscale),F=c||f;if(c&&f&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),F){try{p=await F({renderer:l,scene:s,camera:i,canvas:r,lights:a,quality:u,invalidate:J.invalidate,background:()=>T,reversed:d}),G=!!p&&!c}catch(g){console.error("[clarity-gl] the lens failed, drawing without it:",g?.message??g),p=null}if(m){p?.dispose?.();return}}typeof ResizeObserver<"u"?(y=new ResizeObserver(()=>Z()),y.observe(n)):addEventListener("resize",Z),Z(),v=Yn({needsFrame:()=>x||!!(me&&me.session)||ze(e.frameloop)==="always",render(g,E){if(!l)return;const k=ze(e.frameloop)??"auto";g>0&&oe(),(x||k==="always"||k==="auto"&&E)&&(k==="always"?$('frameloop="always"'):k==="auto"&&E&&$("frame() callbacks are running"),x=!1,Y(g))}});const M=Ue(e.a11y);M&&(V=M({canvas:r,el:n,camera:i,scene:s}),se&&(V.announce(...se),se=null));const B=Ue(e.events);if(B){const g=B({canvas:r,camera:i,scene:s,cursor:()=>ze(e.cursor)!==!1});O=g.stop,J.pick=g.pick}const C=Ue(e.xr);if(C){me=J.xr=C({api:J,canvas:r,camera:i,scene:s,renderer:l,lights:a,resize:Z,background:()=>T});for(const g of be.splice(0))g(me)}J.invalidate("the scene started"),Ue(e.onCreated)?.(J)}),Be(()=>{Ve.paused||Yt(oe)}),Xt(()=>{m=!0;const b=pn.get(J);b.live?b.live.dispose():b.tools?.then(I=>I.dispose()),me?.dispose(),me=null,v?.(),y?.disconnect(),O?.(),V?.stop(),V=null,!y&&typeof removeEventListener=="function"&&removeEventListener("resize",Z),p?.dispose?.(),p=null,ke?.dispose(),ke=null,a.dispose(),l?.dispose(),l=null}),n},"Scene")}var la=14,mt=1/60,ca=3,Gt=.34,Qt=1.7;function jt(e=1){let n=e>>>0||1;return()=>(n^=n<<13,n^=n>>>17,n^=n<<5,(n>>>0)/4294967296)}var Xe=(e,n)=>{const r=Math.hypot(e,n);return .07*r*r+(r>Qt?.32*(r-Qt)*(r-Qt):0)};function ua(e,{seed:n=7,spacing:r=.06}={}){const i=jt(n),t=[];let s=0;for(const o of e){const d=Math.max(12,Math.round(o.length/r)+1);t.push({sp:o,start:s,n:d,spacing:o.length/(d-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:o.speed,bias:0,biasT:0}),s+=d}const a=new Float32Array(s*3),u=new Float32Array(s*3),l=new Float32Array(s),p=new Float32Array(s),m=new Uint16Array(s),x=new Uint16Array(s),S=new Uint8Array(s),v=(o,d)=>{const c=o.radius;if(d>.78)return c*(.18+.82*Math.pow((1-d)/.22,.85));const f=o.headLen*c/o.length;return d<f?c*(.82+.25*Math.sin(Math.PI*Math.min(1,d/f))):d<f*1.6?c*.86:c*(.9+.1*Math.sin(Math.PI*Math.min(1,(d-f)/.6)))};t.forEach((o,d)=>{o.bendMax=new Float32Array(o.n),o.strut=[new Float32Array(o.n),new Float32Array(o.n)];const c=o.sp.radius;o.nHead=Math.max(2,Math.round(o.sp.headLen*c/o.spacing)),o.trailTurn=o.spacing/(2.2*c),o.neck=Math.min(o.n-2,Math.max(o.nHead+6,Math.round(Math.sqrt(15*(2.4*c+.06)*c)/o.spacing)));for(let f=0;f<o.n;f++){const F=o.start+f;m[F]=d,x[F]=f;const M=v(o.sp,f/(o.n-1));l[F]=M,p[F]=1/(.4+(o.sp.radius/.1)**2);const B=Math.max(2,Math.round(o.sp.headLen*o.sp.radius/o.spacing)),C=f<=B+3?o.sp.radius*1.25:Math.max(M,o.sp.radius*.6),g=Math.min(1.1,o.spacing/(C*2.3));o.bendMax[f]=o.spacing*Math.sin(g/2);const E=o.spacing/g;o.strut[0][f]=2*E*Math.sin(Math.min(Math.PI/2,2*o.spacing/(2*E)))*.98,o.strut[1][f]=2*E*Math.sin(Math.min(Math.PI/2,3*o.spacing/(2*E)))*.98}}),t.forEach((o,d)=>{const c=(i()-.5)*.5,f=(i()-.5)*.5;let F=i()*Math.PI*2,M=Math.max(.25+i()*.3,o.sp.radius*2.6);const B=i()<.5?1:-1,C=.25+d*.22;for(let k=0;k<o.n;k++){const w=(o.start+k)*3,_=o.spacing/Math.max(.2,M);F+=B*_,M=Math.min(1,M+.0035+(i()-.5)*.004),a[w]=c+Math.cos(F)*M,a[w+2]=f+Math.sin(F)*M,a[w+1]=C+Math.sin(k*.11+d)*.06}const g=o.start*3,E=(o.start+1)*3;o.heading=Math.atan2(a[g+2]-a[E+2],a[g]-a[E]),y(o)}),u.set(a);function y(o){const d=o.n+16;o.trail||(o.trail=new Float32Array(d*3)),o.trailLen=0,o.trailHead=0,o.tp=null;for(let c=o.n-1;c>=1;c--)T(o,a[(o.start+c)*3],a[(o.start+c)*3+1],a[(o.start+c)*3+2],!0)}function T(o,d,c,f,F=!1){if(!Number.isFinite(d+c+f))return!1;if(!F&&o.trailLen>=2){const M=O(o,0),B=O(o,1),C=o.trail;let g=C[M]-C[B],E=C[M+1]-C[B+1],k=C[M+2]-C[B+2];const w=Math.hypot(g,E,k);let _=d-C[M],L=c-C[M+1],z=f-C[M+2];const N=Math.hypot(_,L,z);if(w>1e-6&&N>1e-6){g/=w,E/=w,k/=w,_/=N,L/=N,z/=N;const U=Math.max(-1,Math.min(1,g*_+E*L+k*z)),D=Math.acos(U),W=Math.min(N,o.spacing*1.25),re=o.trailTurn*(W/o.spacing);if(D>re){if(D>1.75)return!1;let j=_-g*U,R=L-E*U,K=z-k*U;const Q=Math.hypot(j,R,K)||1;j/=Q,R/=Q,K/=Q;const H=o.spacing/o.trailTurn,ee=C[M]+j*H-d,de=C[M+1]+R*H-c,ve=C[M+2]+K*H-f;if(ee*ee+de*de+ve*ve<H*H*.96)return!1;const ye=Math.cos(re),Ge=Math.sin(re);d=C[M]+(g*ye+j*Ge)*W,c=C[M+1]+(E*ye+R*Ge)*W,f=C[M+2]+(k*ye+K*Ge)*W}else N>W&&(d=C[M]+_*W,c=C[M+1]+L*W,f=C[M+2]+z*W)}}return P(o,d,c,f),!0}function P(o,d,c,f){const F=o.trail.length/3;o.trailHead=(o.trailHead+1)%F;const M=o.trailHead*3;o.trail[M]=d,o.trail[M+1]=c,o.trail[M+2]=f,o.trailLen=Math.min(F,o.trailLen+1)}function O(o,d){const c=o.trail.length/3;return((o.trailHead-Math.min(d,o.trailLen-1))%c+c)%c*3}const G=16,V=10,se=16,te=-G*Gt/2,X=-.6,ne=-se*Gt/2,ue=G*V*se,le=new Int32Array(ue+1),me=new Int32Array(s),be=new Int32Array(s),$=(o,d,c)=>Math.max(0,Math.min(c-1,Math.floor((o-d)/Gt)));function ae(){le.fill(0);for(let d=0;d<s;d++){const c=($(a[d*3+1],X,V)*se+$(a[d*3+2],ne,se))*G+$(a[d*3],te,G);me[d]=c,le[c+1]++}for(let d=0;d<ue;d++)le[d+1]+=le[d];const o=le.slice(0,ue);for(let d=0;d<s;d++)be[o[me[d]]++]=d}function oe(){ae(),S.fill(0);for(let o=0;o<s;o++){const d=a[o*3],c=a[o*3+1],f=a[o*3+2],F=$(d,te,G),M=$(c,X,V),B=$(f,ne,se),C=m[o],g=x[o];for(let E=-1;E<=1;E++){const k=M+E;if(!(k<0||k>=V))for(let w=-1;w<=1;w++){const _=B+w;if(!(_<0||_>=se))for(let L=-1;L<=1;L++){const z=F+L;if(z<0||z>=G)continue;const N=(k*se+_)*G+z;for(let U=le[N];U<le[N+1];U++){const D=be[U];if(D<=o)continue;const W=l[o]+l[D];if(m[D]===C&&Math.abs(x[D]-g)*t[C].spacing<W*1.6+.02)continue;const re=a[D*3]-d,j=a[D*3+1]-c,R=a[D*3+2]-f,K=re*re+j*j+R*R;if(K>=W*W||K<1e-12)continue;const Q=Math.sqrt(K),H=(W-Q)/Q;let ee=p[o]/(p[o]+p[D]);g===0&&t[C].held<0?ee*=.5:x[D]===0&&t[m[D]].held<0&&(ee=1-(1-ee)*.5);const de=1-ee;a[o*3]-=re*H*ee,a[o*3+1]-=j*H*ee,a[o*3+2]-=R*H*ee,a[D*3]+=re*H*de,a[D*3+1]+=j*H*de,a[D*3+2]+=R*H*de,S[o]=1,S[D]=1,g===0&&(a[o*3+1]+=(W-Q)*.3),x[D]===0&&(a[D*3+1]+=(W-Q)*.3)}}}}}}function pe(){for(const o of t)for(let d=0;d<2*(o.n-1);d++){const c=d<o.n-1?d:2*(o.n-1)-1-d,f=(o.start+c)*3,F=f+3,M=a[F]-a[f],B=a[F+1]-a[f+1],C=a[F+2]-a[f+2],g=Math.hypot(M,B,C)||1e-6,E=(g-o.spacing)/g,k=o.held>=0?.5:c===0?0:.5,w=1-k;a[f]+=M*E*k,a[f+1]+=B*E*k,a[f+2]+=C*E*k,a[F]-=M*E*w,a[F+1]-=B*E*w,a[F+2]-=C*E*w}}function J(){for(const o of t){{const d=o.nHead,c=o.start*3,f=(o.start+d)*3;for(let F=1;F<d;F++){const M=F/d,B=(o.start+F)*3;for(let C=0;C<3;C++)a[B+C]+=(a[c+C]+(a[f+C]-a[c+C])*M-a[B+C])*.6}}for(let d=2;d<=3;d++)for(let c=0;c<o.n-d;c++){const f=(o.start+c)*3,F=f+d*3,M=a[F]-a[f],B=a[F+1]-a[f+1],C=a[F+2]-a[f+2],g=Math.hypot(M,B,C),E=o.strut[d-2][c];if(g>=E||g<1e-7)continue;const k=(g-E)/g*.5,w=c===0&&o.held<0?0:.5,_=1-w;a[f]+=M*k*w*2,a[f+1]+=B*k*w*2,a[f+2]+=C*k*w*2,a[F]-=M*k*_*2,a[F+1]-=B*k*_*2,a[F+2]-=C*k*_*2}for(let d=0;d<2;d++)for(let c=1;c<o.n-1;c++){const f=d===0?c:o.n-1-c,F=(o.start+f-1)*3,M=F+3,B=F+6,C=(a[F]+a[B])*.5,g=(a[F+1]+a[B+1])*.5,E=(a[F+2]+a[B+2])*.5,k=a[M]-C,w=a[M+1]-g,_=a[M+2]-E,L=Math.hypot(k,w,_),z=o.bendMax[f];if(L<=z)continue;const N=(L-z)/L,U=f-1===0&&o.held<0?0:.25;a[M]-=k*N*.5,a[M+1]-=w*N*.5,a[M+2]-=_*N*.5,a[F]+=k*N*U,a[F+1]+=w*N*U,a[F+2]+=_*N*U,a[B]+=k*N*.25,a[B+1]+=w*N*.25,a[B+2]+=_*N*.25}}}function he(o,d){for(let c=0;c<2;c++){const f=d,F=c===0?1:-1;for(let M=f;M>=0&&M<o.n-1&&M+F>=0&&M+F<o.n;M+=F){const B=(o.start+M)*3,C=(o.start+M+F)*3,g=a[C]-a[B],E=a[C+1]-a[B+1],k=a[C+2]-a[B+2],w=Math.hypot(g,E,k)||1e-6;if(w<=o.spacing*1.02)continue;const _=(w-o.spacing)/w;a[C]-=g*_,a[C+1]-=E*_,a[C+2]-=k*_}}}function Ae(){for(let o=0;o<s;o++){const d=o*3,c=a[d],f=a[d+2],F=Xe(c,f)+l[o]*.72;a[d+1]<F&&(a[d+1]=F,u[d]+=(a[d]-u[d])*.35,u[d+2]+=(a[d+2]-u[d+2])*.35,S[o]=1);const M=Math.hypot(c,f);M>2.3&&(a[d]*=2.3/M,a[d+2]*=2.3/M)}}const ce={active:!1,x:0,y:0,z:0},ie={snake:-1,node:-1,x:0,y:0,z:0};let fe=0;function Ee(o,d,c){if(o.held>=0)return;const f=o.start*3,F=a[f],M=a[f+2];o.wander+=c*.35,o.goalA+=c*.05*(d%2?1:-1);const B=Math.cos(o.goalA)*o.goalR,C=Math.sin(o.goalA)*o.goalR;let g=Math.atan2(C-M,B-F),E=.6;const k=Math.hypot(F,M);if(k>.95&&(g=Math.atan2(-M,-F),E=2.4*(k-.95)/.4+.6),o.curious=0,ce.active&&o.sp.id!=="gaboon"){const H=Math.hypot(ce.x-F,ce.z-M);H<1.1&&(o.curious=1-H/1.1,g=Math.atan2(ce.z-M,ce.x-F),E=1.6*o.curious)}let w=g-o.heading;w=Math.atan2(Math.sin(w),Math.cos(w));const _=Math.sin(o.wander*1.7+d)*.8+Math.sin(o.wander*.63+d*3.1)*.6,L=Math.min(1.6,Math.max(.18,o.adv/(2.4*o.sp.radius)));o.biasT>0&&(o.biasT-=c),o.heading+=Math.max(-L,Math.min(L,w*E+_*.9+(o.biasT>0?o.bias*2.5:0)))*c,o.nextPause-=c,o.pause>0?(o.pause-=c,o.pause<=0&&(o.nextPause=4+i()*10)):o.nextPause<=0&&(o.pause=1.5+i()*3.5);const z=o.pause>0?0:1;o.speedMul+=(z-o.speedMul)*Math.min(1,c*2.5),o.liftTarget=o.pause>0?.6:o.curious>.2?.8*o.curious:.08,o.lift+=(o.liftTarget-o.lift)*Math.min(1,c*1.5);const N=o.sp.speed*o.speedMul*(1+o.curious*.4);o.want=N*c;const U=Math.cos(o.heading)*N*c,D=Math.sin(o.heading)*N*c;a[f]+=U,u[f]+=U,a[f+2]+=D,u[f+2]+=D,o.moved+=N*c,o.tp||(o.tp=[a[f],a[f+1],a[f+2]]);const W=Math.min(1,(N*c+.002)/(o.sp.radius*.9));o.tp[0]+=(a[f]-o.tp[0])*W,o.tp[1]+=(a[f+1]-o.tp[1])*W,o.tp[2]+=(a[f+2]-o.tp[2])*W;const re=O(o,0),j=o.tp[0]-o.trail[re],R=o.tp[1]-o.trail[re+1],K=o.tp[2]-o.trail[re+2],Q=j*j+R*R+K*K;if(Q>=o.spacing*o.spacing&&!T(o,o.tp[0],o.tp[1],o.tp[2])&&Q>o.spacing*o.spacing*36){const ee=o.tp;y(o),o.tp=ee}o.flickRate=1+o.curious*3+(o.pause>0?1:0),o.nextFlick-=c*o.flickRate,o.flick>0&&(o.flick=Math.max(0,o.flick-c*2.2)),o.nextFlick<=0&&(o.flick=1,o.nextFlick=1.2+i()*3)}function _e(o){if(o.held>=0)return;let d=a[o.start*3],c=a[o.start*3+1],f=a[o.start*3+2],F=0,M=O(o,0);const B=Math.cos(o.heading),C=Math.sin(o.heading);for(;F<o.trailLen-2&&F<12&&(d-o.trail[M])*B+(f-o.trail[M+2])*C<o.spacing*.35;)F++,M=O(o,F);let g=o.trail[M],E=o.trail[M+1],k=o.trail[M+2],w=Math.hypot(g-d,E-c,k-f),_=0;for(let D=1;D<o.n;D++){let W=o.spacing;for(;w-_<W&&F<o.trailLen-1;)W-=w-_,d=g,c=E,f=k,F++,M=O(o,F),g=o.trail[M],E=o.trail[M+1],k=o.trail[M+2],w=Math.hypot(g-d,E-c,k-f),_=0;_+=W;const re=w>1e-6?Math.min(1,_/w):0,j=d+(g-d)*re,R=c+(E-c)*re,K=f+(k-f)*re,Q=(o.start+D)*3,H=.22,ee=.08,de=(j-a[Q])*H,ve=(K-a[Q+2])*H,ye=(R-a[Q+1])*ee;a[Q]+=de,u[Q]+=de,a[Q+2]+=ve,u[Q+2]+=ve,a[Q+1]+=ye,u[Q+1]+=ye}const L=o.neck,z=a[(o.start+L)*3+1],N=o.sp.radius,U=o.lift*N*(o.sp.id==="gaboon"?0:1.2)+o.climb*(.06+N*1.2);for(let D=0;D<L;D++){const W=(o.start+D)*3+1,re=1-D/L,j=z+U*re*re*(3-2*re);if(a[W]<j){const R=(j-a[W])*.12;a[W]+=R,u[W]+=R}}}function we(o=mt){fe+=o;const d=.985;for(const c of t){const f=c.start*3;c.hx0=a[f],c.hz0=a[f+2]}for(let c=0;c<s;c++){const f=c*3,M=t[m[c]].held>=0?d:x[c]===0?0:.55,B=(a[f]-u[f])*M,C=(a[f+1]-u[f+1])*d,g=(a[f+2]-u[f+2])*M;u[f]=a[f],u[f+1]=a[f+1],u[f+2]=a[f+2],a[f]+=B,a[f+1]+=C-la*o*o,a[f+2]+=g}t.forEach((c,f)=>Ee(c,f,o));for(const c of t)_e(c);if(ie.snake>=0){const c=(t[ie.snake].start+ie.node)*3;a[c]+=(ie.x-a[c])*.6,a[c+1]+=(ie.y-a[c+1])*.6,a[c+2]+=(ie.z-a[c+2])*.6}for(let c=0;c<ca;c++)pe(),oe(),Ae(),pe(),J();if(pe(),ie.snake>=0){const c=t[ie.snake],f=(c.start+ie.node)*3,F=Math.max(ie.y,Xe(ie.x,ie.z)+l[f/3]);let M=ie.x-a[f],B=F-a[f+1],C=ie.z-a[f+2];const g=Math.hypot(M,B,C),E=.05;g>E&&(M*=E/g,B*=E/g,C*=E/g),a[f]+=M,a[f+1]+=B,a[f+2]+=C;for(let k=0;k<6;k++)he(c,ie.node)}for(let c=0;c<s;c++){const f=c*3,F=t[m[c]].held>=0?.06:.022,M=a[f]-u[f],B=a[f+1]-u[f+1],C=a[f+2]-u[f+2],g=Math.hypot(M,B,C);if(g>F){const E=F/g;a[f]=u[f]+M*E,a[f+1]=u[f+1]+B*E,a[f+2]=u[f+2]+C*E}a[f+1]-u[f+1]>.012&&(u[f+1]=a[f+1]-.012)}for(const c of t){if(c.held>=0||c.want<1e-5){c.climb*=.97;continue}const f=c.start*3,F=((a[f]-c.hx0)*Math.cos(c.heading)+(a[f+2]-c.hz0)*Math.sin(c.heading))/c.want;c.block+=((F<.45?1:0)-c.block)*.06,c.climb+=((c.block>.35?1:0)-c.climb)*(c.block>.35?.05:.015),c.adv+=(Math.max(0,F)*c.want/o-c.adv)*.08,c.stuck=c.block>.8?c.stuck+o:0,c.stuck>2.5&&(c.bias=i()<.5?-1:1,c.biasT=3,c.stuck=0)}for(const c of t)if(c.held>=0){const f=c.start*3,F=f+3;c.heading=Math.atan2(a[f+2]-a[F+2],a[f]-a[F])}}let Re=0;function Te(o){Re+=Math.min(o,.1);let d=0;for(;Re>=mt&&d<4;)we(mt),Re-=mt,d++;return d===4&&(Re=0),d}function Ne(o,d,c,f,F,M,B=1.25){let C=null;for(let g=0;g<s;g++){const E=a[g*3]-o,k=a[g*3+1]-d,w=a[g*3+2]-c,_=E*f+k*F+w*M;if(_<=0)continue;const L=E-f*_,z=k-F*_,N=w-M*_,U=l[g]*B,D=L*L+z*z+N*N;if(D>U*U)continue;const W=_-Math.sqrt(U*U-D)/B;(!C||W<C.t)&&(C={t:W,snake:m[g],node:x[g],x:o+f*W,y:d+F*W,z:c+M*W})}return C}function Me(o,d,c,f,F){const M=t[o];M.held=d,M.pause=0,ie.snake=o,ie.node=d,ie.x=c,ie.y=f,ie.z=F}function De(o,d,c){ie.x=o,ie.y=d,ie.z=c}function ke(){if(ie.snake<0)return;const o=t[ie.snake];o.held=-1;const d=o.start*3,c=d+3;o.heading=Math.atan2(a[d+2]-a[c+2],a[d]-a[c]),o.pause=.6,o.liftTarget=.5,y(o),ie.snake=-1,ie.node=-1}function h(o,d=0,c=0,f=0){ce.active=o,ce.x=d,ce.y=c,ce.z=f}function A(){return Array.from(a,o=>Math.round(o*1e3))}function Y(o){if(!o||o.length!==a.length)return!1;for(let d=0;d<a.length;d++)a[d]=o[d]/1e3;u.set(a);for(const d of t){const c=d.start*3,f=c+3;d.heading=Math.atan2(a[c+2]-a[f+2],a[c]-a[f]),d.held=-1,d.pause=0,d.lift=0,d.climb=0,d.block=0,d.stuck=0,y(d)}return!0}function Z(o){const d=Math.round(o/mt);for(let c=0;c<d;c++)we(mt)}function b(o){const d=t[o],c=d.start*3;return{x:a[c],y:a[c+1],z:a[c+2]}}function I(){let o=1/0,d=-1/0,c=0;for(let f=0;f<s;f++)o=Math.min(o,a[f*3+1]),d=Math.max(d,a[f*3+1]),c=Math.max(c,Math.hypot(a[f*3],a[f*3+2]));return{minY:o,maxY:d,maxR:c}}return{snakes:t,pos:a,rad:l,owner:m,index:x,total:s,pointer:ce,grab:ie,get time(){return fe},step:we,update:Te,warmup:Z,save:A,restore:Y,pick:Ne,startGrab:Me,moveGrab:De,endGrab:ke,setPointer:h,headOf:b,bounds:I,radiusAt:v}}var Wt=`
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
`;function fa({shadowSize:e=2048}={}){const n=[-2.4,4.2,1.8],r=[2.2,2,-3.2],i=l=>{const p=Math.hypot(l[0],l[1],l[2]);return[l[0]/p,l[1]/p,l[2]/p]},t=(l,p)=>We(l).map(m=>m*p),s=We("#0a0908"),a=new Ft;return a.ortho(-2.4,2.4,-2.4,2.4,.5,10),a.place(n,[0,0,0]),{uniforms:{uKeyDir:{value:i(n)},uKeyLight:{value:t("#ffe2c0",3.2)},uRimDir:{value:i(r)},uRimLight:{value:t("#bcd2ff",2.8)},uSkyLight:{value:t("#9fb0c8",.42)},uGroundLight:{value:t("#3a2616",.42)},uKeyVP:{value:xe.copy(xe.create(),a.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:a,shadowSize:e,background:s}}var da={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},ha={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},ma={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},An={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},vn={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},pa={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},Aa={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},va={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},qt=(e,n,r)=>{const i=Math.min(1,Math.max(0,(r-e)/(n-e)));return i*i*(3-2*i)};function Kt(e,n){const r=e.radius,i=e.length,t=e.headLen*r,s=da[e.id]??1,a=ha[e.id]??.74,u=ma[e.id]??.42;let l,p,m;const x=n/t;if(x<=1)l=r*(u+(s-u)*Math.pow(qt(0,.82,x),.75)),p=r*(.36+(a-.36)*qt(0,.62,x)),m=.62;else if(x<=1.7){const T=qt(1,1.7,x);l=r*(s+(.86-s)*T),p=r*(a+(.826-a)*T),m=.62+(.86-.62)*T}else{const T=n/i,P=1.7*t/i,O=Math.sin(Math.PI*Math.min(1,Math.max(0,(T-P)/(.8-P))));l=r*(.86+.14*O),p=l*.96,m=.86}const S=n/i;if(S>.76){const T=Math.pow(Math.max(0,(1-S)/.24),.72);l*=Math.max(T,0),p*=Math.max(T,0)}const v=Math.sqrt(Math.min(1,n/(.32*r))),y=Math.sqrt(Math.min(1,(i-n)/(.08*r)));return[l*v*y,p*v*y,m]}var gn=`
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
`,ga=`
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
`,ba=ga+`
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
`,ya=`
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth; in vec2 vWH; in vec2 vScale; in float vAngle; in vec2 vTS;
out vec4 o;
void main() { o = vec4(0.0); }
`,bn=e=>We(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));function wa(e,n,r){const i=vn[e.id]??30,t={...r.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(An[e.id]??2.6)/2))},uHeadLen:{value:(An[e.id]??2.6)*.85},uBelly:{value:bn(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(Aa[e.id]??.36)},uEyeTh:{value:Math.asin(va[e.id]??.45)},uEyeR:{value:(pa[e.id]??.2)*e.radius},uIris:{value:bn(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=it({vertex:gn,fragment:ba,uniforms:t}),a=it({vertex:gn,fragment:ya,uniforms:t,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:a,uniforms:t}}function xa(e,n){const r=e.length,i=e.headLen*e.radius,t=Math.min(r*.3,i*2.2),s=Math.max(26,Math.round(n*.16)),a=[];for(let l=0;l<s;l++){const p=l/s;a.push((p*p*.35+p*.65)*t/r)}const u=n;for(let l=0;l<=u;l++)a.push((t+(r-t)*(l/u))/r);return a}function Ma(e,n,r,{quality:i,light:t,limit:s=!0}){const a=r.snakes[n],u=i==="high",l=u?26:18,p=Math.round((a.n-1)*(u?3:2)),m=xa(e,p),x=m.length,S=vn[e.id]??30,v=new Float32Array(x*4),y=new Float32Array(x);let T=0;for(let w=0;w<x;w++){const _=m[w]*e.length,[L,z,N]=Kt(e,_);y[w]=N;const U=.004,[D]=Kt(e,Math.min(e.length,_+U));if(w>0){const W=m[w-1]*e.length,re=Math.max(.55*e.radius,(L+z)*.5);T+=(_-W)/(2*Math.PI*re/S*.84)}v[w*4]=L,v[w*4+1]=z,v[w*4+2]=-(D-L)/U,v[w*4+3]=T}const P=m.findIndex(w=>w*e.length>e.headLen*e.radius),O=x*(l+1),G=new Float32Array(O),V=new Float32Array(O),se=new Float32Array(O*4),te=new Float32Array(O*2),X=new Float32Array(O);for(let w=0;w<x;w++)for(let _=0;_<=l;_++){const L=w*(l+1)+_;G[L]=w,V[L]=_/l,se.set(v.subarray(w*4,w*4+4),L*4),te[L*2]=m[w],te[L*2+1]=m[w]*e.length,X[L]=y[w]}const ne=[];for(let w=0;w<x-1;w++)for(let _=0;_<l;_++){const L=w*(l+1)+_,z=L+l+1;ne.push(L,z,L+1,z,z+1,L+1)}const ue=new ut({attributes:{aRow:{data:G,size:1},aAng:{data:V,size:1},aProf:{data:se,size:4},aTS:{data:te,size:2},aBelly:{data:X,size:1}},index:O>65535?new Uint32Array(ne):new Uint16Array(ne)}),le=new Float32Array(x*5*4),me=new xt({width:x,height:5,data:le,format:"rgba32f",filter:"nearest"}),{mat:be,depth:$,uniforms:ae}=wa(e,n,t);ae.uCurve.value=me,ae.uRowsTotal.value=T,ae.uHeadRows.value=v[Math.max(0,P)*4+3];const oe=new Qe(ue,be);oe.name="snake-"+e.id;const pe=new Qe(ue,$),J=new Qe(ka(),Ta(t,e.tongue));J.visible=!1,J.quaternion=Ke.create();const he=new Qe;he.add(oe,J);const Ae=new Float32Array(x*3),ce=new Float32Array(x*3),ie=new Float32Array(x*3),fe=new Float32Array(x*3);let Ee=0;const _e=new Float32Array(x*3),we=new Float32Array(x*3);let Re=!1;const Te=[0,0,0],Ne=[0,0,0],Me=new Float32Array(a.n*3),De=new Float32Array(a.n*3),ke=Math.round(Math.min(10,Math.max(2,(e.radius/a.spacing)**2*1.2)));function h(){const w=a.n,_=r.pos;for(let L=0;L<w;L++)for(let z=0;z<3;z++)Me[L*3+z]=_[(a.start+L)*3+z];for(let L=0;L<ke;L++){for(let z=0;z<w;z++)for(let N=0;N<3;N++){const U=Me[Math.max(0,z-1)*3+N],D=Me[z*3+N],W=Me[Math.min(w-1,z+1)*3+N];De[z*3+N]=z<=a.nHead||z===w-1?D:(U+2*D+W)*.25}Me.set(De)}}const A=new Float32Array(a.n*3),Y=new Float32Array(a.n),Z=new Float32Array(a.n);let b=!1;for(let w=0;w<a.n;w++){let _=e.radius*.6;for(let z=-1;z<=1;z++)_=Math.max(_,Kt(e,Math.min(e.length,Math.max(0,(w+z)*a.spacing)))[0]);const L=Math.min(.9,a.spacing/(1.9*_));Y[w]=a.spacing*Math.sin(L/2),Z[w]=a.spacing/L}const I=[2,3,5,8],o=I.map(w=>{const _=new Float32Array(a.n);for(let L=0;L<a.n;L++){const z=Math.max(Z[L],Z[Math.min(a.n-1,L+w)]);_[L]=2*z*Math.sin(Math.min(Math.PI/2,w*a.spacing/(2*z)))*.985}return _});function d(w,_,L,z){const N=(z??Math.min(w-1,_+Math.max(2,Math.round(_*.6))))*3;let U=A[0]-A[N],D=A[1]-A[N+1],W=A[2]-A[N+2];const re=Math.hypot(U,D,W)||1;U/=re,D/=re,W/=re;for(let j=1;j<=_;j++)A[j*3]=A[0]-U*j*L,A[j*3+1]=A[1]-D*j*L,A[j*3+2]=A[2]-W*j*L}function c(w){const _=a.n,L=Math.min(_-3,a.nHead),z=a.spacing;for(let N=0;N<w;N++){d(_,L,z);for(let U=I.length-1;U>=0;U--){const D=I[U],W=o[U];for(let re=Math.max(0,L-D+1);re<_-D;re++){const j=re*3,R=j+D*3;let K=A[R]-A[j],Q=A[R+1]-A[j+1],H=A[R+2]-A[j+2],ee=Math.hypot(K,Q,H);if(ee>=W[re])continue;ee<1e-7&&(K=A[j]-A[Math.max(0,j-3)],Q=A[j+1]-A[Math.max(1,j-2)],H=A[j+2]-A[Math.max(2,j-1)],ee=Math.hypot(K,Q,H)||1);const de=(W[re]-ee)/ee,ve=re<=L?0:.5,ye=1-ve;A[j]-=K*de*ve,A[j+1]-=Q*de*ve,A[j+2]-=H*de*ve,A[R]+=K*de*ye,A[R+1]+=Q*de*ye,A[R+2]+=H*de*ye}}for(let U=L;U<_-1;U++){const D=N&1?_-1-U+L:U;if(D<L||D>_-2)continue;const W=(D-1)*3,re=D*3,j=(D+1)*3,R=A[re]-(A[W]+A[j])*.5,K=A[re+1]-(A[W+1]+A[j+1])*.5,Q=A[re+2]-(A[W+2]+A[j+2])*.5,H=Math.hypot(R,K,Q);if(H<=Y[D]||H<1e-9)continue;const ee=(H-Y[D])/H;let de=.25,ve=.5,ye=.25;D===L?(de=0,ve=0,ye=1.6):D===L+1&&(de=0,ve=.6,ye=.4),A[re]-=R*ee*ve,A[re+1]-=K*ee*ve,A[re+2]-=Q*ee*ve,A[W]+=R*ee*de,A[W+1]+=K*ee*de,A[W+2]+=Q*ee*de,A[j]+=R*ee*ye,A[j+1]+=K*ee*ye,A[j+2]+=Q*ee*ye}for(let U=L;U<_-1;U++){const D=U*3,W=D+3,re=A[W]-A[D],j=A[W+1]-A[D+1],R=A[W+2]-A[D+2],K=Math.hypot(re,j,R)||1e-9,Q=(K-z)/K,H=U===L?0:.5,ee=1-H;A[D]+=re*Q*H,A[D+1]+=j*Q*H,A[D+2]+=R*Q*H,A[W]-=re*Q*ee,A[W+1]-=j*Q*ee,A[W+2]-=R*Q*ee}}}const f=new Float32Array(a.n*3);function F(w){const _=a.n;if(!b){A.set(Me),c(120),f.set(A),b=!0;return}A[0]=Me[0],A[1]=Me[1],A[2]=Me[2];for(let z=3;z<_*3;z++)A[z]+=(Me[z]-A[z])*.4;c(8);const L=(a.held>=0?4:1.3)*w;for(let z=0;z<_*3;z+=3){const N=A[z]-f[z],U=A[z+1]-f[z+1],D=A[z+2]-f[z+2],W=Math.hypot(N,U,D);if(W>L){const re=L/W;A[z]=f[z]+N*re,A[z+1]=f[z+1]+U*re,A[z+2]=f[z+2]+D*re}}{const z=Math.min(_-3,a.nHead);d(_,z,a.spacing,z)}f.set(A)}function M(w,_,L){const z=a.n,N=A,U=0,D=Math.min(z-2,Math.max(0,Math.floor(w))),W=Math.min(1,Math.max(0,w-D)),re=Math.max(0,D-1),j=Math.min(z-1,D+1),R=Math.min(z-1,D+2),K=W*W,Q=K*W;for(let H=0;H<3;H++){const ee=N[(U+re)*3+H],de=N[(U+D)*3+H],ve=N[(U+j)*3+H],ye=N[(U+R)*3+H];_[L+H]=.5*(2*de+(-ee+ve)*W+(2*ee-5*de+4*ve-ye)*K+(-ee+3*de-3*ve+ye)*Q)}}function B(w){const _=a.n;h();const L=Math.min(.05,Math.max(1/120,w-Ee||1/60));Ee=w,s?F(L):A.set(Me);for(let R=0;R<x;R++)M(m[R]*(_-1),Ae,R*3);for(let R=0;R<x;R++){const K=Math.max(0,R-1),Q=Math.min(x-1,R+1);let H=Ae[Q*3]-Ae[K*3],ee=Ae[Q*3+1]-Ae[K*3+1],de=Ae[Q*3+2]-Ae[K*3+2];const ve=Math.hypot(H,ee,de)||1;fe[R*3]=H/ve,fe[R*3+1]=ee/ve,fe[R*3+2]=de/ve}const z=!Re;let N=0,U=1,D=0;for(let R=0;R<x;R++){const K=fe[R*3],Q=fe[R*3+1],H=fe[R*3+2];R===0&&!z&&(N=_e[0],U=_e[1],D=_e[2]);let ee=N*K+U*Q+D*H;N-=K*ee,U-=Q*ee,D-=H*ee;let de=Math.hypot(N,U,D);if(de<1e-4){const Ie=Math.abs(K)<.9?1:0,Fe=Ie?0:1;N=Fe*H-0,U=0*K-Ie*H,D=Ie*Q-Fe*K,de=Math.hypot(N,U,D)||1}N/=de,U/=de,D/=de,!z&&R>0&&W(K,Q,H,_e[R*3],_e[R*3+1],_e[R*3+2],.5,3.2);const ve=-K*Q,ye=1-Q*Q,Ge=-H*Q,Se=Math.hypot(ve,ye,Ge);if(Se>.15){const Ie=(z&&R===0?1:R===0?.06:.22)*Math.min(1,Se*Se*1.4);W(K,Q,H,ve/Se,ye/Se,Ge/Se,Ie,z&&R===0?3.2:.3)}ie[R*3]=N,ie[R*3+1]=U,ie[R*3+2]=D,ce[R*3]=Q*D-H*U,ce[R*3+1]=H*N-K*D,ce[R*3+2]=K*U-Q*N}_e.set(ie),Re=!0;function W(R,K,Q,H,ee,de,ve,ye){let Ge=H*R+ee*K+de*Q;H-=R*Ge,ee-=K*Ge,de-=Q*Ge;const Se=Math.hypot(H,ee,de);if(Se<1e-4)return;H/=Se,ee/=Se,de/=Se;const Ie=U*de-D*ee,Fe=D*H-N*de,q=N*ee-U*H,ge=Math.atan2(Ie*R+Fe*K+q*Q,N*H+U*ee+D*de),Pe=Math.max(-ye,Math.min(ye,ge*ve)),Ye=Math.cos(Pe),pt=Math.sin(Pe),lt=K*D-Q*U,Tt=Q*N-R*D,ct=R*U-K*N,Je=N*Ye+lt*pt,at=U*Ye+Tt*pt,bt=D*Ye+ct*pt,kt=Math.hypot(Je,at,bt)||1;N=Je/kt,U=at/kt,D=bt/kt}for(let R=0;R<x;R++){le[R*4]=Ae[R*3],le[R*4+1]=Ae[R*3+1],le[R*4+2]=Ae[R*3+2];const K=(x+R)*4,Q=(2*x+R)*4,H=(3*x+R)*4;le[K]=ce[R*3],le[K+1]=ce[R*3+1],le[K+2]=ce[R*3+2],le[Q]=ie[R*3],le[Q+1]=ie[R*3+1],le[Q+2]=ie[R*3+2],le[H]=fe[R*3],le[H+1]=fe[R*3+1],le[H+2]=fe[R*3+2]}for(let R=0;R<x;R++){const K=Math.max(0,R-1),Q=Math.min(x-1,R+1),H=Math.hypot(Ae[Q*3]-Ae[K*3],Ae[Q*3+1]-Ae[K*3+1],Ae[Q*3+2]-Ae[K*3+2])||1;we[R*3]=(fe[Q*3]-fe[K*3])/H,we[R*3+1]=(fe[Q*3+1]-fe[K*3+1])/H,we[R*3+2]=(fe[Q*3+2]-fe[K*3+2])/H}for(let R=0;R<3;R++){let K=we[0],Q=we[1],H=we[2];for(let ee=1;ee<x-1;ee++){const de=we[ee*3],ve=we[ee*3+1],ye=we[ee*3+2];we[ee*3]=(K+2*de+we[ee*3+3])*.25,we[ee*3+1]=(Q+2*ve+we[ee*3+4])*.25,we[ee*3+2]=(H+2*ye+we[ee*3+5])*.25,K=de,Q=ve,H=ye}}for(let R=0;R<x;R++){const K=(4*x+R)*4;le[K]=we[R*3],le[K+1]=we[R*3+1],le[K+2]=we[R*3+2]}me.touch(),ae.uBreath.value=1+.02*Math.sin(w*(1.1+n*.07)+n);const re=a.flick,j=re>0?Math.sin(Math.PI*Math.min(1,(1-re)*1.15)):0;if(J.visible=j>.03,J.visible){const R=g(.1*e.radius/e.length),K=Math.sin(w*34+n)*.3*j;for(let H=0;H<3;H++)Ne[H]=R.dr[H],Te[H]=-R.t[H]+R.dr[H]*(-.18+K);Ke.look(J.quaternion,Te,Ne);for(let H=0;H<3;H++)J.position[H]=R.p[H]-R.dr[H]*e.radius*.07;const Q=e.radius*1.25;J.scale[0]=Q*(.55+.45*j),J.scale[1]=Q,J.scale[2]=e.radius*1.5*j}}const C={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function g(w){let _=0,L=x-1;for(;L-_>1;){const N=_+L>>1;m[N]<=w?_=N:L=N}const z=m[L]>m[_]?Math.min(1,Math.max(0,(w-m[_])/(m[L]-m[_]))):0;for(let N=0;N<3;N++)C.p[N]=Ae[_*3+N]+(Ae[L*3+N]-Ae[_*3+N])*z,C.sd[N]=ce[_*3+N]+(ce[L*3+N]-ce[_*3+N])*z,C.dr[N]=ie[_*3+N]+(ie[L*3+N]-ie[_*3+N])*z,C.t[N]=fe[_*3+N]+(fe[L*3+N]-fe[_*3+N])*z;return C}function E(){const w=g(e.headLen*e.radius*.45/e.length);return{x:w.p[0]+w.dr[0]*e.radius*.3,y:w.p[1]+w.dr[1]*e.radius*.3,z:w.p[2]+w.dr[2]*e.radius*.3}}function k(){ue.dispose(),me.dispose(),J.geometry.dispose()}return{sp:e,k:n,group:he,mesh:oe,shadow:pe,update:B,headPoint:E,frameAt:g,dispose:k,rows:x,verts:O,chain:A}}var Ea=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(modelMatrix);
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,_a=`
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
`;function Ta(e,n){return it({vertex:Ea,fragment:_a,uniforms:{...e.uniforms,uColor:{value:We(n)}},cull:"none"})}function ka(){const r=[],i=[];for(const s of[1,-1]){const a=r.length/3;for(let u=0;u<=14;u++){const l=u/14,p=Math.pow(Math.max(0,(l-.58)/.42),1.3),m=-.05*Math.sin(Math.PI*l)+.07*p,x=s*(.012+.16*p),S=.05*(1-.9*l*l);for(let v=0;v<5;v++){const y=v/5*Math.PI*2;r.push(x-Math.cos(y)*S,m+Math.sin(y)*S*.55,l)}}for(let u=0;u<14;u++)for(let l=0;l<5;l++){const p=a+u*5+l,m=a+u*5+(l+1)%5,x=p+5,S=m+5;i.push(p,x,m,m,x,S)}}const t=new Float32Array(r.length);for(let s=0;s<i.length;s+=3){const a=i[s]*3,u=i[s+1]*3,l=i[s+2]*3,p=r[u]-r[a],m=r[u+1]-r[a+1],x=r[u+2]-r[a+2],S=r[l]-r[a],v=r[l+1]-r[a+1],y=r[l+2]-r[a+2],T=m*y-x*v,P=x*S-p*y,O=p*v-m*S;for(const G of[a,u,l])t[G]+=T,t[G+1]+=P,t[G+2]+=O}for(let s=0;s<t.length;s+=3){const a=Math.hypot(t[s],t[s+1],t[s+2])||1;t[s]/=a,t[s+1]/=a,t[s+2]/=a}return new ut({attributes:{position:{data:new Float32Array(r)},normal:{data:t}},index:new Uint16Array(i)})}function yn(e,n,{repeat:r=!1}={}){const i=document.createElement("canvas");i.width=i.height=e;const t=i.getContext("2d",{willReadFrequently:!0});n(t,e);const s=t.getImageData(0,0,e,e).data;return new xt({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:r?"repeat":"clamp",mipmap:!0})}function Ra(e){return yn(512,(n,r)=>{n.fillStyle="#16110d",n.fillRect(0,0,r,r);for(let i=0;i<7e3;i++){const t=e()*r,s=e()*r,a=.8+e()*3.2,u=8+e()*16;n.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${u}%)`,n.globalAlpha=.3+e()*.5,n.beginPath(),n.ellipse(t,s,a,a*(.4+e()*.6),e()*3.14,0,6.283),n.fill()}n.globalAlpha=1},{repeat:!0})}function Pa(){const e=jt(11);return yn(256,(n,r)=>{n.clearRect(0,0,r,r);const i=n.createLinearGradient(0,0,r,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),n.fillStyle=i,n.beginPath(),n.moveTo(8,r/2),n.bezierCurveTo(r*.3,r*.02,r*.75,r*.08,r-6,r/2),n.bezierCurveTo(r*.75,r*.92,r*.3,r*.98,8,r/2),n.fill(),n.strokeStyle="rgba(80,55,35,0.55)",n.lineWidth=3,n.beginPath(),n.moveTo(8,r/2),n.lineTo(r-10,r/2),n.stroke(),n.lineWidth=1.4;for(let t=1;t<9;t++){const s=t/9*r*.9;n.beginPath(),n.moveTo(s,r/2),n.quadraticCurveTo(s+18,r/2-30,s+34,r*.2+t*2),n.stroke(),n.beginPath(),n.moveTo(s,r/2),n.quadraticCurveTo(s+18,r/2+30,s+34,r*.8-t*2),n.stroke()}for(let t=0;t<400;t++)n.fillStyle=`rgba(60,40,25,${e()*.25})`,n.fillRect(e()*r,e()*r,2,2)})}var Sa=`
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
`,Fa=`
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
`,Ca=(e,n,r)=>{const i=t=>{const s=(t+e*12)%12,a=n*Math.min(r,1-r);return r-a*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function za(e,{quality:n,seed:r=3}){const i=jt(r),t=n==="high",s=new Qe,a=($,ae={},oe={})=>it({vertex:Sa,fragment:Fa,defines:ae,uniforms:{...e.uniforms,uColor:{value:We($.color??"#ffffff")},uRough:{value:$.roughness??1},tMap:{value:$.map??null}},...oe}),u=t?160:96,l=u+1,p=12/u,m=new Float32Array(l*l*3),x=new Float32Array(l*l*3),S=($,ae)=>Xe($,ae)+Math.sin($*7.1+ae*3.3)*.006+Math.sin($*17.3-ae*13.1)*.003-.004;for(let $=0;$<l;$++)for(let ae=0;ae<l;ae++){const oe=($*l+ae)*3,pe=(ae/u-.5)*12,J=($/u-.5)*12;m[oe]=pe,m[oe+1]=S(pe,J),m[oe+2]=J;const he=(S(pe-p,J)-S(pe+p,J))/(2*p),Ae=(S(pe,J-p)-S(pe,J+p))/(2*p),ce=Math.hypot(he,1,Ae);x[oe]=he/ce,x[oe+1]=1/ce,x[oe+2]=Ae/ce}const v=new Uint32Array(u*u*6);for(let $=0,ae=0;$<u;$++)for(let oe=0;oe<u;oe++){const pe=$*l+oe,J=pe+1,he=pe+l,Ae=he+1;v[ae++]=pe,v[ae++]=he,v[ae++]=J,v[ae++]=J,v[ae++]=he,v[ae++]=Ae}const y=Ra(i);s.add(new Qe(new ut({attributes:{position:{data:m},normal:{data:x}},index:v}),a({map:y,roughness:.96,color:"#b8a898"},{SOIL:1})));const T=xe.create(),P=Ke.create(),O=Ke.create(),G=[1,0,0],V=[0,1,0],se=[0,0,1],te=($,ae,oe)=>(Ke.fromAxisAngle(P,G,$),Ke.multiply(P,P,Ke.fromAxisAngle(O,V,ae)),Ke.multiply(P,P,Ke.fromAxisAngle(O,se,oe)));function X($,ae,oe,pe,J,he){const Ae=new Float32Array(pe*16),ce=he?new Float32Array(pe*3):null;for(let fe=0;fe<pe;fe++){const Ee=J(fe);Ae.set(xe.compose(T,Ee.at,te(Ee.turn[0],Ee.turn[1],Ee.turn[2]),Ee.size),fe*16),ce&&ce.set(Ee.tint,fe*3)}const ie={position:{data:new Float32Array($)},normal:{data:On($,ae)},instanceMatrix:{data:Ae,size:16,instanced:!0}};ce&&(ie.instanceColor={data:ce,size:3,instanced:!0}),s.add(new Qe(new ut({attributes:ie,instances:pe}),oe))}const ne=[],ue=8,le=2,me=($,ae)=>{const oe=$/ue-.5,pe=(ae/le-.5)*.5;return[oe,-Math.abs(pe)*.35+oe*oe*.18,pe]};for(let $=0;$<le;$++)for(let ae=0;ae<ue;ae++){const oe=me(ae,$),pe=me(ae+1,$),J=me(ae+1,$+1),he=me(ae,$+1);ne.push(...oe,...J,...pe,...oe,...he,...J)}const be=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return X(ne,180,a({map:Pa(),roughness:.85},{LEAF:1},{cull:"none"}),t?340:180,()=>{const $=.3+Math.pow(i(),.8)*3.8,ae=i()*Math.PI*2,oe=Math.cos(ae)*$,pe=Math.sin(ae)*$,J=.14+i()*.22,he=[oe,Xe(oe,pe)+.008+i()*.02,pe],Ae=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],ce=[J,J,J*(.8+i()*.4)],ie=We(be[Math.floor(i()*be.length)]),fe=.6+i()*.5;return{at:he,turn:Ae,size:ce,tint:[ie[0]*fe,ie[1]*fe,ie[2]*fe]}},!0),X(Bn(Nn(.018,1,6,{top:.012}),Math.PI/2),70,a({color:"#3b2a1e",roughness:.9}),t?60:30,()=>{const $=.8+i()*3.4,ae=i()*Math.PI*2,oe=Math.cos(ae)*$,pe=Math.sin(ae)*$,J=.25+i()*.7,he=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[oe,Xe(oe,pe)+.012,pe],turn:he,size:[J,.7+i()*.8,.7+i()*.8]}},!1),X(Dn(1,2),180,a({color:"#6d655c",roughness:.7}),36,()=>{const $=1.6+i()*2.8,ae=i()*Math.PI*2,oe=Math.cos(ae)*$,pe=Math.sin(ae)*$,J=.03+i()*.07,he=[i()*3,i()*3,i()*3],Ae=[J*(1+i()*.6),J*.6,J];return{at:[oe,Xe(oe,pe)+J*.3,pe],turn:he,size:Ae,tint:Ca(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density($){e.uniforms.uFog.value[3]=$}}}}var Et={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function La(e){const n=atob(e),r=new Uint8Array(n.length);for(let i=0;i<n.length;i++)r[i]=n.charCodeAt(i);return new Int16Array(r.buffer)}function Na({species:e,quality:n,seed:r=Et?.seed??7,warmSeconds:i=9}){const t=ua(e,{seed:r});let s=!1;try{s=!!Et&&Et.counts.join()===t.snakes.map(G=>G.n).join()&&t.restore(La(Et.q))}catch{s=!1}const a=fa({shadowSize:n==="high"?2048:1024}),u=za(a,{quality:n}),l=e.map((G,V)=>Ma(G,V,t,{quality:n,light:a})),p=new Qe;p.add(u.root);for(const G of l)p.add(G.group);const m=new Qe;for(const G of l)m.add(G.shadow);const x=s?40:Math.round(i*60);let S=0;function v(G=12){const V=performance.now();for(;S<x&&performance.now()-V<G;)t.step(),S++;return S/x}let y=0;const T=e.map((G,V)=>t.headOf(V));function P(G,V){t.update(G);for(const te of l)te.update(V);let se=0;e.forEach((te,X)=>{const ne=t.headOf(X);se+=Math.hypot(ne.x-T[X].x,ne.y-T[X].y,ne.z-T[X].z),T[X]=ne}),y+=(Math.min(1,se/Math.max(G,.001)/1.4)-y)*Math.min(1,G*3)}function O(){return e.map((G,V)=>{const se=t.headOf(V),te=t.snakes[V];return{id:G.id,x:Math.round(se.x*100)/100,y:Math.round(se.y*100)/100,z:Math.round(se.z*100)/100,state:te.held>=0?"held":te.pause>0?"resting":te.curious>.2?"curious":"crawling"}})}return{sim:t,world:u,bodies:l,root:p,shadows:m,light:a,grown:s,get warm(){return S>=x},get activity(){return y},warmSlice:v,update:P,snapshot:O}}var Da=`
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
`,Ba=`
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
`,Oa=`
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
`;function Ia({quality:e,nest:n}){const r=e==="high";return function({renderer:t,scene:s,camera:a}){const u=n.light,l=u.background,p=t.target(u.shadowSize,u.shadowSize,{depth:"shadow"});u.uniforms.tKeyShadow.value=p.depthTexture,u.uniforms.uKeyShadow.value[2]=1;const m={uFocus:{value:2},uAperture:{value:r?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:r?1:0}},x=new xt({width:1,height:1,data:new Uint8Array([255,255,255,255])}),S=zt(Da,{tDepth:{value:null},uProjInv:{value:a.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),v=zt(Ba,{tColor:{value:null},tDepth:{value:null},tAO:{value:x},uTexel:{value:[0,0]},...m},{defines:{TAPS:r?96:56}}),y=zt(Oa,{tColor:{value:null},tDepth:{value:null},tAO:{value:x},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...m});let T=null,P=null,O=null,G=1,V=1,se=1;function te(){T?.dispose(),P?.dispose(),O?.dispose(),P=null;const X=Math.max(1,Math.round(G*se)),ne=Math.max(1,Math.round(V*se));T=t.target(X,ne,{depth:"texture",samples:4}),O=t.target(Math.ceil(X/2),Math.ceil(ne/2));for(const ue of[v,y])ue.uniforms.tColor.value=T.texture,ue.uniforms.tDepth.value=T.depthTexture;v.uniforms.uTexel.value=[1/X,1/ne],y.uniforms.tDof.value=O.texture,m.uMaxR.value=(r?24:16)*Math.max(.6,ne/900),r&&(P=t.target(Math.ceil(X/2),Math.ceil(ne/2),{format:"rgba8"}),S.uniforms.tDepth.value=T.depthTexture,v.uniforms.tAO.value=P.texture,y.uniforms.tAO.value=P.texture)}return{uniforms:m,render(X){T||te(),y.uniforms.uTime.value+=X||.016,m.uNear.value=a.near,m.uFar.value=a.far,t.setTarget(p),t.clear(0,0,0,0),t.render(n.shadows,u.shadowCamera),t.setTarget(T),t.clear(l[0],l[1],l[2],1),t.render(s,a),P&&(S.uniforms.uProjY.value=a.projection[5],S.render(t,P)),v.render(t,O),y.render(t,null)},setPixelRatio(X){se=X,T&&te()},setSize(X,ne){G=X,V=ne,te()},dispose(){T?.dispose(),P?.dispose(),O?.dispose(),p.dispose(),x.dispose()}}}}var He=class{constructor(e=0,n=0,r=0){this.x=e,this.y=n,this.z=r}set(e,n,r){return this.x=e,this.y=n,this.z=r,this}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}times(e){return this.x*=e,this.y*=e,this.z*=e,this}lerp(e,n){return this.x+=(e.x-this.x)*n,this.y+=(e.y-this.y)*n,this.z+=(e.z-this.z)*n,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(e){return Math.hypot(this.x-e.x,this.y-e.y,this.z-e.z)}},_t=(e,n,r)=>e<n?n:e>r?r:e;function Ua({nest:e,camera:n,canvas:r,fog:i,lens:t,onHero:s,onGrab:a,onFirstTouch:u}){const{sim:l,bodies:p}=e,m=new He(n.position[0],n.position[1],n.position[2]),x=()=>new He(-n.world[8],-n.world[9],-n.world[10]),S=new He(0,.25,0),v=new He,y=new He(0,.25,0),T={r:2.2,theta:.6,phi:.95},P={r:1.5,theta:.6,phi:.95};let O="cinematic",G=0,V=0,se=0,te=!1,X=!0,ne=0;const ue={x:0,y:.3,z:0,r:1.4,set:!1};function le(g){let E=0,k=0,w=0;const _=l.pos,L=l.total;for(let D=0;D<L;D++)E+=_[D*3],k+=_[D*3+1],w+=_[D*3+2];E/=L,k/=L,w/=L;let z=0;for(let D=0;D<L;D++){const W=_[D*3]-E,re=_[D*3+1]-k,j=_[D*3+2]-w,R=W*W+re*re+j*j;R>z&&(z=R)}const N=Math.sqrt(z)+.16,U=ue.set?1-Math.exp(-g*1.5):1;ue.x+=(E-ue.x)*U,ue.y+=(k-ue.y)*U,ue.z+=(w-ue.z)*U,ue.r+=(N-ue.r)*U,ue.set=!0}function me(){const g=n.fov*Math.PI/360,E=Math.atan(Math.tan(g)*(r.clientWidth/Math.max(1,r.clientHeight)));return ue.r/Math.sin(Math.min(g,E))*.88}function be(g="user"){X=!0,V=0,te=!1,ae="knot",O==="free"&&(P.r=me(),P.phi=.84),s?.(-1,g)}let $=2,ae="knot",oe=!0,pe=!1;const J=new Map;let he=null,Ae=0,ce=0;const ie={n:new He(0,0,1),p:new He},fe=new He,Ee={origin:new He,direction:new He};function _e(g){const E=r.getBoundingClientRect(),k=n.ray((g.clientX-E.left)/E.width*2-1,-((g.clientY-E.top)/E.height)*2+1);return Ee.origin.set(k.origin[0],k.origin[1],k.origin[2]),Ee.direction.set(k.direction[0],k.direction[1],k.direction[2]),Ee}function we(g,E){const k=g.direction.dot(ie.n);if(Math.abs(k)<1e-9)return null;const w=((ie.p.x-g.origin.x)*ie.n.x+(ie.p.y-g.origin.y)*ie.n.y+(ie.p.z-g.origin.z)*ie.n.z)/k;return w<0?null:E.set(g.origin.x+g.direction.x*w,g.origin.y+g.direction.y*w,g.origin.z+g.direction.z*w)}function Re(g){const E=_e(g);return l.pick(E.origin.x,E.origin.y,E.origin.z,E.direction.x,E.direction.y,E.direction.z)}function Te(g){const E=_e(g);for(let k=.05;k<30;k+=.02){const w=E.origin.x+E.direction.x*k,_=E.origin.y+E.direction.y*k,L=E.origin.z+E.direction.z*k;if(_<=Xe(w,L)+.02)return new He(w,_,L)}return null}function Ne(){se=0,pe||(pe=!0,u?.())}function Me(g,E="user"){const k=X;G=(g+p.length)%p.length,X=!1,V=0,te=!0,ae="hero",k&&O==="free"&&(P.r=Math.min(P.r,1.5)),s?.(G,E)}function De(){const g=p[G],E=g.sp,k=g.frameAt(E.headLen*E.radius*.45/E.length),w=l.headOf(G),_=Math.hypot(w.x,w.z)||1,L=(k.sd[0]*w.x+k.sd[2]*w.z)/_>=0?1:-1;let z=k.sd[0]*L*.8+k.dr[0]*.75-k.t[0]*.2,N=k.sd[1]*L*.8+k.dr[1]*.75-k.t[1]*.2,U=k.sd[2]*L*.8+k.dr[2]*.75-k.t[2]*.2;N=Math.max(N,.4);const D=Math.hypot(z,N,U)||1;return{theta:Math.atan2(U/D,z/D),phi:Math.acos(N/D)}}function ke(){let g=(G+1)%p.length,E=-1e9;for(let k=0;k<p.length;k++){if(k===G)continue;const w=l.headOf(k);let _=0;for(let z=0;z<l.total;z++){if(l.owner[z]===k)continue;const N=l.pos[z*3]-w.x,U=l.pos[z*3+2]-w.z;N*N+U*U<.03&&l.pos[z*3+1]>w.y+.02&&_++}const L=w.y*2+Math.hypot(w.x,w.z)*.4-_*.6+Math.random()*.3+(k===(G+1)%p.length?.15:0);L>E&&(E=L,g=k)}return g}function h(g){if(r.setPointerCapture?.(g.pointerId),J.set(g.pointerId,{x:g.clientX,y:g.clientY}),Ne(),J.size===2){he?.kind==="grab"&&(l.endGrab(),a?.(-1));const[k,w]=[...J.values()];Ae=Math.hypot(k.x-w.x,k.y-w.y),ce=P.r,he={kind:"pinch"};return}const E=Re(g);E?(O="free",ie.n.copy(x()).times(-1),ie.p.set(E.x,E.y,E.z),l.startGrab(E.snake,E.node,E.x,E.y,E.z),he={kind:"grab",x:g.clientX,y:g.clientY,t:performance.now(),moved:0,snake:E.snake,point:E},a?.(E.snake)):he={kind:"orbit",x:g.clientX,y:g.clientY,t:performance.now(),moved:0}}function A(g){const E=J.get(g.pointerId);if(g.pointerType==="mouse"&&!he){const _=Te(g);_&&l.setPointer(!0,_.x,_.y,_.z)}if(!E)return;const k=g.clientX-E.x,w=g.clientY-E.y;if(E.x=g.clientX,E.y=g.clientY,!!he){if(Ne(),he.kind==="pinch"&&J.size>=2){const[_,L]=[...J.values()],z=Math.hypot(_.x-L.x,_.y-L.y);P.r=_t(ce*(Ae/Math.max(z,1)),.75,8),O="free";return}if(he.moved+=Math.abs(k)+Math.abs(w),he.kind==="grab"){const _=_e(g);if(we(_,fe)){const L=Xe(fe.x,fe.z)+.05;l.moveGrab(fe.x,Math.max(fe.y,L),fe.z),l.setPointer(!0,fe.x,fe.y,fe.z)}}else if(he.kind==="orbit"&&he.moved>4){O="free",X||(te=!1),P.theta-=k*.0062,P.phi=_t(P.phi-w*.0048,.28,1.38);const _=Te(g);_&&l.setPointer(!0,_.x,_.y,_.z)}}}function Y(g){if(J.delete(g.pointerId),!he)return;const E=performance.now()-(he.t??0)<320&&(he.moved??0)<8;if(he.kind==="grab")l.endGrab(),a?.(-1),E&&(O="free",Me(he.snake,"tap"));else if(he.kind==="orbit"&&E){const k=Te(g);k&&!X&&(y.copy(k),ae="point",te=!1,O="free")}J.size===0&&(he=null,g.pointerType!=="mouse"&&l.setPointer(!1))}function Z(g){g.preventDefault(),Ne(),O="free",P.r=_t(P.r*Math.exp(g.deltaY*.0012),.75,8)}function b(){he||l.setPointer(!1)}r.style.touchAction="none",r.addEventListener("pointerdown",h),r.addEventListener("pointermove",A),r.addEventListener("pointerup",Y),r.addEventListener("pointercancel",Y),r.addEventListener("pointerleave",b),r.addEventListener("wheel",Z,{passive:!1});const I=new He,o=new He,d=()=>r.clientHeight>r.clientWidth*1.15;let c=0,f=!0,F=!1;function M(g){const E=m.x,k=m.y,w=m.z,_=g.x-E,L=g.y-k,z=g.z-w,N=_*_+L*L+z*z;if(N<1e-6)return!1;for(let U=0;U<l.total;U++){if(l.owner[U]===G&&l.index[U]<14)continue;const D=l.pos[U*3]-E,W=l.pos[U*3+1]-k,re=l.pos[U*3+2]-w,j=(D*_+W*L+re*z)/N;if(j<=.04||j>=.9)continue;const R=D-_*j,K=W-L*j,Q=re-z*j,H=l.rad[U]*.9;if(R*R+K*K+Q*Q<H*H)return!0}return!1}function B(g,E){se+=g,O==="free"&&oe&&se>16&&!he&&(O="cinematic",X||(te=!0,ae="hero"));const k=r.clientWidth/Math.max(1,r.clientHeight),w=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(k,.2))*180/Math.PI);if(Math.abs(n.fov-w)>.05&&n.perspective(w),le(g),O==="cinematic"&&X)V+=g,V>(ne===0?10:7)&&(ne=1,Me(ke(),"auto")),P.theta+=g*.09,P.r=me(),P.phi=.84+.05*Math.sin(E*.11);else if(O==="cinematic"){V+=g,V>11&&(++ne%4===0?be("auto"):Me(ke(),"auto"));const j=De(),R=.3*Math.sin(E*.05+G);let K=j.theta+R-P.theta;K=Math.atan2(Math.sin(K),Math.cos(K)),P.theta+=K*Math.min(1,g*.5),P.r=1.05+.25*Math.sin(E*.13),P.phi=Math.min(1.2,Math.max(.55,j.phi))+.08*Math.sin(E*.09)}const _=p[G].headPoint();if(f&&X)S.set(ue.x,ue.y,ue.z),v.copy(S),T.r=P.r=me(),T.phi=P.phi=.84,T.theta=P.theta=.9;else if(f){S.copy(_),v.copy(_);const j=De();P.theta=T.theta=j.theta,T.r=P.r=1.15,T.phi=P.phi=Math.min(1.2,Math.max(.55,j.phi))}X?v.set(ue.x,ue.y,ue.z):te&&O==="free"&&T.r>2.2?v.set(0,.3,0).lerp(_,_t((3.2-T.r)/1,0,1)):te?v.copy(_):O==="free"&&ae==="point"?v.lerp(y,Math.min(1,g*.8)):v.copy(S);const L=F?1:1-Math.exp(-g*(O==="cinematic"?1.4:2.6)),z=F?1:1-Math.exp(-g*2.2);if(F&&!X&&O==="cinematic"){const j=De();P.theta=j.theta,P.phi=Math.min(1.2,Math.max(.55,j.phi)),P.r=1.15}if(S.lerp(v,L),T.r+=(P.r-T.r)*z,T.phi+=(P.phi-T.phi)*z,T.theta+=(P.theta-T.theta)*z,f&&X&&($=T.r,f=!1),f){for(let j=0;j<14;j++){const R=Math.max(.22,T.phi+c);if(m.set(S.x+T.r*Math.sin(R)*Math.cos(T.theta),S.y+T.r*Math.cos(R),S.z+T.r*Math.sin(R)*Math.sin(T.theta)),!M(_))break;c=Math.max(-.62,c-.05)}$=m.distanceTo(_),f=!1}if(X)c+=(0-c)*Math.min(1,g*2);else if(O==="cinematic"||te&&!he){const j=M(_);c+=j?-g*(O==="cinematic"?.55:.3):g*.12,c=Math.max(-.62,Math.min(0,c))}else c+=(0-c)*Math.min(1,g);const N=Math.max(.22,T.phi+c);m.set(S.x+T.r*Math.sin(N)*Math.cos(T.theta),S.y+T.r*Math.cos(N),S.z+T.r*Math.sin(N)*Math.sin(T.theta));const U=Xe(m.x,m.z)+(O==="cinematic"?.32:.12);m.y<U&&(m.y=U);for(let j=0;j<2;j++)for(let R=0;R<l.total;R++){const K=m.x-l.pos[R*3],Q=m.y-l.pos[R*3+1],H=m.z-l.pos[R*3+2],ee=l.rad[R]+n.near*2+.05,de=K*K+Q*Q+H*H;if(de>=ee*ee||de<1e-10)continue;const ve=Math.sqrt(de),ye=(ee-ve)/ve;m.x+=K*ye,m.y+=Q*ye,m.z+=H*ye}const D=X?T.r*(d()?.075:0):T.r*(d()?.1:.08);n.place([m.x,m.y,m.z],[S.x,S.y-D,S.z]),i&&(i.density=.23/Math.max(1,m.distanceTo(S)));let W=y;if(ae==="knot")W=o.set(ue.x,ue.y,ue.z);else if(ae==="hero"){W=o.copy(m).sub(_);const j=W.length()||1;W.times(Math.min(j*.5,p[G].sp.radius*.45)/j).add(_)}const re=I.copy(W).sub(m).dot(x());$+=(Math.max(.15,re)-$)*(1-Math.exp(-g*3.2)),F&&($=Math.max(.15,re)),t&&(t.uniforms.uFocus.value=$),F=!1}function C(){r.removeEventListener("pointerdown",h),r.removeEventListener("pointermove",A),r.removeEventListener("pointerup",Y),r.removeEventListener("pointercancel",Y),r.removeEventListener("pointerleave",b),r.removeEventListener("wheel",Z)}return{update:B,dispose:C,setHero:Me,setOverview:be,pickVisible:()=>ke(),cut(){F=!0},get hero(){return X?-1:G},get overview(){return X},get mode(){return O},get focus(){return $},setCinematic(g){oe=g,O=g?"cinematic":"free",g&&!X&&(te=!0,ae="hero")},nudge(g){const E=p.length,k=X?-1:G,w=((k+1+g)%(E+1)+(E+1))%(E+1)-1;w<0?be("user"):(Me(w,"user"),O==="free"&&(te=!0))},get lens(){return t},set lens(g){t=g}}}function Ha(){let e=null,n=null,r=null,i=null,t=!1,s=null;function a(){const m=e.sampleRate*2,x=e.createBuffer(1,m,e.sampleRate),S=x.getChannelData(0);let v=0;for(let y=0;y<m;y++){const T=Math.random()*2-1;v=.97*v+.03*T,S[y]=v*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return x}function u(){if(e)return;const m=globalThis.AudioContext||globalThis.webkitAudioContext;if(!m)return;e=new m,n=e.createGain(),n.gain.value=t?0:.8,n.connect(e.destination),s=a();const x=e.createBufferSource();x.buffer=s,x.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,r=e.createGain(),r.gain.value=0,x.connect(i).connect(r).connect(n),x.start();const S=e.createBufferSource();S.buffer=s,S.loop=!0,S.playbackRate.value=.5;const v=e.createBiquadFilter();v.type="lowpass",v.frequency.value=160;const y=e.createGain();y.gain.value=.05,S.connect(v).connect(y).connect(n),S.start()}function l(m){if(!e||!r)return;const x=e.currentTime;r.gain.setTargetAtTime(.015+m*.16,x,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,x,.3)}function p(){if(!e||t)return;const m=e.currentTime,x=e.createBufferSource();x.buffer=s,x.playbackRate.value=1.6;const S=e.createBiquadFilter();S.type="highpass",S.frequency.value=3500;const v=e.createBiquadFilter();v.type="peaking",v.frequency.value=6e3,v.gain.value=8;const y=e.createGain();y.gain.setValueAtTime(0,m),y.gain.linearRampToValueAtTime(.35,m+.06),y.gain.exponentialRampToValueAtTime(.001,m+.9),x.connect(S).connect(v).connect(y).connect(n),x.start(m,Math.random()),x.stop(m+1)}return{start:u,update:l,hiss:p,resume(){e?.resume?.()},setMuted(m){t=m,n&&n.gain.setTargetAtTime(m?0:.8,e.currentTime,.05)},get started(){return!!e}}}var nt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],Ga={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function Qa(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function ja(e,n={}){globalThis.clarity={aiDiscover:Vt,getAIAuditLog:Rn,clock:Ve,game:()=>Vt().find(r=>r.component===e)??null,...n}}function Wa(){try{const e=location.hash.slice(1);if(e==="high"||e==="low")return e;const n=new URLSearchParams(location.search).get("q");if(n==="high"||n==="low")return n}catch{}return"high"}function qa(e){const n=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?n?1.5:1.75:n?1.25:1.5}function Ka(){try{return window.top===window.self}catch{return!1}}function Va({children:e}={}){return Rt(()=>{const n=Oe(Wa()),r=Oe(Ka()),i=Oe(-1),t=Oe(!0),s=Oe(!1),a=Oe(0),u=Oe(!0),l=Oe(-1),p=Oe(!0),m=Oe(!1),x=Oe([]),S=Oe(Qa()),v=Oe(!0),y=$e(()=>Ga.en),T=$e(()=>i.get()<0?y.get().knot:nt[i.get()].en.name),P=$e(()=>i.get()<0?y.get().knotSub:nt[i.get()].latin),O=$e(()=>i.get()<0?y.get().knotFact:nt[i.get()].en.fact),G=$e(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),V=$e(()=>l.get()>=0?nt[l.get()].en.name:""),se=$e(()=>[{k:-1,id:"knot",name:y.get().knot,on:i.get()<0}].concat(nt.map((q,ge)=>({k:ge,id:q.id,name:q.en.name,on:ge===i.get()})))),te=Na({species:nt,quality:n.get(),warmSeconds:n.get()==="high"?9:7}),X=Ia({quality:n.get(),nest:te}),ne=Ha();let ue=null,le=null,me=0,be=0,$=0;function ae(q){le&&(q<0?le.setOverview("user"):le.setHero(q,"user"))}function oe(q){le&&le.nudge(q)}function pe(){v.set(!v.get()),be=0}function J(){t.set(!t.get()),le&&le.setCinematic(t.get())}function he(){u.set(!u.get()),ne.setMuted(!u.get()),u.get()&&(ne.start(),ne.resume())}function Ae(q){if(q!==n.get()){try{const ge=new URL(location.href);ge.searchParams.delete("q"),ge.hash=q,history.replaceState(null,"",ge.toString())}catch{}location.reload()}}function ce(){if(!ue)return;const q=document.createElement("a");q.href=ue.screenshot("image/png"),q.download="serpentine-"+(i.get()<0?"knot":nt[i.get()].id)+".png",q.click()}function ie(q){ue=q,le=Ua({nest:te,camera:q.camera,canvas:q.canvas,fog:te.world.fog,lens:q.effects,onHero:ge=>{i.set(ge),v.set(!0),be=0},onGrab:ge=>{l.set(ge),ge>=0&&ne.hiss()},onFirstTouch:()=>{p.set(!1),u.get()&&(ne.start(),ne.resume())}})}function fe(q){if(!te.warm){a.set(Math.round(te.warmSlice(14)*100));return}!s.get()&&le&&(x.set(te.snapshot()),s.set(!0)),te.update(q,Ve.elapsed),le&&le.update(q,Ve.elapsed),ne.update(te.activity),be=be+q,v.get()&&be>7&&v.set(!1),me=me+q,me>.5&&(me=0,x.set(te.snapshot()))}function Ee(q){if(!le)return;if(q==="knot"||q==="all"||q===-1){le.setOverview("agent");return}const ge=nt.findIndex(Pe=>Pe.id===q||Pe.en.name===q);ge>=0&&le.setHero(ge,"agent")}const _e=na({object:te.root}),we=sa({class:"serp-scene",dpr:$e(()=>qa(n.get())),camera:{fov:30,near:.05,far:40},effects:X,onCreated:q=>ie(q),children:{default:[_e]}}),Re=Ce(()=>y.get().title),Te=document.createElement("b");Te.appendChild(Re);const Ne=Ce(()=>y.get().tagline),Me=document.createElement("i");Me.appendChild(Ne);const De=document.createTextNode("Clarity.js · its own renderer"),ke=document.createElement("span");ke.appendChild(De);const h=document.createElement("div");h.className="serp-plate",h.appendChild(Te),h.appendChild(Me),h.appendChild(ke);const A=Ce(()=>u.get()?"🔊":"🔇"),Y=document.createElement("button");Y.className="serp-chip",Y.addEventListener("click",q=>{he()}),Be(()=>{yt(Y,"aria-label",y.get().sound)}),Y.appendChild(A);const Z=wt(()=>r.get(),()=>{const q=document.createTextNode("📷"),ge=document.createElement("button");return ge.className="serp-chip",ge.setAttribute("data-testid","photo"),ge.addEventListener("click",Pe=>{ce()}),Be(()=>{yt(ge,"aria-label",y.get().photo)}),ge.appendChild(q),At(ge)}),b=document.createTextNode("?"),I=document.createElement("button");I.className="serp-chip",I.addEventListener("click",q=>{m.set(!m.get())}),I.appendChild(b);const o=document.createElement("div");o.className="serp-top",o.appendChild(Y),o.appendChild(Z),o.appendChild(I);const d=wt(()=>m.get(),()=>{const q=Ce(()=>y.get().about),ge=document.createElement("p");ge.appendChild(q);const Pe=Ce(()=>y.get().quality),Ye=document.createElement("span");Ye.appendChild(Pe);const pt=Ce(()=>y.get().high),lt=document.createElement("button");Be(()=>rt(lt,n.get()==="high"?"on":"")),lt.addEventListener("click",bt=>{Ae("high")}),lt.appendChild(pt);const Tt=Ce(()=>y.get().low),ct=document.createElement("button");Be(()=>rt(ct,n.get()==="low"?"on":"")),ct.addEventListener("click",bt=>{Ae("low")}),ct.appendChild(Tt);const Je=document.createElement("div");Je.className="serp-seg",Je.appendChild(Ye),Je.appendChild(lt),Je.appendChild(ct);const at=document.createElement("div");return at.className="serp-about",at.appendChild(ge),at.appendChild(Je),At(at)}),c=Ce(()=>G.get()),f=document.createElement("div");f.className="serp-card-k",f.appendChild(c);const F=Ce(()=>T.get()),M=document.createElement("h2");M.appendChild(F);const B=Ce(()=>P.get()),C=document.createElement("em");C.appendChild(B);const g=Ce(()=>O.get()),E=document.createElement("p");E.appendChild(g);const k=Mn(()=>se.get(),q=>q?.id,(q,ge)=>{const Pe=document.createElement("button");return Be(()=>rt(Pe,"serp-dot d-"+q.get().id+(q.get().on?" on":""))),Be(()=>{yt(Pe,"title",q.get().name)}),Be(()=>{yt(Pe,"aria-label",q.get().name)}),Pe.addEventListener("click",Ye=>{Ye.stopPropagation(),ae(q.get().k)}),At(Pe)},se),w=document.createElement("div");w.className="serp-dots",w.appendChild(k);const _=document.createElement("div");Be(()=>rt(_,"serp-card"+(v.get()?"":" collapsed"))),_.setAttribute("data-testid","species-card"),_.addEventListener("click",q=>{pe()}),_.appendChild(f),_.appendChild(M),_.appendChild(C),_.appendChild(E),_.appendChild(w);const L=document.createTextNode("‹"),z=document.createElement("button");z.className="serp-chip",z.addEventListener("click",q=>{oe(-1)}),z.setAttribute("aria-label","previous"),z.appendChild(L);const N=Ce(()=>t.get()?"● "+y.get().cinematic:"○ "+y.get().free),U=document.createElement("button");Be(()=>rt(U,"serp-chip wide"+(t.get()?" on":""))),U.setAttribute("data-testid","cinematic"),U.addEventListener("click",q=>{J()}),U.appendChild(N);const D=document.createTextNode("›"),W=document.createElement("button");W.className="serp-chip",W.addEventListener("click",q=>{oe(1)}),W.setAttribute("aria-label","next"),W.appendChild(D);const re=document.createElement("div");re.className="serp-nav",re.appendChild(z),re.appendChild(U),re.appendChild(W);const j=wt(()=>l.get()>=0,()=>{const q=document.createTextNode("✋ "),ge=Ce(()=>V.get()),Pe=document.createElement("div");return Pe.className="serp-held",Pe.appendChild(q),Pe.appendChild(ge),At(Pe)}),R=wt(()=>p.get()&&s.get(),()=>{const q=Ce(()=>S.get()?y.get().hintTouch:y.get().hint),ge=document.createElement("div");return ge.className="serp-hint",ge.appendChild(q),At(ge)}),K=Ce(()=>y.get().title),Q=document.createElement("div");Q.className="serp-loading-word",Q.appendChild(K);const H=document.createElement("i");Be(()=>_n(H,`width:${a.get()}%`));const ee=document.createElement("div");ee.className="serp-bar",ee.appendChild(H);const de=Ce(()=>y.get().loading),ve=document.createTextNode(" · "),ye=Ce(()=>a.get()),Ge=document.createTextNode("%"),Se=document.createElement("div");Se.className="serp-loading-label",Se.appendChild(de),Se.appendChild(ve),Se.appendChild(ye),Se.appendChild(Ge);const Ie=document.createElement("div");Be(()=>rt(Ie,"serp-loading"+(s.get()?" gone":""))),Ie.appendChild(Q),Ie.appendChild(ee),Ie.appendChild(Se);const Fe=document.createElement("div");return Be(()=>rt(Fe,"serp"+(s.get()?" is-ready":"")+(l.get()>=0?" is-holding":""))),Fe.appendChild(we),Fe.appendChild(h),Fe.appendChild(o),Fe.appendChild(d),Fe.appendChild(_),Fe.appendChild(re),Fe.appendChild(j),Fe.appendChild(R),Fe.appendChild(Ie),En(()=>{ja("Serpentine",{nest:te,sim:te.sim,rig:()=>le,scene:()=>ue}),Xn(q=>fe(q))}),Fe.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{const q=Ze(i.get());return ot({type:"read",component:"Serpentine",field:"hero",value:q}),q},snakes:()=>{const q=Ze(x.get());return ot({type:"read",component:"Serpentine",field:"snakes",value:q}),q},held:()=>{const q=Ze(l.get());return ot({type:"read",component:"Serpentine",field:"held",value:q}),q},cinematic:()=>{const q=Ze(t.get());return ot({type:"read",component:"Serpentine",field:"cinematic",value:q}),q}},snapshot:()=>{const q={hero:Ze(i.get()),snakes:Ze(x.get()),held:Ze(l.get()),cinematic:Ze(t.get())};return ot({type:"snapshot",component:"Serpentine",value:q}),q},read(q){if(Object.prototype.hasOwnProperty.call(this.readable,q))return this.readable[q]();xn("Serpentine",q,"read")},actionable:{focus:(...q)=>(ot({type:"act",component:"Serpentine",action:"focus",args:q}),wn(()=>Ee(...q)))},act(q,...ge){if(Object.prototype.hasOwnProperty.call(this.actionable,q))return this.actionable[q](...ge);throw ot({type:"unknown_action",component:"Serpentine",action:q}),new Error("[Clarity AI] Unknown action '"+q+"' on Serpentine. Declared: focus")},params:{focus:["id"]},docs:{focus:"── what an agent (or a person) can do ──────────────────────────────────────"},batch(q){return q(this)},forbidden:[]},Fe},"Serpentine")}/[?&]gpu\b/.test(location.search)&&ra(ia),(document.modelContext||navigator.modelContext)&&import("./webmcp-GNGTQ7MK.js").then(e=>e.autoWebMCP()),Sn(Va,document.getElementById("app"));
