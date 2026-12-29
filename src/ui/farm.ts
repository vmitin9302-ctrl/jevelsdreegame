import { effects, milestones, plots, stages, type Effect } from '../config/farm'
import { tools } from '../config/economy'
import { bonuses, buildingCount, plotInfo } from '../core/farm'
import { stars, type Save } from '../core/save'
import { toolNames } from '../content/story'
import { button, gem, icon, panel, roundButton, wallet, spirit } from './components'

function picture(i:number,rank:number) {
  return `<i data-actor="prop" class="plot-art farm${Math.floor(i/4)}" style="--x:${i%4*100/3}%;--y:${50*Math.max(0,rank-1)}%"></i>`
}
export function bonusLine(p:Save,n:number) {
  const b=bonuses(p,n)
  return [
    b.turns && `Ходы +${b.turns}`, b.percent && `Монеты +${b.percent}%`, b.flat && `Урожай +${b.flat}`,
    ...tools.map(k=>b[k] && `${toolNames[k]} +1`)
  ].filter(Boolean).join(' · ')
}
function effect(k:Effect,rank:number) {
  const v=effects[k][rank-1]
  if (k==='flat') return `Урожай · ещё ${v} монет за победу`
  if (k==='percent') return `Доход за победу +${v}%`
  if (k==='turns') return `Дополнительных ходов на старте: ${v}`
  return `${toolNames[k]} в подарок ${v===1?'на каждой поляне':'на каждой '+v+'-й поляне'}`
}
export function farm(p:Save, message='') {
  const count=buildingCount(p)
  const next=milestones.find(v=>v>count)
  const caption=next ? `До подарка · ${count} / ${next}` : 'Долина расцвела!'
  return `<header>${roundButton('home',3,'В меню')}${wallet(p)}${roundButton('shop',2,'Мастерская')}</header>
    <div class="land">${plots.map((plot,i)=>{
      const {stage,locked,canBuild}=plotInfo(p,i)
      return `<button data-do="plot-${i}" aria-label="${plot.name}" class="plot ${locked?'locked':stage?'built':'site'}"
        style="left:${plot.x}%;top:${plot.y}%">${picture(i,stage)}
        <span>${locked?icon(7):stage?gem(11)+stage:canBuild?'+':gem(10)}</span></button>`
    }).join('')}</div>
    <footer>${button('prepare','Играть · '+p.level)}<strong>${caption}</strong></footer>
    ${message?`<div class="toast">${spirit}${message}</div>`:''}`
}
export function detail(p:Save,i:number) {
  const {stage,plot,zone,cost,locked,canBuild}=plotInfo(p,i)
  const rank=Math.min(stage+1,stages.length)
  const label=stage?'Улучшить':'Построить'
  return `<div class="overlay">${panel(`<small>${zone.name} · ${gem(11)} ${zone.stars}</small>
   <h2>${plot.name}</h2>${picture(i,rank)}
   <h3>${cost?'После постройки':'Высшая ступень'} · ${rank}/${stages.length}</h3>
   <p>${effect(plot.effect,rank)}</p>
   ${locked?`<p>Нужно ещё звёзд: ${zone.stars-stars(p)}</p>`:
      cost?button('build-'+i,label+' '+gem(10)+cost,'green',!canBuild):''}
   ${!locked && p.coins<cost?`<small>До постройки не хватает ${cost-p.coins} монет</small>`:''}
   ${button('resume','На карту','wood')}`)}</div>`
}
