// Private, local-only audio preview. Neither this file nor its output goes
// into dist. Only request the two examples if explicitly invoked with --test.
import {spawnSync} from 'node:child_process'
import {existsSync, mkdirSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import reactions from '../src/reactions.json' with {type:'json'}

const samples=[
 {name:'et-door-0',endpoint:'text-to-speech/JBFqnCBsd6RMkjVDRZzb',body:{
   text:'[shouting] '+reactions.door[0][0],model_id:'eleven_v3',language_code:'et'
 }},
 {name:'shut',endpoint:'sound-generation',body:{
   text:'Abrupt metallic double clunk of a modern tram door closing, short pneumatic hiss. Close up, no speech.',duration_seconds:1.25
 }}
]
const folder=new URL('../audio-preview/',import.meta.url)
if(process.argv[2]!=='--test'){
 console.log('Use --test to render one short Estonian shout and one tram door sound. This uses ElevenLabs credits. Existing clips will be skipped.')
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
    if(response.status===401)break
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
