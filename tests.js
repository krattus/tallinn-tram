import assert from 'node:assert/strict'
import {Scene} from 'three'
import {Service,route,secrets} from './src/service.js'
import {point,elevation} from './src/mesh.js'
import {back,returnStops} from './src/layout.js'
import {automaticNotch,effort,notchAt,position} from './src/controller.js'
import {neighbourhoods,traffic} from './src/city.js'
import {chart} from './src/map.js'
import {trams} from './src/rolling.js'

assert.deepEqual(route.map(st=>st.name),['Tondi','Kalev','Tallinn-Väike','Vineeri','Kosmos','Vabaduse väljak','Viru','Hobujaama','Tallinna Ülikool','L. Koidula','Kadriorg'])
assert.equal(route.at(-1).s,5368)
assert.deepEqual(point(0),[-894.088,-2075.991])
assert(Math.hypot(...point(0).map((v,i)=>v-point(returnStops.at(-1)[1],back)[i]))<.65)
assert(Math.hypot(...point(5368).map((v,i)=>v-point(0,back)[i]))<.65)
assert(elevation(1400)>7&&elevation(4380,back)>7)
for(let s=0;s<5368;s++)assert(Math.abs(Math.hypot(...point(s).map((v,i)=>v-point(s+1)[i]))-1)<.02)
for(let i=-8;i<=5;i++)assert.equal(notchAt(position(i)),i)
assert(!chart(212,1).includes('NaN'))
function step(g,n=automaticNotch(g)){
 const force=effort(n)
 g.tick(1/90,Math.max(force,0),Math.max(-force,0))
}
for(const start of [0,4,5,6,7,8,9]){
 let announcements=0
 const g=new Service(k=>{if(k==='approach')announcements++},true,start)
 const t=g.time
 step(g);assert.equal(t,g.time)
 for(let j=0;j<90000&&g.phase!=='finished';j++){
  if(g.phase==='stopped'){
   assert.equal(g.station.aboard,g.people)
   g.doors()
  }
  if(g.secret){g.horn();g.horn()}
  if(g.phase==='ready'&&(g.i===10||g.station.dep-g.time<=1.25))g.doors()
  assert.notEqual(g.phase,'missed')
  step(g)
 }
 assert.equal(g.phase,'finished')
 assert.equal(g.people,0)
 assert.equal(announcements,10-start)
 assert.equal(g.results.length,11-start)
 assert(g.results.every(r=>Math.abs(r.error)<.1&&r.score===500))
 if(!start){
  assert.equal(g.collected.length,secrets.length)
  assert.equal(g.score,5900)
  console.log('Full run',g.results.length,'stops,',g.total,'passengers,',g.score,'points in',Math.round(g.time),'s')
 }
}
let manual=new Service(()=>{},false)
manual.doors()
for(let i=0;i<900;i++){if(manual.phase==='ready')manual.doors();step(manual,0)}
assert.equal(manual.phase,'driving')
manual.doors()
assert.equal(manual.door,0)
while(manual.v<4.6)step(manual,5)
let oldV=manual.v
step(manual,-8);assert(manual.v<oldV)
while(manual.phase==='driving')step(manual,5)
assert.equal(manual.phase,'missed')
manual.doors()
assert.equal(manual.phase,'stopped')
assert.equal(manual.s,273)
assert(manual.corrected)
console.log('Passed the start, interlock, announcement, braking, timing, stamp and overrun checks')
const scene=new Scene(),stream=neighbourhoods(scene),cars=traffic(scene),tram=trams(scene)
const checked=new WeakSet()
let count=0
for(let s=0;s<5420;s+=80){
 const g={s,time:s/7,door:0}
 stream(s);cars(g);tram(g,true)
 scene.updateMatrixWorld()
 scene.traverse(o=>{
  assert(o.matrixWorld.elements.every(Number.isFinite))
  if(o.geometry&&!checked.has(o.geometry)){
   checked.add(o.geometry)
   for(let a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite))
   count++
  }
 })
}
console.log('Checked',count,'meshes across all districts and both running directions')

