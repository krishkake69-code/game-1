export const presets={
  Auto:{ratio:1.25,maxPeople:32,shadows:true,shadowHz:20,showVehicles:true},
  Low:{ratio:1,maxPeople:16,shadows:false,shadowHz:0,showVehicles:true},
  Medium:{ratio:1.25,maxPeople:32,shadows:true,shadowHz:20,showVehicles:true},
  High:{ratio:1.5,maxPeople:56,shadows:true,shadowHz:30,showVehicles:true}
}
export type Quality=keyof typeof presets
export interface Preferences{quality:Quality;showFps:boolean;volume:number;muted:boolean;reducedMotion:boolean;dayCycle:boolean}
const key='seabrook.presentation.v1'
export function readPreferences(systemMotion:boolean):Preferences{
  const defaults:Preferences={quality:'Medium',showFps:false,volume:40,muted:true,reducedMotion:systemMotion,dayCycle:false}
  try{
    const p=JSON.parse(localStorage.getItem(key)??'null')
    if(!p)return defaults
    return {quality:Object.hasOwn(presets,p.quality)?p.quality:defaults.quality,
      showFps:p.showFps===true,volume:Number.isInteger(p.volume)&&p.volume>=0&&p.volume<=100?p.volume:defaults.volume,
      muted:typeof p.muted==='boolean'?p.muted:true,
      reducedMotion:typeof p.reducedMotion==='boolean'?p.reducedMotion:systemMotion,dayCycle:p.dayCycle===true}
  }catch{return defaults}
}
export function storePreferences(p:Preferences){try{localStorage.setItem(key,JSON.stringify(p))}catch{/* Preferences remain active in this tab. */}}
