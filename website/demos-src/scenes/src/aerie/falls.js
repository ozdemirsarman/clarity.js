import { Node, Geometry, material } from '@clarity-js/gl'
import { waterfalls } from './terrainWorld.js'
import { sharedLight, creekWater } from './terrainLight.js'

const waterVertex = `
in vec3 position,lip;in vec4 channel,ribbon;
uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uAir;
out vec3 world,bendNormal;out vec4 surface;out vec2 creekUV;
void main(){
 float s=position.y,t=uAir.x,wind=uAir.y,seed=ribbon.z,drop=channel.w;
 vec2 along=channel.xy,across=vec2(-along.y,along.x);
 float wiggle=sin(13.*s+seed+.77*t)*.68+sin(21.*s+4.7*seed-.36*t)*.24;
 float spread=1.+s*(.18*sin(9.*s+seed-t*.77)-.19)+.48*s*s;
 float lateral=(ribbon.x+position.x*ribbon.y*spread)*.5*channel.z+wiggle*channel.z*(.055*s+.205*s*s);
 // Horizontal momentum carries each band over the lip; y then follows a
 // ballistic arc, so the drawn and shaded water both accelerate under gravity.
 float launch=(channel.z*.93+.42)*(1.+ribbon.w*.25*sin(seed*11.));
 float billow=channel.z*(.12+.15*s)*(1.-position.x*position.x)*mix(1.,.46,ribbon.w);
 float breath=sin(s*15.-t*2.2+seed+position.x*.91)*(.016+.19*s*s);
 vec2 move=along*(launch*s+.31*(1.-exp(-s*11.))-.095+(billow+breath)*smoothstep(0.,.25,s)+channel.z*.044*sin(5.*position.x+seed)*s);
 move+=vec2(.45,.18)*wind*s*s*(1.+.07*drop);
 float fall=max(0.,(s-.053)/.947);
 float yy=lip.y+.0195+.025*(1.-position.x*position.x)+s*.037*sin(8.*position.x+seed)-drop*fall*fall;
 float slope=2.*drop*fall/.947,run=launch+3.41*exp(-11.*s);
 bendNormal=normalize(vec3(along.x*slope,run,along.y*slope));
 float travel=length(move)+drop*fall*fall*.63;
 creekUV=vec2(.5+.5*(ribbon.x+position.x*ribbon.y),1.+travel/(drop*.81));
 world=vec3(lip.x+move.x+across.x*lateral, yy, lip.z+move.y+across.y*lateral);
 world.xz+=along*(.014+.038*s)*ribbon.w;
 surface=vec4(position.x,s,seed,ribbon.w);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const waterFragment = `
