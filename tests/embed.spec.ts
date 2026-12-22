import {test,expect} from '@playwright/test'
import {initial} from '../src/simulation/airport'
import {KEY} from '../src/platform/save'

test.use({hasTouch:true,viewport:{width:1024,height:900}})
test('embedded airport restores saves, resizes and respects real gameplay breaks',async({page,baseURL},info)=>{
  test.setTimeout(90000)
  const platform=info.project.name==='crazygames'
  const errors:string[]=[],external:string[]=[]
  const url='https://sdk.crazygames.com/crazygames-sdk-v3.js'
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(baseURL+'/'))external.push(r.url())})
  await page.route(url,r=>r.fulfill({contentType:'application/javascript',body:`
    const record=value=>window.events.push(value)
    window.CrazyGames={SDK:{environment:'crazygames',init:async()=>record('init'),game:{
      loadingStart:()=>record('load'),loadingStop:()=>record('ready'),
      gameplayStart:()=>record('start'),gameplayStop:()=>record('stop')
    }}}
  `}))
  const s=initial();s.cash=12345
  await page.addInitScript(({key,data})=>{
    Object.assign(window,{events:[]})
    if(!localStorage.getItem(key))localStorage.setItem(key,data)
  },{key:KEY,data:JSON.stringify(s)})
  await page.route('**/host.html',r=>r.fulfill({contentType:'text/html',body:
    '<iframe title="Airport" allow="fullscreen; autoplay" width="390" height="844" src="./index.html"></iframe>'}))
  await page.goto('/host.html')
  const game=page.frameLocator('iframe'),canvas=game.locator('#world')
  const events=()=>canvas.evaluate(()=>Reflect.get(window,'events'))
  const first=['init','load','ready','start']
  await expect(game.locator('#cash')).toHaveText('$12,345')
  await expect.poll(events).toEqual(platform?first:[])
  await game.locator('#pause').tap()
  await game.locator('#pause').tap()
  await game.locator('#settingsOpen').tap()
  await game.locator('#audioEnabled').uncheck()
  await expect(game.locator('#audioEnabled')).not.toBeChecked()
  await page.keyboard.press('Escape')
  await expect(game.locator('#panel')).toBeHidden()
  await page.locator('iframe').evaluate(f=>{f.setAttribute('width','844');f.setAttribute('height','390')})
  await expect.poll(()=>canvas.evaluate(c=>[c.clientWidth,c.clientHeight])).toEqual([844,390])
  await game.locator('#expandOpen').tap()
  await expect(game.locator('#office')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(game.locator('#office')).toBeHidden()
  await canvas.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))})
  await expect.poll(events).toEqual(platform?[...first,'stop','start','stop','start']:[])
  expect(external).toEqual(platform?[url]:[])
  expect(errors).toEqual([])
})
