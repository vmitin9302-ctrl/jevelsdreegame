import { curriculum,comboPairs } from '../config/school'
import { tools } from '../config/economy'
import { obstacles,type Obstacle } from '../config/obstacles'
import { traps,type Trap } from '../config/traps'
import { Apple,type Pair } from './board'
import { terrain,block } from './terrain'
import { trap,telegraph } from './hazards'
import { generate } from './levels'
import { begin,useTool,exchange } from './round'
import { initial,type Save } from './save'

export function training(i:number){
  const {id,tool}=curriculum[i]
  const p=initial(),r=begin(generate(1),p)
  const b=r.board
  b.palette=6
  b.tiles=b.tiles.map((_,j)=>(j%8+2*Math.floor(j/8))%6)
  const t=b.tiles
  const pair:Pair=[27,28]
  if(i<3){
    pair[0]=19
    pair[1]=27
    t[19]=t[26]=t[28]=0
    t[27]=2
    t[30]=5
    if(i===1)t[35]=t[43]=0
    else t[29]=0
    if(i===2)t[30]=0
  }else if(!tool){
    const [a,z]=comboPairs[i-3]??comboPairs[0]
    t[27]=a
    t[28]=z
    const elite=id.startsWith('elite'),k=id.replace('elite','') as Obstacle
    const f=b.field=terrain('normal',17)
    if(obstacles.includes(k)){
      const at=k==='seal'?20:k==='nest'?60:30
      block(f,at,k,elite?3:1)
      if(elite)f.blocks[at]!.elite=true
      if(k==='nest')t[52]=Apple
    }
    if(traps.includes(id as Trap)){
      const at=id==='frog'?20:id==='wind'?42:30
      if(id==='spread')block(f,at,'grass',1)
      trap(f,id as Trap,at)
      f.hazard!.left=1
      telegraph(b)
    }
  }
  const act=()=>tool?useTool(r,p,tool,27):exchange(r,pair)
  return {r,pair,tool,act}
}
export function graduation(p:Save,i:number){
  if(!curriculum[i]||p.school.includes(i))return
  p.school.push(i)
  const k=tools[i%tools.length]
  p.inventory[k]++
  return k
}
