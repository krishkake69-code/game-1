import {finishWork} from './build-wait'
import {openUpgrade} from './upgrade-path'
import {test,expect} from '@playwright/test'
test('runs the first rotation, upgrades, and restores the terminal',async({page})=>{
  test.setTimeout(150000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto('/');await expect(page.locator('#phase')).toHaveText('Final approach')
  await openUpgrade(page)
  await page.getByRole('button',{name:/Expand terminal/}).click()
  await expect(page.locator('#cash')).toHaveText('$6,500')
  await page.reload();await finishWork(page);await expect(page.locator('#level')).toHaveText('LV. 2')
  await page.locator('#speed').click();await expect(page.locator('#flights')).toHaveText('1',{timeout:120000})
  await expect(page.locator('#cash')).toHaveText('$7,760');expect(errors).toEqual([])
})
test('phone layout keeps management and camera controls accessible',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await page.locator('#cameraToggle').click()
  await page.getByRole('button',{name:'Rotate left'}).click();await page.getByRole('button',{name:'Rotate right'}).click();await page.getByRole('button',{name:'Reset camera'}).click()
  await openUpgrade(page);await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('#fatal')).toBeHidden()
})
test('fits out a bay, collects the grant and preserves the layout',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.locator('#expandOpen').click()
  await page.locator('[data-act=category-Facilities]').click()
  await page.getByRole('button',{name:'Build facilities'}).click()
  await page.getByRole('button',{name:/Harbor café.*320/}).click()
  await page.getByRole('button',{name:'Rotate ↻'}).click()
  await page.getByRole('button',{name:'Build · $2,400'}).click()
  await finishWork(page)
  await expect(page.locator('#flightValue')).toHaveText('$1,580 / flight')
  await page.getByRole('button',{name:'Move',exact:true}).click()
  await page.getByRole('button',{name:'Bay 03 available'}).click()
  await page.getByRole('button',{name:'Close construction'}).click()
  await page.locator('#missionsOpen').click()
  await page.getByRole('button',{name:'Claim $600'}).click()
  await page.reload();await expect(page.locator('#cash')).toHaveText('$8,200')
  await page.locator('#expandOpen').click()
  await page.locator('[data-act=category-Facilities]').click()
  await page.getByRole('button',{name:'Build facilities'}).click()
  await expect(page.getByRole('button',{name:'Bay 03 Harbor café'})).toBeVisible()
})
test('buys an aircraft, inspects its hangar assignment and records the sale',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Planes',exact:true}).click()
  await page.getByRole('button',{name:'Buy planes',exact:true}).click()
  await page.getByRole('button',{name:'Buy · $8,000',exact:true}).click()
  await page.getByRole('button',{name:'Confirm',exact:true}).click()
  await expect(page.locator('#officeCash')).toHaveText('$2,000')
  await page.getByRole('button',{name:'My planes',exact:true}).click()
  await page.locator('[data-extra=fleet] summary').click()
  await page.getByRole('button',{name:'Sell · $4,400'}).click();await page.getByRole('button',{name:'Confirm',exact:true}).click()
  await page.locator('#moreFlights').click();await page.getByRole('button',{name:'Finance',exact:true}).click()
  await expect(page.locator('[data-extra=finances]')).not.toHaveAttribute('open','')
  await page.locator('[data-extra=finances] > summary').click()
  await expect(page.locator('#officeContent')).toContainText('Sale · Regional Sparrow')
  await expect(page.locator('#officeCash')).toHaveText('$6,400')
})
test('hires a crew member on a phone and shows the dispatch payroll',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await page.getByRole('button',{name:'Planes',exact:true}).click()
  await page.locator('#moreFlights').click();await page.getByRole('button',{name:'Staff',exact:true}).click()
  await page.getByRole('button',{name:'Hire · $250'}).first().click()
  await page.getByRole('button',{name:'Confirm',exact:true}).click()
  await expect(page.locator('#officeContent')).toContainText('Check-in agents · 1/3')
  await expect(page.locator('#officeContent')).toContainText('$131')
  await expect(page.locator('#officeCash')).toHaveText('$9,750')
})

