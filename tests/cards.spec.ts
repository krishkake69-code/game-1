import {expect,test} from '@playwright/test'

const screens=[[1920,1080],[390,844],[844,390],[640,360]]
test('review build, flights, upgrade, goals, locked land and payment',async({page},info)=>{
  test.setTimeout(160000)
  await page.goto('/')
  await page.locator('#pause').click()
  for(const [width,height] of screens){
    await page.setViewportSize({width,height})
    const shot=async(name:string)=>{
      await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      await page.screenshot({path:info.outputPath(width+'-'+name+'.png'),animations:'disabled'})
    }
    await shot('map')
    for(const [id,label] of [['expandOpen','build'],['officeOpen','flights'],['details','upgrade'],['missionsOpen','goals']]){
      await page.locator('#'+id).click()
      await expect(page.locator('dialog[open]')).toHaveCount(1)
      await shot(label)
      if(label==='build'){
        const land=page.locator('[data-act="build-east"]')
        await expect(land).toBeDisabled()
        await land.scrollIntoViewIfNeeded()
        await shot('locked')
      }
      if(label==='flights'){
        await page.locator('[data-tab="Dealership"]').click()
        await page.locator('[data-act="buy-sparrow"]').click()
        await expect(page.locator('#reviewBalance')).toContainText('$2,000')
        await shot('payment')
        await page.locator('[data-act="cancel"]').click()
        await expect(page.locator('#officeCash')).toHaveText('$10,000')
      }
      await page.keyboard.press('Escape')
      await expect(page.locator('dialog[open]')).toHaveCount(0)
    }
  }
})
