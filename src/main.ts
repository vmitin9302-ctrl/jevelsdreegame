import type { Tool } from './config/economy'
import { journey } from './config/progress'
import { eventNumber,openEvent,closeEvent,rollover,type EventKey } from './core/challenge'
import { calendarPanel,shareScore } from './ui/challenge'
import { classes, practice } from './ui/school'
import { awardGoal } from './core/collection'
import { helpNeighbour,celebrate } from './core/village'
import { village } from './ui/village'
import { album } from './ui/album'
import { market } from './ui/market'
import { trade } from './core/market'
import { unveil } from './core/story'
import { finalScene, journal } from './ui/story'
import './ui/story.css'
import { title, privacy, words as t } from './content/ru'
import { importCode } from './core/archive'
import { requestLevel } from './ui/generator'
import { button,panel } from './ui/components'
import type { Level } from './core/levels'
import { begin, revive, selectable } from './core/round'
import { initial, upgrade, type Save } from './core/save'
import { claim, refresh } from './core/tasks'
import { animateActors } from './ui/actors'
import { cue, prepareAudio, setAudio } from './ui/audio'
import { reference } from './ui/guide'
import { chapter, chapters, intro, menu, outcome, ready, workshop } from './ui/journey'
import { match, type Prize } from './ui/match'
import { offline } from './ui/offline'
import { confirmAction, fps, options, transfer } from './ui/options'
import { rewardsPanel } from './ui/rewards'
import {vault} from './ui/storage'
import {consent,exportLog,journalEntry} from './ui/statistics'
import {permission,support} from './ui/support'
import { yard, progress } from './ui/yard'
import './ui/style.css'
import './ui/journey.css'
import './ui/orchard.css'
import './ui/feedback.css'

