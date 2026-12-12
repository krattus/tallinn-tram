// In-game cycles. Offsets give a green wave to a driver keeping the timetable.
const positions=[200,768,1980,2268,2608,2914,2950,3390,3564,3781,3930,4128,4456,4813,5147]
const wave=[55,143,261,311,367,402,426,483,527,561,602,621,652,712,773]
export const signals=positions.map((s,i)=>({s,green:wave[i]-(i?11:15)}))
export function aspect(light,time){
 const t=((time-light.green)%47+47)%47
 return t<22?'green':t<26?'amber':'red'
}
export function nextSignal(s,time){
 const light=signals.find(l=>l.s>s)
 if(!light)return null
 const color=aspect(light,time)
 return {s:light.s,d:light.s-s,color,wait:color==='red'?Math.ceil(((light.green-time)%47+47)%47):0}
}
