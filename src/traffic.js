// Offsets in millimetres, validated against the swept body of each vehicle.
// The return lane stops before it intersects the branch to the depot.
import lanes from '../public/street/lanes.json' with {type:'json'}
import {rand,v3} from './mesh.js'
import {groundAt} from './terrain.js'
import {vehicle} from './actors.js'
import streets from '../public/streets.json' with {type:'json'}

export const paths=lanes.routes.map(([start,offsets],i)=>{
 const dir=i?-1:1,end=start+offsets.length-1
 const distance=[0]
 let last
 function offset(s){
   const u=Math.max(0,Math.min(s-start,offsets.length-1)),k=Math.floor(u)
   return dir*.001*(offsets[k]+(u-k)*((offsets[k+1]??offsets[k])-offsets[k]))
 }
 function center(s,dx=0){
   const p=v3(offset(s)+dx,-.066,s)
   // At abutments a carriageway can sit on either the street or the deck.
   p.y=Math.max(p.y,groundAt(p.x,-p.z)-.063)
   return p
 }
 for(let s=start;s<=end;s++){
   const p=center(s)
   if(last)distance.push(distance.at(-1)+p.distanceTo(last))
   last=p
 }
 function station(m){
   let a=0,b=distance.length-1
   const z=dir===1?m:distance[b]-m
   while(b-a>1){
     const j=(a+b)>>1
     if(distance[j]<z)a=j
     else b=j
   }
   return start+a+(z-distance[a])/(distance[b]-distance[a])
 }
 return {start,end,dir,offset,center,station,length:distance.at(-1)}
})
// Sample the surface under the four wheels. Align the body to road grade
// and crossfall without changing its size or exaggerating sharp turns.
function place(car,forward,rear,right,left){
 car.position.copy(forward).lerp(rear,.5)
 car.position.y=Math.max(car.position.y,(right.y+left.y)*.5)+.011
 car.lookAt(forward.clone().sub(rear).add(car.position))
 car.rotateZ(Math.atan2(left.y-right.y,1.64))
}
export function seatCar(car,path,m){
 const at=(d,x=0)=>path.center(path.station(m+d),x*path.dir)
 place(car,at(1.41),at(-1.41),at(0,.82),at(0,-.82))
}
export function traffic(scene){
 const randCar=rand(725)
 const parking=lanes.parked.map(i=>{
   const [s,x,n,angle]=streets.cars[i],dx=Math.sin(angle),dn=Math.cos(angle)
   const car=vehicle(Math.floor(5*randCar()))
   function at(u,d=0){
     const X=x+dx*u+dn*d,N=n+dn*u-dx*d
     return car.position.clone().set(X,groundAt(X,N)-.071,-N)
   }
   place(car,at(1.41),at(-1.41),at(0,.82),at(0,-.82))
   scene.add(car)
   return {s,car}
 })
 const groups=paths.map(path=>{
   const count=Math.ceil(path.length/87)
   const cars=Array.from({length:count},(_,i)=>{
     const car=vehicle(i%17===1?5:Math.floor(5*randCar()))
     scene.add(car)
     return {car,initial:(i+.1+randCar()*.67)*path.length/count}
   })
   return {path,cars}
 })
 let game
 return (g,dt=0)=>{
   for(const {s,car} of parking)car.visible=Math.abs(g.s-s)<305
   for(const {path,cars} of groups){
     const {length,station,start,end,dir}=path
     const inlet=dir>0?start:end,outlet=dir>0?end:start
     if(g!==game){
       for(const c of cars){c.m=c.initial;c.v=8.96}
     }
     // New traffic enters beyond the view distance. In view, vehicles
     // slow into a queue at the end of the street instead of disappearing.
     const visibleEnd=Math.abs(g.s-outlet)<350
     const visibleStart=Math.abs(g.s-inlet)<350
     let limit=visibleEnd?length-4:Infinity
     cars.sort((a,b)=>b.m-a.m)
     for(const c of cars){
       if(c.m<0&&visibleStart){c.car.visible=false;continue}
       const speed=Math.min(8.96,Math.sqrt(4*Math.max(0,limit-c.m)))
       c.v=Math.min(speed,c.v+dt*1.85)
       c.m=Math.min(limit,c.m+dt*c.v)
       if(c.m>=length)c.m-=length
       else if(c.m>=0)limit=c.m-8.3
       if(c.m<3||c.m>length-3){
         c.car.visible=false
         if(visibleStart&&c.m<3)c.m=-3
         continue
       }
       c.car.visible=Math.abs(g.s-station(c.m))<310
       if(c.car.visible)seatCar(c.car,path,c.m)
     }
   }
   game=g
 }
}
