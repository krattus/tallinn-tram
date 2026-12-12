// Two optional objectives per leg. All locations are measured along T3.
// The scheduled service and its score remain independent of these bonuses.
export const assignments=[
 [
  ['bell',200,'Tondi junction'],
  ['start',40,3,'Easy start']
 ],[
  ['roll',567,21,31,'Pedestrian crossing'],
  ['coast',80,'Save power to Tallinn-Väike']
 ],[
  ['roll',1355,33,49,'Viaduct crest'],
  ['coast',100,'Coast down the viaduct',1355,1620]
 ],[
  ['bell',2263,'Vineeri crossing'],
  ['time',3,'Kosmos arrival']
 ],[
  ['roll',2749,15,28,'Downhill crossing'],
  ['start',55,3,'Gentle start from Kosmos']
 ],[
  ['coast',85,'Coast towards Viru'],
  ['bell',3323,'City centre crossing']
 ],[
  ['start',45,2,'Standing passengers'],
  ['roll',3796,13,22,'Hobujaama approach']
 ],[
  ['bell',4214,'Narva mnt crossing'],
  ['time',2,'University arrival']
 ],[
  ['roll',4850,16,28,'Kadriorg crossing'],
  ['coast',48,'Save power to Koidula']
 ],[
  ['bell',5125,'Park crossing'],
  ['time',3,'Last stop']
 ]
]
export function taskFor(g,index){
 const [kind,target,a,b,c]=assignments[g.i-1][index]
 const name=kind==='roll'?c:kind==='start'?b:a
 const origin=g.s
 let coast=0
 const dist=()=>Math.ceil(Math.max(0,target-g.s))+' m'
 return {
  name,kind,
  prompt(){
   if(kind==='bell')return name+' · '+(g.s<target-45?'Ring bell in '+Math.ceil(target-45-g.s)+' m':'Ring bell now')
   if(kind==='roll')return name+' in '+dist()+' · '+a+'–'+b+' km/h'
   if(kind==='time')return name+' · Arrive within '+target+' s'
   if(kind==='start')return name+' · P'+a+' max for '+Math.ceil(origin+target-g.s)+' m'
   if(b&&g.s<b)return 'Viaduct · Select N in '+Math.ceil(b-g.s)+' m'
   return name+' · N for '+Math.ceil(target-coast)+' m'
  },
  // Undefined means the task is still in progress.
  check(prev,event){
   if(event==='missed')return false
   if(event==='horn'){
    if(kind==='bell'&&g.s>=target-45&&g.s<target)return true
    return
   }
   if(event==='stopped')return kind==='time'&&Math.abs(g.delay)<=target
   if(kind==='start'){
    if(g.action>a/5+.001)return false
    if(g.s-origin>=target)return true
   }
   if(kind==='roll'&&g.s>=target)return g.v*3.6>=a&&g.v*3.6<=b
   if(kind==='bell'&&g.s>=target)return false
   if(kind==='coast'){
    if(g.s<(b??0))return
    if(g.s>(c??Infinity))return false
    coast=g.action===0&&g.v>1?coast+g.s-Math.max(prev,b??0):0
    if(coast>=target)return true
   }
  }
 }
}
