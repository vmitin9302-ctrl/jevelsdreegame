import { test,expect,type Page } from '@playwright/test'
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
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
  await expect(page.locator('.hud strong').last()).toHaveText('21')
})
