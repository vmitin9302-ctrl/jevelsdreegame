import { Apple, col, color, kind, moves, Rainbow, row, special, swap, type Board, type Pair } from './board'
import { combine, expand } from './effects'
import type { Level } from './levels'
import { matches } from './matches'

// Only inspect the visible exchange, before gravity or any random refills.
export function lessonHint(l:Level,b:Board):Pair|undefined {
  if(![1,2,3,5].includes(l.number)||b.field)return
  let best:Pair|undefined,score=-Infinity
  for(const pair of moves(b)){
    const [a,z]=pair,tiles=b.tiles.slice()
    swap(tiles,a,z)
    const {clear,spawn}=matches(tiles,[z,a])
    const activated=new Set<number>()
    const rainbow=pair.some(i=>kind(tiles[i])===Rainbow)
    if(pair.every(i=>special(tiles[i])))combine(tiles,pair,clear,activated)
    else if(rainbow)pair.forEach(i=>clear.add(i))
    expand(tiles,clear,activated,rainbow?Math.max(color(tiles[a]),color(tiles[z])):undefined)
    const hit=[...clear].filter(i=>{
      if(l.goal==='ice')return b.ice[i]>0
      if(l.goal==='gem')return color(tiles[i])===l.target
      if(l.goal==='apple')return tiles[i]===Apple||tiles.some((v,k)=>v===Apple&&k<i&&col(k)===col(i))
      return true
    }).length
    const shift=b.tiles[a]===Apple?row(z)>row(a)?2:1:b.tiles[z]===Apple&&row(z)===row(a)?1:0
    const value=shift*10000+hit*100+Number(spawn.size>0)*20+row(a)+row(z)
    if(value>score){
      score=value
      best=b.tiles[z]===Apple?[z,a]:pair
    }
  }
  return best
}
