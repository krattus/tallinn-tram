import * as T from 'three'
import {driver,choices} from './driver.js'
import {modes,skies} from './shift.js'
const $=id=>document.getElementById(id)
export function read(k,d){try{return JSON.parse(localStorage.getItem('t3-'+k))??d}catch{return d}}
export function put(k,v){try{localStorage.setItem('t3-'+k,JSON.stringify(v))}catch{}}
export const c=read('career',{driver:{},name:'Captain Kiluvõileib',mode:0,model:0,sky:0,night:false,ghost:true,rep:0,runs:0,medals:[]})
export const day=()=>Number(new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Tallinn'}).replaceAll('-',''))
export const board=()=>c.mode===7?'7-'+day():String(c.mode)
const medals=['Public Enemy No. 1','Grandma’s Favourite','Technically Still on the Rails','Shopping Apocalypse','All Aboard','Street Diplomat','Master of Ice']
const options=(a,n)=>a.map((s,i)=>'<option value="'+i+'" '+(i===n?'selected':'')+'>'+s+'</option>').join('')
let renderer,actor,scene,cam
function portrait(){
 if(!renderer){
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  renderer.setSize(480,480,false)
  scene=new T.Scene();cam=new T.OrthographicCamera(-.55,.55,.55,-.55,.01,8);cam.position.set(0,.04,3)
  const key=new T.DirectionalLight(0xffeedc,2.2);key.position.set(-3,5,5)
  const rim=new T.DirectionalLight(0xffaa55,3);rim.position.set(3,3,-2)
  scene.add(key,rim,new T.HemisphereLight(0xffffff,0xd8ddee,1.7))
 }
 if(actor){scene.remove(actor);actor.children[0].geometry.dispose();actor.children[0].material.dispose()}
 actor=driver(c.driver);actor.rotation.y=-.22;scene.add(actor);renderer.render(scene,cam)
 $('face').src=renderer.domElement.toDataURL()
}
function save(){put('career',c);$('modeName').textContent=modes[c.mode][0]}
export function career(g){
 const r=g.incidents
 const got=[r.reds>=3,g.clean>=5&&!g.bags,g.maxDrift>100&&!r.derailed,g.bags>=3,!g.origin&&!r.denied&&!r.skipped,g.wins>=3,g.mode===4&&g.clean>=4]
 g.medals=medals.filter((a,i)=>got[i]&&!c.medals.includes(a))
 c.medals.push(...g.medals);c.runs++
 g.rep=Math.max(-100,Math.round(g.score/10)+20*g.wins-25*r.derailed)
 c.rep=Math.max(0,c.rep+g.rep);c.unlocked=Math.max(c.unlocked||0,c.rep);save()
}
export function depot(show,close,start){
 function tailor(){
 show('Driver’s locker','<div class="locker"><div><div id="portrait"></div><button class="glass" id="shuffle">Surprise me</button></div><div class="kit"><label class="wide">Driver name<input maxlength="20" id="alias"></label>'+
 Object.entries(choices).map(([k,list])=>'<label>'+k+'<select id="kit'+k+'">'+options(list,c.driver[k]||0)+'</select></label>').join('')+'</div></div><button class="primary" id="wear">Done</button>',close,()=>{
 const el=$('portrait');el.append(renderer.domElement)
 $('alias').value=c.name
 $('alias').oninput=e=>{c.name=e.target.value.replace(/[^\p{L}0-9 ._-]/gu,'').trim()||'Driver';save()}
 for(const k in choices)$('kit'+k).onchange=e=>{c.driver[k]=Number(e.target.value);portrait();save()}
 $('shuffle').onclick=()=>{for(const k in choices){$('kit'+k).selectedIndex=c.driver[k]=Math.floor(Math.random()*choices[k].length)}portrait();save()}
 el.onpointermove=e=>{actor.rotation.y=(e.clientX-el.getBoundingClientRect().left)/el.clientWidth*2.6-1.3;renderer.render(scene,cam)}
 $('wear').onclick=close
 })
 }
 function select(){
 const rep=c.unlocked||0
 show('Choose your shift','<div class="modes">'+modes.map(([s],i)=>'<button data-mode="'+i+'"><small>0'+(i+1)+'</small>'+s+'</button>').join('')+'</div><p id="brief"></p><div class="kit"><label>Weather<select id="sky">'+options(skies,c.sky)+'</select></label><label>Time<select id="night">'+options(['Day','Night'],+c.night)+'</select></label><label class="wide">Tram style<select id="style">'+options(['CAF · City red','Baltic heritage · 200 rep','Retro express · 750 rep'],c.model)+'</select></label></div><label class="toggle">Race personal best<input id="ghost" type="checkbox" '+(c.ghost?'checked':'')+'></label><div class="pair"><button class="glass" id="rank">Career & scores</button><button class="primary" id="go">Start shift</button></div>',close,()=>{
 function pick(i){
 c.mode=i;save()
 document.querySelectorAll('[data-mode]').forEach(o=>o.classList.toggle('picked',Number(o.dataset.mode)===i))
 $('brief').textContent=modes[i][1]
 $('sky').disabled=i===4||i===7;$('night').disabled=[2,5,7].includes(i)
 $('sky').value=i===4?3:i===7?0:c.sky;$('night').value=[2,5].includes(i)?1:i===7?day()%2:+c.night
 }
 document.querySelectorAll('[data-mode]').forEach(o=>o.onclick=()=>pick(Number(o.dataset.mode)));pick(c.mode)
 for(const [i,n] of [0,200,750].entries())$('style').options[i].disabled=rep<n
 $('style').onchange=e=>{c.model=+e.target.value;save()}
 $('sky').onchange=e=>{c.sky=+e.target.value;save()}
 for(const k of ['night','ghost'])$(k).onchange=e=>{c[k]=k==='night'?!!+e.target.value:e.target.checked;save()}
 $('go').onclick=start;$('rank').onclick=rank
 })
 }
 function rank(){
 show('Driver record','<p class="accent" id="identity"></p><p>'+c.rep+' reputation · '+c.runs+' completed shifts · Level '+(1+Math.floor(c.rep/250))+'</p><div class="trophies">'+medals.map(m=>'<span class="'+(c.medals.includes(m)?'earned':'')+'">'+(c.medals.includes(m)?'★ ':'☆ ')+m+'</span>').join('')+'</div><p>Heritage liveries unlock at 200 and 750 reputation.</p><h3>'+modes[c.mode][0]+' · Top 20</h3><div id="standings">Checking scores…</div><button id="choose" class="primary">Choose shift</button>',close,()=>{
 $('identity').textContent=c.name
 $('choose').onclick=select
 scores(board()).then(rows=>{if(!$('standings'))return
 $('standings').textContent=rows.length?'':'No scores yet. Finish the full route without conductor mode to enter.'
 rows.forEach((r,i)=>{const el=document.createElement('p');el.textContent=(i+1)+'.  '+r.name+'  ·  '+r.score+' pts  ·  '+r.seconds+' s';$('standings').append(el)})}).catch(()=>{if($('standings'))$('standings').textContent='Online scores unavailable. Your career is saved on this device.'})
 })
 }
 $('tailor').onclick=tailor;$('chooseMode').onclick=select;$('career').onclick=rank;save()
 try{portrait()}catch(e){console.warn(e)}
}
export async function scores(b,data){
 const res=await fetch('/api/scores?board='+b,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 if(!res.ok)throw Error('Scores offline')
 return res.json()
}
