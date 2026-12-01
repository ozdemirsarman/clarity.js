const key = 'clarity-glass-shelf-v1'
const hues = {kehribar:['Amber','#efb457'],turkuaz:['Turquoise','#66d9c9'],yakut:['Ruby','#f2838c']}      // (the ids are what a shelf in this browser keeps)
export function readShelf() {
  try{
    const items = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(items) ? items.filter(p=>Array.isArray(p.profile)&&p.profile.length===9&&p.profile.every(Number.isFinite)&&Object.hasOwn(hues,p.color)).slice(0,3) : []
  } catch {return []}
}
export function keepPiece(r) {
  const [label,hex] = hues[r.color] || hues.kehribar
  const entries=[{id:crypto.randomUUID(),label,hex,color:r.color,score:r.score,profile:[...r.profile]},...readShelf()].slice(0,3)
  try{localStorage.setItem(key,JSON.stringify(entries))}catch{}
  return entries
}
export function profilePath(profile) {
  if (!Array.isArray(profile)) return ''
  const side=(r,i)=>[r,2.15-i*2.15/(profile.length-1)].join(' ')
  return 'M'+profile.map(side).join(' L')+' L'+profile.map((r,i)=>side(-r,i)).reverse().join(' L')+' Z'
}
export const glassOutline = glass => profilePath(glass.profile)
