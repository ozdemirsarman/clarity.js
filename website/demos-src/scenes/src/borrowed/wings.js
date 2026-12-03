import { Geometry, Node, Texture, material } from '@clarity-js/gl'
import { Batch, pebble, tube } from '../seedpost/craftSolid.js'
import contours from './wingsContours.json'
import plateURL from './wingsAtlas.webp'

const names = Object.keys(contours)
const PI2 = Math.PI * 2
const box = value => ({value})
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

// Preserve the slightly scalloped edge of the hindwing and the points of the luna's tails.
function outlinePoints(knots) {
  const out = [], size = knots.length
  for (let i = 0; i < size; i++) {
    const p = [size-1,0,1,2].map(j => knots[(i+j)%size])
    for (let k = 0; k < 8; k++) {
      const t = k/8
      out.push([0,1].map(d => {
        const [a,b,c,e] = p.map(v => v[d])
        return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-e)*t*t+(-a+3*b-3*c+e)*t*t*t)
      }))
    }
  }
  return out
}

function membrane(knots, species, part) {
  const edge = outlinePoints(knots), position = [], uv = [], index = []
  const ys = edge.map(p => p[1]), low = Math.min(...ys), high = Math.max(...ys)
  // Slicing horizontally preserves the luna tail's concave inner edge. Equal-width
  // bands give the lift and trailing-edge camber enough vertices to flex in flight.
  const strips = Math.ceil((high-low)/3), span = 20
  for (let row = 0; row <= strips; row++) {
    const y = low+.00001+(high-low-.00002)*row/strips, hits = []
    for (let j = 0; j < edge.length; j++) {
      const a = edge[j], b = edge[(j+1)%edge.length]
      if ((a[1]>y)!==(b[1]>y)) hits.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))
    }
    const left = Math.min(...hits), right = Math.max(...hits)
    for (let column = 0; column <= span; column++) {
      const x = left+(right-left)*column/span
      position.push((x-18)/425,(250-y)/425,part===0?.017:-.019)
      uv.push((species+x/512)/3,(part+y/544)/2)
      if (row && column) {
        const n = position.length/3-1, a = n-span-2
        index.push(a,n-1,n,a,n,a+1)
      }
    }
  }
  return new Geometry({attributes:{position:{data:new Float32Array(position)},uv:{size:2,data:new Float32Array(uv)}},index:new Uint16Array(index)})
}

const wingVertex = `
in vec3 position;
in vec2 uv;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 hinge,lead;
out vec2 tex;
out vec3 worldPos;
out vec2 screenPos;
out float span;
void main(){
  float x=position.x, y=position.y;
  // A folding wing twists as the flight muscles reverse. Trailing edges
  // lag at the tip, with a particularly soft response along the moth's tails.
  // The forewing's trailing edge lies over the hindwing and carries it. Where the
  // two overlap they beat as one sheet; the hindwing's own, later beat takes over
  // only towards its trailing edge. (Beating apart there, one passed through the
  // other twice a beat, and the dark band between them jumped.)
  vec4 h=mix(lead,hinge,1.-smoothstep(-.34,-.09,y));
  float lag=h.z*(.09+.18*x)*clamp(.35-y,.0,1.);
  float rip=.012*sin(13.*y+3.*x+h.w)*x*x;
  float z=position.z+.14*x*(1.-x)-.072*x*x+.018*sin(5.*y+4.*x)*x+rip;
  float angle=h.y+lag+.12*x*h.z;
  vec3 p=vec3(h.x*(x*cos(angle)-z*sin(angle)),y,x*sin(angle)+z*cos(angle));
  vec4 w=modelMatrix*vec4(p,1.);
  worldPos=w.xyz;span=x;tex=uv;
  gl_Position=projectionMatrix*viewMatrix*w;
  screenPos=.5+.5*gl_Position.xy/gl_Position.w;
}`
const wingFragment = `
in vec2 tex;
in vec3 worldPos;
in vec2 screenPos;
in float span;
uniform sampler2D membranePlate;
uniform float species;
uniform vec4 hour;
uniform vec2 lamp;
uniform float aspect;
uniform vec3 cameraPosition;
out vec4 pixel;
void main(){
 vec3 p=texture(membranePlate,tex).rgb;
 vec3 v=normalize(cameraPosition-worldPos);
 vec3 n=normalize(cross(dFdx(worldPos),dFdy(worldPos)));
 n=faceforward(n,-v,n);
 vec3 l=normalize(vec3(lamp.x*2.-1.,.12+lamp.y*.73,-.72));
 float cosine=clamp(dot(v,n),.0,1.);
 float transmission=max(0.,-dot(l,n));
 float sky=clamp(.55+.37*n.y+.15*n.x,.0,1.);
 vec2 delta=(screenPos-lamp)*vec2(aspect,1.);
 float vicinity=exp(-dot(delta,delta)*9.);
 float scatter=hour.w*(.17+.83*transmission)*(.53+.65*vicinity);
 float ripple=.5+.5*sin(6.*worldPos.x+3.*worldPos.y+1.2*sin(4.*worldPos.y-1.8*worldPos.z));
 float lit=.52+.20*sky+.39*scatter+.085*ripple-.055*span*span;
 float luminosity=dot(p,vec3(.30,.57,.13));
 float face=clamp((luminosity-.15)*2.8,0.,1.);
 vec3 colour;
 if(species<.5){
   colour=p*lit*mix(vec3(1.01,.95,.91),vec3(1.12,1.04,.90),scatter);
   colour+=face*vec3(.14,.085,.023)*transmission*hour.w*vicinity;
   colour+=vec3(.095,.036,.013)*scatter*scatter*(1.-face)*span;
 }else if(species<1.5){
   float spectral=clamp(.05+.62*cosine+.33*sin(span*7.+n.x*4.8),.0,1.);
   vec3 high=p*mix(vec3(1.48,.54,1.26),vec3(.73,1.25,1.09),spectral);
   colour=mix(p,high,face)*lit;
   colour+=face*pow(max(.0,dot(n,normalize(v+vec3(-.4,.40,.55)))),7.)*vec3(.034,.12,.17);
 }else{
   colour=p*lit*vec3(.98,1.015,1.);
   colour+=face*(.24+.76*scatter)*vec3(.075,.094,.060);
 }
 float rim=pow(1.-cosine,2.4);
 colour+=rim*(.014+.095*face)*mix(vec3(1.,.79,.48),vec3(.61,.84,.96),hour.z);
 pixel=vec4(min(vec3(1.),colour),1.);
}`
const bodyVertex = `
in vec3 position,normal,paint;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 pigment;
out vec3 worldNormal;
void main(){vec4 p=modelMatrix*vec4(position,1.);pigment=paint;worldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`
const bodyFragment = `
in vec3 pigment;
in vec3 worldNormal;
uniform vec4 hour;
out vec4 pixel;
void main(){vec3 n=normalize(worldNormal);float lit=max(0.,dot(n,normalize(vec3(-.48,.68,.75))));float edge=pow(1.-abs(n.z),2.);
 pixel=vec4(pigment*(.55+.57*lit)+vec3(.11,.09,.066)*edge*(.5+.5*hour.w),1.);}`

