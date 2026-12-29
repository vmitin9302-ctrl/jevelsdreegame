import { scoring } from '../config/tuning'
import { Apple,color } from '../core/board'
import type { Level } from '../core/levels'
import type { Result,Step } from '../core/play'

export const wavePoints=(s:Step)=>s.removed.length*scoring.perGem*Math.min(scoring.chainCap,s.chain)

// Read the same pre-clear snapshots as the renderer, including tiles replaced by specials.
export function waveGain(l:Level,result:Result,s:Step) {
  if(l.design.quest!=='normal'&&l.design.quest!=='dual'){
    const after=result.steps[s.chain]?.field??result.board.field
    return (after?.done??0)-(s.field?.done??0)
  }
  if(l.goal==='score')return wavePoints(s)
  let count=0
  for(const i of s.removed){
    if(l.goal==='ice'?s.ice[i]:l.goal==='apple'?s.tiles[i]===Apple:color(s.tiles[i])===l.target)count++
  }
  return count
}
