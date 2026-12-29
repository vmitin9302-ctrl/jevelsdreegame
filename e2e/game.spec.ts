import { chromium,test,expect,type Page } from '@playwright/test'
import app from '../package.json' with {type:'json'}
import { pack } from '../src/core/archive'
import { initial } from '../src/core/save'
import { generate } from '../src/core/levels'
import { begin, exchange, status } from '../src/core/round'
import { moves, type Pair } from '../src/core/board'
import { play } from '../src/core/play'

async function fixture(page:Page,n:number,developed=false) {
  const p=initial()
  p.intro=true
  p.level=n
  p.coins=3000
  for(let i=1;i<n;i++)p.stars[i]=3
  if(developed){
    p.farm.fill(2)
    p.land.supply.fill(2)
    p.land.pets[0].love=20
    p.land.delivered=6
  }
  await page.addInitScript(save=>{
    if(!localStorage.getItem('jevels.dree'))localStorage.setItem('jevels.dree',save)
  },pack(p))
}
test.beforeEach(async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  observed.set(page,errors)
})
const observed=new WeakMap<Page,string[]>()
test.afterEach(async({page})=>{expect(observed.get(page)).toEqual([])})
const click=(page:Page,id:string)=>page.locator(`[data-do="${id}"]`).click()
const field='#field[data-busy="false"]'
async function open(page:Page) {
  await page.goto('./')
  await page.locator('.intro,.home,.match').first().waitFor()
  if(await page.locator('.intro').count())await click(page,'skip')
}
async function start(page:Page) {
  await open(page)
  await click(page,'prepare')
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
}
async function move(page:Page, [a,b]:Pair, drag=false) {
  const box=(await page.locator(field).boundingBox())!
  expect(Math.abs(box.width-box.height)).toBeLessThan(1)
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
  await open(page)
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

test('поражение без награды, ещё три хода, повтор и пауза', async ({page},info)=>{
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
  await click(page,'revive')
  await page.locator(field+' canvas').waitFor()
  await expect(page.locator('.hud strong').last()).toHaveText('3')
  await click(page,'pause')
  await click(page,'restart')
  await page.locator(field+' canvas').waitFor()
  await expect(page.locator('.hud strong').last()).toHaveText('20')
  await expect(page.locator('[data-tool]')).toHaveCount(0)
  await click(page,'pause')
  await click(page,'resume')
  await click(page,'leave')
  await click(page,'home')
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!).level)).toBe(1)
})

test('карта, покупка, закрытая зона и дополнительный ход при 430 × 932', async({page},info)=>{
  await fixture(page,6)
  await page.setViewportSize({width:430,height:932})
  await open(page)
  await click(page,'farm')
  await expect(page.locator('.property')).toHaveCount(4)
  await page.waitForTimeout(650)
  await page.screenshot({path:info.outputPath('farm.png')})
  await click(page,'yard-regions')
  await expect(page.locator('.folio [data-do="yard-zone-6"]')).toBeDisabled()
  await click(page,'yard-map')
  await click(page,'yard-plot-1')
  await page.waitForTimeout(400)
  await page.screenshot({path:info.outputPath('well.png')})
  await click(page,'yard-build-1')
  await page.reload()
  await click(page,'farm')
  await click(page,'yard-plot-1')
  await click(page,'yard-rush-1')
  await page.reload()
  await click(page,'levels')
  await click(page,'level-1')
  await expect(page.getByText(/Ходы \+1/)).toBeVisible()
  await expect(page.getByText('Ходов в запасе · 21')).toBeVisible()
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
  await expect(page.locator('.hud strong').last()).toHaveText('21')
  await page.waitForTimeout(600)
  await page.screenshot({path:info.outputPath('large.png')})
  await page.locator('[data-tool="extra"]').click()
  await expect(page.locator('.hud strong').last()).toHaveText('24')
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
  await open(page)
  await click(page,'settings')
  await expect(page.locator('[data-do="download"]')).toBeVisible({timeout:30000})
  const cached=await page.evaluate(async()=>(await Promise.all((await caches.keys()).map(async k=>
    (await (await caches.open(k)).keys()).map(r=>r.url)))).flat())
  expect(cached.some(u=>u.includes('pets4.webp')||u.includes('pasture.m4a'))).toBe(false)
  await click(page,'download')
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
    const ios=await fetch('./assets/audio/pasture.m4a',{headers:{Range:'bytes=0-1'}})
    return [data.status,(await data.arrayBuffer()).byteLength,sfx.status,ios.status,(await ios.arrayBuffer()).byteLength]
  })
  expect(audio).toEqual([206,32,200,206,2])
  await click(page,'prepare')
  await click(page,'start')
  await page.locator(field+' canvas').waitFor()
  const lesson=generate(1)
  for (const pair of lesson.solution) await move(page,pair)
  await expect(page.getByText('Победа!')).toBeVisible()
  await page.reload()
  await expect(page.locator('[data-do="prepare"]')).toContainText('2')
  await click(page,'farm')
  await expect(page.getByText(/после пятой поляны/)).toBeVisible()
  await page.locator('.sheet [data-do="home"]').click()
  await expect(page.locator('.home')).toBeVisible()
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
    await click(page,'skip')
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

