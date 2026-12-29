import { sentinels } from '../config/chapters'
import { cells, size } from '../config/tuning'
import { goals, phaseCover, type Quest } from '../config/levelTemplates'
import { interactions, matrix, type Barrier, type Obstacle, type Source } from '../config/obstacles'
import { type Mechanic } from '../config/mechanics'
import type { Trap } from '../config/traps'

export type Hazard={kind:Trap; at:number; left:number; count:number; aim:number[]}
export type Terrain={
  boss?:number; theme?:number; alternate?:boolean; blocks:(Barrier|null)[]; hazard?:Hazard; motion:Mechanic[]
  quest:Quest; targets:number[]; done:number; phase:number; seed:number; turn:number; coins:number
}
export function terrain(quest:Quest,seed:number):Terrain {
  return {blocks:Array(cells).fill(null),quest,seed,targets:goals[quest].slice(),
    motion:[],done:0,phase:0,turn:0,coins:0}
}
export function cloneField(f:Terrain):Terrain {
  return {...f,blocks:f.blocks.slice(),targets:f.targets.slice(),hazard:f.hazard?{...f.hazard}:undefined}
}
export function block(f:Terrain,i:number,k:Obstacle,hp=matrix[k].layers) {
  f.blocks[i]={kind:k,hp}
}
export function fixed(f:Terrain|undefined,i:number) {
  const b=f?.blocks[i]
  return !!b && matrix[b.kind].fixed
}
export function masked(tiles:number[],f?:Terrain) {
  if(!f) return tiles
  const values=tiles.slice()
  for(let i=0;i<cells;i++) {
    const b=f.blocks[i]
    if(b&&matrix[b.kind].hidden) values[i]=-1
  }
  return values
}
export const adjacent=(i:number)=>[i-size,i-1,i+1,i+size].filter(j=>
  j>=0&&j<cells&&(Math.abs(j-i)===size||Math.floor(j/size)===Math.floor(i/size)))

export function damage(f:Terrain,i:number,hit:Set<Source>) {
  const b=f.blocks[i]
  if(!b) return false
  for(const k of hit) {
    const n=matrix[b.kind].damage[k]
    if(!n) continue
    const amount=b.elite&&['bomb','line','rainbow'].includes(k)?2:n
    f.blocks[i]=b.hp>amount?{...b,hp:b.hp-amount}:null
    if(!f.blocks[i]&&b.kind==='seal') f.coins+=interactions.treasure
    return true
  }
  return false
}

export type Wave={ full?:boolean; clear:Set<number>; ordinary:Set<number>; activated:Set<number>; shots:Set<Source>; hammer:Set<number> }
export function impact(f:Terrain,w:Wave) {
  const hit:number[]=[], near=new Set<number>(), special=new Set<number>()
  for(const i of w.ordinary)for(const j of adjacent(i))near.add(j)
  for(const i of w.activated)for(const j of [i,...adjacent(i)])special.add(j)
  const cellsHit=new Set([...w.clear,...w.hammer])
  const h=f.hazard
  if(h && (h.kind==='frog'&&(special.has(h.at)||w.hammer.has(h.at))||
    h.kind==='fuse'&&(near.has(h.at)||cellsHit.has(h.at)))) f.hazard=undefined
  for(let i=0;i<cells;i++){
    const b=f.blocks[i]
    if(!b) continue
    const via=new Set<Source>()
    if(near.has(i)) via.add('near')
    if(w.full||special.has(i)) via.add('special')
    if(w.ordinary.has(i)) via.add('hit')
    if(w.hammer.has(i)) via.add('hammer')
    if(w.clear.has(i))for(const k of w.shots) via.add(k)
    if(damage(f,i,via))hit.push(i)
    if(matrix[b.kind].hidden) w.clear.delete(i)
  }
  const lit=(i:number)=>cellsHit.has(i)||near.has(i)||special.has(i)
  switch(f.quest){
    case 'keys':f.done+=w.activated.size;break
    case 'trial':
    case 'lights':
      f.targets=f.targets.filter(i=>!lit(i))
      f.done=goals[f.quest].length-f.targets.length
      break
    case 'water':
    case 'runes':
      while(f.targets.length && lit(f.targets[0])){ f.targets.shift();f.done++ }
      break
  }
  return hit
}
export function nextPhase(f:Terrain,cleared:number,activated:number,gems:number) {
  const {order,targets}=sentinels[f.boss??0]
  if(f.quest!=='keeper'||f.done>=targets.length) return false
  f.phase+=[cleared,activated,gems][order[f.done]]
  if(f.phase<targets[f.done])return false
  f.done++
  f.phase=0
  if(f.done<targets.length)block(f,goals.keeper[f.done],phaseCover[order[f.done]])
  return true
}
