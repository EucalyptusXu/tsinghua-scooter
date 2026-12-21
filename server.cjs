const http=require('node:http'),path=require('node:path'),fs=require('node:fs')
const {DatabaseSync}=require('node:sqlite')
const {randomUUID,createHash}=require('node:crypto')
const weeklyRace=require('./game/race.js')
const db=new DatabaseSync(process.env.BOARD_DB||'rankings.sqlite')
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY,secret TEXT UNIQUE,name TEXT,school TEXT,avatar INTEGER,ride INTEGER,title TEXT,unlocks INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY,player INTEGER,week INTEGER,level INTEGER,time INTEGER,score INTEGER,best INTEGER,pairs INTEGER);
 CREATE INDEX IF NOT EXISTS board ON runs(week,level,player);
 CREATE TABLE IF NOT EXISTS tickets(token TEXT PRIMARY KEY,player INTEGER,week INTEGER,level INTEGER,started INTEGER);`)
const q=sql=>db.prepare(sql)
const weekOf=ms=>Math.floor((ms+8*3600000-4*86400000)/604800000)
const metrics={time:'time ASC,pairs ASC',score:'score DESC,time ASC',best:'best DESC,score DESC',pairs:'pairs ASC,time ASC'}
const honors=['早八特种兵','清华消消王','手速天花板','清华最强大脑']
const check=(ok,msg='请求无效')=>{if(!ok)throw Error(msg)}
function leaders(week,level,metric){
 const order=metrics[metric]
 return q(`WITH ranked AS (SELECT *,row_number() OVER(PARTITION BY player ORDER BY ${order},id) AS rn FROM runs WHERE week=? AND level=?)
 SELECT player, name,school,avatar,ride,title,time,score,best,pairs FROM ranked r JOIN players p ON p.id=r.player WHERE rn=1 ORDER BY ${order},r.id`).all(week,level)
}
function api(data){
 const {action,level,key}=data,now=Date.now(),week=weekOf(now)
 check(typeof key==='string'&&/^[a-f0-9]{64}$/.test(key))
 const hash=createHash('sha256').update(key).digest('hex')
 let p=q('SELECT * FROM players WHERE secret=?').get(hash)
 const imported=Number.isInteger(data.unlocked)?data.unlocked&15:0
 if(!p){
   q('INSERT INTO players(secret,unlocks) VALUES(?,?)').run(hash,imported)
   p=q('SELECT * FROM players WHERE secret=?').get(hash)
 }else if(imported&~p.unlocks){
   p.unlocks|=imported;q('UPDATE players SET unlocks=? WHERE id=?').run(p.unlocks,p.id)
 }
 const id=p.id
 delete p.secret
 const earned=['清华园骑士']
 for(const [k,m] of Object.keys(metrics).entries()){
   if(q(`WITH winners AS (SELECT player,row_number() OVER(PARTITION BY week,level ORDER BY ${metrics[m]},id) AS pos FROM runs WHERE week<?) SELECT 1 FROM winners WHERE pos=1 AND player=? LIMIT 1`).get(week,id))earned.push(honors[k])
 }
 if(action==='profile'){
   const {name,school,ride,title,avatar}=data
   check(typeof name==='string'&&[...name.trim()].length>=2&&[...name.trim()].length<=12,'昵称需要 2～12 个字')
   check(typeof school==='string'&&school.length<=32&&!/[<>\x00-\x1f]/.test(name+school),'请检查昵称与学院')
   check(earned.includes(title)&&[0,9,10,11,12,13,14,15,16].includes(avatar)&&[0,1,2,3,4,9,10,11,12,13,14,15,16].includes(ride))
   q('UPDATE players SET name=?,school=?,avatar=?,ride=?,title=? WHERE id=?').run(name.trim(),school.trim(),avatar,ride,title,id)
   return {saved:true}
 }
 check([1,2,3,4].includes(level))
 const unlocked=p.unlocks&(1<<(level-1))
 if(action==='board'){
   const metric=data.metric
   check(Object.hasOwn(metrics,metric))
   const period=data.period??week
   check(Number.isInteger(period)&&period<=week)
   const weeks=q('SELECT DISTINCT week FROM runs WHERE level=? AND week<? ORDER BY week DESC').all(level,week).map(r=>r.week)
   const rows=unlocked?leaders(period,level,metric):[]
   const records=q('SELECT min(time) time,max(score) score,max(best) best,min(pairs) pairs FROM runs WHERE player=? AND level=?').get(id,level)
   return {week,period,weeks,profile:p,earned,rows,records}
 }
 check(unlocked&&p.name,'请先通关并创建身份')
 if(action==='begin'){
   const token=randomUUID()
   q('DELETE FROM tickets WHERE player=? OR started<?').run(id,now-300000)
   q('INSERT INTO tickets VALUES(?,?,?,?,?)').run(token,id,week,level,now)
   return {week,token}
 }
 check(action==='finish')
 const {token,log,time}=data
 const ticket=q('DELETE FROM tickets WHERE token=? AND player=? RETURNING *').get(token,id)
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
 const before=Object.keys(metrics).map(m=>leaders(week,level,m).findIndex(row=>row.player===id)+1)
 q('INSERT INTO runs(player,week,level,time,score,best,pairs) VALUES(?,?,?,?,?,?,?)').run(id,week,level,Math.round(time/10),score,best,pairs)
 const ranks=Object.keys(metrics).map(m=>leaders(week,level,m).findIndex(row=>row.player===id)+1)
 return {ranks,before,score}
}
const root=path.resolve(__dirname,'game')
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png'}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
   const url=new URL(req.url,'http://local')
   if(url.pathname==='/api/rank'){
     res.setHeader('Content-Type','application/json;charset=utf-8')
     check(req.method==='POST'&&req.headers['content-type']==='application/json')
     let body=''
     req.setEncoding('utf8')
     for await(const chunk of req){body+=chunk;check(body.length<20000)}
     return res.end(JSON.stringify(api(JSON.parse(body))))
   }
   const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname))
   const type=mime[path.extname(file)]
   if(!type||!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
   res.setHeader('Content-Type',type)
   fs.createReadStream(file).pipe(res)
 }catch(e){
   res.writeHead(400);res.end(JSON.stringify({error:/^[\u4e00-\u9fff]/.test(e.message)?e.message:'请求失败，请重试'}))
 }
}).listen(Number(process.env.PORT||3000),'0.0.0.0')
