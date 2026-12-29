import { chromium,test,expect,type Page } from '@playwright/test'
import { generate } from '../src/core/levels'
import { begin, exchange, status } from '../src/core/round'
import { moves, type Pair } from '../src/core/board'
import { play } from '../src/core/play'

const click=(page:Page,id:string)=>page.locator(`[data-do="${id}"]`).click()
const field='#field[data-busy="false"]'
async function start(page:Page) {
  await page.goto('./')
  await click(page,'prepare')
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
}
async function move(page:Page, [a,b]:Pair, drag=false) {
  const box=(await page.locator(field).boundingBox())!
  const pos=(i:number):Pair=>[box.x+(i%8+.5)*box.width/8,box.y+(Math.floor(i/8)+.5)*box.height/8]
  if (drag) {
    await page.mouse.move(...pos(a))
    await page.mouse.down()
    await page.mouse.move(...pos(b),{steps:6})
    await page.mouse.up()
  } else {
    await page.touchscreen.tap(...pos(a))
    await page.touchscreen.tap(...pos(b))
  }
  await page.locator('#app:not(.busy)').waitFor()
}

test('меню, отмена, свайп, касание, победа и сохранение', async ({page},info)=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('./')
  await expect(page.locator('[data-do="prepare"]')).toBeVisible()
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(800)
  await page.screenshot({path:info.outputPath('menu.png')})
  await click(page,'prepare')
  await page.waitForTimeout(400)
  await page.screenshot({path:info.outputPath('ready.png')})
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
  await page.waitForTimeout(700)
  await page.screenshot({path:info.outputPath('match.png')})
  const level=generate(1)
  const bad=level.board.tiles.findIndex((_,i)=>i%8<7 && !play(level.board,[i,i+1]))
  await move(page,[bad,bad+1],true)
  await expect(page.locator('.hud strong').last()).toHaveText(String(level.turns))
  for(const [i,pair] of level.solution.entries()) await move(page,pair,i===0)
  await expect(page.getByText('Победа!')).toBeVisible()
  await page.waitForTimeout(400)
  await page.screenshot({path:info.outputPath('won.png')})
  await page.reload()
  await expect(page.locator('[data-do="prepare"]')).toContainText('2')
  await click(page,'shop')
  await click(page,'up-extra')
  await page.waitForTimeout(400)
  await page.screenshot({path:info.outputPath('shop.png')})
  await page.reload()
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!).ranks.extra)).toBe(2)
  expect(errors).toEqual([])
})

test('поражение без награды, повтор, расход инструмента и пауза', async ({page},info)=>{
  await start(page)
  const r=begin(generate(1))
  while(status(r)==='active') {
    const list=moves(r.board.tiles)
    const avoid=list.filter(pair=>play(r.board,pair)!.gems[r.level.target]===0)
    const choices=avoid.length ? avoid : list
    const pair=choices[1] ?? choices[0]
    exchange(r,pair)
    await move(page,pair)
  }
  await expect(page.locator('h2')).toHaveText('Ходы закончились')
  await page.waitForTimeout(350)
  await page.screenshot({path:info.outputPath('lost.png')})
  await click(page,'retry')
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
  await page.locator('[data-tool="extra"]').click()
  await expect(page.locator('.hud strong').last()).toHaveText('23')
  await click(page,'pause')
  await click(page,'resume')
  await click(page,'leave')
  await click(page,'home')
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!).level)).toBe(1)
})

