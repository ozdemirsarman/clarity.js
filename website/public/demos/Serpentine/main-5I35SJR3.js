var Je=null,Ne=null,Bt=0,qt=!1,Mo=1,yt=new Set,st=class{constructor(t=Ne){this.id=Mo++,this.parent=t,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=t?t.ctx:null,this.onError=null,t&&(t.children??(t.children=new Set)).add(this)}disposeChildren(){if(this.children){let t=[...this.children];this.children=null;for(let o=t.length-1;o>=0;o--)t[o].dispose()}if(this.disposers){let t=this.disposers;this.disposers=null;for(let o=t.length-1;o>=0;o--)try{t[o]()}catch(i){console.error("[Clarity cleanup]",i)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function ct(e,t,o){let i=Ne,n=Je;Ne=e,Je=t;try{return o()}finally{Ne=i,Je=n}}function Eo(e,t){for(let o=t;o;o=o.parent)if(typeof o.onError=="function"){o.onError(e);return}throw e}function kn(e){Je&&!Je.disposed&&(e._subscribers.add(Je),Je._deps.add(e))}function Tn(e){for(let t of[...e._subscribers])t._mark()}function Cn(){if(Bt>0||qt)return;qt=!0;let e=null,t=0;try{for(;yt.size>0;){if(++t>1e5)throw yt.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let o=[...yt].sort((i,n)=>i.id-n.id);yt.clear();for(let i of o)if(!i.disposed)try{i._run()}catch(n){e??(e=n)}}}finally{qt=!1}if(e)throw e}function It(e){for(let t of e._deps)t._subscribers.delete(e);e._deps.clear()}function Fe(e){let t=e,o=new Set,i=()=>{o.size&&(Tn(n),Cn())},n={get(){return kn(n),t},set(s){return Object.is(t,s)||(t=s,i()),s},notify(){Ot++,i()},_notifyQuiet:i,update(s){return n.set(s(t))},peek(){return t},subscribe(s){let r=!0;return Le(()=>{let l=n.get();if(r){r=!1;return}Et(()=>s(l))})},_type:"signal",_subscribers:o};return n}function Le(e){let t=new st(Ne);t._type="effect",t._fn=e,t._deps=new Set,t._cleanup=null,t._mark=()=>{t.disposed||yt.add(t)},t._run=()=>{if(!t.disposed){if(t.disposeChildren(),t._cleanup){let n=t._cleanup;t._cleanup=null;try{n()}catch(s){console.error("[Clarity effect cleanup]",s)}}It(t);try{let n=ct(t,t,e);typeof n=="function"&&(t._cleanup=n)}catch(n){Eo(n,t.parent)}}};let o=t.dispose.bind(t);t.dispose=()=>{if(!t.disposed&&(o(),yt.delete(t),It(t),t._cleanup)){let n=t._cleanup;t._cleanup=null;try{n()}catch(s){console.error("[Clarity effect cleanup]",s)}}},t._run();let i=()=>t.dispose();return i._effect=t,i}function $e(e){let t,i={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){i._dirty||(i._dirty=!0,Tn(i))},get(){return kn(i),i._dirty&&(It(i),t=ct(Ne,i,e),i._dirty=!1),t},peek(){return i._dirty&&(It(i),t=ct(Ne,i,e),i._dirty=!1),t}};return i}function Xt(e){Bt++;try{return e()}finally{Bt--,Bt===0&&Cn()}}function Et(e){let t=Je;Je=null;try{return e()}finally{Je=t}}function Ut(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var Ot=0;function Rn(){return Ne}function St(e){return Ne&&(Ne.disposers??(Ne.disposers=[])).push(e),e}function Jt(e){Ne&&(Ne.mounts??(Ne.mounts=[])).push(e)}function kt(e){if(!e||e.disposed)return;if(e.children)for(let o of[...e.children])kt(o);if(e.mounted)return;e.mounted=!0;let t=e.mounts;if(e.mounts=null,!!t)for(let o of t)try{let i=ct(e,null,o);typeof i=="function"&&(e.disposers??(e.disposers=[])).push(i)}catch(i){console.error("[Clarity onMount]",i)}}var pt=new Set;function Zt(){return[...pt].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function Nn(e,t,o={}){if(!t)throw new Error("[Clarity] mount: container element not found");t.innerHTML="";let i=new st(null),n;try{n=ct(i,null,()=>e(o))}catch(c){throw i.dispose(),c}if(!Bn(n))return i.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let s=n.nodeType===11?[...n.childNodes]:[n];t.appendChild(n);for(let c of s)c.__clarity_ai__&&pt.add(c);kt(i);for(let c of s)So(c);let r=!1,l=()=>{if(!r){r=!0,i.dispose();for(let c of s)pt.delete(c),ko(c),c.parentNode&&c.parentNode.removeChild(c)}};return globalThis.__clarity_hmr__?.roots.add({ComponentFn:e,container:t,props:o,unmount:l}),l}function So(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(o.__clarity_ai__&&pt.add(o),typeof o.__clarity_mount__=="function"&&!o.__clarity_mounted__){o.__clarity_mounted__=!0;try{o.__clarity_mount__()}catch(i){console.error("[Clarity onMount]",i)}}}function ko(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(typeof o.__clarity_cleanup__=="function"&&!o.__clarity_cleaned__){o.__clarity_cleaned__=!0,pt.delete(o);try{o.__clarity_cleanup__()}catch(i){console.error("[Clarity onCleanup]",i)}}}var To=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Co=/^(javascript|vbscript|data):/i,Ro=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function No(e,t){if(t==null||typeof t=="boolean"||!To.has(String(e).toLowerCase()))return t;let o=String(t).replace(/[\u0000-\u0020]+/g,"");return Co.test(o)&&!Ro.test(o)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):t}var Mn=null;function Pn(e){Mn?Mn._mounts.push(e):Ne?Jt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Fn=[],Po=new Set,Kt=!1;function et(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(En):Object.fromEntries(Object.entries(e).map(([t,o])=>[t,En(o)])))}catch{return Object.freeze(e)}}function En(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function tt(e){let t=Object.freeze({...e,timestamp:Date.now()});return Fn.push(t),Po.forEach(o=>{try{o(t)}catch{}}),t}function Ln(e){return Xt(()=>{let t=Kt;Kt=!0;try{return e()}finally{Kt=t}})}function zn(){return[...Fn]}var Yt=class extends Error{constructor(t,o={}){super(t),this.name="ClarityAIForbiddenError",this.component=o.component,this.field=o.field,this.kind=o.kind}};function Dn(e,t,o="access"){throw tt({type:"forbidden_"+o,component:e,field:t}),new Yt(`[Clarity AI] Forbidden: an agent attempted to ${o} '${t}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:t,kind:o})}var Fo="http://www.w3.org/2000/svg",Sn="http://www.w3.org/1999/xlink";function Bn(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function mt(e){if(e==null||e===!1||e===!0)return null;if(Bn(e))return e;if(Array.isArray(e)){let t=document.createDocumentFragment();for(let o of e.flat(1/0)){let i=mt(o);i&&t.appendChild(i)}return t}return document.createTextNode(String(e))}function xt(...e){if(e.length===1)return e[0]??null;let t=document.createDocumentFragment();for(let o of e)o&&t.appendChild(o);return t}function On(e){let t=document.createComment(e),o=document.createComment("/"+e),i=document.createDocumentFragment();return i.appendChild(t),i.appendChild(o),{start:t,end:o,frag:i}}function Lo(e,t){let o=t.parentNode;if(!o)return;let i=e.nextSibling;for(;i&&i!==t;){let n=i.nextSibling;o.removeChild(i),i=n}}function zo(e,t){e&&t.parentNode&&t.parentNode.insertBefore(e,t)}function In(e){return!!(e&&e.isConnected)}function bt(e,t){let o=new st(Ne);o.name=t;let i=ct(o,null,e);return i&&typeof i=="object"&&i.nodeType===1&&(i.__clarity_owner__=o,i.__clarity_cleanup__=()=>o.dispose(),i.__clarity_mount__=()=>kt(o),i.__clarity_ai__&&((o.mounts??(o.mounts=[])).unshift(()=>{pt.add(i)}),(o.disposers??(o.disposers=[])).push(()=>{pt.delete(i)}))),i}function Do(e,t,o="clarity:block"){let{start:i,end:n,frag:s}=On(o),r=Ne,l=null,c,f=!0;return Le(()=>{let p=e();!f&&Object.is(p,c)||(f=!1,c=p,Et(()=>{l&&(l.dispose(),l=null),Lo(i,n),l=new st(r);let h=mt(ct(l,null,()=>t(p)));zo(h,n),In(n)&&kt(l)}))}),s}function Tt(e,t,o){return Do(()=>!!e(),i=>i?t():o?o():null,"clarity:when")}function Un(e,t,o,i){let{start:n,end:s,frag:r}=On("clarity:list"),l=new st(Ne),c=[],f=new Map,p=Ot,h=v=>v.start??v.node,S=(v,k)=>{let F=s.parentNode;if(!F)return;if(!v.start){F.insertBefore(v.node,k);return}let B=v.start;for(;B;){let V=B.nextSibling;if(F.insertBefore(B,k),B===v.end)break;B=V}},M=v=>{v.owner.dispose();let k=s.parentNode;if(!v.start){v.node?.parentNode?.removeChild(v.node);return}let F=v.start;for(;F;){let B=F.nextSibling;if(F.parentNode?.removeChild(F),F===v.end)break;F=B}},b=(v,k,F)=>{let B={key:F,item:Fe(v),index:Fe(k),owner:new st(l),pos:-1};i&&i._type==="signal"&&(B.item._source=i);let V=mt(ct(B.owner,null,()=>o(B.item,B.index)));if(V||(V=document.createTextNode("")),V.nodeType===11){B.start=document.createComment("row"),B.end=document.createComment("/row");let oe=document.createDocumentFragment();oe.appendChild(B.start),oe.appendChild(V),oe.appendChild(B.end),B.frag=oe}else B.node=V;return B};return Le(()=>{let v=e();v==null?v=[]:Array.isArray(v)||(v=typeof v[Symbol.iterator]=="function"?Array.from(v):[]),Et(()=>{c.forEach((D,re)=>{D.pos=re});let k=p!==Ot,F=new Array(v.length),B=[];for(let D=0;D<v.length;D++){let re=v[D],de=t?t(re,D):re,ve=f.get(de),ce=ve&&ve.length?ve.shift():null;ce?(k&&Object.is(ce.item.peek(),re)?ce.item._notifyQuiet():ce.item.set(re),ce.index.set(D)):(ce=b(re,D,de),B.push(ce)),F[D]=ce}for(let D of f.values())for(let re of D)M(re);let V=F.map(D=>D.pos>=0&&!B.includes(D)?D.pos:-1),oe=Bo(V),se=s;for(let D=F.length-1;D>=0;D--){let re=F[D];re.frag?(s.parentNode?.insertBefore(re.frag,se),re.frag=null):oe[D]||S(re,se),se=h(re)}c=F,p=Ot,f=new Map;for(let D of c){let re=f.get(D.key);re?re.push(D):f.set(D.key,[D])}if(B.length&&In(s))for(let D of B)kt(D.owner)})}),r}function Bo(e){let t=e.length,o=new Array(t).fill(!1),i=[],n=new Array(t).fill(-1);for(let r=0;r<t;r++){let l=e[r];if(l<0)continue;let c=0,f=i.length;for(;c<f;){let p=c+f>>1;e[i[p]]<l?c=p+1:f=p}c>0&&(n[r]=i[c-1]),i[c]=r}let s=i.length?i[i.length-1]:-1;for(;s>=0;)o[s]=!0,s=n[s];return o}function ze(e){if(typeof e!="function")return mt(e)??document.createTextNode("");let t=null,o=null,i=s=>{if(!o){o=s;return}let r=o[0],l=r.parentNode;if(l){let c=new Set(s);for(let f of s)l.insertBefore(f,r);for(let f of o)!c.has(f)&&f.parentNode===l&&l.removeChild(f)}o=s};if(Le(()=>{let s=e();if(s==null||typeof s!="object"){let c=s==null?"":String(s);if(t&&o&&o.length===1&&o[0]===t){t.data!==c&&(t.data=c);return}t=document.createTextNode(c),i([t]);return}let r=mt(s),l=r?r.nodeType===11?[...r.childNodes]:[r]:[];l.length===0&&(l=[document.createTextNode("")]),t=null,i(l)}),o.length===1)return o[0];let n=document.createDocumentFragment();for(let s of o)n.appendChild(s);return n}function Ct(e,t,o){if(o==null||o===!1){t.startsWith("xlink:")?e.removeAttributeNS?.(Sn,t.slice(6)):e.removeAttribute(t);return}let i=o===!0?"":No(t,String(o));t.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(Sn,t,i):e.setAttribute(t,i)}function Hn(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(Hn).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(t=>e[t]).join(" "):String(e)}function lt(e,t,o){let i=[Hn(t),o].filter(Boolean).join(" ");e.namespaceURI===Fo||typeof e.className!="string"?e.setAttribute("class",i):e.className!==i&&(e.className=i)}function Gn(e,t){if(t==null||t===!1){e.removeAttribute("style");return}if(typeof t=="string"){e.setAttribute("style",t);return}if(typeof t=="object"){e.style.cssText="";for(let[o,i]of Object.entries(t)){if(i==null||i===!1)continue;let n=o.startsWith("--")?o:o.replace(/[A-Z]/g,s=>"-"+s.toLowerCase());typeof e.style.setProperty=="function"?e.style.setProperty(n,String(i)):e.style[o]=i}}}var Ie={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,t,o){let i=Math.sin(o/2);return e[0]=t[0]*i,e[1]=t[1]*i,e[2]=t[2]*i,e[3]=Math.cos(o/2),e},copy(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e},multiply(e,t,o){let i=t[0],n=t[1],s=t[2],r=t[3],l=o[0],c=o[1],f=o[2],p=o[3];return e[0]=i*p+r*l+n*f-s*c,e[1]=n*p+r*c+s*l-i*f,e[2]=s*p+r*f+i*c-n*l,e[3]=r*p-i*l-n*c-s*f,e},slerp(e,t,o,i){let n=o[0],s=o[1],r=o[2],l=o[3],c=t[0]*n+t[1]*s+t[2]*r+t[3]*l;c<0&&(c=-c,n=-n,s=-s,r=-r,l=-l);let f=1-i,p=i;if(c<.9995){let k=Math.acos(c),F=Math.sin(k);f=Math.sin((1-i)*k)/F,p=Math.sin(i*k)/F}let h=t[0]*f+n*p,S=t[1]*f+s*p,M=t[2]*f+r*p,b=t[3]*f+l*p,v=Math.hypot(h,S,M,b)||1;return e[0]=h/v,e[1]=S/v,e[2]=M/v,e[3]=b/v,e},look(e,t,o=[0,1,0]){let i=t[0],n=t[1],s=t[2],r=Math.hypot(i,n,s);if(r<1e-9)return e;i/=r,n/=r,s/=r;let l=o[1]*s-o[2]*n,c=o[2]*i-o[0]*s,f=o[0]*n-o[1]*i;r=Math.hypot(l,c,f),r<1e-6&&(l=1,c=0,f=0,r=1),l/=r,c/=r,f/=r;let p=n*f-s*c,h=s*l-i*f,S=i*c-n*l,M=l+h+s;if(M>0){let b=Math.sqrt(M+1)*2;e[3]=b/4,e[0]=(S-n)/b,e[1]=(i-f)/b,e[2]=(c-p)/b}else if(l>h&&l>s){let b=Math.sqrt(1+l-h-s)*2;e[3]=(S-n)/b,e[0]=b/4,e[1]=(p+c)/b,e[2]=(i+f)/b}else if(h>s){let b=Math.sqrt(1+h-l-s)*2;e[3]=(i-f)/b,e[0]=(p+c)/b,e[1]=b/4,e[2]=(n+S)/b}else{let b=Math.sqrt(1+s-l-h)*2;e[3]=(c-p)/b,e[0]=(i+f)/b,e[1]=(n+S)/b,e[2]=b/4}return e},fromEulerYXZ(e,t,o,i){let n=Math.cos(t/2),s=Math.cos(o/2),r=Math.cos(i/2),l=Math.sin(t/2),c=Math.sin(o/2),f=Math.sin(i/2);return e[0]=l*s*r+n*c*f,e[1]=n*c*r-l*s*f,e[2]=n*s*f-l*c*r,e[3]=n*s*r+l*c*f,e}},Ee={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,t){return e.set(t),e},multiply(e,t,o){let i=t[0],n=t[1],s=t[2],r=t[3],l=t[4],c=t[5],f=t[6],p=t[7],h=t[8],S=t[9],M=t[10],b=t[11],v=t[12],k=t[13],F=t[14],B=t[15];for(let V=0;V<4;V++){let oe=o[V*4],se=o[V*4+1],D=o[V*4+2],re=o[V*4+3];e[V*4]=i*oe+l*se+h*D+v*re,e[V*4+1]=n*oe+c*se+S*D+k*re,e[V*4+2]=s*oe+f*se+M*D+F*re,e[V*4+3]=r*oe+p*se+b*D+B*re}return e},invert(e,t){let o=t[0],i=t[1],n=t[2],s=t[3],r=t[4],l=t[5],c=t[6],f=t[7],p=t[8],h=t[9],S=t[10],M=t[11],b=t[12],v=t[13],k=t[14],F=t[15],B=o*l-i*r,V=o*c-n*r,oe=o*f-s*r,se=i*c-n*l,D=i*f-s*l,re=n*f-s*c,de=p*v-h*b,ve=p*k-S*b,ce=p*F-M*b,ke=h*k-S*v,X=h*F-M*v,ne=S*F-M*k,$=B*ne-V*X+oe*ke+se*ce-D*ve+re*de;return $?($=1/$,e[0]=(l*ne-c*X+f*ke)*$,e[1]=(n*X-i*ne-s*ke)*$,e[2]=(v*re-k*D+F*se)*$,e[3]=(S*D-h*re-M*se)*$,e[4]=(c*ce-r*ne-f*ve)*$,e[5]=(o*ne-n*ce+s*ve)*$,e[6]=(k*oe-b*re-F*V)*$,e[7]=(p*re-S*oe+M*V)*$,e[8]=(r*X-l*ce+f*de)*$,e[9]=(i*ce-o*X-s*de)*$,e[10]=(b*D-v*oe+F*B)*$,e[11]=(h*oe-p*D-M*B)*$,e[12]=(l*ve-r*ke-c*de)*$,e[13]=(o*ke-i*ve+n*de)*$,e[14]=(v*V-b*se-k*B)*$,e[15]=(p*se-h*V+S*B)*$,e):Ee.identity(e)},perspective(e,t,o,i,n){let s=1/Math.tan(t/2),r=1/(i-n);return e.fill(0),e[0]=s/o,e[5]=s,e[10]=(n+i)*r,e[11]=-1,e[14]=2*n*i*r,e},ortho(e,t,o,i,n,s,r){let l=1/(t-o),c=1/(i-n),f=1/(s-r);return e.fill(0),e[0]=-2*l,e[5]=-2*c,e[10]=2*f,e[12]=(t+o)*l,e[13]=(n+i)*c,e[14]=(r+s)*f,e[15]=1,e},compose(e,t,o,i){let n=o[0],s=o[1],r=o[2],l=o[3],c=n+n,f=s+s,p=r+r,h=n*c,S=n*f,M=n*p,b=s*f,v=s*p,k=r*p,F=l*c,B=l*f,V=l*p;return e[0]=(1-(b+k))*i[0],e[1]=(S+V)*i[0],e[2]=(M-B)*i[0],e[3]=0,e[4]=(S-V)*i[1],e[5]=(1-(h+k))*i[1],e[6]=(v+F)*i[1],e[7]=0,e[8]=(M+B)*i[2],e[9]=(v-F)*i[2],e[10]=(1-(h+b))*i[2],e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},lookAt(e,t,o,i=[0,1,0]){let n=t[0]-o[0],s=t[1]-o[1],r=t[2]-o[2],l=Math.hypot(n,s,r)||1;n/=l,s/=l,r/=l;let c=i[1]*r-i[2]*s,f=i[2]*n-i[0]*r,p=i[0]*s-i[1]*n;l=Math.hypot(c,f,p),l<1e-6&&(c=1,f=0,p=0,l=1),c/=l,f/=l,p/=l;let h=s*p-r*f,S=r*c-n*p,M=n*f-s*c;return e[0]=c,e[1]=f,e[2]=p,e[3]=0,e[4]=h,e[5]=S,e[6]=M,e[7]=0,e[8]=n,e[9]=s,e[10]=r,e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},transformPoint(e,t,o){let i=o[0],n=o[1],s=o[2],r=t[3]*i+t[7]*n+t[11]*s+t[15]||1;return e[0]=(t[0]*i+t[4]*n+t[8]*s+t[12])/r,e[1]=(t[1]*i+t[5]*n+t[9]*s+t[13])/r,e[2]=(t[2]*i+t[6]*n+t[10]*s+t[14])/r,e}};var jn=`#version 300 es
`,Qn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,en=0,Ve=class{constructor({attributes:t={},index:o=null,count:i,instances:n,mode:s="triangles"}={}){this.id=++en,this.mode=s,this.attributes={};for(let[l,c]of Object.entries(t))this.attributes[l]={size:3,instanced:!1,dynamic:!1,version:1,...c};this.index=o?{data:o,version:1}:null;let r=Object.values(this.attributes).find(l=>!l.instanced&&l.data);this.count=i??(o?o.length:r?r.data.length/r.size:0),this.instances=n,this._gpu=null}touch(t){return this.attributes[t].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function Ke({vertex:e,fragment:t,uniforms:o={},defines:i={},blend:n=null,depthTest:s=!0,depthWrite:r=!0,cull:l="back",polygonOffset:c=null,colorWrite:f=!0,feedback:p=null}){let h={id:++en,vertex:e,fragment:t,uniforms:o,defines:i,blend:n,depthTest:s,depthWrite:r,cull:l,polygonOffset:c,colorWrite:f,feedback:p,_key:null};return Oo?.(h),h}var Oo=null;var Ze=class{constructor({width:t,height:o=t,depth:i=0,data:n,format:s=i?"r8":"rgba8",filter:r="linear",wrap:l=i?"repeat":"clamp",mipmap:c=!1,srgb:f=!1}){this.width=t,this.height=o,this.depth=i,this.data=n,this.format=s,this.filter=r,this.wrap=l,this.mipmap=c,this.srgb=f,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Pe=class{constructor(t=null,o=null){this.geometry=t,this.material=o,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.skin=null,this.world=Ee.create(),this._local=Ee.create(),this._q=Ie.create()}add(...t){for(let o of t)o.parent?.remove(o),o.parent=this,this.children.push(o);return this}remove(t){let o=this.children.indexOf(t);return o>=0&&(this.children.splice(o,1),t.parent=null),this}updateWorld(t){Ee.compose(this._local,this.position,this.quaternion||Ie.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),t?Ee.multiply(this.world,t,this._local):this.world.set(this._local);for(let o of this.children)o.updateWorld(this.world)}},nt=class{constructor(){this.projection=Ee.create(),this.world=Ee.create(),this.view=Ee.create(),this.viewProjection=Ee.create(),this.inverseProjection=Ee.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(t=this.fov,o=this.aspect,i=this.near,n=this.far){return this.fov=t,this.aspect=o,this.near=i,this.far=n,this.isOrtho=!1,Ee.perspective(this.projection,t*Math.PI/180,o,i,n),this._sync()}ortho(t,o,i,n,s,r){return this.isOrtho=!0,this.near=s,this.far=r,Ee.ortho(this.projection,t,o,i,n,s,r),this._sync()}place(t,o,i){return this.position[0]=t[0],this.position[1]=t[1],this.position[2]=t[2],Ee.lookAt(this.world,t,o,i),this._sync()}shift(t,o,i){return this.position[0]+=t,this.position[1]+=o,this.position[2]+=i,this.world[12]+=t,this.world[13]+=o,this.world[14]+=i,this._sync()}_sync(){return Ee.invert(this.view,this.world),Ee.multiply(this.viewProjection,this.projection,this.view),Ee.invert(this.inverseProjection,this.projection),this}project(t,o=[0,0,0]){return Ee.transformPoint(o,this.viewProjection,t)}ray(t,o,i=[0,0,0],n=[0,0,0]){let s=Ee.invert(Wn,this.viewProjection),r=Ee.transformPoint(Vn,s,[t,o,-1]),l=Ee.transformPoint(qn,s,[t,o,1]),c=l[0]-r[0],f=l[1]-r[1],p=l[2]-r[2],h=Math.hypot(c,f,p)||1;return i[0]=r[0],i[1]=r[1],i[2]=r[2],n[0]=c/h,n[1]=f/h,n[2]=p/h,{origin:i,direction:n}}toGround(t,o,i=0,n=[0,0,0]){let s=Ee.invert(Wn,this.viewProjection),r=Ee.transformPoint(Vn,s,[t,o,-1]),l=Ee.transformPoint(qn,s,[t,o,1]),c=l[1]-r[1];if(Math.abs(c)<1e-9)return null;let f=(i-r[1])/c;return f<0?null:(n[0]=r[0]+(l[0]-r[0])*f,n[1]=i,n[2]=r[2]+(l[2]-r[2])*f,n)}},Wn=Ee.create(),Vn=[0,0,0],qn=[0,0,0],$t=null;var Io=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function tn(e,{alpha:t=!1,antialias:o=!1,preserveDrawingBuffer:i=!1}={}){let n=e.getContext("webgl2",{alpha:t,antialias:o,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!n)throw new Error("[clarity-gl] WebGL2 is not available");let s=Io(n),r=d=>{throw new Error(`[clarity-gl] '${d}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},l=new Map,c={calls:0,triangles:0,programs:0,frames:0,restored:0},f=null,p=e.width,h=e.height,S=null,M=!1,b=!1,v=0,k=new Set,F=new Set,B=()=>{b=!!(n.getExtension("EXT_color_buffer_float")||n.getExtension("EXT_color_buffer_half_float")),n.pixelStorei(n.UNPACK_ALIGNMENT,1)};B(),e.addEventListener("webglcontextlost",d=>{d.preventDefault(),M=!0}),e.addEventListener("webglcontextrestored",()=>{B(),v++,l.clear(),c.programs=0,c.restored++,S=null,f=null;for(let d in ue)ue[d]=void 0;for(let d of k)d._make();n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,p,h),M=!1;for(let d of F)try{d()}catch(O){console.error("[clarity-gl] onRestore:",O)}});function V(d,O,J){let ie=n.createShader(d);if(n.shaderSource(ie,O),n.compileShader(ie),!n.getShaderParameter(ie,n.COMPILE_STATUS)){let le=n.getShaderInfoLog(ie)||"",Ae=+(le.match(/ERROR: \d+:(\d+)/)||[])[1],T=O.split(`
`),ae=Ae?T.slice(Math.max(0,Ae-3),Ae+2).map((xe,fe)=>`${Math.max(1,Ae-2)+fe}: ${xe}`).join(`
`):"";throw n.deleteShader(ie),new Error(`[clarity-gl] ${J} shader did not compile
${le}
${ae}`)}return ie}function oe(d){d._key||(d._key=Object.entries(d.defines).map(([ae,xe])=>`#define ${ae} ${xe}
`).join("")+"\0"+d.vertex+"\0"+d.fragment+(d.feedback?"\0"+Object.keys(d.feedback).join():""));let O=l.get(d._key);if(O)return O;let J=Object.entries(d.defines).map(([ae,xe])=>`#define ${ae} ${xe}
`).join(""),ie=V(n.VERTEX_SHADER,jn+J+Qn+d.vertex,"vertex"),le=V(n.FRAGMENT_SHADER,jn+J+Qn+d.fragment,"fragment"),Ae=n.createProgram();if(n.attachShader(Ae,ie),n.attachShader(Ae,le),d.feedback&&n.transformFeedbackVaryings(Ae,Object.keys(d.feedback),n.SEPARATE_ATTRIBS),n.linkProgram(Ae),n.deleteShader(ie),n.deleteShader(le),!n.getProgramParameter(Ae,n.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+n.getProgramInfoLog(Ae));O={id:++en,handle:Ae,uniforms:[],attributes:[],builtin:{}};let T=0;for(let ae=0,xe=n.getProgramParameter(Ae,n.ACTIVE_UNIFORMS);ae<xe;ae++){let fe=n.getActiveUniform(Ae,ae),Te=fe.name.replace(/\[0\]$/,""),a=n.getUniformLocation(Ae,fe.name),m=fe.type,u,g=null;if(m===n.SAMPLER_2D||m===n.SAMPLER_2D_SHADOW||m===n.SAMPLER_3D||m===n.SAMPLER_CUBE)g={unit:T++,target:m===n.SAMPLER_3D?n.TEXTURE_3D:m===n.SAMPLER_CUBE?n.TEXTURE_CUBE_MAP:n.TEXTURE_2D};else if(m===n.FLOAT)u=fe.size>1?N=>n.uniform1fv(a,N):N=>n.uniform1f(a,N);else if(m===n.FLOAT_VEC2)u=N=>n.uniform2fv(a,N);else if(m===n.FLOAT_VEC3)u=N=>n.uniform3fv(a,N);else if(m===n.FLOAT_VEC4)u=N=>n.uniform4fv(a,N);else if(m===n.FLOAT_MAT4)u=N=>n.uniformMatrix4fv(a,!1,N);else if(m===n.FLOAT_MAT3)u=N=>n.uniformMatrix3fv(a,!1,N);else if(m===n.INT||m===n.BOOL)u=N=>n.uniform1i(a,N);else if(m===n.INT_VEC2)u=N=>n.uniform2iv(a,N);else continue;let I={name:Te,loc:a,set:u,sampler:g};Te==="modelMatrix"||Te==="viewMatrix"||Te==="projectionMatrix"||Te==="cameraPosition"||Te==="tBones"?O.builtin[Te]=I:O.uniforms.push(I)}for(let ae=0,xe=n.getProgramParameter(Ae,n.ACTIVE_ATTRIBUTES);ae<xe;ae++){let fe=n.getActiveAttrib(Ae,ae);fe.name.startsWith("gl_")||O.attributes.push({name:fe.name,loc:n.getAttribLocation(Ae,fe.name),columns:fe.type===n.FLOAT_MAT4?4:1})}return l.set(d._key,O),c.programs++,O}function se(d){if(d._gpu&&d._gpu.gl===n&&d._gpu.gen===v)return d._gpu;let O=new Map,J=new Map,ie=new Map,le=null,Ae=0,T=0;return d._gpu={vaos:J,gl:n,gen:v,lookups:ie,buffer(ae){let xe=d.attributes[ae];if(xe.shared)return se(xe.shared[0]).buffer(xe.shared[1]);let fe=O.get(ae);return fe||(fe={handle:n.createBuffer(),version:0},O.set(ae,fe)),fe.version!==xe.version&&(n.bindBuffer(n.ARRAY_BUFFER,fe.handle),fe.version===0||fe.bytes!==xe.data.byteLength?(n.bufferData(n.ARRAY_BUFFER,xe.data,xe.dynamic?n.DYNAMIC_DRAW:n.STATIC_DRAW),fe.bytes=xe.data.byteLength):n.bufferSubData(n.ARRAY_BUFFER,0,xe.data),fe.version=xe.version),fe.handle},index(){return d.index?(le||(le=n.createBuffer()),Ae!==d.index.version&&(n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,le),n.bufferData(n.ELEMENT_ARRAY_BUFFER,d.index.data,n.STATIC_DRAW),Ae=d.index.version,T=d.index.data instanceof Uint32Array?n.UNSIGNED_INT:n.UNSIGNED_SHORT),T):0},get indexBuf(){return le},free(){for(let ae of O.values())n.deleteBuffer(ae.handle);for(let ae of J.values())n.deleteVertexArray(ae);le&&n.deleteBuffer(le);for(let ae of ie.values())ae.dispose()}}}function D(d,O){let J=se(d),ie=J.vaos.get(O.id),le=!ie;le&&(ie=n.createVertexArray(),J.vaos.set(O.id,ie)),n.bindVertexArray(ie);for(let T of O.attributes){let ae=d.attributes[T.name];if(!ae){if(T.columns===4)for(let a=0;a<4;a++)n.vertexAttrib4f(T.loc+a,a===0?1:0,a===1?1:0,a===2?1:0,a===3?1:0);else{let a=T.name==="color"||T.name==="instanceColor"?1:0;n.vertexAttrib4f(T.loc,a,a,a,T.name==="skinWeight"?0:1)}continue}let xe=J.buffer(T.name);if(!le)continue;n.bindBuffer(n.ARRAY_BUFFER,xe);let fe=ae.size/T.columns,Te=T.columns>1?ae.size*4:0;for(let a=0;a<T.columns;a++)n.enableVertexAttribArray(T.loc+a),n.vertexAttribPointer(T.loc+a,fe,n.FLOAT,!1,Te,a*fe*4),n.vertexAttribDivisor(T.loc+a,ae.instanced?1:0)}let Ae=J.index();return le&&d.index&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,J.indexBuf),Ae}let re=(d,O,J,ie)=>{let le=O==="nearest"?n.NEAREST:n.LINEAR,Ae=J==="repeat"?n.REPEAT:n.CLAMP_TO_EDGE;n.texParameteri(d,n.TEXTURE_MIN_FILTER,ie?n.LINEAR_MIPMAP_LINEAR:le),n.texParameteri(d,n.TEXTURE_MAG_FILTER,le),n.texParameteri(d,n.TEXTURE_WRAP_S,Ae),n.texParameteri(d,n.TEXTURE_WRAP_T,Ae),d===n.TEXTURE_3D&&n.texParameteri(d,n.TEXTURE_WRAP_R,Ae)};function de({width:d,height:O,data:J=null,format:ie="rgba8",filter:le="linear",wrap:Ae="clamp",compare:T=!1,mipmap:ae=!1,srgb:xe=!1}){let fe=$t&&$t.formats[ie],[Te,a,m]=fe?[]:s[ie]||r(ie),u=J,g={tex:null,target:n.TEXTURE_2D,width:d,height:O,update(I){if(u=I,fe){n.deleteTexture(g.tex),g._make();return}n.bindTexture(n.TEXTURE_2D,g.tex),n.texSubImage2D(n.TEXTURE_2D,0,0,0,d,O,a,m,I),ae&&n.generateMipmap(n.TEXTURE_2D)},dispose(){n.deleteTexture(g.tex),k.delete(g)},_make(){if(g.tex=n.createTexture(),n.bindTexture(n.TEXTURE_2D,g.tex),fe){$t.upload(n,fe,{width:d,height:O,format:ie,srgb:xe,levels:Array.isArray(u)?u:[u]}),re(n.TEXTURE_2D,le,Ae,Array.isArray(u)&&u.length>1);return}n.texImage2D(n.TEXTURE_2D,0,Te,d,O,0,a,m,u),ae&&n.generateMipmap(n.TEXTURE_2D),re(n.TEXTURE_2D,ie==="depth"&&!T?"nearest":le,Ae,ae),T&&(n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_FUNC,n.LEQUAL))}};return g._make(),k.add(g),g}function ve({size:d,width:O=d,height:J=d,depth:ie=d,data:le,filter:Ae="linear",wrap:T="repeat",format:ae="r8"}){let[xe,fe,Te]=s[ae],a=le,m={tex:null,target:n.TEXTURE_3D,width:O,height:J,depth:ie,update(u){a=u,n.bindTexture(n.TEXTURE_3D,m.tex),n.texSubImage3D(n.TEXTURE_3D,0,0,0,0,O,J,ie,fe,Te,u)},dispose(){n.deleteTexture(m.tex),k.delete(m)},_make(){m.tex=n.createTexture(),n.bindTexture(n.TEXTURE_3D,m.tex),n.texImage3D(n.TEXTURE_3D,0,xe,O,J,ie,0,fe,Te,a),re(n.TEXTURE_3D,Ae,T)}};return m._make(),k.add(m),m}function ce(d){let O=d._gpu;return!O||O.gl!==n?(O=d._gpu=d.depth?ve({width:d.width,height:d.height,depth:d.depth,data:d.data,filter:d.filter,wrap:d.wrap,format:d.format}):de(d),O.version=d.version,O.gl=n):O.version!==d.version&&(O.update(d.data),O.version=d.version),O}function ke(d,O,{format:J="rgba16f",depth:ie=!1,samples:le=0,filter:Ae="linear",wrap:T="clamp"}={}){d=Math.max(1,d|0),O=Math.max(1,O|0),J==="rgba16f"&&!b&&(J="rgba8");let ae=ie==="shadow",xe=[],fe={width:d,height:O,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){xe.forEach(Te=>Te()),xe=[],fe.texture?.dispose(),fe.depthTexture?.dispose(),k.delete(fe)},_make(){let Te=n.createFramebuffer();if(xe=[()=>n.deleteFramebuffer(Te)],fe.fbo=fe.draw=Te,fe.dirty=!1,n.bindFramebuffer(n.FRAMEBUFFER,Te),ae?(n.drawBuffers([n.NONE]),n.readBuffer(n.NONE)):n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,fe.texture.tex,0),fe.depthTexture)n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,fe.depthTexture.tex,0);else if(ie){let a=n.createRenderbuffer();xe.push(()=>n.deleteRenderbuffer(a)),n.bindRenderbuffer(n.RENDERBUFFER,a),n.renderbufferStorage(n.RENDERBUFFER,n.DEPTH_COMPONENT24,d,O),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,a)}if(le>0&&!ae){let a=n.createFramebuffer(),m=n.createRenderbuffer(),u=Math.min(le,n.getParameter(n.MAX_SAMPLES));n.bindFramebuffer(n.FRAMEBUFFER,a),n.bindRenderbuffer(n.RENDERBUFFER,m),n.renderbufferStorageMultisample(n.RENDERBUFFER,u,s[J][0],d,O),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,m);let g=null;ie&&(g=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,g),n.renderbufferStorageMultisample(n.RENDERBUFFER,u,n.DEPTH_COMPONENT24,d,O),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,g)),n.checkFramebufferStatus(n.FRAMEBUFFER)===n.FRAMEBUFFER_COMPLETE?(fe.draw=a,fe.resolveBits=n.COLOR_BUFFER_BIT|(ie==="texture"?n.DEPTH_BUFFER_BIT:0),xe.push(()=>{n.deleteFramebuffer(a),n.deleteRenderbuffer(m),g&&n.deleteRenderbuffer(g)})):(n.deleteFramebuffer(a),n.deleteRenderbuffer(m),g&&n.deleteRenderbuffer(g))}n.bindFramebuffer(n.FRAMEBUFFER,f?f.draw:null)}};return ae||(fe.texture=de({width:d,height:O,format:J,filter:Ae,wrap:T})),(ie==="texture"||ae)&&(fe.depthTexture=de({width:d,height:O,format:"depth",compare:ae,filter:ae?"linear":"nearest"})),fe._make(),k.add(fe),fe}function X(d){!d||d.draw===d.fbo||!d.dirty||(n.bindFramebuffer(n.READ_FRAMEBUFFER,d.draw),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,d.fbo),n.blitFramebuffer(0,0,d.width,d.height,0,0,d.width,d.height,d.resolveBits,n.NEAREST),d.dirty=!1)}function ne(d=null){d!==f&&X(f),f=d,n.bindFramebuffer(n.FRAMEBUFFER,d?d.draw:null),n.viewport(0,0,d?d.width:p,d?d.height:h),d&&(d.dirty=!0)}function $(d=0,O=0,J=0,ie=1,le=!0){n.colorMask(!0,!0,!0,!0),n.depthMask(!0),n.clearColor(d,O,J,ie),n.clear(n.COLOR_BUFFER_BIT|(le?n.DEPTH_BUFFER_BIT:0)),ue.depthWrite=!0,ue.colorWrite=!0}let ue={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function he(d){ue.blend!==d.blend&&(ue.blend=d.blend,d.blend?(n.enable(n.BLEND),d.blend==="add"?n.blendFunc(n.ONE,n.ONE):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)):n.disable(n.BLEND)),ue.depthTest!==d.depthTest&&(ue.depthTest=d.depthTest,d.depthTest?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),n.depthFunc(n.LEQUAL)),ue.depthWrite!==d.depthWrite&&(ue.depthWrite=d.depthWrite,n.depthMask(d.depthWrite)),ue.colorWrite!==d.colorWrite&&(ue.colorWrite=d.colorWrite,n.colorMask(d.colorWrite,d.colorWrite,d.colorWrite,d.colorWrite)),ue.cull!==d.cull&&(ue.cull=d.cull,d.cull==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(d.cull==="front"?n.FRONT:n.BACK)));let O=d.polygonOffset;ue.offset!==O&&(ue.offset=O,O?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(O[0],O[1])):n.disable(n.POLYGON_OFFSET_FILL))}function ge(d,O){for(let J of d.uniforms){let ie=O[J.name];if(!ie)continue;let le=typeof ie=="function"?ie():ie.peek?ie.peek():ie.value;J.sampler?(n.activeTexture(n.TEXTURE0+J.sampler.unit),n.bindTexture(J.sampler.target,le?le.tex||ce(le).tex:null),n.uniform1i(J.loc,J.sampler.unit)):le!=null&&J.set(le)}}function ye(d,O){let J=D(d,O),ie=d.count,le=d.mode==="lines"?n.LINES:d.mode==="points"?n.POINTS:n.TRIANGLES;if(d.instances!==void 0){if(d.instances<=0)return;d.index?n.drawElementsInstanced(le,ie,J,0,d.instances):n.drawArraysInstanced(le,0,ie,d.instances),le===n.TRIANGLES&&(c.triangles+=ie/3*d.instances)}else d.index?n.drawElements(le,ie,J,0):n.drawArrays(le,0,ie),le===n.TRIANGLES&&(c.triangles+=ie/3);c.calls++}let L=null,j=0;function ee(d,O){O&&O._stamp!==j&&(O._stamp=j,O.update()),L??(L=new Ze({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),n.activeTexture(n.TEXTURE0+d.sampler.unit),n.bindTexture(n.TEXTURE_2D,ce(O?O.texture:L).tex),n.uniform1i(d.loc,d.sampler.unit)}let Se=[];function Ce(d){if(d.visible){d.geometry&&d.material&&Se.push(d);for(let O of d.children)Ce(O)}}function be(d,O,{override:J=null,layers:ie=1}={}){if(!M){d.updateWorld(null),j++,Se.length=0,Ce(d),Se.sort((le,Ae)=>!!le.material.blend-!!Ae.material.blend||le.order-Ae.order);for(let le of Se){if(!(le.layers&ie))continue;let Ae=J||le.material,T=oe(Ae);S!==T&&(n.useProgram(T.handle),S=T),he(Ae);let ae=T.builtin;ae.modelMatrix&&ae.modelMatrix.set(le.world),ae.viewMatrix&&ae.viewMatrix.set(O.view),ae.projectionMatrix&&ae.projectionMatrix.set(O.projection),ae.cameraPosition&&ae.cameraPosition.set(O.position),ae.tBones&&ee(ae.tBones,le.skin),ge(T,Ae.uniforms),ye(le.geometry,T)}n.bindVertexArray(null)}}function Be(d,O){if(M)return;let J=oe(O);S!==J&&(n.useProgram(J.handle),S=J),he(O),J.builtin.tBones&&ee(J.builtin.tBones,null),ge(J,O.uniforms),ye(d,J),n.bindVertexArray(null)}return{backend:"webgl2",gl:n,canvas:e,stats:c,texture:de,texture3D:ve,target:ke,setTarget:ne,clear:$,render:be,draw:Be,program:oe,get floatTargets(){return b},flush(){},_k:{use(d){let O=oe(d);return S!==O&&(n.useProgram(O.handle),S=O),ge(O,d.uniforms),O},bind:D,gpu:se},get lost(){return M},onRestore(d){return F.add(d),()=>F.delete(d)},setSize(d,O){p=e.width=Math.max(1,Math.round(d)),h=e.height=Math.max(1,Math.round(O)),f||n.viewport(0,0,p,h)},get width(){return p},get height(){return h},dispose(){for(let d of l.values())n.deleteProgram(d.handle);l.clear(),n.getExtension("WEBGL_lose_context")?.loseContext()}}}function nn(e,t,o=10,{top:i=e,open:n=!1}={}){let s=t/2,r=[];for(let l=0;l<o;l++){let c=l/o*Math.PI*2,f=(l+1)/o*Math.PI*2,p=Math.sin(c),h=Math.cos(c),S=Math.sin(f),M=Math.cos(f),b=p*e,v=h*e,k=S*e,F=M*e,B=p*i,V=h*i,oe=S*i,se=M*i;e>0&&r.push(b,-s,v,k,-s,F,oe,s,se),i>0&&r.push(b,-s,v,oe,s,se,B,s,V),!n&&(i>0&&r.push(0,s,0,B,s,V,oe,s,se),e>0&&r.push(0,-s,0,k,-s,F,b,-s,v))}return r}function on(e=1,t=2){let o=(1+Math.sqrt(5))/2,i=[],n=t+1,s=[[-1,o,0],[1,o,0],[-1,-o,0],[1,-o,0],[0,-1,o],[0,1,o],[0,-1,-o],[0,1,-o],[o,0,-1],[o,0,1],[-o,0,-1],[-o,0,1]],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],l=(f,p,h)=>[f[0]+(p[0]-f[0])*h,f[1]+(p[1]-f[1])*h,f[2]+(p[2]-f[2])*h],c=f=>{let p=e/Math.hypot(f[0],f[1],f[2]);i.push(f[0]*p,f[1]*p,f[2]*p)};for(let f=0;f<r.length;f+=3){let p=s[r[f]],h=s[r[f+1]],S=s[r[f+2]],M=[];for(let b=0;b<=n;b++){let v=l(p,S,b/n),k=l(h,S,b/n),F=n-b,B=[];for(let V=0;V<=F;V++)B.push(F===0?v:l(v,k,V/F));M.push(B)}for(let b=0;b<n;b++)for(let v=0;v<2*(n-b)-1;v++){let k=v>>1;v%2===0?(c(M[b][k+1]),c(M[b+1][k]),c(M[b][k])):(c(M[b][k+1]),c(M[b+1][k+1]),c(M[b+1][k]))}}return i}function rn(e,t){let o=Math.cos(t),i=Math.sin(t);for(let n=0;n<e.length;n+=3){let s=e[n],r=e[n+1];e[n]=s*o-r*i,e[n+1]=s*i+r*o}return e}function an(e,t=0){let o=e.length/3,i=new Float32Array(e.length),n=new Float32Array(e.length/3);for(let l=0;l<e.length;l+=9){let c=e[l+3]-e[l],f=e[l+4]-e[l+1],p=e[l+5]-e[l+2],h=e[l+6]-e[l],S=e[l+7]-e[l+1],M=e[l+8]-e[l+2];n[l/3]=f*M-p*S,n[l/3+1]=p*h-c*M,n[l/3+2]=c*S-f*h}if(t<=0){for(let l=0;l<o;l++){let c=Math.floor(l/3)*3,f=Math.hypot(n[c],n[c+1],n[c+2])||1;i[l*3]=n[c]/f,i[l*3+1]=n[c+1]/f,i[l*3+2]=n[c+2]/f}return i}let s=Math.cos(t*Math.PI/180),r=new Map;for(let l=0;l<o;l++){let c=Math.round(e[l*3]*1e4)+","+Math.round(e[l*3+1]*1e4)+","+Math.round(e[l*3+2]*1e4),f=r.get(c);f?f.push(l):r.set(c,[l])}for(let l of r.values())for(let c of l){let f=Math.floor(c/3)*3,p=Math.hypot(n[f],n[f+1],n[f+2])||1,h=0,S=0,M=0;for(let v of l){let k=Math.floor(v/3)*3,F=Math.hypot(n[k],n[k+1],n[k+2]);F>0&&(n[f]*n[k]+n[f+1]*n[k+1]+n[f+2]*n[k+2])/(p*F)>=s&&(h+=n[k],S+=n[k+1],M+=n[k+2])}let b=Math.hypot(h,S,M)||1;i[c*3]=h/b,i[c*3+1]=S/b,i[c*3+2]=M/b}return i}var Uo=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Kn=null,Ho=()=>Kn||(Kn=new Ve({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function Rt(e,t={},{defines:o={},blend:i=null}={}){let n=Ke({vertex:Uo,fragment:e,uniforms:t,defines:o,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:n,uniforms:t,render(s,r=null){s.setTarget(r),s.draw(Ho(),n)}}}var gt=4;function Nt(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let t=e;if(typeof e=="string"){let o=e.replace("#","");o.length===3&&(o=o[0]+o[0]+o[1]+o[1]+o[2]+o[2]),t=parseInt(o,16)}return t=Number(t)||0,[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]}function Oe(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Nt(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4))}function Go(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(t=>t<=.0031308?t*12.92:1.055*Math.pow(t,1/2.4)-.055):Nt(e)}function sn(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:Ee.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(gt*4)},uPointLight:{value:new Float32Array(gt*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},t=null,o=[0,0,0],i=[0,0,0],n=[0,0,0],s=null,r=null,l=[5,10,5],c=[0,0,0],f=()=>{for(let h=0;h<3;h++)e.uSkyLight.value[h]=i[h]+o[h],e.uGroundLight.value[h]=n[h]+o[h]},p={uniforms:e,_lit:[],_env:null,sky(h="#ffffff",S="#000000",M=1){return i=Oe(h).map(b=>b*M),n=Oe(S).map(b=>b*M),f(),p},ambient(h="#ffffff",S=0){return o=Oe(h).map(M=>M*S),f(),p},sun(h=[5,10,5],S="#ffffff",M=1,b=[0,0,0]){let v=[h[0]-b[0],h[1]-b[1],h[2]-b[2]],k=Math.hypot(v[0],v[1],v[2])||1,F=Oe(S);return e.uSunDir.value=[v[0]/k,v[1]/k,v[2]/k],e.uSunLight.value=[F[0]*M,F[1]*M,F[2]*M],l=[h[0],h[1],h[2]],c=[b[0],b[1],b[2]],p},point(h,S,M="#ffffff",b=1,v=0,k=2){if(h<0||h>=gt)return p;let F=Oe(M);return e.uPointPos.value.set([S[0],S[1],S[2],v],h*4),e.uPointLight.value.set([F[0]*b,F[1]*b,F[2]*b,k],h*4),p},fog(h,{near:S=0,far:M=0,density:b=0}={}){return t=h??null,e.uFog.value=h==null?[0,0,0]:[S,M,b],p.toScreen(e.uScreen.value>.5)},castShadows(h,S,{size:M=1024,extent:b=10,near:v=.5,far:k=200,layers:F=2,bias:B=.04}={}){(!s||s.size!==M||s.of!==h)&&(s?.target.dispose(),s={size:M,of:h,target:h.target(M,M,{depth:"shadow"}),camera:new nt,depth:Xn()});let V=e.uSunDir.value,oe=s.camera,se=Math.hypot(l[0]-c[0],l[1]-c[1],l[2]-c[2])||20;return oe.ortho(-b,b,-b,b,v,k),oe.place([c[0]+V[0]*se,c[1]+V[1]*se,c[2]+V[2]*se],c,Math.abs(V[1])>.99?[0,0,1]:[0,1,0]),h.setTarget(s.target),h.clear(0,0,0,0),h.render(S,oe,{override:s.depth,layers:F}),e.uSunVP.value.set(oe.viewProjection),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/M,B],p},noShadows(h){return(!r||r.of!==h)&&(r={of:h,tex:h.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=r.tex,e.uSunShadow.value=[0,0,0],p},dispose(){s?.target.dispose(),r?.tex.dispose(),s=r=null},toScreen(h){return e.uScreen.value=h?1:0,t!=null&&(e.uFogColor.value=h?Go(t):Oe(t)),p}};return p}var Yn=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,jo=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${Yn}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;var Xn=()=>Ke({vertex:jo,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var Qo=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var Wo=.1,qe=[],Ht=new Set,vt=Fe(!1),Gt=null,Pt=0,wt=0,cn=1,fn=!1;function ln(e){if(!qe.length)return;let t=qe.slice();Xt(()=>{for(let o of t)if(!o.dead)try{o.fn(e,wt)}catch(i){console.error("[Clarity frame]",i)}})}function un(e,t){for(let o of[...Ht])try{o.render(e,t)}catch(i){console.error("[Clarity renderer]",i)}}function Vo(){if(fn||qe.length&&!vt.peek())return!0;for(let e of Ht)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Ft(){Gt==null&&(Gt=Qo(qo))}function qo(e){Gt=null;let t=Pt?Math.max(0,(e-Pt)/1e3):0;Pt=e,fn=!1;let o=vt.peek(),i=o?0:Math.min(t,Wo)*cn;o||(wt+=i,ln(i)),un(i,!o&&qe.length>0),Vo()?Ft():Pt=0}function dn(e,t={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let o={fn:e,priority:Number(t.priority)||0,dead:!1},i=qe.findIndex(s=>s.priority>o.priority);i<0&&(i=qe.length),qe.splice(i,0,o);let n=()=>{if(o.dead)return;o.dead=!0;let s=qe.indexOf(o);s>=0&&qe.splice(s,1)};return Rn()&&St(n),Ft(),n}var ot={get paused(){return vt.get()},pause(){vt.set(!0)},resume(){vt.peek()&&(vt.set(!1),Pt=0,Ft())},toggle(){vt.peek()?ot.resume():ot.pause()},get timeScale(){return cn},set timeScale(e){let t=Number(e);cn=Number.isFinite(t)&&t>=0?t:1},get elapsed(){return wt},set elapsed(e){let t=Number(e);Number.isFinite(t)&&t>=0&&(wt=t)},get running(){return Gt!=null},get callbacks(){return qe.length},step(e=1/60){let t=Math.max(0,Number(e)||0);wt+=t,ln(t),un(t,qe.length>0)},advance(e,t=1/60){let o=Math.max(1e-4,Number(t)||.016666666666666666),i=Math.max(0,Number(e)||0),n=0;for(;i>1e-9&&n<1e6;){let s=Math.min(o,i);wt+=s,ln(s),i-=s,n++}return un(0,qe.length>0),n},request(){fn=!0,Ft()}};function Jn(e){return Ht.add(e),Ft(),()=>{Ht.delete(e)}}var hn="clarity-gl",Lt=2,$n=e=>Ut(e)||typeof e=="function",je=e=>Ut(e)?e.get():typeof e=="function"?e():e;function De(e,t,o){t!==void 0&&($n(t)?Le(()=>{let i=je(t);Et(()=>o(i)),e.__glctx?.invalidate()}):o(t))}function ft(e){return Ut(e)&&(e=e.peek()),typeof e=="function"?e:null}var ut=(e,t=0)=>{let o=Number(e);return Number.isFinite(o)?o:t};function Ko(e,t){if(t!=null){if(typeof t=="number"){e[0]=e[1]=e[2]=t;return}if(Array.isArray(t)){e[0]=ut(t[0]),e[1]=ut(t[1]),e[2]=ut(t[2]);return}"x"in t&&(e[0]=ut(t.x)),"y"in t&&(e[1]=ut(t.y)),"z"in t&&(e[2]=ut(t.z))}}function Yo(e){let t=e.parentElement;for(;t&&!t.__glnode;)t=t.parentElement;return t}function eo(e){let t=e.__glnode;if(!t||e.__glkind==="scene")return;let o=Yo(e);if(!o){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}t.parent!==o.__glnode&&o.__glnode.add(t),e.__glparent=o.__glnode,e.__glctx=o.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function to(e){let t=e.__glnode;!t||e.__glkind==="scene"||(e.__glparent&&t.parent===e.__glparent&&e.__glparent.remove(t),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var Zn=!1;function pn(e,t){!Zn&&typeof customElements<"u"&&(customElements.get(hn)||customElements.define(hn,class extends HTMLElement{connectedCallback(){eo(this)}disconnectedCallback(){to(this)}}),Zn=!0);let o=document.createElement(hn);return o.setAttribute("data-kind",e),o.style.display="none",o.__glnode=t,o.__glkind=e,t.kind??(t.kind=e),t._el=o,o}function mn(e,t){let o=t==null?[]:Array.isArray(t)?t:typeof t=="object"&&"default"in t&&!t.nodeType?t.default:[t],i=mt(o);i&&e.appendChild(i)}var Xo=/^(position|rotation|scale)-([xyz])$/,Jo=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|focus|blur|key(?:down|up))$/i;function Zo(e,t,o){let i=pn(e,t);De(i,o.name,s=>{t.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",t.name)});for(let s of["position","rotation","scale"])o[s]!==void 0&&De(i,o[s],r=>Ko(t[s],r));for(let s of Object.keys(o)){let r=Xo.exec(s),l=!r&&Jo.exec(s),c=l&&ft(o[s]);if(r)De(i,o[s],f=>{t[r[1]]["xyz".indexOf(r[2])]=ut(f)});else if(c){let f=l[1].toLowerCase().replace("double","dbl");(t.on??(t.on={}))[f]=c,/^(focus|blur|key)/.test(f)||(i.__glon=!0)}}for(let s of["label","role","focusable","aria"])o[s]!==void 0&&De(i,o[s],r=>{(t.a11y??(t.a11y={}))[s]=r});De(i,o.pickable,s=>{t.pickable=s!==!1}),De(i,o.visible,s=>{t.visible=s!==!1}),De(i,o.castShadow,s=>{t.layers=s?t.layers|Lt:t.layers&~Lt}),De(i,o.renderOrder,s=>{t.order=ut(s)});let n=o.ref;return typeof n=="function"?n(t):n&&n._type==="signal"?n.set(t):n&&typeof n=="object"&&"current"in n&&(n.current=t),i}function gn(e={}){return bt(()=>{let t=Zo("primitive",je(e.object)??new Pe,{...e,object:void 0});return $n(e.object)&&De(t,e.object,o=>{let i=o??new Pe;if(t.__glnode===i)return;let n=t.isConnected&&t.__glparent;n&&to(t),t.__glon&&(i.on=t.__glnode.on),t.__glnode=i,n&&eo(t)}),mn(t,e.children),t},"Primitive")}var no=null;function vn(e){no=typeof e=="function"?e:null}var An=(e,t)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-W7RRZOKN.js").then(o=>o.webgpu(e,t)):null;function yn(e={}){return bt(()=>{let t=document.createElement("div");t.className="clarity-scene"+(e.class?" "+je(e.class):""),t.style.position="relative",t.style.width="100%",t.style.height="100%",t.style.overflow="hidden";let o=document.createElement("canvas");o.style.display="block",o.style.width="100%",o.style.height="100%",o.style.outline="none",t.appendChild(o);let i=new nt,n=je(e.camera)||{};i.perspective(n.fov??50,1,n.near??.1,n.far??1e3);let s=e.root||new Pe,r=je(e.lights)||sn(),l=je(e.quality),c=null,f=null,p=!1,h=!0,S=0,M=null,b=null,v=[0,0,0],k=!1,F=null,B=!1,V=null,oe=null,se=new Set,D={canvas:o,el:t,camera:i,scene:s,lights:r,get renderer(){return c},get backend(){return c?c.backend:null},get effects(){return f},get renders(){return S},get stats(){return c?c.stats:null},invalidate(){h=!0,c&&ot.request()},render(){c&&ge(0)},screenshot(L="image/png",j){return D.render(),c?o.toDataURL(L,j):""},announce(L,j){V?V.announce(L,j):oe=[L,j]},get a11y(){return V}};t.__glscene=D;let re=new Set,de={lights:r,camera:i,canvas:o,invalidate:D.invalidate,beforeRender(L){return re.add(L),()=>re.delete(L)},_attached(L){L.__glon&&!e.events&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),L.__glnode.a11y&&L.__glkind!=="text"&&!e.a11y&&!t.__glwarned&&(t.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),ve(L.__glnode,j=>{j.light&&se.add(j)})},_detached(L){ve(L.__glnode,j=>se.delete(j))}},ve=(L,j)=>{j(L);for(let ee of L.children)ve(ee,j)},ce=pn("scene",s);ce.__glctx=de;let ke=[0,2,6],X=[0,0,0];i.place(ke,X),De(ce,e.camera,L=>{L&&((L.fov!=null||L.near!=null||L.far!=null)&&i.perspective(L.fov??i.fov,i.aspect,L.near??i.near,L.far??i.far),L.position&&(ke[0]=L.position[0],ke[1]=L.position[1],ke[2]=L.position[2]),L.lookAt&&(X[0]=L.lookAt[0],X[1]=L.lookAt[1],X[2]=L.lookAt[2]),(L.position||L.lookAt)&&i.place(ke,X))}),De(ce,e.background,L=>{v=L==null||L===!1?[0,0,0]:Nt(L)}),De(ce,e.fog,L=>{L?r.fog(L.color??"#000000",{near:L.near??0,far:L.far??0,density:L.density??0}):r.fog(null)}),De(ce,e.shadows,L=>{k=!!L}),De(ce,e.label,L=>{L==null||L===""?(o.removeAttribute("aria-label"),o.removeAttribute("role")):(o.setAttribute("role","img"),o.setAttribute("aria-label",String(L)))});let ne;De(ce,e.announce,L=>{L!==ne&&(ne=L,L!=null&&L!==""&&D.announce(L))}),l&&De(ce,l.level,()=>ye()),mn(ce,e.children),t.appendChild(ce);let $=[0,0,0];function ue(){s.updateWorld(null);let L=null,j=null,ee=null,Se=0;for(let Ce of se){let be=Ce.light;Ce.visible&&(be.kind==="sky"?L=be:be.kind==="ambient"?j=be:be.kind==="sun"?ee=Ce:be.kind==="point"&&Se<gt&&($[0]=Ce.world[12],$[1]=Ce.world[13],$[2]=Ce.world[14],r.point(Se++,$,be.color,be.intensity,be.distance,be.decay)))}for(;Se<gt;Se++)r.point(Se,$,"#000000",0);L?r.sky(L.color,L.groundColor,L.intensity):r.sky("#000000","#000000",0),j?r.ambient(j.color,j.intensity):r.ambient("#000000",0),ee?r.sun([ee.world[12],ee.world[13],ee.world[14]],ee.light.color,ee.light.intensity,ee.light.target):r.sun([0,1,0],"#000000",0),ee&&ee.light.castShadow&&k&&(!l||l.get("shadows"))?r.castShadows(c,s,{size:l?Math.min(ee.light.mapSize,l.get("shadowMapSize")):ee.light.mapSize,extent:ee.light.extent,layers:Lt}):r.noShadows(c)}D.light=ue;let he=()=>f&&(B||!l||l.get("effects"))?f:null;function ge(L){ue(),l?.tick();for(let j of re)j(L,c);he()?f.render(L):(c.setTarget(null),c.clear(v[0],v[1],v[2],1),c.render(s,i)),c.flush(),c.stats.frames++,S++,V?.place()}function ye(){if(!c)return;let L=t.clientWidth||300,j=t.clientHeight||150,ee=Math.min(globalThis.devicePixelRatio||1,Number(je(e.dpr))||2)*(l&&!B?l.get("scale"):1);r.toScreen(!he()),c.setSize(L*ee,j*ee),i.perspective(i.fov,L/j,i.near,i.far),f?.setPixelRatio?.(ee),f?.setSize?.(L,j),D.invalidate()}return Pn(async()=>{let L={antialias:!!je(e.antialias),alpha:!!je(e.alpha)},j=je(e.backend)===!1?null:ft(e.backend)||no;if(j){try{c=await j(o,L)||null}catch(d){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",d?.message??d),c=null}if(p){c?.dispose(),c=null;return}}if(!c)try{c=tn(o,L)}catch(d){console.error(d?.message??d);return}c.onRestore(()=>D.invalidate()),r.noShadows(c);let ee=ft(e.effects),Se=ft(e.upscale),Ce=ee||Se;if(ee&&Se&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),Ce){try{f=await Ce({renderer:c,scene:s,camera:i,canvas:o,lights:r,quality:l,invalidate:D.invalidate,background:()=>v}),B=!!f&&!ee}catch(d){console.error("[clarity-gl] the lens failed, drawing without it:",d?.message??d),f=null}if(p){f?.dispose?.();return}}typeof ResizeObserver<"u"?(b=new ResizeObserver(()=>ye()),b.observe(t)):addEventListener("resize",ye),ye(),M=Jn({needsFrame:()=>h||je(e.frameloop)==="always",render(d,O){if(!c)return;let J=je(e.frameloop)??"auto";(h||J==="always"||J==="auto"&&O)&&(h=!1,ge(d))}});let be=ft(e.a11y);be&&(V=be({canvas:o,el:t,camera:i,scene:s}),oe&&(V.announce(...oe),oe=null));let Be=ft(e.events);if(Be){let d=Be({canvas:o,camera:i,scene:s,cursor:()=>je(e.cursor)!==!1});F=d.stop,D.pick=d.pick}D.invalidate(),ft(e.onCreated)?.(D)}),St(()=>{p=!0,M?.(),b?.disconnect(),F?.(),V?.stop(),V=null,!b&&typeof removeEventListener=="function"&&removeEventListener("resize",ye),f?.dispose?.(),f=null,r.dispose(),c?.dispose(),c=null}),t},"Scene")}var _t=.016666666666666666,$o=3,xn=.34,bn=1.7;function jt(e=1){let t=e>>>0||1;return()=>(t^=t<<13,t^=t>>>17,t^=t<<5,(t>>>0)/4294967296)}var Ye=(e,t)=>{let o=Math.hypot(e,t);return .07*o*o+(o>bn?.32*(o-bn)*(o-bn):0)};function oo(e,{seed:t=7,spacing:o=.06}={}){let i=jt(t),n=[],s=0;for(let a of e){let m=Math.max(12,Math.round(a.length/o)+1);n.push({sp:a,start:s,n:m,spacing:a.length/(m-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:a.speed,bias:0,biasT:0}),s+=m}let r=new Float32Array(s*3),l=new Float32Array(s*3),c=new Float32Array(s),f=new Float32Array(s),p=new Uint16Array(s),h=new Uint16Array(s),S=new Uint8Array(s),M=(a,m)=>{let u=a.radius;if(m>.78)return u*(.18+.82*Math.pow((1-m)/.22,.85));let g=a.headLen*u/a.length;return m<g?u*(.82+.25*Math.sin(Math.PI*Math.min(1,m/g))):m<g*1.6?u*.86:u*(.9+.1*Math.sin(Math.PI*Math.min(1,(m-g)/.6)))};n.forEach((a,m)=>{a.bendMax=new Float32Array(a.n),a.strut=[new Float32Array(a.n),new Float32Array(a.n)];let u=a.sp.radius;a.nHead=Math.max(2,Math.round(a.sp.headLen*u/a.spacing)),a.trailTurn=a.spacing/(2.2*u),a.neck=Math.min(a.n-2,Math.max(a.nHead+6,Math.round(Math.sqrt(15*(2.4*u+.06)*u)/a.spacing)));for(let g=0;g<a.n;g++){let I=a.start+g;p[I]=m,h[I]=g;let N=M(a.sp,g/(a.n-1));c[I]=N,f[I]=1/(.4+(a.sp.radius/.1)**2);let pe=Math.max(2,Math.round(a.sp.headLen*a.sp.radius/a.spacing)),Y=g<=pe+3?a.sp.radius*1.25:Math.max(N,a.sp.radius*.6),A=Math.min(1.1,a.spacing/(Y*2.3));a.bendMax[g]=a.spacing*Math.sin(A/2);let _=a.spacing/A;a.strut[0][g]=2*_*Math.sin(Math.min(Math.PI/2,2*a.spacing/(2*_)))*.98,a.strut[1][g]=2*_*Math.sin(Math.min(Math.PI/2,3*a.spacing/(2*_)))*.98}}),n.forEach((a,m)=>{let u=(i()-.5)*.5,g=(i()-.5)*.5,I=i()*Math.PI*2,N=Math.max(.25+i()*.3,a.sp.radius*2.6),pe=i()<.5?1:-1,Y=.25+m*.22;for(let z=0;z<a.n;z++){let y=(a.start+z)*3,x=a.spacing/Math.max(.2,N);I+=pe*x,N=Math.min(1,N+.0035+(i()-.5)*.004),r[y]=u+Math.cos(I)*N,r[y+2]=g+Math.sin(I)*N,r[y+1]=Y+Math.sin(z*.11+m)*.06}let A=a.start*3,_=(a.start+1)*3;a.heading=Math.atan2(r[A+2]-r[_+2],r[A]-r[_]),b(a)}),l.set(r);function b(a){let m=a.n+16;a.trail||(a.trail=new Float32Array(m*3)),a.trailLen=0,a.trailHead=0,a.tp=null;for(let u=a.n-1;u>=1;u--)v(a,r[(a.start+u)*3],r[(a.start+u)*3+1],r[(a.start+u)*3+2],!0)}function v(a,m,u,g,I=!1){if(!Number.isFinite(m+u+g))return!1;if(!I&&a.trailLen>=2){let N=F(a,0),pe=F(a,1),Y=a.trail,A=Y[N]-Y[pe],_=Y[N+1]-Y[pe+1],z=Y[N+2]-Y[pe+2],y=Math.hypot(A,_,z),x=m-Y[N],E=u-Y[N+1],P=g-Y[N+2],C=Math.hypot(x,E,P);if(y>1e-6&&C>1e-6){A/=y,_/=y,z/=y,x/=C,E/=C,P/=C;let H=Math.max(-1,Math.min(1,A*x+_*E+z*P)),R=Math.acos(H),K=Math.min(C,a.spacing*1.25),te=a.trailTurn*(K/a.spacing);if(R>te){if(R>1.75)return!1;let G=x-A*H,w=E-_*H,q=P-z*H,Q=Math.hypot(G,w,q)||1;G/=Q,w/=Q,q/=Q;let U=a.spacing/a.trailTurn,Z=Y[N]+G*U-m,me=Y[N+1]+w*U-u,we=Y[N+2]+q*U-g;if(Z*Z+me*me+we*we<U*U*.96)return!1;let Me=Math.cos(te),We=Math.sin(te);m=Y[N]+(A*Me+G*We)*K,u=Y[N+1]+(_*Me+w*We)*K,g=Y[N+2]+(z*Me+q*We)*K}else C>K&&(m=Y[N]+x*K,u=Y[N+1]+E*K,g=Y[N+2]+P*K)}}return k(a,m,u,g),!0}function k(a,m,u,g){let I=a.trail.length/3;a.trailHead=(a.trailHead+1)%I;let N=a.trailHead*3;a.trail[N]=m,a.trail[N+1]=u,a.trail[N+2]=g,a.trailLen=Math.min(I,a.trailLen+1)}function F(a,m){let u=a.trail.length/3;return((a.trailHead-Math.min(m,a.trailLen-1))%u+u)%u*3}let B=16,V=10,oe=16,se=-B*xn/2,D=-.6,re=-oe*xn/2,de=B*V*oe,ve=new Int32Array(de+1),ce=new Int32Array(s),ke=new Int32Array(s),X=(a,m,u)=>Math.max(0,Math.min(u-1,Math.floor((a-m)/xn)));function ne(){ve.fill(0);for(let m=0;m<s;m++){let u=(X(r[m*3+1],D,V)*oe+X(r[m*3+2],re,oe))*B+X(r[m*3],se,B);ce[m]=u,ve[u+1]++}for(let m=0;m<de;m++)ve[m+1]+=ve[m];let a=ve.slice(0,de);for(let m=0;m<s;m++)ke[a[ce[m]]++]=m}function $(){ne(),S.fill(0);for(let a=0;a<s;a++){let m=r[a*3],u=r[a*3+1],g=r[a*3+2],I=X(m,se,B),N=X(u,D,V),pe=X(g,re,oe),Y=p[a],A=h[a];for(let _=-1;_<=1;_++){let z=N+_;if(!(z<0||z>=V))for(let y=-1;y<=1;y++){let x=pe+y;if(!(x<0||x>=oe))for(let E=-1;E<=1;E++){let P=I+E;if(P<0||P>=B)continue;let C=(z*oe+x)*B+P;for(let H=ve[C];H<ve[C+1];H++){let R=ke[H];if(R<=a)continue;let K=c[a]+c[R];if(p[R]===Y&&Math.abs(h[R]-A)*n[Y].spacing<K*1.6+.02)continue;let te=r[R*3]-m,G=r[R*3+1]-u,w=r[R*3+2]-g,q=te*te+G*G+w*w;if(q>=K*K||q<1e-12)continue;let Q=Math.sqrt(q),U=(K-Q)/Q,Z=f[a]/(f[a]+f[R]);A===0&&n[Y].held<0?Z*=.5:h[R]===0&&n[p[R]].held<0&&(Z=1-(1-Z)*.5);let me=1-Z;r[a*3]-=te*U*Z,r[a*3+1]-=G*U*Z,r[a*3+2]-=w*U*Z,r[R*3]+=te*U*me,r[R*3+1]+=G*U*me,r[R*3+2]+=w*U*me,S[a]=1,S[R]=1,A===0&&(r[a*3+1]+=(K-Q)*.3),h[R]===0&&(r[R*3+1]+=(K-Q)*.3)}}}}}}function ue(){for(let a of n)for(let m=0;m<2*(a.n-1);m++){let u=m<a.n-1?m:2*(a.n-1)-1-m,g=(a.start+u)*3,I=g+3,N=r[I]-r[g],pe=r[I+1]-r[g+1],Y=r[I+2]-r[g+2],A=Math.hypot(N,pe,Y)||1e-6,_=(A-a.spacing)/A,z=a.held>=0?.5:u===0?0:.5,y=1-z;r[g]+=N*_*z,r[g+1]+=pe*_*z,r[g+2]+=Y*_*z,r[I]-=N*_*y,r[I+1]-=pe*_*y,r[I+2]-=Y*_*y}}function he(){for(let a of n){{let m=a.nHead,u=a.start*3,g=(a.start+m)*3;for(let I=1;I<m;I++){let N=I/m,pe=(a.start+I)*3;for(let Y=0;Y<3;Y++)r[pe+Y]+=(r[u+Y]+(r[g+Y]-r[u+Y])*N-r[pe+Y])*.6}}for(let m=2;m<=3;m++)for(let u=0;u<a.n-m;u++){let g=(a.start+u)*3,I=g+m*3,N=r[I]-r[g],pe=r[I+1]-r[g+1],Y=r[I+2]-r[g+2],A=Math.hypot(N,pe,Y),_=a.strut[m-2][u];if(A>=_||A<1e-7)continue;let z=(A-_)/A*.5,y=u===0&&a.held<0?0:.5,x=1-y;r[g]+=N*z*y*2,r[g+1]+=pe*z*y*2,r[g+2]+=Y*z*y*2,r[I]-=N*z*x*2,r[I+1]-=pe*z*x*2,r[I+2]-=Y*z*x*2}for(let m=0;m<2;m++)for(let u=1;u<a.n-1;u++){let g=m===0?u:a.n-1-u,I=(a.start+g-1)*3,N=I+3,pe=I+6,Y=(r[I]+r[pe])*.5,A=(r[I+1]+r[pe+1])*.5,_=(r[I+2]+r[pe+2])*.5,z=r[N]-Y,y=r[N+1]-A,x=r[N+2]-_,E=Math.hypot(z,y,x),P=a.bendMax[g];if(E<=P)continue;let C=(E-P)/E,H=g-1===0&&a.held<0?0:.25;r[N]-=z*C*.5,r[N+1]-=y*C*.5,r[N+2]-=x*C*.5,r[I]+=z*C*H,r[I+1]+=y*C*H,r[I+2]+=x*C*H,r[pe]+=z*C*.25,r[pe+1]+=y*C*.25,r[pe+2]+=x*C*.25}}}function ge(a,m){for(let u=0;u<2;u++){let g=m,I=u===0?1:-1;for(let N=g;N>=0&&N<a.n-1&&N+I>=0&&N+I<a.n;N+=I){let pe=(a.start+N)*3,Y=(a.start+N+I)*3,A=r[Y]-r[pe],_=r[Y+1]-r[pe+1],z=r[Y+2]-r[pe+2],y=Math.hypot(A,_,z)||1e-6;if(y<=a.spacing*1.02)continue;let x=(y-a.spacing)/y;r[Y]-=A*x,r[Y+1]-=_*x,r[Y+2]-=z*x}}}function ye(){for(let a=0;a<s;a++){let m=a*3,u=r[m],g=r[m+2],I=Ye(u,g)+c[a]*.72;r[m+1]<I&&(r[m+1]=I,l[m]+=(r[m]-l[m])*.35,l[m+2]+=(r[m+2]-l[m+2])*.35,S[a]=1);let N=Math.hypot(u,g);N>2.3&&(r[m]*=2.3/N,r[m+2]*=2.3/N)}}let L={active:!1,x:0,y:0,z:0},j={snake:-1,node:-1,x:0,y:0,z:0},ee=0;function Se(a,m,u){if(a.held>=0)return;let g=a.start*3,I=r[g],N=r[g+2];a.wander+=u*.35,a.goalA+=u*.05*(m%2?1:-1);let pe=Math.cos(a.goalA)*a.goalR,Y=Math.sin(a.goalA)*a.goalR,A=Math.atan2(Y-N,pe-I),_=.6,z=Math.hypot(I,N);if(z>.95&&(A=Math.atan2(-N,-I),_=2.4*(z-.95)/.4+.6),a.curious=0,L.active&&a.sp.id!=="gaboon"){let U=Math.hypot(L.x-I,L.z-N);U<1.1&&(a.curious=1-U/1.1,A=Math.atan2(L.z-N,L.x-I),_=1.6*a.curious)}let y=A-a.heading;y=Math.atan2(Math.sin(y),Math.cos(y));let x=Math.sin(a.wander*1.7+m)*.8+Math.sin(a.wander*.63+m*3.1)*.6,E=Math.min(1.6,Math.max(.18,a.adv/(2.4*a.sp.radius)));a.biasT>0&&(a.biasT-=u),a.heading+=Math.max(-E,Math.min(E,y*_+x*.9+(a.biasT>0?a.bias*2.5:0)))*u,a.nextPause-=u,a.pause>0?(a.pause-=u,a.pause<=0&&(a.nextPause=4+i()*10)):a.nextPause<=0&&(a.pause=1.5+i()*3.5);let P=a.pause>0?0:1;a.speedMul+=(P-a.speedMul)*Math.min(1,u*2.5),a.liftTarget=a.pause>0?.6:a.curious>.2?.8*a.curious:.08,a.lift+=(a.liftTarget-a.lift)*Math.min(1,u*1.5);let C=a.sp.speed*a.speedMul*(1+a.curious*.4);a.want=C*u;let H=Math.cos(a.heading)*C*u,R=Math.sin(a.heading)*C*u;r[g]+=H,l[g]+=H,r[g+2]+=R,l[g+2]+=R,a.moved+=C*u,a.tp||(a.tp=[r[g],r[g+1],r[g+2]]);let K=Math.min(1,(C*u+.002)/(a.sp.radius*.9));a.tp[0]+=(r[g]-a.tp[0])*K,a.tp[1]+=(r[g+1]-a.tp[1])*K,a.tp[2]+=(r[g+2]-a.tp[2])*K;let te=F(a,0),G=a.tp[0]-a.trail[te],w=a.tp[1]-a.trail[te+1],q=a.tp[2]-a.trail[te+2],Q=G*G+w*w+q*q;if(Q>=a.spacing*a.spacing&&!v(a,a.tp[0],a.tp[1],a.tp[2])&&Q>a.spacing*a.spacing*36){let Z=a.tp;b(a),a.tp=Z}a.flickRate=1+a.curious*3+(a.pause>0?1:0),a.nextFlick-=u*a.flickRate,a.flick>0&&(a.flick=Math.max(0,a.flick-u*2.2)),a.nextFlick<=0&&(a.flick=1,a.nextFlick=1.2+i()*3)}function Ce(a){if(a.held>=0)return;let m=r[a.start*3],u=r[a.start*3+1],g=r[a.start*3+2],I=0,N=F(a,0),pe=Math.cos(a.heading),Y=Math.sin(a.heading);for(;I<a.trailLen-2&&I<12&&(m-a.trail[N])*pe+(g-a.trail[N+2])*Y<a.spacing*.35;)I++,N=F(a,I);let A=a.trail[N],_=a.trail[N+1],z=a.trail[N+2],y=Math.hypot(A-m,_-u,z-g),x=0;for(let R=1;R<a.n;R++){let K=a.spacing;for(;y-x<K&&I<a.trailLen-1;)K-=y-x,m=A,u=_,g=z,I++,N=F(a,I),A=a.trail[N],_=a.trail[N+1],z=a.trail[N+2],y=Math.hypot(A-m,_-u,z-g),x=0;x+=K;let te=y>1e-6?Math.min(1,x/y):0,G=m+(A-m)*te,w=u+(_-u)*te,q=g+(z-g)*te,Q=(a.start+R)*3,U=.22,Z=.08,me=(G-r[Q])*U,we=(q-r[Q+2])*U,Me=(w-r[Q+1])*Z;r[Q]+=me,l[Q]+=me,r[Q+2]+=we,l[Q+2]+=we,r[Q+1]+=Me,l[Q+1]+=Me}let E=a.neck,P=r[(a.start+E)*3+1],C=a.sp.radius,H=a.lift*C*(a.sp.id==="gaboon"?0:1.2)+a.climb*(.06+C*1.2);for(let R=0;R<E;R++){let K=(a.start+R)*3+1,te=1-R/E,G=P+H*te*te*(3-2*te);if(r[K]<G){let w=(G-r[K])*.12;r[K]+=w,l[K]+=w}}}function be(a=_t){ee+=a;let m=.985;for(let u of n){let g=u.start*3;u.hx0=r[g],u.hz0=r[g+2]}for(let u=0;u<s;u++){let g=u*3,N=n[p[u]].held>=0?m:h[u]===0?0:.55,pe=(r[g]-l[g])*N,Y=(r[g+1]-l[g+1])*m,A=(r[g+2]-l[g+2])*N;l[g]=r[g],l[g+1]=r[g+1],l[g+2]=r[g+2],r[g]+=pe,r[g+1]+=Y-14*a*a,r[g+2]+=A}n.forEach((u,g)=>Se(u,g,a));for(let u of n)Ce(u);if(j.snake>=0){let u=(n[j.snake].start+j.node)*3;r[u]+=(j.x-r[u])*.6,r[u+1]+=(j.y-r[u+1])*.6,r[u+2]+=(j.z-r[u+2])*.6}for(let u=0;u<$o;u++)ue(),$(),ye(),ue(),he();if(ue(),j.snake>=0){let u=n[j.snake],g=(u.start+j.node)*3,I=Math.max(j.y,Ye(j.x,j.z)+c[g/3]),N=j.x-r[g],pe=I-r[g+1],Y=j.z-r[g+2],A=Math.hypot(N,pe,Y),_=.05;A>_&&(N*=_/A,pe*=_/A,Y*=_/A),r[g]+=N,r[g+1]+=pe,r[g+2]+=Y;for(let z=0;z<6;z++)ge(u,j.node)}for(let u=0;u<s;u++){let g=u*3,I=n[p[u]].held>=0?.06:.022,N=r[g]-l[g],pe=r[g+1]-l[g+1],Y=r[g+2]-l[g+2],A=Math.hypot(N,pe,Y);if(A>I){let _=I/A;r[g]=l[g]+N*_,r[g+1]=l[g+1]+pe*_,r[g+2]=l[g+2]+Y*_}r[g+1]-l[g+1]>.012&&(l[g+1]=r[g+1]-.012)}for(let u of n){if(u.held>=0||u.want<1e-5){u.climb*=.97;continue}let g=u.start*3,I=((r[g]-u.hx0)*Math.cos(u.heading)+(r[g+2]-u.hz0)*Math.sin(u.heading))/u.want;u.block+=((I<.45?1:0)-u.block)*.06,u.climb+=((u.block>.35?1:0)-u.climb)*(u.block>.35?.05:.015),u.adv+=(Math.max(0,I)*u.want/a-u.adv)*.08,u.stuck=u.block>.8?u.stuck+a:0,u.stuck>2.5&&(u.bias=i()<.5?-1:1,u.biasT=3,u.stuck=0)}for(let u of n)if(u.held>=0){let g=u.start*3,I=g+3;u.heading=Math.atan2(r[g+2]-r[I+2],r[g]-r[I])}}let Be=0;function d(a){Be+=Math.min(a,.1);let m=0;for(;Be>=_t&&m<4;)be(_t),Be-=_t,m++;return m===4&&(Be=0),m}function O(a,m,u,g,I,N,pe=1.25){let Y=null;for(let A=0;A<s;A++){let _=r[A*3]-a,z=r[A*3+1]-m,y=r[A*3+2]-u,x=_*g+z*I+y*N;if(x<=0)continue;let E=_-g*x,P=z-I*x,C=y-N*x,H=c[A]*pe,R=E*E+P*P+C*C;if(R>H*H)continue;let K=x-Math.sqrt(H*H-R)/pe;(!Y||K<Y.t)&&(Y={t:K,snake:p[A],node:h[A],x:a+g*K,y:m+I*K,z:u+N*K})}return Y}function J(a,m,u,g,I){let N=n[a];N.held=m,N.pause=0,j.snake=a,j.node=m,j.x=u,j.y=g,j.z=I}function ie(a,m,u){j.x=a,j.y=m,j.z=u}function le(){if(j.snake<0)return;let a=n[j.snake];a.held=-1;let m=a.start*3,u=m+3;a.heading=Math.atan2(r[m+2]-r[u+2],r[m]-r[u]),a.pause=.6,a.liftTarget=.5,b(a),j.snake=-1,j.node=-1}function Ae(a,m=0,u=0,g=0){L.active=a,L.x=m,L.y=u,L.z=g}function T(){return Array.from(r,a=>Math.round(a*1e3))}function ae(a){if(!a||a.length!==r.length)return!1;for(let m=0;m<r.length;m++)r[m]=a[m]/1e3;l.set(r);for(let m of n){let u=m.start*3,g=u+3;m.heading=Math.atan2(r[u+2]-r[g+2],r[u]-r[g]),m.held=-1,m.pause=0,m.lift=0,m.climb=0,m.block=0,m.stuck=0,b(m)}return!0}function xe(a){let m=Math.round(a/_t);for(let u=0;u<m;u++)be(_t)}function fe(a){let m=n[a],u=m.start*3;return{x:r[u],y:r[u+1],z:r[u+2]}}function Te(){let a=1/0,m=-1/0,u=0;for(let g=0;g<s;g++)a=Math.min(a,r[g*3+1]),m=Math.max(m,r[g*3+1]),u=Math.max(u,Math.hypot(r[g*3],r[g*3+2]));return{minY:a,maxY:m,maxR:u}}return{snakes:n,pos:r,rad:c,owner:p,index:h,total:s,pointer:L,grab:j,get time(){return ee},step:be,update:d,warmup:xe,save:T,restore:ae,pick:O,startGrab:J,moveGrab:ie,endGrab:le,setPointer:Ae,headOf:fe,bounds:Te,radiusAt:M}}var zt=`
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
`;function ro({shadowSize:e=2048}={}){let t=[-2.4,4.2,1.8],o=[2.2,2,-3.2],i=c=>{let f=Math.hypot(c[0],c[1],c[2]);return[c[0]/f,c[1]/f,c[2]/f]},n=(c,f)=>Oe(c).map(p=>p*f),s=Oe("#0a0908"),r=new nt;return r.ortho(-2.4,2.4,-2.4,2.4,.5,10),r.place(t,[0,0,0]),{uniforms:{uKeyDir:{value:i(t)},uKeyLight:{value:n("#ffe2c0",3.2)},uRimDir:{value:i(o)},uRimLight:{value:n("#bcd2ff",2.8)},uSkyLight:{value:n("#9fb0c8",.42)},uGroundLight:{value:n("#3a2616",.42)},uKeyVP:{value:Ee.copy(Ee.create(),r.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:r,shadowSize:e,background:s}}var er={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},tr={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},nr={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},io={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},co={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},or={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},rr={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},ir={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},wn=(e,t,o)=>{let i=Math.min(1,Math.max(0,(o-e)/(t-e)));return i*i*(3-2*i)};function _n(e,t){let o=e.radius,i=e.length,n=e.headLen*o,s=er[e.id]??1,r=tr[e.id]??.74,l=nr[e.id]??.42,c,f,p,h=t/n;if(h<=1)c=o*(l+(s-l)*Math.pow(wn(0,.82,h),.75)),f=o*(.36+(r-.36)*wn(0,.62,h)),p=.62;else if(h<=1.7){let v=wn(1,1.7,h);c=o*(s+(.86-s)*v),f=o*(r+(.826-r)*v),p=.62+(.86-.62)*v}else{let v=t/i,k=1.7*n/i,F=Math.sin(Math.PI*Math.min(1,Math.max(0,(v-k)/(.8-k))));c=o*(.86+.14*F),f=c*.96,p=.86}let S=t/i;if(S>.76){let v=Math.pow(Math.max(0,(1-S)/.24),.72);c*=Math.max(v,0),f*=Math.max(v,0)}let M=Math.sqrt(Math.min(1,t/(.32*o))),b=Math.sqrt(Math.min(1,(i-t)/(.08*o)));return[c*M*b,f*M*b,p]}var ao=`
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
`,ar=`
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
`,sr=ar+`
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
`,cr=`
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth; in vec2 vWH; in vec2 vScale; in float vAngle; in vec2 vTS;
out vec4 o;
void main() { o = vec4(0.0); }
`,so=e=>Oe(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4));function lr(e,t,o){let i=co[e.id]??30,n={...o.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(io[e.id]??2.6)/2))},uHeadLen:{value:(io[e.id]??2.6)*.85},uBelly:{value:so(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(rr[e.id]??.36)},uEyeTh:{value:Math.asin(ir[e.id]??.45)},uEyeR:{value:(or[e.id]??.2)*e.radius},uIris:{value:so(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=Ke({vertex:ao,fragment:sr,uniforms:n}),r=Ke({vertex:ao,fragment:cr,uniforms:n,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:r,uniforms:n}}function ur(e,t){let o=e.length,i=e.headLen*e.radius,n=Math.min(o*.3,i*2.2),s=Math.max(26,Math.round(t*.16)),r=[];for(let c=0;c<s;c++){let f=c/s;r.push((f*f*.35+f*.65)*n/o)}let l=t;for(let c=0;c<=l;c++)r.push((n+(o-n)*(c/l))/o);return r}function lo(e,t,o,{quality:i,light:n,limit:s=!0}){let r=o.snakes[t],l=i==="high",c=l?26:18,f=Math.round((r.n-1)*(l?3:2)),p=ur(e,f),h=p.length,S=co[e.id]??30,M=new Float32Array(h*4),b=new Float32Array(h),v=0;for(let y=0;y<h;y++){let x=p[y]*e.length,[E,P,C]=_n(e,x);b[y]=C;let H=.004,[R]=_n(e,Math.min(e.length,x+H));if(y>0){let K=p[y-1]*e.length,te=Math.max(.55*e.radius,(E+P)*.5);v+=(x-K)/(2*Math.PI*te/S*.84)}M[y*4]=E,M[y*4+1]=P,M[y*4+2]=-(R-E)/H,M[y*4+3]=v}let k=p.findIndex(y=>y*e.length>e.headLen*e.radius),F=h*(c+1),B=new Float32Array(F),V=new Float32Array(F),oe=new Float32Array(F*4),se=new Float32Array(F*2),D=new Float32Array(F);for(let y=0;y<h;y++)for(let x=0;x<=c;x++){let E=y*(c+1)+x;B[E]=y,V[E]=x/c,oe.set(M.subarray(y*4,y*4+4),E*4),se[E*2]=p[y],se[E*2+1]=p[y]*e.length,D[E]=b[y]}let re=[];for(let y=0;y<h-1;y++)for(let x=0;x<c;x++){let E=y*(c+1)+x,P=E+c+1;re.push(E,P,E+1,P,P+1,E+1)}let de=new Ve({attributes:{aRow:{data:B,size:1},aAng:{data:V,size:1},aProf:{data:oe,size:4},aTS:{data:se,size:2},aBelly:{data:D,size:1}},index:F>65535?new Uint32Array(re):new Uint16Array(re)}),ve=new Float32Array(h*5*4),ce=new Ze({width:h,height:5,data:ve,format:"rgba32f",filter:"nearest"}),{mat:ke,depth:X,uniforms:ne}=lr(e,t,n);ne.uCurve.value=ce,ne.uRowsTotal.value=v,ne.uHeadRows.value=M[Math.max(0,k)*4+3];let $=new Pe(de,ke);$.name="snake-"+e.id;let ue=new Pe(de,X),he=new Pe(pr(),hr(n,e.tongue));he.visible=!1,he.quaternion=Ie.create();let ge=new Pe;ge.add($,he);let ye=new Float32Array(h*3),L=new Float32Array(h*3),j=new Float32Array(h*3),ee=new Float32Array(h*3),Se=0,Ce=new Float32Array(h*3),be=new Float32Array(h*3),Be=!1,d=[0,0,0],O=[0,0,0],J=new Float32Array(r.n*3),ie=new Float32Array(r.n*3),le=Math.round(Math.min(10,Math.max(2,(e.radius/r.spacing)**2*1.2)));function Ae(){let y=r.n,x=o.pos;for(let E=0;E<y;E++)for(let P=0;P<3;P++)J[E*3+P]=x[(r.start+E)*3+P];for(let E=0;E<le;E++){for(let P=0;P<y;P++)for(let C=0;C<3;C++){let H=J[Math.max(0,P-1)*3+C],R=J[P*3+C],K=J[Math.min(y-1,P+1)*3+C];ie[P*3+C]=P<=r.nHead||P===y-1?R:(H+2*R+K)*.25}J.set(ie)}}let T=new Float32Array(r.n*3),ae=new Float32Array(r.n),xe=new Float32Array(r.n),fe=!1;for(let y=0;y<r.n;y++){let x=e.radius*.6;for(let P=-1;P<=1;P++)x=Math.max(x,_n(e,Math.min(e.length,Math.max(0,(y+P)*r.spacing)))[0]);let E=Math.min(.9,r.spacing/(1.9*x));ae[y]=r.spacing*Math.sin(E/2),xe[y]=r.spacing/E}let Te=[2,3,5,8],a=Te.map(y=>{let x=new Float32Array(r.n);for(let E=0;E<r.n;E++){let P=Math.max(xe[E],xe[Math.min(r.n-1,E+y)]);x[E]=2*P*Math.sin(Math.min(Math.PI/2,y*r.spacing/(2*P)))*.985}return x});function m(y,x,E,P){let C=(P??Math.min(y-1,x+Math.max(2,Math.round(x*.6))))*3,H=T[0]-T[C],R=T[1]-T[C+1],K=T[2]-T[C+2],te=Math.hypot(H,R,K)||1;H/=te,R/=te,K/=te;for(let G=1;G<=x;G++)T[G*3]=T[0]-H*G*E,T[G*3+1]=T[1]-R*G*E,T[G*3+2]=T[2]-K*G*E}function u(y){let x=r.n,E=Math.min(x-3,r.nHead),P=r.spacing;for(let C=0;C<y;C++){m(x,E,P);for(let H=Te.length-1;H>=0;H--){let R=Te[H],K=a[H];for(let te=Math.max(0,E-R+1);te<x-R;te++){let G=te*3,w=G+R*3,q=T[w]-T[G],Q=T[w+1]-T[G+1],U=T[w+2]-T[G+2],Z=Math.hypot(q,Q,U);if(Z>=K[te])continue;Z<1e-7&&(q=T[G]-T[Math.max(0,G-3)],Q=T[G+1]-T[Math.max(1,G-2)],U=T[G+2]-T[Math.max(2,G-1)],Z=Math.hypot(q,Q,U)||1);let me=(K[te]-Z)/Z,we=te<=E?0:.5,Me=1-we;T[G]-=q*me*we,T[G+1]-=Q*me*we,T[G+2]-=U*me*we,T[w]+=q*me*Me,T[w+1]+=Q*me*Me,T[w+2]+=U*me*Me}}for(let H=E;H<x-1;H++){let R=C&1?x-1-H+E:H;if(R<E||R>x-2)continue;let K=(R-1)*3,te=R*3,G=(R+1)*3,w=T[te]-(T[K]+T[G])*.5,q=T[te+1]-(T[K+1]+T[G+1])*.5,Q=T[te+2]-(T[K+2]+T[G+2])*.5,U=Math.hypot(w,q,Q);if(U<=ae[R]||U<1e-9)continue;let Z=(U-ae[R])/U,me=.25,we=.5,Me=.25;R===E?(me=0,we=0,Me=1.6):R===E+1&&(me=0,we=.6,Me=.4),T[te]-=w*Z*we,T[te+1]-=q*Z*we,T[te+2]-=Q*Z*we,T[K]+=w*Z*me,T[K+1]+=q*Z*me,T[K+2]+=Q*Z*me,T[G]+=w*Z*Me,T[G+1]+=q*Z*Me,T[G+2]+=Q*Z*Me}for(let H=E;H<x-1;H++){let R=H*3,K=R+3,te=T[K]-T[R],G=T[K+1]-T[R+1],w=T[K+2]-T[R+2],q=Math.hypot(te,G,w)||1e-9,Q=(q-P)/q,U=H===E?0:.5,Z=1-U;T[R]+=te*Q*U,T[R+1]+=G*Q*U,T[R+2]+=w*Q*U,T[K]-=te*Q*Z,T[K+1]-=G*Q*Z,T[K+2]-=w*Q*Z}}}let g=new Float32Array(r.n*3);function I(y){let x=r.n;if(!fe){T.set(J),u(120),g.set(T),fe=!0;return}T[0]=J[0],T[1]=J[1],T[2]=J[2];for(let P=3;P<x*3;P++)T[P]+=(J[P]-T[P])*.4;u(8);let E=(r.held>=0?4:1.3)*y;for(let P=0;P<x*3;P+=3){let C=T[P]-g[P],H=T[P+1]-g[P+1],R=T[P+2]-g[P+2],K=Math.hypot(C,H,R);if(K>E){let te=E/K;T[P]=g[P]+C*te,T[P+1]=g[P+1]+H*te,T[P+2]=g[P+2]+R*te}}{let P=Math.min(x-3,r.nHead);m(x,P,r.spacing,P)}g.set(T)}function N(y,x,E){let P=r.n,C=T,H=0,R=Math.min(P-2,Math.max(0,Math.floor(y))),K=Math.min(1,Math.max(0,y-R)),te=Math.max(0,R-1),G=Math.min(P-1,R+1),w=Math.min(P-1,R+2),q=K*K,Q=q*K;for(let U=0;U<3;U++){let Z=C[(H+te)*3+U],me=C[(H+R)*3+U],we=C[(H+G)*3+U],Me=C[(H+w)*3+U];x[E+U]=.5*(2*me+(-Z+we)*K+(2*Z-5*me+4*we-Me)*q+(-Z+3*me-3*we+Me)*Q)}}function pe(y){let x=r.n;Ae();let E=Math.min(.05,Math.max(1/120,y-Se||1/60));Se=y,s?I(E):T.set(J);for(let w=0;w<h;w++)N(p[w]*(x-1),ye,w*3);for(let w=0;w<h;w++){let q=Math.max(0,w-1),Q=Math.min(h-1,w+1),U=ye[Q*3]-ye[q*3],Z=ye[Q*3+1]-ye[q*3+1],me=ye[Q*3+2]-ye[q*3+2],we=Math.hypot(U,Z,me)||1;ee[w*3]=U/we,ee[w*3+1]=Z/we,ee[w*3+2]=me/we}let P=!Be,C=0,H=1,R=0;for(let w=0;w<h;w++){let q=ee[w*3],Q=ee[w*3+1],U=ee[w*3+2];w===0&&!P&&(C=Ce[0],H=Ce[1],R=Ce[2]);let Z=C*q+H*Q+R*U;C-=q*Z,H-=Q*Z,R-=U*Z;let me=Math.hypot(C,H,R);if(me<1e-4){let He=Math.abs(q)<.9?1:0,Xe=He?0:1;C=Xe*U-0,H=0*q-He*U,R=He*Q-Xe*q,me=Math.hypot(C,H,R)||1}C/=me,H/=me,R/=me,!P&&w>0&&K(q,Q,U,Ce[w*3],Ce[w*3+1],Ce[w*3+2],.5,3.2);let we=-q*Q,Me=1-Q*Q,We=-U*Q,Qe=Math.hypot(we,Me,We);if(Qe>.15){let He=(P&&w===0?1:w===0?.06:.22)*Math.min(1,Qe*Qe*1.4);K(q,Q,U,we/Qe,Me/Qe,We/Qe,He,P&&w===0?3.2:.3)}j[w*3]=C,j[w*3+1]=H,j[w*3+2]=R,L[w*3]=Q*R-U*H,L[w*3+1]=U*C-q*R,L[w*3+2]=q*H-Q*C}Ce.set(j),Be=!0;function K(w,q,Q,U,Z,me,we,Me){let We=U*w+Z*q+me*Q;U-=w*We,Z-=q*We,me-=Q*We;let Qe=Math.hypot(U,Z,me);if(Qe<1e-4)return;U/=Qe,Z/=Qe,me/=Qe;let He=H*me-R*Z,Xe=R*U-C*me,Ge=C*Z-H*U,W=Math.atan2(He*w+Xe*q+Ge*Q,C*U+H*Z+R*me),_e=Math.max(-Me,Math.min(Me,W*we)),Re=Math.cos(_e),it=Math.sin(_e),Wt=q*R-Q*H,At=Q*C-w*R,Vt=w*H-q*C,dt=C*Re+Wt*it,at=H*Re+At*it,ht=R*Re+Vt*it,Mt=Math.hypot(dt,at,ht)||1;C=dt/Mt,H=at/Mt,R=ht/Mt}for(let w=0;w<h;w++){ve[w*4]=ye[w*3],ve[w*4+1]=ye[w*3+1],ve[w*4+2]=ye[w*3+2];let q=(h+w)*4,Q=(2*h+w)*4,U=(3*h+w)*4;ve[q]=L[w*3],ve[q+1]=L[w*3+1],ve[q+2]=L[w*3+2],ve[Q]=j[w*3],ve[Q+1]=j[w*3+1],ve[Q+2]=j[w*3+2],ve[U]=ee[w*3],ve[U+1]=ee[w*3+1],ve[U+2]=ee[w*3+2]}for(let w=0;w<h;w++){let q=Math.max(0,w-1),Q=Math.min(h-1,w+1),U=Math.hypot(ye[Q*3]-ye[q*3],ye[Q*3+1]-ye[q*3+1],ye[Q*3+2]-ye[q*3+2])||1;be[w*3]=(ee[Q*3]-ee[q*3])/U,be[w*3+1]=(ee[Q*3+1]-ee[q*3+1])/U,be[w*3+2]=(ee[Q*3+2]-ee[q*3+2])/U}for(let w=0;w<3;w++){let q=be[0],Q=be[1],U=be[2];for(let Z=1;Z<h-1;Z++){let me=be[Z*3],we=be[Z*3+1],Me=be[Z*3+2];be[Z*3]=(q+2*me+be[Z*3+3])*.25,be[Z*3+1]=(Q+2*we+be[Z*3+4])*.25,be[Z*3+2]=(U+2*Me+be[Z*3+5])*.25,q=me,Q=we,U=Me}}for(let w=0;w<h;w++){let q=(4*h+w)*4;ve[q]=be[w*3],ve[q+1]=be[w*3+1],ve[q+2]=be[w*3+2]}ce.touch(),ne.uBreath.value=1+.02*Math.sin(y*(1.1+t*.07)+t);let te=r.flick,G=te>0?Math.sin(Math.PI*Math.min(1,(1-te)*1.15)):0;if(he.visible=G>.03,he.visible){let w=A(.1*e.radius/e.length),q=Math.sin(y*34+t)*.3*G;for(let U=0;U<3;U++)O[U]=w.dr[U],d[U]=-w.t[U]+w.dr[U]*(-.18+q);Ie.look(he.quaternion,d,O);for(let U=0;U<3;U++)he.position[U]=w.p[U]-w.dr[U]*e.radius*.07;let Q=e.radius*1.25;he.scale[0]=Q*(.55+.45*G),he.scale[1]=Q,he.scale[2]=e.radius*1.5*G}}let Y={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function A(y){let x=0,E=h-1;for(;E-x>1;){let C=x+E>>1;p[C]<=y?x=C:E=C}let P=p[E]>p[x]?Math.min(1,Math.max(0,(y-p[x])/(p[E]-p[x]))):0;for(let C=0;C<3;C++)Y.p[C]=ye[x*3+C]+(ye[E*3+C]-ye[x*3+C])*P,Y.sd[C]=L[x*3+C]+(L[E*3+C]-L[x*3+C])*P,Y.dr[C]=j[x*3+C]+(j[E*3+C]-j[x*3+C])*P,Y.t[C]=ee[x*3+C]+(ee[E*3+C]-ee[x*3+C])*P;return Y}function _(){let y=A(e.headLen*e.radius*.45/e.length);return{x:y.p[0]+y.dr[0]*e.radius*.3,y:y.p[1]+y.dr[1]*e.radius*.3,z:y.p[2]+y.dr[2]*e.radius*.3}}function z(){de.dispose(),ce.dispose(),he.geometry.dispose()}return{sp:e,k:t,group:ge,mesh:$,shadow:ue,update:pe,headPoint:_,frameAt:A,dispose:z,rows:h,verts:F,chain:T}}var fr=`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(modelMatrix);
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,dr=`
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
`;function hr(e,t){return Ke({vertex:fr,fragment:dr,uniforms:{...e.uniforms,uColor:{value:Oe(t)}},cull:"none"})}function pr(){let o=[],i=[];for(let s of[1,-1]){let r=o.length/3;for(let l=0;l<=14;l++){let c=l/14,f=Math.pow(Math.max(0,(c-.58)/.42),1.3),p=-.05*Math.sin(Math.PI*c)+.07*f,h=s*(.012+.16*f),S=.05*(1-.9*c*c);for(let M=0;M<5;M++){let b=M/5*Math.PI*2;o.push(h-Math.cos(b)*S,p+Math.sin(b)*S*.55,c)}}for(let l=0;l<14;l++)for(let c=0;c<5;c++){let f=r+l*5+c,p=r+l*5+(c+1)%5,h=f+5,S=p+5;i.push(f,h,p,p,h,S)}}let n=new Float32Array(o.length);for(let s=0;s<i.length;s+=3){let r=i[s]*3,l=i[s+1]*3,c=i[s+2]*3,f=o[l]-o[r],p=o[l+1]-o[r+1],h=o[l+2]-o[r+2],S=o[c]-o[r],M=o[c+1]-o[r+1],b=o[c+2]-o[r+2],v=p*b-h*M,k=h*S-f*b,F=f*M-p*S;for(let B of[r,l,c])n[B]+=v,n[B+1]+=k,n[B+2]+=F}for(let s=0;s<n.length;s+=3){let r=Math.hypot(n[s],n[s+1],n[s+2])||1;n[s]/=r,n[s+1]/=r,n[s+2]/=r}return new Ve({attributes:{position:{data:new Float32Array(o)},normal:{data:n}},index:new Uint16Array(i)})}function uo(e,t,{repeat:o=!1}={}){let i=document.createElement("canvas");i.width=i.height=e;let n=i.getContext("2d",{willReadFrequently:!0});t(n,e);let s=n.getImageData(0,0,e,e).data;return new Ze({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:o?"repeat":"clamp",mipmap:!0})}function mr(e){return uo(512,(t,o)=>{t.fillStyle="#16110d",t.fillRect(0,0,o,o);for(let i=0;i<7e3;i++){let n=e()*o,s=e()*o,r=.8+e()*3.2,l=8+e()*16;t.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${l}%)`,t.globalAlpha=.3+e()*.5,t.beginPath(),t.ellipse(n,s,r,r*(.4+e()*.6),e()*3.14,0,6.283),t.fill()}t.globalAlpha=1},{repeat:!0})}function gr(){let e=jt(11);return uo(256,(t,o)=>{t.clearRect(0,0,o,o);let i=t.createLinearGradient(0,0,o,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),t.fillStyle=i,t.beginPath(),t.moveTo(8,o/2),t.bezierCurveTo(o*.3,o*.02,o*.75,o*.08,o-6,o/2),t.bezierCurveTo(o*.75,o*.92,o*.3,o*.98,8,o/2),t.fill(),t.strokeStyle="rgba(80,55,35,0.55)",t.lineWidth=3,t.beginPath(),t.moveTo(8,o/2),t.lineTo(o-10,o/2),t.stroke(),t.lineWidth=1.4;for(let n=1;n<9;n++){let s=n/9*o*.9;t.beginPath(),t.moveTo(s,o/2),t.quadraticCurveTo(s+18,o/2-30,s+34,o*.2+n*2),t.stroke(),t.beginPath(),t.moveTo(s,o/2),t.quadraticCurveTo(s+18,o/2+30,s+34,o*.8-n*2),t.stroke()}for(let n=0;n<400;n++)t.fillStyle=`rgba(60,40,25,${e()*.25})`,t.fillRect(e()*o,e()*o,2,2)})}var vr=`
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
`,Ar=`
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
`,yr=(e,t,o)=>{let i=n=>{let s=(n+e*12)%12,r=t*Math.min(o,1-o);return o-r*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function fo(e,{quality:t,seed:o=3}){let i=jt(o),n=t==="high",s=new Pe,r=(X,ne={},$={})=>Ke({vertex:vr,fragment:Ar,defines:ne,uniforms:{...e.uniforms,uColor:{value:Oe(X.color??"#ffffff")},uRough:{value:X.roughness??1},tMap:{value:X.map??null}},...$}),l=n?160:96,c=l+1,f=12/l,p=new Float32Array(c*c*3),h=new Float32Array(c*c*3),S=(X,ne)=>Ye(X,ne)+Math.sin(X*7.1+ne*3.3)*.006+Math.sin(X*17.3-ne*13.1)*.003-.004;for(let X=0;X<c;X++)for(let ne=0;ne<c;ne++){let $=(X*c+ne)*3,ue=(ne/l-.5)*12,he=(X/l-.5)*12;p[$]=ue,p[$+1]=S(ue,he),p[$+2]=he;let ge=(S(ue-f,he)-S(ue+f,he))/(2*f),ye=(S(ue,he-f)-S(ue,he+f))/(2*f),L=Math.hypot(ge,1,ye);h[$]=ge/L,h[$+1]=1/L,h[$+2]=ye/L}let M=new Uint32Array(l*l*6);for(let X=0,ne=0;X<l;X++)for(let $=0;$<l;$++){let ue=X*c+$,he=ue+1,ge=ue+c,ye=ge+1;M[ne++]=ue,M[ne++]=ge,M[ne++]=he,M[ne++]=he,M[ne++]=ge,M[ne++]=ye}let b=mr(i);s.add(new Pe(new Ve({attributes:{position:{data:p},normal:{data:h}},index:M}),r({map:b,roughness:.96,color:"#b8a898"},{SOIL:1})));let v=Ee.create(),k=Ie.create(),F=Ie.create(),B=[1,0,0],V=[0,1,0],oe=[0,0,1],se=(X,ne,$)=>(Ie.fromAxisAngle(k,B,X),Ie.multiply(k,k,Ie.fromAxisAngle(F,V,ne)),Ie.multiply(k,k,Ie.fromAxisAngle(F,oe,$)));function D(X,ne,$,ue,he,ge){let ye=new Float32Array(ue*16),L=ge?new Float32Array(ue*3):null;for(let ee=0;ee<ue;ee++){let Se=he(ee);ye.set(Ee.compose(v,Se.at,se(Se.turn[0],Se.turn[1],Se.turn[2]),Se.size),ee*16),L&&L.set(Se.tint,ee*3)}let j={position:{data:new Float32Array(X)},normal:{data:an(X,ne)},instanceMatrix:{data:ye,size:16,instanced:!0}};L&&(j.instanceColor={data:L,size:3,instanced:!0}),s.add(new Pe(new Ve({attributes:j,instances:ue}),$))}let re=[],de=8,ve=2,ce=(X,ne)=>{let $=X/de-.5,ue=(ne/ve-.5)*.5;return[$,-Math.abs(ue)*.35+$*$*.18,ue]};for(let X=0;X<ve;X++)for(let ne=0;ne<de;ne++){let $=ce(ne,X),ue=ce(ne+1,X),he=ce(ne+1,X+1),ge=ce(ne,X+1);re.push(...$,...he,...ue,...$,...ge,...he)}let ke=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return D(re,180,r({map:gr(),roughness:.85},{LEAF:1},{cull:"none"}),n?340:180,()=>{let X=.3+Math.pow(i(),.8)*3.8,ne=i()*Math.PI*2,$=Math.cos(ne)*X,ue=Math.sin(ne)*X,he=.14+i()*.22,ge=[$,Ye($,ue)+.008+i()*.02,ue],ye=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],L=[he,he,he*(.8+i()*.4)],j=Oe(ke[Math.floor(i()*ke.length)]),ee=.6+i()*.5;return{at:ge,turn:ye,size:L,tint:[j[0]*ee,j[1]*ee,j[2]*ee]}},!0),D(rn(nn(.018,1,6,{top:.012}),Math.PI/2),70,r({color:"#3b2a1e",roughness:.9}),n?60:30,()=>{let X=.8+i()*3.4,ne=i()*Math.PI*2,$=Math.cos(ne)*X,ue=Math.sin(ne)*X,he=.25+i()*.7,ge=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[$,Ye($,ue)+.012,ue],turn:ge,size:[he,.7+i()*.8,.7+i()*.8]}},!1),D(on(1,2),180,r({color:"#6d655c",roughness:.7}),36,()=>{let X=1.6+i()*2.8,ne=i()*Math.PI*2,$=Math.cos(ne)*X,ue=Math.sin(ne)*X,he=.03+i()*.07,ge=[i()*3,i()*3,i()*3],ye=[he*(1+i()*.6),he*.6,he];return{at:[$,Ye($,ue)+he*.3,ue],turn:ge,size:ye,tint:yr(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density(X){e.uniforms.uFog.value[3]=X}}}}var Dt={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function xr(e){let t=atob(e),o=new Uint8Array(t.length);for(let i=0;i<t.length;i++)o[i]=t.charCodeAt(i);return new Int16Array(o.buffer)}function ho({species:e,quality:t,seed:o=Dt?.seed??7,warmSeconds:i=9}){let n=oo(e,{seed:o}),s=!1;try{s=!!Dt&&Dt.counts.join()===n.snakes.map(B=>B.n).join()&&n.restore(xr(Dt.q))}catch{s=!1}let r=ro({shadowSize:t==="high"?2048:1024}),l=fo(r,{quality:t}),c=e.map((B,V)=>lo(B,V,n,{quality:t,light:r})),f=new Pe;f.add(l.root);for(let B of c)f.add(B.group);let p=new Pe;for(let B of c)p.add(B.shadow);let h=s?40:Math.round(i*60),S=0;function M(B=12){let V=performance.now();for(;S<h&&performance.now()-V<B;)n.step(),S++;return S/h}let b=0,v=e.map((B,V)=>n.headOf(V));function k(B,V){n.update(B);for(let se of c)se.update(V);let oe=0;e.forEach((se,D)=>{let re=n.headOf(D);oe+=Math.hypot(re.x-v[D].x,re.y-v[D].y,re.z-v[D].z),v[D]=re}),b+=(Math.min(1,oe/Math.max(B,.001)/1.4)-b)*Math.min(1,B*3)}function F(){return e.map((B,V)=>{let oe=n.headOf(V),se=n.snakes[V];return{id:B.id,x:Math.round(oe.x*100)/100,y:Math.round(oe.y*100)/100,z:Math.round(oe.z*100)/100,state:se.held>=0?"held":se.pause>0?"resting":se.curious>.2?"curious":"crawling"}})}return{sim:n,world:l,bodies:c,root:f,shadows:p,light:r,grown:s,get warm(){return S>=h},get activity(){return b},warmSlice:M,update:k,snapshot:F}}var br=`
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
`,wr=`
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
`,_r=`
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
`;function po({quality:e,nest:t}){let o=e==="high";return function({renderer:n,scene:s,camera:r}){let l=t.light,c=l.background,f=n.target(l.shadowSize,l.shadowSize,{depth:"shadow"});l.uniforms.tKeyShadow.value=f.depthTexture,l.uniforms.uKeyShadow.value[2]=1;let p={uFocus:{value:2},uAperture:{value:o?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:o?1:0}},h=new Ze({width:1,height:1,data:new Uint8Array([255,255,255,255])}),S=Rt(br,{tDepth:{value:null},uProjInv:{value:r.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),M=Rt(wr,{tColor:{value:null},tDepth:{value:null},tAO:{value:h},uTexel:{value:[0,0]},...p},{defines:{TAPS:o?96:56}}),b=Rt(_r,{tColor:{value:null},tDepth:{value:null},tAO:{value:h},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...p}),v=null,k=null,F=null,B=1,V=1,oe=1;function se(){v?.dispose(),k?.dispose(),F?.dispose(),k=null;let D=Math.max(1,Math.round(B*oe)),re=Math.max(1,Math.round(V*oe));v=n.target(D,re,{depth:"texture",samples:4}),F=n.target(Math.ceil(D/2),Math.ceil(re/2));for(let de of[M,b])de.uniforms.tColor.value=v.texture,de.uniforms.tDepth.value=v.depthTexture;M.uniforms.uTexel.value=[1/D,1/re],b.uniforms.tDof.value=F.texture,p.uMaxR.value=(o?24:16)*Math.max(.6,re/900),o&&(k=n.target(Math.ceil(D/2),Math.ceil(re/2),{format:"rgba8"}),S.uniforms.tDepth.value=v.depthTexture,M.uniforms.tAO.value=k.texture,b.uniforms.tAO.value=k.texture)}return{uniforms:p,render(D){v||se(),b.uniforms.uTime.value+=D||.016,p.uNear.value=r.near,p.uFar.value=r.far,n.setTarget(f),n.clear(0,0,0,0),n.render(t.shadows,l.shadowCamera),n.setTarget(v),n.clear(c[0],c[1],c[2],1),n.render(s,r),k&&(S.uniforms.uProjY.value=r.projection[5],S.render(n,k)),M.render(n,F),b.render(n,null)},setPixelRatio(D){oe=D,v&&se()},setSize(D,re){B=D,V=re,se()},dispose(){v?.dispose(),k?.dispose(),F?.dispose(),f.dispose(),h.dispose()}}}}var Ue=class{constructor(t=0,o=0,i=0){this.x=t,this.y=o,this.z=i}set(t,o,i){return this.x=t,this.y=o,this.z=i,this}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}times(t){return this.x*=t,this.y*=t,this.z*=t,this}lerp(t,o){return this.x+=(t.x-this.x)*o,this.y+=(t.y-this.y)*o,this.z+=(t.z-this.z)*o,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(t){return Math.hypot(this.x-t.x,this.y-t.y,this.z-t.z)}},Qt=(e,t,o)=>e<t?t:e>o?o:e;function mo({nest:e,camera:t,canvas:o,fog:i,lens:n,onHero:s,onGrab:r,onFirstTouch:l}){let{sim:c,bodies:f}=e,p=new Ue(t.position[0],t.position[1],t.position[2]),h=()=>new Ue(-t.world[8],-t.world[9],-t.world[10]),S=new Ue(0,.25,0),M=new Ue,b=new Ue(0,.25,0),v={r:2.2,theta:.6,phi:.95},k={r:1.5,theta:.6,phi:.95},F="cinematic",B=0,V=0,oe=0,se=!1,D=!0,re=0,de={x:0,y:.3,z:0,r:1.4,set:!1};function ve(A){let _=0,z=0,y=0,x=c.pos,E=c.total;for(let R=0;R<E;R++)_+=x[R*3],z+=x[R*3+1],y+=x[R*3+2];_/=E,z/=E,y/=E;let P=0;for(let R=0;R<E;R++){let K=x[R*3]-_,te=x[R*3+1]-z,G=x[R*3+2]-y,w=K*K+te*te+G*G;w>P&&(P=w)}let C=Math.sqrt(P)+.16,H=de.set?1-Math.exp(-A*1.5):1;de.x+=(_-de.x)*H,de.y+=(z-de.y)*H,de.z+=(y-de.z)*H,de.r+=(C-de.r)*H,de.set=!0}function ce(){let A=t.fov*Math.PI/360,_=Math.atan(Math.tan(A)*(o.clientWidth/Math.max(1,o.clientHeight)));return de.r/Math.sin(Math.min(A,_))*.88}function ke(A="user"){D=!0,V=0,se=!1,ne="knot",F==="free"&&(k.r=ce(),k.phi=.84),s?.(-1,A)}let X=2,ne="knot",$=!0,ue=!1,he=new Map,ge=null,ye=0,L=0,j={n:new Ue(0,0,1),p:new Ue},ee=new Ue,Se={origin:new Ue,direction:new Ue};function Ce(A){let _=o.getBoundingClientRect(),z=t.ray((A.clientX-_.left)/_.width*2-1,-((A.clientY-_.top)/_.height)*2+1);return Se.origin.set(z.origin[0],z.origin[1],z.origin[2]),Se.direction.set(z.direction[0],z.direction[1],z.direction[2]),Se}function be(A,_){let z=A.direction.dot(j.n);if(Math.abs(z)<1e-9)return null;let y=((j.p.x-A.origin.x)*j.n.x+(j.p.y-A.origin.y)*j.n.y+(j.p.z-A.origin.z)*j.n.z)/z;return y<0?null:_.set(A.origin.x+A.direction.x*y,A.origin.y+A.direction.y*y,A.origin.z+A.direction.z*y)}function Be(A){let _=Ce(A);return c.pick(_.origin.x,_.origin.y,_.origin.z,_.direction.x,_.direction.y,_.direction.z)}function d(A){let _=Ce(A);for(let z=.05;z<30;z+=.02){let y=_.origin.x+_.direction.x*z,x=_.origin.y+_.direction.y*z,E=_.origin.z+_.direction.z*z;if(x<=Ye(y,E)+.02)return new Ue(y,x,E)}return null}function O(){oe=0,ue||(ue=!0,l?.())}function J(A,_="user"){let z=D;B=(A+f.length)%f.length,D=!1,V=0,se=!0,ne="hero",z&&F==="free"&&(k.r=Math.min(k.r,1.5)),s?.(B,_)}function ie(){let A=f[B],_=A.sp,z=A.frameAt(_.headLen*_.radius*.45/_.length),y=c.headOf(B),x=Math.hypot(y.x,y.z)||1,E=(z.sd[0]*y.x+z.sd[2]*y.z)/x>=0?1:-1,P=z.sd[0]*E*.8+z.dr[0]*.75-z.t[0]*.2,C=z.sd[1]*E*.8+z.dr[1]*.75-z.t[1]*.2,H=z.sd[2]*E*.8+z.dr[2]*.75-z.t[2]*.2;C=Math.max(C,.4);let R=Math.hypot(P,C,H)||1;return{theta:Math.atan2(H/R,P/R),phi:Math.acos(C/R)}}function le(){let A=(B+1)%f.length,_=-1e9;for(let z=0;z<f.length;z++){if(z===B)continue;let y=c.headOf(z),x=0;for(let P=0;P<c.total;P++){if(c.owner[P]===z)continue;let C=c.pos[P*3]-y.x,H=c.pos[P*3+2]-y.z;C*C+H*H<.03&&c.pos[P*3+1]>y.y+.02&&x++}let E=y.y*2+Math.hypot(y.x,y.z)*.4-x*.6+Math.random()*.3+(z===(B+1)%f.length?.15:0);E>_&&(_=E,A=z)}return A}function Ae(A){if(o.setPointerCapture?.(A.pointerId),he.set(A.pointerId,{x:A.clientX,y:A.clientY}),O(),he.size===2){ge?.kind==="grab"&&(c.endGrab(),r?.(-1));let[z,y]=[...he.values()];ye=Math.hypot(z.x-y.x,z.y-y.y),L=k.r,ge={kind:"pinch"};return}let _=Be(A);_?(F="free",j.n.copy(h()).times(-1),j.p.set(_.x,_.y,_.z),c.startGrab(_.snake,_.node,_.x,_.y,_.z),ge={kind:"grab",x:A.clientX,y:A.clientY,t:performance.now(),moved:0,snake:_.snake,point:_},r?.(_.snake)):ge={kind:"orbit",x:A.clientX,y:A.clientY,t:performance.now(),moved:0}}function T(A){let _=he.get(A.pointerId);if(A.pointerType==="mouse"&&!ge){let x=d(A);x&&c.setPointer(!0,x.x,x.y,x.z)}if(!_)return;let z=A.clientX-_.x,y=A.clientY-_.y;if(_.x=A.clientX,_.y=A.clientY,!!ge){if(O(),ge.kind==="pinch"&&he.size>=2){let[x,E]=[...he.values()],P=Math.hypot(x.x-E.x,x.y-E.y);k.r=Qt(L*(ye/Math.max(P,1)),.75,8),F="free";return}if(ge.moved+=Math.abs(z)+Math.abs(y),ge.kind==="grab"){let x=Ce(A);if(be(x,ee)){let E=Ye(ee.x,ee.z)+.05;c.moveGrab(ee.x,Math.max(ee.y,E),ee.z),c.setPointer(!0,ee.x,ee.y,ee.z)}}else if(ge.kind==="orbit"&&ge.moved>4){F="free",D||(se=!1),k.theta-=z*.0062,k.phi=Qt(k.phi-y*.0048,.28,1.38);let x=d(A);x&&c.setPointer(!0,x.x,x.y,x.z)}}}function ae(A){if(he.delete(A.pointerId),!ge)return;let _=performance.now()-(ge.t??0)<320&&(ge.moved??0)<8;if(ge.kind==="grab")c.endGrab(),r?.(-1),_&&(F="free",J(ge.snake,"tap"));else if(ge.kind==="orbit"&&_){let z=d(A);z&&!D&&(b.copy(z),ne="point",se=!1,F="free")}he.size===0&&(ge=null,A.pointerType!=="mouse"&&c.setPointer(!1))}function xe(A){A.preventDefault(),O(),F="free",k.r=Qt(k.r*Math.exp(A.deltaY*.0012),.75,8)}function fe(){ge||c.setPointer(!1)}o.style.touchAction="none",o.addEventListener("pointerdown",Ae),o.addEventListener("pointermove",T),o.addEventListener("pointerup",ae),o.addEventListener("pointercancel",ae),o.addEventListener("pointerleave",fe),o.addEventListener("wheel",xe,{passive:!1});let Te=new Ue,a=new Ue,m=()=>o.clientHeight>o.clientWidth*1.15,u=0,g=!0,I=!1;function N(A){let _=p.x,z=p.y,y=p.z,x=A.x-_,E=A.y-z,P=A.z-y,C=x*x+E*E+P*P;if(C<1e-6)return!1;for(let H=0;H<c.total;H++){if(c.owner[H]===B&&c.index[H]<14)continue;let R=c.pos[H*3]-_,K=c.pos[H*3+1]-z,te=c.pos[H*3+2]-y,G=(R*x+K*E+te*P)/C;if(G<=.04||G>=.9)continue;let w=R-x*G,q=K-E*G,Q=te-P*G,U=c.rad[H]*.9;if(w*w+q*q+Q*Q<U*U)return!0}return!1}function pe(A,_){oe+=A,F==="free"&&$&&oe>16&&!ge&&(F="cinematic",D||(se=!0,ne="hero"));let z=o.clientWidth/Math.max(1,o.clientHeight),y=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(z,.2))*180/Math.PI);if(Math.abs(t.fov-y)>.05&&t.perspective(y),ve(A),F==="cinematic"&&D)V+=A,V>(re===0?10:7)&&(re=1,J(le(),"auto")),k.theta+=A*.09,k.r=ce(),k.phi=.84+.05*Math.sin(_*.11);else if(F==="cinematic"){V+=A,V>11&&(++re%4===0?ke("auto"):J(le(),"auto"));let G=ie(),w=.3*Math.sin(_*.05+B),q=G.theta+w-k.theta;q=Math.atan2(Math.sin(q),Math.cos(q)),k.theta+=q*Math.min(1,A*.5),k.r=1.05+.25*Math.sin(_*.13),k.phi=Math.min(1.2,Math.max(.55,G.phi))+.08*Math.sin(_*.09)}let x=f[B].headPoint();if(g&&D)S.set(de.x,de.y,de.z),M.copy(S),v.r=k.r=ce(),v.phi=k.phi=.84,v.theta=k.theta=.9;else if(g){S.copy(x),M.copy(x);let G=ie();k.theta=v.theta=G.theta,v.r=k.r=1.15,v.phi=k.phi=Math.min(1.2,Math.max(.55,G.phi))}D?M.set(de.x,de.y,de.z):se&&F==="free"&&v.r>2.2?M.set(0,.3,0).lerp(x,Qt((3.2-v.r)/1,0,1)):se?M.copy(x):F==="free"&&ne==="point"?M.lerp(b,Math.min(1,A*.8)):M.copy(S);let E=I?1:1-Math.exp(-A*(F==="cinematic"?1.4:2.6)),P=I?1:1-Math.exp(-A*2.2);if(I&&!D&&F==="cinematic"){let G=ie();k.theta=G.theta,k.phi=Math.min(1.2,Math.max(.55,G.phi)),k.r=1.15}if(S.lerp(M,E),v.r+=(k.r-v.r)*P,v.phi+=(k.phi-v.phi)*P,v.theta+=(k.theta-v.theta)*P,g&&D&&(X=v.r,g=!1),g){for(let G=0;G<14;G++){let w=Math.max(.22,v.phi+u);if(p.set(S.x+v.r*Math.sin(w)*Math.cos(v.theta),S.y+v.r*Math.cos(w),S.z+v.r*Math.sin(w)*Math.sin(v.theta)),!N(x))break;u=Math.max(-.62,u-.05)}X=p.distanceTo(x),g=!1}if(D)u+=(0-u)*Math.min(1,A*2);else if(F==="cinematic"||se&&!ge){let G=N(x);u+=G?-A*(F==="cinematic"?.55:.3):A*.12,u=Math.max(-.62,Math.min(0,u))}else u+=(0-u)*Math.min(1,A);let C=Math.max(.22,v.phi+u);p.set(S.x+v.r*Math.sin(C)*Math.cos(v.theta),S.y+v.r*Math.cos(C),S.z+v.r*Math.sin(C)*Math.sin(v.theta));let H=Ye(p.x,p.z)+(F==="cinematic"?.32:.12);p.y<H&&(p.y=H);for(let G=0;G<2;G++)for(let w=0;w<c.total;w++){let q=p.x-c.pos[w*3],Q=p.y-c.pos[w*3+1],U=p.z-c.pos[w*3+2],Z=c.rad[w]+t.near*2+.05,me=q*q+Q*Q+U*U;if(me>=Z*Z||me<1e-10)continue;let we=Math.sqrt(me),Me=(Z-we)/we;p.x+=q*Me,p.y+=Q*Me,p.z+=U*Me}let R=D?v.r*(m()?.075:0):v.r*(m()?.1:.08);t.place([p.x,p.y,p.z],[S.x,S.y-R,S.z]),i&&(i.density=.23/Math.max(1,p.distanceTo(S)));let K=b;if(ne==="knot")K=a.set(de.x,de.y,de.z);else if(ne==="hero"){K=a.copy(p).sub(x);let G=K.length()||1;K.times(Math.min(G*.5,f[B].sp.radius*.45)/G).add(x)}let te=Te.copy(K).sub(p).dot(h());X+=(Math.max(.15,te)-X)*(1-Math.exp(-A*3.2)),I&&(X=Math.max(.15,te)),n&&(n.uniforms.uFocus.value=X),I=!1}function Y(){o.removeEventListener("pointerdown",Ae),o.removeEventListener("pointermove",T),o.removeEventListener("pointerup",ae),o.removeEventListener("pointercancel",ae),o.removeEventListener("pointerleave",fe),o.removeEventListener("wheel",xe)}return{update:pe,dispose:Y,setHero:J,setOverview:ke,pickVisible:()=>le(),cut(){I=!0},get hero(){return D?-1:B},get overview(){return D},get mode(){return F},get focus(){return X},setCinematic(A){$=A,F=A?"cinematic":"free",A&&!D&&(se=!0,ne="hero")},nudge(A){let _=f.length,z=D?-1:B,y=((z+1+A)%(_+1)+(_+1))%(_+1)-1;y<0?ke("user"):(J(y,"user"),F==="free"&&(se=!0))},get lens(){return n},set lens(A){n=A}}}function go(){let e=null,t=null,o=null,i=null,n=!1,s=null;function r(){let p=e.sampleRate*2,h=e.createBuffer(1,p,e.sampleRate),S=h.getChannelData(0),M=0;for(let b=0;b<p;b++){let v=Math.random()*2-1;M=.97*M+.03*v,S[b]=M*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return h}function l(){if(e)return;let p=globalThis.AudioContext||globalThis.webkitAudioContext;if(!p)return;e=new p,t=e.createGain(),t.gain.value=n?0:.8,t.connect(e.destination),s=r();let h=e.createBufferSource();h.buffer=s,h.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,o=e.createGain(),o.gain.value=0,h.connect(i).connect(o).connect(t),h.start();let S=e.createBufferSource();S.buffer=s,S.loop=!0,S.playbackRate.value=.5;let M=e.createBiquadFilter();M.type="lowpass",M.frequency.value=160;let b=e.createGain();b.gain.value=.05,S.connect(M).connect(b).connect(t),S.start()}function c(p){if(!e||!o)return;let h=e.currentTime;o.gain.setTargetAtTime(.015+p*.16,h,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,h,.3)}function f(){if(!e||n)return;let p=e.currentTime,h=e.createBufferSource();h.buffer=s,h.playbackRate.value=1.6;let S=e.createBiquadFilter();S.type="highpass",S.frequency.value=3500;let M=e.createBiquadFilter();M.type="peaking",M.frequency.value=6e3,M.gain.value=8;let b=e.createGain();b.gain.setValueAtTime(0,p),b.gain.linearRampToValueAtTime(.35,p+.06),b.gain.exponentialRampToValueAtTime(.001,p+.9),h.connect(S).connect(M).connect(b).connect(t),h.start(p,Math.random()),h.stop(p+1)}return{start:l,update:c,hiss:f,resume(){e?.resume?.()},setMuted(p){n=p,t&&t.gain.setTargetAtTime(p?0:.8,e.currentTime,.05)},get started(){return!!e}}}var rt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],vo={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function Ao(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function yo(e,t={}){globalThis.clarity={aiDiscover:Zt,getAIAuditLog:zn,clock:ot,game:()=>Zt().find(o=>o.component===e)??null,...t}}function xo(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let t=new URLSearchParams(location.search).get("q");if(t==="high"||t==="low")return t}catch{}return"high"}function bo(e){let t=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?t?1.5:1.75:t?1.25:1.5}function wo(){try{return window.top===window.self}catch{return!1}}function _o({children:e}={}){return bt(()=>{let t=Fe(xo()),o=Fe(wo()),i=Fe(-1),n=Fe(!0),s=Fe(!1),r=Fe(0),l=Fe(!0),c=Fe(-1),f=Fe(!0),p=Fe(!1),h=Fe([]),S=Fe(0),M=Fe(Ao()),b=Fe(!0),v=$e(()=>vo.en),k=$e(()=>i.get()<0?v.get().knot:rt[i.get()].en.name),F=$e(()=>i.get()<0?v.get().knotSub:rt[i.get()].latin),B=$e(()=>i.get()<0?v.get().knotFact:rt[i.get()].en.fact),V=$e(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),oe=$e(()=>c.get()>=0?rt[c.get()].en.name:""),se=$e(()=>[{k:-1,id:"knot",name:v.get().knot,on:i.get()<0}].concat(rt.map((W,_e)=>({k:_e,id:W.id,name:W.en.name,on:_e===i.get()})))),D=ho({species:rt,quality:t.get(),warmSeconds:t.get()==="high"?9:7}),re=po({quality:t.get(),nest:D}),de=go(),ve=null,ce=null,ke=0,X=0,ne=0;function $(W){ce&&(W<0?ce.setOverview("user"):ce.setHero(W,"user"))}function ue(W){ce&&ce.nudge(W)}function he(){b.set(!b.get()),X=0}function ge(){n.set(!n.get()),ce&&ce.setCinematic(n.get())}function ye(){l.set(!l.get()),de.setMuted(!l.get()),l.get()&&(de.start(),de.resume())}function L(W){if(W!==t.get()){try{let _e=new URL(location.href);_e.searchParams.delete("q"),_e.hash=W,history.replaceState(null,"",_e.toString())}catch{}location.reload()}}function j(){if(!ve)return;let W=document.createElement("a");W.href=ve.screenshot("image/png"),W.download="serpentine-"+(i.get()<0?"knot":rt[i.get()].id)+".png",W.click()}function ee(W){ve=W,ce=mo({nest:D,camera:W.camera,canvas:W.canvas,fog:D.world.fog,lens:W.effects,onHero:_e=>{i.set(_e),b.set(!0),X=0},onGrab:_e=>{c.set(_e),_e>=0&&de.hiss()},onFirstTouch:()=>{f.set(!1),l.get()&&(de.start(),de.resume())}})}function Se(W){if(!D.warm){r.set(Math.round(D.warmSlice(14)*100));return}!s.get()&&ce&&(h.set(D.snapshot()),s.set(!0)),D.update(W,ot.elapsed),ce&&ce.update(W,ot.elapsed),de.update(D.activity),X=X+W,b.get()&&X>7&&b.set(!1),ke=ke+W,ke>.5&&(ke=0,h.set(D.snapshot()),S.set(ce?Math.round(ce.focus*100)/100:0))}function Ce(W){if(!ce)return;if(W==="knot"||W==="all"||W===-1){ce.setOverview("agent");return}let _e=rt.findIndex(Re=>Re.id===W||Re.en.name===W);_e>=0&&ce.setHero(_e,"agent")}let be=gn({object:D.root}),Be=yn({class:"serp-scene",dpr:$e(()=>bo(t.get())),camera:{fov:30,near:.05,far:40},effects:re,onCreated:W=>ee(W),children:{default:[be]}}),d=ze(()=>v.get().title),O=document.createElement("b");O.appendChild(d);let J=ze(()=>v.get().tagline),ie=document.createElement("i");ie.appendChild(J);let le=document.createTextNode("Clarity.js · its own renderer"),Ae=document.createElement("span");Ae.appendChild(le);let T=document.createElement("div");T.className="serp-plate",T.appendChild(O),T.appendChild(ie),T.appendChild(Ae);let ae=ze(()=>l.get()?"🔊":"🔇"),xe=document.createElement("button");xe.className="serp-chip",xe.addEventListener("click",W=>{ye()}),Le(()=>{Ct(xe,"aria-label",v.get().sound)}),xe.appendChild(ae);let fe=Tt(()=>o.get(),()=>{let W=document.createTextNode("📷"),_e=document.createElement("button");return _e.className="serp-chip",_e.setAttribute("data-testid","photo"),_e.addEventListener("click",Re=>{j()}),Le(()=>{Ct(_e,"aria-label",v.get().photo)}),_e.appendChild(W),xt(_e)}),Te=document.createTextNode("?"),a=document.createElement("button");a.className="serp-chip",a.addEventListener("click",W=>{p.set(!p.get())}),a.appendChild(Te);let m=document.createElement("div");m.className="serp-top",m.appendChild(xe),m.appendChild(fe),m.appendChild(a);let u=Tt(()=>p.get(),()=>{let W=ze(()=>v.get().about),_e=document.createElement("p");_e.appendChild(W);let Re=ze(()=>v.get().quality),it=document.createElement("span");it.appendChild(Re);let Wt=ze(()=>v.get().high),At=document.createElement("button");Le(()=>lt(At,t.get()==="high"?"on":"")),At.addEventListener("click",Mt=>{L("high")}),At.appendChild(Wt);let Vt=ze(()=>v.get().low),dt=document.createElement("button");Le(()=>lt(dt,t.get()==="low"?"on":"")),dt.addEventListener("click",Mt=>{L("low")}),dt.appendChild(Vt);let at=document.createElement("div");at.className="serp-seg",at.appendChild(it),at.appendChild(At),at.appendChild(dt);let ht=document.createElement("div");return ht.className="serp-about",ht.appendChild(_e),ht.appendChild(at),xt(ht)}),g=ze(()=>V.get()),I=document.createElement("div");I.className="serp-card-k",I.appendChild(g);let N=ze(()=>k.get()),pe=document.createElement("h2");pe.appendChild(N);let Y=ze(()=>F.get()),A=document.createElement("em");A.appendChild(Y);let _=ze(()=>B.get()),z=document.createElement("p");z.appendChild(_);let y=Un(()=>se.get(),W=>W?.id,(W,_e)=>{let Re=document.createElement("button");return Le(()=>lt(Re,"serp-dot d-"+W.get().id+(W.get().on?" on":""))),Le(()=>{Ct(Re,"title",W.get().name)}),Le(()=>{Ct(Re,"aria-label",W.get().name)}),Re.addEventListener("click",it=>{it.stopPropagation(),$(W.get().k)}),xt(Re)},se),x=document.createElement("div");x.className="serp-dots",x.appendChild(y);let E=document.createElement("div");Le(()=>lt(E,"serp-card"+(b.get()?"":" collapsed"))),E.setAttribute("data-testid","species-card"),E.addEventListener("click",W=>{he()}),E.appendChild(I),E.appendChild(pe),E.appendChild(A),E.appendChild(z),E.appendChild(x);let P=document.createTextNode("‹"),C=document.createElement("button");C.className="serp-chip",C.addEventListener("click",W=>{ue(-1)}),C.setAttribute("aria-label","previous"),C.appendChild(P);let H=ze(()=>n.get()?"● "+v.get().cinematic:"○ "+v.get().free),R=document.createElement("button");Le(()=>lt(R,"serp-chip wide"+(n.get()?" on":""))),R.setAttribute("data-testid","cinematic"),R.addEventListener("click",W=>{ge()}),R.appendChild(H);let K=document.createTextNode("›"),te=document.createElement("button");te.className="serp-chip",te.addEventListener("click",W=>{ue(1)}),te.setAttribute("aria-label","next"),te.appendChild(K);let G=document.createElement("div");G.className="serp-nav",G.appendChild(C),G.appendChild(R),G.appendChild(te);let w=Tt(()=>c.get()>=0,()=>{let W=document.createTextNode("✋ "),_e=ze(()=>oe.get()),Re=document.createElement("div");return Re.className="serp-held",Re.appendChild(W),Re.appendChild(_e),xt(Re)}),q=Tt(()=>f.get()&&s.get(),()=>{let W=ze(()=>M.get()?v.get().hintTouch:v.get().hint),_e=document.createElement("div");return _e.className="serp-hint",_e.appendChild(W),xt(_e)}),Q=ze(()=>v.get().title),U=document.createElement("div");U.className="serp-loading-word",U.appendChild(Q);let Z=document.createElement("i");Le(()=>Gn(Z,`width:${r.get()}%`));let me=document.createElement("div");me.className="serp-bar",me.appendChild(Z);let we=ze(()=>v.get().loading),Me=document.createTextNode(" · "),We=ze(()=>r.get()),Qe=document.createTextNode("%"),He=document.createElement("div");He.className="serp-loading-label",He.appendChild(we),He.appendChild(Me),He.appendChild(We),He.appendChild(Qe);let Xe=document.createElement("div");Le(()=>lt(Xe,"serp-loading"+(s.get()?" gone":""))),Xe.appendChild(U),Xe.appendChild(me),Xe.appendChild(He);let Ge=document.createElement("div");return Le(()=>lt(Ge,"serp"+(s.get()?" is-ready":"")+(c.get()>=0?" is-holding":""))),Ge.appendChild(Be),Ge.appendChild(T),Ge.appendChild(m),Ge.appendChild(u),Ge.appendChild(E),Ge.appendChild(G),Ge.appendChild(w),Ge.appendChild(q),Ge.appendChild(Xe),Jt(()=>{yo("Serpentine",{nest:D,sim:D.sim,rig:()=>ce,scene:()=>ve}),dn(W=>Se(W))}),Ge.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{let W=et(i.get());return tt({type:"read",component:"Serpentine",field:"hero",value:W}),W},snakes:()=>{let W=et(h.get());return tt({type:"read",component:"Serpentine",field:"snakes",value:W}),W},held:()=>{let W=et(c.get());return tt({type:"read",component:"Serpentine",field:"held",value:W}),W},cinematic:()=>{let W=et(n.get());return tt({type:"read",component:"Serpentine",field:"cinematic",value:W}),W}},snapshot:()=>{let W={hero:et(i.get()),snakes:et(h.get()),held:et(c.get()),cinematic:et(n.get())};return tt({type:"snapshot",component:"Serpentine",value:W}),W},read(W){if(Object.prototype.hasOwnProperty.call(this.readable,W))return this.readable[W]();Dn("Serpentine",W,"read")},actionable:{focus:(...W)=>(tt({type:"act",component:"Serpentine",action:"focus",args:W}),Ln(()=>Ce(...W)))},act(W,..._e){if(Object.prototype.hasOwnProperty.call(this.actionable,W))return this.actionable[W](..._e);throw tt({type:"unknown_action",component:"Serpentine",action:W}),new Error("[Clarity AI] Unknown action '"+W+"' on Serpentine. Declared: focus")},params:{focus:["id"]},batch(W){return W(this)},forbidden:[]},Ge},"Serpentine")}/[?&]gpu\b/.test(location.search)&&vn(An);Nn(_o,document.getElementById("app"));
