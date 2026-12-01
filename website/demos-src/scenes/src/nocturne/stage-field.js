import { Geometry, Node, material } from '@clarity-js/gl'

const quad = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]
const floorShader = `
in vec3 surface; uniform vec3 cameraPosition; uniform vec4 uLab; uniform vec4 uCat; uniform vec4 uWave; uniform vec3 uBeam; out vec4 pixel;
float hash2(vec2 p){
  vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
}
float fineGrid(vec2 uv,float width){
 vec2 deriv=max(fwidth(uv),vec2(.00015)),edge=abs(fract(uv+.5)-.5);
 vec2 nearLine=vec2(1.)-smoothstep(deriv*(width-.45),deriv*(width+.45),edge);
 return max(nearLine.x,nearLine.y);
}
void main(){
 vec2 p=surface.xz;
 vec2 rel=p-uCat.xy;
 float cs=cos(uCat.z),sn=sin(uCat.z);
 vec2 local=vec2(dot(rel,vec2(cs,sn)),dot(rel,vec2(-sn,cs)));
 float len=length(rel),range=length(cameraPosition-surface),time=uLab.x;
 float breath=.5+.5*cos(time*.59+local.x*.9);
 float pool=exp(-local.x*local.x*.72-local.y*local.y*2.);
 float grain=noise2(p*vec2(64.,17.));
 float brushed=noise2(p*vec2(7.5,83.)+vec2(noise2(p*2.3),0.));
 float wax=noise2(p*1.7)*.66+noise2(p*5.1+.4)*.34;
 float fresnel=pow(1.-clamp(normalize(cameraPosition-surface).y,0.,1.),2.);
 vec3 base=vec3(.0012,.0018,.0023)+uBeam*(.00085+.0020*wax+.0015*grain);
 base+=uBeam*pool*(.007+.015*wax+.005*brushed)*(.85+.22*breath);
 float skim=exp(-abs(local.y+.10*sin(local.x*1.8))*(2.9+2.*wax))*exp(-.4*abs(local.x+.25));
 base+=uBeam*skim*(.011+.030*fresnel)*(.26+.8*brushed);
 float field=exp(-.040*len*len)*exp(-.018*max(0.,range-4.));
 vec2 track=p+vec2(.04*sin(.87*p.y+time*.064)+.022*sin(3.4*p.y+2.1),.035*sin(.63*p.x-.58));
 track+=.027*exp(-len*.7)*sin(rel.yx*4.1-time*.75);
 float line=fineGrid(track/.78,1.04);
 vec2 cell=abs(fract(track/.78+.5)-.5);
 float tick=(1.-smoothstep(.014,.022,cell.x))*(1.-smoothstep(.034,.06,cell.y))+
            (1.-smoothstep(.034,.06,cell.x))*(1.-smoothstep(.014,.022,cell.y));
 vec2 micro=track*16./.78; vec2 sp=fwidth(micro);
 float dotCell=length((fract(micro+.5)-.5)/max(sp,vec2(.006)));
 float engraving=(1.-smoothstep(.27,1.15,dotCell))*(1.-smoothstep(.30,.90,max(sp.x,sp.y)));
 float printLight=.28+.38*wax+.45*pool;
 base+=uBeam*field*(line*.10*printLight+tick*.034+engraving*.025);
 float age=time-uWave.z;
 float radius=length(p-uWave.xy);
 float band=exp(-pow((radius-age*2.15)/(.045+.03*min(3.,age)),2.));
 float wake=exp(-abs(radius-age*2.15+.19)*6.);
 base+=uBeam*(band*(.032+.32*line+.16*engraving)+.017*wake)*exp(-age*.91)*uWave.w;
 float distanceFade=1.-smoothstep(3.,17.,range);
 pixel=vec4(base*distanceFade,1.);
}`

