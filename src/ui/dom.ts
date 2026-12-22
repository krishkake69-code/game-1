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

// Use a single history entry for a chain of sheets. Back cancels a pending
// payment before leaving its sheet, just like Escape.
export function panelHistory(){
  // A reload must never navigate back to the last document's entry.
  const token=performance.timeOrigin
  const ownsEntry=()=>history.state?.seabrookPanel===token
  let closing=false
  const active=()=>document.querySelector<HTMLDialogElement>('dialog[open]')
  function enter(){
    if(!ownsEntry()){
      try{history.pushState({seabrookPanel:token},'')}catch{/* embedding host owns navigation */}
    }
  }
  const full=()=>document.fullscreenElement===document.getElementById('game')
  function sync(){
    if(closing)return
    if(active()||full())enter()
    else if(ownsEntry()){
      closing=true
      history.back()
    }
  }
  // Keep the sheet's entry during fullscreen so closing Settings does not
  // immediately navigate back out of the game on mobile.
  document.addEventListener('fullscreenchange',sync)
  const observer=new MutationObserver(sync)
  document.querySelectorAll('dialog').forEach(dialog=>observer.observe(dialog,{attributes:true,attributeFilter:['open']}))
  window.addEventListener('popstate',()=>{
    if(closing){closing=false;if(active())enter();return}
    const dialog=active()
    if(!dialog&&full()&&!ownsEntry()){
      void document.exitFullscreen().catch(sync)
      return
    }
    if(dialog&&!ownsEntry()){
      if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close()
      else enter()
    }
  })
  sync()
}
