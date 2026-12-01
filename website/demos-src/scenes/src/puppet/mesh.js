import { Geometry, Node, box, lathe, normals, sphere } from '@clarity-js/gl'

export const tau = Math.PI * 2
const spheres = [sphere(1,0),sphere(1,1),sphere(1,2)]
const minus=(a,b)=>a.map((v,i)=>v-b[i])
const unit=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export class Mesh {
  vertices=[]; colors=[]; surfaces=[]
  triangle(a,b,c,color,k=0){this.vertices.push(...a,...b,...c);for(let i=0;i<3;i++){this.colors.push(...color);this.surfaces.push(k)}}
  quad(a,b,c,d,color,k){this.triangle(a,b,c,color,k);this.triangle(a,c,d,color,k)}
  shape(source,p,scale,col,k=0,roll=0){
    const co=Math.cos(roll),si=Math.sin(roll)
    for(let i=0;i<source.length;i+=3){
      const x=source[i]*scale[0],y=source[i+1]*scale[1]
      this.vertices.push(p[0]+x*co-y*si,p[1]+x*si+y*co,p[2]+source[i+2]*scale[2])
      this.colors.push(...col);this.surfaces.push(k)
    }
  }
  oval(p,scale,col,k=0,roll=0,detail=1){this.shape(spheres[detail],p,scale,col,k,roll)}
  turn(profile,p,scale,col,k=0,n=24,roll=0){this.shape(lathe(profile,n),p,scale,col,k,roll)}
  block(p,scale,col,k=0,roll=0){this.shape(box(1,1,1),p,scale,col,k,roll)}
  tube(path,r,col,k=0,n=7){
    const rings=path.map((p,i)=>{const dir=unit(minus(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)]));const axis=unit(cross(dir,Math.abs(dir[2])>.90?[0,1,0]:[0,0,1])),other=cross(dir,axis);
      const radius=Array.isArray(r)?r[i]:r
      return Array.from({length:n},(_,j)=>{const a=tau*j/n;return p.map((v,d)=>v+radius*(Math.cos(a)*axis[d]+Math.sin(a)*other[d]))})})
    for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){const a=(j+1)%n;this.quad(rings[i-1][j],rings[i-1][a],rings[i][a],rings[i][j],col,k)}
  }
  node(mat){
    const vertices=new Float32Array(this.vertices)
    const geo=new Geometry({attributes:{position:{data:vertices},normal:{data:normals(vertices,.78)},paint:{data:new Float32Array(this.colors)},surface:{size:1,data:new Float32Array(this.surfaces)}}})
    return new Node(geo,mat)
  }
}
