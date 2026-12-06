import {Geometry,Node,box,material,Texture} from '@clarity-js/gl'

const param=value=>({value})
const tau=2*Math.PI

// The four channels are independently periodic. The fine channels break up the
// emission on individual field lines. Broad fluctuations modulate entire folds.
function turbulence(){
 const size=256,pixels=new Uint8Array(size*size*4)
 let seed=189412
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const grids=[4,9,24,64,128].map(side=>({side,data:Float32Array.from({length:side*side},random)}))
 function sample(g,x,y){
  const fx=x*g.side,fy=y*g.side,ix=Math.floor(fx),iy=Math.floor(fy)
  const cell=(i,j)=>g.data[(j%g.side)*g.side+i%g.side]
  const ease=f=>f*f*(3-2*f)
  const tx=ease(fx-ix),ty=ease(fy-iy)
  return ((1-tx)*cell(ix,iy)+tx*cell(ix+1,iy))*(1-ty)+((1-tx)*cell(ix,iy+1)+tx*cell(ix+1,iy+1))*ty
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const at=4*(y*size+x),n=grids.map(g=>sample(g,x/size,y/size))
  pixels[at]=255*(.53*n[0]+.29*n[1]+.13*n[2]+.05*n[3])
  pixels[at+1]=255*(.58*n[2]+.29*n[3]+.13*n[4])
  pixels[at+2]=255*(.37*n[2]+.41*n[3]+.22*n[4])
  pixels[at+3]=255
 }
 return new Texture({width:size,height:size,data:pixels,format:'rgba8',filter:'linear',wrap:'repeat',mipmap:false})
}

const worldVertex=`
in vec3 position;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec3 cameraPosition;
out vec3 sight;
void main(){
 sight=position;
 vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
 gl_Position=vec4(clip.xy,clip.w*.99995,clip.w);
}`
const worldFragment=`
in vec3 sight; uniform sampler2D airNoise; uniform vec4 weather;
out vec4 pixel;
float hash(vec2 p){
 vec3 v=fract(vec3(p.x,p.y,p.x)*vec3(.1031,.11369,.13787));
 v+=dot(v,v.yzx+19.19);
 return fract((v.x+v.y)*v.z);
}
vec3 stars(vec2 plane,float scale,float threshold){
 vec2 grid=plane*scale,cell=floor(grid),f=fract(grid);
 float r=hash(cell+11.7),u=hash(cell+44.1),v=hash(cell+77.5);
 vec2 d=f-mix(vec2(.17),vec2(.83),vec2(u,v));
 float radius=mix(.046,.148,pow(hash(cell+1.8),5.));
 float dist=length(d);
 float core=1.-smoothstep(radius*.12,radius+.052,dist);
 float halo=exp(-dist*dist/(.004+radius*radius)*.55);
 float lum=(.36+.60*pow(hash(cell+19.),3.2))*step(threshold,r);
 return mix(vec3(.61,.79,1.),vec3(1.,.75,.66),hash(cell+28.1))*(core+halo*.12)*lum;
}
void main(){
 vec3 d=normalize(sight);float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.));
 vec2 p=vec2(az,el);
 vec3 haze=texture(airNoise,p*vec2(.73,.65)+vec2(.13,.32)).rgb;
 float dusk=exp(-abs(el)*4.8);
 vec3 col=mix(vec3(.035,.048,.087),vec3(.165,.181,.208),dusk);
 float lime=exp(-abs(el-.019)*9.5)*(.20+.80*pow(.5+.5*sin(az*3.7+.80*sin(az*5.)+weather.x*.015+1.1),2.));
 col+=vec3(.023,.185,.091)*lime*(.60+.8*haze.r)*(.38+.90*weather.z);
 float cap=clamp(el*1.25,0.,1.);col=mix(col,vec3(.037,.018,.085),cap*.62);
 float vapor=pow(clamp((haze.r-.33)*2.3,0.,1.),1.6);
 col+=vec3(.041,.021,.052)*vapor*(.3+.7*(1.-dusk));
 float rise=smoothstep(-.020,.14,el);
 vec2 skyGrid=vec2(az*cos(el*.48),el);
 col+=(stars(skyGrid,109.,.62)+stars(skyGrid+vec2(.32,.77),63.,.91))*rise;
 float grain=hash(floor(gl_FragCoord.xy))-.5;
 pixel=vec4(col+grain*.010,1.);
}`

