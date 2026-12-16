import {decode,initial,type Airport} from '../simulation/airport'
export const KEY='airport-billionaire.v1'
const observed=new WeakMap<Airport,string|null>()
const BACKUP=KEY+'.previous'
function parse(raw:string|null){
  try {return raw?decode(JSON.parse(raw)):null}catch{return null}
}
export function load():Airport {
  try {
    const previous=localStorage.getItem(KEY)
    const state=parse(previous)??parse(localStorage.getItem(BACKUP))??initial()
    observed.set(state,previous);return state
  }catch{return initial()}
}
export function save(state:Airport){
  try{
    const next=JSON.stringify(state),previous=localStorage.getItem(KEY)
    if(observed.has(state)&&observed.get(state)!==previous)return false
    if(previous===next)return true
    if(previous&&parse(previous)){
      try{localStorage.setItem(BACKUP,previous)}catch{ /* A quota-limited store may only fit the primary save. */ }
    }
    localStorage.setItem(KEY,next);observed.set(state,next);return true
  }catch{return false}
}
