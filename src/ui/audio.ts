import sound from '../config/audio.json'
import type { Save } from '../core/save'

export type Sound=keyof typeof sound.cues
type Music=keyof typeof sound.tracks
const source='./assets/audio/'
const track=new Audio()
track.loop=true
track.volume=0.24
track.preload='none'
const alternate=(file:string)=>file.replace(/\.mp3$/,sound.fallback)
const best=(file:string)=>track.canPlayType('audio/mpeg')?file:alternate(file)
let audio:AudioContext|undefined
let enabled=false,prepared=false,music=false,area:Music='menu'
const buffers=new Map<string,AudioBuffer>()
const pending=new Set<string>()

track.onerror=()=>{
  if(!track.src.endsWith('.mp3'))return
  track.src=alternate(track.src)
  if(music&&!document.hidden)void track.play().catch(()=>{})
}
async function load(file:string){
  const ctx=audio
  if(!ctx||buffers.has(file)||pending.has(file))return
  pending.add(file)
  try{
    for(const name of new Set([best(file),alternate(file)])){
      try {
        const response=await fetch(source+name)
        if(!response.ok)continue
        buffers.set(file,await ctx.decodeAudioData(await response.arrayBuffer()))
        return
      }catch{ /* An alternative codec or the next online visit can recover this sound. */ }
    }
  } finally {pending.delete(file)}
}
export function setAudio(p:Save,scene:Music=area) {
  music=p.music
  enabled=p.sound
  area=scene
  if(!prepared)return
  if(!music||document.hidden)track.pause()
  else {
    const song=sound.tracks[area]
    if(!track.src.endsWith(song)&&!track.src.endsWith(alternate(song)))track.src=source+best(song)
    if(track.paused)void track.play().catch(()=>{})
  }
  if(!audio)return
  if(!enabled||document.hidden){
    if(audio.state==='running')void audio.suspend().catch(()=>{})
  }else{
    if(audio.state!=='running')void audio.resume().catch(()=>{})
    void load(sound.sfx)
    if(area==='farm')void load(sound.pets)
  }
}
export function prepareAudio(p:Save) {
  if(!prepared){
    prepared=true
    try{if(window.AudioContext)audio=new AudioContext()}catch{ /* HTML playback can still work. */ }
  }
  if(!track.src||music&&track.paused||enabled&&audio?.state!=='running'||!buffers.has(sound.sfx))setAudio(p)
}
function sample(file:string,params:number[],pitch:number,gainScale=1) {
  const buffer=buffers.get(file)
  if(!audio||!buffer||!enabled||document.hidden)return
  const [start,duration,rate,gain]=params
  const node=audio.createBufferSource(), volume=audio.createGain()
  node.buffer=buffer
  node.playbackRate.value=rate*pitch
  volume.gain.value=Math.min(1,gain*0.7*gainScale)
  node.connect(volume).connect(audio.destination)
  node.onended=()=>{node.disconnect();volume.disconnect()}
  node.start(0,start,duration)
}
export const cue=(name:Sound,pitch=1,gain=1)=>sample(sound.sfx,sound.cues[name],pitch,gain)
export const petVoice=(i:number)=>sample(sound.pets,sound.voices[i],1)
