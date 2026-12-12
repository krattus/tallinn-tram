import walls from '../public/street/elevations.json' with {type:'json'}
import locations from '../public/street/locations.json' with {type:'json'}
import {canvas,rand,mats} from './mesh.js'
import * as T from 'three'
const list=locations.fronts,rows=Math.ceil(list.length/4)
const colors=['#123337','#594336','#303a46','#714432','#922721','#1f354f','#173d39','#112b40']
export function shopMaterials(){
 const signs=canvas(2048,rows*80,c=>{
  list.forEach(([s,center,t,n,width,kind,name],i)=>{
   const x=(i%4)*512,y=Math.floor(i/4)*80
   c.save();c.translate(x,y)
   c.fillStyle=kind==='pharmacy'?'#007644':colors[s%8]
   c.fillRect(0,0,512,80)
   c.fillStyle='#ffedcb';c.textBaseline='middle';c.textAlign='center'
   c.font=(i%3?'bold 47px Arial':'italic bold 53px Georgia')
   c.fillText(i%3===1?name.toUpperCase():name,256,43,462)
   c.restore()
  })
 })
 const interiors=canvas(1024,512,(c,w,h)=>{
  const r=rand(331)
  for(let p=0;p<4;p++){
   c.save();c.translate(p*256,0)
   const bg=c.createLinearGradient(0,0,0,h)
   bg.addColorStop(0,'#272321');bg.addColorStop(.33,p%2?'#987560':'#756849');bg.addColorStop(1,'#24262b')
   c.fillStyle=bg;c.fillRect(0,0,256,h)
   for(let k=0;k<5;k++){
    for(let a=0;a<23;a++){
     const y=226+54*k
     c.fillStyle=['#6c312f','#d1bb8c','#473641','#f8e4ab','#bf7b4a','#f3f5ee'][Math.floor(r()*6)]
     c.globalAlpha=.21+r()*.29
     c.fillRect(12+a*10,y,4+r()*7,-21-r()*25)
     c.fillStyle='#282128';c.fillRect(0,y,256,10)
    }
   }
   c.globalAlpha=1
   for(let u of [48,178]){
    const y=100+r()*70
    c.fillStyle='#463934';c.fillRect(u-1,0,3,y)
    c.fillStyle='#fff7c4';c.shadowColor='#ffba61';c.shadowBlur=23
    c.beginPath();c.arc(u,y,10,0,7);c.fill();c.fill();c.shadowBlur=0
   }
   c.fillStyle='#2d394868';c.fillRect(0,0,256,512)
   c.restore()
  }
 })
 for(let [id,map] of [['shops',signs],['interior',interiors]])mats[id]=new T.MeshBasicMaterial({map,side:T.DoubleSide})
}
// These are mapped business locations projected onto their nearest street-facing
// wall. The window treatment is illustrative and uses original lettering.
export function shops(b,from,to){
 trim(b,from,to)
 list.forEach(([s,c,t,n,w,kind,name],i)=>{
  if(s<from||s>=to)return
  const at=(u,h,d)=>[c[0]-n[1]*u+n[0]*d,h,c[1]+n[0]*u+n[1]*d]
  const panel=(l,r,y,z,d,color,mat,uv)=>b.quad(at(l,y,d),at(r,y,d),at(r,z,d),at(l,z,d),color,mat,uv)
  const half=w*.5,m=Math.max(3,Math.round(w/1.35))
  const frame=i%3?0x2b3234:0x514030
  panel(-half,half,-.3,3.33,.08,frame)
  for(let j=0;j<m;j++){
   const door=j===Math.floor(m/2),u=((j+i)%4)/4
   const a=-half+j*w/m+.049,d=a+w/m-.098
   panel(a,d,door?.01:.27,2.57,.109,0xffffff,'interior',[u+.002,0,u+.248,1])
   panel(a,d,door?.01:.27,2.57,.126,0xc1d0d8,'window')
   panel(a,d,2.14,2.22,.141,frame)
   if(door)b.beam(at(a+.12,.78,.17),at(a+.12,1.31,.17),.047,0xb6ac97)
   b.beam(at(a-.044,-.15,.128),at(a-.044,2.6,.128),.079,frame)
  }
  const u=(i%4)*.25,v=1-Math.floor(i/4)/rows
  panel(-half,half,2.63,3.32,.192,0xffffff,'shops',[u+.002,v-1/rows+.001,u+.248,v-.001])
  const awning=kind==='cafe'||kind==='restaurant'||kind==='bakery'
  const lip=awning?1.18:.27
  b.quad(at(-half,2.66,.09),at(half,2.66,.09),at(half,2.48,lip),at(-half,2.48,lip),i%3?0x434440:0x993b33)
  panel(-half,half,2.39,2.49,lip,frame)
  b.beam(at(-half,3.35,.18),at(half,3.35,.18),.087,frame)
  if(kind==='pharmacy'){
   panel(half-.52,half-.31,3.42,4.23,.23,0x53d585)
   panel(half-.81,half-.02,3.71,3.93,.23,0x53d585)
  }
 })
}

