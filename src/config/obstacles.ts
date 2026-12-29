export const obstacles=['grass','ice','chain','web','rock','mud','fog','seal','nest','hedge'] as const
export type Obstacle=typeof obstacles[number]
export const sources=['hit','near','line','bomb','rainbow','hammer','mix','special','delivery'] as const
export type Source=typeof sources[number]
export type Barrier={kind:Obstacle; hp:number; elite?:boolean}
type Rule={layers:number;fixed:boolean;hidden:boolean;damage:Record<Source,number>;weight:number}
function rule(layers:number,weight:number,fixed:boolean,hidden:boolean,keys:Source[]):Rule {
  const damage=Object.fromEntries(sources.map(k=>[k,Number(keys.includes(k))])) as Record<Source,number>
  return {layers,weight,fixed,hidden,damage}
}
const blast:Source[]=['line','bomb','rainbow','hammer']
export const matrix:Record<Obstacle,Rule>={
  grass:rule(2,2,true,true,['near',...blast]),
  ice:rule(1,1,false,false,['hit',...blast]),
  chain:rule(1,2,true,false,['hit',...blast]),
  web:rule(1,2,true,true,['near',...blast]),
  rock:rule(1,3,true,true,blast),
  mud:rule(2,2,false,false,['hit',...blast]),
  fog:rule(1,1,false,false,['near',...blast]),
  seal:rule(2,3,true,true,['special']),
  nest:rule(1,1,false,false,['delivery']),
  hedge:rule(1,2,true,true,['near',...blast])
}
export const interactions={grassThird:120,webDouble:80,sealTriple:130,treasure:5}
