import {expect,it} from 'vitest'
import {decode,initial,tick} from '../src/simulation/airport'
it('migrates a flight with no border counters without touching its passenger manifest',()=>{
  const s=initial();tick(s);expect(decode(JSON.parse(JSON.stringify(s)))).toEqual(s)
})
import {port,internationalHub} from './hub'
import {place,remove,upgradeRoom} from '../src/simulation/concourse'
import {dispatch,quote,unlock,purchase,manifest,compatible,models,routes,type Model} from '../src/simulation/fleet'
import {clock} from '../src/simulation/infrastructure'
import {overseas} from '../src/simulation/international'
it('earns permanent Tier 4 before any overseas flight and gates every new route',()=>{
  const s=port()
  expect(s.tier).toBe(3);expect(unlock(s,'azure')).toBe(false)
  expect(place(s,0,'immigration',0,true)).toBe(false)
  expect(place(s,0,'immigration',0,'C')).toBe(true)
  expect(s.tier).toBe(4)
  for(const r of Object.keys(overseas) as (keyof typeof overseas)[]){
    expect(unlock(s,r),r+" "+String(routes[r])).toBe(true);expect(unlock(s,r)).toBe(false)
    const options=(Object.keys(models) as Model[]).filter(m=>compatible(m,r))
    expect(options.length).toBeGreaterThan(0)
    for(const model of options)expect(quote(s,{...s.fleet[0],gate:'C1',route:r,model,condition:0}).net).toBeGreaterThan(0)
  }
  expect(Object.keys(routes)).toHaveLength(17)
  s.reputation.score=10;remove(s,0,'C')
  expect(decode(structuredClone(s))?.tier).toBe(4)
})
it('persists partial border clearance and settles only the international manifest',()=>{
  let s=internationalHub();unlock(s,'azure')
  place(s,1,'duty',0,'C')
  const id=s.nextId;purchase(s,'skyline',id)
  expect(dispatch(s,id,'C1','azure')).toBe(true)
  expect(remove(s,0,'C')).toBe(false)
  expect(quote(s,{...s.fleet.at(-1)!,route:'metro'}).duty).toBe(0)
  let saved=false
  for(let n=0;n<6000&&!s.internationalFlights;n++){
    tick(s)
    const a=s.fleet.at(-1)!,f=clock(s,'C1')
    if(a.clearance&&a.clearance.admitted<manifest(a)*10){
      expect(f.phase).toBe('BOARDING')
      if(!saved){s=decode(structuredClone(s))!;expect(upgradeRoom(s,0,1,'C')).toBe(true);saved=true}
    }
    if(f.phase==='PUSHBACK')expect(a.clearance?.admitted).toBe(manifest(a)*10)
  }
  expect(saved).toBe(true);expect(s.internationalFlights).toBe(1)
  const receipt=s.book.recent.find(e=>e.receipt?.tail===id)!.receipt!
  expect(receipt.duty).toBe(receipt.pax*20)
  expect(decode(structuredClone(s))?.book).toEqual(s.book)
})
