import {expect,test,type Page} from '@playwright/test'
import {KEY} from '../src/platform/save'

// Wait on the persisted simulation clock. A modal may cover the pause button.
export async function finishWork(page:Page){
  test.setTimeout(Math.max(test.info().timeout,480000))
  const pause=page.locator('#pause')
  const paused=await pause.getAttribute('aria-label')==='Resume simulation'
  const toggle=()=>pause.evaluate((button:HTMLButtonElement)=>button.click())
  if(paused)await toggle()
  try{
    await expect.poll(()=>page.evaluate(key=>{
      const saved=localStorage.getItem(key)
      return saved?(JSON.parse(saved).construction?.length??0):-1
    },KEY),{timeout:180000,intervals:[150,400,600]}).toBe(0)
  }finally{
    if(paused)await toggle()
  }
}
