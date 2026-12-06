import {Batch,TAU,box,profile,pebble,tube,random,unit} from '../seedpost/craftSolid.js'

export const K={stone:1,brick:2,pave:3,wood:4,iron:5,brass:6,leaf:7,flower:8,roof:9,window:10,lamp:14,paint:15,cloth:16}
const stone=[.36,.35,.32],brick=[.61,.315,.221],wood=[.35,.214,.133],iron=[.17,.252,.222],brass=[.62,.391,.192],slate=[.244,.35,.37],ivy=[.19,.40,.25],white=[.72,.62,.49],lampColor=[1.,.70,.28],rng=random(12741)
const quad=(b,points,c,k,n,uvs=[[0,1],[1,1],[1,0],[0,0]])=>b.face(points,c,k,1,uvs,n)
const pt=(b,p,s,c,k,yaw=0)=>box(b,p,s,c,k,yaw)
const rod=(b,a,c,r,col=iron,k=K.iron,end=r,steps=7)=>tube(b,[a,c],[r,end],col,k,steps)
const column=(b,x,z,levels,c=stone,k=K.stone,n=18)=>profile(b,[x,0,z],levels.map(([y,r])=>[y,r,r]),c,k,0,n)
function move(target,other,x,y,z,yaw=0){
 const ca=Math.cos(yaw),sa=Math.sin(yaw),base=target.pos.length/3
 for(let i=0;i<other.pos.length;i+=3){
  const px=other.pos[i],pz=other.pos[i+2],nx=other.nor[i],nz=other.nor[i+2]
  target.pos.push(x+ca*px+sa*pz,y+other.pos[i+1],z-sa*px+ca*pz);target.nor.push(ca*nx+sa*nz,other.nor[i+1],-sa*nx+ca*nz)
 }
 for(const n of other.tint)target.tint.push(n)
 for(const n of other.p)target.p.push(n)
 for(const i of other.index)target.index.push(base+i)
}
function tileBase(b,cx,cz,w,d,y=.94){
 pt(b,[cx,(y-1.5)*.5,cz],[w,y+1.5,d],stone,K.stone)
 pt(b,[cx,y-.035,cz],[w+.1,.07,d+.1],[.60,.55,.46],K.stone)
 quad(b,[[cx-w/2,y+.012,cz-d/2],[cx+w/2,y+.012,cz-d/2],[cx+w/2,y+.012,cz+d/2],[cx-w/2,y+.012,cz+d/2]],[.416,.359,.305],K.pave,[0,1,0])
}
function pot(b,x,y,z,sz,type=0){
 profile(b,[x,y,z],[[0,.21*sz,.21*sz],[.06*sz,.25*sz,.25*sz],[.08*sz,.23*sz,.23*sz],[.37*sz,.31*sz,.31*sz],[.40*sz,.345*sz,.345*sz],[.45*sz,.345*sz,.345*sz],[.46*sz,.292*sz,.292*sz]],[.40,.22,.15],K.brick,0,14)
 pebble(b,[x,y+.425*sz,z],[.29*sz,.035*sz,.29*sz],[.15,.106,.073],K.wood)
 plant(b,x,y+.43*sz,z,sz,type)
}
function plant(b,x,y,z,s,type){
 const count=type===1?9:12
 for(let i=0;i<count;i++){
  const a=i*2.39996+rng()*.25,dx=Math.cos(a),dz=Math.sin(a),h=s*(.31+.65*rng()),len=s*(.24+.29*rng()),w=(.06+.045*rng())*s,shade=.7+.5*rng()
  const c=[ivy[0]*shade,ivy[1]*shade,ivy[2]*shade],pts=[]
  for(let j=0;j<=5;j++){const v=j/5;pts.push([x+dx*len*v,y+h*(Math.sin(v*2.22)*.89+v*.11),z+dz*len*v])}
  for(let j=0;j<5;j++){
   const t=j/5,nt=(j+1)/5,w0=w*Math.sin(Math.PI*t),w1=w*Math.sin(Math.PI*nt),p=pts[j],q=pts[j+1]
   quad(b,[[p[0]-dz*w0,p[1]-w0*.32,p[2]+dx*w0],p,q,[q[0]-dz*w1,q[1]-w1*.32,q[2]+dx*w1]],c,K.leaf,[-dz*.44,.66,dx*.44])
   quad(b,[p,[p[0]+dz*w0,p[1]-w0*.32,p[2]-dx*w0],[q[0]+dz*w1,q[1]-w1*.32,q[2]-dx*w1],q],[c[0]*.83,c[1]*.81,c[2]*.80],K.leaf,[dz*.44,.66,-dx*.44])
  }
  if(type===1&&i%3===0){const p=pts[4];for(let j=0;j<4;j++){const a0=j*TAU/4;pebble(b,[p[0]+s*.051*Math.cos(a0),p[1]+s*.09,p[2]+s*.051*Math.sin(a0)],[s*.055,.035*s,s*.033],[.84,.30+.14*rng(),.53],K.flower,a0)}}
 }
}
function glasshouse(w,d,kind,peak){
 const b=new Batch(),tw=.035,base=.40,top=1.89,mat=K.window+kind,amber=[.90,.79,.54],color=kind===1?[.38,.33,.35]:brick
 pt(b,[0,.2,0],[w+.19,.40,d+.16],color,K.brick);pt(b,[0,base-.025,0],[w+.27,.09,d+.22],white,K.stone)
 const panels=Math.max(4,Math.round(w/.89)),bay=w/panels
 const panesU=i=>i/(panels/Math.max(1,Math.round(w/3.1)))
 for(const sg of [-1,1]){
  const z=sg*d*.5
  for(let i=0;i<panels;i++){const a=-w/2+i*bay,c=a+bay
   quad(b,[[a,base,z],[c,base,z],[c,top,z],[a,top,z]],amber,mat,[0,0,sg],[[panesU(i),1],[panesU(i+1),1],[panesU(i+1),0],[panesU(i),0]])
   pt(b,[a,(base+top)/2,z],[tw*2,top-base,.078],iron,K.iron)
   pt(b,[a+bay*.5,(base+top)/2,z+.013*sg],[.021,top-base,.045],iron,K.iron)
  }
  for(const y of [base+.28,top-.27,top])pt(b,[0,y,z],[w+.09,.045,.087],iron,K.iron)
  pt(b,[0,top+.012,z],[w+.16,.090,.112],brass,K.brass)
 }
 const steps=10,pts=[]
 for(let j=0;j<=steps;j++){const a=Math.PI*j/steps;pts.push([d*.5*Math.cos(a),top+peak*Math.sin(a)])}
 for(let i=0;i<panels;i++)for(let j=0;j<steps;j++){
  const x=-w/2+i*bay,q=x+bay,[z0,y0]=pts[j],[z1,y1]=pts[j+1],a=Math.PI*(j+.5)/steps
  quad(b,[[x,y0,z0],[q,y0,z0],[q,y1,z1],[x,y1,z1]],amber,mat,[0,Math.sin(a),Math.cos(a)],[[panesU(i),1-j/steps],[panesU(i+1),1-j/steps],[panesU(i+1),1-(j+1)/steps],[panesU(i),1-(j+1)/steps]])
 }
 for(let j=1;j<steps;j+=2){const [z,y]=pts[j];rod(b,[-w/2,y+.014,z],[w/2,y+.014,z],.021,iron,K.iron,undefined,5)}
 for(let i=0;i<=panels;i++){
  const x=-w/2+i*bay,r=i===0||i===panels?.055:.034
  tube(b,pts.map(([z,y])=>[x,y+.018,z]),pts.map(()=>r),iron,K.iron,6)
  if(i%2===0){column(b,x,0,[[top+peak,r*.72],[top+peak+.13,r*.79],[top+peak+.24,.009]],brass,K.brass,7)}
 }
 pt(b,[0,top+peak+.018,0],[w+.28,.086,.114],brass,K.brass)
 for(const sg of [-1,1]){
  const x=w*.5*sg
  quad(b,[[x,base,-d/2],[x,base,d/2],[x,top,d/2],[x,top,-d/2]],amber,mat,[sg,0,0])
  for(let j=0;j<steps;j++){
   const [z0,y0]=pts[j],[z1,y1]=pts[j+1]
   b.face([[x,top,0],[x,y0,z0],[x,y1,z1]],amber,mat,1,[[.5,1],[.5+z0/d,1-(y0-top)/peak],[.5+z1/d,1-(y1-top)/peak]],[sg,0,0])
   if(j%2===0)rod(b,[x,top,0],[x,y0,z0],.026,brass,K.brass,undefined,5)
  }
  for(const z of [-d*.25,0,d*.25])pt(b,[x,(base+top)/2,z],[.08,top-base,.050],iron,K.iron)
  pt(b,[x,top,0],[.10,.1,d+.11],iron,K.iron)
 }
 return b
}
function loft(w,d,h,kind=2){
 const b=new Batch(),c=kind===2?[.56,.275,.16]:[.43,.245,.206]
 pt(b,[0,h*.5,0],[w,h,d],c,K.brick)
 for(const y of [.15,.57,h*.55,h-.18,h])pt(b,[0,y,0],[w+.16,y===h?.16:.065,d+.14],y===h?brass:stone,K.stone)
 for(const s of [-1,1]){
  for(let i=0;i<Math.floor(w/1.1);i++){const n=Math.floor(w/1.1),bay=w/n,x=-w/2+(i+.5)*bay,z=s*(d/2+.012)
   for(let j=0;j<2;j++){const y=.52+j*h*.45,ww=bay*.59,hh=h*.34
    quad(b,[[x-ww*.5,y,z],[x+ww*.5,y,z],[x+ww*.5,y+hh,z],[x-ww*.5,y+hh,z]],[.84,.64,.42],K.window+kind,[0,0,s])
    pt(b,[x,y-.009,z],[ww+.18,.095,.15],stone,K.stone);pt(b,[x,y+hh+.008,z],[ww+.13,.084,.105],stone,K.stone)
    pt(b,[x,y+hh*.5,z+s*.015],[.035,hh,.052],iron,K.iron);pt(b,[x,y+hh*.69,z+s*.013],[ww,.028,.05],iron,K.iron)
   }
  }
  const base=h+.04,roofH=d*.35,z=s*(d*.55)
  quad(b,[[-w*.52,base,z],[w*.52,base,z],[w*.52,base+roofH,0],[-w*.52,base+roofH,0]],slate,K.roof,[0,.82,s*.56])
  for(let i=0;i<=w;i+=.52)rod(b,[i-w*.5,base+.019,z],[i-w*.5,base+roofH+.012,0],.013,iron,K.iron,undefined,4)
 }
 for(const s of [-1,1])b.face([[s*w*.5,h,-d*.5],[s*w*.5,h,d*.5],[s*w*.5,h+d*.35,0]],c,K.brick,1,[[0,1],[1,1],[.5,0]],[s,0,0])
 pt(b,[0,h+d*.35+.035,0],[w*1.06,.10,.11],brass,K.brass)
 for(const x of [-w*.32,w*.30]){
  pt(b,[x,h+d*.3+.14,-.19],[.36,.85,.43],c,K.brick);pt(b,[x,h+d*.3+.55,-.19],[.51,.10,.54],stone,K.stone)
  for(const off of [-.09,.09])column(b,x+off,-.19,[[h+d*.3+.59,.079],[h+d*.3+.82,.075],[h+d*.3+.88,.094]],brass,K.brass,8)
 }
 return b
}
function lantern(b,x,y,z,glows,height=2.12,accent=0){
 const scale=height/2.12
 column(b,x,z,[[y,.17*scale],[y+.12*scale,.17*scale],[y+.17*scale,.125*scale],[y+.23*scale,.072*scale],[y+height*.72,.051*scale],[y+height*.74,.112*scale],[y+height*.77,.072*scale]],iron,K.iron,10)
 const yy=y+height*.78,r=.146*scale,k=[.93,.51,.20]
 column(b,x,z,[[yy-.055*scale,r*.8],[yy,r],[yy+.035*scale,r]],brass,K.brass,6)
 column(b,x,z,[[yy,r*.78],[yy+.275*scale,r*1.02]],lampColor,K.lamp,6)
 for(let i=0;i<6;i++){const a=i*TAU/6;rod(b,[x+r*.85*Math.cos(a),yy,z+r*.85*Math.sin(a)],[x+r*1.05*Math.cos(a),yy+.29*scale,z+r*1.05*Math.sin(a)],.012*scale,iron,K.iron,undefined,5)}
 column(b,x,z,[[yy+.27*scale,r*1.15],[yy+.32*scale,r*1.16],[yy+.43*scale,.037*scale],[yy+.49*scale,.012*scale]],iron,K.iron,6)
 glows.push([x,yy+.13*scale,z,.54*scale,...k])
}
function jetty(b,glows,x,z,yaw,target){
 const o=new Batch(),w=2.64,d=1.09
 for(const e of [-1,1])for(const f of [-1,1])column(o,e*(w/2-.10),f*(d/2-.04),[[-.50,.102],[.72,.098],[.735,.11]],wood,K.wood,10)
 for(let i=0;i<14;i++)pt(o,[-w/2+(i+.5)*w/14,.49,0],[w/14-.012,.105,d],wood,K.wood)
 for(let i=0;i<4;i++)pt(o,[0,.53+i*.112,-d/2-.14-i*.19],[1.26,.12,.22],stone,K.stone)
 for(const side of [-1,1]){
  column(o,side*1.02,.39,[[.55,.105],[.65,.119],[.749,.08],[.80,.07]],iron,K.iron,10)
  const ring=[];for(let j=0;j<=16;j++){const a=j*TAU/16;ring.push([side*1.02+.145*Math.cos(a),.61+.012*Math.sin(a*3),.39+.145*Math.sin(a)])}
  tube(o,ring,ring.map(()=>.020),[.63,.47,.30],K.wood,5)
 }
 move(b,o,x,0,z,yaw)
}
function benches(b,x,z,yaw){
 const o=new Batch();for(const e of [-1,1]){pt(o,[e*.46,.22,0],[.08,.44,.46],iron,K.iron);pt(o,[e*.46,.53,-.20],[.055,.58,.055],iron,K.iron)}
 for(let i=0;i<4;i++)pt(o,[0,.438,i*.100-.152],[1.28,.07,.084],wood,K.wood)
 for(let i=0;i<3;i++)pt(o,[0,.61+i*.104,-.186],[1.28,.079,.052],wood,K.wood)
 move(b,o,x,.94,z,yaw)
}
function bollardLine(b,x0,z0,x1,z1,count){
 for(let i=0;i<count;i++){const t=i/(count-1),x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;column(b,x,z,[[.94,.079],[1,.080],[1.51,.047],[1.55,.071]],iron,K.iron,7)
  if(i){const px=x0+(x1-x0)*(i-1)/(count-1),pz=z0+(z1-z0)*(i-1)/(count-1);tube(b,[[px,1.42,pz],[(px+x)*.5,1.27,(pz+z)*.5],[x,1.42,z]],[.014,.014,.014],iron,K.iron,5)}
 }
}
function courier(b,x,y,z,yaw,coat){
 const o=new Batch(),boot=[.079,.099,.12],skin=[.61,.395,.274],wool=[.32,.18,.116]
 for(const e of [-1,1]){
  const h=e*.109;
  pt(o,[h,.073,-.023],[.14,.12,.29],boot,K.paint);
  rod(o,[h,.16,.01],[h*.84,.549,0],.068,boot,K.paint,.084);
  rod(o,[h,.55,0],[h*.67,.81,-.012],.08,boot,K.paint,.099);
 }
 profile(o,[0,.71,0],[[0,.212,.134],[.09,.21,.13],[.30,.195,.132],[.44,.232,.143],[.48,.18,.119],[.50,.12,.095]],coat,K.cloth,0,12)
 for(const e of [-1,1]){
  const elbow=[e*.235,.948,-.032],hand=[e*.18,.88,-.169];
  rod(o,[e*.184,1.13,0],elbow,.085,coat,K.cloth,.061);rod(o,elbow,hand,.065,coat,K.cloth,.052)
  pebble(o,hand,[.052,.055,.053],skin,K.paint)
 }
 profile(o,[0,1.15,0],[[0,.136,.108],[.09,.111,.095]],wool,K.cloth,0,11)
 pebble(o,[0,1.316,-.012],[.114,.146,.108],skin,K.paint)
 profile(o,[0,1.328,0],[[0,.122,.116],[.04,.123,.115],[.056,.112,.11],[.147,.063,.08],[.159,.014,.014]],wool,K.cloth,0,12)
 pt(o,[0,1.015,-.139],[.263,.016,.025],brass,K.brass)
 move(b,o,x,y,z,yaw)
}
export function parcel(){
 const b=new Batch()
 profile(b,[0,0,0],[[0,.17,.17],[.035,.19,.19],[.075,.16,.16]],brass,K.brass,0,7)
 profile(b,[0,0,0],[[.07,.138,.138],[.36,.165,.165]],[1.,.75,.32],K.lamp,0,7)
 for(let i=0;i<7;i++){const a=i*TAU/7,cs=Math.cos(a),sn=Math.sin(a);rod(b,[.14*cs,.066,.14*sn],[.167*cs,.36,.167*sn],.016,iron,K.iron)}
 profile(b,[0,0,0],[[.355,.19,.19],[.40,.191,.191],[.50,.057,.057],[.52,.033,.033]],brass,K.brass,0,7)
 tube(b,[[-.08,.46,0],[-.076,.566,0],[0,.605,0],[.076,.566,0],[.08,.46,0]],[.013,.014,.014,.014,.013],brass,K.brass,6)
 return b.geometry()
}
export function architecture(){
 const b=new Batch(),glows=[]
 // A ring of water separates the glasshouse island from three very different quays.
 tileBase(b,0,0,15.0,7.6);tileBase(b,-22,0,17.8,48);tileBase(b,22,0,17.8,48)
 tileBase(b,0,-16.65,26.3,14.7);tileBase(b,0,17.55,26.3,16.3)
 move(b,glasshouse(6.22,3.07,0,1.43),.4,.94,.56,0)
 move(b,glasshouse(2.40,3.90,0,1.05),4.25,.94,.36,Math.PI*.5)
 move(b,loft(3.16,3.25,2.39,0),-4.42,.94,-.26,0)
 move(b,glasshouse(2.3,2.05,0,.76),-4.42,3.32,-.28,0)
 // Orchid house, set behind the north pier with two lower glazed wings.
 move(b,glasshouse(6.8,4.10,1,1.52),4.18,.94,-12.4,0)
 move(b,glasshouse(2.73,3.34,1,1.07),-.63,.94,-12.42,0)
 move(b,loft(3.23,3.88,2.71,1),9.64,.94,-12.85,0)
 move(b,loft(5.91,3.82,3.77,2),-15.85,.94,.13,Math.PI*.5)
 move(b,glasshouse(2.8,2.99,2,.78),-15.3,.94,-4.55,Math.PI*.5)
 for(const a of [[-20,5,4.8,3.7,4.2],[15.85,-6.5,3.8,3.2,3.4],[20.2,-8.4,4.4,4.,4.0],[16.8,-13,3.5,4.2,4.3],[-9.1,-13,4.7,3.55,3.1],[-3.2,-16.5,3.7,3.3,3.3],[4.6,-18.5,3.8,3.1,3.3],[-17.35,10.15,4.4,4.,2.9],[-18,-11.25,4.55,3.93,3.8],[10.0,17.8,4.0,3.9,3.3],[-10.4,16.8,5.0,3.9,3.1]]){
  move(b,loft(a[2],a[3],a[4],2),a[0],.94,a[1],0)
 }
 jetty(b,glows,3.,4.32,0,0);jetty(b,glows,4.2,-8.91,Math.PI,1);jetty(b,glows,-12.62,.35,Math.PI*.5,2)
 for(const a of [[4.66,3.36],[-2.69,3.36],[6.78,-2.68],[-6.82,2.82],[-1.85,-9.8],[6.24,-9.75],[-13.67,1.94],[-13.65,-5.88],[8.5,9.87],[-2.4,9.92],[15.10,-2.85],[13.75,8.64],[0.,-15.88],[-8.9,-9.91],[-9.6,9.94]])lantern(b,a[0],.94,a[1],glows)
 for(const a of [[-2.8,2.61,.9,0],[-1.05,2.78,.66,0],[6.56,2.55,1.,0],[-5.62,-2.6,1.02,0],[4.1,-2.71,.86,1],[2.7,-9.95,.81,1],[5.71,-9.95,.82,1],[-13.9,-.8,.85,0],[-13.93,2.3,.81,0],[-8.5,10.3,.95,1],[3.42,11.15,1.,0],[7.27,10.8,.90,0],[8.3,-10.15,.92,1]])pot(b,a[0],.94,a[1],a[2],a[3])
 for(const a of [[-.44,2.83,0],[-4.48,2.75,0],[.39,-10.07,Math.PI],[-13.7,4.,Math.PI*.5],[-4.2,10.57,Math.PI]])benches(b,...a)
 bollardLine(b,-7.15,-3.43,6.88,-3.43,12);bollardLine(b,-6.53,3.35,-3.56,3.35,4);bollardLine(b,5.6,3.36,7.12,3.36,3)
 bollardLine(b,-8.3,9.63,5.85,9.63,12);bollardLine(b,6.77,-9.56,10.13,-9.56,4)
 courier(b,3.77,.94,2.94,-.28,[.19,.32,.26]);courier(b,4.91,.94,-9.97,2.95,[.36,.198,.277]);courier(b,-13.78,.94,.52,1.8,[.33,.26,.17])
 for(const [x,z,dir] of [[2.37,3.06,0],[3.43,-10.1,.4],[-13.81,-.1,1.3]]){
  for(let j=0;j<3;j++){
   const xx=x+Math.cos(dir)*.26*j,zz=z+Math.sin(dir)*.26*j,sz=.30+.055*j,yy=.95+sz*.5
   pt(b,[xx,yy,zz],[sz,sz,sz*.84],[.47,.30,.16],K.wood,dir);
   for(const k of [-1,1])pt(b,[xx+k*sz*.29,yy,zz],[.022,sz+.014,sz*.86],brass,K.brass,dir)
  }
 }
 // Decorative copper lamp posts repeat on far banks; their halos have real world positions.
 return {geometry:b.geometry(),glows}
}

