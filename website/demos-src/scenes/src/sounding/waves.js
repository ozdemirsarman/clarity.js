// A common height and slope field for the water mesh, buoys and cast instruments.
// Each row gives its unit direction, angular wave number, amplitude and phase.
const spectrum=[
 [.597,-.802,.55,.48,.63], [.930,-.368,.86,.231,1.83],
 [.221,.975,.35,.238,-.36],[-.430,-.903,1.34,.111,2.78],
 [.799,.601,2.13,.058,.42],[-.880,.475,3.10,.034,1.07],
 [.391,-.921,.165,.32,3.10]
]
export const scaleHeight=(wind,mode)=>(.52+.89*wind)*(mode===2?1.50:mode===1?.80:1)
export function surfaceAt(x,z,t,wind,mode){
 const amplitude=scaleHeight(wind,mode),steep=.33+.47*wind
 let y=0,sx=0,sz=0
 for(const [dx,dz,k,a,phase] of spectrum){
  const w=k*(dx*x+dz*z)-Math.sqrt(9.81*k)*t*.78+phase,sw=Math.sin(w)
  const slope=k*Math.cos(w)*(1+steep*2*sw)*a*amplitude
  y+=a*amplitude*(sw+steep*(sw*sw-.5))
  sx+=slope*dx;sz+=slope*dz
 }
 return [y,sx,sz]
}
export const wavesGLSL=`
vec3 swell(vec2 p,float t,float wind,float mode){
 float amplitude=(.52+.89*wind)*(mode>1.5?1.50:(mode>.5?.80:1.));
 float steep=.33+.47*wind;
 vec3 field=vec3(0.);
 ${spectrum.map(([dx,dz,k,a,phase],i)=>`vec2 axis${i}=vec2(${dx},${dz});
 float ph${i}=dot(p,axis${i})*${k}-${(Math.sqrt(9.81*k)*.78).toFixed(6)}*t+${phase};
 float s${i}=sin(ph${i});
 field+=${a}*vec3(s${i}+steep*(s${i}*s${i}-.5),axis${i}*${k}*cos(ph${i})*(1.+steep*2.*s${i}));`).join('\n')}
 return field*amplitude;
}`