const planeVertex = `in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 surface;
void main(){ vec4 w=modelMatrix*vec4(position,1.);surface=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
export function floorField(uniforms) {
  const t = 44,
    geometry = new Geometry({
      attributes: { position: { data: [-t, 0, -t, t, 0, -t, t, 0, t, -t, 0, -t, t, 0, t, -t, 0, t] } },
    })
  const node = new Node(
    geometry,
    material({ vertex: planeVertex, fragment: floorShader, uniforms, depthWrite: false, cull: 'none' }),
  )
  node.name = 'Brushed obsidian · etched field grid'
  node.order = -30
  return node
}

const spriteVertex = `
in vec3 position; in vec4 drift; in vec4 seed; uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 uLab,uCat; out vec2 uv; out float flicker;
void main(){
 float t=uLab.x,age=fract(seed.y+t*abs(drift.w));
 float a=seed.z*6.28318+t*.14+sin(t*.16+seed.x);
 vec2 path=vec2(sin(a+2.*age),cos(a+.7*age));
 vec3 p=vec3(uCat.x+drift.x,drift.y,uCat.y+drift.z);
 p.xz+=path*(.075+.19*age);p.y+=age*age*1.10+.04*sin(a+age);
 if(drift.w<0.){
  float c=cos(uCat.z),s=sin(uCat.z);
  vec2 wake=vec2(drift.x-(.24+.55*seed.x)*age,drift.z+.17*age*path.y);
  p=vec3(uCat.x+c*wake.x-s*wake.y,drift.y+age*(.30+.50*seed.w)+.032*path.x,uCat.y+s*wake.x+c*wake.y);
 }
 float visible=smoothstep(0.,.12,age)*(1.-smoothstep(.76,1.,age));
 float sparking=pow(.52+.48*sin(seed.x*34.+t*(.72+seed.w)),5.);
 flicker=visible*(.08+sparking)*(.6+.65*uCat.w)*(drift.w<0.?1.9:1.);
 vec4 lens=viewMatrix*vec4(p,1.);
 float size=(.0028+.008*pow(seed.w,4.))*(.80+sparking*.65);
 lens.xy+=position.xy*size;uv=position.xy;gl_Position=projectionMatrix*lens;
}`
const spriteFragment = `in vec2 uv; in float flicker; uniform vec3 uBeam;out vec4 pixel;
void main(){float r=dot(uv,uv);if(r>1.)discard;
 vec3 c=uBeam*.68*exp(-4.*r)+mix(uBeam,vec3(1.),.45)*.87*exp(-19.*r);
 pixel=vec4(c*flicker,1.);}`
function random(seed) {
  let s = seed
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
export function dustField(uniforms) {
  const rng = random(543182),
    count = 470,
    drift = [],
    seed = []
  for (let i = 0; i < count; i++) {
    const a = rng() * 2 * Math.PI,
      radius = 0.14 + 2.65 * rng() ** 0.58
    if (i < 310)
      drift.push(Math.cos(a) * radius, 0.04 + 1.15 * rng() ** 2, Math.sin(a) * radius, 0.04 + 0.1 * rng())
    else drift.push(-1.15 + 1.6 * rng(), 0.76 + 0.25 * rng(), (rng() - 0.5) * 0.62, -0.21 - 0.18 * rng())
    seed.push(rng(), rng(), rng(), rng())
  }
  const geometry = new Geometry({
    instances: count,
    attributes: {
      position: { data: quad },
      drift: { data: drift, size: 4, instanced: true },
      seed: { data: seed, size: 4, instanced: true },
    },
  })
  const node = new Node(
    geometry,
    material({
      vertex: spriteVertex,
      fragment: spriteFragment,
      uniforms,
      blend: 'add',
      depthWrite: false,
      cull: 'none',
    }),
  )
  node.cull = false
  node.name = 'Airborne ions'
  node.order = 6
  return node
}

const printVertex = `
in vec3 position;in vec4 mark;in vec2 toe;uniform mat4 viewMatrix,projectionMatrix;
out vec2 uv;out float age;out float side;
void main(){
 uv=position.xy;
 float c=cos(mark.z),s=sin(mark.z),width=.083*(toe.x>=2.?.92:1.);
 vec2 local=vec2(uv.x*.108,uv.y*width);
 vec2 ground=mark.xy+vec2(c*local.x-s*local.y,s*local.x+c*local.y);
 age=mark.w;side=toe.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(ground.x,.008,ground.y,1.);
}`
const printFragment = `
in vec2 uv;in float age;in float side;uniform vec3 uBeam;out vec4 pixel;
float oval(vec2 p,vec2 center,vec2 size,float tilt){
 vec2 d=p-center;float c=cos(tilt),s=sin(tilt);
 return length(vec2(c*d.x+s*d.y,-s*d.x+c*d.y)/size)-1.;
}
void main(){
 if(age<0.||age>7.5)discard;
 vec2 p=vec2(uv.x,uv.y*side);
 float central=oval(p,vec2(-.20,.015),vec2(.34,.42),0.);
 central=min(central,oval(p,vec2(-.38,.235),vec2(.19,.245),.20));
 central=min(central,oval(p,vec2(-.39,-.218),vec2(.19,.245),-.20));
 float toes=min(oval(p,vec2(.26,-.52),vec2(.193,.148), .44),oval(p,vec2(.55,-.185),vec2(.19,.15), .12));
 toes=min(toes,oval(p,vec2(.49,.195),vec2(.206,.154),-.17));
 toes=min(toes,oval(p,vec2(.195,.51),vec2(.186,.142),-.57));
 float shape=min(central,toes);
 float edge=max(fwidth(shape),.045);
 float body=1.-smoothstep(-edge,edge,shape),rim=exp(-abs(shape)*5.);
 float heat=exp(-age*.41)*(1.-smoothstep(5.8,7.5,age));
 float dust=.75+.25*sin(uv.y*87.+sin(uv.x*55.))*sin(uv.x*61.);
 float glint=exp(-1.8*max(shape,0.));
 vec3 c=uBeam*heat*(body*.50*dust+rim*.47+glint*.10);
 c+=mix(uBeam,vec3(1.),.48)*body*.86*exp(-age*2.);
 pixel=vec4(c,1.);
}`
const routeV = `
in vec3 position;in vec4 ends;uniform mat4 viewMatrix,projectionMatrix;out vec2 uv;
void main(){
 vec2 a=ends.xy,b=ends.zw,delta=b-a;float l=max(length(delta),.0001);
 vec2 normal=vec2(-delta.y,delta.x)/l;float f=position.x*.5+.5;
 vec2 pt=mix(a,b,f)+normal*position.y*.023;
 uv=vec2(f*l,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(pt.x,.016,pt.y,1.);
}`
const routeF = `
in vec2 uv;uniform vec4 uLab;uniform vec3 uBeam;out vec4 pixel;
void main(){float along=.28+.72*smoothstep(.34,.66,.5+.5*cos(uv.x*42.-uLab.x*2.5));float energy=exp(-5.*uv.y*uv.y)*along;pixel=vec4(uBeam*.48*energy,1.);}
`
const lureV = `
in vec3 position;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 uBeacon,uLab;out vec2 uv;out float altitude;
void main(){
 float t=uLab.x;altitude=.31+.058*sin(t*3.1);
 vec3 p=vec3(uBeacon.x+.032*sin(t*5.1),altitude,uBeacon.y+.042*cos(t*3.6));
 vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*.137;uv=position.xy;
 gl_Position=projectionMatrix*v;
}`
const lureF = `
in vec2 uv;in float altitude;uniform vec3 uBeam;uniform vec4 uLab;out vec4 pixel;
void main(){
 float r=length(uv);
 if(r>=1.)discard;
 float w=sin(uLab.x*17.);
 vec2 wing=vec2(abs(uv.x)-.22,uv.y-.15-w*.06);
 float wings=exp(-32.*wing.x*wing.x-200.*pow(wing.y-.40*wing.x,2.));
 vec3 warm=mix(uBeam,vec3(1.,.72,.27),.76);
 float flare=exp(-r*r*12.)*.25+exp(-r*r*71.)*1.9+exp(-r*r*240.)*3.;
 pixel=vec4(warm*flare+vec3(.75,.98,.76)*wings*.55*(.64+.36*w),1.);
}`
const haloV = `
in vec3 position;uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uBeacon;out vec2 uv;
void main(){uv=position.xy;vec2 p=uBeacon.xy+uv*.38;gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.014,p.y,1.);}
`
const haloF = `
in vec2 uv;uniform vec4 uLab;uniform vec3 uBeam;out vec4 pixel;
void main(){float r=length(uv);if(r>.99)discard;
 float halo=exp(-r*r*4.5)*.10+exp(-r*r*32.)*.29;
 float w=fract(uLab.x*.8);
 float pulse=exp(-abs(r-w)*53.)*.23*(1.-w);
 pixel=vec4(mix(uBeam,vec3(1.,.65,.2),.48)*(halo+pulse),1.);
}`
export function trackField(uniforms) {
  const capacity = 64,
    ink = new Float32Array(capacity * 4),
    toes = new Float32Array(capacity * 2),
    links = new Float32Array(64 * 4)
  const root = new Node(),
    owned = []
  function patch(name, vs, fs, attributes = {}, instanced = false) {
    const g = new Geometry({
      attributes: { position: { data: quad }, ...attributes },
      instances: instanced ? 0 : undefined,
    })
    const n = new Node(
      g,
      material({ vertex: vs, fragment: fs, uniforms, blend: 'add', depthWrite: false, cull: 'none' }),
    )
    n.cull = false
    n.order = 5
    n.name = name
    root.add(n)
    owned.push(g)
    return n
  }
  const pads = patch(
    'Feline phosphor impressions',
    printVertex,
    printFragment,
    {
      mark: { data: ink, size: 4, instanced: true, dynamic: true },
      toe: { data: toes, size: 2, instanced: true, dynamic: true },
    },
    true,
  )
  const ribbon = patch(
    'Drawn light trail',
    routeV,
    routeF,
    { ends: { data: links, size: 4, instanced: true, dynamic: true } },
    true,
  )
  const insect = patch('Firefly beacon', lureV, lureF),
    pool = patch('Firefly landing glow', haloV, haloF)
  return {
    root,
    update(p, time) {
      const marks = p.prints || [],
        n = Math.min(capacity, marks.length)
      for (let i = 0; i < n; i++) {
        const m = marks[marks.length - n + i]
        ink.set([m.x, m.z, m.heading, time - m.t], i * 4)
        toes.set([m.foot, m.foot % 2 === 0 ? 1 : -1], i * 2)
      }
      pads.visible = n > 0
      pads.geometry.instances = n
      pads.geometry.touch('mark')
      pads.geometry.touch('toe')
      const points = p.route || [],
        k = Math.max(0, Math.min(64, points.length - 1))
      for (let i = 0; i < k; i++)
        links.set([points[i].x, points[i].z, points[i + 1].x, points[i + 1].z], i * 4)
      ribbon.visible = k > 0
      ribbon.geometry.instances = k
      ribbon.geometry.touch('ends')
      insect.visible = pool.visible = !!p.lure
      if (p.lure) uniforms.uBeacon.value = [p.lure.x, p.lure.z, 0, 0]
    },
    dispose() {
      for (const g of owned) g.dispose()
    },
  }
}
