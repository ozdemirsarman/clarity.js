var _e=null,se=null,Mt=0,Bt=!1,Bo=1,Xe=new Set,Ce=class{constructor(o=se){this.id=Bo++,this.parent=o,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=o?o.ctx:null,this.onError=null,o&&(o.children??(o.children=new Set)).add(this)}disposeChildren(){if(this.children){let o=[...this.children];this.children=null;for(let n=o.length-1;n>=0;n--)o[n].dispose()}if(this.disposers){let o=this.disposers;this.disposers=null;for(let n=o.length-1;n>=0;n--)try{o[n]()}catch(r){console.error("[Clarity cleanup]",r)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function Re(e,o,n){let r=se,t=_e;se=e,_e=o;try{return n()}finally{se=r,_e=t}}function Io(e,o){for(let n=o;n;n=n.parent)if(typeof n.onError=="function"){n.onError(e);return}throw e}function En(e){_e&&!_e.disposed&&(e._subscribers.add(_e),_e._deps.add(e))}function Tn(e){for(let o of[...e._subscribers])o._mark()}function Sn(){if(Mt>0||Bt)return;Bt=!0;let e=null,o=0;try{for(;Xe.size>0;){if(++o>1e5)throw Xe.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let n=[...Xe].sort((r,t)=>r.id-t.id);Xe.clear();for(let r of n)if(!r.disposed)try{r._run()}catch(t){e??(e=t)}}}finally{Bt=!1}if(e)throw e}function Tt(e){for(let o of e._deps)o._subscribers.delete(e);e._deps.clear()}function le(e){let o=e,n=new Set,r=()=>{n.size&&(Tn(t),Sn())},t={get(){return En(t),o},set(a){return Object.is(o,a)||(o=a,r()),a},notify(){Et++,r()},_notifyQuiet:r,update(a){return t.set(a(o))},peek(){return o},subscribe(a){let i=!0;return ie(()=>{let s=t.get();if(i){i=!1;return}at(()=>a(s))})},_type:"signal",_subscribers:n};return t}function ie(e){let o=new Ce(se);o._type="effect",o._fn=e,o._deps=new Set,o._cleanup=null,o._mark=()=>{o.disposed||Xe.add(o)},o._run=()=>{if(!o.disposed){if(o.disposeChildren(),o._cleanup){let t=o._cleanup;o._cleanup=null;try{t()}catch(a){console.error("[Clarity effect cleanup]",a)}}Tt(o);try{let t=Re(o,o,e);typeof t=="function"&&(o._cleanup=t)}catch(t){Io(t,o.parent)}}};let n=o.dispose.bind(o);o.dispose=()=>{if(!o.disposed&&(n(),Xe.delete(o),Tt(o),o._cleanup)){let t=o._cleanup;o._cleanup=null;try{t()}catch(a){console.error("[Clarity effect cleanup]",a)}}},o._run();let r=()=>o.dispose();return r._effect=o,r}function Ye(e){let o,r={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){r._dirty||(r._dirty=!0,Tn(r))},get(){return En(r),r._dirty&&(Tt(r),o=Re(se,r,e),r._dirty=!1),o},peek(){return r._dirty&&(Tt(r),o=Re(se,r,e),r._dirty=!1),o}};return r}function jt(e){Mt++;try{return e()}finally{Mt--,Mt===0&&Sn()}}function at(e){let o=_e;_e=null;try{return e()}finally{_e=o}}function St(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var Et=0;function An(){return se}function st(e){return se&&(se.disposers??(se.disposers=[])).push(e),e}function Vt(e){se&&(se.mounts??(se.mounts=[])).push(e)}function ct(e){if(!e||e.disposed)return;if(e.children)for(let n of[...e.children])ct(n);if(e.mounted)return;e.mounted=!0;let o=e.mounts;if(e.mounts=null,!!o)for(let n of o)try{let r=Re(e,null,n);typeof r=="function"&&(e.disposers??(e.disposers=[])).push(r)}catch(r){console.error("[Clarity onMount]",r)}}var Ue=new Set;function lt(){return[...Ue].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function Nn(e,o,n={}){if(!o)throw new Error("[Clarity] mount: container element not found");o.innerHTML="";let r=new Ce(null),t;try{t=Re(r,null,()=>e(n))}catch(s){throw r.dispose(),s}if(!Rn(t))return r.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let a=t.nodeType===11?[...t.childNodes]:[t];o.appendChild(t);for(let s of a)s.__clarity_ai__&&Ue.add(s);ct(r);for(let s of a)qo(s);let i=!1;return function(){if(!i){i=!0,r.dispose();for(let c of a)Ue.delete(c),jo(c),c.parentNode&&c.parentNode.removeChild(c)}}}function qo(e){if(!e)return;let o=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let n of o)if(n.__clarity_ai__&&Ue.add(n),typeof n.__clarity_mount__=="function"&&!n.__clarity_mounted__){n.__clarity_mounted__=!0;try{n.__clarity_mount__()}catch(r){console.error("[Clarity onMount]",r)}}}function jo(e){if(!e)return;let o=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let n of o)if(typeof n.__clarity_cleanup__=="function"&&!n.__clarity_cleaned__){n.__clarity_cleaned__=!0,Ue.delete(n);try{n.__clarity_cleanup__()}catch(r){console.error("[Clarity onCleanup]",r)}}}var Vo=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Go=/^(javascript|vbscript|data):/i,Ho=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function Ko(e,o){if(o==null||typeof o=="boolean"||!Vo.has(String(e).toLowerCase()))return o;let n=String(o).replace(/[\u0000-\u0020]+/g,"");return Go.test(n)&&!Ho.test(n)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):o}var bn=null;function Fn(e){bn?bn._mounts.push(e):se?Vt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Gt=[],$o=new Set,It=!1;function Se(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(_n):Object.fromEntries(Object.entries(e).map(([o,n])=>[o,_n(n)])))}catch{return Object.freeze(e)}}function _n(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function ge(e){let o=Object.freeze({...e,timestamp:Date.now()});return Gt.push(o),$o.forEach(n=>{try{n(o)}catch{}}),o}function ut(e){return jt(()=>{let o=It;It=!0;try{return e()}finally{It=o}})}function Ht(){return[...Gt]}function kn(){Gt.length=0}var qt=class extends Error{constructor(o,n={}){super(o),this.name="ClarityAIForbiddenError",this.component=n.component,this.field=n.field,this.kind=n.kind}};function Cn(e,o,n="access"){throw ge({type:"forbidden_"+n,component:e,field:o}),new qt(`[Clarity AI] Forbidden: an agent attempted to ${n} '${o}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:o,kind:n})}var Xo="http://www.w3.org/2000/svg",Mn="http://www.w3.org/1999/xlink";function Rn(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function Be(e){if(e==null||e===!1||e===!0)return null;if(Rn(e))return e;if(Array.isArray(e)){let o=document.createDocumentFragment();for(let n of e.flat(1/0)){let r=Be(n);r&&o.appendChild(r)}return o}return document.createTextNode(String(e))}function Qe(...e){if(e.length===1)return e[0]??null;let o=document.createDocumentFragment();for(let n of e)n&&o.appendChild(n);return o}function Ln(e){let o=document.createComment(e),n=document.createComment("/"+e),r=document.createDocumentFragment();return r.appendChild(o),r.appendChild(n),{start:o,end:n,frag:r}}function Yo(e,o){let n=o.parentNode;if(!n)return;let r=e.nextSibling;for(;r&&r!==o;){let t=r.nextSibling;n.removeChild(r),r=t}}function Qo(e,o){e&&o.parentNode&&o.parentNode.insertBefore(e,o)}function zn(e){return!!(e&&e.isConnected)}function ft(e,o){let n=new Ce(se);n.name=o;let r=Re(n,null,e);return r&&typeof r=="object"&&r.nodeType===1&&(r.__clarity_owner__=n,r.__clarity_cleanup__=()=>n.dispose(),r.__clarity_mount__=()=>ct(n),r.__clarity_ai__&&((n.mounts??(n.mounts=[])).unshift(()=>{Ue.add(r)}),(n.disposers??(n.disposers=[])).push(()=>{Ue.delete(r)}))),r}function Zo(e,o,n="clarity:block"){let{start:r,end:t,frag:a}=Ln(n),i=se,s=null,c,f=!0;return ie(()=>{let u=e();!f&&Object.is(u,c)||(f=!1,c=u,at(()=>{s&&(s.dispose(),s=null),Yo(r,t),s=new Ce(i);let h=Be(Re(s,null,()=>o(u)));Qo(h,t),zn(t)&&ct(s)}))}),a}function Kt(e,o,n){return Zo(()=>!!e(),r=>r?o():n?n():null,"clarity:when")}function At(e,o,n,r){let{start:t,end:a,frag:i}=Ln("clarity:list"),s=new Ce(se),c=[],f=new Map,u=Et,h=v=>v.start??v.node,m=(v,g)=>{let y=a.parentNode;if(!y)return;if(!v.start){y.insertBefore(v.node,g);return}let w=v.start;for(;w;){let b=w.nextSibling;if(y.insertBefore(w,g),w===v.end)break;w=b}},l=v=>{v.owner.dispose();let g=a.parentNode;if(!v.start){v.node?.parentNode?.removeChild(v.node);return}let y=v.start;for(;y;){let w=y.nextSibling;if(y.parentNode?.removeChild(y),y===v.end)break;y=w}},d=(v,g,y)=>{let w={key:y,item:le(v),index:le(g),owner:new Ce(s),pos:-1};r&&r._type==="signal"&&(w.item._source=r);let b=Be(Re(w.owner,null,()=>n(w.item,w.index)));if(b||(b=document.createTextNode("")),b.nodeType===11){w.start=document.createComment("row"),w.end=document.createComment("/row");let F=document.createDocumentFragment();F.appendChild(w.start),F.appendChild(b),F.appendChild(w.end),w.frag=F}else w.node=b;return w};return ie(()=>{let v=e();v==null?v=[]:Array.isArray(v)||(v=typeof v[Symbol.iterator]=="function"?Array.from(v):[]),at(()=>{c.forEach((_,N)=>{_.pos=N});let g=u!==Et,y=new Array(v.length),w=[];for(let _=0;_<v.length;_++){let N=v[_],T=o?o(N,_):N,C=f.get(T),I=C&&C.length?C.shift():null;I?(g&&Object.is(I.item.peek(),N)?I.item._notifyQuiet():I.item.set(N),I.index.set(_)):(I=d(N,_,T),w.push(I)),y[_]=I}for(let _ of f.values())for(let N of _)l(N);let b=y.map(_=>_.pos>=0&&!w.includes(_)?_.pos:-1),F=Jo(b),A=a;for(let _=y.length-1;_>=0;_--){let N=y[_];N.frag?(a.parentNode?.insertBefore(N.frag,A),N.frag=null):F[_]||m(N,A),A=h(N)}c=y,u=Et,f=new Map;for(let _ of c){let N=f.get(_.key);N?N.push(_):f.set(_.key,[_])}if(w.length&&zn(a))for(let _ of w)ct(_.owner)})}),i}function Jo(e){let o=e.length,n=new Array(o).fill(!1),r=[],t=new Array(o).fill(-1);for(let i=0;i<o;i++){let s=e[i];if(s<0)continue;let c=0,f=r.length;for(;c<f;){let u=c+f>>1;e[r[u]]<s?c=u+1:f=u}c>0&&(t[i]=r[c-1]),r[c]=i}let a=r.length?r[r.length-1]:-1;for(;a>=0;)n[a]=!0,a=t[a];return n}function ce(e){if(typeof e!="function")return Be(e)??document.createTextNode("");let o=null,n=null,r=a=>{if(!n){n=a;return}let i=n[0],s=i.parentNode;if(s){let c=new Set(a);for(let f of a)s.insertBefore(f,i);for(let f of n)!c.has(f)&&f.parentNode===s&&s.removeChild(f)}n=a};if(ie(()=>{let a=e();if(a==null||typeof a!="object"){let c=a==null?"":String(a);if(o&&n&&n.length===1&&n[0]===o){o.data!==c&&(o.data=c);return}o=document.createTextNode(c),r([o]);return}let i=Be(a),s=i?i.nodeType===11?[...i.childNodes]:[i]:[];s.length===0&&(s=[document.createTextNode("")]),o=null,r(s)}),n.length===1)return n[0];let t=document.createDocumentFragment();for(let a of n)t.appendChild(a);return t}function Le(e,o,n){if(n==null||n===!1){o.startsWith("xlink:")?e.removeAttributeNS?.(Mn,o.slice(6)):e.removeAttribute(o);return}let r=n===!0?"":Ko(o,String(n));o.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(Mn,o,r):e.setAttribute(o,r)}function Pn(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(Pn).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(o=>e[o]).join(" "):String(e)}function ze(e,o,n){let r=[Pn(o),n].filter(Boolean).join(" ");e.namespaceURI===Xo||typeof e.className!="string"?e.setAttribute("class",r):e.className!==r&&(e.className=r)}var Pe={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,o,n){let r=Math.sin(n/2);return e[0]=o[0]*r,e[1]=o[1]*r,e[2]=o[2]*r,e[3]=Math.cos(n/2),e},copy(e,o){return e[0]=o[0],e[1]=o[1],e[2]=o[2],e[3]=o[3],e},multiply(e,o,n){let r=o[0],t=o[1],a=o[2],i=o[3],s=n[0],c=n[1],f=n[2],u=n[3];return e[0]=r*u+i*s+t*f-a*c,e[1]=t*u+i*c+a*s-r*f,e[2]=a*u+i*f+r*c-t*s,e[3]=i*u-r*s-t*c-a*f,e},slerp(e,o,n,r){let t=n[0],a=n[1],i=n[2],s=n[3],c=o[0]*t+o[1]*a+o[2]*i+o[3]*s;c<0&&(c=-c,t=-t,a=-a,i=-i,s=-s);let f=1-r,u=r;if(c<.9995){let g=Math.acos(c),y=Math.sin(g);f=Math.sin((1-r)*g)/y,u=Math.sin(r*g)/y}let h=o[0]*f+t*u,m=o[1]*f+a*u,l=o[2]*f+i*u,d=o[3]*f+s*u,v=Math.hypot(h,m,l,d)||1;return e[0]=h/v,e[1]=m/v,e[2]=l/v,e[3]=d/v,e},look(e,o,n=[0,1,0]){let r=o[0],t=o[1],a=o[2],i=Math.hypot(r,t,a);if(i<1e-9)return e;r/=i,t/=i,a/=i;let s=n[1]*a-n[2]*t,c=n[2]*r-n[0]*a,f=n[0]*t-n[1]*r;i=Math.hypot(s,c,f),i<1e-6&&(s=1,c=0,f=0,i=1),s/=i,c/=i,f/=i;let u=t*f-a*c,h=a*s-r*f,m=r*c-t*s,l=s+h+a;if(l>0){let d=Math.sqrt(l+1)*2;e[3]=d/4,e[0]=(m-t)/d,e[1]=(r-f)/d,e[2]=(c-u)/d}else if(s>h&&s>a){let d=Math.sqrt(1+s-h-a)*2;e[3]=(m-t)/d,e[0]=d/4,e[1]=(u+c)/d,e[2]=(r+f)/d}else if(h>a){let d=Math.sqrt(1+h-s-a)*2;e[3]=(r-f)/d,e[0]=(u+c)/d,e[1]=d/4,e[2]=(t+m)/d}else{let d=Math.sqrt(1+a-s-h)*2;e[3]=(c-u)/d,e[0]=(r+f)/d,e[1]=(t+m)/d,e[2]=d/4}return e},fromEulerYXZ(e,o,n,r){let t=Math.cos(o/2),a=Math.cos(n/2),i=Math.cos(r/2),s=Math.sin(o/2),c=Math.sin(n/2),f=Math.sin(r/2);return e[0]=s*a*i+t*c*f,e[1]=t*c*i-s*a*f,e[2]=t*a*f-s*c*i,e[3]=t*a*i+s*c*f,e}},te={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,o){return e.set(o),e},multiply(e,o,n){let r=o[0],t=o[1],a=o[2],i=o[3],s=o[4],c=o[5],f=o[6],u=o[7],h=o[8],m=o[9],l=o[10],d=o[11],v=o[12],g=o[13],y=o[14],w=o[15];for(let b=0;b<4;b++){let F=n[b*4],A=n[b*4+1],_=n[b*4+2],N=n[b*4+3];e[b*4]=r*F+s*A+h*_+v*N,e[b*4+1]=t*F+c*A+m*_+g*N,e[b*4+2]=a*F+f*A+l*_+y*N,e[b*4+3]=i*F+u*A+d*_+w*N}return e},invert(e,o){let n=o[0],r=o[1],t=o[2],a=o[3],i=o[4],s=o[5],c=o[6],f=o[7],u=o[8],h=o[9],m=o[10],l=o[11],d=o[12],v=o[13],g=o[14],y=o[15],w=n*s-r*i,b=n*c-t*i,F=n*f-a*i,A=r*c-t*s,_=r*f-a*s,N=t*f-a*c,T=u*v-h*d,C=u*g-m*d,I=u*y-l*d,x=h*g-m*v,P=h*y-l*v,V=m*y-l*g,R=w*V-b*P+F*x+A*I-_*C+N*T;return R?(R=1/R,e[0]=(s*V-c*P+f*x)*R,e[1]=(t*P-r*V-a*x)*R,e[2]=(v*N-g*_+y*A)*R,e[3]=(m*_-h*N-l*A)*R,e[4]=(c*I-i*V-f*C)*R,e[5]=(n*V-t*I+a*C)*R,e[6]=(g*F-d*N-y*b)*R,e[7]=(u*N-m*F+l*b)*R,e[8]=(i*P-s*I+f*T)*R,e[9]=(r*I-n*P-a*T)*R,e[10]=(d*_-v*F+y*w)*R,e[11]=(h*F-u*_-l*w)*R,e[12]=(s*C-i*x-c*T)*R,e[13]=(n*x-r*C+t*T)*R,e[14]=(v*b-d*A-g*w)*R,e[15]=(u*A-h*b+m*w)*R,e):te.identity(e)},perspective(e,o,n,r,t){let a=1/Math.tan(o/2),i=1/(r-t);return e.fill(0),e[0]=a/n,e[5]=a,e[10]=(t+r)*i,e[11]=-1,e[14]=2*t*r*i,e},ortho(e,o,n,r,t,a,i){let s=1/(o-n),c=1/(r-t),f=1/(a-i);return e.fill(0),e[0]=-2*s,e[5]=-2*c,e[10]=2*f,e[12]=(o+n)*s,e[13]=(t+r)*c,e[14]=(i+a)*f,e[15]=1,e},compose(e,o,n,r){let t=n[0],a=n[1],i=n[2],s=n[3],c=t+t,f=a+a,u=i+i,h=t*c,m=t*f,l=t*u,d=a*f,v=a*u,g=i*u,y=s*c,w=s*f,b=s*u;return e[0]=(1-(d+g))*r[0],e[1]=(m+b)*r[0],e[2]=(l-w)*r[0],e[3]=0,e[4]=(m-b)*r[1],e[5]=(1-(h+g))*r[1],e[6]=(v+y)*r[1],e[7]=0,e[8]=(l+w)*r[2],e[9]=(v-y)*r[2],e[10]=(1-(h+d))*r[2],e[11]=0,e[12]=o[0],e[13]=o[1],e[14]=o[2],e[15]=1,e},lookAt(e,o,n,r=[0,1,0]){let t=o[0]-n[0],a=o[1]-n[1],i=o[2]-n[2],s=Math.hypot(t,a,i)||1;t/=s,a/=s,i/=s;let c=r[1]*i-r[2]*a,f=r[2]*t-r[0]*i,u=r[0]*a-r[1]*t;s=Math.hypot(c,f,u),s<1e-6&&(c=1,f=0,u=0,s=1),c/=s,f/=s,u/=s;let h=a*u-i*f,m=i*c-t*u,l=t*f-a*c;return e[0]=c,e[1]=f,e[2]=u,e[3]=0,e[4]=h,e[5]=m,e[6]=l,e[7]=0,e[8]=t,e[9]=a,e[10]=i,e[11]=0,e[12]=o[0],e[13]=o[1],e[14]=o[2],e[15]=1,e},transformPoint(e,o,n){let r=n[0],t=n[1],a=n[2],i=o[3]*r+o[7]*t+o[11]*a+o[15]||1;return e[0]=(o[0]*r+o[4]*t+o[8]*a+o[12])/i,e[1]=(o[1]*r+o[5]*t+o[9]*a+o[13])/i,e[2]=(o[2]*r+o[6]*t+o[10]*a+o[14])/i,e}};var Dn=`#version 300 es
`,Wn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,$t=0,ue=class{constructor({attributes:o={},index:n=null,count:r,instances:t,mode:a="triangles"}={}){this.id=++$t,this.mode=a,this.attributes={};for(let[s,c]of Object.entries(o))this.attributes[s]={size:3,instanced:!1,dynamic:!1,version:1,...c};this.index=n?{data:n,version:1}:null;let i=Object.values(this.attributes).find(s=>!s.instanced);this.count=r??(n?n.length:i?i.data.length/i.size:0),this.instances=t,this._gpu=null}touch(o){return this.attributes[o].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function fe({vertex:e,fragment:o,uniforms:n={},defines:r={},blend:t=null,depthTest:a=!0,depthWrite:i=!0,cull:s="back",polygonOffset:c=null,colorWrite:f=!0}){return{id:++$t,vertex:e,fragment:o,uniforms:n,defines:r,blend:t,depthTest:a,depthWrite:i,cull:s,polygonOffset:c,colorWrite:f,_key:null}}var Nt=class{constructor({width:o,height:n=o,depth:r=0,data:t,format:a=r?"r8":"rgba8",filter:i="linear",wrap:s=r?"repeat":"clamp",mipmap:c=!1}){this.width=o,this.height=n,this.depth=r,this.data=t,this.format=a,this.filter=i,this.wrap=s,this.mipmap=c,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},ne=class{constructor(o=null,n=null){this.geometry=o,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.skin=null,this.world=te.create(),this._local=te.create(),this._q=Pe.create()}add(...o){for(let n of o)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(o){let n=this.children.indexOf(o);return n>=0&&(this.children.splice(n,1),o.parent=null),this}updateWorld(o){te.compose(this._local,this.position,this.quaternion||Pe.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),o?te.multiply(this.world,o,this._local):this.world.set(this._local);for(let n of this.children)n.updateWorld(this.world)}},Ie=class{constructor(){this.projection=te.create(),this.world=te.create(),this.view=te.create(),this.viewProjection=te.create(),this.inverseProjection=te.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(o=this.fov,n=this.aspect,r=this.near,t=this.far){return this.fov=o,this.aspect=n,this.near=r,this.far=t,this.isOrtho=!1,te.perspective(this.projection,o*Math.PI/180,n,r,t),this._sync()}ortho(o,n,r,t,a,i){return this.isOrtho=!0,this.near=a,this.far=i,te.ortho(this.projection,o,n,r,t,a,i),this._sync()}place(o,n,r){return this.position[0]=o[0],this.position[1]=o[1],this.position[2]=o[2],te.lookAt(this.world,o,n,r),this._sync()}shift(o,n,r){return this.position[0]+=o,this.position[1]+=n,this.position[2]+=r,this.world[12]+=o,this.world[13]+=n,this.world[14]+=r,this._sync()}_sync(){return te.invert(this.view,this.world),te.multiply(this.viewProjection,this.projection,this.view),te.invert(this.inverseProjection,this.projection),this}project(o,n=[0,0,0]){return te.transformPoint(n,this.viewProjection,o)}ray(o,n,r=[0,0,0],t=[0,0,0]){let a=te.invert(On,this.viewProjection),i=te.transformPoint(Un,a,[o,n,-1]),s=te.transformPoint(Bn,a,[o,n,1]),c=s[0]-i[0],f=s[1]-i[1],u=s[2]-i[2],h=Math.hypot(c,f,u)||1;return r[0]=i[0],r[1]=i[1],r[2]=i[2],t[0]=c/h,t[1]=f/h,t[2]=u/h,{origin:r,direction:t}}toGround(o,n,r=0,t=[0,0,0]){let a=te.invert(On,this.viewProjection),i=te.transformPoint(Un,a,[o,n,-1]),s=te.transformPoint(Bn,a,[o,n,1]),c=s[1]-i[1];if(Math.abs(c)<1e-9)return null;let f=(r-i[1])/c;return f<0?null:(t[0]=i[0]+(s[0]-i[0])*f,t[1]=r,t[2]=i[2]+(s[2]-i[2])*f,t)}},On=te.create(),Un=[0,0,0],Bn=[0,0,0],er=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function Xt(e,{alpha:o=!1,antialias:n=!1,preserveDrawingBuffer:r=!1}={}){let t=e.getContext("webgl2",{alpha:o,antialias:n,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:r,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");let a=er(t),i=new Map,s={calls:0,triangles:0,programs:0,frames:0,restored:0},c=null,f=e.width,u=e.height,h=null,m=!1,l=!1,d=0,v=new Set,g=new Set,y=()=>{l=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};y(),e.addEventListener("webglcontextlost",p=>{p.preventDefault(),m=!0}),e.addEventListener("webglcontextrestored",()=>{y(),d++,i.clear(),s.programs=0,s.restored++,h=null,c=null;for(let p in R)R[p]=void 0;for(let p of v)p._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,f,u),m=!1;for(let p of g)try{p()}catch(S){console.error("[clarity-gl] onRestore:",S)}});function w(p,S,L){let D=t.createShader(p);if(t.shaderSource(D,S),t.compileShader(D),!t.getShaderParameter(D,t.COMPILE_STATUS)){let B=t.getShaderInfoLog(D)||"",q=+(B.match(/ERROR: \d+:(\d+)/)||[])[1],j=S.split(`
`),M=q?j.slice(Math.max(0,q-3),q+2).map((W,G)=>`${Math.max(1,q-2)+G}: ${W}`).join(`
`):"";throw t.deleteShader(D),new Error(`[clarity-gl] ${L} shader did not compile
${B}
${M}`)}return D}function b(p){p._key||(p._key=Object.entries(p.defines).map(([M,W])=>`#define ${M} ${W}
`).join("")+"\0"+p.vertex+"\0"+p.fragment);let S=i.get(p._key);if(S)return S;let L=Object.entries(p.defines).map(([M,W])=>`#define ${M} ${W}
`).join(""),D=w(t.VERTEX_SHADER,Dn+L+Wn+p.vertex,"vertex"),B=w(t.FRAGMENT_SHADER,Dn+L+Wn+p.fragment,"fragment"),q=t.createProgram();if(t.attachShader(q,D),t.attachShader(q,B),t.linkProgram(q),t.deleteShader(D),t.deleteShader(B),!t.getProgramParameter(q,t.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+t.getProgramInfoLog(q));S={id:++$t,handle:q,uniforms:[],attributes:[],builtin:{}};let j=0;for(let M=0,W=t.getProgramParameter(q,t.ACTIVE_UNIFORMS);M<W;M++){let G=t.getActiveUniform(q,M),J=G.name.replace(/\[0\]$/,""),K=t.getUniformLocation(q,G.name),X=G.type,ae,ve=null;if(X===t.SAMPLER_2D||X===t.SAMPLER_2D_SHADOW||X===t.SAMPLER_3D||X===t.SAMPLER_CUBE)ve={unit:j++,target:X===t.SAMPLER_3D?t.TEXTURE_3D:X===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(X===t.FLOAT)ae=G.size>1?re=>t.uniform1fv(K,re):re=>t.uniform1f(K,re);else if(X===t.FLOAT_VEC2)ae=re=>t.uniform2fv(K,re);else if(X===t.FLOAT_VEC3)ae=re=>t.uniform3fv(K,re);else if(X===t.FLOAT_VEC4)ae=re=>t.uniform4fv(K,re);else if(X===t.FLOAT_MAT4)ae=re=>t.uniformMatrix4fv(K,!1,re);else if(X===t.FLOAT_MAT3)ae=re=>t.uniformMatrix3fv(K,!1,re);else if(X===t.INT||X===t.BOOL)ae=re=>t.uniform1i(K,re);else if(X===t.INT_VEC2)ae=re=>t.uniform2iv(K,re);else continue;let Ke={name:J,loc:K,set:ae,sampler:ve};J==="modelMatrix"||J==="viewMatrix"||J==="projectionMatrix"||J==="cameraPosition"||J==="tBones"?S.builtin[J]=Ke:S.uniforms.push(Ke)}for(let M=0,W=t.getProgramParameter(q,t.ACTIVE_ATTRIBUTES);M<W;M++){let G=t.getActiveAttrib(q,M);G.name.startsWith("gl_")||S.attributes.push({name:G.name,loc:t.getAttribLocation(q,G.name),columns:G.type===t.FLOAT_MAT4?4:1})}return i.set(p._key,S),s.programs++,S}function F(p){if(p._gpu&&p._gpu.gl===t&&p._gpu.gen===d)return p._gpu;let S=new Map,L=new Map,D=null,B=0,q=0;return p._gpu={vaos:L,gl:t,gen:d,buffer(j){let M=p.attributes[j],W=S.get(j);return W||(W={handle:t.createBuffer(),version:0},S.set(j,W)),W.version!==M.version&&(t.bindBuffer(t.ARRAY_BUFFER,W.handle),W.version===0||W.bytes!==M.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,M.data,M.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),W.bytes=M.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,M.data),W.version=M.version),W.handle},index(){return p.index?(D||(D=t.createBuffer()),B!==p.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,D),t.bufferData(t.ELEMENT_ARRAY_BUFFER,p.index.data,t.STATIC_DRAW),B=p.index.version,q=p.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),q):0},get indexBuf(){return D},free(){for(let j of S.values())t.deleteBuffer(j.handle);for(let j of L.values())t.deleteVertexArray(j);D&&t.deleteBuffer(D)}}}function A(p,S){let L=F(p),D=L.vaos.get(S.id),B=!D;B&&(D=t.createVertexArray(),L.vaos.set(S.id,D)),t.bindVertexArray(D);for(let j of S.attributes){let M=p.attributes[j.name];if(!M){if(j.columns===4)for(let K=0;K<4;K++)t.vertexAttrib4f(j.loc+K,K===0?1:0,K===1?1:0,K===2?1:0,K===3?1:0);else{let K=j.name==="color"||j.name==="instanceColor"?1:0;t.vertexAttrib4f(j.loc,K,K,K,j.name==="skinWeight"?0:1)}continue}let W=L.buffer(j.name);if(!B)continue;t.bindBuffer(t.ARRAY_BUFFER,W);let G=M.size/j.columns,J=j.columns>1?M.size*4:0;for(let K=0;K<j.columns;K++)t.enableVertexAttribArray(j.loc+K),t.vertexAttribPointer(j.loc+K,G,t.FLOAT,!1,J,K*G*4),t.vertexAttribDivisor(j.loc+K,M.instanced?1:0)}let q=L.index();return B&&p.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L.indexBuf),q}let _=(p,S,L,D)=>{let B=S==="nearest"?t.NEAREST:t.LINEAR,q=L==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;t.texParameteri(p,t.TEXTURE_MIN_FILTER,D?t.LINEAR_MIPMAP_LINEAR:B),t.texParameteri(p,t.TEXTURE_MAG_FILTER,B),t.texParameteri(p,t.TEXTURE_WRAP_S,q),t.texParameteri(p,t.TEXTURE_WRAP_T,q),p===t.TEXTURE_3D&&t.texParameteri(p,t.TEXTURE_WRAP_R,q)};function N({width:p,height:S,data:L=null,format:D="rgba8",filter:B="linear",wrap:q="clamp",compare:j=!1,mipmap:M=!1}){let[W,G,J]=a[D],K=L,X={tex:null,target:t.TEXTURE_2D,width:p,height:S,update(ae){K=ae,t.bindTexture(t.TEXTURE_2D,X.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,p,S,G,J,ae),M&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(X.tex),v.delete(X)},_make(){X.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,X.tex),t.texImage2D(t.TEXTURE_2D,0,W,p,S,0,G,J,K),M&&t.generateMipmap(t.TEXTURE_2D),_(t.TEXTURE_2D,D==="depth"&&!j?"nearest":B,q,M),j&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return X._make(),v.add(X),X}function T({size:p,data:S,filter:L="linear",wrap:D="repeat"}){let B=S,q={tex:null,target:t.TEXTURE_3D,width:p,height:p,update(j){B=j,t.bindTexture(t.TEXTURE_3D,q.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,p,p,p,t.RED,t.UNSIGNED_BYTE,j)},dispose(){t.deleteTexture(q.tex),v.delete(q)},_make(){q.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,q.tex),t.texImage3D(t.TEXTURE_3D,0,t.R8,p,p,p,0,t.RED,t.UNSIGNED_BYTE,B),_(t.TEXTURE_3D,L,D)}};return q._make(),v.add(q),q}function C(p){let S=p._gpu;return!S||S.gl!==t?(S=p._gpu=p.depth?T({size:p.width,data:p.data,filter:p.filter,wrap:p.wrap}):N(p),S.version=p.version,S.gl=t):S.version!==p.version&&(S.update(p.data),S.version=p.version),S}function I(p,S,{format:L="rgba16f",depth:D=!1,samples:B=0,filter:q="linear",wrap:j="clamp"}={}){p=Math.max(1,p|0),S=Math.max(1,S|0),L==="rgba16f"&&!l&&(L="rgba8");let M=D==="shadow",W=[],G={width:p,height:S,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){W.forEach(J=>J()),W=[],G.texture?.dispose(),G.depthTexture?.dispose(),v.delete(G)},_make(){let J=t.createFramebuffer();if(W=[()=>t.deleteFramebuffer(J)],G.fbo=G.draw=J,G.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,J),M?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,G.texture.tex,0),G.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,G.depthTexture.tex,0);else if(D){let K=t.createRenderbuffer();W.push(()=>t.deleteRenderbuffer(K)),t.bindRenderbuffer(t.RENDERBUFFER,K),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,p,S),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,K)}if(B>0&&!M){let K=t.createFramebuffer(),X=t.createRenderbuffer(),ae=Math.min(B,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,K),t.bindRenderbuffer(t.RENDERBUFFER,X),t.renderbufferStorageMultisample(t.RENDERBUFFER,ae,a[L][0],p,S),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,X);let ve=null;D&&(ve=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,ve),t.renderbufferStorageMultisample(t.RENDERBUFFER,ae,t.DEPTH_COMPONENT24,p,S),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,ve)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(G.draw=K,G.resolveBits=t.COLOR_BUFFER_BIT|(D==="texture"?t.DEPTH_BUFFER_BIT:0),W.push(()=>{t.deleteFramebuffer(K),t.deleteRenderbuffer(X),ve&&t.deleteRenderbuffer(ve)})):(t.deleteFramebuffer(K),t.deleteRenderbuffer(X),ve&&t.deleteRenderbuffer(ve))}t.bindFramebuffer(t.FRAMEBUFFER,c?c.draw:null)}};return M||(G.texture=N({width:p,height:S,format:L,filter:q,wrap:j})),(D==="texture"||M)&&(G.depthTexture=N({width:p,height:S,format:"depth",compare:M,filter:M?"linear":"nearest"})),G._make(),v.add(G),G}function x(p){!p||p.draw===p.fbo||!p.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,p.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,p.fbo),t.blitFramebuffer(0,0,p.width,p.height,0,0,p.width,p.height,p.resolveBits,t.NEAREST),p.dirty=!1)}function P(p=null){p!==c&&x(c),c=p,t.bindFramebuffer(t.FRAMEBUFFER,p?p.draw:null),t.viewport(0,0,p?p.width:f,p?p.height:u),p&&(p.dirty=!0)}function V(p=0,S=0,L=0,D=1,B=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(p,S,L,D),t.clear(t.COLOR_BUFFER_BIT|(B?t.DEPTH_BUFFER_BIT:0)),R.depthWrite=!0,R.colorWrite=!0}let R={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function z(p){R.blend!==p.blend&&(R.blend=p.blend,p.blend?(t.enable(t.BLEND),p.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),R.depthTest!==p.depthTest&&(R.depthTest=p.depthTest,p.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL)),R.depthWrite!==p.depthWrite&&(R.depthWrite=p.depthWrite,t.depthMask(p.depthWrite)),R.colorWrite!==p.colorWrite&&(R.colorWrite=p.colorWrite,t.colorMask(p.colorWrite,p.colorWrite,p.colorWrite,p.colorWrite)),R.cull!==p.cull&&(R.cull=p.cull,p.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(p.cull==="front"?t.FRONT:t.BACK)));let S=p.polygonOffset;R.offset!==S&&(R.offset=S,S?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(S[0],S[1])):t.disable(t.POLYGON_OFFSET_FILL))}function O(p,S){for(let L of p.uniforms){let D=S[L.name];if(!D)continue;let B=D.value;L.sampler?(t.activeTexture(t.TEXTURE0+L.sampler.unit),t.bindTexture(L.sampler.target,B?B.tex||C(B).tex:null),t.uniform1i(L.loc,L.sampler.unit)):B!=null&&L.set(B)}}function Y(p,S){let L=A(p,S),D=p.count,B=p.mode==="lines"?t.LINES:p.mode==="points"?t.POINTS:t.TRIANGLES;if(p.instances!==void 0){if(p.instances<=0)return;p.index?t.drawElementsInstanced(B,D,L,0,p.instances):t.drawArraysInstanced(B,0,D,p.instances),B===t.TRIANGLES&&(s.triangles+=D/3*p.instances)}else p.index?t.drawElements(B,D,L,0):t.drawArrays(B,0,D),B===t.TRIANGLES&&(s.triangles+=D/3);s.calls++}let de=null,Q=0;function U(p,S){S&&S._stamp!==Q&&(S._stamp=Q,S.update()),de??(de=new Nt({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+p.sampler.unit),t.bindTexture(t.TEXTURE_2D,C(S?S.texture:de).tex),t.uniform1i(p.loc,p.sampler.unit)}let $=[];function H(p){if(p.visible){p.geometry&&p.material&&$.push(p);for(let S of p.children)H(S)}}function k(p,S,{override:L=null,layers:D=1}={}){if(!m){p.updateWorld(null),Q++,$.length=0,H(p),$.sort((B,q)=>!!B.material.blend-!!q.material.blend||B.order-q.order);for(let B of $){if(!(B.layers&D))continue;let q=L||B.material,j=b(q);h!==j&&(t.useProgram(j.handle),h=j),z(q);let M=j.builtin;M.modelMatrix&&M.modelMatrix.set(B.world),M.viewMatrix&&M.viewMatrix.set(S.view),M.projectionMatrix&&M.projectionMatrix.set(S.projection),M.cameraPosition&&M.cameraPosition.set(S.position),M.tBones&&U(M.tBones,B.skin),O(j,q.uniforms),Y(B.geometry,j)}t.bindVertexArray(null)}}function Z(p,S){if(m)return;let L=b(S);h!==L&&(t.useProgram(L.handle),h=L),z(S),L.builtin.tBones&&U(L.builtin.tBones,null),O(L,S.uniforms),Y(p,L),t.bindVertexArray(null)}return{gl:t,canvas:e,stats:s,texture:N,texture3D:T,target:I,setTarget:P,clear:V,render:k,draw:Z,program:b,get lost(){return m},onRestore(p){return g.add(p),()=>g.delete(p)},setSize(p,S){f=e.width=Math.max(1,Math.round(p)),u=e.height=Math.max(1,Math.round(S)),c||t.viewport(0,0,f,u)},get width(){return f},get height(){return u},dispose(){for(let p of i.values())t.deleteProgram(p.handle);i.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function Yt(e,o,n){let r=e/2,t=o/2,a=n/2,i=[],s=(c,f,u,h)=>i.push(...c,...f,...u,...c,...u,...h);return s([-r,-t,a],[r,-t,a],[r,t,a],[-r,t,a]),s([r,-t,-a],[-r,-t,-a],[-r,t,-a],[r,t,-a]),s([r,-t,a],[r,-t,-a],[r,t,-a],[r,t,a]),s([-r,-t,-a],[-r,-t,a],[-r,t,a],[-r,t,-a]),s([-r,t,a],[r,t,a],[r,t,-a],[-r,t,-a]),s([-r,-t,-a],[r,-t,-a],[r,-t,a],[-r,-t,a]),i}function Qt(e,o,n=10,{top:r=e,open:t=!1}={}){let a=o/2,i=[];for(let s=0;s<n;s++){let c=s/n*Math.PI*2,f=(s+1)/n*Math.PI*2,u=Math.sin(c),h=Math.cos(c),m=Math.sin(f),l=Math.cos(f),d=u*e,v=h*e,g=m*e,y=l*e,w=u*r,b=h*r,F=m*r,A=l*r;e>0&&i.push(d,-a,v,g,-a,y,F,a,A),r>0&&i.push(d,-a,v,F,a,A,w,a,b),!t&&(r>0&&i.push(0,a,0,w,a,b,F,a,A),e>0&&i.push(0,-a,0,g,-a,y,d,-a,v))}return i}function Zt(e=1,o=2){let n=(1+Math.sqrt(5))/2,r=[],t=o+1,a=[[-1,n,0],[1,n,0],[-1,-n,0],[1,-n,0],[0,-1,n],[0,1,n],[0,-1,-n],[0,1,-n],[n,0,-1],[n,0,1],[-n,0,-1],[-n,0,1]],i=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],s=(f,u,h)=>[f[0]+(u[0]-f[0])*h,f[1]+(u[1]-f[1])*h,f[2]+(u[2]-f[2])*h],c=f=>{let u=e/Math.hypot(f[0],f[1],f[2]);r.push(f[0]*u,f[1]*u,f[2]*u)};for(let f=0;f<i.length;f+=3){let u=a[i[f]],h=a[i[f+1]],m=a[i[f+2]],l=[];for(let d=0;d<=t;d++){let v=s(u,m,d/t),g=s(h,m,d/t),y=t-d,w=[];for(let b=0;b<=y;b++)w.push(y===0?v:s(v,g,b/y));l.push(w)}for(let d=0;d<t;d++)for(let v=0;v<2*(t-d)-1;v++){let g=v>>1;v%2===0?(c(l[d][g+1]),c(l[d+1][g]),c(l[d][g])):(c(l[d][g+1]),c(l[d+1][g+1]),c(l[d+1][g]))}}return r}function dt(e,o=16){let n=[];for(let r=0;r<o;r++){let t=r/o*Math.PI*2,a=(r+1)/o*Math.PI*2,i=Math.sin(t),s=Math.cos(t),c=Math.sin(a),f=Math.cos(a);for(let u=0;u<e.length-1;u++){let[h,m]=e[u],[l,d]=e[u+1];h>0&&n.push(i*h,m,s*h,c*h,m,f*h,c*l,d,f*l),l>0&&n.push(i*h,m,s*h,c*l,d,f*l,i*l,d,s*l)}}return n}function Jt(e,o){let n=e/2,r=o/2;return[-n,-r,0,n,-r,0,n,r,0,-n,-r,0,n,r,0,-n,r,0]}function en(e,o=e){let n=e/2,r=o/2;return[-n,0,r,n,0,r,n,0,-r,-n,0,r,n,0,-r,-n,0,-r]}function tn(e,o,n,r){for(let t=0;t<e.length;t+=3)e[t]+=o,e[t+1]+=n,e[t+2]+=r;return e}function nn(e,o,n=o,r=o){for(let t=0;t<e.length;t+=3)e[t]*=o,e[t+1]*=n,e[t+2]*=r;return e}function on(e,o){let n=Math.cos(o),r=Math.sin(o);for(let t=0;t<e.length;t+=3){let a=e[t+1],i=e[t+2];e[t+1]=a*n-i*r,e[t+2]=a*r+i*n}return e}function rn(e,o=0){let n=e.length/3,r=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let s=0;s<e.length;s+=9){let c=e[s+3]-e[s],f=e[s+4]-e[s+1],u=e[s+5]-e[s+2],h=e[s+6]-e[s],m=e[s+7]-e[s+1],l=e[s+8]-e[s+2];t[s/3]=f*l-u*m,t[s/3+1]=u*h-c*l,t[s/3+2]=c*m-f*h}if(o<=0){for(let s=0;s<n;s++){let c=Math.floor(s/3)*3,f=Math.hypot(t[c],t[c+1],t[c+2])||1;r[s*3]=t[c]/f,r[s*3+1]=t[c+1]/f,r[s*3+2]=t[c+2]/f}return r}let a=Math.cos(o*Math.PI/180),i=new Map;for(let s=0;s<n;s++){let c=Math.round(e[s*3]*1e4)+","+Math.round(e[s*3+1]*1e4)+","+Math.round(e[s*3+2]*1e4),f=i.get(c);f?f.push(s):i.set(c,[s])}for(let s of i.values())for(let c of s){let f=Math.floor(c/3)*3,u=Math.hypot(t[f],t[f+1],t[f+2])||1,h=0,m=0,l=0;for(let v of s){let g=Math.floor(v/3)*3,y=Math.hypot(t[g],t[g+1],t[g+2]);y>0&&(t[f]*t[g]+t[f+1]*t[g+1]+t[f+2]*t[g+2])/(u*y)>=a&&(h+=t[g],m+=t[g+1],l+=t[g+2])}let d=Math.hypot(h,m,l)||1;r[c*3]=h/d,r[c*3+1]=m/d,r[c*3+2]=l/d}return r}var tr=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,In=null,nr=()=>In||(In=new ue({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}})),ht={aces:`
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
`};function Ze(e,o={},{defines:n={},blend:r=null}={}){let t=fe({vertex:tr,fragment:e,uniforms:o,defines:n,blend:r,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:o,render(a,i=null){a.setTarget(i),a.draw(nr(),t)}}}var or=`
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
`;function an(e,{levels:o=5,threshold:n=1,knee:r=.5,spread:t=1}={}){let a=Ze(or,{tSrc:{value:null},uTexel:{value:[0,0]},uThreshold:{value:n},uKnee:{value:r},uFirst:{value:0}}),i=Ze(rr,{tLow:{value:null},tHigh:{value:null},uTexel:{value:[0,0]},uSpread:{value:t}}),s=[],c=[],f=1,u=1,h=()=>{for(let m of[...s,...c])m.dispose();s=[],c=[]};return{uniforms:{threshold:a.uniforms.uThreshold,knee:a.uniforms.uKnee,spread:i.uniforms.uSpread},setSize(m,l){h(),f=m,u=l;for(let d=0;d<o;d++){let v=Math.max(2,m>>d+1),g=Math.max(2,l>>d+1);s.push(e.target(v,g)),d<o-1&&c.push(e.target(v,g))}},render(m){if(!s.length)return m;for(let d=0;d<s.length;d++){let v=d===0?f:s[d-1].width,g=d===0?u:s[d-1].height;a.uniforms.tSrc.value=d===0?m:s[d-1].texture,a.uniforms.uTexel.value=[1/v,1/g],a.uniforms.uFirst.value=d===0?1:0,a.render(e,s[d])}let l=s[s.length-1];for(let d=s.length-2;d>=0;d--)i.uniforms.tLow.value=l.texture,i.uniforms.tHigh.value=s[d].texture,i.uniforms.uTexel.value=[1/l.width,1/l.height],i.render(e,c[d]),l=c[d];return l.texture},dispose(){h()}}}function sn(e,o,n,r,t={},a={}){let i=e.target(o,n,a),s=e.target(o,n,a),c=Ze(r,{tPrev:{value:null},uTexel:{value:[1/o,1/n]},...t}),f={value:i.texture};return{uniforms:c.uniforms,uniform:f,get texture(){return i.texture},step(){c.uniforms.tPrev.value=i.texture,c.render(e,s);let u=i;i=s,s=u,f.value=i.texture},clear(){for(let u of[i,s])e.setTarget(u),e.clear(0,0,0,0)},dispose(){i.dispose(),s.dispose()}}}function cn({fps:e=45,min:o=.6,step:n=.86,settle:r=1.5}={}){let t=.016666666666666666,a=r*1.5,i=0,s={scale:1,tick(c){return!(c>0)||c>.25?!1:(t+=(c-t)*.06,a>0?(a-=c,!1):(i=t>1/e?i+c:0,i<.6||s.scale<=o?!1:(s.scale=Math.max(o,s.scale*n),i=0,a=r,t=1/60,!0)))}};return s}var Je=4;function Ft(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let o=e;if(typeof e=="string"){let n=e.replace("#","");n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]),o=parseInt(n,16)}return o=Number(o)||0,[(o>>16&255)/255,(o>>8&255)/255,(o&255)/255]}function qe(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Ft(e).map(o=>o<=.04045?o/12.92:Math.pow((o+.055)/1.055,2.4))}function ir(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(o=>o<=.0031308?o*12.92:1.055*Math.pow(o,1/2.4)-.055):Ft(e)}function qn(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:te.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(Je*4)},uPointLight:{value:new Float32Array(Je*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},o=null,n=[0,0,0],r=[0,0,0],t=[0,0,0],a=null,i=null,s=[5,10,5],c=[0,0,0],f=()=>{for(let h=0;h<3;h++)e.uSkyLight.value[h]=r[h]+n[h],e.uGroundLight.value[h]=t[h]+n[h]},u={uniforms:e,sky(h="#ffffff",m="#000000",l=1){return r=qe(h).map(d=>d*l),t=qe(m).map(d=>d*l),f(),u},ambient(h="#ffffff",m=0){return n=qe(h).map(l=>l*m),f(),u},sun(h=[5,10,5],m="#ffffff",l=1,d=[0,0,0]){let v=[h[0]-d[0],h[1]-d[1],h[2]-d[2]],g=Math.hypot(v[0],v[1],v[2])||1,y=qe(m);return e.uSunDir.value=[v[0]/g,v[1]/g,v[2]/g],e.uSunLight.value=[y[0]*l,y[1]*l,y[2]*l],s=[h[0],h[1],h[2]],c=[d[0],d[1],d[2]],u},point(h,m,l="#ffffff",d=1,v=0,g=2){if(h<0||h>=Je)return u;let y=qe(l);return e.uPointPos.value.set([m[0],m[1],m[2],v],h*4),e.uPointLight.value.set([y[0]*d,y[1]*d,y[2]*d,g],h*4),u},fog(h,{near:m=0,far:l=0,density:d=0}={}){return o=h??null,e.uFog.value=h==null?[0,0,0]:[m,l,d],u.toScreen(e.uScreen.value>.5)},castShadows(h,m,{size:l=1024,extent:d=10,near:v=.5,far:g=200,layers:y=2,bias:w=.04}={}){(!a||a.size!==l||a.gl!==h.gl)&&(a?.target.dispose(),a={size:l,gl:h.gl,target:h.target(l,l,{depth:"shadow"}),camera:new Ie,depth:cr()});let b=e.uSunDir.value,F=a.camera,A=Math.hypot(s[0]-c[0],s[1]-c[1],s[2]-c[2])||20;return F.ortho(-d,d,-d,d,v,g),F.place([c[0]+b[0]*A,c[1]+b[1]*A,c[2]+b[2]*A],c,Math.abs(b[1])>.99?[0,0,1]:[0,1,0]),h.setTarget(a.target),h.clear(0,0,0,0),h.render(m,F,{override:a.depth,layers:y}),e.uSunVP.value.set(F.viewProjection),e.tSunShadow.value=a.target.depthTexture,e.uSunShadow.value=[1,1/l,w],u},noShadows(h){return(!i||i.gl!==h.gl)&&(i={gl:h.gl,tex:h.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=i.tex,e.uSunShadow.value=[0,0,0],u},dispose(){a?.target.dispose(),i?.tex.dispose(),a=i=null},toScreen(h){return e.uScreen.value=h?1:0,o!=null&&(e.uFogColor.value=h?ir(o):qe(o)),u}};return u}var ar=`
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
`;var cr=()=>fe({vertex:sr,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var lr=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var ur=.1,xe=[],kt=new Set,je=le(!1),Ct=null,pt=0,mt=0,ln=1,dn=!1;function un(e){if(!xe.length)return;let o=xe.slice();jt(()=>{for(let n of o)if(!n.dead)try{n.fn(e,mt)}catch(r){console.error("[Clarity frame]",r)}})}function fn(e,o){for(let n of[...kt])try{n.render(e,o)}catch(r){console.error("[Clarity renderer]",r)}}function fr(){if(dn||xe.length&&!je.peek())return!0;for(let e of kt)if(e.needsFrame&&e.needsFrame())return!0;return!1}function vt(){Ct==null&&(Ct=lr(dr))}function dr(e){Ct=null;let o=pt?Math.max(0,(e-pt)/1e3):0;pt=e,dn=!1;let n=je.peek(),r=n?0:Math.min(o,ur)*ln;n||(mt+=r,un(r)),fn(r,!n&&xe.length>0),fr()?vt():pt=0}function hn(e,o={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let n={fn:e,priority:Number(o.priority)||0,dead:!1},r=xe.findIndex(a=>a.priority>n.priority);r<0&&(r=xe.length),xe.splice(r,0,n);let t=()=>{if(n.dead)return;n.dead=!0;let a=xe.indexOf(n);a>=0&&xe.splice(a,1)};return An()&&st(t),vt(),t}var Me={get paused(){return je.get()},pause(){je.set(!0)},resume(){je.peek()&&(je.set(!1),pt=0,vt())},toggle(){je.peek()?Me.resume():Me.pause()},get timeScale(){return ln},set timeScale(e){let o=Number(e);ln=Number.isFinite(o)&&o>=0?o:1},get elapsed(){return mt},get running(){return Ct!=null},get callbacks(){return xe.length},step(e=1/60){let o=Math.max(0,Number(e)||0);mt+=o,un(o),fn(o,xe.length>0)},advance(e,o=1/60){let n=Math.max(1e-4,Number(o)||.016666666666666666),r=Math.max(0,Number(e)||0),t=0;for(;r>1e-9&&t<1e6;){let a=Math.min(n,r);mt+=a,un(a),r-=a,t++}return fn(0,xe.length>0),t},request(){dn=!0,vt()}};function jn(e){return kt.add(e),vt(),()=>{kt.delete(e)}}var pn="clarity-gl",Gn=2,hr=e=>St(e)||typeof e=="function",Ee=e=>St(e)?e.get():typeof e=="function"?e():e;function gt(e,o,n){o!==void 0&&(hr(o)?ie(()=>{let r=Ee(o);at(()=>n(r)),e.__glctx?.invalidate()}):n(o))}function mn(e){return St(e)&&(e=e.peek()),typeof e=="function"?e:null}function pr(e){let o=e.parentElement;for(;o&&!o.__glnode;)o=o.parentElement;return o}function mr(e){let o=e.__glnode;if(!o||e.__glkind==="scene")return;let n=pr(e);if(!n){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}o.parent!==n.__glnode&&n.__glnode.add(o),e.__glparent=n.__glnode,e.__glctx=n.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function vr(e){let o=e.__glnode;!o||e.__glkind==="scene"||(e.__glparent&&o.parent===e.__glparent&&e.__glparent.remove(o),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var Vn=!1;function Hn(e,o){!Vn&&typeof customElements<"u"&&(customElements.get(pn)||customElements.define(pn,class extends HTMLElement{connectedCallback(){mr(this)}disconnectedCallback(){vr(this)}}),Vn=!0);let n=document.createElement(pn);return n.setAttribute("data-kind",e),n.style.display="none",n.__glnode=o,n.__glkind=e,n}function Kn(e,o){let n=o==null?[]:Array.isArray(o)?o:typeof o=="object"&&"default"in o&&!o.nodeType?o.default:[o],r=Be(n);r&&e.appendChild(r)}function vn(e={}){return ft(()=>{let o=document.createElement("div");o.className="clarity-scene"+(e.class?" "+Ee(e.class):""),o.style.position="relative",o.style.width="100%",o.style.height="100%",o.style.overflow="hidden";let n=document.createElement("canvas");n.style.display="block",n.style.width="100%",n.style.height="100%",n.style.outline="none",o.appendChild(n);let r=new Ie,t=Ee(e.camera)||{};r.perspective(t.fov??50,1,t.near??.1,t.far??1e3);let a=e.root||new ne,i=Ee(e.lights)||qn(),s=null,c=null,f=!1,u=!0,h=0,m=null,l=null,d=[0,0,0],v=!1,g=new Set,y={canvas:n,el:o,camera:r,scene:a,lights:i,get renderer(){return s},get effects(){return c},get renders(){return h},get stats(){return s?s.stats:null},invalidate(){u=!0,s&&Me.request()},screenshot(x="image/png",P){return s?(C(0),n.toDataURL(x,P)):""}},w={lights:i,invalidate:y.invalidate,_attached(x){b(x.__glnode,P=>{P.light&&g.add(P)})},_detached(x){b(x.__glnode,P=>g.delete(P))}},b=(x,P)=>{P(x);for(let V of x.children)b(V,P)},F=Hn("scene",a);F.__glctx=w;let A=[0,2,6],_=[0,0,0];r.place(A,_),gt(F,e.camera,x=>{x&&((x.fov!=null||x.near!=null||x.far!=null)&&r.perspective(x.fov??r.fov,r.aspect,x.near??r.near,x.far??r.far),x.position&&(A[0]=x.position[0],A[1]=x.position[1],A[2]=x.position[2]),x.lookAt&&(_[0]=x.lookAt[0],_[1]=x.lookAt[1],_[2]=x.lookAt[2]),(x.position||x.lookAt)&&r.place(A,_))}),gt(F,e.background,x=>{d=x==null||x===!1?[0,0,0]:Ft(x)}),gt(F,e.fog,x=>{x?i.fog(x.color??"#000000",{near:x.near??0,far:x.far??0,density:x.density??0}):i.fog(null)}),gt(F,e.shadows,x=>{v=!!x}),Kn(F,e.children),o.appendChild(F);let N=[0,0,0];function T(){a.updateWorld(null);let x=null,P=null,V=null,R=0;for(let z of g){let O=z.light;z.visible&&(O.kind==="sky"?x=O:O.kind==="ambient"?P=O:O.kind==="sun"?V=z:O.kind==="point"&&R<Je&&(N[0]=z.world[12],N[1]=z.world[13],N[2]=z.world[14],i.point(R++,N,O.color,O.intensity,O.distance,O.decay)))}for(;R<Je;R++)i.point(R,N,"#000000",0);x?i.sky(x.color,x.groundColor,x.intensity):i.sky("#000000","#000000",0),P?i.ambient(P.color,P.intensity):i.ambient("#000000",0),V?i.sun([V.world[12],V.world[13],V.world[14]],V.light.color,V.light.intensity,V.light.target):i.sun([0,1,0],"#000000",0),V&&V.light.castShadow&&v?i.castShadows(s,a,{size:V.light.mapSize,extent:V.light.extent,layers:Gn}):i.noShadows(s)}y.light=T;function C(x){T(),c?c.render(x):(s.setTarget(null),s.clear(d[0],d[1],d[2],1),s.render(a,r)),s.stats.frames++,h++}function I(){if(!s)return;let x=o.clientWidth||300,P=o.clientHeight||150,V=Math.min(globalThis.devicePixelRatio||1,Number(Ee(e.dpr))||2);s.setSize(x*V,P*V),r.perspective(r.fov,x/P,r.near,r.far),c?.setPixelRatio?.(V),c?.setSize?.(x,P),y.invalidate()}return Fn(async()=>{try{s=Xt(n,{antialias:!!Ee(e.antialias),alpha:!!Ee(e.alpha)})}catch(P){console.error(P?.message??P);return}s.onRestore(()=>y.invalidate()),i.noShadows(s);let x=mn(e.effects);if(x){try{c=await x({renderer:s,scene:a,camera:r,canvas:n,lights:i})}catch(P){console.error("[clarity-gl] the lens failed, drawing without it:",P?.message??P),c=null}if(f){c?.dispose?.();return}}i.toScreen(!c),typeof ResizeObserver<"u"?(l=new ResizeObserver(()=>I()),l.observe(o)):addEventListener("resize",I),I(),m=jn({needsFrame:()=>u||Ee(e.frameloop)==="always",render(P,V){if(!s)return;let R=Ee(e.frameloop)??"auto";(u||R==="always"||R==="auto"&&V)&&(u=!1,C(P))}}),y.invalidate(),mn(e.onCreated)?.(y)}),st(()=>{f=!0,m?.(),l?.disconnect(),!l&&typeof removeEventListener=="function"&&removeEventListener("resize",I),c?.dispose?.(),c=null,i.dispose(),s?.dispose(),s=null}),o},"Scene")}var Rt=8,gr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tPrev; uniform vec2 uTexel;
uniform vec4 uDrop[${Rt}];      // u, v, radius, strength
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
  for (int i = 0; i < ${Rt}; i++) {
    vec4 d = uDrop[i];
    if (d.w == 0.0) continue;
    vec2 q = (vUv - d.xy) / d.z;
    h += d.w * exp(-dot(q, q));
  }
  foam = max(foam * uWave.z, clamp(abs(v) * 14.0 - 0.06, 0.0, 1.0));
  if (uWave.w > 0.5 && dot(c, c) > 0.25) { h = 0.0; v = 0.0; foam = 0.0; }
  o = vec4(clamp(h, -1.0, 1.0), clamp(v, -1.0, 1.0), foam, 1.0);
}
`,gn=`
float waterHeight(sampler2D t, vec2 uv) { return texture(t, uv).r; }
float waterFoam(sampler2D t, vec2 uv) { return texture(t, uv).b; }
// how much the height changes across two pixels of the texture, in x and in y
vec2 waterSlope(sampler2D t, vec2 uv, vec2 texel) {
  return vec2(texture(t, uv + vec2(texel.x, 0.0)).r - texture(t, uv - vec2(texel.x, 0.0)).r,
              texture(t, uv + vec2(0.0, texel.y)).r - texture(t, uv - vec2(0.0, texel.y)).r);
}
`;function $n(e,{size:o=128,speed:n=.45,damping:r=.992,foam:t=.97,round:a=!1}={}){let i=new Float32Array(Rt*4),s=[1,0],c=[n,r,t,a?1:0],f=sn(e,o,o,gr,{uDrop:{value:i},uWave:{value:c},uTurn:{value:s}},{filter:"linear"}),u=!!(e.gl.getExtension("EXT_color_buffer_float")||e.gl.getExtension("EXT_color_buffer_half_float")),h=0;return f.clear(),{uniform:f.uniform,texel:[1/o,1/o],size:o,alive:u,drop(m,l,d=.04,v=.5){h>=Rt||i.set([m,l,d,v],h++*4)},step(m=0){s[0]=Math.cos(m),s[1]=Math.sin(-m),u&&f.step(),h&&(i.fill(0),h=0)},set speed(m){c[0]=m},set damping(m){c[1]=m},clear(){f.clear()},dispose(){f.dispose()}}}var xr=`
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
${ht.acesHill}
${ht.srgb}
${ht.hash}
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
`;function Xn({quality:e="high",background:o=[0,0,0],threshold:n=1,knee:r=.6,levels:t=null,samples:a=null,autoScale:i=!0,depth:s=!0}={}){let c=e==="high",f={exposure:1,bloom:.5,vignette:.5,grain:1/170,saturation:1,contrast:1,shadows:[1,1,1],lights:[1,1,1],flash:[0,0,0],aberration:0,heat:[.5,.5,.2,0]};function u({renderer:h,scene:m,camera:l}){let d=i?cn({fps:45,min:.6}):{scale:1,tick:()=>!1},v=an(h,{levels:t??(c?6:5),threshold:n,knee:r}),g={tColor:{value:null},tBloom:{value:null},uTime:{value:0},uLook:{value:[1,.5,.5,0]},uGrade:{value:[1,1]},uShadows:{value:f.shadows},uLights:{value:f.lights},uFlash:{value:f.flash},uAberration:{value:0},uHeat:{value:f.heat},uAspect:{value:1}},y=Ze(xr,g),w=null,b=1,F=1,A=1;function _(){w?.dispose();let T=Math.max(2,Math.round(b*A*d.scale)),C=Math.max(2,Math.round(F*A*d.scale));w=h.target(T,C,{depth:s,samples:a??(c?A>1.5?2:4:0)}),g.tColor.value=w.texture,g.uAspect.value=b/F,v.setSize(T,C),N.target=w}let N={target:null,get scale(){return d.scale},render(T){(!w||d.tick(T))&&_(),g.uTime.value+=T,u.before?.({renderer:h,scene:m,camera:l,dt:T}),h.setTarget(w),h.clear(o[0],o[1],o[2],1),h.render(m,l),u.after?.({renderer:h,scene:m,camera:l,dt:T,target:w}),g.tBloom.value=v.render(w.texture);let C=g.uLook.value;C[0]=f.exposure,C[1]=f.bloom,C[2]=f.vignette,C[3]=f.grain,g.uGrade.value[0]=f.saturation,g.uGrade.value[1]=f.contrast,g.uShadows.value=f.shadows,g.uLights.value=f.lights,g.uFlash.value=f.flash,g.uHeat.value=f.heat,g.uAberration.value=f.aberration,y.render(h,null)},setSize(T,C){b=T,F=C,_()},setPixelRatio(T){A=T},dispose(){w?.dispose(),v.dispose()}};return N}return u.look=f,u.before=null,u.after=null,u}var xt=(e,o,n,r)=>e+(o-e)*(1-Math.exp(-n*r));function Yn({attack:e=0,decay:o=.3}={}){let n=0,r={value:0,fire(t=1){n=Math.max(n,t),e||(r.value=Math.max(r.value,t))},update(t){return e&&r.value<n?(r.value=Math.min(n,r.value+n/e*t),r.value>=n&&(n=0)):(n=0,r.value*=Math.exp(-t/o),r.value<1e-4&&(r.value=0)),r.value}};return r}function Qn({amount:e=.12,frequency:o=26,recover:n=1.6,seed:r=1}={}){let t=0,a=r*10,i=[0,0,0],s=c=>Math.sin(a*o*(1+c*.37)+c*12.9)*.6+Math.sin(a*o*(2.13+c*.21)+c*4.7)*.4;return{get trauma(){return t},offset:i,add(c){t=Math.min(1,t+c)},update(c){a+=c,t=Math.max(0,t-n*c);let f=t*t*e;return i[0]=s(0)*f,i[1]=s(1)*f,i[2]=s(2)*f*.5,i},apply(c,f,u){c.place([f[0]+i[0],f[1]+i[1],f[2]+i[2]],[u[0]+i[0]*.3,u[1]+i[1]*.3,u[2]+i[2]*.3])}}}function Zn({slow:e=.04}={}){let o=0;return{get active(){return o>0},hold(n){o=Math.max(o,n)},update(n){return o<=0?1:(o-=n,e)}}}function et(e=1){let o=e>>>0,n=()=>{o|=0,o=o+1831565813|0;let r=Math.imul(o^o>>>15,1|o);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296};return n.range=(r,t)=>r+(t-r)*n(),n.int=r=>Math.floor(n()*r),n.pick=r=>r[Math.floor(n()*r.length)],n.sign=()=>n()<.5?-1:1,n.fork=()=>et(n()*4294967296>>>0),n}var Ve=["calm","storm","frost","fire"],Ae={calm:["steam","whirlpool"],storm:["thunder","waterspout"],frost:["frost","blizzard"],fire:["flambe","firewhirl"]},Fi=Ve.flatMap(e=>Ae[e]),oe=.86,De=.262,We=1.62,yr=[.2,1.24,-.06],Jn=9,to=(e,o,n)=>e<o?o:e>n?n:e,Lt=(e,o,n)=>{let r=to((n-e)/(o-e),0,1);return r*r*(3-2*r)},eo={calm:.62,storm:.5,frost:0,fire:1};function no({seed:e=7}={}){let o=et(e),n={t:0,weather:"calm",random:o,mix:{calm:1,storm:0,frost:0,fire:0},temp:eo.calm,ice:0,spin:0,gust:0,phase:0,funnel:0,spout:0,charge:0,strikes:0,lastStrike:"",drops:0,cracks:0,wave:0,seen:[],events:[]},r=0,t=0,a=0,i=0,s=0,c=u=>{n.seen.includes(u)||(n.seen.push(u),n.events.push({type:"seen",name:u,count:n.seen.length}))},f=(u=De*.8)=>{let h=o()*6.2832,m=Math.sqrt(o())*u;return[Math.cos(h)*m,Math.sin(h)*m]};return n.setWeather=u=>!Ve.includes(u)||u===n.weather?!1:(n.weather=u,n.events.push({type:"weather",name:u}),!0),n.stir=(u,h=.25)=>{r=to(Number(u)||0,-1,1)*Jn,t=Math.max(.05,Math.min(12,Number(h)||.25))},n.tap=(u=0,h=0)=>{let m=Math.hypot(u,h),l=m>De*.9?De*.9/m:1;return u*=l,h*=l,n.ice>.5?(n.cracks=Math.min(1,n.cracks+.34),n.events.push({type:"crack",x:u,z:h,cracks:n.cracks})):(n.drops++,n.wave=Math.min(1,n.wave+.25),n.events.push({type:"drop",x:u,z:h,size:1})),!0},n.step=u=>{if(u=Math.min(u,.05),!(u>0))return;n.t+=u;let h=n.mix;for(let d of Ve)h[d]+=((d===n.weather?1:0)-h[d])*(1-Math.exp(-1.1*u));n.temp+=(eo[n.weather]-n.temp)*(1-Math.exp(-.55*u)),n.ice=Lt(.2,.06,n.temp),n.ice<.3&&(n.cracks=Math.max(0,n.cracks-u*.5)),t>0?(t-=u,n.gust+=(r-n.gust)*(1-Math.exp(-4*u)),n.spin+=(r-n.spin)*(1-Math.exp(-2.4*u))*(1-n.ice)):(r=0,n.gust*=Math.exp(-1.3*u)),n.spin*=Math.exp(-(.4+8*n.ice)*u),n.phase+=n.spin*u;let m=Math.abs(n.spin);n.funnel=Math.min(.46,.0068*m*m)*(1-n.ice);let l=Lt(4.2,7,m)*Math.max(Lt(.55,.9,h.storm),Lt(.55,.9,h.fire));if(n.spout+=(l-n.spout)*(1-Math.exp(-(l>n.spout?1.6:2.6)*u)),h.storm>.25){for(a+=u*30*h.storm*h.storm;a>=1;){a-=1;let[d,v]=f(De*.95);n.events.push({type:"drop",x:d,z:v,size:.3}),n.wave=Math.min(1,n.wave+.012)}if(n.charge+=u*(.3+.045*m)*h.storm*h.storm,n.charge>=1){n.charge=-o()*.35;let d=o()*6.2832,v=o()*.3,g=[Math.cos(d)*v,We+.14,Math.sin(d)*v],y,w;if(n.spout>.5)y=[0,oe-n.funnel*.5,0],w="spout";else if(o()<.25)y=yr.slice(),w="spoon";else{let[b,F]=f(De*.7);y=[b,oe,F],w="tea"}n.strikes++,n.lastStrike=w,n.wave=Math.min(1,n.wave+.55),n.events.push({type:"strike",from:g,to:y,hit:w,seed:Math.floor(o()*1e9)}),w!=="spoon"&&n.events.push({type:"drop",x:y[0],z:y[2],size:2.4}),c("thunder")}}else n.charge=Math.max(0,n.charge-u*.5);if(h.fire>.4&&n.ice<.1)for(i+=u*18*h.fire*n.temp;i>=1;){i-=1;let[d,v]=f(De*.9);n.events.push({type:"drop",x:d,z:v,size:.22}),n.wave=Math.min(1,n.wave+.008)}n.wave=Math.max(n.wave*Math.exp(-1.1*u),Math.min(1,m/Jn)*.5),h.calm>.9&&n.temp>.5?(s+=u,s>1.5&&c("steam")):s=0,h.calm>.6&&m>4.2&&c("whirlpool"),h.storm>.6&&n.spout>.6&&c("waterspout"),h.frost>.8&&n.ice>.9&&c("frost"),h.frost>.6&&n.ice>.8&&Math.abs(n.gust)>4.2&&c("blizzard"),h.fire>.9&&n.temp>.9&&c("flambe"),h.fire>.6&&n.spout>.6&&c("firewhirl")},n.report=()=>({weather:n.weather,temperature:+n.temp.toFixed(2),ice:+n.ice.toFixed(2),spin:+n.spin.toFixed(2),gust:+n.gust.toFixed(2),funnel:+n.funnel.toFixed(3),spout:+n.spout.toFixed(2),charge:+Math.max(0,n.charge).toFixed(2),strikes:n.strikes,struck:n.lastStrike,waves:+n.wave.toFixed(2)}),n}function zt(e,o=6){let n=[],r=a=>e[Math.max(0,Math.min(e.length-1,a))],t=e[0].length;for(let a=0;a<e.length-1;a++){let i=r(a-1),s=r(a),c=r(a+1),f=r(a+2);for(let u=0;u<o;u++){let h=u/o,m=h*h,l=m*h,d=new Array(t);for(let v=0;v<t;v++)d[v]=.5*(2*s[v]+(c[v]-i[v])*h+(2*i[v]-5*s[v]+4*c[v]-f[v])*m+(3*s[v]-i[v]-3*c[v]+f[v])*l);n.push(d)}}return n.push(e[e.length-1]),n}function Oe(e,o=40,n={}){let r={position:{data:e instanceof Float32Array?e:new Float32Array(e)},normal:{data:rn(e,o)}};for(let[t,a]of Object.entries(n))r[t]=a&&a.data?a:{data:a};return new ue({attributes:r})}function oo(e=24,o=64,n=1){let r=[],t=(a,i)=>{let s=Math.pow(a/e,n),c=i/o*Math.PI*2;return[Math.sin(c)*s,0,Math.cos(c)*s]};for(let a=0;a<e;a++)for(let i=0;i<o;i++){let s=t(a,i),c=t(a,i+1),f=t(a+1,i+1),u=t(a+1,i);a>0&&r.push(...s,...c,...f),r.push(...s,...f,...u)}return r}function ro(e=24,o=16){let n=[],r=(t,a)=>{let i=a/o*Math.PI*2;return[Math.cos(i),t/e,Math.sin(i)]};for(let t=0;t<e;t++)for(let a=0;a<o;a++)n.push(...r(t,a),...r(t+1,a),...r(t+1,a+1),...r(t,a),...r(t+1,a+1),...r(t,a+1));return n}var io=`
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
`,xn=`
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
`;var ao=`
float fresnel(vec3 N, vec3 V, float f0) { float c = 1.0 - clamp(dot(N, V), 0.0, 1.0), c2 = c * c; return f0 + (1.0 - f0) * c2 * c2 * c; }
`;var yn=.07,yt=`
uniform float uTime;
uniform vec3 uKeyDir; uniform vec3 uKey;          // the lamp: towards it, and its light
uniform vec3 uBackDir; uniform vec3 uBack;        // the light behind the glass, which the tea glows in
uniform vec3 uAmbient;
uniform vec4 uFlash; uniform vec3 uFlashPos;      // lightning: colour × strength, and where it is
uniform vec3 uFireLight;                          // the flambé, as a lamp just above the tea
uniform vec4 uWeather;                            // how much storm, frost, fire, calm
uniform vec4 uTea;                                // ice, depth of the whirlpool, how far the tea has turned, cracks
uniform float uLevel;                             // where the surface of the tea stands
${io}
${ao}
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
`,so=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vL;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = mat3(modelMatrix) * normal; vL = position;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`,tt=`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
${yt}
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
`,co=`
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
`,lo=`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 cameraPosition;
${yt}
${xn}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float R0 = length(vW.xz), nv = clamp(dot(N, V), 0.0, 1.0);
  float chord = 2.0 * R0 * nv;                                           // how much tea the eye looks through here
  // a whirlpool has air down its middle: where the line of sight crosses it there is less tea, and it shows
  vec3 d = -V; float l2 = max(dot(d.xz, d.xz), 1e-4), tc = -dot(vW.xz, d.xz) / l2;
  float near = length(vW.xz + d.xz * tc), below = uLevel - (vW.y + d.y * tc), edge = 0.0, hollow = 0.0;
  if (uTea.y > 0.002 && below > 0.0 && below < uTea.y) {
    float rf = ${yn.toFixed(3)} * sqrt(uTea.y / below - 1.0);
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
`,uo=`
in vec3 position;                     // a disc of radius 1 lying in xz
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform sampler2D tWater; uniform vec2 uWaterTexel;
uniform vec4 uTea; uniform float uLevel; uniform float uRadius;
out vec3 vW; out vec3 vN; out vec2 vUv;
${gn}
void main() {
  vec2 uv = position.xz * 0.49 + 0.5;
  float r = length(position.xz) * uRadius, r2 = r * r, c2 = ${(yn*yn).toFixed(5)}, D = uTea.y, wet = 1.0 - uTea.x;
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
`,fo=`
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform sampler2D tWater; uniform float uRadius;
${yt}
${xn}
${gn}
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
`,wn=`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
uniform float uSide;                  // 1: the near wall, 0.45: the far wall, seen through the near one
${yt}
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
`,ho=`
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
`,po=`
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
${yt}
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
`;var ot=-.024,nt=zt([[.245,0],[.268,.03],[.302,.11],[.318,.22],[.304,.34],[.264,.47],[.234,.57],[.238,.66],[.262,.8],[.296,.93],[.312,1]],6),wt=.016,Ge=.06;function bt(e){for(let o=0;o<nt.length-1;o++){let n=nt[o],r=nt[o+1];if(e<=r[1])return n[0]+(r[0]-n[0])*Math.max(0,(e-n[1])/Math.max(1e-6,r[1]-n[1]))}return nt[nt.length-1][0]}var Ne=bt(oe)-wt-.002;function wr(){let e=[];for(let o=0;o<=40;o++){let n=1-(1-Ge)*(o/40);e.push([bt(n)-wt,n])}return dt([[0,0],[.2,0],...nt,[.307,1.006],[.3,1.004],...e,[.16,Ge-.004],[0,Ge-.004]],120)}function br(){let e=[[0,Ge],[.15,Ge]];for(let o=0;o<=36;o++){let n=Ge+.004+(oe-Ge-.004)*(o/36);e.push([bt(n)-wt-.003,n])}return e[e.length-1][1]=oe,dt(e,96)}function _r(){let e=zt([[.27,ot],[.31,-.016],[.45,.006],[.6,.034],[.628,.046]],5),o=zt([[.622,.058],[.6,.05],[.45,.022],[.32,.004],[.27,0]],5);return dt([[0,ot],...e,[.633,.054],...o,[0,0]],96)}function Mr(){let e=nn(Zt(1,3),.085,.014,.125),o=on(Qt(1,1,14,{top:1.7}),Math.PI/2);for(let n=0;n<o.length;n+=3)o[n]*=.013,o[n+1]*=.0065,o[n+2]=.1+(o[n+2]+.5)*1.14;return[...e,...o]}function mo(e){let o=new ne,n=(N,T={},{uniforms:C={},...I}={})=>fe({vertex:so,fragment:N,uniforms:{...e,...C},defines:T,...I}),r=new ne(Oe(Jt(12,6),0),n(tt,{WALL:1}));r.position=[0,1.4,-3.4];let t=new ne(Oe(tn(en(9,9),0,ot,0),0),n(tt,{TABLE:1})),a=new ne(Oe(_r(),50),n(tt,{SAUCER:1})),i=Oe(Yt(.085,.085,.085),0),s=n(tt,{SUGAR:1}),c=[[.43,.066,.2,.5],[.475,.071,.07,-.25]].map(([N,T,C,I])=>{let x=new ne(i,s);return x.position=[N,T,C],x.rotation=[.06,I,.03],x}),f=new ne(Oe(Mr(),60),n(tt,{SPOON:1}));f.quaternion=Pe.create();let u=new ne(Oe(br(),60),fe({vertex:co,fragment:lo,uniforms:e})),h=new ne(new ue({attributes:{position:{data:new Float32Array(oo(34,96,.8))}}}),fe({vertex:uo,fragment:fo,uniforms:e,cull:"none"})),m=Oe(wr(),55),l=new ne(m,n(wn,{},{uniforms:{uSide:{value:.45}},blend:"alpha",depthWrite:!1,cull:"front"})),d=new ne(m,n(wn,{},{uniforms:{uSide:{value:1}},blend:"alpha",depthWrite:!1,cull:"back"}));l.order=1,d.order=40;let v={value:[oe,1.6,0,1]},g=new ue({attributes:{position:{data:new Float32Array(ro(30,20))}}}),y=N=>{let T=new ne(g,fe({vertex:ho,fragment:po,uniforms:{...e,uColumn:v},defines:N,blend:"add",depthWrite:!1,cull:"none"}));return T.order=8,T.visible=!1,T},w=y({}),b=y({FIRE:1});o.add(r,t,a,...c,u,h,f,l,w,b,d);let F=[0,0,0],A=[0,0,0];function _(N,T=1){let C=Math.cos(N),I=Math.sin(N),x=[-C*.1*T,.14,-I*.1*T],P=[C*(bt(1)-wt-.012),1,I*(bt(1)-wt-.012)];A[0]=P[0]-x[0],A[1]=P[1]-x[1],A[2]=P[2]-x[2];let V=Math.hypot(A[0],A[1],A[2]);Pe.look(f.quaternion,A,[C,.2,I]),f.position=x;for(let R=0;R<3;R++)F[R]=x[R]+A[R]/V*1.24;return F}return _(-.35),{root:o,spoon:f,placeSpoon:_,column:v,spout:w,whirl:b,tea:u,surface:h}}var Er=`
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
`,Sr=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],Ar=e=>e*(2-e),vo=(e,o,n)=>{o[n]=e[0],o[n+1]=e[1],o[n+2]=e[2],o[n+3]=e[3]??1};function Fe({max:e=256,look:o="glow",blend:n="alpha",sort:r=!1,order:t=0,fade:a=[.1,.5],stretch:i=.05,key:s=[1,1,1],ambient:c=[.5,.5,.5],keyDir:f=[.4,.8,.4],shape:u=[2.2,.7,1.6],screen:h=!1,force:m=null}={}){let l={max:e,count:0,force:m,p:new Float32Array(e*3),v:new Float32Array(e*3),age:new Float32Array(e),life:new Float32Array(e),size:new Float32Array(e*2),rot:new Float32Array(e),spin:new Float32Array(e),drag:new Float32Array(e),gravity:new Float32Array(e),c0:new Float32Array(e*4),c1:new Float32Array(e*4),seed:new Float32Array(e)},d=new Float32Array(e*4),v=new Float32Array(e*4),g=new Float32Array(e*4),y=new Float32Array(e*3),w=new ue({attributes:{position:{data:new Float32Array(Sr)},aPos:{data:d,size:4,instanced:!0,dynamic:!0},aColor:{data:v,size:4,instanced:!0,dynamic:!0},aMisc:{data:g,size:4,instanced:!0,dynamic:!0},aVel:{data:y,size:3,instanced:!0,dynamic:!0}},instances:0}),b={uFade:{value:a},uStretch:{value:i},uKeyDir:{value:f},uKey:{value:s},uAmbient:{value:c},uShape:{value:u},uFlash:{value:[0,0,0,1]},uFlashColor:{value:[0,0,0]}},F={[o==="puff"?"PUFF":o==="streak"?"STREAK":"GLOW"]:1};n==="add"&&(F.ADD=1),h&&(F.SCREEN=1);let A=fe({vertex:Er,fragment:Tr,uniforms:b,defines:F,blend:n==="add"?"add":"alpha",depthWrite:!1,cull:"none"}),_=new ne(w,A);_.order=t;let N=new Uint32Array(e),T=new Float32Array(e),C=625341585,I=()=>(C^=C<<13,C^=C>>>17,C^=C<<5,(C>>>0)/4294967296);function x(P){let V=--l.count;if(P!==V){for(let[R,z]of[[l.p,3],[l.v,3],[l.size,2],[l.c0,4],[l.c1,4]])for(let O=0;O<z;O++)R[P*z+O]=R[V*z+O];for(let R of[l.age,l.life,l.rot,l.spin,l.drag,l.gravity,l.seed])R[P]=R[V]}}return{node:_,geometry:w,material:A,uniforms:b,state:l,get count(){return l.count},emit({position:P,velocity:V=[0,0,0],life:R=1,size:z=.1,color:O=[1,1,1,1],colorEnd:Y=null,rotation:de=null,spin:Q=0,drag:U=0,gravity:$=0,age:H=0}){if(l.count>=e)return!1;let k=l.count++;return l.p[k*3]=P[0],l.p[k*3+1]=P[1],l.p[k*3+2]=P[2],l.v[k*3]=V[0],l.v[k*3+1]=V[1],l.v[k*3+2]=V[2],l.age[k]=H,l.life[k]=R,typeof z=="number"?(l.size[k*2]=z,l.size[k*2+1]=z):(l.size[k*2]=z[0],l.size[k*2+1]=z[1]),vo(O,l.c0,k*4),vo(Y||O,l.c1,k*4),l.seed[k]=I(),l.rot[k]=de??l.seed[k]*6.2832,l.spin[k]=Q,l.drag[k]=U,l.gravity[k]=$,!0},update(P,V=null){for(let z=0;z<l.count;z++){if(l.age[z]+=P,l.age[z]>=l.life[z]){x(z),z--;continue}let O=z*3;if(l.force&&l.force(z,l,P),l.drag[z]){let Y=Math.exp(-l.drag[z]*P);l.v[O]*=Y,l.v[O+1]*=Y,l.v[O+2]*=Y}l.v[O+1]-=l.gravity[z]*P,l.p[O]+=l.v[O]*P,l.p[O+1]+=l.v[O+1]*P,l.p[O+2]+=l.v[O+2]*P,l.rot[z]+=l.spin[z]*P}let R=l.count;for(let z=0;z<R;z++)N[z]=z;if(r&&V&&R>1){let z=V.view;for(let O=0;O<R;O++)T[O]=z[2]*l.p[O*3]+z[6]*l.p[O*3+1]+z[10]*l.p[O*3+2]+z[14];N.subarray(0,R).sort((O,Y)=>T[O]-T[Y])}for(let z=0;z<R;z++){let O=N[z],Y=l.age[O]/l.life[O],de=Ar(Y),Q=z*4,U=O*4;d[Q]=l.p[O*3],d[Q+1]=l.p[O*3+1],d[Q+2]=l.p[O*3+2],d[Q+3]=l.size[O*2]+(l.size[O*2+1]-l.size[O*2])*de,v[Q]=l.c0[U]+(l.c1[U]-l.c0[U])*Y,v[Q+1]=l.c0[U+1]+(l.c1[U+1]-l.c0[U+1])*Y,v[Q+2]=l.c0[U+2]+(l.c1[U+2]-l.c0[U+2])*Y,v[Q+3]=l.c0[U+3]+(l.c1[U+3]-l.c0[U+3])*Y,g[Q]=l.rot[O],g[Q+1]=Y,g[Q+2]=l.seed[O],g[Q+3]=0,y[z*3]=l.v[O*3],y[z*3+1]=l.v[O*3+1],y[z*3+2]=l.v[O*3+2]}w.instances=R,w.touch("aPos"),w.touch("aColor"),w.touch("aMisc"),w.touch("aVel")},clear(){l.count=0,w.instances=0},dispose(){w.dispose()}}}function Nr(e,o,n=Math.random,{jag:r=.22,detail:t=5,branches:a=3,fork:i=.45}={}){let s=[],c=(f,u,h,m,l,d,v,g)=>{let y=[f,u];for(let b=0;b<m;b++){let F=[y[0]];for(let A=0;A<y.length-1;A++){let _=y[A],N=y[A+1],T=[N[0]-_[0],N[1]-_[1],N[2]-_[2]],C=Math.hypot(T[0],T[1],T[2])||1,I=Math.abs(T[1])<.9*C?[0,1,0]:[1,0,0],x=[T[1]*I[2]-T[2]*I[1],T[2]*I[0]-T[0]*I[2],T[0]*I[1]-T[1]*I[0]],P=Math.hypot(x[0],x[1],x[2])||1;x=[x[0]/P,x[1]/P,x[2]/P];let V=[(T[1]*x[2]-T[2]*x[1])/C,(T[2]*x[0]-T[0]*x[2])/C,(T[0]*x[1]-T[1]*x[0])/C],R=n()*6.2832,z=(n()*2-1)*C*l,O=Math.cos(R)*z,Y=Math.sin(R)*z;F.push([(_[0]+N[0])/2+x[0]*O+V[0]*Y,(_[1]+N[1])/2+x[1]*O+V[1]*Y,(_[2]+N[2])/2+x[2]*O+V[2]*Y],N)}y=F,l*=.62}let w=y.length-1;for(let b=0;b<w;b++)s.push(y[b][0],y[b][1],y[b][2],y[b+1][0],y[b+1][1],y[b+1][2],h,d+(v-d)*(b/w));for(let b=0;b<g;b++){let F=1+Math.floor((.12+n()*.6)*(w-1)),A=y[F],_=[u[0]-f[0],u[1]-f[1],u[2]-f[2]],N=Math.hypot(_[0],_[1],_[2])*i*(.5+n()*.5)*(1-F/w+.25),T=Math.hypot(_[0],_[1],_[2])||1,C=[_[0]+(n()-.5)*1.4*T,_[1]+(n()-.5)*.5*T,_[2]+(n()-.5)*1.4*T],I=Math.hypot(C[0],C[1],C[2])||1,x=[A[0]+C[0]/I*N,A[1]+C[1]/I*N,A[2]+C[2]/I*N],P=d+(v-d)*(F/w);c(A,x,h*.5,Math.max(2,m-2),l*2.2,P,Math.min(1,P+.35),h>.6&&n()<.5?1:0)}};return c(e,o,1,t,r,0,1,a),new Float32Array(s)}var Fr=`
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
`,kr=`
in vec3 vS; in float vI; out vec4 o;
uniform vec3 uColor; uniform vec3 uCore;
void main() {
  float cap = max(abs(vS.y) - vS.z, 0.0), r2 = vS.x * vS.x + cap * cap;
  o = vec4((uCore * exp(-r2 * 60.0) + uColor * exp(-r2 * 5.0) * 0.35) * vI, 1.0);
}
`;function go({max:e=512,color:o=[3,5,14],core:n=[18,20,26],width:r=.03,order:t=10}={}){let a=new Float32Array(e*4),i=new Float32Array(e*4),s=new ue({attributes:{position:{data:new Float32Array([-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0])},aA:{data:a,size:4,instanced:!0,dynamic:!0},aB:{data:i,size:4,instanced:!0,dynamic:!0}},instances:0}),c={uColor:{value:o},uCore:{value:n},uWidth:{value:r}},f=new ne(s,fe({vertex:Fr,fragment:kr,uniforms:c,blend:"add",depthWrite:!1,cull:"none"}));f.order=t;let u=[],h=0;return{node:f,geometry:s,uniforms:c,get flash(){return h},get count(){return u.length},strike(m,l,{random:d=Math.random,life:v=.34,power:g=1,width:y=1,...w}={}){let b=Nr(m,l,d,w);return u.push({pieces:b,age:0,life:v,power:g,width:y,seed:d()*100}),b},update(m){let l=0;h=0;for(let d=u.length-1;d>=0;d--){let v=u[d];if(v.age+=m,v.age>=v.life){u.splice(d,1);continue}let g=v.age/v.life,y=Math.exp(-g*7)+.55*Math.exp(-Math.pow((g-.32)*14,2))+.35*Math.exp(-Math.pow((g-.58)*14,2)),w=.8+.2*Math.sin(v.seed+v.age*190),b=v.power*y*w,F=v.age/.03;h=Math.max(h,b);for(let A=0;A<v.pieces.length&&l<e;A+=8){let _=v.pieces;_[A+7]>F||(a[l*4]=_[A],a[l*4+1]=_[A+1],a[l*4+2]=_[A+2],a[l*4+3]=_[A+6]*v.width,i[l*4]=_[A+3],i[l*4+1]=_[A+4],i[l*4+2]=_[A+5],i[l*4+3]=b*(.35+.65*_[A+6]),l++)}}s.instances=l,s.touch("aA"),s.touch("aB")},clear(){u.length=0,s.instances=0,h=0},dispose(){s.dispose()}}}var Cr=`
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
`;function xo({max:e=16,speed:o=1,spirit:n=0,power:r=1,order:t=9}={}){let a=new Float32Array(e*4),i=new Float32Array(e*4),s=new ue({attributes:{position:{data:new Float32Array([-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0])},aFoot:{data:a,size:4,instanced:!0,dynamic:!0},aShape:{data:i,size:4,instanced:!0,dynamic:!0}},instances:0}),c={uTime:{value:0},uLook:{value:[o,n,r]}},f=new ne(s,fe({vertex:Cr,fragment:Rr,uniforms:c,blend:"add",depthWrite:!1,cull:"none"}));return f.order=t,{node:f,geometry:s,uniforms:c,max:e,set(u,{position:h,width:m=.2,height:l=.8,seed:d=u*.618%1,lean:v=[0,0]}){a.set([h[0],h[1],h[2],m],u*4),i.set([l,d,v[0],v[1]],u*4),s.touch("aFoot"),s.touch("aShape")},get count(){return s.instances},set count(u){s.instances=Math.max(0,Math.min(e,u|0))},update(u){c.uTime.value+=u},dispose(){s.dispose()}}}function yo(e,o,{quality:n}){let r=n==="high",t=r?1:.6,a=new ne,i=et(99),s=U=>{let $=i()*6.2832,H=Math.sqrt(i())*U;return[Math.cos($)*H,Math.sin($)*H]},c=e.uKeyDir.value,f=(U,$=0)=>(H,k,Z)=>{let p=H*3,S=k.p[p],L=k.p[p+2],D=Math.hypot(S,L)+1e-4,B=o.gust*U/(1+D*D*3),q=Math.abs(B)*$*Math.max(0,D-.38);k.v[p]+=(-L*B-k.v[p]*.6-S/D*q)*Z*2.2,k.v[p+2]+=(S*B-k.v[p+2]*.6-L/D*q)*Z*2.2,$&&(k.v[p+1]+=Math.abs(o.gust)*.045*Z*(.9-k.p[p+1]))},u=(U,$,H)=>{let k=Math.min(1,Math.abs(o.gust)/4);if(k<.02)return;let Z=U*3,p=$.p[Z],S=$.p[Z+2],L=Math.hypot(p,S)+1e-4,D=$.seed[U],B=o.gust*.2*(.6+.4*D),q=(.42+D*.75-L)*2,j=Math.min(1,3.5*H)*k;$.v[Z]+=(-S/L*B+p/L*q-$.v[Z])*j,$.v[Z+2]+=(p/L*B+S/L*q-$.v[Z+2])*j,$.v[Z+1]+=((.15+D*7.3%1*1.5-$.p[Z+1])*.8-$.v[Z+1])*j*.5},h=Fe({max:110,look:"puff",sort:!0,order:14,fade:[.25,.65],key:[.85,.74,.6],ambient:[.1,.09,.1],keyDir:c,shape:[1.7,.95,1.1],force:f(1.4)}),m=Fe({max:70,look:"puff",sort:!0,order:16,fade:[.3,.35],key:[.42,.44,.5],ambient:[.1,.11,.15],keyDir:c,shape:[1.5,.75,.5],force:f(.5)}),l=Fe({max:Math.round(420*t),look:"streak",order:18,fade:[.05,.05],stretch:.03,force:f(.35)}),d=Fe({max:260,look:"streak",order:19,fade:[.02,.5],stretch:.025}),v=Fe({max:320,look:"streak",blend:"add",order:22,fade:[.02,.6],stretch:.035,force:f(1.8)}),g=Fe({max:Math.round(520*t),look:"glow",order:20,fade:[.1,.1],force:u}),y=Fe({max:60,look:"puff",sort:!0,order:13,fade:[.35,.5],key:[.4,.5,.62],ambient:[.16,.2,.26],keyDir:c,shape:[1.3,.8,.4],force:f(.8)}),w=Fe({max:60,look:"puff",sort:!0,order:15,fade:[.25,.6],key:[.5,.3,.16],ambient:[.08,.06,.05],keyDir:c,shape:[1.9,.9,1.4],force:f(1.2)}),b=go({max:420,color:[3,5.5,15],core:[20,22,28],width:.034,order:24}),F=xo({max:9,speed:1.25,spirit:.6,power:0,order:21}),A=[h,m,l,d,v,g,y,w];a.add(y.node,h.node,w.node,m.node,l.node,d.node,g.node,F.node,v.node,b.node);let _=0,N=0,T=0,C=0,I=0,x=0,P=0,V=0,R=[0,1.4,0],z=(U,$,H,k)=>{for(U+=$*H;U>=1;)U-=1,k();return U};function O(U,$,H){let k=o.mix.fire>.5,Z=H<.5?i()<.5*t?1:0:Math.round(7*H*t);for(let p=0;p<Z;p++){let S=i()*6.2832,L=(.15+i()*.5)*Math.sqrt(H),D=(.7+i()*1.1)*Math.sqrt(H);d.emit({position:[U,oe+.01,$],velocity:[Math.cos(S)*L,D,Math.sin(S)*L],life:.3+i()*.3,size:.007+i()*.005,color:k?[2.4,.9,.25,.9]:[.95,.5,.3,.75],gravity:5.5})}}function Y(U,$){let H=U.hit==="spoon"?$:U.to,k=et(U.seed);b.strike(U.from,H,{random:k,branches:3,jag:.2,detail:5,life:.42,fork:.5}),k()<.45&&b.strike(U.from,[U.from[0]+(k()-.5)*.9,We+.08+k()*.12,U.from[2]+(k()-.5)*.9],{random:k,branches:1,detail:4,life:.22,power:.5,width:.7}),R=[(U.from[0]+H[0])/2,(U.from[1]+H[1])/2+.15,(U.from[2]+H[2])/2];for(let Z=0;Z<46*t;Z++){let p=i()*6.2832,S=i()*2.4-.4,L=.5+i()*2.2;v.emit({position:H,velocity:[Math.cos(p)*L,S,Math.sin(p)*L],life:.2+i()*.45,size:.006+i()*.006,color:[5,7,14,1],colorEnd:[1.5,2.5,8,1],gravity:3.2,drag:2.4})}if(U.hit!=="spoon")for(let Z=0;Z<9;Z++){let[p,S]=s(.07);h.emit({position:[H[0]+p,oe+.03,H[2]+S],velocity:[p*3,.5+i()*.5,S*3],life:1+i()*.8,size:[.04,.2],color:[1,1,1,.3],colorEnd:[1,1,1,0],drag:1.6,gravity:-.1})}return H}function de(U,$){for(let H=0;H<16;H++){let k=i()*6.2832,Z=.2+i()*.5;d.emit({position:[U,oe+.01,$],velocity:[Math.cos(k)*Z,.5+i()*.9,Math.sin(k)*Z],life:.35+i()*.3,size:.006+i()*.006,color:[.85,.93,1,.9],gravity:5})}}function Q(U,$){let H=o.mix,k=1-o.ice,Z=o.t;N=z(N,16*o.temp*k*(1-H.fire)*(.5+.5*t),U,()=>{let[M,W]=s(Ne*.8);h.emit({position:[M,oe+.02-o.funnel*.3,W],velocity:[M*.25,.2+i()*.22+H.storm*.25,W*.25],life:2.2+i()*1.4,size:[.035,.17+i()*.09],color:[1,1,1,.1+.06*i()],colorEnd:[1,1,1,0],drag:.5,gravity:-.05,spin:(i()-.5)*.8})}),T=z(T,9*H.storm*t+(H.storm>.3&&m.count<20?30:0),U,()=>{let[M,W]=s(.56),G=We+.1+i()*i()*.3-Math.hypot(M,W)*.12,J=.5+i()*.5;m.emit({position:[M,G,W],velocity:[-W*.12,0,M*.12],life:5+i()*3,size:[.17+i()*.08,.27+i()*.1],color:[.3*J,.33*J,.42*J,.5*Math.min(1,H.storm*1.4)],spin:(i()-.5)*.15})}),C=z(C,330*t*H.storm*H.storm,U,()=>{let[M,W]=s(.52),G=3.4+i()*.9,J=Math.hypot(M,W)<Ne*1.05;l.emit({position:[M,We+.02,W],velocity:[.12,-G,.04],life:(We-(J?oe:ot+.02+(Math.hypot(M,W)<.6?.03:0)))/G,size:.0045,color:[.75,.84,1,.42]})});let p=Math.min(1,Math.abs(o.gust)/5)*H.frost;I=z(I,(85+160*p)*t*H.frost,U,()=>{let[M,W]=s(1.25);g.emit({position:[M,p>.3&&i()<.6?.1+i()*1.8:2.35+i()*.2,W],velocity:[(i()-.5)*.12,-.3-i()*.2,(i()-.5)*.12],life:7,size:.006+i()*.007,color:[.92,.96,1,.9],drag:.2})}),x=z(x,7*H.frost,U,()=>{let M=i()*6.2832,W=.32+i()*.25;y.emit({position:[Math.cos(M)*W,.05+i()*.1,Math.sin(M)*W],velocity:[Math.cos(M)*.09,-.01,Math.sin(M)*.09],life:4.5+i()*2,size:[.1,.34],color:[.8,.88,1,.11],colorEnd:[.8,.88,1,0],drag:.25,spin:(i()-.5)*.2})});let S=g.state;for(let M=0;M<S.count;M++){let W=S.p[M*3+1],G=Math.hypot(S.p[M*3],S.p[M*3+2]);(W<ot+.01||G<Ne&&W<oe+.01||G<.62&&G>.33&&W<.035)&&(S.age[M]=S.life[M])}let L=H.fire*k,D=o.spout*H.fire,B=o.spin>=0?1:-1;F.count=L>.02?9:0,F.uniforms.uLook.value[2]=Math.min(1,L*1.3)*(.62-.3*D);for(let M=0;M<9;M++){let W=M===0?0:M<4?.09:.17,G=M*2.4+o.phase*.5,J=.85+.15*Math.sin(Z*(5+M)+M*2.1),K=Math.cos(G)*W*(1-D*.6),X=Math.sin(G)*W*(1-D*.6);F.set(M,{position:[K,oe+.005-o.funnel*.35*(1-W/.2),X],width:(.075+(M===0?.03:0))*(.6+.4*L),height:(M===0?.52:.4-W*.5)*L*J*(1+D*.9),seed:M*.137,lean:[-Math.sin(G)*B*D*.35-K*.8,Math.cos(G)*B*D*.35-X*.8]})}F.update(U),P=z(P,(34+60*D)*t*L,U,()=>{let[M,W]=s(Ne*.7);v.emit({position:[M,oe+.05+i()*.25,W],velocity:[M*1.2+(i()-.5)*.3,.5+i()*.9+D*.7,W*1.2+(i()-.5)*.3],life:.7+i()*1.1,size:.004+i()*.005,color:[7,2.6,.5,1],colorEnd:[2,.25,.02,1],gravity:-.35,drag:.8})}),V=z(V,7*L,U,()=>{let[M,W]=s(.1);w.emit({position:[M,oe+.45+i()*.2+D*.5,W],velocity:[M*.4,.3+i()*.2,W*.4],life:2.4+i()*1.2,size:[.06,.26+i()*.1],color:[.2,.15,.12,.3],colorEnd:[.12,.1,.1,0],drag:.4,gravity:-.05,spin:(i()-.5)*.6})}),_=z(_,70*t*o.spout*H.storm,U,()=>{let M=i()*6.2832,W=o.spin>=0?1:-1,G=oe-o.funnel*.5;d.emit({position:[Math.cos(M)*.06,G,Math.sin(M)*.06],velocity:[-Math.sin(M)*W*.9+Math.cos(M)*.3,.8+i()*1.2,Math.cos(M)*W*.9+Math.sin(M)*.3],life:.35+i()*.35,size:.006+i()*.004,color:[.8,.86,1,.7],gravity:4.5}),i()<.25&&h.emit({position:[Math.cos(M)*.05,G+.1+i()*.5,Math.sin(M)*.05],velocity:[-Math.sin(M)*W*.5,.6,Math.cos(M)*W*.5],life:1.2+i(),size:[.04,.16],color:[.85,.9,1,.16],colorEnd:[.85,.9,1,0],drag:.6,gravity:-.1})}),b.update(U);let q=b.flash,j=[.55*q,.7*q,1*q];for(let M of[h,m,y,w])M.uniforms.uFlash.value=[R[0],R[1],R[2],1.1],M.uniforms.uFlashColor.value=[j[0]*2.4,j[1]*2.4,j[2]*2.4];for(let M of A)M.update(U,$);return{flash:q,flashAt:R}}return{root:a,update:Q,drop:O,strike:Y,crack:de,bolts:b,flames:F,pools:A,dispose(){for(let U of A)U.dispose();b.dispose(),F.dispose()}}}var wo=e=>{let o=Math.hypot(e[0],e[1],e[2]);return[e[0]/o,e[1]/o,e[2]/o]},bo=[2.1,1.72,1.28],_o=[2.3,1.65,1.05],Mo=[.028,.025,.028],Pt={calm:[3.9,.62,.34],storm:[5,.82,.2],frost:[4.3,.68,.36],fire:[4.7,.78,.22]};function Eo({quality:e="high",seed:o=7}={}){let n=e==="high",r=no({seed:o}),t={uTime:{value:0},uKeyDir:{value:wo([-.5,.62,.6])},uKey:{value:bo.slice()},uBackDir:{value:wo([.55,.38,-.75])},uBack:{value:_o.slice()},uAmbient:{value:Mo.slice()},uFlash:{value:[0,0,0,0]},uFlashPos:{value:[0,1.4,0]},uFireLight:{value:[0,0,0]},uWeather:{value:[0,0,0,1]},uTea:{value:[0,0,0,0]},uLevel:{value:oe},uRadius:{value:Ne},tWater:{value:null},uWaterTexel:{value:[1/128,1/128]}},a=mo(t),i=yo(t,r,{quality:e}),s=new ne;s.add(a.root,i.root);let c=Xn({quality:e,background:[.006,.004,.005],threshold:1.05,knee:.7});c.look.bloom=.6,c.look.vignette=.75;let f=Qn({amount:.07,frequency:24}),u=Yn({decay:.18}),h=Zn(),m=[0,1.4,3.5],l=[0,.62,0],d={dist:Pt.calm[0]*1.1,look:Pt.calm[1],rise:Pt.calm[2]},v=null,g=null,y=a.placeSpoon(-.35),w=-.35,b=null,F=0,A=0;c.before=({renderer:T,dt:C})=>{v||(v=$n(T,{size:96,round:!0,speed:.48,damping:.992}),t.uWaterTexel.value=v.texel),v.damping=.992-.14*r.ice;let I=r.spin*Math.min(C,.05)/3;for(let x=0;x<3;x++)v.step(I);t.tWater.value=v.uniform.value};let _=(T,C,I,x)=>v?.drop(.5+T/Ne*.49,.5+C/Ne*.49,I,x);function N(T,C=1){T=Math.min(T,.05);let I=h.update(T);r.step(T*I),t.uTime.value+=T;let x=r.mix,P=Math.abs(r.spin);(P>.3||Math.abs(r.gust)>.3)&&(w+=(r.ice>.5?0:r.spin)*T),y=a.placeSpoon(w,1-.5*Math.min(1,P/6)),A+=T*P,A>.5&&r.ice<.5&&(A=0,_(Math.cos(w)*.13,Math.sin(w)*.13,.06,.06*Math.min(1,P/5)));for(let k of r.events.splice(0))k.type==="drop"?(_(k.x,k.z,.03+.022*k.size,-.42*Math.min(2.2,k.size)),i.drop(k.x,k.z,k.size)):k.type==="strike"?(k.at=i.strike(k,y),f.add(.55),u.fire(1),h.hold(.05),k.hit==="spoon"&&(_(Math.cos(w)*.1,Math.sin(w)*.1,.07,-.5),i.drop(Math.cos(w)*.1,Math.sin(w)*.1,1.2))):k.type==="crack"&&(i.crack(k.x,k.z),f.add(.12)),b?.(k);let V=i.update(T,g?.camera),R=1-.62*x.storm-.25*x.frost-.3*x.fire;for(let k=0;k<3;k++)t.uKey.value[k]=bo[k]*R*(1+(k===2?.35:k===0?-.2:0)*x.frost),t.uBack.value[k]=_o[k]*(1-.5*x.storm-.2*x.fire)*(1+(k===2?.5:k===0?-.25:0)*x.frost),t.uAmbient.value[k]=Mo[k]*(1+.6*x.frost)+[.004,.008,.02][k]*x.storm+[.012,.018,.03][k]*x.frost;let z=V.flash;t.uFlash.value=[.55*z*1.7,.7*z*1.7,1*z*1.7,z],t.uFlashPos.value=V.flashAt;let O=.8+.2*Math.sin(t.uTime.value*11.3)*Math.sin(t.uTime.value*7.1+1.3),Y=x.fire*(1-r.ice);t.uFireLight.value=[3.4*Y*O,1.35*Y*O,.32*Y*O],t.uWeather.value=[x.storm,x.frost,x.fire,x.calm],t.uTea.value=[r.ice,r.funnel,r.phase,r.cracks];let de=a.column.value;de[0]=oe-r.funnel*.92,de[1]=x.storm>x.fire?We+.1:oe+1.15,de[2]=r.spout,de[3]=r.spin>=0?1:-1,a.spout.visible=r.spout>.01&&x.storm>=x.fire,a.whirl.visible=r.spout>.01&&x.fire>x.storm,u.update(T);let Q=c.look;Q.flash=[.012*z,.018*z,.035*z],Q.aberration=u.value*.14,Q.exposure=1-.08*x.storm+.05*x.frost,Q.saturation=1-.12*x.frost+.05*x.fire,Q.shadows=[1-.1*x.storm-.06*x.frost+.04*x.fire,1-.02*x.storm,1+.14*x.storm+.1*x.frost-.06*x.fire],Q.lights=[1+.04*x.fire+.02*x.calm,1,1-.06*x.fire+.05*x.frost];let U=Pt[r.weather],$=Math.max(0,Math.min(1,(1.1-C)/.6));d.dist=xt(d.dist,U[0]*(1+.17*$),1.4,T),d.look=xt(d.look,U[1]+.04*$,1.4,T),d.rise=xt(d.rise,U[2],1.4,T);let H=.2*Math.sin(t.uTime.value*.16)+F*.5;if(m[0]=Math.sin(H)*Math.cos(d.rise)*d.dist,m[1]=d.look+Math.sin(d.rise)*d.dist,m[2]=Math.cos(H)*Math.cos(d.rise)*d.dist,l[1]=d.look,f.update(T),g){f.apply(g.camera,m,l);let k=g.camera.project([0,oe+.45,0]);Q.heat=[k[0]*.5+.5,k[1]*.5+.5,.2*(3.6/d.dist),Y*(1+r.spout)]}}return{root:s,sim:r,lens:c,U:t,world:a,weather:i,step:N,rig:d,get tip(){return y},get ripples(){return v},get scale(){return g?.effects?.scale??1},attach(T){g=T},listen(T){b=T},lean(T){F=xt(F,T,.2,1)},pointOnTea(T,C){if(!g)return null;let I=g.camera.toGround(T,C,oe);return I&&Math.hypot(I[0],I[2])<De*1.25?{x:I[0],z:I[2]}:null},dispose(){v?.dispose(),i.dispose()}}}function To({volume:e=.8,reverb:o=.3}={}){let n=null,r=null,t=null,a=!1,i=[];function s(m,l){let d=n.createBuffer(1,Math.ceil(n.sampleRate*m),n.sampleRate),v=d.getChannelData(0),g=0;for(let y=0;y<v.length;y++){let w=Math.random()*2-1;l?(g=(g+.02*w)/1.02,v[y]=g*3.5):v[y]=w}return d}function c(m=2.2){let l=n.createBuffer(2,Math.ceil(n.sampleRate*m),n.sampleRate);for(let d=0;d<2;d++){let v=l.getChannelData(d);for(let g=0;g<v.length;g++)v[g]=(Math.random()*2-1)*Math.pow(1-g/v.length,2.8)}return l}let f=(m,l)=>{if(!n.createStereoPanner)return m;let d=n.createStereoPanner();return d.pan.value=Math.max(-1,Math.min(1,l)),m.connect(d),d},u=(m,l)=>{if(m.connect(r),l>0){let d=n.createGain();d.gain.value=l,m.connect(d).connect(t)}};return{get ready(){return!!n},get muted(){return a},start(){if(n)return n.resume?.(),!0;let m=globalThis.AudioContext||globalThis.webkitAudioContext;if(!m)return!1;n=new m,r=n.createGain(),r.gain.value=a?0:e,r.connect(n.destination),t=n.createConvolver(),t.buffer=c();let l=n.createGain();l.gain.value=o,t.connect(l).connect(r);for(let d of i.splice(0))d();return!0},resume(){n?.resume?.()},suspend(){n?.suspend?.()},setMuted(m){a=!!m,r&&r.gain.setTargetAtTime(a?0:e,n.currentTime,.03)},tone(m,{dur:l=.6,type:d="sine",gain:v=.15,glideTo:g=0,wet:y=.4,delay:w=0,pan:b=0,attack:F=.01,lp:A=4e3}={}){if(!n||a)return;let _=n.currentTime+w,N=n.createOscillator(),T=n.createGain(),C=n.createBiquadFilter();N.type=d,N.frequency.setValueAtTime(m,_),g&&N.frequency.exponentialRampToValueAtTime(g,_+l),T.gain.setValueAtTime(0,_),T.gain.linearRampToValueAtTime(v,_+F),T.gain.exponentialRampToValueAtTime(1e-4,_+l),C.type="lowpass",C.frequency.value=A,N.connect(C).connect(T),u(f(T,b),y),N.start(_),N.stop(_+l+.05)},burst(m,{from:l=1200,to:d=80,gain:v=.5,pan:g=0,color:y="brown",filter:w="lowpass",q:b=.7,wet:F=.5,delay:A=0}={}){if(!n||a)return;let _=n.currentTime+A,N=n.createBufferSource(),T=n.createBiquadFilter(),C=n.createGain();N.buffer=s(m,y==="brown"),T.type=w,T.Q.value=b,T.frequency.setValueAtTime(l,_),T.frequency.exponentialRampToValueAtTime(Math.max(20,d),_+m),C.gain.setValueAtTime(v,_),C.gain.exponentialRampToValueAtTime(1e-4,_+m),N.connect(T).connect(C),u(f(C,g),F),N.start(_),N.stop(_+m)},bed({color:m="brown",filter:l="lowpass",freq:d=400,q:v=.7,gain:g=0,wet:y=.2}={}){let w=null,b=null,F=()=>{let A=n.createBufferSource();A.buffer=s(4,m==="brown"),A.loop=!0,w=n.createBiquadFilter(),w.type=l,w.frequency.value=d,w.Q.value=v,b=n.createGain(),b.gain.value=g,A.connect(w).connect(b),u(b,y),A.start()};return n?F():i.push(F),{set({gain:A,freq:_,q:N}={},T=.12){if(!b)return;let C=n.currentTime;A!==void 0&&b.gain.setTargetAtTime(Math.max(0,A),C,T),_!==void 0&&w.frequency.setTargetAtTime(Math.max(20,_),C,T),N!==void 0&&w.Q.setTargetAtTime(N,C,T)}}},drone({type:m="sawtooth",freq:l=110,gain:d=0,lp:v=800,wet:g=.1}={}){let y=null,w=null,b=null,F=()=>{y=n.createOscillator(),y.type=m,y.frequency.value=l,w=n.createBiquadFilter(),w.type="lowpass",w.frequency.value=v,b=n.createGain(),b.gain.value=d,y.connect(w).connect(b),u(b,g),y.start()};return n?F():i.push(F),{set({gain:A,freq:_,lp:N}={},T=.1){if(!b)return;let C=n.currentTime;A!==void 0&&b.gain.setTargetAtTime(Math.max(0,A),C,T),_!==void 0&&y.frequency.setTargetAtTime(Math.max(1,_),C,T),N!==void 0&&w.frequency.setTargetAtTime(Math.max(20,N),C,T)}}}}}function So(){let e=To({volume:.8,reverb:.32}),o=e.bed({color:"white",filter:"bandpass",freq:2800,q:.5,gain:0}),n=e.bed({color:"brown",filter:"bandpass",freq:420,q:1.2,gain:0,wet:.4}),r=e.bed({color:"brown",filter:"lowpass",freq:700,gain:0}),t=e.bed({color:"white",filter:"bandpass",freq:5200,q:2,gain:0,wet:.05}),a=0,i=0,s=[392,440,523,587,659,784,880,1047];return{start:()=>e.start(),setMuted:c=>e.setMuted(c),resume:()=>e.resume(),suspend:()=>e.suspend(),update(c,f){if(!e.ready)return;let u=c.mix,h=Math.abs(c.spin),m=Math.abs(c.gust),l=1-c.ice;if(o.set({gain:u.storm*u.storm*.11}),n.set({gain:.015+u.storm*.05+u.frost*(.03+m*.012)+c.spout*.1,freq:320+m*70+c.spout*500}),r.set({gain:u.fire*l*(.16+c.spout*.14),freq:500+c.spout*900}),t.set({gain:c.temp*l*.012+u.fire*l*.03}),i-=f,u.fire*l>.3&&i<=0&&(i=.04+Math.random()*.22,e.burst(.05,{from:3500,to:900,gain:.05+Math.random()*.08,color:"white",filter:"bandpass",q:3,pan:Math.random()-.5,wet:.2})),h>1&&c.ice<.5&&Math.abs(c.phase-a)>Math.PI){a=c.phase;let d=.5+Math.random()*.5;e.tone(2350*(.97+Math.random()*.06),{dur:.22,gain:.035*d,wet:.5,lp:9e3}),e.tone(3620,{dur:.14,gain:.014*d,wet:.5,lp:9e3})}},drop(c){c>=1&&(e.tone(820,{dur:.16,gain:.09,glideTo:1500,wet:.5}),e.burst(.12,{from:2400,to:600,gain:.08,color:"white",filter:"bandpass",q:1.5}))},strike(c){e.burst(.22,{from:7e3,to:1800,gain:.5,color:"white",filter:"highpass",wet:.6}),e.burst(2.6,{from:900,to:40,gain:.95,wet:.9,delay:.05}),e.burst(3.4,{from:240,to:30,gain:.5,wet:.9,delay:.5}),c==="spoon"&&e.tone(2350,{dur:1.1,gain:.08,wet:.8,lp:9e3})},crack(c){e.burst(.14,{from:6500,to:2200,gain:.3,color:"white",filter:"bandpass",q:2.5,wet:.5}),e.tone(1900-c*500,{dur:.35,gain:.07,glideTo:700,wet:.6,type:"triangle"})},weather(c){e.burst(1.1,{from:c==="frost"?5200:300,to:c==="frost"?900:1700,gain:.16,color:"white",filter:"bandpass",q:1.2,wet:.7}),e.tone({calm:294,storm:147,frost:587,fire:196}[c],{dur:1.6,gain:.07,type:"triangle",wet:.9,attack:.15})},seen(c){let f=s[Math.min(s.length-1,c-1)];e.tone(f,{dur:.9,gain:.09,wet:.9,type:"triangle"}),e.tone(f*1.5,{dur:1.1,gain:.06,delay:.1,wet:.9}),c>=8&&[523,659,784,1047,1319].forEach((u,h)=>e.tone(u,{dur:3,gain:.06,delay:.25+h*.12,wet:.95,attack:.2}))}}}function Ao(e){let o="",n=0,r=()=>lt().find(t=>t.component===e)??null;return{decide(t){let a=r();if(!a||a.read("status")!=="brewing")return null;let i=a.read("seen"),s=a.read("weather"),c=a.read("glass"),f,u=Ve.find(m=>Ae[m].some(l=>!i.includes(l)));u?s!==u?(a.act("setWeather",u),f=`read("seen") → ${i.length} of 8 → act("setWeather", "${u}")`):i.includes(Ae[u][0])?(a.act("stir",1,1),u==="frost"&&t-n>1.2&&(n=t,a.act("tap",.05,.02)),f=`read("glass") → spin ${Math.round(Math.abs(c.spin)+Math.abs(u==="frost"?c.gust:0))} → act("stir", 1) for ${Ae[u][1]}`):f=`read("glass") → waiting for ${Ae[u][0]} (temperature ${c.temperature})`:f='read("seen") → 8 of 8 → nothing left to do';let h=f.replace(/\d+(\.\d+)?/g,"#");return h===o?null:(o=h,f)}}}var He={title:"Storm in a Tea Glass",tag:"Four kinds of weather. One glass of tea.",story:"Pick the weather, then stir. Each weather has a second face that only shows when the tea is turning: there are eight things to meet in this glass.",start:"Pour the tea",howTouch:"Go round the glass with a thumb to stir. Tap the tea for a drop.",howMouse:"Drag round the glass to stir. Click the tea for a drop.",weather:{calm:"Calm",storm:"Storm",frost:"Frost",fire:"Fire"},icon:{calm:"☕",storm:"⛈",frost:"❄",fire:"🔥"},names:{steam:"Steam",whirlpool:"Whirlpool",thunder:"Thunderstorm",waterspout:"Waterspout",frost:"Hard frost",blizzard:"Blizzard",flambe:"Flambé",firewhirl:"Fire whirl"},hints:{calm:"Stir it. Hard.",storm:"Stir up the storm.",frost:"The tea is ice now: tap it, or stir the air.",fire:"Stir the flames.",done:"All eight. The glass is yours."},met:"met",almanac:"Almanac",sound:"Sound",quality:"Picture",high:"High",low:"Light",agent:"Let an agent brew",agentOn:"Agent is brewing",agentNote:"It only reads what the page declares readable and calls the four actions it declares.",loading:"Warming the glass"};function No(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let o=new URLSearchParams(location.search).get("q");if(o==="high"||o==="low")return o}catch{}return"high"}var Dt=()=>typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;function Fo(e){return e==="high"?Dt()?1.5:1.75:Dt()?1.1:1.25}function ko(e,o){let n=new URL(location.href);n.hash="",n.searchParams.set(e,o),location.href=n.toString()}function Co(e=800){Ht().length>e&&kn()}function Ro(e,o={}){globalThis.clarity={aiDiscover:lt,getAIAuditLog:Ht,clock:Me,game:()=>lt().find(n=>n.component===e)??null,...o}}var Lr=0,Lo=(e,o)=>({id:++Lr,kind:e,text:o,born:Date.now()});function zo(e,o,n){let r={turn:0,live:!1,x:0},t=null,a=0,i=0,s=-1,c=u=>{let h=e.getBoundingClientRect();return[(u.clientX-h.left)/h.width*2-1,-((u.clientY-h.top)/h.height*2-1),h.width/h.height]};e.addEventListener("pointerdown",u=>{s=u.pointerId,r.live=!0,i=0,a=performance.now(),t=null,r.turn=0;try{e.setPointerCapture(s)}catch{}}),e.addEventListener("pointermove",u=>{let[h,m,l]=c(u);if(r.x=h,!r.live||u.pointerId!==s)return;let d=o(),v=(h-d[0])*l,g=m-d[1],y=performance.now();if(Math.hypot(v,g)>.06){let w=Math.atan2(-g,v);if(t){let b=w-t.a;for(;b>Math.PI;)b-=2*Math.PI;for(;b<-Math.PI;)b+=2*Math.PI;let F=Math.max(.004,(y-t.t)/1e3);r.turn+=(b/F-r.turn)*.35,i+=Math.abs(b)}t={a:w,t:y}}});let f=u=>{if(u.pointerId===s){if(r.live&&i<.25&&performance.now()-a<350){let[h,m]=c(u);n(h,m)}r.live=!1,r.turn=0,t=null}};return e.addEventListener("pointerup",f),e.addEventListener("pointercancel",f),e.style.touchAction="none",r.settle=()=>{t&&performance.now()-t.t>140&&(r.turn*=.6)},r}function Po({children:e}={}){return ft(()=>{let o=le("title"),n=le(No()),r=le("calm"),t=le([]),a=le({weather:"calm",temperature:.62,ice:0,spin:0,gust:0,funnel:0,spout:0,charge:0,strikes:0,struck:"",waves:0}),i=le([]),s=le(!0),c=le(!1),f=le(Dt()),u=le(!1),h=le([]),m=Ye(()=>He),l=Ye(()=>t.get().length>=8?He.hints.done:He.hints[r.get()]),d=Ye(()=>Ve.map(E=>({id:E,name:He.weather[E],icon:He.icon[E],on:E===r.get(),rest:t.get().includes(Ae[E][0]),stirred:t.get().includes(Ae[E][1])}))),v=Ye(()=>t.get().map(E=>He.names[E])),g=Eo({quality:n.get()}),y=So(),w=Ao("TeaStorm"),b=[0,0],F=null,A=null,_=0,N=0;function T(){s.set(!s.get()),y.setMuted(!s.get())}function C(){u.set(!u.get()),h.set([])}function I(E){E!==n.get()&&ko("q",E)}function x(E,ee){i.set([Lo(E,ee),...i.get()].slice(0,3))}function P(){if(F){let E=F.camera.project([0,oe,0]);b[0]=E[0],b[1]=E[1]}return b}function V(E,ee){if(o.get()!=="brewing"||u.get())return;let pe=g.pointOnTea(E,ee);pe&&Q(pe.x,pe.z)}function R(E){E.type==="strike"?y.strike(E.hit):E.type==="drop"?y.drop(E.size):E.type==="crack"?y.crack(E.cracks):E.type==="weather"?y.weather(E.name):E.type==="seen"&&o.get()==="brewing"&&(y.seen(E.count),x("met",m.get().names[E.name]+"  ·  "+E.count+" / 8"),E.count===8&&x("done",m.get().hints.done))}function z(E){let ee=g.sim;if(o.get()==="title"&&(ee.seen.length=0),A&&(A.settle(),A.live&&!u.get()&&o.get()==="brewing"&&Math.abs(A.turn)>.8&&ee.stir(Math.max(-1,Math.min(1,A.turn/7)),.25),g.lean(A.live||f.get()?0:A.x)),u.get()&&o.get()==="brewing"&&(N=N+E,N>.25)){N=0;let pe=w.decide(Me.elapsed);pe&&h.set([{id:Math.random(),text:pe},...h.get()].slice(0,4)),Co()}g.step(E,F?F.camera.aspect:1),y.update(ee,E),i.get().length&&Date.now()-i.get()[i.get().length-1].born>3800&&i.set(i.get().slice(0,-1)),_=_+E,!(_<.1)&&(_=0,r.get()!==ee.weather&&r.set(ee.weather),a.set(ee.report()),o.get()==="brewing"&&ee.seen.length!==t.get().length&&t.set(ee.seen.slice()))}function O(){y.start(),g.sim.seen.length=0,t.set([]),o.set("brewing"),Me.paused&&Me.resume()}function Y(E){o.get()==="brewing"&&g.sim.setWeather(E)&&r.set(E)}function de(E,ee){o.get()==="brewing"&&g.sim.stir(E,ee===void 0?3:ee)}function Q(E,ee){o.get()==="brewing"&&g.sim.tap(E===void 0?0:E,ee===void 0?0:ee)}let U=vn({class:"tea-scene",root:g.root,dpr:Ye(()=>Fo(n.get())),camera:{fov:30,near:.3,far:40},effects:g.lens,onCreated:E=>{F=E,g.attach(E),A=zo(E.canvas,P,V),c.set(!0)}}),$=ce(()=>t.get().length),H=document.createElement("b");H.setAttribute("data-testid","met"),H.appendChild($);let k=ce(()=>"/ 8 "+m.get().met),Z=document.createElement("span");Z.appendChild(k);let p=document.createElement("div");p.className="tea-count",ie(()=>{Le(p,"title",m.get().almanac)}),p.appendChild(H),p.appendChild(Z);let S=document.createTextNode("🤖"),L=document.createElement("button");ie(()=>ze(L,"tea-chip"+(u.get()?" on":""))),L.setAttribute("data-testid","agent"),L.addEventListener("click",E=>{C()}),ie(()=>{Le(L,"title",m.get().agent)}),ie(()=>{Le(L,"aria-label",m.get().agent)}),L.appendChild(S);let D=ce(()=>s.get()?"🔊":"🔇"),B=document.createElement("button");B.className="tea-chip",B.addEventListener("click",E=>{T()}),ie(()=>{Le(B,"aria-label",m.get().sound)}),B.appendChild(D);let q=ce(()=>n.get()==="high"?"HQ":"LQ"),j=document.createElement("button");j.className="tea-chip text",j.addEventListener("click",E=>{I(n.get()==="high"?"low":"high")}),ie(()=>{Le(j,"title",m.get().quality)}),ie(()=>{Le(j,"aria-label",m.get().quality)}),j.appendChild(q);let M=document.createElement("div");M.className="tea-top",M.appendChild(L),M.appendChild(B),M.appendChild(j);let W=document.createElement("div");W.className="tea-hud",W.appendChild(p),W.appendChild(M);let G=At(()=>i.get(),E=>E?.id,(E,ee)=>{let pe=ce(()=>E.get().text),me=document.createElement("div");return ie(()=>ze(me,"tea-toast "+E.get().kind)),me.appendChild(pe),Qe(me)},i),J=document.createElement("div");J.className="tea-toasts",J.setAttribute("aria-live","polite"),J.appendChild(G);let K=Kt(()=>u.get()&&o.get()==="brewing",()=>{let E=ce(()=>"🤖 "+m.get().agentOn),ee=document.createElement("b");ee.appendChild(E);let pe=ce(()=>m.get().agentNote),me=document.createElement("p");me.appendChild(pe);let rt=At(()=>h.get(),be=>be?.id,(be,$e)=>{let he=ce(()=>be.get().text),it=document.createElement("li");return it.appendChild(he),Qe(it)},h),Te=document.createElement("ul");Te.appendChild(rt);let we=document.createElement("div");return we.className="tea-agent",we.appendChild(ee),we.appendChild(me),we.appendChild(Te),Qe(we)}),X=ce(()=>l.get()),ae=document.createElement("div");ae.className="tea-hint",ae.setAttribute("data-testid","hint"),ae.appendChild(X);let ve=At(()=>d.get(),E=>E?.id,(E,ee)=>{let pe=ce(()=>E.get().icon),me=document.createElement("i");me.appendChild(pe);let rt=ce(()=>E.get().name),Te=document.createElement("span");Te.appendChild(rt);let we=document.createElement("u");ie(()=>ze(we,E.get().rest?"met":""));let be=document.createElement("u");ie(()=>ze(be,E.get().stirred?"met":""));let $e=document.createElement("em");$e.appendChild(we),$e.appendChild(be);let he=document.createElement("button");return ie(()=>ze(he,"tea-weather "+E.get().id+(E.get().on?" on":""))),ie(()=>{Le(he,"data-testid","weather-"+E.get().id)}),he.addEventListener("click",it=>{Y(E.get().id)}),he.appendChild(me),he.appendChild(Te),he.appendChild($e),Qe(he)},d),Ke=document.createElement("div");Ke.className="tea-weathers",Ke.appendChild(ve);let re=document.createElement("div");re.className="tea-bar",re.appendChild(ae),re.appendChild(Ke);let Do=Kt(()=>o.get()==="title",()=>{let E=document.createTextNode("Clarity.js · @clarity-js/gl · made with the skill pack"),ee=document.createElement("div");ee.className="tea-kicker",ee.appendChild(E);let pe=ce(()=>m.get().title),me=document.createElement("h1");me.className="tea-title",me.appendChild(pe);let rt=ce(()=>m.get().tag),Te=document.createElement("p");Te.className="tea-tag",Te.appendChild(rt);let we=ce(()=>m.get().story),be=document.createElement("p");be.className="tea-story",be.appendChild(we);let $e=ce(()=>m.get().start),he=document.createElement("button");he.className="tea-cta",he.setAttribute("data-testid","start"),he.addEventListener("click",zr=>{O()}),he.appendChild($e);let it=ce(()=>f.get()?m.get().howTouch:m.get().howMouse),Ot=document.createElement("div");Ot.className="tea-how",Ot.appendChild(it);let ke=document.createElement("div");ke.className="tea-panel",ke.appendChild(ee),ke.appendChild(me),ke.appendChild(Te),ke.appendChild(be),ke.appendChild(he),ke.appendChild(Ot);let Ut=document.createElement("div");return Ut.className="tea-overlay",Ut.appendChild(ke),Qe(Ut)}),Wo=ce(()=>m.get().loading),Oo=document.createTextNode("…"),_t=document.createElement("div");ie(()=>ze(_t,"tea-loading"+(c.get()?" gone":""))),_t.appendChild(Wo),_t.appendChild(Oo);let Uo=document.createTextNode("Clarity.js · own renderer"),Wt=document.createElement("div");Wt.className="tea-credit",Wt.appendChild(Uo);let ye=document.createElement("div");return ie(()=>ze(ye,"tea is-"+r.get()+(o.get()==="brewing"?" is-brewing":""))),ye.appendChild(U),ye.appendChild(W),ye.appendChild(J),ye.appendChild(K),ye.appendChild(re),ye.appendChild(Do),ye.appendChild(_t),ye.appendChild(Wt),Vt(()=>{Ro("TeaStorm",{storm:g,sim:g.sim,scene:()=>F}),g.listen(E=>R(E)),hn(E=>z(E))}),ye.__clarity_ai__={component:"TeaStorm",readable:{status:()=>{let E=Se(o.get());return ge({type:"read",component:"TeaStorm",field:"status",value:E}),E},weather:()=>{let E=Se(r.get());return ge({type:"read",component:"TeaStorm",field:"weather",value:E}),E},seen:()=>{let E=Se(t.get());return ge({type:"read",component:"TeaStorm",field:"seen",value:E}),E},glass:()=>{let E=Se(a.get());return ge({type:"read",component:"TeaStorm",field:"glass",value:E}),E}},snapshot:()=>{let E={status:Se(o.get()),weather:Se(r.get()),seen:Se(t.get()),glass:Se(a.get())};return ge({type:"snapshot",component:"TeaStorm",value:E}),E},read(E){if(Object.prototype.hasOwnProperty.call(this.readable,E))return this.readable[E]();Cn("TeaStorm",E,"read")},actionable:{start:(...E)=>(ge({type:"act",component:"TeaStorm",action:"start",args:E}),ut(()=>O(...E))),setWeather:(...E)=>(ge({type:"act",component:"TeaStorm",action:"setWeather",args:E}),ut(()=>Y(...E))),stir:(...E)=>(ge({type:"act",component:"TeaStorm",action:"stir",args:E}),ut(()=>de(...E))),tap:(...E)=>(ge({type:"act",component:"TeaStorm",action:"tap",args:E}),ut(()=>Q(...E)))},act(E,...ee){if(Object.prototype.hasOwnProperty.call(this.actionable,E))return this.actionable[E](...ee);throw ge({type:"unknown_action",component:"TeaStorm",action:E}),new Error("[Clarity AI] Unknown action '"+E+"' on TeaStorm. Declared: start, setWeather, stir, tap")},batch(E){return E(this)},forbidden:[]},ye},"TeaStorm")}Nn(Po,document.getElementById("app"));