import {initial,upgrade,tick} from '../src/simulation/airport'
import {openGate} from '../src/simulation/concourse'
import {purchase} from '../src/simulation/fleet'
import {KEY} from '../src/platform/save'
test('reclaims land, opens A2, assigns a hangared aircraft and settles a new-gate flight on mobile',async({page})=>{
  test.setTimeout(180000)
  const seed=initial();seed.cash=100000;seed.flights=1;upgrade(seed);openGate(seed);purchase(seed,'falcon',seed.nextId)
  await page.addInitScript(({key,state})=>{if(!localStorage.getItem(key))localStorage.setItem(key,state)},{key:KEY,state:JSON.stringify(seed)})
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await page.getByRole('button',{name:'Planes',exact:true}).click();await page.locator('#moreFlights').click();await page.getByRole('button',{name:'Expand',exact:true}).click()
  await page.getByRole('button',{name:'Expand island · $12,000'}).click()
  await page.getByRole('button',{name:'Cancel',exact:true}).click()
  await page.locator('[data-extra=east] summary').first().click()
  await expect(page.getByRole('button',{name:'Build A2'})).toBeDisabled()
  for(const name of ['Expand island · $12,000','Build A2 · $7,500']){
    await page.getByRole('button',{name}).click();await page.getByRole('button',{name:'Confirm',exact:true}).click()
    await finishWork(page)
  }
  await page.getByRole('button',{name:'My planes',exact:true}).click()
  await page.getByRole('button',{name:/Coastal Falcon.*SB 003/}).click()
  await page.locator('[data-extra=fleet] summary').click()
  await page.locator('#assignGate').click();await page.locator('[role=option][data-value=A2]').click();await page.getByRole('button',{name:'Apply schedule'}).click()
  await page.reload();await page.locator('#speed').click()
  await expect.poll(async()=>page.evaluate(key=>{
    const s=JSON.parse(localStorage.getItem(key)!);return s.fleet.find((a:{gate:string})=>a.gate==='A2')?.flights??0
  },KEY),{timeout:150000}).toBeGreaterThan(0)
})
test('supports onboarding skip, replay, expand shortcut and persistent guide state',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await expect(page.locator('#guide')).toBeVisible()
  await page.getByRole('button',{name:'Skip'}).click()
  await expect(page.locator('#guide')).toBeHidden()
  await page.reload()
  await expect(page.locator('#guide')).toBeHidden()
  await page.locator('#settingsOpen').click()
  await page.getByRole('button',{name:'Replay tutorial'}).click()
  await expect(page.locator('#guide')).toBeVisible()
  await page.getByRole('button',{name:'Build',exact:true}).click()
  await expect(page.locator('#office')).toBeVisible()
  await expect(page.locator('#officeContent')).toContainText('East apron')
})
test('opens live operations panel, triggers gate prep and focuses 3D camera',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.getByRole('button',{name:'Operations'}).click()
  await expect(page.locator('#opsPanel')).toBeVisible()
  await expect(page.locator('#opsContent')).toContainText('GATE A1')
  await page.locator('#opsContent button[data-op]').click()
  await expect(page.locator('#opsContent')).toContainText('Action used')
  await page.locator('#opsContent button[data-focus="A1"]').click()
  await expect(page.locator('#opsPanel')).toBeHidden()
})
test('opens missions and contracts modal and accepts a flight contract',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.getByRole('button',{name:'Goals',exact:true}).click()
  await expect(page.locator('#missionsPanel')).toBeVisible()
  await page.locator('#contracts summary').first().click()
  await page.locator('#missionsContent button[data-contract="shuttle_greenfield"]').click()
  await expect(page.locator('#missionsContent')).toContainText('Active · 0/3')
})

