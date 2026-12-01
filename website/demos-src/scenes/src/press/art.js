// Overhead proofing bench. All the tools, relief blocks, woodcuts and ink are drawn by Clarity GL.
export const fragment=/* glsl */ `
in vec2 vUv;out vec4 ink;
uniform vec2 uResolution;uniform vec2 uFx;uniform vec4 uA,uB,uC;uniform float uTime;uniform sampler2D tField;
float hashP(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float nP(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashP(i),hashP(i+vec2(1,0)),f.x),mix(hashP(i+vec2(0,1)),hashP(i+1.),f.x),f.y);}
float aaP(float d){float w=max(.00055,.65*fwidth(d));return 1.-smoothstep(-w,w,d);}
float sdBoxP(vec2 p,vec2 h,float r){vec2 v=abs(p)-h+r;return length(max(v,0.))+min(max(v.x,v.y),0.)-r;}
float boxP(vec2 p,vec2 h,float r){return aaP(sdBoxP(p,h,r));}
float diskP(vec2 p,float r){return aaP(length(p)-r);}
float ringP(vec2 p,float r,float width){return aaP(abs(length(p)-r)-width);}
float lineP(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;return aaP(length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-w);}
vec2 rotP(vec2 p,float a){return vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);}
vec3 brassP(vec2 p){return mix(vec3(.29,.205,.119),vec3(.78,.643,.400),.5+.34*sin(31.*p.x-13.*p.y)+.13*nP(p*210.));}
float labelBit(int code,int row){
 int m=0;
 if(code==0){m=row==0?6:(row==3?15:(row==1||row==2?9:9));} // A
 if(code==1){m=(row==0||row==3||row==6)?14:9;} // B
 if(code==2){m=(row==0||row==6)?7:(row==1||row==2?8:(row==3?6:1));} // S
 if(code==3){m=(row==0||row==6)?9:(row==1||row==5?10:(row==2||row==4?12:8));} // K
 if(code==4){m=(row==0||row==6)?14:4;} // I
 if(code==5){m=row==6?15:(row==0||row==3?14:8);} // E
 if(code==6){m=row==6?15:8;} // L
 if(code==7){m=row==0?15:4;} // T
 if(code==8){m=(row==0||row==6)?6:9;} // O
 if(code==9){m=(row==0||row==3)?14:(row<3?9:(row==4?12:(row==5?10:9)));} // R
 if(code==10){m=(row==0||row==3)?14:(row<3?9:8);} // P
 if(code==11){m=(row==0||row==6)?15:9;} // 0
 if(code==12){m=row==6?14:(row==1?12:4);} // 1
 if(code==13){m=row==0?14:(row<3?1:(row==3?6:(row<6?8:15)));} // 2
 if(code==14){m=(row==0||row==3||row==6)?14:1;} // 3
 if(code==15){m=row==3?15:(row<3?9:1);}
 if(code==16){m=(row==0||row==3)?15:(row<3?8:(row==6?14:1));}
 if(code==17){m=row==0?6:(row<3?8:(row==3?14:(row==6?6:9)));}
 if(code==18){m=row==0?15:(row<3?1:(row==3?2:4));}
 if(code==19){m=(row==0||row==3||row==6)?6:9;}
 if(code==20){m=row==0?6:(row<3?9:(row==3?7:(row==6?6:1)));}
 return float(m);
}
float letterP(vec2 uv,int code){
 if(uv.x<0.||uv.y<0.||uv.x>=1.||uv.y>=1.)return 0.;
 int ix=int(floor(uv.x*4.0));int row=int(floor((1.-uv.y)*7.0));
 return mod(floor(labelBit(code,row)/exp2(float(3-ix))),2.);
}
float wordP(vec2 p){
 int k=int(floor(p.x*5.));float x=fract(p.x*5.)/0.79;
 int code=k==0?10:(k==1?9:(k==2?5:2));
 if(p.x<0.||p.x>=1.)return 0.;
 return letterP(vec2(x,p.y),code);
}
float titleP(vec2 uv) {
 if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)return 0.;
 int width=max(1,int(uB.w+.5));int x=int(uv.x*float(width)),y=min(9,int((1.-uv.y)*10.));
 int index=y*48+x;return texelFetch(tField,ivec2(index%32,index/32),0).r;
}
float waveP(vec2 p,float off){return .039*sin(p.x*11.+off)+.038*sin(p.x*4.3+off*.5)+.019*sin(p.x*24.+off);}
float artP(vec2 p,int style){
 float cut=0.;float edge=boxP(p,vec2(.44,.29),.001);
 if(style==0){
   float sun=diskP(p-vec2(.12,.094),.117);
   float iris=ringP(p-vec2(.12,.094),.133,.0024);
   float mountain=-.009+.064*sin(p.x*5.1-.9)+.047*sin(p.x*13.+.3)+.023*sin(p.x*29.);
   float fore=-.103+.036*sin(p.x*6.+.5)+.042*sin(p.x*15.2);
   float ridge=aaP(p.y-mountain);
   float land=aaP(p.y-fore);
   float gouge=abs(fract((p.y-fore)*53.+.39*nP(p*vec2(9.,2.)))-.50);
   float etch=1.-smoothstep(.03,.15,gouge);
   cut=max(sun,iris);
   cut=max(cut,ridge*(.28+.54*(1.-smoothstep(.10,.25,abs(fract((p.y-mountain)*62.+p.x*7.)-.50)))));
   cut=mix(cut,1.-etch*.94,land);
   for(int i=0;i<16;i++){float a=.12+float(i)*.191;vec2 dir=vec2(cos(a),sin(a));vec2 c=vec2(.12,.094);
     cut=max(cut,lineP(p,c+dir*.153,c+dir*(.17+.031*mod(float(i),3.)),.0017));}
 }else if(style==1){
   float moon=diskP(p-vec2(-.23,.14),.074);cut=moon;
   for(int i=0;i<9;i++){float f=float(i);float y=-.261+f*.061+waveP(p,f*.58);
     cut=max(cut,aaP(abs(p.y-y)-(.002+.006*(.5+.5*sin(p.x*23.+f)))));}
   vec2 curl=p-vec2(.145,.036);float ang=atan(curl.y,curl.x);
   cut=max(cut,aaP(abs(length(curl)-(.091+.013*ang))-.006)*step(-2.5,ang));
 }else{
   vec2 q=p-vec2(.02,.0);
   float an=atan(q.y,q.x),r=length(q);float shell=.113+.067*pow(.5+.5*cos(an*8.),3.);
   cut=aaP(r-shell)*(1.-diskP(q,.057));
   cut=max(cut,ringP(q,.198,.003));cut=max(cut,ringP(q,.205,.002));
   for(int i=0;i<18;i++){float a=float(i)*.349066;vec2 d=vec2(cos(a),sin(a));
     cut=max(cut,lineP(q,d*.221,d*(.246+.022*mod(float(i),2.)),.0017));}
   vec2 stars=p*vec2(12.,16.);vec2 cell=fract(stars)-.5;
   cut=max(cut,diskP(cell,.052+.054*hashP(floor(stars)))*step(.23,r));
 }
 return cut*edge;
}
vec3 impression(vec2 p,vec3 dye){
 vec2 uv=p/vec2(.57,.772); // paper space, centre at zero
 float tooth=hashP(floor(p*1500.));float fibre=nP(p*vec2(171.,900.));
 vec3 sheet=vec3(.909,.843,.707)*(.965+.037*nP(p*17.)+.027*(tooth-.5)+.019*(fibre-.5));
 float framed=aaP(abs(max(abs(uv.x)/.45,abs(uv.y)/.456)-1.)-.0038);
 float frame2=aaP(abs(max(abs(uv.x)/.437,abs(uv.y)/.447)-1.)-.0019);
 float mark=max(framed,frame2);
 // Letterpress device and its letterspaced maker's mark.
 vec2 seal=uv-vec2(-.322,.37);
 float rosette=ringP(seal,.032,.0017);
 float a=atan(seal.y,seal.x);rosette=max(rosette,aaP(abs(length(seal)-(.022+.004*cos(a*9.)))-.0018));
 mark=max(mark,rosette);mark=max(mark,wordP((uv-vec2(-.260,.350))/vec2(.165,.037)));
 mark=max(mark,lineP(uv,vec2(-.045,.37),vec2(.36,.37),.0024));
 mark=max(mark,lineP(uv,vec2(-.36,.301),vec2(.36,.301),.0018));
 float num=max(0.,floor(uB.y));int ones=int(mod(num,10.));
 float amount=letterP((uv-vec2(.26,-.382))/vec2(.027,.039),11+int(mod(floor(num/10.),10.)));
 amount=max(amount,letterP((uv-vec2(.298,-.382))/vec2(.027,.039),11+ones));
 mark=max(mark,amount);
 float width=min(.73,.094*max(5.,uB.w/5.6));float title=titleP((uv-vec2(-width*.5,.121))/vec2(width,.152));
 mark=max(mark,title);
 mark=max(mark,lineP(uv,vec2(-.36,.105),vec2(.36,.105),.003));
 mark=max(mark,artP((uv-vec2(0.,-.108))*vec2(1.14,1.52),int(uB.x+.5)));
 mark=max(mark,lineP(uv,vec2(-.36,-.315),vec2(.36,-.315),.002));
 vec2 ding=rotP(uv-vec2(-.326,-.365),.785398);
 mark=max(mark,boxP(ding,vec2(.012),.001));mark=max(mark,lineP(uv,vec2(-.285,-.365),vec2(.10,-.365),.0018));
 vec2 nearTip=abs(uv)-vec2(.468,.468);
 mark=max(mark,min(.76,max(lineP(nearTip,vec2(-.012,0),vec2(.012,0),.0013),lineP(nearTip,vec2(0,-.012),vec2(0,.012),.0013))));
 float force=clamp(uA.y,0.,1.),load=clamp(uA.w,0.,1.);
 float pigment=(.63+.26*load+.11*force)*mix(1.,smoothstep(0.,.62,force),step(.5,uA.z));
 float pits=smoothstep(.64+.27*load+.05*force,.99,tooth)*(.63-.40*force);
 float edgeLift=(.063+.102*(1.-force))*smoothstep(.56,.91,nP(p*vec2(120.,38.)));
 return mix(sheet,dye,clamp(mark*(pigment-pits-edgeLift),0.,1.));
}
vec3 benchP(vec2 p){
 float wood=.48+.20*sin(p.y*126.+9.3*nP(p*vec2(3.,26.)))+.12*sin(p.y*377.+38.*nP(p*vec2(2.2,9.3)));
 float board=1.-smoothstep(.003,.007,abs(fract((p.y+.015)*3.9)-.5));
 vec3 col=mix(vec3(.229,.154,.118),vec3(.414,.296,.211),wood)*(.91+.13*nP(p*vec2(3.,12.)));
 col*=1.-.55*board;col+=vec3(.057,.045,.031)*smoothstep(.18,.9,nP(p*vec2(2.,230.)));
 return col;
}
vec3 sortsP(vec2 p){
 vec2 q=rotP(p-vec2(.503,.078),-.065);
 float tray=boxP(q,vec2(.169,.305),.005);
 vec3 col=benchP(p);
 col=mix(col,vec3(.090,.070,.063),boxP(q-vec2(.01,-.014),vec2(.177,.312),.009)*.64);
 col=mix(col,vec3(.348,.237,.153),tray);col=mix(col,vec3(.113,.107,.103),boxP(q,vec2(.157,.292),.002));
 vec2 grid=(q+vec2(.145,.280))/vec2(.072,.081);vec2 f=fract(grid)-.5;vec2 id=floor(grid);
 float inside=boxP(q-vec2(0.,-.004),vec2(.145,.279),.002);
 float choice=hashP(id+9.);
 float cubby=boxP(f,vec2(.45,.44),.025);
 vec3 trayPaint=mix(vec3(.449,.312,.212),vec3(.122,.106,.099),cubby);
 if(choice>.115){
   vec2 block=rotP(f,(choice-.5)*.19);
   trayPaint=mix(trayPaint,vec3(.095,.103,.100),boxP(block-vec2(.023,-.04),vec2(.370,.369),.027));
   float face=boxP(block,vec2(.354,.344),.019);
   trayPaint=mix(trayPaint,vec3(.356,.376,.340)*(.85+.19*choice),face);
   trayPaint+=vec3(.113,.115,.093)*lineP(block,vec2(-.34,.324),vec2(.335,.324),.013);
   vec2 letter=(block+vec2(.194,.264))/vec2(.380,.527);letter.x=1.-letter.x;
   int glyph=int(floor(choice*11.));float raised=letterP(letter,glyph);
   trayPaint=mix(trayPaint,vec3(.704,.698,.575)*(.87+.14*nP(p*186.)),raised);
 }
 return mix(col,trayPaint,inside);
}
vec3 rollerP(vec2 p,vec3 under,vec3 dye){
 vec2 q=rotP(p-vec2(-.485,.103),-.198);
 float stone=boxP(q,vec2(.131,.234),.009);
 vec3 col=mix(under,vec3(.073,.077,.076),boxP(q-vec2(.010,-.010),vec2(.133,.239),.012)*.7);
 col=mix(col,vec3(.295,.306,.279)*(.92+.1*nP(q*172.)),stone);
 vec2 stain=q-vec2(.005,-.014);
 float wash=boxP(stain,vec2(.102,.175),.015)*smoothstep(.03,.67,nP(stain*vec2(9.,61.))+.10);
 col=mix(col,mix(dye,vec3(.18,.188,.164),.32),wash*(.62+.33*uC.x));
 vec2 r=rotP(q-vec2(-.014,.060+.088*uC.x),.12);
 float rubber=boxP(r,vec2(.112,.043),.017);
 float bracket=max(lineP(r,vec2(-.118,-.001),vec2(-.103,-.092),.0045),lineP(r,vec2(.118,-.001),vec2(.097,-.092),.0045));
 bracket=max(bracket,lineP(r,vec2(-.103,-.092),vec2(.097,-.092),.0045));
 bracket=max(bracket,lineP(r,vec2(0.,-.091),vec2(0.,-.132),.010));
 col=mix(col,brassP(r),bracket);
 col=mix(col,vec3(.077,.070,.064),boxP(r-vec2(.004,-.177),vec2(.023,.067),.018));
 col=mix(col,mix(vec3(.32,.185,.104),vec3(.63,.384,.216),.5+.5*cos(r.x*123.)),boxP(r-vec2(0.,-.173),vec2(.020,.065),.018));
 vec3 tread=mix(vec3(.066,.071,.068),dye,.58)*(.57+.85*exp(-pow((r.y-.016)/.012,2.)));
 tread+=vec3(.106,.104,.088)*exp(-pow((r.y-.014)/.008,2.));
 col=mix(col,tread,rubber);
 for(int i=0;i<2;i++){
   float s=float(i)*2.-1.;col=mix(col,brassP(r),diskP(r-vec2(s*.118,.0),.012));
 }
 return col;
}
void main(){
 float aspect=uResolution.x/max(1.,uResolution.y);
 vec2 p=(vUv-.5)*vec2(aspect,1.);float zoom=clamp(aspect/1.50,.67,1.10);p/=zoom;
 vec3 dye=uA.x<.5?vec3(.114,.128,.127):(uA.x<1.5?vec3(.685,.181,.113):vec3(.135,.26,.476));
 vec3 col=sortsP(p);col=rollerP(p,col,dye);
 vec2 bed=rotP(p-vec2(-.009,-.007),-.016);
 col=mix(col,vec3(.081,.078,.071),boxP(bed-vec2(.013,-.014),vec2(.340,.434),.015)*.67);
 col=mix(col,mix(vec3(.249,.256,.232),vec3(.48,.472,.399),nP(bed*120.)),boxP(bed,vec2(.336,.429),.011));
 col=mix(col,vec3(.126,.150,.143),boxP(bed,vec2(.326,.419),.007));
 col=mix(col,brassP(bed)*.67,boxP(bed,vec2(.314,.405),.005));
 col=mix(col,vec3(.105,.133,.125),boxP(bed,vec2(.309,.400),.002));
 for(int i=0;i<4;i++){
   vec2 bolt=vec2(mod(float(i),2.)*2.-1.,i<2?-1.:1.)*vec2(.317,.410);
   col=mix(col,brassP(bed)*1.08,diskP(bed-bolt,.006));
   col=mix(col,vec3(.19,.174,.138),lineP(bed-bolt,vec2(-.003,-.002),vec2(.003,.002),.0008));
 }
 float pull=step(1.5,uA.z);
 vec2 paper=rotP(bed-vec2(pull*.013,pull*.011),mix(.021,-.038,pull));
 col=mix(col,vec3(.059,.070,.062),boxP(paper-vec2(.005,-.006),vec2(.287,.389),.002)*.64);
 float paperMask=boxP(paper,vec2(.285,.386),.0012);
 col=mix(col,impression(paper,dye),paperMask);
 // Chase grippers stay on the fixed bed when the pulled sheet is lifted.
 for(int i=0;i<2;i++){
   vec2 grip=bed-vec2(float(i)*.34-.17,.391);
   col=mix(col,vec3(.112,.129,.124),boxP(grip,vec2(.039,.013),.005));
   col=mix(col,brassP(grip),boxP(grip+vec2(0.,.004),vec2(.027,.012),.003));
 }
 if(uA.z>.5 && uA.z<1.5){
   vec2 bar=bed-vec2(0.,mix(.415,-.415,clamp(uB.z,0.,1.)));
   col=mix(col,vec3(.071,.076,.070),boxP(bar-vec2(.004,-.012),vec2(.334,.041),.009)*.48);
   float platen=boxP(bar,vec2(.335,.034),.009);
   col=mix(col,mix(vec3(.124,.170,.166),vec3(.497,.504,.430),exp(-pow((bar.y-.009)/.008,2.))),platen);
   col=mix(col,brassP(bar),boxP(bar,vec2(.063,.022),.003));
 }
 // Pica gauge with engraved marks tucked below the type case.
 vec2 ruler=rotP(p-vec2(.528,-.324),.18);
 col=mix(col,brassP(ruler),boxP(ruler,vec2(.155,.032),.002));
 float ticks=aaP(abs(fract(ruler.x*92.)-.5)-.055)*step(-.023,ruler.y)*step(ruler.y,-.005+.013*step(.8,fract(ruler.x*18.4+.5)));
 col=mix(col,vec3(.190,.174,.134),ticks*boxP(ruler,vec2(.150,.03),.001));
 col*=.955+.045*sin(p.x*3.-p.y*2.);col*=1.-.19*dot(vUv-.5,vUv-.5);
 ink=vec4(clamp(col,0.,1.),1.);
}`;
