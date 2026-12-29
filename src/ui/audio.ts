import sound from '../config/audio.json'
import type { Save } from '../core/save'

export type Sound=keyof typeof sound.cues
const source='./assets/audio/'
type Music=keyof typeof sound.tracks
const track=new Audio()
track.loop=true
track.volume=0.24
let audio:AudioContext|undefined
let effects:AudioBuffer|undefined, animals:AudioBuffer|undefined
let enabled=false, prepared=false
let area:Music='menu'

export function setAudio(p:Save,scene:Music=area) {
  enabled=p.sound
  if (!prepared) return
  if (scene!==area||!track.src) {
    area=scene
    track.src=source+sound.tracks[scene]
  }
  if (p.music && !document.hidden) void track.play().catch(()=>{})
  else track.pause()
}
export function prepareAudio(p:Save) {
  if(prepared) return
  prepared=true
  setAudio(p)
  if(!window.AudioContext) return
  const ctx=audio=new AudioContext()
  void ctx.resume()
  const load=async(file:string)=>ctx.decodeAudioData(await (await fetch(source+file)).arrayBuffer())
  void load(sound.sfx).then(b=>{ effects=b }).catch(()=>{})
  void load(sound.pets).then(b=>{ animals=b }).catch(()=>{})
}

function sample(buffer:AudioBuffer|undefined,params:number[],pitch:number) {
  if (!audio || !buffer || !enabled || document.hidden) return
  const [start,duration,rate,gain]=params
  const node=audio.createBufferSource(), volume=audio.createGain()
  node.buffer=buffer
  node.playbackRate.value=rate*pitch
  volume.gain.value=gain*0.7
  node.connect(volume).connect(audio.destination)
  node.start(0,start,duration)
}
export const cue=(name:Sound,pitch=1)=>sample(effects,sound.cues[name],pitch)
export const petVoice=(i:number)=>sample(animals,sound.voices[i],1)
