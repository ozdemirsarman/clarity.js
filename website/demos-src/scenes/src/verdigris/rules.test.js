import test from 'node:test'
import assert from 'node:assert/strict'
import {createSurface} from './surface.js'
import {makeShell} from './shell.js'
test('separate copper faces can be burnished and salted, then undone by whole stroke',()=>{
 const s=createSurface(),T=s.texture.data
 s.dab({u:.25,v:.62});s.dab({u:.26,v:.65});s.finish()
 assert.equal(s.strokes,1);const worked=T.slice();assert(worked.some((v,i)=>i%4===0&&v===255))
 s.dab({u:.25,v:.62},true);s.finish();assert(T.some((v,i)=>i%4===1&&v===255))
 s.undo();assert.deepEqual(T,worked)
 const left=.499,v=.66
 s.dab({u:left,v});s.finish()
 assert.equal(T[4*(Math.floor(v*256)*512+256)],0);s.undo();s.undo()
 assert(!T.some(Boolean));s.dispose()
})
test('ray picks front and reverse into their separate editable atlas regions',()=>{
 const shape=makeShell()
 const front=shape.pick({origin:[.1,.22,5],direction:[0,0,-1]})
 const back=shape.pick({origin:[.1,.22,-5],direction:[0,0,1]})
 assert(front&&front.u<.5);assert(back&&back.u>.5)
 assert.equal(shape.pick({origin:[4,4,5],direction:[0,0,-1]}),null)
 shape.geometry.dispose()
})
