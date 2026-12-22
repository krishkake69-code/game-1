import {expect,test} from '@playwright/test'
import {initial,tick,decode} from '../src/simulation/airport'
import {rivals,rivalValue,standing} from '../src/simulation/league'
import {KEY} from '../src/platform/save'

test.use({hasTouch:true,deviceScaleFactor:2})

test('Goals and Finance show the same league and preserve map access in all orientations',async({page},info)=>{
  test.setTimeout(160000)
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto('/')
  await page.locator('#pause').tap()
  await page.locator('#missionsOpen').tap()
  await page.locator('#leagueOpen').tap()
  const board=page.locator('.leagueBoard')
  await expect(board.locator('li')).toHaveCount(7)
  await expect(board.locator('li').last()).toContainText('Seabrook Air')
  await expect(page.locator('.leagueHero')).toContainText('$18,000')
  await expect(page.locator('#leagueGap')).toContainText('SkySwift')
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1280,720],[390,844],[360,800],[412,915],
    [844,390],[800,360],[320,568],[640,360],[915,412],[768,1024],[1024,768]]){
    await page.setViewportSize({width,height})
    const office=page.locator('#office')
    await office.evaluate(el=>el.scrollTop=0)
    const problems=await office.evaluate(async el=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const issues:string[]=[]
      if(el.scrollWidth>el.clientWidth+1||document.documentElement.scrollWidth>innerWidth)issues.push('overflow')
      for(const ctrl of el.querySelectorAll('button,select,summary')){
        const r=ctrl.getBoundingClientRect()
        if(r.width&&(r.width<44||r.height<44))issues.push(ctrl.textContent??ctrl.id)
      }
      return issues
    })
    expect(problems,width+'x'+height).toEqual([])
    await expect(page.locator('#officeClose')).toBeInViewport()
    if([1920,390,844,640].includes(width)){
      await page.screenshot({path:info.outputPath('next-'+width+'.png')})
      await board.locator('.ownAirline').scrollIntoViewIfNeeded()
      await expect(board.locator('.ownAirline')).toBeInViewport()
      await page.screenshot({path:info.outputPath('rank-'+width+'.png')})
    }
  }
  await page.locator('[data-act=race]').tap()
  await expect(page.locator('#live')).toBeVisible()
  await page.locator('#officeClose').tap()
  await page.locator('#officeOpen').tap()
  await page.locator('#moreFlights').tap()
  await page.locator('[data-tab=Finance]').tap()
  await expect(page.locator('[data-extra=finances]')).not.toHaveAttribute('open','')
  await expect(page.getByText('Cash journal')).toBeHidden()
  await page.screenshot({path:info.outputPath('finance.png')})
  await page.locator('[data-extra=finances] > summary').tap()
  await expect(page.getByText('Cash journal')).toBeVisible()
  await page.locator('[data-act=league]').tap()
  await expect(board).toBeVisible()
  await expect(page.locator('#officeCash')).toHaveText('$10,000')
  expect(errors).toEqual([])
})

for(const rival of [5,0]){
  test('one-time flight celebration for '+rivals[rival].name,async({page},info)=>{
    test.setTimeout(60000)
    const s=initial()
    s.onboarding.done=true;s.onboarding.step=6
    for(let n=0;n<800&&(s.phase!=='TAKEOFF'||s.ticks<65);n++)tick(s)
    expect(s.phase).toBe('TAKEOFF')
    // Isolate the UI near a crossing. Unmodified, self-funded timing runs are in empire.test.ts.
    s.cash=rivalValue(rivals[rival],s.elapsed)-8000-100
    s.leagueBest=standing(s).rank
    expect(s.leagueBest).toBe(rival+2)
    const data=JSON.stringify(s)
    expect(decode(JSON.parse(data))).not.toBeNull()
    await page.addInitScript(({key,data})=>{if(!localStorage.getItem(key))localStorage.setItem(key,data)},{key:KEY,data})
    await page.setViewportSize({width:390,height:844})
    await page.goto('/')
    const win=page.locator('#notice.leagueWin')
    await expect(win).toContainText('You passed '+rivals[rival].name,{timeout:30000})
    await expect(win).toContainText('World rank #'+(rival+1))
    if(!rival)await expect(win).toContainText('YOU ARE THE AIRPORT BILLIONAIRE!')
    await page.screenshot({path:info.outputPath('overtake-'+rival+'.png')})
    await page.reload()
    await page.locator('#pause').tap()
    await page.locator('#missionsOpen').tap()
    await page.locator('#leagueOpen').tap()
    await expect(page.locator('.ownAirline')).toContainText(rival?'Regional Rookie':'Airport Billionaire')
    await expect(page.locator('.leagueHero')).toContainText('World rank #'+(rival+1))
    if(!rival)await expect(page.locator('.freePlay')).toBeVisible()
    await page.screenshot({path:info.outputPath('league-'+rival+'.png')})
    await page.locator('#officeClose').tap()
    await expect(win).toHaveCount(0)
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),KEY)
    expect(saved.flights).toBe(1)
    expect(saved.leagueBest).toBe(rival+1)
  })
}