document.title=title
const root=document.querySelector<HTMLElement>('#app')!
const store=vault(root), {p,save}=store, sw=offline(root)
const preference=matchMedia('(prefers-reduced-motion: reduce)')
let contest:EventKey|undefined
let level:Level,kit:Tool[]=[],easy=false,fresh=false
let game:Awaited<ReturnType<typeof match>>|undefined
let imported:Save|null=null
let cancelLevel:(()=>void)|undefined
function motion() {
  document.documentElement.classList.toggle('calm',p.reduced||preference.matches)
  document.documentElement.classList.toggle('light-fx',p.quality==='low')
  if(!root.classList.contains('busy'))game?.update()
}
preference.addEventListener('change',motion)
function screen(body:string,type='',clip:Parameters<typeof animateActors>[1]='idle') {
  cancelLevel?.()
  cancelLevel=undefined
  game?.close()
  game=undefined
  root.className=''
  root.innerHTML=`<div class="screen ${type}">${body}</div>`
  animateActors(root,clip)
  setAudio(p,type==='farm'?'farm':'menu')
  showWarning()
  sw.announce()
}
function showWarning(){
  if(store.warning())root.insertAdjacentHTML('beforeend',`<small role="status" class="warning">${store.warning()}</small>`)
}
function overlay(html='') {
  root.querySelector(':scope > .overlay')?.remove()
  root.querySelector<HTMLElement>('.screen')!.inert=!!html
  if(html)root.insertAdjacentHTML('beforeend',html)
  else sw.announce()
}
function home() {
  contest=undefined
  const report=progress(p,Date.now())
  if(refresh(p,Date.now())||report)save()
  screen(menu(p,report),'home','hello')
}
function showReady() { screen(ready(p,level,kit,easy,fresh),'dialog briefing') }
function prepare(n=p.level,trial=false) {
  if(progress(p,Date.now()))save()
  screen(panel(`<h2>${t.zone} ${n}</h2><p role="status">${t.planning}</p>${button('home',t.cancel,'wood')}`),'preparing')
  cancelLevel=requestLevel(n,trial,result=>{
    level=result
    fresh=!p.land.visited.includes(n)
    if(fresh&&level.design.lesson){p.land.visited.push(n);save()}
    kit=selectable(p)
    easy=false
    showReady()
  },()=>screen(panel(t.retryLine+button('home',t.exit))))
}
function finish(prize:Prize) {
  cue(prize?'won':'lost')
  const final=!!prize&&unveil(p)
  if(final)save()
  screen(outcome(p,level,prize,final),'dialog result',prize?'joy':'sad')
}
function raceMenu(){
  if(rollover(p,Date.now()))save()
  overlay(calendarPanel(p))
}
function endRace(abandon=false){
  const lane=p.events[contest!],r=lane.run!
  const text=closeEvent(p,contest!,Date.now(),abandon)
  save()
  cue(text.won?'won':'lost')
  contest=undefined
  screen(panel(`<h2>${text.message}</h2><p>${r.points} очков</p>${button('calendar','К вызовам')+button('home','В долину','wood')}`),'dialog result')
}
function launchRace(key:EventKey){
  const now=Date.now()
  rollover(p,now)
  const lane=p.events[key],n=eventNumber(key,lane)
  screen(panel('Готовим вызов…'+button('home','Отмена')),'preparing')
  cancelLevel=requestLevel(n,false,l=>{
    const r=openEvent(p,key,Date.now(),l)
    if(!r){home();raceMenu();return}
    save()
    contest=key
    void enter()
  },home)
}
async function enter() {
  const r=contest?p.events[contest].run!:p.round!
  level=r.level
  if(!r.turns)return finish(null)
  setAudio(p,'level')
  root.querySelector('.overlay')?.remove()
  try { game=await match(root,p,r,save,contest?()=>endRace():finish);showWarning() }
  catch(error) {
    console.error(error)
    home()
    root.insertAdjacentHTML('beforeend',`<small class="warning">${t.offlineTip}</small>`)
  }
}
function start() {
  game?.close()
  game=undefined
  if(p.round?.turns)journalEntry('restart',p.round.level.number)
  p.round=begin(level,p,kit,easy)
  p.land.turn=0
  save()
  journalEntry(level.design.quest==='trial'?'trial.start':'start',level.number)
  void enter()
}
function settings() {
  const scroll=root.querySelector('.folio')?.scrollTop??0
  overlay(options(p,!!game,sw.controls(),!!contest))
  root.querySelector('.folio')?.scrollTo(0,scroll)
  if(import.meta.env.DEV)fps(root.querySelector('#fps')!)
}
function awards() {
  const scroll=root.querySelector(':scope > .overlay .folio')?.scrollTop??0
  if(refresh(p,Date.now()))save()
  overlay(rewardsPanel(p))
  root.querySelector(':scope > .overlay .folio')?.scrollTo(0,scroll)
}
function welcome(i=0) {
  screen(intro(i),'intro')
  journalEntry(i?'intro.second':'intro.first',p.level)
  const scene=root.querySelector<HTMLElement>('.intro')!
  let x=0
  scene.onpointerdown=e=>{x=e.clientX}
  scene.onpointerup=e=>{
    if(x-e.clientX>55&&!i)welcome(1)
    else if(e.clientX-x>55&&i)welcome()
  }
}
function boot() {
  motion()
  if(!p.intro)welcome()
  else if(p.round)void enter()
  else home()
}
const openYard=yard(root,p,save,screen)
let boardPress=false
root.addEventListener('pointerdown',event=>{
  boardPress=!!(event.target as Element).closest('#field')
  prepareAudio(p)
},{capture:true})
root.addEventListener('keydown',()=>prepareAudio(p))
window.addEventListener('pageshow',()=>setAudio(p))
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){
    journalEntry('back',p.level)
    if(refresh(p,Date.now()))save()
  }
  setAudio(p)
})
root.onclick=async event=>{
  // A compatibility click can land on a new screen after the original field has been detached.
  if(boardPress&&event.detail>0)return
  const action=(event.target as Element).closest('button')?.dataset.do
  if(!action||root.classList.contains('busy'))return
  cue('tap')
  if(refresh(p,Date.now()))save()
  const [name,value]=action.split('-'),tool=value as Tool
  const notice=()=>root.querySelector<HTMLElement>('#notice')!
  const code=()=>root.querySelector<HTMLTextAreaElement>('#code')!
  switch(name) {
    case 'intro':welcome(+value);break
    case 'first':case 'skip':
      journalEntry(name==='skip'?'intro.skip':'intro.play',p.level)
      p.intro=true
      save()
      if(name==='first')prepare()
      else home()
      break
    case 'home':home();break
    case 'prepare':prepare();break
    case 'retry':prepare(level.number,level.design.quest==='trial');break
    case 'continue':await enter();break
    case 'revive':
      if(p.round&&revive(p,p.round)){
        journalEntry('purchase.revive',level.number,journey.revivePrice)
        save()
        await enter()
      }
      break
    case 'levels':case 'page':screen(chapters(p,name==='page'?+value:chapter(p.level)),'chapters');break
    case 'level':case 'trial':prepare(+value,name==='trial');break
    case 'shop':screen(workshop(p,!!root.querySelector('.farm')),'shop');break
    case 'farm':openYard('map');break
    case 'yard':openYard(action.slice(5));break
    case 'up':{
      const cash=p.coins
      if(upgrade(p,tool)){
        journalEntry(`purchase.${tool}`,p.level,cash-p.coins)
        cue('reward')
        save()
      }
      screen(workshop(p,!!root.querySelector('.shop [data-do=farm]')),'shop')
      break
    }
    case 'kit':
      kit=kit.includes(tool)?kit.filter(k=>k!==tool):[...kit,tool]
      showReady()
      break
    case 'easy':easy=!easy;showReady();break
    case 'start':
      if(p.round?.turns)overlay(confirmAction(t.incoming,'replace',t.restart))
      else start()
      break
    case 'restart':kit=p.round!.kit;easy=p.round!.easy;start();break
    case 'replace':start();break
    case 'settings':case 'leave':case 'pause':settings();break
    case 'manual':overlay(reference(!!game,p));break
    case 'school':screen(classes(p),'classes');break
    case 'learn':
      screen('','match training')
      root.classList.add('busy')
      try{game=await practice(root,p,+value,save)}
      catch{screen(classes(p),'classes')}
      root.classList.remove('busy')
      break
    case 'calendar':raceMenu();break
    case 'race':launchRace(value as EventKey);break
    case 'share':await shareScore(p,value as EventKey,root);break
    case 'retire':if(contest)endRace(true);break
    case 'market':case 'buy':case 'donate':case 'claimstar':case 'claimcrown':{
      const y=root.querySelector('.market .folio')?.scrollTop??0
      const cash=p.coins
      if(trade(p,name,+value,Date.now())){
        if(cash>p.coins)journalEntry('farm.purchase',p.level,cash-p.coins)
        save()
        cue('reward')
      }
      overlay(market(p,Date.now()))
      root.querySelector('.market .folio')?.scrollTo(0,y)
      break
    }
    case 'village':case 'request':case 'festival':{
      if(name==='request'?helpNeighbour(p,+value):name==='festival'&&celebrate(p,Date.now())){
        save()
        cue('reward')
      }
      overlay(village(p,Date.now()))
      break
    }
    case 'album':case 'badge':case 'weekgoal':{
      const list='.collection .folio'
      const pos=root.querySelector(list)?.scrollTop??0
      if(name!=='album'&&awardGoal(p,+value,name==='weekgoal')){cue('reward');save()}
      overlay(album(p))
      root.querySelector(list)?.scrollTo(0,pos)
      break
    }
    case 'book':overlay(journal(p));break
    case 'scene':overlay(finalScene(true));break
    case 'resume':overlay();break
    case 'quality':
      p.quality=p.quality==='auto'?'high':p.quality==='high'?'low':'auto'
      save()
      motion()
      settings()
      break
    case 'sound':case 'music':case 'vibration':case 'reduced':case 'shake':case 'autoHint':
      p[name]=!p[name]
      setAudio(p)
      save()
      motion()
      settings()
      break
    case 'awards':awards();break
    case 'gift':case 'daily':case 'award':
      if(claim(p,name,+value)){cue('reward');save()}
      awards()
      break
    case 'statistics':overlay(permission(!p.intro));break
    case 'agree':case 'withdraw':
      if(!consent(name==='agree',p.level)){notice().textContent=t.noStore;break}
      if(p.intro)settings()
      else{
        overlay()
        journalEntry(root.querySelector('[data-do="first"]')?'intro.second':'intro.first',p.level)
      }
      break
    case 'support':case 'supportcode':overlay(support(p,name==='supportcode'));break
    case 'export':case 'import':overlay(transfer(p,name==='import'));break
    case 'copy':
      code().select()
      try {await navigator.clipboard.writeText(code().value);notice().textContent=privacy.done}
      catch {document.execCommand('copy')}
      break
    case 'decode':
      imported=importCode(code().value)
      if(!imported)notice().textContent=t.invalidCode
      else overlay(confirmAction(t.overwrite,'accept',t.import))
      break
    case 'accept':
      if(imported){Object.assign(p,imported);imported=null;save();boot()}
      break
    case 'log':if(!exportLog())showWarning();break
    case 'reset':overlay(confirmAction(t.verify,'confirm',t.next));break
    case 'confirm':overlay(confirmAction(t.last,'erase',t.erase));break
    case 'erase':store.reset();Object.assign(p,initial());save();boot();break
    case 'download':sw.download();break
    case 'update':sw.apply();break
    case 'grant':
      if(import.meta.env.DEV){p.coins+=journey.debugGift;save();home()}
      break
    case 'jump':
      if(import.meta.env.DEV){
        const n=root.querySelector<HTMLInputElement>('#debug')!.valueAsNumber
        if(n>0&&Number.isSafeInteger(n)){p.level=n;save();prepare(n)}
      }
  }
}

root.querySelector('p')!.textContent=t.loading
const preload=(p.intro?['valley','friends','logo','buttons','icons','gems']:['arrival','valley','logo','buttons','panel']).map(name=>{
  const image=new Image()
  image.src=`./assets/art/${name}.webp`
  return image.decode()
})
void Promise.allSettled(preload).then(boot)
