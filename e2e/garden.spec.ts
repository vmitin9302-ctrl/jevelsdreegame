import { test,expect,type Page } from '@playwright/test'
import { pack } from '../src/core/archive'
import { initial,type Save } from '../src/core/save'
import { feed } from '../src/core/pets'
import { plant } from '../src/core/products'
import { rules } from '../src/config/farm'

const now=Date.UTC(2026,11,29,9)
const act=(page:Page,id:string)=>page.locator('[data-do="'+id+'"]').first().click()
const state=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!) as Save)
async function start(page:Page,setup:(p:Save)=>void){
  const p=initial()
  p.intro=true;p.level=23;p.land.free=false;p.land.adopted=true
  p.farm[0]=2;p.farm[1]=p.farm[3]=p.farm[5]=1
  for(let n=1;n<p.level;n++)p.stars[n]=2
  setup(p)
  await page.clock.setFixedTime(now)
  await page.addInitScript(v=>{if(!localStorage.getItem('jevels.dree'))localStorage.setItem('jevels.dree',v)},pack(p))
  await page.goto('./')
  await act(page,'farm')
}

test('F1 · рост и повторная посадка с сохранением',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await start(page,()=>{})
  await act(page,'yard-beds')
  const shell=await page.locator('.garden-page').elementHandle()
  await expect(page.locator('.phase-0')).toHaveCount(2)
  await page.screenshot({path:info.outputPath('empty.png')})
  await act(page,'yard-sow-0')
  await act(page,'yard-sowall-0')
  await page.screenshot({path:info.outputPath('picker.png')})
  await act(page,'yard-plantall-0-0')
  await expect(page.locator('.phase-1')).toHaveCount(2)
  await page.clock.setFixedTime(now+10000)
  await expect(page.locator('.phase-2')).toHaveCount(2)
  await page.screenshot({path:info.outputPath('growing.png')})
  await page.clock.setFixedTime(now+30000)
  await expect(page.locator('[data-do=yard-pickall]')).toContainText('6')
  await page.clock.setFixedTime(now+60000)
  await expect(page.locator('[data-do=yard-pickall]')).toContainText('12')
  await page.waitForTimeout(500)
  await page.screenshot({path:info.outputPath('ripe.png')})
  await act(page,'yard-resow')
  expect(await shell!.evaluate(el=>el.isConnected)).toBe(true)
  const saved=await state(page)
  expect(saved.land.supply[0]).toBe(15)
  expect(saved.land.harvests).toBe(2)
  expect(saved.land.beds[0]?.end).toBe(now+90000)
  await page.reload()
  await act(page,'farm');await act(page,'yard-beds')
  await expect(page.locator('.phase-1')).toHaveCount(2)
  expect((await state(page)).land.supply).toEqual(saved.land.supply)
})

test('F1 · шесть грядок, полный амбар и возврат после продажи',async({page})=>{
  await page.setViewportSize({width:360,height:640})
  await start(page,p=>{
    p.farm[6]=2
    for(let i=0;i<6;i++)plant(p,i,[0,2,3,4,5,6][i],now-200000)
    p.land.supply[0]+=rules.baseSlots+20-12
  })
  await act(page,'yard-beds')
  await expect(page.locator('.phase-3')).toHaveCount(6)
  await expect(page.locator('[data-do=yard-pick-0]')).toBeDisabled()
  await expect(page.locator('.crop-actions')).toContainText('Освободить место')
  await act(page,'yard-barnspace')
  for(let i=0;i<6;i++)await act(page,'yard-sell-0')
  await act(page,'yard-backbeds')
  await act(page,'yard-pickall')
  expect((await state(page)).land.harvests).toBe(1)
  await expect(page.locator('.phase-0')).toHaveCount(1)
  await expect(page.locator('.phase-3')).toHaveCount(5)
})

