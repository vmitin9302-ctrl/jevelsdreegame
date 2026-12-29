import { expect,it } from 'vitest'
import { begin, collect, exchange, status, useTool } from '../src/core/round'
import { initial, restore, stars, upgrade } from '../src/core/save'
import { generate } from '../src/core/levels'

it('сохранение, миграция и защита от повреждений', () => {
  expect(restore('{')).toEqual(initial())
  const p = restore('{"version":1,"coins":0,"completed":3,"boosters":{"hammer":1},"stars":{"1":7}}')
  expect([p.level,p.coins,p.inventory.hammer,stars(p)]).toEqual([4,0,1,3])
  expect(restore(JSON.stringify(p))).toEqual(p)
  expect(restore('{"version":2,"level":-3}').level).toBe(1)
})

it('победа выдаёт награду один раз, повтор сохраняет лучший результат', () => {
  const p = initial(), level = generate(1)
  const complete = () => {
    const r = begin(level)
    for (const pair of level.solution) exchange(r,pair)
    return r
  }
  const r = complete()
  expect(status(r)).toBe('won')
  const first = collect(p,r)!
  expect(collect(p,r)).toBeNull()
  expect(collect(p,complete())!.coins).toBeLessThan(first.coins)
  expect([p.level,stars(p)]).toEqual([2,first.rating])
})

it('не списывает невалидный ход и не продолжает проигранную партию', () => {
  const r = begin(generate(1))
  expect(exchange(r,[0,63])).toBeNull()
  expect(r.turns).toBe(r.level.turns)
  r.turns = 0
  expect(status(r)).toBe('lost')
  expect(exchange(r,r.level.solution[0])).toBeNull()
  expect(collect(initial(),r)).toBeNull()
})

it('ограничивает расход, применяет мощность и цену', () => {
  const p=initial(), r=begin(generate(2))
  expect(upgrade(p,'extra')).toBe(true)
  expect(upgrade(p,'extra')).toBe(false)
  expect(useTool(r,p,'extra')).toBe(true)
  expect(r.turns).toBe(r.level.turns+4)
  expect(useTool(r,p,'extra')).toBeNull()
  expect(useTool(r,p,'hammer',-1)).toBeNull()
  expect(p.inventory.hammer).toBe(3)
  expect(useTool(r,p,'hammer',2)).toBeTruthy()
  p.ranks.mix=5
  for(let i=0;i<5;i++) expect(useTool(r,p,'mix')).toBe(true)
  expect(p.inventory.mix).toBe(2)
  p.coins=9999
  expect(upgrade(p,'mix')).toBe(false)
})
