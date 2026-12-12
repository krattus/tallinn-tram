import {Batch} from './mesh.js'
function banner(b,x,z,h){
 b.beam([x,0,z],[x,h,z],.116,0xf6f3e0,.075)
 const colors=[0x1588df,0x111116,0xffffff]
 for(let j=0;j<3;j++)for(let k=0;k<6;k++){
  const pt=(u,v)=>[x+u*.43,h-.13-v*.54+.083*Math.cos(u*1.3),z+Math.sin(u*1.22)*.26+u*.12]
  b.quad(pt(k,j+1),pt(k+1,j+1),pt(k+1,j),pt(k,j),colors[j])
 }
}
// Estonian flags beside the square. The skyline comes from the city data.
export function landmarks(){
 const b=new Batch(null,true)
 for(let i=0;i<4;i++)banner(b,-277+i*4.1,365-i*1.1,11.5)
 return b.finish()
}
