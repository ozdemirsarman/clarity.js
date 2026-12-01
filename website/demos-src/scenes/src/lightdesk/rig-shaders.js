// Radiance is integrated along the camera ray inside each finite, moving cone.
export const beamVertex = /* glsl */ `
in vec3 position;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec3 uOrigin,uEnd;
uniform float uSpread,uKind;
out vec3 vWorld;
void main(){
  vec3 d=normalize(uEnd-uOrigin);
  vec3 right=normalize(cross(d,vec3(0.,0.,1.)));
  vec3 up=cross(d,right);
  float at=position.z+.5;
  float mouth=mix(.07,.21,step(1.7,uKind)*step(uKind,2.2));
  float radius=mouth+length(uEnd-uOrigin)*uSpread*at;
  vWorld=mix(uOrigin,uEnd,at)+radius*(right*position.x+up*position.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`

const air = /* glsl */ `
float grainHash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float smokeNoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(grainHash(i),grainHash(i+vec2(1.,0.)),f.x),
             mix(grainHash(i+vec2(0.,1.)),grainHash(i+1.),f.x),f.y);
}
float mist(vec3 p,float t){
  vec2 q=vec2(p.x+.30*p.z,p.y+.52*p.z);
  vec2 large=q*vec2(.62,1.18)+vec2(t*.075,-t*.028);
  float n=smokeNoise(large);
  return .46*n+.34*smokeNoise(q*vec2(1.48,2.6)+vec2(n*1.3-t*.032,n*.6))+
         .20*smokeNoise(q*vec2(3.8,5.1)+vec2(n*.72,t*.035));
}`

export const beamFragment=/* glsl */ `
in vec3 vWorld;
out vec4 ink;
uniform vec3 cameraPosition,uOrigin,uEnd,uGel;
uniform float uSpread,uDimmer,uTime,uKind;
${air}
void main(){
  vec3 ray=normalize(vWorld-cameraPosition);
  vec3 span=uEnd-uOrigin; float L=length(span);
  vec3 d=span/L,p=vWorld-uOrigin;
  float z=dot(p,d), k=dot(ray,d);
  vec3 lateral=p-z*d,side=ray-k*d;
  float wash=step(1.7,uKind)*step(uKind,2.2);
  float mouth=mix(.07,.21,wash);
  float r=mouth+uSpread*z;
  float A=dot(side,side)-uSpread*uSpread*k*k;
  float B=dot(lateral,side)-r*uSpread*k;
  float C=dot(lateral,lateral)-r*r;
  float crossDist=(-B+sqrt(max(0.,B*B-A*C)))/max(.0001,A);
  float cap=k>.0001?(L-z)/k:(k<-.0001?-z/k:2.*L);
  float segment=clamp(min(A>.0001?crossDist:cap,cap),0.,2.*L);
  if(segment<=.0005) discard;
  float light=0.,stepSize=segment/6.;
  for(int i=0;i<6;i++){
    vec3 q=p+ray*(float(i)+.5)*stepSize;
    float s=clamp(dot(q,d)/L,0.,1.);
    float radius=mouth+uSpread*s*L;
    vec3 offset=q-d*(s*L);
    float rad=length(offset)/radius;
    float profile=max(0.,1.-rad*rad);
    profile*=mix(.47,1.,profile);
    float billow=mist(q+uOrigin,uTime);
    float pattern=.15+1.55*smoothstep(.29,.70,billow)+.32*smoothstep(.47,.73,billow);
    float fibre=.84+.16*smokeNoise(vec2(rad*24.+s*5.,s*12.+billow*1.8));
    float decay=mix(1.24,.53,s)*(.69+.31*smoothstep(.0,.13,s))*fibre;
    float nearEnd=mix(1.-.64*smoothstep(.68,1.,s),1.-smoothstep(.64,1.,s),step(.2,uEnd.y));
    nearEnd*=mix(1.,smoothstep(.015,.32,s),wash);
    light+=profile*pattern*decay*nearEnd*stepSize/(.085+.74*radius);
  }
  float gain=uDimmer*mix(.47,.24,wash)*mix(.75,1.,step(.5,uKind));
  vec3 color=mix(uGel,vec3(1.),.011);
  ink=vec4(color*gain*light,0.);
}`

export const apertureVertex=/* glsl */ `
in vec3 position;
uniform mat4 projectionMatrix,viewMatrix; uniform vec3 uOrigin;
out vec2 vFlare;
void main(){
  vFlare=position.xy;
  vec4 v=viewMatrix*vec4(uOrigin,1.);
  v.xy+=position.xy*.63;
  gl_Position=projectionMatrix*v;
}`

export const apertureFragment=/* glsl */ `
in vec2 vFlare;uniform vec3 uGel,uOrigin,uEnd,cameraPosition;uniform float uDimmer,uKind;out vec4 ink;
void main(){
  vec2 p=vFlare;float r=length(p),starX=exp(-54.*abs(p.y))*(1.-smoothstep(0.,.94,abs(p.x)));
  float starY=exp(-62.*abs(p.x))*(1.-smoothstep(0.,.52,abs(p.y)));
  float bloom=exp(-7.6*r)*(1.-smoothstep(.76,1.,r));
  float core=exp(-110.*r*r);
  vec3 c=(mix(uGel,vec3(1.),.26)*bloom*.71+uGel*(.13*starX+.06*starY)+mix(uGel,vec3(1.),.67)*core*2.6)*uDimmer;
  float facing=smoothstep(-.21,.61,dot(normalize(uEnd-uOrigin),normalize(cameraPosition-uOrigin)));
  float rim=mix(.65+.35*facing,.07+.46*facing,step(1.7,uKind)*step(uKind,2.2));
  ink=vec4(c*rim,0.);
}`

export const footprintVertex=/* glsl */ `
in vec3 position;
uniform mat4 projectionMatrix,viewMatrix; uniform vec3 uEnd,uOrigin;uniform float uSpread;
out vec2 vPatch;out vec3 vAt;
void main(){
  vec3 d=normalize(uEnd-uOrigin);
  vec2 axis=normalize(d.xz+vec2(.0001,.0001)),side=vec2(-axis.y,axis.x);
  float radius=.07+length(uEnd-uOrigin)*uSpread;
  vPatch=position.xy;
  vec2 xz=uEnd.xz+radius*1.44*(side*position.x+axis*position.y/max(.30,abs(d.y)));
  vAt=vec3(xz.x,.016,xz.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(vAt,1.);
}`

export const footprintFragment=/* glsl */ `
in vec2 vPatch;in vec3 vAt; uniform vec3 uGel;uniform float uDimmer;out vec4 ink;
void main(){
  if(vAt.z>2.24||vAt.z< -4.78||abs(vAt.x)>6.48)discard;
  float r=length(vPatch);
  float scatter=exp(-4.8*r*r)*(1.-smoothstep(.77,1.,r));
  float floorTexture=.90+.10*sin(vAt.z*85.+sin(vAt.x*6.));
  ink=vec4(uGel*uDimmer*scatter*floorTexture*.46,0.);
}`
