// Read DOM state without requesting layout. Keep existing text nodes on unchanged ticks.
export function setText(node:Element,value:string){
  if(node.textContent!==value)node.textContent=value
}
export function setHidden(node:HTMLElement,value:boolean){
  if(node.hidden!==value)node.hidden=value
}
export function setDisabled(node:HTMLButtonElement,value:boolean){
  if(node.disabled!==value)node.disabled=value
}
