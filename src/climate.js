import * as T from 'three'
import {v3,yaw} from './mesh.js'
export function climate(scene,sky,sun){
 const hemi=scene.children.find(o=>o.isHemisphereLight)
 const rain=document.createElement('canvas')
 rain.style='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 document.getElementById('world').append(rain)
 const ctx=rain.getContext('2d'),n=1900,geo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(n*3),3)
 geo.setAttribute('position',xyz)
 const flakes=new T.Points(geo,new T.PointsMaterial({transparent:true,opacity:.82,size:.075,depthWrite:false}))
 flakes.frustumCulled=false;scene.add(flakes)
 const head=new T.SpotLight(0xffe4b6,370,56,.53,.6,1.45)
 scene.add(head,head.target)
 const pool=document.createElement('canvas');pool.width=pool.height=128
 const p=pool.getContext('2d'),grad=p.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#fff');grad.addColorStop(.22,'#ffffff77');grad.addColorStop(1,'#ffffff00')
 p.fillStyle=grad;p.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(pool)
 const lamps=Array.from({length:28},(_,i)=>{
 const group=new T.Group(),light=new T.Sprite(new T.SpriteMaterial({map,color:0xffc66a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 light.scale.setScalar(3);light.position.y=5.7;group.add(light)
 const post=new T.Mesh(new T.CylinderGeometry(.045,.084,5.7,6),new T.MeshStandardMaterial({color:0x384653}))
 post.position.y=2.85;group.add(post)
 const bulb=new T.Mesh(new T.SphereGeometry(.185,8,5),new T.MeshBasicMaterial({color:0xfff2c1}))
 bulb.position.y=5.7;group.add(bulb)
 const patch=new T.Mesh(new T.PlaneGeometry(10,12),new T.MeshBasicMaterial({map,color:0xffae4c,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false}))
 patch.rotation.x=-Math.PI/2;patch.position.y=.16;group.add(patch)
 const glint=patch.clone();glint.material=patch.material.clone();glint.scale.set(.09,1.35,1);glint.position.z=5;group.add(glint)
 scene.add(group);return {group,glint}
 })
 let last=-1,angle=0,drops=[]
 return (g,cam,mode)=>{
 const {sky:k,night,time:t,s}=g,wet=k===2||k===5,snow=k===3,storm=k===5
 const flash=storm&&(t%17<.11||t%17>.24&&t%17<.33)
 const dark=night?.085:storm?.32:wet?.54:snow||k===4?.7:1
 sun.intensity=flash?4:night?.16:dark*3.24;hemi.intensity=night?.51:1.82*dark
 hemi.color.set(night?0x87afff:0xd8e8ff);scene.environmentIntensity=dark*.48
 scene.fog.color.set(flash?0xc8dafa:night?0x101d39:storm?0x63718d:0xc1c8d1)
 scene.fog.density=k===4?.016:storm||snow?.008:.00347
 sky.material.color?.set(flash?0xffffff:night?0x203668:storm?0x77869c:wet?0xa6b5c2:0xffffff)
 head.visible=night||wet||k===4
 if(head.visible){head.position.copy(v3(0,1.3,s+.6));head.target.position.copy(v3(0,0,s+17))}
 lamps.forEach(({group,glint},i)=>{
 group.visible=night||wet;if(!group.visible)return
 let at=(Math.floor(s/25)+Math.floor(i/2)-4)*25
 group.position.copy(v3(i%2?5:-5,0,at));group.rotation.y=yaw(at);glint.visible=wet
 })
 flakes.visible=snow||k===6
 if(flakes.visible){
 flakes.material.color.set(snow?0xffffff:0xe78222);flakes.material.size=snow?.068:.15
 flakes.position.copy(cam.position)
 for(let i=0;i<n;i++)xyz.setXYZ(i,((i*7.328+t*.74)%40)-20,snow?15-(i*3.71+t*2)%19:-cam.position.y+.19+Math.max(0,Math.sin(i+t)*.5),((i*9.137+t*g.v*.04)%40)-20)
 xyz.needsUpdate=true
 }
 const w=innerWidth,h=innerHeight
 if(rain.width!==w||rain.height!==h){rain.width=w;rain.height=h}
 ctx.clearRect(0,0,w,h)
 const dt=Math.min(.1,Math.abs(t-last));last=t
 if(!wet||mode===4)return
 ctx.lineWidth=1;ctx.strokeStyle='#d5eeff6b';ctx.beginPath()
 for(let i=0;i<(storm?880:420);i++){
 let x=(i*137.13+t*103)%w,y=(i*78.93+t*810)%h
 ctx.moveTo(x,y);ctx.lineTo(x-2,y+10+g.v*.45)
 }
 ctx.stroke()
 if(mode!==0)return
 for(let i=0;i<dt*110&&drops.length<700&&dt;i++)drops.push([Math.random()*w,Math.random()*h,1+Math.random()*3])
 if(g.wiper)angle+=dt*4
 const a=g.wiper?1.32*Math.sin(angle):1.32
 ctx.fillStyle='#cceaff52'
 drops=drops.filter(d=>{
 let [x,y,r]=d;d[1]+=dt*r
 if(y>h)return false
 for(let b of [.25,.75])if(g.wiper&&Math.abs(Math.atan2(x-b*w,h*.81-y)-a)<.19&&Math.hypot(x-b*w,h*.81-y)<h*.72)return false
 ctx.beginPath();ctx.ellipse(x,y,r,r*1.4,0,0,7);ctx.fill();ctx.fillRect(x-1,y-r,1.6,1.6);return true
 })
 for(let b of [.25,.75]){
 ctx.save();ctx.translate(w*b,h*.81);ctx.rotate(a);ctx.strokeStyle='#111924';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-h*.67);ctx.stroke();ctx.fillStyle='#101319';ctx.fillRect(-6,-h*.72,12,h*.43);ctx.restore()
 }
 }
}

