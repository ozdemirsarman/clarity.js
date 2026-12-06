import {Geometry,Node,material} from '@clarity-js/gl'
export const param=value=>({value})
export const bound=(v,a,b)=>Math.max(a,Math.min(b,v))
export const quadVertex=`
in vec3 position;out vec2 uv;
void main(){uv=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position.xy,.99995,1.);}
`
export function screen(name,fragment,uniforms,order=-2000){
 const geometry=new Geometry({attributes:{position:{size:3,data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0])}}})
 const node=new Node(geometry,material({vertex:quadVertex,fragment,uniforms,cull:'none',depthWrite:false}))
 node.name=name;node.cull=false;node.order=order
 return {node,dispose(){geometry.dispose()}}
}
export function view(api,aspect,fov,eye,target,far=270){
 if(Math.abs(api.camera.aspect-aspect)>.0001||Math.abs(api.camera.fov-fov)>.0001)api.camera.perspective(fov,aspect,.04,far)
 api.camera.place(eye,target)
}
