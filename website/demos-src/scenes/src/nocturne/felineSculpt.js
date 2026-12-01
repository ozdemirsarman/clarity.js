import { Geometry } from '@clarity-js/gl'
import { legRest,bones,tailRest } from './felineRig.js'

const tau=2*Math.PI
export const blend=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const norm=v=>{const k=Math.hypot(...v)||1;return v.map(c=>c/k)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const between=(a,b,t)=>a.map((v,i)=>blend(v,b[i],t))
const smin=(a,b,r)=>{const k=Math.max(0,r-Math.abs(a-b));return Math.min(a,b)-k*k/(4*r)}
const ell=(x,y,z,rx,ry,rz)=>(Math.sqrt(x*x/(rx*rx)+y*y/(ry*ry)+z*z/(rz*rz))-1)*Math.min(rx,ry,rz)
const capsule=(x,y,z,a,b,r0,r1,wz=1)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=(b[2]-a[2])*wz
  const u=x-a[0],v=y-a[1],w=(z-a[2])*wz
  const t=Math.max(0,Math.min(1,(u*dx+v*dy+w*dz)/(dx*dx+dy*dy+dz*dz)))
  return Math.sqrt((u-t*dx)**2+(v-t*dy)**2+(w-t*dz)**2)-blend(r0,r1,t)
}
const chest=[.422,.745,0],atlas=[.675,1.048,0]
function field(x,y,z){
  const side=Math.abs(z)
  let d=2
  if(y>.36 && x<.80){
    const arch=.025*Math.cos((x+.08)*3.05)
    d=ell(x+.035,y-.726-arch,z,.618,.239,.213)
    d=smin(d,ell(x-.302,y-.705,z,.307,.271,.218),.055)
    d=smin(d,ell(x+.529,y-.742,z,.327,.273,.225),.063)
    if(x>.18)d=smin(d,capsule(x,y,z,chest,atlas,.200,.153,1.05),.080)
    // Moving shoulder blade and gluteal muscles flank the single connected body.
    const r=x>0?.135:.165
    d=smin(d,ell(x-(x>0?.384:-.525),y-.714,side-.145,r,.225,.092),.049)
  }
  if(x>.479 && y>.81){
    const dx=x-.765,dy=y-1.072
    let skull=ell(dx-.085*dy,dy,z,.244,.198,.218)
    skull=smin(skull,ell(x-.841,y-1.004,side-.090,.156,.112,.124),.034)
    skull=smin(skull,ell(x-.963,y-.997,side-.071,.099,.067,.077),.018)
    skull=smin(skull,ell(x-.953,y-.953,z,.089,.054,.086),.018)
    skull=smin(skull,capsule(x,y,side,[.890,1.143,.082],[.831,1.142,.174],.036,.030),.014)
    // The concave bridge between the whisker pads meets a short nasal saddle.
    skull=smin(skull,capsule(x,y,z,[.913,1.101,0],[1.030,1.025,0],.049,.034,1.2),.022)
    d=smin(d,skull,.061)
  }
  if(y<.96 && x>-.88 && x<.825){
    const front=x>-.032
    const leg=legRest[front?0:2],r=front?[.105,.073,.037,.045]:[.145,.099,.050,.048]
    let l=capsule(x,y,side,leg[0],leg[1],r[0],r[1],front?1.12:1.28)
    l=smin(l,capsule(x,y,side,leg[1],leg[2],r[1]*.96,r[2],1.08),.022)
    l=smin(l,capsule(x,y,side,leg[2],leg[3],r[2],r[3],1.03),.012)
    const foot=leg[3],f=x-foot[0]
    if(y<.16){
      l=smin(l,ell(f-.026,y-.063,side-foot[2],.095,.048,.057),.019)
      for(let k=-1;k<=1;k++)l=smin(l,ell(f-.077+Math.abs(k)*.012,y-.043,side-foot[2]-k*.031,.048,.031,.0225),.006)
      l=Math.max(l,.015-y)
    }
    d=smin(d,l,.059)
  }
  return d
}
const single=id=>[id,0,0,0,1,0,0,0]
const pair=(a,b,t)=>[a,b,0,0,1-t,t,0,0]
function bodyWeights(x,y,z){
  if(y>.87&&x>.45){
    const h=smooth(.49,.72,x+.46*(y-1.0))
    return pair(0,1,h)
  }
  const i=(x<-.05?2:0)+(z>=0?0:1),k=bones.legs+4*i
  const l=legRest[i],seg=y>l[1][1]?0:y>l[2][1]?1:2
  const f=Math.max(0,Math.min(1,(y-l[seg+1][1])/(l[seg][1]-l[seg+1][1])))
  const axisX=blend(l[seg+1][0],l[seg][0],f),axisZ=blend(l[seg+1][2],l[seg][2],f)
  const reach=i<2?.146:.193
  const radial=Math.hypot((x-axisX)/reach,(z-axisZ)/(.112+.022*(i>=2)))
  // A skin vertex on the underside can share a height with an opposite elbow.
  // Only tissue inside the local muscle envelope belongs to that leg.
  const local=1-smooth(.70,1.49,radial)
  const alpha=(1-smooth(.62,.9,y))*blend(1,local,smooth(.335,.426,y))
  if(alpha<=.001)return single(0)
  let lower=0,q=1
  if(y>l[1][1]-.073){lower=0;q=smooth(l[1][1]-.073,l[1][1]+.073,y)}
  else if(y>l[2][1]-.043){lower=1;q=smooth(l[2][1]-.043,l[2][1]+.043,y)}
  else{lower=2;q=smooth(.075,l[2][1]-.041,y)}
  return [k+lower,k+lower+1,0,0,alpha*q,alpha*(1-q),1-alpha,0]
}

