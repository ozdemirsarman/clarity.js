import{a as F}from"./Scene-DoSXU_Wf.js";import{S as A}from"./Studio-Wil_NUVS.js";import"./Screen-3J90HBNo.js";import"./exhibits-CBQ6lAdf.js";import"./Space-rUtInjue.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";import"./audio-C4-km5kM.js";function L(e,t,o=1.6,r=[]){const a=Math.min(o,2.15),i=Math.min(o*.426,.87),c=(e-.5)*a/(2*i)+.5,n=(t-.5)/.8+.5;return c<0||c>1||n<0||n>1?null:(r[0]=c,r[1]=n,r)}const X=`
in vec2 vUv;out vec4 ink;
uniform vec2 uResolution,uFx;uniform vec4 uA,uB,uC;uniform float uTime;uniform sampler2D tField;

float hashM(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
float noiseM(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashM(i),hashM(i+vec2(1,0)),f.x),mix(hashM(i+vec2(0,1)),hashM(i+1.),f.x),f.y);}
float fbmM(vec2 p){return noiseM(p)*.56+noiseM(p*2.13+7.)*.28+noiseM(p*4.41-13.)*.16;}
float aaM(float d){float w=max(.00036,.66*fwidth(d));return 1.-smoothstep(-w,w,d);}
float boxM(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float segM(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;return aaM(length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-w);}
vec3 dyeM(int c){
 if(c==0)return vec3(.065,.155,.250);
 if(c==1)return vec3(.055,.455,.435);
 if(c==2)return vec3(.740,.240,.191);
 if(c==3)return vec3(.785,.562,.238);
 if(c==4)return vec3(.883,.806,.643);
 return vec3(.369,.195,.317);
}
vec4 readM(int i){return texelFetch(tField,ivec2(i%32,i/32),0);}
vec3 marbling(vec2 coordinate,float metric,float pixel,float printed){
 vec2 size=vec2(metric,1.);
 vec2 p=coordinate*size;
 float density=fbmM(p*19.);
 vec2 water=vec2(noiseM(p*vec2(91.,38.)),noiseM(p*vec2(48.,83.)+16.))-.5;
 p+=water*.0019*(1.-printed);
 vec3 base=vec3(.831,.782,.625)*(.96+.077*density);
 vec3 color=base;
 int count=int(uA.x+.5);
 for(int n=0;n<72;n++){
   int i=count-1-n;if(i<0)break;
   vec4 a=readM(2*i),b=readM(2*i+1);
   vec2 center=a.yz*size;float r=max(a.w,.0015);int type=int(a.x+.5);
   if(type==1){
     // Inverse area-preserving radial map for a drop expanding at the surface.
     vec2 d=p-center;float radius=max(.00001,length(d));vec2 axis=d/radius;
     float seed=float(i)*1.293+uB.y*.023;
     float scallop=sin(axis.x*7.3+axis.y*3.9+seed)*.030+sin(axis.y*13.-axis.x*9.+seed*2.)*.017;
     float edge=r*(1.+scallop)+.0014*sin(p.x*285.+p.y*173.+seed);
     float t=radius/max(.001,edge);
     if(t<1.){
       int pigment=int(b.x+.5);vec3 solid=dyeM(pigment);
       float grain=fbmM(p*54.+seed),cloud=fbmM((p-center)*vec2(14.,21.)+vec2(seed,5.));
       // Settled pigment concentrates at the meniscus, with uneven pale filaments
       // just behind it. Later stylus and comb passes warp these strata together.
       vec2 sw=d/max(.002,r);
       float strata=t+.066*sin(sw.y*6.2+sw.x*3.7+seed)*(.4+.6*t)+.041*sin(sw.x*10.-sw.y*3.+seed);
       float feather=.006+.009*grain;
       float thread=exp(-abs(strata-(.836+.043*sin(seed)))/feather);
       float twin=exp(-abs(strata-(.877+.043*sin(seed)))/(.004+feather*.38));
       float inner=exp(-abs(strata-.658)/(.012+.007*grain))*smoothstep(.61,.91,cloud);
       float edgeLine=smoothstep(.951,.984,t);
       float darkLine=exp(-abs(t-.931)/(.010+.004*grain));
       color=solid*(.83+.23*cloud+.105*grain);
       color=mix(color,base, (.15+.30*cloud)*thread+.22*twin+.18*inner);
       color=mix(color,solid*.53,darkLine*.63+edgeLine*.21);
       color=mix(color,base*.92,edgeLine*.45);
       break;
     }
     p=center+d*sqrt(max(.00001,1.-edge*edge/(radius*radius)));
   } else {
     // Reconstruct the path before the tool pass. Each tine has its own
     // smooth lateral falloff and advects previously laid drops along the drag.
     vec2 stroke=b.yz*size;float span=length(stroke);
     if(span>.0001){
       vec2 axis=stroke/span,normal=vec2(-axis.y,axis.x);vec2 v=p-center;
       float x=dot(v,axis),y=dot(v,normal);
       float width=type==3?max(r*.52,.021):max(r*.91,.024);
       float longitudinal=smoothstep(-width*2.9,width*1.4,x)*(1.-smoothstep(span-width*.28,span+width*2.4,x));
       float crossFlow=exp(-abs(y)/width*1.4);
       float side=y;
       if(type==3){
         float spacing=clamp(b.w,.025,.26);
         side=(fract(y/spacing+.5)-.5)*spacing;
         float teeth=exp(-abs(side)/(spacing*.205));
         crossFlow=teeth*exp(-max(0.,abs(y)-max(.31,r*2.4))/.19);
       }
       float travel=span*(type==3?.63:.74)*crossFlow*longitudinal;
       p-=axis*travel;
       p-=normal*sign(side)*width*.19*crossFlow*longitudinal*sin(clamp(x/span,0.,1.)*6.283);
     }
   }
 }
 float dust=hashM(floor(coordinate*size/pixel));
 float fiber=noiseM(coordinate*vec2(510.*metric,132.))*.53+noiseM(coordinate*vec2(204.*metric,407.))*.47;
 float glint=uFx.x*(1.-printed)*.027*pow(.5+.5*sin(coordinate.y*71.+coordinate.x*24.+density*12.+sin(uTime*.18)*.37),7.);
 color=color*(.976+.047*dust)+glint*vec3(.65,.87,.88);
 vec3 cellulose=vec3(.929,.865,.702);
 vec3 dry=mix(color,cellulose,.081+.103*fiber+.029*dust);
 dry+=(fiber-.5)*.066;
 return mix(color,dry,printed);
}
vec3 timberM(vec2 p){
 float swirl=.013*sin(p.x*8.4)+.008*sin(p.x*21.+p.y*8.)+.010*noiseM(p*13.);
 float grain=noiseM(vec2(p.x*15.,(p.y+swirl)*315.));
 float layers=fbmM(vec2(p.x*3.8,(p.y+.018*sin(p.x*5.))*46.));
 float fine=sin((p.y+swirl+layers*.007)*735.);
 vec3 c=mix(vec3(.118,.073,.051),vec3(.343,.213,.123),.54*layers+.38*grain+.08*fine);
 float join=abs(fract((p.y+.079)/.186+.5)-.5)*.186;
 c*=.72+.28*smoothstep(.0007,.004,join);
 return c;
}
vec3 implementM(vec3 c,vec2 p,vec2 a,vec2 b,float w,int brush){
 vec2 h=b-a;float u=dot(p-a,h)/dot(h,h);
 float perpendicular=((p.x-a.x)*h.y-(p.y-a.y)*h.x)/length(h);
 float d=abs(perpendicular),u1=clamp(u,0.,1.);
 float radius=w*(.72+.28*sin(u1*2.));
 if(brush==1)radius*=mix(.27,1.,smoothstep(0.,.094,u1))*(1.-.83*smoothstep(.83,1.,u1));
 else radius*=mix(.07,1.,smoothstep(.08,.22,u1));
 float m=aaM(max(d-radius,max(-u,u-1.)*length(h)));
 float shaft=clamp(.82-.60*perpendicular/max(radius,.001),0.,1.35);
 vec3 rod=vec3(.50,.285,.116)*shaft;
 float ferrule=1.-smoothstep(.144,.151,u1);
 if(brush==1){
  rod=mix(rod,vec3(.47,.42,.32)*shaft,ferrule);
  float hairs=smoothstep(.004,.052,u1)*(1.-smoothstep(.079,.094,u1));
  rod=mix(rod,vec3(.16,.086,.054)*(.76+.24*sin(perpendicular*5100.)),hairs);
 }else{
  rod=mix(rod,vec3(.68,.61,.45)*shaft,1.-smoothstep(.23,.24,u1));
  rod=mix(rod,vec3(.69,.42,.18)*shaft,step(.24,u1)*(1.-step(.29,u1)));
 }
 c*=1.-.33*segM(p-vec2(.003,-.005),a,b,w*.93);
 return mix(c,rod,m);
}
void main(){
 float aspect=uResolution.x/max(1.,uResolution.y),display=min(aspect,2.15);
 vec2 p=(vUv-.5)*vec2(display,1.);float halfX=min(aspect*.426,.87);
 vec2 halfSize=vec2(halfX,.4),uv=p/(halfSize*2.)+.5;
 float pixel=1./max(120.,uResolution.y);
 float paper=step(.5,uA.z);float d=boxM(p,halfSize,.010);
 float shadow=1.-smoothstep(.017,.060,boxM(p-vec2(.011,-.018),halfSize+.018,.022));
 float panel=fbmM(vec2(p.x*4.+2.,p.y*7.));
 vec3 c=timberM(p)*(.87+.32*panel)*(1.-shadow*.71);
 float rim=aaM(d-.024);float s=clamp(d/.024,0.,1.);
 float brushed=noiseM(p*vec2(890.,336.));
 vec3 metal=mix(vec3(.189,.122,.075),vec3(.581,.424,.236),(.45+.55*sin(s*10.-1.))*(.83+.17*brushed));
 metal+=vec3(.24,.2,.11)*exp(-abs(s-.80)*23.)+vec3(.14,.12,.075)*exp(-abs(s-.23)*48.);
 metal*=.84+.18*noiseM(p*65.);c=mix(c,metal,rim*(1.-paper));
 vec2 corner=abs(p)-(halfSize+vec2(.006,.006));
 float screw=length(corner);float screws=aaM(screw-.0042);
 c=mix(c,vec3(.66,.49,.28)*(.75+.25*sign(corner.y)),screws*(1.-paper));
 c*=1.-.62*segM(corner,vec2(-.0022,-.0013),vec2(.0022,.0013),.00054)*(1.-paper);
 float sheetEdge=(noiseM(p*vec2(144.,327.))-.5)*.0023;
 float sheet=aaM(boxM(p-vec2(.001,.0008),halfSize+.015,.004)+sheetEdge);
 vec3 cotton=vec3(.886,.817,.676)*(.93+.073*brushed);
 c=mix(c,cotton,sheet*paper);
 if(d<.001){
  vec3 paint=marbling(uv,halfX/.4,pixel/.8,paper);
  float bank=exp(-max(0.,-d)*166.);
  paint*=1.-.29*bank*(1.-paper);
  paint+=vec3(.18,.20,.15)*exp(-abs(d+.0027)*580.)*(1.-paper);
  float wetReflection=.018*exp(-abs(uv.x*.58+uv.y-.92)*5.);
  paint+=vec3(.74,.87,.85)*wetReflection*(1.-paper)*uFx.x;
  c=mix(c,paint,aaM(d));
 }
 if(uC.w>.5 && paper<.5){
   vec2 pointer=(uC.xy-.5)*(2.*halfSize);
   vec2 delta=p-pointer;float circle=length(delta),angle=uC.z;
   vec2 dir=vec2(cos(angle),sin(angle));
   float guide=aaM(abs(circle-.012)-.00085)+segM(delta,dir*.015,dir*.030,.001);
   c=mix(c,vec3(.99,.935,.724),clamp(guide,0.,1.));
 }
 // Horsehair pigment brush and steel stylus lie on either side of the basin.
 c=implementM(c,p,vec2(-halfX-.045,-.335),vec2(-halfX-.072,.280),.0083,1);
 c=implementM(c,p,vec2(halfX+.036,.344),vec2(halfX+.074,-.305),.0068,0);
 float vignette=dot(vUv-.5,vUv-.5);c*=1.-.21*vignette;
 ink=vec4(clamp(c,0.,1.),1.);
}
`,f=72,C=[{value:0,label:"Navy",color:"#1d4451"},{value:1,label:"Turquoise",color:"#438f8a"},{value:2,label:"Coral",color:"#d0735e"},{value:3,label:"Gold",color:"#c4a256"},{value:4,label:"Cream",color:"#edddbb"},{value:5,label:"Plum",color:"#84506a"}],y=[{value:1,label:"Dropper"},{value:2,label:"Awl"},{value:3,label:"Comb"}],N=[{value:0,label:"Right"},{value:1,label:"Up"},{value:2,label:"Left"},{value:3,label:"Down"}],D=[1,0,-1,0],P=[0,1,0,-1],T={tool:1,color:2,width:9,x:50,y:50,direction:0,cursor:!1,seed:7,paper:!1},m=(e,t,o)=>Math.max(t,Math.min(o,e));function p(e,t,o,r){return Number.isFinite(e)?m(Math.round(e),t,o):r}function b(){const e=new Float32Array(4096),t=Array.from({length:2},()=>({a:[0,0,0,0],b:[0,0,0,0],c:[0,0,0,0],field:e,revision:0}));return{field:e,pictures:t,frames:[{},{}],marks:[],count:0,xy:[0,0],drag:{active:!1}}}function u(e,t,o,r,a,i,c,n,v){if(e.count>=f)return-1;const d=e.count++,l=d*8,s=e.field;return s[l]=t,s[l+1]=o,s[l+2]=r,s[l+3]=a,s[l+4]=i,s[l+5]=c,s[l+6]=n,s[l+7]=v,d}function R(e){const t=[[.1,.24,.25,0],[.29,.73,.31,1],[.6,.25,.32,0],[.85,.74,.31,1],[.93,.22,.24,3],[.06,.71,.21,3],[.27,.27,.2,2],[.52,.75,.25,3],[.74,.46,.23,2],[.13,.49,.19,1],[.39,.55,.19,0],[.69,.83,.19,0],[.91,.43,.17,0],[.27,.27,.145,4],[.27,.27,.105,0],[.27,.27,.063,2],[.52,.75,.14,4],[.52,.75,.092,1],[.52,.75,.052,2],[.74,.46,.14,3],[.74,.46,.093,0],[.74,.46,.055,4],[.11,.49,.11,4],[.11,.49,.065,2],[.88,.2,.092,1],[.39,.55,.083,3]];e.marks.push(0);for(const[o,r,a,i]of t)u(e,1,o,r,a,i,0,0,0);u(e,3,.04,.38,.16,0,.81,.19,.075),u(e,3,.95,.74,.15,0,-.76,-.12,.075),u(e,2,.37,.19,.13,0,.05,.51,.08),u(e,2,.72,.78,.14,0,-.06,-.49,.08)}function M(){const e=b();return R(e),{...T,doc:e,revision:0,previous:null}}function k(e){return{ops:Array.from(e.field.subarray(0,e.count*8)),marks:[...e.marks]}}function x(e){if(!e||!Array.isArray(e.ops)||e.ops.length%8||e.ops.length>f*8)return null;const t=b();for(let o=0;o<e.ops.length;o+=8){const r=e.ops.slice(o,o+8);if(!r.every(Number.isFinite)||!Number.isInteger(r[0])||r[0]<1||r[0]>3||r[1]<0||r[1]>1||r[2]<0||r[2]>1||r[3]<=0||r[3]>.5||!Number.isInteger(r[4])||r[4]<0||r[4]>5||Math.abs(r[5])>1||Math.abs(r[6])>1||r[7]<0||r[7]>.5)return null;u(t,...r)}return t.count&&(t.marks=Array.isArray(e.marks)?e.marks.filter((o,r,a)=>Number.isInteger(o)&&o>=0&&o<t.count&&(r===0||o>a[r-1])):[],t.marks[0]!==0&&t.marks.unshift(0)),t}function q(e){const{tool:t,color:o,width:r,x:a,y:i,direction:c,seed:n,paper:v,previous:d}=e;return{tool:t,color:o,width:r,x:a,y:i,direction:c,seed:n,paper:v,previous:d,drawing:k(e.doc)}}function E(e){const t=x(e?.drawing);return t?{doc:t,revision:0,seed:p(e.seed,0,1e4,7),paper:t.count>0&&e.paper===!0,cursor:!1,previous:x(e.previous?.drawing)?e.previous:null,tool:p(e.tool,1,3,1),color:p(e.color,0,5,2),width:p(e.width,3,18,9),x:p(e.x,5,95,50),y:p(e.y,5,95,50),direction:p(e.direction,0,3,0)}:M()}function h(e){const t=e.doc.frames[e===e.doc.frames[0]?1:0];return Object.assign(t,e),t.revision=e.revision+1,t}function z(e,t,o){const r=e.doc,a=r.drag;return r.count>=f||(a.active=!0,a.start=r.count,a.segment=-1,a.x=t,a.y=o,a.lastX=t,a.lastY=o,e.tool!==1)?!1:(r.marks.push(r.count),u(r,1,t,o,e.width/100,e.color,0,0,0),!0)}function S(e,t,o,r){const a=e.doc,i=a.drag;if(!i.active||e.tool===1)return!1;const c=t-i.x,n=o-i.y,v=Math.hypot(c,n);if(v<.012||!r&&Math.hypot(t-i.lastX,o-i.lastY)<.008)return!1;if(i.segment<0){if(a.count>=f)return!1;a.count===i.start&&a.marks.push(a.count),i.segment=u(a,e.tool,i.x,i.y,e.width/100,e.color,c,n,.035+e.width*.0035)}else{const d=i.segment*8;a.field[d+5]=c,a.field[d+6]=n}return i.lastX=t,i.lastY=o,v>.21&&(i.x=t,i.y=o,i.segment=-1),!0}function U(e,t){if(e.paper)return e;const o=e.doc,r=o.drag;if(t.phase==="cancel")return r.active&&o.count>r.start?(o.count=r.start,o.marks.pop(),r.active=!1,h(e)):(r.active=!1,e);const a=L(t.x,t.y,t.aspect,o.xy);if(t.phase==="down"){if(!a||!z(e,a[0],a[1])&&!e.cursor)return e;const n=h(e);return n.cursor=!1,n}if(!r.active)return e;const i=a&&S(e,a[0],a[1],t.phase==="up");return t.phase==="up"&&(r.active=!1),i?h(e):e}function j(e){const t=e.x/100,o=e.y/100,r=z(e,t,o)||S(e,m(t+D[e.direction]*.36,0,1),m(o+P[e.direction]*.36,0,1),!0);if(e.doc.drag.active=!1,!r)return e;const a=h(e);return a.cursor=!0,a}const g={tool:[1,3],color:[0,5],width:[3,18],x:[5,95],y:[5,95],direction:[0,3]};function I(e,t,o){if(t==="new")return e.doc.count?{...e,doc:b(),previous:{drawing:k(e.doc),paper:e.paper,seed:e.seed},seed:(e.seed+1)%10001,revision:e.revision+1,cursor:!1,paper:!1}:e;if(t==="reopen"&&e.paper)return{...e,paper:!1,revision:e.revision+1};if(e.paper)return e;if(t==="stamp")return j(e);if(Object.hasOwn(g,t)&&Number.isFinite(o)){const[r,a]=g[t];return{...e,[t]:p(o,r,a,e[t]),revision:e.revision+1,cursor:t==="x"||t==="y"||t==="direction"||e.cursor}}if(t==="transfer"&&e.doc.count)return{...e,paper:!0,cursor:!1,revision:e.revision+1};if(t==="undo"){if(e.doc.marks.length)return e.doc.count=e.doc.marks.pop(),e.doc.drag.active=!1,h(e);if(e.previous){const r=x(e.previous.drawing);if(r)return{...e,doc:r,paper:e.previous.paper,seed:e.previous.seed,previous:null,revision:e.revision+1}}}return e}const w=[{layers:[{freq:[610,326],time:.17,attack:.005,release:.16,volume:.085},{wave:"noise",seed:29,filter:[860,430],time:.09,release:.09,volume:.037}]},{layers:[{wave:"noise",seed:62,filter:[690,1300],time:.19,attack:.04,release:.12,volume:.055}]},{layers:[{wave:"noise",seed:87,filter:[390,1590],time:.4,attack:.09,release:.2,volume:.075}]}],Y={id:"ebru",title:"Ebru",type:"Paper and water",theme:"paper",accent:"#427d79",intro:"Drop paint into the tray. Draw a single line with the awl, or walk the colours together with the comb. Lay the paper on the pattern to keep your print.",panel:"Marbling tray",sceneLabel:"A marbling tray of colours and a sheet of handmade paper",exportLabel:"Save the picture as PNG",initial:M,save:q,restore:E,apply:I,pointer:U,controls(e){if(e.paper)return[];const t=[{key:"tool",label:"Tool",value:e.tool,options:y},{key:"color",label:"Paint",value:e.color,options:C,disabled:e.tool!==1},{key:"width",kind:"range",label:"Tip radius",value:e.width,min:3,max:18,display:e.width+"%"},{key:"x",kind:"range",label:"Cursor across",value:e.x,min:5,max:95,display:e.x+"%"},{key:"y",kind:"range",label:"Cursor up and down",value:e.y,min:5,max:95,display:e.y+"%"}];return e.tool!==1&&t.push({key:"direction",label:"Stroke direction",value:e.direction,options:N}),t},actions(e){return e.paper?[{key:"new",label:"Start a new tray",primary:!0},{key:"reopen",label:"Edit in the tray"}]:[{key:"stamp",label:e.tool===1?"Drop at the cursor":e.tool===2?"Draw the awl from the cursor":"Comb from the cursor",primary:!0,disabled:e.doc.count>=f},{key:"undo",label:!e.doc.count&&e.previous?"Bring back the last tray":"Undo the last move",disabled:!e.doc.marks.length&&!e.previous},{key:"transfer",label:"Lay the paper",disabled:!e.doc.count},{key:"new",label:"Start a new tray",disabled:!e.doc.count}]},metrics(e){return[{label:"Surface",value:e.paper?"Paper":"Water"},{label:"Paint and strokes",value:e.doc.count+" / "+f},{label:"Tool",value:e.paper?"Print":y[e.tool-1].label}]},status(e){return e.paper?"The print is ready. Save the picture, or go back to the tray and keep working.":e.doc.count>=f?"The tray is full. Lay the paper, or undo the last move.":e.tool===1?"Touch the water to drop the paint. With the keyboard, place the cursor and drop there.":"Drag a line through the water. With the keyboard, choose where the cursor is and which way to draw."},view(e){const t=e.doc.pictures[e.revision%2];return t.a[0]=e.doc.count,t.a[1]=e.color,t.a[2]=Number(e.paper),t.a[3]=e.tool,t.b[0]=e.width/100,t.b[1]=e.seed,t.c[0]=e.x/100,t.c[1]=e.y/100,t.c[2]=e.direction*Math.PI/2,t.c[3]=Number(e.cursor),t.revision=e.revision,t.clock=e.paper?0:void 0,t},tone(e,t){return e==="transfer"?w[2]:e==="stamp"||e==="touch"?w[t.tool===1?0:1]:null}};function V({children:e}={}){return F(()=>A({work:Y,shader:X}),"Experience")}export{V as Experience,V as default};
