import {line,back,stops,returnStops} from './layout.js'
import {Batch,yaw} from './mesh.js'
const cream=0xfff6da,iron=0x34434a,steel=0x7d888a,dark=0x282931
function halt(b,s,i){
 const incoming=i<0
 for(let m=-34;m<4;m+=2){
  const z=s+m+1
  b.box(2.96,.067,z,3.4,.37,2,0x91898a)
  b.floor(2.96,.255,z,3.41,2,0xfef7de,'concrete',[0,0,.85,.5])
  b.floor(1.38,.26,z,.22,2,cream)
  b.floor(1.62,.26,z,.21,2,0xf5bc45)
  for(let k=0;k<8;k++)b.floor(1.62,.264,z-.95+.25*k,.17,.034,0xda8f25)
 }
 const sign=s-6.2
 b.beam([3.37,0,sign],[3.37,4.05,sign],.104,steel)
 for(let x of [-1,1])b.box(3.37+x*1.54,3.63,sign,.061,.75,.119,iron)
 b.box(3.37,3.63,sign,3.05,.737,.106,iron)
 for(let v of [-1,1])b.face(3.37,3.63,sign+v*.06,-v*3,.65,0xffffff,incoming?'tramstop':'name'+i)
 b.box(3.37,2,sign,.64,.94,.086,cream)
 for(let k=0;k<16;k++)b.box(3.37,2.38-k*.05,sign,.54,.021,.099,k===0?0x1e659f:0x6c7c7a)
 const z=s-16
 b.box(3.88,3.01,z,1.89,.16,7.93,iron)
 b.box(3.88,3.11,z,1.93,.05,7.97,steel)
 b.box(3.11,2.941,z,.11,.07,7.69,cream)
 b.side(4.58,1.67,z,7.67,2.34,0x9ebbc6,'window')
 for(let j of [-1,1])b.face(3.97,1.67,z+j*3.81,1.24,2.34,0x9ebbc6,'window')
 for(let j=-2;j<=2;j++){
  b.box(4.53,1.56,z+j*1.9,.087,2.79,.091,iron)
  if(Math.abs(j)===2)b.box(3.37,1.56,z+j*1.9,.082,2.79,.083,iron)
  if(j%2)b.box(4.16,.49,z+j*1.63,.32,.48,.097,iron)
 }
 for(let j=0;j<4;j++)b.box(4.37,1.03+j*.115,z,.064,.1,4.61,0xb66c39)
 b.box(4.12,.741,z,.55,.092,4.61,0xd18b4e)
 b.box(4.52,1.54,z,.054,.043,7.65,cream)
 b.box(3.91,1.59,z-3.8,1.09,1.91,.102,0x1a576a)
 b.face(3.91,1.9,z-3.737,-1.04,1.04,0xffffff,'tramstop')
 b.beam([1.81,0,s+3.28],[1.81,2.16,s+3.28],.063,steel)
 b.face(1.81,2.04,s+3.23,.4,.4,0xffffff,'marker')
 b.floor(0,.016,s+1.23,2.43,.14,cream)
}
function support(b,s){
 const p=s<245?4.89:s>1160&&s<1610?10.9:2.27
 b.beam([p,-.12,s],[p,7.89,s],.203,0x495256,.14,8)
 b.beam([p,-.1,s],[p,.79,s],.31,iron,.26,8)
 b.beam([p,6.17,s],[-.66,5.84,s],.065,iron)
 b.beam([p,7.56,s],[.12,5.89,s],.038,iron)
 b.beam([.02,5.5,s],[.02,5.94,s],.054,iron)
 b.beam([.07,5.54,s],[.97,5.93,s],.038,iron)
 for(const x of [p-.97,p-.79,p-.6])b.box(x,6.05,s,.095,.177,.17,dark)
 b.beam([p,7.58,s],[p+1.67,8.1,s],.069,iron)
 b.box(p+2,8.12,s,.91,.124,.32,iron)
 b.box(p+2,8.05,s,.78,.051,.27,0xffedc9,2)
}
// 1,067 mm running gauge. The contact line bends between suspension points.
export function railway(reverse,from,to){
 const path=reverse?back:line,b=new Batch(path),stations=reverse?returnStops:stops
 const end=stations.at(-1)[1]
 for(let s=from;s<Math.min(to,end);){
  let step=Math.min(end-s,to-s,Math.abs(yaw(s+4,path)-yaw(s,path))>.035?1:3)
  const z=s+step/2,loose=reverse?s>3760&&s<4810:s>905&&s<1945
  if(!reverse&&s>=1173&&s<=1602){
   b.box(-2.34,-.52,z,24,.88,step,0x988f8a)
   b.floor(-2.34,-.068,z,23.94,step,0xffffff,'road',[0,s/5,4.8,(s+step)/5])
   for(const d of [-1,1]){
    const edge=-2.34+d*11.9
    b.box(edge,.12,z,.38,.51,step,0x999897)
    b.box(edge,.66,z,.059,1.01,.076,iron)
    for(let height of [.59,.83,1.17])b.box(edge,height,z,.07,.064,step,steel)
    if(s%9===0)b.floor(-2.34+d*8.37,-.052,z,.13,step,cream)
   }
   if(s%24===0&&s>1200&&s<1584)for(let d of [-1,1])b.box(-2.34+6*d,-4,z,1.76,7.42,1.53,0x9c948e)
  }
  b.floor(0,-.022,z,3.09,step,loose?0xb9babc:0xa9a3a0,loose?'ballast':'concrete',[0,s/4,.78,(s+step)/4])
  if(loose)for(let j=.33;j<step;j+=.67)b.floor(0,-.014,s+j,1.92,.22,0x857a74)
  for(let d of [-1,1]){
   b.floor(d*.554,-.007,z,.174,step,0x262632)
   b.floor(d*.576,.001,z,.085,step,0xc4ccce)
   b.floor(d*.588,.003,z,.026,step,0xf8eedc)
  }
  b.beam([0,5.5,s],[0,5.5,s+step],.028,dark)
  b.beam([.14,6.05,s],[.14,6.05,s+step],.016,iron)
  s+=step
 }
 for(let s=Math.ceil(from/32)*32;s<to&&s<end;s+=32){
  if(!stations.some(([,z])=>s>=z-36&&s<=z+8))support(b,s)
  for(let j=0;j<4&&s+j*8<end;j++)b.beam([.14,6.05,s+j*8],[0,5.5,s+j*8],.018,iron)
 }
 for(let [i,[name,s]] of stations.entries()){
  if(s<from||s>=to||reverse&&(s===0||s===end))continue
  halt(b,s,reverse?-1:i)
 }
 return b.finish()
}
export function zebra(b,z){
 for(let i=-8;i<=8;i++)b.floor(i*.89,-.012,z,.414,3.05,0xe5dfcd)
 for(let x of [-7.8,7.7]){
  b.beam([x,0,z],[x,3.48,z],.082,steel)
  b.box(x,3.1,z,.686,.686,.072,0x1769ac)
  b.quad([x-.29,2.84,z-.042],[x+.29,2.84,z-.042],[x,3.36,z-.042],[x,3.36,z-.042],cream)
  b.beam([x,3.18,z-.052],[x-.04,2.99,z-.052],.068,iron)
  for(let d of [-1,1])b.beam([x-.04,3,z-.052],[x+d*.083,2.867,z-.052],.044,iron)
 }
}
export function signal(b,z){
 const x=2.26
 b.beam([x,0,z],[x,3.69,z],.087,steel)
 b.box(x,3.39,z,.431,1.02,.276,dark)
 for(let i=0;i<3;i++){
  b.box(x,3.69-i*.3,z-.226,.373,.039,.305,iron)
  b.face(x,3.54-i*.3,z-.153,.212,.208,i===2?0x66ffaa:0x181e22)
 }
 b.face(x,2.94,z-.17,.89,.89,0x58ffbb,'halo')
}
