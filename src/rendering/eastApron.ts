import {ground,districts} from '../config/airfield'
import {clearForPlanting,paveSpine,pavement,serviceRoad,spine,slab,frontage,deck} from './airside'
import * as T from 'three'
import {lettering} from './island'
import {concourse} from './concourse'
import {Kit,skylight,navy,cream,glass} from './models'
import {stands,type ExpansionGate} from '../simulation/infrastructure'
import type {Airport} from '../simulation/airport'

const coast=[[29,-2],[29,-20],[32,-25],[51,-26],[60,-25],[60,-1],[45,2],[34,2]]
function reclaimedLand(){
  const group=new T.Group(),shape=new T.Shape()
  coast.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath()
  const shoreline=new T.ExtrudeGeometry(shape,{depth:1.05,bevelEnabled:false});shoreline.rotateX(-Math.PI/2)
  const island=new T.Mesh(shoreline,new T.MeshStandardMaterial({color:'#d7c39d'}));island.position.y=-1.12;group.add(island)
  const top=new T.ShapeGeometry(shape);top.rotateX(-Math.PI/2)
  const grass=new T.Mesh(top,new T.MeshStandardMaterial({color:'#92bc7a'}));grass.position.y=-.055;grass.receiveShadow=true;group.add(grass)
  const k=new Kit()
  paveSpine(k,spine.east)
  // Follow the back of the service hangar on a supported quay.
  serviceRoad(k,13.98,-16.55,13.98,-20.45)
  serviceRoad(k,13.18,ground.roadZ,30,ground.roadZ)
  frontage(k,30,districts.east[1])
  for(const [x,z] of [[60,-18],[60,-10],[34,-18],[47,-17]]){
    if(!clearForPlanting(x,z,1.1))continue
    k.cyl('#896c50',x,.64,z,.17,1.3);k.cyl('#478665',x,1.7,z,1.1,2.1,7,.08)
  }
  group.add(k.finish());return group
}
export function stand(id:ExpansionGate){
  const k=new Kit(),{x,z}=stands[id]
  slab(k,pavement.apron,x-6.3,x+6.3,ground.outerBack,ground.spineZ-ground.halfLane)
  k.box(pavement.guide,x,.185,-9.35,.15,.016,11.3)
  for(const side of [-1,1]){
    k.box(cream,x+side*5.92,.17,-13.7,.1,.015,12.5)
    k.box(pavement.guide,x+side*1.45,.18,z,2.7,.018,.13)
    k.box(cream,x+side*5.1,.17,-7.93,1.9,.015,.12,-side*.77)
  }
  // Pedestrians cross behind the aircraft. Cargo stands leave a full loading lane.
  if(id!=='C4'&&id!=='C5'){
    k.box(cream,x-5.22,1.06,-18.4,1.15,2.1,3.15)
    k.box(glass,x-5.22,1.32,-18.4,1.2,.8,2.94)
    k.box(navy,x-5.22,2.2,-18.4,1.34,.25,3.5)
    for(let j=0;j<4;j++)k.box(cream,x-5.22,.2,-20+j*.36,1,.015,.18)
  }
  return k.finish()
}
export function eastApron(){
  const group=new T.Group(),line=new T.BufferGeometry().setFromPoints(coast.map(([x,z])=>new T.Vector3(x,-1.04,z)))
  const outline=new T.LineLoop(line,new T.LineDashedMaterial({color:'#a9d7cb',dashSize:1,gapSize:.8}));outline.computeLineDistances();group.add(outline)
  const edge=[[60,-1],[60,-25],[61,-44.9],[92,-45.4],[96,-45],[96,0],[84,3],[65,2]]
  const plotLine=new T.BufferGeometry().setFromPoints(edge.map(([x,z])=>new T.Vector3(x,-1.01,z)))
  const harborPlot=new T.LineLoop(plotLine,outline.material)
  harborPlot.computeLineDistances();group.add(harborPlot);harborPlot.visible=false
  let harbor=false,hall:ReturnType<typeof concourse>|undefined,annex:T.Group|undefined
  let owned=false
  const built=new Set<string>()
  function sync(s:Airport,dt=.016,reduced=false){
    outline.visible=!s.infrastructure.east&&(s.secondGate||s.level===2)
    if(!s.infrastructure.east){
      outline.material.color.set(s.secondGate&&s.level===2?'#fff093':'#a9d7cb')
      return
    }
    harborPlot.visible=!s.infrastructure.harbor
    if(!owned){group.add(reclaimedLand());outline.visible=false;owned=true}
    if(s.infrastructure.harbor&&!harbor){
      const k=new Kit()
      const shape=new T.Shape()
      edge.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath()
      const rock=new T.ExtrudeGeometry(shape,{depth:1.13,bevelEnabled:false});rock.rotateX(-Math.PI/2)
      const shore=new T.Mesh(rock,new T.MeshStandardMaterial({color:'#b9a589'}));shore.position.y=-1.16;group.add(shore)
      const sod=new T.ShapeGeometry(shape);sod.rotateX(-Math.PI/2)
      const grass=new T.Mesh(sod,new T.MeshStandardMaterial({color:'#91b67f'}));grass.receiveShadow=true;group.add(grass)
      for(const [x,z] of [[65,-13],[92,-10],[94,-27],[65,-30]]){
        if(!clearForPlanting(x,z,.8))continue
        k.cyl('#8f7458',x,.55,z,.14,1.2);k.cyl('#588d72',x,1.5,z,.8,1.9,7,.15)
      }
      paveSpine(k,spine.harbor)
      frontage(k,60,96)
      serviceRoad(k,63,-22.05,63,-42.85)
      serviceRoad(k,62.2,ground.accessZ,96,ground.accessZ)
      group.add(k.finish());harbor=true
    }
    const b=s.infrastructure.terminalB
    if(b){
      if(!hall){
        hall=concourse(false);hall.group.position.set(80,0,ground.concourseShift);group.add(hall.group)
        const k=new Kit();k.box(cream,77,1.5,-35,22,3,4.4);k.box(glass,77,1.55,-32.74,21,2,.12)
        k.box(navy,77,3.1,-35,22.7,.28,4.9)
        for(const x of [71.6,82.4])skylight(k,x,3.28,-35,10.8,4.4,1.42)
        k.box(navy,77,2,-32.59,10.6,1.2,.12)
        for(let x=67;x<89;x+=2)k.box(cream,x,1.55,-32.62,.12,2.5,.16)
        const building=k.finish();building.position.z=ground.concourseShift;group.add(building)
        const sign=lettering('HARBOR  ·  TERMINAL B','#fff4dc',10,1.1)
        sign.position.set(77,2,-32.49+ground.concourseShift);group.add(sign)
      }
      hall.sync({rooms:b.rooms,pier:b.pier,secondGate:false},dt,reduced)
      if(b.level===2&&!annex){const k=new Kit();k.box(cream,90,1.6,-35,4,3.2,4.4);k.box(glass,90,1.6,-32.74,3.7,2,.13);k.box(navy,90,3.25,-35,4.4,.25,4.9);annex=k.finish();annex.position.z=ground.concourseShift;group.add(annex)}
    }
    for(const id of ['A2','A3','B1','B3'] as const)if(s.infrastructure.stands[id]&&!built.has(id)){group.add(stand(id));built.add(id)}
  }
  return {group,sync}
}
