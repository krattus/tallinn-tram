import {gradient} from './terrain.js'
import {clamp} from './service.js'

// Negative notches are service brakes. Travel is downwards toward the driver.
export const fullBrake=-8, fullPower=5
export const notchName=n=>n<0?'B'+(-n):n>0?'P'+n:'N'
export const effort=n=>n/(n<0?-fullBrake:fullPower)

// Leave a wider detent on either side of neutral so it's easy to find by touch.
export const position=n=>(n-fullBrake+1+Math.sign(n))/(fullPower-fullBrake+2)
export function notchAt(y){
 const tick=y*(fullPower-fullBrake+2)+fullBrake-1
 return clamp(Math.sign(tick)*Math.max(0,Math.round(Math.abs(tick))-1),fullBrake,fullPower)||0
}

export function automaticNotch(g){
 if(g.phase!=='driving')return 0
 const lamp=g.light
 if(lamp&&lamp.d<g.left&&lamp.color!=='green'&&lamp.d<=g.stopping+2.5)return fullBrake
 if(g.left<=g.stopping+4)return fullBrake
 // Hysteresis keeps the handle from chattering around the speed limit.
 const targetTime=g.station.arr-g.time
 const desired=3.6*g.left/Math.max(1,targetTime-g.v*.43-1.2-Math.max(0,g.limit/3.6-g.v)*.5)
 const target=clamp(desired,g.limit<=20?g.limit:g.limit-3,g.limit)
 const spare=target-g.v*3.6
 const slope=9.81*gradient(g.s)
 if(spare<-.55)return -2
 if(spare<.8&&slope<-.04)return -Math.ceil((-slope-.02)*8/1.24)
 if(spare<.65)return 0
 if(spare>4)return fullPower
 return g.action>0||spare>1.6?1:0
}

export function masterController(slider,click){
 const rail=slider.querySelector('.rail'),grip=slider.querySelector('.grip')
 const steps=[]
 for(let n=fullBrake;n<=fullPower;n++){
  const mark=document.createElement('span')
  mark.className='detent '+(n<0?'braking':n>0?'traction':'neutral')
  mark.style.top=100*position(n)+'%'
  mark.textContent=notchName(n)
  mark.dataset.step=n
  rail.append(mark)
  steps.push(mark)
 }
 let notch=0,displayed=null,pointer=null,offset=0,held='',nextStep=0,enabled=false
 function show(n){
  if(n===displayed)return
  displayed=n
  slider.style.setProperty('--position',position(n)*100+'%')
  slider.dataset.mode=n<0?'braking':n>0?'traction':'neutral'
  slider.setAttribute('aria-valuenow',n)
  slider.setAttribute('aria-valuetext',n<0?'Brake '+(-n):n>0?'Power '+n:'Neutral')
  for(const [i,mark] of steps.entries()){
   const value=i+fullBrake
   mark.classList.toggle('selected',value===n)
   mark.classList.toggle('lit',n*value>0&&Math.abs(value)<=Math.abs(n))
  }
 }
 function select(n){
  const value=clamp(n,fullBrake,fullPower)
  if(!enabled||notch===value)return
  notch=value
  show(notch)
  click(n===0)
 }
 function release(){
  held=''
  if(pointer!==null&&slider.hasPointerCapture(pointer))slider.releasePointerCapture(pointer)
  pointer=null
  slider.classList.remove('dragging')
 }
 // While automated, follow the simulated handle until the driver moves it.
 function sync(active,drivenNotch=null,displayNotch=null){
  if(enabled!==active){
   enabled=active
   slider.setAttribute('aria-disabled',!enabled)
   slider.tabIndex=enabled?0:-1
   if(!enabled)release()
  }
  if(!active)notch=drivenNotch??0
  else if(drivenNotch!==null&&pointer===null)notch=drivenNotch
  show(displayNotch??notch)
 }
 function move(e){
  const rect=rail.getBoundingClientRect()
  select(notchAt((e.clientY-rect.top-offset)/rect.height))
 }
 slider.onpointerdown=e=>{
  if(!enabled||e.button!==0||pointer!==null)return
  e.preventDefault()
  held=''
  pointer=e.pointerId
  slider.setPointerCapture(pointer)
  slider.focus({preventScroll:true})
  slider.classList.add('dragging')
  const rect=rail.getBoundingClientRect()
  offset=grip.contains(e.target)?e.clientY-rect.top-position(notch)*rect.height:0
  move(e)
 }
 slider.onpointermove=e=>{if(e.pointerId===pointer)move(e)}
 slider.onpointerup=e=>{if(e.pointerId===pointer){move(e);release()}}
 slider.onpointercancel=slider.onlostpointercapture=e=>{if(e.pointerId===pointer)release()}
 slider.oncontextmenu=e=>e.preventDefault()

 const direction={KeyW:1,ArrowUp:1,ArrowRight:1,KeyS:-1,ArrowDown:-1,ArrowLeft:-1}
 function keydown(code){
  if(!enabled)return
  if(code in direction){
   release()
   held=code
   select(notch+direction[code])
   nextStep=performance.now()+220
  }else if(['KeyN','KeyB','Home','End'].includes(code)){
   release()
   select(code==='KeyN'?0:code==='End'?fullPower:fullBrake)
  }
 }
 function value(now){
  while(held&&now>=nextStep){
   select(notch+direction[held])
   nextStep+=80
  }
  return notch
 }
 return {sync,release,keydown,keyup(code){if(code===held)held=''},value}
}
