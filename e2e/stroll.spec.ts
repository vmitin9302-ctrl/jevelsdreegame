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
  await expect(page.locator('.land .track').first()).toBeAttached()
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

test('P2 · поглаживание во дворе, призыв и возврат брошенной игрушки',async({page,browserName},info)=>{
  await page.setViewportSize({width:390,height:844})
  await open(page)
  const hen=page.locator('.critter[data-do=yard-pet-0]')
  const start=(await hen.boundingBox())!
  const x=start.x+start.width/2,y=start.y+start.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x-26,y+4,{steps:6})
  await page.mouse.up()
  await expect(hen.locator('.affection')).toContainText('+1')
  expect((await saved(page)).land.pets[0].love).toBe(1)
  await expect(page.locator('.sheet')).toHaveCount(0)
  await act(page,'pet-0')
  await act(page,'park-0')
  const pet=page.locator('.companion')
  await page.waitForTimeout(440)
  await page.screenshot({path:info.outputPath('playground.png')})
  const lawn=page.locator('.lawn')
  const area=(await lawn.boundingBox())!
  await page.touchscreen.tap(area.x+80,area.y+area.height*.4)
  await expect(lawn).toHaveAttribute('aria-busy','false')
  const from=(await pet.boundingBox())!
  expect(from.x+from.width/2).toBeCloseTo(80,0)
  const ball=(await page.locator('.throw').boundingBox())!
  const startX=ball.x+ball.width/2,startY=ball.y+ball.height/2
  const endX=area.x+area.width*.76,endY=area.y+area.height*.66
  if(browserName==='chromium'){
    const input=await page.context().newCDPSession(page)
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:startX,y:startY}]})
    await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:endX,y:endY}]})
    await expect(page.locator('.destination')).toHaveCount(1)
    await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await input.detach()
  }else{
    await page.mouse.move(startX,startY)
    await page.mouse.down()
    await page.mouse.move(endX,endY,{steps:6})
    await expect(page.locator('.destination')).toHaveCount(1)
    await page.mouse.up()
  }
  await expect(page.locator('.thrown')).toBeVisible()
  await page.locator('.comb').tap()
  await expect(page.locator('.destination')).toHaveCount(0)
  const toy=page.locator('.thrown')
  await expect.poll(async()=>{
    const b=await toy.boundingBox()
    return !!b&&Math.hypot(b.x+b.width/2-endX,b.y+b.height/2-endY)<8
  },{intervals:[80]}).toBe(true)
  await expect(page.locator('.carried')).toBeVisible()
  await page.screenshot({path:info.outputPath('carry.png')})
  await expect(lawn).toHaveAttribute('aria-busy','false')
  expect((await pet.boundingBox())!.x).toBeCloseTo(from.x,0)
  const after=await saved(page)
  expect(after.kennel.families[0].lessons).toBe(1)
  expect(after.land.pets[0].love).toBe(3)
  await page.locator('.comb').tap()
  await expect(page.locator('.brushing')).toHaveCount(1)
  await page.waitForTimeout(360)
  await page.screenshot({path:info.outputPath('brush.png')})
  await expect(page.locator('.stunt')).toContainText('Сидеть')
  await page.locator('.stunt').tap()
  await expect(lawn).toHaveAttribute('aria-busy','false')
  await pet.tap()
  await expect(lawn).toHaveAttribute('aria-busy','false')
  expect((await saved(page)).land.pets[0].love).toBe(6)
  await page.reload()
  const p=await saved(page)
  expect(p.kennel.families[0].lessons).toBe(2)
  expect(p.land.pets[0].love).toBe(6)
})

test('P2 · уход с поляны останавливает игру без скрытой награды',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await open(page,p=>{p.land.pets[8].outfit[0]=0;p.kennel.families[8].lessons=6})
  await act(page,'animals')
  await act(page,'park-0')
  const initial=await saved(page)
  await page.locator('.throw').tap()
  await expect(page.locator('.thrown')).toBeVisible()
  await act(page,'park-8')
  await expect(page.locator('.pet-name')).toContainText('Барни')
  await page.waitForTimeout(420)
  await page.screenshot({path:info.outputPath('dog.png')})
  for(const trick of ['Сидеть','Кружись','Прыжок']){
    await expect(page.locator('.stunt')).toHaveText(trick)
    await page.locator('.stunt').tap()
    await expect(page.locator('.lawn')).toHaveAttribute('aria-busy','false')
  }
  await expect(page.locator('.thrown,.carried')).toHaveCount(0)
  const after=await saved(page)
  expect(after.kennel).toEqual(initial.kennel)
  expect(after.land.pets).toEqual(initial.land.pets)
  expect(after.land.supply).toEqual(initial.land.supply)
  await act(page,'map')
  await expect(page.locator('.critter')).toHaveCount(3)
})

test('P2 · три перелёта бабочки дают одно занятие, повторное касание в прыжке не считается',async({page},info)=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await open(page)
  await act(page,'animals')
  await act(page,'park-0')
  const flight=page.getByRole('button',{name:'Догнать бабочку'})
  const lawn=page.locator('.lawn'),msg=page.locator('.play-kit p')
  for(let n=1;n<=3;n++){
    const before=await flight.boundingBox()
    await flight.tap()
    if(n===1)await flight.tap()
    await expect(lawn).toHaveAttribute('aria-busy','false')
    expect((await flight.boundingBox())!.x).not.toBe(before!.x)
    await expect(msg).toContainText(n+' / 3')
    const p=await saved(page)
    expect(p.kennel.families[0].lessons).toBe(n===3?1:0)
    expect(p.land.pets[0].love).toBe(n===3?2:0)
    if(n===2)await page.screenshot({path:info.outputPath('chase.png')})
  }
  await flight.tap()
  await act(page,'park-8')
  await page.waitForTimeout(1800)
  expect(errors).toEqual([])
  await expect(msg).toContainText('Коснись травы')
  expect((await saved(page)).kennel.families[0].lessons).toBe(1)
})

test('P2 · на маленьком экране все питомцы доступны без движения',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:320,height:568})
  await open(page,p=>{p.land.pets[7].name='ПушистыйКотик'})
  await act(page,'animals')
  await act(page,'park-0')
  for(let i=0;i<9;i++){
    if(i)await page.locator('.pet-name button').last().tap()
    await expect(page.locator('.companion .animal')).toHaveAttribute('data-pet',String(i))
    await page.locator('.throw').tap()
    await expect(page.locator('.lawn')).toHaveAttribute('aria-busy','false')
    expect((await saved(page)).kennel.families[i].lessons).toBe(1)
    await expect(page.locator('.thrown,.carried,.stride')).toHaveCount(0)
    const clipped=await page.locator('.meadow button,.play-kit').evaluateAll(all=>all.filter(b=>{
      const rect=b.getBoundingClientRect()
      return rect.x<-.5||rect.right>innerWidth+.5||rect.bottom>innerHeight+.5||b.scrollWidth>b.clientWidth+1
    }).map(b=>[b.className,b.clientWidth,b.scrollWidth,Math.round(b.getBoundingClientRect().bottom)]))
    expect(clipped,'питомец '+i).toEqual([])
    if(i===7)await page.screenshot({path:info.outputPath('small.png')})
    if(i===8){
      for(let j=0;j<3;j++)await page.locator('.butterfly').tap()
      expect((await saved(page)).kennel.families[i].lessons).toBe(2)
    }
  }
})
