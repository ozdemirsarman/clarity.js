import {Texture} from '@clarity-js/gl'

// Project the island's actual architecture and leaflets into a height atlas. The
// red/green channels store separate sun angles and let walls receive porch shade.
export function bakeHarbourShadow(b){
 const size=512,rgba=new Uint8Array(size*size*4),pos=b.pos,ind=b.index
 const x=new Float32Array(pos.length/3),z=new Float32Array(x.length)
 for(const [channel,slopeX,slopeZ] of [[0,.61,.46],[1,1.10,.52]]){
  for(let i=0;i<x.length;i++){
   const y=pos[i*3+1]
   x[i]=(pos[i*3]+slopeX*y+14)*size/23-.5
   z[i]=(pos[i*3+2]+slopeZ*y+12)*size/22-.5
  }
  for(let i=0;i<ind.length;i+=3){
   const a=ind[i],c=ind[i+1],d=ind[i+2]
   if(b.p[a*4]===1)continue
   const ax=x[a],az=z[a],bx=x[c]-ax,bz=z[c]-az,cx=x[d]-ax,cz=z[d]-az,area=bx*cz-bz*cx
   if(Math.abs(area)<.0001)continue
   const lowX=Math.max(0,Math.ceil(Math.min(ax,x[c],x[d]))),highX=Math.min(size-1,Math.floor(Math.max(ax,x[c],x[d])))
   const lowZ=Math.max(0,Math.ceil(Math.min(az,z[c],z[d]))),highZ=Math.min(size-1,Math.floor(Math.max(az,z[c],z[d])))
   const ya=pos[a*3+1],dyb=pos[c*3+1]-ya,dyc=pos[d*3+1]-ya
   for(let j=lowZ;j<=highZ;j++)for(let k=lowX;k<=highX;k++){
    const dx=k-ax,dz=j-az,u=(dx*cz-dz*cx)/area,v=(bx*dz-bz*dx)/area
    if(u<0||v<0||u+v>1)continue
    const depth=Math.round(Math.max(0,ya+u*dyb+v*dyc)*40),pixel=(k+j*size)*4+channel
    if(depth>rgba[pixel])rgba[pixel]=Math.min(255,depth)
   }
  }
 }
 return new Texture({width:size,height:size,data:rgba,filter:'linear'})
}
export function box(b,p,s,c,kind=0,yaw=0){
 const v=[],co=Math.cos(yaw),si=Math.sin(yaw)
 for(const y of [-1,1])for(const z of [-1,1])for(const x of [-1,1]){
  const xx=x*s[0]/2,zz=z*s[2]/2
  v.push([p[0]+xx*co-zz*si,p[1]+y*s[1]/2,p[2]+xx*si+zz*co])
 }
 for(const ids of [[1,5,7,3],[0,2,6,4],[4,6,7,5],[2,0,1,3],[2,3,7,6],[1,0,4,5]])b.face(ids.map(i=>v[i]),c,kind,1)
}
