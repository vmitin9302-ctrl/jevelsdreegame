import {expect,it} from 'vitest'
import {analyse,type Study} from '../tools/study'

const row:Study={format:'JD-local-1',firstBuildSec:266,firstCompleteSec:300,
  levels:{1:{starts:2,wins:1,losses:1,firstWin:2}},observation:{exit:'farm',stuck:[1]}}
it('keeps censored sessions in the denominator, with no fabricated results',()=>{
  const summary=analyse([row,{...row,firstBuildSec:null,firstCompleteSec:null,levels:{},observation:undefined}])
  expect(summary.completion).toEqual({measured:1,within300:1,median:300,missing:1})
  expect(summary.exits.farm).toBe(1)
  expect(summary.observed).toBe(1)
  expect(summary.inTargetRange).toBe(false)
  expect(summary.stuck).toEqual([1,0,0])
  expect(summary.levels[0]).toMatchObject({winRate:0.5,players:1,attemptsToWin:2,firstTry:0})
  expect(summary.levels[19].winRate).toBeNull()
})
it('checks sample size, rejects inconsistent attempts and respects the five-minute limit',()=>{
  expect(analyse([]).construction.median).toBeNull()
  const result=analyse([...Array(9).fill(row),{...row,firstCompleteSec:301}])
  expect(result.inTargetRange).toBe(true)
  expect(result.completion.within300).toBe(9)
  expect(result.completion.median).toBe(300)
  expect(()=>analyse([{...row,levels:{1:{starts:1,wins:2,losses:0,firstWin:1}}}])).toThrow()
})
