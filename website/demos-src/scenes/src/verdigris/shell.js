import {Geometry} from '@clarity-js/gl'

const pi=Math.PI,tau=2*pi,clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
// Two valves grow outwards from the hinge. The ribs continue across the scalloped lip.
function valve(u,v,side){
  const a=(u-.5)*2.52+.046*Math.sin(2.8*v)-.018
  const phase=tau*((u-.5)*19+.072*Math.sin(6.5*u+4*v)+.055*Math.cos(19*u-1.5*v))
  const crest=(.5+.5*Math.cos(phase))**1.7
  const long=2.47-.20*Math.abs(2*u-1)**2+.045*Math.sin(7*a)+.026*Math.sin(12*a)
  const r=.11+v*(long+.075*(crest-.47)*v**5)
  const x=r*Math.sin(a)*.86+.045*Math.sin(3*v)*v-.035
  const y=-1.18+r*Math.cos(a)+.028*Math.sin(4*a+v)
  const dome=Math.sin(pi*v)**.91
  const ribs=(crest-.36)*(.028+.101*v)*smooth(v*6)*(.70+.30*Math.sin(pi*v))
  const growth=.010*Math.cos(92*v+2.4*Math.sin(5*a)+.55*Math.sin(18*a))*smooth(v*5)
  const cross=.023*Math.sin(7*a+4*v)+.022*Math.sin(11*a-5*v)
  const z=.055*Math.sin(2*a)+.125*v+.09*Math.sin(a)*v+side*((side===1?.48:.30)*dome+.038+.046*v+ribs+growth+cross*dome)
  return [x,y,z]
}
function normal(at,u,v){
  const a=at(clamp(u-.0003),v),b=at(clamp(u+.0003),v),c=at(u,clamp(v-.0003)),d=at(u,clamp(v+.0003))
  const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=d[0]-c[0],by=d[1]-c[1],bz=d[2]-c[2]
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,r=Math.hypot(x,y,z)||1
  return [x/r,y/r,z/r]
}
function wing(side,u,v){
  const x=side*(.10+.92*u)*(1-.10*v)-.03
  const y=-1.24+.09*u+.58*v*(1-.21*u)+.08*Math.sin(pi*u)*v+.022*Math.cos(16*u)*v
  const z=.04-.14*u+.042*Math.cos(22*u+v*5)*v+.045*Math.sin(pi*v)
  return [x,y,z]
}
export function makeShell(){
  const pos=[],norm=[],uv=[],stamp=[],idx=[],tiles=[]
  function grid(at,cols,rows,side,map,paintable=true){
    const off=pos.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,n=normal(at,u,v)
      pos.push(...at(u,v));norm.push(n[0]*side,n[1]*side,n[2]*side);uv.push(u,v);stamp.push(...map(u,v))
    }
    for(let j=0;j<rows;j+=10)for(let i=0;i<cols;i+=12){
      const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],start=idx.length
      for(let y=j;y<Math.min(j+10,rows);y++)for(let x=i;x<Math.min(i+12,cols);x++){
        const k=off+y*(cols+1)+x,l=k+cols+1
        idx.push(k,k+1,l,l,k+1,l+1)
        for(const vi of [k,k+1,l,l+1])for(let c=0;c<3;c++){const val=pos[vi*3+c];min[c]=Math.min(min[c],val);max[c]=Math.max(max[c],val)}
      }
      if(paintable)tiles.push({min,max,start,end:idx.length})
    }
  }
  const map=(u,v,side)=>[.005+.49*u+(side<0?.5:0),.005+.99*v]
  for(const side of [1,-1])grid((u,v)=>valve(u,v,side),228,86,side,(u,v)=>map(u,v,side))
  const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k)
  grid((u,v)=>mix(valve(u,1,1),valve(u,1,-1),v),228,2,1,(u,v)=>map(u,1,v>.5?-1:1))
  for(const edge of [0,1])grid((u,v)=>mix(valve(edge,u,1),valve(edge,u,-1),v),64,2,edge===1?1:-1,(u,v)=>map(edge,u,v>.5?-1:1))
  for(const side of [-1,1])grid((u,v)=>wing(side,u,v),44,18,side,(u,v)=>map(side>0?.84+.15*u:.16-.15*u,.01+.22*v,1))
  // The rounded umbo closes the hinge between the two valves and grows into the fan.
  grid((u,v)=>{
    const a=tau*u,phi=(v-.5)*pi,k=Math.cos(phi),lobe=.94+.06*Math.cos(a*3+phi)
    return [-.05+.33*k*Math.cos(a)*lobe,-1.074+.176*Math.sin(phi)+.035*k*Math.cos(a),.006+.245*k*Math.sin(a)*lobe]
  },66,30,-1,(u,v)=>[.203+.041*u,.011+.064*v])
  const P=new Float32Array(pos),A=new Float32Array(stamp),I=new Uint32Array(idx)
  const geometry=new Geometry({attributes:{position:{data:P},normal:{data:new Float32Array(norm)},uv:{data:new Float32Array(uv),size:2},stamp:{data:A,size:2}},index:I})
  // The brush uses the same indexed triangles as the displayed metal; convex and concave faces get independent atlas space.
  function pick(ray){
    if(!ray)return null
    const o=ray.origin,d=ray.direction,ox=o[0],oy=o[1],oz=o[2],dx=d[0],dy=d[1],dz=d[2]
    let best=Infinity,hit=null
    for(const tile of tiles){
      let lo=0,hi=best
      for(let c=0;c<3;c++){
        if(Math.abs(d[c])<1e-9){if(o[c]<tile.min[c]||o[c]>tile.max[c])hi=-1;continue}
        const a=(tile.min[c]-o[c])/d[c],b=(tile.max[c]-o[c])/d[c]
        lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
      }
      if(hi<lo)continue
      for(let n=tile.start;n<tile.end;n+=3){
        const a=I[n],b=I[n+1],c=I[n+2],k=3*a,l=3*b,m=3*c
        const ex=P[l]-P[k],ey=P[l+1]-P[k+1],ez=P[l+2]-P[k+2],fx=P[m]-P[k],fy=P[m+1]-P[k+1],fz=P[m+2]-P[k+2]
        const hx=dy*fz-dz*fy,hy=dz*fx-dx*fz,hz=dx*fy-dy*fx,det=ex*hx+ey*hy+ez*hz
        if(Math.abs(det)<1e-8)continue
        const qx=ox-P[k],qy=oy-P[k+1],qz=oz-P[k+2],u=(qx*hx+qy*hy+qz*hz)/det
        if(u<0||u>1)continue
        const tx=qy*ez-qz*ey,ty=qz*ex-qx*ez,tz=qx*ey-qy*ex,v=(dx*tx+dy*ty+dz*tz)/det
        if(v<0||u+v>1)continue
        const t=(fx*tx+fy*ty+fz*tz)/det
        if(t<0||t>=best)continue
        best=t;hit={u:A[a*2]*(1-u-v)+A[b*2]*u+A[c*2]*v,v:A[a*2+1]*(1-u-v)+A[b*2+1]*u+A[c*2+1]*v}
      }
    }
    return hit
  }
  return {geometry,pick}
}
