// Window onto the world plane z = -24 at x = 20. Heights are shared by the
// sky and wet road. Only the sections near a ray's height need evaluating.
export const lightningField=`
float strikeHash(vec2 p){p=fract(p*vec2(.1031,.1197));p+=dot(p,p.yx+21.31);return fract(p.x*p.y);}
float wireSegment(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;float h=clamp(dot(p-a,d)/max(.00001,dot(d,d)),0.,1.);return length(p-(a+h*d));
}
vec2 leaderNode(float k,float id){
 float y=3.8+k*.85;
 float sway=1.05*sin(y*.26+1.32+id*.55)+.60*sin(y*.61-.41+id*.76);
 float stepX=.93*(strikeHash(vec2(k+4.3,id+1.7))-.50);
 return vec2(sway+stepX,y);
}
float branchWalk(vec2 p,float anchor,float reach,float drop,float side,float tag,float id){
 vec2 start=leaderNode(anchor,id);
 float qy=(start.y-p.y)/drop*8.;
 if(qy< -1.8||qy>9.8)return 99.;
 float idx=clamp(floor(qy),0.,7.);
 float d=99.;
 for(int i=0;i<3;i++){
  float j=clamp(idx+float(i)-1.,0.,7.);
  vec2 a=vec2(0.),b=vec2(0.);
  for(int endId=0;endId<2;endId++){
   float n=j+float(endId),u=n*.125;
   // The first branch vertex is exactly its junction on the channel.
   float width=reach*u+.46*sin(u*6.7)*(1.-u)+.57*sin(3.14159*u)*(strikeHash(vec2(n+tag,id+tag))-.5);
   float y= -drop*u;
   vec2 v=start+vec2(side*width,y);
   if(endId==0)a=v;else b=v;
  }
  d=min(d,wireSegment(p,a,b));
 }
 return d;
}
float boltLight(vec2 p,float strikeId){
 if(p.y<3.2||p.y>35.1||abs(p.x)>9.)return 0.;
 float k=clamp(floor((p.y-3.8)/.85),0.,35.);
 float mainWire=99.;
 for(int i=0;i<3;i++){
  float j=clamp(k+float(i)-1.,0.,35.);
  mainWire=min(mainWire,wireSegment(p,leaderNode(j,strikeId),leaderNode(j+1.,strikeId)));
 }
 float handed=step(.50,strikeHash(vec2(strikeId,3.77)))*2.-1.;
 float a=branchWalk(p,31.,4.61,5.63,handed,6.19,strikeId);
 float b=branchWalk(p,25.,3.91,7.08,-handed,12.6,strikeId);
 float c=branchWalk(p,20.,3.15,5.21,handed,5.78,strikeId);
 float branch=min(a,min(b+.017,c+.026));
 return exp(-mainWire*16.)+.15*exp(-mainWire*3.9)+.78*exp(-branch*20.)+.083*exp(-branch*5.);
}
`
