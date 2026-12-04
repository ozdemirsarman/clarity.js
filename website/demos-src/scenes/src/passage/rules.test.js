import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {actors,habitats,period,sample,species} from './route.js'

const length=v=>Math.hypot(...v)
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
const diff=(a,b)=>a.map((x,i)=>x-b[i])
const unit=v=>v.map(x=>x/length(v))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function project(world,view,aspect){
 const f=unit(diff(view.look,view.camera)),right=unit(cross(f,[0,1,0])),up=cross(right,f)
 const d=diff(world,view.camera),depth=dot(d,f),h=Math.tan(view.fov*Math.PI/360)*depth
 return [dot(d,right)/(h*aspect),dot(d,up)/h,depth]
}

test('all 23 reef assets share the world, including both guides, a pair of clownfish and three garden eel variants',()=>{
 assert.equal(new Set(species.map(s=>s.id)).size,23)
 assert.deepEqual([...new Set(actors.map(a=>a.species))].sort(),species.map(s=>s.id).sort())
 assert.equal(actors.filter(a=>a.species==='nanyouhagi').length,2)
 assert.equal(actors.filter(a=>a.species==='kakurekumanomi').length,2)
 assert.equal(actors.filter(a=>a.species==='debasuzume').length,15)
 assert.equal(new Set(actors.map(a=>a.key)).size,actors.length)
 const opening=sample(0)
 assert.deepEqual(opening.camera,[0,0,6.7])
 assert.deepEqual(opening.look,[0,0,-3])
 assert.equal(opening.fov,43.6)
 assert.equal(opening.focusIndex,-1)
 assert.equal(opening.poses.filter((p,i)=>actors[i].species.endsWith('anago')&&p.anchored).length,3)
})
test('both guides travel across the reef together in view at landscape and phone aspect ratios',()=>{
 for(const aspect of [16/9,.46]){
  const zones=new Set(),first=sample(0,{aspect}),positions=[]
  for(let t=0;t<=period;t+=.25){
   const view=sample(t,{aspect});zones.add(view.zone)
   for(const p of view.poses.slice(0,2)){
    const [x,y,z]=project(p.p,view,aspect);assert.ok(z>0&&Math.abs(x)<.94&&Math.abs(y)<.76,`guide outside viewport at ${t}: ${[x,y,z]}`)
   }
   for(const p of view.poses){assert.ok(Math.abs(length(p.dir)-1)<1e-8);assert.ok(Number.isFinite(p.beat)&&p.beat>0)}
   positions.push(view.poses[0].p[0])
  }
  assert.ok(Math.max(...positions)-Math.min(...positions)>3.9)
  assert.equal(zones.size,5)
  assert.ok(length(diff(first.poses[0].p,sample(period,{aspect}).poses[0].p))<1e-6)
 }
})
test('each focus camera centres its moving fish and preserves its original in-world route',()=>{
 for(const aspect of [16/9,.46]){
  for(const t of [0,8,37.4,173]){
   const tour=sample(t,{aspect})
   for(const item of species){
    const view=sample(t,{aspect,selected:item.id}),i=view.focusIndex
    assert.equal(actors[i].species,item.id)
    assert.deepEqual(view.poses[i],tour.poses[i])
    const ndc=project(view.poses[i].p,view,aspect)
    assert.ok(Math.abs(ndc[0])<.18&&Math.abs(ndc[1])<.16&&ndc[2]>1.2)
    assert.ok(view.fov>=8&&view.fov<=55)
   }
  }
 }
})
test('every fish has its model, its head picture and its thumbnail on the site, and the kit they come from is credited with its licence',()=>{
 const folder=fileURLToPath(new URL('../../public/passage/',import.meta.url))
 const crops=JSON.parse(fs.readFileSync(new URL('./headCrops.json',import.meta.url),'utf8'))
 for(const {id,name,group} of species){
  assert.ok(name&&habitats[group]?.name,id)
  const glb=fs.readFileSync(folder+'fish/'+id+'.glb')
  assert.equal(glb.subarray(0,4).toString('latin1'),'glTF',id)
  assert.ok(fs.statSync(folder+'heads/'+id+'.webp').size>1000&&fs.statSync(folder+'thumbs/'+id+'.webp').size>1000,id)
  assert.equal(crops[id].length,4,id)
 }
 assert.equal(fs.readdirSync(folder+'fish').filter(f=>f.endsWith('.glb')).length,23)
 const credit=JSON.parse(fs.readFileSync(folder+'credits.json','utf8')).fish
 assert.match(credit.author,/Nachat/)
 assert.match(credit.source,/^https:\/\/cda-social\.github\.io\/aquarium\//)
 assert.equal(credit.license,'CC0 1.0 Universal')
 assert.match(fs.readFileSync(folder+credit.licenseFile,'utf8'),/CC0 1\.0 Universal/)
 // and the page says so where the fish are listed and in its notes
 const page=fs.readFileSync(new URL('./Experience.clarity',import.meta.url),'utf8')
 assert.equal(page.split(credit.source).length-1,2)
 assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(page),'the page is in English')
})
