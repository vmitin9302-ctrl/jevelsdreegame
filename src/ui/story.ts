import { finale,starStep } from '../config/story'
import { stars,type Save } from '../core/save'
import { button,gem,panel } from './components'

export function finalScene(replay:boolean) {
  const scene=panel(`<h2>Ручей вернулся!</h2><img class="spring" src="./assets/art/spring.webp" alt="Вода бежит от родника к мельнице">
    <p>Мира убрала последний камень. У старой мельницы повернулось колесо, а Искра впервые увидела в воде своё отражение.</p>
    <h3>Хранительница долины</h3><p>Поляны бесконечны. Собирай короны, звёзды и редкие породы.</p>
    ${replay?button('manual','В энциклопедию'):button('prepare','Следующая поляна')+button('home','В долину','wood')}`)
  return replay?`<div class="overlay">${scene}</div>`:scene
}
export function brook(p:Save,cleared:number,onlyNew=false){
  const planted=p.land.harvests>0||p.land.beds.some(Boolean)
  const pages=[
    {at:1,alt:'Капля на яблоневом листе над сухим руслом',line:'Искра нашла первую каплю под яблоней. След ведёт к старому мосту!'},
    {at:5,alt:'Лейка и рыхлая земля у моста',line:planted?'Мира принесла лейку к твоим грядкам у моста.':
      'Мира приготовила грядки у моста. Загляни на ферму и посади первое зерно.'},
    {at:10,alt:'Голубая стрекоза на цветущем берегу',line:'У моста расцвели ромашки. На берег вернулась первая стрекоза!'}
  ]
  const chapter=pages.filter(item=>cleared>=item.at).length-1
  if(chapter<0||p.story.restored)return ''
  const {at,alt,line}=pages[chapter]
  if(onlyNew&&at!==cleared)return ''
  return `<figure class="brook" data-page="${at}"><div role="img" aria-label="${alt}" style="background-position:50% ${chapter*50}%"></div><figcaption>${line}</figcaption></figure>`
}
export function journal(p:Save){
  const total=stars(p)
  return `<div class="overlay sheet diary"><div class="folio">
    <h2>Дневник Миры</h2><h3>${p.story.restored?'Хранительница долины':'Садовница'}</h3>
    <p>${p.story.restored?'Источник восстановлен. Впереди бесконечные поляны.':'Верни воду в ручей · '+(p.level-1)+' из '+finale}</p>
    ${brook(p,p.level-1)}
    ${button('school','Школа садовницы','wood')}
    ${button('calendar','Вызовы дня и недели','plum')}
    ${button('market','Звёздный путь и лавка')}
    ${button('album','Книга долины','wood')}
    ${button('village','Соседи и праздники','plum')}
    <h3>Мастерство · ${p.story.crowns.length}</h3><p>Заработай три звезды, затем пройди эту поляну снова без инструментов, облегчения, питомца и докупки ходов.</p>
    <p>${gem(11)} ${total} · До следующего рубежа ${starStep-total%starStep}</p>
    ${button('levels','Карта полян','wood')}${button('manual','Энциклопедия','wood')}
    </div>${button('resume','Закрыть')}</div>`
}
