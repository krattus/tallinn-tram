import {nextSignal} from './signals.js'
import {yaw} from './mesh.js'
import lines from './reactions.json' with {type:'json'}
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
// Passenger zero is the straggler hurrying for the front door.
// Counts, the door incident and the actual platform animation use the same clock.
export function crossing(dwell,i,off,exiting){
 // Reserve the final slot of door one for the runner, even with four
 // rows of passengers. The next person there goes first.
 const row=Math.floor(i/6)
 const begin=off?row*.101:i===0?.637:(exiting?.313:.01)+(i%6===0?row-1:row)*.105
 return clamp((dwell-begin)/(off?.147:.343),0,1)
}
function exchange(st,people){
 return {start:people,exiting:st.limit?Math.min(people,st.off):people,on:0,off:0}
}
export class Service {
  constructor(emit=()=>{},assist=true,origin=0,challenges=false){
    const start=route[origin]
    Object.assign(this,{time:start.arr,s:start.s,v:0,i:origin,origin,phase:'stopped',door:0,dwell:0,people:start.aboard,total:start.aboard,doorOpen:false,exchange:exchange(start,start.aboard),walkers:[],
      score:0,offset:0,assist,challenges,task:null,taskResults:[],results:[],collected:[],emit,action:0,corrected:false,angry:null,stranded:null,saved:false,crash:null,risk:0,force:0,waiting:null,
      cast:Math.floor(Math.random()*24),alarm:0,speeding:0,wind:0,nextYell:0,lines:{},incidents:{reds:0,denied:0,derailed:0,skipped:0},extra:0,catching:false,delay:0,arrival:0})
  }
  get station(){return route[this.i]}
  get left(){return this.station.s-this.s}
  get limit(){return route[Math.max(this.i-1,0)].limit}
  get stopping(){return this.v*this.v/(2*brake*(this.grip||1))}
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
    if(won)this.points(100,result.name)
    this.emit('task',result)
  }
  horn(){
    let k=this.secret
    this.emit('horn')
    this.checkTask(this.s,'horn')
    if(k){
      this.collected.push(k.name);this.points(100,k.name)
      this.emit('stamp',k)
    }
  }
  get light(){return nextSignal(this.s,this.time)}
  points(delta,reason,base=false){
    this.score+=delta
    if(!base)this.extra+=delta
    if(delta)this.emit('points',{delta,reason})
  }
  yell(kind){
    if(!this.people&&kind!=='door'&&kind!=='saved')return
    const n=lines[kind].length
    const i=this.lines[kind]===undefined?Math.floor(Math.random()*n):(this.lines[kind]+1)%n
    this.lines[kind]=i;this.nextYell=this.time+3.4
    this.emit('passenger',{kind,i,text:lines[kind][i]})
  }
  doors(){
    if(this.phase==='finished')return
    if(this.phase==='driving'&&Math.abs(this.left)<=5&&this.v<.08)this.stop()
    this.doorOpen=!this.doorOpen
    const atStop=!['driving','derailed','missed'].includes(this.phase)
    if(atStop)this.phase=this.doorOpen?'opening':'closing'
    this.emit(this.doorOpen?'opening':'closing')
    if(!atStop)return
    if(this.doorOpen){
      if(this.angry){
        this.angry=null;this.saved=true
        this.yell('saved')
      }
    }else this.cutOff()
  }
  cutOff(){
    if(this.exchange.on>=this.station.on||this.angry)return
    this.angry={time:this.time,s:this.s,i:this.i,dwell:this.dwell,exiting:this.exchange.exiting}
    this.yell('door')
  }
  stop(){
    this.alarm=0;this.offset=-this.left;this.v=0;this.action=0;this.catching=false
    this.phase=this.doorOpen?'opening':'stopped'
    this.arrival=this.time;this.delay=this.time-this.station.arr
    this.checkTask(this.s,'stopped');this.emit('stopped')
  }
  finishStop(skipped=false){
    const st=this.station,last=this.i===route.length-1
    const d=last?0:this.time-st.dep,ex=this.exchange
    const unserved=st.on-ex.on+ex.exiting-ex.off
    this.stranded=ex.on<st.on?{st,s:skipped?st.s:this.s,i:this.i,dwell:this.dwell,exiting:ex.exiting}:null
    const score=skipped?0:Math.max(0,500-Math.round(Math.abs(this.offset)*20)-Math.round(Math.max(0,Math.abs(this.delay)-3)*6+Math.max(0,Math.abs(d)-2)*9))
    const earned=Math.round(score*(ex.on+ex.off)/Math.max(1,st.on+ex.exiting))
    this.results.push({score:earned,arr:this.delay,dep:d,error:this.offset,corrected:this.corrected,skipped})
    this.points(earned,st.name,true)
    if(skipped){
      this.incidents.skipped++
      this.points(-200,'Skipped '+st.name)
    }else if(unserved){
      this.incidents.denied+=st.on-ex.on
      this.points(-10*unserved,'Left in the lurch ×'+unserved)
      if(this.dwell>=.82&&ex.on===st.on-1)this.points(75,'Brutal timing')
    }else if(this.saved)this.points(50,'Second chance')
    this.emit('legDone',this.results.at(-1))
    if(last){this.phase='finished';this.emit('finish');return}
    this.dwell=0;this.i++;this.phase='driving';this.corrected=false;this.saved=false
    this.exchange=exchange(this.station,this.people)
    if(this.challenges)this.task=taskFor(this,(this.random||Math.random)()<.5?0:1)
    this.emit('depart')
  }
  recover(){
    if(this.phase==='missed'){
      this.time+=9;this.points(-80,'Repositioned');this.corrected=true
      this.s=this.station.s;this.stop()
    }else if(this.crash&&this.time-this.crash.time>=1.5){
      this.crash=null;this.risk=0;this.force=0;this.phase='driving'
      this.emit('recovered')
    }
  }
  hazards(dt,light){
    if(light){
      if(light.color==='red'&&light.d<10&&this.v<.12)this.waiting=light.s
      if(this.s>=light.s){
        if(light.color==='red'){
          this.incidents.reds++;this.points(-150,'Red light');this.yell('red')
        }else if(this.waiting===light.s)this.points(50,'Waited for green')
        this.waiting=null
      }
    }
    const km=this.v*3.6,excess=km-this.limit
    if(excess>1){
      this.speeding+=dt
      if(this.speeding>=2){this.speeding-=2;this.points(excess>15?-25:-10,'Speeding')}
    }else this.speeding=0
    if(this.door>.02&&km>1){
      if(this.wind<=0){
        this.points(-40,'Doors open');this.wind=4
        if(this.time>=this.nextYell)this.yell('wind')
      }
      this.wind-=dt
    }else this.wind=0
    // Signed curvature over a bogie-length baseline, with wrapped bearings.
    // Integrate excess lateral load to ignore short spikes in the mapped rails.
    const turn=yaw(this.s+8)-yaw(this.s-8)
    this.force=this.v*this.v*Math.atan2(Math.sin(turn),Math.cos(turn))/16
    const load=Math.abs(this.force)
    // Passengers feel sustained lateral acceleration. On straight track
    // reserve panic for extreme speed, independently of ticket penalties.
    const bend=km>=40&&excess>6&&load>=3.4
    const runaway=km>=65&&excess>=20
    this.alarm=this.people?clamp(this.alarm+dt*(bend?2.5:runaway?1:-4),0,1):0
    if((bend||runaway)&&this.alarm>=1&&this.time>=this.nextYell){
      this.yell('speed')
      this.nextYell=this.time+9
      this.alarm=0
    }
    this.risk=clamp(this.risk+dt*(excess>6&&load>5.6?(load-5.6)*.8:-1.2),0,1)
    if(this.risk>=1){
      this.crash={time:this.time,side:Math.sign(this.force),speed:km}
      this.phase='derailed';this.v=0;this.catching=false;this.action=0;this.angry=null
      this.incidents.derailed++;this.points(-500,'Off the rails')
      this.emit('derail');this.yell('crash')
    }
  }
  tick(dt,power=0,braking=0,emergency=false){
    if(this.phase==='finished')return
    if(this.i!==this.origin||this.phase!=="stopped"||power>0)this.time+=dt
    if(this.angry&&(this.time-this.angry.time>3.6||this.s-this.angry.s>1)){
      this.angry=null;this.emit('clear')
    }
    this.door=this.doorOpen?Math.min(1,this.door+dt/1.15):Math.max(0,this.door-dt/1.25)
    if(this.phase==='derailed'||this.phase==='missed')return
    if(this.phase!=='driving'&&power>0&&this.station.limit){
      if(this.doorOpen)this.cutOff()
      this.finishStop(this.dwell===0)
    }
    const st=this.station
    if(this.phase==='driving'){
      const prev=this.left,light=this.light
      // Committing to full power well above the limit overrides stop assist.
      if(emergency)this.catching=false
      const override=emergency||power===1&&this.v*3.6>this.limit+24
      if(this.assist&&!override&&prev>=0&&this.v>.05&&prev<=Math.max(8.5,this.stopping+4))this.catching=true
      if(this.catching){
        const decel=this.v*this.v/(2*Math.max(.01,prev))
        const creep=Math.min(2.3,Math.sqrt(2*Math.max(0,prev)*.83))
        const change=this.v<creep?Math.min(creep-this.v,.82*dt):-Math.min(this.v,Math.max(.16,Math.min(1.65*(this.grip||1),decel))*dt)
        this.v+=change
        this.action=clamp(change/(dt*brake),-1,1)
      }else{
        this.action=braking?-clamp(braking,0,1):clamp(power,0,1)
        // Track gradient changes coasting and traction. Service brake
        // effort stays compensated so the B8 cue remains predictable.
        const slope=9.81*gradient(this.s)
        const coast=this.v>0?-.035-.00009*this.v*this.v-slope:0
        const traction=1.07-Math.max(0,this.v-12)*.027
        let a=this.action<0?brake*(this.grip||1)*this.action:this.action>0?traction*(this.grip||1)*this.action-slope:coast
        this.v=clamp(this.v+dt*a,0,100/3.6)
      }
      this.s+=this.v*dt
      this.checkTask(st.s-prev)
      this.hazards(dt,light)
      if(this.crash)return
      const cue=Math.min(290,(st.s-route[this.i-1].s)*.65)
      if(prev>cue&&this.left<=cue)this.emit('approach')
      if((Math.abs(this.left)<=5 && this.v<.01)||(this.catching&&this.left<=.02&&this.v<.45))this.stop()
      else if(this.left< -5){
        this.checkTask(this.s,'missed')
        if(st.limit&&this.v>4)this.finishStop(true)
        else{this.v=0;this.action=0;this.phase='missed';this.emit('missed')}
      }
    }else if(this.phase==='opening'&&this.door===1){
      this.phase='boarding';this.emit('boarding')
    }else if(this.phase==='boarding'){
      if(this.refuser&&this.exchange.exiting&&this.dwell>.06){
        if(!this.holdUntil){this.holdUntil=this.time+3;this.story='refuse';this.talk=this.time;this.emit('refusing')}
        if(this.time<this.holdUntil)return
        this.refuser=false;this.holdUntil=0
      }
      this.dwell=Math.min(1,this.dwell+dt/6)
      const ex=this.exchange
      let on=0,off=0
      for(let i=0;i<st.on;i++)if(crossing(this.dwell,i,false,ex.exiting)===1)on++
      for(let i=0;i<ex.exiting;i++){
        if(crossing(this.dwell,i,true,ex.exiting)!==1)continue
        // Once both feet clear the threshold, the walk no longer depends on
        // the doors, the boarding timer or which stop is selected.
        if(i>=ex.off)this.walkers[i]={time:this.time,s:this.s,station:st.s,index:this.i}
        off++
      }
      this.total+=on-ex.on;ex.on=on;ex.off=off;this.people=ex.start+on-off
      if(this.dwell===1){this.phase='ready';this.emit('ready')}
    }else if(this.phase==='closing'&&this.door===0)this.finishStop()
  }
}
