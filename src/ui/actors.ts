import { cues, pose, type Clip } from '../core/rig/pose'
import petClips from '../content/petClips.json'
import clips from '../content/clips.json'
import skeleton from '../content/rig.json'
import { roaming } from './stroll'
import { gem, icon } from './components'

type Motion=keyof typeof clips
type Actor=keyof typeof skeleton.actors

function assemble(el:HTMLElement) {
  const name=el.dataset.actor as Actor
  const bones=skeleton.actors[name]
  if (!bones) return [{ name:'prop', node:el }]
  let parent=el
  return bones.map((bone,index)=>{
    const node=document.createElement('i')
    const {part,x,y,w,ox,oy}=bone
    node.className='bone '+bone.name
    node.style.cssText=`left:${x}%;top:${y}%;width:${w}%;transform-origin:${ox}% ${oy}%;
      background-position:${part%3*50}% ${Math.floor(part/3)*100}%;
      z-index:${'z' in bone?bone.z:0};scale:${'flip' in bone && bone.flip?'-1 1':'1'}`
    parent.append(node)
    if (!index) parent=node
    return { name:bone.name,node }
  })
}

function burst(root:HTMLElement,type:string) {
  for(let i=0;i<6;i++) {
    const particle = document.createElement('span')
    particle.className='pollen'
    particle.innerHTML=type==='spark'?gem(15):icon(11)
    root.append(particle)
    const angle=i*Math.PI/3
    particle.animate([{opacity:1,transform:'scale(.25)'},{opacity:0,
      transform:`translate(${Math.cos(angle)*19}cqw,${Math.sin(angle)*14}cqw) scale(1.25) rotate(80deg)`}],
      {duration:820,easing:'ease-out'}).onfinish=()=>particle.remove()
  }
}

export function animateActors(root:HTMLElement,motion:Motion) {
  const anchor=root.querySelector<HTMLElement>('.screen')??root
  anchor.dataset.motion=motion
  const bones=[...root.querySelectorAll<HTMLElement>('[data-actor]')].flatMap(assemble)
  const animals=[...root.querySelectorAll<HTMLElement>('[data-gesture]')].map(node=>({
    walk:node.parentElement?.hasAttribute('data-route')?roaming(node.parentElement,node):null,
    clip:petClips[node.dataset.gesture as keyof typeof petClips],face:node.querySelector<HTMLElement>('.face')!,
    torso:node.querySelector<HTMLElement>('.torso')!,speed:1+Number(node.dataset.pet)%5*0.09
  }))
  if (!bones.length && !animals.length) return
  const clip:Clip=clips[motion], idle:Clip=clips.idle
  const first=performance.now()
  let last=-1
  function tick(now:number) {
    if (!anchor.isConnected||document.documentElement.classList.contains('calm'))return
    const elapsed=now-first, time=elapsed%idle.duration
    if (last<clip.duration) for(const event of cues(clip,last,elapsed)) burst(anchor,event)
    for(const {name,node} of bones) {
      const active=elapsed<clip.duration && clip.tracks[name]
      const [x,y,angle]=pose(active || idle.tracks[name],active?elapsed:time)
      node.style.transform=`translate(${x}%,${y}%) rotate(${angle}deg)`
    }
    for (const pet of animals) {
      if(!pet.face.isConnected)continue
      pet.walk?.(Math.min(64,elapsed-last))
      const t=elapsed*pet.speed
      const c=t<pet.clip.duration||pet.clip===petClips.sleep?pet.clip:petClips.idle
      for(const key of ['face','torso'] as const) {
        const [x,y,a]=pose(c.tracks[key],t%c.duration)
        pet[key].style.transform=`translate(${x}%,${y}%) rotate(${a}deg)`
      }
    }
    last=elapsed
    requestAnimationFrame(tick)
  }
  tick(first)
}
