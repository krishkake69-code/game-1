import {clearForPlanting,pavement,serviceRoad} from './airside'
import * as T from 'three'
import {Kit,skylight,navy,cream,glass,orange} from './models'
const turf='#92bc7a', {runway:asphalt,taxi,guide:paint}=pavement
export const shore=[[-35,-9],[-31,-16],[-23,-20],[-8,-19],[4,-22],[20,-21],[24,-18],[30,-17],[32,-11],[31,-5],[36,0],[36,7],[32,11],[24,12],[18,14],[6,12],[-4,15],[-16,14],[-23,11],[-33,11],[-37,5],[-36,-2]]
function island(group:T.Group,scale:number,y:number,h:number,color:string) {
  const shape=new T.Shape()
  shore.forEach(([x,z],i)=>i?shape.lineTo(x*scale,-z*scale):shape.moveTo(x*scale,-z*scale));shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false})
  geo.rotateX(-Math.PI/2)
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,flatShading:true}))
  mesh.position.y=y;mesh.receiveShadow=true;group.add(mesh)
}
export function lettering(text:string,color:string,w:number,h:number) {
  const c=document.createElement('canvas');c.width=Math.min(768,Math.round(128*w/h));c.height=128
  const ctx=c.getContext('2d')!
  ctx.fillStyle=color;ctx.font='bold 96px Helvetica, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(text,c.width/2,69,c.width-8)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
}
export function airfield() {
  const group=new T.Group(), k=new Kit(), eastVerge=new Kit()
  island(group,1.13,-1.15,.13,'#80c8be');island(group,1.065,-1.07,.58,'#e6d4a9')
  island(group,1.015,-.52,.47,'#b8a381');island(group,1,-.08,.08,turf)
  // Channel markers on the seaward side of the strip.
  for(const [x,z] of [[-24,18],[8,20],[32,16]]){
    k.cyl(orange,x,-.87,z,.46,.52,8,.65)
    k.cyl(cream,x,-.43,z,.16,.45,8)
    k.cyl(orange,x,-.15,z,.19,.18,8)
  }
  let seed=431
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  function tree(x:number,z:number,s:number,kit=k) {
    if(!clearForPlanting(x,z,s)||z< -16&&x> -12&&x<21)return
    kit.cyl('#82694d',x,s*.47,z,.17*s,s*.94,6)
    const c=['#397d62','#579065','#438467'][Math.floor(random()*3)]
    kit.cyl(c,x,s*1.47,z,s*.95,s*1.68,7,.05)
    kit.cyl(c,x,s*2.1,z,s*.69,s*1.38,7,.015)
  }
  // A second, broad-leaf silhouette around the marina.
  for(const [x,z] of [[-32,-9],[-30,-12],[22,-11],[24,-14]]){
    if(!clearForPlanting(x,z,1.7))continue
    k.cyl('#916b52',x,1,z,.14,2,6)
    for(let i=0;i<6;i++)k.box(i%2?'#4d9873':'#77ae64',x+Math.cos(i*1.047)*.77,2,z-Math.sin(i*1.047)*.77,1.65,.16,.5,i*1.047,-.3)
  }
  for(let i=0;i<76;i++){
    const x=random()*58-29,z=random()*1.6+10.25
    if(random()>.32) tree(x,z,.48+random()*.55)
  }
  for(let i=0;i<55;i++) {
    const x=random()*48-24,z=-17-random()*1.6
    if(Math.abs(x+4)>2)tree(x,z,.7+random()*.8)
  }
  for(let i=0;i<24;i++) tree(-26-random()*4,-2-random()*9,.65+random()*.7)
  for(let i=0;i<14;i++) tree(24+random()*4,-4-random()*8,.6+random()*.85,eastVerge)
  // Short coastal runway, shoulders, edge lamps and painted thresholds.
  k.box('#b5b5a0',0,.035,5,62,.07,5.9)
  k.box(asphalt,0,.09,5,61.6,.09,5.5)
  for(const z of [2.53,7.47]) {
    if(z>5)k.box(cream,0,.15,z,60,.018,.09)
    else for(const [a,b] of [[-30,-25],[-21,14],[18,30]])k.box(cream,(a+b)/2,.15,z,b-a,.018,.09)
    for(let x=-30;x<=30;x+=3){if(z<5&&(Math.abs(x+23)<2||Math.abs(x-16)<2))continue;k.cyl('#d2ad4e',x,.16,z+(z-5)*.16,.105,.27,6);k.cyl('#fff8ca',x,.315,z+(z-5)*.16,.12,.07,6)}
  }
  for(let x=-22;x<=22;x+=4) k.box(cream,x,.15,5,1.8,.025,.14)
  for(const sx of [-21,-17,17,21])for(const sz of [3.55,6.45])k.box(cream,sx,.15,sz,2.2,.02,.32)
  const ends:T.Group[]=[]
  for(const sign of [-1,1]) {
    const end=new T.Group(),marks=new Kit()
    for(let z=3.2;z<7;z+=.52) marks.box(cream,sign*28.4,.16,z,2.6,.024,.24)
    const number=lettering(sign===1?'27':'09','#fff6dc',2.55,1.75)
    number.rotation.order='YXZ';number.rotation.y=sign*Math.PI/2;number.rotation.x=-Math.PI/2;number.position.set(sign*25.3,.16,5);end.add(number);end.add(marks.finish());ends.push(end);group.add(end)
  }
  k.box(taxi,16,.09,.4,3.8,.12,3.7);k.box(taxi,5,.09,-3.7,25.8,.12,4.5)
  k.box(pavement.apron,-3,.06,-6.65,17,.1,1.4)
  k.box(pavement.apron,14.5,.065,-8,10.5,.11,4.1)
  k.box(paint,14.5,.16,-6.8,.12,.015,6.2)
  k.box(paint,16,.16,.65,.13,.015,8.7);k.box(paint,8.95,.16,-3.7,17.9,.015,.13)
  k.box(paint,16,.16,1.85,3.2,.02,.15);k.box('#303c3c',16,.16,2.05,3.2,.02,.1)
  for(let x=14.6;x<17.6;x+=.58)k.box(paint,x,.175,2.24,.36,.02,.12)
  for(const side of [-1,1]){
    k.box(cream,side*4.3,.18,-3.75,.11,.018,3.85)
    k.box(paint,side*3.8,.18,-1.85,1,.018,.14)
  }
  k.box(paint,0,.16,-3.7,1.6,.02,.16);k.box(paint,-.75,.16,-3.7,.16,.02,1.6)
  for(const tz of [-1,1,3])for(const tx of [14.1,17.9])k.cyl('#64b5f6',tx,.2,tz,.09,.18,6)
  for(let x=-9;x<5;x+=1)k.box(cream,x,.17,-1.88,.57,.02,.08)
  for(let x=-22;x<=8;x+=2.5)k.cyl('#6a7b7a',x,.35,-16.8,.05,.65,5)
  k.box('#8b9a98',-7,.52,-16.8,30,.04,.04)
  // Glass curtain wall, modular roof, landside canopy, integrated gate.
  k.box(cream,-4,1.35,-10.3,14,2.7,5.1)
  k.box(glass,-4,1.4,-7.72,13.6,2.07,.14)
  for(let x=-10.7;x<=2.8;x+=1.35) k.box(cream,x,1.44,-7.56,.14,2.35,.17)
  k.box(navy,-4,2.75,-10.25,14.6,.36,5.56)
  for(let i=0;i<4;i++) {
    const x=-9.45+i*3.66
    k.box(cream,x,3,-10.4,3.56,.36,5.55,0,.05)
    if(i===0||i===3)for(let n=-1;n<=1;n++)k.box('#5f8999',x+n*.81,3.28+n*.04,-10.5,.74,.15,2.65,0,.05)
  }
  skylight(k,-4,3.21,-10.36,7.25,4.9,.91)
  for(const side of [-1,1]){
    k.box(navy,-4+side*.61,.93,-7.56,1.14,1.85,.19)
    k.box('#85c6cb',-4+side*.61,.98,-7.43,.91,1.52,.08)
  }
  k.box(orange,-4,1.87,-6.31,3,.18,.12)
  k.box(navy,-4,2.56,-7.42,9.8,.76,.19)
  const sign=lettering('SEABROOK AIRPORT','#fff8e4',8.8,.62);sign.position.set(-4,2.55,-7.31);group.add(sign)
  k.box(cream,-4,1.87,-6.99,11,.16,1.32)
  for(const x of [-9,-4,1])k.box(navy,x,.87,-6.5,.14,1.74,.14)
  k.box('#d9c6a0',2,.3,-6.05,1.25,.6,1.55)
  // Air traffic control cab and antenna.
  k.cyl(cream,-14,2.5,-9,.95,5,8,.76)
  k.cyl(navy,-14,5,-9,1.55,.4,8)
  k.cyl(glass,-14,5.79,-9,1.35,1.23,8,1.2)
  for(let i=0;i<8;i++)k.box(navy,-14+Math.cos(i*Math.PI/4)*1.47,5.79,-9+Math.sin(i*Math.PI/4)*1.47,.105,1.23,.105,-i*Math.PI/4,.21)
  k.cyl(orange,-14,4.63,-9,.84,.29,8)
  k.cyl(cream,-14,6.55,-9,1.78,.33,8)
  k.cyl(navy,-14,6.81,-9,1.05,.23,8)
  k.cyl('#586e70',-14,7.53,-9,.055,1.4);k.oval(orange,-14,8.25,-9,.23,.23,.23)
  // Hangar with ribbed roof and inset rolling door.
  k.box('#d9dfd7',13,1.48,-12.45,7,2.96,4.7)
  k.box(navy,13,1.34,-10.07,5.9,2.47,.12)
  for(let i=0;i<8;i++) k.box('#85a8a6',13,.27+i*.3,-9.98,5.6,.22,.12)
  for(let i=0;i<9;i++) k.box('#f1ecdc',9.55+i*.86,3.08,-12.45,.84,.28,5.1,0,.07)
  // Access road, parked cars and service vehicles.
  serviceRoad(k,-21,-15.4,8,-15.4)
  for(let i=0;i<8;i++){
    const x=-9+i*2.1
    k.box(taxi,x,.07,-13.91,2.1,.13,1.38);k.box(cream,x-.96,.15,-13.91,.06,.02,1.38)
    k.box([orange,navy,cream,'#b5be6d'][i%4],x,.36,-13.93,.79,.45,1.36);k.box(glass,x,.65,-13.91,.68,.27,.77)
  }
  for(const [x,z] of [[-19,-13.7],[-17,-13.7],[-15,-13.7]]) {
    k.box(paint,x,.48,z,1.5,.65,.8);k.box(glass,x+.44,.92,z,.55,.42,.75)
    for(const a of [-.49,.49])for(const b of [-.4,.4])k.oval(asphalt,x+a,.24,z+b,.42,.43,.15)
  }
  // A windsock, small marina and approach buoys anchor the shoreline.
  eastVerge.cyl(cream,27,1.6,-11,.075,3.2)
  const fabric=new Kit()
  for(let i=0;i<5;i++) fabric.box(i%2?cream:orange,.2+i*.34,-i*.065,0,.38,.46-i*.055,.46-i*.055,0,-.16)
  for(let i=0;i<16;i++) k.box('#bc9469',-31+i*.005,-.14,9.6+i*.34,1.8,.25,.3)
  for(const x of [-32,-30])for(const z of [11,14]) k.cyl('#735d4a',x,-.46,z,.13,1.43)
  for(const [x,z] of [[-27,20],[23,19],[39,2],[-42,-10]]) {
    k.cyl(orange,x,-.73,z,.39,.65,8,.6);k.cyl(cream,x,-.28,z,.18,.35,8);k.cyl(orange,x,-.04,z,.16,.17,8)
  }
  // Flat water highlights need neither six box faces nor a shadow pass.
  const glints=new Kit(),quad=new T.PlaneGeometry()
  for(let i=0;i<shore.length;i++){
    const [x,z]=shore[i],[u,v]=shore[(i+1)%shore.length]
    glints.put(quad,'#c1ede0',(x+u)*.551,-.995,(z+v)*.551,Math.hypot(u-x,v-z)*.85,.19,1,-Math.PI/2,0,-Math.atan2(v-z,u-x))
  }
  for(let i=0;i<680;i++) {
    const x=random()*245-122,z=random()*175-87
    if((x/41)**2+(z/25)**2<1.06)continue
    glints.put(quad,i%4?'#87c9c9':'#acdad2',x,-1.11,z,.5+random()*2.5,.075+random()*.14,1,-Math.PI/2)
  }
  const water=glints.finish()
  for(const mesh of water.children)mesh.castShadow=mesh.receiveShadow=false
  group.add(k.finish(),water)
  const extra=new Kit()
  extra.box(cream,5.2,1.45,-9.9,4.4,2.9,4.8);extra.box(glass,5.2,1.5,-7.46,3.8,1.9,.13);extra.box(navy,5.2,3.0,-9.9,4.8,.34,5.2)
  extra.box(cream,5.2,3.34,-10.2,3.2,.36,2.8);extra.box('#7b9eac',5.2,3.55,-10.2,2.2,.18,1.8)
  extra.box(cream,1.6,2.4,-7.1,2.2,1.1,1.1);extra.box(glass,1.6,2.45,-6.52,1.8,.65,.1)
  const annex=extra.finish();group.add(annex)
  const verge=eastVerge.finish(),sock=fabric.finish()
  sock.position.set(27,3.14,-11);verge.add(sock);group.add(verge)
  function breeze(t:number){
    sock.rotation.y=.29*Math.sin(t*2.4)+.1*Math.sin(t*4)
    water.position.x=.18*Math.sin(t*.8)
  }
  let length=0
  function extendRunway(target:number){
    if(target<=length)return
    const paving=new Kit(),delta=target-length
    for(const [i,sign] of [-1,1].entries()){
      const x=sign*(30.8+length+delta/2)
      paving.box('#b8a381',x,-.53,5,delta,1.1,6.5)
      paving.box(asphalt,x,.09,5,delta,.09,5.5)
      for(const z of [2.53,7.47]){
        paving.box(cream,x,.15,z,delta,.018,.09)
        for(let j=2;j<=delta;j+=3)paving.cyl('#fff1a0',sign*(30+length+j),.25,z,.12,.25,6)
      }
      for(let j=1;j<delta;j+=4)paving.box(cream,sign*(24+length+j),.15,5,1.8,.025,.14)
      // Amber approach markings identify heavy extensions, including restored airports.
      for(let j=7;j<target;j+=7)if(j>=length)for(const z of [3.2,6.8])
        paving.box('#ffbc53',sign*(33+j),.16,z,2.4,.025,.32)
      ends[i].position.x=sign*target
    }
    length=target;group.add(paving.finish())
  }
  let signLevel=1
  function setAirportClass(level:number,name:string){
    if(signLevel===level)return
    const texture=sign.material.map!,canvas=texture.image as HTMLCanvasElement,ctx=canvas.getContext('2d')!
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.fillText('SEABROOK · '+name.toUpperCase(),384,69,740)
    texture.needsUpdate=true;signLevel=level
  }
  return {group,breeze,annex,verge,extendRunway,setAirportClass}
}
