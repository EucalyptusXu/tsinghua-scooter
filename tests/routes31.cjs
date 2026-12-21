function solve(l,z){
 const c=l.cells,cols=l.cols
 const target=z==='西门'?0:z==='楼间'?8:16
 let best=-1e6,move
 for(let i=0;i<c.length;i++){
  if(c[i]==null)continue
  for(let j=i+1;j<c.length;j++){
   if(c[i]!==c[j]||!l.link(i,j))continue
   const m=c[i]
   c[i]=c[j]=null
   let left=l.blockers(z)
   c[i]=c[j]=m
   if(left===0)return [i,j]
   const rank=-100*(left??300)+[i,j].reduce((s,x)=>s+(x===l.start||x===l.exit?28:0)-Math.abs(target+.5-x%cols),0)
   if(rank>best){move=[i,j];best=rank}
  }
 }
 return move
}
const assert=require('node:assert/strict')
const {parking,routeSeeds}=require('../game/links.js')
const seeds=routeSeeds['18x21']
assert.equal(new Set(seeds).size,64)
const stats=seeds.map((seed,i)=>['西门','楼间','东门'].map(z=>{
 const l=parking(18,21,0,false,true,seed,'南门',()=>0)
 let n=0
 while(l.blockers(z)>0){
   const [a,b]=solve(l,z)
   assert(l.link(a,b))
   l.cells[a]=l.cells[b]=null
   assert(++n<=85)
 }
 assert(n>=45&&l.blockers(z)===0)
 return n
}))
stats.forEach((steps,i)=>{
 const best=Math.min(...steps)
 assert(best<=60)
 if(i%4!==3)assert.equal(steps[i%4],best)
})
console.log(JSON.stringify(stats))
