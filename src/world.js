import {cityModels} from './buildings.js'
import * as T from 'three'
import {textures,v3} from './mesh.js'
import {neighbourhoods,traffic} from './city.js'
import {trams,crowds} from './rolling.js'

export const cameras=['Cab','Street','Chase','Platform']
function skyDome(texture){
 const geo=new T.SphereGeometry(748,96,48)
 let pos=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<pos.count;i++){
   let pitch=Math.asin(Math.min(1,Math.max(-1,pos.getY(i)/748)))
   uv.setXY(i,(uv.getX(i)-.75)*2+.616,Math.max(.231,Math.min(.999,.254+pitch*.82)))
 }
 texture.wrapS=T.MirroredRepeatWrapping;texture.wrapT=T.ClampToEdgeWrapping
 return new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,side:T.BackSide,fog:false,depthWrite:false}))
}
export async function createWorld(container){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.22,850)
 const sky=skyDome(await textures());sky.renderOrder=-999;scene.add(sky)
 scene.fog=new T.FogExp2(0xe1cdd0,.00355)
 scene.add(new T.HemisphereLight(0xddecff,0xffd7ba,2.06))
 const sun=new T.DirectionalLight(0xffe2b7,2.54)
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-63,right:63,top:63,bottom:-63,near:2,far:310})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00022;sun.shadow.normalBias=.048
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
 let lastShadow=-999,lastView,frameTime=0
 const direction=new T.Vector3(-108,89,63)
 const buildings=cityModels(scene,()=>{lastShadow=-999})
 function render(g,mode,pan=0,tilt=0){
   const s=g.s,tm=g.time
   stream(s);buildings.move(s)
   const shake=Math.min(1,g.v/14)*(.012*Math.sin(tm*9)+.006*Math.sin(tm*23))
   let fov=cam.aspect<1?78:61
   if(mode===3){
     const z=Math.min(s+4.63,g.station.s+7.05)
     cam.position.copy(v3(5.93,2.14,z))
     const nose=v3(-.86,1.91,s+.1).sub(cam.position).normalize()
     const tail=v3(1.32,1.99,s-18).sub(cam.position).normalize()
     cam.lookAt(cam.position.clone().add(nose).add(tail))
     fov=Math.min(104,Math.max(49,2*Math.atan(.605/cam.aspect)*180/Math.PI))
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
   movePassengers(g);moveCars(g)
   if(Math.abs(s-lastShadow)>(mode===2?.35:6)||lastView!==mode||opposing<55&&Math.abs(tm-frameTime)>.085){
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
