import {createHash} from 'node:crypto'
import {transaction} from '../../hosting/postgres.mjs'
const tables={
 players:'id secret name school avatar ride title unlocks',
 runs:'id player week level time score best pairs receipt',
 tickets:'token player week level started'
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

// One exact private request, limited to this rollout. No generic upload or export.
export default async function load(req){
 if(req.method!=='POST'||Date.now()>1797873521000)return new Response(null,{status:404})
 const body=await req.text()
 if(createHash('sha256').update(body).digest('hex')!=='727f5da127eb9318f89a86189220fcc75236540d91dfa4955948906322e87ab0')return new Response(null,{status:403})
 try{
  const data=JSON.parse(body).rows
  const inserted=await migrate(data)
  const counts=await transaction(async c=>(await c.query('select (select count(*) from players where id<1000000) players,(select count(*) from runs where id<1000000) runs,(select count(*) from tickets where player<1000000) tickets')).rows[0])
  return Response.json({inserted,counts},{headers:{'cache-control':'no-store'}})
 }catch(e){return Response.json({error:e.code||'migration failed'},{status:503})}
}
