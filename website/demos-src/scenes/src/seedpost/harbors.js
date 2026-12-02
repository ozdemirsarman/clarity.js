import {Node,material} from '@clarity-js/gl'
import {Batch,random,croft,land} from './harborTerrain.js'
import {station} from './harborStation.js'

const vertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
uniform vec4 uHarbor;
out vec3 local,wp,nor,tint;out vec4 info;
void main(){
 vec3 p=position,n=normal;
 if(spec.x>9.5 && spec.x<10.5){
  float a=uHarbor.x*(.32+.28*uHarbor.y),cs=cos(a),sn=sin(a);
  mat2 rotor=mat2(cs,sn,-sn,cs);
  p.xy=vec2(3.25,2.59)+rotor*(p.xy-vec2(3.25,2.59));n.xy=rotor*n.xy;
 }
 if(spec.x>8.5 && spec.x<9.5){
   p.z+=spec.y*(.055+.12*uHarbor.y)*(sin(uHarbor.x*3.7-7.*spec.z)+.37*sin(uHarbor.x*5.3-12.*spec.z));
   p.y+=spec.y*.021*sin(2.7*uHarbor.x+9.*spec.z);
 }
 if(spec.x>7.5 && spec.x<8.5){
   float flame=clamp((position.y-.15)/.4,0.,1.);
   p.x+=flame*(.03+.06*uHarbor.y)*sin(10.1*uHarbor.x+.13*position.x);
   p.y+=flame*.04*sin(12.*uHarbor.x+3.9*position.x);
 }
 local=p;vec4 w=modelMatrix*vec4(p,1.);wp=w.xyz;nor=normalize(mat3(modelMatrix)*n);tint=paint;info=spec;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=`
in vec3 local,wp,nor,tint;in vec4 info;out vec4 pixel;
uniform vec3 cameraPosition;uniform vec4 uHarbor;
float inkHash(vec2 p){p=fract(p*vec2(.06371,.07339));p+=dot(p,p.yx+23.29);return fract(p.x*p.y);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(inkHash(i),inkHash(i+vec2(1,0)),f.x),mix(inkHash(i+vec2(0,1)),inkHash(i+1.),f.x),f.y);}
float wash(vec2 p){return .56*grain(p)+.28*grain(p*2.11+12.)+.16*grain(p*4.33+.4);}
void main(){
 float kind=info.x;vec3 N=normalize(nor),eye=normalize(cameraPosition-wp);
 vec3 L=normalize(vec3(-.57,.74,.32)),c=tint;float illumination=.29+.68*max(0.,dot(N,L))+.15*max(N.y,0.);
 vec2 atlas=local.xz+vec2(.37,.82)*local.y;
 float blot=wash(atlas*2.41),fleck=grain(atlas*57.+.6*blot);
 c*=.919+.116*blot+.040*fleck;
 float key=max(0.,dot(N,L)),inkEdge=pow(1.-abs(dot(N,eye)),4.);
 if(kind<.5){
   vec2 plane=vec2(local.x*.74+local.z*.64,local.y);
   float field=wash(plane*vec2(2.1,.69));
   float bedding=local.y*4.7+.80*plane.x+2.1*wash(plane*vec2(.76,1.53))+.44*sin(plane.x*.92-local.y*.53);
   float seam=1.-smoothstep(.027,.132,abs(sin(bedding+.64*field)));
   float joint=exp(-79.*abs(wash(plane*vec2(3.12,.69)+vec2(field,local.y*.31))-.45));
   float crest=smoothstep(.18,.72,N.y);
   float lichen=wash(local.xz*4.4+vec2(.41*local.y))+grain(local.xz*22.8)*.073;
   float moss=max(smoothstep(.51,.74,blot+.085*sin(bedding))*(.16+.80*info.y),crest*smoothstep(.34,.61,lichen)*.88);
   c=mix(c,mix(vec3(.085,.157,.062),vec3(.218,.286,.123),.34+.63*blot),moss*.88);
   c*=.67+.34*field+.17*smoothstep(.1,.65,sin(bedding))-.43*seam-.39*joint;
   c*=1.-.26*inkEdge;
   c+=vec3(.103,.104,.061)*exp(-64.*abs(wash(plane*vec2(2.64,.68)+vec2(2.3,local.y*.18))-.53))*(.2+.6*field);
 }else if(kind<1.5){
   c=mix(c*.75,c*vec3(1.19,1.08,.86),smoothstep(.20,.81,blot));
   float shadow=exp(-dot((local.xz-vec2(3.65,-1.12))*vec2(.8,1.19),(local.xz-vec2(3.65,-1.12))*vec2(.8,1.19)))*uHarbor.w;
   c*=1.-.64*shadow;
   float ridge=wash(local.xz*1.25+.47*blot);
   c*=.71+.38*smoothstep(.28,.62,ridge)+.18*blot;
   float soil=smoothstep(.38,.85,.38*blot+.71*ridge+.14*fleck);
   c=mix(c,vec3(.233,.210,.103),soil*.22);
   float path=abs(local.z-(.21-.43*(local.x-1.9)));
   float tread=(1.-smoothstep(.11,.40,path))*(1.-smoothstep(4.8,6.1,local.x))*smoothstep(1.62,2.2,local.x);
   c=mix(c,vec3(.185,.144,.073)*(.69+.43*blot),tread*.82);
   float margin=smoothstep(.71,1.,info.y);
   float gaps=smoothstep(.36,.65,blot+.091*fleck)*margin*.82;
   c=mix(c,vec3(.074,.110,.091)*(.73+.46*blot),gaps);
   c*=1.-.18*smoothstep(.73,.87,blot+fleck*.16);
 }else if(kind<2.5){
   c*=1.06+.14*blot;
 }else if(kind<3.5 || (kind>4.5&&kind<5.5)){
   vec2 wood=kind>4.5?vec2(local.z*3.5,local.x*26.):vec2(local.y*3.+local.z,local.x*16.+local.z*13.);
   float rings=sin(wood.y*5.1+.8*sin(wood.x*2.9)+2.4*wash(wood*vec2(.52,.83)));
   c*=.76+.31*wash(wood)+.14*smoothstep(-.8,.4,rings);
 }else if(kind<4.5){
   vec2 uv=info.zw;
   float veins=sin(96.*uv.x+.86*sin(uv.x*9.3)+1.4*uv.y);
   float rays=sin(401.*uv.x+1.34*sin(uv.y*6.1)+.62*blot);
   float bands=sin(48.*uv.y+3.7*uv.x+blot*1.8);
   float growth=1.-smoothstep(.025,.115,abs(sin(65.*uv.y+1.26*uv.x+blot*2.2)));
   float edge=smoothstep(.85,1.,uv.y);
   c*=.78+.16*veins*uv.y+.067*rays+.083*bands+.14*blot-.22*growth+.08*edge;
   c*=1.-.39*inkEdge;
   c+=vec3(.099,.065,.021)*pow(max(0.,dot(N,normalize(L+eye))),11.);
 }else if(kind>6.5 && kind<7.5){
   c+=vec3(.26,.19,.075)*pow(abs(dot(N,normalize(L+eye))),12.);
 }
 vec2 shadeUV=(local.xz-vec2(3.55,-.97))*vec2(.74,1.10);
 float roofShadow=(1.-smoothstep(.5,1.19,length(shadeUV)))*(1.-smoothstep(.40,1.38,local.y))*uHarbor.w;
 if(kind<7.5)c*=1.-.64*roofShadow;
 float source=clamp(1.-length((local-vec3(3.49,.25,-.99))*vec3(1.15,.92,1.17))/1.76,0.,1.);
 float dusk=clamp(uHarbor.z,0.,1.);
 vec3 warm=mix(vec3(1.046,1.02,.966),vec3(1.13,.87,.72),dusk);
 vec3 color=c*illumination*warm+vec3(.006,.010,.013)*(1.-max(0.,N.y));
 color+=vec3(.54,.072,.009)*pow(source,3.7)*(.87+.13*sin(uHarbor.x*7.2))*uHarbor.w;
 if((kind>7.5&&kind<8.5)||kind>10.5)color=tint*(1.18+.18*sin(uHarbor.x*8.+local.z));
 float dist=length(cameraPosition-wp),haze=clamp(1.-exp(-.006*max(0.,dist-15.)),0.,.39);
 color=mix(color,mix(vec3(.415,.497,.513),vec3(.49,.418,.40),dusk),haze);
 pixel=vec4(color,1.);
}`

const berths=[[0,0,0],[-17,.75,-12],[3,2.65,-30]]

export function createHarbors(){
 const root=new Node(),resources=[],uniforms=[]
 const names=['Walnut Quay','Bellflower Reach','Thistle Light']
 for(let i=0;i<3;i++){
   const block=new Batch(),site=croft(i),rng=random(785769+i*42120)
   land(block,site,i,rng);station(block,site,i,rng)
   const u={uHarbor:{value:[0,.4,0,i===0?1:0]}}
   const geometry=block.geometry(),surface=material({vertex,fragment,uniforms:u,cull:'none'})
   const node=new Node(geometry,surface);node.name=names[i];node.position=[...berths[i]]
   root.add(node);resources.push(geometry);uniforms.push(u)
 }
 function update(p={}){
   const time=p.time??0,wind=p.wind??.4,sun=p.sun??0
   for(let i=0;i<uniforms.length;i++)uniforms[i].uHarbor.value=[time,wind,sun,i===0?1:0]
 }
 return {root,update,dispose(){for(const geometry of resources)geometry.dispose()}}
}
