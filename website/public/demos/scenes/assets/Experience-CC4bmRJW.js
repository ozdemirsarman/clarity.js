import{G as tt,N as b,r as N,T as vt,a as mt}from"./Scene-DoSXU_Wf.js";import{w as pt,V as ht}from"./works-DPVfRdNy.js";import{l as ft}from"./pack-DBj5YB0I.js";import{s as dt,v as ut}from"./graphics-BXfy5bke.js";import"./World-xJ075lIt.js";import"./audio-C4-km5kM.js";const M=2*Math.PI,T=(a,t)=>a.map((e,o)=>e+t[o]),D=(a,t)=>a.map((e,o)=>e-t[o]),q=(a,t)=>a.map(e=>e*t),G=(a,t)=>[a[1]*t[2]-a[2]*t[1],a[2]*t[0]-a[0]*t[2],a[0]*t[1]-a[1]*t[0]],j=a=>q(a,1/(Math.hypot(...a)||1));class L{constructor(){this.p=[],this.n=[],this.d=[],this.ids=[]}sheet(t,e,o,c,n=()=>0,s=!1){const i=this.p.length/3,l=[];for(let v=0;v<=e;v++)for(let r=0;r<=t;r++)l.push(c(r/t,v/e));const m=(v,r)=>l[r*(t+1)+v];for(let v=0;v<=e;v++)for(let r=0;r<=t;r++){const h=r/t,f=v/e,d=i+v*(t+1)+r,u=D(m(r===t?s?1:r:r+1,v),m(r===0?s?t-1:0:r-1,v)),x=D(m(r,Math.min(e,v+1)),m(r,Math.max(0,v-1)));this.p.push(...m(r,v)),this.n.push(...j(G(u,x))),this.d.push(o,h,f,n(h,f)),r<t&&v<e&&this.ids.push(d,d+1,d+t+1,d+1,d+t+2,d+t+1)}}ring(t,e,o,c,n,s,i=0,l=M){this.sheet(Math.ceil(112*(l-i)/M),12,s,(m,v)=>{const r=i+m*(l-i),h=v*M,f=c+n*Math.cos(h);return[t+f*Math.cos(r),e+f*Math.sin(r),o+n*Math.sin(h)]},()=>0,l-i>6.28)}turn(t,e,o,c,n=128){const s=o.length-1;this.sheet(n,s,c,(i,l)=>{const[m,v]=o[Math.round(l*s)],r=i*M;return[t+m*Math.cos(r),e+m*Math.sin(r),v]},()=>0,!0)}housings(t,e){const o=t.length-1;this.sheet(96,o,e,(c,n)=>{const[s,i,l]=t[Math.round(n*o)],m=c*M,v=Math.cos(m),r=Math.sin(m);return[i*Math.sign(v)*Math.abs(v)**.48,s,l*Math.sign(r)*Math.abs(r)**.51]},()=>0,!0)}arcTube(t,e,o,c=40,n=10){this.sheet(c,n,o,(s,i)=>{const l=t(s),m=j(D(t(Math.min(1,s+3e-4)),t(Math.max(0,s-3e-4)))),v=j(G(m,Math.abs(m[2])>.82?[0,1,0]:[0,0,1])),r=j(G(m,v)),h=typeof e=="function"?e(s):e;return T(l,T(q(v,h*Math.cos(i*M)),q(r,h*Math.sin(i*M))))})}geometry(){return new tt({attributes:{position:{data:Float32Array.from(this.p)},normal:{data:Float32Array.from(this.n)},mark:{size:4,data:Float32Array.from(this.d)}},index:Uint32Array.from(this.ids)})}}function xt(){const a=new L,t=.14;a.turn(0,t,[[.96,-.29],[1.056,-.32],[1.132,-.29],[1.16,-.235],[1.164,.07],[1.159,.155],[1.147,.202],[1.111,.229],[1,.229],[.969,.193],[.959,.145]],0),a.turn(0,t,[[.949,.074],[.96,.148],[.97,.197],[.988,.221],[1.002,.233],[1.023,.23],[1.027,.213],[.997,.193],[.982,.148]],1),a.turn(0,t,[[1.048,.216],[1.05,.237],[1.104,.237],[1.108,.222]],2),a.ring(0,t,.232,1.039,.009,1),a.ring(0,t,.211,1.129,.009,1),a.ring(0,t,-.259,1.146,.016,1),a.ring(0,t,-.17,1.165,.011,1);for(let o=0;o<14;o++){const c=M*(o+.5)/14,n=1.084*Math.cos(c),s=t+1.084*Math.sin(c);a.turn(n,s,[[.002,.242],[.015,.246],[.021,.242],[.024,.233],[.023,.23]],3,12)}a.housings([[-1.34,.74,.332],[-1.32,.825,.392],[-1.27,.843,.4],[-1.227,.823,.392],[-1.19,.787,.36],[-1.118,.66,.305],[-1.068,.59,.256],[-1.042,.55,.241],[-1.039,.01,.01]],0),a.housings([[-1.313,.823,.39],[-1.299,.843,.401],[-1.284,.846,.403],[-1.275,.843,.4]],1);for(const o of[-1,1]){const c=n=>[o*(.48+.48*n-.12*Math.sin(n*Math.PI)),-1.09+.97*n,-.475-.054*Math.sin(n*Math.PI)];a.arcTube(c,n=>.074+.044*Math.cos(n*M)*.5,1,42,14),a.ring(o*1.087,t-.258,.017,.077,.016,1),a.turn(o*1.087,t-.258,[[.001,.042],[.049,.044],[.064,.035],[.067,.021]],1,26)}a.turn(.51,-1.161,[[.001,.401],[.087,.401],[.095,.395],[.099,.383],[.099,.357]],1,36),a.turn(.51,-1.161,[[.001,.404],[.084,.404]],4,42),((o,c,n,s,i,l,m)=>{for(const[v,r,h]of[[[s,0,0],[0,i,0],[0,0,l]],[[0,i,0],[0,0,l],[s,0,0]],[[0,0,l],[s,0,0],[0,i,0]]])for(const f of[-1,1])a.sheet(1,1,m,(d,u)=>T([o,c,n],T(q(h,f),T(q(v,(d*2-1)*f),q(r,u*2-1)))))})(-.04,-1.164,.386,.298,.044,.008,5);for(const o of[-.31,.23])a.turn(o,-1.164,[[.001,.4],[.01,.4],[.012,.396]],3,12);return a.geometry()}function Q(a){const t=new L,e=.14,o=a==="back"?-.237:.18;return t.sheet(148,41,a==="back"?0:1,(c,n)=>{const s=c*M,i=.977*Math.max(25e-6,n);return[i*Math.cos(s),e+i*Math.sin(s),o+(a==="back"?.012:.112)*(1-n*n)]},()=>0,!0),t.geometry()}const U=`
in vec3 position,normal;in vec4 mark;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vP,vWorld,vN;out vec4 vMark;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=position;vWorld=w.xyz;vN=mat3(modelMatrix)*normal;vMark=mark;gl_Position=projectionMatrix*viewMatrix*w;}`,W=`
vec3 spectrum(float f){return mix(mix(vec3(.115,.84,.89),vec3(.59,.28,1.),clamp(f,0.,1.)),vec3(1.,.52,.19),clamp(f-1.,0.,1.));}
vec3 medusa(float f,float id){vec3 pearl=mix(vec3(.65,.94,.98),vec3(1.,.45,.64),smoothstep(.13,.85,fract(id*.64+.81)));
 vec3 violet=mix(vec3(.42,.43,1.),vec3(1.,.29,.81),.37+.49*sin(id*7.+.7));
 vec3 gold=mix(vec3(1.,.54,.18),vec3(1.,.84,.58),fract(id*.6+.2));return mix(mix(pearl,violet,clamp(f,0.,1.)),gold,clamp(f-1.,0.,1.));}`,et=`
float hash21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grains(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1)),f.x),f.y);}`,Mt="in vec3 vP,vWorld,vN;in vec4 vMark;uniform sampler2D chamber,plate;uniform vec3 cameraPosition;uniform vec4 water;out vec4 pixel;"+et+W+`
void main(){
 vec3 eye=normalize(cameraPosition-vWorld),n=normalize(vN);n=dot(n,eye)<0.?-n:n;
 vec3 key=normalize(vec3(-.61,.65,.54)),r=reflect(-eye,n);float edge=pow(1.-max(0.,dot(eye,n)),2.7);
 float kind=vMark.x,broad=grains(vP.xy*9.+vP.z*7.),grain=grains(vP.xy*220.+vP.z*53.);
 vec2 envUv=vec2(.53+.53*r.x,.53-.42*r.y);vec3 env=texture(chamber,clamp(envUv,.002,.998)).rgb;
 float light=.41+.56*max(dot(n,key),0.)+.12*(.5+.5*n.y)+.10*max(dot(n,normalize(vec3(.57,.23,-.38))),0.);
 float strip=pow(max(dot(r,normalize(vec3(-.42,.69,.61))),0.),23.);
 float rim=pow(max(dot(r,normalize(vec3(.69,.45,.379))),0.),31.);
 vec3 c;
 if(kind<.5){
  c=mix(vec3(.047,.147,.168),vec3(.086,.266,.263),.26+.60*broad)*light;
  c+=env*(.115+.34*edge)+vec3(1.,.85,.65)*strip*.51+vec3(.41,.83,.90)*rim*.48;
  c+=.012*(grain-.5);
 }else{
  float patina=pow(clamp(.33*broad+.67*grains(vP.xy*23.+vP.z*6.),0.,1.),3.);
  vec3 gold=mix(vec3(.66,.332,.135),vec3(.97,.70,.387),.25+.44*broad);
  c=mix(gold,vec3(.18,.28,.24),patina*.70)*light;
  c*=.94+.083*grain;c+=env*(.20+.32*edge)+vec3(1.,.85,.56)*strip*.79+vec3(.59,.82,.97)*rim*.52;
  if(kind>1.5&&kind<2.5){
   vec2 q=vP.xy-vec2(0,.14);float a=atan(q.y,q.x)/6.28318+.5;
   float dash=1.-smoothstep(.09,.23,abs(fract(a*160.+.5)-.5)*2.);
   float deep=step(.75,fract(a*32.));float radius=length(q);
   c*=1.-.58*dash*(1.-smoothstep(1.060+.007*deep,1.068+.009*deep,radius));
  }
  if(kind>2.5&&kind<3.5){float s=abs((vMark.y-.63)*6.28);float slot=(1.-smoothstep(.065,.13,abs(sin(s))))*smoothstep(.0,.35,vMark.z);c*=1.-.63*slot;}
  if(kind>3.5&&kind<4.5){
   vec2 q=(vP.xy-vec2(.51,-1.161))/.084;float a=atan(q.y,q.x),rad=length(q);
   c=vec3(.88,.835,.66)*(.81+.11*grain);float ticks=(1.-smoothstep(.09,.19,abs(sin(25.*a))))*smoothstep(.66,.73,rad);
   vec2 dir=vec2(cos(1.25-water.z*.67),sin(1.25-water.z*.67));float needle=(1.-smoothstep(.025,.052,abs(q.x*dir.y-q.y*dir.x)))*smoothstep(-.14,-.07,dot(q,dir))*(1.-smoothstep(.65,.75,rad));
   c=mix(c,vec3(.11,.14,.13),max(ticks,needle));c=mix(c,vec3(.61,.28,.17),1.-smoothstep(.05,.10,rad));
  }
  if(kind>4.5){vec2 tuv=(vP.xy-vec2(-.338,-1.208))/vec2(.596,.088);if(tuv.x>=0.&&tuv.x<=1.&&tuv.y>=0.&&tuv.y<=1.){float ink=texture(plate,vec2(tuv.x,1.-tuv.y)).r;c=mix(c,vec3(.067,.125,.122),ink*.96);}}
 }
 pixel=vec4(clamp(c,0.,1.),1.);
}`,gt="in vec3 vP,vWorld,vN;in vec4 vMark;uniform vec4 water;out vec4 pixel;"+et+W+`
void main(){
 vec2 q=vP.xy-vec2(0,.14),p=q*.99;float r=length(q),t=water.x;vec3 tint=spectrum(water.y);
 float caustic=sin(p.x*13.+p.y*7.+t*.6+1.75*sin(p.y*8.-t*.28))+sin(p.x*6.-p.y*13.-t*.31+1.61*cos(p.y*5.+p.x*4.));
 caustic=exp(-8.5*abs(caustic));
 float filament=exp(-15.*abs((sin(p.y*8.+1.7*sin(p.x*6.+t*.12))+sin(p.y*10.+p.x*5.-t*.24))));
 float brim=pow(smoothstep(.69,1.,r),2.)*(.64+.36*cos(atan(q.y,q.x)+.6));
 float lamp=exp(-3.*length(q-vec2(-.46,.61)))+.7*exp(-3.5*length(q-vec2(.45,-.60)));
 float wedge=smoothstep(-.94,.83,p.y)*(.50+.5*sin(p.x*19.+p.y*3.+t*.08));
 vec3 c=vec3(.021,.046,.095)+tint*(.063+.088*lamp+.15*brim+.017*wedge);
 c+=tint*(.067*caustic+.044*filament)*(.40+.60*pow(r,2.))*(.71+.29*water.z);
 vec2 h1=(q-vec2(-.26,.32))*vec2(1.,1.1),h2=(q-vec2(.37,.25))*vec2(1.,1.12);
 c+=.050*medusa(water.y,0.)*exp(-13.*dot(h1,h1))+.033*medusa(water.y,1.)*exp(-20.*dot(h2,h2));
 c+=tint*water.w*.12*(.68+.32*cos(21.*r-t*4.));pixel=vec4(c,1.);
}`,yt="in vec3 vP,vWorld,vN;in vec4 vMark;uniform sampler2D chamber;uniform vec3 cameraPosition;uniform vec4 water;out vec4 pixel;"+W+`
void main(){
 vec2 p=vP.xy-vec2(0,.14);float r=length(p);
 vec3 n=normalize(vec3(.49*p,1.)),e=normalize(cameraPosition-vWorld),refl=reflect(-e,n);
 vec3 echo=texture(chamber,clamp(vec2(.60+.53*refl.x,.42-.40*refl.y),.002,.998)).rgb;
 vec2 v=(p-vec2(-.34,.79));float oval=length(vec2(v.x+.53*v.y,v.y*1.88));
 float streak=exp(-pow((oval-.535)*34.,2.))*smoothstep(.07,.49,p.y)*(1.-smoothstep(-.68,.03,p.x));
 float boundary=pow(smoothstep(.87,.979,r),2.);vec3 c=echo*1.07+vec3(.61,.82,.94)*streak;
 c=mix(c,spectrum(water.y)*.80+.18,boundary*.86);float a=.096+.42*boundary+.26*streak;
 pixel=vec4(c,a);
}`,wt=`in vec2 uv;uniform sampler2D chamber;uniform vec4 framing,bench;out vec4 pixel;
void main(){vec2 st=(uv-.5)*framing.xy+.5+framing.zw;vec3 c=texture(chamber,clamp(st,.0,1.)).rgb;
 vec2 shadow=(uv-bench.xy)*bench.zw;
 c*=1.-.50*exp(-dot(shadow,shadow));pixel=vec4(c,1.);}`,z=Math.PI*2,bt=a=>({value:a});function P(a,t,e=0){const o=z*a,c=.013+t*(1.72-.03*e),n=Math.cos(16*o+.29*Math.sin(4*o)),s=Math.sin(c),i=(.294-.012*e)*s*(1+.03*n*s**3+.014*Math.sin(6*o+.7));return[i*Math.cos(o),.255*Math.cos(c)-.009*e+.024*n*t**3+.009*Math.sin(7*o+.5)*t*t,i*Math.sin(o)]}function kt(){const a=new L,t=new L;a.sheet(112,34,0,(e,o)=>P(e,o),()=>0,!0),a.sheet(112,23,1,(e,o)=>P(e,o,1),()=>0,!0),a.arcTube(e=>P(e,1),.0051,2,144,7);for(let e=0;e<16;e++){const o=e/16,c=n=>P(o+.011*Math.sin(n*4.6+e*.4),.09+.89*n);t.arcTube(c,n=>.002+.0018*Math.sin(n*Math.PI),3,26,5);for(const n of[-1,1])t.arcTube(s=>P(o+.011*Math.sin((.65+.35*s)*4.6+e*.4)+n*.013*s*s,.66+.32*s),.0015,3,11,5)}for(let e=0;e<4;e++){const o=z*e/4+.26,c=.076;t.arcTube(n=>{const s=(.12+.78*n)*z,i=.043*Math.cos(s)+c,l=.032*Math.sin(s);return[i*Math.cos(o)-l*Math.sin(o),.129+.012*Math.cos(s)+.01*Math.cos(2*s),i*Math.sin(o)+l*Math.cos(o)]},n=>.006+.004*Math.sin(n*Math.PI),4,35,7)}for(let e=0;e<4;e++){const o=e*z/4;t.sheet(64,10,5,(c,n)=>{const s=c*(.48+.065*Math.sin(o+.2)),i=(n*2-1)*(.012+.05*Math.sin(Math.PI*c)**.7),l=o+c*3.97+.37*Math.sin(c*7+e),m=.026+.046*c+.014*Math.cos(c*8+e),v=Math.sin(34*c+1.3*Math.sin(8*c+e))*i*i*9;return[m*Math.cos(l)+i*Math.cos(l+.92)+v*Math.cos(l),.015-s+.027*Math.cos(27*c+e)*(n-.5),m*Math.sin(l)+i*Math.sin(l+.92)+v*Math.sin(l)]})}for(let e=0;e<34;e++){const o=z*e/34+.048*Math.sin(e*6.77),c=.32+.39*(.5+.5*Math.sin(e*67.27))**.68,n=P(o/z,.97);t.arcTube(s=>{const i=.04*s+.035*Math.sin(6*s+e*.9)*s,l=o+.21*Math.sin(7.3*s+e*.65)*s-.45*s,m=Math.hypot(n[0],n[2])*(1-.28*s)+i;return[Math.cos(l)*m,n[1]-c*s,Math.sin(l)*m]},s=>(.0022+.0014*(.5+.5*Math.sin(e*3.21)))*(1-.73*s),6,25,5)}return[a.geometry(),t.geometry()]}const Pt=`
in vec3 position,normal;in vec4 mark;uniform vec4 water,swim;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vN,vWorld,vLocal;out vec4 vMark;out float vId;
vec3 contract(vec3 p){
 float phase=swim.x,tail=clamp(-p.y*1.5,0.,1.),wave=sin(phase-tail*.93),rad=.96+.126*wave*(1.-.28*tail);
 p.xz*=rad;p.y*=1.02-.145*wave;p.y+=.021*cos(phase*.98)*(1.-tail);
 p.x+=tail*tail*(.080*sin(5.7*tail-phase*.87+swim.y)+.044*water.z*cos(phase*.65+tail*9.));
 p.z+=tail*tail*.074*cos(6.7*tail-phase*.74+swim.y);return p;
}
void main(){vec3 p=contract(position),n=normalize(normal+vec3(.000001));vec4 world=modelMatrix*vec4(p,1.);
 vec3 d=contract(position+n*.002)-p;vN=mat3(modelMatrix)*d;vWorld=world.xyz;vLocal=position;vMark=mark;vId=swim.y;
 gl_Position=projectionMatrix*viewMatrix*world;}`,at="in vec3 vN,vWorld,vLocal;in vec4 vMark;in float vId;uniform vec4 water;uniform vec3 cameraPosition;out vec4 pixel;"+W,zt=at+`
void main(){vec3 n=normalize(vN),eye=normalize(cameraPosition-vWorld);float edge=pow(1.-abs(dot(n,eye)),2.15),u=vMark.y,v=vMark.z,k=vMark.x;
 vec3 tint=medusa(water.y,vId);float rib=pow(.5+.5*cos(u*100.53+.79*sin(v*8.+u*25.)),7.);
 float tiny=pow(.5+.5*sin(u*292.+sin(v*42.)*.9),5.)*smoothstep(.5,.9,v);
 float rim=pow(smoothstep(.74,.995,v),2.);
 float reflectL=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.36,.74,.57)))),18.);
 vec3 c=mix(tint,vec3(1.,.94,.90),.16+.36*edge)+.20*reflectL+water.w*tint*.19;
 float alpha=(.151+.34*edge+.14*rib+.078*tiny+.24*rim)*(k>.5?.68:1.);
 if(k>1.5){c=tint*.88+.28;alpha=.66;}
 pixel=vec4(c,clamp(alpha,0.,.95));}`,qt=at+`
void main(){float k=vMark.x,u=vMark.y,v=vMark.z;vec3 tint=medusa(water.y,vId),n=normalize(vN),eye=normalize(cameraPosition-vWorld);
 float edge=pow(1.-abs(dot(n,eye)),2.);vec3 c=tint;float a=.64;
 if(k<3.5){c=mix(tint,vec3(.98,.97,1.),.28);a=.405;}
 else if(k<4.5){c=mix(tint,vec3(1.,.71,.48),.23)+.24;a=.95;}
 else if(k<5.5){float blade=.40+.60*pow(abs(v*2.-1.),2.);c=tint*(.83+.21*sin(33.*u+v*3.))+.22*edge;a=.27+.36*blade;}
 else {c=mix(tint,vec3(.94,.92,1.),.25+.24*u);a=.64-.31*u;}
 pixel=vec4(c+tint*.19*water.w,a);}`;function It(a){const t=kt(),e=new b,o=[],c=[[-.26,.32,.01,.94,.28],[.38,.26,-.026,.71,2.72],[.06,-.25,.032,.63,4.1],[-.55,-.17,-.085,.48,1.6],[.54,-.24,-.099,.46,5.34]];for(const[n,s]of c.entries()){const i=new b,l=bt([0,n,0,0]);for(let m=0;m<2;m++){const v=N({vertex:Pt,fragment:m?qt:zt,uniforms:{swim:l,water:a},cull:"none",blend:"alpha",depthWrite:!1}),r=new b(t[m],v);r.cull=!1,r.order=13+(m?0:1)-n*.04,r.name=m?"Oral lace and radial canals":"Translucent bell and velum",i.add(r)}i.name="Medusa "+(n+1),e.add(i),o.push({group:i,lane:s,swim:l,id:n})}return{root:e,update(n,s,i){for(const{group:l,lane:m,swim:v,id:r}of o){const[h,f,d,u,x]=m,g=n*(.25+.027*r)+x,w=g*.53,A=.097*(.72+.28*s),p=.103*(.74+.26*s);l.position=[h+A*Math.sin(w*1.56+x),.14+f+p*Math.cos(w*1.14+x)+.022*Math.sin(g*4),d+.012*Math.sin(w+r)],l.scale=[u,u,u],l.rotation=[.53*Math.sin(w+.16)+.19,g*.08+x,.33*Math.sin(w*1.4+x)+.12*Math.cos(g)],v.value=[n*(1.56+.17*r)+x+i*.65,r,0,0]}},dispose(){for(const n of t)n.dispose()}}}const Nt="/demos/scenes/assets/observatory-B6ohnFZY.webp",I=a=>({value:a});function Tt(){const a=document.createElement("canvas");a.width=640,a.height=96;const t=a.getContext("2d");return t.fillStyle="#000",t.fillRect(0,0,640,96),t.textAlign="center",t.fillStyle="#fff",t.font="bold 43px Georgia, serif",t.fillText("T I D A L   O R R E R Y",320,53),t.font="15px monospace",t.fillText("PELAGIC  INSTRUMENTS   /   No. VII",320,82),new vt({width:a.width,height:a.height,data:a,srgb:!1,wrap:"clamp",mipmap:!0})}function Wt(a){const e=[];for(let i=0;i<142;i++)e.push((i+.5)/142,i*67%157/157,i*13%59/59,i*73%101/101);const o=new tt({instances:142,attributes:{position:{data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},samplePoint:{size:4,instanced:!0,data:Float32Array.from(e)}}}),c=`in vec3 position;in vec4 samplePoint;uniform vec4 water;uniform mat4 viewMatrix,projectionMatrix;out vec2 shape;out float heat;
 void main(){float t=water.x*.075,angle=samplePoint.y*6.28318+t*(.37+samplePoint.z*.44),r=.91*sqrt(samplePoint.x);vec3 p=vec3(r*cos(angle),.14+r*sin(angle),-.205+samplePoint.w*.37);vec4 v=viewMatrix*vec4(p,1.);float radius=.0012+.0025*samplePoint.w;v.xy+=position.xy*radius;shape=position.xy;heat=.21+.58*samplePoint.z+.16*sin(t+samplePoint.x*25.);gl_Position=projectionMatrix*v;}`,n="in vec2 shape;in float heat;uniform vec4 water;out vec4 pixel;"+W+"void main(){float a=1.-smoothstep(.15,1.,length(shape));pixel=vec4(.31+.6*spectrum(water.y),a*heat*.76);}",s=new b(o,N({vertex:c,fragment:n,uniforms:{water:a},blend:"alpha",depthWrite:!1,cull:"none"}));return s.name="Suspended plankton",s.cull=!1,s.order=16,{node:s,dispose(){o.dispose()}}}function Ft(){const a=new b,t=I([0,0,.55,0]),e=I([1,1,0,0]),o=I([.5,.9,3.9,22]),c=Tt(),n=I(null),s=dt("Marine archive · twilight observatory",wt,{chamber:n,framing:e,bench:o},-999),i=[xt(),Q("back"),Q("glass")],l=new b(i[0],N({vertex:U,fragment:Mt,uniforms:{chamber:n,water:t,plate:I(c)},cull:"none"})),m=new b(i[1],N({vertex:U,fragment:gt,uniforms:{water:t},cull:"none"})),v=new b(i[2],N({vertex:U,fragment:yt,uniforms:{chamber:n,water:t},cull:"none",blend:"alpha",depthWrite:!1}));l.name="Cast enamel flow chamber, copper vernier and brass work",m.name="Indigo water and caustic field",v.name="Curved museum glass with reflected room",v.order=20,l.cull=m.cull=v.cull=!1;const r=It(t),h=Wt(t);a.add(s.node,l,m,r.root,h.node,v);let f=!1,d=0,u=-1,x=-100,g=0,w=0;const A=ft(Nt,{srgb:!1,wrap:"clamp",anisotropy:4}).then(p=>{f?p.dispose():n.value=p});return{root:a,ready:A,update(p,V){const k=p.aspect||1.6,B=Math.max(0,Math.min(.1,p.dt??p.time-w)),S=p.time||0,E=p.level??.6;p.action!==u&&(u>=0&&(x=S),u=p.action);const R=Math.exp(-Math.max(0,S-x)*1.56),ot=1-Math.exp(-B*6);g=p.paused?Number(p.preset||0):g+(Number(p.preset||0)-g)*ot,d+=B*(.48+E*1.58+1.64*R),t.value=[d,g,E,R],r.update(d,E,R);const O=p.yaw||0,nt=p.pitch||0,st=p.zoom||1,it=34,Z=5.05/st*Math.max(1,.96/k),$=.102+O*.43,rt=k<.8?-.36:-.08;ut(V,k,it,[Math.sin($)*Z,.22+nt*.72,Math.cos($)*Z],[0,rt,0],36);const y=V.camera.viewProjection,Y=-1.318,_=.1,X=Y*y[7]+_*y[11]+y[15],ct=.5+.5*(Y*y[4]+_*y[8]+y[12])/X,H=.5-.5*(Y*y[5]+_*y[9]+y[13])/X,C=Math.max(0,Math.min(1,(.97-k)/.4)),J=1672/941,K=.965-.28*C,F=Math.min(1,J/k)*K,lt=.725-((H-(.17-.085*C)-.5)*F+.5);return e.value=[Math.min(1,k/J)*K,F,O*.014,Math.max(-.5*(1-F),Math.min(.5*(1-F),lt))],o.value=[ct,H,3.8-.88*C,26],w=S,""},dispose(){if(!f){f=!0,s.dispose(),c.dispose(),n.value?.dispose();for(const p of i)p.dispose();r.dispose(),h.dispose()}}}}const jt="/demos/scenes/assets/poster-B2xLTgsn.webp";function Ct({children:a}={}){return mt(()=>{const t=pt.find(o=>o.id==="orrery");return ht({design:t,factory:Ft,poster:jt})},"Experience")}export{Ct as Experience,Ct as default};
