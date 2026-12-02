import {box} from './harbourShade.js'
import {TAU,add,mul,blend,random,tube,profile,pebble} from '../seedpost/craftSolid.js'

const cream=[.91,.76,.48],chalk=[.95,.90,.73],red=[.68,.058,.027],iron=[.060,.068,.066],brass=[.62,.38,.105],teal=[.058,.29,.239]
export const lens=[-2.24,4.69,-7.95]

export function rod(b,p,q,r,c,kind=0,sides=8){tube(b,[p,q],[r,r],c,kind,sides)}
export function disc(b,x,z,y,r,levels,col,kind=0,n=32){
 profile(b,[x,y,z],[[levels[0][0],.001,.001],...levels.map(([h,v])=>[h,r*v,r*v]),[levels.at(-1)[0],.001,.001]],col,kind,0,n)
}
export function hoop(b,pos,r,t,c,kind=0,n=28){
 const ps=Array.from({length:n+1},(_,i)=>add(pos,[Math.cos(TAU*i/n)*r,0,Math.sin(TAU*i/n)*r]))
 tube(b,ps,ps.map(()=>t),c,kind,7)
}
export function rope(b,p,q,drop,r,c,kind=0){
 const ps=Array.from({length:13},(_,j)=>{const t=j/12;return [p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])-4*drop*t*(1-t),p[2]+t*(q[2]-p[2])]})
 tube(b,ps,ps.map(()=>r),c,kind,6)
 return ps
}
function lighthouse(b){
 const [x,,z]=lens
 const R=y=>.86-(y-.45)*.090
 // Rising bands follow the taper. Mouldings have contrasting warm undersides.
 disc(b,x,z,.32,1.08,[[0,.97],[.13,1],[.27,.94],[.29,.92]],[.51,.47,.35])
 disc(b,x,z,.55,1.02,[[0,.98],[.07,1],[.18,.91],[.20,.87]],chalk)
 const bands=[[.73,1.40,cream],[1.40,2.10,red],[2.10,2.83,chalk],[2.83,3.55,red],[3.55,3.88,chalk]]
 for(const [y,v,c] of bands)profile(b,[x,0,z],[[y,R(y),R(y)],[v,R(v),R(v)]],c,3,0,48)
 for(const [i,y] of [.78,1.09,1.40,1.75,2.10,2.46,2.83,3.19,3.55,3.86].entries()){
   const c=i===0||i===1||i===4||i===5||i===8||i===9?cream:red
   const k=R(y)
   profile(b,[x,0,z],[[y-.011,k*.998,k*.998],[y,k*1.009,k*1.009],[y+.013,k,k]],mul(c,.81),3,0,48)
 }
 // Porch of staggered cut limestone, arched iron-strapped oak entry and enamel cap.
 box(b,[x,.60,z+.86],[.79,.14,.68],[.53,.48,.34])
 box(b,[x,.72,z+.86],[.67,.12,.47],cream)
 box(b,[x,1.03,z+.79],[.48,.64,.09],[.32,.19,.069],2)
 const end=.245
 for(let i=0;i<11;i++){const a=i*Math.PI/11,v=(i+1)*Math.PI/11
  const pt=(t,r,d)=>[x+Math.cos(t)*r,1.35+Math.sin(t)*r,z+d]
  b.face([pt(a,end,.831),pt(a,.32,.831),pt(v,.32,.831),pt(v,end,.831)],i%3?cream:chalk,3,1,null,[0,0,1])
  b.face([[x,1.344,z+.822],pt(a,end,.822),pt(v,end,.822)],[.32,.19,.069],2,1,null,[0,0,1])
 }
 for(const side of [-1,1])box(b,[x+.29*side,1.065,z+.79],[.09,.62,.11],cream)
 for(const y of [.91,1.23])box(b,[x,y,z+.85],[.35,.038,.033],iron,4)
 pebble(b,[x+.16,1.09,z+.868],[.035,.04,.025],brass,4)
 for(const [y,a] of [[1.72,.20],[2.50,1.29],[3.23,.58]]){
  const dx=Math.cos(a),dz=Math.sin(a),r=R(y),yaw=-a
  const p=t=>[x+dx*(r+t),y,z+dz*(r+t)]
  box(b,p(.006),[.085,.39,.25],cream,0,yaw)
  box(b,p(.049),[.027,.29,.17],[.098,.28,.24],5,yaw)
  box(b,p(.068),[.014,.021,.18],iron,0,yaw)
 }
 disc(b,x,z,3.85,.80,[[0,.73],[.11,.82],[.19,.99],[.26,1],[.30,.95]],chalk)
 disc(b,x,z,4.08,.81,[[0,.99],[.045,1],[.075,.94]],[.28,.14,.075],4)
 for(let i=0;i<18;i++){
   const a=TAU*i/18,r=.745,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r
   rod(b,[xx,4.14,zz],[xx,4.48,zz],.019,iron,4,6)
 }
 for(const y of [4.27,4.47])hoop(b,[x,y,z],.746,.019,iron,4)
 disc(b,x,z,4.13,.56,[[0,1],[.06,.99],[.11,.93]],[.31,.151,.053],4)
 for(let i=0;i<8;i++){const a=TAU*i/8+.10; const xx=x+.50*Math.cos(a),zz=z+.50*Math.sin(a)
   rod(b,[xx,4.22,zz],[xx,5.05,zz],.037,iron,4)
 }
 for(const y of [4.26,4.46,4.93,5.02])hoop(b,[x,y,z],.495,y===4.46?.013:.027,iron,4,8)
 // Spun Fresnel rings concentrate the flame at the centre of the glazed lantern.
 disc(b,x,z,4.29,.22,[[0,.94],[.065,1],[.115,.65]],brass,4)
 pebble(b,lens,[.202,.298,.202],[1.00,.64,.23],8)
 for(let i=0;i<7;i++){
   const h=(i-3)*.066,rad=.21*Math.sqrt(1-(h/.34)**2)
   hoop(b,[x,lens[1]+h,z],rad,.017,[.98,.77,.37],8,22)
 }
 disc(b,x,z,5.00,.67,[[0,.95],[.045,1],[.09,.92],[.17,.74],[.30,.37],[.35,.20],[.39,.10]],red,4,24)
 hoop(b,[x,5.049,z],.652,.023,[.32,.087,.035],4)
 rod(b,[x,5.36,z],[x,5.70,z],.026,iron,4)
 pebble(b,[x,5.51,z],[.078,.083,.078],brass,4)
 rod(b,[x-.22,5.64,z],[x+.23,5.64,z],.019,iron,4)
 b.face([[x+.08,5.66,z],[x+.24,5.75,z],[x+.24,5.66,z]],brass,4,1,null,[0,0,1])
}

