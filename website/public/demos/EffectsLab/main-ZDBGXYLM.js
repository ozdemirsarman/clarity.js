var Ce=null,ue=null,ht=0,Tt=!1,Bo=1,Ze=new Set,Fe=class{constructor(t=ue){this.id=Bo++,this.parent=t,this.children=null,this.disposers=null,this.mounts=null,this.mounted=!1,this.disposed=!1,this.ctx=t?t.ctx:null,this.onError=null,t&&(t.children??(t.children=new Set)).add(this)}disposeChildren(){if(this.children){let t=[...this.children];this.children=null;for(let o=t.length-1;o>=0;o--)t[o].dispose()}if(this.disposers){let t=this.disposers;this.disposers=null;for(let o=t.length-1;o>=0;o--)try{t[o]()}catch(r){console.error("[Clarity cleanup]",r)}}this.mounts=null}dispose(){this.disposed||(this.disposed=!0,this.disposeChildren(),this.parent?.children&&this.parent.children.delete(this))}};function ze(e,t,o){let r=ue,n=Ce;ue=e,Ce=t;try{return o()}finally{ue=r,Ce=n}}function Io(e,t){for(let o=t;o;o=o.parent)if(typeof o.onError=="function"){o.onError(e);return}throw e}function kn(e){Ce&&!Ce.disposed&&(e._subscribers.add(Ce),Ce._deps.add(e))}function Mn(e){for(let t of[...e._subscribers])t._mark()}function Nn(){if(ht>0||Tt)return;Tt=!0;let e=null,t=0;try{for(;Ze.size>0;){if(++t>1e5)throw Ze.clear(),new Error("[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.");let o=[...Ze].sort((r,n)=>r.id-n.id);Ze.clear();for(let r of o)if(!r.disposed)try{r._run()}catch(n){e??(e=n)}}}finally{Tt=!1}if(e)throw e}function gt(e){for(let t of e._deps)t._subscribers.delete(e);e._deps.clear()}function fe(e){let t=e,o=new Set,r=()=>{o.size&&(Mn(n),Nn())},n={get(){return kn(n),t},set(i){return Object.is(t,i)||(t=i,r()),i},notify(){mt++,r()},_notifyQuiet:r,update(i){return n.set(i(t))},peek(){return t},subscribe(i){let l=!0;return ge(()=>{let a=n.get();if(l){l=!1;return}Oe(()=>i(a))})},_type:"signal",_subscribers:o};return n}function ge(e){let t=new Fe(ue);t._type="effect",t._fn=e,t._deps=new Set,t._cleanup=null,t._mark=()=>{t.disposed||Ze.add(t)},t._run=()=>{if(!t.disposed){if(t.disposeChildren(),t._cleanup){let n=t._cleanup;t._cleanup=null;try{n()}catch(i){console.error("[Clarity effect cleanup]",i)}}gt(t);try{let n=ze(t,t,e);typeof n=="function"&&(t._cleanup=n)}catch(n){Io(n,t.parent)}}};let o=t.dispose.bind(t);t.dispose=()=>{if(!t.disposed&&(o(),Ze.delete(t),gt(t),t._cleanup)){let n=t._cleanup;t._cleanup=null;try{n()}catch(i){console.error("[Clarity effect cleanup]",i)}}},t._run();let r=()=>t.dispose();return r._effect=t,r}function De(e){let t,r={_type:"computed",_subscribers:new Set,_deps:new Set,_dirty:!0,disposed:!1,_mark(){r._dirty||(r._dirty=!0,Mn(r))},get(){return kn(r),r._dirty&&(gt(r),t=ze(ue,r,e),r._dirty=!1),t},peek(){return r._dirty&&(gt(r),t=ze(ue,r,e),r._dirty=!1),t}};return r}function Nt(e){ht++;try{return e()}finally{ht--,ht===0&&Nn()}}function Oe(e){let t=Ce;Ce=null;try{return e()}finally{Ce=t}}function vt(e){return e!==null&&typeof e=="object"&&(e._type==="signal"||e._type==="computed")}var mt=0;function nt(){return ue}function be(e){return ue&&(ue.disposers??(ue.disposers=[])).push(e),e}function Ct(e){ue&&(ue.mounts??(ue.mounts=[])).push(e)}function ot(e){if(!e||e.disposed)return;if(e.children)for(let o of[...e.children])ot(o);if(e.mounted)return;e.mounted=!0;let t=e.mounts;if(e.mounts=null,!!t)for(let o of t)try{let r=ze(e,null,o);typeof r=="function"&&(e.disposers??(e.disposers=[])).push(r)}catch(r){console.error("[Clarity onMount]",r)}}var Ge=new Set;function Cn(){return[...Ge].filter(e=>e.isConnected&&e.__clarity_ai__).map(e=>e.__clarity_ai__)}function Pn(e,t,o={}){if(!t)throw new Error("[Clarity] mount: container element not found");t.innerHTML="";let r=new Fe(null),n;try{n=ze(r,null,()=>e(o))}catch(s){throw r.dispose(),s}if(!On(n))return r.dispose(),console.error("[Clarity] mount: component must return a DOM Node"),()=>{};let i=n.nodeType===11?[...n.childNodes]:[n];t.appendChild(n);for(let s of i)s.__clarity_ai__&&Ge.add(s);ot(r);for(let s of i)$o(s);let l=!1,a=()=>{if(!l){l=!0,r.dispose();for(let s of i)Ge.delete(s),jo(s),s.parentNode&&s.parentNode.removeChild(s)}};return globalThis.__clarity_hmr__?.roots.add({ComponentFn:e,container:t,props:o,unmount:a}),a}function $o(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(o.__clarity_ai__&&Ge.add(o),typeof o.__clarity_mount__=="function"&&!o.__clarity_mounted__){o.__clarity_mounted__=!0;try{o.__clarity_mount__()}catch(r){console.error("[Clarity onMount]",r)}}}function jo(e){if(!e)return;let t=typeof e.querySelectorAll=="function"?[e,...e.querySelectorAll("*")]:[e];for(let o of t)if(typeof o.__clarity_cleanup__=="function"&&!o.__clarity_cleaned__){o.__clarity_cleaned__=!0,Ge.delete(o);try{o.__clarity_cleanup__()}catch(r){console.error("[Clarity onCleanup]",r)}}}var Tn=null;function Ln(e){Tn?Tn._mounts.push(e):ue?Ct(e):typeof console<"u"&&console.warn("[Clarity onMount] called outside of a component render. Did you forget _withComponent()?")}var Rn=[],kt=new Set,At=!1;function rt(e){if(e===null||typeof e!="object")return e;try{return structuredClone(e)}catch{}try{return Object.freeze(Array.isArray(e)?e.map(An):Object.fromEntries(Object.entries(e).map(([t,o])=>[t,An(o)])))}catch{return Object.freeze(e)}}function An(e){if(e===null||typeof e!="object")return typeof e=="function"?void 0:e;try{return structuredClone(e)}catch{return}}function Ue(e){let t=Object.freeze({...e,timestamp:Date.now()});return Rn.push(t),kt.forEach(o=>{try{o(t)}catch{}}),t}function Pt(e){return Nt(()=>{let t=At;At=!0;try{return e()}finally{At=t}})}function Fn(){return[...Rn]}function zn(e){return kt.add(e),()=>kt.delete(e)}var Mt=class extends Error{constructor(t,o={}){super(t),this.name="ClarityAIForbiddenError",this.component=o.component,this.field=o.field,this.kind=o.kind}};function Dn(e,t,o="access"){throw Ue({type:"forbidden_"+o,component:e,field:t}),new Mt(`[Clarity AI] Forbidden: an agent attempted to ${o} '${t}' on ${e}. This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,{component:e,field:t,kind:o})}var Go="http://www.w3.org/2000/svg";function On(e){return e!==null&&typeof e=="object"&&typeof e.nodeType=="number"}function Ve(e){if(e==null||e===!1||e===!0)return null;if(On(e))return e;if(Array.isArray(e)){let t=document.createDocumentFragment();for(let o of e.flat(1/0)){let r=Ve(o);r&&t.appendChild(r)}return t}return document.createTextNode(String(e))}function Lt(...e){if(e.length===1)return e[0]??null;let t=document.createDocumentFragment();for(let o of e)o&&t.appendChild(o);return t}function Un(e){let t=document.createComment(e),o=document.createComment("/"+e),r=document.createDocumentFragment();return r.appendChild(t),r.appendChild(o),{start:t,end:o,frag:r}}function Vo(e,t){let o=t.parentNode;if(!o)return;let r=e.nextSibling;for(;r&&r!==t;){let n=r.nextSibling;o.removeChild(r),r=n}}function Wo(e,t){e&&t.parentNode&&t.parentNode.insertBefore(e,t)}function Bn(e){return!!(e&&e.isConnected)}function _e(e,t){let o=new Fe(ue);o.name=t;let r=ze(o,null,e);return r&&typeof r=="object"&&r.nodeType===1&&(r.__clarity_owner__=o,r.__clarity_cleanup__=()=>o.dispose(),r.__clarity_mount__=()=>ot(o),r.__clarity_ai__&&((o.mounts??(o.mounts=[])).unshift(()=>{Ge.add(r)}),(o.disposers??(o.disposers=[])).push(()=>{Ge.delete(r)}))),r}function Ho(e,t,o="clarity:block"){let{start:r,end:n,frag:i}=Un(o),l=ue,a=null,s,c=!0;return ge(()=>{let f=e();!c&&Object.is(f,s)||(c=!1,s=f,Oe(()=>{a&&(a.dispose(),a=null),Vo(r,n),a=new Fe(l);let m=Ve(ze(a,null,()=>t(f)));Wo(m,n),Bn(n)&&ot(a)}))}),i}function In(e,t,o){return Ho(()=>!!e(),r=>r?t():o?o():null,"clarity:when")}function $n(e,t,o,r){let{start:n,end:i,frag:l}=Un("clarity:list"),a=new Fe(ue),s=[],c=new Map,f=mt,m=g=>g.start??g.node,v=(g,x)=>{let y=i.parentNode;if(!y)return;if(!g.start){y.insertBefore(g.node,x);return}let w=g.start;for(;w;){let A=w.nextSibling;if(y.insertBefore(w,x),w===g.end)break;w=A}},u=g=>{g.owner.dispose();let x=i.parentNode;if(!g.start){g.node?.parentNode?.removeChild(g.node);return}let y=g.start;for(;y;){let w=y.nextSibling;if(y.parentNode?.removeChild(y),y===g.end)break;y=w}},d=(g,x,y)=>{let w={key:y,item:fe(g),index:fe(x),owner:new Fe(a),pos:-1};r&&r._type==="signal"&&(w.item._source=r);let A=Ve(ze(w.owner,null,()=>o(w.item,w.index)));if(A||(A=document.createTextNode("")),A.nodeType===11){w.start=document.createComment("row"),w.end=document.createComment("/row");let I=document.createDocumentFragment();I.appendChild(w.start),I.appendChild(A),I.appendChild(w.end),w.frag=I}else w.node=A;return w};return ge(()=>{let g=e();g==null?g=[]:Array.isArray(g)||(g=typeof g[Symbol.iterator]=="function"?Array.from(g):[]),Oe(()=>{s.forEach((C,E)=>{C.pos=E});let x=f!==mt,y=new Array(g.length),w=[];for(let C=0;C<g.length;C++){let E=g[C],j=t?t(E,C):E,D=c.get(j),U=D&&D.length?D.shift():null;U?(x&&Object.is(U.item.peek(),E)?U.item._notifyQuiet():U.item.set(E),U.index.set(C)):(U=d(E,C,j),w.push(U)),y[C]=U}for(let C of c.values())for(let E of C)u(E);let A=y.map(C=>C.pos>=0&&!w.includes(C)?C.pos:-1),I=Xo(A),V=i;for(let C=y.length-1;C>=0;C--){let E=y[C];E.frag?(i.parentNode?.insertBefore(E.frag,V),E.frag=null):I[C]||v(E,V),V=m(E)}s=y,f=mt,c=new Map;for(let C of s){let E=c.get(C.key);E?E.push(C):c.set(C.key,[C])}if(w.length&&Bn(i))for(let C of w)ot(C.owner)})}),l}function Xo(e){let t=e.length,o=new Array(t).fill(!1),r=[],n=new Array(t).fill(-1);for(let l=0;l<t;l++){let a=e[l];if(a<0)continue;let s=0,c=r.length;for(;s<c;){let f=s+c>>1;e[r[f]]<a?s=f+1:c=f}s>0&&(n[l]=r[s-1]),r[s]=l}let i=r.length?r[r.length-1]:-1;for(;i>=0;)o[i]=!0,i=n[i];return o}function jn(e){if(typeof e!="function")return Ve(e)??document.createTextNode("");let t=null,o=null,r=i=>{if(!o){o=i;return}let l=o[0],a=l.parentNode;if(a){let s=new Set(i);for(let c of i)a.insertBefore(c,l);for(let c of o)!s.has(c)&&c.parentNode===a&&a.removeChild(c)}o=i};if(ge(()=>{let i=e();if(i==null||typeof i!="object"){let s=i==null?"":String(i);if(t&&o&&o.length===1&&o[0]===t){t.data!==s&&(t.data=s);return}t=document.createTextNode(s),r([t]);return}let l=Ve(i),a=l?l.nodeType===11?[...l.childNodes]:[l]:[];a.length===0&&(a=[document.createTextNode("")]),t=null,r(a)}),o.length===1)return o[0];let n=document.createDocumentFragment();for(let i of o)n.appendChild(i);return n}function Rt(e,t,o){if(t==="value"){let r=o==null?"":String(o);e.value!==r&&(e.value=r)}else e[t]=!!o}function Gn(e){return e==null||e===!1||e===!0?"":typeof e=="string"?e:Array.isArray(e)?e.map(Gn).filter(Boolean).join(" "):typeof e=="object"?Object.keys(e).filter(t=>e[t]).join(" "):String(e)}function Vn(e,t,o){let r=[Gn(t),o].filter(Boolean).join(" ");e.namespaceURI===Go||typeof e.className!="string"?e.setAttribute("class",r):e.className!==r&&(e.className=r)}var Ft={create:()=>new Float32Array([0,0,0,1]),fromAxisAngle(e,t,o){let r=Math.sin(o/2);return e[0]=t[0]*r,e[1]=t[1]*r,e[2]=t[2]*r,e[3]=Math.cos(o/2),e},copy(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e},multiply(e,t,o){let r=t[0],n=t[1],i=t[2],l=t[3],a=o[0],s=o[1],c=o[2],f=o[3];return e[0]=r*f+l*a+n*c-i*s,e[1]=n*f+l*s+i*a-r*c,e[2]=i*f+l*c+r*s-n*a,e[3]=l*f-r*a-n*s-i*c,e},slerp(e,t,o,r){let n=o[0],i=o[1],l=o[2],a=o[3],s=t[0]*n+t[1]*i+t[2]*l+t[3]*a;s<0&&(s=-s,n=-n,i=-i,l=-l,a=-a);let c=1-r,f=r;if(s<.9995){let x=Math.acos(s),y=Math.sin(x);c=Math.sin((1-r)*x)/y,f=Math.sin(r*x)/y}let m=t[0]*c+n*f,v=t[1]*c+i*f,u=t[2]*c+l*f,d=t[3]*c+a*f,g=Math.hypot(m,v,u,d)||1;return e[0]=m/g,e[1]=v/g,e[2]=u/g,e[3]=d/g,e},look(e,t,o=[0,1,0]){let r=t[0],n=t[1],i=t[2],l=Math.hypot(r,n,i);if(l<1e-9)return e;r/=l,n/=l,i/=l;let a=o[1]*i-o[2]*n,s=o[2]*r-o[0]*i,c=o[0]*n-o[1]*r;l=Math.hypot(a,s,c),l<1e-6&&(a=1,s=0,c=0,l=1),a/=l,s/=l,c/=l;let f=n*c-i*s,m=i*a-r*c,v=r*s-n*a,u=a+m+i;if(u>0){let d=Math.sqrt(u+1)*2;e[3]=d/4,e[0]=(v-n)/d,e[1]=(r-c)/d,e[2]=(s-f)/d}else if(a>m&&a>i){let d=Math.sqrt(1+a-m-i)*2;e[3]=(v-n)/d,e[0]=d/4,e[1]=(f+s)/d,e[2]=(r+c)/d}else if(m>i){let d=Math.sqrt(1+m-a-i)*2;e[3]=(r-c)/d,e[0]=(f+s)/d,e[1]=d/4,e[2]=(n+v)/d}else{let d=Math.sqrt(1+i-a-m)*2;e[3]=(s-f)/d,e[0]=(r+c)/d,e[1]=(n+v)/d,e[2]=d/4}return e},fromEulerYXZ(e,t,o,r){let n=Math.cos(t/2),i=Math.cos(o/2),l=Math.cos(r/2),a=Math.sin(t/2),s=Math.sin(o/2),c=Math.sin(r/2);return e[0]=a*i*l+n*s*c,e[1]=n*s*l-a*i*c,e[2]=n*i*c-a*s*l,e[3]=n*i*l+a*s*c,e}},ie={create(){let e=new Float32Array(16);return e[0]=e[5]=e[10]=e[15]=1,e},identity(e){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e},copy(e,t){return e.set(t),e},multiply(e,t,o){let r=t[0],n=t[1],i=t[2],l=t[3],a=t[4],s=t[5],c=t[6],f=t[7],m=t[8],v=t[9],u=t[10],d=t[11],g=t[12],x=t[13],y=t[14],w=t[15];for(let A=0;A<4;A++){let I=o[A*4],V=o[A*4+1],C=o[A*4+2],E=o[A*4+3];e[A*4]=r*I+a*V+m*C+g*E,e[A*4+1]=n*I+s*V+v*C+x*E,e[A*4+2]=i*I+c*V+u*C+y*E,e[A*4+3]=l*I+f*V+d*C+w*E}return e},invert(e,t){let o=t[0],r=t[1],n=t[2],i=t[3],l=t[4],a=t[5],s=t[6],c=t[7],f=t[8],m=t[9],v=t[10],u=t[11],d=t[12],g=t[13],x=t[14],y=t[15],w=o*a-r*l,A=o*s-n*l,I=o*c-i*l,V=r*s-n*a,C=r*c-i*a,E=n*c-i*s,j=f*g-m*d,D=f*x-v*d,U=f*y-u*d,T=m*x-v*g,W=m*y-u*g,Y=v*y-u*x,$=w*Y-A*W+I*T+V*U-C*D+E*j;return $?($=1/$,e[0]=(a*Y-s*W+c*T)*$,e[1]=(n*W-r*Y-i*T)*$,e[2]=(g*E-x*C+y*V)*$,e[3]=(v*C-m*E-u*V)*$,e[4]=(s*U-l*Y-c*D)*$,e[5]=(o*Y-n*U+i*D)*$,e[6]=(x*I-d*E-y*A)*$,e[7]=(f*E-v*I+u*A)*$,e[8]=(l*W-a*U+c*j)*$,e[9]=(r*U-o*W-i*j)*$,e[10]=(d*C-g*I+y*w)*$,e[11]=(m*I-f*C-u*w)*$,e[12]=(a*D-l*T-s*j)*$,e[13]=(o*T-r*D+n*j)*$,e[14]=(g*A-d*V-x*w)*$,e[15]=(f*V-m*A+v*w)*$,e):ie.identity(e)},perspective(e,t,o,r,n){let i=1/Math.tan(t/2),l=1/(r-n);return e.fill(0),e[0]=i/o,e[5]=i,e[10]=(n+r)*l,e[11]=-1,e[14]=2*n*r*l,e},ortho(e,t,o,r,n,i,l){let a=1/(t-o),s=1/(r-n),c=1/(i-l);return e.fill(0),e[0]=-2*a,e[5]=-2*s,e[10]=2*c,e[12]=(t+o)*a,e[13]=(n+r)*s,e[14]=(l+i)*c,e[15]=1,e},compose(e,t,o,r){let n=o[0],i=o[1],l=o[2],a=o[3],s=n+n,c=i+i,f=l+l,m=n*s,v=n*c,u=n*f,d=i*c,g=i*f,x=l*f,y=a*s,w=a*c,A=a*f;return e[0]=(1-(d+x))*r[0],e[1]=(v+A)*r[0],e[2]=(u-w)*r[0],e[3]=0,e[4]=(v-A)*r[1],e[5]=(1-(m+x))*r[1],e[6]=(g+y)*r[1],e[7]=0,e[8]=(u+w)*r[2],e[9]=(g-y)*r[2],e[10]=(1-(m+d))*r[2],e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},lookAt(e,t,o,r=[0,1,0]){let n=t[0]-o[0],i=t[1]-o[1],l=t[2]-o[2],a=Math.hypot(n,i,l)||1;n/=a,i/=a,l/=a;let s=r[1]*l-r[2]*i,c=r[2]*n-r[0]*l,f=r[0]*i-r[1]*n;a=Math.hypot(s,c,f),a<1e-6&&(s=1,c=0,f=0,a=1),s/=a,c/=a,f/=a;let m=i*f-l*c,v=l*s-n*f,u=n*c-i*s;return e[0]=s,e[1]=c,e[2]=f,e[3]=0,e[4]=m,e[5]=v,e[6]=u,e[7]=0,e[8]=n,e[9]=i,e[10]=l,e[11]=0,e[12]=t[0],e[13]=t[1],e[14]=t[2],e[15]=1,e},transformPoint(e,t,o){let r=o[0],n=o[1],i=o[2],l=t[3]*r+t[7]*n+t[11]*i+t[15]||1;return e[0]=(t[0]*r+t[4]*n+t[8]*i+t[12])/l,e[1]=(t[1]*r+t[5]*n+t[9]*i+t[13])/l,e[2]=(t[2]*r+t[6]*n+t[10]*i+t[14])/l,e}};var Wn=`#version 300 es
`,Hn=`precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`,Dt=0,Se=class{constructor({attributes:t={},index:o=null,count:r,instances:n,mode:i="triangles"}={}){this.id=++Dt,this.mode=i,this.attributes={};for(let[a,s]of Object.entries(t))this.attributes[a]={size:3,instanced:!1,dynamic:!1,version:1,...s,data:Array.isArray(s.data)?new Float32Array(s.data):s.data};this.index=o?{data:o,version:1}:null;let l=Object.values(this.attributes).find(a=>!a.instanced&&a.data);this.count=r??(o?o.length:l?l.data.length/l.size:0),this.instances=n,this._gpu=null,this._bounds=null,this._boundsOf=0,this._given=null}get bounds(){return this._given||this._measure()}_measure(){let t=this.attributes.position;if(!t||!t.data||t.instanced||t.size<3)return null;if(this._bounds&&this._boundsOf===t.version)return this._bounds;let o=t.data,r=t.size,n=1/0,i=1/0,l=1/0,a=-1/0,s=-1/0,c=-1/0;for(let d=0;d+2<o.length;d+=r){let g=o[d],x=o[d+1],y=o[d+2];g<n&&(n=g),g>a&&(a=g),x<i&&(i=x),x>s&&(s=x),y<l&&(l=y),y>c&&(c=y)}if(n>a)return null;let f=(n+a)/2,m=(i+s)/2,v=(l+c)/2,u=0;for(let d=0;d+2<o.length;d+=r){let g=(o[d]-f)**2+(o[d+1]-m)**2+(o[d+2]-v)**2;g>u&&(u=g)}return this._boundsOf=t.version,this._bounds={min:[n,i,l],max:[a,s,c],center:[f,m,v],radius:Math.sqrt(u)}}set bounds(t){if(!t){this._given=null;return}let o=t.center||(t.min&&t.max?[(t.min[0]+t.max[0])/2,(t.min[1]+t.max[1])/2,(t.min[2]+t.max[2])/2]:[0,0,0]),r=t.radius??(t.min&&t.max?Math.hypot(t.max[0]-t.min[0],t.max[1]-t.min[1],t.max[2]-t.min[2])/2:0);this._given={min:t.min||o.map(n=>n-r),max:t.max||o.map(n=>n+r),center:o,radius:r,given:!0}}touch(t){return this.attributes[t].version++,this}dispose(){this._gpu?.free(),this._gpu=null}};function xe({vertex:e,fragment:t,uniforms:o={},defines:r={},blend:n=null,depthTest:i=!0,depthWrite:l=!0,cull:a="back",polygonOffset:s=null,colorWrite:c=!0,feedback:f=null}){let m={id:++Dt,vertex:e,fragment:t,uniforms:o,defines:r,blend:n,depthTest:i,depthWrite:l,cull:a,polygonOffset:s,colorWrite:c,feedback:f,_key:null};return qo?.(m),m}var qo=null;var xt=class{constructor({width:t,height:o=t,depth:r=0,data:n,format:i=r?"r8":"rgba8",filter:l="linear",wrap:a=r?"repeat":"clamp",mipmap:s=!1,srgb:c=!1,anisotropy:f=1}){this.width=t,this.height=o,this.depth=r,this.data=n,this.format=i,this.filter=l,this.wrap=a,this.mipmap=s,this.srgb=c,this.anisotropy=f,this.version=1,this._gpu=null}touch(){return this.version++,this}dispose(){this._gpu?.dispose(),this._gpu=null}},ve=class{constructor(t=null,o=null){this.geometry=t,this.material=o,this.order=0,this.layers=1,this.position=[0,0,0],this.rotation=[0,0,0],this.scale=[1,1,1],this.quaternion=null,this.children=[],this.parent=null,this.visible=!0,this.cull=void 0,this.bounds=null,this.skin=null,this.world=ie.create(),this._local=ie.create(),this._q=Ft.create()}add(...t){for(let o of t)o.parent?.remove(o),o.parent=this,this.children.push(o);return this}remove(t){let o=this.children.indexOf(t);return o>=0&&(this.children.splice(o,1),t.parent=null),this}updateWorld(t){ie.compose(this._local,this.position,this.quaternion||Ft.fromEulerYXZ(this._q,this.rotation[0],this.rotation[1],this.rotation[2]),this.scale),t?ie.multiply(this.world,t,this._local):this.world.set(this._local);for(let o of this.children)o.updateWorld(this.world)}},We=class{constructor(){this.projection=ie.create(),this.world=ie.create(),this.view=ie.create(),this.viewProjection=ie.create(),this.inverseProjection=ie.create(),this.position=[0,0,5],this.fov=50,this.aspect=1,this.near=.1,this.far=1e3,this.isOrtho=!1}perspective(t=this.fov,o=this.aspect,r=this.near,n=this.far){return this.fov=t,this.aspect=o,this.near=r,this.far=n,this.isOrtho=!1,ie.perspective(this.projection,t*Math.PI/180,o,r,n),this._sync()}ortho(t,o,r,n,i,l){return this.isOrtho=!0,this.near=i,this.far=l,ie.ortho(this.projection,t,o,r,n,i,l),this._sync()}place(t,o,r){return this.position[0]=t[0],this.position[1]=t[1],this.position[2]=t[2],ie.lookAt(this.world,t,o,r),this._sync()}shift(t,o,r){return this.position[0]+=t,this.position[1]+=o,this.position[2]+=r,this.world[12]+=t,this.world[13]+=o,this.world[14]+=r,this._sync()}_sync(){return ie.invert(this.view,this.world),ie.multiply(this.viewProjection,this.projection,this.view),ie.invert(this.inverseProjection,this.projection),this._planes=null,this}sees(t){if(t.cull===!1)return!0;let o=t.geometry,r=t.bounds||o&&o.bounds;if(!r||t.cull!==!0&&!t.bounds&&!r.given&&!(t.material&&t.material.still&&!t.skin&&!o.instances))return!0;let n=this._planes;if(!n){n=this._planes=new Float32Array(24);let m=this.viewProjection;for(let v=0;v<6;v++){let u=v>>1,d=v&1?-1:1,g=m[3]+d*m[u],x=m[7]+d*m[4+u],y=m[11]+d*m[8+u],w=m[15]+d*m[12+u],A=Math.hypot(g,x,y)||1;n[v*4]=g/A,n[v*4+1]=x/A,n[v*4+2]=y/A,n[v*4+3]=w/A}}let i=t.world,l=r.center,a=i[0]*l[0]+i[4]*l[1]+i[8]*l[2]+i[12],s=i[1]*l[0]+i[5]*l[1]+i[9]*l[2]+i[13],c=i[2]*l[0]+i[6]*l[1]+i[10]*l[2]+i[14],f=r.radius*Math.sqrt(Math.max(i[0]*i[0]+i[1]*i[1]+i[2]*i[2],i[4]*i[4]+i[5]*i[5]+i[6]*i[6],i[8]*i[8]+i[9]*i[9]+i[10]*i[10]));for(let m=0;m<24;m+=4)if(n[m]*a+n[m+1]*s+n[m+2]*c+n[m+3]<-f)return!1;return!0}project(t,o=[0,0,0]){return ie.transformPoint(o,this.viewProjection,t)}ray(t,o,r=[0,0,0],n=[0,0,0]){let i=ie.invert(Xn,this.viewProjection),l=ie.transformPoint(qn,i,[t,o,-1]),a=ie.transformPoint(Yn,i,[t,o,1]),s=a[0]-l[0],c=a[1]-l[1],f=a[2]-l[2],m=Math.hypot(s,c,f)||1;return r[0]=l[0],r[1]=l[1],r[2]=l[2],n[0]=s/m,n[1]=c/m,n[2]=f/m,{origin:r,direction:n}}toGround(t,o,r=0,n=[0,0,0]){let i=ie.invert(Xn,this.viewProjection),l=ie.transformPoint(qn,i,[t,o,-1]),a=ie.transformPoint(Yn,i,[t,o,1]),s=a[1]-l[1];if(Math.abs(s)<1e-9)return null;let c=(r-l[1])/s;return c<0?null:(n[0]=l[0]+(a[0]-l[0])*c,n[1]=r,n[2]=l[2]+(a[2]-l[2])*c,n)}},Xn=ie.create(),qn=[0,0,0],Yn=[0,0,0],zt=null;var Yo=e=>({rgba8:[e.RGBA8,e.RGBA,e.UNSIGNED_BYTE],srgb8:[e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE],rgba16f:[e.RGBA16F,e.RGBA,e.HALF_FLOAT],rgba32f:[e.RGBA32F,e.RGBA,e.FLOAT],r8:[e.R8,e.RED,e.UNSIGNED_BYTE],rg8:[e.RG8,e.RG,e.UNSIGNED_BYTE],r32f:[e.R32F,e.RED,e.FLOAT],rg32f:[e.RG32F,e.RG,e.FLOAT],rgb32f:[e.RGB32F,e.RGB,e.FLOAT],depth:[e.DEPTH_COMPONENT24,e.DEPTH_COMPONENT,e.UNSIGNED_INT]});function Ot(e,{alpha:t=!1,antialias:o=!1,preserveDrawingBuffer:r=!1}={}){let n=e.getContext("webgl2",{alpha:t,antialias:o,depth:!0,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:r,powerPreference:"high-performance"});if(!n)throw new Error("[clarity-gl] WebGL2 is not available");let i=Yo(n),l=p=>{throw new Error(`[clarity-gl] '${p}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`)},a=new Map,s={calls:0,triangles:0,programs:0,frames:0,restored:0,culled:0},c=null,f=null,m=e.width,v=e.height,u=null,d=!1,g=!1,x=0,y=new Set,w=new Set,A=()=>{g=!!(n.getExtension("EXT_color_buffer_float")||n.getExtension("EXT_color_buffer_half_float")),n.pixelStorei(n.UNPACK_ALIGNMENT,1)};A(),e.addEventListener("webglcontextlost",p=>{p.preventDefault(),d=!0}),e.addEventListener("webglcontextrestored",()=>{A(),x++,a.clear(),s.programs=0,s.restored++,u=null,c=null;for(let p in te)te[p]=void 0;for(let p of y)p._make();n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,m,v),d=!1;for(let p of w)try{p()}catch(S){console.error("[clarity-gl] onRestore:",S)}});function I(p,S,F,z){let h=n.createShader(p);if(n.shaderSource(h,S),n.compileShader(h),!n.getShaderParameter(h,n.COMPILE_STATUS)){let _=n.getShaderInfoLog(h)||"",k=+(_.match(/ERROR: \d+:(\d+)/)||[])[1],P=S.split(`
`),M=k?P.slice(Math.max(0,k-3),k+2).map((R,Q)=>`${Math.max(1,k-2)+Q}: ${R}`).join(`
`):"";throw n.deleteShader(h),Object.assign(new Error(`[clarity-gl] ${F} shader did not compile
${_}
${M}`),{shader:{backend:"webgl2",stage:F,log:_,line:k,source:S,material:z}})}return h}function V(p){p._key||(p._key=Object.entries(p.defines).map(([P,M])=>`#define ${P} ${M}
`).join("")+"\0"+p.vertex+"\0"+p.fragment+(p.feedback?"\0"+Object.keys(p.feedback).join():""));let S=a.get(p._key);if(S)return S;let F=Object.entries(p.defines).map(([P,M])=>`#define ${P} ${M}
`).join(""),z=I(n.VERTEX_SHADER,Wn+F+Hn+p.vertex,"vertex",p),h=I(n.FRAGMENT_SHADER,Wn+F+Hn+p.fragment,"fragment",p),_=n.createProgram();if(n.attachShader(_,z),n.attachShader(_,h),p.feedback&&n.transformFeedbackVaryings(_,Object.keys(p.feedback),n.SEPARATE_ATTRIBS),n.linkProgram(_),n.deleteShader(z),n.deleteShader(h),!n.getProgramParameter(_,n.LINK_STATUS)){let P=n.getProgramInfoLog(_)||"";throw Object.assign(new Error(`[clarity-gl] program did not link
`+P),{shader:{backend:"webgl2",stage:"link",log:P,material:p}})}S={id:++Dt,handle:_,uniforms:[],attributes:[],builtin:{}};let k=0;for(let P=0,M=n.getProgramParameter(_,n.ACTIVE_UNIFORMS);P<M;P++){let R=n.getActiveUniform(_,P),Q=R.name.replace(/\[0\]$/,""),G=n.getUniformLocation(_,R.name),H=R.type,O,le=null;if(H===n.SAMPLER_2D||H===n.SAMPLER_2D_SHADOW||H===n.SAMPLER_3D||H===n.SAMPLER_CUBE)le={unit:k++,target:H===n.SAMPLER_3D?n.TEXTURE_3D:H===n.SAMPLER_CUBE?n.TEXTURE_CUBE_MAP:n.TEXTURE_2D};else if(H===n.FLOAT)O=R.size>1?ce=>n.uniform1fv(G,ce):ce=>n.uniform1f(G,ce);else if(H===n.FLOAT_VEC2)O=ce=>n.uniform2fv(G,ce);else if(H===n.FLOAT_VEC3)O=ce=>n.uniform3fv(G,ce);else if(H===n.FLOAT_VEC4)O=ce=>n.uniform4fv(G,ce);else if(H===n.FLOAT_MAT4)O=ce=>n.uniformMatrix4fv(G,!1,ce);else if(H===n.FLOAT_MAT3)O=ce=>n.uniformMatrix3fv(G,!1,ce);else if(H===n.INT||H===n.BOOL)O=ce=>n.uniform1i(G,ce);else if(H===n.INT_VEC2)O=ce=>n.uniform2iv(G,ce);else continue;let pe={name:Q,loc:G,set:O,sampler:le};Q==="modelMatrix"||Q==="viewMatrix"||Q==="projectionMatrix"||Q==="cameraPosition"||Q==="tBones"?S.builtin[Q]=pe:S.uniforms.push(pe)}for(let P=0,M=n.getProgramParameter(_,n.ACTIVE_ATTRIBUTES);P<M;P++){let R=n.getActiveAttrib(_,P);R.name.startsWith("gl_")||S.attributes.push({name:R.name,loc:n.getAttribLocation(_,R.name),columns:R.type===n.FLOAT_MAT4?4:1})}return a.set(p._key,S),s.programs++,S}function C(p){if(p._gpu&&p._gpu.gl===n&&p._gpu.gen===x)return p._gpu;let S=new Map,F=new Map,z=new Map,h=null,_=0,k=0;return p._gpu={vaos:F,gl:n,gen:x,lookups:z,buffer(P){let M=p.attributes[P];if(M.shared)return C(M.shared[0]).buffer(M.shared[1]);let R=S.get(P);return R||(R={handle:n.createBuffer(),version:0},S.set(P,R)),R.version!==M.version&&(n.bindBuffer(n.ARRAY_BUFFER,R.handle),R.version===0||R.bytes!==M.data.byteLength?(n.bufferData(n.ARRAY_BUFFER,M.data,M.dynamic?n.DYNAMIC_DRAW:n.STATIC_DRAW),R.bytes=M.data.byteLength):n.bufferSubData(n.ARRAY_BUFFER,0,M.data),R.version=M.version),R.handle},index(){return p.index?(h||(h=n.createBuffer()),_!==p.index.version&&(n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,h),n.bufferData(n.ELEMENT_ARRAY_BUFFER,p.index.data,n.STATIC_DRAW),_=p.index.version,k=p.index.data instanceof Uint32Array?n.UNSIGNED_INT:n.UNSIGNED_SHORT),k):0},get indexBuf(){return h},free(){for(let P of S.values())n.deleteBuffer(P.handle);for(let P of F.values())n.deleteVertexArray(P);h&&n.deleteBuffer(h);for(let P of z.values())P.dispose()}}}function E(p,S){let F=C(p),z=F.vaos.get(S.id),h=!z;h&&(z=n.createVertexArray(),F.vaos.set(S.id,z)),n.bindVertexArray(z);for(let k of S.attributes){let P=p.attributes[k.name];if(!P){if(k.columns===4)for(let G=0;G<4;G++)n.vertexAttrib4f(k.loc+G,G===0?1:0,G===1?1:0,G===2?1:0,G===3?1:0);else{let G=k.name==="color"||k.name==="instanceColor"?1:0;n.vertexAttrib4f(k.loc,G,G,G,k.name==="skinWeight"?0:1)}continue}let M=F.buffer(k.name);if(!h)continue;n.bindBuffer(n.ARRAY_BUFFER,M);let R=P.size/k.columns,Q=k.columns>1?P.size*4:0;for(let G=0;G<k.columns;G++)n.enableVertexAttribArray(k.loc+G),n.vertexAttribPointer(k.loc+G,R,n.FLOAT,!1,Q,G*R*4),n.vertexAttribDivisor(k.loc+G,P.instanced?1:0)}let _=F.index();return h&&p.index&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,F.indexBuf),_}let j=(p,S,F,z,h=1)=>{let _=S==="nearest"?n.NEAREST:n.LINEAR,k=F==="repeat"?n.REPEAT:n.CLAMP_TO_EDGE;if(h>1&&z&&S!=="nearest"){let P=n.getExtension("EXT_texture_filter_anisotropic");P&&n.texParameterf(p,P.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(h,n.getParameter(P.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1))}n.texParameteri(p,n.TEXTURE_MIN_FILTER,z?n.LINEAR_MIPMAP_LINEAR:_),n.texParameteri(p,n.TEXTURE_MAG_FILTER,_),n.texParameteri(p,n.TEXTURE_WRAP_S,k),n.texParameteri(p,n.TEXTURE_WRAP_T,k),p===n.TEXTURE_3D&&n.texParameteri(p,n.TEXTURE_WRAP_R,k)};function D({width:p,height:S,data:F=null,format:z="rgba8",filter:h="linear",wrap:_="clamp",compare:k=!1,mipmap:P=!1,srgb:M=!1,anisotropy:R=1}){let Q=zt&&zt.formats[z],[G,H,O]=Q?[]:i[z]||l(z),le=F,pe={tex:null,target:n.TEXTURE_2D,width:p,height:S,update(ce){if(le=ce,Q){n.deleteTexture(pe.tex),pe._make();return}n.bindTexture(n.TEXTURE_2D,pe.tex),n.texSubImage2D(n.TEXTURE_2D,0,0,0,p,S,H,O,ce),P&&n.generateMipmap(n.TEXTURE_2D)},dispose(){n.deleteTexture(pe.tex),y.delete(pe)},_make(){if(pe.tex=n.createTexture(),n.bindTexture(n.TEXTURE_2D,pe.tex),Q){zt.upload(n,Q,{width:p,height:S,format:z,srgb:M,levels:Array.isArray(le)?le:[le]}),j(n.TEXTURE_2D,h,_,Array.isArray(le)&&le.length>1,R);return}n.texImage2D(n.TEXTURE_2D,0,G,p,S,0,H,O,le),P&&n.generateMipmap(n.TEXTURE_2D),j(n.TEXTURE_2D,z==="depth"&&!k?"nearest":h,_,P,R),k&&(n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_FUNC,n.LEQUAL))}};return pe._make(),y.add(pe),pe}function U({size:p,width:S=p,height:F=p,depth:z=p,data:h,filter:_="linear",wrap:k="repeat",format:P="r8"}){let[M,R,Q]=i[P],G=h,H={tex:null,target:n.TEXTURE_3D,width:S,height:F,depth:z,update(O){G=O,n.bindTexture(n.TEXTURE_3D,H.tex),n.texSubImage3D(n.TEXTURE_3D,0,0,0,0,S,F,z,R,Q,O)},dispose(){n.deleteTexture(H.tex),y.delete(H)},_make(){H.tex=n.createTexture(),n.bindTexture(n.TEXTURE_3D,H.tex),n.texImage3D(n.TEXTURE_3D,0,M,S,F,z,0,R,Q,G),j(n.TEXTURE_3D,_,k)}};return H._make(),y.add(H),H}function T(p){let S=p._gpu;return!S||S.gl!==n?(S=p._gpu=p.depth?U({width:p.width,height:p.height,depth:p.depth,data:p.data,filter:p.filter,wrap:p.wrap,format:p.format}):D(p),S.version=p.version,S.gl=n):S.version!==p.version&&(S.update(p.data),S.version=p.version),S}function W(p,S,{format:F="rgba16f",depth:z=!1,samples:h=0,filter:_="linear",wrap:k="clamp"}={}){p=Math.max(1,p|0),S=Math.max(1,S|0),F==="rgba16f"&&!g&&(F="rgba8");let P=z==="shadow",M=[],R={width:p,height:S,texture:null,depthTexture:null,fbo:null,draw:null,dirty:!1,dispose(){M.forEach(Q=>Q()),M=[],R.texture?.dispose(),R.depthTexture?.dispose(),y.delete(R)},_make(){let Q=n.createFramebuffer();if(M=[()=>n.deleteFramebuffer(Q)],R.fbo=R.draw=Q,R.dirty=!1,n.bindFramebuffer(n.FRAMEBUFFER,Q),P?(n.drawBuffers([n.NONE]),n.readBuffer(n.NONE)):n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,R.texture.tex,0),R.depthTexture)n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,R.depthTexture.tex,0);else if(z){let G=n.createRenderbuffer();M.push(()=>n.deleteRenderbuffer(G)),n.bindRenderbuffer(n.RENDERBUFFER,G),n.renderbufferStorage(n.RENDERBUFFER,n.DEPTH_COMPONENT24,p,S),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,G)}if(h>0&&!P){let G=n.createFramebuffer(),H=n.createRenderbuffer(),O=Math.min(h,n.getParameter(n.MAX_SAMPLES));n.bindFramebuffer(n.FRAMEBUFFER,G),n.bindRenderbuffer(n.RENDERBUFFER,H),n.renderbufferStorageMultisample(n.RENDERBUFFER,O,i[F][0],p,S),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,H);let le=null;z&&(le=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,le),n.renderbufferStorageMultisample(n.RENDERBUFFER,O,n.DEPTH_COMPONENT24,p,S),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,le)),n.checkFramebufferStatus(n.FRAMEBUFFER)===n.FRAMEBUFFER_COMPLETE?(R.draw=G,R.resolveBits=n.COLOR_BUFFER_BIT|(z==="texture"?n.DEPTH_BUFFER_BIT:0),M.push(()=>{n.deleteFramebuffer(G),n.deleteRenderbuffer(H),le&&n.deleteRenderbuffer(le)})):(n.deleteFramebuffer(G),n.deleteRenderbuffer(H),le&&n.deleteRenderbuffer(le))}n.bindFramebuffer(n.FRAMEBUFFER,c?c.draw:null)}};return P||(R.texture=D({width:p,height:S,format:F,filter:_,wrap:k})),(z==="texture"||P)&&(R.depthTexture=D({width:p,height:S,format:"depth",compare:P,filter:P?"linear":"nearest"})),R._make(),y.add(R),R}function Y(p){!p||p.draw===p.fbo||!p.dirty||(n.bindFramebuffer(n.READ_FRAMEBUFFER,p.draw),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,p.fbo),n.blitFramebuffer(0,0,p.width,p.height,0,0,p.width,p.height,p.resolveBits,n.NEAREST),p.dirty=!1)}function $(p=null){p!==c&&Y(c),c=p,n.bindFramebuffer(n.FRAMEBUFFER,p?p.draw:f?f.fbo:null),!p&&f?ne(f.x,f.y,f.width,f.height):(n.viewport(0,0,p?p.width:m,p?p.height:v),n.disable(n.SCISSOR_TEST)),p&&(p.dirty=!0)}let ne=(p,S,F,z)=>{n.viewport(p,S,F,z),n.enable(n.SCISSOR_TEST),n.scissor(p,S,F,z)};function K(p,S,F,z){if(p===void 0){!c&&f?ne(f.x,f.y,f.width,f.height):(n.viewport(0,0,c?c.width:m,c?c.height:v),n.disable(n.SCISSOR_TEST));return}ne(p,S,F,z)}function he(p=0,S=0,F=0,z=1,h=!0){n.colorMask(!0,!0,!0,!0),n.depthMask(!0),n.clearColor(p,S,F,z),n.clear(n.COLOR_BUFFER_BIT|(h?n.DEPTH_BUFFER_BIT:0)),te.depthWrite=!0,te.colorWrite=!0}let te={blend:void 0,depthTest:void 0,depthWrite:void 0,cull:void 0,offset:void 0,colorWrite:void 0};function Z(p){te.blend!==p.blend&&(te.blend=p.blend,p.blend?(n.enable(n.BLEND),p.blend==="add"?n.blendFunc(n.ONE,n.ONE):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)):n.disable(n.BLEND)),te.depthTest!==p.depthTest&&(te.depthTest=p.depthTest,p.depthTest?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),n.depthFunc(n.LEQUAL)),te.depthWrite!==p.depthWrite&&(te.depthWrite=p.depthWrite,n.depthMask(p.depthWrite)),te.colorWrite!==p.colorWrite&&(te.colorWrite=p.colorWrite,n.colorMask(p.colorWrite,p.colorWrite,p.colorWrite,p.colorWrite)),te.cull!==p.cull&&(te.cull=p.cull,p.cull==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(p.cull==="front"?n.FRONT:n.BACK)));let S=p.polygonOffset;te.offset!==S&&(te.offset=S,S?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(S[0],S[1])):n.disable(n.POLYGON_OFFSET_FILL))}function oe(p,S){for(let F of p.uniforms){let z=S[F.name];if(!z)continue;let h=typeof z=="function"?z():z.peek?z.peek():z.value;F.sampler?(n.activeTexture(n.TEXTURE0+F.sampler.unit),n.bindTexture(F.sampler.target,h?h.tex||T(h).tex:null),n.uniform1i(F.loc,F.sampler.unit)):h!=null&&F.set(h)}}function ae(p,S){let F=E(p,S),z=p.count,h=p.mode==="lines"?n.LINES:p.mode==="points"?n.POINTS:n.TRIANGLES;if(p.instances!==void 0){if(p.instances<=0)return;p.index?n.drawElementsInstanced(h,z,F,0,p.instances):n.drawArraysInstanced(h,0,z,p.instances),h===n.TRIANGLES&&(s.triangles+=z/3*p.instances)}else p.index?n.drawElements(h,z,F,0):n.drawArrays(h,0,z),h===n.TRIANGLES&&(s.triangles+=z/3);s.calls++}let b=null,N=0;function L(p,S){S&&S._stamp!==N&&(S._stamp=N,S.update()),b??(b=new xt({width:4,height:1,data:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),format:"rgba32f",filter:"nearest"})),n.activeTexture(n.TEXTURE0+p.sampler.unit),n.bindTexture(n.TEXTURE_2D,T(S?S.texture:b).tex),n.uniform1i(p.loc,p.sampler.unit)}let B=[];function X(p){if(p.visible){p.geometry&&p.material&&B.push(p);for(let S of p.children)X(S)}}function q(p,S,{override:F=null,layers:z=1}={}){if(!d){p.updateWorld(null),N++,B.length=0,X(p),B.sort((h,_)=>!!h.material.blend-!!_.material.blend||h.order-_.order);for(let h of B){if(!(h.layers&z))continue;if(S.sees&&!S.sees(h)){s.culled++;continue}let _=F||h.material,k=V(_);u!==k&&(n.useProgram(k.handle),u=k),Z(_);let P=k.builtin;P.modelMatrix&&P.modelMatrix.set(h.world),P.viewMatrix&&P.viewMatrix.set(S.view),P.projectionMatrix&&P.projectionMatrix.set(S.projection),P.cameraPosition&&P.cameraPosition.set(S.position),P.tBones&&L(P.tBones,h.skin),oe(k,_.uniforms),ae(h.geometry,k)}n.bindVertexArray(null)}}function J(p,S){if(d)return;let F=V(S);u!==F&&(n.useProgram(F.handle),u=F),Z(S),F.builtin.tBones&&L(F.builtin.tBones,null),oe(F,S.uniforms),ae(p,F),n.bindVertexArray(null)}return{backend:"webgl2",gl:n,canvas:e,stats:s,texture:D,texture3D:U,target:W,setTarget:$,viewport:K,clear:he,render:q,draw:J,program:V,get floatTargets(){return g},flush(){},_k:{use(p){let S=V(p);return u!==S&&(n.useProgram(S.handle),u=S),oe(S,p.uniforms),S},bind:E,gpu:C},get lost(){return d},onRestore(p){return w.add(p),()=>w.delete(p)},setSize(p,S){m=e.width=Math.max(1,Math.round(p)),v=e.height=Math.max(1,Math.round(S)),c||n.viewport(0,0,m,v)},get width(){return f?f.width:m},get height(){return f?f.height:v},screen(p=null){f=p,c||$(null)},dispose(){for(let p of a.values())n.deleteProgram(p.handle);a.clear(),n.getExtension("WEBGL_lose_context")?.loseContext()}}}function Ut(e,t,o,r){if(e.lost)return;if(e._feedback){e._feedback(t,o,r);return}let n=e.gl,i=e._k;if(r.lookup)for(let f of Object.values(r.lookup)){let m=i.gpu(t),v=t.attributes[f],u=m.buffer(f),d=v.data.length/v.size,g=Math.min(d,1024),x=Math.floor(d/g),y=m.lookups.get(f);y||m.lookups.set(f,y=e.texture({width:g,height:x,format:["","r32f","rg32f","rgb32f","rgba32f"][v.size],filter:"nearest"})),n.bindBuffer(n.PIXEL_UNPACK_BUFFER,u),n.bindTexture(n.TEXTURE_2D,y.tex),n.texSubImage2D(n.TEXTURE_2D,0,0,0,g,x,[0,n.RED,n.RG,n.RGB,n.RGBA][v.size],n.FLOAT,0),n.bindBuffer(n.PIXEL_UNPACK_BUFFER,null),r.uniforms["t_"+f].value=y}let l=i.use(r),a=i.gpu(o),s=Object.values(r.feedback).map(f=>a.buffer(f));i.bind(t,l),n.bindBuffer(n.ARRAY_BUFFER,null);let c=e.stats.restored;(!i.tf||i.tfMade!==c)&&(i.tf=n.createTransformFeedback(),i.tfMade=c),n.bindTransformFeedback(n.TRANSFORM_FEEDBACK,i.tf);for(let f=0;f<s.length;f++)n.bindBufferBase(n.TRANSFORM_FEEDBACK_BUFFER,f,s[f]);n.enable(n.RASTERIZER_DISCARD),n.beginTransformFeedback(n.POINTS),n.drawArrays(n.POINTS,0,t.count),n.endTransformFeedback(),n.disable(n.RASTERIZER_DISCARD);for(let f=0;f<s.length;f++)n.bindBufferBase(n.TRANSFORM_FEEDBACK_BUFFER,f,null);n.bindTransformFeedback(n.TRANSFORM_FEEDBACK,null),n.bindVertexArray(null),e.stats.calls++}function Kn(e,t,o){let r=e/2,n=t/2,i=o/2,l=[],a=(s,c,f,m)=>l.push(...s,...c,...f,...s,...f,...m);return a([-r,-n,i],[r,-n,i],[r,n,i],[-r,n,i]),a([r,-n,-i],[-r,-n,-i],[-r,n,-i],[r,n,-i]),a([r,-n,i],[r,-n,-i],[r,n,-i],[r,n,i]),a([-r,-n,-i],[-r,-n,i],[-r,n,i],[-r,n,-i]),a([-r,n,i],[r,n,i],[r,n,-i],[-r,n,-i]),a([-r,-n,-i],[r,-n,-i],[r,-n,i],[-r,-n,i]),l}function Bt(e,t,o=10,{top:r=e,open:n=!1}={}){let i=t/2,l=[];for(let a=0;a<o;a++){let s=a/o*Math.PI*2,c=(a+1)/o*Math.PI*2,f=Math.sin(s),m=Math.cos(s),v=Math.sin(c),u=Math.cos(c),d=f*e,g=m*e,x=v*e,y=u*e,w=f*r,A=m*r,I=v*r,V=u*r;e>0&&l.push(d,-i,g,x,-i,y,I,i,V),r>0&&l.push(d,-i,g,I,i,V,w,i,A),!n&&(r>0&&l.push(0,i,0,w,i,A,I,i,V),e>0&&l.push(0,-i,0,x,-i,y,d,-i,g))}return l}var Zn=(e,t,o=10)=>Bt(e,t,o,{top:0});function It(e=1,t=2){let o=(1+Math.sqrt(5))/2,r=[],n=t+1,i=[[-1,o,0],[1,o,0],[-1,-o,0],[1,-o,0],[0,-1,o],[0,1,o],[0,-1,-o],[0,1,-o],[o,0,-1],[o,0,1],[-o,0,-1],[-o,0,1]],l=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],a=(c,f,m)=>[c[0]+(f[0]-c[0])*m,c[1]+(f[1]-c[1])*m,c[2]+(f[2]-c[2])*m],s=c=>{let f=e/Math.hypot(c[0],c[1],c[2]);r.push(c[0]*f,c[1]*f,c[2]*f)};for(let c=0;c<l.length;c+=3){let f=i[l[c]],m=i[l[c+1]],v=i[l[c+2]],u=[];for(let d=0;d<=n;d++){let g=a(f,v,d/n),x=a(m,v,d/n),y=n-d,w=[];for(let A=0;A<=y;A++)w.push(y===0?g:a(g,x,A/y));u.push(w)}for(let d=0;d<n;d++)for(let g=0;g<2*(n-d)-1;g++){let x=g>>1;g%2===0?(s(u[d][x+1]),s(u[d+1][x]),s(u[d][x])):(s(u[d][x+1]),s(u[d+1][x+1]),s(u[d+1][x]))}}return r}function Jn(e=1){let t=e,o=[];for(let r of[1,-1])for(let n=0;n<4;n++){let i=[[t,0,0],[0,0,-t],[-t,0,0],[0,0,t]][n],l=[[t,0,0],[0,0,-t],[-t,0,0],[0,0,t]][(n+1)%4];r>0?o.push(0,t,0,...i,...l):o.push(0,-t,0,...l,...i)}return o}function Qn(e,t,o=24,r=8){let n=[],i=(l,a)=>{let s=l/o*Math.PI*2,c=a/r*Math.PI*2,f=e+Math.cos(c)*t;return[Math.sin(s)*f,Math.sin(c)*t,Math.cos(s)*f]};for(let l=0;l<o;l++)for(let a=0;a<r;a++){let s=i(l,a),c=i(l+1,a),f=i(l+1,a+1),m=i(l,a+1);n.push(...s,...c,...f,...s,...f,...m)}return n}function eo(e,t){let o=e/2,r=t/2;return[-o,-r,0,o,-r,0,o,r,0,-o,-r,0,o,r,0,-o,r,0]}function to(e,t=e){let o=e/2,r=t/2;return[-o,0,r,o,0,r,o,0,-r,-o,0,r,o,0,-r,-o,0,-r]}function no(e,t=0){let o=e.length/3,r=new Float32Array(e.length),n=new Float32Array(e.length/3);for(let a=0;a<e.length;a+=9){let s=e[a+3]-e[a],c=e[a+4]-e[a+1],f=e[a+5]-e[a+2],m=e[a+6]-e[a],v=e[a+7]-e[a+1],u=e[a+8]-e[a+2];n[a/3]=c*u-f*v,n[a/3+1]=f*m-s*u,n[a/3+2]=s*v-c*m}if(t<=0){for(let a=0;a<o;a++){let s=Math.floor(a/3)*3,c=Math.hypot(n[s],n[s+1],n[s+2])||1;r[a*3]=n[s]/c,r[a*3+1]=n[s+1]/c,r[a*3+2]=n[s+2]/c}return r}let i=Math.cos(t*Math.PI/180),l=new Map;for(let a=0;a<o;a++){let s=Math.round(e[a*3]*1e4)+","+Math.round(e[a*3+1]*1e4)+","+Math.round(e[a*3+2]*1e4),c=l.get(s);c?c.push(a):l.set(s,[a])}for(let a of l.values())for(let s of a){let c=Math.floor(s/3)*3,f=Math.hypot(n[c],n[c+1],n[c+2])||1,m=0,v=0,u=0;for(let g of a){let x=Math.floor(g/3)*3,y=Math.hypot(n[x],n[x+1],n[x+2]);y>0&&(n[c]*n[x]+n[c+1]*n[x+1]+n[c+2]*n[x+2])/(f*y)>=i&&(m+=n[x],v+=n[x+1],u+=n[x+2])}let d=Math.hypot(m,v,u)||1;r[s*3]=m/d,r[s*3+1]=v/d,r[s*3+2]=u/d}return r}var Ko=`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,oo=null,Zo=()=>oo||(oo=new Se({attributes:{position:{data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),size:3}}})),ye={aces:`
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
`};function Ee(e,t={},{defines:o={},blend:r=null}={}){let n=xe({vertex:Ko,fragment:e,uniforms:t,defines:o,blend:r,depthTest:!1,depthWrite:!1,cull:"none"});return{material:n,uniforms:t,render(i,l=null){i.setTarget(l),i.draw(Zo(),n)}}}var Jo=`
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
`,Qo=`
in vec2 vUv; out vec4 o;
uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uSpread;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0;
  s += (texture(tLow, vUv + vec2(t.x, 0.0)).rgb + texture(tLow, vUv - vec2(t.x, 0.0)).rgb + texture(tLow, vUv + vec2(0.0, t.y)).rgb + texture(tLow, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tLow, vUv + t).rgb + texture(tLow, vUv - t).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb + texture(tLow, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(s / 16.0 * uSpread + texture(tHigh, vUv).rgb, 1.0);
}
`;function io(e,{levels:t=5,threshold:o=1,knee:r=.5,spread:n=1}={}){let i=Ee(Jo,{tSrc:{value:null},uTexel:{value:[0,0]},uThreshold:{value:o},uKnee:{value:r},uFirst:{value:0}}),l=Ee(Qo,{tLow:{value:null},tHigh:{value:null},uTexel:{value:[0,0]},uSpread:{value:n}}),a=[],s=[],c=1,f=1,m=()=>{for(let v of[...a,...s])v.dispose();a=[],s=[]};return{uniforms:{threshold:i.uniforms.uThreshold,knee:i.uniforms.uKnee,spread:l.uniforms.uSpread},setSize(v,u){m(),c=v,f=u;for(let d=0;d<t;d++){let g=Math.max(2,v>>d+1),x=Math.max(2,u>>d+1);a.push(e.target(g,x)),d<t-1&&s.push(e.target(g,x))}},render(v){if(!a.length)return v;for(let d=0;d<a.length;d++){let g=d===0?c:a[d-1].width,x=d===0?f:a[d-1].height;i.uniforms.tSrc.value=d===0?v:a[d-1].texture,i.uniforms.uTexel.value=[1/g,1/x],i.uniforms.uFirst.value=d===0?1:0,i.render(e,a[d])}let u=a[a.length-1];for(let d=a.length-2;d>=0;d--)l.uniforms.tLow.value=u.texture,l.uniforms.tHigh.value=a[d].texture,l.uniforms.uTexel.value=[1/u.width,1/u.height],l.render(e,s[d]),u=s[d];return u.texture},dispose(){m()}}}var ro=(e,t)=>`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor;${t?" uniform sampler2D tBloom; uniform float uBloom;":""}
uniform float uExposure; uniform float uVignette; uniform float uGrain; uniform float uTime;
${e==="aces"?ye.aces:e==="none"?"":ye.acesHill}${ye.srgb}${ye.hash}
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  ${t?"c += texture(tBloom, vUv).rgb * uBloom;":""}
  vec2 d = vUv - 0.5;
  c *= uExposure * (1.0 - uVignette * dot(d, d) * 2.0);
  c = toSRGB(${e==="aces"?"aces(c)":e==="none"?"clamp(c, 0.0, 1.0)":"acesHill(c)"});
  c += (hash12(gl_FragCoord.xy + uTime * 61.0) - 0.5) * uGrain;
  o = vec4(c, 1.0);
}`;function $t({exposure:e=1,bloom:t=.5,threshold:o=1,knee:r=.5,levels:n=5,spread:i=1,samples:l=4,vignette:a=0,grain:s=0,tone:c="hill",passes:f=[]}={}){return m=>{let{renderer:v,scene:u,camera:d,background:g=()=>[0,0,0]}=m,x=t?io(v,{levels:n,threshold:o,knee:r,spread:i}):null,y={tColor:{value:null},uExposure:{value:e},uVignette:{value:a},uGrain:{value:s},uTime:{value:0}};x&&(y.tBloom={value:null},y.uBloom={value:Number(t)||0});let w=Ee(ro(c,!!x),y),A=x&&{kind:"bloom",off:!1},I=null,V=f.map(Z=>Z(m)),C=V.filter(Z=>Z.stage!=="screen"),E=V.filter(Z=>Z.stage==="screen"),j=V.some(Z=>Z.depth),D=null,U=[],T=[],W=1,Y=1,$=1,ne=Z=>Z<=.04045?Z/12.92:Math.pow((Z+.055)/1.055,2.4),K=()=>{D?.dispose();for(let Z of[...U,...T])Z.dispose()},he=()=>{K();let Z=Math.max(2,Math.round(W*$)),oe=Math.max(2,Math.round(Y*$));D=v.target(Z,oe,{depth:j?"texture":!0,samples:l}),U=C.slice(0,2).map(()=>v.target(Z,oe)),T=E.slice(0,2).map(()=>v.target(Z,oe,{format:"rgba8"})),x?.setSize(Z,oe);for(let ae of V)ae.setSize?.(Z,oe)},te={uniforms:{exposure:y.uExposure,bloom:y.uBloom||{value:0},vignette:y.uVignette,grain:y.uGrain},passes:V,glow:A,held:!1,render(Z=0){D||he();let oe=g(),ae={camera:d,dt:Z,width:D.width,height:D.height,pixelRatio:$,depth:D.depthTexture,held:te.held};v.setTarget(D),v.clear(ne(oe[0]),ne(oe[1]),ne(oe[2]),1),v.render(u,d);let b=D.texture,N=0,L=0,B=0;for(let q of C)q.off||(q.render(b,U[N%2],ae),b=U[N++%2].texture);y.tColor.value=b;let X=x&&!A.off;X&&(y.tBloom.value=x.render(b)),y.uTime.value=(y.uTime.value+Z)%64;for(let q of E)q.off||L++;(X||!x?w:I||(I=Ee(ro(c,!1),y))).render(v,L?T[0]:null);for(let q of E)q.off||q.render(T[B%2].texture,++B===L?null:T[B%2],ae)},setSize(Z,oe){W=Z,Y=oe,he()},setPixelRatio(Z){$=Z},dispose(){K(),x?.dispose();for(let Z of V)Z.dispose?.()}};return te}}var se=8,it=6;function at(e){if(Array.isArray(e)||ArrayBuffer.isView(e))return[e[0],e[1],e[2]];let t=e;if(typeof e=="string"){let o=e.replace("#","");o.length===3&&(o=o[0]+o[0]+o[1]+o[1]+o[2]+o[2]),t=parseInt(o,16)}return t=Number(t)||0,[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]}function de(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]]:at(e).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4))}function er(e){return Array.isArray(e)||ArrayBuffer.isView(e)?[e[0],e[1],e[2]].map(t=>t<=.0031308?t*12.92:1.055*Math.pow(t,1/2.4)-.055):at(e)}var He=`
uniform vec3 uSkyLight;          // light from above and from below: colour × strength
uniform vec3 uGroundLight;
uniform vec3 uSunDir;            // towards the sun
uniform vec3 uSunLight;
uniform mat4 uSunVP[4];          // the world as the sun sees it: one for each cascade of its shadow (one, when there are none)
uniform vec4 uSunTile[4];        // the part of the map a cascade is drawn in: its corner and its width, and how much further to step off the surface there
uniform sampler2DShadow tSunShadow;
uniform vec3 uSunShadow;         // how many cascades (0: the sun casts no shadows) · one texel · how far to step off the surface
uniform vec4 uPointPos[${se}];        // where a lamp is, and how far it reaches (0: no limit)
uniform vec4 uPointLight[${se}];      // its colour × strength, and how fast it fades
uniform vec4 uPointDir[${se}];
uniform vec4 uPointCone[${se}];
uniform mat4 uLampVP[${it}];
uniform vec4 uLampTile[${it}];
uniform sampler2DShadow tLampShadow;
uniform float uLampMap;
uniform vec3 uFogColor;
uniform vec3 uFog;               // near, far (0: none), density
uniform float uScreen;           // 1: this picture goes straight to the screen
${ye.acesHill}
${ye.srgb}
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
  for (int i = 0; i < ${se}; i++) {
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
`;function st(){let e={uSkyLight:{value:[0,0,0]},uGroundLight:{value:[0,0,0]},uSunDir:{value:[.35,.8,.45]},uSunLight:{value:[0,0,0]},uSunVP:{value:new Float32Array(64)},uSunTile:{value:new Float32Array([0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1])},tSunShadow:{value:null},uSunShadow:{value:[0,0,0]},uPointPos:{value:new Float32Array(se*4)},uPointLight:{value:new Float32Array(se*4)},uPointDir:{value:new Float32Array(se*4).fill(-2)},uPointCone:{value:new Float32Array(se*4)},uLampVP:{value:new Float32Array(it*16)},uLampTile:{value:new Float32Array(it*4)},tLampShadow:{value:null},uLampMap:{value:1},uFogColor:{value:[0,0,0]},uFog:{value:[0,0,0]},uScreen:{value:1}},t=null,o=[0,0,0],r=[0,0,0],n=[0,0,0],i=null,l=null,a=[5,10,5],s=[0,0,0],c=()=>{for(let u=0;u<3;u++)e.uSkyLight.value[u]=r[u]+o[u],e.uGroundLight.value[u]=n[u]+o[u]},f=Array.from({length:se},()=>({on:!1,cone:!1,position:[0,0,0],dir:[0,-1,0],angle:0,reach:0})),m=u=>((!l||l.of!==u)&&(l?.tex.dispose(),l={of:u,tex:u.texture({width:1,height:1,format:"depth",compare:!0})}),l.tex),v={uniforms:e,_lit:[],_env:null,_owned:new Set,_lamps:f,_lampless(u){let d=e.uPointCone.value;for(let g=0;g<se;g++)d[g*4+1]=d[g*4+2]=0;return e.tLampShadow.value=m(u),v},sky(u="#ffffff",d="#000000",g=1){return r=de(u).map(x=>x*g),n=de(d).map(x=>x*g),c(),v},ambient(u="#ffffff",d=0){return o=de(u).map(g=>g*d),c(),v},sun(u=[5,10,5],d="#ffffff",g=1,x=[0,0,0]){let y=[u[0]-x[0],u[1]-x[1],u[2]-x[2]],w=Math.hypot(y[0],y[1],y[2])||1,A=de(d);return e.uSunDir.value=[y[0]/w,y[1]/w,y[2]/w],e.uSunLight.value=[A[0]*g,A[1]*g,A[2]*g],a=[u[0],u[1],u[2]],s=[x[0],x[1],x[2]],v},point(u,d,g="#ffffff",x=1,y=0,w=2){if(u<0||u>=se)return v;let A=de(g);e.uPointPos.value.set([d[0],d[1],d[2],y],u*4),e.uPointLight.value.set([A[0]*x,A[1]*x,A[2]*x,w],u*4),e.uPointDir.value[u*4+3]=-2;let I=f[u];return I.on=x>0,I.cone=!1,I.reach=y,I.position[0]=d[0],I.position[1]=d[1],I.position[2]=d[2],v},spot(u,d,g=[0,0,0],x="#ffffff",y=1,{angle:w=30,penumbra:A=.2,reach:I=0,decay:V=2}={}){if(u<0||u>=se)return v;v.point(u,d,x,y,I,V);let C=[g[0]-d[0],g[1]-d[1],g[2]-d[2]],E=Math.hypot(C[0],C[1],C[2])||1,j=Math.min(89,Math.max(1,w))*Math.PI/180,D=Math.cos(j),U=Math.max(D+1e-4,Math.cos(j*(1-Math.min(1,Math.max(0,A)))));e.uPointDir.value.set([C[0]/E,C[1]/E,C[2]/E,D],u*4),e.uPointCone.value[u*4]=U;let T=f[u];return T.cone=!0,T.angle=j*180/Math.PI,T.dir[0]=C[0]/E,T.dir[1]=C[1]/E,T.dir[2]=C[2]/E,v},fog(u,{near:d=0,far:g=0,density:x=0}={}){return t=u??null,e.uFog.value=u==null?[0,0,0]:[d,g,x],v.toScreen(e.uScreen.value>.5)},castShadows(u,d,{size:g=1024,extent:x=10,near:y=.5,far:w=200,layers:A=2,bias:I=.04}={}){(!i||i.size!==g||i.of!==u)&&(i?.target.dispose(),i={size:g,of:u,target:u.target(g,g,{depth:"shadow"}),camera:new We,depth:so()});let V=e.uSunDir.value,C=i.camera,E=Math.hypot(a[0]-s[0],a[1]-s[1],a[2]-s[2])||20;return C.ortho(-x,x,-x,x,y,w),C.place([s[0]+V[0]*E,s[1]+V[1]*E,s[2]+V[2]*E],s,Math.abs(V[1])>.99?[0,0,1]:[0,1,0]),u.setTarget(i.target),u.clear(0,0,0,0),u.render(d,C,{override:i.depth,layers:A}),e.uSunVP.value.set(C.viewProjection,0),e.uSunTile.value.set([0,0,1,1],0),e.tSunShadow.value=i.target.depthTexture,e.uSunShadow.value=[1,1/g,I],e.tLampShadow.value||v._lampless(u),v},noShadows(u){let d=l&&l.tex;return e.tSunShadow.value=m(u),e.uSunShadow.value=[0,0,0],(!e.tLampShadow.value||e.tLampShadow.value===d)&&v._lampless(u),v},dispose(){i?.target.dispose(),l?.tex.dispose(),i=l=null;for(let u of[...v._owned])u.dispose();v._owned.clear()},toScreen(u){return e.uScreen.value=u?1:0,t!=null&&(e.uFogColor.value=u?er(t):de(t)),v}};return v}var ao=`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`,jt=`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${ao}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`,tr=`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
${He}
void main() {
  vec3 N = uSurface.z > 0.5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vN);
  if (!gl_FrontFacing && uSurface.z < 0.5) N = -N;
  vec3 c = shade(uColor * vColor, N, vW, normalize(cameraPosition - vW), uSurface.x, uSurface.y, uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0) + uEmissive;
  o = vec4(finish(c, vDepth), uOpacity);
}
`,nr=`
in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 uColor; uniform float uOpacity;
${He}
void main() { o = vec4(finish(uColor * vColor, vDepth), uOpacity); }
`,so=()=>xe({vertex:jt,fragment:"out vec4 o; void main() { o = vec4(0.0); }",polygonOffset:[1.5,3]});function or(e,t){return e._lit?.push(new WeakRef(t)),e._env?.(t),t}function lo(e,t){return e.set=o=>(t(o),e),e}function lt(e,t={}){let o={color:"#ffffff",emissive:"#000000",emissiveIntensity:1,roughness:1,metalness:0,flatShading:!1,receiveShadow:!1,opacity:1,side:"front",...t},r={...e.uniforms,uColor:{value:[1,1,1]},uEmissive:{value:[0,0,0]},uSurface:{value:[1,0,0,0]},uOpacity:{value:1}},n=xe({vertex:jt,fragment:tr,uniforms:r,cull:o.side==="double"?"none":o.side==="back"?"front":"back",blend:o.opacity<1?"alpha":null,depthWrite:o.opacity>=1});n.still=!0;let i=l=>{Object.assign(o,l),r.uColor.value=de(o.color);let a=de(o.emissive),s=Number(o.emissiveIntensity??1);r.uEmissive.value=[a[0]*s,a[1]*s,a[2]*s],r.uSurface.value=[Number(o.roughness),Number(o.metalness),o.flatShading?1:0,o.receiveShadow?1:0],r.uOpacity.value=Number(o.opacity),n.blend=o.opacity<1?"alpha":null,n.depthWrite=o.opacity>=1};return i({}),or(e,n),lo(n,i)}function Gt(e,t={}){let o={color:"#ffffff",opacity:1,side:"front",blend:null,...t},r={...e.uniforms,uColor:{value:[1,1,1]},uOpacity:{value:1}},n=xe({vertex:jt,fragment:nr,uniforms:r,cull:o.side==="double"?"none":o.side==="back"?"front":"back"});n.still=!0;let i=l=>{Object.assign(o,l),r.uColor.value=de(o.color),r.uOpacity.value=Number(o.opacity),n.blend=o.blend||(o.opacity<1?"alpha":null),n.depthWrite=!n.blend};return i({}),lo(n,i)}var rr=`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
uniform vec2 uMaps;              // how deep the normal map cuts, and below what alpha a pixel is not drawn
uniform sampler2D tMap; uniform sampler2D tNormalMap; uniform sampler2D tSurfaceMap; uniform sampler2D tEmissiveMap; uniform sampler2D tOcclusionMap; uniform float uOcclusion;
${He}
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
`;function Vt(e,t={}){let o={map:null,normalMap:null,normalScale:1,surfaceMap:null,emissiveMap:null,occlusionMap:null,occlusionStrength:1,alphaTest:0,transparent:!1,...t},r=lt(e,t),n=r.uniforms,i=r.set;Object.assign(n,{uMaps:{value:[1,0]},tMap:{value:null},tNormalMap:{value:null},tSurfaceMap:{value:null},tEmissiveMap:{value:null},tOcclusionMap:{value:null},uOcclusion:{value:1}}),r.fragment=rr,r._env=!1;let l=null;return r.set=(a={})=>{i(a),Object.assign(o,a),n.uMaps.value=[Number(o.normalScale),Number(o.alphaTest)],n.tMap.value=o.map,n.tNormalMap.value=o.normalMap,n.tSurfaceMap.value=o.surfaceMap,n.tEmissiveMap.value=o.emissiveMap,n.tOcclusionMap.value=o.occlusionMap,n.uOcclusion.value=Number(o.occlusionStrength),o.transparent&&(r.blend="alpha",r.depthWrite=!1);let s={};o.map&&(s.MAP=1),o.normalMap&&(s.NORMAL_MAP=1),o.surfaceMap&&(s.SURFACE_MAP=1),o.emissiveMap&&(s.EMISSIVE_MAP=1),o.occlusionMap&&(s.OCCLUSION_MAP=1),o.alphaTest>0&&(s.ALPHA_TEST=1);let c=Object.keys(s).join();return c!==l&&(l=c,r.defines=r._env?{...s,ENV:1}:s,r._key=null),r},r.set({}),e._env?.(r),r}var ir=`
uniform vec4 uCoat;              // how much coat, how rough it is · how rough the sheen is
uniform vec3 uSheen;
vec3 coatGlint(vec3 N, vec3 P, vec3 V, float rough, float sunlit) {
  float a = max(rough, 0.0525); a *= a; float a2 = a * a;
  vec3 c = glint(uSunDir, uSunLight * sunlit, N, V, vec3(0.0), vec3(0.04), a2);
  for (int i = 0; i < ${se}; i++) {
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
  for (int i = 0; i < ${se}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += sheenOf(normalize(uPointPos[i].xyz - P), light, N, V, r);
  }
  // from all round: the edge of the shape catches the sky
  return c + mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y) * (pow(1.0 - max(dot(N, V), 0.0), 3.0) / PI);
}
`,ar=`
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
`,sr=`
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
    for (int i = 0; i < ${se}; i++) {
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
`,lr=sr+`
  if (uSheen.r + uSheen.g + uSheen.b > 0.0) c += uSheen * sheenGlint(N, vW, V, uCoat.z, sunlit);
  if (uCoat.x > 0.0) {
    float Fc = 0.04 + 0.96 * pow(1.0 - max(dot(Ng, V), 0.0), 5.0);
    c = c * (1.0 - uCoat.x * Fc) + coatGlint(Ng, vW, V, uCoat.y, sunlit) * uCoat.x;
    glow *= 1.0 - uCoat.x * Fc;
  }
`;function Wt(e,t={}){let o={clearcoat:0,clearcoatRoughness:.05,sheen:"#000000",sheenRoughness:.5,iridescence:0,iridescenceIOR:1.3,iridescenceThickness:400,anisotropy:0,anisotropyRotation:0,...t},r=Vt(e,t),n=r.uniforms,i=r.set;return n.uCoat={value:[0,.05,.5,0]},n.uSheen={value:[0,0,0]},n.uFilm={value:[0,1.3,400,0]},n.uBrush={value:[0,1,0,0]},r.fragment=r.fragment.replace("/*more-decl*/",ir+ar).replace("/*more-normal*/","vec3 Ng = N;").replace("/*more-use*/",lr),r._key=null,r.set=(l={})=>{i(l),Object.assign(o,l),n.uCoat.value=[Number(o.clearcoat),Number(o.clearcoatRoughness),Number(o.sheenRoughness),0],n.uSheen.value=de(o.sheen);let a=Number(o.iridescenceThickness)>0?Math.min(1,Math.max(0,Number(o.iridescence)||0)):0,s=Math.min(1,Math.max(0,Number(o.anisotropy)||0)),c=Number(o.anisotropyRotation)||0;n.uFilm.value=[a,Math.max(1,Number(o.iridescenceIOR)||1),Math.max(0,Number(o.iridescenceThickness)||0),0],n.uBrush.value=[s,Math.cos(c),Math.sin(c),0];let f={...r.defines||{}},m=!!f.IRIDESCENCE+2*!!f.ANISOTROPY;return delete f.IRIDESCENCE,delete f.ANISOTROPY,delete f.GLINTS,a>0&&(f.IRIDESCENCE=f.GLINTS=1),s>0&&(f.ANISOTROPY=f.GLINTS=1),m!==(a>0)+2*(s>0)&&(r.defines=f,r._key=null),r},r.set({})}var cr=`
in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform mat4 viewMatrix;
uniform vec3 uColor; uniform float uOpacity;
`;var pi=`${cr}
void main() {
  vec3 n = normalize(mat3(viewMatrix) * normalize(vN));
  if (!gl_FrontFacing) n = -n;
  o = vec4(n * 0.5 + 0.5, uOpacity);
}
`;var Je=e=>typeof e=="function"?e():e&&typeof e=="object"&&typeof e.get=="function"?e.get():e,Xe=`
uniform sampler2D tDepth; uniform mat4 uProj;
float viewZ(vec2 uv) { float n = texture(tDepth, uv).x * 2.0 - 1.0; return (uProj[3][2] - n * uProj[3][3]) / (n * uProj[2][3] - uProj[2][2]); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) * (uProj[2][3] * z + uProj[3][3]) - uProj[2].xy * z - uProj[3].xy) / vec2(uProj[0][0], uProj[1][1]), z); }
`;function uo(e,{uniforms:t={},stage:o="light",depth:r=!1,defines:n={},update:i=null,name:l="",kind:a="pass"}={}){let s=({renderer:c})=>{let f={...t,tColor:{value:null},uPixel:{value:[1,1]}};r&&(f.tDepth={value:null},f.uProj={value:null});let m=Ee(e,f,{defines:n});return{stage:o,depth:r,kind:a,name:l,setSize(v,u){f.uPixel.value=[1/v,1/u]},render(v,u,d){f.tColor.value=v,r&&(f.tDepth.value=d.depth,f.uProj.value=d.camera.projection),i?.(d),m.render(c,u)}}};return s.uniforms=t,s}var ur=`
in vec2 vUv; out vec4 o;
uniform vec2 uPixel; uniform vec3 uAO;
${Xe}${ye.ign}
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
}`,co=`
in vec2 vUv; out vec4 o;
uniform sampler2D tAO; uniform vec2 uStep; uniform vec3 uAO;
#ifdef LAST
uniform sampler2D tColor;
#endif
${Xe}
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
}`;function Ht({radius:e=.5,strength:t=1,bias:o=.03,samples:r=12,scale:n=1,only:i=!1}={}){return({renderer:l})=>{let a={value:[.5,.03,1]},s={tDepth:{value:null},uProj:{value:null}},c=Ee(ur,{...s,uPixel:{value:[1,1]},uAO:a},{defines:{TAPS:Math.max(1,r|0)}}),f=Ee(co,{...s,tAO:{value:null},uStep:{value:[0,0]},uAO:a}),m=Ee(co,{...s,tAO:{value:null},tColor:{value:null},uStep:{value:[0,0]},uAO:a},{defines:{LAST:i?2:1}}),v=null,u=null;return{stage:"light",depth:!0,kind:"ambientOcclusion",setSize(d,g){v?.dispose(),u?.dispose();let x=Math.max(2,Math.round(d*n)),y=Math.max(2,Math.round(g*n));v=l.target(x,y,{format:"rgba8"}),u=l.target(x,y,{format:"rgba8"}),c.uniforms.uPixel.value=[1/d,1/g],f.uniforms.uStep.value=[1/x,0],m.uniforms.uStep.value=[0,1/y]},render(d,g,x){a.value=[Je(e),Je(o),Je(t)],s.tDepth.value=x.depth,s.uProj.value=x.camera.projection,c.render(l,v),f.uniforms.tAO.value=v.texture,f.render(l,u),m.uniforms.tAO.value=u.texture,m.uniforms.tColor.value=d,m.render(l,g)},dispose(){v?.dispose(),u?.dispose()}}}}var fr=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec3 uLens;
${Xe}${ye.ign}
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
}`;function Xt({focus:e=5,aperture:t=.015,most:o=.02,samples:r=24}={}){let n={value:[5,.015,.02]};return uo(fr,{kind:"depthOfField",depth:!0,uniforms:{uLens:n},defines:{TAPS:Math.max(1,r|0)},update(){n.value=[Je(e),Je(t),Je(o)]}})}var gi=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${Xe}
void main() {
  float behind = -viewZ(gl_FragCoord.xy * uPixel);
  o = vec4(1.0, vDepth <= behind + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0, 0.0, 1.0);
}`;var vi=1<<20;var xi=`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${Xe}
void main() { o = vec4(vDepth <= -viewZ(gl_FragCoord.xy * uPixel) + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0); }`,bi=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec4 uMirror; uniform vec4 uRay;
#ifdef OF
uniform sampler2D tMask;
#endif
${Xe}${ye.ign}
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
}`;var yi=`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform mat4 uBefore; uniform vec2 uSmear;
${ye.ign}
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
}`;var dr=e=>typeof globalThis.requestAnimationFrame=="function"?globalThis.requestAnimationFrame(e):setTimeout(()=>e(Date.now()),16),pr=e=>typeof globalThis.cancelAnimationFrame=="function"?globalThis.cancelAnimationFrame(e):clearTimeout(e);var hr=.1,Te=[],bt=new Set,qe=fe(!!globalThis.__clarityCheck),Be=null,Qe=0,et=0,qt=1,Jt=!1,ct=null,Yt=0;function Kt(e){if(!Te.length)return;let t=Te.slice();Nt(()=>{for(let o of t)if(!o.dead)try{o.fn(e,et)}catch(r){console.error("[Clarity frame]",r)}})}function Zt(e,t){for(let o of[...bt])try{o.render(e,t)}catch(r){console.error("[Clarity renderer]",r)}}function po(){if(Jt||Te.length&&!qe.peek())return!0;for(let e of bt)if(e.needsFrame&&e.needsFrame())return!0;return!1}function tt(){if(Be!=null)return;if(!ct){Be=dr(fo);return}let e=Yt;Be=-1,ct(t=>{e===Yt&&fo(t)})}function fo(e){Be=null;let t=Qe?Math.max(0,(e-Qe)/1e3):0;Qe=e,Jt=!1;let o=qe.peek(),r=o?0:Math.min(t,hr)*qt;o||(et+=r,Kt(r)),Zt(r,!o&&Te.length>0),po()?tt():Qe=0}function ut(e,t={}){if(typeof e!="function")throw new TypeError("frame(fn): fn must be a function");let o={fn:e,priority:Number(t.priority)||0,dead:!1},r=Te.findIndex(i=>i.priority>o.priority);r<0&&(r=Te.length),Te.splice(r,0,o);let n=()=>{if(o.dead)return;o.dead=!0;let i=Te.indexOf(o);i>=0&&Te.splice(i,1)};return nt()&&be(n),tt(),n}var Ie={get paused(){return qe.get()},pause(){qe.set(!0)},resume(){qe.peek()&&(qe.set(!1),Qe=0,tt())},toggle(){qe.peek()?Ie.resume():Ie.pause()},get timeScale(){return qt},set timeScale(e){let t=Number(e);qt=Number.isFinite(t)&&t>=0?t:1},get elapsed(){return et},set elapsed(e){let t=Number(e);Number.isFinite(t)&&t>=0&&(et=t)},get running(){return Be!=null},get callbacks(){return Te.length},step(e=1/60){let t=Math.max(0,Number(e)||0);et+=t,Kt(t),Zt(t,Te.length>0)},advance(e,t=1/60){let o=Math.max(1e-4,Number(t)||.016666666666666666),r=Math.max(0,Number(e)||0),n=0;for(;r>1e-9&&n<1e6;){let i=Math.min(o,r);et+=i,Kt(i),r-=i,n++}return Zt(0,Te.length>0),n},request(){Jt=!0,tt()},drive(e){Be!=null&&!ct&&pr(Be),Yt++,Be=null,Qe=0,ct=typeof e=="function"?e:null,po()&&tt()},get driven(){return ct!=null}};function ho(e){return bt.add(e),tt(),()=>{bt.delete(e)}}var Qt="clarity-gl",Ye=2,vo=e=>vt(e)||typeof e=="function",re=e=>vt(e)?e.get():typeof e=="function"?e():e;function ee(e,t,o,r){t!==void 0&&(vo(t)?ge(()=>{let n=re(t);Oe(()=>o(n)),e.__glctx?.invalidate(e,r)}):o(t))}function me(e){return vt(e)&&(e=e.peek()),typeof e=="function"?e:null}var mr=(...e)=>e.some(vo)?()=>e.map(re):e,$e=(e,t=0)=>{let o=Number(e);return Number.isFinite(o)?o:t};function gr(e,t){if(t!=null){if(typeof t=="number"){e[0]=e[1]=e[2]=t;return}if(Array.isArray(t)){e[0]=$e(t[0]),e[1]=$e(t[1]),e[2]=$e(t[2]);return}"x"in t&&(e[0]=$e(t.x)),"y"in t&&(e[1]=$e(t.y)),"z"in t&&(e[2]=$e(t.z))}}function vr(e){let t=e.parentElement;for(;t&&!t.__glnode;)t=t.parentElement;return t}function xr(e){let t=e.__glnode;if(!t||e.__glkind==="scene")return;let o=vr(e);if(!o){console.warn("[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.");return}t.parent!==o.__glnode&&o.__glnode.add(t),e.__glparent=o.__glnode,e.__glctx=o.__glctx??null,e.__glctx&&e.__glonAttach?.(e.__glctx),e.__glctx?._attached(e),e.__glctx?.invalidate(e,"added")}function br(e){let t=e.__glnode;!t||e.__glkind==="scene"||(e.__glparent&&t.parent===e.__glparent&&e.__glparent.remove(t),e.__glctx?._detached(e),e.__glctx?.invalidate(e,"removed"),e.__glparent=null,e.__glctx=null)}var mo=!1;function ft(e,t){!mo&&typeof customElements<"u"&&(customElements.get(Qt)||customElements.define(Qt,class extends HTMLElement{connectedCallback(){xr(this)}disconnectedCallback(){br(this)}}),mo=!0);let o=document.createElement(Qt);return o.setAttribute("data-kind",e),o.style.display="none",o.__glnode=t,o.__glkind=e,t.kind??(t.kind=e),t._el=o,o}function yt(e,t){let o=t==null?[]:Array.isArray(t)?t:typeof t=="object"&&"default"in t&&!t.nodeType?t.default:[t],r=Ve(o);r&&e.appendChild(r)}var yr=/^(position|rotation|scale)-([xyz])$/,wr=/^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|focus|blur|key(?:down|up))$/i;function dt(e,t,o){let r=ft(e,t);ee(r,o.name,i=>{t.name=i==null?"":String(i),i==null?r.removeAttribute("data-name"):r.setAttribute("data-name",t.name)});for(let i of["position","rotation","scale"])o[i]!==void 0&&ee(r,o[i],l=>gr(t[i],l),i);for(let i of Object.keys(o)){let l=yr.exec(i),a=!l&&wr.exec(i),s=a&&me(o[i]);if(l)ee(r,o[i],c=>{t[l[1]]["xyz".indexOf(l[2])]=$e(c)},i);else if(s){let c=a[1].toLowerCase().replace("double","dbl");(t.on??(t.on={}))[c]=s,/^(focus|blur|key)/.test(c)||(r.__glon=!0)}}for(let i of["label","role","focusable","aria"])o[i]!==void 0&&ee(r,o[i],l=>{(t.a11y??(t.a11y={}))[i]=l});ee(r,o.pickable,i=>{t.pickable=i!==!1}),ee(r,o.visible,i=>{t.visible=i!==!1},"visible"),ee(r,o.castShadow,i=>{t.layers=i?t.layers|Ye:t.layers&~Ye}),ee(r,o.renderOrder,i=>{t.order=$e(i)});let n=o.ref;return typeof n=="function"?n(t):n&&n._type==="signal"?n.set(t):n&&typeof n=="object"&&"current"in n&&(n.current=t),r}var en={box:(e=1,t=1,o=1)=>[Kn(e,t,o),0],sphere:(e=1,t=3)=>[It(e,t),60],icosahedron:(e=1,t=0)=>[It(e,t),0],octahedron:(e=1)=>[Jn(e),0],plane:(e=1,t=1)=>[eo(e,t),0],ground:(e=1,t=1)=>[to(e,t),0],cylinder:(e=1,t=1,o=24,r=e)=>[Bt(e,t,o,{top:r}),40],cone:(e=1,t=1,o=24)=>[Zn(e,t,o),40],torus:(e=1,t=.4,o=32,r=12)=>[Qn(e,t,o,r),80]};function _r(e,t,o){if(e instanceof Se)return[e,!1];let r,n=o??0;if(Array.isArray(e)||ArrayBuffer.isView(e))r=e;else{let i=en[e??"box"];if(!i)throw new Error(`[clarity-gl] unknown geometry "${e}": use one of ${Object.keys(en).join(", ")}, a triangle list or a Geometry`);let l=i(...Array.isArray(t)?t:t==null?[]:[t]);r=l[0],o==null&&(n=l[1])}return[new Se({attributes:{position:{data:new Float32Array(r)},normal:{data:no(r,n)}}}),!0]}var go=["color","emissive","emissiveIntensity","roughness","metalness","flatShading","receiveShadow","opacity"];function Ke(e={}){return _e(()=>{let t=new ve,o=dt("mesh",t,e),r=null,n=null;ee(o,mr(e.geometry,e.args,e.crease),([a,s,c])=>{let[f,m]=_r(a,s,c);r&&r!==f&&r.dispose(),r=m?f:null,t.geometry=f},"geometry");let i={side:re(e.side)??"front"};for(let a of go)e[a]!==void 0&&(i[a]=Oe(()=>re(e[a])));let l=me(e.material)||(re(e.material)??"standard");o.__glonAttach=a=>{t.material||(typeof l=="object"?t.material=l:(n=(typeof l=="function"?l:l==="basic"?Gt:lt)(a.lights,i),t.material=n))},ee(o,e.params,a=>{a&&(Object.assign(i,a),n?.set(a))},"params");for(let a of go)e[a]!==void 0&&ee(o,e[a],s=>{i[a]=s,n?.set({[a]:s})},a);if(typeof l=="object"){for(let a of Object.values(l.uniforms))ee(o,a,()=>{},"a uniform");ee(o,e.uniforms,a=>{for(let s in a){let c=l.uniforms[s];c&&"value"in c?c.value=a[s]:l.uniforms[s]={value:a[s]}}})}return be(()=>r?.dispose()),yt(o,e.children),o},"Mesh")}function tn(e={}){return _e(()=>{let t=dt("group",new ve,e);return yt(t,e.children),t},"Group")}function xo(e,t,o){let r=(n={})=>_e(()=>{let i=new ve;i.light={kind:t,color:"#ffffff",intensity:1};let l=dt(e,i,n);return ee(l,n.color,a=>{a!=null&&(i.light.color=a)}),ee(l,n.intensity,a=>{a!=null&&(i.light.intensity=Number(a))}),o?.(l,i,n),l},e);return Object.defineProperty(r,"name",{value:e}),r}var nn=xo("HemisphereLight","sky",(e,t,o)=>{t.light.groundColor="#000000",ee(e,o.groundColor,r=>{r!=null&&(t.light.groundColor=r)})});function Sr(e,t,o){Object.assign(t.light,{distance:0,reach:0,decay:2,castShadow:!1,mapSize:512}),ee(e,o.distance,r=>{r!=null&&(t.light.distance=t.light.reach=Number(r))}),ee(e,o.decay,r=>{r!=null&&(t.light.decay=Number(r))}),ee(e,o.castShadow,r=>{t.light.castShadow=!!r}),ee(e,o.shadowMapSize,r=>{r!=null&&(t.light.mapSize=Number(r))})}var on=xo("PointLight","point",Sr);var yo=null,rn=globalThis.__clarityCheck;function sn(e){yo=typeof e=="function"?e:null}var ln=(e,t)=>globalThis.navigator&&globalThis.navigator.gpu?import("./webgpu-S55Z5T34.js").then(o=>o.webgpu(e,t)):null,bo=()=>import(import.meta.url).catch(()=>null),an=new WeakMap,cn=e=>{let t=an.get(e);return t?t.tools||(t.tools=import("./inspect-MRAW2EH4.js").then(o=>t.live=o.inspect(t.parts))):Promise.resolve(null)};function un(e={}){return _e(()=>{let t=document.createElement("div");t.className="clarity-scene"+(e.class?" "+re(e.class):""),t.style.position="relative",t.style.width="100%",t.style.height="100%",t.style.overflow="hidden";let o=document.createElement("canvas");o.style.display="block",o.style.width="100%",o.style.height="100%",o.style.outline="none",t.appendChild(o);let r=new We,n=re(e.camera)||{};r.perspective(n.fov??50,1,n.near??.1,n.far??1e3);let i=e.root||new ve,l=re(e.lights)||st(),a=re(e.quality),s=null,c=null,f=!1,m=!0,v=0,u=null,d=null,g=[0,0,0],x=!1,y=null,w=!1,A=null,I=null,V=!1,C=new Set,E=[],j=[],D=null,U=null,T=[],W=(h="invalidate()",_)=>{let k=0;for(;k<E.length&&(E[k]!==h||E[k+1]!==_);)k+=3;k<36&&(E[k]=h,E[k+1]=_,E[k+2]=(E[k+2]||0)+1)},Y=null,$=()=>{if(Y){let h=Y;Y=null,K.invalidate(h[0],h[1])}},ne=(h,_)=>(h&&h.__glkind?h.__glkind+(h.__glnode&&h.__glnode.name?' "'+h.__glnode.name+'"':""):String(h))+(_?": "+_:""),K={canvas:o,el:t,camera:r,scene:i,lights:l,get name(){return re(e.name)??""},quality:a,get renderer(){return s},get backend(){return s?s.backend:null},get effects(){return c},get renders(){return v},get stats(){return s?s.stats:null},invalidate(h,_){m=!0,W(h,_),s&&Ie.request()},render(){s&&(W("render()"),F(0))},get why(){let h=[];for(let _=0;_<j.length;_+=3)h.push(ne(j[_],j[_+1])+(j[_+2]>1?" ×"+j[_+2]:""));return h},watch(h){return(D??(D=new Set)).add(h),()=>D.delete(h)},screenshot(h="image/png",_){return K.render(),s?o.toDataURL(h,_):""},inspect:()=>bo().then(h=>h&&h.inspectScene?h.inspectScene(K):null),announce(h,_){A?A.announce(h,_):I=[h,_]},get a11y(){return A}};t.__glscene=K,an.set(K,{parts:{api:K,clock:Ie,lightNodes:C,lights:l,lamps:se},tools:null,live:null});let he={clock:Ie,pinned:re(e.backend)===!1,without:!1};rn?.scene?.(K,he);let te=new Set,Z={lights:l,camera:r,canvas:o,invalidate:K.invalidate,beforeRender(h){return te.add(h),()=>te.delete(h)},later(h,_){Ie.paused?Y=[h,_]:K.invalidate(h,_)},xr(h){U?h(U):e.xr&&T.push(h)},_attached(h){h.__glon&&!e.events&&!e.xr&&console.warn("[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>"),h.__glnode.a11y&&h.__glkind!=="text"&&!e.a11y&&!t.__glwarned&&(t.__glwarned=!0,console.warn("[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>")),oe(h.__glnode,_=>{_.light&&C.add(_)})},_detached(h){oe(h.__glnode,_=>C.delete(_))}},oe=(h,_)=>{_(h);for(let k of h.children)oe(k,_)},ae=ft("scene",i);ae.__glctx=Z;let b=[0,2,6],N=[0,0,0];r.place(b,N),ee(ae,e.camera,h=>{h&&((h.fov!=null||h.near!=null||h.far!=null)&&r.perspective(h.fov??r.fov,r.aspect,h.near??r.near,h.far??r.far),h.position&&(b[0]=h.position[0],b[1]=h.position[1],b[2]=h.position[2]),h.lookAt&&(N[0]=h.lookAt[0],N[1]=h.lookAt[1],N[2]=h.lookAt[2]),(h.position||h.lookAt)&&r.place(b,N))}),ee(ae,e.background,h=>{g=h==null||h===!1?[0,0,0]:at(h)}),ee(ae,e.fog,h=>{h?l.fog(h.color??"#000000",{near:h.near??0,far:h.far??0,density:h.density??0}):l.fog(null)}),ee(ae,e.shadows,h=>{x=!!h}),ee(ae,e.label,h=>{h==null||h===""?(o.removeAttribute("aria-label"),o.removeAttribute("role")):(o.setAttribute("role","img"),o.setAttribute("aria-label",String(h)))});let L;ee(ae,e.announce,h=>{h!==L&&(L=h,h!=null&&h!==""&&K.announce(h))}),a&&ee(ae,a.level,()=>z()),yt(ae,e.children),t.appendChild(ae);let B=[0,0,0],X=[],q=!1,J=!1;function p(){i.updateWorld(null);let h=null,_=null,k=null,P=0,M=0;X.length=0;let R=0;for(let H of C){let O=H.light;!H.visible||O.off||(O.kind==="sky"?h=O:O.kind==="ambient"?_=O:O.kind==="sun"?k=H:(O.kind==="point"||O.kind==="spot")&&M++<se&&(B[0]=H.world[12],B[1]=H.world[13],B[2]=H.world[14],O.kind==="spot"?l.spot(P,B,O.target,O.color,O.intensity,O):l.point(P,B,O.color,O.intensity,O.distance,O.decay),O.castShadow&&O.intensity>0&&(X.push(P),R=Math.max(R,O.mapSize)),P++))}let Q=me(e.manyLamps);for(Q?[P,R]=Q(l)._take(C,l,r,X):(l._many?.clear(),M>se&&!J&&(J=!0,console.warn("[clarity-gl] over 8 lamps: use manyLamps")));P<se;P++)l.point(P,B,"#000000",0);if(h?l.sky(h.color,h.groundColor,h.intensity):l.sky("#000000","#000000",0),_?l.ambient(_.color,_.intensity):l.ambient("#000000",0),k?l.sun([k.world[12],k.world[13],k.world[14]],k.light.color,k.light.intensity,k.light.target):l.sun([0,1,0],"#000000",0),k&&k.light.castShadow&&x&&(!a||a.get("shadows"))){let H=a?Math.min(k.light.mapSize,a.get("shadowMapSize")):k.light.mapSize,O=k.light.cascades>1&&me(e.cascades);k.light.cascades>1&&!O&&!V&&(V=!0,console.warn("[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from '@clarity-js/gl'): the sun has one shadow map without it.")),O?O(l,s,i,{cascades:k.light.cascades,camera:r,distance:k.light.distance,size:H,layers:Ye}):l.castShadows(s,i,{size:H,extent:k.light.extent,layers:Ye})}else l.noShadows(s);let G=X.length&&x&&(!a||a.get("shadows"))?me(e.lamps):null;X.length&&x&&!me(e.lamps)&&!q&&(q=!0,console.warn("[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>")),G?G(l,s,i,{which:X,size:a?Math.min(R,a.get("shadowMapSize")):R,layers:Ye}):l._lampless(s)}K.light=p;let S=()=>c&&(w||!a||a.get("effects"))?c:null;function F(h){let _=s.stats,k=_.calls,P=_.triangles,M=_.culled,R=j;j=E,E=R,E.length=0,p(),a?.tick();for(let Q of te)Q(h,s);if(U&&U.session?(U._draw(()=>s.render(i,r),w?null:S(),h),l.toScreen(!S())):S()?c.render(h):(s.setTarget(null),s.clear(g[0],g[1],g[2],1),s.render(i,r)),s.flush(),_.frames++,v++,D){let Q={frame:v,time:performance.now(),dt:h,why:K.why,calls:_.calls-k,triangles:_.triangles-P,culled:_.culled-M};for(let G of D)G(Q)}A?.place()}function z(){if(!s)return;let h=t.clientWidth||300,_=t.clientHeight||150,k=Math.min(globalThis.devicePixelRatio||1,Number(re(e.dpr))||2)*(a&&!w?a.get("scale"):1);l.toScreen(!S()),s.setSize(h*k,_*k),r.perspective(r.fov,h/_,r.near,r.far),c?.setPixelRatio?.(k),c?.setSize?.(h,_),K.invalidate("resize")}return Ln(async()=>{let h=rn&&rn.backend,_={antialias:!!re(e.antialias),alpha:!!re(e.alpha)},k=h==="webgl2"||re(e.backend)===!1?null:e.xr?globalThis.XRGPUBinding&&me(e.backend)||null:me(e.backend)||yo;if(!k&&h==="webgpu"&&!he.pinned&&!e.xr){if(k=(await bo())?.webgpu||null,f)return;k||(he.without=!0)}if(k){try{s=await k(o,e.xr?{..._,xr:!0}:_)||null}catch(O){console.warn("[clarity-gl] the backend could not start, drawing with WebGL2:",O?.message??O),s=null}if(f){s?.dispose(),s=null;return}}if(!s)try{s=Ot(o,_)}catch(O){console.error(O?.message??O);return}s.onRestore(()=>K.invalidate("the context came back")),l.noShadows(s);let P=me(e.effects),M=me(e.upscale),R=P||M;if(P&&M&&console.warn("[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not"),R){try{c=await R({renderer:s,scene:i,camera:r,canvas:o,lights:l,quality:a,invalidate:K.invalidate,background:()=>g}),w=!!c&&!P}catch(O){console.error("[clarity-gl] the lens failed, drawing without it:",O?.message??O),c=null}if(f){c?.dispose?.();return}}typeof ResizeObserver<"u"?(d=new ResizeObserver(()=>z()),d.observe(t)):addEventListener("resize",z),z(),u=ho({needsFrame:()=>m||!!(U&&U.session)||re(e.frameloop)==="always",render(O,le){if(!s)return;let pe=re(e.frameloop)??"auto";O>0&&$(),(m||pe==="always"||pe==="auto"&&le)&&(pe==="always"?W('frameloop="always"'):pe==="auto"&&le&&W("frame() callbacks are running"),m=!1,F(O))}});let Q=me(e.a11y);Q&&(A=Q({canvas:o,el:t,camera:r,scene:i}),I&&(A.announce(...I),I=null));let G=me(e.events);if(G){let O=G({canvas:o,camera:r,scene:i,cursor:()=>re(e.cursor)!==!1});y=O.stop,K.pick=O.pick}let H=me(e.xr);if(H){U=K.xr=H({api:K,canvas:o,camera:r,scene:i,renderer:s,lights:l,resize:z,background:()=>g});for(let O of T.splice(0))O(U)}K.invalidate("the scene started"),me(e.onCreated)?.(K)}),ge(()=>{Ie.paused||Oe($)}),be(()=>{f=!0;let h=an.get(K);h.live?h.live.dispose():h.tools?.then(_=>_.dispose()),U?.dispose(),U=null,u?.(),d?.disconnect(),y?.(),A?.stop(),A=null,!d&&typeof removeEventListener=="function"&&removeEventListener("resize",z),c?.dispose?.(),c=null,l.dispose(),s?.dispose(),s=null}),t},"Scene")}var Er=`
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint h) { return float(pcg(h) >> 8u) * (1.0 / 16777216.0); }
vec3 rand3(uint h) { return vec3(rnd(h), rnd(h + 1u), rnd(h + 2u)); }
`,Tr=e=>Object.entries(e).map(([t,o])=>{let r=typeof o=="function"?o():o?.peek?o.peek():o?.value,n=r?.length,i=typeof r=="number"?"float":n===2?"vec2":n===3?"vec3":n===4?"vec4":n===16?"mat4":r&&r.width?r.depth?"sampler3D":"sampler2D":null;return i?`uniform ${i==="sampler3D"?"highp ":""}${i} ${t};
`:""}).join(""),Ar=(e,t)=>`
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
${t}${Er}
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
}`,kr="out vec4 o; void main() { o = vec4(0.0); }",Mr=`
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
}`,Nr=`
in vec2 vUv; in vec4 vColor; in float vDepth; out vec4 o;
uniform sampler2D tSprite; uniform float uSprite;
${He}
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
}`,fn=(e,t,o)=>Array.isArray(e)?[Number(e[0]),Number(e[1])]:e==null?[t,o]:[Number(e),Number(e)],wt=(e,t)=>Array.isArray(e)?[Number(e[0]),Number(e[1]),Number(e[2])]:e==null?t:[Number(e),Number(e),Number(e)],wo=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function _o(e,t={}){let o=Math.max(1,Math.floor(t.count??4096)),r=t.blend==="alpha"?"alpha":"add",n=()=>({aPos:{data:new Float32Array(o*4),size:4,dynamic:!0},aVel:{data:new Float32Array(o*4),size:4,dynamic:!0}}),i=[new Se({attributes:n(),count:o,mode:"points"}),new Se({attributes:n(),count:o,mode:"points"})],l=new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),a=i.map(E=>new Se({attributes:{corner:{data:l,size:2},aPos:{size:4,instanced:!0,shared:[E,"aPos"]},aVel:{size:4,instanced:!0,shared:[E,"aVel"]}},count:6,instances:o})),s={uStep:{value:[0,0,0,o]},uSpawn:{value:[0,0]},uEmitter:{value:wo},uShape:{value:[0,0,0,0]},uVelocity:{value:[0,2,0]},uVelSpread:{value:[.5,.5,.5]},uLife:{value:[1,2]},uGravity:{value:[0,-3,0]},uAir:{value:[0,0,1,1]},uFloor:{value:[0,0,.4]},...t.uniforms||{}},c=xe({vertex:Ar(t.force||"",Tr(t.uniforms||{})),fragment:kr,uniforms:s,feedback:{oPos:"aPos",oVel:"aVel"},depthTest:!1,depthWrite:!1,cull:"none"}),f={...e.uniforms,uSize:{value:[.15,0,0,0]},uColorA:{value:[1,1,1,1]},uColorB:{value:[1,1,1,0]},tSprite:{value:null},uSprite:{value:0}},m=xe({vertex:Mr,fragment:Nr,uniforms:f,defines:r==="add"?{ADD:1}:{},blend:r,depthWrite:!1,cull:"none"}),v=new ve(a[0],m);v.pickable=!1,v.order=4;let u={rate:null,lifetime:[1,2],color:"#ffffff",opacity:[1,0],size:[.15,0]},d=0,g=0,x=0,y=0,w=0,A=0,I=0,V=0,C={node:v,count:o,material:m,step:c,get rate(){return u.rate??o/s.uLife.value[1]},get busy(){return A},get emitting(){return u.emitting!==!1&&C.rate>0},set(E={}){if(Object.assign(u,E),E.lifetime!==void 0&&(s.uLife.value=fn(E.lifetime,1,2)),E.spread!==void 0||E.radius!==void 0){let j=wt(u.spread,[0,0,0]);s.uShape.value=[j[0],j[1],j[2],Number(u.radius??0)]}if(E.velocity!==void 0&&(s.uVelocity.value=wt(E.velocity,[0,2,0])),E.velocitySpread!==void 0&&(s.uVelSpread.value=wt(E.velocitySpread,[.5,.5,.5])),E.gravity!==void 0&&(s.uGravity.value=wt(E.gravity,[0,-3,0])),(E.drag!==void 0||E.turbulence!==void 0||E.turbulenceScale!==void 0||E.turbulenceSpeed!==void 0)&&(s.uAir.value=[Number(u.drag??0),Number(u.turbulence??0),Number(u.turbulenceScale??1),Number(u.turbulenceSpeed??1)]),(E.floor!==void 0||E.bounce!==void 0)&&(s.uFloor.value=[u.floor==null?0:1,Number(u.floor??0),Number(u.bounce??.4)]),E.size!==void 0||E.stretch!==void 0){let j=fn(u.size,.15,0);f.uSize.value=[j[0],j[1],Number(u.stretch??0),0]}if(E.color!==void 0||E.opacity!==void 0){let j=Array.isArray(u.color)&&typeof u.color[0]!="number"?u.color:[u.color,u.color],D=fn(u.opacity,1,0),U=de(j[0]),T=de(j[1]);f.uColorA.value=[U[0],U[1],U[2],D[0]],f.uColorB.value=[T[0],T[1],T[2],D[1]]}return E.texture!==void 0&&(f.tSprite.value=E.texture||null,f.uSprite.value=E.texture?1:0),E.seed!==void 0&&(V=Math.abs(Math.floor(Number(E.seed)))||0),C},emit(E=o){return x+=Math.max(0,Math.floor(E)),C},update(E,j){j=Math.min(Math.max(j,0),.1);let D=u.emitting===!1?0:C.rate;g+=D*j;let U=Math.floor(g);if(g-=U,U=Math.min(o,U+x),x=0,U>0)A=Math.max(A,s.uLife.value[1]*1.001+.001+j);else if(A<=0)return C;return A-=j,w+=j,s.uEmitter.value=v.world||wo,s.uStep.value=[j,w,(V+ ++I)%16777216,o],s.uSpawn.value=[y,U],y=(y+U)%o,Ut(E,i[d],i[1-d],c),d=1-d,v.geometry=a[d],C},reset(){for(let E of i)E.touch("aPos").touch("aVel");return g=x=y=I=0,A=0,C},dispose(){for(let E of i)E.dispose();for(let E of a)E.dispose()}};return C.set({lifetime:[1,2],size:[.15,0],color:"#ffffff",opacity:[1,0],...t})}var Cr=["emitting","rate","lifetime","spread","radius","velocity","velocitySpread","gravity","drag","turbulence","turbulenceScale","turbulenceSpeed","floor","bounce","size","stretch","color","opacity","texture","seed"];function dn(e={}){return _e(()=>{let t=new ve,o=dt("particles",t,{...e,ref:void 0}),r={},n=null,i=null;for(let l of Cr)e[l]!==void 0&&ee(o,e[l],a=>{r[l]=a,n?.set({[l]:a})},l);return o.__glonAttach=l=>{if(n)return;n=_o(l.lights,{count:re(e.count),blend:re(e.blend),force:re(e.force),uniforms:e.uniforms,...r}),t.add(n.node);let a=e.ref;typeof a=="function"?a(n):a&&a._type==="signal"?a.set(n):a&&typeof a=="object"&&"current"in a&&(a.current=n),i=l.beforeRender((s,c)=>{n.update(c,s),(n.busy>0||n.emitting)&&(l.later||l.invalidate)(o,n.emitting?"particles are being born":"particles are alive")}),l.invalidate(o,"added")},be(()=>{i?.(),n?.dispose()}),o},"Particles")}var pn=1<<23,Pr=/void\s+main\s*\(\s*\)/,Lr=e=>`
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
`;function hn(e,t={}){return e.glass=t&&{ior:1.5,thickness:.5,tint:"#ffffff",frost:0,edge:1,...e.glass||{},...t},e}function mn(){return({renderer:e,scene:t,invalidate:o})=>{let r={tGlassBack:{value:null},tGlassDepth:{value:null},uGlassPixel:{value:[1,1]},uGlassView:{value:null},uGlassProj:{value:null}},n=new WeakMap,i=new Map,l=Ee("in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }",{tColor:{value:null}}),a=0,s=(u,d,g)=>new RegExp("\\b"+d+"\\s+vec3\\s+"+g+"\\b").test(u),c=u=>!!u.glass&&s(u.vertex,"out","vW")&&s(u.vertex,"out","vN"),f=u=>{let d=n.get(u),g=Object.keys(u.uniforms).length+JSON.stringify(u.defines);if(!d||d.fragment!==u.fragment||d.vertex!==u.vertex||d.as!==g){let y=(/out\s+vec4\s+(\w+)\s*;/.exec(u.fragment)||[0,"o"])[1],w={uGlass:{value:[1.5,.5,0,1]},uGlassTint:{value:[1,1,1]}};n.set(u,d={fragment:u.fragment,vertex:u.vertex,as:g,own:w,mat:xe({vertex:u.vertex,fragment:u.fragment.replace(Pr,"void glassMain()")+(s(u.fragment,"in","vW")?"":`
in vec3 vW;`)+(s(u.fragment,"in","vN")?"":`
in vec3 vN;`)+Lr(y),uniforms:{...u.uniforms,...r,...w},defines:u.defines,blend:null,depthTest:!1,depthWrite:!1,cull:u.cull})})}let x=u.glass;return d.own.uGlass.value=[Math.max(1,Number(x.ior)||1),Number(x.thickness)||0,Math.max(0,Number(x.frost)||0)*.06,Number(x.edge??1)],d.own.uGlassTint.value=de(x.tint),d.mat},m=u=>{u.layers=u.layers&~pn|1},v=(u,d)=>{if(u.visible!==!1){u.geometry&&u.material&&d(u);for(let g of u.children)v(g,d)}};return{stage:"light",depth:!0,kind:"refraction",rest(){for(let u of i.keys())m(u);i.clear()},setSize(u,d){r.uGlassPixel.value=[1/u,1/d]},render(u,d,g){let x=[],y=[];a++,v(t,w=>{let A=c(w.material);i.has(w)?A&&(i.set(w,a),x.push(w)):A&&w.layers&1&&y.push(w)});for(let[w,A]of i)A!==a&&(i.delete(w),m(w));if(l.uniforms.tColor.value=u,l.render(e,d),x.length){r.tGlassBack.value=u,r.tGlassDepth.value=g.depth,r.uGlassView.value=g.camera.view,r.uGlassProj.value=g.camera.projection;for(let w of x)w._own=w.material,w.material=f(w._own);e.setTarget(d),e.render(t,g.camera,{layers:pn});for(let w of x)w.material=w._own,w._own=void 0}for(let w of y)i.set(w,a),w.layers=w.layers&-2|pn;y.length&&o?.("glass","taken over")},dispose(){this.rest()}}}}var Re=4,Rr=`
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
`,gn="vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {",vn="c *= open;",Fr=`
  c += areaLit(matte, f0, N, P, V, a2);`,xn=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],zr=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],So=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],Eo=e=>{let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]};function Dr(e){let t=e.uniforms,o={};for(let i of["uAreaAt","uAreaX","uAreaY","uAreaLight"])o[i]=t[i]={value:new Float32Array(Re*4)};let r=i=>{!i.fragment||i.fragment.includes("areaLit(")||!i.fragment.includes(gn)||!i.fragment.includes(vn)||(i.fragment=i.fragment.replace(gn,Rr+gn).replace(vn,vn+Fr),i._key=null,Object.assign(i.uniforms,o))},n=e._env;e._env=n?i=>{n(i),r(i)}:r;for(let i of e._lit){let l=i.deref();l&&r(l)}return{boxes:o,slots:new Array(Re).fill(null)}}function To(e,t={}){let o=e._area??(e._area=Dr(e)),r=o.slots.indexOf(null);if(r<0)throw new Error(`[clarity/gl] areaLight: a set of lights has at most ${Re} area lights. dispose() one first.`);let n={position:[0,3,0],target:[0,0,0],up:[0,1,0],width:1,height:1,color:"#ffffff",intensity:1,on:!0,name:"",off:!1,set(i={}){for(let g in i)i[g]!==void 0&&g in n&&typeof n[g]!="function"&&(n[g]=i[g]);let{boxes:l}=o,a=Eo(xn(n.target,n.position)),s=xn(n.up,a.map(g=>g*So(n.up,a)));So(s,s)<1e-8&&(s=xn([0,0,1],a.map(g=>g*a[2]))),s=Eo(s);let c=zr(s,a),f=Number(n.width)/2,m=Number(n.height)/2,v=de(n.color),u=Number(n.intensity),d=n.on&&!n.off&&u>0&&f>0&&m>0;return l.uAreaAt.value.set([n.position[0],n.position[1],n.position[2],d?1:0],r*4),l.uAreaX.value.set([c[0]*f,c[1]*f,c[2]*f,0],r*4),l.uAreaY.value.set([s[0]*m,s[1]*m,s[2]*m,0],r*4),l.uAreaLight.value.set([v[0]*u,v[1]*u,v[2]*u,0],r*4),n},corners(){let i=o.boxes.uAreaAt.value,l=o.boxes.uAreaX.value,a=o.boxes.uAreaY.value,s=r*4;return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([c,f])=>[0,1,2].map(m=>i[s+m]+c*l[s+m]+f*a[s+m]))},dispose(){o.slots[r]===n&&(o.slots[r]=null,o.boxes.uAreaAt.value[r*4+3]=0)}};return o.slots[r]=n,n.set(t)}function _t(e={}){return _e(()=>{let t=ft("arealight",new ve),o=null,r=null,n=["position","target","up","width","height","color","intensity","on","name"],i=()=>{let l={};for(let a of n){let s=re(e[a]);s!=null&&(l[a]=s)}return l};for(let l of n)ee(t,e[l],a=>{o&&a!=null&&(o.set({[l]:a}),r.invalidate("an area light"))});return t.__glonAttach=l=>{if(o)return;r=l,o=To(l.lights,i());let a=me(e.shadows);if(a){let s=l._areaCast??(l._areaCast=[]);s.length||l.beforeRender((c,f)=>{if(s.length){let m=t.__glnode;for(;m.parent;)m=m.parent;a(l.lights,f,m,{which:s,size:s.size})}}),s.push(o),s.size=Math.max(s.size||0,Number(re(e.mapSize))||512)}l.invalidate("an area light")},be(()=>{let l=r?._areaCast,a=l?l.indexOf(o):-1;a>=0&&l.splice(a,1),o?.dispose(),r?.invalidate("an area light")}),t},"AreaLight")}var Or={x:{neg:["ArrowLeft","KeyA"],pos:["ArrowRight","KeyD"],pad:0,stick:"x",tilt:"x"},y:{neg:["ArrowUp","KeyW"],pos:["ArrowDown","KeyS"],pad:1,stick:"y",tilt:"y"}},Ur=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"],Br=.15,pt=e=>e<-1?-1:e>1?1:e,Ao=e=>Math.abs(e)<Br?0:e;function Pe(e){return typeof e!="string"||!e?e:e===" "?"Space":/^[a-z]$/i.test(e)?"Key"+e.toUpperCase():/^[0-9]$/.test(e)?"Digit"+e:e}function ko(e={}){let t=e.target??(typeof window<"u"?window:null),o=new Set(e.preventDefault===!1?[]:e.preventDefault??Ur),r={...Or,...e.axes??{}},n=new Map,i=new Map,l=b=>{let N=n.get(b);return N||(N=fe(!1),n.set(b,N)),N},a=fe({x:0,y:0,active:!1}),s=fe({x:0,y:0,down:!1,type:"mouse"}),c=fe([]),f=fe([]),m=fe({active:!1,scale:1,rotation:0,x:0,y:0}),v=fe({x:0,y:0,active:!1}),u=[],d=!1,g=(b,N,L,B)=>{!b||!b.addEventListener||(b.addEventListener(N,L,B),u.push(()=>b.removeEventListener(N,L,B)))},x=b=>{let N=b.target;if(!N||N===t)return!1;let L=N.tagName;return L==="INPUT"||L==="TEXTAREA"||L==="SELECT"||N.isContentEditable},y=new Set,w=!1,A=(b,...N)=>{for(let L of[...y])L(b,...N)},I=(b,N,L)=>{let B=N?l(b):n.get(b);if(!B||B.peek()===N)return;B.set(N),A("key",b,N?1:0);let X=N&&i.get(b);if(X)for(let q of[...X])try{q(L)}catch(J){console.error("[Clarity input]",J)}},V=b=>{s.set(b),A("pointer",b)},C=b=>{a.set(b),A("stick",b)},E=b=>{c.set(b),A("pads",b)},j=b=>{v.set(b),A("tilt",b)},D=null,U=b=>{if(f.set(b),A("touches",b),b.length<2){D=null,m.peek().active&&m.set({active:!1,scale:1,rotation:0,x:0,y:0});return}let N=b[0],L=b[1],B=L.px-N.px,X=L.py-N.py,q=Math.hypot(B,X)||1,J=Math.atan2(X,B);(!D||D.a!==N.id||D.b!==L.id)&&(D={a:N.id,b:L.id,dist:q,angle:J});let p=J-D.angle;p>Math.PI?p-=Math.PI*2:p<-Math.PI&&(p+=Math.PI*2),m.set({active:!0,scale:q/D.dist,rotation:p,x:(N.x+L.x)/2,y:(N.y+L.y)/2})};g(t,"keydown",b=>{if(w||x(b))return;let N=b.code||Pe(b.key);o.has(N)&&b.preventDefault?.(),I(N,!0,b)}),g(t,"keyup",b=>{w||I(b.code||Pe(b.key),!1,b)});let T=()=>{for(let b of n.keys())I(b,!1)};g(typeof window<"u"?window:null,"blur",()=>{w||T()});let W=t&&t.getBoundingClientRect?t:null,Y=(b,N)=>{let L=W?W.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},B=L.width?(b.clientX-L.left)/L.width*2-1:0,X=L.height?(b.clientY-L.top)/L.height*2-1:0;w||V({x:pt(B),y:pt(X),down:N,type:b.pointerType||"mouse"})},$=(b,N)=>{if(w)return;let L=f.peek(),B=L.findIndex(S=>S.id===b.pointerId);if(!N){B>=0&&U(L.filter(S=>S.id!==b.pointerId));return}let X=W?W.getBoundingClientRect():{left:0,top:0,width:globalThis.innerWidth||1,height:globalThis.innerHeight||1},q=b.clientX-X.left,J=b.clientY-X.top,p={id:b.pointerId??0,x:pt(X.width?q/X.width*2-1:0),y:pt(X.height?J/X.height*2-1:0),px:q,py:J,type:b.pointerType||"mouse"};B<0?U([...L,p]):(L[B].px!==q||L[B].py!==J)&&U(L.map((S,F)=>F===B?p:S))};g(t,"pointermove",b=>{Y(b,s.peek().down),f.peek().length&&$(b,f.peek().some(N=>N.id===b.pointerId))}),g(t,"pointerdown",b=>{Y(b,!0),$(b,!0)}),g(t,"pointerup",b=>{Y(b,!1),$(b,!1)}),g(t,"pointercancel",b=>$(b,!1));let ne=typeof navigator<"u"&&typeof navigator.getGamepads=="function",K=null,he=()=>{let b=[...navigator.getGamepads()].filter(Boolean).map(B=>({index:B.index,id:B.id,axes:[...B.axes],buttons:B.buttons.map(X=>typeof X=="object"?X.pressed:!!X)})),N=c.peek();if(!b.length&&!N.length)return;!(b.length===N.length&&b.every((B,X)=>B.axes.every((q,J)=>Math.abs(q-(N[X]?.axes[J]??0))<.001)&&B.buttons.every((q,J)=>q===N[X]?.buttons[J])))&&!w&&E(b)},te=()=>{!K&&!d&&(K=ut(he,{priority:-100}))};if(e.gamepad!==!1&&ne){try{[...navigator.getGamepads()].some(Boolean)&&te()}catch{}g(typeof window<"u"?window:null,"gamepadconnected",te),g(typeof window<"u"?window:null,"gamepaddisconnected",()=>{[...navigator.getGamepads()].some(Boolean)||(E([]),K?.(),K=null)}),u.push(()=>{K?.(),K=null})}let Z=new Map,oe=new Map,ae={key(b){let N=Pe(b),L=Z.get(N);if(!L){let B=l(N);L=De(()=>B.get()),Z.set(N,L)}return L},isDown(b){return l(Pe(b)).peek()},onPress(b,N){let L=Pe(b),B=i.get(L);B||(B=new Set,i.set(L,B)),B.add(N);let X=()=>B.delete(N);return nt()&&be(X),X},axis(b){let N=oe.get(b);if(N)return N;let L=r[b];if(!L)throw new Error(`[Clarity input] unknown axis "${b}" — define it via createInput({ axes })`);let B=(L.neg??[]).map(q=>l(Pe(q))),X=(L.pos??[]).map(q=>l(Pe(q)));return N=De(()=>{let q=0;if(B.some(J=>J.get())&&(q-=1),X.some(J=>J.get())&&(q+=1),L.pad!=null)for(let J of c.get()){let p=Ao(J.axes[L.pad]??0);if(p){q+=p;break}}if(L.stick){let J=a.get();J.active&&(q+=J[L.stick])}if(L.tilt){let J=v.get();J.active&&(q+=Ao(J[L.tilt]))}return pt(q)}),oe.set(b,N),N},pointer:s,gamepads:c,stick:a,touches:f,pinch:m,tilt:v,joystick(b,{radius:N}={}){if(!b||!b.addEventListener)return()=>{};let L=null,B=0,X=0,q=N??40,J=[],p=(h,_,k)=>{h.addEventListener(_,k),J.push(()=>h.removeEventListener(_,k))},S=h=>{if(L!==h.pointerId)return;let _=(h.clientX-B)/q,k=(h.clientY-X)/q,P=Math.hypot(_,k),M=P>1?1/P:1;w||C({x:_*M,y:k*M,active:!0}),h.preventDefault?.()},F=h=>{L===h.pointerId&&(L=null,w||C({x:0,y:0,active:!1}))};p(b,"pointerdown",h=>{let _=b.getBoundingClientRect();B=_.left+_.width/2,X=_.top+_.height/2,N==null&&(q=Math.max(20,Math.min(_.width,_.height)/2)),L=h.pointerId,b.setPointerCapture?.(h.pointerId),S(h)}),p(b,"pointermove",S),p(b,"pointerup",F),p(b,"pointercancel",F),b.style&&(b.style.touchAction="none");let z=()=>{J.forEach(h=>h()),J.length=0,C({x:0,y:0,active:!1})};return u.push(z),z},releaseAll:T,press(b){I(Pe(b),!0)},release(b){I(Pe(b),!1)},listen(b){return y.add(b),()=>y.delete(b)},feed(b,N,L){b==="key"?I(Pe(N),!!L):b==="pointer"?V(N):b==="stick"?C(N):b==="pads"?E(N):b==="touches"?U(N):b==="tilt"&&j(N)},mute(b=!0){w=!!b},get muted(){return w},dispose(){if(!d){d=!0;for(let b of u.splice(0))try{b()}catch{}T(),f.peek().length&&U([]),i.clear()}}};return nt()&&be(ae.dispose),ae}function bn(e=1){let t=Mo(e),o=()=>{t=t+1831565813|0;let r=Math.imul(t^t>>>15,1|t);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296};return o.seed=e,o.range=(r,n)=>r+(n-r)*o(),o.int=(r,n)=>n===void 0?Math.floor(o()*r):r+Math.floor(o()*(n-r+1)),o.chance=(r=.5)=>o()<r,o.sign=()=>o()<.5?-1:1,o.pick=r=>r[Math.floor(o()*r.length)],o.shuffle=r=>{for(let n=r.length-1;n>0;n--){let i=Math.floor(o()*(n+1)),l=r[n];r[n]=r[i],r[i]=l}return r},o.fork=(r="")=>bn(Mo(String(e)+"/"+r)),Object.defineProperty(o,"state",{get:()=>t,set:r=>{t=r|0},enumerable:!0}),o}function Mo(e){let t=String(e),o=2166136261;for(let r=0;r<t.length;r++)o^=t.charCodeAt(r),o=Math.imul(o,16777619);return o^=o>>>16,o=Math.imul(o,2246822507),o^=o>>>13,o=Math.imul(o,3266489909),o^=o>>>16,o|0}var Ir="*",$r="clarity-devtools",jr="clarity-devtools-ext";function Po(e,t){try{window.postMessage({source:$r,type:e,payload:t},Ir)}catch{}}function Gr(){if(typeof window>"u")return()=>{};function e(t){if(t.data?.source!==jr)return;let{type:o,payload:r}=t.data;o==="get:snapshot"&&Lo(),o==="inspect"&&Vr(r?.id),o==="set:signal"&&Wr(r?.id,r?.value)}return window.addEventListener("message",e),()=>window.removeEventListener("message",e)}function Lo(){Po("snapshot",{scenes:Ro(),components:[...Le.values()].map(e=>({id:e.id,name:e.name,renderCount:e.renderCount,signals:[...e.signals].map(t=>{let o=je.get(t);return o?{id:t,label:o.label,value:No(o.sig)}:null}).filter(Boolean)})),signals:[...je.values()].map(e=>({id:e.id,label:e.label,value:No(e.sig)}))})}function Vr(e){let t=Le.get(e);if(!t?.element)return;let o=t.element,r=o.style.outline;o.style.outline="2px solid #7c3aed",setTimeout(()=>{o.style.outline=r},2e3)}function Wr(e,t){let o=je.get(e);if(o?.sig?.set)try{let r=JSON.parse(t);o.sig.set(r)}catch{o.sig.set(t)}}function No(e){try{return JSON.stringify(e?.peek?.()??e?.get?.())}catch{return"null"}}var Le=new Map,je=new Map,St=[];function Hr(){St.length=0;for(let e of Le.values())e.renderTimes=[];for(let e of je.values())e.updateCount=0;ke()}var Ae=new Map;function yn(){if(!(typeof document>"u")){for(let e of document.querySelectorAll(".clarity-scene")){let t=e.__glscene;if(!t||Ae.has(t))continue;let o={el:e,frames:[],stop:null,tools:null,asked:!1,missing:!1,compare:null,result:null,run:null,progress:null,error:"",stamp:0};typeof t.watch=="function"&&(o.stop=t.watch(r=>{o.frames.push(r),o.frames.length>600&&o.frames.splice(0,300)})),Ae.set(t,o)}for(let[e,t]of Ae)t.el.isConnected||(t.stop?.(),t.run?.cancel(),Ae.delete(e))}}function Xr(){wn();for(let e of Ae.values())e.stop?.();Ae.clear()}var Et=null;function qr(e,t){if(!t.asked){if(t.asked=!0,!Et&&typeof e.inspect!="function"){t.missing="old";return}Promise.resolve().then(()=>Et?Et(e):e.inspect()).then(o=>{o?t.tools=o:t.missing="build",ke()},()=>{t.missing="build",ke()})}}function wn(){for(let e of Ae.values())if(e.run?.cancel(),e.run=null,e.progress=null,!!e.tools)try{e.tools.clear(),e.tools.release()}catch{}}var Sn=e=>[...Ae][e-1]||[];function Yr(e,t){let[o,r]=Sn(e);if(!r||!r.tools)return null;let n=r.tools,i=n.parts().find(d=>d.id===t);if(!i||!i.can)return null;n.hold();let l=Math.min(320,o.canvas.width||320),a=Math.max(1,Math.round(l*(o.canvas.height||180)/(o.canvas.width||320))),s=()=>{n.draw();let d=document.createElement("canvas");d.width=l,d.height=a;let g=d.getContext("2d",{willReadFrequently:!0});return g.drawImage(o.canvas,0,0,l,a),{url:d.toDataURL("image/png"),data:g.getImageData(0,0,l,a).data}};n.set(t,!0),n.draw();let c=s();n.set(t,!1),n.draw();let f=s();n.set(t,i.on),n.draw();let m=0,v=0,u=0;for(let d=0;d<c.data.length;d+=4){let g=Math.max(Math.abs(c.data[d]-f.data[d]),Math.abs(c.data[d+1]-f.data[d+1]),Math.abs(c.data[d+2]-f.data[d+2]));g>v&&(v=g),g>8&&m++,u|=c.data[d+3]|f.data[d+3]}return r.compare={id:t,label:i.label,with:c.url,without:f.url,width:l,height:a,ratio:m/(l*a),most:v,blank:!u,stamp:++r.stamp},ke(),r.compare}function Kr(e,t,o={}){let[,r]=Sn(e);if(!r||!r.tools)return Promise.resolve(null);for(let l of Ae.values())l.run&&(l.run.cancel(),l.run=null,l.progress=null);r.error="",r.result=null,r.progress={done:0,of:0};let n=0,i=r.tools.measure(t,{...o,onProgress:l=>{r.progress=l;let a=Date.now();a-n>200&&(n=a,ke())}});return r.run=i,ke(),i.done.then(l=>(r.run===i&&(r.run=null,r.progress=null),l&&(r.result={...l,stamp:++r.stamp}),ke(),l),l=>(r.run===i&&(r.run=null,r.progress=null),r.error=String(l&&l.message||l),ke(),null))}function Zr(e){let[,t]=Sn(e);return t?{get ready(){return!!t.tools},set:(o,r)=>{let n=t.tools?.set(o,r)??!1;return ke(),n},clear:()=>{let o=t.tools?.clear()??0;return ke(),o},hold:()=>{let o=t.tools?.hold()??null;return ke(),o},release:()=>{let o=t.tools?.release()??!1;return ke(),o},compare:o=>Yr(e,o),measure:(o,r)=>Kr(e,o,r),cancel:()=>{t.run?.cancel()}}:null}var Me=e=>e==null?"—":e>=10?e.toFixed(1):e>=1?e.toFixed(2):e.toFixed(3),Co=e=>(e>0?"+":e<0?"−":"")+Me(Math.abs(e));function Jr(e){let t=[],o=(c,f,m,v,u)=>t.push({name:c,what:f,on:m?`${Me(m.median)} ms (p95 ${Me(m.p95)}, ${m.n} pictures)`:"no reading",off:v?`${Me(v.median)} ms (p95 ${Me(v.p95)}, ${v.n} pictures)`:"no reading",difference:u?`${Co(u.ms)} ms${u.real?"":`, inside the noise (±${Me(u.band)} ms)`}`:"—",real:!!(u&&u.real)});e.clock.gpu&&o("GPU time",`the GPU's own clock (${e.clock.gpu})`,e.on.gpu,e.off.gpu,e.difference.gpu),o("CPU time, issuing the picture","performance.now() around the draw: the commands are handed to the GPU, not yet drawn",e.on.cpu,e.off.cpu,e.difference.cpu),e.clock.interval&&o("Frame interval","between the browser's frames: the whole page, and never less than the display's beat",e.on.interval,e.off.interval,e.difference.interval);let r=e.on.lost+e.off.lost,n=e.part.label,i=e.clock.gpu?e.difference.gpu:e.difference.cpu,l=e.clock.gpu?"GPU time":"CPU time issuing the picture",a;i?i.real?i.ms>0?a=`${n} costs about ${Me(i.ms)} ms of ${l} a picture here (${Me(e.on[e.clock.gpu?"gpu":"cpu"].median)} ms with it, ${Me(e.off[e.clock.gpu?"gpu":"cpu"].median)} ms without).`:a=`With ${n} on, a picture took ${Me(-i.ms)} ms less of ${l} than without it. That is outside the noise, and it is not a cost.`:a=`No difference outside the noise: ${Co(i.ms)} ms of ${l}, where chance alone moves the two medians by up to ${Me(i.band)} ms. From this nothing can be said about what ${n} costs.`:a="There were not enough readings to say anything.",e.clock.gpu||(a+=` This is the page's time, not the GPU's: ${e.clock.why}.`);let s=`${e.backend==="webgpu"?"WebGPU":"WebGL2"}${e.device?" on "+e.device:""} · ${e.width}×${e.height}${e.quality?" · quality "+e.quality:""} · ${e.moving?`a moving sequence: ${e.frames} steps, each drawn with it and without it`:`one held moment, ${e.frames} pictures each`} after ${e.warmup} to warm up · GPU time: ${e.clock.gpu?`the GPU's own clock (${e.clock.gpu})`:"not measured here"} · CPU time: ${e.clock.cpu}${e.clock.interval?" · frame interval: "+e.clock.interval:""}`;return{rows:t,verdict:a,where:s,lost:r?`${r} reading${r===1?"":"s"} of the GPU's clock ${r===1?"was":"were"} left out: the GPU said its clock had been disturbed`:""}}function Ro(e=typeof performance<"u"?performance.now():Date.now()){return yn(),[...Ae].map(([t,o],r)=>{let n=null,i=null;if(o.tools)try{n=o.tools.parts(),i=o.tools.held}catch{n=null}let l=o.frames.filter(c=>e-c.time<=1e3),a=o.frames[o.frames.length-1]||null,s=new Map;for(let c of l)for(let f of c.why){let m=f.replace(/ ×\d+$/,"");s.set(m,(s.get(m)||0)+1)}return{index:r+1,name:t.name||"",label:t.canvas?.getAttribute?.("aria-label")||"",tools:o.tools?"ready":o.missing==="old"?"none":o.missing?"left-out":o.asked?"coming":"unasked",parts:n,held:i,shared:Ae.size,measuring:!!o.run,progress:o.progress,compare:o.compare,result:o.result,error:o.error,backend:t.backend??null,width:t.canvas?.width??0,height:t.canvas?.height??0,renders:t.renders??0,watching:!!o.stop,perSecond:l.length,restFor:a?Math.max(0,e-a.time):null,last:a?{frame:a.frame,why:[...a.why],calls:a.calls,triangles:a.triangles,culled:a.culled}:null,reasons:[...s].sort((c,f)=>f[1]-c[1]).slice(0,8).map(([c,f])=>({why:c,frames:f}))}})}var Ne=null;function ke(){Ne?.refresh()}function Fo({open:e=!1,position:t="br",container:o,inspect:r}={}){if(typeof document>"u")return{dispose:()=>{}};if(Ne)return console.warn("[Clarity DevTools] Already initialised. Call dispose() first to re-init."),{dispose:()=>Ne?.dispose()};let n=o??document.body;Et=typeof r=="function"?r:null,Ne=new _n({open:e,position:t}),n.appendChild(Ne.el),Ne.refresh();function i(c){(c.ctrlKey||c.metaKey)&&c.shiftKey&&c.key==="D"&&(c.preventDefault(),Ne?.toggle())}window.addEventListener("keydown",i);let l=Gr();yn();let a=setInterval(()=>{yn(),Ne?.showing("3d")&&Ne.refresh()},500);Po("init",{version:"0.2.0"}),Lo();function s(){window.removeEventListener("keydown",i),l(),clearInterval(a),Xr(),Ne?.dispose(),Ne=null}return{dispose:s}}var _n=class{constructor({open:t,position:o}){this._open=fe(t),this._tab=fe("components"),this._disposed=!1,this.el=document.createElement("div"),this.el.setAttribute("data-clarity-devtools",""),Object.assign(this.el.style,Qr(o));let r=this.el.attachShadow({mode:"open"}),n=document.createElement("style");n.textContent=ti,r.appendChild(n),this._wrapper=document.createElement("div"),this._wrapper.className="panel",r.appendChild(this._wrapper),this._buildShell(),this._stopEffect=ge(()=>{this._wrapper.dataset.open=String(this._open.get())}),this._aiUnsub=zn(()=>{!this._disposed&&this._tab.get()==="ai"&&this._renderBody()})}toggle(){this._open.update(t=>!t),this._open.peek()||wn()}refresh(){this._disposed||this._renderBody()}showing(t){return!this._disposed&&this._open.peek()&&this._tab.peek()===t}dispose(){this._disposed=!0,this._stopEffect?.(),this._aiUnsub?.(),this.el.remove()}_buildShell(){let t=document.createElement("button");t.className="toggle-btn",t.title="Clarity DevTools (Ctrl+Shift+D)",t.textContent="⚡",t.addEventListener("click",()=>this.toggle()),this._wrapper.appendChild(t),this._body=document.createElement("div"),this._body.className="body",this._wrapper.appendChild(this._body);let o=document.createElement("div");o.className="header",o.innerHTML=`
      <span class="title">Clarity DevTools</span>
      <span class="tabs">
        <button data-tab="components">Components</button>
        <button data-tab="signals">Signals</button>
        <button data-tab="perf">Perf</button>
        <button data-tab="ai">AI</button>
        <button data-tab="3d">3D</button>
      </span>
      <button class="close-btn" title="Close">✕</button>
    `,o.querySelector(".close-btn").addEventListener("click",()=>this.toggle()),o.querySelectorAll("[data-tab]").forEach(r=>{r.addEventListener("click",()=>{this._tab.peek()==="3d"&&r.dataset.tab!=="3d"&&wn(),this._tab.set(r.dataset.tab),this._renderBody()})}),this._body.appendChild(o),this._content=document.createElement("div"),this._content.className="content",this._body.appendChild(this._content)}_renderBody(){if(!this._content)return;let t=this._tab.get();t!=="3d"&&(this._content.innerHTML="",this._3d=null),this._body.querySelectorAll("[data-tab]").forEach(o=>{o.classList.toggle("active",o.dataset.tab===t)}),t==="components"?this._renderComponents():t==="signals"?this._renderSignals():t==="perf"?this._renderPerf():t==="ai"?this._renderAI():t==="3d"&&this._render3D()}_render3D(){for(let[a,s]of Ae)qr(a,s);let t=Ro(),o=JSON.stringify([this._moving,t.map(a=>[a.index,a.name,a.backend,a.watching,a.tools,a.held&&a.held.ours,a.measuring,a.shared,a.error,a.parts&&a.parts.map(s=>[s.id,s.label,s.on,s.can]),a.compare&&a.compare.stamp,a.result&&a.result.stamp])]);if(this._3d&&this._3d.sig===o&&this._3d.root.isConnected){for(let a of this._3d.live)a(t);return}let r=document.createElement("div"),n=[],i=(a,s,c,f=r)=>{let m=document.createElement(a);return s&&(m.className=s),c!=null&&(m.textContent=c),f.appendChild(m),m},l=(a,s,c,f=!1)=>{let m=i("button","part-btn",a,c);return m.type="button",m.disabled=f,m.addEventListener("click",s),m};if(this._3d={sig:o,root:r,live:n},t.length===0){i("div","empty","No <Scene> on this page. Scenes of @clarity-js/gl show here: why each picture was drawn, and whether the scene is at rest."),this._content.replaceChildren(r);return}for(let a of t){let s=a.index,c=T=>T.find(W=>W.index===s),f=()=>Zr(s),m=T=>{n.push(W=>{let Y=c(W);Y&&T(Y)}),T(a)},v=(T,W)=>{let Y=i("div","perf-stat");i("span","stat-label",T,Y);let $=i("span","stat-value","",Y);m(ne=>{$.textContent=W(ne)})},u=i("p","section-label");if(m(T=>{u.textContent=`Scene ${T.index}${T.name?` · "${T.name}"`:""}${T.label?" · "+T.label:""} · ${T.backend??"not started"} · ${T.width}×${T.height}`}),!a.watching){i("div","empty","This scene does not say why it draws: it needs @clarity-js/gl 1.0 or later.");continue}v("Now",T=>T.perSecond>0?`${T.perSecond} picture${T.perSecond===1?"":"s"} in the last second`:T.restFor==null?"nothing drawn since the panel opened":`at rest for ${(T.restFor/1e3).toFixed(1)} s`),v("Pictures drawn",T=>String(T.renders)),v("Last picture",T=>T.last?`#${T.last.frame}: ${T.last.calls} draw call${T.last.calls===1?"":"s"}, ${Math.round(T.last.triangles).toLocaleString("en")} triangles${T.last.culled?", "+T.last.culled+" off the screen and not drawn":""}`:"none yet");let d=i("p","section-label","Why it was drawn"),g=i("ul","list"),x=i("p","section-label"),y=i("ul","list");if(m(T=>{if(d.hidden=g.hidden=!T.last,g.replaceChildren(),T.last)for(let W of T.last.why.length?T.last.why:["nobody asked: a picture drawn by the frame loop"])i("li","scene-why",W,g);x.hidden=y.hidden=!T.reasons.length,x.textContent=`Who asked in the last second (${T.perSecond} picture${T.perSecond===1?"":"s"})`,y.replaceChildren();for(let W of T.reasons)i("li","scene-why",`${W.frames}× ${W.why}`,y)}),i("p","section-label","Effects and lights"),a.tools==="none"){i("div","part-note","This scene has no switches to offer: effects and lights are listed from @clarity-js/gl 1.2 on.");continue}if(a.tools==="left-out"){i("div","part-note","This page is a build, and a build leaves the switches out. On the dev server they are here. To have them in a build too: initDevtools({ inspect: inspectScene }), with inspectScene from @clarity-js/gl.");continue}if(a.tools!=="ready"||!a.parts){i("div","part-note","Asking the scene what it draws with…");continue}let w=a.measuring,A=i("div","part-hold"),I=a.shared>1?`all ${a.shared} scenes of this page and every frame() callback share one clock`:"the clock is the page's: every frame() callback waits";a.held?(i("span","part-text",a.held.ours?`This moment is held. Time stands still for the whole page: ${I}.`:`This moment is held. The page had its clock paused already (${I}): it stays paused when this is let go.`,A),l(a.held.ours?"Let time run":"Let go",()=>f().release(),A,w)):(i("span","part-text",`Hold a moment to look at it with a part and without it. Time stops for the whole page: ${I}.`,A),l("Hold this moment",()=>f().hold(),A,w));let V=i("ul","list");for(let T of a.parts){let W=i("li","item part"+(T.on?"":" part-off"),null,V),Y=i("label","part-name",null,W),$=i("input",null,null,Y);$.type="checkbox",$.checked=T.on,$.disabled=!T.can||w,$.addEventListener("change",()=>f().set(T.id,$.checked)),i("span",null,T.label,Y);let ne=i("span","item-meta","",W);m(K=>{let he=K.parts&&K.parts.find(te=>te.id===T.id);he&&(ne.textContent=[he.detail,he.on?"":"off here",he.idle].filter(Boolean).join(" · "))}),T.can?(l("Compare",()=>f().compare(T.id),W,w).title="This moment with it and without it, side by side",l("Cost",()=>f().measure(T.id,{moving:!!this._moving}),W,w).title="Draw the same pictures with it and without it, and time them"):i("div","part-why",T.why,W)}let C=i("div","part-hold"),E=i("label","part-text",null,C),j=i("input",null,null,E);if(j.type="checkbox",j.checked=!!this._moving,j.disabled=w,j.addEventListener("change",()=>{this._moving=j.checked,this._renderBody()}),i("span",null," Cost over a moving sequence: the game is stepped, and every step is drawn with the part and without it",E),a.parts.some(T=>!T.on)&&l("Let all go",()=>f().clear(),C,w),w){let T=i("div","part-hold"),W=i("span","part-text","",T);m(Y=>{W.textContent=Y.progress&&Y.progress.of?`Measuring: ${Y.progress.done} of ${Y.progress.of} pictures…`:"Measuring…"}),l("Cancel",()=>f().cancel(),T)}a.error&&i("div","part-why",a.error);let D=a.compare;if(D){i("p","section-label",`The same moment, with ${D.label} and without`);let T=i("div","pair");for(let[W,Y]of[[D.with,`with ${D.label}`],[D.without,`without ${D.label}`]]){let $=i("figure",null,null,T),ne=i("img",null,null,$);ne.src=W,ne.alt=Y,ne.width=D.width,ne.height=D.height,i("figcaption",null,Y,$)}i("div","part-note",D.blank?"This browser handed back an empty picture of the canvas, so the two cannot be shown or compared here. The switch itself works: look at the scene.":D.most===0?`The two pictures are the same: ${D.label} adds nothing to this moment.`:`${(D.ratio*100).toFixed(1)} % of the picture changes by more than 8 of 255; the largest change in a channel is ${D.most}.`)}let U=a.result;if(U){let T=Jr(U);i("p","section-label",`What ${U.part.label} costs`);let W=i("table","cost"),Y=i("tr",null,null,W);for(let $ of["","with it","without it","with − without"])i("th",null,$,Y);for(let $ of T.rows){let ne=i("tr",null,null,W);i("td",null,$.name,ne).title=$.what,i("td",null,$.on,ne),i("td",null,$.off,ne),i("td",$.real?"cost-real":"cost-noise",$.difference,ne)}i("div","part-note",T.verdict),i("div","part-note",T.where+"."),T.lost&&i("div","part-note",T.lost+".")}}this._content.replaceChildren(r)}_renderAI(){let t=(()=>{try{return Cn()}catch{return[]}})(),o=document.createElement("div");if(t.length===0){let l=document.createElement("p");l.className="empty",l.innerHTML="No AI contracts on screen.<br>Declare <code>ai:readable</code> / <code>ai:actionable</code> / <code>ai:forbidden</code> in a component.",o.appendChild(l)}else{let l=document.createElement("ul");l.className="list";for(let a of t){let s=Object.keys(a.readable??{}),c=Object.keys(a.actionable??{}),f=a.forbidden??[],m=document.createElement("li");m.className="item ai-item",m.innerHTML=`
          <div class="ai-row">
            <span class="item-icon">🤖</span>
            <span class="item-label">${we(a.component??"Component")}</span>
          </div>
          <div class="ai-perms">
            <span class="perm perm-read"  title="ai:readable">👁 ${s.map(we).join(", ")||"—"}</span>
            <span class="perm perm-act"   title="ai:actionable">⚡ ${c.map(we).join(", ")||"—"}</span>
            <span class="perm perm-forbid" title="ai:forbidden">🚫 ${f.map(we).join(", ")||"—"}</span>
          </div>`,l.appendChild(m)}o.appendChild(l)}let r=(()=>{try{return Fn()}catch{return[]}})(),n=document.createElement("div");n.className="ai-feed";let i=r.slice(-12).reverse();if(n.innerHTML=`<div class="ai-feed-head">Audit feed <span class="item-meta">${r.length} total</span></div>`,i.length===0)n.innerHTML+='<p class="empty">No AI activity yet.</p>';else{let l=[];for(let s of i)if(l.push(s),s.type==="batch"&&Array.isArray(s.children))for(let c of s.children)l.push({...c,_child:!0});let a=l.map(s=>{let c=String(s.type??""),f=c.startsWith("forbidden")?"evt-forbid":c==="act"?"evt-act":c==="batch"?"evt-batch":"evt-read",m=s.field??s.action??"";return`<div class="ai-evt ${f}${s._child?" ai-evt-child":""}">
          <span class="evt-type">${we(c)}</span>
          <span class="evt-target">${we(s.component??"")}${m?"."+we(m):""}</span>
        </div>`}).join("");n.innerHTML+=a}o.appendChild(n),this._content.appendChild(o)}_renderComponents(){if(Le.size===0){this._content.innerHTML='<p class="empty">No components registered.<br>Import <code>clarity-js/devtools</code> and call <code>initDevtools()</code>.</p>';return}let t=document.createElement("ul");t.className="list";for(let[,o]of Le){let r=document.createElement("li");r.className="item",r.innerHTML=`
        <span class="item-icon">🧩</span>
        <span class="item-label">${we(o.name)}</span>
        <span class="item-meta">${o.signals.size} signals · ${o.renderCount} renders</span>
      `,t.appendChild(r)}this._content.appendChild(t)}_renderSignals(){if(je.size===0){this._content.innerHTML='<p class="empty">No signals tracked yet.</p>';return}let t=document.createElement("ul");t.className="list";for(let[,o]of je){let r;try{let i=o.sig.peek();r=ei(i)}catch{r="<error>"}let n=document.createElement("li");n.className="item",n.innerHTML=`
        <span class="item-icon">⚡</span>
        <span class="item-label">${we(o.label)}</span>
        <span class="item-value">${we(r)}</span>
      `,t.appendChild(n)}this._content.appendChild(t)}_renderPerf(){let t=[...Le.values()].reduce((s,c)=>s+c.renderCount,0),o=[...je.values()].reduce((s,c)=>s+c.updateCount,0),r=[...Le.values()].some(s=>s.renderTimes.length>0),n=document.createElement("div");n.innerHTML=`
      <div class="perf-stat">
        <span class="stat-label">Total renders</span>
        <span class="stat-value">${t}</span>
      </div>
      <div class="perf-stat">
        <span class="stat-label">Signal updates</span>
        <span class="stat-value">${o}</span>
      </div>
      <div class="perf-stat">
        <span class="stat-label">Components tracked</span>
        <span class="stat-value">${Le.size}</span>
      </div>
    `;let i=document.createElement("button");i.className="perf-clear-btn",i.textContent="🗑 Clear perf data",i.addEventListener("click",()=>{Hr(),this._renderBody()}),n.appendChild(i);let l=[...Le.values()].sort((s,c)=>c.renderCount-s.renderCount).slice(0,10);if(l.length>0){let s=document.createElement("p");s.className="section-label",s.textContent=r?"Render counts + avg time (ms)":"Most-rendered components",n.appendChild(s);let c=document.createElement("ul");c.className="list";let f=l[0].renderCount||1;for(let m of l){let v=Math.round(m.renderCount/f*100),u=m.renderTimes.length>0?(m.renderTimes.reduce((y,w)=>y+w,0)/m.renderTimes.length).toFixed(2):null,d=m.renderTimes.length>0?Math.max(...m.renderTimes).toFixed(2):null,g="#a6e3a1";u!==null&&(u>=16?g="#f38ba8":u>=4&&(g="#f9e2af"));let x=document.createElement("li");x.className="item",x.innerHTML=`
          <span class="item-icon">🔁</span>
          <span class="item-label">${we(m.name)}</span>
          <span class="bar-wrap"><span class="bar" style="width:${v}%"></span></span>
          <span class="item-meta">${m.renderCount}×</span>
          ${u!==null?`<span class="item-ms" style="color:${g}" title="max: ${d}ms">⏱${u}ms</span>`:""}
        `,c.appendChild(x)}n.appendChild(c)}let a=[...je.values()].filter(s=>s.updateCount>0).sort((s,c)=>c.updateCount-s.updateCount).slice(0,8);if(a.length>0){let s=document.createElement("p");s.className="section-label",s.textContent="Most-updated signals",n.appendChild(s);let c=document.createElement("ul");c.className="list";let f=a[0].updateCount||1;for(let m of a){let v=Math.round(m.updateCount/f*100),u=document.createElement("li");u.className="item",u.innerHTML=`
          <span class="item-icon">⚡</span>
          <span class="item-label">${we(m.label)}</span>
          <span class="bar-wrap"><span class="bar bar--signal" style="width:${v}%"></span></span>
          <span class="item-meta">${m.updateCount}×</span>
        `,c.appendChild(u)}n.appendChild(c)}if(St.length>1){let s=document.createElement("p");s.className="section-label",s.textContent=`Render timeline (last ${St.length})`,n.appendChild(s);let c=St.slice(-60),f=Math.max(...c.map(x=>x.duration),1),m=328,v=40,u=2,d=c.map((x,y)=>{let w=u+y/(c.length-1)*(m-u*2),A=v-u-x.duration/f*(v-u*2);return`${w.toFixed(1)},${A.toFixed(1)}`}).join(" "),g=document.createElement("div");g.className="sparkline-wrap",g.innerHTML=`
        <svg viewBox="0 0 ${m} ${v}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:${v}px">
          <polyline points="${we(d)}" fill="none" stroke="#7c3aed" stroke-width="1.5" stroke-linejoin="round"/>
          <line x1="${u}" y1="${v-u}" x2="${m-u}" y2="${v-u}" stroke="#313244" stroke-width="1"/>
        </svg>
        <div class="spark-labels">
          <span>0ms</span>
          <span>${f.toFixed(1)}ms peak</span>
        </div>
      `,n.appendChild(g)}else if(Le.size>0&&!r){let s=document.createElement("p");s.className="perf-hint",s.innerHTML="Timing data appears once <code>_devRenderStart/End</code><br>is wired in the runtime.",n.appendChild(s)}this._content.appendChild(n)}};function Qr(e){let t={position:"fixed",zIndex:"2147483647",fontFamily:"monospace"};switch(e){case"tl":return{...t,top:"16px",left:"16px"};case"tr":return{...t,top:"16px",right:"16px"};case"bl":return{...t,bottom:"16px",left:"16px"};case"br":default:return{...t,bottom:"16px",right:"16px"}}}function we(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function ei(e){if(e===void 0)return"undefined";if(e===null)return"null";try{let t=JSON.stringify(e);return t.length>80?t.slice(0,77)+"…":t}catch{return String(e)}}var ti=`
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
`;var zo=`
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec2 uSize;
out vec2 vUv;
void main() {
  vUv = position.xy / uSize + 0.5;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`,Do=`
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
`;function En(e=40){let t=document.querySelector("[data-clarity-devtools]")?.shadowRoot?.querySelector('button[data-tab="3d"]');if(t){t.click();return}e>0&&requestAnimationFrame(()=>En(e-1))}var Oo=()=>typeof matchMedia=="function"&&matchMedia("(min-width: 980px)").matches;function Uo({children:e}={}){return _e(()=>{let t=fe(0),o=fe(0),r=fe(!0),n=fe(Oo()),i=0,a=ko().axis("x"),s=st(),c={value:0},f=xe({vertex:zo,fragment:Do,uniforms:{uTime:c,uInk:{value:[.72,.2,.16]},uSize:{value:[9,5]}},cull:"none"}),m=hn(Wt(s,{color:"#31465c",roughness:.06,metalness:0,opacity:.34}),{ior:1.45,thickness:.9,tint:"#eaf6ff"}),v=$t({bloom:.7,threshold:.9,samples:0,passes:[Ht({radius:.5,strength:1}),mn(),Xt({focus:6.5,aperture:.02})]}),u=bn(1),d=Array.from({length:7},(M,R)=>({id:R,r:u.range(.9,2.1),y:u.range(.5,2.3),phase:u.range(0,6.283),rate:u.range(.5,1.3)})),g=Math.min(globalThis.devicePixelRatio||1,1.5);function x(M){t.set(Math.max(-2.2,Math.min(2.2,Number(M)||0))),i=0}function y(){r.set(!r.get())}let w=ut((M,R)=>{i=i*Math.pow(.2,M)+a.get()*6*M,i!==0&&t.set(Math.max(-2.2,Math.min(2.2,t.get()+i*M))),c.value=R,o.set(R)}),A=nn({name:"sky",color:"#8fa3c8",groundColor:"#16130f",intensity:.5}),I=_t({name:"oven",position:[-2.6,2.2,1.2],target:[0,1,0],width:1.4,height:1,color:"#ffb060",intensity:9}),V=_t({name:"window",position:[2.8,2.6,.6],target:[0,1,0],width:1.2,height:1.6,color:"#9fc4ff",intensity:7}),C=on({name:"lamp",position:[0,3.2,2.4],color:"#fff2d8",intensity:5,distance:12}),E=Ke({name:"wall",geometry:"plane",args:[9,5],position:[0,1.6,-2.2],material:f}),j=Ke({name:"floor",geometry:"ground",args:[12,8],color:"#9a9da3",roughness:.8}),D=Ke({name:"glass",geometry:"sphere",args:[.85,5],position:De(()=>[t.get(),1.15,.4]),material:m}),U=Ke({name:"plinth",geometry:"box",args:[.9,.3,.9],position:De(()=>[t.get(),.15,.4]),color:"#70747c",roughness:.5}),T=$n(()=>d,M=>M?.id,(M,R)=>{let Q=Ke({geometry:"sphere",args:[.07,2],color:"#201c10",emissive:"#ffd890",emissiveIntensity:3.5,position:De(()=>[Math.cos(M.get().phase+o.get()*M.get().rate)*M.get().r,M.get().y+Math.sin(o.get()*M.get().rate*1.7+M.get().phase)*.15,.6+Math.sin(M.get().phase+o.get()*M.get().rate)*M.get().r*.6])});return Lt(Q)}),W=tn({name:"motes",children:{default:[T]}}),Y=In(()=>r.get(),()=>{let M=dn({name:"sparks",count:600,rate:240,lifetime:[.8,1.6],position:De(()=>[t.get(),2.1,.4]),velocity:[0,1.2,0],velocitySpread:.6,gravity:[0,-1.5,0],size:[.06,0],color:["#ffe0a0","#ff5a10"]});return Lt(M)}),$=un({name:"lab",lights:s,background:"#0b0d12",dpr:g,effects:v,label:"A glass ball in front of a striped wall, lit by two area lights and a lamp",camera:{position:[0,1.6,6.2],lookAt:[0,1.2,0],fov:38,near:.3,far:40},children:{default:[A,I,V,C,E,j,D,U,W,Y]}}),ne=document.createTextNode("Effects Lab"),K=document.createElement("h1");K.appendChild(ne);let he=document.createTextNode("A glass ball, two area lights, a lamp and a lens with glow, refraction, ambient occlusion and depth of field."),te=document.createElement("p");te.appendChild(he);let Z=jn(()=>n.get()?"In the devtools' 3D tab, switch any effect or light off, hold the picture, compare frames and measure what each part costs on your GPU.":"Open the devtools (the round button, or Ctrl/⌘ + Shift + D) and pick the 3D tab to switch effects off, compare frames and measure their cost."),oe=document.createElement("p");oe.className="lab-how",oe.appendChild(Z);let ae=document.createTextNode("Ball"),b=document.createElement("span");b.appendChild(ae);let N=document.createElement("input");N.setAttribute("type","range"),N.setAttribute("min","-2.2"),N.setAttribute("max","2.2"),N.setAttribute("step","0.05"),ge(()=>{Rt(N,"value",t.get())}),N.setAttribute("aria-label","Move the glass ball"),N.addEventListener("input",M=>{x(M.target.value)});let L=document.createElement("label");L.className="lab-row",L.appendChild(b),L.appendChild(N);let B=document.createElement("input");B.setAttribute("type","checkbox"),ge(()=>{Rt(B,"checked",r.get())}),B.addEventListener("change",M=>{y()});let X=document.createTextNode("Sparks"),q=document.createElement("span");q.appendChild(X);let J=document.createElement("label");J.className="lab-row lab-check",J.appendChild(B),J.appendChild(q);let p=document.createTextNode("← → also move the ball · add "),S=document.createTextNode("?gpu"),F=document.createElement("code");F.appendChild(S);let z=document.createTextNode(" to the address to draw with WebGPU"),h=document.createElement("p");h.className="lab-keys",h.appendChild(p),h.appendChild(F),h.appendChild(z);let _=document.createElement("section");_.className="lab-card",_.appendChild(K),_.appendChild(te),_.appendChild(oe),_.appendChild(L),_.appendChild(J),_.appendChild(h);let k=document.createElement("div");k.className="lab-stage",k.appendChild($),k.appendChild(_);let P=document.createElement("div");return ge(()=>Vn(P,"lab"+(n.get()?" lab-wide":""))),P.appendChild(k),Ct(()=>{Fo({open:n.get(),inspect:cn}),n.get()&&En()}),P.__clarity_ai__={component:"EffectsLab",readable:{x:()=>{let M=rt(t.get());return Ue({type:"read",component:"EffectsLab",field:"x",value:M}),M},sparks:()=>{let M=rt(r.get());return Ue({type:"read",component:"EffectsLab",field:"sparks",value:M}),M}},snapshot:()=>{let M={x:rt(t.get()),sparks:rt(r.get())};return Ue({type:"snapshot",component:"EffectsLab",value:M}),M},read(M){if(Object.prototype.hasOwnProperty.call(this.readable,M))return this.readable[M]();Dn("EffectsLab",M,"read")},actionable:{place:(...M)=>(Ue({type:"act",component:"EffectsLab",action:"place",args:M}),Pt(()=>x(...M))),toggleSparks:(...M)=>(Ue({type:"act",component:"EffectsLab",action:"toggleSparks",args:M}),Pt(()=>y(...M)))},act(M,...R){if(Object.prototype.hasOwnProperty.call(this.actionable,M))return this.actionable[M](...R);throw Ue({type:"unknown_action",component:"EffectsLab",action:M}),new Error("[Clarity AI] Unknown action '"+M+"' on EffectsLab. Declared: place, toggleSparks")},params:{},batch(M){return M(this)},forbidden:[]},P},"EffectsLab")}/[?&]gpu\b/.test(location.search)&&sn(ln);Pn(Uo,document.getElementById("app"));
