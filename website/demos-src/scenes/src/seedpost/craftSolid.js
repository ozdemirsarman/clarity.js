// Small solid forms share one indexed mesh and a hand-painted material palette.
import { Batch, TAU, add, mul, unit, blend, random } from '../caldera/land.js'
export { Batch, TAU, add, mul, unit, blend, random }
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const delta=(a,b)=>a.map((v,i)=>v-b[i])
export const mixPoint=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function frameAround(axis) {
  const u=unit(cross(axis,Math.abs(axis[1])<.83?[0,1,0]:[1,0,0]))
  return [u,cross(axis,u)]
}
function connect(batch,previous,row){
  for(let i=0;i<row.length;i++){
    const j=(i+1)%row.length
    batch.index.push(previous[i],row[i],row[j],previous[i],row[j],previous[j])
  }
}
export function tube(b,points,radii,colour,kind=0,sides=7){
  let prev,guide
  for(let j=0;j<points.length;j++){
    const axis=unit(delta(points[Math.min(j+1,points.length-1)],points[Math.max(0,j-1)]))
    if(!guide)guide=frameAround(axis)[0]
    const second=unit(cross(axis,guide));guide=unit(cross(second,axis))
    const row=[]
    for(let i=0;i<sides;i++){
      const a=TAU*i/sides,n=add(mul(guide,Math.cos(a)),mul(second,Math.sin(a)))
      row.push(b.vertex(add(points[j],mul(n,radii[j])),n,colour,kind,1,i/sides,j/(points.length-1)))
    }
    if(prev)connect(b,prev,row);prev=row
  }
}
export function profile(b,origin,levels,colour,kind=0,angle=0,steps=32){
  let prev
  for(let j=0;j<levels.length;j++){
    const [y,rx,rz,dx=0,dz=0]=levels[j],a0=levels[Math.max(0,j-1)],a1=levels[Math.min(j+1,levels.length-1)]
    const slope=((a1[1]-a0[1])+(a1[2]-a0[2]))*.5/Math.max(.0001,a1[0]-a0[0]),row=[]
    for(let i=0;i<steps;i++){
      const a=i*TAU/steps,xx=Math.cos(a),zz=Math.sin(a)
      const rotate=(x,z)=>[x*Math.cos(angle)-z*Math.sin(angle),x*Math.sin(angle)+z*Math.cos(angle)]
      const [x,z]=rotate(rx*xx+dx,rz*zz+dz),[nx,nz]=rotate(xx/Math.max(rx,.005),zz/Math.max(rz,.005))
      row.push(b.vertex(add(origin,[x,y,z]),unit([nx,-slope/Math.max(.005,(rx+rz)*.5),nz]),colour,kind,1,i/steps,j/(levels.length-1)))
    }
    if(prev)connect(b,prev,row);prev=row
  }
}
export function pebble(b,p,scales,colour,kind=0,angle=0){
  const levels=Array.from({length:10},(_,i)=>{const a=(i/9-.5)*Math.PI;return [scales[1]*Math.sin(a),scales[0]*Math.max(.001,Math.cos(a)),scales[2]*Math.max(.001,Math.cos(a))]})
  profile(b,p,levels,colour,kind,angle,14)
}
export function box(b,p,s,c,kind=0,yaw=0){
  const corners=[]
  for(const y of [-1,1])for(const z of [-1,1])for(const x of [-1,1]){
    const X=x*s[0]*.5,Z=z*s[2]*.5;corners.push(add(p,[X*Math.cos(yaw)-Z*Math.sin(yaw),y*s[1]*.5,X*Math.sin(yaw)+Z*Math.cos(yaw)]))
  }
  for(const ids of [[1,3,7,5],[0,4,6,2],[4,5,7,6],[2,3,1,0],[2,6,7,3],[1,5,4,0]])b.face(ids.map(i=>corners[i]),c,kind,1)
}
