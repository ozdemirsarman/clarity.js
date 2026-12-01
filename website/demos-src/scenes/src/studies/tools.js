export function photo(slug){
  const scene=document.querySelector('.clarity-scene')?.__glscene
  if(!scene)return false
  const link=document.createElement('a')
  link.download=slug+'.jpg'
  link.href=scene.screenshot('image/jpeg',.97)
  link.click()
  return true
}
export function rayAt(surface,clientX,clientY){
  const rect=surface.getBoundingClientRect()
  const cam=surface.parentElement.querySelector('.clarity-scene')?.__glscene?.camera
  return cam?.ray(2*(clientX-rect.left)/rect.width-1,1-2*(clientY-rect.top)/rect.height)
}
export function floorAt(surface,x,y){
  const r=rayAt(surface,x,y)
  if(!r||r.direction[1]>-.018)return null
  const t=-r.origin[1]/r.direction[1]
  if(t<=0)return null
  return {x:Math.max(-6.5,Math.min(6.5,r.origin[0]+r.direction[0]*t)),z:Math.max(-6.5,Math.min(6.5,r.origin[2]+r.direction[2]*t))}
}
export function loadTrail(){
  try{
    const points=JSON.parse(localStorage.getItem('afterglow.trail.1'))
    if(Array.isArray(points)&&points.length>=2&&points.length<=32&&points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=6.51&&Math.abs(p.z)<=6.51))return points
  }catch{}
  return []
}
export function saveTrail(points){
  try{localStorage.setItem('afterglow.trail.1',JSON.stringify(points))}catch{}
}
