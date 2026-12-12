import {groundAt,railHeight} from './terrain.js'
import * as T from 'three'

export function rand(seed){
 let v=(seed*49295+1994841)|0
 return ()=>{v=Math.imul(v^v>>>16,0x45d9f3b)+14822|0;return (v>>>0)/4294967296}
}
import {line,stops,returnStops} from './layout.js'
// Path buffers are one sample per metre, in east/north metres relative to Tallinn.
// They include 48 m of approach for the cars behind the cab.
export function point(s,path=line){
 const k=Math.max(0,Math.min(path.length/2-2,s+48)),i=Math.floor(k)*2,f=k%1
 return [path[i]+(path[i+2]-path[i])*f,path[i+1]+(path[i+3]-path[i+1])*f]
}
export function yaw(s,path=line){
 const a=point(s-1,path),b=point(s+1,path)
 return -Math.atan2(b[0]-a[0],b[1]-a[1])
}
export function elevation(s,path=line){
 const [e,n]=point(s,path)
 return railHeight(s,path)-groundAt(e,n)
}
export function xyz(x,y,s,path=line){
 const [e,n]=point(s,path),r=yaw(s,path)
 const E=e+x*Math.cos(r),N=n+x*Math.sin(r)
 // Keep the deck level across both carriageways. Elsewhere blend out to
 // street height beyond the track, avoiding a seam along the platform.
 const d=path===line?s:5727-s
 const deck=T.MathUtils.smoothstep(d,1120,1152)*(1-T.MathUtils.smoothstep(d,1630,1667))
 const w=T.MathUtils.smoothstep(Math.abs(x),1.6,6.4)*(1-deck)
 const h=railHeight(s,path)
 return [E,y+h+(w?w*(groundAt(E,N)-h):0),N]
}
export function v3(x,y,s,path=line){
 const [e,h,n]=xyz(x,y,s,path)
 return new T.Vector3(e,h,-n)
}
export function position(obj,x,y,s,path=line){
 obj.position.copy(v3(x,y,s,path));obj.rotation.y=yaw(s,path)
}
export const mats={}
const lit=new Set(['wall','plain','concrete','ballast','road','leaves','grass','stone','track','bark','rail','glass','window','pane','marking','render','timber','masonry','curtains'])
function material(name,map,params={}){
 const Mat=['rail','track','road','glass','window','pane'].includes(name)?T.MeshStandardMaterial:lit.has(name)?T.MeshLambertMaterial:T.MeshBasicMaterial
 const m=new Mat({vertexColors:true,side:T.DoubleSide,map,...params})
 mats[name]=m
 return m
}
function setupMap(t){
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
export function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const ctx=c.getContext('2d');draw(ctx,w,h)
 return setupMap(new T.CanvasTexture(c))
}
export async function textures(){
 let loader=new T.TextureLoader()
 const [facades,sky,asphalt,slabs,turf,track,grime,bark]=await Promise.all(
  ['walls','street/clouds','street/tarmac','street/pavers','street/grass','street/tramway','street/grime','street/bark']
  .map(f=>loader.loadAsync(f+'.webp')))
 material('wall',setupMap(facades))
 setupMap(sky)
 material('plain',null)
 material('shadow',canvas(128,128,c=>{
   const gr=c.createRadialGradient(64,64,0,64,64,64)
   for(let [t,a] of [[0,.8],[.3,.55],[.6,.19],[1,0]])gr.addColorStop(t,'rgba(15,12,36,'+a+')')
   c.fillStyle=gr;c.fillRect(0,0,128,128)
 }),{transparent:true,depthWrite:false})
 const rnd=rand(55)
 function sign(id,title,bg,fg,wide=512,h=112,size=65){
  material(id,canvas(wide,h,c=>{
    c.fillStyle=bg;c.fillRect(0,0,wide,h);c.fillStyle=fg
    c.font='bold '+size+'px Arial';c.textAlign='center';c.textBaseline='middle'
    c.fillText(title,wide/2,h*.53,wide*.94)
    if(id==='led'||id==='inverse'){
     c.fillStyle='rgba(9,12,14,.78)'
     for(let x=1;x<wide;x+=5)c.fillRect(x,0,1,112)
     for(let y=1;y<112;y+=5)c.fillRect(0,y,wide,1)
    }
  }))
 }
 sign('number','516','#fff8ed','#263944',256,94,80)
 sign('fleetNumber','516','#10191f','#bbcacc',256,94,80)
 sign('led','T3  KADRIORG','#0f181c','#ffbd4a')
 sign('inverse','T3  TONDI','#0f181c','#ffbd4a')
 sign('tramstop','T3','#1877b9','#ffffff',160,160,97)
 sign('marker','T','#151e23','#fff9da',128,128,99)
 const shops=['KOHVIK','PAGARIÄRI','APTEEK','LILLED','RAAMATUD','KOHV','HOTELL','KUNST']
 shops.forEach((name,i)=>sign('shop'+i,name,['#315e59','#9a3428','#145d48','#bb6243','#2d424d','#87583b','#303c53','#975940'][i],'#fff5d9'))
 for(const [stations,prefix,destination] of [[stops,'name','KADRIORG'],[returnStops,'return','TONDI']]){
  stations.forEach(([name],i)=>{
   material(prefix+i,canvas(1024,222,c=>{
     c.fillStyle='#f4f3eb';c.fillRect(0,0,1024,222)
     c.fillStyle='#1374ba';c.fillRect(0,0,179,222)
     c.fillStyle='#ffffff';c.textAlign='center';c.font='bold 102px Arial';c.fillText('T3',89,143)
     c.fillStyle='#192b35';c.textAlign='left';c.font='bold 89px Arial';c.fillText(name,215,110,783)
     c.font='bold 42px Arial';c.fillStyle='#2475a1';c.fillText(destination,219,176)
   }))
  })
 }
 material('concrete',setupMap(slabs),{color:new T.Color(1.53,1.77,2.12)})
 // Painted boards, cut limestone and recessed sash glazing in Kadriorg.
 const grain=rand(954)
 material('timber',canvas(1024,512,c=>{
  for(let j=0;j<16;j++){
   const g=c.createLinearGradient(0,j*32,0,j*32+32)
   for(const [v,t] of [[0,129],[.12,209],[.84,233],[.93,249],[1,164]])g.addColorStop(v,'rgb('+[t,t,t]+')')
   c.fillStyle=g;c.fillRect(0,j*32,1024,32)
   for(let k=0;k<73;k++){
    c.fillStyle=grain()>.5?'#fff2':'#5551'
    c.fillRect(grain()*1024,j*32+grain()*31,grain()*190,grain()*1.45)
   }
  }
  c.globalAlpha=.07;c.drawImage(grime.image,0,0,1024,512)
 }))
 material('masonry',canvas(512,256,c=>{
  c.fillStyle='#64635e';c.fillRect(0,0,512,256)
  for(let j=0;j<8;j++){
   for(let x=-75*grain();x<512;){
    const w=53+69*grain(),k=167+Math.floor(grain()*80)
    c.fillStyle='rgb('+[k,k,k]+')';c.fillRect(x+2,j*32+2,w-3,29)
    x+=w
   }
  }
  c.globalAlpha=.29;c.drawImage(grime.image,0,0,512,256)
 }))
 material('curtains',canvas(1152,256,c=>{
  for(let i=0;i<6;i++){
   c.save();c.translate(i*192,0)
   const g=c.createLinearGradient(0,0,0,256)
   g.addColorStop(0,'#1d2931');g.addColorStop(.31,i===3?'#98836b':'#788792')
   g.addColorStop(.64,'#43505b');g.addColorStop(1,'#212c36')
   c.fillStyle=g;c.fillRect(0,0,192,256)
   const span=9+grain()*59
   for(let j=0;j<span;j++){
    c.fillStyle='rgba(212,204,184,'+(.44+.128*Math.sin(j*.57))+')'
    c.fillRect(j,0,1,256);c.fillRect(191-j,0,1,256)
   }
   if(i===1||i===4){
    c.fillStyle='#cac5b9';c.fillRect(0,0,192,i===1?106:63)
    c.fillStyle='#716d66';c.fillRect(0,i===1?105:62,192,3)
   }
   c.globalAlpha=.14;c.drawImage(sky.image,sky.image.width*i/8,sky.image.height*.34,sky.image.width/8,sky.image.height*.16,0,0,192,256)
   c.restore()
  }
 }))
 material('render',canvas(512,512,c=>{
  c.fillStyle='#e1dfda';c.fillRect(0,0,512,512)
  c.globalAlpha=.32;c.drawImage(track.image,0,0,512,512)
  c.globalAlpha=.075;c.drawImage(grime.image,0,0,512,512)
 }))
 material('grass',setupMap(turf),{color:0xa9c18a})
 material('bark',setupMap(bark),{color:0x9c8978})
 material('rail',null,{metalness:.64,roughness:.28,envMapIntensity:1.55})
 material('marking',setupMap(grime),{color:new T.Color(1.75,1.84,1.94)})
 material('road',setupMap(asphalt),{roughness:.84,metalness:.012})
 material('track',setupMap(track),{roughness:.72,metalness:.04})
 // Dirt, brake dust and tyre wear vary continuously with distance.
 for(const key of ['road','track','concrete']){
  const surface=mats[key]
  surface.onBeforeCompile=shader=>{
   shader.uniforms.patina={value:grime}
   shader.fragmentShader='uniform sampler2D patina;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float dust=texture2D(patina,vMapUv*vec2(1.27,.39)).r;
    float grit=texture2D(patina,vMapUv*vec2(2.65,2.65)).g;
    diffuseColor.rgb*=clamp(.66+1.17*dust+.58*grit,.47,1.27);
    ${key==='track'?`
     float dist=abs(abs(vMapUv.x-.5)-.182);
     diffuseColor.rgb*=mix(.37,1.,smoothstep(.015,.095,dist));
     diffuseColor.rgb*=.83+.17*smoothstep(.01,.17,abs(vMapUv.x-.5));
     diffuseColor.rgb*=.72+.28*smoothstep(.0,.006,abs(fract(vMapUv.y+.01)-.5));` : ''}
   `)
  }
  surface.customProgramCacheKey=()=>key
 }
 const gravel=canvas(512,512,(c,w,h)=>{
   c.fillStyle='#3c3545';c.fillRect(0,0,w,h)
   for(let i=0;i<18000;i++){
     const x=rnd()*w,y=rnd()*h,r=rnd()*6+1,v=30+rnd()*65
     c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.65,y-r);c.lineTo(x+r*.65,y-r*.8);c.lineTo(x+r,y+r*.5);c.lineTo(x-r*.45,y+r);c.closePath()
     c.fillStyle='rgb('+v+','+v+','+(v+8)+')';c.fill();c.strokeStyle='#312836';c.stroke()
     c.fillStyle='#ffddbb52';c.fillRect(x-r*.6,y-r,r,1)
   }
 })
 material('ballast',gravel)
 // Spandrel glazing reflects the evening sky. The transparent centre reveals the console.
 material('windscreen',canvas(1024,512,c=>{
  const g=c.createLinearGradient(0,0,0,512)
  for(const [u,col] of [[0,'#17232d'],[.28,'#344a5d'],[.66,'#425769'],[.87,'#273a4a'],[1,'#0d191f']])g.addColorStop(u,col)
  c.fillStyle=g;c.fillRect(0,0,1024,512)
  c.globalAlpha=.16
  c.drawImage(sky.image,0,sky.image.height*.21,sky.image.width*.51,sky.image.height*.28,0,0,1024,512)
  for(let j=0;j<2;j++){
   c.save()
   if(j){c.translate(1024,0);c.scale(-1,1)}
   c.transform(1,.13,-.05,1,0,0)
   for(let x=0;x<436;x+=46){
    let y=26+.73*x+rnd()*71
    c.fillStyle='#0b151e';c.globalAlpha=.63
    c.fillRect(x,y,46,512)
    c.fillStyle='#adc3d1';c.globalAlpha=.13
    for(let k=y+14;k<493;k+=44)c.fillRect(x+9,k,24,29)
   }
   c.restore()
  }
  c.fillStyle='rgba(240,249,255,.32)';c.globalAlpha=.61
  for(let x of [51,294,841])c.fillRect(x,0,2,512)
 }),{transparent:true,opacity:.76,depthWrite:false,forceSinglePass:true})
 material('glass',null,{color:0x354456,metalness:.57,roughness:.18,envMapIntensity:1.15})
 material('pane',null,{color:0x647887,metalness:.49,roughness:.18,envMapIntensity:1.71,transparent:true,opacity:.32,depthWrite:false,forceSinglePass:true})
 material('window',null,{color:0x596b73,metalness:.32,roughness:.16,envMapIntensity:1.15,transparent:true,opacity:.44,depthWrite:false})
 material('timetable',canvas(240,390,c=>{
  c.fillStyle='#e8e7d8';c.fillRect(0,0,240,390)
  c.fillStyle='#1268a9';c.fillRect(0,0,240,46)
  c.font='bold 24px Arial';c.fillStyle='white';c.fillText('3   SÕIDUPLAAN',15,32)
  for(let j=0;j<21;j++){
   c.fillStyle=j%2?'#c6d2dd':'#efede1';c.fillRect(8,54+15*j,224,15)
   c.fillStyle='#193549';c.font='bold 10px Arial';c.fillText(String((j+5)%24).padStart(2,'0'),13,65+j*15)
   c.font='10px Arial';c.fillText(j<2||j>18?'08    28    48':'02    12    22    32    42    52',48,65+j*15)
  }
 }))
 material('keepRight',canvas(192,192,c=>{
  c.beginPath();c.arc(96,96,93,0,7);c.fillStyle='white';c.fill()
  c.beginPath();c.arc(96,96,86,0,7);c.fillStyle='#1464a0';c.fill()
  c.fillStyle='#fff';c.translate(96,96);c.rotate(-Math.PI*.25);c.fillRect(-13,-61,26,87)
  c.beginPath();c.moveTo(-45,6);c.lineTo(0,65);c.lineTo(45,6);c.fill()
 }),{alphaTest:.4})
 material('poster',canvas(384,640,c=>{
   const g=c.createLinearGradient(0,0,0,640)
   g.addColorStop(0,'#032848');g.addColorStop(.6,'#28798a');g.addColorStop(1,'#051528')
   c.fillStyle=g;c.fillRect(0,0,384,640)
   c.fillStyle='#f89959';c.beginPath();c.arc(185,329,143,0,7);c.fill()
   c.fillStyle='#112838';c.beginPath();c.moveTo(0,449)
   for(let i=0;i<27;i++){let x=15*i,y=363+rnd()*84;c.lineTo(x,y);c.lineTo(x+6,y-(i===11?183:27));c.lineTo(x+15,y)}
   c.lineTo(384,490);c.lineTo(0,490);c.fill()
   c.textAlign='center';c.fillStyle='#ffedc4';c.font='bold 78px Arial';c.fillText('TALLINN',192,99,345)
   c.font='27px Arial';c.fillText('V A N A L I N N',192,145)
   c.font='bold 41px Arial';c.fillText('AVASTA LINNA',192,576,333)
 }))
 material('leaves',canvas(512,512,c=>{
  for(let j=0;j<100;j++){
   let a=rnd()*6.283,r=Math.sqrt(rnd())*(152+43*Math.cos(a*5+.4*Math.sin(a*4))),x=256+Math.sin(a)*r,y=256+Math.cos(a)*r
   for(let i=0;i<59;i++){
    let f=rnd()*6.283,d=Math.sqrt(rnd())*56,xx=x+Math.sin(f)*d,yy=y+Math.cos(f)*d
    let v=Math.floor(120+94*rnd()+(256-yy)*.23+(y-yy)*.55)
    c.fillStyle='rgb('+v+','+v+','+v+')';c.beginPath();c.ellipse(xx,yy,rnd()*9+2,rnd()*4+1,f,0,6.29);c.fill()
   }
  }
 }),{alphaTest:.29,alphaToCoverage:true})
 material('halo',canvas(128,128,c=>{
   let g=c.createRadialGradient(64,64,0,64,64,64)
   for(let [u,a] of [[0,1],[.06,.85],[.18,.36],[.4,.12],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 }),{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 return sky
}
const cache=new Map()
function rgb(c){if(!cache.has(c))cache.set(c,new T.Color(c));return cache.get(c)}
const uv1=[0,0,1,1]
export class Batch{
 constructor(path=null,terrain=false){this.path=path;this.terrain=terrain;this.arr={}}
 quad(a,b,c,d,col,mat='plain',uv=uv1,light=1){
   const z=this.arr[mat]??={p:[],c:[],uv:[],idx:[]}
   const i=z.p.length/3,l=rgb(col)
   for(let pt of [a,b,c,d]){
     const [x,y,n]=this.path?xyz(pt[0],pt[1],pt[2],this.path):pt
     z.p.push(x,this.terrain?y+groundAt(x,n):y,-n)
     const f=light*(pt[3]??1)
     z.c.push(l.r*f,l.g*f,l.b*f)
   }
   z.uv.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);z.idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 face(x,y,s,w,h,col,mat='plain',uv=uv1){
  this.quad([x-w/2,y-h/2,s],[x+w/2,y-h/2,s],[x+w/2,y+h/2,s],[x-w/2,y+h/2,s],col,mat,uv)
 }
 side(x,y,s,w,h,col,mat='plain',uv=uv1){
  this.quad([x,y-h/2,s-w/2],[x,y-h/2,s+w/2],[x,y+h/2,s+w/2],[x,y+h/2,s-w/2],col,mat,uv)
 }
 floor(x,y,s,w,d,col,mat='plain',uv=uv1){
  this.quad([x-w/2,y,s-d/2],[x+w/2,y,s-d/2],[x+w/2,y,s+d/2],[x-w/2,y,s+d/2],col,mat,uv)
 }
 box(x,y,s,w,h,d,col,light=1){
  let a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,m=s-d/2,n=s+d/2
  let A=[a,l,m],B=[b,l,m],C=[b,u,m],D=[a,u,m],E=[a,l,n],F=[b,l,n],G=[b,u,n],H=[a,u,n]
  this.quad(A,B,C,D,col,'plain',uv1,.71*light)
  this.quad(F,E,H,G,col,'plain',uv1,.52*light)
  this.quad(A,E,H,D,col,'plain',uv1,.82*light)
  this.quad(B,F,G,C,col,'plain',uv1,.55*light)
  this.quad(D,C,G,H,col,'plain',uv1,1.16*light)
  this.quad(A,B,F,E,col,'plain',uv1,.31*light)
 }
 // A tapered beam in local (right, height, chainage) coordinates.
 beam(a,b,w,col,end=w,sides=4){
   let v=new T.Vector3(...a),u=new T.Vector3(...b),t=u.clone().sub(v).normalize()
   let e=new T.Vector3(Math.abs(t.y)>.8?1:0,Math.abs(t.y)>.8?0:1,0).cross(t).normalize()
   let f=e.clone().cross(t).normalize(),P,Q
   for(let i=0;i<=sides;i++){
    let phase=(i+.5)*Math.PI*2/sides,off=e.clone().multiplyScalar(Math.sin(phase)).addScaledVector(f,Math.cos(phase))
    let m=v.clone().addScaledVector(off,w*.65).toArray(),n=u.clone().addScaledVector(off,end*.65).toArray()
    if(i)this.quad(P,Q,n,m,col,'plain',uv1,.72+.36*off.y-.14*off.x)
    P=m;Q=n
   }
 }
 finish(){
   const group=new T.Group()
   for(let [key,z] of Object.entries(this.arr)){
     let geo=new T.BufferGeometry()
     geo.setIndex(z.idx)
     geo.setAttribute('position',new T.Float32BufferAttribute(z.p,3));geo.setAttribute('color',new T.Float32BufferAttribute(z.c,3));geo.setAttribute('uv',new T.Float32BufferAttribute(z.uv,2))
     if(lit.has(key))geo.computeVertexNormals()
     let obj=new T.Mesh(geo,mats[key])
     obj.receiveShadow=lit.has(key)
     obj.castShadow=['wall','plain','leaves','bark','stone'].includes(key)
     group.add(obj)
   }
   this.arr={};return group
 }
}
export function dispose(g){g.traverse(o=>o.geometry?.dispose());g.removeFromParent()}
