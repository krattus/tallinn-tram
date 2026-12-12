import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const choices={
 hat:['Inspector','Bareheaded','Bath duck','Viking','Fried egg','Party time','Royalty','UFO landing','Propeller','Cat ears','Traffic cone','Polar pompom'],
 eyes:['Wide awake','Aviators','Heart lenses','Monocle','Round specs','Cyclops visor','Pirate','Starstruck'],
 whiskers:['Handlebar','Clean','Walrus','Goatee','Sea captain','Pink curls','Pencil'],
 hair:['Espresso','Copper','Honey','Silver','Candy floss','Electric blue','Chrome dome','Pine green'],
 skin:['Peach','Caramel','Cocoa','Porcelain','Umber','Martian','Lavender','Ice blue'],
 uniform:['City navy','Disco gold','Pink tux','High visibility','Vampire','Leopard','Sea captain','Mint','Racing checks'],
 nose:['Button','Clown','Piglet','Pointy','Frostbite','Carrot'],
 mood:['Cheeky','Furious','Stunned','Sleepy','Delighted','Unimpressed']
}
// Coordinates in millimetres. Bake the parts into one draw call.
export function driver(config={}){
 const [hat,eyes,whisk,hair,tone,suit,nose,mood]=Object.keys(choices).map(k=>config[k]||0)
 const skin=[0xffae78,0xd78549,0x80412d,0xffcfb2,0x542a23,0x92df52,0xc987eb,0x74d9ff][tone]
 const fur=[0x402223,0xb63815,0xffbb36,0xdddde5,0xff4499,0x206cff,0x382622,0x106b64][hair]
 const jacket=[0x19437a,0xffb711,0xff408a,0xd7ef00,0x28153e,0xe68c25,0xffffff,0x0bb19a,0x25202e][suit]
 const ink=0x141524,gold=0xffba22,white=0xfffaf0,red=0xed203b,pink=0xff518a,blue=0x169bed
 const trim=[gold,ink,white,white,red,ink,gold,white,red][suit]
 const parts=[]
 function add(g,c,x,y,z,w=1,h=1,d=1,r=0,rx=0){
  const a=g.index?g.toNonIndexed():g
  a.deleteAttribute('uv')
  a.scale(w,h,d).rotateX(rx).rotateZ(r).translate(x,y,z)
  const col=new T.Color(c),data=new Float32Array(a.attributes.position.count*3)
  for(let i=0;i<data.length;i+=3)col.toArray(data,i)
  a.setAttribute('color',new T.BufferAttribute(data,3))
  parts.push(a)
 }
 const orb=(...a)=>add(new T.SphereGeometry(1,14,10),...a)
 const box=(...a)=>add(new T.BoxGeometry(),...a)
 const cone=(c,x,y,z,top,base,h,rx=0,r=0,n=24)=>add(new T.CylinderGeometry(top,base,h,n),c,x,y,z,1,1,1,r,rx)
 const tube=(c,r,...path)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),12,r,8,false),c,0,0,0)
 const ring=(c,x,y,z,r,w)=>add(new T.TorusGeometry(r,w,7,30),c,x,y,z)
 cone(jacket,0,-270,0,170,184,424)
 orb(jacket,0,-109,0,226,81,160)
 orb(skin,0,-20,0,71,77,74)
 cone(white,0,-58,0,85,134,49)
 box(white,0,-188,169,72,214,12)
 for(const s of [-1,1]){
  orb(jacket,s*186,-213,17,84,176,98,s*.20)
  orb(jacket,s*213,-321,147,72,67,171,0,.36)
  orb(trim,s*213,-354,240,73,68,22,0,.36)
  orb(skin,s*213,-365,305,65,55,70)
  orb(skin,s*165,-340,320,28,23,39)
  orb(trim,s*160,-71,27,80,16,48,-s*.24)
  box(suit===4?red:ink,s*77,-181,168,70,222,24,-s*.39)
  box(white,s*47,-113,184,62,85,15,s*.58)
  for(let j=0;j<2;j++)orb(gold,s*58,-356-j*65,173,13,13,8)
  if(suit===3)box(white,s*131,-230,124,29,282,18)
  if(suit===4)orb(red,s*136,-60,-56,60,173,29,-s*.62)
  if(suit===5)for(let j=0;j<8;j++)orb(ink,s*(150+j%2*36),-107-36*j,112,14+j%3,10,10,j)
  if(suit===8)for(let i=0;i<4;i++)for(let j=0;j<3;j++)if((i+j)%2)box(white,s*(108+i*26),-252+j*27,152-i*9,26,27,16)
 }
 box(gold,114,-213,160,71,33,14)
 box(ink,114,-213,169,52,10,5)
 if(suit%2===0){cone(red,0,-214,193,14,34,155);orb(red,0,-124,199,26,23,19)}
 else{for(let s of [-1,1])orb(ink,s*36,-134,197,37,33,14,s*.25);orb(red,0,-134,209,19,19,15)}
 orb(skin,0,143,0,157,159,148)
 orb(skin,0,79,30,135,109,120)
 for(const s of [-1,1]){
  orb(skin,s*151,116,-3,32,46,23)
  orb(new T.Color(skin).multiplyScalar(.63),s*161,114,11,14,25,12)
  if(hair!==6){
   orb(fur,s*126,182,-28,43,77,86)
   orb(fur,s*136,154,36,21,57,19,s*.12)
  }
  orb(white,s*63,140,129,43,46,27)
  orb(ink,s*57,137,152,20,26,10)
  orb(white,s*57-6,147,161,6,7,3)
  if(mood===3)orb(skin,s*63,162,142,45,28,20)
  orb(fur,s*65,[197,183,212,193,209,190][mood],122,51,12,15,s*[-.19,.41,-.29,-.13,-.15,0][mood])
  if(eyes===1||eyes===4||eyes===3&&s===1||eyes===6&&s===-1){
   ring(eyes===4?ink:gold,s*62,139,170,52,6)
   if(eyes===1||eyes===6){
    orb(ink,s*62,139,168,52,52,12)
    if(eyes===1)box(0x428398,s*62-7,157,180,53,7,2,.35)
   }
  }
  if(eyes===2){
   for(const u of [-1,1])orb(red,s*62+u*18,145,169,29,48,12,-u*.72)
   orb(white,s*62-20,165,180,8,6,3)
  }
  if(eyes===7)for(let j=0;j<5;j++)orb(gold,s*62,141,172,13,55,9,j*Math.PI/5)
 }
 if(hair!==6){
  orb(fur,0,183,-58,151,133,121)
  for(let j=-2;j<=2;j++)orb(fur,j*48,266-6*j*j,58,61,52,62,.48)
 }
 if(eyes===3)tube(gold,3,[112,126,170],[130,26,133],[137,-82,112])
 if(eyes===6)tube(ink,7,[-153,171,37],[-94,161,164],[0,162,157],[140,167,65])
 if(eyes===1||eyes===4)box(ink,0,150,171,28,7,7)
 if(eyes===5){box(ink,0,142,170,264,78,27);box(blue,0,147,185,244,39,6);box(white,40,147,189,67,21,3)}
 if(mood===2)orb(ink,0,41,148,23,30,9)
 else if(mood===4){orb(ink,0,46,145,65,33,11);orb(white,0,57,151,60,15,9);orb(pink,0,29,152,32,10,6)}
 else tube(ink,6,[-56,44,141],[0,mood===1?56:mood===0?32:43,148],[56,mood===0?56:42,141])
 for(const s of [-1,1]){
  if(whisk===0||whisk===5){
   const c=whisk===5?pink:fur
   orb(c,s*41,74,166,53,21,25,-s*.26)
   tube(c,10,[s*67,65,169],[s*109,66,159],[s*116,90,154],[s*100,88,159])
  }
  if(whisk===2||whisk===6)orb(fur,s*41,71,161,49,whisk===6?7:32,17,-s*.22)
  if(whisk===4)for(let i=0;i<5;i++)orb(fur,s*(115-i*25),65-44*Math.sqrt(i),68+i*13,36,54,37)
 }
 if(whisk===3)orb(fur,0,-4,121,45,52,20)
 if(nose===3||nose===5)cone(nose===3?skin:0xff6600,0,107,207,7,32,127,Math.PI/2)
 else orb([skin,red,pink,skin,blue][nose],0,108,174,nose===0?30:41,nose===1?40:29,34)
 if(nose===2)for(let s of [-1,1])orb(ink,s*15,109,206,7,11,5)
 if(nose===1)orb(white,-10,123,205,8,8,5)
 if(hat===0){
  cone(jacket,0,306,0,188,149,71)
  cone(ink,0,274,0,164,164,31)
  orb(ink,0,259,132,158,14,110)
  cone(gold,0,286,0,167,166,7)
  orb(gold,0,310,176,27,29,10);orb(ink,0,310,184,20,22,6)
  box(gold,0,319,191,24,6,3);box(gold,0,310,191,6,21,3)
 }
 if(hat===2){
  orb(gold,0,318,0,117,68,123);orb(gold,0,397,62,74,76,72)
  orb(0xff6714,0,380,128,50,15,52)
  for(let s of [-1,1]){orb(ink,s*38,414,120,10,13,8);orb(gold,s*93,320,0,38,42,88)}
 }
 if(hat===3){
  orb(0x657790,0,252,0,170,118,161);cone(gold,0,264,0,175,175,27)
  for(let s of [-1,1]){
   tube(white,34,[s*134,302,0],[s*220,327,0],[s*263,390,0])
   cone(white,s*256,427,0,2,35,101,0,s*.21)
  }
 }
 if(hat===4){for(let i=0;i<8;i++)orb(white,Math.cos(i)*96,296,Math.sin(i)*90,96,31,91);orb(gold,0,315,23,94,66,89)}
 if(hat===5||hat===10){
  cone(hat===5?pink:0xff6714,0,391,0,12,120,203)
  for(let i=0;i<3;i++)cone(white,0,330+i*55,0,96-i*29,110-i*29,23)
  if(hat===5)orb(gold,0,490,0,29,29,29)
  else box(0xff6714,0,295,0,294,24,294)
 }
 if(hat===6){
  cone(gold,0,305,0,155,146,67)
  for(let i=0;i<8;i++){
   const x=Math.sin(i*Math.PI/4)*137,z=Math.cos(i*Math.PI/4)*137
   cone(gold,x,369,z,0,50,97);orb(gold,x,422,z,14,14,14)
   orb(i%2?blue:red,x*1.1,308,z*1.1,22,24,22)
  }
 }
 if(hat===7){
  orb(0x9ba5b7,0,314,0,217,41,217);orb(0x0ae9ae,0,338,0,113,92,113)
  for(let i=0;i<10;i++)orb(i%2?pink:gold,202*Math.cos(i*.628),312,202*Math.sin(i*.628),16,16,16)
 }
 if(hat===8){
  orb(red,0,261,0,161,92,156);orb(blue,0,260,129,151,15,99)
  cone(ink,0,382,0,8,8,80);orb(gold,0,422,0,26,26,26)
  for(let s of [-1,1])orb(blue,s*115,422,0,109,14,41)
 }
 if(hat===9)for(let s of [-1,1]){
  cone(ink,s*119,323,0,0,85,171,0,-s*.3,4)
  cone(pink,s*122,320,28,0,60,118,0,-s*.3,4)
 }
 if(hat===11){
  orb(red,0,266,0,165,131,165);cone(white,0,276,0,175,175,52)
  orb(white,0,425,0,46,46,46)
 }
 const geometry=mergeGeometries(parts)
 geometry.scale(.001,.001,.001)
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.68}))
 const group=new T.Group()
 group.add(mesh)
 return group
}

