import {expect,test,type Page} from '@playwright/test'
import {initial,tick,decode,type Airport} from '../src/simulation/airport'
import {beginBuild} from '../src/simulation/building'
import {KEY} from '../src/platform/save'

test.use({hasTouch:true,viewport:{width:1024,height:900},deviceScaleFactor:2})
const sizes=[[844,390],[800,360],[932,430],[740,360],[667,375],[390,844],[320,568]]
const frame=(page:Page)=>page.frameLocator('iframe')
async function resize(page:Page,width:number,height:number){
  await page.locator('iframe').evaluate((el,[w,h])=>{el.setAttribute('width',String(w));el.setAttribute('height',String(h))},[width,height])
  await expect.poll(()=>frame(page).locator('#world').evaluate(c=>[c.clientWidth,c.clientHeight])).toEqual([width,height])
}
async function open(page:Page,s:Airport){
  test.setTimeout(120000)
  expect(decode(structuredClone(s))).not.toBeNull()
  await page.addInitScript(({key,data})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data)
  },{key:KEY,data:JSON.stringify(s)})
  await page.route('https://sdk.crazygames.com/crazygames-sdk-v3.js',r=>r.fulfill({contentType:'application/javascript',body:`
    window.CrazyGames={SDK:{environment:'crazygames',init:async()=>{},game:{
      loadingStart(){},loadingStop(){},gameplayStart(){},gameplayStop(){}
    }}}
  `}))
  await page.route('**/map-host.html',r=>r.fulfill({contentType:'text/html',body:
    '<body style="margin:0"><iframe style="border:0" width="844" height="390" src="./index.html" allow="fullscreen; autoplay"></iframe></body>'}))
  await page.goto('/map-host.html')
  await frame(page).locator('#pause').tap()
}
function regional(){
  const s=initial()
  for(let n=0;n<220;n++)tick(s)
  s.onboarding.done=true;s.onboarding.step=6;s.onboarding.pending=[]
  return s
}
test('embedded short maps keep service and paid construction compact through resizes',async({page},info)=>{
  const s=regional()
  s.fleet[0].condition=42
  expect(beginBuild(s,'hall',3500)).toBe(true)
  await open(page,s)
  const f=frame(page)
  for(const [w,h] of sizes){
    await resize(page,w,h)
    const work=f.locator('.worldPin[data-action="building-hall"]')
    await expect(work.locator('b')).toHaveText(/^[0-9]+s$/)
    await expect(work).toBeVisible()
    await expect(f.locator('#suggest[data-action=repair]')).toBeVisible()
    await expect(f.locator('dialog[open],.worldPin[data-mode=expanded]:visible')).toHaveCount(0)
    const result=await f.locator('#game').evaluate(async root=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const rects=(selector:string)=>Array.from(root.querySelectorAll(selector),e=>e.getBoundingClientRect()).filter(r=>r.width>0)
      const hud=rects('[data-hud]')
      return {
        visible:1-hud.reduce((a,b)=>a+b.width*b.height,0)/(root.clientWidth*root.clientHeight),
        overlap:hud.some((a,i)=>hud.slice(i+1).some(b=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y)),
        clipped:rects('[data-hud] button').some(b=>b.width<44||b.height<44||b.x<0||b.y<0||b.right>innerWidth||b.bottom>innerHeight),
        overflow:document.documentElement.scrollWidth>innerWidth,
        sizes:rects('.worldPin').map(r=>[r.width,r.height])
      }
    })
    expect(result.visible).toBeGreaterThanOrEqual(.7)
    expect(result).toMatchObject({overlap:false,clipped:false,overflow:false})
    expect(result.sizes).toContainEqual([78,48])
    expect(result.sizes).toContainEqual([48,48])
    await page.locator('iframe').screenshot({path:info.outputPath('crew-'+w+'.png')})
  }
  await resize(page,960,760)
  await expect(f.locator('.worldPin[data-mode=expanded]:visible')).toHaveCount(1)
})
test('embedded finger pan, twist and zoom preserve selection guards and payment state',async({page},info)=>{
  const s=regional()
  s.fleet[0].condition=42
  await open(page,s)
  const f=frame(page),pin=f.locator('.worldPin[data-action=repair]')
  const center=()=>pin.evaluate(el=>{const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})
  await expect(pin).toBeVisible()
  const cdp=await page.context().newCDPSession(page)
  const send=(type:'touchStart'|'touchMove'|'touchEnd',...points:number[][])=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:points.map(([x,y],id)=>({id,x,y}))})
  const [x]=await center()
  await send('touchStart',[220,200]);await send('touchMove',[300,200]);await send('touchEnd')
  await expect.poll(async()=>(await center())[0]-x).toBeGreaterThan(55)
  await send('touchStart',[285,195],[559,195])
  await send('touchMove',[337,110],[507,280])
  await send('touchMove',[422,75],[422,315]);await send('touchEnd')
  await expect.poll(async()=>Math.abs((await center())[0]-422)).toBeLessThan(36)
  await expect(f.locator('dialog[open]')).toHaveCount(0)
  await page.locator('iframe').screenshot({path:info.outputPath('twist.png')})
  await resize(page,390,844);await resize(page,844,390)
  await expect.poll(async()=>Math.abs((await center())[0]-422)).toBeLessThan(36)
  await f.locator('#cameraToggle').tap()
  for(const id of ['rotateLeft','rotate','reset'])await f.locator('#'+id).tap()
  await f.locator('#cameraToggle').tap()
  await expect.poll(async()=>Math.abs((await center())[0]-x)).toBeLessThan(2)
  await pin.locator('button').first().tap()
  await expect(f.locator('#officeConfirm')).toBeVisible()
  await f.locator('[data-act=cancel]').tap()
  expect(await f.locator('#world').evaluate((_,k)=>JSON.parse(localStorage.getItem(k)!).cash,KEY)).toBe(s.cash)
})
test('unaffordable expansions stay in Build and returning players can choose when to collect',async({page})=>{
  const s=regional()
  s.cash=1000
  for(let n=0;n<6000;n++)tick(s)
  s.cash=1000;s.offline={anchor:Date.now()-3600000,seconds:0,pending:0}
  await open(page,s)
  const f=frame(page)
  await expect(f.locator('dialog[open],.worldPin[data-action=hall],.worldPin[data-action=build-east]')).toHaveCount(0)
  await f.locator('#expandOpen').tap()
  await expect(f.locator('#work-build-east')).toContainText('Upgrade Terminal A + Open gate B2')
  await expect(f.locator('#work-build-east')).toContainText('Need $11,000 more')
  await f.locator('#officeClose').tap()
  await f.locator('#missionsOpen').tap()
  await f.locator('#awayGoalOpen').tap()
  await expect(f.locator('#awayClaim')).toBeVisible()
})
