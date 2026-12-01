import { Geometry, LIGHTS, Node, material, plane } from '@clarity-js/gl'

export const noise=/* glsl */ `
float hashSky(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787)); v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
float fieldNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hashSky(i),hashSky(i+vec2(1,0)),f.x),mix(hashSky(i+vec2(0,1)),hashSky(i+1.),f.x),f.y);
}
float fbmSpace(vec2 p){
 mat2 r=mat2(.80,-.60,.60,.80);
 float a=.54,total=0.;
 for(int i=0;i<5;i++){total+=fieldNoise(p)*a;p=r*p*2.04+19.13;a*=.49;}return total;
}
`

function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

export function createSky(lights,uniforms){
  const materialSky=material({
    uniforms:{...lights.uniforms,...uniforms},depthWrite:false,cull:'none',
    vertex: /* glsl */ `
in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vWorld;
void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragment: /* glsl */ `
in vec3 vWorld;out vec4 o;uniform float uCosmosTime,uAtmos,uSystem;
${LIGHTS}
${noise}
void main(){
 vec2 p=vWorld.xy*.078, at=p+vec2(.43*uSystem,-.174*uSystem);
 float time=uCosmosTime*.0007;
 vec2 swirl=vec2(fbmSpace(at*1.32+vec2(.0,1.8)),fbmSpace(at*1.36+vec2(13.7,3.5)));
 float body=fbmSpace(at*1.42+swirl*2.70);
 float edges=fbmSpace(at*3.+vec2(body*3.5,swirl.y*1.76)+time);
 float threads=fbmSpace(at*8.3+swirl*4.+edges);
 float high=fieldNoise(at*37.+threads*2.);
 float diagonal=p.y+.48*p.x+.005+.10*sin(p.x*2.11);
 float filamentAxis=diagonal+.31*(body-.51)+.085*sin(p.x*4.21);
 float river=exp(-pow(filamentAxis*4.45,2.));
 float bank=exp(-pow((diagonal+.055)*2.61,2.));
 float edgeField=.36+.64*smoothstep(.17,.99,abs(p.x));
 float vein=fbmSpace(at*12.3+4.1*swirl+1.5*edges);
 float veil=smoothstep(.38,.76,body+.32*(edges-.43))*river*edgeField;
 float engine=exp(-dot((p-vec2(.91,-.42))*vec2(.90,2.80),(p-vec2(.91,-.42))*vec2(.90,2.80)));
 float amber=exp(-dot((p-vec2(-.99,.33))*vec2(1.35,2.5),(p-vec2(-.99,.33))*vec2(1.35,2.5)));
 float density=veil*(.34+.67*edges+.60*vein);
 float filament=pow(1.-abs(2.*vein-1.),14.)*veil*smoothstep(.41,.71,threads);
 vec3 base=vec3(.0016,.0028,.0089)+vec3(.002,.003,.009)*bank;
 vec3 c=base+uAtmos*(vec3(.008,.017,.045)*river*body
  +mix(vec3(.048,.032,.112),vec3(.015,.126,.169),engine*.91)*density
  +vec3(.12,.063,.030)*amber*veil
  +vec3(.045,.140,.175)*filament*(.64+.52*high));
 float cut=smoothstep(.46,.65,fbmSpace(at*4.1+2.8*swirl+vec2(-4.,6.)))*bank;
 c*=1.-cut*.79*uAtmos;
 // Distant unresolved stellar dust follows the brighter galactic ridges.
 vec2 lattice=p*310.;vec2 cell=floor(lattice), f=fract(lattice)-.5;
 float dust=hashSky(cell), speck=exp(-dot(f,f)*22.)*smoothstep(.968,.998,dust);
 c+=vec3(.16,.21,.32)*speck*(.14+bank*(.38+edges))*(.48+.52*uAtmos);
 o=vec4(finish(c,0.),1.);
}`,
  })
  const sky=new Node(new Geometry({attributes:{position:{data:new Float32Array(plane(90,64))}}}),materialSky)
  sky.position=[0,0,-18];sky.order=-100;sky.cull=false;sky.name='Curtain Nebula'
  return sky
}

export function createStars(lights,uniforms){
  const rng=seeded(19610712), count=2140,centres=[], params=[], colours=[]
  for(let i=0;i<count;i++){
    let x=(rng()-.5)*47, y=(rng()-.5)*28
    if(i%3===0)y=.40*x-.55+2.4*Math.sin(x*.14)+(rng()-.5)*7.5
    const z=-3.4-rng()*12.8,spark=Math.pow(rng(),10)
    centres.push(x,y,z);params.push(.013+rng()*.014+spark*.049,.17+.55*rng()+spark*.85,rng()*6.28)
    const f=rng()
    colours.push(...(f<.13?[1.00,.65,.40]:f<.34?[.64,.78,1.0]:f<.64?[.85,.85,1.0]:[1.,.94,.84]))
  }
  const geo=new Geometry({attributes:{
    position:{data:new Float32Array(plane(2,2))},starCentre:{data:new Float32Array(centres),instanced:true},
    starParams:{data:new Float32Array(params),instanced:true},starTint:{data:new Float32Array(colours),instanced:true},
  },instances:count})
  const m=material({
    uniforms:{...lights.uniforms,...uniforms},blend:'add',depthWrite:false,cull:'none',
    vertex: /* glsl */ `
in vec3 position,starCentre,starParams,starTint;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform float uCosmosTime;out vec2 vUV;out vec3 vColor;out float vIntensity;
void main(){vUV=position.xy;vColor=starTint;vIntensity=starParams.y*(.96+.04*sin(starParams.z+uCosmosTime*.6));
 vec4 w=modelMatrix*vec4(starCentre,1.);
 w.xy+=vUV*starParams.x*(1.+.55*max(0.,starParams.y-.75));
 gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragment: /* glsl */ `
in vec2 vUV;in vec3 vColor;in float vIntensity;out vec4 o;
${LIGHTS}
void main(){
 float d=length(vUV),spokes=exp(-abs(vUV.x)*28.)*exp(-abs(vUV.y)*4.)+exp(-abs(vUV.y)*28.)*exp(-abs(vUV.x)*4.);
 float core=exp(-d*d*18.), halo=exp(-d*d*4.)*.14;
 float shine=(core+halo+spokes*.19*smoothstep(.68,1.55,vIntensity))*vIntensity;
 o=vec4(finish(vColor*shine,0.),smoothstep(1.,.65,d)*.91);
}`,
  })
  const stars=new Node(geo,m);stars.name='Star catalogue';stars.cull=false;stars.order=8
  return stars
}
