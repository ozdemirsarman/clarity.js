// Analytic surface displacement lets the cuticle, frilled margins and thousands
// of individual organs move together while each distal filament has a little lag.
const shared=`
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 rhythm;
out vec3 vWorld,vN,vLocal;
out vec4 vColor,vForm;
vec3 breathe(vec3 p){
 float t=rhythm.x,amount=rhythm.y;float wave=sin(p.x*2.7+p.z*.9+t*1.04+rhythm.z);
 float b=amount*(.65+.35*sin(t*.31+rhythm.z));
 float a=b*(.085*wave+.026*sin(p.y*5.-t*.72));
 float c=cos(a),s=sin(a);p.yz=mat2(c,s,-s,c)*p.yz;
 p.y+=b*.064*sin(p.x*3.25+t*.82+rhythm.z);
 p.z+=b*.052*sin(p.x*2.1-t*.91+rhythm.z*.4);
 p.x+=b*.025*cos(p.y*3.5+t*.67+p.z*.8);
 return p;
}
void finishVertex(vec3 p,vec3 n,vec4 pigment,vec4 form){
 vec3 bent=breathe(p),x=breathe(p+vec3(.001,0.,0.))-bent,y=breathe(p+vec3(0.,.001,0.))-bent,z=breathe(p+vec3(0.,0.,.001))-bent;
 vec4 world=modelMatrix*vec4(bent,1.);
 vWorld=world.xyz;vLocal=p;vN=mat3(modelMatrix)*(x*n.x+y*n.y+z*n.z)*1000.;vColor=pigment;vForm=form;
 gl_Position=projectionMatrix*viewMatrix*world;
}
`
export const skinVertex=`
in vec3 position,normal;in vec4 pigment,anatomy;
`+shared+`
void main(){finishVertex(position,normal,pigment,anatomy);}
`
export const organVertex=`
in vec3 position,normal,axisX,axisY,axisZ;in vec4 anatomy,anchor,coat;
uniform vec4 organ;
`+shared+`
void main(){
 float tip=anatomy.z;vec3 local=position;
 float flutter=sin(rhythm.x*2.4+anchor.x*12.+anchor.z*9.+anchor.w*4.);
 local.x+=flutter*rhythm.y*tip*tip*organ.y;
 vec3 p=anchor.xyz+axisX*local.x+axisY*local.y+axisZ*local.z;
 vec3 n=normalize(axisX*normal.x/max(dot(axisX,axisX),.000001)+axisY*normal.y/max(dot(axisY,axisY),.000001)+axisZ*normal.z/max(dot(axisZ,axisZ),.000001));
 float ao=mix(coat.w,min(1.,coat.w+.38),tip);
 finishVertex(p,n,vec4(coat.rgb,ao),vec4(organ.x,anatomy.y,tip,anchor.w));
}
`
export const fragment=`
in vec3 vWorld,vN,vLocal;in vec4 vColor,vForm;uniform vec3 cameraPosition;
out vec4 pixel;
float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1)),f.x),f.y),f.z);
}
void main(){
 vec3 E=normalize(cameraPosition-vWorld),n=normalize(vN);
 n=dot(n,E)<0.?-n:n;
 vec3 p=vLocal;float kind=vForm.x,u=vForm.y,v=vForm.z,occlusion=vColor.a;
 vec3 color=vColor.rgb;float rough=.53,trans=.10,iridescence=0.;
 float granule=noise3(p*76.);
 if(kind<.5){
  float veins=noise3(p*14.+.85*noise3(p*6.));color*=.82+.23*veins+.105*granule;
  rough=.61;trans=.24;color+=vec3(.055,.013,.014)*granule;
 }else if(kind<1.5){
  float fold=mix(.89,1.12,noise3(p*26.));color*=fold;
  float veins=abs(sin(v*73.+u*239.+2.*sin(u*83.)));
  color+=vec3(.044,.020,.014)*pow(1.-veins,7.);rough=.24;trans=.66;iridescence=.28;
 }else if(kind<2.5){
  color*=.83+.12*granule+.13*noise3(p*13.);rough=.80;trans=.12;color+=vec3(.011,.032,.073)*granule;
 }else if(kind<3.5){color*=.86+.19*noise3(p*19.);rough=.61;trans=.15;
 }else if(kind<4.5){
  float fringe=pow(max(0.,v),3.);color=mix(color,vec3(.99,.67,.62),.33*fringe);rough=.55;trans=.40;
 }else if(kind<5.5){
  color*=.95+.09*granule;color+=.04*pow(v,4.);rough=.49;trans=.48;
 }else if(kind<6.5){
  color*=.89+.11*noise3(p*32.);rough=.32;trans=.38;iridescence=.10;
 }else{
  float line=abs(sin(u*6.283));float edge=pow(v,3.);
  color*=.91+.09*noise3(p*44.);color=mix(color,vec3(1.,.95,.86),.23*edge);
  color+=vec3(.032,.022,.012)*(1.-smoothstep(.0,.16,line));rough=.43;trans=.59;iridescence=.23;
 }
 vec3 key=normalize(vec3(-.46,.79,.51)),back=normalize(vec3(.50,.49,-.71)),bounce=normalize(vec3(.76,-.24,.58));
 float k=dot(n,key),b=max(0.,dot(n,back)),fill=max(0.,dot(n,bounce)),up=.5+.5*n.y;
 float edge=pow(1.-max(0.,dot(n,E)),2.6);
 float diffuse=.385+.13*up+.59*max(0.,k)+.096*fill+.21*b;
 vec3 outColor=color*diffuse*mix(.67,1.,occlusion)+vec3(.014,.010,.020)*occlusion;
 outColor+=color*vec3(1.,.67,.50)*trans*(.12+.30*b)*(.24+.76*edge);
 vec3 H=normalize(key+E);float power=mix(108.,16.,rough);
 float spec=pow(max(dot(n,H),0.),power)*(.48-.30*rough);
 float broad=pow(max(dot(n,H),0.),12.)*.062;
 outColor+=vec3(1.,.97,.90)*(spec*.78+broad)*occlusion;
 outColor+=vec3(.40,.48,.62)*(edge*(.10+.20*b))*(.45+.55*occlusion);
 outColor+=iridescence*edge*vec3(.2+.25*sin(u*16.+v*5.),.53,.48)*(.45+.55*b);
 pixel=vec4(clamp(outColor,0.,1.),1.);
}
`
