import {makeSplats} from '@clarity-js/gl'

// The moth is a small volumetric study. Scales follow the fan of each wing,
// with pigment and opacity determined by the veins underneath.
export function silkMoth(){
 let seed=9713
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const points=[]
 const put=(p,s,rgb,a,angle=0)=>points.push({p,s,c:[...rgb,a],q:[Math.cos(angle/2),0,0,Math.sin(angle/2)]})
 for(const side of [-1,1]){
   for(let wing=0;wing<2;wing++){
    for(let i=0;i<840;i++){
     const u=Math.sqrt(random()),v=random(),hind=wing===1
     const sweep=hind?-.18:.16
     const span=(hind?.28:.43)*u
     const chord=(hind?.17:.185)*Math.pow(Math.sin(Math.PI*(.04+u*.93)),.72)
     const y=sweep*u+(v-.38)*chord-.035*Math.sin(Math.PI*u)
     const vein=Math.abs(Math.sin((v*5.8+Math.sin(u*4+v*2)*.19)*Math.PI))
     const margin=Math.min(v,1-v),eye=Math.exp(-((u-.77)**2/.019+(v-.58)**2/.017))
     const light=vein<.12||margin<.036
     put([side*(.017+span),y,(.08+.04*Math.sin(v*Math.PI))*u+.018*Math.sin(Math.PI*u)],
      [.008+u*.003,.004+.003*random(),.004],eye>.61?[.96,.78,.40]:light?[.66,.97,.90]:[.27+.32*v,.55+.19*u,.70+.21*v],light?.62:.14+.16*eye,side*(hind?-.6:.48))
    }
   }
   for(let i=0;i<42;i++){
     const u=i/41
     put([side*(.012+.085*u),.056+.113*u-.04*u*u,.005], [.004,.005,.004],[.89,.74,.42],.84)
   }
 }
 for(let i=0;i<154;i++){
   const y=(random()-.54)*.27,r=.014*(1-Math.min(.93,Math.abs(y)*5))
   put([(random()-.5)*r*2,y,(random()-.5)*r*2],[.011,.015,.011],[.28,.55,.56],.74)
 }
 return makeSplats({count:points.length,position:i=>points[i].p,scale:i=>points[i].s,rotation:i=>points[i].q,color:i=>points[i].c})
}

// Back-project the painting through its measured depth field. Each ellipse
// follows a local colour contour; the long axis is tangent to that contour.
export function cavernSplats(habitat){
 const image=habitat.reflection?.data,depth=habitat.field?.data
 if(!image||!depth||typeof habitat.project!=='function')throw Error('Missing cave projection')
 const width=318,height=Math.round(width*image.height/image.width)
 function read(src){
   const c=document.createElement('canvas');c.width=width;c.height=height
   const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,width,height)
   return g.getImageData(0,0,width,height).data
 }
 const rgb=read(image),field=read(depth),samples=[]
 let seed=8014
 const noise=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const lum=k=>.2126*rgb[k]+.7152*rgb[k+1]+.0722*rgb[k+2]
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
   const i=(y*width+x)*4
   if(field[i+1]>100)continue
   const gx=lum(i+4)-lum(i-4),gy=lum(i+width*4)-lum(i-width*4)
   const edge=Math.hypot(gx,gy),glow=field[i+2]/255
   if(noise()>.38+Math.min(.48,edge*.009)+glow*.12)continue
   const sx=x-.15+noise()*1.30,sy=y-.15+noise()*1.30,u=sx/width,v=sy/height,p=habitat.project(u,v)
   const distance=Math.hypot(p[0],p[1]-2.45,p[2]-8.5)
   const radius=distance*.0026
   const a=edge>13?Math.atan2(-gy,gx)+Math.PI*.5+(noise()-.5)*.30:noise()*Math.PI
   const front=.965
   samples.push({p:[p[0]*front,2.45+(p[1]-2.45)*front,8.5+(p[2]-8.5)*front],
     s:[radius*(edge>14?1.25:1.06),radius*(edge>14?.46:.76),radius*.32],q:[Math.cos(a/2),0,0,Math.sin(a/2)],
     c:[rgb[i]/255,rgb[i+1]/255,rgb[i+2]/255,.73+.18*glow]})
 }
 return makeSplats({count:samples.length,position:i=>samples[i].p,scale:i=>samples[i].s,rotation:i=>samples[i].q,color:i=>samples[i].c})
}
