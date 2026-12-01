// A pinch owns both contacts until they are released, so the remaining finger
// cannot accidentally pull a thread or turn the garden after the second lifts.
export function bindLens(surface,read,write,cancelDrag){
  let pinch=null
  const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY)
  function start(e){
    if(e.touches.length===2){
      cancelDrag()
      pinch={distance:Math.max(1,distance(e.touches)),value:read()}
    }
  }
  function move(e){
    if(e.touches.length!==2||!pinch)return
    e.preventDefault()
    write(Math.max(0,Math.min(1,pinch.value+Math.log(distance(e.touches)/pinch.distance)*.74)))
  }
  function end(e){if(e.touches.length<2)pinch=null}
  function wheel(e){
    if(e.ctrlKey||e.metaKey||!e.deltaY)return
    e.preventDefault()
    const units=e.deltaMode===1?16:e.deltaMode===2?surface.clientHeight:1
    write(Math.max(0,Math.min(1,read()-e.deltaY*units*.0014)))
  }
  surface.addEventListener('touchstart',start,{passive:true})
  surface.addEventListener('touchmove',move,{passive:false})
  surface.addEventListener('touchend',end)
  surface.addEventListener('touchcancel',end)
  surface.addEventListener('wheel',wheel,{passive:false})
  return ()=>{
    surface.removeEventListener('touchstart',start)
    surface.removeEventListener('touchmove',move)
    surface.removeEventListener('touchend',end)
    surface.removeEventListener('touchcancel',end)
    surface.removeEventListener('wheel',wheel)
  }
}
