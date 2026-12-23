import assert from 'node:assert/strict'
import {encounters} from './encounters.js'

const walker = {visible:true, state:'move', x:0, z:0, yaw:0, height:1, seat:0,
  style:1, personality:'friendly', generation:1}
const life = {actors:[walker], time:0, day:1, show:false, visit:{}}
const scene = encounters(life, {player:{},speed:5}, a => !a.behindWall)
const tick = (t, z=2) => {
  life.time = t
  scene.notice({x:0,y:1.65,z},{x:0,y:0},t,18,()=>true)
}
tick(0)
assert.equal(scene.greet(walker,18), undefined)
tick(8)
assert.match(scene.greet(walker,18), /又见面/)
life.show = true
tick(15)
scene.greet(walker,20)
life.show = false
tick(25)
assert.match(scene.greet(walker,21), /花火/)
life.day++
tick(35)
assert.equal(scene.greet(walker,8), undefined)
walker.generation++
tick(45)
assert.equal(scene.greet(walker,8), undefined)
life.visit.roomNumber = 1213
assert.match(scene.greet({desk:true},23), /1213/)

walker.behindWall = true
life.cameraShot = 1
tick(46)
assert.equal(walker.poseUntil, undefined)
walker.behindWall = false
life.cameraShot++
tick(47)
assert(walker.poseUntil > life.time && !walker.shy)
walker.personality = 'quiet'
life.cameraShot++
tick(50)
assert(walker.shy)
tick(53,1.1)
assert(walker.slowUntil > life.time)
assert.match(walker.remark.text, /借过/)
console.log('Return visits, fireworks, memory expiry, reception, camera and obstruction passed')
