import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e', timeout: 75_000, workers:1,
  use:{ baseURL:process.env.PLAY_URL ?? 'http://127.0.0.1:5173/',
    channel:process.env.PLAY_CHANNEL, hasTouch:true, viewport:{width:390,height:844} },
  webServer:process.env.PLAY_URL?undefined:{ command:'npm run dev -- --strictPort',url:'http://127.0.0.1:5173',reuseExistingServer:true }
})
