import {expect,it} from 'vitest'
import {assistBuild,arrange,specialize,season,saleBonus,syncOrders} from '../src/core/seasons'
import {seasons} from '../src/config/seasons'
import {initial,restore} from '../src/core/save'
import {forgePrice} from '../src/core/market'
import {bonuses,comfort} from '../src/core/farm'
import {plant,pick,deliver} from '../src/core/products'
import {rules} from '../src/config/farm'

it('духи ускоряют только долгую стройку и соблюдают лимит',()=>{
  const p=initial(),now=rules.day*7
  p.land.work=[10,100].map((n,i)=>({start:now,end:now+n*1000,site:i,paid:1}))
  expect(assistBuild(p,now)).toBe(12000)
  expect(p.land.work[0].end).toBe(now+10000)
  for(let n=1;n<seasons.cap;n++)expect(assistBuild(p,now)).toBeGreaterThan(0)
  expect(assistBuild(p,now)).toBe(0)
})
it('украшение можно переместить, сезон возвращается и не портит посев',()=>{
  const p=initial(),s=season(0)
  p.level=20
  expect(plant(p,0,s.crop,0,true)).toBe(true)
  expect(pick(p,0,8*rules.day)).toBe(true)
  expect(season(28*rules.day)).toBe(s)
  const b=bonuses(p,21),before=comfort(p)
  arrange(p,0,1,0)
  expect(arrange(p,1,1,0)).toBe(true)
  expect(comfort(p)).toBe(before+1)
  expect(bonuses(p,21)).toEqual(b)
  expect(restore(JSON.stringify(p)).garden.layout.slice(0,3)).toEqual([-1,1,-1])
})
it('два уклона выгодны в разных случаях, амбар даёт пять заказов',()=>{
  const p=initial()
  p.level=90;p.farm.fill(3);p.coins=500
  expect(syncOrders(p)).toBe(true)
  expect(p.land.orders).toHaveLength(5)
  expect(deliver(p,0,false,true)).toBe(true)
  expect(p.coins).toBe(500)
  expect(specialize(p,16,1)).toBe(true)
  const cash=saleBonus(p,15),price=forgePrice(p,0)
  expect(specialize(p,16,2)).toBe(true)
  expect(specialize(p,16,2)).toBe(false)
  expect(p.coins).toBe(500-seasons.switchCost)
  expect(saleBonus(p,15)).toBeLessThan(cash)
  expect(forgePrice(p,0)).toBeLessThan(price)
  expect(restore(JSON.stringify(p)).garden.spec[0]).toBe(2)
})
