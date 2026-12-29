import { words } from '../content/ru'
import { cells, scoring, size, type Combo } from '../config/tuning'
import { type Source } from '../config/obstacles'
import { Apple, Bomb, Rainbow, color, copyBoard, draw, inside, kind, legal, moves, shuffle, special, swap,
  type Board, type Pair } from './board'
import { area, combine, expand } from './effects'
import { matches, type Hits } from './matches'
import { damage, fixed, impact, masked, nextPhase, type Terrain } from './terrain'
import { tickHazards } from './hazards'

export type Step = {
  tiles: number[]; ice: number[]; removed: number[]; activated: number[]; created: number[];
  previous?:number[]; converted?:number[]; target?:number
  after: number[]; origins: number[]; chain: number; combo?: Combo; field?:Terrain; damaged:number[]
}
export type Result = {
  board: Board; points: number; gems: number[]; apples: number; frost: number; steps: Step[]; shuffled: boolean
  quest:number; changed:number[]; phase:boolean
}

function drop(b:Board,removed:Set<number>) {
  const origins=new Array<number>(cells)
  for(let x=0;x<size;x++) {
    let bottom=cells-size+x
    const fill=(until:number)=>{
      for(let source=x-size;bottom>until;bottom-=size,source-=size){
        origins[bottom]=source
        b.tiles[bottom]=draw(b)
      }
    }
    for(let i=bottom;i>=0;i-=size) {
      if(fixed(b.field,i)){
        fill(i)
        bottom=i-size
        origins[i]=i
      }else if(!removed.has(i)){
        origins[bottom]=i
        b.tiles[bottom]=b.tiles[i]
        bottom-=size
      }
    }
    fill(-1)
  }
  return origins
}
function charges(tiles:number[],activated:Set<number>) {
  const shots=new Set<Source>()
  for(const i of activated) {
    const k=kind(tiles[i])
    shots.add(k===Bomb?'bomb':k===Rainbow?'rainbow':'line')
  }
  return shots
}
function resolve(b:Board,hits:Hits,pair?:Pair):Result {
  const result:Result={board:b,points:0,gems:Array(b.palette).fill(0),apples:0,
    frost:0,steps:[],shuffled:false,quest:0,changed:[],phase:false}
  const f=b.field, before=f?.done??0
  const displaced=new Set<number>(pair)
  let tick=!!f && !!pair
  for(let chain=1;;chain++) {
    const {clear,spawn}=hits,t=b.tiles
    const tool=!pair&&chain===1
    const delivery=f?.blocks.some(v=>v?.kind==='nest')
    const eligible=(i:number)=>!delivery||f?.blocks[i]?.kind==='nest'
    for(let i=cells-size;i<cells;i++) if(t[i]===Apple&&!fixed(f,i)&&eligible(i)) clear.add(i)
    if(!clear.size) {
      if(!tick)break
      tick=false
      result.changed=tickHazards(b,displaced)
      if(!result.changed.length)break
      hits=matches(masked(t,f))
      chain--
      continue
    }
    if(chain>scoring.maxCascades)throw new Error(words.tooLong)
    const activated=new Set<number>()
    let combo:Combo|undefined,target:number|undefined,previous:number[]|undefined,converted:number[]|undefined
    const visible=f&&[...clear].some(i=>special(t[i]))?masked(t,f):t
    let ordinary=!!f&&!tool?new Set(clear):undefined
    const hammer=new Set<number>(tool?clear:[])
    if(chain===1&&pair) {
      const [x,y]=pair.map(i=>t[i])
      if(pair[0]===pair[1])target=majority(b)
      else if(special(x)&&special(y)){
        if((kind(x)===Rainbow)!==(kind(y)===Rainbow)){
          previous=t.slice()
          converted=[]
          target=Math.max(color(x),color(y))
        }
        combo=combine(t,pair,clear,activated,converted,visible)
      }
      else if(kind(x)===Rainbow||kind(y)===Rainbow)target=Math.max(color(x),color(y))
      if(combo||target!==undefined)ordinary=undefined
    }
    expand(t,clear,activated,target,visible)
    if(delivery)for(const i of clear)if(t[i]===Apple&&!eligible(i))clear.delete(i)
    const field=f?{...f,blocks:f.blocks.slice(),targets:f.targets.slice()}:undefined
    const damaged=f?impact(f,{clear,ordinary:ordinary??new Set(),activated,shots:charges(t,activated),hammer,full:combo==='prism'}):[]
    const tiles=t.slice(),ice=b.ice.slice()
    for(const i of clear) {
      if(t[i]===Apple){
        result.apples++
        if(f) {
          damage(f,i,new Set(['delivery']))
          if(f.quest==='rescue')f.done++
        }
      } else if(color(t[i])>=0) result.gems[color(t[i])]++
      if(b.ice[i]){b.ice[i]--;result.frost++}
    }
    result.points+=clear.size*scoring.perGem*Math.min(scoring.chainCap,chain)
    const removed=[...clear]
    for(const [i,gem] of spawn){ t[i]=gem;clear.delete(i) }
    const origins=drop(b,clear)
    if(f)for(let i=0;i<cells;i++)if(origins[i]!==i)displaced.add(i)
    result.steps.push({tiles,ice,removed,activated:[...activated],created:[...spawn.keys()],
      after:t.slice(),origins,chain,combo,field,damaged,previous,converted,target})
    hits=matches(masked(t,f))
  }
  if(f) {
    const sum=(kind:'removed'|'activated')=>result.steps.reduce((n,s)=>n+s[kind].length,0)
    result.phase=nextPhase(f,sum('removed'),sum('activated'),result.gems[f.seed%b.palette])
    result.quest=f.done-before
  }
  if(!moves(b,true).length){result.board=shuffle(b);result.shuffled=true}
  return result
}
// Equal counts use the lower palette index, independent of the seed or scan order.
export function majority(board:Board){
  const counts=Array<number>(board.palette).fill(0)
  for(const v of masked(board.tiles,board.field)){
    const c=color(v)
    if(c>=0)counts[c]++
  }
  const amount=Math.max(...counts)
  return amount?counts.indexOf(amount):-1
}
export function play(input:Board,pair:Pair) {
  const [a,b]=pair
  if(a===b){
    if(!inside(a)||fixed(input.field,a)||kind(input.tiles[a])!==Rainbow||majority(input)<0)return null
    return resolve(copyBoard(input),{clear:new Set([a]),spawn:new Map()},pair)
  }
  if(!legal(input,a,b))return null
  const board=copyBoard(input)
  const t=board.tiles
  swap(t,a,b)
  const hits=matches(masked(t,board.field),[b,a])
  if(special(t[a])&&special(t[b])||kind(t[a])===Rainbow||kind(t[b])===Rainbow) {
    hits.clear=new Set(pair)
    hits.spawn.clear()
  }
  return resolve(board,hits,pair)
}
export function hammer(input:Board,at:number,radius:number,targets=area(at,radius)) {
  if(!inside(at)||input.tiles[at]===Apple&&!fixed(input.field,at))return null
  return resolve(copyBoard(input),{clear:new Set(targets),spawn:new Map()})
}
