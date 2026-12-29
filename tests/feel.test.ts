import { QualityMonitor } from '../src/game/clock'
import { initial,restore } from '../src/core/save'
import { describe,it,expect } from 'vitest'
import { feel as f } from '../src/config/feel'
import { fall,timings,phase } from '../src/game/timing'
import { training } from '../src/core/school'
import type { Step } from '../src/core/play'
const {pair,act}=training(2)
const result=act()
if(!result||result===true)throw Error('Lesson did not produce a move')
const plain:Step={...result.steps[0],removed:[26,27,28],activated:[],created:[]}

describe('Партитура хода',()=>{
  it('начинает с центра, затем поп и отскок',()=>{
    const [w]=timings([plain],pair)
    expect(w.delays).toEqual([f.delay,0,f.delay])
    expect(w.length+f.exchange).toBeGreaterThanOrEqual(500)
    expect(w.length+f.exchange).toBeLessThan(900)
    expect(fall(.88)).toBeGreaterThan(1)
    expect(fall(1)).toBeCloseTo(1)
  })
  it('держит стоп-кадр и медленное время при первом сильном ударе',()=>{
    const start=f.anticipate+f.stop
    expect(phase(start,true)).toBe(f.anticipate)
    expect(phase(start+200,true)).toBeCloseTo(f.anticipate+200*f.slow)
    expect(phase(start+f.slowTime+1,true)).toBeCloseTo(f.anticipate+f.slowTime*f.slow+1)
  })
  it.each([2,3,8,80])('планирует все %i волн, ускорение с третьей',count=>{
    const waves=timings(Array.from({length:count},(_,i)=>({...plain,chain:i+1})),pair)
    expect(waves).toHaveLength(count)
    expect(waves[0].rate).toEqual(waves[1].rate)
    if(count>2)expect(waves[2].rate).toBeGreaterThan(waves[1].rate)
    expect(waves.reduce((n,w)=>n+w.length/w.rate,Number(f.exchange))).toBeLessThanOrEqual(f.chainLimit+.01)
  })
  it('даёт больше времени на комбо',()=>{
    const waves=timings([{...plain,combo:'prism'},plain,plain],pair)
    expect(waves[0].strength).toBe(2)
    expect(waves.filter(w=>w.slow)).toHaveLength(1)
    expect(waves.reduce((n,w)=>n+w.length/w.rate,Number(f.exchange))).toBeLessThan(2500)
  })
})

it('авто снижает качество при серии медленных кадров, ручной режим остаётся',()=>{
  const quality=new QualityMonitor()
  for(let i=0;i<f.autoSample;i++)quality.frame(16.7)
  expect(quality.resolve('auto')).toBe('high')
  for(let i=0;i<f.autoSample;i++)quality.frame(34)
  expect(quality.resolve('auto')).toBe('low')
  expect(quality.resolve('high')).toBe('high')
  expect(quality.resolve('low')).toBe('low')
})
it('хранит качество и возвращается к авто для неизвестного значения',()=>{
  const p=initial()
  p.quality='high'
  expect(restore(JSON.stringify(p)).quality).toBe('high')
  expect(restore(JSON.stringify({...p,quality:'test'})).quality).toBe('auto')
})
