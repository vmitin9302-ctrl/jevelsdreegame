import { chapterRule, constellation, sentinels, variant, eliteAt } from '../config/chapters'
import { goals, formats, lessonsAt, limits, phaseCover, progression, puzzles, schedule, stripes, type Feature, type Quest } from '../config/levelTemplates'
import { dualQuota, mechanics, mechanicsWeight, type Mechanic } from '../config/mechanics'
import { interactions, matrix, obstacles, type Obstacle } from '../config/obstacles'
import { hazardRules, trapCells, traps, type Trap } from '../config/traps'
import { size, cells } from '../config/tuning'
import { Apple, special, type Board } from './board'
import { next } from './random'
import { block, terrain } from './terrain'
import { bottom, telegraph, trap } from './hazards'

export function format(n:number,trial=false):Quest {
  if(trial)return 'trial'
  if(n<=10)return 'normal'
  if(n%schedule.boss===0)return 'keeper'
  if(n%schedule.puzzle===schedule.offset)return puzzles[Math.floor((n-15)/schedule.puzzle)%puzzles.length]
  return 'normal'
}
export const band=(n:number)=>limits.filter(l=>n>=l.from).at(-1)??{low:0,high:0}
export function template(n:number,seed:number,turns:number,trial=false,legacy=false) {
  const original=legacy&&(n===61||n===91)
  const known=progression.filter(item=>item.n<=n).map(x=>x.item)
  const choose=<T extends Feature>(list:readonly T[],key:number)=>{
    const variants=list.filter(item=>known.includes(item))
    return variants[key%variants.length]
  }
  const lesson=legacy?({61:lessonsAt[62],91:lessonsAt[92]} as Record<number,Feature>)[n]??(n===62||n===92?undefined:lessonsAt[n]):lessonsAt[n]
  if(original)known.push(lesson)
  let quest=format(n,trial)
  const index=n%2+2*(next(seed)%3)
  const motion:Mechanic[]=[]
  let danger:Trap|undefined
  const covers:Obstacle[]=[]
  if(n>10) {
    const main=lesson??(n%5===2&&n<=97?known.at(-1)!:choose(obstacles,seed))
    const add=(k:Feature)=>{
      if(obstacles.includes(k as Obstacle)) covers.push(k as Obstacle)
      if(traps.includes(k as Trap)) danger=k as Trap
      if(mechanics.includes(k as Mechanic)&&!motion.includes(k as Mechanic)) motion.push(k as Mechanic)
    }
    add(main)
    if(!covers.length) add('grass')
    if(!lesson && n>=31) add(choose(obstacles,next(seed)))
    if(!lesson && n>=56 && n%schedule.trapEvery===0 && !danger) danger=choose(traps,next(seed))
    if((legacy||!eliteAt(n))&&!lesson && n>=76 && n%2===0 && quest==='normal') add(choose(mechanics,seed))
    if(n>=schedule.second && n%11===0 && motion.length && quest==='normal')add(choose(mechanics,next(seed)))
    if(quest!=='normal') motion.length=0
    if(motion.includes('dual'))quest='dual'
    if(quest!=='normal'||n%4!==0&&n!==46&&n!==47)
      for(let i=0;i<covers.length;i++)if(covers[i]==='nest')covers[i]='ice'
    if(quest==='keeper') covers.splice(0,covers.length,phaseCover[0])
    if(quest==='rescue') covers.splice(0,covers.length,'grass','grass')
    if(quest==='dual' || danger==='spread')covers[0]='grass'
    if(!legacy&&eliteAt(n)&&danger==='spread')danger=undefined
    const elite=eliteAt(n)
    if(!legacy&&elite)covers[0]=elite
    if(quest==='dual') danger='spread'
    if(!danger && covers.includes('hedge') && n>=56) danger='spread'
  }
  const range=band(n)
  const weight=()=>covers.reduce((sum,k)=>sum+matrix[k].weight,0)+(danger?hazardRules[danger].weight:0)+
    motion.length*mechanicsWeight+Math.max(0,schedule.base-turns)+(quest==='normal'?0:schedule.shapeWeight)
  if(n>10)while(weight()<range.low) covers.push('ice')
  const budget=n<=10?0:weight()
  const id=n<=10?'lesson-'+n:quest==='normal'||quest==='dual'?`${quest}-${index}`:quest
  const theme=legacy?-1:chapterRule(n)
  const boss=quest==='keeper'&&!legacy?Math.max(0,n/schedule.boss-3)%sentinels.length:0
  const alternate=!legacy&&variant(n)&&!trial
  return {id:alternate?id+'-echo':id,index,quest,covers,danger,motion,lesson,budget,range,theme,boss,alternate,revision:legacy?12:14}
}
export type Template=ReturnType<typeof template>
export function decorate(b:Board,plan:Template,n:number,seed:number) {
  if(n<=10)return
  const f=terrain(plan.quest,seed)
  b.field=f
  f.motion=plan.motion
  f.boss=plan.boss
  f.theme=plan.theme
  f.alternate=plan.alternate
  if(plan.alternate)f.targets=constellation(plan.quest,true).slice()
  let anchor=-1
  const points=formats[plan.index]
  const vacant=(i:number)=>!f.blocks[i]&&!b.ice[i]&&b.tiles[i]!==Apple&&!stripes.includes(i)
  plan.covers.forEach((kind,j)=>{
    let i=points[j%points.length]
    if(kind==='hedge') i=j%2?size-1:0
    if(plan.covers.includes('nest')&&kind!=='nest')while(i>=cells-size||b.tiles.some((v,k)=>v===Apple&&k%size===i%size))i=(i+1)%cells
    if(kind==='nest') {
      for(let cell=0;cell<cells;cell++)if(b.tiles[cell]===Apple)block(f,bottom(cell),'nest')
      return
    }
    while(!vacant(i))i=(i+1)%cells
    if(plan.quest==='keeper')i=goals.keeper[0]
    if(plan.quest==='rescue'){
      i=f.targets[j]
      b.tiles[i]=Apple
    }
    const hp=kind==='grass'&&n>=interactions.grassThird&&plan.quest!=='rescue'?3:
      kind==='web'&&n>=interactions.webDouble?2:kind==='seal'&&n>=interactions.sealTriple?3:matrix[kind].layers
    const elite=plan.revision>=13&&eliteAt(n)===kind&&j===0
    block(f,i,kind,hp+Number(elite))
    if(elite)f.blocks[i]!.elite=true
    if(['grass','mud','hedge'].includes(kind))anchor=i
  })
  if(plan.alternate&&plan.quest==='keys')for(const i of f.targets)if(b.tiles[i]<10)b.tiles[i]+=30
  if(plan.theme===2){
    const found=b.tiles.findIndex((v,i)=>v<10&&!f.blocks[i]&&!stripes.includes(i))
    if(found>=0)b.tiles[found]+=30
  }
  if(plan.theme===3)for(const i of [19,44])if(vacant(i))block(f,i,'ice',2)
  if(plan.danger){
    const pos=plan.danger==='spread'&&anchor>=0?anchor:trapCells[seed%trapCells.length]
    trap(f,plan.danger,pos)
    telegraph(b)
  }
  if(plan.quest!=='normal'||plan.covers.some(k=>k==='seal'||k==='rock')) for(const i of stripes){
    if(!special(b.tiles[i])&&b.tiles[i]!==Apple)b.tiles[i]+=i%2?10:20
  }
}
export const required=(mode:Quest,base:number)=>mode==='normal'?base:mode==='dual'?dualQuota:goals[mode].length
