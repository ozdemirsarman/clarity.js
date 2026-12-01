import { Geometry, Node, Texture, material, noise3D } from '@clarity-js/gl'
import { cloudWater, islandShadow } from './sky-field.js'
import { ISLANDS } from './terrainWorld.js'

const vertex = `in vec3 position; out vec2 screen;
void main(){screen=position.xy;gl_Position=vec4(position.xy,.999998,1.);}`
const fragment = `
in vec2 screen;out vec4 pixel;
uniform sampler3D tWater,tEddy;uniform sampler2D tShadow;
uniform vec3 cameraPosition,uFront,uSide,uUp,uSun,uZenith,uHorizon,uSolar,uPool,uLit;
uniform vec4 uFrame;uniform vec2 uClip;
float tumbling(vec3 p){return textureLod(tEddy,p,0.).r;}
float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float islandEclipse(vec3 p){
 vec2 low=p.xz+vec2(-.423,-.892)*((2.-p.y)/.158);
 vec2 high=p.xz+vec2(-.41,-.684)*((2.-p.y)/.60);
 return mix(textureLod(tShadow,low/450.+.5,0.).r,textureLod(tShadow,high/450.+.5,0.).g,uFrame.w);
}
vec3 atmosphere(vec3 d,float mu){
 float h=clamp(d.y,0.,1.);
 float solarSide=smoothstep(-.25,.98,dot(normalize(d.xz+vec2(.0001)),normalize(uSun.xz)));
 vec3 horizon=mix(uHorizon*.57+uZenith*.74,uHorizon,solarSide);
 vec3 air=mix(uZenith,horizon,exp(-h*(8.7-2.2*solarSide)));
 float halo=exp(-17.*max(0.,1.-mu));
 air+=uSolar*(.21*halo+1.35*exp(-95.*(1.-mu))+.43*exp(-540.*(1.-mu)));
 float disc=1.-smoothstep(.009,.017,length(d-uSun));
 air+=vec3(1.,.86,.58)*disc*11.;
 // Wind-combed cirrus is well above the low cumulus field. Parallax comes
 // from looking into a separate, high plane and from its own wind velocity.
 if(d.y>-.01){
  vec2 c=d.xz/(max(.023,d.y)+.064)+cameraPosition.xz*.00048;
  float veil=tumbling(vec3(c*vec2(.028,.165)+vec2(.47,uFrame.z*.00032),.46));
  float feather=tumbling(vec3(c*vec2(.11,.83)+vec2(veil*.35,.15),.69));
  float streak=tumbling(vec3(c*vec2(.18,.89)+vec2(veil*.94,.22+feather*.19),.37));
  float high=smoothstep(.39,.69,.50*veil+.34*feather+.16*streak)*smoothstep(.008,.14,d.y);
  vec3 icy=mix(uZenith*.66+uHorizon*.25,uHorizon*.64+uSolar*.24,halo);
  air=mix(air,icy,high*(.28+.24*halo));
 }
 return air;
}
void main(){
 vec3 rd=normalize(uFront+(uSide*screen.x*uFrame.x+uUp*screen.y)*uFrame.y);
 vec3 ro=cameraPosition;
 float mu=clamp(dot(rd,uSun),-1.,1.);
 vec3 sky=atmosphere(rd,mu);
 float limit=350.;float entry=0.;float exitAt=0.;
 if(abs(rd.y)>.0001){float a=(12.-ro.y)/rd.y;float b=(-9.7-ro.y)/rd.y;entry=max(0.,min(a,b));exitAt=min(limit,max(a,b));}
 else if(ro.y>-9.7&&ro.y<12.){exitAt=limit;}
 vec3 light=vec3(0.);float through=1.;float depthDistance=10000.;
 float azimuth=dot(normalize(rd.xz+vec2(.0001)),normalize(uSun.xz));
 float around=smoothstep(.41,.99,azimuth),towards=pow(max(mu,0.),7.);
 float layer=.5+.5*sin(atan(rd.x,rd.z)*37.+2.4*sin(atan(rd.x,rd.z)*19.3));
 float ribbon=smoothstep(.30,.98,layer)*exp(-14.*abs(rd.y-uSun.y*.22))*around;
 if(exitAt>entry){
  float jitter=dither(gl_FragCoord.xy)-.5;
  float at=entry+max(.13,.46+.097*jitter);
  for(int i=0;i<127;i++){
   if(at>exitAt||through<.012)break;
   vec3 world=ro+at*rd;
   vec3 p=world+vec3(uFrame.z*.12,0.,uFrame.z*.047);
   float gap=clamp(.37+at*.009,.37,2.60);
   // The broad lobes are baked as actual water volumes. A turbulent displacement
   // deforms their surface; the fine eddy only erodes the edges of those lobes.
   float bend=tumbling(p*.027+vec3(.17,.42,.6));
   float fine=tumbling(p*.073+vec3(.1,.35,uFrame.z*.001));
   vec3 sampleAt=p+vec3(3.4*(bend-.49),4.3*(bend-.48)+1.95*(fine-.48),2.65*(fine-.48));
   vec4 water=textureLod(tWater,vec3(sampleAt.x/112.,clamp((sampleAt.y+10.)/22.,.012,.988),sampleAt.z/112.),0.);
   float density=max(0.,water.r-(.15+.55*(fine-.48)+.30*(bend-.48)))*1.39;
   if(density>.008){
    float sunPath=mix(water.g,water.b,uFrame.w);
    float ahead=textureLod(tWater,vec3((sampleAt.x+uSun.x*1.5)/112.,clamp((sampleAt.y+10.+uSun.y*1.5)/22.,.012,.988),(sampleAt.z+uSun.z*1.5)/112.),0.).r;
    float face=clamp(.73+1.62*(water.r-ahead)+.72*(fine-.48),.40,1.18);
    float lit=clamp(pow(max(.0001,sunPath),.89)*face,0.,1.02);
    float up=smoothstep(-5.8,6.9,sampleAt.y);
    vec3 shade=uPool*(.43+.42*up)+uHorizon*(.009+.026*up);
    vec3 silver=uLit*(.19+1.14*lit)*(.68+.40*up);
    float eclipse=islandEclipse(world);
    lit*=1.-.86*eclipse;
    vec3 c=shade*(1.-.12*eclipse)+silver*lit;
    c+=uSolar*(.07+.32*towards)*lit*lit*(.51+.49*(1.-density*.42));
    c*=.87+.23*smoothstep(.23,.77,fine);
    float haze=1.-exp(-at*(.00125+.00085*around));
    c=mix(c,uHorizon*(.64+.19*around)+uSolar*(.12+.24*towards),haze*.69);
    float alpha=1.-exp(-density*gap*.91);
    light+=through*alpha*c;through*=1.-alpha;
    if(through<.42&&depthDistance>9000.)depthDistance=at;
   }
   at+=gap;
  }
 }
 float below=1.-smoothstep(-.28,.033,rd.y);
 float horizonHaze=exp(-abs(rd.y)*12.)*.75;
 light=mix(light,(1.-through)*(uHorizon*.83+uSolar*(.088+.14*towards)),horizonHaze);
 vec3 marine=mix(uPool*(.88+.17*around),uHorizon*.81+uSolar*.16*towards,exp(-max(0.,-rd.y)*4.9));
 vec3 farColour=mix(sky,marine,below);
 vec3 colour=light+through*farColour;
 // Sunbeams cross the gaps between the island shadows. The forward phase
 // peak restricts most of the effect to sightlines that look into the sun.
 float reach=min(depthDistance,100.);
 if(around>.18&&ro.y<36.&&reach>4.){
   float shade=0.;
   for(int k=0;k<5;k++){
    vec3 airP=ro+rd*(float(k)+.5)*reach/5.;
    shade+=islandEclipse(airP)*(1.-smoothstep(14.,36.,airP.y))*(1.-.085*float(k));
   }
   shade*=.25;float phase=around*(.12+.88*pow(max(mu,0.),12.));
   colour*=1.-shade*phase*(1.-exp(-reach*.022))*.23;
   colour+=uSolar*(1.-shade)*phase*(1.-exp(-reach*.018))*.068;
 }
 colour+=uSolar*ribbon*.025;
 if(ro.y<3.6){float immersion=(1.-smoothstep(-4.,3.6,ro.y))*.48;colour=mix(colour,uPool+uHorizon*.12,immersion);}
 pixel=vec4(colour,1.);
 float distanceZ=depthDistance*max(.01,dot(rd,uFront));
 gl_FragDepth=depthDistance>9000.?.999999:clamp(uClip.y*(distanceZ-uClip.x)/(distanceZ*(uClip.y-uClip.x)),0.,.999998);
}`

