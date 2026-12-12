import {driver} from './driver.js'
import {saloon} from './saloon.js'
import {streetEvents} from './streetEvents.js'
import {climate} from './climate.js'
import {signals,aspect} from './signals.js'
import {shopMaterials} from './shops.js'
import {cityModels} from './buildings.js'
import * as T from 'three'
import {textures,v3,mats,yaw} from './mesh.js'
import {neighbourhoods,traffic} from './city.js'
import {trams} from './rolling.js'
import {crowds} from './crowds.js'
import {loadActors} from './actors.js'

export const cameras=['Cab','Street','Chase','Platform','Passenger','Driver']
function skyDome(texture){
 const geo=new T.SphereGeometry(748,96,48)
 let pos=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<pos.count;i++){
   let pitch=Math.asin(Math.min(1,Math.max(-1,pos.getY(i)/748)))
   uv.setXY(i,uv.getX(i)+.518,Math.max(.495,Math.min(.998,.51+pitch*.316)))
 }
 texture.wrapS=T.RepeatWrapping;texture.wrapT=T.ClampToEdgeWrapping
 return new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,side:T.BackSide,fog:false,depthWrite:false}))
}
function trafficLights(scene){
 const lens=new T.CircleGeometry(.116,20)
 const lamps=signals.map(light=>{
   const face=new T.Mesh(lens,new T.MeshBasicMaterial())
   const halo=new T.Sprite(new T.SpriteMaterial({map:mats.halo.map,transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false}))
   face.rotation.y=yaw(light.s)
   halo.scale.set(1.28,1.28,1)
   scene.add(face,halo)
   return {light,face,halo}
 })
 return ({s,time})=>{
   for(const lamp of lamps){
    const {light,face,halo}=lamp
    face.visible=halo.visible=Math.abs(light.s-s)<260
    if(!face.visible)continue
    const color=aspect(light,time)
    if(color===lamp.color)continue
    lamp.color=color
    const height=color==='red'?3.54:color==='amber'?3.24:2.94
    face.position.copy(v3(2.26,height,light.s-.18))
    halo.position.copy(v3(2.26,height,light.s-.21))
    face.material.color.setHex(color==='red'?0xff2210:color==='amber'?0xffae00:0x24ff84)
    halo.material.color.copy(face.material.color)
   }
 }
}
function skid(scene){
 const geom=new T.BufferGeometry(),pts=new T.BufferAttribute(new Float32Array(3*108),3)
 geom.setAttribute('position',pts)
 const sparks=new T.Points(geom,new T.PointsMaterial({color:0xffbc41,size:.083,blending:T.AdditiveBlending,transparent:true}))
 sparks.frustumCulled=false;scene.add(sparks)
 return g=>{
   const t=g.crash?g.time-g.crash.time:10
   sparks.visible=t<1.55
   if(!sparks.visible)return
   const slide=1-Math.pow(Math.max(0,1-t/1.45),3),side=g.crash.side
   sparks.position.copy(v3(3.2*side*slide,.19,g.s+slide*Math.min(11,g.crash.speed*.15)-2.3))
   sparks.rotation.y=yaw(g.s)
   sparks.material.opacity=Math.min(1,(1.55-t)*2)
   for(let i=0;i<pts.count;i++){
     const life=(t*2+i*.618)%1
     pts.setXYZ(i,Math.sin(i*76)*life*2.3-side*.56,4*life*(1-life)*(.6+.54*Math.sin(i*17)),life*(4+2*Math.cos(i)))
   }
   pts.needsUpdate=true
 }
}
export async function createWorld(container){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.22,850)
 const [panorama]=await Promise.all([textures(),loadActors()])
 shopMaterials()
 const sky=skyDome(panorama);sky.renderOrder=-999;scene.add(sky)
 // Use the same sky for reflections on the windows, painted cars and rail heads.
 const reflection=document.createElement('canvas')
 reflection.width=768;reflection.height=384
 reflection.getContext('2d').drawImage(panorama.image,0,0,768,384)
 const ibl=new T.CanvasTexture(reflection)
 ibl.colorSpace=T.SRGBColorSpace;ibl.mapping=T.EquirectangularReflectionMapping
 scene.environment=ibl;scene.environmentIntensity=.48
 scene.fog=new T.FogExp2(0xc1c8d1,.00347)
 scene.add(new T.HemisphereLight(0xd8e8ff,0xe0cdc1,1.82))
 const sun=new T.DirectionalLight(0xffe1b3,3.24)
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-51,right:51,top:51,bottom:-51,near:2,far:310})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00022;sun.shadow.normalBias=.031;sun.shadow.radius=1.62
 scene.add(sun,sun.target)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const lights=trafficLights(scene),sparks=skid(scene)
 const moveTram=trams(scene),movePassengers=crowds(scene,moveTram.sections),stream=neighbourhoods(scene),moveCars=traffic(scene)
 const resize=()=>{
   const w=innerWidth,h=innerHeight
   renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65,Math.sqrt(2280000/w/h)))
   renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 window.addEventListener('resize',resize);resize()
 container.replaceChildren(renderer.domElement)
 const inside=saloon(scene),events=streetEvents(scene),weather=climate(scene,sky,sun)
 let operator,look
 const ghostMat=new T.MeshBasicMaterial({color:0x64faff,transparent:true,opacity:.16,depthWrite:false})
 const ghosts=[0,1,2].map(()=>{
  const m=new T.Mesh(new T.BoxGeometry(2.3,3,9.8),ghostMat)
  const trim=new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:0x95ffff,transparent:true,opacity:.42}))
  m.add(trim);scene.add(m);return m
 })
 let lastShadow=-999,lastView,frameTime=0,previous=performance.now()
 const direction=new T.Vector3(-108,59,63)
 const buildings=cityModels(scene,()=>{lastShadow=-999})
 function render(g,mode,pan=0,tilt=0){
   const s=g.s,tm=g.time
   stream(s);buildings.move(s);lights(g);sparks(g)
   const shake=Math.min(1,g.v/14)*(.012*Math.sin(tm*9)+.006*Math.sin(tm*23))
   let fov=cam.aspect<1?78:61
   if(g.crash){
     const t=tm-g.crash.time,side=g.crash.side
     const base=v3(0,0,s),heading=yaw(s)
     const local=(x,y,forward)=>new T.Vector3(x,y,-forward).applyAxisAngle(T.Object3D.DEFAULT_UP,heading).add(base)
     cam.position.copy(local(side*9,7.8,19))
     cam.lookAt(local(side*.6,.25,2.7))
     cam.rotateZ(Math.sin(21*t)*.08*Math.exp(-t*2.6))
     fov=cam.aspect<1?87:53
   }else if(mode===6){
     const a=Math.sin(tm*.78)
     cam.position.copy(v3(6+2*a,3.5+a,s+8+a*5));cam.lookAt(v3(0,1.6,s-3));fov=65
   }else if(mode===5){
     cam.position.copy(v3(.47,2.04,s+1.04));cam.lookAt(v3(0,1.85,s-1));fov=36
   }else if(mode===3&&g.angry){
     const at=g.angry.s,shift=g.angry.exiting?.76:0
     cam.position.copy(v3(4.33+shift,1.87,at+1.13))
     cam.lookAt(v3(2.62+shift,1.47,at-2.17))
     fov=cam.aspect<1?76:56
   }else if(mode===3){
     const z=Math.min(s+3.91,g.station.s+7.05)
     cam.position.copy(v3(5.16,1.83,z))
     const nose=v3(-.86,1.65,s+.1).sub(cam.position).normalize()
     const tail=v3(1.49,1.86,s-21).sub(cam.position).normalize()
     cam.lookAt(cam.position.clone().add(nose).add(tail))
     fov=Math.min(104,Math.max(52,2*Math.atan(.605/cam.aspect)*180/Math.PI))
   }else if(mode===2){
     cam.position.copy(v3(1.49,7.28,s-19.1));cam.lookAt(v3(0,2.02,s+3));fov=66
   }else{
     const eye=mode===0?2.14:1.2
     cam.position.copy(v3(-.13,eye+shake,s+.16))
     cam.lookAt(v3(-.09,eye-(mode===0?.65:.22),s+7.1))
     cam.rotation.z+=shake*.07+Math.max(-.06,Math.min(.06,g.force*.008))
   }
   inside(g,cam,mode===4&&!g.crash)
   if(mode===4&&!g.crash)fov=cam.aspect<1?88:74
   cam.rotateY(-pan);cam.rotateX(tilt)
   if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
   sky.position.copy(cam.position)
   const opposing=moveTram(g,mode>=2&&mode!==4||!!g.crash)
   const nose=moveTram.sections[0]
   const id=JSON.stringify(g.uniform)
   if(!operator||look!==id){
    if(operator){operator.removeFromParent();operator.children[0].geometry.dispose();operator.children[0].material.dispose()}
    operator=driver(g.uniform);operator.position.set(0,1.84,1);look=id
   }
   if(operator.parent!==nose)nose.add(operator)
   operator.rotation.y=Math.PI+.15*Math.sin(tm*.9)
   operator.rotation.z=g.force*.035
   ghosts.forEach((o,i)=>{
    o.visible=g.ghost!=null&&Math.abs(g.ghost-s)>4&&Math.abs(g.ghost-s)<220
    if(o.visible){const at=g.ghost-5-i*10.34;o.position.copy(v3(0,1.7,at));o.rotation.y=yaw(at)}
   })
   mats.windscreen.opacity=mode===5?.16:.56
   events(g);weather(g,cam,mode)
   mats.window.emissive.set(g.night?0xd99241:0)
   mats.road.roughness=[2,5].includes(g.sky)?.17:.84
   mats.road.color.set(g.sky===3?0xc8d8ef:0xffffff)
   const now=performance.now()
   const elapsed=Math.min(.09,(now-previous)*.001)
   movePassengers(g,elapsed);moveCars(g,elapsed);previous=now
   const boarding=mode>=2&&(g.angry||g.crash||g.phase==='opening'||g.phase==='closing'||g.dwell>0&&g.dwell<1)
   if(boarding&&Math.abs(tm-frameTime)>.081||Math.abs(s-lastShadow)>(mode===2?.35:6)||lastView!==mode||opposing<55&&Math.abs(tm-frameTime)>.085){
     lastShadow=s;lastView=mode;frameTime=tm
     sun.target.position.copy(v3(0,1,s+(mode===3?-6:14)))
     sun.position.copy(sun.target.position).add(direction)
     renderer.shadowMap.needsUpdate=true
   }
   renderer.render(scene,cam)
   return opposing
 }
 render.ready=buildings.ready
 return render
}
