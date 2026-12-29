import {test,expect,type Page} from '@playwright/test'
import { initial,type Save } from '../src/core/save'
import { pack } from '../src/core/archive'
import { finale } from '../src/config/story'
import type { Pair } from '../src/core/board'

const tap=(page:Page,id:string)=>page.locator(`[data-do="${id}"]:not([inert] *)`).click()
const data=(page:Page):Promise<Save>=>page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!))
async function load(page:Page,p=initial()){
  p.intro=p.reduced=true
  await page.addInitScript(raw=>{if(!localStorage.getItem('jevels.dree'))localStorage.setItem('jevels.dree',raw)},pack(p))
  await page.goto('./')
  await page.locator('.home').waitFor()
}
const failures=new WeakMap<Page,string[]>()
test.beforeEach(({page})=>{
  const errors:string[]=[]
  failures.set(page,errors)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
})
test.afterEach(({page})=>{expect(failures.get(page)).toEqual([])})
async function swap(page:Page,pair:Pair){
  const box=(await page.locator('#field[data-busy="false"]').boundingBox())!
  for(const i of pair)await page.touchscreen.tap(box.x+(i%8+.5)*box.width/8,box.y+(Math.floor(i/8)+.5)*box.height/8)
  await page.locator('#app:not(.busy)').waitFor()
}
async function solve(page:Page){
  await page.locator('#field[data-busy="false"]').waitFor()
  for(const pair of (await data(page)).round!.level.solution)await swap(page,pair)
}
test('G1 · ручей и повтор финала',async({page})=>{
  const p=initial()
  p.level=finale
  await load(page,p)
  await tap(page,'prepare')
  await tap(page,'start')
  await solve(page)
  await expect(page.locator('.spring')).toBeVisible()
  await tap(page,'home')
  await page.reload()
  await tap(page,'book')
  await tap(page,'manual')
  await tap(page,'scene')
  await expect(page.locator('.spring')).toBeVisible()
  expect((await data(page)).level).toBe(finale+1)
})

test('G3 · звёзды и заряд из урожая',async({page})=>{
  const p=initial()
  p.level=26
  for(let i=1;i<26;i++)p.stars[i]=1
  p.farm[16]=1
  await load(page,p)
  await tap(page,'book')
  await tap(page,'market')
  await tap(page,'claimstar-0')
  await tap(page,'book')
  await tap(page,'resume')
  await tap(page,'farm')
  await tap(page,'yard-recipes')
  await tap(page,'yard-forge-0')
  expect((await data(page)).inventory.hammer).toBe(4)
})

test('G4 · попытка после перезагрузки и отправка только по нажатию',async({page})=>{
  await load(page)
  for(let i=0;i<2;i++){
    await tap(page,'book')
    await tap(page,'calendar')
    await tap(page,'race-daily')
    await page.locator('#field[data-busy="false"]').waitFor()
    if(!i)await page.reload()
  }
  for(const pair of (await data(page)).events.daily.run!.level.solution)await swap(page,pair)
  await tap(page,'calendar')
  await page.evaluate(()=>{Object.defineProperty(navigator,'share',{value:({text}:{text:string})=>{document.title=text}})})
  await tap(page,'share-daily')
  await expect(page).toHaveTitle(/🟩⬜⬜/)
  expect((await data(page)).events.daily.attempts).toBe(1)
})

import {curriculum} from '../src/config/school'
import {training} from '../src/core/school'
test('G5 · все занятия школы касаниями и повтор',async({page})=>{
  await page.setViewportSize({width:360,height:640})
  await load(page)
  await tap(page,'school')
  await tap(page,'learn-0')
  for(const [i,item] of curriculum.entries()){
    const {pair}=training(i)
    await page.locator('#field[data-busy="false"]').waitFor()
    if(item.tool)await tap(page,'practice')
    if(!item.tool)await swap(page,pair)
    if(item.tool==='hammer'){
      const box=(await page.locator('#field').boundingBox())!
      await page.touchscreen.tap(box.x+box.width*3.5/8,box.y+box.height*3.5/8)
    }
    await expect(page.locator('#exercise b')).toContainText('Получено')
    await tap(page,'learn-'+((i+1)%curriculum.length))
  }
  await swap(page,training(0).pair)
  await expect(page.locator('#exercise b')).toContainText('Получилось')
  expect((await data(page)).school.length).toBe(curriculum.length)
})

