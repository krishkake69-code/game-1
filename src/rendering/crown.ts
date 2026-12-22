import {ground,districts} from '../config/airfield'
import {clearForPlanting,paveSpine,serviceRoad,spine,frontage,slab,pavement} from './airside'
import * as T from 'three'
import {Kit,skylight,cream,navy,glass,orange} from './models'
import {stand} from './eastApron'
import {concourse} from './concourse'
import {lettering} from './island'
import {gateIds,stands,type ExpansionGate} from '../config/airfield'
import type {Airport} from '../simulation/airport'

function outline(left:number,right:number){
  const line=new T.LineLoop(new T.BufferGeometry().setFromPoints([[left,-45],[left,2],[right,2],[right,-45]].map(([x,z])=>new T.Vector3(x,-1,z))),
    new T.LineDashedMaterial({color:'#c4e8d9',dashSize:1,gapSize:.8}))
  line.computeLineDistances();return line
}
function platform(left:number,right:number){
  const k=new Kit(),mid=(left+right)/2,width=right-left
  k.box('#c9b18e',mid,-.64,-21.5,width,1.08,47)
  k.box('#96bc79',mid,-.08,-21.5,width,.13,46.9)
  paveSpine(k,left===96?spine.crown:spine.logistics)
  serviceRoad(k,left,ground.accessZ,right,ground.accessZ)
  frontage(k,left,right)
  if(left===districts.logistics[0]){
    serviceRoad(k,190,-22.05,190,-42.85)
    slab(k,pavement.apron,163,188,-25.5,-22.06)
    for(let x=165;x<188;x+=3)k.box(cream,x,.17,-23.9,.08,.02,2.7)
  }
  for(let x=left+4;x<right;x+=7){
    if(clearForPlanting(x,-19,1)){
      k.box(navy,x,1.55,-19,.11,3,.11)
      k.box('#ffefaf',x,3,-19,.7,.24,.4)
    }
    if(x<117||x>164&&x<188)k.cyl('#4c8669',x,1,-40.5,.9,2,7,.2)
  }
  return k.finish()
}
function crownHall(){
  const group=new T.Group(),k=new Kit()
  k.box(cream,141,1.85,-34.4,33,3.7,5.4)
  k.box(glass,141,1.97,-31.6,32.8,2.95,.3)
  for(let i=-8;i<=8;i++){
    k.box(cream,141+i*2,1.96,-31.35,.15,3.5,.24)
    k.box(navy,141+i*2,3.9,-34.2,2,.4,6.9)
    k.box('#70b6bb',141+i*2,4.17,-34.4,1.78,.19,3.4)
  }
  skylight(k,141,4.36,-34.4,16.5,6.1,2.55)
  for(const side of [-1,1])skylight(k,141+side*12.5,4.28,-34.4,8.4,5.2,1.15)
  k.box(cream,141,4.26,-31.1,35,.3,.8)
  k.box(navy,141,3.2,-31,18,1.45,.45)
  k.box(orange,141,1.4,-30.9,9,.25,1.5)
  const sign=lettering('CROWN   /   TERMINAL C',cream,16,1.35)
  sign.position.set(141,3.2,-30.74);group.add(sign,k.finish());return group
}
export function crownDistrict(){
  const group=new T.Group(),site=outline(96,161),freight=outline(161,192)
  group.add(site,freight)
  let warehouse=0,hangar=0
  const made=new Set<ExpansionGate>()
  const plots=gateIds.filter((g):g is ExpansionGate=>stands[g].x>98)
  let pad=false,outer=false,hall:ReturnType<typeof concourse>|undefined,wing=false
  function sync(s:Airport,dt:number,reduced:boolean,preview:boolean){
    const i=s.infrastructure,h=i.terminalC
    site.visible=(!!i.sound||preview)&&!pad;freight.visible=(pad||preview)&&!outer
    if(!i.crown)return
    if(!pad){group.add(platform(96,161));pad=true;site.visible=false}
    if(i.logistics&&!outer){group.add(platform(161,192));outer=true;freight.visible=false}
    for(const g of plots)if(i.stands[g]&&!made.has(g)){group.add(stand(g));made.add(g)}
    for(const key of ['warehouse','hangar'] as const){
      const level=s.cargo?.[key]??0,previous=key==='warehouse'?warehouse:hangar
      if(level<=previous)continue
      const x=key==='warehouse'?182:169,k=new Kit()
      if(!previous){
        k.box(cream,x,2.7,-31,11.8,5.4,11)
        k.box(navy,x,5.5,-31,12.25,.38,11.6)
        const doors=key==='warehouse'?3:1
        for(let d=0;d<doors;d++){
          const dx=x+(d-(doors-1)*.5)*3.45
          k.box(navy,dx,2,-25.4,9/doors,4,.34)
          for(let n=0;n<6;n++)k.box(glass,dx,.6+n*.6,-25.18,8.5/doors,.52,.15)
          k.box(orange,dx,4.15,-25.18,9/doors,.28,.3)
          for(const side of [-1,1])k.box('#f3cb66',dx+side*4/doors,.63,-25,.21,1.25,.25)
          if(doors===3)k.box('#cd9964',dx,.56,-24,1.6,1,1.3)
        }
        const sign=lettering(key==='warehouse'?'FREIGHT':'ENGINEERING',navy,9,.9)
        sign.position.set(x,4.87,-25.25);group.add(sign)
      }
      for(let n=previous;n<level;n++)k.box('#598895',x-3+n*3,5.79,-31,2.55,.22,8)
      group.add(k.finish())
      if(key==='warehouse')warehouse=level
      else hangar=level
    }
    if(!h)return
    if(!hall){hall=concourse(false);hall.group.position.set(142,0,ground.concourseShift);const main=crownHall();main.position.z=ground.concourseShift;group.add(hall.group,main)}
    hall.sync({rooms:h.rooms,pier:h.pier,secondGate:false},dt,reduced)
    if(h.level===2&&!wing){
      const k=new Kit()
      for(const x of [121.5,159.5]){
        k.box(cream,x,2,-34,5,4,5);k.box(glass,x,2,-31.44,4.5,3,.24)
        k.box(navy,x,4.1,-34,5.6,.38,5.7);k.box(orange,x,4.45,-34,3,.4,3)
      }
      const extension=k.finish();extension.position.z=ground.concourseShift;group.add(extension);wing=true
    }
  }
  return {group,sync}
}
