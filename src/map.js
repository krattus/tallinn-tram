import {railHeight,gradient} from './terrain.js'
import map from '../public/map.json' with {type:'json'}
import {line} from './layout.js'
import {point} from './mesh.js'
import {route} from './service.js'
const X=x=>+(174+x*.149).toFixed(1),Y=n=>+(181-n*.149).toFixed(1)
function path(p,step=2){
 let d=''
 for(let i=0;i<p.length;i+=step)d+=(i?'L':'M')+X(p[i])+' '+Y(p[i+1])
 return d
}
const offsets=[[12,-1],[12,4],[12,4],[12,4],[12,4],[-12,5],[-13,3],[0,-18],[0,35],[0,-16],[16,67]]
let base
export function chart(s,i){
 base??='<path fill="none" stroke="#35505a" stroke-width="1.5" d="'+map.roads.map(p=>path(p)).join('')+'"/>'+
   '<path fill="none" stroke="#ffc554" stroke-linejoin="round" stroke-width="5" d="'+path(line.slice(96,96+2*route.at(-1).s+1+1),12)+'"/>'
 let labels=route.map(({s,name},j)=>{
   const [e,n]=point(s),[dx,dy]=offsets[j],anchor=j===10||dx<0?'end':dx===0?'middle':'start'
   return '<g transform="translate('+X(e)+' '+Y(n)+')">'+(dy>23?'<line x1="0" y1="0" x2="0" y2="'+(dy-15)+'" stroke="#f6f3e7"/>':'')+
   '<circle r="5" stroke-width="3" stroke="#172733" fill="'+(i===j?'#ffc554':'#fff')+'"/>'+
   '<text x="'+dx+'" y="'+dy+'" style="paint-order:stroke" stroke-width="4" stroke="#102c34" text-anchor="'+anchor+'" fill="'+(i===j?'#ffc554':'#fff')+'">'+name+'</text></g>'
 }).join('')
 const [e,n]=point(s)
 return '<svg role="img" aria-label="Map of tram line T3 through Tallinn" viewBox="0 0 500 540" font-size="14.5" font-weight="680">'+base+labels+
 '<circle cx="'+X(e)+'" cy="'+Y(n)+'" fill="#ed4337" r="7.5" stroke="white" stroke-width="2.5"/><g fill="#fff"><path d="M452 450l-7 21 7-5 7 5Z"/><text x="446" y="490">N</text><path stroke="#fff" stroke-width="3" d="M313 516h74.5"/><text x="313" y="505">500 m</text></g></svg>'
}

// Metres above sea level along the driven track, including the bridge deck.
// The marker uses the live position or the selected origin before a shift.
export function heightProfile(s){
 const total=route.at(-1).s,X=t=>+(13+474*t/total).toFixed(2),Y=t=>+(80-2.12*railHeight(t)).toFixed(2)
 let d='M13 '+Y(0)
 for(let i=6;i<total;i+=6)d+='L'+X(i)+' '+Y(i)
 d+='L487 '+Y(total)
 const y=Y(s),x=X(s)
 const trend=gradient(s)*100
 const grade=Math.abs(trend)<.1?'Level':Math.abs(trend).toFixed(1)+'% '+(trend>0?'uphill':'downhill')
 return '<div class="profile"><div><b>Track elevation</b><span>'+railHeight(s).toFixed(1)+' m · '+grade+'</span></div>'+
 '<svg role="img" aria-label="T3 elevation profile from Tondi to Kadriorg. Viaduct crest 29 metres." viewBox="0 0 500 107">'+
 '<defs><linearGradient id="slope" x2="0%" y2="100%"><stop stop-color="#ffbe47" stop-opacity=".4"/><stop offset="100%" stop-color="#ffbe47" stop-opacity=".03"/></linearGradient></defs>'+
 '<path d="M13 80H487M13 38H487" stroke="#c8e8e9" opacity=".18" stroke-dasharray="3 4"/>'+
 '<path d="'+d+'V80H13Z" fill="url(#slope)"/><path d="'+d+'" fill="none" stroke="#ffca58" stroke-width="2.4"/>'+
 route.map(k=>'<circle cx="'+X(k.s)+'" cy="'+Y(k.s)+'" r="3" fill="#fff"><title>'+k.name+' · '+railHeight(k.s).toFixed(1)+' m</title></circle>').join('')+
 '<path d="M'+x+' '+y+'V81" stroke="#fff"/><circle cx="'+x+'" cy="'+y+'" fill="#e6443b" r="6" stroke="white" stroke-width="2"/>'+
 '<g fill="#e3ecf1" font-size="14" font-weight="550"><text x="13" y="101">Tondi</text><text x="132" y="101" text-anchor="middle">Viaduct</text><text x="230" y="101" text-anchor="middle">Kosmos</text><text x="487" y="101" text-anchor="end">Kadriorg</text></g></svg></div>'
}
