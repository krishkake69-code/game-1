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
