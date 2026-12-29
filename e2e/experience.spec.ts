import { test,expect,type Page } from '@playwright/test'
import { pack } from '../src/core/archive'
import { generate } from '../src/core/levels'
import { begin } from '../src/core/round'
import { initial,type Save } from '../src/core/save'

async function open(page:Page,n:number,inGame=false,init?:(p:Save)=>void){
  const p=initial()
  p.intro=true
  p.level=n
  for(let i=1;i<n;i++)p.stars[i]=3
  if(inGame)p.round=begin(generate(n),p)
  init?.(p)
  await page.addInitScript(v=>{
    if(!localStorage.getItem('jevels.dree'))localStorage.setItem('jevels.dree',v)
  },pack(p))
  await page.goto('./')
  await page.locator(inGame?'#field[data-busy=false] canvas':'.home').waitFor()
}
const act=(p:Page,id:string)=>p.locator('[data-do="'+id+'"]').first().click()
const state=(p:Page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('jevels.dree')!) as Save)
async function tap(page:Page,...ids:number[]){
  const box=(await page.locator('#field').boundingBox())!
  for(const i of ids)await page.touchscreen.tap(box.x+box.width*(i%8+.5)/8,box.y+box.height*(Math.floor(i/8)+.5)/8)
}

for(const [n,a,b,expected] of [[2,43,51,[0,40,350]],[3,28,29,[0,1,2]]] as const){
  test('JD-01 · каскад поляны '+n+' раскрывает цель по волнам',async({page},info)=>{
    await page.setViewportSize({width:360,height:640})
    await open(page,n,true)
    await page.evaluate(()=>{
      const counter=document.querySelector('.hud strong')!
      const log=[parseInt(counter.textContent!)]
      new MutationObserver(()=>log.push(parseInt(counter.textContent!))).observe(counter,{childList:true})
      Object.assign(window,{log})
    })
    await tap(page,a,b)
    await page.locator('.praise').waitFor()
    const clear=await page.evaluate(()=>{
      const rect=(q:string)=>document.querySelector(q)!.getBoundingClientRect()
      return rect('.praise').bottom<=rect('.hud').top && rect('.speed').top<rect('.hud').top
    })
    expect(clear).toBe(true)
    if(n===2)await expect(page.locator('.hud strong').first()).not.toHaveText('0 / 350')
    if(n===2)await page.screenshot({path:info.outputPath('banner.png')})
    await page.locator('.result').waitFor()
    const log=await page.evaluate(()=>(window as unknown as {log:number[]}).log)
    expect([...new Set(log)]).toEqual(expect.arrayContaining([...expected]))
    expect(log).toEqual([...log].sort((a,b)=>a-b))
    const won=await state(page)
    expect(won.level).toBe(n+1)
    await page.reload()
    await page.locator('.home').waitFor()
    expect((await state(page)).coins).toBe(won.coins)
  })
}

test('JD-02 · длинные кнопки и край поля на маленьком экране',async({page},info)=>{
  await open(page,9,false,p=>{p.farm[0]=1})
  await act(page,'farm')
  for(const [route,name] of [['orders','orders'],['beds','beds'],['sow-0','sow']]){
    await act(page,'yard-'+route)
    for(const [width,height] of [[360,640],[390,844],[430,932],[1366,768]]){
      await page.setViewportSize({width,height})
      await page.evaluate(()=>document.fonts.ready)
      await page.waitForTimeout(320)
      const spills=await page.locator('.folio .btn').evaluateAll(btns=>btns.filter(el=>{
        const r=document.createRange();r.selectNodeContents(el)
        const text=r.getBoundingClientRect(),box=el.getBoundingClientRect()
        return text.left<box.left+5||text.right>box.right-5||box.height<43.9
      }).map(el=>el.textContent))
      expect(spills,name+' '+width).toEqual([])
      if(width===390)await page.screenshot({path:info.outputPath(name+'.png')})
    }
    if(name==='orders')await act(page,'yard-map')
  }
})

test('JD-03 · уход за Плюшей сохраняет карточку и скролл',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await open(page,9,false,p=>{p.farm[5]=1;p.land.supply[0]=5})
  await act(page,'farm')
  await act(page,'yard-pet-0')
  await page.waitForTimeout(380)
  const shell=await page.locator('.sheet').elementHandle()
  for(const name of ['feed','petting','fun','clean']){
    await act(page,'yard-'+name+'-0')
    expect(await shell!.evaluate(s=>s.isConnected&&getComputedStyle(s).opacity==='1'&&getComputedStyle(s.parentElement!).opacity==='1')).toBe(true)
    if(name==='fun')await page.screenshot({path:info.outputPath('play.png')})
  }
  expect((await state(page)).land.supply[0]).toBe(4)
  const end=(await state(page)).land.pets[0].end
  const panel=page.locator('.folio')
  const y=await panel.evaluate(el=>el.scrollTop=80)
  await act(page,'yard-petting-0')
  expect(await panel.evaluate(el=>el.scrollTop)).toBe(y)
  expect((await state(page)).land.pets[0].end).toBe(end)
})

