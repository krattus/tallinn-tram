import {route} from './service.js'
export class AudioCab{
 constructor(){this.mute=false;this.last=-99;this.speech='et';this.clips=new Map();this.playing=[];this.epoch=0;this.enabled=true}
 start(){
   if(this.ac){this.ac.resume();return}
   const A=window.AudioContext||window.webkitAudioContext
   if(!A)return
   let ac=this.ac=new A()
   this.volume=ac.createGain();this.volume.gain.value=this.mute?0:.62;this.volume.connect(ac.destination)
   let buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),raw=buf.getChannelData(0)
   for(let i=0;i<raw.length;i++)raw[i]=Math.random()*2-1
   this.noise=buf
   this.soundFile('heckle/shut.mp3')
   this.rail=this.source('noise',290);this.motor=this.source('triangle',90);this.wind=this.source('noise',1500);this.engine=this.source('sine',170)

 }
 source(type,hz){
   let ac=this.ac,o=type==='noise'?ac.createBufferSource():ac.createOscillator(),amp=ac.createGain(),f=ac.createBiquadFilter()
   if(type==='noise'){o.buffer=this.noise;o.loop=true}else{o.type=type;o.frequency.value=hz}
   f.frequency.value=type==='noise'?hz:2500
   amp.gain.value=0;o.connect(f);f.connect(amp);amp.connect(this.volume);o.start()
   return {o,f,amp}
 }
 tone(hz,len,gain,delay=0,type='sine',fade=.02){
   if(!this.ac||this.mute)return
   const {o,amp}=this.source(type,hz),now=this.ac.currentTime+delay
   amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(gain,now+fade)
   amp.gain.exponentialRampToValueAtTime(.0001,now+len)
   o.stop(now+len+.1)
 }
 detent(neutral){
   this.tone(1250,.042,.086,0,'noise',.002)
   this.tone(neutral?228:320,.074,neutral?.13:.08,0,'triangle',.002)
 }
 chime(i=0){[740,554].forEach((h,j)=>this.tone(h,.51,.12,j*.213))}
 horn(){
   for(const d of [0,.205]){
     this.tone(1800,.044,.086,d,'noise',.002)
     for(let [hz,gain] of [[921,.18],[1476,.098],[2206,.067],[3590,.031]])this.tone(hz,1.5,gain,d,'sine',.003)
   }
 }
 open(closing){
   this.tone(closing?1047:880,.5,.18);this.tone(closing?784:1175,.6,.17,.25)
   this.doorSound?.stop();this.doorSound=null
   if(closing&&this.ac&&!this.mute){
     const began=this.ac.currentTime
     this.soundFile('heckle/shut.mp3').then(buffer=>{
       if(!buffer||this.mute||!this.enabled||this.doorStart!==began)return
       const node=this.ac.createBufferSource(),amp=this.ac.createGain()
       amp.gain.value=.86;node.buffer=buffer;node.connect(amp);amp.connect(this.volume)
       this.doorSound=node
       node.start()
     })
     this.doorStart=began
   }else{
     this.doorStart=null
     this.tone(1350,.94,.13,.26,'noise',.26);this.tone(127,.24,.18,1.04,'triangle')
   }
 }
 loadClip(lang,i,dir='pa'){
   return this.soundFile(dir+'/'+lang+'-'+i+'.mp3')
 }
 soundFile(path){
   if(!this.clips.has(path)){
     const clip=fetch(path).then(r=>{
       if(!r.ok)throw Error('Announcement unavailable')
       return r.arrayBuffer()
     }).then(raw=>this.ac.decodeAudioData(raw)).catch(()=>{this.clips.delete(path);return null})
     this.clips.set(path,clip)
   }
   return this.clips.get(path)
 }
 languages(){
   return this.speech==='both'?['et','en']:this.speech==='off'?[]:[this.speech]
 }
 prime(i){
   if(!this.ac||this.mute||i>=route.length)return
   for(const lang of this.languages())this.loadClip(lang,i)
 }
 stopSpeech(){
   this.epoch++
   for(const node of this.playing)node.stop()
   this.playing=[]
 }
 async heckle(kind,i){
   this.stopSpeech()
   if(!this.ac||this.mute||!this.enabled)return
   const epoch=this.epoch
   const buffer=await this.loadClip(this.speech==='en'?'en':'et',kind+'-'+i,'heckle')
   if(!buffer||epoch!==this.epoch||!this.enabled||this.mute)return
   const node=this.ac.createBufferSource(),amp=this.ac.createGain()
   node.buffer=buffer;node.playbackRate.value=.98+Math.random()*.055
   amp.gain.value=1.48;node.connect(amp);amp.connect(this.volume)
   this.playing.push(node)
   node.onended=()=>{this.playing=this.playing.filter(n=>n!==node)}
   node.start()
 }
 impact(){
   this.tone(3500,1.2,.21,0,'noise',.06)
   for(const t of [0,.28,.55]){
     this.tone(140,1.2,.73,t,'noise');this.tone(63,.58,.25,t,'triangle')
     this.tone(988+t*350,.6,.065,t,'sawtooth')
   }
 }
 async speak(g,preview=false){
   this.stopSpeech()
   if(!this.ac||this.mute||this.speech==='off'||!preview&&!this.enabled)return
   const epoch=this.epoch
   const clips=await Promise.all(this.languages().map(lang=>this.loadClip(lang,g.i)))
   if(this.epoch!==epoch||this.mute)return
   const ac=this.ac
   let when=ac.currentTime+.04
   for(const buffer of clips){
     if(!buffer)continue
     const node=ac.createBufferSource(),gain=ac.createGain()
     node.buffer=buffer
     gain.gain.value=preview?.65:1.24
     node.connect(gain);gain.connect(preview?ac.destination:this.volume)
     this.playing.push(node)
     node.onended=()=>{this.playing=this.playing.filter(n=>n!==node)}
     node.start(when)
     when+=buffer.duration+.32
   }
 }
 set(enabled){
   this.enabled=enabled
   if(!enabled||this.mute){this.stopSpeech();this.doorSound?.stop();this.doorSound=null;this.doorStart=null}
   if(this.ac)this.volume.gain.setTargetAtTime(enabled&&!this.mute?.62:0,this.ac.currentTime,.03)
 }
 drive(g,other){
   if(!this.ac)return
   const t=this.ac.currentTime,k=g.v/17
   const set=(p,n)=>p.setTargetAtTime(n,t,.075)
   set(this.rail.amp.gain,.018+.48*k);set(this.rail.f.frequency,172+560*k)
   set(this.motor.o.frequency,58+132*k);set(this.motor.amp.gain,.014+.09*k)
   set(this.engine.o.frequency,120+470*k);set(this.engine.amp.gain,Math.max(0,g.action)*.031)
   set(this.wind.amp.gain,(.085+g.door*.46)*k+.62*Math.max(0,1-other/63))
   if(g.s-this.last>23&&g.v>1){
    this.last=g.s
    for(let d of [0,.12]){this.tone(175,.145,.19*k,d,'noise');this.tone(72,.16,.08*k,d,'triangle')}
   }
 }
}
