// Maa- ja Ruumiamet, 63843 DTM. Smooth the 1 m source for street rendering
// and use a shared height lookup for streets, tram, people and the camera.
import grid from '../public/terrain.json' with {type:'json'}
const {x,y,width,height,cm,step}=grid
export function groundAt(e,n){
 const u=Math.max(0,Math.min(width-1.0001,(e-x)/step))
 const v=Math.max(0,Math.min(height-1.0001,(n-y)/step))
 const i=(u|0)+(v|0)*width,r=u%1,t=v%1
 return .01*((cm[i]*(1-r)+cm[i+1]*r)*(1-t)+(cm[i+width]*(1-r)+cm[i+width+1]*r)*t)
}
