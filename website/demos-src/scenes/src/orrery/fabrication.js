import {Geometry} from '@clarity-js/gl'
const tau=2*Math.PI
export const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k)
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=a=>mul(a,1/(Math.hypot(...a)||1))
export class Loom{
 constructor(){this.p=[];this.n=[];this.d=[];this.ids=[]}
 sheet(w,h,kind,point,tag=()=>0,wrapU=false){
  const base=this.p.length/3,p=[]
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)p.push(point(i/w,j/h))
  const at=(i,j)=>p[j*(w+1)+i]
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const u=i/w,v=j/h,a=base+j*(w+1)+i
   const du=sub(at(i===w?(wrapU?1:i):i+1,j),at(i===0?(wrapU?w-1:0):i-1,j)),dv=sub(at(i,Math.min(h,j+1)),at(i,Math.max(0,j-1)))
   this.p.push(...at(i,j));this.n.push(...unit(cross(du,dv)));this.d.push(kind,u,v,tag(u,v))
   if(i<w&&j<h)this.ids.push(a,a+1,a+w+1,a+1,a+w+2,a+w+1)
  }
 }
 ring(x,y,z,rad,tube,kind,start=0,end=tau){
  this.sheet(Math.ceil(112*(end-start)/tau),12,kind,(u,v)=>{const a=start+u*(end-start),b=v*tau,r=rad+tube*Math.cos(b);return [x+r*Math.cos(a),y+r*Math.sin(a),z+tube*Math.sin(b)]},()=>0,end-start>6.28)
 }
 turn(x,y,levels,kind,steps=128){
  const n=levels.length-1
  this.sheet(steps,n,kind,(u,v)=>{const [r,z]=levels[Math.round(v*n)],a=u*tau;return [x+r*Math.cos(a),y+r*Math.sin(a),z]},()=>0,true)
 }
 housings(levels,kind){
  const n=levels.length-1
  this.sheet(96,n,kind,(u,v)=>{const [y,a,b]=levels[Math.round(v*n)],t=u*tau,c=Math.cos(t),s=Math.sin(t);return [a*Math.sign(c)*Math.abs(c)**.48,y,b*Math.sign(s)*Math.abs(s)**.51]},()=>0,true)
 }
 arcTube(path,radius,kind,steps=40,slices=10){
  this.sheet(steps,slices,kind,(u,v)=>{
   const p=path(u),d=unit(sub(path(Math.min(1,u+.0003)),path(Math.max(0,u-.0003)))),a=unit(cross(d,Math.abs(d[2])>.82?[0,1,0]:[0,0,1])),b=unit(cross(d,a)),r=typeof radius==='function'?radius(u):radius
   return add(p,add(mul(a,r*Math.cos(v*tau)),mul(b,r*Math.sin(v*tau))))
  })
 }
 geometry(){return new Geometry({attributes:{position:{data:Float32Array.from(this.p)},normal:{data:Float32Array.from(this.n)},mark:{size:4,data:Float32Array.from(this.d)}},index:Uint32Array.from(this.ids)})}
}
export function instrument(){
 const g=new Loom(),Y=.14
 // Double-rolled bezel and the enamel cast-iron housing are different pieces with
 // a real reveal between them. The outer graduations run around the ground glass.
 g.turn(0,Y,[[.96,-.29],[1.056,-.32],[1.132,-.29],[1.16,-.235],[1.164,.07],[1.159,.155],[1.147,.202],[1.111,.229],[1.00,.229],[.969,.193],[.959,.145]],0)
 g.turn(0,Y,[[.949,.074],[.960,.148],[.970,.197],[.988,.221],[1.002,.233],[1.023,.230],[1.027,.213],[.997,.193],[.982,.148]],1)
 g.turn(0,Y,[[1.048,.216],[1.050,.237],[1.104,.237],[1.108,.222]],2)
 g.ring(0,Y,.232,1.039,.009,1);g.ring(0,Y,.211,1.129,.009,1)
 g.ring(0,Y,-.259,1.146,.016,1);g.ring(0,Y,-.170,1.165,.011,1)
 for(let i=0;i<14;i++){
  const a=tau*(i+.5)/14,x=1.084*Math.cos(a),y=Y+1.084*Math.sin(a)
  g.turn(x,y,[[.002,.242],[.015,.246],[.021,.242],[.024,.233],[.023,.230]],3,12)
 }
 // Enamel pedestal, polished reveal at its foot, and two splayed brass brackets.
 g.housings([[-1.34,.74,.332],[-1.32,.825,.392],[-1.27,.843,.40],[-1.227,.823,.392],[-1.19,.787,.36],[-1.118,.66,.305],[-1.068,.59,.256],[-1.042,.55,.241],[-1.039,.01,.01]],0)
 g.housings([[-1.313,.823,.390],[-1.299,.843,.401],[-1.284,.846,.403],[-1.275,.843,.40]],1)
 for(const side of [-1,1]){
  const stem=t=>[side*(.48+.48*t-.12*Math.sin(t*Math.PI)),-1.09+.97*t,-.475-.054*Math.sin(t*Math.PI)]
  g.arcTube(stem,t=>.074+.044*Math.cos(t*tau)*.5,1,42,14)
  g.ring(side*1.087,Y-.258,.017,.077,.016,1)
  g.turn(side*1.087,Y-.258,[[.001,.042],[.049,.044],[.064,.035],[.067,.021]],1,26)
 }
 // Mechanical ammeter and pressure dial. Ink ring and needle are engraved in the drawing shader.
 g.turn(.51,-1.161,[[.001,.401],[.087,.401],[.095,.395],[.099,.383],[.099,.357]],1,36)
 g.turn(.51,-1.161,[[.001,.404],[.084,.404]],4,42)
 const box=(x,y,z,w,h,d,kind)=>{
  for(const [a,b,c] of [[[w,0,0],[0,h,0],[0,0,d]],[[0,h,0],[0,0,d],[w,0,0]],[[0,0,d],[w,0,0],[0,h,0]]]){
   for(const sign of [-1,1])g.sheet(1,1,kind,(u,v)=>add([x,y,z],add(mul(c,sign),add(mul(a,(u*2-1)*sign),mul(b,v*2-1)))))
  }
 }
 box(-.04,-1.164,.386,.298,.044,.008,5)
 for(const x of [-.31,.23])g.turn(x,-1.164,[[.001,.400],[.010,.400],[.012,.396]],3,12)
 return g.geometry()
}
export function porthole(which){
 const g=new Loom(),Y=.14,z=which==='back'?-.237:.18
 g.sheet(148,41,which==='back'?0:1,(u,v)=>{
  const a=u*tau,r=.977*Math.max(.000025,v);return [r*Math.cos(a),Y+r*Math.sin(a),z+(which==='back'?.012:.112)*(1-v*v)]
 },()=>0,true)
 return g.geometry()
}
