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
