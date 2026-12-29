import { rewards, tools, toolsConfig, type Tool } from '../config/economy'
import { Apple, col, copyBoard, row, shuffle, type Pair } from './board'
import { cleared, gain, type Level } from './levels'
import { hammer, play, type Result } from './play'
import type { Save } from './save'

import { schedule } from '../config/levelTemplates'
import { bonuses } from './farm'
import { initial } from './save'

export function begin(level:Level,p:Save=initial()) {
  const bonus=bonuses(p,level.number)
  return { level, board:copyBoard(level.board), turns:level.turns+bonus.turns, bonus, progress:0, points:0,
    uses:{ hammer:0,mix:0,extra:0 }, freeMix:0, settled:false }
}
export type Round = ReturnType<typeof begin>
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
export const available = (r:Round,p:Save,k:Tool) => status(r) === 'active' &&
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

export function collect(p:Save,r:Round) {
  if (status(r) !== 'won' || r.settled) return null
  r.settled = true
  const n = r.level.number
  if(r.level.design.quest==='trial'){
    const coins=p.land.trials.includes(n)?0:schedule.trialCoins
    if(coins)p.land.trials.push(n)
    p.coins+=coins
    return {rating:3,coins,gift:null}
  }
  const first = n === p.level
  const rating = 1 + rewards.starsAt.filter(x => r.turns >= r.level.turns*x).length
  const base = (first ? rewards.first : rewards.repeat) + rating*rewards.perStar
  const coins = Math.round(base * (100+r.bonus.percent)/100) + r.bonus.flat + r.bonus.first + (r.board.field?.coins??0)
  const gift = first && n % rewards.toolEvery === 0 ? tools[(n/rewards.toolEvery-1) % tools.length] : null
  if (gift) p.inventory[gift]++
  p.coins += coins
  if (first) p.level++
  p.stars[n] = Math.max(p.stars[n] ?? 0,rating)
  return { rating, coins, gift }
}
