function query(db,sql){
 const stmt=(args)=>db.prepare(sql).bind(...args)
 return {get:(...args)=>stmt(args).first(),all:async(...args)=>(await stmt(args).all()).results,run:(...args)=>stmt(args).run()}
}
const weekOf=ms=>Math.floor((ms+8*3600000-4*86400000)/604800000)
const metrics={time:'time ASC,pairs ASC',score:'score DESC,time ASC',best:'best DESC,score DESC',pairs:'pairs ASC,time ASC'}
const honors=['早八特种兵','清华消消王','手速天花板','清华最强大脑']
const check=(ok,msg='请求无效')=>{if(!ok)throw Error(msg)}
async function leaders(db,week,level,metric){
 const order=metrics[metric]
 return await query(db,`WITH ranked AS (SELECT *,row_number() OVER(PARTITION BY player ORDER BY ${order},id) AS rn FROM runs WHERE week=? AND level=?)
 SELECT player, name,school,avatar,ride,title,time,score,best,pairs FROM ranked r JOIN players p ON p.id=r.player WHERE rn=1 ORDER BY ${order},r.id`).all(week,level)
}
async function api(data,db){
 const {action,level,key}=data,now=Date.now(),week=weekOf(now)
 check(typeof key==='string'&&/^[a-f0-9]{64}$/.test(key))
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),b=>b.toString(16).padStart(2,'0')).join('')
 let p=await query(db,'SELECT * FROM players WHERE secret=?').get(hash)
 const imported=Number.isInteger(data.unlocked)?data.unlocked&15:0
 if(!p){
   await query(db,'INSERT OR IGNORE INTO players(secret,unlocks) VALUES(?,?)').run(hash,imported)
   p=await query(db,'SELECT * FROM players WHERE secret=?').get(hash)
 }else if(imported&~p.unlocks){
   p.unlocks|=imported;await query(db,'UPDATE players SET unlocks=? WHERE id=?').run(p.unlocks,p.id)
 }
 const id=p.id
 delete p.secret
 const earned=['清华园骑士']
 for(const [k,m] of Object.keys(metrics).entries()){
   if(await query(db,`WITH winners AS (SELECT player,row_number() OVER(PARTITION BY week,level ORDER BY ${metrics[m]},id) AS pos FROM runs WHERE week<?) SELECT 1 FROM winners WHERE pos=1 AND player=? LIMIT 1`).get(week,id))earned.push(honors[k])
 }
 if(action==='profile'){
   const {name,school,ride,title,avatar}=data
   check(typeof name==='string'&&[...name.trim()].length>=2&&[...name.trim()].length<=12,'昵称需要 2～12 个字')
   check(typeof school==='string'&&school.length<=32&&!/[<>\x00-\x1f]/.test(name+school),'请检查昵称与学院')
   check(earned.includes(title)&&[0,9,10,11,12,13,14,15,16].includes(avatar)&&[0,1,2,3,4,9,10,11,12,13,14,15,16].includes(ride))
   await query(db,'UPDATE players SET name=?,school=?,avatar=?,ride=?,title=? WHERE id=?').run(name.trim(),school.trim(),avatar,ride,title,id)
   return {saved:true}
 }
 check([1,2,3,4].includes(level))
 const unlocked=p.unlocks&(1<<(level-1))
 if(action==='board'){
   const metric=data.metric
   check(Object.hasOwn(metrics,metric))
   const period=data.period??week
   check(Number.isInteger(period)&&period<=week)
   const weeks=(await query(db,'SELECT DISTINCT week FROM runs WHERE level=? AND week<? ORDER BY week DESC').all(level,week)).map(r=>r.week)
   const rows=unlocked?await leaders(db,period,level,metric):[]
   const records=await query(db,'SELECT min(time) time,max(score) score,max(best) best,min(pairs) pairs FROM runs WHERE player=? AND level=?').get(id,level)
   return {week,period,weeks,profile:p,earned,rows,records}
 }
 check(unlocked&&p.name,'请先通关并创建身份')
 if(action==='begin'){
   const token=crypto.randomUUID()
   await query(db,'DELETE FROM tickets WHERE player=? OR started<?').run(id,now-300000)
   await query(db,'INSERT INTO tickets VALUES(?,?,?,?,?)').run(token,id,week,level,now)
   return {week,token}
 }
 check(action==='finish')
 const {token,log,time}=data
 const ticket=await query(db,'DELETE FROM tickets WHERE token=? AND player=? RETURNING *').get(token,id)
 check(ticket&&ticket.level===level&&ticket.week===week,'本局已失效或已跨周')
 const race=weeklyRace(level,week)
 check(Array.isArray(log)&&log.length<=120&&Number.isInteger(time)&&time>0&&time<=race.limit)
 check(now-ticket.started>=time-200&&now-ticket.started<=time+12000,'计时未通过验证')
 for(const move of log){
   check(Array.isArray(move)&&move.length===3&&move[0]<race.limit)
   race.take(...move)
 }
 race.advance(time)
 check(race.lot.reachable(),'出路尚未打通')
 const {score,best,pairs}=race.stats
 const before=await Promise.all(Object.keys(metrics).map(async m=>(await leaders(db,week,level,m)).findIndex(row=>row.player===id)+1))
 await query(db,'INSERT INTO runs(player,week,level,time,score,best,pairs) VALUES(?,?,?,?,?,?,?)').run(id,week,level,Math.round(time/10),score,best,pairs)
 const ranks=await Promise.all(Object.keys(metrics).map(async m=>(await leaders(db,week,level,m)).findIndex(row=>row.player===id)+1))
 return {ranks,before,score}
}
export default {
 async fetch(request,env){
   const path=new URL(request.url).pathname
   if(path==='/api/rank'){
     const headers={'Cache-Control':'no-store'}
     try{
       check(request.method==='POST'&&request.headers.get('content-type')==='application/json')
       check(Number(request.headers.get('content-length'))<60000)
       let body=''
       const decoder=new TextDecoder()
       for await(const chunk of request.body){
         body+=decoder.decode(chunk,{stream:true})
         check(body.length<20000)
       }
       return Response.json(await api(JSON.parse(body),env.DB),{headers})
     }catch(e){
       return Response.json({error:/^[一-鿿]/.test(e.message)?e.message:'请求失败，请重试'},{status:400,headers})
     }
   }
   const key=path==='/'?'/index.html':path
   if(!Object.hasOwn(files,key))return new Response('Not found',{status:404})
   const [type,data]=files[key]
   return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers:{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}})
 }
}
