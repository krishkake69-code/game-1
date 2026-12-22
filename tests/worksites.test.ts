import {it,expect} from 'vitest'
import {Scene,InstancedMesh} from 'three'
import {initial,tick,upgrade,decode} from '../src/simulation/airport'
import {openGate} from '../src/simulation/concourse'
import {beginBuild,buildSeconds} from '../src/simulation/building'
import {worksites,stage} from '../src/rendering/sites'
import {hub} from './hub'

function fixture(){
  const scene=new Scene(),draw=worksites(scene)
  const batches=()=>scene.children as InstancedMesh[]
  const pose=()=>batches().flatMap(m=>m.visible?[...m.instanceMatrix.array.slice(0,m.count*16)]:[])
  return {draw,batches,pose}
}
it('keeps a live runway empty until clear and removes machines on one paid completion',()=>{
  const s=initial(),v=fixture()
  s.cash=40000;upgrade(s)
  expect(beginBuild(s,'runway',14000)).toBe(true)
  expect(beginBuild(s,'runway',14000)).toBe(false)
  v.draw(s);expect(v.pose()).toHaveLength(0)
  for(let i=0;i<220;i++)tick(s)
  v.draw(s)
  expect(v.pose().length).toBeGreaterThan(200)
  expect(s.infrastructure.runway??1).toBe(1)
  for(let i=0;i<350;i++)tick(s)
  v.draw(s)
  expect(s.infrastructure.runway).toBe(2)
  expect(v.pose()).toHaveLength(0)
  expect(s.book.recent.filter(e=>e.amount===-14000)).toHaveLength(1)
  expect(s.book.recent.filter(e=>e.label.startsWith('Complete ·'))).toHaveLength(1)
})
it('reconstructs reclamation poses through reload, pause and two ticks per frame',()=>{
  const s=hub(),v=fixture()
  s.cash=100000
  expect(beginBuild(s,'sound-bank',35000)).toBe(true)
  expect(beginBuild(s,'room-A-0-kiosk-0',1600)).toBe(true)
  v.draw(s,0,56)
  const both=v.pose()
  v.draw(s,0,56,false,x=>x<20,true)
  expect(v.pose().length).toBeGreaterThan(100)
  expect(v.pose().length).toBeLessThan(both.length)
  const batch=v.batches()[0]
  for(let n=0;n<225;n++)tick(s)
  v.draw(s)
  const saved=decode(structuredClone(s))!
  expect(saved.construction).toHaveLength(1)
  const copy=fixture()
  copy.draw(saved)
  expect(copy.pose()).toEqual(v.pose())
  const version=batch.instanceMatrix.version
  for(let i=0;i<60;i++)v.draw(s)
  expect(batch.instanceMatrix.version).toBe(version)
  for(let n=0;n<20;n++){
    tick(s);v.draw(s)
    if(n%2){tick(saved);tick(saved);copy.draw(saved)}
  }
  expect(copy.pose()).toEqual(v.pose())
  expect(batch).toBe(v.batches()[0])
  expect(v.batches()).toHaveLength(2)
  expect(v.batches().every(m=>!m.castShadow)).toBe(true)
})
it('builds distinct structural stages with a moving hook, quiet mode and visible low graphics crew',()=>{
  const s=initial(),v=fixture()
  s.flights=1;s.cash=100000
  upgrade(s);openGate(s)
  for(const [id,cost] of [['build-east',12000],['harbor-land',16000]] as const){
    expect(beginBuild(s,id,cost)).toBe(true)
    for(let i=0;i<buildSeconds(id)*10;i++)tick(s)
  }
  expect(beginBuild(s,'harbor-terminal',22000)).toBe(true)
  const counts:number[]=[]
  for(const target of [.08,.35,.69,.96]){
    while(s.construction![0].left>650*(1-target))tick(s)
    v.draw(s,0,16)
    counts.push(v.batches()[0].count)
    expect(v.pose().length).toBeGreaterThan(128)
    if(stage(target)==='foundation'){
      const first=v.pose()
      tick(s);v.draw(s,0,16)
      expect(v.pose()).not.toEqual(first)
      v.draw(s,0,56,true)
      const quiet=v.pose().slice(0,-16)
      for(let n=0;n<3;n++)tick(s)
      v.draw(s,0,56,true)
      expect(v.pose().slice(0,-16)).toEqual(quiet)
    }
  }
  expect(new Set(counts).size).toBe(4)
})

it('retains essential crew on Low, culls invisible jobs and bounds simultaneous site batches',()=>{
  const s=hub(),v=fixture()
  expect(beginBuild(s,'sound-bank',35000)).toBe(true)
  expect(beginBuild(s,'room-A-0-kiosk-0',1600)).toBe(true)
  expect(beginBuild(s,'room-B-1-kiosk-1',1600)).toBe(true)
  const counts:number[]=[]
  for(const quality of [16,32,56]){
    v.draw(s,.5,quality)
    counts.push(v.pose().length/16)
  }
  expect(counts[0]).toBeGreaterThan(40)
  expect(counts[1]).toBeGreaterThan(counts[0])
  expect(counts[2]).toBeGreaterThan(counts[1])
  v.draw(s,.5,56,false,()=>false,true)
  expect(v.pose()).toHaveLength(0)
  const begin=performance.now()
  for(let frame=0;frame<600;frame++)v.draw(s,frame%6/6,56,false,()=>true,true)
  console.info('Three sites · parts by preset',counts,'forced CPU update ms',(performance.now()-begin)/600)
  expect(v.batches()).toHaveLength(2)
  expect(v.pose().length).toBe(counts[2]*16)
})
