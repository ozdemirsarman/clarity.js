import{P as $e,G as Vt,N as ae,E as Ut,O as Io,T as Go,Q as Oo,a8 as Tn,b as Xt,U as Ro,Z as qo,V as Wo,W as Ho,X as Sn,Y as Ko,g as Ht,e as w,n as Vo,o as Uo,a9 as z,u as On,M as Rn,v as qn,z as W,l as pe,L as fe,t as Xo,f as me,j as q,d as j,h as gt,I as ue,x as R,J as ze,y as $o,K as Q,s as Yo,r as Zo,H as qe,q as Jo}from"./exhibits-Cc77i2NR.js";import{f as Qo}from"./passes-CPpw9mQ4.js";import{c as ea}from"./quality-BJB_LmrM.js";import{m as ta,V as na}from"./volume-De5Wnkjv.js";import{P as oa}from"./particles-By3ucXZQ.js";import{x as aa,b as ia}from"./viewer-CCDFAL_Y.js";import{f as D,g as vt,c as K,a as V,s as bt,b as xt,d as Ee,n as Wn,p as Hn}from"./shapes-DOOjmUCR.js";import{a as sa,n as Ot,r as la}from"./audio-C4-km5kM.js";const F=0,Ke=1,ca=2,ie=3,ra=4,$t=5,We=6,Rt="#544f61",ke="#3d3a4a",da="#25232d";class pa{positions=[];colors=[];surfaces=[];colorCache=new Map;joint=0;mesh(s,a,t=F){this.colorCache.has(a)||this.colorCache.set(a,$e(a));const[o,i,c]=this.colorCache.get(a);for(let l=0;l<s.length;l+=3)this.positions.push(s[l],s[l+1],s[l+2]),this.colors.push(o,i,c),this.surfaces.push(t+this.joint*8)}block(s,a,t,o,i,c,l,r){this.mesh(D(K(o,i,c),s,a,t),l,r)}oval(s,a,t,o,i,c,l,r=1){this.mesh(D(bt(xt(1,r),o,i,c),s,a,t),l)}rod(s,a,t,o,i=F,c=5,l=t){const[r,d,h]=a.map((k,_)=>k-s[_]),m=Math.hypot(r,d,h);if(!m)return;const v=r/m,b=d/m,p=h/m,f=Math.hypot(v,p),u=f>1e-4?p/f:1,C=f>1e-4?-v/f:0,x=-C*b,S=C*v-u*p,T=u*b,A=Ee(t,m,c,{top:l,open:!0});for(let k=0;k<A.length;k+=3){const _=A[k],G=A[k+1]+m/2,N=A[k+2];A[k]=s[0]+u*_+v*G+x*N,A[k+1]=s[1]+b*G+S*N,A[k+2]=s[2]+C*_+p*G+T*N}this.mesh(A,o,i)}node(s,a){const t=new Float32Array(this.positions),o=new Vt({attributes:{position:{data:t},normal:{data:Wn(t)},color:{data:new Float32Array(this.colors)},surface:{data:new Float32Array(this.surfaces),size:1}}});return new ae(o,Ut({vertex:ua,fragment:fa,uniforms:{...s.uniforms,uScoreTime:a},cull:"none"}))}}const ua=`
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
}`,fa=`
in vec3 vWorld,vNormal,vColor; in float vSurface,vDepth;
uniform vec3 cameraPosition; out vec4 o;
${Io}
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
}`;function ma(e){for(const o of[-.16,.15])for(const i of[-.17,.17])e.rod([-6.62,5.16+o,-1.8+i],[6.62,5.16+o,-1.8+i],.041,Rt);for(let o=0;o<29;o++){const i=-6.62+o*.46;for(const c of[-.17,.17]){const l=o%2?.15:-.16;e.rod([i,5.16+l,-1.8+c],[i+.46,5.16-l,-1.8+c],.025,ke)}o%2===0&&e.rod([i,5.16-.16,-1.8-.17],[i,5.16-.16,-1.8+.17],.029,Rt)}for(const o of[-1,1]){const i=o*6.03,c=.205;for(const l of[-c,c])for(const r of[-.15,.15])e.rod([i+l,0,-.2+r],[i+l,5.18,-.2+r],.043,Rt,F,7);for(let l=0;l<10;l++){const r=l%2?c:-c,d=l*.51;e.rod([i+r,d,-.05],[i-r,d+.51,-.05],.029,"#685974",F,6),e.rod([i+c,d,-.2+Math.sign(r)*.15],[i+c,d+.51,-.2-Math.sign(r)*.15],.022,ke)}e.rod([i,5.1,-.2],[i,5.1,-2.3],.075,ke);for(const l of[.34,2.72])e.rod([o*5.03,l,-.06],[i,l,-.06],.034,ke),e.rod([o*5.11,l-.015,-.06],[i,l+.32,-.06],.025,ke);for(let l=0;l<5;l++){const r=.065*l,d=4.54-.25*l,h=-1.74+.036*l;e.mesh(D(V(K(.56,.242,.42),r),o*5.75,d,h),da),e.mesh(D(V(K(.51,.199,.02),r),o*5.75,d,h+.211),"#504c59",$t),e.block(o*5.75-.16,d-.055,h+.219,.05,.012,.009,[.18,.14,.17],ie)}for(const l of[-.19,.19])e.rod([o*5.75+l,5,-1.8],[o*5.75+l,4.55,-1.8],.012,"#514c5c")}}function ha(e){e.block(0,-.19,4.3,25,.16,23,"#302a36",Ke),e.block(0,-.055,-2.01,13.63,.11,5.16,"#36303c",Ke),e.block(0,.15,-1.357,12.37,.3,1.414,"#403847",Ke),e.block(0,.284,-.64,12.36,.034,.025,"#655969"),e.block(0,.146,-.637,12.33,.22,.011,"#2b2532",$t),e.block(0,.073,-.43,12.57,.146,.424,"#39313f",Ke),e.block(0,.142,-.21,12.56,.014,.014,"#675764"),e.block(0,-.009,.568,13.59,.017,.01,"#493d50");for(const s of[-1,1]){e.block(s*3.79,.18,-.625,1.19,.025,.021,[.85,.365,.147],ie),e.block(s*3.79,.134,-.204,1.2,.012,.009,[.3,.109,.046],ie);for(let a=0;a<4;a++){const t=-3.98+a*1.12;e.block(s*5.25,.002,t,2.95,.004,.01,"#2f2935"),e.block(s*6.59,.008,t,.064,.013,.026,[.16,.079,.064],ie)}}}function ga(e){e.block(0,3.1,-5,22,7.4,.16,"#282232",ca);const s=[[0,1],[1,0],[0,-1],[-1,0]];for(let t=0;t<2;t++){const o=2.32-t*.76,i=2.25-t*.73,c=-3.76-.31*t,l=s.map(([r,d])=>[r*o,2.45+d*i,c]);l.forEach((r,d)=>{const h=l[(d+1)%l.length],m=v=>r.map((b,p)=>b*(1-v)+h[p]*v);for(const[v,b]of d===0||d===3?[[.055,.52],[.59,.987]]:[[.015,.985]]){const p=m(v),f=m(b);e.rod(p,f,.053,"#625267",F,5),p[2]+=.041,f[2]+=.041,e.rod(p,f,t===0?.024:.018,t===0?[1.62,.98,2.55]:[1.1,.75,1.76],ie,6)}})}const a=s.map(([t,o])=>[t*2.7,2.44+o*2.44,-4.38]);for(let t=0;t<a.length;t++)e.mesh([0,2.44,-4.38,...a[t],...a[(t+1)%a.length]],"#241c31",ra);for(const t of[-1,1]){for(let o=0;o<8;o++){const i=t*(3.5+o*.32),c=2.33+o*.04;e.mesh(D(vt(K(.16,3.91-o*.08,.11),-t*.135),i,c,-4.14),"#332d3d"),o%3===0&&e.mesh(D(vt(K(.024,3.64-o*.09,.012),-t*.135),i-t*.048,c-.08,-4.078),[.048,.024,.066],ie)}for(let o=0;o<14;o++){const i=t*(6.1+o*.27);e.block(i,2.88,-4.59,.092,5.95,.32,o%2?"#292531":"#38303e")}}}function va(e){const s="#47404b",a="#5b505a",t="#896b6b",o="#38323d";e.joint=1;for(const p of[-1,1]){const f=[p<0?-.33:.23,.48,-1.71+p*.07],u=[p<0?-.24:.17,.85,-1.66+p*.09];e.oval(f[0]-.03,.438,f[2]+.034,.12,.055,.167,"#2a2631"),e.rod(f,u,.075,o,F,9,.095),e.rod(u,[p*.14,1.23,-1.75],.092,o,F,9,.115)}const i=[[.012,1.12,-1.72,.225,.153],[.011,1.25,-1.72,.247,.151],[-.04,1.54,-1.68,.249,.159],[-.103,1.78,-1.64,.303,.176],[-.104,1.89,-1.6,.199,.135],[-.137,1.94,-1.59,.103,.109]],c=(p,f)=>{const u=f*Math.PI/6,C=Math.cos(u);return[p[0]+C*p[3],p[1]+C*.055*l(p[1],1.25,1.8),p[2]+Math.sin(u)*p[4]]};function l(p,f,u){return Math.max(0,Math.min(1,(p-f)/(u-f)))}for(let p=1;p<i.length;p++)for(let f=0;f<12;f++){const u=c(i[p-1],f),C=c(i[p-1],f+1),x=c(i[p],f+1),S=c(i[p],f);e.mesh([...u,...S,...x,...u,...x,...C],s)}e.rod([-.139,1.87,-1.59],[-.168,2.062,-1.53],.092,"#6f5559",F,10),e.joint=2;const r=vt(V(bt(xt(1,3),.148,.177,.145),.39),.48);e.mesh(D(r,-.197,2.115,-1.488),"#685158"),e.mesh(D(vt(V(bt(xt(1,2),.163,.157,.15),.38),.5),-.206,2.191,-1.52),"#39323c"),e.oval(-.289,2.084,-1.384,.041,.039,.054,"#70585c"),e.oval(-.239,2.27,-1.54,.138,.099,.121,"#312b34"),e.oval(-.203,2.13,-1.635,.104,.108,.093,"#322b35");const d=[[-.347,2.149,-1.47],[-.341,2.253,-1.52],[-.262,2.326,-1.56],[-.155,2.326,-1.6],[-.075,2.24,-1.57],[-.059,2.143,-1.54]];for(let p=1;p<d.length;p++)e.rod(d[p-1],d[p],.02,"#827284",F,7);for(const[p,f,u]of[d[0],d[5]])e.oval(p,f,u,.049,.071,.061,"#332d39"),e.oval(p-.003,f,u+.033,.036,.053,.04,"#695b6e");e.joint=3;const h=[-.341,1.802,-1.56],m=[-.689,1.733,-1.472],v=[-.958,1.66,-1.32];e.rod(h,m,.116,a,F,10,.077),e.oval(...m,.079,.079,.071,a),e.rod(m,v,.073,t,F,9,.047),e.rod([-.904,1.675,-1.354],[-.936,1.665,-1.331],.055,"#aea0a9",F,8),e.oval(-1.002,1.644,-1.273,.087,.038,.064,t),e.joint=4;const b=[.395,1.804,-1.545];e.rod([.167,1.894,-1.67],b,.108,s,F,10,.079),e.oval(...b,.081,.078,.078,a),e.rod(b,[.031,2.109,-1.485],.075,t,F,9,.049),e.oval(-.022,2.144,-1.487,.067,.071,.042,t),e.joint=0}function ba(e){for(const s of[-1,1]){const a=s*.97,t=-1.285,o=(i,c,l,r,d=F)=>{e.mesh(D(V(Ee(i,c,32),.19),a,l,t),r,d)};o(.232,.047,1.593,"#423b4d"),o(.234,.014,1.62,"#b8a4ba"),o(.216,.013,1.63,"#3f384b"),o(.123,.014,1.64,"#7d7287"),e.block(a,1.647,t,.054,.008,.018,[.27,.19,.25],ie);for(let i=0;i<4;i++){const c=s*(1.33+i*.059);e.block(c,1.59,-1.182,.043,.019,.056,[.23,.13+.057*i,.32],ie)}for(let i=0;i<3;i++){const c=s*(1.35+i*.105);e.mesh(D(Ee(.036,.079,9),c,1.624,-1.48),"#9c8695"),e.rod([c,1.665,-1.48],[c,1.665,-1.464],.006,"#ddd1ca",F,5)}}e.mesh(D(V(K(.84,.081,.46),.17),0,1.568,-1.31),"#3b3446");for(let s=0;s<5;s++){const a=-.3+s*.15;for(let t=0;t<3;t++){const o=-1.46+t*.094,i=1.64-t*.014;e.mesh(D(Ee(.029,.056,10),a,i,o),t===0?"#c6a8a3":"#81728b")}e.block(a,1.611,-1.13-.013*(s%3),.08,.028,.043,"#a897a5")}for(let s=0;s<3;s++){const a=s===2?-1:1,t=a*(1.42+s*.085),o=1.8-.025*s,i=[[t,1.595,-1.57],[t-a*.008,o-.055,-1.63],[t+a*.067,o,-1.69],[t+a*.19,o-.025,-1.7],[t+a*.274,1.63,-1.66],[t+a*.26,1.51,-1.53]];for(let c=1;c<i.length;c++)e.rod(i[c-1],i[c],.013,"#504657",F,6);e.block(t,1.618,-1.56,.042,.068,.036,"#a98b8f")}}function xa(e){e.block(0,.347,-1.58,4.18,.094,1.35,"#37303d",Ke),e.block(0,.392,-.897,4.16,.013,.016,"#64576b"),va(e);const s=e.positions.length,a=.985;e.block(0,a,-1.33,1.77,.075,.64,"#58505c"),e.block(0,a-.056,-1.005,1.8,.067,.035,"#39313f"),e.block(0,.208,-1.001,1.8,.019,.028,"#9c91a3"),e.block(0,a-.084,-1.002,1.8,.016,.026,"#a69aad");for(const t of[-1,1]){const o=t*.888;e.rod([o,.204,-.997],[o,a,-.997],.018,"#c2adbc",F,7),e.rod([o,a-.075,-.995],[t*.61,a-.43,-.995],.016,"#b6a4b5",F,7)}for(const t of[-1,1]){const o=t*.76;e.rod([o,.16,-1.62],[o,a-.03,-1.085],.031,ke),e.rod([o,.16,-1.085],[o,a-.03,-1.62],.031,ke),e.block(t*.48,a+.057,-1.31,.58,.056,.36,"#38303c"),e.block(t*.46,a+.088,-1.31,.53,.006,.31,"#514657");for(let i=0;i<5;i++)e.block(t*(.25+.065*i),a+.095,-1.19,.038,.008,.029,[.31,.19+.033*i,.3],ie)}e.mesh(D(V(K(.36,.209,.016),-.18),.54,a+.169,-1.53),"#413642"),e.block(0,a+.095,-1.32,.25,.044,.33,"#59505d");for(let t=s;t<e.positions.length;t+=3)e.positions[t]*=2.16,e.positions[t+1]=.394+(e.positions[t+1]-.15)*1.27;ba(e);for(const t of[-1,1]){const o=t*2.48;e.mesh(D(V(K(.53,.25,.46),-.22),o,.426,-.66),"#302c36"),e.mesh(D(V(K(.46,.21,.022),-.22),o,.454,-.437),"#58515e",$t),e.rod([o-t*.2,.312,-.73],[o-t*.52,.312,-.81],.011,"#39313b"),e.rod([o-t*.52,.312,-.81],[o-t*.69,.312,-1.21],.011,"#39313b")}}function ya(e){const s=[[-3.79,6.88,1.57,.29,1],[-3,6.38,1.58,.27,0],[-2.15,5.87,1.47,.245,2],[2.15,6.1,1.37,.24,1],[2.88,6.39,1.49,.26,2],[3.48,6.2,1.62,.28,0],[-5.04,5.49,1.43,.32,2],[5.11,5.52,1.47,.3,1]];for(const[a,t,o,i,c]of s){const l=Math.sign(a),r=o-.199,d=(h,m,v,b,p,f,u,C=1)=>{e.mesh(D(bt(xt(1,C),b,p,f),h,m,v),u,We)};e.rod([a,r-.8,t+.015],[a,r-.39,t],i*.85,"#15131b",We,9,i*1.05),d(a,r-.76,t,i*.93,.22,.181,"#19141e",1),d(a,r-.37,t-.012,i*1.16,.147,.18,"#17131d"),d(a,r-.19,t,.081,.146,.094,"#261a24");for(const h of[-1,1]){const m=[a+h*i*.87,r-.36,t],v=[a+h*i*1.14,r-.6,t+.035];e.rod(m,v,.098,"#1e1621",We,7,.075),e.rod(v,[a+h*i*1.02,r-.88,t+.023],.075,"#18151c",We,7,.063),e.rod([a+h*.096,r-.81,t+.02],[a+h*.122,-.6,t+.012],.111,"#16131a",We,8,.077)}d(a,r,t,.116,.173,.122,"#2a202a"),d(a+l*.01,r+.055,t-1e-4,.124,.127,.135,"#1c1821"),d(a-l*.032,r-.01,t-.105,.048,.054,.063,"#291e28"),c===0?(d(a+.018,r-.065,t+.046,.129,.152,.135,"#1b1620"),d(a-l*.027,r-.15,t+.065,.096,.106,.094,"#17131c")):c===1?d(a-l*.036,r+.118,t+.055,.103,.078,.089,"#19151f"):(d(a,r+.062,t+.015,.148,.08,.144,"#211b26"),d(a-l*.047,r+.033,t-.095,.155,.019,.107,"#221a25",1))}}function wa(e,s={value:0}){const a=new pa;ha(a),ga(a),ma(a),xa(a),ya(a);const t=a.node(e,s);return t.name="Live stage • lighting truss, diamond portal, musician and audience",t.dispose=()=>t.geometry.dispose(),t}const Ca=`
in vec3 position;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vPosition;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  vPosition=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`,ka=`
in vec3 vPosition;
out vec4 ink;
uniform sampler2D tAir;
uniform float uTime;
uniform vec3 uFan,uCross,uWash,uSpecial,cameraPosition;
float noiseAt(vec2 p){
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return texture(tAir,(cell+f+.5)/128.).r;
}
float billows(vec2 p){
  const mat2 turn=mat2(.80,-.60,.60,.80);
  float n=.53*noiseAt(p);
  p=turn*p*2.04+vec2(4.7,7.1);
  n+=.27*noiseAt(p);
  p=turn*p*2.03+vec2(17.3,2.4);
  n+=.13*noiseAt(p);
  p=turn*p*2.07+vec2(3.7,9.5);
  return n+.07*noiseAt(p);
}
vec2 swirl(vec2 p,vec2 eye,float reach,float spin){
  vec2 v=p-eye;
  float theta=spin*exp(-dot(v,v)/(reach*reach));
  float s=sin(theta),c=cos(theta);
  return eye+mat2(c,-s,s,c)*v;
}
void main(){
  vec2 p=vPosition.xy;
  float t=uTime*.072;
  float x=abs(p.x),y=max(0.,p.y);
  float surround=exp(-pow((x-3.70)/2.35,2.));
  float backdrop=1.-smoothstep(5.78,6.61,x);
  float cap=1.-smoothstep(4.64,5.30,y);
  float centre=exp(-p.x*p.x*.085);
  vec2 ray=normalize(vPosition-cameraPosition).xy;
  vec2 a=swirl(p,vec2(-3.82+sin(t*.39)*.26,.78),.79,1.31);
  a=swirl(a,vec2(-2.32,.52+.15*sin(t*.56)),.64,-1.58);
  a=swirl(a,vec2(3.26+cos(t*.41)*.29,1.19),1.04,-1.34);
  a=swirl(a,vec2(4.37,.62+.13*cos(t*.49)),.59,1.69);
  vec2 flow=a*vec2(.95,1.12)+vec2(-t*.52,t*.34);
  float eddy=billows(flow*.94);
  float drift=billows(flow*.98+vec2(8.6,2.7));
  vec2 folded=flow*1.62+vec2(eddy-.5,drift-.5)*2.73;
  vec2 torsion=vec2(billows(flow*2.53+vec2(t*.17,3.2)),billows(flow*2.78+vec2(11.,-t*.21)));
  folded+=(torsion-.5)*.86;
  float folds=billows(folded);
  float fine=billows(folded*2.31+vec2(1.28*drift,2.42*folds)+ray*.62+vec2(t*.34,0.));
  float fibre=noiseAt(folded*12.4+vec2(4.9*folds,7.6*fine));
  float relief=.41*eddy+.46*folds+.13*fine;
  float cloudlets=billows(p*vec2(1.63,2.43)+vec2(t*.44+.68*drift,12.1-t*.22+.53*eddy));
  float bodyHeight=.32+1.18*surround+.32*centre+.27*sin(p.x*1.32+.9+t*.18)+.29*(cloudlets-.5);
  float boundary=bodyHeight+.73*(eddy-.42)+1.20*(folds-.42)+.32*(fine-.5)-y;
  float body=smoothstep(-.23,.66,boundary);
  float edginess=exp(-abs(boundary)*2.55);
  float rim=exp(-11.8*abs(.49-folds-.20*(fine-.5)));
  float puffs=billows(p*2.75+vec2(drift+t*.13,eddy-t*.11));
  float filaments=.22*rim+.31*fine+.16*fibre+.31*puffs;
  float foldShade=clamp((relief-.21)*2.43,.0,1.);
  float stratified=body*(.17+.34*foldShade+.42*filaments)
                  +edginess*(.17+.50*rim)*(.48+.52*fine);
  stratified=mix(stratified,body*(.21+.64*smoothstep(.28,.73,.65*cloudlets+.35*puffs)),.43);
  float upperAir=(.10+.12*centre)*(.37+.63*eddy)
                +.064*centre*exp(-pow((y-2.10)/1.25,2.));
  float extinction=backdrop*cap*clamp(stratified+upperAir,.0,.90);
  float shade=.31+.26*foldShade+.33*filaments+.12*edginess+.11*cloudlets;
  vec3 stage=uFan*(.36+.30*surround)+uCross*(.25+.13*(1.-surround))
            +uWash*(.32+.22*body)+uSpecial*(.095+.045*centre);
  float strength=max(max(stage.r,stage.g),stage.b);
  vec3 scatter=mix(stage,vec3(dot(stage,vec3(.29,.51,.20))),.14);
  ink=vec4(scatter*shade*.77,extinction*smoothstep(0.,.095,strength));
}`;function Ea(e){const s=new Uint8Array(16384);let a=57211;for(let l=0;l<s.length;l++)a=Math.imul(a,1664525)+1013904223>>>0,s[l]=a>>>24;const t=new Go({width:128,height:128,format:"r8",filter:"linear",wrap:"repeat",data:s}),o=new Vt({attributes:{position:{data:new Float32Array(D(Hn(13.24,5.52),0,2.61,-2.68))}}}),i=Array.from({length:4},()=>({value:[0,0,0]})),c=new ae(o,Ut({vertex:Ca,fragment:ka,uniforms:{uTime:e,tAir:{value:t},uFan:i[0],uCross:i[1],uWash:i[2],uSpecial:i[3]},cull:"none",blend:"alpha",depthWrite:!1}));return c.name="Backlight • moving curls of haze",c.order=1,{node:c,gel(l,r,d){i[l].value=r.map(h=>h*d)},dispose(){o.dispose(),t.dispose()}}}const _a=`
in vec3 position;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec3 uOrigin,uEnd;
uniform float uSpread,uKind;
out vec3 vWorld;
void main(){
  vec3 d=normalize(uEnd-uOrigin);
  vec3 right=normalize(cross(d,vec3(0.,0.,1.)));
  vec3 up=cross(d,right);
  float at=position.z+.5;
  float mouth=mix(.07,.21,step(1.7,uKind)*step(uKind,2.2));
  float radius=mouth+length(uEnd-uOrigin)*uSpread*at;
  vWorld=mix(uOrigin,uEnd,at)+radius*(right*position.x+up*position.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`,Aa=`
float grainHash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float smokeNoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(grainHash(i),grainHash(i+vec2(1.,0.)),f.x),
             mix(grainHash(i+vec2(0.,1.)),grainHash(i+1.),f.x),f.y);
}
float mist(vec3 p,float t){
  vec2 q=vec2(p.x+.30*p.z,p.y+.52*p.z);
  vec2 large=q*vec2(.62,1.18)+vec2(t*.075,-t*.028);
  float n=smokeNoise(large);
  return .46*n+.34*smokeNoise(q*vec2(1.48,2.6)+vec2(n*1.3-t*.032,n*.6))+
         .20*smokeNoise(q*vec2(3.8,5.1)+vec2(n*.72,t*.035));
}`,Ma=`
in vec3 vWorld;
out vec4 ink;
uniform vec3 cameraPosition,uOrigin,uEnd,uGel;
uniform float uSpread,uDimmer,uTime,uKind;
${Aa}
void main(){
  vec3 ray=normalize(vWorld-cameraPosition);
  vec3 span=uEnd-uOrigin; float L=length(span);
  vec3 d=span/L,p=vWorld-uOrigin;
  float z=dot(p,d), k=dot(ray,d);
  vec3 lateral=p-z*d,side=ray-k*d;
  float wash=step(1.7,uKind)*step(uKind,2.2);
  float mouth=mix(.07,.21,wash);
  float r=mouth+uSpread*z;
  float A=dot(side,side)-uSpread*uSpread*k*k;
  float B=dot(lateral,side)-r*uSpread*k;
  float C=dot(lateral,lateral)-r*r;
  float crossDist=(-B+sqrt(max(0.,B*B-A*C)))/max(.0001,A);
  float cap=k>.0001?(L-z)/k:(k<-.0001?-z/k:2.*L);
  float segment=clamp(min(A>.0001?crossDist:cap,cap),0.,2.*L);
  if(segment<=.0005) discard;
  float light=0.,stepSize=segment/6.;
  for(int i=0;i<6;i++){
    vec3 q=p+ray*(float(i)+.5)*stepSize;
    float s=clamp(dot(q,d)/L,0.,1.);
    float radius=mouth+uSpread*s*L;
    vec3 offset=q-d*(s*L);
    float rad=length(offset)/radius;
    float profile=max(0.,1.-rad*rad);
    profile*=mix(.47,1.,profile);
    float billow=mist(q+uOrigin,uTime);
    float pattern=.15+1.55*smoothstep(.29,.70,billow)+.32*smoothstep(.47,.73,billow);
    float fibre=.84+.16*smokeNoise(vec2(rad*24.+s*5.,s*12.+billow*1.8));
    float decay=mix(1.24,.53,s)*(.69+.31*smoothstep(.0,.13,s))*fibre;
    float nearEnd=mix(1.-.64*smoothstep(.68,1.,s),1.-smoothstep(.64,1.,s),step(.2,uEnd.y));
    nearEnd*=mix(1.,smoothstep(.015,.32,s),wash);
    light+=profile*pattern*decay*nearEnd*stepSize/(.085+.74*radius);
  }
  float gain=uDimmer*mix(.47,.24,wash)*mix(.75,1.,step(.5,uKind));
  vec3 color=mix(uGel,vec3(1.),.011);
  ink=vec4(color*gain*light,0.);
}`,Na=`
in vec3 position;
uniform mat4 projectionMatrix,viewMatrix; uniform vec3 uOrigin;
out vec2 vFlare;
void main(){
  vFlare=position.xy;
  vec4 v=viewMatrix*vec4(uOrigin,1.);
  v.xy+=position.xy*.63;
  gl_Position=projectionMatrix*v;
}`,La=`
in vec2 vFlare;uniform vec3 uGel,uOrigin,uEnd,cameraPosition;uniform float uDimmer,uKind;out vec4 ink;
void main(){
  vec2 p=vFlare;float r=length(p),starX=exp(-54.*abs(p.y))*(1.-smoothstep(0.,.94,abs(p.x)));
  float starY=exp(-62.*abs(p.x))*(1.-smoothstep(0.,.52,abs(p.y)));
  float bloom=exp(-7.6*r)*(1.-smoothstep(.76,1.,r));
  float core=exp(-110.*r*r);
  vec3 c=(mix(uGel,vec3(1.),.26)*bloom*.71+uGel*(.13*starX+.06*starY)+mix(uGel,vec3(1.),.67)*core*2.6)*uDimmer;
  float facing=smoothstep(-.21,.61,dot(normalize(uEnd-uOrigin),normalize(cameraPosition-uOrigin)));
  float rim=mix(.65+.35*facing,.07+.46*facing,step(1.7,uKind)*step(uKind,2.2));
  ink=vec4(c*rim,0.);
}`,za=`
in vec3 position;
uniform mat4 projectionMatrix,viewMatrix; uniform vec3 uEnd,uOrigin;uniform float uSpread;
out vec2 vPatch;out vec3 vAt;
void main(){
  vec3 d=normalize(uEnd-uOrigin);
  vec2 axis=normalize(d.xz+vec2(.0001,.0001)),side=vec2(-axis.y,axis.x);
  float radius=.07+length(uEnd-uOrigin)*uSpread;
  vPatch=position.xy;
  vec2 xz=uEnd.xz+radius*1.44*(side*position.x+axis*position.y/max(.30,abs(d.y)));
  vAt=vec3(xz.x,.016,xz.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(vAt,1.);
}`,Ta=`
in vec2 vPatch;in vec3 vAt; uniform vec3 uGel;uniform float uDimmer;out vec4 ink;
void main(){
  if(vAt.z>2.24||vAt.z< -4.78||abs(vAt.x)>6.48)discard;
  float r=length(vPatch);
  float scatter=exp(-4.8*r*r)*(1.-smoothstep(.77,1.,r));
  float floorTexture=.90+.10*sin(vAt.z*85.+sin(vAt.x*6.));
  ink=vec4(uGel*uDimmer*scatter*floorTexture*.46,0.);
}`,Sa=e=>e*Math.PI/180,He=(e,s,a,t,o=!1)=>({channel:e,position:s,end:a,spread:t,spot:o}),Pa=[...[-4.7,-1.12,1.12,4.7].map((e,s)=>He(0,[e,4.71,-1.7],[Math.abs(e)<1.2?Math.sign(e)*2.08:e*.63,0,-.55+Math.abs(e)*.065],.106,[1,2].includes(s))),...[-1,1].flatMap(e=>[He(1,[e*3.21,4.72,-1.69],[e*1.15,0,-.23],.098,!0),He(1,[e*5.03,.49,-.06],[e*.46,3.31,-2.78],.074)]),...[-3.8,-1.87,1.87,3.8].map((e,s)=>He(2,[e,.22,-2.48],[e*1.34,4.95,-3.22],.151,[0,3].includes(s))),...[-1,1].map(e=>He(3,[e*2.12,4.79,-1.95],[e*1.72,0,-.39],.136,!0))],Ve=[{color:"#ad6dff",intensity:.86,angle:10},{color:"#5b90ff",intensity:.63,angle:-10},{color:"#9956ff",intensity:.68,angle:18},{color:"#ffccaa",intensity:.44,angle:2}];function ft(e,s=!1){const a={position:{data:new Float32Array(e)}};return s&&(a.normal={data:Wn(e,48)}),new Vt({attributes:a})}function Da(e,s){const[a,t,o]=e.position,[i,c,l]=e.end,r=Math.sign(a),d=Sa(s),h=e.channel===0?3.52:e.channel===1?1.53:e.channel===2?2.7:2.15,v=(e.channel===0&&Math.abs(a)>1.2?-1:1)*r*h*Math.sin(d);return e.channel===1&&c>0?[i+v*.43,c+Math.sin(d)*1.7,l]:[i+v,c,l+(1-Math.cos(d))*(e.channel===2?-.77:.84)]}function qt(e,s,a,t="none"){return Ut({vertex:e,fragment:s,uniforms:a,cull:t,blend:"add",depthWrite:!1})}function ja(e){const s=new ae,a={value:0};s.name="Moving stage fixtures";const t=ft(Hn(2,2)),o=ft(V(Ee(1,1,24),Math.PI/2)),i=Oo(e,{color:"#353747",roughness:.37,metalness:.41}),c=D(V(Ee(.165,.28,12,{top:.14}),Math.PI/2),0,0,-.19),l=D(V(Ee(.176,.062,14),Math.PI/2),0,0,-.07),r=ft([...c,...l],!0),d=ft([...D(K(.036,.32,.1),-.2,.09,0),...D(K(.036,.32,.1),.2,.09,0),...D(K(.44,.058,.11),0,.24,0)],!0),h=Ea(a);s.add(h.node);const m=Pa.map((f,u)=>{const C={uOrigin:{value:f.position},uEnd:{value:f.end},uDimmer:{value:0},uGel:{value:[1,1,1]},uSpread:{value:f.spread},uKind:{value:f.channel},uTime:a},x=new ae(o,qt(_a,Ma,C,"back")),S=new ae(t,qt(Na,La,C));x.order=6,S.order=10;const T=new ae(r,i);T.position=f.position,T.quaternion=Tn.create();const A=new ae(d,i);A.position=f.position,f.channel===2&&(A.rotation[2]=Math.PI),s.add(T,A,x,S);const k=f.end[1]===0?new ae(t,qt(za,Ta,C)):null;k&&(k.order=1,s.add(k));let _=null;return f.spot&&(_=new ae,_.name="Stage spot "+(u+1),_.position=f.position,_.light={kind:"spot",color:"#ffffff",intensity:0,target:f.end,angle:13,penumbra:.51,distance:18,reach:18,decay:1.35},s.add(_)),{mount:f,uniforms:C,head:T,lamp:_,volume:x,glow:S,pool:k}});let v=null,b=!0;function p(f=Ve,u=!0){const C=Array.isArray(f)?f:Ve;if(!(v===C&&b===u)){v=C,b=u,h.node.visible=u&&C.some(x=>x.intensity>.002);for(let x=0;x<C.length&&x<4;x++)h.gel(x,$e(C[x].color),C[x].intensity);for(const x of m){const{mount:S,uniforms:T,head:A,lamp:k,volume:_,glow:G,pool:N}=x,O=C[S.channel]||Ve[S.channel],U=Math.max(0,Math.min(1,O.intensity)),se=$e(O.color),$=Da(S,O.angle),te=S.channel===1?S.end[1]>0?.55:.9:S.channel===3?.27:1;T.uEnd.value=$,T.uDimmer.value=U*te,T.uGel.value=se;const Y=$.map((P,B)=>P-S.position[B]);Tn.look(A.quaternion,Y),k&&(k.light.target=$,k.light.color=se,k.light.intensity=U*(S.channel===2?38:49),k.light.angle=Math.atan(S.spread)*180/Math.PI+7),_.visible=u&&U>.002,G.visible=U>.002,N&&(N.visible=U>.002)}}}return p(Ve),{root:s,setLook:p,tick(f){a.value=(a.value+f)%4096},dispose(){h.dispose();for(const f of[t,o,d,r])f.dispose()}}}function mt(e,s,a){const t=Math.sin(e*127.1+s*311.7+a*74.7)*43758.5453;return t-Math.floor(t)}function ht(e,s,a){const t=Math.floor(e),o=Math.floor(s),i=Math.floor(a),c=v=>v*v*(3-2*v),l=c(e-t),r=c(s-o),d=c(a-i),h=(v,b,p)=>v+(b-v)*p,m=v=>h(h(mt(t,o,i+v),mt(t+1,o,i+v),l),h(mt(t,o+1,i+v),mt(t+1,o+1,i+v),l),r);return h(m(0),m(1),d)}function Fa(e,s,a){const t=ht(e*6.4,s*2.1,a*1.15),o=ht(e*16.2+2*t,s*5.8+.8*t,a*2.8),i=ht(e*35+o*2,s*10+t*2,a*4.7),c=ht(e*8.4+1.5*t,s*4.7+o*.7,a*1),l=Math.pow(1-Math.abs(Math.sin(39*c+9*o+4.8*e)),2.5),r=.094+.26*t*t+.095*o+.055*i+.038*l,d=Math.max(0,Math.min(1,(r-s)*5.2)),h=Math.max(0,Math.min(1,e*18,(1-e)*18,a*10,(1-a)*10)),m=Math.max(0,(t*.47+o*.31+i*.22-.32)*2.55),v=Math.exp(-s*13.5)*(.17+.28*o+.39*l);return h*(v+d*m*m*(.34+1.32*l))}function Ba(e){const s=Array.isArray(e)?e:Ve,a=$e(s[0].color),t=$e(s[2].color);return a.map((o,i)=>1.12*o*s[0].intensity+.77*t[i]*s[2].intensity)}function Ia({look:e,playhead:s,children:a}={}){return Xt(()=>{if(typeof document<"u"&&!document.getElementById("clarity-scope-Stage-1466ca")){const P=document.createElement("style");P.id="clarity-scope-Stage-1466ca",P.textContent=`.desk-stage-world:is(._c-Stage-1466ca, ._c-Stage-1466ca *) { position:absolute; inset:0; }
    .desk-scene-failure:is(._c-Stage-1466ca, ._c-Stage-1466ca *) { position:absolute; inset:40% 15% auto; text-align:center; background:#171321; color:white; padding:12px; }`,document.head.appendChild(P)}const t=Ro(),o=ja(t),i={value:0},c=wa(t,i),l={fov:27,near:.12,far:75,position:[0,3.49,13.25],lookAt:[0,2.39,-1.5]},r=qo({bloom:.4,threshold:.82,knee:.35,spread:.95,levels:4,samples:1,grain:.004,vignette:.16,exposure:1.18,passes:[Qo()]}),d=ea({fps:32,settle:3,levels:{low:{scale:.77,effects:!0},medium:{scale:.88,effects:!0}}}),h=ta([112,31,35],Fa),m=W(!0),v=fe(()=>Ba(z(e))),b=fe(()=>m.get()&&(z(e)[0].intensity>.002||z(e)[2].intensity>.002)),p=W(!0),f=W(!1);let u=null,C=null,x=null,S=null,T=0;function A(){if(!u||u.xr?.presenting.get())return;const P=u.canvas.clientWidth/Math.max(1,u.canvas.clientHeight),B=Math.min(P,2.24);if(Math.abs(P-T)<.001&&Math.abs(u.camera.aspect-B)<.001)return;T=P;const Te=Math.max(13.4,6.76/(Math.max(.4,P)*Math.tan(l.fov*Math.PI/360))-1);u.camera.perspective(l.fov,B,l.near,l.far),u.camera.place([0,2.01+(Te+1.5)*.088,Te],[0,2.01,-1.5])}function k(P){u=P,f.set(!1),A(),x=P.watch(B=>{(B.frame===1||B.frame%45===0)&&Xo.set({backend:P.backend==="webgpu"?"WebGPU":"WebGL2",calls:B.calls,triangles:B.triangles})})}const _=Wo({color:"#a6a3d3",groundColor:"#514969",intensity:.49}),G=Ho({position:[-3.6,6.5,4],target:[0,.8,-2],color:"#c6bde7",intensity:.81}),N=Sn({object:c}),O=Sn({object:o.root}),U=na({data:h,visible:b,position:[-6.13,.019,-3.48],scale:[12.26,3.3,4.19],color:v,density:1.02,opacity:.66,steps:26,sunSteps:2,detail:.35,detailScale:3.6,wind:[.042,.007,-.011]}),se=oa({visible:p,emitting:p,count:166,rate:19,seed:73,position:[0,1.92,-.47],spread:[5.7,1.67,1.7],velocity:[.075,.04,.02],gravity:[0,0,0],velocitySpread:[.09,.068,.06],turbulence:.09,lifetime:[4,8],size:[.015,.005],color:["#d8bcff","#a9bddf"],opacity:[.45,0]}),$=Ko({xr:aa,lights:t,camera:l,background:"#0c0818",dpr:1.5,effects:r,quality:d,antialias:!0,a11y:ia,label:"A 3D concert stage lit by your own light score",onCreated:k,children:{default:[_,G,N,O,U,se]}}),te=Ht(()=>f.get(),()=>{const P=document.createTextNode("The stage could not be opened. Turn on graphics acceleration in your browser and try again."),B=document.createElement("p");return B.className="desk-scene-failure",B.setAttribute("role","status"),B.appendChild(P),pe(B)}),Y=document.createElement("div");return Y.className="desk-stage-world _c-Stage-1466ca",Y.appendChild($),Y.appendChild(te),w(()=>{m.set(Vo.get())}),w(()=>{p.set(Uo.get())}),w(()=>{o.setLook(z(e),m.get())}),w(()=>{i.value=Number(z(s))||0}),On(()=>{C=Rn(P=>{document.hidden||(A(),o.tick(Math.min(P,.08)))}),S=setTimeout(()=>{u||f.set(!0)},1e4)}),qn(()=>{clearTimeout(S),C?.(),x?.(),o.dispose(),c.dispose?.()}),Y},"Stage")}const Ga=120,oe=60/Ga,M=32,ee=[{id:"fan",name:"Fan",short:"Fan",color:"#aa84ff"},{id:"cross",name:"Crosslights",short:"Cross",color:"#93caff"},{id:"wash",name:"Wash",short:"Wash",color:"#58d9cc"},{id:"spot",name:"Centre spot",short:"Spot",color:"#ffc486"}],Oa={fan:[[0,"#844efe",.64,-11,0],[4,"#ad79ff",.97,32,1.5],[8,"#ff8263",.9,-26,1],[12,"#ef79ce",.98,39,2],[16,"#5069d5",.2,-18,1.5],[20,"#45d9cb",.82,22,2.5],[24,"#9872ff",1,45,.5],[28,"#ffb978",.96,-15,1.5],[30.5,"#a189fa",.36,12,1.5]],cross:[[0,"#6655d4",.48,-23,0],[3,"#678dff",.85,26,1.5],[8,"#ffb882",1,-34,.75],[13,"#b29cff",.82,42,1.5],[16,"#2ba9b5",.14,8,1],[21,"#a0e9f0",.8,-30,2],[24,"#e8bcff",.95,36,1],[30,"#a49aef",.32,-10,2]],wash:[[0,"#403cbb",.48,2,0],[4,"#6351df",.74,-18,2],[10,"#9a4177",.8,25,2.5],[16,"#248e94",.55,-28,1.5],[20,"#326caf",.68,12,2],[24,"#8a64da",.86,27,1.5],[30,"#433c8d",.42,-4,2]],spot:[[0,"#ffe0c8",.56,0,0],[4,"#ffd29f",.88,-12,1],[8,"#ffe8bd",.93,21,1],[14,"#dca4eb",.7,-37,1],[16,"#aff8f3",.79,2,2],[23,"#d9faff",.96,16,1],[26,"#ffd9a4",1,-21,1],[30,"#f4bf98",.24,0,2]]};function Kt(){return ee.flatMap(({id:e})=>Oa[e].map(([s,a,t,o,i],c)=>({id:e+"-"+(c+1),track:e,time:s,color:a,intensity:t,angle:o,fade:i}))).sort((e,s)=>e.time-s.time)}function Ue(e,s,a,t){const o=e==null||e===""?NaN:Number(e);return Number.isFinite(o)?Math.min(a,Math.max(s,o)):t}function Ra(e,s){return typeof e!="string"?s:/^#[0-9a-f]{6}$/i.test(e)?e.toLowerCase():/^#[0-9a-f]{3}$/i.test(e)?"#"+e.slice(1).toLowerCase().split("").map(a=>a+a).join(""):s}function qa(e){if(!Array.isArray(e))return[];const s=[],a=new Set;for(const t of e){const o=ee.find(i=>i.id===t?.track);!o||typeof t.id!="string"||!t.id.trim()||a.has(t.id)||(a.add(t.id),s.push({id:t.id,track:o.id,time:Ue(t.time,0,M,0),color:Ra(t.color,o.color),intensity:Ue(t.intensity,0,1,1),angle:Ue(t.angle,-60,60,0),fade:Ue(t.fade,0,M,0)}))}return s.sort((t,o)=>t.time-o.time)}function Wa(e,s,a){if(e===s)return e;let t="#";for(const o of[1,3,5]){const i=parseInt(e.slice(o,o+2),16),c=parseInt(s.slice(o,o+2),16),l=Math.round(i+(c-i)*a);t+=l.toString(16).padStart(2,"0")}return t}function Pn(e,s,a){const t=s.fade>0?Math.min(1,Math.max(0,(a-s.time)/s.fade)):1;if(t===0)return e;if(t===1)return{color:s.color,intensity:s.intensity,angle:s.angle};const o=t*t*(3-2*t);return{color:Wa(e.color,s.color,o),intensity:e.intensity+(s.intensity-e.intensity)*o,angle:e.angle+(s.angle-e.angle)*o}}function Ha(e,s){const a=Ue(s,0,M,0);return ee.map(t=>{const o=e.filter(l=>l.track===t.id&&l.time<=a).sort((l,r)=>l.time-r.time);if(!o.length)return{color:t.color,intensity:0,angle:0};const i=o[0];let c={color:i.color,intensity:0,angle:i.angle};for(let l=0;l<o.length-1;l++)c=Pn(c,o[l],o[l+1].time);return Pn(c,o[o.length-1],a)})}const Kn="clarity.light-desk.show.1",Ka=[{name:"Violet",hex:"#9c68ff"},{name:"Lilac",hex:"#d0b3ff"},{name:"Turquoise",hex:"#52e5d6"},{name:"Amber",hex:"#ffb76f"},{name:"Rose",hex:"#fc739d"}],Va=Array.from({length:M/4+1},(e,s)=>s*4),Dn=["fan","crosslight","wash","spot"],wt=e=>Math.max(0,Math.min(M,Number(e)||0)),Ua=e=>Math.round(wt(e)*4)/4,yt=e=>Number(e.toFixed(2)).toLocaleString("en-GB");function Xa(e){const s=Math.round(wt(e)*100);return"00:"+String(Math.floor(s/100)).padStart(2,"0")+"."+String(s%100).padStart(2,"0")}function $a(){try{const e=JSON.parse(localStorage.getItem(Kn));if(e?.version===1&&Array.isArray(e.cues))return qa(e.cues)}catch{}return Kt()}function Ya(e){try{return localStorage.setItem(Kn,JSON.stringify({version:1,cues:e})),!0}catch{return!1}}function jn(e,s){const a=s.filter(t=>t.track===e.track&&t.time>e.time).sort((t,o)=>t.time-o.time)[0];return wt(Math.min(e.time+e.fade,a?a.time-.01:M))}function Fn(e,s,a,t){const o=new Set(e.filter(c=>c.track===s&&c.id!==t).map(c=>c.time)),i=Math.min(M-.25,Ua(a));for(let c=0;c<M;c+=.25)for(const l of[i+c,i-c])if(l>=0&&l<M&&!o.has(l))return l;return null}function Za(e,s){const a=e.filter(t=>t.track===s).sort((t,o)=>t.time-o.time);return a.map((t,o)=>{const i=(a[o+1]?.time??M)-t.time,c=Math.min(100,100*t.fade/Math.max(.01,i)),l=20-16*t.intensity;return{...t,length:i,profile:"M 0 22 L "+c.toFixed(2)+" "+l+" H 100 V 24 H 0 Z"}})}function Bn(e,s){return[...e].filter(a=>a.track===ee[0].id&&a.time<=s).sort((a,t)=>t.time-a.time)[0]||e[0]}function Ja({track:e,icon:s,cues:a,selected:t,active:o,pickTrack:i,markerDown:c,choose:l,scrubDown:r,children:d}={}){return Xt(()=>{const h=fe(()=>Za(z(a),z(e).id)),m=document.createElement("i");w(()=>me(m,"ld-icon "+z(s)));const v=q(()=>z(e).name),b=document.createElement("span");b.appendChild(v);const p=document.createElement("button");p.className="ld-lane-name",p.addEventListener("click",x=>{z(i)(z(e).id)}),w(()=>{j(p,"aria-pressed",z(o)===z(e).id?"true":"false")}),w(()=>{j(p,"title","Pick the "+z(e).name+" channel")}),p.appendChild(m),p.appendChild(b);const f=gt(()=>h.get(),x=>x?.id,(x,S)=>{const T=document.createElementNS("http://www.w3.org/2000/svg","path");w(()=>{j(T,"d",x.get().profile)});const A=document.createElementNS("http://www.w3.org/2000/svg","svg");A.setAttribute("viewBox","0 0 100 24"),A.setAttribute("preserveAspectRatio","none"),A.setAttribute("aria-hidden","true"),A.appendChild(T);const k=document.createElement("i");k.className="ld-diamond";const _=q(()=>yt(x.get().time)),G=document.createElement("span");G.className="ld-clip-time",G.appendChild(_);const N=document.createElement("button");return w(()=>me(N,"ld-clip"+(x.get().id===z(t)?" chosen":""))),w(()=>{j(N,"data-cue",x.get().id)}),w(()=>{j(N,"data-time",x.get().time)}),N.setAttribute("type","button"),w(()=>ue(N,"--left:"+x.get().time/M*100+"%;--width:"+x.get().length/M*100+"%;--cue:"+x.get().color)),w(()=>{j(N,"aria-label",z(e).name+", "+yt(x.get().time)+" seconds")}),w(()=>{j(N,"aria-pressed",x.get().id===z(t)?"true":"false")}),N.addEventListener("pointerdown",O=>{O.stopPropagation(),z(c)(O,x.get().id)}),N.addEventListener("click",O=>{z(l)(x.get().id,O)}),N.appendChild(A),N.appendChild(k),N.appendChild(G),pe(N)},h),u=document.createElement("div");u.className="ld-track-bed",w(()=>{j(u,"data-track",z(e).id)}),u.addEventListener("pointerdown",x=>{z(r)(x,z(e).id)}),u.appendChild(f);const C=document.createElement("div");return w(()=>me(C,"ld-lane"+(z(o)===z(e).id?" current":""))),w(()=>ue(C,"--channel:"+z(e).color)),C.appendChild(p),C.appendChild(u),C},"Lane")}const Xe=24e3,In=4*oe,Qa=[{bass:"D2",pad:["F3","A3","C4","E4"],melody:["A4","C5","E5","F5"]},{bass:"Bb1",pad:["F3","A3","D4","F4"],melody:["A4","D5","F5","C5"]},{bass:"F2",pad:["A3","C4","F4","G4"],melody:["C5","G5","F5","A5"]},{bass:"C2",pad:["G3","A3","C4","E4"],melody:["G4","A4","E5","C5"]},{bass:"G1",pad:["F3","Bb3","D4","A4"],melody:["Bb4","D5","A5","F5"]},{bass:"Bb1",pad:["G3","Bb3","D4","F4"],melody:["G4","Bb4","D5","F5"]},{bass:"D2",pad:["F3","A3","D4","E4"],melody:["A4","D5","E5","A5"]},{bass:"A1",pad:["G3","A3","C4","E4"],melody:["A4","C5","E5","G5"]}],ei={layers:[{freq:[118,43],time:.25,attack:.002,release:.235,volume:.67},{freq:[950,71],time:.035,attack:.001,release:.034,volume:.19}]},ti={layers:[{wave:"noise",highpass:1150,filter:[6900,1700],seed:483,time:.125,attack:.002,release:.12,volume:.32},{wave:"noise",highpass:1700,filter:4200,seed:23,at:.016,time:.086,attack:.002,release:.082,volume:.19},{freq:[193,151],time:.11,attack:.002,release:.102,volume:.15}]},Gn={wave:"noise",highpass:4600,filter:[9e3,5200],seed:143,time:.084,attack:.002,release:.08,volume:.38};function ni(e){return{layers:[{wave:"triangle",freq:e,time:3.98,attack:.34,release:.88,volume:.17,vibrato:[.035,.81]},{freq:e*1.0029,time:3.98,attack:.57,release:.85,volume:.075},{freq:e*2.001,time:3.77,attack:.72,release:1.24,volume:.037}]}}function oi(e){return{layers:[{freq:e,time:.3,attack:.009,release:.19,volume:.45},{wave:"saw",freq:e,filter:[495,110],time:.27,attack:.008,release:.23,volume:.21}]}}function ai(e){return{layers:[{wave:"triangle",freq:e,time:.29,attack:.004,release:.272,volume:.29},{freq:e*2.007,time:.115,attack:.002,release:.112,volume:.13},{freq:e*4.012,time:.049,attack:.001,release:.047,volume:.044}]}}let Wt=null;function Vn(){if(Wt)return Wt;const e=new Float32Array(Xe*M),s=new Map;function a(o,i,c,l){let r=s.get(i);r||(r=la(c,Xe),s.set(i,r));const d=Math.round(o*Xe),h=Math.min(r.length,e.length-d);for(let m=0;m<h;m++)e[d+m]+=r[m]*l}for(let o=0;o<M/In;o++){const i=Qa[Math.floor(o/2)],c=o*In,l=Ot(i.bass),r=o===8||o===9,d=o===15;o%2===0&&i.pad.forEach((b,p)=>a(c+.025*p,"pad-"+b,ni(Ot(b)),r?.78:.59));const h=r?o===8?[0]:[]:d?[0]:o<2?[0,2]:[0,1,2,3];for(const b of h)a(c+b*oe,"kick",ei,b===0?.91:.76);if(o>=2&&!r&&!d){for(const b of[1,3])a(c+b*oe+.009,"snare",ti,.86);for(const b of[.5,1.5,2.5,3.5])a(c+b*oe,"hat",Gn,.54);o%4===3&&a(c+3.75*oe,"hat",Gn,.36)}const m=r||d?[0]:o<2?[0,2.5]:[0,1.5,2.5,3.5];for(const b of m){const p=b===3.5?l*1.5:l;a(c+b*oe+.055,"bass-"+p,oi(p),b===0?.67:.51)}(r||d?[0,2.5]:o%2===0?[.5,1.5,2.75,3.5]:[0,1.75,2.5]).forEach((b,p)=>{const f=i.melody[(p+o%2)%4],u=c+b*oe,C=ai(Ot(f)),x=r?.36:o>=12?.83:.63;a(u,"pluck-"+f,C,x),a(u+.75*oe,"pluck-"+f,C,x*.27),a(u+1.5*oe,"pluck-"+f,C,x*.09)})}const t=Math.round(Xe*.38);for(let o=0;o<e.length;o++){const i=Math.min(1,(e.length-1-o)/t);e[o]=Math.tanh(e[o]*1.25)*.87*i}return Wt=e,e}function ii(e=128){const s=Vn(),a=Math.max(1,Math.min(4096,Math.round(e)||1)),t=Array.from({length:a},(i,c)=>{const l=Math.floor(c*s.length/a),r=Math.floor((c+1)*s.length/a);let d=0,h=0;for(let m=l;m<r;m++)d+=s[m]*s[m],h=Math.max(h,Math.abs(s[m]));return .75*Math.sqrt(d/(r-l))+.25*h}),o=Math.max(...t)||1;return t.map(i=>i/o)}function si(e=sa){const s=e.bus("light-desk");let a=null,t=null,o=0,i=!1,c=!1,l=0,r=0;const d=()=>performance.now()/1e3;function h(){if(c||!i||e.state!=="running")return;a||(a=e.sound(Vn(),{name:"light-desk-score",bus:s.name,sampleRate:Xe,gap:0,voices:1}));const m=Math.max(0,l+d()-r);if(m>=M)return;const v=e.context.currentTime;t?.playing&&Math.abs(o+v-m)<.1||(t?.stop(.015),t=a.play({offset:m,fadeIn:.018,keep:!0}),o=m-e.context.currentTime)}return{sync(m,v,b){if(c)return;l=Number(m)||0,r=d();const p=!!(v&&!b&&l<M);s.muted!==!!b&&(s.muted=!!b),p&&!i&&e.unlock().then(h),i=p,p?h():t&&(t.stop(.025),t=null)},dispose(){c=!0,t?.stop(.025),t=null}}}function vi({children:e}={}){return Xt(()=>{const s=$a(),a=Bn(s,6),t=Kt(),o=si(),i=W(s),c=W(a?.id||""),l=W(a?.track||ee[0].id),r=W(6),d=W(!1),h=W(!0),m=W(!0),v=W(!1),b=W(!1),p=W(!1),f=fe(()=>i.get().length!==t.length||i.get().some((n,y)=>{const g=t[y];return!g||["id","track","time","color","intensity","angle","fade"].some(E=>n[E]!==g[E])})),u=fe(()=>i.get().find(n=>n.id===c.get())),C=fe(()=>ee.find(n=>n.id===l.get())||ee[0]),x=fe(()=>Ha(i.get(),r.get())),S=ii(256).map((n,y)=>"M"+(y+.5)+" "+(10-n*9).toFixed(1)+"v"+(n*18).toFixed(1)).join(" "),T=[],A=[];let k=null,_="",G=0,N=0,O=null,U=null,se=!1;function $(){se&&(m.set(Ya(i.get())),se=!m.get())}function te(){se=!0,clearTimeout(U),U=setTimeout($,100)}function Y(){return{cues:i.get(),selected:c.get(),channel:l.get(),time:r.get()}}function P(n){n&&_===n||(T.push(Y()),T.length>60&&T.shift(),A.length=0,v.set(!0),b.set(!1),_=n||"")}function B(n){d.set(!1),i.set(n.cues),c.set(n.selected),l.set(n.channel),I(n.time),_="",v.set(T.length>0),b.set(A.length>0),te()}function Te(){T.length&&(A.push(Y()),B(T.pop()))}function Yt(){A.length&&(T.push(Y()),B(A.pop()))}function Un(){if(!f.get())return;P(""),i.set(Kt());const n=Bn(i.get(),6);l.set(n.track),c.set(n.id),d.set(!1),I(6),te()}function Ye(){o.sync(r.get(),d.get(),Zo.get())}function Xn(){if(!d.get())return;let n=G+(performance.now()-N)/1e3;if(n>=M){if(!h.get()){d.set(!1),I(M);return}I(n%M);return}r.set(n),Ye()}function Zt(){document.hidden&&d.get()&&(d.set(!1),I(r.get()))}function Jt(n){p.set(n),queueMicrotask(()=>document.querySelector(n?".ld-live-view .ld-focus":".ld-stage-box .ld-focus")?.focus())}function $n(n){const y=i.get().filter(E=>E.track===n).sort((E,H)=>E.time-H.time),g=y.filter(E=>E.time<=r.get()).at(-1)||y[0];g?Se(g.id):(l.set(n),c.set(""))}function Yn(n,y){if(n.button!==0)return;n.preventDefault();const g=i.get().find(H=>H.id===y);if(!g)return;n.currentTarget.focus({preventScroll:!0}),Se(y);const E=n.currentTarget.parentElement.getBoundingClientRect();k={kind:"cue",id:y,pointer:n.pointerId,x:n.clientX,start:g.time,width:E.width},n.currentTarget.setPointerCapture(n.pointerId)}function Ct(n,y){if(n.button!==0)return;y&&y!==l.get()&&(l.set(y),c.set("")),n.preventDefault(),d.set(!1),_="";const g=n.currentTarget.getBoundingClientRect();k={kind:"scrub",pointer:n.pointerId,x:g.left,width:g.width},n.currentTarget.setPointerCapture(n.pointerId),kt(n)}function kt(n){if(!k||n.pointerId!==k.pointer)return;const y=(n.clientX-k.x)*M/Math.max(1,k.width);if(k.kind==="scrub"){I(y);return}Math.abs(n.clientX-k.x)<3||le("time",k.start+y)}function Ze(n){k?.pointer===n.pointerId&&(k=null,_="")}function Zn(n,y){y.detail===0&&Se(n)}function Qt(n){if(!(Jo.peek()||n.altKey)){if(n.key==="Escape"&&p.get()){Jt(!1);return}if(!n.target.closest?.("input,select,textarea,[contenteditable=true]")){if((n.ctrlKey||n.metaKey)&&n.key.toLowerCase()==="z"){n.preventDefault(),n.shiftKey?Yt():Te();return}if(!(n.ctrlKey||n.metaKey)){if(n.code==="Space"&&(n.target.tagName!=="BUTTON"||n.target.matches(".ld-clip"))&&(n.preventDefault(),n.repeat||Je()),n.key==="End"&&n.target.matches(".ld-scale")){n.preventDefault(),d.set(!1),I(M);return}n.key==="Home"&&(n.preventDefault(),I(0)),(n.key==="ArrowLeft"||n.key==="ArrowRight")&&(n.preventDefault(),d.set(!1),I(r.get()+(n.key==="ArrowLeft"?-1:1)*(n.shiftKey?1:.25))),(n.key==="Delete"||n.key==="Backspace")&&n.target.matches(".ld-clip")&&(n.preventDefault(),_t())}}}}function I(n){r.set(wt(n)),G=r.get(),N=performance.now(),Ye()}function Je(){if(d.get()){d.set(!1),I(r.get());return}r.get()>=M&&I(0),localStorage.getItem("clarity-sound")===null&&Yo(!0),d.set(!0),I(r.get())}function Se(n){const y=i.get().find(g=>g.id===n);y&&(c.set(n),l.set(y.track),_="",d.set(!1),I(jn(y,i.get())))}function le(n,y){if(!u.get())return;const g={...u.get()};if(n==="color"){if(!/^#[0-9a-f]{6}$/i.test(y))return;g.color=y.toLowerCase()}else{if(y===""||!Number.isFinite(Number(y)))return;const E=Number(y);if(n==="time")g.time=Fn(i.get(),g.track,E,g.id);else if(n==="intensity")g.intensity=Math.max(0,Math.min(1,E));else if(n==="angle")g.angle=Math.max(-60,Math.min(60,E));else if(n==="fade")g.fade=Math.max(0,Math.min(4,E));else return}g[n]==null||g[n]===u.get()[n]||(P(g.id+n),i.set(i.get().map(E=>E.id===g.id?g:E)),d.set(!1),I(jn(g,i.get())),te())}function Et(){const n=Fn(i.get(),l.get(),r.get());if(n==null)return;const y=x.get()[ee.findIndex(E=>E.id===l.get())],g={id:crypto.randomUUID(),track:l.get(),time:n,color:y.intensity>0?y.color:C.get().color,intensity:y.intensity||.8,angle:y.angle,fade:.5};P(""),i.set([...i.get(),g]),Se(g.id),te()}function _t(){if(!u.get())return;P("");const n=i.get().filter(g=>g.id!==c.get()),y=n.filter(g=>g.track===l.get()).sort((g,E)=>Math.abs(g.time-r.get())-Math.abs(E.time-r.get()))[0];i.set(n),c.set(y?.id||""),d.set(!1),I(r.get()),te()}const en=document.createElement("i");en.className="ld-icon mixer";const Jn=document.createTextNode("Light Desk"),tn=document.createElement("h1");tn.appendChild(Jn);const Qe=document.createElement("div");Qe.className="ld-title",Qe.appendChild(en),Qe.appendChild(tn);const nn=document.createElement("span");nn.className="ld-save-dot";const Qn=q(()=>m.get()?"Kept on this device":"Could not be saved"),on=document.createElement("span");on.appendChild(Qn);const eo=document.createElement("i"),to=document.createTextNode("120 BPM"),an=document.createElement("span");an.appendChild(to);const no=document.createTextNode("4/4"),At=document.createElement("span");At.className="ld-time-sign",At.appendChild(no);const he=document.createElement("div");he.className="ld-project",he.appendChild(nn),he.appendChild(on),he.appendChild(eo),he.appendChild(an),he.appendChild(At);const et=document.createElement("header");et.className="ld-heading",et.appendChild(Qe),et.appendChild(he);const oo=Ia({look:x,playhead:r}),ao=document.createElement("i"),io=document.createTextNode("Stage camera"),tt=document.createElement("div");tt.className="ld-camera",tt.appendChild(ao),tt.appendChild(io);const sn=document.createElement("i");w(()=>me(sn,"ld-icon "+(p.get()?"close":"expand-stage")));const _e=document.createElement("button");_e.className="ld-focus",w(()=>{j(_e,"aria-label",p.get()?"Back to the desk":"Enlarge the stage")}),w(()=>{j(_e,"title",p.get()?"Back to the desk":"Enlarge the stage")}),_e.addEventListener("click",n=>{Jt(!p.get())}),_e.appendChild(sn);const so=document.createTextNode("ELECTRONIC LIVE SET"),ln=document.createElement("span");ln.appendChild(so);const lo=document.createTextNode("Ultraviolet"),cn=document.createElement("h2");cn.appendChild(lo);const nt=document.createElement("div");nt.className="ld-caption",nt.appendChild(ln),nt.appendChild(cn);const co=Ht(()=>p.get(),()=>{const n=document.createElement("i");w(()=>me(n,"ld-icon "+(d.get()?"pause":"play")));const y=q(()=>d.get()?"Pause":"Play"),g=document.createElement("button");return g.className="ld-focus-play",g.addEventListener("click",E=>{Je()}),g.appendChild(n),g.appendChild(y),pe(g)}),ge=document.createElement("div");ge.className="ld-stage-box",ge.appendChild(oo),ge.appendChild(tt),ge.appendChild(_e),ge.appendChild(nt),ge.appendChild(co);const ro=document.createTextNode("Light settings"),rn=document.createElement("h2");rn.appendChild(ro);const dn=document.createElement("header");dn.appendChild(rn);const po=Ht(()=>u.get(),()=>{const n=document.createElement("i");w(()=>me(n,"ld-icon "+Dn[ee.findIndex(L=>L.id===l.get())]));const y=q(()=>C.get().name),g=document.createElement("strong");g.appendChild(y);const E=q(()=>yt(u.get().time)),H=document.createTextNode(" s"),ce=document.createElement("span");ce.appendChild(E),ce.appendChild(H);const Ce=document.createElement("div");Ce.className="ld-selection",w(()=>ue(Ce,"--channel:"+C.get().color)),Ce.appendChild(n),Ce.appendChild(g),Ce.appendChild(ce);const Ao=document.createTextNode("Colour"),St=document.createElement("label");St.setAttribute("for","ld-color"),St.appendChild(Ao);const Ne=document.createElement("input");Ne.setAttribute("id","ld-color"),Ne.setAttribute("type","color"),w(()=>{qe(Ne,"value",u.get().color)}),Ne.addEventListener("input",L=>{le("color",L.target.value)}),Ne.addEventListener("change",L=>{_=""});const Mo=q(()=>u.get().color.toUpperCase()),Ln=document.createElement("span");Ln.appendChild(Mo);const Oe=document.createElement("div");Oe.className="ld-color-row",Oe.appendChild(St),Oe.appendChild(Ne),Oe.appendChild(Ln);const No=gt(()=>Ka,L=>L?.hex,(L,li)=>{const Le=document.createElement("button");return w(()=>ue(Le,"--swatch:"+L.get().hex)),w(()=>{j(Le,"title",L.get().name)}),w(()=>{j(Le,"aria-label",L.get().name)}),w(()=>{j(Le,"aria-pressed",u.get().color.toLowerCase()===L.get().hex?"true":"false")}),Le.addEventListener("click",ci=>{le("color",L.get().hex),_=""}),pe(Le)}),Pt=document.createElement("div");Pt.className="ld-swatches",Pt.appendChild(No);const Lo=document.createTextNode("Brightness "),zo=q(()=>Math.round(u.get().intensity*100)),To=document.createTextNode("%"),Dt=document.createElement("b");Dt.appendChild(zo),Dt.appendChild(To);const jt=document.createElement("span");jt.appendChild(Lo),jt.appendChild(Dt);const Z=document.createElement("input");Z.setAttribute("aria-label","Brightness"),Z.setAttribute("type","range"),Z.setAttribute("min","0"),Z.setAttribute("max","100"),Z.setAttribute("step","1"),w(()=>{qe(Z,"value",Math.round(u.get().intensity*100))}),w(()=>ue(Z,"--fill:"+u.get().intensity*100+"%")),Z.addEventListener("input",L=>{le("intensity",Number(L.target.value)/100)}),Z.addEventListener("change",L=>{_=""});const dt=document.createElement("label");dt.className="ld-fader",dt.appendChild(jt),dt.appendChild(Z);const So=document.createTextNode("Beam angle "),Po=q(()=>u.get().angle),Do=document.createTextNode("°"),Ft=document.createElement("b");Ft.appendChild(Po),Ft.appendChild(Do);const Bt=document.createElement("span");Bt.appendChild(So),Bt.appendChild(Ft);const J=document.createElement("input");J.setAttribute("aria-label","Beam angle"),J.setAttribute("type","range"),J.setAttribute("min","-60"),J.setAttribute("max","60"),J.setAttribute("step","1"),w(()=>{qe(J,"value",u.get().angle)}),w(()=>ue(J,"--fill:"+(u.get().angle+60)/120*100+"%")),J.addEventListener("input",L=>{le("angle",L.target.value)}),J.addEventListener("change",L=>{_=""});const pt=document.createElement("label");pt.className="ld-fader",pt.appendChild(Bt),pt.appendChild(J);const jo=document.createTextNode("Start (s)"),re=document.createElement("input");re.setAttribute("aria-label","Start, in seconds"),re.setAttribute("type","number"),re.setAttribute("min","0"),j(re,"max",M-.25),re.setAttribute("step",".25"),w(()=>{qe(re,"value",u.get().time)}),re.addEventListener("change",L=>{le("time",L.target.value),L.target.value=u.get().time,_=""});const It=document.createElement("label");It.appendChild(jo),It.appendChild(re);const Fo=document.createTextNode("Fade (s)"),de=document.createElement("input");de.setAttribute("aria-label","Fade time"),de.setAttribute("type","number"),de.setAttribute("min","0"),de.setAttribute("max","4"),de.setAttribute("step",".25"),w(()=>{qe(de,"value",u.get().fade)}),de.addEventListener("change",L=>{le("fade",L.target.value),L.target.value=u.get().fade,_=""});const Gt=document.createElement("label");Gt.appendChild(Fo),Gt.appendChild(de);const ut=document.createElement("div");ut.className="ld-numbers",ut.appendChild(It),ut.appendChild(Gt);const zn=document.createElement("i");zn.className="ld-icon trash";const Bo=document.createTextNode("Delete the cue"),Re=document.createElement("button");return Re.className="ld-delete",Re.addEventListener("click",L=>{_t()}),Re.appendChild(zn),Re.appendChild(Bo),pe(Ce,Oe,Pt,dt,pt,ut,Re)},()=>{const n=document.createTextNode("Pick a light cue for "),y=q(()=>C.get().name),g=document.createTextNode(", or add one at the playhead."),E=document.createElement("p");E.className="ld-empty",E.appendChild(n),E.appendChild(y),E.appendChild(g);const H=document.createTextNode("+ Add a cue"),ce=document.createElement("button");return ce.className="ld-add",ce.addEventListener("click",Ce=>{Et()}),ce.appendChild(H),pe(E,ce)}),Pe=document.createElement("aside");Pe.className="ld-inspector",Pe.setAttribute("aria-label","Light settings"),Pe.appendChild(dn),Pe.appendChild(po);const pn=document.createElement("i");pn.className="ld-icon rewind";const Ae=document.createElement("button");Ae.className="ld-rewind",Ae.setAttribute("title","Back to the start (Home)"),Ae.setAttribute("aria-label","Back to the start"),Ae.addEventListener("click",n=>{I(0)}),Ae.appendChild(pn);const un=document.createElement("i");w(()=>me(un,"ld-icon "+(d.get()?"pause":"play")));const uo=q(()=>d.get()?"Pause":"Play"),fn=document.createElement("span");fn.appendChild(uo);const De=document.createElement("button");De.className="ld-play",De.addEventListener("click",n=>{Je()}),De.appendChild(un),De.appendChild(fn);const mn=document.createElement("i");mn.className="ld-icon repeat";const ve=document.createElement("button");ve.className="ld-repeat",ve.setAttribute("title","Loop"),ve.setAttribute("aria-label","Loop"),w(()=>{j(ve,"aria-pressed",h.get()?"true":"false")}),ve.addEventListener("click",n=>{h.set(!h.get())}),ve.appendChild(mn);const je=document.createElement("div");je.className="ld-controls",je.appendChild(Ae),je.appendChild(De),je.appendChild(ve);const fo=q(()=>Xa(r.get())),hn=document.createElement("output");hn.appendChild(fo);const mo=document.createTextNode("/ 00:32"),gn=document.createElement("small");gn.appendChild(mo);const ot=document.createElement("div");ot.className="ld-clock",ot.appendChild(hn),ot.appendChild(gn);const vn=document.createElement("i");vn.className="ld-icon undo";const be=document.createElement("button");w(()=>{v.get()?be.removeAttribute("disabled"):be.setAttribute("disabled","")}),be.setAttribute("title","Undo"),be.setAttribute("aria-label","Undo"),be.addEventListener("click",n=>{Te()}),be.appendChild(vn);const bn=document.createElement("i");bn.className="ld-icon redo";const xe=document.createElement("button");w(()=>{b.get()?xe.removeAttribute("disabled"):xe.setAttribute("disabled","")}),xe.setAttribute("title","Redo"),xe.setAttribute("aria-label","Redo"),xe.addEventListener("click",n=>{Yt()}),xe.appendChild(bn);const at=document.createElement("div");at.className="ld-history",at.appendChild(be),at.appendChild(xe);const Fe=document.createElement("div");Fe.className="ld-transport",Fe.appendChild(je),Fe.appendChild(ot),Fe.appendChild(at);const ho=document.createTextNode("Timeline"),xn=document.createElement("h2");xn.appendChild(ho);const go=document.createTextNode("4 channels"),yn=document.createElement("span");yn.appendChild(go);const Mt=document.createElement("div");Mt.appendChild(xn),Mt.appendChild(yn);const wn=document.createElement("i");wn.className="ld-icon repeat";const vo=document.createTextNode("Load the original set"),Cn=document.createElement("span");Cn.appendChild(vo);const ne=document.createElement("button");ne.className="ld-reset",ne.setAttribute("title","Load the original set"),ne.setAttribute("aria-label","Load the original set"),w(()=>{f.get()?ne.removeAttribute("disabled"):ne.setAttribute("disabled","")}),ne.addEventListener("click",n=>{Un()}),ne.appendChild(wn),ne.appendChild(Cn);const kn=document.createElement("i");kn.className="ld-icon plus";const bo=document.createTextNode("Add a cue"),Be=document.createElement("button");Be.className="ld-add",Be.addEventListener("click",n=>{Et()}),Be.appendChild(kn),Be.appendChild(bo);const it=document.createElement("div");it.className="ld-timeline-actions",it.appendChild(ne),it.appendChild(Be);const st=document.createElement("div");st.className="ld-timeline-header",st.appendChild(Mt),st.appendChild(it);const xo=document.createTextNode("LIGHT GROUP"),Nt=document.createElement("span");Nt.className="ld-track-legend",Nt.appendChild(xo);const yo=gt(()=>Va,null,(n,y)=>{const g=q(()=>String(n.get()).padStart(2,"0")),E=document.createTextNode("s"),H=document.createElement("span");return w(()=>ue(H,"--tick:"+n.get()/M*100+"%")),H.appendChild(g),H.appendChild(E),pe(H)}),X=document.createElement("div");X.className="ld-scale",X.addEventListener("pointerdown",n=>{Ct(n,"")}),X.setAttribute("role","slider"),X.setAttribute("aria-label","Playhead"),w(()=>{j(X,"aria-valuetext",yt(r.get())+" seconds")}),X.setAttribute("aria-valuemin","0"),j(X,"aria-valuemax",M),w(()=>{j(X,"aria-valuenow",Number(r.get().toFixed(2)))}),X.setAttribute("tabindex","0"),X.appendChild(yo);const lt=document.createElement("div");lt.className="ld-ruler",lt.appendChild(Nt),lt.appendChild(X);const wo=gt(()=>ee,n=>n?.id,(n,y)=>{const g=Ja({track:n,icon:fe(()=>Dn[y.get()]),cues:i,selected:c,active:l,pickTrack:$n,markerDown:Yn,choose:Zn,scrubDown:Ct});return pe(g)}),En=document.createElement("i");En.className="ld-icon wave";const Co=document.createTextNode("Ultraviolet"),Lt=document.createElement("span");Lt.appendChild(En),Lt.appendChild(Co);const _n=document.createElementNS("http://www.w3.org/2000/svg","path");j(_n,"d",S);const Ie=document.createElementNS("http://www.w3.org/2000/svg","svg");Ie.setAttribute("aria-label","Ultraviolet, its waveform"),Ie.setAttribute("viewBox","0 0 256 20"),Ie.setAttribute("preserveAspectRatio","none"),Ie.appendChild(_n);const zt=document.createElement("div");zt.addEventListener("pointerdown",n=>{Ct(n,"")}),zt.appendChild(Ie);const ct=document.createElement("div");ct.className="ld-audio-row",ct.appendChild(Lt),ct.appendChild(zt);const An=document.createElement("i");w(()=>ue(An,"left:"+r.get()/M*100+"%"));const rt=document.createElement("div");rt.className="ld-needle-rail",rt.setAttribute("aria-hidden","true"),rt.appendChild(An);const Me=document.createElement("div");Me.className="ld-grid",Me.appendChild(lt),Me.appendChild(wo),Me.appendChild(ct),Me.appendChild(rt);const Mn=document.createElement("i");Mn.className="ld-icon move";const ko=document.createTextNode("Drag a cue to change its time. "),Eo=document.createTextNode("Space"),Nn=document.createElement("kbd");Nn.appendChild(Eo);const _o=document.createTextNode(" Play / pause"),Tt=document.createElement("span");Tt.appendChild(Nn),Tt.appendChild(_o);const Ge=document.createElement("p");Ge.className="ld-help",Ge.appendChild(Mn),Ge.appendChild(ko),Ge.appendChild(Tt);const ye=document.createElement("section");ye.className="ld-sequencer",ye.setAttribute("aria-label","Timeline"),ye.appendChild(Fe),ye.appendChild(st),ye.appendChild(Me),ye.appendChild(Ge);const we=document.createElement("article");return w(()=>me(we,"ld-desk"+(p.get()?" ld-live-view":""))),we.appendChild(et),we.appendChild(ge),we.appendChild(Pe),we.appendChild(ye),On(()=>{O=Rn(Xn),window.addEventListener("pointermove",kt),window.addEventListener("pointerup",Ze),window.addEventListener("pointercancel",Ze),window.addEventListener("keydown",Qt),window.addEventListener("clarity-sound",Ye),window.addEventListener("pagehide",$),document.addEventListener("visibilitychange",Zt)}),qn(()=>{O?.(),clearTimeout(U),$(),o.dispose(),window.removeEventListener("pointermove",kt),window.removeEventListener("pointerup",Ze),window.removeEventListener("pointercancel",Ze),window.removeEventListener("keydown",Qt),window.removeEventListener("clarity-sound",Ye),window.removeEventListener("pagehide",$),document.removeEventListener("visibilitychange",Zt)}),we.__clarity_ai__={component:"Experience",readable:{time:()=>{const n=Q(r.get());return R({type:"read",component:"Experience",field:"time",value:n}),n},playing:()=>{const n=Q(d.get());return R({type:"read",component:"Experience",field:"playing",value:n}),n},channel:()=>{const n=Q(l.get());return R({type:"read",component:"Experience",field:"channel",value:n}),n},cues:()=>{const n=Q(i.get());return R({type:"read",component:"Experience",field:"cues",value:n}),n},selected:()=>{const n=Q(c.get());return R({type:"read",component:"Experience",field:"selected",value:n}),n}},snapshot:()=>{const n={time:Q(r.get()),playing:Q(d.get()),channel:Q(l.get()),cues:Q(i.get()),selected:Q(c.get())};return R({type:"snapshot",component:"Experience",value:n}),n},read(n){if(Object.prototype.hasOwnProperty.call(this.readable,n))return this.readable[n]();$o("Experience",n,"read")},actionable:{seek:(...n)=>(R({type:"act",component:"Experience",action:"seek",args:n}),ze(()=>I(...n))),playPause:(...n)=>(R({type:"act",component:"Experience",action:"playPause",args:n}),ze(()=>Je(...n))),selectCue:(...n)=>(R({type:"act",component:"Experience",action:"selectCue",args:n}),ze(()=>Se(...n))),addCue:(...n)=>(R({type:"act",component:"Experience",action:"addCue",args:n}),ze(()=>Et(...n))),changeCue:(...n)=>(R({type:"act",component:"Experience",action:"changeCue",args:n}),ze(()=>le(...n))),removeCue:(...n)=>(R({type:"act",component:"Experience",action:"removeCue",args:n}),ze(()=>_t(...n)))},act(n,...y){if(Object.prototype.hasOwnProperty.call(this.actionable,n))return this.actionable[n](...y);throw R({type:"unknown_action",component:"Experience",action:n}),new Error("[Clarity AI] Unknown action '"+n+"' on Experience. Declared: seek, playPause, selectCue, addCue, changeCue, removeCue")},params:{seek:["value"],playPause:[],selectCue:["id"],addCue:[],changeCue:["field","value"],removeCue:[]},batch(n){return n(this)},forbidden:[]},we},"Experience")}export{vi as Experience,vi as default};
