import {TAU,add,mul,blend,unit,box,tube,pebble,profile} from '../seedpost/craftSolid.js'
import {paint as p,surface as s,rod,toroid} from './tugHull.js'

function roundCorner(width,height,r){
  const points=[]
  for(let j=0;j<4;j++){
    const cx=[1,-1,-1,1][j]*(width*.5-r),cy=[1,1,-1,-1][j]*(height*.5-r)
    for(let k=0;k<=5;k++){
      const a=(j+k/5)*TAU*.25
      points.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])
    }
  }
  return points
}
function outline(b,z0,levels){
  let previous
  for(const [y,w,d,r,col,kind=0,offset=0] of levels){
    const row=roundCorner(w,d,r).map(([x,z])=>[x,y,z0+z+offset])
    if(previous)for(let j=0;j<row.length;j++){
      const k=(j+1)%row.length
      b.face([previous[j],row[j],row[k],previous[k]],col,kind,1)
    }
    previous=row
  }
  const last=levels.at(-1)
  b.face([...previous].reverse(),last[4],last[5]??0,1,null,[0,1,0])
}
function panel(b,anchor,horiz,normal,width,height,r,depths,glass){
  let previous
  for(const [dw,dh,radius,d,col,kind=0] of depths){
    const pts=roundCorner(width+dw,height+dh,r+radius).map(([x,y])=>add(anchor,add(mul(horiz,x),add([0,y,0],mul(normal,d)))))
    const natural=pts.map(pt=>[pt[0]*horiz[0]+pt[2]*horiz[2],pt[1]])
    if(previous)for(let j=0;j<pts.length;j++){
      const k=(j+1)%pts.length
      b.face([previous[j],pts[j],pts[k],previous[k]],col,kind,1)
    }
    if(!glass || kind===s.glass)(glass||b).face(pts,col,kind,1,natural,normal)
    previous=pts
  }
}
const darkSeal=[.088,.126,.116],amber=[.78,.341,.055]
function pane(b,glass,at,horiz,normal,w,h){
  panel(b,at,horiz,normal,w,h,.071,[[.012,.012,.006,.0,amber],[-.005,-.005,-.002,.012,p.gold,2],[-.029,-.029,-.008,.017,darkSeal],[-.041,-.041,-.014,.020,p.glass,s.glass]],glass)
}
function bridge(b,glass){
  const z=.155
  outline(b,z,[[.352,.903,.996,.109,p.ink],[.387,.933,1.014,.119,p.ink],[.411,.923,1.004,.114,p.marigold],
    [.48,.919,1.000,.115,p.orange],[.528,.909,.993,.116,p.marigold],[1.078,.859,.960,.122,p.orange,9],[1.124,.861,.964,.118,p.marigold]])
  // The side panes share the slight tumblehome of the pilothouse.
  for(const side of [-1,1]){
    // Timber cabin boards are scored just below the coaming, clear of glazing.
    for(const yy of [.562,.584])rod(b,[[side*.454,yy,-.180],[side*.454,yy,.501]],.0028,[.556,.261,.066],s.wood,5)
    const n=[side,0,0],h=[0,0,-side]
    for(const zz of [.001,.355])pane(b,glass,[side*.449,.817,zz],h,n,.290,.377)
    panel(b,[side*.443,.542,-.137],h,n,.186,.194,.012,[[0,0,0,.010,p.gold,2],[-.016,-.016,0,.014,p.brass]])
    for(let y=.496;y<=.597;y+=.020)rod(b,[[side*.461,y,-.202],[side*.461,y,-.071]],.005,p.dark,0,5)
    rod(b,[[side*.44,.543,.343],[side*.466,.54,.343],[side*.466,.548,.41],[side*.44,.549,.41]],.008,p.brass,2)
    // Starboard green; port red.
    const nav=[side*.468,1.080,.211]
    pebble(b,nav,[.037,.023,.053],side>0?[.13,.82,.35]:[1.02,.029,.014],6)
    box(b,[side*.449,1.108,.211],[.082,.018,.12],p.ink,2)
  }
  for(const sign of [-1,1])pane(b,glass,[sign*.194,.815,.646],[1,0,0],[0,0,1],.343,.379)
  for(const sign of [-1,1]){
    const x=.19*sign
    rod(b,[[x-.096,.678,.669],[x+.036,.819,.670]],.0055,p.dark,2,5)
    rod(b,[[x-.003,.776,.673],[x+.082,.869,.674]],.0055,p.ink,2,5)
  }
  // A recessed, paneled companionway and a round brass port open to the working deck.
  panel(b,[.121,.716,-.340],[1,0,0],[0,0,-1],.283,.543,.026,[[0,0,0,.003,p.dark],[-.028,-.020,-.008,.012,p.teak,1]])
  pane(b,null,[.118,.822,-.357],[1,0,0],[0,0,-1],.225,.235)
  rod(b,[[.218,.694,-.354],[.218,.694,-.381],[.180,.695,-.381]],.008,p.gold,2)
  const port=[-.225,.808,-.349]
  pebble(b,port,[.107,.107,.02],p.glass,s.glass)
  toroid(b,add(port,[0,0,-.015]),[0,0,-1],.10,.017,p.brass,2,32,8)
  // Charcoal roof has a shadow line under the lip, a rounded raised coaming and a pale rail.
  outline(b,z,[[1.099,.957,1.075,.148,p.dark],[1.124,1.069,1.194,.168,p.ink],
    [1.183,1.064,1.190,.168,p.dark],[1.202,1.039,1.170,.159,p.ink],[1.214,.986,1.121,.146,p.ink]])
  const ring=roundCorner(.973,1.095,.132),rail=ring.map(([x,v])=>[x,1.278,z+v])
  rod(b,[...rail,rail[0]],.0098,p.cream,2,7)
  for(let k=0;k<ring.length;k+=3){const [x,v]=ring[k];rod(b,[[x,1.208,z+v],[x,1.279,z+v]],.009,p.steel,2,6)}
}
function chimney(b){
  const body=[-.096,1.214,-.072]
  profile(b,body,[[0,.166,.160],[.019,.172,.169],[.033,.149,.146],[.070,.139,.137],[.082,.128,.125]],p.ink,2)
  profile(b,body,[[.08,.127,.124],[.112,.123,.119],[.537,.109,.109,0,-.046]],p.dark,2)
  profile(b,body,[[.356,.118,.116,0,-.030],[.368,.120,.118,0,-.031],[.414,.115,.113,0,-.034],[.419,.112,.109,0,-.035]],p.marigold)
  profile(b,body,[[.426,.115,.112,0,-.035],[.437,.115,.111,0,-.036]],p.cream)
  profile(b,body,[[.504,.113,.110,0,-.044],[.526,.131,.124,0,-.044],[.597,.136,.130,0,-.052],[.614,.128,.124,0,-.054],[.615,.096,.093,0,-.054]],p.ink,2)
  profile(b,body,[[.558,.094,.091,0,-.05],[.61,.096,.093,0,-.054]],p.dark)
  pebble(b,add(body,[0,.552,-.050]),[.096,.005,.092],[.011,.016,.014])
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    pebble(b,[body[0]+.151*Math.cos(a),1.240,body[2]+.146*Math.sin(a)],[.009,.007,.009],p.brass,2)
  }
  // A recurved copper steam pipe and a brass whistle stand next to the funnel.
  rod(b,[[.068,1.217,-.215],[.071,1.399,-.214],[.108,1.429,-.211],[.108,1.570,-.211]],.018,p.brass,2)
  profile(b,[.108,1.53,-.211],[[0,.022,.022],[.024,.031,.031],[.078,.031,.031],[.093,.023,.023],[.097,.005,.005]],p.gold,2,0,14)
  const mast=[.133,1.216,.296]
  tube(b,[mast,add(mast,[0,.529,-.025]),add(mast,[0,.712,-.040])],[.016,.011,.007],p.ivory,2)
  pebble(b,add(mast,[0,.715,-.040]),[.019,.019,.019],p.gold,2)
  rod(b,[[-.067,1.630,.276],[.320,1.634,.276]],.009,p.brass,2)
  for(const x of [-.39,.40])rod(b,[[x,1.270,.528],[.132,1.806,.259]],.0038,p.cord,s.rope,5)
  const rows=[]
  for(let j=0;j<=18;j++){
    const t=j/18,row=[]
    for(let k=0;k<=6;k++){
      const v=k/6,x=.132-.094*t+.053*t*Math.sin(t*7),z=.258-.425*t,y=1.909-.036*t-(.141-.023*t)*v
      const edge=Math.abs(v-.50)
      const stripe=edge<.20?p.ivory:p.orange
      row.push(b.vertex([x,y,z],[1,.08,.12],stripe,s.cloth,t,v,0))
    }
    rows.push(row)
    if(j)for(let k=1;k<row.length;k++)b.index.push(rows[j-1][k-1],row[k-1],row[k],rows[j-1][k-1],row[k],rows[j-1][k])
  }
  const spot=[0,1.263,.683]
  for(const x of [-.102,.102])rod(b,[[x,1.218,.603],[x,1.299,.659]],.015,p.brass,2)
  tube(b,[add(spot,[0,.038,-.04]),add(spot,[0,.046,.005]),add(spot,[0,.050,.062])],[.052,.078,.079],p.cream,2,24)
  const face=add(spot,[0,.050,.065])
  pebble(b,face,[.070,.070,.011],p.glow,6)
  toroid(b,face,[0,0,1],.074,.005,p.brass,2,24,5)
}
function capstan(b){
  // An actual central towing bitt and a hand-wound line drum, aft of the engine hatch.
  const post=[0,.410,-1.36]
  profile(b,post,[[0,.114,.094],[.014,.126,.105],[.023,.113,.096],[.046,.067,.062],[.126,.063,.058],[.137,.092,.085],[.158,.093,.085],[.167,.077,.072],[.168,.002,.002]],p.ink,2,0,20)
  toroid(b,add(post,[0,.067,0]),[0,1,0],.072,.012,p.cord,5,20,6)
  const y=.565,z=-.902
  for(const x of [-.182,.182]){
    box(b,[x,.463,z],[.092,.191,.207],p.ink,2)
    box(b,[x,.383,z],[.147,.015,.293],p.steel,2)
    toroid(b,[x,y,z],[1,0,0],.099,.017,p.brass,2,24,6)
  }
  tube(b,[[-.199,y,z],[.198,y,z]],[.070,.070],p.brass,2,16)
  const coils=Array.from({length:176},(_,j)=>{const t=j/175,a=t*TAU*10;return [-.145+.29*t,y+.085*Math.cos(a),z+.085*Math.sin(a)]})
  rod(b,coils,.016,p.cord,s.rope,6)
  rod(b,[[.206,y,z],[.248,y,z],[.248,y+.096,z+.024],[.303,y+.096,z+.024]],.012,p.gold,2)
  rod(b,[[.143,y,z-.083],[.102,.482,-1.045],[.078,.435,-1.17],[.037,.477,-1.28]],.013,p.cord,5)
  for(const side of [-1,1]){
    const x=.382*side
    box(b,[x,.40,-.935],[.081,.020,.160],p.steel,2)
    rod(b,[[x,.408,-.935],[x,.46,-.935]],.022,p.dark,2)
    rod(b,[[x,.465,-1.014],[x,.473,-.935],[x,.464,-.851]],.017,p.ink,2)
  }
  outline(b,-.518,[[.354,.62,.247,.045,p.dark],[.384,.608,.239,.045,p.marigold],[.403,.606,.237,.044,p.teak,1]])
  for(let j=0;j<8;j++)rod(b,[[-.243+j*.070,.407,-.608],[-.243+j*.070,.407,-.433]],.005,p.vein,0,5)
}
function foredeck(b){
  const reel=[.18,.482,1.028]
  profile(b,reel,[[-.085,.074,.074],[-.076,.096,.096],[-.061,.068,.068],[.063,.060,.060],[.073,.095,.095],[.086,.091,.091],[.090,.006,.006]],p.ink,2,0,19)
  for(let j=0;j<4;j++)toroid(b,add(reel,[0,-.051+j*.027,0]),[0,1,0],.064,.015,p.cord,s.rope,22,6)
  for(const side of [-1,1]){
    const pole=[.315*side,.444,.963]
    rod(b,[pole,add(pole,[0,.193,0])],.014,p.steel,2)
    rod(b,[[side*.421,.560,.756],[side*.383,.671,.826],[side*.312,.645,.971],[side*.214,.620,1.138],[side*.105,.624,1.298]],.012,p.ivory,2,7)
    rod(b,[[side*.111,.487,1.289],[side*.111,.624,1.289]],.013,p.steel,2,6)
  }
  const x=-.202,y=.493,z=.842
  toroid(b,[x,y,z],[0,.925,.38],.094,.033,[.885,.177,.073],0,36,9)
  for(let j=0;j<4;j++){
    const a=j*TAU/4+.36,r=.095
    const pts=Array.from({length:5},(_,k)=>{const q=a+(k-2)*.068;return [x+r*Math.cos(q),y-r*.38*Math.sin(q),z+r*.925*Math.sin(q)]})
    rod(b,pts,.034,p.cream,0,9)
  }
  // Bow hawse and compact fisherman-pattern anchor.
  const c=[0,.287,1.509]
  toroid(b,add(c,[0,.019,0]),[0,.018,1],.039,.010,p.brass,2,21,7)
  rod(b,[[0,.299,1.52],[.012,.222,1.529],[.026,.058,1.47]],.013,p.ink,2)
  rod(b,[[-.042,.238,1.526],[.075,.233,1.523]],.013,p.ink,2)
  rod(b,[[-.117,.125,1.448],[-.074,.076,1.469],[.024,.053,1.473],[.105,.098,1.445],[.131,.151,1.432]],.013,p.ink,2)
}
export function buildDeck(b,glass){bridge(b,glass);wheelhouseInterior(b);chimney(b);capstan(b);foredeck(b)}