function auroralMesh(){
 const columns=432,levels=25,position=[],indices=[]
 for(let band=0;band<4;band++){
  const start=position.length/3
  for(let k=0;k<=levels;k++)for(let i=0;i<=columns;i++){
   const h=k/levels
   position.push((i/columns-.5)*4.0,-.19+4.65*h*h,band)
   if(k>0&&i>0){const a=start+k*(columns+1)+i;indices.push(a-1,a,a-columns-1,a-1,a-columns-1,a-columns-2)}
  }
 }
 return new Geometry({attributes:{position:{size:3,data:new Float32Array(position)}},index:new Uint16Array(indices)})
}

const pathGLSL=`
vec4 polarPath(float u,float b,float t,float f,float detail){
 float phase=t*.102;
 float secondary=step(.8,b);
 float slow=sin(u*2.75-.52*phase)+.43*sin(u*5.6+.4*phase);
 float wave=7.20*u+.67*sin(3.2*u+phase*.32)+.84*phase;
 float az,el,energy,slant;
 if(f<.5){
  // An oblique curtain stretches away from the observer, turning back over
  // itself. The second branch crosses at a different apparent altitude.
  wave+=b*1.13;
  az=u+.170*sin(wave)+.036*sin(2.14*wave-.3*phase)+.025*slow;
  el=.243+.221*sin(1.95*u-.32+phase*.21)+.073*cos(wave-.32)+.030*cos(wave*2.19)+.018*detail;
  el+=b*.093+.032*b*sin(3.*u+1.50*b);
  energy=mix(1.,.27,secondary)*exp(-.34*b);
  slant=-.59;
 }else if(f<1.5){
  // A coronal fan: related nested folded pleats sweep towards magnetic zenith.
  wave=9.3*u+1.6*sin(u*3.4+.86*b+phase*.19)+b*1.42+phase*.94;
  az=u+.150*sin(wave)+.052*sin(wave*1.98+.25*b);
  el=.260+.190*cos(u*3.75+.62+phase*.16)+.078*sin(wave+.72)+.036*cos(wave*1.83)+.025*detail-b*.042;
  energy=exp(-.42*b)*.75;
  slant=.47;
 }else{
  // A steep, twisting rift with a detached, dimmer arc on its lower flank.
  float spiral=u*5.7+.38*sin(u*2.8-.71*phase)-phase*.39+b*.57;
  az=.040+.106*u+.172*sin(spiral)+.047*sin(spiral*2.37+1.64)+.019*sin(spiral*4.19)+.042*b;
  el=.338+.47*u+.060*sin(u*5.4+phase*.26)+.034*cos(spiral*2.1)+.015*detail+b*.044;
  energy=mix(1.04,.37,secondary)*exp(-.40*b)*smoothstep(-.86,-.46,u)*(1.-smoothstep(1.23,1.87,u));
  slant=-.76;
 }
 el=max(.026,el);
 return vec4(az,el,energy,slant);
}`

// A low-pass angular integral of the same folds, used for rough lake reflections.
export const auroraReflectionGLSL=pathGLSL+`
vec3 auroraWater(vec3 rd,float t,float formation,float intensity){
 rd=normalize(rd);
 float az=atan(rd.x,-rd.z),alt=asin(clamp(rd.y,-1.,1.));
 float dusk=exp(-abs(alt)*4.8);
 vec3 col=mix(vec3(.035,.048,.087),vec3(.165,.181,.208),dusk);
 float lime=exp(-abs(alt-.019)*9.5)*(.20+.80*pow(.5+.5*sin(az*3.7+.80*sin(az*5.)+t*.015+1.1),2.));
 col+=vec3(.025,.198,.091)*lime*(.38+.90*intensity);
 float light=0.;
 for(int i=0;i<9;i++){
  float u=az+(float(i)-4.)*.085;
  if(formation>1.5)u=-.72+float(i)*.18;
  vec4 q=polarPath(u,0.,t,formation,0.);
  float dist=1./tan(q.y),h=tan(alt)*dist-1.;
  float offset=q.x+q.w*max(h,0.)/dist-az;
  float side=exp(-offset*offset*150.);
  float edge=exp(-h*h*18.);
  float tail=exp(-max(h,0.)*1.6)*smoothstep(-.30,.06,h);
  light+=side*(.90*edge+.77*tail)*.42*q.z*smoothstep(.018,.083,q.y);
 }
 return col+vec3(.82,.13,.50)*(.06+1.46*intensity)*light;
}`