// The first two track-facing walls are close enough for the resolution of
// the city atlas to show. Keep the surveyed corners and add modelled relief.
export function tondi(b){
 const r=rand(85)
 for(const [x,n,endX,endN,top,bays] of [
  [-881.06,-2077.3,-906.1,-2150.68,12.32,23],
  [-873.12,-2048.24,-884.60,-2081.82,15.71,10]
 ]){
  const length=Math.hypot(endX-x,endN-n),dx=(endX-x)/length,dn=(endN-n)/length
  const at=(u,h,d)=>[x+dx*u+dn*d,h,n+dn*u-dx*d]
  const strip=(u,v,h,z,d,color,map,uv)=>b.quad(at(u,h,d),at(v,h,d),at(v,z,d),at(u,z,d),color,map,uv)
  const beam=(u,h,v,z,d,w,col)=>b.beam(at(u,h,d),at(v,z,d),w,col,w,8)
  const tin=0x767b7b,ivory=0xe5e0d5
  strip(0,length,-.24,top,.095,0xfbfdff,'render',[0,0,length/6,top/5])
  strip(0,length,-.3,.82,.12,0x756d65,'marking',[0,0,length/4,.23])
  const pitch=length/bays
  for(let i=0;i<bays;i++){
   let a=i*pitch,z=a+pitch
   strip(a,a+.032,.79,top,.118,0x918e89)
   if(i%5===0){
    const u=a+.23
    beam(u,.34,u,top+.18,.33,.115,tin)
    b.beam(at(u,.35,.33),at(u,.13,.66),.115,tin)
    for(let j=1;j<top;j+=2.4)beam(u-.08,j,u+.08,j,.35,.056,0x525459)
   }
   for(let j=0;j<(bays===10?4:3);j++){
    const y=1.17+j*3.5,h=j?2.16:1.91
    const u=a+.58,v=z-.33
    if(!j&&i%9===3){
     strip(a+.39,z-.13,0,3.31,.164,0x424c50)
     for(let k=0;k<19;k++)strip(a+.46,z-.2,k*.17,k*.17+.146,.186,0x8b9395)
     b.quad(at(a+.13,3.49,.13),at(z,3.49,.13),at(z,3.27,1.21),at(a+.13,3.27,1.21),tin)
     beam(a+.15,3.27,z,3.27,1.22,.084,tin)
     continue
    }
    strip(u-.12,v+.12,y-.13,y+h+.14,.125,0x777774)
    strip(u-.07,v+.07,y-.08,y+h+.067,.147,ivory)
    strip(u,v,y,y+h,.171,r()>.6?0x5a605e:0x263239)
    const lit=r()
    if(lit>.68)strip(u,v,y+h*(lit-.38),y+h,.178,0xb8b3a5)
    const u0=.05+r()*.66
    strip(u,v,y,y+h,.182,0xe4ebf1,'windscreen',[u0,.01,u0+.245,.96])
    for(const f of [.33,.67])beam(u+f*(v-u),y,u+f*(v-u),y+h,.212,.049,ivory)
    beam(u,y+h*.69,v,y+h*.69,.217,.053,ivory)
    b.quad(at(u-.16,y-.08,.11),at(v+.16,y-.08,.11),at(v+.16,y-.12,.38),at(u-.16,y-.12,.38),tin)
    beam(u-.16,y-.12,v+.16,y-.12,.366,.059,0x8f9396)
   }
  }
  for(const h of [.8,3.97,7.47,10.97,top])beam(0,h,length,h,.161,.072,tin)
  for(let j=0;j<length-2;j+=2.5){
   beam(j,-.23,j,1.43,1.27,.068,tin)
   for(const h of [.22,1.38])beam(j,h,j+2.5,h,1.27,.047,tin)
   for(let k=1;k<13;k++)beam(j+k*.192,.24,j+k*.192,1.36,1.27,.018,0x465456)
  }
 }
}

