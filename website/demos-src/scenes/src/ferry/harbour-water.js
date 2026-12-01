import { Geometry, LIGHTS, Node, box, material } from '@clarity-js/gl'

const skyNoise = /* glsl */ `
float noiseHash(vec2 p) {
  vec3 k=fract(p.xyx*vec3(.1031,.1030,.0973)); k+=dot(k,k.yxz+33.33);
  return fract((k.x+k.y)*k.z);
}
float skyNoise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(noiseHash(i),noiseHash(i+vec2(1,0)),f.x),
             mix(noiseHash(i+vec2(0,1)),noiseHash(i+1.),f.x),f.y);
}
float cloudField(vec2 uv){
  return .51*skyNoise(uv)+.27*skyNoise(uv*2.12+7.2)+.15*skyNoise(uv*4.19+3.)+.07*skyNoise(uv*8.5);
}
`

const vertex = /* glsl */ `
in vec3 position;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vWorld; out float vDepth;
void main(){
  vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz;
  vec4 v=viewMatrix*w; vDepth=-v.z; gl_Position=projectionMatrix*v;
}`

export function createEveningSky(lights, uniforms){
  const sky = material({
    vertex, cull:'none', depthWrite:false,
    uniforms:{...lights.uniforms,...uniforms},
    fragment: /* glsl */ `
in vec3 vWorld; in float vDepth; out vec4 o;
uniform float uHarbourTime; uniform vec3 cameraPosition;
${LIGHTS}
${skyNoise}
void main(){
  vec3 d=normalize(vWorld-cameraPosition);
  vec3 sunDir=normalize(vec3(-.87,.135,-.60));
  float sun=clamp(dot(d,sunDir),0.,1.);
  float h=max(d.y,0.);
  vec3 horizon=mix(vec3(.38,.29,.35),vec3(1.48,.46,.20),pow(sun,8.));
  vec3 col=mix(horizon,vec3(.104,.135,.24),smoothstep(-.04,.59,h));
  col=mix(col,vec3(.03,.09,.18),smoothstep(.35,.95,h));
  col+=vec3(.53,.23,.09)*pow(sun,180.);
  float halo=pow(sun,970.); col+=vec3(.7,.34,.12)*halo;
  float disk=smoothstep(.999855,.99994,sun);
  col+=vec3(3.3,1.7,.64)*disk;
  vec2 skyUV=d.xz/(.18+max(.0,d.y));
  vec2 drift=vec2(uHarbourTime*.003,0.);
  float clouds=cloudField(skyUV*vec2(.87,2.3)+drift+vec2(2.4,4.8));
  float wisps=cloudField(skyUV*vec2(1.45,5.)+drift);
  float bands=smoothstep(.42,.69,clouds+.085*wisps)*smoothstep(-.02,.045,d.y);
  vec3 shadow=mix(vec3(.165,.13,.205),vec3(.50,.235,.22),pow(sun,8.));
  shadow+=vec3(.48,.194,.07)*smoothstep(.43,.59,clouds)*(1.-smoothstep(.59,.70,clouds))*pow(sun,8.);
  col=mix(col,shadow,bands*.75);
  col+=vec3(1.,.57,.29)*disk*.86;
  o=vec4(finish(col,0.),1.);
}`,
  })
  const node=new Node(new Geometry({attributes:{position:{data:new Float32Array(box(380,260,380))}}}),sky)
  node.order=-100
  node.cull=false
  return node
}