test('JD-04 · смена совета после обмена и отключение руки',async({page})=>{
  await open(page,1,true,p=>{p.autoHint=false})
  await page.waitForTimeout(2050)
  await expect(page.locator('.finger')).toHaveCount(0)
  await page.locator('.tip').click()
  await expect(page.locator('.finger')).toHaveCount(1)
  await tap(page,10,11)
  await expect(page.locator('.tip')).toContainText('Осталось собрать камней нужного цвета · 2')
  await expect(page.locator('.finger')).toHaveCount(0)
})

test('JD-05 · стройка дома продолжается после прямого перехода и перезагрузки',async({page})=>{
  await open(page,4)
  await act(page,'farm')
  const sheet=page.locator('.sheet')
  await sheet.locator('[data-do=yard-plot-0]').click()
  await act(page,'yard-build-0')
  const work=(await state(page)).land.work[0]
  expect(work.paid).toBe(0)
  await sheet.getByText('Играть · 4').click()
  await act(page,'start')
  await page.locator('#field canvas').waitFor()
  await page.reload()
  await page.locator('#field canvas').waitFor()
  expect((await state(page)).land.work[0]).toEqual(work)
})

test('JD-05 · участок, леса, готовый колодец и возврат из мастерской',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await open(page,7,false,p=>{p.farm[0]=1;p.land.free=false;p.coins=500})
  await act(page,'farm')
  const well=page.locator('[data-do=yard-plot-1]')
  await expect(well).toContainText('90')
  await page.waitForTimeout(400)
  await page.screenshot({path:info.outputPath('lot.png')})
  await well.click();await act(page,'yard-build-1')
  await expect(well.locator('.scaffold')).toBeVisible()
  expect((await state(page)).coins).toBe(410)
  await page.waitForTimeout(390)
  await page.screenshot({path:info.outputPath('work.png')})
  await well.click();await act(page,'yard-rush-1')
  await expect(well.locator('.bucket')).toHaveCount(1)
  await expect(page.locator('.toast')).toContainText('+1 ход')
  await page.waitForTimeout(610)
  await page.screenshot({path:info.outputPath('well15.png')})
  await act(page,'shop');await act(page,'up-hammer');await act(page,'farm')
  await expect(well.locator('.building')).toBeVisible()
  await act(page,'yard-regions')
  await expect(page.locator('.folio [data-do=yard-zone-2]')).toContainText('Звёзд хватает · Поляны 6 из 7')
})

test('JD-06 · склад, продажа, условия рецепта и заказ',async({page},info)=>{
  await open(page,9,false,p=>{
    p.land.adopted=true;p.farm[5]=p.farm[0]=p.farm[1]=1;p.land.free=false;p.coins=961
    p.land.beds[0]={crop:0,seasonal:false,roll:99,end:Date.now()-1000,delay:30000}
  })
  await act(page,'farm');await act(page,'yard-beds')
  await expect(page.locator('.folio')).toContainText('12 /')
  await act(page,'yard-pick-0')
  await expect(page.locator('.toast')).toContainText('Пшеница ×3')
  await expect(page.locator('.folio')).toContainText('15 /')
  await act(page,'yard-map');await act(page,'yard-storage')
  await expect(page.locator('[data-do=yard-sell-0]')).toContainText('Продать 1 за 1')
  await act(page,'yard-sell-0')
  expect((await state(page)).land.supply[0]).toBe(5)
  expect((await state(page)).coins).toBe(962)
  await act(page,'yard-map');await act(page,'yard-recipes')
  await expect(page.locator('.folio article').first()).toContainText('Пекарня · нужна ступень 1')
  await act(page,'yard-map');await act(page,'yard-orders')
  const first=page.locator('.folio article').first()
  await expect(first).toContainText('Пшеница −3 (есть 5)')
  await expect(first).toContainText('Морковь −2')
  await act(page,'yard-give-0')
  await expect(page.locator('.toast')).toContainText('+24')
  expect((await state(page)).coins).toBe(986)
  await act(page,'yard-map');await act(page,'prepare')
  await expect(page.locator('.panel')).toContainText('Колодец +1 · Заказ +1')
  await page.waitForTimeout(400)
  await page.screenshot({path:info.outputPath('bonuses.png')})
  await act(page,'start')
  await page.locator('#field canvas').waitFor()
  expect((await state(page)).land.turn).toBe(0)
  await expect(page.locator('.basket')).toHaveCount(2)
})

test('JD-07 · яблоко, ошибочный жест и корзина на рамке',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await open(page,5,true)
  await expect(page.locator('.basket')).toHaveCount(1)
  await tap(page,13,14)
  await expect(page.locator('.tip')).toContainText('Ход сохранён')
  expect((await state(page)).round!.turns).toBe(24)
  await page.screenshot({path:info.outputPath('basket.png')})
  const marker=await page.locator('.basket').boundingBox(),field=await page.locator('#field').boundingBox()
  expect(Math.abs(marker!.x+marker!.width/2-(field!.x+5.5*field!.width/8))).toBeLessThan(2)
  expect(await page.locator('.basket').evaluate(n=>getComputedStyle(n).pointerEvents)).toBe('none')
})

