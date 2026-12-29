import { it, expect } from 'vitest'
import { initial, restore } from '../src/core/save'
import { bonuses, construct, plotInfo } from '../src/core/farm'
import { begin, collect, exchange, useTool } from '../src/core/round'
import { generate } from '../src/core/levels'
import { plots, stages } from '../src/config/farm'

it('строительство списывает монеты, проверяет звёзды и даёт подарок один раз', () => {
  const p=initial()
  expect(construct(p,0)).toEqual({coins:40,tool:'hammer'})
  expect(p.coins).toBe(100)
  expect(construct(p,0)).toBeNull()
  p.coins=9999
  expect(construct(p,3)).toBeNull()
  p.level=2
  p.stars[1]=3
  expect(construct(p,3)!.coins).toBe(0)
  expect(restore(JSON.stringify(p))).toEqual(p)
  expect(restore('{"version":2}').farm).toEqual(initial().farm)
})

it('все здания меняются трижды и не покупаются повторно',()=>{
  const p=initial()
  p.coins=50000
  for(let i=1;i<=8;i++) p.stars[i]=3
  for(let i=0;i<plots.length;i++) {
    for(const factor of stages) {
      expect(plotInfo(p,i).cost).toBe(plots[i].cost*factor)
      expect(construct(p,i)).not.toBeNull()
    }
    expect(construct(p,i)).toBeNull()
  }
  expect(bonuses(p,1)).toEqual({turns:3,percent:40,flat:56,hammer:1,mix:1,extra:1})
})

it('бонусы дохода, урожая, инструментов и ходов влияют на партию',()=>{
  const p=initial()
  p.farm.splice(0,4,1,1,1,3)
  p.inventory.hammer=0
  const l=generate(1), r=begin(l,p)
  expect(r.turns).toBe(l.turns+1)
  expect(useTool(r,p,'hammer',0)).toBeTruthy()
  expect(p.inventory.hammer).toBe(0)
  const again=begin(l,p)
  for (const pair of l.solution) exchange(again,pair)
  expect(collect(p,again)!.coins).toBe(128)
})


it('десять учебных побед без бустеров покрывают восемь строек без повторов',()=>{
  const p=initial()
  for (let n=1;n<=10;n++) {
    const level=generate(n)
    const r=begin(level,p)
    for (const pair of level.solution) exchange(r,pair)
    expect(collect(p,r)!.coins).toBeGreaterThanOrEqual(100)
  }
  expect(p.level).toBe(11)
  for (let i=0;i<8;i++) expect(construct(p,i)).toBeTruthy()
  expect(p.coins).toBeGreaterThanOrEqual(275)
})
