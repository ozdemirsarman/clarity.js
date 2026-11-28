var ge=null,oe=null,bt=0,Wt=!1,Uo=1,je=new Set,Se=class{constructor(o=oe){this.id=Uo++,this.parent=o,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=o?o.ctx:null,this.onError=null,o&&(o.children??(o.children=new Set)).add(this)}disposeChildren(){if(this.children){let o=[...this.children];this.children=null;for(let n=o.length-1;n>=0;n--)o[n].dispose()}if(this.disposers){let o=this.disposers;this.disposers=null;for(let n=o.length-1;n>=0;n--)try{o[n]()}catch(r){console.error("[Clarity cleanup]",r)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function Ae(e,o,n){let r=oe,t=ge;oe=e,ge=o;try{return n()}finally{oe=r,ge=t}}function Bo(e,o){for(let n=o;n;n=n.parent)if(typeof n.onError=="function"){n.onError(e);return}throw e}function bn(e){ge&&!ge.disposed&&(e._subscribers.add(ge),ge._deps.add(e))}function _n(e){for(let o of[...e._subscribers])o._mark()}function Mn(){if(bt>0||Wt)return;Wt=!0;let e=null,o=0;try{for(;je.size>0;){if(++o>1e5)throw je.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let n=[...je].sort((r,t)=>r.id-t.id);je.clear();for(let r of n)if(!r.disposed)try{r._run()}catch(t){e??(e=t)}}}finally{Wt=!1}if(e)throw e}function Mt(e){for(let o of e._deps)o._subscribers.delete(e);e._deps.clear()}function ie(e){let o=e,n=new Set,r=()=>{n.size&&(_n(t),Mn())},t={get(){return bn(t),o},set(a){return Object.is(o,a)||(o=a,r()),a},notify(){_t++,r()},_notifyQuiet:r,update(a){return t.set(a(o))},peek(){return o},subscribe(a){let i=!0;return ne(()=>{let s=t.get();if(i){i=!1;return}et(()=>a(s))})},_type:"signal",_subscribers:n};return t}function ne(e){let o=new Se(oe);o._type="effect",o._fn=e,o._deps=new Set,o._cleanup=null,o._mark=()=>{o.disposed||je.add(o)},o._run=()=>{if(!o.disposed){if(o.disposeChildren(),o._cleanup){let t=o._cleanup;o._cleanup=null;try{t()}catch(a){console.error("[Clarity effect cleanup]",a)}}Mt(o);try{let t=Ae(o,o,e);typeof t=="function"&&(o._cleanup=t)}catch(t){Bo(t,o.parent)}}};let n=o.dispose.bind(o);o.dispose=()=>{if(!o.disposed&&(n(),je.delete(o),Mt(o),o._cleanup)){let t=o._cleanup;o._cleanup=null;try{t()}catch(a){console.error("[Clarity effect cleanup]",a)}}},o._run();let r=()=>o.dispose();return r._effect=o,r}function Ve(e){let o,r={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){r._dirty||(r._dirty=!0,_n(r))},get(){return bn(r),r._dirty&&(Mt(r),o=Ae(oe,r,e),r._dirty=!1),o},peek(){return r._dirty&&(Mt(r),o=Ae(oe,r,e),r._dirty=!1),o}};return r}function It(e){bt++;try{return e()}finally{bt--,bt===0&&Mn()}}function et(e){let o=ge;ge=null;try{return e()}finally{ge=o}}function Et(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var _t=0;function En(){return oe}function tt(e){return oe&&(oe.disposers??(oe.disposers=[])).push(e),e}function qt(e){oe&&(oe.mounts??(oe.mounts=[])).push(e)}function nt(e){if(!e||e.disposed)return;if(e.children)for(let n of[...e.children])nt(n);if(e.mounted)return;e.mounted=!0;let o=e.mounts;if(e.mounts=null,!!o)for(let n of o)try{let r=Ae(e,null,n);typeof r=="function"&&(e.disposers??(e.disposers=[])).push(r)}catch(r){console.error("[Clarity onMount]",r)}}var ze=new Set;function ot(){return[...ze].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function Tn(e,o,n={}){if(!o)throw new Error("[Clarity] mount: container element not found");o.innerHTML="";let r=new Se(null),t;try{t=Ae(r,null,()=>e(n))}catch(s){throw r.dispose(),s}if(!Nn(t))return r.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let a=t.nodeType===11?[...t.childNodes]:[t];o.appendChild(t);for(let s of a)s.__clarity_ai__&&ze.add(s);nt(r);for(let s of a)Io(s);let i=!1;return function(){if(!i){i=!0,r.dispose();for(let c of a)ze.delete(c),qo(c),c.parentNode&&c.parentNode.removeChild(c)}}}function Io(e){if(!e)return;let o=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let n of o)if(n.__clarity_ai__&&ze.add(n),typeof n.__clarity_mount__=="function"&&!n.__clarity_mounted__){n.__clarity_mounted__=!0;try{n.__clarity_mount__()}catch(r){console.error("[Clarity onMount]",r)}}}function qo(e){if(!e)return;let o=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let n of o)if(typeof n.__clarity_cleanup__=="function"&&!n.__clarity_cleaned__){n.__clarity_cleaned__=!0,ze.delete(n);try{n.__clarity_cleanup__()}catch(r){console.error("[Clarity onCleanup]",r)}}}var jo=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Vo=/^(javascript|vbscript|data):/i,Go=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function Ho(e,o){if(o==null||typeof o=="boolean"||!jo.has(String(e).toLowerCase()))return o;let n=String(o).replace(/[\u0000-\u0020]+/g,"");return Vo.test(n)&&!Go.test(n)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):o}var yn=null;function Sn(e){yn?yn._mounts.push(e):oe?qt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var jt=[],Ko=new Set,Ut=!1;function be(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(xn):Object.fromEntries(Object.entries(e).map(([o,n])=>[o,xn(n)])))}catch{return Object.freeze(e)}}function xn(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function de(e){let o=Object.freeze({...e,timestamp:Date.now()});return jt.push(o),Ko.forEach(n=>{try{n(o)}catch{}}),o}function rt(e){return It(()=>{let o=Ut;Ut=!0;try{return e()}finally{Ut=o}})}function Vt(){return[...jt]}function An(){jt.length=0}var Bt=class extends Error{constructor(o,n={}){super(o),this.name="ClarityAIForbiddenError",this.component=n.component,this.field=n.field,this.kind=n.kind}};function Cn(e,o,n="access"){throw de({type:"forbidden_"+n,component:e,field:o}),new Bt(`[Clarity AI] Forbidden: an agent attempted to ${n} '${o}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:o,kind:n})}var $o="http://www.w3.org/2000/svg",wn="http://www.w3.org/1999/xlink";function Nn(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function Pe(e){if(e==null||e===!1||e===!0)return null;if(Nn(e))return e;if(Array.isArray(e)){let o=document.createDocumentFragment();for(let n of e.flat(1/0)){let r=Pe(n);r&&o.appendChild(r)}return o}return document.createTextNode(String(e))}function Ge(...e){if(e.length===1)return e[0]??null;let o=document.createDocumentFragment();for(let n of e)n&&o.appendChild(n);return o}function Fn(e){let o=document.createComment(e),n=document.createComment("/"+e),r=document.createDocumentFragment();return r.appendChild(o),r.appendChild(n),{start:o,end:n,frag:r}}function Xo(e,o){let n=o.parentNode;if(!n)return;let r=e.nextSibling;for(;r&&r!==o;){let t=r.nextSibling;n.removeChild(r),r=t}}function Yo(e,o){e&&o.parentNode&&o.parentNode.insertBefore(e,o)}function kn(e){return!!(e&&e.isConnected)}function it(e,o){let n=new Se(oe);n.name=o;let r=Ae(n,null,e);return r&&typeof r=="object"&&r.nodeType===1&&(r.__clarity_owner__=n,r.__clarity_cleanup__=()=>n.dispose(),r.__clarity_mount__=()=>nt(n),r.__clarity_ai__&&((n.mounts??(n.mounts=[])).unshift(()=>{ze.add(r)}),(n.disposers??(n.disposers=[])).push(()=>{ze.delete(r)}))),r}function Qo(e,o,n="clarity:block"){let{start:r,end:t,frag:a}=Fn(n),i=oe,s=null,c,f=!0;return ne(()=>{let u=e();!f&&Object.is(u,c)||(f=!1,c=u,et(()=>{s&&(s.dispose(),s=null),Xo(r,t),s=new Se(i);let h=Pe(Ae(s,null,()=>o(u)));Yo(h,t),kn(t)&&nt(s)}))}),a}function Gt(e,o,n){return Qo(()=>!!e(),r=>r?o():n?n():null,"clarity:when")}function Tt(e,o,n,r){let{start:t,end:a,frag:i}=Fn("clarity:list"),s=new Se(oe),c=[],f=new Map,u=_t,h=m=>m.start??m.node,p=(m,g)=>{let x=a.parentNode;if(!x)return;if(!m.start){x.insertBefore(m.node,g);return}let w=m.start;for(;w;){let _=w.nextSibling;if(x.insertBefore(w,g),w===m.end)break;w=_}},l=m=>{m.owner.dispose();let g=a.parentNode;if(!m.start){m.node?.parentNode?.removeChild(m.node);return}let x=m.start;for(;x;){let w=x.nextSibling;if(x.parentNode?.removeChild(x),x===m.end)break;x=w}},d=(m,g,x)=>{let w={key:x,item:ie(m),index:ie(g),owner:new Se(s),pos:-1};r&&r._type==="signal"&&(w.item._source=r);let _=Pe(Ae(w.owner,null,()=>n(w.item,w.index)));if(_||(_=document.createTextNode("")),_.nodeType===11){w.start=document.createComment("row"),w.end=document.createComment("/row");let k=document.createDocumentFragment();k.appendChild(w.start),k.appendChild(_),k.appendChild(w.end),w.frag=k}else w.node=_;return w};return ne(()=>{let m=e();m==null?m=[]:Array.isArray(m)||(m=typeof m[Symbol.iterator]=="function"?Array.from(m):[]),et(()=>{c.forEach((M,F)=>{M.pos=F});let g=u!==_t,x=new Array(m.length),w=[];for(let M=0;M<m.length;M++){let F=m[M],T=o?o(F,M):F,R=f.get(T),W=R&&R.length?R.shift():null;W?(g&&Object.is(W.item.peek(),F)?W.item._notifyQuiet():W.item.set(F),W.index.set(M)):(W=d(F,M,T),w.push(W)),x[M]=W}for(let M of f.values())for(let F of M)l(F);let _=x.map(M=>M.pos>=0&&!w.includes(M)?M.pos:-1),k=Zo(_),A=a;for(let M=x.length-1;M>=0;M--){let F=x[M];F.frag?(a.parentNode?.insertBefore(F.frag,A),F.frag=null):k[M]||p(F,A),A=h(F)}c=x,u=_t,f=new Map;for(let M of c){let F=f.get(M.key);F?F.push(M):f.set(M.key,[M])}if(w.length&&kn(a))for(let M of w)nt(M.owner)})}),i}function Zo(e){let o=e.length,n=new Array(o).fill(!1),r=[],t=new Array(o).fill(-1);for(let i=0;i<o;i++){let s=e[i];if(s<0)continue;let c=0,f=r.length;for(;c<f;){let u=c+f>>1;e[r[u]]<s?c=u+1:f=u}c>0&&(t[i]=r[c-1]),r[c]=i}let a=r.length?r[r.length-1]:-1;for(;a>=0;)n[a]=!0,a=t[a];return n}function re(e){if(typeof e!="function")return Pe(e)??document.createTextNode("");let o=null,n=null,r=a=>{if(!n){n=a;return}let i=n[0],s=i.parentNode;if(s){let c=new Set(a);for(let f of a)s.insertBefore(f,i);for(let f of n)!c.has(f)&&f.parentNode===s&&s.removeChild(f)}n=a};if(ne(()=>{let a=e();if(a==null||typeof a!="object"){let c=a==null?"":String(a);if(o&&n&&n.length===1&&n[0]===o){o.data!==c&&(o.data=c);return}o=document.createTextNode(c),r([o]);return}let i=Pe(a),s=i?i.nodeType===11?[...i.childNodes]:[i]:[];s.length===0&&(s=[document.createTextNode("")]),o=null,r(s)}),n.length===1)return n[0];let t=document.createDocumentFragment();for(let a of n)t.appendChild(a);return t}function Ce(e,o,n){if(n==null||n===!1){o.startsWith("xlink:")?e.removeAttributeNS?.(wn,o.slice(6)):e.removeAttribute(o);return}let r=n===!0?"":Ho(o,String(n));o.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(wn,o,r):e.setAttribute(o,r)}function Rn(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(Rn).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(o=>e[o]).join(" "):String(e)}function Ne(e,o,n){let r=[Rn(o),n].filter(Boolean).join(" ");e.namespaceURI===$o||typeof e.className!="string"?e.setAttribute("class",r):e.className!==r&&(e.className=r)}var Fe={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,o,n){let r=Math.sin(n/2);return e[0]=o[0]*r,e[1]=o[1]*r,e[2]=o[2]*r,e[3]=Math.cos(n/2),e},copy(e,o){return e[0]=o[0],e[1]=o[1],e[2]=o[2],e[3]=o[3],e},multiply(e,o,n){let r=o[0],t=o[1],a=o[2],i=o[3],s=n[0],c=n[1],f=n[2],u=n[3];return e[0]=r*u+i*s+t*f-a*c,e[1]=t*u+i*c+a*s-r*f,e[2]=a*u+i*f+r*c-t*s,e[3]=i*u-r*s-t*c-a*f,e},slerp(e,o,n,r){let t=n[0],a=n[1],i=n[2],s=n[3],c=o[0]*t+o[1]*a+o[2]*i+o[3]*s;c<0&&(c=-c,t=-t,a=-a,i=-i,s=-s);let f=1-r,u=r;if(c<.9995){let g=Math.acos(c),x=Math.sin(g);f=Math.sin((1-r)*g)/x,u=Math.sin(r*g)/x}let h=o[0]*f+t*u,p=o[1]*f+a*u,l=o[2]*f+i*u,d=o[3]*f+s*u,m=Math.hypot(h,p,l,d)||1;return e[0]=h/m,e[1]=p/m,e[2]=l/m,e[3]=d/m,e},look(e,o,n=[0,1,0]){let r=o[0],t=o[1],a=o[2],i=Math.hypot(r,t,a);if(i<1e-9)return e;r/=i,t/=i,a/=i;let s=n[1]*a-n[2]*t,c=n[2]*r-n[0]*a,f=n[0]*t-n[1]*r;i=Math.hypot(s,c,f),i<1e-6&&(s=1,c=0,f=0,i=1),s/=i,c/=i,f/=i;let u=t*f-a*c,h=a*s-r*f,p=r*c-t*s,l=s+h+a;if(l>0){let d=Math.sqrt(l+1)*2;e[3]=d/4,e[0]=(p-t)/d,e[1]=(r-f)/d,e[2]=(c-u)/d}else if(s>h&&s>a){let d=Math.sqrt(1+s-h-a)*2;e[3]=(p-t)/d,e[0]=d/4,e[1]=(u+c)/d,e[2]=(r+f)/d}else if(h>a){let d=Math.sqrt(1+h-s-a)*2;e[3]=(r-f)/d,e[0]=(u+c)/d,e[1]=d/4,e[2]=(t+p)/d}else{let d=Math.sqrt(1+a-s-h)*2;e[3]=(c-u)/d,e[0]=(r+f)/d,e[1]=(t+p)/d,e[2]=d/4}return e},fromEulerYXZ(e,o,n,r){let t=Math.cos(o/2),a=Math.cos(n/2),i=Math.cos(r/2),s=Math.sin(o/2),c=Math.sin(n/2),f=Math.sin(r/2);return e[0]=s*a*i+t*c*f,e[1]=t*c*i-s*a*f,e[2]=t*a*f-s*c*i,e[3]=t*a*i+s*c*f,e}},Z={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,o){return e.set(o),e},multiply(e,o,n){let r=o[0],t=o[1],a=o[2],i=o[3],s=o[4],c=o[5],f=o[6],u=o[7],h=o[8],p=o[9],l=o[10],d=o[11],m=o[12],g=o[13],x=o[14],w=o[15];for(let _=0;_<4;_++){let k=n[_*4],A=n[_*4+1],M=n[_*4+2],F=n[_*4+3];e[_*4]=r*k+s*A+h*M+m*F,e[_*4+1]=t*k+c*A+p*M+g*F,e[_*4+2]=a*k+f*A+l*M+x*F,e[_*4+3]=i*k+u*A+d*M+w*F}return e},invert(e,o){let n=o[0],r=o[1],t=o[2],a=o[3],i=o[4],s=o[5],c=o[6],f=o[7],u=o[8],h=o[9],p=o[10],l=o[11],d=o[12],m=o[13],g=o[14],x=o[15],w=n*s-r*i,_=n*c-t*i,k=n*f-a*i,A=r*c-t*s,M=r*f-a*s,F=t*f-a*c,T=u*m-h*d,R=u*g-p*d,W=u*x-l*d,y=h*g-p*m,O=h*x-l*m,V=p*x-l*g,B=w*V-_*O+k*y+A*W-M*R+F*T;return B?(B=1/B,e[0]=(s*V-c*O+f*y)*B,e[1]=(t*O-r*V-a*y)*B,e[2]=(m*F-g*M+x*A)*B,e[3]=(p*M-h*F-l*A)*B,e[4]=(c*W-i*V-f*R)*B,e[5]=(n*V-t*W+a*R)*B,e[6]=(g*k-d*F-x*_)*B,e[7]=(u*F-p*k+l*_)*B,e[8]=(i*O-s*W+f*T)*B,e[9]=(r*W-n*O-a*T)*B,e[10]=(d*M-m*k+x*w)*B,e[11]=(h*k-u*M-l*w)*B,e[12]=(s*R-i*y-c*T)*B,e[13]=(n*y-r*R+t*T)*B,e[14]=(m*_-d*A-g*w)*B,e[15]=(u*A-h*_+p*w)*B,e):Z.identity(e)},perspective(e,o,n,r,t){let a=1/Math.tan(o/2),i=1/(r-t);return e.fill(0),e[0]=a/n,e[5]=a,e[10]=(t+r)*i,e[11]=-1,e[14]=2*t*r*i,e},ortho(e,o,n,r,t,a,i){let s=1/(o-n),c=1/(r-t),f=1/(a-i);return e.fill(0),e[0]=-2*s,e[5]=-2*c,e[10]=2*f,e[12]=(o+n)*s,e[13]=(t+r)*c,e[14]=(i+a)*f,e[15]=1,e},compose(e,o,n,r){let t=n[0],a=n[1],i=n[2],s=n[3],c=t+t,f=a+a,u=i+i,h=t*c,p=t*f,l=t*u,d=a*f,m=a*u,g=i*u,x=s*c,w=s*f,_=s*u;return e[0]=(1-(d+g))*r[0],e[1]=(p+_)*r[0],e[2]=(l-w)*r[0],e[3]=0,e[4]=(p-_)*r[1],e[5]=(1-(h+g))*r[1],e[6]=(m+x)*r[1],e[7]=0,e[8]=(l+w)*r[2],e[9]=(m-x)*r[2],e[10]=(1-(h+d))*r[2],e[11]=0,e[12]=o[0],e[13]=o[1],e[14]=o[2],e[15]=1,e},lookAt(e,o,n,r=[0,1,0]){let t=o[0]-n[0],a=o[1]-n[1],i=o[2]-n[2],s=Math.hypot(t,a,i)||1;t/=s,a/=s,i/=s;let c=r[1]*i-r[2]*a,f=r[2]*t-r[0]*i,u=r[0]*a-r[1]*t;s=Math.hypot(c,f,u),s<1e-6&&(c=1,f=0,u=0,s=1),c/=s,f/=s,u/=s;let h=a*u-i*f,p=i*c-t*u,l=t*f-a*c;return e[0]=c,e[1]=f,e[2]=u,e[3]=0,e[4]=h,e[5]=p,e[6]=l,e[7]=0,e[8]=t,e[9]=a,e[10]=i,e[11]=0,e[12]=o[0],e[13]=o[1],e[14]=o[2],e[15]=1,e},transformPoint(e,o,n){let r=n[0],t=n[1],a=n[2],i=o[3]*r+o[7]*t+o[11]*a+o[15]||1;return e[0]=(o[0]*r+o[4]*t+o[8]*a+o[12])/i,e[1]=(o[1]*r+o[5]*t+o[9]*a+o[13])/i,e[2]=(o[2]*r+o[6]*t+o[10]*a+o[14])/i,e}};var Ln=`#version 300 es
`,zn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,Ht=0,ae=class{constructor({attributes:o={},index:n=null,count:r,instances:t,mode:a="triangles"}={}){this.id=++Ht,this.mode=a,this.attributes={};for(let[s,c]of Object.entries(o))this.attributes[s]={size:3,instanced:!1,dynamic:!1,version:1,...c};this.index=n?{data:n,version:1}:null;let i=Object.values(this.attributes).find(s=>!s.instanced);this.count=r??(n?n.length:i?i.data.length/i.size:0),this.instances=t,this._gpu=null}touch(o){return this.attributes[o].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function se({vertex:e,fragment:o,uniforms:n={},defines:r={},blend:t=null,depthTest:a=!0,depthWrite:i=!0,cull:s="back",polygonOffset:c=null,colorWrite:f=!0}){return{id:++Ht,vertex:e,fragment:o,uniforms:n,defines:r,blend:t,depthTest:a,depthWrite:i,cull:s,polygonOffset:c,colorWrite:f,_key:null}}var ee=class{constructor(o=null,n=null){this.geometry=o,this.material=n,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.world=Z.create(),this._local=Z.create(),this._q=Fe.create()}add(...o){for(let n of o)n.parent?.remove(n),n.parent=this,this.children.push(n);return this}remove(o){let n=this.children.indexOf(o);return n>=0&&(this.children.splice(n,1),o.parent=null),this}updateWorld(o){Z.compose(this._local,this.position,this.quaternion||Fe.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),o?Z.multiply(this.world,o,this._local):this.world.set(this._local);for(let n of this.children)n.updateWorld(this.world)}},De=class{constructor(){this.projection=Z.create(),this.world=Z.create(),this.view=Z.create(),this.viewProjection=Z.create(),this.inverseProjection=Z.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(o=this.fov,n=this.aspect,r=this.near,t=this.far){return this.fov=o,this.aspect=n,this.near=r,this.far=t,this.isOrtho=!1,Z.perspective(this.projection,o*Math.PI/180,n,r,t),this._sync()}ortho(o,n,r,t,a,i){return this.isOrtho=!0,this.near=a,this.far=i,Z.ortho(this.projection,o,n,r,t,a,i),this._sync()}place(o,n,r){return this.position[0]=o[0],this.position[1]=o[1],this.position[2]=o[2],Z.lookAt(this.world,o,n,r),this._sync()}shift(o,n,r){return this.position[0]+=o,this.position[1]+=n,this.position[2]+=r,this.world[12]+=o,this.world[13]+=n,this.world[14]+=r,this._sync()}_sync(){return Z.invert(this.view,this.world),Z.multiply(this.viewProjection,this.projection,this.view),Z.invert(this.inverseProjection,this.projection),this}project(o,n=[0,0,0]){return Z.transformPoint(n,this.viewProjection,o)}ray(o,n,r=[0,0,0],t=[0,0,0]){let a=Z.invert(Pn,this.viewProjection),i=Z.transformPoint(Dn,a,[o,n,-1]),s=Z.transformPoint(On,a,[o,n,1]),c=s[0]-i[0],f=s[1]-i[1],u=s[2]-i[2],h=Math.hypot(c,f,u)||1;return r[0]=i[0],r[1]=i[1],r[2]=i[2],t[0]=c/h,t[1]=f/h,t[2]=u/h,{origin:r,direction:t}}toGround(o,n,r=0,t=[0,0,0]){let a=Z.invert(Pn,this.viewProjection),i=Z.transformPoint(Dn,a,[o,n,-1]),s=Z.transformPoint(On,a,[o,n,1]),c=s[1]-i[1];if(Math.abs(c)<1e-9)return null;let f=(r-i[1])/c;return f<0?null:(t[0]=i[0]+(s[0]-i[0])*f,t[1]=r,t[2]=i[2]+(s[2]-i[2])*f,t)}},Pn=Z.create(),Dn=[0,0,0],On=[0,0,0],Jo=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function Kt(e,{alpha:o=!1,antialias:n=!1,preserveDrawingBuffer:r=!1}={}){let t=e.getContext("webgl2",{alpha:o,antialias:n,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:r,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");let a=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),i=Jo(t),s=new Map,c={calls:0,triangles:0,programs:0,frames:0},f=null,u=e.width,h=e.height,p=null,l=!1;e.addEventListener("webglcontextlost",v=>{v.preventDefault(),l=!0}),t.pixelStorei(t.UNPACK_ALIGNMENT,1);function d(v,C,S){let L=t.createShader(v);if(t.shaderSource(L,C),t.compileShader(L),!t.getShaderParameter(L,t.COMPILE_STATUS)){let N=t.getShaderInfoLog(L)||"",b=+(N.match(/ERROR: \d+:(\d+)/)||[])[1],I=C.split(`
`),z=b?I.slice(Math.max(0,b-3),b+2).map((G,j)=>`${Math.max(1,b-2)+j}: ${G}`).join(`
`):"";throw t.deleteShader(L),new Error(`[clarity-gl] ${S} shader did not compile
${N}
${z}`)}return L}function m(v){v._key||(v._key=Object.entries(v.defines).map(([z,G])=>`#define ${z} ${G}
`).join("")+"\0"+v.vertex+"\0"+v.fragment);let C=s.get(v._key);if(C)return C;let S=Object.entries(v.defines).map(([z,G])=>`#define ${z} ${G}
`).join(""),L=d(t.VERTEX_SHADER,Ln+S+zn+v.vertex,"vertex"),N=d(t.FRAGMENT_SHADER,Ln+S+zn+v.fragment,"fragment"),b=t.createProgram();if(t.attachShader(b,L),t.attachShader(b,N),t.linkProgram(b),t.deleteShader(L),t.deleteShader(N),!t.getProgramParameter(b,t.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+t.getProgramInfoLog(b));C={id:++Ht,handle:b,uniforms:[],attributes:[],builtin:{}};let I=0;for(let z=0,G=t.getProgramParameter(b,t.ACTIVE_UNIFORMS);z<G;z++){let j=t.getActiveUniform(b,z),K=j.name.replace(/\[0\]$/,""),q=t.getUniformLocation(b,j.name),X=j.type,J,P=null;if(X===t.SAMPLER_2D||X===t.SAMPLER_2D_SHADOW||X===t.SAMPLER_3D||X===t.SAMPLER_CUBE)P={unit:I++,target:X===t.SAMPLER_3D?t.TEXTURE_3D:X===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(X===t.FLOAT)J=j.size>1?$=>t.uniform1fv(q,$):$=>t.uniform1f(q,$);else if(X===t.FLOAT_VEC2)J=$=>t.uniform2fv(q,$);else if(X===t.FLOAT_VEC3)J=$=>t.uniform3fv(q,$);else if(X===t.FLOAT_VEC4)J=$=>t.uniform4fv(q,$);else if(X===t.FLOAT_MAT4)J=$=>t.uniformMatrix4fv(q,!1,$);else if(X===t.FLOAT_MAT3)J=$=>t.uniformMatrix3fv(q,!1,$);else if(X===t.INT||X===t.BOOL)J=$=>t.uniform1i(q,$);else if(X===t.INT_VEC2)J=$=>t.uniform2iv(q,$);else continue;let H={name:K,loc:q,set:J,sampler:P};K==="modelMatrix"||K==="viewMatrix"||K==="projectionMatrix"||K==="cameraPosition"?C.builtin[K]=H:C.uniforms.push(H)}for(let z=0,G=t.getProgramParameter(b,t.ACTIVE_ATTRIBUTES);z<G;z++){let j=t.getActiveAttrib(b,z);j.name.startsWith("gl_")||C.attributes.push({name:j.name,loc:t.getAttribLocation(b,j.name),columns:j.type===t.FLOAT_MAT4?4:1})}return s.set(v._key,C),c.programs++,C}function g(v){if(v._gpu&&v._gpu.gl===t)return v._gpu;let C=new Map,S=new Map,L=null,N=0,b=0;return v._gpu={vaos:S,gl:t,buffer(I){let z=v.attributes[I],G=C.get(I);return G||(G={handle:t.createBuffer(),version:0},C.set(I,G)),G.version!==z.version&&(t.bindBuffer(t.ARRAY_BUFFER,G.handle),G.version===0||G.bytes!==z.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,z.data,z.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),G.bytes=z.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,z.data),G.version=z.version),G.handle},index(){return v.index?(L||(L=t.createBuffer()),N!==v.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L),t.bufferData(t.ELEMENT_ARRAY_BUFFER,v.index.data,t.STATIC_DRAW),N=v.index.version,b=v.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),b):0},get indexBuf(){return L},free(){for(let I of C.values())t.deleteBuffer(I.handle);for(let I of S.values())t.deleteVertexArray(I);L&&t.deleteBuffer(L)}}}function x(v,C){let S=g(v),L=S.vaos.get(C.id),N=!L;N&&(L=t.createVertexArray(),S.vaos.set(C.id,L)),t.bindVertexArray(L);for(let I of C.attributes){let z=v.attributes[I.name];if(!z){if(I.columns===4)for(let q=0;q<4;q++)t.vertexAttrib4f(I.loc+q,q===0?1:0,q===1?1:0,q===2?1:0,q===3?1:0);else{let q=I.name==="color"||I.name==="instanceColor"?1:0;t.vertexAttrib4f(I.loc,q,q,q,1)}continue}let G=S.buffer(I.name);if(!N)continue;t.bindBuffer(t.ARRAY_BUFFER,G);let j=z.size/I.columns,K=I.columns>1?z.size*4:0;for(let q=0;q<I.columns;q++)t.enableVertexAttribArray(I.loc+q),t.vertexAttribPointer(I.loc+q,j,t.FLOAT,!1,K,q*j*4),t.vertexAttribDivisor(I.loc+q,z.instanced?1:0)}let b=S.index();return N&&v.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,S.indexBuf),b}let w=(v,C,S,L)=>{let N=C==="nearest"?t.NEAREST:t.LINEAR,b=S==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;t.texParameteri(v,t.TEXTURE_MIN_FILTER,L?t.LINEAR_MIPMAP_LINEAR:N),t.texParameteri(v,t.TEXTURE_MAG_FILTER,N),t.texParameteri(v,t.TEXTURE_WRAP_S,b),t.texParameteri(v,t.TEXTURE_WRAP_T,b),v===t.TEXTURE_3D&&t.texParameteri(v,t.TEXTURE_WRAP_R,b)};function _({width:v,height:C,data:S=null,format:L="rgba8",filter:N="linear",wrap:b="clamp",compare:I=!1,mipmap:z=!1}){let[G,j,K]=i[L],q=t.createTexture();return t.bindTexture(t.TEXTURE_2D,q),t.texImage2D(t.TEXTURE_2D,0,G,v,C,0,j,K,S),z&&t.generateMipmap(t.TEXTURE_2D),w(t.TEXTURE_2D,L==="depth"&&!I?"nearest":N,b,z),I&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL)),{tex:q,target:t.TEXTURE_2D,width:v,height:C,update(X){t.bindTexture(t.TEXTURE_2D,q),t.texSubImage2D(t.TEXTURE_2D,0,0,0,v,C,j,K,X),z&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(q)}}}function k({size:v,data:C,filter:S="linear",wrap:L="repeat"}){let N=t.createTexture();return t.bindTexture(t.TEXTURE_3D,N),t.texImage3D(t.TEXTURE_3D,0,t.R8,v,v,v,0,t.RED,t.UNSIGNED_BYTE,C),w(t.TEXTURE_3D,S,L),{tex:N,target:t.TEXTURE_3D,width:v,height:v,update(b){t.bindTexture(t.TEXTURE_3D,N),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,v,v,v,t.RED,t.UNSIGNED_BYTE,b)},dispose(){t.deleteTexture(N)}}}function A(v){let C=v._gpu;return!C||C.gl!==t?(C=v._gpu=v.depth?k({size:v.width,data:v.data,filter:v.filter,wrap:v.wrap}):_(v),C.version=v.version,C.gl=t):C.version!==v.version&&(C.update(v.data),C.version=v.version),C}function M(v,C,{format:S="rgba16f",depth:L=!1,samples:N=0,filter:b="linear",wrap:I="clamp"}={}){v=Math.max(1,v|0),C=Math.max(1,C|0),S==="rgba16f"&&!a&&(S="rgba8");let z=L==="shadow",G=t.createFramebuffer(),j={width:v,height:C,texture:null,depthTexture:null,fbo:G,draw:G,dirty:!1,dispose(){K.forEach(q=>q())}},K=[()=>t.deleteFramebuffer(G)];if(t.bindFramebuffer(t.FRAMEBUFFER,G),z?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):(j.texture=_({width:v,height:C,format:S,filter:b,wrap:I}),K.push(j.texture.dispose),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,j.texture.tex,0)),L==="texture"||z)j.depthTexture=_({width:v,height:C,format:"depth",compare:z,filter:z?"linear":"nearest"}),K.push(j.depthTexture.dispose),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,j.depthTexture.tex,0);else if(L){let q=t.createRenderbuffer();K.push(()=>t.deleteRenderbuffer(q)),t.bindRenderbuffer(t.RENDERBUFFER,q),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,v,C),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,q)}if(N>0&&!z){let q=t.createFramebuffer(),X=t.createRenderbuffer(),J=Math.min(N,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,q),t.bindRenderbuffer(t.RENDERBUFFER,X),t.renderbufferStorageMultisample(t.RENDERBUFFER,J,i[S][0],v,C),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,X);let P=null;L&&(P=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,P),t.renderbufferStorageMultisample(t.RENDERBUFFER,J,t.DEPTH_COMPONENT24,v,C),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,P)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(j.draw=q,j.resolveBits=t.COLOR_BUFFER_BIT|(L==="texture"?t.DEPTH_BUFFER_BIT:0),K.push(()=>{t.deleteFramebuffer(q),t.deleteRenderbuffer(X),P&&t.deleteRenderbuffer(P)})):(t.deleteFramebuffer(q),t.deleteRenderbuffer(X),P&&t.deleteRenderbuffer(P))}return t.bindFramebuffer(t.FRAMEBUFFER,f?f.draw:null),j}function F(v){!v||v.draw===v.fbo||!v.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,v.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,v.fbo),t.blitFramebuffer(0,0,v.width,v.height,0,0,v.width,v.height,v.resolveBits,t.NEAREST),v.dirty=!1)}function T(v=null){v!==f&&F(f),f=v,t.bindFramebuffer(t.FRAMEBUFFER,v?v.draw:null),t.viewport(0,0,v?v.width:u,v?v.height:h),v&&(v.dirty=!0)}function R(v=0,C=0,S=0,L=1,N=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(v,C,S,L),t.clear(t.COLOR_BUFFER_BIT|(N?t.DEPTH_BUFFER_BIT:0)),W.depthWrite=!0,W.colorWrite=!0}let W={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function y(v){W.blend!==v.blend&&(W.blend=v.blend,v.blend?(t.enable(t.BLEND),v.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),W.depthTest!==v.depthTest&&(W.depthTest=v.depthTest,v.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL)),W.depthWrite!==v.depthWrite&&(W.depthWrite=v.depthWrite,t.depthMask(v.depthWrite)),W.colorWrite!==v.colorWrite&&(W.colorWrite=v.colorWrite,t.colorMask(v.colorWrite,v.colorWrite,v.colorWrite,v.colorWrite)),W.cull!==v.cull&&(W.cull=v.cull,v.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(v.cull==="front"?t.FRONT:t.BACK)));let C=v.polygonOffset;W.offset!==C&&(W.offset=C,C?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(C[0],C[1])):t.disable(t.POLYGON_OFFSET_FILL))}function O(v,C){for(let S of v.uniforms){let L=C[S.name];if(!L)continue;let N=L.value;S.sampler?(t.activeTexture(t.TEXTURE0+S.sampler.unit),t.bindTexture(S.sampler.target,N?N.tex||A(N).tex:null),t.uniform1i(S.loc,S.sampler.unit)):N!=null&&S.set(N)}}function V(v,C){let S=x(v,C),L=v.count,N=v.mode==="lines"?t.LINES:v.mode==="points"?t.POINTS:t.TRIANGLES;if(v.instances!==void 0){if(v.instances<=0)return;v.index?t.drawElementsInstanced(N,L,S,0,v.instances):t.drawArraysInstanced(N,0,L,v.instances),N===t.TRIANGLES&&(c.triangles+=L/3*v.instances)}else v.index?t.drawElements(N,L,S,0):t.drawArrays(N,0,L),N===t.TRIANGLES&&(c.triangles+=L/3);c.calls++}let B=[];function D(v){if(v.visible){v.geometry&&v.material&&B.push(v);for(let C of v.children)D(C)}}function U(v,C,{override:S=null,layers:L=1}={}){if(!l){v.updateWorld(null),B.length=0,D(v),B.sort((N,b)=>!!N.material.blend-!!b.material.blend||N.order-b.order);for(let N of B){if(!(N.layers&L))continue;let b=S||N.material,I=m(b);p!==I&&(t.useProgram(I.handle),p=I),y(b);let z=I.builtin;z.modelMatrix&&z.modelMatrix.set(N.world),z.viewMatrix&&z.viewMatrix.set(C.view),z.projectionMatrix&&z.projectionMatrix.set(C.projection),z.cameraPosition&&z.cameraPosition.set(C.position),O(I,b.uniforms),V(N.geometry,I)}t.bindVertexArray(null)}}function Y(v,C){if(l)return;let S=m(C);p!==S&&(t.useProgram(S.handle),p=S),y(C),O(S,C.uniforms),V(v,S),t.bindVertexArray(null)}return{gl:t,canvas:e,stats:c,texture:_,texture3D:k,target:M,setTarget:T,clear:R,render:U,draw:Y,program:m,get lost(){return l},setSize(v,C){u=e.width=Math.max(1,Math.round(v)),h=e.height=Math.max(1,Math.round(C)),f||t.viewport(0,0,u,h)},get width(){return u},get height(){return h},dispose(){for(let v of s.values())t.deleteProgram(v.handle);s.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function $t(e,o,n){let r=e/2,t=o/2,a=n/2,i=[],s=(c,f,u,h)=>i.push(...c,...f,...u,...c,...u,...h);return s([-r,-t,a],[r,-t,a],[r,t,a],[-r,t,a]),s([r,-t,-a],[-r,-t,-a],[-r,t,-a],[r,t,-a]),s([r,-t,a],[r,-t,-a],[r,t,-a],[r,t,a]),s([-r,-t,-a],[-r,-t,a],[-r,t,a],[-r,t,-a]),s([-r,t,a],[r,t,a],[r,t,-a],[-r,t,-a]),s([-r,-t,-a],[r,-t,-a],[r,-t,a],[-r,-t,a]),i}function Xt(e,o,n=10,{top:r=e,open:t=!1}={}){let a=o/2,i=[];for(let s=0;s<n;s++){let c=s/n*Math.PI*2,f=(s+1)/n*Math.PI*2,u=Math.sin(c),h=Math.cos(c),p=Math.sin(f),l=Math.cos(f),d=u*e,m=h*e,g=p*e,x=l*e,w=u*r,_=h*r,k=p*r,A=l*r;e>0&&i.push(d,-a,m,g,-a,x,k,a,A),r>0&&i.push(d,-a,m,k,a,A,w,a,_),!t&&(r>0&&i.push(0,a,0,w,a,_,k,a,A),e>0&&i.push(0,-a,0,g,-a,x,d,-a,m))}return i}function Yt(e=1,o=2){let n=(1+Math.sqrt(5))/2,r=[],t=o+1,a=[[-1,n,0],[1,n,0],[-1,-n,0],[1,-n,0],[0,-1,n],[0,1,n],[0,-1,-n],[0,1,-n],[n,0,-1],[n,0,1],[-n,0,-1],[-n,0,1]],i=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],s=(f,u,h)=>[f[0]+(u[0]-f[0])*h,f[1]+(u[1]-f[1])*h,f[2]+(u[2]-f[2])*h],c=f=>{let u=e/Math.hypot(f[0],f[1],f[2]);r.push(f[0]*u,f[1]*u,f[2]*u)};for(let f=0;f<i.length;f+=3){let u=a[i[f]],h=a[i[f+1]],p=a[i[f+2]],l=[];for(let d=0;d<=t;d++){let m=s(u,p,d/t),g=s(h,p,d/t),x=t-d,w=[];for(let _=0;_<=x;_++)w.push(x===0?m:s(m,g,_/x));l.push(w)}for(let d=0;d<t;d++)for(let m=0;m<2*(t-d)-1;m++){let g=m>>1;m%2===0?(c(l[d][g+1]),c(l[d+1][g]),c(l[d][g])):(c(l[d][g+1]),c(l[d+1][g+1]),c(l[d+1][g]))}}return r}function at(e,o=16){let n=[];for(let r=0;r<o;r++){let t=r/o*Math.PI*2,a=(r+1)/o*Math.PI*2,i=Math.sin(t),s=Math.cos(t),c=Math.sin(a),f=Math.cos(a);for(let u=0;u<e.length-1;u++){let[h,p]=e[u],[l,d]=e[u+1];h>0&&n.push(i*h,p,s*h,c*h,p,f*h,c*l,d,f*l),l>0&&n.push(i*h,p,s*h,c*l,d,f*l,i*l,d,s*l)}}return n}function Qt(e,o){let n=e/2,r=o/2;return[-n,-r,0,n,-r,0,n,r,0,-n,-r,0,n,r,0,-n,r,0]}function Zt(e,o=e){let n=e/2,r=o/2;return[-n,0,r,n,0,r,n,0,-r,-n,0,r,n,0,-r,-n,0,-r]}function Jt(e,o,n,r){for(let t=0;t<e.length;t+=3)e[t]+=o,e[t+1]+=n,e[t+2]+=r;return e}function en(e,o,n=o,r=o){for(let t=0;t<e.length;t+=3)e[t]*=o,e[t+1]*=n,e[t+2]*=r;return e}function tn(e,o){let n=Math.cos(o),r=Math.sin(o);for(let t=0;t<e.length;t+=3){let a=e[t+1],i=e[t+2];e[t+1]=a*n-i*r,e[t+2]=a*r+i*n}return e}function nn(e,o=0){let n=e.length/3,r=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let s=0;s<e.length;s+=9){let c=e[s+3]-e[s],f=e[s+4]-e[s+1],u=e[s+5]-e[s+2],h=e[s+6]-e[s],p=e[s+7]-e[s+1],l=e[s+8]-e[s+2];t[s/3]=f*l-u*p,t[s/3+1]=u*h-c*l,t[s/3+2]=c*p-f*h}if(o<=0){for(let s=0;s<n;s++){let c=Math.floor(s/3)*3,f=Math.hypot(t[c],t[c+1],t[c+2])||1;r[s*3]=t[c]/f,r[s*3+1]=t[c+1]/f,r[s*3+2]=t[c+2]/f}return r}let a=Math.cos(o*Math.PI/180),i=new Map;for(let s=0;s<n;s++){let c=Math.round(e[s*3]*1e4)+","+Math.round(e[s*3+1]*1e4)+","+Math.round(e[s*3+2]*1e4),f=i.get(c);f?f.push(s):i.set(c,[s])}for(let s of i.values())for(let c of s){let f=Math.floor(c/3)*3,u=Math.hypot(t[f],t[f+1],t[f+2])||1,h=0,p=0,l=0;for(let m of s){let g=Math.floor(m/3)*3,x=Math.hypot(t[g],t[g+1],t[g+2]);x>0&&(t[f]*t[g]+t[f+1]*t[g+1]+t[f+2]*t[g+2])/(u*x)>=a&&(h+=t[g],p+=t[g+1],l+=t[g+2])}let d=Math.hypot(h,p,l)||1;r[c*3]=h/d,r[c*3+1]=p/d,r[c*3+2]=l/d}return r}var er=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Wn=null,tr=()=>Wn||(Wn=new ae({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}})),st={aces:`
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
`};function He(e,o={},{defines:n={},blend:r=null}={}){let t=se({vertex:er,fragment:e,uniforms:o,defines:n,blend:r,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:o,render(a,i=null){a.setTarget(i),a.draw(tr(),t)}}}var nr=`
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
`,or=`
in vec2 vUv; out vec4 o;
uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uSpread;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0;
  s += (texture(tLow, vUv + vec2(t.x, 0.0)).rgb + texture(tLow, vUv - vec2(t.x, 0.0)).rgb + texture(tLow, vUv + vec2(0.0, t.y)).rgb + texture(tLow, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tLow, vUv + t).rgb + texture(tLow, vUv - t).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb + texture(tLow, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(s / 16.0 * uSpread + texture(tHigh, vUv).rgb, 1.0);
}
`;function on(e,{levels:o=5,threshold:n=1,knee:r=.5,spread:t=1}={}){let a=He(nr,{tSrc:{value:null},uTexel:{value:[0,0]},uThreshold:{value:n},uKnee:{value:r},uFirst:{value:0}}),i=He(or,{tLow:{value:null},tHigh:{value:null},uTexel:{value:[0,0]},uSpread:{value:t}}),s=[],c=[],f=1,u=1,h=()=>{for(let p of[...s,...c])p.dispose();s=[],c=[]};return{uniforms:{threshold:a.uniforms.uThreshold,knee:a.uniforms.uKnee,spread:i.uniforms.uSpread},setSize(p,l){h(),f=p,u=l;for(let d=0;d<o;d++){let m=Math.max(2,p>>d+1),g=Math.max(2,l>>d+1);s.push(e.target(m,g)),d<o-1&&c.push(e.target(m,g))}},render(p){if(!s.length)return p;for(let d=0;d<s.length;d++){let m=d===0?f:s[d-1].width,g=d===0?u:s[d-1].height;a.uniforms.tSrc.value=d===0?p:s[d-1].texture,a.uniforms.uTexel.value=[1/m,1/g],a.uniforms.uFirst.value=d===0?1:0,a.render(e,s[d])}let l=s[s.length-1];for(let d=s.length-2;d>=0;d--)i.uniforms.tLow.value=l.texture,i.uniforms.tHigh.value=s[d].texture,i.uniforms.uTexel.value=[1/l.width,1/l.height],i.render(e,c[d]),l=c[d];return l.texture},dispose(){h()}}}function rn(e,o,n,r,t={},a={}){let i=e.target(o,n,a),s=e.target(o,n,a),c=He(r,{tPrev:{value:null},uTexel:{value:[1/o,1/n]},...t}),f={value:i.texture};return{uniforms:c.uniforms,uniform:f,get texture(){return i.texture},step(){c.uniforms.tPrev.value=i.texture,c.render(e,s);let u=i;i=s,s=u,f.value=i.texture},clear(){for(let u of[i,s])e.setTarget(u),e.clear(0,0,0,0)},dispose(){i.dispose(),s.dispose()}}}function an({fps:e=45,min:o=.6,step:n=.86,settle:r=1.5}={}){let t=.016666666666666666,a=r*1.5,i=0,s={scale:1,tick(c){return!(c>0)||c>.25?!1:(t+=(c-t)*.06,a>0?(a-=c,!1):(i=t>1/e?i+c:0,i<.6||s.scale<=o?!1:(s.scale=Math.max(o,s.scale*n),i=0,a=r,t=1/60,!0)))}};return s}var Ke=4;function St(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let o=e;if(typeof e=="string"){let n=e.replace("#","");n.length===3&&(n=n[0]+n[0]+n[1]+n[1]+n[2]+n[2]),o=parseInt(n,16)}return o=Number(o)||0,[(o>>16&255)/255,(o>>8&255)/255,(o&255)/255]}function Oe(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:St(e).map(o=>o<=.04045?o/12.92:Math.pow((o+.055)/1.055,2.4))}function rr(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(o=>o<=.0031308?o*12.92:1.055*Math.pow(o,1/2.4)-.055):St(e)}function Un(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:Z.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(Ke*4)},uPointLight:{value:new Float32Array(Ke*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},o=null,n=[0,0,0],r=[0,0,0],t=[0,0,0],a=null,i=null,s=[5,10,5],c=[0,0,0],f=()=>{for(let h=0;h<3;h++)e.uSkyLight.value[h]=r[h]+n[h],e.uGroundLight.value[h]=t[h]+n[h]},u={uniforms:e,sky(h="#ffffff",p="#000000",l=1){return r=Oe(h).map(d=>d*l),t=Oe(p).map(d=>d*l),f(),u},ambient(h="#ffffff",p=0){return n=Oe(h).map(l=>l*p),f(),u},sun(h=[5,10,5],p="#ffffff",l=1,d=[0,0,0]){let m=[h[0]-d[0],h[1]-d[1],h[2]-d[2]],g=Math.hypot(m[0],m[1],m[2])||1,x=Oe(p);return e.uSunDir.value=[m[0]/g,m[1]/g,m[2]/g],e.uSunLight.value=[x[0]*l,x[1]*l,x[2]*l],s=[h[0],h[1],h[2]],c=[d[0],d[1],d[2]],u},point(h,p,l="#ffffff",d=1,m=0,g=2){if(h<0||h>=Ke)return u;let x=Oe(l);return e.uPointPos.value.set([p[0],p[1],p[2],m],h*4),e.uPointLight.value.set([x[0]*d,x[1]*d,x[2]*d,g],h*4),u},fog(h,{near:p=0,far:l=0,density:d=0}={}){return o=h??null,e.uFog.value=h==null?[0,0,0]:[p,l,d],u.toScreen(e.uScreen.value>.5)},castShadows(h,p,{size:l=1024,extent:d=10,near:m=.5,far:g=200,layers:x=2,bias:w=.04}={}){(!a||a.size!==l||a.gl!==h.gl)&&(a?.target.dispose(),a={size:l,gl:h.gl,target:h.target(l,l,{depth:"shadow"}),camera:new De,depth:ar()});let _=e.uSunDir.value,k=a.camera,A=Math.hypot(s[0]-c[0],s[1]-c[1],s[2]-c[2])||20;return k.ortho(-d,d,-d,d,m,g),k.place([c[0]+_[0]*A,c[1]+_[1]*A,c[2]+_[2]*A],c,Math.abs(_[1])>.99?[0,0,1]:[0,1,0]),h.setTarget(a.target),h.clear(0,0,0,0),h.render(p,k,{override:a.depth,layers:x}),e.uSunVP.value.set(k.viewProjection),e.tSunShadow.value=a.target.depthTexture,e.uSunShadow.value=[1,1/l,w],u},noShadows(h){return(!i||i.gl!==h.gl)&&(i={gl:h.gl,tex:h.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=i.tex,e.uSunShadow.value=[0,0,0],u},dispose(){a?.target.dispose(),i?.tex.dispose(),a=i=null},toScreen(h){return e.uScreen.value=h?1:0,o!=null&&(e.uFogColor.value=h?rr(o):Oe(o)),u}};return u}var ir=`
in vec3 position;
in vec3 normal;
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;var ar=()=>se({vertex:ir,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var sr=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var cr=.1,he=[],At=new Set,We=ie(!1),Ct=null,ct=0,lt=0,sn=1,un=!1;function cn(e){if(!he.length)return;let o=he.slice();It(()=>{for(let n of o)if(!n.dead)try{n.fn(e,lt)}catch(r){console.error("[Clarity frame]",r)}})}function ln(e,o){for(let n of[...At])try{n.render(e,o)}catch(r){console.error("[Clarity renderer]",r)}}function lr(){if(un||he.length&&!We.peek())return!0;for(let e of At)if(e.needsFrame&&e.needsFrame())return!0;return!1}function ut(){Ct==null&&(Ct=sr(ur))}function ur(e){Ct=null;let o=ct?Math.max(0,(e-ct)/1e3):0;ct=e,un=!1;let n=We.peek(),r=n?0:Math.min(o,cr)*sn;n||(lt+=r,cn(r)),ln(r,!n&&he.length>0),lr()?ut():ct=0}function Bn(e,o={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let n={fn:e,priority:Number(o.priority)||0,dead:!1},r=he.findIndex(a=>a.priority>n.priority);r<0&&(r=he.length),he.splice(r,0,n);let t=()=>{if(n.dead)return;n.dead=!0;let a=he.indexOf(n);a>=0&&he.splice(a,1)};return En()&&tt(t),ut(),t}var ye={get paused(){return We.get()},pause(){We.set(!0)},resume(){We.peek()&&(We.set(!1),ct=0,ut())},toggle(){We.peek()?ye.resume():ye.pause()},get timeScale(){return sn},set timeScale(e){let o=Number(e);sn=Number.isFinite(o)&&o>=0?o:1},get elapsed(){return lt},get running(){return Ct!=null},get callbacks(){return he.length},step(e=1/60){let o=Math.max(0,Number(e)||0);lt+=o,cn(o),ln(o,he.length>0)},advance(e,o=1/60){let n=Math.max(1e-4,Number(o)||.016666666666666666),r=Math.max(0,Number(e)||0),t=0;for(;r>1e-9&&t<1e6;){let a=Math.min(n,r);lt+=a,cn(a),r-=a,t++}return ln(0,he.length>0),t},request(){un=!0,ut()}};function In(e){return At.add(e),ut(),()=>{At.delete(e)}}var fn="clarity-gl",jn=2,fr=e=>Et(e)||typeof e=="function",xe=e=>Et(e)?e.get():typeof e=="function"?e():e;function ft(e,o,n){o!==void 0&&(fr(o)?ne(()=>{let r=xe(o);et(()=>n(r)),e.__glctx?.invalidate()}):n(o))}function dn(e){return Et(e)&&(e=e.peek()),typeof e=="function"?e:null}function dr(e){let o=e.parentElement;for(;o&&!o.__glnode;)o=o.parentElement;return o}function hr(e){let o=e.__glnode;if(!o||e.__glkind==="scene")return;let n=dr(e);if(!n){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}o.parent!==n.__glnode&&n.__glnode.add(o),e.__glparent=n.__glnode,e.__glctx=n.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function pr(e){let o=e.__glnode;!o||e.__glkind==="scene"||(e.__glparent&&o.parent===e.__glparent&&e.__glparent.remove(o),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var qn=!1;function Vn(e,o){!qn&&typeof customElements<"u"&&(customElements.get(fn)||customElements.define(fn,class extends HTMLElement{connectedCallback(){hr(this)}disconnectedCallback(){pr(this)}}),qn=!0);let n=document.createElement(fn);return n.setAttribute("data-kind",e),n.style.display="none",n.__glnode=o,n.__glkind=e,n}function Gn(e,o){let n=o==null?[]:Array.isArray(o)?o:typeof o=="object"&&"default"in o&&!o.nodeType?o.default:[o],r=Pe(n);r&&e.appendChild(r)}function hn(e={}){return it(()=>{let o=document.createElement("div");o.className="clarity-scene"+(e.class?" "+xe(e.class):""),o.style.position="relative",o.style.width="100%",o.style.height="100%",o.style.overflow="hidden";let n=document.createElement("canvas");n.style.display="block",n.style.width="100%",n.style.height="100%",n.style.outline="none",o.appendChild(n);let r=new De,t=xe(e.camera)||{};r.perspective(t.fov??50,1,t.near??.1,t.far??1e3);let a=e.root||new ee,i=xe(e.lights)||Un(),s=null,c=null,f=!1,u=!0,h=0,p=null,l=null,d=[0,0,0],m=!1,g=new Set,x={canvas:n,el:o,camera:r,scene:a,lights:i,get renderer(){return s},get effects(){return c},get renders(){return h},get stats(){return s?s.stats:null},invalidate(){u=!0,s&&ye.request()},screenshot(y="image/png",O){return s?(R(0),n.toDataURL(y,O)):""}},w={lights:i,invalidate:x.invalidate,_attached(y){_(y.__glnode,O=>{O.light&&g.add(O)})},_detached(y){_(y.__glnode,O=>g.delete(O))}},_=(y,O)=>{O(y);for(let V of y.children)_(V,O)},k=Vn("scene",a);k.__glctx=w;let A=[0,2,6],M=[0,0,0];r.place(A,M),ft(k,e.camera,y=>{y&&((y.fov!=null||y.near!=null||y.far!=null)&&r.perspective(y.fov??r.fov,r.aspect,y.near??r.near,y.far??r.far),y.position&&(A[0]=y.position[0],A[1]=y.position[1],A[2]=y.position[2]),y.lookAt&&(M[0]=y.lookAt[0],M[1]=y.lookAt[1],M[2]=y.lookAt[2]),(y.position||y.lookAt)&&r.place(A,M))}),ft(k,e.background,y=>{d=y==null||y===!1?[0,0,0]:St(y)}),ft(k,e.fog,y=>{y?i.fog(y.color??"#000000",{near:y.near??0,far:y.far??0,density:y.density??0}):i.fog(null)}),ft(k,e.shadows,y=>{m=!!y}),Gn(k,e.children),o.appendChild(k);let F=[0,0,0];function T(){a.updateWorld(null);let y=null,O=null,V=null,B=0;for(let D of g){let U=D.light;D.visible&&(U.kind==="sky"?y=U:U.kind==="ambient"?O=U:U.kind==="sun"?V=D:U.kind==="point"&&B<Ke&&(F[0]=D.world[12],F[1]=D.world[13],F[2]=D.world[14],i.point(B++,F,U.color,U.intensity,U.distance,U.decay)))}for(;B<Ke;B++)i.point(B,F,"#000000",0);y?i.sky(y.color,y.groundColor,y.intensity):i.sky("#000000","#000000",0),O?i.ambient(O.color,O.intensity):i.ambient("#000000",0),V?i.sun([V.world[12],V.world[13],V.world[14]],V.light.color,V.light.intensity,V.light.target):i.sun([0,1,0],"#000000",0),V&&V.light.castShadow&&m?i.castShadows(s,a,{size:V.light.mapSize,extent:V.light.extent,layers:jn}):i.noShadows(s)}x.light=T;function R(y){T(),c?c.render(y):(s.setTarget(null),s.clear(d[0],d[1],d[2],1),s.render(a,r)),s.stats.frames++,h++}function W(){if(!s)return;let y=o.clientWidth||300,O=o.clientHeight||150,V=Math.min(globalThis.devicePixelRatio||1,Number(xe(e.dpr))||2);s.setSize(y*V,O*V),r.perspective(r.fov,y/O,r.near,r.far),c?.setPixelRatio?.(V),c?.setSize?.(y,O),x.invalidate()}return Sn(async()=>{try{s=Kt(n,{antialias:!!xe(e.antialias),alpha:!!xe(e.alpha)})}catch(O){console.error(O?.message??O);return}i.noShadows(s);let y=dn(e.effects);if(y){try{c=await y({renderer:s,scene:a,camera:r,canvas:n,lights:i})}catch(O){console.error("[clarity-gl] the lens failed, drawing without it:",O?.message??O),c=null}if(f){c?.dispose?.();return}}i.toScreen(!c),typeof ResizeObserver<"u"?(l=new ResizeObserver(()=>W()),l.observe(o)):addEventListener("resize",W),W(),p=In({needsFrame:()=>u||xe(e.frameloop)==="always",render(O,V){if(!s)return;let B=xe(e.frameloop)??"auto";(u||B==="always"||B==="auto"&&V)&&(u=!1,R(O))}}),x.invalidate(),dn(e.onCreated)?.(x)}),tt(()=>{f=!0,p?.(),l?.disconnect(),!l&&typeof removeEventListener=="function"&&removeEventListener("resize",W),c?.dispose?.(),c=null,i.dispose(),s?.dispose(),s=null}),o},"Scene")}var Nt=8,mr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tPrev; uniform vec2 uTexel;
uniform vec4 uDrop[${Nt}];      // u, v, radius, strength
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
  for (int i = 0; i < ${Nt}; i++) {
    vec4 d = uDrop[i];
    if (d.w == 0.0) continue;
    vec2 q = (vUv - d.xy) / d.z;
    h += d.w * exp(-dot(q, q));
  }
  foam = max(foam * uWave.z, clamp(abs(v) * 14.0 - 0.06, 0.0, 1.0));
  if (uWave.w > 0.5 && dot(c, c) > 0.25) { h = 0.0; v = 0.0; foam = 0.0; }
  o = vec4(clamp(h, -1.0, 1.0), clamp(v, -1.0, 1.0), foam, 1.0);
}
`,pn=`
float waterHeight(sampler2D t, vec2 uv) { return texture(t, uv).r; }
float waterFoam(sampler2D t, vec2 uv) { return texture(t, uv).b; }
// how much the height changes across two pixels of the texture, in x and in y
vec2 waterSlope(sampler2D t, vec2 uv, vec2 texel) {
  return vec2(texture(t, uv + vec2(texel.x, 0.0)).r - texture(t, uv - vec2(texel.x, 0.0)).r,
              texture(t, uv + vec2(0.0, texel.y)).r - texture(t, uv - vec2(0.0, texel.y)).r);
}
`;function Hn(e,{size:o=128,speed:n=.45,damping:r=.992,foam:t=.97,round:a=!1}={}){let i=new Float32Array(Nt*4),s=[1,0],c=[n,r,t,a?1:0],f=rn(e,o,o,mr,{uDrop:{value:i},uWave:{value:c},uTurn:{value:s}},{filter:"linear"}),u=!!(e.gl.getExtension("EXT_color_buffer_float")||e.gl.getExtension("EXT_color_buffer_half_float")),h=0;return f.clear(),{uniform:f.uniform,texel:[1/o,1/o],size:o,alive:u,drop(p,l,d=.04,m=.5){h>=Nt||i.set([p,l,d,m],h++*4)},step(p=0){s[0]=Math.cos(p),s[1]=Math.sin(-p),u&&f.step(),h&&(i.fill(0),h=0)},set speed(p){c[0]=p},set damping(p){c[1]=p},clear(){f.clear()},dispose(){f.dispose()}}}var vr=`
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
${st.acesHill}
${st.srgb}
${st.hash}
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
`;function Kn({quality:e="high",background:o=[0,0,0],threshold:n=1,knee:r=.6,levels:t=null,samples:a=null,autoScale:i=!0,depth:s=!0}={}){let c=e==="high",f={exposure:1,bloom:.5,vignette:.5,grain:1/170,saturation:1,contrast:1,shadows:[1,1,1],lights:[1,1,1],flash:[0,0,0],aberration:0,heat:[.5,.5,.2,0]};function u({renderer:h,scene:p,camera:l}){let d=i?an({fps:45,min:.6}):{scale:1,tick:()=>!1},m=on(h,{levels:t??(c?6:5),threshold:n,knee:r}),g={tColor:{value:null},tBloom:{value:null},uTime:{value:0},uLook:{value:[1,.5,.5,0]},uGrade:{value:[1,1]},uShadows:{value:f.shadows},uLights:{value:f.lights},uFlash:{value:f.flash},uAberration:{value:0},uHeat:{value:f.heat},uAspect:{value:1}},x=He(vr,g),w=null,_=1,k=1,A=1;function M(){w?.dispose();let T=Math.max(2,Math.round(_*A*d.scale)),R=Math.max(2,Math.round(k*A*d.scale));w=h.target(T,R,{depth:s,samples:a??(c?A>1.5?2:4:0)}),g.tColor.value=w.texture,g.uAspect.value=_/k,m.setSize(T,R),F.target=w}let F={target:null,get scale(){return d.scale},render(T){(!w||d.tick(T))&&M(),g.uTime.value+=T,u.before?.({renderer:h,scene:p,camera:l,dt:T}),h.setTarget(w),h.clear(o[0],o[1],o[2],1),h.render(p,l),u.after?.({renderer:h,scene:p,camera:l,dt:T,target:w}),g.tBloom.value=m.render(w.texture);let R=g.uLook.value;R[0]=f.exposure,R[1]=f.bloom,R[2]=f.vignette,R[3]=f.grain,g.uGrade.value[0]=f.saturation,g.uGrade.value[1]=f.contrast,g.uShadows.value=f.shadows,g.uLights.value=f.lights,g.uFlash.value=f.flash,g.uHeat.value=f.heat,g.uAberration.value=f.aberration,x.render(h,null)},setSize(T,R){_=T,k=R,M()},setPixelRatio(T){A=T},dispose(){w?.dispose(),m.dispose()}};return F}return u.look=f,u.before=null,u.after=null,u}var dt=(e,o,n,r)=>e+(o-e)*(1-Math.exp(-n*r));function $n({attack:e=0,decay:o=.3}={}){let n=0,r={value:0,fire(t=1){n=Math.max(n,t),e||(r.value=Math.max(r.value,t))},update(t){return e&&r.value<n?(r.value=Math.min(n,r.value+n/e*t),r.value>=n&&(n=0)):(n=0,r.value*=Math.exp(-t/o),r.value<1e-4&&(r.value=0)),r.value}};return r}function Xn({amount:e=.12,frequency:o=26,recover:n=1.6,seed:r=1}={}){let t=0,a=r*10,i=[0,0,0],s=c=>Math.sin(a*o*(1+c*.37)+c*12.9)*.6+Math.sin(a*o*(2.13+c*.21)+c*4.7)*.4;return{get trauma(){return t},offset:i,add(c){t=Math.min(1,t+c)},update(c){a+=c,t=Math.max(0,t-n*c);let f=t*t*e;return i[0]=s(0)*f,i[1]=s(1)*f,i[2]=s(2)*f*.5,i},apply(c,f,u){c.place([f[0]+i[0],f[1]+i[1],f[2]+i[2]],[u[0]+i[0]*.3,u[1]+i[1]*.3,u[2]+i[2]*.3])}}}function Yn({slow:e=.04}={}){let o=0;return{get active(){return o>0},hold(n){o=Math.max(o,n)},update(n){return o<=0?1:(o-=n,e)}}}function $e(e=1){let o=e>>>0,n=()=>{o|=0,o=o+1831565813|0;let r=Math.imul(o^o>>>15,1|o);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296};return n.range=(r,t)=>r+(t-r)*n(),n.int=r=>Math.floor(n()*r),n.pick=r=>r[Math.floor(n()*r.length)],n.sign=()=>n()<.5?-1:1,n.fork=()=>$e(n()*4294967296>>>0),n}var Ue=["calm","storm","frost","fire"],_e={calm:["steam","whirlpool"],storm:["thunder","waterspout"],frost:["frost","blizzard"],fire:["flambe","firewhirl"]},Si=Ue.flatMap(e=>_e[e]),te=.86,ke=.262,Re=1.62,gr=[.2,1.24,-.06],Qn=9,Jn=(e,o,n)=>e<o?o:e>n?n:e,Ft=(e,o,n)=>{let r=Jn((n-e)/(o-e),0,1);return r*r*(3-2*r)},Zn={calm:.62,storm:.5,frost:0,fire:1};function eo({seed:e=7}={}){let o=$e(e),n={t:0,weather:"calm",random:o,mix:{calm:1,storm:0,frost:0,fire:0},temp:Zn.calm,ice:0,spin:0,gust:0,phase:0,funnel:0,spout:0,charge:0,strikes:0,lastStrike:"",drops:0,cracks:0,wave:0,seen:[],events:[]},r=0,t=0,a=0,i=0,s=0,c=u=>{n.seen.includes(u)||(n.seen.push(u),n.events.push({type:"seen",name:u,count:n.seen.length}))},f=(u=ke*.8)=>{let h=o()*6.2832,p=Math.sqrt(o())*u;return[Math.cos(h)*p,Math.sin(h)*p]};return n.setWeather=u=>!Ue.includes(u)||u===n.weather?!1:(n.weather=u,n.events.push({type:"weather",name:u}),!0),n.stir=(u,h=.25)=>{r=Jn(Number(u)||0,-1,1)*Qn,t=Math.max(.05,Math.min(12,Number(h)||.25))},n.tap=(u=0,h=0)=>{let p=Math.hypot(u,h),l=p>ke*.9?ke*.9/p:1;return u*=l,h*=l,n.ice>.5?(n.cracks=Math.min(1,n.cracks+.34),n.events.push({type:"crack",x:u,z:h,cracks:n.cracks})):(n.drops++,n.wave=Math.min(1,n.wave+.25),n.events.push({type:"drop",x:u,z:h,size:1})),!0},n.step=u=>{if(u=Math.min(u,.05),!(u>0))return;n.t+=u;let h=n.mix;for(let d of Ue)h[d]+=((d===n.weather?1:0)-h[d])*(1-Math.exp(-1.1*u));n.temp+=(Zn[n.weather]-n.temp)*(1-Math.exp(-.55*u)),n.ice=Ft(.2,.06,n.temp),n.ice<.3&&(n.cracks=Math.max(0,n.cracks-u*.5)),t>0?(t-=u,n.gust+=(r-n.gust)*(1-Math.exp(-4*u)),n.spin+=(r-n.spin)*(1-Math.exp(-2.4*u))*(1-n.ice)):(r=0,n.gust*=Math.exp(-1.3*u)),n.spin*=Math.exp(-(.4+8*n.ice)*u),n.phase+=n.spin*u;let p=Math.abs(n.spin);n.funnel=Math.min(.46,.0068*p*p)*(1-n.ice);let l=Ft(4.2,7,p)*Math.max(Ft(.55,.9,h.storm),Ft(.55,.9,h.fire));if(n.spout+=(l-n.spout)*(1-Math.exp(-(l>n.spout?1.6:2.6)*u)),h.storm>.25){for(a+=u*30*h.storm*h.storm;a>=1;){a-=1;let[d,m]=f(ke*.95);n.events.push({type:"drop",x:d,z:m,size:.3}),n.wave=Math.min(1,n.wave+.012)}if(n.charge+=u*(.3+.045*p)*h.storm*h.storm,n.charge>=1){n.charge=-o()*.35;let d=o()*6.2832,m=o()*.3,g=[Math.cos(d)*m,Re+.14,Math.sin(d)*m],x,w;if(n.spout>.5)x=[0,te-n.funnel*.5,0],w="spout";else if(o()<.25)x=gr.slice(),w="spoon";else{let[_,k]=f(ke*.7);x=[_,te,k],w="tea"}n.strikes++,n.lastStrike=w,n.wave=Math.min(1,n.wave+.55),n.events.push({type:"strike",from:g,to:x,hit:w,seed:Math.floor(o()*1e9)}),w!=="spoon"&&n.events.push({type:"drop",x:x[0],z:x[2],size:2.4}),c("thunder")}}else n.charge=Math.max(0,n.charge-u*.5);if(h.fire>.4&&n.ice<.1)for(i+=u*18*h.fire*n.temp;i>=1;){i-=1;let[d,m]=f(ke*.9);n.events.push({type:"drop",x:d,z:m,size:.22}),n.wave=Math.min(1,n.wave+.008)}n.wave=Math.max(n.wave*Math.exp(-1.1*u),Math.min(1,p/Qn)*.5),h.calm>.9&&n.temp>.5?(s+=u,s>1.5&&c("steam")):s=0,h.calm>.6&&p>4.2&&c("whirlpool"),h.storm>.6&&n.spout>.6&&c("waterspout"),h.frost>.8&&n.ice>.9&&c("frost"),h.frost>.6&&n.ice>.8&&Math.abs(n.gust)>4.2&&c("blizzard"),h.fire>.9&&n.temp>.9&&c("flambe"),h.fire>.6&&n.spout>.6&&c("firewhirl")},n.report=()=>({weather:n.weather,temperature:+n.temp.toFixed(2),ice:+n.ice.toFixed(2),spin:+n.spin.toFixed(2),gust:+n.gust.toFixed(2),funnel:+n.funnel.toFixed(3),spout:+n.spout.toFixed(2),charge:+Math.max(0,n.charge).toFixed(2),strikes:n.strikes,struck:n.lastStrike,waves:+n.wave.toFixed(2)}),n}function kt(e,o=6){let n=[],r=a=>e[Math.max(0,Math.min(e.length-1,a))],t=e[0].length;for(let a=0;a<e.length-1;a++){let i=r(a-1),s=r(a),c=r(a+1),f=r(a+2);for(let u=0;u<o;u++){let h=u/o,p=h*h,l=p*h,d=new Array(t);for(let m=0;m<t;m++)d[m]=.5*(2*s[m]+(c[m]-i[m])*h+(2*i[m]-5*s[m]+4*c[m]-f[m])*p+(3*s[m]-i[m]-3*c[m]+f[m])*l);n.push(d)}}return n.push(e[e.length-1]),n}function Le(e,o=40,n={}){let r={position:{data:e instanceof Float32Array?e:new Float32Array(e)},normal:{data:nn(e,o)}};for(let[t,a]of Object.entries(n))r[t]=a&&a.data?a:{data:a};return new ae({attributes:r})}function to(e=24,o=64,n=1){let r=[],t=(a,i)=>{let s=Math.pow(a/e,n),c=i/o*Math.PI*2;return[Math.sin(c)*s,0,Math.cos(c)*s]};for(let a=0;a<e;a++)for(let i=0;i<o;i++){let s=t(a,i),c=t(a,i+1),f=t(a+1,i+1),u=t(a+1,i);a>0&&r.push(...s,...c,...f),r.push(...s,...f,...u)}return r}function no(e=24,o=16){let n=[],r=(t,a)=>{let i=a/o*Math.PI*2;return[Math.cos(i),t/e,Math.sin(i)]};for(let t=0;t<e;t++)for(let a=0;a<o;a++)n.push(...r(t,a),...r(t+1,a),...r(t+1,a+1),...r(t,a),...r(t+1,a+1),...r(t,a+1));return n}var oo=`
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
`,mn=`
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
`;var ro=`
float fresnel(vec3 N, vec3 V, float f0) { float c = 1.0 - clamp(dot(N, V), 0.0, 1.0), c2 = c * c; return f0 + (1.0 - f0) * c2 * c2 * c; }
`;var vn=.07,ht=`
uniform float uTime;
uniform vec3 uKeyDir; uniform vec3 uKey;          // the lamp: towards it, and its light
uniform vec3 uBackDir; uniform vec3 uBack;        // the light behind the glass, which the tea glows in
uniform vec3 uAmbient;
uniform vec4 uFlash; uniform vec3 uFlashPos;      // lightning: colour × strength, and where it is
uniform vec3 uFireLight;                          // the flambé, as a lamp just above the tea
uniform vec4 uWeather;                            // how much storm, frost, fire, calm
uniform vec4 uTea;                                // ice, depth of the whirlpool, how far the tea has turned, cracks
uniform float uLevel;                             // where the surface of the tea stands
${oo}
${ro}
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
`,io=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vL;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = mat3(modelMatrix) * normal; vL = position;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`,Xe=`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
${ht}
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
`,ao=`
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
`,so=`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 cameraPosition;
${ht}
${mn}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float R0 = length(vW.xz), nv = clamp(dot(N, V), 0.0, 1.0);
  float chord = 2.0 * R0 * nv;                                           // how much tea the eye looks through here
  // a whirlpool has air down its middle: where the line of sight crosses it there is less tea, and it shows
  vec3 d = -V; float l2 = max(dot(d.xz, d.xz), 1e-4), tc = -dot(vW.xz, d.xz) / l2;
  float near = length(vW.xz + d.xz * tc), below = uLevel - (vW.y + d.y * tc), edge = 0.0, hollow = 0.0;
  if (uTea.y > 0.002 && below > 0.0 && below < uTea.y) {
    float rf = ${vn.toFixed(3)} * sqrt(uTea.y / below - 1.0);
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
`,co=`
in vec3 position;                     // a disc of radius 1 lying in xz
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform sampler2D tWater; uniform vec2 uWaterTexel;
uniform vec4 uTea; uniform float uLevel; uniform float uRadius;
out vec3 vW; out vec3 vN; out vec2 vUv;
${pn}
void main() {
  vec2 uv = position.xz * 0.49 + 0.5;
  float r = length(position.xz) * uRadius, r2 = r * r, c2 = ${(vn*vn).toFixed(5)}, D = uTea.y, wet = 1.0 - uTea.x;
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
`,lo=`
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform sampler2D tWater; uniform float uRadius;
${ht}
${mn}
${pn}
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
`,gn=`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
uniform float uSide;                  // 1: the near wall, 0.45: the far wall, seen through the near one
${ht}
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
`,uo=`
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
`,fo=`
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
${ht}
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
`;var Qe=-.024,Ye=kt([[.245,0],[.268,.03],[.302,.11],[.318,.22],[.304,.34],[.264,.47],[.234,.57],[.238,.66],[.262,.8],[.296,.93],[.312,1]],6),pt=.016,Be=.06;function mt(e){for(let o=0;o<Ye.length-1;o++){let n=Ye[o],r=Ye[o+1];if(e<=r[1])return n[0]+(r[0]-n[0])*Math.max(0,(e-n[1])/Math.max(1e-6,r[1]-n[1]))}return Ye[Ye.length-1][0]}var Me=mt(te)-pt-.002;function yr(){let e=[];for(let o=0;o<=40;o++){let n=1-(1-Be)*(o/40);e.push([mt(n)-pt,n])}return at([[0,0],[.2,0],...Ye,[.307,1.006],[.3,1.004],...e,[.16,Be-.004],[0,Be-.004]],120)}function xr(){let e=[[0,Be],[.15,Be]];for(let o=0;o<=36;o++){let n=Be+.004+(te-Be-.004)*(o/36);e.push([mt(n)-pt-.003,n])}return e[e.length-1][1]=te,at(e,96)}function wr(){let e=kt([[.27,Qe],[.31,-.016],[.45,.006],[.6,.034],[.628,.046]],5),o=kt([[.622,.058],[.6,.05],[.45,.022],[.32,.004],[.27,0]],5);return at([[0,Qe],...e,[.633,.054],...o,[0,0]],96)}function br(){let e=en(Yt(1,3),.085,.014,.125),o=tn(Xt(1,1,14,{top:1.7}),Math.PI/2);for(let n=0;n<o.length;n+=3)o[n]*=.013,o[n+1]*=.0065,o[n+2]=.1+(o[n+2]+.5)*1.14;return[...e,...o]}function ho(e){let o=new ee,n=(F,T={},{uniforms:R={},...W}={})=>se({vertex:io,fragment:F,uniforms:{...e,...R},defines:T,...W}),r=new ee(Le(Qt(12,6),0),n(Xe,{WALL:1}));r.position=[0,1.4,-3.4];let t=new ee(Le(Jt(Zt(9,9),0,Qe,0),0),n(Xe,{TABLE:1})),a=new ee(Le(wr(),50),n(Xe,{SAUCER:1})),i=Le($t(.085,.085,.085),0),s=n(Xe,{SUGAR:1}),c=[[.43,.066,.2,.5],[.475,.071,.07,-.25]].map(([F,T,R,W])=>{let y=new ee(i,s);return y.position=[F,T,R],y.rotation=[.06,W,.03],y}),f=new ee(Le(br(),60),n(Xe,{SPOON:1}));f.quaternion=Fe.create();let u=new ee(Le(xr(),60),se({vertex:ao,fragment:so,uniforms:e})),h=new ee(new ae({attributes:{position:{data:new Float32Array(to(34,96,.8))}}}),se({vertex:co,fragment:lo,uniforms:e,cull:"none"})),p=Le(yr(),55),l=new ee(p,n(gn,{},{uniforms:{uSide:{value:.45}},blend:"alpha",depthWrite:!1,cull:"front"})),d=new ee(p,n(gn,{},{uniforms:{uSide:{value:1}},blend:"alpha",depthWrite:!1,cull:"back"}));l.order=1,d.order=40;let m={value:[te,1.6,0,1]},g=new ae({attributes:{position:{data:new Float32Array(no(30,20))}}}),x=F=>{let T=new ee(g,se({vertex:uo,fragment:fo,uniforms:{...e,uColumn:m},defines:F,blend:"add",depthWrite:!1,cull:"none"}));return T.order=8,T.visible=!1,T},w=x({}),_=x({FIRE:1});o.add(r,t,a,...c,u,h,f,l,w,_,d);let k=[0,0,0],A=[0,0,0];function M(F,T=1){let R=Math.cos(F),W=Math.sin(F),y=[-R*.1*T,.14,-W*.1*T],O=[R*(mt(1)-pt-.012),1,W*(mt(1)-pt-.012)];A[0]=O[0]-y[0],A[1]=O[1]-y[1],A[2]=O[2]-y[2];let V=Math.hypot(A[0],A[1],A[2]);Fe.look(f.quaternion,A,[R,.2,W]),f.position=y;for(let B=0;B<3;B++)k[B]=y[B]+A[B]/V*1.24;return k}return M(-.35),{root:o,spoon:f,placeSpoon:M,column:m,spout:w,whirl:_,tea:u,surface:h}}var _r=`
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
`,Mr=`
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
`,Er=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],Tr=e=>e*(2-e),po=(e,o,n)=>{o[n]=e[0],o[n+1]=e[1],o[n+2]=e[2],o[n+3]=e[3]??1};function Ee({max:e=256,look:o="glow",blend:n="alpha",sort:r=!1,order:t=0,fade:a=[.1,.5],stretch:i=.05,key:s=[1,1,1],ambient:c=[.5,.5,.5],keyDir:f=[.4,.8,.4],shape:u=[2.2,.7,1.6],screen:h=!1,force:p=null}={}){let l={max:e,count:0,force:p,p:new Float32Array(e*3),v:new Float32Array(e*3),age:new Float32Array(e),life:new Float32Array(e),size:new Float32Array(e*2),rot:new Float32Array(e),spin:new Float32Array(e),drag:new Float32Array(e),gravity:new Float32Array(e),c0:new Float32Array(e*4),c1:new Float32Array(e*4),seed:new Float32Array(e)},d=new Float32Array(e*4),m=new Float32Array(e*4),g=new Float32Array(e*4),x=new Float32Array(e*3),w=new ae({attributes:{position:{data:new Float32Array(Er)},aPos:{data:d,size:4,instanced:!0,dynamic:!0},aColor:{data:m,size:4,instanced:!0,dynamic:!0},aMisc:{data:g,size:4,instanced:!0,dynamic:!0},aVel:{data:x,size:3,instanced:!0,dynamic:!0}},instances:0}),_={uFade:{value:a},uStretch:{value:i},uKeyDir:{value:f},uKey:{value:s},uAmbient:{value:c},uShape:{value:u},uFlash:{value:[0,0,0,1]},uFlashColor:{value:[0,0,0]}},k={[o==="puff"?"PUFF":o==="streak"?"STREAK":"GLOW"]:1};n==="add"&&(k.ADD=1),h&&(k.SCREEN=1);let A=se({vertex:_r,fragment:Mr,uniforms:_,defines:k,blend:n==="add"?"add":"alpha",depthWrite:!1,cull:"none"}),M=new ee(w,A);M.order=t;let F=new Uint32Array(e),T=new Float32Array(e),R=625341585,W=()=>(R^=R<<13,R^=R>>>17,R^=R<<5,(R>>>0)/4294967296);function y(O){let V=--l.count;if(O!==V){for(let[B,D]of[[l.p,3],[l.v,3],[l.size,2],[l.c0,4],[l.c1,4]])for(let U=0;U<D;U++)B[O*D+U]=B[V*D+U];for(let B of[l.age,l.life,l.rot,l.spin,l.drag,l.gravity,l.seed])B[O]=B[V]}}return{node:M,geometry:w,material:A,uniforms:_,state:l,get count(){return l.count},emit({position:O,velocity:V=[0,0,0],life:B=1,size:D=.1,color:U=[1,1,1,1],colorEnd:Y=null,rotation:v=null,spin:C=0,drag:S=0,gravity:L=0,age:N=0}){if(l.count>=e)return!1;let b=l.count++;return l.p[b*3]=O[0],l.p[b*3+1]=O[1],l.p[b*3+2]=O[2],l.v[b*3]=V[0],l.v[b*3+1]=V[1],l.v[b*3+2]=V[2],l.age[b]=N,l.life[b]=B,typeof D=="number"?(l.size[b*2]=D,l.size[b*2+1]=D):(l.size[b*2]=D[0],l.size[b*2+1]=D[1]),po(U,l.c0,b*4),po(Y||U,l.c1,b*4),l.seed[b]=W(),l.rot[b]=v??l.seed[b]*6.2832,l.spin[b]=C,l.drag[b]=S,l.gravity[b]=L,!0},update(O,V=null){for(let D=0;D<l.count;D++){if(l.age[D]+=O,l.age[D]>=l.life[D]){y(D),D--;continue}let U=D*3;if(l.force&&l.force(D,l,O),l.drag[D]){let Y=Math.exp(-l.drag[D]*O);l.v[U]*=Y,l.v[U+1]*=Y,l.v[U+2]*=Y}l.v[U+1]-=l.gravity[D]*O,l.p[U]+=l.v[U]*O,l.p[U+1]+=l.v[U+1]*O,l.p[U+2]+=l.v[U+2]*O,l.rot[D]+=l.spin[D]*O}let B=l.count;for(let D=0;D<B;D++)F[D]=D;if(r&&V&&B>1){let D=V.view;for(let U=0;U<B;U++)T[U]=D[2]*l.p[U*3]+D[6]*l.p[U*3+1]+D[10]*l.p[U*3+2]+D[14];F.subarray(0,B).sort((U,Y)=>T[U]-T[Y])}for(let D=0;D<B;D++){let U=F[D],Y=l.age[U]/l.life[U],v=Tr(Y),C=D*4,S=U*4;d[C]=l.p[U*3],d[C+1]=l.p[U*3+1],d[C+2]=l.p[U*3+2],d[C+3]=l.size[U*2]+(l.size[U*2+1]-l.size[U*2])*v,m[C]=l.c0[S]+(l.c1[S]-l.c0[S])*Y,m[C+1]=l.c0[S+1]+(l.c1[S+1]-l.c0[S+1])*Y,m[C+2]=l.c0[S+2]+(l.c1[S+2]-l.c0[S+2])*Y,m[C+3]=l.c0[S+3]+(l.c1[S+3]-l.c0[S+3])*Y,g[C]=l.rot[U],g[C+1]=Y,g[C+2]=l.seed[U],g[C+3]=0,x[D*3]=l.v[U*3],x[D*3+1]=l.v[U*3+1],x[D*3+2]=l.v[U*3+2]}w.instances=B,w.touch("aPos"),w.touch("aColor"),w.touch("aMisc"),w.touch("aVel")},clear(){l.count=0,w.instances=0},dispose(){w.dispose()}}}function Sr(e,o,n=Math.random,{jag:r=.22,detail:t=5,branches:a=3,fork:i=.45}={}){let s=[],c=(f,u,h,p,l,d,m,g)=>{let x=[f,u];for(let _=0;_<p;_++){let k=[x[0]];for(let A=0;A<x.length-1;A++){let M=x[A],F=x[A+1],T=[F[0]-M[0],F[1]-M[1],F[2]-M[2]],R=Math.hypot(T[0],T[1],T[2])||1,W=Math.abs(T[1])<.9*R?[0,1,0]:[1,0,0],y=[T[1]*W[2]-T[2]*W[1],T[2]*W[0]-T[0]*W[2],T[0]*W[1]-T[1]*W[0]],O=Math.hypot(y[0],y[1],y[2])||1;y=[y[0]/O,y[1]/O,y[2]/O];let V=[(T[1]*y[2]-T[2]*y[1])/R,(T[2]*y[0]-T[0]*y[2])/R,(T[0]*y[1]-T[1]*y[0])/R],B=n()*6.2832,D=(n()*2-1)*R*l,U=Math.cos(B)*D,Y=Math.sin(B)*D;k.push([(M[0]+F[0])/2+y[0]*U+V[0]*Y,(M[1]+F[1])/2+y[1]*U+V[1]*Y,(M[2]+F[2])/2+y[2]*U+V[2]*Y],F)}x=k,l*=.62}let w=x.length-1;for(let _=0;_<w;_++)s.push(x[_][0],x[_][1],x[_][2],x[_+1][0],x[_+1][1],x[_+1][2],h,d+(m-d)*(_/w));for(let _=0;_<g;_++){let k=1+Math.floor((.12+n()*.6)*(w-1)),A=x[k],M=[u[0]-f[0],u[1]-f[1],u[2]-f[2]],F=Math.hypot(M[0],M[1],M[2])*i*(.5+n()*.5)*(1-k/w+.25),T=Math.hypot(M[0],M[1],M[2])||1,R=[M[0]+(n()-.5)*1.4*T,M[1]+(n()-.5)*.5*T,M[2]+(n()-.5)*1.4*T],W=Math.hypot(R[0],R[1],R[2])||1,y=[A[0]+R[0]/W*F,A[1]+R[1]/W*F,A[2]+R[2]/W*F],O=d+(m-d)*(k/w);c(A,y,h*.5,Math.max(2,p-2),l*2.2,O,Math.min(1,O+.35),h>.6&&n()<.5?1:0)}};return c(e,o,1,t,r,0,1,a),new Float32Array(s)}var Ar=`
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
`;function mo({max:e=512,color:o=[3,5,14],core:n=[18,20,26],width:r=.03,order:t=10}={}){let a=new Float32Array(e*4),i=new Float32Array(e*4),s=new ae({attributes:{position:{data:new Float32Array([-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0])},aA:{data:a,size:4,instanced:!0,dynamic:!0},aB:{data:i,size:4,instanced:!0,dynamic:!0}},instances:0}),c={uColor:{value:o},uCore:{value:n},uWidth:{value:r}},f=new ee(s,se({vertex:Ar,fragment:Cr,uniforms:c,blend:"add",depthWrite:!1,cull:"none"}));f.order=t;let u=[],h=0;return{node:f,geometry:s,uniforms:c,get flash(){return h},get count(){return u.length},strike(p,l,{random:d=Math.random,life:m=.34,power:g=1,width:x=1,...w}={}){let _=Sr(p,l,d,w);return u.push({pieces:_,age:0,life:m,power:g,width:x,seed:d()*100}),_},update(p){let l=0;h=0;for(let d=u.length-1;d>=0;d--){let m=u[d];if(m.age+=p,m.age>=m.life){u.splice(d,1);continue}let g=m.age/m.life,x=Math.exp(-g*7)+.55*Math.exp(-Math.pow((g-.32)*14,2))+.35*Math.exp(-Math.pow((g-.58)*14,2)),w=.8+.2*Math.sin(m.seed+m.age*190),_=m.power*x*w,k=m.age/.03;h=Math.max(h,_);for(let A=0;A<m.pieces.length&&l<e;A+=8){let M=m.pieces;M[A+7]>k||(a[l*4]=M[A],a[l*4+1]=M[A+1],a[l*4+2]=M[A+2],a[l*4+3]=M[A+6]*m.width,i[l*4]=M[A+3],i[l*4+1]=M[A+4],i[l*4+2]=M[A+5],i[l*4+3]=_*(.35+.65*M[A+6]),l++)}}s.instances=l,s.touch("aA"),s.touch("aB")},clear(){u.length=0,s.instances=0,h=0},dispose(){s.dispose()}}}var Nr=`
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
`,Fr=`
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
`;function vo({max:e=16,speed:o=1,spirit:n=0,power:r=1,order:t=9}={}){let a=new Float32Array(e*4),i=new Float32Array(e*4),s=new ae({attributes:{position:{data:new Float32Array([-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0])},aFoot:{data:a,size:4,instanced:!0,dynamic:!0},aShape:{data:i,size:4,instanced:!0,dynamic:!0}},instances:0}),c={uTime:{value:0},uLook:{value:[o,n,r]}},f=new ee(s,se({vertex:Nr,fragment:Fr,uniforms:c,blend:"add",depthWrite:!1,cull:"none"}));return f.order=t,{node:f,geometry:s,uniforms:c,max:e,set(u,{position:h,width:p=.2,height:l=.8,seed:d=u*.618%1,lean:m=[0,0]}){a.set([h[0],h[1],h[2],p],u*4),i.set([l,d,m[0],m[1]],u*4),s.touch("aFoot"),s.touch("aShape")},get count(){return s.instances},set count(u){s.instances=Math.max(0,Math.min(e,u|0))},update(u){c.uTime.value+=u},dispose(){s.dispose()}}}function go(e,o,{quality:n}){let r=n==="high",t=r?1:.6,a=new ee,i=$e(99),s=S=>{let L=i()*6.2832,N=Math.sqrt(i())*S;return[Math.cos(L)*N,Math.sin(L)*N]},c=e.uKeyDir.value,f=(S,L=0)=>(N,b,I)=>{let z=N*3,G=b.p[z],j=b.p[z+2],K=Math.hypot(G,j)+1e-4,q=o.gust*S/(1+K*K*3),X=Math.abs(q)*L*Math.max(0,K-.38);b.v[z]+=(-j*q-b.v[z]*.6-G/K*X)*I*2.2,b.v[z+2]+=(G*q-b.v[z+2]*.6-j/K*X)*I*2.2,L&&(b.v[z+1]+=Math.abs(o.gust)*.045*I*(.9-b.p[z+1]))},u=(S,L,N)=>{let b=Math.min(1,Math.abs(o.gust)/4);if(b<.02)return;let I=S*3,z=L.p[I],G=L.p[I+2],j=Math.hypot(z,G)+1e-4,K=L.seed[S],q=o.gust*.2*(.6+.4*K),X=(.42+K*.75-j)*2,J=Math.min(1,3.5*N)*b;L.v[I]+=(-G/j*q+z/j*X-L.v[I])*J,L.v[I+2]+=(z/j*q+G/j*X-L.v[I+2])*J,L.v[I+1]+=((.15+K*7.3%1*1.5-L.p[I+1])*.8-L.v[I+1])*J*.5},h=Ee({max:110,look:"puff",sort:!0,order:14,fade:[.25,.65],key:[.85,.74,.6],ambient:[.1,.09,.1],keyDir:c,shape:[1.7,.95,1.1],force:f(1.4)}),p=Ee({max:70,look:"puff",sort:!0,order:16,fade:[.3,.35],key:[.42,.44,.5],ambient:[.1,.11,.15],keyDir:c,shape:[1.5,.75,.5],force:f(.5)}),l=Ee({max:Math.round(420*t),look:"streak",order:18,fade:[.05,.05],stretch:.03,force:f(.35)}),d=Ee({max:260,look:"streak",order:19,fade:[.02,.5],stretch:.025}),m=Ee({max:320,look:"streak",blend:"add",order:22,fade:[.02,.6],stretch:.035,force:f(1.8)}),g=Ee({max:Math.round(520*t),look:"glow",order:20,fade:[.1,.1],force:u}),x=Ee({max:60,look:"puff",sort:!0,order:13,fade:[.35,.5],key:[.4,.5,.62],ambient:[.16,.2,.26],keyDir:c,shape:[1.3,.8,.4],force:f(.8)}),w=Ee({max:60,look:"puff",sort:!0,order:15,fade:[.25,.6],key:[.5,.3,.16],ambient:[.08,.06,.05],keyDir:c,shape:[1.9,.9,1.4],force:f(1.2)}),_=mo({max:420,color:[3,5.5,15],core:[20,22,28],width:.034,order:24}),k=vo({max:9,speed:1.25,spirit:.6,power:0,order:21}),A=[h,p,l,d,m,g,x,w];a.add(x.node,h.node,w.node,p.node,l.node,d.node,g.node,k.node,m.node,_.node);let M=0,F=0,T=0,R=0,W=0,y=0,O=0,V=0,B=[0,1.4,0],D=(S,L,N,b)=>{for(S+=L*N;S>=1;)S-=1,b();return S};function U(S,L,N){let b=o.mix.fire>.5,I=N<.5?i()<.5*t?1:0:Math.round(7*N*t);for(let z=0;z<I;z++){let G=i()*6.2832,j=(.15+i()*.5)*Math.sqrt(N),K=(.7+i()*1.1)*Math.sqrt(N);d.emit({position:[S,te+.01,L],velocity:[Math.cos(G)*j,K,Math.sin(G)*j],life:.3+i()*.3,size:.007+i()*.005,color:b?[2.4,.9,.25,.9]:[.95,.5,.3,.75],gravity:5.5})}}function Y(S,L){let N=S.hit==="spoon"?L:S.to,b=$e(S.seed);_.strike(S.from,N,{random:b,branches:3,jag:.2,detail:5,life:.42,fork:.5}),b()<.45&&_.strike(S.from,[S.from[0]+(b()-.5)*.9,Re+.08+b()*.12,S.from[2]+(b()-.5)*.9],{random:b,branches:1,detail:4,life:.22,power:.5,width:.7}),B=[(S.from[0]+N[0])/2,(S.from[1]+N[1])/2+.15,(S.from[2]+N[2])/2];for(let I=0;I<46*t;I++){let z=i()*6.2832,G=i()*2.4-.4,j=.5+i()*2.2;m.emit({position:N,velocity:[Math.cos(z)*j,G,Math.sin(z)*j],life:.2+i()*.45,size:.006+i()*.006,color:[5,7,14,1],colorEnd:[1.5,2.5,8,1],gravity:3.2,drag:2.4})}if(S.hit!=="spoon")for(let I=0;I<9;I++){let[z,G]=s(.07);h.emit({position:[N[0]+z,te+.03,N[2]+G],velocity:[z*3,.5+i()*.5,G*3],life:1+i()*.8,size:[.04,.2],color:[1,1,1,.3],colorEnd:[1,1,1,0],drag:1.6,gravity:-.1})}return N}function v(S,L){for(let N=0;N<16;N++){let b=i()*6.2832,I=.2+i()*.5;d.emit({position:[S,te+.01,L],velocity:[Math.cos(b)*I,.5+i()*.9,Math.sin(b)*I],life:.35+i()*.3,size:.006+i()*.006,color:[.85,.93,1,.9],gravity:5})}}function C(S,L){let N=o.mix,b=1-o.ice,I=o.t;F=D(F,16*o.temp*b*(1-N.fire)*(.5+.5*t),S,()=>{let[P,H]=s(Me*.8);h.emit({position:[P,te+.02-o.funnel*.3,H],velocity:[P*.25,.2+i()*.22+N.storm*.25,H*.25],life:2.2+i()*1.4,size:[.035,.17+i()*.09],color:[1,1,1,.1+.06*i()],colorEnd:[1,1,1,0],drag:.5,gravity:-.05,spin:(i()-.5)*.8})}),T=D(T,9*N.storm*t+(N.storm>.3&&p.count<20?30:0),S,()=>{let[P,H]=s(.56),$=Re+.1+i()*i()*.3-Math.hypot(P,H)*.12,fe=.5+i()*.5;p.emit({position:[P,$,H],velocity:[-H*.12,0,P*.12],life:5+i()*3,size:[.17+i()*.08,.27+i()*.1],color:[.3*fe,.33*fe,.42*fe,.5*Math.min(1,N.storm*1.4)],spin:(i()-.5)*.15})}),R=D(R,330*t*N.storm*N.storm,S,()=>{let[P,H]=s(.52),$=3.4+i()*.9,fe=Math.hypot(P,H)<Me*1.05;l.emit({position:[P,Re+.02,H],velocity:[.12,-$,.04],life:(Re-(fe?te:Qe+.02+(Math.hypot(P,H)<.6?.03:0)))/$,size:.0045,color:[.75,.84,1,.42]})});let z=Math.min(1,Math.abs(o.gust)/5)*N.frost;W=D(W,(85+160*z)*t*N.frost,S,()=>{let[P,H]=s(1.25);g.emit({position:[P,z>.3&&i()<.6?.1+i()*1.8:2.35+i()*.2,H],velocity:[(i()-.5)*.12,-.3-i()*.2,(i()-.5)*.12],life:7,size:.006+i()*.007,color:[.92,.96,1,.9],drag:.2})}),y=D(y,7*N.frost,S,()=>{let P=i()*6.2832,H=.32+i()*.25;x.emit({position:[Math.cos(P)*H,.05+i()*.1,Math.sin(P)*H],velocity:[Math.cos(P)*.09,-.01,Math.sin(P)*.09],life:4.5+i()*2,size:[.1,.34],color:[.8,.88,1,.11],colorEnd:[.8,.88,1,0],drag:.25,spin:(i()-.5)*.2})});let G=g.state;for(let P=0;P<G.count;P++){let H=G.p[P*3+1],$=Math.hypot(G.p[P*3],G.p[P*3+2]);(H<Qe+.01||$<Me&&H<te+.01||$<.62&&$>.33&&H<.035)&&(G.age[P]=G.life[P])}let j=N.fire*b,K=o.spout*N.fire,q=o.spin>=0?1:-1;k.count=j>.02?9:0,k.uniforms.uLook.value[2]=Math.min(1,j*1.3)*(.62-.3*K);for(let P=0;P<9;P++){let H=P===0?0:P<4?.09:.17,$=P*2.4+o.phase*.5,fe=.85+.15*Math.sin(I*(5+P)+P*2.1),vt=Math.cos($)*H*(1-K*.6),gt=Math.sin($)*H*(1-K*.6);k.set(P,{position:[vt,te+.005-o.funnel*.35*(1-H/.2),gt],width:(.075+(P===0?.03:0))*(.6+.4*j),height:(P===0?.52:.4-H*.5)*j*fe*(1+K*.9),seed:P*.137,lean:[-Math.sin($)*q*K*.35-vt*.8,Math.cos($)*q*K*.35-gt*.8]})}k.update(S),O=D(O,(34+60*K)*t*j,S,()=>{let[P,H]=s(Me*.7);m.emit({position:[P,te+.05+i()*.25,H],velocity:[P*1.2+(i()-.5)*.3,.5+i()*.9+K*.7,H*1.2+(i()-.5)*.3],life:.7+i()*1.1,size:.004+i()*.005,color:[7,2.6,.5,1],colorEnd:[2,.25,.02,1],gravity:-.35,drag:.8})}),V=D(V,7*j,S,()=>{let[P,H]=s(.1);w.emit({position:[P,te+.45+i()*.2+K*.5,H],velocity:[P*.4,.3+i()*.2,H*.4],life:2.4+i()*1.2,size:[.06,.26+i()*.1],color:[.2,.15,.12,.3],colorEnd:[.12,.1,.1,0],drag:.4,gravity:-.05,spin:(i()-.5)*.6})}),M=D(M,70*t*o.spout*N.storm,S,()=>{let P=i()*6.2832,H=o.spin>=0?1:-1,$=te-o.funnel*.5;d.emit({position:[Math.cos(P)*.06,$,Math.sin(P)*.06],velocity:[-Math.sin(P)*H*.9+Math.cos(P)*.3,.8+i()*1.2,Math.cos(P)*H*.9+Math.sin(P)*.3],life:.35+i()*.35,size:.006+i()*.004,color:[.8,.86,1,.7],gravity:4.5}),i()<.25&&h.emit({position:[Math.cos(P)*.05,$+.1+i()*.5,Math.sin(P)*.05],velocity:[-Math.sin(P)*H*.5,.6,Math.cos(P)*H*.5],life:1.2+i(),size:[.04,.16],color:[.85,.9,1,.16],colorEnd:[.85,.9,1,0],drag:.6,gravity:-.1})}),_.update(S);let X=_.flash,J=[.55*X,.7*X,1*X];for(let P of[h,p,x,w])P.uniforms.uFlash.value=[B[0],B[1],B[2],1.1],P.uniforms.uFlashColor.value=[J[0]*2.4,J[1]*2.4,J[2]*2.4];for(let P of A)P.update(S,L);return{flash:X,flashAt:B}}return{root:a,update:C,drop:U,strike:Y,crack:v,bolts:_,flames:k,pools:A,dispose(){for(let S of A)S.dispose();_.dispose(),k.dispose()}}}var yo=e=>{let o=Math.hypot(e[0],e[1],e[2]);return[e[0]/o,e[1]/o,e[2]/o]},xo=[2.1,1.72,1.28],wo=[2.3,1.65,1.05],bo=[.028,.025,.028],Rt={calm:[3.9,.62,.34],storm:[5,.82,.2],frost:[4.3,.68,.36],fire:[4.7,.78,.22]};function _o({quality:e="high",seed:o=7}={}){let n=e==="high",r=eo({seed:o}),t={uTime:{value:0},uKeyDir:{value:yo([-.5,.62,.6])},uKey:{value:xo.slice()},uBackDir:{value:yo([.55,.38,-.75])},uBack:{value:wo.slice()},uAmbient:{value:bo.slice()},uFlash:{value:[0,0,0,0]},uFlashPos:{value:[0,1.4,0]},uFireLight:{value:[0,0,0]},uWeather:{value:[0,0,0,1]},uTea:{value:[0,0,0,0]},uLevel:{value:te},uRadius:{value:Me},tWater:{value:null},uWaterTexel:{value:[1/128,1/128]}},a=ho(t),i=go(t,r,{quality:e}),s=new ee;s.add(a.root,i.root);let c=Kn({quality:e,background:[.006,.004,.005],threshold:1.05,knee:.7});c.look.bloom=.6,c.look.vignette=.75;let f=Xn({amount:.07,frequency:24}),u=$n({decay:.18}),h=Yn(),p=[0,1.4,3.5],l=[0,.62,0],d={dist:Rt.calm[0]*1.1,look:Rt.calm[1],rise:Rt.calm[2]},m=null,g=null,x=a.placeSpoon(-.35),w=-.35,_=null,k=0,A=0;c.before=({renderer:T,dt:R})=>{m||(m=Hn(T,{size:96,round:!0,speed:.48,damping:.992}),t.uWaterTexel.value=m.texel),m.damping=.992-.14*r.ice;let W=r.spin*Math.min(R,.05)/3;for(let y=0;y<3;y++)m.step(W);t.tWater.value=m.uniform.value};let M=(T,R,W,y)=>m?.drop(.5+T/Me*.49,.5+R/Me*.49,W,y);function F(T,R=1){T=Math.min(T,.05);let W=h.update(T);r.step(T*W),t.uTime.value+=T;let y=r.mix,O=Math.abs(r.spin);(O>.3||Math.abs(r.gust)>.3)&&(w+=(r.ice>.5?0:r.spin)*T),x=a.placeSpoon(w,1-.5*Math.min(1,O/6)),A+=T*O,A>.5&&r.ice<.5&&(A=0,M(Math.cos(w)*.13,Math.sin(w)*.13,.06,.06*Math.min(1,O/5)));for(let b of r.events.splice(0))b.type==="drop"?(M(b.x,b.z,.03+.022*b.size,-.42*Math.min(2.2,b.size)),i.drop(b.x,b.z,b.size)):b.type==="strike"?(b.at=i.strike(b,x),f.add(.55),u.fire(1),h.hold(.05),b.hit==="spoon"&&(M(Math.cos(w)*.1,Math.sin(w)*.1,.07,-.5),i.drop(Math.cos(w)*.1,Math.sin(w)*.1,1.2))):b.type==="crack"&&(i.crack(b.x,b.z),f.add(.12)),_?.(b);let V=i.update(T,g?.camera),B=1-.62*y.storm-.25*y.frost-.3*y.fire;for(let b=0;b<3;b++)t.uKey.value[b]=xo[b]*B*(1+(b===2?.35:b===0?-.2:0)*y.frost),t.uBack.value[b]=wo[b]*(1-.5*y.storm-.2*y.fire)*(1+(b===2?.5:b===0?-.25:0)*y.frost),t.uAmbient.value[b]=bo[b]*(1+.6*y.frost)+[.004,.008,.02][b]*y.storm+[.012,.018,.03][b]*y.frost;let D=V.flash;t.uFlash.value=[.55*D*1.7,.7*D*1.7,1*D*1.7,D],t.uFlashPos.value=V.flashAt;let U=.8+.2*Math.sin(t.uTime.value*11.3)*Math.sin(t.uTime.value*7.1+1.3),Y=y.fire*(1-r.ice);t.uFireLight.value=[3.4*Y*U,1.35*Y*U,.32*Y*U],t.uWeather.value=[y.storm,y.frost,y.fire,y.calm],t.uTea.value=[r.ice,r.funnel,r.phase,r.cracks];let v=a.column.value;v[0]=te-r.funnel*.92,v[1]=y.storm>y.fire?Re+.1:te+1.15,v[2]=r.spout,v[3]=r.spin>=0?1:-1,a.spout.visible=r.spout>.01&&y.storm>=y.fire,a.whirl.visible=r.spout>.01&&y.fire>y.storm,u.update(T);let C=c.look;C.flash=[.012*D,.018*D,.035*D],C.aberration=u.value*.14,C.exposure=1-.08*y.storm+.05*y.frost,C.saturation=1-.12*y.frost+.05*y.fire,C.shadows=[1-.1*y.storm-.06*y.frost+.04*y.fire,1-.02*y.storm,1+.14*y.storm+.1*y.frost-.06*y.fire],C.lights=[1+.04*y.fire+.02*y.calm,1,1-.06*y.fire+.05*y.frost];let S=Rt[r.weather],L=Math.max(0,Math.min(1,(1.1-R)/.6));d.dist=dt(d.dist,S[0]*(1+.17*L),1.4,T),d.look=dt(d.look,S[1]+.04*L,1.4,T),d.rise=dt(d.rise,S[2],1.4,T);let N=.2*Math.sin(t.uTime.value*.16)+k*.5;if(p[0]=Math.sin(N)*Math.cos(d.rise)*d.dist,p[1]=d.look+Math.sin(d.rise)*d.dist,p[2]=Math.cos(N)*Math.cos(d.rise)*d.dist,l[1]=d.look,f.update(T),g){f.apply(g.camera,p,l);let b=g.camera.project([0,te+.45,0]);C.heat=[b[0]*.5+.5,b[1]*.5+.5,.2*(3.6/d.dist),Y*(1+r.spout)]}}return{root:s,sim:r,lens:c,U:t,world:a,weather:i,step:F,rig:d,get tip(){return x},get ripples(){return m},get scale(){return g?.effects?.scale??1},attach(T){g=T},listen(T){_=T},lean(T){k=dt(k,T,.2,1)},pointOnTea(T,R){if(!g)return null;let W=g.camera.toGround(T,R,te);return W&&Math.hypot(W[0],W[2])<ke*1.25?{x:W[0],z:W[2]}:null},dispose(){m?.dispose(),i.dispose()}}}function Mo({volume:e=.8,reverb:o=.3}={}){let n=null,r=null,t=null,a=!1,i=[];function s(p,l){let d=n.createBuffer(1,Math.ceil(n.sampleRate*p),n.sampleRate),m=d.getChannelData(0),g=0;for(let x=0;x<m.length;x++){let w=Math.random()*2-1;l?(g=(g+.02*w)/1.02,m[x]=g*3.5):m[x]=w}return d}function c(p=2.2){let l=n.createBuffer(2,Math.ceil(n.sampleRate*p),n.sampleRate);for(let d=0;d<2;d++){let m=l.getChannelData(d);for(let g=0;g<m.length;g++)m[g]=(Math.random()*2-1)*Math.pow(1-g/m.length,2.8)}return l}let f=(p,l)=>{if(!n.createStereoPanner)return p;let d=n.createStereoPanner();return d.pan.value=Math.max(-1,Math.min(1,l)),p.connect(d),d},u=(p,l)=>{if(p.connect(r),l>0){let d=n.createGain();d.gain.value=l,p.connect(d).connect(t)}};return{get ready(){return!!n},get muted(){return a},start(){if(n)return n.resume?.(),!0;let p=globalThis.AudioContext||globalThis.webkitAudioContext;if(!p)return!1;n=new p,r=n.createGain(),r.gain.value=a?0:e,r.connect(n.destination),t=n.createConvolver(),t.buffer=c();let l=n.createGain();l.gain.value=o,t.connect(l).connect(r);for(let d of i.splice(0))d();return!0},resume(){n?.resume?.()},suspend(){n?.suspend?.()},setMuted(p){a=!!p,r&&r.gain.setTargetAtTime(a?0:e,n.currentTime,.03)},tone(p,{dur:l=.6,type:d="sine",gain:m=.15,glideTo:g=0,wet:x=.4,delay:w=0,pan:_=0,attack:k=.01,lp:A=4e3}={}){if(!n||a)return;let M=n.currentTime+w,F=n.createOscillator(),T=n.createGain(),R=n.createBiquadFilter();F.type=d,F.frequency.setValueAtTime(p,M),g&&F.frequency.exponentialRampToValueAtTime(g,M+l),T.gain.setValueAtTime(0,M),T.gain.linearRampToValueAtTime(m,M+k),T.gain.exponentialRampToValueAtTime(1e-4,M+l),R.type="lowpass",R.frequency.value=A,F.connect(R).connect(T),u(f(T,_),x),F.start(M),F.stop(M+l+.05)},burst(p,{from:l=1200,to:d=80,gain:m=.5,pan:g=0,color:x="brown",filter:w="lowpass",q:_=.7,wet:k=.5,delay:A=0}={}){if(!n||a)return;let M=n.currentTime+A,F=n.createBufferSource(),T=n.createBiquadFilter(),R=n.createGain();F.buffer=s(p,x==="brown"),T.type=w,T.Q.value=_,T.frequency.setValueAtTime(l,M),T.frequency.exponentialRampToValueAtTime(Math.max(20,d),M+p),R.gain.setValueAtTime(m,M),R.gain.exponentialRampToValueAtTime(1e-4,M+p),F.connect(T).connect(R),u(f(R,g),k),F.start(M),F.stop(M+p)},bed({color:p="brown",filter:l="lowpass",freq:d=400,q:m=.7,gain:g=0,wet:x=.2}={}){let w=null,_=null,k=()=>{let A=n.createBufferSource();A.buffer=s(4,p==="brown"),A.loop=!0,w=n.createBiquadFilter(),w.type=l,w.frequency.value=d,w.Q.value=m,_=n.createGain(),_.gain.value=g,A.connect(w).connect(_),u(_,x),A.start()};return n?k():i.push(k),{set({gain:A,freq:M,q:F}={},T=.12){if(!_)return;let R=n.currentTime;A!==void 0&&_.gain.setTargetAtTime(Math.max(0,A),R,T),M!==void 0&&w.frequency.setTargetAtTime(Math.max(20,M),R,T),F!==void 0&&w.Q.setTargetAtTime(F,R,T)}}},drone({type:p="sawtooth",freq:l=110,gain:d=0,lp:m=800,wet:g=.1}={}){let x=null,w=null,_=null,k=()=>{x=n.createOscillator(),x.type=p,x.frequency.value=l,w=n.createBiquadFilter(),w.type="lowpass",w.frequency.value=m,_=n.createGain(),_.gain.value=d,x.connect(w).connect(_),u(_,g),x.start()};return n?k():i.push(k),{set({gain:A,freq:M,lp:F}={},T=.1){if(!_)return;let R=n.currentTime;A!==void 0&&_.gain.setTargetAtTime(Math.max(0,A),R,T),M!==void 0&&x.frequency.setTargetAtTime(Math.max(1,M),R,T),F!==void 0&&w.frequency.setTargetAtTime(Math.max(20,F),R,T)}}}}}function Eo(){let e=Mo({volume:.8,reverb:.32}),o=e.bed({color:"white",filter:"bandpass",freq:2800,q:.5,gain:0}),n=e.bed({color:"brown",filter:"bandpass",freq:420,q:1.2,gain:0,wet:.4}),r=e.bed({color:"brown",filter:"lowpass",freq:700,gain:0}),t=e.bed({color:"white",filter:"bandpass",freq:5200,q:2,gain:0,wet:.05}),a=0,i=0,s=[392,440,523,587,659,784,880,1047];return{start:()=>e.start(),setMuted:c=>e.setMuted(c),resume:()=>e.resume(),suspend:()=>e.suspend(),update(c,f){if(!e.ready)return;let u=c.mix,h=Math.abs(c.spin),p=Math.abs(c.gust),l=1-c.ice;if(o.set({gain:u.storm*u.storm*.11}),n.set({gain:.015+u.storm*.05+u.frost*(.03+p*.012)+c.spout*.1,freq:320+p*70+c.spout*500}),r.set({gain:u.fire*l*(.16+c.spout*.14),freq:500+c.spout*900}),t.set({gain:c.temp*l*.012+u.fire*l*.03}),i-=f,u.fire*l>.3&&i<=0&&(i=.04+Math.random()*.22,e.burst(.05,{from:3500,to:900,gain:.05+Math.random()*.08,color:"white",filter:"bandpass",q:3,pan:Math.random()-.5,wet:.2})),h>1&&c.ice<.5&&Math.abs(c.phase-a)>Math.PI){a=c.phase;let d=.5+Math.random()*.5;e.tone(2350*(.97+Math.random()*.06),{dur:.22,gain:.035*d,wet:.5,lp:9e3}),e.tone(3620,{dur:.14,gain:.014*d,wet:.5,lp:9e3})}},drop(c){c>=1&&(e.tone(820,{dur:.16,gain:.09,glideTo:1500,wet:.5}),e.burst(.12,{from:2400,to:600,gain:.08,color:"white",filter:"bandpass",q:1.5}))},strike(c){e.burst(.22,{from:7e3,to:1800,gain:.5,color:"white",filter:"highpass",wet:.6}),e.burst(2.6,{from:900,to:40,gain:.95,wet:.9,delay:.05}),e.burst(3.4,{from:240,to:30,gain:.5,wet:.9,delay:.5}),c==="spoon"&&e.tone(2350,{dur:1.1,gain:.08,wet:.8,lp:9e3})},crack(c){e.burst(.14,{from:6500,to:2200,gain:.3,color:"white",filter:"bandpass",q:2.5,wet:.5}),e.tone(1900-c*500,{dur:.35,gain:.07,glideTo:700,wet:.6,type:"triangle"})},weather(c){e.burst(1.1,{from:c==="frost"?5200:300,to:c==="frost"?900:1700,gain:.16,color:"white",filter:"bandpass",q:1.2,wet:.7}),e.tone({calm:294,storm:147,frost:587,fire:196}[c],{dur:1.6,gain:.07,type:"triangle",wet:.9,attack:.15})},seen(c){let f=s[Math.min(s.length-1,c-1)];e.tone(f,{dur:.9,gain:.09,wet:.9,type:"triangle"}),e.tone(f*1.5,{dur:1.1,gain:.06,delay:.1,wet:.9}),c>=8&&[523,659,784,1047,1319].forEach((u,h)=>e.tone(u,{dur:3,gain:.06,delay:.25+h*.12,wet:.95,attack:.2}))}}}function To(e){let o="",n=0,r=()=>ot().find(t=>t.component===e)??null;return{decide(t){let a=r();if(!a||a.read("status")!=="brewing")return null;let i=a.read("seen"),s=a.read("weather"),c=a.read("glass"),f,u=Ue.find(p=>_e[p].some(l=>!i.includes(l)));u?s!==u?(a.act("setWeather",u),f=`read("seen") → ${i.length} of 8 → act("setWeather", "${u}")`):i.includes(_e[u][0])?(a.act("stir",1,1),u==="frost"&&t-n>1.2&&(n=t,a.act("tap",.05,.02)),f=`read("glass") → spin ${Math.round(Math.abs(c.spin)+Math.abs(u==="frost"?c.gust:0))} → act("stir", 1) for ${_e[u][1]}`):f=`read("glass") → waiting for ${_e[u][0]} (temperature ${c.temperature})`:f='read("seen") → 8 of 8 → nothing left to do';let h=f.replace(/\d+(\.\d+)?/g,"#");return h===o?null:(o=h,f)}}}var Ie={title:"Storm in a Tea Glass",tag:"Four kinds of weather. One glass of tea.",story:"Pick the weather, then stir. Each weather has a second face that only shows when the tea is turning: there are eight things to meet in this glass.",start:"Pour the tea",howTouch:"Go round the glass with a thumb to stir. Tap the tea for a drop.",howMouse:"Drag round the glass to stir. Click the tea for a drop.",weather:{calm:"Calm",storm:"Storm",frost:"Frost",fire:"Fire"},icon:{calm:"☕",storm:"⛈",frost:"❄",fire:"🔥"},names:{steam:"Steam",whirlpool:"Whirlpool",thunder:"Thunderstorm",waterspout:"Waterspout",frost:"Hard frost",blizzard:"Blizzard",flambe:"Flambé",firewhirl:"Fire whirl"},hints:{calm:"Stir it. Hard.",storm:"Stir up the storm.",frost:"The tea is ice now: tap it, or stir the air.",fire:"Stir the flames.",done:"All eight. The glass is yours."},met:"met",almanac:"Almanac",sound:"Sound",quality:"Picture",high:"High",low:"Light",agent:"Let an agent brew",agentOn:"Agent is brewing",agentNote:"It only reads what the page declares readable and calls the four actions it declares.",loading:"Warming the glass"};function So(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let o=new URLSearchParams(location.search).get("q");if(o==="high"||o==="low")return o}catch{}return"high"}var Lt=()=>typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;function Ao(e){return e==="high"?Lt()?1.5:1.75:Lt()?1.1:1.25}function Co(e,o){let n=new URL(location.href);n.hash="",n.searchParams.set(e,o),location.href=n.toString()}function No(e=800){Vt().length>e&&An()}function Fo(e,o={}){globalThis.clarity={aiDiscover:ot,getAIAuditLog:Vt,clock:ye,game:()=>ot().find(n=>n.component===e)??null,...o}}var kr=0,ko=(e,o)=>({id:++kr,kind:e,text:o,born:Date.now()});function Ro(e,o,n){let r={turn:0,live:!1,x:0},t=null,a=0,i=0,s=-1,c=u=>{let h=e.getBoundingClientRect();return[(u.clientX-h.left)/h.width*2-1,-((u.clientY-h.top)/h.height*2-1),h.width/h.height]};e.addEventListener("pointerdown",u=>{s=u.pointerId,r.live=!0,i=0,a=performance.now(),t=null,r.turn=0;try{e.setPointerCapture(s)}catch{}}),e.addEventListener("pointermove",u=>{let[h,p,l]=c(u);if(r.x=h,!r.live||u.pointerId!==s)return;let d=o(),m=(h-d[0])*l,g=p-d[1],x=performance.now();if(Math.hypot(m,g)>.06){let w=Math.atan2(-g,m);if(t){let _=w-t.a;for(;_>Math.PI;)_-=2*Math.PI;for(;_<-Math.PI;)_+=2*Math.PI;let k=Math.max(.004,(x-t.t)/1e3);r.turn+=(_/k-r.turn)*.35,i+=Math.abs(_)}t={a:w,t:x}}});let f=u=>{if(u.pointerId===s){if(r.live&&i<.25&&performance.now()-a<350){let[h,p]=c(u);n(h,p)}r.live=!1,r.turn=0,t=null}};return e.addEventListener("pointerup",f),e.addEventListener("pointercancel",f),e.style.touchAction="none",r.settle=()=>{t&&performance.now()-t.t>140&&(r.turn*=.6)},r}function Lo({children:e}={}){return it(()=>{let o=ie("title"),n=ie(So()),r=ie("calm"),t=ie([]),a=ie({weather:"calm",temperature:.62,ice:0,spin:0,gust:0,funnel:0,spout:0,charge:0,strikes:0,struck:"",waves:0}),i=ie([]),s=ie(!0),c=ie(!1),f=ie(Lt()),u=ie(!1),h=ie([]),p=Ve(()=>Ie),l=Ve(()=>t.get().length>=8?Ie.hints.done:Ie.hints[r.get()]),d=Ve(()=>Ue.map(E=>({id:E,name:Ie.weather[E],icon:Ie.icon[E],on:E===r.get(),rest:t.get().includes(_e[E][0]),stirred:t.get().includes(_e[E][1])}))),m=Ve(()=>t.get().map(E=>Ie.names[E])),g=_o({quality:n.get()}),x=Eo(),w=To("TeaStorm"),_=[0,0],k=null,A=null,M=0,F=0;function T(){s.set(!s.get()),x.setMuted(!s.get())}function R(){u.set(!u.get()),h.set([])}function W(E){E!==n.get()&&Co("q",E)}function y(E,Q){i.set([ko(E,Q),...i.get()].slice(0,3))}function O(){if(k){let E=k.camera.project([0,te,0]);_[0]=E[0],_[1]=E[1]}return _}function V(E,Q){if(o.get()!=="brewing"||u.get())return;let le=g.pointOnTea(E,Q);le&&C(le.x,le.z)}function B(E){E.type==="strike"?x.strike(E.hit):E.type==="drop"?x.drop(E.size):E.type==="crack"?x.crack(E.cracks):E.type==="weather"?x.weather(E.name):E.type==="seen"&&o.get()==="brewing"&&(x.seen(E.count),y("met",p.get().names[E.name]+"  ·  "+E.count+" / 8"),E.count===8&&y("done",p.get().hints.done))}function D(E){let Q=g.sim;if(o.get()==="title"&&(Q.seen.length=0),A&&(A.settle(),A.live&&!u.get()&&o.get()==="brewing"&&Math.abs(A.turn)>.8&&Q.stir(Math.max(-1,Math.min(1,A.turn/7)),.25),g.lean(A.live||f.get()?0:A.x)),u.get()&&o.get()==="brewing"&&(F=F+E,F>.25)){F=0;let le=w.decide(ye.elapsed);le&&h.set([{id:Math.random(),text:le},...h.get()].slice(0,4)),No()}g.step(E,k?k.camera.aspect:1),x.update(Q,E),i.get().length&&Date.now()-i.get()[i.get().length-1].born>3800&&i.set(i.get().slice(0,-1)),M=M+E,!(M<.1)&&(M=0,r.get()!==Q.weather&&r.set(Q.weather),a.set(Q.report()),o.get()==="brewing"&&Q.seen.length!==t.get().length&&t.set(Q.seen.slice()))}function U(){x.start(),g.sim.seen.length=0,t.set([]),o.set("brewing"),ye.paused&&ye.resume()}function Y(E){o.get()==="brewing"&&g.sim.setWeather(E)&&r.set(E)}function v(E,Q){o.get()==="brewing"&&g.sim.stir(E,Q===void 0?3:Q)}function C(E,Q){o.get()==="brewing"&&g.sim.tap(E===void 0?0:E,Q===void 0?0:Q)}let S=hn({class:"tea-scene",root:g.root,dpr:Ve(()=>Ao(n.get())),camera:{fov:30,near:.3,far:40},effects:g.lens,onCreated:E=>{k=E,g.attach(E),A=Ro(E.canvas,O,V),c.set(!0)}}),L=re(()=>t.get().length),N=document.createElement("b");N.setAttribute("data-testid","met"),N.appendChild(L);let b=re(()=>"/ 8 "+p.get().met),I=document.createElement("span");I.appendChild(b);let z=document.createElement("div");z.className="tea-count",ne(()=>{Ce(z,"title",p.get().almanac)}),z.appendChild(N),z.appendChild(I);let G=document.createTextNode("🤖"),j=document.createElement("button");ne(()=>Ne(j,"tea-chip"+(u.get()?" on":""))),j.setAttribute("data-testid","agent"),j.addEventListener("click",E=>{R()}),ne(()=>{Ce(j,"title",p.get().agent)}),ne(()=>{Ce(j,"aria-label",p.get().agent)}),j.appendChild(G);let K=re(()=>s.get()?"🔊":"🔇"),q=document.createElement("button");q.className="tea-chip",q.addEventListener("click",E=>{T()}),ne(()=>{Ce(q,"aria-label",p.get().sound)}),q.appendChild(K);let X=re(()=>n.get()==="high"?"HQ":"LQ"),J=document.createElement("button");J.className="tea-chip text",J.addEventListener("click",E=>{W(n.get()==="high"?"low":"high")}),ne(()=>{Ce(J,"title",p.get().quality)}),ne(()=>{Ce(J,"aria-label",p.get().quality)}),J.appendChild(X);let P=document.createElement("div");P.className="tea-top",P.appendChild(j),P.appendChild(q),P.appendChild(J);let H=document.createElement("div");H.className="tea-hud",H.appendChild(z),H.appendChild(P);let $=Tt(()=>i.get(),E=>E?.id,(E,Q)=>{let le=re(()=>E.get().text),ue=document.createElement("div");return ne(()=>Ne(ue,"tea-toast "+E.get().kind)),ue.appendChild(le),Ge(ue)},i),fe=document.createElement("div");fe.className="tea-toasts",fe.setAttribute("aria-live","polite"),fe.appendChild($);let vt=Gt(()=>u.get()&&o.get()==="brewing",()=>{let E=re(()=>"🤖 "+p.get().agentOn),Q=document.createElement("b");Q.appendChild(E);let le=re(()=>p.get().agentNote),ue=document.createElement("p");ue.appendChild(le);let Ze=Tt(()=>h.get(),ve=>ve?.id,(ve,qe)=>{let ce=re(()=>ve.get().text),Je=document.createElement("li");return Je.appendChild(ce),Ge(Je)},h),we=document.createElement("ul");we.appendChild(Ze);let me=document.createElement("div");return me.className="tea-agent",me.appendChild(Q),me.appendChild(ue),me.appendChild(we),Ge(me)}),gt=re(()=>l.get()),yt=document.createElement("div");yt.className="tea-hint",yt.setAttribute("data-testid","hint"),yt.appendChild(gt);let zo=Tt(()=>d.get(),E=>E?.id,(E,Q)=>{let le=re(()=>E.get().icon),ue=document.createElement("i");ue.appendChild(le);let Ze=re(()=>E.get().name),we=document.createElement("span");we.appendChild(Ze);let me=document.createElement("u");ne(()=>Ne(me,E.get().rest?"met":""));let ve=document.createElement("u");ne(()=>Ne(ve,E.get().stirred?"met":""));let qe=document.createElement("em");qe.appendChild(me),qe.appendChild(ve);let ce=document.createElement("button");return ne(()=>Ne(ce,"tea-weather "+E.get().id+(E.get().on?" on":""))),ne(()=>{Ce(ce,"data-testid","weather-"+E.get().id)}),ce.addEventListener("click",Je=>{Y(E.get().id)}),ce.appendChild(ue),ce.appendChild(we),ce.appendChild(qe),Ge(ce)},d),zt=document.createElement("div");zt.className="tea-weathers",zt.appendChild(zo);let xt=document.createElement("div");xt.className="tea-bar",xt.appendChild(yt),xt.appendChild(zt);let Po=Gt(()=>o.get()==="title",()=>{let E=document.createTextNode("Clarity.js · @clarity-js/gl · made with the skill pack"),Q=document.createElement("div");Q.className="tea-kicker",Q.appendChild(E);let le=re(()=>p.get().title),ue=document.createElement("h1");ue.className="tea-title",ue.appendChild(le);let Ze=re(()=>p.get().tag),we=document.createElement("p");we.className="tea-tag",we.appendChild(Ze);let me=re(()=>p.get().story),ve=document.createElement("p");ve.className="tea-story",ve.appendChild(me);let qe=re(()=>p.get().start),ce=document.createElement("button");ce.className="tea-cta",ce.setAttribute("data-testid","start"),ce.addEventListener("click",Rr=>{U()}),ce.appendChild(qe);let Je=re(()=>f.get()?p.get().howTouch:p.get().howMouse),Dt=document.createElement("div");Dt.className="tea-how",Dt.appendChild(Je);let Te=document.createElement("div");Te.className="tea-panel",Te.appendChild(Q),Te.appendChild(ue),Te.appendChild(we),Te.appendChild(ve),Te.appendChild(ce),Te.appendChild(Dt);let Ot=document.createElement("div");return Ot.className="tea-overlay",Ot.appendChild(Te),Ge(Ot)}),Do=re(()=>p.get().loading),Oo=document.createTextNode("…"),wt=document.createElement("div");ne(()=>Ne(wt,"tea-loading"+(c.get()?" gone":""))),wt.appendChild(Do),wt.appendChild(Oo);let Wo=document.createTextNode("Clarity.js · own renderer"),Pt=document.createElement("div");Pt.className="tea-credit",Pt.appendChild(Wo);let pe=document.createElement("div");return ne(()=>Ne(pe,"tea is-"+r.get()+(o.get()==="brewing"?" is-brewing":""))),pe.appendChild(S),pe.appendChild(H),pe.appendChild(fe),pe.appendChild(vt),pe.appendChild(xt),pe.appendChild(Po),pe.appendChild(wt),pe.appendChild(Pt),qt(()=>{Fo("TeaStorm",{storm:g,sim:g.sim,scene:()=>k}),g.listen(E=>B(E)),Bn(E=>D(E))}),pe.__clarity_ai__={component:"TeaStorm",readable:{status:()=>{let E=be(o.get());return de({type:"read",component:"TeaStorm",field:"status",value:E}),E},weather:()=>{let E=be(r.get());return de({type:"read",component:"TeaStorm",field:"weather",value:E}),E},seen:()=>{let E=be(t.get());return de({type:"read",component:"TeaStorm",field:"seen",value:E}),E},glass:()=>{let E=be(a.get());return de({type:"read",component:"TeaStorm",field:"glass",value:E}),E}},snapshot:()=>{let E={status:be(o.get()),weather:be(r.get()),seen:be(t.get()),glass:be(a.get())};return de({type:"snapshot",component:"TeaStorm",value:E}),E},read(E){if(Object.prototype.hasOwnProperty.call(this.readable,E))return this.readable[E]();Cn("TeaStorm",E,"read")},actionable:{start:(...E)=>(de({type:"act",component:"TeaStorm",action:"start",args:E}),rt(()=>U(...E))),setWeather:(...E)=>(de({type:"act",component:"TeaStorm",action:"setWeather",args:E}),rt(()=>Y(...E))),stir:(...E)=>(de({type:"act",component:"TeaStorm",action:"stir",args:E}),rt(()=>v(...E))),tap:(...E)=>(de({type:"act",component:"TeaStorm",action:"tap",args:E}),rt(()=>C(...E)))},act(E,...Q){if(Object.prototype.hasOwnProperty.call(this.actionable,E))return this.actionable[E](...Q);throw de({type:"unknown_action",component:"TeaStorm",action:E}),new Error("[Clarity AI] Unknown action '"+E+"' on TeaStorm. Declared: start, setWeather, stir, tap")},batch(E){return E(this)},forbidden:[]},pe},"TeaStorm")}Tn(Lo,document.getElementById("app"));
