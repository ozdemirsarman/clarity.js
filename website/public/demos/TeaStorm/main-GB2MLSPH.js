var xe=null,re=null,bt=0,Ut=!1,Bo=1,Ge=new Set,Ae=class{constructor(o=re){this.id=Bo++,this.parent=o,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=o?o.ctx:null,this.onError=null,o&&(o.children??(o.children=new Set)).add(this)}disposeChildren(){if(this.children){let o=[...this.children];this.children=null;for(let n=o.length-1;n>=0;n--)o[n].dispose()}if(this.disposers){let o=this.disposers;this.disposers=null;for(let n=o.length-1;n>=0;n--)try{o[n]()}catch(r){console.error("[Clarity cleanup]",r)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function Ne(e,o,n){let r=re,t=xe;re=e,xe=o;try{return n()}finally{re=r,xe=t}}function Io(e,o){for(let n=o;n;n=n.parent)if(typeof n.onError=="function"){n.onError(e);return}throw e}function Mn(e){xe&&!xe.disposed&&(e._subscribers.add(xe),xe._deps.add(e))}function En(e){for(let o of[...e._subscribers])o._mark()}function Tn(){if(bt>0||Ut)return;Ut=!0;let e=null,o=0;try{for(;Ge.size>0;){if(++o>1e5)throw Ge.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let n=[...Ge].sort((r,t)=>r.id-t.id);Ge.clear();for(let r of n)if(!r.disposed)try{r._run()}catch(t){e??(e=t)}}}finally{Ut=!1}if(e)throw e}function Mt(e){for(let o of e._deps)o._subscribers.delete(e);e._deps.clear()}function ae(e){let o=e,n=new Set,r=()=>{n.size&&(En(t),Tn())},t={get(){return Mn(t),o},set(a){return Object.is(o,a)||(o=a,r()),a},notify(){_t++,r()},_notifyQuiet:r,update(a){return t.set(a(o))},peek(){return o},subscribe(a){let i=!0;return oe(()=>{let s=t.get();if(i){i=!1;return}nt(()=>a(s))})},_type:"signal",_subscribers:n};return t}function oe(e){let o=new Ae(re);o._type="effect",o._fn=e,o._deps=new Set,o._cleanup=null,o._mark=()=>{o.disposed||Ge.add(o)},o._run=()=>{if(!o.disposed){if(o.disposeChildren(),o._cleanup){let t=o._cleanup;o._cleanup=null;try{t()}catch(a){console.error("[Clarity effect cleanup]",a)}}Mt(o);try{let t=Ne(o,o,e);typeof t=="function"&&(o._cleanup=t)}catch(t){Io(t,o.parent)}}};let n=o.dispose.bind(o);o.dispose=()=>{if(!o.disposed&&(n(),Ge.delete(o),Mt(o),o._cleanup)){let t=o._cleanup;o._cleanup=null;try{t()}catch(a){console.error("[Clarity effect cleanup]",a)}}},o._run();let r=()=>o.dispose();return r._effect=o,r}function He(e){let o,r={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){r._dirty||(r._dirty=!0,En(r))},get(){return Mn(r),r._dirty&&(Mt(r),o=Ne(re,r,e),r._dirty=!1),o},peek(){return r._dirty&&(Mt(r),o=Ne(re,r,e),r._dirty=!1),o}};return r}function qt(e){bt++;try{return e()}finally{bt--,bt===0&&Tn()}}function nt(e){let o=xe;xe=null;try{return e()}finally{xe=o}}function Et(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var _t=0;function Sn(){return re}function ot(e){return re&&(re.disposers??(re.disposers=[])).push(e),e}function jt(e){re&&(re.mounts??(re.mounts=[])).push(e)}function rt(e){if(!e||e.disposed)return;if(e.children)for(let n of[...e.children])rt(n);if(e.mounted)return;e.mounted=!0;let o=e.mounts;if(e.mounts=null,!!o)for(let n of o)try{let r=Ne(e,null,n);typeof r=="function"&&(e.disposers??(e.disposers=[])).push(r)}catch(r){console.error("[Clarity onMount]",r)}}var De=new Set;function it(){return[...De].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function An(e,o,n={}){if(!o)throw new Error("[Clarity] mount: container element not found");o.innerHTML="";let r=new Ae(null),t;try{t=Ne(r,null,()=>e(n))}catch(s){throw r.dispose(),s}if(!kn(t))return r.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let a=t.nodeType===11?[...t.childNodes]:[t];o.appendChild(t);for(let s of a)s.__clarity_ai__&&De.add(s);rt(r);for(let s of a)qo(s);let i=!1;return function(){if(!i){i=!0,r.dispose();for(let c of a)De.delete(c),jo(c),c.parentNode&&c.parentNode.removeChild(c)}}}function qo(e){if(!e)return;let o=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let n of o)if(n.__clarity_ai__&&De.add(n),typeof n.__clarity_mount__=="function"&&!n.__clarity_mounted__){n.__clarity_mounted__=!0;try{n.__clarity_mount__()}catch(r){console.error("[Clarity onMount]",r)}}}function jo(e){if(!e)return;let o=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let n of o)if(typeof n.__clarity_cleanup__=="function"&&!n.__clarity_cleaned__){n.__clarity_cleaned__=!0,De.delete(n);try{n.__clarity_cleanup__()}catch(r){console.error("[Clarity onCleanup]",r)}}}var Vo=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Go=/^(javascript|vbscript|data):/i,Ho=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function Ko(e,o){if(o==null||typeof o=="boolean"||!Vo.has(String(e).toLowerCase()))return o;let n=String(o).replace(/[\u0000-\u0020]+/g,"");return Go.test(n)&&!Ho.test(n)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):o}var wn=null;function Nn(e){wn?wn._mounts.push(e):re?jt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Vt=[],$o=new Set,Bt=!1;function _e(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(bn):Object.fromEntries(Object.entries(e).map(([o,n])=>[o,bn(n)])))}catch{return Object.freeze(e)}}function bn(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function he(e){let o=Object.freeze({...e,timestamp:Date.now()});return Vt.push(o),$o.forEach(n=>{try{n(o)}catch{}}),o}function at(e){return qt(()=>{let o=Bt;Bt=!0;try{return e()}finally{Bt=o}})}function Gt(){return[...Vt]}function Fn(){Vt.length=0}var It=class extends Error{constructor(o,n={}){super(o),this.name="ClarityAIForbiddenError",this.component=n.component,this.field=n.field,this.kind=n.kind}};function Cn(e,o,n="access"){throw he({type:"forbidden_"+n,component:e,field:o}),new It(`[Clarity AI] Forbidden: an agent attempted to ${n} '${o}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:o,kind:n})}var Xo="http://www.w3.org/2000/svg",_n="http://www.w3.org/1999/xlink";function kn(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function We(e){if(e==null||e===!1||e===!0)return null;if(kn(e))return e;if(Array.isArray(e)){let o=document.createDocumentFragment();for(let n of e.flat(1/0)){let r=We(n);r&&o.appendChild(r)}return o}return document.createTextNode(String(e))}function Ke(...e){if(e.length===1)return e[0]??null;let o=document.createDocumentFragment();for(let n of e)n&&o.appendChild(n);return o}function Rn(e){let o=document.createComment(e),n=document.createComment("/"+e),r=document.createDocumentFragment();return r.appendChild(o),r.appendChild(n),{start:o,end:n,frag:r}}function Yo(e,o){let n=o.parentNode;if(!n)return;let r=e.nextSibling;for(;r&&r!==o;){let t=r.nextSibling;n.removeChild(r),r=t}}function Qo(e,o){e&&o.parentNode&&o.parentNode.insertBefore(e,o)}function Ln(e){return!!(e&&e.isConnected)}function st(e,o){let n=new Ae(re);n.name=o;let r=Ne(n,null,e);return r&&typeof r=="object"&&r.nodeType===1&&(r.__clarity_owner__=n,r.__clarity_cleanup__=()=>n.dispose(),r.__clarity_mount__=()=>rt(n),r.__clarity_ai__&&((n.mounts??(n.mounts=[])).unshift(()=>{De.add(r)}),(n.disposers??(n.disposers=[])).push(()=>{De.delete(r)}))),r}function Zo(e,o,n="clarity:block"){let{start:r,end:t,frag:a}=Rn(n),i=re,s=null,c,f=!0;return oe(()=>{let u=e();!f&&Object.is(u,c)||(f=!1,c=u,nt(()=>{s&&(s.dispose(),s=null),Yo(r,t),s=new Ae(i);let h=We(Ne(s,null,()=>o(u)));Qo(h,t),Ln(t)&&rt(s)}))}),a}function Ht(e,o,n){return Zo(()=>!!e(),r=>r?o():n?n():null,"clarity:when")}function Tt(e,o,n,r){let{start:t,end:a,frag:i}=Rn("clarity:list"),s=new Ae(re),c=[],f=new Map,u=_t,h=v=>v.start??v.node,m=(v,g)=>{let y=a.parentNode;if(!y)return;if(!v.start){y.insertBefore(v.node,g);return}let b=v.start;for(;b;){let M=b.nextSibling;if(y.insertBefore(b,g),b===v.end)break;b=M}},l=v=>{v.owner.dispose();let g=a.parentNode;if(!v.start){v.node?.parentNode?.removeChild(v.node);return}let y=v.start;for(;y;){let b=y.nextSibling;if(y.parentNode?.removeChild(y),y===v.end)break;y=b}},d=(v,g,y)=>{let b={key:y,item:ae(v),index:ae(g),owner:new Ae(s),pos:-1};r&&r._type==="signal"&&(b.item._source=r);let M=We(Ne(b.owner,null,()=>n(b.item,b.index)));if(M||(M=document.createTextNode("")),M.nodeType===11){b.start=document.createComment("row"),b.end=document.createComment("/row");let C=document.createDocumentFragment();C.appendChild(b.start),C.appendChild(M),C.appendChild(b.end),b.frag=C}else b.node=M;return b};return oe(()=>{let v=e();v==null?v=[]:Array.isArray(v)||(v=typeof v[Symbol.iterator]=="function"?Array.from(v):[]),nt(()=>{c.forEach((E,F)=>{E.pos=F});let g=u!==_t,y=new Array(v.length),b=[];for(let E=0;E<v.length;E++){let F=v[E],S=o?o(F,E):F,k=f.get(S),D=k&&k.length?k.shift():null;D?(g&&Object.is(D.item.peek(),F)?D.item._notifyQuiet():D.item.set(F),D.index.set(E)):(D=d(F,E,S),b.push(D)),y[E]=D}for(let E of f.values())for(let F of E)l(F);let M=y.map(E=>E.pos>=0&&!b.includes(E)?E.pos:-1),C=Jo(M),N=a;for(let E=y.length-1;E>=0;E--){let F=y[E];F.frag?(a.parentNode?.insertBefore(F.frag,N),F.frag=null):C[E]||m(F,N),N=h(F)}c=y,u=_t,f=new Map;for(let E of c){let F=f.get(E.key);F?F.push(E):f.set(E.key,[E])}if(b.length&&Ln(a))for(let E of b)rt(E.owner)})}),i}function Jo(e){let o=e.length,n=new Array(o).fill(!1),r=[],t=new Array(o).fill(-1);for(let i=0;i<o;i++){let s=e[i];if(s<0)continue;let c=0,f=r.length;for(;c<f;){let u=c+f>>1;e[r[u]]<s?c=u+1:f=u}c>0&&(t[i]=r[c-1]),r[c]=i}let a=r.length?r[r.length-1]:-1;for(;a>=0;)n[a]=!0,a=t[a];return n}function ie(e){if(typeof e!="function")return We(e)??document.createTextNode("");let o=null,n=null,r=a=>{if(!n){n=a;return}let i=n[0],s=i.parentNode;if(s){let c=new Set(a);for(let f of a)s.insertBefore(f,i);for(let f of n)!c.has(f)&&f.parentNode===s&&s.removeChild(f)}n=a};if(oe(()=>{let a=e();if(a==null||typeof a!="object"){let c=a==null?"":String(a);if(o&&n&&n.length===1&&n[0]===o){o.data!==c&&(o.data=c);return}o=document.createTextNode(c),r([o]);return}let i=We(a),s=i?i.nodeType===11?[...i.childNodes]:[i]:[];s.length===0&&(s=[document.createTextNode("")]),o=null,r(s)}),n.length===1)return n[0];let t=document.createDocumentFragment();for(let a of n)t.appendChild(a);return t}function Fe(e,o,n){if(n==null||n===!1){o.startsWith("xlink:")?e.removeAttributeNS?.(_n,o.slice(6)):e.removeAttribute(o);return}let r=n===!0?"":Ko(o,String(n));o.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(_n,o,r):e.setAttribute(o,r)}function zn(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(zn).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(o=>e[o]).join(" "):String(e)}function Ce(e,o,n){let r=[zn(o),n].filter(Boolean).join(" ");e.namespaceURI===Xo||typeof e.className!="string"?e.setAttribute("class",r):e.className!==r&&(e.className=r)}var ke={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,o,n){let r=Math.sin(n/2);return e[0]=o[0]*r,e[1]=o[1]*r,e[2]=o[2]*r,e[3]=Math.cos(n/2),e},copy(e,o){return e[0]=o[0],e[1]=o[1],e[2]=o[2],e[3]=o[3],e},multiply(e,o,n){let r=o[0],t=o[1],a=o[2],i=o[3],s=n[0],c=n[1],f=n[2],u=n[3];return e[0]=r*u+i*s+t*f-a*c,e[1]=t*u+i*c+a*s-r*f,e[2]=a*u+i*f+r*c-t*s,e[3]=i*u-r*s-t*c-a*f,e},slerp(e,o,n,r){let t=n[0],a=n[1],i=n[2],s=n[3],c=o[0]*t+o[1]*a+o[2]*i+o[3]*s;c<0&&(c=-c,t=-t,a=-a,i=-i,s=-s);let f=1-r,u=r;if(c<.9995){let g=Math.acos(c),y=Math.sin(g);f=Math.sin((1-r)*g)/y,u=Math.sin(r*g)/y}let h=o[0]*f+t*u,m=o[1]*f+a*u,l=o[2]*f+i*u,d=o[3]*f+s*u,v=Math.hypot(h,m,l,d)||1;return e[0]=h/v,e[1]=m/v,e[2]=l/v,e[3]=d/v,e},look(e,o,n=[0,1,0]){let r=o[0],t=o[1],a=o[2],i=Math.hypot(r,t,a);if(i<1e-9)return e;r/=i,t/=i,a/=i;let s=n[1]*a-n[2]*t,c=n[2]*r-n[0]*a,f=n[0]*t-n[1]*r;i=Math.hypot(s,c,f),i<1e-6&&(s=1,c=0,f=0,i=1),s/=i,c/=i,f/=i;let u=t*f-a*c,h=a*s-r*f,m=r*c-t*s,l=s+h+a;if(l>0){let d=Math.sqrt(l+1)*2;e[3]=d/4,e[0]=(m-t)/d,e[1]=(r-f)/d,e[2]=(c-u)/d}else if(s>h&&s>a){let d=Math.sqrt(1+s-h-a)*2;e[3]=(m-t)/d,e[0]=d/4,e[1]=(u+c)/d,e[2]=(r+f)/d}else if(h>a){let d=Math.sqrt(1+h-s-a)*2;e[3]=(r-f)/d,e[0]=(u+c)/d,e[1]=d/4,e[2]=(t+m)/d}else{let d=Math.sqrt(1+a-s-h)*2;e[3]=(c-u)/d,e[0]=(r+f)/d,e[1]=(t+m)/d,e[2]=d/4}return e},fromEulerYXZ(e,o,n,r){let t=Math.cos(o/2),a=Math.cos(n/2),i=Math.cos(r/2),s=Math.sin(o/2),c=Math.sin(n/2),f=Math.sin(r/2);return e[0]=s*a*i+t*c*f,e[1]=t*c*i-s*a*f,e[2]=t*a*f-s*c*i,e[3]=t*a*i+s*c*f,e}},Z={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,o){return e.set(o),e},multiply(e,o,n){let r=o[0],t=o[1],a=o[2],i=o[3],s=o[4],c=o[5],f=o[6],u=o[7],h=o[8],m=o[9],l=o[10],d=o[11],v=o[12],g=o[13],y=o[14],b=o[15];for(let M=0;M<4;M++){let C=n[M*4],N=n[M*4+1],E=n[M*4+2],F=n[M*4+3];e[M*4]=r*C+s*N+h*E+v*F,e[M*4+1]=t*C+c*N+m*E+g*F,e[M*4+2]=a*C+f*N+l*E+y*F,e[M*4+3]=i*C+u*N+d*E+b*F}return e},invert(e,o){let n=o[0],r=o[1],t=o[2],a=o[3],i=o[4],s=o[5],c=o[6],f=o[7],u=o[8],h=o[9],m=o[10],l=o[11],d=o[12],v=o[13],g=o[14],y=o[15],b=n*s-r*i,M=n*c-t*i,C=n*f-a*i,N=r*c-t*s,E=r*f-a*s,F=t*f-a*c,S=u*v-h*d,k=u*g-m*d,D=u*y-l*d,x=h*g-m*v,P=h*y-l*v,V=m*y-l*g,B=b*V-M*P+C*x+N*D-E*k+F*S;return B?(B=1/B,e[0]=(s*V-c*P+f*x)*B,e[1]=(t*P-r*V-a*x)*B,e[2]=(v*F-g*E+y*N)*B,e[3]=(m*E-h*F-l*N)*B,e[4]=(c*D-i*V-f*k)*B,e[5]=(n*V-t*D+a*k)*B,e[6]=(g*C-d*F-y*M)*B,e[7]=(u*F-m*C+l*M)*B,e[8]=(i*P-s*D+f*S)*B,e[9]=(r*D-n*P-a*S)*B,e[10]=(d*E-v*C+y*b)*B,e[11]=(h*C-u*E-l*b)*B,e[12]=(s*k-i*x-c*S)*B,e[13]=(n*x-r*k+t*S)*B,e[14]=(v*M-d*N-g*b)*B,e[15]=(u*N-h*M+m*b)*B,e):Z.identity(e)},perspective(e,o,n,r,t){let a=1/Math.tan(o/2),i=1/(r-t);return e.fill(0),e[0]=a/n,e[5]=a,e[10]=(t+r)*i,e[11]=-1,e[14]=2*t*r*i,e},ortho(e,o,n,r,t,a,i){let s=1/(o-n),c=1/(r-t),f=1/(a-i);return e.fill(0),e[0]=-2*s,e[5]=-2*c,e[10]=2*f,e[12]=(o+n)*s,e[13]=(t+r)*c,e[14]=(i+a)*f,e[15]=1,e},compose(e,o,n,r){let t=n[0],a=n[1],i=n[2],s=n[3],c=t+t,f=a+a,u=i+i,h=t*c,m=t*f,l=t*u,d=a*f,v=a*u,g=i*u,y=s*c,b=s*f,M=s*u;return e[0]=(1-(d+g))*r[0],e[1]=(m+M)*r[0],e[2]=(l-b)*r[0],e[3]=0,e[4]=(m-M)*r[1],e[5]=(1-(h+g))*r[1],e[6]=(v+y)*r[1],e[7]=0,e[8]=(l+b)*r[2],e[9]=(v-y)*r[2],e[10]=(1-(h+d))*r[2],e[11]=0,e[12]=o[0],e[13]=o[1],e[14]=o[2],e[15]=1,e},lookAt(e,o,n,r=[0,1,0]){let t=o[0]-n[0],a=o[1]-n[1],i=o[2]-n[2],s=Math.hypot(t,a,i)||1;t/=s,a/=s,i/=s;let c=r[1]*i-r[2]*a,f=r[2]*t-r[0]*i,u=r[0]*a-r[1]*t;s=Math.hypot(c,f,u),s<1e-6&&(c=1,f=0,u=0,s=1),c/=s,f/=s,u/=s;let h=a*u-i*f,m=i*c-t*u,l=t*f-a*c;return e[0]=c,e[1]=f,e[2]=u,e[3]=0,e[4]=h,e[5]=m,e[6]=l,e[7]=0,e[8]=t,e[9]=a,e[10]=i,e[11]=0,e[12]=o[0],e[13]=o[1],e[14]=o[2],e[15]=1,e},transformPoint(e,o,n){let r=n[0],t=n[1],a=n[2],i=o[3]*r+o[7]*t+o[11]*a+o[15]||1;return e[0]=(o[0]*r+o[4]*t+o[8]*a+o[12])/i,e[1]=(o[1]*r+o[5]*t+o[9]*a+o[13])/i,e[2]=(o[2]*r+o[6]*t+o[10]*a+o[14])/i,e}};var Pn=`#version 300 es
`,Dn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,Kt=0,se=class{constructor({attributes:o={},index:n=null,count:r,instances:t,mode:a="triangles"}={}){this.id=++Kt,this.mode=a,this.attributes={};for(let[s,c]of Object.entries(o))this.attributes[s]={size:3,instanced:!1,dynamic:!1,version:1,...c};this.index=n?{data:n,version:1}:null;let i=Object.values(this.attributes).find(s=>!s.instanced);this.count=r??(n?n.length:i?i.data.length/i.size:0),this.instances=t,this._gpu=null}touch(o){return this.attributes[o].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function ce({vertex:e,fragment:o,uniforms:n={},defines:r={},blend:t=null,depthTest:a=!0,depthWrite:i=!0,cull:s="back",polygonOffset:c=null,colorWrite:f=!0}){return{id:++Kt,vertex:e,fragment:o,uniforms:n,defines:r,blend:t,depthTest:a,depthWrite:i,cull:s,polygonOffset:c,colorWrite:f,_key:null}}var St=class{constructor({width:o,height:n=o,depth:r=0,data:t,format:a=r?"r8":"rgba8",filter:i="linear",wrap:s=r?"repeat":"clamp",mipmap:c=!1}){this.width=o,this.height=n,this.depth=r,this.data=t,this.format=a,this.filter=i,this.wrap=s,this.mipmap=c,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},J=class{constructor(o=null,n=null){this.geometry=o,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.skin=null,this.world=Z.create(),this._local=Z.create(),this._q=ke.create()}add(...o){for(let n of o)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(o){let n=this.children.indexOf(o);return n>=0&&(this.children.splice(n,1),o.parent=null),this}updateWorld(o){Z.compose(this._local,this.position,this.quaternion||ke.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),o?Z.multiply(this.world,o,this._local):this.world.set(this._local);for(let n of this.children)n.updateWorld(this.world)}},Oe=class{constructor(){this.projection=Z.create(),this.world=Z.create(),this.view=Z.create(),this.viewProjection=Z.create(),this.inverseProjection=Z.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(o=this.fov,n=this.aspect,r=this.near,t=this.far){return this.fov=o,this.aspect=n,this.near=r,this.far=t,this.isOrtho=!1,Z.perspective(this.projection,o*Math.PI/180,n,r,t),this._sync()}ortho(o,n,r,t,a,i){return this.isOrtho=!0,this.near=a,this.far=i,Z.ortho(this.projection,o,n,r,t,a,i),this._sync()}place(o,n,r){return this.position[0]=o[0],this.position[1]=o[1],this.position[2]=o[2],Z.lookAt(this.world,o,n,r),this._sync()}shift(o,n,r){return this.position[0]+=o,this.position[1]+=n,this.position[2]+=r,this.world[12]+=o,this.world[13]+=n,this.world[14]+=r,this._sync()}_sync(){return Z.invert(this.view,this.world),Z.multiply(this.viewProjection,this.projection,this.view),Z.invert(this.inverseProjection,this.projection),this}project(o,n=[0,0,0]){return Z.transformPoint(n,this.viewProjection,o)}ray(o,n,r=[0,0,0],t=[0,0,0]){let a=Z.invert(Wn,this.viewProjection),i=Z.transformPoint(On,a,[o,n,-1]),s=Z.transformPoint(Un,a,[o,n,1]),c=s[0]-i[0],f=s[1]-i[1],u=s[2]-i[2],h=Math.hypot(c,f,u)||1;return r[0]=i[0],r[1]=i[1],r[2]=i[2],t[0]=c/h,t[1]=f/h,t[2]=u/h,{origin:r,direction:t}}toGround(o,n,r=0,t=[0,0,0]){let a=Z.invert(Wn,this.viewProjection),i=Z.transformPoint(On,a,[o,n,-1]),s=Z.transformPoint(Un,a,[o,n,1]),c=s[1]-i[1];if(Math.abs(c)<1e-9)return null;let f=(r-i[1])/c;return f<0?null:(t[0]=i[0]+(s[0]-i[0])*f,t[1]=r,t[2]=i[2]+(s[2]-i[2])*f,t)}},Wn=Z.create(),On=[0,0,0],Un=[0,0,0],er=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function $t(e,{alpha:o=!1,antialias:n=!1,preserveDrawingBuffer:r=!1}={}){let t=e.getContext("webgl2",{alpha:o,antialias:n,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:r,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");let a=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),i=er(t),s=new Map,c={calls:0,triangles:0,programs:0,frames:0},f=null,u=e.width,h=e.height,m=null,l=!1;e.addEventListener("webglcontextlost",p=>{p.preventDefault(),l=!0}),t.pixelStorei(t.UNPACK_ALIGNMENT,1);function d(p,_,w){let L=t.createShader(p);if(t.shaderSource(L,_),t.compileShader(L),!t.getShaderParameter(L,t.COMPILE_STATUS)){let R=t.getShaderInfoLog(L)||"",q=+(R.match(/ERROR: \d+:(\d+)/)||[])[1],U=_.split(`
`),W=q?U.slice(Math.max(0,q-3),q+2).map((G,H)=>`${Math.max(1,q-2)+H}: ${G}`).join(`
`):"";throw t.deleteShader(L),new Error(`[clarity-gl] ${w} shader did not compile
${R}
${W}`)}return L}function v(p){p._key||(p._key=Object.entries(p.defines).map(([W,G])=>`#define ${W} ${G}
`).join("")+"\0"+p.vertex+"\0"+p.fragment);let _=s.get(p._key);if(_)return _;let w=Object.entries(p.defines).map(([W,G])=>`#define ${W} ${G}
`).join(""),L=d(t.VERTEX_SHADER,Pn+w+Dn+p.vertex,"vertex"),R=d(t.FRAGMENT_SHADER,Pn+w+Dn+p.fragment,"fragment"),q=t.createProgram();if(t.attachShader(q,L),t.attachShader(q,R),t.linkProgram(q),t.deleteShader(L),t.deleteShader(R),!t.getProgramParameter(q,t.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+t.getProgramInfoLog(q));_={id:++Kt,handle:q,uniforms:[],attributes:[],builtin:{}};let U=0;for(let W=0,G=t.getProgramParameter(q,t.ACTIVE_UNIFORMS);W<G;W++){let H=t.getActiveUniform(q,W),$=H.name.replace(/\[0\]$/,""),A=t.getUniformLocation(q,H.name),j=H.type,X,te=null;if(j===t.SAMPLER_2D||j===t.SAMPLER_2D_SHADOW||j===t.SAMPLER_3D||j===t.SAMPLER_CUBE)te={unit:U++,target:j===t.SAMPLER_3D?t.TEXTURE_3D:j===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(j===t.FLOAT)X=H.size>1?ne=>t.uniform1fv(A,ne):ne=>t.uniform1f(A,ne);else if(j===t.FLOAT_VEC2)X=ne=>t.uniform2fv(A,ne);else if(j===t.FLOAT_VEC3)X=ne=>t.uniform3fv(A,ne);else if(j===t.FLOAT_VEC4)X=ne=>t.uniform4fv(A,ne);else if(j===t.FLOAT_MAT4)X=ne=>t.uniformMatrix4fv(A,!1,ne);else if(j===t.FLOAT_MAT3)X=ne=>t.uniformMatrix3fv(A,!1,ne);else if(j===t.INT||j===t.BOOL)X=ne=>t.uniform1i(A,ne);else if(j===t.INT_VEC2)X=ne=>t.uniform2iv(A,ne);else continue;let Pe={name:$,loc:A,set:X,sampler:te};$==="modelMatrix"||$==="viewMatrix"||$==="projectionMatrix"||$==="cameraPosition"||$==="tBones"?_.builtin[$]=Pe:_.uniforms.push(Pe)}for(let W=0,G=t.getProgramParameter(q,t.ACTIVE_ATTRIBUTES);W<G;W++){let H=t.getActiveAttrib(q,W);H.name.startsWith("gl_")||_.attributes.push({name:H.name,loc:t.getAttribLocation(q,H.name),columns:H.type===t.FLOAT_MAT4?4:1})}return s.set(p._key,_),c.programs++,_}function g(p){if(p._gpu&&p._gpu.gl===t)return p._gpu;let _=new Map,w=new Map,L=null,R=0,q=0;return p._gpu={vaos:w,gl:t,buffer(U){let W=p.attributes[U],G=_.get(U);return G||(G={handle:t.createBuffer(),version:0},_.set(U,G)),G.version!==W.version&&(t.bindBuffer(t.ARRAY_BUFFER,G.handle),G.version===0||G.bytes!==W.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,W.data,W.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),G.bytes=W.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,W.data),G.version=W.version),G.handle},index(){return p.index?(L||(L=t.createBuffer()),R!==p.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L),t.bufferData(t.ELEMENT_ARRAY_BUFFER,p.index.data,t.STATIC_DRAW),R=p.index.version,q=p.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),q):0},get indexBuf(){return L},free(){for(let U of _.values())t.deleteBuffer(U.handle);for(let U of w.values())t.deleteVertexArray(U);L&&t.deleteBuffer(L)}}}function y(p,_){let w=g(p),L=w.vaos.get(_.id),R=!L;R&&(L=t.createVertexArray(),w.vaos.set(_.id,L)),t.bindVertexArray(L);for(let U of _.attributes){let W=p.attributes[U.name];if(!W){if(U.columns===4)for(let A=0;A<4;A++)t.vertexAttrib4f(U.loc+A,A===0?1:0,A===1?1:0,A===2?1:0,A===3?1:0);else{let A=U.name==="color"||U.name==="instanceColor"?1:0;t.vertexAttrib4f(U.loc,A,A,A,U.name==="skinWeight"?0:1)}continue}let G=w.buffer(U.name);if(!R)continue;t.bindBuffer(t.ARRAY_BUFFER,G);let H=W.size/U.columns,$=U.columns>1?W.size*4:0;for(let A=0;A<U.columns;A++)t.enableVertexAttribArray(U.loc+A),t.vertexAttribPointer(U.loc+A,H,t.FLOAT,!1,$,A*H*4),t.vertexAttribDivisor(U.loc+A,W.instanced?1:0)}let q=w.index();return R&&p.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,w.indexBuf),q}let b=(p,_,w,L)=>{let R=_==="nearest"?t.NEAREST:t.LINEAR,q=w==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;t.texParameteri(p,t.TEXTURE_MIN_FILTER,L?t.LINEAR_MIPMAP_LINEAR:R),t.texParameteri(p,t.TEXTURE_MAG_FILTER,R),t.texParameteri(p,t.TEXTURE_WRAP_S,q),t.texParameteri(p,t.TEXTURE_WRAP_T,q),p===t.TEXTURE_3D&&t.texParameteri(p,t.TEXTURE_WRAP_R,q)};function M({width:p,height:_,data:w=null,format:L="rgba8",filter:R="linear",wrap:q="clamp",compare:U=!1,mipmap:W=!1}){let[G,H,$]=i[L],A=t.createTexture();return t.bindTexture(t.TEXTURE_2D,A),t.texImage2D(t.TEXTURE_2D,0,G,p,_,0,H,$,w),W&&t.generateMipmap(t.TEXTURE_2D),b(t.TEXTURE_2D,L==="depth"&&!U?"nearest":R,q,W),U&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL)),{tex:A,target:t.TEXTURE_2D,width:p,height:_,update(j){t.bindTexture(t.TEXTURE_2D,A),t.texSubImage2D(t.TEXTURE_2D,0,0,0,p,_,H,$,j),W&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(A)}}}function C({size:p,data:_,filter:w="linear",wrap:L="repeat"}){let R=t.createTexture();return t.bindTexture(t.TEXTURE_3D,R),t.texImage3D(t.TEXTURE_3D,0,t.R8,p,p,p,0,t.RED,t.UNSIGNED_BYTE,_),b(t.TEXTURE_3D,w,L),{tex:R,target:t.TEXTURE_3D,width:p,height:p,update(q){t.bindTexture(t.TEXTURE_3D,R),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,p,p,p,t.RED,t.UNSIGNED_BYTE,q)},dispose(){t.deleteTexture(R)}}}function N(p){let _=p._gpu;return!_||_.gl!==t?(_=p._gpu=p.depth?C({size:p.width,data:p.data,filter:p.filter,wrap:p.wrap}):M(p),_.version=p.version,_.gl=t):_.version!==p.version&&(_.update(p.data),_.version=p.version),_}function E(p,_,{format:w="rgba16f",depth:L=!1,samples:R=0,filter:q="linear",wrap:U="clamp"}={}){p=Math.max(1,p|0),_=Math.max(1,_|0),w==="rgba16f"&&!a&&(w="rgba8");let W=L==="shadow",G=t.createFramebuffer(),H={width:p,height:_,texture:null,depthTexture:null,fbo:G,draw:G,dirty:!1,dispose(){$.forEach(A=>A())}},$=[()=>t.deleteFramebuffer(G)];if(t.bindFramebuffer(t.FRAMEBUFFER,G),W?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):(H.texture=M({width:p,height:_,format:w,filter:q,wrap:U}),$.push(H.texture.dispose),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,H.texture.tex,0)),L==="texture"||W)H.depthTexture=M({width:p,height:_,format:"depth",compare:W,filter:W?"linear":"nearest"}),$.push(H.depthTexture.dispose),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,H.depthTexture.tex,0);else if(L){let A=t.createRenderbuffer();$.push(()=>t.deleteRenderbuffer(A)),t.bindRenderbuffer(t.RENDERBUFFER,A),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,p,_),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,A)}if(R>0&&!W){let A=t.createFramebuffer(),j=t.createRenderbuffer(),X=Math.min(R,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,A),t.bindRenderbuffer(t.RENDERBUFFER,j),t.renderbufferStorageMultisample(t.RENDERBUFFER,X,i[w][0],p,_),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,j);let te=null;L&&(te=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,te),t.renderbufferStorageMultisample(t.RENDERBUFFER,X,t.DEPTH_COMPONENT24,p,_),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,te)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(H.draw=A,H.resolveBits=t.COLOR_BUFFER_BIT|(L==="texture"?t.DEPTH_BUFFER_BIT:0),$.push(()=>{t.deleteFramebuffer(A),t.deleteRenderbuffer(j),te&&t.deleteRenderbuffer(te)})):(t.deleteFramebuffer(A),t.deleteRenderbuffer(j),te&&t.deleteRenderbuffer(te))}return t.bindFramebuffer(t.FRAMEBUFFER,f?f.draw:null),H}function F(p){!p||p.draw===p.fbo||!p.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,p.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,p.fbo),t.blitFramebuffer(0,0,p.width,p.height,0,0,p.width,p.height,p.resolveBits,t.NEAREST),p.dirty=!1)}function S(p=null){p!==f&&F(f),f=p,t.bindFramebuffer(t.FRAMEBUFFER,p?p.draw:null),t.viewport(0,0,p?p.width:u,p?p.height:h),p&&(p.dirty=!0)}function k(p=0,_=0,w=0,L=1,R=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(p,_,w,L),t.clear(t.COLOR_BUFFER_BIT|(R?t.DEPTH_BUFFER_BIT:0)),D.depthWrite=!0,D.colorWrite=!0}let D={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function x(p){D.blend!==p.blend&&(D.blend=p.blend,p.blend?(t.enable(t.BLEND),p.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),D.depthTest!==p.depthTest&&(D.depthTest=p.depthTest,p.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL)),D.depthWrite!==p.depthWrite&&(D.depthWrite=p.depthWrite,t.depthMask(p.depthWrite)),D.colorWrite!==p.colorWrite&&(D.colorWrite=p.colorWrite,t.colorMask(p.colorWrite,p.colorWrite,p.colorWrite,p.colorWrite)),D.cull!==p.cull&&(D.cull=p.cull,p.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(p.cull==="front"?t.FRONT:t.BACK)));let _=p.polygonOffset;D.offset!==_&&(D.offset=_,_?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(_[0],_[1])):t.disable(t.POLYGON_OFFSET_FILL))}function P(p,_){for(let w of p.uniforms){let L=_[w.name];if(!L)continue;let R=L.value;w.sampler?(t.activeTexture(t.TEXTURE0+w.sampler.unit),t.bindTexture(w.sampler.target,R?R.tex||N(R).tex:null),t.uniform1i(w.loc,w.sampler.unit)):R!=null&&w.set(R)}}function V(p,_){let w=y(p,_),L=p.count,R=p.mode==="lines"?t.LINES:p.mode==="points"?t.POINTS:t.TRIANGLES;if(p.instances!==void 0){if(p.instances<=0)return;p.index?t.drawElementsInstanced(R,L,w,0,p.instances):t.drawArraysInstanced(R,0,L,p.instances),R===t.TRIANGLES&&(c.triangles+=L/3*p.instances)}else p.index?t.drawElements(R,L,w,0):t.drawArrays(R,0,L),R===t.TRIANGLES&&(c.triangles+=L/3);c.calls++}let B=null,z=0;function O(p,_){_&&_._stamp!==z&&(_._stamp=z,_.update()),B??(B=new St({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+p.sampler.unit),t.bindTexture(t.TEXTURE_2D,N(_?_.texture:B).tex),t.uniform1i(p.loc,p.sampler.unit)}let K=[];function le(p){if(p.visible){p.geometry&&p.material&&K.push(p);for(let _ of p.children)le(_)}}function Y(p,_,{override:w=null,layers:L=1}={}){if(!l){p.updateWorld(null),z++,K.length=0,le(p),K.sort((R,q)=>!!R.material.blend-!!q.material.blend||R.order-q.order);for(let R of K){if(!(R.layers&L))continue;let q=w||R.material,U=v(q);m!==U&&(t.useProgram(U.handle),m=U),x(q);let W=U.builtin;W.modelMatrix&&W.modelMatrix.set(R.world),W.viewMatrix&&W.viewMatrix.set(_.view),W.projectionMatrix&&W.projectionMatrix.set(_.projection),W.cameraPosition&&W.cameraPosition.set(_.position),W.tBones&&O(W.tBones,R.skin),P(U,q.uniforms),V(R.geometry,U)}t.bindVertexArray(null)}}function I(p,_){if(l)return;let w=v(_);m!==w&&(t.useProgram(w.handle),m=w),x(_),w.builtin.tBones&&O(w.builtin.tBones,null),P(w,_.uniforms),V(p,w),t.bindVertexArray(null)}return{gl:t,canvas:e,stats:c,texture:M,texture3D:C,target:E,setTarget:S,clear:k,render:Y,draw:I,program:v,get lost(){return l},setSize(p,_){u=e.width=Math.max(1,Math.round(p)),h=e.height=Math.max(1,Math.round(_)),f||t.viewport(0,0,u,h)},get width(){return u},get height(){return h},dispose(){for(let p of s.values())t.deleteProgram(p.handle);s.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function Xt(e,o,n){let r=e/2,t=o/2,a=n/2,i=[],s=(c,f,u,h)=>i.push(...c,...f,...u,...c,...u,...h);return s([-r,-t,a],[r,-t,a],[r,t,a],[-r,t,a]),s([r,-t,-a],[-r,-t,-a],[-r,t,-a],[r,t,-a]),s([r,-t,a],[r,-t,-a],[r,t,-a],[r,t,a]),s([-r,-t,-a],[-r,-t,a],[-r,t,a],[-r,t,-a]),s([-r,t,a],[r,t,a],[r,t,-a],[-r,t,-a]),s([-r,-t,-a],[r,-t,-a],[r,-t,a],[-r,-t,a]),i}function Yt(e,o,n=10,{top:r=e,open:t=!1}={}){let a=o/2,i=[];for(let s=0;s<n;s++){let c=s/n*Math.PI*2,f=(s+1)/n*Math.PI*2,u=Math.sin(c),h=Math.cos(c),m=Math.sin(f),l=Math.cos(f),d=u*e,v=h*e,g=m*e,y=l*e,b=u*r,M=h*r,C=m*r,N=l*r;e>0&&i.push(d,-a,v,g,-a,y,C,a,N),r>0&&i.push(d,-a,v,C,a,N,b,a,M),!t&&(r>0&&i.push(0,a,0,b,a,M,C,a,N),e>0&&i.push(0,-a,0,g,-a,y,d,-a,v))}return i}function Qt(e=1,o=2){let n=(1+Math.sqrt(5))/2,r=[],t=o+1,a=[[-1,n,0],[1,n,0],[-1,-n,0],[1,-n,0],[0,-1,n],[0,1,n],[0,-1,-n],[0,1,-n],[n,0,-1],[n,0,1],[-n,0,-1],[-n,0,1]],i=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],s=(f,u,h)=>[f[0]+(u[0]-f[0])*h,f[1]+(u[1]-f[1])*h,f[2]+(u[2]-f[2])*h],c=f=>{let u=e/Math.hypot(f[0],f[1],f[2]);r.push(f[0]*u,f[1]*u,f[2]*u)};for(let f=0;f<i.length;f+=3){let u=a[i[f]],h=a[i[f+1]],m=a[i[f+2]],l=[];for(let d=0;d<=t;d++){let v=s(u,m,d/t),g=s(h,m,d/t),y=t-d,b=[];for(let M=0;M<=y;M++)b.push(y===0?v:s(v,g,M/y));l.push(b)}for(let d=0;d<t;d++)for(let v=0;v<2*(t-d)-1;v++){let g=v>>1;v%2===0?(c(l[d][g+1]),c(l[d+1][g]),c(l[d][g])):(c(l[d][g+1]),c(l[d+1][g+1]),c(l[d+1][g]))}}return r}function ct(e,o=16){let n=[];for(let r=0;r<o;r++){let t=r/o*Math.PI*2,a=(r+1)/o*Math.PI*2,i=Math.sin(t),s=Math.cos(t),c=Math.sin(a),f=Math.cos(a);for(let u=0;u<e.length-1;u++){let[h,m]=e[u],[l,d]=e[u+1];h>0&&n.push(i*h,m,s*h,c*h,m,f*h,c*l,d,f*l),l>0&&n.push(i*h,m,s*h,c*l,d,f*l,i*l,d,s*l)}}return n}function Zt(e,o){let n=e/2,r=o/2;return[-n,-r,0,n,-r,0,n,r,0,-n,-r,0,n,r,0,-n,r,0]}function Jt(e,o=e){let n=e/2,r=o/2;return[-n,0,r,n,0,r,n,0,-r,-n,0,r,n,0,-r,-n,0,-r]}function en(e,o,n,r){for(let t=0;t<e.length;t+=3)e[t]+=o,e[t+1]+=n,e[t+2]+=r;return e}function tn(e,o,n=o,r=o){for(let t=0;t<e.length;t+=3)e[t]*=o,e[t+1]*=n,e[t+2]*=r;return e}function nn(e,o){let n=Math.cos(o),r=Math.sin(o);for(let t=0;t<e.length;t+=3){let a=e[t+1],i=e[t+2];e[t+1]=a*n-i*r,e[t+2]=a*r+i*n}return e}function on(e,o=0){let n=e.length/3,r=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let s=0;s<e.length;s+=9){let c=e[s+3]-e[s],f=e[s+4]-e[s+1],u=e[s+5]-e[s+2],h=e[s+6]-e[s],m=e[s+7]-e[s+1],l=e[s+8]-e[s+2];t[s/3]=f*l-u*m,t[s/3+1]=u*h-c*l,t[s/3+2]=c*m-f*h}if(o<=0){for(let s=0;s<n;s++){let c=Math.floor(s/3)*3,f=Math.hypot(t[c],t[c+1],t[c+2])||1;r[s*3]=t[c]/f,r[s*3+1]=t[c+1]/f,r[s*3+2]=t[c+2]/f}return r}let a=Math.cos(o*Math.PI/180),i=new Map;for(let s=0;s<n;s++){let c=Math.round(e[s*3]*1e4)+","+Math.round(e[s*3+1]*1e4)+","+Math.round(e[s*3+2]*1e4),f=i.get(c);f?f.push(s):i.set(c,[s])}for(let s of i.values())for(let c of s){let f=Math.floor(c/3)*3,u=Math.hypot(t[f],t[f+1],t[f+2])||1,h=0,m=0,l=0;for(let v of s){let g=Math.floor(v/3)*3,y=Math.hypot(t[g],t[g+1],t[g+2]);y>0&&(t[f]*t[g]+t[f+1]*t[g+1]+t[f+2]*t[g+2])/(u*y)>=a&&(h+=t[g],m+=t[g+1],l+=t[g+2])}let d=Math.hypot(h,m,l)||1;r[c*3]=h/d,r[c*3+1]=m/d,r[c*3+2]=l/d}return r}var tr=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Bn=null,nr=()=>Bn||(Bn=new se({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}})),lt={aces:`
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
`};function $e(e,o={},{defines:n={},blend:r=null}={}){let t=ce({vertex:tr,fragment:e,uniforms:o,defines:n,blend:r,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:o,render(a,i=null){a.setTarget(i),a.draw(nr(),t)}}}var or=`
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
`,rr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uSpread;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0;
  s += (texture(tLow, vUv + vec2(t.x, 0.0)).rgb + texture(tLow, vUv - vec2(t.x, 0.0)).rgb + texture(tLow, vUv + vec2(0.0, t.y)).rgb + texture(tLow, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tLow, vUv + t).rgb + texture(tLow, vUv - t).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb + texture(tLow, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(s / 16.0 * uSpread + texture(tHigh, vUv).rgb, 1.0);
}
`;function rn(e,{levels:o=5,threshold:n=1,knee:r=.5,spread:t=1}={}){let a=$e(or,{tSrc:{value:null},uTexel:{value:[0,0]},uThreshold:{value:n},uKnee:{value:r},uFirst:{value:0}}),i=$e(rr,{tLow:{value:null},tHigh:{value:null},uTexel:{value:[0,0]},uSpread:{value:t}}),s=[],c=[],f=1,u=1,h=()=>{for(let m of[...s,...c])m.dispose();s=[],c=[]};return{uniforms:{threshold:a.uniforms.uThreshold,knee:a.uniforms.uKnee,spread:i.uniforms.uSpread},setSize(m,l){h(),f=m,u=l;for(let d=0;d<o;d++){let v=Math.max(2,m>>d+1),g=Math.max(2,l>>d+1);s.push(e.target(v,g)),d<o-1&&c.push(e.target(v,g))}},render(m){if(!s.length)return m;for(let d=0;d<s.length;d++){let v=d===0?f:s[d-1].width,g=d===0?u:s[d-1].height;a.uniforms.tSrc.value=d===0?m:s[d-1].texture,a.uniforms.uTexel.value=[1/v,1/g],a.uniforms.uFirst.value=d===0?1:0,a.render(e,s[d])}let l=s[s.length-1];for(let d=s.length-2;d>=0;d--)i.uniforms.tLow.value=l.texture,i.uniforms.tHigh.value=s[d].texture,i.uniforms.uTexel.value=[1/l.width,1/l.height],i.render(e,c[d]),l=c[d];return l.texture},dispose(){h()}}}function an(e,o,n,r,t={},a={}){let i=e.target(o,n,a),s=e.target(o,n,a),c=$e(r,{tPrev:{value:null},uTexel:{value:[1/o,1/n]},...t}),f={value:i.texture};return{uniforms:c.uniforms,uniform:f,get texture(){return i.texture},step(){c.uniforms.tPrev.value=i.texture,c.render(e,s);let u=i;i=s,s=u,f.value=i.texture},clear(){for(let u of[i,s])e.setTarget(u),e.clear(0,0,0,0)},dispose(){i.dispose(),s.dispose()}}}function sn({fps:e=45,min:o=.6,step:n=.86,settle:r=1.5}={}){let t=.016666666666666666,a=r*1.5,i=0,s={scale:1,tick(c){return!(c>0)||c>.25?!1:(t+=(c-t)*.06,a>0?(a-=c,!1):(i=t>1/e?i+c:0,i<.6||s.scale<=o?!1:(s.scale=Math.max(o,s.scale*n),i=0,a=r,t=1/60,!0)))}};return s}var Xe=4;function At(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let o=e;if(typeof e=="string"){let n=e.replace("#","");n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]),o=parseInt(n,16)}return o=Number(o)||0,[(o>>16&255)/255,(o>>8&255)/255,(o&255)/255]}function Ue(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:At(e).map(o=>o<=.04045?o/12.92:Math.pow((o+.055)/1.055,2.4))}function ir(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(o=>o<=.0031308?o*12.92:1.055*Math.pow(o,1/2.4)-.055):At(e)}function In(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:Z.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(Xe*4)},uPointLight:{value:new Float32Array(Xe*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},o=null,n=[0,0,0],r=[0,0,0],t=[0,0,0],a=null,i=null,s=[5,10,5],c=[0,0,0],f=()=>{for(let h=0;h<3;h++)e.uSkyLight.value[h]=r[h]+n[h],e.uGroundLight.value[h]=t[h]+n[h]},u={uniforms:e,sky(h="#ffffff",m="#000000",l=1){return r=Ue(h).map(d=>d*l),t=Ue(m).map(d=>d*l),f(),u},ambient(h="#ffffff",m=0){return n=Ue(h).map(l=>l*m),f(),u},sun(h=[5,10,5],m="#ffffff",l=1,d=[0,0,0]){let v=[h[0]-d[0],h[1]-d[1],h[2]-d[2]],g=Math.hypot(v[0],v[1],v[2])||1,y=Ue(m);return e.uSunDir.value=[v[0]/g,v[1]/g,v[2]/g],e.uSunLight.value=[y[0]*l,y[1]*l,y[2]*l],s=[h[0],h[1],h[2]],c=[d[0],d[1],d[2]],u},point(h,m,l="#ffffff",d=1,v=0,g=2){if(h<0||h>=Xe)return u;let y=Ue(l);return e.uPointPos.value.set([m[0],m[1],m[2],v],h*4),e.uPointLight.value.set([y[0]*d,y[1]*d,y[2]*d,g],h*4),u},fog(h,{near:m=0,far:l=0,density:d=0}={}){return o=h??null,e.uFog.value=h==null?[0,0,0]:[m,l,d],u.toScreen(e.uScreen.value>.5)},castShadows(h,m,{size:l=1024,extent:d=10,near:v=.5,far:g=200,layers:y=2,bias:b=.04}={}){(!a||a.size!==l||a.gl!==h.gl)&&(a?.target.dispose(),a={size:l,gl:h.gl,target:h.target(l,l,{depth:"shadow"}),camera:new Oe,depth:cr()});let M=e.uSunDir.value,C=a.camera,N=Math.hypot(s[0]-c[0],s[1]-c[1],s[2]-c[2])||20;return C.ortho(-d,d,-d,d,v,g),C.place([c[0]+M[0]*N,c[1]+M[1]*N,c[2]+M[2]*N],c,Math.abs(M[1])>.99?[0,0,1]:[0,1,0]),h.setTarget(a.target),h.clear(0,0,0,0),h.render(m,C,{override:a.depth,layers:y}),e.uSunVP.value.set(C.viewProjection),e.tSunShadow.value=a.target.depthTexture,e.uSunShadow.value=[1,1/l,b],u},noShadows(h){return(!i||i.gl!==h.gl)&&(i={gl:h.gl,tex:h.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=i.tex,e.uSunShadow.value=[0,0,0],u},dispose(){a?.target.dispose(),i?.tex.dispose(),a=i=null},toScreen(h){return e.uScreen.value=h?1:0,o!=null&&(e.uFogColor.value=h?ir(o):Ue(o)),u}};return u}var ar=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,sr=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${ar}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;var cr=()=>ce({vertex:sr,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var lr=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var ur=.1,pe=[],Nt=new Set,Be=ae(!1),Ft=null,ut=0,ft=0,cn=1,fn=!1;function ln(e){if(!pe.length)return;let o=pe.slice();qt(()=>{for(let n of o)if(!n.dead)try{n.fn(e,ft)}catch(r){console.error("[Clarity frame]",r)}})}function un(e,o){for(let n of[...Nt])try{n.render(e,o)}catch(r){console.error("[Clarity renderer]",r)}}function fr(){if(fn||pe.length&&!Be.peek())return!0;for(let e of Nt)if(e.needsFrame&&e.needsFrame())return!0;return!1}function dt(){Ft==null&&(Ft=lr(dr))}function dr(e){Ft=null;let o=ut?Math.max(0,(e-ut)/1e3):0;ut=e,fn=!1;let n=Be.peek(),r=n?0:Math.min(o,ur)*cn;n||(ft+=r,ln(r)),un(r,!n&&pe.length>0),fr()?dt():ut=0}function dn(e,o={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let n={fn:e,priority:Number(o.priority)||0,dead:!1},r=pe.findIndex(a=>a.priority>n.priority);r<0&&(r=pe.length),pe.splice(r,0,n);let t=()=>{if(n.dead)return;n.dead=!0;let a=pe.indexOf(n);a>=0&&pe.splice(a,1)};return Sn()&&ot(t),dt(),t}var ye={get paused(){return Be.get()},pause(){Be.set(!0)},resume(){Be.peek()&&(Be.set(!1),ut=0,dt())},toggle(){Be.peek()?ye.resume():ye.pause()},get timeScale(){return cn},set timeScale(e){let o=Number(e);cn=Number.isFinite(o)&&o>=0?o:1},get elapsed(){return ft},get running(){return Ft!=null},get callbacks(){return pe.length},step(e=1/60){let o=Math.max(0,Number(e)||0);ft+=o,ln(o),un(o,pe.length>0)},advance(e,o=1/60){let n=Math.max(1e-4,Number(o)||.016666666666666666),r=Math.max(0,Number(e)||0),t=0;for(;r>1e-9&&t<1e6;){let a=Math.min(n,r);ft+=a,ln(a),r-=a,t++}return un(0,pe.length>0),t},request(){fn=!0,dt()}};function qn(e){return Nt.add(e),dt(),()=>{Nt.delete(e)}}var hn="clarity-gl",Vn=2,hr=e=>Et(e)||typeof e=="function",we=e=>Et(e)?e.get():typeof e=="function"?e():e;function ht(e,o,n){o!==void 0&&(hr(o)?oe(()=>{let r=we(o);nt(()=>n(r)),e.__glctx?.invalidate()}):n(o))}function pn(e){return Et(e)&&(e=e.peek()),typeof e=="function"?e:null}function pr(e){let o=e.parentElement;for(;o&&!o.__glnode;)o=o.parentElement;return o}function mr(e){let o=e.__glnode;if(!o||e.__glkind==="scene")return;let n=pr(e);if(!n){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}o.parent!==n.__glnode&&n.__glnode.add(o),e.__glparent=n.__glnode,e.__glctx=n.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function vr(e){let o=e.__glnode;!o||e.__glkind==="scene"||(e.__glparent&&o.parent===e.__glparent&&e.__glparent.remove(o),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var jn=!1;function Gn(e,o){!jn&&typeof customElements<"u"&&(customElements.get(hn)||customElements.define(hn,class extends HTMLElement{connectedCallback(){mr(this)}disconnectedCallback(){vr(this)}}),jn=!0);let n=document.createElement(hn);return n.setAttribute("data-kind",e),n.style.display="none",n.__glnode=o,n.__glkind=e,n}function Hn(e,o){let n=o==null?[]:Array.isArray(o)?o:typeof o=="object"&&"default"in o&&!o.nodeType?o.default:[o],r=We(n);r&&e.appendChild(r)}function mn(e={}){return st(()=>{let o=document.createElement("div");o.className="clarity-scene"+(e.class?" "+we(e.class):""),o.style.position="relative",o.style.width="100%",o.style.height="100%",o.style.overflow="hidden";let n=document.createElement("canvas");n.style.display="block",n.style.width="100%",n.style.height="100%",n.style.outline="none",o.appendChild(n);let r=new Oe,t=we(e.camera)||{};r.perspective(t.fov??50,1,t.near??.1,t.far??1e3);let a=e.root||new J,i=we(e.lights)||In(),s=null,c=null,f=!1,u=!0,h=0,m=null,l=null,d=[0,0,0],v=!1,g=new Set,y={canvas:n,el:o,camera:r,scene:a,lights:i,get renderer(){return s},get effects(){return c},get renders(){return h},get stats(){return s?s.stats:null},invalidate(){u=!0,s&&ye.request()},screenshot(x="image/png",P){return s?(k(0),n.toDataURL(x,P)):""}},b={lights:i,invalidate:y.invalidate,_attached(x){M(x.__glnode,P=>{P.light&&g.add(P)})},_detached(x){M(x.__glnode,P=>g.delete(P))}},M=(x,P)=>{P(x);for(let V of x.children)M(V,P)},C=Gn("scene",a);C.__glctx=b;let N=[0,2,6],E=[0,0,0];r.place(N,E),ht(C,e.camera,x=>{x&&((x.fov!=null||x.near!=null||x.far!=null)&&r.perspective(x.fov??r.fov,r.aspect,x.near??r.near,x.far??r.far),x.position&&(N[0]=x.position[0],N[1]=x.position[1],N[2]=x.position[2]),x.lookAt&&(E[0]=x.lookAt[0],E[1]=x.lookAt[1],E[2]=x.lookAt[2]),(x.position||x.lookAt)&&r.place(N,E))}),ht(C,e.background,x=>{d=x==null||x===!1?[0,0,0]:At(x)}),ht(C,e.fog,x=>{x?i.fog(x.color??"#000000",{near:x.near??0,far:x.far??0,density:x.density??0}):i.fog(null)}),ht(C,e.shadows,x=>{v=!!x}),Hn(C,e.children),o.appendChild(C);let F=[0,0,0];function S(){a.updateWorld(null);let x=null,P=null,V=null,B=0;for(let z of g){let O=z.light;z.visible&&(O.kind==="sky"?x=O:O.kind==="ambient"?P=O:O.kind==="sun"?V=z:O.kind==="point"&&B<Xe&&(F[0]=z.world[12],F[1]=z.world[13],F[2]=z.world[14],i.point(B++,F,O.color,O.intensity,O.distance,O.decay)))}for(;B<Xe;B++)i.point(B,F,"#000000",0);x?i.sky(x.color,x.groundColor,x.intensity):i.sky("#000000","#000000",0),P?i.ambient(P.color,P.intensity):i.ambient("#000000",0),V?i.sun([V.world[12],V.world[13],V.world[14]],V.light.color,V.light.intensity,V.light.target):i.sun([0,1,0],"#000000",0),V&&V.light.castShadow&&v?i.castShadows(s,a,{size:V.light.mapSize,extent:V.light.extent,layers:Vn}):i.noShadows(s)}y.light=S;function k(x){S(),c?c.render(x):(s.setTarget(null),s.clear(d[0],d[1],d[2],1),s.render(a,r)),s.stats.frames++,h++}function D(){if(!s)return;let x=o.clientWidth||300,P=o.clientHeight||150,V=Math.min(globalThis.devicePixelRatio||1,Number(we(e.dpr))||2);s.setSize(x*V,P*V),r.perspective(r.fov,x/P,r.near,r.far),c?.setPixelRatio?.(V),c?.setSize?.(x,P),y.invalidate()}return Nn(async()=>{try{s=$t(n,{antialias:!!we(e.antialias),alpha:!!we(e.alpha)})}catch(P){console.error(P?.message??P);return}i.noShadows(s);let x=pn(e.effects);if(x){try{c=await x({renderer:s,scene:a,camera:r,canvas:n,lights:i})}catch(P){console.error("[clarity-gl] the lens failed, drawing without it:",P?.message??P),c=null}if(f){c?.dispose?.();return}}i.toScreen(!c),typeof ResizeObserver<"u"?(l=new ResizeObserver(()=>D()),l.observe(o)):addEventListener("resize",D),D(),m=qn({needsFrame:()=>u||we(e.frameloop)==="always",render(P,V){if(!s)return;let B=we(e.frameloop)??"auto";(u||B==="always"||B==="auto"&&V)&&(u=!1,k(P))}}),y.invalidate(),pn(e.onCreated)?.(y)}),ot(()=>{f=!0,m?.(),l?.disconnect(),!l&&typeof removeEventListener=="function"&&removeEventListener("resize",D),c?.dispose?.(),c=null,i.dispose(),s?.dispose(),s=null}),o},"Scene")}var Ct=8,gr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tPrev; uniform vec2 uTexel;
uniform vec4 uDrop[${Ct}];      // u, v, radius, strength
uniform vec4 uWave;                // speed, damping, foam decay, 1: a round pond
uniform vec2 uTurn;                // the water turns by this much this step: cos, sin
vec2 at(vec2 uv) {
  vec2 c = uv - 0.5;
  if (uWave.w > 0.5 && dot(c, c) > 0.2401) uv = 0.5 + c * (0.49 / length(c));    // the rim sends the wave back
  return texture(tPrev, uv).rg;
}
void main() {
  vec2 c = vUv - 0.5;
  vec2 uv = 0.5 + vec2(c.x * uTurn.x - c.y * uTurn.y, c.x * uTurn.y + c.y * uTurn.x);
  vec2 s = at(uv);
  float foam = texture(tPrev, uv).b;
  float around = (at(uv + vec2(uTexel.x, 0.0)).x + at(uv - vec2(uTexel.x, 0.0)).x + at(uv + vec2(0.0, uTexel.y)).x + at(uv - vec2(0.0, uTexel.y)).x) * 0.25;
  float v = (s.y + (around - s.x) * uWave.x) * uWave.y;
  float h = (s.x + v) * 0.998;                                 // the water wants to lie flat again
  for (int i = 0; i < ${Ct}; i++) {
    vec4 d = uDrop[i];
    if (d.w == 0.0) continue;
    vec2 q = (vUv - d.xy) / d.z;
    h += d.w * exp(-dot(q, q));
  }
  foam = max(foam * uWave.z, clamp(abs(v) * 14.0 - 0.06, 0.0, 1.0));
  if (uWave.w > 0.5 && dot(c, c) > 0.25) { h = 0.0; v = 0.0; foam = 0.0; }
  o = vec4(clamp(h, -1.0, 1.0), clamp(v, -1.0, 1.0), foam, 1.0);
}
`,vn=`
float waterHeight(sampler2D t, vec2 uv) { return texture(t, uv).r; }
float waterFoam(sampler2D t, vec2 uv) { return texture(t, uv).b; }
// how much the height changes across two pixels of the texture, in x and in y
vec2 waterSlope(sampler2D t, vec2 uv, vec2 texel) {
  return vec2(texture(t, uv + vec2(texel.x, 0.0)).r - texture(t, uv - vec2(texel.x, 0.0)).r,
              texture(t, uv + vec2(0.0, texel.y)).r - texture(t, uv - vec2(0.0, texel.y)).r);
}
`;function Kn(e,{size:o=128,speed:n=.45,damping:r=.992,foam:t=.97,round:a=!1}={}){let i=new Float32Array(Ct*4),s=[1,0],c=[n,r,t,a?1:0],f=an(e,o,o,gr,{uDrop:{value:i},uWave:{value:c},uTurn:{value:s}},{filter:"linear"}),u=!!(e.gl.getExtension("EXT_color_buffer_float")||e.gl.getExtension("EXT_color_buffer_half_float")),h=0;return f.clear(),{uniform:f.uniform,texel:[1/o,1/o],size:o,alive:u,drop(m,l,d=.04,v=.5){h>=Ct||i.set([m,l,d,v],h++*4)},step(m=0){s[0]=Math.cos(m),s[1]=Math.sin(-m),u&&f.step(),h&&(i.fill(0),h=0)},set speed(m){c[0]=m},set damping(m){c[1]=m},clear(){f.clear()},dispose(){f.dispose()}}}var xr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tBloom;
uniform float uTime;
uniform vec4 uLook;               // exposure, bloom, vignette, grain
uniform vec2 uGrade;              // saturation, contrast
uniform vec3 uShadows; uniform vec3 uLights;
uniform vec3 uFlash;
uniform float uAberration;
uniform vec4 uHeat;               // x, y, radius, strength
uniform float uAspect;
${lt.acesHill}
${lt.srgb}
${lt.hash}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 uv = vUv;
  if (uHeat.w > 0.0) {                                         // hot air bends what is behind it
    vec2 d = (uv - uHeat.xy) * vec2(uAspect, 1.0) / uHeat.z;
    float m = exp(-dot(d, d)) * uHeat.w;
    uv += (vec2(vnoise(vec2(uv.x * 34.0, uv.y * 22.0 - uTime * 2.6)), vnoise(vec2(uv.x * 27.0 + 9.0, uv.y * 19.0 - uTime * 2.1))) - 0.5) * m * 0.014;
  }
  vec2 q = uv - 0.5;
  vec3 c = texture(tColor, uv).rgb;
  if (uAberration > 0.0) {                                     // colours pulled apart towards the edges: a blow, a blast
    vec2 s = q * dot(q, q) * uAberration;
    c = vec3(texture(tColor, uv + s).r, c.g, texture(tColor, uv - s).b);
  }
  c += texture(tBloom, uv).rgb * uLook.y + uFlash;
  c = acesHill(c * uLook.x);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uGrade.x);
  c = (c - 0.5) * uGrade.y + 0.5;
  c *= mix(uShadows, uLights, smoothstep(0.0, 0.7, l));         // one tint for the dark parts, another for the bright
  c *= 1.0 - dot(q, q) * uLook.z;
  c = toSRGB(clamp(c, 0.0, 1.0));
  c += (hash12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * uLook.w;   // a little grain hides banding in dark skies
  o = vec4(c, 1.0);
}
`;function $n({quality:e="high",background:o=[0,0,0],threshold:n=1,knee:r=.6,levels:t=null,samples:a=null,autoScale:i=!0,depth:s=!0}={}){let c=e==="high",f={exposure:1,bloom:.5,vignette:.5,grain:1/170,saturation:1,contrast:1,shadows:[1,1,1],lights:[1,1,1],flash:[0,0,0],aberration:0,heat:[.5,.5,.2,0]};function u({renderer:h,scene:m,camera:l}){let d=i?sn({fps:45,min:.6}):{scale:1,tick:()=>!1},v=rn(h,{levels:t??(c?6:5),threshold:n,knee:r}),g={tColor:{value:null},tBloom:{value:null},uTime:{value:0},uLook:{value:[1,.5,.5,0]},uGrade:{value:[1,1]},uShadows:{value:f.shadows},uLights:{value:f.lights},uFlash:{value:f.flash},uAberration:{value:0},uHeat:{value:f.heat},uAspect:{value:1}},y=$e(xr,g),b=null,M=1,C=1,N=1;function E(){b?.dispose();let S=Math.max(2,Math.round(M*N*d.scale)),k=Math.max(2,Math.round(C*N*d.scale));b=h.target(S,k,{depth:s,samples:a??(c?N>1.5?2:4:0)}),g.tColor.value=b.texture,g.uAspect.value=M/C,v.setSize(S,k),F.target=b}let F={target:null,get scale(){return d.scale},render(S){(!b||d.tick(S))&&E(),g.uTime.value+=S,u.before?.({renderer:h,scene:m,camera:l,dt:S}),h.setTarget(b),h.clear(o[0],o[1],o[2],1),h.render(m,l),u.after?.({renderer:h,scene:m,camera:l,dt:S,target:b}),g.tBloom.value=v.render(b.texture);let k=g.uLook.value;k[0]=f.exposure,k[1]=f.bloom,k[2]=f.vignette,k[3]=f.grain,g.uGrade.value[0]=f.saturation,g.uGrade.value[1]=f.contrast,g.uShadows.value=f.shadows,g.uLights.value=f.lights,g.uFlash.value=f.flash,g.uHeat.value=f.heat,g.uAberration.value=f.aberration,y.render(h,null)},setSize(S,k){M=S,C=k,E()},setPixelRatio(S){N=S},dispose(){b?.dispose(),v.dispose()}};return F}return u.look=f,u.before=null,u.after=null,u}var pt=(e,o,n,r)=>e+(o-e)*(1-Math.exp(-n*r));function Xn({attack:e=0,decay:o=.3}={}){let n=0,r={value:0,fire(t=1){n=Math.max(n,t),e||(r.value=Math.max(r.value,t))},update(t){return e&&r.value<n?(r.value=Math.min(n,r.value+n/e*t),r.value>=n&&(n=0)):(n=0,r.value*=Math.exp(-t/o),r.value<1e-4&&(r.value=0)),r.value}};return r}function Yn({amount:e=.12,frequency:o=26,recover:n=1.6,seed:r=1}={}){let t=0,a=r*10,i=[0,0,0],s=c=>Math.sin(a*o*(1+c*.37)+c*12.9)*.6+Math.sin(a*o*(2.13+c*.21)+c*4.7)*.4;return{get trauma(){return t},offset:i,add(c){t=Math.min(1,t+c)},update(c){a+=c,t=Math.max(0,t-n*c);let f=t*t*e;return i[0]=s(0)*f,i[1]=s(1)*f,i[2]=s(2)*f*.5,i},apply(c,f,u){c.place([f[0]+i[0],f[1]+i[1],f[2]+i[2]],[u[0]+i[0]*.3,u[1]+i[1]*.3,u[2]+i[2]*.3])}}}function Qn({slow:e=.04}={}){let o=0;return{get active(){return o>0},hold(n){o=Math.max(o,n)},update(n){return o<=0?1:(o-=n,e)}}}function Ye(e=1){let o=e>>>0,n=()=>{o|=0,o=o+1831565813|0;let r=Math.imul(o^o>>>15,1|o);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296};return n.range=(r,t)=>r+(t-r)*n(),n.int=r=>Math.floor(n()*r),n.pick=r=>r[Math.floor(n()*r.length)],n.sign=()=>n()<.5?-1:1,n.fork=()=>Ye(n()*4294967296>>>0),n}var Ie=["calm","storm","frost","fire"],Me={calm:["steam","whirlpool"],storm:["thunder","waterspout"],frost:["frost","blizzard"],fire:["flambe","firewhirl"]},Fi=Ie.flatMap(e=>Me[e]),ee=.86,Re=.262,Le=1.62,yr=[.2,1.24,-.06],Zn=9,eo=(e,o,n)=>e<o?o:e>n?n:e,kt=(e,o,n)=>{let r=eo((n-e)/(o-e),0,1);return r*r*(3-2*r)},Jn={calm:.62,storm:.5,frost:0,fire:1};function to({seed:e=7}={}){let o=Ye(e),n={t:0,weather:"calm",random:o,mix:{calm:1,storm:0,frost:0,fire:0},temp:Jn.calm,ice:0,spin:0,gust:0,phase:0,funnel:0,spout:0,charge:0,strikes:0,lastStrike:"",drops:0,cracks:0,wave:0,seen:[],events:[]},r=0,t=0,a=0,i=0,s=0,c=u=>{n.seen.includes(u)||(n.seen.push(u),n.events.push({type:"seen",name:u,count:n.seen.length}))},f=(u=Re*.8)=>{let h=o()*6.2832,m=Math.sqrt(o())*u;return[Math.cos(h)*m,Math.sin(h)*m]};return n.setWeather=u=>!Ie.includes(u)||u===n.weather?!1:(n.weather=u,n.events.push({type:"weather",name:u}),!0),n.stir=(u,h=.25)=>{r=eo(Number(u)||0,-1,1)*Zn,t=Math.max(.05,Math.min(12,Number(h)||.25))},n.tap=(u=0,h=0)=>{let m=Math.hypot(u,h),l=m>Re*.9?Re*.9/m:1;return u*=l,h*=l,n.ice>.5?(n.cracks=Math.min(1,n.cracks+.34),n.events.push({type:"crack",x:u,z:h,cracks:n.cracks})):(n.drops++,n.wave=Math.min(1,n.wave+.25),n.events.push({type:"drop",x:u,z:h,size:1})),!0},n.step=u=>{if(u=Math.min(u,.05),!(u>0))return;n.t+=u;let h=n.mix;for(let d of Ie)h[d]+=((d===n.weather?1:0)-h[d])*(1-Math.exp(-1.1*u));n.temp+=(Jn[n.weather]-n.temp)*(1-Math.exp(-.55*u)),n.ice=kt(.2,.06,n.temp),n.ice<.3&&(n.cracks=Math.max(0,n.cracks-u*.5)),t>0?(t-=u,n.gust+=(r-n.gust)*(1-Math.exp(-4*u)),n.spin+=(r-n.spin)*(1-Math.exp(-2.4*u))*(1-n.ice)):(r=0,n.gust*=Math.exp(-1.3*u)),n.spin*=Math.exp(-(.4+8*n.ice)*u),n.phase+=n.spin*u;let m=Math.abs(n.spin);n.funnel=Math.min(.46,.0068*m*m)*(1-n.ice);let l=kt(4.2,7,m)*Math.max(kt(.55,.9,h.storm),kt(.55,.9,h.fire));if(n.spout+=(l-n.spout)*(1-Math.exp(-(l>n.spout?1.6:2.6)*u)),h.storm>.25){for(a+=u*30*h.storm*h.storm;a>=1;){a-=1;let[d,v]=f(Re*.95);n.events.push({type:"drop",x:d,z:v,size:.3}),n.wave=Math.min(1,n.wave+.012)}if(n.charge+=u*(.3+.045*m)*h.storm*h.storm,n.charge>=1){n.charge=-o()*.35;let d=o()*6.2832,v=o()*.3,g=[Math.cos(d)*v,Le+.14,Math.sin(d)*v],y,b;if(n.spout>.5)y=[0,ee-n.funnel*.5,0],b="spout";else if(o()<.25)y=yr.slice(),b="spoon";else{let[M,C]=f(Re*.7);y=[M,ee,C],b="tea"}n.strikes++,n.lastStrike=b,n.wave=Math.min(1,n.wave+.55),n.events.push({type:"strike",from:g,to:y,hit:b,seed:Math.floor(o()*1e9)}),b!=="spoon"&&n.events.push({type:"drop",x:y[0],z:y[2],size:2.4}),c("thunder")}}else n.charge=Math.max(0,n.charge-u*.5);if(h.fire>.4&&n.ice<.1)for(i+=u*18*h.fire*n.temp;i>=1;){i-=1;let[d,v]=f(Re*.9);n.events.push({type:"drop",x:d,z:v,size:.22}),n.wave=Math.min(1,n.wave+.008)}n.wave=Math.max(n.wave*Math.exp(-1.1*u),Math.min(1,m/Zn)*.5),h.calm>.9&&n.temp>.5?(s+=u,s>1.5&&c("steam")):s=0,h.calm>.6&&m>4.2&&c("whirlpool"),h.storm>.6&&n.spout>.6&&c("waterspout"),h.frost>.8&&n.ice>.9&&c("frost"),h.frost>.6&&n.ice>.8&&Math.abs(n.gust)>4.2&&c("blizzard"),h.fire>.9&&n.temp>.9&&c("flambe"),h.fire>.6&&n.spout>.6&&c("firewhirl")},n.report=()=>({weather:n.weather,temperature:+n.temp.toFixed(2),ice:+n.ice.toFixed(2),spin:+n.spin.toFixed(2),gust:+n.gust.toFixed(2),funnel:+n.funnel.toFixed(3),spout:+n.spout.toFixed(2),charge:+Math.max(0,n.charge).toFixed(2),strikes:n.strikes,struck:n.lastStrike,waves:+n.wave.toFixed(2)}),n}function Rt(e,o=6){let n=[],r=a=>e[Math.max(0,Math.min(e.length-1,a))],t=e[0].length;for(let a=0;a<e.length-1;a++){let i=r(a-1),s=r(a),c=r(a+1),f=r(a+2);for(let u=0;u<o;u++){let h=u/o,m=h*h,l=m*h,d=new Array(t);for(let v=0;v<t;v++)d[v]=.5*(2*s[v]+(c[v]-i[v])*h+(2*i[v]-5*s[v]+4*c[v]-f[v])*m+(3*s[v]-i[v]-3*c[v]+f[v])*l);n.push(d)}}return n.push(e[e.length-1]),n}function ze(e,o=40,n={}){let r={position:{data:e instanceof Float32Array?e:new Float32Array(e)},normal:{data:on(e,o)}};for(let[t,a]of Object.entries(n))r[t]=a&&a.data?a:{data:a};return new se({attributes:r})}function no(e=24,o=64,n=1){let r=[],t=(a,i)=>{let s=Math.pow(a/e,n),c=i/o*Math.PI*2;return[Math.sin(c)*s,0,Math.cos(c)*s]};for(let a=0;a<e;a++)for(let i=0;i<o;i++){let s=t(a,i),c=t(a,i+1),f=t(a+1,i+1),u=t(a+1,i);a>0&&r.push(...s,...c,...f),r.push(...s,...f,...u)}return r}function oo(e=24,o=16){let n=[],r=(t,a)=>{let i=a/o*Math.PI*2;return[Math.cos(i),t/e,Math.sin(i)]};for(let t=0;t<e;t++)for(let a=0;a<o;a++)n.push(...r(t,a),...r(t+1,a),...r(t+1,a+1),...r(t,a),...r(t+1,a+1),...r(t,a+1));return n}var ro=`
float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec2 hash22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.9375; }
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.9375; }
`,gn=`
vec2 voronoi(vec2 p) {
  vec2 n = floor(p), f = fract(p), mg, mr; float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), r = g + hash22(n + g) - f; float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  float wall = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(float(i), float(j)), r = g + hash22(n + g) - f;
    if (dot(mr - r, mr - r) > 1e-5) wall = min(wall, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return vec2(sqrt(md), wall);
}
`;var io=`
float fresnel(vec3 N, vec3 V, float f0) { float c = 1.0 - clamp(dot(N, V), 0.0, 1.0), c2 = c * c; return f0 + (1.0 - f0) * c2 * c2 * c; }
`;var xn=.07,mt=`
uniform float uTime;
uniform vec3 uKeyDir; uniform vec3 uKey;          // the lamp: towards it, and its light
uniform vec3 uBackDir; uniform vec3 uBack;        // the light behind the glass, which the tea glows in
uniform vec3 uAmbient;
uniform vec4 uFlash; uniform vec3 uFlashPos;      // lightning: colour × strength, and where it is
uniform vec3 uFireLight;                          // the flambé, as a lamp just above the tea
uniform vec4 uWeather;                            // how much storm, frost, fire, calm
uniform vec4 uTea;                                // ice, depth of the whirlpool, how far the tea has turned, cracks
uniform float uLevel;                             // where the surface of the tea stands
${ro}
${io}
float softBox(vec3 d, vec3 n, float halfWidth, float halfHeight) {
  float w = dot(d, n);
  if (w <= 0.0) return 0.0;
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), n)), u = cross(n, r);
  vec2 p = vec2(dot(d, r), dot(d, u)) / w;
  return smoothstep(halfWidth, halfWidth * 0.35, abs(p.x)) * smoothstep(halfHeight, halfHeight * 0.6, abs(p.y));
}
// what a mirror sees in direction d
vec3 room(vec3 d) {
  vec3 c = uAmbient * (0.5 + 1.1 * smoothstep(-0.3, 0.9, d.y));
  c += softBox(d, uKeyDir, 0.15, 0.5) * uKey * 5.0;                                      // the lamps themselves are far brighter than what they light
  c += softBox(d, uBackDir, 0.1, 0.36) * uBack * 3.5;
  // two tall windows at eye height, one to each side: the long streaks down a glass
  c += softBox(d, vec3(-0.78, 0.1, 0.62), 0.07, 1.1) * uKey * 2.6 + softBox(d, vec3(0.86, 0.08, 0.5), 0.045, 0.9) * uBack * 1.4;
  c += vec3(0.055, 0.03, 0.014) * uKey.r * 0.3 * smoothstep(0.05, -0.5, d.y);           // the table, from below
  c += uFlash.rgb * (0.35 + 0.65 * smoothstep(-0.2, 1.0, d.y));
  c += uFireLight * 0.22 * smoothstep(-0.3, 0.9, d.y);
  return c;
}
// the light that falls on a matte surface at P
vec3 lightOn(vec3 P, vec3 N, float keyShade) {
  vec3 c = uAmbient + uKey * max(dot(N, uKeyDir), 0.0) * keyShade + uBack * max(dot(N, uBackDir), 0.0) * 0.35;
  vec3 f = uFlashPos - P; float fd = length(f);
  c += uFlash.rgb * (0.25 + 0.75 * max(dot(N, f / fd), 0.0)) * 2.2 / (1.0 + fd * fd * 1.2);
  vec3 h = vec3(0.0, uLevel + 0.22, 0.0) - P; float hd = length(h);
  c += uFireLight * max(dot(N, h / hd), 0.0) / (0.35 + hd * hd * 2.2);
  return c;
}
// the shadow the glass and saucer throw on what they stand on, and the glow of the light that came through the tea
float standShadow(vec2 p, float size) {
  vec2 c = -uKeyDir.xz / uKeyDir.y * 0.42;
  vec2 q = p - c; q = vec2(dot(q, normalize(c)), dot(q, vec2(-c.y, c.x) / length(c)));
  return 1.0 - 0.8 * exp(-dot(q / vec2(size * 1.9, size), q / vec2(size * 1.9, size)));
}
vec3 teaGlow(vec2 p) {
  vec2 c = -uBackDir.xz / uBackDir.y * 0.34;
  vec2 q = p - c; q = vec2(dot(q, normalize(c)), dot(q, vec2(-c.y, c.x) / length(c)));
  float g = exp(-dot(q / vec2(0.32, 0.2), q / vec2(0.32, 0.2)));
  float shimmer = 0.75 + 0.5 * vnoise(p * 9.0 + vec2(uTea.z * 0.4, uTime * 0.2));
  return uBack * vec3(1.0, 0.16, 0.03) * g * shimmer * 0.55 * (1.0 - 0.8 * uTea.x);
}
// frost creeping over a thing: 0 clear … 1 white
float rime(vec2 at, float amount, float bias) {
  float n = fbm(at) * 0.75 + 0.25 * vnoise(at * 5.3);
  float th = 1.12 - 1.3 * amount;                // amount 1 covers everything; give less to leave clear patches
  return smoothstep(th - 0.1, th + 0.1, n + bias);
}
`,ao=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vL;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = mat3(modelMatrix) * normal; vL = position;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`,Qe=`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
${mt}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float r = length(vW.xz);
  vec3 c;
#if defined(TABLE)
  // walnut: long grain along x, with the rings pulled about by noise
  vec2 g = vW.xz * vec2(1.3, 9.0);
  float grain = fbm(g + fbm(g * 0.6) * 2.4), pores = vnoise(vW.xz * vec2(18.0, 160.0));
  vec3 wood = mix(vec3(0.085, 0.036, 0.014), vec3(0.23, 0.105, 0.04), grain) * (0.82 + 0.25 * pores);
  float shade = standShadow(vW.xz, 0.5) * mix(0.25, 1.0, smoothstep(0.52, 0.95, r));
  c = wood * lightOn(vW, N, shade) + teaGlow(vW.xz) * wood * 1.8 * smoothstep(0.58, 0.8, r);
  float gloss = fresnel(N, V, 0.04) * (0.25 + 0.5 * grain);
  c += room(reflect(-V, N)) * gloss * 0.22;
  float dusting = smoothstep(0.3, 0.85, fbm(vW.xz * 5.0) * 0.7 + 0.3 * vnoise(vW.xz * 40.0)) * uWeather.y * smoothstep(1.9, 0.55, r);
  c = mix(c, vec3(0.75, 0.85, 1.0) * lightOn(vW, N, shade) * 0.6, dusting * 0.7);
  c *= 1.0 - smoothstep(1.3, 3.6, r);                                    // the table is lost in the dark of the room
#elif defined(SAUCER)
  vec3 white = vec3(0.70, 0.67, 0.62);
  float top = step(0.0, N.y);
  // a red band and a thin gold line, the way these saucers are painted
  float band = smoothstep(0.495, 0.505, r) * (1.0 - smoothstep(0.555, 0.565, r));
  float teeth = step(0.5, fract(atan(vW.z, vW.x) * 9.549)) * smoothstep(0.455, 0.46, r) * (1.0 - smoothstep(0.492, 0.497, r));
  float gold = smoothstep(0.582, 0.586, r) * (1.0 - smoothstep(0.594, 0.598, r));
  vec3 paint = mix(white, vec3(0.5, 0.025, 0.02), max(band, teeth) * top);
  paint = mix(paint, vec3(0.75, 0.5, 0.12), gold * top);
  float shade = mix(1.0, standShadow(vW.xz, 0.3), top) * mix(0.3, 1.0, smoothstep(0.24, 0.42, r));
  c = paint * lightOn(vW, N, shade) + teaGlow(vW.xz) * paint * 3.0 * top * smoothstep(0.22, 0.34, r);
  c += room(reflect(-V, N)) * fresnel(N, V, 0.05) * (0.3 + 0.9 * gold);
  c = mix(c, vec3(0.8, 0.9, 1.0) * lightOn(vW, N, shade) * 0.75, rime(vW.xz * 7.0, uWeather.y * 0.72, 0.05) * 0.8);
#elif defined(SUGAR)
  float sparkle = pow(vnoise(vL * 140.0), 6.0);
  c = vec3(0.86, 0.85, 0.82) * (0.9 + 0.1 * vnoise(vL * 60.0)) * lightOn(vW, N, 1.0) + sparkle * uKey * 0.5 * max(dot(N, uKeyDir), 0.0);
  c = mix(c, vec3(0.8, 0.9, 1.0) * lightOn(vW, N, 1.0) * 0.75, uWeather.y * 0.6);
#elif defined(SPOON)
  vec3 steel = vec3(0.86, 0.84, 0.8);
  // brushed steel: broad soft highlights (a mirror this thin would only flicker)
  c = steel * (lightOn(vW, N, 1.0) * 0.16 + uKey * pow(max(dot(N, normalize(uKeyDir + V)), 0.0), 26.0) * 0.6 + uBack * pow(max(dot(N, normalize(uBackDir + V)), 0.0), 26.0) * 0.45 + room(reflect(-V, N)) * 0.05);
  c += uFlash.rgb * 0.6 * smoothstep(uLevel + 0.1, uLevel + 0.4, vW.y);                 // a lightning rod glows where it was hit
  c = mix(c, vec3(0.8, 0.9, 1.0) * lightOn(vW, N, 1.0) * 0.7, rime(vL.xy * 30.0, uWeather.y, 0.0) * 0.7);
#else
  // the wall, far behind and out of focus: a dim warmth, and a few lights that are only discs
  vec2 p = vL.xy;
  c = vec3(0.016, 0.011, 0.012) + vec3(0.05, 0.026, 0.014) * exp(-dot(p - vec2(-1.6, 0.4), p - vec2(-1.6, 0.4)) * 0.16) * uKey.r * 0.3;
  for (int i = 0; i < 14; i++) {
    float fi = float(i);
    vec2 at = vec2(hash11(fi * 3.7) * 5.6 - 2.8, hash11(fi * 9.1 + 2.0) * 3.0 - 0.9);
    float size = 0.16 + 0.2 * hash11(fi * 5.3);
    float disc = 1.0 - smoothstep(size * 0.82, size, length(p - at));
    vec3 tint = mix(vec3(1.0, 0.55, 0.2), vec3(0.5, 0.65, 1.0), step(0.72, hash11(fi * 1.7)));
    c += tint * disc * (0.035 + 0.03 * hash11(fi * 2.9)) * (0.75 + 0.25 * sin(uTime * (0.5 + hash11(fi)) + fi)) * uKey.r * 0.35;
  }
  c += uFlash.rgb * 0.06 + uFireLight * 0.012;
  c *= 1.0 - 0.5 * uWeather.x;
#endif
  o = vec4(c, 1.0);
}
`,so=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uTea; uniform float uLevel;
out vec3 vW; out vec3 vN;
void main() {
  vec3 p = position;
  if (p.y > uLevel - 0.002) p.y += uTea.y * 0.2 + 0.006;                 // where it meets the surface: the tea climbs the wall as it spins
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz; vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`,co=`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 cameraPosition;
${mt}
${gn}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float R0 = length(vW.xz), nv = clamp(dot(N, V), 0.0, 1.0);
  float chord = 2.0 * R0 * nv;                                           // how much tea the eye looks through here
  // a whirlpool has air down its middle: where the line of sight crosses it there is less tea, and it shows
  vec3 d = -V; float l2 = max(dot(d.xz, d.xz), 1e-4), tc = -dot(vW.xz, d.xz) / l2;
  float near = length(vW.xz + d.xz * tc), below = uLevel - (vW.y + d.y * tc), edge = 0.0, hollow = 0.0;
  if (uTea.y > 0.002 && below > 0.0 && below < uTea.y) {
    float rf = ${xn.toFixed(3)} * sqrt(uTea.y / below - 1.0);
    if (near < rf) { float air = 2.0 * sqrt(rf * rf - near * near); hollow = clamp(air / max(chord, 1e-3), 0.0, 1.0); chord = max(chord - air, 0.03); edge = smoothstep(0.6, 1.0, near / rf); }
  }
  float ang = atan(vW.z, vW.x);
  float swirl = fbm(vec2((ang - uTea.z) * 1.6, vW.y * 7.0 - (ang - uTea.z) * 0.9));
  chord *= 0.82 + 0.36 * swirl;
  vec3 through = exp(-vec3(2.3, 9.0, 22.0) * chord);                      // tea takes the blue first, then the green
  vec3 behind = uBack * 0.27 + uKey * 0.09 + uAmbient * 1.5;
  vec3 c = behind * through * (1.0 - 0.55 * hollow) + vec3(0.2, 0.02, 0.003) * (uKey + uBack) * 0.035;
  c += vec3(1.0, 0.6, 0.35) * uKey * 0.12 * edge * (1.0 - hollow * 0.5);       // the wall of the whirlpool catches the lamp
  c += uFlash.rgb * sqrt(through) * 1.6 / (1.0 + 2.5 * distance(vW, uFlashPos));
  c += uFireLight * through * 0.55 * smoothstep(uLevel - 0.6, uLevel, vW.y);
  // frozen: the tea turns to cloudy red ice, cracked
  vec2 cell = voronoi(vec2(ang * 3.0, vW.y * 6.0));
  vec3 ice = mix(vec3(0.5, 0.06, 0.04), vec3(0.75, 0.85, 0.95), 0.12 + 0.22 * swirl) * lightOn(vW, N, 1.0) * 0.6;
  ice = mix(ice, vec3(0.9, 0.95, 1.0) * (uKey + uBack) * 0.3, (1.0 - smoothstep(0.0, 0.035 + 0.05 * uTea.w, cell.y)) * (0.35 + 0.65 * uTea.w));
  c = mix(c, ice, uTea.x * 0.85);
  o = vec4(c, 1.0);
}
`,lo=`
in vec3 position;                     // a disc of radius 1 lying in xz
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform sampler2D tWater; uniform vec2 uWaterTexel;
uniform vec4 uTea; uniform float uLevel; uniform float uRadius;
out vec3 vW; out vec3 vN; out vec2 vUv;
${vn}
void main() {
  vec2 uv = position.xz * 0.49 + 0.5;
  float r = length(position.xz) * uRadius, r2 = r * r, c2 = ${(xn*xn).toFixed(5)}, D = uTea.y, wet = 1.0 - uTea.x;
  float h = waterHeight(tWater, uv) * 0.11 * wet;
  float rim = length(position.xz);
  h += -D * c2 / (r2 + c2) + D * 0.2 * rim * rim + 0.006 * smoothstep(0.82, 1.0, rim);
  float slope = D * c2 * 2.0 * r / ((r2 + c2) * (r2 + c2)) + D * 0.4 * r / (uRadius * uRadius);
  vec2 out2 = r > 1e-5 ? position.xz / rim : vec2(0.0);
  vec2 ripple = waterSlope(tWater, uv, uWaterTexel) * (0.11 * wet / (2.0 * uWaterTexel.x * uRadius / 0.49));
  vW = vec3(position.x * uRadius, uLevel + h, position.z * uRadius);
  vN = normalize(vec3(-out2.x * slope - ripple.x, 1.0, -out2.y * slope - ripple.y));
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}
`,uo=`
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform sampler2D tWater; uniform float uRadius;
${mt}
${gn}
${vn}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float F = fresnel(N, V, 0.025), r = length(vW.xz) / uRadius;
  vec3 R = reflect(-V, N);
  // looking down into tea: red, and darker where it is deep
  float depth = clamp((vW.y - (uLevel - 0.5)) * 2.0, 0.0, 1.0);
  vec3 deep = (uBack * 0.16 + uKey * 0.16 + uAmbient * 2.0) * mix(vec3(0.04, 0.003, 0.001), vec3(0.34, 0.03, 0.006), depth * depth);
  deep += uFlash.rgb * vec3(0.5, 0.25, 0.3) * 1.6 / (1.0 + 6.0 * distance(vW, uFlashPos)) + uFireLight * vec3(0.5, 0.12, 0.03) * 0.5;
  vec3 c = mix(deep, room(R), F);
  c += uKey * pow(max(dot(R, uKeyDir), 0.0), 260.0) * 5.0 + uBack * pow(max(dot(R, uBackDir), 0.0), 180.0) * 2.5;
  c += uFireLight * pow(max(R.y, 0.0), 3.0) * F * 2.2;                    // the flames, mirrored
  // foam where the water has been thrown about, drawn out into streaks by the turning
  float foam = waterFoam(tWater, vUv) * (0.35 + 0.65 * vnoise(vW.xz * 90.0)) + smoothstep(0.93, 1.0, r) * 0.35 * min(1.0, uTea.y * 6.0);
  c = mix(c, vec3(0.92, 0.8, 0.66) * lightOn(vW, N, 1.0) * 0.55, clamp(foam, 0.0, 1.0) * 0.8 * (1.0 - uTea.x));
  // ice: matte, pale, with cracks that spread when it is tapped
  vec2 cell = voronoi(vW.xz * 11.0 + 3.0);
  float crack = 1.0 - smoothstep(0.0, 0.02 + 0.05 * uTea.w, cell.y);
  vec3 ice = mix(vec3(0.62, 0.3, 0.28), vec3(0.8, 0.9, 1.0), 0.55 + 0.25 * vnoise(vW.xz * 30.0)) * lightOn(vW, vec3(0.0, 1.0, 0.0), 1.0) * 0.55;
  ice = mix(ice, vec3(0.25, 0.05, 0.05), crack * (0.25 + 0.75 * uTea.w));
  ice += room(R) * fresnel(vec3(0.0, 1.0, 0.0), V, 0.03) * 0.5;
  c = mix(c, ice, smoothstep(0.15, 0.9, uTea.x + (vnoise(vW.xz * 14.0) - 0.5) * 0.5 - (1.0 - r) * 0.35 * (1.0 - uTea.x)));
  o = vec4(c, 1.0);
}
`,yn=`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
uniform float uSide;                  // 1: the near wall, 0.45: the far wall, seen through the near one
${mt}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  if (!gl_FrontFacing) N = -N;
  float F = fresnel(N, V, 0.04);
  vec3 c = room(reflect(-V, N));
  float a = clamp(F * 1.15 + 0.015, 0.0, 1.0) * uSide;
  // the lip and the thick foot gather light
  float thick = smoothstep(0.965, 1.0, vL.y) + (1.0 - smoothstep(0.0, 0.05, vL.y)) * 0.6;
  c += (uKey * 0.06 + uBack * 0.1) * thick; a = max(a, thick * 0.3 * uSide);
  c += uFlash.rgb * 0.5 * F;
  // frost: feathers of ice that start at the foot and the lip and never quite close over the waist
  float ang = atan(vL.z, vL.x);
  vec2 at = vec2(ang * 2.4, vL.y * 6.0);
  float feather = pow(1.0 - abs(fbm(at * vec2(3.2, 1.3) + 7.0) * 2.0 - 1.0), 3.0);
  float frost = rime(at, uWeather.y * 0.66, abs(vL.y - 0.5) * 1.1 - 0.25) * (0.35 + 0.8 * feather);
  frost = clamp(frost, 0.0, 1.0);
  vec3 white = vec3(0.8, 0.9, 1.0) * lightOn(vW, N, 1.0) * (0.45 + 0.5 * feather);
  white += uKey * pow(vnoise(vec2(ang * 140.0, vL.y * 300.0)), 14.0) * 2.5 * max(dot(N, uKeyDir), 0.0);     // it glitters
  c = mix(c, white, frost);
  a = max(a, frost * 0.8 * mix(0.5, 1.0, uSide));
  o = vec4(c, a);
}
`,fo=`
in vec3 position;                     // a tube of radius 1 from y = 0 to y = 1
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uTime;
uniform vec4 uColumn;                 // where its foot is (y), where its head is (y), how much of it there is, which way it turns
out vec3 vW; out vec3 vN; out vec2 vUv;
void main() {
  float y = position.y, grown = uColumn.z;
  float waist = 0.034 + 0.13 * pow(abs(y - 0.42) * 1.25, 2.2) + 0.12 * smoothstep(0.78, 1.0, y) + 0.04 * (1.0 - smoothstep(0.0, 0.12, y));
  waist *= 0.55 + 0.45 * grown;
  float a = atan(position.z, position.x), t = uTime * 2.1;
  vec2 lean = vec2(sin(t + y * 5.5), cos(t * 1.3 + y * 4.3)) * 0.05 * sin(y * 3.1416) * grown;
  float top = mix(uColumn.x, uColumn.y, min(1.0, grown * 1.15));
  vec3 p = vec3(cos(a) * waist + lean.x, mix(uColumn.x, top, y), sin(a) * waist + lean.y);
  vW = p; vN = vec3(cos(a), 0.0, sin(a)); vUv = vec2(a, y);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`,ho=`
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
${mt}
uniform vec4 uColumn;
vec3 fire(float t) {
  vec3 c = mix(vec3(0.0), vec3(0.9, 0.08, 0.01), smoothstep(0.0, 0.25, t));
  c = mix(c, vec3(2.6, 0.62, 0.06), smoothstep(0.2, 0.55, t));
  c = mix(c, vec3(4.2, 2.3, 0.55), smoothstep(0.5, 0.8, t));
  return mix(c, vec3(6.0, 5.2, 3.6), smoothstep(0.8, 1.0, t));
}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float y = vUv.y, turn = uColumn.w, t = uTime;
  // streaks wound round the column, climbing
  float a = vUv.x * 2.0 + y * 9.0 * turn - t * 7.0 * turn;
  float n = vnoise(vec2(a, y * 5.0 - t * 2.2)) * 0.6 + vnoise(vec2(a * 2.3 + 4.0, y * 11.0 - t * 4.1)) * 0.4;
  float side = 1.0 - abs(dot(N, V));                                       // 0 in the middle, 1 at the edge
  float ends = smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.88, 1.0, y)) * uColumn.z;
#ifdef FIRE
  float heat = clamp((0.1 + 1.15 * n) * (0.35 + 0.75 * (1.0 - side)) * (1.1 - 0.6 * y), 0.0, 1.0);
  o = vec4(fire(heat * 0.86) * smoothstep(0.2, 0.55, heat) * ends * 0.42, 1.0);
#else
  // water in the air: bright at its edges, where the eye looks through most of it, and where the streaks run
  float body = pow(side, 2.0) * 0.8 + smoothstep(0.48, 0.8, n) * 0.5;
  vec3 c = (room(reflect(-V, N)) * 2.2 + vec3(0.55, 0.62, 0.7) * (uAmbient * 5.0 + uKey * 0.4 + uBack * 0.3) + uFlash.rgb * 1.6) * body;
  o = vec4(c * ends, 1.0);
#endif
}
`;var Je=-.024,Ze=Rt([[.245,0],[.268,.03],[.302,.11],[.318,.22],[.304,.34],[.264,.47],[.234,.57],[.238,.66],[.262,.8],[.296,.93],[.312,1]],6),vt=.016,qe=.06;function gt(e){for(let o=0;o<Ze.length-1;o++){let n=Ze[o],r=Ze[o+1];if(e<=r[1])return n[0]+(r[0]-n[0])*Math.max(0,(e-n[1])/Math.max(1e-6,r[1]-n[1]))}return Ze[Ze.length-1][0]}var Ee=gt(ee)-vt-.002;function wr(){let e=[];for(let o=0;o<=40;o++){let n=1-(1-qe)*(o/40);e.push([gt(n)-vt,n])}return ct([[0,0],[.2,0],...Ze,[.307,1.006],[.3,1.004],...e,[.16,qe-.004],[0,qe-.004]],120)}function br(){let e=[[0,qe],[.15,qe]];for(let o=0;o<=36;o++){let n=qe+.004+(ee-qe-.004)*(o/36);e.push([gt(n)-vt-.003,n])}return e[e.length-1][1]=ee,ct(e,96)}function _r(){let e=Rt([[.27,Je],[.31,-.016],[.45,.006],[.6,.034],[.628,.046]],5),o=Rt([[.622,.058],[.6,.05],[.45,.022],[.32,.004],[.27,0]],5);return ct([[0,Je],...e,[.633,.054],...o,[0,0]],96)}function Mr(){let e=tn(Qt(1,3),.085,.014,.125),o=nn(Yt(1,1,14,{top:1.7}),Math.PI/2);for(let n=0;n<o.length;n+=3)o[n]*=.013,o[n+1]*=.0065,o[n+2]=.1+(o[n+2]+.5)*1.14;return[...e,...o]}function po(e){let o=new J,n=(F,S={},{uniforms:k={},...D}={})=>ce({vertex:ao,fragment:F,uniforms:{...e,...k},defines:S,...D}),r=new J(ze(Zt(12,6),0),n(Qe,{WALL:1}));r.position=[0,1.4,-3.4];let t=new J(ze(en(Jt(9,9),0,Je,0),0),n(Qe,{TABLE:1})),a=new J(ze(_r(),50),n(Qe,{SAUCER:1})),i=ze(Xt(.085,.085,.085),0),s=n(Qe,{SUGAR:1}),c=[[.43,.066,.2,.5],[.475,.071,.07,-.25]].map(([F,S,k,D])=>{let x=new J(i,s);return x.position=[F,S,k],x.rotation=[.06,D,.03],x}),f=new J(ze(Mr(),60),n(Qe,{SPOON:1}));f.quaternion=ke.create();let u=new J(ze(br(),60),ce({vertex:so,fragment:co,uniforms:e})),h=new J(new se({attributes:{position:{data:new Float32Array(no(34,96,.8))}}}),ce({vertex:lo,fragment:uo,uniforms:e,cull:"none"})),m=ze(wr(),55),l=new J(m,n(yn,{},{uniforms:{uSide:{value:.45}},blend:"alpha",depthWrite:!1,cull:"front"})),d=new J(m,n(yn,{},{uniforms:{uSide:{value:1}},blend:"alpha",depthWrite:!1,cull:"back"}));l.order=1,d.order=40;let v={value:[ee,1.6,0,1]},g=new se({attributes:{position:{data:new Float32Array(oo(30,20))}}}),y=F=>{let S=new J(g,ce({vertex:fo,fragment:ho,uniforms:{...e,uColumn:v},defines:F,blend:"add",depthWrite:!1,cull:"none"}));return S.order=8,S.visible=!1,S},b=y({}),M=y({FIRE:1});o.add(r,t,a,...c,u,h,f,l,b,M,d);let C=[0,0,0],N=[0,0,0];function E(F,S=1){let k=Math.cos(F),D=Math.sin(F),x=[-k*.1*S,.14,-D*.1*S],P=[k*(gt(1)-vt-.012),1,D*(gt(1)-vt-.012)];N[0]=P[0]-x[0],N[1]=P[1]-x[1],N[2]=P[2]-x[2];let V=Math.hypot(N[0],N[1],N[2]);ke.look(f.quaternion,N,[k,.2,D]),f.position=x;for(let B=0;B<3;B++)C[B]=x[B]+N[B]/V*1.24;return C}return E(-.35),{root:o,spoon:f,placeSpoon:E,column:v,spout:b,whirl:M,tea:u,surface:h}}var Er=`
in vec3 position;                 // a corner of the quad, −1 … 1
in vec4 aPos;                     // where, and how big
in vec4 aColor;
in vec4 aMisc;                    // turn, age 0 … 1, a random number, unused
in vec3 aVel;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec2 uFade;               // the part of its life a particle fades in, and out
uniform float uStretch;           // streak: how many seconds of travel one streak covers
uniform vec3 uKeyDir;             // puff: towards the key light (world)
uniform vec4 uFlash;              // puff: a flash at xyz that reaches w
uniform vec3 uFlashColor;
out vec2 vUv; out vec4 vColor; out vec2 vLife; out vec3 vKey; out vec3 vFlash;
void main() {
  vec4 e = viewMatrix * vec4(aPos.xyz, 1.0);
#ifdef STREAK
  vec3 vv = mat3(viewMatrix) * aVel;
  float speed = length(vv.xy);
  vec2 dir = speed > 1e-5 ? vv.xy / speed : vec2(0.0, 1.0);
  e.xy += dir * position.y * (aPos.w + speed * uStretch * 0.5) + vec2(-dir.y, dir.x) * position.x * aPos.w;
#else
  float c = cos(aMisc.x), s = sin(aMisc.x);
  e.xy += mat2(c, s, -s, c) * position.xy * aPos.w;
#endif
  float fade = smoothstep(0.0, max(uFade.x, 1e-4), aMisc.y) * (1.0 - smoothstep(1.0 - uFade.y, 1.0, aMisc.y));
  vColor = vec4(aColor.rgb, aColor.a * fade);
  vUv = position.xy; vLife = aMisc.yz;
  vKey = mat3(viewMatrix) * uKeyDir;
  float d = distance(aPos.xyz, uFlash.xyz) / max(uFlash.w, 1e-4);
  vFlash = uFlashColor / (1.0 + 6.0 * d * d);
  gl_Position = projectionMatrix * e;
}
`,Tr=`
in vec2 vUv; in vec4 vColor; in vec2 vLife; in vec3 vKey; in vec3 vFlash; out vec4 o;
uniform vec3 uKey;                // puff: the key light's colour × strength, and the light from everywhere else
uniform vec3 uAmbient;
uniform vec3 uShape;              // puff: grain of the ragged edge, how ragged, how fast it churns
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float r2 = dot(vUv, vUv);
  vec3 c = vColor.rgb; float a = vColor.a;
#if defined(PUFF)
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  vec2 q = vUv * uShape.x + vLife.y * 37.0 + vec2(0.0, vLife.x * uShape.z);
  float n = vnoise(q) * 0.65 + vnoise(q * 2.3 + 9.0) * 0.35;
  a *= smoothstep(1.0, 0.2, r + (n - 0.5) * uShape.y);
  vec3 N = normalize(vec3(vUv, sqrt(max(1.0 - r2, 0.0)) * 0.8 + 0.2));
  float key = 0.5 + 0.5 * dot(N, normalize(vKey));          // light wraps round a cloud
  c = c * (uAmbient + uKey * key * key) + vFlash * (0.35 + 0.65 * n);
#elif defined(STREAK)
  a *= exp(-vUv.x * vUv.x * 5.0) * (1.0 - smoothstep(0.35, 1.0, abs(vUv.y)));
#else
  a *= exp(-r2 * 4.5) * (1.0 - smoothstep(0.7, 1.0, r2));
#endif
#ifdef ADD
  o = vec4(c * a, 1.0);
#else
  o = vec4(c, a);
#endif
#ifdef SCREEN
  o.rgb = pow(clamp(o.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
#endif
}
`,Sr=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],Ar=e=>e*(2-e),mo=(e,o,n)=>{o[n]=e[0],o[n+1]=e[1],o[n+2]=e[2],o[n+3]=e[3]??1};function Te({max:e=256,look:o="glow",blend:n="alpha",sort:r=!1,order:t=0,fade:a=[.1,.5],stretch:i=.05,key:s=[1,1,1],ambient:c=[.5,.5,.5],keyDir:f=[.4,.8,.4],shape:u=[2.2,.7,1.6],screen:h=!1,force:m=null}={}){let l={max:e,count:0,force:m,p:new Float32Array(e*3),v:new Float32Array(e*3),age:new Float32Array(e),life:new Float32Array(e),size:new Float32Array(e*2),rot:new Float32Array(e),spin:new Float32Array(e),drag:new Float32Array(e),gravity:new Float32Array(e),c0:new Float32Array(e*4),c1:new Float32Array(e*4),seed:new Float32Array(e)},d=new Float32Array(e*4),v=new Float32Array(e*4),g=new Float32Array(e*4),y=new Float32Array(e*3),b=new se({attributes:{position:{data:new Float32Array(Sr)},aPos:{data:d,size:4,instanced:!0,dynamic:!0},aColor:{data:v,size:4,instanced:!0,dynamic:!0},aMisc:{data:g,size:4,instanced:!0,dynamic:!0},aVel:{data:y,size:3,instanced:!0,dynamic:!0}},instances:0}),M={uFade:{value:a},uStretch:{value:i},uKeyDir:{value:f},uKey:{value:s},uAmbient:{value:c},uShape:{value:u},uFlash:{value:[0,0,0,1]},uFlashColor:{value:[0,0,0]}},C={[o==="puff"?"PUFF":o==="streak"?"STREAK":"GLOW"]:1};n==="add"&&(C.ADD=1),h&&(C.SCREEN=1);let N=ce({vertex:Er,fragment:Tr,uniforms:M,defines:C,blend:n==="add"?"add":"alpha",depthWrite:!1,cull:"none"}),E=new J(b,N);E.order=t;let F=new Uint32Array(e),S=new Float32Array(e),k=625341585,D=()=>(k^=k<<13,k^=k>>>17,k^=k<<5,(k>>>0)/4294967296);function x(P){let V=--l.count;if(P!==V){for(let[B,z]of[[l.p,3],[l.v,3],[l.size,2],[l.c0,4],[l.c1,4]])for(let O=0;O<z;O++)B[P*z+O]=B[V*z+O];for(let B of[l.age,l.life,l.rot,l.spin,l.drag,l.gravity,l.seed])B[P]=B[V]}}return{node:E,geometry:b,material:N,uniforms:M,state:l,get count(){return l.count},emit({position:P,velocity:V=[0,0,0],life:B=1,size:z=.1,color:O=[1,1,1,1],colorEnd:K=null,rotation:le=null,spin:Y=0,drag:I=0,gravity:p=0,age:_=0}){if(l.count>=e)return!1;let w=l.count++;return l.p[w*3]=P[0],l.p[w*3+1]=P[1],l.p[w*3+2]=P[2],l.v[w*3]=V[0],l.v[w*3+1]=V[1],l.v[w*3+2]=V[2],l.age[w]=_,l.life[w]=B,typeof z=="number"?(l.size[w*2]=z,l.size[w*2+1]=z):(l.size[w*2]=z[0],l.size[w*2+1]=z[1]),mo(O,l.c0,w*4),mo(K||O,l.c1,w*4),l.seed[w]=D(),l.rot[w]=le??l.seed[w]*6.2832,l.spin[w]=Y,l.drag[w]=I,l.gravity[w]=p,!0},update(P,V=null){for(let z=0;z<l.count;z++){if(l.age[z]+=P,l.age[z]>=l.life[z]){x(z),z--;continue}let O=z*3;if(l.force&&l.force(z,l,P),l.drag[z]){let K=Math.exp(-l.drag[z]*P);l.v[O]*=K,l.v[O+1]*=K,l.v[O+2]*=K}l.v[O+1]-=l.gravity[z]*P,l.p[O]+=l.v[O]*P,l.p[O+1]+=l.v[O+1]*P,l.p[O+2]+=l.v[O+2]*P,l.rot[z]+=l.spin[z]*P}let B=l.count;for(let z=0;z<B;z++)F[z]=z;if(r&&V&&B>1){let z=V.view;for(let O=0;O<B;O++)S[O]=z[2]*l.p[O*3]+z[6]*l.p[O*3+1]+z[10]*l.p[O*3+2]+z[14];F.subarray(0,B).sort((O,K)=>S[O]-S[K])}for(let z=0;z<B;z++){let O=F[z],K=l.age[O]/l.life[O],le=Ar(K),Y=z*4,I=O*4;d[Y]=l.p[O*3],d[Y+1]=l.p[O*3+1],d[Y+2]=l.p[O*3+2],d[Y+3]=l.size[O*2]+(l.size[O*2+1]-l.size[O*2])*le,v[Y]=l.c0[I]+(l.c1[I]-l.c0[I])*K,v[Y+1]=l.c0[I+1]+(l.c1[I+1]-l.c0[I+1])*K,v[Y+2]=l.c0[I+2]+(l.c1[I+2]-l.c0[I+2])*K,v[Y+3]=l.c0[I+3]+(l.c1[I+3]-l.c0[I+3])*K,g[Y]=l.rot[O],g[Y+1]=K,g[Y+2]=l.seed[O],g[Y+3]=0,y[z*3]=l.v[O*3],y[z*3+1]=l.v[O*3+1],y[z*3+2]=l.v[O*3+2]}b.instances=B,b.touch("aPos"),b.touch("aColor"),b.touch("aMisc"),b.touch("aVel")},clear(){l.count=0,b.instances=0},dispose(){b.dispose()}}}function Nr(e,o,n=Math.random,{jag:r=.22,detail:t=5,branches:a=3,fork:i=.45}={}){let s=[],c=(f,u,h,m,l,d,v,g)=>{let y=[f,u];for(let M=0;M<m;M++){let C=[y[0]];for(let N=0;N<y.length-1;N++){let E=y[N],F=y[N+1],S=[F[0]-E[0],F[1]-E[1],F[2]-E[2]],k=Math.hypot(S[0],S[1],S[2])||1,D=Math.abs(S[1])<.9*k?[0,1,0]:[1,0,0],x=[S[1]*D[2]-S[2]*D[1],S[2]*D[0]-S[0]*D[2],S[0]*D[1]-S[1]*D[0]],P=Math.hypot(x[0],x[1],x[2])||1;x=[x[0]/P,x[1]/P,x[2]/P];let V=[(S[1]*x[2]-S[2]*x[1])/k,(S[2]*x[0]-S[0]*x[2])/k,(S[0]*x[1]-S[1]*x[0])/k],B=n()*6.2832,z=(n()*2-1)*k*l,O=Math.cos(B)*z,K=Math.sin(B)*z;C.push([(E[0]+F[0])/2+x[0]*O+V[0]*K,(E[1]+F[1])/2+x[1]*O+V[1]*K,(E[2]+F[2])/2+x[2]*O+V[2]*K],F)}y=C,l*=.62}let b=y.length-1;for(let M=0;M<b;M++)s.push(y[M][0],y[M][1],y[M][2],y[M+1][0],y[M+1][1],y[M+1][2],h,d+(v-d)*(M/b));for(let M=0;M<g;M++){let C=1+Math.floor((.12+n()*.6)*(b-1)),N=y[C],E=[u[0]-f[0],u[1]-f[1],u[2]-f[2]],F=Math.hypot(E[0],E[1],E[2])*i*(.5+n()*.5)*(1-C/b+.25),S=Math.hypot(E[0],E[1],E[2])||1,k=[E[0]+(n()-.5)*1.4*S,E[1]+(n()-.5)*.5*S,E[2]+(n()-.5)*1.4*S],D=Math.hypot(k[0],k[1],k[2])||1,x=[N[0]+k[0]/D*F,N[1]+k[1]/D*F,N[2]+k[2]/D*F],P=d+(v-d)*(C/b);c(N,x,h*.5,Math.max(2,m-2),l*2.2,P,Math.min(1,P+.35),h>.6&&n()<.5?1:0)}};return c(e,o,1,t,r,0,1,a),new Float32Array(s)}var Fr=`
in vec3 position;                 // x: −1 … 1 across the ribbon, y: 0 … 1 along it
in vec4 aA;                       // one end, and the width
in vec4 aB;                       // the other end, and how bright
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uWidth;
out vec3 vS; out float vI;
void main() {
  vec4 a = viewMatrix * vec4(aA.xyz, 1.0), b = viewMatrix * vec4(aB.xyz, 1.0);
  vec2 d = b.xy - a.xy; float l = length(d); d = l > 1e-6 ? d / l : vec2(0.0, 1.0);
  float w = aA.w * uWidth, along = position.y * 2.0 - 1.0;
  vec4 e = mix(a, b, position.y);
  e.xy += vec2(-d.y, d.x) * position.x * w + d * along * w;        // wide enough for the glow, and past both ends so the joints close
  vS = vec3(position.x, along * (l * 0.5 + w) / w, l * 0.5 / w);
  vI = aB.w;
  gl_Position = projectionMatrix * e;
}
`,Cr=`
in vec3 vS; in float vI; out vec4 o;
uniform vec3 uColor; uniform vec3 uCore;
void main() {
  float cap = max(abs(vS.y) - vS.z, 0.0), r2 = vS.x * vS.x + cap * cap;
  o = vec4((uCore * exp(-r2 * 60.0) + uColor * exp(-r2 * 5.0) * 0.35) * vI, 1.0);
}
`;function vo({max:e=512,color:o=[3,5,14],core:n=[18,20,26],width:r=.03,order:t=10}={}){let a=new Float32Array(e*4),i=new Float32Array(e*4),s=new se({attributes:{position:{data:new Float32Array([-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0])},aA:{data:a,size:4,instanced:!0,dynamic:!0},aB:{data:i,size:4,instanced:!0,dynamic:!0}},instances:0}),c={uColor:{value:o},uCore:{value:n},uWidth:{value:r}},f=new J(s,ce({vertex:Fr,fragment:Cr,uniforms:c,blend:"add",depthWrite:!1,cull:"none"}));f.order=t;let u=[],h=0;return{node:f,geometry:s,uniforms:c,get flash(){return h},get count(){return u.length},strike(m,l,{random:d=Math.random,life:v=.34,power:g=1,width:y=1,...b}={}){let M=Nr(m,l,d,b);return u.push({pieces:M,age:0,life:v,power:g,width:y,seed:d()*100}),M},update(m){let l=0;h=0;for(let d=u.length-1;d>=0;d--){let v=u[d];if(v.age+=m,v.age>=v.life){u.splice(d,1);continue}let g=v.age/v.life,y=Math.exp(-g*7)+.55*Math.exp(-Math.pow((g-.32)*14,2))+.35*Math.exp(-Math.pow((g-.58)*14,2)),b=.8+.2*Math.sin(v.seed+v.age*190),M=v.power*y*b,C=v.age/.03;h=Math.max(h,M);for(let N=0;N<v.pieces.length&&l<e;N+=8){let E=v.pieces;E[N+7]>C||(a[l*4]=E[N],a[l*4+1]=E[N+1],a[l*4+2]=E[N+2],a[l*4+3]=E[N+6]*v.width,i[l*4]=E[N+3],i[l*4+1]=E[N+4],i[l*4+2]=E[N+5],i[l*4+3]=M*(.35+.65*E[N+6]),l++)}}s.instances=l,s.touch("aA"),s.touch("aB")},clear(){u.length=0,s.instances=0,h=0},dispose(){s.dispose()}}}var kr=`
in vec3 position;                 // x: −1 … 1 across the card, y: 0 … 1 up it
in vec4 aFoot;                    // where it stands, and half its width
in vec4 aShape;                   // height, a random number, how it leans (x, z)
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 cameraPosition;
uniform float uTime;
out vec2 vUv; out float vSeed;
void main() {
  vec3 to = cameraPosition - aFoot.xyz; to.y = 0.0;
  vec3 right = normalize(vec3(to.z, 0.0, -to.x) + vec3(1e-5, 0.0, 0.0));
  float y = position.y, sway = (sin(uTime * 6.3 + aShape.y * 40.0) + sin(uTime * 10.1 + aShape.y * 17.0)) * 0.09 * y * y;
  vec3 p = aFoot.xyz + right * ((position.x + sway) * aFoot.w) + vec3(aShape.z * y * y, y, aShape.w * y * y) * aShape.x;
  vUv = position.xy; vSeed = aShape.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`,Rr=`
in vec2 vUv; in float vSeed; out vec4 o;
uniform float uTime;
uniform vec3 uLook;               // speed, how blue its foot is, power
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 fire(float t) {
  vec3 c = mix(vec3(0.0), vec3(0.9, 0.08, 0.01), smoothstep(0.0, 0.25, t));
  c = mix(c, vec3(2.6, 0.62, 0.06), smoothstep(0.2, 0.55, t));
  c = mix(c, vec3(4.2, 2.3, 0.55), smoothstep(0.5, 0.8, t));
  return mix(c, vec3(6.0, 5.2, 3.6), smoothstep(0.8, 1.0, t));
}
void main() {
  float x = vUv.x, y = vUv.y, t = uTime * uLook.x + vSeed * 13.0;
  float n = vnoise(vec2(x * 1.7 + vSeed * 7.0, y * 2.6 - t * 1.7)) * 0.6 + vnoise(vec2(x * 3.9 - vSeed * 3.0, y * 5.4 - t * 2.9)) * 0.4;
  x += (n - 0.5) * 0.55 * y;                                                  // the tip wanders
  float width = pow(1.0 - y, 1.25) * (0.3 + 0.7 * smoothstep(0.0, 0.22, y));  // a teardrop: widest low down, a point on top
  float heat = 1.0 - abs(x) / max(width, 1e-3);
  heat = clamp(heat * (1.0 - 0.45 * y) + (n - 0.55) * 1.1 * y, 0.0, 1.0);     // the noise eats more of it the higher it gets
  float body = smoothstep(0.0, 0.22, heat);
  vec3 c = fire(pow(heat, 0.85) * (0.55 + 0.45 * (1.0 - y)));
  vec3 blue = mix(vec3(0.02, 0.06, 0.5), vec3(0.5, 1.3, 4.0), heat * heat);
  c = mix(c, blue, uLook.y * (1.0 - smoothstep(0.05, 0.42, y + (n - 0.5) * 0.2)));
  o = vec4(c * body * uLook.z, 1.0);
}
`;function go({max:e=16,speed:o=1,spirit:n=0,power:r=1,order:t=9}={}){let a=new Float32Array(e*4),i=new Float32Array(e*4),s=new se({attributes:{position:{data:new Float32Array([-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0])},aFoot:{data:a,size:4,instanced:!0,dynamic:!0},aShape:{data:i,size:4,instanced:!0,dynamic:!0}},instances:0}),c={uTime:{value:0},uLook:{value:[o,n,r]}},f=new J(s,ce({vertex:kr,fragment:Rr,uniforms:c,blend:"add",depthWrite:!1,cull:"none"}));return f.order=t,{node:f,geometry:s,uniforms:c,max:e,set(u,{position:h,width:m=.2,height:l=.8,seed:d=u*.618%1,lean:v=[0,0]}){a.set([h[0],h[1],h[2],m],u*4),i.set([l,d,v[0],v[1]],u*4),s.touch("aFoot"),s.touch("aShape")},get count(){return s.instances},set count(u){s.instances=Math.max(0,Math.min(e,u|0))},update(u){c.uTime.value+=u},dispose(){s.dispose()}}}function xo(e,o,{quality:n}){let r=n==="high",t=r?1:.6,a=new J,i=Ye(99),s=I=>{let p=i()*6.2832,_=Math.sqrt(i())*I;return[Math.cos(p)*_,Math.sin(p)*_]},c=e.uKeyDir.value,f=(I,p=0)=>(_,w,L)=>{let R=_*3,q=w.p[R],U=w.p[R+2],W=Math.hypot(q,U)+1e-4,G=o.gust*I/(1+W*W*3),H=Math.abs(G)*p*Math.max(0,W-.38);w.v[R]+=(-U*G-w.v[R]*.6-q/W*H)*L*2.2,w.v[R+2]+=(q*G-w.v[R+2]*.6-U/W*H)*L*2.2,p&&(w.v[R+1]+=Math.abs(o.gust)*.045*L*(.9-w.p[R+1]))},u=(I,p,_)=>{let w=Math.min(1,Math.abs(o.gust)/4);if(w<.02)return;let L=I*3,R=p.p[L],q=p.p[L+2],U=Math.hypot(R,q)+1e-4,W=p.seed[I],G=o.gust*.2*(.6+.4*W),H=(.42+W*.75-U)*2,$=Math.min(1,3.5*_)*w;p.v[L]+=(-q/U*G+R/U*H-p.v[L])*$,p.v[L+2]+=(R/U*G+q/U*H-p.v[L+2])*$,p.v[L+1]+=((.15+W*7.3%1*1.5-p.p[L+1])*.8-p.v[L+1])*$*.5},h=Te({max:110,look:"puff",sort:!0,order:14,fade:[.25,.65],key:[.85,.74,.6],ambient:[.1,.09,.1],keyDir:c,shape:[1.7,.95,1.1],force:f(1.4)}),m=Te({max:70,look:"puff",sort:!0,order:16,fade:[.3,.35],key:[.42,.44,.5],ambient:[.1,.11,.15],keyDir:c,shape:[1.5,.75,.5],force:f(.5)}),l=Te({max:Math.round(420*t),look:"streak",order:18,fade:[.05,.05],stretch:.03,force:f(.35)}),d=Te({max:260,look:"streak",order:19,fade:[.02,.5],stretch:.025}),v=Te({max:320,look:"streak",blend:"add",order:22,fade:[.02,.6],stretch:.035,force:f(1.8)}),g=Te({max:Math.round(520*t),look:"glow",order:20,fade:[.1,.1],force:u}),y=Te({max:60,look:"puff",sort:!0,order:13,fade:[.35,.5],key:[.4,.5,.62],ambient:[.16,.2,.26],keyDir:c,shape:[1.3,.8,.4],force:f(.8)}),b=Te({max:60,look:"puff",sort:!0,order:15,fade:[.25,.6],key:[.5,.3,.16],ambient:[.08,.06,.05],keyDir:c,shape:[1.9,.9,1.4],force:f(1.2)}),M=vo({max:420,color:[3,5.5,15],core:[20,22,28],width:.034,order:24}),C=go({max:9,speed:1.25,spirit:.6,power:0,order:21}),N=[h,m,l,d,v,g,y,b];a.add(y.node,h.node,b.node,m.node,l.node,d.node,g.node,C.node,v.node,M.node);let E=0,F=0,S=0,k=0,D=0,x=0,P=0,V=0,B=[0,1.4,0],z=(I,p,_,w)=>{for(I+=p*_;I>=1;)I-=1,w();return I};function O(I,p,_){let w=o.mix.fire>.5,L=_<.5?i()<.5*t?1:0:Math.round(7*_*t);for(let R=0;R<L;R++){let q=i()*6.2832,U=(.15+i()*.5)*Math.sqrt(_),W=(.7+i()*1.1)*Math.sqrt(_);d.emit({position:[I,ee+.01,p],velocity:[Math.cos(q)*U,W,Math.sin(q)*U],life:.3+i()*.3,size:.007+i()*.005,color:w?[2.4,.9,.25,.9]:[.95,.5,.3,.75],gravity:5.5})}}function K(I,p){let _=I.hit==="spoon"?p:I.to,w=Ye(I.seed);M.strike(I.from,_,{random:w,branches:3,jag:.2,detail:5,life:.42,fork:.5}),w()<.45&&M.strike(I.from,[I.from[0]+(w()-.5)*.9,Le+.08+w()*.12,I.from[2]+(w()-.5)*.9],{random:w,branches:1,detail:4,life:.22,power:.5,width:.7}),B=[(I.from[0]+_[0])/2,(I.from[1]+_[1])/2+.15,(I.from[2]+_[2])/2];for(let L=0;L<46*t;L++){let R=i()*6.2832,q=i()*2.4-.4,U=.5+i()*2.2;v.emit({position:_,velocity:[Math.cos(R)*U,q,Math.sin(R)*U],life:.2+i()*.45,size:.006+i()*.006,color:[5,7,14,1],colorEnd:[1.5,2.5,8,1],gravity:3.2,drag:2.4})}if(I.hit!=="spoon")for(let L=0;L<9;L++){let[R,q]=s(.07);h.emit({position:[_[0]+R,ee+.03,_[2]+q],velocity:[R*3,.5+i()*.5,q*3],life:1+i()*.8,size:[.04,.2],color:[1,1,1,.3],colorEnd:[1,1,1,0],drag:1.6,gravity:-.1})}return _}function le(I,p){for(let _=0;_<16;_++){let w=i()*6.2832,L=.2+i()*.5;d.emit({position:[I,ee+.01,p],velocity:[Math.cos(w)*L,.5+i()*.9,Math.sin(w)*L],life:.35+i()*.3,size:.006+i()*.006,color:[.85,.93,1,.9],gravity:5})}}function Y(I,p){let _=o.mix,w=1-o.ice,L=o.t;F=z(F,16*o.temp*w*(1-_.fire)*(.5+.5*t),I,()=>{let[A,j]=s(Ee*.8);h.emit({position:[A,ee+.02-o.funnel*.3,j],velocity:[A*.25,.2+i()*.22+_.storm*.25,j*.25],life:2.2+i()*1.4,size:[.035,.17+i()*.09],color:[1,1,1,.1+.06*i()],colorEnd:[1,1,1,0],drag:.5,gravity:-.05,spin:(i()-.5)*.8})}),S=z(S,9*_.storm*t+(_.storm>.3&&m.count<20?30:0),I,()=>{let[A,j]=s(.56),X=Le+.1+i()*i()*.3-Math.hypot(A,j)*.12,te=.5+i()*.5;m.emit({position:[A,X,j],velocity:[-j*.12,0,A*.12],life:5+i()*3,size:[.17+i()*.08,.27+i()*.1],color:[.3*te,.33*te,.42*te,.5*Math.min(1,_.storm*1.4)],spin:(i()-.5)*.15})}),k=z(k,330*t*_.storm*_.storm,I,()=>{let[A,j]=s(.52),X=3.4+i()*.9,te=Math.hypot(A,j)<Ee*1.05;l.emit({position:[A,Le+.02,j],velocity:[.12,-X,.04],life:(Le-(te?ee:Je+.02+(Math.hypot(A,j)<.6?.03:0)))/X,size:.0045,color:[.75,.84,1,.42]})});let R=Math.min(1,Math.abs(o.gust)/5)*_.frost;D=z(D,(85+160*R)*t*_.frost,I,()=>{let[A,j]=s(1.25);g.emit({position:[A,R>.3&&i()<.6?.1+i()*1.8:2.35+i()*.2,j],velocity:[(i()-.5)*.12,-.3-i()*.2,(i()-.5)*.12],life:7,size:.006+i()*.007,color:[.92,.96,1,.9],drag:.2})}),x=z(x,7*_.frost,I,()=>{let A=i()*6.2832,j=.32+i()*.25;y.emit({position:[Math.cos(A)*j,.05+i()*.1,Math.sin(A)*j],velocity:[Math.cos(A)*.09,-.01,Math.sin(A)*.09],life:4.5+i()*2,size:[.1,.34],color:[.8,.88,1,.11],colorEnd:[.8,.88,1,0],drag:.25,spin:(i()-.5)*.2})});let q=g.state;for(let A=0;A<q.count;A++){let j=q.p[A*3+1],X=Math.hypot(q.p[A*3],q.p[A*3+2]);(j<Je+.01||X<Ee&&j<ee+.01||X<.62&&X>.33&&j<.035)&&(q.age[A]=q.life[A])}let U=_.fire*w,W=o.spout*_.fire,G=o.spin>=0?1:-1;C.count=U>.02?9:0,C.uniforms.uLook.value[2]=Math.min(1,U*1.3)*(.62-.3*W);for(let A=0;A<9;A++){let j=A===0?0:A<4?.09:.17,X=A*2.4+o.phase*.5,te=.85+.15*Math.sin(L*(5+A)+A*2.1),Pe=Math.cos(X)*j*(1-W*.6),ne=Math.sin(X)*j*(1-W*.6);C.set(A,{position:[Pe,ee+.005-o.funnel*.35*(1-j/.2),ne],width:(.075+(A===0?.03:0))*(.6+.4*U),height:(A===0?.52:.4-j*.5)*U*te*(1+W*.9),seed:A*.137,lean:[-Math.sin(X)*G*W*.35-Pe*.8,Math.cos(X)*G*W*.35-ne*.8]})}C.update(I),P=z(P,(34+60*W)*t*U,I,()=>{let[A,j]=s(Ee*.7);v.emit({position:[A,ee+.05+i()*.25,j],velocity:[A*1.2+(i()-.5)*.3,.5+i()*.9+W*.7,j*1.2+(i()-.5)*.3],life:.7+i()*1.1,size:.004+i()*.005,color:[7,2.6,.5,1],colorEnd:[2,.25,.02,1],gravity:-.35,drag:.8})}),V=z(V,7*U,I,()=>{let[A,j]=s(.1);b.emit({position:[A,ee+.45+i()*.2+W*.5,j],velocity:[A*.4,.3+i()*.2,j*.4],life:2.4+i()*1.2,size:[.06,.26+i()*.1],color:[.2,.15,.12,.3],colorEnd:[.12,.1,.1,0],drag:.4,gravity:-.05,spin:(i()-.5)*.6})}),E=z(E,70*t*o.spout*_.storm,I,()=>{let A=i()*6.2832,j=o.spin>=0?1:-1,X=ee-o.funnel*.5;d.emit({position:[Math.cos(A)*.06,X,Math.sin(A)*.06],velocity:[-Math.sin(A)*j*.9+Math.cos(A)*.3,.8+i()*1.2,Math.cos(A)*j*.9+Math.sin(A)*.3],life:.35+i()*.35,size:.006+i()*.004,color:[.8,.86,1,.7],gravity:4.5}),i()<.25&&h.emit({position:[Math.cos(A)*.05,X+.1+i()*.5,Math.sin(A)*.05],velocity:[-Math.sin(A)*j*.5,.6,Math.cos(A)*j*.5],life:1.2+i(),size:[.04,.16],color:[.85,.9,1,.16],colorEnd:[.85,.9,1,0],drag:.6,gravity:-.1})}),M.update(I);let H=M.flash,$=[.55*H,.7*H,1*H];for(let A of[h,m,y,b])A.uniforms.uFlash.value=[B[0],B[1],B[2],1.1],A.uniforms.uFlashColor.value=[$[0]*2.4,$[1]*2.4,$[2]*2.4];for(let A of N)A.update(I,p);return{flash:H,flashAt:B}}return{root:a,update:Y,drop:O,strike:K,crack:le,bolts:M,flames:C,pools:N,dispose(){for(let I of N)I.dispose();M.dispose(),C.dispose()}}}var yo=e=>{let o=Math.hypot(e[0],e[1],e[2]);return[e[0]/o,e[1]/o,e[2]/o]},wo=[2.1,1.72,1.28],bo=[2.3,1.65,1.05],_o=[.028,.025,.028],Lt={calm:[3.9,.62,.34],storm:[5,.82,.2],frost:[4.3,.68,.36],fire:[4.7,.78,.22]};function Mo({quality:e="high",seed:o=7}={}){let n=e==="high",r=to({seed:o}),t={uTime:{value:0},uKeyDir:{value:yo([-.5,.62,.6])},uKey:{value:wo.slice()},uBackDir:{value:yo([.55,.38,-.75])},uBack:{value:bo.slice()},uAmbient:{value:_o.slice()},uFlash:{value:[0,0,0,0]},uFlashPos:{value:[0,1.4,0]},uFireLight:{value:[0,0,0]},uWeather:{value:[0,0,0,1]},uTea:{value:[0,0,0,0]},uLevel:{value:ee},uRadius:{value:Ee},tWater:{value:null},uWaterTexel:{value:[1/128,1/128]}},a=po(t),i=xo(t,r,{quality:e}),s=new J;s.add(a.root,i.root);let c=$n({quality:e,background:[.006,.004,.005],threshold:1.05,knee:.7});c.look.bloom=.6,c.look.vignette=.75;let f=Yn({amount:.07,frequency:24}),u=Xn({decay:.18}),h=Qn(),m=[0,1.4,3.5],l=[0,.62,0],d={dist:Lt.calm[0]*1.1,look:Lt.calm[1],rise:Lt.calm[2]},v=null,g=null,y=a.placeSpoon(-.35),b=-.35,M=null,C=0,N=0;c.before=({renderer:S,dt:k})=>{v||(v=Kn(S,{size:96,round:!0,speed:.48,damping:.992}),t.uWaterTexel.value=v.texel),v.damping=.992-.14*r.ice;let D=r.spin*Math.min(k,.05)/3;for(let x=0;x<3;x++)v.step(D);t.tWater.value=v.uniform.value};let E=(S,k,D,x)=>v?.drop(.5+S/Ee*.49,.5+k/Ee*.49,D,x);function F(S,k=1){S=Math.min(S,.05);let D=h.update(S);r.step(S*D),t.uTime.value+=S;let x=r.mix,P=Math.abs(r.spin);(P>.3||Math.abs(r.gust)>.3)&&(b+=(r.ice>.5?0:r.spin)*S),y=a.placeSpoon(b,1-.5*Math.min(1,P/6)),N+=S*P,N>.5&&r.ice<.5&&(N=0,E(Math.cos(b)*.13,Math.sin(b)*.13,.06,.06*Math.min(1,P/5)));for(let w of r.events.splice(0))w.type==="drop"?(E(w.x,w.z,.03+.022*w.size,-.42*Math.min(2.2,w.size)),i.drop(w.x,w.z,w.size)):w.type==="strike"?(w.at=i.strike(w,y),f.add(.55),u.fire(1),h.hold(.05),w.hit==="spoon"&&(E(Math.cos(b)*.1,Math.sin(b)*.1,.07,-.5),i.drop(Math.cos(b)*.1,Math.sin(b)*.1,1.2))):w.type==="crack"&&(i.crack(w.x,w.z),f.add(.12)),M?.(w);let V=i.update(S,g?.camera),B=1-.62*x.storm-.25*x.frost-.3*x.fire;for(let w=0;w<3;w++)t.uKey.value[w]=wo[w]*B*(1+(w===2?.35:w===0?-.2:0)*x.frost),t.uBack.value[w]=bo[w]*(1-.5*x.storm-.2*x.fire)*(1+(w===2?.5:w===0?-.25:0)*x.frost),t.uAmbient.value[w]=_o[w]*(1+.6*x.frost)+[.004,.008,.02][w]*x.storm+[.012,.018,.03][w]*x.frost;let z=V.flash;t.uFlash.value=[.55*z*1.7,.7*z*1.7,1*z*1.7,z],t.uFlashPos.value=V.flashAt;let O=.8+.2*Math.sin(t.uTime.value*11.3)*Math.sin(t.uTime.value*7.1+1.3),K=x.fire*(1-r.ice);t.uFireLight.value=[3.4*K*O,1.35*K*O,.32*K*O],t.uWeather.value=[x.storm,x.frost,x.fire,x.calm],t.uTea.value=[r.ice,r.funnel,r.phase,r.cracks];let le=a.column.value;le[0]=ee-r.funnel*.92,le[1]=x.storm>x.fire?Le+.1:ee+1.15,le[2]=r.spout,le[3]=r.spin>=0?1:-1,a.spout.visible=r.spout>.01&&x.storm>=x.fire,a.whirl.visible=r.spout>.01&&x.fire>x.storm,u.update(S);let Y=c.look;Y.flash=[.012*z,.018*z,.035*z],Y.aberration=u.value*.14,Y.exposure=1-.08*x.storm+.05*x.frost,Y.saturation=1-.12*x.frost+.05*x.fire,Y.shadows=[1-.1*x.storm-.06*x.frost+.04*x.fire,1-.02*x.storm,1+.14*x.storm+.1*x.frost-.06*x.fire],Y.lights=[1+.04*x.fire+.02*x.calm,1,1-.06*x.fire+.05*x.frost];let I=Lt[r.weather],p=Math.max(0,Math.min(1,(1.1-k)/.6));d.dist=pt(d.dist,I[0]*(1+.17*p),1.4,S),d.look=pt(d.look,I[1]+.04*p,1.4,S),d.rise=pt(d.rise,I[2],1.4,S);let _=.2*Math.sin(t.uTime.value*.16)+C*.5;if(m[0]=Math.sin(_)*Math.cos(d.rise)*d.dist,m[1]=d.look+Math.sin(d.rise)*d.dist,m[2]=Math.cos(_)*Math.cos(d.rise)*d.dist,l[1]=d.look,f.update(S),g){f.apply(g.camera,m,l);let w=g.camera.project([0,ee+.45,0]);Y.heat=[w[0]*.5+.5,w[1]*.5+.5,.2*(3.6/d.dist),K*(1+r.spout)]}}return{root:s,sim:r,lens:c,U:t,world:a,weather:i,step:F,rig:d,get tip(){return y},get ripples(){return v},get scale(){return g?.effects?.scale??1},attach(S){g=S},listen(S){M=S},lean(S){C=pt(C,S,.2,1)},pointOnTea(S,k){if(!g)return null;let D=g.camera.toGround(S,k,ee);return D&&Math.hypot(D[0],D[2])<Re*1.25?{x:D[0],z:D[2]}:null},dispose(){v?.dispose(),i.dispose()}}}function Eo({volume:e=.8,reverb:o=.3}={}){let n=null,r=null,t=null,a=!1,i=[];function s(m,l){let d=n.createBuffer(1,Math.ceil(n.sampleRate*m),n.sampleRate),v=d.getChannelData(0),g=0;for(let y=0;y<v.length;y++){let b=Math.random()*2-1;l?(g=(g+.02*b)/1.02,v[y]=g*3.5):v[y]=b}return d}function c(m=2.2){let l=n.createBuffer(2,Math.ceil(n.sampleRate*m),n.sampleRate);for(let d=0;d<2;d++){let v=l.getChannelData(d);for(let g=0;g<v.length;g++)v[g]=(Math.random()*2-1)*Math.pow(1-g/v.length,2.8)}return l}let f=(m,l)=>{if(!n.createStereoPanner)return m;let d=n.createStereoPanner();return d.pan.value=Math.max(-1,Math.min(1,l)),m.connect(d),d},u=(m,l)=>{if(m.connect(r),l>0){let d=n.createGain();d.gain.value=l,m.connect(d).connect(t)}};return{get ready(){return!!n},get muted(){return a},start(){if(n)return n.resume?.(),!0;let m=globalThis.AudioContext||globalThis.webkitAudioContext;if(!m)return!1;n=new m,r=n.createGain(),r.gain.value=a?0:e,r.connect(n.destination),t=n.createConvolver(),t.buffer=c();let l=n.createGain();l.gain.value=o,t.connect(l).connect(r);for(let d of i.splice(0))d();return!0},resume(){n?.resume?.()},suspend(){n?.suspend?.()},setMuted(m){a=!!m,r&&r.gain.setTargetAtTime(a?0:e,n.currentTime,.03)},tone(m,{dur:l=.6,type:d="sine",gain:v=.15,glideTo:g=0,wet:y=.4,delay:b=0,pan:M=0,attack:C=.01,lp:N=4e3}={}){if(!n||a)return;let E=n.currentTime+b,F=n.createOscillator(),S=n.createGain(),k=n.createBiquadFilter();F.type=d,F.frequency.setValueAtTime(m,E),g&&F.frequency.exponentialRampToValueAtTime(g,E+l),S.gain.setValueAtTime(0,E),S.gain.linearRampToValueAtTime(v,E+C),S.gain.exponentialRampToValueAtTime(1e-4,E+l),k.type="lowpass",k.frequency.value=N,F.connect(k).connect(S),u(f(S,M),y),F.start(E),F.stop(E+l+.05)},burst(m,{from:l=1200,to:d=80,gain:v=.5,pan:g=0,color:y="brown",filter:b="lowpass",q:M=.7,wet:C=.5,delay:N=0}={}){if(!n||a)return;let E=n.currentTime+N,F=n.createBufferSource(),S=n.createBiquadFilter(),k=n.createGain();F.buffer=s(m,y==="brown"),S.type=b,S.Q.value=M,S.frequency.setValueAtTime(l,E),S.frequency.exponentialRampToValueAtTime(Math.max(20,d),E+m),k.gain.setValueAtTime(v,E),k.gain.exponentialRampToValueAtTime(1e-4,E+m),F.connect(S).connect(k),u(f(k,g),C),F.start(E),F.stop(E+m)},bed({color:m="brown",filter:l="lowpass",freq:d=400,q:v=.7,gain:g=0,wet:y=.2}={}){let b=null,M=null,C=()=>{let N=n.createBufferSource();N.buffer=s(4,m==="brown"),N.loop=!0,b=n.createBiquadFilter(),b.type=l,b.frequency.value=d,b.Q.value=v,M=n.createGain(),M.gain.value=g,N.connect(b).connect(M),u(M,y),N.start()};return n?C():i.push(C),{set({gain:N,freq:E,q:F}={},S=.12){if(!M)return;let k=n.currentTime;N!==void 0&&M.gain.setTargetAtTime(Math.max(0,N),k,S),E!==void 0&&b.frequency.setTargetAtTime(Math.max(20,E),k,S),F!==void 0&&b.Q.setTargetAtTime(F,k,S)}}},drone({type:m="sawtooth",freq:l=110,gain:d=0,lp:v=800,wet:g=.1}={}){let y=null,b=null,M=null,C=()=>{y=n.createOscillator(),y.type=m,y.frequency.value=l,b=n.createBiquadFilter(),b.type="lowpass",b.frequency.value=v,M=n.createGain(),M.gain.value=d,y.connect(b).connect(M),u(M,g),y.start()};return n?C():i.push(C),{set({gain:N,freq:E,lp:F}={},S=.1){if(!M)return;let k=n.currentTime;N!==void 0&&M.gain.setTargetAtTime(Math.max(0,N),k,S),E!==void 0&&y.frequency.setTargetAtTime(Math.max(1,E),k,S),F!==void 0&&b.frequency.setTargetAtTime(Math.max(20,F),k,S)}}}}}function To(){let e=Eo({volume:.8,reverb:.32}),o=e.bed({color:"white",filter:"bandpass",freq:2800,q:.5,gain:0}),n=e.bed({color:"brown",filter:"bandpass",freq:420,q:1.2,gain:0,wet:.4}),r=e.bed({color:"brown",filter:"lowpass",freq:700,gain:0}),t=e.bed({color:"white",filter:"bandpass",freq:5200,q:2,gain:0,wet:.05}),a=0,i=0,s=[392,440,523,587,659,784,880,1047];return{start:()=>e.start(),setMuted:c=>e.setMuted(c),resume:()=>e.resume(),suspend:()=>e.suspend(),update(c,f){if(!e.ready)return;let u=c.mix,h=Math.abs(c.spin),m=Math.abs(c.gust),l=1-c.ice;if(o.set({gain:u.storm*u.storm*.11}),n.set({gain:.015+u.storm*.05+u.frost*(.03+m*.012)+c.spout*.1,freq:320+m*70+c.spout*500}),r.set({gain:u.fire*l*(.16+c.spout*.14),freq:500+c.spout*900}),t.set({gain:c.temp*l*.012+u.fire*l*.03}),i-=f,u.fire*l>.3&&i<=0&&(i=.04+Math.random()*.22,e.burst(.05,{from:3500,to:900,gain:.05+Math.random()*.08,color:"white",filter:"bandpass",q:3,pan:Math.random()-.5,wet:.2})),h>1&&c.ice<.5&&Math.abs(c.phase-a)>Math.PI){a=c.phase;let d=.5+Math.random()*.5;e.tone(2350*(.97+Math.random()*.06),{dur:.22,gain:.035*d,wet:.5,lp:9e3}),e.tone(3620,{dur:.14,gain:.014*d,wet:.5,lp:9e3})}},drop(c){c>=1&&(e.tone(820,{dur:.16,gain:.09,glideTo:1500,wet:.5}),e.burst(.12,{from:2400,to:600,gain:.08,color:"white",filter:"bandpass",q:1.5}))},strike(c){e.burst(.22,{from:7e3,to:1800,gain:.5,color:"white",filter:"highpass",wet:.6}),e.burst(2.6,{from:900,to:40,gain:.95,wet:.9,delay:.05}),e.burst(3.4,{from:240,to:30,gain:.5,wet:.9,delay:.5}),c==="spoon"&&e.tone(2350,{dur:1.1,gain:.08,wet:.8,lp:9e3})},crack(c){e.burst(.14,{from:6500,to:2200,gain:.3,color:"white",filter:"bandpass",q:2.5,wet:.5}),e.tone(1900-c*500,{dur:.35,gain:.07,glideTo:700,wet:.6,type:"triangle"})},weather(c){e.burst(1.1,{from:c==="frost"?5200:300,to:c==="frost"?900:1700,gain:.16,color:"white",filter:"bandpass",q:1.2,wet:.7}),e.tone({calm:294,storm:147,frost:587,fire:196}[c],{dur:1.6,gain:.07,type:"triangle",wet:.9,attack:.15})},seen(c){let f=s[Math.min(s.length-1,c-1)];e.tone(f,{dur:.9,gain:.09,wet:.9,type:"triangle"}),e.tone(f*1.5,{dur:1.1,gain:.06,delay:.1,wet:.9}),c>=8&&[523,659,784,1047,1319].forEach((u,h)=>e.tone(u,{dur:3,gain:.06,delay:.25+h*.12,wet:.95,attack:.2}))}}}function So(e){let o="",n=0,r=()=>it().find(t=>t.component===e)??null;return{decide(t){let a=r();if(!a||a.read("status")!=="brewing")return null;let i=a.read("seen"),s=a.read("weather"),c=a.read("glass"),f,u=Ie.find(m=>Me[m].some(l=>!i.includes(l)));u?s!==u?(a.act("setWeather",u),f=`read("seen") → ${i.length} of 8 → act("setWeather", "${u}")`):i.includes(Me[u][0])?(a.act("stir",1,1),u==="frost"&&t-n>1.2&&(n=t,a.act("tap",.05,.02)),f=`read("glass") → spin ${Math.round(Math.abs(c.spin)+Math.abs(u==="frost"?c.gust:0))} → act("stir", 1) for ${Me[u][1]}`):f=`read("glass") → waiting for ${Me[u][0]} (temperature ${c.temperature})`:f='read("seen") → 8 of 8 → nothing left to do';let h=f.replace(/\d+(\.\d+)?/g,"#");return h===o?null:(o=h,f)}}}var je={title:"Storm in a Tea Glass",tag:"Four kinds of weather. One glass of tea.",story:"Pick the weather, then stir. Each weather has a second face that only shows when the tea is turning: there are eight things to meet in this glass.",start:"Pour the tea",howTouch:"Go round the glass with a thumb to stir. Tap the tea for a drop.",howMouse:"Drag round the glass to stir. Click the tea for a drop.",weather:{calm:"Calm",storm:"Storm",frost:"Frost",fire:"Fire"},icon:{calm:"☕",storm:"⛈",frost:"❄",fire:"🔥"},names:{steam:"Steam",whirlpool:"Whirlpool",thunder:"Thunderstorm",waterspout:"Waterspout",frost:"Hard frost",blizzard:"Blizzard",flambe:"Flambé",firewhirl:"Fire whirl"},hints:{calm:"Stir it. Hard.",storm:"Stir up the storm.",frost:"The tea is ice now: tap it, or stir the air.",fire:"Stir the flames.",done:"All eight. The glass is yours."},met:"met",almanac:"Almanac",sound:"Sound",quality:"Picture",high:"High",low:"Light",agent:"Let an agent brew",agentOn:"Agent is brewing",agentNote:"It only reads what the page declares readable and calls the four actions it declares.",loading:"Warming the glass"};function Ao(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let o=new URLSearchParams(location.search).get("q");if(o==="high"||o==="low")return o}catch{}return"high"}var zt=()=>typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;function No(e){return e==="high"?zt()?1.5:1.75:zt()?1.1:1.25}function Fo(e,o){let n=new URL(location.href);n.hash="",n.searchParams.set(e,o),location.href=n.toString()}function Co(e=800){Gt().length>e&&Fn()}function ko(e,o={}){globalThis.clarity={aiDiscover:it,getAIAuditLog:Gt,clock:ye,game:()=>it().find(n=>n.component===e)??null,...o}}var Lr=0,Ro=(e,o)=>({id:++Lr,kind:e,text:o,born:Date.now()});function Lo(e,o,n){let r={turn:0,live:!1,x:0},t=null,a=0,i=0,s=-1,c=u=>{let h=e.getBoundingClientRect();return[(u.clientX-h.left)/h.width*2-1,-((u.clientY-h.top)/h.height*2-1),h.width/h.height]};e.addEventListener("pointerdown",u=>{s=u.pointerId,r.live=!0,i=0,a=performance.now(),t=null,r.turn=0;try{e.setPointerCapture(s)}catch{}}),e.addEventListener("pointermove",u=>{let[h,m,l]=c(u);if(r.x=h,!r.live||u.pointerId!==s)return;let d=o(),v=(h-d[0])*l,g=m-d[1],y=performance.now();if(Math.hypot(v,g)>.06){let b=Math.atan2(-g,v);if(t){let M=b-t.a;for(;M>Math.PI;)M-=2*Math.PI;for(;M<-Math.PI;)M+=2*Math.PI;let C=Math.max(.004,(y-t.t)/1e3);r.turn+=(M/C-r.turn)*.35,i+=Math.abs(M)}t={a:b,t:y}}});let f=u=>{if(u.pointerId===s){if(r.live&&i<.25&&performance.now()-a<350){let[h,m]=c(u);n(h,m)}r.live=!1,r.turn=0,t=null}};return e.addEventListener("pointerup",f),e.addEventListener("pointercancel",f),e.style.touchAction="none",r.settle=()=>{t&&performance.now()-t.t>140&&(r.turn*=.6)},r}function zo({children:e}={}){return st(()=>{let o=ae("title"),n=ae(Ao()),r=ae("calm"),t=ae([]),a=ae({weather:"calm",temperature:.62,ice:0,spin:0,gust:0,funnel:0,spout:0,charge:0,strikes:0,struck:"",waves:0}),i=ae([]),s=ae(!0),c=ae(!1),f=ae(zt()),u=ae(!1),h=ae([]),m=He(()=>je),l=He(()=>t.get().length>=8?je.hints.done:je.hints[r.get()]),d=He(()=>Ie.map(T=>({id:T,name:je.weather[T],icon:je.icon[T],on:T===r.get(),rest:t.get().includes(Me[T][0]),stirred:t.get().includes(Me[T][1])}))),v=He(()=>t.get().map(T=>je.names[T])),g=Mo({quality:n.get()}),y=To(),b=So("TeaStorm"),M=[0,0],C=null,N=null,E=0,F=0;function S(){s.set(!s.get()),y.setMuted(!s.get())}function k(){u.set(!u.get()),h.set([])}function D(T){T!==n.get()&&Fo("q",T)}function x(T,Q){i.set([Ro(T,Q),...i.get()].slice(0,3))}function P(){if(C){let T=C.camera.project([0,ee,0]);M[0]=T[0],M[1]=T[1]}return M}function V(T,Q){if(o.get()!=="brewing"||u.get())return;let fe=g.pointOnTea(T,Q);fe&&Y(fe.x,fe.z)}function B(T){T.type==="strike"?y.strike(T.hit):T.type==="drop"?y.drop(T.size):T.type==="crack"?y.crack(T.cracks):T.type==="weather"?y.weather(T.name):T.type==="seen"&&o.get()==="brewing"&&(y.seen(T.count),x("met",m.get().names[T.name]+"  ·  "+T.count+" / 8"),T.count===8&&x("done",m.get().hints.done))}function z(T){let Q=g.sim;if(o.get()==="title"&&(Q.seen.length=0),N&&(N.settle(),N.live&&!u.get()&&o.get()==="brewing"&&Math.abs(N.turn)>.8&&Q.stir(Math.max(-1,Math.min(1,N.turn/7)),.25),g.lean(N.live||f.get()?0:N.x)),u.get()&&o.get()==="brewing"&&(F=F+T,F>.25)){F=0;let fe=b.decide(ye.elapsed);fe&&h.set([{id:Math.random(),text:fe},...h.get()].slice(0,4)),Co()}g.step(T,C?C.camera.aspect:1),y.update(Q,T),i.get().length&&Date.now()-i.get()[i.get().length-1].born>3800&&i.set(i.get().slice(0,-1)),E=E+T,!(E<.1)&&(E=0,r.get()!==Q.weather&&r.set(Q.weather),a.set(Q.report()),o.get()==="brewing"&&Q.seen.length!==t.get().length&&t.set(Q.seen.slice()))}function O(){y.start(),g.sim.seen.length=0,t.set([]),o.set("brewing"),ye.paused&&ye.resume()}function K(T){o.get()==="brewing"&&g.sim.setWeather(T)&&r.set(T)}function le(T,Q){o.get()==="brewing"&&g.sim.stir(T,Q===void 0?3:Q)}function Y(T,Q){o.get()==="brewing"&&g.sim.tap(T===void 0?0:T,Q===void 0?0:Q)}let I=mn({class:"tea-scene",root:g.root,dpr:He(()=>No(n.get())),camera:{fov:30,near:.3,far:40},effects:g.lens,onCreated:T=>{C=T,g.attach(T),N=Lo(T.canvas,P,V),c.set(!0)}}),p=ie(()=>t.get().length),_=document.createElement("b");_.setAttribute("data-testid","met"),_.appendChild(p);let w=ie(()=>"/ 8 "+m.get().met),L=document.createElement("span");L.appendChild(w);let R=document.createElement("div");R.className="tea-count",oe(()=>{Fe(R,"title",m.get().almanac)}),R.appendChild(_),R.appendChild(L);let q=document.createTextNode("🤖"),U=document.createElement("button");oe(()=>Ce(U,"tea-chip"+(u.get()?" on":""))),U.setAttribute("data-testid","agent"),U.addEventListener("click",T=>{k()}),oe(()=>{Fe(U,"title",m.get().agent)}),oe(()=>{Fe(U,"aria-label",m.get().agent)}),U.appendChild(q);let W=ie(()=>s.get()?"🔊":"🔇"),G=document.createElement("button");G.className="tea-chip",G.addEventListener("click",T=>{S()}),oe(()=>{Fe(G,"aria-label",m.get().sound)}),G.appendChild(W);let H=ie(()=>n.get()==="high"?"HQ":"LQ"),$=document.createElement("button");$.className="tea-chip text",$.addEventListener("click",T=>{D(n.get()==="high"?"low":"high")}),oe(()=>{Fe($,"title",m.get().quality)}),oe(()=>{Fe($,"aria-label",m.get().quality)}),$.appendChild(H);let A=document.createElement("div");A.className="tea-top",A.appendChild(U),A.appendChild(G),A.appendChild($);let j=document.createElement("div");j.className="tea-hud",j.appendChild(R),j.appendChild(A);let X=Tt(()=>i.get(),T=>T?.id,(T,Q)=>{let fe=ie(()=>T.get().text),de=document.createElement("div");return oe(()=>Ce(de,"tea-toast "+T.get().kind)),de.appendChild(fe),Ke(de)},i),te=document.createElement("div");te.className="tea-toasts",te.setAttribute("aria-live","polite"),te.appendChild(X);let Pe=Ht(()=>u.get()&&o.get()==="brewing",()=>{let T=ie(()=>"🤖 "+m.get().agentOn),Q=document.createElement("b");Q.appendChild(T);let fe=ie(()=>m.get().agentNote),de=document.createElement("p");de.appendChild(fe);let et=Tt(()=>h.get(),ge=>ge?.id,(ge,Ve)=>{let ue=ie(()=>ge.get().text),tt=document.createElement("li");return tt.appendChild(ue),Ke(tt)},h),be=document.createElement("ul");be.appendChild(et);let ve=document.createElement("div");return ve.className="tea-agent",ve.appendChild(Q),ve.appendChild(de),ve.appendChild(be),Ke(ve)}),ne=ie(()=>l.get()),xt=document.createElement("div");xt.className="tea-hint",xt.setAttribute("data-testid","hint"),xt.appendChild(ne);let Po=Tt(()=>d.get(),T=>T?.id,(T,Q)=>{let fe=ie(()=>T.get().icon),de=document.createElement("i");de.appendChild(fe);let et=ie(()=>T.get().name),be=document.createElement("span");be.appendChild(et);let ve=document.createElement("u");oe(()=>Ce(ve,T.get().rest?"met":""));let ge=document.createElement("u");oe(()=>Ce(ge,T.get().stirred?"met":""));let Ve=document.createElement("em");Ve.appendChild(ve),Ve.appendChild(ge);let ue=document.createElement("button");return oe(()=>Ce(ue,"tea-weather "+T.get().id+(T.get().on?" on":""))),oe(()=>{Fe(ue,"data-testid","weather-"+T.get().id)}),ue.addEventListener("click",tt=>{K(T.get().id)}),ue.appendChild(de),ue.appendChild(be),ue.appendChild(Ve),Ke(ue)},d),Pt=document.createElement("div");Pt.className="tea-weathers",Pt.appendChild(Po);let yt=document.createElement("div");yt.className="tea-bar",yt.appendChild(xt),yt.appendChild(Pt);let Do=Ht(()=>o.get()==="title",()=>{let T=document.createTextNode("Clarity.js · @clarity-js/gl · made with the skill pack"),Q=document.createElement("div");Q.className="tea-kicker",Q.appendChild(T);let fe=ie(()=>m.get().title),de=document.createElement("h1");de.className="tea-title",de.appendChild(fe);let et=ie(()=>m.get().tag),be=document.createElement("p");be.className="tea-tag",be.appendChild(et);let ve=ie(()=>m.get().story),ge=document.createElement("p");ge.className="tea-story",ge.appendChild(ve);let Ve=ie(()=>m.get().start),ue=document.createElement("button");ue.className="tea-cta",ue.setAttribute("data-testid","start"),ue.addEventListener("click",zr=>{O()}),ue.appendChild(Ve);let tt=ie(()=>f.get()?m.get().howTouch:m.get().howMouse),Wt=document.createElement("div");Wt.className="tea-how",Wt.appendChild(tt);let Se=document.createElement("div");Se.className="tea-panel",Se.appendChild(Q),Se.appendChild(de),Se.appendChild(be),Se.appendChild(ge),Se.appendChild(ue),Se.appendChild(Wt);let Ot=document.createElement("div");return Ot.className="tea-overlay",Ot.appendChild(Se),Ke(Ot)}),Wo=ie(()=>m.get().loading),Oo=document.createTextNode("…"),wt=document.createElement("div");oe(()=>Ce(wt,"tea-loading"+(c.get()?" gone":""))),wt.appendChild(Wo),wt.appendChild(Oo);let Uo=document.createTextNode("Clarity.js · own renderer"),Dt=document.createElement("div");Dt.className="tea-credit",Dt.appendChild(Uo);let me=document.createElement("div");return oe(()=>Ce(me,"tea is-"+r.get()+(o.get()==="brewing"?" is-brewing":""))),me.appendChild(I),me.appendChild(j),me.appendChild(te),me.appendChild(Pe),me.appendChild(yt),me.appendChild(Do),me.appendChild(wt),me.appendChild(Dt),jt(()=>{ko("TeaStorm",{storm:g,sim:g.sim,scene:()=>C}),g.listen(T=>B(T)),dn(T=>z(T))}),me.__clarity_ai__={component:"TeaStorm",readable:{status:()=>{let T=_e(o.get());return he({type:"read",component:"TeaStorm",field:"status",value:T}),T},weather:()=>{let T=_e(r.get());return he({type:"read",component:"TeaStorm",field:"weather",value:T}),T},seen:()=>{let T=_e(t.get());return he({type:"read",component:"TeaStorm",field:"seen",value:T}),T},glass:()=>{let T=_e(a.get());return he({type:"read",component:"TeaStorm",field:"glass",value:T}),T}},snapshot:()=>{let T={status:_e(o.get()),weather:_e(r.get()),seen:_e(t.get()),glass:_e(a.get())};return he({type:"snapshot",component:"TeaStorm",value:T}),T},read(T){if(Object.prototype.hasOwnProperty.call(this.readable,T))return this.readable[T]();Cn("TeaStorm",T,"read")},actionable:{start:(...T)=>(he({type:"act",component:"TeaStorm",action:"start",args:T}),at(()=>O(...T))),setWeather:(...T)=>(he({type:"act",component:"TeaStorm",action:"setWeather",args:T}),at(()=>K(...T))),stir:(...T)=>(he({type:"act",component:"TeaStorm",action:"stir",args:T}),at(()=>le(...T))),tap:(...T)=>(he({type:"act",component:"TeaStorm",action:"tap",args:T}),at(()=>Y(...T)))},act(T,...Q){if(Object.prototype.hasOwnProperty.call(this.actionable,T))return this.actionable[T](...Q);throw he({type:"unknown_action",component:"TeaStorm",action:T}),new Error("[Clarity AI] Unknown action '"+T+"' on TeaStorm. Declared: start, setWeather, stir, tap")},batch(T){return T(this)},forbidden:[]},me},"TeaStorm")}An(zo,document.getElementById("app"));
