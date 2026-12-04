// The model's X axis points to its snout. The fin IDs and hinge positions come from
// the CC0 fish kit. Positions and pivots reach this shader in body-length units.
export const fishVertex = `
in vec3 position, normal, fin, pivot;
in vec2 uv;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 stroke;
uniform vec4 anatomy;
uniform vec4 traits,bodyProfile;
out vec2 vUv,vBodyXY;
out vec3 vWorld,vNormal,vSkin;
out float vFin,vEye,vDepth;
vec2 rotate2(vec2 p,float phi){
 float c=cos(phi),s=sin(phi);
 return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
}
float sweep(float s){
 float a=max(.004,anatomy.x+s*(anatomy.y+s*anatomy.z));
 float t=6.2831853*(s/anatomy.w-stroke.y);
 float cruising=a*stroke.z*(sin(t)+.075*sin(2.*t+.65));
 // Garden eels sway from their burrow: the head travels and the tail stays put.
 float tip=1.-s;
 float anchored=tip*tip*(.095*sin(stroke.x*.82+traits.w+tip*2.3)+.055*sin(stroke.x*1.34+tip*3.6));
 return mix(cruising,anchored,traits.y);
}
void main(){
 vec3 p=vec3(position.z,position.y,-position.x),n=normal;
 vBodyXY=p.xy;
 float id=floor(fin.x+.5),weight=clamp(fin.y,0.,1.);
 float u=clamp(traits.x-p.x,0.,1.);
 float h=clamp((p.y-bodyProfile.x)/(bodyProfile.y-bodyProfile.x),-.32,1.32);
 vSkin=vec3(u,h,1.-step(.5,id));
 // Disc-shaped fish have nearly planar flanks. Their scales follow the
 // larger cross section and roll more sharply around the cheek and belly.
 n=normalize(n+vec3(.44*(1.-smoothstep(.02,.25,u)),
                     (h-.5)*(1.12+.45*bodyProfile.z),0.)*vSkin.z);
 float side=sign(pivot.z);
 if(id==4.){
  // Pectoral fins have distinct hinges on the left and right. They scull even
  // when the animal is holding station, while the membrane lags the base.
  float flap=6.28318*(stroke.y*.72+side*.09)-weight*.95;
  float angle=side*weight*(.37+.42*sin(flap)+.075*sin(2.*flap-.5));
  p.xz=pivot.xz+rotate2(p.xz-pivot.xz,-angle);
  n.xz=rotate2(n.xz,-angle);
  float cup=.09*cos(flap-.7)*weight;
  p.yz=pivot.yz+rotate2(p.yz-pivot.yz,side*cup);
  n.yz=rotate2(n.yz,side*cup);
 }else if(id>=1.&&id<4.){
  float feather=fin.z*(.075+.055*sin(stroke.y*3.51+traits.w));
  p.xy=pivot.xy+rotate2(p.xy-pivot.xy,feather);
  n.xy=rotate2(n.xy,feather);
  p.z+=.004*weight*weight*sin(stroke.y*5.27-p.x*7.);
 }
 float s=clamp(traits.x-p.x,0.,1.);
 // Breathing expands the opercular area below and behind the eye.
 float breathe=.5+.5*sin(stroke.x*(1.65+anatomy.w*.36)+traits.w);
 float operculum=smoothstep(.07,.16,s)*(1.-smoothstep(.21,.32,s))
                  *(1.-smoothstep(.00,.14,p.y))*(1.-step(.5,id));
 p.z+=sign(p.z)*.007*operculum*breathe;
 p.y-=.004*operculum*breathe;
 float slope=(sweep(s+.003)-sweep(s-.003))/.006;
 p.z+=sweep(s);
 n=normalize(vec3(n.x+slope*n.z,n.y,n.z));
 vec4 w=modelMatrix*vec4(-p.z,p.y,p.x,1.);
 vec4 eye=viewMatrix*w;
 vNormal=normalize(mat3(modelMatrix)*vec3(-n.z,n.y,n.x));
 vWorld=w.xyz;vDepth=-eye.z;vUv=uv;
 vFin=id>=.5&&id<5.5?1.:0.;
 vEye=1.-step(.25,abs(id-6.));
 gl_Position=projectionMatrix*eye;
}`

