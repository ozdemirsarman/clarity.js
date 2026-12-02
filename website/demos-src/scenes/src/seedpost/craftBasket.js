import {TAU,add,mul,blend,random,mixPoint,tube,profile,pebble,box} from './craftSolid.js'

const dark=[.083,.050,.030],reeds=[.419,.245,.102],leather=[.214,.103,.048],brass=[.62,.346,.086],red=[.65,.064,.024]
const radius=t=>.272+.138*Math.sin(t*Math.PI*.48)+.012*Math.sin(Math.PI*t)
const section=(a,t,offset=0)=>[(radius(t)+offset)*Math.cos(a),-.228+t*.393,(radius(t)*.79+offset)*Math.sin(a)]

function weave(b){
 const rng=random(7110)
 const levels=Array.from({length:12},(_,i)=>{const t=i/11,r=radius(t)-.009;return [-.228+.393*t,r,r*.79]})
 profile(b,[0,0,0],levels,dark,0,0,64)
 profile(b,[0,0,0],[[-.24,.004,.003],[-.236,.238,.182],[-.22,.272,.209]],leather,0)
 profile(b,[0,0,0],[[.105,.367,.278],[.11,.001,.001]],[.246,.141,.075],1)
 const posts=36
 for(let j=0;j<posts;j++){
   const a=TAU*j/posts,pts=Array.from({length:10},(_,i)=>section(a+(i/9-.4)*.075,i/9,.002))
   tube(b,pts,pts.map(()=>.0095),blend(leather,reeds,.42+.53*rng()),1,5)
 }
 for(let j=0;j<14;j++){
   const t=(j+.56)/14.5,phase=(j&1)*Math.PI,c=blend([.122,.063,.030],[.417,.240,.092],.27+.62*rng())
   const pts=Array.from({length:posts*6+1},(_,i)=>{
     const a=TAU*i/(posts*6),p=section(a,t,.002+.012*Math.cos(a*posts*.5+phase))
     p[1]+=.003*Math.sin(a*3.2+j*.28);return p
   })
   tube(b,pts,pts.map(()=>.0117),c,1,5)
 }
 const rim=(phase)=>Array.from({length:253},(_,i)=>{const a=TAU*i/252,twist=phase+42*a;const p=section(a,1,.003+.009*Math.cos(twist));p[1]+=.009*Math.sin(twist);return p})
 for(const f of [0,TAU/3,2*TAU/3]){const pts=rim(f);tube(b,pts,pts.map(()=>.0105),blend(reeds,[.75,.55,.264],f/TAU),1,6)}
 for(let j=0;j<4;j++){
   const a=TAU*(j+.40)/4,rimPos=section(a,.94,.015),harness=[.022,.94,.003]
   tube(b,[rimPos,mixPoint(rimPos,harness,.55),harness],[.008,.0058,.0062],[.291,.208,.110],1,6)
   const buckle=section(a,.82,.011);tube(b,[buckle,rimPos],[.019,.019],brass,3,6)
 }
 // Wicker base has two protective leather runners and a ring under its keel.
 for(const z of [-.107,.107]){
   tube(b,[[-.245,-.20,z],[-.19,-.253,z],[.16,-.253,z],[.24,-.197,z]],[.014,.021,.021,.014],leather,1)
 }
 for(let j=0;j<7;j++)box(b,[(j-3)*.083,.11,0],[.079,.013,.32+.17*(1-Math.abs(j-3)/3)],[.327,.208,.115],1)
 const collar=Array.from({length:22},(_,i)=>[.026*Math.cos(i*TAU/21),.938,.026*Math.sin(i*TAU/21)])
 tube(b,collar,collar.map(()=>.007),brass,3)
}
function parcel(b,p,w,h,d,yaw){
 box(b,p,[w,h,d],[.701,.513,.286],1,yaw)
 const at=(x,y,z)=>add(p,[x*Math.cos(yaw)-z*Math.sin(yaw),y,x*Math.sin(yaw)+z*Math.cos(yaw)])
 for(const x of [-w*.27,w*.27]){
   const wrap=[at(x,-h*.5,d*.48),at(x,h*.52,d*.50),at(x,h*.52,-d*.50),at(x,-h*.5,-d*.5)]
   tube(b,wrap,wrap.map(()=>.0045),[.752,.61,.352],1,5)
 }
 box(b,at(.01,h*.52,0),[w*.42,.004,d*.44],[.81,.725,.521],0,yaw+.10)
 pebble(b,at(.017,h*.56,.005),[.013,.004,.012],red)
}

