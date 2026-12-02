import {TAU,kind as K,colours as C,box,pebble,rod,facet,patch,steps,ellipse} from './carBody.js'
const range=steps(0,1,12),across=steps(-1,1,18)
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function windshield(u,v){
 const curve=1-u*u
 return [-.624+.522*v+.045*u*u,.816+.46*v+.022*curve,(.753-.175*v)*u]
}
function roof(u,v){
 return [-.102+.754*v+u*u*(.045+.014*v),1.276-.019*v+.040*(1-u*u)+.035*Math.sin(Math.PI*v),u*(.578+.015*Math.sin(Math.PI*v)-.009*v)]
}
// A notchback: the rear window drops steeply onto a long, flat trunk deck.
function backlight(u,v){
 return [.652+.059*u*u+(.53-.03*u*u)*v,1.257+.040*(1-u*u)-(.43+.03*(1-u*u))*v+.022*Math.sin(Math.PI*v),u*(.569+.05*v)]
}
function edge(m,points,r=.010){
 rod(m,points,r*1.18,C.black,K.rubber)
 const lifted=points.map(([x,y,z])=>[x,y+.77*r,z+Math.sign(z)*r*.47])
 rod(m,lifted,.71*r,C.chrome,K.bright)
}
export function cabin(m,glass){
 patch(glass,across,range,windshield,()=>[-.65,.73,0],C.glass,K.glass)
 patch(m,across,range,roof,()=>[0,1,0],C.paint,K.paint)
 patch(glass,across,range,backlight,()=>[.39,.92,0],C.glass,K.glass)
 for(const fn of [windshield,backlight])for(const v of [0,1])edge(m,across.map(u=>fn(u,v)),.009)
 for(const s of [-1,1]){
   edge(m,range.map(v=>windshield(s,v)),.018)
   edge(m,range.map(v=>roof(s,v)),.009)
   edge(m,range.map(v=>backlight(s,v)),.012)
   const A=windshield(s,0),B=windshield(s,1),D=[.733,.820,s*.795],E=[.534,1.263,s*.581]
   const glassAt=(u,v)=>lerp(lerp(A,D,u),lerp(B,E,u),v)
   patch(glass,range,range,glassAt,()=>[0,.36,s],C.glass,K.glass)
   edge(m,[A,D],.010);edge(m,[B,E],.011);edge(m,[E,D],.017)
   const pillar=(u,v)=>{
    const inner=lerp(E,D,v),back=backlight(s,v)
    const p=lerp(inner,back,u);p[2]+=s*.045*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
    return p
   }
   patch(m,range,range,pillar,()=>[0,.39,s],C.paint,K.paint)
   // A short sail panel bridges the rear window to the shoulder.
   patch(m,range,range,(u,v)=>{
    const inner=backlight(s,v),outer=[.70+.52*v,1.240-.405*v,s*(.612+.20*v)]
    return lerp(inner,outer,u)
   },()=>[0,.6,s],C.paint,K.paint)
   const outer=(u,v)=>{
    const a=lerp(D,[1.25,.845,s*.850],u),b=backlight(s,u)
    return lerp(a,b,v)
   }
   patch(m,range,range,outer,()=>[0,.50,s],C.paint,K.paint)
   const ventBar=[glassAt(.30,.015),glassAt(.19,.982)]
   edge(m,ventBar,.006)
   // Mirrors on both doors, each with a stem, rounded chrome shell and a reflective inset.
   const mirror=[-.487,.906,s*.969]
   rod(m,[[-.47,.806,s*.833],[-.456,.839,s*.908],[-.481,.896,s*.955]],.017,C.chrome,K.bright)
   pebble(m,mirror,[.072,.044,.09],C.chrome,K.bright)
   facet(m,[[mirror[0]+.040,.938,s*.900],[mirror[0]+.052,.936,s*1.021],[mirror[0]+.052,.881,s*1.017],[mirror[0]+.039,.883,s*.905]],C.dull,K.glass,[1,0,0])
   // Bucket seats with horizontal pleats and the rolled edge of the seat back.
   const z=.337*s
   box(m,[.18,.894,z],[.36,.110,.361],C.leather,K.inside)
   facet(m,[[.40,.889,z-.182],[.47,1.113,z-.155],[.47,1.113,z+.155],[.40,.889,z+.182]],C.leather,K.inside,[1,.1,0])
   facet(m,[[.356,.884,z+.174],[.421,1.105,z+.149],[.421,1.105,z-.149],[.356,.884,z-.174]],C.leather,K.inside,[-1,0,0])
   for(let j=1;j<6;j++)rod(m,[[.359+.01*j,.887+.034*j,z-.138],[.359+.01*j,.887+.034*j,z+.138]],.0045,C.black,K.rubber,5)
   rod(m,[[.361,.884,z-.167],[.426,1.105,z-.144],[.448,1.118,z],[.426,1.105,z+.144],[.361,.884,z+.167]],.009,C.black,K.rubber)
 }
 box(m,[-.417,.887,0],[.293,.137,1.32],C.black,K.inside)
 const center=[-.238,.987,.337],u=[0,0,1],v=[.29,.957,0]
 ellipse(m,center,u,v,.128,.128,.010,C.black,K.rubber,36)
 for(let i=0;i<3;i++){
  const a=TAU*i/3+.12,p=center.map((q,j)=>q+.116*(u[j]*Math.cos(a)+v[j]*Math.sin(a)))
  rod(m,[center,p],.008,C.dull,K.alloy)
 }
 rod(m,[[-.05,.843,0],[-.019,.918,.022]],.009,C.chrome);pebble(m,[-.019,.921,.022],[.017,.017,.017],C.black,K.rubber)
 const mirror=[-.122,1.215,0];rod(m,[[-.150,1.26,0],mirror],.005,C.dull,K.alloy)
 box(m,mirror,[.038,.042,.164],C.black,K.rubber)
}
// These vertices lie in each wiper's tangent plane. The vertex shader places
// both articulated arms on the curved windshield from their separate pivots.
export function wipers(m){
 for(let j=0;j<2;j++){
  const k=11+j
  rod(m,[[0,0,.008],[.028,.032,.019],[.186,.078,.021],[.256,.054,.014]],.0063,C.dull,k)
  rod(m,[[.133,.059,.012],[.238,.062,.014],[.389,.054,.014]],.009,C.black,k)
 }
}
