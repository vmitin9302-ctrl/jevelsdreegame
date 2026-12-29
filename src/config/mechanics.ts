export const mechanics=['portal','spring','belt','lift','dual'] as const
export type Mechanic=typeof mechanics[number]
export const paths={ portal:[11,46], spring:[51,27], belt:[24,31], lift:[8,16], dual:[] }
export const liftEvery=3
export const mechanicsWeight=2
export const dualQuota=8
