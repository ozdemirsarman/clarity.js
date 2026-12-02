import {Node,Geometry,material} from '@clarity-js/gl'
import {paintAtmosphere,seeded} from './airPaint.js'
import {createAirborne} from './airborne.js'

const skyVertex=`
in vec3 position;out vec2 plane;
void main(){plane=position.xy;gl_Position=vec4(plane,.999998,1.);}
`
const skyFragment=`
in vec2 plane;out vec4 result;
uniform vec3 viewSide,viewUp,viewForward,cameraPosition;uniform vec4 climate;uniform vec2 aperture;uniform sampler2D tPaper;
vec3 backwash(vec3 colour,vec3 eye,vec3 ray,float radius,float scale,float passage,float sun){
 // Finite curvature keeps cloud texture scale stable at grazing angles.
 vec3 direction=normalize(ray*radius+eye*.46);
 vec2 p=vec2(atan(direction.z,direction.x)*.159155*2.,direction.y*.94)*scale;
 p+=vec2(radius*.013,climate.x*.00012);
 vec2 curl=(texture(tPaper,p*.39).rg-.5)*.46;
 float mass=texture(tPaper,p*.73+curl).g;
 float detail=texture(tPaper,p*1.21+mass*.24).r;
 float wash=.74*mass+.26*detail;
 float shape=smoothstep(.34,.65,wash);
 vec3 shade=mix(vec3(.080,.128,.186),vec3(.232,.304,.368),shape);
 shade=mix(shade,mix(vec3(.42,.49,.52),vec3(.50,.49,.435),sun),smoothstep(.59,.76,wash)*.65);
 return mix(colour,shade,.50*(1.-.50*passage));
}
void main(){
 vec3 ray=normalize(viewForward+aperture.y*(viewSide*plane.x*aperture.x+viewUp*plane.y));
 float sun=climate.y;
 vec3 toward=normalize(vec3(-.68,.39,-.47));float s=clamp(dot(ray,toward),0.,1.);
 vec3 low=mix(vec3(.112,.195,.304),vec3(.165,.226,.261),sun);
 vec3 high=mix(vec3(.054,.108,.189),vec3(.094,.167,.233),sun);
 vec3 colour=mix(low,high,smoothstep(-.76,.66,ray.y));
 float passage=pow(max(0.,dot(vec3(.586,-.14,-.797),ray)),10.);
 colour=backwash(colour,cameraPosition,ray,255.,1.,passage,sun);
 colour=backwash(colour,cameraPosition,ray,148.,1.,passage,sun);
 float horizontal=atan(ray.z,ray.x)*.159155;
 vec2 uv=vec2(horizontal*4.,ray.y*1.97);
 vec4 a=texture(tPaper,uv+vec2(climate.x*.00018,.43));vec4 b=texture(tPaper,uv*vec2(2.1,6.8)+a.rg*.27);
 float streak=smoothstep(.51,.66,a.r*.57+b.b*.43);
 float altitude=smoothstep(.03,.35,ray.y);
 colour=mix(colour,vec3(.58,.65,.65),altitude*streak*(.12+.22*s));
 float halo=pow(s,4.5);colour+=mix(vec3(.052,.070,.072),vec3(.24,.154,.069),sun)*halo;
 float tooth=texture(tPaper,gl_FragCoord.xy/192.).a-.5;
 colour*=1.+tooth*.025;
 result=vec4(colour,1.);
}`

