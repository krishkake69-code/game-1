import {expect,type Page} from '@playwright/test'

export async function openUpgrade(page:Page,touch=false){
  for(const selector of ['#expandOpen','[data-act=category-Terminals]','#work-hall [data-act=hall]']){
    const button=page.locator(selector)
    await button.scrollIntoViewIfNeeded()
    const size=await button.boundingBox()
    expect(size?.width).toBeGreaterThanOrEqual(44)
    expect(size?.height).toBeGreaterThanOrEqual(44)
    if(touch)await button.tap()
    else await button.click()
  }
  await expect(page.locator('#panel')).toBeVisible()
}
