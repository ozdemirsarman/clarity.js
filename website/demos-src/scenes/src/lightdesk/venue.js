import {
  Geometry, LIGHTS, Node, box, cylinder, linear, material, normals,
  rotateX, rotateZ, scale, sphere, translate,
} from '@clarity-js/gl'

const STEEL = 0, FLOOR = 1, FABRIC = 2, PRACTICAL = 3, SCREEN = 4, GRILLE = 5, AUDIENCE = 6
const purpleMetal = '#544f61'
const gunmetal = '#3d3a4a'
const rubber = '#25232d'

// The submeshes share one draw. The attribute identifies the surface under the console's lights.
class VenueMesh {
  positions = []
  colors = []
  surfaces = []
  colorCache = new Map()
  joint = 0

  mesh(vertices, color, surface = STEEL) {
    if (!this.colorCache.has(color)) this.colorCache.set(color, linear(color))
    const [r, g, b] = this.colorCache.get(color)
    for (let i = 0; i < vertices.length; i += 3) {
      this.positions.push(vertices[i], vertices[i + 1], vertices[i + 2])
      this.colors.push(r, g, b)
      this.surfaces.push(surface+this.joint*8)
    }
  }

  block(x, y, z, width, height, depth, color, surface) {
    this.mesh(translate(box(width, height, depth), x, y, z), color, surface)
  }

  oval(x, y, z, rx, ry, rz, color, detail = 1) {
    this.mesh(translate(scale(sphere(1, detail), rx, ry, rz), x, y, z), color)
  }

  rod(start, end, radius, color, surface = STEEL, sides = 5, top = radius) {
    const [dx, dy, dz] = end.map((value, i) => value - start[i])
    const length = Math.hypot(dx, dy, dz)
    if (!length) return
    const vx = dx / length, vy = dy / length, vz = dz / length
    const h = Math.hypot(vx, vz)
    const xx = h > .0001 ? vz / h : 1, xz = h > .0001 ? -vx / h : 0
    const zx = -xz * vy, zy = xz * vx - xx * vz, zz = xx * vy
    const vertices = cylinder(radius, length, sides, { top, open: true })
    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i], y = vertices[i + 1] + length / 2, z = vertices[i + 2]
      vertices[i] = start[0] + xx * x + vx * y + zx * z
      vertices[i + 1] = start[1] + vy * y + zy * z
      vertices[i + 2] = start[2] + xz * x + vz * y + zz * z
    }
    this.mesh(vertices, color, surface)
  }

  node(lights,showTime) {
    const vertices = new Float32Array(this.positions)
    const geometry = new Geometry({ attributes: {
      position: { data: vertices },
      normal: { data: normals(vertices) },
      color: { data: new Float32Array(this.colors) },
      surface: { data: new Float32Array(this.surfaces), size: 1 },
    } })
    return new Node(geometry, material({ vertex, fragment, uniforms: { ...lights.uniforms, uScoreTime:showTime }, cull: 'none' }))
  }
}

const vertex = /* glsl */ `
in vec3 position,normal,color; in float surface;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform float uScoreTime;
out vec3 vWorld,vNormal,vColor; out float vSurface,vDepth;
void main(){
  vec3 p=position, n=normal;
  // The upper bits of a performer's surface identify the body, head, platter arm or headphone arm.
  // The geometry of the house uses joint zero. Its material and every planted foot stay still.
  if(surface>=8.){
    float joint=floor(surface/8.), lift=smoothstep(.83,1.90,p.y);
    float beat=uScoreTime*12.5663706;
    float down=.5-.5*cos(beat), sway=sin(beat*.25-.64);
    float head=joint==2.?1.:(joint==4.?smoothstep(1.79,2.02,p.y):0.);
    float tuck=head*down*.122, ct=cos(tuck),st=sin(tuck);
    vec2 neck=p.yz-vec2(1.98,-1.57);
    p.yz=vec2(ct*neck.x-st*neck.y,st*neck.x+ct*neck.y)+vec2(1.98,-1.57);
    n.yz=vec2(ct*n.y-st*n.z,st*n.y+ct*n.z);
    p.x+=.057*sway*lift; p.y-=down*(.022*lift+.032*head); p.z+=.026*down*lift;
    if(joint==3.) {
      float wrist=smoothstep(.44,.91,-p.x);
      p.x+=wrist*.042*sin(beat*.5); p.z+=wrist*.036*cos(beat*.5);
      p.y+=wrist*down*.023;
    }
  }
  vec4 world=modelMatrix*vec4(p,1.);
  vWorld=world.xyz; vNormal=mat3(modelMatrix)*n; vColor=color; vSurface=mod(surface,8.);
  vec4 view=viewMatrix*world; vDepth=-view.z; gl_Position=projectionMatrix*view;
}`

