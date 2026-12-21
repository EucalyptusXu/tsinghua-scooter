// Run with node tests/layouts.js from the project root.
const assert=require('node:assert/strict')
const rand=n=>Math.floor(Math.random()*n)
const source=require('node:fs').readFileSync('game/links.js','utf8')
const {parking,routeSeeds}=Function('rand',source+';return {parking,routeSeeds}')(rand)
for(const [key,seeds] of Object.entries(routeSeeds)){
 if(key.startsWith("L"))continue // covered by layers.cjs
 const [cols,rows]=key.split('x').map(Number)
 if(key==="18x12")continue // east/west seeds are exercised on the 12x18 board
 const dense=key==="18x21",twin=dense||cols*rows===256,ring=twin||cols*rows===224||key==="12x18",dining=cols*rows===126||cols*rows===130
 const [lo,hi,total]=dense?[45,60,224]:twin?[38,48,156]:ring?[24,32,160]:dining?[17,22,96]:[12,16,50]
 for(const gate of ring&&!twin?["南门","北门","东门","西门"]:["南门"]){
 const pool=["东门","西门"].includes(gate)?routeSeeds[rows+"x"+cols]:seeds
 const steps=pool.map((seed,i)=>{
   const owner=i%17
   const l=parking(cols,rows,owner,dining,ring,seed,gate)
   if(ring&&!twin){
     assert.equal(l.zone(l.start),gate)
     assert.equal(l.zone(l.exit),({东门:"西门",西门:"东门",北门:"南门",南门:"北门"})[gate])
   }
   if(dense){
     assert(l.dense&&!l.hard)
     assert.equal(l.depth,16)
     const costs=['西门','楼间','东门'].map(z=>l.blockers(z))
     assert(costs.every(v=>v>=24))
     assert.equal(l.profile,i%4)
     if(l.profile===3)assert(Math.max(...costs)-Math.min(...costs)<=3)
     else assert(costs.every((v,j)=>j===l.profile||v>=costs[l.profile]+2))
     assert.equal(l.blockers(),Math.min(...costs))
   }
   const cells=l.cells
   assert(!cells.includes(owner))
   if(twin){assert.equal(l.obstacles.size,10);assert.equal(new Set(cells.filter(x=>x!=null)).size,9)}
   assert.equal(cells.filter(m=>m!=null).length,total)
   assert(!cells.some((_,j)=>l.link(l.exit,j)))
   if(ring||dining)assert(!cells.some((_,j)=>l.link(l.start,j)))
   let n=0
   while(!l.reachable()){
     const [a,b]=l.pair()
     assert(l.link(a,b).length<=4)
     cells[a]=cells[b]=null
     assert(++n<=hi)
   }
   assert(n>=lo)
   assert(l.reachable().every(i=>l.bays[i]&&cells[i]==null))
   return n
 })
 console.log(key,gate,steps.length,Math.min(...steps),Math.max(...steps),steps.reduce((a,b)=>a+b)/steps.length)
}
}