const emissionVertex=`
in vec3 position; uniform mat4 projectionMatrix,viewMatrix; uniform vec3 cameraPosition;
uniform sampler2D airNoise;uniform vec4 weather;
out vec4 flux;out vec3 optical;
${pathGLSL}
void main(){
 float u=position.x,h=position.y,b=position.z,t=weather.x,f=weather.y;
 float phase=t*.102;
 float detail=texture(airNoise,vec2(u*.77+.051*b+phase*.010,b*.27+.093*phase)).g-.5;
 vec4 fold=polarPath(u,b,t,f,detail);
 float az=fold.x,el=fold.y,energy=fold.z,slant=fold.w;
 float slow=sin(u*2.75-.52*phase)+.43*sin(u*5.6+.4*phase);
 float dist=1./tan(el);
 float ridge=sin(u*44.+slow*.67+phase)+.52*sin(u*101.-phase*.42+b*.83);
 float ripple=detail*.082+.019*ridge+.016*sin(u*37.+1.6*sin(u*14.+phase)+phase);
 float height=h+ripple;
 vec3 p=vec3(sin(az)*dist+slant*max(height,0.),1.+height,-cos(az)*dist+.77*max(height,0.));
 vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+normalize(p)*5.,1.);
 gl_Position=vec4(clip.xy,clip.w*.99991,clip.w);
 flux=vec4(u,h,b,energy);
 optical=vec3(el,az,detail);
}`
const emissionFragment=`
in vec4 flux;in vec3 optical;uniform sampler2D airNoise; uniform vec4 weather;out vec4 pixel;
void main(){
 float u=flux.x,h=flux.y,b=flux.z,t=weather.x,phase=t*.075;
 // The flux tubes are tall and thin. Their brightness is correlated through
 // altitude, while the broad curtain drifts and slowly changes folds.
 float lift=max(h,0.);
 float bend=.008*lift*sin(u*9.+t*.12+b)+.003*sin(lift*3.+t*.16);
 vec2 q=vec2(u+b*.27+bend+t*.0027,b*.193+t*.014+.032*lift);
 vec4 rough=texture(airNoise,q*vec2(2.37,.45));
 vec4 thread=texture(airNoise,q*vec2(7.7,1.1));
 vec4 broad=texture(airNoise,vec2(.35*u+.17*b,.14*t*.07+.11*lift+.31*b));
 float filaments=.53+.36*rough.g+.42*smoothstep(.42,.77,thread.g)+.14*pow(thread.b,2.);
 float localGain=.60+.76*smoothstep(.27,.73,broad.r);
 float stem=exp(-lift*(1.25+.68*(1.-broad.r)))*smoothstep(-.155,.075,h);
 float lower=exp(-pow((h-.035)/(.050+.055*rough.r),2.));
 float skirt=exp(-pow((h+.009)/.245,2.));
 float penumbra=exp(-pow((h+.002)/.125,2.));
 float under=smoothstep(-.19,-.07,h);
 float upper=1.-smoothstep(2.25,4.10,h);
 float fade=smoothstep(.018,.083,optical.x);
 float I=flux.w*localGain*fade*under*upper*(.06+1.46*weather.z);
 vec3 veil=mix(vec3(.55,.072,.305),vec3(.37,.080,.40),smoothstep(.16,1.80,lift));
 vec3 col=veil*stem*filaments+.20*skirt*vec3(.87,.09,.42);
 col+=vec3(.74,.50,.48)*lower*(.13+1.02*smoothstep(.33,.71,rough.g))+vec3(.33,.043,.20)*penumbra*.34;
 pixel=vec4(col*I*.86,0.);
}`