function makeBody(species) {
  const moth = species===2, monarch=species===0
  const ink=moth?[.62,.59,.44]:[.104,.087,.074], shadow=moth?[.43,.39,.30]:[.073,.067,.066]
  const hair=moth?[.87,.84,.67]:[.46,.39,.29], ivory=moth?[.89,.86,.70]:[.87,.80,.65]
  const b=new Batch()
  // The tapered abdomen is a single continuous contour beneath the separate
  // thorax, head capsule, eyes and paired labial palps.
  const abdomen=[
    [0,-.35,-.013],[0,-.315,.000],[0,-.245,.014],[0,-.18,.030],
    [0,-.10,.042],[0,-.035,.045],[0,.035,.040]]
  tube(b,abdomen,[.005,.016,.026,.030,.034,.029,.021].map(v=>v*(moth?1.25:1)),ink,0,12)
  pebble(b,[0,.032,.060],[moth?.065:.048,moth?.113:.090,.048],ink)
  pebble(b,[0,.132,.064],[moth?.045:.038,.048,.038],shadow)
  for(const side of [-1,1]){
    pebble(b,[side*.029,.139,.079],[.021,.024,.016],moth?[.24,.22,.19]:[.145,.134,.124])
    pebble(b,[side*.031-.002,.146,.093],[.006,.006,.003],hair)
    tube(b,[[side*.009,.158,.066],[side*.014,.183,.078],[side*.025,.190,.082]],[.009,.005,.001],hair,0,6)
    const feel=[]
    for(let i=0;i<13;i++){
      const t=i/12
      feel.push([side*(.015+.070*t+.10*t*t),.151+.245*t-.069*t*t,.054+.05*Math.sin(t*Math.PI)])
    }
    tube(b,feel,feel.map((_,i)=>moth?.0046-.0023*i/12:.0033-.0011*i/12),shadow,0,6)
    if(moth){
      for(let i=2;i<12;i++){
        const p=feel[i],w=.035*Math.sin(i*Math.PI/13)
        for(const s of [-1,1])tube(b,[p,[p[0]+s*side*w*.55,p[1]+w*.57,p[2]+.003],[p[0]+s*side*w,p[1]+w*.94,p[2]]],[.0027,.0024,.0005],hair,0,5)
      }
    }else{
      tube(b,[feel[10],feel[11],feel[12],[feel[12][0]+side*.007,feel[12][1]+.005,feel[12][2]-.004]],[.0031,.007,.006,.0012],ink,0,7)
    }
    for(let i=0;i<3;i++){
      const y=.068-i*.054
      tube(b,[[side*.018,y,.029],[side*(.045+i*.010),y-.022,-.010],
        [side*(.079+i*.012),y+.016-i*.018,-.040],[side*(.117+i*.014),y-.003-i*.025,-.052]],
        [.006,.0048,.0033,.0009],shadow,0,5)
    }
    if(monarch){
      for(const [x,y,rx,ry] of [[.022,.091,.006,.011],[.026,.057,.006,.012],[.030,.019,.005,.009],[.021,-.015,.005,.007],[.018,.15,.004,.006]])
        pebble(b,[side*x,y,.100],[rx,ry,.003],ivory)
      for(let i=0;i<5;i++)pebble(b,[side*.015,-.071-i*.045,.066-i*.006],[.004,.006,.002],hair)
    }
  }
  // Guard hairs break up the moon moth's silhouette at both edges of the thorax.
  const count=moth?180:58
  for(let i=0;i<count;i++){
    const a=i*2.39996323,y=.103*Math.sin(i*4.158),r=Math.sqrt(Math.max(.04,1-(y/.109)**2))
    const x=(moth?.061:.044)*r*Math.cos(a),z=.060+.042*r*Math.sin(a)
    tube(b,[[x,.035+y,z],[x*1.14,.031+y,z+.005],[x*1.19,.026+y-.010*Math.sin(i),z+.005]],[moth?.0028:.0017,.0016,.0003],i%4===0?hair:ink,0,4)
  }
  return b.geometry()
}