test('restores terminal sound and display controls on mobile',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  async function settings(){
    await openUpgrade(page)
    await page.locator('#preferences summary').click()
  }
  await settings()
  await page.getByLabel('Airport audio').check();await page.getByLabel('Graphics').click();await page.getByRole('option',{name:'Low'}).click()
  await page.getByLabel('Reduced motion').check()
  await page.reload();await settings()
  await expect(page.getByLabel('Airport audio')).toBeChecked()
  await expect(page.getByLabel('Graphics')).toHaveJSProperty('value','Low')
  await expect(page.locator('html')).toHaveClass(/reducedMotion/)
})

import {construct} from '../src/simulation/infrastructure'
import {dispatch} from '../src/simulation/fleet'
import {place,expand} from '../src/simulation/concourse'
test('renders four operating gates and eight fitted bays with reachable phone settings',async({page})=>{
  const seed=initial();seed.cash=150000;seed.flights=1;upgrade(seed);openGate(seed)
  for(let i=0;i<8;i++){
    if(i===4)expect(expand(seed)).toBe(true)
    expect(place(seed,i,i%2?'cafe':'baggage',i%4)).toBe(true)
  }
  expect(construct(seed,'east')).toBe(true)
  for(const g of ['A2','A3'] as const){
    expect(construct(seed,g)).toBe(true)
    const id=seed.nextId;expect(purchase(seed,'sparrow',id)).toBe(true);expect(dispatch(seed,id,g,'greenfield')).toBe(true)
  }
  await page.addInitScript(({key,data})=>localStorage.setItem(key,data),{key:KEY,data:JSON.stringify(seed)})
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await expect(page.locator('#level')).toHaveText('LV. 2')
  await page.locator('#officeOpen').click()
  for(const gate of ['B2','A2','A3']){
    await page.locator('#switchFlight').click();await expect(page.locator('#switchFlight')).toContainText(gate)
  }
  await page.locator('#officeClose').click()
  await openUpgrade(page);await page.locator('#preferences summary').click()
  for(const id of ['quality','volume','audioEnabled','reduceMotion','dayCycle']){
    const box=await page.locator('#'+id).boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44);expect(box?.width).toBeGreaterThanOrEqual(44)
  }
})

test('books a local charter and restores the regional roadmap on mobile',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await page.locator('#missionsOpen').click();await page.locator('#roadmap summary').click()
  await expect(page.locator('#titles')).toContainText('Apron Chief')
  await page.locator('#events summary').click()
  await page.locator('[data-event=charter]').click()
  await page.reload();await page.locator('#missionsOpen').click()
  await expect(page.locator('[data-event=charter]')).toHaveText('Booked')
})
test('collects one offline receipt across reloads',async({page})=>{
  const s=initial();for(let i=0;i<6000;i++)tick(s)
  s.offline={anchor:Date.now()-3600000,seconds:0,pending:0}
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data:JSON.stringify(s)})
  await page.goto('/');await expect(page.locator('#awaySummary')).toContainText('50%')
  await page.locator('#awayClaim').click();await page.reload()
  await expect(page.locator('#awayPanel')).toBeHidden()
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),KEY)
  expect(saved.book.recent.filter((e:{label:string})=>e.label==='Offline operations')).toHaveLength(1)
})

