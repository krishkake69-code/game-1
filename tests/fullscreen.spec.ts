import {initial,tick,decode} from '../src/simulation/airport'
import {KEY} from '../src/platform/save'
import {test,expect} from '@playwright/test'

test.use({hasTouch:true,deviceScaleFactor:2})
test('fullscreen keeps the airport, touch controls and modal navigation together across rotations',async({page},info)=>{
  test.setTimeout(90000)
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.locator('#pause').tap()
  const cash=await page.locator('#cash').textContent()
  const target=()=>page.evaluate(()=>document.fullscreenElement?.id??'')
  for(const [width,height] of [[390,844],[844,390]]){
    await page.setViewportSize({width,height})
    await page.locator('#settingsOpen').tap()
    await page.getByRole('button',{name:'Enter fullscreen'}).tap()
    await expect.poll(target).toBe('game')
    await expect(page.locator('dialog[open]')).toHaveCount(0)
    for(const id of ['cash','opsOpen','expandOpen','officeOpen','missionsOpen','pause','speed','settingsOpen','guideText'])
      await expect(page.locator('#'+id)).toBeInViewport()
    await expect.poll(()=>page.locator('#world').evaluate(el=>{
      const c=el as HTMLCanvasElement
      return c.clientWidth===innerWidth&&c.clientHeight===innerHeight&&Math.abs(c.width/c.height-innerWidth/innerHeight)<.02
    })).toBe(true)
    await page.screenshot({path:info.outputPath('fullscreen-'+width+'.png')})
    await page.locator('#expandOpen').tap()
    await expect(page.locator('#office')).toBeVisible()
    await page.locator('#officeClose').tap()
    await expect.poll(target).toBe('game')
    await page.locator('#settingsOpen').tap()
    await page.getByRole('button',{name:'Exit fullscreen'}).tap()
    await expect.poll(target).toBe('')
    await expect(page.locator('#settingsOpen')).toBeVisible()
    await expect(page.locator('#cash')).toHaveText(cash!)
  }
})

test('fullscreen keeps map service, Escape and browser Back usable without spending',async({page})=>{
  const s=initial()
  for(let i=0;i<220;i++)tick(s)
  s.onboarding.done=true;s.onboarding.step=6;s.onboarding.pending=[]
  s.fleet[0].condition=42
  expect(decode(structuredClone(s))).not.toBeNull()
  await page.addInitScript(({key,data})=>localStorage.setItem(key,data),{key:KEY,data:JSON.stringify(s)})
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.locator('#pause').tap()
  const full=()=>page.evaluate(()=>document.fullscreenElement?.id==='game')
  async function enter(){
    await page.locator('#settingsOpen').tap()
    await page.getByRole('button',{name:'Enter fullscreen'}).tap()
    await expect.poll(full).toBe(true)
  }
  await enter()
  await page.locator('.worldPin[data-action=repair] button').first().tap()
  await expect(page.locator('[data-act=yes]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-act=yes]')).toBeHidden()
  await page.locator('#officeClose').tap()
  if(!await full())await enter()
  await page.evaluate(()=>history.back())
  await expect.poll(full).toBe(false)
  await expect(page.locator('#pause')).toBeVisible()
  await expect(page.locator('#cash')).toHaveText('$10,000')
  await expect(page.locator('.worldPin[data-action=repair] button').first()).toBeVisible()
})
