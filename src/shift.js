import {route,clamp} from './service.js'
export const modes=[
 ['Professional Driver','Keep time, obey lights and avoid hard braking. +100 per clean leg.'],
 ['Tallinn Drift','Ride the bends. Earn up to 150 per leg for controlled cornering.'],
 ['Friday Night','Keep the party upright. +100 per leg without a spill.'],
 ['Late for Work','Start five minutes late. Recover time for 6 points per second.'],
 ['Winter Survival','Icy rails. +150 for stopping within one metre without a reset.'],
 ['Last Tram Home','Wait for every runner. +120 for a full pickup, −120 for leaving anyone.'],
 ['Absolute Chaos','Every leg brings trouble. Double street rewards and penalties.'],
 ['Daily Challenge','Same route, weather and events for everyone today. Manual driving from Tondi.']
]
export const skies=['Changing','Clear','Rain','Snow','Fog','Thunder','Autumn']
const scripts={
 granny:['Varem sõideti paremini!','Even the horses were smoother.','Ja miks nii aeglaselt?','And why so slow?'],
 film:['Ma filmin seda!','I’m filming this!','Facebook ootab!','Facebook is waiting!'],
 inspect:['Piletid palun!','Tickets, please!','See on mu peatus!','This is my stop!'],
 sing:['Tondist tulin, kuhu lähen?','From Tondi I came, where am I going?','La-la-laa, Kadriorg!','La-la-la, Kadriorg!'],
 argue:['Te istute mu piruka peal!','You’re sitting on my pie!','Ma arvasin, et see on padi!','I thought it was a cushion!'],
 refuse:['Ma ei lähe välja!','I’m staying on board!','Olgu, olgu, ma lähen!','All right, I’m going!']}
const alerts={car:'Blocked track',works:'Roadworks',police:'Police crossing',ambulance:'Ambulance',scooter:'Scooter on track'}
export function schedule(seed){
 let rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 let shuffle=a=>a.map(x=>[rand(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])
 let events=shuffle([...Object.keys(alerts),'runner',...shuffle(Object.keys(alerts)).slice(0,4)])
 let stories=shuffle([...Object.keys(scripts),'sing','argue','granny','inspect'])
 return events.map((kind,i)=>({kind,story:stories[i],sky:1+Math.floor(rand()*6),active:rand()<.55}))
}
export function setup(g,c,seed){
 let m=c.mode,plan=schedule(seed)
 Object.assign(g,{mode:m,plan,night:[2,5].includes(m)||m===7&&seed%2===1||m!==7&&c.night,
 party:m===2||m===6,story:'',spill:-100,bags:0,clean:0,wins:0,drift:0,startTime:g.time,
 sky:m===4?3:m===7||!c.sky?plan[g.origin].sky:c.sky,changing:m!==4&&(m===7||!c.sky),wiper:true,
 event:null,random:()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),uniform:c.driver,model:c.model})
 if(m===3){g.time+=300;g.startTime+=300;g.lag=300}
 g.grip=grip(g.sky)
}
const grip=sky=>[1,1,.87,.62,1,.8,.7][sky]
export function departed(g){
 const k=g.i-1,p=g.plan[k],a=route[k],m=g.mode
 if(g.changing)g.sky=p.sky
 g.grip=grip(g.sky)
 g.reply=false;g.refuser=false;g.holdUntil=0;g.leg=g.time;g.rough=false;g.drift=0
 g.nextStory=g.time+4;g.story='';g.script=m===2&&k%2===0?'sing':p.story
 g.event=null
 const kind=m===5&&k%2===0?'runner':p.kind
 if((p.active||m===6||m===7||kind==='runner')&&g.left>120)
 g.event={kind,s:kind==='runner'?g.s:a.s+(g.station.s-a.s)*.61,clear:null,age:0}
}
export function award(g,r){
 if(!r||r.skipped)return
 const m=g.mode
 if(m===5&&g.station.on)g.points(g.exchange.on===g.station.on?120:-120,'Last tram')
 if(g.i===g.origin)return
 if(!g.rough&&!r.corrected){g.clean++;if(m===0)g.points(100,'Clean leg')}
 g.maxDrift=Math.max(g.maxDrift||0,g.drift)
 if(m===1&&g.drift>=1&&!g.crash)g.points(Math.floor(g.drift),'Cornering')
 if(m===2&&g.spill<g.leg)g.points(100,'Party upright')
 if(m===3){const late=Math.max(0,r.arr);g.points(Math.round(Math.max(0,g.lag-late)*6),'Time recovered');g.lag=Math.min(g.lag,late)}
 if(m===4&&!r.corrected&&Math.abs(r.error)<=1)g.points(150,'Ice precision')
}
export function update(g,dt,say,speak){
 if(!g.plan||g.phase==='finished')return
 const m=g.mode,t=g.time,e=g.event
 if(t>=g.nextStory&&g.people&&g.phase==='driving'){
  g.story=g.script;g.talk=t;g.nextStory=Infinity
  if(g.story==='refuse')g.refuser=true
  const a=scripts[g.story];say(a[0]+'  ·  '+a[1],4);speak(a[0])
 }
 if(g.story&&g.story!=='refuse'&&t-g.talk>4.5&&!g.reply){g.reply=true;const a=scripts[g.story];say(a[2]+'  ·  '+a[3],4);speak(a[2])}
 if(g.story&&t-g.talk>10){g.story='';g.reply=false}
 if(g.phase==='driving'){
  if(g.action<-.94&&g.v>5||g.v*3.6>g.limit+2||g.door>.05&&g.v>1)g.rough=true
  if(Math.abs(g.force)>1.2&&g.risk<.85)g.drift=Math.min(150,g.drift+Math.abs(g.force)*dt*6)
  if(g.people&&t-g.spill>9&&(g.v>6&&g.action<-.96&&!g.catching||Math.abs(g.force)>4.8)){
   g.spill=t;g.bags++;g.rough=true;say('My groceries!  ·  C for passenger view',3)
  }
 }
 if(!e)return
 e.age+=dt
 if(e.kind==='runner'){if(e.age>18)g.event=null;return}
 const d=e.s-g.s
 if(e.clear!=null){e.clear+=dt;if(e.clear>4)g.event=null;return}
 if(d<134&&!e.warn){e.warn=t;say(alerts[e.kind]+' · Slow below 18 km/h and ring H',5)}
 if(e.warn&&(g.v<5.01&&(e.bell||g.v<.25)||d<2||t-e.warn>22)){
  const win=d>2&&g.v<5.01
  e.clear=0;if(win)g.wins++;else g.rough=true
  g.points((win?75:-100)*(m===6?2:1),win?'Safe passage':'Failed to yield')
 }
}