for(const width of [390,1280])test('builds Harbor infrastructure and restores its concourse at width '+width,async({page})=>{
  const s=initial();s.cash=150000;s.flights=1;upgrade(s);openGate(s);construct(s,'east')
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data:JSON.stringify(s)})
  await page.setViewportSize({width,height:844});await page.goto('/')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  async function purchase(label:string){await button(label).click();await button('Confirm').click();await finishWork(page)}
  await page.locator('#expandOpen').click();await purchase('Expand harbor · $16,000')
  await button('Terminals').click();await purchase('Build Terminal B · $22,000')
  await button('Gates').click();await button('B1').click();await purchase('Build B1 · $11,500')
  await purchase('Upgrade · $5,200')
  await button('Runways').click();await purchase('Extend · $14,000')
  await button('Facilities').click();await button('Manage harbor bays').click()
  await page.locator('#construct').click();await finishWork(page)
  await page.reload();await page.locator('#expandOpen').click();await button('Facilities').click();await button('Manage harbor bays').click()
  await expect(page.locator('#planner h2')).toContainText('Harbor')
  await expect(page.locator('#bayTitle')).toContainText('Check-in desks')
  for(const id of ['construct','turn']){
    const box=await page.locator('#'+id).boundingBox();expect(box?.height).toBeGreaterThanOrEqual(44)
  }
})

test('opens the reputation breakdown from the phone HUD',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await expect(page.locator('#repBadge')).toHaveText('Rep 20/100')
  await page.locator('#opsOpen').click();await page.locator('#repDetails summary').click()
  await expect(page.locator('#repReport')).toContainText('Future route demand 100%')
})

test('shows certifications and navigates from the mobile roadmap to runway works',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await expect(page.locator('#tierHud')).toHaveText('T1')
  await page.locator('#missionsOpen').click();await page.locator('#roadmap summary').click()
  const roadmap=page.locator('#tierRoadmap')
  await expect(roadmap).toContainText('Domestic Airport')
  await expect(roadmap).toContainText('Global Mega Airport · Future')
  await roadmap.locator('[data-tier-action=Runways]').click()
  await expect(page.locator('#officeContent')).toContainText('Runway 09 / 27')
})

import {buildHarbor} from '../src/simulation/infrastructure'
test('fits and upgrades security, transfers a specialist and opens Pine Valley',async({page})=>{
  const s=initial();s.cash=150000;s.flights=2;upgrade(s);openGate(s);construct(s,'east')
  buildHarbor(s,'land');buildHarbor(s,'terminal');s.staff.checkin=1
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data:JSON.stringify(s)})
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await page.locator('#expandOpen').click();await page.locator('[data-act=category-Facilities]').click();await page.locator('#buildMenu').click();await page.getByRole('button',{name:/Security checkpoint.*4,500/}).click()
  await page.locator('#construct').click();await finishWork(page);await page.locator('#roomUpgrade').click();await finishWork(page)
  await page.locator('#closePlanner').click();await page.locator('#officeOpen').click()
  await page.locator('#moreFlights').click();await page.locator('[data-tab=Staff]').click();await page.locator('[data-act=toB-checkin]').click()
  await page.locator('[data-tab=Routes]').click();await page.locator('[data-act=route-pine]').click()
  await page.getByRole('button',{name:'Confirm',exact:true}).click();await page.reload()
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),KEY)
  expect(saved.rooms[0]).toEqual({kind:'security',turn:0,level:2});expect(saved.harborStaff.checkin).toBe(1)
  expect(saved.unlocked).toContain('pine')
})
test('keeps primary HUD actions clear across nine viewport sizes',async({page})=>{
  await page.goto('/')
  for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1280,720],[390,844],[360,800],[412,915],[844,390],[800,360]]){
    await page.setViewportSize({width,height})
    const issues=await page.evaluate(()=>{
      const controls=['pause','speed','cameraToggle','settingsOpen','officeOpen','expandOpen','opsOpen','missionsOpen','guideSkip','guideText'].map(id=>document.getElementById(id)!)
      const boxes=controls.map(el=>el.getBoundingClientRect()),issues:string[]=[]
      controls.forEach((el,i)=>{
        const r=boxes[i],hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
        if(!el.contains(hit)||r.width<44||r.height<44)issues.push(el.id+' target')
        for(let j=0;j<i;j++){const b=boxes[j];if(r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)issues.push(el.id+' overlaps '+controls[j].id)}
      })
      return issues
    })
    expect(issues,width+'x'+height).toEqual([])
  }
})

