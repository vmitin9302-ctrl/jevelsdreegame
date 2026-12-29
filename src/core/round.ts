import { assistBuild } from './seasons'
import { markVictory } from './story'
import { rewards, tools, toolsConfig, type Tool } from '../config/economy'
import { Apple, col, copyBoard, row, shuffle, type Board, type Pair } from './board'
import { cleared, gain, candidate, layout, type Level } from './levels'
import { hammer, play, type Result } from './play'
import type { Save } from './save'

import { journey } from '../config/progress'
import { countTask } from './tasks'
import { cells } from '../config/tuning'
import { obstacles } from '../config/obstacles'
import { traps } from '../config/traps'
import { mechanics } from '../config/mechanics'
import { schedule } from '../config/levelTemplates'
import { bonuses } from './farm'
import { initial } from './save'

export function begin(level:Level,p:Save=initial(),kit:readonly Tool[]=tools,easy=false):Round {
  const bonus=bonuses(p,level.number)
  return {level,board:copyBoard(level.board),turns:level.turns+bonus.turns+(easy?journey.helpTurns:0),bonus,progress:0,points:0,
    helper:p.kennel.helper,assisted:false,kit:kit.slice(),easy,revived:false,turn:0,
    uses:{ hammer:0,mix:0,extra:0 }, freeMix:0, settled:false }
}
export type Round={
  helper?:number; assisted?:boolean; event?:'daily'|'weekly'; level:Level; board:Board; turns:number; progress:number;points:number;
  bonus:Record<Tool|'percent'|'flat'|'first'|'turns',number>; kit:Tool[]; easy:boolean;
  revived:boolean;turn:number;uses:Record<Tool,number>; freeMix:number; settled:boolean
}
export function status(r:Round) {
  return cleared(r.level,r.board,r.progress) ? 'won' : r.turns <= 0 ? 'lost' : 'active'
}

function apply(r:Round, result:Result) {
  r.progress += gain(r.level,result)
  r.points += result.points
  r.board = result.board
  return result
}

export function exchange(r:Round,pair:Pair) {
  if (status(r) !== 'active') return null
  const hit = play(r.board,pair)
  if (!hit) return null
  r.turns--
  return apply(r,hit)
}

export const power = (p:Save,k:Tool) => toolsConfig[k].power[p.ranks[k]-1]
export const available = (r:Round,p:Save,k:Tool) => status(r) === 'active' && r.kit.includes(k) &&
  (k === 'mix' && r.freeMix > 0 || r.uses[k] < toolsConfig[k].limit && p.inventory[k]+r.bonus[k] > 0)

export function useTool(r:Round,p:Save,k:Tool,at=-1): Result | true | null {
  if (!available(r,p,k)) return null
  const strength = power(p,k)
  let outcome:Result | true = true
  if (k === 'hammer') {
    if (r.board.tiles[at] === Apple && !r.board.field?.blocks[at]) return null
    const targets = r.board.tiles.map((_,i)=>i).filter(i=>i===at||r.board.tiles[i] !== Apple)
    const distance = (i:number) => Math.abs(col(at)-col(i)) + Math.abs(row(at)-row(i))
    targets.sort((a,b) => distance(a)-distance(b))
    const hit = hammer(r.board,at,0,targets.slice(0,strength))
    if (!hit) return null
    outcome = apply(r,hit)
  } else if (k === 'extra') r.turns += strength
  else {
    r.board = shuffle(r.board)
    if (r.freeMix) {
      r.freeMix--
      return true
    }
    r.freeMix = strength-1
  }
  if (r.bonus[k]) r.bonus[k]--
  else p.inventory[k]--
  r.uses[k]++
  return outcome
}

export const thresholds=(l:Level)=>rewards.starsAt.map(x=>Math.ceil(l.turns*x))
export const ratingFor=(r:Round)=>1+thresholds(r.level).filter(n=>r.turns>=n).length

