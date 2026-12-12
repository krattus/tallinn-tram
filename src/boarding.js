import {v3} from './mesh.js'

// Same local coordinates as the carriage mesh. Local +X points out onto the
// platform and +Z runs towards the rear. Each carriage has its own heading.
export const unit=10.34
export const doors=[-3.03,-7.69]
export const sectionOf=i=>Math.floor(i%6/2)
export const doorway=i=>doors[i%2]-sectionOf(i)*unit

const clamp=t=>Math.max(0,Math.min(t,1))
const smooth=t=>t*t*(3-2*t)

// When a door reverses, an unfinished crossing retraces the same path. Get
// completely clear of the opening before the sliding leaves reach the rider.
export function throughDoor(progress,open){
 return progress*smooth(clamp((open-.74)/.26))
}

// When the driver misses the marker, shuffle the queue along the platform
// before approaching the tram. This also handles curved platforms where the
// extended plane of the last car can cut across the original waiting area.
export function queueAt(station,stop,i,x,offset,elapsed){
 const base=station+doorway(i)+offset
 const target=Math.max(station-33.65,Math.min(station+3.45,base+stop-station))
 const shift=target-base
 const f=clamp(elapsed/Math.max(.001,Math.min(1.1,Math.abs(shift)/1.65)))
 const s=base+shift*f
 return {point:v3(x,.262,s),s,distance:shift*f,walk:Math.min(1,Math.abs(shift)*4)*Math.min(1,6*f,6*(1-f))}
}

// Start on the platform, walk parallel to the tram, round the corner and
// cross perpendicular to the wall. Distance along the path drives the gait.
export function boardAt(car,i,queue,progress){
 const start=car.worldToLocal(queue.clone())
 const z=-doors[i%2],dz=z-start.z,sign=Math.sign(dz)
 const r=Math.min(.26,Math.abs(dz),Math.max(0,start.x-1.76))
 const straight=Math.abs(dz)-r,arc=r*Math.PI/2
 const travel=progress*(straight+arc+start.x-r-.48)
 let x=start.x,along=start.z,heading=sign>0?0:Math.PI
 if(travel<straight){
  along+=sign*travel
 }else if(travel<straight+arc){
  const a=(travel-straight)/r
  x-=r*(1-Math.cos(a))
  along=z-sign*r*(1-Math.sin(a))
  heading-=sign*a
 }else{
  along=z
  x-=r+travel-straight-arc
  heading=-Math.PI/2
 }
 const lift=smooth(clamp((1.58-x)/.43))
 const point=car.localToWorld(start.set(x,start.y+(.4-start.y)*lift,along))
 return {point,heading:heading+carHeading(car),travel}
}

function carHeading(car){
 // The carriage can also pitch on hills. Its local X axis stays horizontal.
 return Math.atan2(-car.matrixWorld.elements[2],car.matrixWorld.elements[0])
}

// Reverse direction for alighting. Only blend onto the curved platform
// once clear of the door jamb. The endpoint starts the onward walk.
export function alightAt(car,i,end,progress){
 const x=.49+1.2*progress
 const local=end.clone().set(x,.4-.138*smooth(clamp((x-1.15)/.43)),-doors[i%2])
 const point=car.localToWorld(local)
 point.lerp(end,smooth(clamp((x-1.51)/.18)))
 return {point,heading:carHeading(car)+Math.PI/2}
}
