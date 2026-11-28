var Je=null,Pe=null,Dt=0,qt=!1,xo=1,At=new Set,st=class{constructor(n=Pe){this.id=xo++,this.parent=n,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=n?n.ctx:null,this.onError=null,n&&(n.children??(n.children=new Set)).add(this)}disposeChildren(){if(this.children){let n=[...this.children];this.children=null;for(let o=n.length-1;o>=0;o--)n[o].dispose()}if(this.disposers){let n=this.disposers;this.disposers=null;for(let o=n.length-1;o>=0;o--)try{n[o]()}catch(i){console.error("[Clarity cleanup]",i)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function ct(e,n,o){let i=Pe,t=Je;Pe=e,Je=n;try{return o()}finally{Pe=i,Je=t}}function bo(e,n){for(let o=n;o;o=o.parent)if(typeof o.onError=="function"){o.onError(e);return}throw e}function Mn(e){Je&&!Je.disposed&&(e._subscribers.add(Je),Je._deps.add(e))}function En(e){for(let n of[...e._subscribers])n._mark()}function Sn(){if(Dt>0||qt)return;qt=!0;let e=null,n=0;try{for(;At.size>0;){if(++n>1e5)throw At.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let o=[...At].sort((i,t)=>i.id-t.id);At.clear();for(let i of o)if(!i.disposed)try{i._run()}catch(t){e??(e=t)}}}finally{qt=!1}if(e)throw e}function Ot(e){for(let n of e._deps)n._subscribers.delete(e);e._deps.clear()}function Fe(e){let n=e,o=new Set,i=()=>{o.size&&(En(t),Sn())},t={get(){return Mn(t),n},set(s){return Object.is(n,s)||(n=s,i()),s},notify(){Bt++,i()},_notifyQuiet:i,update(s){return t.set(s(n))},peek(){return n},subscribe(s){let r=!0;return Le(()=>{let c=t.get();if(r){r=!1;return}_t(()=>s(c))})},_type:"signal",_subscribers:o};return t}function Le(e){let n=new st(Pe);n._type="effect",n._fn=e,n._deps=new Set,n._cleanup=null,n._mark=()=>{n.disposed||At.add(n)},n._run=()=>{if(!n.disposed){if(n.disposeChildren(),n._cleanup){let t=n._cleanup;n._cleanup=null;try{t()}catch(s){console.error("[Clarity effect cleanup]",s)}}Ot(n);try{let t=ct(n,n,e);typeof t=="function"&&(n._cleanup=t)}catch(t){bo(t,n.parent)}}};let o=n.dispose.bind(n);n.dispose=()=>{if(!n.disposed&&(o(),At.delete(n),Ot(n),n._cleanup)){let t=n._cleanup;n._cleanup=null;try{t()}catch(s){console.error("[Clarity effect cleanup]",s)}}},n._run();let i=()=>n.dispose();return i._effect=n,i}function $e(e){let n,i={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){i._dirty||(i._dirty=!0,En(i))},get(){return Mn(i),i._dirty&&(Ot(i),n=ct(Pe,i,e),i._dirty=!1),n},peek(){return i._dirty&&(Ot(i),n=ct(Pe,i,e),i._dirty=!1),n}};return i}function Yt(e){Dt++;try{return e()}finally{Dt--,Dt===0&&Sn()}}function _t(e){let n=Je;Je=null;try{return e()}finally{Je=n}}function It(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var Bt=0;function Tn(){return Pe}function Mt(e){return Pe&&(Pe.disposers??(Pe.disposers=[])).push(e),e}function Xt(e){Pe&&(Pe.mounts??(Pe.mounts=[])).push(e)}function Et(e){if(!e||e.disposed)return;if(e.children)for(let o of[...e.children])Et(o);if(e.mounted)return;e.mounted=!0;let n=e.mounts;if(e.mounts=null,!!n)for(let o of n)try{let i=ct(e,null,o);typeof i=="function"&&(e.disposers??(e.disposers=[])).push(i)}catch(i){console.error("[Clarity onMount]",i)}}var ht=new Set;function Jt(){return[...ht].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function kn(e,n,o={}){if(!n)throw new Error("[Clarity] mount: container element not found");n.innerHTML="";let i=new st(null),t;try{t=ct(i,null,()=>e(o))}catch(c){throw i.dispose(),c}if(!Ln(t))return i.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let s=t.nodeType===11?[...t.childNodes]:[t];n.appendChild(t);for(let c of s)c.__clarity_ai__&&ht.add(c);Et(i);for(let c of s)wo(c);let r=!1;return function(){if(!r){r=!0,i.dispose();for(let l of s)ht.delete(l),_o(l),l.parentNode&&l.parentNode.removeChild(l)}}}function wo(e){if(!e)return;let n=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of n)if(o.__clarity_ai__&&ht.add(o),typeof o.__clarity_mount__=="function"&&!o.__clarity_mounted__){o.__clarity_mounted__=!0;try{o.__clarity_mount__()}catch(i){console.error("[Clarity onMount]",i)}}}function _o(e){if(!e)return;let n=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of n)if(typeof o.__clarity_cleanup__=="function"&&!o.__clarity_cleaned__){o.__clarity_cleaned__=!0,ht.delete(o);try{o.__clarity_cleanup__()}catch(i){console.error("[Clarity onCleanup]",i)}}}var Mo=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Eo=/^(javascript|vbscript|data):/i,So=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function To(e,n){if(n==null||typeof n=="boolean"||!Mo.has(String(e).toLowerCase()))return n;let o=String(n).replace(/[\u0000-\u0020]+/g,"");return Eo.test(o)&&!So.test(o)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):n}var bn=null;function Cn(e){bn?bn._mounts.push(e):Pe?Xt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Nn=[],ko=new Set,Kt=!1;function et(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(wn):Object.fromEntries(Object.entries(e).map(([n,o])=>[n,wn(o)])))}catch{return Object.freeze(e)}}function wn(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function tt(e){let n=Object.freeze({...e,timestamp:Date.now()});return Nn.push(n),ko.forEach(o=>{try{o(n)}catch{}}),n}function Pn(e){return Yt(()=>{let n=Kt;Kt=!0;try{return e()}finally{Kt=n}})}function Rn(){return[...Nn]}var Vt=class extends Error{constructor(n,o={}){super(n),this.name="ClarityAIForbiddenError",this.component=o.component,this.field=o.field,this.kind=o.kind}};function Fn(e,n,o="access"){throw tt({type:"forbidden_"+o,component:e,field:n}),new Vt(`[Clarity AI] Forbidden: an agent attempted to ${o} '${n}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:n,kind:o})}var Co="http://www.w3.org/2000/svg",_n="http://www.w3.org/1999/xlink";function Ln(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function pt(e){if(e==null||e===!1||e===!0)return null;if(Ln(e))return e;if(Array.isArray(e)){let n=document.createDocumentFragment();for(let o of e.flat(1/0)){let i=pt(o);i&&n.appendChild(i)}return n}return document.createTextNode(String(e))}function yt(...e){if(e.length===1)return e[0]??null;let n=document.createDocumentFragment();for(let o of e)o&&n.appendChild(o);return n}function zn(e){let n=document.createComment(e),o=document.createComment("/"+e),i=document.createDocumentFragment();return i.appendChild(n),i.appendChild(o),{start:n,end:o,frag:i}}function No(e,n){let o=n.parentNode;if(!o)return;let i=e.nextSibling;for(;i&&i!==n;){let t=i.nextSibling;o.removeChild(i),i=t}}function Po(e,n){e&&n.parentNode&&n.parentNode.insertBefore(e,n)}function Dn(e){return!!(e&&e.isConnected)}function xt(e,n){let o=new st(Pe);o.name=n;let i=ct(o,null,e);return i&&typeof i=="object"&&i.nodeType===1&&(i.__clarity_owner__=o,i.__clarity_cleanup__=()=>o.dispose(),i.__clarity_mount__=()=>Et(o),i.__clarity_ai__&&((o.mounts??(o.mounts=[])).unshift(()=>{ht.add(i)}),(o.disposers??(o.disposers=[])).push(()=>{ht.delete(i)}))),i}function Ro(e,n,o="clarity:block"){let{start:i,end:t,frag:s}=zn(o),r=Pe,c=null,l,f=!0;return Le(()=>{let h=e();!f&&Object.is(h,l)||(f=!1,l=h,_t(()=>{c&&(c.dispose(),c=null),No(i,t),c=new st(r);let d=pt(ct(c,null,()=>n(h)));Po(d,t),Dn(t)&&Et(c)}))}),s}function St(e,n,o){return Ro(()=>!!e(),i=>i?n():o?o():null,"clarity:when")}function Bn(e,n,o,i){let{start:t,end:s,frag:r}=zn("clarity:list"),c=new st(Pe),l=[],f=new Map,h=Bt,d=v=>v.start??v.node,T=(v,k)=>{let P=s.parentNode;if(!P)return;if(!v.start){P.insertBefore(v.node,k);return}let D=v.start;for(;D;){let Y=D.nextSibling;if(P.insertBefore(D,k),D===v.end)break;D=Y}},S=v=>{v.owner.dispose();let k=s.parentNode;if(!v.start){v.node?.parentNode?.removeChild(v.node);return}let P=v.start;for(;P;){let D=P.nextSibling;if(P.parentNode?.removeChild(P),P===v.end)break;P=D}},b=(v,k,P)=>{let D={key:P,item:Fe(v),index:Fe(k),owner:new st(c),pos:-1};i&&i._type==="signal"&&(D.item._source=i);let Y=pt(ct(D.owner,null,()=>o(D.item,D.index)));if(Y||(Y=document.createTextNode("")),Y.nodeType===11){D.start=document.createComment("row"),D.end=document.createComment("/row");let ne=document.createDocumentFragment();ne.appendChild(D.start),ne.appendChild(Y),ne.appendChild(D.end),D.frag=ne}else D.node=Y;return D};return Le(()=>{let v=e();v==null?v=[]:Array.isArray(v)||(v=typeof v[Symbol.iterator]=="function"?Array.from(v):[]),_t(()=>{l.forEach((z,ee)=>{z.pos=ee});let k=h!==Bt,P=new Array(v.length),D=[];for(let z=0;z<v.length;z++){let ee=v[z],ce=n?n(ee,z):ee,ge=f.get(ce),ue=ge&&ge.length?ge.shift():null;ue?(k&&Object.is(ue.item.peek(),ee)?ue.item._notifyQuiet():ue.item.set(ee),ue.index.set(z)):(ue=b(ee,z,ce),D.push(ue)),P[z]=ue}for(let z of f.values())for(let ee of z)S(ee);let Y=P.map(z=>z.pos>=0&&!D.includes(z)?z.pos:-1),ne=Fo(Y),oe=s;for(let z=P.length-1;z>=0;z--){let ee=P[z];ee.frag?(s.parentNode?.insertBefore(ee.frag,oe),ee.frag=null):ne[z]||T(ee,oe),oe=d(ee)}l=P,h=Bt,f=new Map;for(let z of l){let ee=f.get(z.key);ee?ee.push(z):f.set(z.key,[z])}if(D.length&&Dn(s))for(let z of D)Et(z.owner)})}),r}function Fo(e){let n=e.length,o=new Array(n).fill(!1),i=[],t=new Array(n).fill(-1);for(let r=0;r<n;r++){let c=e[r];if(c<0)continue;let l=0,f=i.length;for(;l<f;){let h=l+f>>1;e[i[h]]<c?l=h+1:f=h}l>0&&(t[r]=i[l-1]),i[l]=r}let s=i.length?i[i.length-1]:-1;for(;s>=0;)o[s]=!0,s=t[s];return o}function ze(e){if(typeof e!="function")return pt(e)??document.createTextNode("");let n=null,o=null,i=s=>{if(!o){o=s;return}let r=o[0],c=r.parentNode;if(c){let l=new Set(s);for(let f of s)c.insertBefore(f,r);for(let f of o)!l.has(f)&&f.parentNode===c&&c.removeChild(f)}o=s};if(Le(()=>{let s=e();if(s==null||typeof s!="object"){let l=s==null?"":String(s);if(n&&o&&o.length===1&&o[0]===n){n.data!==l&&(n.data=l);return}n=document.createTextNode(l),i([n]);return}let r=pt(s),c=r?r.nodeType===11?[...r.childNodes]:[r]:[];c.length===0&&(c=[document.createTextNode("")]),n=null,i(c)}),o.length===1)return o[0];let t=document.createDocumentFragment();for(let s of o)t.appendChild(s);return t}function Tt(e,n,o){if(o==null||o===!1){n.startsWith("xlink:")?e.removeAttributeNS?.(_n,n.slice(6)):e.removeAttribute(n);return}let i=o===!0?"":To(n,String(o));n.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(_n,n,i):e.setAttribute(n,i)}function On(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(On).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(n=>e[n]).join(" "):String(e)}function lt(e,n,o){let i=[On(n),o].filter(Boolean).join(" ");e.namespaceURI===Co||typeof e.className!="string"?e.setAttribute("class",i):e.className!==i&&(e.className=i)}function In(e,n){if(n==null||n===!1){e.removeAttribute("style");return}if(typeof n=="string"){e.setAttribute("style",n);return}if(typeof n=="object"){e.style.cssText="";for(let[o,i]of Object.entries(n)){if(i==null||i===!1)continue;let t=o.startsWith("--")?o:o.replace(/[A-Z]/g,s=>"-"+s.toLowerCase());typeof e.style.setProperty=="function"?e.style.setProperty(t,String(i)):e.style[o]=i}}}var Oe={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,o){let i=Math.sin(o/2);return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=Math.cos(o/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,o){let i=n[0],t=n[1],s=n[2],r=n[3],c=o[0],l=o[1],f=o[2],h=o[3];return e[0]=i*h+r*c+t*f-s*l,e[1]=t*h+r*l+s*c-i*f,e[2]=s*h+r*f+i*l-t*c,e[3]=r*h-i*c-t*l-s*f,e},slerp(e,n,o,i){let t=o[0],s=o[1],r=o[2],c=o[3],l=n[0]*t+n[1]*s+n[2]*r+n[3]*c;l<0&&(l=-l,t=-t,s=-s,r=-r,c=-c);let f=1-i,h=i;if(l<.9995){let k=Math.acos(l),P=Math.sin(k);f=Math.sin((1-i)*k)/P,h=Math.sin(i*k)/P}let d=n[0]*f+t*h,T=n[1]*f+s*h,S=n[2]*f+r*h,b=n[3]*f+c*h,v=Math.hypot(d,T,S,b)||1;return e[0]=d/v,e[1]=T/v,e[2]=S/v,e[3]=b/v,e},look(e,n,o=[0,1,0]){let i=n[0],t=n[1],s=n[2],r=Math.hypot(i,t,s);if(r<1e-9)return e;i/=r,t/=r,s/=r;let c=o[1]*s-o[2]*t,l=o[2]*i-o[0]*s,f=o[0]*t-o[1]*i;r=Math.hypot(c,l,f),r<1e-6&&(c=1,l=0,f=0,r=1),c/=r,l/=r,f/=r;let h=t*f-s*l,d=s*c-i*f,T=i*l-t*c,S=c+d+s;if(S>0){let b=Math.sqrt(S+1)*2;e[3]=b/4,e[0]=(T-t)/b,e[1]=(i-f)/b,e[2]=(l-h)/b}else if(c>d&&c>s){let b=Math.sqrt(1+c-d-s)*2;e[3]=(T-t)/b,e[0]=b/4,e[1]=(h+l)/b,e[2]=(i+f)/b}else if(d>s){let b=Math.sqrt(1+d-c-s)*2;e[3]=(i-f)/b,e[0]=(h+l)/b,e[1]=b/4,e[2]=(t+T)/b}else{let b=Math.sqrt(1+s-c-d)*2;e[3]=(l-h)/b,e[0]=(i+f)/b,e[1]=(t+T)/b,e[2]=b/4}return e},fromEulerYXZ(e,n,o,i){let t=Math.cos(n/2),s=Math.cos(o/2),r=Math.cos(i/2),c=Math.sin(n/2),l=Math.sin(o/2),f=Math.sin(i/2);return e[0]=c*s*r+t*l*f,e[1]=t*l*r-c*s*f,e[2]=t*s*f-c*l*r,e[3]=t*s*r+c*l*f,e}},Se={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,o){let i=n[0],t=n[1],s=n[2],r=n[3],c=n[4],l=n[5],f=n[6],h=n[7],d=n[8],T=n[9],S=n[10],b=n[11],v=n[12],k=n[13],P=n[14],D=n[15];for(let Y=0;Y<4;Y++){let ne=o[Y*4],oe=o[Y*4+1],z=o[Y*4+2],ee=o[Y*4+3];e[Y*4]=i*ne+c*oe+d*z+v*ee,e[Y*4+1]=t*ne+l*oe+T*z+k*ee,e[Y*4+2]=s*ne+f*oe+S*z+P*ee,e[Y*4+3]=r*ne+h*oe+b*z+D*ee}return e},invert(e,n){let o=n[0],i=n[1],t=n[2],s=n[3],r=n[4],c=n[5],l=n[6],f=n[7],h=n[8],d=n[9],T=n[10],S=n[11],b=n[12],v=n[13],k=n[14],P=n[15],D=o*c-i*r,Y=o*l-t*r,ne=o*f-s*r,oe=i*l-t*c,z=i*f-s*c,ee=t*f-s*l,ce=h*v-d*b,ge=h*k-T*b,ue=h*P-S*b,J=d*k-T*v,I=d*P-S*v,q=T*P-S*k,G=D*q-Y*I+ne*J+oe*ue-z*ge+ee*ce;return G?(G=1/G,e[0]=(c*q-l*I+f*J)*G,e[1]=(t*I-i*q-s*J)*G,e[2]=(v*ee-k*z+P*oe)*G,e[3]=(T*z-d*ee-S*oe)*G,e[4]=(l*ue-r*q-f*ge)*G,e[5]=(o*q-t*ue+s*ge)*G,e[6]=(k*ne-b*ee-P*Y)*G,e[7]=(h*ee-T*ne+S*Y)*G,e[8]=(r*I-c*ue+f*ce)*G,e[9]=(i*ue-o*I-s*ce)*G,e[10]=(b*z-v*ne+P*D)*G,e[11]=(d*ne-h*z-S*D)*G,e[12]=(c*ge-r*J-l*ce)*G,e[13]=(o*J-i*ge+t*ce)*G,e[14]=(v*Y-b*oe-k*D)*G,e[15]=(h*oe-d*Y+T*D)*G,e):Se.identity(e)},perspective(e,n,o,i,t){let s=1/Math.tan(n/2),r=1/(i-t);return e.fill(0),e[0]=s/o,e[5]=s,e[10]=(t+i)*r,e[11]=-1,e[14]=2*t*i*r,e},ortho(e,n,o,i,t,s,r){let c=1/(n-o),l=1/(i-t),f=1/(s-r);return e.fill(0),e[0]=-2*c,e[5]=-2*l,e[10]=2*f,e[12]=(n+o)*c,e[13]=(t+i)*l,e[14]=(r+s)*f,e[15]=1,e},compose(e,n,o,i){let t=o[0],s=o[1],r=o[2],c=o[3],l=t+t,f=s+s,h=r+r,d=t*l,T=t*f,S=t*h,b=s*f,v=s*h,k=r*h,P=c*l,D=c*f,Y=c*h;return e[0]=(1-(b+k))*i[0],e[1]=(T+Y)*i[0],e[2]=(S-D)*i[0],e[3]=0,e[4]=(T-Y)*i[1],e[5]=(1-(d+k))*i[1],e[6]=(v+P)*i[1],e[7]=0,e[8]=(S+D)*i[2],e[9]=(v-P)*i[2],e[10]=(1-(d+b))*i[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,o,i=[0,1,0]){let t=n[0]-o[0],s=n[1]-o[1],r=n[2]-o[2],c=Math.hypot(t,s,r)||1;t/=c,s/=c,r/=c;let l=i[1]*r-i[2]*s,f=i[2]*t-i[0]*r,h=i[0]*s-i[1]*t;c=Math.hypot(l,f,h),c<1e-6&&(l=1,f=0,h=0,c=1),l/=c,f/=c,h/=c;let d=s*h-r*f,T=r*l-t*h,S=t*f-s*l;return e[0]=l,e[1]=f,e[2]=h,e[3]=0,e[4]=d,e[5]=T,e[6]=S,e[7]=0,e[8]=t,e[9]=s,e[10]=r,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,o){let i=o[0],t=o[1],s=o[2],r=n[3]*i+n[7]*t+n[11]*s+n[15]||1;return e[0]=(n[0]*i+n[4]*t+n[8]*s+n[12])/r,e[1]=(n[1]*i+n[5]*t+n[9]*s+n[13])/r,e[2]=(n[2]*i+n[6]*t+n[10]*s+n[14])/r,e}};var Un=`#version 300 es
`,Hn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,Zt=0,Qe=class{constructor({attributes:n={},index:o=null,count:i,instances:t,mode:s="triangles"}={}){this.id=++Zt,this.mode=s,this.attributes={};for(let[c,l]of Object.entries(n))this.attributes[c]={size:3,instanced:!1,dynamic:!1,version:1,...l};this.index=o?{data:o,version:1}:null;let r=Object.values(this.attributes).find(c=>!c.instanced);this.count=i??(o?o.length:r?r.data.length/r.size:0),this.instances=t,this._gpu=null}touch(n){return this.attributes[n].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function Ke({vertex:e,fragment:n,uniforms:o={},defines:i={},blend:t=null,depthTest:s=!0,depthWrite:r=!0,cull:c="back",polygonOffset:l=null,colorWrite:f=!0}){return{id:++Zt,vertex:e,fragment:n,uniforms:o,defines:i,blend:t,depthTest:s,depthWrite:r,cull:c,polygonOffset:l,colorWrite:f,_key:null}}var Ze=class{constructor({width:n,height:o=n,depth:i=0,data:t,format:s=i?"r8":"rgba8",filter:r="linear",wrap:c=i?"repeat":"clamp",mipmap:l=!1}){this.width=n,this.height=o,this.depth=i,this.data=t,this.format=s,this.filter=r,this.wrap=c,this.mipmap=l,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Re=class{constructor(n=null,o=null){this.geometry=n,this.material=o,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.skin=null,this.world=Se.create(),this._local=Se.create(),this._q=Oe.create()}add(...n){for(let o of n)o.parent?.remove(o),o.parent=this,this.children.push(o);return this}remove(n){let o=this.children.indexOf(n);return o>=0&&(this.children.splice(o,1),n.parent=null),this}updateWorld(n){Se.compose(this._local,this.position,this.quaternion||Oe.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),n?Se.multiply(this.world,n,this._local):this.world.set(this._local);for(let o of this.children)o.updateWorld(this.world)}},nt=class{constructor(){this.projection=Se.create(),this.world=Se.create(),this.view=Se.create(),this.viewProjection=Se.create(),this.inverseProjection=Se.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(n=this.fov,o=this.aspect,i=this.near,t=this.far){return this.fov=n,this.aspect=o,this.near=i,this.far=t,this.isOrtho=!1,Se.perspective(this.projection,n*Math.PI/180,o,i,t),this._sync()}ortho(n,o,i,t,s,r){return this.isOrtho=!0,this.near=s,this.far=r,Se.ortho(this.projection,n,o,i,t,s,r),this._sync()}place(n,o,i){return this.position[0]=n[0],this.position[1]=n[1],this.position[2]=n[2],Se.lookAt(this.world,n,o,i),this._sync()}shift(n,o,i){return this.position[0]+=n,this.position[1]+=o,this.position[2]+=i,this.world[12]+=n,this.world[13]+=o,this.world[14]+=i,this._sync()}_sync(){return Se.invert(this.view,this.world),Se.multiply(this.viewProjection,this.projection,this.view),Se.invert(this.inverseProjection,this.projection),this}project(n,o=[0,0,0]){return Se.transformPoint(o,this.viewProjection,n)}ray(n,o,i=[0,0,0],t=[0,0,0]){let s=Se.invert(jn,this.viewProjection),r=Se.transformPoint(Gn,s,[n,o,-1]),c=Se.transformPoint(Qn,s,[n,o,1]),l=c[0]-r[0],f=c[1]-r[1],h=c[2]-r[2],d=Math.hypot(l,f,h)||1;return i[0]=r[0],i[1]=r[1],i[2]=r[2],t[0]=l/d,t[1]=f/d,t[2]=h/d,{origin:i,direction:t}}toGround(n,o,i=0,t=[0,0,0]){let s=Se.invert(jn,this.viewProjection),r=Se.transformPoint(Gn,s,[n,o,-1]),c=Se.transformPoint(Qn,s,[n,o,1]),l=c[1]-r[1];if(Math.abs(l)<1e-9)return null;let f=(i-r[1])/l;return f<0?null:(t[0]=r[0]+(c[0]-r[0])*f,t[1]=i,t[2]=r[2]+(c[2]-r[2])*f,t)}},jn=Se.create(),Gn=[0,0,0],Qn=[0,0,0],Lo=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function $t(e,{alpha:n=!1,antialias:o=!1,preserveDrawingBuffer:i=!1}={}){let t=e.getContext("webgl2",{alpha:n,antialias:o,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");let s=Lo(t),r=new Map,c={calls:0,triangles:0,programs:0,frames:0,restored:0},l=null,f=e.width,h=e.height,d=null,T=!1,S=!1,b=0,v=new Set,k=new Set,P=()=>{S=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),t.pixelStorei(t.UNPACK_ALIGNMENT,1)};P(),e.addEventListener("webglcontextlost",p=>{p.preventDefault(),T=!0}),e.addEventListener("webglcontextrestored",()=>{P(),b++,r.clear(),c.programs=0,c.restored++,d=null,l=null;for(let p in G)G[p]=void 0;for(let p of v)p._make();t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,f,h),T=!1;for(let p of k)try{p()}catch(j){console.error("[clarity-gl] onRestore:",j)}});function D(p,j,se){let $=t.createShader(p);if(t.shaderSource($,j),t.compileShader($),!t.getShaderParameter($,t.COMPILE_STATUS)){let ae=t.getShaderInfoLog($)||"",le=+(ae.match(/ERROR: \d+:(\d+)/)||[])[1],pe=j.split(`
`),_=le?pe.slice(Math.max(0,le-3),le+2).map((xe,ve)=>`${Math.max(1,le-2)+ve}: ${xe}`).join(`
`):"";throw t.deleteShader($),new Error(`[clarity-gl] ${se} shader did not compile
${ae}
${_}`)}return $}function Y(p){p._key||(p._key=Object.entries(p.defines).map(([_,xe])=>`#define ${_} ${xe}
`).join("")+"\0"+p.vertex+"\0"+p.fragment);let j=r.get(p._key);if(j)return j;let se=Object.entries(p.defines).map(([_,xe])=>`#define ${_} ${xe}
`).join(""),$=D(t.VERTEX_SHADER,Un+se+Hn+p.vertex,"vertex"),ae=D(t.FRAGMENT_SHADER,Un+se+Hn+p.fragment,"fragment"),le=t.createProgram();if(t.attachShader(le,$),t.attachShader(le,ae),t.linkProgram(le),t.deleteShader($),t.deleteShader(ae),!t.getProgramParameter(le,t.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+t.getProgramInfoLog(le));j={id:++Zt,handle:le,uniforms:[],attributes:[],builtin:{}};let pe=0;for(let _=0,xe=t.getProgramParameter(le,t.ACTIVE_UNIFORMS);_<xe;_++){let ve=t.getActiveUniform(le,_),ke=ve.name.replace(/\[0\]$/,""),me=t.getUniformLocation(le,ve.name),a=ve.type,m,u=null;if(a===t.SAMPLER_2D||a===t.SAMPLER_2D_SHADOW||a===t.SAMPLER_3D||a===t.SAMPLER_CUBE)u={unit:pe++,target:a===t.SAMPLER_3D?t.TEXTURE_3D:a===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(a===t.FLOAT)m=ve.size>1?F=>t.uniform1fv(me,F):F=>t.uniform1f(me,F);else if(a===t.FLOAT_VEC2)m=F=>t.uniform2fv(me,F);else if(a===t.FLOAT_VEC3)m=F=>t.uniform3fv(me,F);else if(a===t.FLOAT_VEC4)m=F=>t.uniform4fv(me,F);else if(a===t.FLOAT_MAT4)m=F=>t.uniformMatrix4fv(me,!1,F);else if(a===t.FLOAT_MAT3)m=F=>t.uniformMatrix3fv(me,!1,F);else if(a===t.INT||a===t.BOOL)m=F=>t.uniform1i(me,F);else if(a===t.INT_VEC2)m=F=>t.uniform2iv(me,F);else continue;let g={name:ke,loc:me,set:m,sampler:u};ke==="modelMatrix"||ke==="viewMatrix"||ke==="projectionMatrix"||ke==="cameraPosition"||ke==="tBones"?j.builtin[ke]=g:j.uniforms.push(g)}for(let _=0,xe=t.getProgramParameter(le,t.ACTIVE_ATTRIBUTES);_<xe;_++){let ve=t.getActiveAttrib(le,_);ve.name.startsWith("gl_")||j.attributes.push({name:ve.name,loc:t.getAttribLocation(le,ve.name),columns:ve.type===t.FLOAT_MAT4?4:1})}return r.set(p._key,j),c.programs++,j}function ne(p){if(p._gpu&&p._gpu.gl===t&&p._gpu.gen===b)return p._gpu;let j=new Map,se=new Map,$=null,ae=0,le=0;return p._gpu={vaos:se,gl:t,gen:b,buffer(pe){let _=p.attributes[pe],xe=j.get(pe);return xe||(xe={handle:t.createBuffer(),version:0},j.set(pe,xe)),xe.version!==_.version&&(t.bindBuffer(t.ARRAY_BUFFER,xe.handle),xe.version===0||xe.bytes!==_.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,_.data,_.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),xe.bytes=_.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,_.data),xe.version=_.version),xe.handle},index(){return p.index?($||($=t.createBuffer()),ae!==p.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,$),t.bufferData(t.ELEMENT_ARRAY_BUFFER,p.index.data,t.STATIC_DRAW),ae=p.index.version,le=p.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),le):0},get indexBuf(){return $},free(){for(let pe of j.values())t.deleteBuffer(pe.handle);for(let pe of se.values())t.deleteVertexArray(pe);$&&t.deleteBuffer($)}}}function oe(p,j){let se=ne(p),$=se.vaos.get(j.id),ae=!$;ae&&($=t.createVertexArray(),se.vaos.set(j.id,$)),t.bindVertexArray($);for(let pe of j.attributes){let _=p.attributes[pe.name];if(!_){if(pe.columns===4)for(let me=0;me<4;me++)t.vertexAttrib4f(pe.loc+me,me===0?1:0,me===1?1:0,me===2?1:0,me===3?1:0);else{let me=pe.name==="color"||pe.name==="instanceColor"?1:0;t.vertexAttrib4f(pe.loc,me,me,me,pe.name==="skinWeight"?0:1)}continue}let xe=se.buffer(pe.name);if(!ae)continue;t.bindBuffer(t.ARRAY_BUFFER,xe);let ve=_.size/pe.columns,ke=pe.columns>1?_.size*4:0;for(let me=0;me<pe.columns;me++)t.enableVertexAttribArray(pe.loc+me),t.vertexAttribPointer(pe.loc+me,ve,t.FLOAT,!1,ke,me*ve*4),t.vertexAttribDivisor(pe.loc+me,_.instanced?1:0)}let le=se.index();return ae&&p.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,se.indexBuf),le}let z=(p,j,se,$)=>{let ae=j==="nearest"?t.NEAREST:t.LINEAR,le=se==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;t.texParameteri(p,t.TEXTURE_MIN_FILTER,$?t.LINEAR_MIPMAP_LINEAR:ae),t.texParameteri(p,t.TEXTURE_MAG_FILTER,ae),t.texParameteri(p,t.TEXTURE_WRAP_S,le),t.texParameteri(p,t.TEXTURE_WRAP_T,le),p===t.TEXTURE_3D&&t.texParameteri(p,t.TEXTURE_WRAP_R,le)};function ee({width:p,height:j,data:se=null,format:$="rgba8",filter:ae="linear",wrap:le="clamp",compare:pe=!1,mipmap:_=!1}){let[xe,ve,ke]=s[$],me=se,a={tex:null,target:t.TEXTURE_2D,width:p,height:j,update(m){me=m,t.bindTexture(t.TEXTURE_2D,a.tex),t.texSubImage2D(t.TEXTURE_2D,0,0,0,p,j,ve,ke,m),_&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(a.tex),v.delete(a)},_make(){a.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,a.tex),t.texImage2D(t.TEXTURE_2D,0,xe,p,j,0,ve,ke,me),_&&t.generateMipmap(t.TEXTURE_2D),z(t.TEXTURE_2D,$==="depth"&&!pe?"nearest":ae,le,_),pe&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL))}};return a._make(),v.add(a),a}function ce({size:p,data:j,filter:se="linear",wrap:$="repeat"}){let ae=j,le={tex:null,target:t.TEXTURE_3D,width:p,height:p,update(pe){ae=pe,t.bindTexture(t.TEXTURE_3D,le.tex),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,p,p,p,t.RED,t.UNSIGNED_BYTE,pe)},dispose(){t.deleteTexture(le.tex),v.delete(le)},_make(){le.tex=t.createTexture(),t.bindTexture(t.TEXTURE_3D,le.tex),t.texImage3D(t.TEXTURE_3D,0,t.R8,p,p,p,0,t.RED,t.UNSIGNED_BYTE,ae),z(t.TEXTURE_3D,se,$)}};return le._make(),v.add(le),le}function ge(p){let j=p._gpu;return!j||j.gl!==t?(j=p._gpu=p.depth?ce({size:p.width,data:p.data,filter:p.filter,wrap:p.wrap}):ee(p),j.version=p.version,j.gl=t):j.version!==p.version&&(j.update(p.data),j.version=p.version),j}function ue(p,j,{format:se="rgba16f",depth:$=!1,samples:ae=0,filter:le="linear",wrap:pe="clamp"}={}){p=Math.max(1,p|0),j=Math.max(1,j|0),se==="rgba16f"&&!S&&(se="rgba8");let _=$==="shadow",xe=[],ve={width:p,height:j,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){xe.forEach(ke=>ke()),xe=[],ve.texture?.dispose(),ve.depthTexture?.dispose(),v.delete(ve)},_make(){let ke=t.createFramebuffer();if(xe=[()=>t.deleteFramebuffer(ke)],ve.fbo=ve.draw=ke,ve.dirty=!1,t.bindFramebuffer(t.FRAMEBUFFER,ke),_?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,ve.texture.tex,0),ve.depthTexture)t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,ve.depthTexture.tex,0);else if($){let me=t.createRenderbuffer();xe.push(()=>t.deleteRenderbuffer(me)),t.bindRenderbuffer(t.RENDERBUFFER,me),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,p,j),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,me)}if(ae>0&&!_){let me=t.createFramebuffer(),a=t.createRenderbuffer(),m=Math.min(ae,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,me),t.bindRenderbuffer(t.RENDERBUFFER,a),t.renderbufferStorageMultisample(t.RENDERBUFFER,m,s[se][0],p,j),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,a);let u=null;$&&(u=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,u),t.renderbufferStorageMultisample(t.RENDERBUFFER,m,t.DEPTH_COMPONENT24,p,j),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,u)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(ve.draw=me,ve.resolveBits=t.COLOR_BUFFER_BIT|($==="texture"?t.DEPTH_BUFFER_BIT:0),xe.push(()=>{t.deleteFramebuffer(me),t.deleteRenderbuffer(a),u&&t.deleteRenderbuffer(u)})):(t.deleteFramebuffer(me),t.deleteRenderbuffer(a),u&&t.deleteRenderbuffer(u))}t.bindFramebuffer(t.FRAMEBUFFER,l?l.draw:null)}};return _||(ve.texture=ee({width:p,height:j,format:se,filter:le,wrap:pe})),($==="texture"||_)&&(ve.depthTexture=ee({width:p,height:j,format:"depth",compare:_,filter:_?"linear":"nearest"})),ve._make(),v.add(ve),ve}function J(p){!p||p.draw===p.fbo||!p.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,p.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,p.fbo),t.blitFramebuffer(0,0,p.width,p.height,0,0,p.width,p.height,p.resolveBits,t.NEAREST),p.dirty=!1)}function I(p=null){p!==l&&J(l),l=p,t.bindFramebuffer(t.FRAMEBUFFER,p?p.draw:null),t.viewport(0,0,p?p.width:f,p?p.height:h),p&&(p.dirty=!0)}function q(p=0,j=0,se=0,$=1,ae=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(p,j,se,$),t.clear(t.COLOR_BUFFER_BIT|(ae?t.DEPTH_BUFFER_BIT:0)),G.depthWrite=!0,G.colorWrite=!0}let G={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function he(p){G.blend!==p.blend&&(G.blend=p.blend,p.blend?(t.enable(t.BLEND),p.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),G.depthTest!==p.depthTest&&(G.depthTest=p.depthTest,p.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL)),G.depthWrite!==p.depthWrite&&(G.depthWrite=p.depthWrite,t.depthMask(p.depthWrite)),G.colorWrite!==p.colorWrite&&(G.colorWrite=p.colorWrite,t.colorMask(p.colorWrite,p.colorWrite,p.colorWrite,p.colorWrite)),G.cull!==p.cull&&(G.cull=p.cull,p.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(p.cull==="front"?t.FRONT:t.BACK)));let j=p.polygonOffset;G.offset!==j&&(G.offset=j,j?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(j[0],j[1])):t.disable(t.POLYGON_OFFSET_FILL))}function re(p,j){for(let se of p.uniforms){let $=j[se.name];if(!$)continue;let ae=$.value;se.sampler?(t.activeTexture(t.TEXTURE0+se.sampler.unit),t.bindTexture(se.sampler.target,ae?ae.tex||ge(ae).tex:null),t.uniform1i(se.loc,se.sampler.unit)):ae!=null&&se.set(ae)}}function Ae(p,j){let se=oe(p,j),$=p.count,ae=p.mode==="lines"?t.LINES:p.mode==="points"?t.POINTS:t.TRIANGLES;if(p.instances!==void 0){if(p.instances<=0)return;p.index?t.drawElementsInstanced(ae,$,se,0,p.instances):t.drawArraysInstanced(ae,0,$,p.instances),ae===t.TRIANGLES&&(c.triangles+=$/3*p.instances)}else p.index?t.drawElements(ae,$,se,0):t.drawArrays(ae,0,$),ae===t.TRIANGLES&&(c.triangles+=$/3);c.calls++}let be=null,we=0;function ie(p,j){j&&j._stamp!==we&&(j._stamp=we,j.update()),be??(be=new Ze({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+p.sampler.unit),t.bindTexture(t.TEXTURE_2D,ge(j?j.texture:be).tex),t.uniform1i(p.loc,p.sampler.unit)}let ye=[];function Ce(p){if(p.visible){p.geometry&&p.material&&ye.push(p);for(let j of p.children)Ce(j)}}function De(p,j,{override:se=null,layers:$=1}={}){if(!T){p.updateWorld(null),we++,ye.length=0,Ce(p),ye.sort((ae,le)=>!!ae.material.blend-!!le.material.blend||ae.order-le.order);for(let ae of ye){if(!(ae.layers&$))continue;let le=se||ae.material,pe=Y(le);d!==pe&&(t.useProgram(pe.handle),d=pe),he(le);let _=pe.builtin;_.modelMatrix&&_.modelMatrix.set(ae.world),_.viewMatrix&&_.viewMatrix.set(j.view),_.projectionMatrix&&_.projectionMatrix.set(j.projection),_.cameraPosition&&_.cameraPosition.set(j.position),_.tBones&&ie(_.tBones,ae.skin),re(pe,le.uniforms),Ae(ae.geometry,pe)}t.bindVertexArray(null)}}function Te(p,j){if(T)return;let se=Y(j);d!==se&&(t.useProgram(se.handle),d=se),he(j),se.builtin.tBones&&ie(se.builtin.tBones,null),re(se,j.uniforms),Ae(p,se),t.bindVertexArray(null)}return{gl:t,canvas:e,stats:c,texture:ee,texture3D:ce,target:ue,setTarget:I,clear:q,render:De,draw:Te,program:Y,get lost(){return T},onRestore(p){return k.add(p),()=>k.delete(p)},setSize(p,j){f=e.width=Math.max(1,Math.round(p)),h=e.height=Math.max(1,Math.round(j)),l||t.viewport(0,0,f,h)},get width(){return f},get height(){return h},dispose(){for(let p of r.values())t.deleteProgram(p.handle);r.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function en(e,n,o=10,{top:i=e,open:t=!1}={}){let s=n/2,r=[];for(let c=0;c<o;c++){let l=c/o*Math.PI*2,f=(c+1)/o*Math.PI*2,h=Math.sin(l),d=Math.cos(l),T=Math.sin(f),S=Math.cos(f),b=h*e,v=d*e,k=T*e,P=S*e,D=h*i,Y=d*i,ne=T*i,oe=S*i;e>0&&r.push(b,-s,v,k,-s,P,ne,s,oe),i>0&&r.push(b,-s,v,ne,s,oe,D,s,Y),!t&&(i>0&&r.push(0,s,0,D,s,Y,ne,s,oe),e>0&&r.push(0,-s,0,k,-s,P,b,-s,v))}return r}function tn(e=1,n=2){let o=(1+Math.sqrt(5))/2,i=[],t=n+1,s=[[-1,o,0],[1,o,0],[-1,-o,0],[1,-o,0],[0,-1,o],[0,1,o],[0,-1,-o],[0,1,-o],[o,0,-1],[o,0,1],[-o,0,-1],[-o,0,1]],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],c=(f,h,d)=>[f[0]+(h[0]-f[0])*d,f[1]+(h[1]-f[1])*d,f[2]+(h[2]-f[2])*d],l=f=>{let h=e/Math.hypot(f[0],f[1],f[2]);i.push(f[0]*h,f[1]*h,f[2]*h)};for(let f=0;f<r.length;f+=3){let h=s[r[f]],d=s[r[f+1]],T=s[r[f+2]],S=[];for(let b=0;b<=t;b++){let v=c(h,T,b/t),k=c(d,T,b/t),P=t-b,D=[];for(let Y=0;Y<=P;Y++)D.push(P===0?v:c(v,k,Y/P));S.push(D)}for(let b=0;b<t;b++)for(let v=0;v<2*(t-b)-1;v++){let k=v>>1;v%2===0?(l(S[b][k+1]),l(S[b+1][k]),l(S[b][k])):(l(S[b][k+1]),l(S[b+1][k+1]),l(S[b+1][k]))}}return i}function nn(e,n){let o=Math.cos(n),i=Math.sin(n);for(let t=0;t<e.length;t+=3){let s=e[t],r=e[t+1];e[t]=s*o-r*i,e[t+1]=s*i+r*o}return e}function on(e,n=0){let o=e.length/3,i=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let c=0;c<e.length;c+=9){let l=e[c+3]-e[c],f=e[c+4]-e[c+1],h=e[c+5]-e[c+2],d=e[c+6]-e[c],T=e[c+7]-e[c+1],S=e[c+8]-e[c+2];t[c/3]=f*S-h*T,t[c/3+1]=h*d-l*S,t[c/3+2]=l*T-f*d}if(n<=0){for(let c=0;c<o;c++){let l=Math.floor(c/3)*3,f=Math.hypot(t[l],t[l+1],t[l+2])||1;i[c*3]=t[l]/f,i[c*3+1]=t[l+1]/f,i[c*3+2]=t[l+2]/f}return i}let s=Math.cos(n*Math.PI/180),r=new Map;for(let c=0;c<o;c++){let l=Math.round(e[c*3]*1e4)+","+Math.round(e[c*3+1]*1e4)+","+Math.round(e[c*3+2]*1e4),f=r.get(l);f?f.push(c):r.set(l,[c])}for(let c of r.values())for(let l of c){let f=Math.floor(l/3)*3,h=Math.hypot(t[f],t[f+1],t[f+2])||1,d=0,T=0,S=0;for(let v of c){let k=Math.floor(v/3)*3,P=Math.hypot(t[k],t[k+1],t[k+2]);P>0&&(t[f]*t[k]+t[f+1]*t[k+1]+t[f+2]*t[k+2])/(h*P)>=s&&(d+=t[k],T+=t[k+1],S+=t[k+2])}let b=Math.hypot(d,T,S)||1;i[l*3]=d/b,i[l*3+1]=T/b,i[l*3+2]=S/b}return i}var zo=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Wn=null,Do=()=>Wn||(Wn=new Qe({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function kt(e,n={},{defines:o={},blend:i=null}={}){let t=Ke({vertex:zo,fragment:e,uniforms:n,defines:o,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(s,r=null){s.setTarget(r),s.draw(Do(),t)}}}var mt=4;function Ct(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let o=e.replace("#","");o.length===3&&(o=o[0]+o[0]+o[1]+o[1]+o[2]+o[2]),n=parseInt(o,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function Be(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Ct(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function Bo(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):Ct(e)}function rn(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:Se.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(mt*4)},uPointLight:{value:new Float32Array(mt*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},n=null,o=[0,0,0],i=[0,0,0],t=[0,0,0],s=null,r=null,c=[5,10,5],l=[0,0,0],f=()=>{for(let d=0;d<3;d++)e.uSkyLight.value[d]=i[d]+o[d],e.uGroundLight.value[d]=t[d]+o[d]},h={uniforms:e,sky(d="#ffffff",T="#000000",S=1){return i=Be(d).map(b=>b*S),t=Be(T).map(b=>b*S),f(),h},ambient(d="#ffffff",T=0){return o=Be(d).map(S=>S*T),f(),h},sun(d=[5,10,5],T="#ffffff",S=1,b=[0,0,0]){let v=[d[0]-b[0],d[1]-b[1],d[2]-b[2]],k=Math.hypot(v[0],v[1],v[2])||1,P=Be(T);return e.uSunDir.value=[v[0]/k,v[1]/k,v[2]/k],e.uSunLight.value=[P[0]*S,P[1]*S,P[2]*S],c=[d[0],d[1],d[2]],l=[b[0],b[1],b[2]],h},point(d,T,S="#ffffff",b=1,v=0,k=2){if(d<0||d>=mt)return h;let P=Be(S);return e.uPointPos.value.set([T[0],T[1],T[2],v],d*4),e.uPointLight.value.set([P[0]*b,P[1]*b,P[2]*b,k],d*4),h},fog(d,{near:T=0,far:S=0,density:b=0}={}){return n=d??null,e.uFog.value=d==null?[0,0,0]:[T,S,b],h.toScreen(e.uScreen.value>.5)},castShadows(d,T,{size:S=1024,extent:b=10,near:v=.5,far:k=200,layers:P=2,bias:D=.04}={}){(!s||s.size!==S||s.gl!==d.gl)&&(s?.target.dispose(),s={size:S,gl:d.gl,target:d.target(S,S,{depth:"shadow"}),camera:new nt,depth:Kn()});let Y=e.uSunDir.value,ne=s.camera,oe=Math.hypot(c[0]-l[0],c[1]-l[1],c[2]-l[2])||20;return ne.ortho(-b,b,-b,b,v,k),ne.place([l[0]+Y[0]*oe,l[1]+Y[1]*oe,l[2]+Y[2]*oe],l,Math.abs(Y[1])>.99?[0,0,1]:[0,1,0]),d.setTarget(s.target),d.clear(0,0,0,0),d.render(T,ne,{override:s.depth,layers:P}),e.uSunVP.value.set(ne.viewProjection),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/S,D],h},noShadows(d){return(!r||r.gl!==d.gl)&&(r={gl:d.gl,tex:d.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=r.tex,e.uSunShadow.value=[0,0,0],h},dispose(){s?.target.dispose(),r?.tex.dispose(),s=r=null},toScreen(d){return e.uScreen.value=d?1:0,n!=null&&(e.uFogColor.value=d?Bo(n):Be(n)),h}};return h}var qn=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,Oo=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${qn}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;var Kn=()=>Ke({vertex:Oo,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var Io=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var Uo=.1,We=[],Ut=new Set,gt=Fe(!1),Ht=null,Nt=0,Pt=0,an=1,ln=!1;function sn(e){if(!We.length)return;let n=We.slice();Yt(()=>{for(let o of n)if(!o.dead)try{o.fn(e,Pt)}catch(i){console.error("[Clarity frame]",i)}})}function cn(e,n){for(let o of[...Ut])try{o.render(e,n)}catch(i){console.error("[Clarity renderer]",i)}}function Ho(){if(ln||We.length&&!gt.peek())return!0;for(let e of Ut)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Rt(){Ht==null&&(Ht=Io(jo))}function jo(e){Ht=null;let n=Nt?Math.max(0,(e-Nt)/1e3):0;Nt=e,ln=!1;let o=gt.peek(),i=o?0:Math.min(n,Uo)*an;o||(Pt+=i,sn(i)),cn(i,!o&&We.length>0),Ho()?Rt():Nt=0}function un(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let o={fn:e,priority:Number(n.priority)||0,dead:!1},i=We.findIndex(s=>s.priority>o.priority);i<0&&(i=We.length),We.splice(i,0,o);let t=()=>{if(o.dead)return;o.dead=!0;let s=We.indexOf(o);s>=0&&We.splice(s,1)};return Tn()&&Mt(t),Rt(),t}var ot={get paused(){return gt.get()},pause(){gt.set(!0)},resume(){gt.peek()&&(gt.set(!1),Nt=0,Rt())},toggle(){gt.peek()?ot.resume():ot.pause()},get timeScale(){return an},set timeScale(e){let n=Number(e);an=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return Pt},get running(){return Ht!=null},get callbacks(){return We.length},step(e=1/60){let n=Math.max(0,Number(e)||0);Pt+=n,sn(n),cn(n,We.length>0)},advance(e,n=1/60){let o=Math.max(1e-4,Number(n)||.016666666666666666),i=Math.max(0,Number(e)||0),t=0;for(;i>1e-9&&t<1e6;){let s=Math.min(o,i);Pt+=s,sn(s),i-=s,t++}return cn(0,We.length>0),t},request(){ln=!0,Rt()}};function Vn(e){return Ut.add(e),Rt(),()=>{Ut.delete(e)}}var fn="clarity-gl",Ft=2,Xn=e=>It(e)||typeof e=="function",Ve=e=>It(e)?e.get():typeof e=="function"?e():e;function qe(e,n,o){n!==void 0&&(Xn(n)?Le(()=>{let i=Ve(n);_t(()=>o(i)),e.__glctx?.invalidate()}):o(n))}function dn(e){return It(e)&&(e=e.peek()),typeof e=="function"?e:null}var ut=(e,n=0)=>{let o=Number(e);return Number.isFinite(o)?o:n};function Go(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=ut(n[0]),e[1]=ut(n[1]),e[2]=ut(n[2]);return}"x"in n&&(e[0]=ut(n.x)),"y"in n&&(e[1]=ut(n.y)),"z"in n&&(e[2]=ut(n.z))}}function Qo(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function Jn(e){let n=e.__glnode;if(!n||e.__glkind==="scene")return;let o=Qo(e);if(!o){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==o.__glnode&&o.__glnode.add(n),e.__glparent=o.__glnode,e.__glctx=o.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function Zn(e){let n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var Yn=!1;function hn(e,n){!Yn&&typeof customElements<"u"&&(customElements.get(fn)||customElements.define(fn,class extends HTMLElement{connectedCallback(){Jn(this)}disconnectedCallback(){Zn(this)}}),Yn=!0);let o=document.createElement(fn);return o.setAttribute("data-kind",e),o.style.display="none",o.__glnode=n,o.__glkind=e,o}function pn(e,n){let o=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],i=pt(o);i&&e.appendChild(i)}var Wo=/^(position|rotation|scale)-([xyz])$/;function qo(e,n,o){let i=hn(e,n);qe(i,o.name,s=>{n.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",n.name)});for(let s of["position","rotation","scale"])o[s]!==void 0&&qe(i,o[s],r=>Go(n[s],r));for(let s of Object.keys(o)){let r=Wo.exec(s);r&&qe(i,o[s],c=>{n[r[1]]["xyz".indexOf(r[2])]=ut(c)})}qe(i,o.visible,s=>{n.visible=s!==!1}),qe(i,o.castShadow,s=>{n.layers=s?n.layers|Ft:n.layers&~Ft}),qe(i,o.renderOrder,s=>{n.order=ut(s)});let t=o.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),i}function mn(e={}){return xt(()=>{let n=qo("primitive",Ve(e.object)??new Re,{...e,object:void 0});return Xn(e.object)&&qe(n,e.object,o=>{let i=o??new Re;if(n.__glnode===i)return;let t=n.isConnected&&n.__glparent;t&&Zn(n),n.__glnode=i,t&&Jn(n)}),pn(n,e.children),n},"Primitive")}function gn(e={}){return xt(()=>{let n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+Ve(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";let o=document.createElement("canvas");o.style.display="block",o.style.width="100%",o.style.height="100%",o.style.outline="none",n.appendChild(o);let i=new nt,t=Ve(e.camera)||{};i.perspective(t.fov??50,1,t.near??.1,t.far??1e3);let s=e.root||new Re,r=Ve(e.lights)||rn(),c=null,l=null,f=!1,h=!0,d=0,T=null,S=null,b=[0,0,0],v=!1,k=new Set,P={canvas:o,el:n,camera:i,scene:s,lights:r,get renderer(){return c},get effects(){return l},get renders(){return d},get stats(){return c?c.stats:null},invalidate(){h=!0,c&&ot.request()},screenshot(J="image/png",I){return c?(ge(0),o.toDataURL(J,I)):""}},D={lights:r,invalidate:P.invalidate,_attached(J){Y(J.__glnode,I=>{I.light&&k.add(I)})},_detached(J){Y(J.__glnode,I=>k.delete(I))}},Y=(J,I)=>{I(J);for(let q of J.children)Y(q,I)},ne=hn("scene",s);ne.__glctx=D;let oe=[0,2,6],z=[0,0,0];i.place(oe,z),qe(ne,e.camera,J=>{J&&((J.fov!=null||J.near!=null||J.far!=null)&&i.perspective(J.fov??i.fov,i.aspect,J.near??i.near,J.far??i.far),J.position&&(oe[0]=J.position[0],oe[1]=J.position[1],oe[2]=J.position[2]),J.lookAt&&(z[0]=J.lookAt[0],z[1]=J.lookAt[1],z[2]=J.lookAt[2]),(J.position||J.lookAt)&&i.place(oe,z))}),qe(ne,e.background,J=>{b=J==null||J===!1?[0,0,0]:Ct(J)}),qe(ne,e.fog,J=>{J?r.fog(J.color??"#000000",{near:J.near??0,far:J.far??0,density:J.density??0}):r.fog(null)}),qe(ne,e.shadows,J=>{v=!!J}),pn(ne,e.children),n.appendChild(ne);let ee=[0,0,0];function ce(){s.updateWorld(null);let J=null,I=null,q=null,G=0;for(let he of k){let re=he.light;he.visible&&(re.kind==="sky"?J=re:re.kind==="ambient"?I=re:re.kind==="sun"?q=he:re.kind==="point"&&G<mt&&(ee[0]=he.world[12],ee[1]=he.world[13],ee[2]=he.world[14],r.point(G++,ee,re.color,re.intensity,re.distance,re.decay)))}for(;G<mt;G++)r.point(G,ee,"#000000",0);J?r.sky(J.color,J.groundColor,J.intensity):r.sky("#000000","#000000",0),I?r.ambient(I.color,I.intensity):r.ambient("#000000",0),q?r.sun([q.world[12],q.world[13],q.world[14]],q.light.color,q.light.intensity,q.light.target):r.sun([0,1,0],"#000000",0),q&&q.light.castShadow&&v?r.castShadows(c,s,{size:q.light.mapSize,extent:q.light.extent,layers:Ft}):r.noShadows(c)}P.light=ce;function ge(J){ce(),l?l.render(J):(c.setTarget(null),c.clear(b[0],b[1],b[2],1),c.render(s,i)),c.stats.frames++,d++}function ue(){if(!c)return;let J=n.clientWidth||300,I=n.clientHeight||150,q=Math.min(globalThis.devicePixelRatio||1,Number(Ve(e.dpr))||2);c.setSize(J*q,I*q),i.perspective(i.fov,J/I,i.near,i.far),l?.setPixelRatio?.(q),l?.setSize?.(J,I),P.invalidate()}return Cn(async()=>{try{c=$t(o,{antialias:!!Ve(e.antialias),alpha:!!Ve(e.alpha)})}catch(I){console.error(I?.message??I);return}c.onRestore(()=>P.invalidate()),r.noShadows(c);let J=dn(e.effects);if(J){try{l=await J({renderer:c,scene:s,camera:i,canvas:o,lights:r})}catch(I){console.error("[clarity-gl] the lens failed, drawing without it:",I?.message??I),l=null}if(f){l?.dispose?.();return}}r.toScreen(!l),typeof ResizeObserver<"u"?(S=new ResizeObserver(()=>ue()),S.observe(n)):addEventListener("resize",ue),ue(),T=Vn({needsFrame:()=>h||Ve(e.frameloop)==="always",render(I,q){if(!c)return;let G=Ve(e.frameloop)??"auto";(h||G==="always"||G==="auto"&&q)&&(h=!1,ge(I))}}),P.invalidate(),dn(e.onCreated)?.(P)}),Mt(()=>{f=!0,T?.(),S?.disconnect(),!S&&typeof removeEventListener=="function"&&removeEventListener("resize",ue),l?.dispose?.(),l=null,r.dispose(),c?.dispose(),c=null}),n},"Scene")}var bt=.016666666666666666,Ko=3,vn=.34,An=1.7;function jt(e=1){let n=e>>>0||1;return()=>(n^=n<<13,n^=n>>>17,n^=n<<5,(n>>>0)/4294967296)}var Ye=(e,n)=>{let o=Math.hypot(e,n);return .07*o*o+(o>An?.32*(o-An)*(o-An):0)};function $n(e,{seed:n=7,spacing:o=.06}={}){let i=jt(n),t=[],s=0;for(let a of e){let m=Math.max(12,Math.round(a.length/o)+1);t.push({sp:a,start:s,n:m,spacing:a.length/(m-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:a.speed,bias:0,biasT:0}),s+=m}let r=new Float32Array(s*3),c=new Float32Array(s*3),l=new Float32Array(s),f=new Float32Array(s),h=new Uint16Array(s),d=new Uint16Array(s),T=new Uint8Array(s),S=(a,m)=>{let u=a.radius;if(m>.78)return u*(.18+.82*Math.pow((1-m)/.22,.85));let g=a.headLen*u/a.length;return m<g?u*(.82+.25*Math.sin(Math.PI*Math.min(1,m/g))):m<g*1.6?u*.86:u*(.9+.1*Math.sin(Math.PI*Math.min(1,(m-g)/.6)))};t.forEach((a,m)=>{a.bendMax=new Float32Array(a.n),a.strut=[new Float32Array(a.n),new Float32Array(a.n)];let u=a.sp.radius;a.nHead=Math.max(2,Math.round(a.sp.headLen*u/a.spacing)),a.trailTurn=a.spacing/(2.2*u),a.neck=Math.min(a.n-2,Math.max(a.nHead+6,Math.round(Math.sqrt(15*(2.4*u+.06)*u)/a.spacing)));for(let g=0;g<a.n;g++){let F=a.start+g;h[F]=m,d[F]=g;let B=S(a.sp,g/(a.n-1));l[F]=B,f[F]=1/(.4+(a.sp.radius/.1)**2);let fe=Math.max(2,Math.round(a.sp.headLen*a.sp.radius/a.spacing)),X=g<=fe+3?a.sp.radius*1.25:Math.max(B,a.sp.radius*.6),A=Math.min(1.1,a.spacing/(X*2.3));a.bendMax[g]=a.spacing*Math.sin(A/2);let M=a.spacing/A;a.strut[0][g]=2*M*Math.sin(Math.min(Math.PI/2,2*a.spacing/(2*M)))*.98,a.strut[1][g]=2*M*Math.sin(Math.min(Math.PI/2,3*a.spacing/(2*M)))*.98}}),t.forEach((a,m)=>{let u=(i()-.5)*.5,g=(i()-.5)*.5,F=i()*Math.PI*2,B=Math.max(.25+i()*.3,a.sp.radius*2.6),fe=i()<.5?1:-1,X=.25+m*.22;for(let L=0;L<a.n;L++){let y=(a.start+L)*3,x=a.spacing/Math.max(.2,B);F+=fe*x,B=Math.min(1,B+.0035+(i()-.5)*.004),r[y]=u+Math.cos(F)*B,r[y+2]=g+Math.sin(F)*B,r[y+1]=X+Math.sin(L*.11+m)*.06}let A=a.start*3,M=(a.start+1)*3;a.heading=Math.atan2(r[A+2]-r[M+2],r[A]-r[M]),b(a)}),c.set(r);function b(a){let m=a.n+16;a.trail||(a.trail=new Float32Array(m*3)),a.trailLen=0,a.trailHead=0,a.tp=null;for(let u=a.n-1;u>=1;u--)v(a,r[(a.start+u)*3],r[(a.start+u)*3+1],r[(a.start+u)*3+2],!0)}function v(a,m,u,g,F=!1){if(!Number.isFinite(m+u+g))return!1;if(!F&&a.trailLen>=2){let B=P(a,0),fe=P(a,1),X=a.trail,A=X[B]-X[fe],M=X[B+1]-X[fe+1],L=X[B+2]-X[fe+2],y=Math.hypot(A,M,L),x=m-X[B],E=u-X[B+1],R=g-X[B+2],C=Math.hypot(x,E,R);if(y>1e-6&&C>1e-6){A/=y,M/=y,L/=y,x/=C,E/=C,R/=C;let U=Math.max(-1,Math.min(1,A*x+M*E+L*R)),N=Math.acos(U),V=Math.min(C,a.spacing*1.25),te=a.trailTurn*(V/a.spacing);if(N>te){if(N>1.75)return!1;let H=x-A*U,w=E-M*U,K=R-L*U,Q=Math.hypot(H,w,K)||1;H/=Q,w/=Q,K/=Q;let O=a.spacing/a.trailTurn,Z=X[B]+H*O-m,de=X[B+1]+w*O-u,_e=X[B+2]+K*O-g;if(Z*Z+de*de+_e*_e<O*O*.96)return!1;let Ee=Math.cos(te),Ge=Math.sin(te);m=X[B]+(A*Ee+H*Ge)*V,u=X[B+1]+(M*Ee+w*Ge)*V,g=X[B+2]+(L*Ee+K*Ge)*V}else C>V&&(m=X[B]+x*V,u=X[B+1]+E*V,g=X[B+2]+R*V)}}return k(a,m,u,g),!0}function k(a,m,u,g){let F=a.trail.length/3;a.trailHead=(a.trailHead+1)%F;let B=a.trailHead*3;a.trail[B]=m,a.trail[B+1]=u,a.trail[B+2]=g,a.trailLen=Math.min(F,a.trailLen+1)}function P(a,m){let u=a.trail.length/3;return((a.trailHead-Math.min(m,a.trailLen-1))%u+u)%u*3}let D=16,Y=10,ne=16,oe=-D*vn/2,z=-.6,ee=-ne*vn/2,ce=D*Y*ne,ge=new Int32Array(ce+1),ue=new Int32Array(s),J=new Int32Array(s),I=(a,m,u)=>Math.max(0,Math.min(u-1,Math.floor((a-m)/vn)));function q(){ge.fill(0);for(let m=0;m<s;m++){let u=(I(r[m*3+1],z,Y)*ne+I(r[m*3+2],ee,ne))*D+I(r[m*3],oe,D);ue[m]=u,ge[u+1]++}for(let m=0;m<ce;m++)ge[m+1]+=ge[m];let a=ge.slice(0,ce);for(let m=0;m<s;m++)J[a[ue[m]]++]=m}function G(){q(),T.fill(0);for(let a=0;a<s;a++){let m=r[a*3],u=r[a*3+1],g=r[a*3+2],F=I(m,oe,D),B=I(u,z,Y),fe=I(g,ee,ne),X=h[a],A=d[a];for(let M=-1;M<=1;M++){let L=B+M;if(!(L<0||L>=Y))for(let y=-1;y<=1;y++){let x=fe+y;if(!(x<0||x>=ne))for(let E=-1;E<=1;E++){let R=F+E;if(R<0||R>=D)continue;let C=(L*ne+x)*D+R;for(let U=ge[C];U<ge[C+1];U++){let N=J[U];if(N<=a)continue;let V=l[a]+l[N];if(h[N]===X&&Math.abs(d[N]-A)*t[X].spacing<V*1.6+.02)continue;let te=r[N*3]-m,H=r[N*3+1]-u,w=r[N*3+2]-g,K=te*te+H*H+w*w;if(K>=V*V||K<1e-12)continue;let Q=Math.sqrt(K),O=(V-Q)/Q,Z=f[a]/(f[a]+f[N]);A===0&&t[X].held<0?Z*=.5:d[N]===0&&t[h[N]].held<0&&(Z=1-(1-Z)*.5);let de=1-Z;r[a*3]-=te*O*Z,r[a*3+1]-=H*O*Z,r[a*3+2]-=w*O*Z,r[N*3]+=te*O*de,r[N*3+1]+=H*O*de,r[N*3+2]+=w*O*de,T[a]=1,T[N]=1,A===0&&(r[a*3+1]+=(V-Q)*.3),d[N]===0&&(r[N*3+1]+=(V-Q)*.3)}}}}}}function he(){for(let a of t)for(let m=0;m<2*(a.n-1);m++){let u=m<a.n-1?m:2*(a.n-1)-1-m,g=(a.start+u)*3,F=g+3,B=r[F]-r[g],fe=r[F+1]-r[g+1],X=r[F+2]-r[g+2],A=Math.hypot(B,fe,X)||1e-6,M=(A-a.spacing)/A,L=a.held>=0?.5:u===0?0:.5,y=1-L;r[g]+=B*M*L,r[g+1]+=fe*M*L,r[g+2]+=X*M*L,r[F]-=B*M*y,r[F+1]-=fe*M*y,r[F+2]-=X*M*y}}function re(){for(let a of t){{let m=a.nHead,u=a.start*3,g=(a.start+m)*3;for(let F=1;F<m;F++){let B=F/m,fe=(a.start+F)*3;for(let X=0;X<3;X++)r[fe+X]+=(r[u+X]+(r[g+X]-r[u+X])*B-r[fe+X])*.6}}for(let m=2;m<=3;m++)for(let u=0;u<a.n-m;u++){let g=(a.start+u)*3,F=g+m*3,B=r[F]-r[g],fe=r[F+1]-r[g+1],X=r[F+2]-r[g+2],A=Math.hypot(B,fe,X),M=a.strut[m-2][u];if(A>=M||A<1e-7)continue;let L=(A-M)/A*.5,y=u===0&&a.held<0?0:.5,x=1-y;r[g]+=B*L*y*2,r[g+1]+=fe*L*y*2,r[g+2]+=X*L*y*2,r[F]-=B*L*x*2,r[F+1]-=fe*L*x*2,r[F+2]-=X*L*x*2}for(let m=0;m<2;m++)for(let u=1;u<a.n-1;u++){let g=m===0?u:a.n-1-u,F=(a.start+g-1)*3,B=F+3,fe=F+6,X=(r[F]+r[fe])*.5,A=(r[F+1]+r[fe+1])*.5,M=(r[F+2]+r[fe+2])*.5,L=r[B]-X,y=r[B+1]-A,x=r[B+2]-M,E=Math.hypot(L,y,x),R=a.bendMax[g];if(E<=R)continue;let C=(E-R)/E,U=g-1===0&&a.held<0?0:.25;r[B]-=L*C*.5,r[B+1]-=y*C*.5,r[B+2]-=x*C*.5,r[F]+=L*C*U,r[F+1]+=y*C*U,r[F+2]+=x*C*U,r[fe]+=L*C*.25,r[fe+1]+=y*C*.25,r[fe+2]+=x*C*.25}}}function Ae(a,m){for(let u=0;u<2;u++){let g=m,F=u===0?1:-1;for(let B=g;B>=0&&B<a.n-1&&B+F>=0&&B+F<a.n;B+=F){let fe=(a.start+B)*3,X=(a.start+B+F)*3,A=r[X]-r[fe],M=r[X+1]-r[fe+1],L=r[X+2]-r[fe+2],y=Math.hypot(A,M,L)||1e-6;if(y<=a.spacing*1.02)continue;let x=(y-a.spacing)/y;r[X]-=A*x,r[X+1]-=M*x,r[X+2]-=L*x}}}function be(){for(let a=0;a<s;a++){let m=a*3,u=r[m],g=r[m+2],F=Ye(u,g)+l[a]*.72;r[m+1]<F&&(r[m+1]=F,c[m]+=(r[m]-c[m])*.35,c[m+2]+=(r[m+2]-c[m+2])*.35,T[a]=1);let B=Math.hypot(u,g);B>2.3&&(r[m]*=2.3/B,r[m+2]*=2.3/B)}}let we={active:!1,x:0,y:0,z:0},ie={snake:-1,node:-1,x:0,y:0,z:0},ye=0;function Ce(a,m,u){if(a.held>=0)return;let g=a.start*3,F=r[g],B=r[g+2];a.wander+=u*.35,a.goalA+=u*.05*(m%2?1:-1);let fe=Math.cos(a.goalA)*a.goalR,X=Math.sin(a.goalA)*a.goalR,A=Math.atan2(X-B,fe-F),M=.6,L=Math.hypot(F,B);if(L>.95&&(A=Math.atan2(-B,-F),M=2.4*(L-.95)/.4+.6),a.curious=0,we.active&&a.sp.id!=="gaboon"){let O=Math.hypot(we.x-F,we.z-B);O<1.1&&(a.curious=1-O/1.1,A=Math.atan2(we.z-B,we.x-F),M=1.6*a.curious)}let y=A-a.heading;y=Math.atan2(Math.sin(y),Math.cos(y));let x=Math.sin(a.wander*1.7+m)*.8+Math.sin(a.wander*.63+m*3.1)*.6,E=Math.min(1.6,Math.max(.18,a.adv/(2.4*a.sp.radius)));a.biasT>0&&(a.biasT-=u),a.heading+=Math.max(-E,Math.min(E,y*M+x*.9+(a.biasT>0?a.bias*2.5:0)))*u,a.nextPause-=u,a.pause>0?(a.pause-=u,a.pause<=0&&(a.nextPause=4+i()*10)):a.nextPause<=0&&(a.pause=1.5+i()*3.5);let R=a.pause>0?0:1;a.speedMul+=(R-a.speedMul)*Math.min(1,u*2.5),a.liftTarget=a.pause>0?.6:a.curious>.2?.8*a.curious:.08,a.lift+=(a.liftTarget-a.lift)*Math.min(1,u*1.5);let C=a.sp.speed*a.speedMul*(1+a.curious*.4);a.want=C*u;let U=Math.cos(a.heading)*C*u,N=Math.sin(a.heading)*C*u;r[g]+=U,c[g]+=U,r[g+2]+=N,c[g+2]+=N,a.moved+=C*u,a.tp||(a.tp=[r[g],r[g+1],r[g+2]]);let V=Math.min(1,(C*u+.002)/(a.sp.radius*.9));a.tp[0]+=(r[g]-a.tp[0])*V,a.tp[1]+=(r[g+1]-a.tp[1])*V,a.tp[2]+=(r[g+2]-a.tp[2])*V;let te=P(a,0),H=a.tp[0]-a.trail[te],w=a.tp[1]-a.trail[te+1],K=a.tp[2]-a.trail[te+2],Q=H*H+w*w+K*K;if(Q>=a.spacing*a.spacing&&!v(a,a.tp[0],a.tp[1],a.tp[2])&&Q>a.spacing*a.spacing*36){let Z=a.tp;b(a),a.tp=Z}a.flickRate=1+a.curious*3+(a.pause>0?1:0),a.nextFlick-=u*a.flickRate,a.flick>0&&(a.flick=Math.max(0,a.flick-u*2.2)),a.nextFlick<=0&&(a.flick=1,a.nextFlick=1.2+i()*3)}function De(a){if(a.held>=0)return;let m=r[a.start*3],u=r[a.start*3+1],g=r[a.start*3+2],F=0,B=P(a,0),fe=Math.cos(a.heading),X=Math.sin(a.heading);for(;F<a.trailLen-2&&F<12&&(m-a.trail[B])*fe+(g-a.trail[B+2])*X<a.spacing*.35;)F++,B=P(a,F);let A=a.trail[B],M=a.trail[B+1],L=a.trail[B+2],y=Math.hypot(A-m,M-u,L-g),x=0;for(let N=1;N<a.n;N++){let V=a.spacing;for(;y-x<V&&F<a.trailLen-1;)V-=y-x,m=A,u=M,g=L,F++,B=P(a,F),A=a.trail[B],M=a.trail[B+1],L=a.trail[B+2],y=Math.hypot(A-m,M-u,L-g),x=0;x+=V;let te=y>1e-6?Math.min(1,x/y):0,H=m+(A-m)*te,w=u+(M-u)*te,K=g+(L-g)*te,Q=(a.start+N)*3,O=.22,Z=.08,de=(H-r[Q])*O,_e=(K-r[Q+2])*O,Ee=(w-r[Q+1])*Z;r[Q]+=de,c[Q]+=de,r[Q+2]+=_e,c[Q+2]+=_e,r[Q+1]+=Ee,c[Q+1]+=Ee}let E=a.neck,R=r[(a.start+E)*3+1],C=a.sp.radius,U=a.lift*C*(a.sp.id==="gaboon"?0:1.2)+a.climb*(.06+C*1.2);for(let N=0;N<E;N++){let V=(a.start+N)*3+1,te=1-N/E,H=R+U*te*te*(3-2*te);if(r[V]<H){let w=(H-r[V])*.12;r[V]+=w,c[V]+=w}}}function Te(a=bt){ye+=a;let m=.985;for(let u of t){let g=u.start*3;u.hx0=r[g],u.hz0=r[g+2]}for(let u=0;u<s;u++){let g=u*3,B=t[h[u]].held>=0?m:d[u]===0?0:.55,fe=(r[g]-c[g])*B,X=(r[g+1]-c[g+1])*m,A=(r[g+2]-c[g+2])*B;c[g]=r[g],c[g+1]=r[g+1],c[g+2]=r[g+2],r[g]+=fe,r[g+1]+=X-14*a*a,r[g+2]+=A}t.forEach((u,g)=>Ce(u,g,a));for(let u of t)De(u);if(ie.snake>=0){let u=(t[ie.snake].start+ie.node)*3;r[u]+=(ie.x-r[u])*.6,r[u+1]+=(ie.y-r[u+1])*.6,r[u+2]+=(ie.z-r[u+2])*.6}for(let u=0;u<Ko;u++)he(),G(),be(),he(),re();if(he(),ie.snake>=0){let u=t[ie.snake],g=(u.start+ie.node)*3,F=Math.max(ie.y,Ye(ie.x,ie.z)+l[g/3]),B=ie.x-r[g],fe=F-r[g+1],X=ie.z-r[g+2],A=Math.hypot(B,fe,X),M=.05;A>M&&(B*=M/A,fe*=M/A,X*=M/A),r[g]+=B,r[g+1]+=fe,r[g+2]+=X;for(let L=0;L<6;L++)Ae(u,ie.node)}for(let u=0;u<s;u++){let g=u*3,F=t[h[u]].held>=0?.06:.022,B=r[g]-c[g],fe=r[g+1]-c[g+1],X=r[g+2]-c[g+2],A=Math.hypot(B,fe,X);if(A>F){let M=F/A;r[g]=c[g]+B*M,r[g+1]=c[g+1]+fe*M,r[g+2]=c[g+2]+X*M}r[g+1]-c[g+1]>.012&&(c[g+1]=r[g+1]-.012)}for(let u of t){if(u.held>=0||u.want<1e-5){u.climb*=.97;continue}let g=u.start*3,F=((r[g]-u.hx0)*Math.cos(u.heading)+(r[g+2]-u.hz0)*Math.sin(u.heading))/u.want;u.block+=((F<.45?1:0)-u.block)*.06,u.climb+=((u.block>.35?1:0)-u.climb)*(u.block>.35?.05:.015),u.adv+=(Math.max(0,F)*u.want/a-u.adv)*.08,u.stuck=u.block>.8?u.stuck+a:0,u.stuck>2.5&&(u.bias=i()<.5?-1:1,u.biasT=3,u.stuck=0)}for(let u of t)if(u.held>=0){let g=u.start*3,F=g+3;u.heading=Math.atan2(r[g+2]-r[F+2],r[g]-r[F])}}let p=0;function j(a){p+=Math.min(a,.1);let m=0;for(;p>=bt&&m<4;)Te(bt),p-=bt,m++;return m===4&&(p=0),m}function se(a,m,u,g,F,B,fe=1.25){let X=null;for(let A=0;A<s;A++){let M=r[A*3]-a,L=r[A*3+1]-m,y=r[A*3+2]-u,x=M*g+L*F+y*B;if(x<=0)continue;let E=M-g*x,R=L-F*x,C=y-B*x,U=l[A]*fe,N=E*E+R*R+C*C;if(N>U*U)continue;let V=x-Math.sqrt(U*U-N)/fe;(!X||V<X.t)&&(X={t:V,snake:h[A],node:d[A],x:a+g*V,y:m+F*V,z:u+B*V})}return X}function $(a,m,u,g,F){let B=t[a];B.held=m,B.pause=0,ie.snake=a,ie.node=m,ie.x=u,ie.y=g,ie.z=F}function ae(a,m,u){ie.x=a,ie.y=m,ie.z=u}function le(){if(ie.snake<0)return;let a=t[ie.snake];a.held=-1;let m=a.start*3,u=m+3;a.heading=Math.atan2(r[m+2]-r[u+2],r[m]-r[u]),a.pause=.6,a.liftTarget=.5,b(a),ie.snake=-1,ie.node=-1}function pe(a,m=0,u=0,g=0){we.active=a,we.x=m,we.y=u,we.z=g}function _(){return Array.from(r,a=>Math.round(a*1e3))}function xe(a){if(!a||a.length!==r.length)return!1;for(let m=0;m<r.length;m++)r[m]=a[m]/1e3;c.set(r);for(let m of t){let u=m.start*3,g=u+3;m.heading=Math.atan2(r[u+2]-r[g+2],r[u]-r[g]),m.held=-1,m.pause=0,m.lift=0,m.climb=0,m.block=0,m.stuck=0,b(m)}return!0}function ve(a){let m=Math.round(a/bt);for(let u=0;u<m;u++)Te(bt)}function ke(a){let m=t[a],u=m.start*3;return{x:r[u],y:r[u+1],z:r[u+2]}}function me(){let a=1/0,m=-1/0,u=0;for(let g=0;g<s;g++)a=Math.min(a,r[g*3+1]),m=Math.max(m,r[g*3+1]),u=Math.max(u,Math.hypot(r[g*3],r[g*3+2]));return{minY:a,maxY:m,maxR:u}}return{snakes:t,pos:r,rad:l,owner:h,index:d,total:s,pointer:we,grab:ie,get time(){return ye},step:Te,update:j,warmup:ve,save:_,restore:xe,pick:se,startGrab:$,moveGrab:ae,endGrab:le,setPointer:pe,headOf:ke,bounds:me,radiusAt:S}}var Lt=`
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
`;function eo({shadowSize:e=2048}={}){let n=[-2.4,4.2,1.8],o=[2.2,2,-3.2],i=l=>{let f=Math.hypot(l[0],l[1],l[2]);return[l[0]/f,l[1]/f,l[2]/f]},t=(l,f)=>Be(l).map(h=>h*f),s=Be("#0a0908"),r=new nt;return r.ortho(-2.4,2.4,-2.4,2.4,.5,10),r.place(n,[0,0,0]),{uniforms:{uKeyDir:{value:i(n)},uKeyLight:{value:t("#ffe2c0",3.2)},uRimDir:{value:i(o)},uRimLight:{value:t("#bcd2ff",2.8)},uSkyLight:{value:t("#9fb0c8",.42)},uGroundLight:{value:t("#3a2616",.42)},uKeyVP:{value:Se.copy(Se.create(),r.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:r,shadowSize:e,background:s}}var Vo={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},Yo={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},Xo={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},to={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},ro={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},Jo={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},Zo={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},$o={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},yn=(e,n,o)=>{let i=Math.min(1,Math.max(0,(o-e)/(n-e)));return i*i*(3-2*i)};function xn(e,n){let o=e.radius,i=e.length,t=e.headLen*o,s=Vo[e.id]??1,r=Yo[e.id]??.74,c=Xo[e.id]??.42,l,f,h,d=n/t;if(d<=1)l=o*(c+(s-c)*Math.pow(yn(0,.82,d),.75)),f=o*(.36+(r-.36)*yn(0,.62,d)),h=.62;else if(d<=1.7){let v=yn(1,1.7,d);l=o*(s+(.86-s)*v),f=o*(r+(.826-r)*v),h=.62+(.86-.62)*v}else{let v=n/i,k=1.7*t/i,P=Math.sin(Math.PI*Math.min(1,Math.max(0,(v-k)/(.8-k))));l=o*(.86+.14*P),f=l*.96,h=.86}let T=n/i;if(T>.76){let v=Math.pow(Math.max(0,(1-T)/.24),.72);l*=Math.max(v,0),f*=Math.max(v,0)}let S=Math.sqrt(Math.min(1,n/(.32*o))),b=Math.sqrt(Math.min(1,(i-n)/(.08*o)));return[l*S*b,f*S*b,h]}var no=`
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
`,er=`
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
`,tr=er+`
uniform vec3 cameraPosition;
uniform vec4 uCoat;       // roughness, clear coat, its roughness, thin film
out vec4 o;
${Lt}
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
`,nr=`
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth; in vec2 vWH; in vec2 vScale; in float vAngle; in vec2 vTS;
out vec4 o;
void main() { o = vec4(0.0); }
`,oo=e=>Be(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));function or(e,n,o){let i=ro[e.id]??30,t={...o.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(to[e.id]??2.6)/2))},uHeadLen:{value:(to[e.id]??2.6)*.85},uBelly:{value:oo(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(Zo[e.id]??.36)},uEyeTh:{value:Math.asin($o[e.id]??.45)},uEyeR:{value:(Jo[e.id]??.2)*e.radius},uIris:{value:oo(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=Ke({vertex:no,fragment:tr,uniforms:t}),r=Ke({vertex:no,fragment:nr,uniforms:t,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:r,uniforms:t}}function rr(e,n){let o=e.length,i=e.headLen*e.radius,t=Math.min(o*.3,i*2.2),s=Math.max(26,Math.round(n*.16)),r=[];for(let l=0;l<s;l++){let f=l/s;r.push((f*f*.35+f*.65)*t/o)}let c=n;for(let l=0;l<=c;l++)r.push((t+(o-t)*(l/c))/o);return r}function io(e,n,o,{quality:i,light:t,limit:s=!0}){let r=o.snakes[n],c=i==="high",l=c?26:18,f=Math.round((r.n-1)*(c?3:2)),h=rr(e,f),d=h.length,T=ro[e.id]??30,S=new Float32Array(d*4),b=new Float32Array(d),v=0;for(let y=0;y<d;y++){let x=h[y]*e.length,[E,R,C]=xn(e,x);b[y]=C;let U=.004,[N]=xn(e,Math.min(e.length,x+U));if(y>0){let V=h[y-1]*e.length,te=Math.max(.55*e.radius,(E+R)*.5);v+=(x-V)/(2*Math.PI*te/T*.84)}S[y*4]=E,S[y*4+1]=R,S[y*4+2]=-(N-E)/U,S[y*4+3]=v}let k=h.findIndex(y=>y*e.length>e.headLen*e.radius),P=d*(l+1),D=new Float32Array(P),Y=new Float32Array(P),ne=new Float32Array(P*4),oe=new Float32Array(P*2),z=new Float32Array(P);for(let y=0;y<d;y++)for(let x=0;x<=l;x++){let E=y*(l+1)+x;D[E]=y,Y[E]=x/l,ne.set(S.subarray(y*4,y*4+4),E*4),oe[E*2]=h[y],oe[E*2+1]=h[y]*e.length,z[E]=b[y]}let ee=[];for(let y=0;y<d-1;y++)for(let x=0;x<l;x++){let E=y*(l+1)+x,R=E+l+1;ee.push(E,R,E+1,R,R+1,E+1)}let ce=new Qe({attributes:{aRow:{data:D,size:1},aAng:{data:Y,size:1},aProf:{data:ne,size:4},aTS:{data:oe,size:2},aBelly:{data:z,size:1}},index:P>65535?new Uint32Array(ee):new Uint16Array(ee)}),ge=new Float32Array(d*5*4),ue=new Ze({width:d,height:5,data:ge,format:"rgba32f",filter:"nearest"}),{mat:J,depth:I,uniforms:q}=or(e,n,t);q.uCurve.value=ue,q.uRowsTotal.value=v,q.uHeadRows.value=S[Math.max(0,k)*4+3];let G=new Re(ce,J);G.name="snake-"+e.id;let he=new Re(ce,I),re=new Re(cr(),sr(t,e.tongue));re.visible=!1,re.quaternion=Oe.create();let Ae=new Re;Ae.add(G,re);let be=new Float32Array(d*3),we=new Float32Array(d*3),ie=new Float32Array(d*3),ye=new Float32Array(d*3),Ce=0,De=new Float32Array(d*3),Te=new Float32Array(d*3),p=!1,j=[0,0,0],se=[0,0,0],$=new Float32Array(r.n*3),ae=new Float32Array(r.n*3),le=Math.round(Math.min(10,Math.max(2,(e.radius/r.spacing)**2*1.2)));function pe(){let y=r.n,x=o.pos;for(let E=0;E<y;E++)for(let R=0;R<3;R++)$[E*3+R]=x[(r.start+E)*3+R];for(let E=0;E<le;E++){for(let R=0;R<y;R++)for(let C=0;C<3;C++){let U=$[Math.max(0,R-1)*3+C],N=$[R*3+C],V=$[Math.min(y-1,R+1)*3+C];ae[R*3+C]=R<=r.nHead||R===y-1?N:(U+2*N+V)*.25}$.set(ae)}}let _=new Float32Array(r.n*3),xe=new Float32Array(r.n),ve=new Float32Array(r.n),ke=!1;for(let y=0;y<r.n;y++){let x=e.radius*.6;for(let R=-1;R<=1;R++)x=Math.max(x,xn(e,Math.min(e.length,Math.max(0,(y+R)*r.spacing)))[0]);let E=Math.min(.9,r.spacing/(1.9*x));xe[y]=r.spacing*Math.sin(E/2),ve[y]=r.spacing/E}let me=[2,3,5,8],a=me.map(y=>{let x=new Float32Array(r.n);for(let E=0;E<r.n;E++){let R=Math.max(ve[E],ve[Math.min(r.n-1,E+y)]);x[E]=2*R*Math.sin(Math.min(Math.PI/2,y*r.spacing/(2*R)))*.985}return x});function m(y,x,E,R){let C=(R??Math.min(y-1,x+Math.max(2,Math.round(x*.6))))*3,U=_[0]-_[C],N=_[1]-_[C+1],V=_[2]-_[C+2],te=Math.hypot(U,N,V)||1;U/=te,N/=te,V/=te;for(let H=1;H<=x;H++)_[H*3]=_[0]-U*H*E,_[H*3+1]=_[1]-N*H*E,_[H*3+2]=_[2]-V*H*E}function u(y){let x=r.n,E=Math.min(x-3,r.nHead),R=r.spacing;for(let C=0;C<y;C++){m(x,E,R);for(let U=me.length-1;U>=0;U--){let N=me[U],V=a[U];for(let te=Math.max(0,E-N+1);te<x-N;te++){let H=te*3,w=H+N*3,K=_[w]-_[H],Q=_[w+1]-_[H+1],O=_[w+2]-_[H+2],Z=Math.hypot(K,Q,O);if(Z>=V[te])continue;Z<1e-7&&(K=_[H]-_[Math.max(0,H-3)],Q=_[H+1]-_[Math.max(1,H-2)],O=_[H+2]-_[Math.max(2,H-1)],Z=Math.hypot(K,Q,O)||1);let de=(V[te]-Z)/Z,_e=te<=E?0:.5,Ee=1-_e;_[H]-=K*de*_e,_[H+1]-=Q*de*_e,_[H+2]-=O*de*_e,_[w]+=K*de*Ee,_[w+1]+=Q*de*Ee,_[w+2]+=O*de*Ee}}for(let U=E;U<x-1;U++){let N=C&1?x-1-U+E:U;if(N<E||N>x-2)continue;let V=(N-1)*3,te=N*3,H=(N+1)*3,w=_[te]-(_[V]+_[H])*.5,K=_[te+1]-(_[V+1]+_[H+1])*.5,Q=_[te+2]-(_[V+2]+_[H+2])*.5,O=Math.hypot(w,K,Q);if(O<=xe[N]||O<1e-9)continue;let Z=(O-xe[N])/O,de=.25,_e=.5,Ee=.25;N===E?(de=0,_e=0,Ee=1.6):N===E+1&&(de=0,_e=.6,Ee=.4),_[te]-=w*Z*_e,_[te+1]-=K*Z*_e,_[te+2]-=Q*Z*_e,_[V]+=w*Z*de,_[V+1]+=K*Z*de,_[V+2]+=Q*Z*de,_[H]+=w*Z*Ee,_[H+1]+=K*Z*Ee,_[H+2]+=Q*Z*Ee}for(let U=E;U<x-1;U++){let N=U*3,V=N+3,te=_[V]-_[N],H=_[V+1]-_[N+1],w=_[V+2]-_[N+2],K=Math.hypot(te,H,w)||1e-9,Q=(K-R)/K,O=U===E?0:.5,Z=1-O;_[N]+=te*Q*O,_[N+1]+=H*Q*O,_[N+2]+=w*Q*O,_[V]-=te*Q*Z,_[V+1]-=H*Q*Z,_[V+2]-=w*Q*Z}}}let g=new Float32Array(r.n*3);function F(y){let x=r.n;if(!ke){_.set($),u(120),g.set(_),ke=!0;return}_[0]=$[0],_[1]=$[1],_[2]=$[2];for(let R=3;R<x*3;R++)_[R]+=($[R]-_[R])*.4;u(8);let E=(r.held>=0?4:1.3)*y;for(let R=0;R<x*3;R+=3){let C=_[R]-g[R],U=_[R+1]-g[R+1],N=_[R+2]-g[R+2],V=Math.hypot(C,U,N);if(V>E){let te=E/V;_[R]=g[R]+C*te,_[R+1]=g[R+1]+U*te,_[R+2]=g[R+2]+N*te}}{let R=Math.min(x-3,r.nHead);m(x,R,r.spacing,R)}g.set(_)}function B(y,x,E){let R=r.n,C=_,U=0,N=Math.min(R-2,Math.max(0,Math.floor(y))),V=Math.min(1,Math.max(0,y-N)),te=Math.max(0,N-1),H=Math.min(R-1,N+1),w=Math.min(R-1,N+2),K=V*V,Q=K*V;for(let O=0;O<3;O++){let Z=C[(U+te)*3+O],de=C[(U+N)*3+O],_e=C[(U+H)*3+O],Ee=C[(U+w)*3+O];x[E+O]=.5*(2*de+(-Z+_e)*V+(2*Z-5*de+4*_e-Ee)*K+(-Z+3*de-3*_e+Ee)*Q)}}function fe(y){let x=r.n;pe();let E=Math.min(.05,Math.max(1/120,y-Ce||1/60));Ce=y,s?F(E):_.set($);for(let w=0;w<d;w++)B(h[w]*(x-1),be,w*3);for(let w=0;w<d;w++){let K=Math.max(0,w-1),Q=Math.min(d-1,w+1),O=be[Q*3]-be[K*3],Z=be[Q*3+1]-be[K*3+1],de=be[Q*3+2]-be[K*3+2],_e=Math.hypot(O,Z,de)||1;ye[w*3]=O/_e,ye[w*3+1]=Z/_e,ye[w*3+2]=de/_e}let R=!p,C=0,U=1,N=0;for(let w=0;w<d;w++){let K=ye[w*3],Q=ye[w*3+1],O=ye[w*3+2];w===0&&!R&&(C=De[0],U=De[1],N=De[2]);let Z=C*K+U*Q+N*O;C-=K*Z,U-=Q*Z,N-=O*Z;let de=Math.hypot(C,U,N);if(de<1e-4){let Ue=Math.abs(K)<.9?1:0,Xe=Ue?0:1;C=Xe*O-0,U=0*K-Ue*O,N=Ue*Q-Xe*K,de=Math.hypot(C,U,N)||1}C/=de,U/=de,N/=de,!R&&w>0&&V(K,Q,O,De[w*3],De[w*3+1],De[w*3+2],.5,3.2);let _e=-K*Q,Ee=1-Q*Q,Ge=-O*Q,je=Math.hypot(_e,Ee,Ge);if(je>.15){let Ue=(R&&w===0?1:w===0?.06:.22)*Math.min(1,je*je*1.4);V(K,Q,O,_e/je,Ee/je,Ge/je,Ue,R&&w===0?3.2:.3)}ie[w*3]=C,ie[w*3+1]=U,ie[w*3+2]=N,we[w*3]=Q*N-O*U,we[w*3+1]=O*C-K*N,we[w*3+2]=K*U-Q*C}De.set(ie),p=!0;function V(w,K,Q,O,Z,de,_e,Ee){let Ge=O*w+Z*K+de*Q;O-=w*Ge,Z-=K*Ge,de-=Q*Ge;let je=Math.hypot(O,Z,de);if(je<1e-4)return;O/=je,Z/=je,de/=je;let Ue=U*de-N*Z,Xe=N*O-C*de,He=C*Z-U*O,W=Math.atan2(Ue*w+Xe*K+He*Q,C*O+U*Z+N*de),Me=Math.max(-Ee,Math.min(Ee,W*_e)),Ne=Math.cos(Me),it=Math.sin(Me),Qt=K*N-Q*U,vt=Q*C-w*N,Wt=w*U-K*C,ft=C*Ne+Qt*it,at=U*Ne+vt*it,dt=N*Ne+Wt*it,wt=Math.hypot(ft,at,dt)||1;C=ft/wt,U=at/wt,N=dt/wt}for(let w=0;w<d;w++){ge[w*4]=be[w*3],ge[w*4+1]=be[w*3+1],ge[w*4+2]=be[w*3+2];let K=(d+w)*4,Q=(2*d+w)*4,O=(3*d+w)*4;ge[K]=we[w*3],ge[K+1]=we[w*3+1],ge[K+2]=we[w*3+2],ge[Q]=ie[w*3],ge[Q+1]=ie[w*3+1],ge[Q+2]=ie[w*3+2],ge[O]=ye[w*3],ge[O+1]=ye[w*3+1],ge[O+2]=ye[w*3+2]}for(let w=0;w<d;w++){let K=Math.max(0,w-1),Q=Math.min(d-1,w+1),O=Math.hypot(be[Q*3]-be[K*3],be[Q*3+1]-be[K*3+1],be[Q*3+2]-be[K*3+2])||1;Te[w*3]=(ye[Q*3]-ye[K*3])/O,Te[w*3+1]=(ye[Q*3+1]-ye[K*3+1])/O,Te[w*3+2]=(ye[Q*3+2]-ye[K*3+2])/O}for(let w=0;w<3;w++){let K=Te[0],Q=Te[1],O=Te[2];for(let Z=1;Z<d-1;Z++){let de=Te[Z*3],_e=Te[Z*3+1],Ee=Te[Z*3+2];Te[Z*3]=(K+2*de+Te[Z*3+3])*.25,Te[Z*3+1]=(Q+2*_e+Te[Z*3+4])*.25,Te[Z*3+2]=(O+2*Ee+Te[Z*3+5])*.25,K=de,Q=_e,O=Ee}}for(let w=0;w<d;w++){let K=(4*d+w)*4;ge[K]=Te[w*3],ge[K+1]=Te[w*3+1],ge[K+2]=Te[w*3+2]}ue.touch(),q.uBreath.value=1+.02*Math.sin(y*(1.1+n*.07)+n);let te=r.flick,H=te>0?Math.sin(Math.PI*Math.min(1,(1-te)*1.15)):0;if(re.visible=H>.03,re.visible){let w=A(.1*e.radius/e.length),K=Math.sin(y*34+n)*.3*H;for(let O=0;O<3;O++)se[O]=w.dr[O],j[O]=-w.t[O]+w.dr[O]*(-.18+K);Oe.look(re.quaternion,j,se);for(let O=0;O<3;O++)re.position[O]=w.p[O]-w.dr[O]*e.radius*.07;let Q=e.radius*1.25;re.scale[0]=Q*(.55+.45*H),re.scale[1]=Q,re.scale[2]=e.radius*1.5*H}}let X={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function A(y){let x=0,E=d-1;for(;E-x>1;){let C=x+E>>1;h[C]<=y?x=C:E=C}let R=h[E]>h[x]?Math.min(1,Math.max(0,(y-h[x])/(h[E]-h[x]))):0;for(let C=0;C<3;C++)X.p[C]=be[x*3+C]+(be[E*3+C]-be[x*3+C])*R,X.sd[C]=we[x*3+C]+(we[E*3+C]-we[x*3+C])*R,X.dr[C]=ie[x*3+C]+(ie[E*3+C]-ie[x*3+C])*R,X.t[C]=ye[x*3+C]+(ye[E*3+C]-ye[x*3+C])*R;return X}function M(){let y=A(e.headLen*e.radius*.45/e.length);return{x:y.p[0]+y.dr[0]*e.radius*.3,y:y.p[1]+y.dr[1]*e.radius*.3,z:y.p[2]+y.dr[2]*e.radius*.3}}function L(){ce.dispose(),ue.dispose(),re.geometry.dispose()}return{sp:e,k:n,group:Ae,mesh:G,shadow:he,update:fe,headPoint:M,frameAt:A,dispose:L,rows:d,verts:P,chain:_}}var ir=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(modelMatrix);
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,ar=`
in vec3 vW; in vec3 vN; in float vDepth; out vec4 o;
uniform vec3 cameraPosition; uniform vec3 uColor;
${Lt}
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  Surface s = plain(uColor, 0.4, N);
  s.coat = 0.5;
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), 1.0), vDepth), 1.0);
}
`;function sr(e,n){return Ke({vertex:ir,fragment:ar,uniforms:{...e.uniforms,uColor:{value:Be(n)}},cull:"none"})}function cr(){let o=[],i=[];for(let s of[1,-1]){let r=o.length/3;for(let c=0;c<=14;c++){let l=c/14,f=Math.pow(Math.max(0,(l-.58)/.42),1.3),h=-.05*Math.sin(Math.PI*l)+.07*f,d=s*(.012+.16*f),T=.05*(1-.9*l*l);for(let S=0;S<5;S++){let b=S/5*Math.PI*2;o.push(d-Math.cos(b)*T,h+Math.sin(b)*T*.55,l)}}for(let c=0;c<14;c++)for(let l=0;l<5;l++){let f=r+c*5+l,h=r+c*5+(l+1)%5,d=f+5,T=h+5;i.push(f,d,h,h,d,T)}}let t=new Float32Array(o.length);for(let s=0;s<i.length;s+=3){let r=i[s]*3,c=i[s+1]*3,l=i[s+2]*3,f=o[c]-o[r],h=o[c+1]-o[r+1],d=o[c+2]-o[r+2],T=o[l]-o[r],S=o[l+1]-o[r+1],b=o[l+2]-o[r+2],v=h*b-d*S,k=d*T-f*b,P=f*S-h*T;for(let D of[r,c,l])t[D]+=v,t[D+1]+=k,t[D+2]+=P}for(let s=0;s<t.length;s+=3){let r=Math.hypot(t[s],t[s+1],t[s+2])||1;t[s]/=r,t[s+1]/=r,t[s+2]/=r}return new Qe({attributes:{position:{data:new Float32Array(o)},normal:{data:t}},index:new Uint16Array(i)})}function ao(e,n,{repeat:o=!1}={}){let i=document.createElement("canvas");i.width=i.height=e;let t=i.getContext("2d",{willReadFrequently:!0});n(t,e);let s=t.getImageData(0,0,e,e).data;return new Ze({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:o?"repeat":"clamp",mipmap:!0})}function lr(e){return ao(512,(n,o)=>{n.fillStyle="#16110d",n.fillRect(0,0,o,o);for(let i=0;i<7e3;i++){let t=e()*o,s=e()*o,r=.8+e()*3.2,c=8+e()*16;n.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${c}%)`,n.globalAlpha=.3+e()*.5,n.beginPath(),n.ellipse(t,s,r,r*(.4+e()*.6),e()*3.14,0,6.283),n.fill()}n.globalAlpha=1},{repeat:!0})}function ur(){let e=jt(11);return ao(256,(n,o)=>{n.clearRect(0,0,o,o);let i=n.createLinearGradient(0,0,o,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),n.fillStyle=i,n.beginPath(),n.moveTo(8,o/2),n.bezierCurveTo(o*.3,o*.02,o*.75,o*.08,o-6,o/2),n.bezierCurveTo(o*.75,o*.92,o*.3,o*.98,8,o/2),n.fill(),n.strokeStyle="rgba(80,55,35,0.55)",n.lineWidth=3,n.beginPath(),n.moveTo(8,o/2),n.lineTo(o-10,o/2),n.stroke(),n.lineWidth=1.4;for(let t=1;t<9;t++){let s=t/9*o*.9;n.beginPath(),n.moveTo(s,o/2),n.quadraticCurveTo(s+18,o/2-30,s+34,o*.2+t*2),n.stroke(),n.beginPath(),n.moveTo(s,o/2),n.quadraticCurveTo(s+18,o/2+30,s+34,o*.8-t*2),n.stroke()}for(let t=0;t<400;t++)n.fillStyle=`rgba(60,40,25,${e()*.25})`,n.fillRect(e()*o,e()*o,2,2)})}var fr=`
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
`,dr=`
in vec3 vW; in vec3 vN; in vec3 vO; in vec3 vTint; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform float uRough; uniform sampler2D tMap;
${Lt}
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
`,hr=(e,n,o)=>{let i=t=>{let s=(t+e*12)%12,r=n*Math.min(o,1-o);return o-r*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function so(e,{quality:n,seed:o=3}){let i=jt(o),t=n==="high",s=new Re,r=(I,q={},G={})=>Ke({vertex:fr,fragment:dr,defines:q,uniforms:{...e.uniforms,uColor:{value:Be(I.color??"#ffffff")},uRough:{value:I.roughness??1},tMap:{value:I.map??null}},...G}),c=t?160:96,l=c+1,f=12/c,h=new Float32Array(l*l*3),d=new Float32Array(l*l*3),T=(I,q)=>Ye(I,q)+Math.sin(I*7.1+q*3.3)*.006+Math.sin(I*17.3-q*13.1)*.003-.004;for(let I=0;I<l;I++)for(let q=0;q<l;q++){let G=(I*l+q)*3,he=(q/c-.5)*12,re=(I/c-.5)*12;h[G]=he,h[G+1]=T(he,re),h[G+2]=re;let Ae=(T(he-f,re)-T(he+f,re))/(2*f),be=(T(he,re-f)-T(he,re+f))/(2*f),we=Math.hypot(Ae,1,be);d[G]=Ae/we,d[G+1]=1/we,d[G+2]=be/we}let S=new Uint32Array(c*c*6);for(let I=0,q=0;I<c;I++)for(let G=0;G<c;G++){let he=I*l+G,re=he+1,Ae=he+l,be=Ae+1;S[q++]=he,S[q++]=Ae,S[q++]=re,S[q++]=re,S[q++]=Ae,S[q++]=be}let b=lr(i);s.add(new Re(new Qe({attributes:{position:{data:h},normal:{data:d}},index:S}),r({map:b,roughness:.96,color:"#b8a898"},{SOIL:1})));let v=Se.create(),k=Oe.create(),P=Oe.create(),D=[1,0,0],Y=[0,1,0],ne=[0,0,1],oe=(I,q,G)=>(Oe.fromAxisAngle(k,D,I),Oe.multiply(k,k,Oe.fromAxisAngle(P,Y,q)),Oe.multiply(k,k,Oe.fromAxisAngle(P,ne,G)));function z(I,q,G,he,re,Ae){let be=new Float32Array(he*16),we=Ae?new Float32Array(he*3):null;for(let ye=0;ye<he;ye++){let Ce=re(ye);be.set(Se.compose(v,Ce.at,oe(Ce.turn[0],Ce.turn[1],Ce.turn[2]),Ce.size),ye*16),we&&we.set(Ce.tint,ye*3)}let ie={position:{data:new Float32Array(I)},normal:{data:on(I,q)},instanceMatrix:{data:be,size:16,instanced:!0}};we&&(ie.instanceColor={data:we,size:3,instanced:!0}),s.add(new Re(new Qe({attributes:ie,instances:he}),G))}let ee=[],ce=8,ge=2,ue=(I,q)=>{let G=I/ce-.5,he=(q/ge-.5)*.5;return[G,-Math.abs(he)*.35+G*G*.18,he]};for(let I=0;I<ge;I++)for(let q=0;q<ce;q++){let G=ue(q,I),he=ue(q+1,I),re=ue(q+1,I+1),Ae=ue(q,I+1);ee.push(...G,...re,...he,...G,...Ae,...re)}let J=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return z(ee,180,r({map:ur(),roughness:.85},{LEAF:1},{cull:"none"}),t?340:180,()=>{let I=.3+Math.pow(i(),.8)*3.8,q=i()*Math.PI*2,G=Math.cos(q)*I,he=Math.sin(q)*I,re=.14+i()*.22,Ae=[G,Ye(G,he)+.008+i()*.02,he],be=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],we=[re,re,re*(.8+i()*.4)],ie=Be(J[Math.floor(i()*J.length)]),ye=.6+i()*.5;return{at:Ae,turn:be,size:we,tint:[ie[0]*ye,ie[1]*ye,ie[2]*ye]}},!0),z(nn(en(.018,1,6,{top:.012}),Math.PI/2),70,r({color:"#3b2a1e",roughness:.9}),t?60:30,()=>{let I=.8+i()*3.4,q=i()*Math.PI*2,G=Math.cos(q)*I,he=Math.sin(q)*I,re=.25+i()*.7,Ae=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[G,Ye(G,he)+.012,he],turn:Ae,size:[re,.7+i()*.8,.7+i()*.8]}},!1),z(tn(1,2),180,r({color:"#6d655c",roughness:.7}),36,()=>{let I=1.6+i()*2.8,q=i()*Math.PI*2,G=Math.cos(q)*I,he=Math.sin(q)*I,re=.03+i()*.07,Ae=[i()*3,i()*3,i()*3],be=[re*(1+i()*.6),re*.6,re];return{at:[G,Ye(G,he)+re*.3,he],turn:Ae,size:be,tint:hr(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density(I){e.uniforms.uFog.value[3]=I}}}}var zt={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function pr(e){let n=atob(e),o=new Uint8Array(n.length);for(let i=0;i<n.length;i++)o[i]=n.charCodeAt(i);return new Int16Array(o.buffer)}function co({species:e,quality:n,seed:o=zt?.seed??7,warmSeconds:i=9}){let t=$n(e,{seed:o}),s=!1;try{s=!!zt&&zt.counts.join()===t.snakes.map(D=>D.n).join()&&t.restore(pr(zt.q))}catch{s=!1}let r=eo({shadowSize:n==="high"?2048:1024}),c=so(r,{quality:n}),l=e.map((D,Y)=>io(D,Y,t,{quality:n,light:r})),f=new Re;f.add(c.root);for(let D of l)f.add(D.group);let h=new Re;for(let D of l)h.add(D.shadow);let d=s?40:Math.round(i*60),T=0;function S(D=12){let Y=performance.now();for(;T<d&&performance.now()-Y<D;)t.step(),T++;return T/d}let b=0,v=e.map((D,Y)=>t.headOf(Y));function k(D,Y){t.update(D);for(let oe of l)oe.update(Y);let ne=0;e.forEach((oe,z)=>{let ee=t.headOf(z);ne+=Math.hypot(ee.x-v[z].x,ee.y-v[z].y,ee.z-v[z].z),v[z]=ee}),b+=(Math.min(1,ne/Math.max(D,.001)/1.4)-b)*Math.min(1,D*3)}function P(){return e.map((D,Y)=>{let ne=t.headOf(Y),oe=t.snakes[Y];return{id:D.id,x:Math.round(ne.x*100)/100,y:Math.round(ne.y*100)/100,z:Math.round(ne.z*100)/100,state:oe.held>=0?"held":oe.pause>0?"resting":oe.curious>.2?"curious":"crawling"}})}return{sim:t,world:c,bodies:l,root:f,shadows:h,light:r,grown:s,get warm(){return T>=d},get activity(){return b},warmSlice:S,update:k,snapshot:P}}var mr=`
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
`,gr=`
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
`,vr=`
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
`;function lo({quality:e,nest:n}){let o=e==="high";return function({renderer:t,scene:s,camera:r}){let c=n.light,l=c.background,f=t.target(c.shadowSize,c.shadowSize,{depth:"shadow"});c.uniforms.tKeyShadow.value=f.depthTexture,c.uniforms.uKeyShadow.value[2]=1;let h={uFocus:{value:2},uAperture:{value:o?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:o?1:0}},d=new Ze({width:1,height:1,data:new Uint8Array([255,255,255,255])}),T=kt(mr,{tDepth:{value:null},uProjInv:{value:r.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),S=kt(gr,{tColor:{value:null},tDepth:{value:null},tAO:{value:d},uTexel:{value:[0,0]},...h},{defines:{TAPS:o?96:56}}),b=kt(vr,{tColor:{value:null},tDepth:{value:null},tAO:{value:d},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...h}),v=null,k=null,P=null,D=1,Y=1,ne=1;function oe(){v?.dispose(),k?.dispose(),P?.dispose(),k=null;let z=Math.max(1,Math.round(D*ne)),ee=Math.max(1,Math.round(Y*ne));v=t.target(z,ee,{depth:"texture",samples:4}),P=t.target(Math.ceil(z/2),Math.ceil(ee/2));for(let ce of[S,b])ce.uniforms.tColor.value=v.texture,ce.uniforms.tDepth.value=v.depthTexture;S.uniforms.uTexel.value=[1/z,1/ee],b.uniforms.tDof.value=P.texture,h.uMaxR.value=(o?24:16)*Math.max(.6,ee/900),o&&(k=t.target(Math.ceil(z/2),Math.ceil(ee/2),{format:"rgba8"}),T.uniforms.tDepth.value=v.depthTexture,S.uniforms.tAO.value=k.texture,b.uniforms.tAO.value=k.texture)}return{uniforms:h,render(z){v||oe(),b.uniforms.uTime.value+=z||.016,h.uNear.value=r.near,h.uFar.value=r.far,t.setTarget(f),t.clear(0,0,0,0),t.render(n.shadows,c.shadowCamera),t.setTarget(v),t.clear(l[0],l[1],l[2],1),t.render(s,r),k&&(T.uniforms.uProjY.value=r.projection[5],T.render(t,k)),S.render(t,P),b.render(t,null)},setPixelRatio(z){ne=z,v&&oe()},setSize(z,ee){D=z,Y=ee,oe()},dispose(){v?.dispose(),k?.dispose(),P?.dispose(),f.dispose(),d.dispose()}}}}var Ie=class{constructor(n=0,o=0,i=0){this.x=n,this.y=o,this.z=i}set(n,o,i){return this.x=n,this.y=o,this.z=i,this}copy(n){return this.x=n.x,this.y=n.y,this.z=n.z,this}add(n){return this.x+=n.x,this.y+=n.y,this.z+=n.z,this}sub(n){return this.x-=n.x,this.y-=n.y,this.z-=n.z,this}times(n){return this.x*=n,this.y*=n,this.z*=n,this}lerp(n,o){return this.x+=(n.x-this.x)*o,this.y+=(n.y-this.y)*o,this.z+=(n.z-this.z)*o,this}dot(n){return this.x*n.x+this.y*n.y+this.z*n.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(n){return Math.hypot(this.x-n.x,this.y-n.y,this.z-n.z)}},Gt=(e,n,o)=>e<n?n:e>o?o:e;function uo({nest:e,camera:n,canvas:o,fog:i,lens:t,onHero:s,onGrab:r,onFirstTouch:c}){let{sim:l,bodies:f}=e,h=new Ie(n.position[0],n.position[1],n.position[2]),d=()=>new Ie(-n.world[8],-n.world[9],-n.world[10]),T=new Ie(0,.25,0),S=new Ie,b=new Ie(0,.25,0),v={r:2.2,theta:.6,phi:.95},k={r:1.5,theta:.6,phi:.95},P="cinematic",D=0,Y=0,ne=0,oe=!1,z=!0,ee=0,ce={x:0,y:.3,z:0,r:1.4,set:!1};function ge(A){let M=0,L=0,y=0,x=l.pos,E=l.total;for(let N=0;N<E;N++)M+=x[N*3],L+=x[N*3+1],y+=x[N*3+2];M/=E,L/=E,y/=E;let R=0;for(let N=0;N<E;N++){let V=x[N*3]-M,te=x[N*3+1]-L,H=x[N*3+2]-y,w=V*V+te*te+H*H;w>R&&(R=w)}let C=Math.sqrt(R)+.16,U=ce.set?1-Math.exp(-A*1.5):1;ce.x+=(M-ce.x)*U,ce.y+=(L-ce.y)*U,ce.z+=(y-ce.z)*U,ce.r+=(C-ce.r)*U,ce.set=!0}function ue(){let A=n.fov*Math.PI/360,M=Math.atan(Math.tan(A)*(o.clientWidth/Math.max(1,o.clientHeight)));return ce.r/Math.sin(Math.min(A,M))*.88}function J(A="user"){z=!0,Y=0,oe=!1,q="knot",P==="free"&&(k.r=ue(),k.phi=.84),s?.(-1,A)}let I=2,q="knot",G=!0,he=!1,re=new Map,Ae=null,be=0,we=0,ie={n:new Ie(0,0,1),p:new Ie},ye=new Ie,Ce={origin:new Ie,direction:new Ie};function De(A){let M=o.getBoundingClientRect(),L=n.ray((A.clientX-M.left)/M.width*2-1,-((A.clientY-M.top)/M.height)*2+1);return Ce.origin.set(L.origin[0],L.origin[1],L.origin[2]),Ce.direction.set(L.direction[0],L.direction[1],L.direction[2]),Ce}function Te(A,M){let L=A.direction.dot(ie.n);if(Math.abs(L)<1e-9)return null;let y=((ie.p.x-A.origin.x)*ie.n.x+(ie.p.y-A.origin.y)*ie.n.y+(ie.p.z-A.origin.z)*ie.n.z)/L;return y<0?null:M.set(A.origin.x+A.direction.x*y,A.origin.y+A.direction.y*y,A.origin.z+A.direction.z*y)}function p(A){let M=De(A);return l.pick(M.origin.x,M.origin.y,M.origin.z,M.direction.x,M.direction.y,M.direction.z)}function j(A){let M=De(A);for(let L=.05;L<30;L+=.02){let y=M.origin.x+M.direction.x*L,x=M.origin.y+M.direction.y*L,E=M.origin.z+M.direction.z*L;if(x<=Ye(y,E)+.02)return new Ie(y,x,E)}return null}function se(){ne=0,he||(he=!0,c?.())}function $(A,M="user"){let L=z;D=(A+f.length)%f.length,z=!1,Y=0,oe=!0,q="hero",L&&P==="free"&&(k.r=Math.min(k.r,1.5)),s?.(D,M)}function ae(){let A=f[D],M=A.sp,L=A.frameAt(M.headLen*M.radius*.45/M.length),y=l.headOf(D),x=Math.hypot(y.x,y.z)||1,E=(L.sd[0]*y.x+L.sd[2]*y.z)/x>=0?1:-1,R=L.sd[0]*E*.8+L.dr[0]*.75-L.t[0]*.2,C=L.sd[1]*E*.8+L.dr[1]*.75-L.t[1]*.2,U=L.sd[2]*E*.8+L.dr[2]*.75-L.t[2]*.2;C=Math.max(C,.4);let N=Math.hypot(R,C,U)||1;return{theta:Math.atan2(U/N,R/N),phi:Math.acos(C/N)}}function le(){let A=(D+1)%f.length,M=-1e9;for(let L=0;L<f.length;L++){if(L===D)continue;let y=l.headOf(L),x=0;for(let R=0;R<l.total;R++){if(l.owner[R]===L)continue;let C=l.pos[R*3]-y.x,U=l.pos[R*3+2]-y.z;C*C+U*U<.03&&l.pos[R*3+1]>y.y+.02&&x++}let E=y.y*2+Math.hypot(y.x,y.z)*.4-x*.6+Math.random()*.3+(L===(D+1)%f.length?.15:0);E>M&&(M=E,A=L)}return A}function pe(A){if(o.setPointerCapture?.(A.pointerId),re.set(A.pointerId,{x:A.clientX,y:A.clientY}),se(),re.size===2){Ae?.kind==="grab"&&(l.endGrab(),r?.(-1));let[L,y]=[...re.values()];be=Math.hypot(L.x-y.x,L.y-y.y),we=k.r,Ae={kind:"pinch"};return}let M=p(A);M?(P="free",ie.n.copy(d()).times(-1),ie.p.set(M.x,M.y,M.z),l.startGrab(M.snake,M.node,M.x,M.y,M.z),Ae={kind:"grab",x:A.clientX,y:A.clientY,t:performance.now(),moved:0,snake:M.snake,point:M},r?.(M.snake)):Ae={kind:"orbit",x:A.clientX,y:A.clientY,t:performance.now(),moved:0}}function _(A){let M=re.get(A.pointerId);if(A.pointerType==="mouse"&&!Ae){let x=j(A);x&&l.setPointer(!0,x.x,x.y,x.z)}if(!M)return;let L=A.clientX-M.x,y=A.clientY-M.y;if(M.x=A.clientX,M.y=A.clientY,!!Ae){if(se(),Ae.kind==="pinch"&&re.size>=2){let[x,E]=[...re.values()],R=Math.hypot(x.x-E.x,x.y-E.y);k.r=Gt(we*(be/Math.max(R,1)),.75,8),P="free";return}if(Ae.moved+=Math.abs(L)+Math.abs(y),Ae.kind==="grab"){let x=De(A);if(Te(x,ye)){let E=Ye(ye.x,ye.z)+.05;l.moveGrab(ye.x,Math.max(ye.y,E),ye.z),l.setPointer(!0,ye.x,ye.y,ye.z)}}else if(Ae.kind==="orbit"&&Ae.moved>4){P="free",z||(oe=!1),k.theta-=L*.0062,k.phi=Gt(k.phi-y*.0048,.28,1.38);let x=j(A);x&&l.setPointer(!0,x.x,x.y,x.z)}}}function xe(A){if(re.delete(A.pointerId),!Ae)return;let M=performance.now()-(Ae.t??0)<320&&(Ae.moved??0)<8;if(Ae.kind==="grab")l.endGrab(),r?.(-1),M&&(P="free",$(Ae.snake,"tap"));else if(Ae.kind==="orbit"&&M){let L=j(A);L&&!z&&(b.copy(L),q="point",oe=!1,P="free")}re.size===0&&(Ae=null,A.pointerType!=="mouse"&&l.setPointer(!1))}function ve(A){A.preventDefault(),se(),P="free",k.r=Gt(k.r*Math.exp(A.deltaY*.0012),.75,8)}function ke(){Ae||l.setPointer(!1)}o.style.touchAction="none",o.addEventListener("pointerdown",pe),o.addEventListener("pointermove",_),o.addEventListener("pointerup",xe),o.addEventListener("pointercancel",xe),o.addEventListener("pointerleave",ke),o.addEventListener("wheel",ve,{passive:!1});let me=new Ie,a=new Ie,m=()=>o.clientHeight>o.clientWidth*1.15,u=0,g=!0,F=!1;function B(A){let M=h.x,L=h.y,y=h.z,x=A.x-M,E=A.y-L,R=A.z-y,C=x*x+E*E+R*R;if(C<1e-6)return!1;for(let U=0;U<l.total;U++){if(l.owner[U]===D&&l.index[U]<14)continue;let N=l.pos[U*3]-M,V=l.pos[U*3+1]-L,te=l.pos[U*3+2]-y,H=(N*x+V*E+te*R)/C;if(H<=.04||H>=.9)continue;let w=N-x*H,K=V-E*H,Q=te-R*H,O=l.rad[U]*.9;if(w*w+K*K+Q*Q<O*O)return!0}return!1}function fe(A,M){ne+=A,P==="free"&&G&&ne>16&&!Ae&&(P="cinematic",z||(oe=!0,q="hero"));let L=o.clientWidth/Math.max(1,o.clientHeight),y=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(L,.2))*180/Math.PI);if(Math.abs(n.fov-y)>.05&&n.perspective(y),ge(A),P==="cinematic"&&z)Y+=A,Y>(ee===0?10:7)&&(ee=1,$(le(),"auto")),k.theta+=A*.09,k.r=ue(),k.phi=.84+.05*Math.sin(M*.11);else if(P==="cinematic"){Y+=A,Y>11&&(++ee%4===0?J("auto"):$(le(),"auto"));let H=ae(),w=.3*Math.sin(M*.05+D),K=H.theta+w-k.theta;K=Math.atan2(Math.sin(K),Math.cos(K)),k.theta+=K*Math.min(1,A*.5),k.r=1.05+.25*Math.sin(M*.13),k.phi=Math.min(1.2,Math.max(.55,H.phi))+.08*Math.sin(M*.09)}let x=f[D].headPoint();if(g&&z)T.set(ce.x,ce.y,ce.z),S.copy(T),v.r=k.r=ue(),v.phi=k.phi=.84,v.theta=k.theta=.9;else if(g){T.copy(x),S.copy(x);let H=ae();k.theta=v.theta=H.theta,v.r=k.r=1.15,v.phi=k.phi=Math.min(1.2,Math.max(.55,H.phi))}z?S.set(ce.x,ce.y,ce.z):oe&&P==="free"&&v.r>2.2?S.set(0,.3,0).lerp(x,Gt((3.2-v.r)/1,0,1)):oe?S.copy(x):P==="free"&&q==="point"?S.lerp(b,Math.min(1,A*.8)):S.copy(T);let E=F?1:1-Math.exp(-A*(P==="cinematic"?1.4:2.6)),R=F?1:1-Math.exp(-A*2.2);if(F&&!z&&P==="cinematic"){let H=ae();k.theta=H.theta,k.phi=Math.min(1.2,Math.max(.55,H.phi)),k.r=1.15}if(T.lerp(S,E),v.r+=(k.r-v.r)*R,v.phi+=(k.phi-v.phi)*R,v.theta+=(k.theta-v.theta)*R,g&&z&&(I=v.r,g=!1),g){for(let H=0;H<14;H++){let w=Math.max(.22,v.phi+u);if(h.set(T.x+v.r*Math.sin(w)*Math.cos(v.theta),T.y+v.r*Math.cos(w),T.z+v.r*Math.sin(w)*Math.sin(v.theta)),!B(x))break;u=Math.max(-.62,u-.05)}I=h.distanceTo(x),g=!1}if(z)u+=(0-u)*Math.min(1,A*2);else if(P==="cinematic"||oe&&!Ae){let H=B(x);u+=H?-A*(P==="cinematic"?.55:.3):A*.12,u=Math.max(-.62,Math.min(0,u))}else u+=(0-u)*Math.min(1,A);let C=Math.max(.22,v.phi+u);h.set(T.x+v.r*Math.sin(C)*Math.cos(v.theta),T.y+v.r*Math.cos(C),T.z+v.r*Math.sin(C)*Math.sin(v.theta));let U=Ye(h.x,h.z)+(P==="cinematic"?.32:.12);h.y<U&&(h.y=U);for(let H=0;H<2;H++)for(let w=0;w<l.total;w++){let K=h.x-l.pos[w*3],Q=h.y-l.pos[w*3+1],O=h.z-l.pos[w*3+2],Z=l.rad[w]+n.near*2+.05,de=K*K+Q*Q+O*O;if(de>=Z*Z||de<1e-10)continue;let _e=Math.sqrt(de),Ee=(Z-_e)/_e;h.x+=K*Ee,h.y+=Q*Ee,h.z+=O*Ee}let N=z?v.r*(m()?.075:0):v.r*(m()?.1:.08);n.place([h.x,h.y,h.z],[T.x,T.y-N,T.z]),i&&(i.density=.23/Math.max(1,h.distanceTo(T)));let V=b;if(q==="knot")V=a.set(ce.x,ce.y,ce.z);else if(q==="hero"){V=a.copy(h).sub(x);let H=V.length()||1;V.times(Math.min(H*.5,f[D].sp.radius*.45)/H).add(x)}let te=me.copy(V).sub(h).dot(d());I+=(Math.max(.15,te)-I)*(1-Math.exp(-A*3.2)),F&&(I=Math.max(.15,te)),t&&(t.uniforms.uFocus.value=I),F=!1}function X(){o.removeEventListener("pointerdown",pe),o.removeEventListener("pointermove",_),o.removeEventListener("pointerup",xe),o.removeEventListener("pointercancel",xe),o.removeEventListener("pointerleave",ke),o.removeEventListener("wheel",ve)}return{update:fe,dispose:X,setHero:$,setOverview:J,pickVisible:()=>le(),cut(){F=!0},get hero(){return z?-1:D},get overview(){return z},get mode(){return P},get focus(){return I},setCinematic(A){G=A,P=A?"cinematic":"free",A&&!z&&(oe=!0,q="hero")},nudge(A){let M=f.length,L=z?-1:D,y=((L+1+A)%(M+1)+(M+1))%(M+1)-1;y<0?J("user"):($(y,"user"),P==="free"&&(oe=!0))},get lens(){return t},set lens(A){t=A}}}function fo(){let e=null,n=null,o=null,i=null,t=!1,s=null;function r(){let h=e.sampleRate*2,d=e.createBuffer(1,h,e.sampleRate),T=d.getChannelData(0),S=0;for(let b=0;b<h;b++){let v=Math.random()*2-1;S=.97*S+.03*v,T[b]=S*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return d}function c(){if(e)return;let h=globalThis.AudioContext||globalThis.webkitAudioContext;if(!h)return;e=new h,n=e.createGain(),n.gain.value=t?0:.8,n.connect(e.destination),s=r();let d=e.createBufferSource();d.buffer=s,d.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,o=e.createGain(),o.gain.value=0,d.connect(i).connect(o).connect(n),d.start();let T=e.createBufferSource();T.buffer=s,T.loop=!0,T.playbackRate.value=.5;let S=e.createBiquadFilter();S.type="lowpass",S.frequency.value=160;let b=e.createGain();b.gain.value=.05,T.connect(S).connect(b).connect(n),T.start()}function l(h){if(!e||!o)return;let d=e.currentTime;o.gain.setTargetAtTime(.015+h*.16,d,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,d,.3)}function f(){if(!e||t)return;let h=e.currentTime,d=e.createBufferSource();d.buffer=s,d.playbackRate.value=1.6;let T=e.createBiquadFilter();T.type="highpass",T.frequency.value=3500;let S=e.createBiquadFilter();S.type="peaking",S.frequency.value=6e3,S.gain.value=8;let b=e.createGain();b.gain.setValueAtTime(0,h),b.gain.linearRampToValueAtTime(.35,h+.06),b.gain.exponentialRampToValueAtTime(.001,h+.9),d.connect(T).connect(S).connect(b).connect(n),d.start(h,Math.random()),d.stop(h+1)}return{start:c,update:l,hiss:f,resume(){e?.resume?.()},setMuted(h){t=h,n&&n.gain.setTargetAtTime(h?0:.8,e.currentTime,.05)},get started(){return!!e}}}var rt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],ho={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function po(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function mo(e,n={}){globalThis.clarity={aiDiscover:Jt,getAIAuditLog:Rn,clock:ot,game:()=>Jt().find(o=>o.component===e)??null,...n}}function go(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let n=new URLSearchParams(location.search).get("q");if(n==="high"||n==="low")return n}catch{}return"high"}function vo(e){let n=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?n?1.5:1.75:n?1.25:1.5}function Ao(){try{return window.top===window.self}catch{return!1}}function yo({children:e}={}){return xt(()=>{let n=Fe(go()),o=Fe(Ao()),i=Fe(-1),t=Fe(!0),s=Fe(!1),r=Fe(0),c=Fe(!0),l=Fe(-1),f=Fe(!0),h=Fe(!1),d=Fe([]),T=Fe(0),S=Fe(po()),b=Fe(!0),v=$e(()=>ho.en),k=$e(()=>i.get()<0?v.get().knot:rt[i.get()].en.name),P=$e(()=>i.get()<0?v.get().knotSub:rt[i.get()].latin),D=$e(()=>i.get()<0?v.get().knotFact:rt[i.get()].en.fact),Y=$e(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),ne=$e(()=>l.get()>=0?rt[l.get()].en.name:""),oe=$e(()=>[{k:-1,id:"knot",name:v.get().knot,on:i.get()<0}].concat(rt.map((W,Me)=>({k:Me,id:W.id,name:W.en.name,on:Me===i.get()})))),z=co({species:rt,quality:n.get(),warmSeconds:n.get()==="high"?9:7}),ee=lo({quality:n.get(),nest:z}),ce=fo(),ge=null,ue=null,J=0,I=0,q=0;function G(W){ue&&(W<0?ue.setOverview("user"):ue.setHero(W,"user"))}function he(W){ue&&ue.nudge(W)}function re(){b.set(!b.get()),I=0}function Ae(){t.set(!t.get()),ue&&ue.setCinematic(t.get())}function be(){c.set(!c.get()),ce.setMuted(!c.get()),c.get()&&(ce.start(),ce.resume())}function we(W){if(W!==n.get()){try{let Me=new URL(location.href);Me.searchParams.delete("q"),Me.hash=W,history.replaceState(null,"",Me.toString())}catch{}location.reload()}}function ie(){if(!ge)return;let W=document.createElement("a");W.href=ge.screenshot("image/png"),W.download="serpentine-"+(i.get()<0?"knot":rt[i.get()].id)+".png",W.click()}function ye(W){ge=W,ue=uo({nest:z,camera:W.camera,canvas:W.canvas,fog:z.world.fog,lens:W.effects,onHero:Me=>{i.set(Me),b.set(!0),I=0},onGrab:Me=>{l.set(Me),Me>=0&&ce.hiss()},onFirstTouch:()=>{f.set(!1),c.get()&&(ce.start(),ce.resume())}})}function Ce(W){if(!z.warm){r.set(Math.round(z.warmSlice(14)*100));return}!s.get()&&ue&&(d.set(z.snapshot()),s.set(!0)),z.update(W,ot.elapsed),ue&&ue.update(W,ot.elapsed),ce.update(z.activity),I=I+W,b.get()&&I>7&&b.set(!1),J=J+W,J>.5&&(J=0,d.set(z.snapshot()),T.set(ue?Math.round(ue.focus*100)/100:0))}function De(W){if(!ue)return;if(W==="knot"||W==="all"||W===-1){ue.setOverview("agent");return}let Me=rt.findIndex(Ne=>Ne.id===W||Ne.en.name===W);Me>=0&&ue.setHero(Me,"agent")}let Te=mn({object:z.root}),p=gn({class:"serp-scene",dpr:$e(()=>vo(n.get())),camera:{fov:30,near:.05,far:40},effects:ee,onCreated:W=>ye(W),children:{default:[Te]}}),j=ze(()=>v.get().title),se=document.createElement("b");se.appendChild(j);let $=ze(()=>v.get().tagline),ae=document.createElement("i");ae.appendChild($);let le=document.createTextNode("Clarity.js · its own renderer"),pe=document.createElement("span");pe.appendChild(le);let _=document.createElement("div");_.className="serp-plate",_.appendChild(se),_.appendChild(ae),_.appendChild(pe);let xe=ze(()=>c.get()?"🔊":"🔇"),ve=document.createElement("button");ve.className="serp-chip",ve.addEventListener("click",W=>{be()}),Le(()=>{Tt(ve,"aria-label",v.get().sound)}),ve.appendChild(xe);let ke=St(()=>o.get(),()=>{let W=document.createTextNode("📷"),Me=document.createElement("button");return Me.className="serp-chip",Me.setAttribute("data-testid","photo"),Me.addEventListener("click",Ne=>{ie()}),Le(()=>{Tt(Me,"aria-label",v.get().photo)}),Me.appendChild(W),yt(Me)}),me=document.createTextNode("?"),a=document.createElement("button");a.className="serp-chip",a.addEventListener("click",W=>{h.set(!h.get())}),a.appendChild(me);let m=document.createElement("div");m.className="serp-top",m.appendChild(ve),m.appendChild(ke),m.appendChild(a);let u=St(()=>h.get(),()=>{let W=ze(()=>v.get().about),Me=document.createElement("p");Me.appendChild(W);let Ne=ze(()=>v.get().quality),it=document.createElement("span");it.appendChild(Ne);let Qt=ze(()=>v.get().high),vt=document.createElement("button");Le(()=>lt(vt,n.get()==="high"?"on":"")),vt.addEventListener("click",wt=>{we("high")}),vt.appendChild(Qt);let Wt=ze(()=>v.get().low),ft=document.createElement("button");Le(()=>lt(ft,n.get()==="low"?"on":"")),ft.addEventListener("click",wt=>{we("low")}),ft.appendChild(Wt);let at=document.createElement("div");at.className="serp-seg",at.appendChild(it),at.appendChild(vt),at.appendChild(ft);let dt=document.createElement("div");return dt.className="serp-about",dt.appendChild(Me),dt.appendChild(at),yt(dt)}),g=ze(()=>Y.get()),F=document.createElement("div");F.className="serp-card-k",F.appendChild(g);let B=ze(()=>k.get()),fe=document.createElement("h2");fe.appendChild(B);let X=ze(()=>P.get()),A=document.createElement("em");A.appendChild(X);let M=ze(()=>D.get()),L=document.createElement("p");L.appendChild(M);let y=Bn(()=>oe.get(),W=>W?.id,(W,Me)=>{let Ne=document.createElement("button");return Le(()=>lt(Ne,"serp-dot d-"+W.get().id+(W.get().on?" on":""))),Le(()=>{Tt(Ne,"title",W.get().name)}),Le(()=>{Tt(Ne,"aria-label",W.get().name)}),Ne.addEventListener("click",it=>{it.stopPropagation(),G(W.get().k)}),yt(Ne)},oe),x=document.createElement("div");x.className="serp-dots",x.appendChild(y);let E=document.createElement("div");Le(()=>lt(E,"serp-card"+(b.get()?"":" collapsed"))),E.setAttribute("data-testid","species-card"),E.addEventListener("click",W=>{re()}),E.appendChild(F),E.appendChild(fe),E.appendChild(A),E.appendChild(L),E.appendChild(x);let R=document.createTextNode("‹"),C=document.createElement("button");C.className="serp-chip",C.addEventListener("click",W=>{he(-1)}),C.setAttribute("aria-label","previous"),C.appendChild(R);let U=ze(()=>t.get()?"● "+v.get().cinematic:"○ "+v.get().free),N=document.createElement("button");Le(()=>lt(N,"serp-chip wide"+(t.get()?" on":""))),N.setAttribute("data-testid","cinematic"),N.addEventListener("click",W=>{Ae()}),N.appendChild(U);let V=document.createTextNode("›"),te=document.createElement("button");te.className="serp-chip",te.addEventListener("click",W=>{he(1)}),te.setAttribute("aria-label","next"),te.appendChild(V);let H=document.createElement("div");H.className="serp-nav",H.appendChild(C),H.appendChild(N),H.appendChild(te);let w=St(()=>l.get()>=0,()=>{let W=document.createTextNode("✋ "),Me=ze(()=>ne.get()),Ne=document.createElement("div");return Ne.className="serp-held",Ne.appendChild(W),Ne.appendChild(Me),yt(Ne)}),K=St(()=>f.get()&&s.get(),()=>{let W=ze(()=>S.get()?v.get().hintTouch:v.get().hint),Me=document.createElement("div");return Me.className="serp-hint",Me.appendChild(W),yt(Me)}),Q=ze(()=>v.get().title),O=document.createElement("div");O.className="serp-loading-word",O.appendChild(Q);let Z=document.createElement("i");Le(()=>In(Z,`width:${r.get()}%`));let de=document.createElement("div");de.className="serp-bar",de.appendChild(Z);let _e=ze(()=>v.get().loading),Ee=document.createTextNode(" · "),Ge=ze(()=>r.get()),je=document.createTextNode("%"),Ue=document.createElement("div");Ue.className="serp-loading-label",Ue.appendChild(_e),Ue.appendChild(Ee),Ue.appendChild(Ge),Ue.appendChild(je);let Xe=document.createElement("div");Le(()=>lt(Xe,"serp-loading"+(s.get()?" gone":""))),Xe.appendChild(O),Xe.appendChild(de),Xe.appendChild(Ue);let He=document.createElement("div");return Le(()=>lt(He,"serp"+(s.get()?" is-ready":"")+(l.get()>=0?" is-holding":""))),He.appendChild(p),He.appendChild(_),He.appendChild(m),He.appendChild(u),He.appendChild(E),He.appendChild(H),He.appendChild(w),He.appendChild(K),He.appendChild(Xe),Xt(()=>{mo("Serpentine",{nest:z,sim:z.sim,rig:()=>ue,scene:()=>ge}),un(W=>Ce(W))}),He.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{let W=et(i.get());return tt({type:"read",component:"Serpentine",field:"hero",value:W}),W},snakes:()=>{let W=et(d.get());return tt({type:"read",component:"Serpentine",field:"snakes",value:W}),W},held:()=>{let W=et(l.get());return tt({type:"read",component:"Serpentine",field:"held",value:W}),W},cinematic:()=>{let W=et(t.get());return tt({type:"read",component:"Serpentine",field:"cinematic",value:W}),W}},snapshot:()=>{let W={hero:et(i.get()),snakes:et(d.get()),held:et(l.get()),cinematic:et(t.get())};return tt({type:"snapshot",component:"Serpentine",value:W}),W},read(W){if(Object.prototype.hasOwnProperty.call(this.readable,W))return this.readable[W]();Fn("Serpentine",W,"read")},actionable:{focus:(...W)=>(tt({type:"act",component:"Serpentine",action:"focus",args:W}),Pn(()=>De(...W)))},act(W,...Me){if(Object.prototype.hasOwnProperty.call(this.actionable,W))return this.actionable[W](...Me);throw tt({type:"unknown_action",component:"Serpentine",action:W}),new Error("[Clarity AI] Unknown action '"+W+"' on Serpentine. Declared: focus")},batch(W){return W(this)},forbidden:[]},He},"Serpentine")}kn(yo,document.getElementById("app"));
