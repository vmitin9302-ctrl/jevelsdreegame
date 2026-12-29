import { expect, it } from 'vitest'
import { gain, generate, plan, solve } from '../src/core/levels'
import { legal } from '../src/core/board'
import { matches } from '../src/core/matches'
import { play } from '../src/core/play'
import { steps } from '../src/config/levels'

it('соблюдает плато и отклоняет недостижимую цель', () => {
  expect(plan(10).palette).toBe(6)
  expect(plan(11).palette).toBe(5)
  expect(plan(21).palette).toBe(6)
  expect(plan(41).turns).toBeLessThan(plan(21).turns)
  expect(plan(123456789).turns).toBe(steps.at(-1)!.turns)
  expect(() => generate(0)).toThrow()
  expect(solve({ ...generate(1), turns:0 })).toBeNull()
})

it('проверяет учебные поляны и слой льда', () => {
  for (let i = 1; i <= 10; i++) {
    const level = generate(i)
    expect(level.solution.length).toBeLessThanOrEqual(level.turns)
    if (level.goal === 'ice') expect(level.board.ice.reduce((a,b)=>a+b)).toBe(level.amount)
  }
})

const total = import.meta.env.MODE === 'validation' ? 10000 : 200

it(`воспроизводит ${total} уровней без бустеров`, () => {
  const count = { gem:0, score:0, ice:0, apple:0 }
  let turns = 0, early = 0, late = 0, maxSalt = 0
  for (let n = 1; n <= total; n++) {
    const level = generate(n)
    if (JSON.stringify(level) !== JSON.stringify(generate(n))) throw Error('Детерминизм ' + n)
    let b = level.board, progress = 0
    if (!level.solution.length || level.solution.length > level.turns || matches(b.tiles).clear.size)
      throw Error('Старт ' + n)
    for (const pair of level.solution) {
      if (!legal(b.tiles,...pair)) throw Error('Недопустимый ход ' + n)
      const result = play(b,pair)!
      progress += gain(level,result)
      b = result.board
    }
    if (progress < level.amount) throw Error('Нет решения ' + n)
    count[level.goal]++
    maxSalt = Math.max(maxSalt,level.salt)
    turns += level.solution.length
    if (n <= 20) early += level.solution.length/level.turns
    if (n > total-20) late += level.solution.length/level.turns
  }
  console.log({ count, mean:turns/total, early:early/20, late:late/20, maxSalt })
  expect(Math.min(...Object.values(count))).toBeGreaterThan(total*0.24)
  expect(late).toBeGreaterThan(early)
  expect(turns/total).toBeGreaterThan(5)
  expect(turns/total).toBeLessThan(21)
}, 900_000)
