const tau=2*Math.PI
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const sites=[
  ['beacon',0,12,0,9,.88,.43,1],['split',30,16,-28,10,.77,2.16,1],['gate',-29,21,-43,8,1.03,4.93,1],
  ['reed',-23,6.8,8,5.1,.80,3.14,0],['needle',12,28,-83,11,.79,1.16,0],['gull',53,11,-59,7.2,.83,.78,0],
  ['drift',-63,13,-82,13,.78,5.57,0],['crown',-96,31,-133,10.6,.87,1.87,0],['quarry',75,25,-105,13,.83,6.11,0],
  ['shale',-12,12,-145,9.5,.77,2.67,0],['morn',98,9,-36,7.3,.73,4.21,0],
  ['eave',78,17,51,8.7,.72,1.76,0],['solace',-87,18,40,12,.89,2.96,0],['loft',-68,30,-18,8.5,.71,4.92,0]
]
export const ISLANDS=sites.map(([id,x,y,z,r,aspect,seed,hero])=>({id,x,y,z,r,aspect,seed,hero:!!hero}))
export function edgeRadius(i,a){
  const f=i.seed,rad=i.r*(.91+.102*Math.sin(3*a+f)+.081*Math.cos(5*a-f*.7)+.051*Math.cos(8*a+1.3*f)+.027*Math.sin(13*a+f))
  return rad/Math.sqrt(Math.cos(a)**2+Math.sin(a)**2/(i.aspect*i.aspect))
}
const channelsBySite={beacon:[[1.34,1.38,.91]],split:[[2.15,1.87,.86],[1.55,1.21,.72]],gate:[[.56,.76,.70]],needle:[[1.74,1.40,.82]],drift:[[1.14,1.18,.62]],quarry:[[2.20,.91,.74]],reed:[[.95,.49,.64]]}
export const waterways=ISLANDS.flatMap(i=>(channelsBySite[i.id]||[]).map(([a,width,len],j)=>{
  const dx=Math.cos(a),dz=Math.sin(a),distance=edgeRadius(i,a)
  const end=[i.x+distance*dx,i.z+distance*dz]
  return {island:i,dx,dz,width,end,len:i.r*(.87+len*.72),seed:i.seed+2.75*j}
}))
export function riverPoint(c,t){
  const i=c.island,across=i.r*.115*Math.sin(Math.PI*t)*(Math.sin(5.8*t+.75*c.seed)+.42*Math.sin(12.*t+c.seed))
  const d=(t-1)*c.len
  return [c.end[0]+c.dx*d-c.dz*across,i.y+.16+.47*(1-t)+.027*Math.sin(t*5)*Math.sin(Math.PI*t),c.end[1]+c.dz*d+c.dx*across]
}
export function riverWidth(c,t){return c.width*(.40+.6*smooth(0,.18,t))*(1+.12*Math.sin(12*t+c.seed)*Math.sin(Math.PI*t))}
export const waterfalls=waterways.map(c=>{
  const [x,y,z]=riverPoint(c,1)
  return {x,y,z,dx:c.dx,dz:c.dz,width:c.width,drop:c.island.r*(c.island.hero?1.95:2.20)}
})
function flats(i,x,z){
  const u=(x-i.x)/i.r,v=(z-i.z)/i.r,f=i.seed
  const ridge=.58+.32*Math.sin(3.1*u+1.63*v+f)+.15*Math.cos(5.5*v-3.9*u+f)
  return i.y+i.r*(.055+.125*ridge+.032*Math.sin(6.3*u+5.8*v+.8*f)+.019*Math.sin(11.8*u-5.4*v+f)+.012*Math.cos(17.*v+f))-.033*Math.sin(1.3*x+.45*z)
}
export function channelAt(c,x,z){
  const dx=x-c.end[0],dz=z-c.end[1],t=1+(dx*c.dx+dz*c.dz)/c.len
  if(t<0||t>1.025)return null
  const p=riverPoint(c,Math.min(1,t)),w=riverWidth(c,Math.min(t,1))
  const across=Math.abs((x-p[0])*(-c.dz)+(z-p[2])*c.dx)
  return {t,p,w,across}
}
export function islandY(i,x,z){
  let y=flats(i,x,z)
  for(const c of waterways){
    if(c.island!==i)continue
    const hit=channelAt(c,x,z);if(!hit)continue
    const {t,p,w,across}=hit
    const cut=1-smooth(w*.48,w*.51+i.r*.16,across)
    const start=smooth(-.015,.075,t)
    y+=(Math.min(y,p[1]-.125+.058*(across/(w*.50))**2)-y)*cut*start
  }
  return y
}
export function terrainHeight(x,z){
  let y=-Infinity
  for(const i of ISLANDS){
    const dx=x-i.x,dz=z-i.z
    if(Math.hypot(dx,dz)<=edgeRadius(i,Math.atan2(dz,dx)))y=Math.max(y,islandY(i,x,z))
  }
  return y
}
export const TAU=tau
