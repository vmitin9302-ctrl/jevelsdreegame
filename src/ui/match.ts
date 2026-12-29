import { waveGain } from '../game/progress'
import { feel } from '../config/feel'
import { lessonHint } from '../core/hints'
import { Apple,kind,Rainbow } from '../core/board'
import { fixed } from '../core/terrain'
import { chapterRule } from '../config/chapters'
import { air } from './air'
import { summon } from '../core/nursery'
import { size } from '../config/tuning'
import { type Tool } from '../config/economy'
import { toolNames,guide as g,words as t } from '../content/ru'
import { briefing, goal, label, warning } from './guide'
import { choice } from '../core/levels'
import type { Pair } from '../core/board'
import { ratingFor, thresholds, available, lose, collect, exchange, status, useTool, type Round } from '../core/round'
import type { Save } from '../core/save'
import { journey } from '../config/progress'
import { refresh,countTask } from '../core/tasks'
import { chapterImage } from './journey'
import { frame } from './farmArt'
import { journalEntry } from './statistics'
import { cue } from './audio'
import { gem, toolIcon, roundButton } from './components'

export type Prize = ReturnType<typeof collect>


function forecast(r:Round) {
  const count=ratingFor(r)
  const next=thresholds(r.level)[count-1]
  return `Если закончить сейчас · ${count} ${count===1?'звезда':'звезды'}. `+
    (next?`Для ${count+1} звёзд оставь ${next} ходов.`:`Оставь хотя бы ${thresholds(r.level)[1]} ходов.`)
}

function hud(r:Round) {
  const l = r.level
  const left=`<span>${t.turns}<strong>${r.turns}</strong></span>`
  const turns=r.event||l.design.quest==='trial'?left:
    `<button class="forecast" aria-label="Ходы · ${r.turns}. ${forecast(r)}">${left}<span>${gem(11)}${ratingFor(r)}</span></button>`
  return `<div class="hud"><div>${goal(l)}<span>${label(l)}<strong>${Math.min(l.amount,r.progress)} / ${l.amount}</strong></span></div>
  <div>${turns}</div></div>${warning(r)}`
}

function toolbar(r:Round,p:Save,armed:boolean) {
  if(!r.kit.length)return `<small>${r.level.number<3?t.noKit:t.tapHint}</small>`
  const i=r.helper??-1
  const helper=i<0||r.event?'':`<button data-summon class="tool" ${r.assisted||p.kennel.families[i].ready>Date.now()?'disabled':''}>${frame('wonders',i===7?13:12)}${i===7?'Кот':'Пёс'}</button>`
  return helper+r.kit.map(k=>{
    const count = p.inventory[k] + r.bonus[k] + (k==='mix' ? r.freeMix : 0)
    return `<button type="button" class="tool ${armed && k==='hammer'?'armed':''}" data-tool="${k}"
      ${available(r,p,k)?'':'disabled'}>${toolIcon(p,k)}<b>${count}</b>${toolNames[k]}</button>`
  }).join('')
}

