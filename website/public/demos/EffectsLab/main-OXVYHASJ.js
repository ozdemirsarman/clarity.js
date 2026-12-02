var _e=null,ue=null,rt=0,pt=!1,$n=1,$e=new Set,je=class{constructor(e=ue){this.id=$n++,this.parent=e,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=e?e.ctx:null,this.onError=null,e&&(e.children??(e.children=new Set)).add(this)}disposeChildren(){if(this.children){const e=[...this.children];this.children=null;for(let n=e.length-1;n>=0;n--)e[n].dispose()}if(this.disposers){const e=this.disposers;this.disposers=null;for(let n=e.length-1;n>=0;n--)try{e[n]()}catch(r){console.error("[Clarity cleanup]",r)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function Me(e,n,r){const a=ue,t=_e;ue=e,_e=n;try{return r()}finally{ue=a,_e=t}}function jn(e,n){for(let r=n;r;r=r.parent)if(typeof r.onError=="function"){r.onError(e);return}throw e}function $t(e){_e&&!_e.disposed&&(e._subscribers.add(_e),_e._deps.add(e))}function jt(e){for(const n of[...e._subscribers])n._mark()}function Vt(){if(rt>0||pt)return;pt=!0;let e=null,n=0;try{for(;$e.size>0;){if(++n>1e5)throw $e.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");const r=[...$e].sort((a,t)=>a.id-t.id);$e.clear();for(const a of r)if(!a.disposed)try{a._run()}catch(t){e??(e=t)}}}finally{pt=!1}if(e)throw e}function at(e){for(const n of e._deps)n._subscribers.delete(e);e._deps.clear()}function de(e){let n=e;const r=new Set,a=()=>{r.size&&(jt(t),Vt())},t={get(){return $t(t),n},set(o){return Object.is(n,o)||(n=o,a()),o},notify(){ot++,a()},_notifyQuiet:a,update(o){return t.set(o(n))},peek(){return n},subscribe(o){let s=!0;return Se(()=>{const i=t.get();if(s){s=!1;return}Ge(()=>o(i))})},_type:"signal",_subscribers:r};return t}function Se(e){const n=new je(ue);n._type="effect",n._fn=e,n._deps=new Set,n._cleanup=null,n._mark=()=>{n.disposed||$e.add(n)},n._run=()=>{if(!n.disposed){if(n.disposeChildren(),n._cleanup){const t=n._cleanup;n._cleanup=null;try{t()}catch(o){console.error("[Clarity effect cleanup]",o)}}at(n);try{const t=Me(n,n,e);typeof t=="function"&&(n._cleanup=t)}catch(t){jn(t,n.parent)}}};const r=n.dispose.bind(n);n.dispose=()=>{if(!n.disposed&&(r(),$e.delete(n),at(n),n._cleanup)){const t=n._cleanup;n._cleanup=null;try{t()}catch(o){console.error("[Clarity effect cleanup]",o)}}},n._run();const a=()=>n.dispose();return a._effect=n,a}function Ve(e){let n;const a={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){a._dirty||(a._dirty=!0,jt(a))},get(){return $t(a),a._dirty&&(at(a),n=Me(ue,a,e),a._dirty=!1),n},peek(){return a._dirty&&(at(a),n=Me(ue,a,e),a._dirty=!1),n}};return a}function Gt(e){rt++;try{return e()}finally{rt--,rt===0&&Vt()}}function Ge(e){const n=_e;_e=null;try{return e()}finally{_e=n}}function mt(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var ot=0;function vt(){return ue}function Fe(e){return ue&&(ue.disposers??(ue.disposers=[])).push(e),e}function Wt(e){ue&&(ue.mounts??(ue.mounts=[])).push(e)}function Je(e){if(!e||e.disposed)return;if(e.children)for(const r of[...e.children])Je(r);if(e.mounted)return;e.mounted=!0;const n=e.mounts;if(e.mounts=null,!!n)for(const r of n)try{const a=Me(e,null,r);typeof a=="function"&&(e.disposers??(e.disposers=[])).push(a)}catch(a){console.error("[Clarity onMount]",a)}}var ze=new Set;function Vn(){return[...ze].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function Gn(e,n,r={}){if(!n)throw new Error("[Clarity] mount: container element not found");n.innerHTML="";const a=new je(null);let t;try{t=Me(a,null,()=>e(r))}catch(l){throw a.dispose(),l}if(!Kt(t))return a.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};const o=t.nodeType===11?[...t.childNodes]:[t];n.appendChild(t);for(const l of o)l.__clarity_ai__&&ze.add(l);Je(a);for(const l of o)Wn(l);let s=!1;const i=()=>{if(!s){s=!0,a.dispose();for(const l of o)ze.delete(l),Hn(l),l.parentNode&&l.parentNode.removeChild(l)}};return globalThis.__clarity_hmr__?.roots.add({ComponentFn:e,container:n,props:r,unmount:i}),i}function Wn(e){if(!e)return;const n=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(const r of n)if(r.__clarity_ai__&&ze.add(r),typeof r.__clarity_mount__=="function"&&!r.__clarity_mounted__){r.__clarity_mounted__=!0;try{r.__clarity_mount__()}catch(a){console.error("[Clarity onMount]",a)}}}function Hn(e){if(!e)return;const n=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(const r of n)if(typeof r.__clarity_cleanup__=="function"&&!r.__clarity_cleaned__){r.__clarity_cleaned__=!0,ze.delete(r);try{r.__clarity_cleanup__()}catch(a){console.error("[Clarity onCleanup]",a)}}}var Ht=null;function Xn(e){Ht?Ht._mounts.push(e):ue?Wt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Xt=[],gt=new Set,bt=!1;function it(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(qt):Object.fromEntries(Object.entries(e).map(([n,r])=>[n,qt(r)])))}catch{return Object.freeze(e)}}function qt(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function De(e){const n=Object.freeze({...e,timestamp:Date.now()});return Xt.push(n),gt.forEach(r=>{try{r(n)}catch{}}),n}function Yt(e){return Gt(()=>{const n=bt;bt=!0;try{return e()}finally{bt=n}})}function qn(){return[...Xt]}function Yn(e){return gt.add(e),()=>gt.delete(e)}var Kn=class extends Error{constructor(e,n={}){super(e),this.name="ClarityAIForbiddenError",this.component=n.component,this.field=n.field,this.kind=n.kind}};function Zn(e,n,r="access"){throw De({type:"forbidden_"+r,component:e,field:n}),new Kn(`[Clarity AI] Forbidden: an agent attempted to ${r} '${n}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:n,kind:r})}var Jn="http://www.w3.org/2000/svg";function Kt(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function We(e){if(e==null||e===!1||e===!0)return null;if(Kt(e))return e;if(Array.isArray(e)){const n=document.createDocumentFragment();for(const r of e.flat(1/0)){const a=We(r);a&&n.appendChild(a)}return n}return document.createTextNode(String(e))}function Zt(...e){if(e.length===1)return e[0]??null;const n=document.createDocumentFragment();for(const r of e)r&&n.appendChild(r);return n}function Jt(e){const n=document.createComment(e),r=document.createComment("/"+e),a=document.createDocumentFragment();return a.appendChild(n),a.appendChild(r),{start:n,end:r,frag:a}}function Qn(e,n){const r=n.parentNode;if(!r)return;let a=e.nextSibling;for(;a&&a!==n;){const t=a.nextSibling;r.removeChild(a),a=t}}function er(e,n){e&&n.parentNode&&n.parentNode.insertBefore(e,n)}function Qt(e){return!!(e&&e.isConnected)}function Oe(e,n){const r=new je(ue);r.name=n;const a=Me(r,null,e);return a&&typeof a=="object"&&a.nodeType===1&&(a.__clarity_owner__=r,a.__clarity_cleanup__=()=>r.dispose(),a.__clarity_mount__=()=>Je(r),a.__clarity_ai__&&((r.mounts??(r.mounts=[])).unshift(()=>{ze.add(a)}),(r.disposers??(r.disposers=[])).push(()=>{ze.delete(a)}))),a}function tr(e,n,r="clarity:block"){const{start:a,end:t,frag:o}=Jt(r),s=ue;let i=null,l,u=!0;return Se(()=>{const c=e();!u&&Object.is(c,l)||(u=!1,l=c,Ge(()=>{i&&(i.dispose(),i=null),Qn(a,t),i=new je(s);const g=We(Me(i,null,()=>n(c)));er(g,t),Qt(t)&&Je(i)}))}),o}function nr(e,n,r){return tr(()=>!!e(),a=>a?n():r?r():null,"clarity:when")}function rr(e,n,r,a){const{start:t,end:o,frag:s}=Jt("clarity:list"),i=new je(ue);let l=[],u=new Map,c=ot;const g=m=>m.start??m.node,v=(m,b)=>{const w=o.parentNode;if(!w)return;if(!m.start){w.insertBefore(m.node,b);return}let _=m.start;for(;_;){const M=_.nextSibling;if(w.insertBefore(_,b),_===m.end)break;_=M}},f=m=>{m.owner.dispose();const b=o.parentNode;if(!m.start){m.node?.parentNode?.removeChild(m.node);return}let w=m.start;for(;w;){const _=w.nextSibling;if(w.parentNode?.removeChild(w),w===m.end)break;w=_}},d=(m,b,w)=>{const _={key:w,item:de(m),index:de(b),owner:new je(i),pos:-1};a&&a._type==="signal"&&(_.item._source=a);let M=We(Me(_.owner,null,()=>r(_.item,_.index)));if(M||(M=document.createTextNode("")),M.nodeType===11){_.start=document.createComment("row"),_.end=document.createComment("/row");const B=document.createDocumentFragment();B.appendChild(_.start),B.appendChild(M),B.appendChild(_.end),_.frag=B}else _.node=M;return _};return Se(()=>{let m=e();m==null?m=[]:Array.isArray(m)||(m=typeof m[Symbol.iterator]=="function"?Array.from(m):[]),Ge(()=>{l.forEach((P,T)=>{P.pos=T});const b=c!==ot,w=new Array(m.length),_=[];for(let P=0;P<m.length;P++){const T=m[P],D=n?n(T,P):T,j=u.get(D);let x=j&&j.length?j.shift():null;x?(b&&Object.is(x.item.peek(),T)?x.item._notifyQuiet():x.item.set(T),x.index.set(P)):(x=d(T,P,D),_.push(x)),w[P]=x}for(const P of u.values())for(const T of P)f(T);const M=w.map(P=>P.pos>=0&&!_.includes(P)?P.pos:-1),B=ar(M);let $=o;for(let P=w.length-1;P>=0;P--){const T=w[P];T.frag?(o.parentNode?.insertBefore(T.frag,$),T.frag=null):B[P]||v(T,$),$=g(T)}l=w,c=ot,u=new Map;for(const P of l){const T=u.get(P.key);T?T.push(P):u.set(P.key,[P])}if(_.length&&Qt(o))for(const P of _)Je(P.owner)})}),s}function ar(e){const n=e.length,r=new Array(n).fill(!1),a=[],t=new Array(n).fill(-1);for(let s=0;s<n;s++){const i=e[s];if(i<0)continue;let l=0,u=a.length;for(;l<u;){const c=l+u>>1;e[a[c]]<i?l=c+1:u=c}l>0&&(t[s]=a[l-1]),a[l]=s}let o=a.length?a[a.length-1]:-1;for(;o>=0;)r[o]=!0,o=t[o];return r}function or(e){if(typeof e!="function")return We(e)??document.createTextNode("");let n=null,r=null;const a=o=>{if(!r){r=o;return}const s=r[0],i=s.parentNode;if(i){const l=new Set(o);for(const u of o)i.insertBefore(u,s);for(const u of r)!l.has(u)&&u.parentNode===i&&i.removeChild(u)}r=o};if(Se(()=>{const o=e();if(o==null||typeof o!="object"){const l=o==null?"":String(o);if(n&&r&&r.length===1&&r[0]===n){n.data!==l&&(n.data=l);return}n=document.createTextNode(l),a([n]);return}const s=We(o);let i=s?s.nodeType===11?[...s.childNodes]:[s]:[];i.length===0&&(i=[document.createTextNode("")]),n=null,a(i)}),r.length===1)return r[0];const t=document.createDocumentFragment();for(const o of r)t.appendChild(o);return t}function en(e,n,r){if(n==="value"){const a=r==null?"":String(r);e.value!==a&&(e.value=a)}else e[n]=!!r}function tn(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(tn).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(n=>e[n]).join(" "):String(e)}function ir(e,n,r){const a=[tn(n),r].filter(Boolean).join(" ");e.namespaceURI===Jn||typeof e.className!="string"?e.setAttribute("class",a):e.className!==a&&(e.className=a)}var nn={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,r){const a=Math.sin(r/2);return e[0]=n[0]*a,e[1]=n[1]*a,e[2]=n[2]*a,e[3]=Math.cos(r/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,r){const a=n[0],t=n[1],o=n[2],s=n[3],i=r[0],l=r[1],u=r[2],c=r[3];return e[0]=a*c+s*i+t*u-o*l,e[1]=t*c+s*l+o*i-a*u,e[2]=o*c+s*u+a*l-t*i,e[3]=s*c-a*i-t*l-o*u,e},slerp(e,n,r,a){let t=r[0],o=r[1],s=r[2],i=r[3],l=n[0]*t+n[1]*o+n[2]*s+n[3]*i;l<0&&(l=-l,t=-t,o=-o,s=-s,i=-i);let u=1-a,c=a;if(l<.9995){const b=Math.acos(l),w=Math.sin(b);u=Math.sin((1-a)*b)/w,c=Math.sin(a*b)/w}const g=n[0]*u+t*c,v=n[1]*u+o*c,f=n[2]*u+s*c,d=n[3]*u+i*c,m=Math.hypot(g,v,f,d)||1;return e[0]=g/m,e[1]=v/m,e[2]=f/m,e[3]=d/m,e},look(e,n,r=[0,1,0]){let a=n[0],t=n[1],o=n[2],s=Math.hypot(a,t,o);if(s<1e-9)return e;a/=s,t/=s,o/=s;let i=r[1]*o-r[2]*t,l=r[2]*a-r[0]*o,u=r[0]*t-r[1]*a;s=Math.hypot(i,l,u),s<1e-6&&(i=1,l=0,u=0,s=1),i/=s,l/=s,u/=s;const c=t*u-o*l,g=o*i-a*u,v=a*l-t*i,f=i+g+o;if(f>0){const d=Math.sqrt(f+1)*2;e[3]=d/4,e[0]=(v-t)/d,e[1]=(a-u)/d,e[2]=(l-c)/d}else if(i>g&&i>o){const d=Math.sqrt(1+i-g-o)*2;e[3]=(v-t)/d,e[0]=d/4,e[1]=(c+l)/d,e[2]=(a+u)/d}else if(g>o){const d=Math.sqrt(1+g-i-o)*2;e[3]=(a-u)/d,e[0]=(c+l)/d,e[1]=d/4,e[2]=(t+v)/d}else{const d=Math.sqrt(1+o-i-g)*2;e[3]=(l-c)/d,e[0]=(a+u)/d,e[1]=(t+v)/d,e[2]=d/4}return e},fromEulerYXZ(e,n,r,a){const t=Math.cos(n/2),o=Math.cos(r/2),s=Math.cos(a/2),i=Math.sin(n/2),l=Math.sin(r/2),u=Math.sin(a/2);return e[0]=i*o*s+t*l*u,e[1]=t*l*s-i*o*u,e[2]=t*o*u-i*l*s,e[3]=t*o*s+i*l*u,e}},re={create(){const e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,r){const a=n[0],t=n[1],o=n[2],s=n[3],i=n[4],l=n[5],u=n[6],c=n[7],g=n[8],v=n[9],f=n[10],d=n[11],m=n[12],b=n[13],w=n[14],_=n[15];for(let M=0;M<4;M++){const B=r[M*4],$=r[M*4+1],P=r[M*4+2],T=r[M*4+3];e[M*4]=a*B+i*$+g*P+m*T,e[M*4+1]=t*B+l*$+v*P+b*T,e[M*4+2]=o*B+u*$+f*P+w*T,e[M*4+3]=s*B+c*$+d*P+_*T}return e},invert(e,n){const r=n[0],a=n[1],t=n[2],o=n[3],s=n[4],i=n[5],l=n[6],u=n[7],c=n[8],g=n[9],v=n[10],f=n[11],d=n[12],m=n[13],b=n[14],w=n[15],_=r*i-a*s,M=r*l-t*s,B=r*u-o*s,$=a*l-t*i,P=a*u-o*i,T=t*u-o*l,D=c*m-g*d,j=c*b-v*d,x=c*w-f*d,I=g*b-v*m,q=g*w-f*m,Y=v*w-f*b;let V=_*Y-M*q+B*I+$*x-P*j+T*D;return V?(V=1/V,e[0]=(i*Y-l*q+u*I)*V,e[1]=(t*q-a*Y-o*I)*V,e[2]=(m*T-b*P+w*$)*V,e[3]=(v*P-g*T-f*$)*V,e[4]=(l*x-s*Y-u*j)*V,e[5]=(r*Y-t*x+o*j)*V,e[6]=(b*B-d*T-w*M)*V,e[7]=(c*T-v*B+f*M)*V,e[8]=(s*q-i*x+u*D)*V,e[9]=(a*x-r*q-o*D)*V,e[10]=(d*P-m*B+w*_)*V,e[11]=(g*B-c*P-f*_)*V,e[12]=(i*j-s*I-l*D)*V,e[13]=(r*I-a*j+t*D)*V,e[14]=(m*M-d*$-b*_)*V,e[15]=(c*$-g*M+v*_)*V,e):re.identity(e)},perspective(e,n,r,a,t){const o=1/Math.tan(n/2),s=1/(a-t);return e.fill(0),e[0]=o/r,e[5]=o,e[10]=(t+a)*s,e[11]=-1,e[14]=2*t*a*s,e},ortho(e,n,r,a,t,o,s){const i=1/(n-r),l=1/(a-t),u=1/(o-s);return e.fill(0),e[0]=-2*i,e[5]=-2*l,e[10]=2*u,e[12]=(n+r)*i,e[13]=(t+a)*l,e[14]=(s+o)*u,e[15]=1,e},compose(e,n,r,a){const t=r[0],o=r[1],s=r[2],i=r[3],l=t+t,u=o+o,c=s+s,g=t*l,v=t*u,f=t*c,d=o*u,m=o*c,b=s*c,w=i*l,_=i*u,M=i*c;return e[0]=(1-(d+b))*a[0],e[1]=(v+M)*a[0],e[2]=(f-_)*a[0],e[3]=0,e[4]=(v-M)*a[1],e[5]=(1-(g+b))*a[1],e[6]=(m+w)*a[1],e[7]=0,e[8]=(f+_)*a[2],e[9]=(m-w)*a[2],e[10]=(1-(g+d))*a[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,r,a=[0,1,0]){let t=n[0]-r[0],o=n[1]-r[1],s=n[2]-r[2],i=Math.hypot(t,o,s)||1;t/=i,o/=i,s/=i;let l=a[1]*s-a[2]*o,u=a[2]*t-a[0]*s,c=a[0]*o-a[1]*t;i=Math.hypot(l,u,c),i<1e-6&&(l=1,u=0,c=0,i=1),l/=i,u/=i,c/=i;const g=o*c-s*u,v=s*l-t*c,f=t*u-o*l;return e[0]=l,e[1]=u,e[2]=c,e[3]=0,e[4]=g,e[5]=v,e[6]=f,e[7]=0,e[8]=t,e[9]=o,e[10]=s,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,r){const a=r[0],t=r[1],o=r[2],s=n[3]*a+n[7]*t+n[11]*o+n[15]||1;return e[0]=(n[0]*a+n[4]*t+n[8]*o+n[12])/s,e[1]=(n[1]*a+n[5]*t+n[9]*o+n[13])/s,e[2]=(n[2]*a+n[6]*t+n[10]*o+n[14])/s,e}},rn=`#version 300 es
`,an=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,yt=0,He=class{constructor({attributes:e={},index:n=null,count:r,instances:a,mode:t="triangles"}={}){this.id=++yt,this.mode=t,this.attributes={};for(const[s,i]of Object.entries(e))this.attributes[s]={size:3,instanced:!1,dynamic:!1,version:1,...i,data:Array.isArray(i.data)?new Float32Array(i.data):i.data};this.index=n?{data:n,version:1}:null;const o=Object.values(this.attributes).find(s=>!s.instanced&&s.data);this.count=r??(n?n.length:o?o.data.length/o.size:0),this.instances=a,this._gpu=null,this._bounds=null,this._boundsOf=0,this._given=null}get bounds(){return this._given||this._measure()}_measure(){const e=this.attributes.position;if(!e||!e.data||e.instanced||e.size<3)return null;if(this._bounds&&this._boundsOf===e.version)return this._bounds;const n=e.data,r=e.size;let a=1/0,t=1/0,o=1/0,s=-1/0,i=-1/0,l=-1/0;for(let f=0;f+2<n.length;f+=r){const d=n[f],m=n[f+1],b=n[f+2];d<a&&(a=d),d>s&&(s=d),m<t&&(t=m),m>i&&(i=m),b<o&&(o=b),b>l&&(l=b)}if(a>s)return null;const u=(a+s)/2,c=(t+i)/2,g=(o+l)/2;let v=0;for(let f=0;f+2<n.length;f+=r){const d=(n[f]-u)**2+(n[f+1]-c)**2+(n[f+2]-g)**2;d>v&&(v=d)}return this._boundsOf=e.version,this._bounds={min:[a,t,o],max:[s,i,l],center:[u,c,g],radius:Math.sqrt(v)}}set bounds(e){if(!e){this._given=null;return}const n=e.center||(e.min&&e.max?[(e.min[0]+e.max[0])/2,(e.min[1]+e.max[1])/2,(e.min[2]+e.max[2])/2]:[0,0,0]),r=e.radius??(e.min&&e.max?Math.hypot(e.max[0]-e.min[0],e.max[1]-e.min[1],e.max[2]-e.min[2])/2:0);this._given={min:e.min||n.map(a=>a-r),max:e.max||n.map(a=>a+r),center:n,radius:r,given:!0}}touch(e){return this.attributes[e].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function Ne({vertex:e,fragment:n,uniforms:r={},defines:a={},blend:t=null,depthTest:o=!0,depthWrite:s=!0,cull:i="back",polygonOffset:l=null,colorWrite:u=!0,feedback:c=null}){const g={id:++yt,vertex:e,fragment:n,uniforms:r,defines:a,blend:t,depthTest:o,depthWrite:s,cull:i,polygonOffset:l,colorWrite:u,feedback:c,_key:null};return sr?.(g),g}var sr=null,lr=class{constructor({width:e,height:n=e,depth:r=0,data:a,format:t=r?"r8":"rgba8",filter:o="linear",wrap:s=r?"repeat":"clamp",mipmap:i=!1,srgb:l=!1,anisotropy:u=1}){this.width=e,this.height=n,this.depth=r,this.data=a,this.format=t,this.filter=o,this.wrap=s,this.mipmap=i,this.srgb=l,this.anisotropy=u,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Ue=class{constructor(e=null,n=null){this.geometry=e,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.cull=void 0,this.bounds=null,this.skin=null,this.world=re.create(),this._local=re.create(),this._q=nn.create()}add(...e){for(const n of e)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(e){const n=this.children.indexOf(e);return n>=0&&(this.children.splice(n,1),e.parent=null),this}updateWorld(e){re.compose(this._local,this.position,this.quaternion||nn.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),e?re.multiply(this.world,e,this._local):this.world.set(this._local);for(const n of this.children)n.updateWorld(this.world)}},on=class{constructor(){this.projection=re.create(),this.world=re.create(),this.view=re.create(),this.viewProjection=re.create(),this.inverseProjection=re.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(e=this.fov,n=this.aspect,r=this.near,a=this.far){return this.fov=e,this.aspect=n,this.near=r,this.far=a,this.isOrtho=!1,re.perspective(this.projection,e*Math.PI/180,n,r,a),this._sync()}ortho(e,n,r,a,t,o){return this.isOrtho=!0,this.near=t,this.far=o,re.ortho(this.projection,e,n,r,a,t,o),this._sync()}place(e,n,r){return this.position[0]=e[0],this.position[1]=e[1],this.position[2]=e[2],re.lookAt(this.world,e,n,r),this._sync()}shift(e,n,r){return this.position[0]+=e,this.position[1]+=n,this.position[2]+=r,this.world[12]+=e,this.world[13]+=n,this.world[14]+=r,this._sync()}_sync(){return re.invert(this.view,this.world),re.multiply(this.viewProjection,this.projection,this.view),re.invert(this.inverseProjection,this.projection),this._planes=null,this}sees(e){if(e.cull===!1)return!0;const n=e.geometry,r=e.bounds||n&&n.bounds;if(!r||e.cull!==!0&&!e.bounds&&!r.given&&!(e.material&&e.material.still&&!e.skin&&!n.instances))return!0;let a=this._planes;if(!a){a=this._planes=new Float32Array(24);const c=this.viewProjection;for(let g=0;g<6;g++){const v=g>>1,f=g&1?-1:1,d=c[3]+f*c[v],m=c[7]+f*c[4+v],b=c[11]+f*c[8+v],w=c[15]+f*c[12+v],_=Math.hypot(d,m,b)||1;a[g*4]=d/_,a[g*4+1]=m/_,a[g*4+2]=b/_,a[g*4+3]=w/_}}const t=e.world,o=r.center,s=t[0]*o[0]+t[4]*o[1]+t[8]*o[2]+t[12],i=t[1]*o[0]+t[5]*o[1]+t[9]*o[2]+t[13],l=t[2]*o[0]+t[6]*o[1]+t[10]*o[2]+t[14],u=r.radius*Math.sqrt(Math.max(t[0]*t[0]+t[1]*t[1]+t[2]*t[2],t[4]*t[4]+t[5]*t[5]+t[6]*t[6],t[8]*t[8]+t[9]*t[9]+t[10]*t[10]));for(let c=0;c<24;c+=4)if(a[c]*s+a[c+1]*i+a[c+2]*l+a[c+3]<-u)return!1;return!0}project(e,n=[0,0,0]){return re.transformPoint(n,this.viewProjection,e)}ray(e,n,r=[0,0,0],a=[0,0,0]){const t=re.invert(sn,this.viewProjection),o=re.transformPoint(ln,t,[e,n,-1]),s=re.transformPoint(cn,t,[e,n,1]),i=s[0]-o[0],l=s[1]-o[1],u=s[2]-o[2],c=Math.hypot(i,l,u)||1;return r[0]=o[0],r[1]=o[1],r[2]=o[2],a[0]=i/c,a[1]=l/c,a[2]=u/c,{origin:r,direction:a}}toGround(e,n,r=0,a=[0,0,0]){const t=re.invert(sn,this.viewProjection),o=re.transformPoint(ln,t,[e,n,-1]),s=re.transformPoint(cn,t,[e,n,1]),i=s[1]-o[1];if(Math.abs(i)<1e-9)return null;const l=(r-o[1])/i;return l<0?null:(a[0]=o[0]+(s[0]-o[0])*l,a[1]=r,a[2]=o[2]+(s[2]-o[2])*l,a)}},sn=re.create(),ln=[0,0,0],cn=[0,0,0],wt=null,cr=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function ur(e,{alpha:n=!1,antialias:r=!1,preserveDrawingBuffer:a=!1}={}){const t=e.getContext("webgl2",{alpha:n,antialias:r,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:a,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");const o=cr(t),s=h=>{throw new Error(`[clarity-gl] '${h}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},i=new Map,l={calls:0,triangles:0,programs:0,frames:0,restored:0,culled:0};let u=null,c=null,g=e.width,v=e.height,f=null,d=!1,m=!1,b=0;const w=new Set,_=new Set,M=()=>{m=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};M(),e.addEventListener("webglcontextlost",h=>{h.preventDefault(),d=!0}),e.addEventListener("webglcontextrestored",()=>{M(),b++,i.clear(),l.programs=0,l.restored++,f=null,u=null;for(const h in ee)ee[h]=void 0;for(const h of w)h._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,g,v),d=!1;for(const h of _)try{h()}catch(E){console.error("[clarity-gl] onRestore:",E)}});function B(h,E,F,z){const p=t.createShader(h);if(t.shaderSource(p,E),t.compileShader(p),!t.getShaderParameter(p,t.COMPILE_STATUS)){const S=t.getShaderInfoLog(p)||"",k=+(S.match(/ERROR: \d+:(\d+)/)||[])[1],C=E.split(`
`),A=k?C.slice(Math.max(0,k-3),k+2).map((L,Q)=>`${Math.max(1,k-2)+Q}: ${L}`).join(`
`):"";throw t.deleteShader(p),Object.assign(new Error(`[clarity-gl] ${F} shader did not compile
${S}
${A}`),{shader:{backend:"webgl2",stage:F,log:S,line:k,source:E,material:z}})}return p}function $(h){h._key||(h._key=Object.entries(h.defines).map(([C,A])=>`#define ${C} ${A}
`).join("")+"\0"+h.vertex+"\0"+h.fragment+(h.feedback?"\0"+Object.keys(h.feedback).join():""));let E=i.get(h._key);if(E)return E;const F=Object.entries(h.defines).map(([C,A])=>`#define ${C} ${A}
`).join(""),z=B(t.VERTEX_SHADER,rn+F+an+h.vertex,"vertex",h),p=B(t.FRAGMENT_SHADER,rn+F+an+h.fragment,"fragment",h),S=t.createProgram();if(t.attachShader(S,z),t.attachShader(S,p),h.feedback&&t.transformFeedbackVaryings(S,Object.keys(h.feedback),t.SEPARATE_ATTRIBS),t.linkProgram(S),t.deleteShader(z),t.deleteShader(p),!t.getProgramParameter(S,t.LINK_STATUS)){const C=t.getProgramInfoLog(S)||"";throw Object.assign(new Error(`[clarity-gl] program did not link
`+C),{shader:{backend:"webgl2",stage:"link",log:C,material:h}})}E={id:++yt,handle:S,uniforms:[],attributes:[],builtin:{}};let k=0;for(let C=0,A=t.getProgramParameter(S,t.ACTIVE_UNIFORMS);C<A;C++){const L=t.getActiveUniform(S,C),Q=L.name.replace(/\[0\]$/,""),G=t.getUniformLocation(S,L.name),W=L.type;let O,ie=null;if(W===t.SAMPLER_2D||W===t.SAMPLER_2D_SHADOW||W===t.SAMPLER_3D||W===t.SAMPLER_CUBE)ie={unit:k++,target:W===t.SAMPLER_3D?t.TEXTURE_3D:W===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(W===t.FLOAT)O=L.size>1?se=>t.uniform1fv(G,se):se=>t.uniform1f(G,se);else if(W===t.FLOAT_VEC2)O=se=>t.uniform2fv(G,se);else if(W===t.FLOAT_VEC3)O=se=>t.uniform3fv(G,se);else if(W===t.FLOAT_VEC4)O=se=>t.uniform4fv(G,se);else if(W===t.FLOAT_MAT4)O=se=>t.uniformMatrix4fv(G,!1,se);else if(W===t.FLOAT_MAT3)O=se=>t.uniformMatrix3fv(G,!1,se);else if(W===t.INT||W===t.BOOL)O=se=>t.uniform1i(G,se);else if(W===t.INT_VEC2)O=se=>t.uniform2iv(G,se);else continue;const ce={name:Q,loc:G,set:O,sampler:ie};Q==="modelMatrix"||Q==="viewMatrix"||Q==="projectionMatrix"||Q==="cameraPosition"||Q==="tBones"?E.builtin[Q]=ce:E.uniforms.push(ce)}for(let C=0,A=t.getProgramParameter(S,t.ACTIVE_ATTRIBUTES);C<A;C++){const L=t.getActiveAttrib(S,C);L.name.startsWith("gl_")||E.attributes.push({name:L.name,loc:t.getAttribLocation(S,L.name),columns:L.type===t.FLOAT_MAT4?4:1})}return i.set(h._key,E),l.programs++,E}function P(h){if(h._gpu&&h._gpu.gl===t&&h._gpu.gen===b)return h._gpu;const E=new Map,F=new Map,z=new Map;let p=null,S=0,k=0;return h._gpu={vaos:F,gl:t,gen:b,lookups:z,buffer(C){const A=h.attributes[C];if(A.shared)return P(A.shared[0]).buffer(A.shared[1]);let L=E.get(C);return L||(L={handle:t.createBuffer(),version:0},E.set(C,L)),L.version!==A.version&&(t.bindBuffer(t.ARRAY_BUFFER,L.handle),L.version===0||L.bytes!==A.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,A.data,A.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),L.bytes=A.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,A.data),L.version=A.version),L.handle},index(){return h.index?(p||(p=t.createBuffer()),S!==h.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,p),t.bufferData(t.ELEMENT_ARRAY_BUFFER,h.index.data,t.STATIC_DRAW),S=h.index.version,k=h.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),k):0},get indexBuf(){return p},free(){for(const C of E.values())t.deleteBuffer(C.handle);for(const C of F.values())t.deleteVertexArray(C);p&&t.deleteBuffer(p);for(const C of z.values())C.dispose()}}}function T(h,E){const F=P(h);let z=F.vaos.get(E.id);const p=!z;p&&(z=t.createVertexArray(),F.vaos.set(E.id,z)),t.bindVertexArray(z);for(const k of E.attributes){const C=h.attributes[k.name];if(!C){if(k.columns===4)for(let G=0;G<4;G++)t.vertexAttrib4f(k.loc+G,G===0?1:0,G===1?1:0,G===2?1:0,G===3?1:0);else{const G=k.name==="color"||k.name==="instanceColor"?1:0;t.vertexAttrib4f(k.loc,G,G,G,k.name==="skinWeight"?0:1)}continue}const A=F.buffer(k.name);if(!p)continue;t.bindBuffer(t.ARRAY_BUFFER,A);const L=C.size/k.columns,Q=k.columns>1?C.size*4:0;for(let G=0;G<k.columns;G++)t.enableVertexAttribArray(k.loc+G),t.vertexAttribPointer(k.loc+G,L,t.FLOAT,!1,Q,G*L*4),t.vertexAttribDivisor(k.loc+G,C.instanced?1:0)}const S=F.index();return p&&h.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,F.indexBuf),S}const D=(h,E,F,z,p=1)=>{const S=E==="nearest"?t.NEAREST:t.LINEAR,k=F==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;if(p>1&&z&&E!=="nearest"){const C=t.getExtension("EXT_texture_filter_anisotropic");C&&t.texParameterf(h,C.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(p,t.getParameter(C.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1))}t.texParameteri(h,t.TEXTURE_MIN_FILTER,z?t.LINEAR_MIPMAP_LINEAR:S),t.texParameteri(h,t.TEXTURE_MAG_FILTER,S),t.texParameteri(h,t.TEXTURE_WRAP_S,k),t.texParameteri(h,t.TEXTURE_WRAP_T,k),h===t.TEXTURE_3D&&t.texParameteri(h,t.TEXTURE_WRAP_R,k)};function j({width:h,height:E,data:F=null,format:z="rgba8",filter:p="linear",wrap:S="clamp",compare:k=!1,mipmap:C=!1,srgb:A=!1,anisotropy:L=1}){const Q=wt&&wt.formats[z],[G,W,O]=Q?[]:o[z]||s(z);let ie=F;const ce={tex:null,target:t.TEXTURE_2D,width:h,height:E,update(se){if(ie=se,Q){t.deleteTexture(ce.tex),ce._make();return}t.bindTexture(t.TEXTURE_2D,ce.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,h,E,W,O,se),C&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(ce.tex),w.delete(ce)},_make(){if(ce.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,ce.tex),Q){wt.upload(t,Q,{width:h,height:E,format:z,srgb:A,levels:Array.isArray(ie)?ie:[ie]}),D(t.TEXTURE_2D,p,S,Array.isArray(ie)&&ie.length>1,L);return}t.texImage2D(t.TEXTURE_2D,0,G,h,E,0,W,O,ie),C&&t.generateMipmap(t.TEXTURE_2D),D(t.TEXTURE_2D,z==="depth"&&!k?"nearest":p,S,C,L),k&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return ce._make(),w.add(ce),ce}function x({size:h,width:E=h,height:F=h,depth:z=h,data:p,filter:S="linear",wrap:k="repeat",format:C="r8"}){const[A,L,Q]=o[C];let G=p;const W={tex:null,target:t.TEXTURE_3D,width:E,height:F,depth:z,update(O){G=O,t.bindTexture(t.TEXTURE_3D,W.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,E,F,z,L,Q,O)},dispose(){t.deleteTexture(W.tex),w.delete(W)},_make(){W.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,W.tex),t.texImage3D(t.TEXTURE_3D,0,A,E,F,z,0,L,Q,G),D(t.TEXTURE_3D,S,k)}};return W._make(),w.add(W),W}function I(h){let E=h._gpu;return!E||E.gl!==t?(E=h._gpu=h.depth?x({width:h.width,height:h.height,depth:h.depth,data:h.data,filter:h.filter,wrap:h.wrap,format:h.format}):j(h),E.version=h.version,E.gl=t):E.version!==h.version&&(E.update(h.data),E.version=h.version),E}function q(h,E,{format:F="rgba16f",depth:z=!1,samples:p=0,filter:S="linear",wrap:k="clamp"}={}){h=Math.max(1,h|0),E=Math.max(1,E|0),F==="rgba16f"&&!m&&(F="rgba8");const C=z==="shadow";let A=[];const L={width:h,height:E,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){A.forEach(Q=>Q()),A=[],L.texture?.dispose(),L.depthTexture?.dispose(),w.delete(L)},_make(){const Q=t.createFramebuffer();if(A=[()=>t.deleteFramebuffer(Q)],L.fbo=L.draw=Q,L.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,Q),C?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,L.texture.tex,0),L.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,L.depthTexture.tex,0);else if(z){const G=t.createRenderbuffer();A.push(()=>t.deleteRenderbuffer(G)),t.bindRenderbuffer(t.RENDERBUFFER,G),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,h,E),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,G)}if(p>0&&!C){const G=t.createFramebuffer(),W=t.createRenderbuffer(),O=Math.min(p,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,G),t.bindRenderbuffer(t.RENDERBUFFER,W),t.renderbufferStorageMultisample(t.RENDERBUFFER,O,o[F][0],h,E),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,W);let ie=null;z&&(ie=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,ie),t.renderbufferStorageMultisample(t.RENDERBUFFER,O,t.DEPTH_COMPONENT24,h,E),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,ie)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(L.draw=G,L.resolveBits=t.COLOR_BUFFER_BIT|(z==="texture"?t.DEPTH_BUFFER_BIT:0),A.push(()=>{t.deleteFramebuffer(G),t.deleteRenderbuffer(W),ie&&t.deleteRenderbuffer(ie)})):(t.deleteFramebuffer(G),t.deleteRenderbuffer(W),ie&&t.deleteRenderbuffer(ie))}t.bindFramebuffer(t.FRAMEBUFFER,u?u.draw:null)}};return C||(L.texture=j({width:h,height:E,format:F,filter:S,wrap:k})),(z==="texture"||C)&&(L.depthTexture=j({width:h,height:E,format:"depth",compare:C,filter:C?"linear":"nearest"})),L._make(),w.add(L),L}function Y(h){!h||h.draw===h.fbo||!h.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,h.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,h.fbo),t.blitFramebuffer(0,0,h.width,h.height,0,0,h.width,h.height,h.resolveBits,t.NEAREST),h.dirty=!1)}function V(h=null){h!==u&&Y(u),u=h,t.bindFramebuffer(t.FRAMEBUFFER,h?h.draw:c?c.fbo:null),!h&&c?fe(c.x,c.y,c.width,c.height):(t.viewport(0,0,h?h.width:g,h?h.height:v),t.disable(t.SCISSOR_TEST)),h&&(h.dirty=!0)}const fe=(h,E,F,z)=>{t.viewport(h,E,F,z),t.enable(t.SCISSOR_TEST),t.scissor(h,E,F,z)};function K(h,E,F,z){if(h===void 0){!u&&c?fe(c.x,c.y,c.width,c.height):(t.viewport(0,0,u?u.width:g,u?u.height:v),t.disable(t.SCISSOR_TEST));return}fe(h,E,F,z)}function pe(h=0,E=0,F=0,z=1,p=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(h,E,F,z),t.clear(t.COLOR_BUFFER_BIT|(p?t.DEPTH_BUFFER_BIT:0)),ee.depthWrite=!0,ee.colorWrite=!0}const ee={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function Z(h){ee.blend!==h.blend&&(ee.blend=h.blend,h.blend?(t.enable(t.BLEND),h.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),ee.depthTest!==h.depthTest&&(ee.depthTest=h.depthTest,h.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL)),ee.depthWrite!==h.depthWrite&&(ee.depthWrite=h.depthWrite,t.depthMask(h.depthWrite)),ee.colorWrite!==h.colorWrite&&(ee.colorWrite=h.colorWrite,t.colorMask(h.colorWrite,h.colorWrite,h.colorWrite,h.colorWrite)),ee.cull!==h.cull&&(ee.cull=h.cull,h.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(h.cull==="front"?t.FRONT:t.BACK)));const E=h.polygonOffset;ee.offset!==E&&(ee.offset=E,E?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(E[0],E[1])):t.disable(t.POLYGON_OFFSET_FILL))}function ne(h,E){for(const F of h.uniforms){const z=E[F.name];if(!z)continue;const p=typeof z=="function"?z():z.peek?z.peek():z.value;F.sampler?(t.activeTexture(t.TEXTURE0+F.sampler.unit),t.bindTexture(F.sampler.target,p?p.tex||I(p).tex:null),t.uniform1i(F.loc,F.sampler.unit)):p!=null&&F.set(p)}}function ae(h,E){const F=T(h,E),z=h.count,p=h.mode==="lines"?t.LINES:h.mode==="points"?t.POINTS:t.TRIANGLES;if(h.instances!==void 0){if(h.instances<=0)return;h.index?t.drawElementsInstanced(p,z,F,0,h.instances):t.drawArraysInstanced(p,0,z,h.instances),p===t.TRIANGLES&&(l.triangles+=z/3*h.instances)}else h.index?t.drawElements(p,z,F,0):t.drawArrays(p,0,z),p===t.TRIANGLES&&(l.triangles+=z/3);l.calls++}let y=null,N=0;function R(h,E){E&&E._stamp!==N&&(E._stamp=N,E.update()),y??(y=new lr({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+h.sampler.unit),t.bindTexture(t.TEXTURE_2D,I(E?E.texture:y).tex),t.uniform1i(h.loc,h.sampler.unit)}const U=[];function H(h){if(h.visible){h.geometry&&h.material&&U.push(h);for(const E of h.children)H(E)}}function X(h,E,{override:F=null,layers:z=1}={}){if(!d){h.updateWorld(null),N++,U.length=0,H(h),U.sort((p,S)=>!!p.material.blend-!!S.material.blend||p.order-S.order);for(const p of U){if(!(p.layers&z))continue;if(E.sees&&!E.sees(p)){l.culled++;continue}const S=F||p.material,k=$(S);f!==k&&(t.useProgram(k.handle),f=k),Z(S);const C=k.builtin;C.modelMatrix&&C.modelMatrix.set(p.world),C.viewMatrix&&C.viewMatrix.set(E.view),C.projectionMatrix&&C.projectionMatrix.set(E.projection),C.cameraPosition&&C.cameraPosition.set(E.position),C.tBones&&R(C.tBones,p.skin),ne(k,S.uniforms),ae(p.geometry,k)}t.bindVertexArray(null)}}function J(h,E){if(d)return;const F=$(E);f!==F&&(t.useProgram(F.handle),f=F),Z(E),F.builtin.tBones&&R(F.builtin.tBones,null),ne(F,E.uniforms),ae(h,F),t.bindVertexArray(null)}return{backend:"webgl2",gl:t,canvas:e,stats:l,texture:j,texture3D:x,target:q,setTarget:V,viewport:K,clear:pe,render:X,draw:J,program:$,get floatTargets(){return m},flush(){},_k:{use(h){const E=$(h);return f!==E&&(t.useProgram(E.handle),f=E),ne(E,h.uniforms),E},bind:T,gpu:P},get lost(){return d},onRestore(h){return _.add(h),()=>_.delete(h)},setSize(h,E){g=e.width=Math.max(1,Math.round(h)),v=e.height=Math.max(1,Math.round(E)),u||t.viewport(0,0,g,v)},get width(){return c?c.width:g},get height(){return c?c.height:v},screen(h=null){c=h,u||V(null)},dispose(){for(const h of i.values())t.deleteProgram(h.handle);i.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function fr(e,n,r,a){if(e.lost)return;if(e._feedback){e._feedback(n,r,a);return}const t=e.gl,o=e._k;if(a.lookup)for(const c of Object.values(a.lookup)){const g=o.gpu(n),v=n.attributes[c],f=g.buffer(c),d=v.data.length/v.size,m=Math.min(d,1024),b=Math.floor(d/m);let w=g.lookups.get(c);w||g.lookups.set(c,w=e.texture({width:m,height:b,format:["","r32f","rg32f","rgb32f","rgba32f"][v.size],filter:"nearest"})),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,f),t.bindTexture(t.TEXTURE_2D,w.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,m,b,[0,t.RED,t.RG,t.RGB,t.RGBA][v.size],t.FLOAT,0),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,null),a.uniforms["t_"+c].value=w}const s=o.use(a),i=o.gpu(r),l=Object.values(a.feedback).map(c=>i.buffer(c));o.bind(n,s),t.bindBuffer(t.ARRAY_BUFFER,null);const u=e.stats.restored;(!o.tf||o.tfMade!==u)&&(o.tf=t.createTransformFeedback(),o.tfMade=u),t.bindTransformFeedback(t.TRANSFORM_FEEDBACK,o.tf);for(let c=0;c<l.length;c++)t.bindBufferBase(t.TRANSFORM_FEEDBACK_BUFFER,c,l[c]);t.enable(t.RASTERIZER_DISCARD),t.beginTransformFeedback(t.POINTS),t.drawArrays(t.POINTS,0,n.count),t.endTransformFeedback(),t.disable(t.RASTERIZER_DISCARD);for(let c=0;c<l.length;c++)t.bindBufferBase(t.TRANSFORM_FEEDBACK_BUFFER,c,null);t.bindTransformFeedback(t.TRANSFORM_FEEDBACK,null),t.bindVertexArray(null),e.stats.calls++}function dr(e,n,r){const a=e/2,t=n/2,o=r/2,s=[],i=(l,u,c,g)=>s.push(...l,...u,...c,...l,...c,...g);return i([-a,-t,o],[a,-t,o],[a,t,o],[-a,t,o]),i([a,-t,-o],[-a,-t,-o],[-a,t,-o],[a,t,-o]),i([a,-t,o],[a,-t,-o],[a,t,-o],[a,t,o]),i([-a,-t,-o],[-a,-t,o],[-a,t,o],[-a,t,-o]),i([-a,t,o],[a,t,o],[a,t,-o],[-a,t,-o]),i([-a,-t,-o],[a,-t,-o],[a,-t,o],[-a,-t,o]),s}function un(e,n,r=10,{top:a=e,open:t=!1}={}){const o=n/2,s=[];for(let i=0;i<r;i++){const l=i/r*Math.PI*2,u=(i+1)/r*Math.PI*2,c=Math.sin(l),g=Math.cos(l),v=Math.sin(u),f=Math.cos(u),d=c*e,m=g*e,b=v*e,w=f*e,_=c*a,M=g*a,B=v*a,$=f*a;e>0&&s.push(d,-o,m,b,-o,w,B,o,$),a>0&&s.push(d,-o,m,B,o,$,_,o,M),!t&&(a>0&&s.push(0,o,0,_,o,M,B,o,$),e>0&&s.push(0,-o,0,b,-o,w,d,-o,m))}return s}var hr=(e,n,r=10)=>un(e,n,r,{top:0});function fn(e=1,n=2){const r=(1+Math.sqrt(5))/2,a=[],t=n+1,o=[[-1,r,0],[1,r,0],[-1,-r,0],[1,-r,0],[0,-1,r],[0,1,r],[0,-1,-r],[0,1,-r],[r,0,-1],[r,0,1],[-r,0,-1],[-r,0,1]],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],i=(u,c,g)=>[u[0]+(c[0]-u[0])*g,u[1]+(c[1]-u[1])*g,u[2]+(c[2]-u[2])*g],l=u=>{const c=e/Math.hypot(u[0],u[1],u[2]);a.push(u[0]*c,u[1]*c,u[2]*c)};for(let u=0;u<s.length;u+=3){const c=o[s[u]],g=o[s[u+1]],v=o[s[u+2]],f=[];for(let d=0;d<=t;d++){const m=i(c,v,d/t),b=i(g,v,d/t),w=t-d,_=[];for(let M=0;M<=w;M++)_.push(w===0?m:i(m,b,M/w));f.push(_)}for(let d=0;d<t;d++)for(let m=0;m<2*(t-d)-1;m++){const b=m>>1;m%2===0?(l(f[d][b+1]),l(f[d+1][b]),l(f[d][b])):(l(f[d][b+1]),l(f[d+1][b+1]),l(f[d+1][b]))}}return a}function pr(e=1){const n=e,r=[];for(const a of[1,-1])for(let t=0;t<4;t++){const o=[[n,0,0],[0,0,-n],[-n,0,0],[0,0,n]][t],s=[[n,0,0],[0,0,-n],[-n,0,0],[0,0,n]][(t+1)%4];a>0?r.push(0,n,0,...o,...s):r.push(0,-n,0,...s,...o)}return r}function mr(e,n,r=24,a=8){const t=[],o=(s,i)=>{const l=s/r*Math.PI*2,u=i/a*Math.PI*2,c=e+Math.cos(u)*n;return[Math.sin(l)*c,Math.sin(u)*n,Math.cos(l)*c]};for(let s=0;s<r;s++)for(let i=0;i<a;i++){const l=o(s,i),u=o(s+1,i),c=o(s+1,i+1),g=o(s,i+1);t.push(...l,...u,...c,...l,...c,...g)}return t}function vr(e,n){const r=e/2,a=n/2;return[-r,-a,0,r,-a,0,r,a,0,-r,-a,0,r,a,0,-r,a,0]}function gr(e,n=e){const r=e/2,a=n/2;return[-r,0,a,r,0,a,r,0,-a,-r,0,a,r,0,-a,-r,0,-a]}function br(e,n=0){const r=e.length/3,a=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let i=0;i<e.length;i+=9){const l=e[i+3]-e[i],u=e[i+4]-e[i+1],c=e[i+5]-e[i+2],g=e[i+6]-e[i],v=e[i+7]-e[i+1],f=e[i+8]-e[i+2];t[i/3]=u*f-c*v,t[i/3+1]=c*g-l*f,t[i/3+2]=l*v-u*g}if(n<=0){for(let i=0;i<r;i++){const l=Math.floor(i/3)*3,u=Math.hypot(t[l],t[l+1],t[l+2])||1;a[i*3]=t[l]/u,a[i*3+1]=t[l+1]/u,a[i*3+2]=t[l+2]/u}return a}const o=Math.cos(n*Math.PI/180),s=new Map;for(let i=0;i<r;i++){const l=Math.round(e[i*3]*1e4)+","+Math.round(e[i*3+1]*1e4)+","+Math.round(e[i*3+2]*1e4),u=s.get(l);u?u.push(i):s.set(l,[i])}for(const i of s.values())for(const l of i){const u=Math.floor(l/3)*3,c=Math.hypot(t[u],t[u+1],t[u+2])||1;let g=0,v=0,f=0;for(const m of i){const b=Math.floor(m/3)*3,w=Math.hypot(t[b],t[b+1],t[b+2]);w>0&&(t[u]*t[b]+t[u+1]*t[b+1]+t[u+2]*t[b+2])/(c*w)>=o&&(g+=t[b],v+=t[b+1],f+=t[b+2])}const d=Math.hypot(g,v,f)||1;a[l*3]=g/d,a[l*3+1]=v/d,a[l*3+2]=f/d}return a}var yr=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,dn=null,wr=()=>dn||(dn=new He({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}})),Ee={aces:`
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
`};function Ae(e,n={},{defines:r={},blend:a=null}={}){const t=Ne({vertex:yr,fragment:e,uniforms:n,defines:r,blend:a,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(o,s=null){o.setTarget(s),o.draw(wr(),t)}}}var xr=`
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
`,_r=`
in vec2 vUv; out vec4 o;
uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uSpread;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0;
  s += (texture(tLow, vUv + vec2(t.x, 0.0)).rgb + texture(tLow, vUv - vec2(t.x, 0.0)).rgb + texture(tLow, vUv + vec2(0.0, t.y)).rgb + texture(tLow, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tLow, vUv + t).rgb + texture(tLow, vUv - t).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb + texture(tLow, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(s / 16.0 * uSpread + texture(tHigh, vUv).rgb, 1.0);
}
`;function Sr(e,{levels:n=5,threshold:r=1,knee:a=.5,spread:t=1}={}){const o=Ae(xr,{tSrc:{value:null},uTexel:{value:[0,0]},uThreshold:{value:r},uKnee:{value:a},uFirst:{value:0}}),s=Ae(_r,{tLow:{value:null},tHigh:{value:null},uTexel:{value:[0,0]},uSpread:{value:t}});let i=[],l=[],u=1,c=1;const g=()=>{for(const v of[...i,...l])v.dispose();i=[],l=[]};return{uniforms:{threshold:o.uniforms.uThreshold,knee:o.uniforms.uKnee,spread:s.uniforms.uSpread},setSize(v,f){g(),u=v,c=f;for(let d=0;d<n;d++){const m=Math.max(2,v>>d+1),b=Math.max(2,f>>d+1);i.push(e.target(m,b)),d<n-1&&l.push(e.target(m,b))}},render(v){if(!i.length)return v;for(let d=0;d<i.length;d++){const m=d===0?u:i[d-1].width,b=d===0?c:i[d-1].height;o.uniforms.tSrc.value=d===0?v:i[d-1].texture,o.uniforms.uTexel.value=[1/m,1/b],o.uniforms.uFirst.value=d===0?1:0,o.render(e,i[d])}let f=i[i.length-1];for(let d=i.length-2;d>=0;d--)s.uniforms.tLow.value=f.texture,s.uniforms.tHigh.value=i[d].texture,s.uniforms.uTexel.value=[1/f.width,1/f.height],s.render(e,l[d]),f=l[d];return f.texture},dispose(){g()}}}var hn=(e,n)=>`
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
}`;function Er({exposure:e=1,bloom:n=.5,threshold:r=1,knee:a=.5,levels:t=5,spread:o=1,samples:s=4,vignette:i=0,grain:l=0,tone:u="hill",passes:c=[]}={}){return g=>{const{renderer:v,scene:f,camera:d,background:m=()=>[0,0,0]}=g,b=n?Sr(v,{levels:t,threshold:r,knee:a,spread:o}):null,w={tColor:{value:null},uExposure:{value:e},uVignette:{value:i},uGrain:{value:l},uTime:{value:0}};b&&(w.tBloom={value:null},w.uBloom={value:Number(n)||0});const _=Ae(hn(u,!!b),w),M=b&&{kind:"bloom",off:!1};let B=null;const $=c.map(Z=>Z(g)),P=$.filter(Z=>Z.stage!=="screen"),T=$.filter(Z=>Z.stage==="screen"),D=$.some(Z=>Z.depth);let j=null,x=[],I=[],q=1,Y=1,V=1;const fe=Z=>Z<=.04045?Z/12.92:Math.pow((Z+.055)/1.055,2.4),K=()=>{j?.dispose();for(const Z of[...x,...I])Z.dispose()},pe=()=>{K();const Z=Math.max(2,Math.round(q*V)),ne=Math.max(2,Math.round(Y*V));j=v.target(Z,ne,{depth:D?"texture":!0,samples:s}),x=P.slice(0,2).map(()=>v.target(Z,ne)),I=T.slice(0,2).map(()=>v.target(Z,ne,{format:"rgba8"})),b?.setSize(Z,ne);for(const ae of $)ae.setSize?.(Z,ne)},ee={uniforms:{exposure:w.uExposure,bloom:w.uBloom||{value:0},vignette:w.uVignette,grain:w.uGrain},passes:$,glow:M,held:!1,render(Z=0){j||pe();const ne=m(),ae={camera:d,dt:Z,width:j.width,height:j.height,pixelRatio:V,depth:j.depthTexture,held:ee.held};v.setTarget(j),v.clear(fe(ne[0]),fe(ne[1]),fe(ne[2]),1),v.render(f,d);let y=j.texture,N=0,R=0,U=0;for(const X of P)X.off||(X.render(y,x[N%2],ae),y=x[N++%2].texture);w.tColor.value=y;const H=b&&!M.off;H&&(w.tBloom.value=b.render(y)),w.uTime.value=(w.uTime.value+Z)%64;for(const X of T)X.off||R++;(H||!b?_:B||(B=Ae(hn(u,!1),w))).render(v,R?I[0]:null);for(const X of T)X.off||X.render(I[U%2].texture,++U===R?null:I[U%2],ae)},setSize(Z,ne){q=Z,Y=ne,pe()},setPixelRatio(Z){V=Z},dispose(){K(),b?.dispose();for(const Z of $)Z.dispose?.()}};return ee}}var le=8,st=6;function xt(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let r=e.replace("#","");r.length===3&&(r=r[0]+r[0]+r[1]+r[1]+r[2]+r[2]),n=parseInt(r,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function me(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:xt(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function Tr(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):xt(e)}var lt=`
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
uniform mat4 uLampVP[${st}];
uniform vec4 uLampTile[${st}];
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
`;function pn(){const e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:new Float32Array(64)},uSunTile:{value:new Float32Array([0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1])},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(le*4)},uPointLight:{value:new Float32Array(le*4)},uPointDir:{value:new Float32Array(le*4).fill(-2)},uPointCone:{value:new Float32Array(le*4)},uLampVP:{value:new Float32Array(st*16)},uLampTile:{value:new Float32Array(st*4)},tLampShadow:{value:null},uLampMap:{value:1},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}};let n=null,r=[0,0,0],a=[0,0,0],t=[0,0,0],o=null,s=null,i=[5,10,5],l=[0,0,0];const u=()=>{for(let f=0;f<3;f++)e.uSkyLight.value[f]=a[f]+r[f],e.uGroundLight.value[f]=t[f]+r[f]},c=Array.from({length:le},()=>({on:!1,cone:!1,position:[0,0,0],dir:[0,-1,0],angle:0,reach:0})),g=f=>((!s||s.of!==f)&&(s?.tex.dispose(),s={of:f,tex:f.texture({width:1,height:1,format:"depth",compare:!0})}),s.tex),v={uniforms:e,_lit:[],_env:null,_owned:new Set,_lamps:c,_lampless(f){const d=e.uPointCone.value;for(let m=0;m<le;m++)d[m*4+1]=d[m*4+2]=0;return e.tLampShadow.value=g(f),v},sky(f="#ffffff",d="#000000",m=1){return a=me(f).map(b=>b*m),t=me(d).map(b=>b*m),u(),v},ambient(f="#ffffff",d=0){return r=me(f).map(m=>m*d),u(),v},sun(f=[5,10,5],d="#ffffff",m=1,b=[0,0,0]){const w=[f[0]-b[0],f[1]-b[1],f[2]-b[2]],_=Math.hypot(w[0],w[1],w[2])||1,M=me(d);return e.uSunDir.value=[w[0]/_,w[1]/_,w[2]/_],e.uSunLight.value=[M[0]*m,M[1]*m,M[2]*m],i=[f[0],f[1],f[2]],l=[b[0],b[1],b[2]],v},point(f,d,m="#ffffff",b=1,w=0,_=2){if(f<0||f>=le)return v;const M=me(m);e.uPointPos.value.set([d[0],d[1],d[2],w],f*4),e.uPointLight.value.set([M[0]*b,M[1]*b,M[2]*b,_],f*4),e.uPointDir.value[f*4+3]=-2;const B=c[f];return B.on=b>0,B.cone=!1,B.reach=w,B.position[0]=d[0],B.position[1]=d[1],B.position[2]=d[2],v},spot(f,d,m=[0,0,0],b="#ffffff",w=1,{angle:_=30,penumbra:M=.2,reach:B=0,decay:$=2}={}){if(f<0||f>=le)return v;v.point(f,d,b,w,B,$);const P=[m[0]-d[0],m[1]-d[1],m[2]-d[2]],T=Math.hypot(P[0],P[1],P[2])||1,D=Math.min(89,Math.max(1,_))*Math.PI/180,j=Math.cos(D),x=Math.max(j+1e-4,Math.cos(D*(1-Math.min(1,Math.max(0,M)))));e.uPointDir.value.set([P[0]/T,P[1]/T,P[2]/T,j],f*4),e.uPointCone.value[f*4]=x;const I=c[f];return I.cone=!0,I.angle=D*180/Math.PI,I.dir[0]=P[0]/T,I.dir[1]=P[1]/T,I.dir[2]=P[2]/T,v},fog(f,{near:d=0,far:m=0,density:b=0}={}){return n=f??null,e.uFog.value=f==null?[0,0,0]:[d,m,b],v.toScreen(e.uScreen.value>.5)},castShadows(f,d,{size:m=1024,extent:b=10,near:w=.5,far:_=200,layers:M=2,bias:B=.04}={}){(!o||o.size!==m||o.of!==f)&&(o?.target.dispose(),o={size:m,of:f,target:f.target(m,m,{depth:"shadow"}),camera:new on,depth:Nr()});const $=e.uSunDir.value,P=o.camera,T=Math.hypot(i[0]-l[0],i[1]-l[1],i[2]-l[2])||20;return P.ortho(-b,b,-b,b,w,_),P.place([l[0]+$[0]*T,l[1]+$[1]*T,l[2]+$[2]*T],l,Math.abs($[1])>.99?[0,0,1]:[0,1,0]),f.setTarget(o.target),f.clear(0,0,0,0),f.render(d,P,{override:o.depth,layers:M}),e.uSunVP.value.set(P.viewProjection,0),e.uSunTile.value.set([0,0,1,1],0),e.tSunShadow.value=o.target.depthTexture,e.uSunShadow.value=[1,1/m,B],e.tLampShadow.value||v._lampless(f),v},noShadows(f){const d=s&&s.tex;return e.tSunShadow.value=g(f),e.uSunShadow.value=[0,0,0],(!e.tLampShadow.value||e.tLampShadow.value===d)&&v._lampless(f),v},dispose(){o?.target.dispose(),s?.tex.dispose(),o=s=null;for(const f of[...v._owned])f.dispose();v._owned.clear()},toScreen(f){return e.uScreen.value=f?1:0,n!=null&&(e.uFogColor.value=f?Tr(n):me(n)),v}};return v}var kr=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,_t=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${kr}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,Ar=`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
${lt}
void main() {
  vec3 N = uSurface.z > 0.5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vN);
  if (!gl_FrontFacing && uSurface.z < 0.5) N = -N;
  vec3 c = shade(uColor * vColor, N, vW, normalize(cameraPosition - vW), uSurface.x, uSurface.y, uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0) + uEmissive;
  o = vec4(finish(c, vDepth), uOpacity);
}
`,Mr=`
in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 uColor; uniform float uOpacity;
${lt}
void main() { o = vec4(finish(uColor * vColor, vDepth), uOpacity); }
`,Nr=()=>Ne({vertex:_t,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});function Pr(e,n){return e._lit?.push(new WeakRef(n)),e._env?.(n),n}function mn(e,n){return e.set=r=>(n(r),e),e}function vn(e,n={}){const r={color:"#ffffff",emissive:"#000000",emissiveIntensity:1,roughness:1,metalness:0,flatShading:!1,receiveShadow:!1,opacity:1,side:"front",...n},a={...e.uniforms,uColor:{value:[1,1,1]},uEmissive:{value:[0,0,0]},uSurface:{value:[1,0,0,0]},uOpacity:{value:1}},t=Ne({vertex:_t,fragment:Ar,uniforms:a,cull:r.side==="double"?"none":r.side==="back"?"front":"back",blend:r.opacity<1?"alpha":null,depthWrite:r.opacity>=1});t.still=!0;const o=s=>{Object.assign(r,s),a.uColor.value=me(r.color);const i=me(r.emissive),l=Number(r.emissiveIntensity??1);a.uEmissive.value=[i[0]*l,i[1]*l,i[2]*l],a.uSurface.value=[Number(r.roughness),Number(r.metalness),r.flatShading?1:0,r.receiveShadow?1:0],a.uOpacity.value=Number(r.opacity),t.blend=r.opacity<1?"alpha":null,t.depthWrite=r.opacity>=1};return o({}),Pr(e,t),mn(t,o)}function Cr(e,n={}){const r={color:"#ffffff",opacity:1,side:"front",blend:null,...n},a={...e.uniforms,uColor:{value:[1,1,1]},uOpacity:{value:1}},t=Ne({vertex:_t,fragment:Mr,uniforms:a,cull:r.side==="double"?"none":r.side==="back"?"front":"back"});t.still=!0;const o=s=>{Object.assign(r,s),a.uColor.value=me(r.color),a.uOpacity.value=Number(r.opacity),t.blend=r.blend||(r.opacity<1?"alpha":null),t.depthWrite=!t.blend};return o({}),mn(t,o)}var Rr=`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
uniform vec2 uMaps;              // how deep the normal map cuts, and below what alpha a pixel is not drawn
uniform sampler2D tMap; uniform sampler2D tNormalMap; uniform sampler2D tSurfaceMap; uniform sampler2D tEmissiveMap; uniform sampler2D tOcclusionMap; uniform float uOcclusion;
${lt}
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
`;function Lr(e,n={}){const r={map:null,normalMap:null,normalScale:1,surfaceMap:null,emissiveMap:null,occlusionMap:null,occlusionStrength:1,alphaTest:0,transparent:!1,...n},a=vn(e,n),t=a.uniforms,o=a.set;Object.assign(t,{uMaps:{value:[1,0]},tMap:{value:null},tNormalMap:{value:null},tSurfaceMap:{value:null},tEmissiveMap:{value:null},tOcclusionMap:{value:null},uOcclusion:{value:1}}),a.fragment=Rr,a._env=!1;let s=null;return a.set=(i={})=>{o(i),Object.assign(r,i),t.uMaps.value=[Number(r.normalScale),Number(r.alphaTest)],t.tMap.value=r.map,t.tNormalMap.value=r.normalMap,t.tSurfaceMap.value=r.surfaceMap,t.tEmissiveMap.value=r.emissiveMap,t.tOcclusionMap.value=r.occlusionMap,t.uOcclusion.value=Number(r.occlusionStrength),r.transparent&&(a.blend="alpha",a.depthWrite=!1);const l={};r.map&&(l.MAP=1),r.normalMap&&(l.NORMAL_MAP=1),r.surfaceMap&&(l.SURFACE_MAP=1),r.emissiveMap&&(l.EMISSIVE_MAP=1),r.occlusionMap&&(l.OCCLUSION_MAP=1),r.alphaTest>0&&(l.ALPHA_TEST=1);const u=Object.keys(l).join();return u!==s&&(s=u,a.defines=a._env?{...l,ENV:1}:l,a._key=null),a},a.set({}),e._env?.(a),a}var Fr=`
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
`,zr=`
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
`,Dr=`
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
`,Or=Dr+`
  if (uSheen.r + uSheen.g + uSheen.b > 0.0) c += uSheen * sheenGlint(N, vW, V, uCoat.z, sunlit);
  if (uCoat.x > 0.0) {
    float Fc = 0.04 + 0.96 * pow(1.0 - max(dot(Ng, V), 0.0), 5.0);
    c = c * (1.0 - uCoat.x * Fc) + coatGlint(Ng, vW, V, uCoat.y, sunlit) * uCoat.x;
    glow *= 1.0 - uCoat.x * Fc;
  }
`;function Ur(e,n={}){const r={clearcoat:0,clearcoatRoughness:.05,sheen:"#000000",sheenRoughness:.5,iridescence:0,iridescenceIOR:1.3,iridescenceThickness:400,anisotropy:0,anisotropyRotation:0,...n},a=Lr(e,n),t=a.uniforms,o=a.set;return t.uCoat={value:[0,.05,.5,0]},t.uSheen={value:[0,0,0]},t.uFilm={value:[0,1.3,400,0]},t.uBrush={value:[0,1,0,0]},a.fragment=a.fragment.replace("/*more-decl*/",Fr+zr).replace("/*more-normal*/","vec3 Ng = N;").replace("/*more-use*/",Or),a._key=null,a.set=(s={})=>{o(s),Object.assign(r,s),t.uCoat.value=[Number(r.clearcoat),Number(r.clearcoatRoughness),Number(r.sheenRoughness),0],t.uSheen.value=me(r.sheen);const i=Number(r.iridescenceThickness)>0?Math.min(1,Math.max(0,Number(r.iridescence)||0)):0,l=Math.min(1,Math.max(0,Number(r.anisotropy)||0)),u=Number(r.anisotropyRotation)||0;t.uFilm.value=[i,Math.max(1,Number(r.iridescenceIOR)||1),Math.max(0,Number(r.iridescenceThickness)||0),0],t.uBrush.value=[l,Math.cos(u),Math.sin(u),0];const c={...a.defines||{}},g=!!c.IRIDESCENCE+2*!!c.ANISOTROPY;return delete c.IRIDESCENCE,delete c.ANISOTROPY,delete c.GLINTS,i>0&&(c.IRIDESCENCE=c.GLINTS=1),l>0&&(c.ANISOTROPY=c.GLINTS=1),g!==(i>0)+2*(l>0)&&(a.defines=c,a._key=null),a},a.set({})}var Br=`
in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform mat4 viewMatrix;
uniform vec3 uColor; uniform float uOpacity;
`,to=`${Br}
void main() {
  vec3 n = normalize(mat3(viewMatrix) * normalize(vN));
  if (!gl_FrontFacing) n = -n;
  o = vec4(n * 0.5 + 0.5, uOpacity);
}
`,Xe=e=>typeof e=="function"?e():e&&typeof e=="object"&&typeof e.get=="function"?e.get():e,qe=`
uniform sampler2D tDepth; uniform mat4 uProj;
float viewZ(vec2 uv) { float n = texture(tDepth, uv).x * 2.0 - 1.0; return (uProj[3][2] - n * uProj[3][3]) / (n * uProj[2][3] - uProj[2][2]); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) * (uProj[2][3] * z + uProj[3][3]) - uProj[2].xy * z - uProj[3].xy) / vec2(uProj[0][0], uProj[1][1]), z); }
`;function Ir(e,{uniforms:n={},stage:r="light",depth:a=!1,defines:t={},update:o=null,name:s="",kind:i="pass"}={}){const l=({renderer:u})=>{const c={...n,tColor:{value:null},uPixel:{value:[1,1]}};a&&(c.tDepth={value:null},c.uProj={value:null});const g=Ae(e,c,{defines:t});return{stage:r,depth:a,kind:i,name:s,setSize(v,f){c.uPixel.value=[1/v,1/f]},render(v,f,d){c.tColor.value=v,a&&(c.tDepth.value=d.depth,c.uProj.value=d.camera.projection),o?.(d),g.render(u,f)}}};return l.uniforms=n,l}var $r=`
in vec2 vUv; out vec4 o;
uniform vec2 uPixel; uniform vec3 uAO;
${qe}${Ee.ign}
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
}`,gn=`
in vec2 vUv; out vec4 o;
uniform sampler2D tAO; uniform vec2 uStep; uniform vec3 uAO;
#ifdef LAST
uniform sampler2D tColor;
#endif
${qe}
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
}`;function jr({radius:e=.5,strength:n=1,bias:r=.03,samples:a=12,scale:t=1,only:o=!1}={}){return({renderer:s})=>{const i={value:[.5,.03,1]},l={tDepth:{value:null},uProj:{value:null}},u=Ae($r,{...l,uPixel:{value:[1,1]},uAO:i},{defines:{TAPS:Math.max(1,a|0)}}),c=Ae(gn,{...l,tAO:{value:null},uStep:{value:[0,0]},uAO:i}),g=Ae(gn,{...l,tAO:{value:null},tColor:{value:null},uStep:{value:[0,0]},uAO:i},{defines:{LAST:o?2:1}});let v=null,f=null;return{stage:"light",depth:!0,kind:"ambientOcclusion",setSize(d,m){v?.dispose(),f?.dispose();const b=Math.max(2,Math.round(d*t)),w=Math.max(2,Math.round(m*t));v=s.target(b,w,{format:"rgba8"}),f=s.target(b,w,{format:"rgba8"}),u.uniforms.uPixel.value=[1/d,1/m],c.uniforms.uStep.value=[1/b,0],g.uniforms.uStep.value=[0,1/w]},render(d,m,b){i.value=[Xe(e),Xe(r),Xe(n)],l.tDepth.value=b.depth,l.uProj.value=b.camera.projection,u.render(s,v),c.uniforms.tAO.value=v.texture,c.render(s,f),g.uniforms.tAO.value=f.texture,g.uniforms.tColor.value=d,g.render(s,m)},dispose(){v?.dispose(),f?.dispose()}}}}var Vr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec3 uLens;
${qe}${Ee.ign}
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
}`;function Gr({focus:e=5,aperture:n=.015,most:r=.02,samples:a=24}={}){const t={value:[5,.015,.02]};return Ir(Vr,{kind:"depthOfField",depth:!0,uniforms:{uLens:t},defines:{TAPS:Math.max(1,a|0)},update(){t.value=[Xe(e),Xe(n),Xe(r)]}})}var no=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${qe}
void main() {
  float behind = -viewZ(gl_FragCoord.xy * uPixel);
  o = vec4(1.0, vDepth <= behind + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0, 0.0, 1.0);
}`,ro=1<<20,ao=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${qe}
void main() { o = vec4(vDepth <= -viewZ(gl_FragCoord.xy * uPixel) + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0); }`,oo=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec4 uMirror; uniform vec4 uRay;
#ifdef OF
uniform sampler2D tMask;
#endif
${qe}${Ee.ign}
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
}`,io=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform mat4 uBefore; uniform vec2 uSmear;
${Ee.ign}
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
}`,Wr=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16),Hr=e=>typeof globalThis.cancelAnimationFrame=="function"?globalThis.cancelAnimationFrame(e):clearTimeout(e),Xr=.1,ge=[],ct=new Set,Be=de(!!globalThis.__clarityCheck),Pe=null,Ye=0,Ke=0,St=1,Et=!1,Qe=null,Tt=0;function kt(e){if(!ge.length)return;const n=ge.slice();Gt(()=>{for(const r of n)if(!r.dead)try{r.fn(e,Ke)}catch(a){console.error("[Clarity frame]",a)}})}function At(e,n){for(const r of[...ct])try{r.render(e,n)}catch(a){console.error("[Clarity renderer]",a)}}function bn(){if(Et||ge.length&&!Be.peek())return!0;for(const e of ct)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Ze(){if(Pe!=null)return;if(!Qe){Pe=Wr(yn);return}const e=Tt;Pe=-1,Qe(n=>{e===Tt&&yn(n)})}function yn(e){Pe=null;const n=Ye?Math.max(0,(e-Ye)/1e3):0;Ye=e,Et=!1;const r=Be.peek(),a=r?0:Math.min(n,Xr)*St;r||(Ke+=a,kt(a)),At(a,!r&&ge.length>0),bn()?Ze():Ye=0}function wn(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");const r={fn:e,priority:Number(n.priority)||0,dead:!1};let a=ge.findIndex(o=>o.priority>r.priority);a<0&&(a=ge.length),ge.splice(a,0,r);const t=()=>{if(r.dead)return;r.dead=!0;const o=ge.indexOf(r);o>=0&&ge.splice(o,1)};return vt()&&Fe(t),Ze(),t}var Ie={get paused(){return Be.get()},pause(){Be.set(!0)},resume(){Be.peek()&&(Be.set(!1),Ye=0,Ze())},toggle(){Be.peek()?Ie.resume():Ie.pause()},get timeScale(){return St},set timeScale(e){const n=Number(e);St=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return Ke},set elapsed(e){const n=Number(e);Number.isFinite(n)&&n>=0&&(Ke=n)},get running(){return Pe!=null},get callbacks(){return ge.length},step(e=1/60){const n=Math.max(0,Number(e)||0);Ke+=n,kt(n),At(n,ge.length>0)},advance(e,n=1/60){const r=Math.max(1e-4,Number(n)||.016666666666666666);let a=Math.max(0,Number(e)||0),t=0;for(;a>1e-9&&t<1e6;){const o=Math.min(r,a);Ke+=o,kt(o),a-=o,t++}return At(0,ge.length>0),t},request(){Et=!0,Ze()},drive(e){Pe!=null&&!Qe&&Hr(Pe),Tt++,Pe=null,Ye=0,Qe=typeof e=="function"?e:null,bn()&&Ze()},get driven(){return Qe!=null}};function qr(e){return ct.add(e),Ze(),()=>{ct.delete(e)}}var Mt="clarity-gl",et=2,xn=e=>mt(e)||typeof e=="function",oe=e=>mt(e)?e.get():typeof e=="function"?e():e;function te(e,n,r,a){n!==void 0&&(xn(n)?Se(()=>{const t=oe(n);Ge(()=>r(t)),e.__glctx?.invalidate(e,a)}):r(n))}function he(e){return mt(e)&&(e=e.peek()),typeof e=="function"?e:null}var Yr=(...e)=>e.some(xn)?()=>e.map(oe):e,Ce=(e,n=0)=>{const r=Number(e);return Number.isFinite(r)?r:n};function Kr(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=Ce(n[0]),e[1]=Ce(n[1]),e[2]=Ce(n[2]);return}"x"in n&&(e[0]=Ce(n.x)),"y"in n&&(e[1]=Ce(n.y)),"z"in n&&(e[2]=Ce(n.z))}}function Zr(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function Jr(e){const n=e.__glnode;if(!n||e.__glkind==="scene")return;const r=Zr(e);if(!r){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==r.__glnode&&r.__glnode.add(n),e.__glparent=r.__glnode,e.__glctx=r.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate(e,"added")}function Qr(e){const n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(e,"removed"),e.__glparent=null,e.__glctx=null)}var _n=!1;function Nt(e,n){!_n&&typeof customElements<"u"&&(customElements.get(Mt)||customElements.define(Mt,class extends HTMLElement{connectedCallback(){Jr(this)}disconnectedCallback(){Qr(this)}}),_n=!0);const r=document.createElement(Mt);return r.setAttribute("data-kind",e),r.style.display="none",r.__glnode=n,r.__glkind=e,n.kind??(n.kind=e),n._el=r,r}function Pt(e,n){const r=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],a=We(r);a&&e.appendChild(a)}var ea=/^(position|rotation|scale)-([xyz])$/,ta=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|focus|blur|key(?:down|up))$/i;function ut(e,n,r){const a=Nt(e,n);te(a,r.name,o=>{n.name=o==null?"":String(o),o==null?a.removeAttribute("data-name"):a.setAttribute("data-name",n.name)});for(const o of["position","rotation","scale"])r[o]!==void 0&&te(a,r[o],s=>Kr(n[o],s),o);for(const o of Object.keys(r)){const s=ea.exec(o),i=!s&&ta.exec(o),l=i&&he(r[o]);if(s)te(a,r[o],u=>{n[s[1]]["xyz".indexOf(s[2])]=Ce(u)},o);else if(l){const u=i[1].toLowerCase().replace("double","dbl");(n.on??(n.on={}))[u]=l,/^(focus|blur|key)/.test(u)||(a.__glon=!0)}}for(const o of["label","role","focusable","aria"])r[o]!==void 0&&te(a,r[o],s=>{(n.a11y??(n.a11y={}))[o]=s});te(a,r.pickable,o=>{n.pickable=o!==!1}),te(a,r.visible,o=>{n.visible=o!==!1},"visible"),te(a,r.castShadow,o=>{n.layers=o?n.layers|et:n.layers&~et}),te(a,r.renderOrder,o=>{n.order=Ce(o)});const t=r.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),a}var Sn={box:(e=1,n=1,r=1)=>[dr(e,n,r),0],sphere:(e=1,n=3)=>[fn(e,n),60],icosahedron:(e=1,n=0)=>[fn(e,n),0],octahedron:(e=1)=>[pr(e),0],plane:(e=1,n=1)=>[vr(e,n),0],ground:(e=1,n=1)=>[gr(e,n),0],cylinder:(e=1,n=1,r=24,a=e)=>[un(e,n,r,{top:a}),40],cone:(e=1,n=1,r=24)=>[hr(e,n,r),40],torus:(e=1,n=.4,r=32,a=12)=>[mr(e,n,r,a),80]};function na(e,n,r){if(e instanceof He)return[e,!1];let a,t=r??0;if(Array.isArray(e)||ArrayBuffer.isView(e))a=e;else{const o=Sn[e??"box"];if(!o)throw new Error(`[clarity-gl] unknown geometry "${e}": use one of ${Object.keys(Sn).join(", ")}, a triangle list or a Geometry`);const s=o(...Array.isArray(n)?n:n==null?[]:[n]);a=s[0],r==null&&(t=s[1])}return[new He({attributes:{position:{data:new Float32Array(a)},normal:{data:br(a,t)}}}),!0]}var En=["color","emissive","emissiveIntensity","roughness","metalness","flatShading","receiveShadow","opacity"];function tt(e={}){return Oe(()=>{const n=new Ue,r=ut("mesh",n,e);let a=null,t=null;te(r,Yr(e.geometry,e.args,e.crease),([i,l,u])=>{const[c,g]=na(i,l,u);a&&a!==c&&a.dispose(),a=g?c:null,n.geometry=c},"geometry");const o={side:oe(e.side)??"front"};for(const i of En)e[i]!==void 0&&(o[i]=Ge(()=>oe(e[i])));const s=he(e.material)||(oe(e.material)??"standard");r.__glonAttach=i=>{n.material||(typeof s=="object"?n.material=s:(t=(typeof s=="function"?s:s==="basic"?Cr:vn)(i.lights,o),n.material=t))},te(r,e.params,i=>{i&&(Object.assign(o,i),t?.set(i))},"params");for(const i of En)e[i]!==void 0&&te(r,e[i],l=>{o[i]=l,t?.set({[i]:l})},i);if(typeof s=="object"){for(const i of Object.values(s.uniforms))te(r,i,()=>{},"a uniform");te(r,e.uniforms,i=>{for(const l in i){const u=s.uniforms[l];u&&"value"in u?u.value=i[l]:s.uniforms[l]={value:i[l]}}})}return Fe(()=>a?.dispose()),Pt(r,e.children),r},"Mesh")}function ra(e={}){return Oe(()=>{const n=ut("group",new Ue,e);return Pt(n,e.children),n},"Group")}function Tn(e,n,r){const a=(t={})=>Oe(()=>{const o=new Ue;o.light={kind:n,color:"#ffffff",intensity:1};const s=ut(e,o,t);return te(s,t.color,i=>{i!=null&&(o.light.color=i)}),te(s,t.intensity,i=>{i!=null&&(o.light.intensity=Number(i))}),r?.(s,o,t),s},e);return Object.defineProperty(a,"name",{value:e}),a}var aa=Tn("HemisphereLight","sky",(e,n,r)=>{n.light.groundColor="#000000",te(e,r.groundColor,a=>{a!=null&&(n.light.groundColor=a)})});function oa(e,n,r){Object.assign(n.light,{distance:0,reach:0,decay:2,castShadow:!1,mapSize:512}),te(e,r.distance,a=>{a!=null&&(n.light.distance=n.light.reach=Number(a))}),te(e,r.decay,a=>{a!=null&&(n.light.decay=Number(a))}),te(e,r.castShadow,a=>{n.light.castShadow=!!a}),te(e,r.shadowMapSize,a=>{a!=null&&(n.light.mapSize=Number(a))})}var ia=Tn("PointLight","point",oa),kn=null,Ct=globalThis.__clarityCheck;function sa(e){kn=typeof e=="function"?e:null}var la=(e,n)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-UY3VEMT4.js").then(r=>r.webgpu(e,n)):null,An=()=>import(import.meta.url).catch(()=>null),Rt=new WeakMap,ca=e=>{const n=Rt.get(e);return n?n.tools||(n.tools=import("./inspect-R5EV4GMY.js").then(r=>n.live=r.inspect(n.parts))):Promise.resolve(null)};function ua(e={}){return Oe(()=>{const n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+oe(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";const r=document.createElement("canvas");r.style.display="block",r.style.width="100%",r.style.height="100%",r.style.outline="none",n.appendChild(r);const a=new on,t=oe(e.camera)||{};a.perspective(t.fov??50,1,t.near??.1,t.far??1e3);const o=e.root||new Ue,s=oe(e.lights)||pn(),i=oe(e.quality);let l=null,u=null,c=!1,g=!0,v=0,f=null,d=null,m=[0,0,0],b=!1,w=null,_=!1,M=null,B=null,$=!1;const P=new Set;let T=[],D=[],j=null,x=null;const I=[],q=(p="invalidate()",S)=>{let k=0;for(;k<T.length&&(T[k]!==p||T[k+1]!==S);)k+=3;k<36&&(T[k]=p,T[k+1]=S,T[k+2]=(T[k+2]||0)+1)};let Y=null;const V=()=>{if(Y){const p=Y;Y=null,K.invalidate(p[0],p[1])}},fe=(p,S)=>(p&&p.__glkind?p.__glkind+(p.__glnode&&p.__glnode.name?' "'+p.__glnode.name+'"':""):String(p))+(S?": "+S:""),K={canvas:r,el:n,camera:a,scene:o,lights:s,get name(){return oe(e.name)??""},quality:i,get renderer(){return l},get backend(){return l?l.backend:null},get effects(){return u},get renders(){return v},get stats(){return l?l.stats:null},invalidate(p,S){g=!0,q(p,S),l&&Ie.request()},render(){l&&(q("render()"),F(0))},get why(){const p=[];for(let S=0;S<D.length;S+=3)p.push(fe(D[S],D[S+1])+(D[S+2]>1?" ×"+D[S+2]:""));return p},watch(p){return(j??(j=new Set)).add(p),()=>j.delete(p)},screenshot(p="image/png",S){return K.render(),l?r.toDataURL(p,S):""},inspect:()=>An().then(p=>p&&p.inspectScene?p.inspectScene(K):null),announce(p,S){M?M.announce(p,S):B=[p,S]},get a11y(){return M}};n.__glscene=K,Rt.set(K,{parts:{api:K,clock:Ie,lightNodes:P,lights:s,lamps:le},tools:null,live:null});const pe={clock:Ie,pinned:oe(e.backend)===!1,without:!1};Ct?.scene?.(K,pe);const ee=new Set,Z={lights:s,camera:a,canvas:r,invalidate:K.invalidate,beforeRender(p){return ee.add(p),()=>ee.delete(p)},later(p,S){Ie.paused?Y=[p,S]:K.invalidate(p,S)},xr(p){x?p(x):e.xr&&I.push(p)},_attached(p){p.__glon&&!e.events&&!e.xr&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),p.__glnode.a11y&&p.__glkind!=="text"&&!e.a11y&&!n.__glwarned&&(n.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),ne(p.__glnode,S=>{S.light&&P.add(S)})},_detached(p){ne(p.__glnode,S=>P.delete(S))}},ne=(p,S)=>{S(p);for(const k of p.children)ne(k,S)},ae=Nt("scene",o);ae.__glctx=Z;const y=[0,2,6],N=[0,0,0];a.place(y,N),te(ae,e.camera,p=>{p&&((p.fov!=null||p.near!=null||p.far!=null)&&a.perspective(p.fov??a.fov,a.aspect,p.near??a.near,p.far??a.far),p.position&&(y[0]=p.position[0],y[1]=p.position[1],y[2]=p.position[2]),p.lookAt&&(N[0]=p.lookAt[0],N[1]=p.lookAt[1],N[2]=p.lookAt[2]),(p.position||p.lookAt)&&a.place(y,N))}),te(ae,e.background,p=>{m=p==null||p===!1?[0,0,0]:xt(p)}),te(ae,e.fog,p=>{p?s.fog(p.color??"#000000",{near:p.near??0,far:p.far??0,density:p.density??0}):s.fog(null)}),te(ae,e.shadows,p=>{b=!!p}),te(ae,e.label,p=>{p==null||p===""?(r.removeAttribute("aria-label"),r.removeAttribute("role")):(r.setAttribute("role","img"),r.setAttribute("aria-label",String(p)))});let R;te(ae,e.announce,p=>{p!==R&&(R=p,p!=null&&p!==""&&K.announce(p))}),i&&te(ae,i.level,()=>z()),Pt(ae,e.children),n.appendChild(ae);const U=[0,0,0],H=[];let X=!1,J=!1;function h(){o.updateWorld(null);let p=null,S=null,k=null,C=0,A=0;H.length=0;let L=0;for(const W of P){const O=W.light;!W.visible||O.off||(O.kind==="sky"?p=O:O.kind==="ambient"?S=O:O.kind==="sun"?k=W:(O.kind==="point"||O.kind==="spot")&&A++<le&&(U[0]=W.world[12],U[1]=W.world[13],U[2]=W.world[14],O.kind==="spot"?s.spot(C,U,O.target,O.color,O.intensity,O):s.point(C,U,O.color,O.intensity,O.distance,O.decay),O.castShadow&&O.intensity>0&&(H.push(C),L=Math.max(L,O.mapSize)),C++))}const Q=he(e.manyLamps);for(Q?[C,L]=Q(s)._take(P,s,a,H):(s._many?.clear(),A>le&&!J&&(J=!0,console.warn("[clarity-gl] over 8 lamps: use manyLamps")));C<le;C++)s.point(C,U,"#000000",0);if(p?s.sky(p.color,p.groundColor,p.intensity):s.sky("#000000","#000000",0),S?s.ambient(S.color,S.intensity):s.ambient("#000000",0),k?s.sun([k.world[12],k.world[13],k.world[14]],k.light.color,k.light.intensity,k.light.target):s.sun([0,1,0],"#000000",0),k&&k.light.castShadow&&b&&(!i||i.get("shadows"))){const W=i?Math.min(k.light.mapSize,i.get("shadowMapSize")):k.light.mapSize,O=k.light.cascades>1&&he(e.cascades);k.light.cascades>1&&!O&&!$&&($=!0,console.warn("[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from '@clarity-js/gl'): the sun has one shadow map without it.")),O?O(s,l,o,{cascades:k.light.cascades,camera:a,distance:k.light.distance,size:W,layers:et}):s.castShadows(l,o,{size:W,extent:k.light.extent,layers:et})}else s.noShadows(l);const G=H.length&&b&&(!i||i.get("shadows"))?he(e.lamps):null;H.length&&b&&!he(e.lamps)&&!X&&(X=!0,console.warn("[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>")),G?G(s,l,o,{which:H,size:i?Math.min(L,i.get("shadowMapSize")):L,layers:et}):s._lampless(l)}K.light=h;const E=()=>u&&(_||!i||i.get("effects"))?u:null;function F(p){const S=l.stats,k=S.calls,C=S.triangles,A=S.culled,L=D;D=T,T=L,T.length=0,h(),i?.tick();for(const Q of ee)Q(p,l);if(x&&x.session?(x._draw(()=>l.render(o,a),_?null:E(),p),s.toScreen(!E())):E()?u.render(p):(l.setTarget(null),l.clear(m[0],m[1],m[2],1),l.render(o,a)),l.flush(),S.frames++,v++,j){const Q={frame:v,time:performance.now(),dt:p,why:K.why,calls:S.calls-k,triangles:S.triangles-C,culled:S.culled-A};for(const G of j)G(Q)}M?.place()}function z(){if(!l)return;const p=n.clientWidth||300,S=n.clientHeight||150,k=Math.min(globalThis.devicePixelRatio||1,Number(oe(e.dpr))||2)*(i&&!_?i.get("scale"):1);s.toScreen(!E()),l.setSize(p*k,S*k),a.perspective(a.fov,p/S,a.near,a.far),u?.setPixelRatio?.(k),u?.setSize?.(p,S),K.invalidate("resize")}return Xn(async()=>{const p=Ct&&Ct.backend,S={antialias:!!oe(e.antialias),alpha:!!oe(e.alpha)};let k=p==="webgl2"||oe(e.backend)===!1?null:e.xr?globalThis.XRGPUBinding&&he(e.backend)||null:he(e.backend)||kn;if(!k&&p==="webgpu"&&!pe.pinned&&!e.xr){if(k=(await An())?.webgpu||null,c)return;k||(pe.without=!0)}if(k){try{l=await k(r,e.xr?{...S,xr:!0}:S)||null}catch(O){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",O?.message??O),l=null}if(c){l?.dispose(),l=null;return}}if(!l)try{l=ur(r,S)}catch(O){console.error(O?.message??O);return}l.onRestore(()=>K.invalidate("the context came back")),s.noShadows(l);const C=he(e.effects),A=he(e.upscale),L=C||A;if(C&&A&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),L){try{u=await L({renderer:l,scene:o,camera:a,canvas:r,lights:s,quality:i,invalidate:K.invalidate,background:()=>m}),_=!!u&&!C}catch(O){console.error("[clarity-gl] the lens failed, drawing without it:",O?.message??O),u=null}if(c){u?.dispose?.();return}}typeof ResizeObserver<"u"?(d=new ResizeObserver(()=>z()),d.observe(n)):addEventListener("resize",z),z(),f=qr({needsFrame:()=>g||!!(x&&x.session)||oe(e.frameloop)==="always",render(O,ie){if(!l)return;const ce=oe(e.frameloop)??"auto";O>0&&V(),(g||ce==="always"||ce==="auto"&&ie)&&(ce==="always"?q('frameloop="always"'):ce==="auto"&&ie&&q("frame() callbacks are running"),g=!1,F(O))}});const Q=he(e.a11y);Q&&(M=Q({canvas:r,el:n,camera:a,scene:o}),B&&(M.announce(...B),B=null));const G=he(e.events);if(G){const O=G({canvas:r,camera:a,scene:o,cursor:()=>oe(e.cursor)!==!1});w=O.stop,K.pick=O.pick}const W=he(e.xr);if(W){x=K.xr=W({api:K,canvas:r,camera:a,scene:o,renderer:l,lights:s,resize:z,background:()=>m});for(const O of I.splice(0))O(x)}K.invalidate("the scene started"),he(e.onCreated)?.(K)}),Se(()=>{Ie.paused||Ge(V)}),Fe(()=>{c=!0;const p=Rt.get(K);p.live?p.live.dispose():p.tools?.then(S=>S.dispose()),x?.dispose(),x=null,f?.(),d?.disconnect(),w?.(),M?.stop(),M=null,!d&&typeof removeEventListener=="function"&&removeEventListener("resize",z),u?.dispose?.(),u=null,s.dispose(),l?.dispose(),l=null}),n},"Scene")}var fa=`
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint h) { return float(pcg(h) >> 8u) * (1.0 / 16777216.0); }
vec3 rand3(uint h) { return vec3(rnd(h), rnd(h + 1u), rnd(h + 2u)); }
`,da=e=>Object.entries(e).map(([n,r])=>{const a=typeof r=="function"?r():r?.peek?r.peek():r?.value,t=a?.length,o=typeof a=="number"?"float":t===2?"vec2":t===3?"vec3":t===4?"vec4":t===16?"mat4":a&&a.width?a.depth?"sampler3D":"sampler2D":null;return o?`uniform ${o==="sampler3D"?"highp ":""}${o} ${n};
`:""}).join(""),ha=(e,n)=>`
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
${n}${fa}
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
}`,pa="out vec4 o; void main() { o = vec4(0.0); }",ma=`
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
}`,va=`
in vec2 vUv; in vec4 vColor; in float vDepth; out vec4 o;
uniform sampler2D tSprite; uniform float uSprite;
${lt}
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
}`,Lt=(e,n,r)=>Array.isArray(e)?[Number(e[0]),Number(e[1])]:e==null?[n,r]:[Number(e),Number(e)],ft=(e,n)=>Array.isArray(e)?[Number(e[0]),Number(e[1]),Number(e[2])]:e==null?n:[Number(e),Number(e),Number(e)],Mn=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function ga(e,n={}){const r=Math.max(1,Math.floor(n.count??4096)),a=n.blend==="alpha"?"alpha":"add",t=()=>({aPos:{data:new Float32Array(r*4),size:4,dynamic:!0},aVel:{data:new Float32Array(r*4),size:4,dynamic:!0}}),o=[new He({attributes:t(),count:r,mode:"points"}),new He({attributes:t(),count:r,mode:"points"})],s=new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),i=o.map(T=>new He({attributes:{corner:{data:s,size:2},aPos:{size:4,instanced:!0,shared:[T,"aPos"]},aVel:{size:4,instanced:!0,shared:[T,"aVel"]}},count:6,instances:r})),l={uStep:{value:[0,0,0,r]},uSpawn:{value:[0,0]},uEmitter:{value:Mn},uShape:{value:[0,0,0,0]},uVelocity:{value:[0,2,0]},uVelSpread:{value:[.5,.5,.5]},uLife:{value:[1,2]},uGravity:{value:[0,-3,0]},uAir:{value:[0,0,1,1]},uFloor:{value:[0,0,.4]},...n.uniforms||{}},u=Ne({vertex:ha(n.force||"",da(n.uniforms||{})),fragment:pa,uniforms:l,feedback:{oPos:"aPos",oVel:"aVel"},depthTest:!1,depthWrite:!1,cull:"none"}),c={...e.uniforms,uSize:{value:[.15,0,0,0]},uColorA:{value:[1,1,1,1]},uColorB:{value:[1,1,1,0]},tSprite:{value:null},uSprite:{value:0}},g=Ne({vertex:ma,fragment:va,uniforms:c,defines:a==="add"?{ADD:1}:{},blend:a,depthWrite:!1,cull:"none"}),v=new Ue(i[0],g);v.pickable=!1,v.order=4;const f={rate:null,lifetime:[1,2],color:"#ffffff",opacity:[1,0],size:[.15,0]};let d=0,m=0,b=0,w=0,_=0,M=0,B=0,$=0;const P={node:v,count:r,material:g,step:u,get rate(){return f.rate??r/l.uLife.value[1]},get busy(){return M},get emitting(){return f.emitting!==!1&&P.rate>0},set(T={}){if(Object.assign(f,T),T.lifetime!==void 0&&(l.uLife.value=Lt(T.lifetime,1,2)),T.spread!==void 0||T.radius!==void 0){const D=ft(f.spread,[0,0,0]);l.uShape.value=[D[0],D[1],D[2],Number(f.radius??0)]}if(T.velocity!==void 0&&(l.uVelocity.value=ft(T.velocity,[0,2,0])),T.velocitySpread!==void 0&&(l.uVelSpread.value=ft(T.velocitySpread,[.5,.5,.5])),T.gravity!==void 0&&(l.uGravity.value=ft(T.gravity,[0,-3,0])),(T.drag!==void 0||T.turbulence!==void 0||T.turbulenceScale!==void 0||T.turbulenceSpeed!==void 0)&&(l.uAir.value=[Number(f.drag??0),Number(f.turbulence??0),Number(f.turbulenceScale??1),Number(f.turbulenceSpeed??1)]),(T.floor!==void 0||T.bounce!==void 0)&&(l.uFloor.value=[f.floor==null?0:1,Number(f.floor??0),Number(f.bounce??.4)]),T.size!==void 0||T.stretch!==void 0){const D=Lt(f.size,.15,0);c.uSize.value=[D[0],D[1],Number(f.stretch??0),0]}if(T.color!==void 0||T.opacity!==void 0){const D=Array.isArray(f.color)&&typeof f.color[0]!="number"?f.color:[f.color,f.color],j=Lt(f.opacity,1,0),x=me(D[0]),I=me(D[1]);c.uColorA.value=[x[0],x[1],x[2],j[0]],c.uColorB.value=[I[0],I[1],I[2],j[1]]}return T.texture!==void 0&&(c.tSprite.value=T.texture||null,c.uSprite.value=T.texture?1:0),T.seed!==void 0&&($=Math.abs(Math.floor(Number(T.seed)))||0),P},emit(T=r){return b+=Math.max(0,Math.floor(T)),P},update(T,D){D=Math.min(Math.max(D,0),.1);const j=f.emitting===!1?0:P.rate;m+=j*D;let x=Math.floor(m);if(m-=x,x=Math.min(r,x+b),b=0,x>0)M=Math.max(M,l.uLife.value[1]*1.001+.001+D);else if(M<=0)return P;return M-=D,_+=D,l.uEmitter.value=v.world||Mn,l.uStep.value=[D,_,($+ ++B)%16777216,r],l.uSpawn.value=[w,x],w=(w+x)%r,fr(T,o[d],o[1-d],u),d=1-d,v.geometry=i[d],P},reset(){for(const T of o)T.touch("aPos").touch("aVel");return m=b=w=B=0,M=0,P},dispose(){for(const T of o)T.dispose();for(const T of i)T.dispose()}};return P.set({lifetime:[1,2],size:[.15,0],color:"#ffffff",opacity:[1,0],...n})}var ba=["emitting","rate","lifetime","spread","radius","velocity","velocitySpread","gravity","drag","turbulence","turbulenceScale","turbulenceSpeed","floor","bounce","size","stretch","color","opacity","texture","seed"];function ya(e={}){return Oe(()=>{const n=new Ue,r=ut("particles",n,{...e,ref:void 0}),a={};let t=null,o=null;for(const s of ba)e[s]!==void 0&&te(r,e[s],i=>{a[s]=i,t?.set({[s]:i})},s);return r.__glonAttach=s=>{if(t)return;t=ga(s.lights,{count:oe(e.count),blend:oe(e.blend),force:oe(e.force),uniforms:e.uniforms,...a}),n.add(t.node);const i=e.ref;typeof i=="function"?i(t):i&&i._type==="signal"?i.set(t):i&&typeof i=="object"&&"current"in i&&(i.current=t),o=s.beforeRender((l,u)=>{t.update(u,l),(t.busy>0||t.emitting)&&(s.later||s.invalidate)(r,t.emitting?"particles are being born":"particles are alive")}),s.invalidate(r,"added")},Fe(()=>{o?.(),t?.dispose()}),r},"Particles")}var Ft=1<<23,wa=/void\s+main\s*\(\s*\)/,xa=e=>`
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
`;function _a(e,n={}){return e.glass=n&&{ior:1.5,thickness:.5,tint:"#ffffff",frost:0,edge:1,...e.glass||{},...n},e}function Sa(){return({renderer:e,scene:n,invalidate:r})=>{const a={tGlassBack:{value:null},tGlassDepth:{value:null},uGlassPixel:{value:[1,1]},uGlassView:{value:null},uGlassProj:{value:null}},t=new WeakMap,o=new Map,s=Ae("in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }",{tColor:{value:null}});let i=0;const l=(f,d,m)=>new RegExp("\\b"+d+"\\s+vec3\\s+"+m+"\\b").test(f),u=f=>!!f.glass&&l(f.vertex,"out","vW")&&l(f.vertex,"out","vN"),c=f=>{let d=t.get(f);const m=Object.keys(f.uniforms).length+JSON.stringify(f.defines);if(!d||d.fragment!==f.fragment||d.vertex!==f.vertex||d.as!==m){const w=(/out\s+vec4\s+(\w+)\s*;/.exec(f.fragment)||[0,"o"])[1],_={uGlass:{value:[1.5,.5,0,1]},uGlassTint:{value:[1,1,1]}};t.set(f,d={fragment:f.fragment,vertex:f.vertex,as:m,own:_,mat:Ne({vertex:f.vertex,fragment:f.fragment.replace(wa,"void glassMain()")+(l(f.fragment,"in","vW")?"":`
in vec3 vW;`)+(l(f.fragment,"in","vN")?"":`
in vec3 vN;`)+xa(w),uniforms:{...f.uniforms,...a,..._},defines:f.defines,blend:null,depthTest:!1,depthWrite:!1,cull:f.cull})})}const b=f.glass;return d.own.uGlass.value=[Math.max(1,Number(b.ior)||1),Number(b.thickness)||0,Math.max(0,Number(b.frost)||0)*.06,Number(b.edge??1)],d.own.uGlassTint.value=me(b.tint),d.mat},g=f=>{f.layers=f.layers&~Ft|1},v=(f,d)=>{if(f.visible!==!1){f.geometry&&f.material&&d(f);for(const m of f.children)v(m,d)}};return{stage:"light",depth:!0,kind:"refraction",rest(){for(const f of o.keys())g(f);o.clear()},setSize(f,d){a.uGlassPixel.value=[1/f,1/d]},render(f,d,m){const b=[],w=[];i++,v(n,_=>{const M=u(_.material);o.has(_)?M&&(o.set(_,i),b.push(_)):M&&_.layers&1&&w.push(_)});for(const[_,M]of o)M!==i&&(o.delete(_),g(_));if(s.uniforms.tColor.value=f,s.render(e,d),b.length){a.tGlassBack.value=f,a.tGlassDepth.value=m.depth,a.uGlassView.value=m.camera.view,a.uGlassProj.value=m.camera.projection;for(const _ of b)_._own=_.material,_.material=c(_._own);e.setTarget(d),e.render(n,m.camera,{layers:Ft});for(const _ of b)_.material=_._own,_._own=void 0}for(const _ of w)o.set(_,i),_.layers=_.layers&-2|Ft;w.length&&r?.("glass","taken over")},dispose(){this.rest()}}}}var Re=4,Ea=`
uniform vec4 uAreaAt[${Re}];        // the middle of each glowing rectangle · 1: it is lit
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
vec3 areaLit(vec3 matte, vec3 f0, vec3 N, vec3 P, vec3 V, float a2) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${Re}; i++) {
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
`,zt="vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {",Dt="c *= open;",Ta=`
  c += areaLit(matte, f0, N, P, V, a2);`,Ot=(e,n)=>[e[0]-n[0],e[1]-n[1],e[2]-n[2]],ka=(e,n)=>[e[1]*n[2]-e[2]*n[1],e[2]*n[0]-e[0]*n[2],e[0]*n[1]-e[1]*n[0]],Nn=(e,n)=>e[0]*n[0]+e[1]*n[1]+e[2]*n[2],Pn=e=>{const n=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/n,e[1]/n,e[2]/n]};function Aa(e){const n=e.uniforms,r={};for(const o of["uAreaAt","uAreaX","uAreaY","uAreaLight"])r[o]=n[o]={value:new Float32Array(Re*4)};const a=o=>{!o.fragment||o.fragment.includes("areaLit(")||!o.fragment.includes(zt)||!o.fragment.includes(Dt)||(o.fragment=o.fragment.replace(zt,Ea+zt).replace(Dt,Dt+Ta),o._key=null,Object.assign(o.uniforms,r))},t=e._env;e._env=t?o=>{t(o),a(o)}:a;for(const o of e._lit){const s=o.deref();s&&a(s)}return{boxes:r,slots:new Array(Re).fill(null)}}function Ma(e,n={}){const r=e._area??(e._area=Aa(e)),a=r.slots.indexOf(null);if(a<0)throw new Error(`[clarity/gl] areaLight: a set of lights has at most ${Re} area lights. dispose() one first.`);const t={position:[0,3,0],target:[0,0,0],up:[0,1,0],width:1,height:1,color:"#ffffff",intensity:1,on:!0,name:"",off:!1,set(o={}){for(const m in o)o[m]!==void 0&&m in t&&typeof t[m]!="function"&&(t[m]=o[m]);const{boxes:s}=r,i=Pn(Ot(t.target,t.position));let l=Ot(t.up,i.map(m=>m*Nn(t.up,i)));Nn(l,l)<1e-8&&(l=Ot([0,0,1],i.map(m=>m*i[2]))),l=Pn(l);const u=ka(l,i),c=Number(t.width)/2,g=Number(t.height)/2,v=me(t.color),f=Number(t.intensity),d=t.on&&!t.off&&f>0&&c>0&&g>0;return s.uAreaAt.value.set([t.position[0],t.position[1],t.position[2],d?1:0],a*4),s.uAreaX.value.set([u[0]*c,u[1]*c,u[2]*c,0],a*4),s.uAreaY.value.set([l[0]*g,l[1]*g,l[2]*g,0],a*4),s.uAreaLight.value.set([v[0]*f,v[1]*f,v[2]*f,0],a*4),t},corners(){const o=r.boxes.uAreaAt.value,s=r.boxes.uAreaX.value,i=r.boxes.uAreaY.value,l=a*4;return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,c])=>[0,1,2].map(g=>o[l+g]+u*s[l+g]+c*i[l+g]))},dispose(){r.slots[a]===t&&(r.slots[a]=null,r.boxes.uAreaAt.value[a*4+3]=0)}};return r.slots[a]=t,t.set(n)}function Cn(e={}){return Oe(()=>{const n=Nt("arealight",new Ue);let r=null,a=null;const t=["position","target","up","width","height","color","intensity","on","name"],o=()=>{const s={};for(const i of t){const l=oe(e[i]);l!=null&&(s[i]=l)}return s};for(const s of t)te(n,e[s],i=>{r&&i!=null&&(r.set({[s]:i}),a.invalidate("an area light"))});return n.__glonAttach=s=>{if(r)return;a=s,r=Ma(s.lights,o());const i=he(e.shadows);if(i){const l=s._areaCast??(s._areaCast=[]);l.length||s.beforeRender((u,c)=>{if(l.length){let g=n.__glnode;for(;g.parent;)g=g.parent;i(s.lights,c,g,{which:l,size:l.size})}}),l.push(r),l.size=Math.max(l.size||0,Number(oe(e.mapSize))||512)}s.invalidate("an area light")},Fe(()=>{const s=a?._areaCast,i=s?s.indexOf(r):-1;i>=0&&s.splice(i,1),r?.dispose(),a?.invalidate("an area light")}),n},"AreaLight")}var Na={x:{neg:["ArrowLeft","KeyA"],pos:["ArrowRight","KeyD"],pad:0,stick:"x",tilt:"x"},y:{neg:["ArrowUp","KeyW"],pos:["ArrowDown","KeyS"],pad:1,stick:"y",tilt:"y"}},Pa=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"],Ca=.15,nt=e=>e<-1?-1:e>1?1:e,Rn=e=>Math.abs(e)<Ca?0:e;function Te(e){return typeof e!="string"||!e?e:e===" "?"Space":/^[a-z]$/i.test(e)?"Key"+e.toUpperCase():/^[0-9]$/.test(e)?"Digit"+e:e}function Ra(e={}){const n=e.target??(typeof window<"u"?window:null),r=new Set(e.preventDefault===!1?[]:e.preventDefault??Pa),a={...Na,...e.axes??{}},t=new Map,o=new Map,s=y=>{let N=t.get(y);return N||(N=de(!1),t.set(y,N)),N},i=de({x:0,y:0,active:!1}),l=de({x:0,y:0,down:!1,type:"mouse"}),u=de([]),c=de([]),g=de({active:!1,scale:1,rotation:0,x:0,y:0}),v=de({x:0,y:0,active:!1}),f=[];let d=!1;const m=(y,N,R,U)=>{!y||!y.addEventListener||(y.addEventListener(N,R,U),f.push(()=>y.removeEventListener(N,R,U)))},b=y=>{const N=y.target;if(!N||N===n)return!1;const R=N.tagName;return R==="INPUT"||R==="TEXTAREA"||R==="SELECT"||N.isContentEditable},w=new Set;let _=!1;const M=(y,...N)=>{for(const R of[...w])R(y,...N)},B=(y,N,R)=>{const U=N?s(y):t.get(y);if(!U||U.peek()===N)return;U.set(N),M("key",y,N?1:0);const H=N&&o.get(y);if(H)for(const X of[...H])try{X(R)}catch(J){console.error("[Clarity input]",J)}},$=y=>{l.set(y),M("pointer",y)},P=y=>{i.set(y),M("stick",y)},T=y=>{u.set(y),M("pads",y)},D=y=>{v.set(y),M("tilt",y)};let j=null;const x=y=>{if(c.set(y),M("touches",y),y.length<2){j=null,g.peek().active&&g.set({active:!1,scale:1,rotation:0,x:0,y:0});return}const N=y[0],R=y[1],U=R.px-N.px,H=R.py-N.py,X=Math.hypot(U,H)||1,J=Math.atan2(H,U);(!j||j.a!==N.id||j.b!==R.id)&&(j={a:N.id,b:R.id,dist:X,angle:J});let h=J-j.angle;h>Math.PI?h-=Math.PI*2:h<-Math.PI&&(h+=Math.PI*2),g.set({active:!0,scale:X/j.dist,rotation:h,x:(N.x+R.x)/2,y:(N.y+R.y)/2})};m(n,"keydown",y=>{if(_||b(y))return;const N=y.code||Te(y.key);r.has(N)&&y.preventDefault?.(),B(N,!0,y)}),m(n,"keyup",y=>{_||B(y.code||Te(y.key),!1,y)});const I=()=>{for(const y of t.keys())B(y,!1)};m(typeof window<"u"?window:null,"blur",()=>{_||I()});const q=n&&n.getBoundingClientRect?n:null,Y=(y,N)=>{const R=q?q.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},U=R.width?(y.clientX-R.left)/R.width*2-1:0,H=R.height?(y.clientY-R.top)/R.height*2-1:0;_||$({x:nt(U),y:nt(H),down:N,type:y.pointerType||"mouse"})},V=(y,N)=>{if(_)return;const R=c.peek(),U=R.findIndex(E=>E.id===y.pointerId);if(!N){U>=0&&x(R.filter(E=>E.id!==y.pointerId));return}const H=q?q.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},X=y.clientX-H.left,J=y.clientY-H.top,h={id:y.pointerId??0,x:nt(H.width?X/H.width*2-1:0),y:nt(H.height?J/H.height*2-1:0),px:X,py:J,type:y.pointerType||"mouse"};U<0?x([...R,h]):(R[U].px!==X||R[U].py!==J)&&x(R.map((E,F)=>F===U?h:E))};m(n,"pointermove",y=>{Y(y,l.peek().down),c.peek().length&&V(y,c.peek().some(N=>N.id===y.pointerId))}),m(n,"pointerdown",y=>{Y(y,!0),V(y,!0)}),m(n,"pointerup",y=>{Y(y,!1),V(y,!1)}),m(n,"pointercancel",y=>V(y,!1));const fe=typeof navigator<"u"&&typeof navigator.getGamepads=="function";let K=null;const pe=()=>{const y=[...navigator.getGamepads()].filter(Boolean).map(U=>({index:U.index,id:U.id,axes:[...U.axes],buttons:U.buttons.map(H=>typeof H=="object"?H.pressed:!!H)})),N=u.peek();if(!y.length&&!N.length)return;!(y.length===N.length&&y.every((U,H)=>U.axes.every((X,J)=>Math.abs(X-(N[H]?.axes[J]??0))<.001)&&U.buttons.every((X,J)=>X===N[H]?.buttons[J])))&&!_&&T(y)},ee=()=>{!K&&!d&&(K=wn(pe,{priority:-100}))};if(e.gamepad!==!1&&fe){try{[...navigator.getGamepads()].some(Boolean)&&ee()}catch{}m(typeof window<"u"?window:null,"gamepadconnected",ee),m(typeof window<"u"?window:null,"gamepaddisconnected",()=>{[...navigator.getGamepads()].some(Boolean)||(T([]),K?.(),K=null)}),f.push(()=>{K?.(),K=null})}const Z=new Map,ne=new Map,ae={key(y){const N=Te(y);let R=Z.get(N);if(!R){const U=s(N);R=Ve(()=>U.get()),Z.set(N,R)}return R},isDown(y){return s(Te(y)).peek()},onPress(y,N){const R=Te(y);let U=o.get(R);U||(U=new Set,o.set(R,U)),U.add(N);const H=()=>U.delete(N);return vt()&&Fe(H),H},axis(y){let N=ne.get(y);if(N)return N;const R=a[y];if(!R)throw new Error(`[Clarity input] unknown axis "${y}" — define it via createInput({ axes })`);const U=(R.neg??[]).map(X=>s(Te(X))),H=(R.pos??[]).map(X=>s(Te(X)));return N=Ve(()=>{let X=0;if(U.some(J=>J.get())&&(X-=1),H.some(J=>J.get())&&(X+=1),R.pad!=null)for(const J of u.get()){const h=Rn(J.axes[R.pad]??0);if(h){X+=h;break}}if(R.stick){const J=i.get();J.active&&(X+=J[R.stick])}if(R.tilt){const J=v.get();J.active&&(X+=Rn(J[R.tilt]))}return nt(X)}),ne.set(y,N),N},pointer:l,gamepads:u,stick:i,touches:c,pinch:g,tilt:v,joystick(y,{radius:N}={}){if(!y||!y.addEventListener)return()=>{};let R=null,U=0,H=0,X=N??40;const J=[],h=(p,S,k)=>{p.addEventListener(S,k),J.push(()=>p.removeEventListener(S,k))},E=p=>{if(R!==p.pointerId)return;const S=(p.clientX-U)/X,k=(p.clientY-H)/X,C=Math.hypot(S,k),A=C>1?1/C:1;_||P({x:S*A,y:k*A,active:!0}),p.preventDefault?.()},F=p=>{R===p.pointerId&&(R=null,_||P({x:0,y:0,active:!1}))};h(y,"pointerdown",p=>{const S=y.getBoundingClientRect();U=S.left+S.width/2,H=S.top+S.height/2,N==null&&(X=Math.max(20,Math.min(S.width,S.height)/2)),R=p.pointerId,y.setPointerCapture?.(p.pointerId),E(p)}),h(y,"pointermove",E),h(y,"pointerup",F),h(y,"pointercancel",F),y.style&&(y.style.touchAction="none");const z=()=>{J.forEach(p=>p()),J.length=0,P({x:0,y:0,active:!1})};return f.push(z),z},releaseAll:I,press(y){B(Te(y),!0)},release(y){B(Te(y),!1)},listen(y){return w.add(y),()=>w.delete(y)},feed(y,N,R){y==="key"?B(Te(N),!!R):y==="pointer"?$(N):y==="stick"?P(N):y==="pads"?T(N):y==="touches"?x(N):y==="tilt"&&D(N)},mute(y=!0){_=!!y},get muted(){return _},dispose(){if(!d){d=!0;for(const y of f.splice(0))try{y()}catch{}I(),c.peek().length&&x([]),o.clear()}}};return vt()&&Fe(ae.dispose),ae}function Ln(e=1){let n=Fn(e);const r=()=>{n=n+1831565813|0;let a=Math.imul(n^n>>>15,1|n);return a=a+Math.imul(a^a>>>7,61|a)^a,((a^a>>>14)>>>0)/4294967296};return r.seed=e,r.range=(a,t)=>a+(t-a)*r(),r.int=(a,t)=>t===void 0?Math.floor(r()*a):a+Math.floor(r()*(t-a+1)),r.chance=(a=.5)=>r()<a,r.sign=()=>r()<.5?-1:1,r.pick=a=>a[Math.floor(r()*a.length)],r.shuffle=a=>{for(let t=a.length-1;t>0;t--){const o=Math.floor(r()*(t+1)),s=a[t];a[t]=a[o],a[o]=s}return a},r.fork=(a="")=>Ln(Fn(String(e)+"/"+a)),Object.defineProperty(r,"state",{get:()=>n,set:a=>{n=a|0},enumerable:!0}),r}function Fn(e){const n=String(e);let r=2166136261;for(let a=0;a<n.length;a++)r^=n.charCodeAt(a),r=Math.imul(r,16777619);return r^=r>>>16,r=Math.imul(r,2246822507),r^=r>>>13,r=Math.imul(r,3266489909),r^=r>>>16,r|0}var La="*",Fa="clarity-devtools",za="clarity-devtools-ext";function zn(e,n){try{window.postMessage({source:Fa,type:e,payload:n},La)}catch{}}function Da(){if(typeof window>"u")return()=>{};function e(n){if(n.data?.source!==za)return;const{type:r,payload:a}=n.data;r==="get:snapshot"&&Dn(),r==="inspect"&&Oa(a?.id),r==="set:signal"&&Ua(a?.id,a?.value)}return window.addEventListener("message",e),()=>window.removeEventListener("message",e)}function Dn(){zn("snapshot",{scenes:Bn(),components:[...ke.values()].map(e=>({id:e.id,name:e.name,renderCount:e.renderCount,signals:[...e.signals].map(n=>{const r=Le.get(n);return r?{id:n,label:r.label,value:On(r.sig)}:null}).filter(Boolean)})),signals:[...Le.values()].map(e=>({id:e.id,label:e.label,value:On(e.sig)}))})}function Oa(e){const n=ke.get(e);if(!n?.element)return;const r=n.element,a=r.style.outline;r.style.outline="2px solid #7c3aed",setTimeout(()=>{r.style.outline=a},2e3)}function Ua(e,n){const r=Le.get(e);if(r?.sig?.set)try{const a=JSON.parse(n);r.sig.set(a)}catch{r.sig.set(n)}}function On(e){try{return JSON.stringify(e?.peek?.()??e?.get?.())}catch{return"null"}}var ke=new Map,Le=new Map,dt=[];function Ba(){dt.length=0;for(const e of ke.values())e.renderTimes=[];for(const e of Le.values())e.updateCount=0;ye()}var be=new Map;function Ut(){if(!(typeof document>"u")){for(const e of document.querySelectorAll(".clarity-scene")){const n=e.__glscene;if(!n||be.has(n))continue;const r={el:e,frames:[],stop:null,tools:null,asked:!1,missing:!1,compare:null,result:null,run:null,progress:null,error:"",stamp:0};typeof n.watch=="function"&&(r.stop=n.watch(a=>{r.frames.push(a),r.frames.length>600&&r.frames.splice(0,300)})),be.set(n,r)}for(const[e,n]of be)n.el.isConnected||(n.stop?.(),n.run?.cancel(),be.delete(e))}}function Ia(){Bt();for(const e of be.values())e.stop?.();be.clear()}var ht=null;function $a(e,n){if(!n.asked){if(n.asked=!0,!ht&&typeof e.inspect!="function"){n.missing="old";return}Promise.resolve().then(()=>ht?ht(e):e.inspect()).then(r=>{r?n.tools=r:n.missing="build",ye()},()=>{n.missing="build",ye()})}}function Bt(){for(const e of be.values())if(e.run?.cancel(),e.run=null,e.progress=null,!!e.tools)try{e.tools.clear(),e.tools.release()}catch{}}var It=e=>[...be][e-1]||[];function ja(e,n){const[r,a]=It(e);if(!a||!a.tools)return null;const t=a.tools,o=t.parts().find(d=>d.id===n);if(!o||!o.can)return null;t.hold();const s=Math.min(320,r.canvas.width||320),i=Math.max(1,Math.round(s*(r.canvas.height||180)/(r.canvas.width||320))),l=()=>{t.draw();const d=document.createElement("canvas");d.width=s,d.height=i;const m=d.getContext("2d",{willReadFrequently:!0});return m.drawImage(r.canvas,0,0,s,i),{url:d.toDataURL("image/png"),data:m.getImageData(0,0,s,i).data}};t.set(n,!0),t.draw();const u=l();t.set(n,!1),t.draw();const c=l();t.set(n,o.on),t.draw();let g=0,v=0,f=0;for(let d=0;d<u.data.length;d+=4){const m=Math.max(Math.abs(u.data[d]-c.data[d]),Math.abs(u.data[d+1]-c.data[d+1]),Math.abs(u.data[d+2]-c.data[d+2]));m>v&&(v=m),m>8&&g++,f|=u.data[d+3]|c.data[d+3]}return a.compare={id:n,label:o.label,with:u.url,without:c.url,width:s,height:i,ratio:g/(s*i),most:v,blank:!f,stamp:++a.stamp},ye(),a.compare}function Va(e,n,r={}){const[,a]=It(e);if(!a||!a.tools)return Promise.resolve(null);for(const s of be.values())s.run&&(s.run.cancel(),s.run=null,s.progress=null);a.error="",a.result=null,a.progress={done:0,of:0};let t=0;const o=a.tools.measure(n,{...r,onProgress:s=>{a.progress=s;const i=Date.now();i-t>200&&(t=i,ye())}});return a.run=o,ye(),o.done.then(s=>(a.run===o&&(a.run=null,a.progress=null),s&&(a.result={...s,stamp:++a.stamp}),ye(),s),s=>(a.run===o&&(a.run=null,a.progress=null),a.error=String(s&&s.message||s),ye(),null))}function Ga(e){const[,n]=It(e);return n?{get ready(){return!!n.tools},set:(r,a)=>{const t=n.tools?.set(r,a)??!1;return ye(),t},clear:()=>{const r=n.tools?.clear()??0;return ye(),r},hold:()=>{const r=n.tools?.hold()??null;return ye(),r},release:()=>{const r=n.tools?.release()??!1;return ye(),r},compare:r=>ja(e,r),measure:(r,a)=>Va(e,r,a),cancel:()=>{n.run?.cancel()}}:null}var we=e=>e==null?"—":e>=10?e.toFixed(1):e>=1?e.toFixed(2):e.toFixed(3),Un=e=>(e>0?"+":e<0?"−":"")+we(Math.abs(e));function Wa(e){const n=[],r=(u,c,g,v,f)=>n.push({name:u,what:c,on:g?`${we(g.median)} ms (p95 ${we(g.p95)}, ${g.n} pictures)`:"no reading",off:v?`${we(v.median)} ms (p95 ${we(v.p95)}, ${v.n} pictures)`:"no reading",difference:f?`${Un(f.ms)} ms${f.real?"":`, inside the noise (±${we(f.band)} ms)`}`:"—",real:!!(f&&f.real)});e.clock.gpu&&r("GPU time",`the GPU's own clock (${e.clock.gpu})`,e.on.gpu,e.off.gpu,e.difference.gpu),r("CPU time, issuing the picture","performance.now() around the draw: the commands are handed to the GPU, not yet drawn",e.on.cpu,e.off.cpu,e.difference.cpu),e.clock.interval&&r("Frame interval","between the browser's frames: the whole page, and never less than the display's beat",e.on.interval,e.off.interval,e.difference.interval);const a=e.on.lost+e.off.lost,t=e.part.label,o=e.clock.gpu?e.difference.gpu:e.difference.cpu,s=e.clock.gpu?"GPU time":"CPU time issuing the picture";let i;o?o.real?o.ms>0?i=`${t} costs about ${we(o.ms)} ms of ${s} a picture here (${we(e.on[e.clock.gpu?"gpu":"cpu"].median)} ms with it, ${we(e.off[e.clock.gpu?"gpu":"cpu"].median)} ms without).`:i=`With ${t} on, a picture took ${we(-o.ms)} ms less of ${s} than without it. That is outside the noise, and it is not a cost.`:i=`No difference outside the noise: ${Un(o.ms)} ms of ${s}, where chance alone moves the two medians by up to ${we(o.band)} ms. From this nothing can be said about what ${t} costs.`:i="There were not enough readings to say anything.",e.clock.gpu||(i+=` This is the page's time, not the GPU's: ${e.clock.why}.`);const l=`${e.backend==="webgpu"?"WebGPU":"WebGL2"}${e.device?" on "+e.device:""} · ${e.width}×${e.height}${e.quality?" · quality "+e.quality:""} · ${e.moving?`a moving sequence: ${e.frames} steps, each drawn with it and without it`:`one held moment, ${e.frames} pictures each`} after ${e.warmup} to warm up · GPU time: ${e.clock.gpu?`the GPU's own clock (${e.clock.gpu})`:"not measured here"} · CPU time: ${e.clock.cpu}${e.clock.interval?" · frame interval: "+e.clock.interval:""}`;return{rows:n,verdict:i,where:l,lost:a?`${a} reading${a===1?"":"s"} of the GPU's clock ${a===1?"was":"were"} left out: the GPU said its clock had been disturbed`:""}}function Bn(e=typeof performance<"u"?performance.now():Date.now()){return Ut(),[...be].map(([n,r],a)=>{let t=null,o=null;if(r.tools)try{t=r.tools.parts(),o=r.tools.held}catch{t=null}const s=r.frames.filter(u=>e-u.time<=1e3),i=r.frames[r.frames.length-1]||null,l=new Map;for(const u of s)for(const c of u.why){const g=c.replace(/ ×\d+$/,"");l.set(g,(l.get(g)||0)+1)}return{index:a+1,name:n.name||"",label:n.canvas?.getAttribute?.("aria-label")||"",tools:r.tools?"ready":r.missing==="old"?"none":r.missing?"left-out":r.asked?"coming":"unasked",parts:t,held:o,shared:be.size,measuring:!!r.run,progress:r.progress,compare:r.compare,result:r.result,error:r.error,backend:n.backend??null,width:n.canvas?.width??0,height:n.canvas?.height??0,renders:n.renders??0,watching:!!r.stop,perSecond:s.length,restFor:i?Math.max(0,e-i.time):null,last:i?{frame:i.frame,why:[...i.why],calls:i.calls,triangles:i.triangles,culled:i.culled}:null,reasons:[...l].sort((u,c)=>c[1]-u[1]).slice(0,8).map(([u,c])=>({why:u,frames:c}))}})}var xe=null;function ye(){xe?.refresh()}function Ha({open:e=!1,position:n="br",container:r,inspect:a}={}){if(typeof document>"u")return{dispose:()=>{}};if(xe)return console.warn("[Clarity DevTools] Already initialised. Call dispose() first to re-init."),{dispose:()=>xe?.dispose()};const t=r??document.body;ht=typeof a=="function"?a:null,xe=new Xa({open:e,position:n}),t.appendChild(xe.el),xe.refresh();function o(u){(u.ctrlKey||u.metaKey)&&u.shiftKey&&u.key==="D"&&(u.preventDefault(),xe?.toggle())}window.addEventListener("keydown",o);const s=Da();Ut();const i=setInterval(()=>{Ut(),xe?.showing("3d")&&xe.refresh()},500);zn("init",{version:"0.2.0"}),Dn();function l(){window.removeEventListener("keydown",o),s(),clearInterval(i),Ia(),xe?.dispose(),xe=null}return{dispose:l}}var Xa=class{constructor({open:e,position:n}){this._open=de(e),this._tab=de("components"),this._disposed=!1,this.el=document.createElement("div"),this.el.setAttribute("data-clarity-devtools",""),Object.assign(this.el.style,qa(n));const r=this.el.attachShadow({mode:"open"}),a=document.createElement("style");a.textContent=Ka,r.appendChild(a),this._wrapper=document.createElement("div"),this._wrapper.className="panel",r.appendChild(this._wrapper),this._buildShell(),this._stopEffect=Se(()=>{this._wrapper.dataset.open=String(this._open.get())}),this._aiUnsub=Yn(()=>{!this._disposed&&this._tab.get()==="ai"&&this._renderBody()})}toggle(){this._open.update(e=>!e),this._open.peek()||Bt()}refresh(){this._disposed||this._renderBody()}showing(e){return!this._disposed&&this._open.peek()&&this._tab.peek()===e}dispose(){this._disposed=!0,this._stopEffect?.(),this._aiUnsub?.(),this.el.remove()}_buildShell(){const e=document.createElement("button");e.className="toggle-btn",e.title="Clarity DevTools (Ctrl+Shift+D)",e.textContent="⚡",e.addEventListener("click",()=>this.toggle()),this._wrapper.appendChild(e),this._body=document.createElement("div"),this._body.className="body",this._wrapper.appendChild(this._body);const n=document.createElement("div");n.className="header",n.innerHTML=`
      <span class="title">Clarity DevTools</span>
      <span class="tabs">
        <button data-tab="components">Components</button>
        <button data-tab="signals">Signals</button>
        <button data-tab="perf">Perf</button>
        <button data-tab="ai">AI</button>
        <button data-tab="3d">3D</button>
      </span>
      <button class="close-btn" title="Close">✕</button>
    `,n.querySelector(".close-btn").addEventListener("click",()=>this.toggle()),n.querySelectorAll("[data-tab]").forEach(r=>{r.addEventListener("click",()=>{this._tab.peek()==="3d"&&r.dataset.tab!=="3d"&&Bt(),this._tab.set(r.dataset.tab),this._renderBody()})}),this._body.appendChild(n),this._content=document.createElement("div"),this._content.className="content",this._body.appendChild(this._content)}_renderBody(){if(!this._content)return;const e=this._tab.get();e!=="3d"&&(this._content.innerHTML="",this._3d=null),this._body.querySelectorAll("[data-tab]").forEach(n=>{n.classList.toggle("active",n.dataset.tab===e)}),e==="components"?this._renderComponents():e==="signals"?this._renderSignals():e==="perf"?this._renderPerf():e==="ai"?this._renderAI():e==="3d"&&this._render3D()}_render3D(){for(const[s,i]of be)$a(s,i);const e=Bn(),n=JSON.stringify([this._moving,e.map(s=>[s.index,s.name,s.backend,s.watching,s.tools,s.held&&s.held.ours,s.measuring,s.shared,s.error,s.parts&&s.parts.map(i=>[i.id,i.label,i.on,i.can]),s.compare&&s.compare.stamp,s.result&&s.result.stamp])]);if(this._3d&&this._3d.sig===n&&this._3d.root.isConnected){for(const s of this._3d.live)s(e);return}const r=document.createElement("div"),a=[],t=(s,i,l,u=r)=>{const c=document.createElement(s);return i&&(c.className=i),l!=null&&(c.textContent=l),u.appendChild(c),c},o=(s,i,l,u=!1)=>{const c=t("button","part-btn",s,l);return c.type="button",c.disabled=u,c.addEventListener("click",i),c};if(this._3d={sig:n,root:r,live:a},e.length===0){t("div","empty","No <Scene> on this page. Scenes of @clarity-js/gl show here: why each picture was drawn, and whether the scene is at rest."),this._content.replaceChildren(r);return}for(const s of e){const i=s.index,l=x=>x.find(I=>I.index===i),u=()=>Ga(i),c=x=>{a.push(I=>{const q=l(I);q&&x(q)}),x(s)},g=(x,I)=>{const q=t("div","perf-stat");t("span","stat-label",x,q);const Y=t("span","stat-value","",q);c(V=>{Y.textContent=I(V)})},v=t("p","section-label");if(c(x=>{v.textContent=`Scene ${x.index}${x.name?` · "${x.name}"`:""}${x.label?" · "+x.label:""} · ${x.backend??"not started"} · ${x.width}×${x.height}`}),!s.watching){t("div","empty","This scene does not say why it draws: it needs @clarity-js/gl 1.0 or later.");continue}g("Now",x=>x.perSecond>0?`${x.perSecond} picture${x.perSecond===1?"":"s"} in the last second`:x.restFor==null?"nothing drawn since the panel opened":`at rest for ${(x.restFor/1e3).toFixed(1)} s`),g("Pictures drawn",x=>String(x.renders)),g("Last picture",x=>x.last?`#${x.last.frame}: ${x.last.calls} draw call${x.last.calls===1?"":"s"}, ${Math.round(x.last.triangles).toLocaleString("en")} triangles${x.last.culled?", "+x.last.culled+" off the screen and not drawn":""}`:"none yet");const f=t("p","section-label","Why it was drawn"),d=t("ul","list"),m=t("p","section-label"),b=t("ul","list");if(c(x=>{if(f.hidden=d.hidden=!x.last,d.replaceChildren(),x.last)for(const I of x.last.why.length?x.last.why:["nobody asked: a picture drawn by the frame loop"])t("li","scene-why",I,d);m.hidden=b.hidden=!x.reasons.length,m.textContent=`Who asked in the last second (${x.perSecond} picture${x.perSecond===1?"":"s"})`,b.replaceChildren();for(const I of x.reasons)t("li","scene-why",`${I.frames}× ${I.why}`,b)}),t("p","section-label","Effects and lights"),s.tools==="none"){t("div","part-note","This scene has no switches to offer: effects and lights are listed from @clarity-js/gl 1.2 on.");continue}if(s.tools==="left-out"){t("div","part-note","This page is a build, and a build leaves the switches out. On the dev server they are here. To have them in a build too: initDevtools({ inspect: inspectScene }), with inspectScene from @clarity-js/gl.");continue}if(s.tools!=="ready"||!s.parts){t("div","part-note","Asking the scene what it draws with…");continue}const w=s.measuring,_=t("div","part-hold"),M=s.shared>1?`all ${s.shared} scenes of this page and every frame() callback share one clock`:"the clock is the page's: every frame() callback waits";s.held?(t("span","part-text",s.held.ours?`This moment is held. Time stands still for the whole page: ${M}.`:`This moment is held. The page had its clock paused already (${M}): it stays paused when this is let go.`,_),o(s.held.ours?"Let time run":"Let go",()=>u().release(),_,w)):(t("span","part-text",`Hold a moment to look at it with a part and without it. Time stops for the whole page: ${M}.`,_),o("Hold this moment",()=>u().hold(),_,w));const B=t("ul","list");for(const x of s.parts){const I=t("li","item part"+(x.on?"":" part-off"),null,B),q=t("label","part-name",null,I),Y=t("input",null,null,q);Y.type="checkbox",Y.checked=x.on,Y.disabled=!x.can||w,Y.addEventListener("change",()=>u().set(x.id,Y.checked)),t("span",null,x.label,q);const V=t("span","item-meta","",I);c(fe=>{const K=fe.parts&&fe.parts.find(pe=>pe.id===x.id);K&&(V.textContent=[K.detail,K.on?"":"off here",K.idle].filter(Boolean).join(" · "))}),x.can?(o("Compare",()=>u().compare(x.id),I,w).title="This moment with it and without it, side by side",o("Cost",()=>u().measure(x.id,{moving:!!this._moving}),I,w).title="Draw the same pictures with it and without it, and time them"):t("div","part-why",x.why,I)}const $=t("div","part-hold"),P=t("label","part-text",null,$),T=t("input",null,null,P);if(T.type="checkbox",T.checked=!!this._moving,T.disabled=w,T.addEventListener("change",()=>{this._moving=T.checked,this._renderBody()}),t("span",null," Cost over a moving sequence: the game is stepped, and every step is drawn with the part and without it",P),s.parts.some(x=>!x.on)&&o("Let all go",()=>u().clear(),$,w),w){const x=t("div","part-hold"),I=t("span","part-text","",x);c(q=>{I.textContent=q.progress&&q.progress.of?`Measuring: ${q.progress.done} of ${q.progress.of} pictures…`:"Measuring…"}),o("Cancel",()=>u().cancel(),x)}s.error&&t("div","part-why",s.error);const D=s.compare;if(D){t("p","section-label",`The same moment, with ${D.label} and without`);const x=t("div","pair");for(const[I,q]of[[D.with,`with ${D.label}`],[D.without,`without ${D.label}`]]){const Y=t("figure",null,null,x),V=t("img",null,null,Y);V.src=I,V.alt=q,V.width=D.width,V.height=D.height,t("figcaption",null,q,Y)}t("div","part-note",D.blank?"This browser handed back an empty picture of the canvas, so the two cannot be shown or compared here. The switch itself works: look at the scene.":D.most===0?`The two pictures are the same: ${D.label} adds nothing to this moment.`:`${(D.ratio*100).toFixed(1)} % of the picture changes by more than 8 of 255; the largest change in a channel is ${D.most}.`)}const j=s.result;if(j){const x=Wa(j);t("p","section-label",`What ${j.part.label} costs`);const I=t("table","cost"),q=t("tr",null,null,I);for(const Y of["","with it","without it","with − without"])t("th",null,Y,q);for(const Y of x.rows){const V=t("tr",null,null,I);t("td",null,Y.name,V).title=Y.what,t("td",null,Y.on,V),t("td",null,Y.off,V),t("td",Y.real?"cost-real":"cost-noise",Y.difference,V)}t("div","part-note",x.verdict),t("div","part-note",x.where+"."),x.lost&&t("div","part-note",x.lost+".")}}this._content.replaceChildren(r)}_renderAI(){const e=(()=>{try{return Vn()}catch{return[]}})(),n=document.createElement("div");if(e.length===0){const o=document.createElement("p");o.className="empty",o.innerHTML="No AI contracts on screen.<br>Declare <code>ai:readable</code> / <code>ai:actionable</code> / <code>ai:forbidden</code> in a component.",n.appendChild(o)}else{const o=document.createElement("ul");o.className="list";for(const s of e){const i=Object.keys(s.readable??{}),l=Object.keys(s.actionable??{}),u=s.forbidden??[],c=document.createElement("li");c.className="item ai-item",c.innerHTML=`
          <div class="ai-row">
            <span class="item-icon">🤖</span>
            <span class="item-label">${ve(s.component??"Component")}</span>
          </div>
          <div class="ai-perms">
            <span class="perm perm-read"  title="ai:readable">👁 ${i.map(ve).join(", ")||"—"}</span>
            <span class="perm perm-act"   title="ai:actionable">⚡ ${l.map(ve).join(", ")||"—"}</span>
            <span class="perm perm-forbid" title="ai:forbidden">🚫 ${u.map(ve).join(", ")||"—"}</span>
          </div>`,o.appendChild(c)}n.appendChild(o)}const r=(()=>{try{return qn()}catch{return[]}})(),a=document.createElement("div");a.className="ai-feed";const t=r.slice(-12).reverse();if(a.innerHTML=`<div class="ai-feed-head">Audit feed <span class="item-meta">${r.length} total</span></div>`,t.length===0)a.innerHTML+='<p class="empty">No AI activity yet.</p>';else{const o=[];for(const i of t)if(o.push(i),i.type==="batch"&&Array.isArray(i.children))for(const l of i.children)o.push({...l,_child:!0});const s=o.map(i=>{const l=String(i.type??""),u=l.startsWith("forbidden")?"evt-forbid":l==="act"?"evt-act":l==="batch"?"evt-batch":"evt-read",c=i.field??i.action??"";return`<div class="ai-evt ${u}${i._child?" ai-evt-child":""}">
          <span class="evt-type">${ve(l)}</span>
          <span class="evt-target">${ve(i.component??"")}${c?"."+ve(c):""}</span>
        </div>`}).join("");a.innerHTML+=s}n.appendChild(a),this._content.appendChild(n)}_renderComponents(){if(ke.size===0){this._content.innerHTML='<p class="empty">No components registered.<br>Import <code>clarity-js/devtools</code> and call <code>initDevtools()</code>.</p>';return}const e=document.createElement("ul");e.className="list";for(const[,n]of ke){const r=document.createElement("li");r.className="item",r.innerHTML=`
        <span class="item-icon">🧩</span>
        <span class="item-label">${ve(n.name)}</span>
        <span class="item-meta">${n.signals.size} signals · ${n.renderCount} renders</span>
      `,e.appendChild(r)}this._content.appendChild(e)}_renderSignals(){if(Le.size===0){this._content.innerHTML='<p class="empty">No signals tracked yet.</p>';return}const e=document.createElement("ul");e.className="list";for(const[,n]of Le){let r;try{const t=n.sig.peek();r=Ya(t)}catch{r="<error>"}const a=document.createElement("li");a.className="item",a.innerHTML=`
        <span class="item-icon">⚡</span>
        <span class="item-label">${ve(n.label)}</span>
        <span class="item-value">${ve(r)}</span>
      `,e.appendChild(a)}this._content.appendChild(e)}_renderPerf(){const e=[...ke.values()].reduce((i,l)=>i+l.renderCount,0),n=[...Le.values()].reduce((i,l)=>i+l.updateCount,0),r=[...ke.values()].some(i=>i.renderTimes.length>0),a=document.createElement("div");a.innerHTML=`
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
        <span class="stat-value">${ke.size}</span>
      </div>
    `;const t=document.createElement("button");t.className="perf-clear-btn",t.textContent="🗑 Clear perf data",t.addEventListener("click",()=>{Ba(),this._renderBody()}),a.appendChild(t);const o=[...ke.values()].sort((i,l)=>l.renderCount-i.renderCount).slice(0,10);if(o.length>0){const i=document.createElement("p");i.className="section-label",i.textContent=r?"Render counts + avg time (ms)":"Most-rendered components",a.appendChild(i);const l=document.createElement("ul");l.className="list";const u=o[0].renderCount||1;for(const c of o){const g=Math.round(c.renderCount/u*100),v=c.renderTimes.length>0?(c.renderTimes.reduce((b,w)=>b+w,0)/c.renderTimes.length).toFixed(2):null,f=c.renderTimes.length>0?Math.max(...c.renderTimes).toFixed(2):null;let d="#a6e3a1";v!==null&&(v>=16?d="#f38ba8":v>=4&&(d="#f9e2af"));const m=document.createElement("li");m.className="item",m.innerHTML=`
          <span class="item-icon">🔁</span>
          <span class="item-label">${ve(c.name)}</span>
          <span class="bar-wrap"><span class="bar" style="width:${g}%"></span></span>
          <span class="item-meta">${c.renderCount}×</span>
          ${v!==null?`<span class="item-ms" style="color:${d}" title="max: ${f}ms">⏱${v}ms</span>`:""}
        `,l.appendChild(m)}a.appendChild(l)}const s=[...Le.values()].filter(i=>i.updateCount>0).sort((i,l)=>l.updateCount-i.updateCount).slice(0,8);if(s.length>0){const i=document.createElement("p");i.className="section-label",i.textContent="Most-updated signals",a.appendChild(i);const l=document.createElement("ul");l.className="list";const u=s[0].updateCount||1;for(const c of s){const g=Math.round(c.updateCount/u*100),v=document.createElement("li");v.className="item",v.innerHTML=`
          <span class="item-icon">⚡</span>
          <span class="item-label">${ve(c.label)}</span>
          <span class="bar-wrap"><span class="bar bar--signal" style="width:${g}%"></span></span>
          <span class="item-meta">${c.updateCount}×</span>
        `,l.appendChild(v)}a.appendChild(l)}if(dt.length>1){const i=document.createElement("p");i.className="section-label",i.textContent=`Render timeline (last ${dt.length})`,a.appendChild(i);const l=dt.slice(-60),u=Math.max(...l.map(m=>m.duration),1),c=328,g=40,v=2,f=l.map((m,b)=>{const w=v+b/(l.length-1)*(c-v*2),_=g-v-m.duration/u*(g-v*2);return`${w.toFixed(1)},${_.toFixed(1)}`}).join(" "),d=document.createElement("div");d.className="sparkline-wrap",d.innerHTML=`
        <svg viewBox="0 0 ${c} ${g}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:${g}px">
          <polyline points="${ve(f)}" fill="none" stroke="#7c3aed" stroke-width="1.5" stroke-linejoin="round"/>
          <line x1="${v}" y1="${g-v}" x2="${c-v}" y2="${g-v}" stroke="#313244" stroke-width="1"/>
        </svg>
        <div class="spark-labels">
          <span>0ms</span>
          <span>${u.toFixed(1)}ms peak</span>
        </div>
      `,a.appendChild(d)}else if(ke.size>0&&!r){const i=document.createElement("p");i.className="perf-hint",i.innerHTML="Timing data appears once <code>_devRenderStart/End</code><br>is wired in the runtime.",a.appendChild(i)}this._content.appendChild(a)}};function qa(e){const n={position:"fixed",zIndex:"2147483647",fontFamily:"monospace"};switch(e){case"tl":return{...n,top:"16px",left:"16px"};case"tr":return{...n,top:"16px",right:"16px"};case"bl":return{...n,bottom:"16px",left:"16px"};case"br":default:return{...n,bottom:"16px",right:"16px"}}}function ve(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function Ya(e){if(e===void 0)return"undefined";if(e===null)return"null";try{const n=JSON.stringify(e);return n.length>80?n.slice(0,77)+"…":n}catch{return String(e)}}var Ka=`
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
`,Za=`
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec2 uSize;
out vec2 vUv;
void main() {
  vUv = position.xy / uSize + 0.5;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`,Ja=`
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
`;function In(e=40){const n=document.querySelector("[data-clarity-devtools]")?.shadowRoot?.querySelector('button[data-tab="3d"]');if(n){n.click();return}e>0&&requestAnimationFrame(()=>In(e-1))}var Qa=()=>typeof matchMedia=="function"&&matchMedia("(min-width: 980px)").matches;function eo({children:e}={}){return Oe(()=>{const n=de(0),r=de(0),a=de(!0),t=de(Qa());let o=0;const i=Ra().axis("x"),l=pn(),u={value:0},c=Ne({vertex:Za,fragment:Ja,uniforms:{uTime:u,uInk:{value:[.72,.2,.16]},uSize:{value:[9,5]}},cull:"none"}),g=_a(Ur(l,{color:"#31465c",roughness:.06,metalness:0,opacity:.34}),{ior:1.45,thickness:.9,tint:"#eaf6ff"}),v=Er({bloom:.7,threshold:.9,samples:0,passes:[jr({radius:.5,strength:1}),Sa(),Gr({focus:6.5,aperture:.02})]}),f=Ln(1),d=Array.from({length:7},(A,L)=>({id:L,r:f.range(.9,2.1),y:f.range(.5,2.3),phase:f.range(0,6.283),rate:f.range(.5,1.3)})),m=Math.min(globalThis.devicePixelRatio||1,1.5);function b(A){n.set(Math.max(-2.2,Math.min(2.2,Number(A)||0))),o=0}function w(){a.set(!a.get())}const _=wn((A,L)=>{o=o*Math.pow(.2,A)+i.get()*6*A,o!==0&&n.set(Math.max(-2.2,Math.min(2.2,n.get()+o*A))),u.value=L,r.set(L)}),M=aa({name:"sky",color:"#8fa3c8",groundColor:"#16130f",intensity:.5}),B=Cn({name:"oven",position:[-2.6,2.2,1.2],target:[0,1,0],width:1.4,height:1,color:"#ffb060",intensity:9}),$=Cn({name:"window",position:[2.8,2.6,.6],target:[0,1,0],width:1.2,height:1.6,color:"#9fc4ff",intensity:7}),P=ia({name:"lamp",position:[0,3.2,2.4],color:"#fff2d8",intensity:5,distance:12}),T=tt({name:"wall",geometry:"plane",args:[9,5],position:[0,1.6,-2.2],material:c}),D=tt({name:"floor",geometry:"ground",args:[12,8],color:"#9a9da3",roughness:.8}),j=tt({name:"glass",geometry:"sphere",args:[.85,5],position:Ve(()=>[n.get(),1.15,.4]),material:g}),x=tt({name:"plinth",geometry:"box",args:[.9,.3,.9],position:Ve(()=>[n.get(),.15,.4]),color:"#70747c",roughness:.5}),I=rr(()=>d,A=>A?.id,(A,L)=>{const Q=tt({geometry:"sphere",args:[.07,2],color:"#201c10",emissive:"#ffd890",emissiveIntensity:3.5,position:Ve(()=>[Math.cos(A.get().phase+r.get()*A.get().rate)*A.get().r,A.get().y+Math.sin(r.get()*A.get().rate*1.7+A.get().phase)*.15,.6+Math.sin(A.get().phase+r.get()*A.get().rate)*A.get().r*.6])});return Zt(Q)}),q=ra({name:"motes",children:{default:[I]}}),Y=nr(()=>a.get(),()=>{const A=ya({name:"sparks",count:600,rate:240,lifetime:[.8,1.6],position:Ve(()=>[n.get(),2.1,.4]),velocity:[0,1.2,0],velocitySpread:.6,gravity:[0,-1.5,0],size:[.06,0],color:["#ffe0a0","#ff5a10"]});return Zt(A)}),V=ua({name:"lab",lights:l,background:"#0b0d12",dpr:m,effects:v,label:"A glass ball in front of a striped wall, lit by two area lights and a lamp",camera:{position:[0,1.6,6.2],lookAt:[0,1.2,0],fov:38,near:.3,far:40},children:{default:[M,B,$,P,T,D,j,x,q,Y]}}),fe=document.createTextNode("Effects Lab"),K=document.createElement("h1");K.appendChild(fe);const pe=document.createTextNode("A glass ball, two area lights, a lamp and a lens with glow, refraction, ambient occlusion and depth of field."),ee=document.createElement("p");ee.appendChild(pe);const Z=or(()=>t.get()?"In the devtools' 3D tab, switch any effect or light off, hold the picture, compare frames and measure what each part costs on your GPU.":"Open the devtools (the round button, or Ctrl/⌘ + Shift + D) and pick the 3D tab to switch effects off, compare frames and measure their cost."),ne=document.createElement("p");ne.className="lab-how",ne.appendChild(Z);const ae=document.createTextNode("Ball"),y=document.createElement("span");y.appendChild(ae);const N=document.createElement("input");N.setAttribute("type","range"),N.setAttribute("min","-2.2"),N.setAttribute("max","2.2"),N.setAttribute("step","0.05"),Se(()=>{en(N,"value",n.get())}),N.setAttribute("aria-label","Move the glass ball"),N.addEventListener("input",A=>{b(A.target.value)});const R=document.createElement("label");R.className="lab-row",R.appendChild(y),R.appendChild(N);const U=document.createElement("input");U.setAttribute("type","checkbox"),Se(()=>{en(U,"checked",a.get())}),U.addEventListener("change",A=>{w()});const H=document.createTextNode("Sparks"),X=document.createElement("span");X.appendChild(H);const J=document.createElement("label");J.className="lab-row lab-check",J.appendChild(U),J.appendChild(X);const h=document.createTextNode("← → also move the ball · add "),E=document.createTextNode("?gpu"),F=document.createElement("code");F.appendChild(E);const z=document.createTextNode(" to the address to draw with WebGPU"),p=document.createElement("p");p.className="lab-keys",p.appendChild(h),p.appendChild(F),p.appendChild(z);const S=document.createElement("section");S.className="lab-card",S.appendChild(K),S.appendChild(ee),S.appendChild(ne),S.appendChild(R),S.appendChild(J),S.appendChild(p);const k=document.createElement("div");k.className="lab-stage",k.appendChild(V),k.appendChild(S);const C=document.createElement("div");return Se(()=>ir(C,"lab"+(t.get()?" lab-wide":""))),C.appendChild(k),Wt(()=>{Ha({open:t.get(),inspect:ca}),t.get()&&In()}),C.__clarity_ai__={component:"EffectsLab",readable:{x:()=>{const A=it(n.get());return De({type:"read",component:"EffectsLab",field:"x",value:A}),A},sparks:()=>{const A=it(a.get());return De({type:"read",component:"EffectsLab",field:"sparks",value:A}),A}},snapshot:()=>{const A={x:it(n.get()),sparks:it(a.get())};return De({type:"snapshot",component:"EffectsLab",value:A}),A},read(A){if(Object.prototype.hasOwnProperty.call(this.readable,A))return this.readable[A]();Zn("EffectsLab",A,"read")},actionable:{place:(...A)=>(De({type:"act",component:"EffectsLab",action:"place",args:A}),Yt(()=>b(...A))),toggleSparks:(...A)=>(De({type:"act",component:"EffectsLab",action:"toggleSparks",args:A}),Yt(()=>w(...A)))},act(A,...L){if(Object.prototype.hasOwnProperty.call(this.actionable,A))return this.actionable[A](...L);throw De({type:"unknown_action",component:"EffectsLab",action:A}),new Error("[Clarity AI] Unknown action '"+A+"' on EffectsLab. Declared: place, toggleSparks")},params:{},batch(A){return A(this)},forbidden:[]},C},"EffectsLab")}/[?&]gpu\b/.test(location.search)&&sa(la),Gn(eo,document.getElementById("app"));