export class FelineMesh{
  p=[];n=[]; uv=[];kind=[];joints=[];weights=[];indices=[]
  vertex(p,n,uv,what,skin){
    const i=this.p.length/3
    this.p.push(...p);this.n.push(...n);this.uv.push(...uv);this.kind.push(what)
    this.joints.push(skin[0],skin[1],skin[2],skin[3]);this.weights.push(skin[4],skin[5],skin[6],skin[7]);return i
  }
  grid(n,m,fn){
    const start=this.p.length/3
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      fn(i/n,j/m)
      if(i&&j){const v=start+j*(n+1)+i;this.indices.push(v-n-2,v-n-1,v,v-n-2,v,v-1)}
    }
  }
  tube(points,radii,kind,skin,sides=6){
    const start=this.p.length/3
    for(let j=0;j<points.length;j++){
      const t=j/(points.length-1),a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)]
      const axis=norm(b.map((x,k)=>x-a[k]))
      const tx=norm(cross(axis,Math.abs(axis[2])<.91?[0,0,1]:[0,1,0])),ty=cross(axis,tx)
      const weights=typeof skin==='function'?skin(t):skin
      for(let i=0;i<=sides;i++){
        const th=i/sides*tau,n=tx.map((v,k)=>v*Math.cos(th)+ty[k]*Math.sin(th))
        const p=points[j].map((v,k)=>v+radii[j]*n[k])
        this.vertex(p,n,[i/sides,t],kind,weights)
        if(i&&j){const v=start+j*(sides+1)+i;this.indices.push(v-sides-2,v-sides-1,v,v-sides-2,v,v-1)}
      }
    }
  }
  geo(){
    const attr=(a,size)=>({data:new Float32Array(a),size})
    const g=new Geometry({attributes:{position:attr(this.p,3),normal:attr(this.n,3),uv:attr(this.uv,2),part:attr(this.kind,1),jointIds:attr(this.joints,4),weights:attr(this.weights,4)},index:this.p.length/3>65535?new Uint32Array(this.indices):new Uint16Array(this.indices)})
    g.bounds={center:[-.34,.75,0],radius:2.25};return g
  }
}