test('G6 · перенос фонаря и смена специализации',async({page})=>{
  const p=initial()
  p.level=60;p.farm.fill(3);p.coins=700
  for(let i=1;i<60;i++)p.stars[i]=3
  await load(page,p)
  await tap(page,'farm')
  await tap(page,'yard-summary')
  await tap(page,'yard-decorate-0')
  await tap(page,'yard-decorate-1')
  await tap(page,'yard-place-1-0')
  await expect(page.locator('.ornament.pos1')).toBeVisible()
  await tap(page,'yard-regions')
  await tap(page,'yard-zone-5')
  await tap(page,'yard-plot-16')
  await tap(page,'yard-spec-16-1')
  await tap(page,'yard-spec-16-2')
  expect((await data(page)).garden.spec[0]).toBe(2)
})

test('G7 · питомник, трюк и один ход от пса',async({page})=>{
  const p=initial()
  p.level=33;p.farm.fill(3);p.coins=800;p.land.pets[8].love=10
  p.kennel.families[8].lessons=4
  await load(page,p)
  await tap(page,'farm')
  await tap(page,'yard-pet-8')
  await tap(page,'yard-family-8')
  await tap(page,'yard-invite-8')
  for(let i=0;i<4;i++)await tap(page,'yard-bond-8')
  await tap(page,'yard-pair-8')
  expect((await data(page)).kennel.families[8].arrival).toBeGreaterThan(0)
  await tap(page,'yard-learntrick-8-2')
  await tap(page,'yard-guide-8')
  await tap(page,'yard-map')
  await tap(page,'prepare')
  await tap(page,'start')
  await page.locator('#field[data-busy="false"]').waitFor()
  const t=(await data(page)).round!.turns
  await page.locator('[data-summon]').click()
  await expect(page.locator('[data-summon]')).toBeDisabled()
  expect((await data(page)).round!.turns).toBe(t+1)
})

test('G8 · награды книги и недели',async({page})=>{
  const p=initial()
  p.level=151;p.tasks.total.combo=100
  await load(page,p)
  await tap(page,'book')
  await tap(page,'album')
  await expect(page.locator('.collection')).toContainText('Хранительница источника')
  await tap(page,'badge-0')
  await expect(page.locator('[data-do=badge-0]')).toBeDisabled()
  expect((await data(page)).shop.owned).toContain(0)
})

test('G9 · первая просьба и новая глава',async({page})=>{
  const p=initial()
  p.level=31
  await load(page,p)
  await tap(page,'book')
  await tap(page,'village')
  await tap(page,'request-0')
  expect((await data(page)).village.hedge).toBe(1)
  await tap(page,'book')
  await tap(page,'resume')
  await tap(page,'prepare')
  await expect(page.locator('.opening')).toContainText('Глава 2')
})

test('Гость и питомец доступны при движении',async({page})=>{
  await page.setViewportSize({width:360,height:640})
  const p=initial()
  p.level=100;p.intro=true;p.farm.fill(3);p.land.visit=0
  await page.addInitScript(raw=>localStorage.setItem('jevels.dree',raw),pack(p))
  await page.goto('./')
  await tap(page,'farm')
  await expect(page.locator('[data-do=yard-visit]')).toBeInViewport({ratio:.99})
  await tap(page,'yard-visit')
  await tap(page,'yard-greet')
  await tap(page,'yard-pet-8')
  await expect(page.locator('[data-do=yard-family-8]')).toBeAttached()
  expect((await data(page)).land.guests).toContain(0)
})