const fragment = /* glsl */ `
in vec3 vWorld,vNormal,vColor; in float vSurface,vDepth;
uniform vec3 cameraPosition; out vec4 o;
${LIGHTS}
float hash(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787)); h+=dot(h,h.yzx+19.19);
  return fract((h.x+h.y)*h.z);
}
float grain(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 contour(vec2 xy) {
  // The LED canvas shows an engraved eclipsed disc. Band-limited isolines survive at phone size.
  vec2 p=(xy-vec2(0.,2.44))/1.43;
  float r=length(p), fade=1.-smoothstep(.82,1.10,r);
  float relief=.27*sin(p.y*4.+1.)+.15*cos(p.x*3.4+p.y*4.3)+.062*sin(p.y*8.8-p.x*2.4)+.16*p.x;
  float level=(r+relief)*16.;
  float lineDist=abs(fract(level+.5)-.5);
  float aa=max(fwidth(level),.018);
  float line=1.-smoothstep(.034,.055+aa*.66,lineDist);
  float limb=1.-smoothstep(.004,.013+fwidth(r),abs(r-.99));
  float crest=clamp(.45+.45*p.y-.19*p.x,0.,1.);
  vec3 copper=mix(vec3(.22,.092,.11),vec3(.68,.39,.31),crest);
  float inner=1.-smoothstep(.93,1.02,r);
  return vec3(.006,.004,.014)+.002*inner
         + copper*(line*fade*(.011+.026*crest)+limb*.011);
}
void main() {
  vec3 p=vWorld,N=normalize(vNormal),V=normalize(cameraPosition-p);
  vec3 A=vColor,c=vec3(0.); float kind=vSurface;
  if(kind>2.5 && kind<3.5) {
    c=A;
  } else if(kind>3.5 && kind<4.5) {
    c=contour(p.xy);
  } else {
    float face=.32+.57*max(N.y,0.)+.22*max(N.x*.66+N.z*.75,0.);
    float rough=.44, metal=.42;
    if(kind>.5 && kind<1.5) {
      float abrasion=grain(p.xz*vec2(4.,25.))+.3*grain(p.xz*vec2(26.,6.));
      float polish=grain(p.xz*vec2(1.6,4.1));
      rough=.23+.15*polish; metal=.36;
      A*=.80+.22*abrasion+.055*polish;
    } else if(kind>1.5 && kind<2.5) {
      metal=.03; rough=.94; A*=.65+.25*sin(p.x*14.+.44*sin(p.y*.91))+.09*sin(p.x*27.3+.72);
    } else if(kind>4.5 && kind<5.5) {
      metal=.45; rough=.66;
      float grille=.62+.38*cos(p.y*82.)*(1.-smoothstep(.18,1.6,fwidth(p.y*82.)));
      A*=grille;
    }
    c=shade(A,N,p,V,rough,metal)+A*(.19+.28*face);
    c+=vec3(.015,.012,.023)*pow(1.-abs(dot(N,V)),3.)*(.25+.75*face);
    // The two house sides catch different mixes of the real wash, side and rear lamps.
    // Their reflected source is narrow on the brushed truss and broad on its cloth backing.
    if(abs(p.x)>5.3 && p.y>.02 && (kind<.5 || (kind>1.5 && kind<2.5))) {
      vec3 left=uPointLight[4].rgb*.025+uPointLight[2].rgb*.008+uPointLight[0].rgb*.006;
      vec3 right=uPointLight[5].rgb*.025+uPointLight[3].rgb*.008+uPointLight[1].rgb*.006;
      vec3 gel=mix(left,right,step(0.,p.x));
      vec3 violet=gel*vec3(.85,.54,.85)+vec3(.008,.005,.014);
      float wing=abs(p.x), height=p.y;
      if(p.z < -3.4) {
        float bays=exp(-pow((wing-7.86)*1.43,2.))+.62*exp(-pow((wing-9.41)*1.86,2.));
        float uplight=exp(-height*.38)+.44*exp(-pow((height-4.55)*1.15,2.));
        float fold=.42+.58*max(0.,dot(N,normalize(vec3(-sign(p.x),.31,.57))));
        float ribs=.77+.23*cos(wing*19.+.32*sin(height*1.63));
        c+=violet*bays*uplight*fold*ribs*.29;
      } else if(p.z<.05) {
        vec3 bounce=normalize(vec3(-sign(p.x)*.79,.41,-.14));
        float rim=1.-smoothstep(.09,.77,abs(dot(N,V)));
        float glint=pow(max(0.,dot(N,normalize(V+bounce))),9.);
        float rake=.31+.69*pow(.5+.5*cos(height*1.41-.53),2.);
        c+=violet*(.026+rim*.23+glint*.42)*rake;
      }
    }
    if(kind<.5 && abs(p.x)<1.98 && p.y>.42 && p.y<1.45 && p.z> -1.033 && p.z<-.95) {
      float edge=pow(1.-abs(dot(N,V)),2.);
      vec3 localGel=(uPointLight[6].rgb+uPointLight[7].rgb)*.003;
      c+=(vec3(.030,.022,.032)+localGel*.34)*(.26+.74*edge);
    }
    if(kind>5.5) {
      // Only a little bounced light reaches the backs of the closest spectators.
      float rim=pow(1.-abs(dot(N,V)),2.8), fromStage=max(0.,dot(N,normalize(vec3(-p.x,.38,-1.6))));
      c=A*.17+vec3(.018,.009,.035)*(rim*.6+.4*fromStage);
    }
    if(kind>.5 && kind<1.5 && N.y>.7) {
      // Reflect the actual rear screen's contour along the view ray on the satin deck.
      vec3 R=reflect(-V,N);
      if(R.z<-.015) {
        float d=(-4.38-p.z)/R.z;
        vec2 impact=p.xy+R.xy*d;
        float mask=(1.-smoothstep(2.6,3.2,abs(impact.x)))*smoothstep(.1,.4,impact.y);
        // Coarse satin scatter breaks a reflected tube into a pool; fine scratches catch
        // its brightest fragments in short horizontal streaks across the audience floor.
        float broad=grain(p.xz*vec2(1.32,2.40));
        float broken=grain(p.xz*vec2(4.12,28.5));
        float brush=grain(p.xz*vec2(12.4,82.));
        float jitter=.19*(broad-.5)+.105*(broken-.5)+.055*(brush-.5);
        float spacing=abs(impact.x)/2.32+abs(impact.y-2.45)/2.25;
        float outerGlow=exp(-abs(spacing-1.+jitter)*9.);
        float innerGlow=exp(-abs(spacing-.66+jitter*.78)*8.);
        float falloff=smoothstep(-.4,.52,impact.y)*(1.-smoothstep(4.3,5.6,impact.y));
        c+=vec3(.036,.017,.069)*(outerGlow+.45*innerGlow)*falloff*mask*(.34+.66*broken);
        if(p.y<-.08) {
          vec3 lip=p+R*((-.625-p.z)/R.z);
          float lamp=exp(-abs(lip.y-.18+jitter)*3.6);
          float lampAxis=abs(abs(lip.x)-3.79+jitter*.53);
          float run=max(0.,lip.y-.18);
          float gloss=.82+.39*broad;
          float broadPool=exp(-pow(lampAxis/(.76+.22*run),2.))*exp(-run*1.37);
          float hotPool=exp(-pow(lampAxis/(.35+.10*run),2.))*exp(-run*1.81);
          float strips=.24+.76*broken;
          float scratch=.26+.74*smoothstep(.13,.76,broken*.55+brush*.45);
          c+=vec3(.62,.198,.050)*broadPool*strips*gloss
              +vec3(.93,.43,.109)*hotPool*scratch*.54;
          c+=vec3(.075,.025,.125)*exp(-abs(lip.y-.18+jitter)*2.8)
             *(1.-smoothstep(5.0,6.2,abs(lip.x)))*strips*(.38+.62*broad);
          // Light patches on the wings follow the actual show gels and dimmers.
          for(int i=0;i<8;i++) {
            vec4 pos=uPointPos[i],power=uPointLight[i];
            float xpool=exp(-abs(lip.x-pos.x*.84+jitter)*1.61);
            float stageBounce=exp(-abs(lip.y-.68+jitter)*1.82);
            c+=power.rgb*.00162*xpool*max(lamp,stageBounce*.83)*strips;
          }
        }
      }

    }
  }
  o=vec4(finish(max(c,0.),vDepth),1.);
}`