test('F1 · урожай на малом и высоком экране',async({page},info)=>{
  await start(page,p=>{
    p.farm[6]=2
    for(let i=0;i<6;i++)plant(p,i,[0,2,3,4,5,6][i],now-200000)
  })
  await act(page,'yard-beds')
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[1366,768]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(530)
    const name='ten'+width
    if(width===360||width===390)await page.screenshot({path:info.outputPath(name+'.png')})
    const box=await page.locator('.garden-page .folio').evaluate(el=>[el.scrollHeight,el.clientHeight,el.scrollWidth,el.clientWidth])
    expect(box[0],name).toBeLessThanOrEqual(box[1]+1)
    expect(box[2],name).toBeLessThanOrEqual(box[3]+1)
  }
})

test('F2 · с карты видно, что уже можно собрать или сдать',async({page},info)=>{
  await page.setViewportSize({width:390,height:844})
  await start(page,p=>{
    p.farm[1]=3
    p.farm[5]=2
    p.coins=900
    feed(p,0,now-180000)
    p.land.supply[0]++
    plant(p,0,0,now)
    plant(p,1,2,now)
  })
  const dock=page.locator('.dock')
  await expect(dock.locator('[data-do=yard-beds]')).toContainText('30с')
  await expect(dock.locator('[data-do=yard-animals]')).toContainText('Готово · 1')
  await expect(dock.locator('[data-do=yard-orders]')).toContainText('Готово · 1')
  await expect(page.locator('.site .grounds')).toHaveCount(4)
  await page.clock.setFixedTime(now+60000)
  await expect(dock.locator('[data-do=yard-beds]')).toContainText('Готово · 2')
  await page.waitForTimeout(2500)
  await page.screenshot({path:info.outputPath('homestead.png')})
  for(const [width,height] of [[320,568],[360,640],[430,932]]){
    await page.setViewportSize({width,height})
    const conflicts=await page.locator('.site').evaluateAll(sites=>sites.filter(site=>{
      const sign=site.querySelector('.property>b')!.getBoundingClientRect()
      const overlap=Array.from(document.querySelectorAll('.critter')).some(el=>{
        const pet=el.getBoundingClientRect()
        return pet.bottom>sign.top+1&&pet.top<sign.bottom&&pet.left<sign.right&&pet.right>sign.left
      })
      return overlap||sign.bottom>document.querySelector('.dock')!.getBoundingClientRect().top
    }).length)
    expect(conflicts,'двор '+width).toBe(0)
    if(width===360)await page.screenshot({path:info.outputPath('yard360.png')})
  }
  await act(page,'yard-animals')
  await expect(page.locator('.folio [data-do=yard-pet-0]')).toContainText('Готово')
  await act(page,'yard-takeall')
  await act(page,'yard-map')
  await expect(dock.locator('[data-do=yard-animals]')).not.toContainText('Готово')
  await act(page,'yard-orders')
  await act(page,'yard-give-0')
  expect((await state(page)).land.delivered).toBe(1)
  const available=await page.locator('.folio [data-do^=yard-give-]:enabled').count()
  await act(page,'yard-map')
  await expect(dock.locator('[data-do=yard-orders]')).toHaveText('Заказы'+(available?'Готово · '+available:''))
})

test('F2 · выбор участка, сравнение ступеней и новые грядки после стройки',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await start(page,p=>{p.farm[6]=1;p.coins=500})
  await act(page,'yard-regions')
  const sheet=page.locator('.folio')
  await expect(sheet.locator('.landscape')).toHaveCount(7)
  await expect(sheet.locator('.area.green')).toContainText('Вы здесь')
  await page.waitForTimeout(420)
  await page.screenshot({path:info.outputPath('regions.png')})
  await sheet.locator('[data-do=yard-zone-1]').click()
  await act(page,'yard-plot-6')
  await expect(sheet.locator('.facade .look')).toHaveCount(2)
  await expect(sheet).toContainText('Грядки · 4 → 6')
  await page.waitForTimeout(410)
  await page.screenshot({path:info.outputPath('upgrade.png')})
  await act(page,'yard-build-6')
  await expect(page.locator('.building-now .grounds')).toBeVisible()
  await page.clock.setFixedTime(now+780000)
  await expect(page.locator('.building-now')).toHaveCount(0)
  await act(page,'yard-beds')
  await expect(page.locator('.phase-0')).toHaveCount(6)
  expect((await state(page)).farm[6]).toBe(2)
})

