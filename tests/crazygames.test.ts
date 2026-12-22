import {it,expect,vi} from 'vitest'
import {createCrazyGames,type SDK} from '../src/platform/crazygames'
import {initial,tick} from '../src/simulation/airport'
import {load,save,KEY} from '../src/platform/save'

function host(environment='crazygames'){
  const events:string[]=[]
  let listener:((value:{muteAudio:boolean})=>void)|undefined
  const game={
    settings:{muteAudio:true},
    addSettingsChangeListener(fn:typeof listener){listener=fn},
    loadingStart(){events.push('load')},loadingStop(){events.push('ready')},
    gameplayStart(){events.push('start')},gameplayStop(){events.push('stop')}
  }
  const init=vi.fn(async()=>{events.push('init')})
  const module=vi.fn(()=>game)
  const sdk:SDK={init,environment,get game(){return module()}}
  return {sdk,events,init,module,game,unmute:()=>listener!({muteAudio:false})}
}
it.each(['local','crazygames'])('initializes %s once and emits only playable transitions',async env=>{
  const h=host(env),mute=vi.fn(),loadScript=vi.fn(async()=>h.sdk)
  const adapter=createCrazyGames(loadScript)
  const first=adapter.initialize(mute)
  expect(adapter.initialize(mute)).toBe(first)
  await first
  expect(loadScript).toHaveBeenCalledOnce()
  expect(h.events).toEqual(['init','load'])
  expect(mute).toHaveBeenCalledWith(true)
  h.unmute();expect(mute).toHaveBeenLastCalledWith(false)
  adapter.ready();adapter.ready()
  for(const pause of [false,true,true,false,false])adapter.setBreak(pause)
  await adapter.initialize(mute)
  expect(h.events).toEqual(['init','load','ready','start','stop','start'])
})
it('defers the first playable event until a blocking welcome has cleared',async()=>{
  const h=host(),a=createCrazyGames(async()=>h.sdk)
  await a.initialize(vi.fn())
  a.setBreak(true);a.ready()
  expect(h.events).toEqual(['init','load','ready'])
  a.setBreak(false)
  expect(h.events.at(-1)).toBe('start')
})
it.each(['disabled','unknown','missing','rejected','blocked'])('falls back without touching a module when %s',async reason=>{
  const h=host(reason)
  if(reason==='rejected')h.init.mockRejectedValueOnce(Error('offline'))
  const a=createCrazyGames(async()=>{
    if(reason==='blocked')throw Error('blocked')
    return reason==='missing'?undefined:h.sdk
  })
  await a.initialize(vi.fn())
  a.ready();a.setBreak(true);a.setBreak(false)
  expect(h.module).not.toHaveBeenCalled()
})
it('ignores late initialization after timeout without mutating existing airport saves',async()=>{
  vi.useFakeTimers()
  try{
    const state=initial()
    for(let n=0;n<106;n++)tick(state)
    const writes=vi.fn(),data=JSON.stringify(state)
    vi.stubGlobal('localStorage',{getItem:(key:string)=>key===KEY?data:null,setItem:writes})
    const h=host(),a=createCrazyGames(async()=>h.sdk)
    h.init.mockImplementation(()=>new Promise(resolve=>setTimeout(resolve,4500)))
    const started=a.initialize(vi.fn())
    await vi.advanceTimersByTimeAsync(3000);await started
    a.ready()
    await vi.advanceTimersByTimeAsync(1600)
    expect(h.module).not.toHaveBeenCalled()
    const restored=load()
    expect(restored).toEqual(state)
    expect(save(restored)).toBe(true)
    expect(writes).not.toHaveBeenCalled()
  }finally{vi.useRealTimers();vi.unstubAllGlobals()}
})
it('contains module failures when entering a break',async()=>{
  const h=host(),a=createCrazyGames(async()=>h.sdk)
  h.game.gameplayStop=()=>{throw Error('host unavailable')}
  await a.initialize(vi.fn());a.ready()
  a.setBreak(true);a.setBreak(false)
  expect(h.events).toEqual(['init','load','ready','start'])
})