function truss(mesh) {
  const z = -1.8, y = 5.16, half = 6.62
  for (const h of [-.16, .15]) {
    for (const d of [-.17, .17]) mesh.rod([-half,y+h,z+d],[half,y+h,z+d],.041,purpleMetal)
  }
  for (let bay = 0; bay < 29; bay++) {
    const x = -half + bay * .46
    for (const d of [-.17,.17]) {
      const up = bay % 2 ? .15 : -.16
      mesh.rod([x,y+up,z+d],[x+.46,y-up,z+d],.025,gunmetal)
    }
    if (bay % 2 === 0) mesh.rod([x,y-.16,z-.17],[x,y-.16,z+.17],.029,purpleMetal)
  }
  for (const side of [-1,1]) {
    const x = side * 6.03, halfWidth=.205
    for (const dx of [-halfWidth,halfWidth]) {
      for (const dz of [-.15,.15]) mesh.rod([x+dx,0,-.2+dz],[x+dx,5.18,-.2+dz],.043,purpleMetal,STEEL,7)
    }
    for (let i=0;i<10;i++) {
      const dx=i%2?halfWidth:-halfWidth, bottom=i*.51
      mesh.rod([x+dx,bottom,-.05],[x-dx,bottom+.51,-.05],.029,'#685974',STEEL,6)
      mesh.rod([x+halfWidth,bottom,-.2+Math.sign(dx)*.15],[x+halfWidth,bottom+.51,-.2-Math.sign(dx)*.15],.022,gunmetal)
    }
    mesh.rod([x,5.10,-.2],[x,5.10,-2.30],.075,gunmetal)
    for(const h of [.34,2.72]){
      mesh.rod([side*5.03,h,-.06],[x,h,-.06],.034,gunmetal)
      mesh.rod([side*5.11,h-.015,-.06],[x,h+.32,-.06],.025,gunmetal)
    }
    for (let i = 0; i < 5; i++) {
      const a = .065*i
      const by = 4.54-.25*i, bz=-1.74+.036*i
      mesh.mesh(translate(rotateX(box(.56,.242,.42),a),side*5.75,by,bz),rubber)
      mesh.mesh(translate(rotateX(box(.51,.199,.02),a),side*5.75,by,bz+.211), '#504c59', GRILLE)
      mesh.block(side*5.75-.16,by-.055,bz+.219,.05,.012,.009,[.18,.14,.17],PRACTICAL)
    }
    for(const dx of [-.19,.19]) mesh.rod([side*5.75+dx,5.0,z],[side*5.75+dx,4.55,z],.012,'#514c5c')
  }
}