test('F3 · украшения на карте, перестановка, отмена и сохранение',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await start(page,p=>{
    p.land.visit=0
    p.farm[1]=3;p.farm[5]=2
    p.shop.owned=[0,1,2,3,4,5]
  })
  const layout=async()=>(await state(page)).garden.layout.slice(0,3)
  await act(page,'yard-summary')
  await act(page,'yard-decorate-0')
  await expect(page.locator('.swatches button')).toHaveCount(6)
  const landscape=await page.locator('.vista').elementHandle()
  await act(page,'yard-place-0-0')
  await act(page,'yard-spot-1')
  await act(page,'yard-place-1-5')
  await act(page,'yard-spot-2')
  await act(page,'yard-place-2-2')
  expect(await layout()).toEqual([0,5,2])
  expect(await landscape!.evaluate(el=>el.isConnected)).toBe(true)
  await act(page,'yard-place-2-0')
  expect(await layout()).toEqual([2,5,0])
  await act(page,'yard-undo')
  expect(await layout()).toEqual([0,5,2])
  await expect(page.locator('[data-do=yard-undo]')).toBeDisabled()
  await act(page,'yard-remove-2')
  expect(await layout()).toEqual([0,5,-1])
  await act(page,'yard-undo')
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932]]){
    await page.setViewportSize({width,height})
    const overflow=await page.locator('.studio button').evaluateAll(buttons=>buttons.some(b=>
      b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().bottom>innerHeight||b.getBoundingClientRect().width<44))
    expect(overflow,'мастерская '+width).toBe(false)
    if(width===360||width===390)await page.screenshot({path:info.outputPath('studio'+width+'.png')})
  }
  await act(page,'yard-map')
  await page.reload()
  await act(page,'farm')
  expect(await layout()).toEqual([0,5,2])
  await page.waitForTimeout(480)
  await page.screenshot({path:info.outputPath('decorated.png')})
  await act(page,'yard-spot-1')
  await expect(page.locator('[data-do=yard-undo]')).toBeDisabled()
  await act(page,'yard-map')
  await act(page,'yard-visit')
  await expect(page.locator('.folio')).toBeVisible()
})

test('F3 · на семи участках доступны питомцы, гость, украшения и стройки',async({page},info)=>{
  await page.setViewportSize({width:320,height:568})
  await start(page,p=>{
    p.land.visit=1
    p.farm.fill(3)
    p.garden.layout=p.garden.layout.map((_,i)=>i%3)
  })
  for(let zone=0;zone<7;zone++){
    if(zone)await act(page,'yard-zone-'+zone)
    await expect(page.locator('.ornament')).toHaveCount(3)
    const blocked=await page.locator('.land button,[data-do=yard-visit]').evaluateAll(buttons=>buttons.filter(b=>{
      const {x,y,width,height}=b.getBoundingClientRect()
      return !b.contains(document.elementFromPoint(x+width/2,y+height/2))
    }).map(b=>b.dataset.do))
    expect(blocked,'Участок '+zone).toEqual([])
    const clear=await page.locator('.property>b').evaluateAll(signs=>signs.every(b=>
      b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().bottom<document.querySelector('.dock')!.getBoundingClientRect().top))
    expect(clear,'Подписи '+zone).toBe(true)
    if(zone===2||zone===5)await page.screenshot({path:info.outputPath('zone'+zone+'.png')})
  }
})