test('cancels, funds and restores the parallel strip on mobile',async({page})=>{
  const s=initial();s.cash=350000;s.flights=90;s.reputation.score=s.reputation.peak=60
  upgrade(s);openGate(s);construct(s,'east');buildHarbor(s,'land');buildHarbor(s,'terminal')
  s.infrastructure.runway=2;construct(s,'A2');construct(s,'B1')
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data:JSON.stringify(s)})
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  const click=(act:string)=>page.locator('[data-act="'+act+'"]').click()
  await page.locator('#expandOpen').click();await click('category-Runways')
  await click('sound-bank');await click('cancel');await click('sound-bank');await click('yes');await finishWork(page)
  await click('sound-pave');await click('yes');await finishWork(page)
  await page.reload();await page.locator('#expandOpen').click();await click('category-Runways')
  await expect(page.locator('#officeContent')).toContainText('Commercial runway')
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).infrastructure.sound,KEY)).toBe(2)
})
import {hub} from './hub'
import {fundSound} from '../src/simulation/traffic'
test('builds Crown and a separate C1 stand, then opens the third concourse',async({page})=>{
  const s=hub();fundSound(s,'bank');fundSound(s,'pave')
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data:JSON.stringify(s)})
  await page.goto('/')
  const click=(act:string)=>page.locator('[data-act="'+act+'"]').first().click()
  await page.locator('#expandOpen').click();await click('category-Land')
  await click('crown-crown');await click('yes');await finishWork(page)
  await click('category-Terminals');await click('crown-terminal');await click('yes');await finishWork(page)
  await click('category-Gates');await click('stand-C1');await click('build-C1');await click('yes');await finishWork(page)
  await expect(page.locator('#officeContent')).toContainText('Available')
  await click('category-Facilities');await click('crownBays')
  await expect(page.locator('#planner h2')).toContainText('Crown')
})
import {port} from './hub'
test('certifies international service and unlocks Azure Islands in the office',async({page})=>{
  const s=port()
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data:JSON.stringify(s)})
  await page.goto('/')
  await page.locator('#expandOpen').click();await page.locator('[data-act=category-Facilities]').click()
  await page.locator('[data-act=crownBays]').click();await page.getByRole('button',{name:/Immigration desks.*25,000/}).click()
  await page.locator('#construct').click();await finishWork(page);await page.locator('#closePlanner').click()
  await expect(page.locator('#tierHud')).toHaveText('T4')
  await page.locator('#officeOpen').click();await page.locator('[data-tab=Routes]').click()
  await page.locator('[data-act=route-azure]').click();await page.locator('[data-act=yes]').click()
  await expect(page.locator('[data-act=hold-azure]')).toBeVisible()
})
import {freightBase} from './hub'
test('buys a Titan and delivers a live freight contract from C4',async({page})=>{
  test.setTimeout(150000)
  const s=freightBase()
  for(const a of s.fleet)a.grounded=true
  await page.addInitScript(({k,data})=>{if(!localStorage.getItem(k))localStorage.setItem(k,data)},{k:KEY,data:JSON.stringify(s)})
  await page.goto('/')
  await page.locator('#speed').click();await page.locator('#officeOpen').click()
  await page.locator('[data-tab=Dealership]').click();await page.locator('[data-act=buy-titan]').click()
  await page.locator('[data-act=yes]').click();await page.locator('#moreFlights').click();await page.locator('[data-tab=Cargo]').click()
  await page.locator('[data-act=job-greenfield]').click()
  await expect(page.locator('#officeContent')).toContainText('26 / 60 t reserved')
  await expect(page.locator('#officeContent')).toContainText('1 contract · 26 t',{timeout:115000})
  await page.reload()
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).cargo.deliveries,KEY)).toBeGreaterThanOrEqual(1)
})