function deck(mesh) {
  // The lower apron is y=0 under the moving fixtures. A shallow performance riser brings the
  // console into silhouette, while the satin auditorium floor can catch the lights in front.
  mesh.block(0,-.19,4.3,25,.16,23,'#302a36',FLOOR)
  mesh.block(0,-.055,-2.01,13.63,.11,5.16,'#36303c',FLOOR)
  mesh.block(0,.15,-1.357,12.37,.30,1.414,'#403847',FLOOR)
  mesh.block(0,.284,-.64,12.36,.034,.025,'#655969')
  mesh.block(0,.146,-.637,12.33,.22,.011,'#2b2532',GRILLE)
  mesh.block(0,.073,-.43,12.57,.146,.424,'#39313f',FLOOR)
  mesh.block(0,.142,-.21,12.56,.014,.014,'#675764')
  mesh.block(0,-.009,.568,13.59,.017,.010,'#493d50')
  for(const side of [-1,1]) {
    mesh.block(side*3.79,.18,-.625,1.19,.025,.021,[.85,.365,.147],PRACTICAL)
    mesh.block(side*3.79,.134,-.204,1.20,.012,.009,[.30,.109,.046],PRACTICAL)
    // Stage panels have seams only in the working wings, outside the reflected practicals.
    for(let j=0;j<4;j++) {
      const z=-3.98+j*1.12
      mesh.block(side*5.25,.002,z,2.95,.004,.010,'#2f2935')
      mesh.block(side*6.59,.008,z,.064,.013,.026,[.16,.079,.064],PRACTICAL)
    }
  }
}