const cloudVertex=`
in vec3 position,centre;in vec4 plate;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 climate;uniform vec3 viewSide,viewUp;
out vec2 uv;out vec4 prop;out vec3 worldCloud;
void main(){
 vec3 at=centre;float k=plate.w;
 at.x+=sin(climate.x*.018+k)*.42+sin(climate.x*.0073+k)*1.30;
 at.z+=sin(climate.x*.011+2.7*k)*.70;
 vec4 eye=viewMatrix*vec4(at,1.);
 vec2 shape=position.xy;shape.x+=shape.y*.15*sin(k);shape.y+=shape.x*(.035+.22*cos(5.7*k));
 worldCloud=at+viewSide*shape.x*plate.x*.5+viewUp*shape.y*plate.y*.5;
 eye.xy+=shape*plate.xy*.5;
 uv=position.xy*.5+.5;prop=vec4(plate.z,k,-eye.z,centre.y);
 gl_Position=projectionMatrix*eye;
}`
const cloudFragment=`
in vec2 uv;in vec4 prop;in vec3 worldCloud;out vec4 result;
uniform sampler2D tCloud,tPaper;uniform vec4 climate;
void main(){
 float seed=prop.y,dist=prop.z,sun=climate.y;
 vec2 warp=texture(tPaper,uv*vec2(1.64,1.2)+vec2(seed*.79+climate.x*.00043,seed*.41)).rg-.5;
 vec2 eddy=texture(tPaper,vec2(uv.x*5.4,uv.y*4.9)+warp*.57+seed*.63).rg-.5;
 vec2 coord=uv+warp*vec2(.071,.087)+eddy*.027;
 if(coord.x<.012||coord.x>.988||coord.y<.009||coord.y>.991)discard;
 vec2 plate=(vec2(mod(prop.x,3.),floor(prop.x/3.))+coord)/3.;
 vec4 ink=texture(tCloud,plate);
 if(ink.a<.025)discard;
 float drift=(warp.x*.71+eddy.y*.29);
 vec4 brush=texture(tPaper,vec2(uv.x*3.8+uv.y*.79,uv.y*15.4)+warp*.52+seed*.7);
 float raw=clamp(ink.r+drift*.24+(brush.g-.5)*.12,0.,1.);
 float steps=raw*8.;float tier=(floor(steps)+smoothstep(.15,.89,fract(steps)))/8.;
 float L=mix(raw,tier,.66);
 vec3 umber=mix(vec3(.072,.101,.155),vec3(.136,.129,.145),sun);
 vec3 blue=mix(vec3(.215,.283,.350),vec3(.322,.337,.349),sun);
 vec3 vellum=mix(vec3(.628,.690,.731),vec3(.776,.718,.577),sun);
 vec3 chalk=mix(vec3(1.05,1.05,.95),vec3(1.28,1.07,.76),sun);
 vec3 colour=mix(umber,blue,smoothstep(.16,.53,L));
 colour=mix(colour,vellum,smoothstep(.39,.82,L));
 colour=mix(colour,chalk,smoothstep(.70,.98,L)*(.58+.42*ink.b));
 colour*=.84+.255*ink.g+drift*.17+(brush.r-.5)*.09;
 vec3 distanceWash=mix(vec3(.274,.359,.424),vec3(.419,.418,.378),sun);
 colour=mix(colour,distanceWash,smoothstep(46.,154.,dist)*.53);
 // The prevailing wind has scoured a sloping blue lane through the cloud shelves.
 // It is fixed in world space, so circling or leaving the quay reveals its sides.
 float along=dot(worldCloud.xz,vec2(.61,-.792));
 float crosswind=dot(worldCloud.xz,vec2(.792,.61));
 float width=8.+.48*max(0.,along),height=4.8+.20*max(0.,along);
 vec2 offset=vec2((crosswind-2.3*sin(along*.050))/width,(worldCloud.y-3.5+.127*along+1.4*sin(along*.09))/height);
 float rift=exp(-1.5*dot(offset,offset))*smoothstep(3.,20.,along);
 float shear=smoothstep(.26,.72,brush.b*.4+ink.g*.6);
 vec3 slate=mix(vec3(.062,.103,.151),vec3(.103,.149,.173),sun);
 colour=mix(colour,slate,rift*(.83+.15*shear));
 float graphite=1.-smoothstep(.03,.43,ink.a);
 colour*=1.-graphite*.085;
 result=vec4(colour,ink.a*(.90-.16*smoothstep(88.,165.,dist))*(1.-rift*(.51+.24*shear))*(.77+.23*smoothstep(.18,.64,ink.g)));
}`

