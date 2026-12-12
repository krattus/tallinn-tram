import {shopMaterials} from './shops.js'
import {cityModels} from './buildings.js'
import * as T from 'three'
import {textures,v3} from './mesh.js'
import {neighbourhoods,traffic} from './city.js'
import {trams} from './rolling.js'
import {crowds} from './crowds.js'
import {loadActors} from './actors.js'

export const cameras=['Cab','Street','Chase','Platform']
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
 const moveTram=trams(scene),movePassengers=crowds(scene),stream=neighbourhoods(scene),moveCars=traffic(scene)
 const resize=()=>{
   const w=innerWidth,h=innerHeight
   renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65,Math.sqrt(2280000/w/h)))
   renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 window.addEventListener('resize',resize);resize()
 container.replaceChildren(renderer.domElement)
 let lastShadow=-999,lastView,frameTime=0,previous=performance.now()
 const direction=new T.Vector3(-108,59,63)
 const buildings=cityModels(scene,()=>{lastShadow=-999})
 function render(g,mode,pan=0,tilt=0){
   const s=g.s,tm=g.time
   stream(s);buildings.move(s)
   const shake=Math.min(1,g.v/14)*(.012*Math.sin(tm*9)+.006*Math.sin(tm*23))
   let fov=cam.aspect<1?78:61
   if(mode===3){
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
     cam.rotation.z+=shake*.07
   }
   cam.rotateY(-pan);cam.rotateX(tilt)
   if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
   sky.position.copy(cam.position)
   const opposing=moveTram(g,mode>=2)
   const now=performance.now()
   const elapsed=Math.min(.09,(now-previous)*.001)
   movePassengers(g,elapsed);moveCars(g,elapsed);previous=now
   const boarding=mode>=2&&(g.phase==='opening'||g.phase==='closing'||g.dwell>0&&g.dwell<1)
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
