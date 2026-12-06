import {Geometry} from '@clarity-js/gl'

export const TAU=Math.PI*2,PI=Math.PI
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const mix=(a,b,k)=>a+(b-a)*k
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=a=>mul(a,1/(Math.hypot(...a)||1))
export const tint=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export function randomSequence(seed){
 let x=(Number(seed)||0)>>>0
 return ()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296}
}
// Rings follow a local, untwisted frame so neighbouring ruffles and their hairs
// share the same attachment as the animal bends.
export function vertebralFrame(path,t){
 const axis=unit(sub(path(t+.0004),path(t-.0004)))
 const up=unit(cross([0,0,1],axis)),face=unit(cross(axis,up))
 return {p:path(t),axis,up,face}
}
export function ring(frame,r,a,depth=1){
 return add(frame.p,add(mul(frame.up,r*Math.cos(a)),mul(frame.face,r*Math.sin(a)*depth)))
}
export function radial(frame,a,depth=1){return unit(add(mul(frame.up,Math.cos(a)),mul(frame.face,Math.sin(a)/depth)))}

// Parametric surfaces may have open margins or two joined seams. Normals are
// formed from the actual grid, including its high-frequency pleats.
export class Skin {
 constructor(){this.pos=[];this.norm=[];this.albedo=[];this.detail=[];this.tris=[]}
 patch(nu,nv,point,color,kind,{loopU=false,loopV=false,flip=false}={}){
  const start=this.pos.length/3,pts=[]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pts.push(point(i/nu,j/nv))
  const at=(i,j)=>pts[j*(nu+1)+i]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const u=i/nu,v=j/nv
   const du=sub(at(i===nu?(loopU?1:nu):i+1,j),at(!i?(loopU?nu-1:0):i-1,j))
   const dv=sub(at(i,j===nv?(loopV?1:nv):j+1),at(i,!j?(loopV?nv-1:0):j-1))
   const n=unit(flip?cross(dv,du):cross(du,dv)),p=at(i,j),c=color(u,v)
   this.pos.push(...p);this.norm.push(...n);this.albedo.push(c[0],c[1],c[2],c[3]??1);this.detail.push(kind,u,v,c[4]??0)
   if(i<nu&&j<nv){
    const a=start+j*(nu+1)+i,b=a+1,c1=a+nu+1,d=c1+1
    if(flip)this.tris.push(a,c1,b,b,c1,d);else this.tris.push(a,b,c1,b,d,c1)
   }
  }
 }
 geometry(){return new Geometry({attributes:{position:{size:3,data:Float32Array.from(this.pos)},normal:{size:3,data:Float32Array.from(this.norm)},pigment:{size:4,data:Float32Array.from(this.albedo)},anatomy:{size:4,data:Float32Array.from(this.detail)}},index:Uint32Array.from(this.tris)})}
}
export class Field {
 constructor(template){this.template=template;this.anchors=[];this.x=[];this.y=[];this.z=[];this.colors=[]}
 put(p,axis,wide,length,depth,color,occlusion,variation,across){
  const y=unit(axis)
  const raw=across||((Math.abs(y[1])>.88)?[1,0,0]:[0,1,0])
  const x=unit(sub(raw,mul(y,dot(raw,y)))),z=unit(cross(x,y))
  this.anchors.push(...p,variation);this.x.push(...mul(x,wide));this.y.push(...mul(y,length));this.z.push(...mul(z,depth))
  this.colors.push(color[0],color[1],color[2],occlusion)
 }
 geometry(){
  const {attributes,index}=this.template
  const attr=(list,size)=>({size,instanced:true,data:Float32Array.from(list)})
  return new Geometry({instances:this.anchors.length/4,attributes:{...attributes,anchor:attr(this.anchors,4),axisX:attr(this.x,3),axisY:attr(this.y,3),axisZ:attr(this.z,3),coat:attr(this.colors,4)},index})
 }
}
export function organTemplate(shape,nu,nv){
 const skin=new Skin()
 const point=(u,v)=>{
  if(shape==='scale'){
   const a=TAU*u,w=Math.pow(Math.max(.0001,Math.sin(PI*Math.pow(v,1.18))),.64)
   return [Math.cos(a)*w,v,.15*w*Math.sin(a)+.23*Math.sin(v*PI)-.31*v*v]
  }
  const a=u*TAU
  let r
  if(shape==='club')r=.22*(1-v)+.22+.61*Math.pow(Math.max(0,Math.sin(Math.PI*clamp((v-.47)/.53))),.78)
  else if(shape==='pearl')r=Math.pow(Math.max(.000001,Math.sin(PI*Math.pow(v,.78))),.66)
  else r=Math.max(.006,1-v)**.53*(.84+.16*Math.sin(v*PI))
  if(shape==='club')r*=Math.min(1,(1-v)*18+.005)
  return [Math.cos(a)*r+.31*v*v,v,Math.sin(a)*r+.16*v*v]
 }
 skin.patch(nu,nv,point,()=>[1,1,1],0,{loopU:true})
 const g=skin.geometry()
 return {attributes:{position:g.attributes.position,normal:g.attributes.normal,anatomy:g.attributes.anatomy},index:g.index.data}
}
