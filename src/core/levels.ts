import codes from '../config/salts.json' with {type:'json'}
import { words } from '../content/ru'
import { appleRows, cycle, lessons, solverChoices, steps, type Plan } from '../config/levels'
import { lessonsAt, schedule } from '../config/levelTemplates'
import { cells, size } from '../config/tuning'
import { Apple, draw, fresh, moves, row, special, type Board, type Pair } from './board'
import { play, type Result } from './play'
import { next } from './random'
import { decorate, required, template, type Template } from './templates'
import { masked } from './terrain'
import { matches } from './matches'

export type Level=Plan&{number:number; salt:number; target:number; board:Board; solution:Pair[]; design:Template}

export function plan(number:number,legacy=false):Plan {
  if(!Number.isSafeInteger(number)||number<1)throw new Error(words.badLevel)
  if(number<=lessons.length)return lessons[number-1]
  const goal=cycle[(number-1)%cycle.length]
  const step=steps.filter(s=>s.start<=number).at(-1)!
  const seed=next(Math.imul(number,0x9e3779b1)^Math.floor(number/2**32))
  const intro=legacy&&[61,62,91,92].includes(number)?number%10===1:lessonsAt[number]!==undefined
  return {seed,goal,amount:step[goal],turns:step.turns+(intro?schedule.bonus:0),palette:step.palette,double:step.double}
}
export function layout(number:number,salt:number,trial=false,legacy=false):Level {
  const p=plan(number,legacy),seed=trial?next(p.seed^0x5da1):p.seed
  const design=template(number,seed,p.turns,trial,legacy)
  const b=fresh(next(seed^Math.imul(salt,0x85ebca6b)),p.palette)
  const target=draw(b)
  const goal=design.quest==='dual'?'gem':design.covers.includes('nest')?'apple':p.goal
  const baseAmount=goal!==p.goal?1:p.amount
  const amount=required(design.quest,baseAmount)
  if(design.quest==='normal'&&goal==='ice') {
    for(let n=0;n<amount-p.double;n++) {
      let i=draw(b,cells)
      while(b.ice[i])i=(i+1)%cells
      b.ice[i]=n<p.double?2:1
    }
  }
  if(design.quest==='normal'&&goal==='apple') {
    const start=draw(b,size-amount+1)
    for(let n=0;n<amount;n++){
      const y=appleRows.start[amount]+draw(b,appleRows.spread)
      b.tiles[start+n+size*y]=Apple
    }
  }
  decorate(b,design,number,seed)
  return {...p,goal,amount,seed,design,board:b,target,number,salt,solution:[]}
}
export function gain(level:Pick<Level,'goal'|'target'|'design'>,result:Result){
  if(level.design.quest!=='normal'&&level.design.quest!=='dual')return result.quest
  switch(level.goal) {
    case 'gem':return result.gems[level.target]
    case 'ice':return result.frost
    case 'apple':return result.apples
    case 'score':return result.points
  }
}
export function cleared(level:Level,board:Board,progress:number) {
  const weed=level.design.quest==='dual'||level.number===11
  return progress>=level.amount && (!weed||!board.field?.blocks.some(b=>b?.kind==='grass'))
}
function rank(level:Level,r:Result) {
  let value=gain(level,r)*10000+r.points
  const f=r.board.field
  if(level.goal==='apple'||f?.quest==='rescue'){
    let depth=0
    for(let i=0;i<cells;i++)if(r.board.tiles[i]===Apple)depth+=row(i)
    value+=depth*115
  }
  if(f?.quest==='keeper')value+=f.phase*1000
  if(f)for(const s of r.steps)value+=s.damaged.length*(f.quest==='dual'||f.quest==='rescue'?2400:85)
  return value
}
export function choice(level:Level,b:Board,remaining:number,deep=false,hint=false) {
  const options=moves(b)
  let best:{pair:Pair;result:Result;value:number}|undefined
  const count=hint?options.length:Math.min(options.length,solverChoices+(deep?2:0))
  const offset=hint?0:b.seed%options.length
  for(let i=0;i<count;i++) {
    const pair=options[(i+offset)%options.length]
    const result=play(b,pair)!
    const enough=cleared(level,result.board,level.amount-remaining+gain(level,result))
    let value=rank(level,result)
    if(hint&&pair.some(k=>special(b.tiles[k])))value+=200
    if(deep && !enough && i<2){
      const follow=moves(result.board,true)[0]
      if(follow)value+=rank(level,play(result.board,follow)!)*0.45
    }
    if(!best||value>best.value)best={pair,result,value}
    if(enough)return {pair,result,value}
  }
  return best
}
export function solve(level:Level,deep=false):Pair[]|null {
  let board=level.board,progress=0
  const route:Pair[]=[]
  for(let turn=0;turn<level.turns;turn++){
    const action=choice(level,board,level.amount-progress,deep)
    if(!action)return null
    route.push(action.pair)
    board=action.result.board
    progress+=gain(level,action.result)
    if(cleared(level,board,progress))return route
  }
  return null
}
// An index of the first successful salt skips rejected boards. Never skip validation.
export const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
export function firstSalt(n:number,trial=false){
  const i=n-1,code=codes[Math.floor(i/100)]?.[i%100]
  return !trial&&code?Math.max(0,alphabet.indexOf(code)):0
}
export function candidate(number:number,trial:boolean,salt:number,legacy=false):Level|undefined{
  const level=layout(number,salt,trial,legacy)
  if(matches(masked(level.board.tiles,level.board.field)).clear.size)return
  const solution=solve(level)??solve(level,true)
  if(solution)return {...level,solution}
}
export function generate(number:number,trial=false,start=firstSalt(number,trial)):Level {
  for(let salt=start;;salt++){
    const level=candidate(number,trial,salt)
    if(level)return level
  }
}
