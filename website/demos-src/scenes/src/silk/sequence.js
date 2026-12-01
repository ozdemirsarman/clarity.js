export const limit=8
export const duration=12
const key='clarity.silk.phrase.1'
export function loadPhrase(storage){
  try{
    const a=JSON.parse(storage.getItem(key))
    if(!Array.isArray(a)||a.length>limit)return []
    if(!a.every((v,i)=>v&&Number.isFinite(v.t)&&v.t>=0&&v.t<=duration&&(!i||v.t>=a[i-1].t)&&Number.isFinite(v.x)&&Math.abs(v.x)<=4&&Number.isFinite(v.y)&&Math.abs(v.y)<=4&&Number.isFinite(v.strength)&&v.strength>=.15&&v.strength<=2.1))return []
    return a
  }catch{return []}
}
export function savePhrase(storage,events){
  try{storage.setItem(key,JSON.stringify(events))}catch{}
}