export function createWater(lights, uniforms) {
  const program=material({
    vertex: /* glsl */ `
in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform float uHarbourTime;
out vec3 vWorld; out float vDepth;
void main(){
  vec4 w=modelMatrix*vec4(position,1.); float t=uHarbourTime;
  w.y+=.051*sin(w.x*.71+w.z*.34+t*1.05)+.037*sin(w.z*.82-w.x*.18-t*.87);
  vec4 v=viewMatrix*w; vWorld=w.xyz; vDepth=-v.z; gl_Position=projectionMatrix*v;
}`,
    fragment: /* glsl */ `
in vec3 vWorld; in float vDepth; out vec4 o;
uniform float uHarbourTime; uniform vec4 uShip; uniform vec3 cameraPosition;
${LIGHTS}
${skyNoise}
float slope(vec2 p,float t) {
 float broad=.63*sin(dot(p,vec2(.68,.89))+t*.86+1.13*sin(p.x*.31-t*.21));
 broad+=.38*sin(dot(p,vec2(-.31,1.6))-t*1.24+.82*sin(p.x*.48+p.y*.36));
 broad+=.21*sin(dot(p,vec2(.52,3.38))+t*1.62+1.1*sin(p.x*.62));
 broad+=.095*sin(dot(p,vec2(-.39,6.37))-t*2.14+1.9*sin(p.x*.83+p.y*.19));
 float wind = .77*sin(p.x*.68+p.y*.37+t*.33)+.32*sin(p.x*1.83-p.y*.61);
 broad+=.074*sin(dot(p,vec2(1.43,9.35))+t*2.52+3.7*wind);
 broad+=.033*sin(dot(p,vec2(-2.8,16.5))-t*3.31+5.8*wind);
 return broad;
}
float glimmer(vec2 p,float lx,float width,float drift){
  float path=lx+(p.y+9.)*drift;
  float dx=p.x-path;
  return exp(-dx*dx/max(.03,width*width)) * smoothstep(-9.8,-7.8,p.y);
}
void main(){
  vec2 p=vWorld.xz; float t=uHarbourTime;
  vec2 waveSpace=p*1.67;
  float a=slope(waveSpace,t);
  float b=slope(waveSpace+vec2(.15,.0),t);
  float c=slope(waveSpace+vec2(.0,.15),t);
  vec3 N=normalize(vec3((a-b)*.95,1.,(a-c)*.95));
  vec3 V=normalize(cameraPosition-vWorld);
  vec2 capillaryP=p*vec2(7.4,14.6);
  float capillary=sin(capillaryP.y+t*3.7+1.2*sin(capillaryP.x+.8*t)+2.1*sin(capillaryP.x*.17+p.y*.8));
  float aa=1.-smoothstep(.3,1.6,fwidth(capillaryP.y));
  N.x+=.030*capillary*aa;
  N.z+=.084*capillary*aa;
  N=normalize(N);
  vec3 R=reflect(-V,N);
  float horizon=1.-smoothstep(.025,.6,R.y);
  vec3 col=mix(vec3(.012,.047,.071),vec3(.037,.113,.132),horizon);
  float skyward=.5+.5*sin(p.y*.32+p.x*.17+.9*sin(p.x*.21)+t*.18);
  col+=vec3(.010,.024,.031)*skyward+.008*a;
  float band=smoothstep(-.21,.5,a)*smoothstep(.03,.57,N.z+.18*N.x);
  float glint=smoothstep(-.012,.26,N.z+.18*N.x)*smoothstep(-.08,.58,a);
  float chips=smoothstep(-.28,.58,sin(p.y*8.+sin(p.x*2.4+t*.61)*1.18-t*2.45));
  float farFade=1.-smoothstep(10.,68.,p.y);
  float sunset=pow(max(0.,dot(normalize(R+vec3(0.,.12,0.)),normalize(vec3(-.87,.155,-.60)))),12.);
  col+=vec3(.71,.28,.11)*glint*sunset*(.12+.88*chips);
  float shimmer=0.;
  for(int i=0;i<12;i++){
    float lamp=-55.+float(i)*8.;
    float width=.34+.045*max(.0,p.y+9.);
    float offset=1.8*N.x + .73*sin(p.y*.47+p.x*.42+t);
    shimmer+=glimmer(p+vec2(offset,0.),lamp,width,.33);
  }
  float broken=glint*(.27+.73*chips);
  col+=vec3(1.98,.79,.20)*shimmer*broken*farFade;
  vec2 rel=p-uShip.xy;
  vec2 f=vec2(cos(uShip.z),sin(uShip.z)), side=vec2(-f.y,f.x);
  float along=dot(rel,f), across=dot(rel,side);
  float stern=-along-5.9;
  float trail=exp(-abs(abs(across)-(.85+.20*max(stern,0.)))*1.9)
      *smoothstep(-1.,1.45,stern)*(1.-smoothstep(3.,25.,stern));
  float turbulence=exp(-across*across*.65)*exp(-max(0.,stern)*.20)*smoothstep(-.75,.8,stern);
  float disturbance=clamp(abs(uShip.w)*.24,0.,1.);
  float foam=disturbance*(trail*(.24+.70*chips)+turbulence*smoothstep(.20,.86,skyNoise(p*3.2+vec2(t*.5,0.))));
  col=mix(col,vec3(.63,.80,.76),clamp(foam*.83,0.,.81));
  // Ray intersections with a simplified quay and moving ferry break the waterfront
  // and illuminated cabin reflections into actual wave-dependent silhouettes.
  if(R.z<-.03){
    float rayLength=(-18.5-p.y)/R.z;
    vec3 hit=vWorld+R*rayLength;
    float buildingHeight=7.2+1.1*sin(floor(hit.x/5.)*2.3);
    float skyline=smoothstep(-.15,.65,hit.y)*(1.-smoothstep(buildingHeight-.9,buildingHeight+.6,hit.y));
    float windowRow=step(.54,fract(hit.y*.65)) * step(.52,fract(hit.x*.98));
    float warmth=step(.63,noiseHash(floor(hit.xz+vec2(0.,hit.y*2.))));
    vec3 front=vec3(.026,.047,.052)+vec3(.36,.173,.053)*windowRow*warmth*.38;
    col=mix(col,front,skyline*.22);
  }
  float nearHull=exp(-pow(max(abs(along)-4.25,0.)*.55,2.)) * exp(-pow((abs(across)-1.)*.66,2.));
  col*=1.-.43*nearHull;
  float transverse=dot(R.xz,side);
  if(abs(transverse)>.03){
    float reflectionDistance=(sign(across)*1.27-across)/transverse;
    vec3 impact=vWorld+R*reflectionDistance;
    float sx=dot(impact.xz-uShip.xy,f);
    float roof=2.39-smoothstep(3.60,5.45,abs(sx))*1.62;
    float visible=smoothstep(.03,.25,reflectionDistance)*smoothstep(.04,.24,impact.y)
       *(1.-smoothstep(roof-.08,roof+.15,impact.y))*(1.-smoothstep(4.86,5.56,abs(sx)));
    float deckWindow=step(.22,fract(sx*1.71))*smoothstep(.82,1.02,impact.y)*(1.-smoothstep(1.45,1.61,impact.y));
    vec3 mirrored=mix(vec3(.011,.032,.035),vec3(.22,.16,.095),smoothstep(.73,.85,impact.y));
    mirrored+=vec3(.85,.46,.14)*deckWindow;
    col=mix(col,mirrored,visible*.35);
  }
  float ferryLamps=exp(-pow(max(abs(along)-3.5,0.),2.)*.5)
      * exp(-abs(abs(across)-2.35)*.6);
  col+=vec3(.76,.29,.063)*ferryLamps*broken;
  // The ragged sun road narrows toward its source. Its broken horizontal
  // facets come from intersecting capillary and gravity-wave crests.
  vec2 sunAxis=normalize(vec2(-.87,-.6)), crossAxis=vec2(-sunAxis.y,sunAxis.x);
  float road=abs(dot(p-cameraPosition.xz,crossAxis)+1.80*N.x);
  float lengthToEye=length(p-cameraPosition.xz);
  float pathWidth=.11+lengthToEye*.145;
  float lay=exp(-road*road/(pathWidth*pathWidth));
  float micro=smoothstep(.25,.79,capillary*.54+.50+sin(p.x*2.77+p.y*2.18+t)*.13);
  float ridge=smoothstep(.05,.40,N.z+.33*N.x)*smoothstep(-.1,.57,a);
  col+=vec3(1.73,.59,.14)*lay*ridge*micro*(.62+.38*aa);
  float hullSide=abs(across)-(1.21*(1.-smoothstep(3.,5.5,abs(along))));
  float hullContact=exp(-max(0.,hullSide)*8.)*smoothstep(-.13,.12,hullSide)
     *(1.-smoothstep(4.82,5.67,abs(along)));
  float bowPulse=.35+.65*smoothstep(-.2,.7,capillary+sin(p.x*4.9+p.y*2.2+t)*.6);
  col+=vec3(.32,.43,.40)*hullContact*bowPulse*(.22+.68*disturbance);

  o=vec4(finish(max(col,vec3(.002)),vDepth),1.);
}`,
    uniforms:{...lights.uniforms,...uniforms},cull:'none',
  })
  const p=[], nx=134, nz=82
  for(let iz=0;iz<nz;iz++){
    const z=-34+iz*1.5
    for(let ix=0;ix<nx;ix++){
      const x=-101+ix*1.5
      p.push(x,0,z,x,0,z+1.5,x+1.5,0,z, x+1.5,0,z,x,0,z+1.5,x+1.5,0,z+1.5)
    }
  }
  // A coarse outer band carries the distant bend of the Golden Horn to the horizon.
  const quad=(x0,z0,x1,z1)=>p.push(x0,0,z0,x0,0,z1,x1,0,z0,x1,0,z0,x0,0,z1,x1,0,z1)
  quad(-305,-301,305,-34);quad(-305,-34,-101,89);quad(100,-34,305,89);quad(-305,89,305,300)
  const node=new Node(new Geometry({attributes:{position:{data:new Float32Array(p)}}}),program)
  node.name='Golden Horn — wind, current and reflections'
  return node
}
