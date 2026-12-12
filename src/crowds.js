import {position,rand,point} from './mesh.js'
import {back,returnStops} from './layout.js'
import {groundAt} from './terrain.js'
import {human} from './actors.js'
import {clamp} from './service.js'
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
export function crowds(scene){
 const r=rand(69),create=i=>{
  const body=human((i*7+3)%15,r())
  scene.add(body)
  return {body,phase:r()*Math.PI*2,turn:r()-.5}
 }
 const passengers=Array.from({length:48},(_,i)=>({...create(i),i:i%24,off:i>=24}))
 const pedestrians=Array.from({length:35},(_,i)=>create(i+51))
 const opposite=Array.from({length:10},(_,i)=>create(i+10))
 let clock=0
 return (g,dt)=>{
  clock+=dt
  // Idle motion continues while the service clock waits for the first door release.
  const st=g.station,stop=['driving','missed'].includes(g.phase)?st.s:g.s
  for(let {body,i:seat,off,phase,turn} of passengers){
   const i=(seat+g.i*5)%24
   body.visible=g.left<150&&g.left>=-6&&(off?g.dwell>0&&i<st.off:i<st.on)
   if(!body.visible)continue
   body.children[0].castShadow=Math.abs(g.left)<23
   const row=Math.floor(i/6),door=(i%2?-7.69:-3.03)-Math.floor(i%6/2)*10.34
   const queue=(row%2?-.91:1.02)+turn*.28
   const wait=2.06+Math.floor(row/2)*.84+Math.sin(phase)*.15
   const origin=st.s+door+queue
   const begin=off?row*.072:(st.off?.313:.01)+row*.105
   const p=clamp((g.dwell-begin)/(off?.357:.343),0,1)
   if(p===1||off&&p===0){body.visible=false;continue}
   const start=off?.49:wait,goal=off?3.67:.54
   const x=start+(goal-start)*p
   const s=off?stop+door+1.62*p*p:origin+(stop+door-origin)*Math.min(1,p*1.45)
   const step=clamp((1.56-x)*3,0,1)
   position(body,x,.262+.131*step,s)
   const move=off?1:Math.min(1,p*8)
   const look=off?Math.atan2(3.2,-3.24*p):Math.atan2(goal-start,(1-smooth(clamp((p-.48)/.26,0,1)))*(origin-stop-door)*1.45)
   const angle=i===0?-2.98+turn*.51:i===12?-1.68+turn*.44:row%2?-2.3+turn*1.78:-.79+turn*2.16
   body.rotation.y+=angle+(look-angle)*smooth(move)
   const travel=off?3.59:Math.hypot(goal-start,origin-stop-door)
   body.userData.pose(clock,phase+travel*p*5.55,move,Math.abs(g.left-door),turn*.68*(1-move))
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
