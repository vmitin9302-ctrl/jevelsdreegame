import { curriculum } from '../config/school'
import { toolNames } from '../content/ru'
import type { Save } from '../core/save'
import { graduation,training } from '../core/school'
import { button,gem } from './components'
import { cue } from './audio'

export function classes(p:Save){
  return `<div class="folio"><h2>Школа садовницы</h2><small>${p.school.length} из ${curriculum.length}. Первое выполнение каждого урока даёт заряд. Попытки бесплатны.</small>
   ${curriculum.map(({title},i)=>button('learn-'+i,(p.school.includes(i)?'✓ ':i+1+' · ')+title,i%2?'wood':'green')).join('')}</div>
   ${button('home','В долину')}`
}
export async function practice(root:HTMLElement,p:Save,i:number,save:()=>void){
  const {r,pair,tool,act}=training(i)
  const {title,hint}=curriculum[i]
  const instructions=tool?'Нажми инструмент.':'Коснись двух светящихся камней.'
  root.querySelector('.training')!.innerHTML=`<h3>${title}</h3><p>${hint}</p>
    <div class="board"><div id="field"></div></div>
    <div id="exercise"><small>${instructions}</small>${tool?button('practice',toolNames[tool]):''}</div>
    ${button('school','К урокам','wood')}`
  const host=root.querySelector<HTMLElement>('#field')!
  const footer=root.querySelector<HTMLElement>('#exercise')!
  const view=await (await import('../game/view')).mount(host,document.documentElement.classList.contains('calm'))
  root.onpointerdown=e=>{if(!host.contains(e.target as Node)&&root.classList.contains('busy'))view.fast()}
  const targets=tool?[27]:pair
  view.draw(r.board)
  view.highlight(targets)
  host.dataset.busy='false'
  let selected=-1,armed=false,done=false
  async function pass(){
    if(done)return
    done=true
    root.classList.add('busy')
    const out=act()
    if(out===true)view.draw(r.board,true)
    else await view.animate(tool?null:pair,out,'active',p)
    const combo=out&&out!==true&&out.steps[0]?.combo
    if(view.reduced&&combo)root.querySelector('.training>p')!.textContent=({
      prism:'Двойная радуга · поле очищено',stripes:'Камни одного цвета превратились в стрелки и очистили линии.',
      mines:'Камни одного цвета стали бомбами и взорвались.',cross:'Очищены ряд и столбец.',
      sweep:'Очищены три ряда и три столбца.',blast:'Две бомбы расчистили квадрат 5 × 5.'
    })[combo]
    const k=out&&graduation(p,i)
    if(k)save()
    cue('reward')
    footer.innerHTML=`<b>${k?'Получено · '+toolNames[k]+gem(11):'Получилось!'}</b>
      <div class="pair">${button('learn-'+i,'Повторить','wood')+button('learn-'+((i+1)%curriculum.length),'Дальше')}</div>`
    root.classList.remove('busy')
  }
  footer.querySelector('button')?.addEventListener('click',()=>{
    armed=true
    if(tool!=='hammer')void pass()
    else footer.querySelector('small')!.textContent='Теперь нажми отмеченный камень.'
  })
  host.onpointerdown=e=>{
    if(done)return
    const box=host.getBoundingClientRect()
    const at=Math.floor((e.clientX-box.x)*8/box.width)+8*Math.floor((e.clientY-box.y)*8/box.height)
    if(!targets.includes(at)||tool&&!armed){
      cue('bad')
      selected=-1
      view.highlight(targets)
      footer.querySelector('small')!.textContent=instructions
    }else if(tool||selected!==-1&&selected!==at)void pass()
    else{selected=at;view.highlight(targets.filter(t=>t!==at))}
  }
  return {close:()=>{root.onpointerdown=null;view.rest()},update:()=>{view.reduced=document.documentElement.classList.contains('calm')}}
}
