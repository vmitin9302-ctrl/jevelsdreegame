import type { Goal } from '../config/levels'
import type { Tool } from '../config/economy'

export const title = 'Jevels Dree · Яблоневый ручей'
export const toolNames = { hammer:'Молот', mix:'Перетасовка', extra:'Запас ходов' }
export const goalNames:Record<Goal,string> = {
  gem:'Собери самоцветы', ice:'Расколи слои льда', apple:'Опусти яблоки', score:'Набери очки'
}
export function toolDescription(k:Tool,n:number) {
  if (k==='extra') return `Добавляет ходов: ${n}`
  if (k==='mix') return `Перемешиваний за заряд: ${n}`
  return `Камней за удар: ${n}`
}
