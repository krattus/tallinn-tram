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