export function createWings(){
  const root=new Node(),clock=box([1,0,0,.82]),lamp=box([.57,.68]),viewAspect=box(1)
  const texture=box(new Texture({width:1,height:1,data:new Uint8Array([203,133,72,255])}))
  const img=new Image()
  let alive=true, lastCall=0, nearAt=-1.65
  img.onload=()=>{
    if(!alive)return
    const initial=texture.value
    texture.value=new Texture({width:img.naturalWidth,height:img.naturalHeight,data:img,mipmap:true,anisotropy:4})
    initial.dispose()
  }
  img.src=plateURL
  const bodyMat=material({vertex:bodyVertex,fragment:bodyFragment,uniforms:{hour:clock},cull:'none'})
  const animals=names.map((name,species)=>{
    const group=new Node(),joints=[]
    const shapes=contours[name].map((edge,k)=>membrane(edge,species,k))
    const torso=new Node(makeBody(species),bodyMat)
    torso.cull=false;torso.order=9
    for(const side of [-1,1]){const pair=[box([side,0,0,0]),box([side,0,0,0])];for(const part of [1,0]){
      // Each part has its own beat; the hindwing is also told the forewing's, which holds it where they overlap.
      const hinge=pair[part]
      const skin=material({vertex:wingVertex,fragment:wingFragment,cull:'none',uniforms:{
        membranePlate:texture,hinge,lead:pair[0],species:box(species),hour:clock,lamp,aspect:viewAspect}})
      const node=new Node(shapes[part],skin)
      node.cull=false;node.order=part===0?8:7
      group.add(node);joints.push({side,part,hinge})
    }}
    group.add(torso);root.add(group);group.visible=species===0
    return {group,joints,shapes,torso}
  })
  return {
    root,
    update(s){
      const t=s.time, species=Math.max(0,names.indexOf(s.species)), soft=s.soft
      if(s.call!==lastCall){lastCall=s.call;nearAt=t}
      const elapsed=t-nearAt, visit=Math.exp(-((elapsed-2.65)**2)/4.5)
      const aspect=clamp(s.aspect,.38,3.2),activity=soft?.15:1
      const amb=.5+.5*Math.sin(t*.66+.9),glide=clamp((amb-.47)*2.75,0,1)
      const phase=t*[2.52,2.20,2.02][species]*PI2+.2*Math.sin(t*1.8)+.2
      const drift=t*.56
      const scale=(.76+.15*Math.min(2,aspect)) * Math.min(1,aspect*1.05) * (1+.25*visit)
      const current=animals[species]
      for(const animal of animals)animal.group.visible=animal===current
      root.position=[(.06+.34*Math.sin(drift*.78+.4)*activity+.071*Math.sin(drift*2.18)*activity)*Math.min(aspect,2.25)-s.azimuth*.40,
        .05+activity*(.295*Math.sin(drift*.97)+.064*Math.sin(drift*2.1+.9))-.18*s.elevation,
        -.64+.90*visit+activity*.17*Math.sin(drift*.57)]
      root.scale=[scale,scale,scale]
      root.rotation=[-.17+.11*Math.cos(drift*.76)*activity,-.19+.40*Math.sin(drift*.93+.33)*activity,
        -.42+.46*Math.sin(drift*.80)*activity+.09*Math.cos(drift*1.95)*activity]
      clock.value=[s.dawn,s.dusk,s.night,s.power];lamp.value=s.sun;viewAspect.value=aspect
      for(const {side,part,hinge} of current.joints){
        const angle=phase-part*.27+side*.035*Math.sin(t*.89)
        const beat=(.5-.5*Math.cos(angle))*(1-.81*glide)
        const fold=.086+beat*.91*activity+.084*Math.sin(drift*.61)+part*.065
        hinge.value=[side,fold,Math.sin(angle)*(.9-.65*glide)*activity,angle*.51]
      }
    },
    dispose(){alive=false;img.onload=null;texture.value.dispose();for(const a of animals){a.torso.geometry.dispose();for(const g of a.shapes)g.dispose()}}
  }
}
