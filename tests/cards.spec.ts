import {finishWork} from './build-wait'
import {openUpgrade} from './upgrade-path'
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
    for(const [id,label] of [['expandOpen','build'],['officeOpen','flights'],['terminal','upgrade'],['missionsOpen','goals']]){
      if(id==='terminal')await openUpgrade(page)
      else await page.locator('#'+id).click()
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

import {initial} from '../src/simulation/airport'
import {KEY} from '../src/platform/save'

test('follows a locked expansion to a real upgrade and discovers the first gate',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.locator('#pause').click()
  await expect(page.locator('#guideText')).toContainText('Tap the plane')
  await page.locator('#expandOpen').click()
  await expect(page.locator('#buildMenu')).toBeHidden()
  const east=page.locator('#work-build-east')
  await expect(east).toContainText('Upgrade Terminal A + Open gate B2')
  await expect(east).toContainText('Need $2,000 more')
  await expect(east.locator('details')).not.toHaveAttribute('open','')
  await east.locator('summary').click()
  await expect(east.locator('[data-act=inspectEast]')).toBeVisible()
  await east.locator('[data-act=jump-hall]').click()
  await expect(page.locator('#capacity')).toContainText('2 → 4')
  await page.locator('#buy').click();await finishWork(page)
  await page.locator('#expandOpen').click()
  await east.locator('[data-act=jump-build-B2]').click()
  await expect(page.locator('[data-act=build-B2]')).toBeDisabled()
  await expect(page.locator('#work-build-B2')).toContainText('Finish your first flight')
  await page.locator('#work-build-B2 [data-act=jump-live]').click()
  await expect(page.locator('#live')).toBeVisible()
  await page.locator('#officeClose').click()
  await page.locator('#missionsOpen').click()
  const claim=page.locator('[data-claim=b_terminal]')
  await claim.click()
  await expect(claim).toHaveCount(0)
  await expect(page.locator('#cash')).toHaveText('$7,100')
})

test('a map suggestion opens a preview, never buys, and can be dismissed',async({page})=>{
  const s=initial()
  s.onboarding.done=true;s.onboarding.step=6
  await page.addInitScript(({k,v})=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},{k:KEY,v:JSON.stringify(s)})
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/')
  await page.locator('#pause').click()
  await expect(page.locator('#suggest.onMap')).toBeVisible()
  await page.locator('#suggestAction').click()
  await expect(page.locator('#buy')).toBeVisible()
  await page.locator('#close').click()
  await expect(page.locator('#cash')).toHaveText('$10,000')
  await page.locator('#dismissTip').click()
  await page.reload()
  await expect(page.locator('#suggest')).toBeHidden()
  await expect(page.locator('#guide')).toBeHidden()
})

test('short landscape keeps the primary action reachable and Back cancels before closing',async({page})=>{
  await page.setViewportSize({width:640,height:360})
  await page.goto('/')
  await page.locator('#pause').click()
  await page.locator('#officeOpen').click()
  await page.locator('[data-tab="Dealership"]').click()
  const last=page.locator('[data-act="buy-titan"]')
  await last.scrollIntoViewIfNeeded()
  await expect(last).toBeInViewport()
  expect(await page.locator('#office').evaluate(p=>p.scrollTop)).toBeGreaterThan(0)
  await page.locator('[data-act="buy-sparrow"]').click()
  await expect(page.locator('#officeConfirm')).toBeInViewport()
  await page.evaluate(()=>history.back())
  await expect(page.locator('#officeConfirm')).toBeHidden()
  await expect(page.locator('#officeCash')).toHaveText('$10,000')
  await page.evaluate(()=>history.back())
  await expect(page.locator('#office')).toBeHidden()
  await expect(page.locator('#cash')).toHaveText('$10,000')
})
