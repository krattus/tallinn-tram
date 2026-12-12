import {c,depot,day} from './depot.js'
import {award,departed,setup,update,skies,modes} from './shift.js'
import {reset,record,replay,report,bindReport} from './news.js'
let playing=false
function speak(line,en=false){
 if(audio.mute||audio.speech==='off'||!window.speechSynthesis)return
 const v=new SpeechSynthesisUtterance(line)
 v.lang=en?'en-GB':'et-EE'
 if(!en&&!speechSynthesis.getVoices().some(o=>o.lang.startsWith('et')))return
 v.pitch=.86+Math.random()*.4;speechSynthesis.speak(v)
}
function watch(done,recent=false){
 playing=true;close();release();audio.set(false)
 replay(world,()=>{playing=false;last=performance.now();world(g,cam);audio.set(running);done()},recent)
}
import {chart,heightProfile} from './map.js'
import {Service,route,secrets,clamp,clock} from './service.js'
import {automaticNotch,effort,fullBrake,fullPower,masterController,notchName} from './controller.js'
import {speedometer} from './dial.js'
import {AudioCab} from './sound.js'
import {createWorld,cameras} from './world.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id),modal=$('modal')
document.querySelectorAll('[data-icon]').forEach(o=>o.innerHTML=icon(o.dataset.icon))
let origin=0
function setOrigin(i){
 origin=i
 $('origin').textContent=route[i].name
 $('length').textContent=((route.at(-1).s-route[i].s)/1000).toFixed(1)+' km'
}
setOrigin(0)
const audio=new AudioCab()
const controller=masterController($('master'),neutral=>{
 audio.detent(neutral)
 if(auto){
  auto=false
  g.assist=assist
  message('Manual control',1.5)
 }
})
const dial=speedometer(document.querySelector('.dial'))
let g,world,running=false,last=0,cam=0,defaultCam=0,pan=0,tilt=0,drag=null,assist=true,auto=false,autoDefault=false,album=[],best=0,loading=false,stayInCab=false,challenges=false
try{
 let save=JSON.parse(localStorage.getItem('tallinn-tram-v1')||'{}')
 challenges=save.challenges??false;stayInCab=save.stayInCab??false;album=save.album||[];best=save.best||0
 auto=autoDefault=save.auto??false;assist=save.assist??true;audio.mute=save.mute??false;audio.speech=['off','et','en','both'].includes(save.speech)?save.speech:save.speech===false?'off':'et'
}catch{}
function save(){
 try{localStorage.setItem('tallinn-tram-v1',JSON.stringify({album,best,stayInCab,challenges,auto:autoDefault,assist,mute:audio.mute,speech:audio.speech}))}catch{}
 $('stampTotal').textContent=album.length+' / 4'
 $('sound').innerHTML=icon(audio.mute?'mute':'sound')
 $('sound').setAttribute('aria-label',$('sound').title=audio.mute?'Enable sound (M)':'Mute sound (M)')
}
save()
function silent(){audio.mute=!audio.mute;audio.set(!modal.open);save();if(!audio.mute){audio.start();audio.tone(800,.35,.12)}}
$('sound').onclick=silent
function full(){
 if(document.fullscreenElement)document.exitFullscreen?.()
 else document.documentElement.requestFullscreen?.().catch(()=>{})
}
$('expand').onclick=full
if(!document.fullscreenEnabled)$('expand').hidden=true
document.onfullscreenchange=()=>{$('expand').innerHTML=icon(document.fullscreenElement?'shrink':'expand')}
let until=-1,realUntil=0,captionEnd=-1
const desk=$('monitor'),log=$('ledger')
function signed(n){return (n<0?'−':'+')+Math.abs(n).toLocaleString()}
function scoreChange({delta,reason}){
 const row=document.createElement('div')
 row.className=delta<0?'loss':'gain'
 row.textContent=signed(delta)+'  ·  '+reason
 row.expires=g.time+3.4
 log.prepend(row)
 if(log.childElementCount>3)log.lastChild.remove()
}
function passenger({kind,i,text}){
 if(i<({door:5,bend:0,speed:5,red:2,wind:2,crash:2,saved:2})[kind])audio.heckle(kind,i)
 else speak(text[audio.speech==='en'?1:0],audio.speech==='en')
 const en=audio.speech==='en'
 const bubble=$('heckle')
 bubble.querySelector('strong').textContent='“'+text[en?1:0]+'”'
 bubble.querySelector('small').textContent=en?'':text[1]
 bubble.hidden=false;captionEnd=g.time+3.15
 if(kind==='door'&&!stayInCab)camera(3,false)
}

