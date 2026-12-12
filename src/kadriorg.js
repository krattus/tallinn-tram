import houses from '../public/street/kadriorg.json' with {type:'json'}
import {groundAt} from './terrain.js'
import {rand} from './mesh.js'

// Fill the obstructed street faces only. Corners, eaves, roof and footprint
// remain tied to the Tallinn model. Bay spacing and mouldings are estimates.
export function kadriorg(b,from,to){
 for(const [s,o,t,n,top,w,H,storeys,bays,color,trim,style,entry,projection] of houses){
  if(s<from||s>=to)continue
  const random=rand(s*43),wood=style!=='stucco',ornate=style==='villa'
  const base=top-H-.16,stone=0x928980,ivory=0xf1eadb
  const at=(u,y,d)=>{
   const x=o[0]+u*t[0]+d*n[0],z=o[1]+u*t[1]+d*n[1]
   return [x,base+y-groundAt(x,z),z]
  }
  function part(a,c,y,h,d,col,mat,uv){
   b.quad(at(a,y,d),at(c,y,d),at(c,h,d),at(a,h,d),col,mat,uv)
  }
  function ledge(a,c,y,d,l,col){
   b.quad(at(a,y,d),at(c,y,d),at(c,y-.016,d+l),at(a,y-.016,d+l),col)
   part(a,c,y-.087,y-.016,d+l,col)
   b.quad(at(a,y-.087,d+l),at(c,y-.087,d+l),at(c,y-.118,d),at(a,y-.118,d),0x524b44)
  }
  const foot=wood?1.33:.84,pitch=w/bays,story=(H-foot)/storeys
  function opening(x,y,width,height,d,attic=false){
   const a=x-width/2,c=x+width/2,h=y+height
   const f=ornate?.114:.075
   part(a-f,c+f,y-f,h+f,d+.021,wood?trim:0xaea599)
   part(a-.022,c+.022,y-.025,h+.026,d+.032,ivory)
   const u=Math.floor(random()*6)/6
   part(a+.044,c-.044,y+.034,h-.035,d+.043,0xffffff,'curtains',[u+.002,.013,u+.164,.987])
   part(a+.044,c-.044,y+.034,h-.035,d+.055,0xc7d9df,'pane')
   for(const p of [a,c]){
    b.quad(at(p,y,d+.048),at(p,h,d+.048),at(p,h,d+.116),at(p,y,d+.116),0xb0aa9e)
    part(p-.028,p+.028,y,h,d+.116,ivory)
   }
   const bar=height*(attic?.53:.68)+y
   part(a,c,bar-.032,bar+.032,d+.069,ivory)
   part(x-.032,x+.032,y,h,d+.071,ivory)
   if(wood&&!attic){
    for(const offset of [-.25,.25])part(x+offset*width-.014,x+offset*width+.014,bar,h,d+.074,ivory)
   }
   ledge(a-.13,c+.13,y,d,.213,wood?trim:0xc2bfb5)
   if(wood)ledge(a-.11,c+.11,h+.113,d,.153,trim)
  }
  function door(x,d){
   const w=.79,y=foot+2.17
   part(x-w-.14,x+w+.14,0,y+.17,d+.024,trim)
   part(x-w,x+w,0,y,d+.044,0x483228)
   for(const j of [-1,1]){
    const u=x+j*.385
    part(u-.291,u+.291,.48,1.03,d+.056,0x754e3c)
    part(u-.284,u+.284,1.13,y-.43,d+.057,0x283238)
    for(const a of [-1,1])part(u+a*.087-.016,u+a*.087+.016,1.13,y-.43,d+.073,0xa58d6a)
    part(x+j*.107-.019,x+j*.107+.019,1.1,1.39,d+.089,0xe3b779)
   }
   part(x-.63,x+.63,y-.34,y-.067,d+.068,0x6d808a)
   ledge(x-1.02,x+1.02,y+.26,d,.79,0x414c4f)
   for(let k=0;k<3;k++)ledge(x-.976,x+.976,.27-k*.095,d,.26+k*.235,stone)
  }
  for(let j=0;j<bays;j++){
   const a=j*pitch,c=a+pitch,x=(a+c)/2
   const projected=projection&&Math.abs(j-(bays-1)*.5)<1.5
   const d=.065+(projected?projection:0)
   const h=H+.1+(projected?1.18:0)
   part(a,c,-.61,foot,d,stone,'masonry',[a/3.6,0,c/3.6,.95])
   part(a,c,foot,h,d,color,wood?'timber':'render',[a/4.6,0,c/4.6,(h-foot)/(wood?2.15:4)])
   ledge(a,c,foot+.024,d,.126,trim)
   ledge(a,c,h,d,.217,trim)
   if(projected){
    for(const q of [a,c])b.quad(at(q,-.33,.015),at(q,h,.015),at(q,h,d),at(q,-.33,d),trim)
    b.quad(at(a,h,.015),at(c,h,.015),at(c,h,d),at(a,h,d),0x626465)
   }
   if(wood){
    for(let u of [a+.04,c-.04])part(u-.041,u+.041,foot,h,d+.053,trim)
    for(let k=1;k<storeys;k++)ledge(a,c,foot+story*k,d,.085,trim)
   }
   if(!entry||j!==Math.floor(bays/2)){
    if(wood)opening(x,.36,Math.min(1.22,pitch*.53),.61,d,true)
   }else door(x,d)
   for(let k=0;k<storeys;k++){
    if(entry&&j===Math.floor(bays/2)&&k===0)continue
    const height=Math.min(2.33,story*.62)
    opening(x,foot+story*k+(story-height)*.51,Math.min(pitch*(ornate?.62:.51),1.94),height,d)
   }
   if(ornate&&(j===0||j===bays-1)){
    part(a+.12,c-.12,h-.317,h-.182,d+.047,trim)
    for(let a1=x-.78;a1<=x+.8;a1+=.26)part(a1,a1+.12,h-.27,h-.21,d+.062,ivory)
   }
  }
  for(let u of [.17,w-.17]){
   b.beam(at(u,.29,.26),at(u,H,.26),.081,trim,.081,7)
   b.beam(at(u,.29,.26),at(u,.13,.46),.084,trim)
  }
 }
}
