import { expect, it } from 'vitest'
import { cleared, gain, generate, plan, solve } from '../src/core/levels'
import { masked } from '../src/core/terrain'
import { lessonsAt, progression, schedule } from '../src/config/levelTemplates'
import { legal, moves } from '../src/core/board'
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
  const elapsed:number[]=[]
  const count = { gem:0, score:0, ice:0, apple:0 }
  let last='',normal=0,maxBudget=0
  let turns = 0, early = 0, late = 0, maxSalt = 0
  for (let n = 1; n <= total; n++) {
    const start=performance.now()
    const level = generate(n)
    elapsed.push(performance.now()-start)
    if(n%schedule.chapter===0) {
      const trial=generate(n,true)
      if(trial.design.quest!=='trial'||trial.solution.length>trial.turns||
        JSON.stringify(trial)!==JSON.stringify(generate(n,true)))throw Error('Испытание '+n)
    }
    if (JSON.stringify(level) !== JSON.stringify(generate(n))) throw Error('Детерминизм ' + n)
    const {design:d}=level
    if(d.id===last||d.budget<d.range.low||d.budget>d.range.high) throw Error('Шаблон '+n)
    last=d.id
    maxBudget=Math.max(maxBudget,d.budget)
    if(d.lesson!==lessonsAt[n]||d.motion.length>2)throw Error('Механика '+n)
    for(const k of [...d.covers,...d.motion,...(d.danger?[d.danger]:[])])
      if(!progression.some(a=>a.item===k&&a.n<=n))throw Error('Раннее появление '+n+' '+k)
    let b = level.board, progress = 0
    if (!level.solution.length || level.solution.length > level.turns || matches(masked(b.tiles,b.field)).clear.size||!moves(b,true).length)
      throw Error('Старт ' + n)
    for (const pair of level.solution) {
      if (!legal(b,...pair)) throw Error('Недопустимый ход ' + n)
      const result = play(b,pair)!
      progress += gain(level,result)
      b = result.board
    }
    if (!cleared(level,b,progress)||!moves(b,true).length) throw Error('Нет решения ' + n)
    if(d.quest==='normal'){count[level.goal]++;normal++}
    maxSalt = Math.max(maxSalt,level.salt)
    turns += level.solution.length
    if (n <= 20) early += level.solution.length/level.turns
    if (n > total-20) late += level.solution.length/level.turns
  }
  elapsed.sort((a,b)=>a-b)
  const duration={p50:elapsed[total*.5-1],p95:elapsed[total*.95-1],p99:elapsed[total*.99-1],slow:elapsed.filter(ms=>ms>50).length,max:elapsed.at(-1)}
  console.log({duration,count,normal,mean:turns/total,early:early/20,late:late/20,maxSalt,maxBudget})
  expect(Math.min(...Object.values(count))).toBeGreaterThan(normal*0.15)
  expect(late).toBeGreaterThan(early)
  expect(turns/total).toBeGreaterThan(5)
  expect(turns/total).toBeLessThan(21)
}, 900_000)
