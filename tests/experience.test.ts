import { test,expect } from 'vitest'
import { generate,gain } from '../src/core/levels'
import { exchange,begin } from '../src/core/round'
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
