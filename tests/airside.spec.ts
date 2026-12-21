import {expect,test} from '@playwright/test'
import {initial,decode,tick,upgrade,type Airport} from '../src/simulation/airport'
import {openGate} from '../src/simulation/concourse'
import {beginBuild} from '../src/simulation/building'
import {buildHarbor} from '../src/simulation/infrastructure'
import {KEY} from '../src/platform/save'
import {hub} from './hub'

// Actual WebGL captures from deterministic throwaway saves. Review alongside
// the existing presentation and physical hangar sequences at full resolution.
test('inspect both starter stands and active marine, terminal and paving crews',async({page},info)=>{
  test.setTimeout(240000)
  await page.setViewportSize({width:1920,height:1080})
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  const samples:Record<string,string>={}
  function snapshot(s:Airport,name:string){
    const data=JSON.stringify(s)
    expect(decode(JSON.parse(data))).not.toBeNull()
    samples[name]=data
  }
  const s=initial()
  s.cash=125000;s.flights=1;upgrade(s);openGate(s)
  for(let i=0;i<2200;i++){
    tick(s)
    for(const [key,f] of [['A1',s],['B2',s.secondary]] as const){
      if(f.phase==='TAXI_TO_GATE'&&f.ticks===48||f.phase==='PUSHBACK'&&f.ticks===11||f.phase==='PARKED'&&f.ticks===1){
        const id=key+'-'+f.phase
        if(!samples[id])snapshot(s,id)
      }
    }
  }
  expect(Object.keys(samples)).toHaveLength(6)
  expect(beginBuild(s,'build-east',12000)).toBe(true)
  for(let i=0;i<210;i++)tick(s)
  snapshot(s,'reclaim')
  for(let i=0;i<250;i++)tick(s)
  expect(buildHarbor(s,'land')).toBe(true)
  expect(beginBuild(s,'harbor-terminal',22000)).toBe(true)
  for(let i=0;i<345;i++)tick(s)
  snapshot(s,'crane')
  for(let i=0;i<320;i++)tick(s)
  expect(s.infrastructure.terminalB).toBeDefined()
  snapshot(s,'finished')
  const h=hub()
  expect(beginBuild(h,'sound-bank',35000)).toBe(true)
  for(let n=0;n<460;n++)tick(h)
  expect(beginBuild(h,'sound-pave',155000)).toBe(true)
  for(let n=0;n<536;n++)tick(h)
  snapshot(h,'roller')
  await page.addInitScript(({key,frames})=>{
    const data=frames[new URL(location.href).searchParams.get('frame')!]
    if(data)localStorage.setItem(key,data)
  },{key:KEY,frames:samples})
  for(const id of Object.keys(samples)){
    await page.goto('/?profile&frame='+id)
    await page.locator('#pause').click()
    await expect(page.locator('#world')).toHaveAttribute('data-draw-calls',/^[1-9]/)
    const [right,down,zoom]=id==='roller'?[10,11,7]:id==='crane'||id==='finished'?[21,-5,6]:
      id==='reclaim'?[31,6,2]:id.startsWith('B2')?[-9,-2,4]:[4,4,3]
    for(let n=0;n<Math.abs(right);n++)await page.keyboard.press(right>0?'d':'a')
    for(let n=0;n<Math.abs(down);n++)await page.keyboard.press(down>0?'s':'w')
    await page.locator('#cameraToggle').click()
    for(let n=0;n<zoom;n++)await page.locator('#plus').click()
    await page.locator('#cameraToggle').click()
    await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await page.screenshot({path:info.outputPath(id+'.png')})
  }
  expect(errors).toEqual([])
})
