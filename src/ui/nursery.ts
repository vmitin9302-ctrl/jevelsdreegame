import {species,animalRules as a} from '../config/breeds'
import {bonding} from '../config/friendship'
import {nursery as c} from '../config/nursery'
import {ru} from '../content/ru'
import {headcount,places,tricks} from '../core/nursery'
import {hearts} from '../core/pets'
import {traits} from '../config/breeds'
import type {Save} from '../core/save'
import {frame,go,petArt,portrait,product,time} from './farmArt'
import {gem} from './components'

export function nursery(p:Save,i:number,now:number){
  const f=p.kennel.families[i],s=species[i]
  const cmd=(a:string,b:string,locked=false)=>go(a+'-'+i,b,locked,'green')
  const child=f.rare?frame('wonders',12+c.rare.indexOf(i)):portrait(s.first+f.child)
  const grown=now>=f.grown
  const family=f.partner<0?cmd('invite','Пригласить пару '+gem(10)+c.invite,places(p,i)<2||p.coins<c.invite):
    `<p>${portrait(s.first+f.partner)}${ru.breed[s.first+f.partner]} · дружба ${Math.min(5,1+Math.floor(f.affection/bonding.perHeart))}/5</p>
    ${cmd('bond','Поиграть с парой')}
    ${!f.arrival?cmd('pair','Ждать детёныша '+product(s.food),places(p,i)<3):
      now<f.arrival?'<p>До рождения · '+time(f.arrival-now)+'</p>':
      `<p>${child} ${f.rare?c.names[c.rare.indexOf(i)]:ru.breed[s.first+f.child]} · ${ru.trait[traits[f.trait]]}</p>
      ${grown?cmd('grow','Оставить вместо пары'):'До взросления · '+time(f.grown-now)}`}`
  return `${petArt(p,i)}<p>Мест ${headcount(p,i)}/${places(p,i)} · ${ru.building[s.site]}. Дружба питомца ${hearts(p.land.pets[i])}/5.</p>
    <small>Нужна постройка III, дружба обоих от трёх сердец и любимый корм. Рождение через 10 минут, взросление через 30.</small>
    ${family}${cmd('family','Обновить')}
    <h3>Трюки</h3><small>Играй или расчёсывай питомца · ${f.lessons} занятий</small>
    ${c.tricks.map((t,k)=>go('learntrick-'+i+'-'+(k+1),t+(f.trick===k+1?' ✓':'')+' · '+c.training[k],tricks(p,i)<=k)).join('')}
    ${cmd('walk',f.walk?now<f.walk?'В пути · '+time(f.walk-now):'Встретить питомца':'Прогулка · 2 мин',f.walk>now)}
    ${[a.cat,a.dog].includes(i)?cmd('guide',(p.kennel.helper===i?'Отключить':'Взять в матч')+(i===a.cat?' · Бомба':' · +1 ход'))+'<small>Один раз в матче. Заряд за кормление или через 15 минут. Кота лучше позвать перед последним ходом.</small>':''}
    ${go('pet-'+i,'К питомцу')}`
}
export const rareAlbum=(p:Save)=>c.rare.map((i,n)=>p.kennel.families[i].found?frame('wonders',12+n)+c.names[n]:'').join(' ')
