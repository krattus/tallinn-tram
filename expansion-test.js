import {setup,departed,award,update,schedule} from './src/shift.js'
import {Service,route} from './src/service.js'
import assert from 'node:assert/strict'
import worker from './worker.js'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
assert.deepEqual(schedule(20261213),schedule(20261213))
assert.notDeepEqual(schedule(20261213),schedule(20261214))
for(let mode=0;mode<8;mode++){
 const g=new Service()
 setup(g,{mode,sky:0},20261213)
 Object.assign(g,{people:20,phase:'driving',v:4,door:0})
 for(let i=1;i<=10;i++){
  g.i=i;g.s=route[i-1].s;g.exchange.on=g.station.on;departed(g)
  for(;g.s<g.station.s;g.s++){
   g.time+=.25
   if(g.event?.warn)g.event.bell=true
   update(g,.25,()=>{},()=>{})
  }
  award(g,{arr:0,error:0})
 }
 assert(Number.isFinite(g.score)&&g.clean===10)
 assert(mode<6||g.wins>=7)
}
console.log('Shift tests passed')
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/'+readdirSync('drizzle').find(f=>f.endsWith('.sql')),'utf8'))
const DB={prepare(sql){return {bind(...v){return {run:()=>db.prepare(sql).run(...v),all:()=>({results:db.prepare(sql).all(...v)})}}}}}
const query=(board,data)=>worker.fetch(new Request('https://test.invalid/api/scores?board='+board,data?{method:'POST',headers:{origin:'https://test.invalid','Content-Type':'application/json'},body:JSON.stringify(data)}:{}),{DB})
let row={id:crypto.randomUUID(),name:'Captain Kiluvõileib',score:5000,seconds:550}
assert.equal((await query(0,row)).status,200)
assert.equal((await (await query(0,row)).json()).length,1)
assert.equal((await query(0,{...row,name:'<script>'})).status,400)
assert.equal((await (await query(1)).json()).length,0)
assert.equal((await query('7-20261213',row)).status,200)
console.log('Leaderboard tests passed')
