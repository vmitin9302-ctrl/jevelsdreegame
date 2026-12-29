import { expect, it } from 'vitest'
import { pose, cues } from '../src/core/rig/pose'
import clips from '../src/content/clips.json'

it('интерполирует кости и не теряет события между кадрами',()=>{
  const keys=[[0,0,2,4],[100,10,4,0]]
  expect(pose(keys,-40)).toEqual([0,2,4])
  expect(pose(keys,50)).toEqual([5,3,2])
  expect(pose(keys,130)).toEqual([10,4,0])
  expect(cues(clips.joy,0,1500)).toEqual(['bloom','spark'])
  expect(cues(clips.joy,365,950)).toEqual(['spark'])
})
