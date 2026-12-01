import { Geometry, Node, Texture, material, plane, translate } from '@clarity-js/gl'

const vertex = /* glsl */ `
in vec3 position;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vPosition;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  vPosition=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`

// This bank hangs between the band and the back wall. Flowing sheets cross the
// rays at different depths; their small density changes catch the raking light.
const fragment = /* glsl */ `
in vec3 vPosition;
out vec4 ink;
uniform sampler2D tAir;
uniform float uTime;
uniform vec3 uFan,uCross,uWash,uSpecial,cameraPosition;
float noiseAt(vec2 p){
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return texture(tAir,(cell+f+.5)/128.).r;
}
float billows(vec2 p){
  const mat2 turn=mat2(.80,-.60,.60,.80);
  float n=.53*noiseAt(p);
  p=turn*p*2.04+vec2(4.7,7.1);
  n+=.27*noiseAt(p);
  p=turn*p*2.03+vec2(17.3,2.4);
  n+=.13*noiseAt(p);
  p=turn*p*2.07+vec2(3.7,9.5);
  return n+.07*noiseAt(p);
}
vec2 swirl(vec2 p,vec2 eye,float reach,float spin){
  vec2 v=p-eye;
  float theta=spin*exp(-dot(v,v)/(reach*reach));
  float s=sin(theta),c=cos(theta);
  return eye+mat2(c,-s,s,c)*v;
}
void main(){
  vec2 p=vPosition.xy;
  float t=uTime*.072;
  float x=abs(p.x),y=max(0.,p.y);
  float surround=exp(-pow((x-3.70)/2.35,2.));
  float backdrop=1.-smoothstep(5.78,6.61,x);
  float cap=1.-smoothstep(4.64,5.30,y);
  float centre=exp(-p.x*p.x*.085);
  vec2 ray=normalize(vPosition-cameraPosition).xy;
  vec2 a=swirl(p,vec2(-3.82+sin(t*.39)*.26,.78),.79,1.31);
  a=swirl(a,vec2(-2.32,.52+.15*sin(t*.56)),.64,-1.58);
  a=swirl(a,vec2(3.26+cos(t*.41)*.29,1.19),1.04,-1.34);
  a=swirl(a,vec2(4.37,.62+.13*cos(t*.49)),.59,1.69);
  vec2 flow=a*vec2(.95,1.12)+vec2(-t*.52,t*.34);
  float eddy=billows(flow*.94);
  float drift=billows(flow*.98+vec2(8.6,2.7));
  vec2 folded=flow*1.62+vec2(eddy-.5,drift-.5)*2.73;
  vec2 torsion=vec2(billows(flow*2.53+vec2(t*.17,3.2)),billows(flow*2.78+vec2(11.,-t*.21)));
  folded+=(torsion-.5)*.86;
  float folds=billows(folded);
  float fine=billows(folded*2.31+vec2(1.28*drift,2.42*folds)+ray*.62+vec2(t*.34,0.));
  float fibre=noiseAt(folded*12.4+vec2(4.9*folds,7.6*fine));
  float relief=.41*eddy+.46*folds+.13*fine;
  float cloudlets=billows(p*vec2(1.63,2.43)+vec2(t*.44+.68*drift,12.1-t*.22+.53*eddy));
  float bodyHeight=.32+1.18*surround+.32*centre+.27*sin(p.x*1.32+.9+t*.18)+.29*(cloudlets-.5);
  float boundary=bodyHeight+.73*(eddy-.42)+1.20*(folds-.42)+.32*(fine-.5)-y;
  float body=smoothstep(-.23,.66,boundary);
  float edginess=exp(-abs(boundary)*2.55);
  float rim=exp(-11.8*abs(.49-folds-.20*(fine-.5)));
  float puffs=billows(p*2.75+vec2(drift+t*.13,eddy-t*.11));
  float filaments=.22*rim+.31*fine+.16*fibre+.31*puffs;
  float foldShade=clamp((relief-.21)*2.43,.0,1.);
  float stratified=body*(.17+.34*foldShade+.42*filaments)
                  +edginess*(.17+.50*rim)*(.48+.52*fine);
  stratified=mix(stratified,body*(.21+.64*smoothstep(.28,.73,.65*cloudlets+.35*puffs)),.43);
  float upperAir=(.10+.12*centre)*(.37+.63*eddy)
                +.064*centre*exp(-pow((y-2.10)/1.25,2.));
  float extinction=backdrop*cap*clamp(stratified+upperAir,.0,.90);
  float shade=.31+.26*foldShade+.33*filaments+.12*edginess+.11*cloudlets;
  vec3 stage=uFan*(.36+.30*surround)+uCross*(.25+.13*(1.-surround))
            +uWash*(.32+.22*body)+uSpecial*(.095+.045*centre);
  float strength=max(max(stage.r,stage.g),stage.b);
  vec3 scatter=mix(stage,vec3(dot(stage,vec3(.29,.51,.20))),.14);
  ink=vec4(scatter*shade*.77,extinction*smoothstep(0.,.095,strength));
}`

export function createRearHaze(time){
  const samples=new Uint8Array(128*128)
  let seed=57211
  for(let i=0;i<samples.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    samples[i]=seed>>>24
  }
  const grain=new Texture({width:128,height:128,format:'r8',filter:'linear',wrap:'repeat',data:samples})
  const g=new Geometry({attributes:{position:{data:new Float32Array(translate(plane(13.24,5.52),0,2.61,-2.68))}}})
  const gels=Array.from({length:4},()=>({value:[0,0,0]}))
  const node=new Node(g,material({vertex,fragment,uniforms:{uTime:time,tAir:{value:grain},uFan:gels[0],uCross:gels[1],uWash:gels[2],uSpecial:gels[3]},
    cull:'none',blend:'alpha',depthWrite:false}))
  node.name='Backlight • moving curls of haze'
  node.order=1
  return {node,gel(i,color,intensity){gels[i].value=color.map(v=>v*intensity)},dispose(){g.dispose();grain.dispose()}}
}
