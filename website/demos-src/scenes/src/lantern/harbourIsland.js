// Polar beach contours are shared with the shoal mask in the water material.
import {TAU, add, mul, blend, random, tube, pebble} from '../seedpost/craftSolid.js'
import {stone} from '../caldera/land.js'

export const sandbars=[[0,-7,6,4],[-10,6,2.7,2.1]]
const edge=a=>1+.040*Math.sin(3*a+.4)+.025*Math.cos(5*a-1)
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
function relief(r,a,small){
 const beach=(small?.32:.47)*(1-smooth(.56,1.02,r))-.005-Math.max(0,r-1)*(3.65+2.10*Math.max(0,r-1))
 return beach+Math.pow(Math.max(0,1-r),2)*(.048*Math.sin(3*a)+.036*Math.cos(a*2))+.028*Math.sin(r*23+a*2)*smooth(.23,.64,r)*(1-smooth(.72,1,r))
}
export function landHeight(x,z,isle=sandbars[0]){
 const u=(x-isle[0])/isle[2],v=(z-isle[1])/isle[3],a=Math.atan2(v,u)
 return relief(Math.hypot(u,v)/edge(a),a,isle===sandbars[1])
}
const leafColours=[[.065,.197,.019],[.091,.277,.028],[.043,.152,.024],[.133,.31,.032],[.058,.243,.032]]
function palmFrond(b,base,a,L,up,fall,width,col,seed){
 const d=[Math.cos(a),0,Math.sin(a)],side=[-d[2],0,d[0]],curve=.10*Math.sin(seed),cent=t=>add(add(base,mul(d,L*t)),[side[0]*curve*L*t*t, L*(up*Math.sin(t*1.65)-fall*t*t),side[2]*curve*L*t*t])
 const skinWidth=t=>width*(.10+.90*Math.pow(Math.sin(Math.PI*(.03+.96*t)),.73))
 for(const s of [-1,1])for(let j=0;j<16;j++){
   const u=j/16,v=(j+1)/16
   const margin=t=>add(add(cent(t),mul(side,s*skinWidth(t)*.68)),[0,-skinWidth(t)*.19,0])
   b.face([cent(u),margin(u),margin(v),cent(v)],mul(col,s>0?.98:.78),6,u,null,[side[0]*s*.28,.93,side[2]*s*.28])
 }
 const positions=Array.from({length:13},(_,i)=>cent(i/12))
 tube(b,positions,positions.map((_,i)=>.038*(1-i/13)+.005),blend(col,[.51,.46,.10],.53),6,5)
 // Each pair of pinnae folds away from a continuous mid-rib. Their tips split the silhouette.
 for(const s of [-1,1])for(let j=0;j<13;j++){
   const t=(j+.12)/13,root=cent(t),tipRoot=cent(Math.min(1,t+.077)),m=cent(t+.038)
   const span=width*(.12+.90*Math.pow(Math.sin(Math.PI*(.08+.89*t)),.65))*(.93+.11*Math.sin(seed+3*j+s))
   const tip=add(add(m,mul(side,span*s)),add(mul(d,L*(.065+.076*t)),[0,-span*(.51+.36*t),0]))
   const inner=add(m,mul(side,span*.48*s));inner[1]-=.108*span
   const c=mul(col,.78+.18*Math.sin(j*1.8+seed)+.13*(s>0))
   const hint=[s*side[0]*.22,.90,s*side[2]*.22]
   b.face([root,tipRoot,inner],mul(c,1.14),6,t,null,hint); b.face([root,inner,tip],c,6,t,null,hint); b.face([inner,tipRoot,tip],mul(c,.90),6,t,null,hint)
 }
}
function palm(b,x,z,h,lean,seed,isle){
 const rng=random(seed),ground=landHeight(x,z,isle),bend=[Math.cos(lean),0,Math.sin(lean)],base=[x,ground-.025,z]
 const origin=t=>add(add(base,mul(bend,h*(.25*t*t-.095*Math.sin(t*Math.PI)))),[0,t*h,0])
 const count=Math.round(h*7)
 for(let j=0;j<count;j++){
  const t=j/count,v=(j+1)/count,r=h*(.029+.020*(1-t)+.021*Math.pow(1-t,8))
  const ps=[origin(t),origin(t+.014),origin(v)]
  tube(b,ps,[r*1.05,r*1.12,r*.94],blend([.27,.13,.046],[.48,.29,.105],.22+.56*rng()),2,11)
 }
 const crown=origin(1); const phase=rng()*TAU
 for(let i=0;i<11;i++){
  const length=h*(.47+.22*rng()),a=phase+i*2.4,up=.60+.42*rng(),fall=.63+.52*rng()
  palmFrond(b,crown,a,length,up,fall,h*(.087+.023*rng()),leafColours[i%5],rng()*8)
 }
 for(let i=0;i<4;i++){
   const a=i*2.4+phase
   pebble(b,add(crown,[.115*Math.cos(a),-.075-i*.034,.115*Math.sin(a)]),[.077,.11,.078],[.32,.20,.055],0)
 }
}
function rosette(b,x,z,s,rand,isle){
 const y=landHeight(x,z,isle)
 for(let j=0;j<9;j++){
   const a=j*2.4+rand(),L=s*(.45+rand()*.5),w=s*.12,d=[Math.cos(a),0,Math.sin(a)],o=[x,y,z],m=add(o,[d[0]*L*.44,L*.58,d[2]*L*.44]),tip=add(o,[d[0]*L,L*(.46+rand()*.51),d[2]*L]),side=[-d[2]*w,.012,d[0]*w]
   const c=blend([.054,.18,.055],[.22,.40,.084],rand())
   b.face([o,add(m,side),tip,m],c,6,1,null,[.2,.91,.1]);b.face([m,tip,add(m,mul(side,-1)),o],mul(c,.72),6,1,null,[-.2,.91,-.1])
 }
}
export function islands(b){
 const rng=random(411282)
 for(const [index,isle] of sandbars.entries()){
  const [x,z,rx,rz]=isle,rows=[],n=100
  for(let j=0;j<=30;j++){
   const r=j<=22?(j/22)*1.04:1.04+(j-22)*.084,row=[]
   for(let i=0;i<n;i++){
    const a=i*TAU/n,e=edge(a),wx=x+Math.cos(a)*rx*r*e,wz=z+Math.sin(a)*rz*r*e,wy=relief(r,a,index)
    const dx=(landHeight(wx+.03,wz,isle)-landHeight(wx-.03,wz,isle))/.06,dz=(landHeight(wx,wz+.03,isle)-landHeight(wx,wz-.03,isle))/.06
    const terrain=blend([.57,.344,.145],[.77,.538,.260],.49+.25*Math.sin(wx*1.4+wz)+.14*Math.cos(wx-wz*2))
    const shore=blend(terrain,[.46,.34,.18],smooth(.87,1.09,r)*.70)
    row.push(b.vertex([wx,wy,wz],[-dx,1,-dz],shore,1,1))
   }
   if(j)for(let i=0;i<n;i++){let k=(i+1)%n,last=rows[j-1];b.index.push(last[i],row[k],row[i],last[i],last[k],row[k])}
   rows.push(row)
  }
  for(let i=0;i<(index?30:78);i++){
   const a=rng()*TAU,r=.75+.245*rng(),wx=x+rx*Math.cos(a)*r*edge(a),wz=z+rz*Math.sin(a)*r*edge(a),s=.028+.080*rng()
   pebble(b,[wx,landHeight(wx,wz,isle)+.006,wz],[s,s*.32,s*(.6+.4*rng())],blend([.70,.58,.38],[.40,.33,.23],rng()),0,rng()*TAU)
  }
 }
 for(const [x,z,h,lean,seed,k] of [[-4.15,-5.9,3.53,2.31,144,0],[-.68,-9.35,3.48,1.41,601,0],[3.96,-7.75,3.04,-.75,6648,0],[-11.05,5.68,2.20,2.6,771,1]])palm(b,x,z,h,lean,seed,sandbars[k])
 for(const [x,z,s,k] of [[-4.1,-6.1,.54,0],[-4.55,-5.7,.34,0],[-4.42,-7.95,.63,0],[-2.8,-8.6,.44,0],[2.85,-8.9,.61,0],[3.68,-7.85,.53,0],[3.95,-6,.31,0],[-.48,-9.43,.56,0],[-11.38,5.7,.34,1],[-11.42,5.28,.26,1]])rosette(b,x,z,s,rng,sandbars[k])
 for(const [x,z,s,h,k] of [[-3.26,-8.95,.65,.72,0],[-4.0,-8.08,.56,.44,0],[3.13,-9.42,.69,.62,0],[-11.96,6.63,.44,.71,1],[-11.67,6.87,.52,.35,1],[-10.40,4.46,.56,1.08,1],[-10.79,4.51,.32,.55,1],[-8.19,6.90,.22,.44,1]]){
   const colour=blend([.28,.32,.30],[.43,.42,.36],rng())
   stone(b,[x,landHeight(x,z,sandbars[k])-.05,z],s,h,s*.70,0,colour,0,rng)
 }
}
