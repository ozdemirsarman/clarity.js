import{_aiAuditRecord as Be,_aiCall as Pt,_aiCopy as Je,_aiThrowForbidden as _n,_child as En,_class as Sn,_component as Fe,_list as Mn,_nodes as Rt,_onMount as Tn,_prop as Lt,_toNode as kn,_when as An,aiDiscover as Nn,batch as Pn,computed as $e,effect as Ge,getAIAuditLog as Rn,getOwner as ot,isReactive as it,mount as Ln,onAIAction as Cn,onDispose as ze,onMount as Fn,signal as ge,untrack as st}from"./chunk-H3AIBWCG.js";var Ct={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,a){const r=Math.sin(a/2);return e[0]=n[0]*r,e[1]=n[1]*r,e[2]=n[2]*r,e[3]=Math.cos(a/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,a){const r=n[0],t=n[1],o=n[2],s=n[3],i=a[0],l=a[1],c=a[2],u=a[3];return e[0]=r*u+s*i+t*c-o*l,e[1]=t*u+s*l+o*i-r*c,e[2]=o*u+s*c+r*l-t*i,e[3]=s*u-r*i-t*l-o*c,e},slerp(e,n,a,r){let t=a[0],o=a[1],s=a[2],i=a[3],l=n[0]*t+n[1]*o+n[2]*s+n[3]*i;l<0&&(l=-l,t=-t,o=-o,s=-s,i=-i);let c=1-r,u=r;if(l<.9995){const E=Math.acos(l),T=Math.sin(E);c=Math.sin((1-r)*E)/T,u=Math.sin(r*E)/T}const g=n[0]*c+t*u,m=n[1]*c+o*u,f=n[2]*c+s*u,h=n[3]*c+i*u,v=Math.hypot(g,m,f,h)||1;return e[0]=g/v,e[1]=m/v,e[2]=f/v,e[3]=h/v,e},look(e,n,a=[0,1,0]){let r=n[0],t=n[1],o=n[2],s=Math.hypot(r,t,o);if(s<1e-9)return e;r/=s,t/=s,o/=s;let i=a[1]*o-a[2]*t,l=a[2]*r-a[0]*o,c=a[0]*t-a[1]*r;s=Math.hypot(i,l,c),s<1e-6&&(i=1,l=0,c=0,s=1),i/=s,l/=s,c/=s;const u=t*c-o*l,g=o*i-r*c,m=r*l-t*i,f=i+g+o;if(f>0){const h=Math.sqrt(f+1)*2;e[3]=h/4,e[0]=(m-t)/h,e[1]=(r-c)/h,e[2]=(l-u)/h}else if(i>g&&i>o){const h=Math.sqrt(1+i-g-o)*2;e[3]=(m-t)/h,e[0]=h/4,e[1]=(u+l)/h,e[2]=(r+c)/h}else if(g>o){const h=Math.sqrt(1+g-i-o)*2;e[3]=(r-c)/h,e[0]=(u+l)/h,e[1]=h/4,e[2]=(t+m)/h}else{const h=Math.sqrt(1+o-i-g)*2;e[3]=(l-u)/h,e[0]=(r+c)/h,e[1]=(t+m)/h,e[2]=h/4}return e},fromEulerYXZ(e,n,a,r){const t=Math.cos(n/2),o=Math.cos(a/2),s=Math.cos(r/2),i=Math.sin(n/2),l=Math.sin(a/2),c=Math.sin(r/2);return e[0]=i*o*s+t*l*c,e[1]=t*l*s-i*o*c,e[2]=t*o*c-i*l*s,e[3]=t*o*s+i*l*c,e}},ae={create(){const e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,a){const r=n[0],t=n[1],o=n[2],s=n[3],i=n[4],l=n[5],c=n[6],u=n[7],g=n[8],m=n[9],f=n[10],h=n[11],v=n[12],E=n[13],T=n[14],_=n[15];for(let k=0;k<4;k++){const P=a[k*4],D=a[k*4+1],R=a[k*4+2],S=a[k*4+3];e[k*4]=r*P+i*D+g*R+v*S,e[k*4+1]=t*P+l*D+m*R+E*S,e[k*4+2]=o*P+c*D+f*R+T*S,e[k*4+3]=s*P+u*D+h*R+_*S}return e},invert(e,n){const a=n[0],r=n[1],t=n[2],o=n[3],s=n[4],i=n[5],l=n[6],c=n[7],u=n[8],g=n[9],m=n[10],f=n[11],h=n[12],v=n[13],E=n[14],T=n[15],_=a*i-r*s,k=a*l-t*s,P=a*c-o*s,D=r*l-t*i,R=r*c-o*i,S=t*c-o*l,L=u*v-g*h,q=u*E-m*h,b=u*T-f*h,O=g*E-m*v,V=g*T-f*v,K=m*T-f*E;let j=_*K-k*V+P*O+D*b-R*q+S*L;return j?(j=1/j,e[0]=(i*K-l*V+c*O)*j,e[1]=(t*V-r*K-o*O)*j,e[2]=(v*S-E*R+T*D)*j,e[3]=(m*R-g*S-f*D)*j,e[4]=(l*b-s*K-c*q)*j,e[5]=(a*K-t*b+o*q)*j,e[6]=(E*P-h*S-T*k)*j,e[7]=(u*S-m*P+f*k)*j,e[8]=(s*V-i*b+c*L)*j,e[9]=(r*b-a*V-o*L)*j,e[10]=(h*R-v*P+T*_)*j,e[11]=(g*P-u*R-f*_)*j,e[12]=(i*q-s*O-l*L)*j,e[13]=(a*O-r*q+t*L)*j,e[14]=(v*k-h*D-E*_)*j,e[15]=(u*D-g*k+m*_)*j,e):ae.identity(e)},perspective(e,n,a,r,t){const o=1/Math.tan(n/2),s=1/(r-t);return e.fill(0),e[0]=o/a,e[5]=o,e[10]=t===1/0?-1:(t+r)*s,e[11]=-1,e[14]=t===1/0?-2*r:2*t*r*s,e},ortho(e,n,a,r,t,o,s){const i=1/(n-a),l=1/(r-t),c=1/(o-s);return e.fill(0),e[0]=-2*i,e[5]=-2*l,e[10]=2*c,e[12]=(n+a)*i,e[13]=(t+r)*l,e[14]=(s+o)*c,e[15]=1,e},compose(e,n,a,r){const t=a[0],o=a[1],s=a[2],i=a[3],l=t+t,c=o+o,u=s+s,g=t*l,m=t*c,f=t*u,h=o*c,v=o*u,E=s*u,T=i*l,_=i*c,k=i*u;return e[0]=(1-(h+E))*r[0],e[1]=(m+k)*r[0],e[2]=(f-_)*r[0],e[3]=0,e[4]=(m-k)*r[1],e[5]=(1-(g+E))*r[1],e[6]=(v+T)*r[1],e[7]=0,e[8]=(f+_)*r[2],e[9]=(v-T)*r[2],e[10]=(1-(g+h))*r[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,a,r=[0,1,0]){let t=n[0]-a[0],o=n[1]-a[1],s=n[2]-a[2],i=Math.hypot(t,o,s)||1;t/=i,o/=i,s/=i;let l=r[1]*s-r[2]*o,c=r[2]*t-r[0]*s,u=r[0]*o-r[1]*t;i=Math.hypot(l,c,u),i<1e-6&&(l=1,c=0,u=0,i=1),l/=i,c/=i,u/=i;const g=o*u-s*c,m=s*l-t*u,f=t*c-o*l;return e[0]=l,e[1]=c,e[2]=u,e[3]=0,e[4]=g,e[5]=m,e[6]=f,e[7]=0,e[8]=t,e[9]=o,e[10]=s,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,a){const r=a[0],t=a[1],o=a[2],s=n[3]*r+n[7]*t+n[11]*o+n[15]||1;return e[0]=(n[0]*r+n[4]*t+n[8]*o+n[12])/s,e[1]=(n[1]*r+n[5]*t+n[9]*o+n[13])/s,e[2]=(n[2]*r+n[6]*t+n[10]*o+n[14])/s,e}},Ft=`#version 300 es
`,zt=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
precision highp sampler2DArray;
`,lt=0,De=class{constructor({attributes:e={},index:n=null,count:a,instances:r,mode:t="triangles"}={}){this.id=++lt,this.mode=t,this.attributes={};for(const[s,i]of Object.entries(e))this.attributes[s]={size:3,instanced:!1,dynamic:!1,version:1,...i,data:Array.isArray(i.data)?new Float32Array(i.data):i.data};this.index=n?{data:n,version:1}:null;const o=Object.values(this.attributes).find(s=>!s.instanced&&s.data);this.count=a??(n?n.length:o?o.data.length/o.size:0),this.instances=r,this._gpu=null,this._bounds=null,this._boundsOf=0,this._given=null}get bounds(){return this._given||this._measure()}_measure(){const e=this.attributes.position;if(!e||!e.data||e.instanced||e.size<3)return null;if(this._bounds&&this._boundsOf===e.version)return this._bounds;const n=e.data,a=e.size;let r=1/0,t=1/0,o=1/0,s=-1/0,i=-1/0,l=-1/0;for(let f=0;f+2<n.length;f+=a){const h=n[f],v=n[f+1],E=n[f+2];h<r&&(r=h),h>s&&(s=h),v<t&&(t=v),v>i&&(i=v),E<o&&(o=E),E>l&&(l=E)}if(r>s)return null;const c=(r+s)/2,u=(t+i)/2,g=(o+l)/2;let m=0;for(let f=0;f+2<n.length;f+=a){const h=(n[f]-c)**2+(n[f+1]-u)**2+(n[f+2]-g)**2;h>m&&(m=h)}return this._boundsOf=e.version,this._bounds={min:[r,t,o],max:[s,i,l],center:[c,u,g],radius:Math.sqrt(m)}}set bounds(e){if(!e){this._given=null;return}const n=e.center||(e.min&&e.max?[(e.min[0]+e.max[0])/2,(e.min[1]+e.max[1])/2,(e.min[2]+e.max[2])/2]:[0,0,0]),a=e.radius??(e.min&&e.max?Math.hypot(e.max[0]-e.min[0],e.max[1]-e.min[1],e.max[2]-e.min[2])/2:0);this._given={min:e.min||n.map(r=>r-a),max:e.max||n.map(r=>r+a),center:n,radius:a,given:!0}}touch(e){return this.attributes[e].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function ke({vertex:e,fragment:n,uniforms:a={},defines:r={},blend:t=null,depthTest:o=!0,depthWrite:s=!0,cull:i="back",polygonOffset:l=null,colorWrite:c=!0,feedback:u=null}){const g={id:++lt,vertex:e,fragment:n,uniforms:a,defines:r,blend:t,depthTest:o,depthWrite:s,cull:i,polygonOffset:l,colorWrite:c,feedback:u,_key:null};return zn?.(g),g}var zn=null,Dn=class{constructor({width:e,height:n=e,depth:a=0,data:r,format:t=a?"r8":"rgba8",filter:o="linear",wrap:s=a?"repeat":"clamp",mipmap:i=!1,srgb:l=!1,anisotropy:c=1}){this.width=e,this.height=n,this.depth=a,this.data=r,this.format=t,this.filter=o,this.wrap=s,this.mipmap=i,this.srgb=l,this.anisotropy=c,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Oe=class{constructor(e=null,n=null){this.geometry=e,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.cull=void 0,this.bounds=null,this.skin=null,this.world=ae.create(),this._local=ae.create(),this._q=Ct.create()}add(...e){for(const n of e)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(e){const n=this.children.indexOf(e);return n>=0&&(this.children.splice(n,1),e.parent=null),this}updateWorld(e){ae.compose(this._local,this.position,this.quaternion||Ct.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),e?ae.multiply(this.world,e,this._local):this.world.set(this._local);for(const n of this.children)n.updateWorld(this.world)}},Dt=class{constructor(){this.projection=ae.create(),this.world=ae.create(),this.view=ae.create(),this.viewProjection=ae.create(),this.inverseProjection=ae.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(e=this.fov,n=this.aspect,a=this.near,r=this.far){return this.fov=e,this.aspect=n,this.near=a,this.far=r,this.isOrtho=!1,ae.perspective(this.projection,e*Math.PI/180,n,a,r),this._made=[0,e,n,a,r,this.projection[10],this.projection[14]],this._sync()}ortho(e,n,a,r,t,o){return this.isOrtho=!0,this.near=t,this.far=o,ae.ortho(this.projection,e,n,a,r,t,o),this._made=[1,e,n,a,r,t,o,this.projection[10],this.projection[14]],this._sync()}get reversedProjection(){const e=this.projection,n=this._revM??(this._revM=ae.create()),a=this._made;if(n.set(e),a&&e[10]===a[a.length-2]&&e[14]===a[a.length-1]){const r=a[0]?a[5]:a[3],t=a[0]?a[6]:a[4];n[2]=0,n[6]=0,a[0]?(n[10]=1/(t-r),n[14]=t/(t-r)):(n[10]=t===1/0?0:r/(t-r),n[14]=t===1/0?r:t*r/(t-r))}else for(let r=0;r<4;r++)n[r*4+2]=(e[r*4+3]-e[r*4+2])/2;return n}place(e,n,a){return this.position[0]=e[0],this.position[1]=e[1],this.position[2]=e[2],ae.lookAt(this.world,e,n,a),this._sync()}shift(e,n,a){return this.position[0]+=e,this.position[1]+=n,this.position[2]+=a,this.world[12]+=e,this.world[13]+=n,this.world[14]+=a,this._sync()}_sync(){return ae.invert(this.view,this.world),ae.multiply(this.viewProjection,this.projection,this.view),ae.invert(this.inverseProjection,this.projection),this._planes=null,this}sees(e){if(e.cull===!1)return!0;const n=e.geometry,a=e.bounds||n&&n.bounds;if(!a||e.cull!==!0&&!e.bounds&&!a.given&&!(e.material&&e.material.still&&!e.skin&&!n.instances))return!0;let r=this._planes;if(!r){r=this._planes=new Float32Array(24);const u=this.viewProjection;for(let g=0;g<6;g++){const m=g>>1,f=g&1?-1:1,h=u[3]+f*u[m],v=u[7]+f*u[4+m],E=u[11]+f*u[8+m],T=u[15]+f*u[12+m],_=Math.hypot(h,v,E)||1;r[g*4]=h/_,r[g*4+1]=v/_,r[g*4+2]=E/_,r[g*4+3]=T/_}}const t=e.world,o=a.center,s=t[0]*o[0]+t[4]*o[1]+t[8]*o[2]+t[12],i=t[1]*o[0]+t[5]*o[1]+t[9]*o[2]+t[13],l=t[2]*o[0]+t[6]*o[1]+t[10]*o[2]+t[14],c=a.radius*Math.sqrt(Math.max(t[0]*t[0]+t[1]*t[1]+t[2]*t[2],t[4]*t[4]+t[5]*t[5]+t[6]*t[6],t[8]*t[8]+t[9]*t[9]+t[10]*t[10]));for(let u=0;u<24;u+=4)if(r[u]*s+r[u+1]*i+r[u+2]*l+r[u+3]<-c)return!1;return!0}project(e,n=[0,0,0]){return ae.transformPoint(n,this.viewProjection,e)}ray(e,n,a=[0,0,0],r=[0,0,0]){const t=ae.invert(Ot,this.viewProjection),o=ae.transformPoint(Ut,t,[e,n,-1]),s=ae.transformPoint(It,t,[e,n,0]),i=s[0]-o[0],l=s[1]-o[1],c=s[2]-o[2],u=Math.hypot(i,l,c)||1;return a[0]=o[0],a[1]=o[1],a[2]=o[2],r[0]=i/u,r[1]=l/u,r[2]=c/u,{origin:a,direction:r}}toGround(e,n,a=0,r=[0,0,0]){const t=ae.invert(Ot,this.viewProjection),o=ae.transformPoint(Ut,t,[e,n,-1]),s=ae.transformPoint(It,t,[e,n,0]),i=s[1]-o[1];if(Math.abs(i)<1e-9)return null;const l=(a-o[1])/i;return l<0?null:(r[0]=o[0]+(s[0]-o[0])*l,r[1]=a,r[2]=o[2]+(s[2]-o[2])*l,r)}},Ot=ae.create(),Ut=[0,0,0],It=[0,0,0],ct=null,On=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT],depth32f:[e.DEPTH_COMPONENT32F,e.DEPTH_COMPONENT,e.FLOAT]});function Un(e,{alpha:n=!1,antialias:a=!1,preserveDrawingBuffer:r=!1}={}){const t=e.getContext("webgl2",{alpha:n,antialias:a,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:r,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");const o=On(t),s=d=>{throw new Error(`[clarity-gl] '${d}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},i=new Map,l={calls:0,triangles:0,programs:0,frames:0,restored:0,culled:0};let c=null,u=null,g=e.width,m=e.height,f=null,h=!1,v=!1,E=0,T=null;const _=new Set,k=new Set,P=()=>{v=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),T=t.getExtension("EXT_clip_control"),T&&typeof T.clipControlEXT!="function"&&(T=null),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};P(),e.addEventListener("webglcontextlost",d=>{d.preventDefault(),h=!0}),e.addEventListener("webglcontextrestored",()=>{P(),E++,i.clear(),l.programs=0,l.restored++,f=null,c=null;for(const d in ee)ee[d]=void 0;for(const d of _)d._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,g,m),h=!1;for(const d of k)try{d()}catch(w){console.error("[clarity-gl] onRestore:",w)}});function D(d,w,A,p){const M=t.createShader(d);if(t.shaderSource(M,w),t.compileShader(M),!t.getShaderParameter(M,t.COMPILE_STATUS)){const y=t.getShaderInfoLog(M)||"",z=+(y.match(/ERROR: \d+:(\d+)/)||[])[1],U=w.split(`
`),G=z?U.slice(Math.max(0,z-3),z+2).map((I,Q)=>`${Math.max(1,z-2)+Q}: ${I}`).join(`
`):"";throw t.deleteShader(M),Object.assign(new Error(`[clarity-gl] ${A} shader did not compile
${y}
${G}`),{shader:{backend:"webgl2",stage:A,log:y,line:z,source:w,material:p}})}return M}function R(d){d._key||(d._key=Object.entries(d.defines).map(([U,G])=>`#define ${U} ${G}
`).join("")+"\0"+d.vertex+"\0"+d.fragment+(d.feedback?"\0"+Object.keys(d.feedback).join():""));let w=i.get(d._key);if(w)return w;const A=Object.entries(d.defines).map(([U,G])=>`#define ${U} ${G}
`).join(""),p=D(t.VERTEX_SHADER,Ft+A+zt+d.vertex,"vertex",d),M=D(t.FRAGMENT_SHADER,Ft+A+zt+d.fragment,"fragment",d),y=t.createProgram();if(t.attachShader(y,p),t.attachShader(y,M),d.feedback&&t.transformFeedbackVaryings(y,Object.keys(d.feedback),t.SEPARATE_ATTRIBS),t.linkProgram(y),t.deleteShader(p),t.deleteShader(M),!t.getProgramParameter(y,t.LINK_STATUS)){const U=t.getProgramInfoLog(y)||"";throw Object.assign(new Error(`[clarity-gl] program did not link
`+U),{shader:{backend:"webgl2",stage:"link",log:U,material:d}})}w={id:++lt,handle:y,uniforms:[],attributes:[],builtin:{}};let z=0;for(let U=0,G=t.getProgramParameter(y,t.ACTIVE_UNIFORMS);U<G;U++){const I=t.getActiveUniform(y,U),Q=I.name.replace(/\[0\]$/,""),$=t.getUniformLocation(y,I.name),C=I.type;let J,ue=null;if(C===t.SAMPLER_2D||C===t.SAMPLER_2D_SHADOW||C===t.SAMPLER_3D||C===t.SAMPLER_CUBE||C===t.SAMPLER_2D_ARRAY)ue={unit:z++,target:C===t.SAMPLER_3D?t.TEXTURE_3D:C===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:C===t.SAMPLER_2D_ARRAY?t.TEXTURE_2D_ARRAY:t.TEXTURE_2D};else if(C===t.FLOAT)J=I.size>1?le=>t.uniform1fv($,le):le=>t.uniform1f($,le);else if(C===t.FLOAT_VEC2)J=le=>t.uniform2fv($,le);else if(C===t.FLOAT_VEC3)J=le=>t.uniform3fv($,le);else if(C===t.FLOAT_VEC4)J=le=>t.uniform4fv($,le);else if(C===t.FLOAT_MAT4)J=le=>t.uniformMatrix4fv($,!1,le);else if(C===t.FLOAT_MAT3)J=le=>t.uniformMatrix3fv($,!1,le);else if(C===t.INT||C===t.BOOL)J=le=>t.uniform1i($,le);else if(C===t.INT_VEC2)J=le=>t.uniform2iv($,le);else continue;const se={name:Q,loc:$,set:J,sampler:ue};Q==="modelMatrix"||Q==="viewMatrix"||Q==="projectionMatrix"||Q==="cameraPosition"||Q==="tBones"?w.builtin[Q]=se:w.uniforms.push(se)}for(let U=0,G=t.getProgramParameter(y,t.ACTIVE_ATTRIBUTES);U<G;U++){const I=t.getActiveAttrib(y,U);I.name.startsWith("gl_")||w.attributes.push({name:I.name,loc:t.getAttribLocation(y,I.name),columns:I.type===t.FLOAT_MAT4?4:1})}return i.set(d._key,w),l.programs++,w}function S(d){if(d._gpu&&d._gpu.gl===t&&d._gpu.gen===E)return d._gpu;const w=new Map,A=new Map,p=new Map;let M=null,y=0,z=0;return d._gpu={vaos:A,gl:t,gen:E,lookups:p,buffer(U){const G=d.attributes[U];if(G.shared)return S(G.shared[0]).buffer(G.shared[1]);let I=w.get(U);return I||(I={handle:t.createBuffer(),version:0},w.set(U,I)),I.version!==G.version&&(t.bindBuffer(t.ARRAY_BUFFER,I.handle),I.version===0||I.bytes!==G.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,G.data,G.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),I.bytes=G.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,G.data),I.version=G.version),I.handle},index(){return d.index?(M||(M=t.createBuffer()),y!==d.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,M),t.bufferData(t.ELEMENT_ARRAY_BUFFER,d.index.data,t.STATIC_DRAW),y=d.index.version,z=d.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),z):0},get indexBuf(){return M},free(){for(const U of w.values())t.deleteBuffer(U.handle);for(const U of A.values())t.deleteVertexArray(U);M&&t.deleteBuffer(M);for(const U of p.values())U.dispose()}}}function L(d,w){const A=S(d);let p=A.vaos.get(w.id);const M=!p;M&&(p=t.createVertexArray(),A.vaos.set(w.id,p)),t.bindVertexArray(p);for(const z of w.attributes){const U=d.attributes[z.name];if(!U){if(z.columns===4)for(let $=0;$<4;$++)t.vertexAttrib4f(z.loc+$,$===0?1:0,$===1?1:0,$===2?1:0,$===3?1:0);else{const $=z.name==="color"||z.name==="instanceColor"?1:0;t.vertexAttrib4f(z.loc,$,$,$,z.name==="skinWeight"?0:1)}continue}const G=A.buffer(z.name);if(!M)continue;t.bindBuffer(t.ARRAY_BUFFER,G);const I=U.size/z.columns,Q=z.columns>1?U.size*4:0;for(let $=0;$<z.columns;$++)t.enableVertexAttribArray(z.loc+$),t.vertexAttribPointer(z.loc+$,I,t.FLOAT,!1,Q,$*I*4),t.vertexAttribDivisor(z.loc+$,U.instanced?1:0)}const y=A.index();return M&&d.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,A.indexBuf),y}const q=(d,w,A,p,M=1)=>{const y=w==="nearest"?t.NEAREST:t.LINEAR,z=A==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;if(M>1&&p&&w!=="nearest"){const U=t.getExtension("EXT_texture_filter_anisotropic");U&&t.texParameterf(d,U.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(M,t.getParameter(U.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1))}t.texParameteri(d,t.TEXTURE_MIN_FILTER,p?t.LINEAR_MIPMAP_LINEAR:y),t.texParameteri(d,t.TEXTURE_MAG_FILTER,y),t.texParameteri(d,t.TEXTURE_WRAP_S,z),t.texParameteri(d,t.TEXTURE_WRAP_T,z),d===t.TEXTURE_3D&&t.texParameteri(d,t.TEXTURE_WRAP_R,z)};function b({width:d,height:w,data:A=null,format:p="rgba8",filter:M="linear",wrap:y="clamp",compare:z=!1,mipmap:U=!1,srgb:G=!1,anisotropy:I=1}){const Q=ct&&ct.formats[p],[$,C,J]=Q?[]:o[p]||s(p);let ue=A;const se={tex:null,target:t.TEXTURE_2D,width:d,height:w,update(le){if(ue=le,Q){t.deleteTexture(se.tex),se._make();return}t.bindTexture(t.TEXTURE_2D,se.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,d,w,C,J,le),U&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(se.tex),_.delete(se)},_make(){if(se.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,se.tex),Q){ct.upload(t,Q,{width:d,height:w,format:p,srgb:G,levels:Array.isArray(ue)?ue:[ue]}),q(t.TEXTURE_2D,M,y,Array.isArray(ue)&&ue.length>1,I);return}t.texImage2D(t.TEXTURE_2D,0,$,d,w,0,C,J,ue),U&&t.generateMipmap(t.TEXTURE_2D),q(t.TEXTURE_2D,(p==="depth"||p==="depth32f")&&!z?"nearest":M,y,U,I),z&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return se._make(),_.add(se),se}function O({size:d,width:w=d,height:A=d,depth:p=d,data:M,filter:y="linear",wrap:z="repeat",format:U="r8"}){const[G,I,Q]=o[U];let $=M;const C={tex:null,target:t.TEXTURE_3D,width:w,height:A,depth:p,update(J){$=J,t.bindTexture(t.TEXTURE_3D,C.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,w,A,p,I,Q,J)},dispose(){t.deleteTexture(C.tex),_.delete(C)},_make(){C.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,C.tex),t.texImage3D(t.TEXTURE_3D,0,G,w,A,p,0,I,Q,$),q(t.TEXTURE_3D,y,z)}};return C._make(),_.add(C),C}function V(d){let w=d._gpu;return!w||w.gl!==t?(w=d._gpu=d.depth?O({width:d.width,height:d.height,depth:d.depth,data:d.data,filter:d.filter,wrap:d.wrap,format:d.format}):b(d),w.version=d.version,w.gl=t):w.version!==d.version&&(w.update(d.data),w.version=d.version),w}function K(d,w,{format:A="rgba16f",depth:p=!1,samples:M=0,filter:y="linear",wrap:z="clamp",reversed:U=!1}={}){d=Math.max(1,d|0),w=Math.max(1,w|0),A==="rgba16f"&&!v&&(A="rgba8");const G=p==="shadow",I=!!(U&&p&&!G&&T),Q=I?t.DEPTH_COMPONENT32F:t.DEPTH_COMPONENT24;let $=[];const C={width:d,height:w,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,reversed:I,dispose(){$.forEach(J=>J()),$=[],C.texture?.dispose(),C.depthTexture?.dispose(),_.delete(C)},_make(){const J=t.createFramebuffer();if($=[()=>t.deleteFramebuffer(J)],C.fbo=C.draw=J,C.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,J),G?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,C.texture.tex,0),C.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,C.depthTexture.tex,0);else if(p){const ue=t.createRenderbuffer();$.push(()=>t.deleteRenderbuffer(ue)),t.bindRenderbuffer(t.RENDERBUFFER,ue),t.renderbufferStorage(t.RENDERBUFFER,Q,d,w),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,ue)}if(M>0&&!G){const ue=t.createFramebuffer(),se=t.createRenderbuffer(),le=Math.min(M,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,ue),t.bindRenderbuffer(t.RENDERBUFFER,se),t.renderbufferStorageMultisample(t.RENDERBUFFER,le,o[A][0],d,w),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,se);let Ce=null;p&&(Ce=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,Ce),t.renderbufferStorageMultisample(t.RENDERBUFFER,le,Q,d,w),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,Ce)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(C.draw=ue,C.resolveBits=t.COLOR_BUFFER_BIT|(p==="texture"?t.DEPTH_BUFFER_BIT:0),$.push(()=>{t.deleteFramebuffer(ue),t.deleteRenderbuffer(se),Ce&&t.deleteRenderbuffer(Ce)})):(t.deleteFramebuffer(ue),t.deleteRenderbuffer(se),Ce&&t.deleteRenderbuffer(Ce))}t.bindFramebuffer(t.FRAMEBUFFER,c?c.draw:null)}};return G||(C.texture=b({width:d,height:w,format:A,filter:y,wrap:z})),(p==="texture"||G)&&(C.depthTexture=b({width:d,height:w,format:I?"depth32f":"depth",compare:G,filter:G?"linear":"nearest"})),C._make(),_.add(C),C}function j(d){!d||d.draw===d.fbo||!d.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,d.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,d.fbo),t.blitFramebuffer(0,0,d.width,d.height,0,0,d.width,d.height,d.resolveBits,t.NEAREST),d.dirty=!1)}function fe(d=null){d!==c&&j(c),c=d,t.bindFramebuffer(t.FRAMEBUFFER,d?d.draw:u?u.fbo:null),!d&&u?X(u.x,u.y,u.width,u.height):(t.viewport(0,0,d?d.width:g,d?d.height:m),t.disable(t.SCISSOR_TEST)),d&&(d.dirty=!0)}const X=(d,w,A,p)=>{t.viewport(d,w,A,p),t.enable(t.SCISSOR_TEST),t.scissor(d,w,A,p)};function me(d,w,A,p){if(d===void 0){!c&&u?X(u.x,u.y,u.width,u.height):(t.viewport(0,0,c?c.width:g,c?c.height:m),t.disable(t.SCISSOR_TEST));return}X(d,w,A,p)}function ve(d=0,w=0,A=0,p=1,M=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(d,w,A,p),M&&t.clearDepth(c&&c.reversed?0:1),t.clear(t.COLOR_BUFFER_BIT|(M?t.DEPTH_BUFFER_BIT:0)),ee.depthWrite=!0,ee.colorWrite=!0}const ee={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0,reversed:!1,offsetSign:1};function Y(d){ee.blend!==d.blend&&(ee.blend=d.blend,d.blend?(t.enable(t.BLEND),d.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),ee.depthTest!==d.depthTest&&(ee.depthTest=d.depthTest,d.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(ee.reversed?t.GEQUAL:t.LEQUAL)),ee.depthWrite!==d.depthWrite&&(ee.depthWrite=d.depthWrite,t.depthMask(d.depthWrite)),ee.colorWrite!==d.colorWrite&&(ee.colorWrite=d.colorWrite,t.colorMask(d.colorWrite,d.colorWrite,d.colorWrite,d.colorWrite)),ee.cull!==d.cull&&(ee.cull=d.cull,d.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(d.cull==="front"?t.FRONT:t.BACK)));const w=d.polygonOffset,A=w&&ee.reversed?-1:1;(ee.offset!==w||ee.offsetSign!==A)&&(ee.offset=w,ee.offsetSign=A,w?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(w[0]*A,w[1]*A)):t.disable(t.POLYGON_OFFSET_FILL))}function te(d,w){for(const A of d.uniforms){const p=w[A.name];if(!p)continue;const M=typeof p=="function"?p():p.peek?p.peek():p.value;A.sampler?(t.activeTexture(t.TEXTURE0+A.sampler.unit),t.bindTexture(A.sampler.target,M?M.tex||V(M).tex:null),t.uniform1i(A.loc,A.sampler.unit)):M!=null&&A.set(M)}}function x(d,w){const A=L(d,w),p=d.count,M=d.mode==="lines"?t.LINES:d.mode==="points"?t.POINTS:t.TRIANGLES;if(d.instances!==void 0){if(d.instances<=0)return;d.index?t.drawElementsInstanced(M,p,A,0,d.instances):t.drawArraysInstanced(M,0,p,d.instances),M===t.TRIANGLES&&(l.triangles+=p/3*d.instances)}else d.index?t.drawElements(M,p,A,0):t.drawArrays(M,0,p),M===t.TRIANGLES&&(l.triangles+=p/3);l.calls++}let N=null,F=0;function B(d,w){w&&w._stamp!==F&&(w._stamp=F,w.update()),N??(N=new Dn({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+d.sampler.unit),t.bindTexture(t.TEXTURE_2D,V(w?w.texture:N).tex),t.uniform1i(d.loc,d.sampler.unit)}const W=[];let Z=null;function H(d){if(d.visible){d.geometry&&d.material&&W.push(d);for(const w of d.children)H(w)}}function ie(d){ee.reversed!==d&&(ee.reversed=d,T&&T.clipControlEXT(T.LOWER_LEFT_EXT,d?T.ZERO_TO_ONE_EXT:T.NEGATIVE_ONE_TO_ONE_EXT),t.depthFunc(d?t.GEQUAL:t.LEQUAL))}function ce(d,w,{override:A=null,layers:p=1}={}){if(h)return;const M=!!(c&&c.reversed);ie(M);const y=M&&w.reversedProjection||w.projection;d.updateWorld(null),F++,W.length=0,H(d),W.sort((z,U)=>!!z.material.blend-!!U.material.blend||z.order-U.order);for(const z of W){if(!(z.layers&p))continue;if(w.sees&&!w.sees(z)){l.culled++;continue}const U=A?A.depthOnly&&z.material.cast||A:z.material,G=R(U);f!==G&&(t.useProgram(G.handle),f=G),Y(U);const I=G.builtin;I.modelMatrix&&I.modelMatrix.set(z.world),I.viewMatrix&&I.viewMatrix.set(w.view),I.projectionMatrix&&I.projectionMatrix.set(y),I.cameraPosition&&I.cameraPosition.set(w.position),I.tBones&&B(I.tBones,z.skin),Z=z,te(G,U.uniforms),x(z.geometry,G)}Z=null,t.bindVertexArray(null)}function de(d,w){if(h)return;const A=R(w);f!==A&&(t.useProgram(A.handle),f=A),ie(!!(c&&c.reversed)),Y(w),A.builtin.tBones&&B(A.builtin.tBones,null),te(A,w.uniforms),x(d,A),t.bindVertexArray(null)}return{backend:"webgl2",gl:t,canvas:e,stats:l,texture:b,texture3D:O,target:K,setTarget:fe,viewport:me,clear:ve,render:ce,draw:de,program:R,get floatTargets(){return v},get drawing(){return Z},get reversedDepth(){return!!T},flush(){},_k:{use(d){const w=R(d);return f!==w&&(t.useProgram(w.handle),f=w),te(w,d.uniforms),w},bind:L,gpu:S},get lost(){return h},onRestore(d){return k.add(d),()=>k.delete(d)},setSize(d,w){g=e.width=Math.max(1,Math.round(d)),m=e.height=Math.max(1,Math.round(w)),c||t.viewport(0,0,g,m)},get width(){return u?u.width:g},get height(){return u?u.height:m},screen(d=null){u=d,c||fe(null)},dispose(){for(const d of i.values())t.deleteProgram(d.handle);i.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function In(e,n,a,r){if(e.lost)return;if(e._feedback){e._feedback(n,a,r);return}const t=e.gl,o=e._k;if(r.lookup)for(const u of Object.values(r.lookup)){const g=o.gpu(n),m=n.attributes[u],f=g.buffer(u),h=m.data.length/m.size,v=Math.min(h,1024),E=Math.floor(h/v);let T=g.lookups.get(u);T||g.lookups.set(u,T=e.texture({width:v,height:E,format:["","r32f","rg32f","rgb32f","rgba32f"][m.size],filter:"nearest"})),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,f),t.bindTexture(t.TEXTURE_2D,T.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,v,E,[0,t.RED,t.RG,t.RGB,t.RGBA][m.size],t.FLOAT,0),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,null),r.uniforms["t_"+u].value=T}const s=o.use(r),i=o.gpu(a),l=Object.values(r.feedback).map(u=>i.buffer(u));o.bind(n,s),t.bindBuffer(t.ARRAY_BUFFER,null);const c=e.stats.restored;(!o.tf||o.tfMade!==c)&&(o.tf=t.createTransformFeedback(),o.tfMade=c),t.bindTransformFeedback(t.TRANSFORM_FEEDBACK,o.tf);for(let u=0;u<l.length;u++)t.bindBufferBase(t.TRANSFORM_FEEDBACK_BUFFER,u,l[u]);t.enable(t.RASTERIZER_DISCARD),t.beginTransformFeedback(t.POINTS),t.drawArrays(t.POINTS,0,n.count),t.endTransformFeedback(),t.disable(t.RASTERIZER_DISCARD);for(let u=0;u<l.length;u++)t.bindBufferBase(t.TRANSFORM_FEEDBACK_BUFFER,u,null);t.bindTransformFeedback(t.TRANSFORM_FEEDBACK,null),t.bindVertexArray(null),e.stats.calls++}function Bn(e,n,a){const r=e/2,t=n/2,o=a/2,s=[],i=(l,c,u,g)=>s.push(...l,...c,...u,...l,...u,...g);return i([-r,-t,o],[r,-t,o],[r,t,o],[-r,t,o]),i([r,-t,-o],[-r,-t,-o],[-r,t,-o],[r,t,-o]),i([r,-t,o],[r,-t,-o],[r,t,-o],[r,t,o]),i([-r,-t,-o],[-r,-t,o],[-r,t,o],[-r,t,-o]),i([-r,t,o],[r,t,o],[r,t,-o],[-r,t,-o]),i([-r,-t,-o],[r,-t,-o],[r,-t,o],[-r,-t,o]),s}function Bt(e,n,a=10,{top:r=e,open:t=!1}={}){const o=n/2,s=[];for(let i=0;i<a;i++){const l=i/a*Math.PI*2,c=(i+1)/a*Math.PI*2,u=Math.sin(l),g=Math.cos(l),m=Math.sin(c),f=Math.cos(c),h=u*e,v=g*e,E=m*e,T=f*e,_=u*r,k=g*r,P=m*r,D=f*r;e>0&&s.push(h,-o,v,E,-o,T,P,o,D),r>0&&s.push(h,-o,v,P,o,D,_,o,k),!t&&(r>0&&s.push(0,o,0,_,o,k,P,o,D),e>0&&s.push(0,-o,0,E,-o,T,h,-o,v))}return s}var $n=(e,n,a=10)=>Bt(e,n,a,{top:0});function $t(e=1,n=2){const a=(1+Math.sqrt(5))/2,r=[],t=n+1,o=[[-1,a,0],[1,a,0],[-1,-a,0],[1,-a,0],[0,-1,a],[0,1,a],[0,-1,-a],[0,1,-a],[a,0,-1],[a,0,1],[-a,0,-1],[-a,0,1]],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],i=(c,u,g)=>[c[0]+(u[0]-c[0])*g,c[1]+(u[1]-c[1])*g,c[2]+(u[2]-c[2])*g],l=c=>{const u=e/Math.hypot(c[0],c[1],c[2]);r.push(c[0]*u,c[1]*u,c[2]*u)};for(let c=0;c<s.length;c+=3){const u=o[s[c]],g=o[s[c+1]],m=o[s[c+2]],f=[];for(let h=0;h<=t;h++){const v=i(u,m,h/t),E=i(g,m,h/t),T=t-h,_=[];for(let k=0;k<=T;k++)_.push(T===0?v:i(v,E,k/T));f.push(_)}for(let h=0;h<t;h++)for(let v=0;v<2*(t-h)-1;v++){const E=v>>1;v%2===0?(l(f[h][E+1]),l(f[h+1][E]),l(f[h][E])):(l(f[h][E+1]),l(f[h+1][E+1]),l(f[h+1][E]))}}return r}function Gn(e=1){const n=e,a=[];for(const r of[1,-1])for(let t=0;t<4;t++){const o=[[n,0,0],[0,0,-n],[-n,0,0],[0,0,n]][t],s=[[n,0,0],[0,0,-n],[-n,0,0],[0,0,n]][(t+1)%4];r>0?a.push(0,n,0,...o,...s):a.push(0,-n,0,...s,...o)}return a}function Vn(e,n,a=24,r=8){const t=[],o=(s,i)=>{const l=s/a*Math.PI*2,c=i/r*Math.PI*2,u=e+Math.cos(c)*n;return[Math.sin(l)*u,Math.sin(c)*n,Math.cos(l)*u]};for(let s=0;s<a;s++)for(let i=0;i<r;i++){const l=o(s,i),c=o(s+1,i),u=o(s+1,i+1),g=o(s,i+1);t.push(...l,...c,...u,...l,...u,...g)}return t}function jn(e,n){const a=e/2,r=n/2;return[-a,-r,0,a,-r,0,a,r,0,-a,-r,0,a,r,0,-a,r,0]}function Wn(e,n=e){const a=e/2,r=n/2;return[-a,0,r,a,0,r,a,0,-r,-a,0,r,a,0,-r,-a,0,-r]}function Hn(e,n=0){const a=e.length/3,r=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let i=0;i<e.length;i+=9){const l=e[i+3]-e[i],c=e[i+4]-e[i+1],u=e[i+5]-e[i+2],g=e[i+6]-e[i],m=e[i+7]-e[i+1],f=e[i+8]-e[i+2];t[i/3]=c*f-u*m,t[i/3+1]=u*g-l*f,t[i/3+2]=l*m-c*g}if(n<=0){for(let i=0;i<a;i++){const l=Math.floor(i/3)*3,c=Math.hypot(t[l],t[l+1],t[l+2])||1;r[i*3]=t[l]/c,r[i*3+1]=t[l+1]/c,r[i*3+2]=t[l+2]/c}return r}const o=Math.cos(n*Math.PI/180),s=new Map;for(let i=0;i<a;i++){const l=Math.round(e[i*3]*1e4)+","+Math.round(e[i*3+1]*1e4)+","+Math.round(e[i*3+2]*1e4),c=s.get(l);c?c.push(i):s.set(l,[i])}for(const i of s.values())for(const l of i){const c=Math.floor(l/3)*3,u=Math.hypot(t[c],t[c+1],t[c+2])||1;let g=0,m=0,f=0;for(const v of i){const E=Math.floor(v/3)*3,T=Math.hypot(t[E],t[E+1],t[E+2]);T>0&&(t[c]*t[E]+t[c+1]*t[E+1]+t[c+2]*t[E+2])/(u*T)>=o&&(g+=t[E],m+=t[E+1],f+=t[E+2])}const h=Math.hypot(g,m,f)||1;r[l*3]=g/h,r[l*3+1]=m/h,r[l*3+2]=f/h}return r}var Xn=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Gt=null,qn=()=>Gt||(Gt=new De({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}})),Se={aces:`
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
`};function Ae(e,n={},{defines:a={},blend:r=null}={}){const t=ke({vertex:Xn,fragment:e,uniforms:n,defines:a,blend:r,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(o,s=null,i=null){o.setTarget(s),i&&o.viewport(i[0],i[1],i[2],i[3]),o.draw(qn(),t),i&&o.viewport()}}}var Yn=`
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
`,Kn=`
in vec2 vUv; out vec4 o;
uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uSpread;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0;
  s += (texture(tLow, vUv + vec2(t.x, 0.0)).rgb + texture(tLow, vUv - vec2(t.x, 0.0)).rgb + texture(tLow, vUv + vec2(0.0, t.y)).rgb + texture(tLow, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tLow, vUv + t).rgb + texture(tLow, vUv - t).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb + texture(tLow, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(s / 16.0 * uSpread + texture(tHigh, vUv).rgb, 1.0);
}
`;function Zn(e,{levels:n=5,threshold:a=1,knee:r=.5,spread:t=1}={}){const o=Ae(Yn,{tSrc:{value:null},uTexel:{value:[0,0]},uThreshold:{value:a},uKnee:{value:r},uFirst:{value:0}}),s=Ae(Kn,{tLow:{value:null},tHigh:{value:null},uTexel:{value:[0,0]},uSpread:{value:t}});let i=[],l=[],c=1,u=1;const g=()=>{for(const m of[...i,...l])m.dispose();i=[],l=[]};return{uniforms:{threshold:o.uniforms.uThreshold,knee:o.uniforms.uKnee,spread:s.uniforms.uSpread},setSize(m,f){g(),c=m,u=f;for(let h=0;h<n;h++){const v=Math.max(2,m>>h+1),E=Math.max(2,f>>h+1);i.push(e.target(v,E)),h<n-1&&l.push(e.target(v,E))}},render(m){if(!i.length)return m;for(let h=0;h<i.length;h++){const v=h===0?c:i[h-1].width,E=h===0?u:i[h-1].height;o.uniforms.tSrc.value=h===0?m:i[h-1].texture,o.uniforms.uTexel.value=[1/v,1/E],o.uniforms.uFirst.value=h===0?1:0,o.render(e,i[h])}let f=i[i.length-1];for(let h=i.length-2;h>=0;h--)s.uniforms.tLow.value=f.texture,s.uniforms.tHigh.value=i[h].texture,s.uniforms.uTexel.value=[1/f.width,1/f.height],s.render(e,l[h]),f=l[h];return f.texture},dispose(){g()}}}var Vt=(e,n)=>`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor;${n?" uniform sampler2D tBloom; uniform float uBloom;":""}
uniform float uExposure; uniform float uVignette; uniform float uGrain; uniform float uTime;
${e==="aces"?Se.aces:e==="none"?"":Se.acesHill}${Se.srgb}${Se.hash}
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  ${n?"c += texture(tBloom, vUv).rgb * uBloom;":""}
  vec2 d = vUv - 0.5;
  c *= uExposure * (1.0 - uVignette * dot(d, d) * 2.0);
  c = toSRGB(${e==="aces"?"aces(c)":e==="none"?"clamp(c, 0.0, 1.0)":"acesHill(c)"});
  c += (hash12(gl_FragCoord.xy + uTime * 61.0) - 0.5) * uGrain;
  o = vec4(c, 1.0);
}`;function Jn({exposure:e=1,bloom:n=.5,threshold:a=1,knee:r=.5,levels:t=5,spread:o=1,samples:s=4,vignette:i=0,grain:l=0,tone:c="hill",passes:u=[]}={}){return g=>{const{renderer:m,scene:f,camera:h,background:v=()=>[0,0,0],reversed:E=!1}=g,T=n?Zn(m,{levels:t,threshold:a,knee:r,spread:o}):null,_={tColor:{value:null},uExposure:{value:e},uVignette:{value:i},uGrain:{value:l},uTime:{value:0}};T&&(_.tBloom={value:null},_.uBloom={value:Number(n)||0});const k=Ae(Vt(c,!!T),_),P=T&&{kind:"bloom",off:!1};let D=null;const R=u.map(Y=>Y(g)),S=R.filter(Y=>Y.stage!=="screen"),L=R.filter(Y=>Y.stage==="screen"),q=R.some(Y=>Y.depth);let b=null,O=[],V=[],K=1,j=1,fe=1;const X=Y=>Y<=.04045?Y/12.92:Math.pow((Y+.055)/1.055,2.4),me=()=>{b?.dispose();for(const Y of[...O,...V])Y.dispose()},ve=()=>{me();const Y=Math.max(2,Math.round(K*fe)),te=Math.max(2,Math.round(j*fe));b=m.target(Y,te,{depth:q?"texture":!0,samples:s,reversed:E}),O=S.slice(0,2).map(()=>m.target(Y,te)),V=L.slice(0,2).map(()=>m.target(Y,te,{format:"rgba8"})),T?.setSize(Y,te);for(const x of R)x.setSize?.(Y,te)},ee={uniforms:{exposure:_.uExposure,bloom:_.uBloom||{value:0},vignette:_.uVignette,grain:_.uGrain},passes:R,glow:P,held:!1,render(Y=0){b||ve();const te=v(),x={camera:h,dt:Y,width:b.width,height:b.height,pixelRatio:fe,depth:b.depthTexture,reversed:b.reversed,held:ee.held};m.setTarget(b),m.clear(X(te[0]),X(te[1]),X(te[2]),1),m.render(f,h);let N=b.texture,F=0,B=0,W=0;for(const H of S)H.off||(H.render(N,O[F%2],x),N=O[F++%2].texture);_.tColor.value=N;const Z=T&&!P.off;Z&&(_.tBloom.value=T.render(N)),_.uTime.value=(_.uTime.value+Y)%64;for(const H of L)H.off||B++;(Z||!T?k:D||(D=Ae(Vt(c,!1),_))).render(m,B?V[0]:null);for(const H of L)H.off||H.render(V[W%2].texture,++W===B?null:V[W%2],x)},setSize(Y,te){K=Y,j=te,ve()},setPixelRatio(Y){fe=Y},dispose(){me(),T?.dispose();for(const Y of R)Y.dispose?.()}};return ee}}var re=8,Dr=re*6,Qn=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],ea=e=>Math.abs(e[1])>.99?[0,0,1]:[0,1,0],ta=94,na=Qn.map(e=>{const n=ea(e),a=[-e[0],-e[1],-e[2]],r=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]],t=[a[1]*r[2]-a[2]*r[1],a[2]*r[0]-a[0]*r[2],a[0]*r[1]-a[1]*r[0]];return[r,t,e]}),aa=(()=>{const e=a=>{const r=a.findIndex(t=>Math.abs(t)>.5);return(a[r]<0?"-":"")+"v."+"xyz"[r]},n=na.map((a,r)=>`{ q = vec3(${e(a[0])}, ${e(a[1])}, ${e(a[2])}); f = ${r}.0; }`);return`if (a.x >= a.y && a.x >= a.z) { if (v.x > 0.0) ${n[0]} else ${n[1]} } else if (a.y >= a.z) { if (v.y > 0.0) ${n[2]} else ${n[3]} } else { if (v.z > 0.0) ${n[4]} else ${n[5]} }`})();function ut(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let a=e.replace("#","");a.length===3&&(a=a[0]+a[0]+a[1]+a[1]+a[2]+a[2]),n=parseInt(a,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function he(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:ut(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function ra(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):ut(e)}var Qe=`
uniform vec3 uSkyLight;          // light from above and from below: colour × strength
uniform vec3 uGroundLight;
uniform vec3 uSunDir;            // towards the sun
uniform vec3 uSunLight;
uniform mat4 uSunVP[4];          // the world as the sun sees it: one for each cascade of its shadow (one, when there are none)
uniform vec4 uSunTile[4];        // the part of the map a cascade is drawn in: its corner and its width, and how much further to step off the surface there
uniform sampler2DShadow tSunShadow;
uniform vec3 uSunShadow;         // how many cascades (0: the sun casts no shadows) · one texel · how far to step off the surface
uniform vec4 uPointPos[${re}];        // where a lamp is, and how far it reaches (0: no limit)
uniform vec4 uPointLight[${re}];      // its colour × strength, and how fast it fades
uniform vec4 uPointDir[${re}];
uniform vec4 uPointCone[${re}];
uniform mat4 uLampVP[${re}];           // what a cone sees of the scene, for its shadow
uniform vec4 uLampTile[${re}];         // a lamp's tile in the shadow map; for a lamp all round, the first of its six (three to a row)
uniform vec3 uF0More;                           // a surface that is not a metal throws back 0.04 of the light, seen square on (glass, plastic, paint): this much more, or less (physical(): ior, specular)
uniform sampler2DShadow tLampShadow;
uniform float uLampMap;
uniform vec3 uFogColor;
uniform vec3 uFog;               // near, far (0: none), density
uniform float uScreen;           // 1: this picture goes straight to the screen
${Se.acesHill}
${Se.srgb}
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
float lampShadow(int i, vec4 k, vec3 P, vec3 N) {
  int n = int(k.z + 0.5);
  if (n == 0) return 1.0;
  vec4 tile = uLampTile[i];
  vec3 s;
  if (n > 1) {
    // a lamp all round: which of its six looks the point is in, and where in it, from the lamp's place alone
    vec3 v = P + N * k.w - uPointPos[i].xyz, a = abs(v), q = vec3(0.0);
    float f = 0.0;
    ${aa}
    if (q.z <= 0.0) return 1.0;
    float span = k.y - k.x;                        // its near in x, its far in y
    s = vec3(q.xy * (${(1/Math.tan(ta*Math.PI/360)).toFixed(8)} / q.z), (k.y + k.x) / span - 2.0 * k.y * k.x / (span * q.z)) * 0.5 + 0.5;
    tile.xy += vec2(mod(f, 3.0), floor(f / 3.0)) * tile.zw;
  } else {
    vec4 c = uLampVP[i] * vec4(P + N * k.w, 1.0);
    if (c.w <= 0.0) return 1.0;
    s = c.xyz / c.w * 0.5 + 0.5;
  }
  if (s.z >= 1.0) return 1.0;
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
  return light * (fade * lampShadow(i, uPointCone[i], P, N));
}
/*env-decl*/
vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {
  vec3 matte = albedo * (1.0 - metalness), f0 = mix(vec3(0.04) + uF0More, albedo, metalness);
  float a = max(roughness, 0.0525); a *= a; float a2 = a * a;
  vec3 c = matte / PI * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y);
  // a metal has no colour of its own to show: it shows the sky and the ground it mirrors (blurred as it gets rougher)
  if (metalness > 0.0) c += f0 * metalness / PI * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * mix(reflect(-V, N).y, N.y, roughness));
  /*env-use*/
  c *= open;
  c += glint(uSunDir, uSunLight * shadowed, N, V, matte, f0, a2);
  for (int i = 0; i < ${re}; i++) {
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
`;function jt(){const e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:new Float32Array(64)},uSunTile:{value:new Float32Array([0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1])},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(re*4)},uPointLight:{value:new Float32Array(re*4)},uPointDir:{value:new Float32Array(re*4).fill(-2)},uPointCone:{value:new Float32Array(re*4)},uLampVP:{value:new Float32Array(re*16)},uLampTile:{value:new Float32Array(re*4)},tLampShadow:{value:null},uLampMap:{value:1},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1},uF0More:{value:[0,0,0]}};let n=null,a=[0,0,0],r=[0,0,0],t=[0,0,0],o=null,s=null,i=[5,10,5],l=[0,0,0];const c=()=>{for(let f=0;f<3;f++)e.uSkyLight.value[f]=r[f]+a[f],e.uGroundLight.value[f]=t[f]+a[f]},u=Array.from({length:re},()=>({on:!1,cone:!1,position:[0,0,0],dir:[0,-1,0],angle:0,reach:0})),g=f=>((!s||s.of!==f)&&(s?.tex.dispose(),s={of:f,tex:f.texture({width:1,height:1,format:"depth",compare:!0})}),s.tex),m={uniforms:e,_lit:[],_env:null,_owned:new Set,_lamps:u,get _sun(){return{from:i,to:l}},_lampless(f){const h=e.uPointCone.value;for(let v=0;v<re;v++)h[v*4+1]=h[v*4+2]=0;return e.tLampShadow.value=g(f),m},sky(f="#ffffff",h="#000000",v=1){return r=he(f).map(E=>E*v),t=he(h).map(E=>E*v),c(),m},ambient(f="#ffffff",h=0){return a=he(f).map(v=>v*h),c(),m},sun(f=[5,10,5],h="#ffffff",v=1,E=[0,0,0]){const T=[f[0]-E[0],f[1]-E[1],f[2]-E[2]],_=Math.hypot(T[0],T[1],T[2])||1,k=he(h);return e.uSunDir.value=[T[0]/_,T[1]/_,T[2]/_],e.uSunLight.value=[k[0]*v,k[1]*v,k[2]*v],i=[f[0],f[1],f[2]],l=[E[0],E[1],E[2]],m},point(f,h,v="#ffffff",E=1,T=0,_=2){if(f<0||f>=re)return m;const k=he(v);e.uPointPos.value.set([h[0],h[1],h[2],T],f*4),e.uPointLight.value.set([k[0]*E,k[1]*E,k[2]*E,_],f*4),e.uPointDir.value[f*4+3]=-2;const P=u[f];return P.on=E>0,P.cone=!1,P.reach=T,P.position[0]=h[0],P.position[1]=h[1],P.position[2]=h[2],m},spot(f,h,v=[0,0,0],E="#ffffff",T=1,{angle:_=30,penumbra:k=.2,reach:P=0,decay:D=2}={}){if(f<0||f>=re)return m;m.point(f,h,E,T,P,D);const R=[v[0]-h[0],v[1]-h[1],v[2]-h[2]],S=Math.hypot(R[0],R[1],R[2])||1,L=Math.min(89,Math.max(1,_))*Math.PI/180,q=Math.cos(L),b=Math.max(q+1e-4,Math.cos(L*(1-Math.min(1,Math.max(0,k)))));e.uPointDir.value.set([R[0]/S,R[1]/S,R[2]/S,q],f*4),e.uPointCone.value[f*4]=b;const O=u[f];return O.cone=!0,O.angle=L*180/Math.PI,O.dir[0]=R[0]/S,O.dir[1]=R[1]/S,O.dir[2]=R[2]/S,m},fog(f,{near:h=0,far:v=0,density:E=0}={}){return n=f??null,e.uFog.value=f==null?[0,0,0]:[h,v,E],m.toScreen(e.uScreen.value>.5)},castShadows(f,h,{size:v=1024,extent:E=10,near:T=.5,far:_=200,layers:k=2,bias:P=.04}={}){(!o||o.size!==v||o.of!==f)&&(o?.target.dispose(),o={size:v,of:f,target:f.target(v,v,{depth:"shadow"}),camera:new Dt,depth:sa()});const D=e.uSunDir.value,R=o.camera,S=Math.hypot(i[0]-l[0],i[1]-l[1],i[2]-l[2])||20;return R.ortho(-E,E,-E,E,T,_),R.place([l[0]+D[0]*S,l[1]+D[1]*S,l[2]+D[2]*S],l,Math.abs(D[1])>.99?[0,0,1]:[0,1,0]),f.setTarget(o.target),f.clear(0,0,0,0),f.render(h,R,{override:o.depth,layers:k}),e.uSunVP.value.set(R.viewProjection,0),e.uSunTile.value.set([0,0,1,1],0),e.tSunShadow.value=o.target.depthTexture,e.uSunShadow.value=[1,1/v,P],e.tLampShadow.value||m._lampless(f),m},noShadows(f){const h=s&&s.tex;return e.tSunShadow.value=g(f),e.uSunShadow.value=[0,0,0],(!e.tLampShadow.value||e.tLampShadow.value===h)&&m._lampless(f),m},dispose(){o?.target.dispose(),s?.tex.dispose(),o=s=null;for(const f of[...m._owned])f.dispose();m._owned.clear()},toScreen(f){return e.uScreen.value=f?1:0,n!=null&&(e.uFogColor.value=f?ra(n):he(n)),m}};return m}var Wt=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,ft=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${Wt}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,oa=`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
${Qe}
void main() {
  vec3 N = uSurface.z > 0.5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vN);
  if (!gl_FrontFacing && uSurface.z < 0.5) N = -N;
  vec3 c = shade(uColor * vColor, N, vW, normalize(cameraPosition - vW), uSurface.x, uSurface.y, uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0) + uEmissive;
  o = vec4(finish(c, vDepth), uOpacity);
}
`,ia=`
in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 uColor; uniform float uOpacity;
${Qe}
void main() { o = vec4(finish(uColor * vColor, vDepth), uOpacity); }
`,sa=()=>{const e=ke({vertex:ft,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});return e.depthOnly=!0,e};function la(e,n){return e._lit?.push(new WeakRef(n)),e._env?.(n),n}function Ht(e,n){return e.set=a=>(n(a),e),e}function Xt(e,n={}){const a={color:"#ffffff",emissive:"#000000",emissiveIntensity:1,roughness:1,metalness:0,flatShading:!1,receiveShadow:!1,opacity:1,side:"front",...n},r={...e.uniforms,uColor:{value:[1,1,1]},uEmissive:{value:[0,0,0]},uSurface:{value:[1,0,0,0]},uOpacity:{value:1}},t=ke({vertex:ft,fragment:oa,uniforms:r,cull:a.side==="double"?"none":a.side==="back"?"front":"back",blend:a.opacity<1?"alpha":null,depthWrite:a.opacity>=1});t.still=!0;const o=s=>{Object.assign(a,s),r.uColor.value=he(a.color);const i=he(a.emissive),l=Number(a.emissiveIntensity??1);r.uEmissive.value=[i[0]*l,i[1]*l,i[2]*l],r.uSurface.value=[Number(a.roughness),Number(a.metalness),a.flatShading?1:0,a.receiveShadow?1:0],r.uOpacity.value=Number(a.opacity),t.blend=a.opacity<1?"alpha":null,t.depthWrite=a.opacity>=1};return o({}),la(e,t),Ht(t,o)}function ca(e,n={}){const a={color:"#ffffff",opacity:1,side:"front",blend:null,...n},r={...e.uniforms,uColor:{value:[1,1,1]},uOpacity:{value:1}},t=ke({vertex:ft,fragment:ia,uniforms:r,cull:a.side==="double"?"none":a.side==="back"?"front":"back"});t.still=!0;const o=s=>{Object.assign(a,s),r.uColor.value=he(a.color),r.uOpacity.value=Number(a.opacity),t.blend=a.blend||(a.opacity<1?"alpha":null),t.depthWrite=!t.blend};return o({}),Ht(t,o)}var ua=`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
uniform vec2 uMaps;              // how deep the normal map cuts, and below what alpha a pixel is not drawn
uniform sampler2D tMap; uniform sampler2D tNormalMap; uniform sampler2D tSurfaceMap; uniform sampler2D tEmissiveMap; uniform sampler2D tOcclusionMap; uniform float uOcclusion;
${Qe}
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
`;function fa(e,n={}){const a={map:null,normalMap:null,normalScale:1,surfaceMap:null,emissiveMap:null,occlusionMap:null,occlusionStrength:1,alphaTest:0,transparent:!1,...n},r=Xt(e,n),t=r.uniforms,o=r.set;Object.assign(t,{uMaps:{value:[1,0]},tMap:{value:null},tNormalMap:{value:null},tSurfaceMap:{value:null},tEmissiveMap:{value:null},tOcclusionMap:{value:null},uOcclusion:{value:1}}),r.fragment=ua,r._env=!1;let s=null;return r.set=(i={})=>{o(i),Object.assign(a,i),t.uMaps.value=[Number(a.normalScale),Number(a.alphaTest)],t.tMap.value=a.map,t.tNormalMap.value=a.normalMap,t.tSurfaceMap.value=a.surfaceMap,t.tEmissiveMap.value=a.emissiveMap,t.tOcclusionMap.value=a.occlusionMap,t.uOcclusion.value=Number(a.occlusionStrength),a.transparent&&(r.blend="alpha",r.depthWrite=!1);const l={};a.map&&(l.MAP=1),a.normalMap&&(l.NORMAL_MAP=1),a.surfaceMap&&(l.SURFACE_MAP=1),a.emissiveMap&&(l.EMISSIVE_MAP=1),a.occlusionMap&&(l.OCCLUSION_MAP=1),a.alphaTest>0&&(l.ALPHA_TEST=1);const c=Object.keys(l).join();return c!==s&&(s=c,r.defines=r._env?r._envLive?{...l,ENV:1,ENV_LIVE:1}:{...l,ENV:1}:l,r._key=null),r},r.set({}),e._env?.(r),r}var da=`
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
  for (int i = 0; i < ${re}; i++) {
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
  for (int i = 0; i < ${re}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += sheenOf(normalize(uPointPos[i].xyz - P), light, N, V, r);
  }
  // from all round: the edge of the shape catches the sky
  return c + mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y) * (pow(1.0 - max(dot(N, V), 0.0), 3.0) / PI);
}
`,ha=`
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
`,pa=`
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
    for (int i = 0; i < ${re}; i++) {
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
`,ma=pa+`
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
`;function va(e,n={}){const a={clearcoat:0,clearcoatRoughness:.05,sheen:"#000000",sheenRoughness:.5,iridescence:0,iridescenceIOR:1.3,iridescenceThickness:400,iridescenceThicknessMinimum:100,anisotropy:0,anisotropyRotation:0,ior:1.5,specular:1,specularColor:"#ffffff",clearcoatMap:null,clearcoatRoughnessMap:null,iridescenceMap:null,iridescenceThicknessMap:null,...n},r=fa(e,n),t=r.uniforms,o=r.set;return t.uCoat={value:[0,.05,.5,0]},t.uSheen={value:[0,0,0]},t.uFilm={value:[0,1.3,400,0]},t.uBrush={value:[0,1,0,0]},t.uF0More={value:[0,0,0]},t.tCoatMap={value:null},t.uCoatMap={value:[0,0]},t.tFilmMap={value:null},t.uFilmMap={value:[0,0,100]},r.fragment=r.fragment.replace("/*more-decl*/",da+ha).replace("/*more-normal*/","vec3 Ng = N;").replace("/*more-use*/",ma),r._key=null,r.set=(s={})=>{o(s),Object.assign(a,s),t.uCoat.value=[Number(a.clearcoat),Number(a.clearcoatRoughness),Number(a.sheenRoughness),0],t.uSheen.value=he(a.sheen);const i=Number(a.iridescenceThickness)>0?Math.min(1,Math.max(0,Number(a.iridescence)||0)):0,l=Math.min(1,Math.max(0,Number(a.anisotropy)||0)),c=Number(a.anisotropyRotation)||0;t.uFilm.value=[i,Math.max(1,Number(a.iridescenceIOR)||1),Math.max(0,Number(a.iridescenceThickness)||0),0],t.uBrush.value=[l,Math.cos(c),Math.sin(c),0];const u=Math.max(1,Number(a.ior)||1.5),g=((u-1)/(u+1))**2*Math.min(1,Math.max(0,Number(a.specular??1))),m=he(a.specularColor);t.uF0More.value=[Math.min(1,g*m[0])-.04,Math.min(1,g*m[1])-.04,Math.min(1,g*m[2])-.04];const f=a.clearcoatMap||a.clearcoatRoughnessMap,h=a.iridescenceMap||a.iridescenceThicknessMap;t.tCoatMap.value=f||null,t.uCoatMap.value=[a.clearcoatMap?1:0,a.clearcoatRoughnessMap?1:0],t.tFilmMap.value=h||null,t.uFilmMap.value=[a.iridescenceMap?1:0,a.iridescenceThicknessMap?1:0,Math.max(0,Number(a.iridescenceThicknessMinimum)||0)];const v={...r.defines||{}},E=!!v.IRIDESCENCE+2*!!v.ANISOTROPY+4*!!v.COAT_MAP+8*!!v.FILM_MAP;return delete v.IRIDESCENCE,delete v.ANISOTROPY,delete v.GLINTS,delete v.COAT_MAP,delete v.FILM_MAP,i>0&&(v.IRIDESCENCE=v.GLINTS=1),l>0&&(v.ANISOTROPY=v.GLINTS=1),f&&(v.COAT_MAP=1),h&&i>0&&(v.FILM_MAP=1),E!==(i>0)+2*(l>0)+4*!!f+8*!!(h&&i>0)&&(r.defines=v,r._key=null),r},r.set({})}var ga=`
in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform mat4 viewMatrix;
uniform vec3 uColor; uniform float uOpacity;
`,Or=`${ga}
void main() {
  vec3 n = normalize(mat3(viewMatrix) * normalize(vN));
  if (!gl_FrontFacing) n = -n;
  o = vec4(n * 0.5 + 0.5, uOpacity);
}
`,Ve=e=>typeof e=="function"?e():e&&typeof e=="object"&&typeof e.get=="function"?e.get():e,je=`
uniform sampler2D tDepth; uniform mat4 uProj; uniform vec2 uDepthMap;
float depthAt(vec2 uv) { vec2 m = uDepthMap.x == 0.0 ? vec2(2.0, -1.0) : uDepthMap; return texture(tDepth, uv).x * m.x + m.y; }
bool skyAt(vec2 uv) { float d = texture(tDepth, uv).x; return uDepthMap.x == 1.0 ? d <= 0.0 : d >= 1.0; }
float viewZ(vec2 uv) { float n = depthAt(uv); return (uProj[3][2] - n * uProj[3][3]) / (n * uProj[2][3] - uProj[2][2]); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) * (uProj[2][3] * z + uProj[3][3]) - uProj[2].xy * z - uProj[3].xy) / vec2(uProj[0][0], uProj[1][1]), z); }
`,qt=()=>({tDepth:{value:null},uProj:{value:null},uDepthMap:{value:[2,-1]}});function Yt(e,n){e.tDepth.value=n.depth,e.uProj.value=n.reversed&&n.camera.reversedProjection||n.camera.projection,e.uDepthMap&&(e.uDepthMap.value=n.reversed?[1,0]:[2,-1])}function ba(e,{uniforms:n={},stage:a="light",depth:r=!1,defines:t={},update:o=null,name:s="",kind:i="pass"}={}){const l=({renderer:c})=>{const u={...n,tColor:{value:null},uPixel:{value:[1,1]}};r&&Object.assign(u,qt());const g=Ae(e,u,{defines:t});return{stage:a,depth:r,kind:i,name:s,setSize(m,f){u.uPixel.value=[1/m,1/f]},render(m,f,h){u.tColor.value=m,r&&Yt(u,h),o?.(h),g.render(c,f)}}};return l.uniforms=n,l}var xa=`
in vec2 vUv; out vec4 o;
uniform vec2 uPixel; uniform vec3 uAO;
${je}${Se.ign}
vec3 at(vec2 uv) { return viewAt((floor(uv / uPixel + 0.01) + 0.5) * uPixel); }
void main() {
  if (skyAt(vUv)) { o = vec4(1.0); return; }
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
}`,Kt=`
in vec2 vUv; out vec4 o;
uniform sampler2D tAO; uniform vec2 uStep; uniform vec3 uAO;
#ifdef LAST
uniform sampler2D tColor;
#endif
${je}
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
}`;function ya({radius:e=.5,strength:n=1,bias:a=.03,samples:r=12,scale:t=1,only:o=!1}={}){return({renderer:s})=>{const i={value:[.5,.03,1]},l=qt(),c=Ae(xa,{...l,uPixel:{value:[1,1]},uAO:i},{defines:{TAPS:Math.max(1,r|0)}}),u=Ae(Kt,{...l,tAO:{value:null},uStep:{value:[0,0]},uAO:i}),g=Ae(Kt,{...l,tAO:{value:null},tColor:{value:null},uStep:{value:[0,0]},uAO:i},{defines:{LAST:o?2:1}});let m=null,f=null;return{stage:"light",depth:!0,kind:"ambientOcclusion",setSize(h,v){m?.dispose(),f?.dispose();const E=Math.max(2,Math.round(h*t)),T=Math.max(2,Math.round(v*t));m=s.target(E,T,{format:"rgba8"}),f=s.target(E,T,{format:"rgba8"}),c.uniforms.uPixel.value=[1/h,1/v],u.uniforms.uStep.value=[1/E,0],g.uniforms.uStep.value=[0,1/T]},render(h,v,E){i.value=[Ve(e),Ve(a),Ve(n)],Yt(l,E),c.render(s,m),u.uniforms.tAO.value=m.texture,u.render(s,f),g.uniforms.tAO.value=f.texture,g.uniforms.tColor.value=h,g.render(s,v)},dispose(){m?.dispose(),f?.dispose()}}}}var wa=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec3 uLens;
${je}${Se.ign}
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
}`;function _a({focus:e=5,aperture:n=.015,most:a=.02,samples:r=24}={}){const t={value:[5,.015,.02]};return ba(wa,{kind:"depthOfField",depth:!0,uniforms:{uLens:t},defines:{TAPS:Math.max(1,r|0)},update(){t.value=[Ve(e),Ve(n),Ve(a)]}})}var Ur=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${je}
void main() {
  float behind = -viewZ(gl_FragCoord.xy * uPixel);
  o = vec4(1.0, vDepth <= behind + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0, 0.0, 1.0);
}`,Ir=1<<20,Br=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${je}
void main() { o = vec4(vDepth <= -viewZ(gl_FragCoord.xy * uPixel) + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0); }`,$r=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec4 uMirror; uniform vec4 uRay;
#ifdef OF
uniform sampler2D tMask;
#endif
${je}${Se.ign}
vec3 at(vec2 uv) { return viewAt((floor(uv / uPixel + 0.01) + 0.5) * uPixel); }
vec2 seen(vec3 p) { vec4 c = uProj * vec4(p, 1.0); return c.xy / c.w * 0.5 + 0.5; }
void main() {
  vec4 c = texture(tColor, vUv);
  o = c;
  float on = uMirror.x;
#ifdef OF
  on *= texture(tMask, vUv).x;
#endif
  if (on <= 0.0 || skyAt(vUv)) return;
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
  if (skyAt(hit)) return;
  // a rough surface shows it blurred, more the further off the thing is
  vec3 shown = vec3(0.0);
  float blur = uMirror.z * far / max(-P.z, 0.001), turn = jitter * 6.2832;
  for (int i = 0; i < 6; i++) { float a = turn + float(i) * 2.39996, q = sqrt((float(i) + 0.5) / 6.0) * blur; shown += texture(tColor, hit + vec2(cos(a), sin(a)) * q * vec2(uPixel.y / uPixel.x, 1.0) * 0.5).rgb; }
  vec2 edge = min(hit, 1.0 - hit);
  float fade = smoothstep(0.0, uMirror.w, min(edge.x, edge.y)) * back * (1.0 - smoothstep(0.7, 1.0, far / reach));
  o = vec4(c.rgb + shown / 6.0 * (on * mirrors * fade), c.a);
}`,Gr=`
in vec3 position; in mat4 instanceMatrix;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform mat4 uWasMoved; uniform mat4 uWasVP;
${Wt}
out vec4 vNow; out vec4 vWas;
void main() {
  vec4 w = skinned(modelMatrix * instanceMatrix) * vec4(position, 1.0);
  vNow = projectionMatrix * (viewMatrix * w);
  vWas = uWasVP * (uWasMoved * w);                 // where the mesh was, through the eye as it was (bones as they are now)
  gl_Position = vNow;
}`,Vr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform mat4 uBefore; uniform vec2 uSmear; uniform vec2 uDepthMap;
#ifdef OBJECTS
uniform sampler2D tWay; uniform float uWide;
#endif
${Se.ign}
void main() {
  vec4 was = uBefore * vec4(vUv * 2.0 - 1.0, texture(tDepth, vUv).x * uDepthMap.x + uDepthMap.y, 1.0);
  vec2 way = was.w > 0.0 ? vUv - (was.xy / was.w * 0.5 + 0.5) : vec2(0.0);
#ifdef OBJECTS
  vec4 own = texture(tWay, vUv);
  if (own.a > 0.5) way = own.xy;                    // what is drawn here says itself how far it has come
  // … and a fast thing beside this point, whose way passes over it, smears over it
  float best = dot(way, way);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.78539816;
    vec2 off = vec2(cos(a) / uWide, sin(a)) * (uSmear.y * 0.5);
    vec4 by = texture(tWay, vUv + off);
    float l2 = dot(by.xy, by.xy);
    if (by.a < 0.5 || l2 <= best) continue;
    vec2 dir = by.xy * inversesqrt(l2);
    float along = dot(-off, dir), aside = abs(off.x * dir.y - off.y * dir.x);
    if (abs(along) <= sqrt(l2) * 0.5 + 1e-4 && aside < uSmear.y * 0.2) { best = l2; way = by.xy; }
  }
#endif
  way *= uSmear.x;
  float far = length(way);
  if (far < 1e-5) { o = texture(tColor, vUv); return; }
  way *= min(1.0, uSmear.y / far);
  vec4 sum = vec4(0.0);
  float start = ign(gl_FragCoord.xy) - 0.5;
  for (int i = 0; i < TAPS; i++) sum += texture(tColor, vUv - way * ((float(i) + 0.5 + start) / float(TAPS) - 0.5));
  o = sum / float(TAPS);
}`,Ea=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16),Sa=e=>typeof globalThis.cancelAnimationFrame=="function"?globalThis.cancelAnimationFrame(e):clearTimeout(e),Ma=.1,xe=[],et=new Set,Ue=ge(!!globalThis.__clarityCheck),Ne=null,We=0,He=0,dt=1,ht=!1,qe=null,pt=0;function mt(e){if(!xe.length)return;const n=xe.slice();Pn(()=>{for(const a of n)if(!a.dead)try{a.fn(e,He)}catch(r){console.error("[Clarity frame]",r)}})}function vt(e,n){for(const a of[...et])try{a.render(e,n)}catch(r){console.error("[Clarity renderer]",r)}}function Zt(){if(ht||xe.length&&!Ue.peek())return!0;for(const e of et)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Xe(){if(Ne!=null)return;if(!qe){Ne=Ea(Jt);return}const e=pt;Ne=-1,qe(n=>{e===pt&&Jt(n)})}function Jt(e){Ne=null;const n=We?Math.max(0,(e-We)/1e3):0;We=e,ht=!1;const a=Ue.peek(),r=a?0:Math.min(n,Ma)*dt;a||(He+=r,mt(r)),vt(r,!a&&xe.length>0),Zt()?Xe():We=0}function Qt(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");const a={fn:e,priority:Number(n.priority)||0,dead:!1};let r=xe.findIndex(o=>o.priority>a.priority);r<0&&(r=xe.length),xe.splice(r,0,a);const t=()=>{if(a.dead)return;a.dead=!0;const o=xe.indexOf(a);o>=0&&xe.splice(o,1)};return n.own!==!1&&ot()&&ze(t),Xe(),t}var Ie={get paused(){return Ue.get()},pause(){Ue.set(!0)},resume(){Ue.peek()&&(Ue.set(!1),We=0,Xe())},toggle(){Ue.peek()?Ie.resume():Ie.pause()},get timeScale(){return dt},set timeScale(e){const n=Number(e);dt=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return He},set elapsed(e){const n=Number(e);Number.isFinite(n)&&n>=0&&(He=n)},get running(){return Ne!=null},get callbacks(){return xe.length},step(e=1/60){const n=Math.max(0,Number(e)||0);He+=n,mt(n),vt(n,xe.length>0)},advance(e,n=1/60){const a=Math.max(1e-4,Number(n)||.016666666666666666);let r=Math.max(0,Number(e)||0),t=0;for(;r>1e-9&&t<1e6;){const o=Math.min(a,r);He+=o,mt(o),r-=o,t++}return vt(0,xe.length>0),t},request(){ht=!0,Xe()},drive(e){Ne!=null&&!qe&&Sa(Ne),pt++,Ne=null,We=0,qe=typeof e=="function"?e:null,Zt()&&Xe()},get driven(){return qe!=null}};function Ta(e){return et.add(e),Xe(),()=>{et.delete(e)}}var gt="clarity-gl",Ye=2,en=e=>it(e)||typeof e=="function",oe=e=>it(e)?e.get():typeof e=="function"?e():e;function ne(e,n,a,r){n!==void 0&&(en(n)?Ge(()=>{const t=oe(n);st(()=>a(t)),e.__glctx?.invalidate(e,r)}):a(n))}function pe(e){return it(e)&&(e=e.peek()),typeof e=="function"?e:null}var ka=(...e)=>e.some(en)?()=>e.map(oe):e,Pe=(e,n=0)=>{const a=Number(e);return Number.isFinite(a)?a:n};function Aa(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=Pe(n[0]),e[1]=Pe(n[1]),e[2]=Pe(n[2]);return}"x"in n&&(e[0]=Pe(n.x)),"y"in n&&(e[1]=Pe(n.y)),"z"in n&&(e[2]=Pe(n.z))}}function Na(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function Pa(e){const n=e.__glnode;if(!n||e.__glkind==="scene")return;const a=Na(e);if(!a){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==a.__glnode&&a.__glnode.add(n),e.__glparent=a.__glnode,e.__glctx=a.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate(e,"added")}function Ra(e){const n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(e,"removed"),e.__glparent=null,e.__glctx=null)}var tn=!1;function bt(e,n){!tn&&typeof customElements<"u"&&(customElements.get(gt)||customElements.define(gt,class extends HTMLElement{connectedCallback(){Pa(this)}disconnectedCallback(){Ra(this)}}),tn=!0);const a=document.createElement(gt);return a.setAttribute("data-kind",e),a.style.display="none",a.__glnode=n,a.__glkind=e,n.kind??(n.kind=e),n._el=a,a}function xt(e,n){const a=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],r=kn(a);r&&e.appendChild(r)}var La=/^(position|rotation|scale)-([xyz])$/,Ca=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|poke(?:move|end)?|focus|blur|key(?:down|up))$/i;function tt(e,n,a){const r=bt(e,n);ne(r,a.name,o=>{n.name=o==null?"":String(o),o==null?r.removeAttribute("data-name"):r.setAttribute("data-name",n.name)});for(const o of["position","rotation","scale"])a[o]!==void 0&&ne(r,a[o],s=>Aa(n[o],s),o);for(const o of Object.keys(a)){const s=La.exec(o),i=!s&&Ca.exec(o),l=i&&pe(a[o]);if(s)ne(r,a[o],c=>{n[s[1]]["xyz".indexOf(s[2])]=Pe(c)},o);else if(l){const c=i[1].toLowerCase().replace("double","dbl");(n.on??(n.on={}))[c]=l,/^(focus|blur|key)/.test(c)||(r.__glon=!0)}}for(const o of["label","role","focusable","aria"])a[o]!==void 0&&ne(r,a[o],s=>{(n.a11y??(n.a11y={}))[o]=s});ne(r,a.pickable,o=>{n.pickable=o!==!1}),ne(r,a.visible,o=>{n.visible=o!==!1},"visible"),ne(r,a.castShadow,o=>{n.layers=o?n.layers|Ye:n.layers&~Ye}),ne(r,a.renderOrder,o=>{n.order=Pe(o)}),a.bake!==void 0&&ne(r,a.bake,o=>{n.bake=o!==!1});const t=a.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),r}var nn={box:(e=1,n=1,a=1)=>[Bn(e,n,a),0],sphere:(e=1,n=3)=>[$t(e,n),60],icosahedron:(e=1,n=0)=>[$t(e,n),0],octahedron:(e=1)=>[Gn(e),0],plane:(e=1,n=1)=>[jn(e,n),0],ground:(e=1,n=1)=>[Wn(e,n),0],cylinder:(e=1,n=1,a=24,r=e)=>[Bt(e,n,a,{top:r}),40],cone:(e=1,n=1,a=24)=>[$n(e,n,a),40],torus:(e=1,n=.4,a=32,r=12)=>[Vn(e,n,a,r),80]};function Fa(e,n,a){if(e instanceof De)return[e,!1];let r,t=a??0;if(Array.isArray(e)||ArrayBuffer.isView(e))r=e;else{const o=nn[e??"box"];if(!o)throw new Error(`[clarity-gl] unknown geometry "${e}": use one of ${Object.keys(nn).join(", ")}, a triangle list or a Geometry`);const s=o(...Array.isArray(n)?n:n==null?[]:[n]);r=s[0],a==null&&(t=s[1])}return[new De({attributes:{position:{data:new Float32Array(r)},normal:{data:Hn(r,t)}}}),!0]}var an=["color","emissive","emissiveIntensity","roughness","metalness","flatShading","receiveShadow","opacity"];function Ke(e={}){return Fe(()=>{const n=new Oe,a=tt("mesh",n,e);let r=null,t=null;ne(a,ka(e.geometry,e.args,e.crease),([i,l,c])=>{const[u,g]=Fa(i,l,c);r&&r!==u&&r.dispose(),r=g?u:null,n.geometry=u},"geometry");const o={side:oe(e.side)??"front"};for(const i of an)e[i]!==void 0&&(o[i]=st(()=>oe(e[i])));const s=pe(e.material)||(oe(e.material)??"standard");a.__glonAttach=i=>{n.material||(typeof s=="object"?n.material=s:(t=(typeof s=="function"?s:s==="basic"?ca:Xt)(i.lights,o),n.material=t))},ne(a,e.params,i=>{i&&(Object.assign(o,i),t?.set(i))},"params");for(const i of an)e[i]!==void 0&&ne(a,e[i],l=>{o[i]=l,t?.set({[i]:l})},i);if(typeof s=="object"){for(const i of Object.values(s.uniforms))ne(a,i,()=>{},"a uniform");ne(a,e.uniforms,i=>{for(const l in i){const c=s.uniforms[l];c&&"value"in c?c.value=i[l]:s.uniforms[l]={value:i[l]}}})}return ze(()=>r?.dispose()),xt(a,e.children),a},"Mesh")}function za(e={}){return Fe(()=>{const n=tt("group",new Oe,e);return xt(n,e.children),n},"Group")}function rn(e,n,a){const r=(t={})=>Fe(()=>{const o=new Oe;o.light={kind:n,color:"#ffffff",intensity:1};const s=tt(e,o,t);return ne(s,t.color,i=>{i!=null&&(o.light.color=i)}),ne(s,t.intensity,i=>{i!=null&&(o.light.intensity=Number(i))}),a?.(s,o,t),s},e);return Object.defineProperty(r,"name",{value:e}),r}var Da=rn("HemisphereLight","sky",(e,n,a)=>{n.light.groundColor="#000000",ne(e,a.groundColor,r=>{r!=null&&(n.light.groundColor=r)})});function Oa(e,n,a){Object.assign(n.light,{distance:0,reach:0,decay:2,castShadow:!1,mapSize:512}),ne(e,a.distance,r=>{r!=null&&(n.light.distance=n.light.reach=Number(r))}),ne(e,a.decay,r=>{r!=null&&(n.light.decay=Number(r))}),ne(e,a.castShadow,r=>{n.light.castShadow=!!r}),ne(e,a.shadowMapSize,r=>{r!=null&&(n.light.mapSize=Number(r))})}var Ua=rn("PointLight","point",Oa),on=null,Ia="in vec2 position; out vec2 vUv; void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }",Ba="in vec2 vUv; out vec4 o; uniform sampler2D tMap; void main() { o = texture(tMap, vUv); }",yt=globalThis.__clarityCheck;function $a(e){on=typeof e=="function"?e:null}var Ga=(e,n)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-QD24FHXD.js").then(a=>a.webgpu(e,n)):null,sn=()=>import(import.meta.url).catch(()=>null),wt=new WeakMap,Va=e=>{const n=wt.get(e);return n?n.tools||(n.tools=import("./inspect-R5EV4GMY.js").then(a=>n.live=a.inspect(n.parts))):Promise.resolve(null)};function ja(e={}){return Fe(()=>{const n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+oe(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";const a=document.createElement("canvas");a.style.display="block",a.style.width="100%",a.style.height="100%",a.style.outline="none",n.appendChild(a);const r=new Dt,t=oe(e.camera)||{};r.perspective(t.fov??50,1,t.near??.1,t.far??1e3);const o=e.root||new Oe,s=oe(e.lights)||jt(),i=oe(e.quality);let l=null,c=null,u=!1,g=!0,m=0,f=null,h=null,v=[0,0,0],E=!1,T=null,_=!1,k=null,P=null,D=!1;const R=new Set;let S=[],L=[],q=null,b=null;const O=[],V=(p="invalidate()",M)=>{let y=0;for(;y<S.length&&(S[y]!==p||S[y+1]!==M);)y+=3;y<36&&(S[y]=p,S[y+1]=M,S[y+2]=(S[y+2]||0)+1)};let K=null;const j=()=>{if(K){const p=K;K=null,X.invalidate(p[0],p[1])}},fe=(p,M)=>(p&&p.__glkind?p.__glkind+(p.__glnode&&p.__glnode.name?' "'+p.__glnode.name+'"':""):String(p))+(M?": "+M:""),X={canvas:a,el:n,camera:r,scene:o,lights:s,get name(){return oe(e.name)??""},quality:i,get renderer(){return l},get backend(){return l?l.backend:null},get effects(){return c},get renders(){return m},get stats(){return l?l.stats:null},invalidate(p,M){g=!0,V(p,M),l&&Ie.request()},render(){l&&(V("render()"),w(0))},get why(){const p=[];for(let M=0;M<L.length;M+=3)p.push(fe(L[M],L[M+1])+(L[M+2]>1?" ×"+L[M+2]:""));return p},watch(p){return(q??(q=new Set)).add(p),()=>q.delete(p)},screenshot(p="image/png",M){return X.render(),l?a.toDataURL(p,M):""},inspect:()=>sn().then(p=>p&&p.inspectScene?p.inspectScene(X):null),announce(p,M){k?k.announce(p,M):P=[p,M]},get a11y(){return k}};n.__glscene=X,wt.set(X,{parts:{api:X,clock:Ie,lightNodes:R,lights:s,lamps:re},tools:null,live:null});const me={clock:Ie,pinned:oe(e.backend)===!1,without:!1};yt?.scene?.(X,me);const ve=new Set,ee={lights:s,camera:r,canvas:a,invalidate:X.invalidate,beforeRender(p){return ve.add(p),()=>ve.delete(p)},later(p,M){Ie.paused?K=[p,M]:X.invalidate(p,M)},xr(p){b?p(b):e.xr&&O.push(p)},_attached(p){p.__glon&&!e.events&&!e.xr&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),p.__glnode.a11y&&p.__glkind!=="text"&&!e.a11y&&!n.__glwarned&&(n.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),Y(p.__glnode,M=>{M.light&&R.add(M)})},_detached(p){Y(p.__glnode,M=>R.delete(M))}},Y=(p,M)=>{M(p);for(const y of p.children)Y(y,M)},te=bt("scene",o);te.__glctx=ee;const x=[0,2,6],N=[0,0,0];r.place(x,N),ne(te,e.camera,p=>{p&&((p.fov!=null||p.near!=null||p.far!=null)&&r.perspective(p.fov??r.fov,r.aspect,p.near??r.near,p.far??r.far),p.position&&(x[0]=p.position[0],x[1]=p.position[1],x[2]=p.position[2]),p.lookAt&&(N[0]=p.lookAt[0],N[1]=p.lookAt[1],N[2]=p.lookAt[2]),(p.position||p.lookAt)&&r.place(x,N))}),ne(te,e.background,p=>{v=p==null||p===!1?[0,0,0]:ut(p)}),ne(te,e.fog,p=>{p?s.fog(p.color??"#000000",{near:p.near??0,far:p.far??0,density:p.density??0}):s.fog(null)}),ne(te,e.shadows,p=>{E=!!p}),ne(te,e.label,p=>{p==null||p===""?(a.removeAttribute("aria-label"),a.removeAttribute("role")):(a.setAttribute("role","img"),a.setAttribute("aria-label",String(p)))});let F;ne(te,e.announce,p=>{p!==F&&(F=p,p!=null&&p!==""&&X.announce(p))}),i&&ne(te,i.level,()=>A()),xt(te,e.children),n.appendChild(te);const B=[0,0,0],W=[];let Z=!1,H=!1;function ie(){o.updateWorld(null);let p=null,M=null,y=null,z=0,U=0;W.length=0;let G=0;for(const $ of R){const C=$.light;!$.visible||C.off||(C.kind==="sky"?p=C:C.kind==="ambient"?M=C:C.kind==="sun"?y=$:(C.kind==="point"||C.kind==="spot")&&U++<re&&(B[0]=$.world[12],B[1]=$.world[13],B[2]=$.world[14],C.kind==="spot"?s.spot(z,B,C.target,C.color,C.intensity,C):s.point(z,B,C.color,C.intensity,C.distance,C.decay),C.castShadow&&C.intensity>0&&(W.push(z),G=Math.max(G,C.mapSize)),z++))}const I=pe(e.manyLamps);for(I?[z,G]=I(s)._take(R,s,r,W):(s._many?.clear(),U>re&&!H&&(H=!0,console.warn("[clarity-gl] over 8 lamps: use manyLamps")));z<re;z++)s.point(z,B,"#000000",0);if(p?s.sky(p.color,p.groundColor,p.intensity):s.sky("#000000","#000000",0),M?s.ambient(M.color,M.intensity):s.ambient("#000000",0),y?s.sun([y.world[12],y.world[13],y.world[14]],y.light.color,y.light.intensity,y.light.target):s.sun([0,1,0],"#000000",0),y&&y.light.castShadow&&E&&(!i||i.get("shadows"))){const $=i?Math.min(y.light.mapSize,i.get("shadowMapSize")):y.light.mapSize,C=y.light.cascades>1&&pe(e.cascades);y.light.cascades>1&&!C&&!D&&(D=!0,console.warn("[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from '@clarity-js/gl'): the sun has one shadow map without it.")),C?C(s,l,o,{cascades:y.light.cascades,camera:r,distance:y.light.distance,size:$,layers:Ye}):s.castShadows(l,o,{size:$,extent:y.light.extent,layers:Ye})}else s.noShadows(l);const Q=W.length&&E&&(!i||i.get("shadows"))?pe(e.lamps):null;W.length&&E&&!pe(e.lamps)&&!Z&&(Z=!0,console.warn("[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>")),Q?Q(s,l,o,{which:W,size:i?Math.min(G,i.get("shadowMapSize")):G,layers:Ye}):s._lampless(l)}X.light=ie;let ce=null,de=null;const d=()=>c&&(_||!i||i.get("effects"))?c:null;function w(p){const M=l.stats,y=M.calls,z=M.triangles,U=M.culled,G=L;L=S,S=G,S.length=0,ie(),i?.tick();for(const I of ve)I(p,l);if(b&&b.session)b._draw(()=>l.render(o,r),_?null:d(),p),s.toScreen(!d());else if(d())c.render(p);else if(X.reversedDepth){const I=l.width,Q=l.height;(!ce||ce.width!==I||ce.height!==Q)&&(ce?.dispose(),ce=l.target(I,Q,{format:"rgba8",depth:!0,reversed:!0,samples:oe(e.antialias)?4:0})),l.setTarget(ce),l.clear(v[0],v[1],v[2],1),l.render(o,r),de??(de=[new De({attributes:{position:{data:new Float32Array([-1,-1,3,-1,-1,3]),size:2}}}),ke({vertex:Ia,fragment:Ba,uniforms:{tMap:{value:null}},depthTest:!1,depthWrite:!1,cull:"none"})]),de[1].uniforms.tMap.value=ce.texture,l.setTarget(null),l.draw(de[0],de[1])}else l.setTarget(null),l.clear(v[0],v[1],v[2],1),l.render(o,r);if(l.flush(),M.frames++,m++,q){const I={frame:m,time:performance.now(),dt:p,why:X.why,calls:M.calls-y,triangles:M.triangles-z,culled:M.culled-U};for(const Q of q)Q(I)}k?.place()}function A(){if(!l)return;const p=n.clientWidth||300,M=n.clientHeight||150,y=Math.min(globalThis.devicePixelRatio||1,Number(oe(e.dpr))||2)*(i&&!_?i.get("scale"):1);s.toScreen(!d()),l.setSize(p*y,M*y),r.perspective(r.fov,p/M,r.near,r.far),c?.setPixelRatio?.(y),c?.setSize?.(p,M),X.invalidate("resize")}return Fn(async()=>{const p=yt&&yt.backend,M={antialias:!!oe(e.antialias),alpha:!!oe(e.alpha)};let y=p==="webgl2"||oe(e.backend)===!1?null:e.xr?globalThis.XRGPUBinding&&pe(e.backend)||null:pe(e.backend)||on;if(!y&&p==="webgpu"&&!me.pinned&&!e.xr){if(y=(await sn())?.webgpu||null,u)return;y||(me.without=!0)}if(y){try{l=await y(a,e.xr?{...M,xr:!0}:M)||null}catch(J){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",J?.message??J),l=null}if(u){l?.dispose(),l=null;return}}if(!l)try{l=Un(a,M)}catch(J){console.error(J?.message??J);return}l.onRestore(()=>X.invalidate("the context came back")),s.noShadows(l);const z=oe(e.depth)==="reversed"&&!!l.reversedDepth;X.reversedDepth=z;const U=pe(e.effects),G=pe(e.upscale),I=U||G;if(U&&G&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),I){try{c=await I({renderer:l,scene:o,camera:r,canvas:a,lights:s,quality:i,invalidate:X.invalidate,background:()=>v,reversed:z}),_=!!c&&!U}catch(J){console.error("[clarity-gl] the lens failed, drawing without it:",J?.message??J),c=null}if(u){c?.dispose?.();return}}typeof ResizeObserver<"u"?(h=new ResizeObserver(()=>A()),h.observe(n)):addEventListener("resize",A),A(),f=Ta({needsFrame:()=>g||!!(b&&b.session)||oe(e.frameloop)==="always",render(J,ue){if(!l)return;const se=oe(e.frameloop)??"auto";J>0&&j(),(g||se==="always"||se==="auto"&&ue)&&(se==="always"?V('frameloop="always"'):se==="auto"&&ue&&V("frame() callbacks are running"),g=!1,w(J))}});const Q=pe(e.a11y);Q&&(k=Q({canvas:a,el:n,camera:r,scene:o}),P&&(k.announce(...P),P=null));const $=pe(e.events);if($){const J=$({canvas:a,camera:r,scene:o,cursor:()=>oe(e.cursor)!==!1});T=J.stop,X.pick=J.pick}const C=pe(e.xr);if(C){b=X.xr=C({api:X,canvas:a,camera:r,scene:o,renderer:l,lights:s,resize:A,background:()=>v});for(const J of O.splice(0))J(b)}X.invalidate("the scene started"),pe(e.onCreated)?.(X)}),Ge(()=>{Ie.paused||st(j)}),ze(()=>{u=!0;const p=wt.get(X);p.live?p.live.dispose():p.tools?.then(M=>M.dispose()),b?.dispose(),b=null,f?.(),h?.disconnect(),T?.(),k?.stop(),k=null,!h&&typeof removeEventListener=="function"&&removeEventListener("resize",A),c?.dispose?.(),c=null,ce?.dispose(),ce=null,s.dispose(),l?.dispose(),l=null}),n},"Scene")}var Wa=`
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint h) { return float(pcg(h) >> 8u) * (1.0 / 16777216.0); }
vec3 rand3(uint h) { return vec3(rnd(h), rnd(h + 1u), rnd(h + 2u)); }
`,Ha=e=>Object.entries(e).map(([n,a])=>{const r=typeof a=="function"?a():a?.peek?a.peek():a?.value,t=r?.length,o=typeof r=="number"?"float":t===2?"vec2":t===3?"vec3":t===4?"vec4":t===16?"mat4":r&&r.width?r.depth?"sampler3D":"sampler2D":null;return o?`uniform ${o==="sampler3D"?"highp ":""}${o} ${n};
`:""}).join(""),Xa=(e,n)=>`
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
${n}${Wa}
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
}`,qa="out vec4 o; void main() { o = vec4(0.0); }",Ya=`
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
}`,Ka=`
in vec2 vUv; in vec4 vColor; in float vDepth; out vec4 o;
uniform sampler2D tSprite; uniform float uSprite;
${Qe}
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
}`,_t=(e,n,a)=>Array.isArray(e)?[Number(e[0]),Number(e[1])]:e==null?[n,a]:[Number(e),Number(e)],nt=(e,n)=>Array.isArray(e)?[Number(e[0]),Number(e[1]),Number(e[2])]:e==null?n:[Number(e),Number(e),Number(e)],ln=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Za(e,n={}){const a=Math.max(1,Math.floor(n.count??4096)),r=n.blend==="alpha"?"alpha":"add",t=()=>({aPos:{data:new Float32Array(a*4),size:4,dynamic:!0},aVel:{data:new Float32Array(a*4),size:4,dynamic:!0}}),o=[new De({attributes:t(),count:a,mode:"points"}),new De({attributes:t(),count:a,mode:"points"})],s=new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),i=o.map(S=>new De({attributes:{corner:{data:s,size:2},aPos:{size:4,instanced:!0,shared:[S,"aPos"]},aVel:{size:4,instanced:!0,shared:[S,"aVel"]}},count:6,instances:a})),l={uStep:{value:[0,0,0,a]},uSpawn:{value:[0,0]},uEmitter:{value:ln},uShape:{value:[0,0,0,0]},uVelocity:{value:[0,2,0]},uVelSpread:{value:[.5,.5,.5]},uLife:{value:[1,2]},uGravity:{value:[0,-3,0]},uAir:{value:[0,0,1,1]},uFloor:{value:[0,0,.4]},...n.uniforms||{}},c=ke({vertex:Xa(n.force||"",Ha(n.uniforms||{})),fragment:qa,uniforms:l,feedback:{oPos:"aPos",oVel:"aVel"},depthTest:!1,depthWrite:!1,cull:"none"}),u={...e.uniforms,uSize:{value:[.15,0,0,0]},uColorA:{value:[1,1,1,1]},uColorB:{value:[1,1,1,0]},tSprite:{value:null},uSprite:{value:0}},g=ke({vertex:Ya,fragment:Ka,uniforms:u,defines:r==="add"?{ADD:1}:{},blend:r,depthWrite:!1,cull:"none"}),m=new Oe(i[0],g);m.pickable=!1,m.order=4;const f={rate:null,lifetime:[1,2],color:"#ffffff",opacity:[1,0],size:[.15,0]};let h=0,v=0,E=0,T=0,_=0,k=0,P=0,D=0;const R={node:m,count:a,material:g,step:c,get rate(){return f.rate??a/l.uLife.value[1]},get busy(){return k},get emitting(){return f.emitting!==!1&&R.rate>0},set(S={}){if(Object.assign(f,S),S.lifetime!==void 0&&(l.uLife.value=_t(S.lifetime,1,2)),S.spread!==void 0||S.radius!==void 0){const L=nt(f.spread,[0,0,0]);l.uShape.value=[L[0],L[1],L[2],Number(f.radius??0)]}if(S.velocity!==void 0&&(l.uVelocity.value=nt(S.velocity,[0,2,0])),S.velocitySpread!==void 0&&(l.uVelSpread.value=nt(S.velocitySpread,[.5,.5,.5])),S.gravity!==void 0&&(l.uGravity.value=nt(S.gravity,[0,-3,0])),(S.drag!==void 0||S.turbulence!==void 0||S.turbulenceScale!==void 0||S.turbulenceSpeed!==void 0)&&(l.uAir.value=[Number(f.drag??0),Number(f.turbulence??0),Number(f.turbulenceScale??1),Number(f.turbulenceSpeed??1)]),(S.floor!==void 0||S.bounce!==void 0)&&(l.uFloor.value=[f.floor==null?0:1,Number(f.floor??0),Number(f.bounce??.4)]),S.size!==void 0||S.stretch!==void 0){const L=_t(f.size,.15,0);u.uSize.value=[L[0],L[1],Number(f.stretch??0),0]}if(S.color!==void 0||S.opacity!==void 0){const L=Array.isArray(f.color)&&typeof f.color[0]!="number"?f.color:[f.color,f.color],q=_t(f.opacity,1,0),b=he(L[0]),O=he(L[1]);u.uColorA.value=[b[0],b[1],b[2],q[0]],u.uColorB.value=[O[0],O[1],O[2],q[1]]}return S.texture!==void 0&&(u.tSprite.value=S.texture||null,u.uSprite.value=S.texture?1:0),S.seed!==void 0&&(D=Math.abs(Math.floor(Number(S.seed)))||0),R},emit(S=a){return E+=Math.max(0,Math.floor(S)),R},update(S,L){L=Math.min(Math.max(L,0),.1);const q=f.emitting===!1?0:R.rate;v+=q*L;let b=Math.floor(v);if(v-=b,b=Math.min(a,b+E),E=0,b>0)k=Math.max(k,l.uLife.value[1]*1.001+.001+L);else if(k<=0)return R;return k-=L,_+=L,l.uEmitter.value=m.world||ln,l.uStep.value=[L,_,(D+ ++P)%16777216,a],l.uSpawn.value=[T,b],T=(T+b)%a,In(S,o[h],o[1-h],c),h=1-h,m.geometry=i[h],R},reset(){for(const S of o)S.touch("aPos").touch("aVel");return v=E=T=P=0,k=0,R},dispose(){for(const S of o)S.dispose();for(const S of i)S.dispose()}};return R.set({lifetime:[1,2],size:[.15,0],color:"#ffffff",opacity:[1,0],...n})}var Ja=["emitting","rate","lifetime","spread","radius","velocity","velocitySpread","gravity","drag","turbulence","turbulenceScale","turbulenceSpeed","floor","bounce","size","stretch","color","opacity","texture","seed"];function Qa(e={}){return Fe(()=>{const n=new Oe,a=tt("particles",n,{...e,ref:void 0}),r={};let t=null,o=null;for(const s of Ja)e[s]!==void 0&&ne(a,e[s],i=>{r[s]=i,t?.set({[s]:i})},s);return a.__glonAttach=s=>{if(t)return;t=Za(s.lights,{count:oe(e.count),blend:oe(e.blend),force:oe(e.force),uniforms:e.uniforms,...r}),n.add(t.node);const i=e.ref;typeof i=="function"?i(t):i&&i._type==="signal"?i.set(t):i&&typeof i=="object"&&"current"in i&&(i.current=t),o=s.beforeRender((l,c)=>{t.update(c,l),(t.busy>0||t.emitting)&&(s.later||s.invalidate)(a,t.emitting?"particles are being born":"particles are alive")}),s.invalidate(a,"added")},ze(()=>{o?.(),t?.dispose()}),a},"Particles")}var Et=1<<23,er=/void\s+main\s*\(\s*\)/,tr=e=>`
uniform sampler2D tGlassBack; uniform sampler2D tGlassDepth; uniform vec2 uGlassPixel; uniform mat4 uGlassView; uniform mat4 uGlassProj; uniform vec4 uGlass; uniform vec3 uGlassTint; uniform vec2 uGlassZ; uniform float uGlassSpread;
float glassNoise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// bent on its way in, gone through the glass, and out again: where that is in the picture. Not what is in front of
// the glass, nor off the edge of the picture: there it is seen straight through
vec2 glassFrom(vec3 at, vec3 v, vec3 n, float ior, vec2 uv, float here) {
  vec4 way = uGlassProj * vec4(at + refract(v, n, 1.0 / ior) * uGlass.y, 1.0);
  vec2 from = way.xy / way.w * 0.5 + 0.5;
  if (from.x < 0.0 || from.x > 1.0 || from.y < 0.0 || from.y > 1.0 || texture(tGlassDepth, from).x * uGlassZ.x + uGlassZ.y < here) from = uv;
  return from;
}
void main() {
  glassMain();
  vec4 at = uGlassView * vec4(vW, 1.0), clip = uGlassProj * at;
  vec2 uv = gl_FragCoord.xy * uGlassPixel;
  if (clip.z / clip.w * 0.5 + 0.5 > texture(tGlassDepth, uv).x * uGlassZ.x + uGlassZ.y + 0.00002) discard;        // behind something solid
  vec3 n = normalize((uGlassView * vec4(gl_FrontFacing ? vN : -vN, 0.0)).xyz), v = uGlassProj[3][3] > 0.5 ? vec3(0.0, 0.0, -1.0) : normalize(at.xyz);
  float here = clip.z / clip.w * 0.5 + 0.5;
  vec2 from = glassFrom(at.xyz, v, n, uGlass.x, uv, here);
  // the colours part: red bent a little less, blue a little more
  vec2 red = from, blue = from;
  if (uGlassSpread > 0.0) { red = glassFrom(at.xyz, v, n, max(1.0, uGlass.x - uGlassSpread), uv, here); blue = glassFrom(at.xyz, v, n, uGlass.x + uGlassSpread, uv, here); }
  vec3 back = vec3(0.0);
  if (uGlass.z > 0.0) {
    float turn = glassNoise(gl_FragCoord.xy) * 6.2832;
    for (int i = 0; i < 16; i++) {
      float k = sqrt((float(i) + 0.5) / 16.0), a = turn + float(i) * 2.39996;
      vec2 off = vec2(cos(a) * uGlassPixel.x / uGlassPixel.y, sin(a)) * (uGlass.z * k);
      vec3 one = textureLod(tGlassBack, from + off, 0.0).rgb;
      if (uGlassSpread > 0.0) { one.r = textureLod(tGlassBack, red + off, 0.0).r; one.b = textureLod(tGlassBack, blue + off, 0.0).b; }
      back += one;
    }
    back /= 16.0;
  } else {
    back = textureLod(tGlassBack, from, 0.0).rgb;
    if (uGlassSpread > 0.0) { back.r = textureLod(tGlassBack, red, 0.0).r; back.b = textureLod(tGlassBack, blue, 0.0).b; }
  }
  float f0 = (uGlass.x - 1.0) / (uGlass.x + 1.0), slant = f0 * f0 + (1.0 - f0 * f0) * pow(1.0 - max(dot(n, -v), 0.0), 5.0);
  float own = clamp(${e}.a + (1.0 - ${e}.a) * slant * uGlass.w, 0.0, 1.0);
  ${e} = vec4(mix(back * uGlassTint, ${e}.rgb, own), 1.0);
}
`;function nr(e,n={}){return e.glass=n&&{ior:1.5,thickness:.5,tint:"#ffffff",frost:0,edge:1,dispersion:0,...e.glass||{},...n},e}function ar({layers:e=4}={}){const n=Math.max(1,e|0);return({renderer:a,scene:r,invalidate:t})=>{const o={tGlassBack:{value:null},tGlassDepth:{value:null},uGlassPixel:{value:[1,1]},uGlassView:{value:null},uGlassProj:{value:null},uGlassZ:{value:[1,0]}},s=new WeakMap,i=new Map,l=1<<22;let c=null;const u=(_,k)=>{const P=_.world,D=_.geometry._measure?_.geometry._measure():null,R=D?D.center:[0,0,0],S=P[0]*R[0]+P[4]*R[1]+P[8]*R[2]+P[12],L=P[1]*R[0]+P[5]*R[1]+P[9]*R[2]+P[13],q=P[2]*R[0]+P[6]*R[1]+P[10]*R[2]+P[14];return k[2]*S+k[6]*L+k[10]*q+k[14]},g=Ae("in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }",{tColor:{value:null}});let m=0;const f=(_,k,P)=>new RegExp("\\b"+k+"\\s+vec3\\s+"+P+"\\b").test(_),h=_=>!!_.glass&&f(_.vertex,"out","vW")&&f(_.vertex,"out","vN"),v=_=>{let k=s.get(_);const P=Object.keys(_.uniforms).length+JSON.stringify(_.defines);if(!k||k.fragment!==_.fragment||k.vertex!==_.vertex||k.as!==P){const R=(/out\s+vec4\s+(\w+)\s*;/.exec(_.fragment)||[0,"o"])[1],S={uGlass:{value:[1.5,.5,0,1]},uGlassTint:{value:[1,1,1]},uGlassSpread:{value:0}};s.set(_,k={fragment:_.fragment,vertex:_.vertex,as:P,own:S,mat:ke({vertex:_.vertex,fragment:_.fragment.replace(er,"void glassMain()")+(f(_.fragment,"in","vW")?"":`
in vec3 vW;`)+(f(_.fragment,"in","vN")?"":`
in vec3 vN;`)+tr(R),uniforms:{..._.uniforms,...o,...S},defines:_.defines,blend:null,depthTest:!1,depthWrite:!1,cull:_.cull})})}const D=_.glass;return k.own.uGlass.value=[Math.max(1,Number(D.ior)||1),Number(D.thickness)||0,Math.max(0,Number(D.frost)||0)*.06,Number(D.edge??1)],k.own.uGlassTint.value=he(D.tint),k.own.uGlassSpread.value=Math.max(0,Number(D.dispersion)||0)*.025*(k.own.uGlass.value[0]-1),k.mat},E=_=>{_.layers=_.layers&~Et|1},T=(_,k)=>{if(_.visible!==!1){_.geometry&&_.material&&k(_);for(const P of _.children)T(P,k)}};return{stage:"light",depth:!0,kind:"refraction",rest(){for(const _ of i.keys())E(_);i.clear()},setSize(_,k){o.uGlassPixel.value=[1/_,1/k],c?.dispose(),c=null,this._size=[_,k]},render(_,k,P){const D=[],R=[];m++,T(r,S=>{const L=h(S.material);i.has(S)?L&&(i.set(S,m),D.push(S)):L&&S.layers&1&&R.push(S)});for(const[S,L]of i)L!==m&&(i.delete(S),E(S));if(g.uniforms.tColor.value=_,g.render(a,k),D.length){o.tGlassBack.value=_,o.tGlassDepth.value=P.depth,o.uGlassZ.value=P.reversed?[-1,1]:[1,0],o.uGlassView.value=P.camera.view,o.uGlassProj.value=P.camera.projection;for(const L of D)L._own=L.material,L.material=v(L._own);const S=k&&this._size?Math.min(n,D.length):1;if(S>1){const L=P.camera.view,q=Math.ceil(D.length/S);for(const b of D)b._far=u(b,L);D.sort((b,O)=>b._far-O._far);for(let b=0;b<D.length;b+=q){const O=D.slice(b,b+q);b>0&&(c??(c=a.target(this._size[0],this._size[1])),g.uniforms.tColor.value=k.texture,g.render(a,c),o.tGlassBack.value=c.texture);for(const V of O)V.layers|=l;a.setTarget(k),a.render(r,P.camera,{layers:l});for(const V of O)V.layers&=~l}for(const b of D)b._far=void 0}else a.setTarget(k),a.render(r,P.camera,{layers:Et});for(const L of D)L.material=L._own,L._own=void 0}for(const S of R)i.set(S,m),S.layers=S.layers&-2|Et;R.length&&t?.("glass","taken over")},dispose(){this.rest(),c?.dispose(),c=null}}}}var Re=4,rr=`
uniform vec4 uAreaAt[${Re}];        // the middle of each glowing shape · 0: out, 1: a rectangle, 2: a disc, 3: a tube
uniform vec4 uAreaX[${Re}];         // from its middle to the middle of its right edge
uniform vec4 uAreaY[${Re}];         // and of its top edge
uniform vec4 uAreaLight[${Re}];     // the light its face shows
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
// corner k of the shape, seen from the point: a rectangle's four, or twelve round a disc
vec3 areaCorner(float kind, int k, vec3 to, vec3 X, vec3 Y) {
  if (kind > 1.5 && kind < 2.5) { float a = float(k) * 0.52359878; return to + (X * cos(a) + Y * sin(a)) * 1.02332671; }
  return to + X * (k == 1 || k == 2 ? 1.0 : -1.0) + Y * (k == 2 || k == 3 ? 1.0 : -1.0);
}
vec3 areaLit(vec3 matte, vec3 f0, vec3 N, vec3 P, vec3 V, float a2) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${Re}; i++) {
    float kind = uAreaAt[i].w;
    if (kind < 0.5) continue;
    vec3 X = uAreaX[i].xyz, Y = uAreaY[i].xyz, to = uAreaAt[i].xyz - P;
    float thick = length(Y);
    if (kind > 2.5) {
      // a tube: a rectangle as wide as it is thick, turned about its axis to face this point
      vec3 side = cross(X, to);
      float l = length(side);
      if (l < 1e-6) continue;                                              // looked at along its length: an end, which does not glow
      Y = side * (thick / l);
    }
    vec3 face = cross(X, Y);
    if (kind < 2.5 && dot(face, to) >= 0.0) continue;                      // behind it: a rectangle and a disc glow to their front only
    vec3 first = vec3(0.0), last = vec3(0.0), sum = vec3(0.0), a = areaCorner(kind, 0, to, X, Y);
    float count = 0.0, da = dot(N, a);
    int corners = kind > 1.5 && kind < 2.5 ? 12 : 4;
    for (int k = 1; k <= 12; k++) {
      if (k > corners) break;
      vec3 b = areaCorner(kind, k, to, X, Y);
      float db = dot(N, b);
      if (da >= 0.0) areaPut(a, first, last, count, sum);
      if (da * db < 0.0) areaPut(a + (b - a) * (da / (da - db)), first, last, count, sum);       // the edge goes through the horizon: cut there
      a = b; da = db;
    }
    if (count < 2.5) continue;                                             // all of it is below the horizon
    sum += areaEdge(last, first);
    vec3 light = uAreaLight[i].rgb;
    c += matte * light * (abs(dot(sum, N)) * 0.15915494);
    // the shiny part: the point of the shape nearest the mirror's ray stands for all of it
    vec3 R = reflect(-V, N), L;
    if (kind > 2.5) {
      // … of the tube's axis, then out towards the ray by as much as the tube is thick
      vec3 from = to - X, along = X * 2.0;
      float ra = dot(R, along), t = clamp((dot(R, from) * ra - dot(from, along)) / max(dot(along, along) - ra * ra, 1e-6), 0.0, 1.0);
      vec3 near = from + along * t, out2 = dot(near, R) * R - near;
      L = normalize(near + out2 * clamp(thick / max(length(out2), 1e-6), 0.0, 1.0));
    } else {
      vec3 hit = R * length(to);
      float along = dot(R, face);
      if (along < 0.0) hit = R * (dot(to, face) / along);                  // where the ray meets the shape's plane
      vec2 on = vec2(dot(hit - to, X) / dot(X, X), dot(hit - to, Y) / dot(Y, Y));
      if (kind > 1.5) on /= max(1.0, length(on)); else on = clamp(on, -1.0, 1.0);
      L = normalize(to + X * on.x + Y * on.y);
    }
    // the glint is as wide as the surface's own blur and the light's size together
    float size = length(sum) * 0.5, blur = 12.566371 * a2 * max(dot(V, normalize(L + V)), 1e-3);
    c += glint(L, light * (size * blur / (blur + size)), N, V, vec3(0.0), f0, a2);
  }
  return c;
}
`,St="vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {",Mt="c *= open;",or=`
  c += areaLit(matte, f0, N, P, V, a2);`,Tt=(e,n)=>[e[0]-n[0],e[1]-n[1],e[2]-n[2]],ir=(e,n)=>[e[1]*n[2]-e[2]*n[1],e[2]*n[0]-e[0]*n[2],e[0]*n[1]-e[1]*n[0]],cn=(e,n)=>e[0]*n[0]+e[1]*n[1]+e[2]*n[2],un=e=>{const n=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/n,e[1]/n,e[2]/n]};function sr(e){const n=e.uniforms,a={};for(const o of["uAreaAt","uAreaX","uAreaY","uAreaLight"])a[o]=n[o]={value:new Float32Array(Re*4)};const r=o=>{!o.fragment||o.fragment.includes("areaLit(")||!o.fragment.includes(St)||!o.fragment.includes(Mt)||(o.fragment=o.fragment.replace(St,rr+St).replace(Mt,Mt+or),o._key=null,Object.assign(o.uniforms,a))},t=e._env;e._env=t?o=>{t(o),r(o)}:r;for(const o of e._lit){const s=o.deref();s&&r(s)}return{boxes:a,slots:new Array(Re).fill(null)}}var fn={rectangle:1,rect:1,disc:2,disk:2,tube:3};function lr(e,n={}){const a=e._area??(e._area=sr(e)),r=a.slots.indexOf(null);if(r<0)throw new Error(`[clarity/gl] areaLight: a set of lights has at most ${Re} area lights. dispose() one first.`);const t={shape:"rectangle",position:[0,3,0],target:[0,0,0],up:[0,1,0],width:1,height:1,radius:null,length:1,color:"#ffffff",intensity:1,on:!0,name:"",off:!1,set(o={}){for(const T in o)o[T]!==void 0&&T in t&&typeof t[T]!="function"&&(t[T]=o[T]);const{boxes:s}=a,i=un(Tt(t.target,t.position));let l=Tt(t.up,i.map(T=>T*cn(t.up,i)));cn(l,l)<1e-8&&(l=Tt([0,0,1],i.map(T=>T*i[2]))),l=un(l);const c=fn[t.shape];if(!c)throw new Error(`[clarity/gl] areaLight: shape is 'rectangle', 'disc' or 'tube', not ${JSON.stringify(t.shape)}`);const u=t.radius==null?null:Number(t.radius),g=c===3?i:ir(l,i),m=(c===3?Number(t.length):c===2&&u!=null?u*2:Number(t.width))/2,f=c===3?u??.05:c===2&&u!=null?u:Number(t.height)/2,h=he(t.color),v=Number(t.intensity),E=t.on&&!t.off&&v>0&&m>0&&f>0;return s.uAreaAt.value.set([t.position[0],t.position[1],t.position[2],E?c:0],r*4),s.uAreaX.value.set([g[0]*m,g[1]*m,g[2]*m,0],r*4),s.uAreaY.value.set([l[0]*f,l[1]*f,l[2]*f,0],r*4),s.uAreaLight.value.set([h[0]*v,h[1]*v,h[2]*v,0],r*4),t},corners(){const o=a.boxes.uAreaAt.value,s=a.boxes.uAreaX.value,i=a.boxes.uAreaY.value,l=r*4;return(fn[t.shape]===2?Array.from({length:12},(u,g)=>[Math.cos(g*Math.PI/6),Math.sin(g*Math.PI/6)]):[[-1,-1],[1,-1],[1,1],[-1,1]]).map(([u,g])=>[0,1,2].map(m=>o[l+m]+u*s[l+m]+g*i[l+m]))},dispose(){a.slots[r]===t&&(a.slots[r]=null,a.boxes.uAreaAt.value[r*4+3]=0)}};return a.slots[r]=t,t.set(n)}function dn(e={}){return Fe(()=>{const n=bt("arealight",new Oe);let a=null,r=null;const t=["shape","position","target","up","width","height","radius","length","color","intensity","on","name"],o=()=>{const s={};for(const i of t){const l=oe(e[i]);l!=null&&(s[i]=l)}return s};for(const s of t)ne(n,e[s],i=>{a&&i!=null&&(a.set({[s]:i}),r.invalidate("an area light"))});return n.__glonAttach=s=>{if(a)return;r=s,a=lr(s.lights,o());const i=pe(e.shadows);if(i){const l=s._areaCast??(s._areaCast=[]);l.length||s.beforeRender((c,u)=>{if(l.length){let g=n.__glnode;for(;g.parent;)g=g.parent;i(s.lights,u,g,{which:l,size:l.size})}}),l.push(a),l.size=Math.max(l.size||0,Number(oe(e.mapSize))||512)}s.invalidate("an area light")},ze(()=>{const s=r?._areaCast,i=s?s.indexOf(a):-1;i>=0&&s.splice(i,1),a?.dispose(),r?.invalidate("an area light")}),n},"AreaLight")}var cr={x:{neg:["ArrowLeft","KeyA"],pos:["ArrowRight","KeyD"],pad:0,stick:"x",tilt:"x"},y:{neg:["ArrowUp","KeyW"],pos:["ArrowDown","KeyS"],pad:1,stick:"y",tilt:"y"}},ur=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"],fr=.15,Ze=e=>e<-1?-1:e>1?1:e,hn=e=>Math.abs(e)<fr?0:e;function Me(e){return typeof e!="string"||!e?e:e===" "?"Space":/^[a-z]$/i.test(e)?"Key"+e.toUpperCase():/^[0-9]$/.test(e)?"Digit"+e:e}function dr(e={}){const n=e.target??(typeof window<"u"?window:null),a=new Set(e.preventDefault===!1?[]:e.preventDefault??ur),r={...cr,...e.axes??{}},t=new Map,o=new Map,s=x=>{let N=t.get(x);return N||(N=ge(!1),t.set(x,N)),N},i=ge({x:0,y:0,active:!1}),l=ge({x:0,y:0,down:!1,type:"mouse"}),c=ge([]),u=ge([]),g=ge({active:!1,scale:1,rotation:0,x:0,y:0}),m=ge({x:0,y:0,active:!1}),f=[];let h=!1;const v=(x,N,F,B)=>{!x||!x.addEventListener||(x.addEventListener(N,F,B),f.push(()=>x.removeEventListener(N,F,B)))},E=x=>{const N=x.target;if(!N||N===n)return!1;const F=N.tagName;return F==="INPUT"||F==="TEXTAREA"||F==="SELECT"||N.isContentEditable},T=new Set;let _=!1;const k=(x,...N)=>{for(const F of[...T])F(x,...N)},P=(x,N,F)=>{const B=N?s(x):t.get(x);if(!B||B.peek()===N)return;B.set(N),k("key",x,N?1:0);const W=N&&o.get(x);if(W)for(const Z of[...W])try{Z(F)}catch(H){console.error("[Clarity input]",H)}},D=x=>{l.set(x),k("pointer",x)},R=x=>{i.set(x),k("stick",x)},S=x=>{c.set(x),k("pads",x)},L=x=>{m.set(x),k("tilt",x)};let q=null;const b=x=>{if(u.set(x),k("touches",x),x.length<2){q=null,g.peek().active&&g.set({active:!1,scale:1,rotation:0,x:0,y:0});return}const N=x[0],F=x[1],B=F.px-N.px,W=F.py-N.py,Z=Math.hypot(B,W)||1,H=Math.atan2(W,B);(!q||q.a!==N.id||q.b!==F.id)&&(q={a:N.id,b:F.id,dist:Z,angle:H});let ie=H-q.angle;ie>Math.PI?ie-=Math.PI*2:ie<-Math.PI&&(ie+=Math.PI*2),g.set({active:!0,scale:Z/q.dist,rotation:ie,x:(N.x+F.x)/2,y:(N.y+F.y)/2})};v(n,"keydown",x=>{if(_||E(x))return;const N=x.code||Me(x.key);a.has(N)&&x.preventDefault?.(),P(N,!0,x)}),v(n,"keyup",x=>{_||P(x.code||Me(x.key),!1,x)});const O=()=>{for(const x of t.keys())P(x,!1)};v(typeof window<"u"?window:null,"blur",()=>{_||O()});const V=n&&n.getBoundingClientRect?n:null,K=(x,N)=>{const F=V?V.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},B=F.width?(x.clientX-F.left)/F.width*2-1:0,W=F.height?(x.clientY-F.top)/F.height*2-1:0;_||D({x:Ze(B),y:Ze(W),down:N,type:x.pointerType||"mouse"})},j=(x,N)=>{if(_)return;const F=u.peek(),B=F.findIndex(ce=>ce.id===x.pointerId);if(!N){B>=0&&b(F.filter(ce=>ce.id!==x.pointerId));return}const W=V?V.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},Z=x.clientX-W.left,H=x.clientY-W.top,ie={id:x.pointerId??0,x:Ze(W.width?Z/W.width*2-1:0),y:Ze(W.height?H/W.height*2-1:0),px:Z,py:H,type:x.pointerType||"mouse"};B<0?b([...F,ie]):(F[B].px!==Z||F[B].py!==H)&&b(F.map((ce,de)=>de===B?ie:ce))};v(n,"pointermove",x=>{K(x,l.peek().down),u.peek().length&&j(x,u.peek().some(N=>N.id===x.pointerId))}),v(n,"pointerdown",x=>{K(x,!0),j(x,!0)}),v(n,"pointerup",x=>{K(x,!1),j(x,!1)}),v(n,"pointercancel",x=>j(x,!1));const fe=typeof navigator<"u"&&typeof navigator.getGamepads=="function";let X=null;const me=()=>{const x=[...navigator.getGamepads()].filter(Boolean).map(B=>({index:B.index,id:B.id,axes:[...B.axes],buttons:B.buttons.map(W=>typeof W=="object"?W.pressed:!!W)})),N=c.peek();if(!x.length&&!N.length)return;!(x.length===N.length&&x.every((B,W)=>B.axes.every((Z,H)=>Math.abs(Z-(N[W]?.axes[H]??0))<.001)&&B.buttons.every((Z,H)=>Z===N[W]?.buttons[H])))&&!_&&S(x)},ve=()=>{!X&&!h&&(X=Qt(me,{priority:-100}))};if(e.gamepad!==!1&&fe){try{[...navigator.getGamepads()].some(Boolean)&&ve()}catch{}v(typeof window<"u"?window:null,"gamepadconnected",ve),v(typeof window<"u"?window:null,"gamepaddisconnected",()=>{[...navigator.getGamepads()].some(Boolean)||(S([]),X?.(),X=null)}),f.push(()=>{X?.(),X=null})}const ee=new Map,Y=new Map,te={key(x){const N=Me(x);let F=ee.get(N);if(!F){const B=s(N);F=$e(()=>B.get()),ee.set(N,F)}return F},isDown(x){return s(Me(x)).peek()},onPress(x,N){const F=Me(x);let B=o.get(F);B||(B=new Set,o.set(F,B)),B.add(N);const W=()=>B.delete(N);return ot()&&ze(W),W},axis(x){let N=Y.get(x);if(N)return N;const F=r[x];if(!F)throw new Error(`[Clarity input] unknown axis "${x}" — define it via createInput({ axes })`);const B=(F.neg??[]).map(Z=>s(Me(Z))),W=(F.pos??[]).map(Z=>s(Me(Z)));return N=$e(()=>{let Z=0;if(B.some(H=>H.get())&&(Z-=1),W.some(H=>H.get())&&(Z+=1),F.pad!=null)for(const H of c.get()){const ie=hn(H.axes[F.pad]??0);if(ie){Z+=ie;break}}if(F.stick){const H=i.get();H.active&&(Z+=H[F.stick])}if(F.tilt){const H=m.get();H.active&&(Z+=hn(H[F.tilt]))}return Ze(Z)}),Y.set(x,N),N},pointer:l,gamepads:c,stick:i,touches:u,pinch:g,tilt:m,joystick(x,{radius:N}={}){if(!x||!x.addEventListener)return()=>{};let F=null,B=0,W=0,Z=N??40;const H=[],ie=(w,A,p)=>{w.addEventListener(A,p),H.push(()=>w.removeEventListener(A,p))},ce=w=>{if(F!==w.pointerId)return;const A=(w.clientX-B)/Z,p=(w.clientY-W)/Z,M=Math.hypot(A,p),y=M>1?1/M:1;_||R({x:A*y,y:p*y,active:!0}),w.preventDefault?.()},de=w=>{F===w.pointerId&&(F=null,_||R({x:0,y:0,active:!1}))};ie(x,"pointerdown",w=>{const A=x.getBoundingClientRect();B=A.left+A.width/2,W=A.top+A.height/2,N==null&&(Z=Math.max(20,Math.min(A.width,A.height)/2)),F=w.pointerId,x.setPointerCapture?.(w.pointerId),ce(w)}),ie(x,"pointermove",ce),ie(x,"pointerup",de),ie(x,"pointercancel",de),x.style&&(x.style.touchAction="none");const d=()=>{H.forEach(w=>w()),H.length=0,R({x:0,y:0,active:!1})};return f.push(d),d},releaseAll:O,press(x){P(Me(x),!0)},release(x){P(Me(x),!1)},listen(x){return T.add(x),()=>T.delete(x)},feed(x,N,F){x==="key"?P(Me(N),!!F):x==="pointer"?D(N):x==="stick"?R(N):x==="pads"?S(N):x==="touches"?b(N):x==="tilt"&&L(N)},mute(x=!0){_=!!x},get muted(){return _},dispose(){if(!h){h=!0;for(const x of f.splice(0))try{x()}catch{}O(),u.peek().length&&b([]),o.clear()}}};return ot()&&ze(te.dispose),te}function pn(e=1){let n=mn(e);const a=()=>{n=n+1831565813|0;let r=Math.imul(n^n>>>15,1|n);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296};return a.seed=e,a.range=(r,t)=>r+(t-r)*a(),a.int=(r,t)=>t===void 0?Math.floor(a()*r):r+Math.floor(a()*(t-r+1)),a.chance=(r=.5)=>a()<r,a.sign=()=>a()<.5?-1:1,a.pick=r=>r[Math.floor(a()*r.length)],a.shuffle=r=>{for(let t=r.length-1;t>0;t--){const o=Math.floor(a()*(t+1)),s=r[t];r[t]=r[o],r[o]=s}return r},a.fork=(r="")=>pn(mn(String(e)+"/"+r)),Object.defineProperty(a,"state",{get:()=>n,set:r=>{n=r|0},enumerable:!0}),a}function mn(e){const n=String(e);let a=2166136261;for(let r=0;r<n.length;r++)a^=n.charCodeAt(r),a=Math.imul(a,16777619);return a^=a>>>16,a=Math.imul(a,2246822507),a^=a>>>13,a=Math.imul(a,3266489909),a^=a>>>16,a|0}var hr="*",pr="clarity-devtools",mr="clarity-devtools-ext";function vn(e,n){try{window.postMessage({source:pr,type:e,payload:n},hr)}catch{}}function vr(){if(typeof window>"u")return()=>{};function e(n){if(n.data?.source!==mr)return;const{type:a,payload:r}=n.data;a==="get:snapshot"&&gn(),a==="inspect"&&gr(r?.id),a==="set:signal"&&br(r?.id,r?.value)}return window.addEventListener("message",e),()=>window.removeEventListener("message",e)}function gn(){vn("snapshot",{scenes:yn(),components:[...Te.values()].map(e=>({id:e.id,name:e.name,renderCount:e.renderCount,signals:[...e.signals].map(n=>{const a=Le.get(n);return a?{id:n,label:a.label,value:bn(a.sig)}:null}).filter(Boolean)})),signals:[...Le.values()].map(e=>({id:e.id,label:e.label,value:bn(e.sig)}))})}function gr(e){const n=Te.get(e);if(!n?.element)return;const a=n.element,r=a.style.outline;a.style.outline="2px solid #7c3aed",setTimeout(()=>{a.style.outline=r},2e3)}function br(e,n){const a=Le.get(e);if(a?.sig?.set)try{const r=JSON.parse(n);a.sig.set(r)}catch{a.sig.set(n)}}function bn(e){try{return JSON.stringify(e?.peek?.()??e?.get?.())}catch{return"null"}}var Te=new Map,Le=new Map,at=[];function xr(){at.length=0;for(const e of Te.values())e.renderTimes=[];for(const e of Le.values())e.updateCount=0;we()}var ye=new Map;function kt(){if(!(typeof document>"u")){for(const e of document.querySelectorAll(".clarity-scene")){const n=e.__glscene;if(!n||ye.has(n))continue;const a={el:e,frames:[],stop:null,tools:null,asked:!1,missing:!1,compare:null,result:null,run:null,progress:null,error:"",stamp:0};typeof n.watch=="function"&&(a.stop=n.watch(r=>{a.frames.push(r),a.frames.length>600&&a.frames.splice(0,300)})),ye.set(n,a)}for(const[e,n]of ye)n.el.isConnected||(n.stop?.(),n.run?.cancel(),ye.delete(e))}}function yr(){At();for(const e of ye.values())e.stop?.();ye.clear()}var rt=null;function wr(e,n){if(!n.asked){if(n.asked=!0,!rt&&typeof e.inspect!="function"){n.missing="old";return}Promise.resolve().then(()=>rt?rt(e):e.inspect()).then(a=>{a?n.tools=a:n.missing="build",we()},()=>{n.missing="build",we()})}}function At(){for(const e of ye.values())if(e.run?.cancel(),e.run=null,e.progress=null,!!e.tools)try{e.tools.clear(),e.tools.release()}catch{}}var Nt=e=>[...ye][e-1]||[];function _r(e,n){const[a,r]=Nt(e);if(!r||!r.tools)return null;const t=r.tools,o=t.parts().find(h=>h.id===n);if(!o||!o.can)return null;t.hold();const s=Math.min(320,a.canvas.width||320),i=Math.max(1,Math.round(s*(a.canvas.height||180)/(a.canvas.width||320))),l=()=>{t.draw();const h=document.createElement("canvas");h.width=s,h.height=i;const v=h.getContext("2d",{willReadFrequently:!0});return v.drawImage(a.canvas,0,0,s,i),{url:h.toDataURL("image/png"),data:v.getImageData(0,0,s,i).data}};t.set(n,!0),t.draw();const c=l();t.set(n,!1),t.draw();const u=l();t.set(n,o.on),t.draw();let g=0,m=0,f=0;for(let h=0;h<c.data.length;h+=4){const v=Math.max(Math.abs(c.data[h]-u.data[h]),Math.abs(c.data[h+1]-u.data[h+1]),Math.abs(c.data[h+2]-u.data[h+2]));v>m&&(m=v),v>8&&g++,f|=c.data[h+3]|u.data[h+3]}return r.compare={id:n,label:o.label,with:c.url,without:u.url,width:s,height:i,ratio:g/(s*i),most:m,blank:!f,stamp:++r.stamp},we(),r.compare}function Er(e,n,a={}){const[,r]=Nt(e);if(!r||!r.tools)return Promise.resolve(null);for(const s of ye.values())s.run&&(s.run.cancel(),s.run=null,s.progress=null);r.error="",r.result=null,r.progress={done:0,of:0};let t=0;const o=r.tools.measure(n,{...a,onProgress:s=>{r.progress=s;const i=Date.now();i-t>200&&(t=i,we())}});return r.run=o,we(),o.done.then(s=>(r.run===o&&(r.run=null,r.progress=null),s&&(r.result={...s,stamp:++r.stamp}),we(),s),s=>(r.run===o&&(r.run=null,r.progress=null),r.error=String(s&&s.message||s),we(),null))}function Sr(e){const[,n]=Nt(e);return n?{get ready(){return!!n.tools},set:(a,r)=>{const t=n.tools?.set(a,r)??!1;return we(),t},clear:()=>{const a=n.tools?.clear()??0;return we(),a},hold:()=>{const a=n.tools?.hold()??null;return we(),a},release:()=>{const a=n.tools?.release()??!1;return we(),a},compare:a=>_r(e,a),measure:(a,r)=>Er(e,a,r),cancel:()=>{n.run?.cancel()}}:null}var _e=e=>e==null?"—":e>=10?e.toFixed(1):e>=1?e.toFixed(2):e.toFixed(3),xn=e=>(e>0?"+":e<0?"−":"")+_e(Math.abs(e));function Mr(e){const n=[],a=(c,u,g,m,f)=>n.push({name:c,what:u,on:g?`${_e(g.median)} ms (p95 ${_e(g.p95)}, ${g.n} pictures)`:"no reading",off:m?`${_e(m.median)} ms (p95 ${_e(m.p95)}, ${m.n} pictures)`:"no reading",difference:f?`${xn(f.ms)} ms${f.real?"":`, inside the noise (±${_e(f.band)} ms)`}`:"—",real:!!(f&&f.real)});e.clock.gpu&&a("GPU time",`the GPU's own clock (${e.clock.gpu})`,e.on.gpu,e.off.gpu,e.difference.gpu),a("CPU time, issuing the picture","performance.now() around the draw: the commands are handed to the GPU, not yet drawn",e.on.cpu,e.off.cpu,e.difference.cpu),e.clock.interval&&a("Frame interval","between the browser's frames: the whole page, and never less than the display's beat",e.on.interval,e.off.interval,e.difference.interval);const r=e.on.lost+e.off.lost,t=e.part.label,o=e.clock.gpu?e.difference.gpu:e.difference.cpu,s=e.clock.gpu?"GPU time":"CPU time issuing the picture";let i;o?o.real?o.ms>0?i=`${t} costs about ${_e(o.ms)} ms of ${s} a picture here (${_e(e.on[e.clock.gpu?"gpu":"cpu"].median)} ms with it, ${_e(e.off[e.clock.gpu?"gpu":"cpu"].median)} ms without).`:i=`With ${t} on, a picture took ${_e(-o.ms)} ms less of ${s} than without it. That is outside the noise, and it is not a cost.`:i=`No difference outside the noise: ${xn(o.ms)} ms of ${s}, where chance alone moves the two medians by up to ${_e(o.band)} ms. From this nothing can be said about what ${t} costs.`:i="There were not enough readings to say anything.",e.clock.gpu||(i+=` This is the page's time, not the GPU's: ${e.clock.why}.`);const l=`${e.backend==="webgpu"?"WebGPU":"WebGL2"}${e.device?" on "+e.device:""} · ${e.width}×${e.height}${e.quality?" · quality "+e.quality:""} · ${e.moving?`a moving sequence: ${e.frames} steps, each drawn with it and without it`:`one held moment, ${e.frames} pictures each`} after ${e.warmup} to warm up · GPU time: ${e.clock.gpu?`the GPU's own clock (${e.clock.gpu})`:"not measured here"} · CPU time: ${e.clock.cpu}${e.clock.interval?" · frame interval: "+e.clock.interval:""}`;return{rows:n,verdict:i,where:l,lost:r?`${r} reading${r===1?"":"s"} of the GPU's clock ${r===1?"was":"were"} left out: the GPU said its clock had been disturbed`:""}}function yn(e=typeof performance<"u"?performance.now():Date.now()){return kt(),[...ye].map(([n,a],r)=>{let t=null,o=null;if(a.tools)try{t=a.tools.parts(),o=a.tools.held}catch{t=null}const s=a.frames.filter(c=>e-c.time<=1e3),i=a.frames[a.frames.length-1]||null,l=new Map;for(const c of s)for(const u of c.why){const g=u.replace(/ ×\d+$/,"");l.set(g,(l.get(g)||0)+1)}return{index:r+1,name:n.name||"",label:n.canvas?.getAttribute?.("aria-label")||"",tools:a.tools?"ready":a.missing==="old"?"none":a.missing?"left-out":a.asked?"coming":"unasked",parts:t,held:o,shared:ye.size,measuring:!!a.run,progress:a.progress,compare:a.compare,result:a.result,error:a.error,backend:n.backend??null,width:n.canvas?.width??0,height:n.canvas?.height??0,renders:n.renders??0,watching:!!a.stop,perSecond:s.length,restFor:i?Math.max(0,e-i.time):null,last:i?{frame:i.frame,why:[...i.why],calls:i.calls,triangles:i.triangles,culled:i.culled}:null,reasons:[...l].sort((c,u)=>u[1]-c[1]).slice(0,8).map(([c,u])=>({why:c,frames:u}))}})}var Ee=null;function we(){Ee?.refresh()}function Tr({open:e=!1,position:n="br",container:a,inspect:r}={}){if(typeof document>"u")return{dispose:()=>{}};if(Ee)return console.warn("[Clarity DevTools] Already initialised. Call dispose() first to re-init."),{dispose:()=>Ee?.dispose()};const t=a??document.body;rt=typeof r=="function"?r:null,Ee=new kr({open:e,position:n}),t.appendChild(Ee.el),Ee.refresh();function o(c){(c.ctrlKey||c.metaKey)&&c.shiftKey&&c.key==="D"&&(c.preventDefault(),Ee?.toggle())}window.addEventListener("keydown",o);const s=vr();kt();const i=setInterval(()=>{kt(),Ee?.showing("3d")&&Ee.refresh()},500);vn("init",{version:"0.2.0"}),gn();function l(){window.removeEventListener("keydown",o),s(),clearInterval(i),yr(),Ee?.dispose(),Ee=null}return{dispose:l}}var kr=class{constructor({open:e,position:n}){this._open=ge(e),this._tab=ge("components"),this._disposed=!1,this.el=document.createElement("div"),this.el.setAttribute("data-clarity-devtools",""),Object.assign(this.el.style,Ar(n));const a=this.el.attachShadow({mode:"open"}),r=document.createElement("style");r.textContent=Pr,a.appendChild(r),this._wrapper=document.createElement("div"),this._wrapper.className="panel",a.appendChild(this._wrapper),this._buildShell(),this._stopEffect=Ge(()=>{this._wrapper.dataset.open=String(this._open.get())}),this._aiUnsub=Cn(()=>{!this._disposed&&this._tab.get()==="ai"&&this._renderBody()})}toggle(){this._open.update(e=>!e),this._open.peek()||At()}refresh(){this._disposed||this._renderBody()}showing(e){return!this._disposed&&this._open.peek()&&this._tab.peek()===e}dispose(){this._disposed=!0,this._stopEffect?.(),this._aiUnsub?.(),this.el.remove()}_buildShell(){const e=document.createElement("button");e.className="toggle-btn",e.title="Clarity DevTools (Ctrl+Shift+D)",e.textContent="⚡",e.addEventListener("click",()=>this.toggle()),this._wrapper.appendChild(e),this._body=document.createElement("div"),this._body.className="body",this._wrapper.appendChild(this._body);const n=document.createElement("div");n.className="header",n.innerHTML=`
      <span class="title">Clarity DevTools</span>
      <span class="tabs">
        <button data-tab="components">Components</button>
        <button data-tab="signals">Signals</button>
        <button data-tab="perf">Perf</button>
        <button data-tab="ai">AI</button>
        <button data-tab="3d">3D</button>
      </span>
      <button class="close-btn" title="Close">✕</button>
    `,n.querySelector(".close-btn").addEventListener("click",()=>this.toggle()),n.querySelectorAll("[data-tab]").forEach(a=>{a.addEventListener("click",()=>{this._tab.peek()==="3d"&&a.dataset.tab!=="3d"&&At(),this._tab.set(a.dataset.tab),this._renderBody()})}),this._body.appendChild(n),this._content=document.createElement("div"),this._content.className="content",this._body.appendChild(this._content)}_renderBody(){if(!this._content)return;const e=this._tab.get();e!=="3d"&&(this._content.innerHTML="",this._3d=null),this._body.querySelectorAll("[data-tab]").forEach(n=>{n.classList.toggle("active",n.dataset.tab===e)}),e==="components"?this._renderComponents():e==="signals"?this._renderSignals():e==="perf"?this._renderPerf():e==="ai"?this._renderAI():e==="3d"&&this._render3D()}_render3D(){for(const[s,i]of ye)wr(s,i);const e=yn(),n=JSON.stringify([this._moving,e.map(s=>[s.index,s.name,s.backend,s.watching,s.tools,s.held&&s.held.ours,s.measuring,s.shared,s.error,s.parts&&s.parts.map(i=>[i.id,i.label,i.on,i.can]),s.compare&&s.compare.stamp,s.result&&s.result.stamp])]);if(this._3d&&this._3d.sig===n&&this._3d.root.isConnected){for(const s of this._3d.live)s(e);return}const a=document.createElement("div"),r=[],t=(s,i,l,c=a)=>{const u=document.createElement(s);return i&&(u.className=i),l!=null&&(u.textContent=l),c.appendChild(u),u},o=(s,i,l,c=!1)=>{const u=t("button","part-btn",s,l);return u.type="button",u.disabled=c,u.addEventListener("click",i),u};if(this._3d={sig:n,root:a,live:r},e.length===0){t("div","empty","No <Scene> on this page. Scenes of @clarity-js/gl show here: why each picture was drawn, and whether the scene is at rest."),this._content.replaceChildren(a);return}for(const s of e){const i=s.index,l=b=>b.find(O=>O.index===i),c=()=>Sr(i),u=b=>{r.push(O=>{const V=l(O);V&&b(V)}),b(s)},g=(b,O)=>{const V=t("div","perf-stat");t("span","stat-label",b,V);const K=t("span","stat-value","",V);u(j=>{K.textContent=O(j)})},m=t("p","section-label");if(u(b=>{m.textContent=`Scene ${b.index}${b.name?` · "${b.name}"`:""}${b.label?" · "+b.label:""} · ${b.backend??"not started"} · ${b.width}×${b.height}`}),!s.watching){t("div","empty","This scene does not say why it draws: it needs @clarity-js/gl 1.0 or later.");continue}g("Now",b=>b.perSecond>0?`${b.perSecond} picture${b.perSecond===1?"":"s"} in the last second`:b.restFor==null?"nothing drawn since the panel opened":`at rest for ${(b.restFor/1e3).toFixed(1)} s`),g("Pictures drawn",b=>String(b.renders)),g("Last picture",b=>b.last?`#${b.last.frame}: ${b.last.calls} draw call${b.last.calls===1?"":"s"}, ${Math.round(b.last.triangles).toLocaleString("en")} triangles${b.last.culled?", "+b.last.culled+" off the screen and not drawn":""}`:"none yet");const f=t("p","section-label","Why it was drawn"),h=t("ul","list"),v=t("p","section-label"),E=t("ul","list");if(u(b=>{if(f.hidden=h.hidden=!b.last,h.replaceChildren(),b.last)for(const O of b.last.why.length?b.last.why:["nobody asked: a picture drawn by the frame loop"])t("li","scene-why",O,h);v.hidden=E.hidden=!b.reasons.length,v.textContent=`Who asked in the last second (${b.perSecond} picture${b.perSecond===1?"":"s"})`,E.replaceChildren();for(const O of b.reasons)t("li","scene-why",`${O.frames}× ${O.why}`,E)}),t("p","section-label","Effects and lights"),s.tools==="none"){t("div","part-note","This scene has no switches to offer: effects and lights are listed from @clarity-js/gl 1.2 on.");continue}if(s.tools==="left-out"){t("div","part-note","This page is a build, and a build leaves the switches out. On the dev server they are here. To have them in a build too: initDevtools({ inspect: inspectScene }), with inspectScene from @clarity-js/gl.");continue}if(s.tools!=="ready"||!s.parts){t("div","part-note","Asking the scene what it draws with…");continue}const T=s.measuring,_=t("div","part-hold"),k=s.shared>1?`all ${s.shared} scenes of this page and every frame() callback share one clock`:"the clock is the page's: every frame() callback waits";s.held?(t("span","part-text",s.held.ours?`This moment is held. Time stands still for the whole page: ${k}.`:`This moment is held. The page had its clock paused already (${k}): it stays paused when this is let go.`,_),o(s.held.ours?"Let time run":"Let go",()=>c().release(),_,T)):(t("span","part-text",`Hold a moment to look at it with a part and without it. Time stops for the whole page: ${k}.`,_),o("Hold this moment",()=>c().hold(),_,T));const P=t("ul","list");for(const b of s.parts){const O=t("li","item part"+(b.on?"":" part-off"),null,P),V=t("label","part-name",null,O),K=t("input",null,null,V);K.type="checkbox",K.checked=b.on,K.disabled=!b.can||T,K.addEventListener("change",()=>c().set(b.id,K.checked)),t("span",null,b.label,V);const j=t("span","item-meta","",O);u(fe=>{const X=fe.parts&&fe.parts.find(me=>me.id===b.id);X&&(j.textContent=[X.detail,X.on?"":"off here",X.idle].filter(Boolean).join(" · "))}),b.can?(o("Compare",()=>c().compare(b.id),O,T).title="This moment with it and without it, side by side",o("Cost",()=>c().measure(b.id,{moving:!!this._moving}),O,T).title="Draw the same pictures with it and without it, and time them"):t("div","part-why",b.why,O)}const D=t("div","part-hold"),R=t("label","part-text",null,D),S=t("input",null,null,R);if(S.type="checkbox",S.checked=!!this._moving,S.disabled=T,S.addEventListener("change",()=>{this._moving=S.checked,this._renderBody()}),t("span",null," Cost over a moving sequence: the game is stepped, and every step is drawn with the part and without it",R),s.parts.some(b=>!b.on)&&o("Let all go",()=>c().clear(),D,T),T){const b=t("div","part-hold"),O=t("span","part-text","",b);u(V=>{O.textContent=V.progress&&V.progress.of?`Measuring: ${V.progress.done} of ${V.progress.of} pictures…`:"Measuring…"}),o("Cancel",()=>c().cancel(),b)}s.error&&t("div","part-why",s.error);const L=s.compare;if(L){t("p","section-label",`The same moment, with ${L.label} and without`);const b=t("div","pair");for(const[O,V]of[[L.with,`with ${L.label}`],[L.without,`without ${L.label}`]]){const K=t("figure",null,null,b),j=t("img",null,null,K);j.src=O,j.alt=V,j.width=L.width,j.height=L.height,t("figcaption",null,V,K)}t("div","part-note",L.blank?"This browser handed back an empty picture of the canvas, so the two cannot be shown or compared here. The switch itself works: look at the scene.":L.most===0?`The two pictures are the same: ${L.label} adds nothing to this moment.`:`${(L.ratio*100).toFixed(1)} % of the picture changes by more than 8 of 255; the largest change in a channel is ${L.most}.`)}const q=s.result;if(q){const b=Mr(q);t("p","section-label",`What ${q.part.label} costs`);const O=t("table","cost"),V=t("tr",null,null,O);for(const K of["","with it","without it","with − without"])t("th",null,K,V);for(const K of b.rows){const j=t("tr",null,null,O);t("td",null,K.name,j).title=K.what,t("td",null,K.on,j),t("td",null,K.off,j),t("td",K.real?"cost-real":"cost-noise",K.difference,j)}t("div","part-note",b.verdict),t("div","part-note",b.where+"."),b.lost&&t("div","part-note",b.lost+".")}}this._content.replaceChildren(a)}_renderAI(){const e=(()=>{try{return Nn()}catch{return[]}})(),n=document.createElement("div");if(e.length===0){const o=document.createElement("p");o.className="empty",o.innerHTML="No AI contracts on screen.<br>Declare <code>ai:readable</code> / <code>ai:actionable</code> / <code>ai:forbidden</code> in a component.",n.appendChild(o)}else{const o=document.createElement("ul");o.className="list";for(const s of e){const i=Object.keys(s.readable??{}),l=Object.keys(s.actionable??{}),c=s.forbidden??[],u=document.createElement("li");u.className="item ai-item",u.innerHTML=`
          <div class="ai-row">
            <span class="item-icon">🤖</span>
            <span class="item-label">${be(s.component??"Component")}</span>
          </div>
          <div class="ai-perms">
            <span class="perm perm-read"  title="ai:readable">👁 ${i.map(be).join(", ")||"—"}</span>
            <span class="perm perm-act"   title="ai:actionable">⚡ ${l.map(be).join(", ")||"—"}</span>
            <span class="perm perm-forbid" title="ai:forbidden">🚫 ${c.map(be).join(", ")||"—"}</span>
          </div>`,o.appendChild(u)}n.appendChild(o)}const a=(()=>{try{return Rn()}catch{return[]}})(),r=document.createElement("div");r.className="ai-feed";const t=a.slice(-12).reverse();if(r.innerHTML=`<div class="ai-feed-head">Audit feed <span class="item-meta">${a.length} total</span></div>`,t.length===0)r.innerHTML+='<p class="empty">No AI activity yet.</p>';else{const o=[];for(const i of t)if(o.push(i),i.type==="batch"&&Array.isArray(i.children))for(const l of i.children)o.push({...l,_child:!0});const s=o.map(i=>{const l=String(i.type??""),c=l.startsWith("forbidden")?"evt-forbid":l==="act"?"evt-act":l==="batch"?"evt-batch":"evt-read",u=i.field??i.action??"";return`<div class="ai-evt ${c}${i._child?" ai-evt-child":""}">
          <span class="evt-type">${be(l)}</span>
          <span class="evt-target">${be(i.component??"")}${u?"."+be(u):""}</span>
        </div>`}).join("");r.innerHTML+=s}n.appendChild(r),this._content.appendChild(n)}_renderComponents(){if(Te.size===0){this._content.innerHTML='<p class="empty">No components registered.<br>Import <code>clarity-js/devtools</code> and call <code>initDevtools()</code>.</p>';return}const e=document.createElement("ul");e.className="list";for(const[,n]of Te){const a=document.createElement("li");a.className="item",a.innerHTML=`
        <span class="item-icon">🧩</span>
        <span class="item-label">${be(n.name)}</span>
        <span class="item-meta">${n.signals.size} signals · ${n.renderCount} renders</span>
      `,e.appendChild(a)}this._content.appendChild(e)}_renderSignals(){if(Le.size===0){this._content.innerHTML='<p class="empty">No signals tracked yet.</p>';return}const e=document.createElement("ul");e.className="list";for(const[,n]of Le){let a;try{const t=n.sig.peek();a=Nr(t)}catch{a="<error>"}const r=document.createElement("li");r.className="item",r.innerHTML=`
        <span class="item-icon">⚡</span>
        <span class="item-label">${be(n.label)}</span>
        <span class="item-value">${be(a)}</span>
      `,e.appendChild(r)}this._content.appendChild(e)}_renderPerf(){const e=[...Te.values()].reduce((i,l)=>i+l.renderCount,0),n=[...Le.values()].reduce((i,l)=>i+l.updateCount,0),a=[...Te.values()].some(i=>i.renderTimes.length>0),r=document.createElement("div");r.innerHTML=`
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
        <span class="stat-value">${Te.size}</span>
      </div>
    `;const t=document.createElement("button");t.className="perf-clear-btn",t.textContent="🗑 Clear perf data",t.addEventListener("click",()=>{xr(),this._renderBody()}),r.appendChild(t);const o=[...Te.values()].sort((i,l)=>l.renderCount-i.renderCount).slice(0,10);if(o.length>0){const i=document.createElement("p");i.className="section-label",i.textContent=a?"Render counts + avg time (ms)":"Most-rendered components",r.appendChild(i);const l=document.createElement("ul");l.className="list";const c=o[0].renderCount||1;for(const u of o){const g=Math.round(u.renderCount/c*100),m=u.renderTimes.length>0?(u.renderTimes.reduce((E,T)=>E+T,0)/u.renderTimes.length).toFixed(2):null,f=u.renderTimes.length>0?Math.max(...u.renderTimes).toFixed(2):null;let h="#a6e3a1";m!==null&&(m>=16?h="#f38ba8":m>=4&&(h="#f9e2af"));const v=document.createElement("li");v.className="item",v.innerHTML=`
          <span class="item-icon">🔁</span>
          <span class="item-label">${be(u.name)}</span>
          <span class="bar-wrap"><span class="bar" style="width:${g}%"></span></span>
          <span class="item-meta">${u.renderCount}×</span>
          ${m!==null?`<span class="item-ms" style="color:${h}" title="max: ${f}ms">⏱${m}ms</span>`:""}
        `,l.appendChild(v)}r.appendChild(l)}const s=[...Le.values()].filter(i=>i.updateCount>0).sort((i,l)=>l.updateCount-i.updateCount).slice(0,8);if(s.length>0){const i=document.createElement("p");i.className="section-label",i.textContent="Most-updated signals",r.appendChild(i);const l=document.createElement("ul");l.className="list";const c=s[0].updateCount||1;for(const u of s){const g=Math.round(u.updateCount/c*100),m=document.createElement("li");m.className="item",m.innerHTML=`
          <span class="item-icon">⚡</span>
          <span class="item-label">${be(u.label)}</span>
          <span class="bar-wrap"><span class="bar bar--signal" style="width:${g}%"></span></span>
          <span class="item-meta">${u.updateCount}×</span>
        `,l.appendChild(m)}r.appendChild(l)}if(at.length>1){const i=document.createElement("p");i.className="section-label",i.textContent=`Render timeline (last ${at.length})`,r.appendChild(i);const l=at.slice(-60),c=Math.max(...l.map(v=>v.duration),1),u=328,g=40,m=2,f=l.map((v,E)=>{const T=m+E/(l.length-1)*(u-m*2),_=g-m-v.duration/c*(g-m*2);return`${T.toFixed(1)},${_.toFixed(1)}`}).join(" "),h=document.createElement("div");h.className="sparkline-wrap",h.innerHTML=`
        <svg viewBox="0 0 ${u} ${g}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:${g}px">
          <polyline points="${be(f)}" fill="none" stroke="#7c3aed" stroke-width="1.5" stroke-linejoin="round"/>
          <line x1="${m}" y1="${g-m}" x2="${u-m}" y2="${g-m}" stroke="#313244" stroke-width="1"/>
        </svg>
        <div class="spark-labels">
          <span>0ms</span>
          <span>${c.toFixed(1)}ms peak</span>
        </div>
      `,r.appendChild(h)}else if(Te.size>0&&!a){const i=document.createElement("p");i.className="perf-hint",i.innerHTML="Timing data appears once <code>_devRenderStart/End</code><br>is wired in the runtime.",r.appendChild(i)}this._content.appendChild(r)}};function Ar(e){const n={position:"fixed",zIndex:"2147483647",fontFamily:"monospace"};switch(e){case"tl":return{...n,top:"16px",left:"16px"};case"tr":return{...n,top:"16px",right:"16px"};case"bl":return{...n,bottom:"16px",left:"16px"};case"br":default:return{...n,bottom:"16px",right:"16px"}}}function be(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function Nr(e){if(e===void 0)return"undefined";if(e===null)return"null";try{const n=JSON.stringify(e);return n.length>80?n.slice(0,77)+"…":n}catch{return String(e)}}var Pr=`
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
`,Rr=`
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec2 uSize;
out vec2 vUv;
void main() {
  vUv = position.xy / uSize + 0.5;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`,Lr=`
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
`;function wn(e=40){const n=document.querySelector("[data-clarity-devtools]")?.shadowRoot?.querySelector('button[data-tab="3d"]');if(n){n.click();return}e>0&&requestAnimationFrame(()=>wn(e-1))}var Cr=()=>typeof matchMedia=="function"&&matchMedia("(min-width: 980px)").matches;function Fr({children:e}={}){return Fe(()=>{const n=ge(0),a=ge(0),r=ge(!0),t=ge(Cr());let o=0;const i=dr().axis("x"),l=jt(),c={value:0},u=ke({vertex:Rr,fragment:Lr,uniforms:{uTime:c,uInk:{value:[.72,.2,.16]},uSize:{value:[9,5]}},cull:"none"}),g=nr(va(l,{color:"#31465c",roughness:.06,metalness:0,opacity:.34}),{ior:1.45,thickness:.9,tint:"#eaf6ff"}),m=Jn({bloom:.7,threshold:.9,samples:0,passes:[ya({radius:.5,strength:1}),ar(),_a({focus:6.5,aperture:.02})]}),f=pn(1),h=Array.from({length:7},(y,z)=>({id:z,r:f.range(.9,2.1),y:f.range(.5,2.3),phase:f.range(0,6.283),rate:f.range(.5,1.3)})),v=Math.min(globalThis.devicePixelRatio||1,1.5);function E(y){n.set(Math.max(-2.2,Math.min(2.2,Number(y)||0))),o=0}function T(){r.set(!r.get())}const _=Qt((y,z)=>{o=o*Math.pow(.2,y)+i.get()*6*y,o!==0&&n.set(Math.max(-2.2,Math.min(2.2,n.get()+o*y))),c.value=z,a.set(z)}),k=Da({name:"sky",color:"#8fa3c8",groundColor:"#16130f",intensity:.5}),P=dn({name:"oven",position:[-2.6,2.2,1.2],target:[0,1,0],width:1.4,height:1,color:"#ffb060",intensity:9}),D=dn({name:"window",position:[2.8,2.6,.6],target:[0,1,0],width:1.2,height:1.6,color:"#9fc4ff",intensity:7}),R=Ua({name:"lamp",position:[0,3.2,2.4],color:"#fff2d8",intensity:5,distance:12}),S=Ke({name:"wall",geometry:"plane",args:[9,5],position:[0,1.6,-2.2],material:u}),L=Ke({name:"floor",geometry:"ground",args:[12,8],color:"#9a9da3",roughness:.8}),q=Ke({name:"glass",geometry:"sphere",args:[.85,5],position:$e(()=>[n.get(),1.15,.4]),material:g}),b=Ke({name:"plinth",geometry:"box",args:[.9,.3,.9],position:$e(()=>[n.get(),.15,.4]),color:"#70747c",roughness:.5}),O=Mn(()=>h,y=>y?.id,(y,z)=>{const U=Ke({geometry:"sphere",args:[.07,2],color:"#201c10",emissive:"#ffd890",emissiveIntensity:3.5,position:$e(()=>[Math.cos(y.get().phase+a.get()*y.get().rate)*y.get().r,y.get().y+Math.sin(a.get()*y.get().rate*1.7+y.get().phase)*.15,.6+Math.sin(y.get().phase+a.get()*y.get().rate)*y.get().r*.6])});return Rt(U)}),V=za({name:"motes",children:{default:[O]}}),K=An(()=>r.get(),()=>{const y=Qa({name:"sparks",count:600,rate:240,lifetime:[.8,1.6],position:$e(()=>[n.get(),2.1,.4]),velocity:[0,1.2,0],velocitySpread:.6,gravity:[0,-1.5,0],size:[.06,0],color:["#ffe0a0","#ff5a10"]});return Rt(y)}),j=ja({name:"lab",lights:l,background:"#0b0d12",dpr:v,effects:m,label:"A glass ball in front of a striped wall, lit by two area lights and a lamp",camera:{position:[0,1.6,6.2],lookAt:[0,1.2,0],fov:38,near:.3,far:40},children:{default:[k,P,D,R,S,L,q,b,V,K]}}),fe=document.createTextNode("Effects Lab"),X=document.createElement("h1");X.appendChild(fe);const me=document.createTextNode("A glass ball, two area lights, a lamp and a lens with glow, refraction, ambient occlusion and depth of field."),ve=document.createElement("p");ve.appendChild(me);const ee=En(()=>t.get()?"In the devtools' 3D tab, switch any effect or light off, hold the picture, compare frames and measure what each part costs on your GPU.":"Open the devtools (the round button, or Ctrl/⌘ + Shift + D) and pick the 3D tab to switch effects off, compare frames and measure their cost."),Y=document.createElement("p");Y.className="lab-how",Y.appendChild(ee);const te=document.createTextNode("Ball"),x=document.createElement("span");x.appendChild(te);const N=document.createElement("input");N.setAttribute("type","range"),N.setAttribute("min","-2.2"),N.setAttribute("max","2.2"),N.setAttribute("step","0.05"),Ge(()=>{Lt(N,"value",n.get())}),N.setAttribute("aria-label","Move the glass ball"),N.addEventListener("input",y=>{E(y.target.value)});const F=document.createElement("label");F.className="lab-row",F.appendChild(x),F.appendChild(N);const B=document.createElement("input");B.setAttribute("type","checkbox"),Ge(()=>{Lt(B,"checked",r.get())}),B.addEventListener("change",y=>{T()});const W=document.createTextNode("Sparks"),Z=document.createElement("span");Z.appendChild(W);const H=document.createElement("label");H.className="lab-row lab-check",H.appendChild(B),H.appendChild(Z);const ie=document.createTextNode("← → also move the ball · add "),ce=document.createTextNode("?gpu"),de=document.createElement("code");de.appendChild(ce);const d=document.createTextNode(" to the address to draw with WebGPU"),w=document.createElement("p");w.className="lab-keys",w.appendChild(ie),w.appendChild(de),w.appendChild(d);const A=document.createElement("section");A.className="lab-card",A.appendChild(X),A.appendChild(ve),A.appendChild(Y),A.appendChild(F),A.appendChild(H),A.appendChild(w);const p=document.createElement("div");p.className="lab-stage",p.appendChild(j),p.appendChild(A);const M=document.createElement("div");return Ge(()=>Sn(M,"lab"+(t.get()?" lab-wide":""))),M.appendChild(p),Tn(()=>{Tr({open:t.get(),inspect:Va}),t.get()&&wn()}),M.__clarity_ai__={component:"EffectsLab",readable:{x:()=>{const y=Je(n.get());return Be({type:"read",component:"EffectsLab",field:"x",value:y}),y},sparks:()=>{const y=Je(r.get());return Be({type:"read",component:"EffectsLab",field:"sparks",value:y}),y}},snapshot:()=>{const y={x:Je(n.get()),sparks:Je(r.get())};return Be({type:"snapshot",component:"EffectsLab",value:y}),y},read(y){if(Object.prototype.hasOwnProperty.call(this.readable,y))return this.readable[y]();_n("EffectsLab",y,"read")},actionable:{place:(...y)=>(Be({type:"act",component:"EffectsLab",action:"place",args:y}),Pt(()=>E(...y))),toggleSparks:(...y)=>(Be({type:"act",component:"EffectsLab",action:"toggleSparks",args:y}),Pt(()=>T(...y)))},act(y,...z){if(Object.prototype.hasOwnProperty.call(this.actionable,y))return this.actionable[y](...z);throw Be({type:"unknown_action",component:"EffectsLab",action:y}),new Error("[Clarity AI] Unknown action '"+y+"' on EffectsLab. Declared: place, toggleSparks")},params:{},batch(y){return y(this)},forbidden:[]},M},"EffectsLab")}/[?&]gpu\b/.test(location.search)&&$a(Ga),(document.modelContext||navigator.modelContext)&&import("./webmcp-OOOGXE7N.js").then(e=>e.autoWebMCP()),Ln(Fr,document.getElementById("app"));
