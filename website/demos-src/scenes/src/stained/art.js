import { Geometry, LIGHTS, Node, box, material, normals, translate } from '@clarity-js/gl'

import { roseVolume } from './volume.js'

const TAU=Math.PI*2, CY=2.51, R=1.33, GLAZE=.135
const camera={fov:45.2,near:.08,far:42,position:[0,4.33,7.15],lookAt:[0,1.94,0]}
const stone=0, lead=1, glass=2, floor=3, brass=4, paleStone=5, cavity=6, votive=7

export function paneOnRay(ray){
  if(!ray?.origin || !ray.direction || Math.abs(ray.direction[2])<1e-7)return -1
  const t=(GLAZE-ray.origin[2])/ray.direction[2]
  if(t<0)return -1
  const x=ray.origin[0]+t*ray.direction[0], y=ray.origin[1]+t*ray.direction[1]-CY
  const r=Math.hypot(x,y)
  if(r>R || r<.035)return -1
  return ((Math.round(Math.atan2(x,y)*12/TAU)%12)+12)%12
}
export function paneAt(x,y,aspect,ray){
  if(ray)return paneOnRay(ray)
  const o=camera.position, dy=camera.lookAt[1]-o[1],dz=-o[2],d=Math.hypot(dy,dz)
  const f=dy/d,g=dz/d,t=Math.tan(camera.fov*Math.PI/360),v=(2*y-1)*t
  return paneOnRay({origin:o,direction:[(2*x-1)*t*aspect,f-g*v,g+f*v]})
}

