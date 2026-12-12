// Restart failed requests independently. Keep successful city sections on screen.
export async function retryDownload(get){
 for(let i=0;;i++){
  try{return await get()}catch(error){
   if(i>=5&&navigator.onLine)throw error
   await new Promise(resolve=>{
    const resume=()=>{clearTimeout(timer);window.removeEventListener('online',resume);resolve()}
    const timer=setTimeout(resume,Math.min(10000,500*2**i))
    window.addEventListener('online',resume,{once:true})
   })
  }
 }
}
export const binary=url=>retryDownload(async()=>{
 const response=await fetch(url,{signal:AbortSignal.timeout?.(25000)})
 if(response.ok===false)throw Error('Download '+response.status)
 const bytes=await response.arrayBuffer()
 return {ok:true,arrayBuffer:async()=>bytes}
})
