const assert=require('node:assert/strict')
const {parking}=require('../game/links.js')
let index
const {hardParking,hardLevels}=Function('parking','rand','location',require('node:fs').readFileSync('game/difficulty.js','utf8')+';return {hardParking,hardLevels}')(parking,n=>index%n,{search:''})
for(let n=1;n<=4;n++){
 const steps=[]
 for(const portrait of n===4?[false]:[true,false]){
  for(const gate of n===3?['东门','南门','西门','北门']:['南门']){
   for(index=0;index<32;index++){
    const l=hardParking(n,portrait,index%5,gate)
    assert(l.hard)
    assert.equal(l.cells.filter(m=>m!=null).length,hardLevels[n][0])
    if(n===3)assert.equal(l.zone(l.start),gate)
    assert(!l.cells.some((_,j)=>l.link(l.exit,j)))
    let i=0
    while(!l.reachable()){
      const move=l.pair()
      assert(move)
      for(const j of move)l.cells[j]=null
      i++
    }
    assert(i>=[0,19,25,36,52][n]&&i<=[0,24,34,46,64][n])
    steps.push(i)
   }
  }
 }
 console.log(n,steps.length,Math.min(...steps),Math.max(...steps),steps.reduce((a,b)=>a+b)/steps.length)
}
