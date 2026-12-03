import {Geometry,Node,material} from '@clarity-js/gl'
import {Batch,box,tube,profile} from '../seedpost/craftSolid.js'
import {center,heading,spacing} from './race.js'

const rubber=[.019,.024,.028],trim=[.12,.145,.154],silver=[.39,.43,.44]
const glass=[.044,.092,.114],red=[1,.018,.005],amber=[1,.42,.038],white=[.93,.90,.69]
const metalVertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 local;out vec3 world;out vec3 N;out vec3 albedo;out float kind;
void main(){local=position;vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;
 N=normalize(mat3(modelMatrix)*normal);albedo=paint;kind=spec.x;gl_Position=projectionMatrix*viewMatrix*p;}`
const metalFragment=`
in vec3 local;in vec3 world;in vec3 N;in vec3 albedo;in float kind;
uniform vec4 motion;uniform vec3 cameraPosition;out vec4 ink;
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-world),r=reflect(-v,n);
 float sky=clamp(.45+.55*n.y,0.,1.);float edge=pow(1.-abs(dot(n,v)),3.);
 float passer=.5+.5*cos(motion.y*.203+local.z*.29);
 vec3 light=normalize(vec3(-.48,.68,.47));
 float side=.28+.72*max(0.,dot(n,light));
 float angular=max(0.,1.-abs(r.y-(.23+.12*sin(r.x*10.+motion.y*.022)))*6.);
 float strip=pow(angular,4.5)*(.25+.75*passer);
 vec3 color=albedo*(.095+.36*side+.12*sky)+vec3(.057,.088,.11)*edge;
 color+=vec3(.43,.28,.097)*strip*(.15+.44*sky);
 color+=vec3(.11,.25,.31)*pow(max(0.,1.-abs(r.y-.43)*10.),4.)*.49;
 float van=1.-motion.w;
 float windowBase=mix(1.064,1.15,van),windowTop=mix(1.403,1.697,van);
 float glassEdge=.723-.060*smoothstep(windowBase,windowTop,local.y);
 bool rearPane=kind<.5&&abs(n.z)>.35&&local.z>mix(1.53,2.015,van)&&local.y>windowBase&&local.y<windowTop&&abs(local.x)<glassEdge&&(van<.5||abs(local.x)>.021);
 if((kind>.5&&kind<1.5)||rearPane){
  color=vec3(.002,.009,.015)+vec3(.04,.067,.086)*edge+vec3(.048,.093,.137)*sky;
  color+=vec3(.12,.20,.222)*strip*.56;
  float heater=1.-smoothstep(.045,.12,abs(fract(local.y*23.)-.5));
  color+=heater*.025*vec3(.71,.47,.32)*smoothstep(1.1,1.9,local.z);
 }else if(kind>1.5&&kind<2.5){
  color=albedo*(.20+.51*side)+vec3(.033,.045,.050)*edge;
 }else if(kind>2.5&&kind<3.5){
  float stripe=fract((abs(local.x)*.86-local.y)*6.1);
  float aa=min(.16,max(.03,fwidth(stripe)));
  vec3 retro=mix(vec3(.49,.018,.009),vec3(.91,.68,.15),smoothstep(.45-aa,.45+aa,stripe));
  color=retro*(.46+.28*side+.12*passer);
 }else if(kind>3.5&&kind<4.5){
  float optic=.79+.21*cos(158.*local.y)*cos(113.*local.x);
  color=albedo*optic*1.34;
 }else if(kind>4.5&&kind<5.5){
  float sweep=.5+.5*cos(atan(n.x,n.z)-motion.x*6.7-motion.z);
  color=vec3(.77,.23,.006)*(.44+1.76*pow(sweep,8.))*(.92+.08*cos(local.y*171.));
 }
 float mist=1.-exp(-max(0.,length(cameraPosition-world)-8.)*.0024);
 ink=vec4(mix(color,vec3(.035,.052,.070),mist),1.);
}`

const groundVertex=`
in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 road;
void main(){road=position.xz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
const groundFragment=`
in vec2 road;uniform vec4 motion;out vec4 ink;
void main(){
 float grains=sin(road.y*26.+sin(road.x*52.+motion.y*.15))*sin(road.x*31.+road.y*14.);
 float reflectance=.78+.22*grains;
 float tail=exp(-pow((abs(road.x)-.80)/.48,2.)-abs(road.y-2.)*.88)*smoothstep(1.26,2.13,road.y);
 float beacon=exp(-pow(road.x/.85,2.)-abs(road.y-2.15)*.8)*(.15+.85*pow(.5+.5*cos(motion.x*6.7+motion.z),8.));
 float beam=exp(-pow((abs(road.x)-.62)/.72,2.)-abs(road.y+3.49)*.59)*(1.-smoothstep(-2.14,-1.32,road.y));
 vec3 e=(vec3(.51,.007,.002)*tail+vec3(.11,.052,.005)*beacon+vec3(.105,.139,.15)*beam)*reflectance;
 float ao=exp(-pow(road.x/.93,4.)-pow(road.y/2.02,6.))*.54;
 float a=clamp(max(max(e.r,e.g),e.b)+ao,0.,1.);
 ink=vec4(e/max(a,.0001),a);
}`
const haloVertex=`
in vec3 position;in vec3 shape;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec2 uv;out float effect;
void main(){vec4 p=viewMatrix*modelMatrix*vec4(position,1.);uv=shape.xy;effect=shape.z;
 p.xy+=shape.xy*mix(.29,.53,shape.z);gl_Position=projectionMatrix*p;}`
const haloFragment=`in vec2 uv;in float effect;uniform vec4 motion;out vec4 ink;
void main(){float d=length(uv);if(d>=1.)discard;float flash=.17+.83*pow(.5+.5*cos(motion.x*6.7+motion.z),9.);
 float f=(exp(-d*5.6)*.36+exp(-d*d*48.)*.44)*(1.-smoothstep(.7,1.,d));
 vec3 c=mix(vec3(.65,.009,.002),vec3(1.,.43,.049)*flash,effect);ink=vec4(c*f,f);}`

function wheel(b,side,z){
 const hub=.337,rings=[[.66,.225],[.70,.315],[.77,.342],[.88,.341],[.936,.306],[.947,.216],[.954,.161]]
 const n=22
 for(let j=0;j<rings.length-1;j++){
  const [x0,r0]=rings[j],[x1,r1]=rings[j+1]
  const at=(x,r,i)=>[x*side,hub+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]
  for(let i=0;i<n;i++)b.face([at(x0,r0,i),at(x0,r0,i+1),at(x1,r1,i+1),at(x1,r1,i)],j<5?rubber:silver,2,1)
 }
 for(let i=0;i<7;i++){
  const a=Math.PI*2*i/7
  const point=(r,d,x)=>[x*side,hub+r*Math.cos(a+d),z+r*Math.sin(a+d)]
  b.face([point(.038,-.26,.958),point(.182,-.16,.958),point(.185,.16,.958),point(.041,.32,.958)],silver,2,1)
 }
 tube(b,[[side*.948,hub,z],[side*.961,hub,z]],[.076,.076],silver,2,12)
}
function shell(b,sections,paint){
 const ring=([z,width,base,top])=>[
  [-width*.93,base,z],[-width,base+.11,z],[-width,top-.11,z],[-width*.93,top-.034,z],
  [-width*.74,top,z],[width*.74,top,z],[width*.93,top-.034,z],[width,top-.11,z],
  [width,base+.11,z],[width*.93,base,z]
 ]
 const rows=sections.map(ring)
 for(let j=1;j<rows.length;j++)for(let i=0;i<10;i++){const k=(i+1)%10;b.face([rows[j-1][i],rows[j][i],rows[j][k],rows[j-1][k]],paint,0,1)}
 b.face(rows[0].slice().reverse(),paint,0,1);b.face(rows.at(-1),paint,0,1)
}
function segment(b,a,z,width,c,k=2){tube(b,[a,z],[width,width],c,k,5)}
function drawVehicle(variant){
 const b=new Batch(),van=variant===0,pigment=van?[.48,.48,.369]:[.042,.257,.241]
 const top=van?1.92:1.56,rear=van?2.20:2.01,roofEnd=van?2.07:1.69,glassY=van?1.24:1.10
 shell(b,[[-2.15,.77,.34,.73],[-2.05,.87,.28,.91],[-1.47,.92,.29,1.004],[1.62,.91,.32,1.055],[rear-.10,.90,.36,1.01],[rear,.84,.41,.95]],pigment)
 shell(b,[[-1.52,.864,.79,.985],[-.70,.83,.85,top-.035],[-.43,.834,.87,top],[roofEnd-.23,.84,.87,top],[roofEnd,.80,.87,top-.067],[rear-.035,.807,.83,van?1.69:1.20]],pigment)
 box(b,[0,.38,rear-.05],[1.78,.19,.17],trim,2);box(b,[0,.45,-2.11],[1.74,.18,.12],trim,2)
 box(b,[0,.64,-2.13],[1.12,.16,.063],rubber,2)
 for(let grille=0;grille<4;grille++)box(b,[0,.59+.039*grille,-2.168],[1.03,.012,.018],silver,2)
 for(const side of [-1,1]){
  for(const z of [-1.38,1.39])wheel(b,side,z)
  box(b,[side*.929,.59,.05],[.037,.081,3.45],trim,2)
  const sideGlass=[[side*.864,.997,-1.38],[side*.849,top-.125,-.69],[side*.845,top-.11,-.075],[side*.869,1.057,-.04]]
  b.face(sideGlass,glass,1,1)
  const end=van?.86:1.46
  b.face([[side*.858,1.061,.055],[side*.842,top-.114,.055],[side*.846,top-.119,end-.21],[side*.867,1.075,end]],glass,1,1)
  if(!van)segment(b,[side*.85,1.067,.73],[side*.842,top-.108,.70],.022,trim)
  box(b,[side*.888,1.012,-.21],[.049,.042,.176],trim,2)
  box(b,[side*.894,1.013,.28],[.048,.041,.16],trim,2)
  segment(b,[side*.83,1.14,-.93],[side*.977,1.18,-.90],.036,trim)
  box(b,[side*.987,1.208,-.914],[.16,.138,.22],pigment,0)
  box(b,[side*.78,.724,-2.155],[.25,.103,.064],white,4)
  const z=rear+.004
  box(b,[side*.775,.794,z],[.212,.283,.035],trim,2)
  for(let i=0;i<3;i++)box(b,[side*.775,.689+i*.071,z+.023],[.174,.047,.025],i===2?amber:red,4)
  segment(b,[side*.824,.97,z-.019],[side*.816,glassY-.04,z-.021],.011,silver)
  if(van){
   box(b,[side*.857,1.48,1.39],[.025,.46,.97],pigment,0)
   for(let i=0;i<3;i++)box(b,[side*.875,1.39+i*.064,1.38],[.018,.018,.79],trim,2)
  }
 }
 b.face([[-.788,1.022,-1.496],[.788,1.022,-1.496],[.739,top-.093,-.716],[-.739,top-.093,-.716]],glass,1,1)
 const rearGlassZ=van?rear-.018:rear-.025
 for(const side of [-1,1]){
  const inner=van?.046:.012
  b.face([[side*inner,glassY,rearGlassZ],[side*.739,glassY,rearGlassZ],[side*.702,top-.137,roofEnd+.012],[side*inner,top-.119,roofEnd+.012]],glass,1,1)
 }
 // Chevron facing, split door hardware, registration recess and high brake bar.
 box(b,[0,.837,rear+.007],[1.31,van?.32:.25,.034],white,3)
 if(van)box(b,[0,1.17,rear+.014],[.018,.65,.025],trim,2)
 box(b,[0,.602,rear+.028],[.42,.134,.023],trim,2)
 box(b,[0,.603,rear+.041],[.36,.087,.013],[.67,.56,.33],2)
 for(let i=0;i<6;i++)box(b,[-.129+i*.053,.607,rear+.051],[.017,i%2?.049:.036,.007],rubber,2)
 box(b,[van?.103:0,glassY-.076,rear+.022],[.173,.041,.027],trim,2)
 box(b,[0,top-.097,roofEnd+.008],[.34,.035,.045],red,4)
 segment(b,[-.36,van?1.22:1.13,rear-.012],[van?-.059:.23,van?1.244:1.166,rear-.009],.014,trim)
 if(van)for(const y of [.98,1.45])for(const side of [-1,1])box(b,[side*.758,y,rear-.012],[.070,.068,.048],silver,2)
 for(const side of [-1,1]){
  const ax=side*.615
  segment(b,[ax,top-.054,-.39],[ax,top+.056,-.24],.033,trim)
  segment(b,[ax,top+.052,-.24],[ax,top+.052,roofEnd-.43],.031,silver)
  segment(b,[ax,top+.052,roofEnd-.43],[ax,top-.03,roofEnd-.32],.030,trim)
 }
 const beaconY=top+.10,beaconZ=van?.43:-.18
 box(b,[0,top+.072,beaconZ],[1.24,.10,.26],trim,2)
 for(const side of [-1,1])profile(b,[side*.495,beaconY,beaconZ],[[0,.13,.11],[.035,.135,.115],[.130,.115,.098],[.142,.074,.063]],amber,5,0,12)
 if(van){
  for(const x of [-.26,.26])segment(b,[x,top+.090,.79],[x,top+.090,1.78],.033,silver)
  for(let i=0;i<6;i++)segment(b,[-.27,top+.091,.83+i*.17],[.27,top+.091,.83+i*.17],.023,silver)
 }
 const lamps=[[.77,.74,rear+.061,0],[-.77,.74,rear+.061,0],[-.49,beaconY+.071,beaconZ,1],[.49,beaconY+.071,beaconZ,1]]
 return {geometry:b.geometry(),lamps}
}
function markerGeometry(lamps){
 const pos=[],shape=[]
 for(const [x,y,z,e] of lamps)for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){pos.push(x,y,z);shape.push(u,v,e)}
 return new Geometry({attributes:{position:{data:pos},shape:{data:shape}}})
}
export function createTraffic(){
 const root=new Node(),entries=[],geometries=[]
 const ground=new Geometry({attributes:{position:{data:[-2,.035,-7,2,.035,-7,2,.035,6,-2,.035,-7,2,.035,6,-2,.035,6]}}})
 geometries.push(ground)
 for(let i=0;i<2;i++){
  const motion={value:[0,0,i*2.4,0]},uniforms={motion},{geometry,lamps}=drawVehicle(i)
  const surface=new Node(geometry,material({vertex:metalVertex,fragment:metalFragment,uniforms,cull:'none'}))
  const glints=markerGeometry(lamps)
  const light=new Node(glints,material({vertex:haloVertex,fragment:haloFragment,uniforms,blend:'add',depthWrite:false,cull:'none'}))
  const footprint=new Node(ground,material({vertex:groundVertex,fragment:groundFragment,uniforms,blend:'alpha',depthWrite:false,cull:'none'}))
  light.order=10;footprint.order=2
  const vehicle=new Node().add(surface,footprint,light);vehicle.name=i?'Harbour patrol estate':'Electrical service panel van';vehicle.visible=false
  root.add(vehicle);entries.push({vehicle,motion});geometries.push(geometry,glints)
 }
 return {root,update(s){
  for(let i=0;i<entries.length;i++){
   const t=s.traffic?.[i],{vehicle,motion}=entries[i],gap=t?t.d-s.distance:Infinity
   vehicle.visible=gap>-10&&gap<145
   if(!vehicle.visible)continue
   vehicle.position=[center(t.d)+t.lane*spacing,0,-gap];vehicle.rotation[1]=-heading(t.d)
   motion.value=[s.soft?0:s.time,t.d,i*2.4,i]
  }
 },dispose(){for(const g of geometries)g.dispose()}}
}
