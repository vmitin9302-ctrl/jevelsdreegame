import { expect,it } from 'vitest'
import { journey } from '../src/config/progress'
import { rules } from '../src/config/farm'
import { initial,restore } from '../src/core/save'
import { exportCode,importCode,pack,recover,unpack } from '../src/core/archive'
import { generate } from '../src/core/levels'
import { begin,collect,exchange,lose,revive,selectable,useTool } from '../src/core/round'
import { claim,countTask,refresh } from '../src/core/tasks'

it('восстанавливает доску, цель, фазу и расход после закрытия',()=>{
  const p=initial()
  p.level=20
  const r=p.round=begin(generate(p.level),p,['extra'])
  exchange(r,r.level.solution[0])
  useTool(r,p,'extra')
  const s=unpack(pack(p))!
  expect(s).toEqual(p)
  expect(useTool(s.round!,s,'extra')).toBeNull()
  expect(exchange(s.round!,r.level.solution[1])).toEqual(exchange(r,r.level.solution[1]))
})

it('код переноса сохраняет кириллицу и не принимает искажения',()=>{
  const p=initial()
  p.land.pets[0].name='Ёлочка'
  p.land.trials=[30,1230]
  p.intro=p.reduced=true
  const code=exportCode(p)
  expect(importCode(code)).toEqual(p)
  expect(importCode(code.slice(0,-10))).toBeNull()
  expect(unpack(pack(p).replace('Ё','Е'))).toBeNull()
  expect(unpack(JSON.stringify(p))).toBeNull()
  expect(importCode('JD5.%%%')).toBeNull()
})

it('обнаруживает испорченные копии, загружает старую ферму и новые настройки',()=>{
  const p=initial()
  p.level=15
  p.farm[0]=2
  expect(recover('bad',pack(p))).toEqual({p,warning:true})
  expect(recover('bad','bad')).toEqual({p:initial(),warning:true})
  expect(recover(null,null).warning).toBe(false)
  const old=JSON.stringify({...p,version:4})
  expect(unpack(old)).toEqual({...p,intro:true})
  expect(restore(old).level).toBe(15)
})

it('при рестарте не возвращаются применённые заряды, отключённые не тратятся',()=>{
  const p=initial(),l=generate(3)
  expect(selectable(p)).toEqual([])
  p.level=3
  expect(selectable(p)).toEqual(['hammer'])
  p.level=4
  const r=begin(l,p,['extra'])
  expect(useTool(r,p,'mix')).toBeNull()
  const stock={...p.inventory}
  expect(useTool(r,p,'extra')).toBe(true)
  expect(begin(l,p).turns).toBe(l.turns)
  expect(p.inventory).toEqual({...stock,extra:stock.extra-1})
})

it('докупка трёх ходов один раз за попытку и отдельная явная помощь',()=>{
  const p=initial(),l=generate(1),r=begin(l,p)
  expect(revive(p,r)).toBe(false)
  r.turns=0
  lose(p,r)
  const cash=p.coins
  expect(revive(p,r)).toBe(true)
  expect(r.turns).toBe(3)
  r.turns=0
  lose(p,r)
  expect(revive(p,r)).toBe(false)
  expect(p.coins).toBe(cash-journey.revivePrice)
  const next=begin(l,p)
  next.turns=0
  lose(p,next)
  expect(p.failures).toBe(journey.helpAt)
  p.coins=0
  expect(begin(l,p,[],true).turns).toBe(l.turns+2)
  expect(begin(l,p).turns).toBe(l.turns)
  expect(revive(p,next)).toBe(false)
})

it('за повтор платит только при улучшении, награда за испытание однократна',()=>{
  const p=initial()
  function win(n:number,turns:number,trial=false){
    const r=begin(generate(n,trial),p)
    for(const pair of r.level.solution)exchange(r,pair)
    r.turns=turns
    return collect(p,r)!.coins
  }
  const first=win(1,0),better=win(1,10)
  expect(better).toBeGreaterThan(0)
  expect(better).toBeLessThanOrEqual(first*.2)
  expect(win(1,15)).toBe(0)
  p.level=31
  expect(win(30,2,true)).toBeGreaterThan(0)
  expect(win(30,3,true)).toBe(0)
  expect(p.level).toBe(31)
})

it('подарки и задания меняются раз в день без наказания за пропуск',()=>{
  const p=initial()
  refresh(p,5*rules.day)
  expect(claim(p,'gift',0)).toBe(true)
  expect(claim(p,'daily',1)).toBe(false)
  countTask(p,'feed',5)
  countTask(p,'combo',3)
  expect(claim(p,'daily',1)).toBe(true)
  expect(claim(p,'daily',1)).toBe(false)
  expect(claim(p,'award',3)).toBe(true)
  expect(refresh(p,3*rules.day)).toBe(false)
  expect(claim(p,'gift',0)).toBe(false)
  const cash=p.coins
  expect(refresh(p,20*rules.day)).toBe(true)
  expect(p.tasks.today.combo).toBe(0)
  expect(p.tasks.total.combo).toBe(3)
  expect(claim(p,'award',3)).toBe(false)
  expect(p.coins).toBe(cash)
  expect(claim(p,'gift',0)).toBe(true)
})

it('учитывает при знакомстве с десятью животными уникальных гостей',()=>{
  const p=initial()
  p.level=40
  p.farm.fill(3)
  expect(claim(p,'award',13)).toBe(false)
  p.land.guests.push(2)
  expect(claim(p,'award',13)).toBe(true)
  expect(claim(p,'award',13)).toBe(false)
})
