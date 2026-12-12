// Offline mix. Use the local ElevenLabs renders and ship only the finished MP3s.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import reactions from '../src/reactions.json' with {type:'json'}
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const rate=44100
function read(name,target){
 const raw=execFileSync('ffmpeg',['-v','error','-i','audio-preview/'+name+'.mp3','-ac','1','-ar',String(rate),'-f','f32le','-'])
 const data=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
 const rms=Math.sqrt(data.reduce((sum,v)=>sum+v*v,0)/data.length)
 if(!Number.isFinite(rms)||rms<.002)throw Error('Silent recording '+name)
 return data.map(v=>v*target/rms)
}
const crowds=[0,1,2].map(i=>read('crowd-'+i,.106))
for(const [j,lang] of ['et','en'].entries())for(const kind of ['speed','crash']){
 const crash=kind==='crash'
 for(const [i] of reactions[kind].entries()){
  const name=lang+'-'+kind+'-'+i
  const voice=read(name,.14)
  const group=crash?2:[0,2,0,2,0][i],layer=crash?0:1
  const pitch=crash?1:[.91,1.14,.83,.96,1.05][i]
  // Duck the crowd behind the foreground shout. Leave space for the impact.
  const offset=Math.round(rate*(crash?.57:i===2&&j?.12:.37))
  const output=new Float32Array(Math.max(offset+voice.length,Math.ceil(crowds[group].length/pitch)))
  for(let k=0;k<output.length;k++){
    const t=k/rate
    const main=crowds[group][Math.floor(k*pitch)]||0
    const layerTime=(t-.12)*rate*(.87+.07*i)
    const backing=crowds[layer][Math.floor(layerTime)]||0
    const under=Math.max(0,Math.min(1,(k-offset)/rate*5+1))
    const scream=(main+(crash?.58:.32)*backing)*(1-under*.68)
    const v=(voice[k-offset]||0)+scream
    output[k]=.92*Math.tanh(v/.92)*Math.min(1,k/160,(output.length-k)/800)
  }
  execFileSync('ffmpeg',['-v','error','-y','-ar',String(rate),'-ac','1','-f','f32le','-i','-','-af','highpass=f=100','-b:a','112k','public/heckle/'+name+'.mp3'],{input:Buffer.from(output.buffer)})
 }
}