// A short camera-side integration is composited over nearby cliffs, birds and
// falling water when the observer enters a cloud. It is skipped above the banks.
const mistFragment = `in vec2 screen;out vec4 pixel;uniform sampler3D tWater,tEddy;
uniform vec3 cameraPosition,uFront,uSide,uUp,uPool,uLit;uniform vec4 uFrame;
void main(){
 vec3 ray=normalize(uFront+(uSide*screen.x*uFrame.x+uUp*screen.y)*uFrame.y);
 float depth=0.;float scatter=0.;
 for(int k=0;k<7;k++){
   float distance=.45+.43*float(k*k+1);
   vec3 p=cameraPosition+ray*distance+vec3(uFrame.z*.12,0.,uFrame.z*.047);
   float curl=textureLod(tEddy,p*.048,0.).r-.50;
   vec3 q=vec3(p.x/112.,clamp((p.y+10.+1.62*curl)/22.,.015,.984),p.z/112.);
   vec4 w=textureLod(tWater,q,0.);
   float mass=max(0.,w.r-.20-curl*.29)*(1.-smoothstep(7.,11.,p.y));
   float weight=exp(-.097*distance);
   depth+=mass*weight;scatter+=mass*weight*mix(w.g,w.b,uFrame.w);
 }
 float fade=1.-smoothstep(3.,9.,cameraPosition.y);
 float alpha=(1.-exp(-depth*.48))*fade*.67;
 if(alpha<.003)discard;
 vec3 shade=uPool*.64+uLit*(.055+.18*scatter/max(depth,.0001));
 pixel=vec4(shade,alpha);
}`

