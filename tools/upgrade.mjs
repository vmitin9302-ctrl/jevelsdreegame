import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {createServer} from 'node:http'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
import {deepStrictEqual,ok} from 'node:assert'
const previous=process.argv[2]
if(!previous||!existsSync(resolve(previous,'sw.js')))throw Error('Pass path to a previous release folder')
const older=await preview({configFile:false,build:{outDir:resolve(previous)},preview:{host:'127.0.0.1',port:4191}})
let active=older
const newer=await preview({configFile:false,preview:{host:'127.0.0.1',port:4192}})
const server=createServer((req,res)=>active.middlewares(req,res))
server.listen(4193,'127.0.0.1')
let browser
try{
  browser=await chromium.launch({channel:process.env.PLAY_CHANNEL})
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=id=>page.locator('[data-do="'+id+'"]').click()
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')))
  const field=page.locator('#field[data-busy="false"]')
  await page.goto('http://127.0.0.1:4193/')
  await click('skip')
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
  await click('prepare')
  await click('start')
  const box=await field.boundingBox()
  for(const i of (await state()).round.level.solution[0]){
    await page.touchscreen.tap(box.x+(i%8+.5)*box.width/8,box.y+(Math.floor(i/8)+.5)*box.height/8)
  }
  await page.locator('#app:not(.busy)').waitFor()
  const before=await state()
  ok(before.round.turn>0)
  active=newer
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()})
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting)
  ok(!await page.locator('.update').count())
  await click('pause')
  await click('home')
  await Promise.all([page.waitForEvent('load'),click('update')])
  await field.waitFor()
  deepStrictEqual((await state()).round,before.round)
  await click('pause')
  await click('home')
  await click('settings')
  await page.locator('[data-do="download"]').waitFor()
  deepStrictEqual(errors,[])
  const resumed=(await state()).round
  deepStrictEqual(resumed.board,before.round.board)
  await click('resume')
  await click('continue')
  const pair=before.round.level.solution[1]
  if(pair){
    const rect=await field.boundingBox()
    for(const i of pair)await page.touchscreen.tap(rect.x+(i%8+.5)*rect.width/8,rect.y+(Math.floor(i/8)+.5)*rect.height/8)
    await page.locator('#app:not(.busy)').waitFor()
    const next=await state()
    ok(next.level>before.level||next.round.turn>before.round.turn)
  }
  deepStrictEqual(errors,[])
  console.log('Previous release → dist · preserved and continued round at turn',before.round.turn)
}finally{
  await browser?.close()
  for(const s of [server,older.httpServer,newer.httpServer])s.close()
}
