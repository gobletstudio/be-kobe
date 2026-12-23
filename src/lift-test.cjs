// Integration checks for all three cars and the complete 12F circulation loop.
// Run from this directory with node lift-test.cjs. LIFT_SHOTS=1 adds local
// review images in the operating system's temporary directory.
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { chromium } = require('playwright-core')
const { buildSync } = require('esbuild')
const contents = `
import * as T from 'three'
import {makeHotelVisit} from './hotel-visit.js'
import {makeSkywalkLifts} from './skywalk-lifts.js'
import {makeHotel} from './hotel.js'
import {hotelPoint,insidePoint,floors,liftPlan} from './hotel-plan.js'
const visit = makeHotelVisit({ding(){}})
const outer = makeHotel()
const scene = new T.Scene()
for(const obj of [outer,visit.group]){
  obj.rotation.y=0
  obj.position.set(0,0,0)
  scene.add(obj)
}
scene.background=new T.Color(0x94a3b9)
const lifts=visit.group.children.filter(o=>o.name.startsWith('Guest lift'))
const check=(test,msg)=>{if(!test)throw Error(msg)}
const player=(x,z,i)=>hotelPoint(x,z,floors[i]+1.62)
const blocked=(x,z,i)=>{const p=player(x,z,i);return !!visit.blocked(p.x,p.z,p.y,false)}
const advance=(p,n)=>{for(let j=0;j<n;j++)visit.update(p,1/30,()=>{})}
window.test=()=>{
  check(lifts.length===3,'missing lift')
  const origin=player(2.8,-21,0)
  advance(origin,1)
  scene.updateMatrixWorld()
  // A visible edge must have one nearest surface. Ties make per-pixel
  // depth depend on GPU rounding and on which finish is drawn first.
  function oneFace(root,x,y,z,dx,dy,dz,distance,label){
    const ray = new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz),0,distance)
    const hits = ray.intersectObject(root,true)
    check(hits.length===1,label+' has '+hits.length+' faces')
  }
  for (const x of liftPlan.centers) {
    for(const y of floors){
      oneFace(visit.group,x+.005,y+1.325,liftPlan.front-.107,-1,0,0,.009,'landing edge')
    }
    oneFace(visit.group,x+.005,floors[0]+1.325,liftPlan.front-.159,-1,0,0,.009,'cab edge')
    oneFace(visit.group,x+.13,floors[1]+.1,liftPlan.front+.114,0,-1,0,.103,'12F carpet')
  }
  const publicCars=new T.Group()
  makeSkywalkLifts(publicCars,()=>{})
  publicCars.updateMatrixWorld()
  for (const s of [-1,1])
    oneFace(publicCars,149.5+s*.649,.854,57.34,0,0,1,.12,'public lift band')
  // Check the usable volume of each moving cabin against all fixed
  // building geometry. Each slab is batched into the larger facade mesh.
  const probes=[]
  scene.traverse(o=>{
    if(!o.isMesh)return
    for(let a=o;a;a=a.parent)if(lifts.includes(a))return
    const {position}=o.geometry.attributes,index=o.geometry.index
    const pos=new T.Vector3(),bounds=new T.Box3()
    const count=index?.count||position.count
    for(let i=0;i<count;i+=3){
      bounds.makeEmpty()
      for(let j=0;j<3;j++){
        const k=index?index.getX(i+j):i+j
        bounds.expandByPoint(pos.fromBufferAttribute(position,k).applyMatrix4(o.matrixWorld))
      }
      if(bounds.max.z<-29.7||bounds.min.z>-27.17||bounds.max.y<8.17||bounds.min.y>37.67)continue
      for (const x of liftPlan.centers){
        if(bounds.max.x<x-1.31||bounds.min.x>x+1.31)continue
        if(probes.length<8) probes.push([o.name||o.parent.name,bounds.min.toArray(),bounds.max.toArray()])
      }
    }
  })
  check(!probes.length,'Shaft intrusion '+JSON.stringify(probes))
  for (const [index,x] of liftPlan.centers.entries()){
    for(const from of [0,1]){
      const p=player(x,-25.48,from)
      advance(p,23)
      const leaves=lifts[index].children.filter(o=>o.isGroup)
      check(leaves.length===2,'car door leaves missing')
      const offsets=leaves.map(o=>o.position.x)
      check(offsets[0]<-1 && offsets[1]>1,'doors not open')
      for(const delta of [-.01,.01,-.02,.02]){
        advance(player(x,(from?-24.86:-23.74)+delta,from),1)
        check(leaves.every((leaf,j)=>leaf.position.x===offsets[j]),'door chatter at call boundary')
      }
      for(let k=0;k<75;k++){
        advance(p,1)
        check(leaves.every((leaf,j)=>leaf.position.x===offsets[j]),'door flicker after opening')
      }
      check(!blocked(x,-27.1,from),'call did not clear threshold')
      check(blocked(x+.8,-27.1,from),'wall lost')
      const call=visit.nearby(p)
      check(call?.hotel==='lift'&&call.label.startsWith('ABC'[index]),'wrong car '+JSON.stringify(call))
      visit.use(p)
      for(let step=0;step<218;step++){
        advance(p,1)
        const lift=lifts[index]
        check(Math.abs(lift.position.y+1.62-p.y)<1e-5,'camera detached')
        if(step>70&&step<180){
          check(lift.visible,'invisible in transit')
          check(leaves.every(leaf=>Math.abs(leaf.position.x)<=.352),'moving car doors open')
        }
      }
      const q=insidePoint(p.x,p.z)
      check(!visit.moving&&Math.abs(q.x-x)<1e-5&&Math.abs(q.z+28.77)<1e-5&&Math.abs(p.y-floors[1-from]-1.62)<1e-5,'wrong arrival')
      for(let z=-28.77;z<-25.4;z+=.05)check(!blocked(x,z,1-from),'blocked exit '+[x,z,1-from])
      advance(origin,30)
    }
  }
  const loop=[[-10.42,-25.55],[10.42,-25.55],[10.42,-50.65],[-10.42,-50.65],[-10.42,-25.55]]
  let distance=0
  for(let i=1;i<loop.length;i++){
    const [x,z]=loop[i-1],[X,Z]=loop[i]
    distance+=Math.hypot(x-X,z-Z)
    for(let j=0;j<=400;j++)
      check(!blocked(x+(X-x)*j/400,z+(Z-z)*j/400,1),'corridor obstruction '+i+':'+j)
  }
  for (let x=-11.8;x<11.8;x+=.05){
    check(blocked(x,-24.1,1),'unlocked park door')
    check(blocked(x,-52.1,1),'unlocked ocean door')
  }
  for(let z=-52.05;z<-24.1;z+=.05)for(const x of [-11.9,11.9])
    check(blocked(x,z,1),'unlocked wing door')
  const suite=player(-4,-25.31,1)
  visit.use(suite)
  advance(suite,24)
  check(!blocked(-4,-24.1,1),'1206 failed to open')
  const ocean=player(10.59,-50.81,1)
  visit.use(ocean)
  advance(ocean,24)
  check(!blocked(10.59,-52.1,1)&&blocked(-4,-24.1,1),'1213 entry or 1206 auto-close failed')
  return 'Clear shafts, six rides, '+distance.toFixed(2)+' metre loop, both guest rooms accessible'
}
window.shots=()=>{
  const renderer=new T.WebGLRenderer({antialias:true})
  renderer.setSize(1120,648)
  const camera=new T.PerspectiveCamera(67,1120/648,.037,500)
  const images={}
  function shot(id,x,z,i,tx,tz,y=1.62,ty=1.38,ride=0){
    const p=player(x,z,i)
    advance(p,30)
    if(ride){visit.use(p);advance(p,ride)}
    const q=insidePoint(p.x,p.z)
    camera.position.set(q.x,p.y-1.62+y,q.z)
    camera.lookAt(tx,p.y-1.62+ty,tz)
    renderer.render(scene,camera)
    images[id]=renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]
    if(ride)advance(p,220)
  }
  shot('bank',2.8,-21.52,0,2.8,-27)
  shot('doors',.8,-25.4,1,2.8,-27)
  shot('open',1.55,-25.35,1,2.8,-27)
  shot('arrival',2.8,-28.77,1,2.8,-24.1)
  shot('carclose',5.76,-25.4,0,5.76,-27,1.62,1.34,57)
  shot('wing',-10.4,-25.63,1,-10.4,-40.34)
  shot('front',3.2,-25.65,1,-6,-25.45)
  shot('suite',-4.47,-26.31,1,-4.53,-24.1)
  shot('car',-.16,-25.55,0,-.16,-27,1.62,1.36,123)
  return images
}
`
const program = buildSync({ stdin: { contents, resolveDir: __dirname }, bundle: true, write: false, target: 'es2020' })
  .outputFiles[0].text
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--enable-webgl', '--enable-gpu', '--use-angle=d3d11'],
  })
  try {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.error(e))
    await page.addScriptTag({ content: program })
    if (process.env.LIFT_SHOTS) {
      const images = await page.evaluate(() => window.shots())
      for (const [name, img] of Object.entries(images))
        fs.writeFileSync(path.join(os.tmpdir(), 'lift51-' + name + '.jpg'), Buffer.from(img, 'base64'))
    }
    console.log(await page.evaluate(() => window.test()))
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