// A surface-net reconstruction joins the rib cage, skull, limbs and toe pads
// before skinning. Adjacent muscles share vertices through the entire gait.
export function sculptBody(mesh){
  const step=.0175,origin=[-.956,-.044,-.346],nx=121,ny=80,nz=41,nxy=nx*ny
  const phi=new Float32Array(nx*ny*nz),ids=new Int32Array(phi.length);ids.fill(-1)
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)phi[x+y*nx+z*nxy]=field(origin[0]+x*step,origin[1]+y*step,origin[2]+z*step)
  const dx=[0,1,0,1,0,1,0,1],dy=[0,0,1,1,0,0,1,1],dz=[0,0,0,0,1,1,1,1]
  const offsets=dx.map((v,i)=>v+dy[i]*nx+dz[i]*nxy)
  const crossings=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]
  const d=new Float32Array(8)
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const key=x+y*nx+z*nxy;let mask=0
    for(let i=0;i<8;i++){d[i]=phi[key+offsets[i]];if(d[i]<0)mask|=1<<i}
    if(!mask||mask===255)continue
    let px=0,py=0,pz=0,n=0
    for(const [a,b] of crossings){
      if((d[a]<0)===(d[b]<0))continue
      const h=d[a]/(d[a]-d[b]);n++;px+=blend(dx[a],dx[b],h);py+=blend(dy[a],dy[b],h);pz+=blend(dz[a],dz[b],h)
    }
    const p=[origin[0]+(x+px/n)*step,origin[1]+(y+py/n)*step,origin[2]+(z+pz/n)*step],e=.003
    const normal=norm([field(p[0]+e,p[1],p[2])-field(p[0]-e,p[1],p[2]),field(p[0],p[1]+e,p[2])-field(p[0],p[1]-e,p[2]),field(p[0],p[1],p[2]+e)-field(p[0],p[1],p[2]-e)])
    ids[key]=mesh.vertex(p,normal,[0,0],0,bodyWeights(...p))
    if(!x||!y||!z)continue
    for(const [edge,a,b] of [[1,nx,nxy],[2,nxy,1],[4,1,nx]]){
      if((d[0]<0)===(d[edge]<0))continue
      const v0=ids[key],v1=ids[key-a],v2=ids[key-a-b],v3=ids[key-b]
      if(Math.min(v1,v2,v3)<0)continue
      if(d[0]<0)mesh.indices.push(v0,v1,v2,v0,v2,v3)
      else mesh.indices.push(v0,v3,v2,v0,v2,v1)
    }
  }
}