class Mesh {
  positions=[]; kinds=[]; sectors=[]
  triangles(verts,kind,sector=-1){
    for(let i=0;i<verts.length;i+=3){this.positions.push(verts[i],verts[i+1],verts[i+2]);this.kinds.push(kind);this.sectors.push(sector)}
  }
  quad(a,b,c,d,kind,sector=-1){this.triangles([...a,...b,...c,...a,...c,...d],kind,sector)}
  block(x,y,z,w,h,d,kind){this.triangles(translate(box(w,h,d),x,y,z),kind)}
  // Sweep an oval metal or stone moulding around a path in the plane of the wall.
  pipe(path,width,depth,kind,sector=-1,sides=8){
    const closed=Math.hypot(path[0][0]-path.at(-1)[0],path[0][1]-path.at(-1)[1])<.0001
    const rings=path.map(([x,y,z],i)=>{
      const prev=path[i-1]||(closed?path.at(-2):path[0]),next=path[i+1]||(closed?path[1]:path.at(-1))
      const dx=next[0]-prev[0],dy=next[1]-prev[1],l=Math.hypot(dx,dy)||1
      return Array.from({length:sides},(_,k)=>{
        const a=TAU*k/sides;return [x+dy/l*width*Math.cos(a),y-dx/l*width*Math.cos(a),z+depth*Math.sin(a)]
      })
    })
    for(let i=1;i<rings.length;i++)for(let k=0;k<sides;k++){
      const next=(k+1)%sides;this.quad(rings[i-1][k],rings[i][k],rings[i][next],rings[i-1][next],kind,sector)
    }
  }
}
function path(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n))}
function polar(a,r,z){return [r*Math.sin(a),CY+r*Math.cos(a),z]}
function ring(m,r,z,w,d,kind){m.pipe(path(112,t=>polar(TAU*t,r,z)),w,d,kind)}
function rose(m){
  for(let sector=0;sector<12;sector++){
    const a=sector*TAU/12,delta=TAU/24
    for(let i=0;i<12;i++){
      const b=a-delta+i*delta/6,c=b+delta/6;
      m.triangles([0,CY,GLAZE,...polar(c,R,GLAZE),...polar(b,R,GLAZE)],glass,sector)
    }
    const z=.163
    m.pipe([polar(a-delta,.19,z),polar(a-delta,R,z)],.012,.013,lead,sector)
    // Flame-shaped tracery belongs to its radial pane; the two cusps meet at its tip.
    for(const side of [-1,1]){
      m.pipe(path(28,t=>polar(a+side*.164*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.72),.203+.815*t,z+.004)),.014,.014,lead,sector)
      m.pipe(path(20,t=>polar(a+side*.048*Math.sin(Math.PI*t),1.012+.206*t,z)),.010,.011,brass,sector)
    }
    const centre=polar(a+delta,1.104,z)
    m.pipe(path(24,t=>[centre[0]+.068*Math.sin(t*TAU),centre[1]+.068*Math.cos(t*TAU),z]),.011,.011,lead,sector)
    const fleur=polar(a,.48,z)
    m.pipe(path(16,t=>[fleur[0]+.037*Math.sin(t*TAU),fleur[1]+.037*Math.cos(t*TAU),z]),.007,.008,brass,sector)
  }
  for(const [r,w,k] of [[.172,.030,brass],[.209,.010,lead],[.988,.014,lead],[1.245,.016,brass],[1.3,.027,lead]]){
    ring(m,r,.168,w,w*.85,k)
  }
  for(const [r,z,w,d,k] of [[1.342,.112,.041,.096,cavity],[1.386,.162,.057,.071,paleStone],[1.45,.104,.037,.059,stone],[1.491,.118,.031,.077,paleStone],[1.536,.044,.049,.073,stone]]){
    ring(m,r,z,w,d,k)
  }
  // The stonework really surrounds a hole. Its rear face and deep reveals are visible at oblique angles.
  for(let i=0;i<144;i++){
    const a=i*TAU/144,b=(i+1)*TAU/144
    const outer=t=>{
      const x=Math.sin(t),y=Math.cos(t)
      const dist=Math.min(6.8/(Math.abs(x)||.0001),(y>0?6.5-CY:CY)/(Math.abs(y)||.0001))
      return [dist*x,CY+dist*y,0]
    }
    m.quad(polar(a,1.315,0),outer(a),outer(b),polar(b,1.315,0),stone)
    m.quad(polar(a,1.315,-.3),polar(a,1.315,0),polar(b,1.315,0),polar(b,1.315,-.3),cavity)
  }
}
function nave(m){
  m.quad([-8,0,10],[8,0,10],[8,0,-.4],[-8,0,-.4],floor)
  for(const side of [-1,1]){
    const x=side*2.04
    for(const [off,rad,z] of [[0,.139,.195],[.173,.085,.132],[-.16,.071,.155]]){
      m.pipe([[x+off,.19,z],[x+off,2.75,z]],rad,rad,stone,-1,14)
      for(const [y,w,h,d] of [[.18,.38,.20,.38],[.37,.32,.09,.34],[2.67,.39,.09,.42],[2.77,.45,.12,.46]]){
        m.block(x+off,y,z,w*.9,h,d,stone)
      }
    }
    for(const [offset,width,depth,z] of [[0,.121,.105,.20],[.143,.055,.079,.13],[-.125,.048,.061,.18]]){
      m.pipe(path(46,t=>{
        const angle=.992*t
        return [side*((2.035+offset)*Math.cos(angle)-(1.-Math.cos(angle))*2.42),2.79+2.17*Math.sin(angle),z]
      }),width,depth,paleStone)
    }
    for(let j=0;j<9;j++){
      const yy=.49+j*.47,xx=side*(2.71+(j%2)*.31)
      m.block(xx,yy,.077,.52,.068,.14,stone)
    }
    // A quiet side arcade: narrow glazed lancets inset into alternating stone and shadow.
    const sx=side*3.10
    m.block(sx,2.50,.027,.765,2.44,.046,cavity)
    for(const s of [-1,1]){
      const cx=sx+s*.14
      m.block(cx,2.30,.057,.23,1.68,.04,brass)
      m.block(cx,2.31,.085,.191,1.58,.04,glass)
      m.pipe(path(23,t=>[cx+.122*Math.cos(t*Math.PI),3.142+.28*Math.sin(t*Math.PI),.109]),.021,.023,paleStone)
      m.pipe([[cx,1.53,.11],[cx,3.14,.11]],.010,.010,lead)
      for(let j=0;j<5;j++)m.pipe([[cx-.10,1.63+j*.31,.11],[cx+.10,1.63+j*.31,.11]],.010,.010,lead)
    }
    m.block(sx,1.37,.13,.82,.13,.32,paleStone)
    m.block(side*4.38,2.1,.11,.22,4.2,.22,stone)
    m.block(side*3.37,.40,.28,2.15,.14,.52,stone)
  }
  m.block(0,.105,.12,12,.20,.28,stone)
  m.block(0,.220,.134,12,.038,.32,paleStone)
}
const vertex=/* glsl */ `
in vec3 position,normal;in float kind,sector;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vP,vN;out float vK,vI,vDepth;
void main(){vec4 p=modelMatrix*vec4(position,1.);vec4 q=viewMatrix*p;vP=p.xyz;vN=mat3(modelMatrix)*normal;vK=kind;vI=sector;vDepth=-q.z;gl_Position=projectionMatrix*q;}`
const fragment=/* glsl */ `
in vec3 vP,vN;in float vK,vI,vDepth;
uniform vec4 uG0,uG1,uG2,uDesign;uniform vec3 cameraPosition;
out vec4 result;
${LIGHTS}
float hV(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float nV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hV(i),hV(i+vec2(1,0)),f.x),mix(hV(i+vec2(0,1)),hV(i+1.),f.x),f.y);}
float fbV(vec2 p){return .51*nV(p)+.28*nV(p*2.11+8.2)+.14*nV(p*4.36-3.4)+.07*nV(p*8.5+2.1);}
float inkIndex(int s){if(s<4)return uG0[s];if(s<8)return uG1[s-4];return uG2[s-8];}
vec3 gelV(float i){if(i<.5)return vec3(.032,.29,.92);if(i<1.5)return vec3(.81,.044,.063);if(i<2.5)return vec3(.95,.49,.053);if(i<3.5)return vec3(.035,.69,.36);return vec3(.465,.202,.71);}
int sectorV(vec2 p){return int(mod(floor(atan(p.x,p.y)*1.909859+.5)+12.,12.));}
float wireV(vec2 p){float r=length(p),ang=atan(p.x,p.y),w=abs(fract(ang*1.909859+.5)-.5)*.523599;
 float radial=abs(w-.261799)*r;
 float cusp=.164*pow(max(.0,sin(clamp((r-.203)/.815,0.,1.)*3.141593)),.72);
 float petal=abs(w-cusp)*r+(1.-step(.203,r)*step(r,1.018));
 return min(min(radial,petal),min(min(abs(r-.19),abs(r-.988)),abs(r-1.245)));}
vec3 glazing(vec2 p,int s){
 float r=length(p),a=atan(p.x,p.y);
 float ripple=fbV(p*vec2(13.,9.)+2.*fbV(p*4.));
 float fold=sin(11.*p.y+4.8*fbV(p*5.)+2.3*cos(5.*p.x));
 float flow=fbV(vec2(p.x*8.0+3.4*ripple,p.y*3.+fold));
 float seed=inkIndex(s);vec3 gel=gelV(seed);
 float edge=abs(fract(a*1.909859+.5)-.5)*.523599;
 float cusp=.164*pow(max(0.,sin(clamp((r-.203)/.815,0.,1.)*3.14159)),.72);
 float leaf=step(.203,r)*step(r,1.018)*(1.-smoothstep(cusp-.011,cusp+.011,edge));
 gel=mix(gel*.57,mix(gel,vec3(.92,.783,.463),.075)*1.11,leaf);
 if(r<.173){gel=vec3(.99,.57,.134)*(1.+.17*cos(a*8.));}
 if(r>1.245){gel=mix(gel,vec3(.72,.58,.33),.54);}
 vec3 c=gel*(.68+.50*ripple+.22*fold+.49*flow);
 float thread=pow(max(0.,1.-abs(sin(p.x*30.+13.*flow+6.*ripple))),12.);
 c+=vec3(.12,.091,.052)*thread;
 return max(c,vec3(0.));
}
void main(){
 vec3 p=vP,N=normalize(vN),V=normalize(cameraPosition-p);float k=vK;
 vec2 local=vec2(p.x,p.y-2.51);vec3 c;
 float intensity=.34+1.20*clamp(uDesign.z,0.,1.),sun=uDesign.y*.01745329;
 if(k>1.5 && k<2.5){
   if(vI<-.5){c=vec3(.055,.174,.245)*(.52+.96*fbV(p.xy*8.));}
   else{
    int s=int(vI+.1);c=glazing(local,s)*intensity;
    float r=length(local);float mark=abs(float(s)-uDesign.x)<.1?1.:0.;
    float bevel=(1.-smoothstep(.00,.040,wireV(local)))*.22;
    c+=vec3(.17,.14,.093)*bevel;
    c+=vec3(.48,.375,.187)*mark*(1.-smoothstep(.003,.022,abs(r-1.276)));
    float spark=pow(max(0.,sin(p.y*127.+4.*sin(p.x*37.))),22.)*smoothstep(.65,.92,nV(p.xy*33.));
    c+=vec3(.22,.18,.14)*spark;
   }
 }else if(k>2.5&&k<3.5){
   vec2 tile=p.xz*vec2(1.07,1.64);tile.x+=.5*mod(floor(tile.y),2.);
   vec2 edge=min(fract(tile),1.-fract(tile));
   float joint=1.-smoothstep(.0,.035,min(edge.x,edge.y));
   float stoneTone=.21+.10*hV(floor(tile))+.13*fbV(p.xz*6.);
   c=vec3(.86,.79,.71)*stoneTone*(1.-.57*joint)*.48;
   float depth=.351+.059*cos(sun);
   float height=(p.z-.08)/depth;
   vec2 spot=vec2(p.x-height*.58*sin(sun),height-2.51);
   float radius=length(spot);
   vec2 drift=vec2(nV(p.xz*vec2(4.,6.))-.5,nV(p.xz*vec2(5.,3.)+8.)-.5);
   spot+=.055*drift;
   float sectorPos=mod(atan(spot.x,spot.y)*1.909859+12.5,12.);
   int s=int(floor(sectorPos)),prev=int(mod(float(s)+11.,12.)),next=int(mod(float(s)+1.,12.));
   float frac=fract(sectorPos);
   vec3 ca=mix(gelV(inkIndex(prev)),gelV(inkIndex(s)),smoothstep(-.13,.13,frac));
   ca=mix(ca,gelV(inkIndex(next)),smoothstep(.86,1.14,frac));
   ca=mix(ca,vec3(.93,.58,.21),.55*(1.-smoothstep(.07,.28,radius)));
   float trans=1.-smoothstep(1.13,1.46,radius);
   float wireShade=.71+.29*smoothstep(.0,.095,wireV(spot));
   float fleck=fbV(p.xz*vec2(13.,30.)),stonePatch=.40+.70*fleck;
   c+=ca*trans*wireShade*stonePatch*intensity*(1.-.45*joint)*(.83+.23*sin(spot.y*4.));
   c+=ca*(1.-smoothstep(.96,1.82,radius))*.084*intensity;
   c*=.82+.19*smoothstep(.03,.49,p.z);
 }else if(k>.5&&k<1.5 || k>3.5&&k<4.5){
   float gilt=step(3.5,k);
   vec3 base=mix(vec3(.076,.095,.103),vec3(.331,.215,.095),gilt);
   float edge=max(0.,dot(N,normalize(vec3(-.48,.71,.64))));
   float glint=pow(max(0.,dot(normalize(V+normalize(vec3(-.4,.57,.72))),N)),18.);
   c=base*(.42+.64*edge)+vec3(.65,.57,.41)*glint*(.45+.55*uDesign.w);
 }else{
   vec2 surf=p.xy+.34*p.zy;vec2 brick=surf*vec2(1.15,2.86);
   brick.x+=.5*mod(floor(brick.y),2.);
   vec2 edge=min(fract(brick),1.-fract(brick));float joint=1.-smoothstep(.01,.047,min(edge.x,edge.y));
   float tex=fbV(surf*3.1);
   float vein=fbV(vec2(surf.x*2.3+.65*tex,surf.y*7.3));
   float age=.77+.20*vein+.025*nV(surf*48.);
   vec3 limestone=mix(vec3(.130,.139,.150),vec3(.305,.272,.227),tex)*age;
   if(k>4.5&&k<5.5)limestone*=1.28;
   if(k>5.5)limestone*=.21;
   float front=p.z<.055?1.:.18;
   limestone*=1.-joint*.29*front;
   float nv=dot(N,normalize(vec3(-.38,.65,.65)));float shadeLight=.28+.66*max(.04,nv);
   if(front>.8)shadeLight=.77;
   float global=.59+.34*exp(-abs(p.x)*.50)+.043*p.y;
   float radius=length(local);
   // The projecting archivolts, columns and sill cast longer shadows on their right returns.
   float archShadow=exp(-abs(length(local+vec2(-.042,.060))-1.59)*13.);
   float pillarShadow=exp(-abs(abs(p.x-.066)-2.10)*11.)*step(p.y,2.81);
   float sillShadow=exp(-abs(p.y-.095)*19.);
   float occlusion=1.-front*(.48*archShadow+.32*pillarShadow+.19*sillShadow);
   c=limestone*shadeLight*global*max(.29,occlusion);
   float bounce=exp(-abs(radius-1.38)*5.0);
   c+=gelV(inkIndex(sectorV(local)))*bounce*.039*intensity;
   c+=vec3(.019,.014,.009)*max(.0,nv);

 }
 result=vec4(finish(max(c,vec3(0.)),vDepth),1.);
}`
export function sculpt(lights){
  const m=new Mesh();rose(m);nave(m)
  const vertices=new Float32Array(m.positions)
  const geo=new Geometry({attributes:{position:{data:vertices},normal:{data:normals(vertices)},kind:{data:new Float32Array(m.kinds),size:1},sector:{data:new Float32Array(m.sectors),size:1}}})
  const uG0={value:[0,1,2,3]},uG1={value:[4,0,1,2]},uG2={value:[3,4,0,1]},uDesign={value:[0,15,.75,0]}
  const root=new Node(geo,material({vertex,fragment,uniforms:{...lights.uniforms,uG0,uG1,uG2,uDesign},cull:'none'}))
  root.name='Rose window, lead cames and the stone floor its coloured light falls on'
  return {root,camera,volume:roseVolume(),particles:{position:[0,1.9,.85],spread:[1.6,1.1,.58],velocity:[.035,-.018,.019],velocitySpread:[.025,.025,.014]},lighting:{background:'#34312d'},lens:{exposure:1.01,bloom:.18,threshold:1.05},
    update(p){const arr=p.panes;if(arr?.length===12){uG0.value=arr.slice(0,4);uG1.value=arr.slice(4,8);uG2.value=arr.slice(8,12)}
      uDesign.value=[p.selected??0,p.sun??0,p.brightness??.75,p.soldered?1:0]},
    dispose(){geo.dispose()}}
}
