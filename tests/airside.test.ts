import {expect,it,vi} from 'vitest'
import {Color,InstancedMesh,Matrix4,Vector3} from 'three'
import {clearForPlanting,pavement,spine} from '../src/rendering/airside'
import {airfield} from '../src/rendering/island'
import {eastApron} from '../src/rendering/eastApron'
import {crownDistrict} from '../src/rendering/crown'
import {soundBank} from '../src/rendering/sound'
import {maximum} from './maximum'
import {hub} from './hub'
import {initial} from '../src/simulation/airport'

it('reserves both thresholds, full wing clearance at bends, future stands and the service approach',()=>{
  for(const [x,z] of [[-31,5],[-30,7],[-43,9],[45,1],[-27,-3],[40,-11],[14,-13],[98,12],[170,-14],[145,26]]){
    expect(clearForPlanting(x,z,.5)).toBe(false)
  }
  expect(clearForPlanting(-30,-10,.9)).toBe(true)
})
it('checks planted tree crowns and pavement in real district batches at each airport size',()=>{
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillText(){}})})})
  try{
    for(const fixture of [initial,hub,maximum]){
      const s=fixture(),base=airfield(),east=eastApron(),outer=crownDistrict(),bank=soundBank()
      base.extendRunway([0,0,7,14][s.infrastructure.runway??1])
      east.sync(s);outer.sync(s,0,true,false);bank.sync(s.infrastructure,false)
      const colors=new Set<string>(),c=new Color(),m=new Matrix4(),p=new Vector3()
      let count=0
      for(const section of [base,east,bank,outer]){
        section.group.updateMatrixWorld()
        section.group.traverse(o=>{
          if(!(o instanceof InstancedMesh)||!o.instanceColor)return
          for(let i=0;i<o.count;i++){
            o.getColorAt(i,c)
            const color='#'+c.getHexString()
            colors.add(color)
            if(!['#397d62','#579065','#438467','#916b52','#478665','#588d72','#4c8669'].includes(color))continue
            o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);p.setFromMatrixPosition(m)
            expect(clearForPlanting(p.x,p.z,color==='#916b52'?1.7:Math.hypot(...m.elements.slice(0,3)))).toBe(true)
            count++
          }
        })
      }
      expect(count).toBeGreaterThan(10)
      for(const shade of Object.values(pavement))expect(colors.has(shade)).toBe(true)
    }
  }finally{vi.unstubAllGlobals()}
})
it('joins adjoining taxiway slabs exactly once',()=>{
  const slabs=Object.values(spine)
  for(let i=1;i<slabs.length;i++)expect(slabs[i][0]).toBe(slabs[i-1][1])
})
