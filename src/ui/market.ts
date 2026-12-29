import { seeds,type Stock } from '../config/farmGoods'
import { tools } from '../config/economy'
import { commerce as c,decor,formulas } from '../config/market'
import { starStep } from '../config/story'
import { toolNames,ru } from '../content/ru'
import { stock,giftsLeft,forgePrice } from '../core/market'
import { stars,type Save } from '../core/save'
import { button,gem,toolIcon } from './components'
import { go,frame,product } from './farmArt'

export const materials=(p:Save,list:Stock)=>list.map(([i,n])=>
  `<span class="${p.land.supply[i]<n?'missing':''}">${product(i)}${ru.product[i]} −${n} (есть ${p.land.supply[i]})</span>`).join(' ')

export function recipeGuide(p:Save,station:number,rank:number,list:Stock,coins=0){
  if(p.farm[station]<rank)return go('plot-'+station,ru.building[station]+' · нужна ступень '+rank,false,'wood alternative')
  if(coins>p.coins)return button('prepare','Заработать ещё '+(coins-p.coins)+gem(10),'wood alternative')
  const missing=list.find(([k,n])=>p.land.supply[k]<n)
  if(!missing)return ''
  const [k]=missing
  if(k===13)return '<small>Муку можно приготовить ниже на мельнице.</small>'
  return go(k<seeds.length?'beds':'animals',ru.product[k]+' · '+(k<seeds.length?'К грядкам':'К питомцам'),false,'wood alternative')
}

export function forgeCards(p:Save){
  return '<h3>Заряды из урожая</h3>'+formulas.map(({station,cost},i)=>{
    const coins=forgePrice(p,i),guide=recipeGuide(p,station,1,cost,coins)
    return `<article><b>${toolNames[tools[i]]} +1</b><small>${materials(p,cost)}</small>
      ${guide}${go('forge-'+i,'Создать за '+gem(10)+coins,!!guide,'green')}</article>`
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
    ${tools.map((t,i)=>button('donate-'+i,toolIcon(p,t)+toolNames[t]+gem(10)+c.donation,'wood',p.coins<c.donation||remaining<=0)).join('')}
    </div>${button('book','В дневник')}</div>`
}
