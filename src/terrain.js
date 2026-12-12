// Heights in metres. The 4 m terrain tiles fade into the 20 m regional grid.
// Use the measured running surface for both tracks, separately from the bare
// ground beneath the viaduct. Local coordinates match the OSM route.
import grid from '../public/terrain.json' with {type:'json'}
import relief from '../public/street/relief.json' with {type:'json'}
import {line,back} from './layout.js'
const {x,y,width,height,cm,step}=grid
function regional(e,n){
 const u=Math.max(0,Math.min(width-1.0001,(e-x)/step))
 const v=Math.max(0,Math.min(height-1.0001,(n-y)/step))
 const i=(u|0)+(v|0)*width,r=u%1,t=v%1
 return .01*((cm[i]*(1-r)+cm[i+1]*r)*(1-t)+(cm[i+width]*(1-r)+cm[i+width+1]*r)*t)
}
// Shared tile borders. A direct lookup avoids allocating strings for every
// vertex as the player enters a new district.
const tiles=new Map()
for(const [name,samples] of Object.entries(relief.tiles)){
 const [i,j]=name.split(',').map(Number)
 tiles.set(i+256*j,new Int32Array(samples))
}
function mm(i,j){
 const tile=tiles.get((i>>4)+256*(j>>4))
 return tile?tile[(i&15)+16*(j&15)]:regional(4*i,4*j)*1000
}
export function groundAt(e,n){
 const i=Math.floor(e/4),j=Math.floor(n/4),u=e/4-i,v=n/4-j
 return .001*((mm(i,j)*(1-u)+mm(i+1,j)*u)*(1-v)+(mm(i,j+1)*(1-u)+mm(i+1,j+1)*u)*v)
}
export function railHeight(s,path=line){
 const a=path===back?relief.reverse:relief.forward
 const u=Math.max(0,Math.min(s+48,a.length-1)),k=Math.floor(u)
 return .001*(a[k]+((a[k+1]??a[k])-a[k])*(u-k))
}
export function gradient(s,path=line){
 return (railHeight(s+6,path)-railHeight(s-6,path))/12
}
