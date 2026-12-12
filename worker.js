const json=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'no-store'}})
export default {async fetch(req,env){
 const u=new URL(req.url)
 if(u.pathname!='/api/scores')return env.ASSETS.fetch(req)
 const board=u.searchParams.get('board')
 if(!/^(?:[0-6]|7-\d{8})$/.test(board))return json({},400)
 if(req.method==='POST'){
  if(req.headers.get('origin')!==u.origin||Number(req.headers.get('content-length'))>500||!req.headers.get('content-type')?.startsWith('application/json'))return json({},403)
  const {name,id,score,seconds}=await req.json().catch(()=>null)||{}
  if(!/^[a-f0-9-]{36}$/.test(id)||typeof name!=='string'||!name.trim()||!/^[-\p{L}0-9 ._]{1,20}$/u.test(name)||!Number.isInteger(score)||score< -100000||score>12000||!Number.isInteger(seconds)||seconds<190||seconds>86400)return json({},400)
  await env.DB.prepare('INSERT OR IGNORE INTO runs(id,board,name,score,seconds) VALUES (?,?,?,?,?)').bind(id,board,name.trim(),score,seconds).run()
 }else if(req.method!=='GET')return json({},405)
 const rows=await env.DB.prepare('SELECT name,score,seconds FROM runs WHERE board=? ORDER BY score DESC,seconds ASC LIMIT 20').bind(board).all()
 return json(rows.results)
}}