test('карта, покупка, закрытая зона и дополнительный ход при 430 × 932', async({page},info)=>{
  await page.setViewportSize({width:430,height:932})
  await page.goto('./')
  await click(page,'farm')
  await expect(page.locator('.plot')).toHaveCount(12)
  await page.waitForTimeout(650)
  await page.screenshot({path:info.outputPath('farm.png')})
  await click(page,'plot-11')
  await expect(page.getByText(/Нужно ещё звёзд/)).toBeVisible()
  await click(page,'resume')
  await click(page,'plot-1')
  await page.waitForTimeout(400)
  await page.screenshot({path:info.outputPath('well.png')})
  await click(page,'build-1')
  await page.reload()
  await click(page,'prepare')
  await expect(page.getByText(/Ходы \+1/)).toBeVisible()
  await expect(page.getByText('Ходов в запасе · 21')).toBeVisible()
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
  await expect(page.locator('.hud strong').last()).toHaveText('21')
  await page.waitForTimeout(600)
  await page.screenshot({path:info.outputPath('large.png')})
  await page.locator('[data-tool="mix"]').click()
  await expect(page.locator('[data-tool="mix"] b')).toHaveText('2')
  // First construction awards a hammer in addition to the initial three.
  const hammers=page.locator('[data-tool="hammer"] b')
  await expect(hammers).toHaveText('4')
  await page.locator('[data-tool="hammer"]').click()
  await expect(page.locator('.tip')).toContainText('Коснись камня')
  const box=(await page.locator(field).boundingBox())!
  await page.touchscreen.tap(box.x+box.width/16,box.y+box.height/16)
  await expect(hammers).toHaveText('3')
  await page.locator(field).waitFor()
  await click(page,'pause')
  await expect(page.getByText('Продолжить')).toBeVisible()
})


test('PWA запускает первую партию, ферму и звук без сети', async({page,context},info)=>{
  test.skip(!process.env.PLAY_URL,'Укажите адрес собранной игры в PLAY_URL')
  test.setTimeout(120_000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('./')
  await click(page,'settings')
  await expect(page.locator('#offline')).toHaveText('Можно играть без сети',{timeout:60_000})
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await expect(page.locator('#debug')).toHaveCount(0)
  await click(page,'sound')
  await click(page,'music')
  await page.waitForTimeout(360)
  await page.screenshot({path:info.outputPath('settings.png')})
  await context.setOffline(true)
  await page.reload()
  await click(page,'settings')
  await expect(page.locator('[data-do="sound"]')).toContainText('выкл')
  await expect(page.locator('[data-do="music"]')).toContainText('выкл')
  await click(page,'sound')
  await click(page,'music')
  await click(page,'resume')
  const audio=await page.evaluate(async()=>{
    const data=await fetch('./assets/audio/orchard.mp3',{headers:{Range:'bytes=4-35'}})
    const sfx=await fetch('./assets/audio/spark.mp3')
    return [data.status,(await data.arrayBuffer()).byteLength,sfx.status]
  })
  expect(audio).toEqual([206,32,200])
  await click(page,'prepare')
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
  const lesson=generate(1)
  for (const pair of lesson.solution) await move(page,pair)
  await expect(page.getByText('Победа!')).toBeVisible()
  await click(page,'farm')
  await click(page,'plot-0')
  await click(page,'build-0')
  await page.reload()
  await expect(page.locator('[data-do="prepare"]')).toContainText('2')
  await click(page,'farm')
  await expect(page.locator('.built')).toHaveCount(1)
  expect(errors).toEqual([])
})


test('PWA проходит проверку установки в чистом профиле Chrome на ПК',async({},info)=>{
  test.skip(!process.env.PLAY_URL,'Нужна собранная игра')
  const context=await chromium.launchPersistentContext('',{
    channel:process.env.PLAY_CHANNEL,viewport:{width:1440,height:900}
  })
  try {
    const page=await context.newPage()
    await page.goto(process.env.PLAY_URL!)
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    const cdp=await context.newCDPSession(page)
    const {installabilityErrors}=await cdp.send('Page.getInstallabilityErrors')
    expect(installabilityErrors).toEqual([])
    const box=(await page.locator('#app').boundingBox())!
    expect(Math.abs(box.x+box.width/2-720)).toBeLessThan(1)
    await page.waitForTimeout(800)
    await page.screenshot({path:info.outputPath('desktop.png')})
  } finally { await context.close() }
})