function backdrop(mesh) {
  mesh.block(0,3.10,-5.,22,7.4,.16,'#282232',FABRIC)
  const outline = [[0,1],[1,0],[0,-1],[-1,0]]
  // Each diamond is an open centre of four independently hung battens. Dark breaks mark
  // the suspension joints at its corners and halfway down its upper diagonal.
  for (let layer=0;layer<2;layer++) {
    const rx=2.32-layer*.76, ry=2.25-layer*.73, z=-3.76-.31*layer
    const ring=outline.map(([x,y])=>[x*rx,2.45+y*ry,z])
    ring.forEach((p,i)=>{
      const q=ring[(i+1)%ring.length]
      const lerp=t=>p.map((v,j)=>v*(1-t)+q[j]*t)
      for(const [start,end] of (i===0||i===3?[[.055,.52],[.59,.987]]:[[.015,.985]])) {
        const a=lerp(start), b=lerp(end)
        mesh.rod(a,b,.053,'#625267',STEEL,5)
        a[2]+=.041; b[2]+=.041
        mesh.rod(a,b,layer===0?.024:.018,layer===0?[1.62,.98,2.55]:[1.10,.75,1.76],PRACTICAL,6)
      }
    })
  }
  const screen=outline.map(([x,y])=>[x*2.7,2.44+y*2.44,-4.38])
  for(let i=0;i<screen.length;i++) mesh.mesh([0,2.44,-4.38,...screen[i],...screen[(i+1)%screen.length]],'#241c31',SCREEN)
  for(const side of [-1,1]) {
    // A fan of slanted steel baffles catches side light above a bank of recessed acoustic fins.
    for(let i=0;i<8;i++) {
      const x=side*(3.50+i*.32), y=2.33+i*.04
      mesh.mesh(translate(rotateZ(box(.16,3.91-i*.08,.11),-side*.135),x,y,-4.14),'#332d3d')
      if(i%3===0)mesh.mesh(translate(rotateZ(box(.024,3.64-i*.09,.012),-side*.135),x-side*.048,y-.08,-4.078),[.048,.024,.066],PRACTICAL)
    }
    for(let i=0;i<14;i++) {
      const x=side*(6.1+i*.27)
      mesh.block(x,2.88,-4.59,.092,5.95,.32,i%2?'#292531':'#38303e')
    }
  }
}

