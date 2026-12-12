import panes from '../public/street/glazing.json' with {type:'json'}
import {groundAt} from './terrain.js'

// Rectangles detected on rectified Tallinn photo façades, sampled at 12 px/m.
// The sill and casing profile are illustrative. Retain the original photo
// under the glass, including curtains and the variation between apartments.
export function windows(b,from,to){
 for(const [s,origin,t,n,top,openings] of panes){
  if(s<from||s>=to)continue
  const at=(u,y,d)=>{
   const x=origin[0]+u*t[0]+d*n[0],z=origin[1]+u*t[1]+d*n[1]
   return [x,y-groundAt(x,z),z]
  }
  const panel=(a,c,y,h,d,col,material)=>b.quad(at(a,y,d),at(c,y,d),at(c,h,d),at(a,h,d),col,material)
  for(const [l,y,r,z,brightness] of openings){
   const a=l/12,c=r/12,h=top-y/12,base=top-z/12
   const light=brightness>146
   const trim=light?0xcac9bd:brightness>103?0x939791:0x5a6366
   const depth=.081
   // Narrow reveals at the sides catch the light at oblique viewing angles.
   for(const x of [a,c]){
    b.quad(at(x,base,.027),at(x,h,.027),at(x,h,depth),at(x,base,depth),0x51585b)
    panel(x-.031,x+.031,base,h,depth,trim)
   }
   panel(a-.031,c+.031,h-.028,h+.032,depth,trim)
   panel(a+.02,c-.02,base+.03,h-.028,.034,light?0xbccedf:0x879caa,'pane')
   const columns=Math.max(1,Math.round((c-a)/.875))
   for(let j=1;j<columns;j++){
    const x=a+(c-a)*j/columns
    panel(x-.021,x+.021,base,h,.061,trim)
   }
   if(h-base>1.72)panel(a,c,h-.516,h-.483,.065,trim)
   const u=a-.09,v=c+.09
   b.quad(at(u,base,.027),at(v,base,.027),at(v,base-.024,.186),at(u,base-.024,.186),trim)
   panel(u,v,base-.094,base-.024,.186,trim)
   b.quad(at(u,base-.094,.186),at(v,base-.094,.186),at(v,base-.135,.02),at(u,base-.135,.02),0x45413c)
  }
 }
}
