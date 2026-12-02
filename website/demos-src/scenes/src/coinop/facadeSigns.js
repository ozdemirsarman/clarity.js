import {tube,pebble,profile} from '../seedpost/craftSolid.js'
import {box} from '../lantern/harbourShade.js'

export const lampPosition=[3.65,5,-.20]
// The round coin sign hangs flat on the pier between the door and the window;
// its light is taken a little in front of the glass tubes.
export const neonPosition=[-1.11,2.86,-1.45]
export const signCentre=[-1.11,2.86,-1.70]
const hot=[1.9,.235,.745], coral=[1.56,.32,.41], cyan=[.105,.82,.94], honey=[.99,.58,.14]
export const iron=[.093,.093,.114], bone=[.58,.62,.60]

export function conduit(b,points,radius,col=iron,kind=3,segments=6){
  tube(b,points,points.map(()=>radius),col,kind,segments)
}
const strokes={
 A:['0,0 0,.65 .42,1 .58,1 1,.65 1,0','.05,.43 .95,.43'],
 R:['0,0 0,1 .71,1 .99,.85 .99,.63 .72,.50 0,.50','.49,.50 1,0'],
 C:['.98,.85 .79,1 .23,1 0,.78 0,.22 .23,0 .79,0 .98,.15'],
 D:['0,0 0,1 .59,1 .98,.73 .98,.26 .62,0 .05,0'],
 E:['.98,.99 0,.99 0,0 .99,0','.05,.51 .76,.51'],
 P:['0,0 0,1 .75,1 1,.82 1,.62 .74,.47 .05,.47'],
 L:['0,1 0,0 1,0'],Y:['0,1 .48,.53 .99,1','.48,.53 .48,0'],
 O:['.19,0 0,.22 0,.78 .2,1 .77,1 1,.78 1,.23 .78,0 .19,0'],
 N:['0,0 0,1 1,0 1,1'],
 '2':['0,.82 .23,1 .78,1 1,.78 1,.63 0,.10 0,0 1,0'],
 '5':['1,1 0,1 0,.53 .72,.53 1,.36 1,.16 .77,0 .16,0 0,.13'],
}
function neonLetter(b,letter,origin,horiz,w,h,tint,radius){
 for(const path of strokes[letter]||[]){
  const pts=path.split(' ').map(pair=>{const [u,v]=pair.split(',').map(Number);return [origin[0]+u*w*horiz[0],origin[1]+v*h,origin[2]+u*w*horiz[1]]})
  conduit(b,pts,radius*1.22,[.115,.052,.083],0,5)
  const n=[-horiz[1]*radius,0,horiz[0]*radius]
  conduit(b,pts.map(p=>[p[0]+n[0],p[1],p[2]+n[2]]),radius,tint,5,6)
 }
}
function coinSign(b){
 // A big neon coin: a dark enamel disc, two rings of tube and PLAY across it.
 const [x,y,z]=signCentre,ring=(r,n=48)=>Array.from({length:n+1},(_,i)=>{const a=Math.PI*2*i/n;return [x+r*Math.cos(a),y+r*Math.sin(a)]})
 const disc=ring(.50,40).slice(0,-1)
 b.face(disc.map(([u,v])=>[u,v,z]),[.118,.056,.102],3,1,null,[0,0,1])
 conduit(b,ring(.50).map(([u,v])=>[u,v,z-.035]),.042,[.105,.050,.090],3,8)
 for(const a of [.6,2.55,3.75,5.65]){const c=Math.cos(a),s=Math.sin(a);conduit(b,[[x+.47*c,y+.47*s,-1.80],[x+.47*c,y+.47*s,z-.04]],.016,iron,3,6)}
 conduit(b,ring(.44).map(([u,v])=>[u,v,z+.045]),.019,hot,5,7)
 conduit(b,ring(.365,40).map(([u,v])=>[u,v,z+.04]),.012,coral,5,6)
 for(let j=0;j<4;j++)neonLetter(b,'PLAY'[j],[x-.2975+j*.155,y-.10,z+.05],[1,0],.13,.20,hot,.0165)
 for(let j=0;j<3;j++)conduit(b,[[x-.09+j*.07,y-.235,z+.045],[x-.05+j*.07,y-.235,z+.045]],.010,coral,5)
}
function frieze(b) {
 box(b,[1.48,2.66,-1.744],[3.97,.64,.13],[.100,.076,.102],3)
 box(b,[1.48,2.998,-1.727],[4.03,.047,.20],bone,3)
 box(b,[1.48,2.335,-1.726],[4.04,.036,.19],bone,3)
 for(let i=0;i<6;i++)neonLetter(b,'REPLAY'[i],[.21+i*.425,2.491,-1.666],[1,0],.29,.304,i<2?hot:coral,.018)
 for(const dp of [0,.069]){
  conduit(b,[[-.37,2.605+dp,-1.665],[-.09,2.605+dp,-1.665]],.012,hot,5)
  conduit(b,[[2.92,2.605+dp,-1.665],[3.25,2.605+dp,-1.665]],.012,coral,5)
 }
}
export function streetlamp(b){
 const [x,y,z]=lampPosition
 conduit(b,[[x+.13,3.9,-1.82],[x+.10,4.70,-1.76],[x+.04,5.20,-1.58],[x,5.29,-1.29],[x,5.29,-.51],[x,5.23,z],[x,5.1,z]],.046,iron,3,9)
 conduit(b,[[x,4.47,-1.76],[x,5.21,-.78]],.023,iron,3,7)
 box(b,[x,4.35,-1.764],[.210,.63,.080],[.116,.115,.14],3)
 const a=[x,y+.15,z],levels=[[.10,.05],[.075,.12],[-.032,.245],[-.078,.267],[-.090,.22]]
 for(let j=1;j<levels.length;j++)for(let k=0;k<20;k++){
  const at=(row,idx)=>{const [v,r]=levels[row],t=idx*Math.PI/10;return [a[0]+r*Math.cos(t),a[1]+v,a[2]+r*.80*Math.sin(t)]}
  b.face([at(j-1,k),at(j-1,k+1),at(j,k+1),at(j,k)],j===3?[.32,.286,.22]:iron,3,1)
 }
 box(b,[x,y+.034,z],[.312,.061,.230],[1.,.67,.285],6)
}
function quarterPlaque(b){
 // A 25-cent enamel plaque hangs inside the right-hand pane.
 const x=3.08,y=1.53,z=-2.21
 box(b,[x,y,z],[.56,.31,.032],[.196,.137,.115],3)
 for(const xx of [x-.204,x+.204])conduit(b,[[xx,y+.155,z],[xx,y+.60,z]],.006,iron,3,5)
 for(let i=0;i<2;i++)neonLetter(b,'25'[i],[x-.173+.14*i,y-.073,z+.019],[1,0],.103,.153,[.553,.303,.132],.006)
 neonLetter(b,'C',[x+.12,y-.025,z+.019],[1,0],.058,.077,[.59,.35,.16],.004)
 conduit(b,[[x+.147,y-.049,z+.025],[x+.147,y+.079,z+.025]],.0036,[.62,.38,.20],5,4)
}
function cabinet(b,x,z,i){
 const hue=[cyan,coral,honey][i], shell=i===1?[.070,.058,.093]:[.051,.072,.096]
 const silhouette=[[0,-.30],[0,.34],[.78,.34],[.87,.41],[.96,.415],[1.025,.270],[1.027,.096],[1.53,-.102],[1.65,.252],[1.91,.252],[1.96,.185],[1.96,-.29]]
 const p=(sgn,y,depth)=>[x+sgn*.35,.17+y,z+depth]
 for(const s of [-1,1]){
  b.face(silhouette.map(([y,d])=>p(s,y,d)),i===1?[.27,.070,.143]:[.085,.17,.235],0,1,null,[s,0,0])
  conduit(b,silhouette.slice(1,-1).map(([y,d])=>p(s,y,d)),.016,hue.map(v=>v*.43),3,4)
 }
 for(let j=0;j<silhouette.length;j++){
  const [y0,d0]=silhouette[j],[y1,d1]=silhouette[(j+1)%silhouette.length]
  b.face([p(-1,y0,d0),p(1,y0,d0),p(1,y1,d1),p(-1,y1,d1)],shell,16,1)
 }
 // Glass on the CRT is tilted back into the cabinet, with a raised black bezel.
 const display=(w,y0,y1,d0,d1,color,kind)=>{
  b.face([[x-w,y0,z+d0],[x+w,y0,z+d0],[x+w,y1,z+d1],[x-w,y1,z+d1]],color,kind,1,[[0,0],[1,0],[1,1],[0,1]],[0,.22,1])
 }
 const bezelDepth=y=>.159+(y-1.276)*(-.150/.385)
 display(.308,1.225,1.713,bezelDepth(1.225)-.007,bezelDepth(1.713)-.007,[.021,.023,.035],16)
 display(.259,1.276,1.661,.159,.009,hue,8+i)
 const rim=(dx,yy,offset)=>[x+dx,yy,z+bezelDepth(yy)+offset]
 for(const sg of [-1,1]){
  b.face([rim(sg*.310,1.224,.007),rim(sg*.310,1.716,.007),rim(sg*.262,1.662,.002),rim(sg*.262,1.275,.002)],[.051,.055,.071],16,1,null,[sg*.74,.24,.62])
 }
 for(const [outside,inside] of [[1.224,1.275],[1.716,1.662]]){
  b.face([rim(-.31,outside,.007),rim(.31,outside,.007),rim(.262,inside,.002),rim(-.262,inside,.002)],[.060,.060,.071],16,1,null,[0,outside<inside?.72:-.58,.70])
 }
 for(const sx of [-1,1])for(const sy of [1.247,1.691])
  pebble(b,rim(sx*.288,sy,.010),[.008,.008,.004],[.217,.212,.201],3)
 display(.300,1.865,2.022,.26,.260,hue,11+i)
 for(const yy of [1.845,2.039])box(b,[x,yy,z+.268],[.67,.032,.041],[.139,.145,.172],3)
 // The enamel deck is pitched toward the player. Buttons and stick have machined collars.
 for(const xc of [-.204,-.190,.171,.187]){
  conduit(b,[[x+xc,1.130,z+.385],[x+xc-.073,1.183,z+.272]],.005,hue.map(v=>v*.45),3,4)
 }
 profile(b,[x-.133,1.127,z+.315],[[0,.059,.059],[.015,.056,.056],[.026,.041,.041]],[.119,.106,.117],3,0,16)
 conduit(b,[[x-.133,1.149,z+.315],[x-.143,1.233,z+.313]],.012,[.39,.41,.42],3,9)
 pebble(b,[x-.143,1.240,z+.313],[.038,.039,.038],i===1?[.79,.14,.18]:hue,3)
 for(let j=0;j<3;j++){
  const cx=x+.054+j*.065,cz=z+.336-(j%2)*.029,cy=1.135
  profile(b,[cx,cy,cz],[[0,.032,.032],[.009,.032,.032],[.011,.025,.025]],[.103,.104,.120],3,0,14)
  profile(b,[cx,cy+.008,cz],[[0,.024,.024],[.009,.024,.024],[.014,.019,.019],[.016,.003,.003]],j===1?honey:coral,3,0,14)
 }
 for(const dx of [-.31,.31])pebble(b,[x+dx,1.148,z+.328],[.008,.004,.008],[.37,.40,.36],3)
 box(b,[x,.73,z+.353],[.217,.29,.021],[.046,.043,.052],3)
 for(const s of [-1,1]){
  box(b,[x+s*.045,.787,z+.371],[.048,.075,.012],[.7,.12,.057],5)
  box(b,[x+s*.045,.793,z+.380],[.023,.013,.012],[.04,.02,.01],0)
 }
}
export function arcadeSigns(b){
 coinSign(b);frieze(b);streetlamp(b);quarterPlaque(b)
 for(let i=0;i<3;i++)cabinet(b,.28+i*1.03,-2.35,i)
}
