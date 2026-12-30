import { crops,gather,sowEmpty } from '../core/harvest'
import { meadow,playTogether } from './meadow'
import { greetWalkers } from './touchPet'
import { planting,sendToBarn } from './garden'
import './garden.css'
import { animateActors } from './actors'
import { constructionScene } from './village'
import { nursery as careConfig } from '../config/nursery'
import { register,tend } from '../core/nursery'
import { nursery } from './nursery'
import { arrange,season,specialize,syncOrders } from '../core/seasons'
import { landscaper,ornaments } from './seasons'
import { forge } from '../core/market'
import { journalEntry } from './statistics'
import { effects, plots, rules, zones } from '../config/farm'
import { species } from '../config/breeds'
import { tools } from '../config/economy'
import { ru as t,toolNames } from '../content/ru'
import { changeWork, comfort, construct, hasFarm, hasPet, openZone, redesign, settle, unlocks } from '../core/farm'
import { safeName } from '../core/homestead'
import { care, dress, feed, greet, milk, show, switchBreed, visit } from '../core/pets'
import { craft, deliver, pick, plant, sell } from '../core/products'
import type { Save } from '../core/save'
import { cue, petVoice } from './audio'
import { farm, regions, detail, designs, summary } from './farm'
import { button,gem,spirit } from './components'
import { frame, go, time, timer } from './farmArt'
import * as panes from './barn'
import './yard.css'
import './stroll.css'

