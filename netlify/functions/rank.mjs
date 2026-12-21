import {createHash} from 'node:crypto'
import rankingService from '../../hosting/ranking.cjs'
import weeklyRace from '../../game/race.js'
import postgres from '../../hosting/postgres.mjs'

export const config={path:'/api/rank'}
const {api}=rankingService(weeklyRace,2)
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export default async function rank(request){
 if(request.method!=='POST')return json({error:'请用 POST 请求'},405)
 if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return json({error:'需要 JSON'},415)
 if(Number(request.headers.get('content-length'))>=60000)return json({error:'请求过大'},413)
 let data
 try{
   const body=await request.text()
   if(body.length>=58000)return json({error:'请求过大'},413)
   data=JSON.parse(body)
   if(!data||!/^[a-f0-9]{64}$/.test(String(data.key))||typeof data.key!=='string')throw Error()
 }catch{return json({error:'请求无效'},400)}
 try{
   return json(await postgres.transaction(async client=>{
     // Serialize retries and profile edits for this identity, even across functions.
     await client.query('SELECT pg_advisory_xact_lock(350043,$1)',[createHash('sha256').update(data.key).digest().readInt32BE()])
     return api(data,postgres.storage(client))
   }))
 }catch(e){
   if(/^[一-鿿]/.test(e.message)&&!e.code)return json({error:e.message},400)
   console.error('Leaderboard unavailable',e.code||'configuration or runtime error')
   return json({error:'榜单暂时不可用，请稍后重试'},503)
 }
}
