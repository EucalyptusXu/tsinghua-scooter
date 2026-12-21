const assert=require('node:assert/strict')
const race=require('../game/race.js')
const current=Math.floor((Date.now()+28800000-345600000)/604800000)
for(let week=current-1;week<=current+2;week++){
 for(let n=1;n<=4;n++){
   const a=race(n,week),b=race(n,week),{lot}=a
   assert.deepEqual(lot.cells,b.lot.cells)
   let t=0
   while(!lot.reachable()){
     t+=1400
     assert(t<a.limit)
     // The display refresh rate must not change the server replay.
     for(let i=t-1300;i<=t;i+=100)a.advance(i)
     if(lot.reachable()){b.advance(t);break}
     const pair=lot.pair()
     a.take(t,...pair);b.take(t,...pair)
     assert.deepEqual(a.stats,b.stats)
     assert.deepEqual(lot.cells,b.lot.cells)
     assert.deepEqual(lot.closed,b.lot.closed)
   }
   assert(b.lot.reachable())
   assert.throws(()=>b.advance(t-1))
   assert.throws(()=>b.take(t,lot.start,lot.exit))
   console.log(week,n,a.stats.pairs)
 }
}
