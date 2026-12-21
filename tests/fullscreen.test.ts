import {it,expect,vi,afterEach} from 'vitest'
import {setupFullscreen} from '../src/ui/fullscreen'

afterEach(()=>vi.unstubAllGlobals())
function setup(enabled=true){
  const doc=Object.assign(new EventTarget(),{fullscreenEnabled:enabled,fullscreenElement:null as HTMLElement|null,exitFullscreen:vi.fn(async()=>set(null))})
  const set=(value:HTMLElement|null)=>{doc.fullscreenElement=value;doc.dispatchEvent(new Event('fullscreenchange'))}
  const root={requestFullscreen:vi.fn(async()=>set(root as unknown as HTMLElement))}
  const button={hidden:true,textContent:'',disabled:false,onclick:async()=>{}},status={textContent:''},panel={close:vi.fn()}
  vi.stubGlobal('document',doc)
  setupFullscreen(root as unknown as HTMLElement,panel as unknown as HTMLDialogElement,button as unknown as HTMLButtonElement,status as HTMLElement)
  return {button,panel,doc,root,set,status}
}
it('promotes the whole game, dismisses settings once per change and tracks browser exits',async()=>{
  const {button,root,panel,doc,set}=setup()
  for(let i=0;i<3;i++){
    await Promise.all([button.onclick(),button.onclick()])
    expect(doc.fullscreenElement).toBe(root)
    expect(button.textContent).toBe('Exit fullscreen')
    await button.onclick()
    expect(button.textContent).toBe('Enter fullscreen')
  }
  expect(root.requestFullscreen).toHaveBeenCalledTimes(3)
  expect(panel.close).toHaveBeenCalledTimes(6)
  await button.onclick()
  set(null)
  expect(button.textContent).toBe('Enter fullscreen')
})
it('keeps settings usable on denial and explains unsupported displays',async()=>{
  const {button,panel,root,status}=setup()
  root.requestFullscreen.mockRejectedValueOnce(new Error('denied'))
  await button.onclick()
  expect(button.disabled).toBe(false)
  expect(panel.close).not.toHaveBeenCalled()
  expect(status.textContent).toContain('unavailable')
  const other=setup(false)
  expect(other.button.hidden).toBe(true)
  expect(other.status.textContent).toContain('unavailable')
})
