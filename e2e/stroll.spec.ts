import { expect,test,type Page } from '@playwright/test'
import { pack } from '../src/core/archive'
import { initial,type Save } from '../src/core/save'

const act=(page:Page,id:string)=>page.locator('[data-do="yard-'+id+'"]').first().tap()
const saved=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!) as Save)
async function open(page:Page,setup?:(p:Save)=>void){
  const p=initial()
  p.intro=true;p.level=24;p.land.free=false;p.land.adopted=true
  p.farm.fill(3);p.land.visit=1
  p.garden.layout=p.garden.layout.map((_,i)=>i%3)
  for(let i=1;i<p.level;i++)p.stars[i]=3
  setup?.(p)
  await page.addInitScript(v=>{if(!localStorage.getItem('jevels.dree'))localStorage.setItem('jevels.dree',v)},pack(p))
  await page.goto('./')
  await page.locator('[data-do=farm]').tap()
}

test('P1 · во дворе ходят питомцы, касание на ходу открывает карточку',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await open(page)
  const pets=page.locator('.critter')
  const hen=page.locator('.critter[data-do=yard-pet-0]')
  const before=(await saved(page)).land.pets
  await expect(pets).toHaveCount(3)
  const first=await hen.boundingBox()
  await expect(hen.locator('.stride .paw')).toHaveCount(2)
  await page.waitForTimeout(920)
  const last=await hen.boundingBox()
  expect(Math.hypot(last!.x-first!.x,last!.y-first!.y)).toBeGreaterThan(12)
  await page.screenshot({path:info.outputPath('moving.png')})
  const box=(await hen.boundingBox())!
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  await expect(page.locator('.pet-state')).toContainText('Плюша')
  expect((await saved(page)).land.pets).toEqual(before)
  await act(page,'map')
  await page.waitForTimeout(4950)
  await page.screenshot({path:info.outputPath('rest.png')})
  await act(page,'regions')
  await act(page,'zone-4')
  await expect(pets).toHaveCount(4)
  await page.waitForTimeout(3340)
  await page.screenshot({path:info.outputPath('pasture.png')})
  await act(page,'zone-3')
  await expect(pets).toHaveCount(2)
  await page.waitForTimeout(2960)
  await page.screenshot({path:info.outputPath('pond.png')})
  expect((await saved(page)).land.pets).toEqual(before)
})

test('P1 · в спокойном режиме и при украшении питомцы не двигаются',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await open(page)
  const pet=page.locator('.critter').first()
  const before=await pet.boundingBox()
  await page.waitForTimeout(2400)
  expect(await pet.boundingBox()).toEqual(before)
  await expect(page.locator('.stride')).toHaveCount(0)
  await act(page,'spot-1')
  await expect(page.locator('.critter[data-route]')).toHaveCount(0)
  await act(page,'map')
  await act(page,'pet-8')
  await expect(page.locator('.pet-state')).toContainText('Барни')
})
