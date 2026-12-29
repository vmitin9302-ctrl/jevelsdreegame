import { storm } from '../config/chapters'
import { liftEvery, paths } from '../config/mechanics'
import { cells, size } from '../config/tuning'
import { hazardRules, spreadLimit, type Trap } from '../config/traps'
import { Apple, col, draw, row, special, swap, type Board } from './board'
import { adjacent, block, fixed, type Terrain } from './terrain'
import { next } from './random'

const line=(at:number)=>Array.from({length:size},(_,n)=>row(at)*size+n)
const plain=(board:Board,i:number)=>board.tiles[i]!==Apple&&!special(board.tiles[i])&&!board.field!.blocks[i]
export function telegraph(b:Board) {
  const f=b.field!,h=f.hazard
  if(!h)return
  const options=adjacent(h.at).filter(i=>plain(b,i))
  const seed=next(f.seed+h.count)
  if(h.kind==='wind')h.aim=line(h.at).filter(i=>!fixed(f,i))
  else if(h.kind==='fuse') h.aim=options
  else h.aim=options.length?[options[seed%options.length]]:[]
}
export function trap(f:Terrain,kind:Trap,at:number) {
  f.hazard={kind,at,left:hazardRules[kind].period,count:0,aim:[]}
}
function shift(b:Board,indices:number[]) {
  const list=indices.filter(i=>!fixed(b.field,i))
  if(list.length>1)for(let j=list.length-1;j>0;j--)swap(b.tiles,list[j-1],list[j])
  return list
}
function trigger(b:Board) {
  const f=b.field!,h=f.hazard!
  const aim=h.aim.filter(i=>plain(b,i))
  const target=aim[0]
  h.count++
  switch(h.kind) {
    case 'spread':{
      const source=f.blocks[h.at]
      if(!source||target===undefined) { f.hazard=undefined;return [] }
      block(f,target,source.kind,1)
      h.at=target
      if(h.count>=spreadLimit)f.hazard=undefined
      break
    }
    case 'frog':if(target!==undefined)b.tiles[target]=draw(b);break
    case 'fuse':
      for(const i of aim)block(f,i,'rock')
      f.hazard=undefined
      break
    case 'wind':
      h.at=(h.at+size)%cells
      return shift(b,h.aim)
  }
  return aim
}
export function tickHazards(b:Board,changed:Set<number>) {
  const f=b.field!
  f.turn++
  const h=f.hazard
  const affected:number[]=[]
  if(f.theme===1&&storm.includes(f.turn)){
    const cell=(f.seed+f.turn)%cells
    for(let j=0;j<cells;j++){
      const i=(cell+j)%cells
      if(plain(b,i)){block(f,i,'mud');affected.push(i);break}
    }
  }
  if(h && --h.left===0) {
    affected.push(...trigger(b))
    h.left=hazardRules[h.kind].period
  }
  for(const k of f.motion) {
    const [from,to]=paths[k]
    if(k==='belt') affected.push(...shift(b,line(from)))
    if(k==='lift'&&f.turn%liftEvery===0)for(let i=0;i<size;i++) {
      if(fixed(f,from+i)||fixed(f,to+i)) continue
      swap(b.tiles,from+i,to+i)
      affected.push(from+i,to+i)
    }
    if((k==='portal'||k==='spring')&&changed.has(from)&&!fixed(f,from)&&!fixed(f,to)) {
      swap(b.tiles,from,to)
      affected.push(from,to)
    }
  }
  telegraph(b)
  return affected
}
export const bottom=(i:number)=>cells-size+col(i)