// Forward-scattered light extends beyond the emitting layer. Accumulate soft
// angular splats sampled along the physical curtain for a low frequency halo.
function glowGeometry(){
 const locations=[]
 for(let b=0;b<4;b++)for(let k=0;k<2;k++)for(let i=0;i<113;i++)locations.push((i/112-.5)*4,b,k)
 return new Geometry({attributes:{position:{size:2,data:[-1,-1,1,-1,1,1,-1,1]},sampleAt:{size:3,data:new Float32Array(locations),instanced:true}},
 index:new Uint16Array([0,1,2,0,2,3]),instances:locations.length/3})
}
const haloVertex=`
in vec2 position;in vec3 sampleAt;uniform vec4 weather;uniform vec3 cameraPosition;
uniform mat4 projectionMatrix,viewMatrix;uniform sampler2D airNoise;
out vec2 falloff;out float brightness;out vec3 direction;
${pathGLSL}
void main(){
 float t=weather.x,u=sampleAt.x,b=sampleAt.y,layer=sampleAt.z;
 vec4 n=texture(airNoise,vec2(.49*u+.1*b,.013*t+.28*b));
 vec4 q=polarPath(u,b,t,weather.y,n.g-.5);
 float dist=1./tan(q.y),height=.05+.58*layer+.17*(n.r-.5);
 vec3 dir=normalize(vec3(sin(q.x)*dist+q.w*height,1.+height,-cos(q.x)*dist+.77*height));
 vec3 side=normalize(cross(dir,vec3(0.,1.,0.))),up=normalize(cross(side,dir));
 float width=.108+.096*layer+.041*n.g,depth=.096+.108*layer+.051*n.r;
 vec3 p=dir+side*width*position.x+up*depth*position.y;
 vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+p*5.,1.);
 gl_Position=vec4(clip.xy,clip.w*.99993,clip.w);
 falloff=position;direction=p;
 brightness=q.z*smoothstep(.03,.085,q.y)*(.026+.32*weather.z)*(.40+.47*n.r)*(1.-.34*layer);
}`
const haloFragment=`
in vec2 falloff;in float brightness;in vec3 direction;uniform sampler2D airNoise;uniform vec4 weather;out vec4 pixel;
void main(){
 float g=dot(falloff,falloff);if(g>1.)discard;
 vec3 rd=normalize(direction);vec2 coords=vec2(atan(rd.x,-rd.z),asin(clamp(rd.y,-1.,1.)));
 vec3 n=texture(airNoise,coords*vec2(.72,.95)+vec2(weather.x*.008,0.)).rgb;
 float plume=exp(-g*3.5)*(1.-smoothstep(.45,1.,g))*(.59+.83*n.r+.21*n.g);
 pixel=vec4(vec3(.54,.11,.26)*plume*brightness,0.);
}`

export function createAurora(){
 const root=new Node(),noise=turbulence(),weather=param([0,0,.74,0])
 const uniforms={weather,airNoise:param(noise)}
 const shell=new Geometry({attributes:{position:{size:3,data:box(2,2,2)}}})
 const sky=new Node(shell,material({vertex:worldVertex,fragment:worldFragment,uniforms,cull:'none',depthTest:false,depthWrite:false}))
 sky.name='Arctic air and star field';sky.cull=false;sky.order=-5000
 const glow=glowGeometry()
 const halo=new Node(glow,material({vertex:haloVertex,fragment:haloFragment,uniforms,cull:'none',blend:'add',depthWrite:false}))
 halo.name='Polar atmospheric scattering';halo.order=-4950;halo.cull=false
 const pleats=auroralMesh()
 const emission=new Node(pleats,material({vertex:emissionVertex,fragment:emissionFragment,uniforms,cull:'none',blend:'add',depthWrite:false}))
 emission.name='Folded oxygen and nitrogen emission curtains';emission.cull=false;emission.order=-4900
 root.add(sky,halo,emission)
 return {root,ready:Promise.resolve(),update(s){weather.value=[s.time??0,s.formation??0,s.intensity??.74,0]},dispose(){shell.dispose();pleats.dispose();glow.dispose();noise.dispose()}}
}
