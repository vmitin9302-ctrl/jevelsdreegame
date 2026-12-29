import { tools,toolsConfig } from '../config/economy'
import { commerce as c,decor,formulas } from '../config/market'
import { starStep } from '../config/story'
import { toolNames,ru } from '../content/ru'
import { stock,giftsLeft,forgePrice } from '../core/market'
import { stars,type Save } from '../core/save'
import { button,gem } from './components'
import { go,frame,product } from './farmArt'

export function forgeCards(p:Save){
  return '<h3>Заряды из урожая</h3>'+formulas.map(({station,cost},i)=>{
    const needs=cost.map(([k,n])=>product(k)+ru.product[k]+' '+p.land.supply[k]+'/'+n)
    return `<article><b>${ru.building[station]}</b><small>${needs.join(' · ')}</small>
      ${go('forge-'+i,toolNames[tools[i]]+gem(10)+forgePrice(p,i),!p.farm[station]||p.coins<forgePrice(p,i)||cost.some(([k,n])=>p.land.supply[k]<n),'green')}</article>`
  }).join('')
}
export function market(p:Save,now:number){
  const {owned,steps,medals}=p.shop,remaining=giftsLeft(p,now)
  const award=steps%2?toolNames[tools[Math.floor(steps/2)%3]]:gem(10)+c.starCoins
  return `<div class="overlay sheet diary market"><div class="folio">
    <h2>Звёздный путь</h2><h3>${gem(10)} ${p.coins} · ${gem(11)} ${stars(p)}</h3>
    ${button('claimstar-'+steps,(steps+1)*starStep+' звёзд · '+award,'green',stars(p)<(steps+1)*starStep)}
    ${button('claimcrown-'+medals,frame('wonders',10)+p.story.crowns.length+'/'+(medals+1)*c.crowns+' · '+toolNames[tools[medals%3]],'plum',p.story.crowns.length<(medals+1)*c.crowns)}
    <h3>Лавка чудес</h3><small>Декор и облик меняются в полночь UTC. Наряд меняется в понедельник. Покупка остаётся навсегда.</small>
    ${stock(now).map((id,i)=>{
      const name=id<6?frame('wonders',4+id)+decor[id]:id<13?frame('pantry',2+id)+ru.accessory[id-6]:'Облик · '+ru.building[id-13]
      const got=owned.includes(id)||id>=13&&p.land.designs.includes((id-13)+'-1')
      return button('buy-'+id,name+(got?' ✓':gem(10)+c.prices[i]),'wood',got||p.coins<c.prices[i])
    }).join('')}
    <h3>Подарок духу</h3><small>До понедельника осталось обменов · ${remaining}</small>
    ${tools.map((t,i)=>button('donate-'+i,gem(toolsConfig[t].image)+toolNames[t]+gem(10)+c.donation,'wood',p.coins<c.donation||remaining<=0)).join('')}
    </div>${button('book','В дневник')}</div>`
}