import {readFileSync} from 'node:fs'
import {decodeBuildings} from './src/buildings.js'
import {groundAt} from './src/terrain.js'
assert(groundAt(...point(2463))>groundAt(...point(3494))+12)
const model=JSON.parse(readFileSync('public/oldtown/index.json'))
assert.equal(model.chunks.length,30)
let triangles=0,images=0
for(let i=0;i<30;i++){
 const list=decodeBuildings(i,readFileSync('public/oldtown/'+i+'.bin'))
 assert.equal(list.length,model.chunks[i][3])
 for(let j=0;j<model.chunks[i][2];j++){
  assert.equal(readFileSync('public/oldtown/'+i+'-'+j+'.webp').toString('ascii',8,12),'WEBP')
  const uv=list[j].getAttribute('uv'),rect=list[j].getAttribute('region')
  assert.equal(uv.count,list[j].getAttribute('position').count)
  assert(uv.array.every(Number.isFinite))
  assert.equal(!!rect,j>=model.chunks[i][2]-model.chunks[i][4])
  if(rect){
   assert.equal(rect.count,uv.count)
   for(let k=0;k<rect.count;k++)assert(rect.getX(k)<rect.getZ(k)&&rect.getY(k)<rect.getW(k))
  }
  images++
 }
 for(let g of list){
  const positions=g.getAttribute('position')
  assert(positions.array.every(Number.isFinite))
  assert(g.index.array.every(k=>k<positions.count))
  triangles+=g.index.count/3
  g.dispose()
 }
}
console.log('Checked',triangles,'city triangles and',images,'texture atlases across all 30 sections')

import {readModels} from './src/actors.js'
for(const [name,total] of [['people',15],['cars',6]]){
 const list=readModels(readFileSync('public/street/'+name+'.bin'))
 assert.equal(list.length,total*2)
 assert.equal(readFileSync('public/street/'+name+'.webp').toString('ascii',8,12),'WEBP')
 list.forEach((geo,i)=>{
  assert(geo.attributes.position.array.every(Number.isFinite))
  assert(geo.index.array.every(k=>k<geo.attributes.position.count))
  assert.equal(geo.attributes.normal.count,geo.attributes.position.count)
  assert.equal(geo.attributes.uv.count,geo.attributes.position.count)
  assert(geo.attributes.uv.normalized)
  if(i%2)assert(geo.index.count>=list[i-1].index.count)
  geo.dispose()
 })
 console.log('Checked both levels of detail for',total,name,'models')
}

// Verify every walking loop in world coordinates, including the return leg,
// entry to each turn, and the frame where the loop wraps.
import {footpaths,walkAt} from './src/crowds.js'
assert(footpaths.length>200)
for(const path of footpaths){
 const {s,straight,half}=path,lap=2*half,step=.02
 assert(straight>0&&Number.isFinite(half))
 function check(d){
  const a=walkAt(path,d),b=walkAt(path,d+step)
  const dx=b.x-a.x,dz=a.n-b.n,moved=Math.hypot(dx,dz)
  assert(Math.abs(moved-step)<.00001,'Stalled or discontinuous walk near '+s)
  const alignment=(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw))/moved
  assert(alignment>.999,'Sideways or backward walk near '+s)
 }
 for(let d=0;d<lap;d+=.1)check(d)
 for(let d of [straight,half,half+straight,lap])check(d-step/2)
}
console.log('Checked facing direction and continuous movement on',footpaths.length,'walking loops')