function courier(b){
 const fur=[.528,.399,.269],cream=[.77,.67,.495],ink=[.027,.029,.029],moss=[.110,.240,.189]
 // The hare leans towards the bow and rests a paw on the rim.
 profile(b,[-.052,.088,.055],[[0,.070,.066],[.046,.097,.083],[.139,.105,.074,.019,0],[.208,.076,.064,.060,0],[.240,.035,.039,.070,0]],moss,0,.1,20)
 const H=[.020,.431,.063]
 pebble(b,H,[.105,.108,.093],fur,0)
 pebble(b,add(H,[.056,-.022,.042]),[.083,.063,.069],cream)
 pebble(b,add(H,[.126,-.001,.088]),[.019,.013,.018],ink,3)
 for(const s of [-1,1]){
   // Whiskers emerge from the pale muzzle and curve around the nose.
   for(let j=0;j<3;j++){
     const start=add(H,[.090-j*.006,-.021-j*.005,.051+s*.044])
     const pts=[start,add(start,[.030,.003,s*.036]),add(start,[.047+.014*j,.012-j*.009,s*(.069+.012*j)])]
     tube(b,pts,[.0014,.0010,.0004],[.394,.288,.180],0,4)
   }
   const p=add(H,[-.039,0,s*.044]),bend=s<0?-.086:.015
   profile(b,p,[[.067,.025,.019],[.131,.038,.025,-.015,s*.008],[.2,.034,.024,bend*.59,s*.021],[.256,.019,.014,bend*.89,s*.026],[.273,.002,.002,bend,s*.029]],fur,0,.07,16)
   profile(b,add(p,[.017,0,.008]),[[.101,.009,.012],[.15,.014,.014,-.02,s*.009],[.209,.012,.014,bend*.66,s*.02],[.252,.002,.003,bend*.9,s*.025]],[.543,.299,.213],0,0,12)
 }
 // A leather flight helmet, goggle rims, eye highlights and a stitched scarf.
 profile(b,add(H,[-.014,.010,-.008]),[[.025,.114,.103],[.047,.11,.095],[.082,.093,.078],[.110,.05,.042],[.117,.002,.002]],leather,1)
 for(const f of [[.054,.008,.083],[.099,.008,-.018]]){
   const eye=add(H,f);pebble(b,eye,[.034,.033,.017],brass,3,-.70)
   pebble(b,add(eye,[.006,.001,.005]),[.025,.026,.016],[.041,.076,.081],3,-.70)
   pebble(b,add(eye,[.011,.009,.018]),[.006,.005,.004],[1.12,1.05,.855],3)
 }
 for(const s of [-1,1]){
   const flap=add(H,[-.031,-.017,.071*s])
   pebble(b,flap,[.062,.068,.036],leather,1,-.18)
   pebble(b,add(flap,[-.006,.005,.029*s]),[.032,.040,.012],[.321,.182,.076],1)
 }
 const hem=[[-.079,.190,.107],[-.047,.208,.134],[.005,.263,.140],[.052,.318,.100]]
 tube(b,hem,[.010,.012,.012,.009],leather,1)
 for(let j=0;j<3;j++)pebble(b,[.045-.014*j,.278-.039*j,.127],[.009,.009,.006],brass,3)
 for(const s of [-1,1])pebble(b,[.040,.125,.035+s*.052],[.068,.034,.036],[.153,.091,.052],1)
 const visorPoints=Array.from({length:11},(_,j)=>{
   const a=(-.22+j*.12)*Math.PI;return add(H,[.113*Math.cos(a),.041-.007*Math.sin(a*1.5),.104*Math.sin(a)])
 })
 tube(b,visorPoints,visorPoints.map(()=>.005),[.328,.195,.104],1,5)
 const far=[[-.003,.292,-.015],[.080,.244,.004],[.132,.254,.049]]
 tube(b,far,[.039,.031,.024],moss,0,9);pebble(b,far[2],[.028,.025,.024],fur)
 const sleeve=[[-.060,.303,.087],[-.003,.244,.139],[.092,.221,.174]]
 tube(b,sleeve,[.041,.035,.030],moss,0,9);pebble(b,[.107,.214,.180],[.039,.026,.028],fur)
 tube(b,[[.075,.225,.168],[.088,.222,.171]],[.031,.031],[.077,.145,.116],0,10)
 const chart=[ [.081,.208,.195],[.141,.183,.240],[.195,.231,.219],[.136,.264,.176] ]
 b.face(chart,[.662,.550,.324],0,1)
 b.face([chart[1],chart[2],[.211,.237,.240],[.157,.180,.262]],[.785,.656,.419],0,1)
 tube(b,[[.112,.224,.194],[.126,.228,.200],[.120,.221,.213],[.145,.212,.226]],[.0016,.0014,.0014,.0016],[.230,.366,.258],0,4)
 tube(b,[[.019,.354,.056],[.005,.327,.054]],[.070,.077],red,0,20)
 pebble(b,[-.041,.344,.094],[.039,.031,.026],red,0)
 for(let k=0;k<2;k++){
   let previous
   const length=k?.36:.61, across=8
   for(let j=0;j<=36;j++){
     const t=j/36,root=1-Math.exp(-9*t),flutter=t*root
     const x=-.041-length*t
     const y=.342+(k?-.035:.084)*root+.038*flutter*Math.sin(5.7*t+.86*k)
     const z=.090+(.062+.024*k)*root+.028*flutter*Math.sin(4.6*t+.30*k)
     const tip=Math.min(1,(1-t)/.24),taper=.045+.955*tip*tip*(3-2*tip)
     const width=(.017+.025*root)*(k?.70:1)*taper
     const twist=.43+.47*Math.sin(4.0*t+.30*k),cy=Math.cos(twist),cz=Math.sin(twist),row=[]
     for(let i=0;i<=across;i++){
       const u=i/across*2-1,fold=.32*width*(1-u*u)
       const cloth=blend([.48,.032,.018],[.84,.115,.043],.45+.30*u+.17*(1-u*u))
       row.push(b.vertex([x,y+u*width*cy-fold*cz,z+u*width*cz+fold*cy],[.12,-cz+.25*u,cy+.16*u],cloth,5,t,u,k))
       if(j&&i)b.index.push(previous[i-1],row[i-1],row[i],previous[i-1],row[i],previous[i])
     }
     previous=row
   }
 }
}

