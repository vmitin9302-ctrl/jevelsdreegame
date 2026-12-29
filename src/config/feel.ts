// Milliseconds except for factors, cell fractions and sound gains.
export const feel={
  exchange:115,reject:220,enter:230,stagger:22,hint:460,tap:460,
  anticipate:105,pop:150,fall:218,bounce:.085,delay:24,spread:108,scale:1.18,
  stop:56,slow:.42,slowTime:315,zoom:[1,1.035,1.055],shake:[0,.004,.01],
  haptics:[9,18,32],pitch:.065,gain:.06,maxLift:5,
  comboLimit:2400,chainLimit:1450,acceleration:1.48,fast:2,
  streak:345,fan:185,convert:255,echo:45,flash:165,
  sparkle:1.52,particles:4,peak:80,low:24,
  score:510,banner:760,win:660,loss:360,fade:68,breath:1440,orbit:2550,
  autoFrame:23,autoSample:14
} as const
export const qualityNames={auto:'авто',high:'высокое',low:'низкое'}
export type Quality=keyof typeof qualityNames
export const cheers={
  cross:'Звёздный крест!',sweep:'Сияющий залп!',blast:'Двойной взрыв!',
  stripes:'Радуга линий!',mines:'Цветной салют!',prism:'Двойная радуга!'
}