import {gradient,railHeight} from './src/terrain.js'
import {heightProfile} from './src/map.js'
import {paths,seatCar} from './src/traffic.js'
import {Group,Vector3} from 'three'
// Regressions against 1 m ground and surface rasters, in metres.
const measured=[21.37,26.62,22.28,17.42,23.89,17.79,6.78,4.28,2.56,3.20,5.52]
for(const [i,{s}] of route.entries()){
 assert(Math.abs(railHeight(s)-measured[i])<.09)
 for(const lang of ['en','et']){
  const audio=readFileSync('public/pa/'+lang+'-'+i+'.mp3')
  assert(audio.byteLength>10000&&audio.subarray(0,3).toString()==='ID3')
 }
}
assert(Math.abs(railHeight(1355)-29.15)<.1)
assert(Math.abs(railHeight(4372,back)-railHeight(1355))<.1)
assert(gradient(1200)>.034 && gradient(1500)<-.034)
assert(heightProfile(1355).includes('29.1 m'))
for(const [path,last] of [[undefined,5368],[back,5343]])for(let s=0;s<=last;s++){
 assert(Math.abs(gradient(s,path))<.05)
 assert(Math.abs(railHeight(s+.5,path)-railHeight(s,path))<.026)
}
console.log('Checked both elevation profiles, bridge ramps, station heights and bilingual audio files')
for(const s of [1200,1500]){
 const g=new Service(()=>{},true,3)
 Object.assign(g,{s,v:10,phase:'driving'})
 step(g,0)
 assert(s===1200?g.v<10:g.v>10)
}
for(const kmh of [5,15,30,50,70]){
 const g=new Service(()=>{},true,3)
 Object.assign(g,{phase:'driving',v:kmh/3.6})
 g.s=g.station.s-g.stopping-5
 for(let i=0;i<3600&&g.phase==='driving';i++)step(g,5)
 assert(g.phase==='stopped'&&Math.abs(g.offset)<.1,'Automatic stop at '+kmh)
}
for(const cancel of [false,true]){
 const g=new Service()
 g.doors()
 while(g.phase==='opening')step(g,5)
 g.doors()
 if(cancel)g.doors()
 while(g.phase==='boarding'){
  assert.equal(g.v,0);assert.equal(g.door,1)
  step(g,5)
 }
 assert.equal(g.phase,cancel?'ready':'closing')
 assert.equal(g.people,route[0].on)
}
console.log('Checked grade effects, assisted stops up to 70 km/h and deferred door closing')
const testCar=new Group()
for(const path of paths){
 let prev
 for(let m=3;m<path.length-3;m+=.5){
  seatCar(testCar,path,m)
  const p=testCar.position
  assert(testCar.scale.equals(new Vector3(1,1,1)))
  if(prev)assert(Math.abs(p.distanceTo(prev)-.5)<.01)
  for(const k of [-1,1])for(const side of [-1,1]){
   const wheel=testCar.localToWorld(new Vector3(.82*side,0,1.41*k))
   const road=path.center(path.station(m+k*1.41),-.82*side*path.dir)
   assert(Math.abs(wheel.y-road.y)<.08)
  }
  prev=p.clone()
 }
}
console.log('Checked vehicle scale, motion and wheel contact at half-metre intervals')

import {assignments,taskFor} from './src/tasks.js'
assert.equal(assignments.flat().length,20)
for(let i=1;i<route.length;i++)for(const choice of [0,1]){
 const g=new Service(()=>{},true,i-1,true)
 g.i=i;g.phase='driving'
 g.task=taskFor(g,choice)
 const [kind,mark,a,b]=assignments[i-1][choice]
 const prev=g.s
 assert(g.task.prompt().length>5)
 if(kind==='bell'){
   g.s=mark-18;g.horn();g.horn()
 }else if(kind==='roll'){
   g.v=(a+b)/7.2;g.s=mark;g.checkTask(prev)
 }else if(kind==='start'){
   g.s+=mark;g.action=.2;g.checkTask(prev)
 }else if(kind==='coast'){
   g.s=(b??prev)+mark;g.v=9;g.checkTask(prev)
 }else{
   g.s=g.station.s;g.time=g.station.arr;g.stop()
 }
 assert.equal(g.taskResults.length,1)
 assert(g.taskResults[0].won&&g.score>=100)
}
console.log('Checked all 20 optional challenges')