export function collect(p:Save,r:Round,now=Date.now()) {
  if (status(r) !== 'won' || r.settled) return null
  r.settled = true
  const helped=assistBuild(p,now)
  countTask(p,'wins')
  p.failures=0
  p.lostAt=0
  const n = r.level.number
  if(r.level.design.quest==='trial'){
    const coins=p.land.trials.includes(n)?0:schedule.trialCoins
    if(coins)p.land.trials.push(n)
    p.coins+=coins
    return {rating:3,coins,gift:null,helped,first:false}
  }
  const first = n === p.level
  const rating = ratingFor(r)
  const base = rewards.first + rating*rewards.perStar
  const gainStars=Math.max(0,rating-(p.stars[n]??0))
  const farm=Math.round(base*(100+r.bonus.percent)/100)-base+r.bonus.flat+r.bonus.first
  const field=r.board.field?.coins??0
  const coins=first?base+farm+field:
    Math.min(Math.floor(base*journey.replayCap),gainStars*journey.repeatGain)
  const gift = first && n % rewards.toolEvery === 0 ? tools[(n/rewards.toolEvery-1) % tools.length] : null
  if (gift) p.inventory[gift]++
  p.coins += coins
  const crown=markVictory(p,r)
  if (first) p.level++
  p.stars[n] = Math.max(p.stars[n] ?? 0,rating)
  return { rating, coins, gift, crown, helped, first, detail:first?{base,farm,field}:undefined }
}

export function restoreRound(r:Round|undefined,p:Save,expected?:number):Round|null {
  if(!r?.level||r.settled||!Number.isSafeInteger(r.level.number)||r.level.number<1||(expected?r.level.number!==expected:r.level.number>p.level||r.event!==undefined))return null
  if(!Number.isSafeInteger(r.level.salt)||r.level.salt<0)return null
  const legacy=(r.level.design.revision??12)===12,trial=r.level.design.quest==='trial'
  // A new conversion can change the solver's route. Keep the old layout and use live hints.
  const level=candidate(r.level.number,trial,r.level.salt,legacy)??
    (r.level.design.revision<14||legacy?layout(r.level.number,r.level.salt,trial,legacy):undefined)
  if(!level||r.level.seed!==level.seed)return null
  if(!level.solution.length&&!legacy)level.design.revision=13
  const b=r.board, f=b?.field
  const safe=(n:number)=>Number.isSafeInteger(n)&&n>=0
  const indices=(v:number[])=>Array.isArray(v)&&v.every(i=>safe(i)&&i<cells)
  if(!b||b.tiles?.length!==cells||b.ice?.length!==cells||!b.tiles.every(v=>safe(v)&&v<=Apple)||
    !b.ice.every(safe)||!safe(b.seed)||b.palette!==level.palette||!!f!==!!level.board.field)return null
  if(f&&((f.boss??0)!==level.design.boss||(f.theme??-1)!==level.design.theme||f.quest!==level.design.quest||!indices(f.targets)||![f.done,f.phase,f.turn,f.coins,f.seed].every(safe)||
    f.blocks.length!==cells||!f.blocks.every(v=>!v||obstacles.includes(v.kind)&&safe(v.hp))||
    !f.motion.every(k=>mechanics.includes(k))||f.hazard&&(!traps.includes(f.hazard.kind)||
      !indices(f.hazard.aim)||!safe(f.hazard.left)||!safe(f.hazard.count)||!indices([f.hazard.at]))))return null
  if(!Array.isArray(r.kit)||!r.kit.every(k=>tools.includes(k))||!Number.isSafeInteger(r.turn)||
    ![r.turns,r.points,r.progress,r.freeMix,r.bonus.percent,r.bonus.flat,r.bonus.first,r.bonus.turns,...tools.flatMap(k=>[r.uses[k],r.bonus[k]])].every(safe))return null
  if(r.helper!==undefined&&![-1,7,8].includes(r.helper))return null
  return {...r,level}
}
export function lose(p:Save,r:Round) {
  if(status(r)!=='lost')return
  p.failures=p.lostAt===r.level.number?p.failures+1:1
  p.lostAt=r.level.number
}
export function revive(p:Save,r:Round) {
  if(status(r)!=='lost'||r.revived||p.coins<journey.revivePrice)return false
  p.coins-=journey.revivePrice
  r.revived=true
  r.turns=journey.reviveMoves
  p.failures=Math.max(0,p.failures-1)
  return true
}
export const selectable=(p:Save)=>tools.filter((_,i)=>p.level>=journey.unlocked[i])
