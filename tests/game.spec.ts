import {test,expect} from '@playwright/test'
test('runs the first rotation, upgrades, and restores the terminal',async({page})=>{
  test.setTimeout(150000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto('/');await expect(page.locator('#phase')).toHaveText('Final approach')
  await page.getByRole('button',{name:'Manage terminal'}).click()
  await page.getByRole('button',{name:/Expand terminal/}).click()
  await expect(page.locator('#cash')).toHaveText('$6,500')
  await page.reload();await expect(page.locator('#level')).toHaveText('LV. 2')
  await page.locator('#speed').click();await expect(page.locator('#flights')).toHaveText('1',{timeout:120000})
  await expect(page.locator('#cash')).toHaveText('$7,760');expect(errors).toEqual([])
})
test('phone layout keeps management and camera controls accessible',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await page.getByRole('button',{name:'Rotate camera'}).click();await page.getByRole('button',{name:'Reset camera'}).click()
  await page.getByRole('button',{name:'Manage terminal'}).click();await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('#fatal')).toBeHidden()
})
test('fits out a bay, collects the grant and preserves the layout',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.getByRole('button',{name:'Build concourse'}).click()
  await page.getByRole('button',{name:/Harbor café.*320/}).click()
  await page.getByRole('button',{name:'Rotate ↻'}).click()
  await page.getByRole('button',{name:'Build · $2,400'}).click()
  await expect(page.locator('#flightValue')).toHaveText('$1,580 / flight')
  await page.getByRole('button',{name:'Move',exact:true}).click()
  await page.getByRole('button',{name:'Bay 03 available'}).click()
  await page.getByRole('button',{name:'Close construction'}).click()
  await page.getByRole('button',{name:'Claim $600'}).click()
  await page.reload();await expect(page.locator('#cash')).toHaveText('$8,200')
  await page.getByRole('button',{name:'Build concourse'}).click()
  await expect(page.getByRole('button',{name:'Bay 03 Harbor café'})).toBeVisible()
})
test('buys an aircraft, inspects its hangar assignment and records the sale',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Flight office'}).click()
  await page.getByRole('button',{name:'Dealership',exact:true}).click()
  await page.getByRole('button',{name:'Buy · $8,000',exact:true}).click()
  await page.getByRole('button',{name:'Confirm',exact:true}).click()
  await expect(page.locator('#officeCash')).toHaveText('$2,000')
  await page.getByRole('button',{name:'Fleet',exact:true}).click()
  await page.getByRole('button',{name:'Sell · $4,400'}).click();await page.getByRole('button',{name:'Confirm',exact:true}).click()
  await page.getByRole('button',{name:'Finance',exact:true}).click()
  await expect(page.locator('#officeContent')).toContainText('Sale · Regional Sparrow')
  await expect(page.locator('#officeCash')).toHaveText('$6,400')
})
test('hires a crew member on a phone and shows the dispatch payroll',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await page.getByRole('button',{name:'Flight office'}).click()
  await page.getByRole('button',{name:'Staff',exact:true}).click()
  await page.getByRole('button',{name:'Hire · $250'}).first().click()
  await page.getByRole('button',{name:'Confirm',exact:true}).click()
  await expect(page.locator('#officeContent')).toContainText('Check-in agents · 1/3')
  await expect(page.locator('#officeContent')).toContainText('$131')
  await expect(page.locator('#officeCash')).toHaveText('$9,750')
})

import {initial,upgrade} from '../src/simulation/airport'
import {openGate} from '../src/simulation/concourse'
import {purchase} from '../src/simulation/fleet'
import {KEY} from '../src/platform/save'
test('reclaims land, opens A2, assigns a hangared aircraft and settles a new-gate flight on mobile',async({page})=>{
  test.setTimeout(180000)
  const seed=initial();seed.cash=100000;seed.flights=1;upgrade(seed);openGate(seed);purchase(seed,'falcon',seed.nextId)
  await page.addInitScript(({key,state})=>{if(!localStorage.getItem(key))localStorage.setItem(key,state)},{key:KEY,state:JSON.stringify(seed)})
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  await page.getByRole('button',{name:'Flight office'}).click();await page.getByRole('button',{name:'Expansion',exact:true}).click()
  await page.getByRole('button',{name:'Reclaim · $12,000'}).click()
  await page.getByRole('button',{name:'Cancel',exact:true}).click()
  await expect(page.getByRole('button',{name:'Build A2'})).toBeDisabled()
  for(const name of ['Reclaim · $12,000','Build A2 · $7,500']){
    await page.getByRole('button',{name}).click();await page.getByRole('button',{name:'Confirm',exact:true}).click()
  }
  await page.getByRole('button',{name:'Fleet',exact:true}).click()
  await page.getByRole('button',{name:'SB 003 · Coastal Falcon'}).click()
  await page.locator('#assignGate').selectOption('A2');await page.getByRole('button',{name:'Apply schedule'}).click()
  await page.reload();await page.locator('#speed').click()
  await expect.poll(async()=>page.evaluate(key=>{
    const s=JSON.parse(localStorage.getItem(key)!);return s.fleet.find((a:{gate:string})=>a.gate==='A2')?.flights??0
  },KEY),{timeout:150000}).toBeGreaterThan(0)
})
