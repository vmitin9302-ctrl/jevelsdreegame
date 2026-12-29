import {it,expect} from 'vitest'
import {initial} from '../src/core/save'
import {begin,exchange} from '../src/core/round'
import {pack,unpack} from '../src/core/archive'
import {generate} from '../src/core/levels'
import {closeEvent,eventNumber,openEvent,rollover,shareText} from '../src/core/challenge'
const now=Date.parse('2026-12-31T23:59:59Z')
it('одинаковый вызов по UTC, три попытки, продолжение и сброс',()=>{
  let p=initial()
  const x=initial()
  rollover(x,Date.parse('2027-01-01T02:59:59+03:00'))
  rollover(p,now)
  const n=eventNumber('daily',p.events.daily),l=generate(n)
  expect(eventNumber('daily',x.events.daily)).toBe(n)
  p.round=begin(generate(1))
  for(let i=0;i<3;i++){
    const r=openEvent(p,'daily',now,l)!
    expect(r.kit).toEqual([])
    p=unpack(pack(p))!
    expect(openEvent(p,'daily',now,l)).toEqual(r)
    closeEvent(p,'daily',now,true)
  }
  expect(openEvent(p,'daily',now,l)).toBeNull()
  expect(shareText('daily',p.events.daily)).toContain('🟥🟥🟥')
  rollover(p,now+1000)
  expect(p.events.daily.attempts).toBe(0)
  expect(rollover(p,now)).toBe(false)
  expect(p.round!.level.number).toBe(1)
})
it('три разных поля с общей темой, один заряд, закрытие периода',()=>{
  const p=initial()
  rollover(p,now)
  const s=p.events.weekly,numbers=[],themes=new Set()
  for(let i=0;i<3;i++){
    const l=generate(eventNumber('weekly',s))
    numbers.push(l.number)
    themes.add(l.design.theme)
    const r=openEvent(p,'weekly',now,l)!
    for(const pair of l.solution)exchange(r,pair)
    expect(closeEvent(p,'weekly',now).won).toBe(true)
  }
  expect(new Set(numbers).size).toBe(3)
  expect(themes.size).toBe(1)
  expect(closeEvent(p,'weekly',now).won).toBe(false)
  expect(Object.values(p.inventory).reduce((a,b)=>a+b)).toBe(10)
  expect(p.level).toBe(1)
  rollover(p,Date.parse('2027-01-04T00:00:00Z'))
  expect(p.events.weekly.won).toBe(0)
})
