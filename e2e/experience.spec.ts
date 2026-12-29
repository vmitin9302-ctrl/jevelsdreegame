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
