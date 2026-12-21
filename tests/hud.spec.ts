import {openUpgrade} from './upgrade-path'
import {expect,test} from '@playwright/test'
import {initial,tick} from '../src/simulation/airport'
import {KEY} from '../src/platform/save'

const sizes=[[1920,1080],[1440,900],[1366,768],[1280,720],[390,844],[360,800],[412,915],
  [844,390],[800,360],[320,568],[640,360],[915,412],[768,1024],[1024,768],[390,844]]

test.use({hasTouch:true,deviceScaleFactor:2})
test('measures HUD area, touch targets and clear center before and after rotation',async({page},info)=>{
  test.setTimeout(180000)
  await page.goto('/')
  await page.locator('#pause').tap()
  for(const guided of [true,false]){
    if(!guided)await page.locator('#guideSkip').tap()
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      const result=await page.evaluate(async()=>{
        await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
        const groups=Array.from(document.querySelectorAll<HTMLElement>('[data-hud]'))
          .map(n=>n.getBoundingClientRect()).filter(b=>b.width&&b.height)
        const problems:string[]=[]
        if(document.documentElement.scrollWidth>innerWidth)problems.push('page overflow')
        // Require disjoint HUD groups, then charge even the blank area inside each group.
        const intersects=(a:DOMRect,b:DOMRect)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
        const area=groups.reduce((sum,r,i)=>{
          if(groups.slice(0,i).some(b=>intersects(r,b)))problems.push('group overlap')
          if(r.left<0||r.right>innerWidth||r.bottom>innerHeight||r.top<0)problems.push('group clipped')
          return sum+r.width*r.height
        },0)
        const seen:DOMRect[]=[]
        for(const btn of document.querySelectorAll<HTMLButtonElement>('[data-hud] button')){
          const r=btn.getBoundingClientRect()
          if(!r.width)continue
          if(r.width<44||r.height<44||seen.some(b=>intersects(r,b))||r.left<0||r.top<0||
             r.right>innerWidth||r.bottom>innerHeight||!btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push(btn.id)
          seen.push(r)
        }
        if(document.elementFromPoint(innerWidth/2,innerHeight/2)?.id!=='world')problems.push('center blocked')
        return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,free:1-area/(innerWidth*innerHeight),problems}
      })
      console.info('HUD bounds',guided,result)
      expect(result.problems).toEqual([])
      expect(result.free).toBeGreaterThanOrEqual(.70)
      if(!guided&&[320,640,768,915].includes(width))await page.screenshot({path:info.outputPath('explore-'+width+'.png')})
    }
  }
})

test('three map actions and a terminal upgrade open one dismissible panel and retain access to facilities',async({page})=>{
  test.setTimeout(120000)
  await page.goto('/')
  for(const [width,height] of [[320,568],[640,360],[915,412],[768,1024]]){
    await page.setViewportSize({width,height})
    for(const [label,id] of [['Build','office'],['Planes','office'],['Upgrade','panel'],['Goals','missionsPanel']]){
      if(label==='Upgrade')await openUpgrade(page,true)
      else await page.getByRole('button',{name:label,exact:true}).tap()
      const panel=page.locator('dialog[open]')
      await expect(panel).toHaveCount(1)
      await expect(panel).toHaveId(id)
      expect(await panel.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
      if(label==='Build'){
        await page.locator('[data-act=category-Facilities]').tap()
        await page.locator('#buildMenu').tap()
        await expect(panel).toHaveCount(1)
        await expect(panel).toHaveId('planner')
        await page.locator('#backBuild').tap()
        await expect(panel).toHaveId('office')
      }
      if(label==='Planes'){
        await expect(page.locator('#live')).toBeVisible()
        await page.locator('#live summary').tap()
        await page.locator('#liveOps').tap()
        await expect(panel).toHaveCount(1)
        await expect(panel).toHaveId('opsPanel')
      }
      const close=panel.locator('button[aria-label^="Close"]').first()
      await expect(close).toBeInViewport()
      await close.tap()
      await expect(panel).toHaveCount(0)
    }
  }
})

test('touch the arriving plane, use the actual service action and restore its claim',async({page})=>{
  const s=initial()
  for(let i=0;i<220;i++)tick(s)
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data:JSON.stringify(s)})
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.locator('#pause').tap()
  await expect(page.locator('#guideText')).toContainText('Tap the plane')
  // Parked Sparrow at A1, just below the center of the portrait projection.
  await page.touchscreen.tap(171,441)
  await expect(page.locator('#live')).toBeVisible()
  await expect(page.locator('#switchFlight')).toContainText('A1')
  await page.locator('#boost').tap()
  await page.locator('#officeClose').tap()
  await expect(page.locator('#guideClaim')).toContainText('$150')
  await page.reload()
  await page.locator('#guideClaim').tap()
  await page.reload()
  await expect(page.locator('#guideClaim')).toBeHidden()
  await expect(page.locator('#cash')).toHaveText('$10,150')
})

test('drag and pinch do not open panels, and a rotated sheet remains dismissible',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.locator('#pause').tap()
  const session=await page.context().newCDPSession(page)
  const touch=(type:'touchStart'|'touchMove'|'touchEnd',...xs:number[])=>
    session.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({id,x,y:444}))})
  await touch('touchStart',191)
  await touch('touchMove',245)
  await touch('touchEnd')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await touch('touchStart',191,245)
  await touch('touchMove',191,310)
  await touch('touchEnd')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await page.locator('#cameraToggle').tap()
  await page.locator('#reset').tap()
  await page.locator('#settingsOpen').tap()
  await page.setViewportSize({width:640,height:360})
  await expect(page.locator('#close')).toBeInViewport()
  await page.locator('#close').tap()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(page.locator('#cameraMenu')).toBeHidden()
})
