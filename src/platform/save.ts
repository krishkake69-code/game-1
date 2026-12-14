import {initial,restore,type Airport} from '../simulation/airport'
export const KEY='airport-billionaire.v1'
export function load(): Airport {
  try { const s:unknown=JSON.parse(localStorage.getItem(KEY)??'null'); return restore(s) } catch { /* Storage may be unavailable. */ }
  return initial()
}
export function save(state:Airport) {
  try { localStorage.setItem(KEY,JSON.stringify(state)); return true } catch { return false }
}
