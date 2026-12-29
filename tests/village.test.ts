import {it,expect} from 'vitest'
import {people} from '../src/config/village'
import {initial,restore} from '../src/core/save'
import {helpNeighbour,celebrate} from '../src/core/village'
import {refresh,countTask} from '../src/core/tasks'
import {rules} from '../src/config/farm'
it('просьбы имеют финал, праздники возвращаются с наградой',()=>{
  const p=initial()
  p.level=91
  for(const [i,person] of people.entries()){
    for(const step of person.steps){
      p.land.supply[step.id]=step.count
      expect(helpNeighbour(p,i)).toBe(true)
    }
    expect(helpNeighbour(p,i)).toBe(false)
  }
  for(const d of [1,29]){
    const now=d*rules.day
    refresh(p,now)
    expect(celebrate(p,now)).toBe(false)
    countTask(p,'wins',5)
    expect(celebrate(p,now)).toBe(true)
  }
  expect(p.shop.owned.length).toBe(1)
  expect(restore(JSON.stringify(p)).village).toEqual(p.village)
})
