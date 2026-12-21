// Run only in a fresh disposable database, with explicit test opt-in.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import postgres from '../hosting/postgres.mjs'
import migrate from '../tools/import-rank.cjs'
import rank from '../netlify/functions/rank.mjs'
assert.equal(process.env.TEST_POSTGRES,'1')
const count=()=>postgres.transaction(async c=>Number((await c.query('SELECT count(*) FROM players')).rows[0].count))
assert.equal(await count(),0)
const key=crypto.randomBytes(32).toString('hex')
const player={id:7,secret:crypto.createHash('sha256').update(key).digest('hex'),name:'骑士七',school:'',avatar:0,ride:0,title:'清华园骑士',unlocks:15}
const run={id:1,player:7,week:2820,level:5,time:14800,score:12000,best:13,pairs:62,receipt:crypto.randomUUID()}
const backup={players:[player],runs:[run],tickets:[]}
assert.deepEqual(await migrate(backup),{players:1,runs:1,tickets:0})
assert.deepEqual(await migrate(backup),{players:0,runs:0,tickets:0})
await assert.rejects(migrate({...backup,players:[{...player,id:9,secret:'b'.repeat(64)},{...player,name:'冲突'}]}))
assert.equal(await count(),1)
async function call(d,code=200){
 const r=await rank(new Request('https://example.org/api/rank',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key,hard:false,...d})}))
 assert.equal(r.status,code)
 return r.json()
}
const board=await call({action:'tourBoard',metric:'score'})
assert.equal(board.profile.id,7)
assert.equal(board.rows[0].score,12000)
assert(!JSON.stringify(board).includes(player.secret))
const results=await Promise.all([1,2,3].map(()=>call({action:'tourFinish',token:run.receipt})))
assert(results.every(x=>x.row.time===14800))
await call({action:'tourFinish',token:run.receipt,key:'d'.repeat(64)},400)
await call({action:'tourBoard',metric:'unknown'},400)
await call({action:'tourStart',key:'e'.repeat(64)})
assert.ok((await call({action:'tourBoard',metric:'score',key:'e'.repeat(64)})).profile.id>=1000000)
console.log('Postgres migration, conflict rollback, receipt replay, isolation and new IDs OK')
