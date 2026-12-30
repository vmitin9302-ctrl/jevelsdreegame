import { expect,it } from 'vitest'
import { initial } from '../src/core/save'
import { capacity,plant,total } from '../src/core/products'
import { crops,gather,harvestPlan,sowEmpty } from '../src/core/harvest'
import { season } from '../src/core/seasons'
import { rules } from '../src/config/farm'

function garden(){
  const p=initial()
  p.level=8
  return p
}

it('грядка растёт, копит два урожая и ждёт сбора',()=>{
  const p=garden()
  expect(crops(p,0)[0].stage).toBe(0)
  plant(p,0,0,0)
  for(const [time,stage,amount] of [[0,1,0],[9999,1,0],[10000,2,0],[29999,2,0],[30000,3,3],[59999,3,3],[60000,3,6],[960000,3,6]]){
    expect(crops(p,time)[0]).toMatchObject({stage,amount})
  }
  expect(crops(p,60000)[0].next).toBe(Infinity)
  expect(gather(p,60000,false)).toBe(1)
  expect(gather(p,60000,false)).toBe(0)
  expect(p.land.harvests).toBe(1)
})

it('массовый посев пропускает занятые и заблокированные участки',()=>{
  const p=garden()
  p.farm[6]=1
  plant(p,1,0,10)
  const before=structuredClone(p.land.beds[1])
  expect(sowEmpty(p,4,15)).toBe(3)
  expect(sowEmpty(p,6,20)).toBe(0)
  expect(p.land.beds[1]).toEqual(before)
  expect(p.land.beds.slice(4)).toEqual([null,null])
  expect(gather(p,30010,true)).toBe(1)
  expect(p.land.beds[1]).toMatchObject({crop:0,end:60010})
  expect(p.land.beds[0]!.end).toBe(135015)
})

it('не помещающийся урожай остаётся на грядке, запас и прогноз совпадают',()=>{
  const p=garden()
  plant(p,0,0,0)
  plant(p,1,0,30000)
  p.land.supply[0]+=capacity(p)-total(p)-3
  expect(harvestPlan(p,60000)).toMatchObject({amount:3,waiting:6,free:3})
  const first=p.land.beds[0]
  expect(gather(p,60000,true)).toBe(1)
  expect(p.land.beds[0]).toBe(first)
  expect(p.land.beds[1]!.end).toBe(90000)
  expect(total(p)).toBe(capacity(p))
  expect(gather(p,90000,true)).toBe(0)
})

it('повторная посадка сохраняет культуру, сезонный бонус действует только в свой сезон',()=>{
  const p=garden()
  p.farm[3]=1
  const crop=season(0).crop
  sowEmpty(p,crop,0,true)
  expect(gather(p,200000,true)).toBe(2)
  expect(p.land.beds[0]?.seasonal).toBe(true)
  expect(gather(p,rules.day*7,true)).toBe(2)
  expect(p.land.beds[0]).toMatchObject({seasonal:false,crop})
})
