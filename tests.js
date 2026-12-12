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
while(manual.v<4.6)step(manual,5)
manual.doors()
for(let i=0;i<130;i++)step(manual,0)
assert.equal(manual.door,1)
assert.equal(manual.phase,'driving')
assert.equal(manual.extra,-40)
manual.doors()
let oldV=manual.v
step(manual,-8);assert(manual.v<oldV)
manual.s=279;manual.v=1
step(manual,0)
assert.equal(manual.phase,'missed')
manual.recover()
assert.equal(manual.phase,'stopped')
assert.equal(manual.s,273)
assert(manual.corrected)
const events=[]
const wild=new Service((e,k)=>events.push([e,k]))
wild.people=wild.exchange.start=12
for(let t=0;t<4000&&!wild.crash;t++)step(wild,5)
assert.equal(wild.phase,'derailed')
assert(wild.s>200&&wild.s<250)
assert.equal(wild.incidents.reds,1)
assert.equal(wild.incidents.skipped,1)
assert.equal(wild.incidents.derailed,1)
assert(wild.score<=-850)
for(const kind of ['speed','red','crash'])assert(events.some(([e,k])=>e==='passenger'&&k.kind===kind))
const offRail=new Scene()
const moveWreck=trams(offRail)
const frozen=wild.score
wild.doors()
for(let j=0;j<180;j++)step(wild,5)
assert.equal(wild.score,frozen);assert.equal(wild.door,1)
moveWreck(wild,true)
const slipped=offRail.children[0].position.clone()
wild.recover();moveWreck(wild,true)
assert(offRail.children[0].position.distanceTo(slipped)>3)
assert.equal(wild.phase,'driving');assert.equal(wild.v,0)
assert.equal(wild.score,frozen)
const patient=new Service()
Object.assign(patient,{phase:'driving',i:1,s:196,time:34})
assert.equal(patient.light.color,'red')
for(let j=0;j<1200&&patient.s<=200;j++)step(patient)
assert(patient.s>200);assert.equal(patient.score,50)
assert.equal(patient.incidents.reds,0)
console.log('Checked unrestricted doors, overrun recovery, red lights, speeding, derailment and recovery')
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
import reactions from './src/reactions.json' with {type:'json'}
for(const [kind,lines] of Object.entries(reactions))for(let i=0;i<lines.length;i++){
 for(const lang of ['et','en']){
  if(i>=({door:5,bend:0,speed:5,red:2,wind:2,crash:2,saved:2})[kind]){assert(lines[i].every(s=>s.length));continue}
  const mp3=readFileSync('public/heckle/'+lang+'-'+kind+'-'+i+'.mp3')
  assert(mp3.length>3000&&mp3.subarray(0,3).toString()==='ID3')
 }
}
for(const reopen of [false,true]){
 const shouts=[],g=new Service((e,k)=>{if(e==='passenger')shouts.push(k.kind)})
 g.doors()
 for(let i=0;i<35;i++)step(g,0)
 g.doors()
 assert.equal(g.phase,'closing')
 assert(g.angry)
 for(let i=0;i<10;i++)step(g,0)
 if(reopen){
   g.doors()
   assert(!g.angry)
   while(g.phase!=='ready')step(g,0)
   g.doors()
 }
 while(g.phase==='closing')step(g,0)
 assert.deepEqual(shouts,reopen?['door','saved']:['door'])
 assert.equal(g.phase,'driving')
 assert.equal(g.people,reopen?17:0)
 assert.equal(g.total,g.people)
 assert.equal(g.extra,reopen?50:-170)
}
const cruel=new Service()
cruel.doors()
while(cruel.dwell<.88)step(cruel,0)
assert.equal(cruel.people,16)
cruel.doors()
while(cruel.phase==='closing')step(cruel,0)
assert.equal(cruel.extra,65)
assert.equal(cruel.incidents.denied,1)
const openRun=new Service()
openRun.doors()
while(openRun.phase!=='ready')step(openRun,0)
for(let i=0;i<100;i++)step(openRun,5)
assert.equal(openRun.phase,'driving')
assert.equal(openRun.door,1)
assert(openRun.v>.5);assert.equal(openRun.extra,-40)
console.log('Checked passenger reactions, audio, early closure, rescue, departure and timing bonus')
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

