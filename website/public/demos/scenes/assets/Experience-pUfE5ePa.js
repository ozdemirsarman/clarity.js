import{G as E,N as O,r as U,L as Y,a as $}from"./Scene-DoSXU_Wf.js";import{S as H}from"./Studio-Wil_NUVS.js";import{n as J,f as Z,b as B}from"./shapes-DuwaalrD.js";import{m as Q}from"./volume-D8ZISMwW.js";import"./Screen-3J90HBNo.js";import"./exhibits-CBQ6lAdf.js";import"./Space-rUtInjue.js";import"./passes-BX7BgYP9.js";import"./particles-BeuKmXQO.js";import"./audio-C4-km5kM.js";const W=[[.11,.324,.84],[.812,.165,.18],[.95,.565,.184],[.113,.652,.438],[.551,.343,.824]];function X(){const e=Q([30,22,18],(o,s,n)=>{const a=o-.5,r=n-.5,i=s*s*(3-2*s),l=1.16-.35*i,c=Math.exp(-13.2*a*a/(l*l)-17.8*r*r),p=o+.145*(n-.5)+.017*Math.sin(8*n+2*i),d=Math.exp(-Math.pow((p-.48)/.18,2)),m=Math.exp(-Math.pow((p-.735)/.062,2)),V=.86+.14*Math.cos(21*r+7*a+2.3*i),z=Math.min(1,s/.065,(1-s)/.095);return c*(.14+.64*d+.37*m)*V*z}),t=Array.from({length:12},(o,s)=>{const n=s*Math.PI/6,a=.73+.105*Math.cos(3*n-.31);return{id:s,name:"Glass pane "+(s+1),x:a*Math.sin(n),height:2.51+a*Math.cos(n),width:.53+.067*Math.sin(2*n+.2)}});return{data:e,beams:t,density:3.15,steps:18,sunSteps:0,settings(o={}){const s=(o.sun??-22)*Math.PI/180,n=.58*Math.sin(s),a=.351+.059*Math.cos(s),r=Math.hypot(n,1,a),i=[-Math.atan2(a,1),0,Math.asin(n/r)],l=Math.max(0,Math.min(1,o.brightness??.84));return t.map(({id:c,x:p,height:d,width:m})=>({position:[p+d*n,.017,.13+d*a],rotation:i,offset:[-m/2,0,-.129],scale:[m,(d-.017)*r,.258],color:W[o.panes?.[c]??2],opacity:(.137+.31*l)*l}))}}}const u=Math.PI*2,b=2.51,S=1.33,I=.135,ee={fov:45.2,near:.08,far:42,position:[0,4.33,7.15],lookAt:[0,1.94,0]},h=0,v=1,F=2,te=3,w=4,x=5,N=6;function oe(e){if(!e?.origin||!e.direction||Math.abs(e.direction[2])<1e-7)return-1;const t=(I-e.origin[2])/e.direction[2];if(t<0)return-1;const o=e.origin[0]+t*e.direction[0],s=e.origin[1]+t*e.direction[1]-b,n=Math.hypot(o,s);return n>S||n<.035?-1:(Math.round(Math.atan2(o,s)*12/u)%12+12)%12}class ne{positions=[];kinds=[];sectors=[];triangles(t,o,s=-1){for(let n=0;n<t.length;n+=3)this.positions.push(t[n],t[n+1],t[n+2]),this.kinds.push(o),this.sectors.push(s)}quad(t,o,s,n,a,r=-1){this.triangles([...t,...o,...s,...t,...s,...n],a,r)}block(t,o,s,n,a,r,i){this.triangles(Z(B(n,a,r),t,o,s),i)}pipe(t,o,s,n,a=-1,r=8){const i=Math.hypot(t[0][0]-t.at(-1)[0],t[0][1]-t.at(-1)[1])<1e-4,l=t.map(([c,p,d],m)=>{const V=t[m-1]||(i?t.at(-2):t[0]),z=t[m+1]||(i?t[1]:t.at(-1)),j=z[0]-V[0],q=z[1]-V[1],D=Math.hypot(j,q)||1;return Array.from({length:r},(me,K)=>{const G=u*K/r;return[c+q/D*o*Math.cos(G),p-j/D*o*Math.cos(G),d+s*Math.sin(G)]})});for(let c=1;c<l.length;c++)for(let p=0;p<r;p++){const d=(p+1)%r;this.quad(l[c-1][p],l[c][p],l[c][d],l[c-1][d],n,a)}}}function g(e,t){return Array.from({length:e+1},(o,s)=>t(s/e))}function f(e,t,o){return[t*Math.sin(e),b+t*Math.cos(e),o]}function L(e,t,o,s,n,a){e.pipe(g(112,r=>f(u*r,t,o)),s,n,a)}function se(e){for(let t=0;t<12;t++){const o=t*u/12,s=u/24;for(let i=0;i<12;i++){const l=o-s+i*s/6,c=l+s/6;e.triangles([0,b,I,...f(c,S,I),...f(l,S,I)],F,t)}const n=.163;e.pipe([f(o-s,.19,n),f(o-s,S,n)],.012,.013,v,t);for(const i of[-1,1])e.pipe(g(28,l=>f(o+i*.164*Math.pow(Math.max(0,Math.sin(Math.PI*l)),.72),.203+.815*l,n+.004)),.014,.014,v,t),e.pipe(g(20,l=>f(o+i*.048*Math.sin(Math.PI*l),1.012+.206*l,n)),.01,.011,w,t);const a=f(o+s,1.104,n);e.pipe(g(24,i=>[a[0]+.068*Math.sin(i*u),a[1]+.068*Math.cos(i*u),n]),.011,.011,v,t);const r=f(o,.48,n);e.pipe(g(16,i=>[r[0]+.037*Math.sin(i*u),r[1]+.037*Math.cos(i*u),n]),.007,.008,w,t)}for(const[t,o,s]of[[.172,.03,w],[.209,.01,v],[.988,.014,v],[1.245,.016,w],[1.3,.027,v]])L(e,t,.168,o,o*.85,s);for(const[t,o,s,n,a]of[[1.342,.112,.041,.096,N],[1.386,.162,.057,.071,x],[1.45,.104,.037,.059,h],[1.491,.118,.031,.077,x],[1.536,.044,.049,.073,h]])L(e,t,o,s,n,a);for(let t=0;t<144;t++){const o=t*u/144,s=(t+1)*u/144,n=a=>{const r=Math.sin(a),i=Math.cos(a),l=Math.min(6.8/(Math.abs(r)||1e-4),(i>0?6.5-b:b)/(Math.abs(i)||1e-4));return[l*r,b+l*i,0]};e.quad(f(o,1.315,0),n(o),n(s),f(s,1.315,0),h),e.quad(f(o,1.315,-.3),f(o,1.315,0),f(s,1.315,0),f(s,1.315,-.3),N)}}function ae(e){e.quad([-8,0,10],[8,0,10],[8,0,-.4],[-8,0,-.4],te);for(const t of[-1,1]){const o=t*2.04;for(const[n,a,r]of[[0,.139,.195],[.173,.085,.132],[-.16,.071,.155]]){e.pipe([[o+n,.19,r],[o+n,2.75,r]],a,a,h,-1,14);for(const[i,l,c,p]of[[.18,.38,.2,.38],[.37,.32,.09,.34],[2.67,.39,.09,.42],[2.77,.45,.12,.46]])e.block(o+n,i,r,l*.9,c,p,h)}for(const[n,a,r,i]of[[0,.121,.105,.2],[.143,.055,.079,.13],[-.125,.048,.061,.18]])e.pipe(g(46,l=>{const c=.992*l;return[t*((2.035+n)*Math.cos(c)-(1-Math.cos(c))*2.42),2.79+2.17*Math.sin(c),i]}),a,r,x);for(let n=0;n<9;n++){const a=.49+n*.47,r=t*(2.71+n%2*.31);e.block(r,a,.077,.52,.068,.14,h)}const s=t*3.1;e.block(s,2.5,.027,.765,2.44,.046,N);for(const n of[-1,1]){const a=s+n*.14;e.block(a,2.3,.057,.23,1.68,.04,w),e.block(a,2.31,.085,.191,1.58,.04,F),e.pipe(g(23,r=>[a+.122*Math.cos(r*Math.PI),3.142+.28*Math.sin(r*Math.PI),.109]),.021,.023,x),e.pipe([[a,1.53,.11],[a,3.14,.11]],.01,.01,v);for(let r=0;r<5;r++)e.pipe([[a-.1,1.63+r*.31,.11],[a+.1,1.63+r*.31,.11]],.01,.01,v)}e.block(s,1.37,.13,.82,.13,.32,x),e.block(t*4.38,2.1,.11,.22,4.2,.22,h),e.block(t*3.37,.4,.28,2.15,.14,.52,h)}e.block(0,.105,.12,12,.2,.28,h),e.block(0,.22,.134,12,.038,.32,x)}const re=`
in vec3 position,normal;in float kind,sector;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vP,vN;out float vK,vI,vDepth;
void main(){vec4 p=modelMatrix*vec4(position,1.);vec4 q=viewMatrix*p;vP=p.xyz;vN=mat3(modelMatrix)*normal;vK=kind;vI=sector;vDepth=-q.z;gl_Position=projectionMatrix*q;}`,ie=`
in vec3 vP,vN;in float vK,vI,vDepth;
uniform vec4 uG0,uG1,uG2,uDesign;uniform vec3 cameraPosition;
out vec4 result;
${Y}
float hV(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float nV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hV(i),hV(i+vec2(1,0)),f.x),mix(hV(i+vec2(0,1)),hV(i+1.),f.x),f.y);}
float fbV(vec2 p){return .51*nV(p)+.28*nV(p*2.11+8.2)+.14*nV(p*4.36-3.4)+.07*nV(p*8.5+2.1);}
float inkIndex(int s){if(s<4)return uG0[s];if(s<8)return uG1[s-4];return uG2[s-8];}
vec3 gelV(float i){if(i<.5)return vec3(.032,.29,.92);if(i<1.5)return vec3(.81,.044,.063);if(i<2.5)return vec3(.95,.49,.053);if(i<3.5)return vec3(.035,.69,.36);return vec3(.465,.202,.71);}
int sectorV(vec2 p){return int(mod(floor(atan(p.x,p.y)*1.909859+.5)+12.,12.));}
float wireV(vec2 p){float r=length(p),ang=atan(p.x,p.y),w=abs(fract(ang*1.909859+.5)-.5)*.523599;
 float radial=abs(w-.261799)*r;
 float cusp=.164*pow(max(.0,sin(clamp((r-.203)/.815,0.,1.)*3.141593)),.72);
 float petal=abs(w-cusp)*r+(1.-step(.203,r)*step(r,1.018));
 return min(min(radial,petal),min(min(abs(r-.19),abs(r-.988)),abs(r-1.245)));}
vec3 glazing(vec2 p,int s){
 float r=length(p),a=atan(p.x,p.y);
 float ripple=fbV(p*vec2(13.,9.)+2.*fbV(p*4.));
 float fold=sin(11.*p.y+4.8*fbV(p*5.)+2.3*cos(5.*p.x));
 float flow=fbV(vec2(p.x*8.0+3.4*ripple,p.y*3.+fold));
 float seed=inkIndex(s);vec3 gel=gelV(seed);
 float edge=abs(fract(a*1.909859+.5)-.5)*.523599;
 float cusp=.164*pow(max(0.,sin(clamp((r-.203)/.815,0.,1.)*3.14159)),.72);
 float leaf=step(.203,r)*step(r,1.018)*(1.-smoothstep(cusp-.011,cusp+.011,edge));
 gel=mix(gel*.57,mix(gel,vec3(.92,.783,.463),.075)*1.11,leaf);
 if(r<.173){gel=vec3(.99,.57,.134)*(1.+.17*cos(a*8.));}
 if(r>1.245){gel=mix(gel,vec3(.72,.58,.33),.54);}
 vec3 c=gel*(.68+.50*ripple+.22*fold+.49*flow);
 float thread=pow(max(0.,1.-abs(sin(p.x*30.+13.*flow+6.*ripple))),12.);
 c+=vec3(.12,.091,.052)*thread;
 return max(c,vec3(0.));
}
void main(){
 vec3 p=vP,N=normalize(vN),V=normalize(cameraPosition-p);float k=vK;
 vec2 local=vec2(p.x,p.y-2.51);vec3 c;
 float intensity=.34+1.20*clamp(uDesign.z,0.,1.),sun=uDesign.y*.01745329;
 if(k>1.5 && k<2.5){
   if(vI<-.5){c=vec3(.055,.174,.245)*(.52+.96*fbV(p.xy*8.));}
   else{
    int s=int(vI+.1);c=glazing(local,s)*intensity;
    float r=length(local);float mark=abs(float(s)-uDesign.x)<.1?1.:0.;
    float bevel=(1.-smoothstep(.00,.040,wireV(local)))*.22;
    c+=vec3(.17,.14,.093)*bevel;
    c+=vec3(.48,.375,.187)*mark*(1.-smoothstep(.003,.022,abs(r-1.276)));
    float spark=pow(max(0.,sin(p.y*127.+4.*sin(p.x*37.))),22.)*smoothstep(.65,.92,nV(p.xy*33.));
    c+=vec3(.22,.18,.14)*spark;
   }
 }else if(k>2.5&&k<3.5){
   vec2 tile=p.xz*vec2(1.07,1.64);tile.x+=.5*mod(floor(tile.y),2.);
   vec2 edge=min(fract(tile),1.-fract(tile));
   float joint=1.-smoothstep(.0,.035,min(edge.x,edge.y));
   float stoneTone=.21+.10*hV(floor(tile))+.13*fbV(p.xz*6.);
   c=vec3(.86,.79,.71)*stoneTone*(1.-.57*joint)*.48;
   float depth=.351+.059*cos(sun);
   float height=(p.z-.08)/depth;
   vec2 spot=vec2(p.x-height*.58*sin(sun),height-2.51);
   float radius=length(spot);
   vec2 drift=vec2(nV(p.xz*vec2(4.,6.))-.5,nV(p.xz*vec2(5.,3.)+8.)-.5);
   spot+=.055*drift;
   float sectorPos=mod(atan(spot.x,spot.y)*1.909859+12.5,12.);
   int s=int(floor(sectorPos)),prev=int(mod(float(s)+11.,12.)),next=int(mod(float(s)+1.,12.));
   float frac=fract(sectorPos);
   vec3 ca=mix(gelV(inkIndex(prev)),gelV(inkIndex(s)),smoothstep(-.13,.13,frac));
   ca=mix(ca,gelV(inkIndex(next)),smoothstep(.86,1.14,frac));
   ca=mix(ca,vec3(.93,.58,.21),.55*(1.-smoothstep(.07,.28,radius)));
   float trans=1.-smoothstep(1.13,1.46,radius);
   float wireShade=.71+.29*smoothstep(.0,.095,wireV(spot));
   float fleck=fbV(p.xz*vec2(13.,30.)),stonePatch=.40+.70*fleck;
   c+=ca*trans*wireShade*stonePatch*intensity*(1.-.45*joint)*(.83+.23*sin(spot.y*4.));
   c+=ca*(1.-smoothstep(.96,1.82,radius))*.084*intensity;
   c*=.82+.19*smoothstep(.03,.49,p.z);
 }else if(k>.5&&k<1.5 || k>3.5&&k<4.5){
   float gilt=step(3.5,k);
   vec3 base=mix(vec3(.076,.095,.103),vec3(.331,.215,.095),gilt);
   float edge=max(0.,dot(N,normalize(vec3(-.48,.71,.64))));
   float glint=pow(max(0.,dot(normalize(V+normalize(vec3(-.4,.57,.72))),N)),18.);
   c=base*(.42+.64*edge)+vec3(.65,.57,.41)*glint*(.45+.55*uDesign.w);
 }else{
   vec2 surf=p.xy+.34*p.zy;vec2 brick=surf*vec2(1.15,2.86);
   brick.x+=.5*mod(floor(brick.y),2.);
   vec2 edge=min(fract(brick),1.-fract(brick));float joint=1.-smoothstep(.01,.047,min(edge.x,edge.y));
   float tex=fbV(surf*3.1);
   float vein=fbV(vec2(surf.x*2.3+.65*tex,surf.y*7.3));
   float age=.77+.20*vein+.025*nV(surf*48.);
   vec3 limestone=mix(vec3(.130,.139,.150),vec3(.305,.272,.227),tex)*age;
   if(k>4.5&&k<5.5)limestone*=1.28;
   if(k>5.5)limestone*=.21;
   float front=p.z<.055?1.:.18;
   limestone*=1.-joint*.29*front;
   float nv=dot(N,normalize(vec3(-.38,.65,.65)));float shadeLight=.28+.66*max(.04,nv);
   if(front>.8)shadeLight=.77;
   float global=.59+.34*exp(-abs(p.x)*.50)+.043*p.y;
   float radius=length(local);
   // The projecting archivolts, columns and sill cast longer shadows on their right returns.
   float archShadow=exp(-abs(length(local+vec2(-.042,.060))-1.59)*13.);
   float pillarShadow=exp(-abs(abs(p.x-.066)-2.10)*11.)*step(p.y,2.81);
   float sillShadow=exp(-abs(p.y-.095)*19.);
   float occlusion=1.-front*(.48*archShadow+.32*pillarShadow+.19*sillShadow);
   c=limestone*shadeLight*global*max(.29,occlusion);
   float bounce=exp(-abs(radius-1.38)*5.0);
   c+=gelV(inkIndex(sectorV(local)))*bounce*.039*intensity;
   c+=vec3(.019,.014,.009)*max(.0,nv);

 }
 result=vec4(finish(max(c,vec3(0.)),vDepth),1.);
}`;function le(e){const t=new ne;se(t),ae(t);const o=new Float32Array(t.positions),s=new E({attributes:{position:{data:o},normal:{data:J(o)},kind:{data:new Float32Array(t.kinds),size:1},sector:{data:new Float32Array(t.sectors),size:1}}}),n={value:[0,1,2,3]},a={value:[4,0,1,2]},r={value:[3,4,0,1]},i={value:[0,15,.75,0]},l=new O(s,U({vertex:re,fragment:ie,uniforms:{...e.uniforms,uG0:n,uG1:a,uG2:r,uDesign:i},cull:"none"}));return l.name="Rose window, lead cames and the stone floor its coloured light falls on",{root:l,camera:ee,volume:X(),particles:{position:[0,1.9,.85],spread:[1.6,1.1,.58],velocity:[.035,-.018,.019],velocitySpread:[.025,.025,.014]},lighting:{background:"#34312d"},lens:{exposure:1.01,bloom:.18,threshold:1.05},update(c){const p=c.panes;p?.length===12&&(n.value=p.slice(0,4),a.value=p.slice(4,8),r.value=p.slice(8,12)),i.value=[c.selected??0,c.sun??0,c.brightness??.75,c.soldered?1:0]},dispose(){s.dispose()}}}const P=[{value:0,label:"Cobalt",color:"#4768ca"},{value:1,label:"Ruby",color:"#ce3955"},{value:2,label:"Amber",color:"#f1b545"},{value:3,label:"Turquoise",color:"#34b6ac"},{value:4,label:"Lilac",color:"#b082d6"}],y=[{value:0,label:"Rose",panes:[1,2,0,4,1,3,1,2,0,4,1,3]},{value:1,label:"Coast",panes:[0,3,4,0,2,3,0,3,4,0,2,3]},{value:2,label:"Sunset",panes:[2,1,4,2,1,0,2,1,4,2,1,0]}],ce=y.map(({value:e,label:t})=>({value:e,label:t}));function R(){return{panes:[...y[0].panes],selected:0,sun:-22,brightness:.84,soldered:!1,history:[]}}function M(e,t,o,s){return Number.isFinite(e)?Math.min(o,Math.max(t,Math.round(e))):s}function T(e){return Array.isArray(e)&&e.length===12&&e.every(t=>Number.isInteger(t)&&t>=0&&t<P.length)}function A(e,t){return e.every((o,s)=>o===t[s])}function pe(e){return!e||!T(e.panes)?R():{panes:[...e.panes],selected:M(e.selected,0,11,0),sun:M(e.sun,-65,65,-22),brightness:Number.isFinite(e.brightness)?Math.max(0,Math.min(1,e.brightness)):.84,soldered:e.soldered===!0,history:Array.isArray(e.history)?e.history.filter(T).slice(-12).map(t=>[...t]):[]}}function _(e,t){return A(e.panes,t)?e:{...e,panes:t,history:[...e.history.slice(-11),e.panes]}}function fe(e,t,o){if(t==="sun")return{...e,sun:M(o,-65,65,e.sun)};if(t==="brightness")return{...e,brightness:M(o,0,100,e.brightness*100)/100};if(t==="open"&&e.soldered)return{...e,soldered:!1};if(e.soldered)return e;if(t==="selected")return{...e,selected:M(o,1,12,e.selected+1)-1};if(t==="color"){const s=M(o,0,P.length-1,e.panes[e.selected]);return _(e,e.panes.map((n,a)=>a===e.selected?s:n))}return t==="design"&&Number.isInteger(o)&&o>=0&&o<y.length?_(e,[...y[o].panes]):t==="undo"&&e.history.length?{...e,panes:e.history.at(-1),history:e.history.slice(0,-1)}:t==="solder"?{...e,soldered:!0}:e}function C(e){return String(e+1).padStart(2,"0")}function ue(e){return(e>0?"+":"")+e+"°"}const k=e=>({layers:[{freq:e,time:.23,attack:.003,release:.22,volume:.115},{freq:e*2.69,time:.12,attack:.001,release:.115,volume:.055},{freq:e*4.03,time:.08,release:.08,volume:.03}]}),de=[k(471),k(558),k(628),k(704),k(836)],he={layers:[{wave:"noise",filter:[1900,3600],highpass:900,seed:506,time:.38,attack:.08,release:.15,volume:.1},{freq:531,time:.52,at:.24,attack:.003,release:.51,volume:.1},{freq:796,time:.62,at:.28,attack:.003,release:.6,volume:.07}]},ve={id:"stained-glass",title:"Stained Glass",type:"Coloured glass workshop",theme:"night",accent:"#d5b26e",intro:"Touch the panes of the rose window and choose their colours. Turn the sun and the coloured light moves across the stone floor.",panel:"Glass and light",exportLabel:"Save the window as PNG",sceneLabel:"A rose window and the stone floor its coloured light falls on",initial:R,restore:pe,save:e=>e,apply:fe,view(e){return{panes:e.panes,selected:e.selected,sun:e.sun,brightness:e.brightness,soldered:e.soldered}},pointer(e,t){if(e.soldered||t.phase!=="down"||!t.ray)return e;const o=oe(t.ray);return Number.isInteger(o)&&o>=0&&o<12?{...e,selected:o}:e},controls(e){const t=e.soldered;return[{key:"design",label:"Starting design",value:y.findIndex(o=>A(o.panes,e.panes)),options:ce,disabled:t},{key:"selected",kind:"range",label:"Selected pane",min:1,max:12,value:e.selected+1,display:C(e.selected)+" / 12",disabled:t},{key:"color",label:"Glass colour",value:e.panes[e.selected],options:P,disabled:t},{key:"sun",kind:"range",label:"Sun angle",min:-65,max:65,value:e.sun,display:ue(e.sun)},{key:"brightness",kind:"range",label:"Light strength",min:0,max:100,value:Math.round(e.brightness*100),display:Math.round(e.brightness*100)+"%"}]},actions(e){return e.soldered?[{key:"open",label:"Open the leads again",primary:!0}]:[{key:"solder",label:"Solder the joints",primary:!0},{key:"undo",label:"Undo the colour",disabled:!e.history.length}]},metrics(e){return[{label:"Design",value:y.find(t=>A(t.panes,e.panes))?.label||"Your own design"},{label:"Colours",value:String(new Set(e.panes).size)},{label:"Joints",value:e.soldered?"Soldered":"Open"}]},status(e){return e.soldered?"The window is finished. Change the sun angle to move the light.":"Pane "+C(e.selected)+" · "+P[e.panes[e.selected]].label+". Touch another pane of the window."},tone(e,t,o){return t===o?null:e==="solder"?he:e==="color"||e==="design"||e==="undo"?de[t.panes[t.selected]]:null}};function Ie({children:e}={}){return $(()=>H({work:ve,sculpt:le}),"Experience")}export{Ie as Experience,Ie as default};
