import { size } from '../config/tuning'
import { tools, toolsConfig, type Tool } from '../config/economy'
import { toolNames } from '../content/story'
import { guide as g } from '../content/ru'
import { briefing, goal, label, warning } from './guide'
import { choice } from '../core/levels'
import type { Pair } from '../core/board'
import { available, begin, collect, exchange, status, useTool, type Round } from '../core/round'
import type { Save } from '../core/save'
import type { Level } from '../core/levels'
import { cue } from './audio'
import { gem, roundButton } from './components'

export type Prize = ReturnType<typeof collect>


function hud(r:Round) {
  const l = r.level
  return `<div class="hud"><div>${goal(l)}<span>${label(l)}<strong>${Math.min(l.amount,r.progress)} / ${l.amount}</strong></span></div>
  <div><span>Ходы<strong>${r.turns}</strong></span></div></div>${warning(r)}`
}

function toolbar(r:Round,p:Save,armed:boolean) {
  return tools.map(k=>{
    const count = p.inventory[k] + r.bonus[k] + (k==='mix' ? r.freeMix : 0)
    return `<button type="button" class="tool ${armed && k==='hammer'?'armed':''}" data-tool="${k}"
      ${available(r,p,k)?'':'disabled'}>${gem(toolsConfig[k].image)}<b>${count}</b>${toolNames[k]}</button>`
  }).join('')
}

export async function match(root:HTMLElement, p:Save, level:Level, save:()=>void, finish:(prize:Prize)=>void) {
  const r=begin(level,p)
  if(p.land.turn){p.land.turn=0;save()}
  const tip=briefing(level)
  root.innerHTML=`<div class="screen match">
    <header>${roundButton('leave',3,'Выйти')}<h2>Поляна ${level.number}</h2>${roundButton('pause',0,'Пауза')}</header>
    <div id="stats"></div><div class="board"><div id="field" role="application" aria-label="Игровое поле"></div></div>
    <div class="tools"></div><button class="tip" type="button" aria-label="${g.tip}"></button></div>`
  const get=(sel:string)=>root.querySelector<HTMLElement>(sel)!
  const host=get('#field')
  const bar=get('.tools')
  let armed=false, busy=true, selected=-1, turn=0
  function paint(message=tip) {
    get('#stats').innerHTML=hud(r)
    bar.innerHTML=toolbar(r,p,armed)
    get('.tip').textContent=message
    host.dataset.busy=String(busy)
    root.classList.toggle('busy',busy)
  }
  paint()
  const {mount}=await import('../game/view')
  const view=await mount(host,window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  view.draw(r.board,true)
  const hint=(manual=false)=> {
    const pair=level.solution[turn]??choice(level,r.board,level.amount-r.progress,false,true)!.pair
    view.highlight(pair,manual?0:turn===0 && level.number===1 ? 900 : 5000)
    if (import.meta.env.DEV) host.dataset.hint=pair.join(',')
  }
  get('.tip').onclick=()=>{if(!busy)hint(true)}
  root.onpointerdown=()=>{if(busy)view.fast()}
  function resume(message?:string) {
    busy=false
    paint(message)
    hint()
  }
  async function action(pair:Pair|null,k?:Tool,at?:number) {
    if (busy) return
    busy=true
    selected=-1
    armed=false
    const outcome = k ? useTool(r,p,k,at) : exchange(r,pair!)
    if (k && outcome) save()
    cue(!outcome?'bad':k?'tool':'swap')
    paint()
    if (outcome===true) view.draw(r.board,k==='mix')
    else await view.animate(pair,outcome)
    if (!outcome) return resume(k?'Выбери самоцвет для удара.':'Собери ряд из трёх. Ход не потрачен.')
    const route=level.solution[turn]
    if (k!=='extra') turn = pair && route && pair[0]===route[0] && pair[1]===route[1] ? turn+1 : -1
    if (status(r)!=='active') {
      const prize=collect(p,r)
      save()
      view.game.destroy(true)
      root.classList.remove('busy')
      root.onpointerdown=null
      finish(prize)
      return
    }
    resume(outcome!==true && outcome.phase?g.voices[r.board.field!.done]:
      outcome!==true && outcome.steps[0]?.combo?g.combo[['cross','sweep','blast','stripes','mines','prism'].indexOf(outcome.steps[0].combo)]:
      outcome===true ? (k==='extra'?'Запас ходов пополнен!':'Новая раскладка!') :
      outcome.shuffled ? 'Не осталось ходов. Камни перемешаны.' :
      outcome.steps.length>1 ? `Каскад ×${outcome.steps.length} · +${outcome.points} очков` : tip)
  }
  bar.onclick=event=>{
    if (busy) return
    const key=(event.target as Element).closest('button')?.dataset.tool as Tool|undefined
    if (!key) return
    if (key==='hammer') {
      armed=!armed
      selected=-1
      view.clearHint()
      paint(armed?'Коснись камня. Ещё одно нажатие на молот отменит выбор.':tip)
    } else void action(null,key)
  }
  let down:{x:number;y:number;i:number}|null=null
  host.onpointerdown=e=>{
    if (busy || !e.isPrimary) return
    const box=host.getBoundingClientRect(), unit=box.width/size
    const x=e.clientX-box.left, y=e.clientY-box.top
    down={x:e.clientX,y:e.clientY,i:Math.floor(x/unit)+size*Math.floor(y/unit)}
    host.setPointerCapture(e.pointerId)
  }
  host.onpointercancel=()=>{ down=null }
  host.onpointerup=e=>{
    if (!down || busy || !e.isPrimary) return
    const {i,x,y}=down
    down=null
    if (armed) return void action(null,'hammer',i)
    const dx=e.clientX-x, dy=e.clientY-y
    if (Math.max(Math.abs(dx),Math.abs(dy))>host.clientWidth/size*0.26) {
      const j=i+(Math.abs(dx)>Math.abs(dy) ? Math.sign(dx):size*Math.sign(dy))
      if (j>=0 && j<size*size && (Math.abs(j-i)===size || Math.floor(j/size)===Math.floor(i/size)))
        void action([i,j])
    } else if (selected===i) {
      selected=-1
      hint()
    } else if (selected>=0 && (Math.abs(selected-i)===size ||
      Math.abs(selected-i)===1 && Math.floor(selected/size)===Math.floor(i/size))) {
      void action([selected,i])
    } else {
      selected=i
      view.highlight([i])
    }
  }
  resume()
  return ()=>{root.onpointerdown=null;view.game.destroy(true)}
}
