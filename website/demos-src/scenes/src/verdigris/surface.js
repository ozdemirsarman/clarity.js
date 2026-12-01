import {Texture} from '@clarity-js/gl'
const width=512,height=256
export function createSurface(){
 const data=new Uint8Array(width*height*4)
 const texture=new Texture({width,height,data,filter:'linear',wrap:'clamp'})
 const history=[]
 let current=null
 function finish(){
   if(current?.size){history.push(current);if(history.length>16)history.shift()}
   current=null
 }
 function dab(point,salt=false){
   if(!point)return false
   if(!current)current=new Map()
   const cx=point.u*width,cy=point.v*height,rx=Math.min(46,14/(.25+.8*point.v)),ry=18
   const left=point.u<.5?0:width/2,right=left+width/2-1
   let changed=false
   for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(height-1,Math.ceil(cy+ry));y++){
    for(let x=Math.max(left,Math.floor(cx-rx));x<=Math.min(right,Math.ceil(cx+rx));x++){
     const r=Math.hypot((x+.5-cx)/rx,(y+.5-cy)/ry)
     if(r>=1)continue
     const weight=Math.min(1,(1-r)*2.1),k=4*(y*width+x)
     const influence=Math.round(255*weight*weight*(3-2*weight))
     const red=salt?Math.min(data[k],255-influence):Math.max(data[k],influence)
     const green=salt?Math.max(data[k+1],influence):Math.min(data[k+1],255-influence)
     if(red===data[k]&&green===data[k+1])continue
     if(!current.has(k))current.set(k,data[k]+256*data[k+1])
     data[k]=red;data[k+1]=green;changed=true
    }
   }
   if(changed)texture.touch()
   return changed
 }
 function undo(){finish();const last=history.pop();if(!last)return;for(const [k,v] of last){data[k]=v&255;data[k+1]=v>>8}texture.touch()}
 return {texture,dab,finish,undo,get strokes(){return history.length},dispose(){texture.dispose()}}
}
