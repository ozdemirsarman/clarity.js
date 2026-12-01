import {Geometry,Node,material} from '@clarity-js/gl'
import {edgeRadius,islandY} from './terrainWorld.js'
import {TAU,clamp,plus,times,unit,blend,trunk,coverShade,walkClear,inCreek} from './terrainMesh.js'
import {sharedLight} from './terrainLight.js'

function leaves(b,center,r,h,ground,seed,rng,hero){
  const total=hero?38:17
  for(let k=0;k<total;k++){
    const a=rng()*TAU,bias=rng()*2-1,rho=Math.cbrt(rng()),side=Math.sqrt(1-bias*bias)
    const p=[center[0]+r*rho*side*Math.cos(a),center[1]+r*.55*rho*bias,center[2]+r*.78*rho*side*Math.sin(a)]
    const light=clamp(.31+.57*(p[1]-ground)/h+.15*bias+.13*Math.cos(a-.53),0,1)
    const hue=rng(),colour=blend([.065,.117,.026],seed>.59?[.47,.33,.066]:[.298,.325,.083],clamp(.74*light+.21*hue,0,1))
    const len=h*(hero?.020+.016*rng():.027+.024*rng()),width=len*(.44+.28*rng()),theta=TAU*rng()
    const alongside=[Math.cos(theta),.09+.38*rng(),Math.sin(theta)],lateral=[-Math.sin(theta),.18*(rng()-.5),Math.cos(theta)]
    const base=plus(p,times(alongside,-len)),tip=plus(p,times(alongside,len*.93)),mid=plus(p,[0,len*.13,0])
    const left=plus(p,times(lateral,width)),right=plus(p,times(lateral,-width))
    const n=unit([-.27*alongside[0]+.14*Math.cos(theta),.88,-.27*alongside[2]+.17*Math.sin(theta)])
    const v=b.pos.length/3
    b.vertex(base,n,times(colour,.76),4,light,0,.68);b.vertex(left,n,colour,4,light,-1,.91);b.vertex(mid,n,colour,4,light,0,1)
    b.vertex(tip,n,times(colour,1.12),4,light,0,1);b.vertex(right,n,times(colour,.84),4,light,1,.88)
    b.index.push(v,v+1,v+2,v+1,v+3,v+2,v+3,v+4,v+2,v+4,v,v+2)
  }
}
function tree(b,base,h,seed,rng,hero){
  const direction=TAU*seed,lean=[Math.cos(direction)*h*.088,0,Math.sin(direction)*h*.078]
  const wood=blend([.138,.105,.078],[.241,.235,.192],seed*.80)
  const at=f=>[base[0]+lean[0]*f*f+.07*h*Math.sin(f*3.0+seed)*f,base[1]+f*h,base[2]+lean[2]*f*f]
  const r=h*(.018+.007*seed),steps=9
  trunk(b,Array.from({length:steps},(_,j)=>at(j/(steps-1))),Array.from({length:steps},(_,j)=>r*(1.05-(j/(steps-1))**.70)),wood,3,hero?10:6)
  if(hero)for(let s=0;s<5;s++){
    const th=s*TAU/5+seed,dir=[Math.cos(th),0,Math.sin(th)],end=plus(base,times(dir,r*(2.9+rng())))
    trunk(b,[[base[0],base[1]+.34,base[2]],plus(plus(base,times(dir,r*.8)),[0,.14,0]),end],[r*.57,r*.62,.023],wood,3,6)
  }
  const rows=hero?20:13
  for(let j=0;j<rows;j++){
    const f=.25+.729*(j+.35*rng())/rows,a=direction+j*2.3999+.36*(rng()-.5)
    const span=(.115+.82*(Math.sin(Math.PI*(f-.18)/.85)**.57))*(.176+.095*rng())*h
    const dir=[Math.cos(a),0,Math.sin(a)],lat=[-Math.sin(a),0,Math.cos(a)],p=at(f)
    const elbow=plus(plus(p,times(dir,span*.51)),[0,.051*h,0]),tip=plus(plus(p,times(dir,span)),[.040*h,span*.25+.058*h,0])
    trunk(b,[p,elbow,tip],[r*(.37+.21*(1-f)),r*.21,r*.040],wood,3,hero?6:5)
    for(let fork=0;fork<(hero?3:2);fork++){
      const sign=fork===0?-1:1,split=blend(elbow,tip,.18+.31*fork),l=span*(.19+.21*rng())
      const crown=plus(plus(plus(split,times(lat,sign*l)),times(dir,l*.58)),[0,.024*h+.063*h*rng(),0])
      const tangent=plus(blend(split,crown,.67),[0,-.022*h,0])
      trunk(b,[split,tangent,crown],[r*.16,r*.086,.008],wood,3,4)
      const size=h*(.081+.044*rng())*(.47+.85*(1-f+.31))
      leaves(b,crown,size,h,base[1],seed,rng,hero)
    }
    leaves(b,tip,h*(.061+.038*rng()),h,base[1],seed,rng,hero)
  }
}
// Dwarf juniper and seed umbels build a second scale of foliage down at
// eye level beside the creek and around the staddle stones of the cottage.
function understory(b,i,rng){
  const gardens=i.id==='beacon'?[[-4.58,1.79,.61],[-1.01,1.40,.45],[-4.79,-.49,.48],[-.64,-1.63,.52]]:[]
  for(let k=0;k<(i.hero?23:4);k++){
    const a=rng()*TAU,r=(.35+.63*rng())*edgeRadius(i,a);gardens.push([Math.cos(a)*r,Math.sin(a)*r,.20+.38*rng()])
  }
  for(const [xx,zz,size] of gardens){
    const x=i.x+xx,z=i.z+zz;if(inCreek(i,x,z)||!walkClear(i,xx,zz)&&!i.hero)continue
    const y=islandY(i,x,z)-.025,base=[x,y,z],count=i.hero?17:7
    for(let j=0;j<count;j++){
      const a=j*2.4+rng()*.55,dir=[Math.cos(a),0,Math.sin(a)],side=[-dir[2],0,dir[0]],r=(.22+.79*rng())*size
      const p=plus(base,[dir[0]*r,.80*size*(.86-.67*r/size+.27*rng()),dir[2]*r]);
      const middle=blend(base,p,.58);trunk(b,[base,middle,p],[.019,.012,.0035],[.115,.121,.054],3,3)
      for(let t=0;t<7;t++){
        const c=blend(middle,p,t/7),col=blend([.045,.075,.023],[.21,.235,.077],.09+.75*t/7+.15*rng())
        for(const sg of [-1,1]){
          const tip=plus(plus(c,times(side,sg*size*(.15+.095*rng()))),[dir[0]*size*.076,.060*size,dir[2]*size*.076]);
          b.face([c,plus(blend(c,tip,.53),[0,size*.033,0]),tip],col,4,.51+.30*t/7,null,[0,1,0]);
        }
      }
    }
  }
  if(!i.hero)return
  for(let k=0;k<215;k++){
    const a=rng()*TAU,r=(.35+.60*rng())*edgeRadius(i,a),xx=Math.cos(a)*r,zz=Math.sin(a)*r,x=i.x+xx,z=i.z+zz
    if(inCreek(i,x,z)||!walkClear(i,xx,zz))continue
    const h=.23+.30*rng(),y=islandY(i,x,z),tip=[x+.045,y+h,z+.017],stem=[.20,.21,.057];trunk(b,[[x,y,z],tip],[.0065,.004],stem,3,3)
    const hue=rng(),colour=hue<.65?[.58,.55,.31]:hue<.85?[.73,.46,.094]:[.33,.23,.31]
    for(let v=0;v<5;v++){
      const ang=TAU*v/5,dx=.038*Math.cos(ang),dz=.038*Math.sin(ang),w=.019,p=plus(tip,[dx,.016+.015*rng(),dz]);
      b.face([tip,plus(p,[-dz*.28,w,dx*.28]),plus(p,[dx*.29,.007,dz*.29]),plus(p,[dz*.28,w*.6,-dx*.28])],colour,4,.9,null,[0,1,0]);
    }
  }
}
export function woodlands(b,i,trees,rng){
  understory(b,i,rng)
  for(const [x,z,h] of trees){
    const wx=i.x+x,wz=i.z+z
    if(inCreek(i,wx,wz))continue
    tree(b,[wx,islandY(i,wx,wz)-.039,wz],h,rng(),rng,i.hero)
  }
}
const grassV=`
in vec3 position,origin;in vec4 form;in vec2 habitat;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec3 cameraPosition;
uniform vec4 uIsles;
out vec3 vP,vN;out vec4 vGrass;
void main(){
 float h=form.y,w=form.x,dir=form.z,seed=form.w,t=position.y;
 vec2 across=vec2(cos(dir),sin(dir)),lean=vec2(-across.y,across.x);
 vec2 q=origin.xz;
 float gust=.55*sin(.71*q.x+.41*q.y+1.8*uIsles.x)+.25*sin(1.38*q.y-.36*q.x+2.49*uIsles.x)+.20*cos(seed*12.+3.06*uIsles.x);
 vec2 drift=(lean*(.18+.33*seed)+vec2(.55,.31)*(.15+uIsles.z*(.57+.45*gust)))*h*t*t;
 vec3 world=origin+vec3(across.x*position.x*w+lean.x*position.z*w*.31+drift.x,h*t,across.y*position.x*w+lean.y*position.z*w*.31+drift.y);
 vN=normalize(vec3(lean.x*(.43+.30*position.x),.54+.29*t,lean.y*(.43+.30*position.x)));
 vP=world;vGrass=vec4(t,habitat,seed);
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(world,1.);
}`
const grassF=`
in vec3 vP,vN;in vec4 vGrass;uniform vec3 cameraPosition;out vec4 pixel;
${sharedLight}
void main(){
 float t=vGrass.x,shadow=vGrass.y,dry=vGrass.z,seed=vGrass.w;vec3 L=solar(),V=normalize(cameraPosition-vP);
 vec3 grass=mix(vec3(.065,.128,.029),vec3(.258,.239,.061),dry*.79);
 grass=mix(grass*.58,mix(vec3(.237,.328,.072),vec3(.59,.464,.135),dry),pow(t,.87));
 grass*=.79+.37*seed;
 vec3 a=vec3(.23,.24,.24)*(.43+.44*t+.23*shadow);
 float light=abs(dot(normalize(vN),L)),trans=pow(max(0.,dot(V,-L)),2.5);
 float castShadow=terrainShade(vP,L,true);
 vec3 c=grass*(a+sunTint()*(.23+.77*light+.53*trans*t)*shadow*shadow*castShadow);
 c+=sunTint()*pow(max(0.,dot(normalize(vN+vec3(0,.55,0)),normalize(V+L))),20.)*.081*t*t*shadow*castShadow;
 pixel=vec4(airPerspective(c,distance(cameraPosition,vP)),1.);
}`
const positions=[-1,0,0, 0,0,.85, 1,0,0, -.77,.57,0, 0,.57,1, .77,.57,0, 0,1,0]
const indices=[0,3,1,1,3,4,1,4,2,2,4,5,3,6,4,4,6,5]
export function grassMaterial(uniforms){return material({vertex:grassV,fragment:grassF,uniforms,cull:'none'})}
export function meadows(i,rng,trees,mat){
  const o=[],f=[],hab=[],sampleCount=Math.round(i.r*i.r*(i.hero?40:7))
  for(let j=0;j<sampleCount;j++){
    const a=TAU*rng(),fr=Math.sqrt(rng()),r=fr*edgeRadius(i,a),cx=i.x+r*Math.cos(a),cz=i.z+r*Math.sin(a)
    if(!walkClear(i,cx-i.x,cz-i.z)||inCreek(i,cx,cz))continue
    const shade=coverShade(i,cx-i.x,cz-i.z,trees),field=clamp(.48+.21*Math.sin(1.1*cx+.73*cz)+.14*Math.sin(1.57*cz-.6*cx)+.16*rng(),0,1)
    const dir=rng()*TAU,clumpHeight=(.14+.23*rng())*(.84+.41*field),n=i.hero?6+Math.floor(5*rng()):3
    for(let k=0;k<n;k++){
      const rot=dir+TAU*rng(),rad=(.015+.14*rng())*fr,x=cx+rad*Math.cos(rot),z=cz+rad*Math.sin(rot)
      o.push(x,islandY(i,x,z)-.023,z)
      f.push(.013+.018*rng(),clumpHeight*(.66+.64*rng()),dir+(rng()-.5)*3.7,rng());hab.push(shade,clamp(field+.23*rng(),0,1))
    }
  }
  const g=new Geometry({attributes:{position:{data:new Float32Array(positions)},origin:{data:new Float32Array(o),instanced:true},form:{data:new Float32Array(f),size:4,instanced:true},habitat:{data:new Float32Array(hab),size:2,instanced:true}},index:new Uint16Array(indices),instances:o.length/3})
  g.bounds={center:[i.x,i.y+i.r*.12,i.z],radius:i.r*1.42};const n=new Node(g,mat);n.name=i.id+' · wind combed meadow';return n
}
