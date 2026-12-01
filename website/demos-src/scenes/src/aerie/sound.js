import { audio, renderSound } from '@clarity-js/audio'

const rate = 24000
const busName = 'The Cloudward Isles'
const library = new Map()

function clip(name, samples) {
  if (!library.has(name)) {
    library.set(name, audio.sound(samples(), {name, bus:busName, sampleRate:rate, gap:0}))
  }
  return library.get(name)
}

// Splice two parts of the same noise bed so crossing its loop point sounds like
// continuing air or water. The envelopes of the original recording are removed.
function seamless(seconds, layers) {
  const overlap = Math.floor(.24*rate), frames = Math.round(seconds*rate)
  const source = renderSound({layers:layers.map(layer => ({
    ...layer, time:(frames+overlap)/rate, attack:.002, release:.002,
  }))}, rate)
  const result = source.slice(0, frames)
  for (let i=0; i<overlap; i++) {
    const phase = i/overlap * Math.PI*.5
    result[i] = source[frames+i]*Math.cos(phase) + result[i]*Math.sin(phase)
  }
  return result
}
const wind = () => seamless(4.3, [
  {wave:'noise', seed:801, freq:1090, highpass:61, filter:310, volume:.25},
  {wave:'noise', seed:8807, highpass:510, filter:2150, volume:.15},
  {wave:'noise', seed:608, freq:218, highpass:38, filter:125, volume:.08},
])
const water = () => seamless(3.6, [
  {wave:'noise', seed:410, freq:1100, filter:380, highpass:67, volume:.44},
  {wave:'noise', seed:149, filter:5870, highpass:750, volume:.41},
  {wave:'noise', seed:1418, freq:7200, filter:2790, highpass:1100, volume:.20},
])
const notes = [
  [[1600,2440,0,.15],[2040,1630,.18,.13],[1950,2860,.52,.13]],
  [[450,462,0,.45],[684,687,.53,.38]],
  [[385,272,0,.33],[290,272,.52,.30],[260,254,.91,.39]],
]
function skyCall(sun) {
  return renderSound({layers:notes[sun].map(([from,to,at,time]) => ({
    wave:'sine', freq:[from,to], at, time, vibrato:[sun===0?.63:.16,sun===0?11:4],
    attack:sun===0?.043:.11, release:time*.53, volume:sun===0?.22:.24,
    noise:sun===1?.06:.018, filter:sun===0?4900:1700,
  }))}, rate)
}
const pitches = {beacon:369.99, falls:554.37, gate:246.94}
function landmarkSignal(site) {
  const f = pitches[site]
  return renderSound({layers:[
    {wave:'triangle', freq:f, time:1.42, filter:[1850,510], attack:.032, release:1.28, volume:.40},
    {wave:'sine', freq:f*2.015, time:.77, at:.015, attack:.024, release:.68, volume:.19},
    {wave:'sine', freq:f*1.499, time:1.36, at:.28, attack:.065, release:1.20, volume:.21},
  ]}, rate)
}
function tune(voice, volume, pan, speed) {
  if (Math.abs(voice.volume-volume)>.002) voice.volume=volume
  if (Math.abs(voice.pan-pan)>.009) voice.pan=pan
  if (Math.abs(voice.rate-speed)>.008) voice.rate=speed
}

export function createSound() {
  const bus = audio.bus(busName)
  const echoes = new Set()
  let airVoice, fallsVoice, latest, quiet=true, closed=false, unlocking=null
  let priorTime=0, lastVisit=0, lastSun=-1, nextCall=0
  function stop() {
    airVoice?.stop(.09); fallsVoice?.stop(.09)
    airVoice=null; fallsVoice=null
    for (const voice of echoes) voice.stop(.08)
    echoes.clear()
  }
  function echo(name, recipe, volume, pan) {
    const voice = clip(name, recipe).play({volume,pan})
    echoes.add(voice)
    voice.ended.then(()=>echoes.delete(voice))
  }
  function sync(s, muted) {
    const silent = muted || s.paused
    if (bus.muted!==silent) bus.muted=silent
    if (silent || audio.state!=='running') {
      if (airVoice) stop()
      lastVisit=s.visitCount
      nextCall=s.time+.65
      return
    }
    if (!airVoice) {
      airVoice=clip('Trade wind',wind).play({loop:true,pan:.01,volume:.14,fadeIn:.13})
      fallsVoice=clip('Cascades',water).play({loop:true,pan:.01,volume:.01,fadeIn:.18})
      nextCall=s.time+.65
    }
    const gust=(1+Math.sin(s.time*.48+.014*s.z))*.5
    const sun=s.sunBlend, height=Math.min(1,Math.max(0,s.y/56)), speed=Math.min(1,s.velocity/15)
    tune(airVoice,.085+.22*s.wind+.07*height+.14*speed+.04*gust,
      .29*Math.sin(s.time*.21+s.yaw),.76+.19*s.wind+.12*height+.18*speed+.06*Math.sin(sun*Math.PI/2))
    tune(fallsVoice,.022+.65*Math.pow(s.nearWater,1.22),s.waterPan,.94+.054*gust)
    if (s.visitCount>lastVisit && pitches[s.lastVisit]) {
      echo(s.lastVisit+' signal',()=>landmarkSignal(s.lastVisit),.34,.10)
    }
    if (s.time<priorTime || (lastSun>=0 && lastSun!==s.sun)) nextCall=s.time+.35
    if (s.time>=nextCall) {
      const name=['Dawn swift','Noon reed','Evening dove'][s.sun]
      echo(name,()=>skyCall(s.sun),.20*(1-.40*s.nearWater),.48*Math.cos(.31*s.time))
      nextCall=s.time+8.5+2.6*s.sun+1.65*Math.sin(.62*s.time)
    }
    lastVisit=s.visitCount; priorTime=s.time; lastSun=s.sun
  }
  function update(state, muted=false) {
    if (closed || !state) return
    latest=state; quiet=muted
    if (!muted && !state.paused && audio.state==='waiting' &&
        globalThis.navigator?.userActivation?.hasBeenActive) wake()
    sync(state,muted)
  }
  function wake() {
    if (closed) return Promise.resolve(false)
    if (!unlocking) unlocking=audio.unlock().then(state=>{
      if (closed) return false
      if (latest) sync(latest,quiet)
      return state==='running'
    }).catch(()=>false).finally(()=>{unlocking=null})
    return unlocking
  }
  function dispose() { closed=true; stop(); latest=null }
  return {wake,update,dispose}
}
