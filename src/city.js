import {covered} from './buildings.js'
import * as T from 'three'
import data from '../public/streets.json' with {type:'json'}
import {line,back} from './layout.js'
import {Batch,point,rand,dispose,v3,position} from './mesh.js'
import {railway,zebra,signal} from './track.js'
import {landmarks} from './landmarks.js'
const white=0xffffff,iron=0x354052
// Create continuous sidewalks and street surfaces around OSM ways.
function ribbon(b,p,w,y,mat,col=white,offset=0){
 let left,right,len=0
 for(let i=0;i<p.length;i+=2){
  const x=p[i],n=p[i+1],a=Math.max(0,i-2),c=Math.min(p.length-2,i+2)
  const dx=p[c]-p[a],dn=p[c+1]-p[a+1],h=Math.hypot(dx,dn)||1
  const at=d=>[x+d*dn/h,y,n-d*dx/h]
  const l=at(offset-w/2),r=at(offset+w/2)
  if(i){
   const length=Math.hypot(x-p[i-2],n-p[i-1])
   const m=Math.ceil(length/4)
   function mix(a,b,t){return [a[0]+t*(b[0]-a[0]),y,a[2]+t*(b[2]-a[2])]}
   for(let j=0;j<m;j++){
    const u=j/m,v=(j+1)/m
    b.quad(mix(left,l,u),mix(right,r,u),mix(right,r,v),mix(left,l,v),col,mat,[0,(len+u*length)*.2,w*.2,(len+v*length)*.2])
   }
   len+=length
  }
  left=l;right=r
 }
}
function street(b,[s,kind,w,p]){
 if(kind===1){
  ribbon(b,p,w+3.7,-.115,'concrete',0xf0e9e2)
  ribbon(b,p,w,-.079,'road')
  if(w>5.8){
   for(let d of [-1,1])ribbon(b,p,.1,-.072,'plain',0xe5ddc4,d*(w/2-.26))
   for(let j=2;j<p.length;j+=2){
    const x=p[j-2],n=p[j-1],u=p[j]-x,v=p[j+1]-n,dist=Math.hypot(u,v)
    for(let r=2;r<dist-3;r+=7)ribbon(b,[x+u*r/dist,n+v*r/dist,x+u*(r+3)/dist,n+v*(r+3)/dist],.137,-.072,'plain',0xd3ccbc)
   }
  }
 }else if(kind===2)ribbon(b,p,w,-.102,'concrete',0xf7eee3)
 else{
  ribbon(b,p,3.21,-.089,'ballast')
  for(let d of [-1,1])ribbon(b,p,.128,-.081,'plain',0xb3ada8,d*.76)
 }
}
function loop(p){
 const pts=[]
 for(let i=0;i<p.length;i+=2)pts.push(new T.Vector2(p[i],p[i+1]))
 if(T.ShapeUtils.isClockWise(pts))pts.reverse()
 return pts
}
function cap(b,p,y,col,mat='plain'){
 const tris=T.ShapeUtils.triangulateShape(p,[])
 for(let [i,j,k] of tris){
  const v=t=>[p[t].x,y,p[t].y]
  if(y<0)patch(b,v(i),v(j),v(k),col,mat)
  else b.quad(v(i),v(j),v(k),v(i),col,mat,[0,0,4,4])
 }
}
// Subdivide long park faces so they follow the hillside without crossing rails.
function patch(b,a,c,d,col,mat,depth=0){
 const len=(p,q)=>(p[0]-q[0])**2+(p[2]-q[2])**2
 const ac=len(a,c),cd=len(c,d),da=len(d,a)
 if(Math.max(ac,cd,da)<72||depth===16){
  b.quad(a,c,d,a,col,mat,[0,0,.9,.9]);return
 }
 if(cd>ac&&cd>=da)[a,c,d]=[c,d,a]
 else if(da>ac&&da>cd)[a,c,d]=[d,a,c]
 const m=[(a[0]+c[0])/2,a[1],(a[2]+c[2])/2]
 patch(b,a,m,d,col,mat,depth+1);patch(b,m,c,d,col,mat,depth+1)
}
const paints=[0xfff4d7,0xffecd9,0xd2e5e8,0xf8ddd0,0xfef7e8,0xdfdaca,0xf2cdac]
function block(b,[s,id,kind,h,roof,coords]){
 const p=loop(coords),r=rand(id)
 const [e,n]=point(s),centre=p.reduce((a,c)=>a.add(c),new T.Vector2()).divideScalar(p.length)
 const d=centre.distanceTo(new T.Vector2(e,n))
 const hue=kind===1?0xc7dcec:paints[Math.floor(r()*paints.length)]
 const u=(kind%2)*.5,v=kind<2?.5:0,floors=Math.max(1,Math.round(h/3.6))
 const roofColour=roof===1?0xa9472c:roof===2?0x4d5356:0x76777e
 const pt=(a,y,tone=1)=>[a.x,y,a.y,tone]
 const lifted=roof&&p.length<13
 const raise=Math.min(4.35,h*.38)
 const ridge=[]
 if(lifted){
  let axis=new T.Vector2()
  p.forEach((a,j)=>{
   const edge=p[(j+1)%p.length].clone().sub(a)
   if(edge.lengthSq()>axis.lengthSq())axis=edge
  })
  axis.normalize()
  for(const a of p)ridge.push(centre.clone().addScaledVector(axis,a.clone().sub(centre).dot(axis)*.64))
 }
 for(let j=0;j<p.length;j++){
  let a=p[j],c=p[(j+1)%p.length],w=a.distanceTo(c)
  if(w<.03)continue
  const bays=Math.max(1,Math.round(w/(kind===1?2.64:3.29)))
  let nx=(c.y-a.y)/w,nn=(a.x-c.x)/w
  const near=(e-a.x)*nx+(n-a.y)*nn
  const face=(x1,x2,y1,y2,out,color,mat,uv,shade=1)=>{
   const get=(x,y,f)=>[a.x+x*(c.x-a.x)+out*nx,y,a.y+x*(c.y-a.y)+out*nn,f]
   b.quad(get(x1,y1,y1<.1?.64:1),get(x2,y1,y1<.1?.64:1),get(x2,y2,1),get(x1,y2,1),color,mat,uv,shade)
  }
  if(d<124||h>28){
   for(let x=0;x<bays;x+=5)for(let y=0;y<floors;y+=4){
    const cols=Math.min(5,bays-x),rows=Math.min(4,floors-y)
    face(x/bays,(x+cols)/bays,y?y*h/floors:-.33,(y+rows)*h/floors,0,hue,'wall',[u+.003,v+.003,u+cols*.1-.003,v+rows*.125-.003],1.25)
   }
  }else face(0,1,-.28,h,0,hue,'wall',[u+.002,v+.002,u+.496,v+.496])
  if(lifted){
   const m=ridge[j],o=ridge[(j+1)%p.length]
   b.quad(pt(a,h),pt(c,h),pt(o,h+raise),pt(m,h+raise),roofColour)
  }
  if(d>80||near<0||w<2.3)continue
  face(0,1,-.3,.52,.046,0x716b68)
  face(0,1,h-.36,h+.067,.078,kind===1?0x30363b:0xe1d6b8)
  b.beam(pt(a,0),pt(a,h),.13,0x767476)
  if(w>7&&s>1270&&s<4850&&r()<.65&&h<34&&id!==26889455){
   face(.07,.93,.11,3.22,.085,iron)
   const windows=Math.max(3,Math.round(w/1.45))
   for(let k=0;k<windows;k++)face(.08+.84*k/windows,.08+.84*(k+.942)/windows,.31,2.62,.113,0x9fb2c6,'glass')
   face(.08,.92,2.69,3.48,.16,0x283138)
   const width=Math.min(.37,2.56/w)
   face(.5-width,.5+width,2.7,3.469,.18,white,'shop'+Math.floor(r()*8))
  }
 }
 if(!lifted)cap(b,p,h,roofColour)
 if(roof&&d<93)b.box(centre.x,h+(lifted?raise:0),centre.y,1.02,2.82,.91,0x884534)
}
function tree(b,[s,x,z,r],random){
 const col=[0xffac34,0xf88a2f,0xebbb43,0xafb63c,0xe36b25,0x94ae45,0xffd261,0xe07038][Math.floor(random()*8)]
 let h=r*.96+3.3
 b.beam([x,-.4,z],[x+.14,h,z],r*.113,0x59453b,r*.057,6)
 for(let j=0;j<4;j++){
  const a=j*1.57+random(),X=x+Math.cos(a)*r*.61,Z=z+Math.sin(a)*r*.61
  b.beam([x,h*.41+.45*j,z],[X,h+.3,Z],.176,0x614538,.044)
  const f=r*(.93+.29*random()),y=h+r*random()*.6
  b.quad([X-f*.8,y-f,Z-f*.6,.66],[X+f*.8,y-f,Z+f*.6,.66],[X+f*.8,y+f,Z+f*.6,1.6],[X-f*.8,y+f,Z-f*.6,1.6],col,'leaves')
 }
 b.face(x,h+r*.42,z,r*2.78,r*3.19,col,'leaves')
 b.side(x,h+r*.5,z,r*2.81,r*3.15,col,'leaves')

 b.floor(x,-.041,z,r*3,r*3,white,'shadow')
}
function motorcar(b,[s,x,z,angle],r){
 const col=[0xc0c5cc,0x3b434c,0x456d8f,0x8c3432,0x223342,0xe9e7e4][Math.floor(r()*6)]
 const c=Math.cos(angle),a=Math.sin(angle)
 const at=(u,y,v)=>[x+u*c+v*a,y,z-u*a+v*c]
 const panel=(u,y,v,l,t,d,color,mat)=>b.quad(at(u,y,v),at(l,y,d),at(l,t,d),at(u,t,v),color,mat)
 for(const side of [-1,1]){
  let u=side*.91,v=side*2.12
  panel(u,.13,-2.12,u,.814,2.12,col)
  b.quad(at(u,.807,-1.59),at(u,.807,1.38),at(u*.84,1.41,.56),at(u*.84,1.41,-1.04),0x667184,'glass')
  panel(-.91,.13,v,.91,.816,v,col)
  b.quad(at(-.91,.81,v),at(.91,.81,v),at(.91,.81,side>0?1.38:-1.59),at(-.91,.81,side>0?1.38:-1.59),col)
  for(let j of [-1,1]){
   const m=side*1.35
   b.beam(at(j*.83,.25,m),at(j*.955,.25,m),.505,0x161b22,.505,12)
   panel(j*.54,.5,v*1.005,j*.842,.676,v*1.005,side>0?0xffe7b3:0xc12418)
   panel(j*.964,.064,m-.24,j*.964,.455,m+.24,0x20232a)
   panel(j*.966,.126,m-.126,j*.966,.379,m+.126,0x697280)
  }
  b.quad(at(-.91,.81,side>0?1.38:-1.59),at(.91,.81,side>0?1.38:-1.59),at(.76,1.41,side>0?.56:-1.04),at(-.76,1.41,side>0?.56:-1.04),0x7d95a6,'glass')
 }
 b.quad(at(-.76,1.41,-1.04),at(.76,1.41,-1.04),at(.76,1.41,.56),at(-.76,1.41,.56),col)
 b.quad(at(-1.89,-.04,-3),at(1.89,-.04,-3),at(1.89,-.04,3),at(-1.89,-.04,3),white,'shadow')
}

