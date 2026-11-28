var Je=null,Pe=null,Bt=0,qt=!1,xo=1,yt=new Set,st=class{constructor(t=Pe){this.id=xo++,this.parent=t,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=t?t.ctx:null,this.onError=null,t&&(t.children??(t.children=new Set)).add(this)}disposeChildren(){if(this.children){let t=[...this.children];this.children=null;for(let o=t.length-1;o>=0;o--)t[o].dispose()}if(this.disposers){let t=this.disposers;this.disposers=null;for(let o=t.length-1;o>=0;o--)try{t[o]()}catch(i){console.error("[Clarity cleanup]",i)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function ct(e,t,o){let i=Pe,n=Je;Pe=e,Je=t;try{return o()}finally{Pe=i,Je=n}}function bo(e,t){for(let o=t;o;o=o.parent)if(typeof o.onError=="function"){o.onError(e);return}throw e}function Mn(e){Je&&!Je.disposed&&(e._subscribers.add(Je),Je._deps.add(e))}function En(e){for(let t of[...e._subscribers])t._mark()}function Sn(){if(Bt>0||qt)return;qt=!0;let e=null,t=0;try{for(;yt.size>0;){if(++t>1e5)throw yt.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let o=[...yt].sort((i,n)=>i.id-n.id);yt.clear();for(let i of o)if(!i.disposed)try{i._run()}catch(n){e??(e=n)}}}finally{qt=!1}if(e)throw e}function It(e){for(let t of e._deps)t._subscribers.delete(e);e._deps.clear()}function Le(e){let t=e,o=new Set,i=()=>{o.size&&(En(n),Sn())},n={get(){return Mn(n),t},set(s){return Object.is(t,s)||(t=s,i()),s},notify(){Ot++,i()},_notifyQuiet:i,update(s){return n.set(s(t))},peek(){return t},subscribe(s){let r=!0;return ze(()=>{let l=n.get();if(r){r=!1;return}Et(()=>s(l))})},_type:"signal",_subscribers:o};return n}function ze(e){let t=new st(Pe);t._type="effect",t._fn=e,t._deps=new Set,t._cleanup=null,t._mark=()=>{t.disposed||yt.add(t)},t._run=()=>{if(!t.disposed){if(t.disposeChildren(),t._cleanup){let n=t._cleanup;t._cleanup=null;try{n()}catch(s){console.error("[Clarity effect cleanup]",s)}}It(t);try{let n=ct(t,t,e);typeof n=="function"&&(t._cleanup=n)}catch(n){bo(n,t.parent)}}};let o=t.dispose.bind(t);t.dispose=()=>{if(!t.disposed&&(o(),yt.delete(t),It(t),t._cleanup)){let n=t._cleanup;t._cleanup=null;try{n()}catch(s){console.error("[Clarity effect cleanup]",s)}}},t._run();let i=()=>t.dispose();return i._effect=t,i}function $e(e){let t,i={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){i._dirty||(i._dirty=!0,En(i))},get(){return Mn(i),i._dirty&&(It(i),t=ct(Pe,i,e),i._dirty=!1),t},peek(){return i._dirty&&(It(i),t=ct(Pe,i,e),i._dirty=!1),t}};return i}function Xt(e){Bt++;try{return e()}finally{Bt--,Bt===0&&Sn()}}function Et(e){let t=Je;Je=null;try{return e()}finally{Je=t}}function Ut(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var Ot=0;function Tn(){return Pe}function St(e){return Pe&&(Pe.disposers??(Pe.disposers=[])).push(e),e}function Jt(e){Pe&&(Pe.mounts??(Pe.mounts=[])).push(e)}function Tt(e){if(!e||e.disposed)return;if(e.children)for(let o of[...e.children])Tt(o);if(e.mounted)return;e.mounted=!0;let t=e.mounts;if(e.mounts=null,!!t)for(let o of t)try{let i=ct(e,null,o);typeof i=="function"&&(e.disposers??(e.disposers=[])).push(i)}catch(i){console.error("[Clarity onMount]",i)}}var ht=new Set;function Zt(){return[...ht].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function kn(e,t,o={}){if(!t)throw new Error("[Clarity] mount: container element not found");t.innerHTML="";let i=new st(null),n;try{n=ct(i,null,()=>e(o))}catch(c){throw i.dispose(),c}if(!Ln(n))return i.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let s=n.nodeType===11?[...n.childNodes]:[n];t.appendChild(n);for(let c of s)c.__clarity_ai__&&ht.add(c);Tt(i);for(let c of s)wo(c);let r=!1,l=()=>{if(!r){r=!0,i.dispose();for(let c of s)ht.delete(c),_o(c),c.parentNode&&c.parentNode.removeChild(c)}};return globalThis.__clarity_hmr__?.roots.add({ComponentFn:e,container:t,props:o,unmount:l}),l}function wo(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(o.__clarity_ai__&&ht.add(o),typeof o.__clarity_mount__=="function"&&!o.__clarity_mounted__){o.__clarity_mounted__=!0;try{o.__clarity_mount__()}catch(i){console.error("[Clarity onMount]",i)}}}function _o(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(typeof o.__clarity_cleanup__=="function"&&!o.__clarity_cleaned__){o.__clarity_cleaned__=!0,ht.delete(o);try{o.__clarity_cleanup__()}catch(i){console.error("[Clarity onCleanup]",i)}}}var Mo=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Eo=/^(javascript|vbscript|data):/i,So=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function To(e,t){if(t==null||typeof t=="boolean"||!Mo.has(String(e).toLowerCase()))return t;let o=String(t).replace(/[\u0000-\u0020]+/g,"");return Eo.test(o)&&!So.test(o)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):t}var bn=null;function Cn(e){bn?bn._mounts.push(e):Pe?Jt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Nn=[],ko=new Set,Kt=!1;function et(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(wn):Object.fromEntries(Object.entries(e).map(([t,o])=>[t,wn(o)])))}catch{return Object.freeze(e)}}function wn(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function tt(e){let t=Object.freeze({...e,timestamp:Date.now()});return Nn.push(t),ko.forEach(o=>{try{o(t)}catch{}}),t}function Rn(e){return Xt(()=>{let t=Kt;Kt=!0;try{return e()}finally{Kt=t}})}function Pn(){return[...Nn]}var Yt=class extends Error{constructor(t,o={}){super(t),this.name="ClarityAIForbiddenError",this.component=o.component,this.field=o.field,this.kind=o.kind}};function Fn(e,t,o="access"){throw tt({type:"forbidden_"+o,component:e,field:t}),new Yt(`[Clarity AI] Forbidden: an agent attempted to ${o} '${t}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:t,kind:o})}var Co="http://www.w3.org/2000/svg",_n="http://www.w3.org/1999/xlink";function Ln(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function pt(e){if(e==null||e===!1||e===!0)return null;if(Ln(e))return e;if(Array.isArray(e)){let t=document.createDocumentFragment();for(let o of e.flat(1/0)){let i=pt(o);i&&t.appendChild(i)}return t}return document.createTextNode(String(e))}function xt(...e){if(e.length===1)return e[0]??null;let t=document.createDocumentFragment();for(let o of e)o&&t.appendChild(o);return t}function zn(e){let t=document.createComment(e),o=document.createComment("/"+e),i=document.createDocumentFragment();return i.appendChild(t),i.appendChild(o),{start:t,end:o,frag:i}}function No(e,t){let o=t.parentNode;if(!o)return;let i=e.nextSibling;for(;i&&i!==t;){let n=i.nextSibling;o.removeChild(i),i=n}}function Ro(e,t){e&&t.parentNode&&t.parentNode.insertBefore(e,t)}function Dn(e){return!!(e&&e.isConnected)}function bt(e,t){let o=new st(Pe);o.name=t;let i=ct(o,null,e);return i&&typeof i=="object"&&i.nodeType===1&&(i.__clarity_owner__=o,i.__clarity_cleanup__=()=>o.dispose(),i.__clarity_mount__=()=>Tt(o),i.__clarity_ai__&&((o.mounts??(o.mounts=[])).unshift(()=>{ht.add(i)}),(o.disposers??(o.disposers=[])).push(()=>{ht.delete(i)}))),i}function Po(e,t,o="clarity:block"){let{start:i,end:n,frag:s}=zn(o),r=Pe,l=null,c,u=!0;return ze(()=>{let h=e();!u&&Object.is(h,c)||(u=!1,c=h,Et(()=>{l&&(l.dispose(),l=null),No(i,n),l=new st(r);let d=pt(ct(l,null,()=>t(h)));Ro(d,n),Dn(n)&&Tt(l)}))}),s}function kt(e,t,o){return Po(()=>!!e(),i=>i?t():o?o():null,"clarity:when")}function Bn(e,t,o,i){let{start:n,end:s,frag:r}=zn("clarity:list"),l=new st(Pe),c=[],u=new Map,h=Ot,d=g=>g.start??g.node,T=(g,k)=>{let F=s.parentNode;if(!F)return;if(!g.start){F.insertBefore(g.node,k);return}let B=g.start;for(;B;){let Q=B.nextSibling;if(F.insertBefore(B,k),B===g.end)break;B=Q}},S=g=>{g.owner.dispose();let k=s.parentNode;if(!g.start){g.node?.parentNode?.removeChild(g.node);return}let F=g.start;for(;F;){let B=F.nextSibling;if(F.parentNode?.removeChild(F),F===g.end)break;F=B}},b=(g,k,F)=>{let B={key:F,item:Le(g),index:Le(k),owner:new st(l),pos:-1};i&&i._type==="signal"&&(B.item._source=i);let Q=pt(ct(B.owner,null,()=>o(B.item,B.index)));if(Q||(Q=document.createTextNode("")),Q.nodeType===11){B.start=document.createComment("row"),B.end=document.createComment("/row");let re=document.createDocumentFragment();re.appendChild(B.start),re.appendChild(Q),re.appendChild(B.end),B.frag=re}else B.node=Q;return B};return ze(()=>{let g=e();g==null?g=[]:Array.isArray(g)||(g=typeof g[Symbol.iterator]=="function"?Array.from(g):[]),Et(()=>{c.forEach((D,ne)=>{D.pos=ne});let k=h!==Ot,F=new Array(g.length),B=[];for(let D=0;D<g.length;D++){let ne=g[D],ue=t?t(ne,D):ne,me=u.get(ue),ae=me&&me.length?me.shift():null;ae?(k&&Object.is(ae.item.peek(),ne)?ae.item._notifyQuiet():ae.item.set(ne),ae.index.set(D)):(ae=b(ne,D,ue),B.push(ae)),F[D]=ae}for(let D of u.values())for(let ne of D)S(ne);let Q=F.map(D=>D.pos>=0&&!B.includes(D)?D.pos:-1),re=Fo(Q),ie=s;for(let D=F.length-1;D>=0;D--){let ne=F[D];ne.frag?(s.parentNode?.insertBefore(ne.frag,ie),ne.frag=null):re[D]||T(ne,ie),ie=d(ne)}c=F,h=Ot,u=new Map;for(let D of c){let ne=u.get(D.key);ne?ne.push(D):u.set(D.key,[D])}if(B.length&&Dn(s))for(let D of B)Tt(D.owner)})}),r}function Fo(e){let t=e.length,o=new Array(t).fill(!1),i=[],n=new Array(t).fill(-1);for(let r=0;r<t;r++){let l=e[r];if(l<0)continue;let c=0,u=i.length;for(;c<u;){let h=c+u>>1;e[i[h]]<l?c=h+1:u=h}c>0&&(n[r]=i[c-1]),i[c]=r}let s=i.length?i[i.length-1]:-1;for(;s>=0;)o[s]=!0,s=n[s];return o}function De(e){if(typeof e!="function")return pt(e)??document.createTextNode("");let t=null,o=null,i=s=>{if(!o){o=s;return}let r=o[0],l=r.parentNode;if(l){let c=new Set(s);for(let u of s)l.insertBefore(u,r);for(let u of o)!c.has(u)&&u.parentNode===l&&l.removeChild(u)}o=s};if(ze(()=>{let s=e();if(s==null||typeof s!="object"){let c=s==null?"":String(s);if(t&&o&&o.length===1&&o[0]===t){t.data!==c&&(t.data=c);return}t=document.createTextNode(c),i([t]);return}let r=pt(s),l=r?r.nodeType===11?[...r.childNodes]:[r]:[];l.length===0&&(l=[document.createTextNode("")]),t=null,i(l)}),o.length===1)return o[0];let n=document.createDocumentFragment();for(let s of o)n.appendChild(s);return n}function Ct(e,t,o){if(o==null||o===!1){t.startsWith("xlink:")?e.removeAttributeNS?.(_n,t.slice(6)):e.removeAttribute(t);return}let i=o===!0?"":To(t,String(o));t.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(_n,t,i):e.setAttribute(t,i)}function On(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(On).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(t=>e[t]).join(" "):String(e)}function lt(e,t,o){let i=[On(t),o].filter(Boolean).join(" ");e.namespaceURI===Co||typeof e.className!="string"?e.setAttribute("class",i):e.className!==i&&(e.className=i)}function In(e,t){if(t==null||t===!1){e.removeAttribute("style");return}if(typeof t=="string"){e.setAttribute("style",t);return}if(typeof t=="object"){e.style.cssText="";for(let[o,i]of Object.entries(t)){if(i==null||i===!1)continue;let n=o.startsWith("--")?o:o.replace(/[A-Z]/g,s=>"-"+s.toLowerCase());typeof e.style.setProperty=="function"?e.style.setProperty(n,String(i)):e.style[o]=i}}}var Ie={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,t,o){let i=Math.sin(o/2);return e[0]=t[0]*i,e[1]=t[1]*i,e[2]=t[2]*i,e[3]=Math.cos(o/2),e},copy(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e},multiply(e,t,o){let i=t[0],n=t[1],s=t[2],r=t[3],l=o[0],c=o[1],u=o[2],h=o[3];return e[0]=i*h+r*l+n*u-s*c,e[1]=n*h+r*c+s*l-i*u,e[2]=s*h+r*u+i*c-n*l,e[3]=r*h-i*l-n*c-s*u,e},slerp(e,t,o,i){let n=o[0],s=o[1],r=o[2],l=o[3],c=t[0]*n+t[1]*s+t[2]*r+t[3]*l;c<0&&(c=-c,n=-n,s=-s,r=-r,l=-l);let u=1-i,h=i;if(c<.9995){let k=Math.acos(c),F=Math.sin(k);u=Math.sin((1-i)*k)/F,h=Math.sin(i*k)/F}let d=t[0]*u+n*h,T=t[1]*u+s*h,S=t[2]*u+r*h,b=t[3]*u+l*h,g=Math.hypot(d,T,S,b)||1;return e[0]=d/g,e[1]=T/g,e[2]=S/g,e[3]=b/g,e},look(e,t,o=[0,1,0]){let i=t[0],n=t[1],s=t[2],r=Math.hypot(i,n,s);if(r<1e-9)return e;i/=r,n/=r,s/=r;let l=o[1]*s-o[2]*n,c=o[2]*i-o[0]*s,u=o[0]*n-o[1]*i;r=Math.hypot(l,c,u),r<1e-6&&(l=1,c=0,u=0,r=1),l/=r,c/=r,u/=r;let h=n*u-s*c,d=s*l-i*u,T=i*c-n*l,S=l+d+s;if(S>0){let b=Math.sqrt(S+1)*2;e[3]=b/4,e[0]=(T-n)/b,e[1]=(i-u)/b,e[2]=(c-h)/b}else if(l>d&&l>s){let b=Math.sqrt(1+l-d-s)*2;e[3]=(T-n)/b,e[0]=b/4,e[1]=(h+c)/b,e[2]=(i+u)/b}else if(d>s){let b=Math.sqrt(1+d-l-s)*2;e[3]=(i-u)/b,e[0]=(h+c)/b,e[1]=b/4,e[2]=(n+T)/b}else{let b=Math.sqrt(1+s-l-d)*2;e[3]=(c-h)/b,e[0]=(i+u)/b,e[1]=(n+T)/b,e[2]=b/4}return e},fromEulerYXZ(e,t,o,i){let n=Math.cos(t/2),s=Math.cos(o/2),r=Math.cos(i/2),l=Math.sin(t/2),c=Math.sin(o/2),u=Math.sin(i/2);return e[0]=l*s*r+n*c*u,e[1]=n*c*r-l*s*u,e[2]=n*s*u-l*c*r,e[3]=n*s*r+l*c*u,e}},Se={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,t){return e.set(t),e},multiply(e,t,o){let i=t[0],n=t[1],s=t[2],r=t[3],l=t[4],c=t[5],u=t[6],h=t[7],d=t[8],T=t[9],S=t[10],b=t[11],g=t[12],k=t[13],F=t[14],B=t[15];for(let Q=0;Q<4;Q++){let re=o[Q*4],ie=o[Q*4+1],D=o[Q*4+2],ne=o[Q*4+3];e[Q*4]=i*re+l*ie+d*D+g*ne,e[Q*4+1]=n*re+c*ie+T*D+k*ne,e[Q*4+2]=s*re+u*ie+S*D+F*ne,e[Q*4+3]=r*re+h*ie+b*D+B*ne}return e},invert(e,t){let o=t[0],i=t[1],n=t[2],s=t[3],r=t[4],l=t[5],c=t[6],u=t[7],h=t[8],d=t[9],T=t[10],S=t[11],b=t[12],g=t[13],k=t[14],F=t[15],B=o*l-i*r,Q=o*c-n*r,re=o*u-s*r,ie=i*c-n*l,D=i*u-s*l,ne=n*u-s*c,ue=h*g-d*b,me=h*k-T*b,ae=h*F-S*b,ke=d*k-T*g,J=d*F-S*g,oe=T*F-S*k,q=B*oe-Q*J+re*ke+ie*ae-D*me+ne*ue;return q?(q=1/q,e[0]=(l*oe-c*J+u*ke)*q,e[1]=(n*J-i*oe-s*ke)*q,e[2]=(g*ne-k*D+F*ie)*q,e[3]=(T*D-d*ne-S*ie)*q,e[4]=(c*ae-r*oe-u*me)*q,e[5]=(o*oe-n*ae+s*me)*q,e[6]=(k*re-b*ne-F*Q)*q,e[7]=(h*ne-T*re+S*Q)*q,e[8]=(r*J-l*ae+u*ue)*q,e[9]=(i*ae-o*J-s*ue)*q,e[10]=(b*D-g*re+F*B)*q,e[11]=(d*re-h*D-S*B)*q,e[12]=(l*me-r*ke-c*ue)*q,e[13]=(o*ke-i*me+n*ue)*q,e[14]=(g*Q-b*ie-k*B)*q,e[15]=(h*ie-d*Q+T*B)*q,e):Se.identity(e)},perspective(e,t,o,i,n){let s=1/Math.tan(t/2),r=1/(i-n);return e.fill(0),e[0]=s/o,e[5]=s,e[10]=(n+i)*r,e[11]=-1,e[14]=2*n*i*r,e},ortho(e,t,o,i,n,s,r){let l=1/(t-o),c=1/(i-n),u=1/(s-r);return e.fill(0),e[0]=-2*l,e[5]=-2*c,e[10]=2*u,e[12]=(t+o)*l,e[13]=(n+i)*c,e[14]=(r+s)*u,e[15]=1,e},compose(e,t,o,i){let n=o[0],s=o[1],r=o[2],l=o[3],c=n+n,u=s+s,h=r+r,d=n*c,T=n*u,S=n*h,b=s*u,g=s*h,k=r*h,F=l*c,B=l*u,Q=l*h;return e[0]=(1-(b+k))*i[0],e[1]=(T+Q)*i[0],e[2]=(S-B)*i[0],e[3]=0,e[4]=(T-Q)*i[1],e[5]=(1-(d+k))*i[1],e[6]=(g+F)*i[1],e[7]=0,e[8]=(S+B)*i[2],e[9]=(g-F)*i[2],e[10]=(1-(d+b))*i[2],e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},lookAt(e,t,o,i=[0,1,0]){let n=t[0]-o[0],s=t[1]-o[1],r=t[2]-o[2],l=Math.hypot(n,s,r)||1;n/=l,s/=l,r/=l;let c=i[1]*r-i[2]*s,u=i[2]*n-i[0]*r,h=i[0]*s-i[1]*n;l=Math.hypot(c,u,h),l<1e-6&&(c=1,u=0,h=0,l=1),c/=l,u/=l,h/=l;let d=s*h-r*u,T=r*c-n*h,S=n*u-s*c;return e[0]=c,e[1]=u,e[2]=h,e[3]=0,e[4]=d,e[5]=T,e[6]=S,e[7]=0,e[8]=n,e[9]=s,e[10]=r,e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},transformPoint(e,t,o){let i=o[0],n=o[1],s=o[2],r=t[3]*i+t[7]*n+t[11]*s+t[15]||1;return e[0]=(t[0]*i+t[4]*n+t[8]*s+t[12])/r,e[1]=(t[1]*i+t[5]*n+t[9]*s+t[13])/r,e[2]=(t[2]*i+t[6]*n+t[10]*s+t[14])/r,e}};var Un=`#version 300 es
`,Hn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,$t=0,Ve=class{constructor({attributes:t={},index:o=null,count:i,instances:n,mode:s="triangles"}={}){this.id=++$t,this.mode=s,this.attributes={};for(let[l,c]of Object.entries(t))this.attributes[l]={size:3,instanced:!1,dynamic:!1,version:1,...c};this.index=o?{data:o,version:1}:null;let r=Object.values(this.attributes).find(l=>!l.instanced&&l.data);this.count=i??(o?o.length:r?r.data.length/r.size:0),this.instances=n,this._gpu=null}touch(t){return this.attributes[t].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function Ke({vertex:e,fragment:t,uniforms:o={},defines:i={},blend:n=null,depthTest:s=!0,depthWrite:r=!0,cull:l="back",polygonOffset:c=null,colorWrite:u=!0,feedback:h=null}){let d={id:++$t,vertex:e,fragment:t,uniforms:o,defines:i,blend:n,depthTest:s,depthWrite:r,cull:l,polygonOffset:c,colorWrite:u,feedback:h,_key:null};return Lo?.(d),d}var Lo=null;var Ze=class{constructor({width:t,height:o=t,depth:i=0,data:n,format:s=i?"r8":"rgba8",filter:r="linear",wrap:l=i?"repeat":"clamp",mipmap:c=!1}){this.width=t,this.height=o,this.depth=i,this.data=n,this.format=s,this.filter=r,this.wrap=l,this.mipmap=c,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Fe=class{constructor(t=null,o=null){this.geometry=t,this.material=o,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.skin=null,this.world=Se.create(),this._local=Se.create(),this._q=Ie.create()}add(...t){for(let o of t)o.parent?.remove(o),o.parent=this,this.children.push(o);return this}remove(t){let o=this.children.indexOf(t);return o>=0&&(this.children.splice(o,1),t.parent=null),this}updateWorld(t){Se.compose(this._local,this.position,this.quaternion||Ie.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),t?Se.multiply(this.world,t,this._local):this.world.set(this._local);for(let o of this.children)o.updateWorld(this.world)}},nt=class{constructor(){this.projection=Se.create(),this.world=Se.create(),this.view=Se.create(),this.viewProjection=Se.create(),this.inverseProjection=Se.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(t=this.fov,o=this.aspect,i=this.near,n=this.far){return this.fov=t,this.aspect=o,this.near=i,this.far=n,this.isOrtho=!1,Se.perspective(this.projection,t*Math.PI/180,o,i,n),this._sync()}ortho(t,o,i,n,s,r){return this.isOrtho=!0,this.near=s,this.far=r,Se.ortho(this.projection,t,o,i,n,s,r),this._sync()}place(t,o,i){return this.position[0]=t[0],this.position[1]=t[1],this.position[2]=t[2],Se.lookAt(this.world,t,o,i),this._sync()}shift(t,o,i){return this.position[0]+=t,this.position[1]+=o,this.position[2]+=i,this.world[12]+=t,this.world[13]+=o,this.world[14]+=i,this._sync()}_sync(){return Se.invert(this.view,this.world),Se.multiply(this.viewProjection,this.projection,this.view),Se.invert(this.inverseProjection,this.projection),this}project(t,o=[0,0,0]){return Se.transformPoint(o,this.viewProjection,t)}ray(t,o,i=[0,0,0],n=[0,0,0]){let s=Se.invert(jn,this.viewProjection),r=Se.transformPoint(Gn,s,[t,o,-1]),l=Se.transformPoint(Qn,s,[t,o,1]),c=l[0]-r[0],u=l[1]-r[1],h=l[2]-r[2],d=Math.hypot(c,u,h)||1;return i[0]=r[0],i[1]=r[1],i[2]=r[2],n[0]=c/d,n[1]=u/d,n[2]=h/d,{origin:i,direction:n}}toGround(t,o,i=0,n=[0,0,0]){let s=Se.invert(jn,this.viewProjection),r=Se.transformPoint(Gn,s,[t,o,-1]),l=Se.transformPoint(Qn,s,[t,o,1]),c=l[1]-r[1];if(Math.abs(c)<1e-9)return null;let u=(i-r[1])/c;return u<0?null:(n[0]=r[0]+(l[0]-r[0])*u,n[1]=i,n[2]=r[2]+(l[2]-r[2])*u,n)}},jn=Se.create(),Gn=[0,0,0],Qn=[0,0,0],zo=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function en(e,{alpha:t=!1,antialias:o=!1,preserveDrawingBuffer:i=!1}={}){let n=e.getContext("webgl2",{alpha:t,antialias:o,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!n)throw new Error("[clarity-gl] WebGL2 is not available");let s=zo(n),r=new Map,l={calls:0,triangles:0,programs:0,frames:0,restored:0},c=null,u=e.width,h=e.height,d=null,T=!1,S=!1,b=0,g=new Set,k=new Set,F=()=>{S=!!(n.getExtension("EXT_color_buffer_float")||n.getExtension("EXT_color_buffer_half_float")),n.pixelStorei(n.UNPACK_ALIGNMENT,1)};F(),e.addEventListener("webglcontextlost",p=>{p.preventDefault(),T=!0}),e.addEventListener("webglcontextrestored",()=>{F(),b++,r.clear(),l.programs=0,l.restored++,d=null,c=null;for(let p in q)q[p]=void 0;for(let p of g)p._make();n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,u,h),T=!1;for(let p of k)try{p()}catch(O){console.error("[clarity-gl] onRestore:",O)}});function B(p,O,se){let Z=n.createShader(p);if(n.shaderSource(Z,O),n.compileShader(Z),!n.getShaderParameter(Z,n.COMPILE_STATUS)){let ce=n.getShaderInfoLog(Z)||"",Ae=+(ce.match(/ERROR: \d+:(\d+)/)||[])[1],ye=O.split(`
`),w=Ae?ye.slice(Math.max(0,Ae-3),Ae+2).map((we,pe)=>`${Math.max(1,Ae-2)+pe}: ${we}`).join(`
`):"";throw n.deleteShader(Z),new Error(`[clarity-gl] ${se} shader did not compile
${ce}
${w}`)}return Z}function Q(p){p._key||(p._key=Object.entries(p.defines).map(([w,we])=>`#define ${w} ${we}
`).join("")+"\0"+p.vertex+"\0"+p.fragment+(p.feedback?"\0"+Object.keys(p.feedback).join():""));let O=r.get(p._key);if(O)return O;let se=Object.entries(p.defines).map(([w,we])=>`#define ${w} ${we}
`).join(""),Z=B(n.VERTEX_SHADER,Un+se+Hn+p.vertex,"vertex"),ce=B(n.FRAGMENT_SHADER,Un+se+Hn+p.fragment,"fragment"),Ae=n.createProgram();if(n.attachShader(Ae,Z),n.attachShader(Ae,ce),p.feedback&&n.transformFeedbackVaryings(Ae,Object.keys(p.feedback),n.SEPARATE_ATTRIBS),n.linkProgram(Ae),n.deleteShader(Z),n.deleteShader(ce),!n.getProgramParameter(Ae,n.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+n.getProgramInfoLog(Ae));O={id:++$t,handle:Ae,uniforms:[],attributes:[],builtin:{}};let ye=0;for(let w=0,we=n.getProgramParameter(Ae,n.ACTIVE_UNIFORMS);w<we;w++){let pe=n.getActiveUniform(Ae,w),Te=pe.name.replace(/\[0\]$/,""),fe=n.getUniformLocation(Ae,pe.name),a=pe.type,m,f=null;if(a===n.SAMPLER_2D||a===n.SAMPLER_2D_SHADOW||a===n.SAMPLER_3D||a===n.SAMPLER_CUBE)f={unit:ye++,target:a===n.SAMPLER_3D?n.TEXTURE_3D:a===n.SAMPLER_CUBE?n.TEXTURE_CUBE_MAP:n.TEXTURE_2D};else if(a===n.FLOAT)m=pe.size>1?L=>n.uniform1fv(fe,L):L=>n.uniform1f(fe,L);else if(a===n.FLOAT_VEC2)m=L=>n.uniform2fv(fe,L);else if(a===n.FLOAT_VEC3)m=L=>n.uniform3fv(fe,L);else if(a===n.FLOAT_VEC4)m=L=>n.uniform4fv(fe,L);else if(a===n.FLOAT_MAT4)m=L=>n.uniformMatrix4fv(fe,!1,L);else if(a===n.FLOAT_MAT3)m=L=>n.uniformMatrix3fv(fe,!1,L);else if(a===n.INT||a===n.BOOL)m=L=>n.uniform1i(fe,L);else if(a===n.INT_VEC2)m=L=>n.uniform2iv(fe,L);else continue;let v={name:Te,loc:fe,set:m,sampler:f};Te==="modelMatrix"||Te==="viewMatrix"||Te==="projectionMatrix"||Te==="cameraPosition"||Te==="tBones"?O.builtin[Te]=v:O.uniforms.push(v)}for(let w=0,we=n.getProgramParameter(Ae,n.ACTIVE_ATTRIBUTES);w<we;w++){let pe=n.getActiveAttrib(Ae,w);pe.name.startsWith("gl_")||O.attributes.push({name:pe.name,loc:n.getAttribLocation(Ae,pe.name),columns:pe.type===n.FLOAT_MAT4?4:1})}return r.set(p._key,O),l.programs++,O}function re(p){if(p._gpu&&p._gpu.gl===n&&p._gpu.gen===b)return p._gpu;let O=new Map,se=new Map,Z=null,ce=0,Ae=0;return p._gpu={vaos:se,gl:n,gen:b,buffer(ye){let w=p.attributes[ye];if(w.shared)return re(w.shared[0]).buffer(w.shared[1]);let we=O.get(ye);return we||(we={handle:n.createBuffer(),version:0},O.set(ye,we)),we.version!==w.version&&(n.bindBuffer(n.ARRAY_BUFFER,we.handle),we.version===0||we.bytes!==w.data.byteLength?(n.bufferData(n.ARRAY_BUFFER,w.data,w.dynamic?n.DYNAMIC_DRAW:n.STATIC_DRAW),we.bytes=w.data.byteLength):n.bufferSubData(n.ARRAY_BUFFER,0,w.data),we.version=w.version),we.handle},index(){return p.index?(Z||(Z=n.createBuffer()),ce!==p.index.version&&(n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,Z),n.bufferData(n.ELEMENT_ARRAY_BUFFER,p.index.data,n.STATIC_DRAW),ce=p.index.version,Ae=p.index.data instanceof Uint32Array?n.UNSIGNED_INT:n.UNSIGNED_SHORT),Ae):0},get indexBuf(){return Z},free(){for(let ye of O.values())n.deleteBuffer(ye.handle);for(let ye of se.values())n.deleteVertexArray(ye);Z&&n.deleteBuffer(Z)}}}function ie(p,O){let se=re(p),Z=se.vaos.get(O.id),ce=!Z;ce&&(Z=n.createVertexArray(),se.vaos.set(O.id,Z)),n.bindVertexArray(Z);for(let ye of O.attributes){let w=p.attributes[ye.name];if(!w){if(ye.columns===4)for(let fe=0;fe<4;fe++)n.vertexAttrib4f(ye.loc+fe,fe===0?1:0,fe===1?1:0,fe===2?1:0,fe===3?1:0);else{let fe=ye.name==="color"||ye.name==="instanceColor"?1:0;n.vertexAttrib4f(ye.loc,fe,fe,fe,ye.name==="skinWeight"?0:1)}continue}let we=se.buffer(ye.name);if(!ce)continue;n.bindBuffer(n.ARRAY_BUFFER,we);let pe=w.size/ye.columns,Te=ye.columns>1?w.size*4:0;for(let fe=0;fe<ye.columns;fe++)n.enableVertexAttribArray(ye.loc+fe),n.vertexAttribPointer(ye.loc+fe,pe,n.FLOAT,!1,Te,fe*pe*4),n.vertexAttribDivisor(ye.loc+fe,w.instanced?1:0)}let Ae=se.index();return ce&&p.index&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,se.indexBuf),Ae}let D=(p,O,se,Z)=>{let ce=O==="nearest"?n.NEAREST:n.LINEAR,Ae=se==="repeat"?n.REPEAT:n.CLAMP_TO_EDGE;n.texParameteri(p,n.TEXTURE_MIN_FILTER,Z?n.LINEAR_MIPMAP_LINEAR:ce),n.texParameteri(p,n.TEXTURE_MAG_FILTER,ce),n.texParameteri(p,n.TEXTURE_WRAP_S,Ae),n.texParameteri(p,n.TEXTURE_WRAP_T,Ae),p===n.TEXTURE_3D&&n.texParameteri(p,n.TEXTURE_WRAP_R,Ae)};function ne({width:p,height:O,data:se=null,format:Z="rgba8",filter:ce="linear",wrap:Ae="clamp",compare:ye=!1,mipmap:w=!1}){let[we,pe,Te]=s[Z],fe=se,a={tex:null,target:n.TEXTURE_2D,width:p,height:O,update(m){fe=m,n.bindTexture(n.TEXTURE_2D,a.tex),n.texSubImage2D(n.TEXTURE_2D,0,0,0,p,O,pe,Te,m),w&&n.generateMipmap(n.TEXTURE_2D)},dispose(){n.deleteTexture(a.tex),g.delete(a)},_make(){a.tex=n.createTexture(),n.bindTexture(n.TEXTURE_2D,a.tex),n.texImage2D(n.TEXTURE_2D,0,we,p,O,0,pe,Te,fe),w&&n.generateMipmap(n.TEXTURE_2D),D(n.TEXTURE_2D,Z==="depth"&&!ye?"nearest":ce,Ae,w),ye&&(n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_FUNC,n.LEQUAL))}};return a._make(),g.add(a),a}function ue({size:p,width:O=p,height:se=p,depth:Z=p,data:ce,filter:Ae="linear",wrap:ye="repeat",format:w="r8"}){let[we,pe,Te]=s[w],fe=ce,a={tex:null,target:n.TEXTURE_3D,width:O,height:se,depth:Z,update(m){fe=m,n.bindTexture(n.TEXTURE_3D,a.tex),n.texSubImage3D(n.TEXTURE_3D,0,0,0,0,O,se,Z,pe,Te,m)},dispose(){n.deleteTexture(a.tex),g.delete(a)},_make(){a.tex=n.createTexture(),n.bindTexture(n.TEXTURE_3D,a.tex),n.texImage3D(n.TEXTURE_3D,0,we,O,se,Z,0,pe,Te,fe),D(n.TEXTURE_3D,Ae,ye)}};return a._make(),g.add(a),a}function me(p){let O=p._gpu;return!O||O.gl!==n?(O=p._gpu=p.depth?ue({width:p.width,height:p.height,depth:p.depth,data:p.data,filter:p.filter,wrap:p.wrap,format:p.format}):ne(p),O.version=p.version,O.gl=n):O.version!==p.version&&(O.update(p.data),O.version=p.version),O}function ae(p,O,{format:se="rgba16f",depth:Z=!1,samples:ce=0,filter:Ae="linear",wrap:ye="clamp"}={}){p=Math.max(1,p|0),O=Math.max(1,O|0),se==="rgba16f"&&!S&&(se="rgba8");let w=Z==="shadow",we=[],pe={width:p,height:O,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){we.forEach(Te=>Te()),we=[],pe.texture?.dispose(),pe.depthTexture?.dispose(),g.delete(pe)},_make(){let Te=n.createFramebuffer();if(we=[()=>n.deleteFramebuffer(Te)],pe.fbo=pe.draw=Te,pe.dirty=!1,n.bindFramebuffer(n.FRAMEBUFFER,Te),w?(n.drawBuffers([n.NONE]),n.readBuffer(n.NONE)):n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,pe.texture.tex,0),pe.depthTexture)n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,pe.depthTexture.tex,0);else if(Z){let fe=n.createRenderbuffer();we.push(()=>n.deleteRenderbuffer(fe)),n.bindRenderbuffer(n.RENDERBUFFER,fe),n.renderbufferStorage(n.RENDERBUFFER,n.DEPTH_COMPONENT24,p,O),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,fe)}if(ce>0&&!w){let fe=n.createFramebuffer(),a=n.createRenderbuffer(),m=Math.min(ce,n.getParameter(n.MAX_SAMPLES));n.bindFramebuffer(n.FRAMEBUFFER,fe),n.bindRenderbuffer(n.RENDERBUFFER,a),n.renderbufferStorageMultisample(n.RENDERBUFFER,m,s[se][0],p,O),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,a);let f=null;Z&&(f=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,f),n.renderbufferStorageMultisample(n.RENDERBUFFER,m,n.DEPTH_COMPONENT24,p,O),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,f)),n.checkFramebufferStatus(n.FRAMEBUFFER)===n.FRAMEBUFFER_COMPLETE?(pe.draw=fe,pe.resolveBits=n.COLOR_BUFFER_BIT|(Z==="texture"?n.DEPTH_BUFFER_BIT:0),we.push(()=>{n.deleteFramebuffer(fe),n.deleteRenderbuffer(a),f&&n.deleteRenderbuffer(f)})):(n.deleteFramebuffer(fe),n.deleteRenderbuffer(a),f&&n.deleteRenderbuffer(f))}n.bindFramebuffer(n.FRAMEBUFFER,c?c.draw:null)}};return w||(pe.texture=ne({width:p,height:O,format:se,filter:Ae,wrap:ye})),(Z==="texture"||w)&&(pe.depthTexture=ne({width:p,height:O,format:"depth",compare:w,filter:w?"linear":"nearest"})),pe._make(),g.add(pe),pe}function ke(p){!p||p.draw===p.fbo||!p.dirty||(n.bindFramebuffer(n.READ_FRAMEBUFFER,p.draw),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,p.fbo),n.blitFramebuffer(0,0,p.width,p.height,0,0,p.width,p.height,p.resolveBits,n.NEAREST),p.dirty=!1)}function J(p=null){p!==c&&ke(c),c=p,n.bindFramebuffer(n.FRAMEBUFFER,p?p.draw:null),n.viewport(0,0,p?p.width:u,p?p.height:h),p&&(p.dirty=!0)}function oe(p=0,O=0,se=0,Z=1,ce=!0){n.colorMask(!0,!0,!0,!0),n.depthMask(!0),n.clearColor(p,O,se,Z),n.clear(n.COLOR_BUFFER_BIT|(ce?n.DEPTH_BUFFER_BIT:0)),q.depthWrite=!0,q.colorWrite=!0}let q={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function xe(p){q.blend!==p.blend&&(q.blend=p.blend,p.blend?(n.enable(n.BLEND),p.blend==="add"?n.blendFunc(n.ONE,n.ONE):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)):n.disable(n.BLEND)),q.depthTest!==p.depthTest&&(q.depthTest=p.depthTest,p.depthTest?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),n.depthFunc(n.LEQUAL)),q.depthWrite!==p.depthWrite&&(q.depthWrite=p.depthWrite,n.depthMask(p.depthWrite)),q.colorWrite!==p.colorWrite&&(q.colorWrite=p.colorWrite,n.colorMask(p.colorWrite,p.colorWrite,p.colorWrite,p.colorWrite)),q.cull!==p.cull&&(q.cull=p.cull,p.cull==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(p.cull==="front"?n.FRONT:n.BACK)));let O=p.polygonOffset;q.offset!==O&&(q.offset=O,O?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(O[0],O[1])):n.disable(n.POLYGON_OFFSET_FILL))}function le(p,O){for(let se of p.uniforms){let Z=O[se.name];if(!Z)continue;let ce=typeof Z=="function"?Z():Z.peek?Z.peek():Z.value;se.sampler?(n.activeTexture(n.TEXTURE0+se.sampler.unit),n.bindTexture(se.sampler.target,ce?ce.tex||me(ce).tex:null),n.uniform1i(se.loc,se.sampler.unit)):ce!=null&&se.set(ce)}}function ge(p,O){let se=ie(p,O),Z=p.count,ce=p.mode==="lines"?n.LINES:p.mode==="points"?n.POINTS:n.TRIANGLES;if(p.instances!==void 0){if(p.instances<=0)return;p.index?n.drawElementsInstanced(ce,Z,se,0,p.instances):n.drawArraysInstanced(ce,0,Z,p.instances),ce===n.TRIANGLES&&(l.triangles+=Z/3*p.instances)}else p.index?n.drawElements(ce,Z,se,0):n.drawArrays(ce,0,Z),ce===n.TRIANGLES&&(l.triangles+=Z/3);l.calls++}let be=null,P=0;function W(p,O){O&&O._stamp!==P&&(O._stamp=P,O.update()),be??(be=new Ze({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),n.activeTexture(n.TEXTURE0+p.sampler.unit),n.bindTexture(n.TEXTURE_2D,me(O?O.texture:be).tex),n.uniform1i(p.loc,p.sampler.unit)}let ee=[];function Ce(p){if(p.visible){p.geometry&&p.material&&ee.push(p);for(let O of p.children)Ce(O)}}function Ne(p,O,{override:se=null,layers:Z=1}={}){if(!T){p.updateWorld(null),P++,ee.length=0,Ce(p),ee.sort((ce,Ae)=>!!ce.material.blend-!!Ae.material.blend||ce.order-Ae.order);for(let ce of ee){if(!(ce.layers&Z))continue;let Ae=se||ce.material,ye=Q(Ae);d!==ye&&(n.useProgram(ye.handle),d=ye),xe(Ae);let w=ye.builtin;w.modelMatrix&&w.modelMatrix.set(ce.world),w.viewMatrix&&w.viewMatrix.set(O.view),w.projectionMatrix&&w.projectionMatrix.set(O.projection),w.cameraPosition&&w.cameraPosition.set(O.position),w.tBones&&W(w.tBones,ce.skin),le(ye,Ae.uniforms),ge(ce.geometry,ye)}n.bindVertexArray(null)}}function ve(p,O){if(T)return;let se=Q(O);d!==se&&(n.useProgram(se.handle),d=se),xe(O),se.builtin.tBones&&W(se.builtin.tBones,null),le(se,O.uniforms),ge(p,se),n.bindVertexArray(null)}return{gl:n,canvas:e,stats:l,texture:ne,texture3D:ue,target:ae,setTarget:J,clear:oe,render:Ne,draw:ve,program:Q,_k:{use(p){let O=Q(p);return d!==O&&(n.useProgram(O.handle),d=O),le(O,p.uniforms),O},bind:ie,gpu:re},get lost(){return T},onRestore(p){return k.add(p),()=>k.delete(p)},setSize(p,O){u=e.width=Math.max(1,Math.round(p)),h=e.height=Math.max(1,Math.round(O)),c||n.viewport(0,0,u,h)},get width(){return u},get height(){return h},dispose(){for(let p of r.values())n.deleteProgram(p.handle);r.clear(),n.getExtension("WEBGL_lose_context")?.loseContext()}}}function tn(e,t,o=10,{top:i=e,open:n=!1}={}){let s=t/2,r=[];for(let l=0;l<o;l++){let c=l/o*Math.PI*2,u=(l+1)/o*Math.PI*2,h=Math.sin(c),d=Math.cos(c),T=Math.sin(u),S=Math.cos(u),b=h*e,g=d*e,k=T*e,F=S*e,B=h*i,Q=d*i,re=T*i,ie=S*i;e>0&&r.push(b,-s,g,k,-s,F,re,s,ie),i>0&&r.push(b,-s,g,re,s,ie,B,s,Q),!n&&(i>0&&r.push(0,s,0,B,s,Q,re,s,ie),e>0&&r.push(0,-s,0,k,-s,F,b,-s,g))}return r}function nn(e=1,t=2){let o=(1+Math.sqrt(5))/2,i=[],n=t+1,s=[[-1,o,0],[1,o,0],[-1,-o,0],[1,-o,0],[0,-1,o],[0,1,o],[0,-1,-o],[0,1,-o],[o,0,-1],[o,0,1],[-o,0,-1],[-o,0,1]],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],l=(u,h,d)=>[u[0]+(h[0]-u[0])*d,u[1]+(h[1]-u[1])*d,u[2]+(h[2]-u[2])*d],c=u=>{let h=e/Math.hypot(u[0],u[1],u[2]);i.push(u[0]*h,u[1]*h,u[2]*h)};for(let u=0;u<r.length;u+=3){let h=s[r[u]],d=s[r[u+1]],T=s[r[u+2]],S=[];for(let b=0;b<=n;b++){let g=l(h,T,b/n),k=l(d,T,b/n),F=n-b,B=[];for(let Q=0;Q<=F;Q++)B.push(F===0?g:l(g,k,Q/F));S.push(B)}for(let b=0;b<n;b++)for(let g=0;g<2*(n-b)-1;g++){let k=g>>1;g%2===0?(c(S[b][k+1]),c(S[b+1][k]),c(S[b][k])):(c(S[b][k+1]),c(S[b+1][k+1]),c(S[b+1][k]))}}return i}function on(e,t){let o=Math.cos(t),i=Math.sin(t);for(let n=0;n<e.length;n+=3){let s=e[n],r=e[n+1];e[n]=s*o-r*i,e[n+1]=s*i+r*o}return e}function rn(e,t=0){let o=e.length/3,i=new Float32Array(e.length),n=new Float32Array(e.length/3);for(let l=0;l<e.length;l+=9){let c=e[l+3]-e[l],u=e[l+4]-e[l+1],h=e[l+5]-e[l+2],d=e[l+6]-e[l],T=e[l+7]-e[l+1],S=e[l+8]-e[l+2];n[l/3]=u*S-h*T,n[l/3+1]=h*d-c*S,n[l/3+2]=c*T-u*d}if(t<=0){for(let l=0;l<o;l++){let c=Math.floor(l/3)*3,u=Math.hypot(n[c],n[c+1],n[c+2])||1;i[l*3]=n[c]/u,i[l*3+1]=n[c+1]/u,i[l*3+2]=n[c+2]/u}return i}let s=Math.cos(t*Math.PI/180),r=new Map;for(let l=0;l<o;l++){let c=Math.round(e[l*3]*1e4)+","+Math.round(e[l*3+1]*1e4)+","+Math.round(e[l*3+2]*1e4),u=r.get(c);u?u.push(l):r.set(c,[l])}for(let l of r.values())for(let c of l){let u=Math.floor(c/3)*3,h=Math.hypot(n[u],n[u+1],n[u+2])||1,d=0,T=0,S=0;for(let g of l){let k=Math.floor(g/3)*3,F=Math.hypot(n[k],n[k+1],n[k+2]);F>0&&(n[u]*n[k]+n[u+1]*n[k+1]+n[u+2]*n[k+2])/(h*F)>=s&&(d+=n[k],T+=n[k+1],S+=n[k+2])}let b=Math.hypot(d,T,S)||1;i[c*3]=d/b,i[c*3+1]=T/b,i[c*3+2]=S/b}return i}var Do=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Wn=null,Bo=()=>Wn||(Wn=new Ve({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function Nt(e,t={},{defines:o={},blend:i=null}={}){let n=Ke({vertex:Do,fragment:e,uniforms:t,defines:o,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:n,uniforms:t,render(s,r=null){s.setTarget(r),s.draw(Bo(),n)}}}var mt=4;function Rt(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let t=e;if(typeof e=="string"){let o=e.replace("#","");o.length===3&&(o=o[0]+o[0]+o[1]+o[1]+o[2]+o[2]),t=parseInt(o,16)}return t=Number(t)||0,[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]}function Oe(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Rt(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4))}function Oo(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(t=>t<=.0031308?t*12.92:1.055*Math.pow(t,1/2.4)-.055):Rt(e)}function an(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:Se.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(mt*4)},uPointLight:{value:new Float32Array(mt*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},t=null,o=[0,0,0],i=[0,0,0],n=[0,0,0],s=null,r=null,l=[5,10,5],c=[0,0,0],u=()=>{for(let d=0;d<3;d++)e.uSkyLight.value[d]=i[d]+o[d],e.uGroundLight.value[d]=n[d]+o[d]},h={uniforms:e,_lit:[],_env:null,sky(d="#ffffff",T="#000000",S=1){return i=Oe(d).map(b=>b*S),n=Oe(T).map(b=>b*S),u(),h},ambient(d="#ffffff",T=0){return o=Oe(d).map(S=>S*T),u(),h},sun(d=[5,10,5],T="#ffffff",S=1,b=[0,0,0]){let g=[d[0]-b[0],d[1]-b[1],d[2]-b[2]],k=Math.hypot(g[0],g[1],g[2])||1,F=Oe(T);return e.uSunDir.value=[g[0]/k,g[1]/k,g[2]/k],e.uSunLight.value=[F[0]*S,F[1]*S,F[2]*S],l=[d[0],d[1],d[2]],c=[b[0],b[1],b[2]],h},point(d,T,S="#ffffff",b=1,g=0,k=2){if(d<0||d>=mt)return h;let F=Oe(S);return e.uPointPos.value.set([T[0],T[1],T[2],g],d*4),e.uPointLight.value.set([F[0]*b,F[1]*b,F[2]*b,k],d*4),h},fog(d,{near:T=0,far:S=0,density:b=0}={}){return t=d??null,e.uFog.value=d==null?[0,0,0]:[T,S,b],h.toScreen(e.uScreen.value>.5)},castShadows(d,T,{size:S=1024,extent:b=10,near:g=.5,far:k=200,layers:F=2,bias:B=.04}={}){(!s||s.size!==S||s.gl!==d.gl)&&(s?.target.dispose(),s={size:S,gl:d.gl,target:d.target(S,S,{depth:"shadow"}),camera:new nt,depth:qn()});let Q=e.uSunDir.value,re=s.camera,ie=Math.hypot(l[0]-c[0],l[1]-c[1],l[2]-c[2])||20;return re.ortho(-b,b,-b,b,g,k),re.place([c[0]+Q[0]*ie,c[1]+Q[1]*ie,c[2]+Q[2]*ie],c,Math.abs(Q[1])>.99?[0,0,1]:[0,1,0]),d.setTarget(s.target),d.clear(0,0,0,0),d.render(T,re,{override:s.depth,layers:F}),e.uSunVP.value.set(re.viewProjection),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/S,B],h},noShadows(d){return(!r||r.gl!==d.gl)&&(r={gl:d.gl,tex:d.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=r.tex,e.uSunShadow.value=[0,0,0],h},dispose(){s?.target.dispose(),r?.tex.dispose(),s=r=null},toScreen(d){return e.uScreen.value=d?1:0,t!=null&&(e.uFogColor.value=d?Oo(t):Oe(t)),h}};return h}var Vn=`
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
${Vn}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;var qn=()=>Ke({vertex:Io,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var Uo=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var Ho=.1,qe=[],Ht=new Set,gt=Le(!1),jt=null,Pt=0,wt=0,sn=1,un=!1;function cn(e){if(!qe.length)return;let t=qe.slice();Xt(()=>{for(let o of t)if(!o.dead)try{o.fn(e,wt)}catch(i){console.error("[Clarity frame]",i)}})}function ln(e,t){for(let o of[...Ht])try{o.render(e,t)}catch(i){console.error("[Clarity renderer]",i)}}function jo(){if(un||qe.length&&!gt.peek())return!0;for(let e of Ht)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Ft(){jt==null&&(jt=Uo(Go))}function Go(e){jt=null;let t=Pt?Math.max(0,(e-Pt)/1e3):0;Pt=e,un=!1;let o=gt.peek(),i=o?0:Math.min(t,Ho)*sn;o||(wt+=i,cn(i)),ln(i,!o&&qe.length>0),jo()?Ft():Pt=0}function fn(e,t={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let o={fn:e,priority:Number(t.priority)||0,dead:!1},i=qe.findIndex(s=>s.priority>o.priority);i<0&&(i=qe.length),qe.splice(i,0,o);let n=()=>{if(o.dead)return;o.dead=!0;let s=qe.indexOf(o);s>=0&&qe.splice(s,1)};return Tn()&&St(n),Ft(),n}var ot={get paused(){return gt.get()},pause(){gt.set(!0)},resume(){gt.peek()&&(gt.set(!1),Pt=0,Ft())},toggle(){gt.peek()?ot.resume():ot.pause()},get timeScale(){return sn},set timeScale(e){let t=Number(e);sn=Number.isFinite(t)&&t>=0?t:1},get elapsed(){return wt},set elapsed(e){let t=Number(e);Number.isFinite(t)&&t>=0&&(wt=t)},get running(){return jt!=null},get callbacks(){return qe.length},step(e=1/60){let t=Math.max(0,Number(e)||0);wt+=t,cn(t),ln(t,qe.length>0)},advance(e,t=1/60){let o=Math.max(1e-4,Number(t)||.016666666666666666),i=Math.max(0,Number(e)||0),n=0;for(;i>1e-9&&n<1e6;){let s=Math.min(o,i);wt+=s,cn(s),i-=s,n++}return ln(0,qe.length>0),n},request(){un=!0,Ft()}};function Kn(e){return Ht.add(e),Ft(),()=>{Ht.delete(e)}}var dn="clarity-gl",Lt=2,Xn=e=>Ut(e)||typeof e=="function",Qe=e=>Ut(e)?e.get():typeof e=="function"?e():e;function Be(e,t,o){t!==void 0&&(Xn(t)?ze(()=>{let i=Qe(t);Et(()=>o(i)),e.__glctx?.invalidate()}):o(t))}function vt(e){return Ut(e)&&(e=e.peek()),typeof e=="function"?e:null}var ut=(e,t=0)=>{let o=Number(e);return Number.isFinite(o)?o:t};function Qo(e,t){if(t!=null){if(typeof t=="number"){e[0]=e[1]=e[2]=t;return}if(Array.isArray(t)){e[0]=ut(t[0]),e[1]=ut(t[1]),e[2]=ut(t[2]);return}"x"in t&&(e[0]=ut(t.x)),"y"in t&&(e[1]=ut(t.y)),"z"in t&&(e[2]=ut(t.z))}}function Wo(e){let t=e.parentElement;for(;t&&!t.__glnode;)t=t.parentElement;return t}function Jn(e){let t=e.__glnode;if(!t||e.__glkind==="scene")return;let o=Wo(e);if(!o){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}t.parent!==o.__glnode&&o.__glnode.add(t),e.__glparent=o.__glnode,e.__glctx=o.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function Zn(e){let t=e.__glnode;!t||e.__glkind==="scene"||(e.__glparent&&t.parent===e.__glparent&&e.__glparent.remove(t),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var Yn=!1;function hn(e,t){!Yn&&typeof customElements<"u"&&(customElements.get(dn)||customElements.define(dn,class extends HTMLElement{connectedCallback(){Jn(this)}disconnectedCallback(){Zn(this)}}),Yn=!0);let o=document.createElement(dn);return o.setAttribute("data-kind",e),o.style.display="none",o.__glnode=t,o.__glkind=e,t.kind??(t.kind=e),t._el=o,o}function pn(e,t){let o=t==null?[]:Array.isArray(t)?t:typeof t=="object"&&"default"in t&&!t.nodeType?t.default:[t],i=pt(o);i&&e.appendChild(i)}var Vo=/^(position|rotation|scale)-([xyz])$/,qo=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|focus|blur|key(?:down|up))$/i;function Ko(e,t,o){let i=hn(e,t);Be(i,o.name,s=>{t.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",t.name)});for(let s of["position","rotation","scale"])o[s]!==void 0&&Be(i,o[s],r=>Qo(t[s],r));for(let s of Object.keys(o)){let r=Vo.exec(s),l=!r&&qo.exec(s),c=l&&vt(o[s]);if(r)Be(i,o[s],u=>{t[r[1]]["xyz".indexOf(r[2])]=ut(u)});else if(c){let u=l[1].toLowerCase().replace("double","dbl");(t.on??(t.on={}))[u]=c,/^(focus|blur|key)/.test(u)||(i.__glon=!0)}}for(let s of["label","role","focusable","aria"])o[s]!==void 0&&Be(i,o[s],r=>{(t.a11y??(t.a11y={}))[s]=r});Be(i,o.pickable,s=>{t.pickable=s!==!1}),Be(i,o.visible,s=>{t.visible=s!==!1}),Be(i,o.castShadow,s=>{t.layers=s?t.layers|Lt:t.layers&~Lt}),Be(i,o.renderOrder,s=>{t.order=ut(s)});let n=o.ref;return typeof n=="function"?n(t):n&&n._type==="signal"?n.set(t):n&&typeof n=="object"&&"current"in n&&(n.current=t),i}function mn(e={}){return bt(()=>{let t=Ko("primitive",Qe(e.object)??new Fe,{...e,object:void 0});return Xn(e.object)&&Be(t,e.object,o=>{let i=o??new Fe;if(t.__glnode===i)return;let n=t.isConnected&&t.__glparent;n&&Zn(t),t.__glon&&(i.on=t.__glnode.on),t.__glnode=i,n&&Jn(t)}),pn(t,e.children),t},"Primitive")}function gn(e={}){return bt(()=>{let t=document.createElement("div");t.className="clarity-scene"+(e.class?" "+Qe(e.class):""),t.style.position="relative",t.style.width="100%",t.style.height="100%",t.style.overflow="hidden";let o=document.createElement("canvas");o.style.display="block",o.style.width="100%",o.style.height="100%",o.style.outline="none",t.appendChild(o);let i=new nt,n=Qe(e.camera)||{};i.perspective(n.fov??50,1,n.near??.1,n.far??1e3);let s=e.root||new Fe,r=Qe(e.lights)||an(),l=Qe(e.quality),c=null,u=null,h=!1,d=!0,T=0,S=null,b=null,g=[0,0,0],k=!1,F=null,B=!1,Q=null,re=null,ie=new Set,D={canvas:o,el:t,camera:i,scene:s,lights:r,get renderer(){return c},get effects(){return u},get renders(){return T},get stats(){return c?c.stats:null},invalidate(){d=!0,c&&ot.request()},render(){c&&ge(0)},screenshot(P="image/png",W){return D.render(),c?o.toDataURL(P,W):""},announce(P,W){Q?Q.announce(P,W):re=[P,W]},get a11y(){return Q}};t.__glscene=D;let ne=new Set,ue={lights:r,camera:i,canvas:o,invalidate:D.invalidate,beforeRender(P){return ne.add(P),()=>ne.delete(P)},_attached(P){P.__glon&&!e.events&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),P.__glnode.a11y&&P.__glkind!=="text"&&!e.a11y&&!t.__glwarned&&(t.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),me(P.__glnode,W=>{W.light&&ie.add(W)})},_detached(P){me(P.__glnode,W=>ie.delete(W))}},me=(P,W)=>{W(P);for(let ee of P.children)me(ee,W)},ae=hn("scene",s);ae.__glctx=ue;let ke=[0,2,6],J=[0,0,0];i.place(ke,J),Be(ae,e.camera,P=>{P&&((P.fov!=null||P.near!=null||P.far!=null)&&i.perspective(P.fov??i.fov,i.aspect,P.near??i.near,P.far??i.far),P.position&&(ke[0]=P.position[0],ke[1]=P.position[1],ke[2]=P.position[2]),P.lookAt&&(J[0]=P.lookAt[0],J[1]=P.lookAt[1],J[2]=P.lookAt[2]),(P.position||P.lookAt)&&i.place(ke,J))}),Be(ae,e.background,P=>{g=P==null||P===!1?[0,0,0]:Rt(P)}),Be(ae,e.fog,P=>{P?r.fog(P.color??"#000000",{near:P.near??0,far:P.far??0,density:P.density??0}):r.fog(null)}),Be(ae,e.shadows,P=>{k=!!P}),Be(ae,e.label,P=>{P==null||P===""?(o.removeAttribute("aria-label"),o.removeAttribute("role")):(o.setAttribute("role","img"),o.setAttribute("aria-label",String(P)))});let oe;Be(ae,e.announce,P=>{P!==oe&&(oe=P,P!=null&&P!==""&&D.announce(P))}),l&&Be(ae,l.level,()=>be()),pn(ae,e.children),t.appendChild(ae);let q=[0,0,0];function xe(){s.updateWorld(null);let P=null,W=null,ee=null,Ce=0;for(let Ne of ie){let ve=Ne.light;Ne.visible&&(ve.kind==="sky"?P=ve:ve.kind==="ambient"?W=ve:ve.kind==="sun"?ee=Ne:ve.kind==="point"&&Ce<mt&&(q[0]=Ne.world[12],q[1]=Ne.world[13],q[2]=Ne.world[14],r.point(Ce++,q,ve.color,ve.intensity,ve.distance,ve.decay)))}for(;Ce<mt;Ce++)r.point(Ce,q,"#000000",0);P?r.sky(P.color,P.groundColor,P.intensity):r.sky("#000000","#000000",0),W?r.ambient(W.color,W.intensity):r.ambient("#000000",0),ee?r.sun([ee.world[12],ee.world[13],ee.world[14]],ee.light.color,ee.light.intensity,ee.light.target):r.sun([0,1,0],"#000000",0),ee&&ee.light.castShadow&&k&&(!l||l.get("shadows"))?r.castShadows(c,s,{size:l?Math.min(ee.light.mapSize,l.get("shadowMapSize")):ee.light.mapSize,extent:ee.light.extent,layers:Lt}):r.noShadows(c)}D.light=xe;let le=()=>u&&(B||!l||l.get("effects"))?u:null;function ge(P){xe(),l?.tick();for(let W of ne)W(P,c);le()?u.render(P):(c.setTarget(null),c.clear(g[0],g[1],g[2],1),c.render(s,i)),c.stats.frames++,T++,Q?.place()}function be(){if(!c)return;let P=t.clientWidth||300,W=t.clientHeight||150,ee=Math.min(globalThis.devicePixelRatio||1,Number(Qe(e.dpr))||2)*(l&&!B?l.get("scale"):1);r.toScreen(!le()),c.setSize(P*ee,W*ee),i.perspective(i.fov,P/W,i.near,i.far),u?.setPixelRatio?.(ee),u?.setSize?.(P,W),D.invalidate()}return Cn(async()=>{try{c=en(o,{antialias:!!Qe(e.antialias),alpha:!!Qe(e.alpha)})}catch(ve){console.error(ve?.message??ve);return}c.onRestore(()=>D.invalidate()),r.noShadows(c);let P=vt(e.effects),W=vt(e.upscale),ee=P||W;if(P&&W&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),ee){try{u=await ee({renderer:c,scene:s,camera:i,canvas:o,lights:r,quality:l,invalidate:D.invalidate,background:()=>g}),B=!!u&&!P}catch(ve){console.error("[clarity-gl] the lens failed, drawing without it:",ve?.message??ve),u=null}if(h){u?.dispose?.();return}}typeof ResizeObserver<"u"?(b=new ResizeObserver(()=>be()),b.observe(t)):addEventListener("resize",be),be(),S=Kn({needsFrame:()=>d||Qe(e.frameloop)==="always",render(ve,p){if(!c)return;let O=Qe(e.frameloop)??"auto";(d||O==="always"||O==="auto"&&p)&&(d=!1,ge(ve))}});let Ce=vt(e.a11y);Ce&&(Q=Ce({canvas:o,el:t,camera:i,scene:s}),re&&(Q.announce(...re),re=null));let Ne=vt(e.events);if(Ne){let ve=Ne({canvas:o,camera:i,scene:s,cursor:()=>Qe(e.cursor)!==!1});F=ve.stop,D.pick=ve.pick}D.invalidate(),vt(e.onCreated)?.(D)}),St(()=>{h=!0,S?.(),b?.disconnect(),F?.(),Q?.stop(),Q=null,!b&&typeof removeEventListener=="function"&&removeEventListener("resize",be),u?.dispose?.(),u=null,r.dispose(),c?.dispose(),c=null}),t},"Scene")}var _t=.016666666666666666,Yo=3,vn=.34,An=1.7;function Gt(e=1){let t=e>>>0||1;return()=>(t^=t<<13,t^=t>>>17,t^=t<<5,(t>>>0)/4294967296)}var Ye=(e,t)=>{let o=Math.hypot(e,t);return .07*o*o+(o>An?.32*(o-An)*(o-An):0)};function $n(e,{seed:t=7,spacing:o=.06}={}){let i=Gt(t),n=[],s=0;for(let a of e){let m=Math.max(12,Math.round(a.length/o)+1);n.push({sp:a,start:s,n:m,spacing:a.length/(m-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:a.speed,bias:0,biasT:0}),s+=m}let r=new Float32Array(s*3),l=new Float32Array(s*3),c=new Float32Array(s),u=new Float32Array(s),h=new Uint16Array(s),d=new Uint16Array(s),T=new Uint8Array(s),S=(a,m)=>{let f=a.radius;if(m>.78)return f*(.18+.82*Math.pow((1-m)/.22,.85));let v=a.headLen*f/a.length;return m<v?f*(.82+.25*Math.sin(Math.PI*Math.min(1,m/v))):m<v*1.6?f*.86:f*(.9+.1*Math.sin(Math.PI*Math.min(1,(m-v)/.6)))};n.forEach((a,m)=>{a.bendMax=new Float32Array(a.n),a.strut=[new Float32Array(a.n),new Float32Array(a.n)];let f=a.sp.radius;a.nHead=Math.max(2,Math.round(a.sp.headLen*f/a.spacing)),a.trailTurn=a.spacing/(2.2*f),a.neck=Math.min(a.n-2,Math.max(a.nHead+6,Math.round(Math.sqrt(15*(2.4*f+.06)*f)/a.spacing)));for(let v=0;v<a.n;v++){let L=a.start+v;h[L]=m,d[L]=v;let I=S(a.sp,v/(a.n-1));c[L]=I,u[L]=1/(.4+(a.sp.radius/.1)**2);let de=Math.max(2,Math.round(a.sp.headLen*a.sp.radius/a.spacing)),X=v<=de+3?a.sp.radius*1.25:Math.max(I,a.sp.radius*.6),A=Math.min(1.1,a.spacing/(X*2.3));a.bendMax[v]=a.spacing*Math.sin(A/2);let M=a.spacing/A;a.strut[0][v]=2*M*Math.sin(Math.min(Math.PI/2,2*a.spacing/(2*M)))*.98,a.strut[1][v]=2*M*Math.sin(Math.min(Math.PI/2,3*a.spacing/(2*M)))*.98}}),n.forEach((a,m)=>{let f=(i()-.5)*.5,v=(i()-.5)*.5,L=i()*Math.PI*2,I=Math.max(.25+i()*.3,a.sp.radius*2.6),de=i()<.5?1:-1,X=.25+m*.22;for(let z=0;z<a.n;z++){let y=(a.start+z)*3,x=a.spacing/Math.max(.2,I);L+=de*x,I=Math.min(1,I+.0035+(i()-.5)*.004),r[y]=f+Math.cos(L)*I,r[y+2]=v+Math.sin(L)*I,r[y+1]=X+Math.sin(z*.11+m)*.06}let A=a.start*3,M=(a.start+1)*3;a.heading=Math.atan2(r[A+2]-r[M+2],r[A]-r[M]),b(a)}),l.set(r);function b(a){let m=a.n+16;a.trail||(a.trail=new Float32Array(m*3)),a.trailLen=0,a.trailHead=0,a.tp=null;for(let f=a.n-1;f>=1;f--)g(a,r[(a.start+f)*3],r[(a.start+f)*3+1],r[(a.start+f)*3+2],!0)}function g(a,m,f,v,L=!1){if(!Number.isFinite(m+f+v))return!1;if(!L&&a.trailLen>=2){let I=F(a,0),de=F(a,1),X=a.trail,A=X[I]-X[de],M=X[I+1]-X[de+1],z=X[I+2]-X[de+2],y=Math.hypot(A,M,z),x=m-X[I],E=f-X[I+1],R=v-X[I+2],C=Math.hypot(x,E,R);if(y>1e-6&&C>1e-6){A/=y,M/=y,z/=y,x/=C,E/=C,R/=C;let H=Math.max(-1,Math.min(1,A*x+M*E+z*R)),N=Math.acos(H),Y=Math.min(C,a.spacing*1.25),te=a.trailTurn*(Y/a.spacing);if(N>te){if(N>1.75)return!1;let j=x-A*H,_=E-M*H,K=R-z*H,G=Math.hypot(j,_,K)||1;j/=G,_/=G,K/=G;let U=a.spacing/a.trailTurn,$=X[I]+j*U-m,he=X[I+1]+_*U-f,_e=X[I+2]+K*U-v;if($*$+he*he+_e*_e<U*U*.96)return!1;let Ee=Math.cos(te),We=Math.sin(te);m=X[I]+(A*Ee+j*We)*Y,f=X[I+1]+(M*Ee+_*We)*Y,v=X[I+2]+(z*Ee+K*We)*Y}else C>Y&&(m=X[I]+x*Y,f=X[I+1]+E*Y,v=X[I+2]+R*Y)}}return k(a,m,f,v),!0}function k(a,m,f,v){let L=a.trail.length/3;a.trailHead=(a.trailHead+1)%L;let I=a.trailHead*3;a.trail[I]=m,a.trail[I+1]=f,a.trail[I+2]=v,a.trailLen=Math.min(L,a.trailLen+1)}function F(a,m){let f=a.trail.length/3;return((a.trailHead-Math.min(m,a.trailLen-1))%f+f)%f*3}let B=16,Q=10,re=16,ie=-B*vn/2,D=-.6,ne=-re*vn/2,ue=B*Q*re,me=new Int32Array(ue+1),ae=new Int32Array(s),ke=new Int32Array(s),J=(a,m,f)=>Math.max(0,Math.min(f-1,Math.floor((a-m)/vn)));function oe(){me.fill(0);for(let m=0;m<s;m++){let f=(J(r[m*3+1],D,Q)*re+J(r[m*3+2],ne,re))*B+J(r[m*3],ie,B);ae[m]=f,me[f+1]++}for(let m=0;m<ue;m++)me[m+1]+=me[m];let a=me.slice(0,ue);for(let m=0;m<s;m++)ke[a[ae[m]]++]=m}function q(){oe(),T.fill(0);for(let a=0;a<s;a++){let m=r[a*3],f=r[a*3+1],v=r[a*3+2],L=J(m,ie,B),I=J(f,D,Q),de=J(v,ne,re),X=h[a],A=d[a];for(let M=-1;M<=1;M++){let z=I+M;if(!(z<0||z>=Q))for(let y=-1;y<=1;y++){let x=de+y;if(!(x<0||x>=re))for(let E=-1;E<=1;E++){let R=L+E;if(R<0||R>=B)continue;let C=(z*re+x)*B+R;for(let H=me[C];H<me[C+1];H++){let N=ke[H];if(N<=a)continue;let Y=c[a]+c[N];if(h[N]===X&&Math.abs(d[N]-A)*n[X].spacing<Y*1.6+.02)continue;let te=r[N*3]-m,j=r[N*3+1]-f,_=r[N*3+2]-v,K=te*te+j*j+_*_;if(K>=Y*Y||K<1e-12)continue;let G=Math.sqrt(K),U=(Y-G)/G,$=u[a]/(u[a]+u[N]);A===0&&n[X].held<0?$*=.5:d[N]===0&&n[h[N]].held<0&&($=1-(1-$)*.5);let he=1-$;r[a*3]-=te*U*$,r[a*3+1]-=j*U*$,r[a*3+2]-=_*U*$,r[N*3]+=te*U*he,r[N*3+1]+=j*U*he,r[N*3+2]+=_*U*he,T[a]=1,T[N]=1,A===0&&(r[a*3+1]+=(Y-G)*.3),d[N]===0&&(r[N*3+1]+=(Y-G)*.3)}}}}}}function xe(){for(let a of n)for(let m=0;m<2*(a.n-1);m++){let f=m<a.n-1?m:2*(a.n-1)-1-m,v=(a.start+f)*3,L=v+3,I=r[L]-r[v],de=r[L+1]-r[v+1],X=r[L+2]-r[v+2],A=Math.hypot(I,de,X)||1e-6,M=(A-a.spacing)/A,z=a.held>=0?.5:f===0?0:.5,y=1-z;r[v]+=I*M*z,r[v+1]+=de*M*z,r[v+2]+=X*M*z,r[L]-=I*M*y,r[L+1]-=de*M*y,r[L+2]-=X*M*y}}function le(){for(let a of n){{let m=a.nHead,f=a.start*3,v=(a.start+m)*3;for(let L=1;L<m;L++){let I=L/m,de=(a.start+L)*3;for(let X=0;X<3;X++)r[de+X]+=(r[f+X]+(r[v+X]-r[f+X])*I-r[de+X])*.6}}for(let m=2;m<=3;m++)for(let f=0;f<a.n-m;f++){let v=(a.start+f)*3,L=v+m*3,I=r[L]-r[v],de=r[L+1]-r[v+1],X=r[L+2]-r[v+2],A=Math.hypot(I,de,X),M=a.strut[m-2][f];if(A>=M||A<1e-7)continue;let z=(A-M)/A*.5,y=f===0&&a.held<0?0:.5,x=1-y;r[v]+=I*z*y*2,r[v+1]+=de*z*y*2,r[v+2]+=X*z*y*2,r[L]-=I*z*x*2,r[L+1]-=de*z*x*2,r[L+2]-=X*z*x*2}for(let m=0;m<2;m++)for(let f=1;f<a.n-1;f++){let v=m===0?f:a.n-1-f,L=(a.start+v-1)*3,I=L+3,de=L+6,X=(r[L]+r[de])*.5,A=(r[L+1]+r[de+1])*.5,M=(r[L+2]+r[de+2])*.5,z=r[I]-X,y=r[I+1]-A,x=r[I+2]-M,E=Math.hypot(z,y,x),R=a.bendMax[v];if(E<=R)continue;let C=(E-R)/E,H=v-1===0&&a.held<0?0:.25;r[I]-=z*C*.5,r[I+1]-=y*C*.5,r[I+2]-=x*C*.5,r[L]+=z*C*H,r[L+1]+=y*C*H,r[L+2]+=x*C*H,r[de]+=z*C*.25,r[de+1]+=y*C*.25,r[de+2]+=x*C*.25}}}function ge(a,m){for(let f=0;f<2;f++){let v=m,L=f===0?1:-1;for(let I=v;I>=0&&I<a.n-1&&I+L>=0&&I+L<a.n;I+=L){let de=(a.start+I)*3,X=(a.start+I+L)*3,A=r[X]-r[de],M=r[X+1]-r[de+1],z=r[X+2]-r[de+2],y=Math.hypot(A,M,z)||1e-6;if(y<=a.spacing*1.02)continue;let x=(y-a.spacing)/y;r[X]-=A*x,r[X+1]-=M*x,r[X+2]-=z*x}}}function be(){for(let a=0;a<s;a++){let m=a*3,f=r[m],v=r[m+2],L=Ye(f,v)+c[a]*.72;r[m+1]<L&&(r[m+1]=L,l[m]+=(r[m]-l[m])*.35,l[m+2]+=(r[m+2]-l[m+2])*.35,T[a]=1);let I=Math.hypot(f,v);I>2.3&&(r[m]*=2.3/I,r[m+2]*=2.3/I)}}let P={active:!1,x:0,y:0,z:0},W={snake:-1,node:-1,x:0,y:0,z:0},ee=0;function Ce(a,m,f){if(a.held>=0)return;let v=a.start*3,L=r[v],I=r[v+2];a.wander+=f*.35,a.goalA+=f*.05*(m%2?1:-1);let de=Math.cos(a.goalA)*a.goalR,X=Math.sin(a.goalA)*a.goalR,A=Math.atan2(X-I,de-L),M=.6,z=Math.hypot(L,I);if(z>.95&&(A=Math.atan2(-I,-L),M=2.4*(z-.95)/.4+.6),a.curious=0,P.active&&a.sp.id!=="gaboon"){let U=Math.hypot(P.x-L,P.z-I);U<1.1&&(a.curious=1-U/1.1,A=Math.atan2(P.z-I,P.x-L),M=1.6*a.curious)}let y=A-a.heading;y=Math.atan2(Math.sin(y),Math.cos(y));let x=Math.sin(a.wander*1.7+m)*.8+Math.sin(a.wander*.63+m*3.1)*.6,E=Math.min(1.6,Math.max(.18,a.adv/(2.4*a.sp.radius)));a.biasT>0&&(a.biasT-=f),a.heading+=Math.max(-E,Math.min(E,y*M+x*.9+(a.biasT>0?a.bias*2.5:0)))*f,a.nextPause-=f,a.pause>0?(a.pause-=f,a.pause<=0&&(a.nextPause=4+i()*10)):a.nextPause<=0&&(a.pause=1.5+i()*3.5);let R=a.pause>0?0:1;a.speedMul+=(R-a.speedMul)*Math.min(1,f*2.5),a.liftTarget=a.pause>0?.6:a.curious>.2?.8*a.curious:.08,a.lift+=(a.liftTarget-a.lift)*Math.min(1,f*1.5);let C=a.sp.speed*a.speedMul*(1+a.curious*.4);a.want=C*f;let H=Math.cos(a.heading)*C*f,N=Math.sin(a.heading)*C*f;r[v]+=H,l[v]+=H,r[v+2]+=N,l[v+2]+=N,a.moved+=C*f,a.tp||(a.tp=[r[v],r[v+1],r[v+2]]);let Y=Math.min(1,(C*f+.002)/(a.sp.radius*.9));a.tp[0]+=(r[v]-a.tp[0])*Y,a.tp[1]+=(r[v+1]-a.tp[1])*Y,a.tp[2]+=(r[v+2]-a.tp[2])*Y;let te=F(a,0),j=a.tp[0]-a.trail[te],_=a.tp[1]-a.trail[te+1],K=a.tp[2]-a.trail[te+2],G=j*j+_*_+K*K;if(G>=a.spacing*a.spacing&&!g(a,a.tp[0],a.tp[1],a.tp[2])&&G>a.spacing*a.spacing*36){let $=a.tp;b(a),a.tp=$}a.flickRate=1+a.curious*3+(a.pause>0?1:0),a.nextFlick-=f*a.flickRate,a.flick>0&&(a.flick=Math.max(0,a.flick-f*2.2)),a.nextFlick<=0&&(a.flick=1,a.nextFlick=1.2+i()*3)}function Ne(a){if(a.held>=0)return;let m=r[a.start*3],f=r[a.start*3+1],v=r[a.start*3+2],L=0,I=F(a,0),de=Math.cos(a.heading),X=Math.sin(a.heading);for(;L<a.trailLen-2&&L<12&&(m-a.trail[I])*de+(v-a.trail[I+2])*X<a.spacing*.35;)L++,I=F(a,L);let A=a.trail[I],M=a.trail[I+1],z=a.trail[I+2],y=Math.hypot(A-m,M-f,z-v),x=0;for(let N=1;N<a.n;N++){let Y=a.spacing;for(;y-x<Y&&L<a.trailLen-1;)Y-=y-x,m=A,f=M,v=z,L++,I=F(a,L),A=a.trail[I],M=a.trail[I+1],z=a.trail[I+2],y=Math.hypot(A-m,M-f,z-v),x=0;x+=Y;let te=y>1e-6?Math.min(1,x/y):0,j=m+(A-m)*te,_=f+(M-f)*te,K=v+(z-v)*te,G=(a.start+N)*3,U=.22,$=.08,he=(j-r[G])*U,_e=(K-r[G+2])*U,Ee=(_-r[G+1])*$;r[G]+=he,l[G]+=he,r[G+2]+=_e,l[G+2]+=_e,r[G+1]+=Ee,l[G+1]+=Ee}let E=a.neck,R=r[(a.start+E)*3+1],C=a.sp.radius,H=a.lift*C*(a.sp.id==="gaboon"?0:1.2)+a.climb*(.06+C*1.2);for(let N=0;N<E;N++){let Y=(a.start+N)*3+1,te=1-N/E,j=R+H*te*te*(3-2*te);if(r[Y]<j){let _=(j-r[Y])*.12;r[Y]+=_,l[Y]+=_}}}function ve(a=_t){ee+=a;let m=.985;for(let f of n){let v=f.start*3;f.hx0=r[v],f.hz0=r[v+2]}for(let f=0;f<s;f++){let v=f*3,I=n[h[f]].held>=0?m:d[f]===0?0:.55,de=(r[v]-l[v])*I,X=(r[v+1]-l[v+1])*m,A=(r[v+2]-l[v+2])*I;l[v]=r[v],l[v+1]=r[v+1],l[v+2]=r[v+2],r[v]+=de,r[v+1]+=X-14*a*a,r[v+2]+=A}n.forEach((f,v)=>Ce(f,v,a));for(let f of n)Ne(f);if(W.snake>=0){let f=(n[W.snake].start+W.node)*3;r[f]+=(W.x-r[f])*.6,r[f+1]+=(W.y-r[f+1])*.6,r[f+2]+=(W.z-r[f+2])*.6}for(let f=0;f<Yo;f++)xe(),q(),be(),xe(),le();if(xe(),W.snake>=0){let f=n[W.snake],v=(f.start+W.node)*3,L=Math.max(W.y,Ye(W.x,W.z)+c[v/3]),I=W.x-r[v],de=L-r[v+1],X=W.z-r[v+2],A=Math.hypot(I,de,X),M=.05;A>M&&(I*=M/A,de*=M/A,X*=M/A),r[v]+=I,r[v+1]+=de,r[v+2]+=X;for(let z=0;z<6;z++)ge(f,W.node)}for(let f=0;f<s;f++){let v=f*3,L=n[h[f]].held>=0?.06:.022,I=r[v]-l[v],de=r[v+1]-l[v+1],X=r[v+2]-l[v+2],A=Math.hypot(I,de,X);if(A>L){let M=L/A;r[v]=l[v]+I*M,r[v+1]=l[v+1]+de*M,r[v+2]=l[v+2]+X*M}r[v+1]-l[v+1]>.012&&(l[v+1]=r[v+1]-.012)}for(let f of n){if(f.held>=0||f.want<1e-5){f.climb*=.97;continue}let v=f.start*3,L=((r[v]-f.hx0)*Math.cos(f.heading)+(r[v+2]-f.hz0)*Math.sin(f.heading))/f.want;f.block+=((L<.45?1:0)-f.block)*.06,f.climb+=((f.block>.35?1:0)-f.climb)*(f.block>.35?.05:.015),f.adv+=(Math.max(0,L)*f.want/a-f.adv)*.08,f.stuck=f.block>.8?f.stuck+a:0,f.stuck>2.5&&(f.bias=i()<.5?-1:1,f.biasT=3,f.stuck=0)}for(let f of n)if(f.held>=0){let v=f.start*3,L=v+3;f.heading=Math.atan2(r[v+2]-r[L+2],r[v]-r[L])}}let p=0;function O(a){p+=Math.min(a,.1);let m=0;for(;p>=_t&&m<4;)ve(_t),p-=_t,m++;return m===4&&(p=0),m}function se(a,m,f,v,L,I,de=1.25){let X=null;for(let A=0;A<s;A++){let M=r[A*3]-a,z=r[A*3+1]-m,y=r[A*3+2]-f,x=M*v+z*L+y*I;if(x<=0)continue;let E=M-v*x,R=z-L*x,C=y-I*x,H=c[A]*de,N=E*E+R*R+C*C;if(N>H*H)continue;let Y=x-Math.sqrt(H*H-N)/de;(!X||Y<X.t)&&(X={t:Y,snake:h[A],node:d[A],x:a+v*Y,y:m+L*Y,z:f+I*Y})}return X}function Z(a,m,f,v,L){let I=n[a];I.held=m,I.pause=0,W.snake=a,W.node=m,W.x=f,W.y=v,W.z=L}function ce(a,m,f){W.x=a,W.y=m,W.z=f}function Ae(){if(W.snake<0)return;let a=n[W.snake];a.held=-1;let m=a.start*3,f=m+3;a.heading=Math.atan2(r[m+2]-r[f+2],r[m]-r[f]),a.pause=.6,a.liftTarget=.5,b(a),W.snake=-1,W.node=-1}function ye(a,m=0,f=0,v=0){P.active=a,P.x=m,P.y=f,P.z=v}function w(){return Array.from(r,a=>Math.round(a*1e3))}function we(a){if(!a||a.length!==r.length)return!1;for(let m=0;m<r.length;m++)r[m]=a[m]/1e3;l.set(r);for(let m of n){let f=m.start*3,v=f+3;m.heading=Math.atan2(r[f+2]-r[v+2],r[f]-r[v]),m.held=-1,m.pause=0,m.lift=0,m.climb=0,m.block=0,m.stuck=0,b(m)}return!0}function pe(a){let m=Math.round(a/_t);for(let f=0;f<m;f++)ve(_t)}function Te(a){let m=n[a],f=m.start*3;return{x:r[f],y:r[f+1],z:r[f+2]}}function fe(){let a=1/0,m=-1/0,f=0;for(let v=0;v<s;v++)a=Math.min(a,r[v*3+1]),m=Math.max(m,r[v*3+1]),f=Math.max(f,Math.hypot(r[v*3],r[v*3+2]));return{minY:a,maxY:m,maxR:f}}return{snakes:n,pos:r,rad:c,owner:h,index:d,total:s,pointer:P,grab:W,get time(){return ee},step:ve,update:O,warmup:pe,save:w,restore:we,pick:se,startGrab:Z,moveGrab:ce,endGrab:Ae,setPointer:ye,headOf:Te,bounds:fe,radiusAt:S}}var zt=`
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
`;function eo({shadowSize:e=2048}={}){let t=[-2.4,4.2,1.8],o=[2.2,2,-3.2],i=c=>{let u=Math.hypot(c[0],c[1],c[2]);return[c[0]/u,c[1]/u,c[2]/u]},n=(c,u)=>Oe(c).map(h=>h*u),s=Oe("#0a0908"),r=new nt;return r.ortho(-2.4,2.4,-2.4,2.4,.5,10),r.place(t,[0,0,0]),{uniforms:{uKeyDir:{value:i(t)},uKeyLight:{value:n("#ffe2c0",3.2)},uRimDir:{value:i(o)},uRimLight:{value:n("#bcd2ff",2.8)},uSkyLight:{value:n("#9fb0c8",.42)},uGroundLight:{value:n("#3a2616",.42)},uKeyVP:{value:Se.copy(Se.create(),r.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:r,shadowSize:e,background:s}}var Xo={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},Jo={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},Zo={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},to={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},ro={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},$o={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},er={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},tr={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},yn=(e,t,o)=>{let i=Math.min(1,Math.max(0,(o-e)/(t-e)));return i*i*(3-2*i)};function xn(e,t){let o=e.radius,i=e.length,n=e.headLen*o,s=Xo[e.id]??1,r=Jo[e.id]??.74,l=Zo[e.id]??.42,c,u,h,d=t/n;if(d<=1)c=o*(l+(s-l)*Math.pow(yn(0,.82,d),.75)),u=o*(.36+(r-.36)*yn(0,.62,d)),h=.62;else if(d<=1.7){let g=yn(1,1.7,d);c=o*(s+(.86-s)*g),u=o*(r+(.826-r)*g),h=.62+(.86-.62)*g}else{let g=t/i,k=1.7*n/i,F=Math.sin(Math.PI*Math.min(1,Math.max(0,(g-k)/(.8-k))));c=o*(.86+.14*F),u=c*.96,h=.86}let T=t/i;if(T>.76){let g=Math.pow(Math.max(0,(1-T)/.24),.72);c*=Math.max(g,0),u*=Math.max(g,0)}let S=Math.sqrt(Math.min(1,t/(.32*o))),b=Math.sqrt(Math.min(1,(i-t)/(.08*o)));return[c*S*b,u*S*b,h]}var no=`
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
`,oo=e=>Oe(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4));function ir(e,t,o){let i=ro[e.id]??30,n={...o.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(to[e.id]??2.6)/2))},uHeadLen:{value:(to[e.id]??2.6)*.85},uBelly:{value:oo(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(er[e.id]??.36)},uEyeTh:{value:Math.asin(tr[e.id]??.45)},uEyeR:{value:($o[e.id]??.2)*e.radius},uIris:{value:oo(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=Ke({vertex:no,fragment:or,uniforms:n}),r=Ke({vertex:no,fragment:rr,uniforms:n,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:r,uniforms:n}}function ar(e,t){let o=e.length,i=e.headLen*e.radius,n=Math.min(o*.3,i*2.2),s=Math.max(26,Math.round(t*.16)),r=[];for(let c=0;c<s;c++){let u=c/s;r.push((u*u*.35+u*.65)*n/o)}let l=t;for(let c=0;c<=l;c++)r.push((n+(o-n)*(c/l))/o);return r}function io(e,t,o,{quality:i,light:n,limit:s=!0}){let r=o.snakes[t],l=i==="high",c=l?26:18,u=Math.round((r.n-1)*(l?3:2)),h=ar(e,u),d=h.length,T=ro[e.id]??30,S=new Float32Array(d*4),b=new Float32Array(d),g=0;for(let y=0;y<d;y++){let x=h[y]*e.length,[E,R,C]=xn(e,x);b[y]=C;let H=.004,[N]=xn(e,Math.min(e.length,x+H));if(y>0){let Y=h[y-1]*e.length,te=Math.max(.55*e.radius,(E+R)*.5);g+=(x-Y)/(2*Math.PI*te/T*.84)}S[y*4]=E,S[y*4+1]=R,S[y*4+2]=-(N-E)/H,S[y*4+3]=g}let k=h.findIndex(y=>y*e.length>e.headLen*e.radius),F=d*(c+1),B=new Float32Array(F),Q=new Float32Array(F),re=new Float32Array(F*4),ie=new Float32Array(F*2),D=new Float32Array(F);for(let y=0;y<d;y++)for(let x=0;x<=c;x++){let E=y*(c+1)+x;B[E]=y,Q[E]=x/c,re.set(S.subarray(y*4,y*4+4),E*4),ie[E*2]=h[y],ie[E*2+1]=h[y]*e.length,D[E]=b[y]}let ne=[];for(let y=0;y<d-1;y++)for(let x=0;x<c;x++){let E=y*(c+1)+x,R=E+c+1;ne.push(E,R,E+1,R,R+1,E+1)}let ue=new Ve({attributes:{aRow:{data:B,size:1},aAng:{data:Q,size:1},aProf:{data:re,size:4},aTS:{data:ie,size:2},aBelly:{data:D,size:1}},index:F>65535?new Uint32Array(ne):new Uint16Array(ne)}),me=new Float32Array(d*5*4),ae=new Ze({width:d,height:5,data:me,format:"rgba32f",filter:"nearest"}),{mat:ke,depth:J,uniforms:oe}=ir(e,t,n);oe.uCurve.value=ae,oe.uRowsTotal.value=g,oe.uHeadRows.value=S[Math.max(0,k)*4+3];let q=new Fe(ue,ke);q.name="snake-"+e.id;let xe=new Fe(ue,J),le=new Fe(ur(),lr(n,e.tongue));le.visible=!1,le.quaternion=Ie.create();let ge=new Fe;ge.add(q,le);let be=new Float32Array(d*3),P=new Float32Array(d*3),W=new Float32Array(d*3),ee=new Float32Array(d*3),Ce=0,Ne=new Float32Array(d*3),ve=new Float32Array(d*3),p=!1,O=[0,0,0],se=[0,0,0],Z=new Float32Array(r.n*3),ce=new Float32Array(r.n*3),Ae=Math.round(Math.min(10,Math.max(2,(e.radius/r.spacing)**2*1.2)));function ye(){let y=r.n,x=o.pos;for(let E=0;E<y;E++)for(let R=0;R<3;R++)Z[E*3+R]=x[(r.start+E)*3+R];for(let E=0;E<Ae;E++){for(let R=0;R<y;R++)for(let C=0;C<3;C++){let H=Z[Math.max(0,R-1)*3+C],N=Z[R*3+C],Y=Z[Math.min(y-1,R+1)*3+C];ce[R*3+C]=R<=r.nHead||R===y-1?N:(H+2*N+Y)*.25}Z.set(ce)}}let w=new Float32Array(r.n*3),we=new Float32Array(r.n),pe=new Float32Array(r.n),Te=!1;for(let y=0;y<r.n;y++){let x=e.radius*.6;for(let R=-1;R<=1;R++)x=Math.max(x,xn(e,Math.min(e.length,Math.max(0,(y+R)*r.spacing)))[0]);let E=Math.min(.9,r.spacing/(1.9*x));we[y]=r.spacing*Math.sin(E/2),pe[y]=r.spacing/E}let fe=[2,3,5,8],a=fe.map(y=>{let x=new Float32Array(r.n);for(let E=0;E<r.n;E++){let R=Math.max(pe[E],pe[Math.min(r.n-1,E+y)]);x[E]=2*R*Math.sin(Math.min(Math.PI/2,y*r.spacing/(2*R)))*.985}return x});function m(y,x,E,R){let C=(R??Math.min(y-1,x+Math.max(2,Math.round(x*.6))))*3,H=w[0]-w[C],N=w[1]-w[C+1],Y=w[2]-w[C+2],te=Math.hypot(H,N,Y)||1;H/=te,N/=te,Y/=te;for(let j=1;j<=x;j++)w[j*3]=w[0]-H*j*E,w[j*3+1]=w[1]-N*j*E,w[j*3+2]=w[2]-Y*j*E}function f(y){let x=r.n,E=Math.min(x-3,r.nHead),R=r.spacing;for(let C=0;C<y;C++){m(x,E,R);for(let H=fe.length-1;H>=0;H--){let N=fe[H],Y=a[H];for(let te=Math.max(0,E-N+1);te<x-N;te++){let j=te*3,_=j+N*3,K=w[_]-w[j],G=w[_+1]-w[j+1],U=w[_+2]-w[j+2],$=Math.hypot(K,G,U);if($>=Y[te])continue;$<1e-7&&(K=w[j]-w[Math.max(0,j-3)],G=w[j+1]-w[Math.max(1,j-2)],U=w[j+2]-w[Math.max(2,j-1)],$=Math.hypot(K,G,U)||1);let he=(Y[te]-$)/$,_e=te<=E?0:.5,Ee=1-_e;w[j]-=K*he*_e,w[j+1]-=G*he*_e,w[j+2]-=U*he*_e,w[_]+=K*he*Ee,w[_+1]+=G*he*Ee,w[_+2]+=U*he*Ee}}for(let H=E;H<x-1;H++){let N=C&1?x-1-H+E:H;if(N<E||N>x-2)continue;let Y=(N-1)*3,te=N*3,j=(N+1)*3,_=w[te]-(w[Y]+w[j])*.5,K=w[te+1]-(w[Y+1]+w[j+1])*.5,G=w[te+2]-(w[Y+2]+w[j+2])*.5,U=Math.hypot(_,K,G);if(U<=we[N]||U<1e-9)continue;let $=(U-we[N])/U,he=.25,_e=.5,Ee=.25;N===E?(he=0,_e=0,Ee=1.6):N===E+1&&(he=0,_e=.6,Ee=.4),w[te]-=_*$*_e,w[te+1]-=K*$*_e,w[te+2]-=G*$*_e,w[Y]+=_*$*he,w[Y+1]+=K*$*he,w[Y+2]+=G*$*he,w[j]+=_*$*Ee,w[j+1]+=K*$*Ee,w[j+2]+=G*$*Ee}for(let H=E;H<x-1;H++){let N=H*3,Y=N+3,te=w[Y]-w[N],j=w[Y+1]-w[N+1],_=w[Y+2]-w[N+2],K=Math.hypot(te,j,_)||1e-9,G=(K-R)/K,U=H===E?0:.5,$=1-U;w[N]+=te*G*U,w[N+1]+=j*G*U,w[N+2]+=_*G*U,w[Y]-=te*G*$,w[Y+1]-=j*G*$,w[Y+2]-=_*G*$}}}let v=new Float32Array(r.n*3);function L(y){let x=r.n;if(!Te){w.set(Z),f(120),v.set(w),Te=!0;return}w[0]=Z[0],w[1]=Z[1],w[2]=Z[2];for(let R=3;R<x*3;R++)w[R]+=(Z[R]-w[R])*.4;f(8);let E=(r.held>=0?4:1.3)*y;for(let R=0;R<x*3;R+=3){let C=w[R]-v[R],H=w[R+1]-v[R+1],N=w[R+2]-v[R+2],Y=Math.hypot(C,H,N);if(Y>E){let te=E/Y;w[R]=v[R]+C*te,w[R+1]=v[R+1]+H*te,w[R+2]=v[R+2]+N*te}}{let R=Math.min(x-3,r.nHead);m(x,R,r.spacing,R)}v.set(w)}function I(y,x,E){let R=r.n,C=w,H=0,N=Math.min(R-2,Math.max(0,Math.floor(y))),Y=Math.min(1,Math.max(0,y-N)),te=Math.max(0,N-1),j=Math.min(R-1,N+1),_=Math.min(R-1,N+2),K=Y*Y,G=K*Y;for(let U=0;U<3;U++){let $=C[(H+te)*3+U],he=C[(H+N)*3+U],_e=C[(H+j)*3+U],Ee=C[(H+_)*3+U];x[E+U]=.5*(2*he+(-$+_e)*Y+(2*$-5*he+4*_e-Ee)*K+(-$+3*he-3*_e+Ee)*G)}}function de(y){let x=r.n;ye();let E=Math.min(.05,Math.max(1/120,y-Ce||1/60));Ce=y,s?L(E):w.set(Z);for(let _=0;_<d;_++)I(h[_]*(x-1),be,_*3);for(let _=0;_<d;_++){let K=Math.max(0,_-1),G=Math.min(d-1,_+1),U=be[G*3]-be[K*3],$=be[G*3+1]-be[K*3+1],he=be[G*3+2]-be[K*3+2],_e=Math.hypot(U,$,he)||1;ee[_*3]=U/_e,ee[_*3+1]=$/_e,ee[_*3+2]=he/_e}let R=!p,C=0,H=1,N=0;for(let _=0;_<d;_++){let K=ee[_*3],G=ee[_*3+1],U=ee[_*3+2];_===0&&!R&&(C=Ne[0],H=Ne[1],N=Ne[2]);let $=C*K+H*G+N*U;C-=K*$,H-=G*$,N-=U*$;let he=Math.hypot(C,H,N);if(he<1e-4){let He=Math.abs(K)<.9?1:0,Xe=He?0:1;C=Xe*U-0,H=0*K-He*U,N=He*G-Xe*K,he=Math.hypot(C,H,N)||1}C/=he,H/=he,N/=he,!R&&_>0&&Y(K,G,U,Ne[_*3],Ne[_*3+1],Ne[_*3+2],.5,3.2);let _e=-K*G,Ee=1-G*G,We=-U*G,Ge=Math.hypot(_e,Ee,We);if(Ge>.15){let He=(R&&_===0?1:_===0?.06:.22)*Math.min(1,Ge*Ge*1.4);Y(K,G,U,_e/Ge,Ee/Ge,We/Ge,He,R&&_===0?3.2:.3)}W[_*3]=C,W[_*3+1]=H,W[_*3+2]=N,P[_*3]=G*N-U*H,P[_*3+1]=U*C-K*N,P[_*3+2]=K*H-G*C}Ne.set(W),p=!0;function Y(_,K,G,U,$,he,_e,Ee){let We=U*_+$*K+he*G;U-=_*We,$-=K*We,he-=G*We;let Ge=Math.hypot(U,$,he);if(Ge<1e-4)return;U/=Ge,$/=Ge,he/=Ge;let He=H*he-N*$,Xe=N*U-C*he,je=C*$-H*U,V=Math.atan2(He*_+Xe*K+je*G,C*U+H*$+N*he),Me=Math.max(-Ee,Math.min(Ee,V*_e)),Re=Math.cos(Me),it=Math.sin(Me),Wt=K*N-G*H,At=G*C-_*N,Vt=_*H-K*C,ft=C*Re+Wt*it,at=H*Re+At*it,dt=N*Re+Vt*it,Mt=Math.hypot(ft,at,dt)||1;C=ft/Mt,H=at/Mt,N=dt/Mt}for(let _=0;_<d;_++){me[_*4]=be[_*3],me[_*4+1]=be[_*3+1],me[_*4+2]=be[_*3+2];let K=(d+_)*4,G=(2*d+_)*4,U=(3*d+_)*4;me[K]=P[_*3],me[K+1]=P[_*3+1],me[K+2]=P[_*3+2],me[G]=W[_*3],me[G+1]=W[_*3+1],me[G+2]=W[_*3+2],me[U]=ee[_*3],me[U+1]=ee[_*3+1],me[U+2]=ee[_*3+2]}for(let _=0;_<d;_++){let K=Math.max(0,_-1),G=Math.min(d-1,_+1),U=Math.hypot(be[G*3]-be[K*3],be[G*3+1]-be[K*3+1],be[G*3+2]-be[K*3+2])||1;ve[_*3]=(ee[G*3]-ee[K*3])/U,ve[_*3+1]=(ee[G*3+1]-ee[K*3+1])/U,ve[_*3+2]=(ee[G*3+2]-ee[K*3+2])/U}for(let _=0;_<3;_++){let K=ve[0],G=ve[1],U=ve[2];for(let $=1;$<d-1;$++){let he=ve[$*3],_e=ve[$*3+1],Ee=ve[$*3+2];ve[$*3]=(K+2*he+ve[$*3+3])*.25,ve[$*3+1]=(G+2*_e+ve[$*3+4])*.25,ve[$*3+2]=(U+2*Ee+ve[$*3+5])*.25,K=he,G=_e,U=Ee}}for(let _=0;_<d;_++){let K=(4*d+_)*4;me[K]=ve[_*3],me[K+1]=ve[_*3+1],me[K+2]=ve[_*3+2]}ae.touch(),oe.uBreath.value=1+.02*Math.sin(y*(1.1+t*.07)+t);let te=r.flick,j=te>0?Math.sin(Math.PI*Math.min(1,(1-te)*1.15)):0;if(le.visible=j>.03,le.visible){let _=A(.1*e.radius/e.length),K=Math.sin(y*34+t)*.3*j;for(let U=0;U<3;U++)se[U]=_.dr[U],O[U]=-_.t[U]+_.dr[U]*(-.18+K);Ie.look(le.quaternion,O,se);for(let U=0;U<3;U++)le.position[U]=_.p[U]-_.dr[U]*e.radius*.07;let G=e.radius*1.25;le.scale[0]=G*(.55+.45*j),le.scale[1]=G,le.scale[2]=e.radius*1.5*j}}let X={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function A(y){let x=0,E=d-1;for(;E-x>1;){let C=x+E>>1;h[C]<=y?x=C:E=C}let R=h[E]>h[x]?Math.min(1,Math.max(0,(y-h[x])/(h[E]-h[x]))):0;for(let C=0;C<3;C++)X.p[C]=be[x*3+C]+(be[E*3+C]-be[x*3+C])*R,X.sd[C]=P[x*3+C]+(P[E*3+C]-P[x*3+C])*R,X.dr[C]=W[x*3+C]+(W[E*3+C]-W[x*3+C])*R,X.t[C]=ee[x*3+C]+(ee[E*3+C]-ee[x*3+C])*R;return X}function M(){let y=A(e.headLen*e.radius*.45/e.length);return{x:y.p[0]+y.dr[0]*e.radius*.3,y:y.p[1]+y.dr[1]*e.radius*.3,z:y.p[2]+y.dr[2]*e.radius*.3}}function z(){ue.dispose(),ae.dispose(),le.geometry.dispose()}return{sp:e,k:t,group:ge,mesh:q,shadow:xe,update:de,headPoint:M,frameAt:A,dispose:z,rows:d,verts:F,chain:w}}var sr=`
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
`;function lr(e,t){return Ke({vertex:sr,fragment:cr,uniforms:{...e.uniforms,uColor:{value:Oe(t)}},cull:"none"})}function ur(){let o=[],i=[];for(let s of[1,-1]){let r=o.length/3;for(let l=0;l<=14;l++){let c=l/14,u=Math.pow(Math.max(0,(c-.58)/.42),1.3),h=-.05*Math.sin(Math.PI*c)+.07*u,d=s*(.012+.16*u),T=.05*(1-.9*c*c);for(let S=0;S<5;S++){let b=S/5*Math.PI*2;o.push(d-Math.cos(b)*T,h+Math.sin(b)*T*.55,c)}}for(let l=0;l<14;l++)for(let c=0;c<5;c++){let u=r+l*5+c,h=r+l*5+(c+1)%5,d=u+5,T=h+5;i.push(u,d,h,h,d,T)}}let n=new Float32Array(o.length);for(let s=0;s<i.length;s+=3){let r=i[s]*3,l=i[s+1]*3,c=i[s+2]*3,u=o[l]-o[r],h=o[l+1]-o[r+1],d=o[l+2]-o[r+2],T=o[c]-o[r],S=o[c+1]-o[r+1],b=o[c+2]-o[r+2],g=h*b-d*S,k=d*T-u*b,F=u*S-h*T;for(let B of[r,l,c])n[B]+=g,n[B+1]+=k,n[B+2]+=F}for(let s=0;s<n.length;s+=3){let r=Math.hypot(n[s],n[s+1],n[s+2])||1;n[s]/=r,n[s+1]/=r,n[s+2]/=r}return new Ve({attributes:{position:{data:new Float32Array(o)},normal:{data:n}},index:new Uint16Array(i)})}function ao(e,t,{repeat:o=!1}={}){let i=document.createElement("canvas");i.width=i.height=e;let n=i.getContext("2d",{willReadFrequently:!0});t(n,e);let s=n.getImageData(0,0,e,e).data;return new Ze({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:o?"repeat":"clamp",mipmap:!0})}function fr(e){return ao(512,(t,o)=>{t.fillStyle="#16110d",t.fillRect(0,0,o,o);for(let i=0;i<7e3;i++){let n=e()*o,s=e()*o,r=.8+e()*3.2,l=8+e()*16;t.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${l}%)`,t.globalAlpha=.3+e()*.5,t.beginPath(),t.ellipse(n,s,r,r*(.4+e()*.6),e()*3.14,0,6.283),t.fill()}t.globalAlpha=1},{repeat:!0})}function dr(){let e=Gt(11);return ao(256,(t,o)=>{t.clearRect(0,0,o,o);let i=t.createLinearGradient(0,0,o,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),t.fillStyle=i,t.beginPath(),t.moveTo(8,o/2),t.bezierCurveTo(o*.3,o*.02,o*.75,o*.08,o-6,o/2),t.bezierCurveTo(o*.75,o*.92,o*.3,o*.98,8,o/2),t.fill(),t.strokeStyle="rgba(80,55,35,0.55)",t.lineWidth=3,t.beginPath(),t.moveTo(8,o/2),t.lineTo(o-10,o/2),t.stroke(),t.lineWidth=1.4;for(let n=1;n<9;n++){let s=n/9*o*.9;t.beginPath(),t.moveTo(s,o/2),t.quadraticCurveTo(s+18,o/2-30,s+34,o*.2+n*2),t.stroke(),t.beginPath(),t.moveTo(s,o/2),t.quadraticCurveTo(s+18,o/2+30,s+34,o*.8-n*2),t.stroke()}for(let n=0;n<400;n++)t.fillStyle=`rgba(60,40,25,${e()*.25})`,t.fillRect(e()*o,e()*o,2,2)})}var hr=`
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
`,mr=(e,t,o)=>{let i=n=>{let s=(n+e*12)%12,r=t*Math.min(o,1-o);return o-r*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function so(e,{quality:t,seed:o=3}){let i=Gt(o),n=t==="high",s=new Fe,r=(J,oe={},q={})=>Ke({vertex:hr,fragment:pr,defines:oe,uniforms:{...e.uniforms,uColor:{value:Oe(J.color??"#ffffff")},uRough:{value:J.roughness??1},tMap:{value:J.map??null}},...q}),l=n?160:96,c=l+1,u=12/l,h=new Float32Array(c*c*3),d=new Float32Array(c*c*3),T=(J,oe)=>Ye(J,oe)+Math.sin(J*7.1+oe*3.3)*.006+Math.sin(J*17.3-oe*13.1)*.003-.004;for(let J=0;J<c;J++)for(let oe=0;oe<c;oe++){let q=(J*c+oe)*3,xe=(oe/l-.5)*12,le=(J/l-.5)*12;h[q]=xe,h[q+1]=T(xe,le),h[q+2]=le;let ge=(T(xe-u,le)-T(xe+u,le))/(2*u),be=(T(xe,le-u)-T(xe,le+u))/(2*u),P=Math.hypot(ge,1,be);d[q]=ge/P,d[q+1]=1/P,d[q+2]=be/P}let S=new Uint32Array(l*l*6);for(let J=0,oe=0;J<l;J++)for(let q=0;q<l;q++){let xe=J*c+q,le=xe+1,ge=xe+c,be=ge+1;S[oe++]=xe,S[oe++]=ge,S[oe++]=le,S[oe++]=le,S[oe++]=ge,S[oe++]=be}let b=fr(i);s.add(new Fe(new Ve({attributes:{position:{data:h},normal:{data:d}},index:S}),r({map:b,roughness:.96,color:"#b8a898"},{SOIL:1})));let g=Se.create(),k=Ie.create(),F=Ie.create(),B=[1,0,0],Q=[0,1,0],re=[0,0,1],ie=(J,oe,q)=>(Ie.fromAxisAngle(k,B,J),Ie.multiply(k,k,Ie.fromAxisAngle(F,Q,oe)),Ie.multiply(k,k,Ie.fromAxisAngle(F,re,q)));function D(J,oe,q,xe,le,ge){let be=new Float32Array(xe*16),P=ge?new Float32Array(xe*3):null;for(let ee=0;ee<xe;ee++){let Ce=le(ee);be.set(Se.compose(g,Ce.at,ie(Ce.turn[0],Ce.turn[1],Ce.turn[2]),Ce.size),ee*16),P&&P.set(Ce.tint,ee*3)}let W={position:{data:new Float32Array(J)},normal:{data:rn(J,oe)},instanceMatrix:{data:be,size:16,instanced:!0}};P&&(W.instanceColor={data:P,size:3,instanced:!0}),s.add(new Fe(new Ve({attributes:W,instances:xe}),q))}let ne=[],ue=8,me=2,ae=(J,oe)=>{let q=J/ue-.5,xe=(oe/me-.5)*.5;return[q,-Math.abs(xe)*.35+q*q*.18,xe]};for(let J=0;J<me;J++)for(let oe=0;oe<ue;oe++){let q=ae(oe,J),xe=ae(oe+1,J),le=ae(oe+1,J+1),ge=ae(oe,J+1);ne.push(...q,...le,...xe,...q,...ge,...le)}let ke=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return D(ne,180,r({map:dr(),roughness:.85},{LEAF:1},{cull:"none"}),n?340:180,()=>{let J=.3+Math.pow(i(),.8)*3.8,oe=i()*Math.PI*2,q=Math.cos(oe)*J,xe=Math.sin(oe)*J,le=.14+i()*.22,ge=[q,Ye(q,xe)+.008+i()*.02,xe],be=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],P=[le,le,le*(.8+i()*.4)],W=Oe(ke[Math.floor(i()*ke.length)]),ee=.6+i()*.5;return{at:ge,turn:be,size:P,tint:[W[0]*ee,W[1]*ee,W[2]*ee]}},!0),D(on(tn(.018,1,6,{top:.012}),Math.PI/2),70,r({color:"#3b2a1e",roughness:.9}),n?60:30,()=>{let J=.8+i()*3.4,oe=i()*Math.PI*2,q=Math.cos(oe)*J,xe=Math.sin(oe)*J,le=.25+i()*.7,ge=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[q,Ye(q,xe)+.012,xe],turn:ge,size:[le,.7+i()*.8,.7+i()*.8]}},!1),D(nn(1,2),180,r({color:"#6d655c",roughness:.7}),36,()=>{let J=1.6+i()*2.8,oe=i()*Math.PI*2,q=Math.cos(oe)*J,xe=Math.sin(oe)*J,le=.03+i()*.07,ge=[i()*3,i()*3,i()*3],be=[le*(1+i()*.6),le*.6,le];return{at:[q,Ye(q,xe)+le*.3,xe],turn:ge,size:be,tint:mr(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density(J){e.uniforms.uFog.value[3]=J}}}}var Dt={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function gr(e){let t=atob(e),o=new Uint8Array(t.length);for(let i=0;i<t.length;i++)o[i]=t.charCodeAt(i);return new Int16Array(o.buffer)}function co({species:e,quality:t,seed:o=Dt?.seed??7,warmSeconds:i=9}){let n=$n(e,{seed:o}),s=!1;try{s=!!Dt&&Dt.counts.join()===n.snakes.map(B=>B.n).join()&&n.restore(gr(Dt.q))}catch{s=!1}let r=eo({shadowSize:t==="high"?2048:1024}),l=so(r,{quality:t}),c=e.map((B,Q)=>io(B,Q,n,{quality:t,light:r})),u=new Fe;u.add(l.root);for(let B of c)u.add(B.group);let h=new Fe;for(let B of c)h.add(B.shadow);let d=s?40:Math.round(i*60),T=0;function S(B=12){let Q=performance.now();for(;T<d&&performance.now()-Q<B;)n.step(),T++;return T/d}let b=0,g=e.map((B,Q)=>n.headOf(Q));function k(B,Q){n.update(B);for(let ie of c)ie.update(Q);let re=0;e.forEach((ie,D)=>{let ne=n.headOf(D);re+=Math.hypot(ne.x-g[D].x,ne.y-g[D].y,ne.z-g[D].z),g[D]=ne}),b+=(Math.min(1,re/Math.max(B,.001)/1.4)-b)*Math.min(1,B*3)}function F(){return e.map((B,Q)=>{let re=n.headOf(Q),ie=n.snakes[Q];return{id:B.id,x:Math.round(re.x*100)/100,y:Math.round(re.y*100)/100,z:Math.round(re.z*100)/100,state:ie.held>=0?"held":ie.pause>0?"resting":ie.curious>.2?"curious":"crawling"}})}return{sim:n,world:l,bodies:c,root:u,shadows:h,light:r,grown:s,get warm(){return T>=d},get activity(){return b},warmSlice:S,update:k,snapshot:F}}var vr=`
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
`;function lo({quality:e,nest:t}){let o=e==="high";return function({renderer:n,scene:s,camera:r}){let l=t.light,c=l.background,u=n.target(l.shadowSize,l.shadowSize,{depth:"shadow"});l.uniforms.tKeyShadow.value=u.depthTexture,l.uniforms.uKeyShadow.value[2]=1;let h={uFocus:{value:2},uAperture:{value:o?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:o?1:0}},d=new Ze({width:1,height:1,data:new Uint8Array([255,255,255,255])}),T=Nt(vr,{tDepth:{value:null},uProjInv:{value:r.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),S=Nt(Ar,{tColor:{value:null},tDepth:{value:null},tAO:{value:d},uTexel:{value:[0,0]},...h},{defines:{TAPS:o?96:56}}),b=Nt(yr,{tColor:{value:null},tDepth:{value:null},tAO:{value:d},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...h}),g=null,k=null,F=null,B=1,Q=1,re=1;function ie(){g?.dispose(),k?.dispose(),F?.dispose(),k=null;let D=Math.max(1,Math.round(B*re)),ne=Math.max(1,Math.round(Q*re));g=n.target(D,ne,{depth:"texture",samples:4}),F=n.target(Math.ceil(D/2),Math.ceil(ne/2));for(let ue of[S,b])ue.uniforms.tColor.value=g.texture,ue.uniforms.tDepth.value=g.depthTexture;S.uniforms.uTexel.value=[1/D,1/ne],b.uniforms.tDof.value=F.texture,h.uMaxR.value=(o?24:16)*Math.max(.6,ne/900),o&&(k=n.target(Math.ceil(D/2),Math.ceil(ne/2),{format:"rgba8"}),T.uniforms.tDepth.value=g.depthTexture,S.uniforms.tAO.value=k.texture,b.uniforms.tAO.value=k.texture)}return{uniforms:h,render(D){g||ie(),b.uniforms.uTime.value+=D||.016,h.uNear.value=r.near,h.uFar.value=r.far,n.setTarget(u),n.clear(0,0,0,0),n.render(t.shadows,l.shadowCamera),n.setTarget(g),n.clear(c[0],c[1],c[2],1),n.render(s,r),k&&(T.uniforms.uProjY.value=r.projection[5],T.render(n,k)),S.render(n,F),b.render(n,null)},setPixelRatio(D){re=D,g&&ie()},setSize(D,ne){B=D,Q=ne,ie()},dispose(){g?.dispose(),k?.dispose(),F?.dispose(),u.dispose(),d.dispose()}}}}var Ue=class{constructor(t=0,o=0,i=0){this.x=t,this.y=o,this.z=i}set(t,o,i){return this.x=t,this.y=o,this.z=i,this}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}times(t){return this.x*=t,this.y*=t,this.z*=t,this}lerp(t,o){return this.x+=(t.x-this.x)*o,this.y+=(t.y-this.y)*o,this.z+=(t.z-this.z)*o,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(t){return Math.hypot(this.x-t.x,this.y-t.y,this.z-t.z)}},Qt=(e,t,o)=>e<t?t:e>o?o:e;function uo({nest:e,camera:t,canvas:o,fog:i,lens:n,onHero:s,onGrab:r,onFirstTouch:l}){let{sim:c,bodies:u}=e,h=new Ue(t.position[0],t.position[1],t.position[2]),d=()=>new Ue(-t.world[8],-t.world[9],-t.world[10]),T=new Ue(0,.25,0),S=new Ue,b=new Ue(0,.25,0),g={r:2.2,theta:.6,phi:.95},k={r:1.5,theta:.6,phi:.95},F="cinematic",B=0,Q=0,re=0,ie=!1,D=!0,ne=0,ue={x:0,y:.3,z:0,r:1.4,set:!1};function me(A){let M=0,z=0,y=0,x=c.pos,E=c.total;for(let N=0;N<E;N++)M+=x[N*3],z+=x[N*3+1],y+=x[N*3+2];M/=E,z/=E,y/=E;let R=0;for(let N=0;N<E;N++){let Y=x[N*3]-M,te=x[N*3+1]-z,j=x[N*3+2]-y,_=Y*Y+te*te+j*j;_>R&&(R=_)}let C=Math.sqrt(R)+.16,H=ue.set?1-Math.exp(-A*1.5):1;ue.x+=(M-ue.x)*H,ue.y+=(z-ue.y)*H,ue.z+=(y-ue.z)*H,ue.r+=(C-ue.r)*H,ue.set=!0}function ae(){let A=t.fov*Math.PI/360,M=Math.atan(Math.tan(A)*(o.clientWidth/Math.max(1,o.clientHeight)));return ue.r/Math.sin(Math.min(A,M))*.88}function ke(A="user"){D=!0,Q=0,ie=!1,oe="knot",F==="free"&&(k.r=ae(),k.phi=.84),s?.(-1,A)}let J=2,oe="knot",q=!0,xe=!1,le=new Map,ge=null,be=0,P=0,W={n:new Ue(0,0,1),p:new Ue},ee=new Ue,Ce={origin:new Ue,direction:new Ue};function Ne(A){let M=o.getBoundingClientRect(),z=t.ray((A.clientX-M.left)/M.width*2-1,-((A.clientY-M.top)/M.height)*2+1);return Ce.origin.set(z.origin[0],z.origin[1],z.origin[2]),Ce.direction.set(z.direction[0],z.direction[1],z.direction[2]),Ce}function ve(A,M){let z=A.direction.dot(W.n);if(Math.abs(z)<1e-9)return null;let y=((W.p.x-A.origin.x)*W.n.x+(W.p.y-A.origin.y)*W.n.y+(W.p.z-A.origin.z)*W.n.z)/z;return y<0?null:M.set(A.origin.x+A.direction.x*y,A.origin.y+A.direction.y*y,A.origin.z+A.direction.z*y)}function p(A){let M=Ne(A);return c.pick(M.origin.x,M.origin.y,M.origin.z,M.direction.x,M.direction.y,M.direction.z)}function O(A){let M=Ne(A);for(let z=.05;z<30;z+=.02){let y=M.origin.x+M.direction.x*z,x=M.origin.y+M.direction.y*z,E=M.origin.z+M.direction.z*z;if(x<=Ye(y,E)+.02)return new Ue(y,x,E)}return null}function se(){re=0,xe||(xe=!0,l?.())}function Z(A,M="user"){let z=D;B=(A+u.length)%u.length,D=!1,Q=0,ie=!0,oe="hero",z&&F==="free"&&(k.r=Math.min(k.r,1.5)),s?.(B,M)}function ce(){let A=u[B],M=A.sp,z=A.frameAt(M.headLen*M.radius*.45/M.length),y=c.headOf(B),x=Math.hypot(y.x,y.z)||1,E=(z.sd[0]*y.x+z.sd[2]*y.z)/x>=0?1:-1,R=z.sd[0]*E*.8+z.dr[0]*.75-z.t[0]*.2,C=z.sd[1]*E*.8+z.dr[1]*.75-z.t[1]*.2,H=z.sd[2]*E*.8+z.dr[2]*.75-z.t[2]*.2;C=Math.max(C,.4);let N=Math.hypot(R,C,H)||1;return{theta:Math.atan2(H/N,R/N),phi:Math.acos(C/N)}}function Ae(){let A=(B+1)%u.length,M=-1e9;for(let z=0;z<u.length;z++){if(z===B)continue;let y=c.headOf(z),x=0;for(let R=0;R<c.total;R++){if(c.owner[R]===z)continue;let C=c.pos[R*3]-y.x,H=c.pos[R*3+2]-y.z;C*C+H*H<.03&&c.pos[R*3+1]>y.y+.02&&x++}let E=y.y*2+Math.hypot(y.x,y.z)*.4-x*.6+Math.random()*.3+(z===(B+1)%u.length?.15:0);E>M&&(M=E,A=z)}return A}function ye(A){if(o.setPointerCapture?.(A.pointerId),le.set(A.pointerId,{x:A.clientX,y:A.clientY}),se(),le.size===2){ge?.kind==="grab"&&(c.endGrab(),r?.(-1));let[z,y]=[...le.values()];be=Math.hypot(z.x-y.x,z.y-y.y),P=k.r,ge={kind:"pinch"};return}let M=p(A);M?(F="free",W.n.copy(d()).times(-1),W.p.set(M.x,M.y,M.z),c.startGrab(M.snake,M.node,M.x,M.y,M.z),ge={kind:"grab",x:A.clientX,y:A.clientY,t:performance.now(),moved:0,snake:M.snake,point:M},r?.(M.snake)):ge={kind:"orbit",x:A.clientX,y:A.clientY,t:performance.now(),moved:0}}function w(A){let M=le.get(A.pointerId);if(A.pointerType==="mouse"&&!ge){let x=O(A);x&&c.setPointer(!0,x.x,x.y,x.z)}if(!M)return;let z=A.clientX-M.x,y=A.clientY-M.y;if(M.x=A.clientX,M.y=A.clientY,!!ge){if(se(),ge.kind==="pinch"&&le.size>=2){let[x,E]=[...le.values()],R=Math.hypot(x.x-E.x,x.y-E.y);k.r=Qt(P*(be/Math.max(R,1)),.75,8),F="free";return}if(ge.moved+=Math.abs(z)+Math.abs(y),ge.kind==="grab"){let x=Ne(A);if(ve(x,ee)){let E=Ye(ee.x,ee.z)+.05;c.moveGrab(ee.x,Math.max(ee.y,E),ee.z),c.setPointer(!0,ee.x,ee.y,ee.z)}}else if(ge.kind==="orbit"&&ge.moved>4){F="free",D||(ie=!1),k.theta-=z*.0062,k.phi=Qt(k.phi-y*.0048,.28,1.38);let x=O(A);x&&c.setPointer(!0,x.x,x.y,x.z)}}}function we(A){if(le.delete(A.pointerId),!ge)return;let M=performance.now()-(ge.t??0)<320&&(ge.moved??0)<8;if(ge.kind==="grab")c.endGrab(),r?.(-1),M&&(F="free",Z(ge.snake,"tap"));else if(ge.kind==="orbit"&&M){let z=O(A);z&&!D&&(b.copy(z),oe="point",ie=!1,F="free")}le.size===0&&(ge=null,A.pointerType!=="mouse"&&c.setPointer(!1))}function pe(A){A.preventDefault(),se(),F="free",k.r=Qt(k.r*Math.exp(A.deltaY*.0012),.75,8)}function Te(){ge||c.setPointer(!1)}o.style.touchAction="none",o.addEventListener("pointerdown",ye),o.addEventListener("pointermove",w),o.addEventListener("pointerup",we),o.addEventListener("pointercancel",we),o.addEventListener("pointerleave",Te),o.addEventListener("wheel",pe,{passive:!1});let fe=new Ue,a=new Ue,m=()=>o.clientHeight>o.clientWidth*1.15,f=0,v=!0,L=!1;function I(A){let M=h.x,z=h.y,y=h.z,x=A.x-M,E=A.y-z,R=A.z-y,C=x*x+E*E+R*R;if(C<1e-6)return!1;for(let H=0;H<c.total;H++){if(c.owner[H]===B&&c.index[H]<14)continue;let N=c.pos[H*3]-M,Y=c.pos[H*3+1]-z,te=c.pos[H*3+2]-y,j=(N*x+Y*E+te*R)/C;if(j<=.04||j>=.9)continue;let _=N-x*j,K=Y-E*j,G=te-R*j,U=c.rad[H]*.9;if(_*_+K*K+G*G<U*U)return!0}return!1}function de(A,M){re+=A,F==="free"&&q&&re>16&&!ge&&(F="cinematic",D||(ie=!0,oe="hero"));let z=o.clientWidth/Math.max(1,o.clientHeight),y=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(z,.2))*180/Math.PI);if(Math.abs(t.fov-y)>.05&&t.perspective(y),me(A),F==="cinematic"&&D)Q+=A,Q>(ne===0?10:7)&&(ne=1,Z(Ae(),"auto")),k.theta+=A*.09,k.r=ae(),k.phi=.84+.05*Math.sin(M*.11);else if(F==="cinematic"){Q+=A,Q>11&&(++ne%4===0?ke("auto"):Z(Ae(),"auto"));let j=ce(),_=.3*Math.sin(M*.05+B),K=j.theta+_-k.theta;K=Math.atan2(Math.sin(K),Math.cos(K)),k.theta+=K*Math.min(1,A*.5),k.r=1.05+.25*Math.sin(M*.13),k.phi=Math.min(1.2,Math.max(.55,j.phi))+.08*Math.sin(M*.09)}let x=u[B].headPoint();if(v&&D)T.set(ue.x,ue.y,ue.z),S.copy(T),g.r=k.r=ae(),g.phi=k.phi=.84,g.theta=k.theta=.9;else if(v){T.copy(x),S.copy(x);let j=ce();k.theta=g.theta=j.theta,g.r=k.r=1.15,g.phi=k.phi=Math.min(1.2,Math.max(.55,j.phi))}D?S.set(ue.x,ue.y,ue.z):ie&&F==="free"&&g.r>2.2?S.set(0,.3,0).lerp(x,Qt((3.2-g.r)/1,0,1)):ie?S.copy(x):F==="free"&&oe==="point"?S.lerp(b,Math.min(1,A*.8)):S.copy(T);let E=L?1:1-Math.exp(-A*(F==="cinematic"?1.4:2.6)),R=L?1:1-Math.exp(-A*2.2);if(L&&!D&&F==="cinematic"){let j=ce();k.theta=j.theta,k.phi=Math.min(1.2,Math.max(.55,j.phi)),k.r=1.15}if(T.lerp(S,E),g.r+=(k.r-g.r)*R,g.phi+=(k.phi-g.phi)*R,g.theta+=(k.theta-g.theta)*R,v&&D&&(J=g.r,v=!1),v){for(let j=0;j<14;j++){let _=Math.max(.22,g.phi+f);if(h.set(T.x+g.r*Math.sin(_)*Math.cos(g.theta),T.y+g.r*Math.cos(_),T.z+g.r*Math.sin(_)*Math.sin(g.theta)),!I(x))break;f=Math.max(-.62,f-.05)}J=h.distanceTo(x),v=!1}if(D)f+=(0-f)*Math.min(1,A*2);else if(F==="cinematic"||ie&&!ge){let j=I(x);f+=j?-A*(F==="cinematic"?.55:.3):A*.12,f=Math.max(-.62,Math.min(0,f))}else f+=(0-f)*Math.min(1,A);let C=Math.max(.22,g.phi+f);h.set(T.x+g.r*Math.sin(C)*Math.cos(g.theta),T.y+g.r*Math.cos(C),T.z+g.r*Math.sin(C)*Math.sin(g.theta));let H=Ye(h.x,h.z)+(F==="cinematic"?.32:.12);h.y<H&&(h.y=H);for(let j=0;j<2;j++)for(let _=0;_<c.total;_++){let K=h.x-c.pos[_*3],G=h.y-c.pos[_*3+1],U=h.z-c.pos[_*3+2],$=c.rad[_]+t.near*2+.05,he=K*K+G*G+U*U;if(he>=$*$||he<1e-10)continue;let _e=Math.sqrt(he),Ee=($-_e)/_e;h.x+=K*Ee,h.y+=G*Ee,h.z+=U*Ee}let N=D?g.r*(m()?.075:0):g.r*(m()?.1:.08);t.place([h.x,h.y,h.z],[T.x,T.y-N,T.z]),i&&(i.density=.23/Math.max(1,h.distanceTo(T)));let Y=b;if(oe==="knot")Y=a.set(ue.x,ue.y,ue.z);else if(oe==="hero"){Y=a.copy(h).sub(x);let j=Y.length()||1;Y.times(Math.min(j*.5,u[B].sp.radius*.45)/j).add(x)}let te=fe.copy(Y).sub(h).dot(d());J+=(Math.max(.15,te)-J)*(1-Math.exp(-A*3.2)),L&&(J=Math.max(.15,te)),n&&(n.uniforms.uFocus.value=J),L=!1}function X(){o.removeEventListener("pointerdown",ye),o.removeEventListener("pointermove",w),o.removeEventListener("pointerup",we),o.removeEventListener("pointercancel",we),o.removeEventListener("pointerleave",Te),o.removeEventListener("wheel",pe)}return{update:de,dispose:X,setHero:Z,setOverview:ke,pickVisible:()=>Ae(),cut(){L=!0},get hero(){return D?-1:B},get overview(){return D},get mode(){return F},get focus(){return J},setCinematic(A){q=A,F=A?"cinematic":"free",A&&!D&&(ie=!0,oe="hero")},nudge(A){let M=u.length,z=D?-1:B,y=((z+1+A)%(M+1)+(M+1))%(M+1)-1;y<0?ke("user"):(Z(y,"user"),F==="free"&&(ie=!0))},get lens(){return n},set lens(A){n=A}}}function fo(){let e=null,t=null,o=null,i=null,n=!1,s=null;function r(){let h=e.sampleRate*2,d=e.createBuffer(1,h,e.sampleRate),T=d.getChannelData(0),S=0;for(let b=0;b<h;b++){let g=Math.random()*2-1;S=.97*S+.03*g,T[b]=S*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return d}function l(){if(e)return;let h=globalThis.AudioContext||globalThis.webkitAudioContext;if(!h)return;e=new h,t=e.createGain(),t.gain.value=n?0:.8,t.connect(e.destination),s=r();let d=e.createBufferSource();d.buffer=s,d.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,o=e.createGain(),o.gain.value=0,d.connect(i).connect(o).connect(t),d.start();let T=e.createBufferSource();T.buffer=s,T.loop=!0,T.playbackRate.value=.5;let S=e.createBiquadFilter();S.type="lowpass",S.frequency.value=160;let b=e.createGain();b.gain.value=.05,T.connect(S).connect(b).connect(t),T.start()}function c(h){if(!e||!o)return;let d=e.currentTime;o.gain.setTargetAtTime(.015+h*.16,d,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,d,.3)}function u(){if(!e||n)return;let h=e.currentTime,d=e.createBufferSource();d.buffer=s,d.playbackRate.value=1.6;let T=e.createBiquadFilter();T.type="highpass",T.frequency.value=3500;let S=e.createBiquadFilter();S.type="peaking",S.frequency.value=6e3,S.gain.value=8;let b=e.createGain();b.gain.setValueAtTime(0,h),b.gain.linearRampToValueAtTime(.35,h+.06),b.gain.exponentialRampToValueAtTime(.001,h+.9),d.connect(T).connect(S).connect(b).connect(t),d.start(h,Math.random()),d.stop(h+1)}return{start:l,update:c,hiss:u,resume(){e?.resume?.()},setMuted(h){n=h,t&&t.gain.setTargetAtTime(h?0:.8,e.currentTime,.05)},get started(){return!!e}}}var rt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],ho={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function po(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function mo(e,t={}){globalThis.clarity={aiDiscover:Zt,getAIAuditLog:Pn,clock:ot,game:()=>Zt().find(o=>o.component===e)??null,...t}}function go(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let t=new URLSearchParams(location.search).get("q");if(t==="high"||t==="low")return t}catch{}return"high"}function vo(e){let t=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?t?1.5:1.75:t?1.25:1.5}function Ao(){try{return window.top===window.self}catch{return!1}}function yo({children:e}={}){return bt(()=>{let t=Le(go()),o=Le(Ao()),i=Le(-1),n=Le(!0),s=Le(!1),r=Le(0),l=Le(!0),c=Le(-1),u=Le(!0),h=Le(!1),d=Le([]),T=Le(0),S=Le(po()),b=Le(!0),g=$e(()=>ho.en),k=$e(()=>i.get()<0?g.get().knot:rt[i.get()].en.name),F=$e(()=>i.get()<0?g.get().knotSub:rt[i.get()].latin),B=$e(()=>i.get()<0?g.get().knotFact:rt[i.get()].en.fact),Q=$e(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),re=$e(()=>c.get()>=0?rt[c.get()].en.name:""),ie=$e(()=>[{k:-1,id:"knot",name:g.get().knot,on:i.get()<0}].concat(rt.map((V,Me)=>({k:Me,id:V.id,name:V.en.name,on:Me===i.get()})))),D=co({species:rt,quality:t.get(),warmSeconds:t.get()==="high"?9:7}),ne=lo({quality:t.get(),nest:D}),ue=fo(),me=null,ae=null,ke=0,J=0,oe=0;function q(V){ae&&(V<0?ae.setOverview("user"):ae.setHero(V,"user"))}function xe(V){ae&&ae.nudge(V)}function le(){b.set(!b.get()),J=0}function ge(){n.set(!n.get()),ae&&ae.setCinematic(n.get())}function be(){l.set(!l.get()),ue.setMuted(!l.get()),l.get()&&(ue.start(),ue.resume())}function P(V){if(V!==t.get()){try{let Me=new URL(location.href);Me.searchParams.delete("q"),Me.hash=V,history.replaceState(null,"",Me.toString())}catch{}location.reload()}}function W(){if(!me)return;let V=document.createElement("a");V.href=me.screenshot("image/png"),V.download="serpentine-"+(i.get()<0?"knot":rt[i.get()].id)+".png",V.click()}function ee(V){me=V,ae=uo({nest:D,camera:V.camera,canvas:V.canvas,fog:D.world.fog,lens:V.effects,onHero:Me=>{i.set(Me),b.set(!0),J=0},onGrab:Me=>{c.set(Me),Me>=0&&ue.hiss()},onFirstTouch:()=>{u.set(!1),l.get()&&(ue.start(),ue.resume())}})}function Ce(V){if(!D.warm){r.set(Math.round(D.warmSlice(14)*100));return}!s.get()&&ae&&(d.set(D.snapshot()),s.set(!0)),D.update(V,ot.elapsed),ae&&ae.update(V,ot.elapsed),ue.update(D.activity),J=J+V,b.get()&&J>7&&b.set(!1),ke=ke+V,ke>.5&&(ke=0,d.set(D.snapshot()),T.set(ae?Math.round(ae.focus*100)/100:0))}function Ne(V){if(!ae)return;if(V==="knot"||V==="all"||V===-1){ae.setOverview("agent");return}let Me=rt.findIndex(Re=>Re.id===V||Re.en.name===V);Me>=0&&ae.setHero(Me,"agent")}let ve=mn({object:D.root}),p=gn({class:"serp-scene",dpr:$e(()=>vo(t.get())),camera:{fov:30,near:.05,far:40},effects:ne,onCreated:V=>ee(V),children:{default:[ve]}}),O=De(()=>g.get().title),se=document.createElement("b");se.appendChild(O);let Z=De(()=>g.get().tagline),ce=document.createElement("i");ce.appendChild(Z);let Ae=document.createTextNode("Clarity.js · its own renderer"),ye=document.createElement("span");ye.appendChild(Ae);let w=document.createElement("div");w.className="serp-plate",w.appendChild(se),w.appendChild(ce),w.appendChild(ye);let we=De(()=>l.get()?"🔊":"🔇"),pe=document.createElement("button");pe.className="serp-chip",pe.addEventListener("click",V=>{be()}),ze(()=>{Ct(pe,"aria-label",g.get().sound)}),pe.appendChild(we);let Te=kt(()=>o.get(),()=>{let V=document.createTextNode("📷"),Me=document.createElement("button");return Me.className="serp-chip",Me.setAttribute("data-testid","photo"),Me.addEventListener("click",Re=>{W()}),ze(()=>{Ct(Me,"aria-label",g.get().photo)}),Me.appendChild(V),xt(Me)}),fe=document.createTextNode("?"),a=document.createElement("button");a.className="serp-chip",a.addEventListener("click",V=>{h.set(!h.get())}),a.appendChild(fe);let m=document.createElement("div");m.className="serp-top",m.appendChild(pe),m.appendChild(Te),m.appendChild(a);let f=kt(()=>h.get(),()=>{let V=De(()=>g.get().about),Me=document.createElement("p");Me.appendChild(V);let Re=De(()=>g.get().quality),it=document.createElement("span");it.appendChild(Re);let Wt=De(()=>g.get().high),At=document.createElement("button");ze(()=>lt(At,t.get()==="high"?"on":"")),At.addEventListener("click",Mt=>{P("high")}),At.appendChild(Wt);let Vt=De(()=>g.get().low),ft=document.createElement("button");ze(()=>lt(ft,t.get()==="low"?"on":"")),ft.addEventListener("click",Mt=>{P("low")}),ft.appendChild(Vt);let at=document.createElement("div");at.className="serp-seg",at.appendChild(it),at.appendChild(At),at.appendChild(ft);let dt=document.createElement("div");return dt.className="serp-about",dt.appendChild(Me),dt.appendChild(at),xt(dt)}),v=De(()=>Q.get()),L=document.createElement("div");L.className="serp-card-k",L.appendChild(v);let I=De(()=>k.get()),de=document.createElement("h2");de.appendChild(I);let X=De(()=>F.get()),A=document.createElement("em");A.appendChild(X);let M=De(()=>B.get()),z=document.createElement("p");z.appendChild(M);let y=Bn(()=>ie.get(),V=>V?.id,(V,Me)=>{let Re=document.createElement("button");return ze(()=>lt(Re,"serp-dot d-"+V.get().id+(V.get().on?" on":""))),ze(()=>{Ct(Re,"title",V.get().name)}),ze(()=>{Ct(Re,"aria-label",V.get().name)}),Re.addEventListener("click",it=>{it.stopPropagation(),q(V.get().k)}),xt(Re)},ie),x=document.createElement("div");x.className="serp-dots",x.appendChild(y);let E=document.createElement("div");ze(()=>lt(E,"serp-card"+(b.get()?"":" collapsed"))),E.setAttribute("data-testid","species-card"),E.addEventListener("click",V=>{le()}),E.appendChild(L),E.appendChild(de),E.appendChild(A),E.appendChild(z),E.appendChild(x);let R=document.createTextNode("‹"),C=document.createElement("button");C.className="serp-chip",C.addEventListener("click",V=>{xe(-1)}),C.setAttribute("aria-label","previous"),C.appendChild(R);let H=De(()=>n.get()?"● "+g.get().cinematic:"○ "+g.get().free),N=document.createElement("button");ze(()=>lt(N,"serp-chip wide"+(n.get()?" on":""))),N.setAttribute("data-testid","cinematic"),N.addEventListener("click",V=>{ge()}),N.appendChild(H);let Y=document.createTextNode("›"),te=document.createElement("button");te.className="serp-chip",te.addEventListener("click",V=>{xe(1)}),te.setAttribute("aria-label","next"),te.appendChild(Y);let j=document.createElement("div");j.className="serp-nav",j.appendChild(C),j.appendChild(N),j.appendChild(te);let _=kt(()=>c.get()>=0,()=>{let V=document.createTextNode("✋ "),Me=De(()=>re.get()),Re=document.createElement("div");return Re.className="serp-held",Re.appendChild(V),Re.appendChild(Me),xt(Re)}),K=kt(()=>u.get()&&s.get(),()=>{let V=De(()=>S.get()?g.get().hintTouch:g.get().hint),Me=document.createElement("div");return Me.className="serp-hint",Me.appendChild(V),xt(Me)}),G=De(()=>g.get().title),U=document.createElement("div");U.className="serp-loading-word",U.appendChild(G);let $=document.createElement("i");ze(()=>In($,`width:${r.get()}%`));let he=document.createElement("div");he.className="serp-bar",he.appendChild($);let _e=De(()=>g.get().loading),Ee=document.createTextNode(" · "),We=De(()=>r.get()),Ge=document.createTextNode("%"),He=document.createElement("div");He.className="serp-loading-label",He.appendChild(_e),He.appendChild(Ee),He.appendChild(We),He.appendChild(Ge);let Xe=document.createElement("div");ze(()=>lt(Xe,"serp-loading"+(s.get()?" gone":""))),Xe.appendChild(U),Xe.appendChild(he),Xe.appendChild(He);let je=document.createElement("div");return ze(()=>lt(je,"serp"+(s.get()?" is-ready":"")+(c.get()>=0?" is-holding":""))),je.appendChild(p),je.appendChild(w),je.appendChild(m),je.appendChild(f),je.appendChild(E),je.appendChild(j),je.appendChild(_),je.appendChild(K),je.appendChild(Xe),Jt(()=>{mo("Serpentine",{nest:D,sim:D.sim,rig:()=>ae,scene:()=>me}),fn(V=>Ce(V))}),je.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{let V=et(i.get());return tt({type:"read",component:"Serpentine",field:"hero",value:V}),V},snakes:()=>{let V=et(d.get());return tt({type:"read",component:"Serpentine",field:"snakes",value:V}),V},held:()=>{let V=et(c.get());return tt({type:"read",component:"Serpentine",field:"held",value:V}),V},cinematic:()=>{let V=et(n.get());return tt({type:"read",component:"Serpentine",field:"cinematic",value:V}),V}},snapshot:()=>{let V={hero:et(i.get()),snakes:et(d.get()),held:et(c.get()),cinematic:et(n.get())};return tt({type:"snapshot",component:"Serpentine",value:V}),V},read(V){if(Object.prototype.hasOwnProperty.call(this.readable,V))return this.readable[V]();Fn("Serpentine",V,"read")},actionable:{focus:(...V)=>(tt({type:"act",component:"Serpentine",action:"focus",args:V}),Rn(()=>Ne(...V)))},act(V,...Me){if(Object.prototype.hasOwnProperty.call(this.actionable,V))return this.actionable[V](...Me);throw tt({type:"unknown_action",component:"Serpentine",action:V}),new Error("[Clarity AI] Unknown action '"+V+"' on Serpentine. Declared: focus")},params:{focus:["id"]},batch(V){return V(this)},forbidden:[]},je},"Serpentine")}kn(yo,document.getElementById("app"));
