export const hours=[
 {id:'dawn',name:'First light',species:'monarch',label:'Monarch',colour:'#f1bd72'},
 {id:'dusk',name:'Blue hour',species:'morpho',label:'Blue morpho',colour:'#89c3dc'},
 {id:'night',name:'Moonrise',species:'luna',label:'Luna moth',colour:'#bace9d'}
]
export function beginning(soft=false){return {phase:0,time:0,dawn:1,dusk:0,night:0,species:'monarch',azimuth:0,elevation:0,sun:[.57,.68],power:.82,call:0,paused:false,soft,seen:[]}}
export function drift(s,dt){if(s.paused)return s;const t=Math.min(.12,Math.max(0,dt)),k=1-Math.exp(-t*(s.soft?6.8:2.0))
 return {...s,time:s.time+t,dawn:s.dawn+(Number(s.phase===0)-s.dawn)*k,dusk:s.dusk+(Number(s.phase===1)-s.dusk)*k,night:s.night+(Number(s.phase===2)-s.night)*k}}
export function visit(s,index){if(!hours[index])return s;return {...s,phase:index,species:hours[index].species,paused:false,call:s.call+1}}
export function summon(s){return {...s,call:s.call+1,paused:false,seen:[...new Set([...s.seen,s.species])]}}