test('долина, дизайн, питомец, семена и заказ',async({page},info)=>{
  await fixture(page,31,true)
  await open(page)
  await click(page,'farm')
  await page.waitForTimeout(2400)
  await page.screenshot({path:info.outputPath('valley.png')})
  await click(page,'yard-plot-0')
  await click(page,'yard-design-0-0')
  await click(page,'yard-design-0-2')
  await click(page,'yard-apply-0-2')
  await click(page,'yard-pet-0')
  await click(page,'yard-feed-0')
  await click(page,'yard-clean-0')
  await click(page,'yard-closet-0')
  await click(page,'yard-wear-0-0')
  await page.locator('.folio [data-do="yard-pet-0"]').click()
  await page.waitForTimeout(700)
  await page.screenshot({path:info.outputPath('hen.png')})
  await click(page,'yard-map')
  await click(page,'yard-beds')
  await click(page,'yard-sow-0')
  await click(page,'yard-plant-0-0')
  await click(page,'yard-map')
  await click(page,'yard-orders')
  await click(page,'yard-give-1')
  await page.reload()
  const p=await page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!))
  expect([p.land.styles[0],p.land.pets[0].outfit[0],p.land.delivered,p.land.turn]).toEqual([2,0,7,1])
  expect(p.land.beds[0].end).toBeGreaterThan(0)
})

for(const n of [20,61])test('особая поляна '+n+' · фазы, подсказки и победа',async({page},info)=>{
  await fixture(page,n)
  await start(page)
  await page.waitForTimeout(550)
  await page.screenshot({path:info.outputPath('field'+n+'.png')})
  await expect(page.locator('.advice')).toBeVisible()
  await click(page,'pause')
  await click(page,'manual')
  await expect(page.locator('.manual')).toContainText('Трава')
  await page.locator('.manual [data-do=pause]').click()
  await click(page,'resume')
  await page.locator('.tip').click()
  for(const pair of generate(n).solution)await move(page,pair)
  await expect(page.getByText('Победа!')).toBeVisible()
})

const stored=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!))

test('вступление, три победы и учебная стройка при 360 × 640',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await page.goto('./')
  await expect(page.locator('.intro')).toBeVisible()
  await page.waitForTimeout(750)
  await page.screenshot({path:info.outputPath('intro.png')})
  await click(page,'intro-1')
  await click(page,'first')
  for(let n=1;n<=3;n++){
    if(n>1)await click(page,'prepare')
    await click(page,'start')
    await page.locator(field+' canvas').waitFor()
    await expect(page.locator('[data-tool]')).toHaveCount(n===3?1:0)
    if(n===1)await expect(page.locator('.finger')).toBeVisible()
    for(const pair of generate(n).solution)await move(page,pair)
    await expect(page.getByText('Победа!')).toBeVisible()
  }
  await click(page,'yard-plot-0')
  const coins=(await stored(page)).coins
  await click(page,'yard-build-0')
  const p=await stored(page)
  expect(p.coins).toBeGreaterThanOrEqual(coins)
  expect(p.farm[0]+p.land.work.length).toBeGreaterThan(0)
})

