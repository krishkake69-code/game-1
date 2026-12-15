import {describe,it,expect} from 'vitest'
import {Box3,InstancedMesh} from 'three'
import {aircraft,disposeAircraft} from '../src/rendering/models'
import {models,type Model} from '../src/simulation/fleet'
describe('procedural fleet',()=>{it('uses five distinct geometric assemblies that fit the apron',()=>{
  const signatures=new Set<string>();let maxTriangles=0,maxBatches=0
  for(const m of Object.keys(models) as Model[]){
    const group=aircraft('#43727a',m),bounds=new Box3().setFromObject(group)
    const count=group.children.reduce((n,child)=>n+(child as InstancedMesh).count,0)
    maxTriangles=Math.max(maxTriangles,group.children.reduce((total,c)=>{const m=c as InstancedMesh;return total+m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3},0));maxBatches=Math.max(maxBatches,group.children.length)
    signatures.add([bounds.max.x,bounds.max.y,bounds.max.z,count].join('/'))
    expect(bounds.max.z).toBeLessThan(4.4);disposeAircraft(group)
  }
  console.info('Largest airframe geometry budgets',{maxTriangles,maxBatches})
  expect(signatures.size).toBe(5)
})})
