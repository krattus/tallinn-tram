import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {human} from './actors.js'
import {position} from './mesh.js'

const ink=0x192035,glass=0x30485e,chrome=0xb3c2ca,white=0xfffdf1,orange=0xff5811
const half=Math.PI/2, smooth=T.MathUtils.smoothstep
// Bake painted parts together. Lamps and the articulated arms are separate.
function kit(root){
 const parts=[]
 function part(geo,x,y,z,color,rx=0,ry=0,rz=0){
   if(geo.index)geo=geo.toNonIndexed()
   geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z)
   const n=geo.attributes.position.count, rgb=new Float32Array(n*3),c=new T.Color(color)
   for(let i=0;i<n;i++)c.toArray(rgb,i*3)
   geo.setAttribute('color',new T.BufferAttribute(rgb,3))
   parts.push(geo)
 }
 function box(x,y,z,w,h,d,c,r=0,rx=0,ry=0,rz=0){
   part(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),x,y,z,c,rx,ry,rz)
 }
 function wheel(x,y,z,r,w,c){
   part(new T.CylinderGeometry(r,r,w,24),x,y,z,c,0,0,half)
 }
 function finish(){
   const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.55}))
   mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
 }
 return {part,box,wheel,finish}
}
function lamp(root,x,y,z,w,h,d,color){
 const material=new T.MeshBasicMaterial({color})
 const led=new T.Mesh(new T.BoxGeometry(w,h,d),material)
 led.position.set(x,y,z);root.add(led)
 const tint=new T.Color(color)
 return on=>material.color.copy(tint).multiplyScalar(on?1:.12)
}
function decal(root,word,x,y,z,w,h,angle,bg,fg){
 if(typeof document==='undefined')return
 const sheet=document.createElement('canvas')
 sheet.width=512;sheet.height=128
 const ctx=sheet.getContext('2d')
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,128)
 ctx.fillStyle=fg;ctx.font='900 108px Arial';ctx.textAlign='center';ctx.fillText(word,256,103,490)
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 label.rotation.y=angle;label.position.set(x,y,z);root.add(label)
}
function emergency(root,kind){
 const medic=kind==='ambulance',police=kind==='police',sos=medic||police
 const paint=medic?0xe3f432:police?white:0xd6432c,band=medic?0x109563:0x0960ad
 const {box,wheel,finish}=kit(root)
 const flash=[],height=medic?2.48:1.62,l=medic?2.68:2.23
 box(0,.66,0,1.91,.86,2*l,paint,.165)
 box(0,.39,0,1.94,.15,2*l-.12,ink,.05)
 box(0,1.21,-.18,1.75,.72,2*l-1.16,glass,.17)
 box(0,1.55,-.22,1.76,.14,2*l-1.37,paint,.068)
 box(0,1.28,l-.79,1.63,.66,.08,glass,.03,-.52)
 if(medic)box(0,1.61,-.99,1.94,1.74,3.37,paint,.13)
 for(const d of [-1,1]){
   box(.808*d,1.29,l-.79,.073,.73,.106,paint,.025,-.52)
   box(.87*d,1.28,.37,.047,.48,.135,ink)
   box(.86*d,1.28,-l+.67,.07,.54,.18,paint,.025)
   box(1.007*d,1.17,l-1.05,.26,.14,.17,ink,.05)
   box(.959*d,1,.61,.032,.052,.22,ink,.015)
   if(sos){
     box(.96*d,.762,0,.021,.354,2*l-.28,band)
     for(let j=0;j<10;j++)box(.976*d,.674+.177*(j%2),-l+.42+j*(2*l-.84)/9,.014,.177,.19,medic?paint:0xccfa42)
     decal(root,medic?'KIIRABI':'POLITSEI',d*.99,medic?1.8:.76,-.84,1.85,.38,d*half,medic?'#e3f432':'#0b56a5',medic?'#075638':'white')
     if(medic){
       for(let j=0;j<3;j++)box(.98*d,1.79,.323,.016,.58,.175,0x185aaa,0,j*Math.PI/3)
       box(.974*d,1.26,-1.03,.02,.22,3.1,band)
     }
   }
   for(const z of [-l+.84,l-.85]){
     wheel(.875*d,.365,z,.373,.272,0x14181e)
     wheel(1.018*d,.365,z,.254,.029,chrome)
     wheel(1.036*d,.365,z,.157,.015,ink)
     wheel(1.05*d,.365,z,.071,.026,chrome)
     for(let k=0;k<5;k++)box(1.05*d,.365,z,.015,.45,.033,chrome,0,k*Math.PI/5)
   }
   box(0,.495,d*l,1.76,.16,.09,ink,.035)
   decal(root,sos?'112':'404 T3',0,.53,d*(l+.052),.54,.135,d>0?0:Math.PI,'#fafbfe','#203040')
   lamp(root,d*.664,.843,l,.403,.155,.07,0xffe9a3)
   lamp(root,d*.762,.831,-l,.257,.168,.072,0xf91b11)
   if(sos)flash.push(lamp(root,d*.47,height+.094,medic?-.36:0,.455,.131,.241,0x29a7ff))
   else flash.push(lamp(root,d*.94,.86,l-.284,.06,.13,.18,0xff8900))
 }
 box(0,.798,l,.8,.25,.04,ink,.02)
 for(let i=0;i<3;i++)box(0,.726+i*.07,l+.025,.74,.016,.015,chrome)
 if(sos)box(0,height+.061,medic?-.36:0,1.42,.098,.214,ink)
 finish()
 return (t,clear)=>{
   const on=t%(sos?.57:.82)
   flash.forEach((f,i)=>f(sos?(on<.27)===!!i&&on%.14<.105:on<.39))
   root.rotation.y+=half-.13
   root.rotation.x=.016*Math.sin(12*t)*Math.exp(-2*clear)
 }
}
function works(root){
 const pivot=new T.Group()
 pivot.position.set(1.78,.99,0);root.add(pivot)
 const base=kit(root),gate=kit(pivot)
 base.box(1.78,.12,0,.72,.24,.78,ink,.05)
 base.box(1.78,.68,0,.37,1.04,.38,orange,.035)
 base.box(1.78,1.03,0,.39,.32,.4,ink,.025)
 gate.box(-1.64,0,0,3.48,.26,.107,white,.018)
 for(let i=0;i<8;i++)gate.box(-.22-i*.425,0,0,.2,.258,.117,0xe83920,0,0,0,.26)
 gate.box(-1.72,.302,0,1.52,.42,.087,ink,.044)
 decal(pivot,'TEETÖÖD',-1.72,.301,.047,1.46,.36,0,'#ffd627','#161c22')
 const lights=[]
 for(const d of [-1,1]){
   for(let j=0;j<3;j++){
     let x=d*1.78,z=1.23+j*1.95
     base.box(x,.032,z,.42,.066,.42,ink,.028)
     for(let k=0;k<5;k++)base.part(new T.CylinderGeometry(.155-.026*(k+1),.155-.026*k,.123,12),x,.123+k*.123,z,k%2?white:orange)
   }
   lights.push(lamp(pivot,-1.64+d*1.5,.22,0,.16,.17,.15,0xffab0f))
 }
 gate.finish();base.finish()
 const worker=human(4,.46);worker.position.set(2.27,0,-.44);worker.rotation.y=-.45;root.add(worker)
 return (t,clear,distance)=>{
   pivot.rotation.z=-1.54*smooth(clear,0,1.68)
   lights.forEach((f,i)=>f((t%1<.5)===!!i))
   worker.userData.pose(t,0,0,distance,.22,t%4)
 }
}
function scooter(root){
 const {box,wheel,finish}=kit(root)
 for(const z of [-.51,.51]){
   wheel(0,.14,z,.14,.075,ink);wheel(0,.14,z,.091,.086,chrome);wheel(0,.14,z,.047,.09,ink)
 }
 box(0,.154,0,.19,.077,.955,0x30eb90,.022)
 box(0,.193,0,.18,.017,.77,ink)
 box(0,.694,.428,.05,1.184,.053,0x30eb90,.016,-.15)
 box(0,1.26,.344,.57,.04,.048,ink,.018)
 for(let d of [-1,1])box(d*.218,1.26,.344,.153,.055,.06,0x30323a,.018)
 lamp(root,0,1.2,.386,.069,.064,.039,0xffffe2)
 lamp(root,0,.249,-.536,.075,.04,.053,0xf8240d)
 finish()
 const person=human(13,.71)
 person.position.set(0,.209,-.122);root.add(person)
 const bones=person.children[0].skeleton.bones
 return (t,clear,distance)=>{
   root.rotation.y+=half+.18*Math.sin(t*3)
   root.rotation.z=.063*Math.sin(t*3.1)
   person.userData.pose(t,0,0,distance,.42)
   bones[1].rotation.x=.11
   for(let i=0;i<2;i++){
     bones[9+i].rotation.x=-.51
     bones[11+i].rotation.x=-.87
     bones[3+3*i].rotation.x=i?.226:-.19
   }
 }
}
function runner(root){
 const person=human(4,.25);root.add(person)
 const bones=person.children[0].skeleton.bones
 return (t,clear,distance)=>{
   const pace=1-smooth(clear,0,1.8),phase=t*11.2
   root.rotation.y+=Math.PI-1.15*(1-pace)
   person.userData.pose(t,phase,1.45*pace,distance,.54)
   bones[1].rotation.x+=.16*pace
   bones[11].rotation.x=-1.14*pace
   bones[12].rotation.x=-1.23
   bones[10].rotation.x=-1.25-.36*Math.sin(t*9)
   bones[10].rotation.z=.35+.16*Math.sin(t*12)
 }
}
export function streetEvents(scene){
 const objects=new Map()
 let current
 return g=>{
   if(current)current.visible=false
   const e=g.event
   if(!e||Math.abs(e.s-g.s)>300&&e.kind!=='runner')return
   const {kind,age:t}=e,clear=Math.max(0,e.clear??0)
   if(!objects.has(kind)){
     const obj=new T.Group()
     obj.userData.animate=(kind==='works'?works:kind==='runner'?runner:kind==='scooter'?scooter:emergency)(obj,kind)
     scene.add(obj);objects.set(kind,obj)
   }
   current=objects.get(kind);current.visible=true
   if(kind==='runner'){
     const travel=3.8*(t-clear+Math.min(.9,clear-clear*clear/3.6*(clear<1.8?1:0)))
     const ahead=Math.min(g.s-e.s+1.2,travel-16)
     position(current,2.12+.12*Math.sin(.94*t),.27*(1-smooth(ahead,3.05,4.85)),e.s+ahead)
   }else{
     const dx=kind==='works'?0:kind==='scooter'?.67*Math.sin(t*2)+3*clear:.19+2*clear*clear
     position(current,dx,0,e.s)
   }
   current.userData.animate(t,clear,Math.abs(g.s-e.s))
 }
}
