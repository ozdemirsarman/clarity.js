var Je=null,Pe=null,Dt=0,qt=!1,xo=1,At=new Set,st=class{constructor(n=Pe){this.id=xo++,this.parent=n,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=n?n.ctx:null,this.onError=null,n&&(n.children??(n.children=new Set)).add(this)}disposeChildren(){if(this.children){let n=[...this.children];this.children=null;for(let o=n.length-1;o>=0;o--)n[o].dispose()}if(this.disposers){let n=this.disposers;this.disposers=null;for(let o=n.length-1;o>=0;o--)try{n[o]()}catch(i){console.error("[Clarity cleanup]",i)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function ct(e,n,o){let i=Pe,t=Je;Pe=e,Je=n;try{return o()}finally{Pe=i,Je=t}}function bo(e,n){for(let o=n;o;o=o.parent)if(typeof o.onError=="function"){o.onError(e);return}throw e}function Mn(e){Je&&!Je.disposed&&(e._subscribers.add(Je),Je._deps.add(e))}function En(e){for(let n of[...e._subscribers])n._mark()}function Sn(){if(Dt>0||qt)return;qt=!0;let e=null,n=0;try{for(;At.size>0;){if(++n>1e5)throw At.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let o=[...At].sort((i,t)=>i.id-t.id);At.clear();for(let i of o)if(!i.disposed)try{i._run()}catch(t){e??(e=t)}}}finally{qt=!1}if(e)throw e}function Ot(e){for(let n of e._deps)n._subscribers.delete(e);e._deps.clear()}function Fe(e){let n=e,o=new Set,i=()=>{o.size&&(En(t),Sn())},t={get(){return Mn(t),n},set(s){return Object.is(n,s)||(n=s,i()),s},notify(){Bt++,i()},_notifyQuiet:i,update(s){return t.set(s(n))},peek(){return n},subscribe(s){let r=!0;return Le(()=>{let c=t.get();if(r){r=!1;return}_t(()=>s(c))})},_type:"signal",_subscribers:o};return t}function Le(e){let n=new st(Pe);n._type="effect",n._fn=e,n._deps=new Set,n._cleanup=null,n._mark=()=>{n.disposed||At.add(n)},n._run=()=>{if(!n.disposed){if(n.disposeChildren(),n._cleanup){let t=n._cleanup;n._cleanup=null;try{t()}catch(s){console.error("[Clarity effect cleanup]",s)}}Ot(n);try{let t=ct(n,n,e);typeof t=="function"&&(n._cleanup=t)}catch(t){bo(t,n.parent)}}};let o=n.dispose.bind(n);n.dispose=()=>{if(!n.disposed&&(o(),At.delete(n),Ot(n),n._cleanup)){let t=n._cleanup;n._cleanup=null;try{t()}catch(s){console.error("[Clarity effect cleanup]",s)}}},n._run();let i=()=>n.dispose();return i._effect=n,i}function $e(e){let n,i={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){i._dirty||(i._dirty=!0,En(i))},get(){return Mn(i),i._dirty&&(Ot(i),n=ct(Pe,i,e),i._dirty=!1),n},peek(){return i._dirty&&(Ot(i),n=ct(Pe,i,e),i._dirty=!1),n}};return i}function Yt(e){Dt++;try{return e()}finally{Dt--,Dt===0&&Sn()}}function _t(e){let n=Je;Je=null;try{return e()}finally{Je=n}}function It(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var Bt=0;function Tn(){return Pe}function Mt(e){return Pe&&(Pe.disposers??(Pe.disposers=[])).push(e),e}function Xt(e){Pe&&(Pe.mounts??(Pe.mounts=[])).push(e)}function Et(e){if(!e||e.disposed)return;if(e.children)for(let o of[...e.children])Et(o);if(e.mounted)return;e.mounted=!0;let n=e.mounts;if(e.mounts=null,!!n)for(let o of n)try{let i=ct(e,null,o);typeof i=="function"&&(e.disposers??(e.disposers=[])).push(i)}catch(i){console.error("[Clarity onMount]",i)}}var ht=new Set;function Jt(){return[...ht].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function kn(e,n,o={}){if(!n)throw new Error("[Clarity] mount: container element not found");n.innerHTML="";let i=new st(null),t;try{t=ct(i,null,()=>e(o))}catch(c){throw i.dispose(),c}if(!Ln(t))return i.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let s=t.nodeType===11?[...t.childNodes]:[t];n.appendChild(t);for(let c of s)c.__clarity_ai__&&ht.add(c);Et(i);for(let c of s)wo(c);let r=!1;return function(){if(!r){r=!0,i.dispose();for(let l of s)ht.delete(l),_o(l),l.parentNode&&l.parentNode.removeChild(l)}}}function wo(e){if(!e)return;let n=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of n)if(o.__clarity_ai__&&ht.add(o),typeof o.__clarity_mount__=="function"&&!o.__clarity_mounted__){o.__clarity_mounted__=!0;try{o.__clarity_mount__()}catch(i){console.error("[Clarity onMount]",i)}}}function _o(e){if(!e)return;let n=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of n)if(typeof o.__clarity_cleanup__=="function"&&!o.__clarity_cleaned__){o.__clarity_cleaned__=!0,ht.delete(o);try{o.__clarity_cleanup__()}catch(i){console.error("[Clarity onCleanup]",i)}}}var Mo=new Set(["href","src","action","formaction","poster","background","cite","longdesc","usemap","xlink:href","ping"]),Eo=/^(javascript|vbscript|data):/i,So=/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;function To(e,n){if(n==null||typeof n=="boolean"||!Mo.has(String(e).toLowerCase()))return n;let o=String(n).replace(/[\u0000-\u0020]+/g,"");return Eo.test(o)&&!So.test(o)?(typeof console<"u"&&console.warn(`[Clarity security] blocked dangerous URL in "${e}" attribute`),""):n}var bn=null;function Cn(e){bn?bn._mounts.push(e):Pe?Xt(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Nn=[],ko=new Set,Kt=!1;function et(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(wn):Object.fromEntries(Object.entries(e).map(([n,o])=>[n,wn(o)])))}catch{return Object.freeze(e)}}function wn(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function tt(e){let n=Object.freeze({...e,timestamp:Date.now()});return Nn.push(n),ko.forEach(o=>{try{o(n)}catch{}}),n}function Pn(e){return Yt(()=>{let n=Kt;Kt=!0;try{return e()}finally{Kt=n}})}function Rn(){return[...Nn]}var Vt=class extends Error{constructor(n,o={}){super(n),this.name="ClarityAIForbiddenError",this.component=o.component,this.field=o.field,this.kind=o.kind}};function Fn(e,n,o="access"){throw tt({type:"forbidden_"+o,component:e,field:n}),new Vt(`[Clarity AI] Forbidden: an agent attempted to ${o} '${n}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:n,kind:o})}var Co="http://www.w3.org/2000/svg",_n="http://www.w3.org/1999/xlink";function Ln(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function pt(e){if(e==null||e===!1||e===!0)return null;if(Ln(e))return e;if(Array.isArray(e)){let n=document.createDocumentFragment();for(let o of e.flat(1/0)){let i=pt(o);i&&n.appendChild(i)}return n}return document.createTextNode(String(e))}function yt(...e){if(e.length===1)return e[0]??null;let n=document.createDocumentFragment();for(let o of e)o&&n.appendChild(o);return n}function zn(e){let n=document.createComment(e),o=document.createComment("/"+e),i=document.createDocumentFragment();return i.appendChild(n),i.appendChild(o),{start:n,end:o,frag:i}}function No(e,n){let o=n.parentNode;if(!o)return;let i=e.nextSibling;for(;i&&i!==n;){let t=i.nextSibling;o.removeChild(i),i=t}}function Po(e,n){e&&n.parentNode&&n.parentNode.insertBefore(e,n)}function Dn(e){return!!(e&&e.isConnected)}function xt(e,n){let o=new st(Pe);o.name=n;let i=ct(o,null,e);return i&&typeof i=="object"&&i.nodeType===1&&(i.__clarity_owner__=o,i.__clarity_cleanup__=()=>o.dispose(),i.__clarity_mount__=()=>Et(o),i.__clarity_ai__&&((o.mounts??(o.mounts=[])).unshift(()=>{ht.add(i)}),(o.disposers??(o.disposers=[])).push(()=>{ht.delete(i)}))),i}function Ro(e,n,o="clarity:block"){let{start:i,end:t,frag:s}=zn(o),r=Pe,c=null,l,d=!0;return Le(()=>{let p=e();!d&&Object.is(p,l)||(d=!1,l=p,_t(()=>{c&&(c.dispose(),c=null),No(i,t),c=new st(r);let h=pt(ct(c,null,()=>n(p)));Po(h,t),Dn(t)&&Et(c)}))}),s}function St(e,n,o){return Ro(()=>!!e(),i=>i?n():o?o():null,"clarity:when")}function Bn(e,n,o,i){let{start:t,end:s,frag:r}=zn("clarity:list"),c=new st(Pe),l=[],d=new Map,p=Bt,h=g=>g.start??g.node,T=(g,C)=>{let R=s.parentNode;if(!R)return;if(!g.start){R.insertBefore(g.node,C);return}let z=g.start;for(;z;){let V=z.nextSibling;if(R.insertBefore(z,C),z===g.end)break;z=V}},E=g=>{g.owner.dispose();let C=s.parentNode;if(!g.start){g.node?.parentNode?.removeChild(g.node);return}let R=g.start;for(;R;){let z=R.nextSibling;if(R.parentNode?.removeChild(R),R===g.end)break;R=z}},b=(g,C,R)=>{let z={key:R,item:Fe(g),index:Fe(C),owner:new st(c),pos:-1};i&&i._type==="signal"&&(z.item._source=i);let V=pt(ct(z.owner,null,()=>o(z.item,z.index)));if(V||(V=document.createTextNode("")),V.nodeType===11){z.start=document.createComment("row"),z.end=document.createComment("/row");let oe=document.createDocumentFragment();oe.appendChild(z.start),oe.appendChild(V),oe.appendChild(z.end),z.frag=oe}else z.node=V;return z};return Le(()=>{let g=e();g==null?g=[]:Array.isArray(g)||(g=typeof g[Symbol.iterator]=="function"?Array.from(g):[]),_t(()=>{l.forEach((L,re)=>{L.pos=re});let C=p!==Bt,R=new Array(g.length),z=[];for(let L=0;L<g.length;L++){let re=g[L],ue=n?n(re,L):re,ve=d.get(ue),te=ve&&ve.length?ve.shift():null;te?(C&&Object.is(te.item.peek(),re)?te.item._notifyQuiet():te.item.set(re),te.index.set(L)):(te=b(re,L,ue),z.push(te)),R[L]=te}for(let L of d.values())for(let re of L)E(re);let V=R.map(L=>L.pos>=0&&!z.includes(L)?L.pos:-1),oe=Fo(V),ie=s;for(let L=R.length-1;L>=0;L--){let re=R[L];re.frag?(s.parentNode?.insertBefore(re.frag,ie),re.frag=null):oe[L]||T(re,ie),ie=h(re)}l=R,p=Bt,d=new Map;for(let L of l){let re=d.get(L.key);re?re.push(L):d.set(L.key,[L])}if(z.length&&Dn(s))for(let L of z)Et(L.owner)})}),r}function Fo(e){let n=e.length,o=new Array(n).fill(!1),i=[],t=new Array(n).fill(-1);for(let r=0;r<n;r++){let c=e[r];if(c<0)continue;let l=0,d=i.length;for(;l<d;){let p=l+d>>1;e[i[p]]<c?l=p+1:d=p}l>0&&(t[r]=i[l-1]),i[l]=r}let s=i.length?i[i.length-1]:-1;for(;s>=0;)o[s]=!0,s=t[s];return o}function ze(e){if(typeof e!="function")return pt(e)??document.createTextNode("");let n=null,o=null,i=s=>{if(!o){o=s;return}let r=o[0],c=r.parentNode;if(c){let l=new Set(s);for(let d of s)c.insertBefore(d,r);for(let d of o)!l.has(d)&&d.parentNode===c&&c.removeChild(d)}o=s};if(Le(()=>{let s=e();if(s==null||typeof s!="object"){let l=s==null?"":String(s);if(n&&o&&o.length===1&&o[0]===n){n.data!==l&&(n.data=l);return}n=document.createTextNode(l),i([n]);return}let r=pt(s),c=r?r.nodeType===11?[...r.childNodes]:[r]:[];c.length===0&&(c=[document.createTextNode("")]),n=null,i(c)}),o.length===1)return o[0];let t=document.createDocumentFragment();for(let s of o)t.appendChild(s);return t}function Tt(e,n,o){if(o==null||o===!1){n.startsWith("xlink:")?e.removeAttributeNS?.(_n,n.slice(6)):e.removeAttribute(n);return}let i=o===!0?"":To(n,String(o));n.startsWith("xlink:")&&e.setAttributeNS?e.setAttributeNS(_n,n,i):e.setAttribute(n,i)}function On(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(On).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(n=>e[n]).join(" "):String(e)}function lt(e,n,o){let i=[On(n),o].filter(Boolean).join(" ");e.namespaceURI===Co||typeof e.className!="string"?e.setAttribute("class",i):e.className!==i&&(e.className=i)}function In(e,n){if(n==null||n===!1){e.removeAttribute("style");return}if(typeof n=="string"){e.setAttribute("style",n);return}if(typeof n=="object"){e.style.cssText="";for(let[o,i]of Object.entries(n)){if(i==null||i===!1)continue;let t=o.startsWith("--")?o:o.replace(/[A-Z]/g,s=>"-"+s.toLowerCase());typeof e.style.setProperty=="function"?e.style.setProperty(t,String(i)):e.style[o]=i}}}var Be={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,n,o){let i=Math.sin(o/2);return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=Math.cos(o/2),e},copy(e,n){return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e},multiply(e,n,o){let i=n[0],t=n[1],s=n[2],r=n[3],c=o[0],l=o[1],d=o[2],p=o[3];return e[0]=i*p+r*c+t*d-s*l,e[1]=t*p+r*l+s*c-i*d,e[2]=s*p+r*d+i*l-t*c,e[3]=r*p-i*c-t*l-s*d,e},slerp(e,n,o,i){let t=o[0],s=o[1],r=o[2],c=o[3],l=n[0]*t+n[1]*s+n[2]*r+n[3]*c;l<0&&(l=-l,t=-t,s=-s,r=-r,c=-c);let d=1-i,p=i;if(l<.9995){let C=Math.acos(l),R=Math.sin(C);d=Math.sin((1-i)*C)/R,p=Math.sin(i*C)/R}let h=n[0]*d+t*p,T=n[1]*d+s*p,E=n[2]*d+r*p,b=n[3]*d+c*p,g=Math.hypot(h,T,E,b)||1;return e[0]=h/g,e[1]=T/g,e[2]=E/g,e[3]=b/g,e},look(e,n,o=[0,1,0]){let i=n[0],t=n[1],s=n[2],r=Math.hypot(i,t,s);if(r<1e-9)return e;i/=r,t/=r,s/=r;let c=o[1]*s-o[2]*t,l=o[2]*i-o[0]*s,d=o[0]*t-o[1]*i;r=Math.hypot(c,l,d),r<1e-6&&(c=1,l=0,d=0,r=1),c/=r,l/=r,d/=r;let p=t*d-s*l,h=s*c-i*d,T=i*l-t*c,E=c+h+s;if(E>0){let b=Math.sqrt(E+1)*2;e[3]=b/4,e[0]=(T-t)/b,e[1]=(i-d)/b,e[2]=(l-p)/b}else if(c>h&&c>s){let b=Math.sqrt(1+c-h-s)*2;e[3]=(T-t)/b,e[0]=b/4,e[1]=(p+l)/b,e[2]=(i+d)/b}else if(h>s){let b=Math.sqrt(1+h-c-s)*2;e[3]=(i-d)/b,e[0]=(p+l)/b,e[1]=b/4,e[2]=(t+T)/b}else{let b=Math.sqrt(1+s-c-h)*2;e[3]=(l-p)/b,e[0]=(i+d)/b,e[1]=(t+T)/b,e[2]=b/4}return e},fromEulerYXZ(e,n,o,i){let t=Math.cos(n/2),s=Math.cos(o/2),r=Math.cos(i/2),c=Math.sin(n/2),l=Math.sin(o/2),d=Math.sin(i/2);return e[0]=c*s*r+t*l*d,e[1]=t*l*r-c*s*d,e[2]=t*s*d-c*l*r,e[3]=t*s*r+c*l*d,e}},Se={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,n){return e.set(n),e},multiply(e,n,o){let i=n[0],t=n[1],s=n[2],r=n[3],c=n[4],l=n[5],d=n[6],p=n[7],h=n[8],T=n[9],E=n[10],b=n[11],g=n[12],C=n[13],R=n[14],z=n[15];for(let V=0;V<4;V++){let oe=o[V*4],ie=o[V*4+1],L=o[V*4+2],re=o[V*4+3];e[V*4]=i*oe+c*ie+h*L+g*re,e[V*4+1]=t*oe+l*ie+T*L+C*re,e[V*4+2]=s*oe+d*ie+E*L+R*re,e[V*4+3]=r*oe+p*ie+b*L+z*re}return e},invert(e,n){let o=n[0],i=n[1],t=n[2],s=n[3],r=n[4],c=n[5],l=n[6],d=n[7],p=n[8],h=n[9],T=n[10],E=n[11],b=n[12],g=n[13],C=n[14],R=n[15],z=o*c-i*r,V=o*l-t*r,oe=o*d-s*r,ie=i*l-t*c,L=i*d-s*c,re=t*d-s*l,ue=p*g-h*b,ve=p*C-T*b,te=p*R-E*b,Y=h*C-T*g,D=h*R-E*g,W=T*R-E*C,J=z*W-V*D+oe*Y+ie*te-L*ve+re*ue;return J?(J=1/J,e[0]=(c*W-l*D+d*Y)*J,e[1]=(t*D-i*W-s*Y)*J,e[2]=(g*re-C*L+R*ie)*J,e[3]=(T*L-h*re-E*ie)*J,e[4]=(l*te-r*W-d*ve)*J,e[5]=(o*W-t*te+s*ve)*J,e[6]=(C*oe-b*re-R*V)*J,e[7]=(p*re-T*oe+E*V)*J,e[8]=(r*D-c*te+d*ue)*J,e[9]=(i*te-o*D-s*ue)*J,e[10]=(b*L-g*oe+R*z)*J,e[11]=(h*oe-p*L-E*z)*J,e[12]=(c*ve-r*Y-l*ue)*J,e[13]=(o*Y-i*ve+t*ue)*J,e[14]=(g*V-b*ie-C*z)*J,e[15]=(p*ie-h*V+T*z)*J,e):Se.identity(e)},perspective(e,n,o,i,t){let s=1/Math.tan(n/2),r=1/(i-t);return e.fill(0),e[0]=s/o,e[5]=s,e[10]=(t+i)*r,e[11]=-1,e[14]=2*t*i*r,e},ortho(e,n,o,i,t,s,r){let c=1/(n-o),l=1/(i-t),d=1/(s-r);return e.fill(0),e[0]=-2*c,e[5]=-2*l,e[10]=2*d,e[12]=(n+o)*c,e[13]=(t+i)*l,e[14]=(r+s)*d,e[15]=1,e},compose(e,n,o,i){let t=o[0],s=o[1],r=o[2],c=o[3],l=t+t,d=s+s,p=r+r,h=t*l,T=t*d,E=t*p,b=s*d,g=s*p,C=r*p,R=c*l,z=c*d,V=c*p;return e[0]=(1-(b+C))*i[0],e[1]=(T+V)*i[0],e[2]=(E-z)*i[0],e[3]=0,e[4]=(T-V)*i[1],e[5]=(1-(h+C))*i[1],e[6]=(g+R)*i[1],e[7]=0,e[8]=(E+z)*i[2],e[9]=(g-R)*i[2],e[10]=(1-(h+b))*i[2],e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},lookAt(e,n,o,i=[0,1,0]){let t=n[0]-o[0],s=n[1]-o[1],r=n[2]-o[2],c=Math.hypot(t,s,r)||1;t/=c,s/=c,r/=c;let l=i[1]*r-i[2]*s,d=i[2]*t-i[0]*r,p=i[0]*s-i[1]*t;c=Math.hypot(l,d,p),c<1e-6&&(l=1,d=0,p=0,c=1),l/=c,d/=c,p/=c;let h=s*p-r*d,T=r*l-t*p,E=t*d-s*l;return e[0]=l,e[1]=d,e[2]=p,e[3]=0,e[4]=h,e[5]=T,e[6]=E,e[7]=0,e[8]=t,e[9]=s,e[10]=r,e[11]=0,e[12]=n[0],e[13]=n[1],e[14]=n[2],e[15]=1,e},transformPoint(e,n,o){let i=o[0],t=o[1],s=o[2],r=n[3]*i+n[7]*t+n[11]*s+n[15]||1;return e[0]=(n[0]*i+n[4]*t+n[8]*s+n[12])/r,e[1]=(n[1]*i+n[5]*t+n[9]*s+n[13])/r,e[2]=(n[2]*i+n[6]*t+n[10]*s+n[14])/r,e}};var Un=`#version 300 es
`,Hn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,Zt=0,Qe=class{constructor({attributes:n={},index:o=null,count:i,instances:t,mode:s="triangles"}={}){this.id=++Zt,this.mode=s,this.attributes={};for(let[c,l]of Object.entries(n))this.attributes[c]={size:3,instanced:!1,dynamic:!1,version:1,...l};this.index=o?{data:o,version:1}:null;let r=Object.values(this.attributes).find(c=>!c.instanced);this.count=i??(o?o.length:r?r.data.length/r.size:0),this.instances=t,this._gpu=null}touch(n){return this.attributes[n].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function Ke({vertex:e,fragment:n,uniforms:o={},defines:i={},blend:t=null,depthTest:s=!0,depthWrite:r=!0,cull:c="back",polygonOffset:l=null,colorWrite:d=!0}){return{id:++Zt,vertex:e,fragment:n,uniforms:o,defines:i,blend:t,depthTest:s,depthWrite:r,cull:c,polygonOffset:l,colorWrite:d,_key:null}}var Ze=class{constructor({width:n,height:o=n,depth:i=0,data:t,format:s=i?"r8":"rgba8",filter:r="linear",wrap:c=i?"repeat":"clamp",mipmap:l=!1}){this.width=n,this.height=o,this.depth=i,this.data=t,this.format=s,this.filter=r,this.wrap=c,this.mipmap=l,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},Re=class{constructor(n=null,o=null){this.geometry=n,this.material=o,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.skin=null,this.world=Se.create(),this._local=Se.create(),this._q=Be.create()}add(...n){for(let o of n)o.parent?.remove(o),o.parent=this,this.children.push(o);return this}remove(n){let o=this.children.indexOf(n);return o>=0&&(this.children.splice(o,1),n.parent=null),this}updateWorld(n){Se.compose(this._local,this.position,this.quaternion||Be.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),n?Se.multiply(this.world,n,this._local):this.world.set(this._local);for(let o of this.children)o.updateWorld(this.world)}},nt=class{constructor(){this.projection=Se.create(),this.world=Se.create(),this.view=Se.create(),this.viewProjection=Se.create(),this.inverseProjection=Se.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(n=this.fov,o=this.aspect,i=this.near,t=this.far){return this.fov=n,this.aspect=o,this.near=i,this.far=t,this.isOrtho=!1,Se.perspective(this.projection,n*Math.PI/180,o,i,t),this._sync()}ortho(n,o,i,t,s,r){return this.isOrtho=!0,this.near=s,this.far=r,Se.ortho(this.projection,n,o,i,t,s,r),this._sync()}place(n,o,i){return this.position[0]=n[0],this.position[1]=n[1],this.position[2]=n[2],Se.lookAt(this.world,n,o,i),this._sync()}shift(n,o,i){return this.position[0]+=n,this.position[1]+=o,this.position[2]+=i,this.world[12]+=n,this.world[13]+=o,this.world[14]+=i,this._sync()}_sync(){return Se.invert(this.view,this.world),Se.multiply(this.viewProjection,this.projection,this.view),Se.invert(this.inverseProjection,this.projection),this}project(n,o=[0,0,0]){return Se.transformPoint(o,this.viewProjection,n)}ray(n,o,i=[0,0,0],t=[0,0,0]){let s=Se.invert(jn,this.viewProjection),r=Se.transformPoint(Gn,s,[n,o,-1]),c=Se.transformPoint(Qn,s,[n,o,1]),l=c[0]-r[0],d=c[1]-r[1],p=c[2]-r[2],h=Math.hypot(l,d,p)||1;return i[0]=r[0],i[1]=r[1],i[2]=r[2],t[0]=l/h,t[1]=d/h,t[2]=p/h,{origin:i,direction:t}}toGround(n,o,i=0,t=[0,0,0]){let s=Se.invert(jn,this.viewProjection),r=Se.transformPoint(Gn,s,[n,o,-1]),c=Se.transformPoint(Qn,s,[n,o,1]),l=c[1]-r[1];if(Math.abs(l)<1e-9)return null;let d=(i-r[1])/l;return d<0?null:(t[0]=r[0]+(c[0]-r[0])*d,t[1]=i,t[2]=r[2]+(c[2]-r[2])*d,t)}},jn=Se.create(),Gn=[0,0,0],Qn=[0,0,0],Lo=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function $t(e,{alpha:n=!1,antialias:o=!1,preserveDrawingBuffer:i=!1}={}){let t=e.getContext("webgl2",{alpha:n,antialias:o,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:i,powerPreference:"high-performance"});if(!t)throw new Error("[clarity-gl] WebGL2 is not available");let s=!!(t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float")),r=Lo(t),c=new Map,l={calls:0,triangles:0,programs:0,frames:0},d=null,p=e.width,h=e.height,T=null,E=!1;e.addEventListener("webglcontextlost",u=>{u.preventDefault(),E=!0}),t.pixelStorei(t.UNPACK_ALIGNMENT,1);function b(u,H,se){let Z=t.createShader(u);if(t.shaderSource(Z,H),t.compileShader(Z),!t.getShaderParameter(Z,t.COMPILE_STATUS)){let ce=t.getShaderInfoLog(Z)||"",me=+(ce.match(/ERROR: \d+:(\d+)/)||[])[1],ge=H.split(`
`),ee=me?ge.slice(Math.max(0,me-3),me+2).map((ye,we)=>`${Math.max(1,me-2)+we}: ${ye}`).join(`
`):"";throw t.deleteShader(Z),new Error(`[clarity-gl] ${se} shader did not compile
${ce}
${ee}`)}return Z}function g(u){u._key||(u._key=Object.entries(u.defines).map(([ee,ye])=>`#define ${ee} ${ye}
`).join("")+"\0"+u.vertex+"\0"+u.fragment);let H=c.get(u._key);if(H)return H;let se=Object.entries(u.defines).map(([ee,ye])=>`#define ${ee} ${ye}
`).join(""),Z=b(t.VERTEX_SHADER,Un+se+Hn+u.vertex,"vertex"),ce=b(t.FRAGMENT_SHADER,Un+se+Hn+u.fragment,"fragment"),me=t.createProgram();if(t.attachShader(me,Z),t.attachShader(me,ce),t.linkProgram(me),t.deleteShader(Z),t.deleteShader(ce),!t.getProgramParameter(me,t.LINK_STATUS))throw new Error(`[clarity-gl] program did not link
`+t.getProgramInfoLog(me));H={id:++Zt,handle:me,uniforms:[],attributes:[],builtin:{}};let ge=0;for(let ee=0,ye=t.getProgramParameter(me,t.ACTIVE_UNIFORMS);ee<ye;ee++){let we=t.getActiveUniform(me,ee),Te=we.name.replace(/\[0\]$/,""),_=t.getUniformLocation(me,we.name),Me=we.type,ke,Ce=null;if(Me===t.SAMPLER_2D||Me===t.SAMPLER_2D_SHADOW||Me===t.SAMPLER_3D||Me===t.SAMPLER_CUBE)Ce={unit:ge++,target:Me===t.SAMPLER_3D?t.TEXTURE_3D:Me===t.SAMPLER_CUBE?t.TEXTURE_CUBE_MAP:t.TEXTURE_2D};else if(Me===t.FLOAT)ke=we.size>1?a=>t.uniform1fv(_,a):a=>t.uniform1f(_,a);else if(Me===t.FLOAT_VEC2)ke=a=>t.uniform2fv(_,a);else if(Me===t.FLOAT_VEC3)ke=a=>t.uniform3fv(_,a);else if(Me===t.FLOAT_VEC4)ke=a=>t.uniform4fv(_,a);else if(Me===t.FLOAT_MAT4)ke=a=>t.uniformMatrix4fv(_,!1,a);else if(Me===t.FLOAT_MAT3)ke=a=>t.uniformMatrix3fv(_,!1,a);else if(Me===t.INT||Me===t.BOOL)ke=a=>t.uniform1i(_,a);else if(Me===t.INT_VEC2)ke=a=>t.uniform2iv(_,a);else continue;let je={name:Te,loc:_,set:ke,sampler:Ce};Te==="modelMatrix"||Te==="viewMatrix"||Te==="projectionMatrix"||Te==="cameraPosition"||Te==="tBones"?H.builtin[Te]=je:H.uniforms.push(je)}for(let ee=0,ye=t.getProgramParameter(me,t.ACTIVE_ATTRIBUTES);ee<ye;ee++){let we=t.getActiveAttrib(me,ee);we.name.startsWith("gl_")||H.attributes.push({name:we.name,loc:t.getAttribLocation(me,we.name),columns:we.type===t.FLOAT_MAT4?4:1})}return c.set(u._key,H),l.programs++,H}function C(u){if(u._gpu&&u._gpu.gl===t)return u._gpu;let H=new Map,se=new Map,Z=null,ce=0,me=0;return u._gpu={vaos:se,gl:t,buffer(ge){let ee=u.attributes[ge],ye=H.get(ge);return ye||(ye={handle:t.createBuffer(),version:0},H.set(ge,ye)),ye.version!==ee.version&&(t.bindBuffer(t.ARRAY_BUFFER,ye.handle),ye.version===0||ye.bytes!==ee.data.byteLength?(t.bufferData(t.ARRAY_BUFFER,ee.data,ee.dynamic?t.DYNAMIC_DRAW:t.STATIC_DRAW),ye.bytes=ee.data.byteLength):t.bufferSubData(t.ARRAY_BUFFER,0,ee.data),ye.version=ee.version),ye.handle},index(){return u.index?(Z||(Z=t.createBuffer()),ce!==u.index.version&&(t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,Z),t.bufferData(t.ELEMENT_ARRAY_BUFFER,u.index.data,t.STATIC_DRAW),ce=u.index.version,me=u.index.data instanceof Uint32Array?t.UNSIGNED_INT:t.UNSIGNED_SHORT),me):0},get indexBuf(){return Z},free(){for(let ge of H.values())t.deleteBuffer(ge.handle);for(let ge of se.values())t.deleteVertexArray(ge);Z&&t.deleteBuffer(Z)}}}function R(u,H){let se=C(u),Z=se.vaos.get(H.id),ce=!Z;ce&&(Z=t.createVertexArray(),se.vaos.set(H.id,Z)),t.bindVertexArray(Z);for(let ge of H.attributes){let ee=u.attributes[ge.name];if(!ee){if(ge.columns===4)for(let _=0;_<4;_++)t.vertexAttrib4f(ge.loc+_,_===0?1:0,_===1?1:0,_===2?1:0,_===3?1:0);else{let _=ge.name==="color"||ge.name==="instanceColor"?1:0;t.vertexAttrib4f(ge.loc,_,_,_,ge.name==="skinWeight"?0:1)}continue}let ye=se.buffer(ge.name);if(!ce)continue;t.bindBuffer(t.ARRAY_BUFFER,ye);let we=ee.size/ge.columns,Te=ge.columns>1?ee.size*4:0;for(let _=0;_<ge.columns;_++)t.enableVertexAttribArray(ge.loc+_),t.vertexAttribPointer(ge.loc+_,we,t.FLOAT,!1,Te,_*we*4),t.vertexAttribDivisor(ge.loc+_,ee.instanced?1:0)}let me=se.index();return ce&&u.index&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,se.indexBuf),me}let z=(u,H,se,Z)=>{let ce=H==="nearest"?t.NEAREST:t.LINEAR,me=se==="repeat"?t.REPEAT:t.CLAMP_TO_EDGE;t.texParameteri(u,t.TEXTURE_MIN_FILTER,Z?t.LINEAR_MIPMAP_LINEAR:ce),t.texParameteri(u,t.TEXTURE_MAG_FILTER,ce),t.texParameteri(u,t.TEXTURE_WRAP_S,me),t.texParameteri(u,t.TEXTURE_WRAP_T,me),u===t.TEXTURE_3D&&t.texParameteri(u,t.TEXTURE_WRAP_R,me)};function V({width:u,height:H,data:se=null,format:Z="rgba8",filter:ce="linear",wrap:me="clamp",compare:ge=!1,mipmap:ee=!1}){let[ye,we,Te]=r[Z],_=t.createTexture();return t.bindTexture(t.TEXTURE_2D,_),t.texImage2D(t.TEXTURE_2D,0,ye,u,H,0,we,Te,se),ee&&t.generateMipmap(t.TEXTURE_2D),z(t.TEXTURE_2D,Z==="depth"&&!ge?"nearest":ce,me,ee),ge&&(t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_FUNC,t.LEQUAL)),{tex:_,target:t.TEXTURE_2D,width:u,height:H,update(Me){t.bindTexture(t.TEXTURE_2D,_),t.texSubImage2D(t.TEXTURE_2D,0,0,0,u,H,we,Te,Me),ee&&t.generateMipmap(t.TEXTURE_2D)},dispose(){t.deleteTexture(_)}}}function oe({size:u,data:H,filter:se="linear",wrap:Z="repeat"}){let ce=t.createTexture();return t.bindTexture(t.TEXTURE_3D,ce),t.texImage3D(t.TEXTURE_3D,0,t.R8,u,u,u,0,t.RED,t.UNSIGNED_BYTE,H),z(t.TEXTURE_3D,se,Z),{tex:ce,target:t.TEXTURE_3D,width:u,height:u,update(me){t.bindTexture(t.TEXTURE_3D,ce),t.texSubImage3D(t.TEXTURE_3D,0,0,0,0,u,u,u,t.RED,t.UNSIGNED_BYTE,me)},dispose(){t.deleteTexture(ce)}}}function ie(u){let H=u._gpu;return!H||H.gl!==t?(H=u._gpu=u.depth?oe({size:u.width,data:u.data,filter:u.filter,wrap:u.wrap}):V(u),H.version=u.version,H.gl=t):H.version!==u.version&&(H.update(u.data),H.version=u.version),H}function L(u,H,{format:se="rgba16f",depth:Z=!1,samples:ce=0,filter:me="linear",wrap:ge="clamp"}={}){u=Math.max(1,u|0),H=Math.max(1,H|0),se==="rgba16f"&&!s&&(se="rgba8");let ee=Z==="shadow",ye=t.createFramebuffer(),we={width:u,height:H,texture:null,depthTexture:null,fbo:ye,draw:ye,dirty:!1,dispose(){Te.forEach(_=>_())}},Te=[()=>t.deleteFramebuffer(ye)];if(t.bindFramebuffer(t.FRAMEBUFFER,ye),ee?(t.drawBuffers([t.NONE]),t.readBuffer(t.NONE)):(we.texture=V({width:u,height:H,format:se,filter:me,wrap:ge}),Te.push(we.texture.dispose),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,we.texture.tex,0)),Z==="texture"||ee)we.depthTexture=V({width:u,height:H,format:"depth",compare:ee,filter:ee?"linear":"nearest"}),Te.push(we.depthTexture.dispose),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,we.depthTexture.tex,0);else if(Z){let _=t.createRenderbuffer();Te.push(()=>t.deleteRenderbuffer(_)),t.bindRenderbuffer(t.RENDERBUFFER,_),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,u,H),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,_)}if(ce>0&&!ee){let _=t.createFramebuffer(),Me=t.createRenderbuffer(),ke=Math.min(ce,t.getParameter(t.MAX_SAMPLES));t.bindFramebuffer(t.FRAMEBUFFER,_),t.bindRenderbuffer(t.RENDERBUFFER,Me),t.renderbufferStorageMultisample(t.RENDERBUFFER,ke,r[se][0],u,H),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,Me);let Ce=null;Z&&(Ce=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,Ce),t.renderbufferStorageMultisample(t.RENDERBUFFER,ke,t.DEPTH_COMPONENT24,u,H),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,Ce)),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE?(we.draw=_,we.resolveBits=t.COLOR_BUFFER_BIT|(Z==="texture"?t.DEPTH_BUFFER_BIT:0),Te.push(()=>{t.deleteFramebuffer(_),t.deleteRenderbuffer(Me),Ce&&t.deleteRenderbuffer(Ce)})):(t.deleteFramebuffer(_),t.deleteRenderbuffer(Me),Ce&&t.deleteRenderbuffer(Ce))}return t.bindFramebuffer(t.FRAMEBUFFER,d?d.draw:null),we}function re(u){!u||u.draw===u.fbo||!u.dirty||(t.bindFramebuffer(t.READ_FRAMEBUFFER,u.draw),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,u.fbo),t.blitFramebuffer(0,0,u.width,u.height,0,0,u.width,u.height,u.resolveBits,t.NEAREST),u.dirty=!1)}function ue(u=null){u!==d&&re(d),d=u,t.bindFramebuffer(t.FRAMEBUFFER,u?u.draw:null),t.viewport(0,0,u?u.width:p,u?u.height:h),u&&(u.dirty=!0)}function ve(u=0,H=0,se=0,Z=1,ce=!0){t.colorMask(!0,!0,!0,!0),t.depthMask(!0),t.clearColor(u,H,se,Z),t.clear(t.COLOR_BUFFER_BIT|(ce?t.DEPTH_BUFFER_BIT:0)),te.depthWrite=!0,te.colorWrite=!0}let te={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function Y(u){te.blend!==u.blend&&(te.blend=u.blend,u.blend?(t.enable(t.BLEND),u.blend==="add"?t.blendFunc(t.ONE,t.ONE):t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)):t.disable(t.BLEND)),te.depthTest!==u.depthTest&&(te.depthTest=u.depthTest,u.depthTest?t.enable(t.DEPTH_TEST):t.disable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL)),te.depthWrite!==u.depthWrite&&(te.depthWrite=u.depthWrite,t.depthMask(u.depthWrite)),te.colorWrite!==u.colorWrite&&(te.colorWrite=u.colorWrite,t.colorMask(u.colorWrite,u.colorWrite,u.colorWrite,u.colorWrite)),te.cull!==u.cull&&(te.cull=u.cull,u.cull==="none"?t.disable(t.CULL_FACE):(t.enable(t.CULL_FACE),t.cullFace(u.cull==="front"?t.FRONT:t.BACK)));let H=u.polygonOffset;te.offset!==H&&(te.offset=H,H?(t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(H[0],H[1])):t.disable(t.POLYGON_OFFSET_FILL))}function D(u,H){for(let se of u.uniforms){let Z=H[se.name];if(!Z)continue;let ce=Z.value;se.sampler?(t.activeTexture(t.TEXTURE0+se.sampler.unit),t.bindTexture(se.sampler.target,ce?ce.tex||ie(ce).tex:null),t.uniform1i(se.loc,se.sampler.unit)):ce!=null&&se.set(ce)}}function W(u,H){let se=R(u,H),Z=u.count,ce=u.mode==="lines"?t.LINES:u.mode==="points"?t.POINTS:t.TRIANGLES;if(u.instances!==void 0){if(u.instances<=0)return;u.index?t.drawElementsInstanced(ce,Z,se,0,u.instances):t.drawArraysInstanced(ce,0,Z,u.instances),ce===t.TRIANGLES&&(l.triangles+=Z/3*u.instances)}else u.index?t.drawElements(ce,Z,se,0):t.drawArrays(ce,0,Z),ce===t.TRIANGLES&&(l.triangles+=Z/3);l.calls++}let J=null,he=0;function ae(u,H){H&&H._stamp!==he&&(H._stamp=he,H.update()),J??(J=new Ze({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),t.activeTexture(t.TEXTURE0+u.sampler.unit),t.bindTexture(t.TEXTURE_2D,ie(H?H.texture:J).tex),t.uniform1i(u.loc,u.sampler.unit)}let pe=[];function Ae(u){if(u.visible){u.geometry&&u.material&&pe.push(u);for(let H of u.children)Ae(H)}}function xe(u,H,{override:se=null,layers:Z=1}={}){if(!E){u.updateWorld(null),he++,pe.length=0,Ae(u),pe.sort((ce,me)=>!!ce.material.blend-!!me.material.blend||ce.order-me.order);for(let ce of pe){if(!(ce.layers&Z))continue;let me=se||ce.material,ge=g(me);T!==ge&&(t.useProgram(ge.handle),T=ge),Y(me);let ee=ge.builtin;ee.modelMatrix&&ee.modelMatrix.set(ce.world),ee.viewMatrix&&ee.viewMatrix.set(H.view),ee.projectionMatrix&&ee.projectionMatrix.set(H.projection),ee.cameraPosition&&ee.cameraPosition.set(H.position),ee.tBones&&ae(ee.tBones,ce.skin),D(ge,me.uniforms),W(ce.geometry,ge)}t.bindVertexArray(null)}}function le(u,H){if(E)return;let se=g(H);T!==se&&(t.useProgram(se.handle),T=se),Y(H),se.builtin.tBones&&ae(se.builtin.tBones,null),D(se,H.uniforms),W(u,se),t.bindVertexArray(null)}return{gl:t,canvas:e,stats:l,texture:V,texture3D:oe,target:L,setTarget:ue,clear:ve,render:xe,draw:le,program:g,get lost(){return E},setSize(u,H){p=e.width=Math.max(1,Math.round(u)),h=e.height=Math.max(1,Math.round(H)),d||t.viewport(0,0,p,h)},get width(){return p},get height(){return h},dispose(){for(let u of c.values())t.deleteProgram(u.handle);c.clear(),t.getExtension("WEBGL_lose_context")?.loseContext()}}}function en(e,n,o=10,{top:i=e,open:t=!1}={}){let s=n/2,r=[];for(let c=0;c<o;c++){let l=c/o*Math.PI*2,d=(c+1)/o*Math.PI*2,p=Math.sin(l),h=Math.cos(l),T=Math.sin(d),E=Math.cos(d),b=p*e,g=h*e,C=T*e,R=E*e,z=p*i,V=h*i,oe=T*i,ie=E*i;e>0&&r.push(b,-s,g,C,-s,R,oe,s,ie),i>0&&r.push(b,-s,g,oe,s,ie,z,s,V),!t&&(i>0&&r.push(0,s,0,z,s,V,oe,s,ie),e>0&&r.push(0,-s,0,C,-s,R,b,-s,g))}return r}function tn(e=1,n=2){let o=(1+Math.sqrt(5))/2,i=[],t=n+1,s=[[-1,o,0],[1,o,0],[-1,-o,0],[1,-o,0],[0,-1,o],[0,1,o],[0,-1,-o],[0,1,-o],[o,0,-1],[o,0,1],[-o,0,-1],[-o,0,1]],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],c=(d,p,h)=>[d[0]+(p[0]-d[0])*h,d[1]+(p[1]-d[1])*h,d[2]+(p[2]-d[2])*h],l=d=>{let p=e/Math.hypot(d[0],d[1],d[2]);i.push(d[0]*p,d[1]*p,d[2]*p)};for(let d=0;d<r.length;d+=3){let p=s[r[d]],h=s[r[d+1]],T=s[r[d+2]],E=[];for(let b=0;b<=t;b++){let g=c(p,T,b/t),C=c(h,T,b/t),R=t-b,z=[];for(let V=0;V<=R;V++)z.push(R===0?g:c(g,C,V/R));E.push(z)}for(let b=0;b<t;b++)for(let g=0;g<2*(t-b)-1;g++){let C=g>>1;g%2===0?(l(E[b][C+1]),l(E[b+1][C]),l(E[b][C])):(l(E[b][C+1]),l(E[b+1][C+1]),l(E[b+1][C]))}}return i}function nn(e,n){let o=Math.cos(n),i=Math.sin(n);for(let t=0;t<e.length;t+=3){let s=e[t],r=e[t+1];e[t]=s*o-r*i,e[t+1]=s*i+r*o}return e}function on(e,n=0){let o=e.length/3,i=new Float32Array(e.length),t=new Float32Array(e.length/3);for(let c=0;c<e.length;c+=9){let l=e[c+3]-e[c],d=e[c+4]-e[c+1],p=e[c+5]-e[c+2],h=e[c+6]-e[c],T=e[c+7]-e[c+1],E=e[c+8]-e[c+2];t[c/3]=d*E-p*T,t[c/3+1]=p*h-l*E,t[c/3+2]=l*T-d*h}if(n<=0){for(let c=0;c<o;c++){let l=Math.floor(c/3)*3,d=Math.hypot(t[l],t[l+1],t[l+2])||1;i[c*3]=t[l]/d,i[c*3+1]=t[l+1]/d,i[c*3+2]=t[l+2]/d}return i}let s=Math.cos(n*Math.PI/180),r=new Map;for(let c=0;c<o;c++){let l=Math.round(e[c*3]*1e4)+","+Math.round(e[c*3+1]*1e4)+","+Math.round(e[c*3+2]*1e4),d=r.get(l);d?d.push(c):r.set(l,[c])}for(let c of r.values())for(let l of c){let d=Math.floor(l/3)*3,p=Math.hypot(t[d],t[d+1],t[d+2])||1,h=0,T=0,E=0;for(let g of c){let C=Math.floor(g/3)*3,R=Math.hypot(t[C],t[C+1],t[C+2]);R>0&&(t[d]*t[C]+t[d+1]*t[C+1]+t[d+2]*t[C+2])/(p*R)>=s&&(h+=t[C],T+=t[C+1],E+=t[C+2])}let b=Math.hypot(h,T,E)||1;i[l*3]=h/b,i[l*3+1]=T/b,i[l*3+2]=E/b}return i}var zo=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Wn=null,Do=()=>Wn||(Wn=new Qe({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}}));function kt(e,n={},{defines:o={},blend:i=null}={}){let t=Ke({vertex:zo,fragment:e,uniforms:n,defines:o,blend:i,depthTest:!1,depthWrite:!1,cull:"none"});return{material:t,uniforms:n,render(s,r=null){s.setTarget(r),s.draw(Do(),t)}}}var mt=4;function Ct(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let n=e;if(typeof e=="string"){let o=e.replace("#","");o.length===3&&(o=o[0]+o[0]+o[1]+o[1]+o[2]+o[2]),n=parseInt(o,16)}return n=Number(n)||0,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function De(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:Ct(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))}function Bo(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(n=>n<=.0031308?n*12.92:1.055*Math.pow(n,1/2.4)-.055):Ct(e)}function rn(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:Se.create()},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(mt*4)},uPointLight:{value:new Float32Array(mt*4)},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},n=null,o=[0,0,0],i=[0,0,0],t=[0,0,0],s=null,r=null,c=[5,10,5],l=[0,0,0],d=()=>{for(let h=0;h<3;h++)e.uSkyLight.value[h]=i[h]+o[h],e.uGroundLight.value[h]=t[h]+o[h]},p={uniforms:e,sky(h="#ffffff",T="#000000",E=1){return i=De(h).map(b=>b*E),t=De(T).map(b=>b*E),d(),p},ambient(h="#ffffff",T=0){return o=De(h).map(E=>E*T),d(),p},sun(h=[5,10,5],T="#ffffff",E=1,b=[0,0,0]){let g=[h[0]-b[0],h[1]-b[1],h[2]-b[2]],C=Math.hypot(g[0],g[1],g[2])||1,R=De(T);return e.uSunDir.value=[g[0]/C,g[1]/C,g[2]/C],e.uSunLight.value=[R[0]*E,R[1]*E,R[2]*E],c=[h[0],h[1],h[2]],l=[b[0],b[1],b[2]],p},point(h,T,E="#ffffff",b=1,g=0,C=2){if(h<0||h>=mt)return p;let R=De(E);return e.uPointPos.value.set([T[0],T[1],T[2],g],h*4),e.uPointLight.value.set([R[0]*b,R[1]*b,R[2]*b,C],h*4),p},fog(h,{near:T=0,far:E=0,density:b=0}={}){return n=h??null,e.uFog.value=h==null?[0,0,0]:[T,E,b],p.toScreen(e.uScreen.value>.5)},castShadows(h,T,{size:E=1024,extent:b=10,near:g=.5,far:C=200,layers:R=2,bias:z=.04}={}){(!s||s.size!==E||s.gl!==h.gl)&&(s?.target.dispose(),s={size:E,gl:h.gl,target:h.target(E,E,{depth:"shadow"}),camera:new nt,depth:Kn()});let V=e.uSunDir.value,oe=s.camera,ie=Math.hypot(c[0]-l[0],c[1]-l[1],c[2]-l[2])||20;return oe.ortho(-b,b,-b,b,g,C),oe.place([l[0]+V[0]*ie,l[1]+V[1]*ie,l[2]+V[2]*ie],l,Math.abs(V[1])>.99?[0,0,1]:[0,1,0]),h.setTarget(s.target),h.clear(0,0,0,0),h.render(T,oe,{override:s.depth,layers:R}),e.uSunVP.value.set(oe.viewProjection),e.tSunShadow.value=s.target.depthTexture,e.uSunShadow.value=[1,1/E,z],p},noShadows(h){return(!r||r.gl!==h.gl)&&(r={gl:h.gl,tex:h.texture({width:1,height:1,format:"depth",compare:!0})}),e.tSunShadow.value=r.tex,e.uSunShadow.value=[0,0,0],p},dispose(){s?.target.dispose(),r?.tex.dispose(),s=r=null},toScreen(h){return e.uScreen.value=h?1:0,n!=null&&(e.uFogColor.value=h?Bo(n):De(n)),p}};return p}var qn=`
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
`;var Kn=()=>Ke({vertex:Oo,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});var Io=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16);var Uo=.1,We=[],Ut=new Set,gt=Fe(!1),Ht=null,Nt=0,Pt=0,an=1,ln=!1;function sn(e){if(!We.length)return;let n=We.slice();Yt(()=>{for(let o of n)if(!o.dead)try{o.fn(e,Pt)}catch(i){console.error("[Clarity frame]",i)}})}function cn(e,n){for(let o of[...Ut])try{o.render(e,n)}catch(i){console.error("[Clarity renderer]",i)}}function Ho(){if(ln||We.length&&!gt.peek())return!0;for(let e of Ut)if(e.needsFrame&&e.needsFrame())return!0;return!1}function Rt(){Ht==null&&(Ht=Io(jo))}function jo(e){Ht=null;let n=Nt?Math.max(0,(e-Nt)/1e3):0;Nt=e,ln=!1;let o=gt.peek(),i=o?0:Math.min(n,Uo)*an;o||(Pt+=i,sn(i)),cn(i,!o&&We.length>0),Ho()?Rt():Nt=0}function un(e,n={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let o={fn:e,priority:Number(n.priority)||0,dead:!1},i=We.findIndex(s=>s.priority>o.priority);i<0&&(i=We.length),We.splice(i,0,o);let t=()=>{if(o.dead)return;o.dead=!0;let s=We.indexOf(o);s>=0&&We.splice(s,1)};return Tn()&&Mt(t),Rt(),t}var ot={get paused(){return gt.get()},pause(){gt.set(!0)},resume(){gt.peek()&&(gt.set(!1),Nt=0,Rt())},toggle(){gt.peek()?ot.resume():ot.pause()},get timeScale(){return an},set timeScale(e){let n=Number(e);an=Number.isFinite(n)&&n>=0?n:1},get elapsed(){return Pt},get running(){return Ht!=null},get callbacks(){return We.length},step(e=1/60){let n=Math.max(0,Number(e)||0);Pt+=n,sn(n),cn(n,We.length>0)},advance(e,n=1/60){let o=Math.max(1e-4,Number(n)||.016666666666666666),i=Math.max(0,Number(e)||0),t=0;for(;i>1e-9&&t<1e6;){let s=Math.min(o,i);Pt+=s,sn(s),i-=s,t++}return cn(0,We.length>0),t},request(){ln=!0,Rt()}};function Vn(e){return Ut.add(e),Rt(),()=>{Ut.delete(e)}}var fn="clarity-gl",Ft=2,Xn=e=>It(e)||typeof e=="function",Ve=e=>It(e)?e.get():typeof e=="function"?e():e;function qe(e,n,o){n!==void 0&&(Xn(n)?Le(()=>{let i=Ve(n);_t(()=>o(i)),e.__glctx?.invalidate()}):o(n))}function dn(e){return It(e)&&(e=e.peek()),typeof e=="function"?e:null}var ut=(e,n=0)=>{let o=Number(e);return Number.isFinite(o)?o:n};function Go(e,n){if(n!=null){if(typeof n=="number"){e[0]=e[1]=e[2]=n;return}if(Array.isArray(n)){e[0]=ut(n[0]),e[1]=ut(n[1]),e[2]=ut(n[2]);return}"x"in n&&(e[0]=ut(n.x)),"y"in n&&(e[1]=ut(n.y)),"z"in n&&(e[2]=ut(n.z))}}function Qo(e){let n=e.parentElement;for(;n&&!n.__glnode;)n=n.parentElement;return n}function Jn(e){let n=e.__glnode;if(!n||e.__glkind==="scene")return;let o=Qo(e);if(!o){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}n.parent!==o.__glnode&&o.__glnode.add(n),e.__glparent=o.__glnode,e.__glctx=o.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate()}function Zn(e){let n=e.__glnode;!n||e.__glkind==="scene"||(e.__glparent&&n.parent===e.__glparent&&e.__glparent.remove(n),e.__glctx?._detached(e),e.__glctx?.invalidate(),e.__glparent=null,e.__glctx=null)}var Yn=!1;function hn(e,n){!Yn&&typeof customElements<"u"&&(customElements.get(fn)||customElements.define(fn,class extends HTMLElement{connectedCallback(){Jn(this)}disconnectedCallback(){Zn(this)}}),Yn=!0);let o=document.createElement(fn);return o.setAttribute("data-kind",e),o.style.display="none",o.__glnode=n,o.__glkind=e,o}function pn(e,n){let o=n==null?[]:Array.isArray(n)?n:typeof n=="object"&&"default"in n&&!n.nodeType?n.default:[n],i=pt(o);i&&e.appendChild(i)}var Wo=/^(position|rotation|scale)-([xyz])$/;function qo(e,n,o){let i=hn(e,n);qe(i,o.name,s=>{n.name=s==null?"":String(s),s==null?i.removeAttribute("data-name"):i.setAttribute("data-name",n.name)});for(let s of["position","rotation","scale"])o[s]!==void 0&&qe(i,o[s],r=>Go(n[s],r));for(let s of Object.keys(o)){let r=Wo.exec(s);r&&qe(i,o[s],c=>{n[r[1]]["xyz".indexOf(r[2])]=ut(c)})}qe(i,o.visible,s=>{n.visible=s!==!1}),qe(i,o.castShadow,s=>{n.layers=s?n.layers|Ft:n.layers&~Ft}),qe(i,o.renderOrder,s=>{n.order=ut(s)});let t=o.ref;return typeof t=="function"?t(n):t&&t._type==="signal"?t.set(n):t&&typeof t=="object"&&"current"in t&&(t.current=n),i}function mn(e={}){return xt(()=>{let n=qo("primitive",Ve(e.object)??new Re,{...e,object:void 0});return Xn(e.object)&&qe(n,e.object,o=>{let i=o??new Re;if(n.__glnode===i)return;let t=n.isConnected&&n.__glparent;t&&Zn(n),n.__glnode=i,t&&Jn(n)}),pn(n,e.children),n},"Primitive")}function gn(e={}){return xt(()=>{let n=document.createElement("div");n.className="clarity-scene"+(e.class?" "+Ve(e.class):""),n.style.position="relative",n.style.width="100%",n.style.height="100%",n.style.overflow="hidden";let o=document.createElement("canvas");o.style.display="block",o.style.width="100%",o.style.height="100%",o.style.outline="none",n.appendChild(o);let i=new nt,t=Ve(e.camera)||{};i.perspective(t.fov??50,1,t.near??.1,t.far??1e3);let s=e.root||new Re,r=Ve(e.lights)||rn(),c=null,l=null,d=!1,p=!0,h=0,T=null,E=null,b=[0,0,0],g=!1,C=new Set,R={canvas:o,el:n,camera:i,scene:s,lights:r,get renderer(){return c},get effects(){return l},get renders(){return h},get stats(){return c?c.stats:null},invalidate(){p=!0,c&&ot.request()},screenshot(Y="image/png",D){return c?(ve(0),o.toDataURL(Y,D)):""}},z={lights:r,invalidate:R.invalidate,_attached(Y){V(Y.__glnode,D=>{D.light&&C.add(D)})},_detached(Y){V(Y.__glnode,D=>C.delete(D))}},V=(Y,D)=>{D(Y);for(let W of Y.children)V(W,D)},oe=hn("scene",s);oe.__glctx=z;let ie=[0,2,6],L=[0,0,0];i.place(ie,L),qe(oe,e.camera,Y=>{Y&&((Y.fov!=null||Y.near!=null||Y.far!=null)&&i.perspective(Y.fov??i.fov,i.aspect,Y.near??i.near,Y.far??i.far),Y.position&&(ie[0]=Y.position[0],ie[1]=Y.position[1],ie[2]=Y.position[2]),Y.lookAt&&(L[0]=Y.lookAt[0],L[1]=Y.lookAt[1],L[2]=Y.lookAt[2]),(Y.position||Y.lookAt)&&i.place(ie,L))}),qe(oe,e.background,Y=>{b=Y==null||Y===!1?[0,0,0]:Ct(Y)}),qe(oe,e.fog,Y=>{Y?r.fog(Y.color??"#000000",{near:Y.near??0,far:Y.far??0,density:Y.density??0}):r.fog(null)}),qe(oe,e.shadows,Y=>{g=!!Y}),pn(oe,e.children),n.appendChild(oe);let re=[0,0,0];function ue(){s.updateWorld(null);let Y=null,D=null,W=null,J=0;for(let he of C){let ae=he.light;he.visible&&(ae.kind==="sky"?Y=ae:ae.kind==="ambient"?D=ae:ae.kind==="sun"?W=he:ae.kind==="point"&&J<mt&&(re[0]=he.world[12],re[1]=he.world[13],re[2]=he.world[14],r.point(J++,re,ae.color,ae.intensity,ae.distance,ae.decay)))}for(;J<mt;J++)r.point(J,re,"#000000",0);Y?r.sky(Y.color,Y.groundColor,Y.intensity):r.sky("#000000","#000000",0),D?r.ambient(D.color,D.intensity):r.ambient("#000000",0),W?r.sun([W.world[12],W.world[13],W.world[14]],W.light.color,W.light.intensity,W.light.target):r.sun([0,1,0],"#000000",0),W&&W.light.castShadow&&g?r.castShadows(c,s,{size:W.light.mapSize,extent:W.light.extent,layers:Ft}):r.noShadows(c)}R.light=ue;function ve(Y){ue(),l?l.render(Y):(c.setTarget(null),c.clear(b[0],b[1],b[2],1),c.render(s,i)),c.stats.frames++,h++}function te(){if(!c)return;let Y=n.clientWidth||300,D=n.clientHeight||150,W=Math.min(globalThis.devicePixelRatio||1,Number(Ve(e.dpr))||2);c.setSize(Y*W,D*W),i.perspective(i.fov,Y/D,i.near,i.far),l?.setPixelRatio?.(W),l?.setSize?.(Y,D),R.invalidate()}return Cn(async()=>{try{c=$t(o,{antialias:!!Ve(e.antialias),alpha:!!Ve(e.alpha)})}catch(D){console.error(D?.message??D);return}r.noShadows(c);let Y=dn(e.effects);if(Y){try{l=await Y({renderer:c,scene:s,camera:i,canvas:o,lights:r})}catch(D){console.error("[clarity-gl] the lens failed, drawing without it:",D?.message??D),l=null}if(d){l?.dispose?.();return}}r.toScreen(!l),typeof ResizeObserver<"u"?(E=new ResizeObserver(()=>te()),E.observe(n)):addEventListener("resize",te),te(),T=Vn({needsFrame:()=>p||Ve(e.frameloop)==="always",render(D,W){if(!c)return;let J=Ve(e.frameloop)??"auto";(p||J==="always"||J==="auto"&&W)&&(p=!1,ve(D))}}),R.invalidate(),dn(e.onCreated)?.(R)}),Mt(()=>{d=!0,T?.(),E?.disconnect(),!E&&typeof removeEventListener=="function"&&removeEventListener("resize",te),l?.dispose?.(),l=null,r.dispose(),c?.dispose(),c=null}),n},"Scene")}var bt=.016666666666666666,Ko=3,vn=.34,An=1.7;function jt(e=1){let n=e>>>0||1;return()=>(n^=n<<13,n^=n>>>17,n^=n<<5,(n>>>0)/4294967296)}var Ye=(e,n)=>{let o=Math.hypot(e,n);return .07*o*o+(o>An?.32*(o-An)*(o-An):0)};function $n(e,{seed:n=7,spacing:o=.06}={}){let i=jt(n),t=[],s=0;for(let a of e){let v=Math.max(12,Math.round(a.length/o)+1);t.push({sp:a,start:s,n:v,spacing:a.length/(v-1),heading:i()*Math.PI*2,goalA:i()*Math.PI*2,goalR:.15+i()*.6,speedMul:1,pause:0,nextPause:3+i()*9,lift:0,liftTarget:0,wander:i()*100,curious:0,flick:0,nextFlick:.5+i()*3,flickRate:1,held:-1,trail:null,trailHead:0,trailLen:0,moved:0,look:0,block:0,climb:0,hx0:0,hz0:0,want:0,stuck:0,adv:a.speed,bias:0,biasT:0}),s+=v}let r=new Float32Array(s*3),c=new Float32Array(s*3),l=new Float32Array(s),d=new Float32Array(s),p=new Uint16Array(s),h=new Uint16Array(s),T=new Uint8Array(s),E=(a,v)=>{let f=a.radius;if(v>.78)return f*(.18+.82*Math.pow((1-v)/.22,.85));let m=a.headLen*f/a.length;return v<m?f*(.82+.25*Math.sin(Math.PI*Math.min(1,v/m))):v<m*1.6?f*.86:f*(.9+.1*Math.sin(Math.PI*Math.min(1,(v-m)/.6)))};t.forEach((a,v)=>{a.bendMax=new Float32Array(a.n),a.strut=[new Float32Array(a.n),new Float32Array(a.n)];let f=a.sp.radius;a.nHead=Math.max(2,Math.round(a.sp.headLen*f/a.spacing)),a.trailTurn=a.spacing/(2.2*f),a.neck=Math.min(a.n-2,Math.max(a.nHead+6,Math.round(Math.sqrt(15*(2.4*f+.06)*f)/a.spacing)));for(let m=0;m<a.n;m++){let U=a.start+m;p[U]=v,h[U]=m;let B=E(a.sp,m/(a.n-1));l[U]=B,d[U]=1/(.4+(a.sp.radius/.1)**2);let fe=Math.max(2,Math.round(a.sp.headLen*a.sp.radius/a.spacing)),X=m<=fe+3?a.sp.radius*1.25:Math.max(B,a.sp.radius*.6),A=Math.min(1.1,a.spacing/(X*2.3));a.bendMax[m]=a.spacing*Math.sin(A/2);let M=a.spacing/A;a.strut[0][m]=2*M*Math.sin(Math.min(Math.PI/2,2*a.spacing/(2*M)))*.98,a.strut[1][m]=2*M*Math.sin(Math.min(Math.PI/2,3*a.spacing/(2*M)))*.98}}),t.forEach((a,v)=>{let f=(i()-.5)*.5,m=(i()-.5)*.5,U=i()*Math.PI*2,B=Math.max(.25+i()*.3,a.sp.radius*2.6),fe=i()<.5?1:-1,X=.25+v*.22;for(let F=0;F<a.n;F++){let y=(a.start+F)*3,x=a.spacing/Math.max(.2,B);U+=fe*x,B=Math.min(1,B+.0035+(i()-.5)*.004),r[y]=f+Math.cos(U)*B,r[y+2]=m+Math.sin(U)*B,r[y+1]=X+Math.sin(F*.11+v)*.06}let A=a.start*3,M=(a.start+1)*3;a.heading=Math.atan2(r[A+2]-r[M+2],r[A]-r[M]),b(a)}),c.set(r);function b(a){let v=a.n+16;a.trail||(a.trail=new Float32Array(v*3)),a.trailLen=0,a.trailHead=0,a.tp=null;for(let f=a.n-1;f>=1;f--)g(a,r[(a.start+f)*3],r[(a.start+f)*3+1],r[(a.start+f)*3+2],!0)}function g(a,v,f,m,U=!1){if(!Number.isFinite(v+f+m))return!1;if(!U&&a.trailLen>=2){let B=R(a,0),fe=R(a,1),X=a.trail,A=X[B]-X[fe],M=X[B+1]-X[fe+1],F=X[B+2]-X[fe+2],y=Math.hypot(A,M,F),x=v-X[B],S=f-X[B+1],P=m-X[B+2],k=Math.hypot(x,S,P);if(y>1e-6&&k>1e-6){A/=y,M/=y,F/=y,x/=k,S/=k,P/=k;let I=Math.max(-1,Math.min(1,A*x+M*S+F*P)),N=Math.acos(I),K=Math.min(k,a.spacing*1.25),ne=a.trailTurn*(K/a.spacing);if(N>ne){if(N>1.75)return!1;let j=x-A*I,w=S-M*I,q=P-F*I,G=Math.hypot(j,w,q)||1;j/=G,w/=G,q/=G;let O=a.spacing/a.trailTurn,$=X[B]+j*O-v,de=X[B+1]+w*O-f,be=X[B+2]+q*O-m;if($*$+de*de+be*be<O*O*.96)return!1;let Ee=Math.cos(ne),Ge=Math.sin(ne);v=X[B]+(A*Ee+j*Ge)*K,f=X[B+1]+(M*Ee+w*Ge)*K,m=X[B+2]+(F*Ee+q*Ge)*K}else k>K&&(v=X[B]+x*K,f=X[B+1]+S*K,m=X[B+2]+P*K)}}return C(a,v,f,m),!0}function C(a,v,f,m){let U=a.trail.length/3;a.trailHead=(a.trailHead+1)%U;let B=a.trailHead*3;a.trail[B]=v,a.trail[B+1]=f,a.trail[B+2]=m,a.trailLen=Math.min(U,a.trailLen+1)}function R(a,v){let f=a.trail.length/3;return((a.trailHead-Math.min(v,a.trailLen-1))%f+f)%f*3}let z=16,V=10,oe=16,ie=-z*vn/2,L=-.6,re=-oe*vn/2,ue=z*V*oe,ve=new Int32Array(ue+1),te=new Int32Array(s),Y=new Int32Array(s),D=(a,v,f)=>Math.max(0,Math.min(f-1,Math.floor((a-v)/vn)));function W(){ve.fill(0);for(let v=0;v<s;v++){let f=(D(r[v*3+1],L,V)*oe+D(r[v*3+2],re,oe))*z+D(r[v*3],ie,z);te[v]=f,ve[f+1]++}for(let v=0;v<ue;v++)ve[v+1]+=ve[v];let a=ve.slice(0,ue);for(let v=0;v<s;v++)Y[a[te[v]]++]=v}function J(){W(),T.fill(0);for(let a=0;a<s;a++){let v=r[a*3],f=r[a*3+1],m=r[a*3+2],U=D(v,ie,z),B=D(f,L,V),fe=D(m,re,oe),X=p[a],A=h[a];for(let M=-1;M<=1;M++){let F=B+M;if(!(F<0||F>=V))for(let y=-1;y<=1;y++){let x=fe+y;if(!(x<0||x>=oe))for(let S=-1;S<=1;S++){let P=U+S;if(P<0||P>=z)continue;let k=(F*oe+x)*z+P;for(let I=ve[k];I<ve[k+1];I++){let N=Y[I];if(N<=a)continue;let K=l[a]+l[N];if(p[N]===X&&Math.abs(h[N]-A)*t[X].spacing<K*1.6+.02)continue;let ne=r[N*3]-v,j=r[N*3+1]-f,w=r[N*3+2]-m,q=ne*ne+j*j+w*w;if(q>=K*K||q<1e-12)continue;let G=Math.sqrt(q),O=(K-G)/G,$=d[a]/(d[a]+d[N]);A===0&&t[X].held<0?$*=.5:h[N]===0&&t[p[N]].held<0&&($=1-(1-$)*.5);let de=1-$;r[a*3]-=ne*O*$,r[a*3+1]-=j*O*$,r[a*3+2]-=w*O*$,r[N*3]+=ne*O*de,r[N*3+1]+=j*O*de,r[N*3+2]+=w*O*de,T[a]=1,T[N]=1,A===0&&(r[a*3+1]+=(K-G)*.3),h[N]===0&&(r[N*3+1]+=(K-G)*.3)}}}}}}function he(){for(let a of t)for(let v=0;v<2*(a.n-1);v++){let f=v<a.n-1?v:2*(a.n-1)-1-v,m=(a.start+f)*3,U=m+3,B=r[U]-r[m],fe=r[U+1]-r[m+1],X=r[U+2]-r[m+2],A=Math.hypot(B,fe,X)||1e-6,M=(A-a.spacing)/A,F=a.held>=0?.5:f===0?0:.5,y=1-F;r[m]+=B*M*F,r[m+1]+=fe*M*F,r[m+2]+=X*M*F,r[U]-=B*M*y,r[U+1]-=fe*M*y,r[U+2]-=X*M*y}}function ae(){for(let a of t){{let v=a.nHead,f=a.start*3,m=(a.start+v)*3;for(let U=1;U<v;U++){let B=U/v,fe=(a.start+U)*3;for(let X=0;X<3;X++)r[fe+X]+=(r[f+X]+(r[m+X]-r[f+X])*B-r[fe+X])*.6}}for(let v=2;v<=3;v++)for(let f=0;f<a.n-v;f++){let m=(a.start+f)*3,U=m+v*3,B=r[U]-r[m],fe=r[U+1]-r[m+1],X=r[U+2]-r[m+2],A=Math.hypot(B,fe,X),M=a.strut[v-2][f];if(A>=M||A<1e-7)continue;let F=(A-M)/A*.5,y=f===0&&a.held<0?0:.5,x=1-y;r[m]+=B*F*y*2,r[m+1]+=fe*F*y*2,r[m+2]+=X*F*y*2,r[U]-=B*F*x*2,r[U+1]-=fe*F*x*2,r[U+2]-=X*F*x*2}for(let v=0;v<2;v++)for(let f=1;f<a.n-1;f++){let m=v===0?f:a.n-1-f,U=(a.start+m-1)*3,B=U+3,fe=U+6,X=(r[U]+r[fe])*.5,A=(r[U+1]+r[fe+1])*.5,M=(r[U+2]+r[fe+2])*.5,F=r[B]-X,y=r[B+1]-A,x=r[B+2]-M,S=Math.hypot(F,y,x),P=a.bendMax[m];if(S<=P)continue;let k=(S-P)/S,I=m-1===0&&a.held<0?0:.25;r[B]-=F*k*.5,r[B+1]-=y*k*.5,r[B+2]-=x*k*.5,r[U]+=F*k*I,r[U+1]+=y*k*I,r[U+2]+=x*k*I,r[fe]+=F*k*.25,r[fe+1]+=y*k*.25,r[fe+2]+=x*k*.25}}}function pe(a,v){for(let f=0;f<2;f++){let m=v,U=f===0?1:-1;for(let B=m;B>=0&&B<a.n-1&&B+U>=0&&B+U<a.n;B+=U){let fe=(a.start+B)*3,X=(a.start+B+U)*3,A=r[X]-r[fe],M=r[X+1]-r[fe+1],F=r[X+2]-r[fe+2],y=Math.hypot(A,M,F)||1e-6;if(y<=a.spacing*1.02)continue;let x=(y-a.spacing)/y;r[X]-=A*x,r[X+1]-=M*x,r[X+2]-=F*x}}}function Ae(){for(let a=0;a<s;a++){let v=a*3,f=r[v],m=r[v+2],U=Ye(f,m)+l[a]*.72;r[v+1]<U&&(r[v+1]=U,c[v]+=(r[v]-c[v])*.35,c[v+2]+=(r[v+2]-c[v+2])*.35,T[a]=1);let B=Math.hypot(f,m);B>2.3&&(r[v]*=2.3/B,r[v+2]*=2.3/B)}}let xe={active:!1,x:0,y:0,z:0},le={snake:-1,node:-1,x:0,y:0,z:0},u=0;function H(a,v,f){if(a.held>=0)return;let m=a.start*3,U=r[m],B=r[m+2];a.wander+=f*.35,a.goalA+=f*.05*(v%2?1:-1);let fe=Math.cos(a.goalA)*a.goalR,X=Math.sin(a.goalA)*a.goalR,A=Math.atan2(X-B,fe-U),M=.6,F=Math.hypot(U,B);if(F>.95&&(A=Math.atan2(-B,-U),M=2.4*(F-.95)/.4+.6),a.curious=0,xe.active&&a.sp.id!=="gaboon"){let O=Math.hypot(xe.x-U,xe.z-B);O<1.1&&(a.curious=1-O/1.1,A=Math.atan2(xe.z-B,xe.x-U),M=1.6*a.curious)}let y=A-a.heading;y=Math.atan2(Math.sin(y),Math.cos(y));let x=Math.sin(a.wander*1.7+v)*.8+Math.sin(a.wander*.63+v*3.1)*.6,S=Math.min(1.6,Math.max(.18,a.adv/(2.4*a.sp.radius)));a.biasT>0&&(a.biasT-=f),a.heading+=Math.max(-S,Math.min(S,y*M+x*.9+(a.biasT>0?a.bias*2.5:0)))*f,a.nextPause-=f,a.pause>0?(a.pause-=f,a.pause<=0&&(a.nextPause=4+i()*10)):a.nextPause<=0&&(a.pause=1.5+i()*3.5);let P=a.pause>0?0:1;a.speedMul+=(P-a.speedMul)*Math.min(1,f*2.5),a.liftTarget=a.pause>0?.6:a.curious>.2?.8*a.curious:.08,a.lift+=(a.liftTarget-a.lift)*Math.min(1,f*1.5);let k=a.sp.speed*a.speedMul*(1+a.curious*.4);a.want=k*f;let I=Math.cos(a.heading)*k*f,N=Math.sin(a.heading)*k*f;r[m]+=I,c[m]+=I,r[m+2]+=N,c[m+2]+=N,a.moved+=k*f,a.tp||(a.tp=[r[m],r[m+1],r[m+2]]);let K=Math.min(1,(k*f+.002)/(a.sp.radius*.9));a.tp[0]+=(r[m]-a.tp[0])*K,a.tp[1]+=(r[m+1]-a.tp[1])*K,a.tp[2]+=(r[m+2]-a.tp[2])*K;let ne=R(a,0),j=a.tp[0]-a.trail[ne],w=a.tp[1]-a.trail[ne+1],q=a.tp[2]-a.trail[ne+2],G=j*j+w*w+q*q;if(G>=a.spacing*a.spacing&&!g(a,a.tp[0],a.tp[1],a.tp[2])&&G>a.spacing*a.spacing*36){let $=a.tp;b(a),a.tp=$}a.flickRate=1+a.curious*3+(a.pause>0?1:0),a.nextFlick-=f*a.flickRate,a.flick>0&&(a.flick=Math.max(0,a.flick-f*2.2)),a.nextFlick<=0&&(a.flick=1,a.nextFlick=1.2+i()*3)}function se(a){if(a.held>=0)return;let v=r[a.start*3],f=r[a.start*3+1],m=r[a.start*3+2],U=0,B=R(a,0),fe=Math.cos(a.heading),X=Math.sin(a.heading);for(;U<a.trailLen-2&&U<12&&(v-a.trail[B])*fe+(m-a.trail[B+2])*X<a.spacing*.35;)U++,B=R(a,U);let A=a.trail[B],M=a.trail[B+1],F=a.trail[B+2],y=Math.hypot(A-v,M-f,F-m),x=0;for(let N=1;N<a.n;N++){let K=a.spacing;for(;y-x<K&&U<a.trailLen-1;)K-=y-x,v=A,f=M,m=F,U++,B=R(a,U),A=a.trail[B],M=a.trail[B+1],F=a.trail[B+2],y=Math.hypot(A-v,M-f,F-m),x=0;x+=K;let ne=y>1e-6?Math.min(1,x/y):0,j=v+(A-v)*ne,w=f+(M-f)*ne,q=m+(F-m)*ne,G=(a.start+N)*3,O=.22,$=.08,de=(j-r[G])*O,be=(q-r[G+2])*O,Ee=(w-r[G+1])*$;r[G]+=de,c[G]+=de,r[G+2]+=be,c[G+2]+=be,r[G+1]+=Ee,c[G+1]+=Ee}let S=a.neck,P=r[(a.start+S)*3+1],k=a.sp.radius,I=a.lift*k*(a.sp.id==="gaboon"?0:1.2)+a.climb*(.06+k*1.2);for(let N=0;N<S;N++){let K=(a.start+N)*3+1,ne=1-N/S,j=P+I*ne*ne*(3-2*ne);if(r[K]<j){let w=(j-r[K])*.12;r[K]+=w,c[K]+=w}}}function Z(a=bt){u+=a;let v=.985;for(let f of t){let m=f.start*3;f.hx0=r[m],f.hz0=r[m+2]}for(let f=0;f<s;f++){let m=f*3,B=t[p[f]].held>=0?v:h[f]===0?0:.55,fe=(r[m]-c[m])*B,X=(r[m+1]-c[m+1])*v,A=(r[m+2]-c[m+2])*B;c[m]=r[m],c[m+1]=r[m+1],c[m+2]=r[m+2],r[m]+=fe,r[m+1]+=X-14*a*a,r[m+2]+=A}t.forEach((f,m)=>H(f,m,a));for(let f of t)se(f);if(le.snake>=0){let f=(t[le.snake].start+le.node)*3;r[f]+=(le.x-r[f])*.6,r[f+1]+=(le.y-r[f+1])*.6,r[f+2]+=(le.z-r[f+2])*.6}for(let f=0;f<Ko;f++)he(),J(),Ae(),he(),ae();if(he(),le.snake>=0){let f=t[le.snake],m=(f.start+le.node)*3,U=Math.max(le.y,Ye(le.x,le.z)+l[m/3]),B=le.x-r[m],fe=U-r[m+1],X=le.z-r[m+2],A=Math.hypot(B,fe,X),M=.05;A>M&&(B*=M/A,fe*=M/A,X*=M/A),r[m]+=B,r[m+1]+=fe,r[m+2]+=X;for(let F=0;F<6;F++)pe(f,le.node)}for(let f=0;f<s;f++){let m=f*3,U=t[p[f]].held>=0?.06:.022,B=r[m]-c[m],fe=r[m+1]-c[m+1],X=r[m+2]-c[m+2],A=Math.hypot(B,fe,X);if(A>U){let M=U/A;r[m]=c[m]+B*M,r[m+1]=c[m+1]+fe*M,r[m+2]=c[m+2]+X*M}r[m+1]-c[m+1]>.012&&(c[m+1]=r[m+1]-.012)}for(let f of t){if(f.held>=0||f.want<1e-5){f.climb*=.97;continue}let m=f.start*3,U=((r[m]-f.hx0)*Math.cos(f.heading)+(r[m+2]-f.hz0)*Math.sin(f.heading))/f.want;f.block+=((U<.45?1:0)-f.block)*.06,f.climb+=((f.block>.35?1:0)-f.climb)*(f.block>.35?.05:.015),f.adv+=(Math.max(0,U)*f.want/a-f.adv)*.08,f.stuck=f.block>.8?f.stuck+a:0,f.stuck>2.5&&(f.bias=i()<.5?-1:1,f.biasT=3,f.stuck=0)}for(let f of t)if(f.held>=0){let m=f.start*3,U=m+3;f.heading=Math.atan2(r[m+2]-r[U+2],r[m]-r[U])}}let ce=0;function me(a){ce+=Math.min(a,.1);let v=0;for(;ce>=bt&&v<4;)Z(bt),ce-=bt,v++;return v===4&&(ce=0),v}function ge(a,v,f,m,U,B,fe=1.25){let X=null;for(let A=0;A<s;A++){let M=r[A*3]-a,F=r[A*3+1]-v,y=r[A*3+2]-f,x=M*m+F*U+y*B;if(x<=0)continue;let S=M-m*x,P=F-U*x,k=y-B*x,I=l[A]*fe,N=S*S+P*P+k*k;if(N>I*I)continue;let K=x-Math.sqrt(I*I-N)/fe;(!X||K<X.t)&&(X={t:K,snake:p[A],node:h[A],x:a+m*K,y:v+U*K,z:f+B*K})}return X}function ee(a,v,f,m,U){let B=t[a];B.held=v,B.pause=0,le.snake=a,le.node=v,le.x=f,le.y=m,le.z=U}function ye(a,v,f){le.x=a,le.y=v,le.z=f}function we(){if(le.snake<0)return;let a=t[le.snake];a.held=-1;let v=a.start*3,f=v+3;a.heading=Math.atan2(r[v+2]-r[f+2],r[v]-r[f]),a.pause=.6,a.liftTarget=.5,b(a),le.snake=-1,le.node=-1}function Te(a,v=0,f=0,m=0){xe.active=a,xe.x=v,xe.y=f,xe.z=m}function _(){return Array.from(r,a=>Math.round(a*1e3))}function Me(a){if(!a||a.length!==r.length)return!1;for(let v=0;v<r.length;v++)r[v]=a[v]/1e3;c.set(r);for(let v of t){let f=v.start*3,m=f+3;v.heading=Math.atan2(r[f+2]-r[m+2],r[f]-r[m]),v.held=-1,v.pause=0,v.lift=0,v.climb=0,v.block=0,v.stuck=0,b(v)}return!0}function ke(a){let v=Math.round(a/bt);for(let f=0;f<v;f++)Z(bt)}function Ce(a){let v=t[a],f=v.start*3;return{x:r[f],y:r[f+1],z:r[f+2]}}function je(){let a=1/0,v=-1/0,f=0;for(let m=0;m<s;m++)a=Math.min(a,r[m*3+1]),v=Math.max(v,r[m*3+1]),f=Math.max(f,Math.hypot(r[m*3],r[m*3+2]));return{minY:a,maxY:v,maxR:f}}return{snakes:t,pos:r,rad:l,owner:p,index:h,total:s,pointer:xe,grab:le,get time(){return u},step:Z,update:me,warmup:ke,save:_,restore:Me,pick:ge,startGrab:ee,moveGrab:ye,endGrab:we,setPointer:Te,headOf:Ce,bounds:je,radiusAt:E}}var Lt=`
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
`;function eo({shadowSize:e=2048}={}){let n=[-2.4,4.2,1.8],o=[2.2,2,-3.2],i=l=>{let d=Math.hypot(l[0],l[1],l[2]);return[l[0]/d,l[1]/d,l[2]/d]},t=(l,d)=>De(l).map(p=>p*d),s=De("#0a0908"),r=new nt;return r.ortho(-2.4,2.4,-2.4,2.4,.5,10),r.place(n,[0,0,0]),{uniforms:{uKeyDir:{value:i(n)},uKeyLight:{value:t("#ffe2c0",3.2)},uRimDir:{value:i(o)},uRimLight:{value:t("#bcd2ff",2.8)},uSkyLight:{value:t("#9fb0c8",.42)},uGroundLight:{value:t("#3a2616",.42)},uKeyVP:{value:Se.copy(Se.create(),r.viewProjection)},tKeyShadow:{value:null},uKeyShadow:{value:[1/e,.012,0]},uStudio:{value:.62},uFog:{value:[s[0],s[1],s[2],.16]}},shadowCamera:r,shadowSize:e,background:s}}var Vo={python:1.12,milk:.98,gtp:1.25,rainbow:1.08,sunbeam:.96,gaboon:1.5,bluecoral:.9,mandarin:.96},Yo={python:.72,milk:.74,gtp:.8,rainbow:.72,sunbeam:.7,gaboon:.66,bluecoral:.72,mandarin:.74},Xo={python:.46,milk:.4,gtp:.48,rainbow:.44,sunbeam:.42,gaboon:.5,bluecoral:.44,mandarin:.4},to={python:1.8,milk:2.6,gtp:1.4,rainbow:2,sunbeam:2.6,gaboon:1.3,bluecoral:2.6,mandarin:2.6},ro={python:44,milk:26,gtp:40,rainbow:38,sunbeam:22,gaboon:36,bluecoral:18,mandarin:24},Jo={python:.2,milk:.25,gtp:.23,rainbow:.2,sunbeam:.16,gaboon:.19,bluecoral:.17,mandarin:.2},Zo={python:.4,milk:.4,gtp:.38,rainbow:.4,sunbeam:.4,gaboon:.36,bluecoral:.42,mandarin:.4},$o={python:.36,milk:.34,gtp:.4,rainbow:.36,sunbeam:.4,gaboon:.5,bluecoral:.34,mandarin:.34},yn=(e,n,o)=>{let i=Math.min(1,Math.max(0,(o-e)/(n-e)));return i*i*(3-2*i)};function xn(e,n){let o=e.radius,i=e.length,t=e.headLen*o,s=Vo[e.id]??1,r=Yo[e.id]??.74,c=Xo[e.id]??.42,l,d,p,h=n/t;if(h<=1)l=o*(c+(s-c)*Math.pow(yn(0,.82,h),.75)),d=o*(.36+(r-.36)*yn(0,.62,h)),p=.62;else if(h<=1.7){let g=yn(1,1.7,h);l=o*(s+(.86-s)*g),d=o*(r+(.826-r)*g),p=.62+(.86-.62)*g}else{let g=n/i,C=1.7*t/i,R=Math.sin(Math.PI*Math.min(1,Math.max(0,(g-C)/(.8-C))));l=o*(.86+.14*R),d=l*.96,p=.86}let T=n/i;if(T>.76){let g=Math.pow(Math.max(0,(1-T)/.24),.72);l*=Math.max(g,0),d*=Math.max(g,0)}let E=Math.sqrt(Math.min(1,n/(.32*o))),b=Math.sqrt(Math.min(1,(i-n)/(.08*o)));return[l*E*b,d*E*b,p]}var no=`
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
`,oo=e=>De(e).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));function or(e,n,o){let i=ro[e.id]??30,t={...o.uniforms,uCurve:{value:null},uBreath:{value:1},uPattern:{value:e.pattern},uK:{value:i},uRowsTotal:{value:1},uHeadRows:{value:1},uKeel:{value:e.keel},uHeadS:{value:e.headLen*e.radius},uHeadK:{value:Math.max(8,2*Math.round(i/(to[e.id]??2.6)/2))},uHeadLen:{value:(to[e.id]??2.6)*.85},uBelly:{value:oo(e.belly)},uDetail:{value:1},uEyeS:{value:e.headLen*e.radius*(Zo[e.id]??.36)},uEyeTh:{value:Math.asin($o[e.id]??.45)},uEyeR:{value:(Jo[e.id]??.2)*e.radius},uIris:{value:oo(e.iris)},uSlit:{value:e.pupil==="slit"?1:0},uCoat:{value:[e.rough,e.coat,.12+e.rough*.25,e.iridescence]}},s=Ke({vertex:no,fragment:tr,uniforms:t}),r=Ke({vertex:no,fragment:nr,uniforms:t,cull:"front",polygonOffset:[1,1]});return{mat:s,depth:r,uniforms:t}}function rr(e,n){let o=e.length,i=e.headLen*e.radius,t=Math.min(o*.3,i*2.2),s=Math.max(26,Math.round(n*.16)),r=[];for(let l=0;l<s;l++){let d=l/s;r.push((d*d*.35+d*.65)*t/o)}let c=n;for(let l=0;l<=c;l++)r.push((t+(o-t)*(l/c))/o);return r}function io(e,n,o,{quality:i,light:t,limit:s=!0}){let r=o.snakes[n],c=i==="high",l=c?26:18,d=Math.round((r.n-1)*(c?3:2)),p=rr(e,d),h=p.length,T=ro[e.id]??30,E=new Float32Array(h*4),b=new Float32Array(h),g=0;for(let y=0;y<h;y++){let x=p[y]*e.length,[S,P,k]=xn(e,x);b[y]=k;let I=.004,[N]=xn(e,Math.min(e.length,x+I));if(y>0){let K=p[y-1]*e.length,ne=Math.max(.55*e.radius,(S+P)*.5);g+=(x-K)/(2*Math.PI*ne/T*.84)}E[y*4]=S,E[y*4+1]=P,E[y*4+2]=-(N-S)/I,E[y*4+3]=g}let C=p.findIndex(y=>y*e.length>e.headLen*e.radius),R=h*(l+1),z=new Float32Array(R),V=new Float32Array(R),oe=new Float32Array(R*4),ie=new Float32Array(R*2),L=new Float32Array(R);for(let y=0;y<h;y++)for(let x=0;x<=l;x++){let S=y*(l+1)+x;z[S]=y,V[S]=x/l,oe.set(E.subarray(y*4,y*4+4),S*4),ie[S*2]=p[y],ie[S*2+1]=p[y]*e.length,L[S]=b[y]}let re=[];for(let y=0;y<h-1;y++)for(let x=0;x<l;x++){let S=y*(l+1)+x,P=S+l+1;re.push(S,P,S+1,P,P+1,S+1)}let ue=new Qe({attributes:{aRow:{data:z,size:1},aAng:{data:V,size:1},aProf:{data:oe,size:4},aTS:{data:ie,size:2},aBelly:{data:L,size:1}},index:R>65535?new Uint32Array(re):new Uint16Array(re)}),ve=new Float32Array(h*5*4),te=new Ze({width:h,height:5,data:ve,format:"rgba32f",filter:"nearest"}),{mat:Y,depth:D,uniforms:W}=or(e,n,t);W.uCurve.value=te,W.uRowsTotal.value=g,W.uHeadRows.value=E[Math.max(0,C)*4+3];let J=new Re(ue,Y);J.name="snake-"+e.id;let he=new Re(ue,D),ae=new Re(cr(),sr(t,e.tongue));ae.visible=!1,ae.quaternion=Be.create();let pe=new Re;pe.add(J,ae);let Ae=new Float32Array(h*3),xe=new Float32Array(h*3),le=new Float32Array(h*3),u=new Float32Array(h*3),H=0,se=new Float32Array(h*3),Z=new Float32Array(h*3),ce=!1,me=[0,0,0],ge=[0,0,0],ee=new Float32Array(r.n*3),ye=new Float32Array(r.n*3),we=Math.round(Math.min(10,Math.max(2,(e.radius/r.spacing)**2*1.2)));function Te(){let y=r.n,x=o.pos;for(let S=0;S<y;S++)for(let P=0;P<3;P++)ee[S*3+P]=x[(r.start+S)*3+P];for(let S=0;S<we;S++){for(let P=0;P<y;P++)for(let k=0;k<3;k++){let I=ee[Math.max(0,P-1)*3+k],N=ee[P*3+k],K=ee[Math.min(y-1,P+1)*3+k];ye[P*3+k]=P<=r.nHead||P===y-1?N:(I+2*N+K)*.25}ee.set(ye)}}let _=new Float32Array(r.n*3),Me=new Float32Array(r.n),ke=new Float32Array(r.n),Ce=!1;for(let y=0;y<r.n;y++){let x=e.radius*.6;for(let P=-1;P<=1;P++)x=Math.max(x,xn(e,Math.min(e.length,Math.max(0,(y+P)*r.spacing)))[0]);let S=Math.min(.9,r.spacing/(1.9*x));Me[y]=r.spacing*Math.sin(S/2),ke[y]=r.spacing/S}let je=[2,3,5,8],a=je.map(y=>{let x=new Float32Array(r.n);for(let S=0;S<r.n;S++){let P=Math.max(ke[S],ke[Math.min(r.n-1,S+y)]);x[S]=2*P*Math.sin(Math.min(Math.PI/2,y*r.spacing/(2*P)))*.985}return x});function v(y,x,S,P){let k=(P??Math.min(y-1,x+Math.max(2,Math.round(x*.6))))*3,I=_[0]-_[k],N=_[1]-_[k+1],K=_[2]-_[k+2],ne=Math.hypot(I,N,K)||1;I/=ne,N/=ne,K/=ne;for(let j=1;j<=x;j++)_[j*3]=_[0]-I*j*S,_[j*3+1]=_[1]-N*j*S,_[j*3+2]=_[2]-K*j*S}function f(y){let x=r.n,S=Math.min(x-3,r.nHead),P=r.spacing;for(let k=0;k<y;k++){v(x,S,P);for(let I=je.length-1;I>=0;I--){let N=je[I],K=a[I];for(let ne=Math.max(0,S-N+1);ne<x-N;ne++){let j=ne*3,w=j+N*3,q=_[w]-_[j],G=_[w+1]-_[j+1],O=_[w+2]-_[j+2],$=Math.hypot(q,G,O);if($>=K[ne])continue;$<1e-7&&(q=_[j]-_[Math.max(0,j-3)],G=_[j+1]-_[Math.max(1,j-2)],O=_[j+2]-_[Math.max(2,j-1)],$=Math.hypot(q,G,O)||1);let de=(K[ne]-$)/$,be=ne<=S?0:.5,Ee=1-be;_[j]-=q*de*be,_[j+1]-=G*de*be,_[j+2]-=O*de*be,_[w]+=q*de*Ee,_[w+1]+=G*de*Ee,_[w+2]+=O*de*Ee}}for(let I=S;I<x-1;I++){let N=k&1?x-1-I+S:I;if(N<S||N>x-2)continue;let K=(N-1)*3,ne=N*3,j=(N+1)*3,w=_[ne]-(_[K]+_[j])*.5,q=_[ne+1]-(_[K+1]+_[j+1])*.5,G=_[ne+2]-(_[K+2]+_[j+2])*.5,O=Math.hypot(w,q,G);if(O<=Me[N]||O<1e-9)continue;let $=(O-Me[N])/O,de=.25,be=.5,Ee=.25;N===S?(de=0,be=0,Ee=1.6):N===S+1&&(de=0,be=.6,Ee=.4),_[ne]-=w*$*be,_[ne+1]-=q*$*be,_[ne+2]-=G*$*be,_[K]+=w*$*de,_[K+1]+=q*$*de,_[K+2]+=G*$*de,_[j]+=w*$*Ee,_[j+1]+=q*$*Ee,_[j+2]+=G*$*Ee}for(let I=S;I<x-1;I++){let N=I*3,K=N+3,ne=_[K]-_[N],j=_[K+1]-_[N+1],w=_[K+2]-_[N+2],q=Math.hypot(ne,j,w)||1e-9,G=(q-P)/q,O=I===S?0:.5,$=1-O;_[N]+=ne*G*O,_[N+1]+=j*G*O,_[N+2]+=w*G*O,_[K]-=ne*G*$,_[K+1]-=j*G*$,_[K+2]-=w*G*$}}}let m=new Float32Array(r.n*3);function U(y){let x=r.n;if(!Ce){_.set(ee),f(120),m.set(_),Ce=!0;return}_[0]=ee[0],_[1]=ee[1],_[2]=ee[2];for(let P=3;P<x*3;P++)_[P]+=(ee[P]-_[P])*.4;f(8);let S=(r.held>=0?4:1.3)*y;for(let P=0;P<x*3;P+=3){let k=_[P]-m[P],I=_[P+1]-m[P+1],N=_[P+2]-m[P+2],K=Math.hypot(k,I,N);if(K>S){let ne=S/K;_[P]=m[P]+k*ne,_[P+1]=m[P+1]+I*ne,_[P+2]=m[P+2]+N*ne}}{let P=Math.min(x-3,r.nHead);v(x,P,r.spacing,P)}m.set(_)}function B(y,x,S){let P=r.n,k=_,I=0,N=Math.min(P-2,Math.max(0,Math.floor(y))),K=Math.min(1,Math.max(0,y-N)),ne=Math.max(0,N-1),j=Math.min(P-1,N+1),w=Math.min(P-1,N+2),q=K*K,G=q*K;for(let O=0;O<3;O++){let $=k[(I+ne)*3+O],de=k[(I+N)*3+O],be=k[(I+j)*3+O],Ee=k[(I+w)*3+O];x[S+O]=.5*(2*de+(-$+be)*K+(2*$-5*de+4*be-Ee)*q+(-$+3*de-3*be+Ee)*G)}}function fe(y){let x=r.n;Te();let S=Math.min(.05,Math.max(1/120,y-H||1/60));H=y,s?U(S):_.set(ee);for(let w=0;w<h;w++)B(p[w]*(x-1),Ae,w*3);for(let w=0;w<h;w++){let q=Math.max(0,w-1),G=Math.min(h-1,w+1),O=Ae[G*3]-Ae[q*3],$=Ae[G*3+1]-Ae[q*3+1],de=Ae[G*3+2]-Ae[q*3+2],be=Math.hypot(O,$,de)||1;u[w*3]=O/be,u[w*3+1]=$/be,u[w*3+2]=de/be}let P=!ce,k=0,I=1,N=0;for(let w=0;w<h;w++){let q=u[w*3],G=u[w*3+1],O=u[w*3+2];w===0&&!P&&(k=se[0],I=se[1],N=se[2]);let $=k*q+I*G+N*O;k-=q*$,I-=G*$,N-=O*$;let de=Math.hypot(k,I,N);if(de<1e-4){let Ie=Math.abs(q)<.9?1:0,Xe=Ie?0:1;k=Xe*O-0,I=0*q-Ie*O,N=Ie*G-Xe*q,de=Math.hypot(k,I,N)||1}k/=de,I/=de,N/=de,!P&&w>0&&K(q,G,O,se[w*3],se[w*3+1],se[w*3+2],.5,3.2);let be=-q*G,Ee=1-G*G,Ge=-O*G,He=Math.hypot(be,Ee,Ge);if(He>.15){let Ie=(P&&w===0?1:w===0?.06:.22)*Math.min(1,He*He*1.4);K(q,G,O,be/He,Ee/He,Ge/He,Ie,P&&w===0?3.2:.3)}le[w*3]=k,le[w*3+1]=I,le[w*3+2]=N,xe[w*3]=G*N-O*I,xe[w*3+1]=O*k-q*N,xe[w*3+2]=q*I-G*k}se.set(le),ce=!0;function K(w,q,G,O,$,de,be,Ee){let Ge=O*w+$*q+de*G;O-=w*Ge,$-=q*Ge,de-=G*Ge;let He=Math.hypot(O,$,de);if(He<1e-4)return;O/=He,$/=He,de/=He;let Ie=I*de-N*$,Xe=N*O-k*de,Ue=k*$-I*O,Q=Math.atan2(Ie*w+Xe*q+Ue*G,k*O+I*$+N*de),_e=Math.max(-Ee,Math.min(Ee,Q*be)),Ne=Math.cos(_e),it=Math.sin(_e),Qt=q*N-G*I,vt=G*k-w*N,Wt=w*I-q*k,ft=k*Ne+Qt*it,at=I*Ne+vt*it,dt=N*Ne+Wt*it,wt=Math.hypot(ft,at,dt)||1;k=ft/wt,I=at/wt,N=dt/wt}for(let w=0;w<h;w++){ve[w*4]=Ae[w*3],ve[w*4+1]=Ae[w*3+1],ve[w*4+2]=Ae[w*3+2];let q=(h+w)*4,G=(2*h+w)*4,O=(3*h+w)*4;ve[q]=xe[w*3],ve[q+1]=xe[w*3+1],ve[q+2]=xe[w*3+2],ve[G]=le[w*3],ve[G+1]=le[w*3+1],ve[G+2]=le[w*3+2],ve[O]=u[w*3],ve[O+1]=u[w*3+1],ve[O+2]=u[w*3+2]}for(let w=0;w<h;w++){let q=Math.max(0,w-1),G=Math.min(h-1,w+1),O=Math.hypot(Ae[G*3]-Ae[q*3],Ae[G*3+1]-Ae[q*3+1],Ae[G*3+2]-Ae[q*3+2])||1;Z[w*3]=(u[G*3]-u[q*3])/O,Z[w*3+1]=(u[G*3+1]-u[q*3+1])/O,Z[w*3+2]=(u[G*3+2]-u[q*3+2])/O}for(let w=0;w<3;w++){let q=Z[0],G=Z[1],O=Z[2];for(let $=1;$<h-1;$++){let de=Z[$*3],be=Z[$*3+1],Ee=Z[$*3+2];Z[$*3]=(q+2*de+Z[$*3+3])*.25,Z[$*3+1]=(G+2*be+Z[$*3+4])*.25,Z[$*3+2]=(O+2*Ee+Z[$*3+5])*.25,q=de,G=be,O=Ee}}for(let w=0;w<h;w++){let q=(4*h+w)*4;ve[q]=Z[w*3],ve[q+1]=Z[w*3+1],ve[q+2]=Z[w*3+2]}te.touch(),W.uBreath.value=1+.02*Math.sin(y*(1.1+n*.07)+n);let ne=r.flick,j=ne>0?Math.sin(Math.PI*Math.min(1,(1-ne)*1.15)):0;if(ae.visible=j>.03,ae.visible){let w=A(.1*e.radius/e.length),q=Math.sin(y*34+n)*.3*j;for(let O=0;O<3;O++)ge[O]=w.dr[O],me[O]=-w.t[O]+w.dr[O]*(-.18+q);Be.look(ae.quaternion,me,ge);for(let O=0;O<3;O++)ae.position[O]=w.p[O]-w.dr[O]*e.radius*.07;let G=e.radius*1.25;ae.scale[0]=G*(.55+.45*j),ae.scale[1]=G,ae.scale[2]=e.radius*1.5*j}}let X={p:[0,0,0],sd:[0,0,0],dr:[0,0,0],t:[0,0,0]};function A(y){let x=0,S=h-1;for(;S-x>1;){let k=x+S>>1;p[k]<=y?x=k:S=k}let P=p[S]>p[x]?Math.min(1,Math.max(0,(y-p[x])/(p[S]-p[x]))):0;for(let k=0;k<3;k++)X.p[k]=Ae[x*3+k]+(Ae[S*3+k]-Ae[x*3+k])*P,X.sd[k]=xe[x*3+k]+(xe[S*3+k]-xe[x*3+k])*P,X.dr[k]=le[x*3+k]+(le[S*3+k]-le[x*3+k])*P,X.t[k]=u[x*3+k]+(u[S*3+k]-u[x*3+k])*P;return X}function M(){let y=A(e.headLen*e.radius*.45/e.length);return{x:y.p[0]+y.dr[0]*e.radius*.3,y:y.p[1]+y.dr[1]*e.radius*.3,z:y.p[2]+y.dr[2]*e.radius*.3}}function F(){ue.dispose(),te.dispose(),ae.geometry.dispose()}return{sp:e,k:n,group:pe,mesh:J,shadow:he,update:fe,headPoint:M,frameAt:A,dispose:F,rows:h,verts:R,chain:_}}var ir=`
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
`;function sr(e,n){return Ke({vertex:ir,fragment:ar,uniforms:{...e.uniforms,uColor:{value:De(n)}},cull:"none"})}function cr(){let o=[],i=[];for(let s of[1,-1]){let r=o.length/3;for(let c=0;c<=14;c++){let l=c/14,d=Math.pow(Math.max(0,(l-.58)/.42),1.3),p=-.05*Math.sin(Math.PI*l)+.07*d,h=s*(.012+.16*d),T=.05*(1-.9*l*l);for(let E=0;E<5;E++){let b=E/5*Math.PI*2;o.push(h-Math.cos(b)*T,p+Math.sin(b)*T*.55,l)}}for(let c=0;c<14;c++)for(let l=0;l<5;l++){let d=r+c*5+l,p=r+c*5+(l+1)%5,h=d+5,T=p+5;i.push(d,h,p,p,h,T)}}let t=new Float32Array(o.length);for(let s=0;s<i.length;s+=3){let r=i[s]*3,c=i[s+1]*3,l=i[s+2]*3,d=o[c]-o[r],p=o[c+1]-o[r+1],h=o[c+2]-o[r+2],T=o[l]-o[r],E=o[l+1]-o[r+1],b=o[l+2]-o[r+2],g=p*b-h*E,C=h*T-d*b,R=d*E-p*T;for(let z of[r,c,l])t[z]+=g,t[z+1]+=C,t[z+2]+=R}for(let s=0;s<t.length;s+=3){let r=Math.hypot(t[s],t[s+1],t[s+2])||1;t[s]/=r,t[s+1]/=r,t[s+2]/=r}return new Qe({attributes:{position:{data:new Float32Array(o)},normal:{data:t}},index:new Uint16Array(i)})}function ao(e,n,{repeat:o=!1}={}){let i=document.createElement("canvas");i.width=i.height=e;let t=i.getContext("2d",{willReadFrequently:!0});n(t,e);let s=t.getImageData(0,0,e,e).data;return new Ze({width:e,height:e,data:new Uint8Array(s.buffer,s.byteOffset,s.byteLength),format:"srgb8",wrap:o?"repeat":"clamp",mipmap:!0})}function lr(e){return ao(512,(n,o)=>{n.fillStyle="#16110d",n.fillRect(0,0,o,o);for(let i=0;i<7e3;i++){let t=e()*o,s=e()*o,r=.8+e()*3.2,c=8+e()*16;n.fillStyle=`hsl(${18+e()*16}, ${18+e()*20}%, ${c}%)`,n.globalAlpha=.3+e()*.5,n.beginPath(),n.ellipse(t,s,r,r*(.4+e()*.6),e()*3.14,0,6.283),n.fill()}n.globalAlpha=1},{repeat:!0})}function ur(){let e=jt(11);return ao(256,(n,o)=>{n.clearRect(0,0,o,o);let i=n.createLinearGradient(0,0,o,0);i.addColorStop(0,"#d7c4a0"),i.addColorStop(1,"#f2e6cc"),n.fillStyle=i,n.beginPath(),n.moveTo(8,o/2),n.bezierCurveTo(o*.3,o*.02,o*.75,o*.08,o-6,o/2),n.bezierCurveTo(o*.75,o*.92,o*.3,o*.98,8,o/2),n.fill(),n.strokeStyle="rgba(80,55,35,0.55)",n.lineWidth=3,n.beginPath(),n.moveTo(8,o/2),n.lineTo(o-10,o/2),n.stroke(),n.lineWidth=1.4;for(let t=1;t<9;t++){let s=t/9*o*.9;n.beginPath(),n.moveTo(s,o/2),n.quadraticCurveTo(s+18,o/2-30,s+34,o*.2+t*2),n.stroke(),n.beginPath(),n.moveTo(s,o/2),n.quadraticCurveTo(s+18,o/2+30,s+34,o*.8-t*2),n.stroke()}for(let t=0;t<400;t++)n.fillStyle=`rgba(60,40,25,${e()*.25})`,n.fillRect(e()*o,e()*o,2,2)})}var fr=`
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
`,hr=(e,n,o)=>{let i=t=>{let s=(t+e*12)%12,r=n*Math.min(o,1-o);return o-r*Math.max(-1,Math.min(s-3,9-s,1))};return[i(0),i(8),i(4)]};function so(e,{quality:n,seed:o=3}){let i=jt(o),t=n==="high",s=new Re,r=(D,W={},J={})=>Ke({vertex:fr,fragment:dr,defines:W,uniforms:{...e.uniforms,uColor:{value:De(D.color??"#ffffff")},uRough:{value:D.roughness??1},tMap:{value:D.map??null}},...J}),c=t?160:96,l=c+1,d=12/c,p=new Float32Array(l*l*3),h=new Float32Array(l*l*3),T=(D,W)=>Ye(D,W)+Math.sin(D*7.1+W*3.3)*.006+Math.sin(D*17.3-W*13.1)*.003-.004;for(let D=0;D<l;D++)for(let W=0;W<l;W++){let J=(D*l+W)*3,he=(W/c-.5)*12,ae=(D/c-.5)*12;p[J]=he,p[J+1]=T(he,ae),p[J+2]=ae;let pe=(T(he-d,ae)-T(he+d,ae))/(2*d),Ae=(T(he,ae-d)-T(he,ae+d))/(2*d),xe=Math.hypot(pe,1,Ae);h[J]=pe/xe,h[J+1]=1/xe,h[J+2]=Ae/xe}let E=new Uint32Array(c*c*6);for(let D=0,W=0;D<c;D++)for(let J=0;J<c;J++){let he=D*l+J,ae=he+1,pe=he+l,Ae=pe+1;E[W++]=he,E[W++]=pe,E[W++]=ae,E[W++]=ae,E[W++]=pe,E[W++]=Ae}let b=lr(i);s.add(new Re(new Qe({attributes:{position:{data:p},normal:{data:h}},index:E}),r({map:b,roughness:.96,color:"#b8a898"},{SOIL:1})));let g=Se.create(),C=Be.create(),R=Be.create(),z=[1,0,0],V=[0,1,0],oe=[0,0,1],ie=(D,W,J)=>(Be.fromAxisAngle(C,z,D),Be.multiply(C,C,Be.fromAxisAngle(R,V,W)),Be.multiply(C,C,Be.fromAxisAngle(R,oe,J)));function L(D,W,J,he,ae,pe){let Ae=new Float32Array(he*16),xe=pe?new Float32Array(he*3):null;for(let u=0;u<he;u++){let H=ae(u);Ae.set(Se.compose(g,H.at,ie(H.turn[0],H.turn[1],H.turn[2]),H.size),u*16),xe&&xe.set(H.tint,u*3)}let le={position:{data:new Float32Array(D)},normal:{data:on(D,W)},instanceMatrix:{data:Ae,size:16,instanced:!0}};xe&&(le.instanceColor={data:xe,size:3,instanced:!0}),s.add(new Re(new Qe({attributes:le,instances:he}),J))}let re=[],ue=8,ve=2,te=(D,W)=>{let J=D/ue-.5,he=(W/ve-.5)*.5;return[J,-Math.abs(he)*.35+J*J*.18,he]};for(let D=0;D<ve;D++)for(let W=0;W<ue;W++){let J=te(W,D),he=te(W+1,D),ae=te(W+1,D+1),pe=te(W,D+1);re.push(...J,...ae,...he,...J,...pe,...ae)}let Y=["#6a4426","#55351e","#7d5530","#3f2a1a","#5f3220","#6f6442","#4a3a24"];return L(re,180,r({map:ur(),roughness:.85},{LEAF:1},{cull:"none"}),t?340:180,()=>{let D=.3+Math.pow(i(),.8)*3.8,W=i()*Math.PI*2,J=Math.cos(W)*D,he=Math.sin(W)*D,ae=.14+i()*.22,pe=[J,Ye(J,he)+.008+i()*.02,he],Ae=[(i()-.5)*.5,i()*Math.PI*2,(i()-.5)*.4],xe=[ae,ae,ae*(.8+i()*.4)],le=De(Y[Math.floor(i()*Y.length)]),u=.6+i()*.5;return{at:pe,turn:Ae,size:xe,tint:[le[0]*u,le[1]*u,le[2]*u]}},!0),L(nn(en(.018,1,6,{top:.012}),Math.PI/2),70,r({color:"#3b2a1e",roughness:.9}),t?60:30,()=>{let D=.8+i()*3.4,W=i()*Math.PI*2,J=Math.cos(W)*D,he=Math.sin(W)*D,ae=.25+i()*.7,pe=[0,i()*Math.PI*2,(i()-.5)*.1];return{at:[J,Ye(J,he)+.012,he],turn:pe,size:[ae,.7+i()*.8,.7+i()*.8]}},!1),L(tn(1,2),180,r({color:"#6d655c",roughness:.7}),36,()=>{let D=1.6+i()*2.8,W=i()*Math.PI*2,J=Math.cos(W)*D,he=Math.sin(W)*D,ae=.03+i()*.07,pe=[i()*3,i()*3,i()*3],Ae=[ae*(1+i()*.6),ae*.6,ae];return{at:[J,Ye(J,he)+ae*.3,he],turn:pe,size:Ae,tint:hr(.08,.08+i()*.1,.28+i()*.25)}},!0),{root:s,fog:{get density(){return e.uniforms.uFog.value[3]},set density(D){e.uniforms.uFog.value[3]=D}}}}var zt={seed:7,counts:[101,66,73,78,59,56,63,61],q:"ov96ApoDi/9uAmQDdf9gAiwDY/9QAvQCU/8/ArwCQP8vAoQCLf8gAk0CGf8SAhUCBv8DAt4B+f71AaQB7v7wAWkB3/7zAS4Bx/75AfcApP74AcYAef7rAZ4ASv7SAYMAG/6vAXYA8P2FAXgAyf1aAYgAo/02AaQAf/0aAcsAZf3+APoAWf3gACsBW/3CAF8BWv2wAJcBSv2oANEBJf2sAAAC8fyzAB0Ctvy8ACQCfPzCABYCR/zHAPoBG/zLANEB+PvNAKEB3fvOAGsBzPvOADIBxfvNAPYAuvvNALsAs/vNAIAAtvvLAEQAxvvJAAoA4/vEANf/Dfy/AK3/Qfy4AJH/e/ywAIP/tvypAIL/8fyiAIf/LP2cAIH/ZP2WAGz/lf2SAEv/vv2QAB//3f2PAOz+9P2PALX+D/6PAH/+M/6PAE/+Xv6PACb+kf6OAAb+yf6MAPP9Bf+JAO79QP+HAPP9e/+FAOz9sv+GANb96v+GAMP9IgCHAK39UwCKAI39fACOAGP9mgCTAC/9qgCYAPf8rQCfALv8pAClAIH8pQCtAEb8swC1AAz8zQC9ANf78gDFAKn7IQHNAIX7WAHTAG37kgHYAGL7zgHcAGL7CQLeAG/7QALfAIb7cwLmAKT7pwLiAML71QLdAOj7+gLWABf8EgPOAE38GgPDAIf8EAO3AMH89AKqAPT8yAKeABv9kwKSADP9WAKIADr9HgJ+AET96QF0AF79wQFpAIj9qwFeAL/9qwFVAPr9wAFOADH+6AFJAF7+GwJGAHz+VgJFAIn+kgJFAIb+ywJEAHX+RwE3A5L+XwEEA6b+cgHNArX+fwGWAsr+lQFiAuD+tQE5Avz+4AEhAh7/EAIaAkL/RAIgAmL/eQIlAn//sQIbApf/5QIAAqT/DQPTAZ3/KQOnAX7/RgOMAVH/YAOHARr/bwOXAeL+bAO0Aa3+UwPUAYD+JgPuAWD+7gL/AVH+sgIDAlD+dwL1AVX+RALVAVb+IgKkAVf+FAJpAVv+AAI0AW/+3gENAYz+rwH7AK3+fAEAAc3+TgESAfD+IgEUARj/8QAHATj/ywD5AGT/sgDyAJr/lgDzAM//cAD7APz/VgAUASwASgA/AVUALQBrAXcAEwCCAaEA6P+GAcsAyP95AfwAuv9rATQBrf9xAW8Bnv9lAagBgf9OAdcBV/8xAfUBOP8EAQ4CLP/NAB8CF/+VABwC9v5pAAYCzP5SAOQBm/5QAMIBYv5QALEBNP5OAIwBGf5JAFcBBP5FACEB4f1BAPEAtP1AAMoAmv1VAJkAoP10AGYAt/13AC8A2P1dAAQA+f0xAO3/If4cAMb/4P9IASf9qP9RATz9dP9cAVH9QP9lAWn9Cv9sAX791v5zAZn9qv5+Ab/9i/6HAfH9eP6KASn+cv6LAWT+ZP6FAZ7+XP59Adn+Zf54ART/gf52AUj/rv57AW//4/6JAYb/F/+jAZP/Sf/DAZv/cv/uAZr/jP8iAoz/sP9MAnb/4P9oAmD/GAB0AlH/UgBtAkv/hwBTAkP/twA6Aiv/2QAaAgf/5gDyAd3+4QDGAbb+0wCTAZ3+vABhAYr+nAAwAYP+bwALAYH+PQDvAI/+FgDUALP+/f/GAOf+5//PAB7/y//gAFD/r//7AH3/mf8LAbL/jP8UAez/jP8TAScAnP8GAV8AuP/rAIwA1//BAKgA8/+OALUAGABlAMwAQgBNAO4AbQBJABcBnwBNADcB2ABSAEcBDQFoAFYBNAGLAHEBSwGwAJoBWQHEANABYgHCAAsCaAGsAEICXgGQAHYCQgF7AKgCFAFwAM0C2gBpANoCoQBiAMgCeQBZAJsCbgBQAGECgwBIACgCsABCAAEC6gA/APEBJgE+APcBXgE7AOUBigE2ALwBoQEwAIUBoAEoAEoBlgEfABABm//jAsYBuP/DAp0Bzf+iAnIB4v+DAkUB/f9kAhsBEABJAuoAHwA3ArQAKAAyAnsAMQAiAkMANwAGAhAAPQDcAef/RwC0Ab3/RwCZAYn/PACVAU//IAClARz/8/+xAff+vf+rAd7+iP+WAcr+WP92AcD+MP9KAcL+Fv8YAdP+Cv/iAOn+Cv+qAPz+C/97ACD/Av9eAFP/6P5VAIj/w/5aALb/qP5qAOj/m/6GABsAof6rAEoAtv7RAHIAyf7tAKIA4v77ANcAAv/4AAkBKP/lADUBTv/EAFQBff+nAGsBs/+cAIQB6f+sAJcBGgDPAJgBQwD1AIIBZQAOAVcBhQASASUBpwAFAfQAxwDrAMgA3ADGAJ0A5ACWAHgA7ABxAEoA/QBZABYAFQFSAOD/IQFUAKX/NwFVAG7/QAFXADL/NAFYAPf+BwFYAM/+ygBWAMn+lgBUAOf+dQBRABn/ZABPAFL/UwBOAIv/NABOAL3/BwBQAOP/z/9PAPb/mv9LAA4Abv9IADYAVf9GAGsAR/9EAKQAJf9CANUA8/5BAPUAuP5AAP4Af/4+AOwAUv48AMUANf44AJAADf42AGUA1/01AEsAm/01AEYAY/02AFkAKf01AGkA4/5WAoX/7f5OAkn//f4+AhL/Dv8yAtr+G/8wAp/+KP8gAmb+Lv8WAiv+Qf8TAvL9Zv8UAsL9hv8hApD9rv8dAmT93P8LAkL9DwDxATH9SADeATP9gwDgATr9twD6AUf93AAiAl/98wBHAoj9AwFbAr79IQF6Auf9RgGkAvz9cwHMAvv9nwHwAhX+1gHwAi7+DgLZAj7+RAK/AkD+dAKoAiP+kQKSAvP9lwJ2Ar79igJNApT9cgIcAnr9UwLpAW/9LwK6AWH9/gGYAVn9xAGJAVv9igGPAWv9XAGjAYz9NQGpAbn9BgG1Adz9zwDGAez9mgDeAfv9cwABAhn+ZAAuAj7+bQBfAmD+iQCOAnr+pQC7Apr+vwDbAsf+5gDmAvL+CgHYAiP/LAG3Akv/VAGKAl//egFfAnn/nwE4Apf/xgEUArf/7AHzAdz/CALQAQYAHAKrATIAMwKLAWAAVgKFAZEAVgC7AYwDaAC9AVMDegC+ARkDiQDFAd8ClQDMAaUCpADSAWsCtADXATICxADcAfgB0wDiAb8B4wDoAYUB8ADxAUsB+QDzAQ8B/gDtAdMABQHeAZkAFQHJAWMALQGtATQATAGIARAAbwFeAfn/mQE3Aer/xAEYAdD/5wH6AKv/EQLbAI7/QgK8AID/eAKjAIX/rwKWAJj/4QKWALj/CwOcAOL/KwOgABQAQQOjAEsAWgOmAIEAagOpALoAcAOrAPYAewOuADABkAOyAGgBpQO3AKABrQO7ANsBoQO9ABUCgAO8AEgCUAO4AGsCFQOxAHkC2gKpAHACpgKiAFQCfQKeACgCYwKbAPMBVAKTALoBUgKIAH8BXAJ+AEYBZAJ1AAsBXwJsANEASwJiAJoAJgJWAG0A9gFLAEwA0gFAAB4AvwE3AOb/wgEuAKv/1gEmAHT/4P9WArj+0v9EAoH+xf8hAlT+tf/xATb+rP+6ASL+uf+GAQj+3f9iAen9EgBaAc39TQBbAcn9gwBKAdr9uAAwAdn95wASAe79GQEMAQ3+RQEkAS3+YwFSAUX+dwF7AWz+iwGSAaD+rQGWAdH+3wGPAfP+GQKNAQP/TQKUASL/eQKTAUz/mgKKAX//pQKBAbn/mAJ/AfX/igKPAS4AiwKtAWIAgwLLAZcAgALWAdIAjwLSAQwBsQLAATsB4QKoAVgBFwOQAWIBUwOHAWQBjwONAWEBygOEAVoB/ANsAUMBJgRFATEBSAQUASsBVgTbAB0BUASoAAABRQSHANAAPQSAAJUALwR+AFwAHAR7ACQAAwR3AO//AwR4ALT/EQR5AHv/BAR5AEL/8gOWABH/5gPFAO7+yAPxANr+uwMbAbL+qgM/AYP+hANYAVz+VwNuAT3+KAODASD++gKbAQT+zwK8Aez9rALtAd39gAIdAub9VAJGAuX9OgJ0Atf94P7EAo0BAv/eAmMBJP/5AjgBT/8RAxQBg/8kA/sAvf8vA+4A+v8uA+cANQAfA+UAaAD9AukAmADZAuwA0QDGAukADQHGAuIARQG7As0AcwGiAq8AmwF8ApcAswFLApAAxgEWApUA4QHhAacA7AGpAbkA/AFvAbsAIwJBAbwAWwIrAcAAlQIwAcsAyAJOAdUA9gJ0Ac0ALAOPAc0AZwOYAdIAogOPAc0A1QN8AbQA+gNvAYcACwRxAU0ACASKARcA9AOnAeb/1gPJAb7/vQPvAZf/oAMUAm7/dwMpAkb/QgMvAin/DgMaAg//5wLvAfj+0AK7AeD+vQKSAb7+rgJ2AY7+pgJlAVb+lgJPAR7+dQI5Ae/9RQIkAdH9DQIQAcL90gEFAbv9lwH/ALD9YAEAAZj9LQEjAYH9AAE+AXD9zABUAV/9mQBYAT/9aQBPARz9TwA+Aej8SwA/Aa38aABLAXr8nQBUAV/81wBHAVz8"};function pr(e){let n=atob(e),o=new Uint8Array(n.length);for(let i=0;i<n.length;i++)o[i]=n.charCodeAt(i);return new Int16Array(o.buffer)}function co({species:e,quality:n,seed:o=zt?.seed??7,warmSeconds:i=9}){let t=$n(e,{seed:o}),s=!1;try{s=!!zt&&zt.counts.join()===t.snakes.map(z=>z.n).join()&&t.restore(pr(zt.q))}catch{s=!1}let r=eo({shadowSize:n==="high"?2048:1024}),c=so(r,{quality:n}),l=e.map((z,V)=>io(z,V,t,{quality:n,light:r})),d=new Re;d.add(c.root);for(let z of l)d.add(z.group);let p=new Re;for(let z of l)p.add(z.shadow);let h=s?40:Math.round(i*60),T=0;function E(z=12){let V=performance.now();for(;T<h&&performance.now()-V<z;)t.step(),T++;return T/h}let b=0,g=e.map((z,V)=>t.headOf(V));function C(z,V){t.update(z);for(let ie of l)ie.update(V);let oe=0;e.forEach((ie,L)=>{let re=t.headOf(L);oe+=Math.hypot(re.x-g[L].x,re.y-g[L].y,re.z-g[L].z),g[L]=re}),b+=(Math.min(1,oe/Math.max(z,.001)/1.4)-b)*Math.min(1,z*3)}function R(){return e.map((z,V)=>{let oe=t.headOf(V),ie=t.snakes[V];return{id:z.id,x:Math.round(oe.x*100)/100,y:Math.round(oe.y*100)/100,z:Math.round(oe.z*100)/100,state:ie.held>=0?"held":ie.pause>0?"resting":ie.curious>.2?"curious":"crawling"}})}return{sim:t,world:c,bodies:l,root:d,shadows:p,light:r,grown:s,get warm(){return T>=h},get activity(){return b},warmSlice:E,update:C,snapshot:R}}var mr=`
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
`;function lo({quality:e,nest:n}){let o=e==="high";return function({renderer:t,scene:s,camera:r}){let c=n.light,l=c.background,d=t.target(c.shadowSize,c.shadowSize,{depth:"shadow"});c.uniforms.tKeyShadow.value=d.depthTexture,c.uniforms.uKeyShadow.value[2]=1;let p={uFocus:{value:2},uAperture:{value:o?1.5:1.3},uMaxR:{value:20},uNear:{value:.05},uFar:{value:40},uUseAO:{value:o?1:0}},h=new Ze({width:1,height:1,data:new Uint8Array([255,255,255,255])}),T=kt(mr,{tDepth:{value:null},uProjInv:{value:r.inverseProjection},uRadius:{value:.09},uProjY:{value:1}}),E=kt(gr,{tColor:{value:null},tDepth:{value:null},tAO:{value:h},uTexel:{value:[0,0]},...p},{defines:{TAPS:o?96:56}}),b=kt(vr,{tColor:{value:null},tDepth:{value:null},tAO:{value:h},tDof:{value:null},uTime:{value:0},uExposure:{value:1.3},...p}),g=null,C=null,R=null,z=1,V=1,oe=1;function ie(){g?.dispose(),C?.dispose(),R?.dispose(),C=null;let L=Math.max(1,Math.round(z*oe)),re=Math.max(1,Math.round(V*oe));g=t.target(L,re,{depth:"texture",samples:4}),R=t.target(Math.ceil(L/2),Math.ceil(re/2));for(let ue of[E,b])ue.uniforms.tColor.value=g.texture,ue.uniforms.tDepth.value=g.depthTexture;E.uniforms.uTexel.value=[1/L,1/re],b.uniforms.tDof.value=R.texture,p.uMaxR.value=(o?24:16)*Math.max(.6,re/900),o&&(C=t.target(Math.ceil(L/2),Math.ceil(re/2),{format:"rgba8"}),T.uniforms.tDepth.value=g.depthTexture,E.uniforms.tAO.value=C.texture,b.uniforms.tAO.value=C.texture)}return{uniforms:p,render(L){g||ie(),b.uniforms.uTime.value+=L||.016,p.uNear.value=r.near,p.uFar.value=r.far,t.setTarget(d),t.clear(0,0,0,0),t.render(n.shadows,c.shadowCamera),t.setTarget(g),t.clear(l[0],l[1],l[2],1),t.render(s,r),C&&(T.uniforms.uProjY.value=r.projection[5],T.render(t,C)),E.render(t,R),b.render(t,null)},setPixelRatio(L){oe=L,g&&ie()},setSize(L,re){z=L,V=re,ie()},dispose(){g?.dispose(),C?.dispose(),R?.dispose(),d.dispose(),h.dispose()}}}}var Oe=class{constructor(n=0,o=0,i=0){this.x=n,this.y=o,this.z=i}set(n,o,i){return this.x=n,this.y=o,this.z=i,this}copy(n){return this.x=n.x,this.y=n.y,this.z=n.z,this}add(n){return this.x+=n.x,this.y+=n.y,this.z+=n.z,this}sub(n){return this.x-=n.x,this.y-=n.y,this.z-=n.z,this}times(n){return this.x*=n,this.y*=n,this.z*=n,this}lerp(n,o){return this.x+=(n.x-this.x)*o,this.y+=(n.y-this.y)*o,this.z+=(n.z-this.z)*o,this}dot(n){return this.x*n.x+this.y*n.y+this.z*n.z}length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(n){return Math.hypot(this.x-n.x,this.y-n.y,this.z-n.z)}},Gt=(e,n,o)=>e<n?n:e>o?o:e;function uo({nest:e,camera:n,canvas:o,fog:i,lens:t,onHero:s,onGrab:r,onFirstTouch:c}){let{sim:l,bodies:d}=e,p=new Oe(n.position[0],n.position[1],n.position[2]),h=()=>new Oe(-n.world[8],-n.world[9],-n.world[10]),T=new Oe(0,.25,0),E=new Oe,b=new Oe(0,.25,0),g={r:2.2,theta:.6,phi:.95},C={r:1.5,theta:.6,phi:.95},R="cinematic",z=0,V=0,oe=0,ie=!1,L=!0,re=0,ue={x:0,y:.3,z:0,r:1.4,set:!1};function ve(A){let M=0,F=0,y=0,x=l.pos,S=l.total;for(let N=0;N<S;N++)M+=x[N*3],F+=x[N*3+1],y+=x[N*3+2];M/=S,F/=S,y/=S;let P=0;for(let N=0;N<S;N++){let K=x[N*3]-M,ne=x[N*3+1]-F,j=x[N*3+2]-y,w=K*K+ne*ne+j*j;w>P&&(P=w)}let k=Math.sqrt(P)+.16,I=ue.set?1-Math.exp(-A*1.5):1;ue.x+=(M-ue.x)*I,ue.y+=(F-ue.y)*I,ue.z+=(y-ue.z)*I,ue.r+=(k-ue.r)*I,ue.set=!0}function te(){let A=n.fov*Math.PI/360,M=Math.atan(Math.tan(A)*(o.clientWidth/Math.max(1,o.clientHeight)));return ue.r/Math.sin(Math.min(A,M))*.88}function Y(A="user"){L=!0,V=0,ie=!1,W="knot",R==="free"&&(C.r=te(),C.phi=.84),s?.(-1,A)}let D=2,W="knot",J=!0,he=!1,ae=new Map,pe=null,Ae=0,xe=0,le={n:new Oe(0,0,1),p:new Oe},u=new Oe,H={origin:new Oe,direction:new Oe};function se(A){let M=o.getBoundingClientRect(),F=n.ray((A.clientX-M.left)/M.width*2-1,-((A.clientY-M.top)/M.height)*2+1);return H.origin.set(F.origin[0],F.origin[1],F.origin[2]),H.direction.set(F.direction[0],F.direction[1],F.direction[2]),H}function Z(A,M){let F=A.direction.dot(le.n);if(Math.abs(F)<1e-9)return null;let y=((le.p.x-A.origin.x)*le.n.x+(le.p.y-A.origin.y)*le.n.y+(le.p.z-A.origin.z)*le.n.z)/F;return y<0?null:M.set(A.origin.x+A.direction.x*y,A.origin.y+A.direction.y*y,A.origin.z+A.direction.z*y)}function ce(A){let M=se(A);return l.pick(M.origin.x,M.origin.y,M.origin.z,M.direction.x,M.direction.y,M.direction.z)}function me(A){let M=se(A);for(let F=.05;F<30;F+=.02){let y=M.origin.x+M.direction.x*F,x=M.origin.y+M.direction.y*F,S=M.origin.z+M.direction.z*F;if(x<=Ye(y,S)+.02)return new Oe(y,x,S)}return null}function ge(){oe=0,he||(he=!0,c?.())}function ee(A,M="user"){let F=L;z=(A+d.length)%d.length,L=!1,V=0,ie=!0,W="hero",F&&R==="free"&&(C.r=Math.min(C.r,1.5)),s?.(z,M)}function ye(){let A=d[z],M=A.sp,F=A.frameAt(M.headLen*M.radius*.45/M.length),y=l.headOf(z),x=Math.hypot(y.x,y.z)||1,S=(F.sd[0]*y.x+F.sd[2]*y.z)/x>=0?1:-1,P=F.sd[0]*S*.8+F.dr[0]*.75-F.t[0]*.2,k=F.sd[1]*S*.8+F.dr[1]*.75-F.t[1]*.2,I=F.sd[2]*S*.8+F.dr[2]*.75-F.t[2]*.2;k=Math.max(k,.4);let N=Math.hypot(P,k,I)||1;return{theta:Math.atan2(I/N,P/N),phi:Math.acos(k/N)}}function we(){let A=(z+1)%d.length,M=-1e9;for(let F=0;F<d.length;F++){if(F===z)continue;let y=l.headOf(F),x=0;for(let P=0;P<l.total;P++){if(l.owner[P]===F)continue;let k=l.pos[P*3]-y.x,I=l.pos[P*3+2]-y.z;k*k+I*I<.03&&l.pos[P*3+1]>y.y+.02&&x++}let S=y.y*2+Math.hypot(y.x,y.z)*.4-x*.6+Math.random()*.3+(F===(z+1)%d.length?.15:0);S>M&&(M=S,A=F)}return A}function Te(A){if(o.setPointerCapture?.(A.pointerId),ae.set(A.pointerId,{x:A.clientX,y:A.clientY}),ge(),ae.size===2){pe?.kind==="grab"&&(l.endGrab(),r?.(-1));let[F,y]=[...ae.values()];Ae=Math.hypot(F.x-y.x,F.y-y.y),xe=C.r,pe={kind:"pinch"};return}let M=ce(A);M?(R="free",le.n.copy(h()).times(-1),le.p.set(M.x,M.y,M.z),l.startGrab(M.snake,M.node,M.x,M.y,M.z),pe={kind:"grab",x:A.clientX,y:A.clientY,t:performance.now(),moved:0,snake:M.snake,point:M},r?.(M.snake)):pe={kind:"orbit",x:A.clientX,y:A.clientY,t:performance.now(),moved:0}}function _(A){let M=ae.get(A.pointerId);if(A.pointerType==="mouse"&&!pe){let x=me(A);x&&l.setPointer(!0,x.x,x.y,x.z)}if(!M)return;let F=A.clientX-M.x,y=A.clientY-M.y;if(M.x=A.clientX,M.y=A.clientY,!!pe){if(ge(),pe.kind==="pinch"&&ae.size>=2){let[x,S]=[...ae.values()],P=Math.hypot(x.x-S.x,x.y-S.y);C.r=Gt(xe*(Ae/Math.max(P,1)),.75,8),R="free";return}if(pe.moved+=Math.abs(F)+Math.abs(y),pe.kind==="grab"){let x=se(A);if(Z(x,u)){let S=Ye(u.x,u.z)+.05;l.moveGrab(u.x,Math.max(u.y,S),u.z),l.setPointer(!0,u.x,u.y,u.z)}}else if(pe.kind==="orbit"&&pe.moved>4){R="free",L||(ie=!1),C.theta-=F*.0062,C.phi=Gt(C.phi-y*.0048,.28,1.38);let x=me(A);x&&l.setPointer(!0,x.x,x.y,x.z)}}}function Me(A){if(ae.delete(A.pointerId),!pe)return;let M=performance.now()-(pe.t??0)<320&&(pe.moved??0)<8;if(pe.kind==="grab")l.endGrab(),r?.(-1),M&&(R="free",ee(pe.snake,"tap"));else if(pe.kind==="orbit"&&M){let F=me(A);F&&!L&&(b.copy(F),W="point",ie=!1,R="free")}ae.size===0&&(pe=null,A.pointerType!=="mouse"&&l.setPointer(!1))}function ke(A){A.preventDefault(),ge(),R="free",C.r=Gt(C.r*Math.exp(A.deltaY*.0012),.75,8)}function Ce(){pe||l.setPointer(!1)}o.style.touchAction="none",o.addEventListener("pointerdown",Te),o.addEventListener("pointermove",_),o.addEventListener("pointerup",Me),o.addEventListener("pointercancel",Me),o.addEventListener("pointerleave",Ce),o.addEventListener("wheel",ke,{passive:!1});let je=new Oe,a=new Oe,v=()=>o.clientHeight>o.clientWidth*1.15,f=0,m=!0,U=!1;function B(A){let M=p.x,F=p.y,y=p.z,x=A.x-M,S=A.y-F,P=A.z-y,k=x*x+S*S+P*P;if(k<1e-6)return!1;for(let I=0;I<l.total;I++){if(l.owner[I]===z&&l.index[I]<14)continue;let N=l.pos[I*3]-M,K=l.pos[I*3+1]-F,ne=l.pos[I*3+2]-y,j=(N*x+K*S+ne*P)/k;if(j<=.04||j>=.9)continue;let w=N-x*j,q=K-S*j,G=ne-P*j,O=l.rad[I]*.9;if(w*w+q*q+G*G<O*O)return!0}return!1}function fe(A,M){oe+=A,R==="free"&&J&&oe>16&&!pe&&(R="cinematic",L||(ie=!0,W="hero"));let F=o.clientWidth/Math.max(1,o.clientHeight),y=Math.max(30,2*Math.atan(Math.tan(13*Math.PI/180)/Math.max(F,.2))*180/Math.PI);if(Math.abs(n.fov-y)>.05&&n.perspective(y),ve(A),R==="cinematic"&&L)V+=A,V>(re===0?10:7)&&(re=1,ee(we(),"auto")),C.theta+=A*.09,C.r=te(),C.phi=.84+.05*Math.sin(M*.11);else if(R==="cinematic"){V+=A,V>11&&(++re%4===0?Y("auto"):ee(we(),"auto"));let j=ye(),w=.3*Math.sin(M*.05+z),q=j.theta+w-C.theta;q=Math.atan2(Math.sin(q),Math.cos(q)),C.theta+=q*Math.min(1,A*.5),C.r=1.05+.25*Math.sin(M*.13),C.phi=Math.min(1.2,Math.max(.55,j.phi))+.08*Math.sin(M*.09)}let x=d[z].headPoint();if(m&&L)T.set(ue.x,ue.y,ue.z),E.copy(T),g.r=C.r=te(),g.phi=C.phi=.84,g.theta=C.theta=.9;else if(m){T.copy(x),E.copy(x);let j=ye();C.theta=g.theta=j.theta,g.r=C.r=1.15,g.phi=C.phi=Math.min(1.2,Math.max(.55,j.phi))}L?E.set(ue.x,ue.y,ue.z):ie&&R==="free"&&g.r>2.2?E.set(0,.3,0).lerp(x,Gt((3.2-g.r)/1,0,1)):ie?E.copy(x):R==="free"&&W==="point"?E.lerp(b,Math.min(1,A*.8)):E.copy(T);let S=U?1:1-Math.exp(-A*(R==="cinematic"?1.4:2.6)),P=U?1:1-Math.exp(-A*2.2);if(U&&!L&&R==="cinematic"){let j=ye();C.theta=j.theta,C.phi=Math.min(1.2,Math.max(.55,j.phi)),C.r=1.15}if(T.lerp(E,S),g.r+=(C.r-g.r)*P,g.phi+=(C.phi-g.phi)*P,g.theta+=(C.theta-g.theta)*P,m&&L&&(D=g.r,m=!1),m){for(let j=0;j<14;j++){let w=Math.max(.22,g.phi+f);if(p.set(T.x+g.r*Math.sin(w)*Math.cos(g.theta),T.y+g.r*Math.cos(w),T.z+g.r*Math.sin(w)*Math.sin(g.theta)),!B(x))break;f=Math.max(-.62,f-.05)}D=p.distanceTo(x),m=!1}if(L)f+=(0-f)*Math.min(1,A*2);else if(R==="cinematic"||ie&&!pe){let j=B(x);f+=j?-A*(R==="cinematic"?.55:.3):A*.12,f=Math.max(-.62,Math.min(0,f))}else f+=(0-f)*Math.min(1,A);let k=Math.max(.22,g.phi+f);p.set(T.x+g.r*Math.sin(k)*Math.cos(g.theta),T.y+g.r*Math.cos(k),T.z+g.r*Math.sin(k)*Math.sin(g.theta));let I=Ye(p.x,p.z)+(R==="cinematic"?.32:.12);p.y<I&&(p.y=I);for(let j=0;j<2;j++)for(let w=0;w<l.total;w++){let q=p.x-l.pos[w*3],G=p.y-l.pos[w*3+1],O=p.z-l.pos[w*3+2],$=l.rad[w]+n.near*2+.05,de=q*q+G*G+O*O;if(de>=$*$||de<1e-10)continue;let be=Math.sqrt(de),Ee=($-be)/be;p.x+=q*Ee,p.y+=G*Ee,p.z+=O*Ee}let N=L?g.r*(v()?.075:0):g.r*(v()?.1:.08);n.place([p.x,p.y,p.z],[T.x,T.y-N,T.z]),i&&(i.density=.23/Math.max(1,p.distanceTo(T)));let K=b;if(W==="knot")K=a.set(ue.x,ue.y,ue.z);else if(W==="hero"){K=a.copy(p).sub(x);let j=K.length()||1;K.times(Math.min(j*.5,d[z].sp.radius*.45)/j).add(x)}let ne=je.copy(K).sub(p).dot(h());D+=(Math.max(.15,ne)-D)*(1-Math.exp(-A*3.2)),U&&(D=Math.max(.15,ne)),t&&(t.uniforms.uFocus.value=D),U=!1}function X(){o.removeEventListener("pointerdown",Te),o.removeEventListener("pointermove",_),o.removeEventListener("pointerup",Me),o.removeEventListener("pointercancel",Me),o.removeEventListener("pointerleave",Ce),o.removeEventListener("wheel",ke)}return{update:fe,dispose:X,setHero:ee,setOverview:Y,pickVisible:()=>we(),cut(){U=!0},get hero(){return L?-1:z},get overview(){return L},get mode(){return R},get focus(){return D},setCinematic(A){J=A,R=A?"cinematic":"free",A&&!L&&(ie=!0,W="hero")},nudge(A){let M=d.length,F=L?-1:z,y=((F+1+A)%(M+1)+(M+1))%(M+1)-1;y<0?Y("user"):(ee(y,"user"),R==="free"&&(ie=!0))},get lens(){return t},set lens(A){t=A}}}function fo(){let e=null,n=null,o=null,i=null,t=!1,s=null;function r(){let p=e.sampleRate*2,h=e.createBuffer(1,p,e.sampleRate),T=h.getChannelData(0),E=0;for(let b=0;b<p;b++){let g=Math.random()*2-1;E=.97*E+.03*g,T[b]=E*2.5+(Math.random()<.004?(Math.random()*2-1)*.9:0)}return h}function c(){if(e)return;let p=globalThis.AudioContext||globalThis.webkitAudioContext;if(!p)return;e=new p,n=e.createGain(),n.gain.value=t?0:.8,n.connect(e.destination),s=r();let h=e.createBufferSource();h.buffer=s,h.loop=!0,i=e.createBiquadFilter(),i.type="bandpass",i.frequency.value=2400,i.Q.value=.6,o=e.createGain(),o.gain.value=0,h.connect(i).connect(o).connect(n),h.start();let T=e.createBufferSource();T.buffer=s,T.loop=!0,T.playbackRate.value=.5;let E=e.createBiquadFilter();E.type="lowpass",E.frequency.value=160;let b=e.createGain();b.gain.value=.05,T.connect(E).connect(b).connect(n),T.start()}function l(p){if(!e||!o)return;let h=e.currentTime;o.gain.setTargetAtTime(.015+p*.16,h,.25),i.frequency.setTargetAtTime(1800+Math.random()*1600,h,.3)}function d(){if(!e||t)return;let p=e.currentTime,h=e.createBufferSource();h.buffer=s,h.playbackRate.value=1.6;let T=e.createBiquadFilter();T.type="highpass",T.frequency.value=3500;let E=e.createBiquadFilter();E.type="peaking",E.frequency.value=6e3,E.gain.value=8;let b=e.createGain();b.gain.setValueAtTime(0,p),b.gain.linearRampToValueAtTime(.35,p+.06),b.gain.exponentialRampToValueAtTime(.001,p+.9),h.connect(T).connect(E).connect(b).connect(n),h.start(p,Math.random()),h.stop(p+1)}return{start:c,update:l,hiss:d,resume(){e?.resume?.()},setMuted(p){t=p,n&&n.gain.setTargetAtTime(p?0:.8,e.currentTime,.05)},get started(){return!!e}}}var rt=[{id:"python",pattern:0,length:6,radius:.165,speed:.15,rough:.36,coat:.55,keel:0,iridescence:0,headLen:2.9,pupil:"slit",iris:"#c9a24a",tongue:"#e0879a",belly:"#f4ead2",en:{name:"Albino Burmese python",fact:"No melanin: the golden network is what the pattern looks like without black."},latin:"Python bivittatus"},{id:"milk",pattern:1,length:3.9,radius:.092,speed:.24,rough:.24,coat:.8,keel:0,iridescence:0,headLen:2.4,pupil:"round",iris:"#8a4a2a",tongue:"#d8343c",belly:"#e9d9c0",en:{name:"Honduran milk snake",fact:"Harmless, but dressed in the red–black–yellow of a coral snake."},latin:"Lampropeltis triangulum hondurensis"},{id:"gtp",pattern:2,length:4.3,radius:.108,speed:.17,rough:.2,coat:1,keel:0,iridescence:0,headLen:2.8,pupil:"slit",iris:"#c9c58a",tongue:"#2b2f3a",belly:"#e8e46a",en:{name:"Green tree python",fact:"Born yellow or red; turns emerald in its first year."},latin:"Morelia viridis"},{id:"rainbow",pattern:3,length:4.6,radius:.118,speed:.19,rough:.18,coat:1,keel:0,iridescence:.75,headLen:2.6,pupil:"slit",iris:"#b0773e",tongue:"#2a2020",belly:"#e6c29a",en:{name:"Brazilian rainbow boa",fact:"Microscopic ridges on each scale split light into a rainbow."},latin:"Epicrates cenchria"},{id:"sunbeam",pattern:4,length:3.5,radius:.09,speed:.22,rough:.08,coat:1,keel:0,iridescence:1,headLen:2.2,pupil:"round",iris:"#3a3330",tongue:"#151416",belly:"#b8b4ac",en:{name:"Sunbeam snake",fact:"Nearly black — until light hits it and every scale turns into an oil slick."},latin:"Xenopeltis unicolor"},{id:"gaboon",pattern:5,length:3.3,radius:.158,speed:.1,rough:.72,coat:0,keel:.85,iridescence:0,headLen:3.4,pupil:"slit",iris:"#c8b07a",tongue:"#1c1a1c",belly:"#d8cbb0",en:{name:"Gaboon viper",fact:"Its geometric pattern vanishes completely in leaf litter."},latin:"Bitis gabonica"},{id:"bluecoral",pattern:6,length:3.7,radius:.07,speed:.31,rough:.16,coat:1,keel:0,iridescence:0,headLen:2,pupil:"round",iris:"#2a1c1a",tongue:"#e23a30",belly:"#f0c8b8",en:{name:"Blue Malayan coral snake",fact:"Electric-blue stripes, a red head and tail — and the longest venom glands of any snake."},latin:"Calliophis bivirgatus"},{id:"mandarin",pattern:7,length:3.6,radius:.084,speed:.23,rough:.34,coat:.5,keel:.25,iridescence:0,headLen:2.3,pupil:"round",iris:"#9a6a2a",tongue:"#20171a",belly:"#ece0b8",en:{name:"Mandarin rat snake",fact:"Yellow-hearted black diamonds on grey — like lacquerware."},latin:"Euprepiophis mandarinus"}],ho={en:{title:"Serpentine",tagline:"Eight snakes, one living knot.",knot:"The knot",knotSub:"eight species",knotFact:"Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.",hint:"Drag a snake · tap to focus · pinch or scroll to zoom",hintTouch:"Drag a snake · tap to focus · pinch to zoom",cinematic:"Cinematic",free:"Free",quality:"Quality",high:"High",low:"Light",sound:"Sound",photo:"Save a photo",loading:"Growing scales",species:"Species",focus:"Focus",about:"Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back."}};function po(){return typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches}function mo(e,n={}){globalThis.clarity={aiDiscover:Jt,getAIAuditLog:Rn,clock:ot,game:()=>Jt().find(o=>o.component===e)??null,...n}}function go(){try{let e=location.hash.slice(1);if(e==="high"||e==="low")return e;let n=new URLSearchParams(location.search).get("q");if(n==="high"||n==="low")return n}catch{}return"high"}function vo(e){let n=typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches;return e==="high"?n?1.5:1.75:n?1.25:1.5}function Ao(){try{return window.top===window.self}catch{return!1}}function yo({children:e}={}){return xt(()=>{let n=Fe(go()),o=Fe(Ao()),i=Fe(-1),t=Fe(!0),s=Fe(!1),r=Fe(0),c=Fe(!0),l=Fe(-1),d=Fe(!0),p=Fe(!1),h=Fe([]),T=Fe(0),E=Fe(po()),b=Fe(!0),g=$e(()=>ho.en),C=$e(()=>i.get()<0?g.get().knot:rt[i.get()].en.name),R=$e(()=>i.get()<0?g.get().knotSub:rt[i.get()].latin),z=$e(()=>i.get()<0?g.get().knotFact:rt[i.get()].en.fact),V=$e(()=>i.get()<0?"08":String(i.get()+1).padStart(2,"0")+" / 08"),oe=$e(()=>l.get()>=0?rt[l.get()].en.name:""),ie=$e(()=>[{k:-1,id:"knot",name:g.get().knot,on:i.get()<0}].concat(rt.map((Q,_e)=>({k:_e,id:Q.id,name:Q.en.name,on:_e===i.get()})))),L=co({species:rt,quality:n.get(),warmSeconds:n.get()==="high"?9:7}),re=lo({quality:n.get(),nest:L}),ue=fo(),ve=null,te=null,Y=0,D=0,W=0;function J(Q){te&&(Q<0?te.setOverview("user"):te.setHero(Q,"user"))}function he(Q){te&&te.nudge(Q)}function ae(){b.set(!b.get()),D=0}function pe(){t.set(!t.get()),te&&te.setCinematic(t.get())}function Ae(){c.set(!c.get()),ue.setMuted(!c.get()),c.get()&&(ue.start(),ue.resume())}function xe(Q){if(Q!==n.get()){try{let _e=new URL(location.href);_e.searchParams.delete("q"),_e.hash=Q,history.replaceState(null,"",_e.toString())}catch{}location.reload()}}function le(){if(!ve)return;let Q=document.createElement("a");Q.href=ve.screenshot("image/png"),Q.download="serpentine-"+(i.get()<0?"knot":rt[i.get()].id)+".png",Q.click()}function u(Q){ve=Q,te=uo({nest:L,camera:Q.camera,canvas:Q.canvas,fog:L.world.fog,lens:Q.effects,onHero:_e=>{i.set(_e),b.set(!0),D=0},onGrab:_e=>{l.set(_e),_e>=0&&ue.hiss()},onFirstTouch:()=>{d.set(!1),c.get()&&(ue.start(),ue.resume())}})}function H(Q){if(!L.warm){r.set(Math.round(L.warmSlice(14)*100));return}!s.get()&&te&&(h.set(L.snapshot()),s.set(!0)),L.update(Q,ot.elapsed),te&&te.update(Q,ot.elapsed),ue.update(L.activity),D=D+Q,b.get()&&D>7&&b.set(!1),Y=Y+Q,Y>.5&&(Y=0,h.set(L.snapshot()),T.set(te?Math.round(te.focus*100)/100:0))}function se(Q){if(!te)return;if(Q==="knot"||Q==="all"||Q===-1){te.setOverview("agent");return}let _e=rt.findIndex(Ne=>Ne.id===Q||Ne.en.name===Q);_e>=0&&te.setHero(_e,"agent")}let Z=mn({object:L.root}),ce=gn({class:"serp-scene",dpr:$e(()=>vo(n.get())),camera:{fov:30,near:.05,far:40},effects:re,onCreated:Q=>u(Q),children:{default:[Z]}}),me=ze(()=>g.get().title),ge=document.createElement("b");ge.appendChild(me);let ee=ze(()=>g.get().tagline),ye=document.createElement("i");ye.appendChild(ee);let we=document.createTextNode("Clarity.js · its own renderer"),Te=document.createElement("span");Te.appendChild(we);let _=document.createElement("div");_.className="serp-plate",_.appendChild(ge),_.appendChild(ye),_.appendChild(Te);let Me=ze(()=>c.get()?"🔊":"🔇"),ke=document.createElement("button");ke.className="serp-chip",ke.addEventListener("click",Q=>{Ae()}),Le(()=>{Tt(ke,"aria-label",g.get().sound)}),ke.appendChild(Me);let Ce=St(()=>o.get(),()=>{let Q=document.createTextNode("📷"),_e=document.createElement("button");return _e.className="serp-chip",_e.setAttribute("data-testid","photo"),_e.addEventListener("click",Ne=>{le()}),Le(()=>{Tt(_e,"aria-label",g.get().photo)}),_e.appendChild(Q),yt(_e)}),je=document.createTextNode("?"),a=document.createElement("button");a.className="serp-chip",a.addEventListener("click",Q=>{p.set(!p.get())}),a.appendChild(je);let v=document.createElement("div");v.className="serp-top",v.appendChild(ke),v.appendChild(Ce),v.appendChild(a);let f=St(()=>p.get(),()=>{let Q=ze(()=>g.get().about),_e=document.createElement("p");_e.appendChild(Q);let Ne=ze(()=>g.get().quality),it=document.createElement("span");it.appendChild(Ne);let Qt=ze(()=>g.get().high),vt=document.createElement("button");Le(()=>lt(vt,n.get()==="high"?"on":"")),vt.addEventListener("click",wt=>{xe("high")}),vt.appendChild(Qt);let Wt=ze(()=>g.get().low),ft=document.createElement("button");Le(()=>lt(ft,n.get()==="low"?"on":"")),ft.addEventListener("click",wt=>{xe("low")}),ft.appendChild(Wt);let at=document.createElement("div");at.className="serp-seg",at.appendChild(it),at.appendChild(vt),at.appendChild(ft);let dt=document.createElement("div");return dt.className="serp-about",dt.appendChild(_e),dt.appendChild(at),yt(dt)}),m=ze(()=>V.get()),U=document.createElement("div");U.className="serp-card-k",U.appendChild(m);let B=ze(()=>C.get()),fe=document.createElement("h2");fe.appendChild(B);let X=ze(()=>R.get()),A=document.createElement("em");A.appendChild(X);let M=ze(()=>z.get()),F=document.createElement("p");F.appendChild(M);let y=Bn(()=>ie.get(),Q=>Q?.id,(Q,_e)=>{let Ne=document.createElement("button");return Le(()=>lt(Ne,"serp-dot d-"+Q.get().id+(Q.get().on?" on":""))),Le(()=>{Tt(Ne,"title",Q.get().name)}),Le(()=>{Tt(Ne,"aria-label",Q.get().name)}),Ne.addEventListener("click",it=>{it.stopPropagation(),J(Q.get().k)}),yt(Ne)},ie),x=document.createElement("div");x.className="serp-dots",x.appendChild(y);let S=document.createElement("div");Le(()=>lt(S,"serp-card"+(b.get()?"":" collapsed"))),S.setAttribute("data-testid","species-card"),S.addEventListener("click",Q=>{ae()}),S.appendChild(U),S.appendChild(fe),S.appendChild(A),S.appendChild(F),S.appendChild(x);let P=document.createTextNode("‹"),k=document.createElement("button");k.className="serp-chip",k.addEventListener("click",Q=>{he(-1)}),k.setAttribute("aria-label","previous"),k.appendChild(P);let I=ze(()=>t.get()?"● "+g.get().cinematic:"○ "+g.get().free),N=document.createElement("button");Le(()=>lt(N,"serp-chip wide"+(t.get()?" on":""))),N.setAttribute("data-testid","cinematic"),N.addEventListener("click",Q=>{pe()}),N.appendChild(I);let K=document.createTextNode("›"),ne=document.createElement("button");ne.className="serp-chip",ne.addEventListener("click",Q=>{he(1)}),ne.setAttribute("aria-label","next"),ne.appendChild(K);let j=document.createElement("div");j.className="serp-nav",j.appendChild(k),j.appendChild(N),j.appendChild(ne);let w=St(()=>l.get()>=0,()=>{let Q=document.createTextNode("✋ "),_e=ze(()=>oe.get()),Ne=document.createElement("div");return Ne.className="serp-held",Ne.appendChild(Q),Ne.appendChild(_e),yt(Ne)}),q=St(()=>d.get()&&s.get(),()=>{let Q=ze(()=>E.get()?g.get().hintTouch:g.get().hint),_e=document.createElement("div");return _e.className="serp-hint",_e.appendChild(Q),yt(_e)}),G=ze(()=>g.get().title),O=document.createElement("div");O.className="serp-loading-word",O.appendChild(G);let $=document.createElement("i");Le(()=>In($,`width:${r.get()}%`));let de=document.createElement("div");de.className="serp-bar",de.appendChild($);let be=ze(()=>g.get().loading),Ee=document.createTextNode(" · "),Ge=ze(()=>r.get()),He=document.createTextNode("%"),Ie=document.createElement("div");Ie.className="serp-loading-label",Ie.appendChild(be),Ie.appendChild(Ee),Ie.appendChild(Ge),Ie.appendChild(He);let Xe=document.createElement("div");Le(()=>lt(Xe,"serp-loading"+(s.get()?" gone":""))),Xe.appendChild(O),Xe.appendChild(de),Xe.appendChild(Ie);let Ue=document.createElement("div");return Le(()=>lt(Ue,"serp"+(s.get()?" is-ready":"")+(l.get()>=0?" is-holding":""))),Ue.appendChild(ce),Ue.appendChild(_),Ue.appendChild(v),Ue.appendChild(f),Ue.appendChild(S),Ue.appendChild(j),Ue.appendChild(w),Ue.appendChild(q),Ue.appendChild(Xe),Xt(()=>{mo("Serpentine",{nest:L,sim:L.sim,rig:()=>te,scene:()=>ve}),un(Q=>H(Q))}),Ue.__clarity_ai__={component:"Serpentine",readable:{hero:()=>{let Q=et(i.get());return tt({type:"read",component:"Serpentine",field:"hero",value:Q}),Q},snakes:()=>{let Q=et(h.get());return tt({type:"read",component:"Serpentine",field:"snakes",value:Q}),Q},held:()=>{let Q=et(l.get());return tt({type:"read",component:"Serpentine",field:"held",value:Q}),Q},cinematic:()=>{let Q=et(t.get());return tt({type:"read",component:"Serpentine",field:"cinematic",value:Q}),Q}},snapshot:()=>{let Q={hero:et(i.get()),snakes:et(h.get()),held:et(l.get()),cinematic:et(t.get())};return tt({type:"snapshot",component:"Serpentine",value:Q}),Q},read(Q){if(Object.prototype.hasOwnProperty.call(this.readable,Q))return this.readable[Q]();Fn("Serpentine",Q,"read")},actionable:{focus:(...Q)=>(tt({type:"act",component:"Serpentine",action:"focus",args:Q}),Pn(()=>se(...Q)))},act(Q,..._e){if(Object.prototype.hasOwnProperty.call(this.actionable,Q))return this.actionable[Q](..._e);throw tt({type:"unknown_action",component:"Serpentine",action:Q}),new Error("[Clarity AI] Unknown action '"+Q+"' on Serpentine. Declared: focus")},batch(Q){return Q(this)},forbidden:[]},Ue},"Serpentine")}kn(yo,document.getElementById("app"));
