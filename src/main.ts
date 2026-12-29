import { price, tools, toolsConfig, type Tool } from './config/economy'
import { title, toolDescription, toolNames } from './content/story'
import { generate, type Level } from './core/levels'
import { initial, restore, upgrade } from './core/save'
import { power } from './core/round'
import { button, friends, gem, icon, panel, roundButton, wallet } from './ui/components'
import { guide } from './content/ru'
import { goal, label, lesson, reference } from './ui/guide'
import { match, type Prize } from './ui/match'
import './ui/style.css'

import { animateActors } from './ui/actors'
import { cue, prepareAudio, setAudio } from './ui/audio'
import { bonuses } from './core/farm'
import { yard, progress } from './ui/yard'
import { bonusLine } from './ui/farm'

document.title=title
const root=document.querySelector<HTMLElement>('#app')!
const key='jevels.dree'
let p=initial()
let level:Level
let dispose:(()=>void)|undefined
let storageError=false
let offline='Офлайн-режим недоступен'
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const report=(message:string)=>{
    offline=message
    const label=root.querySelector('#offline')
    if (label) label.textContent=message
  }
  report('Загружаем игру для работы без сети…')
  void navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)
    .then(()=>report('Можно играть без сети'))
    .catch(()=>report('Офлайн-режим недоступен'))
}
try { p=restore(localStorage.getItem(key)) } catch { storageError=true }

function save() {
  try { localStorage.setItem(key,JSON.stringify(p)) } catch { storageError=true }
}

function screen(body:string, type='', motion:Parameters<typeof animateActors>[1]='idle') {
  dispose?.()
  dispose=undefined
  root.className=''
  root.innerHTML=`<div class="screen ${type}">${body}</div>`
  animateActors(root,motion)
  setAudio(p,type==='farm'?'farm':'menu')
  if (storageError) root.insertAdjacentHTML('beforeend','<small class="warning">Сохранение недоступно</small>')
}

function home() {
  const report=progress(p,Date.now())
  if(report) save()
  screen(`<header>${wallet(p)}<div>${roundButton('levels',6,'Поляны')}${roundButton('settings',0,'Настройки')}</div></header>
  <h1 class="logo" aria-label="Jevels Dree"></h1>
  ${friends()}${report?`<div class="toast">${report}</div>`:''}
  <nav>${button('prepare',`Играть · ${p.level}`)}
  <div class="shortcuts">${button('shop',icon(2)+'Мастерская','wood')}
  ${button('farm',icon(1)+'Ферма','wood')}</div></nav>`,'home','hello')
}

function prepare(n=p.level,trial=false) {
  if(progress(p,Date.now())) save()
  level=generate(n,trial)
  const fresh=!p.land.visited.includes(n)
  if(fresh&&level.design.lesson){p.land.visited.push(n);save()}
  const bonus=bonuses(p,n)
  screen(`${friends()}${panel(`<h2>Поляна ${n}</h2><div class="goal">${goal(level)} × ${level.amount}</div>
    <h3>${label(level)}</h3><p>Ходов в запасе · ${level.turns+bonus.turns}</p>
    <small>${bonusLine(bonus)}</small>
    ${lesson(level,fresh)}
    ${button('start','Начать')}${button('home','В меню','wood')}`)}`,'dialog')
}

function finish(prize:Prize) {
  dispose=undefined
  cue(prize?'won':'lost')
  screen(`${friends()}${panel(prize ? `<h2>Победа!</h2>
    <div class="rating">${[1,2,3].map(n=>`<span class="${n>prize.rating?'dim':''}">${gem(11)}</span>`).join('')}</div>
    <h3>Поляна ${level.number} пройдена</h3><div class="goal">${gem(10)} +${prize.coins}</div>
    ${prize.gift?`<p>Подарок · ${toolNames[prize.gift]}</p>`:''}
    ${button('prepare','Дальше')}
    ${p.level>3 && p.land.free && !p.land.work.length ? button('yard-plot-0','Бесплатный дом','plum'):''}` : `<h2>Ходы закончились</h2>
    <p>Искра верит в тебя. Попробуй начать с другого ряда.</p>${button('retry','Ещё раз')}`)}
    <div class="return shortcuts">${button('farm',icon(1)+'Ферма','wood')}${button('home','В меню','wood')}</div>`,'dialog',prize?'joy':'sad')
}