import {fitDepot} from '../src/simulation/logistics'
import {unlock} from '../src/simulation/fleet'
test('profiles a developed airport and checks management panels across nine viewports',async({page})=>{
  test.setTimeout(180000)
  const s=freightBase()
  fitDepot(s,'hangar',0);fundSound(s,'heavy')
  place(s,1,'duty',0,'C');unlock(s,'azure')
  for(const g of ['B4','C1','C2','C3','C4','C5'] as const){
    const id=s.nextId
    expect(purchase(s,g==='C1'?'skyline':g==='C4'?'titan':'sparrow',id)).toBe(true)
    expect(dispatch(s,id,g,g==='C1'?'azure':'greenfield')).toBe(true)
  }
  for(let n=0;n<1200;n++)tick(s)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(({k,data})=>localStorage.setItem(k,data),{k:KEY,data:JSON.stringify(s)})
  await page.goto('/?profile')
  await page.locator('#cameraToggle').click();await page.locator('#reset').click()
  await page.waitForFunction(()=>Number(document.querySelector('canvas#world')?.getAttribute('data-draw-calls'))>0)
  const sample=await page.evaluate(async()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#world')!
    const start=performance.now()
    for(let n=0;n<30;n++)await new Promise(requestAnimationFrame)
    const ms=(performance.now()-start)/30
    return {...canvas.dataset,ms,fps:1000/ms}
  })
  console.info('Chromium software rendering sample',sample)
  await page.locator('#officeOpen').click()
  for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1280,720],[390,844],[360,800],[412,915],[844,390],[800,360]]){
    await page.setViewportSize({width,height})
    for(const tab of ['Expansion','Cargo','Staff','Routes','Fleet','Dealership']){
      if(await page.locator('[data-tab="'+tab+'"]').isHidden())await page.locator('#moreFlights').click()
      await page.locator('[data-tab="'+tab+'"]').click()
      const issues=await page.locator('#office').evaluate(panel=>{
        const bad:string[]=[]
        if(panel.scrollWidth>panel.clientWidth+1)bad.push('horizontal overflow')
        panel.querySelectorAll('button,select').forEach(control=>{
          const b=control.getBoundingClientRect()
          if(b.width&&(b.width<44||b.height<44))bad.push(control.textContent??control.id)
        })
        return bad
      })
      expect(issues,width+' × '+height+' '+tab).toEqual([])
    }
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('#office')).toBeHidden()
  expect(errors).toEqual([])
})

test.describe('Direct display settings',()=>{
  test.use({viewport:{width:360,height:800},deviceScaleFactor:2,hasTouch:true})
  test('applies live WebGL buffer and shadow changes, restores settings and keeps Help separate',async({page})=>{
    await page.goto('/?profile')
    const gear=page.getByRole('button',{name:'Settings',exact:true})
    const gearBox=await gear.boundingBox()
    expect(gearBox?.width).toBeGreaterThanOrEqual(44)
    expect(gearBox?.height).toBeGreaterThanOrEqual(44)
    await gear.tap()
    await expect(page.getByRole('dialog',{name:'Settings'})).toBeVisible()
    await expect(page.locator('#buy')).toBeHidden()
    for(const id of ['close','quality','showFps','volume','audioEnabled','reduceMotion']){
      const box=await page.locator('#'+id).boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(44)
      expect(box?.height).toBeGreaterThanOrEqual(44)
    }
    const canvas=page.locator('#world')
    for(const [quality,ratio] of [['Low',1],['High',1.5],['Medium',1.25]] as const){
      await page.getByLabel('Graphics').click();await page.getByRole('option',{name:quality}).click()
      await expect.poll(()=>canvas.evaluate(c=>{
        const gl=(c as HTMLCanvasElement).getContext('webgl2')!
        return [gl.drawingBufferWidth/c.clientWidth,gl.drawingBufferHeight/c.clientHeight,c.dataset.shadows]
      })).toEqual([ratio,ratio,String(quality!=='Low')])
    }
    await page.getByLabel('Live FPS counter').check()
    await page.getByLabel('Mute audio').uncheck()
    await page.getByLabel('Master volume').press('Home')
    await page.getByLabel('Reduced motion').check()
    await page.locator('#close').tap()
    await expect(page.locator('#fps')).toHaveText(/^[1-9]\d* FPS$/)
    await page.reload()
    await expect(page.locator('#fps')).toBeVisible()
    await gear.tap()
    await expect(page.getByLabel('Live FPS counter')).toBeChecked()
    await expect(page.getByLabel('Mute audio')).not.toBeChecked()
    await expect(page.getByLabel('Master volume')).toHaveValue('0')
    await expect(page.getByLabel('Reduced motion')).toBeChecked()
    await page.keyboard.press('Escape')
    await openUpgrade(page,true)
    await page.locator('#preferences summary').tap()
    await expect(page.getByLabel('Airport audio')).toBeChecked()
    await page.getByLabel('Live FPS counter').uncheck()
    await expect(page.locator('#fps')).toBeHidden()
  })
})