function message(t,d=2.5){$('notice').textContent=t;until=g.time+d;realUntil=performance.now()+d*1000}
function camera(mode,notify=true){
 cam=mode;pan=tilt=0;$('cab').hidden=mode!==0
 if(notify)message(cameras[mode]+' view',1.4)
}
function cycle(){
 let m=(cam+1)%6;if(m===3&&g.phase==='driving')m=4
 if(m!==3)defaultCam=m
 camera(m)
}
$('view').onclick=cycle
function onEvent(type,k){
 switch(type){
 case 'legDone':award(g,k);break
 case 'refusing':message('I live here now! · Boarding held for 3 s',3);speak('Ma ei lähe välja!');break
 case 'points':scoreChange(k);break
 case 'passenger':passenger(k);break
 case 'derail':g.rough=true;g.drift=0;controller.sync(false);camera(2,false);audio.impact();break
 case 'recovered':camera(defaultCam,false);message('Back on the rails · Try the brakes this time');break
 case 'clear':if(g.phase==='driving'&&cam===3)camera(defaultCam,false);break
 case 'opening':
   if(g.phase==='opening'&&!stayInCab)camera(3,false)
   audio.open(false);audio.prime(g.i+1);break
 case 'boarding':audio.chime(g.i);break
 case 'closing':audio.open(true);break
 case 'depart':departed(g);
   if(!g.angry)camera(defaultCam,false)
   break
 case 'horn':if(g.event?.warn)g.event.bell=true;audio.horn();break
 case 'approach':if(captionEnd<g.time)audio.speak(g);break
 case 'task':message(k.name+(k.won?' · +100 pts':' · Challenge missed'),3.4);if(k.won)audio.chime();break
 case 'stamp':
  if(!album.includes(k.name)){album.push(k.name);save()}
  message('Stamp earned  ·  '+k.name+'  +100',4);audio.chime(1);break
 case 'missed':audio.tone(220,.8,.21);break
 case 'stopped':controller.sync(false);audio.tone(110,.4,.19);if(!stayInCab)camera(3,false);break
 case 'finish':finish();break
 }
}
function release(){controller.release();drag=null;pan=tilt=0}
function modalScreen(title,html,back,init){
 release();audio.set(false)
 modal.innerHTML=(back?'<button class="close" aria-label="Close">'+icon('close')+'</button>':'')+'<h2>'+title+'</h2>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 modal.oncancel=e=>{e.preventDefault();if(back)back()}
 if(back)modal.querySelector('.close').onclick=back
 init?.()
}
function close(){audio.stopSpeech();modal.close();last=performance.now();audio.set(running)}
const languages={et:'Eesti',en:'English',both:'Eesti + English',off:'Off'}
function settings(){
 return '<div class="toggle voice"><label for="speech">Stop announcements</label><select id="speech">'+
 Object.entries(languages).map(([v,label])=>'<option value="'+v+'" '+(audio.speech===v?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
 '<button class="demo" id="sample">'+icon('play')+'<span>Preview · Kosmos</span></button>'+
 '<label class="toggle">Automatic platform braking<input type="checkbox" id="assist" '+(assist?'checked':'')+'></label>'+
 '<label class="toggle">Stay in the cab at stops<input type="checkbox" id="cabLock" '+(stayInCab?'checked':'')+'></label>'+
 '<label class="toggle">Driver challenges · 100 pts each<input type="checkbox" id="challenges" '+(challenges?'checked':'')+'></label>'+
 '<label class="toggle">Conductor mode · automatic driving<input type="checkbox" id="auto" '+(auto?'checked':'')+'></label>'
}
function connect(){
 if(running&&g.mode===7)for(let id of ['auto','assist','challenges'])$(id).disabled=true
 $('challenges').onchange=()=>{
   challenges=$('challenges').checked
   if(g){g.challenges=challenges;if(!challenges)g.task=null}
   save()
 }
 $('auto').onchange=()=>{auto=autoDefault=$('auto').checked;if(auto&&running)g.usedAuto=true;if(g)g.assist=assist||auto;controller.sync(false);save()}
 $('assist').onchange=()=>{assist=$('assist').checked;if(g)g.assist=assist||auto;save()}
 $('cabLock').onchange=()=>{
   stayInCab=$('cabLock').checked
   if(stayInCab&&running){defaultCam=0;camera(0,false)}
   save()
 }
 function sampleState(){
  $('sample').disabled=audio.mute||audio.speech==='off'
  $('sample').querySelector('span').textContent=audio.mute?'Sound muted':audio.speech==='off'?'Announcements off':'Preview · Kosmos'
 }
 sampleState()
 $('speech').onchange=()=>{audio.stopSpeech();audio.speech=$('speech').value;sampleState();save()}
 $('sample').onclick=()=>{audio.start();audio.set(false);audio.speak({i:4},true)}
}
$('settings').onclick=()=>modalScreen('Drive settings',settings()+'<button class="primary" id="apply">Done</button>',close,()=>{connect();$('apply').onclick=close})
function help(){
 const back=running?pause:close
 modalScreen('How to play','<p>Drive tram T3 from Tondi through central Tallinn to Kadriorg. The track follows the mapped route. Running times and speed limits are tuned for the game. Each stop is worth 500 points. Keep to the speed limit, arrive within three seconds and close the doors just before departure.</p>'+
 '<p>Press C for passenger and driver views. V toggles the wipers. J replays the last few seconds. Slow below 18 km/h and ring H at an obstruction, or stop and wait. Snow and wet leaves increase braking distance.</p><p>Pull the handle down for power (P1–P5) or push it up for braking (B1–B8). Drag the grip or tap a mark. The lever stays in place. Select N to coast.</p>'+
 '<div class="notes"><div>Step toward power <kbd>W / ↑</kbd></div><div>Step toward braking <kbd>S / ↓</kbd></div><div>Coast in neutral <kbd>N</kbd></div><div>Full brake <kbd>B</kbd></div><div>Open or close doors <kbd>Space</kbd></div><div>Bell · collect a nearby stamp <kbd>H</kbd></div><div>Camera · drag the scene to look around <kbd>C</kbd></div><div>Route map <kbd>R</kbd></div><div>Pause and timetable <kbd>Esc</kbd></div></div>'+
 '<p>Hold a key to move through several notches. Automatic platform braking takes over when you reach the braking distance. Switch it off to stop manually within 5 m of the marker. Press B or tap B8 at the brake cue. P5 at more than 24 km/h above the limit overrides the assist. Blast past a stop and lose 200 points. Use X to recover from a low-speed overrun or a derailment.</p><p>Run a red light and lose 150 points. Wait within 10 m and go on green for +50. Speeding costs 10–25 every two seconds. Take a tight bend too fast and you can slide off the rails for −500.</p><p>Open and close the doors anytime. Drive with them open for −40 every four seconds. Leave people stranded for −10 each. Catch the very last runner in the final second for a cheeky +75, or reopen before the doors shut and finish boarding for +50. Passengers may swear.</p>'+
 '<p>Conductor mode drives between stops while you handle the doors. Move the lever to drive manually for the rest of this shift. Use the green and white buttons for the doors. Space reverses them even mid-slide. Press the red mushroom for full braking.</p><p>Challenge mode adds one optional task per leg. Watch the amber prompt after departure. Each success earns 100 points. Switch on before leaving a stop. Conductor mode handles the throttle for you, so switch it off for challenges.</p>'+settings()+
 '<button class="primary" id="ok">Got it</button>',back,()=>{connect();$('ok').onclick=back})
}
$('help').onclick=help
function stamps(){
 const back=running?pause:close
 modalScreen('Stamp book','<p>Ring the bell near each hidden landmark to collect its stamp and score 100 bonus points. Watch for a clue along the tracks.</p><div class="collection">'+secrets.map((k,i)=>{
  let found=album.includes(k.name)
  return '<div class="stamp '+(found?'won':'')+'"><span>'+(found?k.symbol:'?')+'</span>'+(found?k.name:'After '+route[k.after].name)+'</div>'
 }).join('')+'</div><p>Collected '+album.length+' of 4 · Best shift '+best.toLocaleString()+' pts</p>',back)
}
$('album').onclick=stamps
function mapScreen(){
 const i=running?g.i:origin
 const stopList=route.map(({name,s,arr},j)=>'<button data-stop="'+j+'" '+(running||j===route.length-1?'disabled ':'')+'class="'+(j===i?'active':'')+'"><span>'+String(j+1).padStart(2,'0')+'</span>'+name+'<span>'+(running?clock(arr):(s/1000).toFixed(2)+' km')+'</span></button>').join('')
 modalScreen('T3 · Tondi to Kadriorg','<div class="routeView"><div class="mapView">'+chart(running?g.s:route[i].s,i)+heightProfile(running?g.s:route[i].s)+
 '<p>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> via Geofabrik · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a><br>Download the <a download href="tracks.json">tracks</a>, <a download href="map.json">map</a>, <a download href="streets.json">street data</a>, <a download href="street/locations.json">shops and paths</a> and <a download href="street/lanes.json">lanes</a>.<br>3D buildings · Tallinna Strateegiakeskus 2025<br>City model and elevation · Maa- ja Ruumiamet 2026 · <a href="credits.txt" target="_blank" rel="noopener">Full credits</a></p></div>'+
 '<div id="stopList"><p>'+(running?'Your tram is marked in red.':'Choose a starting stop for your shift.')+'</p>'+stopList+
 '<button class="primary" id="closeMap">'+(running?'Resume':'Done')+'</button></div></div>',close,()=>{
  $('closeMap').onclick=close
  for(const btn of modal.querySelectorAll('[data-stop]:enabled'))btn.onclick=()=>{setOrigin(+btn.dataset.stop);close()}
 })
}
$('timetable').onclick=$('stopInfo').onclick=mapScreen
function pause(){
 if(!running)return
 modalScreen('Shift paused','<p class="accent">'+modes[g.mode][0]+' · '+skies[g.sky]+'</p><p>'+modes[g.mode][1]+'</p><div class="pair"><button class="glass" id="watchNow">Replay</button><button class="glass" id="ride">Passenger view</button></div>'+'<div class="pair topActions"><button id="quit" class="glass">End shift</button><button id="resume" class="primary">Resume</button></div><div class="notes times">'+route.map((st,i)=>i<g.origin?'':'<div class="'+(i===g.i?'accent':'')+'"><b>'+st.name+'</b><span>'+(i===g.origin?'Origin':clock(st.arr))+' &nbsp; / &nbsp; '+(i===route.length-1?'End of line':clock(st.dep))+'</span></div>').join('')+'</div>'+
 (g.task?'<p class="accent">'+g.task.prompt()+'</p>':'')+
 '<p>Arrival / departure &nbsp; · &nbsp; '+g.score+' pts &nbsp; · &nbsp; '+g.total+' boarded</p>'+settings()+
 '<div class="pair"><button id="instructions" class="glass">How to play</button><button id="book" class="glass">Stamp book</button></div>',close,()=>{
  connect();$('watchNow').onclick=()=>watch(pause,true);$('ride').onclick=()=>{defaultCam=4;camera(4);close()};$('resume').onclick=close;$('instructions').onclick=help;$('book').onclick=stamps
  $('quit').onclick=()=>modalScreen('End shift?','<p>This run will end. Earned stamps stay in your book.</p><div class="pair"><button class="glass" id="quitYes">Main menu</button><button class="primary" id="quitNo">Keep playing</button></div>',pause,()=>{$('quitYes').onclick=menu;$('quitNo').onclick=close})
 })
}
$('pause').onclick=pause
function menu(){
 running=false;auto=autoDefault;close();audio.set(false);$('game').hidden=true;$('menu').hidden=false
 $('pause').hidden=$('view').hidden=true
}
function finish(){
 running=false
 best=Math.max(best,g.score);save()
 const ratio=(g.score-g.taskResults.filter(r=>r.won).length*100)/(500*g.results.length)
 const grade=ratio>=.98?'S':ratio>=.87?'A':ratio>=.72?'B':'C'
 modalScreen('Shift complete',report(g,grade)+'<p class="accent">Grade '+grade+' &nbsp; · &nbsp; '+g.score.toLocaleString()+' pts &nbsp; · &nbsp; Best '+best.toLocaleString()+'</p><p>You carried '+g.total+' passengers across '+g.results.length+' stops and collected '+g.collected.length+' of 4 stamps.</p>'+
 (g.taskResults.length?'<p class="accent">Challenges · '+g.taskResults.filter(r=>r.won).length+' / '+g.taskResults.length+' · +'+g.taskResults.filter(r=>r.won).length*100+' pts</p>':'')+
 '<p>Red lights '+g.incidents.reds+' · Derailments '+g.incidents.derailed+' · Left behind '+g.incidents.denied+' · Skipped stops '+g.incidents.skipped+'</p><p>Bonuses and penalties &nbsp; '+signed(g.extra)+' pts</p>'+
 g.results.map((a,i)=>'<div class="record"><b>'+route[i+g.origin].name+'</b><span>'+(a.skipped?'Skipped':i===0?'Origin':timing(a.arr)+' · '+(a.corrected?'Reset':Math.abs(a.error).toFixed(1)+' m'))+'</span><strong>+'+a.score+'</strong></div>').join('')+'<div class="pair"><button id="home" class="glass">Main menu</button><button id="retry" class="primary">New shift</button></div>',null,()=>{bindReport(g,()=>watch(finish));$('home').onclick=menu;$('retry').onclick=start})
}
async function start(){
 if(loading)return
 loading=true;close();audio.start();audio.set(true);$('loading').hidden=false
 try{
  if(c.mode===7)setOrigin(0)
  if(!world)world=await createWorld($('world'))
  await world.ready(route[origin].s)
  auto=c.mode===7?false:autoDefault
  g=new Service(onEvent,c.mode!==7&&(assist||auto),origin,c.mode!==7&&challenges)
  setup(g,c,c.mode===7?day():Math.floor(Math.random()*2**32));g.usedAuto=auto;reset(g)
  audio.last=-99;release();camera(stayInCab?0:3,false);defaultCam=0;until=-1
  $('notice').textContent='';$('bonus').textContent=''
  captionEnd=-1;log.replaceChildren();controller.sync(false)
  world(g,cam);hud();$('menu').hidden=true;$('game').hidden=false;$('view').hidden=false;$('pause').hidden=false
  last=performance.now();running=true;audio.tone(740,.54,.11)
 }catch(e){
  console.error(e);running=false
  modalScreen('Unable to start','<p>The 3D scene could not load. Check that WebGL 2 is available and reload the game.</p><p id="error"></p>',menu,()=>{$('error').textContent=e.message})
 }finally{loading=false;$('loading').hidden=true}
}
$('start').onclick=start
function timing(t){let s=Math.round(Math.abs(t));return s<=3?'On time':s+'s '+(t>0?'late':'early')}
function html(o,t){if(o._html!==t){o.innerHTML=t;o._html=t}}
function write(id,t){let o=$(id);if(o.textContent!==String(t))o.textContent=t}
function hud(){
 let st=g.station,isDriving=g.phase==='driving',last=g.i===route.length-1,km=g.v*3.6,d=g.left
 const red=km>g.limit+1
 write('climate',skies[g.sky]+([2,5].includes(g.sky)?' · V '+(g.wiper?'on':'off'):'')+(g.ghost!=null?' · PB '+Math.round(g.ghost-g.s)+' m':''))
 write('badge','T3')
 write('next',g.crash?'Derailed':isDriving?'Next stop  ·  '+(g.i+1)+' / '+route.length:g.phase==='missed'?'Overrun':'At stop')
 const street=g.s<246?'Tondi':g.s<3592?'Pärnu mnt':g.s<3640?'Viru väljak':g.s<4865?'Narva mnt':'A. Weizenbergi'
 html($('stationName'),st.name+(isDriving?'<small>'+street+'</small>':''))
 html($('schedule'),isDriving||g.crash?'<div>Arrive '+clock(st.arr)+'</div>'+(d>1000?(d/1000).toFixed(2)+' km':(d<0?'+':'')+Math.abs(d).toFixed(d<20?1:0)+' m'):last?'<div>Terminus</div>'+clock(st.arr):'<div>Depart</div>'+clock(st.dep))
 write('clock',clock(g.time));write('velocity',Math.round(km));write('limit',isDriving||g.crash?g.limit:st.limit||'–')
 $('velocity').style.color=red?'var(--red)':'white'
 write('pax',g.people)
 write('score',g.score.toLocaleString());$('scoreBox').classList.toggle('negative',g.score<0)
 while(log.lastChild&&log.lastChild.expires<=g.time)log.lastChild.remove()
 $('heckle').hidden=g.time>=captionEnd
 $('notices').hidden=!$('heckle').hidden||!!g.crash
 const lamp=g.light,light=$('light')
 light.hidden=!(isDriving&&lamp&&lamp.d<Math.min(d+5,Math.max(210,g.stopping+45)))
 if(!light.hidden){
   light.dataset.color=lamp.color
   light.querySelector('span').textContent=lamp.color+' · '+Math.ceil(lamp.d)+' m'+(lamp.wait?' · '+lamp.wait+'s':'')
 }
 const lost=g.phase==='missed'||!!g.crash
 $('wreck').hidden=!lost
 if(lost){
   $('wreck').querySelector('b').textContent=g.crash?'Off the rails · '+Math.round(g.crash.speed)+' km/h':'Past the marker'
   $('recover').disabled=!!g.crash&&g.time-g.crash.time<1.5
   write('recover',g.crash?'Back on rails  ·  X':'Reposition  ·  −80  ·  X')
 }
 write('runName',st.name);write('metres',Math.round(Math.max(0,d))+' m')
 write('brakeDist',Math.ceil(g.stopping)+' m B8')
 const statusDoor=g.doorOpen?g.door===1?'Open':'Opening':g.door>0?'Closing':'Closed'
 write('doorState',statusDoor)
 desk.style.setProperty('--open',g.door)
 desk.style.setProperty('--effort',g.action)
 desk.classList.toggle('unsealed',g.doorOpen||g.door>0)
 $('doors').classList.toggle('lit',g.doorOpen)
 $('shut').classList.toggle('lit',!g.doorOpen&&g.door===0)
 $('emergency').classList.toggle('lit',g.action<=-.999)
 const notch=Math.round(g.action*(g.action<0?-fullBrake:fullPower))
 const status=!isDriving?'Stopped':g.catching?'Stop assist':auto?'Auto':notch>0?'Power':notch<0?'Braking':km>0?'Coasting':'Standby'
 const unlocked=!lost&&(isDriving||!last)
 controller.sync(unlocked,!unlocked||auto?notch:g.catching?0:null,g.catching?notch:null)
 write('handle',status)
 write('gear',notchName(notch))
 const color=notch<0?'var(--red)':notch>0?'var(--lime)':'white'
 $('gear').style.color=color
 dial(km,isDriving||g.crash?g.limit:st.limit||100)
 $('progress').firstElementChild.style.width=clamp((g.s-route[g.origin].s)/(route.at(-1).s-route[g.origin].s)*100,0,100)+'%'
 const to=st.dep-g.time
 let msg='',sub='',warn=false
 if(g.phase==='stopped'){
   msg=last?'Open doors to let everyone off':'Open doors to board passengers'
   sub=g.i!==g.origin?timing(g.delay)+' · '+(g.corrected?'Position corrected':Math.abs(g.offset).toFixed(1)+' m from marker'):st.on+' waiting · Open doors to start the clock'
 }else if(g.phase==='opening'){msg='Doors opening'}
 else if(g.phase==='boarding'){
   msg=(last?'Alighting':st.off&&g.dwell<.4?'Alighting':'Boarding')+' · '+Math.floor(g.dwell*100)+'%'
   sub=g.exchange.exiting+' off · '+st.on+' on · Space to close'
 }else if(g.phase==='ready'){
   msg=last?'Close doors to finish the shift':to>2.3?'Depart in '+Math.ceil(to)+'s · Hold the doors':to<0?'Close doors · '+Math.ceil(-to)+'s late':'Close doors now'
   sub=last?'All passengers off':g.people+' on board · '+clock(st.dep)+' departure'
 }else if(g.phase==='closing'){msg='Doors closing';sub=g.angry?'Space to let them in':''}

 else if(isDriving){
   const toBrake=g.toBrake
   if(g.door>.03&&km>1){msg='Doors '+statusDoor.toLowerCase()+' at '+Math.round(km)+' km/h';warn=true;sub='Space to reverse the doors'}
   else if(g.risk>.02||Math.abs(g.force)>3.8){msg='Wheels lifting · Brake!';warn=true;sub='B8 · Hold on to your coffee'}
   else if(g.catching){msg=d>8?'Automatic braking':'Stop assist · Aligning';sub=Math.max(0,d).toFixed(1)+' m to '+st.name}
   else if(auto){msg='Conductor mode · '+(g.action<0?'Braking':'Driving to '+st.name);sub='Move the lever to take control'}
   else if(km>g.limit+24&&notch===fullPower){msg='Too fast · Stop assist overridden';warn=true;sub='B to brake'}
   else if(g.assist&&km>3&&toBrake<Math.max(18,g.v*5)){msg='Automatic braking in '+Math.ceil(Math.max(0,toBrake))+' m';sub='Stop assist · '+st.name}
   else if(d<=5&&g.v<3){msg='Brake to a full stop';sub=Math.abs(d).toFixed(1)+' m from marker'}
   else if(km>3&&(toBrake<=0||notch===fullBrake&&d-g.stopping<=(g.assist?8.5:5))){
    msg=notch===fullBrake?'Keep braking at B8':'Full brake now · B8'
    warn=true;sub=Math.max(0,d).toFixed(0)+' m left · '+Math.ceil(g.stopping)+' m at B8'
   }else if(red){msg='Overspeed · Apply brake';warn=true;sub='Limit '+g.limit+' km/h'}
   else if(km<1&&notch<=0){
    msg=d<60?'Use P1 to approach the marker':'Pull down to P5 to depart'
    sub='Drag the lever or hold W · N to coast'
   }
   else if(toBrake<80&&km>20&&notch!==fullBrake){
    msg='Prepare to brake · '+Math.ceil(toBrake)+' m'
    sub='Tap B8 or press B at the cue'
   }
   else if(km>=g.limit-2&&notch>0){msg='Select N to coast'}
   else if(d<28){msg='Approach slowly · '+Math.round(d)+' m';sub=g.assist?'Keep below 15 km/h inside 8 m':'Stop within 5 m'}
   else if(km<Math.min(20,g.limit-6)&&notch>=0&&notch<fullPower)msg='Pull down to P5 for full power'
   else if(notch===0&&km<g.limit-10)msg='Add power · Limit '+g.limit+' km/h'
 }
 html($('advice'),msg+(sub?'<small>'+sub+'</small>':''));$('advice').classList.toggle('warn',warn)
 if(g.time>until||performance.now()>realUntil)write('notice','')
 let k=g.secret
 write('bonus',g.task?g.task.prompt():k?k.hint+' · Ring bell':'')
}
function frame(now){
 requestAnimationFrame(frame)
 if(!running||modal.open||loading||playing)return
 let dt=Math.max(0,Math.min(.19,(now-last)*.001));last=now
 let manual=controller.value(now)
 while(dt>.00001&&running){
   const t=Math.min(dt,1/90)
   const force=effort(auto?automaticNotch(g):manual)
   g.tick(t,Math.max(0,force),Math.max(0,-force),!auto&&manual===fullBrake)
   update(g,t,message,speak)
   if(g.phase!=='driving')manual=0
   dt-=t
 }
 if(!drag){pan*=.9;tilt*=.9}
 let pass=world(g,cam,pan,tilt)
 if(!running)return
 record(g,$('world').firstElementChild)
 audio.drive(g,pass);hud()
 if(g.crash&&!g.crash.played&&g.time-g.crash.time>1.48){g.crash.played=true;watch(()=>{},true)}
}
requestAnimationFrame(frame)
$('doors').onclick=()=>{if(!g.doorOpen)g.doors()}
$('shut').onclick=()=>{if(g.doorOpen)g.doors()}
$('emergency').onclick=()=>{controller.release();controller.keydown('KeyB')}
$('recover').onclick=()=>g.recover()
$('horn').onclick=()=>g.horn()
$('world').onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};$('world').setPointerCapture(e.pointerId)}
$('world').onpointermove=e=>{if(drag){pan=clamp((drag.x-e.clientX)/innerWidth*2.4,-1.52,1.52);tilt=clamp((e.clientY-drag.y)/innerHeight*1.75,-.63,.63)}}
$('world').onlostpointercapture=()=>drag=null
window.onkeydown=e=>{
 if(playing)return
 if(e.metaKey||e.ctrlKey||e.altKey||modal.open||loading)return
 let c=e.code
 if((c==='Space'||c==='Enter')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!running)return
 if(c==='KeyM'&&!e.repeat)silent()
 if(c==='KeyF'&&!e.repeat)full()
 if(!running){if(c==='Enter'&&!e.repeat)start();if(c==='KeyR'&&!e.repeat)mapScreen();return}
 if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Home','End'].includes(c))e.preventDefault()
 if(e.repeat)return
 controller.keydown(c)
 if(c==='Space')g.doors()
 if(c==='KeyX')g.recover()
 if(c==='KeyH')g.horn()
 if(c==='KeyR')mapScreen()
 if(c==='KeyC')cycle()
 if(c==='KeyV')$('climate').click()
 if(c==='KeyJ')watch(()=>{},true)
 if(c==='Escape'||c==='KeyP'){e.preventDefault();pause()}
}
window.onkeyup=e=>controller.keyup(e.code)
window.onblur=()=>{
 release()
 if(!playing&&running&&!modal.open)pause()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!playing&&running&&!modal.open)pause()})

$('climate').onclick=()=>{g.wiper=!g.wiper;message('Wipers '+(g.wiper?'on':'off'))}
depot(modalScreen,close,start)

const connectionTag=document.createElement('div')
connectionTag.style='position:fixed;bottom:4px;left:50%;transform:translateX(-50%);z-index:1000;background:#17283e;color:#ffc658;padding:8px;border-radius:8px;font-size:13px;pointer-events:none'
connectionTag.textContent='Offline · Retrying route downloads…'
document.body.append(connectionTag)
function connectivity(){connectionTag.hidden=navigator.onLine}
window.addEventListener('online',connectivity)
window.addEventListener('offline',connectivity)
connectivity()
