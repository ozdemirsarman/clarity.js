import {Texture} from '@clarity-js/gl'

export function seeded(seed) {
  let state=seed >>> 0
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=x=>{const f=clamp(x);return f*f*(3-2*f)}
const cellW=224, cellH=176, nx=3, ny=3

// Each plate is a relief impression of a different cloud. RGB separates direct
// skylight, transmitted light and height, so the live sky can change the wash.
function impression(id,pixels) {
  const random=seeded(171+id*2207),W=cellW,H=cellH
  const depth=new Float32Array(W*H).fill(-200),opacity=new Float32Array(W*H)
  const lobes=[]
  const puff=(cx,cy,cz,rx,ry,rz)=>lobes.push([cx,cy,cz,rx,ry,rz])
  const swell=.70+.25*random(),center=(.30+.39*random())*W
  const tower=id%3!==1,bifid=id%3===2,rake=(random()-.5)*.34
  const notch=.22+.54*random()
  for(let i=0;i<15;i++){
    const u=(i+.5)/15, x=W*(.105+.79*u), bulge=Math.max(0,1-Math.abs(x-center)/(.47*W))
    const slot=bifid?1-.70*Math.exp(-((u-notch)**2)/.014):1
    const h=(tower?.085+.28*bulge**1.62:.07+.15*bulge**.88)*H*swell*(.69+.51*random())*slot
    const y=(.34+.073*bulge+.038*random()+rake*(u-.5))*H
    puff(x,y,5+12*random(),W*(.046+.053*random()),h,18+20*random())
    for(let j=0;j<3;j++){
      const cx=x+(random()-.5)*.076*W, cy=y+h*(.23+.60*random())
      const r=Math.max(5,h*(.23+.36*random()))
      puff(cx,cy,3+random()*36,r*(.82+.33*random()),r*(.64+.47*random()),r*(.67+.52*random()))
      for(let k=0;k<3;k++){
        const ang=random()*6.2832,rad=r*(.59+.32*random()),s=r*(.20+.22*random())
        puff(cx+Math.cos(ang)*rad,cy+Math.sin(ang)*rad*.79,5+random()*33,s*(.83+.28*random()),s*.89,s*(.78+.30*random()))
      }
    }
  }
  // Wind feathers shear off into shelves underneath the towers.
  for(let i=0;i<29;i++){
    const s=random(),u=random(),x=(.12+u*.77)*W,y=(.27+.14*random()+rake*(u-.5))*H
    puff(x,y,-2+random()*22,5+19*s,2+7*s,5+11*random())
  }
  // Thin evaporating shelves shear off the underside of each bank. Leaving some
  // open breaks between these and the crown gives a dry-brushed, permeable edge.
  for(let j=0;j<5;j++){
    const centerX=.19+.62*random(),cy=.24+.10*random()+rake*(centerX-.5),span=.055+.085*random()
    for(let k=0;k<5;k++){
      const phase=k/4,dx=(phase-.5)*span
      puff((centerX+dx)*W,(cy+.018*Math.sin(2.9*phase+j))*H,-3+random()*5,3.2+4.9*random(),1.1+2.6*random(),3.9+3.7*random())
    }
  }
  for(const [cx,cy,cz,rx,ry,rz] of lobes){
    for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(H-1,Math.ceil(cy+ry));y++){
      const dy=(y-cy)/ry
      for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(W-1,Math.ceil(cx+rx));x++){
        const dx=(x-cx)/rx,q=1-dx*dx-dy*dy
        if(q<=0)continue
        const i=y*W+x, front=cz+Math.sqrt(q)*rz, previous=depth[i]
        const join=Math.max(0,1-Math.abs(front-previous)/4)
        depth[i]=Math.max(front,previous)+join*join
        opacity[i]=Math.max(opacity[i],smooth(q*Math.min(rx,ry)*.34))
      }
    }
  }
  const bx=(id%nx)*W, by=Math.floor(id/nx)*H,row=W*nx
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x,o=opacity[i]
    if(o<=0)continue
    const z=depth[i],dx=clamp((depth[i+1]-depth[i-1])*.30,-2.5,2.5),dy=clamp((depth[i+W]-depth[i-W])*.30,-2.5,2.5)
    const light=(-.39*(-dx)+.79*(-dy)+.48)/Math.hypot(dx,dy,1)
    let shadow=0
    for(const d of [3,7,13,22,34]){
      const xx=Math.max(0,x-Math.round(d*.48)), yy=Math.min(H-1,y+d)
      shadow=Math.max(shadow,clamp((depth[yy*W+xx]-z-d*.63)*.095))
    }
    const top=clamp((y/H-.21)/.5)
    const k=((by+y)*row+bx+x)*4
    pixels[k]=255*clamp(.18+.63*clamp(light)*(.95-.72*shadow)+.22*top)
    pixels[k+1]=255*clamp(.42+top*.29+.25*clamp((z-7)/53)-.26*shadow)
    pixels[k+2]=255*top
    pixels[k+3]=255*o
  }
}

export function paintAtmosphere() {
  const width=cellW*nx,height=cellH*ny,data=new Uint8Array(width*height*4)
  for(let i=0;i<nx*ny;i++)impression(i,data)
  const cloud=new Texture({width,height,data,format:'rgba8',filter:'linear',wrap:'clamp'})
  const size=192,paper=new Uint8Array(size*size*4),noise=seeded(84954)
  const grids=[6,12,24,48,96].map(n=>({n,v:Float32Array.from({length:n*n},noise)}))
  const layer=(g,x,y)=>{
    x=x*g.n/size;y=y*g.n/size;const ax=Math.floor(x),ay=Math.floor(y),a=smooth(x-ax),b=smooth(y-ay)
    const ix=ax%g.n,iy=ay%g.n,jx=(ax+1)%g.n,jy=(ay+1)%g.n
    return (1-a)*(1-b)*g.v[iy*g.n+ix]+a*(1-b)*g.v[iy*g.n+jx]+(1-a)*b*g.v[jy*g.n+ix]+a*b*g.v[jy*g.n+jx]
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=4*(y*size+x)
    for(let c=0;c<3;c++){
      const a=(x+54*c)%size,b=(y+87*c)%size
      paper[k+c]=255*(.40*layer(grids[0],a,b)+.26*layer(grids[1],a,b)+.16*layer(grids[2],a,b)+.11*layer(grids[3],a,b)+.07*layer(grids[4],a,b))
    }
    paper[k+3]=Math.round(127+(noise()-.5)*145)
  }
  return {cloud,paper:new Texture({width:size,height:size,data:paper,format:'rgba8',filter:'linear',wrap:'repeat'})}
}