function performer(mesh) {
  const shirt='#47404b', sleeve='#5b505a', skin='#896b6b', jeans='#38323d'
  mesh.joint=1
  for(const side of [-1,1]) {
    const ankle=[side<0?-.33:.23,.48,-1.71+side*.07]
    const knee=[side<0?-.24:.17,.85,-1.66+side*.09]
    mesh.oval(ankle[0]-.03,.438,ankle[2]+.034,.120,.055,.167,'#2a2631')
    mesh.rod(ankle,knee,.075,jeans,STEEL,9,.095)
    mesh.rod(knee,[side*.14,1.23,-1.75],.092,jeans,STEEL,9,.115)
  }
  // Different centre, radius and shoulder height around each ring give the shirt its slouch.
  const rings=[[.012,1.12,-1.72,.225,.153],[.011,1.25,-1.72,.247,.151],
    [-.040,1.54,-1.68,.249,.159],[-.103,1.78,-1.64,.303,.176],
    [-.104,1.89,-1.60,.199,.135],[-.137,1.94,-1.59,.103,.109]]
  const section=(r,i)=>{
    const a=i*Math.PI/6, cs=Math.cos(a)
    return [r[0]+cs*r[3],r[1]+cs*.055*smooth(r[1],1.25,1.8),r[2]+Math.sin(a)*r[4]]
  }
  function smooth(v,a,b){return Math.max(0,Math.min(1,(v-a)/(b-a)))}
  for(let row=1;row<rings.length;row++) for(let i=0;i<12;i++) {
    const a=section(rings[row-1],i),b=section(rings[row-1],i+1),c=section(rings[row],i+1),d=section(rings[row],i)
    mesh.mesh([...a,...d,...c,...a,...c,...b],shirt)
  }
  mesh.rod([-.139,1.87,-1.59],[-.168,2.062,-1.53],.092,'#6f5559',STEEL,10)
  mesh.joint=2
  const head=rotateZ(rotateX(scale(sphere(1,3),.148,.177,.145),.39),.48)
  mesh.mesh(translate(head,-.197,2.115,-1.488),'#685158')
  mesh.mesh(translate(rotateZ(rotateX(scale(sphere(1,2),.163,.157,.15),.38),.50),-.206,2.191,-1.52),'#39323c')
  mesh.oval(-.289,2.084,-1.384,.041,.039,.054,'#70585c')
  mesh.oval(-.239,2.27,-1.54,.138,.099,.121,'#312b34')
  mesh.oval(-.203,2.13,-1.635,.104,.108,.093,'#322b35')
  const band=[[-.347,2.149,-1.47],[-.341,2.253,-1.52],[-.262,2.326,-1.56],
    [-.155,2.326,-1.6],[-.075,2.24,-1.57],[-.059,2.143,-1.54]]
  for(let i=1;i<band.length;i++) mesh.rod(band[i-1],band[i],.020,'#827284',STEEL,7)
  for(const [x,y,z] of [band[0],band[5]]) {
    mesh.oval(x,y,z,.049,.071,.061,'#332d39')
    mesh.oval(x-.003,y,z+.033,.036,.053,.040,'#695b6e')
  }
  mesh.joint=3
  const shoulder=[-.341,1.802,-1.56], elbow=[-.689,1.733,-1.472], wrist=[-.958,1.66,-1.32]
  mesh.rod(shoulder,elbow,.116,sleeve,STEEL,10,.077)
  mesh.oval(...elbow,.079,.079,.071,sleeve)
  mesh.rod(elbow,wrist,.073,skin,STEEL,9,.047)
  mesh.rod([-.904,1.675,-1.354],[-.936,1.665,-1.331],.055,'#aea0a9',STEEL,8)
  mesh.oval(-1.002,1.644,-1.273,.087,.038,.064,skin)
  mesh.joint=4
  const rightElbow=[.395,1.804,-1.545]
  mesh.rod([.167,1.894,-1.67],rightElbow,.108,shirt,STEEL,10,.079)
  mesh.oval(...rightElbow,.081,.078,.078,sleeve)
  mesh.rod(rightElbow,[.031,2.109,-1.485],.075,skin,STEEL,9,.049)
  mesh.oval(-.022,2.144,-1.487,.067,.071,.042,skin)
  mesh.joint=0
}

