import {mats} from './src/mesh.js';mats.shadow={map:null}
import * as T from 'three'
import {loadActors,human} from './src/actors.js'
import {readFileSync} from 'node:fs'
global.fetch=async p=>({arrayBuffer:async()=>readFileSync('public/'+p)})
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
await loadActors()
for(const id of [4,13]){
 const b=human(id,.31),m=b.children[0]
 for(let d of [2,50]){
 b.userData.pose(1,0,0,d,0,1)
 b.updateMatrixWorld(true);m.skeleton.update()
 let p=m.geometry.attributes.position,ix=m.geometry.index.array
 let a=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i)),v=a.map((x,i)=>m.applyBoneTransform(i,x.clone()))
 let max=0,where
 for(let i=0;i<ix.length;i++){
 const j=ix[i],k=ix[i%3===2?i-2:i+1],err=v[j].distanceTo(v[k])-a[j].distanceTo(a[k])
 if(err>max){max=err;where=[j,k].map(q=>[a[q].toArray().map(x=>x.toFixed(2)),v[q].toArray().map(x=>x.toFixed(2))])}
 }
 if(!(max<.085))throw Error('Sleeve distortion '+id+' '+max); console.log('Checked articulated sleeve',id,d,max)
 }
}
