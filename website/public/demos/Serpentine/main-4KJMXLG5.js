import{_aiAuditRecord as ot,_aiCall as wn,_aiCopy as Ze,_aiThrowForbidden as xn,_attr as yt,_child as ze,_class as rt,_component as Rt,_list as Mn,_nodes as pt,_onMount as En,_style as _n,_toNode as kn,_when as wt,aiDiscover as Vt,batch as Tn,computed as $e,effect as Be,getAIAuditLog as Rn,getOwner as Pn,isReactive as Pt,mount as Sn,onDispose as Xt,onMount as Fn,signal as Oe,untrack as Yt}from"./chunk-G5UCQDJK.js";var Ke={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,r){const i=Math.sin(r/2);return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=Math.cos(r/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,r){const i=n[0],t=n[1],s=n[2],a=n[3],c=r[0],l=r[1],m=r[2],h=r[3];return e[0]=i*h+a*c+t*m-s*l,e[1]=t*h+a*l+s*c-i*m,e[2]=s*h+a*m+i*l-t*c,e[3]=a*h-i*c-t*l-s*m,e},slerp(e,n,r,i){let t=r[0],s=r[1],a=r[2],c=r[3],l=n[0]*t+n[1]*s+n[2]*a+n[3]*c;l<0&&(l=-l,t=-t,s=-s,a=-a,c=-c);let m=1-i,h=i;if(l<.9995){const R=Math.acos(l),B=Math.sin(R);m=Math.sin((1-i)*R)/B,h=Math.sin(i*R)/B}const w=n[0]*m+t*h,P=n[1]*m+s*h,A=n[2]*m+a*h,g=n[3]*m+c*h,E=Math.hypot(w,P,A,g)||1;return e[0]=w/E,e[1]=P/E,e[2]=A/E,e[3]=g/E,e},look(e,n,r=[0,1,0]){let i=n[0],t=n[1],s=n[2],a=Math.hypot(i,t,s);if(a<1e-9)return e;i/=a,t/=a,s/=a;let c=r[1]*s-r[2]*t,l=r[2]*i-r[0]*s,m=r[0]*t-r[1]*i;a=Math.hypot(c,l,m),a<1e-6&&(c=1,l=0,m=0,a=1),c/=a,l/=a,m/=a;const h=t*m-s*l,w=s*c-i*m,P=i*l-t*c,A=c+w+s;if(A>0){const g=Math.sqrt(A+1)*2;e[3]=g/4,e[0]=(P-t)/g,e[1]=(i-m)/g,e[2]=(l-h)/g}else if(c>w&&c>s){const g=Math.sqrt(1+c-w-s)*2;e[3]=(P-t)/g,e[0]=g/4,e[1]=(h+l)/g,e[2]=(i+m)/g}else if(w>s){const g=Math.sqrt(1+w-c-s)*2;e[3]=(i-m)/g,e[0]=(h+l)/g,e[1]=g/4,e[2]=(t+P)/g}else{const g=Math.sqrt(1+s-c-w)*2;e[3]=(l-h)/g,e[0]=(i+m)/g,e[1]=(t+P)/g,e[2]=g/4}return e},fromEulerYXZ(e,n,r,i){const t=Math.cos(n/2),s=Math.cos(r/2),a=Math.cos(i/2),c=Math.sin(n/2),l=Math.sin(r/2),m=Math.sin(i/2);return e[0]=c*s*a+t*l*m,e[1]=t*l*a-c*s*m,e[2]=t*s*m-c*l*a,e[3]=t*s*a+c*l*m,e}},Ee={create(){const e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,r){const i=n[0],t=n[1],s=n[2],a=n[3],c=n[4],l=n[5],m=n[6],h=n[7],w=n[8],P=n[9],A=n[10],g=n[11],E=n[12],R=n[13],B=n[14],Q=n[15];for(let Y=0;Y<4;Y++){const ue=r[Y*4],ee=r[Y*4+1],J=r[Y*4+2],oe=r[Y*4+3];e[Y*4]=i*ue+c*ee+w*J+E*oe,e[Y*4+1]=t*ue+l*ee+P*J+R*oe,e[Y*4+2]=s*ue+m*ee+A*J+B*oe,e[Y*4+3]=a*ue+h*ee+g*J+Q*oe}return e},invert(e,n){const r=n[0],i=n[1],t=n[2],s=n[3],a=n[4],c=n[5],l=n[6],m=n[7],h=n[8],w=n[9],P=n[10],A=n[11],g=n[12],E=n[13],R=n[14],B=n[15],Q=r*c-i*a,Y=r*l-t*a,ue=r*m-s*a,ee=i*l-t*c,J=i*m-s*c,oe=t*m-s*l,fe=h*E-w*g,ce=h*R-P*g,ve=h*B-A*g,we=w*R-P*E,ne=w*B-A*E,re=P*B-A*R;let ie=Q*re-Y*ne+ue*we+ee*ve-J*ce+oe*fe;return ie?(ie=1/ie,e[0]=(c*re-l*ne+m*we)*ie,e[1]=(t*ne-i*re-s*we)*ie,e[2]=(E*oe-R*J+B*ee)*ie,e[3]=(P*J-w*oe-A*ee)*ie,e[4]=(l*ve-a*re-m*ce)*ie,e[5]=(r*re-t*ve+s*ce)*ie,e[6]=(R*ue-g*oe-B*Y)*ie,e[7]=(h*oe-P*ue+A*Y)*ie,e[8]=(a*ne-c*ve+m*fe)*ie,e[9]=(i*ve-r*ne-s*fe)*ie,e[10]=(g*J-E*ue+B*Q)*ie,e[11]=(w*ue-h*J-A*Q)*ie,e[12]=(c*ce-a*we-l*fe)*ie,e[13]=(r*we-i*ce+t*fe)*ie,e[14]=(E*Y-g*ee-R*Q)*ie,e[15]=(h*ee-w*Y+P*Q)*ie,e):Ee.identity(e)},perspective(e,n,r,i,t){const s=1/Math.tan(n/2),a=1/(i-t);return e.fill(0),e[0]=s/r,e[5]=s,e[10]=(t+i)*a,e[11]=-1,e[14]=2*t*i*a,e},ortho(e,n,r,i,t,s,a){const c=1/(n-r),l=1/(i-t),m=1/(s-a);return e.fill(0),e[0]=-2*c,e[5]=-2*l,e[10]=2*m,e[12]=(n+r)*c,e[13]=(t+i)*l,e[14]=(a+s)*m,e[15]=1,e},compose(e,n,r,i){const t=r[0],s=r[1],a=r[2],c=r[3],l=t+t,m=s+s,h=a+a,w=t*l,P=t*m,A=t*h,g=s*m,E=s*h,R=a*h,B=c*l,Q=c*m,Y=c*h;return e[0]=(1-(g+R))*i[0],e[1]=(P+Y)*i[0],e[2]=(A-Q)*i[0],e[3]=0,e[4]=(P-Y)*i[1],e[5]=(1-(w+R))*i[1],e[6]=(E+B)*i[1],e[7]=0,e[8]=(A+Q)*i[2],e[9]=(E-B)*i[2],e[10]=(1-(w+g))*i[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,r,i=[0,1,0]){let t=n[0]-r[0],s=n[1]-r[1],a=n[2]-r[2],c=Math.hypot(t,s,a)||1;t/=c,s/=c,a/=c;let l=i[1]*a-i[2]*s,m=i[2]*t-i[0]*a,h=i[0]*s-i[1]*t;c=Math.hypot(l,m,h),c<1e-6&&(l=1,m=0,h=0,c=1),l/=c,m/=c,h/=c;const w=s*h-a*m,P=a*l-t*h,A=t*m-s*l;return e[0]=l,e[1]=m,e[2]=h,e[3]=0,e[4]=w,e[5]=P,e[6]=A,e[7]=0,e[8]=t,e[9]=s,e[10]=a,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,r){const i=r[0],t=r[1],s=r[2],a=n[3]*i+n[7]*t+n[11]*s+n[15]||1;return e[0]=(n[0]*i+n[4]*t+n[8]*s+n[12])/a,e[1]=(n[1]*i+n[5]*t+n[9]*s+n[13])/a,e[2]=(n[2]*i+n[6]*t+n[10]*s+n[14])/a,e}},Jt=`#version 300 es
`,Zt=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,St=0,At=class{constructor({attributes:e={},index:n=null,count:r,instances:i,mode:t="triangles"}={}){this.id=++St,this.mode=t,this.attributes={};for(const[a,c]of Object.entries(e))this.attributes[a]={size:3,instanced:!1,dynamic:!1,version:1,...c,data:Array.isArray(c.data)?new Float32Array(c.data):c.data};this.index=n?{data:n,version:1}:null;const s=Object.values(this.attributes).find(a=>!a.instanced&&a.data);this.count=r??(n?n.length:s?s.data.length/s.size:0),this.instances=i,this._gpu=null,this._bounds=null,this._boundsOf=0,this._given=null}get bounds(){return this._given||this._measure()}_measure(){const e=this.attributes.position;if(!e||!e.data||e.instanced||e.size<3)return null;if(this._bounds&&this._boundsOf===e.version)return this._bounds;const n=e.data,r=e.size;let i=1/0,t=1/0,s=1/0,a=-1/0,c=-1/0,l=-1/0;for(let A=0;A+2<n.length;A+=r){const g=n[A],E=n[A+1],R=n[A+2];g<i&&(i=g),g>a&&(a=g),E<t&&(t=E),E>c&&(c=E),R<s&&(s=R),R>l&&(l=R)}if(i>a)return null;const m=(i+a)/2,h=(t+c)/2,w=(s+l)/2;let P=0;for(let A=0;A+2<n.length;A+=r){const g=(n[A]-m)**2+(n[A+1]-h)**2+(n[A+2]-w)**2;g>P&&(P=g)}return this._boundsOf=e.version,this._bounds={min:[i,t,s],max:[a,c,l],center:[m,h,w],radius:Math.sqrt(P)}}set bounds(e){if(!e){this._given=null;return}const n=e.center||(e.min&&e.max?[(e.min[0]+e.max[0])/2,(e.min[1]+e.max[1])/2,(e.min[2]+e.max[2])/2]:[0,0,0]),r=e.radius??(e.min&&e.max?Math.hypot(e.max[0]-e.min[0],e.max[1]-e.min[1],e.max[2]-e.min[2])/2:0);this._given={min:e.min||n.map(i=>i-r),max:e.max||n.map(i=>i+r),center:n,radius:r,given:!0}}touch(e){return this.attributes[e].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function ct({vertex:e,fragment:n,uniforms:r={},defines:i={},blend:t=null,depthTest:s=!0,depthWrite:a=!0,cull:c="back",polygonOffset:l=null,colorWrite:m=!0,feedback:h=null}){const w={id:++St,vertex:e,fragment:n,uniforms:r,defines:i,blend:t,depthTest:s,depthWrite:a,cull:c,polygonOffset:l,colorWrite:m,feedback:h,_key:null};return Cn?.(w),w}var Cn=null,xt=class{constructor({width:e,height:n=e,depth:r=0,data:i,format:t=r?"r8":"rgba8",filter:s="linear",wrap:a=r?"repeat":"clamp",mipmap:c=!1,srgb:l=!1,anisotropy:m=1}){this.width=e,this.height=n,this.depth=r,this.data=i,this.format=t,this.filter=s,this.wrap=a,this.mipmap=c,this.srgb=l,this.anisotropy=m,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Qe=class{constructor(e=null,n=null){this.geometry=e,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.cull=void 0,this.bounds=null,this.skin=null,this.world=Ee.create(),this._local=Ee.create(),this._q=Ke.create()}add(...e){for(const n of e)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(e){const n=this.children.indexOf(e);return n>=0&&(this.children.splice(n,1),e.parent=null),this}updateWorld(e){Ee.compose(this._local,this.position,this.quaternion||Ke.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),e?Ee.multiply(this.world,e,this._local):this.world.set(this._local);for(const n of this.children)n.updateWorld(this.world)}},Ft=class{constructor(){this.projection=Ee.create(),this.world=Ee.create(),this.view=Ee.create(),this.viewProjection=Ee.create(),this.inverseProjection=Ee.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(e=this.fov,n=this.aspect,r=this.near,i=this.far){return this.fov=e,this.aspect=n,this.near=r,this.far=i,this.isOrtho=!1,Ee.perspective(this.projection,e*Math.PI/180,n,r,i),this._sync()}ortho(e,n,r,i,t,s){return this.isOrtho=!0,this.near=t,this.far=s,Ee.ortho(this.projection,e,n,r,i,t,s),this._sync()}place(e,n,r){return this.position[0]=e[0],this.position[1]=e[1],this.position[2]=e[2],Ee.lookAt(this.world,e,n,r),this._sync()}shift(e,n,r){return this.position[0]+=e,this.position[1]+=n,this.position[2]+=r,this.world[12]+=e,this.world[13]+=n,this.world[14]+=r,this._sync()}_sync(){return Ee.invert(this.view,this.world),Ee.multiply(this.viewProjection,this.projection,this.view),Ee.invert(this.inverseProjection,this.projection),this._planes=null,this}sees(e){if(e.cull===!1)return!0;const n=e.geometry,r=e.bounds||n&&n.bounds;if(!r||e.cull!==!0&&!e.bounds&&!r.given&&!(e.material&&e.material.still&&!e.skin&&!n.instances))return!0;let i=this._planes;if(!i){i=this._planes=new Float32Array(24);const h=this.viewProjection;for(let w=0;w<6;w++){const P=w>>1,A=w&1?-1:1,g=h[3]+A*h[P],E=h[7]+A*h[4+P],R=h[11]+A*h[8+P],B=h[15]+A*h[12+P],Q=Math.hypot(g,E,R)||1;i[w*4]=g/Q,i[w*4+1]=E/Q,i[w*4+2]=R/Q,i[w*4+3]=B/Q}}const t=e.world,s=r.center,a=t[0]*s[0]+t[4]*s[1]+t[8]*s[2]+t[12],c=t[1]*s[0]+t[5]*s[1]+t[9]*s[2]+t[13],l=t[2]*s[0]+t[6]*s[1]+t[10]*s[2]+t[14],m=r.radius*Math.sqrt(Math.max(t[0]*t[0]+t[1]*t[1]+t[2]*t[2],t[4]*t[4]+t[5]*t[5]+t[6]*t[6],t[8]*t[8]+t[9]*t[9]+t[10]*t[10]));for(let h=0;h<24;h+=4)if(i[h]*a+i[h+1]*c+i[h+2]*l+i[h+3]<-m)return!1;return!0}project(e,n=[0,0,0]){return Ee.transformPoint(n,this.viewProjection,e)}ray(e,n,r=[0,0,0],i=[0,0,0]){const t=Ee.invert($t,this.viewProjection),s=Ee.transformPoint(en,t,[e,n,-1]),a=Ee.transformPoint(tn,t,[e,n,1]),c=a[0]-s[0],l=a[1]-s[1],m=a[2]-s[2],h=Math.hypot(c,l,m)||1;return r[0]=s[0],r[1]=s[1],r[2]=s[2],i[0]=c/h,i[1]=l/h,i[2]=m/h,{origin:r,direction:i}}toGround(e,n,r=0,i=[0,0,0]){const t=Ee.invert($t,this.viewProjection),s=Ee.transformPoint(en,t,[e,n,-1]),a=Ee.transformPoint(tn,t,[e,n,1]),c=a[1]-s[1];if(Math.abs(c)<1e-9)return null;const l=(r-s[1])/c;return l<0?null:(i[0]=s[0]+(a[0]-s[0])*l,i[1]=r,i[2]=s[2]+(a[2]-s[2])*l,i)}},$t=Ee.create(),en=[0,0,0],tn=[0,0,0],Ct=null,zn=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function Ln(e,{alpha:n=!1,antialias:r=!1,preserveDrawingBuffer:i=!1}={}){const t=e.getContext("webgl2",{alpha:n,antialias:r,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");const s=zn(t),a=p=>{throw new Error(`[clarity-gl] '${p}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},c=new Map,l={calls:0,triangles:0,programs:0,frames:0,restored:0,culled:0};let m=null,h=null,w=e.width,P=e.height,A=null,g=!1,E=!1,R=0;const B=new Set,Q=new Set,Y=()=>{E=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};Y(),e.addEventListener("webglcontextlost",p=>{p.preventDefault(),g=!0}),e.addEventListener("webglcontextrestored",()=>{Y(),R++,c.clear(),l.programs=0,l.restored++,A=null,m=null;for(const p in de)de[p]=void 0;for(const p of B)p._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,w,P),g=!1;for(const p of Q)try{p()}catch(N){console.error("[clarity-gl] onRestore:",N)}});function ue(p,N,ae,_){const v=t.createShader(p);if(t.shaderSource(v,N),t.compileShader(v),!t.getShaderParameter(v,t.COMPILE_STATUS)){const O=t.getShaderInfoLog(v)||"",G=+(O.match(/ERROR: \d+:(\d+)/)||[])[1],K=N.split(`
`),o=G?K.slice(Math.max(0,G-3),G+2).map((d,u)=>`${Math.max(1,G-2)+u}: ${d}`).join(`
`):"";throw t.deleteShader(v),Object.assign(new Error(`[clarity-gl] ${ae} shader did not compile
${O}
${o}`),{shader:{backend:"webgl2",stage:ae,log:O,line:G,source:N,material:_}})}return v}function ee(p){p._key||(p._key=Object.entries(p.defines).map(([K,o])=>`#define ${K} ${o}
`).join("")+"\0"+p.vertex+"\0"+p.fragment+(p.feedback?"\0"+Object.keys(p.feedback).join():""));let N=c.get(p._key);if(N)return N;const ae=Object.entries(p.defines).map(([K,o])=>`#define ${K} ${o}
`).join(""),_=ue(t.VERTEX_SHADER,Jt+ae+Zt+p.vertex,"vertex",p),v=ue(t.FRAGMENT_SHADER,Jt+ae+Zt+p.fragment,"fragment",p),O=t.createProgram();if(t.attachShader(O,_),t.attachShader(O,v),p.feedback&&t.transformFeedbackVaryings(O,Object.keys(p.feedback),t.SEPARATE_ATTRIBS),t.linkProgram(O),t.deleteShader(_),t.deleteShader(v),!t.getProgramParameter(O,t.LINK_STATUS)){const K=t.getProgramInfoLog(O)||"";throw Object.assign(new Error(`[clarity-gl] program did not link
`+K),{shader:{backend:"webgl2",stage:"link",log:K,material:p}})}N={id:++St,handle:O,uniforms:[],attributes:[],builtin:{}};let G=0;for(let K=0,o=t.getProgramParameter(O,t.ACTIVE_UNIFORMS);K<o;K++){const d=t.getActiveUniform(O,K),u=d.name.replace(/\[0\]$/,""),f=t.getUniformLocation(O,d.name),k=d.type;let y,Z=null;if(k===t.SAMPLER_2D||k===t.SAMPLER_2D_SHADOW||k===t.SAMPLER_3D||k===t.SAMPLER_CUBE)Z={unit:G++,target:k===t.SAMPLER_3D?t.TEXTURE_3D:k===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(k===t.FLOAT)y=d.size>1?b=>t.uniform1fv(f,b):b=>t.uniform1f(f,b);else if(k===t.FLOAT_VEC2)y=b=>t.uniform2fv(f,b);else if(k===t.FLOAT_VEC3)y=b=>t.uniform3fv(f,b);else if(k===t.FLOAT_VEC4)y=b=>t.uniform4fv(f,b);else if(k===t.FLOAT_MAT4)y=b=>t.uniformMatrix4fv(f,!1,b);else if(k===t.FLOAT_MAT3)y=b=>t.uniformMatrix3fv(f,!1,b);else if(k===t.INT||k===t.BOOL)y=b=>t.uniform1i(f,b);else if(k===t.INT_VEC2)y=b=>t.uniform2iv(f,b);else continue;const U={name:u,loc:f,set:y,sampler:Z};u==="modelMatrix"||u==="viewMatrix"||u==="projectionMatrix"||u==="cameraPosition"||u==="tBones"?N.builtin[u]=U:N.uniforms.push(U)}for(let K=0,o=t.getProgramParameter(O,t.ACTIVE_ATTRIBUTES);K<o;K++){const d=t.getActiveAttrib(O,K);d.name.startsWith("gl_")||N.attributes.push({name:d.name,loc:t.getAttribLocation(O,d.name),columns:d.type===t.FLOAT_MAT4?4:1})}return c.set(p._key,N),l.programs++,N}function J(p){if(p._gpu&&p._gpu.gl===t&&p._gpu.gen===R)return p._gpu;const N=new Map,ae=new Map,_=new Map;let v=null,O=0,G=0;return p._gpu={vaos:ae,gl:t,gen:R,lookups:_,buffer(K){const o=p.attributes[K];if(o.shared)return J(o.shared[0]).buffer(o.shared[1]);let d=N.get(K);return d||(d={handle:t.createBuffer(),version:0},N.set(K,d)),d.version!==o.version&&(t.bindBuffer(t.ARRAY_BUFFER,d.handle),d.version===0||d.bytes!==o.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,o.data,o.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),d.bytes=o.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,o.data),d.version=o.version),d.handle},index(){return p.index?(v||(v=t.createBuffer()),O!==p.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,v),t.bufferData(t.ELEMENT_ARRAY_BUFFER,p.index.data,t.STATIC_DRAW),O=p.index.version,G=p.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),G):0},get indexBuf(){return v},free(){for(const K of N.values())t.deleteBuffer(K.handle);for(const K of ae.values())t.deleteVertexArray(K);v&&t.deleteBuffer(v);for(const K of _.values())K.dispose()}}}function oe(p,N){const ae=J(p);let _=ae.vaos.get(N.id);const v=!_;v&&(_=t.createVertexArray(),ae.vaos.set(N.id,_)),t.bindVertexArray(_);for(const G of N.attributes){const K=p.attributes[G.name];if(!K){if(G.columns===4)for(let f=0;f<4;f++)t.vertexAttrib4f(G.loc+f,f===0?1:0,f===1?1:0,f===2?1:0,f===3?1:0);else{const f=G.name==="color"||G.name==="instanceColor"?1:0;t.vertexAttrib4f(G.loc,f,f,f,G.name==="skinWeight"?0:1)}continue}const o=ae.buffer(G.name);if(!v)continue;t.bindBuffer(t.ARRAY_BUFFER,o);const d=K.size/G.columns,u=G.columns>1?K.size*4:0;for(let f=0;f<G.columns;f++)t.enableVertexAttribArray(G.loc+f),t.vertexAttribPointer(G.loc+f,d,t.FLOAT,!1,u,f*d*4),t.vertexAttribDivisor(G.loc+f,K.instanced?1:0)}const O=ae.index();return v&&p.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,ae.indexBuf),O}const fe=(p,N,ae,_,v=1)=>{const O=N==="nearest"?t.NEAREST:t.LINEAR,G=ae==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;if(v>1&&_&&N!=="nearest"){const K=t.getExtension("EXT_texture_filter_anisotropic");K&&t.texParameterf(p,K.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v,t.getParameter(K.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1))}t.texParameteri(p,t.TEXTURE_MIN_FILTER,_?t.LINEAR_MIPMAP_LINEAR:O),t.texParameteri(p,t.TEXTURE_MAG_FILTER,O),t.texParameteri(p,t.TEXTURE_WRAP_S,G),t.texParameteri(p,t.TEXTURE_WRAP_T,G),p===t.TEXTURE_3D&&t.texParameteri(p,t.TEXTURE_WRAP_R,G)};function ce({width:p,height:N,data:ae=null,format:_="rgba8",filter:v="linear",wrap:O="clamp",compare:G=!1,mipmap:K=!1,srgb:o=!1,anisotropy:d=1}){const u=Ct&&Ct.formats[_],[f,k,y]=u?[]:s[_]||a(_);let Z=ae;const U={tex:null,target:t.TEXTURE_2D,width:p,height:N,update(b){if(Z=b,u){t.deleteTexture(U.tex),U._make();return}t.bindTexture(t.TEXTURE_2D,U.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,p,N,k,y,b),K&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(U.tex),B.delete(U)},_make(){if(U.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,U.tex),u){Ct.upload(t,u,{width:p,height:N,format:_,srgb:o,levels:Array.isArray(Z)?Z:[Z]}),fe(t.TEXTURE_2D,v,O,Array.isArray(Z)&&Z.length>1,d);return}t.texImage2D(t.TEXTURE_2D,0,f,p,N,0,k,y,Z),K&&t.generateMipmap(t.TEXTURE_2D),fe(t.TEXTURE_2D,_==="depth"&&!G?"nearest":v,O,K,d),G&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return U._make(),B.add(U),U}function ve({size:p,width:N=p,height:ae=p,depth:_=p,data:v,filter:O="linear",wrap:G="repeat",format:K="r8"}){const[o,d,u]=s[K];let f=v;const k={tex:null,target:t.TEXTURE_3D,width:N,height:ae,depth:_,update(y){f=y,t.bindTexture(t.TEXTURE_3D,k.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,N,ae,_,d,u,y)},dispose(){t.deleteTexture(k.tex),B.delete(k)},_make(){k.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,k.tex),t.texImage3D(t.TEXTURE_3D,0,o,N,ae,_,0,d,u,f),fe(t.TEXTURE_3D,O,G)}};return k._make(),B.add(k),k}function we(p){let N=p._gpu;return!N||N.gl!==t?(N=p._gpu=p.depth?ve({width:p.width,height:p.height,depth:p.depth,data:p.data,filter:p.filter,wrap:p.wrap,format:p.format}):ce(p),N.version=p.version,N.gl=t):N.version!==p.version&&(N.update(p.data),N.version=p.version),N}function ne(p,N,{format:ae="rgba16f",depth:_=!1,samples:v=0,filter:O="linear",wrap:G="clamp"}={}){p=Math.max(1,p|0),N=Math.max(1,N|0),ae==="rgba16f"&&!E&&(ae="rgba8");const K=_==="shadow";let o=[];const d={width:p,height:N,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){o.forEach(u=>u()),o=[],d.texture?.dispose(),d.depthTexture?.dispose(),B.delete(d)},_make(){const u=t.createFramebuffer();if(o=[()=>t.deleteFramebuffer(u)],d.fbo=d.draw=u,d.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,u),K?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,d.texture.tex,0),d.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,d.depthTexture.tex,0);else if(_){const f=t.createRenderbuffer();o.push(()=>t.deleteRenderbuffer(f)),t.bindRenderbuffer(t.RENDERBUFFER,f),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,p,N),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,f)}if(v>0&&!K){const f=t.createFramebuffer(),k=t.createRenderbuffer(),y=Math.min(v,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,f),t.bindRenderbuffer(t.RENDERBUFFER,k),t.renderbufferStorageMultisample(t.RENDERBUFFER,y,s[ae][0],p,N),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,k);let Z=null;_&&(Z=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,Z),t.renderbufferStorageMultisample(t.RENDERBUFFER,y,t.DEPTH_COMPONENT24,p,N),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,Z)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(d.draw=f,d.resolveBits=t.COLOR_BUFFER_BIT|(_==="texture"?t.DEPTH_BUFFER_BIT:0),o.push(()=>{t.deleteFramebuffer(f),t.deleteRenderbuffer(k),Z&&t.deleteRenderbuffer(Z)})):(t.deleteFramebuffer(f),t.deleteRenderbuffer(k),Z&&t.deleteRenderbuffer(Z))}t.bindFramebuffer(t.FRAMEBUFFER,m?m.draw:null)}};return K||(d.texture=ce({width:p,height:N,format:ae,filter:O,wrap:G})),(_==="texture"||K)&&(d.depthTexture=ce({width:p,height:N,format:"depth",compare:K,filter:K?"linear":"nearest"})),d._make(),B.add(d),d}function re(p){!p||p.draw===p.fbo||!p.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,p.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,p.fbo),t.blitFramebuffer(0,0,p.width,p.height,0,0,p.width,p.height,p.resolveBits,t.NEAREST),p.dirty=!1)}function ie(p=null){p!==m&&re(m),m=p,t.bindFramebuffer(t.FRAMEBUFFER,p?p.draw:h?h.fbo:null),!p&&h?Ae(h.x,h.y,h.width,h.height):(t.viewport(0,0,p?p.width:w,p?p.height:P),t.disable(t.SCISSOR_TEST)),p&&(p.dirty=!0)}const Ae=(p,N,ae,_)=>{t.viewport(p,N,ae,_),t.enable(t.SCISSOR_TEST),t.scissor(p,N,ae,_)};function $(p,N,ae,_){if(p===void 0){!m&&h?Ae(h.x,h.y,h.width,h.height):(t.viewport(0,0,m?m.width:w,m?m.height:P),t.disable(t.SCISSOR_TEST));return}Ae(p,N,ae,_)}function pe(p=0,N=0,ae=0,_=1,v=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(p,N,ae,_),t.clear(t.COLOR_BUFFER_BIT|(v?t.DEPTH_BUFFER_BIT:0)),de.depthWrite=!0,de.colorWrite=!0}const de={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function ge(p){de.blend!==p.blend&&(de.blend=p.blend,p.blend?(t.enable(t.BLEND),p.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),de.depthTest!==p.depthTest&&(de.depthTest=p.depthTest,p.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL)),de.depthWrite!==p.depthWrite&&(de.depthWrite=p.depthWrite,t.depthMask(p.depthWrite)),de.colorWrite!==p.colorWrite&&(de.colorWrite=p.colorWrite,t.colorMask(p.colorWrite,p.colorWrite,p.colorWrite,p.colorWrite)),de.cull!==p.cull&&(de.cull=p.cull,p.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(p.cull==="front"?t.FRONT:t.BACK)));const N=p.polygonOffset;de.offset!==N&&(de.offset=N,N?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(N[0],N[1])):t.disable(t.POLYGON_OFFSET_FILL))}function le(p,N){for(const ae of p.uniforms){const _=N[ae.name];if(!_)continue;const v=typeof _=="function"?_():_.peek?_.peek():_.value;ae.sampler?(t.activeTexture(t.TEXTURE0+ae.sampler.unit),t.bindTexture(ae.sampler.target,v?v.tex||we(v).tex:null),t.uniform1i(ae.loc,ae.sampler.unit)):v!=null&&ae.set(v)}}function he(p,N){const ae=oe(p,N),_=p.count,v=p.mode==="lines"?t.LINES:p.mode==="points"?t.POINTS:t.TRIANGLES;if(p.instances!==void 0){if(p.instances<=0)return;p.index?t.drawElementsInstanced(v,_,ae,0,p.instances):t.drawArraysInstanced(v,0,_,p.instances),v===t.TRIANGLES&&(l.triangles+=_/3*p.instances)}else p.index?t.drawElements(v,_,ae,0):t.drawArrays(v,0,_),v===t.TRIANGLES&&(l.triangles+=_/3);l.calls++}let _e=null,Te=0;function Me(p,N){N&&N._stamp!==Te&&(N._stamp=Te,N.update()),_e??(_e=new xt({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+p.sampler.unit),t.bindTexture(t.TEXTURE_2D,we(N?N.texture:_e).tex),t.uniform1i(p.loc,p.sampler.unit)}const Re=[];function Pe(p){if(p.visible){p.geometry&&p.material&&Re.push(p);for(const N of p.children)Pe(N)}}function Ne(p,N,{override:ae=null,layers:_=1}={}){if(!g){p.updateWorld(null),Te++,Re.length=0,Pe(p),Re.sort((v,O)=>!!v.material.blend-!!O.material.blend||v.order-O.order);for(const v of Re){if(!(v.layers&_))continue;if(N.sees&&!N.sees(v)){l.culled++;continue}const O=ae||v.material,G=ee(O);A!==G&&(t.useProgram(G.handle),A=G),ge(O);const K=G.builtin;K.modelMatrix&&K.modelMatrix.set(v.world),K.viewMatrix&&K.viewMatrix.set(N.view),K.projectionMatrix&&K.projectionMatrix.set(N.projection),K.cameraPosition&&K.cameraPosition.set(N.position),K.tBones&&Me(K.tBones,v.skin),le(G,O.uniforms),he(v.geometry,G)}t.bindVertexArray(null)}}function ke(p,N){if(g)return;const ae=ee(N);A!==ae&&(t.useProgram(ae.handle),A=ae),ge(N),ae.builtin.tBones&&Me(ae.builtin.tBones,null),le(ae,N.uniforms),he(p,ae),t.bindVertexArray(null)}return{backend:"webgl2",gl:t,canvas:e,stats:l,texture:ce,texture3D:ve,target:ne,setTarget:ie,viewport:$,clear:pe,render:Ne,draw:ke,program:ee,get floatTargets(){return E},flush(){},_k:{use(p){const N=ee(p);return A!==N&&(t.useProgram(N.handle),A=N),le(N,p.uniforms),N},bind:oe,gpu:J},get lost(){return g},onRestore(p){return Q.add(p),()=>Q.delete(p)},setSize(p,N){w=e.width=Math.max(1,Math.round(p)),P=e.height=Math.max(1,Math.round(N)),m||t.viewport(0,0,w,P)},get width(){return h?h.width:w},get height(){return h?h.height:P},screen(p=null){h=p,m||ie(null)},dispose(){for(const p of c.values())t.deleteProgram(p.handle);c.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function Nn(e,n,r=10,{top:i=e,open:t=!1}={}){const s=n/2,a=[];for(let c=0;c<r;c++){const l=c/r*Math.PI*2,m=(c+1)/r*Math.PI*2,h=Math.sin(l),w=Math.cos(l),P=Math.sin(m),A=Math.cos(m),g=h*e,E=w*e,R=P*e,B=A*e,Q=h*i,Y=w*i,ue=P*i,ee=A*i;e>0&&a.push(g,-s,E,R,-s,B,ue,s,ee),i>0&&a.push(g,-s,E,ue,s,ee,Q,s,Y),!t&&(i>0&&a.push(0,s,0,Q,s,Y,ue,s,ee),e>0&&a.push(0,-s,0,R,-s,B,g,-s,E))}return a}function Dn(e=1,n=2){const r=(1+Math.sqrt(5))/2,i=[],t=n+1,s=[[-1,r,0],[1,r,0],[-1,-r,0],[1,-r,0],[0,-1,r],[0,1,r],[0,-1,-r],[0,1,-r],[r,0,-1],[r,0,1],[-r,0,-1],[-r,0,1]],a=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],c=(m,h,w)=>[m[0]+(h[0]-m[0])*w,m[1]+(h[1]-m[1])*w,m[2]+(h[2]-m[2])*w],l=m=>{const h=e/Math.hypot(m[0],m[1],m[2]);i.push(m[0]*h,m[1]*h,m[2]*h)};for(let m=0;m<a.length;m+=3){const h=s[a[m]],w=s[a[m+1]],P=s[a[m+2]],A=[];for(let g=0;g<=t;g++){const E=c(h,P,g/t),R=c(w,P,g/t),B=t-g,Q=[];for(let Y=0;Y<=B;Y++)Q.push(B===0?E:c(E,R,Y/B));A.push(Q)}for(let g=0;g<t;g++)for(let E=0;E<2*(t-g)-1;E++){const R=E>>1;E%2===0?(l(A[g][R+1]),l(A[g+1][R]),l(A[g][R])):(l(A[g][R+1]),l(A[g+1][R+1]),l(A[g+1][R]))}}return i}function Bn(e,n){const r=Math.cos(n),i=Math.sin(n);for(let t=0;t<e.length;t+=3){const s=e[t],a=e[t+1];e[t]=s*r-a*i,e[t+1]=s*i+a*r}return e}function On(e,n=0){const r=e.length/3,i=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let c=0;c<e.length;c+=9){const l=e[c+3]-e[c],m=e[c+4]-e[c+1],h=e[c+5]-e[c+2],w=e[c+6]-e[c],P=e[c+7]-e[c+1],A=e[c+8]-e[c+2];t[c/3]=m*A-h*P,t[c/3+1]=h*w-l*A,t[c/3+2]=l*P-m*w}if(n<=0){for(let c=0;c<r;c++){const l=Math.floor(c/3)*3,m=Math.hypot(t[l],t[l+1],t[l+2])||1;i[c*3]=t[l]/m,i[c*3+1]=t[l+1]/m,i[c*3+2]=t[l+2]/m}return i}const s=Math.cos(n*Math.PI/180),a=new Map;for(let c=0;c<r;c++){const l=Math.round(e[c*3]*1e4)+","+Math.round(e[c*3+1]*1e4)+","+Math.round(e[c*3+2]*1e4),m=a.get(l);m?m.push(c):a.set(l,[c])}for(const c of a.values())for(const l of c){const m=Math.floor(l/3)*3,h=Math.hypot(t[m],t[m+1],t[m+2])||1;let w=0,P=0,A=0;for(const E of c){const R=Math.floor(E/3)*3,B=Math.hypot(t[R],t[R+1],t[R+2]);B>0&&(t[m]*t[R]+t[m+1]*t[R+1]+t[m+2]*t[R+2])/(h*B)>=s&&(w+=t[R],P+=t[R+1],A+=t[R+2])}const g=Math.hypot(w,P,A)||1;i[l*3]=w/g,i[l*3+1]=P/g,i[l*3+2]=A/g}return i}var In=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,nn=null,Un=()=>nn||(nn=new At({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function zt(e,n={},{defines:r={},blend:i=null}={}){const t=ct({vertex:In,fragment:e,uniforms:n,defines:r,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(s,a=null){s.setTarget(a),s.draw(Un(),t)}}}var je=8,an=6;function Lt(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let r=e.replace("#","");r.length===3&&(r=r[0]+r[0]+r[1]+r[1]+r[2]+r[2]),n=parseInt(r,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function We(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Lt(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function Hn(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):Lt(e)}function Gn(){const e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:new Float32Array(64)},uSunTile:{value:new Float32Array([0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1])},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(je*4)},uPointLight:{value:new Float32Array(je*4)},uPointDir:{value:new Float32Array(je*4).fill(-2)},uPointCone:{value:new Float32Array(je*4)},uLampVP:{value:new Float32Array(an*16)},uLampTile:{value:new Float32Array(an*4)},tLampShadow:{value:null},uLampMap:{value:1},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}};let n=null,r=[0,0,0],i=[0,0,0],t=[0,0,0],s=null,a=null,c=[5,10,5],l=[0,0,0];const m=()=>{for(let A=0;A<3;A++)e.uSkyLight.value[A]=i[A]+r[A],e.uGroundLight.value[A]=t[A]+r[A]},h=Array.from({length:je},()=>({on:!1,cone:!1,position:[0,0,0],dir:[0,-1,0],angle:0,reach:0})),w=A=>((!a||a.of!==A)&&(a?.tex.dispose(),a={of:A,tex:A.texture({width:1,height:1,format:"depth",compare:!0})}),a.tex),P={uniforms:e,_lit:[],_env:null,_owned:new Set,_lamps:h,_lampless(A){const g=e.uPointCone.value;for(let E=0;E<je;E++)g[E*4+1]=g[E*4+2]=0;return e.tLampShadow.value=w(A),P},sky(A="#ffffff",g="#000000",E=1){return i=We(A).map(R=>R*E),t=We(g).map(R=>R*E),m(),P},ambient(A="#ffffff",g=0){return r=We(A).map(E=>E*g),m(),P},sun(A=[5,10,5],g="#ffffff",E=1,R=[0,0,0]){const B=[A[0]-R[0],A[1]-R[1],A[2]-R[2]],Q=Math.hypot(B[0],B[1],B[2])||1,Y=We(g);return e.uSunDir.value=[B[0]/Q,B[1]/Q,B[2]/Q],e.uSunLight.value=[Y[0]*E,Y[1]*E,Y[2]*E],c=[A[0],A[1],A[2]],l=[R[0],R[1],R[2]],P},point(A,g,E="#ffffff",R=1,B=0,Q=2){if(A<0||A>=je)return P;const Y=We(E);e.uPointPos.value.set([g[0],g[1],g[2],B],A*4),e.uPointLight.value.set([Y[0]*R,Y[1]*R,Y[2]*R,Q],A*4),e.uPointDir.value[A*4+3]=-2;const ue=h[A];return ue.on=R>0,ue.cone=!1,ue.reach=B,ue.position[0]=g[0],ue.position[1]=g[1],ue.position[2]=g[2],P},spot(A,g,E=[0,0,0],R="#ffffff",B=1,{angle:Q=30,penumbra:Y=.2,reach:ue=0,decay:ee=2}={}){if(A<0||A>=je)return P;P.point(A,g,R,B,ue,ee);const J=[E[0]-g[0],E[1]-g[1],E[2]-g[2]],oe=Math.hypot(J[0],J[1],J[2])||1,fe=Math.min(89,Math.max(1,Q))*Math.PI/180,ce=Math.cos(fe),ve=Math.max(ce+1e-4,Math.cos(fe*(1-Math.min(1,Math.max(0,Y)))));e.uPointDir.value.set([J[0]/oe,J[1]/oe,J[2]/oe,ce],A*4),e.uPointCone.value[A*4]=ve;const we=h[A];return we.cone=!0,we.angle=fe*180/Math.PI,we.dir[0]=J[0]/oe,we.dir[1]=J[1]/oe,we.dir[2]=J[2]/oe,P},fog(A,{near:g=0,far:E=0,density:R=0}={}){return n=A??null,e.uFog.value=A==null?[0,0,0]:[g,E,R],P.toScreen(e.uScreen.value>.5)},castShadows(A,g,{size:E=1024,extent:R=10,near:B=.5,far:Q=200,layers:Y=2,bias:ue=.04}={}){(!s||s.size!==E||s.of!==A)&&(s?.target.dispose(),s={size:E,of:A,target:A.target(E,E,{depth:"shadow"}),camera:new Ft,depth:Wn()});const ee=e.uSunDir.value,J=s.camera,oe=Math.hypot(c[0]-l[0],c[1]-l[1],c[2]-l[2])||20;return J.ortho(-R,R,-R,R,B,Q),J.place([l[0]+ee[0]*oe,l[1]+ee[1]*oe,l[2]+ee[2]*oe],l,Math.abs(ee[1])>.99?[0,0,1]:[0,1,0]),A.setTarget(s.target),A.clear(0,0,0,0),A.render(g,J,{override:s.depth,layers:Y}),e.uSunVP.value.set(J.viewProjection,0),e.uSunTile.value.set([0,0,1,1],0),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/E,ue],e.tLampShadow.value||P._lampless(A),P},noShadows(A){const g=a&&a.tex;return e.tSunShadow.value=w(A),e.uSunShadow.value=[0,0,0],(!e.tLampShadow.value||e.tLampShadow.value===g)&&P._lampless(A),P},dispose(){s?.target.dispose(),a?.tex.dispose(),s=a=null;for(const A of[...P._owned])A.dispose();P._owned.clear()},toScreen(A){return e.uScreen.value=A?1:0,n!=null&&(e.uFogColor.value=A?Hn(n):We(n)),P}};return P}var Qn=`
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
`,Wn=()=>ct({vertex:jn,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]}),qn=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16),Kn=e=>typeof globalThis.cancelAnimationFrame=="function"?globalThis.cancelAnimationFrame(e):clearTimeout(e),Vn=.1,qe=[],Mt=new Set,it=Oe(!!globalThis.__clarityCheck),et=null,ut=0,ft=0,Nt=1,Dt=!1,vt=null,Bt=0;function Ot(e){if(!qe.length)return;const n=qe.slice();Tn(()=>{for(const r of n)if(!r.dead)try{r.fn(e,ft)}catch(i){console.error("[Clarity frame]",i)}})}function It(e,n){for(const r of[...Mt])try{r.render(e,n)}catch(i){console.error("[Clarity renderer]",i)}}function on(){if(Dt||qe.length&&!it.peek())return!0;for(const e of Mt)if(e.needsFrame&&e.needsFrame())return!0;return!1}function dt(){if(et!=null)return;if(!vt){et=qn(rn);return}const e=Bt;et=-1,vt(n=>{e===Bt&&rn(n)})}function rn(e){et=null;const n=ut?Math.max(0,(e-ut)/1e3):0;ut=e,Dt=!1;const r=it.peek(),i=r?0:Math.min(n,Vn)*Nt;r||(ft+=i,Ot(i)),It(i,!r&&qe.length>0),on()?dt():ut=0}function Xn(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");const r={fn:e,priority:Number(n.priority)||0,dead:!1};let i=qe.findIndex(s=>s.priority>r.priority);i<0&&(i=qe.length),qe.splice(i,0,r);const t=()=>{if(r.dead)return;r.dead=!0;const s=qe.indexOf(r);s>=0&&qe.splice(s,1)};return Pn()&&Xt(t),dt(),t}var Ve={get paused(){return it.get()},pause(){it.set(!0)},resume(){it.peek()&&(it.set(!1),ut=0,dt())},toggle(){it.peek()?Ve.resume():Ve.pause()},get timeScale(){return Nt},set timeScale(e){const n=Number(e);Nt=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return ft},set elapsed(e){const n=Number(e);Number.isFinite(n)&&n>=0&&(ft=n)},get running(){return et!=null},get callbacks(){return qe.length},step(e=1/60){const n=Math.max(0,Number(e)||0);ft+=n,Ot(n),It(n,qe.length>0)},advance(e,n=1/60){const r=Math.max(1e-4,Number(n)||.016666666666666666);let i=Math.max(0,Number(e)||0),t=0;for(;i>1e-9&&t<1e6;){const s=Math.min(r,i);ft+=s,Ot(s),i-=s,t++}return It(0,qe.length>0),t},request(){Dt=!0,dt()},drive(e){et!=null&&!vt&&Kn(et),Bt++,et=null,ut=0,vt=typeof e=="function"?e:null,on()&&dt()},get driven(){return vt!=null}};function Yn(e){return Mt.add(e),dt(),()=>{Mt.delete(e)}}var Ut="clarity-gl",gt=2,sn=e=>Pt(e)||typeof e=="function",De=e=>Pt(e)?e.get():typeof e=="function"?e():e;function Le(e,n,r,i){n!==void 0&&(sn(n)?Be(()=>{const t=De(n);Yt(()=>r(t)),e.__glctx?.invalidate(e,i)}):r(n))}function Ue(e){return Pt(e)&&(e=e.peek()),typeof e=="function"?e:null}var tt=(e,n=0)=>{const r=Number(e);return Number.isFinite(r)?r:n};function Jn(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=tt(n[0]),e[1]=tt(n[1]),e[2]=tt(n[2]);return}"x"in n&&(e[0]=tt(n.x)),"y"in n&&(e[1]=tt(n.y)),"z"in n&&(e[2]=tt(n.z))}}function Zn(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function ln(e){const n=e.__glnode;if(!n||e.__glkind==="scene")return;const r=Zn(e);if(!r){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==r.__glnode&&r.__glnode.add(n),e.__glparent=r.__glnode,e.__glctx=r.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate(e,"added")}function cn(e){const n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(e,"removed"),e.__glparent=null,e.__glctx=null)}var un=!1;function fn(e,n){!un&&typeof customElements<"u"&&(customElements.get(Ut)||customElements.define(Ut,class extends HTMLElement{connectedCallback(){ln(this)}disconnectedCallback(){cn(this)}}),un=!0);const r=document.createElement(Ut);return r.setAttribute("data-kind",e),r.style.display="none",r.__glnode=n,r.__glkind=e,n.kind??(n.kind=e),n._el=r,r}function dn(e,n){const r=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],i=kn(r);i&&e.appendChild(i)}var $n=/^(position|rotation|scale)-([xyz])$/,ea=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|focus|blur|key(?:down|up))$/i;function ta(e,n,r){const i=fn(e,n);Le(i,r.name,s=>{n.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",n.name)});for(const s of["position","rotation","scale"])r[s]!==void 0&&Le(i,r[s],a=>Jn(n[s],a),s);for(const s of Object.keys(r)){const a=$n.exec(s),c=!a&&ea.exec(s),l=c&&Ue(r[s]);if(a)Le(i,r[s],m=>{n[a[1]]["xyz".indexOf(a[2])]=tt(m)},s);else if(l){const m=c[1].toLowerCase().replace("double","dbl");(n.on??(n.on={}))[m]=l,/^(focus|blur|key)/.test(m)||(i.__glon=!0)}}for(const s of["label","role","focusable","aria"])r[s]!==void 0&&Le(i,r[s],a=>{(n.a11y??(n.a11y={}))[s]=a});Le(i,r.pickable,s=>{n.pickable=s!==!1}),Le(i,r.visible,s=>{n.visible=s!==!1},"visible"),Le(i,r.castShadow,s=>{n.layers=s?n.layers|gt:n.layers&~gt}),Le(i,r.renderOrder,s=>{n.order=tt(s)});const t=r.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),i}function na(e={}){return Rt(()=>{const n=ta("primitive",De(e.object)??new Qe,{...e,object:void 0});return sn(e.object)&&Le(n,e.object,r=>{const i=r??new Qe;if(n.__glnode===i)return;const t=n.isConnected&&n.__glparent;t&&cn(n),n.__glon&&(i.on=n.__glnode.on),n.__glnode=i,t&&ln(n)}),dn(n,e.children),n},"Primitive")}var hn=null,Ht=globalThis.__clarityCheck;function aa(e){hn=typeof e=="function"?e:null}var oa=(e,n)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-UY3VEMT4.js").then(r=>r.webgpu(e,n)):null,mn=()=>import(import.meta.url).catch(()=>null),pn=new WeakMap;function ra(e={}){return Rt(()=>{const n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+De(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";const r=document.createElement("canvas");r.style.display="block",r.style.width="100%",r.style.height="100%",r.style.outline="none",n.appendChild(r);const i=new Ft,t=De(e.camera)||{};i.perspective(t.fov??50,1,t.near??.1,t.far??1e3);const s=e.root||new Qe,a=De(e.lights)||Gn(),c=De(e.quality);let l=null,m=null,h=!1,w=!0,P=0,A=null,g=null,E=[0,0,0],R=!1,B=null,Q=!1,Y=null,ue=null,ee=!1;const J=new Set;let oe=[],fe=[],ce=null,ve=null;const we=[],ne=(v="invalidate()",O)=>{let G=0;for(;G<oe.length&&(oe[G]!==v||oe[G+1]!==O);)G+=3;G<36&&(oe[G]=v,oe[G+1]=O,oe[G+2]=(oe[G+2]||0)+1)};let re=null;const ie=()=>{if(re){const v=re;re=null,$.invalidate(v[0],v[1])}},Ae=(v,O)=>(v&&v.__glkind?v.__glkind+(v.__glnode&&v.__glnode.name?' "'+v.__glnode.name+'"':""):String(v))+(O?": "+O:""),$={canvas:r,el:n,camera:i,scene:s,lights:a,get name(){return De(e.name)??""},quality:c,get renderer(){return l},get backend(){return l?l.backend:null},get effects(){return m},get renders(){return P},get stats(){return l?l.stats:null},invalidate(v,O){w=!0,ne(v,O),l&&Ve.request()},render(){l&&(ne("render()"),ae(0))},get why(){const v=[];for(let O=0;O<fe.length;O+=3)v.push(Ae(fe[O],fe[O+1])+(fe[O+2]>1?" ×"+fe[O+2]:""));return v},watch(v){return(ce??(ce=new Set)).add(v),()=>ce.delete(v)},screenshot(v="image/png",O){return $.render(),l?r.toDataURL(v,O):""},inspect:()=>mn().then(v=>v&&v.inspectScene?v.inspectScene($):null),announce(v,O){Y?Y.announce(v,O):ue=[v,O]},get a11y(){return Y}};n.__glscene=$,pn.set($,{parts:{api:$,clock:Ve,lightNodes:J,lights:a,lamps:je},tools:null,live:null});const pe={clock:Ve,pinned:De(e.backend)===!1,without:!1};Ht?.scene?.($,pe);const de=new Set,ge={lights:a,camera:i,canvas:r,invalidate:$.invalidate,beforeRender(v){return de.add(v),()=>de.delete(v)},later(v,O){Ve.paused?re=[v,O]:$.invalidate(v,O)},xr(v){ve?v(ve):e.xr&&we.push(v)},_attached(v){v.__glon&&!e.events&&!e.xr&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),v.__glnode.a11y&&v.__glkind!=="text"&&!e.a11y&&!n.__glwarned&&(n.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),le(v.__glnode,O=>{O.light&&J.add(O)})},_detached(v){le(v.__glnode,O=>J.delete(O))}},le=(v,O)=>{O(v);for(const G of v.children)le(G,O)},he=fn("scene",s);he.__glctx=ge;const _e=[0,2,6],Te=[0,0,0];i.place(_e,Te),Le(he,e.camera,v=>{v&&((v.fov!=null||v.near!=null||v.far!=null)&&i.perspective(v.fov??i.fov,i.aspect,v.near??i.near,v.far??i.far),v.position&&(_e[0]=v.position[0],_e[1]=v.position[1],_e[2]=v.position[2]),v.lookAt&&(Te[0]=v.lookAt[0],Te[1]=v.lookAt[1],Te[2]=v.lookAt[2]),(v.position||v.lookAt)&&i.place(_e,Te))}),Le(he,e.background,v=>{E=v==null||v===!1?[0,0,0]:Lt(v)}),Le(he,e.fog,v=>{v?a.fog(v.color??"#000000",{near:v.near??0,far:v.far??0,density:v.density??0}):a.fog(null)}),Le(he,e.shadows,v=>{R=!!v}),Le(he,e.label,v=>{v==null||v===""?(r.removeAttribute("aria-label"),r.removeAttribute("role")):(r.setAttribute("role","img"),r.setAttribute("aria-label",String(v)))});let Me;Le(he,e.announce,v=>{v!==Me&&(Me=v,v!=null&&v!==""&&$.announce(v))}),c&&Le(he,c.level,()=>_()),dn(he,e.children),n.appendChild(he);const Re=[0,0,0],Pe=[];let Ne=!1,ke=!1;function p(){s.updateWorld(null);let v=null,O=null,G=null,K=0,o=0;Pe.length=0;let d=0;for(const k of J){const y=k.light;!k.visible||y.off||(y.kind==="sky"?v=y:y.kind==="ambient"?O=y:y.kind==="sun"?G=k:(y.kind==="point"||y.kind==="spot")&&o++<je&&(Re[0]=k.world[12],Re[1]=k.world[13],Re[2]=k.world[14],y.kind==="spot"?a.spot(K,Re,y.target,y.color,y.intensity,y):a.point(K,Re,y.color,y.intensity,y.distance,y.decay),y.castShadow&&y.intensity>0&&(Pe.push(K),d=Math.max(d,y.mapSize)),K++))}const u=Ue(e.manyLamps);for(u?[K,d]=u(a)._take(J,a,i,Pe):(a._many?.clear(),o>je&&!ke&&(ke=!0,console.warn("[clarity-gl] over 8 lamps: use manyLamps")));K<je;K++)a.point(K,Re,"#000000",0);if(v?a.sky(v.color,v.groundColor,v.intensity):a.sky("#000000","#000000",0),O?a.ambient(O.color,O.intensity):a.ambient("#000000",0),G?a.sun([G.world[12],G.world[13],G.world[14]],G.light.color,G.light.intensity,G.light.target):a.sun([0,1,0],"#000000",0),G&&G.light.castShadow&&R&&(!c||c.get("shadows"))){const k=c?Math.min(G.light.mapSize,c.get("shadowMapSize")):G.light.mapSize,y=G.light.cascades>1&&Ue(e.cascades);G.light.cascades>1&&!y&&!ee&&(ee=!0,console.warn("[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from '@clarity-js/gl'): the sun has one shadow map without it.")),y?y(a,l,s,{cascades:G.light.cascades,camera:i,distance:G.light.distance,size:k,layers:gt}):a.castShadows(l,s,{size:k,extent:G.light.extent,layers:gt})}else a.noShadows(l);const f=Pe.length&&R&&(!c||c.get("shadows"))?Ue(e.lamps):null;Pe.length&&R&&!Ue(e.lamps)&&!Ne&&(Ne=!0,console.warn("[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>")),f?f(a,l,s,{which:Pe,size:c?Math.min(d,c.get("shadowMapSize")):d,layers:gt}):a._lampless(l)}$.light=p;const N=()=>m&&(Q||!c||c.get("effects"))?m:null;function ae(v){const O=l.stats,G=O.calls,K=O.triangles,o=O.culled,d=fe;fe=oe,oe=d,oe.length=0,p(),c?.tick();for(const u of de)u(v,l);if(ve&&ve.session?(ve._draw(()=>l.render(s,i),Q?null:N(),v),a.toScreen(!N())):N()?m.render(v):(l.setTarget(null),l.clear(E[0],E[1],E[2],1),l.render(s,i)),l.flush(),O.frames++,P++,ce){const u={frame:P,time:performance.now(),dt:v,why:$.why,calls:O.calls-G,triangles:O.triangles-K,culled:O.culled-o};for(const f of ce)f(u)}Y?.place()}function _(){if(!l)return;const v=n.clientWidth||300,O=n.clientHeight||150,G=Math.min(globalThis.devicePixelRatio||1,Number(De(e.dpr))||2)*(c&&!Q?c.get("scale"):1);a.toScreen(!N()),l.setSize(v*G,O*G),i.perspective(i.fov,v/O,i.near,i.far),m?.setPixelRatio?.(G),m?.setSize?.(v,O),$.invalidate("resize")}return Fn(async()=>{const v=Ht&&Ht.backend,O={antialias:!!De(e.antialias),alpha:!!De(e.alpha)};let G=v==="webgl2"||De(e.backend)===!1?null:e.xr?globalThis.XRGPUBinding&&Ue(e.backend)||null:Ue(e.backend)||hn;if(!G&&v==="webgpu"&&!pe.pinned&&!e.xr){if(G=(await mn())?.webgpu||null,h)return;G||(pe.without=!0)}if(G){try{l=await G(r,e.xr?{...O,xr:!0}:O)||null}catch(y){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",y?.message??y),l=null}if(h){l?.dispose(),l=null;return}}if(!l)try{l=Ln(r,O)}catch(y){console.error(y?.message??y);return}l.onRestore(()=>$.invalidate("the context came back")),a.noShadows(l);const K=Ue(e.effects),o=Ue(e.upscale),d=K||o;if(K&&o&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),d){try{m=await d({renderer:l,scene:s,camera:i,canvas:r,lights:a,quality:c,invalidate:$.invalidate,background:()=>E}),Q=!!m&&!K}catch(y){console.error("[clarity-gl] the lens failed, drawing without it:",y?.message??y),m=null}if(h){m?.dispose?.();return}}typeof ResizeObserver<"u"?(g=new ResizeObserver(()=>_()),g.observe(n)):addEventListener("resize",_),_(),A=Yn({needsFrame:()=>w||!!(ve&&ve.session)||De(e.frameloop)==="always",render(y,Z){if(!l)return;const U=De(e.frameloop)??"auto";y>0&&ie(),(w||U==="always"||U==="auto"&&Z)&&(U==="always"?ne('frameloop="always"'):U==="auto"&&Z&&ne("frame() callbacks are running"),w=!1,ae(y))}});const u=Ue(e.a11y);u&&(Y=u({canvas:r,el:n,camera:i,scene:s}),ue&&(Y.announce(...ue),ue=null));const f=Ue(e.events);if(f){const y=f({canvas:r,camera:i,scene:s,cursor:()=>De(e.cursor)!==!1});B=y.stop,$.pick=y.pick}const k=Ue(e.xr);if(k){ve=$.xr=k({api:$,canvas:r,camera:i,scene:s,renderer:l,lights:a,resize:_,background:()=>E});for(const y of we.splice(0))y(ve)}$.invalidate("the scene started"),Ue(e.onCreated)?.($)}),Be(()=>{Ve.paused||Yt(ie)}),Xt(()=>{h=!0;const v=pn.get($);v.live?v.live.dispose():v.tools?.then(O=>O.dispose()),ve?.dispose(),ve=null,A?.(),g?.disconnect(),B?.(),Y?.stop(),Y=null,!g&&typeof removeEventListener=="function"&&removeEventListener("resize",_),m?.dispose?.(),m=null,a.dispose(),l?.dispose(),l=null}),n},"Scene")}var ia=14,ht=1/60,sa=3,Gt=.34,Qt=1.7;function jt(e=1){let n=e>>>0||1;return()=>(n^=n<<13,n^=n>>>17,n^=n<<5,(n>>>0)/4294967296)}var Xe=(e,n)=>{const r=Math.hypot(e,n);return .07*r*r+(r>Qt?.32*(r-Qt)*(r-Qt):0)};function la(e,{seed:n=7,spacing:r=.06}={}){const i=jt(n),t=[];let s=0;for(const o of e){const d=Math.max(12,Math.round(o.length/r)+1);t.push({sp:o,start:s,n:d,spacing:o.length/(d-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:o.speed,bias:0,biasT:0}),s+=d}const a=new Float32Array(s*3),c=new Float32Array(s*3),l=new Float32Array(s),m=new Float32Array(s),h=new Uint16Array(s),w=new Uint16Array(s),P=new Uint8Array(s),A=(o,d)=>{const u=o.radius;if(d>.78)return u*(.18+.82*Math.pow((1-d)/.22,.85));const f=o.headLen*u/o.length;return d<f?u*(.82+.25*Math.sin(Math.PI*Math.min(1,d/f))):d<f*1.6?u*.86:u*(.9+.1*Math.sin(Math.PI*Math.min(1,(d-f)/.6)))};t.forEach((o,d)=>{o.bendMax=new Float32Array(o.n),o.strut=[new Float32Array(o.n),new Float32Array(o.n)];const u=o.sp.radius;o.nHead=Math.max(2,Math.round(o.sp.headLen*u/o.spacing)),o.trailTurn=o.spacing/(2.2*u),o.neck=Math.min(o.n-2,Math.max(o.nHead+6,Math.round(Math.sqrt(15*(2.4*u+.06)*u)/o.spacing)));for(let f=0;f<o.n;f++){const k=o.start+f;h[k]=d,w[k]=f;const y=A(o.sp,f/(o.n-1));l[k]=y,m[k]=1/(.4+(o.sp.radius/.1)**2);const Z=Math.max(2,Math.round(o.sp.headLen*o.sp.radius/o.spacing)),U=f<=Z+3?o.sp.radius*1.25:Math.max(y,o.sp.radius*.6),b=Math.min(1.1,o.spacing/(U*2.3));o.bendMax[f]=o.spacing*Math.sin(b/2);const S=o.spacing/b;o.strut[0][f]=2*S*Math.sin(Math.min(Math.PI/2,2*o.spacing/(2*S)))*.98,o.strut[1][f]=2*S*Math.sin(Math.min(Math.PI/2,3*o.spacing/(2*S)))*.98}}),t.forEach((o,d)=>{const u=(i()-.5)*.5,f=(i()-.5)*.5;let k=i()*Math.PI*2,y=Math.max(.25+i()*.3,o.sp.radius*2.6);const Z=i()<.5?1:-1,U=.25+d*.22;for(let D=0;D<o.n;D++){const x=(o.start+D)*3,M=o.spacing/Math.max(.2,y);k+=Z*M,y=Math.min(1,y+.0035+(i()-.5)*.004),a[x]=u+Math.cos(k)*y,a[x+2]=f+Math.sin(k)*y,a[x+1]=U+Math.sin(D*.11+d)*.06}const b=o.start*3,S=(o.start+1)*3;o.heading=Math.atan2(a[b+2]-a[S+2],a[b]-a[S]),g(o)}),c.set(a);function g(o){const d=o.n+16;o.trail||(o.trail=new Float32Array(d*3)),o.trailLen=0,o.trailHead=0,o.tp=null;for(let u=o.n-1;u>=1;u--)E(o,a[(o.start+u)*3],a[(o.start+u)*3+1],a[(o.start+u)*3+2],!0)}function E(o,d,u,f,k=!1){if(!Number.isFinite(d+u+f))return!1;if(!k&&o.trailLen>=2){const y=B(o,0),Z=B(o,1),U=o.trail;let b=U[y]-U[Z],S=U[y+1]-U[Z+1],D=U[y+2]-U[Z+2];const x=Math.hypot(b,S,D);let M=d-U[y],C=u-U[y+1],F=f-U[y+2];const z=Math.hypot(M,C,F);if(x>1e-6&&z>1e-6){b/=x,S/=x,D/=x,M/=z,C/=z,F/=z;const I=Math.max(-1,Math.min(1,b*M+S*C+D*F)),L=Math.acos(I),q=Math.min(z,o.spacing*1.25),se=o.trailTurn*(q/o.spacing);if(L>se){if(L>1.75)return!1;let W=M-b*I,T=C-S*I,X=F-D*I;const j=Math.hypot(W,T,X)||1;W/=j,T/=j,X/=j;const H=o.spacing/o.trailTurn,te=U[y]+W*H-d,me=U[y+1]+T*H-u,be=U[y+2]+X*H-f;if(te*te+me*me+be*be<H*H*.96)return!1;const xe=Math.cos(se),Ge=Math.sin(se);d=U[y]+(b*xe+W*Ge)*q,u=U[y+1]+(S*xe+T*Ge)*q,f=U[y+2]+(D*xe+X*Ge)*q}else z>q&&(d=U[y]+M*q,u=U[y+1]+C*q,f=U[y+2]+F*q)}}return R(o,d,u,f),!0}function R(o,d,u,f){const k=o.trail.length/3;o.trailHead=(o.trailHead+1)%k;const y=o.trailHead*3;o.trail[y]=d,o.trail[y+1]=u,o.trail[y+2]=f,o.trailLen=Math.min(k,o.trailLen+1)}function B(o,d){const u=o.trail.length/3;return((o.trailHead-Math.min(d,o.trailLen-1))%u+u)%u*3}const Q=16,Y=10,ue=16,ee=-Q*Gt/2,J=-.6,oe=-ue*Gt/2,fe=Q*Y*ue,ce=new Int32Array(fe+1),ve=new Int32Array(s),we=new Int32Array(s),ne=(o,d,u)=>Math.max(0,Math.min(u-1,Math.floor((o-d)/Gt)));function re(){ce.fill(0);for(let d=0;d<s;d++){const u=(ne(a[d*3+1],J,Y)*ue+ne(a[d*3+2],oe,ue))*Q+ne(a[d*3],ee,Q);ve[d]=u,ce[u+1]++}for(let d=0;d<fe;d++)ce[d+1]+=ce[d];const o=ce.slice(0,fe);for(let d=0;d<s;d++)we[o[ve[d]]++]=d}function ie(){re(),P.fill(0);for(let o=0;o<s;o++){const d=a[o*3],u=a[o*3+1],f=a[o*3+2],k=ne(d,ee,Q),y=ne(u,J,Y),Z=ne(f,oe,ue),U=h[o],b=w[o];for(let S=-1;S<=1;S++){const D=y+S;if(!(D<0||D>=Y))for(let x=-1;x<=1;x++){const M=Z+x;if(!(M<0||M>=ue))for(let C=-1;C<=1;C++){const F=k+C;if(F<0||F>=Q)continue;const z=(D*ue+M)*Q+F;for(let I=ce[z];I<ce[z+1];I++){const L=we[I];if(L<=o)continue;const q=l[o]+l[L];if(h[L]===U&&Math.abs(w[L]-b)*t[U].spacing<q*1.6+.02)continue;const se=a[L*3]-d,W=a[L*3+1]-u,T=a[L*3+2]-f,X=se*se+W*W+T*T;if(X>=q*q||X<1e-12)continue;const j=Math.sqrt(X),H=(q-j)/j;let te=m[o]/(m[o]+m[L]);b===0&&t[U].held<0?te*=.5:w[L]===0&&t[h[L]].held<0&&(te=1-(1-te)*.5);const me=1-te;a[o*3]-=se*H*te,a[o*3+1]-=W*H*te,a[o*3+2]-=T*H*te,a[L*3]+=se*H*me,a[L*3+1]+=W*H*me,a[L*3+2]+=T*H*me,P[o]=1,P[L]=1,b===0&&(a[o*3+1]+=(q-j)*.3),w[L]===0&&(a[L*3+1]+=(q-j)*.3)}}}}}}function Ae(){for(const o of t)for(let d=0;d<2*(o.n-1);d++){const u=d<o.n-1?d:2*(o.n-1)-1-d,f=(o.start+u)*3,k=f+3,y=a[k]-a[f],Z=a[k+1]-a[f+1],U=a[k+2]-a[f+2],b=Math.hypot(y,Z,U)||1e-6,S=(b-o.spacing)/b,D=o.held>=0?.5:u===0?0:.5,x=1-D;a[f]+=y*S*D,a[f+1]+=Z*S*D,a[f+2]+=U*S*D,a[k]-=y*S*x,a[k+1]-=Z*S*x,a[k+2]-=U*S*x}}function $(){for(const o of t){{const d=o.nHead,u=o.start*3,f=(o.start+d)*3;for(let k=1;k<d;k++){const y=k/d,Z=(o.start+k)*3;for(let U=0;U<3;U++)a[Z+U]+=(a[u+U]+(a[f+U]-a[u+U])*y-a[Z+U])*.6}}for(let d=2;d<=3;d++)for(let u=0;u<o.n-d;u++){const f=(o.start+u)*3,k=f+d*3,y=a[k]-a[f],Z=a[k+1]-a[f+1],U=a[k+2]-a[f+2],b=Math.hypot(y,Z,U),S=o.strut[d-2][u];if(b>=S||b<1e-7)continue;const D=(b-S)/b*.5,x=u===0&&o.held<0?0:.5,M=1-x;a[f]+=y*D*x*2,a[f+1]+=Z*D*x*2,a[f+2]+=U*D*x*2,a[k]-=y*D*M*2,a[k+1]-=Z*D*M*2,a[k+2]-=U*D*M*2}for(let d=0;d<2;d++)for(let u=1;u<o.n-1;u++){const f=d===0?u:o.n-1-u,k=(o.start+f-1)*3,y=k+3,Z=k+6,U=(a[k]+a[Z])*.5,b=(a[k+1]+a[Z+1])*.5,S=(a[k+2]+a[Z+2])*.5,D=a[y]-U,x=a[y+1]-b,M=a[y+2]-S,C=Math.hypot(D,x,M),F=o.bendMax[f];if(C<=F)continue;const z=(C-F)/C,I=f-1===0&&o.held<0?0:.25;a[y]-=D*z*.5,a[y+1]-=x*z*.5,a[y+2]-=M*z*.5,a[k]+=D*z*I,a[k+1]+=x*z*I,a[k+2]+=M*z*I,a[Z]+=D*z*.25,a[Z+1]+=x*z*.25,a[Z+2]+=M*z*.25}}}function pe(o,d){for(let u=0;u<2;u++){const f=d,k=u===0?1:-1;for(let y=f;y>=0&&y<o.n-1&&y+k>=0&&y+k<o.n;y+=k){const Z=(o.start+y)*3,U=(o.start+y+k)*3,b=a[U]-a[Z],S=a[U+1]-a[Z+1],D=a[U+2]-a[Z+2],x=Math.hypot(b,S,D)||1e-6;if(x<=o.spacing*1.02)continue;const M=(x-o.spacing)/x;a[U]-=b*M,a[U+1]-=S*M,a[U+2]-=D*M}}}function de(){for(let o=0;o<s;o++){const d=o*3,u=a[d],f=a[d+2],k=Xe(u,f)+l[o]*.72;a[d+1]<k&&(a[d+1]=k,c[d]+=(a[d]-c[d])*.35,c[d+2]+=(a[d+2]-c[d+2])*.35,P[o]=1);const y=Math.hypot(u,f);y>2.3&&(a[d]*=2.3/y,a[d+2]*=2.3/y)}}const ge={active:!1,x:0,y:0,z:0},le={snake:-1,node:-1,x:0,y:0,z:0};let he=0;function _e(o,d,u){if(o.held>=0)return;const f=o.start*3,k=a[f],y=a[f+2];o.wander+=u*.35,o.goalA+=u*.05*(d%2?1:-1);const Z=Math.cos(o.goalA)*o.goalR,U=Math.sin(o.goalA)*o.goalR;let b=Math.atan2(U-y,Z-k),S=.6;const D=Math.hypot(k,y);if(D>.95&&(b=Math.atan2(-y,-k),S=2.4*(D-.95)/.4+.6),o.curious=0,ge.active&&o.sp.id!=="gaboon"){const H=Math.hypot(ge.x-k,ge.z-y);H<1.1&&(o.curious=1-H/1.1,b=Math.atan2(ge.z-y,ge.x-k),S=1.6*o.curious)}let x=b-o.heading;x=Math.atan2(Math.sin(x),Math.cos(x));const M=Math.sin(o.wander*1.7+d)*.8+Math.sin(o.wander*.63+d*3.1)*.6,C=Math.min(1.6,Math.max(.18,o.adv/(2.4*o.sp.radius)));o.biasT>0&&(o.biasT-=u),o.heading+=Math.max(-C,Math.min(C,x*S+M*.9+(o.biasT>0?o.bias*2.5:0)))*u,o.nextPause-=u,o.pause>0?(o.pause-=u,o.pause<=0&&(o.nextPause=4+i()*10)):o.nextPause<=0&&(o.pause=1.5+i()*3.5);const F=o.pause>0?0:1;o.speedMul+=(F-o.speedMul)*Math.min(1,u*2.5),o.liftTarget=o.pause>0?.6:o.curious>.2?.8*o.curious:.08,o.lift+=(o.liftTarget-o.lift)*Math.min(1,u*1.5);const z=o.sp.speed*o.speedMul*(1+o.curious*.4);o.want=z*u;const I=Math.cos(o.heading)*z*u,L=Math.sin(o.heading)*z*u;a[f]+=I,c[f]+=I,a[f+2]+=L,c[f+2]+=L,o.moved+=z*u,o.tp||(o.tp=[a[f],a[f+1],a[f+2]]);const q=Math.min(1,(z*u+.002)/(o.sp.radius*.9));o.tp[0]+=(a[f]-o.tp[0])*q,o.tp[1]+=(a[f+1]-o.tp[1])*q,o.tp[2]+=(a[f+2]-o.tp[2])*q;const se=B(o,0),W=o.tp[0]-o.trail[se],T=o.tp[1]-o.trail[se+1],X=o.tp[2]-o.trail[se+2],j=W*W+T*T+X*X;if(j>=o.spacing*o.spacing&&!E(o,o.tp[0],o.tp[1],o.tp[2])&&j>o.spacing*o.spacing*36){const te=o.tp;g(o),o.tp=te}o.flickRate=1+o.curious*3+(o.pause>0?1:0),o.nextFlick-=u*o.flickRate,o.flick>0&&(o.flick=Math.max(0,o.flick-u*2.2)),o.nextFlick<=0&&(o.flick=1,o.nextFlick=1.2+i()*3)}function Te(o){if(o.held>=0)return;let d=a[o.start*3],u=a[o.start*3+1],f=a[o.start*3+2],k=0,y=B(o,0);const Z=Math.cos(o.heading),U=Math.sin(o.heading);for(;k<o.trailLen-2&&k<12&&(d-o.trail[y])*Z+(f-o.trail[y+2])*U<o.spacing*.35;)k++,y=B(o,k);let b=o.trail[y],S=o.trail[y+1],D=o.trail[y+2],x=Math.hypot(b-d,S-u,D-f),M=0;for(let L=1;L<o.n;L++){let q=o.spacing;for(;x-M<q&&k<o.trailLen-1;)q-=x-M,d=b,u=S,f=D,k++,y=B(o,k),b=o.trail[y],S=o.trail[y+1],D=o.trail[y+2],x=Math.hypot(b-d,S-u,D-f),M=0;M+=q;const se=x>1e-6?Math.min(1,M/x):0,W=d+(b-d)*se,T=u+(S-u)*se,X=f+(D-f)*se,j=(o.start+L)*3,H=.22,te=.08,me=(W-a[j])*H,be=(X-a[j+2])*H,xe=(T-a[j+1])*te;a[j]+=me,c[j]+=me,a[j+2]+=be,c[j+2]+=be,a[j+1]+=xe,c[j+1]+=xe}const C=o.neck,F=a[(o.start+C)*3+1],z=o.sp.radius,I=o.lift*z*(o.sp.id==="gaboon"?0:1.2)+o.climb*(.06+z*1.2);for(let L=0;L<C;L++){const q=(o.start+L)*3+1,se=1-L/C,W=F+I*se*se*(3-2*se);if(a[q]<W){const T=(W-a[q])*.12;a[q]+=T,c[q]+=T}}}function Me(o=ht){he+=o;const d=.985;for(const u of t){const f=u.start*3;u.hx0=a[f],u.hz0=a[f+2]}for(let u=0;u<s;u++){const f=u*3,y=t[h[u]].held>=0?d:w[u]===0?0:.55,Z=(a[f]-c[f])*y,U=(a[f+1]-c[f+1])*d,b=(a[f+2]-c[f+2])*y;c[f]=a[f],c[f+1]=a[f+1],c[f+2]=a[f+2],a[f]+=Z,a[f+1]+=U-ia*o*o,a[f+2]+=b}t.forEach((u,f)=>_e(u,f,o));for(const u of t)Te(u);if(le.snake>=0){const u=(t[le.snake].start+le.node)*3;a[u]+=(le.x-a[u])*.6,a[u+1]+=(le.y-a[u+1])*.6,a[u+2]+=(le.z-a[u+2])*.6}for(let u=0;u<sa;u++)Ae(),ie(),de(),Ae(),$();if(Ae(),le.snake>=0){const u=t[le.snake],f=(u.start+le.node)*3,k=Math.max(le.y,Xe(le.x,le.z)+l[f/3]);let y=le.x-a[f],Z=k-a[f+1],U=le.z-a[f+2];const b=Math.hypot(y,Z,U),S=.05;b>S&&(y*=S/b,Z*=S/b,U*=S/b),a[f]+=y,a[f+1]+=Z,a[f+2]+=U;for(let D=0;D<6;D++)pe(u,le.node)}for(let u=0;u<s;u++){const f=u*3,k=t[h[u]].held>=0?.06:.022,y=a[f]-c[f],Z=a[f+1]-c[f+1],U=a[f+2]-c[f+2],b=Math.hypot(y,Z,U);if(b>k){const S=k/b;a[f]=c[f]+y*S,a[f+1]=c[f+1]+Z*S,a[f+2]=c[f+2]+U*S}a[f+1]-c[f+1]>.012&&(c[f+1]=a[f+1]-.012)}for(const u of t){if(u.held>=0||u.want<1e-5){u.climb*=.97;continue}const f=u.start*3,k=((a[f]-u.hx0)*Math.cos(u.heading)+(a[f+2]-u.hz0)*Math.sin(u.heading))/u.want;u.block+=((k<.45?1:0)-u.block)*.06,u.climb+=((u.block>.35?1:0)-u.climb)*(u.block>.35?.05:.015),u.adv+=(Math.max(0,k)*u.want/o-u.adv)*.08,u.stuck=u.block>.8?u.stuck+o:0,u.stuck>2.5&&(u.bias=i()<.5?-1:1,u.biasT=3,u.stuck=0)}for(const u of t)if(u.held>=0){const f=u.start*3,k=f+3;u.heading=Math.atan2(a[f+2]-a[k+2],a[f]-a[k])}}let Re=0;function Pe(o){Re+=Math.min(o,.1);let d=0;for(;Re>=ht&&d<4;)Me(ht),Re-=ht,d++;return d===4&&(Re=0),d}function Ne(o,d,u,f,k,y,Z=1.25){let U=null;for(let b=0;b<s;b++){const S=a[b*3]-o,D=a[b*3+1]-d,x=a[b*3+2]-u,M=S*f+D*k+x*y;if(M<=0)continue;const C=S-f*M,F=D-k*M,z=x-y*M,I=l[b]*Z,L=C*C+F*F+z*z;if(L>I*I)continue;const q=M-Math.sqrt(I*I-L)/Z;(!U||q<U.t)&&(U={t:q,snake:h[b],node:w[b],x:o+f*q,y:d+k*q,z:u+y*q})}return U}function ke(o,d,u,f,k){const y=t[o];y.held=d,y.pause=0,le.snake=o,le.node=d,le.x=u,le.y=f,le.z=k}function p(o,d,u){le.x=o,le.y=d,le.z=u}function N(){if(le.snake<0)return;const o=t[le.snake];o.held=-1;const d=o.start*3,u=d+3;o.heading=Math.atan2(a[d+2]-a[u+2],a[d]-a[u]),o.pause=.6,o.liftTarget=.5,g(o),le.snake=-1,le.node=-1}function ae(o,d=0,u=0,f=0){ge.active=o,ge.x=d,ge.y=u,ge.z=f}function _(){return Array.from(a,o=>Math.round(o*1e3))}function v(o){if(!o||o.length!==a.length)return!1;for(let d=0;d<a.length;d++)a[d]=o[d]/1e3;c.set(a);for(const d of t){const u=d.start*3,f=u+3;d.heading=Math.atan2(a[u+2]-a[f+2],a[u]-a[f]),d.held=-1,d.pause=0,d.lift=0,d.climb=0,d.block=0,d.stuck=0,g(d)}return!0}function O(o){const d=Math.round(o/ht);for(let u=0;u<d;u++)Me(ht)}function G(o){const d=t[o],u=d.start*3;return{x:a[u],y:a[u+1],z:a[u+2]}}function K(){let o=1/0,d=-1/0,u=0;for(let f=0;f<s;f++)o=Math.min(o,a[f*3+1]),d=Math.max(d,a[f*3+1]),u=Math.max(u,Math.hypot(a[f*3],a[f*3+2]));return{minY:o,maxY:d,maxR:u}}return{snakes:t,pos:a,rad:l,owner:h,index:w,total:s,pointer:ge,grab:le,get time(){return he},step:Me,update:Pe,warmup:O,save:_,restore:v,pick:Ne,startGrab:ke,moveGrab:p,endGrab:N,setPointer:ae,headOf:G,bounds:K,radiusAt:A}}var Wt=`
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
`;function ca({shadowSize:e=2048}={}){const n=[-2.4,4.2,1.8],r=[2.2,2,-3.2],i=l=>{const m=Math.hypot(l[0],l[1],l[2]);return[l[0]/m,l[1]/m,l[2]/m]},t=(l,m)=>We(l).map(h=>h*m),s=We("#0a0908"),a=new Ft;return a.ortho(-2.4,2.4,-2.4,2.4,.5,10),a.place(n,[0,0,0]),{uniforms:{uKeyDir:{value:i(n)},uKeyLight:{value:t("#ffe2c0",3.2)},uRimDir:{value:i(r)},uRimLight:{value:t("#bcd2ff",2.8)},uSkyLight:{value:t("#9fb0c8",.42)},uGroundLight:{value:t("#3a2616",.42)},uKeyVP:{value:Ee.copy(Ee.create(),a.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:a,shadowSize:e,background:s}}var ua={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},fa={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},da={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},An={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},vn={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},ha={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},ma={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},pa={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},qt=(e,n,r)=>{const i=Math.min(1,Math.max(0,(r-e)/(n-e)));return i*i*(3-2*i)};function Kt(e,n){const r=e.radius,i=e.length,t=e.headLen*r,s=ua[e.id]??1,a=fa[e.id]??.74,c=da[e.id]??.42;let l,m,h;const w=n/t;if(w<=1)l=r*(c+(s-c)*Math.pow(qt(0,.82,w),.75)),m=r*(.36+(a-.36)*qt(0,.62,w)),h=.62;else if(w<=1.7){const E=qt(1,1.7,w);l=r*(s+(.86-s)*E),m=r*(a+(.826-a)*E),h=.62+(.86-.62)*E}else{const E=n/i,R=1.7*t/i,B=Math.sin(Math.PI*Math.min(1,Math.max(0,(E-R)/(.8-R))));l=r*(.86+.14*B),m=l*.96,h=.86}const P=n/i;if(P>.76){const E=Math.pow(Math.max(0,(1-P)/.24),.72);l*=Math.max(E,0),m*=Math.max(E,0)}const A=Math.sqrt(Math.min(1,n/(.32*r))),g=Math.sqrt(Math.min(1,(i-n)/(.08*r)));return[l*A*g,m*A*g,h]}var gn=`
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
`,Aa=`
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
`,va=Aa+`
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
`,ga=`
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth; in vec2 vWH; in vec2 vScale; in float vAngle; in vec2 vTS;
out vec4 o;
void main() { o = vec4(0.0); }
`,bn=e=>We(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));function ba(e,n,r){const i=vn[e.id]??30,t={...r.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(An[e.id]??2.6)/2))},uHeadLen:{value:(An[e.id]??2.6)*.85},uBelly:{value:bn(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(ma[e.id]??.36)},uEyeTh:{value:Math.asin(pa[e.id]??.45)},uEyeR:{value:(ha[e.id]??.2)*e.radius},uIris:{value:bn(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=ct({vertex:gn,fragment:va,uniforms:t}),a=ct({vertex:gn,fragment:ga,uniforms:t,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:a,uniforms:t}}function ya(e,n){const r=e.length,i=e.headLen*e.radius,t=Math.min(r*.3,i*2.2),s=Math.max(26,Math.round(n*.16)),a=[];for(let l=0;l<s;l++){const m=l/s;a.push((m*m*.35+m*.65)*t/r)}const c=n;for(let l=0;l<=c;l++)a.push((t+(r-t)*(l/c))/r);return a}function wa(e,n,r,{quality:i,light:t,limit:s=!0}){const a=r.snakes[n],c=i==="high",l=c?26:18,m=Math.round((a.n-1)*(c?3:2)),h=ya(e,m),w=h.length,P=vn[e.id]??30,A=new Float32Array(w*4),g=new Float32Array(w);let E=0;for(let x=0;x<w;x++){const M=h[x]*e.length,[C,F,z]=Kt(e,M);g[x]=z;const I=.004,[L]=Kt(e,Math.min(e.length,M+I));if(x>0){const q=h[x-1]*e.length,se=Math.max(.55*e.radius,(C+F)*.5);E+=(M-q)/(2*Math.PI*se/P*.84)}A[x*4]=C,A[x*4+1]=F,A[x*4+2]=-(L-C)/I,A[x*4+3]=E}const R=h.findIndex(x=>x*e.length>e.headLen*e.radius),B=w*(l+1),Q=new Float32Array(B),Y=new Float32Array(B),ue=new Float32Array(B*4),ee=new Float32Array(B*2),J=new Float32Array(B);for(let x=0;x<w;x++)for(let M=0;M<=l;M++){const C=x*(l+1)+M;Q[C]=x,Y[C]=M/l,ue.set(A.subarray(x*4,x*4+4),C*4),ee[C*2]=h[x],ee[C*2+1]=h[x]*e.length,J[C]=g[x]}const oe=[];for(let x=0;x<w-1;x++)for(let M=0;M<l;M++){const C=x*(l+1)+M,F=C+l+1;oe.push(C,F,C+1,F,F+1,C+1)}const fe=new At({attributes:{aRow:{data:Q,size:1},aAng:{data:Y,size:1},aProf:{data:ue,size:4},aTS:{data:ee,size:2},aBelly:{data:J,size:1}},index:B>65535?new Uint32Array(oe):new Uint16Array(oe)}),ce=new Float32Array(w*5*4),ve=new xt({width:w,height:5,data:ce,format:"rgba32f",filter:"nearest"}),{mat:we,depth:ne,uniforms:re}=ba(e,n,t);re.uCurve.value=ve,re.uRowsTotal.value=E,re.uHeadRows.value=A[Math.max(0,R)*4+3];const ie=new Qe(fe,we);ie.name="snake-"+e.id;const Ae=new Qe(fe,ne),$=new Qe(_a(),Ea(t,e.tongue));$.visible=!1,$.quaternion=Ke.create();const pe=new Qe;pe.add(ie,$);const de=new Float32Array(w*3),ge=new Float32Array(w*3),le=new Float32Array(w*3),he=new Float32Array(w*3);let _e=0;const Te=new Float32Array(w*3),Me=new Float32Array(w*3);let Re=!1;const Pe=[0,0,0],Ne=[0,0,0],ke=new Float32Array(a.n*3),p=new Float32Array(a.n*3),N=Math.round(Math.min(10,Math.max(2,(e.radius/a.spacing)**2*1.2)));function ae(){const x=a.n,M=r.pos;for(let C=0;C<x;C++)for(let F=0;F<3;F++)ke[C*3+F]=M[(a.start+C)*3+F];for(let C=0;C<N;C++){for(let F=0;F<x;F++)for(let z=0;z<3;z++){const I=ke[Math.max(0,F-1)*3+z],L=ke[F*3+z],q=ke[Math.min(x-1,F+1)*3+z];p[F*3+z]=F<=a.nHead||F===x-1?L:(I+2*L+q)*.25}ke.set(p)}}const _=new Float32Array(a.n*3),v=new Float32Array(a.n),O=new Float32Array(a.n);let G=!1;for(let x=0;x<a.n;x++){let M=e.radius*.6;for(let F=-1;F<=1;F++)M=Math.max(M,Kt(e,Math.min(e.length,Math.max(0,(x+F)*a.spacing)))[0]);const C=Math.min(.9,a.spacing/(1.9*M));v[x]=a.spacing*Math.sin(C/2),O[x]=a.spacing/C}const K=[2,3,5,8],o=K.map(x=>{const M=new Float32Array(a.n);for(let C=0;C<a.n;C++){const F=Math.max(O[C],O[Math.min(a.n-1,C+x)]);M[C]=2*F*Math.sin(Math.min(Math.PI/2,x*a.spacing/(2*F)))*.985}return M});function d(x,M,C,F){const z=(F??Math.min(x-1,M+Math.max(2,Math.round(M*.6))))*3;let I=_[0]-_[z],L=_[1]-_[z+1],q=_[2]-_[z+2];const se=Math.hypot(I,L,q)||1;I/=se,L/=se,q/=se;for(let W=1;W<=M;W++)_[W*3]=_[0]-I*W*C,_[W*3+1]=_[1]-L*W*C,_[W*3+2]=_[2]-q*W*C}function u(x){const M=a.n,C=Math.min(M-3,a.nHead),F=a.spacing;for(let z=0;z<x;z++){d(M,C,F);for(let I=K.length-1;I>=0;I--){const L=K[I],q=o[I];for(let se=Math.max(0,C-L+1);se<M-L;se++){const W=se*3,T=W+L*3;let X=_[T]-_[W],j=_[T+1]-_[W+1],H=_[T+2]-_[W+2],te=Math.hypot(X,j,H);if(te>=q[se])continue;te<1e-7&&(X=_[W]-_[Math.max(0,W-3)],j=_[W+1]-_[Math.max(1,W-2)],H=_[W+2]-_[Math.max(2,W-1)],te=Math.hypot(X,j,H)||1);const me=(q[se]-te)/te,be=se<=C?0:.5,xe=1-be;_[W]-=X*me*be,_[W+1]-=j*me*be,_[W+2]-=H*me*be,_[T]+=X*me*xe,_[T+1]+=j*me*xe,_[T+2]+=H*me*xe}}for(let I=C;I<M-1;I++){const L=z&1?M-1-I+C:I;if(L<C||L>M-2)continue;const q=(L-1)*3,se=L*3,W=(L+1)*3,T=_[se]-(_[q]+_[W])*.5,X=_[se+1]-(_[q+1]+_[W+1])*.5,j=_[se+2]-(_[q+2]+_[W+2])*.5,H=Math.hypot(T,X,j);if(H<=v[L]||H<1e-9)continue;const te=(H-v[L])/H;let me=.25,be=.5,xe=.25;L===C?(me=0,be=0,xe=1.6):L===C+1&&(me=0,be=.6,xe=.4),_[se]-=T*te*be,_[se+1]-=X*te*be,_[se+2]-=j*te*be,_[q]+=T*te*me,_[q+1]+=X*te*me,_[q+2]+=j*te*me,_[W]+=T*te*xe,_[W+1]+=X*te*xe,_[W+2]+=j*te*xe}for(let I=C;I<M-1;I++){const L=I*3,q=L+3,se=_[q]-_[L],W=_[q+1]-_[L+1],T=_[q+2]-_[L+2],X=Math.hypot(se,W,T)||1e-9,j=(X-F)/X,H=I===C?0:.5,te=1-H;_[L]+=se*j*H,_[L+1]+=W*j*H,_[L+2]+=T*j*H,_[q]-=se*j*te,_[q+1]-=W*j*te,_[q+2]-=T*j*te}}}const f=new Float32Array(a.n*3);function k(x){const M=a.n;if(!G){_.set(ke),u(120),f.set(_),G=!0;return}_[0]=ke[0],_[1]=ke[1],_[2]=ke[2];for(let F=3;F<M*3;F++)_[F]+=(ke[F]-_[F])*.4;u(8);const C=(a.held>=0?4:1.3)*x;for(let F=0;F<M*3;F+=3){const z=_[F]-f[F],I=_[F+1]-f[F+1],L=_[F+2]-f[F+2],q=Math.hypot(z,I,L);if(q>C){const se=C/q;_[F]=f[F]+z*se,_[F+1]=f[F+1]+I*se,_[F+2]=f[F+2]+L*se}}{const F=Math.min(M-3,a.nHead);d(M,F,a.spacing,F)}f.set(_)}function y(x,M,C){const F=a.n,z=_,I=0,L=Math.min(F-2,Math.max(0,Math.floor(x))),q=Math.min(1,Math.max(0,x-L)),se=Math.max(0,L-1),W=Math.min(F-1,L+1),T=Math.min(F-1,L+2),X=q*q,j=X*q;for(let H=0;H<3;H++){const te=z[(I+se)*3+H],me=z[(I+L)*3+H],be=z[(I+W)*3+H],xe=z[(I+T)*3+H];M[C+H]=.5*(2*me+(-te+be)*q+(2*te-5*me+4*be-xe)*X+(-te+3*me-3*be+xe)*j)}}function Z(x){const M=a.n;ae();const C=Math.min(.05,Math.max(1/120,x-_e||1/60));_e=x,s?k(C):_.set(ke);for(let T=0;T<w;T++)y(h[T]*(M-1),de,T*3);for(let T=0;T<w;T++){const X=Math.max(0,T-1),j=Math.min(w-1,T+1);let H=de[j*3]-de[X*3],te=de[j*3+1]-de[X*3+1],me=de[j*3+2]-de[X*3+2];const be=Math.hypot(H,te,me)||1;he[T*3]=H/be,he[T*3+1]=te/be,he[T*3+2]=me/be}const F=!Re;let z=0,I=1,L=0;for(let T=0;T<w;T++){const X=he[T*3],j=he[T*3+1],H=he[T*3+2];T===0&&!F&&(z=Te[0],I=Te[1],L=Te[2]);let te=z*X+I*j+L*H;z-=X*te,I-=j*te,L-=H*te;let me=Math.hypot(z,I,L);if(me<1e-4){const Ie=Math.abs(X)<.9?1:0,Ce=Ie?0:1;z=Ce*H-0,I=0*X-Ie*H,L=Ie*j-Ce*X,me=Math.hypot(z,I,L)||1}z/=me,I/=me,L/=me,!F&&T>0&&q(X,j,H,Te[T*3],Te[T*3+1],Te[T*3+2],.5,3.2);const be=-X*j,xe=1-j*j,Ge=-H*j,Fe=Math.hypot(be,xe,Ge);if(Fe>.15){const Ie=(F&&T===0?1:T===0?.06:.22)*Math.min(1,Fe*Fe*1.4);q(X,j,H,be/Fe,xe/Fe,Ge/Fe,Ie,F&&T===0?3.2:.3)}le[T*3]=z,le[T*3+1]=I,le[T*3+2]=L,ge[T*3]=j*L-H*I,ge[T*3+1]=H*z-X*L,ge[T*3+2]=X*I-j*z}Te.set(le),Re=!0;function q(T,X,j,H,te,me,be,xe){let Ge=H*T+te*X+me*j;H-=T*Ge,te-=X*Ge,me-=j*Ge;const Fe=Math.hypot(H,te,me);if(Fe<1e-4)return;H/=Fe,te/=Fe,me/=Fe;const Ie=I*me-L*te,Ce=L*H-z*me,V=z*te-I*H,ye=Math.atan2(Ie*T+Ce*X+V*j,z*H+I*te+L*me),Se=Math.max(-xe,Math.min(xe,ye*be)),Ye=Math.cos(Se),mt=Math.sin(Se),st=X*L-j*I,kt=j*z-T*L,lt=T*I-X*z,Je=z*Ye+st*mt,at=I*Ye+kt*mt,bt=L*Ye+lt*mt,Tt=Math.hypot(Je,at,bt)||1;z=Je/Tt,I=at/Tt,L=bt/Tt}for(let T=0;T<w;T++){ce[T*4]=de[T*3],ce[T*4+1]=de[T*3+1],ce[T*4+2]=de[T*3+2];const X=(w+T)*4,j=(2*w+T)*4,H=(3*w+T)*4;ce[X]=ge[T*3],ce[X+1]=ge[T*3+1],ce[X+2]=ge[T*3+2],ce[j]=le[T*3],ce[j+1]=le[T*3+1],ce[j+2]=le[T*3+2],ce[H]=he[T*3],ce[H+1]=he[T*3+1],ce[H+2]=he[T*3+2]}for(let T=0;T<w;T++){const X=Math.max(0,T-1),j=Math.min(w-1,T+1),H=Math.hypot(de[j*3]-de[X*3],de[j*3+1]-de[X*3+1],de[j*3+2]-de[X*3+2])||1;Me[T*3]=(he[j*3]-he[X*3])/H,Me[T*3+1]=(he[j*3+1]-he[X*3+1])/H,Me[T*3+2]=(he[j*3+2]-he[X*3+2])/H}for(let T=0;T<3;T++){let X=Me[0],j=Me[1],H=Me[2];for(let te=1;te<w-1;te++){const me=Me[te*3],be=Me[te*3+1],xe=Me[te*3+2];Me[te*3]=(X+2*me+Me[te*3+3])*.25,Me[te*3+1]=(j+2*be+Me[te*3+4])*.25,Me[te*3+2]=(H+2*xe+Me[te*3+5])*.25,X=me,j=be,H=xe}}for(let T=0;T<w;T++){const X=(4*w+T)*4;ce[X]=Me[T*3],ce[X+1]=Me[T*3+1],ce[X+2]=Me[T*3+2]}ve.touch(),re.uBreath.value=1+.02*Math.sin(x*(1.1+n*.07)+n);const se=a.flick,W=se>0?Math.sin(Math.PI*Math.min(1,(1-se)*1.15)):0;if($.visible=W>.03,$.visible){const T=b(.1*e.radius/e.length),X=Math.sin(x*34+n)*.3*W;for(let H=0;H<3;H++)Ne[H]=T.dr[H],Pe[H]=-T.t[H]+T.dr[H]*(-.18+X);Ke.look($.quaternion,Pe,Ne);for(let H=0;H<3;H++)$.position[H]=T.p[H]-T.dr[H]*e.radius*.07;const j=e.radius*1.25;$.scale[0]=j*(.55+.45*W),$.scale[1]=j,$.scale[2]=e.radius*1.5*W}}const U={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function b(x){let M=0,C=w-1;for(;C-M>1;){const z=M+C>>1;h[z]<=x?M=z:C=z}const F=h[C]>h[M]?Math.min(1,Math.max(0,(x-h[M])/(h[C]-h[M]))):0;for(let z=0;z<3;z++)U.p[z]=de[M*3+z]+(de[C*3+z]-de[M*3+z])*F,U.sd[z]=ge[M*3+z]+(ge[C*3+z]-ge[M*3+z])*F,U.dr[z]=le[M*3+z]+(le[C*3+z]-le[M*3+z])*F,U.t[z]=he[M*3+z]+(he[C*3+z]-he[M*3+z])*F;return U}function S(){const x=b(e.headLen*e.radius*.45/e.length);return{x:x.p[0]+x.dr[0]*e.radius*.3,y:x.p[1]+x.dr[1]*e.radius*.3,z:x.p[2]+x.dr[2]*e.radius*.3}}function D(){fe.dispose(),ve.dispose(),$.geometry.dispose()}return{sp:e,k:n,group:pe,mesh:ie,shadow:Ae,update:Z,headPoint:S,frameAt:b,dispose:D,rows:w,verts:B,chain:_}}var xa=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(modelMatrix);
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,Ma=`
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
`;function Ea(e,n){return ct({vertex:xa,fragment:Ma,uniforms:{...e.uniforms,uColor:{value:We(n)}},cull:"none"})}function _a(){const r=[],i=[];for(const s of[1,-1]){const a=r.length/3;for(let c=0;c<=14;c++){const l=c/14,m=Math.pow(Math.max(0,(l-.58)/.42),1.3),h=-.05*Math.sin(Math.PI*l)+.07*m,w=s*(.012+.16*m),P=.05*(1-.9*l*l);for(let A=0;A<5;A++){const g=A/5*Math.PI*2;r.push(w-Math.cos(g)*P,h+Math.sin(g)*P*.55,l)}}for(let c=0;c<14;c++)for(let l=0;l<5;l++){const m=a+c*5+l,h=a+c*5+(l+1)%5,w=m+5,P=h+5;i.push(m,w,h,h,w,P)}}const t=new Float32Array(r.length);for(let s=0;s<i.length;s+=3){const a=i[s]*3,c=i[s+1]*3,l=i[s+2]*3,m=r[c]-r[a],h=r[c+1]-r[a+1],w=r[c+2]-r[a+2],P=r[l]-r[a],A=r[l+1]-r[a+1],g=r[l+2]-r[a+2],E=h*g-w*A,R=w*P-m*g,B=m*A-h*P;for(const Q of[a,c,l])t[Q]+=E,t[Q+1]+=R,t[Q+2]+=B}for(let s=0;s<t.length;s+=3){const a=Math.hypot(t[s],t[s+1],t[s+2])||1;t[s]/=a,t[s+1]/=a,t[s+2]/=a}return new At({attributes:{position:{data:new Float32Array(r)},normal:{data:t}},index:new Uint16Array(i)})}function yn(e,n,{repeat:r=!1}={}){const i=document.createElement("canvas");i.width=i.height=e;const t=i.getContext("2d",{willReadFrequently:!0});n(t,e);const s=t.getImageData(0,0,e,e).data;return new xt({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:r?"repeat":"clamp",mipmap:!0})}function ka(e){return yn(512,(n,r)=>{n.fillStyle="#16110d",n.fillRect(0,0,r,r);for(let i=0;i<7e3;i++){const t=e()*r,s=e()*r,a=.8+e()*3.2,c=8+e()*16;n.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${c}%)`,n.globalAlpha=.3+e()*.5,n.beginPath(),n.ellipse(t,s,a,a*(.4+e()*.6),e()*3.14,0,6.283),n.fill()}n.globalAlpha=1},{repeat:!0})}function Ta(){const e=jt(11);return yn(256,(n,r)=>{n.clearRect(0,0,r,r);const i=n.createLinearGradient(0,0,r,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),n.fillStyle=i,n.beginPath(),n.moveTo(8,r/2),n.bezierCurveTo(r*.3,r*.02,r*.75,r*.08,r-6,r/2),n.bezierCurveTo(r*.75,r*.92,r*.3,r*.98,8,r/2),n.fill(),n.strokeStyle="rgba(80,55,35,0.55)",n.lineWidth=3,n.beginPath(),n.moveTo(8,r/2),n.lineTo(r-10,r/2),n.stroke(),n.lineWidth=1.4;for(let t=1;t<9;t++){const s=t/9*r*.9;n.beginPath(),n.moveTo(s,r/2),n.quadraticCurveTo(s+18,r/2-30,s+34,r*.2+t*2),n.stroke(),n.beginPath(),n.moveTo(s,r/2),n.quadraticCurveTo(s+18,r/2+30,s+34,r*.8-t*2),n.stroke()}for(let t=0;t<400;t++)n.fillStyle=`rgba(60,40,25,${e()*.25})`,n.fillRect(e()*r,e()*r,2,2)})}var Ra=`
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
`,Pa=`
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
`,Sa=(e,n,r)=>{const i=t=>{const s=(t+e*12)%12,a=n*Math.min(r,1-r);return r-a*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function Fa(e,{quality:n,seed:r=3}){const i=jt(r),t=n==="high",s=new Qe,a=(ne,re={},ie={})=>ct({vertex:Ra,fragment:Pa,defines:re,uniforms:{...e.uniforms,uColor:{value:We(ne.color??"#ffffff")},uRough:{value:ne.roughness??1},tMap:{value:ne.map??null}},...ie}),c=t?160:96,l=c+1,m=12/c,h=new Float32Array(l*l*3),w=new Float32Array(l*l*3),P=(ne,re)=>Xe(ne,re)+Math.sin(ne*7.1+re*3.3)*.006+Math.sin(ne*17.3-re*13.1)*.003-.004;for(let ne=0;ne<l;ne++)for(let re=0;re<l;re++){const ie=(ne*l+re)*3,Ae=(re/c-.5)*12,$=(ne/c-.5)*12;h[ie]=Ae,h[ie+1]=P(Ae,$),h[ie+2]=$;const pe=(P(Ae-m,$)-P(Ae+m,$))/(2*m),de=(P(Ae,$-m)-P(Ae,$+m))/(2*m),ge=Math.hypot(pe,1,de);w[ie]=pe/ge,w[ie+1]=1/ge,w[ie+2]=de/ge}const A=new Uint32Array(c*c*6);for(let ne=0,re=0;ne<c;ne++)for(let ie=0;ie<c;ie++){const Ae=ne*l+ie,$=Ae+1,pe=Ae+l,de=pe+1;A[re++]=Ae,A[re++]=pe,A[re++]=$,A[re++]=$,A[re++]=pe,A[re++]=de}const g=ka(i);s.add(new Qe(new At({attributes:{position:{data:h},normal:{data:w}},index:A}),a({map:g,roughness:.96,color:"#b8a898"},{SOIL:1})));const E=Ee.create(),R=Ke.create(),B=Ke.create(),Q=[1,0,0],Y=[0,1,0],ue=[0,0,1],ee=(ne,re,ie)=>(Ke.fromAxisAngle(R,Q,ne),Ke.multiply(R,R,Ke.fromAxisAngle(B,Y,re)),Ke.multiply(R,R,Ke.fromAxisAngle(B,ue,ie)));function J(ne,re,ie,Ae,$,pe){const de=new Float32Array(Ae*16),ge=pe?new Float32Array(Ae*3):null;for(let he=0;he<Ae;he++){const _e=$(he);de.set(Ee.compose(E,_e.at,ee(_e.turn[0],_e.turn[1],_e.turn[2]),_e.size),he*16),ge&&ge.set(_e.tint,he*3)}const le={position:{data:new Float32Array(ne)},normal:{data:On(ne,re)},instanceMatrix:{data:de,size:16,instanced:!0}};ge&&(le.instanceColor={data:ge,size:3,instanced:!0}),s.add(new Qe(new At({attributes:le,instances:Ae}),ie))}const oe=[],fe=8,ce=2,ve=(ne,re)=>{const ie=ne/fe-.5,Ae=(re/ce-.5)*.5;return[ie,-Math.abs(Ae)*.35+ie*ie*.18,Ae]};for(let ne=0;ne<ce;ne++)for(let re=0;re<fe;re++){const ie=ve(re,ne),Ae=ve(re+1,ne),$=ve(re+1,ne+1),pe=ve(re,ne+1);oe.push(...ie,...$,...Ae,...ie,...pe,...$)}const we=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return J(oe,180,a({map:Ta(),roughness:.85},{LEAF:1},{cull:"none"}),t?340:180,()=>{const ne=.3+Math.pow(i(),.8)*3.8,re=i()*Math.PI*2,ie=Math.cos(re)*ne,Ae=Math.sin(re)*ne,$=.14+i()*.22,pe=[ie,Xe(ie,Ae)+.008+i()*.02,Ae],de=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],ge=[$,$,$*(.8+i()*.4)],le=We(we[Math.floor(i()*we.length)]),he=.6+i()*.5;return{at:pe,turn:de,size:ge,tint:[le[0]*he,le[1]*he,le[2]*he]}},!0),J(Bn(Nn(.018,1,6,{top:.012}),Math.PI/2),70,a({color:"#3b2a1e",roughness:.9}),t?60:30,()=>{const ne=.8+i()*3.4,re=i()*Math.PI*2,ie=Math.cos(re)*ne,Ae=Math.sin(re)*ne,$=.25+i()*.7,pe=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[ie,Xe(ie,Ae)+.012,Ae],turn:pe,size:[$,.7+i()*.8,.7+i()*.8]}},!1),J(Dn(1,2),180,a({color:"#6d655c",roughness:.7}),36,()=>{const ne=1.6+i()*2.8,re=i()*Math.PI*2,ie=Math.cos(re)*ne,Ae=Math.sin(re)*ne,$=.03+i()*.07,pe=[i()*3,i()*3,i()*3],de=[$*(1+i()*.6),$*.6,$];return{at:[ie,Xe(ie,Ae)+$*.3,Ae],turn:pe,size:de,tint:Sa(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density(ne){e.uniforms.uFog.value[3]=ne}}}}var Et={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function Ca(e){const n=atob(e),r=new Uint8Array(n.length);for(let i=0;i<n.length;i++)r[i]=n.charCodeAt(i);return new Int16Array(r.buffer)}function za({species:e,quality:n,seed:r=Et?.seed??7,warmSeconds:i=9}){const t=la(e,{seed:r});let s=!1;try{s=!!Et&&Et.counts.join()===t.snakes.map(Q=>Q.n).join()&&t.restore(Ca(Et.q))}catch{s=!1}const a=ca({shadowSize:n==="high"?2048:1024}),c=Fa(a,{quality:n}),l=e.map((Q,Y)=>wa(Q,Y,t,{quality:n,light:a})),m=new Qe;m.add(c.root);for(const Q of l)m.add(Q.group);const h=new Qe;for(const Q of l)h.add(Q.shadow);const w=s?40:Math.round(i*60);let P=0;function A(Q=12){const Y=performance.now();for(;P<w&&performance.now()-Y<Q;)t.step(),P++;return P/w}let g=0;const E=e.map((Q,Y)=>t.headOf(Y));function R(Q,Y){t.update(Q);for(const ee of l)ee.update(Y);let ue=0;e.forEach((ee,J)=>{const oe=t.headOf(J);ue+=Math.hypot(oe.x-E[J].x,oe.y-E[J].y,oe.z-E[J].z),E[J]=oe}),g+=(Math.min(1,ue/Math.max(Q,.001)/1.4)-g)*Math.min(1,Q*3)}function B(){return e.map((Q,Y)=>{const ue=t.headOf(Y),ee=t.snakes[Y];return{id:Q.id,x:Math.round(ue.x*100)/100,y:Math.round(ue.y*100)/100,z:Math.round(ue.z*100)/100,state:ee.held>=0?"held":ee.pause>0?"resting":ee.curious>.2?"curious":"crawling"}})}return{sim:t,world:c,bodies:l,root:m,shadows:h,light:a,grown:s,get warm(){return P>=w},get activity(){return g},warmSlice:A,update:R,snapshot:B}}var La=`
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
`,Na=`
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
`,Da=`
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
`;function Ba({quality:e,nest:n}){const r=e==="high";return function({renderer:t,scene:s,camera:a}){const c=n.light,l=c.background,m=t.target(c.shadowSize,c.shadowSize,{depth:"shadow"});c.uniforms.tKeyShadow.value=m.depthTexture,c.uniforms.uKeyShadow.value[2]=1;const h={uFocus:{value:2},uAperture:{value:r?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:r?1:0}},w=new xt({width:1,height:1,data:new Uint8Array([255,255,255,255])}),P=zt(La,{tDepth:{value:null},uProjInv:{value:a.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),A=zt(Na,{tColor:{value:null},tDepth:{value:null},tAO:{value:w},uTexel:{value:[0,0]},...h},{defines:{TAPS:r?96:56}}),g=zt(Da,{tColor:{value:null},tDepth:{value:null},tAO:{value:w},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...h});let E=null,R=null,B=null,Q=1,Y=1,ue=1;function ee(){E?.dispose(),R?.dispose(),B?.dispose(),R=null;const J=Math.max(1,Math.round(Q*ue)),oe=Math.max(1,Math.round(Y*ue));E=t.target(J,oe,{depth:"texture",samples:4}),B=t.target(Math.ceil(J/2),Math.ceil(oe/2));for(const fe of[A,g])fe.uniforms.tColor.value=E.texture,fe.uniforms.tDepth.value=E.depthTexture;A.uniforms.uTexel.value=[1/J,1/oe],g.uniforms.tDof.value=B.texture,h.uMaxR.value=(r?24:16)*Math.max(.6,oe/900),r&&(R=t.target(Math.ceil(J/2),Math.ceil(oe/2),{format:"rgba8"}),P.uniforms.tDepth.value=E.depthTexture,A.uniforms.tAO.value=R.texture,g.uniforms.tAO.value=R.texture)}return{uniforms:h,render(J){E||ee(),g.uniforms.uTime.value+=J||.016,h.uNear.value=a.near,h.uFar.value=a.far,t.setTarget(m),t.clear(0,0,0,0),t.render(n.shadows,c.shadowCamera),t.setTarget(E),t.clear(l[0],l[1],l[2],1),t.render(s,a),R&&(P.uniforms.uProjY.value=a.projection[5],P.render(t,R)),A.render(t,B),g.render(t,null)},setPixelRatio(J){ue=J,E&&ee()},setSize(J,oe){Q=J,Y=oe,ee()},dispose(){E?.dispose(),R?.dispose(),B?.dispose(),m.dispose(),w.dispose()}}}}var He=class{constructor(e=0,n=0,r=0){this.x=e,this.y=n,this.z=r}set(e,n,r){return this.x=e,this.y=n,this.z=r,this}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}times(e){return this.x*=e,this.y*=e,this.z*=e,this}lerp(e,n){return this.x+=(e.x-this.x)*n,this.y+=(e.y-this.y)*n,this.z+=(e.z-this.z)*n,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(e){return Math.hypot(this.x-e.x,this.y-e.y,this.z-e.z)}},_t=(e,n,r)=>e<n?n:e>r?r:e;function Oa({nest:e,camera:n,canvas:r,fog:i,lens:t,onHero:s,onGrab:a,onFirstTouch:c}){const{sim:l,bodies:m}=e,h=new He(n.position[0],n.position[1],n.position[2]),w=()=>new He(-n.world[8],-n.world[9],-n.world[10]),P=new He(0,.25,0),A=new He,g=new He(0,.25,0),E={r:2.2,theta:.6,phi:.95},R={r:1.5,theta:.6,phi:.95};let B="cinematic",Q=0,Y=0,ue=0,ee=!1,J=!0,oe=0;const fe={x:0,y:.3,z:0,r:1.4,set:!1};function ce(b){let S=0,D=0,x=0;const M=l.pos,C=l.total;for(let L=0;L<C;L++)S+=M[L*3],D+=M[L*3+1],x+=M[L*3+2];S/=C,D/=C,x/=C;let F=0;for(let L=0;L<C;L++){const q=M[L*3]-S,se=M[L*3+1]-D,W=M[L*3+2]-x,T=q*q+se*se+W*W;T>F&&(F=T)}const z=Math.sqrt(F)+.16,I=fe.set?1-Math.exp(-b*1.5):1;fe.x+=(S-fe.x)*I,fe.y+=(D-fe.y)*I,fe.z+=(x-fe.z)*I,fe.r+=(z-fe.r)*I,fe.set=!0}function ve(){const b=n.fov*Math.PI/360,S=Math.atan(Math.tan(b)*(r.clientWidth/Math.max(1,r.clientHeight)));return fe.r/Math.sin(Math.min(b,S))*.88}function we(b="user"){J=!0,Y=0,ee=!1,re="knot",B==="free"&&(R.r=ve(),R.phi=.84),s?.(-1,b)}let ne=2,re="knot",ie=!0,Ae=!1;const $=new Map;let pe=null,de=0,ge=0;const le={n:new He(0,0,1),p:new He},he=new He,_e={origin:new He,direction:new He};function Te(b){const S=r.getBoundingClientRect(),D=n.ray((b.clientX-S.left)/S.width*2-1,-((b.clientY-S.top)/S.height)*2+1);return _e.origin.set(D.origin[0],D.origin[1],D.origin[2]),_e.direction.set(D.direction[0],D.direction[1],D.direction[2]),_e}function Me(b,S){const D=b.direction.dot(le.n);if(Math.abs(D)<1e-9)return null;const x=((le.p.x-b.origin.x)*le.n.x+(le.p.y-b.origin.y)*le.n.y+(le.p.z-b.origin.z)*le.n.z)/D;return x<0?null:S.set(b.origin.x+b.direction.x*x,b.origin.y+b.direction.y*x,b.origin.z+b.direction.z*x)}function Re(b){const S=Te(b);return l.pick(S.origin.x,S.origin.y,S.origin.z,S.direction.x,S.direction.y,S.direction.z)}function Pe(b){const S=Te(b);for(let D=.05;D<30;D+=.02){const x=S.origin.x+S.direction.x*D,M=S.origin.y+S.direction.y*D,C=S.origin.z+S.direction.z*D;if(M<=Xe(x,C)+.02)return new He(x,M,C)}return null}function Ne(){ue=0,Ae||(Ae=!0,c?.())}function ke(b,S="user"){const D=J;Q=(b+m.length)%m.length,J=!1,Y=0,ee=!0,re="hero",D&&B==="free"&&(R.r=Math.min(R.r,1.5)),s?.(Q,S)}function p(){const b=m[Q],S=b.sp,D=b.frameAt(S.headLen*S.radius*.45/S.length),x=l.headOf(Q),M=Math.hypot(x.x,x.z)||1,C=(D.sd[0]*x.x+D.sd[2]*x.z)/M>=0?1:-1;let F=D.sd[0]*C*.8+D.dr[0]*.75-D.t[0]*.2,z=D.sd[1]*C*.8+D.dr[1]*.75-D.t[1]*.2,I=D.sd[2]*C*.8+D.dr[2]*.75-D.t[2]*.2;z=Math.max(z,.4);const L=Math.hypot(F,z,I)||1;return{theta:Math.atan2(I/L,F/L),phi:Math.acos(z/L)}}function N(){let b=(Q+1)%m.length,S=-1e9;for(let D=0;D<m.length;D++){if(D===Q)continue;const x=l.headOf(D);let M=0;for(let F=0;F<l.total;F++){if(l.owner[F]===D)continue;const z=l.pos[F*3]-x.x,I=l.pos[F*3+2]-x.z;z*z+I*I<.03&&l.pos[F*3+1]>x.y+.02&&M++}const C=x.y*2+Math.hypot(x.x,x.z)*.4-M*.6+Math.random()*.3+(D===(Q+1)%m.length?.15:0);C>S&&(S=C,b=D)}return b}function ae(b){if(r.setPointerCapture?.(b.pointerId),$.set(b.pointerId,{x:b.clientX,y:b.clientY}),Ne(),$.size===2){pe?.kind==="grab"&&(l.endGrab(),a?.(-1));const[D,x]=[...$.values()];de=Math.hypot(D.x-x.x,D.y-x.y),ge=R.r,pe={kind:"pinch"};return}const S=Re(b);S?(B="free",le.n.copy(w()).times(-1),le.p.set(S.x,S.y,S.z),l.startGrab(S.snake,S.node,S.x,S.y,S.z),pe={kind:"grab",x:b.clientX,y:b.clientY,t:performance.now(),moved:0,snake:S.snake,point:S},a?.(S.snake)):pe={kind:"orbit",x:b.clientX,y:b.clientY,t:performance.now(),moved:0}}function _(b){const S=$.get(b.pointerId);if(b.pointerType==="mouse"&&!pe){const M=Pe(b);M&&l.setPointer(!0,M.x,M.y,M.z)}if(!S)return;const D=b.clientX-S.x,x=b.clientY-S.y;if(S.x=b.clientX,S.y=b.clientY,!!pe){if(Ne(),pe.kind==="pinch"&&$.size>=2){const[M,C]=[...$.values()],F=Math.hypot(M.x-C.x,M.y-C.y);R.r=_t(ge*(de/Math.max(F,1)),.75,8),B="free";return}if(pe.moved+=Math.abs(D)+Math.abs(x),pe.kind==="grab"){const M=Te(b);if(Me(M,he)){const C=Xe(he.x,he.z)+.05;l.moveGrab(he.x,Math.max(he.y,C),he.z),l.setPointer(!0,he.x,he.y,he.z)}}else if(pe.kind==="orbit"&&pe.moved>4){B="free",J||(ee=!1),R.theta-=D*.0062,R.phi=_t(R.phi-x*.0048,.28,1.38);const M=Pe(b);M&&l.setPointer(!0,M.x,M.y,M.z)}}}function v(b){if($.delete(b.pointerId),!pe)return;const S=performance.now()-(pe.t??0)<320&&(pe.moved??0)<8;if(pe.kind==="grab")l.endGrab(),a?.(-1),S&&(B="free",ke(pe.snake,"tap"));else if(pe.kind==="orbit"&&S){const D=Pe(b);D&&!J&&(g.copy(D),re="point",ee=!1,B="free")}$.size===0&&(pe=null,b.pointerType!=="mouse"&&l.setPointer(!1))}function O(b){b.preventDefault(),Ne(),B="free",R.r=_t(R.r*Math.exp(b.deltaY*.0012),.75,8)}function G(){pe||l.setPointer(!1)}r.style.touchAction="none",r.addEventListener("pointerdown",ae),r.addEventListener("pointermove",_),r.addEventListener("pointerup",v),r.addEventListener("pointercancel",v),r.addEventListener("pointerleave",G),r.addEventListener("wheel",O,{passive:!1});const K=new He,o=new He,d=()=>r.clientHeight>r.clientWidth*1.15;let u=0,f=!0,k=!1;function y(b){const S=h.x,D=h.y,x=h.z,M=b.x-S,C=b.y-D,F=b.z-x,z=M*M+C*C+F*F;if(z<1e-6)return!1;for(let I=0;I<l.total;I++){if(l.owner[I]===Q&&l.index[I]<14)continue;const L=l.pos[I*3]-S,q=l.pos[I*3+1]-D,se=l.pos[I*3+2]-x,W=(L*M+q*C+se*F)/z;if(W<=.04||W>=.9)continue;const T=L-M*W,X=q-C*W,j=se-F*W,H=l.rad[I]*.9;if(T*T+X*X+j*j<H*H)return!0}return!1}function Z(b,S){ue+=b,B==="free"&&ie&&ue>16&&!pe&&(B="cinematic",J||(ee=!0,re="hero"));const D=r.clientWidth/Math.max(1,r.clientHeight),x=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(D,.2))*180/Math.PI);if(Math.abs(n.fov-x)>.05&&n.perspective(x),ce(b),B==="cinematic"&&J)Y+=b,Y>(oe===0?10:7)&&(oe=1,ke(N(),"auto")),R.theta+=b*.09,R.r=ve(),R.phi=.84+.05*Math.sin(S*.11);else if(B==="cinematic"){Y+=b,Y>11&&(++oe%4===0?we("auto"):ke(N(),"auto"));const W=p(),T=.3*Math.sin(S*.05+Q);let X=W.theta+T-R.theta;X=Math.atan2(Math.sin(X),Math.cos(X)),R.theta+=X*Math.min(1,b*.5),R.r=1.05+.25*Math.sin(S*.13),R.phi=Math.min(1.2,Math.max(.55,W.phi))+.08*Math.sin(S*.09)}const M=m[Q].headPoint();if(f&&J)P.set(fe.x,fe.y,fe.z),A.copy(P),E.r=R.r=ve(),E.phi=R.phi=.84,E.theta=R.theta=.9;else if(f){P.copy(M),A.copy(M);const W=p();R.theta=E.theta=W.theta,E.r=R.r=1.15,E.phi=R.phi=Math.min(1.2,Math.max(.55,W.phi))}J?A.set(fe.x,fe.y,fe.z):ee&&B==="free"&&E.r>2.2?A.set(0,.3,0).lerp(M,_t((3.2-E.r)/1,0,1)):ee?A.copy(M):B==="free"&&re==="point"?A.lerp(g,Math.min(1,b*.8)):A.copy(P);const C=k?1:1-Math.exp(-b*(B==="cinematic"?1.4:2.6)),F=k?1:1-Math.exp(-b*2.2);if(k&&!J&&B==="cinematic"){const W=p();R.theta=W.theta,R.phi=Math.min(1.2,Math.max(.55,W.phi)),R.r=1.15}if(P.lerp(A,C),E.r+=(R.r-E.r)*F,E.phi+=(R.phi-E.phi)*F,E.theta+=(R.theta-E.theta)*F,f&&J&&(ne=E.r,f=!1),f){for(let W=0;W<14;W++){const T=Math.max(.22,E.phi+u);if(h.set(P.x+E.r*Math.sin(T)*Math.cos(E.theta),P.y+E.r*Math.cos(T),P.z+E.r*Math.sin(T)*Math.sin(E.theta)),!y(M))break;u=Math.max(-.62,u-.05)}ne=h.distanceTo(M),f=!1}if(J)u+=(0-u)*Math.min(1,b*2);else if(B==="cinematic"||ee&&!pe){const W=y(M);u+=W?-b*(B==="cinematic"?.55:.3):b*.12,u=Math.max(-.62,Math.min(0,u))}else u+=(0-u)*Math.min(1,b);const z=Math.max(.22,E.phi+u);h.set(P.x+E.r*Math.sin(z)*Math.cos(E.theta),P.y+E.r*Math.cos(z),P.z+E.r*Math.sin(z)*Math.sin(E.theta));const I=Xe(h.x,h.z)+(B==="cinematic"?.32:.12);h.y<I&&(h.y=I);for(let W=0;W<2;W++)for(let T=0;T<l.total;T++){const X=h.x-l.pos[T*3],j=h.y-l.pos[T*3+1],H=h.z-l.pos[T*3+2],te=l.rad[T]+n.near*2+.05,me=X*X+j*j+H*H;if(me>=te*te||me<1e-10)continue;const be=Math.sqrt(me),xe=(te-be)/be;h.x+=X*xe,h.y+=j*xe,h.z+=H*xe}const L=J?E.r*(d()?.075:0):E.r*(d()?.1:.08);n.place([h.x,h.y,h.z],[P.x,P.y-L,P.z]),i&&(i.density=.23/Math.max(1,h.distanceTo(P)));let q=g;if(re==="knot")q=o.set(fe.x,fe.y,fe.z);else if(re==="hero"){q=o.copy(h).sub(M);const W=q.length()||1;q.times(Math.min(W*.5,m[Q].sp.radius*.45)/W).add(M)}const se=K.copy(q).sub(h).dot(w());ne+=(Math.max(.15,se)-ne)*(1-Math.exp(-b*3.2)),k&&(ne=Math.max(.15,se)),t&&(t.uniforms.uFocus.value=ne),k=!1}function U(){r.removeEventListener("pointerdown",ae),r.removeEventListener("pointermove",_),r.removeEventListener("pointerup",v),r.removeEventListener("pointercancel",v),r.removeEventListener("pointerleave",G),r.removeEventListener("wheel",O)}return{update:Z,dispose:U,setHero:ke,setOverview:we,pickVisible:()=>N(),cut(){k=!0},get hero(){return J?-1:Q},get overview(){return J},get mode(){return B},get focus(){return ne},setCinematic(b){ie=b,B=b?"cinematic":"free",b&&!J&&(ee=!0,re="hero")},nudge(b){const S=m.length,D=J?-1:Q,x=((D+1+b)%(S+1)+(S+1))%(S+1)-1;x<0?we("user"):(ke(x,"user"),B==="free"&&(ee=!0))},get lens(){return t},set lens(b){t=b}}}function Ia(){let e=null,n=null,r=null,i=null,t=!1,s=null;function a(){const h=e.sampleRate*2,w=e.createBuffer(1,h,e.sampleRate),P=w.getChannelData(0);let A=0;for(let g=0;g<h;g++){const E=Math.random()*2-1;A=.97*A+.03*E,P[g]=A*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return w}function c(){if(e)return;const h=globalThis.AudioContext||globalThis.webkitAudioContext;if(!h)return;e=new h,n=e.createGain(),n.gain.value=t?0:.8,n.connect(e.destination),s=a();const w=e.createBufferSource();w.buffer=s,w.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,r=e.createGain(),r.gain.value=0,w.connect(i).connect(r).connect(n),w.start();const P=e.createBufferSource();P.buffer=s,P.loop=!0,P.playbackRate.value=.5;const A=e.createBiquadFilter();A.type="lowpass",A.frequency.value=160;const g=e.createGain();g.gain.value=.05,P.connect(A).connect(g).connect(n),P.start()}function l(h){if(!e||!r)return;const w=e.currentTime;r.gain.setTargetAtTime(.015+h*.16,w,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,w,.3)}function m(){if(!e||t)return;const h=e.currentTime,w=e.createBufferSource();w.buffer=s,w.playbackRate.value=1.6;const P=e.createBiquadFilter();P.type="highpass",P.frequency.value=3500;const A=e.createBiquadFilter();A.type="peaking",A.frequency.value=6e3,A.gain.value=8;const g=e.createGain();g.gain.setValueAtTime(0,h),g.gain.linearRampToValueAtTime(.35,h+.06),g.gain.exponentialRampToValueAtTime(.001,h+.9),w.connect(P).connect(A).connect(g).connect(n),w.start(h,Math.random()),w.stop(h+1)}return{start:c,update:l,hiss:m,resume(){e?.resume?.()},setMuted(h){t=h,n&&n.gain.setTargetAtTime(h?0:.8,e.currentTime,.05)},get started(){return!!e}}}var nt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],Ua={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function Ha(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function Ga(e,n={}){globalThis.clarity={aiDiscover:Vt,getAIAuditLog:Rn,clock:Ve,game:()=>Vt().find(r=>r.component===e)??null,...n}}function Qa(){try{const e=location.hash.slice(1);if(e==="high"||e==="low")return e;const n=new URLSearchParams(location.search).get("q");if(n==="high"||n==="low")return n}catch{}return"high"}function ja(e){const n=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?n?1.5:1.75:n?1.25:1.5}function Wa(){try{return window.top===window.self}catch{return!1}}function qa({children:e}={}){return Rt(()=>{const n=Oe(Qa()),r=Oe(Wa()),i=Oe(-1),t=Oe(!0),s=Oe(!1),a=Oe(0),c=Oe(!0),l=Oe(-1),m=Oe(!0),h=Oe(!1),w=Oe([]),P=Oe(Ha()),A=Oe(!0),g=$e(()=>Ua.en),E=$e(()=>i.get()<0?g.get().knot:nt[i.get()].en.name),R=$e(()=>i.get()<0?g.get().knotSub:nt[i.get()].latin),B=$e(()=>i.get()<0?g.get().knotFact:nt[i.get()].en.fact),Q=$e(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),Y=$e(()=>l.get()>=0?nt[l.get()].en.name:""),ue=$e(()=>[{k:-1,id:"knot",name:g.get().knot,on:i.get()<0}].concat(nt.map((V,ye)=>({k:ye,id:V.id,name:V.en.name,on:ye===i.get()})))),ee=za({species:nt,quality:n.get(),warmSeconds:n.get()==="high"?9:7}),J=Ba({quality:n.get(),nest:ee}),oe=Ia();let fe=null,ce=null,ve=0,we=0,ne=0;function re(V){ce&&(V<0?ce.setOverview("user"):ce.setHero(V,"user"))}function ie(V){ce&&ce.nudge(V)}function Ae(){A.set(!A.get()),we=0}function $(){t.set(!t.get()),ce&&ce.setCinematic(t.get())}function pe(){c.set(!c.get()),oe.setMuted(!c.get()),c.get()&&(oe.start(),oe.resume())}function de(V){if(V!==n.get()){try{const ye=new URL(location.href);ye.searchParams.delete("q"),ye.hash=V,history.replaceState(null,"",ye.toString())}catch{}location.reload()}}function ge(){if(!fe)return;const V=document.createElement("a");V.href=fe.screenshot("image/png"),V.download="serpentine-"+(i.get()<0?"knot":nt[i.get()].id)+".png",V.click()}function le(V){fe=V,ce=Oa({nest:ee,camera:V.camera,canvas:V.canvas,fog:ee.world.fog,lens:V.effects,onHero:ye=>{i.set(ye),A.set(!0),we=0},onGrab:ye=>{l.set(ye),ye>=0&&oe.hiss()},onFirstTouch:()=>{m.set(!1),c.get()&&(oe.start(),oe.resume())}})}function he(V){if(!ee.warm){a.set(Math.round(ee.warmSlice(14)*100));return}!s.get()&&ce&&(w.set(ee.snapshot()),s.set(!0)),ee.update(V,Ve.elapsed),ce&&ce.update(V,Ve.elapsed),oe.update(ee.activity),we=we+V,A.get()&&we>7&&A.set(!1),ve=ve+V,ve>.5&&(ve=0,w.set(ee.snapshot()))}function _e(V){if(!ce)return;if(V==="knot"||V==="all"||V===-1){ce.setOverview("agent");return}const ye=nt.findIndex(Se=>Se.id===V||Se.en.name===V);ye>=0&&ce.setHero(ye,"agent")}const Te=na({object:ee.root}),Me=ra({class:"serp-scene",dpr:$e(()=>ja(n.get())),camera:{fov:30,near:.05,far:40},effects:J,onCreated:V=>le(V),children:{default:[Te]}}),Re=ze(()=>g.get().title),Pe=document.createElement("b");Pe.appendChild(Re);const Ne=ze(()=>g.get().tagline),ke=document.createElement("i");ke.appendChild(Ne);const p=document.createTextNode("Clarity.js · its own renderer"),N=document.createElement("span");N.appendChild(p);const ae=document.createElement("div");ae.className="serp-plate",ae.appendChild(Pe),ae.appendChild(ke),ae.appendChild(N);const _=ze(()=>c.get()?"🔊":"🔇"),v=document.createElement("button");v.className="serp-chip",v.addEventListener("click",V=>{pe()}),Be(()=>{yt(v,"aria-label",g.get().sound)}),v.appendChild(_);const O=wt(()=>r.get(),()=>{const V=document.createTextNode("📷"),ye=document.createElement("button");return ye.className="serp-chip",ye.setAttribute("data-testid","photo"),ye.addEventListener("click",Se=>{ge()}),Be(()=>{yt(ye,"aria-label",g.get().photo)}),ye.appendChild(V),pt(ye)}),G=document.createTextNode("?"),K=document.createElement("button");K.className="serp-chip",K.addEventListener("click",V=>{h.set(!h.get())}),K.appendChild(G);const o=document.createElement("div");o.className="serp-top",o.appendChild(v),o.appendChild(O),o.appendChild(K);const d=wt(()=>h.get(),()=>{const V=ze(()=>g.get().about),ye=document.createElement("p");ye.appendChild(V);const Se=ze(()=>g.get().quality),Ye=document.createElement("span");Ye.appendChild(Se);const mt=ze(()=>g.get().high),st=document.createElement("button");Be(()=>rt(st,n.get()==="high"?"on":"")),st.addEventListener("click",bt=>{de("high")}),st.appendChild(mt);const kt=ze(()=>g.get().low),lt=document.createElement("button");Be(()=>rt(lt,n.get()==="low"?"on":"")),lt.addEventListener("click",bt=>{de("low")}),lt.appendChild(kt);const Je=document.createElement("div");Je.className="serp-seg",Je.appendChild(Ye),Je.appendChild(st),Je.appendChild(lt);const at=document.createElement("div");return at.className="serp-about",at.appendChild(ye),at.appendChild(Je),pt(at)}),u=ze(()=>Q.get()),f=document.createElement("div");f.className="serp-card-k",f.appendChild(u);const k=ze(()=>E.get()),y=document.createElement("h2");y.appendChild(k);const Z=ze(()=>R.get()),U=document.createElement("em");U.appendChild(Z);const b=ze(()=>B.get()),S=document.createElement("p");S.appendChild(b);const D=Mn(()=>ue.get(),V=>V?.id,(V,ye)=>{const Se=document.createElement("button");return Be(()=>rt(Se,"serp-dot d-"+V.get().id+(V.get().on?" on":""))),Be(()=>{yt(Se,"title",V.get().name)}),Be(()=>{yt(Se,"aria-label",V.get().name)}),Se.addEventListener("click",Ye=>{Ye.stopPropagation(),re(V.get().k)}),pt(Se)},ue),x=document.createElement("div");x.className="serp-dots",x.appendChild(D);const M=document.createElement("div");Be(()=>rt(M,"serp-card"+(A.get()?"":" collapsed"))),M.setAttribute("data-testid","species-card"),M.addEventListener("click",V=>{Ae()}),M.appendChild(f),M.appendChild(y),M.appendChild(U),M.appendChild(S),M.appendChild(x);const C=document.createTextNode("‹"),F=document.createElement("button");F.className="serp-chip",F.addEventListener("click",V=>{ie(-1)}),F.setAttribute("aria-label","previous"),F.appendChild(C);const z=ze(()=>t.get()?"● "+g.get().cinematic:"○ "+g.get().free),I=document.createElement("button");Be(()=>rt(I,"serp-chip wide"+(t.get()?" on":""))),I.setAttribute("data-testid","cinematic"),I.addEventListener("click",V=>{$()}),I.appendChild(z);const L=document.createTextNode("›"),q=document.createElement("button");q.className="serp-chip",q.addEventListener("click",V=>{ie(1)}),q.setAttribute("aria-label","next"),q.appendChild(L);const se=document.createElement("div");se.className="serp-nav",se.appendChild(F),se.appendChild(I),se.appendChild(q);const W=wt(()=>l.get()>=0,()=>{const V=document.createTextNode("✋ "),ye=ze(()=>Y.get()),Se=document.createElement("div");return Se.className="serp-held",Se.appendChild(V),Se.appendChild(ye),pt(Se)}),T=wt(()=>m.get()&&s.get(),()=>{const V=ze(()=>P.get()?g.get().hintTouch:g.get().hint),ye=document.createElement("div");return ye.className="serp-hint",ye.appendChild(V),pt(ye)}),X=ze(()=>g.get().title),j=document.createElement("div");j.className="serp-loading-word",j.appendChild(X);const H=document.createElement("i");Be(()=>_n(H,`width:${a.get()}%`));const te=document.createElement("div");te.className="serp-bar",te.appendChild(H);const me=ze(()=>g.get().loading),be=document.createTextNode(" · "),xe=ze(()=>a.get()),Ge=document.createTextNode("%"),Fe=document.createElement("div");Fe.className="serp-loading-label",Fe.appendChild(me),Fe.appendChild(be),Fe.appendChild(xe),Fe.appendChild(Ge);const Ie=document.createElement("div");Be(()=>rt(Ie,"serp-loading"+(s.get()?" gone":""))),Ie.appendChild(j),Ie.appendChild(te),Ie.appendChild(Fe);const Ce=document.createElement("div");return Be(()=>rt(Ce,"serp"+(s.get()?" is-ready":"")+(l.get()>=0?" is-holding":""))),Ce.appendChild(Me),Ce.appendChild(ae),Ce.appendChild(o),Ce.appendChild(d),Ce.appendChild(M),Ce.appendChild(se),Ce.appendChild(W),Ce.appendChild(T),Ce.appendChild(Ie),En(()=>{Ga("Serpentine",{nest:ee,sim:ee.sim,rig:()=>ce,scene:()=>fe}),Xn(V=>he(V))}),Ce.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{const V=Ze(i.get());return ot({type:"read",component:"Serpentine",field:"hero",value:V}),V},snakes:()=>{const V=Ze(w.get());return ot({type:"read",component:"Serpentine",field:"snakes",value:V}),V},held:()=>{const V=Ze(l.get());return ot({type:"read",component:"Serpentine",field:"held",value:V}),V},cinematic:()=>{const V=Ze(t.get());return ot({type:"read",component:"Serpentine",field:"cinematic",value:V}),V}},snapshot:()=>{const V={hero:Ze(i.get()),snakes:Ze(w.get()),held:Ze(l.get()),cinematic:Ze(t.get())};return ot({type:"snapshot",component:"Serpentine",value:V}),V},read(V){if(Object.prototype.hasOwnProperty.call(this.readable,V))return this.readable[V]();xn("Serpentine",V,"read")},actionable:{focus:(...V)=>(ot({type:"act",component:"Serpentine",action:"focus",args:V}),wn(()=>_e(...V)))},act(V,...ye){if(Object.prototype.hasOwnProperty.call(this.actionable,V))return this.actionable[V](...ye);throw ot({type:"unknown_action",component:"Serpentine",action:V}),new Error("[Clarity AI] Unknown action '"+V+"' on Serpentine. Declared: focus")},params:{focus:["id"]},docs:{focus:"── what an agent (or a person) can do ──────────────────────────────────────"},batch(V){return V(this)},forbidden:[]},Ce},"Serpentine")}/[?&]gpu\b/.test(location.search)&&aa(oa),(document.modelContext||navigator.modelContext)&&import("./webmcp-GNGTQ7MK.js").then(e=>e.autoWebMCP()),Sn(qa,document.getElementById("app"));
