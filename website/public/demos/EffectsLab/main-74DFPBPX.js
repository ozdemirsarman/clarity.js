import{_aiAuditRecord as ze,_aiCall as At,_aiCopy as qe,_aiThrowForbidden as mn,_child as vn,_class as gn,_component as Pe,_list as bn,_nodes as Mt,_onMount as xn,_prop as Nt,_toNode as yn,_when as wn,aiDiscover as _n,batch as En,computed as De,effect as Ue,getAIAuditLog as Sn,getOwner as nt,isReactive as at,mount as Tn,onAIAction as kn,onDispose as Re,onMount as An,signal as he,untrack as rt}from"./chunk-ECKCQZ6R.js";var Pt={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,a){const r=Math.sin(a/2);return e[0]=n[0]*r,e[1]=n[1]*r,e[2]=n[2]*r,e[3]=Math.cos(a/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,a){const r=n[0],t=n[1],o=n[2],s=n[3],i=a[0],l=a[1],f=a[2],c=a[3];return e[0]=r*c+s*i+t*f-o*l,e[1]=t*c+s*l+o*i-r*f,e[2]=o*c+s*f+r*l-t*i,e[3]=s*c-r*i-t*l-o*f,e},slerp(e,n,a,r){let t=a[0],o=a[1],s=a[2],i=a[3],l=n[0]*t+n[1]*o+n[2]*s+n[3]*i;l<0&&(l=-l,t=-t,o=-o,s=-s,i=-i);let f=1-r,c=r;if(l<.9995){const b=Math.acos(l),E=Math.sin(b);f=Math.sin((1-r)*b)/E,c=Math.sin(r*b)/E}const g=n[0]*f+t*c,m=n[1]*f+o*c,u=n[2]*f+s*c,d=n[3]*f+i*c,v=Math.hypot(g,m,u,d)||1;return e[0]=g/v,e[1]=m/v,e[2]=u/v,e[3]=d/v,e},look(e,n,a=[0,1,0]){let r=n[0],t=n[1],o=n[2],s=Math.hypot(r,t,o);if(s<1e-9)return e;r/=s,t/=s,o/=s;let i=a[1]*o-a[2]*t,l=a[2]*r-a[0]*o,f=a[0]*t-a[1]*r;s=Math.hypot(i,l,f),s<1e-6&&(i=1,l=0,f=0,s=1),i/=s,l/=s,f/=s;const c=t*f-o*l,g=o*i-r*f,m=r*l-t*i,u=i+g+o;if(u>0){const d=Math.sqrt(u+1)*2;e[3]=d/4,e[0]=(m-t)/d,e[1]=(r-f)/d,e[2]=(l-c)/d}else if(i>g&&i>o){const d=Math.sqrt(1+i-g-o)*2;e[3]=(m-t)/d,e[0]=d/4,e[1]=(c+l)/d,e[2]=(r+f)/d}else if(g>o){const d=Math.sqrt(1+g-i-o)*2;e[3]=(r-f)/d,e[0]=(c+l)/d,e[1]=d/4,e[2]=(t+m)/d}else{const d=Math.sqrt(1+o-i-g)*2;e[3]=(l-c)/d,e[0]=(r+f)/d,e[1]=(t+m)/d,e[2]=d/4}return e},fromEulerYXZ(e,n,a,r){const t=Math.cos(n/2),o=Math.cos(a/2),s=Math.cos(r/2),i=Math.sin(n/2),l=Math.sin(a/2),f=Math.sin(r/2);return e[0]=i*o*s+t*l*f,e[1]=t*l*s-i*o*f,e[2]=t*o*f-i*l*s,e[3]=t*o*s+i*l*f,e}},ae={create(){const e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,a){const r=n[0],t=n[1],o=n[2],s=n[3],i=n[4],l=n[5],f=n[6],c=n[7],g=n[8],m=n[9],u=n[10],d=n[11],v=n[12],b=n[13],E=n[14],A=n[15];for(let P=0;P<4;P++){const V=a[P*4],G=a[P*4+1],O=a[P*4+2],k=a[P*4+3];e[P*4]=r*V+i*G+g*O+v*k,e[P*4+1]=t*V+l*G+m*O+b*k,e[P*4+2]=o*V+f*G+u*O+E*k,e[P*4+3]=s*V+c*G+d*O+A*k}return e},invert(e,n){const a=n[0],r=n[1],t=n[2],o=n[3],s=n[4],i=n[5],l=n[6],f=n[7],c=n[8],g=n[9],m=n[10],u=n[11],d=n[12],v=n[13],b=n[14],E=n[15],A=a*i-r*s,P=a*l-t*s,V=a*f-o*s,G=r*l-t*i,O=r*f-o*i,k=t*f-o*l,D=c*v-g*d,j=c*b-m*d,_=c*E-u*d,B=g*b-m*v,q=g*E-u*v,Y=m*E-u*b;let I=A*Y-P*q+V*B+G*_-O*j+k*D;return I?(I=1/I,e[0]=(i*Y-l*q+f*B)*I,e[1]=(t*q-r*Y-o*B)*I,e[2]=(v*k-b*O+E*G)*I,e[3]=(m*O-g*k-u*G)*I,e[4]=(l*_-s*Y-f*j)*I,e[5]=(a*Y-t*_+o*j)*I,e[6]=(b*V-d*k-E*P)*I,e[7]=(c*k-m*V+u*P)*I,e[8]=(s*q-i*_+f*D)*I,e[9]=(r*_-a*q-o*D)*I,e[10]=(d*O-v*V+E*A)*I,e[11]=(g*V-c*O-u*A)*I,e[12]=(i*j-s*B-l*D)*I,e[13]=(a*B-r*j+t*D)*I,e[14]=(v*P-d*G-b*A)*I,e[15]=(c*G-g*P+m*A)*I,e):ae.identity(e)},perspective(e,n,a,r,t){const o=1/Math.tan(n/2),s=1/(r-t);return e.fill(0),e[0]=o/a,e[5]=o,e[10]=(t+r)*s,e[11]=-1,e[14]=2*t*r*s,e},ortho(e,n,a,r,t,o,s){const i=1/(n-a),l=1/(r-t),f=1/(o-s);return e.fill(0),e[0]=-2*i,e[5]=-2*l,e[10]=2*f,e[12]=(n+a)*i,e[13]=(t+r)*l,e[14]=(s+o)*f,e[15]=1,e},compose(e,n,a,r){const t=a[0],o=a[1],s=a[2],i=a[3],l=t+t,f=o+o,c=s+s,g=t*l,m=t*f,u=t*c,d=o*f,v=o*c,b=s*c,E=i*l,A=i*f,P=i*c;return e[0]=(1-(d+b))*r[0],e[1]=(m+P)*r[0],e[2]=(u-A)*r[0],e[3]=0,e[4]=(m-P)*r[1],e[5]=(1-(g+b))*r[1],e[6]=(v+E)*r[1],e[7]=0,e[8]=(u+A)*r[2],e[9]=(v-E)*r[2],e[10]=(1-(g+d))*r[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,a,r=[0,1,0]){let t=n[0]-a[0],o=n[1]-a[1],s=n[2]-a[2],i=Math.hypot(t,o,s)||1;t/=i,o/=i,s/=i;let l=r[1]*s-r[2]*o,f=r[2]*t-r[0]*s,c=r[0]*o-r[1]*t;i=Math.hypot(l,f,c),i<1e-6&&(l=1,f=0,c=0,i=1),l/=i,f/=i,c/=i;const g=o*c-s*f,m=s*l-t*c,u=t*f-o*l;return e[0]=l,e[1]=f,e[2]=c,e[3]=0,e[4]=g,e[5]=m,e[6]=u,e[7]=0,e[8]=t,e[9]=o,e[10]=s,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,a){const r=a[0],t=a[1],o=a[2],s=n[3]*r+n[7]*t+n[11]*o+n[15]||1;return e[0]=(n[0]*r+n[4]*t+n[8]*o+n[12])/s,e[1]=(n[1]*r+n[5]*t+n[9]*o+n[13])/s,e[2]=(n[2]*r+n[6]*t+n[10]*o+n[14])/s,e}},Rt=`#version 300 es
`,Ct=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,ot=0,Oe=class{constructor({attributes:e={},index:n=null,count:a,instances:r,mode:t="triangles"}={}){this.id=++ot,this.mode=t,this.attributes={};for(const[s,i]of Object.entries(e))this.attributes[s]={size:3,instanced:!1,dynamic:!1,version:1,...i,data:Array.isArray(i.data)?new Float32Array(i.data):i.data};this.index=n?{data:n,version:1}:null;const o=Object.values(this.attributes).find(s=>!s.instanced&&s.data);this.count=a??(n?n.length:o?o.data.length/o.size:0),this.instances=r,this._gpu=null,this._bounds=null,this._boundsOf=0,this._given=null}get bounds(){return this._given||this._measure()}_measure(){const e=this.attributes.position;if(!e||!e.data||e.instanced||e.size<3)return null;if(this._bounds&&this._boundsOf===e.version)return this._bounds;const n=e.data,a=e.size;let r=1/0,t=1/0,o=1/0,s=-1/0,i=-1/0,l=-1/0;for(let u=0;u+2<n.length;u+=a){const d=n[u],v=n[u+1],b=n[u+2];d<r&&(r=d),d>s&&(s=d),v<t&&(t=v),v>i&&(i=v),b<o&&(o=b),b>l&&(l=b)}if(r>s)return null;const f=(r+s)/2,c=(t+i)/2,g=(o+l)/2;let m=0;for(let u=0;u+2<n.length;u+=a){const d=(n[u]-f)**2+(n[u+1]-c)**2+(n[u+2]-g)**2;d>m&&(m=d)}return this._boundsOf=e.version,this._bounds={min:[r,t,o],max:[s,i,l],center:[f,c,g],radius:Math.sqrt(m)}}set bounds(e){if(!e){this._given=null;return}const n=e.center||(e.min&&e.max?[(e.min[0]+e.max[0])/2,(e.min[1]+e.max[1])/2,(e.min[2]+e.max[2])/2]:[0,0,0]),a=e.radius??(e.min&&e.max?Math.hypot(e.max[0]-e.min[0],e.max[1]-e.min[1],e.max[2]-e.min[2])/2:0);this._given={min:e.min||n.map(r=>r-a),max:e.max||n.map(r=>r+a),center:n,radius:a,given:!0}}touch(e){return this.attributes[e].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function Te({vertex:e,fragment:n,uniforms:a={},defines:r={},blend:t=null,depthTest:o=!0,depthWrite:s=!0,cull:i="back",polygonOffset:l=null,colorWrite:f=!0,feedback:c=null}){const g={id:++ot,vertex:e,fragment:n,uniforms:a,defines:r,blend:t,depthTest:o,depthWrite:s,cull:i,polygonOffset:l,colorWrite:f,feedback:c,_key:null};return Mn?.(g),g}var Mn=null,Nn=class{constructor({width:e,height:n=e,depth:a=0,data:r,format:t=a?"r8":"rgba8",filter:o="linear",wrap:s=a?"repeat":"clamp",mipmap:i=!1,srgb:l=!1,anisotropy:f=1}){this.width=e,this.height=n,this.depth=a,this.data=r,this.format=t,this.filter=o,this.wrap=s,this.mipmap=i,this.srgb=l,this.anisotropy=f,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Ce=class{constructor(e=null,n=null){this.geometry=e,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.cull=void 0,this.bounds=null,this.skin=null,this.world=ae.create(),this._local=ae.create(),this._q=Pt.create()}add(...e){for(const n of e)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(e){const n=this.children.indexOf(e);return n>=0&&(this.children.splice(n,1),e.parent=null),this}updateWorld(e){ae.compose(this._local,this.position,this.quaternion||Pt.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),e?ae.multiply(this.world,e,this._local):this.world.set(this._local);for(const n of this.children)n.updateWorld(this.world)}},Lt=class{constructor(){this.projection=ae.create(),this.world=ae.create(),this.view=ae.create(),this.viewProjection=ae.create(),this.inverseProjection=ae.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(e=this.fov,n=this.aspect,a=this.near,r=this.far){return this.fov=e,this.aspect=n,this.near=a,this.far=r,this.isOrtho=!1,ae.perspective(this.projection,e*Math.PI/180,n,a,r),this._sync()}ortho(e,n,a,r,t,o){return this.isOrtho=!0,this.near=t,this.far=o,ae.ortho(this.projection,e,n,a,r,t,o),this._sync()}place(e,n,a){return this.position[0]=e[0],this.position[1]=e[1],this.position[2]=e[2],ae.lookAt(this.world,e,n,a),this._sync()}shift(e,n,a){return this.position[0]+=e,this.position[1]+=n,this.position[2]+=a,this.world[12]+=e,this.world[13]+=n,this.world[14]+=a,this._sync()}_sync(){return ae.invert(this.view,this.world),ae.multiply(this.viewProjection,this.projection,this.view),ae.invert(this.inverseProjection,this.projection),this._planes=null,this}sees(e){if(e.cull===!1)return!0;const n=e.geometry,a=e.bounds||n&&n.bounds;if(!a||e.cull!==!0&&!e.bounds&&!a.given&&!(e.material&&e.material.still&&!e.skin&&!n.instances))return!0;let r=this._planes;if(!r){r=this._planes=new Float32Array(24);const c=this.viewProjection;for(let g=0;g<6;g++){const m=g>>1,u=g&1?-1:1,d=c[3]+u*c[m],v=c[7]+u*c[4+m],b=c[11]+u*c[8+m],E=c[15]+u*c[12+m],A=Math.hypot(d,v,b)||1;r[g*4]=d/A,r[g*4+1]=v/A,r[g*4+2]=b/A,r[g*4+3]=E/A}}const t=e.world,o=a.center,s=t[0]*o[0]+t[4]*o[1]+t[8]*o[2]+t[12],i=t[1]*o[0]+t[5]*o[1]+t[9]*o[2]+t[13],l=t[2]*o[0]+t[6]*o[1]+t[10]*o[2]+t[14],f=a.radius*Math.sqrt(Math.max(t[0]*t[0]+t[1]*t[1]+t[2]*t[2],t[4]*t[4]+t[5]*t[5]+t[6]*t[6],t[8]*t[8]+t[9]*t[9]+t[10]*t[10]));for(let c=0;c<24;c+=4)if(r[c]*s+r[c+1]*i+r[c+2]*l+r[c+3]<-f)return!1;return!0}project(e,n=[0,0,0]){return ae.transformPoint(n,this.viewProjection,e)}ray(e,n,a=[0,0,0],r=[0,0,0]){const t=ae.invert(Ft,this.viewProjection),o=ae.transformPoint(zt,t,[e,n,-1]),s=ae.transformPoint(Dt,t,[e,n,1]),i=s[0]-o[0],l=s[1]-o[1],f=s[2]-o[2],c=Math.hypot(i,l,f)||1;return a[0]=o[0],a[1]=o[1],a[2]=o[2],r[0]=i/c,r[1]=l/c,r[2]=f/c,{origin:a,direction:r}}toGround(e,n,a=0,r=[0,0,0]){const t=ae.invert(Ft,this.viewProjection),o=ae.transformPoint(zt,t,[e,n,-1]),s=ae.transformPoint(Dt,t,[e,n,1]),i=s[1]-o[1];if(Math.abs(i)<1e-9)return null;const l=(a-o[1])/i;return l<0?null:(r[0]=o[0]+(s[0]-o[0])*l,r[1]=a,r[2]=o[2]+(s[2]-o[2])*l,r)}},Ft=ae.create(),zt=[0,0,0],Dt=[0,0,0],it=null,Pn=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function Rn(e,{alpha:n=!1,antialias:a=!1,preserveDrawingBuffer:r=!1}={}){const t=e.getContext("webgl2",{alpha:n,antialias:a,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:r,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");const o=Pn(t),s=h=>{throw new Error(`[clarity-gl] '${h}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},i=new Map,l={calls:0,triangles:0,programs:0,frames:0,restored:0,culled:0};let f=null,c=null,g=e.width,m=e.height,u=null,d=!1,v=!1,b=0;const E=new Set,A=new Set,P=()=>{v=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};P(),e.addEventListener("webglcontextlost",h=>{h.preventDefault(),d=!0}),e.addEventListener("webglcontextrestored",()=>{P(),b++,i.clear(),l.programs=0,l.restored++,u=null,f=null;for(const h in ee)ee[h]=void 0;for(const h of E)h._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,g,m),d=!1;for(const h of A)try{h()}catch(w){console.error("[clarity-gl] onRestore:",w)}});function V(h,w,L,F){const p=t.createShader(h);if(t.shaderSource(p,w),t.compileShader(p),!t.getShaderParameter(p,t.COMPILE_STATUS)){const y=t.getShaderInfoLog(p)||"",S=+(y.match(/ERROR: \d+:(\d+)/)||[])[1],N=w.split(`
`),T=S?N.slice(Math.max(0,S-3),S+2).map((C,Q)=>`${Math.max(1,S-2)+Q}: ${C}`).join(`
`):"";throw t.deleteShader(p),Object.assign(new Error(`[clarity-gl] ${L} shader did not compile
${y}
${T}`),{shader:{backend:"webgl2",stage:L,log:y,line:S,source:w,material:F}})}return p}function G(h){h._key||(h._key=Object.entries(h.defines).map(([N,T])=>`#define ${N} ${T}
`).join("")+"\0"+h.vertex+"\0"+h.fragment+(h.feedback?"\0"+Object.keys(h.feedback).join():""));let w=i.get(h._key);if(w)return w;const L=Object.entries(h.defines).map(([N,T])=>`#define ${N} ${T}
`).join(""),F=V(t.VERTEX_SHADER,Rt+L+Ct+h.vertex,"vertex",h),p=V(t.FRAGMENT_SHADER,Rt+L+Ct+h.fragment,"fragment",h),y=t.createProgram();if(t.attachShader(y,F),t.attachShader(y,p),h.feedback&&t.transformFeedbackVaryings(y,Object.keys(h.feedback),t.SEPARATE_ATTRIBS),t.linkProgram(y),t.deleteShader(F),t.deleteShader(p),!t.getProgramParameter(y,t.LINK_STATUS)){const N=t.getProgramInfoLog(y)||"";throw Object.assign(new Error(`[clarity-gl] program did not link
`+N),{shader:{backend:"webgl2",stage:"link",log:N,material:h}})}w={id:++ot,handle:y,uniforms:[],attributes:[],builtin:{}};let S=0;for(let N=0,T=t.getProgramParameter(y,t.ACTIVE_UNIFORMS);N<T;N++){const C=t.getActiveUniform(y,N),Q=C.name.replace(/\[0\]$/,""),$=t.getUniformLocation(y,C.name),W=C.type;let z,ie=null;if(W===t.SAMPLER_2D||W===t.SAMPLER_2D_SHADOW||W===t.SAMPLER_3D||W===t.SAMPLER_CUBE)ie={unit:S++,target:W===t.SAMPLER_3D?t.TEXTURE_3D:W===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(W===t.FLOAT)z=C.size>1?se=>t.uniform1fv($,se):se=>t.uniform1f($,se);else if(W===t.FLOAT_VEC2)z=se=>t.uniform2fv($,se);else if(W===t.FLOAT_VEC3)z=se=>t.uniform3fv($,se);else if(W===t.FLOAT_VEC4)z=se=>t.uniform4fv($,se);else if(W===t.FLOAT_MAT4)z=se=>t.uniformMatrix4fv($,!1,se);else if(W===t.FLOAT_MAT3)z=se=>t.uniformMatrix3fv($,!1,se);else if(W===t.INT||W===t.BOOL)z=se=>t.uniform1i($,se);else if(W===t.INT_VEC2)z=se=>t.uniform2iv($,se);else continue;const ce={name:Q,loc:$,set:z,sampler:ie};Q==="modelMatrix"||Q==="viewMatrix"||Q==="projectionMatrix"||Q==="cameraPosition"||Q==="tBones"?w.builtin[Q]=ce:w.uniforms.push(ce)}for(let N=0,T=t.getProgramParameter(y,t.ACTIVE_ATTRIBUTES);N<T;N++){const C=t.getActiveAttrib(y,N);C.name.startsWith("gl_")||w.attributes.push({name:C.name,loc:t.getAttribLocation(y,C.name),columns:C.type===t.FLOAT_MAT4?4:1})}return i.set(h._key,w),l.programs++,w}function O(h){if(h._gpu&&h._gpu.gl===t&&h._gpu.gen===b)return h._gpu;const w=new Map,L=new Map,F=new Map;let p=null,y=0,S=0;return h._gpu={vaos:L,gl:t,gen:b,lookups:F,buffer(N){const T=h.attributes[N];if(T.shared)return O(T.shared[0]).buffer(T.shared[1]);let C=w.get(N);return C||(C={handle:t.createBuffer(),version:0},w.set(N,C)),C.version!==T.version&&(t.bindBuffer(t.ARRAY_BUFFER,C.handle),C.version===0||C.bytes!==T.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,T.data,T.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),C.bytes=T.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,T.data),C.version=T.version),C.handle},index(){return h.index?(p||(p=t.createBuffer()),y!==h.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,p),t.bufferData(t.ELEMENT_ARRAY_BUFFER,h.index.data,t.STATIC_DRAW),y=h.index.version,S=h.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),S):0},get indexBuf(){return p},free(){for(const N of w.values())t.deleteBuffer(N.handle);for(const N of L.values())t.deleteVertexArray(N);p&&t.deleteBuffer(p);for(const N of F.values())N.dispose()}}}function k(h,w){const L=O(h);let F=L.vaos.get(w.id);const p=!F;p&&(F=t.createVertexArray(),L.vaos.set(w.id,F)),t.bindVertexArray(F);for(const S of w.attributes){const N=h.attributes[S.name];if(!N){if(S.columns===4)for(let $=0;$<4;$++)t.vertexAttrib4f(S.loc+$,$===0?1:0,$===1?1:0,$===2?1:0,$===3?1:0);else{const $=S.name==="color"||S.name==="instanceColor"?1:0;t.vertexAttrib4f(S.loc,$,$,$,S.name==="skinWeight"?0:1)}continue}const T=L.buffer(S.name);if(!p)continue;t.bindBuffer(t.ARRAY_BUFFER,T);const C=N.size/S.columns,Q=S.columns>1?N.size*4:0;for(let $=0;$<S.columns;$++)t.enableVertexAttribArray(S.loc+$),t.vertexAttribPointer(S.loc+$,C,t.FLOAT,!1,Q,$*C*4),t.vertexAttribDivisor(S.loc+$,N.instanced?1:0)}const y=L.index();return p&&h.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L.indexBuf),y}const D=(h,w,L,F,p=1)=>{const y=w==="nearest"?t.NEAREST:t.LINEAR,S=L==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;if(p>1&&F&&w!=="nearest"){const N=t.getExtension("EXT_texture_filter_anisotropic");N&&t.texParameterf(h,N.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(p,t.getParameter(N.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1))}t.texParameteri(h,t.TEXTURE_MIN_FILTER,F?t.LINEAR_MIPMAP_LINEAR:y),t.texParameteri(h,t.TEXTURE_MAG_FILTER,y),t.texParameteri(h,t.TEXTURE_WRAP_S,S),t.texParameteri(h,t.TEXTURE_WRAP_T,S),h===t.TEXTURE_3D&&t.texParameteri(h,t.TEXTURE_WRAP_R,S)};function j({width:h,height:w,data:L=null,format:F="rgba8",filter:p="linear",wrap:y="clamp",compare:S=!1,mipmap:N=!1,srgb:T=!1,anisotropy:C=1}){const Q=it&&it.formats[F],[$,W,z]=Q?[]:o[F]||s(F);let ie=L;const ce={tex:null,target:t.TEXTURE_2D,width:h,height:w,update(se){if(ie=se,Q){t.deleteTexture(ce.tex),ce._make();return}t.bindTexture(t.TEXTURE_2D,ce.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,h,w,W,z,se),N&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(ce.tex),E.delete(ce)},_make(){if(ce.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,ce.tex),Q){it.upload(t,Q,{width:h,height:w,format:F,srgb:T,levels:Array.isArray(ie)?ie:[ie]}),D(t.TEXTURE_2D,p,y,Array.isArray(ie)&&ie.length>1,C);return}t.texImage2D(t.TEXTURE_2D,0,$,h,w,0,W,z,ie),N&&t.generateMipmap(t.TEXTURE_2D),D(t.TEXTURE_2D,F==="depth"&&!S?"nearest":p,y,N,C),S&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return ce._make(),E.add(ce),ce}function _({size:h,width:w=h,height:L=h,depth:F=h,data:p,filter:y="linear",wrap:S="repeat",format:N="r8"}){const[T,C,Q]=o[N];let $=p;const W={tex:null,target:t.TEXTURE_3D,width:w,height:L,depth:F,update(z){$=z,t.bindTexture(t.TEXTURE_3D,W.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,w,L,F,C,Q,z)},dispose(){t.deleteTexture(W.tex),E.delete(W)},_make(){W.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,W.tex),t.texImage3D(t.TEXTURE_3D,0,T,w,L,F,0,C,Q,$),D(t.TEXTURE_3D,y,S)}};return W._make(),E.add(W),W}function B(h){let w=h._gpu;return!w||w.gl!==t?(w=h._gpu=h.depth?_({width:h.width,height:h.height,depth:h.depth,data:h.data,filter:h.filter,wrap:h.wrap,format:h.format}):j(h),w.version=h.version,w.gl=t):w.version!==h.version&&(w.update(h.data),w.version=h.version),w}function q(h,w,{format:L="rgba16f",depth:F=!1,samples:p=0,filter:y="linear",wrap:S="clamp"}={}){h=Math.max(1,h|0),w=Math.max(1,w|0),L==="rgba16f"&&!v&&(L="rgba8");const N=F==="shadow";let T=[];const C={width:h,height:w,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){T.forEach(Q=>Q()),T=[],C.texture?.dispose(),C.depthTexture?.dispose(),E.delete(C)},_make(){const Q=t.createFramebuffer();if(T=[()=>t.deleteFramebuffer(Q)],C.fbo=C.draw=Q,C.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,Q),N?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,C.texture.tex,0),C.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,C.depthTexture.tex,0);else if(F){const $=t.createRenderbuffer();T.push(()=>t.deleteRenderbuffer($)),t.bindRenderbuffer(t.RENDERBUFFER,$),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,h,w),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,$)}if(p>0&&!N){const $=t.createFramebuffer(),W=t.createRenderbuffer(),z=Math.min(p,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,$),t.bindRenderbuffer(t.RENDERBUFFER,W),t.renderbufferStorageMultisample(t.RENDERBUFFER,z,o[L][0],h,w),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,W);let ie=null;F&&(ie=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,ie),t.renderbufferStorageMultisample(t.RENDERBUFFER,z,t.DEPTH_COMPONENT24,h,w),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,ie)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(C.draw=$,C.resolveBits=t.COLOR_BUFFER_BIT|(F==="texture"?t.DEPTH_BUFFER_BIT:0),T.push(()=>{t.deleteFramebuffer($),t.deleteRenderbuffer(W),ie&&t.deleteRenderbuffer(ie)})):(t.deleteFramebuffer($),t.deleteRenderbuffer(W),ie&&t.deleteRenderbuffer(ie))}t.bindFramebuffer(t.FRAMEBUFFER,f?f.draw:null)}};return N||(C.texture=j({width:h,height:w,format:L,filter:y,wrap:S})),(F==="texture"||N)&&(C.depthTexture=j({width:h,height:w,format:"depth",compare:N,filter:N?"linear":"nearest"})),C._make(),E.add(C),C}function Y(h){!h||h.draw===h.fbo||!h.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,h.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,h.fbo),t.blitFramebuffer(0,0,h.width,h.height,0,0,h.width,h.height,h.resolveBits,t.NEAREST),h.dirty=!1)}function I(h=null){h!==f&&Y(f),f=h,t.bindFramebuffer(t.FRAMEBUFFER,h?h.draw:c?c.fbo:null),!h&&c?ue(c.x,c.y,c.width,c.height):(t.viewport(0,0,h?h.width:g,h?h.height:m),t.disable(t.SCISSOR_TEST)),h&&(h.dirty=!0)}const ue=(h,w,L,F)=>{t.viewport(h,w,L,F),t.enable(t.SCISSOR_TEST),t.scissor(h,w,L,F)};function K(h,w,L,F){if(h===void 0){!f&&c?ue(c.x,c.y,c.width,c.height):(t.viewport(0,0,f?f.width:g,f?f.height:m),t.disable(t.SCISSOR_TEST));return}ue(h,w,L,F)}function de(h=0,w=0,L=0,F=1,p=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(h,w,L,F),t.clear(t.COLOR_BUFFER_BIT|(p?t.DEPTH_BUFFER_BIT:0)),ee.depthWrite=!0,ee.colorWrite=!0}const ee={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function Z(h){ee.blend!==h.blend&&(ee.blend=h.blend,h.blend?(t.enable(t.BLEND),h.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),ee.depthTest!==h.depthTest&&(ee.depthTest=h.depthTest,h.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL)),ee.depthWrite!==h.depthWrite&&(ee.depthWrite=h.depthWrite,t.depthMask(h.depthWrite)),ee.colorWrite!==h.colorWrite&&(ee.colorWrite=h.colorWrite,t.colorMask(h.colorWrite,h.colorWrite,h.colorWrite,h.colorWrite)),ee.cull!==h.cull&&(ee.cull=h.cull,h.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(h.cull==="front"?t.FRONT:t.BACK)));const w=h.polygonOffset;ee.offset!==w&&(ee.offset=w,w?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(w[0],w[1])):t.disable(t.POLYGON_OFFSET_FILL))}function ne(h,w){for(const L of h.uniforms){const F=w[L.name];if(!F)continue;const p=typeof F=="function"?F():F.peek?F.peek():F.value;L.sampler?(t.activeTexture(t.TEXTURE0+L.sampler.unit),t.bindTexture(L.sampler.target,p?p.tex||B(p).tex:null),t.uniform1i(L.loc,L.sampler.unit)):p!=null&&L.set(p)}}function re(h,w){const L=k(h,w),F=h.count,p=h.mode==="lines"?t.LINES:h.mode==="points"?t.POINTS:t.TRIANGLES;if(h.instances!==void 0){if(h.instances<=0)return;h.index?t.drawElementsInstanced(p,F,L,0,h.instances):t.drawArraysInstanced(p,0,F,h.instances),p===t.TRIANGLES&&(l.triangles+=F/3*h.instances)}else h.index?t.drawElements(p,F,L,0):t.drawArrays(p,0,F),p===t.TRIANGLES&&(l.triangles+=F/3);l.calls++}let x=null,M=0;function R(h,w){w&&w._stamp!==M&&(w._stamp=M,w.update()),x??(x=new Nn({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+h.sampler.unit),t.bindTexture(t.TEXTURE_2D,B(w?w.texture:x).tex),t.uniform1i(h.loc,h.sampler.unit)}const U=[];function H(h){if(h.visible){h.geometry&&h.material&&U.push(h);for(const w of h.children)H(w)}}function X(h,w,{override:L=null,layers:F=1}={}){if(!d){h.updateWorld(null),M++,U.length=0,H(h),U.sort((p,y)=>!!p.material.blend-!!y.material.blend||p.order-y.order);for(const p of U){if(!(p.layers&F))continue;if(w.sees&&!w.sees(p)){l.culled++;continue}const y=L||p.material,S=G(y);u!==S&&(t.useProgram(S.handle),u=S),Z(y);const N=S.builtin;N.modelMatrix&&N.modelMatrix.set(p.world),N.viewMatrix&&N.viewMatrix.set(w.view),N.projectionMatrix&&N.projectionMatrix.set(w.projection),N.cameraPosition&&N.cameraPosition.set(w.position),N.tBones&&R(N.tBones,p.skin),ne(S,y.uniforms),re(p.geometry,S)}t.bindVertexArray(null)}}function J(h,w){if(d)return;const L=G(w);u!==L&&(t.useProgram(L.handle),u=L),Z(w),L.builtin.tBones&&R(L.builtin.tBones,null),ne(L,w.uniforms),re(h,L),t.bindVertexArray(null)}return{backend:"webgl2",gl:t,canvas:e,stats:l,texture:j,texture3D:_,target:q,setTarget:I,viewport:K,clear:de,render:X,draw:J,program:G,get floatTargets(){return v},flush(){},_k:{use(h){const w=G(h);return u!==w&&(t.useProgram(w.handle),u=w),ne(w,h.uniforms),w},bind:k,gpu:O},get lost(){return d},onRestore(h){return A.add(h),()=>A.delete(h)},setSize(h,w){g=e.width=Math.max(1,Math.round(h)),m=e.height=Math.max(1,Math.round(w)),f||t.viewport(0,0,g,m)},get width(){return c?c.width:g},get height(){return c?c.height:m},screen(h=null){c=h,f||I(null)},dispose(){for(const h of i.values())t.deleteProgram(h.handle);i.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function Cn(e,n,a,r){if(e.lost)return;if(e._feedback){e._feedback(n,a,r);return}const t=e.gl,o=e._k;if(r.lookup)for(const c of Object.values(r.lookup)){const g=o.gpu(n),m=n.attributes[c],u=g.buffer(c),d=m.data.length/m.size,v=Math.min(d,1024),b=Math.floor(d/v);let E=g.lookups.get(c);E||g.lookups.set(c,E=e.texture({width:v,height:b,format:["","r32f","rg32f","rgb32f","rgba32f"][m.size],filter:"nearest"})),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,u),t.bindTexture(t.TEXTURE_2D,E.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,v,b,[0,t.RED,t.RG,t.RGB,t.RGBA][m.size],t.FLOAT,0),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,null),r.uniforms["t_"+c].value=E}const s=o.use(r),i=o.gpu(a),l=Object.values(r.feedback).map(c=>i.buffer(c));o.bind(n,s),t.bindBuffer(t.ARRAY_BUFFER,null);const f=e.stats.restored;(!o.tf||o.tfMade!==f)&&(o.tf=t.createTransformFeedback(),o.tfMade=f),t.bindTransformFeedback(t.TRANSFORM_FEEDBACK,o.tf);for(let c=0;c<l.length;c++)t.bindBufferBase(t.TRANSFORM_FEEDBACK_BUFFER,c,l[c]);t.enable(t.RASTERIZER_DISCARD),t.beginTransformFeedback(t.POINTS),t.drawArrays(t.POINTS,0,n.count),t.endTransformFeedback(),t.disable(t.RASTERIZER_DISCARD);for(let c=0;c<l.length;c++)t.bindBufferBase(t.TRANSFORM_FEEDBACK_BUFFER,c,null);t.bindTransformFeedback(t.TRANSFORM_FEEDBACK,null),t.bindVertexArray(null),e.stats.calls++}function Ln(e,n,a){const r=e/2,t=n/2,o=a/2,s=[],i=(l,f,c,g)=>s.push(...l,...f,...c,...l,...c,...g);return i([-r,-t,o],[r,-t,o],[r,t,o],[-r,t,o]),i([r,-t,-o],[-r,-t,-o],[-r,t,-o],[r,t,-o]),i([r,-t,o],[r,-t,-o],[r,t,-o],[r,t,o]),i([-r,-t,-o],[-r,-t,o],[-r,t,o],[-r,t,-o]),i([-r,t,o],[r,t,o],[r,t,-o],[-r,t,-o]),i([-r,-t,-o],[r,-t,-o],[r,-t,o],[-r,-t,o]),s}function Ut(e,n,a=10,{top:r=e,open:t=!1}={}){const o=n/2,s=[];for(let i=0;i<a;i++){const l=i/a*Math.PI*2,f=(i+1)/a*Math.PI*2,c=Math.sin(l),g=Math.cos(l),m=Math.sin(f),u=Math.cos(f),d=c*e,v=g*e,b=m*e,E=u*e,A=c*r,P=g*r,V=m*r,G=u*r;e>0&&s.push(d,-o,v,b,-o,E,V,o,G),r>0&&s.push(d,-o,v,V,o,G,A,o,P),!t&&(r>0&&s.push(0,o,0,A,o,P,V,o,G),e>0&&s.push(0,-o,0,b,-o,E,d,-o,v))}return s}var Fn=(e,n,a=10)=>Ut(e,n,a,{top:0});function Ot(e=1,n=2){const a=(1+Math.sqrt(5))/2,r=[],t=n+1,o=[[-1,a,0],[1,a,0],[-1,-a,0],[1,-a,0],[0,-1,a],[0,1,a],[0,-1,-a],[0,1,-a],[a,0,-1],[a,0,1],[-a,0,-1],[-a,0,1]],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],i=(f,c,g)=>[f[0]+(c[0]-f[0])*g,f[1]+(c[1]-f[1])*g,f[2]+(c[2]-f[2])*g],l=f=>{const c=e/Math.hypot(f[0],f[1],f[2]);r.push(f[0]*c,f[1]*c,f[2]*c)};for(let f=0;f<s.length;f+=3){const c=o[s[f]],g=o[s[f+1]],m=o[s[f+2]],u=[];for(let d=0;d<=t;d++){const v=i(c,m,d/t),b=i(g,m,d/t),E=t-d,A=[];for(let P=0;P<=E;P++)A.push(E===0?v:i(v,b,P/E));u.push(A)}for(let d=0;d<t;d++)for(let v=0;v<2*(t-d)-1;v++){const b=v>>1;v%2===0?(l(u[d][b+1]),l(u[d+1][b]),l(u[d][b])):(l(u[d][b+1]),l(u[d+1][b+1]),l(u[d+1][b]))}}return r}function zn(e=1){const n=e,a=[];for(const r of[1,-1])for(let t=0;t<4;t++){const o=[[n,0,0],[0,0,-n],[-n,0,0],[0,0,n]][t],s=[[n,0,0],[0,0,-n],[-n,0,0],[0,0,n]][(t+1)%4];r>0?a.push(0,n,0,...o,...s):a.push(0,-n,0,...s,...o)}return a}function Dn(e,n,a=24,r=8){const t=[],o=(s,i)=>{const l=s/a*Math.PI*2,f=i/r*Math.PI*2,c=e+Math.cos(f)*n;return[Math.sin(l)*c,Math.sin(f)*n,Math.cos(l)*c]};for(let s=0;s<a;s++)for(let i=0;i<r;i++){const l=o(s,i),f=o(s+1,i),c=o(s+1,i+1),g=o(s,i+1);t.push(...l,...f,...c,...l,...c,...g)}return t}function Un(e,n){const a=e/2,r=n/2;return[-a,-r,0,a,-r,0,a,r,0,-a,-r,0,a,r,0,-a,r,0]}function On(e,n=e){const a=e/2,r=n/2;return[-a,0,r,a,0,r,a,0,-r,-a,0,r,a,0,-r,-a,0,-r]}function Bn(e,n=0){const a=e.length/3,r=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let i=0;i<e.length;i+=9){const l=e[i+3]-e[i],f=e[i+4]-e[i+1],c=e[i+5]-e[i+2],g=e[i+6]-e[i],m=e[i+7]-e[i+1],u=e[i+8]-e[i+2];t[i/3]=f*u-c*m,t[i/3+1]=c*g-l*u,t[i/3+2]=l*m-f*g}if(n<=0){for(let i=0;i<a;i++){const l=Math.floor(i/3)*3,f=Math.hypot(t[l],t[l+1],t[l+2])||1;r[i*3]=t[l]/f,r[i*3+1]=t[l+1]/f,r[i*3+2]=t[l+2]/f}return r}const o=Math.cos(n*Math.PI/180),s=new Map;for(let i=0;i<a;i++){const l=Math.round(e[i*3]*1e4)+","+Math.round(e[i*3+1]*1e4)+","+Math.round(e[i*3+2]*1e4),f=s.get(l);f?f.push(i):s.set(l,[i])}for(const i of s.values())for(const l of i){const f=Math.floor(l/3)*3,c=Math.hypot(t[f],t[f+1],t[f+2])||1;let g=0,m=0,u=0;for(const v of i){const b=Math.floor(v/3)*3,E=Math.hypot(t[b],t[b+1],t[b+2]);E>0&&(t[f]*t[b]+t[f+1]*t[b+1]+t[f+2]*t[b+2])/(c*E)>=o&&(g+=t[b],m+=t[b+1],u+=t[b+2])}const d=Math.hypot(g,m,u)||1;r[l*3]=g/d,r[l*3+1]=m/d,r[l*3+2]=u/d}return r}var In=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Bt=null,$n=()=>Bt||(Bt=new Oe({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}})),we={aces:`
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
`,acesHill:`
vec3 acesHill(vec3 c) {
  c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6);
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
}
`,srgb:`
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
`,ign:`
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`,hash:`
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`};function Se(e,n={},{defines:a={},blend:r=null}={}){const t=Te({vertex:In,fragment:e,uniforms:n,defines:a,blend:r,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(o,s=null){o.setTarget(s),o.draw($n(),t)}}}var Vn=`
in vec2 vUv; out vec4 o;
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee; uniform float uFirst;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 pre(vec3 c) {                                   // soft threshold, on the first step only
  float b = max(c.r, max(c.g, c.b));
  float s = clamp(b - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  s = s * s / (4.0 * uKnee + 1e-4);
  return c * max(s, b - uThreshold) / max(b, 1e-4);
}
void main() {
  // 13 taps (Jimenez 2014): wide and free of the pulsing a 4-tap box gives on thin lights
  vec2 t = uTexel;
  vec3 a = texture(tSrc, vUv + t * vec2(-2.0, 2.0)).rgb, b = texture(tSrc, vUv + t * vec2(0.0, 2.0)).rgb, c = texture(tSrc, vUv + t * vec2(2.0, 2.0)).rgb;
  vec3 d = texture(tSrc, vUv + t * vec2(-2.0, 0.0)).rgb, e = texture(tSrc, vUv).rgb, f = texture(tSrc, vUv + t * vec2(2.0, 0.0)).rgb;
  vec3 g = texture(tSrc, vUv + t * vec2(-2.0, -2.0)).rgb, h = texture(tSrc, vUv + t * vec2(0.0, -2.0)).rgb, i = texture(tSrc, vUv + t * vec2(2.0, -2.0)).rgb;
  vec3 j = texture(tSrc, vUv + t * vec2(-1.0, 1.0)).rgb, k = texture(tSrc, vUv + t * vec2(1.0, 1.0)).rgb;
  vec3 l = texture(tSrc, vUv + t * vec2(-1.0, -1.0)).rgb, m = texture(tSrc, vUv + t * vec2(1.0, -1.0)).rgb;
  vec3 col;
  if (uFirst > 0.5) {
    // Karis average: weigh each group by 1/(1+luma) so one very bright pixel cannot flicker
    vec3 g0 = (a + b + d + e) * 0.25, g1 = (b + c + e + f) * 0.25, g2 = (d + e + g + h) * 0.25, g3 = (e + f + h + i) * 0.25, g4 = (j + k + l + m) * 0.25;
    float w0 = 1.0 / (1.0 + luma(g0)), w1 = 1.0 / (1.0 + luma(g1)), w2 = 1.0 / (1.0 + luma(g2)), w3 = 1.0 / (1.0 + luma(g3)), w4 = 4.0 / (1.0 + luma(g4));
    col = pre((g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4));
  } else {
    col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  o = vec4(max(col, 0.0), 1.0);
}
`,Gn=`
in vec2 vUv; out vec4 o;
uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uSpread;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0;
  s += (texture(tLow, vUv + vec2(t.x, 0.0)).rgb + texture(tLow, vUv - vec2(t.x, 0.0)).rgb + texture(tLow, vUv + vec2(0.0, t.y)).rgb + texture(tLow, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tLow, vUv + t).rgb + texture(tLow, vUv - t).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb + texture(tLow, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(s / 16.0 * uSpread + texture(tHigh, vUv).rgb, 1.0);
}
`;function jn(e,{levels:n=5,threshold:a=1,knee:r=.5,spread:t=1}={}){const o=Se(Vn,{tSrc:{value:null},uTexel:{value:[0,0]},uThreshold:{value:a},uKnee:{value:r},uFirst:{value:0}}),s=Se(Gn,{tLow:{value:null},tHigh:{value:null},uTexel:{value:[0,0]},uSpread:{value:t}});let i=[],l=[],f=1,c=1;const g=()=>{for(const m of[...i,...l])m.dispose();i=[],l=[]};return{uniforms:{threshold:o.uniforms.uThreshold,knee:o.uniforms.uKnee,spread:s.uniforms.uSpread},setSize(m,u){g(),f=m,c=u;for(let d=0;d<n;d++){const v=Math.max(2,m>>d+1),b=Math.max(2,u>>d+1);i.push(e.target(v,b)),d<n-1&&l.push(e.target(v,b))}},render(m){if(!i.length)return m;for(let d=0;d<i.length;d++){const v=d===0?f:i[d-1].width,b=d===0?c:i[d-1].height;o.uniforms.tSrc.value=d===0?m:i[d-1].texture,o.uniforms.uTexel.value=[1/v,1/b],o.uniforms.uFirst.value=d===0?1:0,o.render(e,i[d])}let u=i[i.length-1];for(let d=i.length-2;d>=0;d--)s.uniforms.tLow.value=u.texture,s.uniforms.tHigh.value=i[d].texture,s.uniforms.uTexel.value=[1/u.width,1/u.height],s.render(e,l[d]),u=l[d];return u.texture},dispose(){g()}}}var It=(e,n)=>`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor;${n?" uniform sampler2D tBloom; uniform float uBloom;":""}
uniform float uExposure; uniform float uVignette; uniform float uGrain; uniform float uTime;
${e==="aces"?we.aces:e==="none"?"":we.acesHill}${we.srgb}${we.hash}
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  ${n?"c += texture(tBloom, vUv).rgb * uBloom;":""}
  vec2 d = vUv - 0.5;
  c *= uExposure * (1.0 - uVignette * dot(d, d) * 2.0);
  c = toSRGB(${e==="aces"?"aces(c)":e==="none"?"clamp(c, 0.0, 1.0)":"acesHill(c)"});
  c += (hash12(gl_FragCoord.xy + uTime * 61.0) - 0.5) * uGrain;
  o = vec4(c, 1.0);
}`;function Wn({exposure:e=1,bloom:n=.5,threshold:a=1,knee:r=.5,levels:t=5,spread:o=1,samples:s=4,vignette:i=0,grain:l=0,tone:f="hill",passes:c=[]}={}){return g=>{const{renderer:m,scene:u,camera:d,background:v=()=>[0,0,0]}=g,b=n?jn(m,{levels:t,threshold:a,knee:r,spread:o}):null,E={tColor:{value:null},uExposure:{value:e},uVignette:{value:i},uGrain:{value:l},uTime:{value:0}};b&&(E.tBloom={value:null},E.uBloom={value:Number(n)||0});const A=Se(It(f,!!b),E),P=b&&{kind:"bloom",off:!1};let V=null;const G=c.map(Z=>Z(g)),O=G.filter(Z=>Z.stage!=="screen"),k=G.filter(Z=>Z.stage==="screen"),D=G.some(Z=>Z.depth);let j=null,_=[],B=[],q=1,Y=1,I=1;const ue=Z=>Z<=.04045?Z/12.92:Math.pow((Z+.055)/1.055,2.4),K=()=>{j?.dispose();for(const Z of[..._,...B])Z.dispose()},de=()=>{K();const Z=Math.max(2,Math.round(q*I)),ne=Math.max(2,Math.round(Y*I));j=m.target(Z,ne,{depth:D?"texture":!0,samples:s}),_=O.slice(0,2).map(()=>m.target(Z,ne)),B=k.slice(0,2).map(()=>m.target(Z,ne,{format:"rgba8"})),b?.setSize(Z,ne);for(const re of G)re.setSize?.(Z,ne)},ee={uniforms:{exposure:E.uExposure,bloom:E.uBloom||{value:0},vignette:E.uVignette,grain:E.uGrain},passes:G,glow:P,held:!1,render(Z=0){j||de();const ne=v(),re={camera:d,dt:Z,width:j.width,height:j.height,pixelRatio:I,depth:j.depthTexture,held:ee.held};m.setTarget(j),m.clear(ue(ne[0]),ue(ne[1]),ue(ne[2]),1),m.render(u,d);let x=j.texture,M=0,R=0,U=0;for(const X of O)X.off||(X.render(x,_[M%2],re),x=_[M++%2].texture);E.tColor.value=x;const H=b&&!P.off;H&&(E.tBloom.value=b.render(x)),E.uTime.value=(E.uTime.value+Z)%64;for(const X of k)X.off||R++;(H||!b?A:V||(V=Se(It(f,!1),E))).render(m,R?B[0]:null);for(const X of k)X.off||X.render(B[U%2].texture,++U===R?null:B[U%2],re)},setSize(Z,ne){q=Z,Y=ne,de()},setPixelRatio(Z){I=Z},dispose(){K(),b?.dispose();for(const Z of G)Z.dispose?.()}};return ee}}var le=8,Ye=6;function st(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let a=e.replace("#","");a.length===3&&(a=a[0]+a[0]+a[1]+a[1]+a[2]+a[2]),n=parseInt(a,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function pe(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:st(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function Hn(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):st(e)}var Ke=`
uniform vec3 uSkyLight;          // light from above and from below: colour × strength
uniform vec3 uGroundLight;
uniform vec3 uSunDir;            // towards the sun
uniform vec3 uSunLight;
uniform mat4 uSunVP[4];          // the world as the sun sees it: one for each cascade of its shadow (one, when there are none)
uniform vec4 uSunTile[4];        // the part of the map a cascade is drawn in: its corner and its width, and how much further to step off the surface there
uniform sampler2DShadow tSunShadow;
uniform vec3 uSunShadow;         // how many cascades (0: the sun casts no shadows) · one texel · how far to step off the surface
uniform vec4 uPointPos[${le}];        // where a lamp is, and how far it reaches (0: no limit)
uniform vec4 uPointLight[${le}];      // its colour × strength, and how fast it fades
uniform vec4 uPointDir[${le}];
uniform vec4 uPointCone[${le}];
uniform mat4 uLampVP[${Ye}];
uniform vec4 uLampTile[${Ye}];
uniform sampler2DShadow tLampShadow;
uniform float uLampMap;
uniform vec3 uFogColor;
uniform vec3 uFog;               // near, far (0: none), density
uniform float uScreen;           // 1: this picture goes straight to the screen
${we.acesHill}
${we.srgb}
const float PI = 3.14159265;
vec3 glint(vec3 L, vec3 light, vec3 N, vec3 V, vec3 matte, vec3 f0, float a2) {
  float NdL = dot(N, L);
  if (NdL <= 0.0) return vec3(0.0);
  vec3 H = normalize(L + V);
  float NdV = max(dot(N, V), 1e-4), NdH = max(dot(N, H), 0.0), VdH = max(dot(V, H), 0.0);
  float d = NdH * NdH * (a2 - 1.0) + 1.0;
  float D = a2 / (PI * d * d);
  float vis = 0.5 / max(NdL * sqrt(a2 + (1.0 - a2) * NdV * NdV) + NdV * sqrt(a2 + (1.0 - a2) * NdL * NdL), 1e-5);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - VdH, 5.0);
  return light * NdL * (matte / PI + F * D * vis);
}
float sunShadow(vec3 P, vec3 N) {
  int n = int(uSunShadow.x + 0.5);
  float t = uSunShadow.y * 0.75;      // four looks, each already smoothed by the GPU
  // the first cascade the point is inside is the sharpest one that has it (two texels in from the edge, where the next one's would be read);
  // in the last tenth before its edge it hands over to the next, so sharp does not turn soft along a line on the ground
  float shadow = 0.0, left = 1.0;
  for (int i = 0; i < 4; i++) {
    if (i < n && left > 0.0) {
      vec4 tile = uSunTile[i];
      vec4 c = uSunVP[i] * vec4(P + N * (uSunShadow.z * tile.w), 1.0);
      vec3 s = c.xyz / c.w * 0.5 + 0.5;
      float m = n > 1 ? 2.0 * uSunShadow.y / tile.z : 0.0;
      float edge = min(min(s.x - m, 1.0 - m - s.x), min(s.y - m, 1.0 - m - s.y));
      if (edge > 0.0 && s.z < 1.0) {
        vec2 at = tile.xy + s.xy * tile.z;
        float here = 0.25 * (texture(tSunShadow, vec3(at + vec2(-t, -t), s.z)) + texture(tSunShadow, vec3(at + vec2(t, -t), s.z))
                           + texture(tSunShadow, vec3(at + vec2(-t, t), s.z)) + texture(tSunShadow, vec3(at + vec2(t, t), s.z)));
        float w = i < n - 1 ? clamp(edge * 10.0, 0.0, 1.0) : 1.0;
        shadow += left * w * here; left *= 1.0 - w;
      }
    }
  }
  return shadow + left;               // what no cascade answers for is in the light
}
float lampShadow(vec4 k, vec3 P, vec3 N, vec3 l) {
  int n = int(k.z + 0.5), t = int(k.y + 0.5);
  if (n == 0) return 1.0;
  if (n > 1) {
    vec3 a = abs(l);
    if (a.x >= a.y && a.x >= a.z) { if (l.x > 0.0) t += 1; }
    else if (a.y >= a.z) { t += 2; if (l.y > 0.0) t += 1; }
    else { t += 4; if (l.z > 0.0) t += 1; }
  }
  vec4 c = uLampVP[t] * vec4(P + N * k.w, 1.0);
  if (c.w <= 0.0) return 1.0;
  vec3 s = c.xyz / c.w * 0.5 + 0.5;
  if (s.z >= 1.0) return 1.0;
  vec4 tile = uLampTile[t];
  vec2 e = tile.zw / uLampMap, at = clamp(tile.xy + s.xy * tile.zw, tile.xy + e, tile.xy + tile.zw - e);
  e *= 0.75;
  return 0.25 * (texture(tLampShadow, vec3(at + vec2(-e.x, -e.y), s.z)) + texture(tLampShadow, vec3(at + vec2(e.x, -e.y), s.z))
               + texture(tLampShadow, vec3(at + vec2(-e.x, e.y), s.z)) + texture(tLampShadow, vec3(at + e, s.z)));
}
vec3 lampLight(int i, vec3 P, vec3 N) {
  vec3 light = uPointLight[i].rgb;
  if (light.r + light.g + light.b <= 0.0) return vec3(0.0);
  vec3 l = uPointPos[i].xyz - P; float d = length(l), reach = uPointPos[i].w, fade = 1.0 / max(pow(d, uPointLight[i].a), 0.01);
  if (reach > 0.0) { float k = clamp(1.0 - pow(d / reach, 4.0), 0.0, 1.0); fade *= k * k; }
  vec4 dir = uPointDir[i];
  if (dir.w > -1.5) {
    float inside = dot(-l / d, dir.xyz);
    if (inside <= dir.w) return vec3(0.0);
    fade *= smoothstep(dir.w, uPointCone[i].x, inside);
  }
  return light * (fade * lampShadow(uPointCone[i], P, N, l));
}
/*env-decl*/
vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {
  vec3 matte = albedo * (1.0 - metalness), f0 = mix(vec3(0.04), albedo, metalness);
  float a = max(roughness, 0.0525); a *= a; float a2 = a * a;
  vec3 c = matte / PI * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y);
  // a metal has no colour of its own to show: it shows the sky and the ground it mirrors (blurred as it gets rougher)
  if (metalness > 0.0) c += f0 * metalness / PI * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * mix(reflect(-V, N).y, N.y, roughness));
  /*env-use*/
  c *= open;
  c += glint(uSunDir, uSunLight * shadowed, N, V, matte, f0, a2);
  for (int i = 0; i < ${le}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += glint(normalize(uPointPos[i].xyz - P), light, N, V, matte, f0, a2);
  }
  return c;
}
vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed) { return shade(albedo, N, P, V, roughness, metalness, shadowed, 1.0); }
vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness) { return shade(albedo, N, P, V, roughness, metalness, sunShadow(P, N), 1.0); }
vec3 finish(vec3 c, float depth) {
  if (uScreen > 0.5) c = toSRGB(acesHill(c));
  float f = 1.0;
  if (uFog.y > 0.0) f = clamp((uFog.y - depth) / max(uFog.y - uFog.x, 1e-4), 0.0, 1.0);
  float d = uFog.z * depth;
  return mix(uFogColor, c, f * exp(-d * d));
}
`;function $t(){const e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:new Float32Array(64)},uSunTile:{value:new Float32Array([0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1])},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(le*4)},uPointLight:{value:new Float32Array(le*4)},uPointDir:{value:new Float32Array(le*4).fill(-2)},uPointCone:{value:new Float32Array(le*4)},uLampVP:{value:new Float32Array(Ye*16)},uLampTile:{value:new Float32Array(Ye*4)},tLampShadow:{value:null},uLampMap:{value:1},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}};let n=null,a=[0,0,0],r=[0,0,0],t=[0,0,0],o=null,s=null,i=[5,10,5],l=[0,0,0];const f=()=>{for(let u=0;u<3;u++)e.uSkyLight.value[u]=r[u]+a[u],e.uGroundLight.value[u]=t[u]+a[u]},c=Array.from({length:le},()=>({on:!1,cone:!1,position:[0,0,0],dir:[0,-1,0],angle:0,reach:0})),g=u=>((!s||s.of!==u)&&(s?.tex.dispose(),s={of:u,tex:u.texture({width:1,height:1,format:"depth",compare:!0})}),s.tex),m={uniforms:e,_lit:[],_env:null,_owned:new Set,_lamps:c,_lampless(u){const d=e.uPointCone.value;for(let v=0;v<le;v++)d[v*4+1]=d[v*4+2]=0;return e.tLampShadow.value=g(u),m},sky(u="#ffffff",d="#000000",v=1){return r=pe(u).map(b=>b*v),t=pe(d).map(b=>b*v),f(),m},ambient(u="#ffffff",d=0){return a=pe(u).map(v=>v*d),f(),m},sun(u=[5,10,5],d="#ffffff",v=1,b=[0,0,0]){const E=[u[0]-b[0],u[1]-b[1],u[2]-b[2]],A=Math.hypot(E[0],E[1],E[2])||1,P=pe(d);return e.uSunDir.value=[E[0]/A,E[1]/A,E[2]/A],e.uSunLight.value=[P[0]*v,P[1]*v,P[2]*v],i=[u[0],u[1],u[2]],l=[b[0],b[1],b[2]],m},point(u,d,v="#ffffff",b=1,E=0,A=2){if(u<0||u>=le)return m;const P=pe(v);e.uPointPos.value.set([d[0],d[1],d[2],E],u*4),e.uPointLight.value.set([P[0]*b,P[1]*b,P[2]*b,A],u*4),e.uPointDir.value[u*4+3]=-2;const V=c[u];return V.on=b>0,V.cone=!1,V.reach=E,V.position[0]=d[0],V.position[1]=d[1],V.position[2]=d[2],m},spot(u,d,v=[0,0,0],b="#ffffff",E=1,{angle:A=30,penumbra:P=.2,reach:V=0,decay:G=2}={}){if(u<0||u>=le)return m;m.point(u,d,b,E,V,G);const O=[v[0]-d[0],v[1]-d[1],v[2]-d[2]],k=Math.hypot(O[0],O[1],O[2])||1,D=Math.min(89,Math.max(1,A))*Math.PI/180,j=Math.cos(D),_=Math.max(j+1e-4,Math.cos(D*(1-Math.min(1,Math.max(0,P)))));e.uPointDir.value.set([O[0]/k,O[1]/k,O[2]/k,j],u*4),e.uPointCone.value[u*4]=_;const B=c[u];return B.cone=!0,B.angle=D*180/Math.PI,B.dir[0]=O[0]/k,B.dir[1]=O[1]/k,B.dir[2]=O[2]/k,m},fog(u,{near:d=0,far:v=0,density:b=0}={}){return n=u??null,e.uFog.value=u==null?[0,0,0]:[d,v,b],m.toScreen(e.uScreen.value>.5)},castShadows(u,d,{size:v=1024,extent:b=10,near:E=.5,far:A=200,layers:P=2,bias:V=.04}={}){(!o||o.size!==v||o.of!==u)&&(o?.target.dispose(),o={size:v,of:u,target:u.target(v,v,{depth:"shadow"}),camera:new Lt,depth:Kn()});const G=e.uSunDir.value,O=o.camera,k=Math.hypot(i[0]-l[0],i[1]-l[1],i[2]-l[2])||20;return O.ortho(-b,b,-b,b,E,A),O.place([l[0]+G[0]*k,l[1]+G[1]*k,l[2]+G[2]*k],l,Math.abs(G[1])>.99?[0,0,1]:[0,1,0]),u.setTarget(o.target),u.clear(0,0,0,0),u.render(d,O,{override:o.depth,layers:P}),e.uSunVP.value.set(O.viewProjection,0),e.uSunTile.value.set([0,0,1,1],0),e.tSunShadow.value=o.target.depthTexture,e.uSunShadow.value=[1,1/v,V],e.tLampShadow.value||m._lampless(u),m},noShadows(u){const d=s&&s.tex;return e.tSunShadow.value=g(u),e.uSunShadow.value=[0,0,0],(!e.tLampShadow.value||e.tLampShadow.value===d)&&m._lampless(u),m},dispose(){o?.target.dispose(),s?.tex.dispose(),o=s=null;for(const u of[...m._owned])u.dispose();m._owned.clear()},toScreen(u){return e.uScreen.value=u?1:0,n!=null&&(e.uFogColor.value=u?Hn(n):pe(n)),m}};return m}var Xn=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,lt=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${Xn}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,qn=`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
${Ke}
void main() {
  vec3 N = uSurface.z > 0.5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vN);
  if (!gl_FrontFacing && uSurface.z < 0.5) N = -N;
  vec3 c = shade(uColor * vColor, N, vW, normalize(cameraPosition - vW), uSurface.x, uSurface.y, uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0) + uEmissive;
  o = vec4(finish(c, vDepth), uOpacity);
}
`,Yn=`
in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 uColor; uniform float uOpacity;
${Ke}
void main() { o = vec4(finish(uColor * vColor, vDepth), uOpacity); }
`,Kn=()=>Te({vertex:lt,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});function Zn(e,n){return e._lit?.push(new WeakRef(n)),e._env?.(n),n}function Vt(e,n){return e.set=a=>(n(a),e),e}function Gt(e,n={}){const a={color:"#ffffff",emissive:"#000000",emissiveIntensity:1,roughness:1,metalness:0,flatShading:!1,receiveShadow:!1,opacity:1,side:"front",...n},r={...e.uniforms,uColor:{value:[1,1,1]},uEmissive:{value:[0,0,0]},uSurface:{value:[1,0,0,0]},uOpacity:{value:1}},t=Te({vertex:lt,fragment:qn,uniforms:r,cull:a.side==="double"?"none":a.side==="back"?"front":"back",blend:a.opacity<1?"alpha":null,depthWrite:a.opacity>=1});t.still=!0;const o=s=>{Object.assign(a,s),r.uColor.value=pe(a.color);const i=pe(a.emissive),l=Number(a.emissiveIntensity??1);r.uEmissive.value=[i[0]*l,i[1]*l,i[2]*l],r.uSurface.value=[Number(a.roughness),Number(a.metalness),a.flatShading?1:0,a.receiveShadow?1:0],r.uOpacity.value=Number(a.opacity),t.blend=a.opacity<1?"alpha":null,t.depthWrite=a.opacity>=1};return o({}),Zn(e,t),Vt(t,o)}function Jn(e,n={}){const a={color:"#ffffff",opacity:1,side:"front",blend:null,...n},r={...e.uniforms,uColor:{value:[1,1,1]},uOpacity:{value:1}},t=Te({vertex:lt,fragment:Yn,uniforms:r,cull:a.side==="double"?"none":a.side==="back"?"front":"back"});t.still=!0;const o=s=>{Object.assign(a,s),r.uColor.value=pe(a.color),r.uOpacity.value=Number(a.opacity),t.blend=a.blend||(a.opacity<1?"alpha":null),t.depthWrite=!t.blend};return o({}),Vt(t,o)}var Qn=`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
uniform vec2 uMaps;              // how deep the normal map cuts, and below what alpha a pixel is not drawn
uniform sampler2D tMap; uniform sampler2D tNormalMap; uniform sampler2D tSurfaceMap; uniform sampler2D tEmissiveMap; uniform sampler2D tOcclusionMap; uniform float uOcclusion;
${Ke}
/*more-decl*/
void main() {
  vec4 base = vec4(uColor * vColor, uOpacity);
#ifdef MAP
  base *= texture(tMap, vUv);
#endif
#ifdef ALPHA_TEST
  if (base.a < uMaps.y) discard;
#endif
  vec3 N = uSurface.z > 0.5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vN);
  if (!gl_FrontFacing && uSurface.z < 0.5) N = -N;
  /*more-normal*/
#ifdef NORMAL_MAP
  // no tangents needed: how the picture lies on the surface is read from the slopes of both
  vec3 p1 = dFdx(vW), p2 = dFdy(vW), a = cross(p2, N), b = cross(N, p1); vec2 d1 = dFdx(vUv), d2 = dFdy(vUv);
  vec3 T = a * d1.x + b * d2.x, B = a * d1.y + b * d2.y, n = texture(tNormalMap, vUv).xyz * 2.0 - 1.0;
  float s = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
  N = normalize(mat3(T * s, B * s, N) * vec3(n.xy * uMaps.x, n.z));
#endif
  float rough = uSurface.x, metal = uSurface.y;
#ifdef SURFACE_MAP
  vec3 sm = texture(tSurfaceMap, vUv).rgb; rough *= sm.g; metal *= sm.b;      // green: roughness, blue: metalness (as glTF packs them)
#endif
  vec3 glow = uEmissive;
#ifdef EMISSIVE_MAP
  glow *= texture(tEmissiveMap, vUv).rgb;
#endif
  float open = 1.0;
#ifdef OCCLUSION_MAP
  open += uOcclusion * (texture(tOcclusionMap, vUv).r - 1.0);
#endif
  vec3 V = normalize(cameraPosition - vW);
  float sunlit = uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0;
  vec3 c = shade(base.rgb, N, vW, V, rough, metal, sunlit, open);
  /*more-use*/
  o = vec4(finish(c + glow, vDepth), base.a);
}
`;function ea(e,n={}){const a={map:null,normalMap:null,normalScale:1,surfaceMap:null,emissiveMap:null,occlusionMap:null,occlusionStrength:1,alphaTest:0,transparent:!1,...n},r=Gt(e,n),t=r.uniforms,o=r.set;Object.assign(t,{uMaps:{value:[1,0]},tMap:{value:null},tNormalMap:{value:null},tSurfaceMap:{value:null},tEmissiveMap:{value:null},tOcclusionMap:{value:null},uOcclusion:{value:1}}),r.fragment=Qn,r._env=!1;let s=null;return r.set=(i={})=>{o(i),Object.assign(a,i),t.uMaps.value=[Number(a.normalScale),Number(a.alphaTest)],t.tMap.value=a.map,t.tNormalMap.value=a.normalMap,t.tSurfaceMap.value=a.surfaceMap,t.tEmissiveMap.value=a.emissiveMap,t.tOcclusionMap.value=a.occlusionMap,t.uOcclusion.value=Number(a.occlusionStrength),a.transparent&&(r.blend="alpha",r.depthWrite=!1);const l={};a.map&&(l.MAP=1),a.normalMap&&(l.NORMAL_MAP=1),a.surfaceMap&&(l.SURFACE_MAP=1),a.emissiveMap&&(l.EMISSIVE_MAP=1),a.occlusionMap&&(l.OCCLUSION_MAP=1),a.alphaTest>0&&(l.ALPHA_TEST=1);const f=Object.keys(l).join();return f!==s&&(s=f,r.defines=r._env?{...l,ENV:1}:l,r._key=null),r},r.set({}),e._env?.(r),r}var ta=`
uniform vec4 uCoat;              // how much coat, how rough it is · how rough the sheen is
uniform vec3 uSheen;
vec3 coatGlint(vec3 N, vec3 P, vec3 V, float rough, float sunlit) {
  float a = max(rough, 0.0525); a *= a; float a2 = a * a;
  vec3 c = glint(uSunDir, uSunLight * sunlit, N, V, vec3(0.0), vec3(0.04), a2);
  for (int i = 0; i < ${le}; i++) {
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
  for (int i = 0; i < ${le}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += sheenOf(normalize(uPointPos[i].xyz - P), light, N, V, r);
  }
  // from all round: the edge of the shape catches the sky
  return c + mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y) * (pow(1.0 - max(dot(N, V), 0.0), 3.0) / PI);
}
`,na=`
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
`,aa=`
#ifdef GLINTS
  {
    vec3 f0g = mix(vec3(0.04), base.rgb, metal), T = normalize(cross(abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), N));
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
    seen = vec4(filmColour(NdVg, uFilm.y, uFilm.z, f0g), uFilm.x);
#endif
    c += glintMore(uSunDir, uSunLight * sunlit, N, V, T, B, f0g, at, ab, seen);
    for (int i = 0; i < ${le}; i++) {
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
`,ra=aa+`
  if (uSheen.r + uSheen.g + uSheen.b > 0.0) c += uSheen * sheenGlint(N, vW, V, uCoat.z, sunlit);
  if (uCoat.x > 0.0) {
    float Fc = 0.04 + 0.96 * pow(1.0 - max(dot(Ng, V), 0.0), 5.0);
    c = c * (1.0 - uCoat.x * Fc) + coatGlint(Ng, vW, V, uCoat.y, sunlit) * uCoat.x;
    glow *= 1.0 - uCoat.x * Fc;
  }
`;function oa(e,n={}){const a={clearcoat:0,clearcoatRoughness:.05,sheen:"#000000",sheenRoughness:.5,iridescence:0,iridescenceIOR:1.3,iridescenceThickness:400,anisotropy:0,anisotropyRotation:0,...n},r=ea(e,n),t=r.uniforms,o=r.set;return t.uCoat={value:[0,.05,.5,0]},t.uSheen={value:[0,0,0]},t.uFilm={value:[0,1.3,400,0]},t.uBrush={value:[0,1,0,0]},r.fragment=r.fragment.replace("/*more-decl*/",ta+na).replace("/*more-normal*/","vec3 Ng = N;").replace("/*more-use*/",ra),r._key=null,r.set=(s={})=>{o(s),Object.assign(a,s),t.uCoat.value=[Number(a.clearcoat),Number(a.clearcoatRoughness),Number(a.sheenRoughness),0],t.uSheen.value=pe(a.sheen);const i=Number(a.iridescenceThickness)>0?Math.min(1,Math.max(0,Number(a.iridescence)||0)):0,l=Math.min(1,Math.max(0,Number(a.anisotropy)||0)),f=Number(a.anisotropyRotation)||0;t.uFilm.value=[i,Math.max(1,Number(a.iridescenceIOR)||1),Math.max(0,Number(a.iridescenceThickness)||0),0],t.uBrush.value=[l,Math.cos(f),Math.sin(f),0];const c={...r.defines||{}},g=!!c.IRIDESCENCE+2*!!c.ANISOTROPY;return delete c.IRIDESCENCE,delete c.ANISOTROPY,delete c.GLINTS,i>0&&(c.IRIDESCENCE=c.GLINTS=1),l>0&&(c.ANISOTROPY=c.GLINTS=1),g!==(i>0)+2*(l>0)&&(r.defines=c,r._key=null),r},r.set({})}var ia=`
in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform mat4 viewMatrix;
uniform vec3 uColor; uniform float uOpacity;
`,Er=`${ia}
void main() {
  vec3 n = normalize(mat3(viewMatrix) * normalize(vN));
  if (!gl_FrontFacing) n = -n;
  o = vec4(n * 0.5 + 0.5, uOpacity);
}
`,Be=e=>typeof e=="function"?e():e&&typeof e=="object"&&typeof e.get=="function"?e.get():e,Ie=`
uniform sampler2D tDepth; uniform mat4 uProj;
float viewZ(vec2 uv) { float n = texture(tDepth, uv).x * 2.0 - 1.0; return (uProj[3][2] - n * uProj[3][3]) / (n * uProj[2][3] - uProj[2][2]); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) * (uProj[2][3] * z + uProj[3][3]) - uProj[2].xy * z - uProj[3].xy) / vec2(uProj[0][0], uProj[1][1]), z); }
`;function sa(e,{uniforms:n={},stage:a="light",depth:r=!1,defines:t={},update:o=null,name:s="",kind:i="pass"}={}){const l=({renderer:f})=>{const c={...n,tColor:{value:null},uPixel:{value:[1,1]}};r&&(c.tDepth={value:null},c.uProj={value:null});const g=Se(e,c,{defines:t});return{stage:a,depth:r,kind:i,name:s,setSize(m,u){c.uPixel.value=[1/m,1/u]},render(m,u,d){c.tColor.value=m,r&&(c.tDepth.value=d.depth,c.uProj.value=d.camera.projection),o?.(d),g.render(f,u)}}};return l.uniforms=n,l}var la=`
in vec2 vUv; out vec4 o;
uniform vec2 uPixel; uniform vec3 uAO;
${Ie}${we.ign}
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
}`,jt=`
in vec2 vUv; out vec4 o;
uniform sampler2D tAO; uniform vec2 uStep; uniform vec3 uAO;
#ifdef LAST
uniform sampler2D tColor;
#endif
${Ie}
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
}`;function ca({radius:e=.5,strength:n=1,bias:a=.03,samples:r=12,scale:t=1,only:o=!1}={}){return({renderer:s})=>{const i={value:[.5,.03,1]},l={tDepth:{value:null},uProj:{value:null}},f=Se(la,{...l,uPixel:{value:[1,1]},uAO:i},{defines:{TAPS:Math.max(1,r|0)}}),c=Se(jt,{...l,tAO:{value:null},uStep:{value:[0,0]},uAO:i}),g=Se(jt,{...l,tAO:{value:null},tColor:{value:null},uStep:{value:[0,0]},uAO:i},{defines:{LAST:o?2:1}});let m=null,u=null;return{stage:"light",depth:!0,kind:"ambientOcclusion",setSize(d,v){m?.dispose(),u?.dispose();const b=Math.max(2,Math.round(d*t)),E=Math.max(2,Math.round(v*t));m=s.target(b,E,{format:"rgba8"}),u=s.target(b,E,{format:"rgba8"}),f.uniforms.uPixel.value=[1/d,1/v],c.uniforms.uStep.value=[1/b,0],g.uniforms.uStep.value=[0,1/E]},render(d,v,b){i.value=[Be(e),Be(a),Be(n)],l.tDepth.value=b.depth,l.uProj.value=b.camera.projection,f.render(s,m),c.uniforms.tAO.value=m.texture,c.render(s,u),g.uniforms.tAO.value=u.texture,g.uniforms.tColor.value=d,g.render(s,v)},dispose(){m?.dispose(),u?.dispose()}}}}var ua=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec3 uLens;
${Ie}${we.ign}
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
}`;function fa({focus:e=5,aperture:n=.015,most:a=.02,samples:r=24}={}){const t={value:[5,.015,.02]};return sa(ua,{kind:"depthOfField",depth:!0,uniforms:{uLens:t},defines:{TAPS:Math.max(1,r|0)},update(){t.value=[Be(e),Be(n),Be(a)]}})}var Sr=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${Ie}
void main() {
  float behind = -viewZ(gl_FragCoord.xy * uPixel);
  o = vec4(1.0, vDepth <= behind + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0, 0.0, 1.0);
}`,Tr=1<<20,kr=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${Ie}
void main() { o = vec4(vDepth <= -viewZ(gl_FragCoord.xy * uPixel) + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0); }`,Ar=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec4 uMirror; uniform vec4 uRay;
#ifdef OF
uniform sampler2D tMask;
#endif
${Ie}${we.ign}
vec3 at(vec2 uv) { return viewAt((floor(uv / uPixel + 0.01) + 0.5) * uPixel); }
vec2 seen(vec3 p) { vec4 c = uProj * vec4(p, 1.0); return c.xy / c.w * 0.5 + 0.5; }
void main() {
  vec4 c = texture(tColor, vUv);
  o = c;
  float on = uMirror.x;
#ifdef OF
  on *= texture(tMask, vUv).x;
#endif
  if (on <= 0.0 || texture(tDepth, vUv).x >= 1.0) return;
  vec3 P = at(vUv);
  vec3 r = at(vUv + vec2(uPixel.x, 0.0)) - P, l = P - at(vUv - vec2(uPixel.x, 0.0));
  vec3 t = at(vUv + vec2(0.0, uPixel.y)) - P, b = P - at(vUv - vec2(0.0, uPixel.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)), V = normalize(P), R = reflect(V, N);
  // how much a surface mirrors at this slant (more, the flatter it is looked along), and less for a ray that comes back towards the eye
  float facing = max(dot(-V, N), 0.0), mirrors = uMirror.y + (1.0 - uMirror.y) * pow(1.0 - facing, 5.0), back = smoothstep(0.25, -0.1, R.z);
  if (back <= 0.0) return;
  // along the ray, in steps that begin small and grow; the first step that is behind what the picture has there is where it went in
  float reach = uRay.x, far = 0.0, near = 0.0, found = 0.0, jitter = ign(gl_FragCoord.xy);
  vec3 from = P + N * (0.002 * -P.z + 0.01);
  for (int i = 0; i < STEPS; i++) {
    float k = (float(i) + jitter + 0.2) / float(STEPS);
    far = reach * k * k;
    vec3 p = from + R * far;
    if (p.z >= -uRay.z) break;                                  // it has come to the eye's own plane
    vec2 uv = seen(p);
    if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) break;
    float gap = viewZ(uv) - p.z;                                // how far behind what is drawn there the ray is
    if (gap > 0.0) { found = gap < uRay.y + 0.08 * (far - near) + 0.02 * -p.z ? 1.0 : 0.0; break; }
    near = far;
  }
  if (found < 0.5) return;
  // between the last step in front and the first behind: halved a few times
  for (int i = 0; i < 6; i++) {
    float mid = 0.5 * (near + far);
    vec3 p = from + R * mid;
    if (viewZ(seen(p)) - p.z > 0.0) far = mid; else near = mid;
  }
  vec2 hit = seen(from + R * far);
  if (texture(tDepth, hit).x >= 1.0) return;
  // a rough surface shows it blurred, more the further off the thing is
  vec3 shown = vec3(0.0);
  float blur = uMirror.z * far / max(-P.z, 0.001), turn = jitter * 6.2832;
  for (int i = 0; i < 6; i++) { float a = turn + float(i) * 2.39996, q = sqrt((float(i) + 0.5) / 6.0) * blur; shown += texture(tColor, hit + vec2(cos(a), sin(a)) * q * vec2(uPixel.y / uPixel.x, 1.0) * 0.5).rgb; }
  vec2 edge = min(hit, 1.0 - hit);
  float fade = smoothstep(0.0, uMirror.w, min(edge.x, edge.y)) * back * (1.0 - smoothstep(0.7, 1.0, far / reach));
  o = vec4(c.rgb + shown / 6.0 * (on * mirrors * fade), c.a);
}`,Mr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform mat4 uBefore; uniform vec2 uSmear;
${we.ign}
void main() {
  vec4 was = uBefore * vec4(vUv * 2.0 - 1.0, texture(tDepth, vUv).x * 2.0 - 1.0, 1.0);
  vec2 way = (vUv - (was.xy / was.w * 0.5 + 0.5)) * uSmear.x;
  float far = length(way);
  if (was.w <= 0.0 || far < 1e-5) { o = texture(tColor, vUv); return; }
  way *= min(1.0, uSmear.y / far);
  vec4 sum = vec4(0.0);
  float start = ign(gl_FragCoord.xy) - 0.5;
  for (int i = 0; i < TAPS; i++) sum += texture(tColor, vUv - way * ((float(i) + 0.5 + start) / float(TAPS) - 0.5));
  o = sum / float(TAPS);
}`,da=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16),ha=e=>typeof globalThis.cancelAnimationFrame=="function"?globalThis.cancelAnimationFrame(e):clearTimeout(e),pa=.1,ve=[],Ze=new Set,Le=he(!!globalThis.__clarityCheck),ke=null,$e=0,Ve=0,ct=1,ut=!1,je=null,ft=0;function dt(e){if(!ve.length)return;const n=ve.slice();En(()=>{for(const a of n)if(!a.dead)try{a.fn(e,Ve)}catch(r){console.error("[Clarity frame]",r)}})}function ht(e,n){for(const a of[...Ze])try{a.render(e,n)}catch(r){console.error("[Clarity renderer]",r)}}function Wt(){if(ut||ve.length&&!Le.peek())return!0;for(const e of Ze)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Ge(){if(ke!=null)return;if(!je){ke=da(Ht);return}const e=ft;ke=-1,je(n=>{e===ft&&Ht(n)})}function Ht(e){ke=null;const n=$e?Math.max(0,(e-$e)/1e3):0;$e=e,ut=!1;const a=Le.peek(),r=a?0:Math.min(n,pa)*ct;a||(Ve+=r,dt(r)),ht(r,!a&&ve.length>0),Wt()?Ge():$e=0}function Xt(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");const a={fn:e,priority:Number(n.priority)||0,dead:!1};let r=ve.findIndex(o=>o.priority>a.priority);r<0&&(r=ve.length),ve.splice(r,0,a);const t=()=>{if(a.dead)return;a.dead=!0;const o=ve.indexOf(a);o>=0&&ve.splice(o,1)};return nt()&&Re(t),Ge(),t}var Fe={get paused(){return Le.get()},pause(){Le.set(!0)},resume(){Le.peek()&&(Le.set(!1),$e=0,Ge())},toggle(){Le.peek()?Fe.resume():Fe.pause()},get timeScale(){return ct},set timeScale(e){const n=Number(e);ct=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return Ve},set elapsed(e){const n=Number(e);Number.isFinite(n)&&n>=0&&(Ve=n)},get running(){return ke!=null},get callbacks(){return ve.length},step(e=1/60){const n=Math.max(0,Number(e)||0);Ve+=n,dt(n),ht(n,ve.length>0)},advance(e,n=1/60){const a=Math.max(1e-4,Number(n)||.016666666666666666);let r=Math.max(0,Number(e)||0),t=0;for(;r>1e-9&&t<1e6;){const o=Math.min(a,r);Ve+=o,dt(o),r-=o,t++}return ht(0,ve.length>0),t},request(){ut=!0,Ge()},drive(e){ke!=null&&!je&&ha(ke),ft++,ke=null,$e=0,je=typeof e=="function"?e:null,Wt()&&Ge()},get driven(){return je!=null}};function ma(e){return Ze.add(e),Ge(),()=>{Ze.delete(e)}}var pt="clarity-gl",We=2,qt=e=>at(e)||typeof e=="function",oe=e=>at(e)?e.get():typeof e=="function"?e():e;function te(e,n,a,r){n!==void 0&&(qt(n)?Ue(()=>{const t=oe(n);rt(()=>a(t)),e.__glctx?.invalidate(e,r)}):a(n))}function fe(e){return at(e)&&(e=e.peek()),typeof e=="function"?e:null}var va=(...e)=>e.some(qt)?()=>e.map(oe):e,Ae=(e,n=0)=>{const a=Number(e);return Number.isFinite(a)?a:n};function ga(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=Ae(n[0]),e[1]=Ae(n[1]),e[2]=Ae(n[2]);return}"x"in n&&(e[0]=Ae(n.x)),"y"in n&&(e[1]=Ae(n.y)),"z"in n&&(e[2]=Ae(n.z))}}function ba(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function xa(e){const n=e.__glnode;if(!n||e.__glkind==="scene")return;const a=ba(e);if(!a){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==a.__glnode&&a.__glnode.add(n),e.__glparent=a.__glnode,e.__glctx=a.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate(e,"added")}function ya(e){const n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(e,"removed"),e.__glparent=null,e.__glctx=null)}var Yt=!1;function mt(e,n){!Yt&&typeof customElements<"u"&&(customElements.get(pt)||customElements.define(pt,class extends HTMLElement{connectedCallback(){xa(this)}disconnectedCallback(){ya(this)}}),Yt=!0);const a=document.createElement(pt);return a.setAttribute("data-kind",e),a.style.display="none",a.__glnode=n,a.__glkind=e,n.kind??(n.kind=e),n._el=a,a}function vt(e,n){const a=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],r=yn(a);r&&e.appendChild(r)}var wa=/^(position|rotation|scale)-([xyz])$/,_a=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|focus|blur|key(?:down|up))$/i;function Je(e,n,a){const r=mt(e,n);te(r,a.name,o=>{n.name=o==null?"":String(o),o==null?r.removeAttribute("data-name"):r.setAttribute("data-name",n.name)});for(const o of["position","rotation","scale"])a[o]!==void 0&&te(r,a[o],s=>ga(n[o],s),o);for(const o of Object.keys(a)){const s=wa.exec(o),i=!s&&_a.exec(o),l=i&&fe(a[o]);if(s)te(r,a[o],f=>{n[s[1]]["xyz".indexOf(s[2])]=Ae(f)},o);else if(l){const f=i[1].toLowerCase().replace("double","dbl");(n.on??(n.on={}))[f]=l,/^(focus|blur|key)/.test(f)||(r.__glon=!0)}}for(const o of["label","role","focusable","aria"])a[o]!==void 0&&te(r,a[o],s=>{(n.a11y??(n.a11y={}))[o]=s});te(r,a.pickable,o=>{n.pickable=o!==!1}),te(r,a.visible,o=>{n.visible=o!==!1},"visible"),te(r,a.castShadow,o=>{n.layers=o?n.layers|We:n.layers&~We}),te(r,a.renderOrder,o=>{n.order=Ae(o)});const t=a.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),r}var Kt={box:(e=1,n=1,a=1)=>[Ln(e,n,a),0],sphere:(e=1,n=3)=>[Ot(e,n),60],icosahedron:(e=1,n=0)=>[Ot(e,n),0],octahedron:(e=1)=>[zn(e),0],plane:(e=1,n=1)=>[Un(e,n),0],ground:(e=1,n=1)=>[On(e,n),0],cylinder:(e=1,n=1,a=24,r=e)=>[Ut(e,n,a,{top:r}),40],cone:(e=1,n=1,a=24)=>[Fn(e,n,a),40],torus:(e=1,n=.4,a=32,r=12)=>[Dn(e,n,a,r),80]};function Ea(e,n,a){if(e instanceof Oe)return[e,!1];let r,t=a??0;if(Array.isArray(e)||ArrayBuffer.isView(e))r=e;else{const o=Kt[e??"box"];if(!o)throw new Error(`[clarity-gl] unknown geometry "${e}": use one of ${Object.keys(Kt).join(", ")}, a triangle list or a Geometry`);const s=o(...Array.isArray(n)?n:n==null?[]:[n]);r=s[0],a==null&&(t=s[1])}return[new Oe({attributes:{position:{data:new Float32Array(r)},normal:{data:Bn(r,t)}}}),!0]}var Zt=["color","emissive","emissiveIntensity","roughness","metalness","flatShading","receiveShadow","opacity"];function He(e={}){return Pe(()=>{const n=new Ce,a=Je("mesh",n,e);let r=null,t=null;te(a,va(e.geometry,e.args,e.crease),([i,l,f])=>{const[c,g]=Ea(i,l,f);r&&r!==c&&r.dispose(),r=g?c:null,n.geometry=c},"geometry");const o={side:oe(e.side)??"front"};for(const i of Zt)e[i]!==void 0&&(o[i]=rt(()=>oe(e[i])));const s=fe(e.material)||(oe(e.material)??"standard");a.__glonAttach=i=>{n.material||(typeof s=="object"?n.material=s:(t=(typeof s=="function"?s:s==="basic"?Jn:Gt)(i.lights,o),n.material=t))},te(a,e.params,i=>{i&&(Object.assign(o,i),t?.set(i))},"params");for(const i of Zt)e[i]!==void 0&&te(a,e[i],l=>{o[i]=l,t?.set({[i]:l})},i);if(typeof s=="object"){for(const i of Object.values(s.uniforms))te(a,i,()=>{},"a uniform");te(a,e.uniforms,i=>{for(const l in i){const f=s.uniforms[l];f&&"value"in f?f.value=i[l]:s.uniforms[l]={value:i[l]}}})}return Re(()=>r?.dispose()),vt(a,e.children),a},"Mesh")}function Sa(e={}){return Pe(()=>{const n=Je("group",new Ce,e);return vt(n,e.children),n},"Group")}function Jt(e,n,a){const r=(t={})=>Pe(()=>{const o=new Ce;o.light={kind:n,color:"#ffffff",intensity:1};const s=Je(e,o,t);return te(s,t.color,i=>{i!=null&&(o.light.color=i)}),te(s,t.intensity,i=>{i!=null&&(o.light.intensity=Number(i))}),a?.(s,o,t),s},e);return Object.defineProperty(r,"name",{value:e}),r}var Ta=Jt("HemisphereLight","sky",(e,n,a)=>{n.light.groundColor="#000000",te(e,a.groundColor,r=>{r!=null&&(n.light.groundColor=r)})});function ka(e,n,a){Object.assign(n.light,{distance:0,reach:0,decay:2,castShadow:!1,mapSize:512}),te(e,a.distance,r=>{r!=null&&(n.light.distance=n.light.reach=Number(r))}),te(e,a.decay,r=>{r!=null&&(n.light.decay=Number(r))}),te(e,a.castShadow,r=>{n.light.castShadow=!!r}),te(e,a.shadowMapSize,r=>{r!=null&&(n.light.mapSize=Number(r))})}var Aa=Jt("PointLight","point",ka),Qt=null,gt=globalThis.__clarityCheck;function Ma(e){Qt=typeof e=="function"?e:null}var Na=(e,n)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-UY3VEMT4.js").then(a=>a.webgpu(e,n)):null,en=()=>import(import.meta.url).catch(()=>null),bt=new WeakMap,Pa=e=>{const n=bt.get(e);return n?n.tools||(n.tools=import("./inspect-R5EV4GMY.js").then(a=>n.live=a.inspect(n.parts))):Promise.resolve(null)};function Ra(e={}){return Pe(()=>{const n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+oe(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";const a=document.createElement("canvas");a.style.display="block",a.style.width="100%",a.style.height="100%",a.style.outline="none",n.appendChild(a);const r=new Lt,t=oe(e.camera)||{};r.perspective(t.fov??50,1,t.near??.1,t.far??1e3);const o=e.root||new Ce,s=oe(e.lights)||$t(),i=oe(e.quality);let l=null,f=null,c=!1,g=!0,m=0,u=null,d=null,v=[0,0,0],b=!1,E=null,A=!1,P=null,V=null,G=!1;const O=new Set;let k=[],D=[],j=null,_=null;const B=[],q=(p="invalidate()",y)=>{let S=0;for(;S<k.length&&(k[S]!==p||k[S+1]!==y);)S+=3;S<36&&(k[S]=p,k[S+1]=y,k[S+2]=(k[S+2]||0)+1)};let Y=null;const I=()=>{if(Y){const p=Y;Y=null,K.invalidate(p[0],p[1])}},ue=(p,y)=>(p&&p.__glkind?p.__glkind+(p.__glnode&&p.__glnode.name?' "'+p.__glnode.name+'"':""):String(p))+(y?": "+y:""),K={canvas:a,el:n,camera:r,scene:o,lights:s,get name(){return oe(e.name)??""},quality:i,get renderer(){return l},get backend(){return l?l.backend:null},get effects(){return f},get renders(){return m},get stats(){return l?l.stats:null},invalidate(p,y){g=!0,q(p,y),l&&Fe.request()},render(){l&&(q("render()"),L(0))},get why(){const p=[];for(let y=0;y<D.length;y+=3)p.push(ue(D[y],D[y+1])+(D[y+2]>1?" ×"+D[y+2]:""));return p},watch(p){return(j??(j=new Set)).add(p),()=>j.delete(p)},screenshot(p="image/png",y){return K.render(),l?a.toDataURL(p,y):""},inspect:()=>en().then(p=>p&&p.inspectScene?p.inspectScene(K):null),announce(p,y){P?P.announce(p,y):V=[p,y]},get a11y(){return P}};n.__glscene=K,bt.set(K,{parts:{api:K,clock:Fe,lightNodes:O,lights:s,lamps:le},tools:null,live:null});const de={clock:Fe,pinned:oe(e.backend)===!1,without:!1};gt?.scene?.(K,de);const ee=new Set,Z={lights:s,camera:r,canvas:a,invalidate:K.invalidate,beforeRender(p){return ee.add(p),()=>ee.delete(p)},later(p,y){Fe.paused?Y=[p,y]:K.invalidate(p,y)},xr(p){_?p(_):e.xr&&B.push(p)},_attached(p){p.__glon&&!e.events&&!e.xr&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),p.__glnode.a11y&&p.__glkind!=="text"&&!e.a11y&&!n.__glwarned&&(n.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),ne(p.__glnode,y=>{y.light&&O.add(y)})},_detached(p){ne(p.__glnode,y=>O.delete(y))}},ne=(p,y)=>{y(p);for(const S of p.children)ne(S,y)},re=mt("scene",o);re.__glctx=Z;const x=[0,2,6],M=[0,0,0];r.place(x,M),te(re,e.camera,p=>{p&&((p.fov!=null||p.near!=null||p.far!=null)&&r.perspective(p.fov??r.fov,r.aspect,p.near??r.near,p.far??r.far),p.position&&(x[0]=p.position[0],x[1]=p.position[1],x[2]=p.position[2]),p.lookAt&&(M[0]=p.lookAt[0],M[1]=p.lookAt[1],M[2]=p.lookAt[2]),(p.position||p.lookAt)&&r.place(x,M))}),te(re,e.background,p=>{v=p==null||p===!1?[0,0,0]:st(p)}),te(re,e.fog,p=>{p?s.fog(p.color??"#000000",{near:p.near??0,far:p.far??0,density:p.density??0}):s.fog(null)}),te(re,e.shadows,p=>{b=!!p}),te(re,e.label,p=>{p==null||p===""?(a.removeAttribute("aria-label"),a.removeAttribute("role")):(a.setAttribute("role","img"),a.setAttribute("aria-label",String(p)))});let R;te(re,e.announce,p=>{p!==R&&(R=p,p!=null&&p!==""&&K.announce(p))}),i&&te(re,i.level,()=>F()),vt(re,e.children),n.appendChild(re);const U=[0,0,0],H=[];let X=!1,J=!1;function h(){o.updateWorld(null);let p=null,y=null,S=null,N=0,T=0;H.length=0;let C=0;for(const W of O){const z=W.light;!W.visible||z.off||(z.kind==="sky"?p=z:z.kind==="ambient"?y=z:z.kind==="sun"?S=W:(z.kind==="point"||z.kind==="spot")&&T++<le&&(U[0]=W.world[12],U[1]=W.world[13],U[2]=W.world[14],z.kind==="spot"?s.spot(N,U,z.target,z.color,z.intensity,z):s.point(N,U,z.color,z.intensity,z.distance,z.decay),z.castShadow&&z.intensity>0&&(H.push(N),C=Math.max(C,z.mapSize)),N++))}const Q=fe(e.manyLamps);for(Q?[N,C]=Q(s)._take(O,s,r,H):(s._many?.clear(),T>le&&!J&&(J=!0,console.warn("[clarity-gl] over 8 lamps: use manyLamps")));N<le;N++)s.point(N,U,"#000000",0);if(p?s.sky(p.color,p.groundColor,p.intensity):s.sky("#000000","#000000",0),y?s.ambient(y.color,y.intensity):s.ambient("#000000",0),S?s.sun([S.world[12],S.world[13],S.world[14]],S.light.color,S.light.intensity,S.light.target):s.sun([0,1,0],"#000000",0),S&&S.light.castShadow&&b&&(!i||i.get("shadows"))){const W=i?Math.min(S.light.mapSize,i.get("shadowMapSize")):S.light.mapSize,z=S.light.cascades>1&&fe(e.cascades);S.light.cascades>1&&!z&&!G&&(G=!0,console.warn("[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from '@clarity-js/gl'): the sun has one shadow map without it.")),z?z(s,l,o,{cascades:S.light.cascades,camera:r,distance:S.light.distance,size:W,layers:We}):s.castShadows(l,o,{size:W,extent:S.light.extent,layers:We})}else s.noShadows(l);const $=H.length&&b&&(!i||i.get("shadows"))?fe(e.lamps):null;H.length&&b&&!fe(e.lamps)&&!X&&(X=!0,console.warn("[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>")),$?$(s,l,o,{which:H,size:i?Math.min(C,i.get("shadowMapSize")):C,layers:We}):s._lampless(l)}K.light=h;const w=()=>f&&(A||!i||i.get("effects"))?f:null;function L(p){const y=l.stats,S=y.calls,N=y.triangles,T=y.culled,C=D;D=k,k=C,k.length=0,h(),i?.tick();for(const Q of ee)Q(p,l);if(_&&_.session?(_._draw(()=>l.render(o,r),A?null:w(),p),s.toScreen(!w())):w()?f.render(p):(l.setTarget(null),l.clear(v[0],v[1],v[2],1),l.render(o,r)),l.flush(),y.frames++,m++,j){const Q={frame:m,time:performance.now(),dt:p,why:K.why,calls:y.calls-S,triangles:y.triangles-N,culled:y.culled-T};for(const $ of j)$(Q)}P?.place()}function F(){if(!l)return;const p=n.clientWidth||300,y=n.clientHeight||150,S=Math.min(globalThis.devicePixelRatio||1,Number(oe(e.dpr))||2)*(i&&!A?i.get("scale"):1);s.toScreen(!w()),l.setSize(p*S,y*S),r.perspective(r.fov,p/y,r.near,r.far),f?.setPixelRatio?.(S),f?.setSize?.(p,y),K.invalidate("resize")}return An(async()=>{const p=gt&&gt.backend,y={antialias:!!oe(e.antialias),alpha:!!oe(e.alpha)};let S=p==="webgl2"||oe(e.backend)===!1?null:e.xr?globalThis.XRGPUBinding&&fe(e.backend)||null:fe(e.backend)||Qt;if(!S&&p==="webgpu"&&!de.pinned&&!e.xr){if(S=(await en())?.webgpu||null,c)return;S||(de.without=!0)}if(S){try{l=await S(a,e.xr?{...y,xr:!0}:y)||null}catch(z){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",z?.message??z),l=null}if(c){l?.dispose(),l=null;return}}if(!l)try{l=Rn(a,y)}catch(z){console.error(z?.message??z);return}l.onRestore(()=>K.invalidate("the context came back")),s.noShadows(l);const N=fe(e.effects),T=fe(e.upscale),C=N||T;if(N&&T&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),C){try{f=await C({renderer:l,scene:o,camera:r,canvas:a,lights:s,quality:i,invalidate:K.invalidate,background:()=>v}),A=!!f&&!N}catch(z){console.error("[clarity-gl] the lens failed, drawing without it:",z?.message??z),f=null}if(c){f?.dispose?.();return}}typeof ResizeObserver<"u"?(d=new ResizeObserver(()=>F()),d.observe(n)):addEventListener("resize",F),F(),u=ma({needsFrame:()=>g||!!(_&&_.session)||oe(e.frameloop)==="always",render(z,ie){if(!l)return;const ce=oe(e.frameloop)??"auto";z>0&&I(),(g||ce==="always"||ce==="auto"&&ie)&&(ce==="always"?q('frameloop="always"'):ce==="auto"&&ie&&q("frame() callbacks are running"),g=!1,L(z))}});const Q=fe(e.a11y);Q&&(P=Q({canvas:a,el:n,camera:r,scene:o}),V&&(P.announce(...V),V=null));const $=fe(e.events);if($){const z=$({canvas:a,camera:r,scene:o,cursor:()=>oe(e.cursor)!==!1});E=z.stop,K.pick=z.pick}const W=fe(e.xr);if(W){_=K.xr=W({api:K,canvas:a,camera:r,scene:o,renderer:l,lights:s,resize:F,background:()=>v});for(const z of B.splice(0))z(_)}K.invalidate("the scene started"),fe(e.onCreated)?.(K)}),Ue(()=>{Fe.paused||rt(I)}),Re(()=>{c=!0;const p=bt.get(K);p.live?p.live.dispose():p.tools?.then(y=>y.dispose()),_?.dispose(),_=null,u?.(),d?.disconnect(),E?.(),P?.stop(),P=null,!d&&typeof removeEventListener=="function"&&removeEventListener("resize",F),f?.dispose?.(),f=null,s.dispose(),l?.dispose(),l=null}),n},"Scene")}var Ca=`
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint h) { return float(pcg(h) >> 8u) * (1.0 / 16777216.0); }
vec3 rand3(uint h) { return vec3(rnd(h), rnd(h + 1u), rnd(h + 2u)); }
`,La=e=>Object.entries(e).map(([n,a])=>{const r=typeof a=="function"?a():a?.peek?a.peek():a?.value,t=r?.length,o=typeof r=="number"?"float":t===2?"vec2":t===3?"vec3":t===4?"vec4":t===16?"mat4":r&&r.width?r.depth?"sampler3D":"sampler2D":null;return o?`uniform ${o==="sampler3D"?"highp ":""}${o} ${n};
`:""}).join(""),Fa=(e,n)=>`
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
${n}${Ca}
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
    ${e}
    vel *= exp(-uAir.x * dt);
    pos += vel * dt;
    if (uFloor.x > 0.5 && pos.y < uFloor.y) { pos.y = uFloor.y + (uFloor.y - pos.y) * uFloor.z; vel.y = abs(vel.y) * uFloor.z; vel.xz *= 0.8; }
    age += dt;
  }
  oPos = vec4(pos, age); oVel = vec4(vel, life);
  gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
}`,za="out vec4 o; void main() { o = vec4(0.0); }",Da=`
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
}`,Ua=`
in vec2 vUv; in vec4 vColor; in float vDepth; out vec4 o;
uniform sampler2D tSprite; uniform float uSprite;
${Ke}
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
}`,xt=(e,n,a)=>Array.isArray(e)?[Number(e[0]),Number(e[1])]:e==null?[n,a]:[Number(e),Number(e)],Qe=(e,n)=>Array.isArray(e)?[Number(e[0]),Number(e[1]),Number(e[2])]:e==null?n:[Number(e),Number(e),Number(e)],tn=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Oa(e,n={}){const a=Math.max(1,Math.floor(n.count??4096)),r=n.blend==="alpha"?"alpha":"add",t=()=>({aPos:{data:new Float32Array(a*4),size:4,dynamic:!0},aVel:{data:new Float32Array(a*4),size:4,dynamic:!0}}),o=[new Oe({attributes:t(),count:a,mode:"points"}),new Oe({attributes:t(),count:a,mode:"points"})],s=new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),i=o.map(k=>new Oe({attributes:{corner:{data:s,size:2},aPos:{size:4,instanced:!0,shared:[k,"aPos"]},aVel:{size:4,instanced:!0,shared:[k,"aVel"]}},count:6,instances:a})),l={uStep:{value:[0,0,0,a]},uSpawn:{value:[0,0]},uEmitter:{value:tn},uShape:{value:[0,0,0,0]},uVelocity:{value:[0,2,0]},uVelSpread:{value:[.5,.5,.5]},uLife:{value:[1,2]},uGravity:{value:[0,-3,0]},uAir:{value:[0,0,1,1]},uFloor:{value:[0,0,.4]},...n.uniforms||{}},f=Te({vertex:Fa(n.force||"",La(n.uniforms||{})),fragment:za,uniforms:l,feedback:{oPos:"aPos",oVel:"aVel"},depthTest:!1,depthWrite:!1,cull:"none"}),c={...e.uniforms,uSize:{value:[.15,0,0,0]},uColorA:{value:[1,1,1,1]},uColorB:{value:[1,1,1,0]},tSprite:{value:null},uSprite:{value:0}},g=Te({vertex:Da,fragment:Ua,uniforms:c,defines:r==="add"?{ADD:1}:{},blend:r,depthWrite:!1,cull:"none"}),m=new Ce(i[0],g);m.pickable=!1,m.order=4;const u={rate:null,lifetime:[1,2],color:"#ffffff",opacity:[1,0],size:[.15,0]};let d=0,v=0,b=0,E=0,A=0,P=0,V=0,G=0;const O={node:m,count:a,material:g,step:f,get rate(){return u.rate??a/l.uLife.value[1]},get busy(){return P},get emitting(){return u.emitting!==!1&&O.rate>0},set(k={}){if(Object.assign(u,k),k.lifetime!==void 0&&(l.uLife.value=xt(k.lifetime,1,2)),k.spread!==void 0||k.radius!==void 0){const D=Qe(u.spread,[0,0,0]);l.uShape.value=[D[0],D[1],D[2],Number(u.radius??0)]}if(k.velocity!==void 0&&(l.uVelocity.value=Qe(k.velocity,[0,2,0])),k.velocitySpread!==void 0&&(l.uVelSpread.value=Qe(k.velocitySpread,[.5,.5,.5])),k.gravity!==void 0&&(l.uGravity.value=Qe(k.gravity,[0,-3,0])),(k.drag!==void 0||k.turbulence!==void 0||k.turbulenceScale!==void 0||k.turbulenceSpeed!==void 0)&&(l.uAir.value=[Number(u.drag??0),Number(u.turbulence??0),Number(u.turbulenceScale??1),Number(u.turbulenceSpeed??1)]),(k.floor!==void 0||k.bounce!==void 0)&&(l.uFloor.value=[u.floor==null?0:1,Number(u.floor??0),Number(u.bounce??.4)]),k.size!==void 0||k.stretch!==void 0){const D=xt(u.size,.15,0);c.uSize.value=[D[0],D[1],Number(u.stretch??0),0]}if(k.color!==void 0||k.opacity!==void 0){const D=Array.isArray(u.color)&&typeof u.color[0]!="number"?u.color:[u.color,u.color],j=xt(u.opacity,1,0),_=pe(D[0]),B=pe(D[1]);c.uColorA.value=[_[0],_[1],_[2],j[0]],c.uColorB.value=[B[0],B[1],B[2],j[1]]}return k.texture!==void 0&&(c.tSprite.value=k.texture||null,c.uSprite.value=k.texture?1:0),k.seed!==void 0&&(G=Math.abs(Math.floor(Number(k.seed)))||0),O},emit(k=a){return b+=Math.max(0,Math.floor(k)),O},update(k,D){D=Math.min(Math.max(D,0),.1);const j=u.emitting===!1?0:O.rate;v+=j*D;let _=Math.floor(v);if(v-=_,_=Math.min(a,_+b),b=0,_>0)P=Math.max(P,l.uLife.value[1]*1.001+.001+D);else if(P<=0)return O;return P-=D,A+=D,l.uEmitter.value=m.world||tn,l.uStep.value=[D,A,(G+ ++V)%16777216,a],l.uSpawn.value=[E,_],E=(E+_)%a,Cn(k,o[d],o[1-d],f),d=1-d,m.geometry=i[d],O},reset(){for(const k of o)k.touch("aPos").touch("aVel");return v=b=E=V=0,P=0,O},dispose(){for(const k of o)k.dispose();for(const k of i)k.dispose()}};return O.set({lifetime:[1,2],size:[.15,0],color:"#ffffff",opacity:[1,0],...n})}var Ba=["emitting","rate","lifetime","spread","radius","velocity","velocitySpread","gravity","drag","turbulence","turbulenceScale","turbulenceSpeed","floor","bounce","size","stretch","color","opacity","texture","seed"];function Ia(e={}){return Pe(()=>{const n=new Ce,a=Je("particles",n,{...e,ref:void 0}),r={};let t=null,o=null;for(const s of Ba)e[s]!==void 0&&te(a,e[s],i=>{r[s]=i,t?.set({[s]:i})},s);return a.__glonAttach=s=>{if(t)return;t=Oa(s.lights,{count:oe(e.count),blend:oe(e.blend),force:oe(e.force),uniforms:e.uniforms,...r}),n.add(t.node);const i=e.ref;typeof i=="function"?i(t):i&&i._type==="signal"?i.set(t):i&&typeof i=="object"&&"current"in i&&(i.current=t),o=s.beforeRender((l,f)=>{t.update(f,l),(t.busy>0||t.emitting)&&(s.later||s.invalidate)(a,t.emitting?"particles are being born":"particles are alive")}),s.invalidate(a,"added")},Re(()=>{o?.(),t?.dispose()}),a},"Particles")}var yt=1<<23,$a=/void\s+main\s*\(\s*\)/,Va=e=>`
uniform sampler2D tGlassBack; uniform sampler2D tGlassDepth; uniform vec2 uGlassPixel; uniform mat4 uGlassView; uniform mat4 uGlassProj; uniform vec4 uGlass; uniform vec3 uGlassTint;
float glassNoise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  glassMain();
  vec4 at = uGlassView * vec4(vW, 1.0), clip = uGlassProj * at;
  vec2 uv = gl_FragCoord.xy * uGlassPixel;
  if (clip.z / clip.w * 0.5 + 0.5 > texture(tGlassDepth, uv).x + 0.00002) discard;        // behind something solid
  vec3 n = normalize((uGlassView * vec4(gl_FrontFacing ? vN : -vN, 0.0)).xyz), v = uGlassProj[3][3] > 0.5 ? vec3(0.0, 0.0, -1.0) : normalize(at.xyz);
  // bent on its way in, gone through the glass, and out again: where that is in the picture
  vec4 way = uGlassProj * vec4(at.xyz + refract(v, n, 1.0 / uGlass.x) * uGlass.y, 1.0);
  vec2 from = way.xy / way.w * 0.5 + 0.5;
  // not what is in front of the glass, nor off the edge of the picture: there it is seen straight through
  if (from.x < 0.0 || from.x > 1.0 || from.y < 0.0 || from.y > 1.0 || texture(tGlassDepth, from).x < clip.z / clip.w * 0.5 + 0.5) from = uv;
  vec3 back = vec3(0.0);
  if (uGlass.z > 0.0) {
    float turn = glassNoise(gl_FragCoord.xy) * 6.2832;
    for (int i = 0; i < 16; i++) { float k = sqrt((float(i) + 0.5) / 16.0), a = turn + float(i) * 2.39996; back += textureLod(tGlassBack, from + vec2(cos(a) * uGlassPixel.x / uGlassPixel.y, sin(a)) * (uGlass.z * k), 0.0).rgb; }
    back /= 16.0;
  } else back = textureLod(tGlassBack, from, 0.0).rgb;
  float f0 = (uGlass.x - 1.0) / (uGlass.x + 1.0), slant = f0 * f0 + (1.0 - f0 * f0) * pow(1.0 - max(dot(n, -v), 0.0), 5.0);
  float own = clamp(${e}.a + (1.0 - ${e}.a) * slant * uGlass.w, 0.0, 1.0);
  ${e} = vec4(mix(back * uGlassTint, ${e}.rgb, own), 1.0);
}
`;function Ga(e,n={}){return e.glass=n&&{ior:1.5,thickness:.5,tint:"#ffffff",frost:0,edge:1,...e.glass||{},...n},e}function ja(){return({renderer:e,scene:n,invalidate:a})=>{const r={tGlassBack:{value:null},tGlassDepth:{value:null},uGlassPixel:{value:[1,1]},uGlassView:{value:null},uGlassProj:{value:null}},t=new WeakMap,o=new Map,s=Se("in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }",{tColor:{value:null}});let i=0;const l=(u,d,v)=>new RegExp("\\b"+d+"\\s+vec3\\s+"+v+"\\b").test(u),f=u=>!!u.glass&&l(u.vertex,"out","vW")&&l(u.vertex,"out","vN"),c=u=>{let d=t.get(u);const v=Object.keys(u.uniforms).length+JSON.stringify(u.defines);if(!d||d.fragment!==u.fragment||d.vertex!==u.vertex||d.as!==v){const E=(/out\s+vec4\s+(\w+)\s*;/.exec(u.fragment)||[0,"o"])[1],A={uGlass:{value:[1.5,.5,0,1]},uGlassTint:{value:[1,1,1]}};t.set(u,d={fragment:u.fragment,vertex:u.vertex,as:v,own:A,mat:Te({vertex:u.vertex,fragment:u.fragment.replace($a,"void glassMain()")+(l(u.fragment,"in","vW")?"":`
in vec3 vW;`)+(l(u.fragment,"in","vN")?"":`
in vec3 vN;`)+Va(E),uniforms:{...u.uniforms,...r,...A},defines:u.defines,blend:null,depthTest:!1,depthWrite:!1,cull:u.cull})})}const b=u.glass;return d.own.uGlass.value=[Math.max(1,Number(b.ior)||1),Number(b.thickness)||0,Math.max(0,Number(b.frost)||0)*.06,Number(b.edge??1)],d.own.uGlassTint.value=pe(b.tint),d.mat},g=u=>{u.layers=u.layers&~yt|1},m=(u,d)=>{if(u.visible!==!1){u.geometry&&u.material&&d(u);for(const v of u.children)m(v,d)}};return{stage:"light",depth:!0,kind:"refraction",rest(){for(const u of o.keys())g(u);o.clear()},setSize(u,d){r.uGlassPixel.value=[1/u,1/d]},render(u,d,v){const b=[],E=[];i++,m(n,A=>{const P=f(A.material);o.has(A)?P&&(o.set(A,i),b.push(A)):P&&A.layers&1&&E.push(A)});for(const[A,P]of o)P!==i&&(o.delete(A),g(A));if(s.uniforms.tColor.value=u,s.render(e,d),b.length){r.tGlassBack.value=u,r.tGlassDepth.value=v.depth,r.uGlassView.value=v.camera.view,r.uGlassProj.value=v.camera.projection;for(const A of b)A._own=A.material,A.material=c(A._own);e.setTarget(d),e.render(n,v.camera,{layers:yt});for(const A of b)A.material=A._own,A._own=void 0}for(const A of E)o.set(A,i),A.layers=A.layers&-2|yt;E.length&&a?.("glass","taken over")},dispose(){this.rest()}}}}var Me=4,Wa=`
uniform vec4 uAreaAt[${Me}];        // the middle of each glowing rectangle · 1: it is lit
uniform vec4 uAreaX[${Me}];         // from its middle to the middle of its right edge
uniform vec4 uAreaY[${Me}];         // and of its top edge
uniform vec4 uAreaLight[${Me}];     // the light its face shows
// one edge, a → b, of a shape on the ball of directions round a point: its part of Lambert's sum
vec3 areaEdge(vec3 a, vec3 b) {
  float x = clamp(dot(a, b), -1.0, 1.0);
  return cross(a, b) * (acos(x) / max(sqrt(1.0 - x * x), 1e-6));
}
// one more corner of what is left of the rectangle above the surface's horizon
void areaPut(vec3 v, inout vec3 first, inout vec3 last, inout float count, inout vec3 sum) {
  vec3 way = normalize(v);
  if (count < 0.5) first = way; else sum += areaEdge(last, way);
  last = way; count += 1.0;
}
vec3 areaLit(vec3 matte, vec3 f0, vec3 N, vec3 P, vec3 V, float a2) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${Me}; i++) {
    if (uAreaAt[i].w < 0.5) continue;
    vec3 X = uAreaX[i].xyz, Y = uAreaY[i].xyz, to = uAreaAt[i].xyz - P, face = cross(X, Y);
    if (dot(face, to) >= 0.0) continue;                                    // behind it: it glows to its front only
    vec3 first = vec3(0.0), last = vec3(0.0), sum = vec3(0.0), a = to - X - Y;
    float count = 0.0, da = dot(N, a);
    for (int k = 1; k <= 4; k++) {
      vec3 b = to + X * (k == 1 || k == 2 ? 1.0 : -1.0) + Y * (k == 2 || k == 3 ? 1.0 : -1.0);
      float db = dot(N, b);
      if (da >= 0.0) areaPut(a, first, last, count, sum);
      if (da * db < 0.0) areaPut(a + (b - a) * (da / (da - db)), first, last, count, sum);       // the edge goes through the horizon: cut there
      a = b; da = db;
    }
    if (count < 2.5) continue;                                             // all of it is below the horizon
    sum += areaEdge(last, first);
    vec3 light = uAreaLight[i].rgb;
    c += matte * light * (abs(dot(sum, N)) * 0.15915494);
    // the shiny part: the point of the rectangle nearest the mirror's ray stands for all of it
    vec3 R = reflect(-V, N), hit = R * length(to);
    float along = dot(R, face);
    if (along < 0.0) hit = R * (dot(to, face) / along);                    // where the ray meets the rectangle's plane
    vec3 L = normalize(to + X * clamp(dot(hit - to, X) / dot(X, X), -1.0, 1.0) + Y * clamp(dot(hit - to, Y) / dot(Y, Y), -1.0, 1.0));
    // the glint is as wide as the surface's own blur and the light's size together
    float size = length(sum) * 0.5, blur = 12.566371 * a2 * max(dot(V, normalize(L + V)), 1e-3);
    c += glint(L, light * (size * blur / (blur + size)), N, V, vec3(0.0), f0, a2);
  }
  return c;
}
`,wt="vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {",_t="c *= open;",Ha=`
  c += areaLit(matte, f0, N, P, V, a2);`,Et=(e,n)=>[e[0]-n[0],e[1]-n[1],e[2]-n[2]],Xa=(e,n)=>[e[1]*n[2]-e[2]*n[1],e[2]*n[0]-e[0]*n[2],e[0]*n[1]-e[1]*n[0]],nn=(e,n)=>e[0]*n[0]+e[1]*n[1]+e[2]*n[2],an=e=>{const n=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/n,e[1]/n,e[2]/n]};function qa(e){const n=e.uniforms,a={};for(const o of["uAreaAt","uAreaX","uAreaY","uAreaLight"])a[o]=n[o]={value:new Float32Array(Me*4)};const r=o=>{!o.fragment||o.fragment.includes("areaLit(")||!o.fragment.includes(wt)||!o.fragment.includes(_t)||(o.fragment=o.fragment.replace(wt,Wa+wt).replace(_t,_t+Ha),o._key=null,Object.assign(o.uniforms,a))},t=e._env;e._env=t?o=>{t(o),r(o)}:r;for(const o of e._lit){const s=o.deref();s&&r(s)}return{boxes:a,slots:new Array(Me).fill(null)}}function Ya(e,n={}){const a=e._area??(e._area=qa(e)),r=a.slots.indexOf(null);if(r<0)throw new Error(`[clarity/gl] areaLight: a set of lights has at most ${Me} area lights. dispose() one first.`);const t={position:[0,3,0],target:[0,0,0],up:[0,1,0],width:1,height:1,color:"#ffffff",intensity:1,on:!0,name:"",off:!1,set(o={}){for(const v in o)o[v]!==void 0&&v in t&&typeof t[v]!="function"&&(t[v]=o[v]);const{boxes:s}=a,i=an(Et(t.target,t.position));let l=Et(t.up,i.map(v=>v*nn(t.up,i)));nn(l,l)<1e-8&&(l=Et([0,0,1],i.map(v=>v*i[2]))),l=an(l);const f=Xa(l,i),c=Number(t.width)/2,g=Number(t.height)/2,m=pe(t.color),u=Number(t.intensity),d=t.on&&!t.off&&u>0&&c>0&&g>0;return s.uAreaAt.value.set([t.position[0],t.position[1],t.position[2],d?1:0],r*4),s.uAreaX.value.set([f[0]*c,f[1]*c,f[2]*c,0],r*4),s.uAreaY.value.set([l[0]*g,l[1]*g,l[2]*g,0],r*4),s.uAreaLight.value.set([m[0]*u,m[1]*u,m[2]*u,0],r*4),t},corners(){const o=a.boxes.uAreaAt.value,s=a.boxes.uAreaX.value,i=a.boxes.uAreaY.value,l=r*4;return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([f,c])=>[0,1,2].map(g=>o[l+g]+f*s[l+g]+c*i[l+g]))},dispose(){a.slots[r]===t&&(a.slots[r]=null,a.boxes.uAreaAt.value[r*4+3]=0)}};return a.slots[r]=t,t.set(n)}function rn(e={}){return Pe(()=>{const n=mt("arealight",new Ce);let a=null,r=null;const t=["position","target","up","width","height","color","intensity","on","name"],o=()=>{const s={};for(const i of t){const l=oe(e[i]);l!=null&&(s[i]=l)}return s};for(const s of t)te(n,e[s],i=>{a&&i!=null&&(a.set({[s]:i}),r.invalidate("an area light"))});return n.__glonAttach=s=>{if(a)return;r=s,a=Ya(s.lights,o());const i=fe(e.shadows);if(i){const l=s._areaCast??(s._areaCast=[]);l.length||s.beforeRender((f,c)=>{if(l.length){let g=n.__glnode;for(;g.parent;)g=g.parent;i(s.lights,c,g,{which:l,size:l.size})}}),l.push(a),l.size=Math.max(l.size||0,Number(oe(e.mapSize))||512)}s.invalidate("an area light")},Re(()=>{const s=r?._areaCast,i=s?s.indexOf(a):-1;i>=0&&s.splice(i,1),a?.dispose(),r?.invalidate("an area light")}),n},"AreaLight")}var Ka={x:{neg:["ArrowLeft","KeyA"],pos:["ArrowRight","KeyD"],pad:0,stick:"x",tilt:"x"},y:{neg:["ArrowUp","KeyW"],pos:["ArrowDown","KeyS"],pad:1,stick:"y",tilt:"y"}},Za=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"],Ja=.15,Xe=e=>e<-1?-1:e>1?1:e,on=e=>Math.abs(e)<Ja?0:e;function _e(e){return typeof e!="string"||!e?e:e===" "?"Space":/^[a-z]$/i.test(e)?"Key"+e.toUpperCase():/^[0-9]$/.test(e)?"Digit"+e:e}function Qa(e={}){const n=e.target??(typeof window<"u"?window:null),a=new Set(e.preventDefault===!1?[]:e.preventDefault??Za),r={...Ka,...e.axes??{}},t=new Map,o=new Map,s=x=>{let M=t.get(x);return M||(M=he(!1),t.set(x,M)),M},i=he({x:0,y:0,active:!1}),l=he({x:0,y:0,down:!1,type:"mouse"}),f=he([]),c=he([]),g=he({active:!1,scale:1,rotation:0,x:0,y:0}),m=he({x:0,y:0,active:!1}),u=[];let d=!1;const v=(x,M,R,U)=>{!x||!x.addEventListener||(x.addEventListener(M,R,U),u.push(()=>x.removeEventListener(M,R,U)))},b=x=>{const M=x.target;if(!M||M===n)return!1;const R=M.tagName;return R==="INPUT"||R==="TEXTAREA"||R==="SELECT"||M.isContentEditable},E=new Set;let A=!1;const P=(x,...M)=>{for(const R of[...E])R(x,...M)},V=(x,M,R)=>{const U=M?s(x):t.get(x);if(!U||U.peek()===M)return;U.set(M),P("key",x,M?1:0);const H=M&&o.get(x);if(H)for(const X of[...H])try{X(R)}catch(J){console.error("[Clarity input]",J)}},G=x=>{l.set(x),P("pointer",x)},O=x=>{i.set(x),P("stick",x)},k=x=>{f.set(x),P("pads",x)},D=x=>{m.set(x),P("tilt",x)};let j=null;const _=x=>{if(c.set(x),P("touches",x),x.length<2){j=null,g.peek().active&&g.set({active:!1,scale:1,rotation:0,x:0,y:0});return}const M=x[0],R=x[1],U=R.px-M.px,H=R.py-M.py,X=Math.hypot(U,H)||1,J=Math.atan2(H,U);(!j||j.a!==M.id||j.b!==R.id)&&(j={a:M.id,b:R.id,dist:X,angle:J});let h=J-j.angle;h>Math.PI?h-=Math.PI*2:h<-Math.PI&&(h+=Math.PI*2),g.set({active:!0,scale:X/j.dist,rotation:h,x:(M.x+R.x)/2,y:(M.y+R.y)/2})};v(n,"keydown",x=>{if(A||b(x))return;const M=x.code||_e(x.key);a.has(M)&&x.preventDefault?.(),V(M,!0,x)}),v(n,"keyup",x=>{A||V(x.code||_e(x.key),!1,x)});const B=()=>{for(const x of t.keys())V(x,!1)};v(typeof window<"u"?window:null,"blur",()=>{A||B()});const q=n&&n.getBoundingClientRect?n:null,Y=(x,M)=>{const R=q?q.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},U=R.width?(x.clientX-R.left)/R.width*2-1:0,H=R.height?(x.clientY-R.top)/R.height*2-1:0;A||G({x:Xe(U),y:Xe(H),down:M,type:x.pointerType||"mouse"})},I=(x,M)=>{if(A)return;const R=c.peek(),U=R.findIndex(w=>w.id===x.pointerId);if(!M){U>=0&&_(R.filter(w=>w.id!==x.pointerId));return}const H=q?q.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},X=x.clientX-H.left,J=x.clientY-H.top,h={id:x.pointerId??0,x:Xe(H.width?X/H.width*2-1:0),y:Xe(H.height?J/H.height*2-1:0),px:X,py:J,type:x.pointerType||"mouse"};U<0?_([...R,h]):(R[U].px!==X||R[U].py!==J)&&_(R.map((w,L)=>L===U?h:w))};v(n,"pointermove",x=>{Y(x,l.peek().down),c.peek().length&&I(x,c.peek().some(M=>M.id===x.pointerId))}),v(n,"pointerdown",x=>{Y(x,!0),I(x,!0)}),v(n,"pointerup",x=>{Y(x,!1),I(x,!1)}),v(n,"pointercancel",x=>I(x,!1));const ue=typeof navigator<"u"&&typeof navigator.getGamepads=="function";let K=null;const de=()=>{const x=[...navigator.getGamepads()].filter(Boolean).map(U=>({index:U.index,id:U.id,axes:[...U.axes],buttons:U.buttons.map(H=>typeof H=="object"?H.pressed:!!H)})),M=f.peek();if(!x.length&&!M.length)return;!(x.length===M.length&&x.every((U,H)=>U.axes.every((X,J)=>Math.abs(X-(M[H]?.axes[J]??0))<.001)&&U.buttons.every((X,J)=>X===M[H]?.buttons[J])))&&!A&&k(x)},ee=()=>{!K&&!d&&(K=Xt(de,{priority:-100}))};if(e.gamepad!==!1&&ue){try{[...navigator.getGamepads()].some(Boolean)&&ee()}catch{}v(typeof window<"u"?window:null,"gamepadconnected",ee),v(typeof window<"u"?window:null,"gamepaddisconnected",()=>{[...navigator.getGamepads()].some(Boolean)||(k([]),K?.(),K=null)}),u.push(()=>{K?.(),K=null})}const Z=new Map,ne=new Map,re={key(x){const M=_e(x);let R=Z.get(M);if(!R){const U=s(M);R=De(()=>U.get()),Z.set(M,R)}return R},isDown(x){return s(_e(x)).peek()},onPress(x,M){const R=_e(x);let U=o.get(R);U||(U=new Set,o.set(R,U)),U.add(M);const H=()=>U.delete(M);return nt()&&Re(H),H},axis(x){let M=ne.get(x);if(M)return M;const R=r[x];if(!R)throw new Error(`[Clarity input] unknown axis "${x}" — define it via createInput({ axes })`);const U=(R.neg??[]).map(X=>s(_e(X))),H=(R.pos??[]).map(X=>s(_e(X)));return M=De(()=>{let X=0;if(U.some(J=>J.get())&&(X-=1),H.some(J=>J.get())&&(X+=1),R.pad!=null)for(const J of f.get()){const h=on(J.axes[R.pad]??0);if(h){X+=h;break}}if(R.stick){const J=i.get();J.active&&(X+=J[R.stick])}if(R.tilt){const J=m.get();J.active&&(X+=on(J[R.tilt]))}return Xe(X)}),ne.set(x,M),M},pointer:l,gamepads:f,stick:i,touches:c,pinch:g,tilt:m,joystick(x,{radius:M}={}){if(!x||!x.addEventListener)return()=>{};let R=null,U=0,H=0,X=M??40;const J=[],h=(p,y,S)=>{p.addEventListener(y,S),J.push(()=>p.removeEventListener(y,S))},w=p=>{if(R!==p.pointerId)return;const y=(p.clientX-U)/X,S=(p.clientY-H)/X,N=Math.hypot(y,S),T=N>1?1/N:1;A||O({x:y*T,y:S*T,active:!0}),p.preventDefault?.()},L=p=>{R===p.pointerId&&(R=null,A||O({x:0,y:0,active:!1}))};h(x,"pointerdown",p=>{const y=x.getBoundingClientRect();U=y.left+y.width/2,H=y.top+y.height/2,M==null&&(X=Math.max(20,Math.min(y.width,y.height)/2)),R=p.pointerId,x.setPointerCapture?.(p.pointerId),w(p)}),h(x,"pointermove",w),h(x,"pointerup",L),h(x,"pointercancel",L),x.style&&(x.style.touchAction="none");const F=()=>{J.forEach(p=>p()),J.length=0,O({x:0,y:0,active:!1})};return u.push(F),F},releaseAll:B,press(x){V(_e(x),!0)},release(x){V(_e(x),!1)},listen(x){return E.add(x),()=>E.delete(x)},feed(x,M,R){x==="key"?V(_e(M),!!R):x==="pointer"?G(M):x==="stick"?O(M):x==="pads"?k(M):x==="touches"?_(M):x==="tilt"&&D(M)},mute(x=!0){A=!!x},get muted(){return A},dispose(){if(!d){d=!0;for(const x of u.splice(0))try{x()}catch{}B(),c.peek().length&&_([]),o.clear()}}};return nt()&&Re(re.dispose),re}function sn(e=1){let n=ln(e);const a=()=>{n=n+1831565813|0;let r=Math.imul(n^n>>>15,1|n);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296};return a.seed=e,a.range=(r,t)=>r+(t-r)*a(),a.int=(r,t)=>t===void 0?Math.floor(a()*r):r+Math.floor(a()*(t-r+1)),a.chance=(r=.5)=>a()<r,a.sign=()=>a()<.5?-1:1,a.pick=r=>r[Math.floor(a()*r.length)],a.shuffle=r=>{for(let t=r.length-1;t>0;t--){const o=Math.floor(a()*(t+1)),s=r[t];r[t]=r[o],r[o]=s}return r},a.fork=(r="")=>sn(ln(String(e)+"/"+r)),Object.defineProperty(a,"state",{get:()=>n,set:r=>{n=r|0},enumerable:!0}),a}function ln(e){const n=String(e);let a=2166136261;for(let r=0;r<n.length;r++)a^=n.charCodeAt(r),a=Math.imul(a,16777619);return a^=a>>>16,a=Math.imul(a,2246822507),a^=a>>>13,a=Math.imul(a,3266489909),a^=a>>>16,a|0}var er="*",tr="clarity-devtools",nr="clarity-devtools-ext";function cn(e,n){try{window.postMessage({source:tr,type:e,payload:n},er)}catch{}}function ar(){if(typeof window>"u")return()=>{};function e(n){if(n.data?.source!==nr)return;const{type:a,payload:r}=n.data;a==="get:snapshot"&&un(),a==="inspect"&&rr(r?.id),a==="set:signal"&&or(r?.id,r?.value)}return window.addEventListener("message",e),()=>window.removeEventListener("message",e)}function un(){cn("snapshot",{scenes:hn(),components:[...Ee.values()].map(e=>({id:e.id,name:e.name,renderCount:e.renderCount,signals:[...e.signals].map(n=>{const a=Ne.get(n);return a?{id:n,label:a.label,value:fn(a.sig)}:null}).filter(Boolean)})),signals:[...Ne.values()].map(e=>({id:e.id,label:e.label,value:fn(e.sig)}))})}function rr(e){const n=Ee.get(e);if(!n?.element)return;const a=n.element,r=a.style.outline;a.style.outline="2px solid #7c3aed",setTimeout(()=>{a.style.outline=r},2e3)}function or(e,n){const a=Ne.get(e);if(a?.sig?.set)try{const r=JSON.parse(n);a.sig.set(r)}catch{a.sig.set(n)}}function fn(e){try{return JSON.stringify(e?.peek?.()??e?.get?.())}catch{return"null"}}var Ee=new Map,Ne=new Map,et=[];function ir(){et.length=0;for(const e of Ee.values())e.renderTimes=[];for(const e of Ne.values())e.updateCount=0;be()}var ge=new Map;function St(){if(!(typeof document>"u")){for(const e of document.querySelectorAll(".clarity-scene")){const n=e.__glscene;if(!n||ge.has(n))continue;const a={el:e,frames:[],stop:null,tools:null,asked:!1,missing:!1,compare:null,result:null,run:null,progress:null,error:"",stamp:0};typeof n.watch=="function"&&(a.stop=n.watch(r=>{a.frames.push(r),a.frames.length>600&&a.frames.splice(0,300)})),ge.set(n,a)}for(const[e,n]of ge)n.el.isConnected||(n.stop?.(),n.run?.cancel(),ge.delete(e))}}function sr(){Tt();for(const e of ge.values())e.stop?.();ge.clear()}var tt=null;function lr(e,n){if(!n.asked){if(n.asked=!0,!tt&&typeof e.inspect!="function"){n.missing="old";return}Promise.resolve().then(()=>tt?tt(e):e.inspect()).then(a=>{a?n.tools=a:n.missing="build",be()},()=>{n.missing="build",be()})}}function Tt(){for(const e of ge.values())if(e.run?.cancel(),e.run=null,e.progress=null,!!e.tools)try{e.tools.clear(),e.tools.release()}catch{}}var kt=e=>[...ge][e-1]||[];function cr(e,n){const[a,r]=kt(e);if(!r||!r.tools)return null;const t=r.tools,o=t.parts().find(d=>d.id===n);if(!o||!o.can)return null;t.hold();const s=Math.min(320,a.canvas.width||320),i=Math.max(1,Math.round(s*(a.canvas.height||180)/(a.canvas.width||320))),l=()=>{t.draw();const d=document.createElement("canvas");d.width=s,d.height=i;const v=d.getContext("2d",{willReadFrequently:!0});return v.drawImage(a.canvas,0,0,s,i),{url:d.toDataURL("image/png"),data:v.getImageData(0,0,s,i).data}};t.set(n,!0),t.draw();const f=l();t.set(n,!1),t.draw();const c=l();t.set(n,o.on),t.draw();let g=0,m=0,u=0;for(let d=0;d<f.data.length;d+=4){const v=Math.max(Math.abs(f.data[d]-c.data[d]),Math.abs(f.data[d+1]-c.data[d+1]),Math.abs(f.data[d+2]-c.data[d+2]));v>m&&(m=v),v>8&&g++,u|=f.data[d+3]|c.data[d+3]}return r.compare={id:n,label:o.label,with:f.url,without:c.url,width:s,height:i,ratio:g/(s*i),most:m,blank:!u,stamp:++r.stamp},be(),r.compare}function ur(e,n,a={}){const[,r]=kt(e);if(!r||!r.tools)return Promise.resolve(null);for(const s of ge.values())s.run&&(s.run.cancel(),s.run=null,s.progress=null);r.error="",r.result=null,r.progress={done:0,of:0};let t=0;const o=r.tools.measure(n,{...a,onProgress:s=>{r.progress=s;const i=Date.now();i-t>200&&(t=i,be())}});return r.run=o,be(),o.done.then(s=>(r.run===o&&(r.run=null,r.progress=null),s&&(r.result={...s,stamp:++r.stamp}),be(),s),s=>(r.run===o&&(r.run=null,r.progress=null),r.error=String(s&&s.message||s),be(),null))}function fr(e){const[,n]=kt(e);return n?{get ready(){return!!n.tools},set:(a,r)=>{const t=n.tools?.set(a,r)??!1;return be(),t},clear:()=>{const a=n.tools?.clear()??0;return be(),a},hold:()=>{const a=n.tools?.hold()??null;return be(),a},release:()=>{const a=n.tools?.release()??!1;return be(),a},compare:a=>cr(e,a),measure:(a,r)=>ur(e,a,r),cancel:()=>{n.run?.cancel()}}:null}var xe=e=>e==null?"—":e>=10?e.toFixed(1):e>=1?e.toFixed(2):e.toFixed(3),dn=e=>(e>0?"+":e<0?"−":"")+xe(Math.abs(e));function dr(e){const n=[],a=(f,c,g,m,u)=>n.push({name:f,what:c,on:g?`${xe(g.median)} ms (p95 ${xe(g.p95)}, ${g.n} pictures)`:"no reading",off:m?`${xe(m.median)} ms (p95 ${xe(m.p95)}, ${m.n} pictures)`:"no reading",difference:u?`${dn(u.ms)} ms${u.real?"":`, inside the noise (±${xe(u.band)} ms)`}`:"—",real:!!(u&&u.real)});e.clock.gpu&&a("GPU time",`the GPU's own clock (${e.clock.gpu})`,e.on.gpu,e.off.gpu,e.difference.gpu),a("CPU time, issuing the picture","performance.now() around the draw: the commands are handed to the GPU, not yet drawn",e.on.cpu,e.off.cpu,e.difference.cpu),e.clock.interval&&a("Frame interval","between the browser's frames: the whole page, and never less than the display's beat",e.on.interval,e.off.interval,e.difference.interval);const r=e.on.lost+e.off.lost,t=e.part.label,o=e.clock.gpu?e.difference.gpu:e.difference.cpu,s=e.clock.gpu?"GPU time":"CPU time issuing the picture";let i;o?o.real?o.ms>0?i=`${t} costs about ${xe(o.ms)} ms of ${s} a picture here (${xe(e.on[e.clock.gpu?"gpu":"cpu"].median)} ms with it, ${xe(e.off[e.clock.gpu?"gpu":"cpu"].median)} ms without).`:i=`With ${t} on, a picture took ${xe(-o.ms)} ms less of ${s} than without it. That is outside the noise, and it is not a cost.`:i=`No difference outside the noise: ${dn(o.ms)} ms of ${s}, where chance alone moves the two medians by up to ${xe(o.band)} ms. From this nothing can be said about what ${t} costs.`:i="There were not enough readings to say anything.",e.clock.gpu||(i+=` This is the page's time, not the GPU's: ${e.clock.why}.`);const l=`${e.backend==="webgpu"?"WebGPU":"WebGL2"}${e.device?" on "+e.device:""} · ${e.width}×${e.height}${e.quality?" · quality "+e.quality:""} · ${e.moving?`a moving sequence: ${e.frames} steps, each drawn with it and without it`:`one held moment, ${e.frames} pictures each`} after ${e.warmup} to warm up · GPU time: ${e.clock.gpu?`the GPU's own clock (${e.clock.gpu})`:"not measured here"} · CPU time: ${e.clock.cpu}${e.clock.interval?" · frame interval: "+e.clock.interval:""}`;return{rows:n,verdict:i,where:l,lost:r?`${r} reading${r===1?"":"s"} of the GPU's clock ${r===1?"was":"were"} left out: the GPU said its clock had been disturbed`:""}}function hn(e=typeof performance<"u"?performance.now():Date.now()){return St(),[...ge].map(([n,a],r)=>{let t=null,o=null;if(a.tools)try{t=a.tools.parts(),o=a.tools.held}catch{t=null}const s=a.frames.filter(f=>e-f.time<=1e3),i=a.frames[a.frames.length-1]||null,l=new Map;for(const f of s)for(const c of f.why){const g=c.replace(/ ×\d+$/,"");l.set(g,(l.get(g)||0)+1)}return{index:r+1,name:n.name||"",label:n.canvas?.getAttribute?.("aria-label")||"",tools:a.tools?"ready":a.missing==="old"?"none":a.missing?"left-out":a.asked?"coming":"unasked",parts:t,held:o,shared:ge.size,measuring:!!a.run,progress:a.progress,compare:a.compare,result:a.result,error:a.error,backend:n.backend??null,width:n.canvas?.width??0,height:n.canvas?.height??0,renders:n.renders??0,watching:!!a.stop,perSecond:s.length,restFor:i?Math.max(0,e-i.time):null,last:i?{frame:i.frame,why:[...i.why],calls:i.calls,triangles:i.triangles,culled:i.culled}:null,reasons:[...l].sort((f,c)=>c[1]-f[1]).slice(0,8).map(([f,c])=>({why:f,frames:c}))}})}var ye=null;function be(){ye?.refresh()}function hr({open:e=!1,position:n="br",container:a,inspect:r}={}){if(typeof document>"u")return{dispose:()=>{}};if(ye)return console.warn("[Clarity DevTools] Already initialised. Call dispose() first to re-init."),{dispose:()=>ye?.dispose()};const t=a??document.body;tt=typeof r=="function"?r:null,ye=new pr({open:e,position:n}),t.appendChild(ye.el),ye.refresh();function o(f){(f.ctrlKey||f.metaKey)&&f.shiftKey&&f.key==="D"&&(f.preventDefault(),ye?.toggle())}window.addEventListener("keydown",o);const s=ar();St();const i=setInterval(()=>{St(),ye?.showing("3d")&&ye.refresh()},500);cn("init",{version:"0.2.0"}),un();function l(){window.removeEventListener("keydown",o),s(),clearInterval(i),sr(),ye?.dispose(),ye=null}return{dispose:l}}var pr=class{constructor({open:e,position:n}){this._open=he(e),this._tab=he("components"),this._disposed=!1,this.el=document.createElement("div"),this.el.setAttribute("data-clarity-devtools",""),Object.assign(this.el.style,mr(n));const a=this.el.attachShadow({mode:"open"}),r=document.createElement("style");r.textContent=gr,a.appendChild(r),this._wrapper=document.createElement("div"),this._wrapper.className="panel",a.appendChild(this._wrapper),this._buildShell(),this._stopEffect=Ue(()=>{this._wrapper.dataset.open=String(this._open.get())}),this._aiUnsub=kn(()=>{!this._disposed&&this._tab.get()==="ai"&&this._renderBody()})}toggle(){this._open.update(e=>!e),this._open.peek()||Tt()}refresh(){this._disposed||this._renderBody()}showing(e){return!this._disposed&&this._open.peek()&&this._tab.peek()===e}dispose(){this._disposed=!0,this._stopEffect?.(),this._aiUnsub?.(),this.el.remove()}_buildShell(){const e=document.createElement("button");e.className="toggle-btn",e.title="Clarity DevTools (Ctrl+Shift+D)",e.textContent="⚡",e.addEventListener("click",()=>this.toggle()),this._wrapper.appendChild(e),this._body=document.createElement("div"),this._body.className="body",this._wrapper.appendChild(this._body);const n=document.createElement("div");n.className="header",n.innerHTML=`
      <span class="title">Clarity DevTools</span>
      <span class="tabs">
        <button data-tab="components">Components</button>
        <button data-tab="signals">Signals</button>
        <button data-tab="perf">Perf</button>
        <button data-tab="ai">AI</button>
        <button data-tab="3d">3D</button>
      </span>
      <button class="close-btn" title="Close">✕</button>
    `,n.querySelector(".close-btn").addEventListener("click",()=>this.toggle()),n.querySelectorAll("[data-tab]").forEach(a=>{a.addEventListener("click",()=>{this._tab.peek()==="3d"&&a.dataset.tab!=="3d"&&Tt(),this._tab.set(a.dataset.tab),this._renderBody()})}),this._body.appendChild(n),this._content=document.createElement("div"),this._content.className="content",this._body.appendChild(this._content)}_renderBody(){if(!this._content)return;const e=this._tab.get();e!=="3d"&&(this._content.innerHTML="",this._3d=null),this._body.querySelectorAll("[data-tab]").forEach(n=>{n.classList.toggle("active",n.dataset.tab===e)}),e==="components"?this._renderComponents():e==="signals"?this._renderSignals():e==="perf"?this._renderPerf():e==="ai"?this._renderAI():e==="3d"&&this._render3D()}_render3D(){for(const[s,i]of ge)lr(s,i);const e=hn(),n=JSON.stringify([this._moving,e.map(s=>[s.index,s.name,s.backend,s.watching,s.tools,s.held&&s.held.ours,s.measuring,s.shared,s.error,s.parts&&s.parts.map(i=>[i.id,i.label,i.on,i.can]),s.compare&&s.compare.stamp,s.result&&s.result.stamp])]);if(this._3d&&this._3d.sig===n&&this._3d.root.isConnected){for(const s of this._3d.live)s(e);return}const a=document.createElement("div"),r=[],t=(s,i,l,f=a)=>{const c=document.createElement(s);return i&&(c.className=i),l!=null&&(c.textContent=l),f.appendChild(c),c},o=(s,i,l,f=!1)=>{const c=t("button","part-btn",s,l);return c.type="button",c.disabled=f,c.addEventListener("click",i),c};if(this._3d={sig:n,root:a,live:r},e.length===0){t("div","empty","No <Scene> on this page. Scenes of @clarity-js/gl show here: why each picture was drawn, and whether the scene is at rest."),this._content.replaceChildren(a);return}for(const s of e){const i=s.index,l=_=>_.find(B=>B.index===i),f=()=>fr(i),c=_=>{r.push(B=>{const q=l(B);q&&_(q)}),_(s)},g=(_,B)=>{const q=t("div","perf-stat");t("span","stat-label",_,q);const Y=t("span","stat-value","",q);c(I=>{Y.textContent=B(I)})},m=t("p","section-label");if(c(_=>{m.textContent=`Scene ${_.index}${_.name?` · "${_.name}"`:""}${_.label?" · "+_.label:""} · ${_.backend??"not started"} · ${_.width}×${_.height}`}),!s.watching){t("div","empty","This scene does not say why it draws: it needs @clarity-js/gl 1.0 or later.");continue}g("Now",_=>_.perSecond>0?`${_.perSecond} picture${_.perSecond===1?"":"s"} in the last second`:_.restFor==null?"nothing drawn since the panel opened":`at rest for ${(_.restFor/1e3).toFixed(1)} s`),g("Pictures drawn",_=>String(_.renders)),g("Last picture",_=>_.last?`#${_.last.frame}: ${_.last.calls} draw call${_.last.calls===1?"":"s"}, ${Math.round(_.last.triangles).toLocaleString("en")} triangles${_.last.culled?", "+_.last.culled+" off the screen and not drawn":""}`:"none yet");const u=t("p","section-label","Why it was drawn"),d=t("ul","list"),v=t("p","section-label"),b=t("ul","list");if(c(_=>{if(u.hidden=d.hidden=!_.last,d.replaceChildren(),_.last)for(const B of _.last.why.length?_.last.why:["nobody asked: a picture drawn by the frame loop"])t("li","scene-why",B,d);v.hidden=b.hidden=!_.reasons.length,v.textContent=`Who asked in the last second (${_.perSecond} picture${_.perSecond===1?"":"s"})`,b.replaceChildren();for(const B of _.reasons)t("li","scene-why",`${B.frames}× ${B.why}`,b)}),t("p","section-label","Effects and lights"),s.tools==="none"){t("div","part-note","This scene has no switches to offer: effects and lights are listed from @clarity-js/gl 1.2 on.");continue}if(s.tools==="left-out"){t("div","part-note","This page is a build, and a build leaves the switches out. On the dev server they are here. To have them in a build too: initDevtools({ inspect: inspectScene }), with inspectScene from @clarity-js/gl.");continue}if(s.tools!=="ready"||!s.parts){t("div","part-note","Asking the scene what it draws with…");continue}const E=s.measuring,A=t("div","part-hold"),P=s.shared>1?`all ${s.shared} scenes of this page and every frame() callback share one clock`:"the clock is the page's: every frame() callback waits";s.held?(t("span","part-text",s.held.ours?`This moment is held. Time stands still for the whole page: ${P}.`:`This moment is held. The page had its clock paused already (${P}): it stays paused when this is let go.`,A),o(s.held.ours?"Let time run":"Let go",()=>f().release(),A,E)):(t("span","part-text",`Hold a moment to look at it with a part and without it. Time stops for the whole page: ${P}.`,A),o("Hold this moment",()=>f().hold(),A,E));const V=t("ul","list");for(const _ of s.parts){const B=t("li","item part"+(_.on?"":" part-off"),null,V),q=t("label","part-name",null,B),Y=t("input",null,null,q);Y.type="checkbox",Y.checked=_.on,Y.disabled=!_.can||E,Y.addEventListener("change",()=>f().set(_.id,Y.checked)),t("span",null,_.label,q);const I=t("span","item-meta","",B);c(ue=>{const K=ue.parts&&ue.parts.find(de=>de.id===_.id);K&&(I.textContent=[K.detail,K.on?"":"off here",K.idle].filter(Boolean).join(" · "))}),_.can?(o("Compare",()=>f().compare(_.id),B,E).title="This moment with it and without it, side by side",o("Cost",()=>f().measure(_.id,{moving:!!this._moving}),B,E).title="Draw the same pictures with it and without it, and time them"):t("div","part-why",_.why,B)}const G=t("div","part-hold"),O=t("label","part-text",null,G),k=t("input",null,null,O);if(k.type="checkbox",k.checked=!!this._moving,k.disabled=E,k.addEventListener("change",()=>{this._moving=k.checked,this._renderBody()}),t("span",null," Cost over a moving sequence: the game is stepped, and every step is drawn with the part and without it",O),s.parts.some(_=>!_.on)&&o("Let all go",()=>f().clear(),G,E),E){const _=t("div","part-hold"),B=t("span","part-text","",_);c(q=>{B.textContent=q.progress&&q.progress.of?`Measuring: ${q.progress.done} of ${q.progress.of} pictures…`:"Measuring…"}),o("Cancel",()=>f().cancel(),_)}s.error&&t("div","part-why",s.error);const D=s.compare;if(D){t("p","section-label",`The same moment, with ${D.label} and without`);const _=t("div","pair");for(const[B,q]of[[D.with,`with ${D.label}`],[D.without,`without ${D.label}`]]){const Y=t("figure",null,null,_),I=t("img",null,null,Y);I.src=B,I.alt=q,I.width=D.width,I.height=D.height,t("figcaption",null,q,Y)}t("div","part-note",D.blank?"This browser handed back an empty picture of the canvas, so the two cannot be shown or compared here. The switch itself works: look at the scene.":D.most===0?`The two pictures are the same: ${D.label} adds nothing to this moment.`:`${(D.ratio*100).toFixed(1)} % of the picture changes by more than 8 of 255; the largest change in a channel is ${D.most}.`)}const j=s.result;if(j){const _=dr(j);t("p","section-label",`What ${j.part.label} costs`);const B=t("table","cost"),q=t("tr",null,null,B);for(const Y of["","with it","without it","with − without"])t("th",null,Y,q);for(const Y of _.rows){const I=t("tr",null,null,B);t("td",null,Y.name,I).title=Y.what,t("td",null,Y.on,I),t("td",null,Y.off,I),t("td",Y.real?"cost-real":"cost-noise",Y.difference,I)}t("div","part-note",_.verdict),t("div","part-note",_.where+"."),_.lost&&t("div","part-note",_.lost+".")}}this._content.replaceChildren(a)}_renderAI(){const e=(()=>{try{return _n()}catch{return[]}})(),n=document.createElement("div");if(e.length===0){const o=document.createElement("p");o.className="empty",o.innerHTML="No AI contracts on screen.<br>Declare <code>ai:readable</code> / <code>ai:actionable</code> / <code>ai:forbidden</code> in a component.",n.appendChild(o)}else{const o=document.createElement("ul");o.className="list";for(const s of e){const i=Object.keys(s.readable??{}),l=Object.keys(s.actionable??{}),f=s.forbidden??[],c=document.createElement("li");c.className="item ai-item",c.innerHTML=`
          <div class="ai-row">
            <span class="item-icon">🤖</span>
            <span class="item-label">${me(s.component??"Component")}</span>
          </div>
          <div class="ai-perms">
            <span class="perm perm-read"  title="ai:readable">👁 ${i.map(me).join(", ")||"—"}</span>
            <span class="perm perm-act"   title="ai:actionable">⚡ ${l.map(me).join(", ")||"—"}</span>
            <span class="perm perm-forbid" title="ai:forbidden">🚫 ${f.map(me).join(", ")||"—"}</span>
          </div>`,o.appendChild(c)}n.appendChild(o)}const a=(()=>{try{return Sn()}catch{return[]}})(),r=document.createElement("div");r.className="ai-feed";const t=a.slice(-12).reverse();if(r.innerHTML=`<div class="ai-feed-head">Audit feed <span class="item-meta">${a.length} total</span></div>`,t.length===0)r.innerHTML+='<p class="empty">No AI activity yet.</p>';else{const o=[];for(const i of t)if(o.push(i),i.type==="batch"&&Array.isArray(i.children))for(const l of i.children)o.push({...l,_child:!0});const s=o.map(i=>{const l=String(i.type??""),f=l.startsWith("forbidden")?"evt-forbid":l==="act"?"evt-act":l==="batch"?"evt-batch":"evt-read",c=i.field??i.action??"";return`<div class="ai-evt ${f}${i._child?" ai-evt-child":""}">
          <span class="evt-type">${me(l)}</span>
          <span class="evt-target">${me(i.component??"")}${c?"."+me(c):""}</span>
        </div>`}).join("");r.innerHTML+=s}n.appendChild(r),this._content.appendChild(n)}_renderComponents(){if(Ee.size===0){this._content.innerHTML='<p class="empty">No components registered.<br>Import <code>clarity-js/devtools</code> and call <code>initDevtools()</code>.</p>';return}const e=document.createElement("ul");e.className="list";for(const[,n]of Ee){const a=document.createElement("li");a.className="item",a.innerHTML=`
        <span class="item-icon">🧩</span>
        <span class="item-label">${me(n.name)}</span>
        <span class="item-meta">${n.signals.size} signals · ${n.renderCount} renders</span>
      `,e.appendChild(a)}this._content.appendChild(e)}_renderSignals(){if(Ne.size===0){this._content.innerHTML='<p class="empty">No signals tracked yet.</p>';return}const e=document.createElement("ul");e.className="list";for(const[,n]of Ne){let a;try{const t=n.sig.peek();a=vr(t)}catch{a="<error>"}const r=document.createElement("li");r.className="item",r.innerHTML=`
        <span class="item-icon">⚡</span>
        <span class="item-label">${me(n.label)}</span>
        <span class="item-value">${me(a)}</span>
      `,e.appendChild(r)}this._content.appendChild(e)}_renderPerf(){const e=[...Ee.values()].reduce((i,l)=>i+l.renderCount,0),n=[...Ne.values()].reduce((i,l)=>i+l.updateCount,0),a=[...Ee.values()].some(i=>i.renderTimes.length>0),r=document.createElement("div");r.innerHTML=`
      <div class="perf-stat">
        <span class="stat-label">Total renders</span>
        <span class="stat-value">${e}</span>
      </div>
      <div class="perf-stat">
        <span class="stat-label">Signal updates</span>
        <span class="stat-value">${n}</span>
      </div>
      <div class="perf-stat">
        <span class="stat-label">Components tracked</span>
        <span class="stat-value">${Ee.size}</span>
      </div>
    `;const t=document.createElement("button");t.className="perf-clear-btn",t.textContent="🗑 Clear perf data",t.addEventListener("click",()=>{ir(),this._renderBody()}),r.appendChild(t);const o=[...Ee.values()].sort((i,l)=>l.renderCount-i.renderCount).slice(0,10);if(o.length>0){const i=document.createElement("p");i.className="section-label",i.textContent=a?"Render counts + avg time (ms)":"Most-rendered components",r.appendChild(i);const l=document.createElement("ul");l.className="list";const f=o[0].renderCount||1;for(const c of o){const g=Math.round(c.renderCount/f*100),m=c.renderTimes.length>0?(c.renderTimes.reduce((b,E)=>b+E,0)/c.renderTimes.length).toFixed(2):null,u=c.renderTimes.length>0?Math.max(...c.renderTimes).toFixed(2):null;let d="#a6e3a1";m!==null&&(m>=16?d="#f38ba8":m>=4&&(d="#f9e2af"));const v=document.createElement("li");v.className="item",v.innerHTML=`
          <span class="item-icon">🔁</span>
          <span class="item-label">${me(c.name)}</span>
          <span class="bar-wrap"><span class="bar" style="width:${g}%"></span></span>
          <span class="item-meta">${c.renderCount}×</span>
          ${m!==null?`<span class="item-ms" style="color:${d}" title="max: ${u}ms">⏱${m}ms</span>`:""}
        `,l.appendChild(v)}r.appendChild(l)}const s=[...Ne.values()].filter(i=>i.updateCount>0).sort((i,l)=>l.updateCount-i.updateCount).slice(0,8);if(s.length>0){const i=document.createElement("p");i.className="section-label",i.textContent="Most-updated signals",r.appendChild(i);const l=document.createElement("ul");l.className="list";const f=s[0].updateCount||1;for(const c of s){const g=Math.round(c.updateCount/f*100),m=document.createElement("li");m.className="item",m.innerHTML=`
          <span class="item-icon">⚡</span>
          <span class="item-label">${me(c.label)}</span>
          <span class="bar-wrap"><span class="bar bar--signal" style="width:${g}%"></span></span>
          <span class="item-meta">${c.updateCount}×</span>
        `,l.appendChild(m)}r.appendChild(l)}if(et.length>1){const i=document.createElement("p");i.className="section-label",i.textContent=`Render timeline (last ${et.length})`,r.appendChild(i);const l=et.slice(-60),f=Math.max(...l.map(v=>v.duration),1),c=328,g=40,m=2,u=l.map((v,b)=>{const E=m+b/(l.length-1)*(c-m*2),A=g-m-v.duration/f*(g-m*2);return`${E.toFixed(1)},${A.toFixed(1)}`}).join(" "),d=document.createElement("div");d.className="sparkline-wrap",d.innerHTML=`
        <svg viewBox="0 0 ${c} ${g}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:${g}px">
          <polyline points="${me(u)}" fill="none" stroke="#7c3aed" stroke-width="1.5" stroke-linejoin="round"/>
          <line x1="${m}" y1="${g-m}" x2="${c-m}" y2="${g-m}" stroke="#313244" stroke-width="1"/>
        </svg>
        <div class="spark-labels">
          <span>0ms</span>
          <span>${f.toFixed(1)}ms peak</span>
        </div>
      `,r.appendChild(d)}else if(Ee.size>0&&!a){const i=document.createElement("p");i.className="perf-hint",i.innerHTML="Timing data appears once <code>_devRenderStart/End</code><br>is wired in the runtime.",r.appendChild(i)}this._content.appendChild(r)}};function mr(e){const n={position:"fixed",zIndex:"2147483647",fontFamily:"monospace"};switch(e){case"tl":return{...n,top:"16px",left:"16px"};case"tr":return{...n,top:"16px",right:"16px"};case"bl":return{...n,bottom:"16px",left:"16px"};case"br":default:return{...n,bottom:"16px",right:"16px"}}}function me(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function vr(e){if(e===void 0)return"undefined";if(e===null)return"null";try{const n=JSON.stringify(e);return n.length>80?n.slice(0,77)+"…":n}catch{return String(e)}}var gr=`
  :host { all: initial; }

  .panel {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .toggle-btn {
    width: 36px; height: 36px;
    border-radius: 50%;
    border: none;
    background: #7c3aed;
    color: #fff;
    font-size: 18px;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0,0,0,.4);
    transition: transform .15s;
  }
  .toggle-btn:hover { transform: scale(1.1); }

  .body {
    display: none;
    flex-direction: column;
    width: 420px;
    max-width: calc(100vw - 24px);
    max-height: min(560px, calc(100vh - 80px));
    background: #1e1e2e;
    color: #cdd6f4;
    border-radius: 10px;
    box-shadow: 0 8px 32px rgba(0,0,0,.5);
    margin-bottom: 8px;
    overflow: hidden;
    font-size: 12px;
    line-height: 1.5;
  }
  .panel[data-open="true"] .body { display: flex; }

  .header {
    display: flex;
    align-items: center;
    padding: 8px 10px;
    background: #181825;
    gap: 8px;
    flex-shrink: 0;
  }
  .title { font-weight: 700; color: #a6e3a1; flex: 0 0 auto; white-space: nowrap; }

  .tabs { display: flex; flex-wrap: wrap; gap: 4px; flex: 1; min-width: 0; }
  .tabs button {
    background: none; border: none; color: #6c7086;
    cursor: pointer; padding: 2px 8px; border-radius: 4px;
    font-size: 11px;
  }
  .tabs button.active { background: #313244; color: #cdd6f4; }
  .tabs button:hover:not(.active) { color: #cdd6f4; }

  .close-btn {
    background: none; border: none; color: #6c7086;
    cursor: pointer; font-size: 14px; padding: 2px 4px;
  }
  .close-btn:hover { color: #f38ba8; }

  .content { overflow-y: auto; flex: 1; padding: 8px; }
  .content::-webkit-scrollbar { width: 4px; }
  .content::-webkit-scrollbar-thumb { background: #45475a; border-radius: 2px; }

  .empty {
    color: #6c7086; text-align: center;
    padding: 24px 16px; margin: 0;
    font-size: 12px; line-height: 1.8;
  }
  .empty code { background: #313244; padding: 1px 5px; border-radius: 3px; }

  /* AI Contracts tab */
  .ai-item { flex-direction: column; align-items: stretch; gap: 4px; }
  .ai-row { display: flex; align-items: center; gap: 6px; }
  .ai-perms { display: flex; flex-direction: column; gap: 2px; font-size: 11px; padding-left: 22px; }
  .perm { color: #cdd6f4; }
  .perm-read   { color: #89b4fa; }
  .perm-act    { color: #a6e3a1; }
  .perm-forbid { color: #f38ba8; }
  .ai-feed { margin-top: 10px; border-top: 1px solid #313244; padding-top: 8px; }
  .ai-feed-head { font-size: 11px; color: #bac2de; margin-bottom: 6px; display: flex; justify-content: space-between; }
  .ai-evt {
    display: flex; gap: 8px; align-items: baseline;
    padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-bottom: 1px;
    font-family: ui-monospace, monospace;
  }
  .ai-evt-child { margin-left: 14px; opacity: 0.8; }
  .ai-evt .evt-type { min-width: 96px; color: #6c7086; }
  .ai-evt.evt-read   .evt-type { color: #89b4fa; }
  .ai-evt.evt-act    .evt-type { color: #a6e3a1; }
  .ai-evt.evt-batch  .evt-type { color: #f9e2af; }
  .ai-evt.evt-forbid { background: #45293a; }
  .ai-evt.evt-forbid .evt-type { color: #f38ba8; }
  .ai-evt .evt-target { color: #cdd6f4; }

  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
  .item {
    display: flex; align-items: center; gap: 6px;
    padding: 5px 8px; border-radius: 6px;
    background: #181825;
  }
  .item-icon  { flex: 0 0 auto; }
  .item-label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .item-meta  { color: #6c7086; flex: 0 0 auto; font-size: 10px; }
  .item-value {
    color: #fab387; flex: 0 0 auto; max-width: 120px;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 10px;
  }

  .perf-stat {
    display: flex; justify-content: space-between;
    padding: 6px 8px; background: #181825;
    border-radius: 6px; margin-bottom: 4px;
  }
  .stat-label { color: #a6adc8; }
  .stat-value { font-weight: 700; color: #89b4fa; }

  .section-label { margin: 12px 0 6px; color: #a6adc8; font-size: 10px; text-transform: uppercase; }
  .scene-why { padding: 3px 6px; background: #313244; border-radius: 3px; color: #cdd6f4; }
  /* 3D tab: effects and lights */
  .part { flex-wrap: wrap; }
  .part-off .part-name { color: #6c7086; text-decoration: line-through; }
  .part-name { flex: 1; display: flex; align-items: center; gap: 6px; min-width: 0; cursor: pointer; }
  .part-name input, .part-text input { accent-color: #7c3aed; margin: 0; }
  .part-btn {
    flex: 0 0 auto; background: #313244; border: none; color: #cdd6f4;
    border-radius: 4px; padding: 2px 8px; cursor: pointer; font-size: 11px;
  }
  .part-btn:hover:not(:disabled) { background: #45475a; }
  .part-btn:disabled, .part-name input:disabled { opacity: .45; cursor: default; }
  .part-btn:focus-visible, .part-name input:focus-visible { outline: 2px solid #89b4fa; outline-offset: 1px; }
  .part-why { flex-basis: 100%; color: #f9e2af; font-size: 11px; padding: 2px 0 0 20px; }
  .part-hold { display: flex; align-items: center; gap: 8px; padding: 6px 8px; margin: 4px 0; background: #181825; border-radius: 6px; }
  .part-text { flex: 1; color: #a6adc8; font-size: 11px; }
  .part-note { color: #a6adc8; font-size: 11px; padding: 4px 8px; line-height: 1.6; }
  .pair { display: flex; gap: 6px; }
  .pair figure { margin: 0; flex: 1; min-width: 0; }
  .pair img { display: block; width: 100%; height: auto; border-radius: 4px; background: #11111b; }
  .pair figcaption { color: #a6adc8; font-size: 10px; text-align: center; padding-top: 2px; }
  .cost { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  .cost th { text-align: left; color: #6c7086; font-weight: 400; padding: 2px 4px; }
  .cost td { padding: 3px 4px; border-top: 1px solid #313244; vertical-align: top; }
  .cost-real { color: #a6e3a1; font-weight: 700; }
  .cost-noise { color: #6c7086; }

  .bar-wrap { flex: 1; height: 6px; background: #313244; border-radius: 3px; overflow: hidden; margin: 0 6px; }
  .bar           { display: block; height: 100%; background: #7c3aed; border-radius: 3px; }
  .bar--signal   { background: #89b4fa; }

  .item-ms {
    flex: 0 0 auto; font-size: 10px; font-weight: 600;
    white-space: nowrap; padding-left: 2px;
  }

  .perf-clear-btn {
    display: block; width: 100%;
    background: #313244; border: none; color: #a6adc8;
    border-radius: 6px; padding: 5px 10px; margin: 8px 0;
    cursor: pointer; font-size: 11px; text-align: left;
  }
  .perf-clear-btn:hover { background: #45475a; color: #cdd6f4; }

  .sparkline-wrap { margin-top: 6px; }
  .spark-labels {
    display: flex; justify-content: space-between;
    color: #585b70; font-size: 9px; margin-top: 2px;
  }

  .perf-hint {
    color: #585b70; font-size: 11px; text-align: center;
    padding: 12px 8px; margin: 8px 0;
    background: #181825; border-radius: 6px; line-height: 1.7;
  }
  .perf-hint code { background: #313244; padding: 1px 4px; border-radius: 3px; }
`,br=`
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec2 uSize;
out vec2 vUv;
void main() {
  vUv = position.xy / uSize + 0.5;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`,xr=`
in vec2 vUv;
uniform float uTime;
uniform vec3 uInk;
out vec4 color;
void main() {
  float stripes = step(0.5, fract(vUv.x * 14.0));
  float rings = step(0.5, fract(length(vUv - 0.5) * 9.0 - uTime * 0.25));
  vec3 paper = mix(vec3(0.82, 0.78, 0.66), uInk, stripes * 0.85);
  color = vec4(mix(paper, vec3(0.05, 0.07, 0.12), rings * 0.55), 1.0);
}
`;function pn(e=40){const n=document.querySelector("[data-clarity-devtools]")?.shadowRoot?.querySelector('button[data-tab="3d"]');if(n){n.click();return}e>0&&requestAnimationFrame(()=>pn(e-1))}var yr=()=>typeof matchMedia=="function"&&matchMedia("(min-width: 980px)").matches;function wr({children:e}={}){return Pe(()=>{const n=he(0),a=he(0),r=he(!0),t=he(yr());let o=0;const i=Qa().axis("x"),l=$t(),f={value:0},c=Te({vertex:br,fragment:xr,uniforms:{uTime:f,uInk:{value:[.72,.2,.16]},uSize:{value:[9,5]}},cull:"none"}),g=Ga(oa(l,{color:"#31465c",roughness:.06,metalness:0,opacity:.34}),{ior:1.45,thickness:.9,tint:"#eaf6ff"}),m=Wn({bloom:.7,threshold:.9,samples:0,passes:[ca({radius:.5,strength:1}),ja(),fa({focus:6.5,aperture:.02})]}),u=sn(1),d=Array.from({length:7},(T,C)=>({id:C,r:u.range(.9,2.1),y:u.range(.5,2.3),phase:u.range(0,6.283),rate:u.range(.5,1.3)})),v=Math.min(globalThis.devicePixelRatio||1,1.5);function b(T){n.set(Math.max(-2.2,Math.min(2.2,Number(T)||0))),o=0}function E(){r.set(!r.get())}const A=Xt((T,C)=>{o=o*Math.pow(.2,T)+i.get()*6*T,o!==0&&n.set(Math.max(-2.2,Math.min(2.2,n.get()+o*T))),f.value=C,a.set(C)}),P=Ta({name:"sky",color:"#8fa3c8",groundColor:"#16130f",intensity:.5}),V=rn({name:"oven",position:[-2.6,2.2,1.2],target:[0,1,0],width:1.4,height:1,color:"#ffb060",intensity:9}),G=rn({name:"window",position:[2.8,2.6,.6],target:[0,1,0],width:1.2,height:1.6,color:"#9fc4ff",intensity:7}),O=Aa({name:"lamp",position:[0,3.2,2.4],color:"#fff2d8",intensity:5,distance:12}),k=He({name:"wall",geometry:"plane",args:[9,5],position:[0,1.6,-2.2],material:c}),D=He({name:"floor",geometry:"ground",args:[12,8],color:"#9a9da3",roughness:.8}),j=He({name:"glass",geometry:"sphere",args:[.85,5],position:De(()=>[n.get(),1.15,.4]),material:g}),_=He({name:"plinth",geometry:"box",args:[.9,.3,.9],position:De(()=>[n.get(),.15,.4]),color:"#70747c",roughness:.5}),B=bn(()=>d,T=>T?.id,(T,C)=>{const Q=He({geometry:"sphere",args:[.07,2],color:"#201c10",emissive:"#ffd890",emissiveIntensity:3.5,position:De(()=>[Math.cos(T.get().phase+a.get()*T.get().rate)*T.get().r,T.get().y+Math.sin(a.get()*T.get().rate*1.7+T.get().phase)*.15,.6+Math.sin(T.get().phase+a.get()*T.get().rate)*T.get().r*.6])});return Mt(Q)}),q=Sa({name:"motes",children:{default:[B]}}),Y=wn(()=>r.get(),()=>{const T=Ia({name:"sparks",count:600,rate:240,lifetime:[.8,1.6],position:De(()=>[n.get(),2.1,.4]),velocity:[0,1.2,0],velocitySpread:.6,gravity:[0,-1.5,0],size:[.06,0],color:["#ffe0a0","#ff5a10"]});return Mt(T)}),I=Ra({name:"lab",lights:l,background:"#0b0d12",dpr:v,effects:m,label:"A glass ball in front of a striped wall, lit by two area lights and a lamp",camera:{position:[0,1.6,6.2],lookAt:[0,1.2,0],fov:38,near:.3,far:40},children:{default:[P,V,G,O,k,D,j,_,q,Y]}}),ue=document.createTextNode("Effects Lab"),K=document.createElement("h1");K.appendChild(ue);const de=document.createTextNode("A glass ball, two area lights, a lamp and a lens with glow, refraction, ambient occlusion and depth of field."),ee=document.createElement("p");ee.appendChild(de);const Z=vn(()=>t.get()?"In the devtools' 3D tab, switch any effect or light off, hold the picture, compare frames and measure what each part costs on your GPU.":"Open the devtools (the round button, or Ctrl/⌘ + Shift + D) and pick the 3D tab to switch effects off, compare frames and measure their cost."),ne=document.createElement("p");ne.className="lab-how",ne.appendChild(Z);const re=document.createTextNode("Ball"),x=document.createElement("span");x.appendChild(re);const M=document.createElement("input");M.setAttribute("type","range"),M.setAttribute("min","-2.2"),M.setAttribute("max","2.2"),M.setAttribute("step","0.05"),Ue(()=>{Nt(M,"value",n.get())}),M.setAttribute("aria-label","Move the glass ball"),M.addEventListener("input",T=>{b(T.target.value)});const R=document.createElement("label");R.className="lab-row",R.appendChild(x),R.appendChild(M);const U=document.createElement("input");U.setAttribute("type","checkbox"),Ue(()=>{Nt(U,"checked",r.get())}),U.addEventListener("change",T=>{E()});const H=document.createTextNode("Sparks"),X=document.createElement("span");X.appendChild(H);const J=document.createElement("label");J.className="lab-row lab-check",J.appendChild(U),J.appendChild(X);const h=document.createTextNode("← → also move the ball · add "),w=document.createTextNode("?gpu"),L=document.createElement("code");L.appendChild(w);const F=document.createTextNode(" to the address to draw with WebGPU"),p=document.createElement("p");p.className="lab-keys",p.appendChild(h),p.appendChild(L),p.appendChild(F);const y=document.createElement("section");y.className="lab-card",y.appendChild(K),y.appendChild(ee),y.appendChild(ne),y.appendChild(R),y.appendChild(J),y.appendChild(p);const S=document.createElement("div");S.className="lab-stage",S.appendChild(I),S.appendChild(y);const N=document.createElement("div");return Ue(()=>gn(N,"lab"+(t.get()?" lab-wide":""))),N.appendChild(S),xn(()=>{hr({open:t.get(),inspect:Pa}),t.get()&&pn()}),N.__clarity_ai__={component:"EffectsLab",readable:{x:()=>{const T=qe(n.get());return ze({type:"read",component:"EffectsLab",field:"x",value:T}),T},sparks:()=>{const T=qe(r.get());return ze({type:"read",component:"EffectsLab",field:"sparks",value:T}),T}},snapshot:()=>{const T={x:qe(n.get()),sparks:qe(r.get())};return ze({type:"snapshot",component:"EffectsLab",value:T}),T},read(T){if(Object.prototype.hasOwnProperty.call(this.readable,T))return this.readable[T]();mn("EffectsLab",T,"read")},actionable:{place:(...T)=>(ze({type:"act",component:"EffectsLab",action:"place",args:T}),At(()=>b(...T))),toggleSparks:(...T)=>(ze({type:"act",component:"EffectsLab",action:"toggleSparks",args:T}),At(()=>E(...T)))},act(T,...C){if(Object.prototype.hasOwnProperty.call(this.actionable,T))return this.actionable[T](...C);throw ze({type:"unknown_action",component:"EffectsLab",action:T}),new Error("[Clarity AI] Unknown action '"+T+"' on EffectsLab. Declared: place, toggleSparks")},params:{},batch(T){return T(this)},forbidden:[]},N},"EffectsLab")}/[?&]gpu\b/.test(location.search)&&Ma(Na),(document.modelContext||navigator.modelContext)&&import("./webmcp-JQ2W7G6H.js").then(e=>e.autoWebMCP()),Tn(wr,document.getElementById("app"));
