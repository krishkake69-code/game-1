import { test, expect } from '@playwright/test'
import { KEY } from '../src/platform/save'
import { frames } from './frames'

for (const { name, data, width, height } of frames()) {
  test(name, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(({ key, data }) => {
      if (location.origin === 'http://127.0.0.1:4173' && !localStorage.getItem(key))
        localStorage.setItem(key, data)
    }, { key: KEY, data })
    await page.goto('/?profile')
    await page.locator('#pause').click()
    await expect(page.locator('#world')).toHaveAttribute('data-draw-calls', /^[1-9]/, { timeout: 30000 })
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByLabel('Graphics').click()
    await page.getByRole('option', { name: 'High' }).click()
    await page.locator('#close').click()
    await expect(page.locator('#world')).toHaveAttribute('data-shadows', 'true')
    if (name === '09-league') {
      await page.locator('#missionsOpen').click()
      await page.locator('#leagueOpen').click()
      await expect(page.locator('.leagueBoard li')).toHaveCount(7)
    }
    console.log(name, 'Shift+K saves a take, Shift+N advances without saving')
    for (;;) {
      const action = await page.evaluate(() => new Promise<string>(resolve => {
        function listen(e: KeyboardEvent) {
          if (!e.shiftKey || e.repeat || !['KeyK', 'KeyN'].includes(e.code)) return
          e.preventDefault()
          e.stopImmediatePropagation()
          window.removeEventListener('keydown', listen, true)
          resolve(e.code)
        }
        window.addEventListener('keydown', listen, true)
      }))
      if (action === 'KeyN') break
      const path = 'marketing/screenshots/' + name + '-' + width + 'x' + height + '-' + Date.now() + '.png'
      await page.screenshot({ path, scale: 'css' })
      console.log('Saved', path)
    }
  })
}
