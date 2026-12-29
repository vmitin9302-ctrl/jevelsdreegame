import { test,expect,type Page } from '@playwright/test'
import { pack } from '../src/core/archive'
import { generate } from '../src/core/levels'
import { begin,exchange } from '../src/core/round'
import { initial } from '../src/core/save'
import { kind,Rainbow } from '../src/core/board'

async function field(page:Page,tiles?:number[],reduced=false){
  const p=initial()
  p.intro=true
  p.level=2
  p.reduced=reduced
  const r=p.round=begin(generate(2),p)
  if(tiles)r.board.tiles=tiles
  await page.addInitScript(value=>{
    if(!localStorage.getItem('jevels.dree'))localStorage.setItem('jevels.dree',value)
  },pack(p))
  await page.goto('./')
  await page.locator('#field[data-busy=false] canvas').waitFor()
  return r
}
const tap=async(page:Page,i:number)=>{
  const box=(await page.locator('#field').boundingBox())!
  await page.touchscreen.tap(box.x+box.width*(i%8+.5)/8,box.y+box.height*(Math.floor(i/8)+.5)/8)
}
const read=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!))
const pattern=()=>Array.from({length:64},(_,j)=>(j%8+2*Math.floor(j/8))%5)

test('V4 · карточка при создании и переход в урок с сохранением поляны',async({page})=>{
  const tiles=pattern()
  tiles[19]=tiles[26]=tiles[28]=tiles[29]=tiles[30]=0
  tiles[27]=2
  const r=await field(page,tiles,true)
  await tap(page,19)
  await tap(page,27)
  exchange(r,[19,27])
  const card=page.locator('.lesson-card')
  await expect(card).toContainText('Радуга')
  const save=await read(page)
  expect(save.rainbowCard).toBe(true)
  expect(save.round.board.tiles.some((v:number)=>kind(v)===Rainbow)).toBe(true)
  await card.click()
  await expect(page.locator('.training h3')).toHaveText('Радуга')
  await page.reload()
  await expect(page.locator('#field canvas')).toBeVisible()
  expect((await read(page)).round.board.tiles).toEqual(r.board.tiles)
  await expect(card).toHaveCount(0)
})

test('V4 · одиночное касание и отмена отложенного выбора при паузе',async({page})=>{
  const tiles=pattern()
  tiles[0]=40
  const r=await field(page,tiles)
  await tap(page,0)
  await page.locator('[data-do=pause]').click()
  await page.waitForTimeout(520)
  expect((await read(page)).round.turns).toBe(r.turns)
  await page.locator('[data-do=resume]').click()
  await tap(page,0)
  exchange(r,[0,0])
  await expect.poll(async()=>(await read(page)).round?.turns).toBe(r.turns)
  await page.locator('#app:not(.busy)').waitFor()
  expect((await read(page)).round.board.tiles).toEqual(r.board.tiles)
})

test('V4 · второй тап задаёт цвет вместо автоактивации',async({page})=>{
  const tiles=pattern()
  tiles[1]=40
  const r=await field(page,tiles)
  await tap(page,1)
  await tap(page,2)
  exchange(r,[1,2])
  await page.locator('#app:not(.busy)').waitFor()
  expect((await read(page)).round.board.tiles).toEqual(r.board.tiles)
  expect((await read(page)).round.turns).toBe(r.turns)
})