function shop() {
  screen(`<header>${roundButton('home',3,'Назад')}${wallet(p)}</header>
    ${panel(`<h2>Мастерская</h2>${tools.map(k=>{
      const cost=price[p.ranks[k]-1]
      const next=toolsConfig[k].power[p.ranks[k]]
      return `<article><h3>${gem(toolsConfig[k].image)} ${toolNames[k]} × ${p.inventory[k]}</h3>
        <small>Ур. ${p.ranks[k]} · ${toolDescription(k,power(p,k))}${next?` → ${next}`:''}</small>
        ${button('up-'+k,cost?'Улучшить '+gem(10)+cost:'Максимум','green',!cost || p.coins<cost)}</article>`
    }).join('')}<small>Новый инструмент за каждые две поляны.</small>`)}`,'shop')
}

function settings(paused:boolean) {
  const debug=import.meta.env.DEV && !paused ? '<label>Поляна <input id="debug" type="number" min="1" value="1"></label>'+button('jump','Перейти','plum'):''
  const body=panel(`<h2>${paused?'Пауза':'Настройки'}</h2>
    ${button('sound',icon(10)+'Звуки · '+(p.sound?'вкл':'выкл'),'wood')}
    ${button('music',icon(9)+'Музыка · '+(p.music?'вкл':'выкл'),'wood')}
    ${import.meta.env.PROD && !paused?`<small id="offline">${offline}</small>`:''}
    ${button('manual',guide.rules,'plum')}${debug}${button('resume',paused?'Продолжить':'Готово')}
    ${paused?button('home','Выйти в меню','plum'):''}`)
  root.querySelector('.overlay')?.remove()
  root.insertAdjacentHTML('beforeend',`<div class="overlay">${body}</div>`)
}

function levels(last=p.level) {
  const start=Math.max(1,last-8)
  const list=Array.from({length:last-start+1},(_,i)=>button('level-'+(start+i),String(start+i),'wood')).join('')
  screen(panel(`<h2>Поляны</h2><div class="levels">${list}</div>${last>=30?button('trial-'+(Math.floor(last/30)*30),guide.try):''}
    <div class="shortcuts">${button('page-'+(start-1),'Раньше','plum',start===1)}
    ${button('page-'+Math.min(last+9,p.level),'Дальше','plum',last===p.level)}</div>${button('home','В меню')}`))
}

const openYard=yard(root,p,save,screen)
root.addEventListener('pointerdown',()=>prepareAudio(p),{once:true})
root.addEventListener('keydown',()=>prepareAudio(p),{once:true})
document.addEventListener('visibilitychange',()=>setAudio(p))
root.onclick=async event=>{
  const action=(event.target as Element).closest('button')?.dataset.do
  if (!action || root.classList.contains('busy')) return
  cue('tap')
  const [name,value]=action.split('-')
  switch (name) {
    case 'home': home(); break
    case 'prepare': prepare(); break
    case 'retry': prepare(level.number,level.design.quest==='trial'); break
    case 'levels': levels(); break
    case 'page': levels(+value); break
    case 'level': prepare(+value); break
    case 'shop': shop(); break
    case 'farm': openYard('map'); break
    case 'yard': openYard(action.slice(5)); break
    case 'up':
      if (upgrade(p,value as Tool)) save()
      shop()
      break
    case 'start': setAudio(p,'level'); dispose=await match(root,p,level,save,finish); break
    case 'settings': settings(false); break
    case 'manual':
      root.querySelector('.overlay')?.remove()
      root.insertAdjacentHTML('beforeend',reference(!!dispose))
      break
    case 'trial': prepare(+value,true);break
    case 'leave':
    case 'pause': settings(true); break
    case 'resume': root.querySelector('.overlay')?.remove(); break
    case 'sound':
    case 'music':
      p[name]=!p[name]
      setAudio(p)
      save()
      settings(!!dispose)
      break
    case 'jump':
      if (import.meta.env.DEV) {
        const n=root.querySelector<HTMLInputElement>('#debug')!.valueAsNumber
        if (n>0 && Number.isSafeInteger(n)) prepare(n)
      }
  }
}

const preload=['valley','friends','logo','buttons','icons','gems'].map(name=>{
  const image=new Image()
  image.src=`./assets/art/${name}.webp`
  return image.decode()
})
void Promise.allSettled(preload).then(home)
