var Ye=null,ke=null,Dt=0,qt=!1,yo=1,vt=new Set,st=class{constructor(t=ke){this.id=yo++,this.parent=t,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=t?t.ctx:null,this.onError=null,t&&(t.children??(t.children=new Set)).add(this)}disposeChildren(){if(this.children){let t=[...this.children];this.children=null;for(let o=t.length-1;o>=0;o--)t[o].dispose()}if(this.disposers){let t=this.disposers;this.disposers=null;for(let o=t.length-1;o>=0;o--)try{t[o]()}catch(i){console.error("[Clarity cleanup]",i)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function ct(e,t,o){let i=ke,n=Ye;ke=e,Ye=t;try{return o()}finally{ke=i,Ye=n}}function xo(e,t){for(let o=t;o;o=o.parent)if(typeof o.onError=="function"){o.onError(e);return}throw e}function _n(e){Ye&&!Ye.disposed&&(e._subscribers.add(Ye),Ye._deps.add(e))}function Mn(e){for(let t of[...e._subscribers])t._mark()}function En(){if(Dt>0||qt)return;qt=!0;let e=null,t=0;try{for(;vt.size>0;){if(++t>1e5)throw vt.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let o=[...vt].sort((i,n)=>i.id-n.id);vt.clear();for(let i of o)if(!i.disposed)try{i._run()}catch(n){e??(e=n)}}}finally{qt=!1}if(e)throw e}function Ot(e){for(let t of e._deps)t._subscribers.delete(e);e._deps.clear()}function Ne(e){let t=e,o=new Set,i=()=>{o.size&&(Mn(n),En())},n={get(){return _n(n),t},set(s){return Object.is(t,s)||(t=s,i()),s},notify(){Bt++,i()},_notifyQuiet:i,update(s){return n.set(s(t))},peek(){return t},subscribe(s){let r=!0;return Re(()=>{let c=n.get();if(r){r=!1;return}_t(()=>s(c))})},_type:"signal",_subscribers:o};return n}function Re(e){let t=new st(ke);t._type="effect",t._fn=e,t._deps=new Set,t._cleanup=null,t._mark=()=>{t.disposed||vt.add(t)},t._run=()=>{if(!t.disposed){if(t.disposeChildren(),t._cleanup){let n=t._cleanup;t._cleanup=null;try{n()}catch(s){console.error("[Clarity effect cleanup]",s)}}Ot(t);try{let n=ct(t,t,e);typeof n=="function"&&(t._cleanup=n)}catch(n){xo(n,t.parent)}}};let o=t.dispose.bind(t);t.dispose=()=>{if(!t.disposed&&(o(),vt.delete(t),Ot(t),t._cleanup)){let n=t._cleanup;t._cleanup=null;try{n()}catch(s){console.error("[Clarity effect cleanup]",s)}}},t._run();let i=()=>t.dispose();return i._effect=t,i}function Ze(e){let t,i={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){i._dirty||(i._dirty=!0,Mn(i))},get(){return _n(i),i._dirty&&(Ot(i),t=ct(ke,i,e),i._dirty=!1),t},peek(){return i._dirty&&(Ot(i),t=ct(ke,i,e),i._dirty=!1),t}};return i}function Yt(e){Dt++;try{return e()}finally{Dt--,Dt===0&&En()}}function _t(e){let t=Ye;Ye=null;try{return e()}finally{Ye=t}}function It(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var Bt=0;function Sn(){return ke}function Mt(e){return ke&&(ke.disposers??(ke.disposers=[])).push(e),e}function Xt(e){ke&&(ke.mounts??(ke.mounts=[])).push(e)}function Et(e){if(!e||e.disposed)return;if(e.children)for(let o of[...e.children])Et(o);if(e.mounted)return;e.mounted=!0;let t=e.mounts;if(e.mounts=null,!!t)for(let o of t)try{let i=ct(e,null,o);typeof i=="function"&&(e.disposers??(e.disposers=[])).push(i)}catch(i){console.error("[Clarity onMount]",i)}}var ht=new Set;function Jt(){return[...ht].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function Tn(e,t,o={}){if(!t)throw new Error("[Clarity] mount: container element not found");t.innerHTML="";let i=new st(null),n;try{n=ct(i,null,()=>e(o))}catch(c){throw i.dispose(),c}if(!Ln(n))return i.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let s=n.nodeType===11?[...n.childNodes]:[n];t.appendChild(n);for(let c of s)c.__clarity_ai__&&ht.add(c);Et(i);for(let c of s)bo(c);let r=!1;return function(){if(!r){r=!0,i.dispose();for(let l of s)ht.delete(l),wo(l),l.parentNode&&l.parentNode.removeChild(l)}}}function bo(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(o.__clarity_ai__&&ht.add(o),typeof o.__clarity_mount__=="function"&&!o.__clarity_mounted__){o.__clarity_mounted__=!0;try{o.__clarity_mount__()}catch(i){console.error("[Clarity onMount]",i)}}}function wo(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(typeof o.__clarity_cleanup__=="function"&&!o.__clarity_cleaned__){o.__clarity_cleaned__=!0,ht.delete(o);try{o.__clarity_cleanup__()}catch(i){console.error("[Clarity onCleanup]",i)}}}var _o=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Mo=/^(javascript|vbscript|data):/i,Eo=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function So(e,t){if(t==null||typeof t=="boolean"||!_o.has(String(e).toLowerCase()))return t;let o=String(t).replace(/[\u0000-\u0020]+/g,"");return Mo.test(o)&&!Eo.test(o)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):t}var xn=null;function Cn(e){xn?xn._mounts.push(e):ke?Xt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var kn=[],To=new Set,Kt=!1;function $e(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(bn):Object.fromEntries(Object.entries(e).map(([t,o])=>[t,bn(o)])))}catch{return Object.freeze(e)}}function bn(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function et(e){let t=Object.freeze({...e,timestamp:Date.now()});return kn.push(t),To.forEach(o=>{try{o(t)}catch{}}),t}function Pn(e){return Yt(()=>{let t=Kt;Kt=!0;try{return e()}finally{Kt=t}})}function Nn(){return[...kn]}var Vt=class extends Error{constructor(t,o={}){super(t),this.name="ClarityAIForbiddenError",this.component=o.component,this.field=o.field,this.kind=o.kind}};function Rn(e,t,o="access"){throw et({type:"forbidden_"+o,component:e,field:t}),new Vt(`[Clarity AI] Forbidden: an agent attempted to ${o} '${t}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:t,kind:o})}var Co="http://www.w3.org/2000/svg",wn="http://www.w3.org/1999/xlink";function Ln(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function pt(e){if(e==null||e===!1||e===!0)return null;if(Ln(e))return e;if(Array.isArray(e)){let t=document.createDocumentFragment();for(let o of e.flat(1/0)){let i=pt(o);i&&t.appendChild(i)}return t}return document.createTextNode(String(e))}function yt(...e){if(e.length===1)return e[0]??null;let t=document.createDocumentFragment();for(let o of e)o&&t.appendChild(o);return t}function Fn(e){let t=document.createComment(e),o=document.createComment("/"+e),i=document.createDocumentFragment();return i.appendChild(t),i.appendChild(o),{start:t,end:o,frag:i}}function ko(e,t){let o=t.parentNode;if(!o)return;let i=e.nextSibling;for(;i&&i!==t;){let n=i.nextSibling;o.removeChild(i),i=n}}function Po(e,t){e&&t.parentNode&&t.parentNode.insertBefore(e,t)}function zn(e){return!!(e&&e.isConnected)}function xt(e,t){let o=new st(ke);o.name=t;let i=ct(o,null,e);return i&&typeof i=="object"&&i.nodeType===1&&(i.__clarity_owner__=o,i.__clarity_cleanup__=()=>o.dispose(),i.__clarity_mount__=()=>Et(o),i.__clarity_ai__&&((o.mounts??(o.mounts=[])).unshift(()=>{ht.add(i)}),(o.disposers??(o.disposers=[])).push(()=>{ht.delete(i)}))),i}function No(e,t,o="clarity:block"){let{start:i,end:n,frag:s}=Fn(o),r=ke,c=null,l,f=!0;return Re(()=>{let h=e();!f&&Object.is(h,l)||(f=!1,l=h,_t(()=>{c&&(c.dispose(),c=null),ko(i,n),c=new st(r);let d=pt(ct(c,null,()=>t(h)));Po(d,n),zn(n)&&Et(c)}))}),s}function St(e,t,o){return No(()=>!!e(),i=>i?t():o?o():null,"clarity:when")}function Dn(e,t,o,i){let{start:n,end:s,frag:r}=Fn("clarity:list"),c=new st(ke),l=[],f=new Map,h=Bt,d=g=>g.start??g.node,S=(g,C)=>{let N=s.parentNode;if(!N)return;if(!g.start){N.insertBefore(g.node,C);return}let D=g.start;for(;D;){let X=D.nextSibling;if(N.insertBefore(D,C),D===g.end)break;D=X}},M=g=>{g.owner.dispose();let C=s.parentNode;if(!g.start){g.node?.parentNode?.removeChild(g.node);return}let N=g.start;for(;N;){let D=N.nextSibling;if(N.parentNode?.removeChild(N),N===g.end)break;N=D}},b=(g,C,N)=>{let D={key:N,item:Ne(g),index:Ne(C),owner:new st(c),pos:-1};i&&i._type==="signal"&&(D.item._source=i);let X=pt(ct(D.owner,null,()=>o(D.item,D.index)));if(X||(X=document.createTextNode("")),X.nodeType===11){D.start=document.createComment("row"),D.end=document.createComment("/row");let oe=document.createDocumentFragment();oe.appendChild(D.start),oe.appendChild(X),oe.appendChild(D.end),D.frag=oe}else D.node=X;return D};return Re(()=>{let g=e();g==null?g=[]:Array.isArray(g)||(g=typeof g[Symbol.iterator]=="function"?Array.from(g):[]),_t(()=>{l.forEach((F,ie)=>{F.pos=ie});let C=h!==Bt,N=new Array(g.length),D=[];for(let F=0;F<g.length;F++){let ie=g[F],fe=t?t(ie,F):ie,ge=f.get(fe),te=ge&&ge.length?ge.shift():null;te?(C&&Object.is(te.item.peek(),ie)?te.item._notifyQuiet():te.item.set(ie),te.index.set(F)):(te=b(ie,F,fe),D.push(te)),N[F]=te}for(let F of f.values())for(let ie of F)M(ie);let X=N.map(F=>F.pos>=0&&!D.includes(F)?F.pos:-1),oe=Ro(X),ae=s;for(let F=N.length-1;F>=0;F--){let ie=N[F];ie.frag?(s.parentNode?.insertBefore(ie.frag,ae),ie.frag=null):oe[F]||S(ie,ae),ae=d(ie)}l=N,h=Bt,f=new Map;for(let F of l){let ie=f.get(F.key);ie?ie.push(F):f.set(F.key,[F])}if(D.length&&zn(s))for(let F of D)Et(F.owner)})}),r}function Ro(e){let t=e.length,o=new Array(t).fill(!1),i=[],n=new Array(t).fill(-1);for(let r=0;r<t;r++){let c=e[r];if(c<0)continue;let l=0,f=i.length;for(;l<f;){let h=l+f>>1;e[i[h]]<c?l=h+1:f=h}l>0&&(n[r]=i[l-1]),i[l]=r}let s=i.length?i[i.length-1]:-1;for(;s>=0;)o[s]=!0,s=n[s];return o}function Le(e){if(typeof e!="function")return pt(e)??document.createTextNode("");let t=null,o=null,i=s=>{if(!o){o=s;return}let r=o[0],c=r.parentNode;if(c){let l=new Set(s);for(let f of s)c.insertBefore(f,r);for(let f of o)!l.has(f)&&f.parentNode===c&&c.removeChild(f)}o=s};if(Re(()=>{let s=e();if(s==null||typeof s!="object"){let l=s==null?"":String(s);if(t&&o&&o.length===1&&o[0]===t){t.data!==l&&(t.data=l);return}t=document.createTextNode(l),i([t]);return}let r=pt(s),c=r?r.nodeType===11?[...r.childNodes]:[r]:[];c.length===0&&(c=[document.createTextNode("")]),t=null,i(c)}),o.length===1)return o[0];let n=document.createDocumentFragment();for(let s of o)n.appendChild(s);return n}function Tt(e,t,o){if(o==null||o===!1){t.startsWith("xlink:")?e.removeAttributeNS?.(wn,t.slice(6)):e.removeAttribute(t);return}let i=o===!0?"":So(t,String(o));t.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(wn,t,i):e.setAttribute(t,i)}function Bn(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(Bn).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(t=>e[t]).join(" "):String(e)}function lt(e,t,o){let i=[Bn(t),o].filter(Boolean).join(" ");e.namespaceURI===Co||typeof e.className!="string"?e.setAttribute("class",i):e.className!==i&&(e.className=i)}function On(e,t){if(t==null||t===!1){e.removeAttribute("style");return}if(typeof t=="string"){e.setAttribute("style",t);return}if(typeof t=="object"){e.style.cssText="";for(let[o,i]of Object.entries(t)){if(i==null||i===!1)continue;let n=o.startsWith("--")?o:o.replace(/[A-Z]/g,s=>"-"+s.toLowerCase());typeof e.style.setProperty=="function"?e.style.setProperty(n,String(i)):e.style[o]=i}}}var De={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,t,o){let i=Math.sin(o/2);return e[0]=t[0]*i,e[1]=t[1]*i,e[2]=t[2]*i,e[3]=Math.cos(o/2),e},copy(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e},multiply(e,t,o){let i=t[0],n=t[1],s=t[2],r=t[3],c=o[0],l=o[1],f=o[2],h=o[3];return e[0]=i*h+r*c+n*f-s*l,e[1]=n*h+r*l+s*c-i*f,e[2]=s*h+r*f+i*l-n*c,e[3]=r*h-i*c-n*l-s*f,e},slerp(e,t,o,i){let n=o[0],s=o[1],r=o[2],c=o[3],l=t[0]*n+t[1]*s+t[2]*r+t[3]*c;l<0&&(l=-l,n=-n,s=-s,r=-r,c=-c);let f=1-i,h=i;if(l<.9995){let C=Math.acos(l),N=Math.sin(C);f=Math.sin((1-i)*C)/N,h=Math.sin(i*C)/N}let d=t[0]*f+n*h,S=t[1]*f+s*h,M=t[2]*f+r*h,b=t[3]*f+c*h,g=Math.hypot(d,S,M,b)||1;return e[0]=d/g,e[1]=S/g,e[2]=M/g,e[3]=b/g,e},look(e,t,o=[0,1,0]){let i=t[0],n=t[1],s=t[2],r=Math.hypot(i,n,s);if(r<1e-9)return e;i/=r,n/=r,s/=r;let c=o[1]*s-o[2]*n,l=o[2]*i-o[0]*s,f=o[0]*n-o[1]*i;r=Math.hypot(c,l,f),r<1e-6&&(c=1,l=0,f=0,r=1),c/=r,l/=r,f/=r;let h=n*f-s*l,d=s*c-i*f,S=i*l-n*c,M=c+d+s;if(M>0){let b=Math.sqrt(M+1)*2;e[3]=b/4,e[0]=(S-n)/b,e[1]=(i-f)/b,e[2]=(l-h)/b}else if(c>d&&c>s){let b=Math.sqrt(1+c-d-s)*2;e[3]=(S-n)/b,e[0]=b/4,e[1]=(h+l)/b,e[2]=(i+f)/b}else if(d>s){let b=Math.sqrt(1+d-c-s)*2;e[3]=(i-f)/b,e[0]=(h+l)/b,e[1]=b/4,e[2]=(n+S)/b}else{let b=Math.sqrt(1+s-c-d)*2;e[3]=(l-h)/b,e[0]=(i+f)/b,e[1]=(n+S)/b,e[2]=b/4}return e},fromEulerYXZ(e,t,o,i){let n=Math.cos(t/2),s=Math.cos(o/2),r=Math.cos(i/2),c=Math.sin(t/2),l=Math.sin(o/2),f=Math.sin(i/2);return e[0]=c*s*r+n*l*f,e[1]=n*l*r-c*s*f,e[2]=n*s*f-c*l*r,e[3]=n*s*r+c*l*f,e}},Me={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,t){return e.set(t),e},multiply(e,t,o){let i=t[0],n=t[1],s=t[2],r=t[3],c=t[4],l=t[5],f=t[6],h=t[7],d=t[8],S=t[9],M=t[10],b=t[11],g=t[12],C=t[13],N=t[14],D=t[15];for(let X=0;X<4;X++){let oe=o[X*4],ae=o[X*4+1],F=o[X*4+2],ie=o[X*4+3];e[X*4]=i*oe+c*ae+d*F+g*ie,e[X*4+1]=n*oe+l*ae+S*F+C*ie,e[X*4+2]=s*oe+f*ae+M*F+N*ie,e[X*4+3]=r*oe+h*ae+b*F+D*ie}return e},invert(e,t){let o=t[0],i=t[1],n=t[2],s=t[3],r=t[4],c=t[5],l=t[6],f=t[7],h=t[8],d=t[9],S=t[10],M=t[11],b=t[12],g=t[13],C=t[14],N=t[15],D=o*c-i*r,X=o*l-n*r,oe=o*f-s*r,ae=i*l-n*c,F=i*f-s*c,ie=n*f-s*l,fe=h*g-d*b,ge=h*C-S*b,te=h*N-M*b,J=d*C-S*g,B=d*N-M*g,K=S*N-M*C,$=D*K-X*B+oe*J+ae*te-F*ge+ie*fe;return $?($=1/$,e[0]=(c*K-l*B+f*J)*$,e[1]=(n*B-i*K-s*J)*$,e[2]=(g*ie-C*F+N*ae)*$,e[3]=(S*F-d*ie-M*ae)*$,e[4]=(l*te-r*K-f*ge)*$,e[5]=(o*K-n*te+s*ge)*$,e[6]=(C*oe-b*ie-N*X)*$,e[7]=(h*ie-S*oe+M*X)*$,e[8]=(r*B-c*te+f*fe)*$,e[9]=(i*te-o*B-s*fe)*$,e[10]=(b*F-g*oe+N*D)*$,e[11]=(d*oe-h*F-M*D)*$,e[12]=(c*ge-r*J-l*fe)*$,e[13]=(o*J-i*ge+n*fe)*$,e[14]=(g*X-b*ae-C*D)*$,e[15]=(h*ae-d*X+S*D)*$,e):Me.identity(e)},perspective(e,t,o,i,n){let s=1/Math.tan(t/2),r=1/(i-n);return e.fill(0),e[0]=s/o,e[5]=s,e[10]=(n+i)*r,e[11]=-1,e[14]=2*n*i*r,e},ortho(e,t,o,i,n,s,r){let c=1/(t-o),l=1/(i-n),f=1/(s-r);return e.fill(0),e[0]=-2*c,e[5]=-2*l,e[10]=2*f,e[12]=(t+o)*c,e[13]=(n+i)*l,e[14]=(r+s)*f,e[15]=1,e},compose(e,t,o,i){let n=o[0],s=o[1],r=o[2],c=o[3],l=n+n,f=s+s,h=r+r,d=n*l,S=n*f,M=n*h,b=s*f,g=s*h,C=r*h,N=c*l,D=c*f,X=c*h;return e[0]=(1-(b+C))*i[0],e[1]=(S+X)*i[0],e[2]=(M-D)*i[0],e[3]=0,e[4]=(S-X)*i[1],e[5]=(1-(d+C))*i[1],e[6]=(g+N)*i[1],e[7]=0,e[8]=(M+D)*i[2],e[9]=(g-N)*i[2],e[10]=(1-(d+b))*i[2],e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},lookAt(e,t,o,i=[0,1,0]){let n=t[0]-o[0],s=t[1]-o[1],r=t[2]-o[2],c=Math.hypot(n,s,r)||1;n/=c,s/=c,r/=c;let l=i[1]*r-i[2]*s,f=i[2]*n-i[0]*r,h=i[0]*s-i[1]*n;c=Math.hypot(l,f,h),c<1e-6&&(l=1,f=0,h=0,c=1),l/=c,f/=c,h/=c;let d=s*h-r*f,S=r*l-n*h,M=n*f-s*l;return e[0]=l,e[1]=f,e[2]=h,e[3]=0,e[4]=d,e[5]=S,e[6]=M,e[7]=0,e[8]=n,e[9]=s,e[10]=r,e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},transformPoint(e,t,o){let i=o[0],n=o[1],s=o[2],r=t[3]*i+t[7]*n+t[11]*s+t[15]||1;return e[0]=(t[0]*i+t[4]*n+t[8]*s+t[12])/r,e[1]=(t[1]*i+t[5]*n+t[9]*s+t[13])/r,e[2]=(t[2]*i+t[6]*n+t[10]*s+t[14])/r,e}};var In=`#version 300 es
`,Un=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,Zt=0,Ge=class{constructor({attributes:t={},index:o=null,count:i,instances:n,mode:s="triangles"}={}){this.id=++Zt,this.mode=s,this.attributes={};for(let[c,l]of Object.entries(t))this.attributes[c]={size:3,instanced:!1,dynamic:!1,version:1,...l};this.index=o?{data:o,version:1}:null;let r=Object.values(this.attributes).find(c=>!c.instanced);this.count=i??(o?o.length:r?r.data.length/r.size:0),this.instances=n,this._gpu=null}touch(t){return this.attributes[t].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function We({vertex:e,fragment:t,uniforms:o={},defines:i={},blend:n=null,depthTest:s=!0,depthWrite:r=!0,cull:c="back",polygonOffset:l=null,colorWrite:f=!0}){return{id:++Zt,vertex:e,fragment:t,uniforms:o,defines:i,blend:n,depthTest:s,depthWrite:r,cull:c,polygonOffset:l,colorWrite:f,_key:null}}var tt=class{constructor({width:t,height:o=t,depth:i=0,data:n,format:s=i?"r8":"rgba8",filter:r="linear",wrap:c=i?"repeat":"clamp",mipmap:l=!1}){this.width=t,this.height=o,this.depth=i,this.data=n,this.format=s,this.filter=r,this.wrap=c,this.mipmap=l,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Pe=class{constructor(t=null,o=null){this.geometry=t,this.material=o,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.world=Me.create(),this._local=Me.create(),this._q=De.create()}add(...t){for(let o of t)o.parent?.remove(o),o.parent=this,this.children.push(o);return this}remove(t){let o=this.children.indexOf(t);return o>=0&&(this.children.splice(o,1),t.parent=null),this}updateWorld(t){Me.compose(this._local,this.position,this.quaternion||De.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),t?Me.multiply(this.world,t,this._local):this.world.set(this._local);for(let o of this.children)o.updateWorld(this.world)}},nt=class{constructor(){this.projection=Me.create(),this.world=Me.create(),this.view=Me.create(),this.viewProjection=Me.create(),this.inverseProjection=Me.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(t=this.fov,o=this.aspect,i=this.near,n=this.far){return this.fov=t,this.aspect=o,this.near=i,this.far=n,this.isOrtho=!1,Me.perspective(this.projection,t*Math.PI/180,o,i,n),this._sync()}ortho(t,o,i,n,s,r){return this.isOrtho=!0,this.near=s,this.far=r,Me.ortho(this.projection,t,o,i,n,s,r),this._sync()}place(t,o,i){return this.position[0]=t[0],this.position[1]=t[1],this.position[2]=t[2],Me.lookAt(this.world,t,o,i),this._sync()}shift(t,o,i){return this.position[0]+=t,this.position[1]+=o,this.position[2]+=i,this.world[12]+=t,this.world[13]+=o,this.world[14]+=i,this._sync()}_sync(){return Me.invert(this.view,this.world),Me.multiply(this.viewProjection,this.projection,this.view),Me.invert(this.inverseProjection,this.projection),this}project(t,o=[0,0,0]){return Me.transformPoint(o,this.viewProjection,t)}ray(t,o,i=[0,0,0],n=[0,0,0]){let s=Me.invert(Hn,this.viewProjection),r=Me.transformPoint(Gn,s,[t,o,-1]),c=Me.transformPoint(jn,s,[t,o,1]),l=c[0]-r[0],f=c[1]-r[1],h=c[2]-r[2],d=Math.hypot(l,f,h)||1;return i[0]=r[0],i[1]=r[1],i[2]=r[2],n[0]=l/d,n[1]=f/d,n[2]=h/d,{origin:i,direction:n}}toGround(t,o,i=0,n=[0,0,0]){let s=Me.invert(Hn,this.viewProjection),r=Me.transformPoint(Gn,s,[t,o,-1]),c=Me.transformPoint(jn,s,[t,o,1]),l=c[1]-r[1];if(Math.abs(l)<1e-9)return null;let f=(i-r[1])/l;return f<0?null:(n[0]=r[0]+(c[0]-r[0])*f,n[1]=i,n[2]=r[2]+(c[2]-r[2])*f,n)}},Hn=Me.create(),Gn=[0,0,0],jn=[0,0,0],Lo=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function $t(e,{alpha:t=!1,antialias:o=!1,preserveDrawingBuffer:i=!1}={}){let n=e.getContext("webgl2",{alpha:t,antialias:o,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!n)throw new Error("[clarity-gl] WebGL2 is not available");let s=!!(n.getExtension("EXT_color_buffer_float")||n.getExtension("EXT_color_buffer_half_float")),r=Lo(n),c=new Map,l={calls:0,triangles:0,programs:0,frames:0},f=null,h=e.width,d=e.height,S=null,M=!1;e.addEventListener("webglcontextlost",p=>{p.preventDefault(),M=!0}),n.pixelStorei(n.UNPACK_ALIGNMENT,1);function b(p,L,z){let Q=n.createShader(p);if(n.shaderSource(Q,L),n.compileShader(Q),!n.getShaderParameter(Q,n.COMPILE_STATUS)){let re=n.getShaderInfoLog(Q)||"",de=+(re.match(/ERROR: \d+:(\d+)/)||[])[1],se=L.split(`
`),le=de?se.slice(Math.max(0,de-3),de+2).map((ve,ye)=>`${Math.max(1,de-2)+ye}: ${ve}`).join(`
`):"";throw n.deleteShader(Q),new Error(`[clarity-gl] ${z} shader did not compile
${re}
${le}`)}return Q}function g(p){p._key||(p._key=Object.entries(p.defines).map(([le,ve])=>`#define ${le} ${ve}
`).join("")+"\0"+p.vertex+"\0"+p.fragment);let L=c.get(p._key);if(L)return L;let z=Object.entries(p.defines).map(([le,ve])=>`#define ${le} ${ve}
`).join(""),Q=b(n.VERTEX_SHADER,In+z+Un+p.vertex,"vertex"),re=b(n.FRAGMENT_SHADER,In+z+Un+p.fragment,"fragment"),de=n.createProgram();if(n.attachShader(de,Q),n.attachShader(de,re),n.linkProgram(de),n.deleteShader(Q),n.deleteShader(re),!n.getProgramParameter(de,n.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+n.getProgramInfoLog(de));L={id:++Zt,handle:de,uniforms:[],attributes:[],builtin:{}};let se=0;for(let le=0,ve=n.getProgramParameter(de,n.ACTIVE_UNIFORMS);le<ve;le++){let ye=n.getActiveUniform(de,le),xe=ye.name.replace(/\[0\]$/,""),ue=n.getUniformLocation(de,ye.name),Ee=ye.type,Te,U=null;if(Ee===n.SAMPLER_2D||Ee===n.SAMPLER_2D_SHADOW||Ee===n.SAMPLER_3D||Ee===n.SAMPLER_CUBE)U={unit:se++,target:Ee===n.SAMPLER_3D?n.TEXTURE_3D:Ee===n.SAMPLER_CUBE?n.TEXTURE_CUBE_MAP:n.TEXTURE_2D};else if(Ee===n.FLOAT)Te=ye.size>1?Se=>n.uniform1fv(ue,Se):Se=>n.uniform1f(ue,Se);else if(Ee===n.FLOAT_VEC2)Te=Se=>n.uniform2fv(ue,Se);else if(Ee===n.FLOAT_VEC3)Te=Se=>n.uniform3fv(ue,Se);else if(Ee===n.FLOAT_VEC4)Te=Se=>n.uniform4fv(ue,Se);else if(Ee===n.FLOAT_MAT4)Te=Se=>n.uniformMatrix4fv(ue,!1,Se);else if(Ee===n.FLOAT_MAT3)Te=Se=>n.uniformMatrix3fv(ue,!1,Se);else if(Ee===n.INT||Ee===n.BOOL)Te=Se=>n.uniform1i(ue,Se);else if(Ee===n.INT_VEC2)Te=Se=>n.uniform2iv(ue,Se);else continue;let ze={name:xe,loc:ue,set:Te,sampler:U};xe==="modelMatrix"||xe==="viewMatrix"||xe==="projectionMatrix"||xe==="cameraPosition"?L.builtin[xe]=ze:L.uniforms.push(ze)}for(let le=0,ve=n.getProgramParameter(de,n.ACTIVE_ATTRIBUTES);le<ve;le++){let ye=n.getActiveAttrib(de,le);ye.name.startsWith("gl_")||L.attributes.push({name:ye.name,loc:n.getAttribLocation(de,ye.name),columns:ye.type===n.FLOAT_MAT4?4:1})}return c.set(p._key,L),l.programs++,L}function C(p){if(p._gpu&&p._gpu.gl===n)return p._gpu;let L=new Map,z=new Map,Q=null,re=0,de=0;return p._gpu={vaos:z,gl:n,buffer(se){let le=p.attributes[se],ve=L.get(se);return ve||(ve={handle:n.createBuffer(),version:0},L.set(se,ve)),ve.version!==le.version&&(n.bindBuffer(n.ARRAY_BUFFER,ve.handle),ve.version===0||ve.bytes!==le.data.byteLength?(n.bufferData(n.ARRAY_BUFFER,le.data,le.dynamic?n.DYNAMIC_DRAW:n.STATIC_DRAW),ve.bytes=le.data.byteLength):n.bufferSubData(n.ARRAY_BUFFER,0,le.data),ve.version=le.version),ve.handle},index(){return p.index?(Q||(Q=n.createBuffer()),re!==p.index.version&&(n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,Q),n.bufferData(n.ELEMENT_ARRAY_BUFFER,p.index.data,n.STATIC_DRAW),re=p.index.version,de=p.index.data instanceof Uint32Array?n.UNSIGNED_INT:n.UNSIGNED_SHORT),de):0},get indexBuf(){return Q},free(){for(let se of L.values())n.deleteBuffer(se.handle);for(let se of z.values())n.deleteVertexArray(se);Q&&n.deleteBuffer(Q)}}}function N(p,L){let z=C(p),Q=z.vaos.get(L.id),re=!Q;re&&(Q=n.createVertexArray(),z.vaos.set(L.id,Q)),n.bindVertexArray(Q);for(let se of L.attributes){let le=p.attributes[se.name];if(!le){if(se.columns===4)for(let ue=0;ue<4;ue++)n.vertexAttrib4f(se.loc+ue,ue===0?1:0,ue===1?1:0,ue===2?1:0,ue===3?1:0);else{let ue=se.name==="color"||se.name==="instanceColor"?1:0;n.vertexAttrib4f(se.loc,ue,ue,ue,1)}continue}let ve=z.buffer(se.name);if(!re)continue;n.bindBuffer(n.ARRAY_BUFFER,ve);let ye=le.size/se.columns,xe=se.columns>1?le.size*4:0;for(let ue=0;ue<se.columns;ue++)n.enableVertexAttribArray(se.loc+ue),n.vertexAttribPointer(se.loc+ue,ye,n.FLOAT,!1,xe,ue*ye*4),n.vertexAttribDivisor(se.loc+ue,le.instanced?1:0)}let de=z.index();return re&&p.index&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,z.indexBuf),de}let D=(p,L,z,Q)=>{let re=L==="nearest"?n.NEAREST:n.LINEAR,de=z==="repeat"?n.REPEAT:n.CLAMP_TO_EDGE;n.texParameteri(p,n.TEXTURE_MIN_FILTER,Q?n.LINEAR_MIPMAP_LINEAR:re),n.texParameteri(p,n.TEXTURE_MAG_FILTER,re),n.texParameteri(p,n.TEXTURE_WRAP_S,de),n.texParameteri(p,n.TEXTURE_WRAP_T,de),p===n.TEXTURE_3D&&n.texParameteri(p,n.TEXTURE_WRAP_R,de)};function X({width:p,height:L,data:z=null,format:Q="rgba8",filter:re="linear",wrap:de="clamp",compare:se=!1,mipmap:le=!1}){let[ve,ye,xe]=r[Q],ue=n.createTexture();return n.bindTexture(n.TEXTURE_2D,ue),n.texImage2D(n.TEXTURE_2D,0,ve,p,L,0,ye,xe,z),le&&n.generateMipmap(n.TEXTURE_2D),D(n.TEXTURE_2D,Q==="depth"&&!se?"nearest":re,de,le),se&&(n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_FUNC,n.LEQUAL)),{tex:ue,target:n.TEXTURE_2D,width:p,height:L,update(Ee){n.bindTexture(n.TEXTURE_2D,ue),n.texSubImage2D(n.TEXTURE_2D,0,0,0,p,L,ye,xe,Ee),le&&n.generateMipmap(n.TEXTURE_2D)},dispose(){n.deleteTexture(ue)}}}function oe({size:p,data:L,filter:z="linear",wrap:Q="repeat"}){let re=n.createTexture();return n.bindTexture(n.TEXTURE_3D,re),n.texImage3D(n.TEXTURE_3D,0,n.R8,p,p,p,0,n.RED,n.UNSIGNED_BYTE,L),D(n.TEXTURE_3D,z,Q),{tex:re,target:n.TEXTURE_3D,width:p,height:p,update(de){n.bindTexture(n.TEXTURE_3D,re),n.texSubImage3D(n.TEXTURE_3D,0,0,0,0,p,p,p,n.RED,n.UNSIGNED_BYTE,de)},dispose(){n.deleteTexture(re)}}}function ae(p){let L=p._gpu;return!L||L.gl!==n?(L=p._gpu=p.depth?oe({size:p.width,data:p.data,filter:p.filter,wrap:p.wrap}):X(p),L.version=p.version,L.gl=n):L.version!==p.version&&(L.update(p.data),L.version=p.version),L}function F(p,L,{format:z="rgba16f",depth:Q=!1,samples:re=0,filter:de="linear",wrap:se="clamp"}={}){p=Math.max(1,p|0),L=Math.max(1,L|0),z==="rgba16f"&&!s&&(z="rgba8");let le=Q==="shadow",ve=n.createFramebuffer(),ye={width:p,height:L,texture:null,depthTexture:null,fbo:ve,draw:ve,dirty:!1,dispose(){xe.forEach(ue=>ue())}},xe=[()=>n.deleteFramebuffer(ve)];if(n.bindFramebuffer(n.FRAMEBUFFER,ve),le?(n.drawBuffers([n.NONE]),n.readBuffer(n.NONE)):(ye.texture=X({width:p,height:L,format:z,filter:de,wrap:se}),xe.push(ye.texture.dispose),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,ye.texture.tex,0)),Q==="texture"||le)ye.depthTexture=X({width:p,height:L,format:"depth",compare:le,filter:le?"linear":"nearest"}),xe.push(ye.depthTexture.dispose),n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,ye.depthTexture.tex,0);else if(Q){let ue=n.createRenderbuffer();xe.push(()=>n.deleteRenderbuffer(ue)),n.bindRenderbuffer(n.RENDERBUFFER,ue),n.renderbufferStorage(n.RENDERBUFFER,n.DEPTH_COMPONENT24,p,L),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,ue)}if(re>0&&!le){let ue=n.createFramebuffer(),Ee=n.createRenderbuffer(),Te=Math.min(re,n.getParameter(n.MAX_SAMPLES));n.bindFramebuffer(n.FRAMEBUFFER,ue),n.bindRenderbuffer(n.RENDERBUFFER,Ee),n.renderbufferStorageMultisample(n.RENDERBUFFER,Te,r[z][0],p,L),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Ee);let U=null;Q&&(U=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,U),n.renderbufferStorageMultisample(n.RENDERBUFFER,Te,n.DEPTH_COMPONENT24,p,L),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,U)),n.checkFramebufferStatus(n.FRAMEBUFFER)===n.FRAMEBUFFER_COMPLETE?(ye.draw=ue,ye.resolveBits=n.COLOR_BUFFER_BIT|(Q==="texture"?n.DEPTH_BUFFER_BIT:0),xe.push(()=>{n.deleteFramebuffer(ue),n.deleteRenderbuffer(Ee),U&&n.deleteRenderbuffer(U)})):(n.deleteFramebuffer(ue),n.deleteRenderbuffer(Ee),U&&n.deleteRenderbuffer(U))}return n.bindFramebuffer(n.FRAMEBUFFER,f?f.draw:null),ye}function ie(p){!p||p.draw===p.fbo||!p.dirty||(n.bindFramebuffer(n.READ_FRAMEBUFFER,p.draw),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,p.fbo),n.blitFramebuffer(0,0,p.width,p.height,0,0,p.width,p.height,p.resolveBits,n.NEAREST),p.dirty=!1)}function fe(p=null){p!==f&&ie(f),f=p,n.bindFramebuffer(n.FRAMEBUFFER,p?p.draw:null),n.viewport(0,0,p?p.width:h,p?p.height:d),p&&(p.dirty=!0)}function ge(p=0,L=0,z=0,Q=1,re=!0){n.colorMask(!0,!0,!0,!0),n.depthMask(!0),n.clearColor(p,L,z,Q),n.clear(n.COLOR_BUFFER_BIT|(re?n.DEPTH_BUFFER_BIT:0)),te.depthWrite=!0,te.colorWrite=!0}let te={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function J(p){te.blend!==p.blend&&(te.blend=p.blend,p.blend?(n.enable(n.BLEND),p.blend==="add"?n.blendFunc(n.ONE,n.ONE):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)):n.disable(n.BLEND)),te.depthTest!==p.depthTest&&(te.depthTest=p.depthTest,p.depthTest?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),n.depthFunc(n.LEQUAL)),te.depthWrite!==p.depthWrite&&(te.depthWrite=p.depthWrite,n.depthMask(p.depthWrite)),te.colorWrite!==p.colorWrite&&(te.colorWrite=p.colorWrite,n.colorMask(p.colorWrite,p.colorWrite,p.colorWrite,p.colorWrite)),te.cull!==p.cull&&(te.cull=p.cull,p.cull==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(p.cull==="front"?n.FRONT:n.BACK)));let L=p.polygonOffset;te.offset!==L&&(te.offset=L,L?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(L[0],L[1])):n.disable(n.POLYGON_OFFSET_FILL))}function B(p,L){for(let z of p.uniforms){let Q=L[z.name];if(!Q)continue;let re=Q.value;z.sampler?(n.activeTexture(n.TEXTURE0+z.sampler.unit),n.bindTexture(z.sampler.target,re?re.tex||ae(re).tex:null),n.uniform1i(z.loc,z.sampler.unit)):re!=null&&z.set(re)}}function K(p,L){let z=N(p,L),Q=p.count,re=p.mode==="lines"?n.LINES:p.mode==="points"?n.POINTS:n.TRIANGLES;if(p.instances!==void 0){if(p.instances<=0)return;p.index?n.drawElementsInstanced(re,Q,z,0,p.instances):n.drawArraysInstanced(re,0,Q,p.instances),re===n.TRIANGLES&&(l.triangles+=Q/3*p.instances)}else p.index?n.drawElements(re,Q,z,0):n.drawArrays(re,0,Q),re===n.TRIANGLES&&(l.triangles+=Q/3);l.calls++}let $=[];function me(p){if(p.visible){p.geometry&&p.material&&$.push(p);for(let L of p.children)me(L)}}function ce(p,L,{override:z=null,layers:Q=1}={}){if(!M){p.updateWorld(null),$.length=0,me(p),$.sort((re,de)=>!!re.material.blend-!!de.material.blend||re.order-de.order);for(let re of $){if(!(re.layers&Q))continue;let de=z||re.material,se=g(de);S!==se&&(n.useProgram(se.handle),S=se),J(de);let le=se.builtin;le.modelMatrix&&le.modelMatrix.set(re.world),le.viewMatrix&&le.viewMatrix.set(L.view),le.projectionMatrix&&le.projectionMatrix.set(L.projection),le.cameraPosition&&le.cameraPosition.set(L.position),B(se,de.uniforms),K(re.geometry,se)}n.bindVertexArray(null)}}function Ae(p,L){if(M)return;let z=g(L);S!==z&&(n.useProgram(z.handle),S=z),J(L),B(z,L.uniforms),K(p,z),n.bindVertexArray(null)}return{gl:n,canvas:e,stats:l,texture:X,texture3D:oe,target:F,setTarget:fe,clear:ge,render:ce,draw:Ae,program:g,get lost(){return M},setSize(p,L){h=e.width=Math.max(1,Math.round(p)),d=e.height=Math.max(1,Math.round(L)),f||n.viewport(0,0,h,d)},get width(){return h},get height(){return d},dispose(){for(let p of c.values())n.deleteProgram(p.handle);c.clear(),n.getExtension("WEBGL_lose_context")?.loseContext()}}}function en(e,t,o=10,{top:i=e,open:n=!1}={}){let s=t/2,r=[];for(let c=0;c<o;c++){let l=c/o*Math.PI*2,f=(c+1)/o*Math.PI*2,h=Math.sin(l),d=Math.cos(l),S=Math.sin(f),M=Math.cos(f),b=h*e,g=d*e,C=S*e,N=M*e,D=h*i,X=d*i,oe=S*i,ae=M*i;e>0&&r.push(b,-s,g,C,-s,N,oe,s,ae),i>0&&r.push(b,-s,g,oe,s,ae,D,s,X),!n&&(i>0&&r.push(0,s,0,D,s,X,oe,s,ae),e>0&&r.push(0,-s,0,C,-s,N,b,-s,g))}return r}function tn(e=1,t=2){let o=(1+Math.sqrt(5))/2,i=[],n=t+1,s=[[-1,o,0],[1,o,0],[-1,-o,0],[1,-o,0],[0,-1,o],[0,1,o],[0,-1,-o],[0,1,-o],[o,0,-1],[o,0,1],[-o,0,-1],[-o,0,1]],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],c=(f,h,d)=>[f[0]+(h[0]-f[0])*d,f[1]+(h[1]-f[1])*d,f[2]+(h[2]-f[2])*d],l=f=>{let h=e/Math.hypot(f[0],f[1],f[2]);i.push(f[0]*h,f[1]*h,f[2]*h)};for(let f=0;f<r.length;f+=3){let h=s[r[f]],d=s[r[f+1]],S=s[r[f+2]],M=[];for(let b=0;b<=n;b++){let g=c(h,S,b/n),C=c(d,S,b/n),N=n-b,D=[];for(let X=0;X<=N;X++)D.push(N===0?g:c(g,C,X/N));M.push(D)}for(let b=0;b<n;b++)for(let g=0;g<2*(n-b)-1;g++){let C=g>>1;g%2===0?(l(M[b][C+1]),l(M[b+1][C]),l(M[b][C])):(l(M[b][C+1]),l(M[b+1][C+1]),l(M[b+1][C]))}}return i}function nn(e,t){let o=Math.cos(t),i=Math.sin(t);for(let n=0;n<e.length;n+=3){let s=e[n],r=e[n+1];e[n]=s*o-r*i,e[n+1]=s*i+r*o}return e}function on(e,t=0){let o=e.length/3,i=new Float32Array(e.length),n=new Float32Array(e.length/3);for(let c=0;c<e.length;c+=9){let l=e[c+3]-e[c],f=e[c+4]-e[c+1],h=e[c+5]-e[c+2],d=e[c+6]-e[c],S=e[c+7]-e[c+1],M=e[c+8]-e[c+2];n[c/3]=f*M-h*S,n[c/3+1]=h*d-l*M,n[c/3+2]=l*S-f*d}if(t<=0){for(let c=0;c<o;c++){let l=Math.floor(c/3)*3,f=Math.hypot(n[l],n[l+1],n[l+2])||1;i[c*3]=n[l]/f,i[c*3+1]=n[l+1]/f,i[c*3+2]=n[l+2]/f}return i}let s=Math.cos(t*Math.PI/180),r=new Map;for(let c=0;c<o;c++){let l=Math.round(e[c*3]*1e4)+","+Math.round(e[c*3+1]*1e4)+","+Math.round(e[c*3+2]*1e4),f=r.get(l);f?f.push(c):r.set(l,[c])}for(let c of r.values())for(let l of c){let f=Math.floor(l/3)*3,h=Math.hypot(n[f],n[f+1],n[f+2])||1,d=0,S=0,M=0;for(let g of c){let C=Math.floor(g/3)*3,N=Math.hypot(n[C],n[C+1],n[C+2]);N>0&&(n[f]*n[C]+n[f+1]*n[C+1]+n[f+2]*n[C+2])/(h*N)>=s&&(d+=n[C],S+=n[C+1],M+=n[C+2])}let b=Math.hypot(d,S,M)||1;i[l*3]=d/b,i[l*3+1]=S/b,i[l*3+2]=M/b}return i}var Fo=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Qn=null,zo=()=>Qn||(Qn=new Ge({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function Ct(e,t={},{defines:o={},blend:i=null}={}){let n=We({vertex:Fo,fragment:e,uniforms:t,defines:o,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:n,uniforms:t,render(s,r=null){s.setTarget(r),s.draw(zo(),n)}}}var mt=4;function kt(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let t=e;if(typeof e=="string"){let o=e.replace("#","");o.length===3&&(o=o[0]+o[0]+o[1]+o[1]+o[2]+o[2]),t=parseInt(o,16)}return t=Number(t)||0,[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]}function Fe(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:kt(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4))}function Do(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(t=>t<=.0031308?t*12.92:1.055*Math.pow(t,1/2.4)-.055):kt(e)}function rn(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:Me.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(mt*4)},uPointLight:{value:new Float32Array(mt*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},t=null,o=[0,0,0],i=[0,0,0],n=[0,0,0],s=null,r=null,c=[5,10,5],l=[0,0,0],f=()=>{for(let d=0;d<3;d++)e.uSkyLight.value[d]=i[d]+o[d],e.uGroundLight.value[d]=n[d]+o[d]},h={uniforms:e,sky(d="#ffffff",S="#000000",M=1){return i=Fe(d).map(b=>b*M),n=Fe(S).map(b=>b*M),f(),h},ambient(d="#ffffff",S=0){return o=Fe(d).map(M=>M*S),f(),h},sun(d=[5,10,5],S="#ffffff",M=1,b=[0,0,0]){let g=[d[0]-b[0],d[1]-b[1],d[2]-b[2]],C=Math.hypot(g[0],g[1],g[2])||1,N=Fe(S);return e.uSunDir.value=[g[0]/C,g[1]/C,g[2]/C],e.uSunLight.value=[N[0]*M,N[1]*M,N[2]*M],c=[d[0],d[1],d[2]],l=[b[0],b[1],b[2]],h},point(d,S,M="#ffffff",b=1,g=0,C=2){if(d<0||d>=mt)return h;let N=Fe(M);return e.uPointPos.value.set([S[0],S[1],S[2],g],d*4),e.uPointLight.value.set([N[0]*b,N[1]*b,N[2]*b,C],d*4),h},fog(d,{near:S=0,far:M=0,density:b=0}={}){return t=d??null,e.uFog.value=d==null?[0,0,0]:[S,M,b],h.toScreen(e.uScreen.value>.5)},castShadows(d,S,{size:M=1024,extent:b=10,near:g=.5,far:C=200,layers:N=2,bias:D=.04}={}){(!s||s.size!==M||s.gl!==d.gl)&&(s?.target.dispose(),s={size:M,gl:d.gl,target:d.target(M,M,{depth:"shadow"}),camera:new nt,depth:Wn()});let X=e.uSunDir.value,oe=s.camera,ae=Math.hypot(c[0]-l[0],c[1]-l[1],c[2]-l[2])||20;return oe.ortho(-b,b,-b,b,g,C),oe.place([l[0]+X[0]*ae,l[1]+X[1]*ae,l[2]+X[2]*ae],l,Math.abs(X[1])>.99?[0,0,1]:[0,1,0]),d.setTarget(s.target),d.clear(0,0,0,0),d.render(S,oe,{override:s.depth,layers:N}),e.uSunVP.value.set(oe.viewProjection),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/M,D],h},noShadows(d){return(!r||r.gl!==d.gl)&&(r={gl:d.gl,tex:d.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=r.tex,e.uSunShadow.value=[0,0,0],h},dispose(){s?.target.dispose(),r?.tex.dispose(),s=r=null},toScreen(d){return e.uScreen.value=d?1:0,t!=null&&(e.uFogColor.value=d?Do(t):Fe(t)),h}};return h}var Bo=`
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
`;var Wn=()=>We({vertex:Bo,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var Oo=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var Io=.1,je=[],Ut=new Set,gt=Ne(!1),Ht=null,Pt=0,Nt=0,an=1,ln=!1;function sn(e){if(!je.length)return;let t=je.slice();Yt(()=>{for(let o of t)if(!o.dead)try{o.fn(e,Nt)}catch(i){console.error("[Clarity frame]",i)}})}function cn(e,t){for(let o of[...Ut])try{o.render(e,t)}catch(i){console.error("[Clarity renderer]",i)}}function Uo(){if(ln||je.length&&!gt.peek())return!0;for(let e of Ut)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Rt(){Ht==null&&(Ht=Oo(Ho))}function Ho(e){Ht=null;let t=Pt?Math.max(0,(e-Pt)/1e3):0;Pt=e,ln=!1;let o=gt.peek(),i=o?0:Math.min(t,Io)*an;o||(Nt+=i,sn(i)),cn(i,!o&&je.length>0),Uo()?Rt():Pt=0}function qn(e,t={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let o={fn:e,priority:Number(t.priority)||0,dead:!1},i=je.findIndex(s=>s.priority>o.priority);i<0&&(i=je.length),je.splice(i,0,o);let n=()=>{if(o.dead)return;o.dead=!0;let s=je.indexOf(o);s>=0&&je.splice(s,1)};return Sn()&&Mt(n),Rt(),n}var ot={get paused(){return gt.get()},pause(){gt.set(!0)},resume(){gt.peek()&&(gt.set(!1),Pt=0,Rt())},toggle(){gt.peek()?ot.resume():ot.pause()},get timeScale(){return an},set timeScale(e){let t=Number(e);an=Number.isFinite(t)&&t>=0?t:1},get elapsed(){return Nt},get running(){return Ht!=null},get callbacks(){return je.length},step(e=1/60){let t=Math.max(0,Number(e)||0);Nt+=t,sn(t),cn(t,je.length>0)},advance(e,t=1/60){let o=Math.max(1e-4,Number(t)||.016666666666666666),i=Math.max(0,Number(e)||0),n=0;for(;i>1e-9&&n<1e6;){let s=Math.min(o,i);Nt+=s,sn(s),i-=s,n++}return cn(0,je.length>0),n},request(){ln=!0,Rt()}};function Kn(e){return Ut.add(e),Rt(),()=>{Ut.delete(e)}}var un="clarity-gl",Lt=2,Yn=e=>It(e)||typeof e=="function",qe=e=>It(e)?e.get():typeof e=="function"?e():e;function Qe(e,t,o){t!==void 0&&(Yn(t)?Re(()=>{let i=qe(t);_t(()=>o(i)),e.__glctx?.invalidate()}):o(t))}function fn(e){return It(e)&&(e=e.peek()),typeof e=="function"?e:null}var ut=(e,t=0)=>{let o=Number(e);return Number.isFinite(o)?o:t};function Go(e,t){if(t!=null){if(typeof t=="number"){e[0]=e[1]=e[2]=t;return}if(Array.isArray(t)){e[0]=ut(t[0]),e[1]=ut(t[1]),e[2]=ut(t[2]);return}"x"in t&&(e[0]=ut(t.x)),"y"in t&&(e[1]=ut(t.y)),"z"in t&&(e[2]=ut(t.z))}}function jo(e){let t=e.parentElement;for(;t&&!t.__glnode;)t=t.parentElement;return t}function Xn(e){let t=e.__glnode;if(!t||e.__glkind==="scene")return;let o=jo(e);if(!o){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}t.parent!==o.__glnode&&o.__glnode.add(t),e.__glparent=o.__glnode,e.__glctx=o.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function Jn(e){let t=e.__glnode;!t||e.__glkind==="scene"||(e.__glparent&&t.parent===e.__glparent&&e.__glparent.remove(t),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var Vn=!1;function dn(e,t){!Vn&&typeof customElements<"u"&&(customElements.get(un)||customElements.define(un,class extends HTMLElement{connectedCallback(){Xn(this)}disconnectedCallback(){Jn(this)}}),Vn=!0);let o=document.createElement(un);return o.setAttribute("data-kind",e),o.style.display="none",o.__glnode=t,o.__glkind=e,o}function hn(e,t){let o=t==null?[]:Array.isArray(t)?t:typeof t=="object"&&"default"in t&&!t.nodeType?t.default:[t],i=pt(o);i&&e.appendChild(i)}var Qo=/^(position|rotation|scale)-([xyz])$/;function Wo(e,t,o){let i=dn(e,t);Qe(i,o.name,s=>{t.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",t.name)});for(let s of["position","rotation","scale"])o[s]!==void 0&&Qe(i,o[s],r=>Go(t[s],r));for(let s of Object.keys(o)){let r=Qo.exec(s);r&&Qe(i,o[s],c=>{t[r[1]]["xyz".indexOf(r[2])]=ut(c)})}Qe(i,o.visible,s=>{t.visible=s!==!1}),Qe(i,o.castShadow,s=>{t.layers=s?t.layers|Lt:t.layers&~Lt}),Qe(i,o.renderOrder,s=>{t.order=ut(s)});let n=o.ref;return typeof n=="function"?n(t):n&&n._type==="signal"?n.set(t):n&&typeof n=="object"&&"current"in n&&(n.current=t),i}function pn(e={}){return xt(()=>{let t=Wo("primitive",qe(e.object)??new Pe,{...e,object:void 0});return Yn(e.object)&&Qe(t,e.object,o=>{let i=o??new Pe;if(t.__glnode===i)return;let n=t.isConnected&&t.__glparent;n&&Jn(t),t.__glnode=i,n&&Xn(t)}),hn(t,e.children),t},"Primitive")}function mn(e={}){return xt(()=>{let t=document.createElement("div");t.className="clarity-scene"+(e.class?" "+qe(e.class):""),t.style.position="relative",t.style.width="100%",t.style.height="100%",t.style.overflow="hidden";let o=document.createElement("canvas");o.style.display="block",o.style.width="100%",o.style.height="100%",o.style.outline="none",t.appendChild(o);let i=new nt,n=qe(e.camera)||{};i.perspective(n.fov??50,1,n.near??.1,n.far??1e3);let s=e.root||new Pe,r=qe(e.lights)||rn(),c=null,l=null,f=!1,h=!0,d=0,S=null,M=null,b=[0,0,0],g=!1,C=new Set,N={canvas:o,el:t,camera:i,scene:s,lights:r,get renderer(){return c},get effects(){return l},get renders(){return d},get stats(){return c?c.stats:null},invalidate(){h=!0,c&&ot.request()},screenshot(J="image/png",B){return c?(ge(0),o.toDataURL(J,B)):""}},D={lights:r,invalidate:N.invalidate,_attached(J){X(J.__glnode,B=>{B.light&&C.add(B)})},_detached(J){X(J.__glnode,B=>C.delete(B))}},X=(J,B)=>{B(J);for(let K of J.children)X(K,B)},oe=dn("scene",s);oe.__glctx=D;let ae=[0,2,6],F=[0,0,0];i.place(ae,F),Qe(oe,e.camera,J=>{J&&((J.fov!=null||J.near!=null||J.far!=null)&&i.perspective(J.fov??i.fov,i.aspect,J.near??i.near,J.far??i.far),J.position&&(ae[0]=J.position[0],ae[1]=J.position[1],ae[2]=J.position[2]),J.lookAt&&(F[0]=J.lookAt[0],F[1]=J.lookAt[1],F[2]=J.lookAt[2]),(J.position||J.lookAt)&&i.place(ae,F))}),Qe(oe,e.background,J=>{b=J==null||J===!1?[0,0,0]:kt(J)}),Qe(oe,e.fog,J=>{J?r.fog(J.color??"#000000",{near:J.near??0,far:J.far??0,density:J.density??0}):r.fog(null)}),Qe(oe,e.shadows,J=>{g=!!J}),hn(oe,e.children),t.appendChild(oe);let ie=[0,0,0];function fe(){s.updateWorld(null);let J=null,B=null,K=null,$=0;for(let me of C){let ce=me.light;me.visible&&(ce.kind==="sky"?J=ce:ce.kind==="ambient"?B=ce:ce.kind==="sun"?K=me:ce.kind==="point"&&$<mt&&(ie[0]=me.world[12],ie[1]=me.world[13],ie[2]=me.world[14],r.point($++,ie,ce.color,ce.intensity,ce.distance,ce.decay)))}for(;$<mt;$++)r.point($,ie,"#000000",0);J?r.sky(J.color,J.groundColor,J.intensity):r.sky("#000000","#000000",0),B?r.ambient(B.color,B.intensity):r.ambient("#000000",0),K?r.sun([K.world[12],K.world[13],K.world[14]],K.light.color,K.light.intensity,K.light.target):r.sun([0,1,0],"#000000",0),K&&K.light.castShadow&&g?r.castShadows(c,s,{size:K.light.mapSize,extent:K.light.extent,layers:Lt}):r.noShadows(c)}N.light=fe;function ge(J){fe(),l?l.render(J):(c.setTarget(null),c.clear(b[0],b[1],b[2],1),c.render(s,i)),c.stats.frames++,d++}function te(){if(!c)return;let J=t.clientWidth||300,B=t.clientHeight||150,K=Math.min(globalThis.devicePixelRatio||1,Number(qe(e.dpr))||2);c.setSize(J*K,B*K),i.perspective(i.fov,J/B,i.near,i.far),l?.setPixelRatio?.(K),l?.setSize?.(J,B),N.invalidate()}return Cn(async()=>{try{c=$t(o,{antialias:!!qe(e.antialias),alpha:!!qe(e.alpha)})}catch(B){console.error(B?.message??B);return}r.noShadows(c);let J=fn(e.effects);if(J){try{l=await J({renderer:c,scene:s,camera:i,canvas:o,lights:r})}catch(B){console.error("[clarity-gl] the lens failed, drawing without it:",B?.message??B),l=null}if(f){l?.dispose?.();return}}r.toScreen(!l),typeof ResizeObserver<"u"?(M=new ResizeObserver(()=>te()),M.observe(t)):addEventListener("resize",te),te(),S=Kn({needsFrame:()=>h||qe(e.frameloop)==="always",render(B,K){if(!c)return;let $=qe(e.frameloop)??"auto";(h||$==="always"||$==="auto"&&K)&&(h=!1,ge(B))}}),N.invalidate(),fn(e.onCreated)?.(N)}),Mt(()=>{f=!0,S?.(),M?.disconnect(),!M&&typeof removeEventListener=="function"&&removeEventListener("resize",te),l?.dispose?.(),l=null,r.dispose(),c?.dispose(),c=null}),t},"Scene")}var bt=.016666666666666666,qo=3,gn=.34,An=1.7;function Gt(e=1){let t=e>>>0||1;return()=>(t^=t<<13,t^=t>>>17,t^=t<<5,(t>>>0)/4294967296)}var Ke=(e,t)=>{let o=Math.hypot(e,t);return .07*o*o+(o>An?.32*(o-An)*(o-An):0)};function Zn(e,{seed:t=7,spacing:o=.06}={}){let i=Gt(t),n=[],s=0;for(let a of e){let A=Math.max(12,Math.round(a.length/o)+1);n.push({sp:a,start:s,n:A,spacing:a.length/(A-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:a.speed,bias:0,biasT:0}),s+=A}let r=new Float32Array(s*3),c=new Float32Array(s*3),l=new Float32Array(s),f=new Float32Array(s),h=new Uint16Array(s),d=new Uint16Array(s),S=new Uint8Array(s),M=(a,A)=>{let u=a.radius;if(A>.78)return u*(.18+.82*Math.pow((1-A)/.22,.85));let m=a.headLen*u/a.length;return A<m?u*(.82+.25*Math.sin(Math.PI*Math.min(1,A/m))):A<m*1.6?u*.86:u*(.9+.1*Math.sin(Math.PI*Math.min(1,(A-m)/.6)))};n.forEach((a,A)=>{a.bendMax=new Float32Array(a.n),a.strut=[new Float32Array(a.n),new Float32Array(a.n)];let u=a.sp.radius;a.nHead=Math.max(2,Math.round(a.sp.headLen*u/a.spacing)),a.trailTurn=a.spacing/(2.2*u),a.neck=Math.min(a.n-2,Math.max(a.nHead+6,Math.round(Math.sqrt(15*(2.4*u+.06)*u)/a.spacing)));for(let m=0;m<a.n;m++){let G=a.start+m;h[G]=A,d[G]=m;let O=M(a.sp,m/(a.n-1));l[G]=O,f[G]=1/(.4+(a.sp.radius/.1)**2);let he=Math.max(2,Math.round(a.sp.headLen*a.sp.radius/a.spacing)),Z=m<=he+3?a.sp.radius*1.25:Math.max(O,a.sp.radius*.6),v=Math.min(1.1,a.spacing/(Z*2.3));a.bendMax[m]=a.spacing*Math.sin(v/2);let _=a.spacing/v;a.strut[0][m]=2*_*Math.sin(Math.min(Math.PI/2,2*a.spacing/(2*_)))*.98,a.strut[1][m]=2*_*Math.sin(Math.min(Math.PI/2,3*a.spacing/(2*_)))*.98}}),n.forEach((a,A)=>{let u=(i()-.5)*.5,m=(i()-.5)*.5,G=i()*Math.PI*2,O=Math.max(.25+i()*.3,a.sp.radius*2.6),he=i()<.5?1:-1,Z=.25+A*.22;for(let R=0;R<a.n;R++){let y=(a.start+R)*3,x=a.spacing/Math.max(.2,O);G+=he*x,O=Math.min(1,O+.0035+(i()-.5)*.004),r[y]=u+Math.cos(G)*O,r[y+2]=m+Math.sin(G)*O,r[y+1]=Z+Math.sin(R*.11+A)*.06}let v=a.start*3,_=(a.start+1)*3;a.heading=Math.atan2(r[v+2]-r[_+2],r[v]-r[_]),b(a)}),c.set(r);function b(a){let A=a.n+16;a.trail||(a.trail=new Float32Array(A*3)),a.trailLen=0,a.trailHead=0,a.tp=null;for(let u=a.n-1;u>=1;u--)g(a,r[(a.start+u)*3],r[(a.start+u)*3+1],r[(a.start+u)*3+2],!0)}function g(a,A,u,m,G=!1){if(!Number.isFinite(A+u+m))return!1;if(!G&&a.trailLen>=2){let O=N(a,0),he=N(a,1),Z=a.trail,v=Z[O]-Z[he],_=Z[O+1]-Z[he+1],R=Z[O+2]-Z[he+2],y=Math.hypot(v,_,R),x=A-Z[O],E=u-Z[O+1],P=m-Z[O+2],T=Math.hypot(x,E,P);if(y>1e-6&&T>1e-6){v/=y,_/=y,R/=y,x/=T,E/=T,P/=T;let H=Math.max(-1,Math.min(1,v*x+_*E+R*P)),k=Math.acos(H),Y=Math.min(T,a.spacing*1.25),ne=a.trailTurn*(Y/a.spacing);if(k>ne){if(k>1.75)return!1;let j=x-v*H,w=E-_*H,V=P-R*H,W=Math.hypot(j,w,V)||1;j/=W,w/=W,V/=W;let I=a.spacing/a.trailTurn,ee=Z[O]+j*I-A,pe=Z[O+1]+w*I-u,be=Z[O+2]+V*I-m;if(ee*ee+pe*pe+be*be<I*I*.96)return!1;let _e=Math.cos(ne),He=Math.sin(ne);A=Z[O]+(v*_e+j*He)*Y,u=Z[O+1]+(_*_e+w*He)*Y,m=Z[O+2]+(R*_e+V*He)*Y}else T>Y&&(A=Z[O]+x*Y,u=Z[O+1]+E*Y,m=Z[O+2]+P*Y)}}return C(a,A,u,m),!0}function C(a,A,u,m){let G=a.trail.length/3;a.trailHead=(a.trailHead+1)%G;let O=a.trailHead*3;a.trail[O]=A,a.trail[O+1]=u,a.trail[O+2]=m,a.trailLen=Math.min(G,a.trailLen+1)}function N(a,A){let u=a.trail.length/3;return((a.trailHead-Math.min(A,a.trailLen-1))%u+u)%u*3}let D=16,X=10,oe=16,ae=-D*gn/2,F=-.6,ie=-oe*gn/2,fe=D*X*oe,ge=new Int32Array(fe+1),te=new Int32Array(s),J=new Int32Array(s),B=(a,A,u)=>Math.max(0,Math.min(u-1,Math.floor((a-A)/gn)));function K(){ge.fill(0);for(let A=0;A<s;A++){let u=(B(r[A*3+1],F,X)*oe+B(r[A*3+2],ie,oe))*D+B(r[A*3],ae,D);te[A]=u,ge[u+1]++}for(let A=0;A<fe;A++)ge[A+1]+=ge[A];let a=ge.slice(0,fe);for(let A=0;A<s;A++)J[a[te[A]]++]=A}function $(){K(),S.fill(0);for(let a=0;a<s;a++){let A=r[a*3],u=r[a*3+1],m=r[a*3+2],G=B(A,ae,D),O=B(u,F,X),he=B(m,ie,oe),Z=h[a],v=d[a];for(let _=-1;_<=1;_++){let R=O+_;if(!(R<0||R>=X))for(let y=-1;y<=1;y++){let x=he+y;if(!(x<0||x>=oe))for(let E=-1;E<=1;E++){let P=G+E;if(P<0||P>=D)continue;let T=(R*oe+x)*D+P;for(let H=ge[T];H<ge[T+1];H++){let k=J[H];if(k<=a)continue;let Y=l[a]+l[k];if(h[k]===Z&&Math.abs(d[k]-v)*n[Z].spacing<Y*1.6+.02)continue;let ne=r[k*3]-A,j=r[k*3+1]-u,w=r[k*3+2]-m,V=ne*ne+j*j+w*w;if(V>=Y*Y||V<1e-12)continue;let W=Math.sqrt(V),I=(Y-W)/W,ee=f[a]/(f[a]+f[k]);v===0&&n[Z].held<0?ee*=.5:d[k]===0&&n[h[k]].held<0&&(ee=1-(1-ee)*.5);let pe=1-ee;r[a*3]-=ne*I*ee,r[a*3+1]-=j*I*ee,r[a*3+2]-=w*I*ee,r[k*3]+=ne*I*pe,r[k*3+1]+=j*I*pe,r[k*3+2]+=w*I*pe,S[a]=1,S[k]=1,v===0&&(r[a*3+1]+=(Y-W)*.3),d[k]===0&&(r[k*3+1]+=(Y-W)*.3)}}}}}}function me(){for(let a of n)for(let A=0;A<2*(a.n-1);A++){let u=A<a.n-1?A:2*(a.n-1)-1-A,m=(a.start+u)*3,G=m+3,O=r[G]-r[m],he=r[G+1]-r[m+1],Z=r[G+2]-r[m+2],v=Math.hypot(O,he,Z)||1e-6,_=(v-a.spacing)/v,R=a.held>=0?.5:u===0?0:.5,y=1-R;r[m]+=O*_*R,r[m+1]+=he*_*R,r[m+2]+=Z*_*R,r[G]-=O*_*y,r[G+1]-=he*_*y,r[G+2]-=Z*_*y}}function ce(){for(let a of n){{let A=a.nHead,u=a.start*3,m=(a.start+A)*3;for(let G=1;G<A;G++){let O=G/A,he=(a.start+G)*3;for(let Z=0;Z<3;Z++)r[he+Z]+=(r[u+Z]+(r[m+Z]-r[u+Z])*O-r[he+Z])*.6}}for(let A=2;A<=3;A++)for(let u=0;u<a.n-A;u++){let m=(a.start+u)*3,G=m+A*3,O=r[G]-r[m],he=r[G+1]-r[m+1],Z=r[G+2]-r[m+2],v=Math.hypot(O,he,Z),_=a.strut[A-2][u];if(v>=_||v<1e-7)continue;let R=(v-_)/v*.5,y=u===0&&a.held<0?0:.5,x=1-y;r[m]+=O*R*y*2,r[m+1]+=he*R*y*2,r[m+2]+=Z*R*y*2,r[G]-=O*R*x*2,r[G+1]-=he*R*x*2,r[G+2]-=Z*R*x*2}for(let A=0;A<2;A++)for(let u=1;u<a.n-1;u++){let m=A===0?u:a.n-1-u,G=(a.start+m-1)*3,O=G+3,he=G+6,Z=(r[G]+r[he])*.5,v=(r[G+1]+r[he+1])*.5,_=(r[G+2]+r[he+2])*.5,R=r[O]-Z,y=r[O+1]-v,x=r[O+2]-_,E=Math.hypot(R,y,x),P=a.bendMax[m];if(E<=P)continue;let T=(E-P)/E,H=m-1===0&&a.held<0?0:.25;r[O]-=R*T*.5,r[O+1]-=y*T*.5,r[O+2]-=x*T*.5,r[G]+=R*T*H,r[G+1]+=y*T*H,r[G+2]+=x*T*H,r[he]+=R*T*.25,r[he+1]+=y*T*.25,r[he+2]+=x*T*.25}}}function Ae(a,A){for(let u=0;u<2;u++){let m=A,G=u===0?1:-1;for(let O=m;O>=0&&O<a.n-1&&O+G>=0&&O+G<a.n;O+=G){let he=(a.start+O)*3,Z=(a.start+O+G)*3,v=r[Z]-r[he],_=r[Z+1]-r[he+1],R=r[Z+2]-r[he+2],y=Math.hypot(v,_,R)||1e-6;if(y<=a.spacing*1.02)continue;let x=(y-a.spacing)/y;r[Z]-=v*x,r[Z+1]-=_*x,r[Z+2]-=R*x}}}function p(){for(let a=0;a<s;a++){let A=a*3,u=r[A],m=r[A+2],G=Ke(u,m)+l[a]*.72;r[A+1]<G&&(r[A+1]=G,c[A]+=(r[A]-c[A])*.35,c[A+2]+=(r[A+2]-c[A+2])*.35,S[a]=1);let O=Math.hypot(u,m);O>2.3&&(r[A]*=2.3/O,r[A+2]*=2.3/O)}}let L={active:!1,x:0,y:0,z:0},z={snake:-1,node:-1,x:0,y:0,z:0},Q=0;function re(a,A,u){if(a.held>=0)return;let m=a.start*3,G=r[m],O=r[m+2];a.wander+=u*.35,a.goalA+=u*.05*(A%2?1:-1);let he=Math.cos(a.goalA)*a.goalR,Z=Math.sin(a.goalA)*a.goalR,v=Math.atan2(Z-O,he-G),_=.6,R=Math.hypot(G,O);if(R>.95&&(v=Math.atan2(-O,-G),_=2.4*(R-.95)/.4+.6),a.curious=0,L.active&&a.sp.id!=="gaboon"){let I=Math.hypot(L.x-G,L.z-O);I<1.1&&(a.curious=1-I/1.1,v=Math.atan2(L.z-O,L.x-G),_=1.6*a.curious)}let y=v-a.heading;y=Math.atan2(Math.sin(y),Math.cos(y));let x=Math.sin(a.wander*1.7+A)*.8+Math.sin(a.wander*.63+A*3.1)*.6,E=Math.min(1.6,Math.max(.18,a.adv/(2.4*a.sp.radius)));a.biasT>0&&(a.biasT-=u),a.heading+=Math.max(-E,Math.min(E,y*_+x*.9+(a.biasT>0?a.bias*2.5:0)))*u,a.nextPause-=u,a.pause>0?(a.pause-=u,a.pause<=0&&(a.nextPause=4+i()*10)):a.nextPause<=0&&(a.pause=1.5+i()*3.5);let P=a.pause>0?0:1;a.speedMul+=(P-a.speedMul)*Math.min(1,u*2.5),a.liftTarget=a.pause>0?.6:a.curious>.2?.8*a.curious:.08,a.lift+=(a.liftTarget-a.lift)*Math.min(1,u*1.5);let T=a.sp.speed*a.speedMul*(1+a.curious*.4);a.want=T*u;let H=Math.cos(a.heading)*T*u,k=Math.sin(a.heading)*T*u;r[m]+=H,c[m]+=H,r[m+2]+=k,c[m+2]+=k,a.moved+=T*u,a.tp||(a.tp=[r[m],r[m+1],r[m+2]]);let Y=Math.min(1,(T*u+.002)/(a.sp.radius*.9));a.tp[0]+=(r[m]-a.tp[0])*Y,a.tp[1]+=(r[m+1]-a.tp[1])*Y,a.tp[2]+=(r[m+2]-a.tp[2])*Y;let ne=N(a,0),j=a.tp[0]-a.trail[ne],w=a.tp[1]-a.trail[ne+1],V=a.tp[2]-a.trail[ne+2],W=j*j+w*w+V*V;if(W>=a.spacing*a.spacing&&!g(a,a.tp[0],a.tp[1],a.tp[2])&&W>a.spacing*a.spacing*36){let ee=a.tp;b(a),a.tp=ee}a.flickRate=1+a.curious*3+(a.pause>0?1:0),a.nextFlick-=u*a.flickRate,a.flick>0&&(a.flick=Math.max(0,a.flick-u*2.2)),a.nextFlick<=0&&(a.flick=1,a.nextFlick=1.2+i()*3)}function de(a){if(a.held>=0)return;let A=r[a.start*3],u=r[a.start*3+1],m=r[a.start*3+2],G=0,O=N(a,0),he=Math.cos(a.heading),Z=Math.sin(a.heading);for(;G<a.trailLen-2&&G<12&&(A-a.trail[O])*he+(m-a.trail[O+2])*Z<a.spacing*.35;)G++,O=N(a,G);let v=a.trail[O],_=a.trail[O+1],R=a.trail[O+2],y=Math.hypot(v-A,_-u,R-m),x=0;for(let k=1;k<a.n;k++){let Y=a.spacing;for(;y-x<Y&&G<a.trailLen-1;)Y-=y-x,A=v,u=_,m=R,G++,O=N(a,G),v=a.trail[O],_=a.trail[O+1],R=a.trail[O+2],y=Math.hypot(v-A,_-u,R-m),x=0;x+=Y;let ne=y>1e-6?Math.min(1,x/y):0,j=A+(v-A)*ne,w=u+(_-u)*ne,V=m+(R-m)*ne,W=(a.start+k)*3,I=.22,ee=.08,pe=(j-r[W])*I,be=(V-r[W+2])*I,_e=(w-r[W+1])*ee;r[W]+=pe,c[W]+=pe,r[W+2]+=be,c[W+2]+=be,r[W+1]+=_e,c[W+1]+=_e}let E=a.neck,P=r[(a.start+E)*3+1],T=a.sp.radius,H=a.lift*T*(a.sp.id==="gaboon"?0:1.2)+a.climb*(.06+T*1.2);for(let k=0;k<E;k++){let Y=(a.start+k)*3+1,ne=1-k/E,j=P+H*ne*ne*(3-2*ne);if(r[Y]<j){let w=(j-r[Y])*.12;r[Y]+=w,c[Y]+=w}}}function se(a=bt){Q+=a;let A=.985;for(let u of n){let m=u.start*3;u.hx0=r[m],u.hz0=r[m+2]}for(let u=0;u<s;u++){let m=u*3,O=n[h[u]].held>=0?A:d[u]===0?0:.55,he=(r[m]-c[m])*O,Z=(r[m+1]-c[m+1])*A,v=(r[m+2]-c[m+2])*O;c[m]=r[m],c[m+1]=r[m+1],c[m+2]=r[m+2],r[m]+=he,r[m+1]+=Z-14*a*a,r[m+2]+=v}n.forEach((u,m)=>re(u,m,a));for(let u of n)de(u);if(z.snake>=0){let u=(n[z.snake].start+z.node)*3;r[u]+=(z.x-r[u])*.6,r[u+1]+=(z.y-r[u+1])*.6,r[u+2]+=(z.z-r[u+2])*.6}for(let u=0;u<qo;u++)me(),$(),p(),me(),ce();if(me(),z.snake>=0){let u=n[z.snake],m=(u.start+z.node)*3,G=Math.max(z.y,Ke(z.x,z.z)+l[m/3]),O=z.x-r[m],he=G-r[m+1],Z=z.z-r[m+2],v=Math.hypot(O,he,Z),_=.05;v>_&&(O*=_/v,he*=_/v,Z*=_/v),r[m]+=O,r[m+1]+=he,r[m+2]+=Z;for(let R=0;R<6;R++)Ae(u,z.node)}for(let u=0;u<s;u++){let m=u*3,G=n[h[u]].held>=0?.06:.022,O=r[m]-c[m],he=r[m+1]-c[m+1],Z=r[m+2]-c[m+2],v=Math.hypot(O,he,Z);if(v>G){let _=G/v;r[m]=c[m]+O*_,r[m+1]=c[m+1]+he*_,r[m+2]=c[m+2]+Z*_}r[m+1]-c[m+1]>.012&&(c[m+1]=r[m+1]-.012)}for(let u of n){if(u.held>=0||u.want<1e-5){u.climb*=.97;continue}let m=u.start*3,G=((r[m]-u.hx0)*Math.cos(u.heading)+(r[m+2]-u.hz0)*Math.sin(u.heading))/u.want;u.block+=((G<.45?1:0)-u.block)*.06,u.climb+=((u.block>.35?1:0)-u.climb)*(u.block>.35?.05:.015),u.adv+=(Math.max(0,G)*u.want/a-u.adv)*.08,u.stuck=u.block>.8?u.stuck+a:0,u.stuck>2.5&&(u.bias=i()<.5?-1:1,u.biasT=3,u.stuck=0)}for(let u of n)if(u.held>=0){let m=u.start*3,G=m+3;u.heading=Math.atan2(r[m+2]-r[G+2],r[m]-r[G])}}let le=0;function ve(a){le+=Math.min(a,.1);let A=0;for(;le>=bt&&A<4;)se(bt),le-=bt,A++;return A===4&&(le=0),A}function ye(a,A,u,m,G,O,he=1.25){let Z=null;for(let v=0;v<s;v++){let _=r[v*3]-a,R=r[v*3+1]-A,y=r[v*3+2]-u,x=_*m+R*G+y*O;if(x<=0)continue;let E=_-m*x,P=R-G*x,T=y-O*x,H=l[v]*he,k=E*E+P*P+T*T;if(k>H*H)continue;let Y=x-Math.sqrt(H*H-k)/he;(!Z||Y<Z.t)&&(Z={t:Y,snake:h[v],node:d[v],x:a+m*Y,y:A+G*Y,z:u+O*Y})}return Z}function xe(a,A,u,m,G){let O=n[a];O.held=A,O.pause=0,z.snake=a,z.node=A,z.x=u,z.y=m,z.z=G}function ue(a,A,u){z.x=a,z.y=A,z.z=u}function Ee(){if(z.snake<0)return;let a=n[z.snake];a.held=-1;let A=a.start*3,u=A+3;a.heading=Math.atan2(r[A+2]-r[u+2],r[A]-r[u]),a.pause=.6,a.liftTarget=.5,b(a),z.snake=-1,z.node=-1}function Te(a,A=0,u=0,m=0){L.active=a,L.x=A,L.y=u,L.z=m}function U(){return Array.from(r,a=>Math.round(a*1e3))}function ze(a){if(!a||a.length!==r.length)return!1;for(let A=0;A<r.length;A++)r[A]=a[A]/1e3;c.set(r);for(let A of n){let u=A.start*3,m=u+3;A.heading=Math.atan2(r[u+2]-r[m+2],r[u]-r[m]),A.held=-1,A.pause=0,A.lift=0,A.climb=0,A.block=0,A.stuck=0,b(A)}return!0}function Se(a){let A=Math.round(a/bt);for(let u=0;u<A;u++)se(bt)}function Xe(a){let A=n[a],u=A.start*3;return{x:r[u],y:r[u+1],z:r[u+2]}}function Je(){let a=1/0,A=-1/0,u=0;for(let m=0;m<s;m++)a=Math.min(a,r[m*3+1]),A=Math.max(A,r[m*3+1]),u=Math.max(u,Math.hypot(r[m*3],r[m*3+2]));return{minY:a,maxY:A,maxR:u}}return{snakes:n,pos:r,rad:l,owner:h,index:d,total:s,pointer:L,grab:z,get time(){return Q},step:se,update:ve,warmup:Se,save:U,restore:ze,pick:ye,startGrab:xe,moveGrab:ue,endGrab:Ee,setPointer:Te,headOf:Xe,bounds:Je,radiusAt:M}}var Ft=`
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
`;function $n({shadowSize:e=2048}={}){let t=[-2.4,4.2,1.8],o=[2.2,2,-3.2],i=l=>{let f=Math.hypot(l[0],l[1],l[2]);return[l[0]/f,l[1]/f,l[2]/f]},n=(l,f)=>Fe(l).map(h=>h*f),s=Fe("#0a0908"),r=new nt;return r.ortho(-2.4,2.4,-2.4,2.4,.5,10),r.place(t,[0,0,0]),{uniforms:{uKeyDir:{value:i(t)},uKeyLight:{value:n("#ffe2c0",3.2)},uRimDir:{value:i(o)},uRimLight:{value:n("#bcd2ff",2.8)},uSkyLight:{value:n("#9fb0c8",.42)},uGroundLight:{value:n("#3a2616",.42)},uKeyVP:{value:Me.copy(Me.create(),r.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:r,shadowSize:e,background:s}}var Ko={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},Vo={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},Yo={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},eo={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},oo={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},Xo={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},Jo={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},Zo={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},vn=(e,t,o)=>{let i=Math.min(1,Math.max(0,(o-e)/(t-e)));return i*i*(3-2*i)};function yn(e,t){let o=e.radius,i=e.length,n=e.headLen*o,s=Ko[e.id]??1,r=Vo[e.id]??.74,c=Yo[e.id]??.42,l,f,h,d=t/n;if(d<=1)l=o*(c+(s-c)*Math.pow(vn(0,.82,d),.75)),f=o*(.36+(r-.36)*vn(0,.62,d)),h=.62;else if(d<=1.7){let g=vn(1,1.7,d);l=o*(s+(.86-s)*g),f=o*(r+(.826-r)*g),h=.62+(.86-.62)*g}else{let g=t/i,C=1.7*n/i,N=Math.sin(Math.PI*Math.min(1,Math.max(0,(g-C)/(.8-C))));l=o*(.86+.14*N),f=l*.96,h=.86}let S=t/i;if(S>.76){let g=Math.pow(Math.max(0,(1-S)/.24),.72);l*=Math.max(g,0),f*=Math.max(g,0)}let M=Math.sqrt(Math.min(1,t/(.32*o))),b=Math.sqrt(Math.min(1,(i-t)/(.08*o)));return[l*M*b,f*M*b,h]}var to=`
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
`,$o=`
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
`,er=$o+`
uniform vec3 cameraPosition;
uniform vec4 uCoat;       // roughness, clear coat, its roughness, thin film
out vec4 o;
${Ft}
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
`,tr=`
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth; in vec2 vWH; in vec2 vScale; in float vAngle; in vec2 vTS;
out vec4 o;
void main() { o = vec4(0.0); }
`,no=e=>Fe(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4));function nr(e,t,o){let i=oo[e.id]??30,n={...o.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(eo[e.id]??2.6)/2))},uHeadLen:{value:(eo[e.id]??2.6)*.85},uBelly:{value:no(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(Jo[e.id]??.36)},uEyeTh:{value:Math.asin(Zo[e.id]??.45)},uEyeR:{value:(Xo[e.id]??.2)*e.radius},uIris:{value:no(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=We({vertex:to,fragment:er,uniforms:n}),r=We({vertex:to,fragment:tr,uniforms:n,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:r,uniforms:n}}function or(e,t){let o=e.length,i=e.headLen*e.radius,n=Math.min(o*.3,i*2.2),s=Math.max(26,Math.round(t*.16)),r=[];for(let l=0;l<s;l++){let f=l/s;r.push((f*f*.35+f*.65)*n/o)}let c=t;for(let l=0;l<=c;l++)r.push((n+(o-n)*(l/c))/o);return r}function ro(e,t,o,{quality:i,light:n,limit:s=!0}){let r=o.snakes[t],c=i==="high",l=c?26:18,f=Math.round((r.n-1)*(c?3:2)),h=or(e,f),d=h.length,S=oo[e.id]??30,M=new Float32Array(d*4),b=new Float32Array(d),g=0;for(let y=0;y<d;y++){let x=h[y]*e.length,[E,P,T]=yn(e,x);b[y]=T;let H=.004,[k]=yn(e,Math.min(e.length,x+H));if(y>0){let Y=h[y-1]*e.length,ne=Math.max(.55*e.radius,(E+P)*.5);g+=(x-Y)/(2*Math.PI*ne/S*.84)}M[y*4]=E,M[y*4+1]=P,M[y*4+2]=-(k-E)/H,M[y*4+3]=g}let C=h.findIndex(y=>y*e.length>e.headLen*e.radius),N=d*(l+1),D=new Float32Array(N),X=new Float32Array(N),oe=new Float32Array(N*4),ae=new Float32Array(N*2),F=new Float32Array(N);for(let y=0;y<d;y++)for(let x=0;x<=l;x++){let E=y*(l+1)+x;D[E]=y,X[E]=x/l,oe.set(M.subarray(y*4,y*4+4),E*4),ae[E*2]=h[y],ae[E*2+1]=h[y]*e.length,F[E]=b[y]}let ie=[];for(let y=0;y<d-1;y++)for(let x=0;x<l;x++){let E=y*(l+1)+x,P=E+l+1;ie.push(E,P,E+1,P,P+1,E+1)}let fe=new Ge({attributes:{aRow:{data:D,size:1},aAng:{data:X,size:1},aProf:{data:oe,size:4},aTS:{data:ae,size:2},aBelly:{data:F,size:1}},index:N>65535?new Uint32Array(ie):new Uint16Array(ie)}),ge=new Float32Array(d*5*4),te=new tt({width:d,height:5,data:ge,format:"rgba32f",filter:"nearest"}),{mat:J,depth:B,uniforms:K}=nr(e,t,n);K.uCurve.value=te,K.uRowsTotal.value=g,K.uHeadRows.value=M[Math.max(0,C)*4+3];let $=new Pe(fe,J);$.name="snake-"+e.id;let me=new Pe(fe,B),ce=new Pe(sr(),ar(n,e.tongue));ce.visible=!1,ce.quaternion=De.create();let Ae=new Pe;Ae.add($,ce);let p=new Float32Array(d*3),L=new Float32Array(d*3),z=new Float32Array(d*3),Q=new Float32Array(d*3),re=0,de=new Float32Array(d*3),se=new Float32Array(d*3),le=!1,ve=[0,0,0],ye=[0,0,0],xe=new Float32Array(r.n*3),ue=new Float32Array(r.n*3),Ee=Math.round(Math.min(10,Math.max(2,(e.radius/r.spacing)**2*1.2)));function Te(){let y=r.n,x=o.pos;for(let E=0;E<y;E++)for(let P=0;P<3;P++)xe[E*3+P]=x[(r.start+E)*3+P];for(let E=0;E<Ee;E++){for(let P=0;P<y;P++)for(let T=0;T<3;T++){let H=xe[Math.max(0,P-1)*3+T],k=xe[P*3+T],Y=xe[Math.min(y-1,P+1)*3+T];ue[P*3+T]=P<=r.nHead||P===y-1?k:(H+2*k+Y)*.25}xe.set(ue)}}let U=new Float32Array(r.n*3),ze=new Float32Array(r.n),Se=new Float32Array(r.n),Xe=!1;for(let y=0;y<r.n;y++){let x=e.radius*.6;for(let P=-1;P<=1;P++)x=Math.max(x,yn(e,Math.min(e.length,Math.max(0,(y+P)*r.spacing)))[0]);let E=Math.min(.9,r.spacing/(1.9*x));ze[y]=r.spacing*Math.sin(E/2),Se[y]=r.spacing/E}let Je=[2,3,5,8],a=Je.map(y=>{let x=new Float32Array(r.n);for(let E=0;E<r.n;E++){let P=Math.max(Se[E],Se[Math.min(r.n-1,E+y)]);x[E]=2*P*Math.sin(Math.min(Math.PI/2,y*r.spacing/(2*P)))*.985}return x});function A(y,x,E,P){let T=(P??Math.min(y-1,x+Math.max(2,Math.round(x*.6))))*3,H=U[0]-U[T],k=U[1]-U[T+1],Y=U[2]-U[T+2],ne=Math.hypot(H,k,Y)||1;H/=ne,k/=ne,Y/=ne;for(let j=1;j<=x;j++)U[j*3]=U[0]-H*j*E,U[j*3+1]=U[1]-k*j*E,U[j*3+2]=U[2]-Y*j*E}function u(y){let x=r.n,E=Math.min(x-3,r.nHead),P=r.spacing;for(let T=0;T<y;T++){A(x,E,P);for(let H=Je.length-1;H>=0;H--){let k=Je[H],Y=a[H];for(let ne=Math.max(0,E-k+1);ne<x-k;ne++){let j=ne*3,w=j+k*3,V=U[w]-U[j],W=U[w+1]-U[j+1],I=U[w+2]-U[j+2],ee=Math.hypot(V,W,I);if(ee>=Y[ne])continue;ee<1e-7&&(V=U[j]-U[Math.max(0,j-3)],W=U[j+1]-U[Math.max(1,j-2)],I=U[j+2]-U[Math.max(2,j-1)],ee=Math.hypot(V,W,I)||1);let pe=(Y[ne]-ee)/ee,be=ne<=E?0:.5,_e=1-be;U[j]-=V*pe*be,U[j+1]-=W*pe*be,U[j+2]-=I*pe*be,U[w]+=V*pe*_e,U[w+1]+=W*pe*_e,U[w+2]+=I*pe*_e}}for(let H=E;H<x-1;H++){let k=T&1?x-1-H+E:H;if(k<E||k>x-2)continue;let Y=(k-1)*3,ne=k*3,j=(k+1)*3,w=U[ne]-(U[Y]+U[j])*.5,V=U[ne+1]-(U[Y+1]+U[j+1])*.5,W=U[ne+2]-(U[Y+2]+U[j+2])*.5,I=Math.hypot(w,V,W);if(I<=ze[k]||I<1e-9)continue;let ee=(I-ze[k])/I,pe=.25,be=.5,_e=.25;k===E?(pe=0,be=0,_e=1.6):k===E+1&&(pe=0,be=.6,_e=.4),U[ne]-=w*ee*be,U[ne+1]-=V*ee*be,U[ne+2]-=W*ee*be,U[Y]+=w*ee*pe,U[Y+1]+=V*ee*pe,U[Y+2]+=W*ee*pe,U[j]+=w*ee*_e,U[j+1]+=V*ee*_e,U[j+2]+=W*ee*_e}for(let H=E;H<x-1;H++){let k=H*3,Y=k+3,ne=U[Y]-U[k],j=U[Y+1]-U[k+1],w=U[Y+2]-U[k+2],V=Math.hypot(ne,j,w)||1e-9,W=(V-P)/V,I=H===E?0:.5,ee=1-I;U[k]+=ne*W*I,U[k+1]+=j*W*I,U[k+2]+=w*W*I,U[Y]-=ne*W*ee,U[Y+1]-=j*W*ee,U[Y+2]-=w*W*ee}}}let m=new Float32Array(r.n*3);function G(y){let x=r.n;if(!Xe){U.set(xe),u(120),m.set(U),Xe=!0;return}U[0]=xe[0],U[1]=xe[1],U[2]=xe[2];for(let P=3;P<x*3;P++)U[P]+=(xe[P]-U[P])*.4;u(8);let E=(r.held>=0?4:1.3)*y;for(let P=0;P<x*3;P+=3){let T=U[P]-m[P],H=U[P+1]-m[P+1],k=U[P+2]-m[P+2],Y=Math.hypot(T,H,k);if(Y>E){let ne=E/Y;U[P]=m[P]+T*ne,U[P+1]=m[P+1]+H*ne,U[P+2]=m[P+2]+k*ne}}{let P=Math.min(x-3,r.nHead);A(x,P,r.spacing,P)}m.set(U)}function O(y,x,E){let P=r.n,T=U,H=0,k=Math.min(P-2,Math.max(0,Math.floor(y))),Y=Math.min(1,Math.max(0,y-k)),ne=Math.max(0,k-1),j=Math.min(P-1,k+1),w=Math.min(P-1,k+2),V=Y*Y,W=V*Y;for(let I=0;I<3;I++){let ee=T[(H+ne)*3+I],pe=T[(H+k)*3+I],be=T[(H+j)*3+I],_e=T[(H+w)*3+I];x[E+I]=.5*(2*pe+(-ee+be)*Y+(2*ee-5*pe+4*be-_e)*V+(-ee+3*pe-3*be+_e)*W)}}function he(y){let x=r.n;Te();let E=Math.min(.05,Math.max(1/120,y-re||1/60));re=y,s?G(E):U.set(xe);for(let w=0;w<d;w++)O(h[w]*(x-1),p,w*3);for(let w=0;w<d;w++){let V=Math.max(0,w-1),W=Math.min(d-1,w+1),I=p[W*3]-p[V*3],ee=p[W*3+1]-p[V*3+1],pe=p[W*3+2]-p[V*3+2],be=Math.hypot(I,ee,pe)||1;Q[w*3]=I/be,Q[w*3+1]=ee/be,Q[w*3+2]=pe/be}let P=!le,T=0,H=1,k=0;for(let w=0;w<d;w++){let V=Q[w*3],W=Q[w*3+1],I=Q[w*3+2];w===0&&!P&&(T=de[0],H=de[1],k=de[2]);let ee=T*V+H*W+k*I;T-=V*ee,H-=W*ee,k-=I*ee;let pe=Math.hypot(T,H,k);if(pe<1e-4){let Oe=Math.abs(V)<.9?1:0,Ve=Oe?0:1;T=Ve*I-0,H=0*V-Oe*I,k=Oe*W-Ve*V,pe=Math.hypot(T,H,k)||1}T/=pe,H/=pe,k/=pe,!P&&w>0&&Y(V,W,I,de[w*3],de[w*3+1],de[w*3+2],.5,3.2);let be=-V*W,_e=1-W*W,He=-I*W,Ue=Math.hypot(be,_e,He);if(Ue>.15){let Oe=(P&&w===0?1:w===0?.06:.22)*Math.min(1,Ue*Ue*1.4);Y(V,W,I,be/Ue,_e/Ue,He/Ue,Oe,P&&w===0?3.2:.3)}z[w*3]=T,z[w*3+1]=H,z[w*3+2]=k,L[w*3]=W*k-I*H,L[w*3+1]=I*T-V*k,L[w*3+2]=V*H-W*T}de.set(z),le=!0;function Y(w,V,W,I,ee,pe,be,_e){let He=I*w+ee*V+pe*W;I-=w*He,ee-=V*He,pe-=W*He;let Ue=Math.hypot(I,ee,pe);if(Ue<1e-4)return;I/=Ue,ee/=Ue,pe/=Ue;let Oe=H*pe-k*ee,Ve=k*I-T*pe,Ie=T*ee-H*I,q=Math.atan2(Oe*w+Ve*V+Ie*W,T*I+H*ee+k*pe),we=Math.max(-_e,Math.min(_e,q*be)),Ce=Math.cos(we),it=Math.sin(we),Qt=V*k-W*H,At=W*T-w*k,Wt=w*H-V*T,ft=T*Ce+Qt*it,at=H*Ce+At*it,dt=k*Ce+Wt*it,wt=Math.hypot(ft,at,dt)||1;T=ft/wt,H=at/wt,k=dt/wt}for(let w=0;w<d;w++){ge[w*4]=p[w*3],ge[w*4+1]=p[w*3+1],ge[w*4+2]=p[w*3+2];let V=(d+w)*4,W=(2*d+w)*4,I=(3*d+w)*4;ge[V]=L[w*3],ge[V+1]=L[w*3+1],ge[V+2]=L[w*3+2],ge[W]=z[w*3],ge[W+1]=z[w*3+1],ge[W+2]=z[w*3+2],ge[I]=Q[w*3],ge[I+1]=Q[w*3+1],ge[I+2]=Q[w*3+2]}for(let w=0;w<d;w++){let V=Math.max(0,w-1),W=Math.min(d-1,w+1),I=Math.hypot(p[W*3]-p[V*3],p[W*3+1]-p[V*3+1],p[W*3+2]-p[V*3+2])||1;se[w*3]=(Q[W*3]-Q[V*3])/I,se[w*3+1]=(Q[W*3+1]-Q[V*3+1])/I,se[w*3+2]=(Q[W*3+2]-Q[V*3+2])/I}for(let w=0;w<3;w++){let V=se[0],W=se[1],I=se[2];for(let ee=1;ee<d-1;ee++){let pe=se[ee*3],be=se[ee*3+1],_e=se[ee*3+2];se[ee*3]=(V+2*pe+se[ee*3+3])*.25,se[ee*3+1]=(W+2*be+se[ee*3+4])*.25,se[ee*3+2]=(I+2*_e+se[ee*3+5])*.25,V=pe,W=be,I=_e}}for(let w=0;w<d;w++){let V=(4*d+w)*4;ge[V]=se[w*3],ge[V+1]=se[w*3+1],ge[V+2]=se[w*3+2]}te.touch(),K.uBreath.value=1+.02*Math.sin(y*(1.1+t*.07)+t);let ne=r.flick,j=ne>0?Math.sin(Math.PI*Math.min(1,(1-ne)*1.15)):0;if(ce.visible=j>.03,ce.visible){let w=v(.1*e.radius/e.length),V=Math.sin(y*34+t)*.3*j;for(let I=0;I<3;I++)ye[I]=w.dr[I],ve[I]=-w.t[I]+w.dr[I]*(-.18+V);De.look(ce.quaternion,ve,ye);for(let I=0;I<3;I++)ce.position[I]=w.p[I]-w.dr[I]*e.radius*.07;let W=e.radius*1.25;ce.scale[0]=W*(.55+.45*j),ce.scale[1]=W,ce.scale[2]=e.radius*1.5*j}}let Z={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function v(y){let x=0,E=d-1;for(;E-x>1;){let T=x+E>>1;h[T]<=y?x=T:E=T}let P=h[E]>h[x]?Math.min(1,Math.max(0,(y-h[x])/(h[E]-h[x]))):0;for(let T=0;T<3;T++)Z.p[T]=p[x*3+T]+(p[E*3+T]-p[x*3+T])*P,Z.sd[T]=L[x*3+T]+(L[E*3+T]-L[x*3+T])*P,Z.dr[T]=z[x*3+T]+(z[E*3+T]-z[x*3+T])*P,Z.t[T]=Q[x*3+T]+(Q[E*3+T]-Q[x*3+T])*P;return Z}function _(){let y=v(e.headLen*e.radius*.45/e.length);return{x:y.p[0]+y.dr[0]*e.radius*.3,y:y.p[1]+y.dr[1]*e.radius*.3,z:y.p[2]+y.dr[2]*e.radius*.3}}function R(){fe.dispose(),te.dispose(),ce.geometry.dispose()}return{sp:e,k:t,group:Ae,mesh:$,shadow:me,update:he,headPoint:_,frameAt:v,dispose:R,rows:d,verts:N,chain:U}}var rr=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(modelMatrix);
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,ir=`
in vec3 vW; in vec3 vN; in float vDepth; out vec4 o;
uniform vec3 cameraPosition; uniform vec3 uColor;
${Ft}
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  Surface s = plain(uColor, 0.4, N);
  s.coat = 0.5;
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), 1.0), vDepth), 1.0);
}
`;function ar(e,t){return We({vertex:rr,fragment:ir,uniforms:{...e.uniforms,uColor:{value:Fe(t)}},cull:"none"})}function sr(){let o=[],i=[];for(let s of[1,-1]){let r=o.length/3;for(let c=0;c<=14;c++){let l=c/14,f=Math.pow(Math.max(0,(l-.58)/.42),1.3),h=-.05*Math.sin(Math.PI*l)+.07*f,d=s*(.012+.16*f),S=.05*(1-.9*l*l);for(let M=0;M<5;M++){let b=M/5*Math.PI*2;o.push(d-Math.cos(b)*S,h+Math.sin(b)*S*.55,l)}}for(let c=0;c<14;c++)for(let l=0;l<5;l++){let f=r+c*5+l,h=r+c*5+(l+1)%5,d=f+5,S=h+5;i.push(f,d,h,h,d,S)}}let n=new Float32Array(o.length);for(let s=0;s<i.length;s+=3){let r=i[s]*3,c=i[s+1]*3,l=i[s+2]*3,f=o[c]-o[r],h=o[c+1]-o[r+1],d=o[c+2]-o[r+2],S=o[l]-o[r],M=o[l+1]-o[r+1],b=o[l+2]-o[r+2],g=h*b-d*M,C=d*S-f*b,N=f*M-h*S;for(let D of[r,c,l])n[D]+=g,n[D+1]+=C,n[D+2]+=N}for(let s=0;s<n.length;s+=3){let r=Math.hypot(n[s],n[s+1],n[s+2])||1;n[s]/=r,n[s+1]/=r,n[s+2]/=r}return new Ge({attributes:{position:{data:new Float32Array(o)},normal:{data:n}},index:new Uint16Array(i)})}function io(e,t,{repeat:o=!1}={}){let i=document.createElement("canvas");i.width=i.height=e;let n=i.getContext("2d",{willReadFrequently:!0});t(n,e);let s=n.getImageData(0,0,e,e).data;return new tt({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:o?"repeat":"clamp",mipmap:!0})}function cr(e){return io(512,(t,o)=>{t.fillStyle="#16110d",t.fillRect(0,0,o,o);for(let i=0;i<7e3;i++){let n=e()*o,s=e()*o,r=.8+e()*3.2,c=8+e()*16;t.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${c}%)`,t.globalAlpha=.3+e()*.5,t.beginPath(),t.ellipse(n,s,r,r*(.4+e()*.6),e()*3.14,0,6.283),t.fill()}t.globalAlpha=1},{repeat:!0})}function lr(){let e=Gt(11);return io(256,(t,o)=>{t.clearRect(0,0,o,o);let i=t.createLinearGradient(0,0,o,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),t.fillStyle=i,t.beginPath(),t.moveTo(8,o/2),t.bezierCurveTo(o*.3,o*.02,o*.75,o*.08,o-6,o/2),t.bezierCurveTo(o*.75,o*.92,o*.3,o*.98,8,o/2),t.fill(),t.strokeStyle="rgba(80,55,35,0.55)",t.lineWidth=3,t.beginPath(),t.moveTo(8,o/2),t.lineTo(o-10,o/2),t.stroke(),t.lineWidth=1.4;for(let n=1;n<9;n++){let s=n/9*o*.9;t.beginPath(),t.moveTo(s,o/2),t.quadraticCurveTo(s+18,o/2-30,s+34,o*.2+n*2),t.stroke(),t.beginPath(),t.moveTo(s,o/2),t.quadraticCurveTo(s+18,o/2+30,s+34,o*.8-n*2),t.stroke()}for(let n=0;n<400;n++)t.fillStyle=`rgba(60,40,25,${e()*.25})`,t.fillRect(e()*o,e()*o,2,2)})}var ur=`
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
`,fr=`
in vec3 vW; in vec3 vN; in vec3 vO; in vec3 vTint; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform float uRough; uniform sampler2D tMap;
${Ft}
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
`,dr=(e,t,o)=>{let i=n=>{let s=(n+e*12)%12,r=t*Math.min(o,1-o);return o-r*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function ao(e,{quality:t,seed:o=3}){let i=Gt(o),n=t==="high",s=new Pe,r=(B,K={},$={})=>We({vertex:ur,fragment:fr,defines:K,uniforms:{...e.uniforms,uColor:{value:Fe(B.color??"#ffffff")},uRough:{value:B.roughness??1},tMap:{value:B.map??null}},...$}),c=n?160:96,l=c+1,f=12/c,h=new Float32Array(l*l*3),d=new Float32Array(l*l*3),S=(B,K)=>Ke(B,K)+Math.sin(B*7.1+K*3.3)*.006+Math.sin(B*17.3-K*13.1)*.003-.004;for(let B=0;B<l;B++)for(let K=0;K<l;K++){let $=(B*l+K)*3,me=(K/c-.5)*12,ce=(B/c-.5)*12;h[$]=me,h[$+1]=S(me,ce),h[$+2]=ce;let Ae=(S(me-f,ce)-S(me+f,ce))/(2*f),p=(S(me,ce-f)-S(me,ce+f))/(2*f),L=Math.hypot(Ae,1,p);d[$]=Ae/L,d[$+1]=1/L,d[$+2]=p/L}let M=new Uint32Array(c*c*6);for(let B=0,K=0;B<c;B++)for(let $=0;$<c;$++){let me=B*l+$,ce=me+1,Ae=me+l,p=Ae+1;M[K++]=me,M[K++]=Ae,M[K++]=ce,M[K++]=ce,M[K++]=Ae,M[K++]=p}let b=cr(i);s.add(new Pe(new Ge({attributes:{position:{data:h},normal:{data:d}},index:M}),r({map:b,roughness:.96,color:"#b8a898"},{SOIL:1})));let g=Me.create(),C=De.create(),N=De.create(),D=[1,0,0],X=[0,1,0],oe=[0,0,1],ae=(B,K,$)=>(De.fromAxisAngle(C,D,B),De.multiply(C,C,De.fromAxisAngle(N,X,K)),De.multiply(C,C,De.fromAxisAngle(N,oe,$)));function F(B,K,$,me,ce,Ae){let p=new Float32Array(me*16),L=Ae?new Float32Array(me*3):null;for(let Q=0;Q<me;Q++){let re=ce(Q);p.set(Me.compose(g,re.at,ae(re.turn[0],re.turn[1],re.turn[2]),re.size),Q*16),L&&L.set(re.tint,Q*3)}let z={position:{data:new Float32Array(B)},normal:{data:on(B,K)},instanceMatrix:{data:p,size:16,instanced:!0}};L&&(z.instanceColor={data:L,size:3,instanced:!0}),s.add(new Pe(new Ge({attributes:z,instances:me}),$))}let ie=[],fe=8,ge=2,te=(B,K)=>{let $=B/fe-.5,me=(K/ge-.5)*.5;return[$,-Math.abs(me)*.35+$*$*.18,me]};for(let B=0;B<ge;B++)for(let K=0;K<fe;K++){let $=te(K,B),me=te(K+1,B),ce=te(K+1,B+1),Ae=te(K,B+1);ie.push(...$,...ce,...me,...$,...Ae,...ce)}let J=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return F(ie,180,r({map:lr(),roughness:.85},{LEAF:1},{cull:"none"}),n?340:180,()=>{let B=.3+Math.pow(i(),.8)*3.8,K=i()*Math.PI*2,$=Math.cos(K)*B,me=Math.sin(K)*B,ce=.14+i()*.22,Ae=[$,Ke($,me)+.008+i()*.02,me],p=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],L=[ce,ce,ce*(.8+i()*.4)],z=Fe(J[Math.floor(i()*J.length)]),Q=.6+i()*.5;return{at:Ae,turn:p,size:L,tint:[z[0]*Q,z[1]*Q,z[2]*Q]}},!0),F(nn(en(.018,1,6,{top:.012}),Math.PI/2),70,r({color:"#3b2a1e",roughness:.9}),n?60:30,()=>{let B=.8+i()*3.4,K=i()*Math.PI*2,$=Math.cos(K)*B,me=Math.sin(K)*B,ce=.25+i()*.7,Ae=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[$,Ke($,me)+.012,me],turn:Ae,size:[ce,.7+i()*.8,.7+i()*.8]}},!1),F(tn(1,2),180,r({color:"#6d655c",roughness:.7}),36,()=>{let B=1.6+i()*2.8,K=i()*Math.PI*2,$=Math.cos(K)*B,me=Math.sin(K)*B,ce=.03+i()*.07,Ae=[i()*3,i()*3,i()*3],p=[ce*(1+i()*.6),ce*.6,ce];return{at:[$,Ke($,me)+ce*.3,me],turn:Ae,size:p,tint:dr(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density(B){e.uniforms.uFog.value[3]=B}}}}var zt={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function hr(e){let t=atob(e),o=new Uint8Array(t.length);for(let i=0;i<t.length;i++)o[i]=t.charCodeAt(i);return new Int16Array(o.buffer)}function so({species:e,quality:t,seed:o=zt?.seed??7,warmSeconds:i=9}){let n=Zn(e,{seed:o}),s=!1;try{s=!!zt&&zt.counts.join()===n.snakes.map(D=>D.n).join()&&n.restore(hr(zt.q))}catch{s=!1}let r=$n({shadowSize:t==="high"?2048:1024}),c=ao(r,{quality:t}),l=e.map((D,X)=>ro(D,X,n,{quality:t,light:r})),f=new Pe;f.add(c.root);for(let D of l)f.add(D.group);let h=new Pe;for(let D of l)h.add(D.shadow);let d=s?40:Math.round(i*60),S=0;function M(D=12){let X=performance.now();for(;S<d&&performance.now()-X<D;)n.step(),S++;return S/d}let b=0,g=e.map((D,X)=>n.headOf(X));function C(D,X){n.update(D);for(let ae of l)ae.update(X);let oe=0;e.forEach((ae,F)=>{let ie=n.headOf(F);oe+=Math.hypot(ie.x-g[F].x,ie.y-g[F].y,ie.z-g[F].z),g[F]=ie}),b+=(Math.min(1,oe/Math.max(D,.001)/1.4)-b)*Math.min(1,D*3)}function N(){return e.map((D,X)=>{let oe=n.headOf(X),ae=n.snakes[X];return{id:D.id,x:Math.round(oe.x*100)/100,y:Math.round(oe.y*100)/100,z:Math.round(oe.z*100)/100,state:ae.held>=0?"held":ae.pause>0?"resting":ae.curious>.2?"curious":"crawling"}})}return{sim:n,world:c,bodies:l,root:f,shadows:h,light:r,grown:s,get warm(){return S>=d},get activity(){return b},warmSlice:M,update:C,snapshot:N}}var pr=`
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
`,mr=`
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
`,gr=`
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
`;function co({quality:e,nest:t}){let o=e==="high";return function({renderer:n,scene:s,camera:r}){let c=t.light,l=c.background,f=n.target(c.shadowSize,c.shadowSize,{depth:"shadow"});c.uniforms.tKeyShadow.value=f.depthTexture,c.uniforms.uKeyShadow.value[2]=1;let h={uFocus:{value:2},uAperture:{value:o?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:o?1:0}},d=new tt({width:1,height:1,data:new Uint8Array([255,255,255,255])}),S=Ct(pr,{tDepth:{value:null},uProjInv:{value:r.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),M=Ct(mr,{tColor:{value:null},tDepth:{value:null},tAO:{value:d},uTexel:{value:[0,0]},...h},{defines:{TAPS:o?96:56}}),b=Ct(gr,{tColor:{value:null},tDepth:{value:null},tAO:{value:d},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...h}),g=null,C=null,N=null,D=1,X=1,oe=1;function ae(){g?.dispose(),C?.dispose(),N?.dispose(),C=null;let F=Math.max(1,Math.round(D*oe)),ie=Math.max(1,Math.round(X*oe));g=n.target(F,ie,{depth:"texture",samples:4}),N=n.target(Math.ceil(F/2),Math.ceil(ie/2));for(let fe of[M,b])fe.uniforms.tColor.value=g.texture,fe.uniforms.tDepth.value=g.depthTexture;M.uniforms.uTexel.value=[1/F,1/ie],b.uniforms.tDof.value=N.texture,h.uMaxR.value=(o?24:16)*Math.max(.6,ie/900),o&&(C=n.target(Math.ceil(F/2),Math.ceil(ie/2),{format:"rgba8"}),S.uniforms.tDepth.value=g.depthTexture,M.uniforms.tAO.value=C.texture,b.uniforms.tAO.value=C.texture)}return{uniforms:h,render(F){g||ae(),b.uniforms.uTime.value+=F||.016,h.uNear.value=r.near,h.uFar.value=r.far,n.setTarget(f),n.clear(0,0,0,0),n.render(t.shadows,c.shadowCamera),n.setTarget(g),n.clear(l[0],l[1],l[2],1),n.render(s,r),C&&(S.uniforms.uProjY.value=r.projection[5],S.render(n,C)),M.render(n,N),b.render(n,null)},setPixelRatio(F){oe=F,g&&ae()},setSize(F,ie){D=F,X=ie,ae()},dispose(){g?.dispose(),C?.dispose(),N?.dispose(),f.dispose(),d.dispose()}}}}var Be=class{constructor(t=0,o=0,i=0){this.x=t,this.y=o,this.z=i}set(t,o,i){return this.x=t,this.y=o,this.z=i,this}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}times(t){return this.x*=t,this.y*=t,this.z*=t,this}lerp(t,o){return this.x+=(t.x-this.x)*o,this.y+=(t.y-this.y)*o,this.z+=(t.z-this.z)*o,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(t){return Math.hypot(this.x-t.x,this.y-t.y,this.z-t.z)}},jt=(e,t,o)=>e<t?t:e>o?o:e;function lo({nest:e,camera:t,canvas:o,fog:i,lens:n,onHero:s,onGrab:r,onFirstTouch:c}){let{sim:l,bodies:f}=e,h=new Be(t.position[0],t.position[1],t.position[2]),d=()=>new Be(-t.world[8],-t.world[9],-t.world[10]),S=new Be(0,.25,0),M=new Be,b=new Be(0,.25,0),g={r:2.2,theta:.6,phi:.95},C={r:1.5,theta:.6,phi:.95},N="cinematic",D=0,X=0,oe=0,ae=!1,F=!0,ie=0,fe={x:0,y:.3,z:0,r:1.4,set:!1};function ge(v){let _=0,R=0,y=0,x=l.pos,E=l.total;for(let k=0;k<E;k++)_+=x[k*3],R+=x[k*3+1],y+=x[k*3+2];_/=E,R/=E,y/=E;let P=0;for(let k=0;k<E;k++){let Y=x[k*3]-_,ne=x[k*3+1]-R,j=x[k*3+2]-y,w=Y*Y+ne*ne+j*j;w>P&&(P=w)}let T=Math.sqrt(P)+.16,H=fe.set?1-Math.exp(-v*1.5):1;fe.x+=(_-fe.x)*H,fe.y+=(R-fe.y)*H,fe.z+=(y-fe.z)*H,fe.r+=(T-fe.r)*H,fe.set=!0}function te(){let v=t.fov*Math.PI/360,_=Math.atan(Math.tan(v)*(o.clientWidth/Math.max(1,o.clientHeight)));return fe.r/Math.sin(Math.min(v,_))*.88}function J(v="user"){F=!0,X=0,ae=!1,K="knot",N==="free"&&(C.r=te(),C.phi=.84),s?.(-1,v)}let B=2,K="knot",$=!0,me=!1,ce=new Map,Ae=null,p=0,L=0,z={n:new Be(0,0,1),p:new Be},Q=new Be,re={origin:new Be,direction:new Be};function de(v){let _=o.getBoundingClientRect(),R=t.ray((v.clientX-_.left)/_.width*2-1,-((v.clientY-_.top)/_.height)*2+1);return re.origin.set(R.origin[0],R.origin[1],R.origin[2]),re.direction.set(R.direction[0],R.direction[1],R.direction[2]),re}function se(v,_){let R=v.direction.dot(z.n);if(Math.abs(R)<1e-9)return null;let y=((z.p.x-v.origin.x)*z.n.x+(z.p.y-v.origin.y)*z.n.y+(z.p.z-v.origin.z)*z.n.z)/R;return y<0?null:_.set(v.origin.x+v.direction.x*y,v.origin.y+v.direction.y*y,v.origin.z+v.direction.z*y)}function le(v){let _=de(v);return l.pick(_.origin.x,_.origin.y,_.origin.z,_.direction.x,_.direction.y,_.direction.z)}function ve(v){let _=de(v);for(let R=.05;R<30;R+=.02){let y=_.origin.x+_.direction.x*R,x=_.origin.y+_.direction.y*R,E=_.origin.z+_.direction.z*R;if(x<=Ke(y,E)+.02)return new Be(y,x,E)}return null}function ye(){oe=0,me||(me=!0,c?.())}function xe(v,_="user"){let R=F;D=(v+f.length)%f.length,F=!1,X=0,ae=!0,K="hero",R&&N==="free"&&(C.r=Math.min(C.r,1.5)),s?.(D,_)}function ue(){let v=f[D],_=v.sp,R=v.frameAt(_.headLen*_.radius*.45/_.length),y=l.headOf(D),x=Math.hypot(y.x,y.z)||1,E=(R.sd[0]*y.x+R.sd[2]*y.z)/x>=0?1:-1,P=R.sd[0]*E*.8+R.dr[0]*.75-R.t[0]*.2,T=R.sd[1]*E*.8+R.dr[1]*.75-R.t[1]*.2,H=R.sd[2]*E*.8+R.dr[2]*.75-R.t[2]*.2;T=Math.max(T,.4);let k=Math.hypot(P,T,H)||1;return{theta:Math.atan2(H/k,P/k),phi:Math.acos(T/k)}}function Ee(){let v=(D+1)%f.length,_=-1e9;for(let R=0;R<f.length;R++){if(R===D)continue;let y=l.headOf(R),x=0;for(let P=0;P<l.total;P++){if(l.owner[P]===R)continue;let T=l.pos[P*3]-y.x,H=l.pos[P*3+2]-y.z;T*T+H*H<.03&&l.pos[P*3+1]>y.y+.02&&x++}let E=y.y*2+Math.hypot(y.x,y.z)*.4-x*.6+Math.random()*.3+(R===(D+1)%f.length?.15:0);E>_&&(_=E,v=R)}return v}function Te(v){if(o.setPointerCapture?.(v.pointerId),ce.set(v.pointerId,{x:v.clientX,y:v.clientY}),ye(),ce.size===2){Ae?.kind==="grab"&&(l.endGrab(),r?.(-1));let[R,y]=[...ce.values()];p=Math.hypot(R.x-y.x,R.y-y.y),L=C.r,Ae={kind:"pinch"};return}let _=le(v);_?(N="free",z.n.copy(d()).times(-1),z.p.set(_.x,_.y,_.z),l.startGrab(_.snake,_.node,_.x,_.y,_.z),Ae={kind:"grab",x:v.clientX,y:v.clientY,t:performance.now(),moved:0,snake:_.snake,point:_},r?.(_.snake)):Ae={kind:"orbit",x:v.clientX,y:v.clientY,t:performance.now(),moved:0}}function U(v){let _=ce.get(v.pointerId);if(v.pointerType==="mouse"&&!Ae){let x=ve(v);x&&l.setPointer(!0,x.x,x.y,x.z)}if(!_)return;let R=v.clientX-_.x,y=v.clientY-_.y;if(_.x=v.clientX,_.y=v.clientY,!!Ae){if(ye(),Ae.kind==="pinch"&&ce.size>=2){let[x,E]=[...ce.values()],P=Math.hypot(x.x-E.x,x.y-E.y);C.r=jt(L*(p/Math.max(P,1)),.75,8),N="free";return}if(Ae.moved+=Math.abs(R)+Math.abs(y),Ae.kind==="grab"){let x=de(v);if(se(x,Q)){let E=Ke(Q.x,Q.z)+.05;l.moveGrab(Q.x,Math.max(Q.y,E),Q.z),l.setPointer(!0,Q.x,Q.y,Q.z)}}else if(Ae.kind==="orbit"&&Ae.moved>4){N="free",F||(ae=!1),C.theta-=R*.0062,C.phi=jt(C.phi-y*.0048,.28,1.38);let x=ve(v);x&&l.setPointer(!0,x.x,x.y,x.z)}}}function ze(v){if(ce.delete(v.pointerId),!Ae)return;let _=performance.now()-(Ae.t??0)<320&&(Ae.moved??0)<8;if(Ae.kind==="grab")l.endGrab(),r?.(-1),_&&(N="free",xe(Ae.snake,"tap"));else if(Ae.kind==="orbit"&&_){let R=ve(v);R&&!F&&(b.copy(R),K="point",ae=!1,N="free")}ce.size===0&&(Ae=null,v.pointerType!=="mouse"&&l.setPointer(!1))}function Se(v){v.preventDefault(),ye(),N="free",C.r=jt(C.r*Math.exp(v.deltaY*.0012),.75,8)}function Xe(){Ae||l.setPointer(!1)}o.style.touchAction="none",o.addEventListener("pointerdown",Te),o.addEventListener("pointermove",U),o.addEventListener("pointerup",ze),o.addEventListener("pointercancel",ze),o.addEventListener("pointerleave",Xe),o.addEventListener("wheel",Se,{passive:!1});let Je=new Be,a=new Be,A=()=>o.clientHeight>o.clientWidth*1.15,u=0,m=!0,G=!1;function O(v){let _=h.x,R=h.y,y=h.z,x=v.x-_,E=v.y-R,P=v.z-y,T=x*x+E*E+P*P;if(T<1e-6)return!1;for(let H=0;H<l.total;H++){if(l.owner[H]===D&&l.index[H]<14)continue;let k=l.pos[H*3]-_,Y=l.pos[H*3+1]-R,ne=l.pos[H*3+2]-y,j=(k*x+Y*E+ne*P)/T;if(j<=.04||j>=.9)continue;let w=k-x*j,V=Y-E*j,W=ne-P*j,I=l.rad[H]*.9;if(w*w+V*V+W*W<I*I)return!0}return!1}function he(v,_){oe+=v,N==="free"&&$&&oe>16&&!Ae&&(N="cinematic",F||(ae=!0,K="hero"));let R=o.clientWidth/Math.max(1,o.clientHeight),y=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(R,.2))*180/Math.PI);if(Math.abs(t.fov-y)>.05&&t.perspective(y),ge(v),N==="cinematic"&&F)X+=v,X>(ie===0?10:7)&&(ie=1,xe(Ee(),"auto")),C.theta+=v*.09,C.r=te(),C.phi=.84+.05*Math.sin(_*.11);else if(N==="cinematic"){X+=v,X>11&&(++ie%4===0?J("auto"):xe(Ee(),"auto"));let j=ue(),w=.3*Math.sin(_*.05+D),V=j.theta+w-C.theta;V=Math.atan2(Math.sin(V),Math.cos(V)),C.theta+=V*Math.min(1,v*.5),C.r=1.05+.25*Math.sin(_*.13),C.phi=Math.min(1.2,Math.max(.55,j.phi))+.08*Math.sin(_*.09)}let x=f[D].headPoint();if(m&&F)S.set(fe.x,fe.y,fe.z),M.copy(S),g.r=C.r=te(),g.phi=C.phi=.84,g.theta=C.theta=.9;else if(m){S.copy(x),M.copy(x);let j=ue();C.theta=g.theta=j.theta,g.r=C.r=1.15,g.phi=C.phi=Math.min(1.2,Math.max(.55,j.phi))}F?M.set(fe.x,fe.y,fe.z):ae&&N==="free"&&g.r>2.2?M.set(0,.3,0).lerp(x,jt((3.2-g.r)/1,0,1)):ae?M.copy(x):N==="free"&&K==="point"?M.lerp(b,Math.min(1,v*.8)):M.copy(S);let E=G?1:1-Math.exp(-v*(N==="cinematic"?1.4:2.6)),P=G?1:1-Math.exp(-v*2.2);if(G&&!F&&N==="cinematic"){let j=ue();C.theta=j.theta,C.phi=Math.min(1.2,Math.max(.55,j.phi)),C.r=1.15}if(S.lerp(M,E),g.r+=(C.r-g.r)*P,g.phi+=(C.phi-g.phi)*P,g.theta+=(C.theta-g.theta)*P,m&&F&&(B=g.r,m=!1),m){for(let j=0;j<14;j++){let w=Math.max(.22,g.phi+u);if(h.set(S.x+g.r*Math.sin(w)*Math.cos(g.theta),S.y+g.r*Math.cos(w),S.z+g.r*Math.sin(w)*Math.sin(g.theta)),!O(x))break;u=Math.max(-.62,u-.05)}B=h.distanceTo(x),m=!1}if(F)u+=(0-u)*Math.min(1,v*2);else if(N==="cinematic"||ae&&!Ae){let j=O(x);u+=j?-v*(N==="cinematic"?.55:.3):v*.12,u=Math.max(-.62,Math.min(0,u))}else u+=(0-u)*Math.min(1,v);let T=Math.max(.22,g.phi+u);h.set(S.x+g.r*Math.sin(T)*Math.cos(g.theta),S.y+g.r*Math.cos(T),S.z+g.r*Math.sin(T)*Math.sin(g.theta));let H=Ke(h.x,h.z)+(N==="cinematic"?.32:.12);h.y<H&&(h.y=H);for(let j=0;j<2;j++)for(let w=0;w<l.total;w++){let V=h.x-l.pos[w*3],W=h.y-l.pos[w*3+1],I=h.z-l.pos[w*3+2],ee=l.rad[w]+t.near*2+.05,pe=V*V+W*W+I*I;if(pe>=ee*ee||pe<1e-10)continue;let be=Math.sqrt(pe),_e=(ee-be)/be;h.x+=V*_e,h.y+=W*_e,h.z+=I*_e}let k=F?g.r*(A()?.075:0):g.r*(A()?.1:.08);t.place([h.x,h.y,h.z],[S.x,S.y-k,S.z]),i&&(i.density=.23/Math.max(1,h.distanceTo(S)));let Y=b;if(K==="knot")Y=a.set(fe.x,fe.y,fe.z);else if(K==="hero"){Y=a.copy(h).sub(x);let j=Y.length()||1;Y.times(Math.min(j*.5,f[D].sp.radius*.45)/j).add(x)}let ne=Je.copy(Y).sub(h).dot(d());B+=(Math.max(.15,ne)-B)*(1-Math.exp(-v*3.2)),G&&(B=Math.max(.15,ne)),n&&(n.uniforms.uFocus.value=B),G=!1}function Z(){o.removeEventListener("pointerdown",Te),o.removeEventListener("pointermove",U),o.removeEventListener("pointerup",ze),o.removeEventListener("pointercancel",ze),o.removeEventListener("pointerleave",Xe),o.removeEventListener("wheel",Se)}return{update:he,dispose:Z,setHero:xe,setOverview:J,pickVisible:()=>Ee(),cut(){G=!0},get hero(){return F?-1:D},get overview(){return F},get mode(){return N},get focus(){return B},setCinematic(v){$=v,N=v?"cinematic":"free",v&&!F&&(ae=!0,K="hero")},nudge(v){let _=f.length,R=F?-1:D,y=((R+1+v)%(_+1)+(_+1))%(_+1)-1;y<0?J("user"):(xe(y,"user"),N==="free"&&(ae=!0))},get lens(){return n},set lens(v){n=v}}}function uo(){let e=null,t=null,o=null,i=null,n=!1,s=null;function r(){let h=e.sampleRate*2,d=e.createBuffer(1,h,e.sampleRate),S=d.getChannelData(0),M=0;for(let b=0;b<h;b++){let g=Math.random()*2-1;M=.97*M+.03*g,S[b]=M*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return d}function c(){if(e)return;let h=globalThis.AudioContext||globalThis.webkitAudioContext;if(!h)return;e=new h,t=e.createGain(),t.gain.value=n?0:.8,t.connect(e.destination),s=r();let d=e.createBufferSource();d.buffer=s,d.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,o=e.createGain(),o.gain.value=0,d.connect(i).connect(o).connect(t),d.start();let S=e.createBufferSource();S.buffer=s,S.loop=!0,S.playbackRate.value=.5;let M=e.createBiquadFilter();M.type="lowpass",M.frequency.value=160;let b=e.createGain();b.gain.value=.05,S.connect(M).connect(b).connect(t),S.start()}function l(h){if(!e||!o)return;let d=e.currentTime;o.gain.setTargetAtTime(.015+h*.16,d,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,d,.3)}function f(){if(!e||n)return;let h=e.currentTime,d=e.createBufferSource();d.buffer=s,d.playbackRate.value=1.6;let S=e.createBiquadFilter();S.type="highpass",S.frequency.value=3500;let M=e.createBiquadFilter();M.type="peaking",M.frequency.value=6e3,M.gain.value=8;let b=e.createGain();b.gain.setValueAtTime(0,h),b.gain.linearRampToValueAtTime(.35,h+.06),b.gain.exponentialRampToValueAtTime(.001,h+.9),d.connect(S).connect(M).connect(b).connect(t),d.start(h,Math.random()),d.stop(h+1)}return{start:c,update:l,hiss:f,resume(){e?.resume?.()},setMuted(h){n=h,t&&t.gain.setTargetAtTime(h?0:.8,e.currentTime,.05)},get started(){return!!e}}}var rt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],fo={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function ho(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function po(e,t={}){globalThis.clarity={aiDiscover:Jt,getAIAuditLog:Nn,clock:ot,game:()=>Jt().find(o=>o.component===e)??null,...t}}function mo(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let t=new URLSearchParams(location.search).get("q");if(t==="high"||t==="low")return t}catch{}return"high"}function go(e){let t=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?t?1.5:1.75:t?1.25:1.5}function Ao(){try{return window.top===window.self}catch{return!1}}function vo({children:e}={}){return xt(()=>{let t=Ne(mo()),o=Ne(Ao()),i=Ne(-1),n=Ne(!0),s=Ne(!1),r=Ne(0),c=Ne(!0),l=Ne(-1),f=Ne(!0),h=Ne(!1),d=Ne([]),S=Ne(0),M=Ne(ho()),b=Ne(!0),g=Ze(()=>fo.en),C=Ze(()=>i.get()<0?g.get().knot:rt[i.get()].en.name),N=Ze(()=>i.get()<0?g.get().knotSub:rt[i.get()].latin),D=Ze(()=>i.get()<0?g.get().knotFact:rt[i.get()].en.fact),X=Ze(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),oe=Ze(()=>l.get()>=0?rt[l.get()].en.name:""),ae=Ze(()=>[{k:-1,id:"knot",name:g.get().knot,on:i.get()<0}].concat(rt.map((q,we)=>({k:we,id:q.id,name:q.en.name,on:we===i.get()})))),F=so({species:rt,quality:t.get(),warmSeconds:t.get()==="high"?9:7}),ie=co({quality:t.get(),nest:F}),fe=uo(),ge=null,te=null,J=0,B=0,K=0;function $(q){te&&(q<0?te.setOverview("user"):te.setHero(q,"user"))}function me(q){te&&te.nudge(q)}function ce(){b.set(!b.get()),B=0}function Ae(){n.set(!n.get()),te&&te.setCinematic(n.get())}function p(){c.set(!c.get()),fe.setMuted(!c.get()),c.get()&&(fe.start(),fe.resume())}function L(q){if(q!==t.get()){try{let we=new URL(location.href);we.searchParams.delete("q"),we.hash=q,history.replaceState(null,"",we.toString())}catch{}location.reload()}}function z(){if(!ge)return;let q=document.createElement("a");q.href=ge.screenshot("image/png"),q.download="serpentine-"+(i.get()<0?"knot":rt[i.get()].id)+".png",q.click()}function Q(q){ge=q,te=lo({nest:F,camera:q.camera,canvas:q.canvas,fog:F.world.fog,lens:q.effects,onHero:we=>{i.set(we),b.set(!0),B=0},onGrab:we=>{l.set(we),we>=0&&fe.hiss()},onFirstTouch:()=>{f.set(!1),c.get()&&(fe.start(),fe.resume())}})}function re(q){if(!F.warm){r.set(Math.round(F.warmSlice(14)*100));return}!s.get()&&te&&(d.set(F.snapshot()),s.set(!0)),F.update(q,ot.elapsed),te&&te.update(q,ot.elapsed),fe.update(F.activity),B=B+q,b.get()&&B>7&&b.set(!1),J=J+q,J>.5&&(J=0,d.set(F.snapshot()),S.set(te?Math.round(te.focus*100)/100:0))}function de(q){if(!te)return;if(q==="knot"||q==="all"||q===-1){te.setOverview("agent");return}let we=rt.findIndex(Ce=>Ce.id===q||Ce.en.name===q);we>=0&&te.setHero(we,"agent")}let se=pn({object:F.root}),le=mn({class:"serp-scene",dpr:Ze(()=>go(t.get())),camera:{fov:30,near:.05,far:40},effects:ie,onCreated:q=>Q(q),children:{default:[se]}}),ve=Le(()=>g.get().title),ye=document.createElement("b");ye.appendChild(ve);let xe=Le(()=>g.get().tagline),ue=document.createElement("i");ue.appendChild(xe);let Ee=document.createTextNode("Clarity.js · its own renderer"),Te=document.createElement("span");Te.appendChild(Ee);let U=document.createElement("div");U.className="serp-plate",U.appendChild(ye),U.appendChild(ue),U.appendChild(Te);let ze=Le(()=>c.get()?"🔊":"🔇"),Se=document.createElement("button");Se.className="serp-chip",Se.addEventListener("click",q=>{p()}),Re(()=>{Tt(Se,"aria-label",g.get().sound)}),Se.appendChild(ze);let Xe=St(()=>o.get(),()=>{let q=document.createTextNode("📷"),we=document.createElement("button");return we.className="serp-chip",we.setAttribute("data-testid","photo"),we.addEventListener("click",Ce=>{z()}),Re(()=>{Tt(we,"aria-label",g.get().photo)}),we.appendChild(q),yt(we)}),Je=document.createTextNode("?"),a=document.createElement("button");a.className="serp-chip",a.addEventListener("click",q=>{h.set(!h.get())}),a.appendChild(Je);let A=document.createElement("div");A.className="serp-top",A.appendChild(Se),A.appendChild(Xe),A.appendChild(a);let u=St(()=>h.get(),()=>{let q=Le(()=>g.get().about),we=document.createElement("p");we.appendChild(q);let Ce=Le(()=>g.get().quality),it=document.createElement("span");it.appendChild(Ce);let Qt=Le(()=>g.get().high),At=document.createElement("button");Re(()=>lt(At,t.get()==="high"?"on":"")),At.addEventListener("click",wt=>{L("high")}),At.appendChild(Qt);let Wt=Le(()=>g.get().low),ft=document.createElement("button");Re(()=>lt(ft,t.get()==="low"?"on":"")),ft.addEventListener("click",wt=>{L("low")}),ft.appendChild(Wt);let at=document.createElement("div");at.className="serp-seg",at.appendChild(it),at.appendChild(At),at.appendChild(ft);let dt=document.createElement("div");return dt.className="serp-about",dt.appendChild(we),dt.appendChild(at),yt(dt)}),m=Le(()=>X.get()),G=document.createElement("div");G.className="serp-card-k",G.appendChild(m);let O=Le(()=>C.get()),he=document.createElement("h2");he.appendChild(O);let Z=Le(()=>N.get()),v=document.createElement("em");v.appendChild(Z);let _=Le(()=>D.get()),R=document.createElement("p");R.appendChild(_);let y=Dn(()=>ae.get(),q=>q?.id,(q,we)=>{let Ce=document.createElement("button");return Re(()=>lt(Ce,"serp-dot d-"+q.get().id+(q.get().on?" on":""))),Re(()=>{Tt(Ce,"title",q.get().name)}),Re(()=>{Tt(Ce,"aria-label",q.get().name)}),Ce.addEventListener("click",it=>{it.stopPropagation(),$(q.get().k)}),yt(Ce)},ae),x=document.createElement("div");x.className="serp-dots",x.appendChild(y);let E=document.createElement("div");Re(()=>lt(E,"serp-card"+(b.get()?"":" collapsed"))),E.setAttribute("data-testid","species-card"),E.addEventListener("click",q=>{ce()}),E.appendChild(G),E.appendChild(he),E.appendChild(v),E.appendChild(R),E.appendChild(x);let P=document.createTextNode("‹"),T=document.createElement("button");T.className="serp-chip",T.addEventListener("click",q=>{me(-1)}),T.setAttribute("aria-label","previous"),T.appendChild(P);let H=Le(()=>n.get()?"● "+g.get().cinematic:"○ "+g.get().free),k=document.createElement("button");Re(()=>lt(k,"serp-chip wide"+(n.get()?" on":""))),k.setAttribute("data-testid","cinematic"),k.addEventListener("click",q=>{Ae()}),k.appendChild(H);let Y=document.createTextNode("›"),ne=document.createElement("button");ne.className="serp-chip",ne.addEventListener("click",q=>{me(1)}),ne.setAttribute("aria-label","next"),ne.appendChild(Y);let j=document.createElement("div");j.className="serp-nav",j.appendChild(T),j.appendChild(k),j.appendChild(ne);let w=St(()=>l.get()>=0,()=>{let q=document.createTextNode("✋ "),we=Le(()=>oe.get()),Ce=document.createElement("div");return Ce.className="serp-held",Ce.appendChild(q),Ce.appendChild(we),yt(Ce)}),V=St(()=>f.get()&&s.get(),()=>{let q=Le(()=>M.get()?g.get().hintTouch:g.get().hint),we=document.createElement("div");return we.className="serp-hint",we.appendChild(q),yt(we)}),W=Le(()=>g.get().title),I=document.createElement("div");I.className="serp-loading-word",I.appendChild(W);let ee=document.createElement("i");Re(()=>On(ee,`width:${r.get()}%`));let pe=document.createElement("div");pe.className="serp-bar",pe.appendChild(ee);let be=Le(()=>g.get().loading),_e=document.createTextNode(" · "),He=Le(()=>r.get()),Ue=document.createTextNode("%"),Oe=document.createElement("div");Oe.className="serp-loading-label",Oe.appendChild(be),Oe.appendChild(_e),Oe.appendChild(He),Oe.appendChild(Ue);let Ve=document.createElement("div");Re(()=>lt(Ve,"serp-loading"+(s.get()?" gone":""))),Ve.appendChild(I),Ve.appendChild(pe),Ve.appendChild(Oe);let Ie=document.createElement("div");return Re(()=>lt(Ie,"serp"+(s.get()?" is-ready":"")+(l.get()>=0?" is-holding":""))),Ie.appendChild(le),Ie.appendChild(U),Ie.appendChild(A),Ie.appendChild(u),Ie.appendChild(E),Ie.appendChild(j),Ie.appendChild(w),Ie.appendChild(V),Ie.appendChild(Ve),Xt(()=>{po("Serpentine",{nest:F,sim:F.sim,rig:()=>te,scene:()=>ge}),qn(q=>re(q))}),Ie.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{let q=$e(i.get());return et({type:"read",component:"Serpentine",field:"hero",value:q}),q},snakes:()=>{let q=$e(d.get());return et({type:"read",component:"Serpentine",field:"snakes",value:q}),q},held:()=>{let q=$e(l.get());return et({type:"read",component:"Serpentine",field:"held",value:q}),q},cinematic:()=>{let q=$e(n.get());return et({type:"read",component:"Serpentine",field:"cinematic",value:q}),q}},snapshot:()=>{let q={hero:$e(i.get()),snakes:$e(d.get()),held:$e(l.get()),cinematic:$e(n.get())};return et({type:"snapshot",component:"Serpentine",value:q}),q},read(q){if(Object.prototype.hasOwnProperty.call(this.readable,q))return this.readable[q]();Rn("Serpentine",q,"read")},actionable:{focus:(...q)=>(et({type:"act",component:"Serpentine",action:"focus",args:q}),Pn(()=>de(...q)))},act(q,...we){if(Object.prototype.hasOwnProperty.call(this.actionable,q))return this.actionable[q](...we);throw et({type:"unknown_action",component:"Serpentine",action:q}),new Error("[Clarity AI] Unknown action '"+q+"' on Serpentine. Declared: focus")},batch(q){return q(this)},forbidden:[]},Ie},"Serpentine")}Tn(vo,document.getElementById("app"));
