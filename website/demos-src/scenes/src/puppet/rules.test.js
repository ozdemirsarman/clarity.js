import test from 'node:test'
import assert from 'node:assert/strict'
import {work} from './work.js'
const act=(s,k,v)=>work.apply(s,k,v)

test('a selected keyframe can be named and edited independently, including signed head rotation',()=>{
  let s=work.initial()
  const previous=s.poses[0].pose
  s=act(s,'pose',1);s=act(s,'name','Curtain call')
  s=act(s,'active','head');s=act(s,'amount',-74)
  assert.equal(s.poses[1].pose.head,-.74)
  assert.equal(s.poses[1].name,'Curtain call')
  assert.deepEqual(s.poses[0].pose,previous)
  const thumb=work.controls(s)[0].options[1]
  assert.equal(thumb.pose.head,-.74)
  assert.equal(thumb.value,1)
  assert.equal(work.view(s).pose.head,-.74)
})
test('inserted keys clone the current pose; the editor allows two to eight keyframes',()=>{
  let s=act(work.initial(),'add')
  assert.equal(s.selected,1)
  assert.deepEqual(s.poses[0].pose,s.poses[1].pose)
  s=act(s,'amount',95)
  assert.notEqual(s.poses[0].pose.rightHand,s.poses[1].pose.rightHand)
  for(let i=0;i<12;i++)s=act(s,'add')
  assert.equal(s.poses.length,8)
  for(let i=0;i<12;i++)s=act(s,'remove')
  assert.equal(s.poses.length,2)
  assert.equal(s.selected,1)
})
test('rehearsal smoothly interpolates, pauses on an in-between pose and resumes from storage',()=>{
  const base=work.initial(),a=base.poses[0].pose,b=base.poses[1].pose
  let s=act(base,'play')
  s=work.tick(s,.375)
  const q=work.view(s).pose.rightHand
  assert.ok(Math.abs(q-(a.rightHand+(b.rightHand-a.rightHand)*.15625))<1e-8)
  s=act(s,'pause');assert.equal(work.tick(s,.6),s)
  let loaded=work.restore(JSON.parse(JSON.stringify(work.save(s))))
  assert.equal(loaded.mode,'pause')
  assert.equal(work.view(loaded).pose.rightHand,q)
  loaded=act(loaded,'continue');loaded=work.tick(loaded,8)
  assert.equal(loaded.mode,'edit');assert.equal(loaded.selected,2);assert.equal(loaded.finished,true)
  assert.deepEqual(work.view(loaded).pose,base.poses[2].pose)
  loaded=act(loaded,'play');assert.equal(loaded.position,0)
})
test('the stored rehearsal begins paused and can return to the closest key; drag cancellation restores original amount',()=>{
  let s=act(work.initial(),'speed',1.6)
  s=work.tick(act(s,'play'),.75)
  s=work.restore(work.save(s));assert.equal(s.mode,'pause')
  s=act(s,'edit');assert.equal(s.selected,1)
  const old=s.poses[1].pose.bow
  s={...s,active:'bow',drag:{x:.5,y:.5,key:'bow',origin:old}}
  s=work.pointer(s,{phase:'move',x:.5,y:.21})
  assert.ok(s.poses[1].pose.bow>old)
  s=work.pointer(s,{phase:'cancel',x:.5,y:.21})
  assert.equal(s.poses[1].pose.bow,old)
  assert.equal(s.drag,null)
})
