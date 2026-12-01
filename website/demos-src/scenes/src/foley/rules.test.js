import test from 'node:test'
import assert from 'node:assert/strict'
import { loadSession, saveSession, makeScore, SAMPLES, clipTime, frameTime, DURATION } from './rules.js'
import { samplesFor, waveforms, wavePath, createFoleyAudio } from './sound.js'
import { recordingFrom } from './files.js'

test('the three film cuts retain independent edits and align to film frames',()=>{
  const values=new Map(), store={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)}
  const session=loadSession(store)
  assert.equal(session.scores.length,3)
  assert(session.scores.every(cues=>cues.every(cue=>frameTime(cue.time)===cue.time)))
  session.scores[0]=[]
  assert(saveSession(store,1,session.scores))
  assert.deepEqual(loadSession(store),{mood:1,scores:[[],makeScore(1),makeScore(2)]})
  assert(clipTime(100)<DURATION)
})
test('every foley sample and its timeline waveform are derived from finite audible samples',()=>{
 for(const sample of SAMPLES){
   const clip=samplesFor(sample.key)
   assert(Math.abs(clip.length/22050-sample.length)<.001)
   assert(clip.every(Number.isFinite))
   assert(clip.some(n=>Math.abs(n)>.025))
   assert.equal(waveforms[sample.key].split('M').length-1,56)
 }
})
test('seeking into rain preserves the sample offset and stopping releases the voice',()=>{
 const plays=[],bus={name:'foley-test',muted:false}
 const system={state:'running',bus:()=>bus, sound:(_data,o)=>({play(p){const v={stop(){v.stopped=true}};plays.push({...p,name:o.name,v});return v}})}
 const player=createFoleyAudio(system),cues=[{id:'1',sample:'rainfall',time:6,gain:.5}]
 player.sync(cues,7.5,true,false);player.sync(cues,8,true,false)
 assert.equal(plays.length,1);assert.equal(plays[0].offset,1.5);assert.equal(plays[0].volume,.5)
 player.sync(cues,8,false,false);assert(plays[0].v.stopped)
 player.sync(cues,12,true,false);assert.equal(plays.length,1)
})

test('imported stereo is mixed to mono and bounded to the eighteen-second film',()=>{
  const sampleRate=44100,frames=sampleRate*19
  const channels=[new Float32Array(frames).fill(.6),new Float32Array(frames).fill(.2)]
  for(const channel of channels)channel.fill(0,0,sampleRate)
  const buffer={length:frames,numberOfChannels:2,sampleRate,getChannelData:i=>channels[i]}
  const take=recordingFrom(buffer,{name:'MyDoor.wav'},'door')
  assert.equal(take.track,'door');assert.equal(take.name,'MyDoor.wav')
  assert.equal(take.sampleRate,22050);assert.equal(take.length,DURATION)
  assert.equal(take.pcm.length,22050*DURATION);assert.equal(take.pcm[0],0)
  assert(Math.abs(take.pcm[22050]/32767-.4)<.0001)
  const shape=wavePath(take.pcm)
  assert.match(shape,/^M1 8.0v2.0/);assert.match(shape,/M111 1.0v16.0$/)
  for(const mood of [0,1,2]){
    const cue={id:'yerel',sample:take.key,time:17.5,gain:.8}
    const scores=[[],[],[]];scores[mood]=[cue]
    const session=loadSession({getItem:()=>JSON.stringify({mood,scores})})
    assert.deepEqual(session.scores[mood],[cue])
  }
})
test('even audio shorter than a waveform bin retains valid visual peaks',()=>{
  assert(!wavePath(new Int16Array([120])).includes('NaN'))
  assert.throws(()=>recordingFrom({length:0},{name:'empty.wav'},'door'))
})
