import { brook } from '../src/ui/story'
import { test,expect } from 'vitest'
import { generate,gain } from '../src/core/levels'
import { Apple,legal } from '../src/core/board'
import { lessonHint } from '../src/core/hints'
import { initial } from '../src/core/save'
import { feedItem } from '../src/core/pets'
import { animalRules } from '../src/config/breeds'
import { orderRewards,deliver,plant,pick,yieldCount,salePrice,sell } from '../src/core/products'
import { collect,thresholds,ratingFor,exchange,begin } from '../src/core/round'
import { waveGain,wavePoints } from '../src/game/progress'

test('JD-01 · счёт волн совпадает с правилами для разных целей и препятствий',()=>{
  for(const n of [1,2,3,5,7,8,9,11,15,20,25,30,45,60,61,90,120,150,155]){
    const l=generate(n),round=begin(l)
    for(const pair of l.solution){
      const r=exchange(round,pair)!
      expect(r.steps.reduce((a,s)=>a+waveGain(l,r,s),0)).toBe(gain(l,r))
      expect(r.steps.reduce((a,s)=>a+wavePoints(s),0)).toBe(r.points)
    }
  }
})

test('JD-04 · подсказка опирается на видимый расклад и тему урока',()=>{
  for(const n of [1,2,3,5]){
    const l=generate(n),r=begin(l),before=structuredClone(r.board)
    const pair=lessonHint(l,r.board)!
    expect(r.board).toEqual(before)
    expect(pair).toEqual(lessonHint(l,{...r.board,seed:90}))
    expect(legal(r.board,...pair)).toBe(true)
    const result=exchange(r,pair)!,first=result.steps[0]
    if(n===1||n===3)expect(waveGain(l,result,first)).toBeGreaterThan(0)
    if(n===2)expect(pair).toEqual([43,51])
  }
  const l=generate(5),board=generate(9).board
  const example=lessonHint(l,board)!
  expect(board.tiles[example[0]]).toBe(Apple)
  expect(legal(board,...example)).toBe(true)
})

test('JD-06 · урожай, продажа и корм совпадают с показанными количествами',()=>{
  const p=initial()
  p.level=10
  p.stars[1]=3;p.stars[2]=3
  expect(plant(p,0,0,10)).toBe(true)
  expect(yieldCount(p,0,30009)).toBe(0)
  expect(yieldCount(p,0,30010)).toBe(3)
  expect(pick(p,0,30010)).toBe(true)
  const supply=p.land.supply[0],coins=p.coins,price=salePrice(p,0)
  expect(sell(p,0,30010)).toBe(true)
  expect(p.coins).toBe(coins+price)
  expect(p.land.supply[0]).toBe(supply-1)
  expect(feedItem(p,0)).toBe(0)
  p.land.supply[0]=0
  expect(feedItem(p,0)).toBe(animalRules.feed)
})

test('JD-06 · выбор заряда и редкие награды не теряются на границе цепочки',()=>{
  for(const n of [1,3,5,15]){
    const p=initial()
    p.level=10
    p.land.delivered=n-1
    const {gifts,rare,charge}=orderRewards(p)
    expect(gifts.length).toBe(n%3===0?2:0)
    expect(rare).toBe(n%5===0)
    const expected={...p.inventory}
    for(const k of [...gifts,charge])expected[k]++
    expect(deliver(p,0,false,true)).toBe(true)
    expect(p.inventory).toEqual(expected)
    expect(p.land.turn).toBe(1)
    expect(p.land.supply[23]).toBe(Number(rare))
  }
})

test('JD-07 · прогноз и начисление совпадают по обе стороны каждого порога',()=>{
  const l=generate(10)
  expect(thresholds(l)).toEqual([3,7])
  for(const [turns,stars] of [[0,1],[2,1],[3,2],[6,2],[7,3]]){
    const p=initial()
    p.level=10;p.farm[0]=1
    const r=begin(l,p)
    r.progress=l.amount;r.turns=turns
    expect(ratingFor(r)).toBe(stars)
    const prize=collect(p,r)!
    expect(prize.rating).toBe(stars)
    if(stars===3)expect(prize).toMatchObject({coins:124,detail:{base:120,farm:4,field:0}})
  }
})

test('JD-09 · дневник отражает посадку, урожай и восстановление источника',()=>{
  const p=initial()
  expect(brook(p,0)).toBe('')
  expect(brook(p,4)).toContain('каплю')
  expect(brook(p,4,true)).toBe('')
  expect(brook(p,5)).toContain('посади')
  p.land.beds[0]={crop:0,end:30000,delay:30000,roll:10}
  expect(brook(p,5)).toContain('твоим грядкам')
  p.land.beds[0]=null;p.land.harvests=1
  expect(brook(p,9)).toContain('твоим грядкам')
  expect(brook(p,10)).toContain('стрекоза')
  p.story.restored=true
  expect(brook(p,150)).toBe('')
})
