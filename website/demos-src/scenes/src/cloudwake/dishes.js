import {artRatio} from './environment.js'

// The opaque plate rims fill the same ellipse in each 512 × 384 atlas cell.
// In the pavilion's nearly frontal view the vertical dimension is foreshortened.
const plateHeight = artRatio * .53
const foot = 377 / 384

export function plateHit(p, item) {
  if (!item || item[3] < 0 || item[2] <= 0) return false
  const width = item[2]
  const x = (p[0] - item[0]) / width
  const y = (p[1] - item[1]) / (width * plateHeight) + foot - .517
  return (x / .495) ** 2 + (y / .473) ** 2 <= 1
}

export const dishesGLSL = `
vec3 paintedPlate(vec3 col, vec2 p, vec4 item,float reverseArt) {
  if (item.w < 0. || item.z <= 0.) return col;
  float width = item.z;
  vec2 at = (p - item.xy) / vec2(width, width * ${plateHeight.toFixed(6)})
          + vec2(.5, ${foot.toFixed(6)});
  if (at.x < -.11 || at.x > 1.11 || at.y < -.01 || at.y > 1.21) return col;

  // Two penumbras ground the foot of the dish on the slatted carrier.
  vec2 footprint = (at - vec2(.518,.92)) / vec2(.425,.108);
  vec2 contact = (at - vec2(.5,.925)) / vec2(.329,.064);
  float shade = .24 * exp(-1.7 * dot(footprint,footprint))
              + .23 * exp(-1.6 * dot(contact,contact));
  col *= vec3(1.) - shade * vec3(.81,.86,.91);

  if (at.x < 0. || at.x >= 1. || at.y < 0. || at.y >= 1.) return col;
  float artX=mix(at.x,1.-at.x,reverseArt);
  vec2 tc = vec2((item.w + artX) / 3., at.y);
  vec4 enamel = textureLod(foodAtlas, tc, .85);

  // The glazed rim catches amber light as it moves under the lanterns.
  float lamp = .5 + .5*cos((p.x-.215)*16.);
  float rim = smoothstep(.70,.92,at.y);
  vec3 lit = enamel.rgb * vec3(.955+.055*lamp, .954+.033*lamp, .947+.010*lamp);
  lit += vec3(.024,.015,.006) * lamp * rim;
  return mix(col, lit, enamel.a);
}

vec3 drawPlate(vec3 col,vec2 p,vec4 item){return paintedPlate(col,p,item,0.);}
vec3 drawDishes(vec3 color, vec2 p) {
  color = drawPlate(color, p, item0);
  color = drawPlate(color, p, item1);
  color = drawPlate(color, p, item2);
  color = paintedPlate(color,p,item3,1.);
  color = paintedPlate(color,p,item4,1.);
  return paintedPlate(color,p,item5,1.);
}
`