test('после хода и расхода инструмента можно восстановить партию и резервную копию',async({page})=>{
  await fixture(page,20)
  await start(page)
  await move(page,generate(20).solution[0])
  await page.locator('[data-tool="extra"]').click()
  const before=await stored(page)
  await page.reload()
  await page.locator(field).waitFor()
  const state=await stored(page)
  expect(state.round).toEqual(before.round)
  expect(state.inventory).toEqual(before.inventory)
  await expect(page.locator('.hud strong').last()).toHaveText(String(state.round.turns))
  await page.evaluate(()=>localStorage.setItem('jevels.dree','xxx'))
  await page.reload()
  await page.locator(field).waitFor()
  await expect(page.locator('.warning')).toContainText('резервная')
  expect((await stored(page)).round).toEqual(before.round)
  await click(page,'pause')
  await click(page,'home')
  await click(page,'continue')
  await expect(page.locator('.hud strong').last()).toHaveText(String(state.round.turns))
})

test('две вкладки, подарок, экспорт, двойное подтверждение и перенос',async({page,context})=>{
  await open(page)
  const twin=await context.newPage()
  await open(twin)
  await click(page,'awards')
  await click(page,'gift')
  await expect(twin.locator('.conflict')).toBeVisible()
  await click(twin,'reload')
  await expect(twin.locator('.home')).toBeVisible()
  expect((await stored(twin)).tasks.gift).toBe(true)
  await twin.close()
  await click(page,'resume')
  await click(page,'settings')
  await click(page,'export')
  const code=await page.locator('#code').inputValue()
  await page.getByRole('button',{name:'Назад'}).click()
  await click(page,'reset')
  await click(page,'confirm')
  expect((await stored(page)).tasks.gift).toBe(true)
  await click(page,'erase')
  await click(page,'skip')
  expect((await stored(page)).tasks.gift).toBe(false)
  await click(page,'settings')
  await click(page,'import')
  await page.locator('#code').fill(code.slice(0,-7))
  await click(page,'decode')
  await expect(page.locator('#notice')).toContainText('повреждён')
  await page.locator('#code').fill(code)
  await click(page,'decode')
  await click(page,'accept')
  expect((await stored(page)).tasks.gift).toBe(true)
})

test('главы и журнал на планшете',async({page},info)=>{
  await fixture(page,32)
  await page.setViewportSize({width:768,height:1024})
  await open(page)
  await click(page,'levels')
  await click(page,'page-0')
  await expect(page.locator('.journey button')).toHaveCount(30)
  await expect(page.locator('[data-do="trial-30"]')).toBeEnabled()
  await page.waitForTimeout(650)
  await page.screenshot({path:info.outputPath('chapters.png')})
  await click(page,'home')
  await click(page,'settings')
  await expect(page.locator('[data-do="log"]')).toHaveCount(0)
  await click(page,'statistics')
  await click(page,'agree')
  const exported=page.waitForEvent('download')
  await click(page,'log')
  expect((await exported).suggestedFilename()).toBe('jevels-dree.json')
})

test('помощь, выбор инструментов и режим без движения на коротком экране',async({page})=>{
  const p=initial()
  p.intro=true
  p.level=61
  p.farm.fill(3)
  p.failures=2
  p.lostAt=61
  await page.addInitScript(value=>localStorage.setItem('jevels.dree',value),pack(p))
  await page.setViewportSize({width:360,height:640})
  await page.emulateMedia({reducedMotion:'reduce'})
  await open(page)
  await expect(page.locator('html')).toHaveClass(/calm/)
  await click(page,'prepare')
  await click(page,'easy')
  await click(page,'kit-mix')
  const controls=await page.locator('.panel button').evaluateAll(nodes=>nodes.map(node=>{
    const {width,height,left,top,right,bottom}=node.getBoundingClientRect()
    return {width,height,left,top,right,bottom}
  }))
  for(const b of controls){
    expect(Math.min(b.width,b.height)).toBeGreaterThanOrEqual(44)
    expect(Math.min(b.left,b.top)).toBeGreaterThanOrEqual(0)
    expect(b.right).toBeLessThanOrEqual(360)
    expect(b.bottom).toBeLessThanOrEqual(640)
  }
  await click(page,'start')
  await page.locator(field).waitFor()
  await expect(page.locator('[data-tool=mix]')).toHaveCount(0)
  await expect(page.locator('.hud strong').last()).toHaveText(String(generate(61).turns+5))
  const rect=await page.locator('.tip').boundingBox()
  expect(rect!.y+rect!.height).toBeLessThanOrEqual(640)
  await move(page,generate(61).solution[0])
  await click(page,'pause')
  await click(page,'autoHint')
  await click(page,'resume')
  expect((await stored(page)).autoHint).toBe(false)
})

