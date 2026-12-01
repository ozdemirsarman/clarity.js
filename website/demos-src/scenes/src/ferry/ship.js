// The launch is built in a ship-local frame. Length runs along X, the waterline is Y=0,
// and port is -Z. Rigid details are merged by surface so deck furniture stays inexpensive.
import {
  Node, Geometry, CASTS, LIGHTS, material, basic, standard, linear, normals,
  box, cylinder, sphere, torus, scale, translate, rotateX, rotateZ,
} from '@clarity-js/gl'

const palette = {
  hull: '#16414a', hullDark: '#132d35', hullLight: '#254e53', redOxide: '#9b4338',
  cream: '#fff0c8', ivory: '#f7e4bc', brass: '#dfac5f', black: '#202f35',
  mahogany: '#8b533b', varnish: '#b57548', iron: '#344249', bone: '#e9dcc0',
}
const TAU = Math.PI * 2
const tinted = new Map()
function tint(color) {
  if (Array.isArray(color)) return color
  if (!tinted.has(color)) tinted.set(color, linear(color))
  return tinted.get(color)
}

class Batch {
  constructor() { this.points = []; this.colors = [] }
  add(tris, color) {
    const rgb = tint(color)
    for (let i = 0; i < tris.length; i += 3) {
      this.points.push(tris[i], tris[i + 1], tris[i + 2])
      this.colors.push(rgb[0], rgb[1], rgb[2])
    }
  }
  box(x, y, z, w, h, d, color) { this.add(translate(box(w, h, d), x, y, z), color) }
  ellipsoid(x, y, z, rx, ry, rz, color) {
    this.add(translate(scale(sphere(1, 2), rx, ry, rz), x, y, z), color)
  }
  node(surf, shade = 0, casts = false) {
    const positions = new Float32Array(this.points)
    const geometry = new Geometry({ attributes: {
      position: { data: positions }, normal: { data: normals(positions, shade) },
      color: { data: new Float32Array(this.colors) },
    } })
    const node = new Node(geometry, surf)
    if (casts) node.layers |= CASTS
    return node
  }
}
function quad(a,b,c,d) { return [...a,...b,...c,...a,...c,...d] }
function rod(batch, a, b, radius, color, sides = 7, top = radius) {
  const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2], length=Math.hypot(dx,dy,dz)
  if (length < 0.0001) return
  const vx=dx/length, vy=dy/length, vz=dz/length
  // Two unit vectors perpendicular to the rod. A cylinder is authored round local Y.
  const n=Math.hypot(vx, vz), xx=n > 0.0001 ? vz/n : 1, xz=n > 0.0001 ? -vx/n : 0
  const zx=-xz*vy, zy=xz*vx-xx*vz, zz=xx*vy
  const tris=cylinder(radius,length,sides,{top})
  for (let i=0; i<tris.length; i+=3) {
    const x=tris[i], y=tris[i+1]+length/2, z=tris[i+2]
    tris[i]=a[0]+x*xx+y*vx+z*zx
    tris[i+1]=a[1]+y*vy+z*zy
    tris[i+2]=a[2]+x*xz+y*vz+z*zz
  }
  batch.add(tris,color)
}
function sagRope(batch, a, b, drop, width, color, count=9) {
  let prev=a
  for(let i=1;i<=count;i++){
    const f=i/count
    const p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f-Math.sin(f*Math.PI)*drop,a[2]+(b[2]-a[2])*f]
    rod(batch,prev,p,width,color,5); prev=p
  }
}
function breadth(u) {
  const a=Math.abs(u)
  return (1 - Math.min(1, a)**3.25)**0.80
}
function sheer(u) { return .10 * Math.abs(u)**2.6 + .22 * Math.max(0,u)**5 }
function outline(u,y,width,length) {
  const rake=.66*Math.max(0,.65-y)*Math.max(0,u)**4
  return [u*length-rake, y+sheer(u), width*breadth(u)]
}
function hullSkin(paint) {
  const bands=[
    [-.49,.40,5.00,palette.redOxide],[-.22,.82,5.31,palette.redOxide],
    [-.045,1.08,5.43,palette.hullDark],[.08,1.19,5.48,palette.hull],
    [.36,1.32,5.52,palette.hullLight],[.49,1.367,5.53,palette.hull],
    [.525,1.379,5.53,palette.cream],[.553,1.385,5.53,palette.hullDark],
    [.60,1.39,5.53,palette.hull],[.64,1.397,5.53,palette.cream],
  ]
  for (const side of [-1,1]) {
    const pt=(u,b)=>{ const p=outline(u,b[0],b[1],b[2]); p[2]*=side; return p }
    for (let s=0;s<48;s++) {
      const u=s/24-1, v=(s+1)/24-1
      for(let k=0;k<bands.length-1;k++){
        const a=pt(u,bands[k]), b=pt(v,bands[k]), c=pt(v,bands[k+1]), d=pt(u,bands[k+1])
        paint.add(side>0?quad(a,b,c,d):quad(b,a,d,c),bands[k][3])
      }
    }
  }
}
function deck(batch, { halfLength, halfBeam, y, height, top, edge, offset=0, sheerScale=0, expo=3.25 }) {
  const edgePt=(u,h,sign)=>[offset+u*halfLength,y+height*h+sheer(u)*sheerScale,sign*halfBeam*(1-Math.abs(u)**expo)**.8]
  for (let i=0;i<48;i++){
    const u=i/24-1, v=(i+1)/24-1
    const a=edgePt(u,1,1), b=edgePt(v,1,1), c=edgePt(v,1,-1), d=edgePt(u,1,-1)
    batch.add(quad(a,b,c,d),top)
    batch.add(quad(edgePt(u,0,1),edgePt(v,0,1),b,a),edge)
    batch.add(quad(edgePt(v,0,-1),edgePt(u,0,-1),d,c),edge)
    batch.add(quad(edgePt(v,0,1),edgePt(u,0,1),edgePt(u,0,-1),edgePt(v,0,-1)),edge)
  }
}
// Recessed glass is a few centimetres inside each wood-and-enamel opening. A pane has
// its own warm ceiling pool, far window and shadows below seat height, viewed through
// a grazing reflection. UVs run in cabin space, so light stays with each room as it moves.
class CabinPanes {
  constructor() { this.p=[]; this.uv=[]; this.style=[] }
  add(a,b,bottom,top,seed,kind) {
    const point=(u,h)=>[a[0]+(b[0]-a[0])*u,bottom+(top-bottom)*h,a[1]+(b[1]-a[1])*u]
    const corners=[[0,0],[1,0],[1,.92],[.96,1],[.04,1],[0,.92]]
    for(let i=1;i<corners.length-1;i++)
      for(const [u,h] of [corners[0],corners[i],corners[i+1]]) {
        this.p.push(...point(u,h));this.uv.push(u,h);this.style.push(seed,kind)
      }
  }
  node(lights) {
    const geometry=new Geometry({attributes:{position:{data:new Float32Array(this.p)},uv:{size:2,data:new Float32Array(this.uv)},pane:{size:2,data:new Float32Array(this.style)}}})
    const shader=material({cull:'none',uniforms:{...lights.uniforms},vertex:`
      in vec3 position; in vec2 uv; in vec2 pane; out vec2 st; out vec2 style; out float depth;out vec3 worldP;
      uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
      void main(){st=uv;style=pane;vec4 w=modelMatrix*vec4(position,1.);worldP=w.xyz;vec4 e=viewMatrix*w;depth=-e.z;gl_Position=projectionMatrix*e;}`,
      fragment:`${LIGHTS}
      in vec2 st; in vec2 style; in float depth; in vec3 worldP; uniform vec3 cameraPosition; out vec4 o;
      void main(){
        vec2 q=st; float seed=style.x;bool bridge=style.y>.5;
        float r=fract(sin(seed*7.39)*39.574);float lamp=0.31+0.4*r;
        float curtain=smoothstep(.10,.14,q.x+sin(q.y*3.)*.022);
        vec3 base=mix(vec3(.022,.033,.029),vec3(.39,.145,.035),q.y);
        float back=step(.20,q.y)*step(q.y,.66)*step(.08,q.x)*step(q.x,.94);
        base=mix(base,vec3(.112,.050,.019)+r*vec3(.23,.084,.017),back*.84);
        float falloff=exp(-length((q-vec2(lamp,.83))*vec2(2.7,2.1))*3.8);
        base+=falloff*mix(vec3(1.38,.438,.064),vec3(3.13,1.07,.17),r);
        float bulb=1.-smoothstep(.014,.052,length((q-vec2(lamp,.816))*vec2(1.0,1.6)));
        base+=vec3(3.2,1.57,.40)*bulb;
        base+=vec3(.30,.096,.017)*exp(-length((q-vec2(.71,.40))*vec2(3.,1.9))*2.7);
        float chair=step(.075,q.y)*step(q.y,.27+.03*sin(q.x*4.+seed))*smoothstep(.01,.12,q.x)*smoothstep(.99,.87,q.x);
        base=mix(base,vec3(.115,.046,.019),chair*.74);
        float gaze=normalize(cameraPosition-worldP).x;
        float sweep=1.-smoothstep(.08,.22,abs(q.x+q.y*.23+gaze*.11-(.30+.34*r)));
        base+=vec3(.065,.109,.124)*sweep*(.46+.54*q.y);
        base*=.65+.49*r;
        if(bridge)base=mix(base*.36,vec3(.045,.062,.067)+vec3(.072,.084,.084)*q.y+sweep*vec3(.047,.066,.079),.79);
        base=mix(base,vec3(.38,.17,.056), (1.-curtain)*(.42+.35*r));
        float edge=smoothstep(0.,.065,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
        o=vec4(finish(base*(.42+.58*edge),depth),1.);
      }`})
    return new Node(geometry,shader)
  }
}
function cabinRow(paint,metal,glass,panes,a,b,y0,y1,bays,kind,sideSeed){
  // a and b are wall endpoints in XZ. The normal points out of the cabin.
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len,nx=-tz,nz=tx
  const at=(d,h,push=0)=>[a[0]+tx*d+nx*push,h,a[1]+tz*d+nz*push]
  const slab=(l,r,bt,tp,push,color)=>{
    const v0=at(l,bt,push),v1=at(r,bt,push),v2=at(r,tp,push),v3=at(l,tp,push)
    paint.add(quad(v0,v1,v2,v3),color)
  }
  const sill=kind?y0+.47:y0+.19, head=y1-(kind?.138:.098)
  slab(0,len,y0,sill,.014,kind?'#e5d9c0':'#eddfc3')
  slab(0,len,head,y1,.014,'#f5e8cc')
  for(const h of [y0+.056,sill-.055]) rod(paint,at(0,h,.021),at(len,h,.021),.009,'#beae90',5)
  rod(metal,at(0,sill,.028),at(len,sill,.028),.014,palette.brass,7)
  for(let i=0;i<bays;i++){
    const span=len/bays, l=i*span+.045,r=(i+1)*span-.045, inset=-.081, seed=sideSeed+i
    slab(i*span-.004,l+.005,sill,head,.014,'#f0e4c8')
    slab(r-.005,(i+1)*span+.004,sill,head,.014,'#f0e4c8')
    for(const d of [l,r]){
      rod(paint,at(d,sill,.008),at(d,head-.02,.008),.020,'#795134',7)
      paint.add(quad(at(d,sill,inset),at(d,head,inset),at(d,head,.012),at(d,sill,.012)),'#ae8d66')
    }
    paint.add(quad(at(l,sill,inset),at(l,sill,.012),at(r,sill,.012),at(r,sill,inset)),'#b0804d')
    paint.add(quad(at(l,head,inset),at(r,head,inset),at(r,head,.012),at(l,head,.012)),'#664838')
    const p=at(l-.006,0,inset),q=at(r+.006,0,inset)
    panes.add([p[0],p[2]],[q[0],q[2]],sill-.006,head+.006,seed,kind)
    rod(paint,at(l,sill,.014),at(r,sill,.014),.015,'#84593a',6)
    rod(paint,at(l,head,.015),at(r,head,.015),.019,'#79563c',6)
    const transom=kind?head-.073:head-.088
    rod(metal,at(l,transom,-.010),at(r,transom,-.010),.012,'#967551',5)
    if(kind===0 && i%3===1) rod(metal,at((l+r)*.5,sill,-.006),at((l+r)*.5,transom,-.006),.010,'#745a40',5)
    if(i%3===0 && kind===0) {
      const x=at((l+r)*.5,head+.029,.031)
      glass.ellipsoid(x[0],x[1],x[2],.025,.018,.025,[1.2,.59,.18])
    }
  }
}
function hullAndCabins(paint, metal, glass, panes) {
  deck(paint,{halfLength:5.54,halfBeam:1.404,y:.635,height:.057,top:palette.varnish,edge:palette.cream,sheerScale:1})
  for(let j=-12;j<=12;j++){
    const z=j*.105, length=5.51*(1-(Math.abs(z)/1.40)**1.25)**(1/3.25)
    let prev=null
    for(let k=0;k<=15;k++){
      const x=-length+2*length*k/15,p=[x,.695+sheer(x/5.54),z]
      if(prev)rod(paint,prev,p,.0045,'#805039',4)
      prev=p
    }
  }
  // Lower saloon extends nearly to the shell. A bevelled end makes the foredeck readable.
  const bay=1.125, corners=[[-3.93,bay],[3.16,bay],[3.55,.91],[3.55,-.91],[3.16,-bay],[-3.93,-bay],[-4.19,-.87],[-4.19,.87]]
  const n=[15,1,4,1,15,1,4,1]
  for(let i=0;i<corners.length;i++)cabinRow(paint,metal,glass,panes,corners[i],corners[(i+1)%corners.length],.690,1.49,n[i],0,i*17+3)
  deck(paint,{halfLength:4.55,halfBeam:1.28,y:1.475,height:.075,top:'#ad825c',edge:'#fff0cc',offset:-.16,expo:6.4})
  // Cantilevered aft promenade: dark real recess behind its lit arcade, scalloped canopy and posts.
  for(const s of [-1,1]){
    const z=s*1.095
    paint.box(-1.62,1.59,z,4.84,.073,.052,'#e4d3b4')
    paint.box(-1.62,2.19,z,4.84,.067,.062,'#f3dfbc')
    paint.box(-1.62,1.839,s*.52,4.98,.55,.047,'#6d4d37')
    for(let j=0;j<10;j++){
      const x=-3.90+j*.50
      paint.box(x,1.866,z,.042,.625,.048,palette.bone)
      paint.box(x,2.115,z,.064,.086,.063,'#aa845d')
      paint.box(x,1.579,z,.066,.102,.066,palette.bone)
      for(const side of [-1,1]){
        rod(paint,[x,2.060,z],[x+side*.080,2.167,z],.0175,'#dfcda9',6)
        rod(paint,[x+side*.06,2.147,z],[x+side*.135,2.17,z],.0135,'#ead8b7',5)
      }
      const roomX=x+.22
      const p0=[roomX-.188,s*.575],p1=[roomX+.188,s*.575]
      panes.add(s>0?p0:p1,s>0?p1:p0,1.69,2.112,31+j+(s>0?0:2),0)
      paint.box(roomX,1.724,s*.72,.35,.071,.18,'#aa713f')
      paint.box(roomX,1.789,s*.66,.35,.128,.038,'#986440')
      if(j%2===0){
        metal.box(x+.16,2.134,s*.91,.038,.072,.040,'#574a3b')
        glass.ellipsoid(x+.16,2.077,s*.91,.034,.028,.033,[3.7,1.79,.55])
      }
    }
    const ztop=s*1.11
    rod(paint,[-3.96,1.861,ztop],[.7,1.861,ztop],.020,'#9d5b38')
    rod(metal,[-3.96,1.72,ztop],[.7,1.72,ztop],.009,'#c6ad86')
  }
  deck(paint,{halfLength:2.80,halfBeam:1.235,y:2.198,height:.067,top:'#a7a59b',edge:'#fff0d0',offset:-1.60,expo:7.2})
  // The bridge has high ivory coamings and wrap-around smoked glass, with outward-canted wings.
  const bridge=[[.80,.81],[2.86,.81],[3.35,.57],[3.35,-.57],[2.86,-.81],[.80,-.81]]
  const windows=[5,1,3,1,5,4]
  for(let i=0;i<bridge.length;i++)cabinRow(paint,metal,glass,panes,bridge[i],bridge[(i+1)%bridge.length],1.54,2.53,windows[i],1,i+43)
  deck(paint,{halfLength:1.53,halfBeam:.955,y:2.52,height:.072,offset:2.04,top:'#b7b6a7',edge:'#f2e4c5',expo:7.5})
  for(const s of [-1,1]) {
    for(let i=0;i<4;i++) paint.box(1.06+i*.45,1.68,s*.83,.317,.088,.013,'#d8c7ab')
    for(let i=0;i<2;i++){
      const x=.85+i*2.30
      metal.box(x,2.443,s*.844,.044,.067,.028,palette.brass)
      glass.ellipsoid(x,2.403,s*.851,.029,.025,.021,[2.38,1.18,.40])
    }
    // Door leaves along the shell flank, including their wood panels, glazing and handle.
    const x=-3.42, z=s*1.147
    paint.box(x,.976,z,.249,.524,.034,'#8c6646')
    for(const d of [-.06,.06]){
      paint.box(x+d,.863,z+s*.021,.090,.155,.015,'#a98054')
      glass.box(x+d,1.09,z+s*.021,.088,.168,.015,[.33,.23,.12])
    }
    metal.box(x+.078,.985,z+s*.040,.043,.012,.015,palette.brass)
    for(let i=0;i<15;i++){
      const x=-3.75+i*.49,z=s*1.327*breadth(x/5.52)
      rod(metal,[x,.380,z-s*.007],[x,.380,z+s*.010],.034,'#a79066',12)
      rod(glass,[x,.380,z+s*.011],[x,.380,z+s*.014],.026,i%4===0?[.39,.23,.10]:[.044,.063,.061],12)
    }
    // A raised raking forecastle breaks the former blunt silhouette.
    for(let i=0;i<18;i++){
      const u=.63+.37*i/18, v=.63+.37*(i+1)/18
      const at=(u,top)=>{const x=u*5.53;return [x,.692+sheer(u)+(top? .028+.26*((u-.63)/.37):0),s*1.394*breadth(u)]}
      const a=at(u,false),b=at(v,false),c=at(v,true),d=at(u,true)
      paint.add(s>0?quad(a,b,c,d):quad(b,a,d,c),i%6===0?'#244148':'#213c43')
      rod(metal,d,c,.017,'#d6b88a',6)
    }
  }
}
function rails(paint,metal) {
  // Shaped uprights and two-tier rails follow each deck edge all the way around.
  for (const [length,width,y,h,shape] of [[5.40,1.365,.70,.30,3.25],[4.41,1.28,1.475,.30,6.4]]) {
    for(const side of [-1,1]){
      let prev=null
      for(let i=0;i<=34;i++){
        const u=i/17-1, x=length*u
        const z=side*width*(1-Math.abs(u)**shape)**.80
        const base=y+(y<1?sheer(u):0)
        const gap=(y<1 && ((x>-4.10&&x<3.51) || x>4.07)) || (y>1 && x>-.30&&x<3.44)
        const p=[x,base+h,z], m=[x,base+h*.52,z]
        if(!gap) {
          rod(paint,[x,base,z],p,.0125,palette.bone,5)
          if(prev) { rod(paint,prev[0],p,.0175,palette.varnish,6); rod(metal,prev[1],m,.009,palette.bone,5) }
        }
        prev=gap?null:[p,m]
      }
    }
  }
  for(const x of [-4.76,4.76]) for(const s of [-1,1]) {
    const z=s*.37, y=.76+sheer(x/5.54)
    rod(metal,[x,y,z],[x,y+.162,z],.065,palette.iron,12)
    rod(metal,[x,y+.14,z],[x,y+.176,z],.089,palette.black,12)
  }
}
function funnelAndRig(paint,metal,glass) {
  const stack=(height, radius, color, bottom, top=radius)=>{
    const tris=scale(cylinder(radius,height,44,{top}),1.42,1,1.08)
    for(let i=0;i<tris.length;i+=3) tris[i]+=-.11*(tris[i+1]+height/2+bottom-1.5)
    paint.add(translate(tris,-.42,bottom+height/2,0),color)
  }
  stack(.14,.40,palette.iron,1.47,.37)
  stack(1.17,.293,'#e6a936',1.59,.268)
  stack(.073,.31,'#f3d598',1.67)
  stack(.063,.284,'#522d2e',2.38)
  stack(.11,.287,'#f4dfac',2.44)
  stack(.052,.286,'#9c4430',2.554)
  stack(.345,.284,'#222e34',2.608,.277)
  stack(.056,.312,'#394244',2.952)
  stack(.018,.253,'#101e22',3.009)
  // Engine-room skylight with ribbed glazing.
  paint.box(.68,1.57,0,.82,.18,.54,palette.mahogany)
  glass.box(.68,1.68,0,.74,.035,.48,[.76,.41,.18])
  for(let i=0;i<6;i++) paint.box(.34+i*.136,1.705,0,.025,.023,.49,palette.brass)
  // Slender masts, spreaders, steadying wire and deep-sagged antenna span.
  for(const [x,bottom,height,lean] of [[3.48,1.47,3.35,.12],[-3.75,1.47,3.1,-.11]]) {
    const point=[x+lean,height,0]
    rod(paint,[x,bottom,0],point,.039,palette.varnish,10,.014)
    rod(metal,[point[0],height-.045,0],[point[0],height+.044,0],.024,palette.brass,9)
    rod(metal,[x+lean*.65,height-.67,-.36],[x+lean*.65,height-.67,.36],.013,palette.bone,7)
    for(const side of [-1,1]) {
      sagRope(metal,[x+lean*.72,height-.60,side*.30],[x-.42,1.49,side*.99],.045,.008,palette.iron)
      sagRope(metal,[x+lean*.86,height-.24,0],[x*.52,1.50,side*.95],.062,.006,palette.iron)
    }
    sagRope(metal,point,[x>0?5.26:-5.17,1.02,0],.055,.008,palette.iron)
    glass.ellipsoid(x+lean*.84,height-.35,0,.055,.064,.055,[2.3,1.39,.53])
  }
  sagRope(metal,[-3.86,3.06,0],[3.60,3.31,0],.47,.0085,'#474d49',22)
  const spanY=x=>3.06+.25*((x+3.86)/7.46)-Math.sin(Math.PI*((x+3.86)/7.46))*.47
  for(let i=0;i<15;i++){
    const x=-3.57+i*.493, y=spanY(x)
    rod(metal,[x,y,0],[x,y-.043,0],.009,'#3d4848',5)
    glass.ellipsoid(x,y-.063,0,.025,.031,.025,[3.1,1.45,.44])
  }
  // Cork lifebuoys have four white webbing bands, and dark fenders hang off the shell.
  for(const side of [-1,1]){
    for(const x of [-3.04,.26,2.72]) {
      const y=1.12, z=side*1.185, ring=rotateX(torus(.108,.032,24,7),Math.PI/2)
      paint.add(translate(ring,x,y,z),'#f06b3e')
      for(let k=0;k<4;k++){
        const angle=Math.PI*.25+k*Math.PI*.5
        paint.add(translate(rotateZ(box(.071,.044,.066),angle),x+.106*Math.cos(angle),y+.106*Math.sin(angle),z),palette.cream)
      }
    }
    for(const x of [-3.86,-2.12,1.89,3.72]){
      const z=(1.37*breadth(x/5.53)+.024)*side
      sagRope(metal,[x-.11,.688+sheer(x/5.53),z-.06*side],[x,.39,z],.029,.008,palette.mahogany)
      paint.ellipsoid(x,.316,z,.078,.17,.063,palette.black)
    }
    glass.ellipsoid(3.2,1.83,side*.68,.055,.051,.04,side>0?[.018,1.74,.68]:[2.2,.044,.020])
  }
}
// Marine enamel has a broad soft reflection under a low sun. Riveted plates, run-off
// under the bulwark, and a thin damp edge give the shell its own surface at close range.
function enamel(lights) {
  return material({uniforms:{...lights.uniforms},vertex:`
    in vec3 position;in vec3 normal;in vec3 color;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;
    out vec3 local;out vec3 worldP;out vec3 worldN;out vec3 coat;out float depth;
    void main(){local=position;coat=color;vec4 w=modelMatrix*vec4(position,1.);worldP=w.xyz;
      worldN=mat3(modelMatrix)*normal;vec4 e=viewMatrix*w;depth=-e.z;gl_Position=projectionMatrix*e;}`,
    fragment:`${LIGHTS}
    in vec3 local;in vec3 worldP;in vec3 worldN;in vec3 coat;in float depth;
    uniform vec3 cameraPosition;out vec4 o;
    float hash(float n){return fract(sin(n*54.51)*445.431);}
    void main(){
      vec3 N=normalize(worldN),V=normalize(cameraPosition-worldP);
      float strake=floor((local.y+.08)/.188);
      vec2 grid=vec2(local.x*1.55+mod(strake,2.)*.46,(local.y+.08)/.188);
      vec2 f=fract(grid);vec2 edges=min(f,1.-f);
      float seam=1.-smoothstep(.003,.021,min(edges.x,edges.y*.53));
      float plate=.94+.12*hash(floor(grid.x)+strake*37.);
      float drip=pow(.5+.5*sin(local.x*53.5+sin(local.x*17.6)),14.)*smoothstep(.06,.52,local.y);
      float waterline=(1.-smoothstep(.04,.17,local.y))*.28;
      vec3 pigment=coat*plate*(1.-seam*.17)*(1.-waterline);
      pigment=mix(pigment, vec3(.072,.049,.031),drip*.14);
      vec3 lit=shade(pigment,N,worldP,V,.37-waterline*.22,.26,sunShadow(worldP,N));
      float fres=pow(1.-max(dot(V,N),0.),3.2);
      lit+=fres*vec3(.095,.112,.113);
      o=vec4(finish(lit,depth),1.);
    }`})
}
function deckGear(paint,metal,glass) {
  // Rolled metal bridge roof with tiny raised seams and a working searchlight.
  for(let i=-3;i<=3;i++)
    rod(metal,[1.05,2.597,i*.157],[3.09,2.597,i*.157],.007,'#9b9989',5)
  for(const s of [-1,1]){
    const x=1.19,z=s*.515
    rod(metal,[x,2.59,z],[x,2.748,z],.044,palette.cream,12)
    paint.ellipsoid(x,2.755,z,.105,.037,.105,palette.ivory)
    rod(metal,[2.98,2.59,s*.20],[2.98,2.745,s*.20],.028,palette.brass,8)
    rod(paint,[2.89,2.747,s*.20],[3.066,2.748,s*.20],.090,palette.iron,20)
    rod(metal,[3.045,2.748,s*.20],[3.071,2.748,s*.20],.095,palette.brass,20)
    rod(glass,[3.070,2.748,s*.20],[3.078,2.748,s*.20],.074,[2.7,1.50,.53],20)
    // Canvas covers lap over the gunwales, held by three visible leather lashings.
    const bx=-2.12,bz=.69*s,shape=[]
    for(let i=0;i<20;i++) {
      const u=i/10-1,v=(i+1)/10-1
      const pt=(u,layer,sign)=>[bx+u*.96,2.30+.072*u*u+[0,.125,.185][layer],
        bz+sign*[.089,.20,.13][layer]*Math.sqrt(Math.max(0,1-u*u))]
      for(const side of [-1,1])for(let lay=0;lay<2;lay++){
        const a=pt(u,lay,side),b=pt(v,lay,side),c=pt(v,lay+1,side),d=pt(u,lay+1,side)
        const band=side>0?quad(a,b,c,d):quad(b,a,d,c)
        if(lay) paint.add(band,'#d3c6ae');else shape.push(...band)
      }
      paint.add(quad(pt(u,2,1),pt(v,2,1),pt(v,2,-1),pt(u,2,-1)),'#c6c6b7')
    }
    paint.add(shape,'#996947')
    for(const x of [bx-.56,bx,bx+.56]){
      rod(metal,[x,2.495,bz-.16],[x,2.495,bz+.16],.013,'#78776a')
      rod(metal,[x,2.48,bz+.16],[x,2.39,bz+.20],.011,'#78776a')
    }
    for(const x of [bx-.62,bx+.62]){ 
      rod(metal,[x,2.27,s*.93],[x,2.53,s*.98],.019,palette.bone)
      rod(metal,[x,2.53,s*.98],[x,2.58,s*.76],.019,palette.bone)
    }
  }
  paint.box(2.07,2.609,.03,.36,.04,.27,palette.mahogany)
  glass.box(2.07,2.633,.03,.315,.009,.22,[.21,.29,.29])
  for(const x of [2.01,2.13]) metal.box(x,2.642,.03,.012,.012,.22,palette.brass)
  for(const x of [-4.34,4.35]){
    const z=.13, y=.715+sheer(x/5.54)
    for(let k=0;k<4;k++)
      paint.add(translate(scale(torus(.118+k*.019,.009,22,5),1.39,1,.86),x,y,z),'#cba36c')
    rod(metal,[x-.14,y+.031,-.24],[x+.14,y+.031,-.24],.046,palette.iron,10)
    for(const post of [-.124,.124])
      rod(metal,[x+post,y+.041,-.24],[x+post,y+.126,-.24],.04,palette.black,10)
  }
  // A brass rim surrounds each builder's badge; the anchor is inlaid in the painted funnel.
  for(const s of [-1,1]){
    const z=s*.301, x=-.480,y=2.081
    rod(metal,[x,y,z],[x,y,z+s*.011],.133,palette.brass,28)
    rod(paint,[x,y,z+s*.011],[x,y,z+s*.019],.116,palette.black,28)
    const zz=z+s*.023
    const anchor=(a,b,r=.009)=>rod(metal,[x+a[0],y+a[1],zz],[x+b[0],y+b[1],zz],r,palette.cream,6)
    anchor([0,.056],[0,-.071]);anchor([-.035,.035],[.035,.035])
    anchor([0,-.071],[-.057,-.031]);anchor([0,-.071],[.057,-.031])
    anchor([-.057,-.031],[-.055,.001]);anchor([.057,-.031],[.055,.001])
    metal.add(translate(rotateX(torus(.015,.006,12,5),Math.PI/2),x,y+.064,zz),palette.cream)
  }
}
const LETTERS={
  S:['111','100','111','001','111'],O:['111','101','101','101','111'],
  N:['1001','1101','1111','1011','1001'],V:['101','101','101','101','010'],
  A:['010','101','111','101','101'],P:['110','101','110','100','100'],
  U:['101','101','101','101','111'],R:['110','101','110','101','101'],
  L:['100','100','100','100','111'],T:['111','010','010','010','010'],
  F:['111','100','110','100','100'],E:['111','100','110','100','111'],
  Y:['101','101','010','010','010'],
}
function hawseAnchor(metal,paint){
  for(const s of [-1,1]){
    const frame=(x,y,extra=0)=>[x,y+sheer(x/5.52),s*(1.368*breadth(x/5.52)+.029+extra)]
    const arm=(a,b,r)=>rod(metal,frame(a[0],a[1],.016),frame(b[0],b[1],.016),r,'#b2996d',7)
    const center=frame(4.53,.456)
    paint.ellipsoid(...center,.096,.090,.044,'#172d32')
    arm([4.48,.495],[4.55,.20],.026)
    arm([4.55,.20],[4.400,.278],.027);arm([4.55,.20],[4.69,.291],.027)
    arm([4.400,.278],[4.382,.337],.030);arm([4.69,.291],[4.691,.353],.030)
    arm([4.39,.438],[4.58,.480],.017)
  }
}
function nameplate(paint) {
  const label='LAST FERRY', pitch=.024
  const width=[...label].reduce((n,c)=>n+(LETTERS[c]?.[0].length||1)+1,0)*pitch
  for(const s of [-1,1]){
    let at=-width/2
    const y=.247,z=1.309*s
    paint.box(0,y,z, width+.105,.192,.019,'#18343a')
    for(const c of label) {
      const rows=LETTERS[c]
      if(!rows){ at+=pitch*2; continue }
      for(let j=0;j<5;j++) for(let i=0;i<rows[j].length;i++) if(rows[j][i]==='1'){
        const x=(at+pitch*i)*s
        paint.box(x,y+(.5*(rows.length-1)-j)*pitch,z+s*.013,.024,.024,.009,palette.cream)
      }
      at+=(rows[0].length+1)*pitch
    }
  }
}
function figure(batch,x,y,z,coat,style=0){
  const k=.95+(style%3)*.045, t=style%4
  rod(batch,[x-.028,y+.022,z],[x-.018,y+.156*k,z],.021,'#353c40',6)
  rod(batch,[x+.029,y+.022,z+.008],[x+.017,y+.16*k,z],.020,'#303944',6)
  rod(batch,[x,y+.124*k,z],[x,y+.277*k,z],.056,coat,7,.045)
  rod(batch,[x-.045,y+.250*k,z],[x-.064,y+.164*k,z+.021],.014,coat,6)
  rod(batch,[x+.039,y+.247*k,z],[x+.059,y+.176*k,z-.011],.013,coat,6)
  batch.ellipsoid(x,y+.318*k,z,.037,.047,.035,['#ac765a','#c59274','#916b53','#d5a487'][t])
  batch.ellipsoid(x-.002,y+.344*k,z-.004,.038,.024,.037,t===2?'#a59b84':'#483830')
  if(t===0) batch.ellipsoid(x+.001,y+.350*k,z+.008,.052,.017,.049,palette.black)
  if(t===1) batch.box(x+.064,y+.134*k,z-.005,.055,.063,.04,'#9b633e')
}
function flag(lights) {
  const p=[],uv=[]
  const cols=19,rows=6
  for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){
    for(const [x,y] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){
      const u=x/cols,v=y/rows
      p.push(-u*.68,-v*.404,0); uv.push(u,v)
    }
  }
  const geo=new Geometry({attributes:{position:{data:new Float32Array(p)},uv:{data:new Float32Array(uv),size:2}}})
  const time={value:0}
  const mat=material({ cull:'none', uniforms:{...lights.uniforms,uFlagTime:time},
    vertex:`in vec3 position; in vec2 uv; out vec2 flagUV; out float viewDepth; out float fold;
      uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uFlagTime;
      void main(){
        flagUV=uv; vec3 p=position;
        float wave=sin(uv.x*9.0-uFlagTime*4.1+uv.y*.9);
        p.z+=uv.x*(wave*.080+sin(uv.x*16.0-uFlagTime*5.8)*.023);
        p.y-=uv.x*(.08+sin(uv.x*6.0-uFlagTime*2.7)*.030);
        fold=.87+.13*cos(uv.x*9.0-uFlagTime*4.1+uv.y*.9);
        vec4 e=viewMatrix*modelMatrix*vec4(p,1.0);viewDepth=-e.z;gl_Position=projectionMatrix*e;
      }`,
    fragment:`${LIGHTS}
      in vec2 flagUV; in float viewDepth; in float fold; out vec4 color;
      void main(){
        vec2 p=vec2(flagUV.x*1.68,flagUV.y);
        float edge=clamp(max(fwidth(p.x),fwidth(p.y))*.55,.005,.045);
        float disc=1.0-smoothstep(.237-edge,.237+edge,length(p-vec2(.62,.5)));
        float cut=smoothstep(.187-edge,.187+edge,length(p-vec2(.696,.5)));
        vec2 star=p-vec2(.914,.5);float a=atan(star.y,star.x);float r=length(star);
        float tooth=cos(acos(cos(5.0*a))*.2);
        float valley=cos(acos(cos(5.0*a+3.14159))*.2);
        float ray=.125*.047*sin(.6283185)/max(.001,.125*sin(acos(clamp(tooth,-1.,1.)))+.047*sin(acos(clamp(valley,-1.,1.))));
        float emblem=max(disc*cut,1.0-smoothstep(ray-edge,ray+edge,r));
        color=vec4(finish(mix(vec3(.67,.024,.042),vec3(1.34,1.14,.89),emblem)*fold,viewDepth),1.0);
      }`,
  })
  const node=new Node(geo,mat)
  node.position=[-5.11,1.75,0]
  return {node,time}
}
function gangway(surface) {
  const batch=new Batch(), w=.58, length=1.16
  batch.box(0,0,-length/2,w,.041,length,palette.varnish)
  for(let j=0;j<9;j++) batch.box(0,.029,-.05-j*.126,w*.97,.022,.033,palette.brass)
  for(const s of [-1,1]) {
    batch.box(s*w/2,.033,-length/2,.026,.083,length,palette.iron)
    for(const t of [0,.50,1]) rod(batch,[s*w/2,.044,-t*length],[s*w/2,.217,-t*length],.011,palette.bone)
    rod(batch,[s*w/2,.217,0],[s*w/2,.217,-length],.012,palette.bone)
  }
  const result=batch.node(surface)
  result.position=[1.02,.718,-1.32]
  return result
}
export function createShip(lights) {
  const root=new Node(), paint=new Batch(), metal=new Batch(), glass=new Batch(), shell=new Batch(), panes=new CabinPanes()
  hullSkin(shell)
  hullAndCabins(paint,metal,glass,panes)
  rails(paint,metal)
  funnelAndRig(paint,metal,glass)
  deckGear(paint,metal,glass)
  hawseAnchor(metal,paint)
  nameplate(paint)
  rod(paint,[-4.91,.785,0],[-5.12,1.794,0],.023,palette.varnish,8,.013)
  rod(metal,[-5.12,1.778,0],[-5.12,1.805,0],.026,palette.brass,8)
  const paintMaterial=standard(lights,{roughness:.63,metalness:.13,receiveShadow:true})
  const metalMaterial=standard(lights,{roughness:.35,metalness:.42})
  const lampMaterial=basic(lights,{color:[1,1,1],side:'double'})

  for(let i=0;i<10;i++) {
    const x=[-2.89,-1.52,.62,1.37,3.77,-4.2,2.94,-2.81,.11,2.18][i]
    const z=[1.10,-1.03,.99,1.09,.61,.31,1.09,.91,-.91,-1.06][i]
    const base=i===4||i===5?.72+sheer(x/5.54):1.478
    figure(paint,x,base,z,['#b75944','#2e5b68','#dcab64','#405262','#6d8a76'][i%5],i)
  }
  const solid=paint.node(paintMaterial,40,true), fittings=metal.node(metalMaterial,32)
  const lamps=glass.node(lampMaterial)
  root.add(solid,fittings,lamps,panes.node(lights),shell.node(enamel(lights),60,true))
  const ensign=flag(lights); root.add(ensign.node)
  const plank=gangway(paintMaterial);root.add(plank)
  // Four passengers leave in sequence; each walks down the actual hinged gangway.
  const people=[]
  for(let i=0;i<4;i++){
    const b=new Batch()
    figure(b,0,0,0,['#974d40','#dfa65e','#496173','#a0a28b'][i],i)
    const person=b.node(paintMaterial,34)
    person.position=[1.04+(.16*i),.717,-.99]
    root.add(person);people.push(person)
  }
  let dockTime=0
  function update(dt,time,state={}) {
    ensign.time.value=time
    const docked=state.status==='docked'
    dockTime=docked?dockTime+Math.min(.15,dt):0
    const progress=Math.min(1,Math.max(0,Number(state.mooringProgress)||0,dockTime/1.6))
    const opening=progress*progress*(3-2*progress)
    plank.rotation[0]=(1-opening)*1.21 + opening*.035
    for(let i=0;i<people.length;i++) {
      const person=people[i], t=Math.max(0,dockTime-1.0-i*1.1), walked=Math.min(1,t/2.6)
      person.visible=walked<.99
      person.position[0]=1.04+.16*i*(1-Math.min(1,walked*3))
      person.position[1]=.717+walked*.047+Math.abs(Math.sin(t*9))*.014*(walked>0?1:0)
      person.position[2]=-.99-walked*1.55
    }
  }
  update(0,0)
  return {root,update,dispose(){root.children.forEach(n=>n.geometry?.dispose())}}
}
