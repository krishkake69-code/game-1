import {afterEach,expect,it,vi} from 'vitest'
import {readPreferences,storePreferences} from '../src/platform/preferences'
import {concourse} from '../src/rendering/concourse'
import {initial} from '../src/simulation/airport'
import {place} from '../src/simulation/concourse'
afterEach(()=>vi.unstubAllGlobals())
it('round trips audio, graphics and accessibility choices independently of airport saves',()=>{
  const data=new Map<string,string>()
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k),setItem:(k:string,v:string)=>data.set(k,v)})
  const p=readPreferences(true)
  expect(p.reducedMotion).toBe(true);expect(p.muted).toBe(true)
  Object.assign(p,{muted:false,quality:'Low',volume:21,reducedMotion:false,dayCycle:true})
  storePreferences(p);expect(readPreferences(true)).toEqual(p)
  data.forEach((_,k)=>data.set(k,'{'));expect(readPreferences(false).muted).toBe(true)
})
it('animates a committed bay once and loads a saved bay at full size',()=>{
  const s=initial(),hall=concourse()
  hall.sync(s);expect(place(s,0,'baggage',1)).toBe(true)
  const saved=JSON.stringify(s);hall.sync(s)
  const item=hall.group.children.at(-1)!
  expect(item.scale.x).toBeLessThan(1);hall.sync(s,.1,true);expect(item.scale.x).toBe(1)
  for(let i=0;i<60;i++)hall.sync(s)
  const restored=concourse();restored.sync(s);expect(restored.group.children.at(-1)!.scale.x).toBe(1)
  expect(JSON.stringify(s)).toBe(saved)
})

it('defaults the FPS display off for legacy settings and persists an explicit choice',()=>{
  let saved='{"muted":false,"volume":32,"quality":"High"}'
  vi.stubGlobal('localStorage',{getItem:()=>saved,setItem:(_:string,v:string)=>{saved=v}})
  const prefs=readPreferences(false)
  expect(prefs.showFps).toBe(false)
  storePreferences({...prefs,showFps:true})
  expect(readPreferences(false)).toMatchObject({showFps:true,muted:false,volume:32,quality:'High'})
})
