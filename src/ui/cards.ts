import {icon} from './icons'

const scenes={
  island:'<path fill="#eac98f" d="M3 33 30 18 67 32 39 52 10 44Z"/><path fill="#79b96a" d="M4 29 31 14 67 28 39 47 10 39Z"/><path fill="#f6efcf" d="M12 31 30 21 56 29 38 40Z"/><path stroke="#204f53" stroke-width="2" d="M35 30V6"/><path fill="#f58142" d="M36 6 55 12 36 17Z"/><path fill="#228063" d="m12 27 5-14 6 15-5 4Z"/>',
  runway:'<path fill="#77ac71" d="M1 34 53 7 71 21 18 50Z"/><path fill="#335062" d="M2 33 54 7 69 18 17 45Z"/><path stroke="white" stroke-width="2" stroke-dasharray="6 4" d="M13 36 61 12"/><path stroke="#ffdc79" stroke-width="2" d="m11 30 9 8m32-27 9 7"/>',
  terminal:'<path fill="#216468" d="M6 21 44 10 65 19V36L27 49 6 39Z"/><path fill="#52adba" d="M27 31 65 19V36L27 49Z"/><path fill="#fff5dc" d="M2 19 45 6 69 18 26 33Z"/><path fill="#74c3c8" d="M18 19 44 11 54 16 28 24Z"/><path stroke="#f5ebcf" stroke-width="2" d="M32 30v15m8-17v15m9-18v15m8-18v15"/><path fill="#ff984d" d="m35 36 16-5 9 5-16 6Z"/>',
  gate:'<path fill="#8cb6b2" d="M1 32 37 13 71 29 33 51Z"/><path fill="none" stroke="#ffee9c" stroke-width="2" d="M11 34 38 19 61 30 34 45Z"/><path fill="#fffaf0" d="m22 12 5 1 12 11 21-3 4 3-19 6 6 8 9 1 1 3-10 2-7-1 1-4-7-7-10 11-5-2 9-14-10-10Z"/><path fill="#f7863e" d="m46 39 2-10 4 3 1 9Z"/>',
  shop:'<path fill="#20636a" d="M11 20h49v26H11Z"/><path fill="#91dbd3" d="M16 26h14v19H16zm19 0h20v13H35z"/><path fill="#fff3d9" d="M6 22 13 8h45l8 14v5H6Z"/><path fill="#f58345" d="M6 22 13 8h8l-5 14v5H6zm20 0 2-14h8v19H26zm20 0L44 8h8l4 14v5H46Z"/>'
}
export type Art=keyof typeof scenes
export function picture(art:Art){
  return '<svg class="miniArt" aria-hidden="true" viewBox="0 0 72 56">'+scenes[art]+'</svg>'
}
export const dollars=(n:number)=>'$'+n.toLocaleString('en-US')
export function advanced(body:string,key:string,title='Advanced details'){
  return body?'<details class="extra" data-extra="'+key+'"><summary>'+title+'</summary>'+body+'</details>':''
}
export function projectCard(art:Art,name:string,state:string,benefit:string,action:string,details='',why='',shortcut=''){
  return '<article class="projectCard"><div class="projectHead">'+picture(art)+'<div><small>'+state+'</small><h3>'+name+
    '</h3><p>'+benefit+'</p></div></div>'+(why?'<div class="need">'+icon('focus')+why+'</div>':'')+
    (action||shortcut?'<div class="purchaseRow">'+action+shortcut+'</div>':'')+advanced(details,art+'-'+name)+'</article>'
}
export function shortfall(cash:number,price:number){
  return cash<price?'Need '+dollars(price-cash)+' more':''
}
