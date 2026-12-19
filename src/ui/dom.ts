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

// Switching destinations always releases the previous modal and its focus trap.
export function present(panel:HTMLDialogElement){
  const active=document.querySelector<HTMLDialogElement>('dialog[open]')
  if(active!==panel)active?.close()
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
}
