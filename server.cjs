const http=require('node:http'),path=require('node:path'),fs=require('node:fs')
const {DatabaseSync}=require('node:sqlite')
const weeklyRace=require('./game/race.js')
const db=new DatabaseSync(process.env.BOARD_DB||'rankings.sqlite')
db.exec('PRAGMA journal_mode=WAL')
const migrate=name=>db.exec(fs.readFileSync(path.join(__dirname,'hosting/drizzle',name),'utf8'))
migrate('0000_rank.sql')
if(!db.prepare('PRAGMA table_info(runs)').all().some(c=>c.name==='receipt'))migrate('0001_receipt.sql')
const storage={prepare(sql){
 const q=db.prepare(sql)
 return {bind(...values){return {
   run:()=>q.run(...values), first:()=>q.get(...values), all:()=>({results:q.all(...values)})
 }}}
}}
const {api,check}=require('./hosting/ranking.cjs')(weeklyRace)
const root=path.resolve(__dirname,'game')
const mime={'.mp3':'audio/mpeg','.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png'}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
   const url=new URL(req.url,'http://local')
   if(url.pathname==='/api/rank'){
     res.setHeader('Content-Type','application/json;charset=utf-8')
     check(req.method==='POST'&&req.headers['content-type']==='application/json')
     let body=''
     req.setEncoding('utf8')
     for await(const chunk of req){body+=chunk;check(body.length<58000)}
     return res.end(JSON.stringify(await api(JSON.parse(body),storage)))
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
