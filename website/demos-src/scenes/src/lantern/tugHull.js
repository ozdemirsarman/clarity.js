// Little Lantern's hull is lofted from a keel, flared frames and a raised bow.
import {TAU,add,mul,unit,cross,delta,blend,box,tube} from '../seedpost/craftSolid.js'

export const surface = {enamel:0, wood:1, metal:2, rubber:3, glass:4, rope:5, lamp:6, cloth:7, shade:8}
export const paint = {
  vermilion:[.69,.092,.050], oxblood:[.31,.042,.032], ivory:[.924,.775,.505],
  marigold:[.91,.41,.061], orange:[.84,.231,.025], gold:[.76,.533,.212], brass:[.56,.33,.094],
  cream:[.934,.836,.616], ink:[.052,.091,.094], dark:[.036,.049,.050], steel:[.272,.350,.339],
  tire:[.048,.056,.054], teak:[.43,.238,.100], vein:[.218,.111,.040], cord:[.512,.336,.167],
  glass:[.028,.348,.326], glow:[1.08,.823,.406], white:[.956,.923,.742]
}

export function rod(batch,points,radius,color,kind=0,count=8){
  tube(batch,points,points.map(()=>radius),color,kind,count)
}
export function toroid(batch,anchor,normal,radius,wall,color,kind=0,segments=32,sides=8){
  const [x,y,z]=normal
  const u=unit(cross(normal,Math.abs(y)>.85?[1,0,0]:[0,1,0])),v=cross(normal,u)
  const rows=[]
  for(let j=0;j<segments;j++){
    const a=TAU*j/segments,radial=add(mul(u,Math.cos(a)),mul(v,Math.sin(a))),row=[]
    for(let k=0;k<sides;k++){
      const b=TAU*k/sides,n=add(mul(radial,Math.cos(b)),mul([x,y,z],Math.sin(b)))
      row.push(batch.vertex(add(anchor,add(mul(radial,radius),mul(n,wall))),n,color,kind,1,j/segments,k/sides))
    }
    rows.push(row)
  }
  for(let j=0;j<segments;j++)for(let i=0;i<sides;i++){
    const a=rows[j],b=rows[(j+1)%segments],k=(i+1)%sides
    batch.index.push(a[i],a[k],b[k],a[i],b[k],b[i])
  }
}
function breadth(u){return Math.pow(Math.max(0,1-u*u),u<0?.39:.70)*(1-.14*u)}
function sheer(u){return .07*u*u+.086*Math.max(0,u)**4}
function hullPoint(a,y,beam,length){
  const u=Math.cos(a),sgn=Math.sign(Math.sin(a))
  return [sgn*breadth(u)*beam,y+sheer(u),u*length + Math.min(0,y)*(.36*Math.max(0,u)**3-.18*Math.max(0,-u)**2)]
}
function hullBand(b,lo,hi,col,kind=surface.enamel){
  const N=88,ring=[]
  for(let row=0;row<2;row++){
    const list=row===0?lo:hi,ids=[]
    for(let j=0;j<N;j++){
      const a=j*TAU/N,p=hullPoint(a,...list)
      const along=delta(hullPoint(a+.001,...list),hullPoint(a-.001,...list)),up=delta(hullPoint(a,...hi),hullPoint(a,...lo))
      const n=unit(cross(along,up))
      ids.push(b.vertex(p,n,col,kind,1,j/N,row))
    }
    ring.push(ids)
  }
  for(let j=0;j<N;j++){const k=(j+1)%N;b.index.push(ring[0][j],ring[0][k],ring[1][k],ring[0][j],ring[1][k],ring[1][j])}
}
function hullRails(b){
  const p=paint
  const bands=[
    [[-.42,.115,1.06],p.oxblood], [[-.34,.357,1.23],p.oxblood], [[-.19,.491,1.36],p.vermilion],
    [[.069,.612,1.465],p.vermilion], [[.093,.62,1.472],p.cream], [[.113,.625,1.479],p.oxblood],
    [[.190,.647,1.495],p.vermilion], [[.222,.658,1.504],p.gold], [[.347,.674,1.510],p.ivory],
    [[.373,.684,1.518],p.marigold], [[.385,.699,1.526],p.orange], [[.425,.699,1.527],p.orange],
    [[.444,.684,1.518],p.marigold], [[.448,.646,1.484],p.marigold], [[.424,.632,1.466],p.brass],
    [[.332,.610,1.447],p.ivory]
  ]
  for(let i=1;i<bands.length;i++)hullBand(b,bands[i-1][0],bands[i][0],bands[i][1])
  const rng=i=>.5+.5*Math.cos(54.7*i)
  for(let i=0;i<64;i++){
    const u0=-1+2*i/64,u1=-1+2*(i+1)/64
    const pts=[[-1,u0],[-1,u1],[1,u1],[1,u0]].map(([sign,u])=>[sign*.638*breadth(u),.353+sheer(u),u*1.47])
    b.face(pts,blend(p.teak,[.526,.320,.150],.64*rng(i)),surface.wood,1,null,[0,1,0])
    if(i%2===0 && Math.abs(u0)<.99){
      const w=.633*breadth(u0)
      b.face([[-w,.354+sheer(u0),u0*1.47],[-w,.354+sheer(u0),u0*1.47+.003],[w,.354+sheer(u0),u0*1.47+.003],[w,.354+sheer(u0),u0*1.47]],p.vein,0,1,null,[0,1,0])
    }
  }
}
function fenders(b) {
  const p=paint
  for(const sign of [-1,1])for(const z of [-1.012,-.53,.67,.99]){
    const u=z/1.526,x=sign*breadth(u)*.696
    const centre=[x+sign*.018,.165+sheer(u),z],normal=unit([sign,.018,.55*u]),radius=.116+(z>.8?.008:0)
    toroid(b,centre,normal,radius,.059,p.tire,surface.rubber)
    for(const axial of [.043,.057])toroid(b,add(centre,mul(normal,axial)),normal,radius+.017,.0065,[.063,.072,.067],3,32,6)
    toroid(b,add(centre,mul(normal,.032)),normal,radius-.043,.005,p.ink,3,24,5)
    for(const dz of [-.042,.042]){
      const loop=[[x-sign*.049,.437+sheer(u),z+dz*1.8],[x+sign*.031,.396+sheer(u),z+dz*1.37],[x+sign*.066,.310+sheer(u),z+dz],[x+sign*.039,.270+sheer(u),z+dz*.8]]
      rod(b,loop,.008,p.cord,surface.rope,6)
    }
  }
  // A rope pudding follows the stem. Individual laid strands turn around it.
  const start=-1.02,end=1.02,rows=160
  for(let strand=0;strand<3;strand++){
    const points=[]
    for(let j=0;j<=rows;j++){
      const a=start+(end-start)*j/rows,local=hullPoint(a,.345,.696,1.532),bearing=unit([Math.sin(a)*1.38,0,Math.cos(a)]),twist=(a-start)*72+strand*TAU/3
      points.push(add(local,add(mul(bearing,.014*Math.cos(twist)),[0,.014*Math.sin(twist),0])))
    }
    rod(b,points,.023,blend(p.gold,p.cord,strand*.19),surface.rope,6)
  }
}
const glyph={L:['100','100','100','100','111'],A:['010','101','111','101','101'],N:['101','111','111','111','101'],T:['111','010','010','010','010'],E:['111','100','110','100','111'],R:['110','101','110','101','101']}
function nameplates(b){
  for(const sign of [-1,1]){
    // Black enamel sign and small hand-painted block letters on either side.
    const x=sign*.673,y=.280,z=.007
    box(b,[x,y,z],[.012,.110,.62],paint.brass,2)
    box(b,[sign*.681,y,z],[.009,.090,.595],paint.ink,0)
    const chars='LANTERN',px=.0138,total=(chars.length*4-1)*px
    for(let k=0;k<chars.length;k++){
      const letter=glyph[chars[k]]
      for(let row=0;row<5;row++)for(let col=0;col<3;col++)if(letter[row][col]==='1'){
        const zz=sign*(total*.5-(k*4+col+.5)*px),yy=y+(2-row)*px
        b.face([[sign*.688,yy-px*.5,zz-px*.5],[sign*.688,yy+px*.5,zz-px*.5],[sign*.688,yy+px*.5,zz+px*.5],[sign*.688,yy-px*.5,zz+px*.5]],paint.cream,0,1,null,[sign,0,0])
      }
    }
    for(const dz of [-.266,.266])box(b,[sign*.688,y,dz],[.004,.015,.015],paint.gold,2)
  }
}
export function buildHull(b){hullRails(b);fenders(b);nameplates(b)}