// Lane offsets follow the mapped one-way carriageways beside the tram.
function lane(s,dir){
 const path=data.traffic[dir<0?1:0],p=s/5,i=Math.floor(p)
 return dir*(path[i]+(path[i+1]-path[i])*(p-i))
}
export function traffic(scene){
 const r=rand(725),cars=[]
 // Share six car geometries across the two moving streams.
 const models=Array.from({length:6},()=>{
  const b=new Batch()
  motorcar(b,[0,0,0,0],r)
  const car=b.finish()
  car.traverse(o=>{o.castShadow=false})
  return car
 })
 for(const dir of [-1,1])for(let i=0;i<44;i++){
  const car=models[Math.floor(6*r())].clone()
  cars.push({car,dir,phase:(i+r()*.61)*4590/44})
  scene.add(car)
 }
 return g=>{
  for(const {car,dir,phase} of cars){
   const s=255+((phase+8.96*g.time*dir)%4590+4590)%4590
   car.visible=Math.abs(g.s-s)<255
   if(!car.visible)continue
   car.position.copy(v3(lane(s,dir),.008,s))
   car.lookAt(v3(lane(s-dir,dir),.008,s-dir))
   car.scale.setScalar(Math.min(1,(s-255)/19,(4845-s)/19))
  }
 }
}
const size=180
function district(idx){
 const a=idx*size,z=a+size,near=([s])=>s>=a&&s<z
 const b=new Batch(null,true),local=new Batch(line),random=rand(741+idx)
 for(let record of data.buildings)if(near(record)&&!covered.has(record[1]))block(b,record)
 for(let [s,k,p] of data.parks)if(near([s]))cap(b,loop(p),k?-.126:-.128,k?0x42778a:0xdad07d,k?'plain':'grass')
 for(let record of data.roads)if(near(record))street(b,record)
 for(let [s,p] of data.spurs)if(near([s])){
  ribbon(b,p,2.92,-.038,'road',0xc8c5c6)
  for(let d of [-1,1]){
   ribbon(b,p,.166,-.006,'plain',0x252322,d*.55)
   ribbon(b,p,.082,.002,'plain',0xb4b1ac,d*.574)
  }
 }
 for(let row of data.trees)if(near(row))tree(b,row,random)
 for(let row of data.cars)if(near(row)&&!(row[0]>1180&&row[0]<1610))motorcar(b,row,random)
 for(let row of data.lamps)if(near(row)){
  const [,x,n]=row
  b.beam([x,0,n],[x,7.9,n],.134,iron,.093)
  b.box(x,7.87,n,.77,.192,.387,0xffe3bb)
 }
 for(const s of data.crossings)if(near([s]))zebra(local,s)
 for(const s of [200,768,1980,2268,2608,2914,2950,3390,3564,3781,3930,4128,4456,4813,5147])if(near([s]))signal(local,s)
 for(let s=Math.max(255,a);s<Math.min(4845,z);s+=3){
  for(let dir of [1,-1]){
   const x=lane(s,dir),u=lane(s+3,dir)
   const at=(x,s,d)=>[x+d,-.066,s]
   local.quad(at(x,s,-1.68),at(x,s,1.68),at(u,s+3,1.68),at(u,s+3,-1.68),white,'road',[0,s/5,.672,(s+3)/5])
  }
 }
 const group=b.finish()
 group.add(local.finish(),railway(false,a,z))
 return group
}
export function neighbourhoods(scene){
 // One continuous terrain mesh. Only allocate detailed cells near the rails.
 const ground=new Batch(null,true),cells=new Set()
 for(let s=0;s<5420;s+=50){
  const [x,n]=point(s)
  for(let a=-5;a<=5;a++)for(let c=-5;c<=5;c++){
   const X=(Math.floor(x/80)+a)*80,N=(Math.floor(n/80)+c)*80
   const id=X+':'+N
   if(cells.has(id))continue
   cells.add(id)
   for(let i=0;i<10;i++)for(let j=0;j<10;j++)
    ground.floor(X+i*8+4,-.20,N+j*8+4,8,8,0xcac6bb,'concrete',[0,0,1,1])
  }
 }
 scene.add(ground.finish(),landmarks())
 const stream=new Map()
 let prev
 return s=>{
  const k=Math.floor(s/size)
  if(k===prev)return
  prev=k
  const keep=new Set()
  function load(id,create){
   keep.add(id)
   if(stream.has(id))return
   const g=create()
   scene.add(g);stream.set(id,g)
  }
  for(let j=0;j<=Math.floor(5368/size);j++){
   if(Math.abs(k-j)<=3)load(j,()=>district(j))
   if(Math.abs(s-(5726-(j+.5)*size))<690)load('r'+j,()=>railway(true,j*size,(j+1)*size))
  }
  for(let [id,g] of stream)if(!keep.has(id)){dispose(g);stream.delete(id)}
 }
}
