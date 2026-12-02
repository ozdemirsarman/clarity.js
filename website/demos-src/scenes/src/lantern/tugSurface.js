import {Geometry,Node,material} from '@clarity-js/gl'
import {wave} from './waterShade.js'

const solidVertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uTug;
out vec3 hullP,worldP,surfNormal,basePaint;out float finish;
void main(){
  vec3 p=position,n=normal;
  if(spec.x>6.5&&spec.x<7.5){
    float f=spec.y,w=spec.z,phase=f*6.9-uTug.x*(3.6+uTug.z*.9);
    p.x+=f*(.052+.014*uTug.z)*sin(phase+w*.65);
    p.y+=f*.024*cos(.85*phase+.8*w);n.z+=f*.72*cos(phase+w*.65);
  }
  vec4 world=modelMatrix*vec4(p,1.);
  hullP=p;worldP=world.xyz;surfNormal=normalize(mat3(modelMatrix)*n);basePaint=paint;finish=spec.x;
  gl_Position=projectionMatrix*viewMatrix*world;
}`
const solidFragment=`
in vec3 hullP,worldP,surfNormal,basePaint;in float finish;
uniform vec4 uTug,uMotion;uniform vec3 cameraPosition;out vec4 pixel;
${wave}
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float rounded(vec2 point,vec2 dims,float r){vec2 d=abs(point)-dims+r;return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-r;}
float cover(vec3 o,vec3 d,float height,vec2 center,vec2 extent,float corner,float penumbra){
  float t=(height-o.y)/max(.20,d.y);
  vec2 at=o.xz+d.xz*t-center;
  return (1.-smoothstep(-.015,penumbra,rounded(at,extent,corner)))*smoothstep(.015,.11,t);
}
void main(){
  if(finish>8.5&&finish<9.5){
    vec2 sideUV=vec2(min(abs(hullP.z-.001),abs(hullP.z-.355)),hullP.y-.817);
    vec2 frontUV=vec2(abs(hullP.x)-.194,hullP.y-.815);
    if((abs(hullP.x)>.405 && rounded(sideUV,vec2(.139,.182),.065)<0.) ||
       (hullP.z>.598 && rounded(frontUV,vec2(.165,.183),.064)<0.))discard;
  }
  float night=smoothstep(.49,1.,uTug.y),dusk=sin(clamp(uTug.y,0.,1.)*3.14159),storm=uTug.z;
  vec3 n=normalize(surfNormal),v=normalize(cameraPosition-worldP);
  vec3 l=normalize(mix(vec3(-.45,.91,.56),vec3(-.85,.31,.37),dusk));
  vec3 localL=vec3(uMotion.y*l.x-uMotion.x*l.z,l.y,uMotion.x*l.x+uMotion.y*l.z);
  float cabin=cover(hullP,localL,1.19,vec2(0.,.155),vec2(.523,.589),.145,.041);
  float stackShade=cover(hullP,localL,1.81,vec2(-.096,-.121),vec2(.117),.110,.058);
  float shadow=1.-max(.72*cabin,.61*stackShade)*(1.-.58*storm);
  float NdotL=max(0.,dot(n,l)),sky=.5+.5*n.y,facing=clamp(dot(n,v),0.,1.);
  vec3 sun=mix(vec3(1.17,1.025,.831),vec3(1.57,.737,.353),dusk);
  sun=mix(sun,vec3(.675,.788,.891),.72*storm);
  vec3 ambient=mix(vec3(.18,.276,.277),vec3(.576,.657,.671),sky);
  ambient=mix(ambient,vec3(.19,.292,.328),.40*storm);
  float bevel=pow(1.-facing,4.5),h=clamp(dot(n,normalize(v+l)),0.,1.);
  float grain=hash(floor(hullP*337.));
  vec3 col=basePaint*(ambient+sun*(.10+.69*NdotL+.10*smoothstep(-.085,.12,dot(n,l)))*shadow);
  col*=.966+.060*grain;
  if(finish<.5){
    float enamel=pow(h,42.);
    col+=sun*(.23*enamel+.032*bevel)*shadow;
    float seam=1.-smoothstep(.002,.028,abs(hullP.y-.475));
    col*=1.-.059*seam;
  }else if(finish<1.5){
    float fiber=sin(hullP.z*312.+sin(hullP.x*11.9)*1.6+sin(hullP.x*21.+hullP.z*18.));
    col*=.93+.060*fiber+.03*grain;
    col+=sun*.10*pow(h,27.)*shadow;
  }else if(finish<2.5){
    col+=sun*.51*pow(h,63.)*shadow+vec3(.116,.114,.088)*bevel;
  }else if(finish<3.5){
    col+=vec3(.05,.057,.050)*pow(h,10.)*shadow;
  }else if(finish<4.5){
    vec3 refl=reflect(-v,n);
    float brightSky=smoothstep(-.23,.47,refl.y),ripple=.5+.5*sin(refl.x*6.5+refl.z*4.1);
    float canopy=smoothstep(-.125,.072,refl.y-(-.038+.06*sin(11.*refl.x+4.*refl.z)+.041*sin(21.*refl.z-8.*refl.x)));
    vec3 glass=mix(vec3(.018,.150,.127),vec3(.111,.543,.526),.21+.49*canopy+.30*brightSky);
    glass+=vec3(.078,.123,.097)*pow(clamp(dot(refl,normalize(vec3(-.65,.47,.38))),0.,1.),6.);
    glass*=.90+.09*ripple+.09*smoothstep(.61,.99,hullP.y);
    col=mix(col,glass,.79)+vec3(.27,.31,.22)*bevel+sun*.83*pow(h,86.)*shadow;
  }else if(finish<5.5){
    col*=.93+.097*grain;
  }else if(finish<6.5){
    col=basePaint*(1.03+.69*night+.07*bevel);
  }
  float waterBounce=pow(max(0.,1.-abs(n.y)),1.3)*(1.-smoothstep(.12,.65,hullP.y));
  col+=vec3(.012,.045,.036)*waterBounce*(1.-night);
  vec3 moon=basePaint*(vec3(.126,.204,.269)+vec3(.155,.202,.286)*max(0.,dot(n,normalize(vec3(-.56,.58,-.42)))));
  float spill=exp(-5.4*distance(hullP,vec3(0.,.87,.64)))+.82*exp(-6.3*distance(hullP,vec3(.43,.83,.12)))+.82*exp(-6.3*distance(hullP,vec3(-.43,.83,.12)));
  moon+=basePaint*vec3(.94,.418,.118)*spill+vec3(.047,.073,.094)*bevel;
  if(finish>3.5&&finish<4.5){
    float glow=.69+.22*smoothstep(.60,.99,hullP.y)+.06*sin(hullP.z*8.+hullP.x*9.);
    moon=mix(vec3(.81,.368,.089),vec3(1.22,.760,.264),glow)+.06*bevel;
  }
  if(finish>5.5&&finish<6.5)moon=basePaint*(2.36+.1*sin(uTug.x*3.2));
  if(finish>9.5){
    col=basePaint*(vec3(.419,.394,.312)+vec3(.76,.714,.536)*max(0.,dot(n,normalize(vec3(-.44,.64,.62)))));
    vec3 bulb=vec3(.217,.905,.206)-hullP;
    float lampLight=.42+.95*max(0.,dot(n,normalize(bulb)))*exp(-1.7*length(bulb));
    moon=basePaint*(vec3(.278,.188,.091)+vec3(1.59,.979,.386)*lampLight);
  }
  if(finish>8.5&&finish<9.5&&dot(n,v)<0.){
    vec3 lining=mix(vec3(.054,.121,.110),vec3(.213,.251,.184),smoothstep(.61,1.07,hullP.y));
    col=lining*(.88+.105*grain);
    moon=lining*vec3(1.06,.69,.31)+vec3(.093,.049,.012);
  }
  float seaLevel=.025+swell(worldP.xz,uTug.x,storm);
  float immersion=seaLevel-worldP.y;
  float wet=smoothstep(-.028,.014,immersion),depth=max(0.,immersion);
  vec3 tide=mix(vec3(.012,.102,.102),vec3(.019,.057,.082),storm);
  vec3 soaked=col*vec3(.32,.50,.48);
  col=mix(col,mix(tide,soaked,exp(-19.*depth)),wet);
  moon=mix(moon,mix(vec3(.006,.024,.035),moon*.47,exp(-14.*depth)),wet);
  float sparkle=.5+.5*sin(worldP.z*17.1+worldP.x*4.9+2.2*uTug.x)*sin(worldP.x*8.3-worldP.z*2.4-uTug.x);
  float meniscus=(1.-smoothstep(.003,.021,abs(immersion-.002)))*(.11+.48*smoothstep(.31,.81,sparkle));
  col=mix(col,vec3(.467,.690,.629),meniscus);moon=mix(moon,vec3(.088,.189,.214),meniscus);
  pixel=vec4(mix(col,moon,.91*night),1.);
}`
export function tugFinish(uniforms){return material({vertex:solidVertex,fragment:solidFragment,uniforms,cull:'none'})}

const windowFragment=`
in vec3 hullP,worldP,surfNormal,basePaint;in float finish;
uniform vec4 uTug,uMotion;uniform vec3 cameraPosition;out vec4 pixel;
void main(){
  vec3 n=normalize(surfNormal),v=normalize(cameraPosition-worldP),r=reflect(-v,n);
  float night=smoothstep(.40,1.,uTug.y),fresnel=pow(1.-abs(dot(n,v)),3.4);
  float bank=.047*sin(10.5*r.x+5.3*r.z)+.027*sin(21.2*r.z-4.1*r.x);
  float sky=smoothstep(-.10+bank,.09+bank,r.y),crest=smoothstep(.09,.72,r.y);
  vec3 reflectSky=mix(vec3(.027,.162,.152),vec3(.122,.58,.543),sky);
  reflectSky+=vec3(.104,.135,.104)*crest;
  float vertical=dot(hullP.xz,vec2(.867,.73))+(hullP.y-.808)*.35;
  float film=cos((vertical+.02*sin(vertical*18.))*53.);
  reflectSky+=vec3(.049,.067,.055)*smoothstep(.70,.99,film)*smoothstep(.54,1.046,hullP.y);
  float glare=pow(max(0.,dot(r,normalize(vec3(-.65,.49,.43)))),15.);
  vec3 c=reflectSky+vec3(.29,.306,.236)*fresnel+vec3(.42,.367,.223)*glare;
  c=mix(c,vec3(.118,.189,.222)+vec3(.088,.107,.111)*sky+.1*fresnel,.92*night);
  float opacity=mix(.49+.23*sky+.16*fresnel,.22+.30*fresnel,night);
  pixel=vec4(c,opacity);
}`
export function glassFinish(uniforms){
  return material({vertex:solidVertex,fragment:windowFragment,uniforms,cull:'none',blend:'alpha',depthWrite:false})
}

const airVertex=`
in vec3 position;in vec4 particle;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uTug,uMotion;
out vec2 uv;out float phase,kind,life;out vec3 tone;
void main(){
  kind=particle.x;phase=particle.y*51.3;
  float speed=min(abs(uTug.w)*.31,1.);float t=uTug.x;
  float a=fract(particle.y+t*(.29+.09*speed));
  vec3 p;float radius;
  tone=vec3(.53,.57,.54);
  if(kind<.5){
    p=vec3(-.096+.096*a*a+.036*a*sin(a*8.+phase),1.82+.99*a,-.126-(.33+.76*speed)*a*a);
    radius=.047+.142*a;life=.27*sin(a*3.14159)*(.55+.45*speed);tone=mix(vec3(.47,.464,.406),vec3(.86,.87,.83),a);
  }else if(kind<1.5){
    a=(uMotion.w-.39*particle.y)*1.02;
    float f=clamp(a,0.,1.);
    p=vec3(.108+.119*f*f+.046*f*sin(8.*f+phase),1.631+f*.98,-.211-.49*f*f);
    radius=.039+.150*f;life=sin(f*3.14159)*.57*step(0.,a)*step(a,1.);
    tone=mix(vec3(.91,.91,.80),vec3(.81,.865,.88),f);
  }else{
    p=position;radius=kind<2.5?.27:.15;
    tone=kind<2.5?vec3(1.21,.729,.258):(kind<3.5?vec3(1.22,.079,.033):vec3(.116,1.08,.414));
    life=smoothstep(.48,.94,uTug.y);
  }
  vec4 eye=viewMatrix*modelMatrix*vec4(p,1.);
  uv=particle.zw;eye.xy+=uv*radius;gl_Position=projectionMatrix*eye;
}`
const airFragment=`
in vec2 uv;in float phase,kind,life;in vec3 tone;uniform vec4 uTug;out vec4 pixel;
void main(){
  if(life<.001)discard;
  float r=length(uv),opacity;
  if(kind<1.5){
    float edge=.86+.09*sin(phase+uv.x*6.+uv.y*2.+uTug.x*.59)+.082*sin(phase*1.9+uv.y*8.-uv.x*4.);
    opacity=(1.-smoothstep(.22,edge,r))*life;
  }else{
    opacity=exp(-5.4*r*r)*(1.-smoothstep(.58,1.,r))*.39*life;
  }
  if(opacity<.002)discard;
  pixel=vec4(tone,opacity);
}`
export function createTugAir(uniforms){
  const positions=[],props=[]
  const sprite=(kind,seed,at=[0,0,0])=>{
    for(const uv of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      positions.push(...at);props.push(kind,seed,...uv)
    }
  }
  for(let i=0;i<8;i++)sprite(0,i/8)
  for(let i=0;i<6;i++)sprite(1,i/6)
  sprite(2,0,[0,1.313,.759]);sprite(3,0,[-.47,1.080,.211]);sprite(4,0,[.47,1.080,.211])
  const geometry=new Geometry({attributes:{position:{size:3,data:new Float32Array(positions)},particle:{size:4,data:new Float32Array(props)}}})
  const node=new Node(geometry,material({vertex:airVertex,fragment:airFragment,uniforms,cull:'none',blend:'alpha',depthWrite:false}))
  node.name='Stack exhaust, brass whistle steam and navigation lantern halos';node.cull=false;node.order=14
  return node
}