test('JD-07 · прогноз звёзд меняется после запаса ходов',async({page},info)=>{
  await open(page,10,true,p=>{p.round!.turns=6})
  await page.locator('.forecast').click()
  await expect(page.locator('.tip')).toContainText('Если закончить сейчас · 2 звезды. Для 3 звёзд оставь 7 ходов.')
  await page.locator('[data-tool=extra]').click()
  await page.locator('.forecast').click()
  await expect(page.locator('.tip')).toContainText('Если закончить сейчас · 3 звезды')
  await page.screenshot({path:info.outputPath('forecast.png')})
})

test('JD-08 · подпись в спокойном режиме и один подарок при повторе',async({page})=>{
  await open(page,1,false,p=>{p.reduced=true})
  await act(page,'school');await act(page,'learn-8')
  for(let n=0;n<2;n++){
    await page.locator('#field[data-busy=false] canvas').waitFor()
    await tap(page,27,28)
    await expect(page.locator('.training>p')).toContainText('Двойная радуга · поле очищено')
    await expect(page.locator('#exercise b')).toContainText(n?'Получилось!':'Получено')
    if(!n)await act(page,'learn-8')
  }
  expect((await state(page)).school).toEqual([8])
})

test('JD-05 · после восьмой победы из огорода прямо к Плюше',async({page},info)=>{
  await page.setViewportSize({width:360,height:640})
  await open(page,8,true,p=>{
    p.farm[0]=1;p.land.free=false;p.land.zone=1;p.reduced=true
    p.round=begin(generate(8),p)
  })
  for(const pair of generate(8).solution){
    await page.locator('#field[data-busy=false]').waitFor()
    await tap(page,...pair)
  }
  await expect(page.locator('.income')).toContainText('120 за поляну · +4 от дома Миры')
  await page.screenshot({path:info.outputPath('plush.png')})
  await page.getByText('К Плюше').click()
  await expect(page.locator('.critter[data-do=yard-pet-0]')).toBeVisible()
  expect((await state(page)).land.zone).toBe(0)
  await act(page,'yard-zone-1');await act(page,'home');await act(page,'farm')
  await expect(page.locator('.zoneTitle')).toContainText('Огород')
})

test('JD-07 · два яблока в одном столбце учитываются по отдельности',async({page})=>{
  await open(page,9,true,p=>{
    const tiles=p.round!.board.tiles
    for(let i=0;i<tiles.length;i++)if(tiles[i]===50)tiles[i]=0
    tiles[48]=tiles[56]=50
  })
  await expect(page.locator('.basket')).toHaveCount(1)
  await page.locator('[data-tool=hammer]').click()
  await tap(page,27)
  await expect(page.locator('.result')).toBeVisible()
  expect((await state(page)).level).toBe(10)
})

for(const n of [1,5,10]){
  test('JD-09 · первая победа и запись у ручья · '+n,async({page},info)=>{
    await page.setViewportSize({width:360,height:640})
    await open(page,n,true,p=>{p.reduced=true})
    for(const pair of generate(n).solution){
      await page.locator('#field[data-busy=false]').waitFor()
      await tap(page,...pair)
    }
    const memory=page.locator(`.brook[data-page="${n}"]`)
    await expect(memory).toBeVisible()
    const line=await memory.innerText()
    if(n===5)expect(line).toContain('посади первое зерно')
    const next=page.locator('.panel [data-do=prepare]')
    await expect(next).toBeEnabled()
    for(const [width,height] of [[360,640],[390,844],[430,932]]){
      await page.setViewportSize({width,height})
      await page.evaluate(()=>document.fonts.ready)
      const box=await page.locator('.panel').boundingBox()
      const back=await page.locator('.return').boundingBox()
      expect(box!.y+box!.height).toBeLessThan(back!.y)
      if(width===360)await page.screenshot({path:info.outputPath('brook-'+n+'.png')})
    }
    await act(page,'home');await act(page,'book')
    await expect(page.locator('.diary')).toContainText(`Верни воду в ручей · ${n} из 150`)
    await expect(memory).toHaveText(line)
  })
}
test('JD-09 · повтор поляны не возвращает сюжетную сцену и награду',async({page})=>{
  await open(page,2,true,p=>{p.reduced=true;p.round=begin(generate(1),p)})
  await page.locator('#field canvas').waitFor()
  const coins=(await state(page)).coins
  for(const pair of generate(1).solution){
    await page.locator('#field[data-busy=false]').waitFor()
    await tap(page,...pair)
  }
  await expect(page.locator('.result')).toBeVisible()
  await expect(page.locator('.brook')).toHaveCount(0)
  expect((await state(page)).coins).toBe(coins)
})