test('uses the live guide action and keeps the next reward accessible across HUD sizes',async({page})=>{
  test.setTimeout(90000)
  await page.goto('/')
  await page.locator('#pause').click()
  await expect(page.locator('#guideText')).toContainText('Prepare gate')
  await page.locator('#officeOpen').click()
  await page.locator('#boost').click()
  await page.locator('#officeClose').click()
  await expect(page.locator('#guideText')).toContainText('automatically')
  await expect(page.locator('#guideClaim')).toContainText('$150')
  for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1280,720],[390,844],[360,800],[412,915],[844,390],[800,360]]){
    await page.setViewportSize({width,height})
    const issues=await page.evaluate(()=>{
      const failures:string[]=[]
      const nodes=document.querySelectorAll<HTMLElement>('#guideSkip,#guideClaim,#missionsOpen,#settingsOpen,#officeOpen,#expandOpen,#guideText')
      for(const node of nodes){
        const r=node.getBoundingClientRect()
        if(r.width<44||r.height<44||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||
          !node.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))failures.push(node.id)
      }
      const guide=document.querySelector('#guide')!.getBoundingClientRect()
      for(const selector of ['#actions','#timeTools','#resources','#officeOpen','#expandOpen','#opsOpen','#cameraTools']){
        const r=document.querySelector(selector)!.getBoundingClientRect()
        if(guide.left<r.right&&guide.right>r.left&&guide.top<r.bottom&&guide.bottom>r.top)failures.push(selector)
      }
      return failures
    })
    expect(issues,width+'x'+height).toEqual([])
  }
  await page.locator('#guideClaim').click()
  await expect(page.locator('#cash')).toHaveText('$10,150')
  await page.reload()
  await expect(page.locator('#guideClaim')).toBeHidden()
})

test('keeps opportunity time on pause and lets a player release a stalled contract',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto('/')
  await page.locator('#pause').click()
  await page.locator('#missionsOpen').click()
  await expect(page.locator('#missionsContent')).toContainText('+$288 net')
  await page.locator('#contracts summary').first().click()
  await page.locator('[data-contract=tourism_coast]').click()
  await page.locator('.release summary').click()
  await page.locator('[data-release=tourism_coast]').click()
  await page.locator('[data-contract=shuttle_greenfield]').click()
  await page.locator('#events summary').click()
  await page.locator('[data-event=charter]').click()
  await expect(page.locator('#offerTime')).toHaveText('180s left')
  await page.keyboard.press('Escape')
  await page.locator('#pause').click()
  await page.locator('#missionsOpen').click()
  await expect(page.locator('#offerTime')).not.toHaveText('180s left')
  await page.reload();await page.locator('#missionsOpen').click()
  await expect(page.locator('[data-event=charter]')).toHaveText('Booked')
  await expect(page.locator('[data-release=shuttle_greenfield]')).toHaveCount(1)
})
