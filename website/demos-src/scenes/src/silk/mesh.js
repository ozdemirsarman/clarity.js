import { Geometry } from '@clarity-js/gl'

export const TAU=Math.PI*2
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=a=>{const w=1/(Math.hypot(...a)||1);return a.map(x=>x*w)}
export const add=(a,b)=>a.map((v,i)=>v+b[i])
export const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export const mul=(v,s)=>v.map(x=>x*s)
export function rng(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}

// Surface coordinates are carried into the material, preserving brushmarks across each joint.
export class Mesh {
  p=[];n=[];uv=[];tag=[];indices=[]
  vertex(p,n,uv,tag){const i=this.p.length/3;this.p.push(...p);this.n.push(...n);this.uv.push(...uv);this.tag.push(...tag);return i}
  strip(a,b,c,d){this.indices.push(a,b,d,b,c,d)}
  ball(center,radii,kind,seed=0,rings=15,segments=24,shape=null){
    const start=this.p.length/3
    for(let j=0;j<=rings;j++){
      const t=j/rings,phi=(t-.5)*Math.PI
      for(let k=0;k<=segments;k++){
        const u=k/segments,a=u*TAU,dir=[Math.cos(a)*Math.cos(phi),Math.sin(phi),Math.sin(a)*Math.cos(phi)]
        const warp=shape?shape(dir):[1,1,1]
        const v=dir.map((x,i)=>x*radii[i]*warp[i])
        this.vertex(add(center,v),unit(dir.map((x,i)=>x/radii[i])),[u,t],[kind,seed,0,0])
        if(j&&k){const h=start+j*(segments+1)+k;this.strip(h-segments-2,h-segments-1,h,h-1)}
      }
    }
  }
  tube(path,kind,seed=0,sides=10,tagger=null,groove=0){
    const start=this.p.length/3
    for(let j=0;j<path.length;j++){
      const a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],v=path[j]
      const axis=unit(b.slice(0,3).map((x,i)=>x-a[i]))
      const tx=unit(cross(axis,Math.abs(axis[2])<.85?[0,0,1]:[0,1,0])),ty=unit(cross(axis,tx))
      const f=j/(path.length-1),tag=tagger?tagger(f):[kind,seed,0,0]
      for(let k=0;k<=sides;k++){
        const u=k/sides,theta=u*TAU
        const n=add(mul(tx,Math.cos(theta)),mul(ty,Math.sin(theta)))
        const r=v[3]*(1+groove*(.50*Math.sin(9*theta+.6*Math.sin(f*9+seed))+.56*Math.sin(16*theta+f*12)))
        this.vertex(v.slice(0,3).map((x,i)=>x+n[i]*r),n,[u,f],tag)
        if(j&&k){const h=start+j*(sides+1)+k;this.strip(h-sides-2,h-sides-1,h,h-1)}
      }
    }
  }
  geometry(){
    return new Geometry({attributes:{position:{data:new Float32Array(this.p)},normal:{data:new Float32Array(this.n)},uv:{size:2,data:new Float32Array(this.uv)},tag:{size:4,data:new Float32Array(this.tag)}},index:this.p.length/3>65534?new Uint32Array(this.indices):new Uint16Array(this.indices)})
  }
}
