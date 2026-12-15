import * as T from 'three'
import {Kit,navy,cream,glass} from './models'
import {stands,type ExpansionGate} from '../simulation/infrastructure'
import type {Airport} from '../simulation/airport'

const coast=[[29,-2],[30,-16],[36,-23],[51,-24],[60,-21],[64,-15],[63,-5],[58,1],[45,2],[34,2]]
function reclaimedLand(){
  const group=new T.Group(),shape=new T.Shape()
  coast.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath()
  const shoreline=new T.ExtrudeGeometry(shape,{depth:1.05,bevelEnabled:false});shoreline.rotateX(-Math.PI/2)
  const island=new T.Mesh(shoreline,new T.MeshStandardMaterial({color:'#d7c39d'}));island.position.y=-1.12;group.add(island)
  const top=new T.ShapeGeometry(shape);top.rotateX(-Math.PI/2)
  const grass=new T.Mesh(top,new T.MeshStandardMaterial({color:'#92bc7a'}));grass.position.y=-.055;grass.receiveShadow=true;group.add(grass)
  const k=new Kit()
  k.box('#869394',37,.09,-3.7,41,.12,4.5);k.box('#ffda81',36.5,.17,-3.7,37,.025,.14)
  k.box('#546569',44,.09,-20,27,.12,2)
  for(let x=32;x<58;x+=3)k.box(cream,x,.16,-20,1.3,.03,.1)
  for(const g of ['A2','A3'] as const){
    const {x,z}=stands[g];k.box('#b8b7a3',x,.06,z,10,.1,8)
    for(const dx of [-4.4,4.4])for(const dz of [-3.5,3.5])k.cyl('#dbad54',x+dx,.37,z+dz,.15,.65)
  }
  for(const [x,z] of [[60,-18],[60,-10],[34,-18],[48,-22]]){
    k.cyl('#896c50',x,.64,z,.17,1.3);k.cyl('#478665',x,1.7,z,1.1,2.1,7,.08)
  }
  group.add(k.finish());return group
}
function stand(id:ExpansionGate){
  const k=new Kit(),{x,z}=stands[id]
  k.box('#899898',x,.13,-11.3,10,.13,14.9);k.box('#ffdb81',x,.21,-9.25,.15,.025,11.1)
  k.box(cream,x,1.1,-21.5,5.4,2.1,1.65);k.box(glass,x,1.21,-20.65,5.1,1.36,.13)
  for(const dx of [-2,-.6,.7,2])k.box(cream,x+dx,1.2,-20.55,.11,1.62,.1)
  k.box(navy,x,2.25,-21.5,5.8,.25,2);k.box(cream,x+2.9,1.35,z-4.6,1.1,.9,3.3)
  for(let j=0;j<4;j++)k.box(cream,x+4.1,.22,z+j*.65,1,.02,.24)
  return k.finish()
}
export function eastApron(){
  const group=new T.Group(),line=new T.BufferGeometry().setFromPoints(coast.map(([x,z])=>new T.Vector3(x,-1.04,z)))
  const outline=new T.LineLoop(line,new T.LineDashedMaterial({color:'#a9d7cb',dashSize:1,gapSize:.8}));outline.computeLineDistances();group.add(outline)
  let owned=false
  const built=new Set<string>()
  function sync(s:Airport){
    if(!s.infrastructure.east)return
    if(!owned){group.add(reclaimedLand());outline.visible=false;owned=true}
    for(const id of ['A2','A3'] as const)if(s.infrastructure.stands[id]&&!built.has(id)){group.add(stand(id));built.add(id)}
  }
  return {group,sync}
}
