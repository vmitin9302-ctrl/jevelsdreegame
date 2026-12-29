import {expect,it} from 'vitest'
import {curriculum} from '../src/config/school'
import {kind} from '../src/core/board'
import {initial,restore} from '../src/core/save'
import {graduation,training} from '../src/core/school'
it('проходит всю школу без затрат и без повторных призов',()=>{
  const p=initial()
  for(const [i,item] of curriculum.entries()){
    const {act}=training(i)
    const o=act()
    expect(o,item.id).toBeTruthy()
    if(o&&o!==true){
      const first=o.steps[0]
      if(i<3)expect(first.created.map(at=>kind(first.after[first.origins.indexOf(at)])),item.id).toContain([1,3,4][i])
      if(i>=3&&i<9)expect(first.combo).toBe(['cross','sweep','blast','stripes','mines','prism'][i-3])
      if(i>=12){
        if(item.id==='nest')expect(o.apples).toBe(1)
        else if(item.id==='wind')expect(o.changed.length).toBeGreaterThan(0)
        else if(['frog','fuse','spread'].includes(item.id))expect(o.board.field?.hazard).toBeUndefined()
        else expect(o.steps.flatMap(s=>s.damaged).length,item.id).toBeGreaterThan(0)
      }
    }
    expect(graduation(p,i)).toBeTruthy()
    expect(graduation(p,i)).toBeUndefined()
  }
  expect(restore(JSON.stringify(p)).school).toEqual(p.school)
})
