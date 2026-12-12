import {retryDownload,binary} from './reconnect.js'
import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {mats} from './mesh.js'

// Each atlas has two levels of detail per model. Positions are in 0.1 mm,
// normals are signed unit bytes and UVs are normalised unsigned shorts.
export function readModels(bytes){
 const data=bytes[0]===31&&bytes[1]===139?gunzipSync(bytes):bytes
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength)
 const models=[]
 let k=0
 while(k<data.length){
  const n=view.getUint32(k,true),l=view.getUint32(k+4,true);k+=8
  if(!n||k+13*n+2*l>data.length)throw Error('Invalid street model')
  const pos=new Float32Array(n*3),normal=new Int8Array(n*3),uv=new Uint16Array(n*2),idx=new Uint16Array(l)
  for(let i=0;i<pos.length;i++,k+=2)pos[i]=view.getInt16(k,true)/10000
  normal.set(data.subarray(k,k+normal.length));k+=normal.length
  for(let i=0;i<uv.length;i++,k+=2)uv[i]=view.getUint16(k,true)
  for(let i=0;i<l;i++,k+=2)idx[i]=view.getUint16(k,true)
  const geo=new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(idx,1))
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  geo.computeBoundingBox();geo.computeBoundingSphere()
  models.push(geo)
 }
 return models
}
const library={}
async function load(name){
 const path='street/'+name
 const [list,map]=await Promise.all([
   binary(path+'.bin').then(async r=>readModels(new Uint8Array(await r.arrayBuffer()))),
   retryDownload(()=>new T.TextureLoader().loadAsync(path+'.webp'))
 ])
 map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4
 if(name==='people')list.forEach((geo,i)=>skin(geo,i>>1))
 const material=new T.MeshStandardMaterial({map,roughness:name==='cars'?.34:.86,metalness:name==='cars'?.10:0})
 library[name]={list,material}
}
export const loadActors=()=>Promise.all([load('people'),load('cars')])
const plane=new T.PlaneGeometry(1,1)
let sm
function shadow(w,length,y){
 sm??=new T.MeshBasicMaterial({map:mats.shadow.map,depthWrite:false,transparent:true,opacity:.92})
 const blob=new T.Mesh(plane,sm)
 blob.scale.set(w,length,1);blob.rotation.x=-Math.PI/2;blob.position.y=y
 return blob
}
export function vehicle(i){
 if(!library.cars)return new T.Group() // headless simulation
 const {list,material}=library.cars
 const g=new T.LOD()
 for(let j of [1,0]){
  const car=new T.Mesh(list[(i%6)*2+j],material)
  car.receiveShadow=true
  g.addLevel(car,j?0:33,.08)
 }
 g.add(shadow(3.69,6.6,.02))
 return g
}
export function rider(id){
 if(!library.people)return null
 const {list,material}=library.people
 const person=new T.Mesh(list[id*2],material)
 person.receiveShadow=true
 return person
}
const ramp=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
const pockets=new Set([2,7,9])
const coats=new Set([0,3,8,12])
// Loose sleeves need to rotate away from the hips.
// Follow mesh connectivity below the armpits, including coincident UV seams.
function sleeves(geo,id){
 const p=geo.attributes.position,h=geo.boundingBox.max.y
 const parent=Array.from({length:p.count},(_,i)=>i)
 const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]))
 const same=new Map(),seeds=[]
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].join('/')
  if(same.has(key))parent[i]=same.get(key)
  else same.set(key,i)
  if(Math.abs(p.getX(i))>.144*h&&p.getY(i)<.58*h&&p.getY(i)>.45*h)seeds.push(i)
 }
 const idx=geo.index.array
 for(let k=0;k<idx.length;k+=3){
  const a=idx[k],b=idx[k+1],c=idx[k+2]
  if(Math.max(p.getY(a),p.getY(b),p.getY(c))>(id===4?.625:.68)*h)continue
  parent[root(b)]=root(a);parent[root(c)]=root(a)
 }
 const arms=new Set(seeds.map(root))
 return i=>arms.has(root(i))
}
// Bone weights in standing pose, shared by everyone wearing the same outfit.
function skin(geo,id){
 const p=geo.attributes.position,H=geo.boundingBox.max.y
 const separate=(id===13||id===4)&&sleeves(geo,id)
 const w=new Float32Array(p.count*4),idx=new Uint16Array(p.count*4)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)/H,y=p.getY(i)/H,a=Math.abs(x),side=x>0?1:0,k=i*4
  if(separate&&y>.385&&y<.842){
   const shoulder=ramp(a,.078,.132)*(1-ramp(y,.747,.84))
   const mix=id===4?ramp(y,.55,.625):ramp(y,.59,.68)
   const arm=(separate(i)?1-mix:0)+mix*shoulder
   const upper=ramp(y,.554,.648),spine=ramp(y,.57,.68),head=ramp(y,.806,.864)
   idx.set([9+side,11+side,y>.8?2:0,1],k)
   const rest=y>.8?head:1-spine
   w.set([arm*upper,arm*(1-upper),(1-arm)*rest,(1-arm)*(1-rest)],k)
   continue
  }
  const arm=pockets.has(id)?0:ramp(a,id===5?.098:.106,id===5?.126:.139)*ramp(y,id===5?.145:.371,id===5?.216:.48)*(1-ramp(y,.723,.837))
  const head=ramp(y,.806,.864)
  const leg=(1-ramp(y,coats.has(id)?.272:.404,coats.has(id)?.49:.529))*(1-arm)
  const ankle=1-ramp(y,.048,.102),knee=1-ramp(y,.227,.309)
  const hip=3+3*side
  if(y<.57){
   idx.set([hip,hip+1,hip+2,0],k)
   w.set([leg*(1-knee),leg*(knee-ankle),leg*ankle,1-leg],k)
   if(arm>0&&y>.11){
    idx[k+2]=9+side;w[k+2]=arm;w[k+3]=Math.max(0,1-leg-arm)
   }
  }else{
   const torso=ramp(y,.57,.68)
   idx.set([0,1,2,9+side],k)
   w.set([(1-torso)*(1-arm),torso*(1-arm)*(1-head),head,arm],k)
  }
 }
 geo.setAttribute('skinIndex',new T.BufferAttribute(idx,4))
 geo.setAttribute('skinWeight',new T.BufferAttribute(w,4))
}
function bone(parent,x,y,z){
 const b=new T.Bone();b.position.set(x,y,z);parent.add(b);return b
}
export function human(id,variant=0){
 const {list,material}=library.people
 id%=list.length/2
 const base=list[id*2],h=base.boundingBox.max.y
 const body=new T.Group(),mesh=new T.SkinnedMesh(base,material)
 body.add(mesh);mesh.receiveShadow=true
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.88,0),1.38)
 const pelvis=bone(mesh,0,h*.483,0),spine=bone(pelvis,0,h*.103,0),neck=bone(spine,0,h*.242,0)
 const bones=[pelvis,spine,neck]
 for(const d of [-1,1]){
  const thigh=bone(pelvis,d*h*.055,0,-.02)
  const shin=bone(thigh,0,-.216*h,.019)
  const foot=bone(shin,0,-.22*h,-.028)
  bones.push(thigh,shin,foot)
 }
 for(const d of [-1,1])bones.push(bone(spine,d*h*.115,h*.181,0))
 if(id===13||id===4)for(let k=0;k<2;k++)bones.push(bone(bones[9+k],(k?1:-1)*h*.033,-h*.16,-.019))
 mesh.bind(new T.Skeleton(bones))
 const scale=.976+.048*(variant%1)
 body.scale.set(scale*(.96+.10*((variant*3.3)%1)),scale,scale)
 body.add(shadow(1.15,.87,.018))
 const swing=coats.has(id)?.78:1
 body.userData.pose=(now,phase,walk,distance,heading=0,reaction=-1)=>{
  mesh.geometry=list[id*2+(distance<24?1:0)]
  const breath=Math.sin(now*1.91+variant*12),shift=Math.sin(now*.77+variant*17)
  const stride=Math.cos(phase)*walk
  pelvis.position.y=h*.483+.004*breath+walk*(.018*Math.cos(2*phase)-.013)
  pelvis.position.x=.015*shift+.018*Math.sin(phase)*walk
  pelvis.rotation.set(.007,.105*stride,.018*shift+.025*walk*Math.sin(phase))
  spine.rotation.set(.023+walk*.044,-.247*stride+.08*shift,-.030*shift)
  neck.rotation.set(.03+.055*breath,heading+.24*Math.sin(.89*now+13*variant)-.07*stride,.027*shift)
  // Local time keeps each response independent of the global idle cycle.
  const t=reaction-.32*variant,style=Math.floor(variant*19)%4
  const amount=(1-.85*walk)*ramp(t,0,.42)*(1-ramp(t,1.45+variant*.65,2.58+variant*.5))
  const beat=Math.sin(t*(6+variant*2)),side=variant<.5?-1:1
  if(amount){
   const shrug=style===1
   spine.rotation.x+=amount*(shrug?-.08:.11+.035*beat)
   spine.rotation.y+=amount*side*(style===2?.29:.095)*beat
   neck.rotation.y=neck.rotation.y*(1-amount)+amount*(style===0?.36:.16)*beat
   neck.rotation.x+=amount*(style===3?.14*beat:-.075)
   neck.rotation.z+=side*amount*(shrug?.16:.06)
  }
  for(let k=0;k<2;k++){
   const q=phase+Math.PI*k
   const flex=walk*swing*(.06+.64*Math.max(0,-Math.sin(q))**2)
   const hip=walk*swing*(-.35*Math.cos(q))-.50*flex
   bones[3+k*3].rotation.x=hip
   bones[4+k*3].rotation.x=flex
   bones[5+k*3].rotation.x=-hip-flex+.24*walk*Math.max(0,-Math.sin(q))
   const arm=bones[9+k]
   arm.rotation.x=-.041+(.22*walk*Math.cos(q)+.033*breath)*(id===5?.4:1)
   const sign=k?1:-1
   arm.rotation.z=sign*(.019+.015*breath)
   // Keep pocketed hands and joined clothing in place. Free forearms
   // flex forward about the elbow, carrying the wrist and hand together.
   const elbow=bones[11+k]
   if(elbow){
    const lift=amount*(style===1?.72:sign===side?1:.18)
    arm.rotation.z+=sign*lift*(style===1?.36:.20)
    arm.rotation.x-=lift*(.38+.08*beat)
    elbow.rotation.x=-lift*(1.37+.18*beat)
    elbow.rotation.z=sign*lift*.25*beat
   }

  }
 }
 return body
}
