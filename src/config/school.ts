import { tools,type Tool } from './economy'
import { obstacles } from './obstacles'
import { traps } from './traps'
import { guide,toolNames } from '../content/ru'

type Card={id:string;title:string;hint:string;tool?:Tool}
const pairs=['Линия + Линия','Линия + Бомба','Бомба + Бомба','Радуга + Линия','Радуга + Бомба','Радуга + Радуга']
const effects=['Включи крест.','Запусти три ряда и три столбца.','Взорви квадрат 5 × 5.',
  'Преврати весь цвет Линии в лучи. Ряды и столбцы чередуются.','Преврати весь цвет Бомбы в заряды. Они взорвутся по очереди.','Очисти всё поле.']
export const comboPairs=[[10,22],[11,32],[32,33],[40,12],[40,32],[40,41]]
export const curriculum:Card[]=[
  {id:'line',title:'Линия',hint:'Составь ряд из четырёх.'},
  {id:'bomb',title:'Бомба',hint:'Собери камни буквой Т.'},
  {id:'rainbow',title:'Радуга',hint:'Собери пять в ряд. Тап по Радуге берёт самый частый цвет, обмен — цвет соседа.'},
  ...pairs.map((title,i)=>({id:'pair'+i,title,hint:effects[i]})),
  ...tools.map(tool=>({id:tool,title:toolNames[tool],hint:tool==='hammer'?'Выбери молот и коснись отмеченного камня.':'Испытай инструмент. Заряд учебный.',tool})),
  ...[...obstacles,...traps].map(id=>({id,title:guide.entries[id][0],hint:guide.entries[id][1]})),
  ...(['chain','mud','web'] as const).map(k=>({id:'elite'+k,title:'Элита · '+guide.entries[k][0],hint:'Попади лучом по короне и сними два слоя.'}))
]
