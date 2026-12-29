import {chromium} from '@playwright/test'
import {preview} from 'vite'
const port=Number(process.env.SOAK_PORT??4189)
const server=await preview({configFile:false,build:{outDir:process.env.SOAK_DIST??'dist'},
  preview:{host:'127.0.0.1',port,strictPort:true}})
const errors=[]
let browser
try{
  browser=await chromium.launch({channel:process.env.PLAY_CHANNEL})
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(12_000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const click=id=>page.locator('[data-do="'+id+'"]').click()
  await page.goto('http://127.0.0.1:'+port+'/')
  await click('skip')
  const start=performance.now()
  let games=0,minute=0
  async function sample(){
    await page.locator('.home').waitFor()
    await page.waitForTimeout(500)
    await cdp.send('HeapProfiler.collectGarbage')
    const {metrics}=await cdp.send('Performance.getMetrics')
    const {documents,nodes,jsEventListeners}=await cdp.send('Memory.getDOMCounters')
    const bytes=metrics.find(m=>m.name==='JSHeapUsedSize').value
    console.log(JSON.stringify({seconds:Math.floor((performance.now()-start)/1000),games,bytes,documents,nodes,jsEventListeners,errors:errors.length}))
  }
  console.log(browser.version(),new Date().toISOString())
  while(minute<=30){
    if(performance.now()-start>=minute*60000){await sample();minute+=5;continue}
    const began=performance.now()
    await click('prepare')
    await click('start')
    const field=page.locator('#field[data-busy="false"]')
    await field.locator('canvas').waitFor()
    const moves=await page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')).round.level.solution)
    for(const pair of moves){
      const box=await field.boundingBox()
      for(const i of pair)await page.touchscreen.tap(box.x+(i%8+.5)*box.width/8,box.y+(Math.floor(i/8)+.5)*box.height/8)
      await page.locator('#app:not(.busy)').waitFor()
    }
    await page.getByText('Победа!').waitFor()
    games++
    if(games%5===0){
      await click('farm')
      await page.locator('.farm').waitFor()
      await page.waitForTimeout(1200)
    }
    await click('home')
    await page.waitForTimeout(Math.max(500,12000-(performance.now()-began)))
  }
  if(errors.length)throw Error(errors.slice(0,4).join('\n'))
}finally{await browser?.close();server.httpServer.close()}
