import {taskFor} from './tasks.js'
import {gradient} from './terrain.js'
import {stops} from './layout.js'
// The distance is measured along the OSM centreline. The timetable, speed
// limits and boarding counts are for this simulated service.
const service=[
 [20,17,0],[35,9,2],[50,10,5],[40,11,5],[35,8,6],[30,17,14],
 [25,21,18],[40,13,22],[35,6,14],[30,2,11],[0,0,0]
]
export const route=[]
let aboard=0
for(const [i,[name,s]] of stops.entries()){
 const [limit,on,off]=service[i],prev=route.at(-1),v=prev?(prev.limit-1.1)/3.6:0
 const arr=prev?prev.dep+Math.round((s-prev.s)/v+.93*v+2.8):0
 route.push({name,s,arr,dep:arr+12,on,off:limit?off:aboard,aboard,limit})
 aboard+=on-off
}
export const secrets=[
 {s:2371,after:3,symbol:'K',name:'Kino Kosmos',hint:'Look for the cinema on the right'},
 {s:3035,after:5,symbol:'♜',name:'Jaani kirik',hint:'Look left for the church spire'},
 {s:3648,after:6,symbol:'V',name:'Hotel Viru',hint:'Spot the tall hotel on the right'},
 {s:4636,after:7,symbol:'Ü',name:'Tallinna Ülikool',hint:'The university is on the left'}
]
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export function clock(t){
  let n=Math.floor(18*3600+15*60+t)
  return [Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map(k=>String(k).padStart(2,'0')).join(':')
}
export const brake=1.24
export class Service {
  constructor(emit=()=>{},assist=true,origin=0,challenges=false){
    const start=route[origin]
    Object.assign(this,{time:start.arr,s:start.s,v:0,i:origin,origin,phase:'stopped',door:0,dwell:0,people:start.aboard,total:start.aboard,penalty:0,
      score:0,offset:0,assist,challenges,task:null,taskResults:[],results:[],collected:[],emit,action:0,corrected:false,closeRequested:false,catching:false,delay:0,arrival:0})
  }
  get station(){return route[this.i]}
  get left(){return this.station.s-this.s}
  get limit(){return route[Math.max(this.i-1,0)].limit}
  get stopping(){return this.v*this.v/(2*brake)}
  get toBrake(){
    // The manual cue leaves 4.7 metres for reaction and final alignment.
    return this.left-(this.assist?Math.max(8.5,this.stopping+4):this.stopping+4.7)
  }
  get secret(){return secrets.find(k=>this.s>=route[k.after].s&&this.s>k.s-210&&this.s<k.s+15&&!this.collected.includes(k.name))}
  checkTask(prev,event){
    if(!this.task)return
    const won=this.task.check(prev,event)
    if(won===undefined)return
    const result={name:this.task.name,won}
    this.taskResults.push(result);this.task=null
    if(won)this.score+=100
    this.emit('task',result)
  }
  horn(){
    let k=this.secret
    this.emit('horn')
    this.checkTask(this.s,'horn')
    if(k){
      this.collected.push(k.name);this.score+=100
      this.emit('stamp',k)
    }
  }
  doors(){
    if(this.phase==='missed'){
      this.time+=9;this.penalty+=80;this.corrected=true
      this.s=this.station.s;this.v=0;this.stop()
    }else if(this.phase==='stopped'){
      this.phase='opening';this.dwell=0;this.closeRequested=false;this.emit('opening')
    }else if(this.phase==='boarding'){
      this.closeRequested=!this.closeRequested
      this.emit('requested')
    }else if(this.phase==='ready'){
      this.phase='closing';this.emit('closing')
    }else if(this.phase==='driving' && Math.abs(this.left)<=5&&this.v<.08){
      this.stop();this.doors()
    }else this.emit('locked')
  }
  stop(){
    this.offset=-this.left;this.v=0;this.action=0;this.catching=false;this.phase='stopped'
    this.arrival=this.time;this.delay=this.time-this.station.arr
    this.checkTask(this.s,'stopped');this.emit('stopped')
  }
  finishStop(){
    const st=this.station,last=this.i===route.length-1
    let d=last?0:this.time-st.dep
    let score=Math.max(0,500-Math.round(Math.abs(this.offset)*20)-Math.round(Math.max(0,Math.abs(this.delay)-3)*6+Math.max(0,Math.abs(d)-2)*9+this.penalty))
    this.results.push({score,arr:this.delay,dep:d,error:this.offset,corrected:this.corrected})
    this.score+=score
    if(last){this.phase='finished';this.emit('finish');return}
    this.dwell=0;this.i++; this.phase='driving';this.penalty=0;this.corrected=false
    if(this.challenges)this.task=taskFor(this,Math.random()<.5?0:1)
    this.emit('depart')
  }
  tick(dt,power=0,braking=0){
    if(this.phase==='finished')return
    if(this.i!==this.origin||this.phase!=="stopped")this.time+=dt
    const st=this.station
    if(this.phase==='driving'){
      const prev=this.left
      // Engage on the stopping curve, including at the highest attainable
      // speed. Once engaged, integrate a constant-deceleration approach
      // ending at the marker. A slower tram can creep the final few metres.
      if(this.assist&&prev>=0&&this.v>.05&&prev<=Math.max(8.5,this.stopping+4))this.catching=true
      if(this.catching){
        const decel=this.v*this.v/(2*Math.max(.01,prev))
        const creep=Math.min(2.3,Math.sqrt(2*Math.max(0,prev)*.83))
        const change=this.v<creep?Math.min(creep-this.v,.82*dt):-Math.min(this.v,Math.max(.16,Math.min(1.65,decel))*dt)
        this.v+=change
        this.action=clamp(change/(dt*brake),-1,1)
      }else{
        this.action=braking?-clamp(braking,0,1):clamp(power,0,1)
        // Track gradient changes coasting and traction. Service brake
        // effort stays compensated so the B8 cue remains predictable.
        const slope=9.81*gradient(this.s)
        const coast=this.v>0?-.035-.00009*this.v*this.v-slope:0
        const traction=1.07-Math.max(0,this.v-12)*.027
        let a=this.action<0?brake*this.action:this.action>0?traction*this.action-slope:coast
        this.v=clamp(this.v+dt*a,0,70/3.6)
      }
      this.s+=this.v*dt
      this.checkTask(st.s-prev)
      if(this.v*3.6>this.limit+1)this.penalty+=dt*5
      const cue=Math.min(290,(st.s-route[this.i-1].s)*.65)
      if(prev>cue&&this.left<=cue)this.emit('approach')
      if((Math.abs(this.left)<=5 && this.v<.01)||(this.catching&&this.left<=.02&&this.v<.45))this.stop()
      else if(this.left< -5){this.v=0;this.action=0;this.phase='missed';this.checkTask(this.s,'missed');this.emit('missed')}
    }else if(this.phase==='opening'){
      this.door=Math.min(1,this.door+dt/1.15)
      if(this.door===1){this.phase='boarding';this.emit('boarding')}
    }else if(this.phase==='boarding'){
      this.dwell=Math.min(1,this.dwell+dt/6)
      if(this.dwell===1){this.people+=st.on-st.off;this.total+=st.on;this.phase='ready';this.emit('ready');if(this.closeRequested)this.doors()}
    }else if(this.phase==='closing'){
      this.door=Math.max(0,this.door-dt/1.25)
      if(this.door===0)this.finishStop()
    }
  }
}