function mixer(mesh) {
  for(const side of [-1,1]) {
    const x=side*.97,z=-1.285
    const platter=(radius,height,y,color,surface=STEEL)=>{
      mesh.mesh(translate(rotateX(cylinder(radius,height,32),.19),x,y,z),color,surface)
    }
    platter(.232,.047,1.593,'#423b4d')
    platter(.234,.014,1.620,'#b8a4ba')
    platter(.216,.013,1.630,'#3f384b')
    platter(.123,.014,1.640,'#7d7287')
    mesh.block(x,1.647,z,.054,.008,.018,[.27,.19,.25],PRACTICAL)
    for(let j=0;j<4;j++) {
      const px=side*(1.33+j*.059),pz=-1.182
      mesh.block(px,1.59,pz,.043,.019,.056,[.23,.13+.057*j,.32],PRACTICAL)
    }
    for(let i=0;i<3;i++) {
      const px=side*(1.35+i*.105)
      mesh.mesh(translate(cylinder(.036,.079,9),px,1.624,-1.48),'#9c8695')
      mesh.rod([px,1.665,-1.48],[px,1.665,-1.464],.006,'#ddd1ca',STEEL,5)
    }
  }
  // Front-panel fader caps, three standing rotary banks and looped patch leads break the skyline.
  mesh.mesh(translate(rotateX(box(.84,.081,.46),.17),0,1.568,-1.31),'#3b3446')
  for(let channel=0;channel<5;channel++){
    const x=-.30+channel*.15
    for(let j=0;j<3;j++) {
      const z=-1.46+j*.094,y=1.64-j*.014
      mesh.mesh(translate(cylinder(.029,.056,10),x,y,z),j===0?'#c6a8a3':'#81728b')
    }
    mesh.block(x,1.611,-1.13-.013*(channel%3),.080,.028,.043,'#a897a5')
  }
  for(let i=0;i<3;i++) {
    const s=i===2?-1:1,x=s*(1.42+i*.085),h=1.80-.025*i
    const cable=[[x,1.595,-1.57],[x-s*.008,h-.055,-1.63],[x+s*.067,h,-1.69],
      [x+s*.19,h-.025,-1.70],[x+s*.274,1.63,-1.66],[x+s*.26,1.51,-1.53]]
    for(let j=1;j<cable.length;j++) mesh.rod(cable[j-1],cable[j],.013,'#504657',STEEL,6)
    mesh.block(x,1.618,-1.56,.042,.068,.036,'#a98b8f')
  }
}

function performanceDeck(mesh) {
  mesh.block(0,.347,-1.58,4.18,.094,1.35,'#37303d',FLOOR)
  mesh.block(0,.392,-.897,4.16,.013,.016,'#64576b')
  performer(mesh)
  const tableStart=mesh.positions.length
  const tableY=.985
  mesh.block(0,tableY,-1.33,1.77,.075,.64,'#58505c')
  mesh.block(0,tableY-.056,-1.005,1.80,.067,.035,'#39313f')
  // An open, braced steel booth lets the rear haze read around the performer's legs.
  mesh.block(0,.208,-1.001,1.80,.019,.028,'#9c91a3')
  mesh.block(0,tableY-.084,-1.002,1.80,.016,.026,'#a69aad')
  for(const side of [-1,1]) {
    const x=side*.888
    mesh.rod([x,.204,-.997],[x,tableY,-.997],.018,'#c2adbc',STEEL,7)
    mesh.rod([x,tableY-.075,-.995],[side*.61,tableY-.43,-.995],.016,'#b6a4b5',STEEL,7)
  }
  for(const side of [-1,1]) {
    const x=side*.76
    mesh.rod([x,.16,-1.62],[x,tableY-.03,-1.085],.031,gunmetal)
    mesh.rod([x,.16,-1.085],[x,tableY-.03,-1.62],.031,gunmetal)
    mesh.block(side*.48,tableY+.057,-1.31,.58,.056,.36,'#38303c')
    mesh.block(side*.46,tableY+.088,-1.31,.53,.006,.31,'#514657')
    for(let i=0;i<5;i++) mesh.block(side*(.25+.065*i),tableY+.095,-1.19,.038,.008,.029,[.31,.19+.033*i,.30],PRACTICAL)
  }
  mesh.mesh(translate(rotateX(box(.36,.209,.016),-.18),.54,tableY+.169,-1.53),'#413642')
  mesh.block(0,tableY+.095,-1.32,.25,.044,.33,'#59505d')
  for(let i=tableStart;i<mesh.positions.length;i+=3) {
    mesh.positions[i]*=2.16
    mesh.positions[i+1]=.394+(mesh.positions[i+1]-.15)*1.27
  }
  mixer(mesh)
  for (const side of [-1,1]) {
    const x=side*2.48
    mesh.mesh(translate(rotateX(box(.53,.25,.46),-.22),x,.426,-.66),'#302c36')
    mesh.mesh(translate(rotateX(box(.46,.21,.022),-.22),x,.454,-.437),'#58515e',GRILLE)
    mesh.rod([x-side*.20,.312,-.73],[x-side*.52,.312,-.81],.011,'#39313b')
    mesh.rod([x-side*.52,.312,-.81],[x-side*.69,.312,-1.21],.011,'#39313b')
  }
}

