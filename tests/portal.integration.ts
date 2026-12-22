import {test,expect} from '@playwright/test'

for(const mode of ['missing','disabled','rejected']){
  test('platform stays playable with SDK '+mode,async({page})=>{
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('https://sdk.crazygames.com/crazygames-sdk-v3.js',r=>r.fulfill({
      contentType:'application/javascript',body:mode==='missing'?'':`
        window.CrazyGames={SDK:{
          environment:'disabled',init:async()=>{if('${mode}'==='rejected')throw Error('offline')},
          get game(){document.body.dataset.invalid='yes';throw Error('disabled')}
        }}
      `
    }))
    await page.goto('/')
    await page.locator('#pause').click()
    await expect(page.locator('#pause')).toHaveAccessibleName('Resume simulation')
    await expect(page.locator('#cash')).toHaveText('$10,000')
    expect(await page.locator('body').getAttribute('data-invalid')).toBeNull()
    expect(errors).toEqual([])
  })
}

test('host mute overrides local audio without changing the saved preference',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('seabrook.presentation.v1',JSON.stringify({muted:false}))
    let contexts=0
    window.AudioContext=new Proxy(window.AudioContext,{
      construct(target,args){
        document.body.dataset.audioContexts=String(++contexts)
        return Reflect.construct(target,args)
      }
    })
  })
  await page.route('https://sdk.crazygames.com/crazygames-sdk-v3.js',r=>r.fulfill({
    contentType:'application/javascript',body:`
      window.CrazyGames={SDK:{environment:'crazygames',init:async()=>{},game:{
        settings:{muteAudio:true},addSettingsChangeListener(fn){window.hostSound=fn},
        loadingStart(){},loadingStop(){},gameplayStart(){},gameplayStop(){}
      }}}
    `
  }))
  await page.goto('/')
  await page.locator('#speed').click()
  await expect(page.locator('body')).not.toHaveAttribute('data-audio-contexts','1')
  await page.evaluate(()=>Reflect.get(window,'hostSound')({muteAudio:false}))
  await page.locator('#speed').click()
  await expect(page.locator('body')).toHaveAttribute('data-audio-contexts','1')
  await page.locator('#settingsOpen').click()
  await expect(page.locator('#audioEnabled')).not.toBeChecked()
})
