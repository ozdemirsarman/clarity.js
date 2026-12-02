// Geometry for the living shallows. Every colony grows from the local seabed.
import {Geometry,Texture} from '@clarity-js/gl'
import {Batch, TAU, add, random, unit, tube} from '../seedpost/craftSolid.js'
import {stone} from '../caldera/land.js'

const reefSites=[
  [7.8,5.8,1.45],[6.1,6.5,.96],[8.8,4.2,1.12],[6.7,3.1,.75],[9.95,7.2,.92],
  [3.8,4.95,.85],[5.25,1.05,.72],[4.3,6.7,.91],[3.1,7.85,.74],[.85,5.6,.71],[2.9,2.4,.55],[7.1,1.85,.6],
  [-6.8,4.4,.85],[-8.4,7.3,1.1],[-11.8,8.8,.8],[-3.3,-1.4,.66],
  [5.9,-4.9,.72],[8.45,-7.6,1.1],[-7.1,-5.1,.92],[-4.1,10.4,.9],
]
export function floorHeight(x,z){
  const mainShore=Math.hypot(x/6,(z+7)/4), outerShore=Math.hypot((x+10)/2.7,(z-6)/2.1)
  const coast=Math.min((mainShore-1)*2.4,(outerShore-1)*1.68)
  const lagoon=Math.exp(-((x-6.5)**2/53+(z-5.1)**2/32))
  const depth=1.95+.038*Math.hypot(x,z)+.41*Math.sin(.41*x+.23*z)+.22*Math.sin(.67*z-.14*x)-1.1*lagoon
  return -Math.min(Math.max(.18,coast+.36),depth)-Math.min(8,Math.max(0,Math.hypot(x,z)-23)*.13)
}
export function grid(resolution,bottom=false){
  const points=[],triangles=[]
  function axis(i){
    const t=(i/resolution*2-1), a=Math.abs(t)
    return Math.sign(t)*(a*30+Math.pow(a,8)*48+Math.pow(a,30)*165)
  }
  for(let j=0;j<=resolution;j++)for(let i=0;i<=resolution;i++){
    const x=axis(i),z=axis(j)
    points.push(x,bottom?floorHeight(x,z):0,z)
    if(j&&i){const c=j*(resolution+1)+i,a=c-resolution-2;triangles.push(a,c-1,c,a,c,a+1)}
  }
  return new Geometry({attributes:{position:{data:new Float32Array(points)}},index:new Uint32Array(triangles)})
}
function hue(rgb,f){return rgb.map(v=>v*f)}
function originRing(p,angle,r,y){return [p[0]+Math.cos(angle)*r,p[1]+y,p[2]+Math.sin(angle)*r]}
function fanCoral(b,p,size,rng){
  const turn=rng()*TAU,side=[Math.cos(turn),Math.sin(turn)],c=rng()<.6?[.96,.25,.34]:[.85,.33,.65]
  function grow(base,angle,len,depth){
    const dy=len*Math.cos(angle),dx=len*Math.sin(angle)
    const tip=add(base,[dx*side[0],dy,dx*side[1]])
    const mid=add(base,[dx*side[0]*.45-.013*side[1],dy*.53,dx*side[1]*.45+.013*side[0]])
    tube(b,[base,mid,tip],[len*.115,len*.083,len*(depth?.068:.019)],hue(c,1.16-.105*depth),2,5)
    if(depth>0){
      grow(tip,angle*.7+.28+rng()*.52,len*(.59+rng()*.16),depth-1)
      grow(tip,angle*.7-.28-rng()*.52,len*(.59+rng()*.16),depth-1)
    }
    return tip
  }
  for(let j=-1;j<=1;j++)grow(p,j*.81,.255*size,3)
}
function sponge(b,p,s,rng){
  const colour=rng()<.48?[.63,.32,.88]:[.89,.40,.61]
  for(let j=0;j<5;j++){
    const a=j*TAU/5+rng()*.4,rad=j?.15*s:0,o=originRing(p,a,rad,0),h=(.3+rng()*.39)*s,w=(.08+rng()*.055)*s
    const rings=[],n=10,tilt=.23*h
    for(const [height,radius,fac] of [[0,.66,.53],[.36,.70,.76],[.76,.98,.9],[.92,1.,1],[1,.9,1.32],[.97,.60,1.13],[.80,.5,.29],[.58,.27,.17]]){
      const row=[]
      for(let k=0;k<n;k++){
        const t=k*TAU/n,rf=w*radius*(1+.07*Math.sin(t*3+j))
        const pt=[o[0]+Math.cos(t)*rf+Math.cos(a)*tilt*height,o[1]+height*h+.018*s*Math.sin(t*3+j)*height,o[2]+Math.sin(t)*rf+Math.sin(a)*tilt*height]
        const inside=rings.length>4?-1:1
        const norm=unit([Math.cos(t)*inside,rings.length===4?.85:.16,Math.sin(t)*inside])
        row.push(b.vertex(pt,norm,hue(colour,fac),1,0))
      }
      if(rings.length){const last=rings.at(-1);for(let k=0;k<n;k++){const m=(k+1)%n;b.index.push(last[k],row[k],row[m],last[k],row[m],last[m])}}
      rings.push(row)
    }
    const cap=b.vertex([o[0]+Math.cos(a)*tilt*.58,o[1]+.571*h,o[2]+Math.sin(a)*tilt*.58],[0,1,0],[.066,.035,.091],1,0)
    const last=rings.at(-1)
    for(let j=0;j<n;j++)b.index.push(cap,last[(j+1)%n],last[j])
  }
}
function lettuce(b,p,s,rng){
  const colour=rng()<.7?[.56,.83,.19]:[.25,.75,.69],rotation=rng()*TAU
  for(let j=0;j<5;j++){
    let prev
    const a=rotation+j*2.39,cc=originRing(p,a,j*.037*s,.047*s*j)
    for(let k=0;k<=6;k++){
      const row=[],t=k/6
      for(let i=0;i<28;i++){
        const theta=TAU*i/28,rag=Math.cos(theta*(5+j%2)+j)+.43*Math.sin(theta*9+1.4*j)
        const r=s*(.29+.03*j)*(.012+t)*(1+.14*rag*t)
        const pt=originRing(cc,theta,r,s*(.04+t*t*(.11+.086*rag)+.13*t*Math.cos(theta-a)))
        const curl=.58*t+.36*t*rag;const normal=unit([-curl*Math.cos(theta),1,-curl*Math.sin(theta)])
        row.push(b.vertex(pt,normal,hue(colour,.49+.51*t+(k===6?.19:0)+.06*Math.cos(7*theta)*t),3,0))
      }
      if(prev)for(let i=0;i<28;i++){const l=(i+1)%28;b.index.push(prev[i],row[l],row[i],prev[i],prev[l],row[l])}
      prev=row
    }
  }
}
function fingers(b,p,s,rng){
  const c=rng()<.52?[.99,.49,.25]:[.84,.76,.28]
  for(let i=0;i<8;i++){
    const a=rng()*TAU,r=.19*Math.sqrt(rng())*s,base=originRing(p,a,r,0),h=s*(.21+.25*rng())
    const middle=originRing(base,a,.065*s,h*.46),tip=originRing(base,a,.12*s,h*.95)
    tube(b,[base,middle,tip,add(tip,[0,h*.1,0])],[.069*s,.062*s,.043*s,.013*s],hue(c,.8+.31*rng()),2,6)
    if(i%2===0)tube(b,[middle,originRing(middle,a+.9,.075*s,.10*s),originRing(middle,a+.8,.12*s,.19*s)],[.044*s,.033*s,.012*s],c,2,6)
  }
}
function grass(b,p,s,rng){
  for(let j=0;j<10;j++){
    const a=rng()*TAU,h=s*(.14+.37*rng()),w=s*(.02+.018*rng()),o=originRing(p,a,.11*s*rng(),0),c=hue([.27,.55,.26],.75+.45*rng())
    const r=[Math.cos(a+1.57)*w,0,Math.sin(a+1.57)*w],m=originRing(o,a,.11*s,h*.65),tip=originRing(o,a,.22*s,h)
    b.face([add(o,r),add(o,r.map(v=>-v)),add(m,r.map(v=>-v*.6)),add(m,r.map(v=>v*.6))],c,4,0)
    b.face([add(m,r.map(v=>v*.6)),add(m,r.map(v=>-v*.6)),tip],c,4,0)
  }
}
export function makeReef(){
  const b=new Batch(),rng=random(290623),forms=[fanCoral,sponge,lettuce,fingers,grass]
  // The first channel holds contact shadows; the second holds coarse shell rubble.
  const size=384,width=38,bake=new Uint8Array(size*size*4)
  for(let i=0;i<bake.length;i+=4){bake[i]=255;bake[i+3]=255}
  function stamp(x,z,rx,rz,strength,channel){
    const cx=(x/width+.5)*size,cz=(z/width+.5)*size,px=rx*size/width,pz=rz*size/width
    for(let j=Math.max(0,Math.floor(cz-2*pz));j<=Math.min(size-1,Math.ceil(cz+2*pz));j++){
      for(let i=Math.max(0,Math.floor(cx-2*px));i<=Math.min(size-1,Math.ceil(cx+2*px));i++){
        const d=((i+.5-cx)/px)**2+((j+.5-cz)/pz)**2
        if(d>4)continue
        const a=(j*size+i)*4+channel,v=strength*Math.exp(-d*1.75)
        bake[a]=channel===0?Math.round(bake[a]*(1-v)):Math.min(255,bake[a]+Math.round(v*255))
      }
    }
  }
  for(const [cx,cz,spread] of reefSites){
    const phase=rng()*TAU,colonies=spread>1.1?15:8
    stamp(cx,cz,spread*1.7,spread*1.25,.79,1)
    for(let i=0;i<colonies;i++){
      const a=phase+i*2.40+(.5-rng())*.26,r=spread*Math.sqrt(i/colonies)*1.42
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.76,y=floorHeight(x,z),s=spread*(.56+.36*rng())
      const base=Math.min(.2,.14*s),o=[x,y+.02,z]
      stone(b,o,(.22+.15*rng())*s,base,(.2+.19*rng())*s,a,[.34,.46,.36],0,rng)
      stamp(x+.13*s,z-.07*s,.42*s,.34*s,.66,0)
      const foot=[x,y+base*.8,z]
      forms[(i+Math.floor(phase))%forms.length](b,foot,Math.min(s,Math.max(.28,(-foot[1]-.11)/.73)),rng)
    }
    for(let j=0;j<10;j++){
      const a=rng()*TAU,r=spread*(.6+rng()*1.1),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.73,s=.065+.14*rng()
      stamp(x+.04,z-.02,s*1.2,s,.44,0)
      stone(b,[x,floorHeight(x,z),z],s,s*.5,s*.7,a,[.56,.59,.42],0,rng)
    }
  }
  const shadows=new Texture({width:size,height:size,data:bake,filter:'linear'})
  return {reef:b.geometry(),shadows}
}
// Individual sculpture, shared among fish. X is forward; its tail waves independently.
export function makeFish(){
  const b=new Batch(),rng=random(51564)
  const schools=[[6.0,4.3,17],[8.2,6.7,17],[4.25,7.3,13],[-7.5,6.8,13],[1.9,2.9,9],[7.6,-3.6,9]]
  function meshFish(o,scale,col,index){
    const phi=rng()*TAU,bodyLng=.18*scale,high=.083*scale,thk=.043*scale
    const local=(x,y,z)=>[x*bodyLng,y*high,z*thk]
    const point=(xyz,n,c)=>b.vertex(xyz,n,c,index,phi,o[0],o[2])
    const rings=[]
    for(const [x,rad] of [[-.87,.12],[-.61,.68],[-.48,.83],[-.34,.94],[-.14,1],[.13,.98],[.31,.88],[.43,.79],[.54,.69],[.69,.58],[.89,.04]]){
      const row=[]
      for(let i=0;i<8;i++){
        const a=i*TAU/8,ny=Math.cos(a),nz=Math.sin(a)
        const light=.72+.16*(ny+1)+.07*Math.sin(x*12)
        let c=hue(col,light)
        if(index%3===0 && (x===-.48 || x===.43))c=c.map(v=>.18+.23*v)
        if(index%3===1 && Math.abs(ny)<.25)c=[.18,.32,.49]
        if(index%3===2 && (x===-.34 || x===.31))c=[.98,.87,.61]
        if(ny<-.68)c=c.map((v,k)=>v*.68+[.92,.88,.68][k]*.32)
        row.push(point(local(x,rad*ny,rad*nz),unit([x*.58,ny,nz*1.4]),c))
      }
      if(rings.length){const last=rings.at(-1);for(let i=0;i<8;i++){const j=(i+1)%8;b.index.push(last[i],row[j],row[i],last[i],last[j],row[j])}}
      rings.push(row)
    }
    function fin(vertices,c){const ids=vertices.map(v=>point(local(...v),[0,.5,.8],c));for(let i=1;i<ids.length-1;i++)b.index.push(ids[0],ids[i],ids[i+1])}
    const tail=[.97,.66,.23]
    fin([[-.77,0,0],[-1.41,.83,0],[-1.26,0,0],[-1.41,-.8,0]],hue(tail,.94))
    fin([[.31,.8,0],[-.23,1.43,0],[-.51,.62,0]],hue(col,.9))
    fin([[.17,0,.8],[-.28,-.45,1.64],[-.42,-.16,.87]],tail)
    for(const side of [-1,1])fin([[.45,.31,side*.80],[.57,.15,side*.75],[.47,.01,side*.83],[.36,.15,side*.87]],[.034,.068,.091])
  }
  const palette=[[1,.75,.095],[.28,.74,.98],[.95,.55,.34],[1,.88,.47],[.28,.88,.78],[.31,.69,1]]
  for(let k=0;k<schools.length;k++){
    const [x,z,count]=schools[k]
    for(let j=0;j<count;j++){
      const dx=(j%5-2)*.44+(rng()-.5)*.27,dz=(Math.floor(j/5)-1.5)*.37+(rng()-.5)*.32
      meshFish([x+dx,0,z+dz],.68+rng()*.63,hue(palette[k],.88+.14*rng()),k)
    }
  }
  return b.geometry()
}

