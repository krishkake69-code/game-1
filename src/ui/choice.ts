import {icon} from './icons'

export type Choice={value:string,label?:string,reason?:string}
export function choiceField(id:string,label:string){
  return '<label>'+label+'<button type="button" class="choice" id="'+id+'" aria-haspopup="listbox" aria-expanded="false" aria-label="'+label+'"></button></label>'
}
export function field(id:string){return document.getElementById(id) as HTMLButtonElement}

// Keep the list inside the owning modal, including when #game is fullscreen.
// The manual top-layer popover escapes scroll clipping without a second dialog.
let dismiss:(()=>void)|undefined
export const choiceIsOpen=()=>!!dismiss
export function configure(button:HTMLButtonElement,options:()=>Choice[],value:string,symbol:string,change?:()=>void){
  const label=button.getAttribute('aria-label')!
  function select(item:Choice){
    button.value=item.value
    button.innerHTML=icon(symbol)+'<span></span><i aria-hidden="true">⌄</i>'
    button.querySelector('span')!.textContent=item.label??item.value
    button.setAttribute('aria-description',item.label??item.value)
  }
  select(options().find(item=>item.value===value)??{value})
  function open(){
    if(button.matches(':disabled'))return
    if(button.ariaExpanded==='true'){dismiss?.();return}
    dismiss?.()
    const dialog=button.closest('dialog')!
    const items=options()
    const list=document.createElement('div')
    list.id='choiceList';list.className='choiceList';list.popover='manual'
    list.setAttribute('role','listbox');list.setAttribute('aria-label',label)
    const rows=items.map(item=>{
      const row=document.createElement('div')
      row.setAttribute('role','option');row.dataset.value=item.value
      row.ariaSelected=String(item.value===button.value)
      row.ariaDisabled=String(!!item.reason)
      row.tabIndex=-1
      row.innerHTML=icon(symbol)+'<span></span>'
      row.querySelector('span')!.textContent=item.label??item.value
      if(item.reason){
        const hint=document.createElement('small')
        hint.textContent=item.reason;row.querySelector('span')!.append(hint)
      }
      row.onclick=()=>{
        if(item.reason)return
        close();select(item)
        change?.()
        button.dispatchEvent(new Event('input',{bubbles:true}))
      }
      list.append(row)
      return row
    })
    const events=new AbortController(),signal=events.signal
    function close(restore=true){
      if(signal.aborted)return
      events.abort();list.remove();dismiss=undefined
      button.ariaExpanded='false';button.removeAttribute('aria-controls')
      if(restore&&dialog.open)button.focus({preventScroll:true})
    }
    dismiss=close
    dialog.append(list);list.showPopover?.()
    button.ariaExpanded='true';button.setAttribute('aria-controls',list.id)
    function place(){
      const rect=button.getBoundingClientRect(),width=Math.min(286,innerWidth-32)
      const below=innerHeight-rect.bottom-16,above=rect.top-16
      const down=below>=Math.min(220,list.scrollHeight)||below>=above
      Object.assign(list.style,{
        width:width+'px',left:Math.max(16,Math.min(rect.left,innerWidth-width-16))+'px',
        maxHeight:Math.min(320,Math.max(80,down?below:above))+'px',
        [down?'top':'bottom']:(down?rect.bottom+4:innerHeight-rect.top+4)+'px'
      })
    }
    place()
    let index=Math.max(0,items.findIndex(o=>o.value===button.value))
    function focus(i:number){
      index=(i+rows.length)%rows.length
      rows[index].focus({preventScroll:true})
      const row=rows[index]
      if(row.offsetTop<list.scrollTop)list.scrollTop=row.offsetTop
      if(row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=row.offsetTop+row.offsetHeight-list.clientHeight
    }
    focus(index)
    list.onkeydown=e=>{
      switch(e.key){
        case 'ArrowDown':focus(index+1);break
        case 'ArrowUp':focus(index-1);break
        case 'Home':focus(0);break
        case 'End':focus(rows.length-1);break
        case ' ':case 'Enter':rows[index].click();break
        case 'Escape':close();break
        case 'Tab':close();return
        default:return
      }
      e.stopPropagation();e.preventDefault()
    }
    dialog.addEventListener('cancel',e=>{e.preventDefault();e.stopImmediatePropagation();close()},{capture:true,signal})
    dialog.addEventListener('close',()=>close(false),{signal})
    dialog.addEventListener('scroll',e=>{
      // Follow the button while the dialog scrolls; ignore the list's own scrolling.
      if(e.target===list||signal.aborted)return
      place()
    },{signal})
    window.addEventListener('resize',()=>close(),{signal})
    document.addEventListener('pointerdown',e=>{
      if(!list.contains(e.target as Node)&&!button.contains(e.target as Node))close(false)
    },{capture:true,signal})
  }
  button.onclick=e=>{e.stopPropagation();open()}
  button.onkeydown=e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();open()}
  }
}