function audience(mesh) {
  // A seated row nearest the stage and two taller people at the sides. Heads, hair,
  // shoulders and collars overlap at different depths instead of repeating a flat cutout.
  const spectators = [
    [-3.79,6.88,1.57,.29,1], [-3.00,6.38,1.58,.27,0], [-2.15,5.87,1.47,.245,2],
    [2.15,6.10,1.37,.24,1], [2.88,6.39,1.49,.26,2], [3.48,6.20,1.62,.28,0],
    [-5.04,5.49,1.43,.32,2], [5.11,5.52,1.47,.30,1]
  ]
  for(const [x,z,top,width,hair] of spectators) {
    const side=Math.sign(x), y=top-.199
    const silhouette=(cx,cy,cz,rx,ry,rz,tone,detail=1)=>{
      mesh.mesh(translate(scale(sphere(1,detail),rx,ry,rz),cx,cy,cz),tone,AUDIENCE)
    }
    mesh.rod([x,y-.80,z+.015],[x,y-.39,z],width*.85,'#15131b',AUDIENCE,9,width*1.05)
    silhouette(x,y-.76,z,width*.93,.22,.181,'#19141e',1)
    silhouette(x,y-.37,z-.012,width*1.16,.147,.18,'#17131d')
    silhouette(x,y-.19,z,.081,.146,.094,'#261a24')
    for(const dir of [-1,1]) {
      const shoulder=[x+dir*width*.87,y-.36,z], elbow=[x+dir*width*1.14,y-.60,z+.035]
      mesh.rod(shoulder,elbow,.098,'#1e1621',AUDIENCE,7,.075)
      mesh.rod(elbow,[x+dir*width*1.02,y-.88,z+.023],.075,'#18151c',AUDIENCE,7,.063)
      mesh.rod([x+dir*.096,y-.81,z+.020],[x+dir*.122,-.60,z+.012],.111,'#16131a',AUDIENCE,8,.077)
    }
    silhouette(x,y,z,.116,.173,.122,'#2a202a')
    silhouette(x+side*.010,y+.055,z-.0001,.124,.127,.135,'#1c1821')
    silhouette(x-side*.032,y-.01,z-.105,.048,.054,.063,'#291e28')
    if(hair===0) {
      silhouette(x+.018,y-.065,z+.046,.129,.152,.135,'#1b1620')
      silhouette(x-side*.027,y-.15,z+.065,.096,.106,.094,'#17131c')
    } else if(hair===1) {
      silhouette(x-side*.036,y+.118,z+.055,.103,.078,.089,'#19151f')
    } else {
      silhouette(x,y+.062,z+.015,.148,.08,.144,'#211b26')
      silhouette(x-side*.047,y+.033,z-.095,.155,.019,.107,'#221a25',1)
    }
  }
}

export function createVenue(lights,showTime={value:0}) {
  const mesh=new VenueMesh()
  deck(mesh)
  backdrop(mesh)
  truss(mesh)
  performanceDeck(mesh)
  audience(mesh)
  const node=mesh.node(lights,showTime)
  node.name='Live stage • lighting truss, diamond portal, musician and audience'
  node.dispose=()=>node.geometry.dispose()
  return node
}