function wheelhouseInterior(b){
  const inside=10,timber=[.28,.135,.055],blue=[.079,.171,.182],skin=[.685,.359,.179],linen=[.85,.788,.553]
  // A warm ceiling behind clear glass prevents the roof from reading as an open box.
  box(b,[0,1.079,.153],[.838,.024,.909],[.279,.166,.079],inside)
  box(b,[0,.490,.156],[.838,.020,.914],timber,inside)
  box(b,[.396,.605,.003],[.031,.23,.507],[.204,.142,.063],inside)
  box(b,[.389,.704,-.002],[.045,.030,.523],p.gold,inside)
  // Padded passenger bench, framed signal chart and a small brass clock on the back bulkhead.
  box(b,[.205,.580,-.155],[.308,.065,.178],blue,inside)
  box(b,[.205,.657,-.215],[.311,.147,.049],blue,inside)
  box(b,[.192,.871,-.292],[.278,.217,.019],timber,inside)
  box(b,[.192,.871,-.280],[.251,.194,.009],linen,inside)
  rod(b,[[.091,.815,-.272],[.137,.841,-.272],[.152,.866,-.272],[.210,.854,-.272],[.227,.887,-.272],[.292,.910,-.272]],.004,[.175,.323,.269],inside,5)
  toroid(b,[-.180,.966,-.280],[0,0,1],.048,.007,p.gold,inside,24,6)
  pebble(b,[-.180,.966,-.283],[.046,.046,.009],linen,inside)
  rod(b,[[-.180,.990,-.270],[-.180,.966,-.269],[-.157,.962,-.269]],.0035,p.ink,inside,5)
  // The gimballed cabin lamp has its own glass chimney and brass saucer.
  const lamp=[.217,.850,.206]
  rod(b,[add(lamp,[0,.128,0]),add(lamp,[0,.223,0])],.0055,p.brass,inside,6)
  profile(b,lamp,[[0,.037,.037],[.007,.043,.043],[.015,.031,.031]],p.brass,inside,0,18)
  profile(b,lamp,[[.011,.022,.022],[.032,.028,.028],[.060,.023,.023],[.081,.012,.012]],[1.41,.676,.168],6,0,18)
  profile(b,lamp,[[.069,.013,.013],[.079,.066,.066],[.094,.073,.073],[.108,.031,.031],[.124,.015,.015],[.127,.001,.001]],blue,inside,0,20)
  // A boat pilot can be seen through both front panes or in profile from the working side.
  const pilotStart=b.pos.length,cx=-.209,cz=.144
  profile(b,[cx,.529,cz],[[0,.052,.041],[.067,.077,.063],[.138,.100,.067],[.230,.103,.067,0,.005],[.246,.083,.063],[.274,.046,.042]],blue,inside,0,18)
  for(const y of [.640,.662,.684]){
    const r=.097+(y-.64)*.14
    profile(b,[cx,y,cz],[[0,r,.067],[.007,r,.068]],linen,inside,0,18)
  }
  const head=[cx,.857,cz+.013]
  pebble(b,head,[.076,.091,.069],skin,inside)
  pebble(b,add(head,[0,-.022,.045]),[.062,.058,.034],[.50,.387,.260],inside)
  for(const side of [-1,1]){
    pebble(b,add(head,[.073*side,-.001,0]),[.012,.025,.017],skin,inside)
    pebble(b,add(head,[side*.032,.01,.059]),[.008,.009,.008],p.dark,inside)
    rod(b,[add(head,[side*.020,.027,.060]),add(head,[side*.048,.029,.053])],.005,[.201,.130,.082],inside,5)
  }
  pebble(b,add(head,[0,-.004,.072]),[.022,.023,.020],skin,inside)
  profile(b,head,[[.046,.069,.068],[.057,.083,.075],[.089,.084,.074,0,-.005],[.108,.063,.060,0,-.010],[.115,.008,.008]],linen,inside,0,20)
  profile(b,head,[[.045,.077,.071],[.055,.079,.074]],blue,inside,0,20)
  pebble(b,add(head,[0,.047,.064]),[.069,.008,.039],p.ink,inside)
  pebble(b,add(head,[0,.064,.073]),[.011,.012,.003],p.gold,inside)
  profile(b,[cx,.784,cz],[[0,.049,.041],[.013,.052,.044],[.026,.046,.040]],[.65,.070,.037],inside,0,16)
  for(const side of [-1,1]){
    const hand=[cx+side*.068,.712,cz+.167]
    const arm=[[cx+side*.085,.75,cz+.007],[cx+side*.122,.680,cz+.084],hand]
    tube(b,arm,[.028,.026,.019],blue,inside,12);pebble(b,hand,[.023,.019,.021],skin,inside)
  }
  for(let i=pilotStart+1;i<b.pos.length;i+=3)b.pos[i]-=.032
  box(b,[.016,.539,.488],[.637,.092,.170],[.305,.171,.083],inside)
  const hub=[cx,.703,.426],axis=unit([0,.23,-.97]),R=.106
  rod(b,[[cx,.576,.532],hub],.016,p.brass,inside)
  toroid(b,hub,axis,R,.011,timber,inside,28,7)
  for(let i=0;i<6;i++){
    const a=TAU*i/6,edge=add(hub,[R*Math.cos(a),R*.974*Math.sin(a),R*.23*Math.sin(a)])
    rod(b,[hub,edge],.0055,p.brass,inside,5)
  }
  pebble(b,hub,[.019,.019,.015],p.gold,inside)
  box(b,[.159,.608,.480],[.153,.033,.12],p.ink,inside)
  for(let i=0;i<2;i++)pebble(b,[.121+i*.066,.628,.488],[.023,.008,.027],linen,inside)
  rod(b,[[.259,.586,.495],[.278,.665,.477]],.007,p.brass,inside)
  pebble(b,[.279,.665,.477],[.012,.013,.012],p.orange,inside)
}