function curve(points,n){
  const out=[]
  for(let i=0;i<=n;i++){
    const t=i/n,u=1-t
    out.push(points[0].map((v,k)=>u**3*v+3*t*u*u*points[1][k]+3*t*t*u*points[2][k]+t**3*points[3][k]))
  }
  return out
}
function globe(mesh,c,r,k,skin){
  mesh.grid(14,9,(a,b)=>{
    const th=a*tau,ph=(b-.5)*Math.PI
    const n=[Math.cos(th)*Math.cos(ph),Math.sin(ph),Math.sin(th)*Math.cos(ph)]
    mesh.vertex(c.map((v,j)=>v+n[j]*r[j]),norm(n.map((v,j)=>v/r[j])),[a,b],k,skin)
  })
}
function eye(mesh,s){
  const center=[.935,1.106,s*.151],skin=single(1),N=norm([.74,.12,s*.66]),U=norm([-.664,.055,s*.744]),V=norm(cross(U,N)).map(v=>v*s)
  // The outer corner is higher and farther back on the orbital rim.
  function point(x,v,coating=0){
    const arch=Math.max(0,1-x*x)**.82
    const yy=v*arch*(v>0?.040:.033)+.011*x
    const bead=.024*(1-x*x)*(1-v*v)+coating
    return center.map((p,i)=>p+U[i]*(x*.081)+V[i]*yy+N[i]*bead)
  }
  mesh.grid(29,13,(a,b)=>{
    const x=2*a-1,v=2*b-1
    const n=norm(N.map((q,i)=>q+x*.39*U[i]+v*.42*V[i]))
    mesh.vertex(point(x,v,.005),n,[x,v*(1-x*x)+.15*x],3,skin)
  })
  for(const v of [-1,1]){
    const pts=[],rs=[]
    for(let j=0;j<=22;j++){
      const x=-1+2*j/22
      pts.push(point(x,v,.006));rs.push(.00095+.0030*(1-x*x)*(v>0?1:.75))
    }
    mesh.tube(pts,rs,v>0?9.3:9.05,skin,7)
  }
}
function ear(mesh,s,index){
  const skin=(t)=>pair(1,bones.ears+index,smooth(0,.65,t))
  const at=(u,t,front)=>{
    const taper=(1-t)**.82,round=Math.sin(Math.PI*t)
    const z=s*(.109+.108*t+.102*u*taper-(front?0:.017)*(1-t))
    const y=1.083+.333*t+.016*(1-t)*(1-u*u)+.031*(1-u)*.5*(1-t)
    const rim=.035*(1-u*u)*round
    const x=.797-.089*t-.077*u*taper-.018*u*u*taper+(front?.018*taper-rim:-.097*taper-.039*round)
    return [x,y,z]
  }
  for(const front of [true,false]){
    mesh.grid(21,19,(a,t)=>{
      const u=2*a-1,p=at(u,t,front),du=at(Math.min(1,u+.003),t,front),dv=at(u,Math.min(1,t+.003),front)
      const n=norm(cross(du.map((v,i)=>v-p[i]),dv.map((v,i)=>v-p[i])))
      mesh.vertex(p,n.map(x=>x*(front?-s:s)),[u,t],front?2:0,skin(t))
    })
  }
  for(const u of [-1,1]){
    mesh.grid(5,23,(across,t)=>{
      const a=at(u,t,true),b=at(u,t,false),p=between(a,b,across)
      p[2]+=s*u*.015*Math.sin(across*Math.PI)*(1-t)
      mesh.vertex(p,norm([.08-.80*across,.28,s*u]),[u,t],0,skin(t))
    })
    const points=[],r=[]
    for(let i=0;i<=19;i++){const t=i/19;points.push(at(u,t,true));r.push(.002+(.008+.004*Math.sin(Math.PI*t))*(1-t))}
    mesh.tube(points,r,0,skin,8)
  }
  // Fine hairs on the tragus, stretching from the inner rim over the shaded ear cup.
  for(let j=0;j<17;j++){
    const t=.14+j*.027,u=(j%2?1:-1)*(.88+.06*Math.sin(j))
    const p=at(u,t,true),end=at(u*.45,t+.16,true)
    mesh.tube([p,between(p,end,.56).map((v,i)=>v+(i===0?.004:0)),end],[.0010,.0012,.00015],7,skin(t),4)
  }
}
export function sculptFace(mesh){
  const head=single(1)
  for(const [index,s] of [1,-1].entries()){
    ear(mesh,s,index);eye(mesh,s)
    for(let j=0;j<9;j++){
      const row=Math.floor(j/3),col=j%3
      const b=[1.007+.009*col,.990+.016*row+.003*Math.cos(j),s*(.106+.007*col)]
      const tip=[.889+.086*Math.cos(j*1.68),.869+.026*j+.032*Math.sin(j*2.23),s*(.346+.166*((j*.618+.24)%1))]
      const c1=[b[0]+.019+.014*Math.sin(j*2.),b[1]+.017+.008*Math.cos(j),s*(.169+.012*col)],c2=[tip[0]+.062,tip[1]+.047-.008*row,s*(Math.abs(tip[2])-.08)]
      mesh.tube(curve([b,c1,c2,tip],9),Array.from({length:10},(_,k)=>.00155*(1-k/9)+.00015),5+.024*j,head,5)
      globe(mesh,b,[.006,.004,.005],6,head)
    }
    for(let j=0;j<3;j++){
      const base=[.861-j*.015,1.165+j*.004,s*(.143+.015*j)],tip=[.84-j*.042,1.26+j*.039,s*(.238+j*.016)]
      mesh.tube(curve([base,[base[0]+.017,1.202,s*.186],[tip[0]+.028,tip[1]-.015,tip[2]-.015*s],tip],7),Array.from({length:8},(_,i)=>.00175*(1-i/7)+.00015),5,head,4)
    }
    const lip=curve([[1.060,.988,0],[1.052,.968,s*.016],[1.033,.967,s*.055],[1.014,.980,s*.088]],13)
    mesh.tube(lip,lip.map((_,i)=>.0023+.0011*Math.sin(i/13*Math.PI)),4,head,5)
  }
  // A soft triangular planum, with two folded nostrils and a central philtrum.
  mesh.grid(24,13,(a,b)=>{
    const ang=a*tau,q=b
    const xx=Math.cos(ang),yy=Math.sin(ang),z=.048*xx*(.77+.23*yy)*q
    const y=1.019+.030*yy*q+.008*Math.abs(xx)*q
    const p=[1.045+.026*(1-q*q)-.002*yy,y,z]
    mesh.vertex(p,norm([1,yy*q*.55,xx*q*.63]),[xx*q,yy*q],8,head)
  })
  for(const s of [-1,1])globe(mesh,[1.061,1.021,s*.024],[.0035,.006,.010],4,head)
  mesh.tube([[1.061,1.003,0],[1.060,.994,0],[1.060,.984,0]],[.0024,.0026,.0015],4,head,6)
}
export function sculptTail(mesh){
  const pts=[],rad=[],n=tailRest.length
  for(let i=0;i<n-1;i++)for(let j=0;j<5;j++){
    const f=j/5,t=(i+f)/(n-1),p0=tailRest[Math.max(0,i-1)],p1=tailRest[i],p2=tailRest[i+1],p3=tailRest[Math.min(n-1,i+2)]
    pts.push(p1.map((v,k)=>.5*((2*v)+(-p0[k]+p2[k])*f+(2*p0[k]-5*v+4*p2[k]-p3[k])*f*f+(-p0[k]+3*v-3*p2[k]+p3[k])*f**3)))
    rad.push(.084*(1-.68*t)*Math.min(1,(1-t)*9)**.42)
  }
  pts.push(tailRest.at(-1));rad.push(.002)
  mesh.tube(pts,rad,1,t=>{const u=t*(n-1),i=Math.min(n-2,Math.floor(u));return pair(bones.tail+i,bones.tail+i+1,u-i)},22)
}

