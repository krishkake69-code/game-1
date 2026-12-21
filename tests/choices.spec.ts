import {expect,test} from '@playwright/test'
import {initial,tick,upgrade} from '../src/simulation/airport'
import {purchase} from '../src/simulation/fleet'
import {openGate} from '../src/simulation/concourse'
import {construct} from '../src/simulation/infrastructure'
import {KEY} from '../src/platform/save'

test.use({hasTouch:true})
for(const [width,height] of [[390,844],[640,360]]){
  test('schedule stays anchored through flight settlement at '+width,async({page},info)=>{
    const s=initial()
    s.cash=120000;s.flights=1
    upgrade(s);openGate(s);construct(s,'east');construct(s,'A2')
    expect(purchase(s,'falcon',s.nextId)).toBe(true)
    for(let n=0;n<1000&&s.phase!=='TAKEOFF';n++)tick(s)
    expect(s.phase).toBe('TAKEOFF')
    await page.addInitScript(({key,data})=>localStorage.setItem(key,data),{key:KEY,data:JSON.stringify(s)})
    await page.setViewportSize({width,height})
    await page.goto('/')
    await page.locator('#pause').tap()
    await page.locator('#officeOpen').tap()
    await page.locator('[data-tab=Fleet]').tap()
    await page.locator('[data-act=tail-3]').tap()
    const details=page.locator('[data-extra=fleet]')
    await details.locator('summary').tap()
    const gate=page.locator('#assignGate'),office=page.locator('#office')
    await gate.evaluate(el=>el.scrollIntoView({block:'center'}))
    await gate.tap()
    await expect(page.locator('[role=option][data-value=A1]')).toContainText('Occupied')
    await expect(page.locator('[role=option][data-value=A3]')).toContainText('Build')
    await page.screenshot({path:info.outputPath('gate-'+width+'.png')})
    await page.locator('[role=option][data-value=A2]').tap()
    await gate.tap()
    await page.locator('[role=option][data-value=Hangar]').tap()
    await expect(gate).toHaveJSProperty('value','Hangar')
    await page.locator('#assignRoute').tap()
    await page.locator('[role=option][data-value=lakeside]').tap()
    const freq=page.locator('#interval')
    await freq.press('Enter');await page.keyboard.press('End');await page.keyboard.press('Enter')
    await freq.tap();await page.keyboard.press('Escape')
    await expect(office).toBeVisible()
    await gate.tap();await page.evaluate(()=>history.back())
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(office).toBeVisible()
    await page.evaluate(()=>document.querySelector<HTMLButtonElement>('#pause')!.click())
    await gate.focus()
    const top=await office.evaluate(el=>el.scrollTop)
    const original=await gate.elementHandle()
    await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).flights,KEY),{timeout:30000}).toBeGreaterThan(s.flights)
    await expect(gate).toBeFocused()
    expect(await original!.evaluate(el=>el.isConnected)).toBe(true)
    expect(await office.evaluate(el=>el.scrollTop)).toBe(top)
    await expect(details).toHaveJSProperty('open',true)
    await expect(freq).toHaveJSProperty('value','2')
    await expect(page.locator('#assignRoute')).toHaveJSProperty('value','lakeside')
    await page.locator('[data-act=tail-1]').tap()
    await expect(page.locator('[data-act=tail-1]')).toHaveAttribute('aria-pressed','true')
  })
}
