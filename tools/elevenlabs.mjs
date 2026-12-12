// Private, local-only audio preview. Neither this file nor its output goes
// into dist. Only request samples with an explicit generation flag.
import {spawnSync} from 'node:child_process'
import {existsSync, mkdirSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import reactions from '../src/reactions.json' with {type:'json'}

const test=[
 {name:'et-door-0',endpoint:'text-to-speech/JBFqnCBsd6RMkjVDRZzb',body:{
   text:'[shouting] '+reactions.door[0][0],model_id:'eleven_v3',language_code:'et'
 }},
 {name:'shut',endpoint:'sound-generation',body:{
   text:'Abrupt metallic double clunk of a modern tram door closing, short pneumatic hiss. Close up, no speech.',duration_seconds:1.25
 }}
]
// Three independent, wordless crowd performances and short foreground lines.
// The text and the order of the clips always match the passenger subtitles.
const screams=[
 'A few adult tram passengers gasp and scream in sudden alarm. A startled male yell and higher pitched female shriek overlapping, then trailing off. Dry close interior, no words, no music, no sound effects.',
 'A sudden wave of frightened adult passengers screaming together as a tram takes a sharp turn. Comical rising wails, different voices, close and natural. Just the voices, no words, no vehicle sounds.',
 'An explosive collective scream of panic from a tram full of adult men and women, overlapping strained yells that die away. Natural enclosed acoustics, no words, no impacts or music.'
].map((text,i)=>({name:'crowd-'+i,endpoint:'sound-generation',body:{text,duration_seconds:[1.45,1.85,2.2][i]}}))
const voices=['JBFqnCBsd6RMkjVDRZzb','EXAVITQu4vr4xnSDxMaL','TX3LPaxmHKxFdv7VOQHJ','cgSgspJ2msm6clMCkdW9']
for(const [j,lang] of ['et','en'].entries()){
 for(const kind of ['speed','crash']){
  reactions[kind].forEach((pair,i)=>{
   const direction=kind==='crash'&&i===1?'[shouts in disbelief]':i%2?'[panicked] [shouting]':'[terrified] [shouts]'
   const voice=voices[(i+(kind==='crash'?3:0))%voices.length]
   screams.push({name:lang+'-'+kind+'-'+i,endpoint:'text-to-speech/'+voice,body:{
    text:direction+' '+pair[j],model_id:'eleven_v3',language_code:lang
   }})
  })
 }
}
const extra=[]
const cast=['IKne3meq5aSn9XLyUdCD','XrExE9yKIg1WjnnlVkGX','nPczCjzI2devNBz1zQrb','Xb7hH8MSUJpSbSDYk0k2','onwK4e9ZLuTAKqWW03F9','FGY2WhTYpPnrIDTdsKH5',...voices]
for(const [kind,start] of Object.entries({door:5,bend:0,speed:5,red:2,saved:2,wind:2})){
 for(let i=start;i<reactions[kind].length;i++){
  const voice=cast[(extra.length/2)%cast.length]
  const tone={door:['annoyed','shouting','sarcastic','out of breath','urgent','angry'][i-5],bend:['alarmed','startled','incredulous','shouting'][i],speed:'nervous',red:i===2?'sarcastic':'shouting',saved:'relieved',wind:'annoyed'}[kind]
  for(const [j,lang] of ['et','en'].entries())extra.push({name:lang+'-'+kind+'-'+i,endpoint:'text-to-speech/'+voice,body:{
   text:'['+tone+'] '+reactions[kind][i][j],model_id:'eleven_v3',language_code:lang
  }})
 }
}
const samples=process.argv[2]==='--extra'?extra:process.argv[2]==='--screams'?screams:process.argv[2]==='--test'?test:null
const folder=new URL('../audio-preview/',import.meta.url)
if(!samples){
 console.log('Use --extra for additional bilingual passenger dialogue. Use --test to render one short Estonian shout and one tram door sound. Use --screams for three crowd screams and fourteen spoken reactions. This uses ElevenLabs credits. Existing clips will be skipped.')
 process.exit(0)
}
mkdirSync(folder,{recursive:true,mode:0o700})
let key
for(const sample of samples){
 const file=new URL(sample.name+'.mp3',folder)
 if(existsSync(file)){console.log('Already rendered',sample.name);continue}
 if(!key){
  const result=spawnSync('/usr/bin/security',['find-generic-password','-s','tallinn-tram-elevenlabs','-a',process.env.USER,'-w'],{encoding:'utf8',timeout:30000})
  key=result.status===0&&result.stdout?.trim()
  if(!key){console.error('Could not access the tallinn-tram-elevenlabs Keychain item.');process.exit(1)}
 }
 try{
  const response=await fetch('https://api.elevenlabs.io/v1/'+sample.endpoint+'?output_format=mp3_44100_128',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(60000),
   headers:{'xi-api-key':key,'Content-Type':'application/json'},body:JSON.stringify(sample.body)
  })
  if(!response.ok){
    const body=await response.json().catch(()=>({}))
    const status=body.detail?.status
    const known=['invalid_api_key','missing_permissions','quota_exceeded','voice_not_found','invalid_request','invalid_model_id','rate_limit_exceeded']
    console.error(sample.name,'HTTP',response.status,known.includes(status)?status:'Audio request failed')
    process.exitCode=1
    if(response.status===401||response.status===429||response.status>=500)break
    continue
  }
  if(!response.headers.get('content-type')?.startsWith('audio/'))throw Error('No audio')
  const bytes=Buffer.from(await response.arrayBuffer())
  if(bytes.length<1500)throw Error('Truncated audio')
  writeFileSync(file,bytes,{mode:0o600,flag:'wx'})
  console.log('Saved',fileURLToPath(file))
 }catch{
  console.error('No confirmed audio for '+sample.name+'. Check your connection and generation history before retrying.')
  process.exitCode=1
  break
 }
}
