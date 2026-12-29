import {expect,it} from 'vitest'
import {initial,restore} from '../src/core/save'
import {trade,stock,forge} from '../src/core/market'
import {commerce} from '../src/config/market'
import {rules} from '../src/config/farm'
it('рубежевая награда однократна, запасы лавки меняются, дары ограничены',()=>{
  const p=initial(),d=rules.day*20000
  p.level=26
  p.coins=15000
  for(let i=1;i<=25;i++)p.stars[i]=1
  expect(trade(p,'claimstar',0,d)).toBe(true)
  expect(trade(p,'claimstar',0,d)).toBe(false)
  expect(trade(p,'buy',stock(d)[0],d)).toBe(true)
  expect(trade(p,'buy',stock(d)[0],d)).toBe(false)
  expect(stock(d)).not.toEqual(stock(d+rules.day))
  for(let i=0;i<commerce.limit;i++)expect(trade(p,'donate',i%3,d)).toBe(true)
  expect(trade(p,'donate',0,d)).toBe(false)
  expect(trade(p,'donate',1,d+7*rules.day)).toBe(true)
  expect(restore(JSON.stringify(p)).shop).toEqual(p.shop)
})
it('заряд стоит продукты и монеты вместе',()=>{
  const p=initial()
  expect(forge(p,0)).toBe(false)
  p.farm[16]=1
  const start=p.land.supply[0]
  expect(forge(p,0)).toBe(true)
  expect(p.land.supply[0]).toBe(start-2)
  expect(p.inventory.hammer).toBe(4)
  expect(forge(p,0)).toBe(false)
})