const skyLooks = [
  {
    sun: [-0.423, 0.158, -0.892],
    zenith: [0.035, 0.096, 0.2],
    horizon: [1.24, 0.52, 0.19],
    solar: [2.82, 1.13, 0.18],
    pool: [0.078, 0.105, 0.231],
    lit: [1.62, 0.85, 0.51],
  },
  {
    sun: [-0.41, 0.6, -0.684],
    zenith: [0.025, 0.185, 0.48],
    horizon: [0.73, 1.22, 1.52],
    solar: [1.52, 1.54, 1.33],
    pool: [0.18, 0.36, 0.57],
    lit: [1.47, 1.63, 1.75],
  },
  {
    sun: [-0.423, 0.158, -0.892],
    zenith: [0.075, 0.063, 0.23],
    horizon: [1.28, 0.43, 0.31],
    solar: [2.14, 0.58, 0.29],
    pool: [0.2, 0.139, 0.35],
    lit: [1.48, 0.73, 0.77],
  },
]
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
export function createSky() {
  const water = cloudWater(),
    shadow = islandShadow(ISLANDS),
    eddy = new Texture({
      width: 48,
      height: 48,
      depth: 48,
      format: 'r8',
      data: noise3D(48, 127),
      wrap: 'repeat',
      filter: 'linear',
    })
  const geometry = new Geometry({
    attributes: { position: { data: [-1, -1, 0, 3, -1, 0, -1, 3, 0], size: 3 } },
  })
  const uniforms = {
    tShadow: { value: shadow },
    tWater: { value: water },
    tEddy: { value: eddy },
    uFront: { value: [0, 0, -1] },
    uSide: { value: [1, 0, 0] },
    uUp: { value: [0, 1, 0] },
    uFrame: { value: [1, 0.5, 0, 0] },
    uClip: { value: [0.15, 480] },
  }
  for (const name of ['sun', 'zenith', 'horizon', 'solar', 'pool', 'lit'])
    uniforms['u' + name[0].toUpperCase() + name.slice(1)] = { value: skyLooks[0][name] }
  const node = new Node(
    geometry,
    material({ vertex, fragment, uniforms, cull: 'none', depthTest: true, depthWrite: true }),
  )
  node.name = 'Maritime cumulus and high cirrus'
  node.order = -200
  node.cull = false
  const mist = new Node(
    geometry,
    material({
      vertex,
      fragment: mistFragment,
      uniforms,
      cull: 'none',
      blend: 'alpha',
      depthTest: false,
      depthWrite: false,
    }),
  )
  mist.order = 140
  mist.name = 'Near-field condensate'
  mist.cull = false
  mist.visible = false
  node.add(mist)
  return {
    node,
    update(p, cam, time, aspect) {
      mist.visible = cam.position[1] < 9
      const v = Math.min(2, Math.max(0, p.sunBlend ?? p.sun ?? 0)),
        lo = Math.floor(v),
        hi = Math.ceil(v),
        blend = v - lo
      for (const name of ['sun', 'zenith', 'horizon', 'solar', 'pool', 'lit'])
        uniforms['u' + name[0].toUpperCase() + name.slice(1)].value = mix3(
          skyLooks[lo][name],
          skyLooks[hi][name],
          blend,
        )
      uniforms.uSun.value = unit(uniforms.uSun.value)
      const w = cam.world
      uniforms.uSide.value = [w[0], w[1], w[2]]
      uniforms.uUp.value = [w[4], w[5], w[6]]
      uniforms.uFront.value = [-w[8], -w[9], -w[10]]
      uniforms.uFrame.value = [
        aspect,
        Math.tan((cam.fov * Math.PI) / 360),
        time * (0.32 + 0.92 * (p.wind ?? 0.45)),
        1 - Math.abs(1 - v),
      ]
      uniforms.uClip.value = [cam.near, cam.far]
    },
    dispose() {
      geometry.dispose()
      water.dispose()
      eddy.dispose()
      shadow.dispose()
    },
  }
}
function unit(a) {
  let n = Math.hypot(...a)
  return a.map((v) => v / n)
}
