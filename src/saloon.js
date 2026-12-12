import * as T from 'three'
import {v3,canvas} from './mesh.js'
import {doors,unit} from './boarding.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Build only on first use. Bake a soft cabin light into the coloured geometry,
// so passengers stay visible at night without adding lights to the city.
export function saloon(scene){
 let update
 return (g,cam,visible)=>{
  if(!visible&&!update)return
  if(!update)update=interior(scene)
  update(g,cam,visible)
 }
}
function interior(scene){
 const navy=0x132641,gold=0xffb524,cream=0xfff3dd,blue=0x176080,ash=0x8ba0ad,ink=0x221c2b
 const boxGeom=new T.BoxGeometry(),ballGeom=new T.SphereGeometry(1,14,10),torus=new T.TorusGeometry(.85,.15,6,20)
 const shade=new T.MeshBasicMaterial({vertexColors:true})
 const group=(p,x=0,y=0,z=0)=>{const b=new T.Group();p.add(b);b.position.set(x,y,z);return b}
 const batches=new Map()
 function shape(p,geom,c,x,y,z,a,b,d,rz=0,rx=0){
   const q=geom.clone()
   q.scale(a,b,d);q.rotateZ(rz);q.rotateX(rx);q.translate(x,y,z)
   const n=q.attributes.normal,colors=new Float32Array(n.count*3),color=new T.Color(c)
   for(let i=0;i<n.count;i++){
    const f=.75+.27*n.getY(i)-.12*n.getX(i)+.09*n.getZ(i)
    colors[i*3]=color.r*f;colors[i*3+1]=color.g*f;colors[i*3+2]=color.b*f
   }
   q.setAttribute('color',new T.BufferAttribute(colors,3))
   if(!batches.has(p))batches.set(p,[])
   batches.get(p).push(q)
 }
 const box=(p,...args)=>shape(p,boxGeom,...args)
 const ball=(p,...args)=>shape(p,ballGeom,...args)
 const ring=(p,...args)=>shape(p,torus,...args)
 const cabin=group(scene)
 box(cabin,0x536671,0,.35,5.6,2.3,.09,9)
 box(cabin,cream,0,2.82,5.6,2.3,.14,9)
 box(cabin,navy,0,1.6,1.55,2.3,2.45,.1)
 box(cabin,0x496175,0,1.49,1.62,.91,2.15,.05)
 box(cabin,0x243949,0,1.77,1.65,.76,1.03,.04)
 box(cabin,ash,.35,1.12,1.68,.04,.28,.036)
 box(cabin,navy,0,1.56,10,2.3,2.5,.12)
 const destination=canvas(1024,160,c=>{
  c.fillStyle='#0a1724';c.fillRect(0,0,1024,160)
  c.fillStyle='#ffbe31';c.fillRect(10,10,138,140)
  c.fillStyle='#101f30';c.font='bold 136px sans-serif';c.fillText('3',42,130)
  c.fillStyle='#ffca52';c.font='bold 129px monospace';c.fillText('KADRIORG',210,127)
  for(let j=0;j<160;j+=6){c.fillStyle='#08172966';c.fillRect(0,j,1024,1)}
 })
 const sign=new T.Mesh(new T.PlaneGeometry(1.88,.294),new T.MeshBasicMaterial({map:destination}))
 sign.position.set(0,2.49,1.72);cabin.add(sign)
 const leaves=[],straps=[]
 for(const side of [-1,1]){
  const x=1.09*side
  box(cabin,0xd4dce0,x,2.58,5.65,.12,.34,8.13)
  box(cabin,navy,x,2.4,5.65,.15,.055,8.13)
  box(cabin,ash,.8*side,2.72,5.65,.21,.055,8.13)
  box(cabin,0xffffef,.8*side,2.681,5.65,.18,.028,8.13)
  box(cabin,gold,.41*side,2.55,5.65,.04,.04,8.13)
  for(let z=2;z<9.9;z+=.76){
   box(cabin,ash,.41*side,2.65,z,.037,.22,.037)
   let strap=group(cabin,.41*side,2.55,z)
   box(strap,navy,0,-.08,0,.04,.16,.023)
   ring(strap,gold,0,-.23,0,.083,.1,.08)
   straps.push(strap)
  }
  for(let z=1.94;z<10;z+=.54){
   if(side===1&&doors.some(d=>Math.abs(z+d)<1))continue
   box(cabin,cream,x,.79,z,.12,.8,.55)
   box(cabin,navy,x,1.19,z,.145,.06,.55)
   box(cabin,blue,.8*side,.83,z,.52,.12,.525)
   box(cabin,0x2984a2,.99*side,1.13,z,.12,.52,.525)
   box(cabin,navy,.87*side,.61,z,.28,.33,.52)
   box(cabin,0x56b2be,.91*side,1.29,z,.05,.048,.52)
   box(cabin,0x46545e,.54*side,.39,z,.025,.017,.54)
  }
  for(let z=1.73;z<10;z+=1.59){
   if(side===1&&doors.some(d=>Math.abs(z+d)<.78))continue
   box(cabin,navy,x,1.77,z,.09,1.3,.068)
   box(cabin,gold,.566*side,1.57,z,.036,2.34,.036)
   box(cabin,ash,.566*side,2.63,z,.053,.094,.053)
  }
 }
 for(const d of doors){
  box(cabin,gold,.88,.398,-d,.48,.008,1.45)
  for(const side of [-1,1]){
   let frame=group(cabin,1.106,0,-d+.35*side)
   leaves.push({frame,side,z:frame.position.z})
   for(const z of [-.327,.327])box(frame,navy,0,1.44,z,.06,2.13,.044)
   box(frame,navy,0,.68,0,.065,.57,.69)
   box(frame,cream,-.036,.68,0,.026,.49,.58)
   box(frame,gold,0,1.12,0,.047,.03,.69)
   box(frame,navy,0,2.33,0,.075,.18,.69)
   box(cabin,gold,.79,1.57,-d+.81*side,.039,2.35,.039)
  }
 }

 const people=[]
 function rider(id,x,z,angle,height,coat,hair,skin){
  const base=group(cabin,x,.395,z),body=group(base,0,.84,0),head=group(body,0,.59,.018),arms=[]
  base.rotation.y=angle;base.scale.setScalar(height/1.68)
  const mouth=group(head,0,.026,.142)
  ball(mouth,0x6a222b,0,0,0,.04,.015,.009)
  ball(head,skin,0,.095,0,.154,.18,.148)
  ball(head,hair,0,.206,-.038,.165,.103,.14)
  ball(head,skin,0,.069,.148,.031,.033,.029)
  ball(body,skin,0,.554,0,.08,.104,.08)
  ball(body,coat,0,.267,0,.231,.34,.153)
  ball(body,navy,0,0,0,.181,.118,.122)
  for(let j=0;j<4;j++)ball(body,cream,0,.141+.092*j,.145,.011,.012,.008)
  for(let s of [-1,1]){
   const arm=group(body,s*.203,.435,0)
   arms.push(arm)
   ball(arm,coat,0,-.145,0,.081,.209,.084)
   ball(arm,coat,0,-.366,.059,.065,.166,.069,0,-.37)
   ball(arm,skin,0,-.507,.115,.062,.076,.064)
   ball(base,navy,.091*s,.436,0,.081,.425,.088,-s*.044)
   ball(base,ink,.11*s,.068,.045,.082,.07,.145)
   ball(head,skin,.145*s,.074,0,.032,.055,.028)
   ball(head,cream,.055*s,.113,.128,.041,.043,.023)
   ball(head,ink,.054*s,.11,.148,.016,.022,.009)
   ball(head,0xffffff,.054*s+.006,.12,.156,.006,.006,.003)
   box(head,hair,.061*s,.168,.129,.078,.018,.018,id==='granny'?.27*s:-.13*s)
   if(id==='granny'){
    ring(head,0x721631,.057*s,.106,.155,.058,.056,.038)
    ball(head,hair,.107*s,.209,.024,.073,.082,.093)
   }
  }
  if(id==='granny'){
   ball(head,hair,0,.31,-.063,.103,.102,.105)
   box(head,0x721631,0,.106,.157,.018,.011,.01)
   for(let j=-5;j<=5;j++)ball(body,cream,.143*Math.sin(j*.3),.431+.088*(1-Math.cos(j*.3)),.138*Math.cos(j*.3),.024,.024,.024)
  }else if(id==='film'){
   const phone=group(arms[1],0,-.56,.122)
   phone.rotation.x=2.25
   box(phone,ink,0,0,0,.112,.212,.025)
   for(let j=0;j<2;j++)ball(phone,ash,.022-.044*j,.066,.014,.019,.019,.004)
   ball(phone,0xe63931,0,.024,.016,.012,.012,.004)
   for(let j=-3;j<=3;j++)ball(head,hair,.045*j,.246,.04,.057,.068,.069)
  }else if(id==='inspect'){
   ball(head,navy,0,.25,0,.196,.087,.18)
   ball(head,ink,0,.203,.144,.159,.016,.085)
   ball(head,gold,0,.26,.176,.036,.033,.012)
   box(body,cream,-.095,.374,.14,.104,.068,.018)
   box(body,0x1676ab,-.095,.387,.15,.085,.018,.004)
   box(arms[0],navy,0,-.52,.135,.096,.218,.079)
   box(arms[0],0x63ef8a,0,-.54,.18,.076,.096,.013)
  }else if(id==='sing'){
   ball(head,0xf16428,0,.263,-.018,.177,.11,.152)
   ball(head,0xffc52b,0,.386,-.019,.053,.048,.053)
   ball(head,hair,0,.051,.145,.086,.024,.016)
   ring(body,0x359f93,0,.54,0,.188,.169,.204,0,Math.PI/2)
   box(body,0x359f93,-.11,.394,.134,.091,.293,.034,.13)
  }
  people.push({id,base,body,head,arms,mouth,x,z,angle})
 }
 rider('granny',-.31,5.92,.35,1.54,0x963d75,0xd5d9df,0xf7ba8f)
 rider('sing',.33,5.35,-.38,1.74,0xe29d30,0x67291c,0xf4a87f)
 rider('film',-.29,4.3,.46,1.76,0x28788b,0x392331,0xbd744e)
 rider('argue',.33,3.42,-.92,1.62,0xb33536,0x542333,0xffbc90)
 rider('inspect',.01,2.32,0,1.81,0x143e67,0x4d3d35,0xf8c195)
 const bags=[]
 for(let i=0;i<2;i++){
  const p=group(cabin)
  box(p,i?0x8fcebe:0xe6b871,0,.163,0,.259,.321,.176)
  for(let z of [-.072,.072])ring(p,0x633c27,0,.31,z,.067,.098,.046)
  ball(p,i?gold:0xe73a24,.07,.327,.017,.053,.057,.051)
  ball(p,0x88a231,-.094,.322,-.013,.061,.055,.051)
  ball(p,0xd7923a,-.028,.412,.019,.046,.211,.038,.1)
  bags.push(p)
 }
 for(const [node,list] of batches){
  node.add(new T.Mesh(mergeGeometries(list),shade))
  list.forEach(q=>q.dispose())
 }
 batches.clear()
 let last=-1,tilt=0,lean=0,inspection=0
 return (g,cam,visible)=>{
  cabin.visible=visible
  if(!visible){last=-1;return}
  cabin.position.copy(v3(0,0,g.s));cabin.lookAt(v3(0,0,g.s-unit))
  const t=g.time,dt=last<0||last>t?.16:Math.min(.2,t-last),spill=t-(g.spill??-100)
  last=t
  const bump=spill>=0&&spill<1.4?Math.sin(spill*8)*Math.exp(-spill*2.6):0
  const ease=1-Math.exp(-dt*6)
  tilt+=(T.MathUtils.clamp(g.action*.151,-.17,.17)-tilt)*ease
  lean+=(T.MathUtils.clamp(g.force*.052,-.29,.29)-lean)*ease
  inspection=T.MathUtils.clamp(inspection+(g.story==='inspect'?1:-1)*dt*.67,0,1)
  for(const {frame,side,z} of leaves){
   frame.position.z=z+side*g.door*.677
   frame.position.x=1.106+Math.min(.065,g.door*.3)
  }
  for(const strap of straps){
   strap.rotation.x=tilt+.22*bump
   strap.rotation.z=lean+.017*Math.sin(3*t+strap.position.z)
  }
  people.forEach(({id,base,body,head,arms,mouth,x,z,angle},i)=>{
   const checking=id==='inspect',drunk=id==='sing'&&(g.party||g.story==='sing'||g.story==='refuse')
   const speaking=id===g.story||id==='sing'&&['argue','refuse'].includes(g.story)||id==='granny'&&g.story==='argue'
   const wave=Math.sin(t*3.85+i),flutter=Math.sin(t*12+i)
   base.visible=checking?inspection>0:g.people>i||speaking&&g.people>0
   if(!base.visible)return
   base.position.z=checking?z+inspection*2.58:z+(i>1?.45:.09)*inspection
   base.position.x=checking?0:x+Math.sign(x)*inspection*.083
   base.position.y=.395+inspection*(1-inspection)*Math.abs(flutter)*.185
   base.rotation.y=angle+inspection*(checking?.4*wave:i%2?-.9:1.2)
   body.rotation.z=lean*.79+wave*(drunk?.182:.018)+bump*.13
   body.rotation.x=tilt-.41*bump+(drunk?.088*wave:0)
   head.rotation.y=.175*Math.sin(t*1.22+i)+(g.story==='argue'&&i<2?(i?-.82:.83):0)
   head.rotation.x=speaking?.114*flutter:.039*wave
   mouth.scale.y=speaking?1.6+1.4*flutter:1+Math.abs(bump)*4
   arms.forEach((arm,j)=>{
    const hold=id==='film'&&j===1,scan=checking&&!j
    arm.rotation.x=hold?-2.25-.16*wave:scan?-1.42:speaking&&j===i%2?-1.75+.69*wave:-.19-.54*Math.abs(bump)
    arm.rotation.z=(j?1:-1)*(.12+.52*Math.abs(bump)+(drunk?.22+.19*wave:0))
   })
  })
  bags.forEach((p,i)=>{
   p.visible=g.people>i
   const a=T.MathUtils.clamp((spill-i*.094)/.89,0,1)
   const h=Math.max(0,Math.min(1,(spill-3)*.8))
   p.position.set((i?1:-1)*(.29-.21*a),.397+(4*a*(1-a))*(i?.92:1.16),6.54+i*.27-a*(i?1.18:1.47))
   p.rotation.z=(i?1:-1)*Math.PI*2*a
   p.scale.setScalar(1-h)
   if(h===1){p.position.set(i?.29:-.29,.397,6.54+i*.27);p.scale.setScalar(Math.min(1,Math.max(0,spill-4.25)*2))}
  })
  const eye=new T.Vector3(.03+lean*.38,1.76+.013*Math.sin(t*9)*Math.min(1,g.v/10),8.12+tilt*.49-.19*bump)
  cam.position.copy(cabin.localToWorld(eye))
  cam.lookAt(cabin.localToWorld(new T.Vector3(0,1.26,4.9)))
  cam.rotateZ(lean*.35+.08*bump)
 }
}

