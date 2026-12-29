import { curriculum } from './school'
import { finale } from './story'
import { breedIds } from './breeds'
import { nursery } from './nursery'
import { keySites } from './buildings'
import { plots } from './farm'
export const goals=[
  ['combo',100,'Мастер сочетаний'],['allBreeds',breedIds.length+nursery.rare.length,'Знаток пород'],
  ['designs',plots.length*2+keySites.length,'Архитектор'],['wins',finale,'Сердце долины'],
  ['orders',50,'Местная ярмарка'],['school',curriculum.length,'Выпускница']
] as const
export const errands=[['wins',12,'Победы'],['feed',14,'Кормления'],['combo',6,'Комбинации']] as const