// Individual phosphor grains sit just above the flowing coat. Sample by patch
// area so the high-resolution toes and the face do not attract all the grains.
export function luminousDust(coat){
  const mesh=new FelineMesh(),cumulative=[],faces=[]
  let sum=0,seed=172604
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let k=0;k<coat.indices.length;k+=3){
    const i=coat.indices[k],j=coat.indices[k+1],l=coat.indices[k+2]
    if(coat.kind[i]>2||coat.kind[j]>2||coat.kind[l]>2)continue
    const a=i*3,b=j*3,c=l*3
    const ux=coat.p[b]-coat.p[a],uy=coat.p[b+1]-coat.p[a+1],uz=coat.p[b+2]-coat.p[a+2]
    const vx=coat.p[c]-coat.p[a],vy=coat.p[c+1]-coat.p[a+1],vz=coat.p[c+2]-coat.p[a+2]
    sum+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)
    faces.push(k);cumulative.push(sum)
  }
  for(let d=0;d<14400;d++){
    const location=rnd()*sum
    let lo=0,hi=faces.length-1
    while(lo<hi){const mid=(lo+hi)>>1;if(cumulative[mid]<location)lo=mid+1;else hi=mid}
    const k=faces[lo],idx=coat.indices.slice(k,k+3),u=Math.sqrt(rnd()),v=rnd(),w=[1-u,u*(1-v),u*v]
    const p=[0,0,0],n=[0,0,0],sk=new Map()
    for(let j=0;j<3;j++){
      const i=idx[j],wt=w[j]
      for(let c=0;c<3;c++){p[c]+=coat.p[i*3+c]*wt;n[c]+=coat.n[i*3+c]*wt}
      for(let b=0;b<4;b++){
        const ix=i*4+b,id=coat.joints[ix],val=coat.weights[ix]*wt
        if(val>0)sk.set(id,(sk.get(id)||0)+val)
      }
    }
    const rndKey=rnd(),advection=rnd()**7
    const offset=.0015+.018*advection
    const center=p.map((x,j)=>x+n[j]*offset)
    const bones=[...sk].sort((a,b)=>b[1]-a[1]).slice(0,4)
    while(bones.length<4)bones.push([0,0])
    const tot=bones.reduce((s,p)=>s+p[1],0),weights=[...bones.map(x=>x[0]),...bones.map(x=>x[1]/tot)]
    const i=mesh.p.length/3
    for(const uv of [[-1,-1],[1,-1],[1,1],[-1,1]])mesh.vertex(center,n,uv,rndKey,weights)
    mesh.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  return mesh.geo()
}