export const fishFragment = `
in vec2 vUv,vBodyXY;
in vec3 vWorld,vNormal,vSkin;
in float vFin,vEye,vDepth;
uniform sampler2D atlas,headAtlas;
uniform vec3 cameraPosition;
uniform vec4 stroke;
uniform vec4 bodyProfile,traits,photoMap;
uniform vec2 warmSpecies;
uniform float layer;
out vec4 pixel;
void main(){
 vec4 texel=texture(atlas,vUv);
 float fin=smoothstep(.2,.82,vFin);
 float alpha=texel.a*mix(1.,.88,fin);
 if(alpha<.065)discard;
 if(layer<.5&&alpha<.965)discard;
 if(layer>.5&&alpha>=.965)discard;
 vec3 eye=normalize(cameraPosition-vWorld);
 vec3 n=normalize(vNormal);
 if(dot(n,eye)<0.)n=-n;
 vec3 key=normalize(vec3(-.55,.81,.20));
 vec3 halfVector=normalize(eye+key);
 float incidence=max(0.,dot(n,key));
 float up=clamp(.5+.5*n.y,0.,1.);
 float rim=pow(1.-clamp(dot(eye,n),0.,1.),2.4);
 float h=vSkin.y,u=vSkin.x,skin=vSkin.z,tang=bodyProfile.z,chromis=bodyProfile.w;
 if(max(skin,vEye)>.5){
   vec2 hp=photoMap.xy-vBodyXY*photoMap.zw;
   vec4 face=texture(headAtlas,hp);
   float area=smoothstep(.003,.026,min(hp.x,hp.y))*
              smoothstep(.0,.032,1.-hp.y)*(1.-smoothstep(.77,.986,hp.x));
   texel.rgb=mix(texel.rgb,face.rgb,area*face.a*max(skin,vEye));
 }
 float flank=smoothstep(.08,.88,h),shoulder=exp(-pow((h-.74)*4.4,2.))*
                       (1.-smoothstep(.51,.83,u));
 float cheek=exp(-pow((u-.176)*9.0,2.)-pow((h-.50)*2.15,2.));
 vec3 pigment=pow(max(texel.rgb,vec3(.0)),vec3(2.2));
 // Tang iridophores return more turquoise in grazing sunlight. Mask them from
 // the ink-black palette markings, the eyes, and the yellow caudal fin.
 float blue=smoothstep(.12,.53,texel.b-max(texel.r,texel.g)) * tang;
 float luma=dot(pigment,vec3(.21,.70,.09));
 float orange=warmSpecies.x*smoothstep(.16,.55,texel.r-texel.b);
 float ivory=warmSpecies.x*smoothstep(.23,.66,min(texel.r,min(texel.g,texel.b)));
 pigment+=orange*vec3(.22,.049,.001);
 pigment+=ivory*vec3(.31,.28,.21);
 pigment=mix(pigment,vec3(.48,.91,1.07)*luma,chromis*.79);
 pigment*=1.+traits.z*.35;
 vec2 q=vWorld.xz*1.44+vec2(vWorld.y*.67,-vWorld.y*.52);
 float t=stroke.x*.37;
 float field=sin(q.x*2.18+.62*sin(q.y*3.1-t)+t)+
             .73*sin(q.y*2.44+q.x*.34+.60*sin(q.x*2.91+t*.8)-t*.82);
 float lightNet=exp(-abs(field)*11.)*(.18+.82*up);
 vec3 lit=pigment*(vec3(.20,.29,.40)+vec3(.19,.27,.38)*up+
                  vec3(1.07,.99,.80)*incidence+lightNet*vec3(.51,.58,.43));
 lit*=mix(1.,.46+.58*flank,skin);
 // Orange cnidarian residents take a warm bounce from their host. The
 // broad, pale bands reflect the sandy floor even on the shaded flank.
 lit+=orange*vec3(.078,.016,.001)*(.70+.30*up);
 lit+=ivory*vec3(.086,.077,.055)*(.63+.37*up);
 lit+=blue*(vec3(.005,.022,.036)*flank+shoulder*vec3(.009,.053,.095)*
             (.31+.69*incidence+lightNet)+cheek*vec3(.002,.012,.033));
 // A second, slender band follows the shoulder. It breaks up as ripples
 // cross the fish instead of outlining the whole silhouette.
 float crest=exp(-pow((h-.91+.052*cos(u*10.5))*10.,2.));
 float sunlit=sin(4.1*vWorld.x+3.7*vWorld.z+1.6*sin(vWorld.y*12.+t)+t)*.5+.5;
 lit+=crest*blue*vec3(.027,.082,.117)*(.17+.83*sunlit);
 lit+=fin*tang*smoothstep(.86,1.14,h)*vec3(.077,.088,.048)*(.09+sunlit*.75);
 lit+=pigment*vec3(.24,.20,.14)*lightNet*cheek;
 // Rows of overlapping scales are resolved only where at least one scale
 // covers a pixel, so distant fish retain smooth silhouettes in motion.
 vec2 rows=vec2(u*93.,h*35.);
 float coverage=1.-smoothstep(.27,1.35,max(fwidth(rows.x),fwidth(rows.y)));
 rows.x+=mod(floor(rows.y),2.)*.5;
 vec2 cell=fract(rows)-vec2(.5,.34);
 float scallop=exp(-abs(length(cell*vec2(1.,1.35))-.49)*19.)*smoothstep(-.10,.28,cell.y);
 float scales=skin*coverage*scallop;
 float gleam=pow(max(dot(n,halfVector),0.),19.);
 lit+=scales*(vec3(.014,.039,.045)+.085*pigment)*(.19+.81*incidence);
 lit+=(vec3(.067,.106,.110)*gleam+vec3(.012,.034,.046)*rim)*
      (.27+.73*flank)*(.40+.60*skin);
 lit+=vEye*pow(max(dot(n,halfVector),0.),48.)*vec3(.49,.58,.62);
 if(tang>.5){
   // Closed lip follows the original photographed jaw hinge. Its small
   // relief catches the overhead light immediately below the crease.
   float lipY=-.024-.007*smoothstep(.0,.030,u)+.002*sin(u*160.);
   float mouth=(1.-smoothstep(.026,.046,u))*skin;
   float lipWidth=max(.0022,.65*fwidth(vBodyXY.y));
   float seam=1.-smoothstep(lipWidth,lipWidth*2.2,abs(vBodyXY.y-lipY));
   lit*=1.-.62*mouth*seam;
   lit+=mouth*exp(-pow((vBodyXY.y-lipY+.006)*174.,2.))*vec3(.064,.050,.044);
   vec2 irisUV=(vBodyXY-vec2(.37225,.06627))/vec2(.0281,.0280);
   float rad=length(irisUV);
   float iris=exp(-pow((rad-.63)*10.,2.));
   lit+=vEye*iris*vec3(.090,.048,.016)*(.63+.37*up);
   float sunmark=exp(-dot(irisUV-vec2(.15,.26),irisUV-vec2(.15,.26))*68.);
   lit+=vEye*sunmark*vec3(.52,.65,.68)*(.49+.51*incidence);
 }
 lit+=fin*vec3(.029,.037,.030)*(rim+.18*lightNet);
 float pale=warmSpecies.y*smoothstep(.38,.82,texel.r)*(.30+.70*fin);
 lit+=pale*(vec3(.049,.043,.029)+vec3(.077,.068,.044)*(incidence+lightNet*.36));
 lit+=warmSpecies.y*fin*(.25+.75*smoothstep(.12,.75,texel.r))*
      (.40*rim+.53*max(0.,n.y)+.17*lightNet)*vec3(.115,.085,.046);
 // Chromis have reflective flanks. Their silver upper scales flash in the
 // sun shafts even when the school is seen over the dark blue water.
 float silver=chromis*skin*(.39+.61*sqrt(luma))*(.29+.71*flank);
 lit+=silver*(vec3(.065,.149,.162)+(.24+incidence*.58+lightNet+.72*gleam)*
              vec3(.104,.164,.148));
 alpha+=warmSpecies.y*fin*(1.-alpha)*.085;
 vec3 color=pow(max(lit,vec3(.00001)),vec3(1./2.2));
 float distant=max(0.,vDepth-4.6);
 float mist=1.-exp(-distant*(.053+.015*chromis));
 color*=exp(-distant*(1.-.46*chromis)*vec3(.023,.007,.002));
 color=mix(color,vec3(.075,.422,.565),min(mist,.79));
 pixel=vec4(color,layer<.5?1.:alpha);
}`