// Street-level relief on the longest camera-facing edges of the local city mesh.
// Metalwork follows the wall tangent. Preserve the baked upper floor windows.
function trim(b,from,to){
 for(const [s,c,t,n,w,h] of walls){
  if(s<from||s>=to)continue
  const r=rand(s+Math.round(85*c[1])),half=w/2
  const at=(u,y,d)=>[c[0]+t[0]*u+n[0]*d,y,c[1]+t[1]*u+n[1]*d]
  const strip=(a,z,y,H,d,col,mat,uv)=>b.quad(at(a,y,d),at(z,y,d),at(z,H,d),at(a,H,d),col,mat,uv)
  const metal=r()>.5?0x5e696d:0x69665d,stone=r()>.6?0x989690:0xb3aca2
  strip(-half,half,-.36,.32,.046,stone,'render',[0,0,w/3,.27])
  strip(-half,half,.32,.387,.074,metal)
  const shopfront=s>2370&&s<4540&&w>7.4&&h>8
  const lip=shopfront?3.53:3.32
  strip(-half,half,lip-.08,lip+.11,.121,stone)
  b.quad(at(-half,lip-.08,.124),at(half,lip-.08,.124),at(half,lip-.11,.01),at(-half,lip-.11,.01),metal)
  if(w>8){
   for(let u=-half+.17;u<half;u+=18.5){
    const height=Math.min(17.7,h-.37)
    b.beam(at(u,.25,.19),at(u,height,.19),.1,metal,.1,6)
    for(let y=.79;y<height;y+=2.9)b.beam(at(u,y,.19),at(u,y+.067,.19),.124,0x4b5256)
    b.beam(at(u,.26,.19),at(u,.084,.425),.098,metal)
   }
  }
  if(!shopfront)continue
  const near=list.filter(([q,p])=>Math.abs(q-s)<w+20&&Math.abs((p[0]-c[0])*n[0]+(p[1]-c[1])*n[1])<.56)
  const bays=Math.ceil(w/3.9),frame=[0x374448,0x424140,0x293138,0x524a43][s%4]
  for(let j=0;j<bays;j++){
   const u=-half+(j+.5)*w/bays,d=w/bays*.5-.23
   if(near.some(([,p,,,l])=>Math.abs(u-(p[0]-c[0])*t[0]-(p[1]-c[1])*t[1])<d+l*.5+.22))continue
   const door=j===Math.floor(bays/2),base=door?.01:.46
   strip(u-d,u+d,base,3.08,.064,frame)
   for(let v of [-1,1]){
    const a=u+v*d*.5-d*.5+.058,z=a+d-.116
    if(r()>.42){
     const m=Math.floor(r()*4)/4
     strip(a,z,base+.084,2.97,.081,0xffffff,'interior',[m+.003,0,m+.247,1])
    }else strip(a,z,base+.084,2.97,.079,0x3d4549)
    strip(a,z,base+.084,2.97,.099,0xb8cedf,'window')
    strip(a,z,2.33,2.395,.114,frame)
    if(door)b.beam(at(u+v*.17,.81,.162),at(u+v*.17,1.34,.162),.042,0xbab5a4)
   }
   b.beam(at(u-d-.036,base,.135),at(u-d-.036,3.23,.135),.094,metal)
   if(j%3===0){
    b.quad(at(u-d,3.24,.07),at(u+d,3.24,.07),at(u+d,3.06,.67),at(u-d,3.06,.67),frame)
    strip(u-d,u+d,2.98,3.061,.67,frame)
   }
  }
 }
}
