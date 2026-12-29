import { size } from '../config/tuning'
import { Bomb, Column, Rainbow, Row, color } from './board'

type Run = { indices: number[]; direction: number }
export type Hits = { clear: Set<number>; spawn: Map<number, number> }

function runs(t: number[]) {
  const groups: Run[] = []
  for (const d of [1, size]) {
    for (let line = 0; line < size; line++) {
      const start = d === 1 ? line * size : line
      let length = 1
      for (let j = 1; j <= size; j++) {
        const end = start + j * d
        const c = color(t[end - d])
        if (j < size && c >= 0 && color(t[end]) === c) {
          length++
          continue
        }
        if (length >= 3) groups.push({
          indices: Array.from({ length }, (_, n) => end - (length - n) * d),
          direction: d === 1 ? Row : Column
        })
        length = 1
      }
    }
  }
  return groups
}

export function matches(t: number[], preferred: number[] = []): Hits {
  const groups = runs(t)
  const clear = new Set<number>()
  const spawn = new Map<number, number>()
  for(const group of groups)for(const i of group.indices)clear.add(i)
  while(groups.length) {
    const first=groups.pop()!
    const cluster=new Set(first.indices)
    let longest=first,cross:number|undefined
    for(const i of cluster)for(let k=groups.length-1;k>=0;k--) {
      if(!groups[k].indices.includes(i))continue
      cross??=i
      const [run]=groups.splice(k,1)
      if(run.indices.length>longest.indices.length)longest=run
      for(const j of run.indices)cluster.add(j)
    }
    if(longest.indices.length<4 && cross===undefined)continue
    const at=preferred.find(i=>cluster.has(i))??cross??longest.indices[Math.floor(longest.indices.length/2)]
    const type=longest.indices.length>=5?Rainbow:cross!==undefined?Bomb:longest.direction
    spawn.set(at,type*10+color(t[at]))
  }
  return { clear, spawn }
}
