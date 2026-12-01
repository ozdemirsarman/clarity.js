// Flight hardware is authored in the game's XY orbital plane. The courier points along
// local +X and the receiver's open ring is centred on the actual delivery coordinate.
import {
  Node, Geometry, physical, standard, basic, linear, material, normals,
  box, sphere, cylinder, torus, lathe, translate, rotateZ, rotateX, scale,
} from '@clarity-js/gl'
import { previewPath } from './rules.js'
const TAU=Math.PI*2
const P={ivory:'#e8d7b5',porcelain:'#fff1cf',red:'#e95230',brick:'#a93728',brass:'#cf9955',
  bright:'#e6be7c',ink:'#1e3038',steel:'#647782',black:'#16232c',blue:'#25455a',navy:'#163440'}
const warm=[2.4,.79,.20], white=[1.5,1.20,.77], cyan=[.24,2.05,2.40], vermilion=[2.7,.29,.08]
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
const colors=new Map()
function rgb(c){if(Array.isArray(c))return c;if(!colors.has(c))colors.set(c,linear(c));return colors.get(c)}
class Batch{
  constructor(){this.p=[];this.c=[]}
  add(tris,color){const c=rgb(color);for(let i=0;i<tris.length;i+=3){this.p.push(tris[i],tris[i+1],tris[i+2]);this.c.push(...c)}}
  box(x,y,z,w,h,d,col){this.add(translate(box(w,h,d),x,y,z),col)}
  egg(x,y,z,rx,ry,rz,col){this.add(translate(scale(sphere(1,2),rx,ry,rz),x,y,z),col)}
  node(mat,crease=42){const p=new Float32Array(this.p);return new Node(new Geometry({attributes:{
    position:{data:p},normal:{data:normals(p,crease)},color:{data:new Float32Array(this.c)},
  }}),mat)}
}
function rod(batch,a,b,r,col,num=8,top=r){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)
  if(l<.0001)return
  const vx=dx/l,vy=dy/l,vz=dz/l,n=Math.hypot(vx,vz),xx=n>.0001?vz/n:1,xz=n>.0001?-vx/n:0
  const zx=-xz*vy,zy=xz*vx-xx*vz,zz=xx*vy
  const tris=cylinder(r,l,num,{top})
  for(let i=0;i<tris.length;i+=3){const x=tris[i],y=tris[i+1]+l*.5,z=tris[i+2]
    tris[i]=a[0]+xx*x+vx*y+zx*z;tris[i+1]=a[1]+vy*y+zy*z;tris[i+2]=a[2]+xz*x+vz*y+zz*z}
  batch.add(tris,col)
}
function plate(batch,outline,z0,z1,col){
  for(let j=1;j<outline.length-1;j++){
    const a=outline[0],b=outline[j],c=outline[j+1]
    batch.add([a[0],a[1],z1,b[0],b[1],z1,c[0],c[1],z1],col)
    batch.add([a[0],a[1],z0,c[0],c[1],z0,b[0],b[1],z0],col)
  }
  for(let j=0;j<outline.length;j++){const [ax,ay]=outline[j],[bx,by]=outline[(j+1)%outline.length]
    batch.add([ax,ay,z0,bx,by,z0,bx,by,z1,ax,ay,z0,bx,by,z1,ax,ay,z1],col)}
}
function faceRing(batch,x,y,z,r,tube,color,segments=40){
  batch.add(translate(rotateX(torus(r,tube,segments,8),Math.PI/2),x,y,z),color)
}
function arcRing(batch,r,tube,a,b,z,col,n=11){
  let prev=[r*Math.cos(a),r*Math.sin(a),z]
  for(let i=1;i<=n;i++){
    const t=a+(b-a)*i/n,p=[r*Math.cos(t),r*Math.sin(t),z]
    rod(batch,prev,p,tube,col,6);prev=p
  }
}
function emblem(body,ink,x,y,z,s=1){
  body.box(x,y,z,.25*s,.162*s,.012*s,P.porcelain)
  const line=(a,b)=>rod(ink,[x+a[0]*s,y+a[1]*s,z+.01*s],[x+b[0]*s,y+b[1]*s,z+.01*s],.009*s,P.brick,5)
  line([-.12,.07],[0,-.018]);line([0,-.018],[.12,.07]);line([-.125,-.076],[-.052,-.010]);line([.125,-.076],[.052,-.010])
}
function batches(lights){
  return {paint:physical(lights,{roughness:.37,metalness:.28,clearcoat:.71,clearcoatRoughness:.21}),
    trim:standard(lights,{roughness:.35,metalness:.65}), lamp:basic(lights,{color:[1,1,1],side:'double'})}
}
function assembled(body,trim,emit,surfs){
  const n=new Node()
  if(body.p.length)n.add(body.node(surfs.paint))
  if(trim.p.length)n.add(trim.node(surfs.trim))
  if(emit.p.length)n.add(emit.node(surfs.lamp))
  return n
}
function courier(surfs){
  const b=new Batch(),m=new Batch(),g=new Batch()
  function section(profile,col){b.add(rotateZ(lathe(profile,48),-Math.PI/2),col)}
  // A stamped pressure vessel with porcelain belly, lacquered scarlet fairing and an
  // inset porthole. The nozzle has a recessed luminous core and a concentric brass lip.
  section([[.001,-.46],[.086,-.46],[.135,-.42],[.168,-.35],[.196,-.25],[.206,-.15]],P.red)
  section([[.206,-.15],[.210,-.06],[.208,.09],[.196,.17],[.177,.245]],P.ivory)
  section([[.177,.245],[.163,.29],[.127,.358],[.080,.415],[.032,.450],[.002,.455]],P.red)
  section([[.207,-.162],[.215,-.158],[.216,-.143],[.207,-.137]],P.brass)
  section([[.181,.228],[.188,.231],[.184,.247],[.176,.249]],P.brass)
  section([[.130,-.399],[.133,-.413],[.139,-.435],[.142,-.483],[.150,-.515],[.128,-.521]],P.ink)
  for(const x of [-.447,-.473,-.50])section([[.138,x-.010],[.150,x-.004],[.150,x+.006],[.139,x+.010]],P.brass)
  rod(g,[-.512,0,0],[-.524,0,0],.108,[1.1,2.2,2.65],28)
  const fin=[[-.46,-.12],[-.17,-.14],[-.29,-.29],[-.56,-.37],[-.52,-.23]]
  plate(b,fin.slice().reverse(),-.025,.025,P.red);plate(b,fin.map(([x,y])=>[x,-y]),-.025,.025,P.red)
  for(const side of [-1,1]){
    rod(m,[-.52,.335*side,.029],[-.32,.268*side,.029],.009,P.brass,6)
    rod(m,[-.49,.286*side,.026],[-.24,.190*side,.026],.008,P.ivory,6)
    b.add(translate(rotateZ(scale(sphere(1,1),.112,.038,.048),-.20*side),-.43,.20*side,.11),P.red)
  }
  rod(m,[.135,.060,.157],[.135,.060,.192],.065,P.brass,24)
  rod(g,[.135,.060,.192],[.135,.060,.198],.048,[.055,.52,.67],24)
  g.egg(.145,.073,.201,.014,.008,.004,white)
  emblem(b,m,-.052,-.027,.212,.72)
  for(let i=0;i<4;i++)m.box(-.285+i*.032,-.025,.182,.014,.077,.008,P.ink)
  return assembled(b,m,g,surfs)
}
function solar(b,m,g,x,y,z,w,h,tilt=0){
  const cb=new Batch(),cm=new Batch(),cg=new Batch()
  cb.box(0,0,0,w,h,.048,P.ink)
  cb.box(0,0,.030,w-.038,h-.038,.022,P.blue)
  for(const s of [-1,1]){
    cm.box(0,s*h*.49,.046,w,.025,.034,P.brass)
    cm.box(s*w*.49,0,.046,.025,h,.032,P.brass)
  }
  const cols=Math.max(2,Math.round(w/.112)),rows=Math.max(2,Math.round(h/.14))
  for(let i=1;i<cols;i++)cm.box(-w/2+w*i/cols,0,.046,.007,h-.038,.007,'#aa9566')
  for(let i=1;i<rows;i++)cm.box(0,-h/2+h*i/rows,.046,w-.038,.009,.008,'#708c8f')
  for(let i=0;i<3;i++)cg.box(-w*.39+i*.036,h*.40,.059,.013,.013,.006,[.21,.61,.69])
  // Transform into the shared batches, keeping every solar and trim face in one draw.
  for(const [dst,src] of [[b,cb],[m,cm],[g,cg]]){
    const rot=Math.cos(tilt),sin=Math.sin(tilt)
    for(let i=0;i<src.p.length;i+=3){
      const xx=src.p[i],yy=src.p[i+1]
      dst.p.push(x+xx*rot-yy*sin,y+xx*sin+yy*rot,z+src.p[i+2])
      dst.c.push(src.c[i],src.c[i+1],src.c[i+2])
    }
  }
}
function launchStation(surfs){
  const b=new Batch(),m=new Batch(),g=new Batch()
  const x=-.82,y=-.51,z=-.33
  function drum(profile,col){b.add(translate(lathe(profile,48),x,y,z),col)}
  drum([[.001,-.64],[.33,-.64],[.38,-.57],[.38,-.46],[.47,-.42],[.50,-.35],[.49,-.30]],P.ink)
  drum([[.49,-.30],[.54,-.27],[.54,-.19],[.51,-.15],[.51,.24],[.49,.29]],P.ivory)
  drum([[.49,.29],[.515,.31],[.515,.465],[.49,.49]],P.ink)
  drum([[.49,.49],[.56,.50],[.56,.525],[.52,.555],[.42,.63],[.30,.673],[.12,.69],[.001,.69]],P.red)
  for(const h of [-.435,-.375,-.259,-.223,.304,.48,.523]) {
    const radius=h>.47?.545:h>.29?.512:h<-.3?.430:.542
    m.add(translate(torus(radius,.016,44,6),x,y+h,z),P.brass)
  }
  for(let i=0;i<20;i++){
    const a=TAU*i/20,sn=Math.sin(a),cs=Math.cos(a)
    rod(m,[x+.517*sn,y+.302,z+.517*cs],[x+.517*sn,y+.481,z+.517*cs],.013,P.brass,6)
    const f=a+.085
    if(Math.cos(f)>.05 && i%3!==1)g.egg(x+.515*Math.sin(f),y+.405,z+.515*Math.cos(f),.026,.045,.023,[.91,.51,.16])
    rod(m,[x+.505*sn,y-.14,z+.505*cs],[x+.506*sn,y+.23,z+.506*cs],.006,P.steel,5)
    if(i%2===0)rod(m,[x+.37*sn,y-.585,z+.37*cs],[x+.54*sn,y-.88,z+.54*cs],.036,P.ink,9,.025)
  }
  // A two-tier door surround cups the capsule; the warm strip inside its arch gives
  // the cradle a direction and reads from a distance before the first launch.
  const arch=[[.04,-.42],[.08,-.05],[-.08,.115],[-.22,.082],[-.30,-.041],[-.30,-.39]]
  plate(b,arch,-.24,-.14,P.brick)
  for(const s of [-1,1]){
    rod(m,[-.48,-.27,-.075],[-.26,-.10+s*.105,-.039],.045,P.brass,10)
    rod(m,[-.26,-.10+s*.105,-.039],[-.31,s*.259,-.018],.037,P.steel,9)
    g.egg(-.31,s*.259,-.012,.034,.037,.030,warm)
  }
  for(let i=0;i<4;i++){b.box(-.75+i*.105,-.44,.186,.091,.184,.058,P.ivory);m.box(-.75+i*.105,-.44,.224,.067,.12,.014,P.steel)}
  emblem(b,m,-.94,-.47,.181,.86)
  rod(m,[-.83,.159,-.32],[-.81,.644,-.32],.027,P.brass,9)
  rod(m,[-.81,.643,-.32],[-.81,.888,-.32],.010,P.steel,7)
  g.egg(-.81,.891,-.32,.028,.034,.028,vermilion)
  rod(m,[-.62,.157,-.36],[-.57,.46,-.36],.013,P.steel,7)
  for(let j=0;j<3;j++)m.box(-.57,.26+j*.059,-.36,.124-j*.022,.008,.025,P.brass)
  // Electrical buses separate the tiled cells from the pressure hull.
  rod(m,[-1.18,-.45,-.36],[-1.82,-.45,-.27],.048,P.brass)
  rod(m,[-.42,-.54,-.32],[.48,-.83,-.18],.049,P.brass)
  solar(b,m,g,-1.72,-.46,-.22,1.09,.34,-.19)
  solar(b,m,g,.52,-.83,-.22,1.30,.43,-.19)
  for(let i=0;i<3;i++){
    const xx=-1.13+i*.17
    m.box(xx,-.87,-.01,.11,.086,.11,P.steel)
    g.box(xx,-.87,.050,.071,.024,.008,[.18,.65,.8])
  }
  return assembled(b,m,g,surfs)
}
function dish(b,m,g){
  // Spun copper paraboloid: hub deep in the bowl, ribs and feed at the real focal axis.
  const radius=.72,depth=.225,C=[.58,.79,-.24]
  const normal=[-.584,.425,.69],right=[.763,0,.646],up=[.275,.905,-.324]
  const point=(r,a,h)=>[
    C[0]+r*(Math.cos(a)*right[0]+Math.sin(a)*up[0])+normal[0]*h,
    C[1]+r*(Math.cos(a)*right[1]+Math.sin(a)*up[1])+normal[1]*h,
    C[2]+r*(Math.cos(a)*right[2]+Math.sin(a)*up[2])+normal[2]*h]
  const bowl=(r,a,offset=0)=>point(r,a,depth*(r/radius)**2+offset)
  const n=54,rings=8
  for(let i=0;i<n;i++){
    const a=TAU*i/n,v=TAU*(i+1)/n
    for(let j=0;j<rings;j++){
      const lo=radius*j/rings,hi=radius*(j+1)/rings
      const p=bowl(lo,a),q=bowl(hi,a),ss=bowl(hi,v),t=bowl(lo,v)
      const col=['#ba8254','#c58f5d','#b47b4c','#c58d59','#b77f50','#cd9561'][Math.floor(i/3)%6]
      b.add([...p,...q,...ss,...p,...ss,...t],col)
      const aa=bowl(lo,a,-.024),bb=bowl(hi,a,-.024),cc=bowl(hi,v,-.024),dd=bowl(lo,v,-.024)
      b.add([...aa,...cc,...bb,...aa,...dd,...cc],'#71543c')
    }
    rod(m,bowl(radius,a),bowl(radius,v),.013,P.bright,6)
    if(i%6===0){
      for(let j=0;j<4;j++)rod(m,bowl(radius*j/4,a,.006),bowl(radius*(j+1)/4,a,.006),.006,'#9c6945',5)
      if(i%18===0)rod(m,bowl(radius*.91,a,.008),point(0,0,.365),.009,P.brass,6)
    }
  }
  rod(m,point(0,0,.285),point(0,0,.43),.044,P.ink,16,.029)
  const tip=point(0,0,.432);g.egg(tip[0],tip[1],tip[2],.023,.023,.023,warm)
}
function receiver(surfs){
  const b=new Batch(),m=new Batch(),g=new Batch(),spinM=new Batch(),spinG=new Batch()
  // The pressure shell is a stack of radial parts, with exposed service plumbing and
  // gold wiring. Only the small porcelain mail hatch carries the postal emblem.
  function unit(profile,color){b.add(translate(rotateZ(lathe(profile,42),-Math.PI/2),.62,-.095,-.235),color)}
  unit([[.001,-.43],[.183,-.43],[.256,-.35],[.285,-.22],[.285,.30],[.247,.39],[.151,.43],[.001,.43]],P.ivory)
  unit([[.263,-.34],[.282,-.31],[.301,-.27],[.298,-.17],[.282,-.14]],P.brick)
  unit([[.285,.15],[.297,.16],[.301,.26],[.281,.29]],P.ink)
  for(const h of [-.345,-.163,.022,.14,.275,.341]){
    const pipe=translate(rotateZ(torus(h>.30?.255:.289,.012,40,7),Math.PI/2),.62+h,-.095,-.235)
    m.add(pipe,P.brass)
  }
  b.box(.69,-.08,.037,.40,.190,.049,'#bb6748')
  m.box(.69,-.08,.066,.348,.144,.022,P.brass)
  emblem(b,m,.69,-.081,.079,.92)
  for(let k=0;k<5;k++)m.box(.62+.053*k,-.244,.009,.020,.076,.035,P.steel)
  // Flag is embossed on the mail hatch; a small, articulated flag still rises on its side.
  rod(m,[.94,.04,-.14],[1.03,.37,-.14],.015,P.brass)
  plate(b,[[1.02,.36],[1.006,.267],[1.17,.284],[1.13,.315],[1.18,.347]],-.154,-.126,P.brick)
  g.egg(1.035,.39,-.139,.02,.02,.019,warm)
  for(const k of [-1,1]){
    rod(m,[.54+k*.12,.11,-.25],[.51+k*.081,.65,-.25],.027,P.brass,9)
    rod(m,[.54+k*.12,.14,-.25],[.51-k*.074,.64,-.25],.014,P.steel,6)
    rod(m,[.50+k*.11,-.28,-.24],[.49+k*.06,-.58,-.23],.025,P.steel,8)
  }
  rod(m,[.51,-.46,-.235],[.51,-.82,-.235],.033,P.brass,10,.012)
  g.egg(.51,-.84,-.235,.027,.055,.026,cyan)
  dish(b,m,g)
  // The transceiver extends along the orbital bus, with a sensor mast and radiator.
  rod(m,[.89,-.07,-.25],[1.47,.14,-.23],.077,P.brass,12)
  b.box(1.23,.095,-.18,.30,.22,.20,P.ink)
  for(let k=0;k<5;k++)m.box(1.112+k*.050,.098,-.041,.017,.217,.096,P.steel)
  rod(m,[1.22,.20,-.21],[1.22,.73,-.21],.016,P.brass)
  for(let k=0;k<3;k++)m.box(1.22,.46+k*.085,-.20,.16-k*.031,.012,.014,P.bright)
  g.egg(1.22,.75,-.20,.027,.036,.021,vermilion)
  solar(b,m,g,1.53,.13,-.22,.68,.26,.13)
  rod(m,[.50,-.25,-.28],[.91,-.68,-.27],.031,P.brass)
  solar(b,m,g,.98,-.66,-.27,.68,.24,.13)
  // Brass docking iris. Four paddles rotate independently from the static station.
  faceRing(m,0,0,-.038,.574,.062,P.brass,64)
  faceRing(b,0,0,.008,.539,.039,P.ink,64)
  faceRing(m,0,0,.035,.509,.019,P.bright,64)
  const r=.569
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+.19
    arcRing(spinM,r+.014,.036,a,a+.58,.072,P.ivory,10)
    arcRing(spinG,r,.012,a+.042,a+.47,.094,cyan,7)
    const x=Math.cos(a)*r,y=Math.sin(a)*r
    spinG.egg(x,y,.09,.022,.022,.015,white)
  }
  const centre=assembled(b,m,g,surfs)
  const bearing=assembled(new Batch(),spinM,spinG,surfs)
  centre.add(bearing)
  return {centre,bearing}
}
function engineFlame(){
  const geo=new Geometry({attributes:{position:{data:new Float32Array([
    -.02,-.19,0,1.05,-.19,0,1.05,.19,0,-.02,-.19,0,1.05,.19,0,-.02,.19,0,
  ])}}})
  const clock={value:0},strength={value:.5}
  const shader=material({cull:'none',depthWrite:false,blend:'add',uniforms:{uTime:clock,uStrength:strength},
    vertex:`in vec3 position;out vec2 uv;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uStrength;
      void main(){uv=position.xy;vec3 p=position;p.x=-p.x*(.38+.89*uStrength);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,
    fragment:`in vec2 uv;out vec4 o;uniform float uTime;uniform float uStrength;
      void main(){
        float x=clamp(uv.x,0.,1.);float w=(.060*(1.-x)+.012)*(.93+.11*sin(x*29.-uTime*22.));
        float y=(uv.y+.010*x*sin(13.*x-uTime*12.))/w;
        float taper=(1.-smoothstep(.06,1.01,x))*smoothstep(-.018,0.,uv.x);
        float core=exp(-y*y*8.)*taper,glow=exp(-y*y*1.7)*taper;
        vec3 col=mix(vec3(2.1,.72,.14),vec3(.30,.74,1.30),x)*glow+vec3(2.7,1.88,.86)*core*(1.-x);
        o=vec4(col*uStrength,1.);
      }`})
  const node=new Node(geo,shader);node.position=[-.515,0,-.04];node.order=4
  return {node,clock,strength}
}
// A world-space two-sided strip, centred on the same points as the simulation. The
// stored distance keeps dotted previews uniform, independent of segment spacing.
function ribbon(style) {
  const max=530,stride=2,arr=new Float32Array(max*stride*3),metadata=new Float32Array(max*stride*3)
  const geo=new Geometry({attributes:{position:{data:arr,dynamic:true},mark:{data:metadata,dynamic:true}},index:new Uint16Array((max-1)*6),count:0})
  for(let i=0;i<max-1;i++){const a=i*2;geo.index.data.set([a,a+2,a+1,a+1,a+2,a+3],i*6)}
  const time={value:0}
  const shader=material({cull:'none',depthWrite:false,blend:'add',uniforms:{uType:{value:style},uTime:time},
    vertex:`in vec3 position;in vec3 mark;out vec3 ink;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;
      void main(){ink=mark;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragment:`in vec3 ink;out vec4 o;uniform float uType;uniform float uTime;
      void main(){
        float across=abs(ink.x),along=ink.y,len=ink.z;vec3 color;
        if(uType<.5){
          float head=smoothstep(.0,1.,along);
          float core=exp(-across*across*15.),halo=exp(-across*across*2.9);
          color=mix(vec3(.065,.22,.31),vec3(.15,1.16,1.54),head)*halo*(.29+.71*head)
                +mix(vec3(.09,.39,.56),vec3(1.14,2.21,2.29),head)*core*(.24+.76*head);
        }else{
          float spacing=uType<1.5?.18:.26;
          float phase=fract(len/spacing-(uType<1.5?uTime*.76:0.));
          float dotShape=length(vec2((phase-.5)*2.45,across));
          float inkdot=1.-smoothstep(.45,.98,dotShape);
          color=(uType<1.5?vec3(.98,.76,.39):vec3(.45,.63,.72))*inkdot*(uType<1.5?(.50+.31*(1.-along)):.53);
        }
        o=vec4(color,1.);
      }`})
  const node=new Node(geo,shader);node.order=3;node.cull=false;node.visible=false
  function set(points,width,z) {
    node.visible=points.length>1
    if(!node.visible){geo.count=0;return}
    const count=Math.min(max,points.length),last=points.length-1
    let length=0,previous=null
    for(let i=0;i<count;i++){
      const source=Math.round(i*last/(count-1)),p=points[source],a=points[Math.max(0,source-1)],b=points[Math.min(last,source+1)]
      const dx=b.x-a.x,dy=b.y-a.y,size=Math.hypot(dx,dy)||1
      if(previous)length+=Math.hypot(p.x-previous.x,p.y-previous.y)
      const along=i/(count-1),widthHere=style===0?width*(.48+.52*along):width
      for(let j=0;j<2;j++){
        const sign=j?1:-1,k=(i*2+j)*3
        arr[k]=p.x-dy/size*sign*widthHere;arr[k+1]=p.y+dx/size*sign*widthHere;arr[k+2]=z
        metadata[k]=sign;metadata[k+1]=along;metadata[k+2]=length
      }
      previous=p
    }
    geo.count=(count-1)*6;geo.touch('position');geo.touch('mark')
  }
  return {node,set,time}
}
function ping(){
  const geometry=new Geometry({attributes:{position:{data:new Float32Array([
    -1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0,
  ])}}})
  const clock={value:0},pulse={value:.25}
  const shader=material({cull:'none',depthWrite:false,blend:'add',uniforms:{uClock:clock,uPulse:pulse},
    vertex:`in vec3 position;out vec2 plane;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;
      void main(){plane=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragment:`in vec2 plane;uniform float uClock;uniform float uPulse;out vec4 o;
      void main(){float r=length(plane);float cycle=fract(uClock*.52),wave=.56+.39*cycle;
        float d=(r-wave)/.012;float ring=exp(-d*d)*(1.-cycle)*(1.-cycle);
        float inner=exp(-abs(r-.49)*49.)*.32;
        o=vec4(vec3(.14,1.,.89)*(ring+inner)*uPulse,1.);
      }`})
  const node=new Node(geometry,shader);node.position[2]=.14;node.order=3
  return {node,clock,pulse}
}
function sampleAt(points,index){
  const i=clamp(Math.floor(index),0,points.length-2),f=clamp(index-i,0,1),a=points[i],b=points[i+1]
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,angle:Math.atan2(b.y-a.y,b.x-a.x)}
}
export function createFlight(lights){
  const root=new Node(),s=batches(lights),craft=courier(s),launch=launchStation(s),dock=receiver(s)
  const flame=engineFlame(),pulse=ping(),trail=ribbon(0),forecast=ribbon(1),prior=ribbon(2)
  const tail={x:0,y:0,z:.20,angle:0,thrust:0}
  craft.add(flame.node)
  root.add(forecast.node,prior.node,trail.node,pulse.node,launch,dock.centre,craft)
  let key='',preview=[],lastPathStamp='',prevStamp='',lastFrame=-10,activeState='',animatedDistance=0,endT=0
  function update(dt,time,r){
    if(!r?.target||!r.launchPoint)return
    const status=r.status||'ready',show=status==='ready',isAiming=status==='aiming',flying=status==='flying'
    const arrived=status==='delivered'||status==='complete'
    if(activeState!==status){activeState=status;lastFrame=-10;endT=0;if(show)animatedDistance=0}
    endT+=Math.min(.15,dt)
    const keyNow=[r.levelIndex,r.angle,r.power].join('|')
    if(key!==keyNow&&(show||isAiming)){
      key=keyNow;preview=previewPath(r)
      forecast.set(preview,.045,.19)
    }
    forecast.node.visible=isAiming&&preview.length>1
    forecast.time.value=time;trail.time.value=time
    let x=r.x,y=r.y,heading=(r.angle||0)*Math.PI/180,boost=0,scale=1.0
    if(show&&preview.length>2){
      // An actual simulated approach crosses the opening tableau, with its recent
      // wake. The ready loop is editorial; the player's launch uses the true source.
      animatedDistance+=Math.min(dt,.12)*4.5
      const crossing=preview.findIndex((p,i)=>i>2&&p.x>r.target.x)
      const length=crossing>2?crossing:preview.length-1
      const idx=length*((.29+animatedDistance/(length*1.32))%1)
      const p=sampleAt(preview,idx);x=p.x;y=p.y;heading=p.angle;scale=1.48;boost=.78
      if(time-lastFrame>.042||lastFrame<0){
        const from=Math.max(0,Math.floor(idx)-24),to=Math.floor(idx)
        trail.set([...preview.slice(from,to+1),p],.042,2.96);lastFrame=time
      }
    }else{
      if(flying||arrived||status==='failed'){
        if(Math.hypot(r.vx,r.vy)>.008)heading=Math.atan2(r.vy,r.vx)
        const last=r.path?.at(-1)
        const stamp=last?[r.levelIndex,r.path.length,last.x.toFixed(3),last.y.toFixed(3)].join('|'):''
        if(stamp!==lastPathStamp||flying&&time-lastFrame>.045){
          const points=[...(r.path||[]),{x,y}]
          trail.set(points,.048,.18);lastPathStamp=stamp;lastFrame=time
        }
      }else {trail.set([],.04,.18);lastPathStamp=''}
      boost=flying?Math.min(1.5,.38+.65*Math.exp(-r.elapsed*2)+.94*Math.exp(-Math.abs(r.elapsed-r.burnTime)*6)):isAiming?.11:0
      if(arrived){
        const snap=1-Math.exp(-endT*3.2)
        x+=(r.target.x-x)*snap;y+=(r.target.y-y)*snap
        scale=1-.52*snap
      }
      if(status==='failed')scale=Math.max(.02,1-Math.min(1,endT*2))
    }
    const old=r.lastPath||[],end=old.at(-1),oldKey=end?[r.levelIndex,old.length,end.x,end.y].join('|'):''
    if(oldKey!==prevStamp){prior.set(old,.034,.15);prevStamp=oldKey}
    prior.node.visible=!show&&old.length>1
    craft.visible=scale>.025;craft.position=[x,y,show?3.05:.275];craft.scale=[scale,scale,scale]
    craft.rotation=[0,0,heading];flame.clock.value=time;flame.strength.value=boost;flame.node.visible=boost>.015
    tail.x=x-.515*Math.cos(heading)*scale;tail.y=y-.515*Math.sin(heading)*scale;tail.z=show?3.0:.22;tail.angle=heading;tail.thrust=boost
    launch.position=[r.launchPoint.x,r.launchPoint.y,show?2.45:0]
    const launchScale=show?1.65:1.06;launch.scale=[launchScale,launchScale,launchScale]
    const q=r.target.radius/.51
    dock.centre.position=[r.target.x,r.target.y,.008]
    dock.centre.scale=[q,q,q];dock.bearing.rotation[2]=time*(arrived?1.7:.48)
    dock.bearing.scale=[arrived?1-.065*Math.sin(endT*3)*Math.exp(-endT):1,1,1]
    pulse.node.position=[r.target.x,r.target.y,.17];pulse.node.scale=[q*1.04,q*1.04,1]
    pulse.clock.value=time;pulse.pulse.value=arrived?1.78:.69
  }
  return {root,update,exhaustPose:()=>tail,dispose(){
    const release=n=>{n.geometry?.dispose();n.children.forEach(release)};release(root)
  }}
}
