import {defineConfig} from '@playwright/test'
import standalone from './playwright.config'

const baseURL='http://127.0.0.1:4174'
export default defineConfig({
  ...standalone,
  testMatch:['**/embed.spec.ts','**/mobile-map.spec.ts','**/portal.integration.ts'],
  projects:[{name:'crazygames'}],
  use:{...standalone.use,baseURL},
  webServer:{command:'npm run preview -- --outDir dist-crazygames --host 127.0.0.1 --port 4174 --strictPort',url:baseURL}
})
