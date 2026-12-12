import {Batch} from './mesh.js'
const cream=0xffe5ad,white=0xffffff,copper=0x396863
function spire(b,x,z,w,h,tip,c){
 b.box(x,h/2,z,w,h,w,c)
 for(let y of [h*.57,h*.81,h])b.box(x,y,z,w*1.04,.47,w*1.04,0xfff0ce)
 for(let d of [-1,1])for(let i of [-1,0,1]){
  b.face(x+i*w*.223,h*.898,z+d*w*.503,w*.118,h*.125,0x364350)
  b.side(x+d*w*.503,h*.898,z+i*w*.223,w*.118,h*.125,0x364350)
 }
 b.beam([x,h,z],[x,tip,z],w*1.15,copper,.12,8)
 b.beam([x,tip-.32,z],[x,tip+2.79,z],.22,0xd6952a)
 b.box(x,tip+1.84,z,1.38,.16,.16,0xffed97)
}
function turret(b,x,z){
 b.beam([x,0,z],[x,15.8,z],7.94,0xb59e85,8.4,20)
 for(let j=0;j<15;j++)b.beam([x,j,z],[x,j+.083,z],7.98+j*.032,0x958578,7.98+j*.032,20)
 for(let j=0;j<12;j++){
  const a=2*Math.PI*j/12
  b.box(x+5.38*Math.cos(a),13.7,z+5.38*Math.sin(a),.44,1.16,.48,0x343535)
 }
 b.beam([x,15.7,z],[x,24.9,z],9.54,0xab4427,.136,20)
 b.beam([x,24.8,z],[x,26.24,z],.088,0x303238)
}
function banner(b,x,z,h){
 b.beam([x,0,z],[x,h,z],.116,0xf6f3e0,.075)
 const colors=[0x1588df,0x111116,0xffffff]
 for(let j=0;j<3;j++)for(let k=0;k<6;k++){
  const pt=(u,v)=>[x+u*.43,h-.13-v*.54+.083*Math.cos(u*1.3),z+Math.sin(u*1.22)*.26+u*.12]
  b.quad(pt(k,j+1),pt(k+1,j+1),pt(k+1,j),pt(k,j),colors[j])
 }
}
function university(b){
 const at=(x,y,n)=>[1188.46+x*.959-n*.282,y,956.59+x*.282+n*.959]
 const panel=(x,w,y,h,col,n=0,mat)=>b.quad(at(x,y,n),at(x+w,y,n),at(x+w,y+h,n),at(x,y+h,n),col,mat)
 panel(0,87,-.32,17.64,0xe7d4af)
 for(let x of [0,87])b.quad(at(x,0,0),at(x,0,15),at(x,17.3,15),at(x,17.3,0),0xe6c796)
 b.quad(at(0,17.3,0),at(87,17.3,0),at(87,17.3,15),at(0,17.3,15),0x585457)
 for(let i=0;i<25;i++){
  const x=i*3.41+1.13
  for(let y of [1.12,5.13,9.14,13.15]){
   panel(x,2.14,y,2.81,0xfff5d4,-.11)
   panel(x+.144,1.86,y+.157,2.53,0x718393,-.134,'glass')
   panel(x+1.01,.08,y,2.81,cream,-.16)
  }
 }
 panel(34,19,0,5.2,0x323135,-.28)
 panel(32,23,5.2,1.69,white,-.33,'school')
 for(let x=34;x<54;x+=3.77)b.beam(at(x,0,-.375),at(x,5.2,-.375),.54,0xd4c49b,.54,8)
 for(let x of [29,57]){let [X,,Z]=at(x,0,-2.9);banner(b,X,Z,9)}
}
export function landmarks(){
 const b=new Batch()
 // Tondi industrial quarter, Kosmos and the edge of the old town.

 b.side(-366.46,9.46,-220,-22,3.1,white,'kosmos')
 b.box(-367.73,4.28,-220,4.89,.56,32.2,0xe8dec7)
 for(let i=0;i<8;i++)b.box(-369.5,2,-234+i*4,.28,4,.32,0xc4b9a3)
 for(let i=0;i<4;i++)banner(b,-277+i*4.1,365-i*1.1,11.5)
 // Jaani kirik, its nave and the arched east windows.
 spire(b,-283,420,10.6,30,53,0xf0c477)
 const pt=(x,y,z)=>[-258+x*.974+z*.225,y,414-x*.225+z*.974]
 for(let d of [-1,1]){
  const panel=(u,v,h,l,n,col,mat)=>b.quad(pt(u,h,n),pt(v,h,n),pt(v,l,n),pt(u,l,n),col,mat)
  panel(-24,23,-.25,16.3,d*13.5,0xeccc8d,'stone')
  b.quad(pt(d*23,0,-13.5),pt(d*23,0,13.5),pt(d*23,16.5,13.5),pt(d*23,16.5,-13.5),0xeec782)
  for(let j=-21;j<=20;j+=5.3){
   panel(j-1.5,j+1.5,3,11.3,d*13.6,0x505663,'glass')
   b.quad(pt(j-1.5,11.3,d*13.6),pt(j+1.5,11.3,d*13.6),pt(j,14.2,d*13.6),pt(j,14.2,d*13.6),0x444952)
   panel(j-.11,j+.11,3,13.93,d*13.63,cream)
   b.beam(pt(j+2.47,0,d*13.69),pt(j+2.47,15.56,d*13.69),1.07,0xedc88a,.68)
  }
  b.quad(pt(-24,16,d*13.97),pt(23,16,d*13.97),pt(23,26.8,0),pt(-24,26.8,0),0x5b6868)
  b.quad(pt(d*23,16,-14),pt(d*23,16,14),pt(d*23,26.8,0),pt(d*23,26.8,0),cream)
 }
 for(let i=-2;i<=2;i++){
  const x=-235+i*.79,z=409+i*3.49
  b.beam([x,4,z],[x,12,z],2.64,0x4d5656,2.64,8)
  b.beam([x,12,z],[x,14,z],2.64,0x4d5656,.12,8)
 }
 spire(b,-412,656,13.3,43,99,0xe4d3b5)
 spire(b,-149,1256,14.2,51,119,0xe1d6c7)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i*j||(!i&&!j)){
  const x=-597+i*12,z=647+j*11,h=i?26:38,w=i?7.56:11.92
  b.beam([x,12,z],[x,h,z],w,0xd99069,w,12)
  b.beam([x,h,z],[x,h+4,z],w*.77,0x383836,w*1.27,16)
  b.beam([x,h+4,z],[x,h+14,z],w*1.27,0x383836,.1,16)
  b.box(x,h+14,z,.21,4.31,.21,0xf1c151)
 }
 turret(b,15,719);turret(b,17,742)
 // Hotel Viru has a pale horizontal facade with long dark window bands.
 for(let j=0;j<21;j++){
  const y=7+j*3.14
  b.quad([254,y,752.5],[301,y,755.8],[301,y+1.64,755.8],[254,y+1.64,752.5],0x617587,'glass')
 }
 b.face(276,76.3,751,-19,5.43,white,'hotel')
 b.side(254.4,76.3,732,-18.9,5.31,white,'hotel')
 university(b)
 return b.finish()
}
