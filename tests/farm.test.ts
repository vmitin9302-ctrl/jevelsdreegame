import { it, expect } from 'vitest'
import { initial, restore } from '../src/core/save'
import { bonuses, construct, plotInfo, settle, changeWork, hasFarm, crews, unlockedDesigns, redesign, unlocks, effectValue } from '../src/core/farm'
import { begin, collect, exchange, useTool } from '../src/core/round'
import { generate } from '../src/core/levels'
import { plots, rules, stages } from '../src/config/farm'
import { craft, pick, plant, sell, capacity, deliver, total } from '../src/core/products'
import { care, dress, feed, greet, hearts, milk, production, show, switchBreed, visit } from '../src/core/pets'
import { species } from '../src/config/breeds'
import { recipes } from '../src/config/farmGoods'
import { keySites } from '../src/config/buildings'

function advanced(n=30) {
  const p=initial()
  p.level=n+1
  for(let i=1;i<=n;i++)p.stars[i]=2
  p.coins=100000
  return p
}
const reload=(p:ReturnType<typeof initial>)=>restore(JSON.stringify(p))
const now=1810000000000

it('сохраняет старый двор и блокирует зоны до получения звёзд',()=>{
  const p=restore('{"version":3,"farm":[2,1],"level":7,"coins":40}')
  expect(p.land.free).toBe(false)
  expect(p.farm).toHaveLength(24)
  expect(p.farm.slice(0,2)).toEqual([2,1])
  expect(reload(p)).toEqual(p)
  expect(construct(advanced(6),11,now)).toBe(false)
  expect(restore('{"version":2}').farm).toEqual(initial().farm)
})
it('бесплатная учебная стройка работает офлайн и оплачивается один раз',()=>{
  const p=advanced(3),coins=p.coins
  expect(construct(p,0,now)).toBe(true)
  expect(construct(p,0,now)).toBe(false)
  expect(settle(p,now+29999)).toEqual([])
  const r=reload(p)
  expect(settle(r,now+30000)).toEqual([{site:0,coins:40,tool:'hammer'}])
  expect(settle(r,now+40000)).toEqual([])
  expect(hasFarm(r)).toBe(false)
  r.level=6
  expect(hasFarm(r)).toBe(true)
  expect([r.coins,r.farm[0],r.land.free]).toEqual([coins+40,1,false])
})
it('вторая бригада, отмена, возврат, ускорение, защита от повторов',()=>{
  const p=advanced(7),coins=p.coins
  expect(crews(p)).toBe(2)
  expect(construct(p,1,now)).toBe(true)
  expect(construct(p,3,now)).toBe(true)
  expect(construct(p,0,now)).toBe(false)
  expect(changeWork(p,3,now+1,false)).toBe(true)
  expect(changeWork(p,3,now+1,false)).toBe(false)
  expect(changeWork(p,1,now+1000,true)).toBe(true)
  expect(p.coins).toBe(coins-90-125+93-1)
  expect(changeWork(p,1,now+1000,false)).toBe(false)
  settle(p,now+1000)
  expect(p.farm[1]).toBe(1)
})
it('72 ступени, 54 дизайна и бесплатная смена без изменения бонусов',()=>{
  const p=advanced()
  p.land.adopted=true
  for(let i=0;i<plots.length;i++) {
    for(const rank of stages) {
      expect(construct(p,i,now)).toBe(true)
      expect(settle(p,now+rules.day)[0].site).toBe(i)
      if(rank===1) expect(redesign(p,i,1)).toBe(false)
    }
    expect(construct(p,i,now)).toBe(false)
    expect(unlockedDesigns(p,i)).toBe(2)
  }
  const b=bonuses(p,p.level), coins=p.coins
  p.land.delivered=5
  unlocks(p)
  expect(p.land.designs).toHaveLength(54)
  for(const i of keySites) expect(redesign(p,i,2)).toBe(true)
  expect(bonuses(p,p.level)).toEqual(b)
  expect(p.coins).toBe(coins)
  expect(reload(p)).toEqual(p)
})
it('доход, урожай, временный инструмент и ходы меняют партию',()=>{
  const p=initial()
  for(const i of [0,1,9,12]) p.farm[i]=1
  p.farm[5]=3
  p.inventory.hammer=0
  const l=generate(1), r=begin(l,p)
  expect(r.turns).toBe(l.turns+1)
  expect(useTool(r,p,'hammer',0)).toBeTruthy()
  expect(p.inventory.hammer).toBe(0)
  const again=begin(l,p)
  for(const pair of l.solution) exchange(again,pair)
  expect(collect(p,again)!.coins).toBe(134)
})
it('растения, лимит двух циклов, сбор после перезапуска, склад без потерь',()=>{
  const p=advanced()
  expect(plant(p,0,0,now)).toBe(true)
  expect(pick(p,0,now)).toBe(false)
  const s=reload(p)
  s.land.supply[1]+=capacity(s)-total(s)
  expect(pick(s,0,now+rules.day)).toBe(false)
  expect(s.land.beds[0]).not.toBeNull()
  s.farm[3]=1
  expect(pick(s,0,now+rules.day)).toBe(true)
  expect(s.land.supply[0]).toBe(9)
  expect(pick(s,0,now+rules.day)).toBe(false)
  expect(sell(s,0,now)).toBe(true)
})
it('рецепты расходуют сырьё, заказы сменяются по seed и дают ход',()=>{
  const p=advanced()
  expect(craft(p,0)).toBe(false)
  p.farm.fill(3)
  for(const [i,r] of recipes.entries()){
    p.land.supply.fill(0)
    for(const [k,n] of r.materials) p.land.supply[k]=n
    expect(craft(p,i)).toBe(true)
    expect(total(p)).toBe(r.amount)
    expect(craft(p,i)).toBe(false)
  }
  p.land.supply.fill(3)
  const again=reload(p)
  for(const q of [p,again]) expect(deliver(q,0)).toBe(true)
  expect(again).toEqual(p)
  expect(p.land.orders).not.toContain(0)
  expect(p.land.orders).toHaveLength(3)
  expect(begin(generate(2),p).bonus.turns).toBe(4)
})
it('кормление, золотые продукты и питомцы воспроизводимы по seed',()=>{
  const p=advanced()
  p.farm.fill(3)
  let found=0
  for(let seed=1;seed<=150;seed++){
    p.land.seed=seed
    p.land.supply.fill(2)
    const q=reload(p)
    expect(feed(q,0,now)).toBe(true)
    const r=reload(p)
    feed(r,0,now)
    expect(q.land.pets[0]).toEqual(r.land.pets[0])
    if(q.land.pets[0].reward===22)found++
    expect(feed(q,0,now)).toBe(false)
    expect(milk(q,0,now)).toBe(false)
    expect(milk(q,0,now+rules.day)).toBe(true)
    expect(milk(q,0,now+rules.day)).toBe(false)
  }
  expect(found).toBeGreaterThan(0)
  expect(found).toBeLessThan(30)
})
it('породы, дружба, наряд, ускорение от лошади и награда выставки',()=>{
  const p=advanced()
  for(const s of species)p.farm[s.site]=3
  const fast=production(p,0,now)
  expect(switchBreed(p,0,1)).toBe(true)
  expect(production(p,0,now).delay).toBeGreaterThan(fast.delay)
  expect(dress(p,0,0)).toBe(false)
  for(let n=0;n<10;n++) care(p,0,'brush',now)
  expect(hearts(p.land.pets[0])).toBe(5)
  expect(dress(p,0,0)).toBe(true)
  expect(reload(p).land.pets[0].outfit[0]).toBe(0)
  expect(show(p,0,now)).toBeGreaterThan(0)
  expect(show(p,0,now)).toBe(0)
  expect(dress(p,0,7)).toBe(true)
  const delay=plotInfo(p,1).delay
  feed(p,6,now)
  expect(plotInfo(p,1).delay).toBeLessThan(delay)
  p.farm[18]=2
  expect(effectValue(p,'discount')).toBeGreaterThan(0)
})
it('просьбы и гости не награждают дважды',()=>{
  const p=advanced()
  p.farm.fill(3)
  p.land.supply.fill(3)
  expect(care(p,0,'request',now)).toBe(true)
  expect(care(p,0,'request',now)).toBe(false)
  for(let i=0;i<5;i++)visit(p,now+i*rules.day)
  expect(greet(p)).toBe(true)
  expect(greet(p)).toBe(false)
  expect(p.land.guests).toHaveLength(1)
})

it('отмена раннего курятника после восьмой победы сохраняет подарок Плюши',()=>{
  const p=advanced(7)
  expect(construct(p,5,now)).toBe(true)
  p.level=9
  settle(p,now+1)
  expect(p.land.adopted).toBe(false)
  expect(changeWork(p,5,now+2,false)).toBe(true)
  expect(settle(p,now+3)).toHaveLength(1)
  expect(p.farm[5]).toBe(1)
  expect(settle(p,now+4)).toEqual([])
})