function formations() {
 const rng=seeded(93045),banks=[]
 const add=(x,y,z,w,h)=>banks.push({x,y,z,w,h,plate:Math.floor(9*rng()),seed:rng()*8,depth:0})
 const ring=(count,r,base,span,diameter)=>{
   for(let i=0;i<count;i++){
     const a=2*Math.PI*(i+.52*rng())/count,dist=r*(.86+.28*rng())
     const width=diameter*(.46+.96*rng()),height=width*(.48+.51*rng())
     add(-7+Math.cos(a)*dist,base+span*(rng()-.5)+.28*span*Math.sin(2.33*a+r*.021),-13+Math.sin(a)*dist,width,height)
   }
 }
 ring(27,132,20,56,80);ring(32,125,-28,42,72)
 ring(22,85,17,41,46);ring(25,77,-23,31,44)
 ring(12,56,29,34,35);ring(16,53,-17,25,29)
 // A few discrete banks are suspended below the three air routes. The open
 // watercolour between them keeps the gondola and the little loose seeds legible.
 for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   add(-70+i*28+rng()*8,-25-rng()*10,-64+j*32+rng()*12,23+rng()*19,13+rng()*14)
 }
 add(-22,-9,-14,20,11);add(22,-10,-9,24,14)
 add(-11,-9,-39,17,10);add(29,-12,-46,29,15)
 return banks
}

export function createAir(){
 const root=new Node(),textures=paintAtmosphere(),banks=formations(),count=banks.length
 const climate={value:[0,.28,.4,0]}, uniforms={tPaper:{value:textures.paper},climate,tCloud:{value:textures.cloud},viewSide:{value:[1,0,0]},viewUp:{value:[0,1,0]},viewForward:{value:[0,0,-1]},aperture:{value:[1,.36]}}
 const triangle=new Geometry({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}})
 const sky=new Node(triangle,material({vertex:skyVertex,fragment:skyFragment,uniforms,depthTest:false,depthWrite:false,cull:'none'}))
 sky.cull=false;sky.order=-310;sky.name='Blue-grey washes and high cirrus'
 const centres=new Float32Array(count*3), plates=new Float32Array(count*4)
 const sheet=new Geometry({instances:count,attributes:{
  position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},
  centre:{size:3,data:centres,instanced:true,dynamic:true},plate:{size:4,data:plates,instanced:true,dynamic:true},
 }})
 const layer=new Node(sheet,material({vertex:cloudVertex,fragment:cloudFragment,uniforms,blend:'alpha',cull:'none',depthTest:true,depthWrite:false}))
 layer.name='Cumulus impressions in three atmospheric layers';layer.cull=false;layer.order=-235
 const life=createAirborne(climate)
 root.add(sky,layer,life.node)
 let prior=null
 function reorder(vec,eye){
   for(const b of banks)b.depth=(b.x-eye[0])*vec[0]+(b.y-eye[1])*vec[1]+(b.z-eye[2])*vec[2]
   banks.sort((a,b)=>b.depth-a.depth)
   banks.forEach((b,i)=>{
     centres.set([b.x,b.y,b.z],i*3);plates.set([b.w,b.h,b.plate,b.seed],i*4)
   })
   sheet.touch('centre');sheet.touch('plate')
 }
 return {root,update(p,cam,aspect){
   const m=cam.world,f=[-m[8],-m[9],-m[10]]
   uniforms.viewSide.value=[m[0],m[1],m[2]];uniforms.viewUp.value=[m[4],m[5],m[6]];uniforms.viewForward.value=f
   uniforms.aperture.value=[aspect,Math.tan(cam.fov*Math.PI/360)]
   climate.value=[p.time||0,p.sun??.28,p.wind??.4,p.gust||0]
   if(!prior||Math.hypot(f[0]-prior[0],f[1]-prior[1],f[2]-prior[2])>.003){
     reorder(f,cam.position);prior=f
   }
 },dispose(){triangle.dispose();sheet.dispose();life.dispose();textures.cloud.dispose();textures.paper.dispose()}}
}
