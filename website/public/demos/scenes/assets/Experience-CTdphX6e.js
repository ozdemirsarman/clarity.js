import{N as se,G as ot,T as Yt,r as Oe,a as Ut,P as ja,S as Da,i as jt,B as fe,A as Ba,j as Dt,s as ne,d as le,e as I,c as vt,g as te,b as U,u as Ja,f as Ha,l as de,x as et,m as Va,y as tt,z as gt,v as qa,h as oe}from"./Scene-DoSXU_Wf.js";import{r as Qa}from"./pick-Cx05sIbk.js";import{B as wt}from"./exhibits-CBQ6lAdf.js";import{l as Ka}from"./pack-DBj5YB0I.js";import{a as yt,r as $a}from"./audio-C4-km5kM.js";function en(t){const n=t instanceof Uint8Array?t:new Uint8Array(t.buffer??t,t.byteOffset??0,t.byteLength),a=new DataView(n.buffer,n.byteOffset,n.byteLength);if(n.byteLength<20||a.getUint32(0,!0)!==1179937895)throw new Error("[clarity-gl] not a .glb file");let o=12,r=null,i=null;for(;o+8<=n.byteLength;){const s=a.getUint32(o,!0),d=a.getUint32(o+4,!0),u=n.subarray(o+8,o+8+s);d===1313821514?r=JSON.parse(new TextDecoder().decode(u)):d===5130562&&(i=u),o+=8+s+(4-s%4)%4}if(!r)throw new Error("[clarity-gl] a .glb file with no JSON in it");return{json:r,bin:i}}const tn=`
in vec3 position, normal, fin, pivot;
in vec2 uv;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 stroke;
uniform vec4 anatomy;
uniform vec4 traits,bodyProfile;
out vec2 vUv,vBodyXY;
out vec3 vWorld,vNormal,vSkin;
out float vFin,vEye,vDepth;
vec2 rotate2(vec2 p,float phi){
 float c=cos(phi),s=sin(phi);
 return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
}
float sweep(float s){
 float a=max(.004,anatomy.x+s*(anatomy.y+s*anatomy.z));
 float t=6.2831853*(s/anatomy.w-stroke.y);
 float cruising=a*stroke.z*(sin(t)+.075*sin(2.*t+.65));
 // Garden eels sway from their burrow: the head travels and the tail stays put.
 float tip=1.-s;
 float anchored=tip*tip*(.095*sin(stroke.x*.82+traits.w+tip*2.3)+.055*sin(stroke.x*1.34+tip*3.6));
 return mix(cruising,anchored,traits.y);
}
void main(){
 vec3 p=vec3(position.z,position.y,-position.x),n=normal;
 vBodyXY=p.xy;
 float id=floor(fin.x+.5),weight=clamp(fin.y,0.,1.);
 float u=clamp(traits.x-p.x,0.,1.);
 float h=clamp((p.y-bodyProfile.x)/(bodyProfile.y-bodyProfile.x),-.32,1.32);
 vSkin=vec3(u,h,1.-step(.5,id));
 // Disc-shaped fish have nearly planar flanks. Their scales follow the
 // larger cross section and roll more sharply around the cheek and belly.
 n=normalize(n+vec3(.44*(1.-smoothstep(.02,.25,u)),
                     (h-.5)*(1.12+.45*bodyProfile.z),0.)*vSkin.z);
 float side=sign(pivot.z);
 if(id==4.){
  // Pectoral fins have distinct hinges on the left and right. They scull even
  // when the animal is holding station, while the membrane lags the base.
  float flap=6.28318*(stroke.y*.72+side*.09)-weight*.95;
  float angle=side*weight*(.37+.42*sin(flap)+.075*sin(2.*flap-.5));
  p.xz=pivot.xz+rotate2(p.xz-pivot.xz,-angle);
  n.xz=rotate2(n.xz,-angle);
  float cup=.09*cos(flap-.7)*weight;
  p.yz=pivot.yz+rotate2(p.yz-pivot.yz,side*cup);
  n.yz=rotate2(n.yz,side*cup);
 }else if(id>=1.&&id<4.){
  float feather=fin.z*(.075+.055*sin(stroke.y*3.51+traits.w));
  p.xy=pivot.xy+rotate2(p.xy-pivot.xy,feather);
  n.xy=rotate2(n.xy,feather);
  p.z+=.004*weight*weight*sin(stroke.y*5.27-p.x*7.);
 }
 float s=clamp(traits.x-p.x,0.,1.);
 // Breathing expands the opercular area below and behind the eye.
 float breathe=.5+.5*sin(stroke.x*(1.65+anatomy.w*.36)+traits.w);
 float operculum=smoothstep(.07,.16,s)*(1.-smoothstep(.21,.32,s))
                  *(1.-smoothstep(.00,.14,p.y))*(1.-step(.5,id));
 p.z+=sign(p.z)*.007*operculum*breathe;
 p.y-=.004*operculum*breathe;
 float slope=(sweep(s+.003)-sweep(s-.003))/.006;
 p.z+=sweep(s);
 n=normalize(vec3(n.x+slope*n.z,n.y,n.z));
 vec4 w=modelMatrix*vec4(-p.z,p.y,p.x,1.);
 vec4 eye=viewMatrix*w;
 vNormal=normalize(mat3(modelMatrix)*vec3(-n.z,n.y,n.x));
 vWorld=w.xyz;vDepth=-eye.z;vUv=uv;
 vFin=id>=.5&&id<5.5?1.:0.;
 vEye=1.-step(.25,abs(id-6.));
 gl_Position=projectionMatrix*eye;
}`,an=`
in vec2 vUv,vBodyXY;
in vec3 vWorld,vNormal,vSkin;
in float vFin,vEye,vDepth;
uniform sampler2D atlas,headAtlas;
uniform vec3 cameraPosition;
uniform vec4 stroke;
uniform vec4 bodyProfile,traits,photoMap;
uniform vec2 warmSpecies;
uniform float layer;
out vec4 pixel;
void main(){
 vec4 texel=texture(atlas,vUv);
 float fin=smoothstep(.2,.82,vFin);
 float alpha=texel.a*mix(1.,.88,fin);
 if(alpha<.065)discard;
 if(layer<.5&&alpha<.965)discard;
 if(layer>.5&&alpha>=.965)discard;
 vec3 eye=normalize(cameraPosition-vWorld);
 vec3 n=normalize(vNormal);
 if(dot(n,eye)<0.)n=-n;
 vec3 key=normalize(vec3(-.55,.81,.20));
 vec3 halfVector=normalize(eye+key);
 float incidence=max(0.,dot(n,key));
 float up=clamp(.5+.5*n.y,0.,1.);
 float rim=pow(1.-clamp(dot(eye,n),0.,1.),2.4);
 float h=vSkin.y,u=vSkin.x,skin=vSkin.z,tang=bodyProfile.z,chromis=bodyProfile.w;
 if(max(skin,vEye)>.5){
   vec2 hp=photoMap.xy-vBodyXY*photoMap.zw;
   vec4 face=texture(headAtlas,hp);
   float area=smoothstep(.003,.026,min(hp.x,hp.y))*
              smoothstep(.0,.032,1.-hp.y)*(1.-smoothstep(.77,.986,hp.x));
   texel.rgb=mix(texel.rgb,face.rgb,area*face.a*max(skin,vEye));
 }
 float flank=smoothstep(.08,.88,h),shoulder=exp(-pow((h-.74)*4.4,2.))*
                       (1.-smoothstep(.51,.83,u));
 float cheek=exp(-pow((u-.176)*9.0,2.)-pow((h-.50)*2.15,2.));
 vec3 pigment=pow(max(texel.rgb,vec3(.0)),vec3(2.2));
 // Tang iridophores return more turquoise in grazing sunlight. Mask them from
 // the ink-black palette markings, the eyes, and the yellow caudal fin.
 float blue=smoothstep(.12,.53,texel.b-max(texel.r,texel.g)) * tang;
 float luma=dot(pigment,vec3(.21,.70,.09));
 float orange=warmSpecies.x*smoothstep(.16,.55,texel.r-texel.b);
 float ivory=warmSpecies.x*smoothstep(.23,.66,min(texel.r,min(texel.g,texel.b)));
 pigment+=orange*vec3(.22,.049,.001);
 pigment+=ivory*vec3(.31,.28,.21);
 pigment=mix(pigment,vec3(.48,.91,1.07)*luma,chromis*.79);
 pigment*=1.+traits.z*.35;
 vec2 q=vWorld.xz*1.44+vec2(vWorld.y*.67,-vWorld.y*.52);
 float t=stroke.x*.37;
 float field=sin(q.x*2.18+.62*sin(q.y*3.1-t)+t)+
             .73*sin(q.y*2.44+q.x*.34+.60*sin(q.x*2.91+t*.8)-t*.82);
 float lightNet=exp(-abs(field)*11.)*(.18+.82*up);
 vec3 lit=pigment*(vec3(.20,.29,.40)+vec3(.19,.27,.38)*up+
                  vec3(1.07,.99,.80)*incidence+lightNet*vec3(.51,.58,.43));
 lit*=mix(1.,.46+.58*flank,skin);
 // Orange cnidarian residents take a warm bounce from their host. The
 // broad, pale bands reflect the sandy floor even on the shaded flank.
 lit+=orange*vec3(.078,.016,.001)*(.70+.30*up);
 lit+=ivory*vec3(.086,.077,.055)*(.63+.37*up);
 lit+=blue*(vec3(.005,.022,.036)*flank+shoulder*vec3(.009,.053,.095)*
             (.31+.69*incidence+lightNet)+cheek*vec3(.002,.012,.033));
 // A second, slender band follows the shoulder. It breaks up as ripples
 // cross the fish instead of outlining the whole silhouette.
 float crest=exp(-pow((h-.91+.052*cos(u*10.5))*10.,2.));
 float sunlit=sin(4.1*vWorld.x+3.7*vWorld.z+1.6*sin(vWorld.y*12.+t)+t)*.5+.5;
 lit+=crest*blue*vec3(.027,.082,.117)*(.17+.83*sunlit);
 lit+=fin*tang*smoothstep(.86,1.14,h)*vec3(.077,.088,.048)*(.09+sunlit*.75);
 lit+=pigment*vec3(.24,.20,.14)*lightNet*cheek;
 // Rows of overlapping scales are resolved only where at least one scale
 // covers a pixel, so distant fish retain smooth silhouettes in motion.
 vec2 rows=vec2(u*93.,h*35.);
 float coverage=1.-smoothstep(.27,1.35,max(fwidth(rows.x),fwidth(rows.y)));
 rows.x+=mod(floor(rows.y),2.)*.5;
 vec2 cell=fract(rows)-vec2(.5,.34);
 float scallop=exp(-abs(length(cell*vec2(1.,1.35))-.49)*19.)*smoothstep(-.10,.28,cell.y);
 float scales=skin*coverage*scallop;
 float gleam=pow(max(dot(n,halfVector),0.),19.);
 lit+=scales*(vec3(.014,.039,.045)+.085*pigment)*(.19+.81*incidence);
 lit+=(vec3(.067,.106,.110)*gleam+vec3(.012,.034,.046)*rim)*
      (.27+.73*flank)*(.40+.60*skin);
 lit+=vEye*pow(max(dot(n,halfVector),0.),48.)*vec3(.49,.58,.62);
 if(tang>.5){
   // Closed lip follows the original photographed jaw hinge. Its small
   // relief catches the overhead light immediately below the crease.
   float lipY=-.024-.007*smoothstep(.0,.030,u)+.002*sin(u*160.);
   float mouth=(1.-smoothstep(.026,.046,u))*skin;
   float lipWidth=max(.0022,.65*fwidth(vBodyXY.y));
   float seam=1.-smoothstep(lipWidth,lipWidth*2.2,abs(vBodyXY.y-lipY));
   lit*=1.-.62*mouth*seam;
   lit+=mouth*exp(-pow((vBodyXY.y-lipY+.006)*174.,2.))*vec3(.064,.050,.044);
   vec2 irisUV=(vBodyXY-vec2(.37225,.06627))/vec2(.0281,.0280);
   float rad=length(irisUV);
   float iris=exp(-pow((rad-.63)*10.,2.));
   lit+=vEye*iris*vec3(.090,.048,.016)*(.63+.37*up);
   float sunmark=exp(-dot(irisUV-vec2(.15,.26),irisUV-vec2(.15,.26))*68.);
   lit+=vEye*sunmark*vec3(.52,.65,.68)*(.49+.51*incidence);
 }
 lit+=fin*vec3(.029,.037,.030)*(rim+.18*lightNet);
 float pale=warmSpecies.y*smoothstep(.38,.82,texel.r)*(.30+.70*fin);
 lit+=pale*(vec3(.049,.043,.029)+vec3(.077,.068,.044)*(incidence+lightNet*.36));
 lit+=warmSpecies.y*fin*(.25+.75*smoothstep(.12,.75,texel.r))*
      (.40*rim+.53*max(0.,n.y)+.17*lightNet)*vec3(.115,.085,.046);
 // Chromis have reflective flanks. Their silver upper scales flash in the
 // sun shafts even when the school is seen over the dark blue water.
 float silver=chromis*skin*(.39+.61*sqrt(luma))*(.29+.71*flank);
 lit+=silver*(vec3(.065,.149,.162)+(.24+incidence*.58+lightNet+.72*gleam)*
              vec3(.104,.164,.148));
 alpha+=warmSpecies.y*fin*(1.-alpha)*.085;
 vec3 color=pow(max(lit,vec3(.00001)),vec3(1./2.2));
 float distant=max(0.,vDepth-4.6);
 float mist=1.-exp(-distant*(.053+.015*chromis));
 color*=exp(-distant*(1.-.46*chromis)*vec3(.023,.007,.002));
 color=mix(color,vec3(.075,.422,.565),min(mist,.79));
 pixel=vec4(color,layer<.5?1.:alpha);
}`,nn=[8,230,462,395],on=[0,384,286,175],sn=[0,291,451,368],rn=[0,326,693,360],cn=[0,384,286,175],ln=[0,267,513,423],dn=[22,393,392,301],pn=[0,288,513,338],hn=[0,296,500,381],un=[76,273,431,416],mn=[0,317,489,386],fn=[4,299,468,364],vn=[0,149,481,631],gn=[0,236,457,450],yn=[0,260,601,506],bn=[0,384,286,175],wn=[8,268,489,372],xn=[0,296,463,356],kn=[65,267,410,399],Mn=[17,197,529,564],Cn=[61,272,463,433],zn=[332,347,322,318],Nn=[0,343,345,262],_n={akanehanagoi:nn,chinanago:on,debasuzume:sn,fueyakko:rn,gamingchinanago:cn,harisenbon:ln,hatatate:dn,honsomewake:pn,kakurekumanomi:hn,kiirohagi:un,mandarin:mn,minokasago:fn,mongara:vn,nanyouhagi:gn,napoleon:yn,nishikianago:bn,royalgramma:wn,rurisuzume:xn,somewake:kn,tatejima:Mn,togecho:Cn,tsubameuo:zn,utsubo:Nn},En=wt+"passage/fish/",Tn=wt+"passage/heads/",Pn={SCALAR:1,VEC2:2,VEC3:3},Wn={5123:Uint16Array,5125:Uint32Array,5126:Float32Array},ie=t=>({value:t});function St(t,n,a){const o=t.accessors[a],r=t.bufferViews[o.bufferView],i=Wn[o.componentType],s=Pn[o.type];if(!i||!s||r.byteStride)throw Error("Unsupported reef model layout");return new i(n.buffer,n.byteOffset+(r.byteOffset||0)+(o.byteOffset||0),o.count*s)}function An(t){let n=2166136261;for(const a of String(t))n=Math.imul(n^a.charCodeAt(0),16777619);return(n>>>0)/4294967296}async function It(t,n){let a;try{const o={imageOrientation:"none",premultiplyAlpha:"none",colorSpaceConversion:"none"};if(a=await createImageBitmap(t,o),a.width>n){const r=a;try{a=await createImageBitmap(r,{...o,resizeWidth:n,resizeHeight:Math.round(r.height*n/r.width),resizeQuality:"high"})}finally{r.close()}}}catch{const o=new Image,r=URL.createObjectURL(t);try{o.src=r,await o.decode();const i=document.createElement("canvas");i.width=Math.min(n,o.naturalWidth),i.height=Math.round(o.naturalHeight*i.width/o.naturalWidth);const s=i.getContext("2d");s.drawImage(o,0,0,i.width,i.height);const d=s.getImageData(0,0,i.width,i.height);return new Yt({width:i.width,height:i.height,data:new Uint8Array(d.data),format:"rgba8",filter:"linear",wrap:"clamp",mipmap:!0,anisotropy:4})}finally{URL.revokeObjectURL(r)}}return new Yt({width:a.width,height:a.height,data:a,format:"rgba8",filter:"linear",wrap:"clamp",mipmap:!0,anisotropy:4})}async function Ln(t,n){const a=En+encodeURIComponent(t)+".glb",o=await fetch(a,{signal:n});if(!o.ok)throw Error(t+" "+o.status);const{json:r,bin:i}=en(await o.arrayBuffer()),s=r.nodes.find(M=>M.extras?.swim),d=s.extras.swim,u=r.meshes[s.mesh].primitives[0],v=u.attributes,l=M=>St(r,i,v[M]),g=l("POSITION"),N=l("_FIN"),k=new Float32Array(g.length);let m=1/0,x=-1/0;for(let M=0;M<k.length;M+=3)k[M]=-g[M+2]/d.length,k[M+1]=g[M+1]/d.length,k[M+2]=g[M]/d.length,N[M]===0&&(m=Math.min(m,k[M+1]),x=Math.max(x,k[M+1]));const C=l("_PIV"),f=new Float32Array(C.length);for(let M=0;M<C.length;M+=3)f[M]=C[M]/d.length,f[M+1]=C[M+2]/d.length,f[M+2]=-C[M+1]/d.length;const c=r.images[0],w=r.bufferViews[c.bufferView],y=w.byteOffset||0,h=await It(new Blob([i.subarray(y,y+w.byteLength)],{type:c.mimeType}),t==="nanyouhagi"?2048:1024),[b,z,E,L]=_n[t],[W,X,O]=d.photo,A=[(W-b)/E,(X-z)/L,O*d.length/E,O*d.length/L],_=await fetch(Tn+encodeURIComponent(t)+".webp",{signal:n});if(!_.ok)throw Error(t+" head "+_.status);const P=await It(await _.blob(),E),F=new ot({attributes:{position:{data:k},normal:{data:l("NORMAL")},uv:{data:l("TEXCOORD_0"),size:2},fin:{data:N},pivot:{data:f}},index:St(r,i,u.indices)});return F.bounds={center:[0,0,0],radius:.94},{texture:h,headTexture:P,geometry:F,swim:d,photoMap:A,bodyProfile:[m,x,+(t==="nanyouhagi"),+(t==="debasuzume")],dispose(){F.dispose();for(const M of[h,P])M.dispose(),M.data?.close?.()}}}function Fn(t,n,a){const o=n.swim,r=An(t.key),i=t.species.includes("chinanago")||t.species==="nishikianago",s={atlas:ie(n.texture),headAtlas:ie(n.headTexture),stroke:ie(new Float32Array([0,r,.6,0])),anatomy:ie([...o.env,o.lambda]),bodyProfile:ie(n.bodyProfile),photoMap:ie(n.photoMap),warmSpecies:ie([+(t.species==="kakurekumanomi"),+(t.species==="minokasago")]),traits:ie([o.snout/o.length,Number(i),+(t.species==="mandarin"),r*6.283])};function d(l){const g={vertex:tn,fragment:an,uniforms:{...s,layer:ie(Number(l))},cull:"none"};return l&&(g.blend="alpha",g.depthWrite=!1),new se(n.geometry,Oe(g))}const u=d(!1),v=d(!0);return a.add(u,v),a.name=t.key,a.reefSpecies=t.species,u.reefSpecies=t.species,v.reefSpecies=t.species,a.scale=[t.length,t.length,t.length],u.name=t.species+" • body",v.name=t.species+" • fins",{root:a,stroke:s.stroke,swim:o,phase:r,cycle:r}}function Yn(t,n){const a=new se,o=[...new Set(t.map(c=>c.species))],r=new Map,i=new Array(t.length),s=new AbortController,d=t.map(c=>{const w=new se;return w.visible=!1,w.reefSpecies=c.species,w});a.add(...d);let u=0,v=0,l=!1,g=null,N=null,k,m=0;function x(c,w,y={}){N=w,k=y,m=c;const h=g==null?0:Math.max(0,Math.min(.25,c-g));if(g=c,!!w)for(let b=0;b<i.length;b++){const z=i[b],E=w[b];if(!z||!E)continue;const L=E.dir,W=E.p,X=E.beat??1,O=Math.atan2(L[0],L[2]),A=-Math.atan2(L[1],Math.hypot(L[0],L[2]));z.root.position[0]=W[0],z.root.position[1]=W[1],z.root.position[2]=W[2],z.root.rotation[0]=A,z.root.rotation[1]=O,z.root.rotation[2]=E.bank||0,z.root.visible=E.visible!==!1;const _=(.42+.4*X)*z.swim.freq;z.cycle+=h*_*(y.soft?.65:1);const P=z.stroke.value;P[0]=c,P[1]=z.cycle,P[2]=z.swim.amp*(.58+.46*X)}}async function C(){for(;!l&&u<o.length;){const c=o[u++],w=await Ln(c,s.signal);if(l){w.dispose();return}r.set(c,w);for(let y=0;y<t.length;y++)t[y].species===c&&(i[y]=Fn(t[y],w,d[y]));N&&x(m,N,k),n?.(++v,o.length)}}const f=Promise.all(Array.from({length:Math.min(4,o.length)},C)).then(()=>!0);return{root:a,ready:f,update:x,dispose(){l=!0,s.abort();for(const c of r.values())c.dispose();r.clear()}}}const Sn="/demos/scenes/assets/reef-panorama-DkcNJgIf.webp",In="/demos/scenes/assets/reef-field-UbOq7QOZ.webp",Zn="/demos/scenes/assets/reef-fan-zuuIWwSr.webp",Xn="/demos/scenes/assets/reef-sand-O0f8yAR4.webp",On="data:image/webp;base64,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",xt=6.7,it=Math.tan(43.6*Math.PI/360),kt=it*16/9,Q=t=>({value:t}),Zt=(t,n,a)=>Math.max(n,Math.min(a,t)),pe=[.193265,.217957,.612372,.612232],Rn=[.067716,.159401,.293924,.485361];function Xt(t,n=[0,0,1,1],a=!1){const o=document.createElement("canvas");o.width=t.width,o.height=t.height;const r=o.getContext("2d",{willReadFrequently:!0});r.drawImage(t,0,0);const{data:i}=r.getImageData(0,0,o.width,o.height),s=o.width,d=o.height;function u(c,w){const y=Zt(c*(s-1),0,s-1.001),h=Zt(w*(d-1),0,d-1.001),b=Math.floor(y),z=Math.floor(h),E=y-b,L=h-z,W=(z*s+b)*4,X=i[W]*(1-E)+i[W+4]*E,O=i[W+s*4]*(1-E)+i[W+s*4+4]*E,A=(X*(1-L)+O*L)/255;return 1/(1/36+(1/8.3-1/36)*Math.pow(A,.52))}const v=(c,w)=>[...Array.from({length:12},(y,h)=>-w*(1-h/12)**1.5),...Array.from({length:c+1},(y,h)=>h/c),...Array.from({length:12},(y,h)=>1+w*((h+1)/12)**1.5)],l=a?v(80,0):v(322,.63),g=a?v(76,0):v(185,.48),N=l.length,k=g.length,m=new Float32Array(N*k*3),x=new Float32Array(N*k*2),C=new Uint32Array((N-1)*(k-1)*6);let f=0;for(let c=0;c<k;c++)for(let w=0;w<N;w++){const y=l[w],h=g[c],b=c*N+w,z=F=>F<0?Math.min(1,-F*.6):F>1?Math.max(0,1-(F-1)*.6):F,E=z(y),L=z(h),W=u(E,L),X=(n[0]+y*n[2]-pe[0])/pe[2],O=(n[1]+h*n[3]-pe[1])/pe[3];if(m.set([(2*X-1)*W*kt,(1-2*O)*W*it,xt-W],3*b),x.set([E,L],2*b),w===0||c===0)continue;const A=b-N-1,_=b-N,P=b-1;Math.abs(m[A*3+2]-m[b*3+2])<Math.abs(m[_*3+2]-m[P*3+2])?C.set([A,_,b,A,b,P],f):C.set([A,_,P,P,_,b],f),f+=6}return{geometry:new ot({attributes:{position:{size:3,data:m},uv:{size:2,data:x}},index:C}),distance:u}}const Ot=`
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 focusPlane;
out vec2 vUv;out vec3 vWorld;
void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;vUv=uv;
 // At macro distances single-view relief lacks the backs of the tiny polyps.
 // Retreat toward their reference projection while keeping the subject's exact
 // contact depth. This behaves like a soft telephoto environmental backplate.
 vec3 fromReference=vWorld-vec3(0.,0.,6.7);
 float z=mix(-fromReference.z,focusPlane.y,focusPlane.x);
 vec3 projected=vec3(0.,0.,6.7)+fromReference*z/max(1.,-fromReference.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(projected,1.);
}`,Gn=`
in vec2 vUv;in vec3 vWorld;
uniform sampler2D reefPhoto, reefField;
uniform vec3 cameraPosition;
uniform vec4 focusPlane;
uniform vec4 reefTime, shadeA, shadeB, bearingA, bearingB;
out vec4 ink;
float sat(float x){return clamp(x,0.,1.);}
float shade(vec4 fish,vec4 dir,float t){
 vec3 p=vWorld;float lift=fish.y-p.y;
 // Shadows pass through the water obliquely; the sand, rock and cave are
 // independent world-space receivers. Distance softens the ray footprint.
 vec2 center=fish.xz+vec2(.54,-.83)*lift;
 vec2 d=p.xz-center;vec2 fw=normalize(dir.xy+vec2(.00001,.00002));
 float len=max(.001,fish.w),along=dot(d,fw)/len,side=dot(d,vec2(-fw.y,fw.x))/len;
 float err=.024+max(0.,lift)*.019;
 float body=length(vec2((along-.055)/.39,side/.165));
 float mask=1.-smoothstep(.73,1.19+err*2.,body);
 float tail=1.-smoothstep(.035,.09+err,abs(side-.031*sin(t*6.+dir.w))-max(0.,(-along-.38)*.55));
 tail*=smoothstep(-.56,-.47,along)*(1.-smoothstep(-.34,-.21,along));
 return max(mask,tail)*exp(-max(0.,lift)*.25)*smoothstep(-.08,.18,lift);
}
// Integrate a soft diagonal light column along the actual camera-to-surface
// segment. Near rock shortens the path while the distant blue channel fills.
float lightColumn(vec2 top,float radius,vec3 viewRay,float travel,float t){
 vec2 lean=vec2(.47,-.16);
 vec2 x=cameraPosition.xz-top-lean*(3.7-cameraPosition.y);
 vec2 ray=viewRay.xz+lean*viewRay.y;
 float aa=dot(ray,ray)+.0008,where=clamp(-dot(x,ray)/aa,0.,travel);
 vec2 nearest=x+where*ray;
 float d2=dot(nearest,nearest)/(radius*radius);
 float h=cameraPosition.y+where*viewRay.y;
 float flicker=.78+.22*sin(t*.53+where*.28+top.x*5.);
 return exp(-d2*2.4)*clamp(where*.30,0.,1.)*smoothstep(-4.4,-.6,h)*flicker;
}
float burrow(vec2 ref,vec2 center){
 vec2 offset=(ref-center)*vec2(1.777,1.);
 float r=length(offset/vec2(.0033,.0019));
 return (1.-smoothstep(.63,1.16,r))*.62;
}
void main(){
 vec2 uv=vUv;vec2 ref=(uv-vec2(.193265,.217957))/vec2(.612372,.612232);vec3 field=texture(reefField,uv).rgb;
 float t=reefTime.x,activity=reefTime.y;
 vec2 wave=vec2(sin(uv.y*71.+uv.x*35.+t*1.40)+.54*sin(uv.x*82.-t*1.11),
                sin(uv.x*43.+uv.y*19.+t*.81)+.38*sin(uv.y*87.-t*1.37));
 vec2 flow=activity*field.b*wave*vec2(.0028,.0033);
 // Give soft anemone tentacles a travelling bend while their feet stay on rock.
 vec2 apos=(ref-vec2(.105,.754))/vec2(.15,.131);
 float anemone=exp(-dot(apos,apos)*2.);
 flow+=anemone*activity*vec2(.0026*sin(t*.81+uv.y*67.+uv.x*19.),.0012*cos(t*.7+uv.x*46.));
 vec2 tap=uv+flow*.612;vec3 c=texture(reefPhoto,tap).rgb;
 // Circle of confusion increases where the remote coral is off the focal plane.
 float blur=focusPlane.x*(.00038+.00035*clamp(abs(6.7-vWorld.z-focusPlane.y)/5.,0.,1.));
 vec2 b=vec2(blur,blur*1.77);
 if(blur>.00015){c=.32*c+.17*(texture(reefPhoto,tap+vec2(b.x,b.y)).rgb+
  texture(reefPhoto,tap-b).rgb+texture(reefPhoto,tap+vec2(b.x,-b.y)).rgb+texture(reefPhoto,tap+vec2(-b.x,b.y)).rgb);}
 vec2 wash=vec2(.0065*sin(t*.80+uv.y*26.)+.004*sin(t*.43+uv.x*24.),
                  .0055*sin(t*.64+uv.x*31.)+.003*cos(t*.93+uv.y*27.))*activity;
 // Transfer only the extracted caustic light, preserving the stationary sand grain.
 float refracted=texture(reefField,uv+wash*.612).g;
 c+=vec3(1.0,.91,.75)*(refracted-field.g)*.82;
 c+=vec3(.072,.070,.051)*refracted*sin(t*.83+uv.x*17.-uv.y*13.)*activity;
 float shadow=max(shade(shadeA,bearingA,t),shade(shadeB,bearingB,t));
 c*=1.-shadow*.43;
 c*=1.-max(burrow(ref,vec2(.43,.75)),max(burrow(ref,vec2(.57,.81)),burrow(ref,vec2(.65,.78))));
 vec3 delta=vWorld-cameraPosition;float travel=length(delta);vec3 ray=delta/max(.001,travel);
 float rays=lightColumn(vec2(-4.,-5.1),.43,ray,travel,t)+.54*lightColumn(vec2(-4.55,-5.62),.20,ray,travel,t)
            +.48*lightColumn(vec2(-3.45,-4.95),.22,ray,travel,t);
 c+=vec3(.068,.100,.092)*rays*activity*(1.-c);
 ink=vec4(clamp(c,0.,1.),1.);
}`,Un=`
in vec3 position;in vec4 seed;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 reefTime;
out vec2 vLocal;out float vAlpha;out vec3 vTint;
void main(){
 float t=reefTime.x*reefTime.y;
 float phi=seed.z*6.283;vec3 p=vec3(-8.5+17.*seed.x, -3.5+7.0*seed.y,3.1-19.2*seed.w);
 p.x+=.44*sin(.17*t+phi)+.125*sin(.61*t+seed.y*23.);
 p.y+=.17*cos(.28*t+seed.x*16.)+.08*sin(.73*t+phi);
 p.z+=.34*cos(.15*t+seed.z*16.);
 vec4 eye=viewMatrix*vec4(p,1.);
 float size=.0023+.0068*pow(seed.w,2.)+.005*(1.-smoothstep(.0,1.9,-eye.z));
 size=max(size,-eye.z*.00031);
 float warm=exp(-pow((p.x+.37*p.y+2.8)/2.0,2.));
 float pulse=.38+.62*pow(.5+.5*cos(phi+t*.44),2.);
 eye.xy+=position.xy*size*vec2(1.+.24*seed.y,.9);
 gl_Position=projectionMatrix*eye;vLocal=position.xy;
 vAlpha=(.11+.20*seed.w+.25*warm)*pulse*smoothstep(.3,2.,-eye.z);
 vTint=mix(vec3(.49,.84,.89),vec3(1.,.91,.72),warm);
}`,jn=`
in vec2 vLocal;in vec3 vTint;in float vAlpha;out vec4 ink;
void main(){float r=dot(vLocal,vLocal);if(r>1.)discard;float a=vAlpha*exp(-5.5*r)*(1.-smoothstep(.5,1.,r));ink=vec4(a*vTint,a);}`;function Dn(t){let n=609808;const a=()=>(n=Math.imul(n,1664525)+1013904223>>>0,n/4294967296),o=420,r=Float32Array.from({length:o*4},a),i=new ot({instances:o,attributes:{position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},seed:{size:4,instanced:!0,data:r}}}),s=Oe({vertex:Un,fragment:jn,uniforms:{reefTime:t},blend:"add",cull:"none",depthWrite:!1}),d=new se(i,s);return d.cull=!1,d.order=21,d.name="Suspended plankton in the current",d}const Bn=`
in vec2 vUv;in vec3 vWorld;uniform sampler2D fanPhoto;uniform vec4 reefTime,focusPlane;out vec4 ink;
void main(){
 float tip=(1.-smoothstep(.18,.90,vUv.y));float t=reefTime.x;
 vec2 flow=vec2(.0017*sin(t*.55+vUv.y*11.),.0014*cos(t*.84+vUv.x*13.))*tip*reefTime.y;
 vec2 uv=clamp(vUv+flow,vec2(.001),vec2(.999));vec4 fan=texture(fanPhoto,uv);
 if(fan.a<.46)discard;
 vec3 c=fan.rgb;
 ink=vec4(c,1.);
}`,Jn=[["chinanago",.43,.75,-7.96],["nishikianago",.57,.81,-7.23],["gamingchinanago",.65,.78,-7.62]];function Hn(t,n){const[,a,o,r]=t,i=xt-r,s=[(a*2-1)*i*kt,(1-o*2)*i*it,r],d=[0,.024,.033,.042,.055,.073,.094,.12,.153,.205,.27,.38,.54,.77,1.1,1.6,2.3,3.2,4.5,6,8],u=72,v=[],l=[],g=[];for(let x=0;x<d.length;x++)for(let C=0;C<=u;C++){const f=C/u*Math.PI*2,c=d[x],w=Math.cos(f)*c,y=Math.sin(f)*c,h=.056*Math.exp(-(((c-.094)/.054)**2))*(1+.15*Math.cos(4*f)+.09*Math.sin(7*f)),b=-.09*Math.exp(-((c/.05)**2)),z=.012*Math.sin(w*6.4+.27*y)*Math.sin(y*4.6-.31*w)*Math.min(1,c*1.8);if(v.push(s[0]+w,s[1]-.075*y+.02+h+b+z,s[2]+y),l.push(w,y),x&&C){const E=x*(u+1)+C;g.push(E-u-2,E-u-1,E,E-u-2,E,E-1)}}const N=new ot({attributes:{position:{size:3,data:new Float32Array(v)},uv:{size:2,data:new Float32Array(l)}},index:new Uint16Array(g)}),k=Oe({vertex:Vn,fragment:qn,uniforms:n,blend:"alpha",depthWrite:!0,cull:"none"}),m=new se(N,k);return m.cull=!1,m.order=-16,m.visible=!1,m.name="Carbonate sand and garden eel burrow",m}const Vn=`
 in vec3 position; in vec2 uv; uniform mat4 viewMatrix, projectionMatrix;
 out vec3 vWorld;out vec2 vLocal;
 void main(){vWorld=position;vLocal=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`,qn=`
 in vec3 vWorld;in vec2 vLocal;uniform sampler2D reefPhoto,reefField,grain;
 uniform vec4 reefTime,bedFade;out vec4 ink;
 void main(){
  float t=reefTime.x,dist=length(vLocal);
  float depth=6.7-vWorld.z;
  vec2 src=vec2(.5+vWorld.x/(2.0*depth*.711069), .5-vWorld.y/(2.0*depth*.399976));
  vec2 frame=vec2(.193265,.217957)+src*vec2(.612372,.612232);
  vec3 albedo=texture(reefPhoto,frame).rgb;
  vec2 current=vec2(.0033*sin(t*.65+frame.y*28.)+.0015*sin(t*.44+frame.x*20.),
                    .0030*sin(t*.54+frame.x*31.)+.0013*cos(t*.87+frame.y*29.))*reefTime.y;
  float ripple=texture(reefField,frame+current).g-texture(reefField,frame).g;
  albedo+=vec3(.83,.78,.64)*ripple;
  // The minute fragments have separate density and size at two scales.
  vec2 p=vWorld.xz;vec3 grains=texture(grain,p/1.28).rgb;
  float second=texture(grain,p*.54+vec2(.19,.42)).g-.59;
  vec3 mineral=vec3(.69,.63,.49)+(grains-vec3(.63,.59,.51))*1.24+vec3(second*.32);
  float irradiance=dot(albedo,vec3(.24,.57,.19));
  vec3 color=mix(albedo,mineral*(.24+irradiance*1.03)*vec3(.85,1.02,1.10),.75);
  vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));if(N.y<0.)N=-N;
  color*=.83+.31*dot(N,normalize(vec3(-.67,.88,-.30)));
  float dark=1.-smoothstep(.035,.077,dist);
  color=mix(color,vec3(.084,.080,.055),dark*.93);
  vec2 contact=vLocal-vec2(.025,-.012);
  float bodyShadow=exp(-dot(contact*vec2(9.,18.),contact*vec2(9.,18.)))*.22;
  color*=1.-bodyShadow;
  float farAlpha=1.-smoothstep(1.9,4.6,dist),alpha=bedFade.x*farAlpha;
  if(alpha<.01)discard;
  ink=vec4(clamp(color,0.,1.),alpha);
 }`;function Qn(){const t=new se,n=Q([0,1,0,0]),a=Dn(n),o=Q([0,14,0,0]),r={reefPhoto:Q(null),reefField:Q(null),reefTime:n,focusPlane:o,shadeA:Q([0,0,0,0]),shadeB:Q([0,0,0,0]),bearingA:Q([1,0,0,0]),bearingB:Q([1,0,0,0])},i=Q(null),s=Jn.map(y=>{const h=Q([0,0,0,0]);return{id:y[0],fade:h,node:Hn(y,{reefPhoto:r.reefPhoto,reefField:r.reefField,grain:i,reefTime:n,bedFade:h})}}),d=Oe({vertex:Ot,fragment:Gn,uniforms:r,cull:"none"}),u={fanPhoto:Q(null),reefTime:n,focusPlane:o},v=Oe({vertex:Ot,fragment:Bn,uniforms:u,cull:"none"});t.name="Coral passage, caustic sand and reef overhang",t.add(a,...s.map(y=>y.node));let l,g,N,k=!1,m=null,x=0,C=14;const f=y=>{y?.dispose(),y?.data?.close?.()},c=Promise.all([Sn,In,Zn,On,Xn].map((y,h)=>Ka(y,{srgb:!1,wrap:h===4?"repeat":"clamp",anisotropy:h%2===0?4:1}))).then(([y,h,b,z,E])=>{if(k){for(const W of[y,h,b,z,E])f(W);return}i.value=E,r.reefPhoto.value=y,r.reefField.value=h,u.fanPhoto.value=b;const L=Xt(h.data);l=new se(L.geometry,d),N=L.distance,l.name="Depth-reconstructed coral terraces, cave and sand",l.cull=!1,l.order=-20,g=new se(Xt(z.data,Rn,!0).geometry,v),f(z),g.name="Independently swaying gorgonian silhouette",g.cull=!1,g.order=-18,t.add(l,g)});function w(y,h,b,z){const E=z.poses?.[b],L=z.actors?.[b];if(!E||!L)return;const[W,X,O]=E.p;y.value=[W,X,O,L.length],h.value=[E.dir[0],E.dir[2],0,b*1.3]}return{root:t,ready:c,update(y,h={}){n.value=[y,h.soft?.42:1,0,0];const b=h.selected??h.focusIndex??-1,z=h.poses?.[b],E=performance.now()/1e3,L=h.dt??(m===null?1:E-m),W=h.soft?1:1-Math.exp(-Math.min(.25,Math.max(0,L))*7.4);m=E;let X=0,O=14;if(z&&N){const A=h.actors[b],_=z.anchored&&A.species!=="utsubo",P=_?z.p.map((K,J)=>K-z.dir[J]*A.length*.4):z.p,F=xt-P[2],M=.5+.5*P[0]/(F*kt),D=.5-.5*P[1]/(F*it);O=Math.max(F+(_?5.5:.83),N(pe[0]+M*pe[2],pe[1]+D*pe[3])),X=.97}for(const A of s){const _=h.actors?.[b]?.species===A.id?1:0,P=A.fade.value[0]+(_-A.fade.value[0])*W;A.fade.value=[P,0,0,0],A.node.visible=P>.01}x+=(X-x)*W,C+=(O-C)*W,o.value=[x,C,0,0],w(r.shadeA,r.bearingA,0,h),w(r.shadeB,r.bearingB,1,h)},dispose(){k=!0,a.geometry.dispose();for(const y of s)y.node.geometry.dispose();f(i.value),l?.geometry.dispose(),g?.geometry.dispose(),f(r.reefPhoto.value),f(r.reefField.value),f(u.fanPhoto.value)}}}const Bt=16/9,Jt=43.6,at=[0,0,6.7],nt=2*Math.PI,Ht=t=>t*Math.PI/180,Kn=t=>t*180/Math.PI,_e=(t,n,a)=>Math.max(n,Math.min(a,t)),Vt=(t,n,a)=>{const o=_e((a-t)/(n-t),0,1);return o*o*(3-2*o)},Rt=(t,n,a)=>t+(n-t)*a,ge=t=>{const n=Math.hypot(...t)||1;return t.map(a=>a/n)},st=(t,n,a)=>{const o=2*(at[2]-a)*Math.tan(Ht(Jt/2));return[(t-.5)*o*Bt,(.5-n)*o,a]},Ne={passage:{name:"Sunlit passage"},crown:{name:"Coral crown"},grotto:{name:"Blue grotto"},sand:{name:"Sand garden"},anemone:{name:"Anemone cove"}},$n=[["nanyouhagi","Palette surgeonfish","passage"],["kakurekumanomi","Ocellaris clownfish","anemone"],["mandarin","Mandarinfish","anemone"],["minokasago","Lionfish","grotto"],["debasuzume","Blue green chromis","crown"],["kiirohagi","Yellow tang","passage"],["tatejima","Emperor angelfish","crown"],["tsubameuo","Longfin batfish","passage"],["royalgramma","Royal gramma","grotto"],["akanehanagoi","Peach fairy basslet","crown"],["honsomewake","Bluestreak cleaner wrasse","anemone"],["somewake","Bicolor angelfish","grotto"],["napoleon","Humphead wrasse","passage"],["mongara","Clown triggerfish","grotto"],["hatatate","Fire goby","sand"],["fueyakko","Forcepsfish","crown"],["togecho","Threadfin butterflyfish","crown"],["rurisuzume","Sapphire devil damselfish","anemone"],["harisenbon","Long-spine porcupinefish","grotto"],["utsubo","Japanese moray eel","grotto"],["chinanago","Spotted garden eel","sand"],["nishikianago","Splendid garden eel","sand"],["gamingchinanago","Gaming garden eel","sand"]],ve=$n.map(([t,n,a])=>({id:t,name:n,group:a})),B=[],Ee=[];function Te(t,n,a){const o=B.filter(i=>i.species===t).length+1,r={key:t+"-"+o,species:t,length:n};B.push(r),Ee.push(a)}function bt(t,n){const a=t-(n?.31:0),o=2.05,r=1.15,i=[.24+o*Math.sin(a)+.35*Math.sin(2*a),-.46-.23*Math.sin(a)-.15*Math.sin(2*a)-.03*Math.sin(3*a),-.45+r*Math.cos(a)+.54*Math.sin(2*a)+.1*Math.sin(3*a)],s=[o*Math.cos(a)+.7*Math.cos(2*a),-.23*Math.cos(a)-.3*Math.cos(2*a)-.09*Math.cos(3*a),-r*Math.sin(a)+1.08*Math.cos(2*a)+.3*Math.cos(3*a)];if(n){const d=Math.tanh(1.15*s[0]),u=1.15*(1-d*d)*(-o*Math.sin(a)-1.4*Math.sin(2*a));i[0]-=.7*d+.12*Math.sin(a*2+.8),i[1]+=.48+.14*(1-d*d)+.12*Math.sin(a*2+1.1),i[2]-=1.25+.28*Math.sin(a),s[0]-=.7*u+.24*Math.cos(a*2+.8),s[1]+=-.28*d*u+.24*Math.cos(a*2+1.1),s[2]-=.28*Math.cos(a)}return{p:i,dir:ge(s),beat:.93+.2*Math.cos(2*a-.65),bank:.13*Math.sin(a-.12)}}Te("nanyouhagi",1.46,{kind:"guide",companion:!1});Te("nanyouhagi",1.13,{kind:"guide",companion:!0});function Re(t,n,a,o,r,i,s,d,u,v,l=1){Te(t,n,{kind:"patrol",center:st(a,o,r),rx:i,ry:s,rz:d,period:u,phase:v,tempo:l})}Re("kakurekumanomi",.535,.119,.658,-.1,.21,.06,.16,12,.15,1.2);Re("kakurekumanomi",.332,.158,.712,.1,.18,.048,.13,15,.3,1.12);Re("mandarin",.93,.321,.754,-.2,.32,.045,.13,28,.29,.74);Re("minokasago",2.075,.894,.434,-.54,.42,.149,.27,34,3.44,.72);function j(t,n,a,o,r,i,s,d,u,v,l=1){Re(t,n,a,o,r,i,s,d,u,v,l);const g=Ee[Ee.length-1],N=Qt(g,Ee.length-1,0);g.center=g.center.map((k,m)=>2*k-N.p[m])}j("kiirohagi",.7,.66,.388,-5.5,1.67,.16,.63,39,2.78);j("tsubameuo",.89,.215,.454,-4.9,1.16,.24,.96,52,.42,.82);j("tatejima",.81,.77,.326,-3.7,1.03,.16,.38,43,2.91,.8);j("royalgramma",.4,.737,.585,-2.4,.49,.14,.27,25,.2,1.15);j("akanehanagoi",.4,.329,.418,-5.1,.9,.21,.43,31,.36,1.16);j("honsomewake",.43,.252,.609,-.78,.46,.1,.29,21,3.36,1.2);j("somewake",.51,.831,.557,-2.33,.43,.19,.36,34,3.55,.94);j("napoleon",1.54,.28,.445,-6.2,1.28,.31,.87,66,-.39,.69);j("mongara",.74,.891,.652,-2.62,.61,.14,.35,47,3.41,.85);j("hatatate",.39,.534,.695,-3.38,.26,.083,.19,16,2.86,1.08);j("fueyakko",.54,.617,.369,-4.6,.64,.26,.44,32,-.28,.99);j("togecho",.57,.664,.451,-4.57,.76,.24,.4,39,3.5,.96);j("rurisuzume",.34,.181,.551,-1.42,.37,.12,.27,19,-.59,1.23);j("harisenbon",.85,.818,.709,-2.1,.72,.16,.29,46,2.9,.77);const Xe=t=>{const n=Math.sin(t*99.519+1.347)*3938.512;return n-Math.floor(n)};for(let t=0;t<15;t++){const n=t%3,a=.287+.063*n+.109*Xe(t+1),o=.276+.035*n+.083*Xe(t+27),r=-4.5+1.1*Xe(t+16);Te("debasuzume",.205+.105*Xe(t+39),{kind:"shoal",center:st(a,o,r),seed:Xe(t+31)*nt,group:n})}function Mt(t,n,a,o,r,i,s){Te(t,n,{kind:"burrow",base:st(a,o,r),angle:i,phase:s})}Mt("chinanago",.75,.43,.75,-7.96,.53,.22);Mt("nishikianago",.78,.57,.81,-7.23,-.55,2.3);Mt("gamingchinanago",.66,.65,.78,-7.62,.5,4.9);Te("utsubo",1.31,{kind:"moray",base:st(.793,.552,-9.74)});const eo=new Map(ve.map(t=>[t.id,B.findIndex(n=>n.species===t.id)])),qt=58;function Qt(t,n,a){if(t.kind==="guide")return bt(a*nt/qt,t.companion);if(t.kind==="burrow"){const{angle:m,base:x,phase:C}=t,f=.059*Math.sin(a*.55+C)+.035*Math.sin(a*.31+1.4*C),c=ge([Math.sin(m+f),Math.cos(m+f),.12+.12*Math.cos(a*.34+C)]),w=B[n].length*(.4+.025*Math.sin(a*.32+C));return{p:x.map((y,h)=>y+c[h]*w),dir:c,beat:.45,bank:0,anchored:!0}}if(t.kind==="moray"){const m=a*.2,x=ge([-.9,.24+.13*Math.cos(m),.39+.22*Math.sin(m*.8)]),C=.41+.14*Math.sin(m);return{p:t.base.map((f,c)=>f+x[c]*C),dir:x,beat:.6+.07*Math.sin(m),bank:.06,anchored:!0}}if(t.kind==="shoal"){const{center:m,seed:x,group:C}=t,f=a*.167+.21*C+.105*Math.sin(x),c=.75*a+x,w=[m[0]+.93*Math.sin(f)+.08*Math.sin(c),m[1]+.21*Math.sin(f*2+.24*C)+.05*Math.sin(c*.91),m[2]+.46*Math.cos(f)+.13*Math.sin(c*.71)],y=ge([.155*Math.cos(f)+.06*Math.cos(c),.07*Math.cos(f*2+.24*C)+.034*Math.cos(c*.91),-.077*Math.sin(f)+.069*Math.cos(c*.71)]);return{p:w,dir:y,beat:1.19+.13*Math.sin(c),bank:.15*Math.sin(f+.17*x)}}const{center:o,rx:r,ry:i,rz:s,period:d,phase:u,tempo:v}=t,l=a*nt/d+u,g=2*l+.4*u+.6,N=[o[0]+r*(Math.sin(l)+.085*Math.sin(g)),o[1]+i*(.71*Math.sin(g)+.29*Math.sin(l-.3)),o[2]+s*(Math.cos(l)+.16*Math.sin(g))],k=ge([r*(Math.cos(l)+.17*Math.cos(g)),i*(1.42*Math.cos(g)+.29*Math.cos(l-.3)),s*(-Math.sin(l)+.32*Math.cos(g))]);return{p:N,dir:k,beat:v*(.9+.22*Math.cos(l-.67)),bank:.135*Math.sin(l)}}const Gt=bt(0,!1).p.map((t,n)=>(t+bt(0,!0).p[n])*.5);function to(t,n,a,o){const r=n*nt/qt,i=t[0].p.map((x,C)=>(x+t[1].p[C])*.5),s=i[0]-Gt[0],d=i[2]-Gt[2],u=1-Vt(.7,1.25,a),v=o.soft?0:1,l=o.orbitX,g=o.orbitY,N=[s*.59-.29*u+l*.7,.09*Math.sin(2*r)*v+g*.36,6.7+.72*d+.1*(1-Math.cos(r))*v+u*.2],k=[s*.98-.37*u+l*1.72,(.24*Math.sin(r-.24)+.24*Math.sin(.24))*v+g*.93,-3+.55*d],m=s>1.15?"grotto":s<-.95?"anemone":d<-1.52?"sand":d<-.84?"crown":"passage";return{camera:N,look:k,fov:(Jt+u*12)/o.zoom,zone:m}}function ao(t,n,a,o,r){const{p:i,dir:s}=a,d=ge([at[0]-i[0],at[1]-i[1],at[2]-i[2]]),u=1-Vt(.63,1.36,o),v=r.orbitX,l=r.orbitY,g=t.kind==="burrow",N=ge([d[0]*.67+v*.23,d[1]*.72+l*.18,d[2]]),k=N.reduce((h,b,z)=>h+b*s[z],0),m=Math.sqrt(Math.max(0,1-k*k)),C=B[n].length*Math.max(.5,m)/Rt(.31,.53,u)/r.zoom,f=Rt(28,36,u),c=Math.max(1.9,C/(2*o*Math.tan(Ht(f/2)))),w=_e(Kn(2*Math.atan(C/(2*o*c))),8,55);return{camera:i.map((h,b)=>h+c*N[b]),look:[i[0]+(g?0:s[0]*B[n].length*.075),i[1]+.015*B[n].length,i[2]],fov:w,zone:ve.find(h=>h.id===B[n].species).group}}function no(t,n={}){const a=Number.isFinite(t)?t:0,o=_e(n.aspect||Bt,.3,4.8),r={soft:!!n.soft,orbitX:_e(n.orbitX||0,-1,1),orbitY:_e(n.orbitY||0,-1,1),zoom:_e(n.zoom||1,.7,1.55)},i=Ee.map((u,v)=>Qt(u,v,a)),s=eo.get(n.selected)??-1,d=s<0?to(i,a,o,r):ao(Ee[s],s,i[s],o,r);return{...d,poses:i,focusIndex:s,zoneName:Ne[d.zone].name}}function oo({input:t,onLoad:n,onConnect:a,onMoment:o,children:r}={}){return Ut(()=>{const i=Qn(),s=Yn(B,(A,_)=>fe(n)("loading",A,_)),d=new se().add(i.root,s.root),u={position:[0,0,6.7],lookAt:[0,0,-3],fov:43.6,near:.025,far:105};let v,l=!1,g=!1,N,k,m,x=0,C,f,c,w=1,y=-1,h,b;function z(A,_,P){return A.map((F,M)=>F+(_[M]-F)*P)}function E(A,_){if(!v||!h||!l)return null;const P=v.canvas.getBoundingClientRect(),F=(A-P.left)/P.width*2-1,M=1-(_-P.top)/P.height*2,D=v.camera.ray(F,M),K=Qa(s.root,D.origin,D.direction)[0];if(K){let R=K.node;for(;R&&R.parent!==s.root;)R=R.parent;if(R?.reefSpecies)return R.reefSpecies;const ce=B.find(ye=>ye.key===R?.name);if(ce)return ce.species}let J=null,re=2;for(let R=0;R<B.length;R++){const ce=B[R],ye=h.poses[R].p,be=v.camera.project(ye);if(be[2]<-1||be[2]>1)continue;const Ge=Math.max(.17,Math.hypot(...ye.map((rt,Ue)=>rt-f.camera[Ue]))),ae=Math.max(8,Math.min(78,P.height*ce.length/(4*Ge*Math.tan(f.fov*Math.PI/360)))),he=Math.hypot((F-be[0])*P.width/(2*ae),(M-be[1])*P.height/(2*Math.max(8,ae*.66)));he<.92&&he<re&&(re=he,J=ce.species)}return J}function L(A){if(!v||g||document.hidden)return;const _=fe(t),P=v.canvas.clientWidth/Math.max(1,v.canvas.clientHeight),F=l&&!_.paused;if(A>0&&l&&_.paused&&w===1&&b===_)return;b=_,F&&(x+=Math.min(.1,Math.max(0,A))*_.rate);const M=no(x,{selected:_.selected,aspect:P,soft:_.soft,orbitX:_.orbitX,orbitY:_.orbitY,zoom:_.zoom});_.selected!==C&&(c=f,w=c&&!_.soft?0:1,C=_.selected),w=Math.min(1,w+A/.92);const D=w*w*(3-2*w);f=c&&D<1?{camera:z(c.camera,M.camera,D),look:z(c.look,M.look,D),fov:c.fov+(M.fov-c.fov)*D}:{camera:M.camera,look:M.look,fov:M.fov};const{camera:K,look:J,fov:re}=f;(Math.abs(v.camera.aspect-P)>1e-4||Math.abs(v.camera.fov-re)>.001)&&v.camera.perspective(re,P,.025,105),v.camera.place(K,J);const R={camera:K,look:J,fov:re,aspect:P,dt:A,soft:_.soft,selected:M.focusIndex??-1,actors:B,poses:M.poses};i.update(x,R),s.update(x,M.poses,R),h=M,v.invalidate("reef current"),F&&Math.floor(x*5)!==y&&(y=Math.floor(x*5),fe(o)(x,M.zoneName,M.zone))}function W(A){v=A,clearTimeout(k),m=new ResizeObserver(()=>L(0)),m.observe(v.canvas),fe(a)({pick:E,snapshot:()=>({time:x,frame:h,camera:f,ready:l})}),L(0),Promise.all([i.ready,s.ready]).then(()=>{g||(l=!0,L(0),v.render(),fe(n)("live",23,23))}).catch(_=>{g||(console.error("Coral Passage:",_),fe(n)("failed",0,23))})}const X=ja({object:d}),O=Da({camera:u,label:"Coral Passage: a coral reef with twenty-three kinds of fish",frameloop:"demand",dpr:1.35,background:"#075275",antialias:!0,onCreated:W,children:{default:[X]}});return jt(()=>{k=setTimeout(()=>{!v&&!g&&fe(n)("graphics",0,23)},5500),N=Ba(L)}),Dt(()=>{g=!0,N?.(),clearTimeout(k),m?.disconnect(),i.dispose(),s.dispose()}),O},"World")}function io(){const n=new Map,a=new Map,o=new Set;let r=!1,i=!1,s=-1;function d(l,g,N=!1){if(n.has(l))return n.get(l);let k=$a({layers:g},22050);if(N){const C=k.length-1800,f=k.subarray(C);k=k.slice(0,C);for(let c=0;c<1800;c++){const w=c/1800;k[c]=w*k[c]+(1-w)*f[c]}}const m=yt.sound(k,{name:"Coral Passage / "+l,sampleRate:22050});return n.set(l,m),m}function u(){for(const l of a.values())l.stop(.16);a.clear();for(const l of o)l.stop(.08);o.clear()}function v(l,g){if(i||!r||g||document.hidden){(a.size||o.size)&&u();return}if(yt.state!=="running")return;const N=[["surface",[{wave:"noise",time:4.7,seed:509,highpass:60,filter:910,volume:.54},{wave:"sine",freq:54,time:4.7,volume:.045}],.21+.025*Math.sin(l*.5)],["current",[{wave:"noise",time:4.1,seed:1994,filter:260,volume:.59},{wave:"triangle",freq:71,time:4.1,filter:240,volume:.028}],.22+.035*Math.sin(l*.25+.4)]];for(const[m,x,C]of N)a.has(m)||a.set(m,d(m,x,!0).play({loop:!0,volume:0,fadeIn:.9})),a.get(m).volume=C;const k=Math.floor(l/.47);if(k!==s){s=k;const m=(Math.imul(k+17,16807)>>>0)%97;if(m<51){const x=d("reef crackle "+m%3,[{wave:"noise",time:.014,seed:90+m%3,filter:3800,volume:.6,attack:.001,release:.013},{wave:"sine",freq:[1290+m%3*170,360],at:.002,time:.03,release:.026,volume:.17}]).play({volume:.17+m*.0016,pan:Math.sin(k*3.21)*.8});o.add(x),x.ended.then(()=>o.delete(x))}}}return{async enable(l){if(r=l,!l){u();return}try{await yt.unlock()}catch{}},play:v,dispose(){i=!0,u(),n.clear()}}}const so="/demos/scenes/assets/passage-plate-kW1NZA_Q.webp";function uo({children:t}={}){return Ut(()=>{const n=matchMedia("(prefers-reduced-motion: reduce)"),a=io(),o=ve.map(e=>e.id),r=new URLSearchParams(location.search).has("gpu"),i=ne({selected:null,paused:n.matches,orbitX:0,orbitY:0,zoom:1,soft:n.matches,rate:1}),s=ne("loading"),d=ne(0),u=ne(!1),v=ne(!1),l=ne(""),g=ne(!1),N=ne("passage"),k=ne(!1);let m,x=0,C=0,f=null,c=null,w,y=!1;const h=new Map,b=gt(()=>ve.find(e=>e.id===i.get().selected)),z=gt(()=>ve.filter(e=>E(e,l.get())));function E(e,p){const T=S=>S.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,""),Y=T(p.trim());return!Y||T(e.name+" "+Ne[e.group].name).includes(Y)}function L(e){return wt+"passage/thumbs/"+e+".webp"}function W(e){i.set({...i.get(),...e})}function X(e,p){y||(s.set(e),d.set(p))}function O(e){m=e}function A(e,p,T){if(x=e,N.get()!==T&&N.set(T),a.play(e,i.get().paused),g.get()&&k.get()&&(C=e+6.8),g.get()&&e>=C){const Y=o.indexOf(i.get().selected)+1;Y>=o.length?M():F(o[Y],!0)}}function _(){v.set(!v.get()),a.enable(v.get()),a.play(x,i.get().paused)}function P(){W({paused:!i.get().paused}),a.play(x,i.get().paused)}function F(e,p=!1){g.set(p),C=x+6.8,W({selected:e,orbitX:0,orbitY:0,zoom:1,...p?{paused:!1}:{}}),J()}function M(){g.set(!1),W({selected:null,zoom:1,orbitX:0,orbitY:0}),J()}function D(e){const p=o.indexOf(i.get().selected);F(o[(p+e+o.length)%o.length])}function K(){if(k.get())return;l.set(""),k.set(!0),w=document.activeElement;const e=document.querySelector(".cp-guide");e.showModal(),e.querySelector(".cp-close").focus({preventScroll:!0})}function J(){const e=document.querySelector(".cp-guide");e?.open&&e.close()}function re(){k.set(!1),l.set(""),w?.isConnected&&w.focus({preventScroll:!0})}function R(e,p){const T=m?.pick(e,p);T&&F(T)}function ce(){const[e,p]=h.values();return Math.max(1,Math.hypot(e[0]-p[0],e[1]-p[1]))}function ye(e){if(!(s.get()!=="live"||e.button!==0)){if(e.currentTarget.setPointerCapture(e.pointerId),e.pointerType==="touch"&&(h.set(e.pointerId,[e.clientX,e.clientY]),h.size===2)){f=null,c={distance:ce(),zoom:i.get().zoom};return}e.isPrimary&&(f={id:e.pointerId,x:e.clientX,y:e.clientY,a:i.get().orbitX,b:i.get().orbitY,moved:!1})}}function be(e){if(h.has(e.pointerId)&&h.set(e.pointerId,[e.clientX,e.clientY]),c&&h.size>=2){W({zoom:Math.max(.75,Math.min(1.5,c.zoom*ce()/c.distance))});return}if(!f||f.id!==e.pointerId)return;const p=e.currentTarget.getBoundingClientRect(),T=(e.clientX-f.x)/p.width,Y=(e.clientY-f.y)/p.height;Math.abs(e.clientX-f.x)+Math.abs(e.clientY-f.y)>6&&(f.moved=!0),f.moved&&W({orbitX:ae(f.a-T*2),orbitY:ae(f.b+Y*2)})}function Ge(e,p=!1){if(h.delete(e.pointerId),h.size<2&&(c=null),f?.id!==e.pointerId)return;const T=!f.moved&&!p;f=null,T&&R(e.clientX,e.clientY)}function ae(e){return Math.max(-1,Math.min(1,e))}function he(e){W({zoom:Math.max(.75,Math.min(1.5,i.get().zoom+e))})}function rt(e){e.preventDefault(),he(-Math.sign(e.deltaY)*.05)}function Ue(e){if(e.ctrlKey||e.altKey||e.metaKey||k.get()||e.target?.closest?.("dialog[open],input"))return;const p=e.key.toLowerCase();if(p==="escape"){u.get()?u.set(!1):b.get()&&M();return}if(p==="g"){K();return}if(p==="f"){u.set(!u.get());return}if(p==="m"){_();return}if(s.get()==="live"){if(p===" "&&!e.target?.closest?.("button")||p==="p"){e.preventDefault(),P();return}if((p==="+"||p==="=")&&he(.11),p==="-"&&he(-.11),p==="arrowleft"||p==="arrowright"){e.preventDefault();const T=p==="arrowright"?1:-1;b.get()?D(T):W({orbitX:ae(i.get().orbitX+T*.12)})}(p==="arrowup"||p==="arrowdown")&&(e.preventDefault(),W({orbitY:ae(i.get().orbitY+(p==="arrowup"?.12:-.12))}))}}function Kt(e){const p=String(e??"").trim().toLowerCase(),T=ve.find(Y=>Y.id===p||Y.name.toLowerCase()===p);return!T||s.get()!=="live"?!1:(F(T.id),T.id)}function $t(){return M(),!0}function ea(e,p,T){return W({orbitX:ae(Number(e)||0),orbitY:ae(Number(p)||0),zoom:Math.max(.75,Math.min(1.5,Number(T)||1))}),!0}function ta(e){const p=e===!1||e==="false"||e===0;return s.get()!=="live"||p===i.get().paused||P(),!i.get().paused}const Ct=gt(()=>({mode:s.get(),loaded:d.get(),of:o.length,following:b.get()?b.get().name:"the two blue tangs",habitat:Ne[b.get()?b.get().group:N.get()].name,paused:i.get().paused,fish:ve.map(e=>({id:e.id,name:e.name,habitat:Ne[e.group].name}))}));function zt(){document.querySelector(".cp-info").showModal()}function Nt(){document.hidden&&a.play(x,!0)}function _t(e){W({soft:e.matches,paused:e.matches||i.get().paused})}const aa=oo({input:i,onLoad:X,onConnect:O,onMoment:A}),ct=document.createElement("div");ct.className="cp-world",ct.appendChild(aa);const na=le(()=>s.get()!=="live",()=>{const e=document.createElement("div");return e.className="cp-hold",qa(e,"background-image:url("+so+")"),oe(e)}),$=document.createElement("div");$.className="cp-gesture",$.setAttribute("tabindex","0"),$.setAttribute("role","group"),$.setAttribute("aria-label","Drag to look around. Pinch or scroll to zoom. Select a fish to follow it."),$.addEventListener("pointerdown",e=>{ye(e)}),$.addEventListener("pointermove",e=>{be(e)}),$.addEventListener("pointerup",e=>{Ge(e)}),$.addEventListener("pointercancel",e=>{Ge(e,!0)}),$.addEventListener("wheel",e=>{rt(e)});const oa=document.createTextNode("Clarity"),ia=document.createTextNode("GL"),Et=document.createElement("sup");Et.appendChild(ia);const we=document.createElement("button");we.className="cp-wordmark",we.addEventListener("click",e=>{zt()}),we.setAttribute("aria-label","About Clarity and this reef"),we.appendChild(oa),we.appendChild(Et);const sa=document.createElement("b"),ra=document.createElement("b"),ca=document.createElement("b"),xe=document.createElement("i");I(()=>vt(xe,v.get()?"cp-wave on":"cp-wave")),xe.setAttribute("aria-hidden","true"),xe.appendChild(sa),xe.appendChild(ra),xe.appendChild(ca);const la=document.createTextNode(" "),da=te(()=>v.get()?"Sound on":"Sound off"),ue=document.createElement("button");ue.className="cp-audio",I(()=>{U(ue,"aria-pressed",v.get()?"true":"false")}),ue.addEventListener("click",e=>{_()}),ue.appendChild(xe),ue.appendChild(la),ue.appendChild(da);const pa=document.createTextNode("Dive notes"),je=document.createElement("button");je.className="cp-notesbutton",je.addEventListener("click",e=>{zt()}),je.appendChild(pa);const lt=document.createElement("i");lt.className="cp-corners",lt.setAttribute("aria-hidden","true");const ha=te(()=>u.get()?"Controls":"Cinema"),ke=document.createElement("button");ke.className="cp-focus",I(()=>{U(ke,"aria-pressed",u.get()?"true":"false")}),ke.addEventListener("click",e=>{u.set(!u.get())}),ke.appendChild(lt),ke.appendChild(ha);const Pe=document.createElement("div");Pe.className="cp-headtools",Pe.appendChild(ue),Pe.appendChild(je),Pe.appendChild(ke);const De=document.createElement("header");De.className="cp-head",De.appendChild(we),De.appendChild(Pe);const ua=le(()=>s.get()==="loading",()=>{const e=document.createTextNode("Opening the reef "),p=te(()=>d.get()),T=document.createTextNode(" / 23"),Y=document.createElement("span");Y.appendChild(p),Y.appendChild(T);const S=document.createElement("div");return S.className="cp-wait",S.setAttribute("role","status"),S.appendChild(e),S.appendChild(Y),oe(S)}),ma=le(()=>!!b.get()&&(s.get()==="graphics"||s.get()==="failed"),()=>{const e=document.createElement("img");return e.className="cp-staticfish",I(()=>{U(e,"src",L(b.get().id))}),I(()=>{U(e,"alt",b.get().name)}),oe(e)}),fa=le(()=>s.get()==="graphics"||s.get()==="failed",()=>{const e=te(()=>s.get()==="graphics"?"Enable graphics acceleration to enter the reef.":"The reef could not load."),p=document.createTextNode(" "),T=document.createTextNode("Retry"),Y=document.createElement("button");Y.addEventListener("click",q=>{location.reload()}),Y.appendChild(T);const S=document.createElement("div");return S.className="cp-wait cp-unavailable",S.setAttribute("role","status"),S.appendChild(e),S.appendChild(p),S.appendChild(Y),oe(S)}),va=le(()=>!b.get(),()=>{const e=document.createElement("i"),p=document.createTextNode(" Reef dive"),T=document.createElement("p");T.className="cp-type",T.appendChild(e),T.appendChild(p);const Y=document.createTextNode("Coral "),S=document.createTextNode("Passage"),q=document.createElement("em");q.appendChild(S);const H=document.createElement("h1");H.appendChild(Y),H.appendChild(q);const G=document.createTextNode("Follow the two blue tangs, or tap a fish to meet it."),ze=document.createElement("p");return ze.className="cp-caption",ze.appendChild(G),oe(T,H,ze)}),ga=le(()=>!!b.get(),()=>{const e=document.createTextNode("← Follow the blue tangs"),p=document.createElement("button");p.className="cp-back",p.addEventListener("click",H=>{M()}),p.appendChild(e);const T=te(()=>b.get().name),Y=document.createElement("h1");Y.className="cp-specname",Y.appendChild(T);const S=te(()=>Ne[b.get().group].name),q=document.createElement("p");return q.className="cp-caption",q.appendChild(S),oe(p,Y,q)}),Be=document.createElement("div");Be.className="cp-identity",Be.appendChild(va),Be.appendChild(ga);const ya=le(()=>!!b.get(),()=>{const e=document.createTextNode("‹"),p=document.createElement("button");p.setAttribute("aria-label","Previous fish"),p.addEventListener("click",ze=>{D(-1)}),p.appendChild(e);const T=te(()=>String(o.indexOf(b.get().id)+1).padStart(2,"0")),Y=document.createTextNode(" / 23"),S=document.createElement("span");S.appendChild(T),S.appendChild(Y);const q=document.createTextNode("›"),H=document.createElement("button");H.setAttribute("aria-label","Next fish"),H.addEventListener("click",ze=>{D(1)}),H.appendChild(q);const G=document.createElement("div");return G.className="cp-siblings",G.appendChild(p),G.appendChild(S),G.appendChild(H),oe(G)}),dt=document.createElement("i");I(()=>vt(dt,i.get().paused?"cp-play":"cp-stop")),dt.setAttribute("aria-hidden","true");const me=document.createElement("button");me.className="cp-pause",I(()=>{s.get()!=="live"?me.setAttribute("disabled",""):me.removeAttribute("disabled")}),I(()=>{U(me,"aria-label",i.get().paused?"Resume swim":"Pause swim")}),me.addEventListener("click",e=>{P()}),me.appendChild(dt);const pt=document.createElement("i");pt.className="cp-catalog",pt.setAttribute("aria-hidden","true");const ba=document.createTextNode("Field guide "),wa=document.createTextNode("23"),Tt=document.createElement("span");Tt.appendChild(wa);const Me=document.createElement("button");Me.className="cp-guidebutton",Me.addEventListener("click",e=>{K()}),Me.appendChild(pt),Me.appendChild(ba),Me.appendChild(Tt);const Je=document.createElement("div");Je.className="cp-buttons",Je.appendChild(me),Je.appendChild(Me);const He=document.createElement("div");He.className="cp-instruments",He.appendChild(ya),He.appendChild(Je);const Ve=document.createElement("footer");Ve.className="cp-foot",Ve.appendChild(Be),Ve.appendChild(He);const xa=document.createTextNode("Field guide"),Pt=document.createElement("h2");Pt.appendChild(xa);const ka=document.createTextNode("×"),We=document.createElement("button");We.className="cp-close",We.setAttribute("aria-label","Close"),We.addEventListener("click",e=>{J()}),We.appendChild(ka);const qe=document.createElement("div");qe.className="cp-dhead",qe.appendChild(Pt),qe.appendChild(We);const Ce=document.createElement("input");Ce.setAttribute("type","search"),I(()=>{Ja(Ce,"value",l.get())}),Ce.setAttribute("aria-label","Search fish"),Ce.setAttribute("placeholder","Search fish…"),Ce.addEventListener("input",e=>{l.set(e.target.value)});const Ma=document.createTextNode("▷ Play all"),Ae=document.createElement("button");I(()=>{s.get()!=="live"?Ae.setAttribute("disabled",""):Ae.removeAttribute("disabled")}),Ae.addEventListener("click",e=>{F(o[0],!0)}),Ae.appendChild(Ma);const Qe=document.createElement("div");Qe.className="cp-tools",Qe.appendChild(Ce),Qe.appendChild(Ae);const Ca=Ha(()=>z.get(),e=>e?.id,(e,p)=>{const T=document.createElement("img");T.setAttribute("alt",""),I(()=>{U(T,"src",L(e.get().id))});const Y=te(()=>e.get().name),S=document.createElement("b");S.appendChild(Y);const q=te(()=>Ne[e.get().group].name),H=document.createElement("small");H.appendChild(q);const G=document.createElement("button");return I(()=>{U(G,"data-fish",e.get().id)}),I(()=>{U(G,"aria-pressed",i.get().selected===e.get().id?"true":"false")}),G.addEventListener("click",ze=>{F(e.get().id)}),G.appendChild(T),G.appendChild(S),G.appendChild(H),oe(G)},z),ht=document.createElement("div");ht.className="cp-cards",ht.appendChild(Ca);const za=le(()=>!z.get().length,()=>{const e=document.createTextNode("No fish match this search."),p=document.createElement("p");return p.className="cp-empty",p.appendChild(e),oe(p)}),Na=document.createTextNode("Fish models by "),_a=document.createTextNode("Nachat’s Aquarium ↗"),Le=document.createElement("a");Le.setAttribute("href","https://cda-social.github.io/aquarium/models-gallery.html#reef"),Le.setAttribute("target","_blank"),Le.setAttribute("rel","noopener noreferrer"),Le.appendChild(_a);const Ea=document.createTextNode(" · CC0 1.0"),Fe=document.createElement("p");Fe.className="cp-guidecredit",Fe.appendChild(Na),Fe.appendChild(Le),Fe.appendChild(Ea);const ee=document.createElement("dialog");ee.className="cp-guide",ee.addEventListener("close",e=>{re()}),ee.addEventListener("click",e=>{e.target===e.currentTarget&&e.clientX<e.currentTarget.getBoundingClientRect().left&&J()}),ee.setAttribute("aria-label","Reef field guide"),ee.appendChild(qe),ee.appendChild(Qe),ee.appendChild(ht),ee.appendChild(za),ee.appendChild(Fe);const Ta=document.createTextNode("Dive notes"),Wt=document.createElement("h2");Wt.appendChild(Ta);const Pa=document.createTextNode("×"),Ye=document.createElement("button");Ye.className="cp-close",Ye.setAttribute("aria-label","Close"),Ye.addEventListener("click",e=>{e.currentTarget.closest("dialog").close()}),Ye.appendChild(Pa);const Ke=document.createElement("div");Ke.className="cp-dhead",Ke.appendChild(Wt),Ke.appendChild(Ye);const Wa=document.createTextNode("Two blue tangs lead you through five parts of a reef, and twenty-three kinds of fish live along the way. Drag to look around. Pinch or scroll to come closer. Tap a fish, or choose one in the field guide, to follow it."),At=document.createElement("p");At.appendChild(Wa);const Aa=document.createTextNode("P pauses the swim. G opens the guide. F hides the controls. M turns the sound on."),Lt=document.createElement("p");Lt.appendChild(Aa);const La=document.createTextNode("Rendered live in Clarity GL, with sound from Clarity Audio. "),Fa=document.createTextNode("Open in "),Ya=te(r?"WebGL2":"WebGPU"),Sa=document.createTextNode(" ↗"),Se=document.createElement("a");U(Se,"href",location.pathname+(r?"":"?gpu")),Se.appendChild(Fa),Se.appendChild(Ya),Se.appendChild(Sa);const ut=document.createElement("p");ut.appendChild(La),ut.appendChild(Se);const Ia=document.createTextNode("The fish are the work of "),Za=document.createTextNode("Nachat’s Aquarium (なちゃっと水族館) ↗"),Ie=document.createElement("a");Ie.setAttribute("href","https://cda-social.github.io/aquarium/models-gallery.html#reef"),Ie.setAttribute("target","_blank"),Ie.setAttribute("rel","noopener noreferrer"),Ie.appendChild(Za);const Xa=document.createTextNode(": the twenty-three reef models of its Fish Kit, with their head pictures, given to the public domain (CC0 1.0). The swimming, the reef and the light are drawn here. Thank you."),Ze=document.createElement("p");Ze.className="cp-credit",Ze.appendChild(Ia),Ze.appendChild(Ie),Ze.appendChild(Xa);const Oa=document.createTextNode("The coral is a picture made for this scene with an image model, given depth so that the fish can pass in front of it and behind it."),Ft=document.createElement("p");Ft.appendChild(Oa);const Ra=document.createTextNode("Clarity.js showcase"),mt=document.createElement("a");mt.setAttribute("href","/showcase"),mt.appendChild(Ra);const Ga=document.createTextNode(" · "),Ua=document.createTextNode("Visit Afterglow →"),ft=document.createElement("a");ft.setAttribute("href","/demos/Afterglow.html"),ft.appendChild(Ua);const $e=document.createElement("p");$e.appendChild(mt),$e.appendChild(Ga),$e.appendChild(ft);const V=document.createElement("dialog");V.className="cp-info",V.setAttribute("aria-label","Dive notes"),V.addEventListener("click",e=>{e.target===e.currentTarget&&e.currentTarget.close()}),V.appendChild(Ke),V.appendChild(At),V.appendChild(Lt),V.appendChild(ut),V.appendChild(Ze),V.appendChild(Ft),V.appendChild($e);const Z=document.createElement("article");return I(()=>vt(Z,"cp"+(u.get()?" cp-cinema":""))),I(()=>{U(Z,"data-mode",s.get())}),I(()=>{U(Z,"data-selected",i.get().selected||"tour")}),I(()=>{U(Z,"data-series",g.get()?"on":"off")}),I(()=>{U(Z,"data-paused",i.get().paused?"yes":"no")}),I(()=>{U(Z,"data-zone",N.get())}),Z.appendChild(ct),Z.appendChild(na),Z.appendChild($),Z.appendChild(De),Z.appendChild(ua),Z.appendChild(ma),Z.appendChild(fa),Z.appendChild(Ve),Z.appendChild(ee),Z.appendChild(V),jt(()=>{window.addEventListener("keydown",Ue),document.addEventListener("visibilitychange",Nt),n.addEventListener("change",_t)}),Dt(()=>{y=!0,a.dispose(),window.removeEventListener("keydown",Ue),document.removeEventListener("visibilitychange",Nt),n.removeEventListener("change",_t)}),Z.__clarity_ai__={component:"Experience",readable:{reef:()=>{const e=tt(Ct.get());return de({type:"read",component:"Experience",field:"reef",value:e}),e},view:()=>{const e=tt(i.get());return de({type:"read",component:"Experience",field:"view",value:e}),e}},snapshot:()=>{const e={reef:tt(Ct.get()),view:tt(i.get())};return de({type:"snapshot",component:"Experience",value:e}),e},read(e){if(Object.prototype.hasOwnProperty.call(this.readable,e))return this.readable[e]();Va("Experience",e,"read")},actionable:{follow:(...e)=>(de({type:"act",component:"Experience",action:"follow",args:e}),et(()=>Kt(...e))),tour:(...e)=>(de({type:"act",component:"Experience",action:"tour",args:e}),et(()=>$t(...e))),look:(...e)=>(de({type:"act",component:"Experience",action:"look",args:e}),et(()=>ea(...e))),swim:(...e)=>(de({type:"act",component:"Experience",action:"swim",args:e}),et(()=>ta(...e)))},act(e,...p){if(Object.prototype.hasOwnProperty.call(this.actionable,e))return this.actionable[e](...p);throw de({type:"unknown_action",component:"Experience",action:e}),new Error("[Clarity AI] Unknown action '"+e+"' on Experience. Declared: follow, tour, look, swim")},params:{},batch(e){return e(this)},forbidden:[]},Z},"Experience")}export{uo as Experience,uo as default};
