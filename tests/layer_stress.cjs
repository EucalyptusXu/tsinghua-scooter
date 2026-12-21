// Random legal matches, no hints or powerups. Finish the whole lot, but
// distinguish forced shuffles before first exit from optional score play.
const assert=require('node:assert/strict')
const {parking,routeSeeds}=require('../game/links.js')
let state=232
const rand=n=>Math.floor(((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)*n)
for(const [cols,rows,level] of [[5,8,1],[8,9,2],[8,12,3],[10,11,4]]){
 const counts=[]
 const gates=level===3?['东门','西门','南门','北门']:['南门']
 for(const gate of gates){
   const key=gate==='东门'||gate==='西门'?'12x8':cols+'x'+rows
   for(const seed of routeSeeds['L'+key]){
     for(let run=0;run<10;run++){
       const l=parking(cols,rows,rand(19),level===2,level>=3,seed,gate,rand,'layers')
       let opened=false,shuffles=0
       while(l.remaining()){
         const moves=[]
         l.cells.forEach((x,i)=>{
           if(x==null)return
           for(let j=i+1;j<l.cells.length;j++){
             if(l.cells[j]===x&&l.link(i,j))moves.push([i,j])
           }
         })
         const before=l.remaining()
         if(!moves.length){
           if(!opened)shuffles++
           l.shuffle()
           assert.equal(l.remaining(),before)
           assert(l.pair(true),'deadlock '+level+' '+seed+' '+gate+' '+run)
           continue
         }
         moves[rand(moves.length)].forEach(l.take)
         assert.equal(l.remaining(),before-2)
         if(!opened&&l.reachable())opened=true
       }
       assert(opened)
       counts.push(shuffles)
     }
   }
 }
 console.log({level,runs:counts.length,neededShuffle:counts.filter(Boolean).length,max:Math.max(...counts)})
}