type Page={ name:string; i:number; j:number }
type Screen=(html:string,css:string,motion?:'idle'|'build'|'harvest')=>void
const parse=(key:string):Page=>{
  const [name,i,j]=key.split('-')
  return {name,i:+i||0,j:+j||0}
}
export function progress(p:Save,now:number,completed?:number[]) {
  const gifts=settle(p,now)
  completed?.push(...gifts.map(g=>g.site))
  for(const gift of gifts)journalEntry('complete',p.level,gift.site)
  const {areas,looks}=unlocks(p)
  const visitor=visit(p,now)
  if(gifts.length>1){
    const rewards=gifts.flatMap(g=>g.tool?[toolNames[g.tool]+' +1']:[])
    const coins=gifts.reduce((sum,g)=>sum+g.coins,0)
    const well=gifts.some(g=>g.site===1)?'Колодец +'+effects.turns[p.farm[1]-1]:''
    return ['Готово · '+gifts.length,well,coins&&'+'+coins+' монет',...rewards].filter(Boolean).join(' · ')
  }
  if(gifts.length)return gifts.map(({site,coins,tool})=>{
    const rank=p.farm[site]
    const well=site===1?'Колодец готов · +'+effects.turns[rank-1]+(rank===1?' ход':' хода'):''
    const label=well||(!completed&&constructionScene(site))||t.building[site]+' · '+rank
    return label+(tool?' · +'+coins+' монет · '+toolNames[tool]+' +1':'')
  }).join(' · ')
  if(areas.length) return t.opening+' '+t.zone[areas[0]]
  if(looks.length) return t.newDesign
  return visitor?t.event:''
}
export function yard(root:HTMLElement,p:Save,save:()=>void,screen:Screen) {
  let current='map',timeout=0,next=Infinity,returnToBeds=false
  let undo:number[]|undefined
  function render(key:string,notice='',motion='idle') {
    const now=Date.now(),s=p.land
    const {name,i,j}=parse(key)
    const scroll=root.querySelector('.folio')?.scrollTop??0
    const previous=parse(current)
    if(name!=='decorate')undo=undefined
    current=key
    const completed:number[]=[]
    const message=progress(p,now,completed)
    if(register(p,now)||syncOrders(p))save()
    const beds=name==='beds'
    const changes=beds?crops(p,now).map(row=>row.next):s.beds.map(b=>b&&b.end>now?b.end:Infinity)
    next=Math.min(...changes,...s.pets.map(pet=>pet.end>now?pet.end:Infinity))
    if(message) { save();cue('reward') }
    if(!hasFarm(p)&&!(i===0&&name==='plot'&&p.level>rules.lessonWin)) current='locked'
    if(current===key&&name==='park'&&hasPet(p,i)){
      clearTimeout(timeout)
      screen(meadow(p,i),'farm meadow')
      playTogether(root,p,i,save)
      return
    }
    if(current===key&&(beds||name==='sow'||name==='sowall')){
      const panel=root.querySelector<HTMLElement>('.garden-page .folio')
      const html=planting(p,now,name,i)
      const toast=notice||message
      if(panel){
        const active=(document.activeElement as HTMLElement)?.dataset.do
        panel.innerHTML=html
        panel.scrollTop=previous.name===name?scroll:0
        if(active)panel.querySelector<HTMLElement>('[data-do="'+active+'"]')?.focus({preventScroll:true})
        root.querySelector('.farm>.toast')?.remove()
      }else{
        screen(`<div class="overlay sheet garden-page"><div class="companions" aria-hidden="true">${frame('wonders',8)}${frame('wonders',14)}${spirit}</div><div class="folio">${html}</div></div>`,'farm')
      }
      if(toast)root.querySelector('.farm')!.insertAdjacentHTML('beforeend',`<div class="toast garden-note" role="status">${toast}</div>`)
      tick()
      return
    }
    const studio=root.querySelector('.studio')
    if(name==='decorate'&&current===key&&studio&&!message&&!notice){
      const active=(document.activeElement as HTMLElement)?.dataset.do
      root.querySelectorAll('.ornament').forEach(item=>item.remove())
      root.querySelector('.land')!.insertAdjacentHTML('afterbegin',ornaments(p,i))
      root.querySelector('header>b')!.textContent=t.cozy+' '+comfort(p)
      studio.outerHTML=landscaper(p,now,i,!!undo)
      if(active)root.querySelector<HTMLElement>('[data-do="'+active+'"]')?.focus({preventScroll:true})
      tick()
      return
    }
    const petPanel=root.querySelector<HTMLElement>('.sheet .pet-state')
    if(name==='pet'&&current===key&&previous.name===name&&previous.i===i&&petPanel){
      const active=(document.activeElement as HTMLElement)?.dataset.do
      const update=petPanel.cloneNode(false) as HTMLElement
      update.innerHTML=panes.friend(p,i,now,motion)
      petPanel.replaceWith(update)
      animateActors(update,'idle')
      if(active)update.querySelector<HTMLElement>('[data-do="'+active+'"]')?.focus({preventScroll:true})
      root.querySelector('.folio')!.scrollTop=scroll
      const toast=notice||message
      root.querySelector('.farm > .toast,.pet-notice')?.remove()
      if(toast)root.querySelector('.farm')!.insertAdjacentHTML('beforeend',`<div class="toast pet-notice" role="status">${toast}</div>`)
      tick()
      return
    }
    const views:Record<string,()=>[string,string]>={
      family:()=>['Питомник',nursery(p,i,now)],
      regions:()=>[t.plots,regions(p)],plot:()=>[t.building[i],detail(p,i,now)],
      summary:()=>[t.cozy,summary(p)],design:()=>[t.design,designs(p,i,j)],
      recipes:()=>[t.craft,panes.kitchen(p)],storage:()=>[t.barn,panes.storage(p,now)],
      orders:()=>[t.orders,panes.ordersPanel(p)],animals:()=>[t.pets,panes.stable(p,now)],
      pet:()=>[t.pet[i],'<div class="pet-state">'+panes.friend(p,i,now,motion)+'</div>'],closet:()=>[t.hat,panes.closet(p,i)],
      breed:()=>[t.choice,panes.family(p,i)],book:()=>[t.album,panes.book(p)],
      fair:()=>[t.feast,panes.exhibit(p,now)],visit:()=>[t.event,panes.visitor(p)],
      locked:()=>{
        const w=s.work.find(item=>item.site===0)
        const lesson=w?timer(w.end,w.start,now)+'<p>'+t.workHint+'</p>':
          p.farm[0]?'<p>'+t.houseDone+'</p>':
          p.level>rules.lessonWin?go('plot-0',t.first):''
        return [w?t.faster+' · '+t.building[0]:t.farm,lesson+'<p>'+t.farmLock+'</p>'+(w||p.farm[0]?button('prepare',t.play+' · '+p.level):'')]
      }
    }
    let overlay=''
    const view=views[parse(current).name]
    if(view) {
      const [title,html]=view()
      const close=returnToBeds&&name==='storage'?go('backbeds','К грядкам'):go('map',t.close)
      overlay=`<div class="overlay sheet"><div class="folio"><h2>${title}</h2>${html}</div>${hasFarm(p)?close:button('home',t.home)}</div>`
    }
    const edit=name==='decorate'&&current===key?{slot:i,undo:!!undo}:undefined
    screen(farm(p,now,notice||message,completed,!!overlay,edit)+overlay,'farm',motion==='harvest'?'harvest':notice||message?'build':'idle')
    if(current==='map')greetWalkers(root,p,save)
    if(previous.name===name&&previous.i===i) root.querySelector('.folio')?.scrollTo(0,scroll)
    if(overlay) root.querySelectorAll<HTMLElement>('.farm > :not(.sheet,.toast)').forEach(el=>{el.inert=true})
    if(!openZone(p,s.zone)&&!s.work.length&&s.zone!==0) s.zone=0
    tick()
  }
  function tick() {
    clearTimeout(timeout)
    if(!root.querySelector('.farm')) return
    const now=Date.now()
    let expired=now>=next||p.land.work.some(w=>w.end<=now)
    root.querySelectorAll<HTMLElement>('[data-until]').forEach(el=>{
      el.textContent=time(Number(el.dataset.until)-now)
    })
    root.querySelectorAll<HTMLElement>('.timer').forEach(el=>{
      if(el.closest('[inert]'))return
      const end=Number(el.dataset.end),start=Number(el.dataset.since),ms=end-now
      el.style.setProperty('--angle',360*Math.min(1,1-ms/(end-start))+'deg')
      el.querySelector('b')!.textContent=time(ms)
      if(ms<=0) expired=true
    })
    if(expired&&document.activeElement?.id!=='nickname') {
      if(current!=='beds'||crops(p,now).some(c=>c.amount&&c.bed&&c.bed.end<=now&&c.bed.end>=next))cue('timer')
      render(current,now>=next&&current!=='beds'?t.done:undefined)
      return
    }
    timeout=window.setTimeout(tick,rules.ms)
  }
  return (route:string)=>{
    const {name,i,j}=parse(route),now=Date.now(),s=p.land
    const cash=p.coins,stock=s.supply.slice(),kit={...p.inventory},turn=s.turn
    const receipt=()=>{
      const products=s.supply.flatMap((v,k)=>v===stock[k]?[]:[t.product[k]+(v>stock[k]?' ×':' −')+Math.abs(v-stock[k])])
      const changes=tools.flatMap(k=>p.inventory[k]===kit[k]?[]:[toolNames[k]+' +'+(p.inventory[k]-kit[k])])
      const money=p.coins===cash?'':(p.coins>cash?'+':'−')+Math.abs(p.coins-cash)+gem(10)
      const bonus=turn<s.turn?'+'+s.turn+' ход':''
      const label=({sell:'Продано',pick:'Собрано',pickall:'Собрано',resow:'Собрано и посажено',take:'Собрано',takeall:'Собрано',feed:'Кормление',
        feedall:'Кормление',make:'Готово',forge:'Готово',give:'Заказ сдан',charge:'Заказ сдан',want:'Угощение',replace:'Заказ заменён'} as Record<string,string>)[name]
      if(name==='plant'||name==='season'){
        const b=s.beds[i]!
        return `Посажено · ${t.product[b.crop]} · ${time(b.delay)}`
      }
      if(!label)return t.got
      const many=name==='pickall'||name==='resow'?'В амбар +'+s.supply.reduce((sum,v,k)=>sum+v-stock[k],0):'Видов продуктов · '+products.length
      const goods=name==='give'||name==='charge'?'':products.length>2?many:products.join(' · ')
      return [label,goods,money,...changes,bonus].filter(Boolean).join(' · ')
    }
    const result=(ok:boolean,page:string,fail=t.enough,gesture='joy',success?:string)=>{
      if(ok){
        if(name==='build')journalEntry('build',p.level,i)
        if(name==='give'||name==='charge')journalEntry('order',p.level,i)
        if(cash>p.coins)journalEntry('farm.purchase',p.level,cash-p.coins)
        save()
        cue(gesture==='harvest'?'reward':name==='give'?'order':'build')
      }
      else cue('bad')
      render(page,ok?success??receipt():fail,ok?gesture:'idle')
    }
    const pet='pet-'+i
    if(name!=='sell')returnToBeds=name==='barnspace'
    switch(name) {
      case 'invite':case 'bond':case 'pair':case 'grow':case 'learntrick':case 'walk':case 'guide':{
        const ok=tend(p,i,name,j,now)
        const prize=name==='walk'&&!p.kennel.families[i].walk?(p.coins>cash?'Подарок · +'+(p.coins-cash):'В долине гость!'):careConfig.voices[(j+i)%3]
        return result(ok,'family-'+i,'Нужны дружба, корм и свободное место','joy',prize)
      }
      case 'spot':return render('decorate-'+i)
      case 'place':case 'remove':{
        const before=p.garden.layout.slice()
        if(!arrange(p,i,name==='remove'?-1:j,now))return render(current,t.locked)
        if(before.every((id,k)=>id===p.garden.layout[k]))return
        undo=before
        save()
        cue('build')
        return render('decorate-'+i)
      }
      case 'undo':
        if(!undo)return
        p.garden.layout=undo
        undo=undefined
        save()
        cue('build')
        return render(current)
      case 'spec':return result(specialize(p,i,j),'plot-'+i)
      case 'barnspace':return render('storage')
      case 'backbeds':return render('beds')
      case 'plantall':case 'seasonall':{
        const bonus=name==='seasonall'
        const crop=bonus?season(now).crop:j
        const n=sowEmpty(p,crop,now,bonus)
        return result(!!n,'beds',t.locked,'build',`Посажено · ${t.product[crop]} · грядок ${n}`)
      }
      case 'season':return result(plant(p,i,season(now).crop,now,true),'beds')
      case 'zone':
        if(!openZone(p,i)) return render('regions',t.need+' '+zones[i][0]+' '+t.stars+' · '+zones[i][1]+' '+t.level)
        s.zone=i
        save()
        return render('map')
      case 'build':return result(construct(p,i,now),'map',t.locked,'build',
        'Строим · '+t.building[i]+' · '+(cash>p.coins?'−'+(cash-p.coins)+' монет':t.free))
      case 'rush':case 'cancel':return result(changeWork(p,i,now,name==='rush'),'map',t.locked,'build','')
      case 'apply':return result(redesign(p,i,j),'map')
      case 'plant':return result(plant(p,i,j,now),'beds')
      case 'pick':case 'pickall':case 'resow':{
        const before=s.beds.slice()
        const ok=name==='pick'?pick(p,i,now):!!gather(p,now,name==='resow')
        if(ok)sendToBarn(root,before,p)
        return result(ok,'beds',t.full,'harvest')
      }
      case 'forge':return result(forge(p,i),'recipes')
      case 'make':return result(craft(p,i),'recipes')
      case 'sell':return result(sell(p,i,now),'storage')
      case 'charge':case 'give':case 'replace':return result(deliver(p,i,name==='replace',name==='charge'),'orders',t.enough,'joy')
      case 'feedall':case 'takeall':{
        const action=name==='feedall'?feed:milk
        return result(species.map((_,k)=>action(p,k,now)).some(Boolean),'animals',name==='feedall'?t.noFood:t.already,'harvest')
      }
      case 'petting':case 'clean':case 'fun':case 'want':{
        const kind=({petting:'pet',clean:'brush',fun:'play',want:'request'} as const)[name]
        petVoice(i)
        return result(care(p,i,kind,now),pet,t.noFood,kind==='request'?'joy':kind,kind==='request'?undefined:'')
      }
      case 'feed':return result(feed(p,i,now),pet,t.noFood,'eat')
      case 'take':return result(milk(p,i,now),pet,t.full,'harvest')
      case 'breedset':return result(switchBreed(p,i,j),pet)
      case 'wear':return result(dress(p,i,j),'closet-'+i)
      case 'rename':s.pets[i].name=safeName(root.querySelector<HTMLInputElement>('#nickname')!.value)
        return result(true,pet)
      case 'greet':return result(greet(p),'map')
      case 'show':{
        const prize=show(p,i,now)
        return result(!!prize,pet,t.fairWait,'joy',t.feast+' +'+prize+' · '+t.accessory.at(-1))
      }
      case 'plot':
        if(!openZone(p,plots[i].zone)&&!p.farm[i]&&i!==0)return render('regions')
        break
      case 'pet':petVoice(i)
    }
    render(route)
  }
}
