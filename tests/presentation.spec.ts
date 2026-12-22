import {finishWork} from './build-wait'
import {openUpgrade} from './upgrade-path'
import {test,expect} from '@playwright/test'
import {KEY} from '../src/platform/save'
import {initial,tick,decode} from '../src/simulation/airport'
import {maximum} from './maximum'
import {hub} from './hub'

// Isolated contexts only. Save artifacts under the Playwright output directory for review.
for(const [name,setup] of [['starter',initial],['developed',hub],['maximum',maximum]] as const){
  test('Seabrook capture · '+name,async({page},info)=>{
    test.setTimeout(120000)
    const s=setup(),errors:string[]=[]
    if(name!=='starter')for(let i=0;i<1200;i++)tick(s)
    const data=JSON.stringify(s)
    expect(decode(JSON.parse(data))?.fleet.length).toBe(s.fleet.length)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{
      if(m.type()==='error')errors.push(m.text())
      if(m.text().startsWith('Seabrook profile'))console.info(name,m.text())
    })
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.setViewportSize({width:1920,height:1080})
    await page.addInitScript(({key,data})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,data)
    },{key:KEY,data})
    await page.goto('/?profile')
    const world=page.locator('#world')
    await expect(world).toHaveAttribute('data-draw-calls',/^[1-9]/,{timeout:30000})
    console.info(name,'first observed profiled draw (ms)',await page.evaluate(()=>performance.now()))
    await expect(page.locator('#fatal')).toBeHidden()
    const capture=async(label:string)=>{
      await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      await page.screenshot({path:info.outputPath(name+'-'+label+'.png')})
    }
    await capture('1920x1080')
    // Sample a contiguous real-time profile window before pausing for inspection.
    await page.waitForFunction(()=>performance.now()>12000)
    await page.locator('#pause').click()
    await page.setViewportSize({width:390,height:844})
    await capture('390x844')
    await page.locator('#officeOpen').click()
    await page.locator('[data-tab="Dealership"]').click()
    await expect(page.locator('.officeCards img')).toHaveCount(6)
    await capture('dealership')
    await page.setViewportSize({width:844,height:390})
    await capture('landscape-dealership')
    await page.keyboard.press('Escape')
    await capture('844x390')
    if(name==='starter'){
      await page.setViewportSize({width:1440,height:900})
      await openUpgrade(page)
      await page.locator('#buy').click();await finishWork(page)
      await expect(page.locator('#level')).toHaveText('LV. 2')
      await capture('construction')
      await world.hover({position:{x:648,y:463}})
      await expect(world).toHaveAttribute('title','Gate A1')
      await capture('selection')
      await world.click({position:{x:648,y:463}})
      await expect(page.locator('#officeContent')).toContainText('Gate A1')
      await page.keyboard.press('Escape')
    }
    {
      for(let i=0;i<6000&&s.elapsed%6000!==3000;i++)tick(s)
      expect(s.elapsed%6000).toBe(3000)
      await page.addInitScript(({key,data})=>{
        localStorage.setItem(key,data)
        localStorage.setItem('seabrook.presentation.v1',JSON.stringify({dayCycle:true,reducedMotion:false}))
      },{key:KEY,data:JSON.stringify(s)})
      await page.setViewportSize({width:1920,height:1080})
      await page.reload()
      await expect(world).toHaveAttribute('data-draw-calls',/^[1-9]/,{timeout:30000})
      await capture('night')
      await page.setViewportSize({width:390,height:844});await capture('night-phone')
      await page.setViewportSize({width:844,height:390});await capture('night-landscape')
    }
    expect(errors).toEqual([])
  })
}

test('reviews the purchase balance and restores keyboard focus without a debit',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto('/')
  await page.locator('#pause').click()
  await page.locator('#officeOpen').click()
  await page.locator('[data-tab="Dealership"]').click()
  const buy=page.locator('[data-act="buy-sparrow"]')
  await buy.press('Enter')
  await expect(page.locator('#reviewBalance')).toHaveText('Cash $10,000 → $2,000')
  await expect(page.locator('[data-act="cancel"]')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(buy).toBeFocused()
  await expect(page.locator('#officeCash')).toHaveText('$10,000')
  await page.keyboard.press('Escape')
  await expect(page.locator('#office')).toBeHidden()
})
