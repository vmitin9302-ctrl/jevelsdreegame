import {it,expect} from 'vitest'
import {initial,restore} from '../src/core/save'
import {collection,awardGoal} from '../src/core/collection'
import {refresh,countTask} from '../src/core/tasks'
import {curriculum} from '../src/config/school'
import {unlocks} from '../src/core/farm'
import {rules} from '../src/config/farm'
it('полностью заполняет книгу, забирает декор и обновляет задания',()=>{
  const p=initial()
  refresh(p,100*rules.day)
  expect(collection(p).percent).toBe(0)
  p.farm.fill(3);p.level=151;p.land.delivered=50;p.land.guests=[0,1,2,3,4]
  for(let i=1;i<=150;i++)p.stars[i]=3
  unlocks(p)
  p.school=curriculum.map((_,i)=>i)
  for(const i of [7,8,0])p.kennel.families[i].found=true
  countTask(p,'combo',100)
  expect(collection(p).percent).toBe(100)
  for(let i=0;i<6;i++)expect(awardGoal(p,i,false)).toBe(true)
  expect(awardGoal(p,2,true)).toBe(true)
  expect(awardGoal(p,2,true)).toBe(false)
  refresh(p,107*rules.day)
  expect(p.tasks.paid).toEqual([])
  expect(p.tasks.weekly.combo).toBe(0)
  expect(restore(JSON.stringify(p)).tasks.badges).toHaveLength(6)
})
