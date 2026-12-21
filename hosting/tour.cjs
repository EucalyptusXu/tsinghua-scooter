// Shared by the SQLite server and the hosted worker. The worker embeds the
// same deal pools used by the browser. The client never supplies its score.
function verifyTour(stages,hard,layered=false){
 const {parking:deal,routeSeeds:normal,multiplier:rate}=typeof module==='undefined'?tourRules:require('../game/links.js')
 const hardPool=typeof module==='undefined'?tourHardSeeds:require('../game/difficulty.js')
 const check=ok=>{if(!ok)throw Error('四关记录校验失败')}
 check(Array.isArray(stages)&&stages.length===4)
 const total={time:0,score:0,pairs:0,best:0}
 const shapes=layered?[40,56,72,84]:hard?[72,124,224,188]:[50,96,160,224]
 const sizes=layered?['5x8','8x9','8x12','10x11']:hard?['12x6 6x12','14x11 12x14','18x16 16x18 14x20','16x18']:['10x5 5x10','14x9 10x13','16x14 14x16 12x18','18x21']
 for(const [i,s] of stages.entries()){
   const {cols,rows,seed,gate,types,log,time,tool}=s
   check(s.stage===i+1&&s.hard===hard&&Number.isInteger(time)&&time>0&&time<=(hard?[70,95,140,165]:[90,120,180,190])[i]*1000)
   check(Number.isInteger(cols)&&Number.isInteger(rows)&&sizes[i].split(' ').includes(cols+'x'+rows))
   check(['东门','西门','南门','北门'].includes(gate))
   const side=i===2&&['东门','西门'].includes(gate)
   const key=side?rows+'x'+cols:cols+'x'+rows
   check((hard?hardPool[(i+1)+'-'+(side?rows:cols)]:normal[(layered?'L':'')+key]).includes(seed))
   const l=deal(cols,rows,0,i===1,i>=2,seed,gate,()=>0,layered?'layers':i===3?'twin':'')
   const c=l.cells
   check(c.filter(x=>x!=null).length===shapes[i])
   check(Array.isArray(types)&&types.length===l.types.length&&new Set(types).size===types.length&&types.every(x=>Number.isInteger(x)&&x>=0&&x<=18))
   l.remap(types)
   check(Array.isArray(log)&&log.length<=900&&[-1,0,1,2,3].includes(tool))
   let combo=0,last=-Infinity,clock=0,budget=0,parade=false,spent=false,exits=0,steps=0,added=0,lastSwap=-Infinity
   const valid=k=>Number.isInteger(k)&&l.bays[k]===true
   for(const row of log){
     check(Array.isArray(row))
     const [op,t,a,b]=row
     check(Number.isFinite(t)&&t>=clock&&t<=time+1)
     clock=t
     if(op==='pair'){
       check(valid(a)&&valid(b))
       const path=l.link(a,b)
       check(path)
       combo=t-last<=3000?combo+1:1
       last=t;steps++
       total.best=Math.max(total.best,combo)
       total.score+=Math.round([100,120,150][path.length-2]*rate(combo))
       total.pairs++
       if(combo===8)budget++
       if(combo===15)budget+=l.dense?2:3
       l.take(a);l.take(b)
     }else if(op==='park'){
       check(layered&&Array.isArray(a)&&a.length===2&&a[0]!==a[1]&&types.includes(b))
       const behind=row[4]
       check(typeof behind==='boolean'&&(!behind||i>0))
       added+=2
       check(added<=[8,14,22,30][i])
       for(const k of a){
         check(valid(k)&&!l.closed.has(k)&&k!==l.start&&k!==l.exit&&!l.back[k].length)
         if(behind){check(c[k]!=null&&c[k]!==b);l.back[k].push(b)}
         else{check(c[k]==null);c[k]=b}
       }
     }else if(op==='swap'){
       check(layered&&i>=2&&valid(a)&&valid(b)&&c[a]!=null&&c[b]!=null&&l.zone(a)===l.zone(b)&&t-lastSwap>=40000)
       lastSwap=t
       ;[c[a],c[b]]=[c[b],c[a]]
     }else if(op==='take'){
       check(layered&&Array.isArray(a)&&a.every(k=>valid(k)&&c[k]!=null))
       if(a.length===1){check(tool===3&&!spent);spent=true}
       else{
         check(a.length===2&&a[0]!==a[1]&&c[a[0]]===c[a[1]])
         if(budget)budget--
         else if(steps>=3&&parade<3)parade++
         else{exits++;check(i>0&&exits<=Math.floor(t/[0,10000,8000,6000][i]))}
       }
       for(const k of a)l.take(k)
     }else if(op==='block'){
       check(i===3&&Array.isArray(a)&&a.length<=1&&a.every(k=>valid(k)&&c[k]==null))
       l.closed.clear();for(const k of a)l.closed.add(k)
     }else if(op==='shuffle'){
       if(b){check(!spent&&tool===2);spent=true}
       else check(!l.pair(true))
       check(typeof a==='string'&&a.length===c.length)
       const next=[...a].map(x=>x==='.'?null:parseInt(x,36))
       check(next.every((v,k)=>v==null||valid(k)&&types.includes(v)))
       const bag=arr=>arr.filter(x=>x!=null).sort().join(',')
       l.spread()
       check(bag(c)===bag(next))
       if(layered)check(next.every((m,k)=>!l.back[k].length||m!=null))
       next.forEach((v,k)=>c[k]=v)
     }else if(op==='change'){
       check(Array.isArray(a)&&a.length>0&&a.length%2===0&&a.length<=64)
       const out=[],into=[],seen=new Set()
       for(let j=0;j<a.length;j+=2){
         const k=a[j],v=a[j+1]
         check(valid(k)&&!seen.has(k));seen.add(k)
         check(!l.back[k].length&&(c[k]==null?v!=null:v==null))
         if(c[k]!=null)out.push(c[k])
         if(v!=null){check(types.includes(v));into.push(v)}
         c[k]=v
       }
       if(out.length===1&&into.length===1){
         const [from,to]=seen
         const dist=Math.abs(from%cols-to%cols)+Math.abs(Math.floor(from/cols)-Math.floor(to/cols))
         check(i>=2&&dist===1&&out[0]===into[0]&&from!==l.start&&from!==l.exit&&to!==l.start&&to!==l.exit)
       }else{
         if(layered)check(out.length===1&&into.length===0&&!l.remaining())
         if(out.length%2){
           if(tool===3&&!spent)spent=true
           else check(!c.some(v=>v!=null))
           out.splice(out.findIndex(x=>out.filter(v=>v===x).length%2),1)
         }
         for(const group of [out,into])for(const v of group)check(group.filter(x=>x===v).length%2===0)
         let removed=out.length/2
         if(removed>budget&&!parade&&steps>=3){parade=true;removed=Math.max(0,removed-3)}
         const reward=Math.min(removed,budget)
         budget-=reward;exits+=removed-reward
         check(exits===0||i===1&&exits<=1+Math.floor(t/4000)||i===3&&exits<=2+Math.floor(t/3000))
       }
     }else check(false)
   }
   check(steps>0&&l.reachable()&&((tool!==2&&tool!==3)||spent))
   total.time+=time
 }
 return total
}
if(typeof module!=='undefined')module.exports=verifyTour
