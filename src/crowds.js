import {boardAt,alightAt,sectionOf,throughDoor,doorway,queueAt} from './boarding.js'
import {position,rand,point,v3,yaw} from './mesh.js'
import {back,returnStops} from './layout.js'
import {groundAt} from './terrain.js'
import {human} from './actors.js'
import {clamp,crossing} from './service.js'
import locations from '../public/street/locations.json' with {type:'json'}

const smooth=t=>t*t*(3-2*t)
const stops=returnStops.slice(1,-1).map(([,s])=>{
 const [x,n]=point(s,back)
 return {s,x,n}
})

// Follow the two sides of a narrow loop with a half-circle at each end.
// Distance is in metres along the loop, including both turns.
const radius=.36
export const footpaths=locations.walks.map(([s,[x,n],[endX,endN]])=>{
 const dx=endX-x,dn=endN-n,length=Math.hypot(dx,dn)
 const straight=length-2*radius
 return {s,x,n,ux:dx/length,un:dn/length,yaw:Math.atan2(dx,-dn),
         straight,half:straight+Math.PI*radius}
})
export function walkAt(path,distance){
 const {x,n,ux,un,yaw,straight,half}=path
 const q=distance%(2*half),backward=q>=half
 const u=backward?q-half:q
 const turn=Math.max(0,u-straight)/radius
 const forward=Math.min(u,straight)+radius*Math.sin(turn)
 const along=radius+(backward?straight-forward:forward)
 const across=(backward?-1:1)*radius*Math.cos(turn)
 // People face local +Z. Map north points towards world -Z.
 return {x:x+ux*along+un*across,n:n+un*along-ux*across,
         yaw:yaw+(backward?Math.PI:0)+turn}
}
// Distances measured from the door sill. Two tangent quarter-circles lead
// into the clear lane in front of the shelter and around the end railing.
export function platformWalk(i,offset,metres){
 const start=doorway(i)+offset,lane=2.92+.135*Math.sin(i*2.41)
 const r=.65,turn=r*Math.PI/2,corner=Math.max(2.24,start+r*2+.08)
 const d=metres-(lane-r-1.69)
 if(d<=0)return {x:1.69+metres,z:start,heading:Math.PI/2}
 if(d<turn){
  const a=d/r
  return {x:lane-r+r*Math.sin(a),z:start+r*(1-Math.cos(a)),heading:Math.PI/2+a}
 }
 const remaining=d-turn-(corner-start-2*r)
 if(remaining<0)return {x:lane,z:start+r+d-turn,heading:Math.PI}
 if(remaining<turn){
  const a=remaining/r
  return {x:lane+r*(1-Math.cos(a)),z:corner-r+r*Math.sin(a),heading:Math.PI-a}
 }
 return {x:lane+r+remaining-turn,z:corner,heading:Math.PI/2}
}
function face(body,target,amount){
 const diff=target-body.rotation.y
 body.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*amount
}
export function crowds(scene,sections){
 const r=rand(69),create=i=>{
  const body=human((i*7+3)%15,r())
  scene.add(body)
  return {body,phase:r()*Math.PI*2,turn:r()-.5}
 }
 const passengers=Array.from({length:24},(_,i)=>({...create(i),i}))
 // Keep the same articulated actor from approach through the reaction.
 const leads=[human(4,.39),human(13,.71)]
 for(const body of leads)scene.add(body)
 const leaving=[]
 const pedestrians=Array.from({length:35},(_,i)=>create(i+51))
 const opposite=Array.from({length:10},(_,i)=>create(i+10))
 // A late arriver at the leading door stays visible after the tram departs.
 let clock=0
 return (g,dt)=>{
  clock+=dt
  // Idle motion continues while the service clock waits for the first door release.
  const st=g.station,stop=['driving','missed','derailed'].includes(g.phase)?st.s:g.s
  const angry=g.angry
  const waiting=g.stranded&&Math.abs(g.s-g.stranded.st.s)<80?g.stranded:null
  const offset=(g.cast+(waiting?.i??g.i)*7)%24
  const lead=passengers[(24-offset)%24],leadPhase=lead.phase
  lead.body.visible=false
  const late=leads[offset%2]
  leads[1-offset%2].visible=false
  const elapsed=angry?g.time-angry.time:-1
  const reaction=phase=>elapsed<0?-1:elapsed-.16-.065*phase
  const p=crossing(g.dwell,0,false,g.exchange.exiting)
  late.visible=!!angry||!!waiting||!!(st.on&&g.left<120&&g.left>=-5&&p<1)
  if(late.visible){
   const t=angry?g.time-angry.time:0
   const first=waiting?.st.s??st.s
   const z=angry?.s??waiting?.s??stop
   const spot=queueAt(first,z,0,2.47,1.69,g.time-g.arrival)
   const progress=angry?crossing(angry.dwell,0,false,angry.exiting):p
   const retreat=waiting?1:smooth(clamp((t-.32)/.83,0,1))
   // Reverse only far enough to clear the sill, then step back on the platform.
   const boarding=angry&&!waiting?Math.min(progress,.61+Math.max(0,progress-.61)*(1-smooth(clamp(t/.32,0,1))))*(1-smooth(clamp((t-.28)/.84,0,1))):waiting?0:throughDoor(progress,g.door)
   const move=Math.min(1,boarding*9)
   late.position.copy(spot.point)
   late.rotation.y=yaw(spot.s)-2.38
   face(late,yaw(spot.s)+(spot.distance>0?Math.PI:0),spot.walk)
   let travel=0
   if(boarding>0&&!waiting){
    const path=boardAt(sections[0],0,late.position,boarding)
    late.position.copy(path.point)
    face(late,path.heading,smooth(move))
    travel=path.travel
   }
   if(retreat){
    const end=waiting?.s??z
    late.position.lerp(v3((angry?.exiting||waiting?.exiting)?3.76:2.89,.262,end-1.85),retreat)
    face(late,yaw(end-1.85)-2.32,retreat)
   }
   // Limit root yaw and foot speed during reversals, including an immediate rescue.
   const prior=late.userData.last
   if(prior&&prior.station===first&&Math.abs(g.time-prior.time)<.24){
    const target=late.rotation.y,delta=Math.atan2(Math.sin(target-prior.yaw),Math.cos(target-prior.yaw))
    late.rotation.y=prior.yaw+clamp(delta,-dt*4.2,dt*4.2)
    const gap=prior.pos.distanceTo(late.position)
    if(gap>.001)late.position.lerp(prior.pos,Math.max(0,1-dt*(boarding>.6?4.9:2.65)/gap))
   }
   late.userData.last={pos:late.position.clone(),yaw:late.rotation.y,station:first,time:g.time}
   late.children[0].castShadow=true
   late.userData.pose(clock,leadPhase+(Math.abs(spot.distance)+travel)*5.55,Math.max(spot.walk,move,4*retreat*(1-retreat)),Math.abs(z-g.s),-.13,reaction(0)-.45)
  }
  const ex=g.exchange
  // Each exiting person keeps the same body and gait after departure.
  while(leaving.length<Math.max(g.walkers.length,ex.exiting))leaving.push(create(leaving.length+24))
  leaving.forEach(({body,phase,turn},i)=>{
   const old=g.walkers[i]
   const clear=old&&Math.abs(old.station-g.s)<75
   const progress=i<ex.exiting?crossing(g.dwell,i,true,ex.exiting):0
   const p=throughDoor(progress,g.door)
   body.visible=!!clear||p>0
   if(!body.visible)return
   let s=stop+doorway(i),travel=1.2*p
   if(clear){
    const metres=(g.time-old.time)*(1.34+.08*turn)
    const path=platformWalk(i,old.s-old.station,metres)
    const x=path.x
    s=old.station+path.z;travel=1.2+metres
    if(x>8){body.visible=false;return}
    position(body,x,.262-.33*smooth(clamp((x-4.48)/.6,0,1)),s)
    body.rotation.y+=path.heading
   }else{
    const path=alightAt(sections[sectionOf(i)],i,v3(1.69,.262,s),p)
    body.position.copy(path.point)
    body.rotation.y=path.heading
   }
   body.children[0].castShadow=Math.abs(g.s-s)<26
   body.userData.pose(clock,phase+travel*5.55,1,Math.abs(g.s-s),.12*turn)
  })
  for(let {body,i:seat,phase,turn} of passengers){
   const i=(seat+offset)%24
   if(i===0)continue
   if(waiting){
    body.visible=i>0&&i<waiting.st.on&&crossing(waiting.dwell,i,false,waiting.exiting)<1
    if(body.visible){
     const row=Math.floor(i/6)
     const {point,s}=queueAt(waiting.st.s,waiting.s,i,2.04+Math.floor(row/2)*.39+Math.sin(phase)*.105,(row%2?-.91:1.02)+turn*.28,2)
     body.position.copy(point)
     body.rotation.y=yaw(s)-1.52+turn*.58
     body.userData.pose(clock,phase,0,Math.abs(g.s-s),turn*.65,reaction(phase))
    }
    continue
   }
   body.visible=g.left<150&&g.left>=-6&&i>0&&i<st.on
   if(!body.visible)continue
   body.children[0].castShadow=Math.abs(g.left)<23
   const row=Math.floor(i/6),door=doorway(i)
   const queue=(row%2?-.91:1.02)+turn*.28
   const wait=2.04+Math.floor(row/2)*.39+Math.sin(phase)*.105
   const spot=queueAt(st.s,stop,i,wait,queue,g.time-g.arrival)
   const progress=crossing(g.dwell,i,false,ex.exiting)
   if(progress===1){body.visible=false;continue}
   const p=throughDoor(progress,g.door)
   const move=Math.min(1,p*9)
   body.position.copy(spot.point)
   body.rotation.y=yaw(spot.s)+(i===12?-1.68+turn*.44:row%2?-2.3+turn*1.78:-.79+turn*2.16)
   face(body,yaw(spot.s)+(spot.distance>0?Math.PI:0),spot.walk)
   let travel=0
   if(p>0){
    const path=boardAt(sections[sectionOf(i)],i,body.position,p)
    body.position.copy(path.point)
    face(body,path.heading,smooth(move))
    travel=path.travel
   }
   body.userData.pose(clock,phase+(Math.abs(spot.distance)+travel)*5.55,Math.max(spot.walk,move),Math.abs(g.left-door),turn*.68*(1-move),reaction(phase))
  }
  const [x,n]=point(g.s)
  const near=stops.find(p=>Math.hypot(p.x-x,p.n-n)<146)
  opposite.forEach(({body,phase,turn},i)=>{
   body.visible=!!near
   if(!near)return
   position(body,2.16+.52*Math.sin(phase),.26,near.s-2.1-i*2.52+turn,back)
   body.rotation.y-=1.61+turn*1.66
   body.userData.pose(clock,phase,0,Math.hypot(near.x-x,near.n-n),.46*turn)
  })
  // Keep the same pedestrian on each footpath as the camera passes.
  const busy=new Set()
  for(const actor of pedestrians){
   if(actor.path&&Math.abs(actor.path.s-g.s)<170)busy.add(actor.path)
   else {actor.path=null;actor.body.visible=false}
  }
  for(const path of footpaths){
   if(Math.abs(path.s-g.s)>164||busy.has(path))continue
   const free=pedestrians.find(p=>!p.path)
   if(!free)break
   free.path=path
  }
  for(const {path,body,phase,turn} of pedestrians){
   if(!path)continue
   const travel=clock*(1.24+turn*.48)
   const {x:e,n:N,yaw}=walkAt(path,travel+phase*8)
   body.visible=true
   body.position.set(e,groundAt(e,N)-.095,-N)
   body.rotation.y=yaw
   body.userData.pose(clock,phase+travel*5.72,.94,Math.hypot(x-e,n-N))
  }
 }
}
