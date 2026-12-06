import{a as y}from"./Scene-DoSXU_Wf.js";import{S as k}from"./Studio-Wil_NUVS.js";import"./Screen-3J90HBNo.js";import"./exhibits-CBQ6lAdf.js";import"./Space-rUtInjue.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";import"./audio-C4-km5kM.js";const p=[{value:0,label:"Symmetric",camber:0,camberPosition:.4,thickness:.12,zeroLift:0,stall:13,slope:.097,baseDrag:.011},{value:1,label:"Cambered",camber:.04,camberPosition:.4,thickness:.12,zeroLift:-3,stall:16,slope:.095,baseDrag:.013},{value:2,label:"Thick",camber:0,camberPosition:.4,thickness:.2,zeroLift:0,stall:15,slope:.091,baseDrag:.019}],w=1.225,A=[{value:0,label:"Smoke"},{value:1,label:"Pressure"}],f={profile:1,angle:6,speed:18,mode:0};function d(e,t,a){return Math.min(a,Math.max(t,e))}function s(e,t,a,o){return Number.isFinite(e)?d(Math.round(e),a,o):f[t]}function r(e){return{profile:s(e?.profile,"profile",0,2),angle:s(e?.angle,"angle",-15,24),speed:s(e?.speed,"speed",5,40),mode:s(e?.mode,"mode",0,1)}}function x(e){return e&&Object.keys(f).every(t=>Number.isFinite(e[t]))?r(e):null}function W(){return{...f,A:null,B:null}}function q(e){return{...r(e),A:x(e?.A),B:x(e?.B)}}function c(e){const t=p[e.profile],a=e.angle-t.zeroLift,o=Math.abs(a),l=o-t.stall,b=l<=0?t.slope*o:t.slope*t.stall*(.62+.38*Math.exp(-l/4.5)),i=Math.sign(a)*b,m=d((l+2)/9,0,1),v=t.baseDrag+.033*i*i+.29*m*m;return{cl:i,cd:v,separation:m,stalled:l>0,ratio:i/v,q:.5*w*e.speed*e.speed}}function B(e,t,a){return Object.hasOwn(f,t)&&Number.isFinite(a)?{...e,...r({...e,[t]:a})}:t==="A"||t==="B"?{...e,[t]:r(e)}:t==="recallA"&&e.A?{...e,...e.A}:t==="recallB"&&e.B?{...e,...e.B}:t==="clear"&&(e.A||e.B)?{...e,A:null,B:null}:e}function n(e,t){return e.toFixed(t)}function u(e,t=0){const a=Number(e.toFixed(t));return(a>0?"+":"")+n(a,t)}function h(e,t){return{label:e+" · "+p[t.profile].label,value:u(t.angle)+"° · "+t.speed+" m/s · CL "+n(c(t).cl,2)}}function F(e){const{stalled:t,separation:a}=c(e),o=t?"Stall · The flow leaves the wing.":a>0?"Near the critical angle · The wake is widening.":"Attached flow · The air follows the wing.",l=e.mode===1?o+" Ice blue is low pressure, coral is high.":o;return e.A&&e.B?l+" Go back to either measurement to compare settings A and B.":e.A||e.B?l+" Change a setting and record the other measurement.":l+" Record this as A, then change the angle of attack."}const g=[470,800,1280,1750].map((e,t)=>({layers:[{wave:"noise",seed:612+t,time:.45,attack:.08,release:.26,volume:.045+t*.014,filter:[e,e*1.15],highpass:140}]})),L={layers:[{freq:523,time:.09,attack:.005,release:.08,volume:.06},{freq:784,at:.08,time:.13,attack:.004,release:.12,volume:.05}]},S={id:"wind-tunnel",title:"Wind Tunnel",type:"Flow laboratory",theme:"night",accent:"#9cdace",intro:"Change the wing section, the angle of attack and the speed. In this qualitative model, take two measurements and compare lift and drag.",panel:"Test rig",sceneLabel:"Air flowing round a wing section, traced in smoke and pressure",initial:W,save:e=>e,restore:q,apply:B,status:F,controls:e=>[{key:"profile",label:"Wing section",value:e.profile,options:p},{key:"angle",kind:"range",label:"Angle of attack",min:-15,max:24,value:e.angle,display:u(e.angle)+"°"},{key:"speed",kind:"range",label:"Air speed",min:5,max:40,value:e.speed,display:e.speed+" m/s"},{key:"mode",label:"Flow view",value:e.mode,options:A}],actions(e){const t=[{key:"A",label:"Record measurement A",primary:!e.A},{key:"B",label:"Record measurement B",primary:!!e.A&&!e.B}];return e.A&&t.push({key:"recallA",label:"Back to settings A"}),e.B&&t.push({key:"recallB",label:"Back to settings B"}),(e.A||e.B)&&t.push({key:"clear",label:"Clear the measurements"}),t},metrics(e){const t=c(e),a=[{label:"Lift CL",value:n(t.cl,2)},{label:"Drag CD",value:n(t.cd,3)},{label:"Lift / drag",value:n(t.ratio,1)},{label:"Dynamic pressure · ρ 1.225 kg/m³",value:Math.round(t.q)+" Pa"}];return e.A&&a.push(h("A",e.A)),e.B&&a.push(h("B",e.B)),e.A&&e.B&&a.push({label:"ΔCL · B − A",value:u(c(e.B).cl-c(e.A).cl,2)}),a},view(e){const t=c(e);return{a:[e.profile,e.angle,e.speed,e.mode],b:[t.separation,t.cl,t.cd,e.A?1:0],c:[e.A?.angle??0,e.A?.profile??0,e.A?c(e.A).cl:0,e.B?1:0]}},tone(e,t,a){if(e==="A"||e==="B")return L;const o=l=>d(Math.floor((l-5)/9),0,3);return e==="speed"&&o(t.speed)!==o(a.speed)?g[o(t.speed)]:e==="angle"&&c(t).stalled&&!c(a).stalled?g[2]:null}},D=p.map((e,t)=>`if(id==${t}) return vec3(${Number(e.camber).toFixed(4)},${Number(e.thickness).toFixed(4)},${Number(e.camberPosition).toFixed(4)});`).join(`
`),M=`
in vec2 vUv;out vec4 ink;
uniform vec2 uResolution,uFx;uniform vec4 uA,uB,uC;uniform float uTime;
float hashW(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
float noiseW(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashW(i),hashW(i+vec2(1,0)),f.x),mix(hashW(i+vec2(0,1)),hashW(i+1.),f.x),f.y);}
float maskW(float d){float w=max(.00045,.63*fwidth(d));return 1.-smoothstep(-w,w,d);}
float rectW(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return maskW(length(max(q,0.))+min(max(q.x,q.y),0.)-r);}
float dotW(vec2 p,float r){return maskW(length(p)-r);}
float lnW(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;return maskW(length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-w);}
float rung(float x,float period,float w){return maskW(abs(fract(x/period+.5)-.5)*period-w);}
vec2 rotateW(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
vec3 section(int id){${D}return vec3(0.,.12,.4);}
vec2 skin(float x,vec3 spec){
 float u=clamp(x,0.,1.),p=spec.z;float a=spec.x/(p*p)*(2.*p*u-u*u);
 float b=spec.x/((1.-p)*(1.-p))*((1.-2.*p)+2.*p*u-u*u);
 float camber=u<p?a:b;
 float thick=5.*spec.y*(.2969*sqrt(u)-.1260*u-.3516*u*u+.2843*u*u*u-.1036*u*u*u*u);
 return vec2(camber,max(thick,0.));
}
float flowW(vec2 q,float slope,vec3 spec,float sep,float phase){
 float x=q.x,y=q.y;float base=slope*(x-.28);vec2 g=skin(x,spec);
 float signA=slope<-.016?-1.:1.;
 float lead=clamp(x,0.,1.);
 float wake=max(x-1.,0.);
 float upstream=min(x,0.);
 float baseFade=1.-exp(-abs(upstream)*5.-wake*3.0);
 float center=mix(g.x,base,baseFade);
 center-=signA*.105*min(abs(uB.y),1.8)*(1.-exp(-wake*3.))*exp(-wake*.8);
 float bubble=sep*.145*pow(max(0.,sin(clamp((x-.20)/1.28,0.,1.)*3.141593)),.83);
 float side=y>=center?1.:-1.;
 // Outside the boundary layer a streamline anticipates the leading edge. A
 // distance-dependent chordwise average removes the artificial kink that a
 // pointwise thickness offset would give all the upstream smoke filaments.
 float clearance=max(.0,abs(y-center)-g.y);
 float influence=.052+.35*(1.-exp(-clearance*5.));
 float smoothBody=(skin(x-influence,spec).y+2.*skin(x-influence*.37,spec).y+
                   2.*skin(x+influence*.37,spec).y+skin(x+influence,spec).y)/6.;
 float displaced=mix(g.y,smoothBody,smoothstep(.003,.076,clearance));
 float width=displaced+step(0.,side*signA)*bubble+.022*sep*(1.-exp(-wake*9.))*exp(-wake*1.3);
 float off=center+side*width-base;
 float gap=max(0.,abs(y-center)-width);
 float outflow=y-base-off*exp(-gap/(.245+.26*(1.-lead)+.49*abs(off)));
 // A thin shear layer peels off after the maximum thickness. Alternating
 // finite-core vortices give a closed recirculation region at high incidence.
 if(sep>.004 && x>.32){
   float downstream=smoothstep(.34,1.04,x);
   float advance=(x-.52)*3.62-phase*.67;
   float id=floor(advance);
   for(int i=-1;i<=1;i++){
     float j=id+float(i),dx=(advance-j-.5)/3.62;
     float phaseSign=mod(j,2.)<1.?-1.:1.;
     float yc=center+signA*(g.y+bubble*.48)+phaseSign*(.031+.040*downstream)*sep;
     float dy=y-yc;
     float strength=sep*(.036+.095*downstream);
     outflow+=phaseSign*strength*exp(-dx*dx/.0089-dy*dy/(.0016+.0038*sep))*smoothstep(.34,.82,x);
   }
 }
 return outflow;
}
vec3 pressureW(float cp){
 vec3 neutral=vec3(.137,.272,.302);
 return cp<0.?mix(neutral,vec3(.071,.658,.862),smoothstep(0.,1.7,-cp)):mix(neutral,vec3(.978,.340,.121),smoothstep(0.,.95,cp));
}
float foilW(vec2 q,vec3 spec){vec2 skinLine=skin(q.x,spec);return max(abs(q.y-skinLine.x)-skinLine.y,max(-q.x,q.x-1.));}
vec3 wingW(vec2 q,vec3 col,vec3 spec,float cp){
 vec2 sk=skin(q.x,spec);float edge=foilW(q,spec),object=maskW(edge);
 float height=clamp((q.y-sk.x)/max(.004,sk.y),-1.,1.);float edgeAO=exp(-max(0.,edge)*133.);
 col=mix(col,vec3(.055,.107,.128),edgeAO*.43);
 float brush=noiseW(q*vec2(21.,377.));float glint=pow(max(0.,1.-abs(height-.45)),4.);
 vec3 alloy=mix(vec3(.223,.296,.314),vec3(.684,.724,.681),smoothstep(-1.,1.,height))*(.93+.14*brush);
 alloy+=vec3(.18,.17,.115)*glint;
 float seam=rung(q.x+.007,.183,.0012)*step(.093,q.x)*step(q.x,.84);
 alloy=mix(alloy,vec3(.169,.232,.245),seam*.62);
 for(int i=0;i<5;i++){float x=.104+.145*float(i);vec2 r=q-vec2(x,skin(x,spec).x);
   alloy=mix(alloy,vec3(.114,.177,.185),dotW(r,.0055));
   alloy=mix(alloy,vec3(.703,.723,.652),dotW(r+vec2(.001,.001),.0027));}
 float strip=1.-smoothstep(.00,.014,abs(edge));
 alloy=mix(alloy,vec3(.824,.829,.735),strip*(.21+.55*step(.0,height)));
 if(uA.w>.5)alloy=mix(alloy,pressureW(cp),strip*.70);
 return mix(col,alloy,object);
}
void main(){
 float aspect=uResolution.x/max(1.,uResolution.y);float fit=clamp(aspect/1.61,.70,1.20);
 vec2 p=(vUv-.5)*vec2(aspect,1.)/fit;float chord=.78;
 vec2 pivot=vec2(-.180,.015);float angle=uA.y*.017453293;
 vec2 q=rotateW((p-pivot)/chord,angle)+vec2(.28,0.);
 vec3 spec=section(int(uA.x+.5));float sep=clamp(uB.x,0.,1.);
 float phase=uTime*(.36+.022*uA.z);float slope=tan(angle);
 float psi=flowW(q,slope,spec,sep,phase);
 vec2 grad=vec2((flowW(q+vec2(.003,0.),slope,spec,sep,phase)-psi)/.003,(flowW(q+vec2(0.,.003),slope,spec,sep,phase)-psi)/.003);
 float cp=clamp(1.-dot(grad,grad),-3.,1.);
 float wall=.08+.087*exp(-dot(p*vec2(1.2,1.8),p*vec2(1.2,1.8)))*uFx.x;
 vec3 c=vec3(.28,.71,.85)*wall;
 float panelJoint=rung(p.x+.14,.40,.001)+rung(p.y+.024,.25,.001);
 c*=1.-.24*clamp(panelJoint,0.,1.);
 float grid=max(rung(p.x,.050,.00045),rung(p.y,.05,.00045));c+=vec3(.027,.042,.041)*grid;
 float coarse=max(rung(p.x,.25,.00085),rung(p.y,.25,.00085));c+=vec3(.018,.029,.028)*coarse;
 c+=vec3(.013,.023,.026)*noiseW(p*vec2(60.,18.));
 vec2 sk=skin(q.x,spec);
 float bodyDistance=max(abs(q.y-sk.x)-sk.y,max(-q.x,q.x-1.));
 float nearBody=exp(-max(0.,bodyDistance)*8.);
 if(uA.w>.5){
   float field=abs(cp)*(.42+.68*nearBody);
   c=mix(c,pressureW(cp),clamp(field,.04,.91));
   float contour=1.-smoothstep(.013,.067,abs(fract(clamp(cp,-2.9,1.)*4.+.5)-.5));
   c+=vec3(.08,.10,.09)*contour*smoothstep(.17,.54,abs(cp));
 }
 // Smoke filaments are contours of the flow field. Dashes and small disturbances
 // advect downstream; stationary sharp lines alone cannot convey wind speed.
 float spacing=.0335;
 float cloud=noiseW(vec2(q.x*4.-phase*.94,psi*33.));
 float streak=noiseW(vec2(q.x*9.-phase*2.1,psi*70.));
 float eta=psi/spacing+.052*(cloud-.5);
 float label=floor(eta+.5);
 float d=abs(fract(eta+.5)-.5);
 float footprint=clamp(fwidth(eta),.024,.22);
 float filament=1.-smoothstep(.022,.032+footprint*.76,d);
 float bloom=exp(-d*d/.049)*.34;
 float density=(.22+.49*cloud+.34*streak)*(.74+.26*sin(label*2.34+.72));
 float coreTrail=exp(-pow((psi-.015)*3.4,2.));
 float curtain=.59+.41*coreTrail;
 float frame=1.-smoothstep(.307,.426,abs(p.y));
 vec3 smoke=mix(vec3(.353,.635,.691),vec3(.765,.901,.860),.44+.48*cloud);
 smoke=mix(smoke,vec3(.956,.667,.347),.68*sep*smoothstep(.58,1.47,q.x)*exp(-abs(psi)*6.));
 float smokeOpacity=(uA.w<.5?1.:.35)*(.83+.17*uFx.y);
 c+=smoke*(filament+bloom)*density*curtain*frame*smokeOpacity;
 // Load balance strut behind the section, with a graduated angle arc and pivot hub.
 vec2 mount=p-pivot;
 float stem=lnW(mount,vec2(-.02,-.313),vec2(0.,-.004),.011);
 c=mix(c,vec3(.263,.350,.370)+vec3(.11,.12,.10)*smoothstep(-.012,.002,mount.x),stem);
 c=mix(c,vec3(.128,.208,.230),rectW(mount+vec2(.019,.324),vec2(.058,.019),.004));
 float arc=abs(length(mount)-.151);float a=atan(mount.x,-mount.y);
 c=mix(c,vec3(.516,.571,.526),maskW(arc-.0011)*step(abs(a),.753));
 float ticks=rung(a,.087266,.010)*step(abs(a),.752)*step(.138,length(mount))*step(length(mount),.153);
 c=mix(c,vec3(.619,.663,.596),ticks);
 c=mix(c,vec3(.952,.557,.210),lnW(mount,vec2(.121*sin(angle),-.121*cos(angle)),vec2(.154*sin(angle),-.154*cos(angle)),.0027));
 c=wingW(q,c,spec,cp);
 vec2 hub=q-vec2(.28,skin(.28,spec).x);
 c=mix(c,vec3(.128,.201,.214),dotW(hub,.022));
 c=mix(c,vec3(.688,.698,.612),dotW(hub,.015));c=mix(c,vec3(.275,.338,.332),lnW(hub,vec2(-.010,-.002),vec2(.010,.002),.0023));
 // Steel flanges, drilled fasteners and the calibration rulers along the glass.
 float y=abs(p.y);float flange=smoothstep(.397,.406,y);
 vec3 metal=mix(vec3(.143,.205,.220),vec3(.352,.410,.396),.31+.47*noiseW(p*vec2(3.,111.)));
 metal+=vec3(.104,.117,.096)*exp(-pow((y-.416)/.0033,2.));
 c=mix(c,metal,flange);
 float scaleMarks=rung(p.x,.025,.001)*step(.417,y)*step(y,.426+.009*step(.86,fract(p.x*8.+.50)));
 c=mix(c,vec3(.704,.706,.590),scaleMarks);
 for(int i=0;i<5;i++){
   float x=-.71+.355*float(i);vec2 screw=vec2(p.x-x,y-.458);
   c=mix(c,vec3(.091,.151,.158),dotW(screw,.008));c=mix(c,vec3(.481,.520,.459),dotW(screw,.0047));
   c=mix(c,vec3(.183,.222,.210),lnW(screw,vec2(-.003,-.002),vec2(.003,.002),.0012));
 }
 float rectifier=step(p.x,-.733)*step(y,.393);
 vec2 hex=p*vec2(100.,110.);hex.x+=.5*mod(floor(hex.y),2.);
 c=mix(c,vec3(.174,.252,.262)*(1.-.53*dotW(fract(hex)-.5,.33)),rectifier*.90);
 // An amber light over the balance changes to red as the shear layer separates.
 vec2 bulb=p-vec2(.626,-.452);
 c=mix(c,vec3(.103,.153,.156),rectW(bulb,vec2(.038,.012),.004));
 vec3 signal=mix(vec3(.187,.758,.635),vec3(.964,.333,.129),sep);
 c=mix(c,signal,rectW(bulb,vec2(.026,.0045),.002));
 c*=.99-.17*dot(vUv-.5,vUv-.5);c+=(hashW(floor(vUv*uResolution))-.5)*.012;
 ink=vec4(clamp(c,0.,1.),1.);
}`;function $({children:e}={}){return y(()=>k({work:S,shader:M}),"Experience")}export{$ as Experience,$ as default};
