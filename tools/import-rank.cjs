// Trusted operator only. Read a private D1 JSON snapshot or the local server's SQLite file.
const fs=require('node:fs')
const transaction=async fn=>(await import('../hosting/postgres.mjs')).transaction(fn)
const tables={
 players:'id secret name school avatar ride title unlocks',
 runs:'id player week level time score best pairs receipt',
 tickets:'token player week level started'
}
function snapshot(file){
 if(!file)throw Error('需要提供私有快照路径')
 if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'))
 const db=new (require('node:sqlite').DatabaseSync)(file,{readOnly:true})
 try{return Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t).all()]))}
 finally{db.close()}
}
async function migrate(data){
 return transaction(async c=>{
   await c.query('LOCK TABLE players,runs,tickets IN ACCESS EXCLUSIVE MODE')
   const counts={}
   for(const [table,fields] of Object.entries(tables)){
     if(!Array.isArray(data[table]))throw Error('缺少 '+table)
     const keys=fields.split(' '),params=keys.map((_,i)=>'$'+(i+1)).join(',')
     counts[table]=0
     for(const row of data[table]){
       if(keys.some(k=>!Object.hasOwn(row,k)))throw Error('字段不完整 '+table)
       if(table!=='tickets'&&!(Number.isInteger(row.id)&&row.id>0&&row.id<1000000))throw Error('历史编号超出预留区间')
       if(table==='players'&&!/^[0-9a-f]{64}$/.test(row.secret))throw Error('身份摘要无效')
       if(table==='tickets'&&(Date.now()-row.started>=(row.level>=5?86400000:300000)||
         (await c.query('SELECT 1 FROM runs WHERE receipt=$1',[row.token])).rowCount))continue
       const result=await c.query('INSERT INTO '+table+' ('+keys.join(',')+') VALUES ('+params+') ON CONFLICT DO NOTHING',keys.map(k=>row[k]))
       if(result.rowCount){counts[table]++;continue}
       const existing=(await c.query('SELECT * FROM '+table+' WHERE '+keys[0]+'=$1',[row[keys[0]]])).rows[0]
       if(!existing||keys.some(k=>k==='started'?Number(existing[k])!==Number(row[k]):existing[k]!==row[k]))throw Error('迁移冲突 '+table+'，已回滚，请核对目标库')
     }
   }
   return counts
 })
}
module.exports=migrate
if(require.main===module)Promise.resolve().then(()=>migrate(snapshot(process.argv[2]))).then(console.log).catch(e=>{
 console.error('导入失败',e.code||(/^[一-鿿]/.test(e.message)?e.message:'请检查连接及快照格式'))
 process.exitCode=1
})
