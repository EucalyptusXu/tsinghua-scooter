// Check every canonical layout on all four gate transforms, then exhaust
// each board in a different move order, including single removals and rescues.
const assert=require('node:assert/strict')
const {parking,routeSeeds}=require('../game/links.js')
let state=42
const random=n=>Math.floor(n*((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296))
const routes=[0,0,0]
const lanes=['西门','楼间','东门']
for(const [cols,rows,n,doubles,triples,min,max] of [[5,8,40,6,0,12,16],[8,9,56,16,0,20,26],[8,12,72,24,4,28,36],[10,11,84,38,8,38,48]]){
 const gates=n===72?['南门','北门','东门','西门']:['南门']
 for(const gate of gates){
   const key=['东门','西门'].includes(gate)?'L12x8':'L'+cols+'x'+rows
   const steps=[]
   for(const [j,seed] of routeSeeds[key].entries()){
     const create=()=>parking(cols,rows,j%19,n===56,n>=72,seed,gate,random,'layers')
     const l=create()
     assert.equal(l.cells.filter(x=>x!=null).length,n)
     assert.equal(l.obstacles.size,n===84?10:0)
     assert.equal(l.back.filter(s=>s.length===1).length,doubles)
     assert.equal(l.back.filter(s=>s.length===2).length,triples)
     if(n===72){
       assert.equal(l.zone(l.start),gate)
       assert.equal(l.zone(l.exit),gates[gates.indexOf(gate)^1])
     }
     if(n===84)assert(lanes.every(z=>Number.isInteger(l.blockers(z))))
     let count=0
     while(!l.reachable()){
       const pair=l.pair()
       assert(pair&&l.link(...pair))
       pair.forEach(l.take);count++
       assert.equal(l.remaining(),n+doubles+2*triples-2*count)
       assert.equal(!l.blockers(),!!l.reachable())
     }
     if(n===84)routes[lanes.findIndex(z=>l.blockers(z)===0)]++
     steps.push(count)
     assert(count>=min&&count<=max,key+' '+seed+' '+count)
     const x=create()
     if(j%2)x.take(x.back.findIndex(s=>s.length))
     while(x.remaining()>1){
       const total=x.remaining()
       if(!x.pair(true)||!random(9)){
         x.shuffle()
         assert.equal(x.remaining(),total)
       }
       const pair=x.pair(true)
       assert(pair,key+' '+seed+' deadlock at '+total)
       pair.forEach(x.take)
       assert(!x.back.some((s,k)=>s.length&&x.cells[k]==null))
     }
   }
   console.log(key,gate,steps.length,Math.min(...steps),Math.max(...steps))
 }
}
console.log('west / middle / east',routes)
assert(routes.every(x=>x>0))
