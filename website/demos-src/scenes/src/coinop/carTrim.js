import {TAU,kind as K,colours as C,ellipse,rod,facet,box,pebble,steps,unit} from './carBody.js'

function lathe(m,center,u,v,n,profile,col,k,segments=42){
 const rings=[]
 for(let a=0;a<profile.length;a++){
  const [r,h]=profile[a],prev=profile[Math.max(0,a-1)],next=profile[Math.min(a+1,profile.length-1)]
  const dr=next[0]-prev[0],dh=next[1]-prev[1],ring=[]
  // The profile travels radially inward from the outer shoulder to the hub.
  for(let i=0;i<segments;i++){
   const angle=TAU*i/segments,cs=Math.cos(angle),sn=Math.sin(angle),off=u.map((v0,j)=>v0*cs+v[j]*sn)
   const p=center.map((v,j)=>v+off[j]*r+n[j]*h)
   const norm=unit(off.map((v,j)=>v*dh-n[j]*dr))
   ring.push(m.vertex(p,norm,col,k,1,i/segments,a/(profile.length-1)))
  }
  const last=rings.at(-1)
  if(last)for(let i=0;i<segments;i++){
   const j=(i+1)%segments;m.index.push(last[i],ring[i],ring[j],last[i],ring[j],last[j])
  }
  rings.push(ring)
 }
}
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],front=[-1,0,0]
function wheel(m,x,s){
 const hub=[x,.319,s*.758],n=[0,0,s],at=(xx,yy,h)=>[x+xx,.319+yy,s*(.758+h)]
 lathe(m,hub,X,Y,n,[[.219,-.088],[.283,-.095],[.309,-.083],[.319,-.050],[.319,.058],[.313,.082],[.303,.095],[.276,.104],[.226,.106],[.204,.095],[.175,.063]],C.blackwall,K.rubber,70)
 for(let j=0;j<60;j++){
  const a=TAU*j/60
  const atA=(an,z,r)=>at(r*Math.cos(an),r*Math.sin(an),z)
  rod(m,[atA(a-.016,-.065,.316),atA(a+.007,.009,.320),atA(a+.014,.063,.318)],.0028,C.tyre,K.rubber,5)
 }
 ellipse(m,at(0,0,.102),X,Y,.275,.275,.0029,[.107,.112,.118],K.rubber,62)
 lathe(m,hub,X,Y,n,[[.215,.093],[.210,.115],[.202,.118],[.194,.11],[.177,.086],[.143,.059],[.001,.054]],C.chrome,K.bright,58)
 lathe(m,hub,X,Y,n,[[.173,.065],[.16,.069],[.001,.064]],C.black,K.inside)
 for(let j=0;j<5;j++){
  const a=TAU*j/5+.30
  const polar=(r,angle,h)=>at(r*Math.cos(angle),r*Math.sin(angle),h)
  const l=polar(.061,a-.48,.106),r=polar(.061,a+.48,.106),shoulder=polar(.162,a-.19,.092),edge=polar(.169,a+.21,.092),spine=polar(.139,a,.126),middle=polar(.064,a,.137)
  facet(m,[l,shoulder,spine,middle],C.chrome,K.bright,n);facet(m,[middle,spine,edge,r],C.dull,K.alloy,n)
  const bolt=polar(.074,a+.57,.117);pebble(m,bolt,[.010,.010,.008],C.chrome,K.bright)
 }
 lathe(m,hub,X,Y,n,[[.066,.112],[.062,.139],[.045,.152],[.002,.151]],C.chrome,K.bright,32)
}
function fittings(m){
 // A full-width grille: a dark mouth in a chrome frame, fine vertical blades,
 // three horizontal bars and four round lamps set into it.
 const mouth=[[-.735,.665],[-.70,.69],[.70,.69],[.735,.665],[.735,.415],[.70,.388],[-.70,.388],[-.735,.415]]
 const coords=mouth.map(([z,y])=>[-2.253,y,z])
 facet(m,coords,C.mouth,K.inside,front)
 rod(m,[...coords,coords[0]],.014,C.chrome,K.bright,7)
 for(let j=-17;j<=17;j++){
  const z=j*.041
  if(Math.abs(Math.abs(z)-.465)<.2)continue
  rod(m,[[-2.256,.40,z],[-2.256,.675,z]],.003,[.105,.118,.13],K.alloy,5)
 }
 for(const y of [.455,.535,.615])rod(m,[[-2.258,y,-.69],[-2.258,y,.69]],.0052,[.16,.19,.20],K.alloy,5)
 rod(m,[[-2.262,.535,-.25],[-2.262,.535,.25]],.009,C.chrome)
 for(const s of [-1,1]){
  const p=(z,y,x=-2.242)=>[x,y,s*z]
  // Painted nose between the grille and the front of each fender.
  facet(m,[p(.735,.69),p(.83,.672),p(.835,.43),p(.735,.392)],C.paint,K.paint,front)
  // Four sealed beams sit in the grille, each in a chrome bowl behind fluted glass.
  for(const [lateral,y,r,fog] of [[.585,.54,.088,0],[.365,.54,.088,0]]){
   const center=[-2.262,y,s*lateral]
   lathe(m,center,Z,Y,front,[[r*1.22,-.012],[r*1.16,.019],[r*1.08,.034],[r*1.0,.019]],C.mouth,K.inside,40)
   lathe(m,center,Z,Y,front,[[r*1.08,.018],[r*1.04,.031],[r*.91,.038]],C.chrome,K.bright,36)
   lathe(m,center,Z,Y,front,[[r*.93,.030],[r*.70,.046],[r*.24,.051],[.0001,.053]],fog?[.49,.45,.27]:C.lamp,K.head,38)
   for(let j=-3;j<=3;j++){
    const zz=j*r*.205,dy=Math.sqrt(r*r*.84-zz*zz)*.84
    rod(m,[[center[0]-.048,y-dy,center[2]+zz],[center[0]-.055,y,center[2]+zz],[center[0]-.048,y+dy,center[2]+zz]],.0019,[.49,.50,.45],K.head,4)
   }
  }
  const bumper=[p(.0,.352,-2.307),p(.40,.364,-2.314),p(.724,.369,-2.321),p(.832,.395,-2.252),p(.854,.411,-2.05)]
  for(let j=1;j<bumper.length;j++){
   const a=bumper[j-1],b=bumper[j],offset=(p,dy,dx)=>[p[0]+dx,p[1]+dy,p[2]]
   facet(m,[offset(a,.029,.012),offset(b,.029,.012),b,a],C.chrome,K.bright,[-1,.5,s*.26])
   facet(m,[a,b,offset(b,-.046,.009),offset(a,-.046,.009)],C.dull,K.bright,[-1,-.12,s*.22])
  }
  const light=[-2.227,.277,s*.575]
  box(m,light,[.041,.051,.147],C.chrome,K.bright);box(m,[light[0]-.023,light[1],light[2]],[.014,.036,.125],C.amber,K.amber)
  // Rear trim panel and three recessed, individually framed red tail lenses.
  const rp=(z,y,dx=0)=>[2.231+.052*(y-.50)+dx,y,s*z]
  facet(m,[rp(0,.8),rp(.807,.829),rp(.819,.393),rp(.72,.30),rp(0,.31)],C.paint,K.paint,X)
  facet(m,[rp(0,.742,.009),rp(.773,.772,.009),rp(.755,.454,.009),rp(0,.441,.009)],C.inset,K.paint,X)
  // One wide lens on each side, framed in chrome and ribbed across.
  {
   const pos=[rp(.20,.675,.019),rp(.745,.69,.019),rp(.735,.53,.019),rp(.20,.515,.019)]
   rod(m,[...pos,pos[0]],.011,C.chrome,K.bright)
   facet(m,pos.map(p=>[p[0]+.005,p[1],p[2]]),C.red,K.tail,X)
   for(let j=1;j<=3;j++){
    const v=j/4
    const l=pos[0].map((u,i)=>u*(1-v)+pos[3][i]*v),r=pos[1].map((u,i)=>u*(1-v)+pos[2][i]*v)
    l[0]+=.009;r[0]+=.009;rod(m,[l,r],.003,[.32,.016,.035],K.tail,5)
   }
  }
  rod(m,[rp(0,.413,.09),rp(.69,.424,.09),rp(.827,.433,.06),[2.15,.457,s*.86]],.033,C.chrome)
  for(const z of [.563,.649])lathe(m,[2.189,.228,s*z],Z,Y,X,[[.034,0],[.034,.096],[.029,.106],[.022,.099],[.021,.070]],C.chrome,K.bright,24)
 }
 // The slotted front apron hangs below the bumper and joins the flared front fenders.
 const apron=(s,z,y,x)=>[x+.052*Math.abs(z)**2,y+.014*Math.abs(z),z*s]
 for(const s of [-1,1]){
  const a=(z,y,x)=>apron(s,z,y,x)
  facet(m,[a(0,.33,-2.258),a(.665,.346,-2.267),a(.788,.345,-2.226),a(.763,.228,-2.181),a(.526,.199,-2.178),a(.284,.206,-2.197),a(0,.224,-2.198)],C.flank,K.paint,[-1,-.15,.12*s])
  facet(m,[a(.763,.228,-2.181),a(.788,.345,-2.226),[-2.14,.387,.85*s],[-1.98,.236,.841*s]],C.flank,K.paint,[-.3,-.06,s])
  for(let j=0;j<3;j++)rod(m,[a(.24,.252+j*.019,-2.231),a(.475,.249+j*.019,-2.215)],.0044,C.black,K.rubber,5)
 }
 // A plain chrome lock in the centre of the rear trim.
 pebble(m,[2.245,.60,0],[.022,.034,.034],C.chrome,K.bright)
 box(m,[-2.31,.259,0],[.025,.116,.26],C.black,K.inside)
 box(m,[-2.324,.259,0],[.004,.092,.231],C.badge,K.plate)
 for(const z of [-.069,-.044,-.009,.028,.060])box(m,[-2.329,.260,z],[.006,.047,.012],C.mouth,K.inside)
}
export function createTrim(m){
 for(const x of [-1.37,1.37])for(const s of [-1,1])wheel(m,x,s)
 fittings(m)
}