// Periodic cross seas carry the short wind waves. Clarity selects filtered mip
// levels in the far field so wavelets can shrink to a fraction of a pixel.
export function makeRippleSpectrum(){
  const size=192,levels=new Float32Array(size*size),rng=random(17704),modes=[]
  for(let i=0;i<33;i++){
    const n=2+Math.floor(rng()*(i<10?8:i<23?18:31)),heading=(rng()-.5)*.92+(i%4===0?1.37:.49)
    const kx=Math.round(n*Math.cos(heading)),kz=Math.round(n*Math.sin(heading))
    modes.push([kx,kz,rng()*TAU,(.62+rng()*.44)/Math.pow(n,1.54)])
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    let height=0
    const x=i*TAU/size,z=j*TAU/size
    for(const [kx,kz,phase,amp] of modes)height+=amp*Math.sin(kx*x+kz*z+phase)
    levels[j*size+i]=height
  }
  const texels=new Uint8Array(size*size*4)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=(j*size+i)*4
    const dx=(levels[j*size+(i+1)%size]-levels[j*size+(i+size-1)%size])*size/19
    const dz=(levels[((j+1)%size)*size+i]-levels[((j+size-1)%size)*size+i])*size/19
    texels[k]=128+Math.round(124*Math.tanh(dx*.46));texels[k+1]=128+Math.round(124*Math.tanh(dz*.46))
    texels[k+2]=Math.round(128+121*Math.tanh(levels[j*size+i]*2.4));texels[k+3]=255
  }
  return new Texture({width:size,height:size,data:texels,wrap:'repeat',filter:'linear',mipmap:true,anisotropy:4})
}
