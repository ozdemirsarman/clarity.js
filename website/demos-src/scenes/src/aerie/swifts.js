import { Geometry, Node, material } from '@clarity-js/gl'

// Each swift glides between bursts of wingbeats. The swept primaries follow
// the wrist with a delay, so its silhouette changes even when seen from below.
const vertex = `
in vec3 position, roost;
in vec4 orbit;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec2 weather;
out float plumage;
void main() {
  float t = weather.x, a = orbit.x + t * orbit.w;
  float bank = .22 + .18 * sin(a*2. + orbit.x);
  float beat = sin(20.2*t + 7.1*orbit.x - 2.5*abs(position.x));
  float flap = beat * smoothstep(-.3,.6,sin(1.8*t+4.3*orbit.x));
  float h = orbit.y * cos(a), z = orbit.z * sin(a);
  vec3 centre = roost + vec3(h, .8*sin(2.*a+orbit.x*.3), z);
  vec2 tangent = normalize(vec2(-orbit.y*sin(a), orbit.z*cos(a)));
  vec2 crosswise = vec2(-tangent.y,tangent.x);
  vec3 p = position;
  p.y += abs(p.x)*(.13+flap*.62) + bank*p.x;
  vec2 horizontal = p.x*crosswise + p.z*tangent;
  gl_Position = projectionMatrix*viewMatrix*vec4(centre+vec3(horizontal.x,p.y,horizontal.y),1.);
  plumage = clamp(.25+position.y*3.+.30*flap+.28*position.x+.12*weather.y,0.,1.);
}`
const fragment = `
in float plumage;out vec4 pixel;
void main(){pixel=vec4(mix(vec3(.024,.029,.033),vec3(.31,.29,.235),plumage),1.);}
`

export function createSwifts() {
  const positions = []
  const triangle = (a,b,c) => positions.push(...a,...b,...c)
  const breast = [0,-.041,.065], back = [0,.045,-.033], beak = [0,0,.205]
  for (const s of [-1,1]) {
    const shoulder = [.050*s,.018,.081], hip = [.043*s,.003,-.123]
    const wrist = [.223*s,.031,.072], elbow = [.183*s,.014,-.038]
    const tip = [.42*s,-.022,-.143], fork = [.087*s,.004,-.272]
    triangle(beak,shoulder,breast);triangle(shoulder,beak,back)
    triangle(hip,breast,shoulder);triangle(shoulder,back,hip)
    triangle(shoulder,wrist,elbow);triangle(shoulder,elbow,hip);triangle(wrist,tip,elbow)
    triangle(hip,fork,[0,.005,-.155]);triangle(hip,[0,.005,-.155],back)
  }
  const centres = [], orbits = []
  for(const [x,y,z,count,phase] of [[1,18,1,4,1.8], [26,22,-28,4,4.1], [-27,29,-45,5,.4]]){
    for(let i=0;i<count;i++){
      const seed=i*1.78+phase
      centres.push(x+.82*Math.cos(seed),y+.77*Math.sin(seed),z+.97*Math.cos(2.1*seed))
      orbits.push(phase+i*.29+(i%2)*.16,8.8+i*.83,6.4+i*.73,.30+i*.009)
    }
  }
  const geometry=new Geometry({attributes:{
    position:{size:3,data:positions},
    roost:{size:3,data:new Float32Array(centres),instanced:true},
    orbit:{size:4,data:new Float32Array(orbits),instanced:true},
  },instances:centres.length/3})
  const uniforms={weather:{value:[0,0]}}
  const node=new Node(geometry,material({vertex,fragment,uniforms,cull:'none'}))
  node.name='Swifts riding the thermals';node.cull=false
  return {node,update(time,sun){uniforms.weather.value=[time,1-Math.abs(1-sun)]},dispose(){geometry.dispose()}}
}
