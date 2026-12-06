import{a as m}from"./Scene-DoSXU_Wf.js";import{w as f,V as v}from"./works-DPVfRdNy.js";import{p as h,a as d}from"./picture-BjCgWZ32.js";import{p as u}from"./graphics-BXfy5bke.js";import"./World-xJ075lIt.js";import"./audio-C4-km5kM.js";import"./pack-DBj5YB0I.js";const x="/demos/scenes/assets/listening-room-DyhlLmiU.webp",g=d+`
uniform vec4 evening;
float flakes(vec2 p,float n,float t,float wind){
 vec2 a=vec2(p.x*1.333,p.y)*n+vec2(t*wind*.36,-t*.48);
 vec2 cell=floor(a),q=fract(a)-.5;float k=hash(cell);
 q.x+=.29*sin(k*17.+t*.55)+.16*(k-.5);q.y+=.30*(hash(cell+.1)-.5);
 return (1.-smoothstep(.035,.15,length(q*vec2(1.3,1.))))*step(k,.15+.62*clock.y);
}
void main(){
 vec2 p=photoUv();float t=clock.x;float hour=evening.x;float lamp=evening.y;
 vec3 base=texture(plate,p).rgb;
 float panes=step(.231,p.x)*step(p.x,.899)*step(.029,p.y)*step(p.y,.588);
 panes*=smoothstep(.006,.013,abs(p.x-.442))*smoothstep(.006,.013,abs(p.x-.686))*smoothstep(.005,.012,abs(p.y-.332));
 float occlusion=step(.815,p.x)*step(.347,p.y)*step(p.y,.475)*step(p.x,.953);
 panes*=1.-occlusion;panes*=1.-.87*step(base.r*1.12,base.g)*step(base.b*1.35,base.g);
 // Separate the distant outdoor scene from the rigid, near mullions on a head move.
 vec2 farUV=p+vec2(viewpoint.x*.008,-viewpoint.y*.004)*panes;
 vec3 city=texture(plate,farUV).rgb;float warm=smoothstep(.045,.32,city.r-city.b);
 city=mix(city*vec3(1.13,1.01,.83),city*vec3(.41,.55,.80)+warm*vec3(.25,.098,.018),hour*.50);
 float snow=flakes(farUV,99.,t*.58,.75)*.30+flakes(farUV,49.,t,1.)*.46+flakes(farUV,27.,t*1.36,1.2)*.46;
 city+=vec3(.88,.87,1.)*snow*clock.y;
 float roadY=p.y-.414,ct=.638-roadY*.30;
 float cars=exp(-abs(p.x-ct)*280.)*pow(max(0.,cos(roadY*430.-t*1.22)),13.)*smoothstep(.017,.068,roadY)*(1.-smoothstep(.15,.18,roadY));
 city+=vec3(.76,.38,.09)*cars;
 vec3 c=mix(base,city,panes);
 c*=mix(vec3(1.),vec3(.54,.58,.77),hour*.27*(1.-panes));
 float light=exp(-oval(p,vec2(.858,.54),vec2(.27,.39)));
 c*=1.-(1.-lamp)*light*vec3(.75,.77,.78)*(1.-panes);
 c+=vec3(.117,.066,.012)*light*lamp*(.64+.08*sin(t*1.32));
 // Animate record's grooves in their own elliptical plane and preserve the fixed tone arm.
 vec2 disc=(p-vec2(.859,.746))/vec2(.106,.040);
 float radius=length(disc);float arm=smoothstep(.003,.009,lineDist(p,vec2(.906,.75),vec2(.984,.705)));
 if(radius<.97&&evening.z>0.){
  float angle=atan(disc.y,disc.x)+evening.z*2.1;
  vec2 spun=vec2(.859,.746)+vec2(.106,.040)*radius*vec2(cos(angle),sin(angle));
  vec3 pigment=texture(plate,spun).rgb;float label=1.-smoothstep(.31,.39,radius);
  c=mix(c,mix(c*(.89+.19*cos(angle*2.)),pigment,label*.86),arm*smoothstep(.015,.065,radius));
 }
 float candle=exp(-oval(p,vec2(.612,.616),vec2(.032,.055)));
 c+=vec3(.22,.095,.024)*candle*(.66+.27*sin(t*6.4)+.17*sin(t*11.2));
 float h=.602-p.y;float steam=0.;
 if(h>0.&&h<.14){for(int j=0;j<3;j++){float k=float(j);float cx=.518+.006*k+.014*sin(h*46.-t*.65+k)*(.32+4.*h);
 steam+=exp(-pow((p.x-cx)/(.0021+.018*h),2.))*smoothstep(.0,.025,h)*(1.-smoothstep(.048,.14,h))*(.55+.45*sin(h*82.-t*1.03+k));}}
 c+=vec3(.21,.21,.20)*steam*(.62+.12*clock.y);pixel=vec4(c,1.);
}`;function y(){const p=u([0,1,0,0]),a=h(x,4/3,"Listening loft, window and falling snow",g,{evening:p});let o=!0,s=0,n=0,i=1,r=.55;return{...a,update(e,l){const t=e.dt?1-Math.exp(-e.dt*3.3):1;n+=(e.preset-n)*t,i+=(Number(o)-i)*t,e.action%2&&(s+=e.dt),r+=((e.action%2?.76:.55)-r)*t,a.update(e,l,[r,.51]),p.value=[n,i,s,0]},tap(e,l){const[t,c]=a.at(e,l);return t>.81&&c>.32&&c<.665?(o=!o,!1):t>.718&&c>.66&&c<.853}}}const b="/demos/scenes/assets/poster-CV8Xungt.webp";function _({children:p}={}){return m(()=>{const a=f.find(s=>s.id==="ember");return v({design:a,factory:y,poster:b})},"Experience")}export{_ as Experience,_ as default};