in vec3 world,bendNormal;in vec2 creekUV;in vec4 surface;uniform vec4 uAir;uniform vec3 uWater,uSunColour;uniform vec3 cameraPosition;
out vec4 pixel;
${sharedLight}
${creekWater}
float hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
float fine(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);}
void main(){
 float x=surface.x,s=surface.y,seed=surface.z,braid=surface.w,t=uAir.x;
 float curl=.18*sin(s*19.+seed+cos(t*.53))+.13*sin(s*33.-.7*t+2.85*seed);
 float f=fine(vec2(x*(2.9+5.7*(1.-braid)) +curl+seed,s*12.-t*3.7+seed));
 float g=fine(vec2(x*(5.1+15.*(1.-braid))+curl*.81,s*30.-t*8.7+seed));
 float sheet=smoothstep(.11,.85,f*.67+.33*g);
 float edge=1.-smoothstep(mix(.95,.70+.09*f,braid),1.,abs(x));
 float lace=smoothstep(.18,.78,f+(.44-s)*.19);
 float continuity=.42+.58*smoothstep(.23,.71,.63*f+.37*g);
 float alpha=edge*mix(.15+.33*sheet,.18+.48*sheet,braid)*continuity*mix(.72,1.,lace)*(1.-smoothstep(.83,.988,s));
 float glare=pow(smoothstep(.42,.93,g*.43+.57*f),3.);
 float birth=.115+.23*fine(vec2(x*3.45+seed,.36*t+seed))+.052*sin(5.6*x-.47*t);
 float oxygen=smoothstep(birth,birth+.21,s+.09*(f-.5));
 float thread=pow(clamp(.18+.85*f+.32*(g-.5),0.,1.),2.05);
 float lipSun=pow(max(0.,1.-abs(s-.12)*6.1),2.)*smoothstep(.48,.87,g);
 vec3 c=uWater*(.23+.64*sheet)+uSunColour*(.045+1.27*thread+1.9*glare);
 // The river remains a single green body while it bends over the rock.
 // Air enters unevenly from its two free surfaces, so the pale strands begin
 // at staggered heights and never form a white line across the lip.
 vec3 N=normalize(bendNormal+vec3(.030*(f-.5),0.,.042*(g-.5))*smoothstep(.035,.24,s));
 vec3 river=creekWater(creekUV,world,N,normalize(cameraPosition-world));
 river+=uSunColour*(.089*glare+.053*lipSun)*smoothstep(.047,.19,s);
 float innerFilm=pow(clamp(.18+f*.72+.47*g,0.,1.),5.);
 river+=uWater*innerFilm*.10*smoothstep(.085,.33,s);
 c=mix(river,c,oxygen);
 if(braid<.5){
   alpha=edge*mix(.986,alpha/max(.001,edge),oxygen)*(1.-smoothstep(.83,.988,s));
 }else{alpha*=oxygen;}
 c+=uSunColour*pow(max(0.,1.-abs(x)),2.)*braid*oxygen*(.031+.33*glare);
 float air=1.-exp(-max(0.,length(cameraPosition-world)-29.)*.0047);c=mix(c,uWater*.81+uSunColour*.27,air*.7);
 if(alpha<.012)discard;pixel=vec4(c,alpha);
}`
const sprayVertex = `
in vec3 position,lip;in vec4 channel,dropInfo;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uAir;
out vec2 uv;out vec2 light;
void main(){
 float t=uAir.x,n=dropInfo.x,kind=dropInfo.w;
 float speed=(.43+.16*dropInfo.z)*sqrt(11./channel.w);
 float s=fract(t*speed+n);vec2 dir=channel.xy,tangent=vec2(-dir.y,dir.x);
 float e=s*s,wave=sin(n*119.+s*10.+t*.37);
 float width=channel.z*(.54+.61*s+(kind*.87)*s*s);
 vec2 lateral=tangent*(dropInfo.y-.5)*width;
 vec2 along=dir*((channel.z+.36)*s+.85*e*(.4+dropInfo.z)+kind*e*1.10);
 vec2 drift=vec2(.45,.18)*uAir.y*e*(1.+.06*channel.w+1.5*kind);
 vec3 at=lip+vec3(lateral.x+along.x+drift.x+.08*sin(n*91.+s*8.)*s, -channel.w*e, lateral.y+along.y+drift.y+.068*wave*s);
 vec4 v=viewMatrix*vec4(at,1.);
 float minor=(.005+.014*dropInfo.z)*(.72+s)*sqrt(channel.z)+kind*(.13+.23*n)*s;
 float major=minor*(2.+1.7*s-kind*2.2);
 v.xy+=position.xy*vec2(minor,major);uv=position.xy;
 light=vec2(smoothstep(.31+.07*dropInfo.z,.56,s)*(1.-smoothstep(.70,.97,s)),kind);gl_Position=projectionMatrix*v;
}`
const sprayFragment = `in vec2 uv,light;uniform vec3 uSunColour,uWater;out vec4 pixel;
void main(){float r=dot(uv,uv);if(r>1.)discard;float a=pow(1.-r,1.7)*light.x*mix(.56,.089,light.y);pixel=vec4(uWater*.65+uSunColour*mix(1.7,.68,light.y),a);}`
const quad = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]
function ribbonMesh() {
  const positions = [],
    index = [],
    nx = 7,
    ny = 33
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) positions.push((x / (nx - 1)) * 2 - 1, y / (ny - 1), 0)
  for (let y = 0; y < ny - 1; y++)
    for (let x = 0; x < nx - 1; x++) {
      const k = y * nx + x
      index.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1)
    }
  return { positions, index }
}
function instance(size, data) {
  return { size, data: new Float32Array(data), instanced: true }
}
export function createFalls() {
  const root = new Node(),
    water = { lip: [], channel: [], extras: [] },
    spray = { lip: [], channel: [], extras: [] }
  let state = 78343257
  const rnd = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  for (const f of waterfalls) {
    function add(set, extra) {
      set.lip.push(f.x, f.y, f.z)
      set.channel.push(f.dx, f.dz, f.width, f.drop)
      set.extras.push(...extra)
    }
    add(water, [0, 1, rnd() * 40, 0])
    const braids = f.width > 1 ? 12 : 8
    for (let j = 0; j < braids; j++)
      add(water, [-0.93 + ((j + 0.5) * 1.86) / braids, 0.053 + 0.108 * rnd(), rnd() * 59, 1])
    for (let j = 0; j < 185; j++) add(spray, [rnd(), rnd(), rnd(), j % 6 === 0 ? 1 : 0])
  }
  const { positions, index } = ribbonMesh()
  const g1 = new Geometry({
    attributes: {
      position: { data: positions, size: 3 },
      lip: instance(3, water.lip),
      channel: instance(4, water.channel),
      ribbon: instance(4, water.extras),
    },
    index: new Uint16Array(index),
    instances: water.lip.length / 3,
  })
  const g2 = new Geometry({
    attributes: {
      position: { data: quad, size: 3 },
      lip: instance(3, spray.lip),
      channel: instance(4, spray.channel),
      dropInfo: instance(4, spray.extras),
    },
    instances: spray.lip.length / 3,
  })
  const uniforms = {
    uIsles: { value: [0, 0, 0.5, 0] },
    uAir: { value: [0, 0.5, 0, 0] },
    uSunColour: { value: [1.3, 0.95, 0.57] },
    uWater: { value: [0.42, 0.62, 0.8] },
  }
  const wm = new Node(
    g1,
    material({
      vertex: waterVertex,
      fragment: waterFragment,
      uniforms,
      blend: 'alpha',
      cull: 'none',
      depthTest: true,
      depthWrite: false,
    }),
  )
  wm.order = 21
  wm.cull = false
  wm.name = 'Gravity sheets and lace at eight river mouths'
  const sm = new Node(
    g2,
    material({
      vertex: sprayVertex,
      fragment: sprayFragment,
      uniforms,
      blend: 'alpha',
      cull: 'none',
      depthTest: true,
      depthWrite: false,
    }),
  )
  sm.order = 22
  sm.cull = false
  sm.name = 'Waterfall droplets and hanging spray'
  root.add(wm, sm)
  return {
    root,
    update(p, time) {
      const sun = Math.max(0, Math.min(2, p.sunBlend ?? p.sun ?? 0)),
        day = 1 - Math.abs(1 - sun),
        rose = Math.max(0, sun - 1)
      uniforms.uIsles.value = [time, sun, p.wind ?? 0.5, 0]
      uniforms.uAir.value = [time, p.wind ?? 0.5, day, rose]
      uniforms.uWater.value = [0.2 + 0.09 * day, 0.37 + 0.24 * day - 0.08 * rose, 0.47 + 0.33 * day]
      uniforms.uSunColour.value = [
        1.83 - 0.47 * day,
        0.96 + 0.42 * day - 0.22 * rose,
        0.36 + 0.94 * day + 0.08 * rose,
      ]
    },
    dispose() {
      g1.dispose()
      g2.dispose()
    },
  }
}
