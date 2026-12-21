import {clearForPlanting,paveSpine,pavement,serviceRoad,spine} from './airside'
import * as T from 'three'
import {lettering} from './island'
import {concourse} from './concourse'
import {Kit,skylight,navy,cream,glass} from './models'
import {stands,type ExpansionGate} from '../simulation/infrastructure'
import type {Airport} from '../simulation/airport'

const coast=[[29,-2],[30,-16],[33,-25],[51,-26],[60,-25],[64,-15],[63,-5],[58,1],[45,2],[34,2]]
function reclaimedLand(){
  const group=new T.Group(),shape=new T.Shape()
  coast.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath()
  const shoreline=new T.ExtrudeGeometry(shape,{depth:1.05,bevelEnabled:false});shoreline.rotateX(-Math.PI/2)
  const island=new T.Mesh(shoreline,new T.MeshStandardMaterial({color:'#d7c39d'}));island.position.y=-1.12;group.add(island)
  const top=new T.ShapeGeometry(shape);top.rotateX(-Math.PI/2)
  const grass=new T.Mesh(top,new T.MeshStandardMaterial({color:'#92bc7a'}));grass.position.y=-.055;grass.receiveShadow=true;group.add(grass)
  const k=new Kit()
  paveSpine(k,spine.east)
  serviceRoad(k,34,-23.6,59,-23.6)
  for(const g of ['A2','A3'] as const){
    const {x,z}=stands[g];k.box('#b8b7a3',x,.06,z,10,.1,8)
    for(const dx of [-4.4,4.4])for(const dz of [-3.5,3.5])k.cyl('#dbad54',x+dx,.12,z+dz,.15,.015)
  }
  for(const [x,z] of [[60,-18],[60,-10],[34,-18],[47,-17]]){
    if(!clearForPlanting(x,z,1.1))continue
    k.cyl('#896c50',x,.64,z,.17,1.3);k.cyl('#478665',x,1.7,z,1.1,2.1,7,.08)
  }
  group.add(k.finish());return group
}
export function stand(id:ExpansionGate){
  const k=new Kit(),{x,z}=stands[id]
  k.box(pavement.apron,x,.085,-12.35,10,.12,12.8);k.box('#ffdb81',x,.21,-9.25,.15,.025,11.1)
  for(const side of [-1,1]){
    k.box(cream,x+side*4.68,.209,-12.2,.12,.02,11.7)
    k.box('#ffdb81',x+side*1.75,.212,z+.9,3.1,.023,.13)
    k.box(cream,x+side*4.05,.21,-6.2,1.6,.02,.12,-side*.7)
  }
  k.box(glass,x+2.9,1.48,z-4.6,1.15,.31,3.18)
  k.box(cream,x,1.1,-21.5,5.4,2.1,1.65);k.box(glass,x,1.21,-20.65,5.1,1.36,.13)
  for(const dx of [-2,-.6,.7,2])k.box(cream,x+dx,1.2,-20.55,.11,1.62,.1)
  k.box(navy,x,2.25,-21.5,5.8,.25,2);k.box(cream,x+2.9,1.35,z-4.6,1.1,.9,3.3)
  for(let j=0;j<4;j++)k.box(cream,x+4.1,.22,z+j*.65,1,.02,.24)
  return k.finish()
}
export function eastApron(){
  const group=new T.Group(),line=new T.BufferGeometry().setFromPoints(coast.map(([x,z])=>new T.Vector3(x,-1.04,z)))
  const outline=new T.LineLoop(line,new T.LineDashedMaterial({color:'#a9d7cb',dashSize:1,gapSize:.8}));outline.computeLineDistances();group.add(outline)
  const edge=[[57,-2],[64,-4],[61,-26],[62,-40],[90,-41],[94,-39],[96,-27],[94,0],[84,3],[62,2]]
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
      for(const [x,z] of [[65,-13],[92,-9],[92,-22],[65,-30]]){
        if(!clearForPlanting(x,z,.8))continue
        k.cyl('#8f7458',x,.55,z,.14,1.2);k.cyl('#588d72',x,1.5,z,.8,1.9,7,.15)
      }
      k.box('#baac8b',62.25,-.54,-3.7,6.5,1,4.9)
      paveSpine(k,spine.harbor)
      k.box('#baac8b',60.65,-.52,-23.6,4.7,1,2)
      serviceRoad(k,59,-23.6,63.8,-23.6)
      serviceRoad(k,63,-24.4,63,-37.7)
      serviceRoad(k,62.2,-38.5,93,-38.5)
      group.add(k.finish());harbor=true
    }
    const b=s.infrastructure.terminalB
    if(b){
      if(!hall){
        hall=concourse();hall.group.position.x=80;group.add(hall.group)
        const k=new Kit();k.box(cream,77,1.5,-35,22,3,4.4);k.box(glass,77,1.55,-32.74,21,2,.12)
        k.box(navy,77,3.1,-35,22.7,.28,4.9)
        for(const x of [71.6,82.4])skylight(k,x,3.28,-35,10.8,4.4,1.42)
        k.box(navy,77,2,-32.59,10.6,1.2,.12)
        for(let x=67;x<89;x+=2)k.box(cream,x,1.55,-32.62,.12,2.5,.16)
        group.add(k.finish())
        const sign=lettering('HARBOR  ·  TERMINAL B','#fff4dc',10,1.1)
        sign.position.set(77,2,-32.49);group.add(sign)
      }
      hall.sync({rooms:b.rooms,pier:b.pier,secondGate:false},dt,reduced)
      if(b.level===2&&!annex){const k=new Kit();k.box(cream,90,1.6,-35,4,3.2,4.4);k.box(glass,90,1.6,-32.74,3.7,2,.13);k.box(navy,90,3.25,-35,4.4,.25,4.9);annex=k.finish();group.add(annex)}
    }
    for(const id of ['A2','A3','B1','B3'] as const)if(s.infrastructure.stands[id]&&!built.has(id)){group.add(stand(id));built.add(id)}
  }
  return {group,sync}
}
