// Shared palette for the forest and for its inverted reflection in the dew.
export const optics=`
float hashS(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float noiseS(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashS(i),hashS(i+vec2(1,0)),f.x),mix(hashS(i+vec2(0,1)),hashS(i+1.),f.x),f.y);}
float fbS(vec2 p){return .52*noiseS(p)+.27*noiseS(p*2.03+9.4)+.14*noiseS(p*4.21-3.6)+.07*noiseS(p*8.51+18.4);}
vec3 weatherS(vec3 c,float mood){
  float l=dot(c,vec3(.26,.62,.12));
  vec3 shade=mix(c*vec3(.46,.86,.85),vec3(.094,.247,.217)*l,.24)+vec3(.004,.015,.015);
  vec3 night=vec3(.008,.018,.041)+l*vec3(.11,.28,.48)+c.b*vec3(.035,.07,.08);
  return mix(mix(c,shade,clamp(mood,0.,1.)),night,clamp(mood-1.,0.,1.));
}
`
export const surfaceV=`
in vec3 position,normal;in vec2 uv;in vec4 tag;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 uLook,uWalk;
out vec3 vP,vN,vLocal;out vec2 vUv;out vec4 vTag;
void main(){
 vec3 p=position;
 if(tag.x>9.5 && tag.z>=0.){
   float beat=uWalk.x*22.+tag.y*2.37,weight=smoothstep(.1,.93,tag.z);
   p.xy+=vec2(cos(beat)*.029,sin(beat)*.059)*weight*uWalk.y;
   p.z+=max(0.,sin(beat+.5))*.052*weight*uWalk.y;
 }
 vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vLocal=position;vN=normalize(mat3(modelMatrix)*normal);vUv=uv;vTag=tag;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
