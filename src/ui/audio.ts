import sound from '../config/audio.json'
import type { Save } from '../core/save'

export type Sound=keyof typeof sound.cues
const source='./assets/audio/'
const track=new Audio(source+sound.music)
track.loop=true
track.volume=0.27
let audio:AudioContext|undefined
let effects:AudioBuffer|undefined
let enabled=false
let prepared=false

export function setAudio(p:Save) {
  enabled=p.sound
  if (p.music && !document.hidden) void track.play().catch(()=>{})
  else track.pause()
}
export function prepareAudio(p:Save) {
  if (prepared) return
  prepared=true
  setAudio(p)
  if (!window.AudioContext) return
  const context=audio=new AudioContext()
  void context.resume()
  void fetch(source+sound.sfx).then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b))
    .then(b=>{ effects=b }).catch(()=>{})
}

export function cue(name:Sound, pitch=1) {
  if (!audio || !effects || !enabled || document.hidden) return
  const [start,duration,rate,gain]=sound.cues[name]
  const node=audio.createBufferSource(), volume=audio.createGain()
  node.buffer=effects
  node.playbackRate.value=rate*pitch
  volume.gain.value=gain*0.7
  node.connect(volume).connect(audio.destination)
  node.start(0,start,duration)
}
