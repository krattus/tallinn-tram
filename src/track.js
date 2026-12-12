import streets from '../public/streets.json' with {type:'json'}
import {line,back,stops,returnStops} from './layout.js'
import {Batch,yaw,elevation} from './mesh.js'
const cream=0xfff6da,iron=0x34434a,steel=0x7d888a,dark=0x282931
function halt(b,s,board){
 for(let m=-34;m<4;m+=2){
  const z=s+m+1
  b.box(2.96,.067,z,3.4,.37,2,0x91898a)
  b.floor(2.96,.26,z,3.41,2,0xfff9f2,'concrete',[0,0,1,.59])
  b.floor(4.51,.269,z,.29,1.99,0xd2ccbc,'marking')
  b.face(4.49,.10,z,.29,.28,0x837e76)
  b.side(4.665,.09,z,1.98,.34,0x9a968c,'marking')
  if(m>=-32&&m<=-4){
   b.beam([4.56,.27,z],[4.56,1.26,z],.05,steel,.043,7)
   for(const y of [.62,1.26])b.beam([4.56,y,z-1],[4.56,y,z+1],.042,steel,.042,6)
  }
  b.floor(1.38,.27,z,.22,2,cream)
  b.floor(1.62,.272,z,.21,2,0xf5bc45)
  for(let k=0;k<8;k++)b.floor(1.62,.278,z-.95+.25*k,.17,.034,0xda8f25)
 }
 const sign=s-5.47
 b.beam([3.75,0,sign],[3.75,4.05,sign],.104,steel)
 for(let x of [-1,1])b.box(3.75+x*1.54,3.63,sign,.061,.75,.119,iron)
 b.box(3.75,3.63,sign,3.05,.737,.106,iron)
 for(let v of [-1,1])b.face(3.75,3.63,sign+v*.06,-v*3,.65,0xffffff,board)
 b.box(3.75,1.78,sign,.56,.874,.085,iron)
 for(const d of [-1,1])b.face(3.75,1.78,sign+d*.048,-d*.512,.819,0xffffff,'timetable')
 // Round litter bin with a recessed opening and brushed rim.
 const bin=s-10.55
 b.beam([4.12,.27,bin],[4.12,1.03,bin],.361,0x465254,.385,16)
 b.beam([4.12,1.03,bin],[4.12,1.08,bin],.411,0xc3c8c4,.411,16)
 b.beam([4.12,1.08,bin],[4.12,1.15,bin],.39,0x253039,.32,16)
 b.floor(4.12,1.148,bin,.313,.313,dark)
 const z=s-16
 b.floor(3.88,3.07,z,1.89,7.93,0xd4e8ec,'window')
 for(const x of [2.94,4.82])b.box(x,3.06,z,.069,.15,8,iron)
 for(let k=-4;k<=4;k++)b.box(3.88,3.03,z+k*.986,1.89,.096,.056,steel)
 b.box(3.11,2.941,z,.11,.07,7.69,cream)
 b.side(4.58,1.67,z,7.67,2.34,0x9ebbc6,'window')
 for(let j of [-1,1])b.face(3.97,1.67,z+j*3.81,1.24,2.34,0x9ebbc6,'window')
 for(let j=-2;j<=2;j++){
  b.box(4.53,1.56,z+j*1.9,.087,2.79,.091,iron)
  if(Math.abs(j)===2)b.box(3.75,1.56,z+j*1.9,.082,2.79,.083,iron)
  if(j%2)b.box(4.16,.49,z+j*1.63,.32,.48,.097,iron)
 }
 for(let j=0;j<4;j++)b.box(4.37,1.03+j*.115,z,.064,.1,4.61,0xb66c39)
 b.box(4.12,.741,z,.55,.092,4.61,0xd18b4e)
 b.box(4.52,1.54,z,.054,.043,7.65,cream)
 b.box(3.91,1.59,z-3.8,1.09,1.91,.102,0x1a576a)
 for(const v of [-1,1])b.face(3.91,1.59,z-3.8+v*.063,-v*1.02,1.82,0xffffff,'poster')
 for(let j=0;j<46;j++)b.side(4.565,1.61+j%2*.107,z-3.68+j*.16,.067,.047,0xe9efed)
 b.floor(3.98,.278,z,3.1,9.4,0xffffff,'shadow')
 b.beam([1.81,0,s+3.28],[1.81,2.16,s+3.28],.063,steel)
 b.box(1.81,2.04,s+3.28,.3,.322,.037,iron)
 b.face(1.81,2.04,s+3.245,.256,.277,0xffffff,'marker')
 if(s>550){
  b.beam([3.15,.2,s-33.36],[3.15,1.89,s-33.36],.056,steel)
  b.face(3.15,1.67,s-33.408,.65,.65,0xffffff,'keepRight')
  for(let k=0;k<4;k++)b.box(3.15,.4+k*.218,s-33.36,.184,.22,.12,k%2?0xf3f2e9:0xd33732)
 }
 b.floor(0,.016,s+1.23,2.43,.14,cream)
}
function mast(b,p,s,dir){
 const base=0x576066
 b.beam([p,-.22,s],[p,8.26,s],.159,base,.088,9)
 b.beam([p,-.19,s],[p,.69,s],.205,iron,.18,8)
 for(const h of [.68,5.89,6.86,7.06,7.53])b.beam([p,h,s],[p,h+.063,s],.172,steel,.172,8)
 b.beam([p,7.93,s],[p+dir*2.3,8.43,s],.078,base,.048,8)
 b.beam([p,7.54,s],[p+dir*1.38,8.24,s],.033,steel)
 b.box(p+dir*2.48,8.466,s,1.13,.127,.321,iron)
 b.box(p+dir*2.48,8.38,s,.94,.049,.253,0xffedc9,2.15)
}
function support(b,s,reverse){
 const n=reverse?5726-s:s
 const shared=n>=911&&n<4860
 if(reverse&&shared)return
 const bridge=n>1152&&n<1632
 const i=Math.max(0,Math.min(1073,Math.round(n/5)))
 const R=bridge?9.42:shared?streets.traffic[0][i]+2.39:5.1
 const L=bridge?-14.1:shared?-streets.traffic[1][i]-2.52:-4.8
 mast(b,R,s,-1)
 if(shared)mast(b,L,s,1)
 else b.beam([R,6.54,s],[-.49,5.91,s],.058,iron)
 for(const offset of [0,.48]){
  const cable=x=>[x,5.85+offset+.99*((x+1.45)/Math.max(R,-L))**2,s]
  if(shared){
   for(let k=0;k<6;k++){
    const a=L+k*(R-L)/6
    b.beam(cable(a),cable(a+(R-L)/6),.018,dark)
   }
   for(const x of [R-1,L+1]){
    b.beam(cable(x-.18),cable(x+.18),.069,0x333437)
    for(let k=-2;k<=2;k++)b.beam(cable(x+k*.068),cable(x+k*.068+.025),.127,iron)
   }
  }
 }
 for(const x of shared?[0,bridge?-4.6:-3.22]:[0]){
  b.beam([x,5.5,s],[x,6.33,s],.038,iron)
  b.beam([x,5.52,s],[x+.89,5.92,s],.035,iron)
  b.beam([x-.76,6.32,s],[x,5.85,s],.023,dark)
  b.box(x,5.555,s,.14,.055,.226,steel)
 }
}
// 1,067 mm running gauge. The contact line bends between suspension points.
export function railway(reverse,from,to){
 const path=reverse?back:line,b=new Batch(path),stations=reverse?returnStops:stops
 const end=stations.at(-1)[1]
 for(let s=from;s<Math.min(to,end);){
  let step=Math.min(end-s,to-s,Math.abs(yaw(s+4,path)-yaw(s,path))>.035?1:3)
  const z=s+step/2,loose=reverse?s>3760&&s<4810:s>905&&s<1945
  if(!reverse&&s>=1152&&s<1632){
   b.box(-2.34,-.52,z,24,.88,step,0x988f8a)
   b.floor(-2.34,-.068,z,23.94,step,0xffffff,'road',[0,s/5,4.8,(s+step)/5])
   for(const d of [-1,1]){
    const edge=-2.34+d*11.9
    b.box(edge,.12,z,.38,.51,step,0x999897)
    b.box(edge,.66,z,.059,1.01,.076,iron)
    for(let height of [.59,.83,1.17])b.box(edge,height,z,.07,.064,step,steel)
    if(s%9===0)b.floor(-2.34+d*8.37,-.052,z,.13,step,cream)
   }
   if(s%24===0&&s>1170&&s<1623)for(let d of [-1,1]){
     const h=Math.max(1.2,elevation(z)+.64)
     b.box(-2.34+6*d,-h/2-.66,z,1.76,h,1.53,0x9c948e)
   }
  }
  b.floor(0,-.022,z,3.09,step,loose?0xb9babc:0xeee9e6,loose?'ballast':'track',[0,s/4,1,(s+step)/4])
  if(loose)for(let j=.33;j<step;j+=.67)b.floor(0,-.014,s+j,1.92,.22,0x857a74)
  for(let d of [-1,1]){
   b.floor(d*.554,-.009,z,.195,step,0x433a36)
   b.floor(d*.542,-.006,z,.113,step,0x191a1f)
   b.floor(d*.571,.001,z,.068,step,0xc5c9cc,'rail')
   b.floor(d*.59,.003,z,.015,step,0xe1ddd7,'rail')
  }
  b.beam([0,5.5,s],[0,5.5,s+step],.028,dark)
  b.beam([.14,6.05,s],[.14,6.05,s+step],.016,iron)
  s+=step
 }
 for(let s=Math.ceil(from/32)*32;s<to&&s<end;s+=32){
  if(!reverse&&s===0)continue
  support(b,s,reverse)
  for(let j=0;j<4&&s+j*8<end;j++)b.beam([.14,6.05,s+j*8],[0,5.5,s+j*8],.018,iron)
 }
 for(let [i,[name,s]] of stations.entries()){
  if(s<from||s>=to||reverse&&(s===0||s===end))continue
  halt(b,s,(reverse?'return':'name')+i)
 }
 return b.finish()
}
export function zebra(b,z){
 const k=Math.round(z/5),L=-streets.traffic[1][k]-2.31,R=streets.traffic[0][k]+2.31
 for(let i=Math.ceil(L+.56);i<R-.56;i++)b.floor(i,-.012,z,.48,3.05,0xf6f4ee,'marking',[0,0,.16,1])
 for(let x of [L,R]){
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
