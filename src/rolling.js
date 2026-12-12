import * as T from 'three'
import {Batch,rand,mats,v3,position,yaw} from './mesh.js'
import {clamp} from './service.js'
import {line,back} from './layout.js'

const black=0x101c29,red=0xf0312b,white=0xffffff,steel=0x808d99
const doors=[-3.03,-7.69]
const unit=10.34
// Three articulated low-floor modules, with one-sided plug doors.
function car(section,reverse){
 const b=new Batch(),panels=[new Batch(),new Batch()]
 const front=section===0,rear=section===2
 const nose=front?-1.5:-.26,tail=rear?-10.16:-10.08
 const mid=(nose+tail)*.5,len=nose-tail
 b.box(0,.28,mid,2.24,.18,len,0x393d40)
 b.box(0,.375,mid,2.28,.04,len,0x9c9387)
 b.box(0,2.91,mid,2.29,.18,len,white,1.4)
 b.box(0,3.06,mid,2.23,.19,len,red,1.36)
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
  b.box(X(1.077),2.842,mid,.151,.086,len,red,1.5)
  const walls=side===1?[[nose,-2.31],[-3.75,-6.97],[-8.41,tail]]:[[nose,tail]]
  for(let [a,c] of walls){
   let z=(a+c)/2,l=a-c
   b.box(X(1.087),.66,z,.12,.846,l,0xfffcf1,1.4)
   b.box(X(1.15),.512,z,.01,.473,l,red,1.45)
   b.box(X(1.15),.247,z,.014,.091,l,0x232e39)
   b.box(X(1.11),1.14,z,.075,.185,l,black)
   b.box(X(1.11),2.46,z,.075,.13,l,black)
   b.side(X(1.145),1.81,z,l*side,1.21,0xbfcee1,'window')
   const pieces=Math.ceil(l/1.42)
   for(let k=0;k<=pieces;k++)b.box(X(1.112),1.8,a-l*k/pieces,.081,1.26,.08,black)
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
    pane.side(1.166,1.685,a,.565,1.5,0x98abb7,'glass')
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
  const profile=[[.17,.86,-.23,black],[.295,.979,-.064,red],[.73,1.044,.027,red],[1.02,1.065,.005,black],[1.32,1.065,-.022,0xb0c4d3],[2.48,1.029,-.299,black],[2.9,.975,-.439,red],[3.14,.856,-.606,red]]
  function at(i,k){
   let [y,w,z]=profile[i],a=k*Math.PI/16
   return [w*Math.sin(a),y,z-(1.51+z)*(1-Math.pow(Math.max(0,Math.cos(a)),.52))]
  }
  for(let i=0;i<profile.length-1;i++){
   for(let j=-8;j<8;j++){
    const glass=i===4
    b.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),profile[i][3],glass?'glass':'plain',[(8-j)/16,0,(7-j)/16,1],1.16)
   }
   for(const d of [-1,1]){
    const a=at(i,d*8),c=at(i+1,d*8)
    b.quad(a,c,[1.15*d,c[1],-1.54],[1.15*d,a[1],-1.54],profile[i][3])
   }
  }
  b.box(0,1.585,-1.528,2.265,2.793,.07,black)
  b.floor(0,3.133,-1.173,1.49,.77,red)
  b.quad([.76,2.52,-.266],[-.76,2.52,-.266],[-.76,2.825,-.363],[.76,2.825,-.363],white,reverse?'inverse':'led')
  for(let d of [-1,1]){
   for(let x of [.671,.804]){
    const z=x>.7?-.232:-.13
    b.beam([d*x,1.154,z],[d*x,1.154,z+.046],.134,0xfff6de,.134,12)
    b.face(d*x,1.154,z+.048,.12,.106,0xfff4d6)
    b.face(d*x,1.154,z+.061,.945,.883,0xffdda1,'halo')
   }
   b.beam([d*.45,1.33,-.039],[d*.073,1.984,-.161],.022,black)
   b.beam([d*.188,1.608,-.073],[-d*.04,2.197,-.211],.028,black)
   b.box(d*1.15,2.38,-1.385,.349,.056,.065,black)
   b.box(d*1.305,2.251,-1.398,.104,.257,.141,black)
   b.side(d*1.158,.856,-1.914,d*.639,.194,white,'number')
  }
  b.face(0,.564,.057,-.46,.154,white,'number')
 }
 const g=b.finish()
 const leaves=panels.map(p=>p.finish())
 g.add(...leaves)
 return {g,leaves}
}
export function trams(scene){
 const fleet=[line,back].map((path,i)=>[0,1,2].map(section=>{
   const obj=car(section,i===1)
   scene.add(obj.g)
   return obj
 }))
 return (game,outside)=>{
  // The return service follows the mapped opposite rails, including the terminal loops.
  const other=(game.time*8.4+4930)%1440
  const where=5726-game.s
  const distance=((other-where+72000+720)%1440)-720
  for(const [j,cars] of fleet.entries()){
   const path=j?back:line
   for(const [i,{g,leaves}] of cars.entries()){
     const s=(j?where+distance:game.s)-i*unit
     g.visible=j?where+distance>32&&where+distance<back.length/2-111&&Math.abs(distance)<405:outside
     if(!g.visible)continue
     const a=v3(0,0,s,path),b=v3(0,0,s-unit,path)
     g.position.copy(a);g.lookAt(b)
     g.scale.z=a.distanceTo(b)/unit
     leaves.forEach((leaf,k)=>{
      leaf.position.z=(j?0:game.door)*(k?-.677:.677)
      leaf.position.x=j?0:Math.min(.065,game.door*.3)
     })
   }
  }
  return Math.abs(distance)
 }
}
const cloth=[0x263245,0x393f57,0xc6b399,0x9da6b7,0xa45356,0x57757b,0x443b4b,0x1e2b42,0xefe7e1]
const jeans=[0x202535,0x2d3a50,0x393340,0x303856]
const skin=[0xf1c2a4,0xe7ae90,0xdca58b,0xffceb3]
const hair=[0x251c24,0x392830,0x171824,0x563a36]
const ball=new T.SphereGeometry(1,10,8)
const fabric={}
function ell(g,x,y,z,w,h,d,c){
 const o=new T.Mesh(ball,fabric[c]??=new T.MeshLambertMaterial({color:c}))
 o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o
}
function person(r){
 let g=new T.Group(),coat=cloth[Math.floor(r()*cloth.length)],trouser=jeans[Math.floor(r()*4)],skinTone=skin[Math.floor(r()*4)],coiff=hair[Math.floor(r()*4)]
 let skirt=r()<.32,legs=[],arms=[]
 g.scale.setScalar(.88+r()*.16)
 ell(g,0,1.097,0,.228,.356,.146,coat)
 ell(g,0,.928,0,.217,.2,.145,coat)
 ell(g,0,1.427,0,.079,.108,.071,skinTone)
 ell(g,0,1.601,0,.129,.17,.145,skinTone)
 ell(g,0,1.689,-.033,.145,.12,.152,coiff)
 ell(g,0,1.604,-.086,.142,.154,.109,coiff)
 if(skirt){
  ell(g,0,1.515,-.107,.15,.238,.09,coiff)
  ell(g,0,.785,0,.24,.235,.188,trouser)
 }
 if(r()<.57)ell(g,0,1.126,-.168,.184,.256,.1,jeans[Math.floor(r()*4)])
 for(let side of [-1,1]){
   let leg=new T.Group();g.add(leg);leg.position.set(.099*side,.86,0)
   ell(leg,0,-.214,0,.099,.273,.118,trouser);ell(leg,0,-.586,0,.074,.257,.084,trouser)
   ell(leg,0,-.807,.044,.082,.056,.155,0x191b25);legs.push(leg)
   let arm=new T.Group();g.add(arm);arm.position.set(.211*side,1.296,0)
   ell(arm,0,-.185,0,.074,.252,.09,coat);ell(arm,.012*side,-.428,.026,.059,.179,.068,coat)
   ell(arm,.012*side,-.619,.041,.046,.083,.057,skinTone);arms.push(arm)
   ell(g,.053*side,1.596,.132,.012,.008,.009,coiff)
 }
 if(r()<.48){
   ell(g,0,1.221,.07,.069,.16,.087,0xd0cfcf)
   ell(g,0,1.207,.132,.02,.12,.023,0x542e3c)
 }
 if(r()<.33){ell(g,.242,.64,0,.079,.162,.232,0x42333a)}
 g.userData={legs,arms};return g
}
export function crowds(scene){
 const r=rand(45),people=[]
 const sm=new T.MeshBasicMaterial({map:mats.shadow.map,depthWrite:false,transparent:true,opacity:.72})
 const outline=new T.PlaneGeometry(1.12,.73)
 for(let k=0;k<54;k++){
   let body=person(r),shade=new T.Mesh(outline,sm)
   shade.rotation.x=-Math.PI/2;shade.position.y=.018;body.add(shade)
   scene.add(body)
   people.push({body,i:k%30,alight:k>=30,phase:r()*6.3})
 }
 return g=>{
  const st=g.station
  for(let {body,i,alight,phase} of people){
    body.visible=g.left<140&&g.left>=-6&&(alight?g.dwell>0&&i<st.off:i<st.on)
    if(!body.visible)continue
    const lane=Math.floor(i/6),z=doors[i%2]-Math.floor(i%6/2)*unit
    const stop=g.phase==='driving'||g.phase==='missed'?st.s:g.s
    const home=st.s+z+1.13+Math.floor(lane/2)*.59+.15*Math.sin(phase)
    const prog=clamp((g.dwell-(alight?lane*.045:(st.off?.28:.02)+lane*.073))/(alight?.29:.404),0,1)
    if(prog>=1||alight&&prog<=0){body.visible=false;continue}
    const wait=2.12+(lane%2)*.71+.13*Math.sin(phase)
    const x=alight?.82+prog*3.29:wait+(.84-wait)*prog
    const s=alight?stop+z-prog*1.52:home+(stop+z-home)*Math.min(1,prog*1.6)
    position(body,x,.264+.011*Math.sin(g.time*2+phase)+.13*clamp((1.6-x)*2,0,1),s)
    body.rotation.y+=alight?1.24:prog>0?-1.64:-1.42+Math.sin(phase)*.36
    const sw=prog>0?Math.sin(g.time*12+phase)*.413:0
    body.userData.legs[0].rotation.x=sw;body.userData.legs[1].rotation.x=-sw
    body.userData.arms[0].rotation.x=-sw*.68;body.userData.arms[1].rotation.x=sw*.68
  }
 }
}