test('обновление ждёт меню и сохраняет партию',async({page,browserName})=>{
  test.skip(!process.env.PLAY_URL||browserName!=='chromium','Нужна сборка с активным service worker')
  test.setTimeout(120_000)
  await start(page)
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await move(page,generate(1).solution[0])
  const before=await stored(page)
  await page.evaluate(async()=>{
    // Install a second worker in this disposable test profile with a different script URL.
    const next=await navigator.serviceWorker.register('./sw.js?test-update')
    if(next.waiting)return
    await new Promise<void>(done=>next.installing?.addEventListener('statechange',()=>{
      if(next.waiting)done()
    }))
  })
  await expect(page.locator('.update')).toHaveCount(0)
  await click(page,'pause')
  await click(page,'home')
  await expect(page.locator('.update')).toBeVisible()
  await Promise.all([page.waitForEvent('load'),click(page,'update')])
  await page.locator(field).waitFor()
  expect((await stored(page)).round).toEqual(before.round)
})


test('отмена подготовки и резервный подбор без Worker',async({page})=>{
  await page.addInitScript(()=>{
    let calls=0
    Object.defineProperty(window,'Worker',{value:class{
      constructor(){if(calls++)throw new Error('blocked')}
      postMessage(){}
      terminate(){document.body.dataset.terminated='yes'}
    }})
  })
  await open(page)
  await click(page,'prepare')
  await click(page,'home')
  await expect(page.locator('body')).toHaveAttribute('data-terminated','yes')
  await click(page,'prepare')
  await click(page,'start')
  await page.locator(field).waitFor()
  expect((await stored(page)).round.level.seed).toBe(generate(1).seed)
})

test('звук реагирует на сворачивание и сохраняет выбор игрока',async({page})=>{
  await page.addInitScript(()=>{
    const media=HTMLMediaElement.prototype
    media.play=async function(){this.dataset.state='on';document.body.dataset.music='on'}
    media.pause=function(){document.body.dataset.music='off'}
  })
  await open(page)
  const hide=async(hidden:boolean)=>page.evaluate(v=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:v})
    document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  const sound=async(state:string)=>expect(page.locator('body')).toHaveAttribute('data-music',state)
  await sound('on')
  await hide(true);await sound('off')
  await hide(false);await sound('on')
  await click(page,'settings')
  await click(page,'music')
  await hide(true);await hide(false);await sound('off')
})

test('запрет вибрации не теряет ход с комбинацией',async({page})=>{
  const p=initial()
  p.intro=true
  p.round=begin(generate(1))
  p.round.board.tiles[0]+=10
  p.round.board.tiles[1]+=20
  await page.addInitScript(value=>{
    localStorage.setItem('jevels.dree',value)
  },pack(p))
  await page.goto('./')
  await page.locator(field).waitFor()
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'vibrate',{value:()=>{
      document.body.dataset.pulse='yes'
      throw new DOMException('blocked')
    }})
  })
  await move(page,[0,1])
  await expect(page.locator('body')).toHaveAttribute('data-pulse','yes')
  const state=await stored(page)
  expect(state.level===2||state.round.turns<p.round.turns).toBe(true)
})