import {platformWalk} from './src/crowds.js'
for(let person=0;person<44;person++){
 let previous=platformWalk(person,0,0)
 for(let step=1;step<2400;step++){
  const next=platformWalk(person,0,.02*step)
  const dx=next.x-previous.x,dz=next.z-previous.z
  assert(Math.abs(Math.hypot(dx,dz)-.02)<.00001)
  assert((dx*Math.sin(next.heading)-dz*Math.cos(next.heading))/.02>.999)
  if(next.z<-3.2)assert(next.x<3.1)
  previous=next
 }
 assert(previous.x>8)
}
const walkOff=new Service(()=>{},true,6)
walkOff.doors()
while(walkOff.phase!=='ready')step(walkOff,0)
const departures=walkOff.walkers.map(w=>({...w}))
assert.equal(departures.length,route[6].off)
walkOff.doors()
while(walkOff.phase==='closing')step(walkOff,0)
for(let k=0;k<200;k++)step(walkOff,2)
assert.equal(walkOff.i,7)
assert.deepEqual(walkOff.walkers,departures)
console.log('Checked platform exits, facing direction and persistence after the tram leaves')
const panic=new Service()
Object.assign(panic,{phase:'driving',i:1,s:264,v:4,catching:true})
panic.tick(1/90,0,1,true)
assert.equal(panic.catching,false)
assert.equal(panic.action,-1)
assert(readFileSync('public/heckle/shut.mp3').length>5000)

// Check the actual transforms of all three articulated sections, including
// the most extreme stopping errors and the front-door straggler.
import {alightAt,boardAt,doorway,doors,sectionOf,queueAt,throughDoor} from './src/boarding.js'
import {v3} from './src/mesh.js'
import {crossing} from './src/service.js'
const boardingTram=trams(new Scene())
let pathsChecked=0
for(const station of route){
 for(let offset=-5;offset<=5;offset+=.5){
  const s=station.s+offset
  boardingTram({s,time:0,door:1,people:30},true)
  for(let i=0;i<24;i++){
   const car=boardingTram.sections[sectionOf(i)]
   const row=Math.floor(i/6)
   const queue=queueAt(station.s,s,i,i===0?2.47:1.93+Math.floor(row/2)*.39,i===0?1.69:row%2?-1.06:1.17,1.15)
   const center=-doors[i%2]
   const end=v3(1.69,.262,s+doorway(i))
   let last,entered=false
   for(let j=0;j<=80;j++){
    const pose=boardAt(car,i,queue.point,j/80)
    const local=car.worldToLocal(pose.point.clone())
    if(!j)assert(pose.point.distanceTo(queue.point)<1e-5&&local.x>1.66)
    if(local.x<1.61){
     assert(Math.abs(local.z-center)<1e-5,'Missed door '+i+' at '+station.name)
     assert(Math.sin(pose.heading)*car.matrixWorld.elements[0]+Math.cos(pose.heading)*car.matrixWorld.elements[2]<-.999)
     entered=true
    }
    if(last)assert(pose.point.distanceTo(last)<.08)
    last=pose.point
    const out=alightAt(car,i,end,j/80)
    const foot=car.worldToLocal(out.point.clone())
    if(foot.x<1.5)assert(Math.abs(foot.z-center)<1e-5)
    if(j===80)assert(out.point.distanceTo(end)<1e-6&&local.x<.5)
   }
   assert(entered)
   pathsChecked++
  }
 }
}
for(const open of [0,.1,.48,.7,.74])assert.equal(throughDoor(.94,open),0)
assert.equal(throughDoor(.79,1),.79)
assert(crossing(.66,18,false,18)>crossing(.66,0,false,18)+.25)
console.log('Checked',pathsChecked,'boarding and exit paths at 11 stops with offsets from −5 to +5 metres')

// Same low limit, same speeding points, different passenger experience.
for(const [km,people,duration,count] of [[35,10,12,0],[70,0,12,0],[70,10,.5,0],[70,10,8,1]]){
 const cries=[]
 const trip=new Service((e,k)=>{if(e==='passenger')cries.push(k.kind)})
 trip.people=people
 trip.v=km/3.6
 trip.s=30
 for(let n=0;n<duration*60;n++){trip.time+=1/60;trip.hazards(1/60,null)}
 assert.equal(cries.length,count)
 if(duration>=2)assert(trip.score<0)
}
console.log('Checked speed alarm, empty tram, short spikes and cooldown')