// Contour bundles follow original anatomical landmarks. Each fiber is pulled
// onto the implicit skin before binding, so an arc crosses a moving joint
// without sliding or cutting through its neighbours.
export function sculptCurrents(mesh){
  let seed=42152
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function pointOnSkin(start,offset){
    let p=start.slice(),n=[0,1,0]
    for(let k=0;k<10;k++){
      const d=field(...p),x=p[0],y=p[1],z=p[2],e=.0025
      const g=[field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e)]
      const gradient=Math.hypot(...g)/(2*e)
      n=norm(g)
      if(Math.abs(d)<.0003||gradient<.05)break
      const step=Math.max(-.05,Math.min(.05,d/gradient))
      p=p.map((v,i)=>v-n[i]*step)
    }
    return p.map((v,i)=>v+offset*n[i])
  }
  // Cubic control polygon, cross-stream separation and current carried.
  const tracts=[
    // Brow to temple, orbital fan, lower cheek and whisker pad.
    {p:[[.930,1.129,.112],[.885,1.183,.153],[.771,1.167,.213],[.723,1.121,.210]],d:[.002,.0044,.0009],n:6,power:1.0},
    {p:[[.938,1.080,.116],[.918,1.055,.166],[.811,1.044,.236],[.735,1.070,.215]],d:[.0022,.0052,.0009],n:9,power:.87},
    {p:[[1.021,.990,.065],[.965,.978,.133],[.848,.972,.225],[.749,.995,.188]],d:[.0008,.0046,.0022],n:10,power:.95},
    {p:[[1.038,1.010,.052],[1.011,1.030,.086],[.982,1.031,.135],[.955,1.033,.148]],d:[.0005,.0031,.0019],n:7,power:.82},
    // Run down the bib from the mandibular arch and return up the scapula.
    {p:[[.816,.938,.145],[.674,.888,.165],[.626,.659,.176],[.535,.483,.121]],d:[.0023,-.0018,.0071],n:14,power:1.29},
    {p:[[.551,.501,.090],[.476,.561,.201],[.291,.761,.222],[.360,.914,.188]],d:[.008,.0025,.0038],n:9,power:.94},
    {p:[[.660,.930,.035],[.574,.807,.053],[.574,.607,.063],[.484,.453,.067]],d:[.002,0,.0057],n:8,power:.91},
    // Long swept flanks have broad dark space between their top and bottom streams.
    {p:[[.425,.941,.138],[.191,.970,.169],[-.262,.864,.184],[-.478,.930,.159]],d:[.002,.0045,.0039],n:12,power:.79},
    {p:[[.187,.809,.212],[-.007,.837,.225],[-.220,.653,.179],[-.456,.641,.180]],d:[.004,.0041,.0014],n:7,power:.43},
    {p:[[.201,.534,.153],[.045,.486,.178],[-.161,.529,.182],[-.296,.588,.153]],d:[.005,.0022,.0031],n:6,power:.65},
    // Hip crest, thigh sweep and hock tracing.
    {p:[[-.331,.864,.178],[-.503,.979,.219],[-.730,.839,.212],[-.659,.650,.228]],d:[.0041,.0045,.0015],n:10,power:.99},
    {p:[[-.590,.863,.219],[-.567,.729,.265],[-.314,.627,.231],[-.337,.516,.242]],d:[.0045,.0017,.0031],n:8,power:.68},
    {p:[[-.355,.511,.224],[-.426,.428,.226],[-.659,.342,.215],[-.677,.276,.200]],d:[.0028,.0012,.0023],n:6,power:.75},
    {p:[[-.688,.283,.201],[-.665,.212,.208],[-.583,.114,.201],[-.495,.061,.210]],d:[.0021,.0011,.0022],n:6,power:.83},
    // Foreleg currents merge across the carpal joint into toe pads.
    {p:[[.424,.758,.213],[.330,.643,.251],[.324,.512,.221],[.385,.378,.215]],d:[.0046,.0011,.0040],n:8,power:.79},
    {p:[[.383,.402,.211],[.436,.291,.211],[.480,.223,.202],[.520,.121,.184]],d:[.0024,.001,.0026],n:7,power:.83}
  ]
  for(const s of [-1,1])for(const tr of tracts){
    for(let f=0;f<tr.n;f++){
      const spread=f-(tr.n-1)/2,seedKey=rnd(),n=25,radius=.00064+.00123*rnd()**2
      const start=.105*rnd(),end=1-.10*rnd(),pts=[],rs=[]
      for(let i=0;i<=n;i++){
        const ft=i/n,t=start+(end-start)*ft,u=1-t
        const p=tr.p[0].map((v,k)=>u**3*v+3*t*u*u*tr.p[1][k]+3*t*t*u*tr.p[2][k]+t**3*tr.p[3][k])
        const spreadFactor=.38+.72*Math.sin(t*Math.PI)+.14*Math.sin(t*4.4+seedKey*8.)
        for(let k=0;k<3;k++)p[k]+=tr.d[k]*(spread*spreadFactor+.55*Math.sin(t*10.+seedKey*3.0))
        p[2]*=s
        pts.push(pointOnSkin(p,.0026+.0017*seedKey))
        rs.push(radius*(.12+.88*Math.sin(Math.PI*ft)**.48))
      }
      mesh.tube(pts,rs,10+tr.power*.67+seedKey*.12,t=>bodyWeights(...pts[Math.min(n,Math.round(t*n))]),5)
    }
  }
}