test('полная глава без подмены прогресса, хранитель и испытание',async({page,browserName})=>{
  test.setTimeout(360_000)
  const cdp=browserName==='chromium'?await page.context().newCDPSession(page):null
  async function subscriptions(){
    if(!cdp)return 0
    const {result}=await cdp.send('Runtime.evaluate',{expression:'document'})
    const {listeners}=await cdp.send('DOMDebugger.getEventListeners',{objectId:result.objectId!,depth:0})
    return listeners.filter(e=>e.type==='visibilitychange').length
  }
  let afterFirst=0
  await page.emulateMedia({reducedMotion:'reduce'})
  await open(page)
  async function finishBoard(n:number,trial=false){
    const expected=generate(n,trial)
    await click(page,'start')
    await page.locator(field+' canvas').waitFor()
    const {level}=(await stored(page)).round
    expect([level.number,level.seed]).toEqual([n,expected.seed])
    if(n===20)expect(level.design.quest).toBe('keeper')
    for(const pair of expected.solution)await move(page,pair)
    await expect(page.getByText('Победа!')).toBeVisible()
  }
  for(let n=1;n<=30;n++){
    await click(page,'prepare')
    await finishBoard(n)
    if(n===1)afterFirst=await subscriptions()
    const p=await stored(page)
    expect(p.level).toBe(n+1)
    expect(p.stars[n]).toBeGreaterThanOrEqual(1)
  }
  expect(await subscriptions()).toBe(afterFirst)
  await page.reload()
  await click(page,'levels')
  await click(page,'page-0')
  await click(page,'trial-30')
  await finishBoard(30,true)
  const result=await stored(page)
  expect(result.level).toBe(31)
  expect(result.land.trials).toContain(30)
})


test('пропущенная бесплатная стройка доступна на ферме до пятой победы',async({page})=>{
  await fixture(page,4)
  await page.clock.install()
  await open(page)
  await click(page,'farm')
  await page.locator('.sheet [data-do="yard-plot-0"]').click()
  await click(page,'yard-build-0')
  await expect(page.locator('.sheet .timer')).toBeVisible()
  await page.clock.fastForward(31000)
  await expect(page.locator('.sheet')).toContainText('Дом Миры готов!')
  expect((await stored(page)).farm[0]).toBe(1)
})


test('согласие, локальная воронка, экспорт и удаление журнала',async({page},info)=>{
  const outbound:string[]=[]
  page.on('request',req=>{
    if(req.method()!=='GET'||!req.url().startsWith(new URL('./',info.project.use.baseURL!).origin))outbound.push(req.url())
  })
  await page.addInitScript(()=>localStorage.setItem('jevels.dree.events','[{"at":123}]'))
  await page.goto('./')
  await page.locator('.intro').waitFor()
  const stats=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree.stats')??'null'))
  expect(await stats()).toBeNull()
  expect(await page.evaluate(()=>localStorage.getItem('jevels.dree.events'))).toBeNull()
  await click(page,'statistics')
  await expect(page.locator('.folio')).toContainText('Ничего не отправляем')
  expect(await stats()).toBeNull()
  await click(page,'agree')
  await click(page,'intro-1')
  await click(page,'first')
  await click(page,'start')
  for(const pair of generate(1).solution)await move(page,pair)
  await click(page,'home')
  expect((await stats()).funnel).toEqual(['intro','second','play','move','win1'])
  await click(page,'settings')
  const pending=page.waitForEvent('download')
  await click(page,'log')
  const file=await pending
  const data=JSON.parse((await import('node:fs')).readFileSync((await file.path())!,'utf8'))
  expect(data).toMatchObject({sessions:1,levels:{1:{starts:1,wins:1,firstWin:1}}})
  expect(data).not.toHaveProperty('since')
  expect(data).not.toHaveProperty('land')
  await click(page,'statistics')
  await click(page,'withdraw')
  expect(await stats()).toBeNull()
  await expect(page.locator('[data-do="log"]')).toHaveCount(0)
  await page.reload()
  await page.locator('.home').waitFor()
  expect(await stats()).toBeNull()
  expect((await stored(page)).level).toBe(2)
  expect(outbound.filter(url=>!url.startsWith('blob:')&&!url.startsWith('data:'))).toEqual([])
})

