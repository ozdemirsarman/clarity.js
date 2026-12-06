import{G as i,N as r,r as c}from"./Scene-DoSXU_Wf.js";const u=e=>({value:e}),v=(e,a,o)=>Math.max(a,Math.min(o,e)),m=`
in vec3 position;out vec2 uv;
void main(){uv=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position.xy,.99995,1.);}
`;function d(e,a,o,n=-2e3){const s=new i({attributes:{position:{size:3,data:new Float32Array([-1,-1,0,3,-1,0,-1,3,0])}}}),t=new r(s,c({vertex:m,fragment:a,uniforms:o,cull:"none",depthWrite:!1}));return t.name=e,t.cull=!1,t.order=n,{node:t,dispose(){s.dispose()}}}function l(e,a,o,n,s,t=270){(Math.abs(e.camera.aspect-a)>1e-4||Math.abs(e.camera.fov-o)>1e-4)&&e.camera.perspective(o,a,.04,t),e.camera.place(n,s)}export{v as b,u as p,d as s,l as v};
