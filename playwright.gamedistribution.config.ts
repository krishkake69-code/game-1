import {defineConfig} from '@playwright/test'
import standalone from './playwright.config'

const baseURL='http://127.0.0.1:4175'
export default defineConfig({
  ...standalone,
  testMatch:['**/gamedistribution.integration.ts'],
  projects:[{name:'gamedistribution'}],
  use:{...standalone.use,baseURL},
  webServer:{command:'npm run preview -- --outDir dist-gamedistribution --host 127.0.0.1 --port 4175 --strictPort',url:baseURL}
})
