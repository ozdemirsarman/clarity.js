import{N as H}from"./Scene-DoSXU_Wf.js";import{l as T}from"./pack-DBj5YB0I.js";import{s as U,p as n,b as h,v as j}from"./graphics-BXfy5bke.js";function E(x,y,w,b,q={},u=!1){const m=new H,s=n(null),t=n([.5,.5,1,1]),p=n([0,0,0,0]),i=n([0,0,0,0]),M={plate:s,frame:t,clock:p,viewpoint:i,...q},f=U(w,b,M);m.add(f.node);let d=!1;const g=T(x,{srgb:!1,wrap:"clamp",filter:u?"nearest":"linear",anisotropy:u?1:4}).then(e=>{d?e.dispose():s.value=e});function k(e,v,o=[.5,.49]){const r=e.aspect/y,c=Math.max(1,e.zoom*1.04),a=Math.min(1,r)/c,l=Math.min(1,1/r)/c,D=h(o[0]+e.yaw*.25,a/2,1-a/2),N=h(o[1]-e.pitch*.13,l/2,1-l/2);t.value=[D,N,a,l],p.value=[e.time,e.level,e.preset,e.action],i.value=[e.yaw,e.pitch,e.aspect,e.soft?0:1],j(v,e.aspect,44,[0,0,4],[0,0,0])}function z(e,v){const[o,r,c,a]=t.value;return[o+(e-.5)*c,r+(v-.5)*a]}return{root:m,ready:g,update:k,at:z,frame:t,clock:p,viewpoint:i,dispose(){d=!0,s.value?.dispose(),f.dispose()}}}const F=`
in vec2 uv;uniform sampler2D plate;uniform vec4 frame,clock,viewpoint;out vec4 pixel;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 photoUv(){return frame.xy+(uv-.5)*frame.zw;}
float oval(vec2 p,vec2 center,vec2 axes){vec2 q=(p-center)/axes;return dot(q,q);}
float lineDist(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/max(dot(v,v),.000001),0.,1.));}
`;export{F as a,E as p};
