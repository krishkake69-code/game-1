import {setText} from './dom'

// Fullscreen promotes its target to the top layer. A settings dialog left open
// underneath it still makes the map inert and hides every HUD group.
export function setupFullscreen(root:HTMLElement,panel:HTMLDialogElement,button:HTMLButtonElement,status:HTMLElement){
  const unavailable='Fullscreen is unavailable in this window.'
  if(!document.fullscreenEnabled||typeof root.requestFullscreen!=='function'||typeof document.exitFullscreen!=='function'){
    setText(status,unavailable)
    return
  }
  button.hidden=false
  const sync=()=>setText(button,document.fullscreenElement===root?'Exit fullscreen':'Enter fullscreen')
  document.addEventListener('fullscreenchange',sync)
  sync()
  button.onclick=async()=>{
    if(button.disabled)return
    button.disabled=true
    setText(status,'')
    try{
      if(document.fullscreenElement===root)await document.exitFullscreen()
      else await root.requestFullscreen()
      panel.close()
    }catch{
      setText(status,unavailable)
    }finally{
      button.disabled=false
      sync()
    }
  }
}
