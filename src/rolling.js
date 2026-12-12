import {Batch,v3} from './mesh.js'
import {rider} from './actors.js'
import {line,back} from './layout.js'

const black=0x101c29,red=0xe32930,white=0xffffff,steel=0x808d99
import {unit,doors} from './boarding.js'
// Three articulated low-floor modules, with one-sided plug doors.
function car(section,reverse,model=0){
 const red=[0xe32930,0x15755f,0x962b28][model],white=[0xffffff,0xffdfa6,0xffbe4d][model]
 
 const b=new Batch(),panels=[new Batch(),new Batch()]
 const front=section===0,rear=section===2
 const nose=front?-1.5:-.26,tail=rear?-10.16:-10.08
 const mid=(nose+tail)*.5,len=nose-tail
 b.box(0,.28,mid,2.24,.18,len,0x393d40)
 b.box(0,.375,mid,2.28,.04,len,0x9c9387)
 b.box(0,2.91,mid,2.29,.18,len,white,1.4)
 b.box(0,3.06,mid,2.23,.19,len,white,1.36)
 b.box(0,2.794,mid,2.2,.056,len,0xaaa9a4)
 b.box(0,3.22,-5.6,1.93,.26,6.91,0x767e85)
 for(let j=0;j<17;j++)b.box(0,3.37,-7.4+j*.21,1.31,.04,.121,black)
 for(let x of [-.92,.92])b.box(x,2.802,mid,.085,.04,len,0xfff2c9,1.8)
 for(let z of [-1.68,-8.62])for(let x of [-.536,.536]){
  b.beam([x-.11,.27,z],[x+.11,.27,z],.436,black,.436,12)
  b.box(x,.255,z,.24,.3,1.44,0x20252b)
 }
 for(const side of [-1,1]){
  const X=n=>side*n
  b.box(X(1.116),2.671,mid,.066,.32,len,white,1.4)
  b.box(X(1.077),2.842,mid,.151,.053,len,0x555e62)
  for(let j=0;j<Math.floor(len/.28);j++)b.box(X(1.12),3.061,nose-.21-.28*j,.022,.116,.152,j%6?0x8b929c:red)
  const [first,last]=doors
  const walls=side===1?[[nose,first+.72],[first-.72,last+.72],[last-.72,tail]]:[[nose,tail]]
  for(let [a,c] of walls){
   let z=(a+c)/2,l=a-c
   b.box(X(1.087),.66,z,.12,.846,l,0xfffcf1,1.4)
   // Red and ivory vinyl panels follow the side sills and taper near the cab.
   const panels=Math.ceil(l/1.69),span=l/panels
   for(let k=0;k<panels;k++){
    const u=a-span*k,v=u-span*.69
    b.quad([X(1.151),.294,v-.19],[X(1.151),.294,u-.15],[X(1.151),.85,u-.017],[X(1.151),.85,v],red,'plain',undefined,1.42)
    b.box(X(1.156),.51,u-.048,.016,.39,.012,0x737577)
   }
   b.box(X(1.152),1.012,z,.016,.023,l,0xa8acb0)
   b.box(X(1.15),.247,z,.014,.091,l,0x232e39)
   b.box(X(1.11),1.14,z,.075,.185,l,black)
   b.box(X(1.11),2.46,z,.075,.13,l,black)
   b.side(X(1.145),1.81,z,l*side,1.21,0xbfcee1,'window')
   const pieces=Math.ceil(l/1.42)
   for(let k=0;k<=pieces;k++)b.box(X(1.112),1.8,a-l*k/pieces,.081,1.26,.08,black)
   b.box(X(1.153),2.258,z,.016,.027,l,black)
   b.box(X(.924),2.435,z,.066,.041,l*.95,0xfff7e2,1.97)
   for(let k=0;k<Math.floor(l/1.68);k++){
    const p=a-.84-k*1.68
    b.box(X(.82),.76,p,.51,.32,1.42,0x286586)
    b.box(X(1.038),1.09,p,.11,.54,1.42,0x387a97)
    b.box(X(.589),1.62,p-.7,.038,2.4,.038,0xffc147,1.6)
   }
  }
  if(side<0)continue
  for(const z of doors){
   b.floor(.96,.399,z,.41,1.42,0xffc232)
   b.box(1.138,2.69,z,.04,.306,1.44,black)
   if(z===doors[0])b.side(1.161,2.69,z,1.39,.28,white,reverse?'inverse':'led')
   for(const j of [-1,1]){
    const pane=panels[(j+1)/2],a=z+j*.351
    b.box(1.125,1.41,z+j*.73,.077,2.28,.044,black)
    b.box(.811,1.57,z+j*.8,.04,2.38,.036,0xffb242)
    pane.box(1.148,1.457,a,.023,2.17,.697,black)
    pane.side(1.166,1.685,a,.565,1.5,0xa1b6bd,'windscreen',[j<0?.2:.45,.01,j<0?.45:.7,.99])
    pane.box(1.172,1.42,a-j*.334,.025,2.11,.024,0x636669)
    pane.box(1.174,.421,a,.031,.048,.666,0xa6abaf)
    pane.side(1.166,.633,a,.56,.43,0xfff7eb)
    pane.side(1.168,1.136,a,.566,.035,0xffbc43)
    pane.side(1.168,1.326,a-j*.18,.075,.075,0x95e79e)
   }
  }
 }
 b.floor(0,.034,-5.1,4,13.2,white,'shadow')
 if(!rear){
  for(let i=-5;i<=5;i++)b.box(0,1.62,-unit+i*.083,2.05+Math.abs(i%2)*.11,2.63,.085,i%2?0x43424a:0x181c22)
 }else{
  b.box(0,1.61,tail,2.255,2.79,.107,red)
  b.face(0,1.99,tail-.058,2.18,1.78,black)
  b.face(0,1.88,tail-.06,1.99,1.4,0x6a89a1,'glass')
  b.face(0,2.7,tail-.061,1.29,.27,white,reverse?'inverse':'led')
  for(let x of [-.82,.82])b.face(x,.72,tail-.062,.14,.14,0xff493f)
 }
 if(section===1){
   for(let x of [-.4,.4]){
    b.beam([x,3.4,-6.8],[x,4.39,-4.7],.065,0x30343a)
    b.beam([x,4.39,-4.7],[x,5.49,-6.65],.055,0x30343a)
    b.beam([x,4.39,-4.97],[x,5.49,-6.92],.034,0x30343a)
   }
   b.box(0,5.49,-6.76,1.8,.045,.31,black)
   for(const d of [-1,1])b.beam([d*.9,5.49,-6.76],[d*1.045,5.28,-6.76],.032,black)
 }
 if(front){
  // Rounded front shell with raked windscreen and tapered nose.
  const profile=[[.155,.911,-.17],[.244,1.031,-.051],[.69,1.083,.028],[.756,1.095,.035],[1.146,1.097,.004],[2.405,1.062,-.274],[2.693,1.037,-.372],[3.146,.978,-.55]]
  function at(i,k){
   let [y,w,z]=profile[i],a=k*Math.PI/16
   return [w*Math.sin(a),y,z-(1.51+z)*(1-Math.pow(Math.max(0,Math.cos(a)),.52))]
  }
  for(let i=0;i<profile.length-1;i++){
   for(let j=-8;j<8;j++){
    const edge=Math.abs(j+.5),pillar=edge===4.5
    const glass=i===4&&!pillar
    const tone=i===0||i===3||i===5?black:i===1&&edge<3?red:white
    b.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),tone,glass?'windscreen':'plain',[(8-j)/16,0,(7-j)/16,1],1.25)
    if(i===6)b.quad(at(7,j),at(7,j+1),[at(7,j+1)[0],3.146,-1.51],[at(7,j)[0],3.146,-1.51],white)
   }
   for(const d of [-1,1]){
    const a=at(i,d*8),c=at(i+1,d*8)
    b.quad(a,c,[1.15*d,c[1],-1.54],[1.15*d,a[1],-1.54],i===0||i>=3&&i<=5?black:white)
   }
  }
  b.box(0,1.585,-1.528,2.265,2.793,.07,black)
  b.box(0,1.202,-.691,1.58,.186,.715,0xbcc7ca)
  b.box(0,1.312,-.694,.496,.118,.312,0x98a8a5)
  b.box(0,1.532,-1.278,.529,.896,.188,0x25343d)
  b.box(0,2.459,-.835,1.83,.137,.724,0x26303c)
  for(let j=-3;j<3;j++){
   const panel=(k,v)=>{
    const lo=at(5,k),hi=at(6,k)
    return [lo[0]+(hi[0]-lo[0])*v,lo[1]+(hi[1]-lo[1])*v,lo[2]+(hi[2]-lo[2])*v+.009]
   }
   b.quad(panel(j,.08),panel(j+1,.08),panel(j+1,.92),panel(j,.92),white,reverse?'inverse':'led',[(3-j)/6,0,(2-j)/6,1])
  }
  for(let d of [-1,1]){
   for(let [x,y,z,diameter] of [[.591,.889,-.111,.106],[.746,.916,-.207,.068],[.736,1.041,-.214,.059]]){
    b.beam([d*x,y,z-.036],[d*x,y,z+.041],diameter*1.43,0x50606a,diameter*1.46,14)
    b.beam([d*x,y,z+.044],[d*x,y,z+.069],diameter,0xfff6de,diameter,12)
    b.face(d*x,y,z+.071,diameter,diameter,0xfff4d6)
    b.face(d*x,y,z+.073,diameter*5,diameter*5,0xffdda1,'halo')
   }
   b.beam([d*.46,1.166,-.022],[d*.106,1.831,-.121],.021,black)
   b.beam([d*.188,1.585,-.056],[-d*.037,2.054,-.176],.026,black)
   b.box(d*1.15,2.38,-1.385,.349,.056,.065,black)
   b.box(d*1.305,2.251,-1.398,.104,.257,.141,black)
   b.side(d*1.158,.893,-1.914,d*.282,.091,white,'number')
   b.beam([d*.688,.284,-.229],[d*.688,.284,-.161],.091,steel,.091,14)
   b.beam([0,.301,-.009],[d*.676,.301,-.142],.025,0xbbbcc0)
  }
  b.face(0,.966,.043,-.319,.132,white,'fleetNumber')
  b.face(0,1.063,.039,-.213,.017,0x3993b5)
  b.box(0,.341,-.032,.165,.036,.039,black)
 }
 if(model){
  for(let side of [-1,1]){
   b.box(side*1.16,2.83,mid,.06,.106,len,red)
   b.box(side*1.16,1.19,mid,.05,.062,len,model===1?0xb68749:0xefe3bd)
   for(let i=0;i<6;i++)b.box(side*1.159,2.347,nose-.62-i*1.36,.035,.32,.045,white)
  }
  b.box(0,3.25,-3,1.74,.27,1.72,red)
  if(front){
   b.box(0,.41,.06,1.86,.165,.12,black)
   b.beam([0,.84,.03],[0,.84,.18],.28,0xffedba,.28,20)
   b.box(0,1.774,-.091,.052,1.31,.066,white)
  }
 }
 const g=b.finish()
 const leaves=panels.map(p=>p.finish())
 g.add(...leaves)
 const riders=[]
 for(let i=0;i<4;i++){
  const person=rider((section*9+i*7+(reverse?3:0))%15)
  if(!person)continue
  person.position.set(i%2?.334:-.263,.396,[4.27,5.13,6.23,9.29][i])
  person.rotation.y=[1.84,-.39,2.76,-1.82][i]
  riders.push(person);g.add(person)
 }
 return {g,leaves,riders}
}
export function trams(scene){
 const fleet=[line,back].map((path,i)=>[0,1,2].map(section=>{
   const obj=car(section,i===1)
   scene.add(obj.g)
   return obj
 }))
 let lastModel=0
 const move=(game,outside)=>{
  if((game.model||0)!==lastModel){
   lastModel=game.model||0
   fleet[0].forEach((obj,i)=>{
    const fresh=car(i,false,lastModel)
    obj.g.clear();obj.g.add(...fresh.g.children.slice())
    obj.leaves=fresh.leaves;obj.riders=fresh.riders
   })
  }
  // The return service follows the mapped opposite rails, including the terminal loops.
  const other=(game.time*8.4+4930)%1440
  const where=5726-game.s
  const distance=((other-where+72000+720)%1440)-720
  for(const [j,cars] of fleet.entries()){
   const path=j?back:line
   for(const [i,{g,leaves,riders}] of cars.entries()){
     const s=(j?where+distance:game.s)-i*unit
     g.visible=j?where+distance>32&&where+distance<back.length/2-111&&Math.abs(distance)<405:outside
     if(j&&!g.visible)continue
     const crash=!j&&game.crash
     const t=crash?game.time-crash.time:0
     // Slide along the tangent, then swing the trailing sections around each joint.
     const progress=1-Math.pow(1-Math.min(1,t/1.45),3)
     const slip=k=>crash?crash.side*[3.95,1.38,-.55,0][k]*progress:0
     const lift=k=>crash?.37*progress*(1-k/3)+.23*Math.abs(Math.sin(12*t))*Math.exp(-t*2):0
     const shift=crash?Math.min(11,crash.speed*.15)*progress:0
     const a=v3(slip(i),lift(i),s+shift,path),b=v3(slip(i+1),lift(i+1),s+shift-unit,path)
     g.position.copy(a);g.lookAt(b)
     if(crash)g.rotateZ(crash.side*progress*(.32-.096*i+.29*Math.sin(9*t)*Math.exp(-t*1.6)))
     g.scale.z=a.distanceTo(b)/unit
     if(!g.visible)continue
     riders.forEach((person,k)=>{person.visible=j===1||game.people>(k*3+i)*3})
     leaves.forEach((leaf,k)=>{
      leaf.position.z=(j?0:game.door)*(k?-.677:.677)
      leaf.position.x=j?0:Math.min(.065,game.door*.3)
     })
   }
  }
  return Math.abs(distance)
 }
 move.sections=fleet[0].map(car=>car.g)
 return move
}
