// One replay implementation for Node SQLite and the hosted D1 Worker.
function rankingService(weeklyRace,testId=0){
function query(db,sql){
 const stmt=(args)=>db.prepare(sql).bind(...args)
 return {get:(...args)=>stmt(args).first(),all:async(...args)=>(await stmt(args).all()).results,run:(...args)=>stmt(args).run()}
}
const weekOf=ms=>Math.floor((ms+8*3600000-4*86400000)/604800000)
const metrics={time:'time ASC,pairs ASC',score:'score DESC,time ASC',best:'best DESC,score DESC',pairs:'pairs ASC,time ASC'}
const honors=['早八特种兵','清华消消王','手速天花板','清华最强大脑']
const check=(ok,msg='请求无效')=>{if(!ok)throw Error(msg)}
// Legacy single-stage runs keep slots 1..4. Classic, hard and layered campaigns occupy 5, 6 and 7.
async function leaders(db,week,level,metric){
 const order=metrics[metric]
 return await query(db,`WITH ranked AS (SELECT *,row_number() OVER(PARTITION BY player ORDER BY ${order},id) AS rn FROM runs WHERE player<>${testId} AND (? IS NULL OR week=?) AND level=?)
 SELECT player, name,school,avatar,ride,title,time,score,best,pairs FROM ranked r JOIN players p ON p.id=r.player WHERE rn=1 ORDER BY ${order},r.id`).all(week,week,level)
}
async function api(data,db){
 const campaign=data.hard?6:data.layered===true?7:5
 const {action,level,key}=data,now=Date.now(),week=weekOf(now)
 check(typeof key==='string'&&/^[a-f0-9]{64}$/.test(key))
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),b=>b.toString(16).padStart(2,'0')).join('')
 let p=await query(db,'SELECT * FROM players WHERE secret=?').get(hash)
 const imported=Number.isInteger(data.unlocked)?data.unlocked&15:0
 if(!p&&action==='tourBoard'){
   // Browsing alone does not create a player or unlock a stage.
   check(typeof data.hard==='boolean'&&Object.hasOwn(metrics,data.metric))
   return {profile:{id:null},earned:['清华园骑士'],rows:await leaders(db,null,campaign,data.metric),records:{}}
 }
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
   if(await query(db,`WITH winners AS (SELECT player,row_number() OVER(PARTITION BY week,level ORDER BY ${metrics[m]},id) AS pos FROM runs WHERE player<>${testId} AND week<?) SELECT 1 FROM winners WHERE pos=1 AND player=? LIMIT 1`).get(week,id))earned.push(honors[k])
 }
 if(action==='profile'){
   const {name,school,ride,title,avatar}=data
   check(typeof name==='string'&&[...name.trim()].length>=2&&[...name.trim()].length<=12,'昵称需要 2～12 个字')
   check(typeof school==='string'&&school.length<=32&&!/[<>\x00-\x1f]/.test(name+school),'请检查昵称与学院')
   check(earned.includes(title)&&[0,9,10,11,12,13,14,15,16].includes(avatar)&&[0,1,2,3,4,9,10,11,12,13,14,15,16].includes(ride))
   await query(db,'UPDATE players SET name=?,school=?,avatar=?,ride=?,title=? WHERE id=?').run(name.trim(),school.trim(),avatar,ride,title,id)
   return {saved:true}
 }
 if(['tourBoard','tourStart','tourFinish'].includes(action)){
   check(typeof data.hard==='boolean')
   const slot=campaign
   const standings=metric=>leaders(db,null,slot,metric)
   const records=()=>query(db,'SELECT min(time) time,max(score) score,max(best) best,min(pairs) pairs FROM runs WHERE player=? AND level=?').get(id,slot)
   if(action==='tourBoard'){
     check(Object.hasOwn(metrics,data.metric))
     const rows=await standings(data.metric)
     return {profile:p,earned,rows,records:await records()}
   }
   check(id!==testId,'测试身份不参加正式排名')
   if(action==='tourStart'){
     const token=crypto.randomUUID()
     await query(db,'DELETE FROM tickets WHERE level>=5 AND started<?').run(now-86400000)
     await query(db,'INSERT INTO tickets VALUES(?,?,?,?,?)').run(token,id,week,slot,now)
     return {token}
   }
   const {token}=data
   check(typeof token==='string'&&token.length===36)
   const saved=()=>query(db,'SELECT time,score,best,pairs FROM runs WHERE receipt=? AND player=? AND level=?').get(token,id,slot)
   let row=await saved()
   if(!row){
     const ticket=await query(db,'SELECT started FROM tickets WHERE token=? AND player=? AND level=?').get(token,id,slot)
     check(ticket&&now-ticket.started<86400000,'本次挑战已过期')
     const verify=typeof module==='undefined'?verifyTour:require('./tour.cjs')
     const v=verify(data.stages,data.hard,slot===7)
     check(now-ticket.started+10000>=v.time,'用时校验失败')
     await query(db,'INSERT OR IGNORE INTO runs(player,week,level,time,score,best,pairs,receipt) VALUES(?,?,?,?,?,?,?,?)').run(id,week,slot,Math.round(v.time/10),v.score,v.best,v.pairs,token)
     row=await saved()
     check(row,'同步失败')
     await query(db,'DELETE FROM tickets WHERE token=? AND player=?').run(token,id)
   }
   const ranks=await Promise.all(Object.keys(metrics).map(async m=>(await standings(m)).findIndex(r=>r.player===id)+1))
   return {ranks,row}
 }
 check([1,2,3,4].includes(level))
 const unlocked=p.unlocks&(1<<(level-1))
 if(action==='board'){
   const metric=data.metric
   check(Object.hasOwn(metrics,metric))
   const period=data.period??week
   check(Number.isInteger(period)&&period<=week)
   const weeks=(await query(db,`SELECT DISTINCT week FROM runs WHERE player<>${testId} AND level=? AND week<? ORDER BY week DESC`).all(level,week)).map(r=>r.week)
   const rows=unlocked?await leaders(db,period,level,metric):[]
   const records=await query(db,'SELECT min(time) time,max(score) score,max(best) best,min(pairs) pairs FROM runs WHERE player=? AND level=?').get(id,level)
   return {week,period,weeks,profile:p,earned,rows,records}
 }
 check(unlocked&&p.name,'请先通关并创建身份')
 check(id!==testId,'测试身份不参加正式排名')
 if(action==='begin'){
   const token=crypto.randomUUID()
   // A finish request can arrive after another tab has started the next race.
   // Expire only tickets older than the longest race plus its submission grace.
   await query(db,'DELETE FROM tickets WHERE level<=4 AND started<?').run(now-300000)
   await query(db,'INSERT INTO tickets VALUES(?,?,?,?,?)').run(token,id,week,level,now)
   return {week,token}
 }
 check(action==='finish'||action==='receipt')
 const {token,log,time}=data
 check(typeof token==='string'&&token.length===36)
 const receipt=()=>query(db,'SELECT week,score FROM runs WHERE receipt=? AND player=? AND level=?').get(token,id,level)
 const standings=period=>Promise.all(Object.keys(metrics).map(async m=>(await leaders(db,period,level,m)).findIndex(row=>row.player===id)+1))
 async function result(row,before){
   const ranks=await standings(row.week)
   const records=await query(db,'SELECT min(time) time,max(score) score,max(best) best,min(pairs) pairs FROM runs WHERE player=? AND level=?').get(id,level)
   return {ranks,before:before||ranks,score:row.score,records,week:row.week}
 }
 const previous=await receipt()
 if(previous)return result(previous)
 if(action==='receipt')return {pending:true}
 const ticket=await query(db,'SELECT * FROM tickets WHERE token=? AND player=?').get(token,id)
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
 const before=await standings(week)
 // The receipt is committed in the same write as the score. Concurrent retries share one row.
 await query(db,`INSERT OR IGNORE INTO runs(player,week,level,time,score,best,pairs,receipt)
 SELECT player,week,level,?,?,?,?,token FROM tickets WHERE token=? AND player=? AND week=? AND level=?`).run(Math.round(time/10),score,best,pairs,token,id,week,level)
 const saved=await receipt()
 check(saved,'本局已失效，请重新参赛')
 await query(db,'DELETE FROM tickets WHERE token=? AND player=?').run(token,id)
 return result(saved,before)
}
return {api,check}
}
if(typeof module!=='undefined')module.exports=rankingService
