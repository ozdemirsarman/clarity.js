import {Geometry,Node,Texture,material} from '@clarity-js/gl'
import {createCar} from '../coinop/car.js'
import {center,heading,spacing} from './race.js'

const vertex=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 w,n,p,tint;out float k;
void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;p=position;n=normalize(mat3(modelMatrix)*normal);tint=paint;k=spec.x;gl_Position=projectionMatrix*viewMatrix*q;}`
const fragment=`
in vec3 w,n,p,tint;in float k;uniform vec3 cameraPosition;uniform vec4 run;uniform float team;out vec4 ink;
float band(float x,float scale){return exp(-x*x*scale);}
void main(){
 vec3 N=normalize(n),V=normalize(cameraPosition-w),R=reflect(-V,N);float wet=run.y;
 float key=.5+.5*dot(N,normalize(vec3(-.45,.8,.65))),up=max(N.y,0.),edge=pow(1.-max(dot(N,V),0.),3.);
 vec3 sky=mix(vec3(.026,.041,.061),vec3(.28,.44,.56),smoothstep(-.14,.86,R.y));
 float dock=band(R.y-.18,.0+145.)*(.23+.77*pow(.5+.5*cos(R.x*24.+run.x*.18+w.z*.085),6.));
 float rails=band(R.y+.04,390.)*(.59+.41*cos(R.z*21.+run.x*.13));
 float striplamp=pow(max(dot(R,normalize(vec3(-.46,.62,.64))),0.),32.)+.65*pow(max(dot(R,normalize(vec3(.56,.42,-.49))),0.),53.);
 vec3 env=sky+vec3(.94,.46,.17)*(dock+striplamp)+vec3(.055,.39,.48)*rails;
 vec3 c=tint*(.26+.95*key)+env*(.10+.27*edge);
 if(k<.5){c=tint*(.32+.91*key)+env*(.23+.42*edge+up*.14);
  c+=vec3(.29,.43,.49)*band(R.y-.46,80.)*(.2+.66*up);
  float grain=fract(sin(dot(floor(p.xz*183.),vec2(17.17,37.1)))*4375.3);
  c+=vec3(.034,.046,.058)*step(.96,grain)*up*wet;
 }else if(abs(k-1.)<.25||abs(k-8.)<.25){c=tint*.16+env*(.57+.46*edge)+vec3(.34,.36,.33)*band(R.y-.06,260.);}
 else if(abs(k-3.)<.25){c=vec3(.022,.068,.083)+env*(.32+.69*edge);}
 else if(abs(k-6.)<.25){c=vec3(1.54,.035,.012)*(.86+.14*cos(p.y*250.));}
 else if(abs(k-7.)<.25){c=vec3(1.2,.43,.045);}
 else if(abs(k-5.)<.25){c=vec3(1.6,1.45,1.12);}
 else if(abs(k-9.)<.25){c=tint*(.72+.46*key);}
 c=mix(c,vec3(.149,.205,.221),1.-exp(-max(0.,length(cameraPosition-w)-15.)*.006));
 if(k<.5){
  vec3 lacquer=mix(vec3(.050,.124,.155),vec3(.34,.062,.015),team);
  float stripe=step(.068,abs(p.z))*step(abs(p.z),.185)*smoothstep(.70,.88,N.y);
  lacquer*=clamp(dot(tint,vec3(.21,.60,.19))/.236,.17,1.19);
  lacquer=mix(lacquer,mix(vec3(.009,.023,.031),vec3(.42,.37,.26),team),stripe*.88);
  float pass=.5+.5*cos((run.x+w.z)*.198);float sweep=pow(max(0.,1.-abs(R.y-.30-.19*sin(R.x*7.+(run.x*.06+R.z*2.3)))),12.);
  c=vec3(.0015,.003,.005)+lacquer*(.12+.46*key+.12*pass)+env*(.022+.23*edge)+sweep*vec3(.073,.137,.154)*(.45+up*.75)+striplamp*vec3(.64,.275,.073)*(.24+.76*pass);
  c+=lacquer*.28*exp(-pow((abs(p.z)-.79)/.09,2.))*up;
  float rear=smoothstep(2.19,2.24,p.x)*(1.-up);
  float inset=(1.-smoothstep(.132,.162,abs(p.y-(.603+abs(p.z)*.032))))*(1.-smoothstep(.765,.803,abs(p.z)));
  c*=1.-.78*inset*rear;
  float lip=exp(-pow((p.y-(.753+abs(p.z)*.032))/.009,2.))+exp(-pow((p.y-.452)/.009,2.));
  c+=vec3(.077,.094,.091)*lip*rear;
  float recess=exp(-pow((abs(p.z)-.584)/.206,2.)-pow((p.y-.608)/.114,2.));
  c+=vec3(.060,.0014,.0005)*recess*rear;
  float ridge=exp(-pow((abs(p.z)-.79)/.027,2.))*smoothstep(.70,.86,p.y);
  c+=vec3(.135,.158,.148)*ridge*(.25+.75*pass);
 }else if(abs(k-3.)<.25){
  float slats=pow(.5+.5*cos(p.x*96.+p.y*21.),17.)*smoothstep(.43,.95,p.x);
  c=vec3(.001,.004,.007)+env*(.047+.19*edge)+.008*slats;
 }else if(abs(k-1.)<.25||abs(k-8.)<.25){c*=.43;}
 else if(abs(k-6.)<.25){c=vec3(1.5,.012,.002)*(.63+.26*cos(p.y*221.)+.11*sin(p.z*410.));}
 else if(abs(k-5.)>.25&&abs(k-7.)>.25){c*=.31;}
 ink=vec4(c,abs(k-3.)<.25?.82:1.);}`
function plate(label){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;const c=canvas.getContext('2d')
 c.fillStyle='#17252f';c.fillRect(0,0,512,192);c.strokeStyle='#b5a375';c.lineWidth=7;c.strokeRect(8,8,496,176)
 c.textAlign='center';c.fillStyle='#efc47b';c.font='bold 24px sans-serif';c.fillText('E A S T E R N   H A R B O U R',256,44)
 c.font='bold 98px monospace';c.fillStyle='#f4dec0';c.fillText(label,256,148)
 for(const x of [26,486])for(const y of [24,170]){c.fillStyle='#c4c4ad';c.beginPath();c.arc(x,y,4,0,2*Math.PI);c.fill()}
 const pixels=c.getImageData(0,0,512,192)
 const texture=new Texture({width:512,height:192,data:new Uint8Array(pixels.data),filter:'linear'})
 const g=new Geometry({attributes:{position:{size:3,data:[-.245,.412,2.354,.245,.412,2.354,.245,.237,2.354,-.245,.412,2.354,.245,.237,2.354,-.245,.237,2.354]},uv:{size:2,data:[0,0,1,0,1,1,0,0,1,1,0,1]}}})
 const vertex='in vec3 position;in vec2 uv;out vec2 v;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}'
 const fragment='in vec2 v;uniform sampler2D design;out vec4 ink;void main(){vec3 c=texture(design,v).rgb;ink=vec4(c*c*.47,1.);}'
 return {node:new Node(g,material({vertex,fragment,uniforms:{design:{value:texture}},cull:'none'})),dispose(){texture.dispose();g.dispose()}}
}
const roadVertex=`in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 uv;void main(){uv=position.xz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
const roadFrag=`in vec2 uv;uniform vec4 run;out vec4 ink;void main(){
 float x=uv.x,z=uv.y;float rough=.71+.29*sin(z*125.+sin(x*204.+run.x*6.)*3.3);
 float pool=exp(-pow(x/1.30,4.)-pow(z/2.32,4.));
 float smear=.014*sin(z*230.+sin(x*66.)*4.)+.030*sin(z*31.+sin(z*53.)*1.7);
 float hot=exp(-pow((abs(x)+smear-.63)/(.055+.034*max(0.,z)),2.))*exp(-abs(z-2.29)*.70)*smoothstep(1.72,2.25,z)*rough;
 hot*=.62+.38*sin(z*105.+sin(z*16.)*4.)*sin(z*105.+sin(z*16.)*4.);
 float lamp=exp(-pow((abs(x)-.63)/.42,2.)-pow((z+5.)/3.8,2.))*(1.-smoothstep(-3.,-2.,z));
 float a=max(pool*.60,max(.65*hot,.24*lamp));ink=vec4((vec3(.009,.013,.015)*pool*.60+vec3(1.,.09,.035)*hot*.65+vec3(.89,.75,.56)*lamp*.24)/max(.002,a),a);}`
const sprayVertex=`in vec3 position;in vec4 seed;uniform vec4 run;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 uv;out float opacity;void main(){
 float f=fract(seed.x+run.z*(.32+seed.y*.38));float side=seed.z<.5?-1.:1.;float pulse=sin(f*3.14159);
 vec3 at=vec3(side*(.70+f*(.27+seed.y*.59)),.12+f*(.32+.43*seed.z),1.35+f*(2.0+seed.w*3.6));vec4 eye=viewMatrix*modelMatrix*vec4(at,1.);
 eye.xy+=position.xy*(.08+f*.29);gl_Position=projectionMatrix*eye;uv=position.xy;opacity=pulse*run.w*(.027+.033*seed.w);}`
const sprayFragment=`in vec2 uv;in float opacity;out vec4 ink;void main(){float a=opacity*exp(-dot(uv,uv)*3.45);ink=vec4(.53,.65,.68,a);}`
function groundGlow(uniforms){
 const g=new Geometry({attributes:{position:{size:3,data:[-2.8,.048,-10,2.8,.048,-10,2.8,.048,7,-2.8,.048,-10,2.8,.048,7,-2.8,.048,7]}}})
 const n=new Node(g,material({vertex:roadVertex,fragment:roadFrag,uniforms,cull:'none',blend:'alpha',depthWrite:false}));n.order=2;return n
}
export function createVehicles(){
 const root=new Node(),player=new Node(),other=new Node(),car=createCar()
 const uniforms={run:{value:[0,.9,0,0]},team:{value:0}}
 const otherUniforms={run:uniforms.run,team:{value:1}}
 function coating(u,window=false){return material({vertex,fragment,uniforms:u,cull:'none',...(window?{blend:'alpha',depthWrite:false}:{})})}
 const rival=new Node(),tag=plate('BK · 067'),otherTag=plate('PIER 07')
 for(const n of car.root.children){
  const glass=n.name.startsWith('Curved')
  if(n.name.startsWith('Stamped')||glass){
   n.material=coating(uniforms,glass)
   const twin=new Node(n.geometry,coating(otherUniforms,glass));twin.order=n.order;rival.add(twin)
  }
 }
 car.root.rotation=[0,-Math.PI/2,0];rival.rotation=[0,-Math.PI/2,0]
 const shadow=groundGlow(uniforms),ghostShadow=groundGlow(uniforms)
 let seed=3217;const seeds=Float32Array.from({length:4*72},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296})
 const spray=new Node(new Geometry({instances:72,attributes:{position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},seed:{size:4,data:seeds,instanced:true}}}),material({vertex:sprayVertex,fragment:sprayFragment,uniforms,cull:'none',blend:'alpha',depthWrite:false}))
 spray.cull=false;spray.order=9;player.add(shadow,car.root,tag.node,spray);other.add(ghostShadow,rival,otherTag.node);root.add(player,other)
 return {root,update(s){const lean=(s.lane*spacing-s.x)/spacing
   uniforms.run.value=[s.distance,.92,s.time,Math.min(1,s.speed/120)]
   player.position=[center(s.distance)+s.x,.008,0];player.rotation=[0,-heading(s.distance)-lean*.088,s.soft?0:-lean*.031]
   car.update({time:s.time,rain:.9,neon:1,lights:1})
   other.position=[center(s.foe)+spacing*s.foeLane,.012,s.distance-s.foe];other.rotation=[0,-heading(s.foe),0];other.visible=s.foe-s.distance<230&&s.foe-s.distance>-13
  },dispose(){car.dispose();tag.dispose();otherTag.dispose();for(const n of [shadow,ghostShadow,spray])n.geometry.dispose()}}
}
