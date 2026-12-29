import {expect,it} from 'vitest'
import {freshMetrics,record,report} from '../src/core/metrics'
import {supportCode,importCode} from '../src/core/archive'
import {initial} from '../src/core/save'
import {journey} from '../src/config/progress'
import {analyse} from '../tools/study'

it('counts only active local calendar days, even across midnight',()=>{
  const time=new Date(2026,11,28,23,59).getTime()
  const m=freshMetrics(time)
  record(m,time,'session',1)
  expect([m.d1,m.d7]).toEqual([false,false])
  record(m,time+60000,'back',1)
  record(m,new Date(2027,0,3,12).getTime(),'start',1)
  expect([m.d1,m.d7]).toEqual([true,false])
  record(m,new Date(2027,0,4,12).getTime(),'session',1)
  expect(report(m)).toMatchObject({ageDays:7,d1:true,d7:true,sessions:2})
  const missed=freshMetrics(time)
  record(missed,new Date(2027,0,7).getTime(),'back',2)
  expect([missed.d1,missed.d7]).toEqual([false,false])
})
it('keeps first wins and tutorial totals beyond the bounded history and excludes trials',()=>{
  const m=freshMetrics(1000)
  for(const action of ['intro.first','intro.play','start','tutorial.move','lost.no-turns','start','won','trial.start','trial.won'] as const)
    record(m,2000,action,1)
  record(m,111000,'build',4,0)
  record(m,141000,'complete',4,0)
  record(m,191000,'build',6,0)
  record(m,201000,'order',9)
  for(let i=0;i<450;i++)record(m,300000,'booster.hammer',21)
  const data=report(m)
  expect(data.events).toHaveLength(journey.events)
  expect(data).toMatchObject({firstBuildSec:110,firstCompleteSec:140,
    funnel:['intro','play','move','win1','build','complete','order']})
  expect(data.levels[1]).toEqual({starts:2,wins:1,losses:1,firstWin:2})
  expect(analyse([data]).levels[0].winRate).toBe(.5)
  expect(data).not.toHaveProperty('since')
})
it('strips pet names and ignores unexpected fields in the export',()=>{
  const p=initial()
  p.land.pets[0].name='Тестовое имя'
  const copy=importCode(supportCode(p))!
  expect(copy.land.pets[0].name).toBe('')
  expect(p.land.pets[0].name).toBe('Тестовое имя')
  const m=freshMetrics(0)
  record(m,1000,'session',1)
  Object.assign(m.events[0],{name:'Тестовое имя',freeText:'Тестовое имя'})
  m.funnel.push('Тестовое имя')
  expect(JSON.stringify(report(m))).not.toContain('Тестовое имя')
})
