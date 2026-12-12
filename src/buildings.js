import {retryDownload,binary} from './reconnect.js'
import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import manifest from '../public/oldtown/index.json' with {type:'json'}
import {groundAt} from './terrain.js'
export const covered=new Set(manifest.covered)
const chunks=manifest.chunks
// Local X and Z are signed centimetres / 2 relative to a district origin.
// Heights are absolute centimetres. UVs have their origin at the top left.
export function decodeBuildings(i,bytes){
 const [e,n,textureCount,count,repeats=0]=chunks[i]
 const raw=bytes[0]===31&&bytes[1]===139?gunzipSync(bytes):bytes
 const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
 const meshes=[]
 let off=0
 for(let j=0;j<count;j++){
  const nv=view.getUint32(off,true),ni=view.getUint32(off+4,true)
  off+=8
  // Detailed buildings store the original repeating texture coordinates and
  // a normalised atlas rectangle. Photo façades use compact absolute UVs.
  const tiled=j>=textureCount-repeats&&j<textureCount
  const v=new Float32Array(nv*3),uv=tiled?new Float32Array(nv*2):new Uint16Array(nv*2)
  const region=tiled?new Uint16Array(nv*4):null
  for(let h=0;h<nv;h++,off+=tiled?22:10){
   const x=e+.02*view.getInt16(off,true),z=-n+.02*view.getInt16(off+4,true)
   let y=.01*view.getInt16(off+2,true)
   const base=groundAt(x,-z)
   // Extend foundation edges through the smoothed terrain.
   if(y<base+1.1)y=Math.min(y,base-.32)
   v.set([x,y,z],h*3)
   if(tiled){
    uv[h*2]=view.getFloat32(off+6,true);uv[h*2+1]=view.getFloat32(off+10,true)
    for(let k=0;k<4;k++)region[4*h+k]=view.getUint16(off+14+2*k,true)
   }else{
    uv[h*2]=view.getUint16(off+6,true);uv[h*2+1]=view.getUint16(off+8,true)
   }
  }
  const geom=new T.BufferGeometry()
  const Elem=nv>65535?Uint32Array:Uint16Array
  const indices=new Elem(ni)
  for(let h=0;h<ni;h++,off+=Elem.BYTES_PER_ELEMENT)
   indices[h]=nv>65535?view.getUint32(off,true):view.getUint16(off,true)
  geom.setIndex(new T.BufferAttribute(indices,1))
  geom.setAttribute('position',new T.BufferAttribute(v,3))
  if(j<textureCount)geom.setAttribute('uv',new T.BufferAttribute(uv,2,!tiled))
  if(tiled)geom.setAttribute('region',new T.BufferAttribute(region,4,true))
  const ao=new Uint8Array(nv*3)
  for(let k=0;k<nv;k++){
   const h=v[k*3+1]-groundAt(v[k*3],-v[k*3+2])
   const val=Math.round(255*(.49+.51*T.MathUtils.smoothstep(h,-1,3.9)))
   ao.fill(val,k*3,k*3+3)
  }
  geom.setAttribute('color',new T.BufferAttribute(ao,3,true))
  geom.computeBoundingSphere()
  meshes.push(geom)
 }
 if(off!==raw.length)throw new Error('Incomplete building data for district '+i)
 return meshes
}
// I3S regions repeat within their own atlas rectangle. Use unwrapped
// derivatives for mip selection to avoid blurry seams at integer repeats.
function repeatMaterials(shader){
 shader.vertexShader='attribute vec4 region; varying vec4 atlasRect;\n'+shader.vertexShader
  .replace('#include <uv_vertex>','#include <uv_vertex>\n atlasRect=region;')
 shader.fragmentShader='varying vec4 atlasRect;\n'+shader.fragmentShader
  .replace('#include <map_fragment>',`
    vec2 tileSize=atlasRect.zw-atlasRect.xy;
    vec2 tileUV=atlasRect.xy+fract(vMapUv)*tileSize;
    vec4 tileColor=textureGrad(map,tileUV,dFdx(vMapUv)*tileSize,dFdy(vMapUv)*tileSize);
    diffuseColor*=tileColor;
  `)
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=tileColor.rgb;')
}
async function fetchDistrict(i){
 const loader=new T.TextureLoader(),count=chunks[i][2]
 const base='oldtown/'+i
 const [meshes,...images]=await Promise.all([
   binary(base+'.bin').then(async r=>{
    if(!r.ok)throw new Error('Missing district '+i)
    return decodeBuildings(i,new Uint8Array(await r.arrayBuffer()))
   }),
   ...Array.from({length:count},(_,k)=>retryDownload(()=>loader.loadAsync(base+'-'+k+'.webp')))
 ])
 const group=new T.Group()
 meshes.forEach((geom,j)=>{
  const map=images[j]||null
  if(map){
   map.colorSpace=T.SRGBColorSpace
   map.flipY=false;map.anisotropy=8
  }
  // Photo textures already contain some directional lighting.
  const mat=new T.MeshLambertMaterial({map,color:map?0xf2f3f4:0xb6b0a4,vertexColors:true,flatShading:true,side:T.DoubleSide,
    emissive:map?0x999da2:0x000000,emissiveMap:map,emissiveIntensity:.62})
  if(geom.hasAttribute('region'))mat.onBeforeCompile=repeatMaterials
  const mesh=new T.Mesh(geom,mat)
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
 })
 return group
}
function release(g){
 g.removeFromParent()
 for(const o of g.children){o.material.map?.dispose();o.material.dispose();o.geometry.dispose()}
}
export function cityModels(scene,onLoad){
 const cache=new Map()
 let current=null
 function get(i){
  if(!chunks[i])return
  if(cache.has(i))return cache.get(i)
  const task=fetchDistrict(i).catch(err=>{
   if(cache.get(i)!==task)throw err
   return fetchDistrict(i)
  }).then(g=>{
   if(cache.get(i)!==task){release(g);return}
   scene.add(g);onLoad()
   return g
  }).catch(err=>{
   if(cache.get(i)===task){cache.delete(i);console.warn('City model unavailable',i,err)}
  })
  cache.set(i,task)
  return task
 }
 function move(s){
  const index=Math.floor(s/180)
  if(current===index)return
  current=index
  for(const [i,pending] of cache)if(i<index-2||i>index+3){
   cache.delete(i)
   pending.then(g=>{if(g)release(g)})
  }
  for(const dx of [0,1,-1,2,3,-2])get(index+dx)
 }
 async function ready(s){
  const i=Math.floor(s/180)
  move(s)
  await Promise.all([get(i),get(i+1),get(i-1)])
 }
 return {move,ready}
}
