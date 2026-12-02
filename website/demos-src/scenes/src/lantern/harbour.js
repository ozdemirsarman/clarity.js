import {Geometry,Node,material} from '@clarity-js/gl'
import {Batch} from '../seedpost/craftSolid.js'
import {islands} from './harbourIsland.js'
import {buildings,lens} from './harbourHouse.js'
import {bakeHarbourShadow} from './harbourShade.js'
import {waterfront,harbourLamps} from './harbourPier.js'

const vertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 harbour;
out vec3 worldP,worldN,pigment;out float kind;
void main(){
 vec3 p=position;
 if(spec.x>5.5&&spec.x<6.5){
  float wind=.021+.066*harbour.z;
  float leaf=clamp((p.y-.86)*.44,0.,1.);
  p.x+=wind*leaf*(sin(p.z*1.4+p.x*.84+harbour.x*1.53)+.30*sin(p.x*2.-harbour.x*2.07));
  p.z+=wind*.42*leaf*sin(p.x*1.35+harbour.x*1.61);
 }
 vec4 w=modelMatrix*vec4(p,1.);worldP=w.xyz;worldN=normalize(mat3(modelMatrix)*normal);pigment=paint;kind=spec.x;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=`
in vec3 worldP,worldN,pigment;in float kind;uniform vec4 harbour;uniform vec3 cameraPosition;uniform sampler2D orchardShadow;out vec4 pixel;
float sandHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+31.32);return fract((p.x+p.y)*p.z);}
float shadowOval(vec2 d,vec2 r){float s=dot(d/r,d/r);return exp(-1.68*s);}
float atlasBlock(vec3 p,vec2 slope,float late,float bias){
 vec2 uv=(p.xz+slope*p.y+vec2(14.,12.))/vec2(23.,22.);
 vec2 s=vec2(.00165,.00165);float base=(p.y+bias)*40./255.;
 vec2 a=texture(orchardShadow,uv+vec2(-s.x,-s.y)).rg;
 vec2 b=texture(orchardShadow,uv+vec2(s.x,-s.y)).rg;
 vec2 c=texture(orchardShadow,uv+vec2(-s.x,s.y)).rg;
 vec2 d=texture(orchardShadow,uv+s).rg;
 vec4 heights=mix(vec4(a.x,b.x,c.x,d.x),vec4(a.y,b.y,c.y,d.y),late);
 return dot(smoothstep(vec4(base),vec4(base+.012),heights),vec4(.25));
}
float nearLamp(vec3 p,vec3 l){vec3 d=p-l;float r2=dot(d,d);float hood=1.-.87*smoothstep(.10,.74,d.y);return hood*(1.-smoothstep(2.5,12.,r2))/(1.+2.6*r2);}
void main(){
 vec3 P=worldP,N=normalize(worldN),V=normalize(cameraPosition-P);
 float sun=harbour.y,night=smoothstep(.38,.96,sun),dusk=sin(sun*3.14159),wet=harbour.z;
 vec3 L=normalize(mix(vec3(-.50,.82,-.38),vec3(-.80,.73,-.38),dusk));
 vec3 H=normalize(L+V);float ndl=dot(N,L),sky=.5+.5*N.y;
 vec3 direct=mix(vec3(1.12,1.03,.83),vec3(1.20,.71,.40),dusk);
 vec3 ambient=mix(vec3(.223,.24,.235),vec3(.48,.54,.54),sky);
 float diffuse=max(0.,ndl),soft=smoothstep(-.26,.39,ndl);
 vec3 lighting=ambient+direct*(.15*soft+.59*diffuse+.064);
 vec3 moon=vec3(.057,.083,.135)+vec3(.115,.176,.29)*max(0.,dot(N,normalize(vec3(.37,.50,-.70))))+.032*sky;
 lighting=mix(lighting,moon,night)*(1.-.20*wet);
 float cast0=atlasBlock(P,vec2(.61,.46),0.,kind>.5&&kind<1.5?.025:.079);
 float cast1=atlasBlock(P,vec2(1.10,.52),1.,kind>.5&&kind<1.5?.025:.088);
 float occluded=mix(cast0,cast1,dusk);
 float shadeCut=occluded*(1.-.50*wet)*(1.-.83*night);
 lighting*=mix(vec3(1.),vec3(.34,.43,.47),shadeCut);
 vec3 c=pigment*lighting;
 float grit=sandHash(floor(P*151.));
 if(kind>.5&&kind<1.5){
  if(P.y<-.025 && smoothstep(.026,.235,-P.y)>sandHash(vec3(floor(P.xz*140.),14.)))discard;
  float tower=shadowOval(P.xz-vec2(-2.24,-7.95),vec2(1.65,1.55));
  float house=shadowOval(P.xz-vec2(1.66,-7.05),vec2(2.1,1.56));
  float shade=shadowOval(P.xz-vec2(-2.54,-5.06),vec2(1.09,.89));
  float ferns=shadowOval(P.xz-vec2(-4.40,-6.22),vec2(1.15,.87))+shadowOval(P.xz-vec2(4.18,-8.22),vec2(1.27,.78));
  float palm=shadowOval(P.xz-vec2(-10.89,5.26),vec2(.90,.69));
  float dory=shadowOval(P.xz-vec2(-9.21,6.26),vec2(.76,.98));
  c*=1.-clamp(.58*max(max(tower,house),dory)+.34*shade+.26*(ferns+palm),0.,.66);
  c*=.922+.099*grit+.021*sin(20.*P.x+7.*P.z+1.7*sin(P.z*2.6));
 }else if(kind>1.5&&kind<2.5){
  float fibres=sin(P.x*9.+P.z*169.+P.y*107.+2.*sin(P.x*2.9+P.z)+2.*sin(P.z*7.));
  c*=.961+.028*fibres+.031*grit;
 }else if(kind>2.5&&kind<3.5){
  float renderGrain=sin(P.x*58.+P.y*17.)*cos(P.z*33.-P.y*39.);
  c*=.965+.026*grit+.015*renderGrain;
 }else if(kind>3.5&&kind<4.5){
  c+=mix(direct,vec3(.17,.29,.44),night)*(.27*pow(max(0.,dot(H,N)),38.)+.027*pow(1.-abs(dot(V,N)),3.));
 }else if(kind>4.5&&kind<5.5){
  vec3 skyGlass=mix(c*.40,vec3(.20,.48,.48),.52+.27*sky)+.11*pow(1.-abs(dot(N,V)),3.);
  c=mix(skyGlass,vec3(1.25,.67,.19)*(.82+.12*grit),smoothstep(.28,.80,sun));
 }else if(kind>5.5&&kind<6.5){
  c+=pigment*vec3(.29,.32,.085)*abs(dot(N,V))*(1.-night);c*=.96+.045*grit;
 }else if(kind>7.5){
  c=mix(pigment*(.83+.24*sky),vec3(2.2,1.50,.56)*(.97+.03*sin(harbour.x*3.6)),smoothstep(.28,.77,sun));
 }
 if(kind<7.5){
  float pool=nearLamp(P,vec3(.12,1.65,1.07))+nearLamp(P,vec3(1.87,1.57,-2.01))+nearLamp(P,vec3(.12,1.54,-4.13));
  pool+=1.40*nearLamp(P,vec3(1.06,1.39,-6.02))+1.16*nearLamp(P,vec3(3.03,1.4,-6.96));
  c+=pigment*vec3(1.47,.68,.14)*pool*night;
  vec3 lampVector=P-vec3(-2.24,4.69,-7.95);
  float a=.54*harbour.x+.72;
  float focus=dot(normalize(lampVector),normalize(vec3(cos(a),-.045,sin(a))));
  c+=vec3(1.0,.64,.24)*pigment*night*pow(max(0.,focus),38.)/(1.+.043*dot(lampVector,lampVector));
 }
 float haze=clamp(1.-exp(-(.003+.026*wet)*max(0.,length(cameraPosition-P)-5.)),0.,.53);
 c=mix(c,mix(vec3(.46,.64,.67),vec3(.071,.101,.16),night),haze);
 pixel=vec4(c,1.);
}`
const beamVertex=`
in vec3 position;uniform vec3 cameraPosition;uniform vec4 harbour;
uniform mat4 projectionMatrix,viewMatrix;out vec2 beamUV;
void main(){
 float a=.54*harbour.x+.72;vec3 origin=vec3(-2.24,4.69,-7.95),aim=normalize(vec3(cos(a),-.045,sin(a)));
 vec3 center=origin+aim*(.20+position.x*12.);
 vec3 side=normalize(cross(aim,normalize(cameraPosition-center)));
 vec3 p=center+side*position.y*(.105+1.00*position.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);beamUV=position.xy;
}`
const beamFrag=`
in vec2 beamUV;uniform vec4 harbour;out vec4 pixel;
void main(){
 float u=beamUV.x,v=abs(beamUV.y);
 float body=(1.-smoothstep(.02,1.,v))*(1.-smoothstep(.0,1.,u));
 float strength=smoothstep(.25,.88,harbour.y)*(.65+.53*harbour.z);
 float density=.19+.30*exp(-u*5.)+.030*pow(sin(u*15.-harbour.x*.47),2.);
 pixel=vec4(vec3(1.14,.89,.47)*density*strength*body,0.);
}`
const glowVertex=`
in vec3 position,source;in float size;uniform mat4 projectionMatrix,viewMatrix;out vec2 halo;
void main(){vec4 eye=viewMatrix*vec4(source,1.);eye.xy+=position.xy*size;eye.z+=.064;halo=position.xy;gl_Position=projectionMatrix*eye;}`
const glowFrag=`
in vec2 halo; uniform vec4 harbour;out vec4 pixel;
void main(){float r=dot(halo,halo);float light=(exp(-r*6.)*.14+exp(-r*27.)*.23)*(1.-smoothstep(.35,1.,r));pixel=vec4(vec3(1.23,.75,.31)*light*smoothstep(.26,.83,harbour.y),0.);}`
export function createHarbour(){
 const root=new Node(),mesh=new Batch(),harbour={value:[0,0,0,0]},uniforms={harbour}
 islands(mesh);buildings(mesh);waterfront(mesh)
 const shadows=bakeHarbourShadow(mesh);uniforms.orchardShadow={value:shadows}
 const solid=mesh.geometry(),village=new Node(solid,material({vertex,fragment,uniforms,cull:'none'}))
 village.name='Beacon tower, tiled pilot house, coconut palms and timber landing';root.add(village)
 const plume=new Geometry({attributes:{position:{size:3,data:[0,-1,0,1,-1,0,1,1,0,0,-1,0,1,1,0,0,1,0]}}})
 const beam=new Node(plume,material({vertex:beamVertex,fragment:beamFrag,uniforms,depthWrite:false,blend:'add',cull:'none'}));beam.name='Rotating Fresnel light';beam.cull=false;beam.order=61
 const haloPoints=[],positions=[],sizes=[]
 for(const [p,r] of [[lens,.85],...harbourLamps.map(([x,y,z])=>[[x,y-.18,z],.42])]){
  for(const [xx,yy] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   haloPoints.push(...p);positions.push(xx,yy,0);sizes.push(r)
  }
 }
 const glows=new Geometry({attributes:{position:{size:3,data:positions},source:{size:3,data:haloPoints},size:{size:1,data:sizes}}})
 const halo=new Node(glows,material({vertex:glowVertex,fragment:glowFrag,uniforms,depthWrite:false,blend:'add',cull:'none'}));halo.cull=false;halo.order=62;halo.name='Harbour lantern halos'
 root.add(beam,halo)
 return {root,update(p){harbour.value=[p.time,p.sun,p.weather,0];beam.visible=p.sun>.25;halo.visible=p.sun>.25},dispose(){solid.dispose();plume.dispose();glows.dispose();shadows.dispose()}}
}