function mailbag(b){
 // The station's sealed dispatch sits in an ochre leather pocket outside the bow.
 const x=.028,z=.342,leatherFace=[.284,.118,.039],vellum=[.75,.640,.425]
 const at=(x0,y,z0=0)=>[x+x0,y,z+z0-.129*x0*x0]
 for(const dx of [-.086,.086]){
   tube(b,[at(dx,.159,-.011),at(dx,.134,.005),at(dx,.035,.016)],[.013,.014,.014],leather,1,6)
   box(b,at(dx,.120,.012),[.031,.022,.009],brass,3)
 }
 box(b,at(0,-.006,.004),[.235,.135,.035],leatherFace,1)
 const mail=[at(-.091,.019,.027),at(.094,.026,.027),at(.089,.113,.027),at(-.095,.106,.027)]
 b.face(mail,vellum,0,1);b.face([mail[3],mail[2],at(-.002,.053,.030)],mul(vellum,1.07),0,1)
 for(const v of [mail[2],mail[3]])tube(b,[v,at(-.002,.053,.031)],[.0022,.0020],[.399,.282,.155],1,4)
 pebble(b,at(-.002,.058,.036),[.016,.014,.007],[.53,.052,.025],3)
 for(const sx of [-1,1])for(let j=0;j<6;j++){
   const y=-.056+.015*j; tube(b,[at(sx*.101,y,.027),at(sx*.101,y+.006,.028)],[.0017,.0017],[.653,.451,.231],1,4)
 }
}

function lantern(b){
 const x=.346,z=.181
 tube(b,[[x-.037,.116,z-.035],[x,.234,z],[x,.302,z]], [.010,.009,.008],brass,3)
 const o=[x,.284,z]
 profile(b,o,[[-.026,.027,.025],[-.005,.038,.036],[.008,.042,.039],[.02,.041,.039]],leather,1)
 profile(b,o,[[.017,.031,.030],[.036,.039,.037],[.081,.030,.029],[.093,.025,.025]],[1.32,.48,.096],4,0,12)
 profile(b,o,[[.086,.029,.027],[.099,.043,.041],[.107,.038,.036],[.119,.016,.015],[.128,.012,.011]],brass,3,0,12)
 for(let i=0;i<4;i++){
   const a=TAU*i/4,pts=[[.031,.012],[.037,.054],[.029,.094]].map(([r,y])=>add(o,[r*Math.cos(a),y,r*Math.sin(a)]))
   tube(b,pts,[.0035,.0035,.0035],brass,3,5)
 }
}
export function buildBasket(b){
 weave(b);parcel(b,[-.216,.155,-.012],.20,.077,.162,-.36);parcel(b,[-.187,.212,-.051],.154,.051,.122,-.22)
 const first=b.pos.length
 courier(b)
 const angle=.65,cs=Math.cos(angle),sn=Math.sin(angle)
 for(let j=first;j<b.pos.length;j+=3){
   const x=b.pos[j],z=b.pos[j+2],nx=b.nor[j],nz=b.nor[j+2]
   b.pos[j]=x*cs-z*sn;b.pos[j+2]=x*sn+z*cs;b.nor[j]=nx*cs-nz*sn;b.nor[j+2]=nx*sn+nz*cs
 }
 lantern(b);mailbag(b)
}
