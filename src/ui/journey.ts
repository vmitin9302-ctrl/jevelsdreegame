import { air } from './air'
import { chapterScene,levelVoice } from './village'
import { brook,finalScene } from './story'
import { finale } from '../config/story'
import { price, tools, toolsConfig, type Tool } from '../config/economy'
import { effects } from '../config/farm'
import { schedule } from '../config/levelTemplates'
import { journey } from '../config/progress'
import { guide, privacy, words as t, ru, toolDescription, toolNames } from '../content/ru'
import { bonuses } from '../core/farm'
import type { Level } from '../core/levels'
import { power, selectable, thresholds } from '../core/round'
import type { Save } from '../core/save'
import { format } from '../core/templates'
import { button, friends, gem,toolIcon, icon, panel, roundButton, wallet } from './components'
import { backdrop, bonusLine } from './farm'
import { frame, pad } from './farmArt'
import { goal, label, lesson } from './guide'
import type { Prize } from './match'

export const chapter=(n:number)=>Math.floor((n-1)/schedule.chapter)
export const chapterImage=(n:number)=>backdrop(chapter(n)%t.chapters.length)
export function intro(i:number) {
  return `<div class="vista" style="background-image:url(./assets/art/${i?'revival':'arrival'}.webp)"></div>
    <button class="intro-stats" data-do="statistics">${privacy.title}</button>
    ${panel(`<h2>${t.intro[i][0]}</h2><p>${t.intro[i][1]}</p>
    ${button(i?'first':'intro-1',i?t.start:t.next)}
    ${button('skip',t.skip,'wood')}`)}`
}
export function menu(p:Save,report:string) {
  const resume=p.round&&p.round.turns>0
  return `<header>${wallet(p)}<div class="links">
      <button class="daily" data-do="awards" aria-label="${t.awards}">${frame('riddles',14)}${p.tasks.gift?'':gem(15)}</button>
      ${roundButton('levels',6,t.levels)}${roundButton('settings',0,t.settings)}</div></header>
    <button class="book-tab school-tab btn wood" data-do="school">Школа</button>
    <button class="book-tab btn plum" data-do="book">${frame('riddles',14)} Дневник</button>
    <h1 class="logo" aria-label="${t.brand.join(' ')}"></h1>${air(0,true)}
    ${friends()}${report?`<div class="toast">${report}</div>`:''}
    <nav>${button(resume?'continue':'prepare',(resume?t.resume:ru.play)+' · '+(resume?p.round!.level.number:p.level))}
      ${resume?button('prepare',t.next+' · '+p.level,'wood new-run'):''}
      <div class="shortcuts">${button('shop',icon(2)+t.shop,'wood')}
      ${button('farm',icon(1)+ru.farm,'wood')}</div></nav>`
}
export function ready(p:Save,l:Level,kit:Tool[],easy:boolean,fresh:boolean) {
  const n=l.number,bonus=bonuses(p,n)
  const [two,three]=thresholds(l)
  const canHelp=p.lostAt===n&&p.failures>=journey.helpAt
  const list=selectable(p).map(k=>button('kit-'+k,`<span class="sr">${toolNames[k]} · ${kit.includes(k)?t.on:t.off}</span>`+toolIcon(p,k)+(p.inventory[k]+bonus[k]),
    kit.includes(k)?'green':'wood dim',p.inventory[k]+bonus[k]===0)).join('')
  return `${chapterScene(n)||friends()}${panel(`<h2>${t.zone} ${n}</h2><div class="goal">${goal(l)} × ${l.amount}</div>
    <h3>${label(l)}</h3><p>${t.left} · ${l.turns+bonus.turns+(easy?journey.helpTurns:0)}</p>
    <small>${bonusLine(bonus,p.land.turn)}</small>
    ${l.design.quest==='trial'?'':`<small>3 звезды — оставь ${three} ходов · 2 звезды — ${two}</small>`}
    ${lesson(l,fresh)}
    ${list?`<div class="kit" aria-label="${t.kit}">${list}</div><small>${t.spent}</small>`:`<small>${t.noKit}</small>`}
    ${canHelp?button('easy',(easy?'✓ ':'')+t.assist,'plum'):''}
    ${pad(button('start',t.start)+button('home',ru.home,'wood'))}`)}`
}
export function outcome(p:Save,level:Level,prize:Prize,final=false) {
  if(final)return finalScene(false)
  const canBuy=p.round&&!p.round.revived
  const n=level.number
  const meet=prize?.first&&n===8
  const memory=prize?.first?brook(p,n,true):''
  const bonus=meet?t.helloPet:levelVoice(n)
  const detail=prize?.detail
  const income=detail&&(detail.farm||detail.field)?[
    detail.base+' за поляну',detail.farm&&'+'+detail.farm+' от ' +(detail.farm===Math.round(detail.base*(effects.percent[p.farm[0]-1]??0)/100)?'дома Миры':'фермы'),
    detail.field&&'+'+detail.field+' на поле'
  ].filter(Boolean).join(' · '):''
  return `${air(1,true)}${friends()}${panel(prize?`<h2>${t.win}</h2>
    <div class="rating">${[1,2,3].map(i=>`<span class="${i>prize.rating?'dim':''}">${gem(11)}</span>`).join('')}</div>
    <h3>${t.zone} ${n} ${t.finished}</h3><div class="goal">${gem(10)} +${prize.coins}</div>
    <small class="income">${income}</small>
    ${level.design.quest==='trial'?frame('riddles',14)+guide.medal:''}
    ${prize.helped?`<small class="courier">${frame('wonders',15)} Стройка быстрее на ${Math.ceil(prize.helped/1000)} с</small>`:''}
    ${prize.crown?'<h3>Корона мастерства!</h3>':''}
    ${prize.gift?`<p>${ru.gift} · ${toolNames[prize.gift]}</p>`:''}
    ${memory||(bonus?`<small>${bonus}</small>`:'')}
    ${button('prepare',t.next)}
    ${p.level>3 && p.land.free && !p.land.work.length ? button('yard-plot-0',t.starter,'plum'):''}`:
    `<h2>${t.lost}</h2>
    <p>${t.retryLine}</p>${button('retry',t.retry)}
    ${canBuy?button('revive',t.revive+gem(10)+journey.revivePrice,'plum',p.coins<journey.revivePrice):''}`)}
    <div class="return shortcuts">${meet?button('yard-zone-0','К Плюше','plum'):button('farm',icon(1)+ru.farm,'wood')}${button('home',ru.home,'wood')}</div>`
}
export function workshop(p:Save,fromFarm=false) {
  return `<header>${roundButton(fromFarm?'farm':'home',3,ru.back)}${wallet(p)}</header>
    ${panel(`<h2>${t.shop}</h2>${tools.map(k=>{
      const cost=price[p.ranks[k]-1]
      const next=toolsConfig[k].power[p.ranks[k]]
      return `<article><h3>${toolIcon(p,k)} ${toolNames[k]} × ${p.inventory[k]}</h3>
        <small>${t.rank} ${p.ranks[k]} · ${toolDescription(k,power(p,k))}${next?` → ${next}`:''}</small>
        ${button('up-'+k,cost?ru.improve+' '+gem(10)+cost:t.max,'green',!cost || p.coins<cost)}</article>`
    }).join('')}<small>${t.supply}</small>`)}`
}
export function chapters(p:Save,page:number) {
  const first=page*schedule.chapter+1,end=first+schedule.chapter-1
  const line=end===finale?['Сердце источника','Отыщи родник под корнями яблони.','Ещё немного, и вода вернётся в долину!']:t.chapters[page%t.chapters.length]
  const list=Array.from({length:schedule.chapter},(_,i)=>{
    const n=first+i,kind=format(n)
    const marker=p.story.crowns.includes(n)?frame('wonders',10):kind==='normal'?'':frame('riddles',kind==='keeper'?5:0)
    const stars=p.stars[n]??0
    return button('level-'+n,`<b>${n}</b>${marker}<small>${gem(11).repeat(stars)}</small>`,n===p.level?'green':kind==='keeper'?'plum':'wood',n>p.level)
  }).join('')
  return `<div class="vista" style="background-image:url(${chapterImage(first)})"></div>
    <header>${roundButton('home',3,ru.home)}<h2>${t.chapter} ${page+1}</h2>${roundButton('awards',2,t.awards)}</header>
    <div class="folio"><h3>${line[0]}</h3><small>${line[p.level>=first+15?2:1]}</small>
    <div class="journey">${list}</div>
    ${button('trial-'+end,(p.land.trials.includes(end)?frame('riddles',14):'')+guide.try,'plum',p.level<=end)}
    ${pad(button('page-'+(page-1),t.prev,'wood',page===0)+button('page-'+(page+1),t.next,'wood',p.level<=end))}</div>`
}
