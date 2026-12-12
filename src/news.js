import {c,career,scores,put,read,board} from './depot.js'
import {modes} from './shift.js'
const $=id=>document.getElementById(id)
let history=[],best=[],peak,shot,last,trace,key,ghost
export function reset(g){
 history=[];best=[];peak=-1;last=-10;shot=null;trace=[]
 g.board=board();key=g.board+'-'+g.origin;ghost=c.ghost?read(key,null):null
 g.id=crypto.randomUUID()
}
export function record(g,canvas){
 const t=g.time-g.startTime
 if(t>=trace.length)trace[Math.floor(t)]=Math.round(g.s*10)
 if(ghost){
  let i=Math.floor(t),a=ghost.trace[i],b=ghost.trace[i+1]??a
  g.ghost=a!=null?(a+(b-a)*(t-i))/10:null
 }
 if(t-last<.06)return
 last=t
 const snap=Object.assign(Object.create(Object.getPrototypeOf(g)),g,{event:g.event&&{...g.event},exchange:{...g.exchange},walkers:[...g.walkers]})
 history.push(snap);if(history.length>110)history.shift()
 const rank=g.crash?500-Math.abs(g.time-g.crash.time-1)*100:g.time-g.spill<1?150+g.time-g.spill:g.risk*90+Math.abs(g.force)*5+g.v+Math.min(t/100,1)
 if(rank>peak+.8||!shot){
  peak=rank;best=history.slice()
  if(!shot)shot=document.createElement('canvas')
  shot.width=1000;shot.height=470
  const w=canvas.width,h=canvas.height,k=Math.min(w/1000,h/470)
  shot.getContext('2d').drawImage(canvas,(w-k*1000)/2,(h-k*470)/2,k*1000,k*470,0,0,1000,470)
 }
}
export function replay(world,done,recent=false){
 const list=recent?history:best
 if(!list.length)return done()
 const label=$('replay')
 label.hidden=false;$('game').hidden=true
 const begin=performance.now()
 let stopped=false
 label.onclick=()=>stopped=true
 function step(now){
 let f=(now-begin)*.00072+list[0].time
 if(stopped||f>list.at(-1).time+.6){label.hidden=true;$('game').hidden=false;done();return}
 let i=list.findLastIndex(x=>x.time<=f),a=list[Math.max(0,i)],b=list[i+1]
 const view=Object.create(a)
 if(b){const u=(f-a.time)/(b.time-a.time);view.time=f;view.s=a.s+(b.s-a.s)*u}
 world(view,view.time-view.spill<1.6&&!view.crash?4:6)
 requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
}
export function report(g,grade){
 const r=g.incidents
 if(!g.report){
  career(g)
  if(g.score>(read(key,null)?.score??-Infinity))put(key,{score:g.score,trace})
  const page=document.createElement('canvas');page.width=1100;page.height=1120
  const x=page.getContext('2d')
  x.fillStyle='#f9f1d9';x.fillRect(0,0,1100,1120)
  function line(s,y,n,font='Georgia',col='#202729'){x.fillStyle=col;x.font='bold '+n+'px '+font;x.fillText(s,50,y,1000)}
  line('TALLINNA TRAMMILEHT',100,83)
  x.fillRect(50,124,1000,5)
  line('T3    /    '+modes[g.mode][0].toUpperCase()+'     •     '+new Date().toLocaleDateString('et-EE')+'     •     EVENING EDITION',169,26,'Inter','#ab3824')
  line(r.derailed?'Tram takes shortcut through Tallinn':g.bags?'Groceries reach Kadriorg first':r.reds?'Driver insists red is “a warm green”':r.denied?'Local commuters discover walking':grade==='S'?'Granny finds nothing to complain about':'Driver survives the T3 shift',251,59)
  if(shot)x.drawImage(shot,50,288)
  x.fillStyle='#f3c65b';x.beginPath();x.arc(947,756,88,0,7);x.fill();if($('face').naturalWidth)x.drawImage($('face'),868,678,158,158)
  line(c.name+'   /   Grade '+grade+'   /   '+g.score+' pts',827,40)
  line(g.total+' riders   •   '+g.bags+' grocery spills   •   '+r.reds+' red lights   •   '+r.derailed+' derailments',901,30,'Inter')
  line(r.denied+' left behind   •   '+g.wins+' safe passages   •   '+Math.round(g.time-g.startTime)+' seconds',961,30,'Inter')
  x.fillRect(50,1002,1000,3)
  line('TALLINN TRAM    /    www.krattus.com',1067,32,'Inter')
  g.report=page
 }
 return '<div id="paper"></div><p class="accent">'+(g.rep>=0?'+':'')+g.rep+' rep · '+c.rep+' total'+(g.medals.length?' · ★ '+g.medals.join(' · '):'')+'</p><div class="pair"><button class="glass" id="watch">Replay</button><button class="glass" id="download">Save PNG</button><button class="glass" id="share">Share</button></div>'+(!g.origin&&!g.usedAuto?'<button id="post" class="primary">Post name & score publicly</button>':'<p>Online ranking requires a full manual shift from Tondi.</p>')
}
export function bindReport(g,watch){
 $('paper').append(g.report);$('watch').onclick=watch
 $('download').onclick=()=>{const a=document.createElement('a');a.download='Tallinna-Trammileht.png';a.href=g.report.toDataURL();a.click()}
 $('share').onclick=async()=>{
 const url='https://tallinn-tram-t3.dependablewatermelon8.chatgpt.site/',text='I scored '+g.score+' on Tallinn Tram. Can you beat me?'
 try{
 const files=[new File([await new Promise(r=>g.report.toBlob(r))],'T3.png',{type:'image/png'})]
 if(navigator.share)await navigator.share(navigator.canShare?.({files})?{files,text,url}:{text,url})
 else {await navigator.clipboard.writeText(text+' '+url);$('share').textContent='Link copied'}
 }catch(e){if(e.name!=='AbortError')$('download').click()}
 }
 const post=$('post')
 if(post){
 if(g.posted){post.disabled=true;post.textContent='Score posted'}
 post.onclick=async()=>{post.disabled=true
 try{await scores(g.board,{id:g.id,score:g.score,name:c.name,seconds:Math.round(g.time-g.startTime)});post.textContent='Score posted';g.posted=true}
 catch{post.disabled=false;post.textContent='Couldn’t post · Retry'}}
 }
}