export async function match(root:HTMLElement,p:Save,r:Round,save:()=>void,finish:(prize:Prize)=>void) {
  const level=r.level,tip=briefing(level)
  root.innerHTML=`<div class="screen match">
    <div class="vista" style="background-image:url(${chapterImage(level.number)})"></div>${air(chapterRule(level.number)+2)}
    <header>${roundButton('leave',3,t.leave)}<h2>${r.event?(r.event==='daily'?'Вызов дня':'Испытание'):t.zone+' '+level.number}</h2>${roundButton('pause',0,t.pause)}</header>
    <div id="stats"></div><div class="board${level.goal==='apple'?' orchard-delivery':''}"><div id="field" role="application" aria-label="${t.field}"></div></div>
    <div class="tools"></div><button class="tip" type="button" aria-label="${g.tip}">${frame('life',14)}<span></span></button></div>`
  const get=(sel:string)=>root.querySelector<HTMLElement>(sel)!
  const host=get('#field'),bar=get('.tools')
  let armed=false,busy=true,selected=-1
  const advice=()=>level.number===1&&r.turn!==0?`Осталось собрать камней нужного цвета · ${level.amount-r.progress}`:tip
  function paint(message=advice()) {
    get('#stats').innerHTML=hud(r)
    bar.innerHTML=toolbar(r,p,armed)
    get('.tip span').textContent=message===tip&&r.turns===1&&available(r,p,'extra')?t.lastMove:message
    host.dataset.busy=String(busy)
    root.classList.toggle('busy',busy)
  }
  paint()
  const {mount}=await import('../game/view')
  const reduced=()=>document.documentElement.classList.contains('calm')
  const view=await mount(host,reduced())
  view.draw(r.board,true)
  let timer=0
  function clear() {
    window.clearTimeout(timer)
    host.querySelector('.finger')?.remove()
    view.clearHint()
  }
  const hint=(manual=false)=> {
    clear()
    if(!manual&&!p.autoHint)return
    const teach=(level.number<=3||level.number===5)&&r.turn===0
    const pair=lessonHint(level,r.board)??level.solution[r.turn]??choice(level,r.board,level.amount-r.progress,false,true)?.pair
    if(!pair)return
    if(manual&&level.number===5&&pair.some(i=>r.board.tiles[i]===Apple))
      get('.tip span').textContent='Сдвинь яблоко. На его месте соберётся тройка.'
    const delay=manual?0:teach?1800:journey.timeHint
    view.highlight(pair,delay)
    if(teach||manual)timer=window.setTimeout(()=>{
      const [a,b]=pair
      const dx=b%size-a%size,dy=Math.floor(b/size)-Math.floor(a/size)
      host.insertAdjacentHTML('beforeend',`<div class="finger" style="left:${(a%size+.3)*100/size}%;top:${(Math.floor(a/size)+.42)*100/size}%;--dx:${dx*80}%;--dy:${dy*80}%">${frame('life',14)}</div>`)
    },delay)
    if(import.meta.env.DEV)host.dataset.hint=pair.join(',')
  }
  get('.tip').onclick=()=>{if(!busy){armed=false;selected=-1;paint(available(r,p,'extra')&&r.turns===1?t.lastMove:t.tapHint);hint(true)}}
  get('#stats').onclick=e=>{
    if(busy||!(e.target as Element).closest('.forecast'))return
    clear()
    selected=-1
    armed=false
    get('.tip').hidden=false
    root.querySelector('.lesson-card')?.remove()
    paint(forecast(r))
  }
  root.onpointerdown=e=>{
    if(busy)view.fast()
    else if(!host.contains(e.target as Node)&&selected>=0){clear();selected=-1}
  }
  function resume(message?:string) {
    busy=false
    paint(message)
    hint()
  }
  async function action(pair:Pair|null,k?:Tool,at?:number) {
    if(busy)return
    clear()
    busy=true
    selected=-1
    armed=false
    let shown=r.progress
    const outcome=k?useTool(r,p,k,at):exchange(r,pair!)
    const combo=outcome&&outcome!==true&&outcome.steps[0]?.combo
    cue(!outcome?'bad':k?'tool':'swap')
    let prize:Prize=null
    const result=status(r)
    const teachRainbow=!p.rainbowCard&&!r.event&&result==='active'&&outcome&&outcome!==true&&
      outcome.steps.some(s=>s.created.some(i=>kind(s.after[s.origins.indexOf(i)])===Rainbow))
    if(outcome){
      if(!k&&level.number===1&&r.turn===0)journalEntry('tutorial.move',1)
      const route=level.solution[r.turn]
      if(k!=='extra') r.turn=pair&&route&&pair[0]===route[0]&&pair[1]===route[1]?r.turn+1:-1
      refresh(p,Date.now())
      if(k)bar.innerHTML=toolbar(r,p,false)
      if(k)journalEntry(`booster.${k}`,level.number)
      if(combo&&!r.event)countTask(p,'combo')
      if(!r.event&&result==='won'){
        prize=collect(p,r)
        p.round=null
        journalEntry(level.design.quest==='trial'?'trial.won':'won',level.number,prize?.rating)
      }else if(!r.event&&result==='lost'){
        lose(p,r)
        journalEntry(level.design.quest==='trial'?'trial.lost.no-turns':'lost.no-turns',level.number)
      }
      save()
    }
    // The saved state is authoritative. Reveal only the current wave while input is locked.
    host.dataset.busy='true'
    root.classList.add('busy')
    get('.hud > :last-child strong').textContent=String(r.turns)
    const stars=root.querySelector('.forecast span:last-child')
    if(stars)stars.innerHTML=gem(11)+ratingFor(r)
    const shownCount=get('.hud strong')
    if(outcome===true)view.draw(r.board,k==='mix')
    else await view.animate(pair,outcome,result,p,step=>{
      if(!outcome)return
      shown+=waveGain(level,outcome,step)
      shownCount.textContent=`${Math.min(level.amount,shown)} / ${level.amount}`
    })
    if(!outcome){
      view.draw(r.board)
      const apple=pair?.some(i=>r.board.tiles[i]===Apple)
      return resume(k?t.badTool:apple?'Сдвинь яблоко так, чтобы на его месте собралась тройка. Ход сохранён.':t.invalid)
    }
    if(result!=='active'){
      root.classList.remove('busy')
      finish(prize)
      return
    }
    if(teachRainbow){
      p.rainbowCard=true
      save()
      get('.tip').hidden=true
      get('.tip').insertAdjacentHTML('afterend',`<button class="tip lesson-card" data-do="learn-2">Радуга! Тап — самый частый цвет. Обмен — цвет соседа. Открыть урок</button>`)
    }
    resume(level.number===1?advice():outcome!==true&&outcome.phase?g.voices[r.board.field!.done]:
      combo?g.combo[['cross','sweep','blast','stripes','mines','prism'].indexOf(combo)]:
      outcome===true?(k==='extra'?t.extra:t.mix):outcome.shuffled?t.shuffle:
      outcome.steps.length>1?`${t.chain} ×${outcome.steps.length} · +${outcome.points} ${t.points}`:advice())
  }
  bar.onclick=event=>{
    if (busy) return
    if((event.target as Element).closest('[data-summon]')){
      if(summon(p,r,Date.now())){
        clear();selected=-1;armed=false;save();cue('tool')
        view.draw(r.board)
        resume(r.helper===7?'Кот принёс бомбу!':'Пёс нашёл ещё один ход!')
      }
      return
    }
    const key=(event.target as Element).closest('button')?.dataset.tool as Tool|undefined
    if (!key) return
    if (key==='hammer') {
      armed=!armed
      selected=-1
      clear()
      paint(armed?t.aimed:advice())
    } else void action(null,key)
  }
  let down:{x:number;y:number;i:number}|null=null
  host.addEventListener('touchstart',event=>event.preventDefault(),{passive:false})
  host.onpointerdown=e=>{
    if (busy || !e.isPrimary) return
    clear()
    get('.tip').hidden=false
    root.querySelector('.lesson-card')?.remove()
    const box=host.getBoundingClientRect()
    const x=e.clientX-box.left, y=e.clientY-box.top
    down={x:e.clientX,y:e.clientY,i:Math.floor(x*size/box.width)+size*Math.floor(y*size/box.height)}
    host.setPointerCapture(e.pointerId)
  }
  host.onpointercancel=()=>{ down=null;selected=-1;if(!busy&&!armed)hint() }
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
      clear()
      selected=i
      view.highlight([i])
      if(kind(r.board.tiles[i])===Rainbow&&!fixed(r.board.field,i)){
        timer=window.setTimeout(()=>{
          if(!busy&&selected===i&&!get('.match').inert&&!document.hidden)void action([i,i])
        },feel.tap)
      }else if(p.autoHint)timer=window.setTimeout(()=>{selected=-1;hint(true)},journey.timeHint)
    }
  }
  resume()
  return {
    close(){clear();root.onpointerdown=null;view.rest()},
    update(){view.reduced=reduced();view.draw(r.board);selected=-1;armed=false;resume()}
  }
}
