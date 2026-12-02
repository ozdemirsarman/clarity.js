import {box} from '../lantern/harbourShade.js'
import {conduit,iron} from './facadeSigns.js'

const metal=[.218,.242,.257], zinc=[.371,.359,.352], tar=[.140,.138,.152], casting=[.30,.287,.292]
function rim(b,x,y,z,w,d){
 box(b,[x,y,z+d/2],[w,.15,.18],casting,1)
 box(b,[x,y,z-d/2],[w,.15,.18],casting,1)
 for(const s of [-1,1])box(b,[x+s*w/2,y,z],[.15,.14,d],casting,1)
 for(const s of [-1,1]){
  box(b,[x,y+.108,z+s*d/2],[w+.22,.055,.255],zinc,3)
  box(b,[x+s*w/2,y+.104,z],[.25,.056,d+.15],zinc,3)
 }
}
function aerial(b,x,y,z,height=2.05){
 conduit(b,[[x,y,z],[x,y+height,z]],.027,iron,3,7)
 const h=y+height-.18
 conduit(b,[[x-.87,h,z],[x+.73,h+.08,z]],.019,metal,3)
 for(let j=0;j<8;j++){
  const sx=x-.67+j*.168,sy=h+.013+j*.008,zoff=.46-j*.024
  conduit(b,[[sx,sy,z-zoff],[sx,sy,z+zoff]],.010,metal,3,5)
 }
 for(const ox of [-.78,.78])conduit(b,[[x,y+.67,z],[x+ox,y+.01,z+.34]],.008,tar,3,4)
 conduit(b,[[x+.028,h-.051,z],[x+.064,y+.95,z-.07],[x+.11,y+.23,z-.11],[x+.28,y+.02,z-.15]],.010,tar,3,5)
}
function duct(b,x,y,z,w){
 box(b,[x,y+.058,z],[w+.13,.104,.82],tar,1)
 box(b,[x,y+.426,z],[w,.691,.72],metal,3)
 box(b,[x,y+.802,z],[w+.065,.072,.78],zinc,3)
 box(b,[x-.095*w,y+.445,z+.373],[w*.66,.444,.037],tar,3)
 for(let j=0;j<7;j++)box(b,[x-.095*w,y+.268+j*.058,z+.403],[w*.6,.022,.048],metal,3)
 box(b,[x+w*.366,y+.407,z+.374],[w*.20,.531,.031],casting,3)
}
function extraction(b,x,y,z,s){
 conduit(b,[[x,y,z],[x,y+s*.72,z],[x,y+s*.96,z+s*.06],[x,y+s*1.05,z+s*.19],[x,y+s*1.05,z+s*.34]],.097*s,metal,3,11)
 conduit(b,[[x,y+s*1.05,z+s*.329],[x,y+s*1.05,z+s*.359]],.114*s,zinc,3,11)
 box(b,[x,y+.04,z],[s*.33,.074,s*.32],tar,3)
}
export function roofline(b,upperWindow){
 for(const [x,w,lit] of [[-3.59,1.82,false],[-.18,1.9,true],[3.49,1.52,false]])upperWindow(b,x,8.05,-1.942,w,1.58,lit)
 // Slatted interiors and drain outlets break the long bands between the windows.
 for(const x of [-3.59,-.18,3.49])for(let k=0;k<7;k++){
  const width=x===3.49?1.42:1.67
  if(x===-.18&&k>3)continue
  box(b,[x,8.71-k*.145,-1.825],[width,.038,.029],[.22,.21,.228],3)
 }
 box(b,[.04,9.64,-1.94],[11.33,.081,.20],casting,1)
 box(b,[.04,9.76,-1.934],[11.35,.121,.25],[.286,.277,.285],1)
 for(let i=0;i<29;i++)box(b,[-5.35+i*.387,9.69,-1.861],[.114,.176,.133],casting,1)
 rim(b,.04,10.09,-4.08,11.28,4.25)
 box(b,[1.96,10.645,-4.26],[2.20,1.23,1.81],[.24,.224,.243],1)
 box(b,[1.95,11.293,-4.26],[2.35,.076,1.92],[.237,.229,.241],3)
 box(b,[1.83,10.60,-3.344],[.67,1.07,.07],[.148,.161,.173],3)
 box(b,[1.83,10.67,-3.287],[.44,.49,.032],[.103,.115,.123],3)
 for(let i=0;i<7;i++)box(b,[1.83,10.45+i*.067,-3.265],[.42,.019,.022],metal,3)
 aerial(b,-2.77,10.09,-3.02)
 duct(b,-.57,10.08,-2.66,1.45)
 extraction(b,-3.9,10.07,-3.69,.91)
 // Pipes on the back wall rise above the cap and carry utility wires into the roof.
 for(let i=0;i<2;i++){
  const xx=4.89+i*.20
  conduit(b,[[xx,6.5,-1.80],[xx,9.83,-1.80],[xx,10.24,-1.84],[xx,10.30,-2.13],[xx,10.12,-2.27]],.029,metal,3,7)
 }
 for(let i=0;i<3;i++)box(b,[4.99,7.17+i*1.03,-1.79],[.34,.055,.083],zinc,3)
 // The neighboring warehouse has a taller, stepped parapet and a brick spandrel.
 box(b,[12.15,8.07,-2.614],[11.10,3.05,.085],[.288,.230,.243],17)
 for(const [x,w] of [[7.76,1.15],[10.17,1.40],[12.6,1.41],[15.13,1.44],[17.0,.94]])upperWindow(b,x,8.30,-2.555,w,1.52,x===12.6)
 for(const x of [6.75,9.11,11.37,13.87,16.21,17.50])
  box(b,[x,8.81,-2.549],[.145,4.64,.14],[.318,.269,.279],1)
 box(b,[12.14,10.95,-2.583],[11.11,.165,.22],casting,1)
 rim(b,12.14,11.475,-5.04,11.12,4.9)
 duct(b,8.22,11.46,-3.26,1.77);duct(b,12.09,11.46,-4.83,2.07)
 extraction(b,7.32,11.47,-4.94,1.43)
 rim(b,-10.65,8.63,-4.77,8.55,5.51)
 extraction(b,-7.56,8.59,-3.66,1.22)
 for(const x of [-13.55,-11.46,-9.68,-7.74])upperWindow(b,x,7.11,-2.04,1.15,1.26)
}