function cottage(b){
 const rng=random(72092),cx=1.66,cz=-7.05,halfX=1.30,halfZ=.93,eave=1.98
 const e=[.58,.34,.15],trim=[.46,.24,.080],slat=[.78,.59,.31],glass=[.17,.49,.38],tile=[.73,.092,.044]
 box(b,[cx,.57,cz],[2.85,.26,2.07],[.46,.44,.33])
 box(b,[cx,1.28,cz],[halfX*2,1.45,halfZ*2],slat,2)
 for(let i=0;i<11;i++){
  const y=.66+.119*i,shade=mul(slat,.90+.10*rng())
  for(const side of [-1,1]){
   box(b,[cx,y,cz+side*.936],[2.62,.026,.026],shade,2)
   box(b,[cx+side*1.306,y,cz],[.026,.026,1.86],shade,2)
  }
 }
 for(const sx of [-1,1])for(const sz of [-1,1])box(b,[cx+sx*halfX,1.29,cz+sz*halfZ],[.082,1.47,.082],chalk,2)
 for(const sx of [-1,1]){
  const x=cx+sx*halfX
  b.face([[x,1.97,cz-halfZ],[x,1.97,cz+halfZ],[x,2.83,cz]],slat,2,1,null,[sx,0,0])
 }
 const reach=1.105,wide=1.50,topY=2.87
 const P=(x,s,d,h=0)=>[cx+x,topY-(topY-eave)*d/reach+h,cz+s*d]
 for(const s of [-1,1]){
   const n=[0,.80,.64*s]
   b.face([P(-wide,s,0),P(wide,s,0),P(wide,s,reach),P(-wide,s,reach)],[.31,.077,.034],0,1,null,n)
   box(b,[cx,eave-.045,cz+reach*s],[3.06,.136,.11],trim,2)
   // Alternating courses with round barrel ridges and chipped, overhanging lower lips.
   for(let j=0;j<5;j++){
    const d=.219*j,iStart=j%2?-1:0,step=.223
    for(let i=iStart;i<14;i++){
      let l=Math.max(-wide,-wide+(i+(j%2?.5:0))*step),r=Math.min(wide,-wide+(i+1+(j%2?.5:0))*step)
      if(r-l<.038)continue
      const gap=.008,lo=l+gap,hi=r-gap,out=Math.min(reach+.025,d+.251+.015*rng())
      let col=blend([.35,.041,.023],[.78,.145,.057],.22+.76*rng()),last=null
      for(let k=0;k<6;k++){
       const u=k/5,x=lo+(hi-lo)*u,h=.054*Math.sin(Math.PI*u)+.019
       const line=[P(x,s,d,h),P(x,s,out,h+.014),P(x,s,out,h-.017)]
       if(last){
        b.face([last[0],line[0],line[1],last[1]],mul(col,.85+.19*Math.sin(Math.PI*(k-.5)/5)),0,1,null,[.48*Math.cos(Math.PI*(k-.5)/5),.78,.57*s])
        b.face([last[1],line[1],line[2],last[2]],mul(col,.64),0,1,null,[0,-.12,s])
       }
       last=line
      }
    }
   }
   for(const xx of [-wide,wide])rod(b,P(xx,s,0),P(xx,s,reach,.012),.045,e,2)
 }
 for(let j=0;j<13;j++){const x=cx-1.52+j*.239
  rod(b,[x,topY+.047,cz],[x+.230,topY+.047,cz],.091,blend([.46,.074,.032],tile,rng()),0,12)
 }
 const chimneyX=cx+.63,chimneyZ=cz-.26
 box(b,[chimneyX,2.99,chimneyZ],[.31,.78,.32],[.36,.176,.094],3)
 for(let j=0;j<5;j++){const y=2.64+j*.147
  box(b,[chimneyX,y,chimneyZ],[.328,.017,.337],cream)
  box(b,[chimneyX+(j%2?.07:-.07),y+.079,chimneyZ+.160],[.017,.14,.014],cream)
 }
 box(b,[chimneyX,3.40,chimneyZ],[.41,.12,.41],red,3)
 box(b,[chimneyX,3.462,chimneyZ],[.255,.008,.255],iron)
 const windowUnit=(x,y,z,side=false)=>{
  const transform=(u,v,d)=>side?[x+d,y+v,z+u]:[x+u,y+v,z+d]
  const block=(u,v,d,w,h,depth,col,k=0)=>box(b,transform(u,v,d),side?[depth,h,w]:[w,h,depth],col,k)
  block(0,0,0,.83,.79,.07,trim,2);block(0,0,.046,.68,.63,.05,glass,5)
  for(const u of [-.32,0,.32])block(u,0,.081,.029,.65,.025,chalk)
  for(const v of [-.308,0,.308])block(0,v,.082,.69,.029,.027,chalk)
  for(const s of [-1,1]){
   block(s*.55,0,.017,.223,.72,.093,teal,2)
   for(let i=0;i<7;i++)block(s*.55,-.26+.085*i,.078,.168,.042,.035,[.099,.39,.31],2)
  }
  block(0,-.389,.039,.90,.073,.18,chalk)
 }
 const front=cz+halfZ+.01
 windowUnit(cx-.56,1.39,front)
 windowUnit(cx+halfX+.009,1.38,cz+.07,true)
 box(b,[cx+.68,1.07,front+.016],[.72,1.16,.08],trim,2)
 box(b,[cx+.68,1.07,front+.078],[.59,1.055,.041],teal,2)
 for(let i=0;i<4;i++)box(b,[cx+.49+i*.123,1.07,front+.102],[.02,1.02,.009],[.071,.325,.253],2)
 box(b,[cx+.68,1.31,front+.105],[.33,.34,.023],glass,5)
 box(b,[cx+.68,1.31,front+.121],[.027,.344,.02],chalk)
 pebble(b,[cx+.903,1.03,front+.139],[.034,.04,.028],brass,4)
 box(b,[cx+.67,.573,front+.22],[.90,.16,.42],[.54,.42,.25])
 // Striped canvas follows a slight catenary and turns down into a scalloped valance.
 for(let i=0;i<11;i++){
   const x0=cx-1.35+i*.246,x1=x0+.245,c=i%2===0?red:chalk
   const y=t=>1.958-.236*t-.040*Math.sin(Math.PI*t)
   for(let j=0;j<4;j++){const t=j/4,u=(j+1)/4
    b.face([[x0,y(t),front+.72*t],[x1,y(t),front+.72*t],[x1,y(u),front+.72*u],[x0,y(u),front+.72*u]],c,7,1,null,[0,.96,.26])
   }
   for(let k=0;k<5;k++){const t=k/5,v=(k+1)/5,p=t=>[x0+(x1-x0)*t,1.654-.073*Math.sin(Math.PI*t),front+.72]
    b.face([[p(t)[0],y(1),front+.72],[p(v)[0],y(1),front+.72],p(v),p(t)],mul(c,.88),7,1,null,[0,0,1])
   }
 }
 for(const s of [-1,1])rod(b,[cx+1.33*s,.46,front+.70],[cx+1.33*s,1.754,front+.70],.027,trim,2)
}
export function buildings(b){lighthouse(b);cottage(b)}
