import { Geometry, LIGHTS, Node, box, cylinder, lathe, linear, material, normals, plane, rotateX, rotateY, rotateZ, scale, sphere, torus, tube } from '@clarity-js/gl'

function random(seed){
  return () => {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
}

// All stone, timber, lamp glass and painted metal in the port share one draw call.
export function cityGeometry(lights,{matteSkyline=false}={}) {
  const positions=[], colours=[], surfaces=[]
  const shoreShift=(x)=>Math.pow(Math.max(0,-9-x),1.06)*1.12
  const colorCache = new Map()
  function add(tris,x,y,z,tint,emission=0,surface=0){
    if(!colorCache.has(tint))colorCache.set(tint,linear(tint))
    const color=colorCache.get(tint)
    for(let i=0;i<tris.length;i+=3){
      const px=tris[i]+x
      positions.push(px,tris[i+1]+y,tris[i+2]+z-shoreShift(px))
      colours.push(...color)
      surfaces.push(emission,surface)
    }
  }
  function block(x,y,z,w,h,d,color,em=0,surface=0){
    add(box(w,h,d),x,y,z,color,em,surface)
  }
  function facade(x,y,z,w,h,color,em=0){
    add(plane(w,h),x,y,z,color,em,1)
  }
  function pole(x,y,z,r,h,color,top=r,n=10){
    add(cylinder(r,h,n,{top}),x,y+h*.5,z,color)
  }
  function rod(points,r,color,n=5){
    add(tube(points,r,{segments:Math.max(2,points.length-1),sides:n}),0,0,0,color)
  }
  function roof(x,y,z,w,h,d,tint){
    const a=[-w*.5,0,d*.5],b=[w*.5,0,d*.5],c=[w*.5,0,-d*.5],e=[-w*.5,0,-d*.5]
    const l=[-w*.31,h,0],m=[w*.31,h,0]
    add([...a,...b,...m,...a,...m,...l, ...b,...c,...m,...c,...e,...l,...c,...l,...m,...e,...a,...l],x,y,z,tint)
  }
  const rng=random(1453)
  const lampList=[]
  function softShadow(x,z,w,d,y,strength) {
    const seg=14, data=[], falloff=[]
    for(let k=0;k<seg;k++){
      const angle=k*Math.PI*2/seg, next=(k+1)*Math.PI*2/seg
      data.push(0,0,0,w*Math.cos(next),0,d*Math.sin(next),w*Math.cos(angle),0,d*Math.sin(angle))
      falloff.push(strength,0,0)
    }
    for(let k=0;k<data.length;k+=3){
      positions.push(x+data[k],y,z+data[k+2]-shoreShift(x+data[k])); colours.push(.001,.004,.007); surfaces.push(-falloff[k/3],3);
    }
  }
  const skyStone=['#596376','#606a74','#72757c','#6a7281','#53646f','#67767b']
  const stone=['#a6877d','#c5a792','#b9a79a','#8b9996','#b29c89','#c1a898','#ae9c87','#909a98','#b9ac9e']
  const roofs=['#514a4a','#64524c','#4c5559','#80594d','#5c5758','#4f5a64']
  const glow=['#f2b16a','#deb57e','#f5c589','#caa27a','#d7ae79']
  const darkWindow=['#344452','#415059','#4c555b','#414851','#455461']
  const pick=(a)=>a[Math.floor(rng()*a.length)]

  // Distant Beyoğlu streets rise toward the ridge. The first row below has genuine
  // recessed shopfronts, bays, arches and roof furniture; far rows use simpler silhouettes.
  for(let row=0;row<(matteSkyline ? 0 : 3);row++){
    const rz=-82+row*14
    // Sloping land connects the distant city to the sea even when the camera
    // looks along the quay, where street-level details disappear in the haze.
    for(let i=0;i<40;i++){
      const ax=-180+i*8,bx=ax+8, z=rz+5.6
      const height=(xx)=>2.7+2.6*Math.exp(-Math.pow((xx+43)/38,2))+(2-row)*.55
      add([ax,-2,z+3, bx,-2,z+3, bx,height(bx),z,
           ax,-2,z+3, bx,height(bx),z, ax,height(ax),z,
           ax,height(ax),z, bx,height(bx),z, bx,height(bx),z-15,
           ax,height(ax),z, bx,height(bx),z-15, ax,height(ax),z-15],0,0,0,'#687677')
    }
    let x=-128
    while(x<89){
      const w=2.1+rng()*4.5, d=4+rng()*3.8
      const hill=2.9+4.2*Math.exp(-Math.pow((x+43)/34,2))
      const h=1.9+rng()*3.3+hill*.68+(2-row)*.55
      const z=rz+rng()*3.3
      block(x,h*.5,z,w,h,d,pick(skyStone))
      const rt=pick(roofs)
      if(rng()>.35)roof(x,h,z,w+.22,.4+rng()*1.2,d+.25,rt)
      else block(x,h+.14,z,w+.2,.3,d+.2,rt)
      if(rng()>.46)pole(x+w*.18,h+.4,z, .09,.7+rng()*.6,rt)
      for(let c=0;c<Math.floor(w);c++)for(let r=0;r<3;r++){
        if(rng()<.63)continue
        facade(x-w*.5+.60+c*.99, h-1.10-r*1.17,z+d/2+.015,.30,.47,pick(glow),.19+rng()*.33)
      }
      x+=w+.27+rng()*.40
    }
  }

  // A Genoese drum, a gallery on brackets, arcaded lantern and lead-covered steep roof.
  if(!matteSkyline){
    const x=-40,z=-68,base=3.9
    const section=[[0,0],[2.28,0],[2.12,1.25],[1.82,1.64],[1.73,5.57],[1.84,5.67],[1.84,5.85],[1.70,5.91],[1.68,8.04],[1.78,8.16],[2.10,8.48],[2.11,8.69],[1.72,8.77],[1.64,9.00],[1.64,10.14],[1.84,10.22],[1.83,10.42],[0,10.42]]
    add(lathe(section,40),x,base,z,'#ad9987')
    const gallery=[[1.74,8.23],[1.96,8.38],[2.16,8.56],[2.17,8.70],[1.86,8.75]]
    add(lathe(gallery,40),x,base,z,'#c9b7a2')
    add(lathe([[0,0],[1.93,0],[1.86,.19],[1.43,1.14],[.87,2.40],[.34,3.83],[.09,4.90],[0,5.01]],40),x,base+10.36,z,'#536068')
    for(let i=0;i<16;i++){
      const ang=(i/16)*Math.PI*2
      const front=(r)=>[x+r*Math.sin(ang),z+r*Math.cos(ang)]
      for(const [r,y,w,h] of [[1.68,9.48,.34,.84],[1.73,7.12,.22,.53]]){
        const [wx,wz]=front(r)
        const tri=rotateY(plane(w,h),ang)
        add(tri,wx,base+y,wz, i%4===2?'#6c625b':'#e2b47e',i%4===2?0:.39)
        add(rotateY(plane(.037,h+.1),ang),wx+.015*Math.sin(ang),base+y,wz+.015*Math.cos(ang),'#756858')
      }
      const [gx,gz]=front(2.05)
      pole(gx,base+8.68,gz,.027,.52,'#7d7770')
    }
    add(torus(2.05,.045,36,5),x,base+9.15,z,'#9b8d7a')
    pole(x,base+15.2,z,.065,.89,'#9e865e',.025)
  }
  // Mosque on the opposite ridge. Slim circular balconies keep the minarets readable.
  function mosque(x,z,s){
    const y=6.0
    block(x,y*.5,z,5.8*s,y,5.2*s,'#777e85')
    pole(x,y,z,2.31*s,1.74*s,'#8d8e8c',2.18*s,28)
    add(lathe([[0,0],[2.31,0],[2.22,.41],[1.98,.88],[1.58,1.35],[.93,1.74],[.35,1.94],[0,1.99]].map(([r,h])=>[r*s,h*s]),32),x,y+1.65*s,z,'#737c82')
    pole(x,y+3.60*s,z,.077*s,.72*s,'#a39985',.02*s)
    for(const offset of [-3.34,3.34]){
      const mx=x+offset*s
      const prof=[[0,0],[.42,0],[.32,.45],[.22,1],[.18,4.98],[.32,5.05],[.36,5.21],[.34,5.29],[.165,5.33],[.13,6.73],[.20,6.80],[0,8.50]]
      add(lathe(prof.map(([r,h])=>[r*s,h*s]),14),mx,y-.4*s,z,'#9a9b94')
    }
  }
  if(!matteSkyline){ mosque(-72,-65,1.1); mosque(19,-77,.83) }

  const quayY=1.12
  const waterfront = [
    [-49,5.5,6.0,5],[-43.5,4.6,8.2,6],[-38.2,5.4,7.3,5],[-32.5,5.2,6.6,4],[-26.6,5.8,8.3,6],
    [-20.7,5.3,7.0,5],[-15.25,5.1,7.5,5],[-9.25,6.1,7.7,6],[-3.7,4.5,6.1,4],[1.3,4.9,7.4,4],
    [7,5.9,7.0,5],[13.2,5.9,8.0,6],[19.3,5.6,6.6,4],[25.35,5.9,7.4,6],[32,6.4,6.8,5],[39,6.9,8.2,7],
  ]
  function archWindow(x,y,z,w,h,tint,em=0) {
    const r=w*.5,base=-h*.5, shoulders=h*.5-r
    const tri=[-r,base,0,r,base,0,r,shoulders,0, -r,base,0,r,shoulders,0,-r,shoulders,0]
    for(let k=0;k<8;k++){
      const a=Math.PI*k/8,b=Math.PI*(k+1)/8
      tri.push(0,shoulders,0, Math.cos(a)*r,shoulders+Math.sin(a)*r,0, Math.cos(b)*r,shoulders+Math.sin(b)*r,0)
    }
    add(tri,x,y,z,tint,em,1)
  }
  for(const [idx,[x,w,height,n]] of waterfront.entries()){
    const h=height*(.72+.17*Math.sin(idx*1.94))
    const d=4.7+rng()*2, z=-39.85+(x+15)*.15+rng()*3.6
    const front=z+d*.5
    const tint=stone[idx%stone.length], foot='#837d77', cornice='#c2b39c'
    block(x,quayY+h/2,z,w,h,d,tint)
    block(x,quayY+.13,z,w+.11,.26,d+.1,foot)
    block(x,quayY+1.65,z,w+.15,.12,d+.17,cornice)
    for(let j=0;j<Math.floor(w/.73);j++){
      block(x-w*.5+.37+j*.73,quayY+h+.09,front+.04,.13,.16,.15,cornice)
    }
    const stories= h>7.5?4:3
    const floor=(h-1.8)/stories
    for(let c=0;c<n;c++){
      const wx=x-w/2+(c+.5)*w/n
      const width=w/n*.50
      const lit=rng()>.39
      archWindow(wx,quayY+.79,front+.032,w/n*.72,1.22,lit?pick(glow):'#435451',lit?.51:0)
      facade(wx,quayY+.71,front+.045,.042,1.05,foot)
      for(let s=0;s<stories;s++){
        const wy=quayY+1.78+(s+.51)*floor, wh=floor*.61
        if(idx%4===1 && (c===1||c===n-2)){
          block(wx,wy,front+.065,width+.28,wh+.20,.21,tint)
        }
        const wz=front+((idx%4===1 && (c===1||c===n-2))?.182:.04)
        facade(wx,wy,wz,width+.13,wh+.14,foot)
        const litUpper=rng()<.37
        if(s===stories-1&&idx%3!==0){
          archWindow(wx,wy,wz+.015,width,wh,pick(litUpper?glow:darkWindow),litUpper?.41:0)
        }else{
          facade(wx,wy,wz+.015,width,wh,pick(litUpper?glow:darkWindow),litUpper?.38:0)
        }
        facade(wx,wy+.09,wz+.03,width,.034,foot)
        facade(wx,wy,wz+.032,.034,wh,foot)
        block(wx,wy-wh*.54,wz,width+.16,.065,.14,cornice)
        if(idx%3===0 && s===1 && c%2===1){
          block(wx,wy-wh*.52,front+.2,width+.27,.1,.47,foot)
          block(wx,wy-.08,front+.41,width+.25,.040,.030,'#465051')
          for(let j=0;j<5;j++)block(wx-width*.53+j*width*.265,wy-.20,front+.41,.025,.29,.026,'#465051')
        }
      }
    }
    for(const edge of [-1,1])block(x+edge*(w*.5-.1),quayY+h*.54,front+.014,.16,h*.92,.17,cornice)
    block(x,quayY+h-.05,z,w+.29,.19,d+.20,foot)
    block(x,quayY+h+.12,z,w+.35,.14,d+.27,cornice)
    const r=roofs[idx%roofs.length]
    roof(x,quayY+h+.17,z,w+.41,idx%3===0?1.42:.77,d+.45,r)
    if(idx%3===0)for(const dx of [-w*.23,w*.23]){
      block(x+dx,quayY+h+.54,z+d*.18,.74,.71,.57,tint)
      facade(x+dx,quayY+h+.56,z+d*.18+.29,.43,.42,'#415565')
      roof(x+dx,quayY+h+.88,z+d*.18,.91,.3,.81,r)
    }
    block(x-w*.24,quayY+h+.7,z-.33,.35,1.14,.36,'#8c7268')
    block(x-w*.24,quayY+h+1.29,z-.33,.47,.13,.48,foot)
  }

  // Seawall courses follow the water, with black rub rails at the berth.
  for(let i=0;i<28;i++){
    const x=-77.5+(i+.5)*4.8
    block(x,-.03,-19.1,4.8,1.92,17.5,'#697776',0,4)
    block(x,.99,-19.03,4.8,.24,17.61,'#93958c',0,2)
    block(x,.14,-10.27,4.8,.41,.10,'#777c72')
  }
  for(let k=-45;k<40;k++){
    const sx=k*1.43
    block(sx,.52,-10.28,.021,.61,.035,'#5a6969')
    block(sx+.70,-.03,-10.26,.020,.42,.032,'#4a6061')
  }
  const wx=0
  block(wx,.76,-10.25,17.6,.52,2.88,'#6b6b63')
  block(wx,1.07,-10.25,17.85,.13,3.04,'#9c8a76')
  block(wx,.45,-8.83,17.63,.20,.16,'#424c4b')
  for(let i=0;i<52;i++)block(-8.67+i*.34,1.146,-10.26,.023,.012,2.92,'#756957')
  for(let i=0;i<10;i++){
    const x=-8.1+1.80*i
    block(x,.03,-9.04,.29,1.61,.47,'#4c514b')
    if(i%2===0){
      add(rotateX(torus(.26,.076,14,5),Math.PI*.50),x,.42,-8.68,'#303b40')
      pole(x,1.12,-9.14,.11,.18,'#373f41')
      pole(x,1.29,-9.14,.19,.05,'#574c3d')
    }
  }

  // A low Ottoman ferry pavilion with copper roofs, arcades and a raised lantern.
  const tx=.25,tz=-14.95
  block(tx,1.21,tz,11.7,.23,4.6,'#867864')
  block(tx,2.15,tz,10.0,1.9,3.7,'#c4ad8e')
  for(let i=0;i<9;i++){
    const px=tx-4.45+i*1.11
    archWindow(px,2.04,tz+1.87,.78,1.43,'#23464a')
    archWindow(px,2.10,tz+1.895,.54,1.15,i%3===1?'#bd854c':'#e4a867',i%3===1?.35:.72)
    facade(px,2.07,tz+1.91,.048,1.10,'#5c6657')
    facade(px,2.21,tz+1.918,.59,.058,'#516158')
    for(const offset of [-.16,.16])facade(px+offset,2.06,tz+1.916,.022,.95,'#766a54')
    facade(px,1.68,tz+1.918,.52,.19,'#70604c')
    if(i%3===0)facade(px-.10,2.55,tz+1.92,.21,.18,'#9c825e')
    block(px-.52,2.16,tz+1.9,.10,1.84,.21,'#dbbea0')
  }
  for(const edge of [-1,1]){
    block(tx+edge*5.04,2.10,tz,.16,1.85,3.81,'#9c9d88')
  }
  block(tx,3.14,tz,10.66,.13,4.1,'#556453')
  block(tx,3.27,tz,11.22,.16,4.40,'#bfd0ab')
  roof(tx,3.34,tz,11.38,1.20,4.66,'#4b766c')
  for(let i=0;i<16;i++){
    const x=-4.25+i*.56
    rod([[x+tx,3.40,tz+2.26],[tx+Math.max(-3.32,Math.min(3.32,x*.87)),4.52,tz]],.018,'#8f9d86',4)
  }
  for(let i=0;i<8;i++){
    const x=tx-5.3+i*1.51
    pole(x,1.14,-12.06,.068,2.03,'#546755')
    pole(x,1.14,-12.06,.107,.20,'#777865')
  }
  block(tx,3.15,-12.2,11.61,.09,1.30,'#6b8273')
  block(tx,4.63,tz,3.35,.68,1.31,'#889b83')
  for(let i=0;i<5;i++)facade(tx-1.26+i*.63,4.64,tz+.664,.46,.33,'#efc885',.48)
  roof(tx,4.99,tz,3.76,.56,1.76,'#536e62')
  // Pavilions frame each end of the timber station. The flared copper caps,
  // inset pointed windows and soffit brackets carry the last warm horizontal light.
  for(const hand of [-1,1]){
    const px=tx+hand*4.35, pz=tz+.40
    block(px,2.40,pz,2.30,2.48,2.41,'#ae977a')
    const pf=pz+1.225
    for(const edge of [-1,1]){
      block(px+edge*.98,2.4,pf,.14,2.5,.14,'#c7b19a')
      block(px+edge*.96,3.47,pf+.03,.27,.17,.17,'#8d846e')
    }
    const face=pf+.082
    archWindow(px,2.57,face,1.28,1.48,'#4a554e')
    archWindow(px,2.61,face+.015,.99,1.23,'#d9a26a',.30)
    for(const offset of [-.28,0,.28])facade(px+offset,2.53,face+.027,.043,1.06,'#4c5c52')
    facade(px,2.67,face+.031,1.02,.046,'#566456')
    block(px,3.64,pz,2.50,.18,2.67,'#8e977f')
    block(px,3.76,pz,2.64,.10,2.79,'#d3b99a')
    roof(px,3.81,pz,2.82,.85,2.99,'#36645e')
    roof(px,4.58,pz,.85,.38,1.00,'#496e63')
    pole(px,4.94,pz,.043,.39,'#b1996c',.017)
  }
  for(let j=0;j<9;j++){
    const px=tx-5.28+j*1.32
    for(const hand of [-1,1]){
      rod([[px,2.70,-12.08],[px+hand*.36,3.10,-12.08]],.034,'#586b5a')
    }
    block(px,3.065,-11.57,.65,.04,.05,'#70816b')
  }
  // Enamel letters are meshed brass strokes, so the sign remains in the 3D scene.
  const strokes={
    K:[[[0,0],[0,1]],[[0,.45],[.68,1]],[[.18,.62],[.73,0]]],
    A:[[[0,0],[.33,1],[.67,0]],[[.16,.4],[.51,.4]]],
    R:[[[0,0],[0,1],[.48,1],[.66,.82],[.57,.62],[0,.55]],[[.32,.56],[.71,0]]],
    Ö:[[[.15,0],[0,.16],[0,.8],[.16,.94],[.54,.94],[.68,.80],[.68,.16],[.54,0],[.15,0]],[[.19,1.1],[.19,1.17]],[[.48,1.1],[.48,1.17]]],
    Y:[[[0,1],[.35,.52],[.70,1]],[[.35,.52],[.35,0]]],
  }
  block(tx,3.51,-12.16,4.55,.61,.10,'#32534d')
  const letters='KARAKÖY', size=.34, step=.48
  for(let n=0;n<letters.length;n++){
    for(const line of strokes[letters[n]]){
      const points=line.map(([dx,dy])=>[tx-(letters.length-1)*step/2-.11+n*step+dx*size,3.33+dy*size,-12.091])
      for(let j=1;j<points.length;j++)rod([points[j-1],points[j]],.021,'#e4cd9b')
    }
  }
  // Multi-part cast iron lamps and their real lights; the water shader reflects the same rhythm.
  for(let i=-5;i<7;i++){
    const x=-7+i*8, z=-10.14
    softShadow(x+.22,z-.07,.68,.18,1.113,.36)
    pole(x,1.11,z,.15,.22,'#515755',.12)
    pole(x,1.28,z,.105,.65,'#4a5653',.070)
    pole(x,1.92,z,.056,1.88,'#55605a',.038)
    pole(x,3.75,z,.086,.14,'#716f5d')
    add(lathe([[0,0],[.075,0],[.145,.07],[.235,.35],[.22,.42],[0,.42]],6),x,3.87,z,'#ffb656',2.44)
    add(lathe([[0,0],[.27,0],[.29,.045],[.17,.12],[.09,.17],[.04,.25],[0,.37]],8),x,4.28,z,'#50584e')
    for(let j=0;j<4;j++){
      const ang=(j+.5)*Math.PI*.5
      rod([[x+Math.sin(ang)*.12,3.91,z+Math.cos(ang)*.12],[x+Math.sin(ang)*.21,4.27,z+Math.cos(ang)*.21]],.016,'#685f4e')
    }
    if(i===0||i===1||i===2)lampList.push([x,4.05,z-shoreShift(x)])
  }
  function customsHouse(x,z,w,h,d) {
    const front=z+d*.5, ashlar='#b9a28c', col='#c5ae93', dark='#566167', base='#958373'
    block(x,1.12+h*.50,z,w,h,d,ashlar)
    block(x,1.29,z,w+.35,.33,d+.31,base)
    block(x,1.12+h-.06,z,w+.38,.16,d+.33,base)
    block(x,1.12+h+.1,z,w+.44,.12,d+.41,col)
    for(let row=0;row<8;row++)block(x,1.48+row*.27,front+.014,w,.035,.04,base)
    const cols=7,spacing=w/(cols+.5)
    for(let k=0;k<cols;k++){
      const ax=x+(k-(cols-1)/2)*spacing
      const hbase=2.18, ww=spacing*.54
      archWindow(ax,hbase,front+.05,ww+ .18,1.61,base)
      archWindow(ax,hbase,front+.08,ww,1.49,k%3===0?'#cf9766':'#38484c',k%3===0?.24:0)
      facade(ax,hbase-.07,front+.10,.052,1.21,'#575a55')
      for(let r=0;r<2;r++){
        const wy=1.12+2.90+r*1.06
        block(ax,wy,front+.028,ww+.2,.94,.09,col)
        facade(ax,wy,front+.085,ww-.03,.78,rng()>.53?'#c09772':dark,.12)
        facade(ax,wy,front+.10,.045,.78,'#685f55')
        facade(ax,wy+.08,front+.10,ww-.03,.046,'#685f55')
        block(ax,wy-.47,front+.115,ww+.30,.083,.23,base)
        if(r===1)roof(ax,wy+.45,front+.09,ww+.34,.20,.28,col)
      }
      for(const hand of [-1,1]){
        const lx=ax+hand*(ww/2+.16)
        block(lx,3.45,front+.02,.095,3.20,.13,col)
        block(lx,4.99,front+.04,.17,.12,.19,col)
      }
    }
    for(let k=0;k<24;k++)block(x-w*.46+k*w*.92/23,1.12+h-.09,front+.11,.074,.19,.18,col)
    roof(x,1.12+h+.14,z,w+.6,1.27,d+.48,'#686970')
    for(const offset of [-.36,0,.36]){
      const xx=x+offset*w
      block(xx,1.12+h+.59,z+d*.15,1.2,.81,.52,ashlar)
      archWindow(xx,1.12+h+.65,z+d*.15+.29,.69,.59,dark)
      roof(xx,1.12+h+1.,z+d*.15,1.40,.34,.71,'#5e6668')
    }
  }
  customsHouse(12.7,-22.8,11.5,5.10,4.5)
  customsHouse(-27,-26.4,8.8,4.60,4.0)
  // Receding warehouse sheds and steps mark the transition to the distant hillside.
  for(const [x,z,w,h] of [[-42,-24,7.4,2.48],[-34,-26,5.6,2.12],[-18.3,-22.1,4.8,2.45],[-12.6,-24.2,6.2,2.13],[24,-24.8,7.3,2.78]]){
    block(x,1.10+h*.5,z,w,h,3.06,'#a5937f')
    roof(x,1.10+h,z,w+.28,.8,3.31,'#78685f')
    block(x,1.2,z,w+.12,.19,3.18,'#756f60')
    block(x,1.08+h,z,w+.31,.14,3.28,'#b09e87')
    for(let j=0;j<4;j++){
      const px=x+(j-1.5)*w*.22
      archWindow(px,2.16,z+1.55,w*.158,1.78,'#80776c')
      archWindow(px,2.16,z+1.565,w*.138,1.67,j%3===0?'#bc8f63':'#4d5e5d',j%3===0?.20:0)
      facade(px,2.31,z+1.59,w*.13,.055,'#776850')
      facade(px,2.05,z+1.59,.068,1.29,'#776850')
      facade(px,1.56,z+1.595,w*.13,.30,'#716854')
      block(px-w*.096,2.32,z+1.54,.11,1.89,.14,'#bba98d')
    }
  }
  // Boathouse ropes, kerbstones, benches, and a few waiting commuters.
  for(const x of [-10,7.05,10.8,14.7,-16.2]){
    softShadow(x+.15,-11.24,.99,.39,1.115,.32)
    block(x,1.61,-11.23,1.34,.13,.42,'#77634d')
    block(x,1.93,-11.46,1.34,.35,.09,'#927253')
    for(const e of [-.48,.48])block(x+e,1.36,-11.22,.068,.49,.30,'#4b514b')
  }
  for(const x of [-12.9,12.3])for(const k of [-1,0,1]){
    pole(x+k*.43,1.1,-10.84,.062,.67,'#4c6059')
    pole(x+k*.43,1.75,-10.84,.078,.06,'#b6a178')
  }
  for(let i=0;i<11;i++){
    const x=-8.2+i*1.45+rng()*.45
    const z=-11.0-rng()*.88
    const h=.68+rng()*.1
    const coat=pick(['#4b565c','#644f45','#6e6357','#484f5e','#7f5a47'])
    pole(x,1.14,z,.091,h*.44,'#424951',.072)
    add(lathe([[0,0],[.135,0],[.105,.16],[.081,.3],[0,.33]],7),x,1.14+h*.36,z,coat)
    add(scale(sphere(.089,1),.92,1.15,.93),x,1.14+h*.88,z,'#b09477')
  }
  // Far bank fills between houses; a thick tree canopy helps anchor the stone promenade.
  for(let i=0;i<31;i++){
    block(-89+i*5,.15,-42,5.01,1.84,45,'#727b79')
  }
  for(let i=0;i<28;i++){
    const x=-61+i*4.34+rng()*1.4, z=-23.3-rng()*2.8
    if((x> -6 && x<6) || (x>6&&x<18) || (x>-33 && x<-22))continue
    softShadow(x+.51,z+.09,1.95,.74,1.115,.26)
    pole(x,1,z,.11,2.45,'#675e54',.068,7)
    const foliage=['#475b59','#53695f','#617264','#677868','#72816d']
    for(let q=0;q<7;q++){
      const ang=(q+1.5)*2.39996, spread=q===0?0:.46+rng()*.38
      const bx=x+Math.sin(ang)*spread, bz=z+Math.cos(ang)*spread*.76
      const by=3.09+rng()*.59+(q===0?.56:0.)
      rod([[x,2.38,z],[bx,by-.28,bz]],.042,'#655e53')
      const foliageMesh=scale(sphere(.65+rng()*.21,1),1.14,.75+rng()*.35,.89)
      add(rotateY(foliageMesh,ang),bx,by,bz,pick(foliage))
    }
  }

  const geometry=new Geometry({attributes:{
    position:{data:new Float32Array(positions)},normal:{data:normals(positions,0)},
    color:{data:new Float32Array(colours)},surface:{data:new Float32Array(surfaces),size:2},
  }})
  const shader=material({
    uniforms:lights.uniforms,cull:'none',
    vertex: /* glsl */ `
in vec3 position,normal,color; in vec2 surface;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vWorld,vN,vColor; out vec2 vSurface; out float vDepth;
void main(){vec4 w=modelMatrix*vec4(position,1.); vec4 v=viewMatrix*w;
vN=mat3(modelMatrix)*normal; vWorld=w.xyz; vColor=color; vSurface=surface; vDepth=-v.z;
gl_Position=projectionMatrix*v;}`,
    fragment: /* glsl */ `
in vec3 vWorld,vN,vColor; in vec2 vSurface; in float vDepth; uniform vec3 cameraPosition; out vec4 o;
${LIGHTS}
float grit(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
void main(){
  vec3 p=vWorld,N=normalize(vN), V=normalize(cameraPosition-p);
  vec3 c=shade(vColor,N,p,V,.84,.025,1.);
  float plaster=(.97+.035*sin(p.x*16.+sin(p.y*11.))+.026*sin(p.z*8.+p.y*2.3));
  c*=mix(plaster,1.,clamp(vSurface.y,0.,1.));
  if(vSurface.y>1.5 && vSurface.y<3.5 && N.y>.7){
    vec2 q=p.xz*vec2(2.8,4.4); q.x+=.5*mod(floor(q.y),2.);
    vec2 cell=fract(q), edge=min(cell,1.-cell);
    float resolution=smoothstep(.04,.35,max(fwidth(q.x),fwidth(q.y)));
    float seam=(1.-smoothstep(.021,.09,min(edge.x,edge.y)))*(1.-resolution);
    float variation=grit(floor(q));
    vec3 pavement=vec3(.074,.084,.078)*(.85+.15*mix(variation,.5,resolution));
    pavement*=1.-.32*seam;
    pavement=mix(pavement,vec3(.15,.151,.125),.15*sin(p.x*.17+p.z*.3)+.12);
    float cachedAO=smoothstep(-15.0,-12.7,p.z);
    c=pavement*(.79+.21*cachedAO);
    if(vSurface.y>2.5)c*=1.+vSurface.x;
  }
  if(vSurface.y>3.5){
     float moss=1.-smoothstep(.08,.49,p.y+.041*sin(3.1*p.x));
     c=mix(c,vec3(.043,.073,.063),moss*.7);
  }
  float facing=.68+.19*max(0.,N.y)+.10*max(0.,-N.x);
  c*=facing;
  c+=vColor*(.078+max(0.,vSurface.x));
  float closeWood=smoothstep(-18.5,-14.2,p.z)*smoothstep(.90,1.3,p.y);
  c=mix(c,c*vec3(.92,.76,.69),closeWood*.56);
  c=mix(c,vec3(.22,.245,.28),smoothstep(38.,115.,vDepth)*.42);
  o=vec4(finish(c,vDepth),1.);
}`,
  })
  const root=new Node(geometry,shader)
  root.name='Karaköy quay • Galata and the waterside houses'
  for(const position of lampList){
    const light=new Node()
    light.position=position
    light.light={kind:'point',color:'#ffd49b',intensity:5.1,distance:8,decay:1.65}
    root.add(light)
  }
  return root
}