test('публичное обращение не получает имя питомца и код автоматически',async({page},info)=>{
  const p=initial()
  p.land.pets[0].name='Ласточка'
  p.intro=true
  await page.addInitScript(value=>localStorage.setItem('jevels.dree',value),pack(p))
  await open(page)
  await click(page,'settings')
  await click(page,'support')
  const text=await page.locator('#code').inputValue()
  expect(text).toContain('Jevels Dree '+app.version)
  expect(text).toContain('seed '+generate(1).seed)
  expect(text).not.toMatch(/JD5|Ласточка/)
  await expect(page.locator('a[href*="github.com"]')).toHaveAttribute('href','https://github.com/vmitin9302-ctrl/jevelsdreegame/issues/new')
  await page.waitForTimeout(450)
  await page.screenshot({path:info.outputPath('support.png')})
  await click(page,'supportcode')
  const code=await page.locator('#code').inputValue()
  expect(JSON.parse(Buffer.from(code.slice(4),'base64').toString()).land.pets[0].name).toBe('')
  expect((await stored(page)).land.pets[0].name).toBe('Ласточка')
})


test('перезапуски сложного поля освобождают холсты надписей',async({page,browserName})=>{
  test.skip(browserName!=='chromium','Счётчик холстов требует CDP')
  await fixture(page,61)
  await page.emulateMedia({reducedMotion:'reduce'})
  await start(page)
  const cdp=await page.context().newCDPSession(page)
  async function canvases(){
    await cdp.send('HeapProfiler.collectGarbage')
    const {result}=await cdp.send('Runtime.evaluate',{expression:'HTMLCanvasElement.prototype',objectGroup:'probe'})
    const {objects}=await cdp.send('Runtime.queryObjects',{prototypeObjectId:result.objectId!,objectGroup:'probe'})
    const count=await cdp.send('Runtime.callFunctionOn',{objectId:objects.objectId!,functionDeclaration:'function(){return this.length}'})
    await cdp.send('Runtime.releaseObjectGroup',{objectGroup:'probe'})
    return count.result.value as number
  }
  const solution=generate(61).solution
  async function repeat(){
    for(const pair of solution.slice(0,3))await move(page,pair)
    await click(page,'pause')
    await click(page,'restart')
    await page.locator(field).waitFor()
  }
  await repeat()
  const first=await canvases()
  for(let i=0;i<8;i++)await repeat()
  expect(await canvases()).toBeLessThanOrEqual(first+2)
})


test('страница игры, восемь снимков, вопросы и переход к игре',async({page,browserName},info)=>{
  await page.goto('./about/')
  await expect(page.locator('h1')).toHaveText('Яблоневый ручей')
  await page.evaluate(()=>document.fonts.ready)
  for(const [width,height] of [[360,640],[768,1024],[1440,900]]){
    await page.setViewportSize({width,height})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
    await page.locator('.cover').evaluate(el=>(el as HTMLImageElement).decode())
    await page.screenshot({path:info.outputPath('about'+width+'.png')})
  }
  await expect(page.locator('.strip img')).toHaveCount(8)
  for(const b of await page.locator('.strip button').all()){
    await b.click()
    await page.locator('dialog img').evaluate(el=>(el as HTMLImageElement).decode())
    await page.keyboard.press('Escape')
  }
  await expect(page.locator('details')).toHaveCount(7)
  await page.locator('summary').nth(1).click()
  await expect(page.locator('details[open]')).toContainText('30 секунд')
  const video=page.locator('video')
  if(browserName==='chromium'&&await video.evaluate(el=>!!(el as HTMLVideoElement).canPlayType('video/mp4; codecs="avc1.64001f"'))){
    await video.evaluate(async node=>{const el=node as HTMLVideoElement;el.muted=true;await el.play()})
    await expect.poll(()=>video.evaluate(el=>(el as HTMLVideoElement).currentTime)).toBeGreaterThan(.15)
    expect(await video.evaluate(node=>{const el=node as HTMLVideoElement;return [el.videoWidth,el.videoHeight,Math.round(el.duration)]})).toEqual([720,1280,19])
  }
  await page.locator('.lead .play').click()
  await page.locator('.intro').waitFor()
})
