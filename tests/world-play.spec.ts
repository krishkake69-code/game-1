import {expect,test,type Page} from '@playwright/test'
import {decode,initial,tick,upgrade,type Airport} from '../src/simulation/airport'
import {openGate} from '../src/simulation/concourse'
import {construct} from '../src/simulation/infrastructure'
import {repairCost} from '../src/simulation/fleet'
import {KEY} from '../src/platform/save'

test.use({hasTouch:true,deviceScaleFactor:2})

async function start(page:Page,s:Airport,width:number,height:number){
  s.onboarding.done=true;s.onboarding.step=6;s.onboarding.pending=[]
  const data=JSON.stringify(s)
  expect(decode(JSON.parse(data))).not.toBeNull()
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data})
  await page.setViewportSize({width,height})
  await page.goto('/')
  await page.locator('#pause').tap()
  await expect(page.locator('#actions button')).toHaveText(['Build','Planes','Goals'])
}
const saved=(page:Page):Promise<Airport>=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),KEY)

test('service follows a parked plane, rejects drags and clears after one booking',async({page},info)=>{
  const s=initial()
  for(let i=0;i<220;i++)tick(s)
  s.fleet[0].condition=42
  const price=repairCost(s.fleet[0])
  await start(page,s,390,844)
  const pin=page.locator('.worldPin[data-action=repair] button').first()
  await expect(pin).toBeVisible()
  await expect(pin).toContainText('Service plane')
  await expect(pin).toContainText('$'+price.toLocaleString('en-US'))
  await page.screenshot({path:info.outputPath('phone-service.png')})
  const rect=(await pin.boundingBox())!
  expect(Math.min(rect.width,rect.height)).toBeGreaterThanOrEqual(44)
  await page.mouse.move(rect.x+12,rect.y+10);await page.mouse.down()
  await page.mouse.move(rect.x+55,rect.y+10);await page.mouse.up()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await page.locator('#cameraToggle').tap()
  await page.locator('#plus').tap()
  await page.locator('#cameraToggle').tap()
  await expect.poll(async()=>Math.abs(((await pin.boundingBox())?.x??rect.x)-rect.x)).toBeGreaterThan(1)
  await pin.tap()
  await page.locator('[data-act=cancel]').tap()
  expect((await saved(page)).cash).toBe(s.cash)
  await page.locator('#officeClose').tap()
  await pin.tap()
  await page.locator('[data-act=yes]').tap()
  await expect(pin).toBeHidden()
  await page.reload()
  await expect(page.locator('#pause')).toBeVisible()
  await expect(page.locator('.worldPin[data-action=repair]')).toBeHidden()
  const restored=await saved(page)
  expect(restored.fleet[0].shop).toBeGreaterThan(0)
  expect(restored.cash).toBe(s.cash-price)
})

test('expand the island from the map, then open A2 without buying a plane',async({page},info)=>{
  const s=initial();s.flights=1;s.cash=50000
  upgrade(s);openGate(s)
  await start(page,s,390,844)
  for(const [id,amount] of [['build-east',12000],['build-A2',7500]] as const){
    const pin=page.locator('.worldPin[data-action="'+id+'"] button').first()
    await expect(pin).toBeVisible()
    await page.screenshot({path:info.outputPath(id+'-map.png')})
    await pin.tap()
    await expect(page.locator('#officeContent .projectCard')).toHaveCount(1)
    const before=(await saved(page)).cash
    await page.screenshot({path:info.outputPath(id+'-review.png')})
    await page.locator('[data-act="'+id+'"]').tap()
    expect((await saved(page)).cash).toBe(before)
    await page.locator('[data-act=yes]').tap()
    await expect(page.locator('#office')).toBeHidden()
    expect((await saved(page)).cash).toBe(before-amount)
    await expect(pin).toBeHidden()
  }
  expect((await saved(page)).fleet).toHaveLength(2)
  await page.locator('#expandOpen').tap()
  await page.locator('[data-act=category-Runways]').tap()
  await page.screenshot({path:info.outputPath('runway-upgrade.png')})
})

test('choose a destination, confirm a free gate and manage the selected plane',async({page},info)=>{
  const s=initial();s.cash=100000;s.flights=1
  upgrade(s);openGate(s);construct(s,'east');construct(s,'A2')
  await start(page,s,844,390)
  await page.locator('#officeOpen').tap()
  await page.locator('[data-tab=Dealership]').tap()
  const buy=page.locator('[data-act=buy-falcon]')
  await buy.tap()
  await expect(page.locator('#planGate')).toHaveJSProperty('value','A2')
  await page.locator('#planGate').tap()
  await expect(page.getByRole('option')).toHaveCount(1)
  await page.getByRole('option',{name:'A2'}).tap()
  await page.locator('#planRoute').tap();await page.getByRole('option',{name:'Lakeside'}).tap()
  await page.screenshot({path:info.outputPath('plane-plan.png')})
  await page.locator('[data-act=cancel]').tap()
  expect((await saved(page)).cash).toBe(s.cash)
  await buy.tap()
  await page.locator('#planRoute').tap();await page.getByRole('option',{name:'Lakeside'}).tap()
  await page.locator('[data-act=yes]').tap()
  const copy=await saved(page)
  expect(copy.cash).toBe(s.cash-19000)
  expect(copy.fleet[2]).toMatchObject({gate:'A2',route:'lakeside',grounded:false})
  await page.locator('[data-tab=Fleet]').tap()
  const selected=page.locator('.planePicker [aria-pressed=true]')
  await expect(selected).toContainText('Falcon')
  await expect(selected.locator('img')).toBeVisible()
  await expect(selected).toContainText('✓')
  await page.screenshot({path:info.outputPath('my-planes.png')})
  await page.locator('[data-act=tail-1]').tap()
  await expect(selected).toContainText('SB 001')
  await expect(page.locator('[data-act=repair]')).toBeHidden()
  await expect(page.locator('#assignGate')).toBeHidden()
  await page.locator('[data-extra=fleet] summary').press('Enter')
  await expect(page.locator('#assignGate')).toBeVisible()
  await expect(page.locator('#interval')).toBeVisible()
})

import {bookVisit} from '../src/simulation/visits'

test('paid service lands, uses the bay and waits for permission after the countdown',async({page},info)=>{
  test.setTimeout(100000)
  const s=initial(),a=s.fleet[0]
  a.condition=40;s.phase='DEPARTED'
  expect(bookVisit(s,1,repairCost(a))).toBe(true)
  for(let i=0;i<116;i++)tick(s)
  await start(page,s,1440,900)
  const visit=page.locator('.worldPin[data-action=visit]')
  await expect(visit).toContainText('To hangar')
  await page.locator('#pause').tap()
  await page.waitForTimeout(2400)
  await page.screenshot({path:info.outputPath('entering.png')})
  await expect(visit).toContainText('Servicing',{timeout:20000})
  await page.screenshot({path:info.outputPath('countdown.png')})
  await page.locator('#speed').tap()
  const ready=page.locator('.worldPin[data-action=return] button').first()
  await expect(ready).toContainText('Ready to return',{timeout:50000})
  await expect(ready).not.toContainText('s',{timeout:16000})
  await ready.tap()
  await page.waitForTimeout(1100)
  await page.screenshot({path:info.outputPath('leaving.png')})
  await expect(visit).toHaveCount(0,{timeout:15000})
  expect((await saved(page)).cash).toBe(s.cash)
})
