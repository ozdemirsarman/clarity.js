import { material } from '@clarity-js/gl'

const vertex = `
in vec3 position,normal;
in vec2 uv,stamp;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vP,vLocal,vNormal;
out vec2 vUV,vStamp,vScreen;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vP=w.xyz;vLocal=position;vNormal=normalize(mat3(modelMatrix)*normal);
  vUV=uv;vStamp=stamp;
  vec4 clip=projectionMatrix*viewMatrix*w;
  vScreen=clip.xw;
  gl_Position=clip;
}`

const fragment = `
in vec3 vP,vLocal,vNormal;
in vec2 vUV,vStamp,vScreen;
uniform sampler2D uMarks;
uniform vec4 uFinish;
uniform float uCompare;
uniform vec3 cameraPosition;
out vec4 pixel;

float hashM(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
}
float grainM(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hashM(i),hashM(i+vec2(1,0)),f.x),mix(hashM(i+vec2(0,1)),hashM(i+1.),f.x),f.y);
}
float fbM(vec2 p){
  return .53*grainM(p)+.27*grainM(vec2(p.x*1.77+p.y,p.y*1.77-p.x)+9.3)
          +.135*grainM(p*4.18-5.7)+.065*grainM(p*8.37+27.);
}
// Tiny polygonal fissures only form inside the thickest carbonate islands.
float cracksM(vec2 p){
  vec2 i=floor(p),f=fract(p);
  float a=4.,b=4.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 o=vec2(float(x),float(y));
    vec2 jitter=vec2(hashM(i+o),hashM(i+o+31.77));
    vec2 d=o+.17+.66*jitter-f;
    float v=dot(d,d);
    b=min(b,max(v,a));a=min(a,v);
  }
  return sqrt(b)-sqrt(a);
}
mat2 rotM(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hammerMarksM(vec2 p){
  vec2 base=floor(p),f=fract(p);
  float depth=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 o=vec2(float(x),float(y)),cell=base+o;
    vec2 at=.12+.76*vec2(hashM(cell+3.04),hashM(cell+23.1));
    float r=hashM(cell+9.4), w=hashM(cell-2.7);
    vec2 d=rotM((r-.5)*4.8)*(f-o-at);
    d/=vec2(.32+.26*w,.23+.15*r);
    float bed=max(0.,1.-dot(d,d));
    depth+=bed*bed*(.28+.72*r)*smoothstep(.12,.53,w);
  }
  return depth;
}

// Reflected soft boxes are integrated over the local roughness of the copper.
// A dark flag splits the large warm bank, the strip from camera-right is cool.
float boxM(vec3 D,vec3 axis,vec2 halfSize,float penumbra){
  vec3 front=normalize(axis),right=normalize(cross(vec3(0,1,0),front));
  vec3 up=cross(front,right);
  float facing=dot(D,front);
  vec2 q=abs(vec2(dot(D,right),dot(D,up))/max(.01,facing))-halfSize;
  float sd=length(max(q,vec2(0)))+min(max(q.x,q.y),0.);
  return (1.-smoothstep(-penumbra,penumbra,sd))*smoothstep(.04,.23,facing);
}
vec3 studioM(vec3 r,float rough,float angle){
  r.xz=rotM(angle)*r.xz;
  float b=.025+rough*rough*.58;
  vec3 base=mix(vec3(.038,.044,.057),vec3(.36,.36,.39),smoothstep(-.32,.98,r.y));
  base+=vec3(.19,.115,.047)*(1.-smoothstep(-.90,.10,r.y));
  float key=boxM(r,vec3(-.76,.65,.95),vec2(.43,.83),b*1.8);
  float bar=boxM(r,vec3(.84,.16,.79),vec2(.078,.84),b);
  float crown=boxM(r,vec3(.04,1.,-.28),vec2(.74,.28),b*1.8);
  float back=boxM(r,vec3(-.70,-.12,-.68),vec2(.22,.70),b);
  float flag=boxM(r,vec3(-.60,.34,.98),vec2(.088,.91),b*1.5);
  base+=vec3(1.90,1.79,1.68)*key*(1.-.92*flag);
  base+=vec3(1.42,1.60,1.75)*bar+vec3(1.12,1.24,1.32)*crown;
  return base+vec3(1.17,.72,.42)*back;
}
void main(){
  float age=uFinish.x,angle=uFinish.y,brushed=uFinish.z;
  vec2 mask=texture(uMarks,vStamp).rg;
  float wipeOn=uCompare*step(.5+.5*vScreen.x/max(.0001,vScreen.y),uFinish.w);
  float weather=clamp(age*(1.-mask.r)+.65*mask.g,0.,1.);
  weather*=1.-wipeOn;
  vec3 P=vLocal;
  // Local coordinates run through both faces. Warping uses mill-scale
  // structures so oxidation stays fixed as the object or inspection light moves.
  vec2 q=P.xy+P.z*vec2(.31,.21);
  vec2 warp=vec2(fbM(q*2.23+4.3),fbM(q*2.05-19.7))-.5;
  float large=fbM(q*2.46+warp*2.15+vec2(6.2,14.8));
  float mid=fbM(q*10.2+warp*3.1+large*2.6);
  float rind=fbM(q*31.7+5.*warp+mid*.92);
  float grit=grainM(q*170.8+23.3*warp);
  float dust=grainM(q*385.5+mid*2.);
  float rib=.5+.5*cos(6.283185*((vUV.x-.5)*19.+.028*sin(8.3*vUV.y)+.018*sin(18.*vUV.y+vUV.x*8.)));
  float lip=smoothstep(.88,.997,vUV.y)*(1.-smoothstep(.994,1.,vUV.y)*.33);
  float recess=(1.-rib)*smoothstep(.02,.45,vUV.y);
  float seed=.494+1.42*(large-.5)+.47*(mid-.5)+.27*(rind-.5)+.075*(grit-.5)+.105*recess+.110*lip;
  float threshold=1.06-.98*weather+.050*sin(3.14159*weather)+.20*mask.r+.28*wipeOn;
  float depth=seed-threshold;
  float feather=.021+.045*smoothstep(.51,.70,mid+.18*(large-.5))*(1.-.67*recess);
  float patina=smoothstep(-feather,.022+.40*(feather-.021),depth)*smoothstep(.016,.082,weather);
  float oxideAge=smoothstep(.025,.20,weather);
  float film=smoothstep(-.235,-.075,depth)*oxideAge;
  float fringe=smoothstep(-.087,-.025,depth)*(1.-smoothstep(.006,.060,depth))*oxideAge;
  float boundary=(1.-smoothstep(.002,.052,abs(depth-.014)))*oxideAge;
  float plates=cracksM(q*29.+warp*2.24+vec2(.43*mid, .87*rind));
  float cracked=smoothstep(.02,.16,depth)*smoothstep(.40,.63,mid+.19*(rind-.5));
  float seam=(1.-smoothstep(.008,.047,plates))*cracked;
  float chalk=smoothstep(.06,.31,depth+.19*(rind-.54)+.09*(grit-.55));
  float streak=grainM(vec2(q.x*38.+warp.x*2.,q.y*8.));
  float darkPore=smoothstep(.71,.86,grit+.23*(rind-.5));
  float speck=smoothstep(.74,.94,dust)*smoothstep(.43,.70,rind);

  vec2 hinge=P.xy-vec2(0,-1.18);
  float radius=length(hinge*vec2(.85,1.));
  float concentric=radius*64.+.42*grainM(q*7.)+.16*sin(9.*vUV.x);
  float groove=(.5+.5*cos(6.283185*concentric))*(1.-smoothstep(.18,.50,fwidth(concentric)));
  float trace=pow(groove,6.)*(.42+.58*grainM(vec2(vUV.x*140.,radius*3.)));
  float filing=grainM(vec2(vUV.x*250.,radius*9.+warp.y))*2.-1.;
  float fineTrail=grainM(vec2(vUV.x*70.+2.1*mid, radius*373.));
  fineTrail=(fineTrail-.5)*(1.-smoothstep(.45,1.85,fwidth(radius*373.)));
  float broadHammer=grainM(q*21.8+3.*warp),tool=grainM(q*43.2+large);
  float scars=trace+.32*filing+.22*darkPore;
  float bath=pow(smoothstep(-.035,.21,depth),.77);
  float crustHeight=.021*bath+.0038*rind+.00070*grit-.0011*darkPore+.00020*speck-.0024*seam;
  // Shallow growth rings from casting survive between hammer strokes. On
  // worked passages the tool flattens their regular highlights into facets.
  float a=(vUV.x-.5)*2.52+.046*sin(2.8*vUV.y)-.018;
  float casting=.010*cos(92.*vUV.y+2.4*sin(5.*a)+.55*sin(18.*a))*smoothstep(0.,.2,vUV.y);
  float applyOnValve=1.-smoothstep(.001,.010,abs(vStamp.y-(.005+.99*vUV.y)));
  float worked=(.17+.69*smoothstep(-.45,.85,P.x))*(.62+.38*large)*applyOnValve;
  float stampDepth=hammerMarksM(rotM(.53)*q*7.7+warp*1.8);
  float height=mix(.0028*broadHammer+.0012*tool-.00077*scars+.00050*fineTrail,crustHeight,patina);
  height-=worked*(casting*abs(normalize(vNormal).z)+.0072*stampDepth)*(1.-patina);
  height+=.0031*fringe;
  vec3 N=normalize(vNormal),V=normalize(cameraPosition-vP);
  N*=dot(N,V)<0.?-1.:1.;
  vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,N),r2=cross(N,dx);
  float det=dot(dx,r1);
  N=normalize(abs(det)*N-sign(det)*(dFdx(height)*r1+dFdy(height)*r2)+vec3(.00000000001));

  float effectiveRough=clamp(.15+.54*brushed+.16*weather*(.28+.72*recess)+.09*(mid-.5)-.09*mask.r,.07,.78);
  float nv=clamp(dot(N,V),0.,1.);
  vec3 R=reflect(-V,N);
  vec3 reflection=studioM(R,effectiveRough,angle);
  vec3 L=normalize(vec3(-.60,.83,.85));
  L.xz=rotM(-angle)*L.xz;
  float diffuse=.5+.5*dot(N,L);
  float shadow=1.-.23*recess*(.65+.35*large);
  vec3 copper=mix(vec3(.73,.118,.059),vec3(.99,.332,.140),.21+.47*mid+.12*tool);
  copper=mix(copper,vec3(.485,.094,.064),film*.64);
  copper*=1.-.19*weather*recess-.21*fringe;
  vec3 fresnel=copper+(1.-copper)*pow(1.-nv,4.8);
  vec3 metal=reflection*fresnel*(.86-.19*effectiveRough);
  metal+=copper*(.087+.085*diffuse+.085*weather)*mix(.70,1.2,mid);
  metal*=1.-(.13*trace-.065*fineTrail)*(.55+.45*brushed);
  metal=mix(metal,vec3(.055,.026,.022)*(.55+.55*diffuse)+.24*metal,fringe*(.70+.18*rind));

  // Dark malachite develops beneath the powderier, blue-green upper crust.
  // Delaminated rims and shadowed pinholes break its thin silhouette.
  float mineralTone=smoothstep(.25,.72,mid+.14*(streak-.5));
  vec3 verdigris=mix(vec3(.014,.086,.074),vec3(.057,.285,.246),mineralTone);
  verdigris=mix(verdigris,vec3(.112,.427,.353),.56*chalk+.13*rind);
  float powder=smoothstep(.56,.80,rind+.045*(grit-.5)+.10*chalk);
  verdigris=mix(verdigris,vec3(.312,.569,.448),powder*(.25+.44*chalk));
  float shellac=1.-smoothstep(.01,.105,depth);
  verdigris=mix(verdigris,vec3(.014,.058,.049)*(1.+.36*mid),.64*shellac);
  vec3 illum=vec3(.237,.289,.294)+vec3(.95,.85,.74)*max(0.,dot(N,L));
  illum+=vec3(.16,.21,.22)*max(0.,dot(N,normalize(vec3(.74,.06,-.59))));
  vec3 oxide=verdigris*illum*mix(.91,1.06,grit);
  oxide*=1.-.19*darkPore-.36*seam;
  oxide+=vec3(.13,.18,.11)*speck*(.07+.42*chalk)*(.22+.49*diffuse);
  oxide+=vec3(.025,.042,.041)*reflection*(.16+.56*pow(1.-nv,2.));
  vec3 finalColor=mix(metal,oxide,patina)*(1.-.18*boundary);
  pixel=vec4(finalColor*shadow,1.);
}`

export function createMetal(maskTexture) {
  const finish = {value:new Float32Array([.48,-.48,.36,.50])}, comparison = {value:0}
  const mat = material({vertex,fragment,cull:'none',uniforms:{uMarks:{value:maskTexture},uFinish:finish,uCompare:comparison}})
  return {
    material:mat,
    update(p={}) {
      finish.value[0] = p.age ?? .48
      finish.value[1] = p.light ?? -.48
      finish.value[2] = p.roughness ?? .36
      finish.value[3] = p.split ?? .50
      comparison.value = p.compare ? 1 : 0
    },
  }
}
