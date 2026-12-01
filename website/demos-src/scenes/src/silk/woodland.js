import { Texture } from '@clarity-js/gl'
import { rng } from './mesh.js'

// The far wood is assembled once, as a set of depth layers on a native
// texture. Polygons and aperture disks are drawn in linear light units.
export function woodland() {
  const w=640,h=448,random=rng(332711),pixels=new Float32Array(w*h*3)
  const texture=new Uint8Array(w*h*4)
  function dab(cx,cy,rx,ry,angle,soft,color,opacity) {
    const cs=Math.cos(angle),sn=Math.sin(angle)
    const reach=1+soft
    const xSpan=Math.hypot(rx*cs,ry*sn)*reach,ySpan=Math.hypot(rx*sn,ry*cs)*reach
    const x0=Math.max(0,Math.floor(cx-xSpan)),x1=Math.min(w-1,Math.ceil(cx+xSpan))
    const y0=Math.max(0,Math.floor(cy-ySpan)),y1=Math.min(h-1,Math.ceil(cy+ySpan))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++) {
      const dx=x-cx,dy=y-cy,u=(dx*cs+dy*sn)/rx,v=(-dx*sn+dy*cs)/ry
      const q=u*u+v*v
      if(q>=reach*reach)continue
      const t=Math.max(0,Math.min(1,(reach-Math.sqrt(q))/(2*soft)))
      const alpha=t*t*(3-2*t)*opacity,k=(x+y*w)*3
      for(let i=0;i<3;i++)pixels[k+i]+=(color[i]-pixels[k+i])*alpha
    }
  }
  const noise=Array.from({length:512},()=>random())
  function valueNoise(x,y) {
    const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy
    const sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty)
    const a=noise[(ix+iy*37)&511],b=noise[(ix+iy*37+1)&511]
    const c=noise[(ix+iy*37+37)&511],d=noise[(ix+iy*37+38)&511]
    return (a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy
  }
  const sunX=.285*w,sunY=.77*h
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const s=(x-sunX)/w,t=(y-sunY)/h
    const halo=Math.exp(-(s*s*16+t*t*7))
    const broad=valueNoise(2+x/74,4+y/75),fine=valueNoise(11+x/28,7+y/31)
    const opening=Math.max(0,Math.min(1,(.57*broad+.43*fine-.38)*2.65))
    const ray=Math.exp(-Math.pow(((x-sunX)/w-.28*t)/.155,2))
    const v=opening*(.24+.72*halo)+.26*halo+.075*ray+.075
    const k=(x+y*w)*3
    pixels[k]=.010+v*(.12+.94*halo)+broad*.017
    pixels[k+1]=.018+v*(.20+.47*halo)+broad*.024
    pixels[k+2]=.013+v*(.081+.12*halo)+broad*.015
  }
  function limb(x,y,l,a,thickness,depth,color,soft){
    const dx=l*Math.cos(a),dy=l*Math.sin(a)
    dab(x+dx*.5,y+dy*.5,l*.59,thickness,a,soft,color,.55)
    if(depth===0)return
    const tipX=x+dx*.82,tipY=y+dy*.82
    limb(tipX,tipY,l*(.61+.12*random()),a+(random()-.51)*.44,thickness*.71,depth-1,color,soft)
    limb(tipX,tipY,l*(.41+.19*random()),a+(.22+.53*random())*(random()<.5?-1:1),thickness*.60,depth-1,color,soft)
  }
  for(let i=0;i<17;i++){
    const x=w*(i-.5+random()*.58)/16,y=-h*(.1+random()*.5)
    const g=.032+random()*.045
    limb(x,y,h*(.66+.4*random()),Math.PI*.5+(random()-.52)*.53,3+random()*10,3,[g*.85,g,g*.67],.81)
  }
  // Diffuse foliage clusters at different distances from the plane of focus.
  for(let cluster=0;cluster<152;cluster++){
    const x=random()*w,y=random()*h,k=Math.max(0,Math.floor((Math.min(h-1,y|0)*w+(x|0))*3))
    const leafColor=[pixels[k]*.39+.005,pixels[k+1]*.58+.012,pixels[k+2]*.42+.003]
    const a=random()*Math.PI
    for(let j=0;j<10;j++) {
      const q=random()*6.283,r=Math.pow(random(),.6)*22
      dab(x+r*Math.cos(q),y+r*Math.sin(q),6+random()*14,3+random()*10,a+(random()-.5)*2,.65,leafColor,.23)
    }
  }
  const aperture=[1.12,.374,.075],green=[.195,.27,.067],gold=[.98,.70,.24],sky=[.54,.79,.63]
  for(let i=0;i<460;i++){
    const x=random()*(w+16)-8,y=random()*(h+16)-8
    const dx=(x-sunX)/w,dy=(y-sunY)/h
    const opening=Math.exp(-18*dx*dx-7*dy*dy),r=1.3+Math.pow(random(),2.35)*15
    const rnd=random(),color=opening>.34?(rnd<.32?aperture:gold):(rnd<.72?green:sky)
    const visibility=.035+.16*opening+.075*random()
    // Bright points at the edge of a lens become slightly oval; their blur
    // diameter decreases as the distant branches approach the focal plane.
    dab(x,y,r*(.86+.15*Math.cos(dx)),r,dx*.48,.26+.45*random(),color,visibility)
  }
  // A nearer, heavily defocused crossing hazel and fine upright stems.
  limb(w*.81,-h*.38,h*.73,1.80,10.2,4,[.020,.033,.014],.69)
  limb(-w*.08,-h*.2,h*.74,1.27,11,3,[.032,.026,.014],.72)
  for(let i=0;i<w*h;i++){
    for(let c=0;c<3;c++)texture[4*i+c]=Math.min(255,Math.round(pixels[i*3+c]*255))
    texture[4*i+3]=255
  }
  return new Texture({width:w,height:h,data:texture,filter:'linear',format:'rgba8'})
}
