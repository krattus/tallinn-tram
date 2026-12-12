// Both the scale and the moving pointers use the same 240-degree sweep.
const angle=km=>km*2.4-120
export function speedometer(dial){
 const ticks=dial.querySelector('#ticks'),needle=dial.querySelector('#needle')
 const sweep=dial.querySelector('#sweep'),marker=dial.querySelector('#limitMark')
 let marks=''
 for(let i=0;i<=100;i+=2){
  const a=angle(i),r=a*Math.PI/180
  marks+='<path d="M90 20v'+(i%10?4:9)+'" stroke-width="'+(i%10?1:2)+'" transform="rotate('+a+' 90 89)"/>'
  if(i%20===0)marks+='<text x="'+(90+47*Math.sin(r))+'" y="'+(93-47*Math.cos(r))+'">'+i+'</text>'
 }
 ticks.innerHTML=marks
 let oldSpeed,oldLimit
 return (km,limit)=>{
  const speed=Math.round(km*10)/10
  if(oldSpeed!==speed){
   needle.setAttribute('transform','rotate('+angle(speed)+' 90 89)')
   sweep.style.strokeDasharray=speed+' 100'
   oldSpeed=speed
  }
  if(limit!==oldLimit){
   marker.setAttribute('transform','rotate('+angle(limit)+' 90 89)')
   oldLimit=limit
  }
  dial.classList.toggle('fast',km>limit+1)
 }
}
