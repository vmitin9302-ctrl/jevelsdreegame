import {expect,it} from 'vitest'
import { finale } from '../src/config/story'
import { initial,restore } from '../src/core/save'
import { exportCode,importCode } from '../src/core/archive'
import { unveil } from '../src/core/story'
import { begin,collect,exchange } from '../src/core/round'
import { generate } from '../src/core/levels'

it('закрывает арку один раз и продолжает без остановки',()=>{
  const p=restore(JSON.stringify({version:5,level:finale}))
  const win=()=>{
    const r=begin(generate(p.level),p)
    for(const pair of r.level.solution)exchange(r,pair)
    expect(collect(p,r)).toBeTruthy()
  }
  expect(unveil(p)).toBe(false)
  win()
  expect(unveil(p)).toBe(true)
  expect(unveil(importCode(exportCode(p))!)).toBe(false)
  win()
  expect(p.level).toBe(finale+2)
  const old=restore(JSON.stringify({version:5,level:finale+8}))
  expect(old.story).toMatchObject({restored:true,seen:true})
})
it('после трёх звёзд даёт одну корону только за чистую победу',()=>{
  const p=initial(), l=generate(1)
  for(const mode of ['first','tool','easy','revive','clean','clean']){
    const r=begin(l,p,[],mode==='easy')
    if(mode==='tool')r.uses.extra=1
    if(mode==='revive')r.revived=true
    for(const pair of l.solution)exchange(r,pair)
    collect(p,r)
    expect(p.story.crowns).toEqual(mode==='clean'?[1]:[])
  }
  expect(importCode(exportCode(p))!.story).toEqual(p.story)
})