export function footbridge(){
 const b=new Batch(),x=-5.86,w=1.22
 const row=t=>{const z=-3.75-5.99*t,arc=Math.sin(Math.PI*t);return [z,.96+1.86*arc,.15+2.31*arc]}
 for(let i=0;i<30;i++){
  const t=i/30,t1=(i+1)/30,[z,y,lo]=row(t),[Z,Y,LO]=row(t1)
  quad(b,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,Y,Z],[x-w/2,Y,Z]],stone,K.pave,[0,1,0])
  for(const s of [-1,1]){
   const X=x+s*w*.5
   quad(b,[[X,lo,z],[X,LO,Z],[X,Y,Z],[X,y,z]],i%3?[.56,.45,.31]:[.67,.56,.42],K.stone,[s,0,0])
   rod(b,[X,y+.59,z],[X,Y+.59,Z],.033,brass,K.brass,undefined,5)
   if(i%3===0)rod(b,[X,y,z],[X,y+.58,z],.026,iron,K.iron,undefined,5)
  }
 }
 return b.geometry()
}
export function bascule(s){
 const b=new Batch(),l=2.84,w=1.53
 for(let i=0;i<13;i++)pt(b,[s*l*(i+.5)/13,.06,0],[l/13-.012,.12,w],[.42,.285,.18],K.wood)
 for(const e of [-1,1]){
  pt(b,[s*l/2,.004,e*w*.42],[l,.15,.13],iron,K.iron)
  pt(b,[s*l/2,.64,e*w*.45],[l,.053,.06],brass,K.brass)
  for(const n of [0,1,2,3,4]){const x=s*n*l/4;rod(b,[x,.10,e*w*.45],[x,.64,e*w*.45],.032,iron,K.iron,undefined,6)}
  for(let n=0;n<4;n++)rod(b,[s*l*n/4,.13,e*w*.45],[s*l*(n+1)/4,.57,e*w*.45],.018,iron,K.iron,undefined,5)
  rod(b,[-s*.48,-.07,e*.62],[s*.92,.14,e*.62],.091,iron,K.iron)
 }
 pt(b,[-s*.38,-.08,0],[.56,.53,1.28],[.24,.29,.28],K.iron)
 return b.geometry()
}
export function ferry(){
 const b=new Batch(),len=3.19,beam=1.23,bowZ=-len*.5,sternZ=len*.5
 const frames=[]
 const profileHull=(z,h)=>{
  const u=(z-bowZ)/len
  const shape=Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(Math.max(0,u),.82))),.52)
  return (beam*.5)*(.025+shape*.98)*(1-.34*(1-h)*(1-h))
 }
 for(let i=0;i<=36;i++){
  const z=bowZ+len*i/36,u=i/36,lift=.11*(1-Math.sin(Math.PI*u))
  const ring=[]
  for(const [height,h] of [[0,0],[.07,.24],[.18,.48],[.32,.78],[.43,1]])ring.push([profileHull(z,h),height+lift,z])
  frames.push(ring)
 }
 for(let i=0;i<36;i++){
  const a=frames[i],c=frames[i+1]
  for(const s of [-1,1])for(let k=0;k<4;k++){
   const p=a[k],q=c[k],r=c[k+1],v=a[k+1],col=k<2?[.135,.245,.228]:[.51,.276,.143]
   quad(b,[[p[0]*s,p[1],p[2]],[q[0]*s,q[1],q[2]],[r[0]*s,r[1],r[2]],[v[0]*s,v[1],v[2]]],col,k<2?K.paint:K.wood,unit([s,-.31+.08*k,0]))
  }
  const p=a[4],q=c[4]
  quad(b,[[-p[0],p[1],p[2]],[p[0],p[1],p[2]],[q[0],q[1],q[2]],[-q[0],q[1],q[2]]],[.53,.33,.20],K.wood,[0,1,0])
 }
 for(const s of [-1,1])for(const [k,r,col] of [[4,.033,brass],[3,.015,white],[2,.014,iron]]){
  const ps=frames.map(f=>[s*f[k][0],f[k][1]+.014,f[k][2]]);tube(b,ps,ps.map(()=>r),col,k===4?K.brass:K.paint,7)
 }
 for(const z of [-1.16,-.74,.69,1.12])pt(b,[0,.49,z],[profileHull(z,1)*1.85,.058,.125],wood,K.wood)
 // Low mahogany pilothouse with an arched copper roof and warm squared panes.
 pt(b,[0,.65,.30],[.77,.37,.98],[.202,.279,.219],K.paint)
 const cabinW=.83,cabinL=1.00,cabinY=.82
 for(const s of [-1,1]){
  const x=s*cabinW/2,z0=.30-cabinL/2,z1=.30+cabinL/2
  quad(b,[[x,cabinY,z0],[x,cabinY,z1],[x,cabinY+.49,z1],[x,cabinY+.49,z0]],[.56,.62,.44],12,[s,0,0])
  for(const z of [z0,.30,z1])pt(b,[x,cabinY+.244,z],[.045,.51,.052],brass,K.brass)
  const z=.30+s*cabinL/2
  quad(b,[[-cabinW/2,cabinY,z],[cabinW/2,cabinY,z],[cabinW/2,cabinY+.49,z],[-cabinW/2,cabinY+.49,z]],[.54,.62,.41],12,[0,0,s])
  pt(b,[0,cabinY+.244,z],[.045,.51,.054],wood,K.wood)
 }
 for(let i=0;i<9;i++){
  const x=-.51+i*.1133,X=x+.1133,y=1.335+.095*(1-Math.pow(x/.512,2)),Y=1.335+.095*(1-Math.pow(X/.512,2))
  quad(b,[[x,y,-.30],[X,Y,-.30],[X,Y,.89],[x,y,.89]],[.51,.64,.58],K.roof,unit([x,.9,0]))
 }
 column(b,-.21,.58,[[1.345,.075],[1.45,.077],[1.46,.069],[1.71,.061],[1.75,.084]],brass,K.brass,12)
 const gl=[]
 lantern(b,0,.52,-1.03,gl,1.00)
 // The outbound parcel sits in a netted wicker tray at the bow.
 pt(b,[0,.58,-.58],[.37,.22,.30],[.61,.34,.19],K.wood)
 for(const x of [-.11,.11])pt(b,[x,.705,-.58],[.025,.016,.31],brass,K.brass)
 tube(b,[[-.16,.67,-.58],[-.12,.89,-.58],[.12,.89,-.58],[.16,.67,-.58]],[.012,.015,.015,.012],brass,K.brass,6)
 for(const s of [-1,1])for(const z of [-.85,1.00]){
  const x=profileHull(z,1)*s;rod(b,[x,.48,z],[x*1.06,.24,z+.03],.011,white,K.wood)
  pebble(b,[x*1.08,.266,z+.018],[.056,.116,.065],[.088,.13,.15],K.paint)
 }
 return b.geometry()
}
