import{_aiAuditRecord as Ie,_aiCall as Pt,_aiCopy as Ze,_aiThrowForbidden as yn,_child as wn,_class as _n,_component as Le,_list as En,_nodes as Rt,_onMount as Sn,_prop as Ct,_toNode as Tn,_when as An,aiDiscover as kn,batch as Mn,computed as Be,effect as $e,getAIAuditLog as Nn,getOwner as ot,isReactive as it,mount as Pn,onAIAction as Rn,onDispose as Fe,onMount as Cn,signal as me,untrack as st}from"./chunk-7HDCCAQ6.js";var Lt={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,a){const r=Math.sin(a/2);return e[0]=n[0]*r,e[1]=n[1]*r,e[2]=n[2]*r,e[3]=Math.cos(a/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,a){const r=n[0],t=n[1],o=n[2],s=n[3],i=a[0],l=a[1],u=a[2],c=a[3];return e[0]=r*c+s*i+t*u-o*l,e[1]=t*c+s*l+o*i-r*u,e[2]=o*c+s*u+r*l-t*i,e[3]=s*c-r*i-t*l-o*u,e},slerp(e,n,a,r){let t=a[0],o=a[1],s=a[2],i=a[3],l=n[0]*t+n[1]*o+n[2]*s+n[3]*i;l<0&&(l=-l,t=-t,o=-o,s=-s,i=-i);let u=1-r,c=r;if(l<.9995){const y=Math.acos(l),S=Math.sin(y);u=Math.sin((1-r)*y)/S,c=Math.sin(r*y)/S}const g=n[0]*u+t*c,m=n[1]*u+o*c,f=n[2]*u+s*c,d=n[3]*u+i*c,v=Math.hypot(g,m,f,d)||1;return e[0]=g/v,e[1]=m/v,e[2]=f/v,e[3]=d/v,e},look(e,n,a=[0,1,0]){let r=n[0],t=n[1],o=n[2],s=Math.hypot(r,t,o);if(s<1e-9)return e;r/=s,t/=s,o/=s;let i=a[1]*o-a[2]*t,l=a[2]*r-a[0]*o,u=a[0]*t-a[1]*r;s=Math.hypot(i,l,u),s<1e-6&&(i=1,l=0,u=0,s=1),i/=s,l/=s,u/=s;const c=t*u-o*l,g=o*i-r*u,m=r*l-t*i,f=i+g+o;if(f>0){const d=Math.sqrt(f+1)*2;e[3]=d/4,e[0]=(m-t)/d,e[1]=(r-u)/d,e[2]=(l-c)/d}else if(i>g&&i>o){const d=Math.sqrt(1+i-g-o)*2;e[3]=(m-t)/d,e[0]=d/4,e[1]=(c+l)/d,e[2]=(r+u)/d}else if(g>o){const d=Math.sqrt(1+g-i-o)*2;e[3]=(r-u)/d,e[0]=(c+l)/d,e[1]=d/4,e[2]=(t+m)/d}else{const d=Math.sqrt(1+o-i-g)*2;e[3]=(l-c)/d,e[0]=(r+u)/d,e[1]=(t+m)/d,e[2]=d/4}return e},fromEulerYXZ(e,n,a,r){const t=Math.cos(n/2),o=Math.cos(a/2),s=Math.cos(r/2),i=Math.sin(n/2),l=Math.sin(a/2),u=Math.sin(r/2);return e[0]=i*o*s+t*l*u,e[1]=t*l*s-i*o*u,e[2]=t*o*u-i*l*s,e[3]=t*o*s+i*l*u,e}},oe={create(){const e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,a){const r=n[0],t=n[1],o=n[2],s=n[3],i=n[4],l=n[5],u=n[6],c=n[7],g=n[8],m=n[9],f=n[10],d=n[11],v=n[12],y=n[13],S=n[14],E=n[15];for(let P=0;P<4;P++){const $=a[P*4],Y=a[P*4+1],L=a[P*4+2],A=a[P*4+3];e[P*4]=r*$+i*Y+g*L+v*A,e[P*4+1]=t*$+l*Y+m*L+y*A,e[P*4+2]=o*$+u*Y+f*L+S*A,e[P*4+3]=s*$+c*Y+d*L+E*A}return e},invert(e,n){const a=n[0],r=n[1],t=n[2],o=n[3],s=n[4],i=n[5],l=n[6],u=n[7],c=n[8],g=n[9],m=n[10],f=n[11],d=n[12],v=n[13],y=n[14],S=n[15],E=a*i-r*s,P=a*l-t*s,$=a*u-o*s,Y=r*l-t*i,L=r*u-o*i,A=t*u-o*l,F=c*v-g*d,Z=c*y-m*d,w=c*S-f*d,O=g*y-m*v,X=g*S-f*v,K=m*S-f*y;let V=E*K-P*X+$*O+Y*w-L*Z+A*F;return V?(V=1/V,e[0]=(i*K-l*X+u*O)*V,e[1]=(t*X-r*K-o*O)*V,e[2]=(v*A-y*L+S*Y)*V,e[3]=(m*L-g*A-f*Y)*V,e[4]=(l*w-s*K-u*Z)*V,e[5]=(a*K-t*w+o*Z)*V,e[6]=(y*$-d*A-S*P)*V,e[7]=(c*A-m*$+f*P)*V,e[8]=(s*X-i*w+u*F)*V,e[9]=(r*w-a*X-o*F)*V,e[10]=(d*L-v*$+S*E)*V,e[11]=(g*$-c*L-f*E)*V,e[12]=(i*Z-s*O-l*F)*V,e[13]=(a*O-r*Z+t*F)*V,e[14]=(v*P-d*Y-y*E)*V,e[15]=(c*Y-g*P+m*E)*V,e):oe.identity(e)},perspective(e,n,a,r,t){const o=1/Math.tan(n/2),s=1/(r-t);return e.fill(0),e[0]=o/a,e[5]=o,e[10]=t===1/0?-1:(t+r)*s,e[11]=-1,e[14]=t===1/0?-2*r:2*t*r*s,e},ortho(e,n,a,r,t,o,s){const i=1/(n-a),l=1/(r-t),u=1/(o-s);return e.fill(0),e[0]=-2*i,e[5]=-2*l,e[10]=2*u,e[12]=(n+a)*i,e[13]=(t+r)*l,e[14]=(s+o)*u,e[15]=1,e},compose(e,n,a,r){const t=a[0],o=a[1],s=a[2],i=a[3],l=t+t,u=o+o,c=s+s,g=t*l,m=t*u,f=t*c,d=o*u,v=o*c,y=s*c,S=i*l,E=i*u,P=i*c;return e[0]=(1-(d+y))*r[0],e[1]=(m+P)*r[0],e[2]=(f-E)*r[0],e[3]=0,e[4]=(m-P)*r[1],e[5]=(1-(g+y))*r[1],e[6]=(v+S)*r[1],e[7]=0,e[8]=(f+E)*r[2],e[9]=(v-S)*r[2],e[10]=(1-(g+d))*r[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,a,r=[0,1,0]){let t=n[0]-a[0],o=n[1]-a[1],s=n[2]-a[2],i=Math.hypot(t,o,s)||1;t/=i,o/=i,s/=i;let l=r[1]*s-r[2]*o,u=r[2]*t-r[0]*s,c=r[0]*o-r[1]*t;i=Math.hypot(l,u,c),i<1e-6&&(l=1,u=0,c=0,i=1),l/=i,u/=i,c/=i;const g=o*c-s*u,m=s*l-t*c,f=t*u-o*l;return e[0]=l,e[1]=u,e[2]=c,e[3]=0,e[4]=g,e[5]=m,e[6]=f,e[7]=0,e[8]=t,e[9]=o,e[10]=s,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,a){const r=a[0],t=a[1],o=a[2],s=n[3]*r+n[7]*t+n[11]*o+n[15]||1;return e[0]=(n[0]*r+n[4]*t+n[8]*o+n[12])/s,e[1]=(n[1]*r+n[5]*t+n[9]*o+n[13])/s,e[2]=(n[2]*r+n[6]*t+n[10]*o+n[14])/s,e}},Ft=`#version 300 es
`,zt=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,lt=0,ze=class{constructor({attributes:e={},index:n=null,count:a,instances:r,mode:t="triangles"}={}){this.id=++lt,this.mode=t,this.attributes={};for(const[s,i]of Object.entries(e))this.attributes[s]={size:3,instanced:!1,dynamic:!1,version:1,...i,data:Array.isArray(i.data)?new Float32Array(i.data):i.data};this.index=n?{data:n,version:1}:null;const o=Object.values(this.attributes).find(s=>!s.instanced&&s.data);this.count=a??(n?n.length:o?o.data.length/o.size:0),this.instances=r,this._gpu=null,this._bounds=null,this._boundsOf=0,this._given=null}get bounds(){return this._given||this._measure()}_measure(){const e=this.attributes.position;if(!e||!e.data||e.instanced||e.size<3)return null;if(this._bounds&&this._boundsOf===e.version)return this._bounds;const n=e.data,a=e.size;let r=1/0,t=1/0,o=1/0,s=-1/0,i=-1/0,l=-1/0;for(let f=0;f+2<n.length;f+=a){const d=n[f],v=n[f+1],y=n[f+2];d<r&&(r=d),d>s&&(s=d),v<t&&(t=v),v>i&&(i=v),y<o&&(o=y),y>l&&(l=y)}if(r>s)return null;const u=(r+s)/2,c=(t+i)/2,g=(o+l)/2;let m=0;for(let f=0;f+2<n.length;f+=a){const d=(n[f]-u)**2+(n[f+1]-c)**2+(n[f+2]-g)**2;d>m&&(m=d)}return this._boundsOf=e.version,this._bounds={min:[r,t,o],max:[s,i,l],center:[u,c,g],radius:Math.sqrt(m)}}set bounds(e){if(!e){this._given=null;return}const n=e.center||(e.min&&e.max?[(e.min[0]+e.max[0])/2,(e.min[1]+e.max[1])/2,(e.min[2]+e.max[2])/2]:[0,0,0]),a=e.radius??(e.min&&e.max?Math.hypot(e.max[0]-e.min[0],e.max[1]-e.min[1],e.max[2]-e.min[2])/2:0);this._given={min:e.min||n.map(r=>r-a),max:e.max||n.map(r=>r+a),center:n,radius:a,given:!0}}touch(e){return this.attributes[e].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function Ae({vertex:e,fragment:n,uniforms:a={},defines:r={},blend:t=null,depthTest:o=!0,depthWrite:s=!0,cull:i="back",polygonOffset:l=null,colorWrite:u=!0,feedback:c=null}){const g={id:++lt,vertex:e,fragment:n,uniforms:a,defines:r,blend:t,depthTest:o,depthWrite:s,cull:i,polygonOffset:l,colorWrite:u,feedback:c,_key:null};return Ln?.(g),g}var Ln=null,Fn=class{constructor({width:e,height:n=e,depth:a=0,data:r,format:t=a?"r8":"rgba8",filter:o="linear",wrap:s=a?"repeat":"clamp",mipmap:i=!1,srgb:l=!1,anisotropy:u=1}){this.width=e,this.height=n,this.depth=a,this.data=r,this.format=t,this.filter=o,this.wrap=s,this.mipmap=i,this.srgb=l,this.anisotropy=u,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},De=class{constructor(e=null,n=null){this.geometry=e,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.cull=void 0,this.bounds=null,this.skin=null,this.world=oe.create(),this._local=oe.create(),this._q=Lt.create()}add(...e){for(const n of e)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(e){const n=this.children.indexOf(e);return n>=0&&(this.children.splice(n,1),e.parent=null),this}updateWorld(e){oe.compose(this._local,this.position,this.quaternion||Lt.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),e?oe.multiply(this.world,e,this._local):this.world.set(this._local);for(const n of this.children)n.updateWorld(this.world)}},Dt=class{constructor(){this.projection=oe.create(),this.world=oe.create(),this.view=oe.create(),this.viewProjection=oe.create(),this.inverseProjection=oe.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(e=this.fov,n=this.aspect,a=this.near,r=this.far){return this.fov=e,this.aspect=n,this.near=a,this.far=r,this.isOrtho=!1,oe.perspective(this.projection,e*Math.PI/180,n,a,r),this._made=[0,e,n,a,r,this.projection[10],this.projection[14]],this._sync()}ortho(e,n,a,r,t,o){return this.isOrtho=!0,this.near=t,this.far=o,oe.ortho(this.projection,e,n,a,r,t,o),this._made=[1,e,n,a,r,t,o,this.projection[10],this.projection[14]],this._sync()}get reversedProjection(){const e=this.projection,n=this._revM??(this._revM=oe.create()),a=this._made;if(n.set(e),a&&e[10]===a[a.length-2]&&e[14]===a[a.length-1]){const r=a[0]?a[5]:a[3],t=a[0]?a[6]:a[4];n[2]=0,n[6]=0,a[0]?(n[10]=1/(t-r),n[14]=t/(t-r)):(n[10]=t===1/0?0:r/(t-r),n[14]=t===1/0?r:t*r/(t-r))}else for(let r=0;r<4;r++)n[r*4+2]=(e[r*4+3]-e[r*4+2])/2;return n}place(e,n,a){return this.position[0]=e[0],this.position[1]=e[1],this.position[2]=e[2],oe.lookAt(this.world,e,n,a),this._sync()}shift(e,n,a){return this.position[0]+=e,this.position[1]+=n,this.position[2]+=a,this.world[12]+=e,this.world[13]+=n,this.world[14]+=a,this._sync()}_sync(){return oe.invert(this.view,this.world),oe.multiply(this.viewProjection,this.projection,this.view),oe.invert(this.inverseProjection,this.projection),this._planes=null,this}sees(e){if(e.cull===!1)return!0;const n=e.geometry,a=e.bounds||n&&n.bounds;if(!a||e.cull!==!0&&!e.bounds&&!a.given&&!(e.material&&e.material.still&&!e.skin&&!n.instances))return!0;let r=this._planes;if(!r){r=this._planes=new Float32Array(24);const c=this.viewProjection;for(let g=0;g<6;g++){const m=g>>1,f=g&1?-1:1,d=c[3]+f*c[m],v=c[7]+f*c[4+m],y=c[11]+f*c[8+m],S=c[15]+f*c[12+m],E=Math.hypot(d,v,y)||1;r[g*4]=d/E,r[g*4+1]=v/E,r[g*4+2]=y/E,r[g*4+3]=S/E}}const t=e.world,o=a.center,s=t[0]*o[0]+t[4]*o[1]+t[8]*o[2]+t[12],i=t[1]*o[0]+t[5]*o[1]+t[9]*o[2]+t[13],l=t[2]*o[0]+t[6]*o[1]+t[10]*o[2]+t[14],u=a.radius*Math.sqrt(Math.max(t[0]*t[0]+t[1]*t[1]+t[2]*t[2],t[4]*t[4]+t[5]*t[5]+t[6]*t[6],t[8]*t[8]+t[9]*t[9]+t[10]*t[10]));for(let c=0;c<24;c+=4)if(r[c]*s+r[c+1]*i+r[c+2]*l+r[c+3]<-u)return!1;return!0}project(e,n=[0,0,0]){return oe.transformPoint(n,this.viewProjection,e)}ray(e,n,a=[0,0,0],r=[0,0,0]){const t=oe.invert(Ut,this.viewProjection),o=oe.transformPoint(Ot,t,[e,n,-1]),s=oe.transformPoint(It,t,[e,n,0]),i=s[0]-o[0],l=s[1]-o[1],u=s[2]-o[2],c=Math.hypot(i,l,u)||1;return a[0]=o[0],a[1]=o[1],a[2]=o[2],r[0]=i/c,r[1]=l/c,r[2]=u/c,{origin:a,direction:r}}toGround(e,n,a=0,r=[0,0,0]){const t=oe.invert(Ut,this.viewProjection),o=oe.transformPoint(Ot,t,[e,n,-1]),s=oe.transformPoint(It,t,[e,n,0]),i=s[1]-o[1];if(Math.abs(i)<1e-9)return null;const l=(a-o[1])/i;return l<0?null:(r[0]=o[0]+(s[0]-o[0])*l,r[1]=a,r[2]=o[2]+(s[2]-o[2])*l,r)}},Ut=oe.create(),Ot=[0,0,0],It=[0,0,0],ct=null,zn=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT],depth32f:[e.DEPTH_COMPONENT32F,e.DEPTH_COMPONENT,e.FLOAT]});function Dn(e,{alpha:n=!1,antialias:a=!1,preserveDrawingBuffer:r=!1}={}){const t=e.getContext("webgl2",{alpha:n,antialias:a,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:r,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");const o=zn(t),s=h=>{throw new Error(`[clarity-gl] '${h}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},i=new Map,l={calls:0,triangles:0,programs:0,frames:0,restored:0,culled:0};let u=null,c=null,g=e.width,m=e.height,f=null,d=!1,v=!1,y=0,S=null;const E=new Set,P=new Set,$=()=>{v=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),S=t.getExtension("EXT_clip_control"),S&&typeof S.clipControlEXT!="function"&&(S=null),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};$(),e.addEventListener("webglcontextlost",h=>{h.preventDefault(),d=!0}),e.addEventListener("webglcontextrestored",()=>{$(),y++,i.clear(),l.programs=0,l.restored++,f=null,u=null;for(const h in te)te[h]=void 0;for(const h of E)h._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,g,m),d=!1;for(const h of P)try{h()}catch(_){console.error("[clarity-gl] onRestore:",_)}});function Y(h,_,M,N){const p=t.createShader(h);if(t.shaderSource(p,_),t.compileShader(p),!t.getShaderParameter(p,t.COMPILE_STATUS)){const T=t.getShaderInfoLog(p)||"",b=+(T.match(/ERROR: \d+:(\d+)/)||[])[1],C=_.split(`
`),I=b?C.slice(Math.max(0,b-3),b+2).map((D,ee)=>`${Math.max(1,b-2)+ee}: ${D}`).join(`
`):"";throw t.deleteShader(p),Object.assign(new Error(`[clarity-gl] ${M} shader did not compile
${T}
${I}`),{shader:{backend:"webgl2",stage:M,log:T,line:b,source:_,material:N}})}return p}function L(h){h._key||(h._key=Object.entries(h.defines).map(([C,I])=>`#define ${C} ${I}
`).join("")+"\0"+h.vertex+"\0"+h.fragment+(h.feedback?"\0"+Object.keys(h.feedback).join():""));let _=i.get(h._key);if(_)return _;const M=Object.entries(h.defines).map(([C,I])=>`#define ${C} ${I}
`).join(""),N=Y(t.VERTEX_SHADER,Ft+M+zt+h.vertex,"vertex",h),p=Y(t.FRAGMENT_SHADER,Ft+M+zt+h.fragment,"fragment",h),T=t.createProgram();if(t.attachShader(T,N),t.attachShader(T,p),h.feedback&&t.transformFeedbackVaryings(T,Object.keys(h.feedback),t.SEPARATE_ATTRIBS),t.linkProgram(T),t.deleteShader(N),t.deleteShader(p),!t.getProgramParameter(T,t.LINK_STATUS)){const C=t.getProgramInfoLog(T)||"";throw Object.assign(new Error(`[clarity-gl] program did not link
`+C),{shader:{backend:"webgl2",stage:"link",log:C,material:h}})}_={id:++lt,handle:T,uniforms:[],attributes:[],builtin:{}};let b=0;for(let C=0,I=t.getProgramParameter(T,t.ACTIVE_UNIFORMS);C<I;C++){const D=t.getActiveUniform(T,C),ee=D.name.replace(/\[0\]$/,""),B=t.getUniformLocation(T,D.name),U=D.type;let G,Q=null;if(U===t.SAMPLER_2D||U===t.SAMPLER_2D_SHADOW||U===t.SAMPLER_3D||U===t.SAMPLER_CUBE)Q={unit:b++,target:U===t.SAMPLER_3D?t.TEXTURE_3D:U===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(U===t.FLOAT)G=D.size>1?re=>t.uniform1fv(B,re):re=>t.uniform1f(B,re);else if(U===t.FLOAT_VEC2)G=re=>t.uniform2fv(B,re);else if(U===t.FLOAT_VEC3)G=re=>t.uniform3fv(B,re);else if(U===t.FLOAT_VEC4)G=re=>t.uniform4fv(B,re);else if(U===t.FLOAT_MAT4)G=re=>t.uniformMatrix4fv(B,!1,re);else if(U===t.FLOAT_MAT3)G=re=>t.uniformMatrix3fv(B,!1,re);else if(U===t.INT||U===t.BOOL)G=re=>t.uniform1i(B,re);else if(U===t.INT_VEC2)G=re=>t.uniform2iv(B,re);else continue;const ce={name:ee,loc:B,set:G,sampler:Q};ee==="modelMatrix"||ee==="viewMatrix"||ee==="projectionMatrix"||ee==="cameraPosition"||ee==="tBones"?_.builtin[ee]=ce:_.uniforms.push(ce)}for(let C=0,I=t.getProgramParameter(T,t.ACTIVE_ATTRIBUTES);C<I;C++){const D=t.getActiveAttrib(T,C);D.name.startsWith("gl_")||_.attributes.push({name:D.name,loc:t.getAttribLocation(T,D.name),columns:D.type===t.FLOAT_MAT4?4:1})}return i.set(h._key,_),l.programs++,_}function A(h){if(h._gpu&&h._gpu.gl===t&&h._gpu.gen===y)return h._gpu;const _=new Map,M=new Map,N=new Map;let p=null,T=0,b=0;return h._gpu={vaos:M,gl:t,gen:y,lookups:N,buffer(C){const I=h.attributes[C];if(I.shared)return A(I.shared[0]).buffer(I.shared[1]);let D=_.get(C);return D||(D={handle:t.createBuffer(),version:0},_.set(C,D)),D.version!==I.version&&(t.bindBuffer(t.ARRAY_BUFFER,D.handle),D.version===0||D.bytes!==I.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,I.data,I.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),D.bytes=I.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,I.data),D.version=I.version),D.handle},index(){return h.index?(p||(p=t.createBuffer()),T!==h.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,p),t.bufferData(t.ELEMENT_ARRAY_BUFFER,h.index.data,t.STATIC_DRAW),T=h.index.version,b=h.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),b):0},get indexBuf(){return p},free(){for(const C of _.values())t.deleteBuffer(C.handle);for(const C of M.values())t.deleteVertexArray(C);p&&t.deleteBuffer(p);for(const C of N.values())C.dispose()}}}function F(h,_){const M=A(h);let N=M.vaos.get(_.id);const p=!N;p&&(N=t.createVertexArray(),M.vaos.set(_.id,N)),t.bindVertexArray(N);for(const b of _.attributes){const C=h.attributes[b.name];if(!C){if(b.columns===4)for(let B=0;B<4;B++)t.vertexAttrib4f(b.loc+B,B===0?1:0,B===1?1:0,B===2?1:0,B===3?1:0);else{const B=b.name==="color"||b.name==="instanceColor"?1:0;t.vertexAttrib4f(b.loc,B,B,B,b.name==="skinWeight"?0:1)}continue}const I=M.buffer(b.name);if(!p)continue;t.bindBuffer(t.ARRAY_BUFFER,I);const D=C.size/b.columns,ee=b.columns>1?C.size*4:0;for(let B=0;B<b.columns;B++)t.enableVertexAttribArray(b.loc+B),t.vertexAttribPointer(b.loc+B,D,t.FLOAT,!1,ee,B*D*4),t.vertexAttribDivisor(b.loc+B,C.instanced?1:0)}const T=M.index();return p&&h.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,M.indexBuf),T}const Z=(h,_,M,N,p=1)=>{const T=_==="nearest"?t.NEAREST:t.LINEAR,b=M==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;if(p>1&&N&&_!=="nearest"){const C=t.getExtension("EXT_texture_filter_anisotropic");C&&t.texParameterf(h,C.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(p,t.getParameter(C.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1))}t.texParameteri(h,t.TEXTURE_MIN_FILTER,N?t.LINEAR_MIPMAP_LINEAR:T),t.texParameteri(h,t.TEXTURE_MAG_FILTER,T),t.texParameteri(h,t.TEXTURE_WRAP_S,b),t.texParameteri(h,t.TEXTURE_WRAP_T,b),h===t.TEXTURE_3D&&t.texParameteri(h,t.TEXTURE_WRAP_R,b)};function w({width:h,height:_,data:M=null,format:N="rgba8",filter:p="linear",wrap:T="clamp",compare:b=!1,mipmap:C=!1,srgb:I=!1,anisotropy:D=1}){const ee=ct&&ct.formats[N],[B,U,G]=ee?[]:o[N]||s(N);let Q=M;const ce={tex:null,target:t.TEXTURE_2D,width:h,height:_,update(re){if(Q=re,ee){t.deleteTexture(ce.tex),ce._make();return}t.bindTexture(t.TEXTURE_2D,ce.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,h,_,U,G,re),C&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(ce.tex),E.delete(ce)},_make(){if(ce.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,ce.tex),ee){ct.upload(t,ee,{width:h,height:_,format:N,srgb:I,levels:Array.isArray(Q)?Q:[Q]}),Z(t.TEXTURE_2D,p,T,Array.isArray(Q)&&Q.length>1,D);return}t.texImage2D(t.TEXTURE_2D,0,B,h,_,0,U,G,Q),C&&t.generateMipmap(t.TEXTURE_2D),Z(t.TEXTURE_2D,(N==="depth"||N==="depth32f")&&!b?"nearest":p,T,C,D),b&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return ce._make(),E.add(ce),ce}function O({size:h,width:_=h,height:M=h,depth:N=h,data:p,filter:T="linear",wrap:b="repeat",format:C="r8"}){const[I,D,ee]=o[C];let B=p;const U={tex:null,target:t.TEXTURE_3D,width:_,height:M,depth:N,update(G){B=G,t.bindTexture(t.TEXTURE_3D,U.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,_,M,N,D,ee,G)},dispose(){t.deleteTexture(U.tex),E.delete(U)},_make(){U.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,U.tex),t.texImage3D(t.TEXTURE_3D,0,I,_,M,N,0,D,ee,B),Z(t.TEXTURE_3D,T,b)}};return U._make(),E.add(U),U}function X(h){let _=h._gpu;return!_||_.gl!==t?(_=h._gpu=h.depth?O({width:h.width,height:h.height,depth:h.depth,data:h.data,filter:h.filter,wrap:h.wrap,format:h.format}):w(h),_.version=h.version,_.gl=t):_.version!==h.version&&(_.update(h.data),_.version=h.version),_}function K(h,_,{format:M="rgba16f",depth:N=!1,samples:p=0,filter:T="linear",wrap:b="clamp",reversed:C=!1}={}){h=Math.max(1,h|0),_=Math.max(1,_|0),M==="rgba16f"&&!v&&(M="rgba8");const I=N==="shadow",D=!!(C&&N&&!I&&S),ee=D?t.DEPTH_COMPONENT32F:t.DEPTH_COMPONENT24;let B=[];const U={width:h,height:_,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,reversed:D,dispose(){B.forEach(G=>G()),B=[],U.texture?.dispose(),U.depthTexture?.dispose(),E.delete(U)},_make(){const G=t.createFramebuffer();if(B=[()=>t.deleteFramebuffer(G)],U.fbo=U.draw=G,U.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,G),I?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,U.texture.tex,0),U.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,U.depthTexture.tex,0);else if(N){const Q=t.createRenderbuffer();B.push(()=>t.deleteRenderbuffer(Q)),t.bindRenderbuffer(t.RENDERBUFFER,Q),t.renderbufferStorage(t.RENDERBUFFER,ee,h,_),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,Q)}if(p>0&&!I){const Q=t.createFramebuffer(),ce=t.createRenderbuffer(),re=Math.min(p,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,Q),t.bindRenderbuffer(t.RENDERBUFFER,ce),t.renderbufferStorageMultisample(t.RENDERBUFFER,re,o[M][0],h,_),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,ce);let Ce=null;N&&(Ce=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,Ce),t.renderbufferStorageMultisample(t.RENDERBUFFER,re,ee,h,_),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,Ce)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(U.draw=Q,U.resolveBits=t.COLOR_BUFFER_BIT|(N==="texture"?t.DEPTH_BUFFER_BIT:0),B.push(()=>{t.deleteFramebuffer(Q),t.deleteRenderbuffer(ce),Ce&&t.deleteRenderbuffer(Ce)})):(t.deleteFramebuffer(Q),t.deleteRenderbuffer(ce),Ce&&t.deleteRenderbuffer(Ce))}t.bindFramebuffer(t.FRAMEBUFFER,u?u.draw:null)}};return I||(U.texture=w({width:h,height:_,format:M,filter:T,wrap:b})),(N==="texture"||I)&&(U.depthTexture=w({width:h,height:_,format:D?"depth32f":"depth",compare:I,filter:I?"linear":"nearest"})),U._make(),E.add(U),U}function V(h){!h||h.draw===h.fbo||!h.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,h.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,h.fbo),t.blitFramebuffer(0,0,h.width,h.height,0,0,h.width,h.height,h.resolveBits,t.NEAREST),h.dirty=!1)}function fe(h=null){h!==u&&V(u),u=h,t.bindFramebuffer(t.FRAMEBUFFER,h?h.draw:c?c.fbo:null),!h&&c?H(c.x,c.y,c.width,c.height):(t.viewport(0,0,h?h.width:g,h?h.height:m),t.disable(t.SCISSOR_TEST)),h&&(h.dirty=!0)}const H=(h,_,M,N)=>{t.viewport(h,_,M,N),t.enable(t.SCISSOR_TEST),t.scissor(h,_,M,N)};function he(h,_,M,N){if(h===void 0){!u&&c?H(c.x,c.y,c.width,c.height):(t.viewport(0,0,u?u.width:g,u?u.height:m),t.disable(t.SCISSOR_TEST));return}H(h,_,M,N)}function pe(h=0,_=0,M=0,N=1,p=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(h,_,M,N),p&&t.clearDepth(u&&u.reversed?0:1),t.clear(t.COLOR_BUFFER_BIT|(p?t.DEPTH_BUFFER_BIT:0)),te.depthWrite=!0,te.colorWrite=!0}const te={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0,reversed:!1,offsetSign:1};function q(h){te.blend!==h.blend&&(te.blend=h.blend,h.blend?(t.enable(t.BLEND),h.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),te.depthTest!==h.depthTest&&(te.depthTest=h.depthTest,h.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(te.reversed?t.GEQUAL:t.LEQUAL)),te.depthWrite!==h.depthWrite&&(te.depthWrite=h.depthWrite,t.depthMask(h.depthWrite)),te.colorWrite!==h.colorWrite&&(te.colorWrite=h.colorWrite,t.colorMask(h.colorWrite,h.colorWrite,h.colorWrite,h.colorWrite)),te.cull!==h.cull&&(te.cull=h.cull,h.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(h.cull==="front"?t.FRONT:t.BACK)));const _=h.polygonOffset,M=_&&te.reversed?-1:1;(te.offset!==_||te.offsetSign!==M)&&(te.offset=_,te.offsetSign=M,_?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(_[0]*M,_[1]*M)):t.disable(t.POLYGON_OFFSET_FILL))}function ne(h,_){for(const M of h.uniforms){const N=_[M.name];if(!N)continue;const p=typeof N=="function"?N():N.peek?N.peek():N.value;M.sampler?(t.activeTexture(t.TEXTURE0+M.sampler.unit),t.bindTexture(M.sampler.target,p?p.tex||X(p).tex:null),t.uniform1i(M.loc,M.sampler.unit)):p!=null&&M.set(p)}}function x(h,_){const M=F(h,_),N=h.count,p=h.mode==="lines"?t.LINES:h.mode==="points"?t.POINTS:t.TRIANGLES;if(h.instances!==void 0){if(h.instances<=0)return;h.index?t.drawElementsInstanced(p,N,M,0,h.instances):t.drawArraysInstanced(p,0,N,h.instances),p===t.TRIANGLES&&(l.triangles+=N/3*h.instances)}else h.index?t.drawElements(p,N,M,0):t.drawArrays(p,0,N),p===t.TRIANGLES&&(l.triangles+=N/3);l.calls++}let k=null,R=0;function z(h,_){_&&_._stamp!==R&&(_._stamp=R,_.update()),k??(k=new Fn({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+h.sampler.unit),t.bindTexture(t.TEXTURE_2D,X(_?_.texture:k).tex),t.uniform1i(h.loc,h.sampler.unit)}const j=[];function J(h){if(h.visible){h.geometry&&h.material&&j.push(h);for(const _ of h.children)J(_)}}function W(h){te.reversed!==h&&(te.reversed=h,S&&S.clipControlEXT(S.LOWER_LEFT_EXT,h?S.ZERO_TO_ONE_EXT:S.NEGATIVE_ONE_TO_ONE_EXT),t.depthFunc(h?t.GEQUAL:t.LEQUAL))}function se(h,_,{override:M=null,layers:N=1}={}){if(d)return;const p=!!(u&&u.reversed);W(p);const T=p&&_.reversedProjection||_.projection;h.updateWorld(null),R++,j.length=0,J(h),j.sort((b,C)=>!!b.material.blend-!!C.material.blend||b.order-C.order);for(const b of j){if(!(b.layers&N))continue;if(_.sees&&!_.sees(b)){l.culled++;continue}const C=M||b.material,I=L(C);f!==I&&(t.useProgram(I.handle),f=I),q(C);const D=I.builtin;D.modelMatrix&&D.modelMatrix.set(b.world),D.viewMatrix&&D.viewMatrix.set(_.view),D.projectionMatrix&&D.projectionMatrix.set(T),D.cameraPosition&&D.cameraPosition.set(_.position),D.tBones&&z(D.tBones,b.skin),ne(I,C.uniforms),x(b.geometry,I)}t.bindVertexArray(null)}function le(h,_){if(d)return;const M=L(_);f!==M&&(t.useProgram(M.handle),f=M),W(!!(u&&u.reversed)),q(_),M.builtin.tBones&&z(M.builtin.tBones,null),ne(M,_.uniforms),x(h,M),t.bindVertexArray(null)}return{backend:"webgl2",gl:t,canvas:e,stats:l,texture:w,texture3D:O,target:K,setTarget:fe,viewport:he,clear:pe,render:se,draw:le,program:L,get floatTargets(){return v},get reversedDepth(){return!!S},flush(){},_k:{use(h){const _=L(h);return f!==_&&(t.useProgram(_.handle),f=_),ne(_,h.uniforms),_},bind:F,gpu:A},get lost(){return d},onRestore(h){return P.add(h),()=>P.delete(h)},setSize(h,_){g=e.width=Math.max(1,Math.round(h)),m=e.height=Math.max(1,Math.round(_)),u||t.viewport(0,0,g,m)},get width(){return c?c.width:g},get height(){return c?c.height:m},screen(h=null){c=h,u||fe(null)},dispose(){for(const h of i.values())t.deleteProgram(h.handle);i.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function Un(e,n,a,r){if(e.lost)return;if(e._feedback){e._feedback(n,a,r);return}const t=e.gl,o=e._k;if(r.lookup)for(const c of Object.values(r.lookup)){const g=o.gpu(n),m=n.attributes[c],f=g.buffer(c),d=m.data.length/m.size,v=Math.min(d,1024),y=Math.floor(d/v);let S=g.lookups.get(c);S||g.lookups.set(c,S=e.texture({width:v,height:y,format:["","r32f","rg32f","rgb32f","rgba32f"][m.size],filter:"nearest"})),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,f),t.bindTexture(t.TEXTURE_2D,S.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,v,y,[0,t.RED,t.RG,t.RGB,t.RGBA][m.size],t.FLOAT,0),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,null),r.uniforms["t_"+c].value=S}const s=o.use(r),i=o.gpu(a),l=Object.values(r.feedback).map(c=>i.buffer(c));o.bind(n,s),t.bindBuffer(t.ARRAY_BUFFER,null);const u=e.stats.restored;(!o.tf||o.tfMade!==u)&&(o.tf=t.createTransformFeedback(),o.tfMade=u),t.bindTransformFeedback(t.TRANSFORM_FEEDBACK,o.tf);for(let c=0;c<l.length;c++)t.bindBufferBase(t.TRANSFORM_FEEDBACK_BUFFER,c,l[c]);t.enable(t.RASTERIZER_DISCARD),t.beginTransformFeedback(t.POINTS),t.drawArrays(t.POINTS,0,n.count),t.endTransformFeedback(),t.disable(t.RASTERIZER_DISCARD);for(let c=0;c<l.length;c++)t.bindBufferBase(t.TRANSFORM_FEEDBACK_BUFFER,c,null);t.bindTransformFeedback(t.TRANSFORM_FEEDBACK,null),t.bindVertexArray(null),e.stats.calls++}function On(e,n,a){const r=e/2,t=n/2,o=a/2,s=[],i=(l,u,c,g)=>s.push(...l,...u,...c,...l,...c,...g);return i([-r,-t,o],[r,-t,o],[r,t,o],[-r,t,o]),i([r,-t,-o],[-r,-t,-o],[-r,t,-o],[r,t,-o]),i([r,-t,o],[r,-t,-o],[r,t,-o],[r,t,o]),i([-r,-t,-o],[-r,-t,o],[-r,t,o],[-r,t,-o]),i([-r,t,o],[r,t,o],[r,t,-o],[-r,t,-o]),i([-r,-t,-o],[r,-t,-o],[r,-t,o],[-r,-t,o]),s}function Bt(e,n,a=10,{top:r=e,open:t=!1}={}){const o=n/2,s=[];for(let i=0;i<a;i++){const l=i/a*Math.PI*2,u=(i+1)/a*Math.PI*2,c=Math.sin(l),g=Math.cos(l),m=Math.sin(u),f=Math.cos(u),d=c*e,v=g*e,y=m*e,S=f*e,E=c*r,P=g*r,$=m*r,Y=f*r;e>0&&s.push(d,-o,v,y,-o,S,$,o,Y),r>0&&s.push(d,-o,v,$,o,Y,E,o,P),!t&&(r>0&&s.push(0,o,0,E,o,P,$,o,Y),e>0&&s.push(0,-o,0,y,-o,S,d,-o,v))}return s}var In=(e,n,a=10)=>Bt(e,n,a,{top:0});function $t(e=1,n=2){const a=(1+Math.sqrt(5))/2,r=[],t=n+1,o=[[-1,a,0],[1,a,0],[-1,-a,0],[1,-a,0],[0,-1,a],[0,1,a],[0,-1,-a],[0,1,-a],[a,0,-1],[a,0,1],[-a,0,-1],[-a,0,1]],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],i=(u,c,g)=>[u[0]+(c[0]-u[0])*g,u[1]+(c[1]-u[1])*g,u[2]+(c[2]-u[2])*g],l=u=>{const c=e/Math.hypot(u[0],u[1],u[2]);r.push(u[0]*c,u[1]*c,u[2]*c)};for(let u=0;u<s.length;u+=3){const c=o[s[u]],g=o[s[u+1]],m=o[s[u+2]],f=[];for(let d=0;d<=t;d++){const v=i(c,m,d/t),y=i(g,m,d/t),S=t-d,E=[];for(let P=0;P<=S;P++)E.push(S===0?v:i(v,y,P/S));f.push(E)}for(let d=0;d<t;d++)for(let v=0;v<2*(t-d)-1;v++){const y=v>>1;v%2===0?(l(f[d][y+1]),l(f[d+1][y]),l(f[d][y])):(l(f[d][y+1]),l(f[d+1][y+1]),l(f[d+1][y]))}}return r}function Bn(e=1){const n=e,a=[];for(const r of[1,-1])for(let t=0;t<4;t++){const o=[[n,0,0],[0,0,-n],[-n,0,0],[0,0,n]][t],s=[[n,0,0],[0,0,-n],[-n,0,0],[0,0,n]][(t+1)%4];r>0?a.push(0,n,0,...o,...s):a.push(0,-n,0,...s,...o)}return a}function $n(e,n,a=24,r=8){const t=[],o=(s,i)=>{const l=s/a*Math.PI*2,u=i/r*Math.PI*2,c=e+Math.cos(u)*n;return[Math.sin(l)*c,Math.sin(u)*n,Math.cos(l)*c]};for(let s=0;s<a;s++)for(let i=0;i<r;i++){const l=o(s,i),u=o(s+1,i),c=o(s+1,i+1),g=o(s,i+1);t.push(...l,...u,...c,...l,...c,...g)}return t}function Gn(e,n){const a=e/2,r=n/2;return[-a,-r,0,a,-r,0,a,r,0,-a,-r,0,a,r,0,-a,r,0]}function Vn(e,n=e){const a=e/2,r=n/2;return[-a,0,r,a,0,r,a,0,-r,-a,0,r,a,0,-r,-a,0,-r]}function jn(e,n=0){const a=e.length/3,r=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let i=0;i<e.length;i+=9){const l=e[i+3]-e[i],u=e[i+4]-e[i+1],c=e[i+5]-e[i+2],g=e[i+6]-e[i],m=e[i+7]-e[i+1],f=e[i+8]-e[i+2];t[i/3]=u*f-c*m,t[i/3+1]=c*g-l*f,t[i/3+2]=l*m-u*g}if(n<=0){for(let i=0;i<a;i++){const l=Math.floor(i/3)*3,u=Math.hypot(t[l],t[l+1],t[l+2])||1;r[i*3]=t[l]/u,r[i*3+1]=t[l+1]/u,r[i*3+2]=t[l+2]/u}return r}const o=Math.cos(n*Math.PI/180),s=new Map;for(let i=0;i<a;i++){const l=Math.round(e[i*3]*1e4)+","+Math.round(e[i*3+1]*1e4)+","+Math.round(e[i*3+2]*1e4),u=s.get(l);u?u.push(i):s.set(l,[i])}for(const i of s.values())for(const l of i){const u=Math.floor(l/3)*3,c=Math.hypot(t[u],t[u+1],t[u+2])||1;let g=0,m=0,f=0;for(const v of i){const y=Math.floor(v/3)*3,S=Math.hypot(t[y],t[y+1],t[y+2]);S>0&&(t[u]*t[y]+t[u+1]*t[y+1]+t[u+2]*t[y+2])/(c*S)>=o&&(g+=t[y],m+=t[y+1],f+=t[y+2])}const d=Math.hypot(g,m,f)||1;r[l*3]=g/d,r[l*3+1]=m/d,r[l*3+2]=f/d}return r}var Wn=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Gt=null,Hn=()=>Gt||(Gt=new ze({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}})),Ee={aces:`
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
`};function ke(e,n={},{defines:a={},blend:r=null}={}){const t=Ae({vertex:Wn,fragment:e,uniforms:n,defines:a,blend:r,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(o,s=null){o.setTarget(s),o.draw(Hn(),t)}}}var Xn=`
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
`,qn=`
in vec2 vUv; out vec4 o;
uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uSpread;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0;
  s += (texture(tLow, vUv + vec2(t.x, 0.0)).rgb + texture(tLow, vUv - vec2(t.x, 0.0)).rgb + texture(tLow, vUv + vec2(0.0, t.y)).rgb + texture(tLow, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tLow, vUv + t).rgb + texture(tLow, vUv - t).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb + texture(tLow, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(s / 16.0 * uSpread + texture(tHigh, vUv).rgb, 1.0);
}
`;function Yn(e,{levels:n=5,threshold:a=1,knee:r=.5,spread:t=1}={}){const o=ke(Xn,{tSrc:{value:null},uTexel:{value:[0,0]},uThreshold:{value:a},uKnee:{value:r},uFirst:{value:0}}),s=ke(qn,{tLow:{value:null},tHigh:{value:null},uTexel:{value:[0,0]},uSpread:{value:t}});let i=[],l=[],u=1,c=1;const g=()=>{for(const m of[...i,...l])m.dispose();i=[],l=[]};return{uniforms:{threshold:o.uniforms.uThreshold,knee:o.uniforms.uKnee,spread:s.uniforms.uSpread},setSize(m,f){g(),u=m,c=f;for(let d=0;d<n;d++){const v=Math.max(2,m>>d+1),y=Math.max(2,f>>d+1);i.push(e.target(v,y)),d<n-1&&l.push(e.target(v,y))}},render(m){if(!i.length)return m;for(let d=0;d<i.length;d++){const v=d===0?u:i[d-1].width,y=d===0?c:i[d-1].height;o.uniforms.tSrc.value=d===0?m:i[d-1].texture,o.uniforms.uTexel.value=[1/v,1/y],o.uniforms.uFirst.value=d===0?1:0,o.render(e,i[d])}let f=i[i.length-1];for(let d=i.length-2;d>=0;d--)s.uniforms.tLow.value=f.texture,s.uniforms.tHigh.value=i[d].texture,s.uniforms.uTexel.value=[1/f.width,1/f.height],s.render(e,l[d]),f=l[d];return f.texture},dispose(){g()}}}var Vt=(e,n)=>`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor;${n?" uniform sampler2D tBloom; uniform float uBloom;":""}
uniform float uExposure; uniform float uVignette; uniform float uGrain; uniform float uTime;
${e==="aces"?Ee.aces:e==="none"?"":Ee.acesHill}${Ee.srgb}${Ee.hash}
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  ${n?"c += texture(tBloom, vUv).rgb * uBloom;":""}
  vec2 d = vUv - 0.5;
  c *= uExposure * (1.0 - uVignette * dot(d, d) * 2.0);
  c = toSRGB(${e==="aces"?"aces(c)":e==="none"?"clamp(c, 0.0, 1.0)":"acesHill(c)"});
  c += (hash12(gl_FragCoord.xy + uTime * 61.0) - 0.5) * uGrain;
  o = vec4(c, 1.0);
}`;function Kn({exposure:e=1,bloom:n=.5,threshold:a=1,knee:r=.5,levels:t=5,spread:o=1,samples:s=4,vignette:i=0,grain:l=0,tone:u="hill",passes:c=[]}={}){return g=>{const{renderer:m,scene:f,camera:d,background:v=()=>[0,0,0],reversed:y=!1}=g,S=n?Yn(m,{levels:t,threshold:a,knee:r,spread:o}):null,E={tColor:{value:null},uExposure:{value:e},uVignette:{value:i},uGrain:{value:l},uTime:{value:0}};S&&(E.tBloom={value:null},E.uBloom={value:Number(n)||0});const P=ke(Vt(u,!!S),E),$=S&&{kind:"bloom",off:!1};let Y=null;const L=c.map(q=>q(g)),A=L.filter(q=>q.stage!=="screen"),F=L.filter(q=>q.stage==="screen"),Z=L.some(q=>q.depth);let w=null,O=[],X=[],K=1,V=1,fe=1;const H=q=>q<=.04045?q/12.92:Math.pow((q+.055)/1.055,2.4),he=()=>{w?.dispose();for(const q of[...O,...X])q.dispose()},pe=()=>{he();const q=Math.max(2,Math.round(K*fe)),ne=Math.max(2,Math.round(V*fe));w=m.target(q,ne,{depth:Z?"texture":!0,samples:s,reversed:y}),O=A.slice(0,2).map(()=>m.target(q,ne)),X=F.slice(0,2).map(()=>m.target(q,ne,{format:"rgba8"})),S?.setSize(q,ne);for(const x of L)x.setSize?.(q,ne)},te={uniforms:{exposure:E.uExposure,bloom:E.uBloom||{value:0},vignette:E.uVignette,grain:E.uGrain},passes:L,glow:$,held:!1,render(q=0){w||pe();const ne=v(),x={camera:d,dt:q,width:w.width,height:w.height,pixelRatio:fe,depth:w.depthTexture,reversed:w.reversed,held:te.held};m.setTarget(w),m.clear(H(ne[0]),H(ne[1]),H(ne[2]),1),m.render(f,d);let k=w.texture,R=0,z=0,j=0;for(const W of A)W.off||(W.render(k,O[R%2],x),k=O[R++%2].texture);E.tColor.value=k;const J=S&&!$.off;J&&(E.tBloom.value=S.render(k)),E.uTime.value=(E.uTime.value+q)%64;for(const W of F)W.off||z++;(J||!S?P:Y||(Y=ke(Vt(u,!1),E))).render(m,z?X[0]:null);for(const W of F)W.off||W.render(X[j%2].texture,++j===z?null:X[j%2],x)},setSize(q,ne){K=q,V=ne,pe()},setPixelRatio(q){fe=q},dispose(){he(),S?.dispose();for(const q of L)q.dispose?.()}};return te}}var ue=8,Je=6;function ut(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let a=e.replace("#","");a.length===3&&(a=a[0]+a[0]+a[1]+a[1]+a[2]+a[2]),n=parseInt(a,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function ve(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:ut(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function Zn(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):ut(e)}var Qe=`
uniform vec3 uSkyLight;          // light from above and from below: colour × strength
uniform vec3 uGroundLight;
uniform vec3 uSunDir;            // towards the sun
uniform vec3 uSunLight;
uniform mat4 uSunVP[4];          // the world as the sun sees it: one for each cascade of its shadow (one, when there are none)
uniform vec4 uSunTile[4];        // the part of the map a cascade is drawn in: its corner and its width, and how much further to step off the surface there
uniform sampler2DShadow tSunShadow;
uniform vec3 uSunShadow;         // how many cascades (0: the sun casts no shadows) · one texel · how far to step off the surface
uniform vec4 uPointPos[${ue}];        // where a lamp is, and how far it reaches (0: no limit)
uniform vec4 uPointLight[${ue}];      // its colour × strength, and how fast it fades
uniform vec4 uPointDir[${ue}];
uniform vec4 uPointCone[${ue}];
uniform mat4 uLampVP[${Je}];
uniform vec4 uLampTile[${Je}];
uniform sampler2DShadow tLampShadow;
uniform float uLampMap;
uniform vec3 uFogColor;
uniform vec3 uFog;               // near, far (0: none), density
uniform float uScreen;           // 1: this picture goes straight to the screen
${Ee.acesHill}
${Ee.srgb}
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
  for (int i = 0; i < ${ue}; i++) {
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
`;function jt(){const e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:new Float32Array(64)},uSunTile:{value:new Float32Array([0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1])},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(ue*4)},uPointLight:{value:new Float32Array(ue*4)},uPointDir:{value:new Float32Array(ue*4).fill(-2)},uPointCone:{value:new Float32Array(ue*4)},uLampVP:{value:new Float32Array(Je*16)},uLampTile:{value:new Float32Array(Je*4)},tLampShadow:{value:null},uLampMap:{value:1},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}};let n=null,a=[0,0,0],r=[0,0,0],t=[0,0,0],o=null,s=null,i=[5,10,5],l=[0,0,0];const u=()=>{for(let f=0;f<3;f++)e.uSkyLight.value[f]=r[f]+a[f],e.uGroundLight.value[f]=t[f]+a[f]},c=Array.from({length:ue},()=>({on:!1,cone:!1,position:[0,0,0],dir:[0,-1,0],angle:0,reach:0})),g=f=>((!s||s.of!==f)&&(s?.tex.dispose(),s={of:f,tex:f.texture({width:1,height:1,format:"depth",compare:!0})}),s.tex),m={uniforms:e,_lit:[],_env:null,_owned:new Set,_lamps:c,_lampless(f){const d=e.uPointCone.value;for(let v=0;v<ue;v++)d[v*4+1]=d[v*4+2]=0;return e.tLampShadow.value=g(f),m},sky(f="#ffffff",d="#000000",v=1){return r=ve(f).map(y=>y*v),t=ve(d).map(y=>y*v),u(),m},ambient(f="#ffffff",d=0){return a=ve(f).map(v=>v*d),u(),m},sun(f=[5,10,5],d="#ffffff",v=1,y=[0,0,0]){const S=[f[0]-y[0],f[1]-y[1],f[2]-y[2]],E=Math.hypot(S[0],S[1],S[2])||1,P=ve(d);return e.uSunDir.value=[S[0]/E,S[1]/E,S[2]/E],e.uSunLight.value=[P[0]*v,P[1]*v,P[2]*v],i=[f[0],f[1],f[2]],l=[y[0],y[1],y[2]],m},point(f,d,v="#ffffff",y=1,S=0,E=2){if(f<0||f>=ue)return m;const P=ve(v);e.uPointPos.value.set([d[0],d[1],d[2],S],f*4),e.uPointLight.value.set([P[0]*y,P[1]*y,P[2]*y,E],f*4),e.uPointDir.value[f*4+3]=-2;const $=c[f];return $.on=y>0,$.cone=!1,$.reach=S,$.position[0]=d[0],$.position[1]=d[1],$.position[2]=d[2],m},spot(f,d,v=[0,0,0],y="#ffffff",S=1,{angle:E=30,penumbra:P=.2,reach:$=0,decay:Y=2}={}){if(f<0||f>=ue)return m;m.point(f,d,y,S,$,Y);const L=[v[0]-d[0],v[1]-d[1],v[2]-d[2]],A=Math.hypot(L[0],L[1],L[2])||1,F=Math.min(89,Math.max(1,E))*Math.PI/180,Z=Math.cos(F),w=Math.max(Z+1e-4,Math.cos(F*(1-Math.min(1,Math.max(0,P)))));e.uPointDir.value.set([L[0]/A,L[1]/A,L[2]/A,Z],f*4),e.uPointCone.value[f*4]=w;const O=c[f];return O.cone=!0,O.angle=F*180/Math.PI,O.dir[0]=L[0]/A,O.dir[1]=L[1]/A,O.dir[2]=L[2]/A,m},fog(f,{near:d=0,far:v=0,density:y=0}={}){return n=f??null,e.uFog.value=f==null?[0,0,0]:[d,v,y],m.toScreen(e.uScreen.value>.5)},castShadows(f,d,{size:v=1024,extent:y=10,near:S=.5,far:E=200,layers:P=2,bias:$=.04}={}){(!o||o.size!==v||o.of!==f)&&(o?.target.dispose(),o={size:v,of:f,target:f.target(v,v,{depth:"shadow"}),camera:new Dt,depth:ta()});const Y=e.uSunDir.value,L=o.camera,A=Math.hypot(i[0]-l[0],i[1]-l[1],i[2]-l[2])||20;return L.ortho(-y,y,-y,y,S,E),L.place([l[0]+Y[0]*A,l[1]+Y[1]*A,l[2]+Y[2]*A],l,Math.abs(Y[1])>.99?[0,0,1]:[0,1,0]),f.setTarget(o.target),f.clear(0,0,0,0),f.render(d,L,{override:o.depth,layers:P}),e.uSunVP.value.set(L.viewProjection,0),e.uSunTile.value.set([0,0,1,1],0),e.tSunShadow.value=o.target.depthTexture,e.uSunShadow.value=[1,1/v,$],e.tLampShadow.value||m._lampless(f),m},noShadows(f){const d=s&&s.tex;return e.tSunShadow.value=g(f),e.uSunShadow.value=[0,0,0],(!e.tLampShadow.value||e.tLampShadow.value===d)&&m._lampless(f),m},dispose(){o?.target.dispose(),s?.tex.dispose(),o=s=null;for(const f of[...m._owned])f.dispose();m._owned.clear()},toScreen(f){return e.uScreen.value=f?1:0,n!=null&&(e.uFogColor.value=f?Zn(n):ve(n)),m}};return m}var Jn=`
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
${Jn}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,Qn=`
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
`,ea=`
in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 uColor; uniform float uOpacity;
${Qe}
void main() { o = vec4(finish(uColor * vColor, vDepth), uOpacity); }
`,ta=()=>Ae({vertex:ft,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});function na(e,n){return e._lit?.push(new WeakRef(n)),e._env?.(n),n}function Wt(e,n){return e.set=a=>(n(a),e),e}function Ht(e,n={}){const a={color:"#ffffff",emissive:"#000000",emissiveIntensity:1,roughness:1,metalness:0,flatShading:!1,receiveShadow:!1,opacity:1,side:"front",...n},r={...e.uniforms,uColor:{value:[1,1,1]},uEmissive:{value:[0,0,0]},uSurface:{value:[1,0,0,0]},uOpacity:{value:1}},t=Ae({vertex:ft,fragment:Qn,uniforms:r,cull:a.side==="double"?"none":a.side==="back"?"front":"back",blend:a.opacity<1?"alpha":null,depthWrite:a.opacity>=1});t.still=!0;const o=s=>{Object.assign(a,s),r.uColor.value=ve(a.color);const i=ve(a.emissive),l=Number(a.emissiveIntensity??1);r.uEmissive.value=[i[0]*l,i[1]*l,i[2]*l],r.uSurface.value=[Number(a.roughness),Number(a.metalness),a.flatShading?1:0,a.receiveShadow?1:0],r.uOpacity.value=Number(a.opacity),t.blend=a.opacity<1?"alpha":null,t.depthWrite=a.opacity>=1};return o({}),na(e,t),Wt(t,o)}function aa(e,n={}){const a={color:"#ffffff",opacity:1,side:"front",blend:null,...n},r={...e.uniforms,uColor:{value:[1,1,1]},uOpacity:{value:1}},t=Ae({vertex:ft,fragment:ea,uniforms:r,cull:a.side==="double"?"none":a.side==="back"?"front":"back"});t.still=!0;const o=s=>{Object.assign(a,s),r.uColor.value=ve(a.color),r.uOpacity.value=Number(a.opacity),t.blend=a.blend||(a.opacity<1?"alpha":null),t.depthWrite=!t.blend};return o({}),Wt(t,o)}var ra=`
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
`;function oa(e,n={}){const a={map:null,normalMap:null,normalScale:1,surfaceMap:null,emissiveMap:null,occlusionMap:null,occlusionStrength:1,alphaTest:0,transparent:!1,...n},r=Ht(e,n),t=r.uniforms,o=r.set;Object.assign(t,{uMaps:{value:[1,0]},tMap:{value:null},tNormalMap:{value:null},tSurfaceMap:{value:null},tEmissiveMap:{value:null},tOcclusionMap:{value:null},uOcclusion:{value:1}}),r.fragment=ra,r._env=!1;let s=null;return r.set=(i={})=>{o(i),Object.assign(a,i),t.uMaps.value=[Number(a.normalScale),Number(a.alphaTest)],t.tMap.value=a.map,t.tNormalMap.value=a.normalMap,t.tSurfaceMap.value=a.surfaceMap,t.tEmissiveMap.value=a.emissiveMap,t.tOcclusionMap.value=a.occlusionMap,t.uOcclusion.value=Number(a.occlusionStrength),a.transparent&&(r.blend="alpha",r.depthWrite=!1);const l={};a.map&&(l.MAP=1),a.normalMap&&(l.NORMAL_MAP=1),a.surfaceMap&&(l.SURFACE_MAP=1),a.emissiveMap&&(l.EMISSIVE_MAP=1),a.occlusionMap&&(l.OCCLUSION_MAP=1),a.alphaTest>0&&(l.ALPHA_TEST=1);const u=Object.keys(l).join();return u!==s&&(s=u,r.defines=r._env?{...l,ENV:1}:l,r._key=null),r},r.set({}),e._env?.(r),r}var ia=`
uniform vec4 uCoat;              // how much coat, how rough it is · how rough the sheen is
uniform vec3 uSheen;
vec3 coatGlint(vec3 N, vec3 P, vec3 V, float rough, float sunlit) {
  float a = max(rough, 0.0525); a *= a; float a2 = a * a;
  vec3 c = glint(uSunDir, uSunLight * sunlit, N, V, vec3(0.0), vec3(0.04), a2);
  for (int i = 0; i < ${ue}; i++) {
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
  for (int i = 0; i < ${ue}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += sheenOf(normalize(uPointPos[i].xyz - P), light, N, V, r);
  }
  // from all round: the edge of the shape catches the sky
  return c + mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y) * (pow(1.0 - max(dot(N, V), 0.0), 3.0) / PI);
}
`,sa=`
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
`,la=`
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
    for (int i = 0; i < ${ue}; i++) {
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
`,ca=la+`
  if (uSheen.r + uSheen.g + uSheen.b > 0.0) c += uSheen * sheenGlint(N, vW, V, uCoat.z, sunlit);
  if (uCoat.x > 0.0) {
    float Fc = 0.04 + 0.96 * pow(1.0 - max(dot(Ng, V), 0.0), 5.0);
    c = c * (1.0 - uCoat.x * Fc) + coatGlint(Ng, vW, V, uCoat.y, sunlit) * uCoat.x;
    glow *= 1.0 - uCoat.x * Fc;
  }
`;function ua(e,n={}){const a={clearcoat:0,clearcoatRoughness:.05,sheen:"#000000",sheenRoughness:.5,iridescence:0,iridescenceIOR:1.3,iridescenceThickness:400,anisotropy:0,anisotropyRotation:0,...n},r=oa(e,n),t=r.uniforms,o=r.set;return t.uCoat={value:[0,.05,.5,0]},t.uSheen={value:[0,0,0]},t.uFilm={value:[0,1.3,400,0]},t.uBrush={value:[0,1,0,0]},r.fragment=r.fragment.replace("/*more-decl*/",ia+sa).replace("/*more-normal*/","vec3 Ng = N;").replace("/*more-use*/",ca),r._key=null,r.set=(s={})=>{o(s),Object.assign(a,s),t.uCoat.value=[Number(a.clearcoat),Number(a.clearcoatRoughness),Number(a.sheenRoughness),0],t.uSheen.value=ve(a.sheen);const i=Number(a.iridescenceThickness)>0?Math.min(1,Math.max(0,Number(a.iridescence)||0)):0,l=Math.min(1,Math.max(0,Number(a.anisotropy)||0)),u=Number(a.anisotropyRotation)||0;t.uFilm.value=[i,Math.max(1,Number(a.iridescenceIOR)||1),Math.max(0,Number(a.iridescenceThickness)||0),0],t.uBrush.value=[l,Math.cos(u),Math.sin(u),0];const c={...r.defines||{}},g=!!c.IRIDESCENCE+2*!!c.ANISOTROPY;return delete c.IRIDESCENCE,delete c.ANISOTROPY,delete c.GLINTS,i>0&&(c.IRIDESCENCE=c.GLINTS=1),l>0&&(c.ANISOTROPY=c.GLINTS=1),g!==(i>0)+2*(l>0)&&(r.defines=c,r._key=null),r},r.set({})}var fa=`
in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform mat4 viewMatrix;
uniform vec3 uColor; uniform float uOpacity;
`,Pr=`${fa}
void main() {
  vec3 n = normalize(mat3(viewMatrix) * normalize(vN));
  if (!gl_FrontFacing) n = -n;
  o = vec4(n * 0.5 + 0.5, uOpacity);
}
`,Ge=e=>typeof e=="function"?e():e&&typeof e=="object"&&typeof e.get=="function"?e.get():e,Ve=`
uniform sampler2D tDepth; uniform mat4 uProj; uniform vec2 uDepthMap;
float depthAt(vec2 uv) { vec2 m = uDepthMap.x == 0.0 ? vec2(2.0, -1.0) : uDepthMap; return texture(tDepth, uv).x * m.x + m.y; }
bool skyAt(vec2 uv) { float d = texture(tDepth, uv).x; return uDepthMap.x == 1.0 ? d <= 0.0 : d >= 1.0; }
float viewZ(vec2 uv) { float n = depthAt(uv); return (uProj[3][2] - n * uProj[3][3]) / (n * uProj[2][3] - uProj[2][2]); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) * (uProj[2][3] * z + uProj[3][3]) - uProj[2].xy * z - uProj[3].xy) / vec2(uProj[0][0], uProj[1][1]), z); }
`,Xt=()=>({tDepth:{value:null},uProj:{value:null},uDepthMap:{value:[2,-1]}});function qt(e,n){e.tDepth.value=n.depth,e.uProj.value=n.reversed&&n.camera.reversedProjection||n.camera.projection,e.uDepthMap&&(e.uDepthMap.value=n.reversed?[1,0]:[2,-1])}function da(e,{uniforms:n={},stage:a="light",depth:r=!1,defines:t={},update:o=null,name:s="",kind:i="pass"}={}){const l=({renderer:u})=>{const c={...n,tColor:{value:null},uPixel:{value:[1,1]}};r&&Object.assign(c,Xt());const g=ke(e,c,{defines:t});return{stage:a,depth:r,kind:i,name:s,setSize(m,f){c.uPixel.value=[1/m,1/f]},render(m,f,d){c.tColor.value=m,r&&qt(c,d),o?.(d),g.render(u,f)}}};return l.uniforms=n,l}var ha=`
in vec2 vUv; out vec4 o;
uniform vec2 uPixel; uniform vec3 uAO;
${Ve}${Ee.ign}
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
}`,Yt=`
in vec2 vUv; out vec4 o;
uniform sampler2D tAO; uniform vec2 uStep; uniform vec3 uAO;
#ifdef LAST
uniform sampler2D tColor;
#endif
${Ve}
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
}`;function pa({radius:e=.5,strength:n=1,bias:a=.03,samples:r=12,scale:t=1,only:o=!1}={}){return({renderer:s})=>{const i={value:[.5,.03,1]},l=Xt(),u=ke(ha,{...l,uPixel:{value:[1,1]},uAO:i},{defines:{TAPS:Math.max(1,r|0)}}),c=ke(Yt,{...l,tAO:{value:null},uStep:{value:[0,0]},uAO:i}),g=ke(Yt,{...l,tAO:{value:null},tColor:{value:null},uStep:{value:[0,0]},uAO:i},{defines:{LAST:o?2:1}});let m=null,f=null;return{stage:"light",depth:!0,kind:"ambientOcclusion",setSize(d,v){m?.dispose(),f?.dispose();const y=Math.max(2,Math.round(d*t)),S=Math.max(2,Math.round(v*t));m=s.target(y,S,{format:"rgba8"}),f=s.target(y,S,{format:"rgba8"}),u.uniforms.uPixel.value=[1/d,1/v],c.uniforms.uStep.value=[1/y,0],g.uniforms.uStep.value=[0,1/S]},render(d,v,y){i.value=[Ge(e),Ge(a),Ge(n)],qt(l,y),u.render(s,m),c.uniforms.tAO.value=m.texture,c.render(s,f),g.uniforms.tAO.value=f.texture,g.uniforms.tColor.value=d,g.render(s,v)},dispose(){m?.dispose(),f?.dispose()}}}}var ma=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec3 uLens;
${Ve}${Ee.ign}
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
}`;function va({focus:e=5,aperture:n=.015,most:a=.02,samples:r=24}={}){const t={value:[5,.015,.02]};return da(ma,{kind:"depthOfField",depth:!0,uniforms:{uLens:t},defines:{TAPS:Math.max(1,r|0)},update(){t.value=[Ge(e),Ge(n),Ge(a)]}})}var Rr=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${Ve}
void main() {
  float behind = -viewZ(gl_FragCoord.xy * uPixel);
  o = vec4(1.0, vDepth <= behind + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0, 0.0, 1.0);
}`,Cr=1<<20,Lr=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${Ve}
void main() { o = vec4(vDepth <= -viewZ(gl_FragCoord.xy * uPixel) + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0); }`,Fr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec4 uMirror; uniform vec4 uRay;
#ifdef OF
uniform sampler2D tMask;
#endif
${Ve}${Ee.ign}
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
}`,zr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform mat4 uBefore; uniform vec2 uSmear; uniform vec2 uDepthMap;
${Ee.ign}
void main() {
  vec4 was = uBefore * vec4(vUv * 2.0 - 1.0, texture(tDepth, vUv).x * uDepthMap.x + uDepthMap.y, 1.0);
  vec2 way = (vUv - (was.xy / was.w * 0.5 + 0.5)) * uSmear.x;
  float far = length(way);
  if (was.w <= 0.0 || far < 1e-5) { o = texture(tColor, vUv); return; }
  way *= min(1.0, uSmear.y / far);
  vec4 sum = vec4(0.0);
  float start = ign(gl_FragCoord.xy) - 0.5;
  for (int i = 0; i < TAPS; i++) sum += texture(tColor, vUv - way * ((float(i) + 0.5 + start) / float(TAPS) - 0.5));
  o = sum / float(TAPS);
}`,ga=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16),ba=e=>typeof globalThis.cancelAnimationFrame=="function"?globalThis.cancelAnimationFrame(e):clearTimeout(e),xa=.1,be=[],et=new Set,Ue=me(!!globalThis.__clarityCheck),Me=null,je=0,We=0,dt=1,ht=!1,Xe=null,pt=0;function mt(e){if(!be.length)return;const n=be.slice();Mn(()=>{for(const a of n)if(!a.dead)try{a.fn(e,We)}catch(r){console.error("[Clarity frame]",r)}})}function vt(e,n){for(const a of[...et])try{a.render(e,n)}catch(r){console.error("[Clarity renderer]",r)}}function Kt(){if(ht||be.length&&!Ue.peek())return!0;for(const e of et)if(e.needsFrame&&e.needsFrame())return!0;return!1}function He(){if(Me!=null)return;if(!Xe){Me=ga(Zt);return}const e=pt;Me=-1,Xe(n=>{e===pt&&Zt(n)})}function Zt(e){Me=null;const n=je?Math.max(0,(e-je)/1e3):0;je=e,ht=!1;const a=Ue.peek(),r=a?0:Math.min(n,xa)*dt;a||(We+=r,mt(r)),vt(r,!a&&be.length>0),Kt()?He():je=0}function Jt(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");const a={fn:e,priority:Number(n.priority)||0,dead:!1};let r=be.findIndex(o=>o.priority>a.priority);r<0&&(r=be.length),be.splice(r,0,a);const t=()=>{if(a.dead)return;a.dead=!0;const o=be.indexOf(a);o>=0&&be.splice(o,1)};return ot()&&Fe(t),He(),t}var Oe={get paused(){return Ue.get()},pause(){Ue.set(!0)},resume(){Ue.peek()&&(Ue.set(!1),je=0,He())},toggle(){Ue.peek()?Oe.resume():Oe.pause()},get timeScale(){return dt},set timeScale(e){const n=Number(e);dt=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return We},set elapsed(e){const n=Number(e);Number.isFinite(n)&&n>=0&&(We=n)},get running(){return Me!=null},get callbacks(){return be.length},step(e=1/60){const n=Math.max(0,Number(e)||0);We+=n,mt(n),vt(n,be.length>0)},advance(e,n=1/60){const a=Math.max(1e-4,Number(n)||.016666666666666666);let r=Math.max(0,Number(e)||0),t=0;for(;r>1e-9&&t<1e6;){const o=Math.min(a,r);We+=o,mt(o),r-=o,t++}return vt(0,be.length>0),t},request(){ht=!0,He()},drive(e){Me!=null&&!Xe&&ba(Me),pt++,Me=null,je=0,Xe=typeof e=="function"?e:null,Kt()&&He()},get driven(){return Xe!=null}};function ya(e){return et.add(e),He(),()=>{et.delete(e)}}var gt="clarity-gl",qe=2,Qt=e=>it(e)||typeof e=="function",ie=e=>it(e)?e.get():typeof e=="function"?e():e;function ae(e,n,a,r){n!==void 0&&(Qt(n)?$e(()=>{const t=ie(n);st(()=>a(t)),e.__glctx?.invalidate(e,r)}):a(n))}function de(e){return it(e)&&(e=e.peek()),typeof e=="function"?e:null}var wa=(...e)=>e.some(Qt)?()=>e.map(ie):e,Ne=(e,n=0)=>{const a=Number(e);return Number.isFinite(a)?a:n};function _a(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=Ne(n[0]),e[1]=Ne(n[1]),e[2]=Ne(n[2]);return}"x"in n&&(e[0]=Ne(n.x)),"y"in n&&(e[1]=Ne(n.y)),"z"in n&&(e[2]=Ne(n.z))}}function Ea(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function Sa(e){const n=e.__glnode;if(!n||e.__glkind==="scene")return;const a=Ea(e);if(!a){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==a.__glnode&&a.__glnode.add(n),e.__glparent=a.__glnode,e.__glctx=a.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate(e,"added")}function Ta(e){const n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(e,"removed"),e.__glparent=null,e.__glctx=null)}var en=!1;function bt(e,n){!en&&typeof customElements<"u"&&(customElements.get(gt)||customElements.define(gt,class extends HTMLElement{connectedCallback(){Sa(this)}disconnectedCallback(){Ta(this)}}),en=!0);const a=document.createElement(gt);return a.setAttribute("data-kind",e),a.style.display="none",a.__glnode=n,a.__glkind=e,n.kind??(n.kind=e),n._el=a,a}function xt(e,n){const a=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],r=Tn(a);r&&e.appendChild(r)}var Aa=/^(position|rotation|scale)-([xyz])$/,ka=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|focus|blur|key(?:down|up))$/i;function tt(e,n,a){const r=bt(e,n);ae(r,a.name,o=>{n.name=o==null?"":String(o),o==null?r.removeAttribute("data-name"):r.setAttribute("data-name",n.name)});for(const o of["position","rotation","scale"])a[o]!==void 0&&ae(r,a[o],s=>_a(n[o],s),o);for(const o of Object.keys(a)){const s=Aa.exec(o),i=!s&&ka.exec(o),l=i&&de(a[o]);if(s)ae(r,a[o],u=>{n[s[1]]["xyz".indexOf(s[2])]=Ne(u)},o);else if(l){const u=i[1].toLowerCase().replace("double","dbl");(n.on??(n.on={}))[u]=l,/^(focus|blur|key)/.test(u)||(r.__glon=!0)}}for(const o of["label","role","focusable","aria"])a[o]!==void 0&&ae(r,a[o],s=>{(n.a11y??(n.a11y={}))[o]=s});ae(r,a.pickable,o=>{n.pickable=o!==!1}),ae(r,a.visible,o=>{n.visible=o!==!1},"visible"),ae(r,a.castShadow,o=>{n.layers=o?n.layers|qe:n.layers&~qe}),ae(r,a.renderOrder,o=>{n.order=Ne(o)}),a.bake!==void 0&&ae(r,a.bake,o=>{n.bake=o!==!1});const t=a.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),r}var tn={box:(e=1,n=1,a=1)=>[On(e,n,a),0],sphere:(e=1,n=3)=>[$t(e,n),60],icosahedron:(e=1,n=0)=>[$t(e,n),0],octahedron:(e=1)=>[Bn(e),0],plane:(e=1,n=1)=>[Gn(e,n),0],ground:(e=1,n=1)=>[Vn(e,n),0],cylinder:(e=1,n=1,a=24,r=e)=>[Bt(e,n,a,{top:r}),40],cone:(e=1,n=1,a=24)=>[In(e,n,a),40],torus:(e=1,n=.4,a=32,r=12)=>[$n(e,n,a,r),80]};function Ma(e,n,a){if(e instanceof ze)return[e,!1];let r,t=a??0;if(Array.isArray(e)||ArrayBuffer.isView(e))r=e;else{const o=tn[e??"box"];if(!o)throw new Error(`[clarity-gl] unknown geometry "${e}": use one of ${Object.keys(tn).join(", ")}, a triangle list or a Geometry`);const s=o(...Array.isArray(n)?n:n==null?[]:[n]);r=s[0],a==null&&(t=s[1])}return[new ze({attributes:{position:{data:new Float32Array(r)},normal:{data:jn(r,t)}}}),!0]}var nn=["color","emissive","emissiveIntensity","roughness","metalness","flatShading","receiveShadow","opacity"];function Ye(e={}){return Le(()=>{const n=new De,a=tt("mesh",n,e);let r=null,t=null;ae(a,wa(e.geometry,e.args,e.crease),([i,l,u])=>{const[c,g]=Ma(i,l,u);r&&r!==c&&r.dispose(),r=g?c:null,n.geometry=c},"geometry");const o={side:ie(e.side)??"front"};for(const i of nn)e[i]!==void 0&&(o[i]=st(()=>ie(e[i])));const s=de(e.material)||(ie(e.material)??"standard");a.__glonAttach=i=>{n.material||(typeof s=="object"?n.material=s:(t=(typeof s=="function"?s:s==="basic"?aa:Ht)(i.lights,o),n.material=t))},ae(a,e.params,i=>{i&&(Object.assign(o,i),t?.set(i))},"params");for(const i of nn)e[i]!==void 0&&ae(a,e[i],l=>{o[i]=l,t?.set({[i]:l})},i);if(typeof s=="object"){for(const i of Object.values(s.uniforms))ae(a,i,()=>{},"a uniform");ae(a,e.uniforms,i=>{for(const l in i){const u=s.uniforms[l];u&&"value"in u?u.value=i[l]:s.uniforms[l]={value:i[l]}}})}return Fe(()=>r?.dispose()),xt(a,e.children),a},"Mesh")}function Na(e={}){return Le(()=>{const n=tt("group",new De,e);return xt(n,e.children),n},"Group")}function an(e,n,a){const r=(t={})=>Le(()=>{const o=new De;o.light={kind:n,color:"#ffffff",intensity:1};const s=tt(e,o,t);return ae(s,t.color,i=>{i!=null&&(o.light.color=i)}),ae(s,t.intensity,i=>{i!=null&&(o.light.intensity=Number(i))}),a?.(s,o,t),s},e);return Object.defineProperty(r,"name",{value:e}),r}var Pa=an("HemisphereLight","sky",(e,n,a)=>{n.light.groundColor="#000000",ae(e,a.groundColor,r=>{r!=null&&(n.light.groundColor=r)})});function Ra(e,n,a){Object.assign(n.light,{distance:0,reach:0,decay:2,castShadow:!1,mapSize:512}),ae(e,a.distance,r=>{r!=null&&(n.light.distance=n.light.reach=Number(r))}),ae(e,a.decay,r=>{r!=null&&(n.light.decay=Number(r))}),ae(e,a.castShadow,r=>{n.light.castShadow=!!r}),ae(e,a.shadowMapSize,r=>{r!=null&&(n.light.mapSize=Number(r))})}var Ca=an("PointLight","point",Ra),rn=null,La="in vec2 position; out vec2 vUv; void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }",Fa="in vec2 vUv; out vec4 o; uniform sampler2D tMap; void main() { o = texture(tMap, vUv); }",yt=globalThis.__clarityCheck;function za(e){rn=typeof e=="function"?e:null}var Da=(e,n)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-TK66E3JT.js").then(a=>a.webgpu(e,n)):null,on=()=>import(import.meta.url).catch(()=>null),wt=new WeakMap,Ua=e=>{const n=wt.get(e);return n?n.tools||(n.tools=import("./inspect-R5EV4GMY.js").then(a=>n.live=a.inspect(n.parts))):Promise.resolve(null)};function Oa(e={}){return Le(()=>{const n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+ie(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";const a=document.createElement("canvas");a.style.display="block",a.style.width="100%",a.style.height="100%",a.style.outline="none",n.appendChild(a);const r=new Dt,t=ie(e.camera)||{};r.perspective(t.fov??50,1,t.near??.1,t.far??1e3);const o=e.root||new De,s=ie(e.lights)||jt(),i=ie(e.quality);let l=null,u=null,c=!1,g=!0,m=0,f=null,d=null,v=[0,0,0],y=!1,S=null,E=!1,P=null,$=null,Y=!1;const L=new Set;let A=[],F=[],Z=null,w=null;const O=[],X=(p="invalidate()",T)=>{let b=0;for(;b<A.length&&(A[b]!==p||A[b+1]!==T);)b+=3;b<36&&(A[b]=p,A[b+1]=T,A[b+2]=(A[b+2]||0)+1)};let K=null;const V=()=>{if(K){const p=K;K=null,H.invalidate(p[0],p[1])}},fe=(p,T)=>(p&&p.__glkind?p.__glkind+(p.__glnode&&p.__glnode.name?' "'+p.__glnode.name+'"':""):String(p))+(T?": "+T:""),H={canvas:a,el:n,camera:r,scene:o,lights:s,get name(){return ie(e.name)??""},quality:i,get renderer(){return l},get backend(){return l?l.backend:null},get effects(){return u},get renders(){return m},get stats(){return l?l.stats:null},invalidate(p,T){g=!0,X(p,T),l&&Oe.request()},render(){l&&(X("render()"),M(0))},get why(){const p=[];for(let T=0;T<F.length;T+=3)p.push(fe(F[T],F[T+1])+(F[T+2]>1?" ×"+F[T+2]:""));return p},watch(p){return(Z??(Z=new Set)).add(p),()=>Z.delete(p)},screenshot(p="image/png",T){return H.render(),l?a.toDataURL(p,T):""},inspect:()=>on().then(p=>p&&p.inspectScene?p.inspectScene(H):null),announce(p,T){P?P.announce(p,T):$=[p,T]},get a11y(){return P}};n.__glscene=H,wt.set(H,{parts:{api:H,clock:Oe,lightNodes:L,lights:s,lamps:ue},tools:null,live:null});const he={clock:Oe,pinned:ie(e.backend)===!1,without:!1};yt?.scene?.(H,he);const pe=new Set,te={lights:s,camera:r,canvas:a,invalidate:H.invalidate,beforeRender(p){return pe.add(p),()=>pe.delete(p)},later(p,T){Oe.paused?K=[p,T]:H.invalidate(p,T)},xr(p){w?p(w):e.xr&&O.push(p)},_attached(p){p.__glon&&!e.events&&!e.xr&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),p.__glnode.a11y&&p.__glkind!=="text"&&!e.a11y&&!n.__glwarned&&(n.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),q(p.__glnode,T=>{T.light&&L.add(T)})},_detached(p){q(p.__glnode,T=>L.delete(T))}},q=(p,T)=>{T(p);for(const b of p.children)q(b,T)},ne=bt("scene",o);ne.__glctx=te;const x=[0,2,6],k=[0,0,0];r.place(x,k),ae(ne,e.camera,p=>{p&&((p.fov!=null||p.near!=null||p.far!=null)&&r.perspective(p.fov??r.fov,r.aspect,p.near??r.near,p.far??r.far),p.position&&(x[0]=p.position[0],x[1]=p.position[1],x[2]=p.position[2]),p.lookAt&&(k[0]=p.lookAt[0],k[1]=p.lookAt[1],k[2]=p.lookAt[2]),(p.position||p.lookAt)&&r.place(x,k))}),ae(ne,e.background,p=>{v=p==null||p===!1?[0,0,0]:ut(p)}),ae(ne,e.fog,p=>{p?s.fog(p.color??"#000000",{near:p.near??0,far:p.far??0,density:p.density??0}):s.fog(null)}),ae(ne,e.shadows,p=>{y=!!p}),ae(ne,e.label,p=>{p==null||p===""?(a.removeAttribute("aria-label"),a.removeAttribute("role")):(a.setAttribute("role","img"),a.setAttribute("aria-label",String(p)))});let R;ae(ne,e.announce,p=>{p!==R&&(R=p,p!=null&&p!==""&&H.announce(p))}),i&&ae(ne,i.level,()=>N()),xt(ne,e.children),n.appendChild(ne);const z=[0,0,0],j=[];let J=!1,W=!1;function se(){o.updateWorld(null);let p=null,T=null,b=null,C=0,I=0;j.length=0;let D=0;for(const U of L){const G=U.light;!U.visible||G.off||(G.kind==="sky"?p=G:G.kind==="ambient"?T=G:G.kind==="sun"?b=U:(G.kind==="point"||G.kind==="spot")&&I++<ue&&(z[0]=U.world[12],z[1]=U.world[13],z[2]=U.world[14],G.kind==="spot"?s.spot(C,z,G.target,G.color,G.intensity,G):s.point(C,z,G.color,G.intensity,G.distance,G.decay),G.castShadow&&G.intensity>0&&(j.push(C),D=Math.max(D,G.mapSize)),C++))}const ee=de(e.manyLamps);for(ee?[C,D]=ee(s)._take(L,s,r,j):(s._many?.clear(),I>ue&&!W&&(W=!0,console.warn("[clarity-gl] over 8 lamps: use manyLamps")));C<ue;C++)s.point(C,z,"#000000",0);if(p?s.sky(p.color,p.groundColor,p.intensity):s.sky("#000000","#000000",0),T?s.ambient(T.color,T.intensity):s.ambient("#000000",0),b?s.sun([b.world[12],b.world[13],b.world[14]],b.light.color,b.light.intensity,b.light.target):s.sun([0,1,0],"#000000",0),b&&b.light.castShadow&&y&&(!i||i.get("shadows"))){const U=i?Math.min(b.light.mapSize,i.get("shadowMapSize")):b.light.mapSize,G=b.light.cascades>1&&de(e.cascades);b.light.cascades>1&&!G&&!Y&&(Y=!0,console.warn("[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from '@clarity-js/gl'): the sun has one shadow map without it.")),G?G(s,l,o,{cascades:b.light.cascades,camera:r,distance:b.light.distance,size:U,layers:qe}):s.castShadows(l,o,{size:U,extent:b.light.extent,layers:qe})}else s.noShadows(l);const B=j.length&&y&&(!i||i.get("shadows"))?de(e.lamps):null;j.length&&y&&!de(e.lamps)&&!J&&(J=!0,console.warn("[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>")),B?B(s,l,o,{which:j,size:i?Math.min(D,i.get("shadowMapSize")):D,layers:qe}):s._lampless(l)}H.light=se;let le=null,h=null;const _=()=>u&&(E||!i||i.get("effects"))?u:null;function M(p){const T=l.stats,b=T.calls,C=T.triangles,I=T.culled,D=F;F=A,A=D,A.length=0,se(),i?.tick();for(const ee of pe)ee(p,l);if(w&&w.session)w._draw(()=>l.render(o,r),E?null:_(),p),s.toScreen(!_());else if(_())u.render(p);else if(H.reversedDepth){const ee=l.width,B=l.height;(!le||le.width!==ee||le.height!==B)&&(le?.dispose(),le=l.target(ee,B,{format:"rgba8",depth:!0,reversed:!0,samples:ie(e.antialias)?4:0})),l.setTarget(le),l.clear(v[0],v[1],v[2],1),l.render(o,r),h??(h=[new ze({attributes:{position:{data:new Float32Array([-1,-1,3,-1,-1,3]),size:2}}}),Ae({vertex:La,fragment:Fa,uniforms:{tMap:{value:null}},depthTest:!1,depthWrite:!1,cull:"none"})]),h[1].uniforms.tMap.value=le.texture,l.setTarget(null),l.draw(h[0],h[1])}else l.setTarget(null),l.clear(v[0],v[1],v[2],1),l.render(o,r);if(l.flush(),T.frames++,m++,Z){const ee={frame:m,time:performance.now(),dt:p,why:H.why,calls:T.calls-b,triangles:T.triangles-C,culled:T.culled-I};for(const B of Z)B(ee)}P?.place()}function N(){if(!l)return;const p=n.clientWidth||300,T=n.clientHeight||150,b=Math.min(globalThis.devicePixelRatio||1,Number(ie(e.dpr))||2)*(i&&!E?i.get("scale"):1);s.toScreen(!_()),l.setSize(p*b,T*b),r.perspective(r.fov,p/T,r.near,r.far),u?.setPixelRatio?.(b),u?.setSize?.(p,T),H.invalidate("resize")}return Cn(async()=>{const p=yt&&yt.backend,T={antialias:!!ie(e.antialias),alpha:!!ie(e.alpha)};let b=p==="webgl2"||ie(e.backend)===!1?null:e.xr?globalThis.XRGPUBinding&&de(e.backend)||null:de(e.backend)||rn;if(!b&&p==="webgpu"&&!he.pinned&&!e.xr){if(b=(await on())?.webgpu||null,c)return;b||(he.without=!0)}if(b){try{l=await b(a,e.xr?{...T,xr:!0}:T)||null}catch(Q){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",Q?.message??Q),l=null}if(c){l?.dispose(),l=null;return}}if(!l)try{l=Dn(a,T)}catch(Q){console.error(Q?.message??Q);return}l.onRestore(()=>H.invalidate("the context came back")),s.noShadows(l);const C=ie(e.depth)==="reversed"&&!!l.reversedDepth;H.reversedDepth=C;const I=de(e.effects),D=de(e.upscale),ee=I||D;if(I&&D&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),ee){try{u=await ee({renderer:l,scene:o,camera:r,canvas:a,lights:s,quality:i,invalidate:H.invalidate,background:()=>v,reversed:C}),E=!!u&&!I}catch(Q){console.error("[clarity-gl] the lens failed, drawing without it:",Q?.message??Q),u=null}if(c){u?.dispose?.();return}}typeof ResizeObserver<"u"?(d=new ResizeObserver(()=>N()),d.observe(n)):addEventListener("resize",N),N(),f=ya({needsFrame:()=>g||!!(w&&w.session)||ie(e.frameloop)==="always",render(Q,ce){if(!l)return;const re=ie(e.frameloop)??"auto";Q>0&&V(),(g||re==="always"||re==="auto"&&ce)&&(re==="always"?X('frameloop="always"'):re==="auto"&&ce&&X("frame() callbacks are running"),g=!1,M(Q))}});const B=de(e.a11y);B&&(P=B({canvas:a,el:n,camera:r,scene:o}),$&&(P.announce(...$),$=null));const U=de(e.events);if(U){const Q=U({canvas:a,camera:r,scene:o,cursor:()=>ie(e.cursor)!==!1});S=Q.stop,H.pick=Q.pick}const G=de(e.xr);if(G){w=H.xr=G({api:H,canvas:a,camera:r,scene:o,renderer:l,lights:s,resize:N,background:()=>v});for(const Q of O.splice(0))Q(w)}H.invalidate("the scene started"),de(e.onCreated)?.(H)}),$e(()=>{Oe.paused||st(V)}),Fe(()=>{c=!0;const p=wt.get(H);p.live?p.live.dispose():p.tools?.then(T=>T.dispose()),w?.dispose(),w=null,f?.(),d?.disconnect(),S?.(),P?.stop(),P=null,!d&&typeof removeEventListener=="function"&&removeEventListener("resize",N),u?.dispose?.(),u=null,le?.dispose(),le=null,s.dispose(),l?.dispose(),l=null}),n},"Scene")}var Ia=`
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint h) { return float(pcg(h) >> 8u) * (1.0 / 16777216.0); }
vec3 rand3(uint h) { return vec3(rnd(h), rnd(h + 1u), rnd(h + 2u)); }
`,Ba=e=>Object.entries(e).map(([n,a])=>{const r=typeof a=="function"?a():a?.peek?a.peek():a?.value,t=r?.length,o=typeof r=="number"?"float":t===2?"vec2":t===3?"vec3":t===4?"vec4":t===16?"mat4":r&&r.width?r.depth?"sampler3D":"sampler2D":null;return o?`uniform ${o==="sampler3D"?"highp ":""}${o} ${n};
`:""}).join(""),$a=(e,n)=>`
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
${n}${Ia}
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
}`,Ga="out vec4 o; void main() { o = vec4(0.0); }",Va=`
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
}`,ja=`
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
}`,_t=(e,n,a)=>Array.isArray(e)?[Number(e[0]),Number(e[1])]:e==null?[n,a]:[Number(e),Number(e)],nt=(e,n)=>Array.isArray(e)?[Number(e[0]),Number(e[1]),Number(e[2])]:e==null?n:[Number(e),Number(e),Number(e)],sn=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Wa(e,n={}){const a=Math.max(1,Math.floor(n.count??4096)),r=n.blend==="alpha"?"alpha":"add",t=()=>({aPos:{data:new Float32Array(a*4),size:4,dynamic:!0},aVel:{data:new Float32Array(a*4),size:4,dynamic:!0}}),o=[new ze({attributes:t(),count:a,mode:"points"}),new ze({attributes:t(),count:a,mode:"points"})],s=new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),i=o.map(A=>new ze({attributes:{corner:{data:s,size:2},aPos:{size:4,instanced:!0,shared:[A,"aPos"]},aVel:{size:4,instanced:!0,shared:[A,"aVel"]}},count:6,instances:a})),l={uStep:{value:[0,0,0,a]},uSpawn:{value:[0,0]},uEmitter:{value:sn},uShape:{value:[0,0,0,0]},uVelocity:{value:[0,2,0]},uVelSpread:{value:[.5,.5,.5]},uLife:{value:[1,2]},uGravity:{value:[0,-3,0]},uAir:{value:[0,0,1,1]},uFloor:{value:[0,0,.4]},...n.uniforms||{}},u=Ae({vertex:$a(n.force||"",Ba(n.uniforms||{})),fragment:Ga,uniforms:l,feedback:{oPos:"aPos",oVel:"aVel"},depthTest:!1,depthWrite:!1,cull:"none"}),c={...e.uniforms,uSize:{value:[.15,0,0,0]},uColorA:{value:[1,1,1,1]},uColorB:{value:[1,1,1,0]},tSprite:{value:null},uSprite:{value:0}},g=Ae({vertex:Va,fragment:ja,uniforms:c,defines:r==="add"?{ADD:1}:{},blend:r,depthWrite:!1,cull:"none"}),m=new De(i[0],g);m.pickable=!1,m.order=4;const f={rate:null,lifetime:[1,2],color:"#ffffff",opacity:[1,0],size:[.15,0]};let d=0,v=0,y=0,S=0,E=0,P=0,$=0,Y=0;const L={node:m,count:a,material:g,step:u,get rate(){return f.rate??a/l.uLife.value[1]},get busy(){return P},get emitting(){return f.emitting!==!1&&L.rate>0},set(A={}){if(Object.assign(f,A),A.lifetime!==void 0&&(l.uLife.value=_t(A.lifetime,1,2)),A.spread!==void 0||A.radius!==void 0){const F=nt(f.spread,[0,0,0]);l.uShape.value=[F[0],F[1],F[2],Number(f.radius??0)]}if(A.velocity!==void 0&&(l.uVelocity.value=nt(A.velocity,[0,2,0])),A.velocitySpread!==void 0&&(l.uVelSpread.value=nt(A.velocitySpread,[.5,.5,.5])),A.gravity!==void 0&&(l.uGravity.value=nt(A.gravity,[0,-3,0])),(A.drag!==void 0||A.turbulence!==void 0||A.turbulenceScale!==void 0||A.turbulenceSpeed!==void 0)&&(l.uAir.value=[Number(f.drag??0),Number(f.turbulence??0),Number(f.turbulenceScale??1),Number(f.turbulenceSpeed??1)]),(A.floor!==void 0||A.bounce!==void 0)&&(l.uFloor.value=[f.floor==null?0:1,Number(f.floor??0),Number(f.bounce??.4)]),A.size!==void 0||A.stretch!==void 0){const F=_t(f.size,.15,0);c.uSize.value=[F[0],F[1],Number(f.stretch??0),0]}if(A.color!==void 0||A.opacity!==void 0){const F=Array.isArray(f.color)&&typeof f.color[0]!="number"?f.color:[f.color,f.color],Z=_t(f.opacity,1,0),w=ve(F[0]),O=ve(F[1]);c.uColorA.value=[w[0],w[1],w[2],Z[0]],c.uColorB.value=[O[0],O[1],O[2],Z[1]]}return A.texture!==void 0&&(c.tSprite.value=A.texture||null,c.uSprite.value=A.texture?1:0),A.seed!==void 0&&(Y=Math.abs(Math.floor(Number(A.seed)))||0),L},emit(A=a){return y+=Math.max(0,Math.floor(A)),L},update(A,F){F=Math.min(Math.max(F,0),.1);const Z=f.emitting===!1?0:L.rate;v+=Z*F;let w=Math.floor(v);if(v-=w,w=Math.min(a,w+y),y=0,w>0)P=Math.max(P,l.uLife.value[1]*1.001+.001+F);else if(P<=0)return L;return P-=F,E+=F,l.uEmitter.value=m.world||sn,l.uStep.value=[F,E,(Y+ ++$)%16777216,a],l.uSpawn.value=[S,w],S=(S+w)%a,Un(A,o[d],o[1-d],u),d=1-d,m.geometry=i[d],L},reset(){for(const A of o)A.touch("aPos").touch("aVel");return v=y=S=$=0,P=0,L},dispose(){for(const A of o)A.dispose();for(const A of i)A.dispose()}};return L.set({lifetime:[1,2],size:[.15,0],color:"#ffffff",opacity:[1,0],...n})}var Ha=["emitting","rate","lifetime","spread","radius","velocity","velocitySpread","gravity","drag","turbulence","turbulenceScale","turbulenceSpeed","floor","bounce","size","stretch","color","opacity","texture","seed"];function Xa(e={}){return Le(()=>{const n=new De,a=tt("particles",n,{...e,ref:void 0}),r={};let t=null,o=null;for(const s of Ha)e[s]!==void 0&&ae(a,e[s],i=>{r[s]=i,t?.set({[s]:i})},s);return a.__glonAttach=s=>{if(t)return;t=Wa(s.lights,{count:ie(e.count),blend:ie(e.blend),force:ie(e.force),uniforms:e.uniforms,...r}),n.add(t.node);const i=e.ref;typeof i=="function"?i(t):i&&i._type==="signal"?i.set(t):i&&typeof i=="object"&&"current"in i&&(i.current=t),o=s.beforeRender((l,u)=>{t.update(u,l),(t.busy>0||t.emitting)&&(s.later||s.invalidate)(a,t.emitting?"particles are being born":"particles are alive")}),s.invalidate(a,"added")},Fe(()=>{o?.(),t?.dispose()}),a},"Particles")}var Et=1<<23,qa=/void\s+main\s*\(\s*\)/,Ya=e=>`
uniform sampler2D tGlassBack; uniform sampler2D tGlassDepth; uniform vec2 uGlassPixel; uniform mat4 uGlassView; uniform mat4 uGlassProj; uniform vec4 uGlass; uniform vec3 uGlassTint; uniform vec2 uGlassZ;
float glassNoise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  glassMain();
  vec4 at = uGlassView * vec4(vW, 1.0), clip = uGlassProj * at;
  vec2 uv = gl_FragCoord.xy * uGlassPixel;
  if (clip.z / clip.w * 0.5 + 0.5 > texture(tGlassDepth, uv).x * uGlassZ.x + uGlassZ.y + 0.00002) discard;        // behind something solid
  vec3 n = normalize((uGlassView * vec4(gl_FrontFacing ? vN : -vN, 0.0)).xyz), v = uGlassProj[3][3] > 0.5 ? vec3(0.0, 0.0, -1.0) : normalize(at.xyz);
  // bent on its way in, gone through the glass, and out again: where that is in the picture
  vec4 way = uGlassProj * vec4(at.xyz + refract(v, n, 1.0 / uGlass.x) * uGlass.y, 1.0);
  vec2 from = way.xy / way.w * 0.5 + 0.5;
  // not what is in front of the glass, nor off the edge of the picture: there it is seen straight through
  if (from.x < 0.0 || from.x > 1.0 || from.y < 0.0 || from.y > 1.0 || texture(tGlassDepth, from).x * uGlassZ.x + uGlassZ.y < clip.z / clip.w * 0.5 + 0.5) from = uv;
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
`;function Ka(e,n={}){return e.glass=n&&{ior:1.5,thickness:.5,tint:"#ffffff",frost:0,edge:1,...e.glass||{},...n},e}function Za(){return({renderer:e,scene:n,invalidate:a})=>{const r={tGlassBack:{value:null},tGlassDepth:{value:null},uGlassPixel:{value:[1,1]},uGlassView:{value:null},uGlassProj:{value:null},uGlassZ:{value:[1,0]}},t=new WeakMap,o=new Map,s=ke("in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }",{tColor:{value:null}});let i=0;const l=(f,d,v)=>new RegExp("\\b"+d+"\\s+vec3\\s+"+v+"\\b").test(f),u=f=>!!f.glass&&l(f.vertex,"out","vW")&&l(f.vertex,"out","vN"),c=f=>{let d=t.get(f);const v=Object.keys(f.uniforms).length+JSON.stringify(f.defines);if(!d||d.fragment!==f.fragment||d.vertex!==f.vertex||d.as!==v){const S=(/out\s+vec4\s+(\w+)\s*;/.exec(f.fragment)||[0,"o"])[1],E={uGlass:{value:[1.5,.5,0,1]},uGlassTint:{value:[1,1,1]}};t.set(f,d={fragment:f.fragment,vertex:f.vertex,as:v,own:E,mat:Ae({vertex:f.vertex,fragment:f.fragment.replace(qa,"void glassMain()")+(l(f.fragment,"in","vW")?"":`
in vec3 vW;`)+(l(f.fragment,"in","vN")?"":`
in vec3 vN;`)+Ya(S),uniforms:{...f.uniforms,...r,...E},defines:f.defines,blend:null,depthTest:!1,depthWrite:!1,cull:f.cull})})}const y=f.glass;return d.own.uGlass.value=[Math.max(1,Number(y.ior)||1),Number(y.thickness)||0,Math.max(0,Number(y.frost)||0)*.06,Number(y.edge??1)],d.own.uGlassTint.value=ve(y.tint),d.mat},g=f=>{f.layers=f.layers&~Et|1},m=(f,d)=>{if(f.visible!==!1){f.geometry&&f.material&&d(f);for(const v of f.children)m(v,d)}};return{stage:"light",depth:!0,kind:"refraction",rest(){for(const f of o.keys())g(f);o.clear()},setSize(f,d){r.uGlassPixel.value=[1/f,1/d]},render(f,d,v){const y=[],S=[];i++,m(n,E=>{const P=u(E.material);o.has(E)?P&&(o.set(E,i),y.push(E)):P&&E.layers&1&&S.push(E)});for(const[E,P]of o)P!==i&&(o.delete(E),g(E));if(s.uniforms.tColor.value=f,s.render(e,d),y.length){r.tGlassBack.value=f,r.tGlassDepth.value=v.depth,r.uGlassZ.value=v.reversed?[-1,1]:[1,0],r.uGlassView.value=v.camera.view,r.uGlassProj.value=v.camera.projection;for(const E of y)E._own=E.material,E.material=c(E._own);e.setTarget(d),e.render(n,v.camera,{layers:Et});for(const E of y)E.material=E._own,E._own=void 0}for(const E of S)o.set(E,i),E.layers=E.layers&-2|Et;S.length&&a?.("glass","taken over")},dispose(){this.rest()}}}}var Pe=4,Ja=`
uniform vec4 uAreaAt[${Pe}];        // the middle of each glowing rectangle · 1: it is lit
uniform vec4 uAreaX[${Pe}];         // from its middle to the middle of its right edge
uniform vec4 uAreaY[${Pe}];         // and of its top edge
uniform vec4 uAreaLight[${Pe}];     // the light its face shows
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
  for (int i = 0; i < ${Pe}; i++) {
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
`,St="vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {",Tt="c *= open;",Qa=`
  c += areaLit(matte, f0, N, P, V, a2);`,At=(e,n)=>[e[0]-n[0],e[1]-n[1],e[2]-n[2]],er=(e,n)=>[e[1]*n[2]-e[2]*n[1],e[2]*n[0]-e[0]*n[2],e[0]*n[1]-e[1]*n[0]],ln=(e,n)=>e[0]*n[0]+e[1]*n[1]+e[2]*n[2],cn=e=>{const n=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/n,e[1]/n,e[2]/n]};function tr(e){const n=e.uniforms,a={};for(const o of["uAreaAt","uAreaX","uAreaY","uAreaLight"])a[o]=n[o]={value:new Float32Array(Pe*4)};const r=o=>{!o.fragment||o.fragment.includes("areaLit(")||!o.fragment.includes(St)||!o.fragment.includes(Tt)||(o.fragment=o.fragment.replace(St,Ja+St).replace(Tt,Tt+Qa),o._key=null,Object.assign(o.uniforms,a))},t=e._env;e._env=t?o=>{t(o),r(o)}:r;for(const o of e._lit){const s=o.deref();s&&r(s)}return{boxes:a,slots:new Array(Pe).fill(null)}}function nr(e,n={}){const a=e._area??(e._area=tr(e)),r=a.slots.indexOf(null);if(r<0)throw new Error(`[clarity/gl] areaLight: a set of lights has at most ${Pe} area lights. dispose() one first.`);const t={position:[0,3,0],target:[0,0,0],up:[0,1,0],width:1,height:1,color:"#ffffff",intensity:1,on:!0,name:"",off:!1,set(o={}){for(const v in o)o[v]!==void 0&&v in t&&typeof t[v]!="function"&&(t[v]=o[v]);const{boxes:s}=a,i=cn(At(t.target,t.position));let l=At(t.up,i.map(v=>v*ln(t.up,i)));ln(l,l)<1e-8&&(l=At([0,0,1],i.map(v=>v*i[2]))),l=cn(l);const u=er(l,i),c=Number(t.width)/2,g=Number(t.height)/2,m=ve(t.color),f=Number(t.intensity),d=t.on&&!t.off&&f>0&&c>0&&g>0;return s.uAreaAt.value.set([t.position[0],t.position[1],t.position[2],d?1:0],r*4),s.uAreaX.value.set([u[0]*c,u[1]*c,u[2]*c,0],r*4),s.uAreaY.value.set([l[0]*g,l[1]*g,l[2]*g,0],r*4),s.uAreaLight.value.set([m[0]*f,m[1]*f,m[2]*f,0],r*4),t},corners(){const o=a.boxes.uAreaAt.value,s=a.boxes.uAreaX.value,i=a.boxes.uAreaY.value,l=r*4;return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,c])=>[0,1,2].map(g=>o[l+g]+u*s[l+g]+c*i[l+g]))},dispose(){a.slots[r]===t&&(a.slots[r]=null,a.boxes.uAreaAt.value[r*4+3]=0)}};return a.slots[r]=t,t.set(n)}function un(e={}){return Le(()=>{const n=bt("arealight",new De);let a=null,r=null;const t=["position","target","up","width","height","color","intensity","on","name"],o=()=>{const s={};for(const i of t){const l=ie(e[i]);l!=null&&(s[i]=l)}return s};for(const s of t)ae(n,e[s],i=>{a&&i!=null&&(a.set({[s]:i}),r.invalidate("an area light"))});return n.__glonAttach=s=>{if(a)return;r=s,a=nr(s.lights,o());const i=de(e.shadows);if(i){const l=s._areaCast??(s._areaCast=[]);l.length||s.beforeRender((u,c)=>{if(l.length){let g=n.__glnode;for(;g.parent;)g=g.parent;i(s.lights,c,g,{which:l,size:l.size})}}),l.push(a),l.size=Math.max(l.size||0,Number(ie(e.mapSize))||512)}s.invalidate("an area light")},Fe(()=>{const s=r?._areaCast,i=s?s.indexOf(a):-1;i>=0&&s.splice(i,1),a?.dispose(),r?.invalidate("an area light")}),n},"AreaLight")}var ar={x:{neg:["ArrowLeft","KeyA"],pos:["ArrowRight","KeyD"],pad:0,stick:"x",tilt:"x"},y:{neg:["ArrowUp","KeyW"],pos:["ArrowDown","KeyS"],pad:1,stick:"y",tilt:"y"}},rr=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"],or=.15,Ke=e=>e<-1?-1:e>1?1:e,fn=e=>Math.abs(e)<or?0:e;function Se(e){return typeof e!="string"||!e?e:e===" "?"Space":/^[a-z]$/i.test(e)?"Key"+e.toUpperCase():/^[0-9]$/.test(e)?"Digit"+e:e}function ir(e={}){const n=e.target??(typeof window<"u"?window:null),a=new Set(e.preventDefault===!1?[]:e.preventDefault??rr),r={...ar,...e.axes??{}},t=new Map,o=new Map,s=x=>{let k=t.get(x);return k||(k=me(!1),t.set(x,k)),k},i=me({x:0,y:0,active:!1}),l=me({x:0,y:0,down:!1,type:"mouse"}),u=me([]),c=me([]),g=me({active:!1,scale:1,rotation:0,x:0,y:0}),m=me({x:0,y:0,active:!1}),f=[];let d=!1;const v=(x,k,R,z)=>{!x||!x.addEventListener||(x.addEventListener(k,R,z),f.push(()=>x.removeEventListener(k,R,z)))},y=x=>{const k=x.target;if(!k||k===n)return!1;const R=k.tagName;return R==="INPUT"||R==="TEXTAREA"||R==="SELECT"||k.isContentEditable},S=new Set;let E=!1;const P=(x,...k)=>{for(const R of[...S])R(x,...k)},$=(x,k,R)=>{const z=k?s(x):t.get(x);if(!z||z.peek()===k)return;z.set(k),P("key",x,k?1:0);const j=k&&o.get(x);if(j)for(const J of[...j])try{J(R)}catch(W){console.error("[Clarity input]",W)}},Y=x=>{l.set(x),P("pointer",x)},L=x=>{i.set(x),P("stick",x)},A=x=>{u.set(x),P("pads",x)},F=x=>{m.set(x),P("tilt",x)};let Z=null;const w=x=>{if(c.set(x),P("touches",x),x.length<2){Z=null,g.peek().active&&g.set({active:!1,scale:1,rotation:0,x:0,y:0});return}const k=x[0],R=x[1],z=R.px-k.px,j=R.py-k.py,J=Math.hypot(z,j)||1,W=Math.atan2(j,z);(!Z||Z.a!==k.id||Z.b!==R.id)&&(Z={a:k.id,b:R.id,dist:J,angle:W});let se=W-Z.angle;se>Math.PI?se-=Math.PI*2:se<-Math.PI&&(se+=Math.PI*2),g.set({active:!0,scale:J/Z.dist,rotation:se,x:(k.x+R.x)/2,y:(k.y+R.y)/2})};v(n,"keydown",x=>{if(E||y(x))return;const k=x.code||Se(x.key);a.has(k)&&x.preventDefault?.(),$(k,!0,x)}),v(n,"keyup",x=>{E||$(x.code||Se(x.key),!1,x)});const O=()=>{for(const x of t.keys())$(x,!1)};v(typeof window<"u"?window:null,"blur",()=>{E||O()});const X=n&&n.getBoundingClientRect?n:null,K=(x,k)=>{const R=X?X.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},z=R.width?(x.clientX-R.left)/R.width*2-1:0,j=R.height?(x.clientY-R.top)/R.height*2-1:0;E||Y({x:Ke(z),y:Ke(j),down:k,type:x.pointerType||"mouse"})},V=(x,k)=>{if(E)return;const R=c.peek(),z=R.findIndex(le=>le.id===x.pointerId);if(!k){z>=0&&w(R.filter(le=>le.id!==x.pointerId));return}const j=X?X.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},J=x.clientX-j.left,W=x.clientY-j.top,se={id:x.pointerId??0,x:Ke(j.width?J/j.width*2-1:0),y:Ke(j.height?W/j.height*2-1:0),px:J,py:W,type:x.pointerType||"mouse"};z<0?w([...R,se]):(R[z].px!==J||R[z].py!==W)&&w(R.map((le,h)=>h===z?se:le))};v(n,"pointermove",x=>{K(x,l.peek().down),c.peek().length&&V(x,c.peek().some(k=>k.id===x.pointerId))}),v(n,"pointerdown",x=>{K(x,!0),V(x,!0)}),v(n,"pointerup",x=>{K(x,!1),V(x,!1)}),v(n,"pointercancel",x=>V(x,!1));const fe=typeof navigator<"u"&&typeof navigator.getGamepads=="function";let H=null;const he=()=>{const x=[...navigator.getGamepads()].filter(Boolean).map(z=>({index:z.index,id:z.id,axes:[...z.axes],buttons:z.buttons.map(j=>typeof j=="object"?j.pressed:!!j)})),k=u.peek();if(!x.length&&!k.length)return;!(x.length===k.length&&x.every((z,j)=>z.axes.every((J,W)=>Math.abs(J-(k[j]?.axes[W]??0))<.001)&&z.buttons.every((J,W)=>J===k[j]?.buttons[W])))&&!E&&A(x)},pe=()=>{!H&&!d&&(H=Jt(he,{priority:-100}))};if(e.gamepad!==!1&&fe){try{[...navigator.getGamepads()].some(Boolean)&&pe()}catch{}v(typeof window<"u"?window:null,"gamepadconnected",pe),v(typeof window<"u"?window:null,"gamepaddisconnected",()=>{[...navigator.getGamepads()].some(Boolean)||(A([]),H?.(),H=null)}),f.push(()=>{H?.(),H=null})}const te=new Map,q=new Map,ne={key(x){const k=Se(x);let R=te.get(k);if(!R){const z=s(k);R=Be(()=>z.get()),te.set(k,R)}return R},isDown(x){return s(Se(x)).peek()},onPress(x,k){const R=Se(x);let z=o.get(R);z||(z=new Set,o.set(R,z)),z.add(k);const j=()=>z.delete(k);return ot()&&Fe(j),j},axis(x){let k=q.get(x);if(k)return k;const R=r[x];if(!R)throw new Error(`[Clarity input] unknown axis "${x}" — define it via createInput({ axes })`);const z=(R.neg??[]).map(J=>s(Se(J))),j=(R.pos??[]).map(J=>s(Se(J)));return k=Be(()=>{let J=0;if(z.some(W=>W.get())&&(J-=1),j.some(W=>W.get())&&(J+=1),R.pad!=null)for(const W of u.get()){const se=fn(W.axes[R.pad]??0);if(se){J+=se;break}}if(R.stick){const W=i.get();W.active&&(J+=W[R.stick])}if(R.tilt){const W=m.get();W.active&&(J+=fn(W[R.tilt]))}return Ke(J)}),q.set(x,k),k},pointer:l,gamepads:u,stick:i,touches:c,pinch:g,tilt:m,joystick(x,{radius:k}={}){if(!x||!x.addEventListener)return()=>{};let R=null,z=0,j=0,J=k??40;const W=[],se=(M,N,p)=>{M.addEventListener(N,p),W.push(()=>M.removeEventListener(N,p))},le=M=>{if(R!==M.pointerId)return;const N=(M.clientX-z)/J,p=(M.clientY-j)/J,T=Math.hypot(N,p),b=T>1?1/T:1;E||L({x:N*b,y:p*b,active:!0}),M.preventDefault?.()},h=M=>{R===M.pointerId&&(R=null,E||L({x:0,y:0,active:!1}))};se(x,"pointerdown",M=>{const N=x.getBoundingClientRect();z=N.left+N.width/2,j=N.top+N.height/2,k==null&&(J=Math.max(20,Math.min(N.width,N.height)/2)),R=M.pointerId,x.setPointerCapture?.(M.pointerId),le(M)}),se(x,"pointermove",le),se(x,"pointerup",h),se(x,"pointercancel",h),x.style&&(x.style.touchAction="none");const _=()=>{W.forEach(M=>M()),W.length=0,L({x:0,y:0,active:!1})};return f.push(_),_},releaseAll:O,press(x){$(Se(x),!0)},release(x){$(Se(x),!1)},listen(x){return S.add(x),()=>S.delete(x)},feed(x,k,R){x==="key"?$(Se(k),!!R):x==="pointer"?Y(k):x==="stick"?L(k):x==="pads"?A(k):x==="touches"?w(k):x==="tilt"&&F(k)},mute(x=!0){E=!!x},get muted(){return E},dispose(){if(!d){d=!0;for(const x of f.splice(0))try{x()}catch{}O(),c.peek().length&&w([]),o.clear()}}};return ot()&&Fe(ne.dispose),ne}function dn(e=1){let n=hn(e);const a=()=>{n=n+1831565813|0;let r=Math.imul(n^n>>>15,1|n);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296};return a.seed=e,a.range=(r,t)=>r+(t-r)*a(),a.int=(r,t)=>t===void 0?Math.floor(a()*r):r+Math.floor(a()*(t-r+1)),a.chance=(r=.5)=>a()<r,a.sign=()=>a()<.5?-1:1,a.pick=r=>r[Math.floor(a()*r.length)],a.shuffle=r=>{for(let t=r.length-1;t>0;t--){const o=Math.floor(a()*(t+1)),s=r[t];r[t]=r[o],r[o]=s}return r},a.fork=(r="")=>dn(hn(String(e)+"/"+r)),Object.defineProperty(a,"state",{get:()=>n,set:r=>{n=r|0},enumerable:!0}),a}function hn(e){const n=String(e);let a=2166136261;for(let r=0;r<n.length;r++)a^=n.charCodeAt(r),a=Math.imul(a,16777619);return a^=a>>>16,a=Math.imul(a,2246822507),a^=a>>>13,a=Math.imul(a,3266489909),a^=a>>>16,a|0}var sr="*",lr="clarity-devtools",cr="clarity-devtools-ext";function pn(e,n){try{window.postMessage({source:lr,type:e,payload:n},sr)}catch{}}function ur(){if(typeof window>"u")return()=>{};function e(n){if(n.data?.source!==cr)return;const{type:a,payload:r}=n.data;a==="get:snapshot"&&mn(),a==="inspect"&&fr(r?.id),a==="set:signal"&&dr(r?.id,r?.value)}return window.addEventListener("message",e),()=>window.removeEventListener("message",e)}function mn(){pn("snapshot",{scenes:bn(),components:[...Te.values()].map(e=>({id:e.id,name:e.name,renderCount:e.renderCount,signals:[...e.signals].map(n=>{const a=Re.get(n);return a?{id:n,label:a.label,value:vn(a.sig)}:null}).filter(Boolean)})),signals:[...Re.values()].map(e=>({id:e.id,label:e.label,value:vn(e.sig)}))})}function fr(e){const n=Te.get(e);if(!n?.element)return;const a=n.element,r=a.style.outline;a.style.outline="2px solid #7c3aed",setTimeout(()=>{a.style.outline=r},2e3)}function dr(e,n){const a=Re.get(e);if(a?.sig?.set)try{const r=JSON.parse(n);a.sig.set(r)}catch{a.sig.set(n)}}function vn(e){try{return JSON.stringify(e?.peek?.()??e?.get?.())}catch{return"null"}}var Te=new Map,Re=new Map,at=[];function hr(){at.length=0;for(const e of Te.values())e.renderTimes=[];for(const e of Re.values())e.updateCount=0;ye()}var xe=new Map;function kt(){if(!(typeof document>"u")){for(const e of document.querySelectorAll(".clarity-scene")){const n=e.__glscene;if(!n||xe.has(n))continue;const a={el:e,frames:[],stop:null,tools:null,asked:!1,missing:!1,compare:null,result:null,run:null,progress:null,error:"",stamp:0};typeof n.watch=="function"&&(a.stop=n.watch(r=>{a.frames.push(r),a.frames.length>600&&a.frames.splice(0,300)})),xe.set(n,a)}for(const[e,n]of xe)n.el.isConnected||(n.stop?.(),n.run?.cancel(),xe.delete(e))}}function pr(){Mt();for(const e of xe.values())e.stop?.();xe.clear()}var rt=null;function mr(e,n){if(!n.asked){if(n.asked=!0,!rt&&typeof e.inspect!="function"){n.missing="old";return}Promise.resolve().then(()=>rt?rt(e):e.inspect()).then(a=>{a?n.tools=a:n.missing="build",ye()},()=>{n.missing="build",ye()})}}function Mt(){for(const e of xe.values())if(e.run?.cancel(),e.run=null,e.progress=null,!!e.tools)try{e.tools.clear(),e.tools.release()}catch{}}var Nt=e=>[...xe][e-1]||[];function vr(e,n){const[a,r]=Nt(e);if(!r||!r.tools)return null;const t=r.tools,o=t.parts().find(d=>d.id===n);if(!o||!o.can)return null;t.hold();const s=Math.min(320,a.canvas.width||320),i=Math.max(1,Math.round(s*(a.canvas.height||180)/(a.canvas.width||320))),l=()=>{t.draw();const d=document.createElement("canvas");d.width=s,d.height=i;const v=d.getContext("2d",{willReadFrequently:!0});return v.drawImage(a.canvas,0,0,s,i),{url:d.toDataURL("image/png"),data:v.getImageData(0,0,s,i).data}};t.set(n,!0),t.draw();const u=l();t.set(n,!1),t.draw();const c=l();t.set(n,o.on),t.draw();let g=0,m=0,f=0;for(let d=0;d<u.data.length;d+=4){const v=Math.max(Math.abs(u.data[d]-c.data[d]),Math.abs(u.data[d+1]-c.data[d+1]),Math.abs(u.data[d+2]-c.data[d+2]));v>m&&(m=v),v>8&&g++,f|=u.data[d+3]|c.data[d+3]}return r.compare={id:n,label:o.label,with:u.url,without:c.url,width:s,height:i,ratio:g/(s*i),most:m,blank:!f,stamp:++r.stamp},ye(),r.compare}function gr(e,n,a={}){const[,r]=Nt(e);if(!r||!r.tools)return Promise.resolve(null);for(const s of xe.values())s.run&&(s.run.cancel(),s.run=null,s.progress=null);r.error="",r.result=null,r.progress={done:0,of:0};let t=0;const o=r.tools.measure(n,{...a,onProgress:s=>{r.progress=s;const i=Date.now();i-t>200&&(t=i,ye())}});return r.run=o,ye(),o.done.then(s=>(r.run===o&&(r.run=null,r.progress=null),s&&(r.result={...s,stamp:++r.stamp}),ye(),s),s=>(r.run===o&&(r.run=null,r.progress=null),r.error=String(s&&s.message||s),ye(),null))}function br(e){const[,n]=Nt(e);return n?{get ready(){return!!n.tools},set:(a,r)=>{const t=n.tools?.set(a,r)??!1;return ye(),t},clear:()=>{const a=n.tools?.clear()??0;return ye(),a},hold:()=>{const a=n.tools?.hold()??null;return ye(),a},release:()=>{const a=n.tools?.release()??!1;return ye(),a},compare:a=>vr(e,a),measure:(a,r)=>gr(e,a,r),cancel:()=>{n.run?.cancel()}}:null}var we=e=>e==null?"—":e>=10?e.toFixed(1):e>=1?e.toFixed(2):e.toFixed(3),gn=e=>(e>0?"+":e<0?"−":"")+we(Math.abs(e));function xr(e){const n=[],a=(u,c,g,m,f)=>n.push({name:u,what:c,on:g?`${we(g.median)} ms (p95 ${we(g.p95)}, ${g.n} pictures)`:"no reading",off:m?`${we(m.median)} ms (p95 ${we(m.p95)}, ${m.n} pictures)`:"no reading",difference:f?`${gn(f.ms)} ms${f.real?"":`, inside the noise (±${we(f.band)} ms)`}`:"—",real:!!(f&&f.real)});e.clock.gpu&&a("GPU time",`the GPU's own clock (${e.clock.gpu})`,e.on.gpu,e.off.gpu,e.difference.gpu),a("CPU time, issuing the picture","performance.now() around the draw: the commands are handed to the GPU, not yet drawn",e.on.cpu,e.off.cpu,e.difference.cpu),e.clock.interval&&a("Frame interval","between the browser's frames: the whole page, and never less than the display's beat",e.on.interval,e.off.interval,e.difference.interval);const r=e.on.lost+e.off.lost,t=e.part.label,o=e.clock.gpu?e.difference.gpu:e.difference.cpu,s=e.clock.gpu?"GPU time":"CPU time issuing the picture";let i;o?o.real?o.ms>0?i=`${t} costs about ${we(o.ms)} ms of ${s} a picture here (${we(e.on[e.clock.gpu?"gpu":"cpu"].median)} ms with it, ${we(e.off[e.clock.gpu?"gpu":"cpu"].median)} ms without).`:i=`With ${t} on, a picture took ${we(-o.ms)} ms less of ${s} than without it. That is outside the noise, and it is not a cost.`:i=`No difference outside the noise: ${gn(o.ms)} ms of ${s}, where chance alone moves the two medians by up to ${we(o.band)} ms. From this nothing can be said about what ${t} costs.`:i="There were not enough readings to say anything.",e.clock.gpu||(i+=` This is the page's time, not the GPU's: ${e.clock.why}.`);const l=`${e.backend==="webgpu"?"WebGPU":"WebGL2"}${e.device?" on "+e.device:""} · ${e.width}×${e.height}${e.quality?" · quality "+e.quality:""} · ${e.moving?`a moving sequence: ${e.frames} steps, each drawn with it and without it`:`one held moment, ${e.frames} pictures each`} after ${e.warmup} to warm up · GPU time: ${e.clock.gpu?`the GPU's own clock (${e.clock.gpu})`:"not measured here"} · CPU time: ${e.clock.cpu}${e.clock.interval?" · frame interval: "+e.clock.interval:""}`;return{rows:n,verdict:i,where:l,lost:r?`${r} reading${r===1?"":"s"} of the GPU's clock ${r===1?"was":"were"} left out: the GPU said its clock had been disturbed`:""}}function bn(e=typeof performance<"u"?performance.now():Date.now()){return kt(),[...xe].map(([n,a],r)=>{let t=null,o=null;if(a.tools)try{t=a.tools.parts(),o=a.tools.held}catch{t=null}const s=a.frames.filter(u=>e-u.time<=1e3),i=a.frames[a.frames.length-1]||null,l=new Map;for(const u of s)for(const c of u.why){const g=c.replace(/ ×\d+$/,"");l.set(g,(l.get(g)||0)+1)}return{index:r+1,name:n.name||"",label:n.canvas?.getAttribute?.("aria-label")||"",tools:a.tools?"ready":a.missing==="old"?"none":a.missing?"left-out":a.asked?"coming":"unasked",parts:t,held:o,shared:xe.size,measuring:!!a.run,progress:a.progress,compare:a.compare,result:a.result,error:a.error,backend:n.backend??null,width:n.canvas?.width??0,height:n.canvas?.height??0,renders:n.renders??0,watching:!!a.stop,perSecond:s.length,restFor:i?Math.max(0,e-i.time):null,last:i?{frame:i.frame,why:[...i.why],calls:i.calls,triangles:i.triangles,culled:i.culled}:null,reasons:[...l].sort((u,c)=>c[1]-u[1]).slice(0,8).map(([u,c])=>({why:u,frames:c}))}})}var _e=null;function ye(){_e?.refresh()}function yr({open:e=!1,position:n="br",container:a,inspect:r}={}){if(typeof document>"u")return{dispose:()=>{}};if(_e)return console.warn("[Clarity DevTools] Already initialised. Call dispose() first to re-init."),{dispose:()=>_e?.dispose()};const t=a??document.body;rt=typeof r=="function"?r:null,_e=new wr({open:e,position:n}),t.appendChild(_e.el),_e.refresh();function o(u){(u.ctrlKey||u.metaKey)&&u.shiftKey&&u.key==="D"&&(u.preventDefault(),_e?.toggle())}window.addEventListener("keydown",o);const s=ur();kt();const i=setInterval(()=>{kt(),_e?.showing("3d")&&_e.refresh()},500);pn("init",{version:"0.2.0"}),mn();function l(){window.removeEventListener("keydown",o),s(),clearInterval(i),pr(),_e?.dispose(),_e=null}return{dispose:l}}var wr=class{constructor({open:e,position:n}){this._open=me(e),this._tab=me("components"),this._disposed=!1,this.el=document.createElement("div"),this.el.setAttribute("data-clarity-devtools",""),Object.assign(this.el.style,_r(n));const a=this.el.attachShadow({mode:"open"}),r=document.createElement("style");r.textContent=Sr,a.appendChild(r),this._wrapper=document.createElement("div"),this._wrapper.className="panel",a.appendChild(this._wrapper),this._buildShell(),this._stopEffect=$e(()=>{this._wrapper.dataset.open=String(this._open.get())}),this._aiUnsub=Rn(()=>{!this._disposed&&this._tab.get()==="ai"&&this._renderBody()})}toggle(){this._open.update(e=>!e),this._open.peek()||Mt()}refresh(){this._disposed||this._renderBody()}showing(e){return!this._disposed&&this._open.peek()&&this._tab.peek()===e}dispose(){this._disposed=!0,this._stopEffect?.(),this._aiUnsub?.(),this.el.remove()}_buildShell(){const e=document.createElement("button");e.className="toggle-btn",e.title="Clarity DevTools (Ctrl+Shift+D)",e.textContent="⚡",e.addEventListener("click",()=>this.toggle()),this._wrapper.appendChild(e),this._body=document.createElement("div"),this._body.className="body",this._wrapper.appendChild(this._body);const n=document.createElement("div");n.className="header",n.innerHTML=`
      <span class="title">Clarity DevTools</span>
      <span class="tabs">
        <button data-tab="components">Components</button>
        <button data-tab="signals">Signals</button>
        <button data-tab="perf">Perf</button>
        <button data-tab="ai">AI</button>
        <button data-tab="3d">3D</button>
      </span>
      <button class="close-btn" title="Close">✕</button>
    `,n.querySelector(".close-btn").addEventListener("click",()=>this.toggle()),n.querySelectorAll("[data-tab]").forEach(a=>{a.addEventListener("click",()=>{this._tab.peek()==="3d"&&a.dataset.tab!=="3d"&&Mt(),this._tab.set(a.dataset.tab),this._renderBody()})}),this._body.appendChild(n),this._content=document.createElement("div"),this._content.className="content",this._body.appendChild(this._content)}_renderBody(){if(!this._content)return;const e=this._tab.get();e!=="3d"&&(this._content.innerHTML="",this._3d=null),this._body.querySelectorAll("[data-tab]").forEach(n=>{n.classList.toggle("active",n.dataset.tab===e)}),e==="components"?this._renderComponents():e==="signals"?this._renderSignals():e==="perf"?this._renderPerf():e==="ai"?this._renderAI():e==="3d"&&this._render3D()}_render3D(){for(const[s,i]of xe)mr(s,i);const e=bn(),n=JSON.stringify([this._moving,e.map(s=>[s.index,s.name,s.backend,s.watching,s.tools,s.held&&s.held.ours,s.measuring,s.shared,s.error,s.parts&&s.parts.map(i=>[i.id,i.label,i.on,i.can]),s.compare&&s.compare.stamp,s.result&&s.result.stamp])]);if(this._3d&&this._3d.sig===n&&this._3d.root.isConnected){for(const s of this._3d.live)s(e);return}const a=document.createElement("div"),r=[],t=(s,i,l,u=a)=>{const c=document.createElement(s);return i&&(c.className=i),l!=null&&(c.textContent=l),u.appendChild(c),c},o=(s,i,l,u=!1)=>{const c=t("button","part-btn",s,l);return c.type="button",c.disabled=u,c.addEventListener("click",i),c};if(this._3d={sig:n,root:a,live:r},e.length===0){t("div","empty","No <Scene> on this page. Scenes of @clarity-js/gl show here: why each picture was drawn, and whether the scene is at rest."),this._content.replaceChildren(a);return}for(const s of e){const i=s.index,l=w=>w.find(O=>O.index===i),u=()=>br(i),c=w=>{r.push(O=>{const X=l(O);X&&w(X)}),w(s)},g=(w,O)=>{const X=t("div","perf-stat");t("span","stat-label",w,X);const K=t("span","stat-value","",X);c(V=>{K.textContent=O(V)})},m=t("p","section-label");if(c(w=>{m.textContent=`Scene ${w.index}${w.name?` · "${w.name}"`:""}${w.label?" · "+w.label:""} · ${w.backend??"not started"} · ${w.width}×${w.height}`}),!s.watching){t("div","empty","This scene does not say why it draws: it needs @clarity-js/gl 1.0 or later.");continue}g("Now",w=>w.perSecond>0?`${w.perSecond} picture${w.perSecond===1?"":"s"} in the last second`:w.restFor==null?"nothing drawn since the panel opened":`at rest for ${(w.restFor/1e3).toFixed(1)} s`),g("Pictures drawn",w=>String(w.renders)),g("Last picture",w=>w.last?`#${w.last.frame}: ${w.last.calls} draw call${w.last.calls===1?"":"s"}, ${Math.round(w.last.triangles).toLocaleString("en")} triangles${w.last.culled?", "+w.last.culled+" off the screen and not drawn":""}`:"none yet");const f=t("p","section-label","Why it was drawn"),d=t("ul","list"),v=t("p","section-label"),y=t("ul","list");if(c(w=>{if(f.hidden=d.hidden=!w.last,d.replaceChildren(),w.last)for(const O of w.last.why.length?w.last.why:["nobody asked: a picture drawn by the frame loop"])t("li","scene-why",O,d);v.hidden=y.hidden=!w.reasons.length,v.textContent=`Who asked in the last second (${w.perSecond} picture${w.perSecond===1?"":"s"})`,y.replaceChildren();for(const O of w.reasons)t("li","scene-why",`${O.frames}× ${O.why}`,y)}),t("p","section-label","Effects and lights"),s.tools==="none"){t("div","part-note","This scene has no switches to offer: effects and lights are listed from @clarity-js/gl 1.2 on.");continue}if(s.tools==="left-out"){t("div","part-note","This page is a build, and a build leaves the switches out. On the dev server they are here. To have them in a build too: initDevtools({ inspect: inspectScene }), with inspectScene from @clarity-js/gl.");continue}if(s.tools!=="ready"||!s.parts){t("div","part-note","Asking the scene what it draws with…");continue}const S=s.measuring,E=t("div","part-hold"),P=s.shared>1?`all ${s.shared} scenes of this page and every frame() callback share one clock`:"the clock is the page's: every frame() callback waits";s.held?(t("span","part-text",s.held.ours?`This moment is held. Time stands still for the whole page: ${P}.`:`This moment is held. The page had its clock paused already (${P}): it stays paused when this is let go.`,E),o(s.held.ours?"Let time run":"Let go",()=>u().release(),E,S)):(t("span","part-text",`Hold a moment to look at it with a part and without it. Time stops for the whole page: ${P}.`,E),o("Hold this moment",()=>u().hold(),E,S));const $=t("ul","list");for(const w of s.parts){const O=t("li","item part"+(w.on?"":" part-off"),null,$),X=t("label","part-name",null,O),K=t("input",null,null,X);K.type="checkbox",K.checked=w.on,K.disabled=!w.can||S,K.addEventListener("change",()=>u().set(w.id,K.checked)),t("span",null,w.label,X);const V=t("span","item-meta","",O);c(fe=>{const H=fe.parts&&fe.parts.find(he=>he.id===w.id);H&&(V.textContent=[H.detail,H.on?"":"off here",H.idle].filter(Boolean).join(" · "))}),w.can?(o("Compare",()=>u().compare(w.id),O,S).title="This moment with it and without it, side by side",o("Cost",()=>u().measure(w.id,{moving:!!this._moving}),O,S).title="Draw the same pictures with it and without it, and time them"):t("div","part-why",w.why,O)}const Y=t("div","part-hold"),L=t("label","part-text",null,Y),A=t("input",null,null,L);if(A.type="checkbox",A.checked=!!this._moving,A.disabled=S,A.addEventListener("change",()=>{this._moving=A.checked,this._renderBody()}),t("span",null," Cost over a moving sequence: the game is stepped, and every step is drawn with the part and without it",L),s.parts.some(w=>!w.on)&&o("Let all go",()=>u().clear(),Y,S),S){const w=t("div","part-hold"),O=t("span","part-text","",w);c(X=>{O.textContent=X.progress&&X.progress.of?`Measuring: ${X.progress.done} of ${X.progress.of} pictures…`:"Measuring…"}),o("Cancel",()=>u().cancel(),w)}s.error&&t("div","part-why",s.error);const F=s.compare;if(F){t("p","section-label",`The same moment, with ${F.label} and without`);const w=t("div","pair");for(const[O,X]of[[F.with,`with ${F.label}`],[F.without,`without ${F.label}`]]){const K=t("figure",null,null,w),V=t("img",null,null,K);V.src=O,V.alt=X,V.width=F.width,V.height=F.height,t("figcaption",null,X,K)}t("div","part-note",F.blank?"This browser handed back an empty picture of the canvas, so the two cannot be shown or compared here. The switch itself works: look at the scene.":F.most===0?`The two pictures are the same: ${F.label} adds nothing to this moment.`:`${(F.ratio*100).toFixed(1)} % of the picture changes by more than 8 of 255; the largest change in a channel is ${F.most}.`)}const Z=s.result;if(Z){const w=xr(Z);t("p","section-label",`What ${Z.part.label} costs`);const O=t("table","cost"),X=t("tr",null,null,O);for(const K of["","with it","without it","with − without"])t("th",null,K,X);for(const K of w.rows){const V=t("tr",null,null,O);t("td",null,K.name,V).title=K.what,t("td",null,K.on,V),t("td",null,K.off,V),t("td",K.real?"cost-real":"cost-noise",K.difference,V)}t("div","part-note",w.verdict),t("div","part-note",w.where+"."),w.lost&&t("div","part-note",w.lost+".")}}this._content.replaceChildren(a)}_renderAI(){const e=(()=>{try{return kn()}catch{return[]}})(),n=document.createElement("div");if(e.length===0){const o=document.createElement("p");o.className="empty",o.innerHTML="No AI contracts on screen.<br>Declare <code>ai:readable</code> / <code>ai:actionable</code> / <code>ai:forbidden</code> in a component.",n.appendChild(o)}else{const o=document.createElement("ul");o.className="list";for(const s of e){const i=Object.keys(s.readable??{}),l=Object.keys(s.actionable??{}),u=s.forbidden??[],c=document.createElement("li");c.className="item ai-item",c.innerHTML=`
          <div class="ai-row">
            <span class="item-icon">🤖</span>
            <span class="item-label">${ge(s.component??"Component")}</span>
          </div>
          <div class="ai-perms">
            <span class="perm perm-read"  title="ai:readable">👁 ${i.map(ge).join(", ")||"—"}</span>
            <span class="perm perm-act"   title="ai:actionable">⚡ ${l.map(ge).join(", ")||"—"}</span>
            <span class="perm perm-forbid" title="ai:forbidden">🚫 ${u.map(ge).join(", ")||"—"}</span>
          </div>`,o.appendChild(c)}n.appendChild(o)}const a=(()=>{try{return Nn()}catch{return[]}})(),r=document.createElement("div");r.className="ai-feed";const t=a.slice(-12).reverse();if(r.innerHTML=`<div class="ai-feed-head">Audit feed <span class="item-meta">${a.length} total</span></div>`,t.length===0)r.innerHTML+='<p class="empty">No AI activity yet.</p>';else{const o=[];for(const i of t)if(o.push(i),i.type==="batch"&&Array.isArray(i.children))for(const l of i.children)o.push({...l,_child:!0});const s=o.map(i=>{const l=String(i.type??""),u=l.startsWith("forbidden")?"evt-forbid":l==="act"?"evt-act":l==="batch"?"evt-batch":"evt-read",c=i.field??i.action??"";return`<div class="ai-evt ${u}${i._child?" ai-evt-child":""}">
          <span class="evt-type">${ge(l)}</span>
          <span class="evt-target">${ge(i.component??"")}${c?"."+ge(c):""}</span>
        </div>`}).join("");r.innerHTML+=s}n.appendChild(r),this._content.appendChild(n)}_renderComponents(){if(Te.size===0){this._content.innerHTML='<p class="empty">No components registered.<br>Import <code>clarity-js/devtools</code> and call <code>initDevtools()</code>.</p>';return}const e=document.createElement("ul");e.className="list";for(const[,n]of Te){const a=document.createElement("li");a.className="item",a.innerHTML=`
        <span class="item-icon">🧩</span>
        <span class="item-label">${ge(n.name)}</span>
        <span class="item-meta">${n.signals.size} signals · ${n.renderCount} renders</span>
      `,e.appendChild(a)}this._content.appendChild(e)}_renderSignals(){if(Re.size===0){this._content.innerHTML='<p class="empty">No signals tracked yet.</p>';return}const e=document.createElement("ul");e.className="list";for(const[,n]of Re){let a;try{const t=n.sig.peek();a=Er(t)}catch{a="<error>"}const r=document.createElement("li");r.className="item",r.innerHTML=`
        <span class="item-icon">⚡</span>
        <span class="item-label">${ge(n.label)}</span>
        <span class="item-value">${ge(a)}</span>
      `,e.appendChild(r)}this._content.appendChild(e)}_renderPerf(){const e=[...Te.values()].reduce((i,l)=>i+l.renderCount,0),n=[...Re.values()].reduce((i,l)=>i+l.updateCount,0),a=[...Te.values()].some(i=>i.renderTimes.length>0),r=document.createElement("div");r.innerHTML=`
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
    `;const t=document.createElement("button");t.className="perf-clear-btn",t.textContent="🗑 Clear perf data",t.addEventListener("click",()=>{hr(),this._renderBody()}),r.appendChild(t);const o=[...Te.values()].sort((i,l)=>l.renderCount-i.renderCount).slice(0,10);if(o.length>0){const i=document.createElement("p");i.className="section-label",i.textContent=a?"Render counts + avg time (ms)":"Most-rendered components",r.appendChild(i);const l=document.createElement("ul");l.className="list";const u=o[0].renderCount||1;for(const c of o){const g=Math.round(c.renderCount/u*100),m=c.renderTimes.length>0?(c.renderTimes.reduce((y,S)=>y+S,0)/c.renderTimes.length).toFixed(2):null,f=c.renderTimes.length>0?Math.max(...c.renderTimes).toFixed(2):null;let d="#a6e3a1";m!==null&&(m>=16?d="#f38ba8":m>=4&&(d="#f9e2af"));const v=document.createElement("li");v.className="item",v.innerHTML=`
          <span class="item-icon">🔁</span>
          <span class="item-label">${ge(c.name)}</span>
          <span class="bar-wrap"><span class="bar" style="width:${g}%"></span></span>
          <span class="item-meta">${c.renderCount}×</span>
          ${m!==null?`<span class="item-ms" style="color:${d}" title="max: ${f}ms">⏱${m}ms</span>`:""}
        `,l.appendChild(v)}r.appendChild(l)}const s=[...Re.values()].filter(i=>i.updateCount>0).sort((i,l)=>l.updateCount-i.updateCount).slice(0,8);if(s.length>0){const i=document.createElement("p");i.className="section-label",i.textContent="Most-updated signals",r.appendChild(i);const l=document.createElement("ul");l.className="list";const u=s[0].updateCount||1;for(const c of s){const g=Math.round(c.updateCount/u*100),m=document.createElement("li");m.className="item",m.innerHTML=`
          <span class="item-icon">⚡</span>
          <span class="item-label">${ge(c.label)}</span>
          <span class="bar-wrap"><span class="bar bar--signal" style="width:${g}%"></span></span>
          <span class="item-meta">${c.updateCount}×</span>
        `,l.appendChild(m)}r.appendChild(l)}if(at.length>1){const i=document.createElement("p");i.className="section-label",i.textContent=`Render timeline (last ${at.length})`,r.appendChild(i);const l=at.slice(-60),u=Math.max(...l.map(v=>v.duration),1),c=328,g=40,m=2,f=l.map((v,y)=>{const S=m+y/(l.length-1)*(c-m*2),E=g-m-v.duration/u*(g-m*2);return`${S.toFixed(1)},${E.toFixed(1)}`}).join(" "),d=document.createElement("div");d.className="sparkline-wrap",d.innerHTML=`
        <svg viewBox="0 0 ${c} ${g}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:${g}px">
          <polyline points="${ge(f)}" fill="none" stroke="#7c3aed" stroke-width="1.5" stroke-linejoin="round"/>
          <line x1="${m}" y1="${g-m}" x2="${c-m}" y2="${g-m}" stroke="#313244" stroke-width="1"/>
        </svg>
        <div class="spark-labels">
          <span>0ms</span>
          <span>${u.toFixed(1)}ms peak</span>
        </div>
      `,r.appendChild(d)}else if(Te.size>0&&!a){const i=document.createElement("p");i.className="perf-hint",i.innerHTML="Timing data appears once <code>_devRenderStart/End</code><br>is wired in the runtime.",r.appendChild(i)}this._content.appendChild(r)}};function _r(e){const n={position:"fixed",zIndex:"2147483647",fontFamily:"monospace"};switch(e){case"tl":return{...n,top:"16px",left:"16px"};case"tr":return{...n,top:"16px",right:"16px"};case"bl":return{...n,bottom:"16px",left:"16px"};case"br":default:return{...n,bottom:"16px",right:"16px"}}}function ge(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function Er(e){if(e===void 0)return"undefined";if(e===null)return"null";try{const n=JSON.stringify(e);return n.length>80?n.slice(0,77)+"…":n}catch{return String(e)}}var Sr=`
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
`,Tr=`
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec2 uSize;
out vec2 vUv;
void main() {
  vUv = position.xy / uSize + 0.5;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`,Ar=`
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
`;function xn(e=40){const n=document.querySelector("[data-clarity-devtools]")?.shadowRoot?.querySelector('button[data-tab="3d"]');if(n){n.click();return}e>0&&requestAnimationFrame(()=>xn(e-1))}var kr=()=>typeof matchMedia=="function"&&matchMedia("(min-width: 980px)").matches;function Mr({children:e}={}){return Le(()=>{const n=me(0),a=me(0),r=me(!0),t=me(kr());let o=0;const i=ir().axis("x"),l=jt(),u={value:0},c=Ae({vertex:Tr,fragment:Ar,uniforms:{uTime:u,uInk:{value:[.72,.2,.16]},uSize:{value:[9,5]}},cull:"none"}),g=Ka(ua(l,{color:"#31465c",roughness:.06,metalness:0,opacity:.34}),{ior:1.45,thickness:.9,tint:"#eaf6ff"}),m=Kn({bloom:.7,threshold:.9,samples:0,passes:[pa({radius:.5,strength:1}),Za(),va({focus:6.5,aperture:.02})]}),f=dn(1),d=Array.from({length:7},(b,C)=>({id:C,r:f.range(.9,2.1),y:f.range(.5,2.3),phase:f.range(0,6.283),rate:f.range(.5,1.3)})),v=Math.min(globalThis.devicePixelRatio||1,1.5);function y(b){n.set(Math.max(-2.2,Math.min(2.2,Number(b)||0))),o=0}function S(){r.set(!r.get())}const E=Jt((b,C)=>{o=o*Math.pow(.2,b)+i.get()*6*b,o!==0&&n.set(Math.max(-2.2,Math.min(2.2,n.get()+o*b))),u.value=C,a.set(C)}),P=Pa({name:"sky",color:"#8fa3c8",groundColor:"#16130f",intensity:.5}),$=un({name:"oven",position:[-2.6,2.2,1.2],target:[0,1,0],width:1.4,height:1,color:"#ffb060",intensity:9}),Y=un({name:"window",position:[2.8,2.6,.6],target:[0,1,0],width:1.2,height:1.6,color:"#9fc4ff",intensity:7}),L=Ca({name:"lamp",position:[0,3.2,2.4],color:"#fff2d8",intensity:5,distance:12}),A=Ye({name:"wall",geometry:"plane",args:[9,5],position:[0,1.6,-2.2],material:c}),F=Ye({name:"floor",geometry:"ground",args:[12,8],color:"#9a9da3",roughness:.8}),Z=Ye({name:"glass",geometry:"sphere",args:[.85,5],position:Be(()=>[n.get(),1.15,.4]),material:g}),w=Ye({name:"plinth",geometry:"box",args:[.9,.3,.9],position:Be(()=>[n.get(),.15,.4]),color:"#70747c",roughness:.5}),O=En(()=>d,b=>b?.id,(b,C)=>{const I=Ye({geometry:"sphere",args:[.07,2],color:"#201c10",emissive:"#ffd890",emissiveIntensity:3.5,position:Be(()=>[Math.cos(b.get().phase+a.get()*b.get().rate)*b.get().r,b.get().y+Math.sin(a.get()*b.get().rate*1.7+b.get().phase)*.15,.6+Math.sin(b.get().phase+a.get()*b.get().rate)*b.get().r*.6])});return Rt(I)}),X=Na({name:"motes",children:{default:[O]}}),K=An(()=>r.get(),()=>{const b=Xa({name:"sparks",count:600,rate:240,lifetime:[.8,1.6],position:Be(()=>[n.get(),2.1,.4]),velocity:[0,1.2,0],velocitySpread:.6,gravity:[0,-1.5,0],size:[.06,0],color:["#ffe0a0","#ff5a10"]});return Rt(b)}),V=Oa({name:"lab",lights:l,background:"#0b0d12",dpr:v,effects:m,label:"A glass ball in front of a striped wall, lit by two area lights and a lamp",camera:{position:[0,1.6,6.2],lookAt:[0,1.2,0],fov:38,near:.3,far:40},children:{default:[P,$,Y,L,A,F,Z,w,X,K]}}),fe=document.createTextNode("Effects Lab"),H=document.createElement("h1");H.appendChild(fe);const he=document.createTextNode("A glass ball, two area lights, a lamp and a lens with glow, refraction, ambient occlusion and depth of field."),pe=document.createElement("p");pe.appendChild(he);const te=wn(()=>t.get()?"In the devtools' 3D tab, switch any effect or light off, hold the picture, compare frames and measure what each part costs on your GPU.":"Open the devtools (the round button, or Ctrl/⌘ + Shift + D) and pick the 3D tab to switch effects off, compare frames and measure their cost."),q=document.createElement("p");q.className="lab-how",q.appendChild(te);const ne=document.createTextNode("Ball"),x=document.createElement("span");x.appendChild(ne);const k=document.createElement("input");k.setAttribute("type","range"),k.setAttribute("min","-2.2"),k.setAttribute("max","2.2"),k.setAttribute("step","0.05"),$e(()=>{Ct(k,"value",n.get())}),k.setAttribute("aria-label","Move the glass ball"),k.addEventListener("input",b=>{y(b.target.value)});const R=document.createElement("label");R.className="lab-row",R.appendChild(x),R.appendChild(k);const z=document.createElement("input");z.setAttribute("type","checkbox"),$e(()=>{Ct(z,"checked",r.get())}),z.addEventListener("change",b=>{S()});const j=document.createTextNode("Sparks"),J=document.createElement("span");J.appendChild(j);const W=document.createElement("label");W.className="lab-row lab-check",W.appendChild(z),W.appendChild(J);const se=document.createTextNode("← → also move the ball · add "),le=document.createTextNode("?gpu"),h=document.createElement("code");h.appendChild(le);const _=document.createTextNode(" to the address to draw with WebGPU"),M=document.createElement("p");M.className="lab-keys",M.appendChild(se),M.appendChild(h),M.appendChild(_);const N=document.createElement("section");N.className="lab-card",N.appendChild(H),N.appendChild(pe),N.appendChild(q),N.appendChild(R),N.appendChild(W),N.appendChild(M);const p=document.createElement("div");p.className="lab-stage",p.appendChild(V),p.appendChild(N);const T=document.createElement("div");return $e(()=>_n(T,"lab"+(t.get()?" lab-wide":""))),T.appendChild(p),Sn(()=>{yr({open:t.get(),inspect:Ua}),t.get()&&xn()}),T.__clarity_ai__={component:"EffectsLab",readable:{x:()=>{const b=Ze(n.get());return Ie({type:"read",component:"EffectsLab",field:"x",value:b}),b},sparks:()=>{const b=Ze(r.get());return Ie({type:"read",component:"EffectsLab",field:"sparks",value:b}),b}},snapshot:()=>{const b={x:Ze(n.get()),sparks:Ze(r.get())};return Ie({type:"snapshot",component:"EffectsLab",value:b}),b},read(b){if(Object.prototype.hasOwnProperty.call(this.readable,b))return this.readable[b]();yn("EffectsLab",b,"read")},actionable:{place:(...b)=>(Ie({type:"act",component:"EffectsLab",action:"place",args:b}),Pt(()=>y(...b))),toggleSparks:(...b)=>(Ie({type:"act",component:"EffectsLab",action:"toggleSparks",args:b}),Pt(()=>S(...b)))},act(b,...C){if(Object.prototype.hasOwnProperty.call(this.actionable,b))return this.actionable[b](...C);throw Ie({type:"unknown_action",component:"EffectsLab",action:b}),new Error("[Clarity AI] Unknown action '"+b+"' on EffectsLab. Declared: place, toggleSparks")},params:{},batch(b){return b(this)},forbidden:[]},T},"EffectsLab")}/[?&]gpu\b/.test(location.search)&&za(Da),(document.modelContext||navigator.modelContext)&&import("./webmcp-5PTXV64N.js").then(e=>e.autoWebMCP()),Pn(Mr,document.getElementById("app"));
