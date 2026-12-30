import { expect,it } from 'vitest'
import { patrol,trails } from '../src/core/stroll'
import { species } from '../src/config/breeds'
import { plots } from '../src/config/farm'

it('every species leaves home, rests and returns without jumps',()=>{
  expect(trails.length).toBe(species.length)
  trails.forEach((path,i)=>{
    const position=patrol(i),[x,y]=path[0]
    let prev=position(0),away=false,back=false,step=0
    expect(prev).toMatchObject({x,y,moving:false})
    for(let ms=40;ms<30000;ms+=40){
      const next=position(ms)
      step=Math.max(step,Math.hypot(next.x-prev.x,next.y-prev.y))
      if(!next.moving&&Math.hypot(next.x-x,next.y-y)>12)away=true
      if(away&&Math.hypot(next.x-x,next.y-y)<.01)back=true
      prev=next
    }
    expect(step).toBeLessThan(.72)
    expect(back).toBe(true)
  })
})

it('pets sharing a farm pass each other with room for a tap',()=>{
  const all=species.map((_,i)=>patrol(i))
  const zone=species.map(s=>plots[s.site].zone)
  for(let a=0;a<all.length;a++)for(let b=0;b<a;b++)if(zone[a]===zone[b]){
    let gap=Infinity
    for(let ms=0;ms<180000;ms+=100){
      const u=all[a](ms),v=all[b](ms)
      gap=Math.min(gap,Math.hypot(u.x-v.x,(u.y-v.y)*1.77))
    }
    expect(gap,'pets '+a+' and '+b).toBeGreaterThan(14)
  }
})
