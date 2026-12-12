import {groundAt} from './terrain.js'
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
 const d=path===line?s:5727-s
 const t=Math.max(0,Math.min(1,(d-1175)/175,(1603-d)/175))
 return 7.2*t*t*(3-2*t)
}
export function xyz(x,y,s,path=line){
 const [e,n]=point(s,path),r=yaw(s,path)
 const E=e+x*Math.cos(r),N=n+x*Math.sin(r)
 return [E,y+elevation(s,path)+groundAt(E,N),N]
}
export function v3(x,y,s,path=line){
 const [e,h,n]=xyz(x,y,s,path)
 return new T.Vector3(e,h,-n)
}
export function position(obj,x,y,s,path=line){
 obj.position.copy(v3(x,y,s,path));obj.rotation.y=yaw(s,path)
}
export const mats={}
const lit=new Set(['wall','plain','concrete','ballast','road','leaves','grass','stone'])
function material(name,map,params={}){
 const Mat=lit.has(name)?T.MeshLambertMaterial:T.MeshBasicMaterial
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
 const [facades,sky]=await Promise.all(['walls.webp','sky.webp'].map(f=>loader.loadAsync(f)))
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
  }))
 }
 sign('number','516','#fff8ed','#263944',256,94,80)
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
 function ground(name,col,grain,count){
   material(name,canvas(512,512,c=>{
    c.fillStyle=col;c.fillRect(0,0,512,512)
    for(let j=0;j<count;j++){
     c.fillStyle=rnd()>.48?'#10172827':'#f3dfae24'
     c.fillRect(rnd()*512,rnd()*512,1+grain*rnd(),1+grain*rnd())
    }
   }))
 }
 ground('road','#565962',2,62000)
 ground('grass','#7b9353',4,39000)
 ground('stone','#c7b69b',4,45800)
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
 material('concrete',canvas(512,512,c=>{
   c.fillStyle='#afa9b5';c.fillRect(0,0,512,512)
   for(let j=0;j<52000;j++){
    c.fillStyle=rnd()<.4?'#453d5014':'#eee7ea17';c.fillRect(rnd()*512,rnd()*512,1+rnd()*2,1+rnd()*3)
   }
   for(let i=0;i<512;i+=128){c.fillStyle='#4d4a55';c.fillRect(i,0,2,512);c.fillRect(0,i,512,2);c.fillStyle='#e3d5ce';c.fillRect(i+2,0,1,512)}
 }))
 material('glass',canvas(256,256,c=>{
   const gr=c.createLinearGradient(0,0,64,256)
   for(let [p,v] of [[0,'#29374b'],[.27,'#587090'],[.5,'#967783'],[.63,'#273048'],[1,'#111e2d']])gr.addColorStop(p,v)
   c.fillStyle=gr;c.fillRect(0,0,256,256)
   for(let i=0;i<40;i++){
    const x=rnd()*256,y=70+rnd()*150
    c.fillStyle='#121a3260';c.fillRect(x,y,rnd()*40,256-y)
    c.fillStyle='#ffd88c70';c.fillRect(x+1,y+3,4,2)
   }
   c.fillStyle='#b6d4ff14';c.rotate(.3);c.fillRect(100,-100,15,400);c.fillRect(125,-100,6,400)
 }))
 material('window',mats.glass.map,{transparent:true,opacity:.56,depthWrite:false})
 material('leaves',canvas(512,512,c=>{
  for(let j=0;j<100;j++){
   let a=rnd()*6.283,r=Math.sqrt(rnd())*200,x=256+Math.sin(a)*r,y=256+Math.cos(a)*r
   for(let i=0;i<190;i++){
    let f=rnd()*6.283,d=Math.sqrt(rnd())*58,xx=x+Math.sin(f)*d,yy=y+Math.cos(f)*d
    let v=Math.floor(110+70*rnd()+(256-yy)*.23+(y-yy)*.55)
    c.fillStyle='rgb('+v+','+v+','+v+')';c.beginPath();c.ellipse(xx,yy,rnd()*11+3,rnd()*5+1,f,0,6.29);c.fill()
   }
  }
 }),{alphaTest:.38})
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
     obj.castShadow=['wall','plain','leaves','stone'].includes(key)
     group.add(obj)
   }
   this.arr={};return group
 }
}
export function dispose(g){g.traverse(o=>o.geometry?.dispose());g.removeFromParent()}
