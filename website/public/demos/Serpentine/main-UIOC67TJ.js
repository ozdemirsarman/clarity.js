var Je=null,Pe=null,Bt=0,Kt=!1,xo=1,At=new Set,st=class{constructor(t=Pe){this.id=xo++,this.parent=t,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=t?t.ctx:null,this.onError=null,t&&(t.children??(t.children=new Set)).add(this)}disposeChildren(){if(this.children){let t=[...this.children];this.children=null;for(let o=t.length-1;o>=0;o--)t[o].dispose()}if(this.disposers){let t=this.disposers;this.disposers=null;for(let o=t.length-1;o>=0;o--)try{t[o]()}catch(i){console.error("[Clarity cleanup]",i)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function ct(e,t,o){let i=Pe,n=Je;Pe=e,Je=t;try{return o()}finally{Pe=i,Je=n}}function bo(e,t){for(let o=t;o;o=o.parent)if(typeof o.onError=="function"){o.onError(e);return}throw e}function Mn(e){Je&&!Je.disposed&&(e._subscribers.add(Je),Je._deps.add(e))}function En(e){for(let t of[...e._subscribers])t._mark()}function Sn(){if(Bt>0||Kt)return;Kt=!0;let e=null,t=0;try{for(;At.size>0;){if(++t>1e5)throw At.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let o=[...At].sort((i,n)=>i.id-n.id);At.clear();for(let i of o)if(!i.disposed)try{i._run()}catch(n){e??(e=n)}}}finally{Kt=!1}if(e)throw e}function It(e){for(let t of e._deps)t._subscribers.delete(e);e._deps.clear()}function Fe(e){let t=e,o=new Set,i=()=>{o.size&&(En(n),Sn())},n={get(){return Mn(n),t},set(s){return Object.is(t,s)||(t=s,i()),s},notify(){Ot++,i()},_notifyQuiet:i,update(s){return n.set(s(t))},peek(){return t},subscribe(s){let r=!0;return Le(()=>{let l=n.get();if(r){r=!1;return}Mt(()=>s(l))})},_type:"signal",_subscribers:o};return n}function Le(e){let t=new st(Pe);t._type="effect",t._fn=e,t._deps=new Set,t._cleanup=null,t._mark=()=>{t.disposed||At.add(t)},t._run=()=>{if(!t.disposed){if(t.disposeChildren(),t._cleanup){let n=t._cleanup;t._cleanup=null;try{n()}catch(s){console.error("[Clarity effect cleanup]",s)}}It(t);try{let n=ct(t,t,e);typeof n=="function"&&(t._cleanup=n)}catch(n){bo(n,t.parent)}}};let o=t.dispose.bind(t);t.dispose=()=>{if(!t.disposed&&(o(),At.delete(t),It(t),t._cleanup)){let n=t._cleanup;t._cleanup=null;try{n()}catch(s){console.error("[Clarity effect cleanup]",s)}}},t._run();let i=()=>t.dispose();return i._effect=t,i}function $e(e){let t,i={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){i._dirty||(i._dirty=!0,En(i))},get(){return Mn(i),i._dirty&&(It(i),t=ct(Pe,i,e),i._dirty=!1),t},peek(){return i._dirty&&(It(i),t=ct(Pe,i,e),i._dirty=!1),t}};return i}function Xt(e){Bt++;try{return e()}finally{Bt--,Bt===0&&Sn()}}function Mt(e){let t=Je;Je=null;try{return e()}finally{Je=t}}function Ut(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var Ot=0;function Tn(){return Pe}function Et(e){return Pe&&(Pe.disposers??(Pe.disposers=[])).push(e),e}function Jt(e){Pe&&(Pe.mounts??(Pe.mounts=[])).push(e)}function St(e){if(!e||e.disposed)return;if(e.children)for(let o of[...e.children])St(o);if(e.mounted)return;e.mounted=!0;let t=e.mounts;if(e.mounts=null,!!t)for(let o of t)try{let i=ct(e,null,o);typeof i=="function"&&(e.disposers??(e.disposers=[])).push(i)}catch(i){console.error("[Clarity onMount]",i)}}var ht=new Set;function Zt(){return[...ht].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function kn(e,t,o={}){if(!t)throw new Error("[Clarity] mount: container element not found");t.innerHTML="";let i=new st(null),n;try{n=ct(i,null,()=>e(o))}catch(c){throw i.dispose(),c}if(!Ln(n))return i.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let s=n.nodeType===11?[...n.childNodes]:[n];t.appendChild(n);for(let c of s)c.__clarity_ai__&&ht.add(c);St(i);for(let c of s)wo(c);let r=!1,l=()=>{if(!r){r=!0,i.dispose();for(let c of s)ht.delete(c),_o(c),c.parentNode&&c.parentNode.removeChild(c)}};return globalThis.__clarity_hmr__?.roots.add({ComponentFn:e,container:t,props:o,unmount:l}),l}function wo(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(o.__clarity_ai__&&ht.add(o),typeof o.__clarity_mount__=="function"&&!o.__clarity_mounted__){o.__clarity_mounted__=!0;try{o.__clarity_mount__()}catch(i){console.error("[Clarity onMount]",i)}}}function _o(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(typeof o.__clarity_cleanup__=="function"&&!o.__clarity_cleaned__){o.__clarity_cleaned__=!0,ht.delete(o);try{o.__clarity_cleanup__()}catch(i){console.error("[Clarity onCleanup]",i)}}}var Mo=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Eo=/^(javascript|vbscript|data):/i,So=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function To(e,t){if(t==null||typeof t=="boolean"||!Mo.has(String(e).toLowerCase()))return t;let o=String(t).replace(/[\u0000-\u0020]+/g,"");return Eo.test(o)&&!So.test(o)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):t}var bn=null;function Cn(e){bn?bn._mounts.push(e):Pe?Jt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Nn=[],ko=new Set,Vt=!1;function et(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(wn):Object.fromEntries(Object.entries(e).map(([t,o])=>[t,wn(o)])))}catch{return Object.freeze(e)}}function wn(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function tt(e){let t=Object.freeze({...e,timestamp:Date.now()});return Nn.push(t),ko.forEach(o=>{try{o(t)}catch{}}),t}function Pn(e){return Xt(()=>{let t=Vt;Vt=!0;try{return e()}finally{Vt=t}})}function Rn(){return[...Nn]}var Yt=class extends Error{constructor(t,o={}){super(t),this.name="ClarityAIForbiddenError",this.component=o.component,this.field=o.field,this.kind=o.kind}};function Fn(e,t,o="access"){throw tt({type:"forbidden_"+o,component:e,field:t}),new Yt(`[Clarity AI] Forbidden: an agent attempted to ${o} '${t}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:t,kind:o})}var Co="http://www.w3.org/2000/svg",_n="http://www.w3.org/1999/xlink";function Ln(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function pt(e){if(e==null||e===!1||e===!0)return null;if(Ln(e))return e;if(Array.isArray(e)){let t=document.createDocumentFragment();for(let o of e.flat(1/0)){let i=pt(o);i&&t.appendChild(i)}return t}return document.createTextNode(String(e))}function yt(...e){if(e.length===1)return e[0]??null;let t=document.createDocumentFragment();for(let o of e)o&&t.appendChild(o);return t}function zn(e){let t=document.createComment(e),o=document.createComment("/"+e),i=document.createDocumentFragment();return i.appendChild(t),i.appendChild(o),{start:t,end:o,frag:i}}function No(e,t){let o=t.parentNode;if(!o)return;let i=e.nextSibling;for(;i&&i!==t;){let n=i.nextSibling;o.removeChild(i),i=n}}function Po(e,t){e&&t.parentNode&&t.parentNode.insertBefore(e,t)}function Dn(e){return!!(e&&e.isConnected)}function xt(e,t){let o=new st(Pe);o.name=t;let i=ct(o,null,e);return i&&typeof i=="object"&&i.nodeType===1&&(i.__clarity_owner__=o,i.__clarity_cleanup__=()=>o.dispose(),i.__clarity_mount__=()=>St(o),i.__clarity_ai__&&((o.mounts??(o.mounts=[])).unshift(()=>{ht.add(i)}),(o.disposers??(o.disposers=[])).push(()=>{ht.delete(i)}))),i}function Ro(e,t,o="clarity:block"){let{start:i,end:n,frag:s}=zn(o),r=Pe,l=null,c,f=!0;return Le(()=>{let h=e();!f&&Object.is(h,c)||(f=!1,c=h,Mt(()=>{l&&(l.dispose(),l=null),No(i,n),l=new st(r);let d=pt(ct(l,null,()=>t(h)));Po(d,n),Dn(n)&&St(l)}))}),s}function Tt(e,t,o){return Ro(()=>!!e(),i=>i?t():o?o():null,"clarity:when")}function Bn(e,t,o,i){let{start:n,end:s,frag:r}=zn("clarity:list"),l=new st(Pe),c=[],f=new Map,h=Ot,d=v=>v.start??v.node,k=(v,C)=>{let F=s.parentNode;if(!F)return;if(!v.start){F.insertBefore(v.node,C);return}let B=v.start;for(;B;){let Q=B.nextSibling;if(F.insertBefore(B,C),B===v.end)break;B=Q}},T=v=>{v.owner.dispose();let C=s.parentNode;if(!v.start){v.node?.parentNode?.removeChild(v.node);return}let F=v.start;for(;F;){let B=F.nextSibling;if(F.parentNode?.removeChild(F),F===v.end)break;F=B}},b=(v,C,F)=>{let B={key:F,item:Fe(v),index:Fe(C),owner:new st(l),pos:-1};i&&i._type==="signal"&&(B.item._source=i);let Q=pt(ct(B.owner,null,()=>o(B.item,B.index)));if(Q||(Q=document.createTextNode("")),Q.nodeType===11){B.start=document.createComment("row"),B.end=document.createComment("/row");let ie=document.createDocumentFragment();ie.appendChild(B.start),ie.appendChild(Q),ie.appendChild(B.end),B.frag=ie}else B.node=Q;return B};return Le(()=>{let v=e();v==null?v=[]:Array.isArray(v)||(v=typeof v[Symbol.iterator]=="function"?Array.from(v):[]),Mt(()=>{c.forEach((D,ee)=>{D.pos=ee});let C=h!==Ot,F=new Array(v.length),B=[];for(let D=0;D<v.length;D++){let ee=v[D],ae=t?t(ee,D):ee,he=f.get(ae),pe=he&&he.length?he.shift():null;pe?(C&&Object.is(pe.item.peek(),ee)?pe.item._notifyQuiet():pe.item.set(ee),pe.index.set(D)):(pe=b(ee,D,ae),B.push(pe)),F[D]=pe}for(let D of f.values())for(let ee of D)T(ee);let Q=F.map(D=>D.pos>=0&&!B.includes(D)?D.pos:-1),ie=Fo(Q),oe=s;for(let D=F.length-1;D>=0;D--){let ee=F[D];ee.frag?(s.parentNode?.insertBefore(ee.frag,oe),ee.frag=null):ie[D]||k(ee,oe),oe=d(ee)}c=F,h=Ot,f=new Map;for(let D of c){let ee=f.get(D.key);ee?ee.push(D):f.set(D.key,[D])}if(B.length&&Dn(s))for(let D of B)St(D.owner)})}),r}function Fo(e){let t=e.length,o=new Array(t).fill(!1),i=[],n=new Array(t).fill(-1);for(let r=0;r<t;r++){let l=e[r];if(l<0)continue;let c=0,f=i.length;for(;c<f;){let h=c+f>>1;e[i[h]]<l?c=h+1:f=h}c>0&&(n[r]=i[c-1]),i[c]=r}let s=i.length?i[i.length-1]:-1;for(;s>=0;)o[s]=!0,s=n[s];return o}function ze(e){if(typeof e!="function")return pt(e)??document.createTextNode("");let t=null,o=null,i=s=>{if(!o){o=s;return}let r=o[0],l=r.parentNode;if(l){let c=new Set(s);for(let f of s)l.insertBefore(f,r);for(let f of o)!c.has(f)&&f.parentNode===l&&l.removeChild(f)}o=s};if(Le(()=>{let s=e();if(s==null||typeof s!="object"){let c=s==null?"":String(s);if(t&&o&&o.length===1&&o[0]===t){t.data!==c&&(t.data=c);return}t=document.createTextNode(c),i([t]);return}let r=pt(s),l=r?r.nodeType===11?[...r.childNodes]:[r]:[];l.length===0&&(l=[document.createTextNode("")]),t=null,i(l)}),o.length===1)return o[0];let n=document.createDocumentFragment();for(let s of o)n.appendChild(s);return n}function kt(e,t,o){if(o==null||o===!1){t.startsWith("xlink:")?e.removeAttributeNS?.(_n,t.slice(6)):e.removeAttribute(t);return}let i=o===!0?"":To(t,String(o));t.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(_n,t,i):e.setAttribute(t,i)}function On(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(On).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(t=>e[t]).join(" "):String(e)}function lt(e,t,o){let i=[On(t),o].filter(Boolean).join(" ");e.namespaceURI===Co||typeof e.className!="string"?e.setAttribute("class",i):e.className!==i&&(e.className=i)}function In(e,t){if(t==null||t===!1){e.removeAttribute("style");return}if(typeof t=="string"){e.setAttribute("style",t);return}if(typeof t=="object"){e.style.cssText="";for(let[o,i]of Object.entries(t)){if(i==null||i===!1)continue;let n=o.startsWith("--")?o:o.replace(/[A-Z]/g,s=>"-"+s.toLowerCase());typeof e.style.setProperty=="function"?e.style.setProperty(n,String(i)):e.style[o]=i}}}var Oe={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,t,o){let i=Math.sin(o/2);return e[0]=t[0]*i,e[1]=t[1]*i,e[2]=t[2]*i,e[3]=Math.cos(o/2),e},copy(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e},multiply(e,t,o){let i=t[0],n=t[1],s=t[2],r=t[3],l=o[0],c=o[1],f=o[2],h=o[3];return e[0]=i*h+r*l+n*f-s*c,e[1]=n*h+r*c+s*l-i*f,e[2]=s*h+r*f+i*c-n*l,e[3]=r*h-i*l-n*c-s*f,e},slerp(e,t,o,i){let n=o[0],s=o[1],r=o[2],l=o[3],c=t[0]*n+t[1]*s+t[2]*r+t[3]*l;c<0&&(c=-c,n=-n,s=-s,r=-r,l=-l);let f=1-i,h=i;if(c<.9995){let C=Math.acos(c),F=Math.sin(C);f=Math.sin((1-i)*C)/F,h=Math.sin(i*C)/F}let d=t[0]*f+n*h,k=t[1]*f+s*h,T=t[2]*f+r*h,b=t[3]*f+l*h,v=Math.hypot(d,k,T,b)||1;return e[0]=d/v,e[1]=k/v,e[2]=T/v,e[3]=b/v,e},look(e,t,o=[0,1,0]){let i=t[0],n=t[1],s=t[2],r=Math.hypot(i,n,s);if(r<1e-9)return e;i/=r,n/=r,s/=r;let l=o[1]*s-o[2]*n,c=o[2]*i-o[0]*s,f=o[0]*n-o[1]*i;r=Math.hypot(l,c,f),r<1e-6&&(l=1,c=0,f=0,r=1),l/=r,c/=r,f/=r;let h=n*f-s*c,d=s*l-i*f,k=i*c-n*l,T=l+d+s;if(T>0){let b=Math.sqrt(T+1)*2;e[3]=b/4,e[0]=(k-n)/b,e[1]=(i-f)/b,e[2]=(c-h)/b}else if(l>d&&l>s){let b=Math.sqrt(1+l-d-s)*2;e[3]=(k-n)/b,e[0]=b/4,e[1]=(h+c)/b,e[2]=(i+f)/b}else if(d>s){let b=Math.sqrt(1+d-l-s)*2;e[3]=(i-f)/b,e[0]=(h+c)/b,e[1]=b/4,e[2]=(n+k)/b}else{let b=Math.sqrt(1+s-l-d)*2;e[3]=(c-h)/b,e[0]=(i+f)/b,e[1]=(n+k)/b,e[2]=b/4}return e},fromEulerYXZ(e,t,o,i){let n=Math.cos(t/2),s=Math.cos(o/2),r=Math.cos(i/2),l=Math.sin(t/2),c=Math.sin(o/2),f=Math.sin(i/2);return e[0]=l*s*r+n*c*f,e[1]=n*c*r-l*s*f,e[2]=n*s*f-l*c*r,e[3]=n*s*r+l*c*f,e}},Ee={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,t){return e.set(t),e},multiply(e,t,o){let i=t[0],n=t[1],s=t[2],r=t[3],l=t[4],c=t[5],f=t[6],h=t[7],d=t[8],k=t[9],T=t[10],b=t[11],v=t[12],C=t[13],F=t[14],B=t[15];for(let Q=0;Q<4;Q++){let ie=o[Q*4],oe=o[Q*4+1],D=o[Q*4+2],ee=o[Q*4+3];e[Q*4]=i*ie+l*oe+d*D+v*ee,e[Q*4+1]=n*ie+c*oe+k*D+C*ee,e[Q*4+2]=s*ie+f*oe+T*D+F*ee,e[Q*4+3]=r*ie+h*oe+b*D+B*ee}return e},invert(e,t){let o=t[0],i=t[1],n=t[2],s=t[3],r=t[4],l=t[5],c=t[6],f=t[7],h=t[8],d=t[9],k=t[10],T=t[11],b=t[12],v=t[13],C=t[14],F=t[15],B=o*l-i*r,Q=o*c-n*r,ie=o*f-s*r,oe=i*c-n*l,D=i*f-s*l,ee=n*f-s*c,ae=h*v-d*b,he=h*C-k*b,pe=h*F-T*b,ke=d*C-k*v,X=d*F-T*v,$=k*F-T*C,M=B*$-Q*X+ie*ke+oe*pe-D*he+ee*ae;return M?(M=1/M,e[0]=(l*$-c*X+f*ke)*M,e[1]=(n*X-i*$-s*ke)*M,e[2]=(v*ee-C*D+F*oe)*M,e[3]=(k*D-d*ee-T*oe)*M,e[4]=(c*pe-r*$-f*he)*M,e[5]=(o*$-n*pe+s*he)*M,e[6]=(C*ie-b*ee-F*Q)*M,e[7]=(h*ee-k*ie+T*Q)*M,e[8]=(r*X-l*pe+f*ae)*M,e[9]=(i*pe-o*X-s*ae)*M,e[10]=(b*D-v*ie+F*B)*M,e[11]=(d*ie-h*D-T*B)*M,e[12]=(l*he-r*ke-c*ae)*M,e[13]=(o*ke-i*he+n*ae)*M,e[14]=(v*Q-b*oe-C*B)*M,e[15]=(h*oe-d*Q+k*B)*M,e):Ee.identity(e)},perspective(e,t,o,i,n){let s=1/Math.tan(t/2),r=1/(i-n);return e.fill(0),e[0]=s/o,e[5]=s,e[10]=(n+i)*r,e[11]=-1,e[14]=2*n*i*r,e},ortho(e,t,o,i,n,s,r){let l=1/(t-o),c=1/(i-n),f=1/(s-r);return e.fill(0),e[0]=-2*l,e[5]=-2*c,e[10]=2*f,e[12]=(t+o)*l,e[13]=(n+i)*c,e[14]=(r+s)*f,e[15]=1,e},compose(e,t,o,i){let n=o[0],s=o[1],r=o[2],l=o[3],c=n+n,f=s+s,h=r+r,d=n*c,k=n*f,T=n*h,b=s*f,v=s*h,C=r*h,F=l*c,B=l*f,Q=l*h;return e[0]=(1-(b+C))*i[0],e[1]=(k+Q)*i[0],e[2]=(T-B)*i[0],e[3]=0,e[4]=(k-Q)*i[1],e[5]=(1-(d+C))*i[1],e[6]=(v+F)*i[1],e[7]=0,e[8]=(T+B)*i[2],e[9]=(v-F)*i[2],e[10]=(1-(d+b))*i[2],e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},lookAt(e,t,o,i=[0,1,0]){let n=t[0]-o[0],s=t[1]-o[1],r=t[2]-o[2],l=Math.hypot(n,s,r)||1;n/=l,s/=l,r/=l;let c=i[1]*r-i[2]*s,f=i[2]*n-i[0]*r,h=i[0]*s-i[1]*n;l=Math.hypot(c,f,h),l<1e-6&&(c=1,f=0,h=0,l=1),c/=l,f/=l,h/=l;let d=s*h-r*f,k=r*c-n*h,T=n*f-s*c;return e[0]=c,e[1]=f,e[2]=h,e[3]=0,e[4]=d,e[5]=k,e[6]=T,e[7]=0,e[8]=n,e[9]=s,e[10]=r,e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},transformPoint(e,t,o){let i=o[0],n=o[1],s=o[2],r=t[3]*i+t[7]*n+t[11]*s+t[15]||1;return e[0]=(t[0]*i+t[4]*n+t[8]*s+t[12])/r,e[1]=(t[1]*i+t[5]*n+t[9]*s+t[13])/r,e[2]=(t[2]*i+t[6]*n+t[10]*s+t[14])/r,e}};var Un=`#version 300 es
`,Hn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,$t=0,qe=class{constructor({attributes:t={},index:o=null,count:i,instances:n,mode:s="triangles"}={}){this.id=++$t,this.mode=s,this.attributes={};for(let[l,c]of Object.entries(t))this.attributes[l]={size:3,instanced:!1,dynamic:!1,version:1,...c};this.index=o?{data:o,version:1}:null;let r=Object.values(this.attributes).find(l=>!l.instanced);this.count=i??(o?o.length:r?r.data.length/r.size:0),this.instances=n,this._gpu=null}touch(t){return this.attributes[t].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function Ve({vertex:e,fragment:t,uniforms:o={},defines:i={},blend:n=null,depthTest:s=!0,depthWrite:r=!0,cull:l="back",polygonOffset:c=null,colorWrite:f=!0}){let h={id:++$t,vertex:e,fragment:t,uniforms:o,defines:i,blend:n,depthTest:s,depthWrite:r,cull:l,polygonOffset:c,colorWrite:f,_key:null};return Lo?.(h),h}var Lo=null;var Ze=class{constructor({width:t,height:o=t,depth:i=0,data:n,format:s=i?"r8":"rgba8",filter:r="linear",wrap:l=i?"repeat":"clamp",mipmap:c=!1}){this.width=t,this.height=o,this.depth=i,this.data=n,this.format=s,this.filter=r,this.wrap=l,this.mipmap=c,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Re=class{constructor(t=null,o=null){this.geometry=t,this.material=o,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.skin=null,this.world=Ee.create(),this._local=Ee.create(),this._q=Oe.create()}add(...t){for(let o of t)o.parent?.remove(o),o.parent=this,this.children.push(o);return this}remove(t){let o=this.children.indexOf(t);return o>=0&&(this.children.splice(o,1),t.parent=null),this}updateWorld(t){Ee.compose(this._local,this.position,this.quaternion||Oe.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),t?Ee.multiply(this.world,t,this._local):this.world.set(this._local);for(let o of this.children)o.updateWorld(this.world)}},nt=class{constructor(){this.projection=Ee.create(),this.world=Ee.create(),this.view=Ee.create(),this.viewProjection=Ee.create(),this.inverseProjection=Ee.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(t=this.fov,o=this.aspect,i=this.near,n=this.far){return this.fov=t,this.aspect=o,this.near=i,this.far=n,this.isOrtho=!1,Ee.perspective(this.projection,t*Math.PI/180,o,i,n),this._sync()}ortho(t,o,i,n,s,r){return this.isOrtho=!0,this.near=s,this.far=r,Ee.ortho(this.projection,t,o,i,n,s,r),this._sync()}place(t,o,i){return this.position[0]=t[0],this.position[1]=t[1],this.position[2]=t[2],Ee.lookAt(this.world,t,o,i),this._sync()}shift(t,o,i){return this.position[0]+=t,this.position[1]+=o,this.position[2]+=i,this.world[12]+=t,this.world[13]+=o,this.world[14]+=i,this._sync()}_sync(){return Ee.invert(this.view,this.world),Ee.multiply(this.viewProjection,this.projection,this.view),Ee.invert(this.inverseProjection,this.projection),this}project(t,o=[0,0,0]){return Ee.transformPoint(o,this.viewProjection,t)}ray(t,o,i=[0,0,0],n=[0,0,0]){let s=Ee.invert(jn,this.viewProjection),r=Ee.transformPoint(Gn,s,[t,o,-1]),l=Ee.transformPoint(Qn,s,[t,o,1]),c=l[0]-r[0],f=l[1]-r[1],h=l[2]-r[2],d=Math.hypot(c,f,h)||1;return i[0]=r[0],i[1]=r[1],i[2]=r[2],n[0]=c/d,n[1]=f/d,n[2]=h/d,{origin:i,direction:n}}toGround(t,o,i=0,n=[0,0,0]){let s=Ee.invert(jn,this.viewProjection),r=Ee.transformPoint(Gn,s,[t,o,-1]),l=Ee.transformPoint(Qn,s,[t,o,1]),c=l[1]-r[1];if(Math.abs(c)<1e-9)return null;let f=(i-r[1])/c;return f<0?null:(n[0]=r[0]+(l[0]-r[0])*f,n[1]=i,n[2]=r[2]+(l[2]-r[2])*f,n)}},jn=Ee.create(),Gn=[0,0,0],Qn=[0,0,0],zo=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function en(e,{alpha:t=!1,antialias:o=!1,preserveDrawingBuffer:i=!1}={}){let n=e.getContext("webgl2",{alpha:t,antialias:o,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!n)throw new Error("[clarity-gl] WebGL2 is not available");let s=zo(n),r=new Map,l={calls:0,triangles:0,programs:0,frames:0,restored:0},c=null,f=e.width,h=e.height,d=null,k=!1,T=!1,b=0,v=new Set,C=new Set,F=()=>{T=!!(n.getExtension("EXT_color_buffer_float")||n.getExtension("EXT_color_buffer_half_float")),n.pixelStorei(n.UNPACK_ALIGNMENT,1)};F(),e.addEventListener("webglcontextlost",p=>{p.preventDefault(),k=!0}),e.addEventListener("webglcontextrestored",()=>{F(),b++,r.clear(),l.programs=0,l.restored++,d=null,c=null;for(let p in M)M[p]=void 0;for(let p of v)p._make();n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,f,h),k=!1;for(let p of C)try{p()}catch(j){console.error("[clarity-gl] onRestore:",j)}});function B(p,j,ce){let J=n.createShader(p);if(n.shaderSource(J,j),n.compileShader(J),!n.getShaderParameter(J,n.COMPILE_STATUS)){let se=n.getShaderInfoLog(J)||"",ue=+(se.match(/ERROR: \d+:(\d+)/)||[])[1],ve=j.split(`
`),_=ue?ve.slice(Math.max(0,ue-3),ue+2).map((be,ye)=>`${Math.max(1,ue-2)+ye}: ${be}`).join(`
`):"";throw n.deleteShader(J),new Error(`[clarity-gl] ${ce} shader did not compile
${se}
${_}`)}return J}function Q(p){p._key||(p._key=Object.entries(p.defines).map(([_,be])=>`#define ${_} ${be}
`).join("")+"\0"+p.vertex+"\0"+p.fragment);let j=r.get(p._key);if(j)return j;let ce=Object.entries(p.defines).map(([_,be])=>`#define ${_} ${be}
`).join(""),J=B(n.VERTEX_SHADER,Un+ce+Hn+p.vertex,"vertex"),se=B(n.FRAGMENT_SHADER,Un+ce+Hn+p.fragment,"fragment"),ue=n.createProgram();if(n.attachShader(ue,J),n.attachShader(ue,se),n.linkProgram(ue),n.deleteShader(J),n.deleteShader(se),!n.getProgramParameter(ue,n.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+n.getProgramInfoLog(ue));j={id:++$t,handle:ue,uniforms:[],attributes:[],builtin:{}};let ve=0;for(let _=0,be=n.getProgramParameter(ue,n.ACTIVE_UNIFORMS);_<be;_++){let ye=n.getActiveUniform(ue,_),Te=ye.name.replace(/\[0\]$/,""),Ae=n.getUniformLocation(ue,ye.name),a=ye.type,m,u=null;if(a===n.SAMPLER_2D||a===n.SAMPLER_2D_SHADOW||a===n.SAMPLER_3D||a===n.SAMPLER_CUBE)u={unit:ve++,target:a===n.SAMPLER_3D?n.TEXTURE_3D:a===n.SAMPLER_CUBE?n.TEXTURE_CUBE_MAP:n.TEXTURE_2D};else if(a===n.FLOAT)m=ye.size>1?L=>n.uniform1fv(Ae,L):L=>n.uniform1f(Ae,L);else if(a===n.FLOAT_VEC2)m=L=>n.uniform2fv(Ae,L);else if(a===n.FLOAT_VEC3)m=L=>n.uniform3fv(Ae,L);else if(a===n.FLOAT_VEC4)m=L=>n.uniform4fv(Ae,L);else if(a===n.FLOAT_MAT4)m=L=>n.uniformMatrix4fv(Ae,!1,L);else if(a===n.FLOAT_MAT3)m=L=>n.uniformMatrix3fv(Ae,!1,L);else if(a===n.INT||a===n.BOOL)m=L=>n.uniform1i(Ae,L);else if(a===n.INT_VEC2)m=L=>n.uniform2iv(Ae,L);else continue;let g={name:Te,loc:Ae,set:m,sampler:u};Te==="modelMatrix"||Te==="viewMatrix"||Te==="projectionMatrix"||Te==="cameraPosition"||Te==="tBones"?j.builtin[Te]=g:j.uniforms.push(g)}for(let _=0,be=n.getProgramParameter(ue,n.ACTIVE_ATTRIBUTES);_<be;_++){let ye=n.getActiveAttrib(ue,_);ye.name.startsWith("gl_")||j.attributes.push({name:ye.name,loc:n.getAttribLocation(ue,ye.name),columns:ye.type===n.FLOAT_MAT4?4:1})}return r.set(p._key,j),l.programs++,j}function ie(p){if(p._gpu&&p._gpu.gl===n&&p._gpu.gen===b)return p._gpu;let j=new Map,ce=new Map,J=null,se=0,ue=0;return p._gpu={vaos:ce,gl:n,gen:b,buffer(ve){let _=p.attributes[ve],be=j.get(ve);return be||(be={handle:n.createBuffer(),version:0},j.set(ve,be)),be.version!==_.version&&(n.bindBuffer(n.ARRAY_BUFFER,be.handle),be.version===0||be.bytes!==_.data.byteLength?(n.bufferData(n.ARRAY_BUFFER,_.data,_.dynamic?n.DYNAMIC_DRAW:n.STATIC_DRAW),be.bytes=_.data.byteLength):n.bufferSubData(n.ARRAY_BUFFER,0,_.data),be.version=_.version),be.handle},index(){return p.index?(J||(J=n.createBuffer()),se!==p.index.version&&(n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,J),n.bufferData(n.ELEMENT_ARRAY_BUFFER,p.index.data,n.STATIC_DRAW),se=p.index.version,ue=p.index.data instanceof Uint32Array?n.UNSIGNED_INT:n.UNSIGNED_SHORT),ue):0},get indexBuf(){return J},free(){for(let ve of j.values())n.deleteBuffer(ve.handle);for(let ve of ce.values())n.deleteVertexArray(ve);J&&n.deleteBuffer(J)}}}function oe(p,j){let ce=ie(p),J=ce.vaos.get(j.id),se=!J;se&&(J=n.createVertexArray(),ce.vaos.set(j.id,J)),n.bindVertexArray(J);for(let ve of j.attributes){let _=p.attributes[ve.name];if(!_){if(ve.columns===4)for(let Ae=0;Ae<4;Ae++)n.vertexAttrib4f(ve.loc+Ae,Ae===0?1:0,Ae===1?1:0,Ae===2?1:0,Ae===3?1:0);else{let Ae=ve.name==="color"||ve.name==="instanceColor"?1:0;n.vertexAttrib4f(ve.loc,Ae,Ae,Ae,ve.name==="skinWeight"?0:1)}continue}let be=ce.buffer(ve.name);if(!se)continue;n.bindBuffer(n.ARRAY_BUFFER,be);let ye=_.size/ve.columns,Te=ve.columns>1?_.size*4:0;for(let Ae=0;Ae<ve.columns;Ae++)n.enableVertexAttribArray(ve.loc+Ae),n.vertexAttribPointer(ve.loc+Ae,ye,n.FLOAT,!1,Te,Ae*ye*4),n.vertexAttribDivisor(ve.loc+Ae,_.instanced?1:0)}let ue=ce.index();return se&&p.index&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,ce.indexBuf),ue}let D=(p,j,ce,J)=>{let se=j==="nearest"?n.NEAREST:n.LINEAR,ue=ce==="repeat"?n.REPEAT:n.CLAMP_TO_EDGE;n.texParameteri(p,n.TEXTURE_MIN_FILTER,J?n.LINEAR_MIPMAP_LINEAR:se),n.texParameteri(p,n.TEXTURE_MAG_FILTER,se),n.texParameteri(p,n.TEXTURE_WRAP_S,ue),n.texParameteri(p,n.TEXTURE_WRAP_T,ue),p===n.TEXTURE_3D&&n.texParameteri(p,n.TEXTURE_WRAP_R,ue)};function ee({width:p,height:j,data:ce=null,format:J="rgba8",filter:se="linear",wrap:ue="clamp",compare:ve=!1,mipmap:_=!1}){let[be,ye,Te]=s[J],Ae=ce,a={tex:null,target:n.TEXTURE_2D,width:p,height:j,update(m){Ae=m,n.bindTexture(n.TEXTURE_2D,a.tex),n.texSubImage2D(n.TEXTURE_2D,0,0,0,p,j,ye,Te,m),_&&n.generateMipmap(n.TEXTURE_2D)},dispose(){n.deleteTexture(a.tex),v.delete(a)},_make(){a.tex=n.createTexture(),n.bindTexture(n.TEXTURE_2D,a.tex),n.texImage2D(n.TEXTURE_2D,0,be,p,j,0,ye,Te,Ae),_&&n.generateMipmap(n.TEXTURE_2D),D(n.TEXTURE_2D,J==="depth"&&!ve?"nearest":se,ue,_),ve&&(n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_FUNC,n.LEQUAL))}};return a._make(),v.add(a),a}function ae({size:p,data:j,filter:ce="linear",wrap:J="repeat"}){let se=j,ue={tex:null,target:n.TEXTURE_3D,width:p,height:p,update(ve){se=ve,n.bindTexture(n.TEXTURE_3D,ue.tex),n.texSubImage3D(n.TEXTURE_3D,0,0,0,0,p,p,p,n.RED,n.UNSIGNED_BYTE,ve)},dispose(){n.deleteTexture(ue.tex),v.delete(ue)},_make(){ue.tex=n.createTexture(),n.bindTexture(n.TEXTURE_3D,ue.tex),n.texImage3D(n.TEXTURE_3D,0,n.R8,p,p,p,0,n.RED,n.UNSIGNED_BYTE,se),D(n.TEXTURE_3D,ce,J)}};return ue._make(),v.add(ue),ue}function he(p){let j=p._gpu;return!j||j.gl!==n?(j=p._gpu=p.depth?ae({size:p.width,data:p.data,filter:p.filter,wrap:p.wrap}):ee(p),j.version=p.version,j.gl=n):j.version!==p.version&&(j.update(p.data),j.version=p.version),j}function pe(p,j,{format:ce="rgba16f",depth:J=!1,samples:se=0,filter:ue="linear",wrap:ve="clamp"}={}){p=Math.max(1,p|0),j=Math.max(1,j|0),ce==="rgba16f"&&!T&&(ce="rgba8");let _=J==="shadow",be=[],ye={width:p,height:j,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){be.forEach(Te=>Te()),be=[],ye.texture?.dispose(),ye.depthTexture?.dispose(),v.delete(ye)},_make(){let Te=n.createFramebuffer();if(be=[()=>n.deleteFramebuffer(Te)],ye.fbo=ye.draw=Te,ye.dirty=!1,n.bindFramebuffer(n.FRAMEBUFFER,Te),_?(n.drawBuffers([n.NONE]),n.readBuffer(n.NONE)):n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,ye.texture.tex,0),ye.depthTexture)n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,ye.depthTexture.tex,0);else if(J){let Ae=n.createRenderbuffer();be.push(()=>n.deleteRenderbuffer(Ae)),n.bindRenderbuffer(n.RENDERBUFFER,Ae),n.renderbufferStorage(n.RENDERBUFFER,n.DEPTH_COMPONENT24,p,j),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,Ae)}if(se>0&&!_){let Ae=n.createFramebuffer(),a=n.createRenderbuffer(),m=Math.min(se,n.getParameter(n.MAX_SAMPLES));n.bindFramebuffer(n.FRAMEBUFFER,Ae),n.bindRenderbuffer(n.RENDERBUFFER,a),n.renderbufferStorageMultisample(n.RENDERBUFFER,m,s[ce][0],p,j),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,a);let u=null;J&&(u=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,u),n.renderbufferStorageMultisample(n.RENDERBUFFER,m,n.DEPTH_COMPONENT24,p,j),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,u)),n.checkFramebufferStatus(n.FRAMEBUFFER)===n.FRAMEBUFFER_COMPLETE?(ye.draw=Ae,ye.resolveBits=n.COLOR_BUFFER_BIT|(J==="texture"?n.DEPTH_BUFFER_BIT:0),be.push(()=>{n.deleteFramebuffer(Ae),n.deleteRenderbuffer(a),u&&n.deleteRenderbuffer(u)})):(n.deleteFramebuffer(Ae),n.deleteRenderbuffer(a),u&&n.deleteRenderbuffer(u))}n.bindFramebuffer(n.FRAMEBUFFER,c?c.draw:null)}};return _||(ye.texture=ee({width:p,height:j,format:ce,filter:ue,wrap:ve})),(J==="texture"||_)&&(ye.depthTexture=ee({width:p,height:j,format:"depth",compare:_,filter:_?"linear":"nearest"})),ye._make(),v.add(ye),ye}function ke(p){!p||p.draw===p.fbo||!p.dirty||(n.bindFramebuffer(n.READ_FRAMEBUFFER,p.draw),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,p.fbo),n.blitFramebuffer(0,0,p.width,p.height,0,0,p.width,p.height,p.resolveBits,n.NEAREST),p.dirty=!1)}function X(p=null){p!==c&&ke(c),c=p,n.bindFramebuffer(n.FRAMEBUFFER,p?p.draw:null),n.viewport(0,0,p?p.width:f,p?p.height:h),p&&(p.dirty=!0)}function $(p=0,j=0,ce=0,J=1,se=!0){n.colorMask(!0,!0,!0,!0),n.depthMask(!0),n.clearColor(p,j,ce,J),n.clear(n.COLOR_BUFFER_BIT|(se?n.DEPTH_BUFFER_BIT:0)),M.depthWrite=!0,M.colorWrite=!0}let M={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function ne(p){M.blend!==p.blend&&(M.blend=p.blend,p.blend?(n.enable(n.BLEND),p.blend==="add"?n.blendFunc(n.ONE,n.ONE):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)):n.disable(n.BLEND)),M.depthTest!==p.depthTest&&(M.depthTest=p.depthTest,p.depthTest?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),n.depthFunc(n.LEQUAL)),M.depthWrite!==p.depthWrite&&(M.depthWrite=p.depthWrite,n.depthMask(p.depthWrite)),M.colorWrite!==p.colorWrite&&(M.colorWrite=p.colorWrite,n.colorMask(p.colorWrite,p.colorWrite,p.colorWrite,p.colorWrite)),M.cull!==p.cull&&(M.cull=p.cull,p.cull==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(p.cull==="front"?n.FRONT:n.BACK)));let j=p.polygonOffset;M.offset!==j&&(M.offset=j,j?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(j[0],j[1])):n.disable(n.POLYGON_OFFSET_FILL))}function K(p,j){for(let ce of p.uniforms){let J=j[ce.name];if(!J)continue;let se=typeof J=="function"?J():J.peek?J.peek():J.value;ce.sampler?(n.activeTexture(n.TEXTURE0+ce.sampler.unit),n.bindTexture(ce.sampler.target,se?se.tex||he(se).tex:null),n.uniform1i(ce.loc,ce.sampler.unit)):se!=null&&ce.set(se)}}function le(p,j){let ce=oe(p,j),J=p.count,se=p.mode==="lines"?n.LINES:p.mode==="points"?n.POINTS:n.TRIANGLES;if(p.instances!==void 0){if(p.instances<=0)return;p.index?n.drawElementsInstanced(se,J,ce,0,p.instances):n.drawArraysInstanced(se,0,J,p.instances),se===n.TRIANGLES&&(l.triangles+=J/3*p.instances)}else p.index?n.drawElements(se,J,ce,0):n.drawArrays(se,0,J),se===n.TRIANGLES&&(l.triangles+=J/3);l.calls++}let ge=null,me=0;function re(p,j){j&&j._stamp!==me&&(j._stamp=me,j.update()),ge??(ge=new Ze({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),n.activeTexture(n.TEXTURE0+p.sampler.unit),n.bindTexture(n.TEXTURE_2D,he(j?j.texture:ge).tex),n.uniform1i(p.loc,p.sampler.unit)}let xe=[];function Ce(p){if(p.visible){p.geometry&&p.material&&xe.push(p);for(let j of p.children)Ce(j)}}function De(p,j,{override:ce=null,layers:J=1}={}){if(!k){p.updateWorld(null),me++,xe.length=0,Ce(p),xe.sort((se,ue)=>!!se.material.blend-!!ue.material.blend||se.order-ue.order);for(let se of xe){if(!(se.layers&J))continue;let ue=ce||se.material,ve=Q(ue);d!==ve&&(n.useProgram(ve.handle),d=ve),ne(ue);let _=ve.builtin;_.modelMatrix&&_.modelMatrix.set(se.world),_.viewMatrix&&_.viewMatrix.set(j.view),_.projectionMatrix&&_.projectionMatrix.set(j.projection),_.cameraPosition&&_.cameraPosition.set(j.position),_.tBones&&re(_.tBones,se.skin),K(ve,ue.uniforms),le(se.geometry,ve)}n.bindVertexArray(null)}}function Se(p,j){if(k)return;let ce=Q(j);d!==ce&&(n.useProgram(ce.handle),d=ce),ne(j),ce.builtin.tBones&&re(ce.builtin.tBones,null),K(ce,j.uniforms),le(p,ce),n.bindVertexArray(null)}return{gl:n,canvas:e,stats:l,texture:ee,texture3D:ae,target:pe,setTarget:X,clear:$,render:De,draw:Se,program:Q,get lost(){return k},onRestore(p){return C.add(p),()=>C.delete(p)},setSize(p,j){f=e.width=Math.max(1,Math.round(p)),h=e.height=Math.max(1,Math.round(j)),c||n.viewport(0,0,f,h)},get width(){return f},get height(){return h},dispose(){for(let p of r.values())n.deleteProgram(p.handle);r.clear(),n.getExtension("WEBGL_lose_context")?.loseContext()}}}function tn(e,t,o=10,{top:i=e,open:n=!1}={}){let s=t/2,r=[];for(let l=0;l<o;l++){let c=l/o*Math.PI*2,f=(l+1)/o*Math.PI*2,h=Math.sin(c),d=Math.cos(c),k=Math.sin(f),T=Math.cos(f),b=h*e,v=d*e,C=k*e,F=T*e,B=h*i,Q=d*i,ie=k*i,oe=T*i;e>0&&r.push(b,-s,v,C,-s,F,ie,s,oe),i>0&&r.push(b,-s,v,ie,s,oe,B,s,Q),!n&&(i>0&&r.push(0,s,0,B,s,Q,ie,s,oe),e>0&&r.push(0,-s,0,C,-s,F,b,-s,v))}return r}function nn(e=1,t=2){let o=(1+Math.sqrt(5))/2,i=[],n=t+1,s=[[-1,o,0],[1,o,0],[-1,-o,0],[1,-o,0],[0,-1,o],[0,1,o],[0,-1,-o],[0,1,-o],[o,0,-1],[o,0,1],[-o,0,-1],[-o,0,1]],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],l=(f,h,d)=>[f[0]+(h[0]-f[0])*d,f[1]+(h[1]-f[1])*d,f[2]+(h[2]-f[2])*d],c=f=>{let h=e/Math.hypot(f[0],f[1],f[2]);i.push(f[0]*h,f[1]*h,f[2]*h)};for(let f=0;f<r.length;f+=3){let h=s[r[f]],d=s[r[f+1]],k=s[r[f+2]],T=[];for(let b=0;b<=n;b++){let v=l(h,k,b/n),C=l(d,k,b/n),F=n-b,B=[];for(let Q=0;Q<=F;Q++)B.push(F===0?v:l(v,C,Q/F));T.push(B)}for(let b=0;b<n;b++)for(let v=0;v<2*(n-b)-1;v++){let C=v>>1;v%2===0?(c(T[b][C+1]),c(T[b+1][C]),c(T[b][C])):(c(T[b][C+1]),c(T[b+1][C+1]),c(T[b+1][C]))}}return i}function on(e,t){let o=Math.cos(t),i=Math.sin(t);for(let n=0;n<e.length;n+=3){let s=e[n],r=e[n+1];e[n]=s*o-r*i,e[n+1]=s*i+r*o}return e}function rn(e,t=0){let o=e.length/3,i=new Float32Array(e.length),n=new Float32Array(e.length/3);for(let l=0;l<e.length;l+=9){let c=e[l+3]-e[l],f=e[l+4]-e[l+1],h=e[l+5]-e[l+2],d=e[l+6]-e[l],k=e[l+7]-e[l+1],T=e[l+8]-e[l+2];n[l/3]=f*T-h*k,n[l/3+1]=h*d-c*T,n[l/3+2]=c*k-f*d}if(t<=0){for(let l=0;l<o;l++){let c=Math.floor(l/3)*3,f=Math.hypot(n[c],n[c+1],n[c+2])||1;i[l*3]=n[c]/f,i[l*3+1]=n[c+1]/f,i[l*3+2]=n[c+2]/f}return i}let s=Math.cos(t*Math.PI/180),r=new Map;for(let l=0;l<o;l++){let c=Math.round(e[l*3]*1e4)+","+Math.round(e[l*3+1]*1e4)+","+Math.round(e[l*3+2]*1e4),f=r.get(c);f?f.push(l):r.set(c,[l])}for(let l of r.values())for(let c of l){let f=Math.floor(c/3)*3,h=Math.hypot(n[f],n[f+1],n[f+2])||1,d=0,k=0,T=0;for(let v of l){let C=Math.floor(v/3)*3,F=Math.hypot(n[C],n[C+1],n[C+2]);F>0&&(n[f]*n[C]+n[f+1]*n[C+1]+n[f+2]*n[C+2])/(h*F)>=s&&(d+=n[C],k+=n[C+1],T+=n[C+2])}let b=Math.hypot(d,k,T)||1;i[c*3]=d/b,i[c*3+1]=k/b,i[c*3+2]=T/b}return i}var Do=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Wn=null,Bo=()=>Wn||(Wn=new qe({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function Ct(e,t={},{defines:o={},blend:i=null}={}){let n=Ve({vertex:Do,fragment:e,uniforms:t,defines:o,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:n,uniforms:t,render(s,r=null){s.setTarget(r),s.draw(Bo(),n)}}}var mt=4;function Nt(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let t=e;if(typeof e=="string"){let o=e.replace("#","");o.length===3&&(o=o[0]+o[0]+o[1]+o[1]+o[2]+o[2]),t=parseInt(o,16)}return t=Number(t)||0,[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]}function Be(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Nt(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4))}function Oo(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(t=>t<=.0031308?t*12.92:1.055*Math.pow(t,1/2.4)-.055):Nt(e)}function an(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:Ee.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(mt*4)},uPointLight:{value:new Float32Array(mt*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},t=null,o=[0,0,0],i=[0,0,0],n=[0,0,0],s=null,r=null,l=[5,10,5],c=[0,0,0],f=()=>{for(let d=0;d<3;d++)e.uSkyLight.value[d]=i[d]+o[d],e.uGroundLight.value[d]=n[d]+o[d]},h={uniforms:e,sky(d="#ffffff",k="#000000",T=1){return i=Be(d).map(b=>b*T),n=Be(k).map(b=>b*T),f(),h},ambient(d="#ffffff",k=0){return o=Be(d).map(T=>T*k),f(),h},sun(d=[5,10,5],k="#ffffff",T=1,b=[0,0,0]){let v=[d[0]-b[0],d[1]-b[1],d[2]-b[2]],C=Math.hypot(v[0],v[1],v[2])||1,F=Be(k);return e.uSunDir.value=[v[0]/C,v[1]/C,v[2]/C],e.uSunLight.value=[F[0]*T,F[1]*T,F[2]*T],l=[d[0],d[1],d[2]],c=[b[0],b[1],b[2]],h},point(d,k,T="#ffffff",b=1,v=0,C=2){if(d<0||d>=mt)return h;let F=Be(T);return e.uPointPos.value.set([k[0],k[1],k[2],v],d*4),e.uPointLight.value.set([F[0]*b,F[1]*b,F[2]*b,C],d*4),h},fog(d,{near:k=0,far:T=0,density:b=0}={}){return t=d??null,e.uFog.value=d==null?[0,0,0]:[k,T,b],h.toScreen(e.uScreen.value>.5)},castShadows(d,k,{size:T=1024,extent:b=10,near:v=.5,far:C=200,layers:F=2,bias:B=.04}={}){(!s||s.size!==T||s.gl!==d.gl)&&(s?.target.dispose(),s={size:T,gl:d.gl,target:d.target(T,T,{depth:"shadow"}),camera:new nt,depth:Kn()});let Q=e.uSunDir.value,ie=s.camera,oe=Math.hypot(l[0]-c[0],l[1]-c[1],l[2]-c[2])||20;return ie.ortho(-b,b,-b,b,v,C),ie.place([c[0]+Q[0]*oe,c[1]+Q[1]*oe,c[2]+Q[2]*oe],c,Math.abs(Q[1])>.99?[0,0,1]:[0,1,0]),d.setTarget(s.target),d.clear(0,0,0,0),d.render(k,ie,{override:s.depth,layers:F}),e.uSunVP.value.set(ie.viewProjection),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/T,B],h},noShadows(d){return(!r||r.gl!==d.gl)&&(r={gl:d.gl,tex:d.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=r.tex,e.uSunShadow.value=[0,0,0],h},dispose(){s?.target.dispose(),r?.tex.dispose(),s=r=null},toScreen(d){return e.uScreen.value=d?1:0,t!=null&&(e.uFogColor.value=d?Oo(t):Be(t)),h}};return h}var qn=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,Io=`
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
`;var Kn=()=>Ve({vertex:Io,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var Uo=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var Ho=.1,Ke=[],Ht=new Set,gt=Fe(!1),jt=null,Pt=0,bt=0,sn=1,un=!1;function cn(e){if(!Ke.length)return;let t=Ke.slice();Xt(()=>{for(let o of t)if(!o.dead)try{o.fn(e,bt)}catch(i){console.error("[Clarity frame]",i)}})}function ln(e,t){for(let o of[...Ht])try{o.render(e,t)}catch(i){console.error("[Clarity renderer]",i)}}function jo(){if(un||Ke.length&&!gt.peek())return!0;for(let e of Ht)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Rt(){jt==null&&(jt=Uo(Go))}function Go(e){jt=null;let t=Pt?Math.max(0,(e-Pt)/1e3):0;Pt=e,un=!1;let o=gt.peek(),i=o?0:Math.min(t,Ho)*sn;o||(bt+=i,cn(i)),ln(i,!o&&Ke.length>0),jo()?Rt():Pt=0}function fn(e,t={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let o={fn:e,priority:Number(t.priority)||0,dead:!1},i=Ke.findIndex(s=>s.priority>o.priority);i<0&&(i=Ke.length),Ke.splice(i,0,o);let n=()=>{if(o.dead)return;o.dead=!0;let s=Ke.indexOf(o);s>=0&&Ke.splice(s,1)};return Tn()&&Et(n),Rt(),n}var ot={get paused(){return gt.get()},pause(){gt.set(!0)},resume(){gt.peek()&&(gt.set(!1),Pt=0,Rt())},toggle(){gt.peek()?ot.resume():ot.pause()},get timeScale(){return sn},set timeScale(e){let t=Number(e);sn=Number.isFinite(t)&&t>=0?t:1},get elapsed(){return bt},set elapsed(e){let t=Number(e);Number.isFinite(t)&&t>=0&&(bt=t)},get running(){return jt!=null},get callbacks(){return Ke.length},step(e=1/60){let t=Math.max(0,Number(e)||0);bt+=t,cn(t),ln(t,Ke.length>0)},advance(e,t=1/60){let o=Math.max(1e-4,Number(t)||.016666666666666666),i=Math.max(0,Number(e)||0),n=0;for(;i>1e-9&&n<1e6;){let s=Math.min(o,i);bt+=s,cn(s),i-=s,n++}return ln(0,Ke.length>0),n},request(){un=!0,Rt()}};function Vn(e){return Ht.add(e),Rt(),()=>{Ht.delete(e)}}var dn="clarity-gl",Ft=2,Xn=e=>Ut(e)||typeof e=="function",Qe=e=>Ut(e)?e.get():typeof e=="function"?e():e;function je(e,t,o){t!==void 0&&(Xn(t)?Le(()=>{let i=Qe(t);Mt(()=>o(i)),e.__glctx?.invalidate()}):o(t))}function Lt(e){return Ut(e)&&(e=e.peek()),typeof e=="function"?e:null}var ut=(e,t=0)=>{let o=Number(e);return Number.isFinite(o)?o:t};function Qo(e,t){if(t!=null){if(typeof t=="number"){e[0]=e[1]=e[2]=t;return}if(Array.isArray(t)){e[0]=ut(t[0]),e[1]=ut(t[1]),e[2]=ut(t[2]);return}"x"in t&&(e[0]=ut(t.x)),"y"in t&&(e[1]=ut(t.y)),"z"in t&&(e[2]=ut(t.z))}}function Wo(e){let t=e.parentElement;for(;t&&!t.__glnode;)t=t.parentElement;return t}function Jn(e){let t=e.__glnode;if(!t||e.__glkind==="scene")return;let o=Wo(e);if(!o){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}t.parent!==o.__glnode&&o.__glnode.add(t),e.__glparent=o.__glnode,e.__glctx=o.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function Zn(e){let t=e.__glnode;!t||e.__glkind==="scene"||(e.__glparent&&t.parent===e.__glparent&&e.__glparent.remove(t),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var Yn=!1;function hn(e,t){!Yn&&typeof customElements<"u"&&(customElements.get(dn)||customElements.define(dn,class extends HTMLElement{connectedCallback(){Jn(this)}disconnectedCallback(){Zn(this)}}),Yn=!0);let o=document.createElement(dn);return o.setAttribute("data-kind",e),o.style.display="none",o.__glnode=t,o.__glkind=e,o}function pn(e,t){let o=t==null?[]:Array.isArray(t)?t:typeof t=="object"&&"default"in t&&!t.nodeType?t.default:[t],i=pt(o);i&&e.appendChild(i)}var qo=/^(position|rotation|scale)-([xyz])$/,Ko=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out))$/i;function Vo(e,t,o){let i=hn(e,t);je(i,o.name,s=>{t.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",t.name)});for(let s of["position","rotation","scale"])o[s]!==void 0&&je(i,o[s],r=>Qo(t[s],r));for(let s of Object.keys(o)){let r=qo.exec(s),l=!r&&Ko.exec(s),c=l&&Lt(o[s]);r?je(i,o[s],f=>{t[r[1]]["xyz".indexOf(r[2])]=ut(f)}):c&&((t.on??(t.on={}))[l[1].toLowerCase().replace("double","dbl")]=c,i.__glon=!0)}je(i,o.pickable,s=>{t.pickable=s!==!1}),je(i,o.visible,s=>{t.visible=s!==!1}),je(i,o.castShadow,s=>{t.layers=s?t.layers|Ft:t.layers&~Ft}),je(i,o.renderOrder,s=>{t.order=ut(s)});let n=o.ref;return typeof n=="function"?n(t):n&&n._type==="signal"?n.set(t):n&&typeof n=="object"&&"current"in n&&(n.current=t),i}function mn(e={}){return xt(()=>{let t=Vo("primitive",Qe(e.object)??new Re,{...e,object:void 0});return Xn(e.object)&&je(t,e.object,o=>{let i=o??new Re;if(t.__glnode===i)return;let n=t.isConnected&&t.__glparent;n&&Zn(t),t.__glon&&(i.on=t.__glnode.on),t.__glnode=i,n&&Jn(t)}),pn(t,e.children),t},"Primitive")}function gn(e={}){return xt(()=>{let t=document.createElement("div");t.className="clarity-scene"+(e.class?" "+Qe(e.class):""),t.style.position="relative",t.style.width="100%",t.style.height="100%",t.style.overflow="hidden";let o=document.createElement("canvas");o.style.display="block",o.style.width="100%",o.style.height="100%",o.style.outline="none",t.appendChild(o);let i=new nt,n=Qe(e.camera)||{};i.perspective(n.fov??50,1,n.near??.1,n.far??1e3);let s=e.root||new Re,r=Qe(e.lights)||an(),l=Qe(e.quality),c=null,f=null,h=!1,d=!0,k=0,T=null,b=null,v=[0,0,0],C=!1,F=null,B=new Set,Q={canvas:o,el:t,camera:i,scene:s,lights:r,get renderer(){return c},get effects(){return f},get renders(){return k},get stats(){return c?c.stats:null},invalidate(){d=!0,c&&ot.request()},render(){c&&X(0)},screenshot(M="image/png",ne){return Q.render(),c?o.toDataURL(M,ne):""}};t.__glscene=Q;let ie={lights:r,camera:i,canvas:o,invalidate:Q.invalidate,_attached(M){M.__glon&&!e.events&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),oe(M.__glnode,ne=>{ne.light&&B.add(ne)})},_detached(M){oe(M.__glnode,ne=>B.delete(ne))}},oe=(M,ne)=>{ne(M);for(let K of M.children)oe(K,ne)},D=hn("scene",s);D.__glctx=ie;let ee=[0,2,6],ae=[0,0,0];i.place(ee,ae),je(D,e.camera,M=>{M&&((M.fov!=null||M.near!=null||M.far!=null)&&i.perspective(M.fov??i.fov,i.aspect,M.near??i.near,M.far??i.far),M.position&&(ee[0]=M.position[0],ee[1]=M.position[1],ee[2]=M.position[2]),M.lookAt&&(ae[0]=M.lookAt[0],ae[1]=M.lookAt[1],ae[2]=M.lookAt[2]),(M.position||M.lookAt)&&i.place(ee,ae))}),je(D,e.background,M=>{v=M==null||M===!1?[0,0,0]:Nt(M)}),je(D,e.fog,M=>{M?r.fog(M.color??"#000000",{near:M.near??0,far:M.far??0,density:M.density??0}):r.fog(null)}),je(D,e.shadows,M=>{C=!!M}),l&&je(D,l.level,()=>$()),pn(D,e.children),t.appendChild(D);let he=[0,0,0];function pe(){s.updateWorld(null);let M=null,ne=null,K=null,le=0;for(let ge of B){let me=ge.light;ge.visible&&(me.kind==="sky"?M=me:me.kind==="ambient"?ne=me:me.kind==="sun"?K=ge:me.kind==="point"&&le<mt&&(he[0]=ge.world[12],he[1]=ge.world[13],he[2]=ge.world[14],r.point(le++,he,me.color,me.intensity,me.distance,me.decay)))}for(;le<mt;le++)r.point(le,he,"#000000",0);M?r.sky(M.color,M.groundColor,M.intensity):r.sky("#000000","#000000",0),ne?r.ambient(ne.color,ne.intensity):r.ambient("#000000",0),K?r.sun([K.world[12],K.world[13],K.world[14]],K.light.color,K.light.intensity,K.light.target):r.sun([0,1,0],"#000000",0),K&&K.light.castShadow&&C&&(!l||l.get("shadows"))?r.castShadows(c,s,{size:l?Math.min(K.light.mapSize,l.get("shadowMapSize")):K.light.mapSize,extent:K.light.extent,layers:Ft}):r.noShadows(c)}Q.light=pe;let ke=()=>f&&(!l||l.get("effects"))?f:null;function X(M){pe(),l?.tick(),ke()?f.render(M):(c.setTarget(null),c.clear(v[0],v[1],v[2],1),c.render(s,i)),c.stats.frames++,k++}function $(){if(!c)return;let M=t.clientWidth||300,ne=t.clientHeight||150,K=Math.min(globalThis.devicePixelRatio||1,Number(Qe(e.dpr))||2)*(l?l.get("scale"):1);r.toScreen(!ke()),c.setSize(M*K,ne*K),i.perspective(i.fov,M/ne,i.near,i.far),f?.setPixelRatio?.(K),f?.setSize?.(M,ne),Q.invalidate()}return Cn(async()=>{try{c=en(o,{antialias:!!Qe(e.antialias),alpha:!!Qe(e.alpha)})}catch(K){console.error(K?.message??K);return}c.onRestore(()=>Q.invalidate()),r.noShadows(c);let M=Lt(e.effects);if(M){try{f=await M({renderer:c,scene:s,camera:i,canvas:o,lights:r,quality:l})}catch(K){console.error("[clarity-gl] the lens failed, drawing without it:",K?.message??K),f=null}if(h){f?.dispose?.();return}}typeof ResizeObserver<"u"?(b=new ResizeObserver(()=>$()),b.observe(t)):addEventListener("resize",$),$(),T=Vn({needsFrame:()=>d||Qe(e.frameloop)==="always",render(K,le){if(!c)return;let ge=Qe(e.frameloop)??"auto";(d||ge==="always"||ge==="auto"&&le)&&(d=!1,X(K))}});let ne=Lt(e.events);if(ne){let K=ne({canvas:o,camera:i,scene:s,cursor:()=>Qe(e.cursor)!==!1});F=K.stop,Q.pick=K.pick}Q.invalidate(),Lt(e.onCreated)?.(Q)}),Et(()=>{h=!0,T?.(),b?.disconnect(),F?.(),!b&&typeof removeEventListener=="function"&&removeEventListener("resize",$),f?.dispose?.(),f=null,r.dispose(),c?.dispose(),c=null}),t},"Scene")}var wt=.016666666666666666,Yo=3,vn=.34,An=1.7;function Gt(e=1){let t=e>>>0||1;return()=>(t^=t<<13,t^=t>>>17,t^=t<<5,(t>>>0)/4294967296)}var Ye=(e,t)=>{let o=Math.hypot(e,t);return .07*o*o+(o>An?.32*(o-An)*(o-An):0)};function $n(e,{seed:t=7,spacing:o=.06}={}){let i=Gt(t),n=[],s=0;for(let a of e){let m=Math.max(12,Math.round(a.length/o)+1);n.push({sp:a,start:s,n:m,spacing:a.length/(m-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:a.speed,bias:0,biasT:0}),s+=m}let r=new Float32Array(s*3),l=new Float32Array(s*3),c=new Float32Array(s),f=new Float32Array(s),h=new Uint16Array(s),d=new Uint16Array(s),k=new Uint8Array(s),T=(a,m)=>{let u=a.radius;if(m>.78)return u*(.18+.82*Math.pow((1-m)/.22,.85));let g=a.headLen*u/a.length;return m<g?u*(.82+.25*Math.sin(Math.PI*Math.min(1,m/g))):m<g*1.6?u*.86:u*(.9+.1*Math.sin(Math.PI*Math.min(1,(m-g)/.6)))};n.forEach((a,m)=>{a.bendMax=new Float32Array(a.n),a.strut=[new Float32Array(a.n),new Float32Array(a.n)];let u=a.sp.radius;a.nHead=Math.max(2,Math.round(a.sp.headLen*u/a.spacing)),a.trailTurn=a.spacing/(2.2*u),a.neck=Math.min(a.n-2,Math.max(a.nHead+6,Math.round(Math.sqrt(15*(2.4*u+.06)*u)/a.spacing)));for(let g=0;g<a.n;g++){let L=a.start+g;h[L]=m,d[L]=g;let O=T(a.sp,g/(a.n-1));c[L]=O,f[L]=1/(.4+(a.sp.radius/.1)**2);let fe=Math.max(2,Math.round(a.sp.headLen*a.sp.radius/a.spacing)),Y=g<=fe+3?a.sp.radius*1.25:Math.max(O,a.sp.radius*.6),A=Math.min(1.1,a.spacing/(Y*2.3));a.bendMax[g]=a.spacing*Math.sin(A/2);let E=a.spacing/A;a.strut[0][g]=2*E*Math.sin(Math.min(Math.PI/2,2*a.spacing/(2*E)))*.98,a.strut[1][g]=2*E*Math.sin(Math.min(Math.PI/2,3*a.spacing/(2*E)))*.98}}),n.forEach((a,m)=>{let u=(i()-.5)*.5,g=(i()-.5)*.5,L=i()*Math.PI*2,O=Math.max(.25+i()*.3,a.sp.radius*2.6),fe=i()<.5?1:-1,Y=.25+m*.22;for(let z=0;z<a.n;z++){let y=(a.start+z)*3,x=a.spacing/Math.max(.2,O);L+=fe*x,O=Math.min(1,O+.0035+(i()-.5)*.004),r[y]=u+Math.cos(L)*O,r[y+2]=g+Math.sin(L)*O,r[y+1]=Y+Math.sin(z*.11+m)*.06}let A=a.start*3,E=(a.start+1)*3;a.heading=Math.atan2(r[A+2]-r[E+2],r[A]-r[E]),b(a)}),l.set(r);function b(a){let m=a.n+16;a.trail||(a.trail=new Float32Array(m*3)),a.trailLen=0,a.trailHead=0,a.tp=null;for(let u=a.n-1;u>=1;u--)v(a,r[(a.start+u)*3],r[(a.start+u)*3+1],r[(a.start+u)*3+2],!0)}function v(a,m,u,g,L=!1){if(!Number.isFinite(m+u+g))return!1;if(!L&&a.trailLen>=2){let O=F(a,0),fe=F(a,1),Y=a.trail,A=Y[O]-Y[fe],E=Y[O+1]-Y[fe+1],z=Y[O+2]-Y[fe+2],y=Math.hypot(A,E,z),x=m-Y[O],S=u-Y[O+1],R=g-Y[O+2],N=Math.hypot(x,S,R);if(y>1e-6&&N>1e-6){A/=y,E/=y,z/=y,x/=N,S/=N,R/=N;let U=Math.max(-1,Math.min(1,A*x+E*S+z*R)),P=Math.acos(U),V=Math.min(N,a.spacing*1.25),te=a.trailTurn*(V/a.spacing);if(P>te){if(P>1.75)return!1;let H=x-A*U,w=S-E*U,q=R-z*U,G=Math.hypot(H,w,q)||1;H/=G,w/=G,q/=G;let I=a.spacing/a.trailTurn,Z=Y[O]+H*I-m,de=Y[O+1]+w*I-u,we=Y[O+2]+q*I-g;if(Z*Z+de*de+we*we<I*I*.96)return!1;let Me=Math.cos(te),We=Math.sin(te);m=Y[O]+(A*Me+H*We)*V,u=Y[O+1]+(E*Me+w*We)*V,g=Y[O+2]+(z*Me+q*We)*V}else N>V&&(m=Y[O]+x*V,u=Y[O+1]+S*V,g=Y[O+2]+R*V)}}return C(a,m,u,g),!0}function C(a,m,u,g){let L=a.trail.length/3;a.trailHead=(a.trailHead+1)%L;let O=a.trailHead*3;a.trail[O]=m,a.trail[O+1]=u,a.trail[O+2]=g,a.trailLen=Math.min(L,a.trailLen+1)}function F(a,m){let u=a.trail.length/3;return((a.trailHead-Math.min(m,a.trailLen-1))%u+u)%u*3}let B=16,Q=10,ie=16,oe=-B*vn/2,D=-.6,ee=-ie*vn/2,ae=B*Q*ie,he=new Int32Array(ae+1),pe=new Int32Array(s),ke=new Int32Array(s),X=(a,m,u)=>Math.max(0,Math.min(u-1,Math.floor((a-m)/vn)));function $(){he.fill(0);for(let m=0;m<s;m++){let u=(X(r[m*3+1],D,Q)*ie+X(r[m*3+2],ee,ie))*B+X(r[m*3],oe,B);pe[m]=u,he[u+1]++}for(let m=0;m<ae;m++)he[m+1]+=he[m];let a=he.slice(0,ae);for(let m=0;m<s;m++)ke[a[pe[m]]++]=m}function M(){$(),k.fill(0);for(let a=0;a<s;a++){let m=r[a*3],u=r[a*3+1],g=r[a*3+2],L=X(m,oe,B),O=X(u,D,Q),fe=X(g,ee,ie),Y=h[a],A=d[a];for(let E=-1;E<=1;E++){let z=O+E;if(!(z<0||z>=Q))for(let y=-1;y<=1;y++){let x=fe+y;if(!(x<0||x>=ie))for(let S=-1;S<=1;S++){let R=L+S;if(R<0||R>=B)continue;let N=(z*ie+x)*B+R;for(let U=he[N];U<he[N+1];U++){let P=ke[U];if(P<=a)continue;let V=c[a]+c[P];if(h[P]===Y&&Math.abs(d[P]-A)*n[Y].spacing<V*1.6+.02)continue;let te=r[P*3]-m,H=r[P*3+1]-u,w=r[P*3+2]-g,q=te*te+H*H+w*w;if(q>=V*V||q<1e-12)continue;let G=Math.sqrt(q),I=(V-G)/G,Z=f[a]/(f[a]+f[P]);A===0&&n[Y].held<0?Z*=.5:d[P]===0&&n[h[P]].held<0&&(Z=1-(1-Z)*.5);let de=1-Z;r[a*3]-=te*I*Z,r[a*3+1]-=H*I*Z,r[a*3+2]-=w*I*Z,r[P*3]+=te*I*de,r[P*3+1]+=H*I*de,r[P*3+2]+=w*I*de,k[a]=1,k[P]=1,A===0&&(r[a*3+1]+=(V-G)*.3),d[P]===0&&(r[P*3+1]+=(V-G)*.3)}}}}}}function ne(){for(let a of n)for(let m=0;m<2*(a.n-1);m++){let u=m<a.n-1?m:2*(a.n-1)-1-m,g=(a.start+u)*3,L=g+3,O=r[L]-r[g],fe=r[L+1]-r[g+1],Y=r[L+2]-r[g+2],A=Math.hypot(O,fe,Y)||1e-6,E=(A-a.spacing)/A,z=a.held>=0?.5:u===0?0:.5,y=1-z;r[g]+=O*E*z,r[g+1]+=fe*E*z,r[g+2]+=Y*E*z,r[L]-=O*E*y,r[L+1]-=fe*E*y,r[L+2]-=Y*E*y}}function K(){for(let a of n){{let m=a.nHead,u=a.start*3,g=(a.start+m)*3;for(let L=1;L<m;L++){let O=L/m,fe=(a.start+L)*3;for(let Y=0;Y<3;Y++)r[fe+Y]+=(r[u+Y]+(r[g+Y]-r[u+Y])*O-r[fe+Y])*.6}}for(let m=2;m<=3;m++)for(let u=0;u<a.n-m;u++){let g=(a.start+u)*3,L=g+m*3,O=r[L]-r[g],fe=r[L+1]-r[g+1],Y=r[L+2]-r[g+2],A=Math.hypot(O,fe,Y),E=a.strut[m-2][u];if(A>=E||A<1e-7)continue;let z=(A-E)/A*.5,y=u===0&&a.held<0?0:.5,x=1-y;r[g]+=O*z*y*2,r[g+1]+=fe*z*y*2,r[g+2]+=Y*z*y*2,r[L]-=O*z*x*2,r[L+1]-=fe*z*x*2,r[L+2]-=Y*z*x*2}for(let m=0;m<2;m++)for(let u=1;u<a.n-1;u++){let g=m===0?u:a.n-1-u,L=(a.start+g-1)*3,O=L+3,fe=L+6,Y=(r[L]+r[fe])*.5,A=(r[L+1]+r[fe+1])*.5,E=(r[L+2]+r[fe+2])*.5,z=r[O]-Y,y=r[O+1]-A,x=r[O+2]-E,S=Math.hypot(z,y,x),R=a.bendMax[g];if(S<=R)continue;let N=(S-R)/S,U=g-1===0&&a.held<0?0:.25;r[O]-=z*N*.5,r[O+1]-=y*N*.5,r[O+2]-=x*N*.5,r[L]+=z*N*U,r[L+1]+=y*N*U,r[L+2]+=x*N*U,r[fe]+=z*N*.25,r[fe+1]+=y*N*.25,r[fe+2]+=x*N*.25}}}function le(a,m){for(let u=0;u<2;u++){let g=m,L=u===0?1:-1;for(let O=g;O>=0&&O<a.n-1&&O+L>=0&&O+L<a.n;O+=L){let fe=(a.start+O)*3,Y=(a.start+O+L)*3,A=r[Y]-r[fe],E=r[Y+1]-r[fe+1],z=r[Y+2]-r[fe+2],y=Math.hypot(A,E,z)||1e-6;if(y<=a.spacing*1.02)continue;let x=(y-a.spacing)/y;r[Y]-=A*x,r[Y+1]-=E*x,r[Y+2]-=z*x}}}function ge(){for(let a=0;a<s;a++){let m=a*3,u=r[m],g=r[m+2],L=Ye(u,g)+c[a]*.72;r[m+1]<L&&(r[m+1]=L,l[m]+=(r[m]-l[m])*.35,l[m+2]+=(r[m+2]-l[m+2])*.35,k[a]=1);let O=Math.hypot(u,g);O>2.3&&(r[m]*=2.3/O,r[m+2]*=2.3/O)}}let me={active:!1,x:0,y:0,z:0},re={snake:-1,node:-1,x:0,y:0,z:0},xe=0;function Ce(a,m,u){if(a.held>=0)return;let g=a.start*3,L=r[g],O=r[g+2];a.wander+=u*.35,a.goalA+=u*.05*(m%2?1:-1);let fe=Math.cos(a.goalA)*a.goalR,Y=Math.sin(a.goalA)*a.goalR,A=Math.atan2(Y-O,fe-L),E=.6,z=Math.hypot(L,O);if(z>.95&&(A=Math.atan2(-O,-L),E=2.4*(z-.95)/.4+.6),a.curious=0,me.active&&a.sp.id!=="gaboon"){let I=Math.hypot(me.x-L,me.z-O);I<1.1&&(a.curious=1-I/1.1,A=Math.atan2(me.z-O,me.x-L),E=1.6*a.curious)}let y=A-a.heading;y=Math.atan2(Math.sin(y),Math.cos(y));let x=Math.sin(a.wander*1.7+m)*.8+Math.sin(a.wander*.63+m*3.1)*.6,S=Math.min(1.6,Math.max(.18,a.adv/(2.4*a.sp.radius)));a.biasT>0&&(a.biasT-=u),a.heading+=Math.max(-S,Math.min(S,y*E+x*.9+(a.biasT>0?a.bias*2.5:0)))*u,a.nextPause-=u,a.pause>0?(a.pause-=u,a.pause<=0&&(a.nextPause=4+i()*10)):a.nextPause<=0&&(a.pause=1.5+i()*3.5);let R=a.pause>0?0:1;a.speedMul+=(R-a.speedMul)*Math.min(1,u*2.5),a.liftTarget=a.pause>0?.6:a.curious>.2?.8*a.curious:.08,a.lift+=(a.liftTarget-a.lift)*Math.min(1,u*1.5);let N=a.sp.speed*a.speedMul*(1+a.curious*.4);a.want=N*u;let U=Math.cos(a.heading)*N*u,P=Math.sin(a.heading)*N*u;r[g]+=U,l[g]+=U,r[g+2]+=P,l[g+2]+=P,a.moved+=N*u,a.tp||(a.tp=[r[g],r[g+1],r[g+2]]);let V=Math.min(1,(N*u+.002)/(a.sp.radius*.9));a.tp[0]+=(r[g]-a.tp[0])*V,a.tp[1]+=(r[g+1]-a.tp[1])*V,a.tp[2]+=(r[g+2]-a.tp[2])*V;let te=F(a,0),H=a.tp[0]-a.trail[te],w=a.tp[1]-a.trail[te+1],q=a.tp[2]-a.trail[te+2],G=H*H+w*w+q*q;if(G>=a.spacing*a.spacing&&!v(a,a.tp[0],a.tp[1],a.tp[2])&&G>a.spacing*a.spacing*36){let Z=a.tp;b(a),a.tp=Z}a.flickRate=1+a.curious*3+(a.pause>0?1:0),a.nextFlick-=u*a.flickRate,a.flick>0&&(a.flick=Math.max(0,a.flick-u*2.2)),a.nextFlick<=0&&(a.flick=1,a.nextFlick=1.2+i()*3)}function De(a){if(a.held>=0)return;let m=r[a.start*3],u=r[a.start*3+1],g=r[a.start*3+2],L=0,O=F(a,0),fe=Math.cos(a.heading),Y=Math.sin(a.heading);for(;L<a.trailLen-2&&L<12&&(m-a.trail[O])*fe+(g-a.trail[O+2])*Y<a.spacing*.35;)L++,O=F(a,L);let A=a.trail[O],E=a.trail[O+1],z=a.trail[O+2],y=Math.hypot(A-m,E-u,z-g),x=0;for(let P=1;P<a.n;P++){let V=a.spacing;for(;y-x<V&&L<a.trailLen-1;)V-=y-x,m=A,u=E,g=z,L++,O=F(a,L),A=a.trail[O],E=a.trail[O+1],z=a.trail[O+2],y=Math.hypot(A-m,E-u,z-g),x=0;x+=V;let te=y>1e-6?Math.min(1,x/y):0,H=m+(A-m)*te,w=u+(E-u)*te,q=g+(z-g)*te,G=(a.start+P)*3,I=.22,Z=.08,de=(H-r[G])*I,we=(q-r[G+2])*I,Me=(w-r[G+1])*Z;r[G]+=de,l[G]+=de,r[G+2]+=we,l[G+2]+=we,r[G+1]+=Me,l[G+1]+=Me}let S=a.neck,R=r[(a.start+S)*3+1],N=a.sp.radius,U=a.lift*N*(a.sp.id==="gaboon"?0:1.2)+a.climb*(.06+N*1.2);for(let P=0;P<S;P++){let V=(a.start+P)*3+1,te=1-P/S,H=R+U*te*te*(3-2*te);if(r[V]<H){let w=(H-r[V])*.12;r[V]+=w,l[V]+=w}}}function Se(a=wt){xe+=a;let m=.985;for(let u of n){let g=u.start*3;u.hx0=r[g],u.hz0=r[g+2]}for(let u=0;u<s;u++){let g=u*3,O=n[h[u]].held>=0?m:d[u]===0?0:.55,fe=(r[g]-l[g])*O,Y=(r[g+1]-l[g+1])*m,A=(r[g+2]-l[g+2])*O;l[g]=r[g],l[g+1]=r[g+1],l[g+2]=r[g+2],r[g]+=fe,r[g+1]+=Y-14*a*a,r[g+2]+=A}n.forEach((u,g)=>Ce(u,g,a));for(let u of n)De(u);if(re.snake>=0){let u=(n[re.snake].start+re.node)*3;r[u]+=(re.x-r[u])*.6,r[u+1]+=(re.y-r[u+1])*.6,r[u+2]+=(re.z-r[u+2])*.6}for(let u=0;u<Yo;u++)ne(),M(),ge(),ne(),K();if(ne(),re.snake>=0){let u=n[re.snake],g=(u.start+re.node)*3,L=Math.max(re.y,Ye(re.x,re.z)+c[g/3]),O=re.x-r[g],fe=L-r[g+1],Y=re.z-r[g+2],A=Math.hypot(O,fe,Y),E=.05;A>E&&(O*=E/A,fe*=E/A,Y*=E/A),r[g]+=O,r[g+1]+=fe,r[g+2]+=Y;for(let z=0;z<6;z++)le(u,re.node)}for(let u=0;u<s;u++){let g=u*3,L=n[h[u]].held>=0?.06:.022,O=r[g]-l[g],fe=r[g+1]-l[g+1],Y=r[g+2]-l[g+2],A=Math.hypot(O,fe,Y);if(A>L){let E=L/A;r[g]=l[g]+O*E,r[g+1]=l[g+1]+fe*E,r[g+2]=l[g+2]+Y*E}r[g+1]-l[g+1]>.012&&(l[g+1]=r[g+1]-.012)}for(let u of n){if(u.held>=0||u.want<1e-5){u.climb*=.97;continue}let g=u.start*3,L=((r[g]-u.hx0)*Math.cos(u.heading)+(r[g+2]-u.hz0)*Math.sin(u.heading))/u.want;u.block+=((L<.45?1:0)-u.block)*.06,u.climb+=((u.block>.35?1:0)-u.climb)*(u.block>.35?.05:.015),u.adv+=(Math.max(0,L)*u.want/a-u.adv)*.08,u.stuck=u.block>.8?u.stuck+a:0,u.stuck>2.5&&(u.bias=i()<.5?-1:1,u.biasT=3,u.stuck=0)}for(let u of n)if(u.held>=0){let g=u.start*3,L=g+3;u.heading=Math.atan2(r[g+2]-r[L+2],r[g]-r[L])}}let p=0;function j(a){p+=Math.min(a,.1);let m=0;for(;p>=wt&&m<4;)Se(wt),p-=wt,m++;return m===4&&(p=0),m}function ce(a,m,u,g,L,O,fe=1.25){let Y=null;for(let A=0;A<s;A++){let E=r[A*3]-a,z=r[A*3+1]-m,y=r[A*3+2]-u,x=E*g+z*L+y*O;if(x<=0)continue;let S=E-g*x,R=z-L*x,N=y-O*x,U=c[A]*fe,P=S*S+R*R+N*N;if(P>U*U)continue;let V=x-Math.sqrt(U*U-P)/fe;(!Y||V<Y.t)&&(Y={t:V,snake:h[A],node:d[A],x:a+g*V,y:m+L*V,z:u+O*V})}return Y}function J(a,m,u,g,L){let O=n[a];O.held=m,O.pause=0,re.snake=a,re.node=m,re.x=u,re.y=g,re.z=L}function se(a,m,u){re.x=a,re.y=m,re.z=u}function ue(){if(re.snake<0)return;let a=n[re.snake];a.held=-1;let m=a.start*3,u=m+3;a.heading=Math.atan2(r[m+2]-r[u+2],r[m]-r[u]),a.pause=.6,a.liftTarget=.5,b(a),re.snake=-1,re.node=-1}function ve(a,m=0,u=0,g=0){me.active=a,me.x=m,me.y=u,me.z=g}function _(){return Array.from(r,a=>Math.round(a*1e3))}function be(a){if(!a||a.length!==r.length)return!1;for(let m=0;m<r.length;m++)r[m]=a[m]/1e3;l.set(r);for(let m of n){let u=m.start*3,g=u+3;m.heading=Math.atan2(r[u+2]-r[g+2],r[u]-r[g]),m.held=-1,m.pause=0,m.lift=0,m.climb=0,m.block=0,m.stuck=0,b(m)}return!0}function ye(a){let m=Math.round(a/wt);for(let u=0;u<m;u++)Se(wt)}function Te(a){let m=n[a],u=m.start*3;return{x:r[u],y:r[u+1],z:r[u+2]}}function Ae(){let a=1/0,m=-1/0,u=0;for(let g=0;g<s;g++)a=Math.min(a,r[g*3+1]),m=Math.max(m,r[g*3+1]),u=Math.max(u,Math.hypot(r[g*3],r[g*3+2]));return{minY:a,maxY:m,maxR:u}}return{snakes:n,pos:r,rad:c,owner:h,index:d,total:s,pointer:me,grab:re,get time(){return xe},step:Se,update:j,warmup:ye,save:_,restore:be,pick:ce,startGrab:J,moveGrab:se,endGrab:ue,setPointer:ve,headOf:Te,bounds:Ae,radiusAt:T}}var zt=`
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
`;function eo({shadowSize:e=2048}={}){let t=[-2.4,4.2,1.8],o=[2.2,2,-3.2],i=c=>{let f=Math.hypot(c[0],c[1],c[2]);return[c[0]/f,c[1]/f,c[2]/f]},n=(c,f)=>Be(c).map(h=>h*f),s=Be("#0a0908"),r=new nt;return r.ortho(-2.4,2.4,-2.4,2.4,.5,10),r.place(t,[0,0,0]),{uniforms:{uKeyDir:{value:i(t)},uKeyLight:{value:n("#ffe2c0",3.2)},uRimDir:{value:i(o)},uRimLight:{value:n("#bcd2ff",2.8)},uSkyLight:{value:n("#9fb0c8",.42)},uGroundLight:{value:n("#3a2616",.42)},uKeyVP:{value:Ee.copy(Ee.create(),r.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:r,shadowSize:e,background:s}}var Xo={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},Jo={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},Zo={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},to={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},ro={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},$o={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},er={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},tr={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},yn=(e,t,o)=>{let i=Math.min(1,Math.max(0,(o-e)/(t-e)));return i*i*(3-2*i)};function xn(e,t){let o=e.radius,i=e.length,n=e.headLen*o,s=Xo[e.id]??1,r=Jo[e.id]??.74,l=Zo[e.id]??.42,c,f,h,d=t/n;if(d<=1)c=o*(l+(s-l)*Math.pow(yn(0,.82,d),.75)),f=o*(.36+(r-.36)*yn(0,.62,d)),h=.62;else if(d<=1.7){let v=yn(1,1.7,d);c=o*(s+(.86-s)*v),f=o*(r+(.826-r)*v),h=.62+(.86-.62)*v}else{let v=t/i,C=1.7*n/i,F=Math.sin(Math.PI*Math.min(1,Math.max(0,(v-C)/(.8-C))));c=o*(.86+.14*F),f=c*.96,h=.86}let k=t/i;if(k>.76){let v=Math.pow(Math.max(0,(1-k)/.24),.72);c*=Math.max(v,0),f*=Math.max(v,0)}let T=Math.sqrt(Math.min(1,t/(.32*o))),b=Math.sqrt(Math.min(1,(i-t)/(.08*o)));return[c*T*b,f*T*b,h]}var no=`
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
`,nr=`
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
`,or=nr+`
uniform vec3 cameraPosition;
uniform vec4 uCoat;       // roughness, clear coat, its roughness, thin film
out vec4 o;
${zt}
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
`,rr=`
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth; in vec2 vWH; in vec2 vScale; in float vAngle; in vec2 vTS;
out vec4 o;
void main() { o = vec4(0.0); }
`,oo=e=>Be(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4));function ir(e,t,o){let i=ro[e.id]??30,n={...o.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(to[e.id]??2.6)/2))},uHeadLen:{value:(to[e.id]??2.6)*.85},uBelly:{value:oo(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(er[e.id]??.36)},uEyeTh:{value:Math.asin(tr[e.id]??.45)},uEyeR:{value:($o[e.id]??.2)*e.radius},uIris:{value:oo(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=Ve({vertex:no,fragment:or,uniforms:n}),r=Ve({vertex:no,fragment:rr,uniforms:n,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:r,uniforms:n}}function ar(e,t){let o=e.length,i=e.headLen*e.radius,n=Math.min(o*.3,i*2.2),s=Math.max(26,Math.round(t*.16)),r=[];for(let c=0;c<s;c++){let f=c/s;r.push((f*f*.35+f*.65)*n/o)}let l=t;for(let c=0;c<=l;c++)r.push((n+(o-n)*(c/l))/o);return r}function io(e,t,o,{quality:i,light:n,limit:s=!0}){let r=o.snakes[t],l=i==="high",c=l?26:18,f=Math.round((r.n-1)*(l?3:2)),h=ar(e,f),d=h.length,k=ro[e.id]??30,T=new Float32Array(d*4),b=new Float32Array(d),v=0;for(let y=0;y<d;y++){let x=h[y]*e.length,[S,R,N]=xn(e,x);b[y]=N;let U=.004,[P]=xn(e,Math.min(e.length,x+U));if(y>0){let V=h[y-1]*e.length,te=Math.max(.55*e.radius,(S+R)*.5);v+=(x-V)/(2*Math.PI*te/k*.84)}T[y*4]=S,T[y*4+1]=R,T[y*4+2]=-(P-S)/U,T[y*4+3]=v}let C=h.findIndex(y=>y*e.length>e.headLen*e.radius),F=d*(c+1),B=new Float32Array(F),Q=new Float32Array(F),ie=new Float32Array(F*4),oe=new Float32Array(F*2),D=new Float32Array(F);for(let y=0;y<d;y++)for(let x=0;x<=c;x++){let S=y*(c+1)+x;B[S]=y,Q[S]=x/c,ie.set(T.subarray(y*4,y*4+4),S*4),oe[S*2]=h[y],oe[S*2+1]=h[y]*e.length,D[S]=b[y]}let ee=[];for(let y=0;y<d-1;y++)for(let x=0;x<c;x++){let S=y*(c+1)+x,R=S+c+1;ee.push(S,R,S+1,R,R+1,S+1)}let ae=new qe({attributes:{aRow:{data:B,size:1},aAng:{data:Q,size:1},aProf:{data:ie,size:4},aTS:{data:oe,size:2},aBelly:{data:D,size:1}},index:F>65535?new Uint32Array(ee):new Uint16Array(ee)}),he=new Float32Array(d*5*4),pe=new Ze({width:d,height:5,data:he,format:"rgba32f",filter:"nearest"}),{mat:ke,depth:X,uniforms:$}=ir(e,t,n);$.uCurve.value=pe,$.uRowsTotal.value=v,$.uHeadRows.value=T[Math.max(0,C)*4+3];let M=new Re(ae,ke);M.name="snake-"+e.id;let ne=new Re(ae,X),K=new Re(ur(),lr(n,e.tongue));K.visible=!1,K.quaternion=Oe.create();let le=new Re;le.add(M,K);let ge=new Float32Array(d*3),me=new Float32Array(d*3),re=new Float32Array(d*3),xe=new Float32Array(d*3),Ce=0,De=new Float32Array(d*3),Se=new Float32Array(d*3),p=!1,j=[0,0,0],ce=[0,0,0],J=new Float32Array(r.n*3),se=new Float32Array(r.n*3),ue=Math.round(Math.min(10,Math.max(2,(e.radius/r.spacing)**2*1.2)));function ve(){let y=r.n,x=o.pos;for(let S=0;S<y;S++)for(let R=0;R<3;R++)J[S*3+R]=x[(r.start+S)*3+R];for(let S=0;S<ue;S++){for(let R=0;R<y;R++)for(let N=0;N<3;N++){let U=J[Math.max(0,R-1)*3+N],P=J[R*3+N],V=J[Math.min(y-1,R+1)*3+N];se[R*3+N]=R<=r.nHead||R===y-1?P:(U+2*P+V)*.25}J.set(se)}}let _=new Float32Array(r.n*3),be=new Float32Array(r.n),ye=new Float32Array(r.n),Te=!1;for(let y=0;y<r.n;y++){let x=e.radius*.6;for(let R=-1;R<=1;R++)x=Math.max(x,xn(e,Math.min(e.length,Math.max(0,(y+R)*r.spacing)))[0]);let S=Math.min(.9,r.spacing/(1.9*x));be[y]=r.spacing*Math.sin(S/2),ye[y]=r.spacing/S}let Ae=[2,3,5,8],a=Ae.map(y=>{let x=new Float32Array(r.n);for(let S=0;S<r.n;S++){let R=Math.max(ye[S],ye[Math.min(r.n-1,S+y)]);x[S]=2*R*Math.sin(Math.min(Math.PI/2,y*r.spacing/(2*R)))*.985}return x});function m(y,x,S,R){let N=(R??Math.min(y-1,x+Math.max(2,Math.round(x*.6))))*3,U=_[0]-_[N],P=_[1]-_[N+1],V=_[2]-_[N+2],te=Math.hypot(U,P,V)||1;U/=te,P/=te,V/=te;for(let H=1;H<=x;H++)_[H*3]=_[0]-U*H*S,_[H*3+1]=_[1]-P*H*S,_[H*3+2]=_[2]-V*H*S}function u(y){let x=r.n,S=Math.min(x-3,r.nHead),R=r.spacing;for(let N=0;N<y;N++){m(x,S,R);for(let U=Ae.length-1;U>=0;U--){let P=Ae[U],V=a[U];for(let te=Math.max(0,S-P+1);te<x-P;te++){let H=te*3,w=H+P*3,q=_[w]-_[H],G=_[w+1]-_[H+1],I=_[w+2]-_[H+2],Z=Math.hypot(q,G,I);if(Z>=V[te])continue;Z<1e-7&&(q=_[H]-_[Math.max(0,H-3)],G=_[H+1]-_[Math.max(1,H-2)],I=_[H+2]-_[Math.max(2,H-1)],Z=Math.hypot(q,G,I)||1);let de=(V[te]-Z)/Z,we=te<=S?0:.5,Me=1-we;_[H]-=q*de*we,_[H+1]-=G*de*we,_[H+2]-=I*de*we,_[w]+=q*de*Me,_[w+1]+=G*de*Me,_[w+2]+=I*de*Me}}for(let U=S;U<x-1;U++){let P=N&1?x-1-U+S:U;if(P<S||P>x-2)continue;let V=(P-1)*3,te=P*3,H=(P+1)*3,w=_[te]-(_[V]+_[H])*.5,q=_[te+1]-(_[V+1]+_[H+1])*.5,G=_[te+2]-(_[V+2]+_[H+2])*.5,I=Math.hypot(w,q,G);if(I<=be[P]||I<1e-9)continue;let Z=(I-be[P])/I,de=.25,we=.5,Me=.25;P===S?(de=0,we=0,Me=1.6):P===S+1&&(de=0,we=.6,Me=.4),_[te]-=w*Z*we,_[te+1]-=q*Z*we,_[te+2]-=G*Z*we,_[V]+=w*Z*de,_[V+1]+=q*Z*de,_[V+2]+=G*Z*de,_[H]+=w*Z*Me,_[H+1]+=q*Z*Me,_[H+2]+=G*Z*Me}for(let U=S;U<x-1;U++){let P=U*3,V=P+3,te=_[V]-_[P],H=_[V+1]-_[P+1],w=_[V+2]-_[P+2],q=Math.hypot(te,H,w)||1e-9,G=(q-R)/q,I=U===S?0:.5,Z=1-I;_[P]+=te*G*I,_[P+1]+=H*G*I,_[P+2]+=w*G*I,_[V]-=te*G*Z,_[V+1]-=H*G*Z,_[V+2]-=w*G*Z}}}let g=new Float32Array(r.n*3);function L(y){let x=r.n;if(!Te){_.set(J),u(120),g.set(_),Te=!0;return}_[0]=J[0],_[1]=J[1],_[2]=J[2];for(let R=3;R<x*3;R++)_[R]+=(J[R]-_[R])*.4;u(8);let S=(r.held>=0?4:1.3)*y;for(let R=0;R<x*3;R+=3){let N=_[R]-g[R],U=_[R+1]-g[R+1],P=_[R+2]-g[R+2],V=Math.hypot(N,U,P);if(V>S){let te=S/V;_[R]=g[R]+N*te,_[R+1]=g[R+1]+U*te,_[R+2]=g[R+2]+P*te}}{let R=Math.min(x-3,r.nHead);m(x,R,r.spacing,R)}g.set(_)}function O(y,x,S){let R=r.n,N=_,U=0,P=Math.min(R-2,Math.max(0,Math.floor(y))),V=Math.min(1,Math.max(0,y-P)),te=Math.max(0,P-1),H=Math.min(R-1,P+1),w=Math.min(R-1,P+2),q=V*V,G=q*V;for(let I=0;I<3;I++){let Z=N[(U+te)*3+I],de=N[(U+P)*3+I],we=N[(U+H)*3+I],Me=N[(U+w)*3+I];x[S+I]=.5*(2*de+(-Z+we)*V+(2*Z-5*de+4*we-Me)*q+(-Z+3*de-3*we+Me)*G)}}function fe(y){let x=r.n;ve();let S=Math.min(.05,Math.max(1/120,y-Ce||1/60));Ce=y,s?L(S):_.set(J);for(let w=0;w<d;w++)O(h[w]*(x-1),ge,w*3);for(let w=0;w<d;w++){let q=Math.max(0,w-1),G=Math.min(d-1,w+1),I=ge[G*3]-ge[q*3],Z=ge[G*3+1]-ge[q*3+1],de=ge[G*3+2]-ge[q*3+2],we=Math.hypot(I,Z,de)||1;xe[w*3]=I/we,xe[w*3+1]=Z/we,xe[w*3+2]=de/we}let R=!p,N=0,U=1,P=0;for(let w=0;w<d;w++){let q=xe[w*3],G=xe[w*3+1],I=xe[w*3+2];w===0&&!R&&(N=De[0],U=De[1],P=De[2]);let Z=N*q+U*G+P*I;N-=q*Z,U-=G*Z,P-=I*Z;let de=Math.hypot(N,U,P);if(de<1e-4){let Ue=Math.abs(q)<.9?1:0,Xe=Ue?0:1;N=Xe*I-0,U=0*q-Ue*I,P=Ue*G-Xe*q,de=Math.hypot(N,U,P)||1}N/=de,U/=de,P/=de,!R&&w>0&&V(q,G,I,De[w*3],De[w*3+1],De[w*3+2],.5,3.2);let we=-q*G,Me=1-G*G,We=-I*G,Ge=Math.hypot(we,Me,We);if(Ge>.15){let Ue=(R&&w===0?1:w===0?.06:.22)*Math.min(1,Ge*Ge*1.4);V(q,G,I,we/Ge,Me/Ge,We/Ge,Ue,R&&w===0?3.2:.3)}re[w*3]=N,re[w*3+1]=U,re[w*3+2]=P,me[w*3]=G*P-I*U,me[w*3+1]=I*N-q*P,me[w*3+2]=q*U-G*N}De.set(re),p=!0;function V(w,q,G,I,Z,de,we,Me){let We=I*w+Z*q+de*G;I-=w*We,Z-=q*We,de-=G*We;let Ge=Math.hypot(I,Z,de);if(Ge<1e-4)return;I/=Ge,Z/=Ge,de/=Ge;let Ue=U*de-P*Z,Xe=P*I-N*de,He=N*Z-U*I,W=Math.atan2(Ue*w+Xe*q+He*G,N*I+U*Z+P*de),_e=Math.max(-Me,Math.min(Me,W*we)),Ne=Math.cos(_e),it=Math.sin(_e),Wt=q*P-G*U,vt=G*N-w*P,qt=w*U-q*N,ft=N*Ne+Wt*it,at=U*Ne+vt*it,dt=P*Ne+qt*it,_t=Math.hypot(ft,at,dt)||1;N=ft/_t,U=at/_t,P=dt/_t}for(let w=0;w<d;w++){he[w*4]=ge[w*3],he[w*4+1]=ge[w*3+1],he[w*4+2]=ge[w*3+2];let q=(d+w)*4,G=(2*d+w)*4,I=(3*d+w)*4;he[q]=me[w*3],he[q+1]=me[w*3+1],he[q+2]=me[w*3+2],he[G]=re[w*3],he[G+1]=re[w*3+1],he[G+2]=re[w*3+2],he[I]=xe[w*3],he[I+1]=xe[w*3+1],he[I+2]=xe[w*3+2]}for(let w=0;w<d;w++){let q=Math.max(0,w-1),G=Math.min(d-1,w+1),I=Math.hypot(ge[G*3]-ge[q*3],ge[G*3+1]-ge[q*3+1],ge[G*3+2]-ge[q*3+2])||1;Se[w*3]=(xe[G*3]-xe[q*3])/I,Se[w*3+1]=(xe[G*3+1]-xe[q*3+1])/I,Se[w*3+2]=(xe[G*3+2]-xe[q*3+2])/I}for(let w=0;w<3;w++){let q=Se[0],G=Se[1],I=Se[2];for(let Z=1;Z<d-1;Z++){let de=Se[Z*3],we=Se[Z*3+1],Me=Se[Z*3+2];Se[Z*3]=(q+2*de+Se[Z*3+3])*.25,Se[Z*3+1]=(G+2*we+Se[Z*3+4])*.25,Se[Z*3+2]=(I+2*Me+Se[Z*3+5])*.25,q=de,G=we,I=Me}}for(let w=0;w<d;w++){let q=(4*d+w)*4;he[q]=Se[w*3],he[q+1]=Se[w*3+1],he[q+2]=Se[w*3+2]}pe.touch(),$.uBreath.value=1+.02*Math.sin(y*(1.1+t*.07)+t);let te=r.flick,H=te>0?Math.sin(Math.PI*Math.min(1,(1-te)*1.15)):0;if(K.visible=H>.03,K.visible){let w=A(.1*e.radius/e.length),q=Math.sin(y*34+t)*.3*H;for(let I=0;I<3;I++)ce[I]=w.dr[I],j[I]=-w.t[I]+w.dr[I]*(-.18+q);Oe.look(K.quaternion,j,ce);for(let I=0;I<3;I++)K.position[I]=w.p[I]-w.dr[I]*e.radius*.07;let G=e.radius*1.25;K.scale[0]=G*(.55+.45*H),K.scale[1]=G,K.scale[2]=e.radius*1.5*H}}let Y={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function A(y){let x=0,S=d-1;for(;S-x>1;){let N=x+S>>1;h[N]<=y?x=N:S=N}let R=h[S]>h[x]?Math.min(1,Math.max(0,(y-h[x])/(h[S]-h[x]))):0;for(let N=0;N<3;N++)Y.p[N]=ge[x*3+N]+(ge[S*3+N]-ge[x*3+N])*R,Y.sd[N]=me[x*3+N]+(me[S*3+N]-me[x*3+N])*R,Y.dr[N]=re[x*3+N]+(re[S*3+N]-re[x*3+N])*R,Y.t[N]=xe[x*3+N]+(xe[S*3+N]-xe[x*3+N])*R;return Y}function E(){let y=A(e.headLen*e.radius*.45/e.length);return{x:y.p[0]+y.dr[0]*e.radius*.3,y:y.p[1]+y.dr[1]*e.radius*.3,z:y.p[2]+y.dr[2]*e.radius*.3}}function z(){ae.dispose(),pe.dispose(),K.geometry.dispose()}return{sp:e,k:t,group:le,mesh:M,shadow:ne,update:fe,headPoint:E,frameAt:A,dispose:z,rows:d,verts:F,chain:_}}var sr=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(modelMatrix);
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,cr=`
in vec3 vW; in vec3 vN; in float vDepth; out vec4 o;
uniform vec3 cameraPosition; uniform vec3 uColor;
${zt}
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  Surface s = plain(uColor, 0.4, N);
  s.coat = 0.5;
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), 1.0), vDepth), 1.0);
}
`;function lr(e,t){return Ve({vertex:sr,fragment:cr,uniforms:{...e.uniforms,uColor:{value:Be(t)}},cull:"none"})}function ur(){let o=[],i=[];for(let s of[1,-1]){let r=o.length/3;for(let l=0;l<=14;l++){let c=l/14,f=Math.pow(Math.max(0,(c-.58)/.42),1.3),h=-.05*Math.sin(Math.PI*c)+.07*f,d=s*(.012+.16*f),k=.05*(1-.9*c*c);for(let T=0;T<5;T++){let b=T/5*Math.PI*2;o.push(d-Math.cos(b)*k,h+Math.sin(b)*k*.55,c)}}for(let l=0;l<14;l++)for(let c=0;c<5;c++){let f=r+l*5+c,h=r+l*5+(c+1)%5,d=f+5,k=h+5;i.push(f,d,h,h,d,k)}}let n=new Float32Array(o.length);for(let s=0;s<i.length;s+=3){let r=i[s]*3,l=i[s+1]*3,c=i[s+2]*3,f=o[l]-o[r],h=o[l+1]-o[r+1],d=o[l+2]-o[r+2],k=o[c]-o[r],T=o[c+1]-o[r+1],b=o[c+2]-o[r+2],v=h*b-d*T,C=d*k-f*b,F=f*T-h*k;for(let B of[r,l,c])n[B]+=v,n[B+1]+=C,n[B+2]+=F}for(let s=0;s<n.length;s+=3){let r=Math.hypot(n[s],n[s+1],n[s+2])||1;n[s]/=r,n[s+1]/=r,n[s+2]/=r}return new qe({attributes:{position:{data:new Float32Array(o)},normal:{data:n}},index:new Uint16Array(i)})}function ao(e,t,{repeat:o=!1}={}){let i=document.createElement("canvas");i.width=i.height=e;let n=i.getContext("2d",{willReadFrequently:!0});t(n,e);let s=n.getImageData(0,0,e,e).data;return new Ze({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:o?"repeat":"clamp",mipmap:!0})}function fr(e){return ao(512,(t,o)=>{t.fillStyle="#16110d",t.fillRect(0,0,o,o);for(let i=0;i<7e3;i++){let n=e()*o,s=e()*o,r=.8+e()*3.2,l=8+e()*16;t.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${l}%)`,t.globalAlpha=.3+e()*.5,t.beginPath(),t.ellipse(n,s,r,r*(.4+e()*.6),e()*3.14,0,6.283),t.fill()}t.globalAlpha=1},{repeat:!0})}function dr(){let e=Gt(11);return ao(256,(t,o)=>{t.clearRect(0,0,o,o);let i=t.createLinearGradient(0,0,o,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),t.fillStyle=i,t.beginPath(),t.moveTo(8,o/2),t.bezierCurveTo(o*.3,o*.02,o*.75,o*.08,o-6,o/2),t.bezierCurveTo(o*.75,o*.92,o*.3,o*.98,8,o/2),t.fill(),t.strokeStyle="rgba(80,55,35,0.55)",t.lineWidth=3,t.beginPath(),t.moveTo(8,o/2),t.lineTo(o-10,o/2),t.stroke(),t.lineWidth=1.4;for(let n=1;n<9;n++){let s=n/9*o*.9;t.beginPath(),t.moveTo(s,o/2),t.quadraticCurveTo(s+18,o/2-30,s+34,o*.2+n*2),t.stroke(),t.beginPath(),t.moveTo(s,o/2),t.quadraticCurveTo(s+18,o/2+30,s+34,o*.8-n*2),t.stroke()}for(let n=0;n<400;n++)t.fillStyle=`rgba(60,40,25,${e()*.25})`,t.fillRect(e()*o,e()*o,2,2)})}var hr=`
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
`,pr=`
in vec3 vW; in vec3 vN; in vec3 vO; in vec3 vTint; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform float uRough; uniform sampler2D tMap;
${zt}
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
`,mr=(e,t,o)=>{let i=n=>{let s=(n+e*12)%12,r=t*Math.min(o,1-o);return o-r*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function so(e,{quality:t,seed:o=3}){let i=Gt(o),n=t==="high",s=new Re,r=(X,$={},M={})=>Ve({vertex:hr,fragment:pr,defines:$,uniforms:{...e.uniforms,uColor:{value:Be(X.color??"#ffffff")},uRough:{value:X.roughness??1},tMap:{value:X.map??null}},...M}),l=n?160:96,c=l+1,f=12/l,h=new Float32Array(c*c*3),d=new Float32Array(c*c*3),k=(X,$)=>Ye(X,$)+Math.sin(X*7.1+$*3.3)*.006+Math.sin(X*17.3-$*13.1)*.003-.004;for(let X=0;X<c;X++)for(let $=0;$<c;$++){let M=(X*c+$)*3,ne=($/l-.5)*12,K=(X/l-.5)*12;h[M]=ne,h[M+1]=k(ne,K),h[M+2]=K;let le=(k(ne-f,K)-k(ne+f,K))/(2*f),ge=(k(ne,K-f)-k(ne,K+f))/(2*f),me=Math.hypot(le,1,ge);d[M]=le/me,d[M+1]=1/me,d[M+2]=ge/me}let T=new Uint32Array(l*l*6);for(let X=0,$=0;X<l;X++)for(let M=0;M<l;M++){let ne=X*c+M,K=ne+1,le=ne+c,ge=le+1;T[$++]=ne,T[$++]=le,T[$++]=K,T[$++]=K,T[$++]=le,T[$++]=ge}let b=fr(i);s.add(new Re(new qe({attributes:{position:{data:h},normal:{data:d}},index:T}),r({map:b,roughness:.96,color:"#b8a898"},{SOIL:1})));let v=Ee.create(),C=Oe.create(),F=Oe.create(),B=[1,0,0],Q=[0,1,0],ie=[0,0,1],oe=(X,$,M)=>(Oe.fromAxisAngle(C,B,X),Oe.multiply(C,C,Oe.fromAxisAngle(F,Q,$)),Oe.multiply(C,C,Oe.fromAxisAngle(F,ie,M)));function D(X,$,M,ne,K,le){let ge=new Float32Array(ne*16),me=le?new Float32Array(ne*3):null;for(let xe=0;xe<ne;xe++){let Ce=K(xe);ge.set(Ee.compose(v,Ce.at,oe(Ce.turn[0],Ce.turn[1],Ce.turn[2]),Ce.size),xe*16),me&&me.set(Ce.tint,xe*3)}let re={position:{data:new Float32Array(X)},normal:{data:rn(X,$)},instanceMatrix:{data:ge,size:16,instanced:!0}};me&&(re.instanceColor={data:me,size:3,instanced:!0}),s.add(new Re(new qe({attributes:re,instances:ne}),M))}let ee=[],ae=8,he=2,pe=(X,$)=>{let M=X/ae-.5,ne=($/he-.5)*.5;return[M,-Math.abs(ne)*.35+M*M*.18,ne]};for(let X=0;X<he;X++)for(let $=0;$<ae;$++){let M=pe($,X),ne=pe($+1,X),K=pe($+1,X+1),le=pe($,X+1);ee.push(...M,...K,...ne,...M,...le,...K)}let ke=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return D(ee,180,r({map:dr(),roughness:.85},{LEAF:1},{cull:"none"}),n?340:180,()=>{let X=.3+Math.pow(i(),.8)*3.8,$=i()*Math.PI*2,M=Math.cos($)*X,ne=Math.sin($)*X,K=.14+i()*.22,le=[M,Ye(M,ne)+.008+i()*.02,ne],ge=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],me=[K,K,K*(.8+i()*.4)],re=Be(ke[Math.floor(i()*ke.length)]),xe=.6+i()*.5;return{at:le,turn:ge,size:me,tint:[re[0]*xe,re[1]*xe,re[2]*xe]}},!0),D(on(tn(.018,1,6,{top:.012}),Math.PI/2),70,r({color:"#3b2a1e",roughness:.9}),n?60:30,()=>{let X=.8+i()*3.4,$=i()*Math.PI*2,M=Math.cos($)*X,ne=Math.sin($)*X,K=.25+i()*.7,le=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[M,Ye(M,ne)+.012,ne],turn:le,size:[K,.7+i()*.8,.7+i()*.8]}},!1),D(nn(1,2),180,r({color:"#6d655c",roughness:.7}),36,()=>{let X=1.6+i()*2.8,$=i()*Math.PI*2,M=Math.cos($)*X,ne=Math.sin($)*X,K=.03+i()*.07,le=[i()*3,i()*3,i()*3],ge=[K*(1+i()*.6),K*.6,K];return{at:[M,Ye(M,ne)+K*.3,ne],turn:le,size:ge,tint:mr(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density(X){e.uniforms.uFog.value[3]=X}}}}var Dt={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function gr(e){let t=atob(e),o=new Uint8Array(t.length);for(let i=0;i<t.length;i++)o[i]=t.charCodeAt(i);return new Int16Array(o.buffer)}function co({species:e,quality:t,seed:o=Dt?.seed??7,warmSeconds:i=9}){let n=$n(e,{seed:o}),s=!1;try{s=!!Dt&&Dt.counts.join()===n.snakes.map(B=>B.n).join()&&n.restore(gr(Dt.q))}catch{s=!1}let r=eo({shadowSize:t==="high"?2048:1024}),l=so(r,{quality:t}),c=e.map((B,Q)=>io(B,Q,n,{quality:t,light:r})),f=new Re;f.add(l.root);for(let B of c)f.add(B.group);let h=new Re;for(let B of c)h.add(B.shadow);let d=s?40:Math.round(i*60),k=0;function T(B=12){let Q=performance.now();for(;k<d&&performance.now()-Q<B;)n.step(),k++;return k/d}let b=0,v=e.map((B,Q)=>n.headOf(Q));function C(B,Q){n.update(B);for(let oe of c)oe.update(Q);let ie=0;e.forEach((oe,D)=>{let ee=n.headOf(D);ie+=Math.hypot(ee.x-v[D].x,ee.y-v[D].y,ee.z-v[D].z),v[D]=ee}),b+=(Math.min(1,ie/Math.max(B,.001)/1.4)-b)*Math.min(1,B*3)}function F(){return e.map((B,Q)=>{let ie=n.headOf(Q),oe=n.snakes[Q];return{id:B.id,x:Math.round(ie.x*100)/100,y:Math.round(ie.y*100)/100,z:Math.round(ie.z*100)/100,state:oe.held>=0?"held":oe.pause>0?"resting":oe.curious>.2?"curious":"crawling"}})}return{sim:n,world:l,bodies:c,root:f,shadows:h,light:r,grown:s,get warm(){return k>=d},get activity(){return b},warmSlice:T,update:C,snapshot:F}}var vr=`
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
`,Ar=`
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
`,yr=`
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
`;function lo({quality:e,nest:t}){let o=e==="high";return function({renderer:n,scene:s,camera:r}){let l=t.light,c=l.background,f=n.target(l.shadowSize,l.shadowSize,{depth:"shadow"});l.uniforms.tKeyShadow.value=f.depthTexture,l.uniforms.uKeyShadow.value[2]=1;let h={uFocus:{value:2},uAperture:{value:o?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:o?1:0}},d=new Ze({width:1,height:1,data:new Uint8Array([255,255,255,255])}),k=Ct(vr,{tDepth:{value:null},uProjInv:{value:r.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),T=Ct(Ar,{tColor:{value:null},tDepth:{value:null},tAO:{value:d},uTexel:{value:[0,0]},...h},{defines:{TAPS:o?96:56}}),b=Ct(yr,{tColor:{value:null},tDepth:{value:null},tAO:{value:d},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...h}),v=null,C=null,F=null,B=1,Q=1,ie=1;function oe(){v?.dispose(),C?.dispose(),F?.dispose(),C=null;let D=Math.max(1,Math.round(B*ie)),ee=Math.max(1,Math.round(Q*ie));v=n.target(D,ee,{depth:"texture",samples:4}),F=n.target(Math.ceil(D/2),Math.ceil(ee/2));for(let ae of[T,b])ae.uniforms.tColor.value=v.texture,ae.uniforms.tDepth.value=v.depthTexture;T.uniforms.uTexel.value=[1/D,1/ee],b.uniforms.tDof.value=F.texture,h.uMaxR.value=(o?24:16)*Math.max(.6,ee/900),o&&(C=n.target(Math.ceil(D/2),Math.ceil(ee/2),{format:"rgba8"}),k.uniforms.tDepth.value=v.depthTexture,T.uniforms.tAO.value=C.texture,b.uniforms.tAO.value=C.texture)}return{uniforms:h,render(D){v||oe(),b.uniforms.uTime.value+=D||.016,h.uNear.value=r.near,h.uFar.value=r.far,n.setTarget(f),n.clear(0,0,0,0),n.render(t.shadows,l.shadowCamera),n.setTarget(v),n.clear(c[0],c[1],c[2],1),n.render(s,r),C&&(k.uniforms.uProjY.value=r.projection[5],k.render(n,C)),T.render(n,F),b.render(n,null)},setPixelRatio(D){ie=D,v&&oe()},setSize(D,ee){B=D,Q=ee,oe()},dispose(){v?.dispose(),C?.dispose(),F?.dispose(),f.dispose(),d.dispose()}}}}var Ie=class{constructor(t=0,o=0,i=0){this.x=t,this.y=o,this.z=i}set(t,o,i){return this.x=t,this.y=o,this.z=i,this}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}times(t){return this.x*=t,this.y*=t,this.z*=t,this}lerp(t,o){return this.x+=(t.x-this.x)*o,this.y+=(t.y-this.y)*o,this.z+=(t.z-this.z)*o,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(t){return Math.hypot(this.x-t.x,this.y-t.y,this.z-t.z)}},Qt=(e,t,o)=>e<t?t:e>o?o:e;function uo({nest:e,camera:t,canvas:o,fog:i,lens:n,onHero:s,onGrab:r,onFirstTouch:l}){let{sim:c,bodies:f}=e,h=new Ie(t.position[0],t.position[1],t.position[2]),d=()=>new Ie(-t.world[8],-t.world[9],-t.world[10]),k=new Ie(0,.25,0),T=new Ie,b=new Ie(0,.25,0),v={r:2.2,theta:.6,phi:.95},C={r:1.5,theta:.6,phi:.95},F="cinematic",B=0,Q=0,ie=0,oe=!1,D=!0,ee=0,ae={x:0,y:.3,z:0,r:1.4,set:!1};function he(A){let E=0,z=0,y=0,x=c.pos,S=c.total;for(let P=0;P<S;P++)E+=x[P*3],z+=x[P*3+1],y+=x[P*3+2];E/=S,z/=S,y/=S;let R=0;for(let P=0;P<S;P++){let V=x[P*3]-E,te=x[P*3+1]-z,H=x[P*3+2]-y,w=V*V+te*te+H*H;w>R&&(R=w)}let N=Math.sqrt(R)+.16,U=ae.set?1-Math.exp(-A*1.5):1;ae.x+=(E-ae.x)*U,ae.y+=(z-ae.y)*U,ae.z+=(y-ae.z)*U,ae.r+=(N-ae.r)*U,ae.set=!0}function pe(){let A=t.fov*Math.PI/360,E=Math.atan(Math.tan(A)*(o.clientWidth/Math.max(1,o.clientHeight)));return ae.r/Math.sin(Math.min(A,E))*.88}function ke(A="user"){D=!0,Q=0,oe=!1,$="knot",F==="free"&&(C.r=pe(),C.phi=.84),s?.(-1,A)}let X=2,$="knot",M=!0,ne=!1,K=new Map,le=null,ge=0,me=0,re={n:new Ie(0,0,1),p:new Ie},xe=new Ie,Ce={origin:new Ie,direction:new Ie};function De(A){let E=o.getBoundingClientRect(),z=t.ray((A.clientX-E.left)/E.width*2-1,-((A.clientY-E.top)/E.height)*2+1);return Ce.origin.set(z.origin[0],z.origin[1],z.origin[2]),Ce.direction.set(z.direction[0],z.direction[1],z.direction[2]),Ce}function Se(A,E){let z=A.direction.dot(re.n);if(Math.abs(z)<1e-9)return null;let y=((re.p.x-A.origin.x)*re.n.x+(re.p.y-A.origin.y)*re.n.y+(re.p.z-A.origin.z)*re.n.z)/z;return y<0?null:E.set(A.origin.x+A.direction.x*y,A.origin.y+A.direction.y*y,A.origin.z+A.direction.z*y)}function p(A){let E=De(A);return c.pick(E.origin.x,E.origin.y,E.origin.z,E.direction.x,E.direction.y,E.direction.z)}function j(A){let E=De(A);for(let z=.05;z<30;z+=.02){let y=E.origin.x+E.direction.x*z,x=E.origin.y+E.direction.y*z,S=E.origin.z+E.direction.z*z;if(x<=Ye(y,S)+.02)return new Ie(y,x,S)}return null}function ce(){ie=0,ne||(ne=!0,l?.())}function J(A,E="user"){let z=D;B=(A+f.length)%f.length,D=!1,Q=0,oe=!0,$="hero",z&&F==="free"&&(C.r=Math.min(C.r,1.5)),s?.(B,E)}function se(){let A=f[B],E=A.sp,z=A.frameAt(E.headLen*E.radius*.45/E.length),y=c.headOf(B),x=Math.hypot(y.x,y.z)||1,S=(z.sd[0]*y.x+z.sd[2]*y.z)/x>=0?1:-1,R=z.sd[0]*S*.8+z.dr[0]*.75-z.t[0]*.2,N=z.sd[1]*S*.8+z.dr[1]*.75-z.t[1]*.2,U=z.sd[2]*S*.8+z.dr[2]*.75-z.t[2]*.2;N=Math.max(N,.4);let P=Math.hypot(R,N,U)||1;return{theta:Math.atan2(U/P,R/P),phi:Math.acos(N/P)}}function ue(){let A=(B+1)%f.length,E=-1e9;for(let z=0;z<f.length;z++){if(z===B)continue;let y=c.headOf(z),x=0;for(let R=0;R<c.total;R++){if(c.owner[R]===z)continue;let N=c.pos[R*3]-y.x,U=c.pos[R*3+2]-y.z;N*N+U*U<.03&&c.pos[R*3+1]>y.y+.02&&x++}let S=y.y*2+Math.hypot(y.x,y.z)*.4-x*.6+Math.random()*.3+(z===(B+1)%f.length?.15:0);S>E&&(E=S,A=z)}return A}function ve(A){if(o.setPointerCapture?.(A.pointerId),K.set(A.pointerId,{x:A.clientX,y:A.clientY}),ce(),K.size===2){le?.kind==="grab"&&(c.endGrab(),r?.(-1));let[z,y]=[...K.values()];ge=Math.hypot(z.x-y.x,z.y-y.y),me=C.r,le={kind:"pinch"};return}let E=p(A);E?(F="free",re.n.copy(d()).times(-1),re.p.set(E.x,E.y,E.z),c.startGrab(E.snake,E.node,E.x,E.y,E.z),le={kind:"grab",x:A.clientX,y:A.clientY,t:performance.now(),moved:0,snake:E.snake,point:E},r?.(E.snake)):le={kind:"orbit",x:A.clientX,y:A.clientY,t:performance.now(),moved:0}}function _(A){let E=K.get(A.pointerId);if(A.pointerType==="mouse"&&!le){let x=j(A);x&&c.setPointer(!0,x.x,x.y,x.z)}if(!E)return;let z=A.clientX-E.x,y=A.clientY-E.y;if(E.x=A.clientX,E.y=A.clientY,!!le){if(ce(),le.kind==="pinch"&&K.size>=2){let[x,S]=[...K.values()],R=Math.hypot(x.x-S.x,x.y-S.y);C.r=Qt(me*(ge/Math.max(R,1)),.75,8),F="free";return}if(le.moved+=Math.abs(z)+Math.abs(y),le.kind==="grab"){let x=De(A);if(Se(x,xe)){let S=Ye(xe.x,xe.z)+.05;c.moveGrab(xe.x,Math.max(xe.y,S),xe.z),c.setPointer(!0,xe.x,xe.y,xe.z)}}else if(le.kind==="orbit"&&le.moved>4){F="free",D||(oe=!1),C.theta-=z*.0062,C.phi=Qt(C.phi-y*.0048,.28,1.38);let x=j(A);x&&c.setPointer(!0,x.x,x.y,x.z)}}}function be(A){if(K.delete(A.pointerId),!le)return;let E=performance.now()-(le.t??0)<320&&(le.moved??0)<8;if(le.kind==="grab")c.endGrab(),r?.(-1),E&&(F="free",J(le.snake,"tap"));else if(le.kind==="orbit"&&E){let z=j(A);z&&!D&&(b.copy(z),$="point",oe=!1,F="free")}K.size===0&&(le=null,A.pointerType!=="mouse"&&c.setPointer(!1))}function ye(A){A.preventDefault(),ce(),F="free",C.r=Qt(C.r*Math.exp(A.deltaY*.0012),.75,8)}function Te(){le||c.setPointer(!1)}o.style.touchAction="none",o.addEventListener("pointerdown",ve),o.addEventListener("pointermove",_),o.addEventListener("pointerup",be),o.addEventListener("pointercancel",be),o.addEventListener("pointerleave",Te),o.addEventListener("wheel",ye,{passive:!1});let Ae=new Ie,a=new Ie,m=()=>o.clientHeight>o.clientWidth*1.15,u=0,g=!0,L=!1;function O(A){let E=h.x,z=h.y,y=h.z,x=A.x-E,S=A.y-z,R=A.z-y,N=x*x+S*S+R*R;if(N<1e-6)return!1;for(let U=0;U<c.total;U++){if(c.owner[U]===B&&c.index[U]<14)continue;let P=c.pos[U*3]-E,V=c.pos[U*3+1]-z,te=c.pos[U*3+2]-y,H=(P*x+V*S+te*R)/N;if(H<=.04||H>=.9)continue;let w=P-x*H,q=V-S*H,G=te-R*H,I=c.rad[U]*.9;if(w*w+q*q+G*G<I*I)return!0}return!1}function fe(A,E){ie+=A,F==="free"&&M&&ie>16&&!le&&(F="cinematic",D||(oe=!0,$="hero"));let z=o.clientWidth/Math.max(1,o.clientHeight),y=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(z,.2))*180/Math.PI);if(Math.abs(t.fov-y)>.05&&t.perspective(y),he(A),F==="cinematic"&&D)Q+=A,Q>(ee===0?10:7)&&(ee=1,J(ue(),"auto")),C.theta+=A*.09,C.r=pe(),C.phi=.84+.05*Math.sin(E*.11);else if(F==="cinematic"){Q+=A,Q>11&&(++ee%4===0?ke("auto"):J(ue(),"auto"));let H=se(),w=.3*Math.sin(E*.05+B),q=H.theta+w-C.theta;q=Math.atan2(Math.sin(q),Math.cos(q)),C.theta+=q*Math.min(1,A*.5),C.r=1.05+.25*Math.sin(E*.13),C.phi=Math.min(1.2,Math.max(.55,H.phi))+.08*Math.sin(E*.09)}let x=f[B].headPoint();if(g&&D)k.set(ae.x,ae.y,ae.z),T.copy(k),v.r=C.r=pe(),v.phi=C.phi=.84,v.theta=C.theta=.9;else if(g){k.copy(x),T.copy(x);let H=se();C.theta=v.theta=H.theta,v.r=C.r=1.15,v.phi=C.phi=Math.min(1.2,Math.max(.55,H.phi))}D?T.set(ae.x,ae.y,ae.z):oe&&F==="free"&&v.r>2.2?T.set(0,.3,0).lerp(x,Qt((3.2-v.r)/1,0,1)):oe?T.copy(x):F==="free"&&$==="point"?T.lerp(b,Math.min(1,A*.8)):T.copy(k);let S=L?1:1-Math.exp(-A*(F==="cinematic"?1.4:2.6)),R=L?1:1-Math.exp(-A*2.2);if(L&&!D&&F==="cinematic"){let H=se();C.theta=H.theta,C.phi=Math.min(1.2,Math.max(.55,H.phi)),C.r=1.15}if(k.lerp(T,S),v.r+=(C.r-v.r)*R,v.phi+=(C.phi-v.phi)*R,v.theta+=(C.theta-v.theta)*R,g&&D&&(X=v.r,g=!1),g){for(let H=0;H<14;H++){let w=Math.max(.22,v.phi+u);if(h.set(k.x+v.r*Math.sin(w)*Math.cos(v.theta),k.y+v.r*Math.cos(w),k.z+v.r*Math.sin(w)*Math.sin(v.theta)),!O(x))break;u=Math.max(-.62,u-.05)}X=h.distanceTo(x),g=!1}if(D)u+=(0-u)*Math.min(1,A*2);else if(F==="cinematic"||oe&&!le){let H=O(x);u+=H?-A*(F==="cinematic"?.55:.3):A*.12,u=Math.max(-.62,Math.min(0,u))}else u+=(0-u)*Math.min(1,A);let N=Math.max(.22,v.phi+u);h.set(k.x+v.r*Math.sin(N)*Math.cos(v.theta),k.y+v.r*Math.cos(N),k.z+v.r*Math.sin(N)*Math.sin(v.theta));let U=Ye(h.x,h.z)+(F==="cinematic"?.32:.12);h.y<U&&(h.y=U);for(let H=0;H<2;H++)for(let w=0;w<c.total;w++){let q=h.x-c.pos[w*3],G=h.y-c.pos[w*3+1],I=h.z-c.pos[w*3+2],Z=c.rad[w]+t.near*2+.05,de=q*q+G*G+I*I;if(de>=Z*Z||de<1e-10)continue;let we=Math.sqrt(de),Me=(Z-we)/we;h.x+=q*Me,h.y+=G*Me,h.z+=I*Me}let P=D?v.r*(m()?.075:0):v.r*(m()?.1:.08);t.place([h.x,h.y,h.z],[k.x,k.y-P,k.z]),i&&(i.density=.23/Math.max(1,h.distanceTo(k)));let V=b;if($==="knot")V=a.set(ae.x,ae.y,ae.z);else if($==="hero"){V=a.copy(h).sub(x);let H=V.length()||1;V.times(Math.min(H*.5,f[B].sp.radius*.45)/H).add(x)}let te=Ae.copy(V).sub(h).dot(d());X+=(Math.max(.15,te)-X)*(1-Math.exp(-A*3.2)),L&&(X=Math.max(.15,te)),n&&(n.uniforms.uFocus.value=X),L=!1}function Y(){o.removeEventListener("pointerdown",ve),o.removeEventListener("pointermove",_),o.removeEventListener("pointerup",be),o.removeEventListener("pointercancel",be),o.removeEventListener("pointerleave",Te),o.removeEventListener("wheel",ye)}return{update:fe,dispose:Y,setHero:J,setOverview:ke,pickVisible:()=>ue(),cut(){L=!0},get hero(){return D?-1:B},get overview(){return D},get mode(){return F},get focus(){return X},setCinematic(A){M=A,F=A?"cinematic":"free",A&&!D&&(oe=!0,$="hero")},nudge(A){let E=f.length,z=D?-1:B,y=((z+1+A)%(E+1)+(E+1))%(E+1)-1;y<0?ke("user"):(J(y,"user"),F==="free"&&(oe=!0))},get lens(){return n},set lens(A){n=A}}}function fo(){let e=null,t=null,o=null,i=null,n=!1,s=null;function r(){let h=e.sampleRate*2,d=e.createBuffer(1,h,e.sampleRate),k=d.getChannelData(0),T=0;for(let b=0;b<h;b++){let v=Math.random()*2-1;T=.97*T+.03*v,k[b]=T*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return d}function l(){if(e)return;let h=globalThis.AudioContext||globalThis.webkitAudioContext;if(!h)return;e=new h,t=e.createGain(),t.gain.value=n?0:.8,t.connect(e.destination),s=r();let d=e.createBufferSource();d.buffer=s,d.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,o=e.createGain(),o.gain.value=0,d.connect(i).connect(o).connect(t),d.start();let k=e.createBufferSource();k.buffer=s,k.loop=!0,k.playbackRate.value=.5;let T=e.createBiquadFilter();T.type="lowpass",T.frequency.value=160;let b=e.createGain();b.gain.value=.05,k.connect(T).connect(b).connect(t),k.start()}function c(h){if(!e||!o)return;let d=e.currentTime;o.gain.setTargetAtTime(.015+h*.16,d,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,d,.3)}function f(){if(!e||n)return;let h=e.currentTime,d=e.createBufferSource();d.buffer=s,d.playbackRate.value=1.6;let k=e.createBiquadFilter();k.type="highpass",k.frequency.value=3500;let T=e.createBiquadFilter();T.type="peaking",T.frequency.value=6e3,T.gain.value=8;let b=e.createGain();b.gain.setValueAtTime(0,h),b.gain.linearRampToValueAtTime(.35,h+.06),b.gain.exponentialRampToValueAtTime(.001,h+.9),d.connect(k).connect(T).connect(b).connect(t),d.start(h,Math.random()),d.stop(h+1)}return{start:l,update:c,hiss:f,resume(){e?.resume?.()},setMuted(h){n=h,t&&t.gain.setTargetAtTime(h?0:.8,e.currentTime,.05)},get started(){return!!e}}}var rt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],ho={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function po(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function mo(e,t={}){globalThis.clarity={aiDiscover:Zt,getAIAuditLog:Rn,clock:ot,game:()=>Zt().find(o=>o.component===e)??null,...t}}function go(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let t=new URLSearchParams(location.search).get("q");if(t==="high"||t==="low")return t}catch{}return"high"}function vo(e){let t=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?t?1.5:1.75:t?1.25:1.5}function Ao(){try{return window.top===window.self}catch{return!1}}function yo({children:e}={}){return xt(()=>{let t=Fe(go()),o=Fe(Ao()),i=Fe(-1),n=Fe(!0),s=Fe(!1),r=Fe(0),l=Fe(!0),c=Fe(-1),f=Fe(!0),h=Fe(!1),d=Fe([]),k=Fe(0),T=Fe(po()),b=Fe(!0),v=$e(()=>ho.en),C=$e(()=>i.get()<0?v.get().knot:rt[i.get()].en.name),F=$e(()=>i.get()<0?v.get().knotSub:rt[i.get()].latin),B=$e(()=>i.get()<0?v.get().knotFact:rt[i.get()].en.fact),Q=$e(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),ie=$e(()=>c.get()>=0?rt[c.get()].en.name:""),oe=$e(()=>[{k:-1,id:"knot",name:v.get().knot,on:i.get()<0}].concat(rt.map((W,_e)=>({k:_e,id:W.id,name:W.en.name,on:_e===i.get()})))),D=co({species:rt,quality:t.get(),warmSeconds:t.get()==="high"?9:7}),ee=lo({quality:t.get(),nest:D}),ae=fo(),he=null,pe=null,ke=0,X=0,$=0;function M(W){pe&&(W<0?pe.setOverview("user"):pe.setHero(W,"user"))}function ne(W){pe&&pe.nudge(W)}function K(){b.set(!b.get()),X=0}function le(){n.set(!n.get()),pe&&pe.setCinematic(n.get())}function ge(){l.set(!l.get()),ae.setMuted(!l.get()),l.get()&&(ae.start(),ae.resume())}function me(W){if(W!==t.get()){try{let _e=new URL(location.href);_e.searchParams.delete("q"),_e.hash=W,history.replaceState(null,"",_e.toString())}catch{}location.reload()}}function re(){if(!he)return;let W=document.createElement("a");W.href=he.screenshot("image/png"),W.download="serpentine-"+(i.get()<0?"knot":rt[i.get()].id)+".png",W.click()}function xe(W){he=W,pe=uo({nest:D,camera:W.camera,canvas:W.canvas,fog:D.world.fog,lens:W.effects,onHero:_e=>{i.set(_e),b.set(!0),X=0},onGrab:_e=>{c.set(_e),_e>=0&&ae.hiss()},onFirstTouch:()=>{f.set(!1),l.get()&&(ae.start(),ae.resume())}})}function Ce(W){if(!D.warm){r.set(Math.round(D.warmSlice(14)*100));return}!s.get()&&pe&&(d.set(D.snapshot()),s.set(!0)),D.update(W,ot.elapsed),pe&&pe.update(W,ot.elapsed),ae.update(D.activity),X=X+W,b.get()&&X>7&&b.set(!1),ke=ke+W,ke>.5&&(ke=0,d.set(D.snapshot()),k.set(pe?Math.round(pe.focus*100)/100:0))}function De(W){if(!pe)return;if(W==="knot"||W==="all"||W===-1){pe.setOverview("agent");return}let _e=rt.findIndex(Ne=>Ne.id===W||Ne.en.name===W);_e>=0&&pe.setHero(_e,"agent")}let Se=mn({object:D.root}),p=gn({class:"serp-scene",dpr:$e(()=>vo(t.get())),camera:{fov:30,near:.05,far:40},effects:ee,onCreated:W=>xe(W),children:{default:[Se]}}),j=ze(()=>v.get().title),ce=document.createElement("b");ce.appendChild(j);let J=ze(()=>v.get().tagline),se=document.createElement("i");se.appendChild(J);let ue=document.createTextNode("Clarity.js · its own renderer"),ve=document.createElement("span");ve.appendChild(ue);let _=document.createElement("div");_.className="serp-plate",_.appendChild(ce),_.appendChild(se),_.appendChild(ve);let be=ze(()=>l.get()?"🔊":"🔇"),ye=document.createElement("button");ye.className="serp-chip",ye.addEventListener("click",W=>{ge()}),Le(()=>{kt(ye,"aria-label",v.get().sound)}),ye.appendChild(be);let Te=Tt(()=>o.get(),()=>{let W=document.createTextNode("📷"),_e=document.createElement("button");return _e.className="serp-chip",_e.setAttribute("data-testid","photo"),_e.addEventListener("click",Ne=>{re()}),Le(()=>{kt(_e,"aria-label",v.get().photo)}),_e.appendChild(W),yt(_e)}),Ae=document.createTextNode("?"),a=document.createElement("button");a.className="serp-chip",a.addEventListener("click",W=>{h.set(!h.get())}),a.appendChild(Ae);let m=document.createElement("div");m.className="serp-top",m.appendChild(ye),m.appendChild(Te),m.appendChild(a);let u=Tt(()=>h.get(),()=>{let W=ze(()=>v.get().about),_e=document.createElement("p");_e.appendChild(W);let Ne=ze(()=>v.get().quality),it=document.createElement("span");it.appendChild(Ne);let Wt=ze(()=>v.get().high),vt=document.createElement("button");Le(()=>lt(vt,t.get()==="high"?"on":"")),vt.addEventListener("click",_t=>{me("high")}),vt.appendChild(Wt);let qt=ze(()=>v.get().low),ft=document.createElement("button");Le(()=>lt(ft,t.get()==="low"?"on":"")),ft.addEventListener("click",_t=>{me("low")}),ft.appendChild(qt);let at=document.createElement("div");at.className="serp-seg",at.appendChild(it),at.appendChild(vt),at.appendChild(ft);let dt=document.createElement("div");return dt.className="serp-about",dt.appendChild(_e),dt.appendChild(at),yt(dt)}),g=ze(()=>Q.get()),L=document.createElement("div");L.className="serp-card-k",L.appendChild(g);let O=ze(()=>C.get()),fe=document.createElement("h2");fe.appendChild(O);let Y=ze(()=>F.get()),A=document.createElement("em");A.appendChild(Y);let E=ze(()=>B.get()),z=document.createElement("p");z.appendChild(E);let y=Bn(()=>oe.get(),W=>W?.id,(W,_e)=>{let Ne=document.createElement("button");return Le(()=>lt(Ne,"serp-dot d-"+W.get().id+(W.get().on?" on":""))),Le(()=>{kt(Ne,"title",W.get().name)}),Le(()=>{kt(Ne,"aria-label",W.get().name)}),Ne.addEventListener("click",it=>{it.stopPropagation(),M(W.get().k)}),yt(Ne)},oe),x=document.createElement("div");x.className="serp-dots",x.appendChild(y);let S=document.createElement("div");Le(()=>lt(S,"serp-card"+(b.get()?"":" collapsed"))),S.setAttribute("data-testid","species-card"),S.addEventListener("click",W=>{K()}),S.appendChild(L),S.appendChild(fe),S.appendChild(A),S.appendChild(z),S.appendChild(x);let R=document.createTextNode("‹"),N=document.createElement("button");N.className="serp-chip",N.addEventListener("click",W=>{ne(-1)}),N.setAttribute("aria-label","previous"),N.appendChild(R);let U=ze(()=>n.get()?"● "+v.get().cinematic:"○ "+v.get().free),P=document.createElement("button");Le(()=>lt(P,"serp-chip wide"+(n.get()?" on":""))),P.setAttribute("data-testid","cinematic"),P.addEventListener("click",W=>{le()}),P.appendChild(U);let V=document.createTextNode("›"),te=document.createElement("button");te.className="serp-chip",te.addEventListener("click",W=>{ne(1)}),te.setAttribute("aria-label","next"),te.appendChild(V);let H=document.createElement("div");H.className="serp-nav",H.appendChild(N),H.appendChild(P),H.appendChild(te);let w=Tt(()=>c.get()>=0,()=>{let W=document.createTextNode("✋ "),_e=ze(()=>ie.get()),Ne=document.createElement("div");return Ne.className="serp-held",Ne.appendChild(W),Ne.appendChild(_e),yt(Ne)}),q=Tt(()=>f.get()&&s.get(),()=>{let W=ze(()=>T.get()?v.get().hintTouch:v.get().hint),_e=document.createElement("div");return _e.className="serp-hint",_e.appendChild(W),yt(_e)}),G=ze(()=>v.get().title),I=document.createElement("div");I.className="serp-loading-word",I.appendChild(G);let Z=document.createElement("i");Le(()=>In(Z,`width:${r.get()}%`));let de=document.createElement("div");de.className="serp-bar",de.appendChild(Z);let we=ze(()=>v.get().loading),Me=document.createTextNode(" · "),We=ze(()=>r.get()),Ge=document.createTextNode("%"),Ue=document.createElement("div");Ue.className="serp-loading-label",Ue.appendChild(we),Ue.appendChild(Me),Ue.appendChild(We),Ue.appendChild(Ge);let Xe=document.createElement("div");Le(()=>lt(Xe,"serp-loading"+(s.get()?" gone":""))),Xe.appendChild(I),Xe.appendChild(de),Xe.appendChild(Ue);let He=document.createElement("div");return Le(()=>lt(He,"serp"+(s.get()?" is-ready":"")+(c.get()>=0?" is-holding":""))),He.appendChild(p),He.appendChild(_),He.appendChild(m),He.appendChild(u),He.appendChild(S),He.appendChild(H),He.appendChild(w),He.appendChild(q),He.appendChild(Xe),Jt(()=>{mo("Serpentine",{nest:D,sim:D.sim,rig:()=>pe,scene:()=>he}),fn(W=>Ce(W))}),He.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{let W=et(i.get());return tt({type:"read",component:"Serpentine",field:"hero",value:W}),W},snakes:()=>{let W=et(d.get());return tt({type:"read",component:"Serpentine",field:"snakes",value:W}),W},held:()=>{let W=et(c.get());return tt({type:"read",component:"Serpentine",field:"held",value:W}),W},cinematic:()=>{let W=et(n.get());return tt({type:"read",component:"Serpentine",field:"cinematic",value:W}),W}},snapshot:()=>{let W={hero:et(i.get()),snakes:et(d.get()),held:et(c.get()),cinematic:et(n.get())};return tt({type:"snapshot",component:"Serpentine",value:W}),W},read(W){if(Object.prototype.hasOwnProperty.call(this.readable,W))return this.readable[W]();Fn("Serpentine",W,"read")},actionable:{focus:(...W)=>(tt({type:"act",component:"Serpentine",action:"focus",args:W}),Pn(()=>De(...W)))},act(W,..._e){if(Object.prototype.hasOwnProperty.call(this.actionable,W))return this.actionable[W](..._e);throw tt({type:"unknown_action",component:"Serpentine",action:W}),new Error("[Clarity AI] Unknown action '"+W+"' on Serpentine. Declared: focus")},batch(W){return W(this)},forbidden:[]},He},"Serpentine")}kn(yo,document.getElementById("app"));
