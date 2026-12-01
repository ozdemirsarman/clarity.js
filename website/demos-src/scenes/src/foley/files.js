import { DURATION, TRACKS } from './rules.js'

const rate=22050
let connection

function database(){
  if(connection)return connection
  connection=new Promise((resolve,reject)=>{
    const open=indexedDB.open('clarity-foley-files',1)
    open.onupgradeneeded=()=>{
      open.result.createObjectStore('library',{keyPath:'key'})
      open.result.createObjectStore('recordings')
    }
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      open.result.onversionchange=()=>{open.result.close();connection=null}
      resolve(open.result)
    }
  }).catch(error=>{connection=null;throw error})
  return connection
}

async function read(store,key){
  const db=await database()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(store)
    const request=key?tx.objectStore(store).get(key):tx.objectStore(store).getAll()
    tx.oncomplete=()=>resolve(request.result)
    tx.onabort=()=>reject(tx.error)
  })
}
export const readLibrary=()=>read('library')
export async function readRecording(key){
  const pcm=await read('recordings',key)
  if(!pcm?.length)throw new Error('No audio was found in the file.')
  return Float32Array.from(pcm,n=>n/32768)
}

export async function saveRecording(meta,pcm){
  const db=await database()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['library','recordings'],'readwrite')
    tx.objectStore('library').add(meta)
    tx.objectStore('recordings').add(pcm,meta.key)
    tx.oncomplete=resolve
    tx.onabort=()=>reject(tx.error)
  })
}

// The three tracks in the desk are mono. Average all decoded channels and
// the samples within each output interval, retaining only the portion in the film.
export function recordingFrom(buffer,file,track){
  if(!buffer.length||!buffer.numberOfChannels||!Number.isFinite(buffer.sampleRate)||buffer.sampleRate<=0||!TRACKS.some(t=>t.key===track))throw new Error('Not a valid recording.')
  const sampleRate=Math.min(rate,buffer.sampleRate),ratio=buffer.sampleRate/sampleRate
  const frames=Math.min(buffer.length,Math.floor(DURATION*buffer.sampleRate))
  const pcm=new Int16Array(Math.max(1,Math.floor(frames/ratio)))
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i))
  for(let i=0;i<pcm.length;i++){
    const start=Math.floor(i*ratio),end=Math.min(frames,Math.max(start+1,Math.floor((i+1)*ratio)))
    let sum=0
    for(const channel of channels)for(let j=start;j<end;j++)sum+=channel[j]
    pcm[i]=Math.round(Math.max(-1,Math.min(1,sum/((end-start)*channels.length)))*32767)
  }
  return {pcm,key:'local-'+crypto.randomUUID(),name:Array.from(file.name||'Recording').slice(0,120).join(''),track,sampleRate,length:pcm.length/sampleRate}
}

export async function removeRecording(key){
  const db=await database()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['library','recordings'],'readwrite')
    tx.objectStore('library').delete(key)
    tx.objectStore('recordings').delete(key)
    tx.oncomplete=resolve
    tx.onabort=()=>reject(tx.error)
  })
}
