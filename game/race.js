// The browser and replay server use the same deal, event clock and scoring.
function weeklyRace(level,week){
 const {parking,routeSeeds,multiplier}=typeof module==='undefined'?raceRules:require('./links.js')
 let state=(week*7919+level*100003)>>>0
 const random=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(n*state/4294967296)}
 const [cols,rows]=[[],[10,5],[14,9],[16,14],[16,16]][level]
 const gate=['北门','南门','东门','西门'][week%4]
 const key=level===3&&week%2===1?'14x16':cols+'x'+rows
 const pool=routeSeeds[key]
 const lot=parking(cols,rows,0,level===2,level>=3,pool[(week+level*19)%pool.length],gate,random)
 const {cells,bays,start,exit,closed}=lot
 const limit=[0,90000,120000,180000,210000][level]
 const plan=level===4?['下课铃','临时施工','上课高峰','同学挪车','快递车占道','奶蛙车聚会']:level===3?['同学挪车']:['下课铃','上课高峰']
 let next=level===1?Infinity:9000,turn=0,untilBlock=0,safe=0,open=false,now=0
 const stats={score:0,combo:0,best:0,pairs:0,last:-Infinity}
 function refresh(){
   const route=!!lot.reachable()
   if(!open&&route&&level===4)safe=now+10000
   open=route
 }
 function event(name){
   if(open&&(level!==4||now<safe)||!cells.some(x=>x!=null))return ''
   let seed=(week*12345+turn*15823+level*99991)>>>0
   const choose=a=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a[Math.floor(a.length*seed/4294967296)]}
   const available=cells.flatMap((v,i)=>bays[i]&&!closed.has(i)&&i!==start&&i!==exit?[i]:[])
   const free=available.filter(i=>cells[i]==null),full=available.filter(i=>cells[i]!=null)
   if(name==='下课铃'){
     const a=choose(full.filter(i=>full.some(j=>i!==j&&cells[j]===cells[i])))
     if(a==null)return ''
     const b=choose(full.filter(i=>i!==a&&cells[i]===cells[a]))
     cells[a]=cells[b]=null
   }else if(name==='同学挪车'){
     const pair=choose(full.flatMap(a=>[a-1,a+1,a-cols,a+cols].filter(b=>free.includes(b)&&Math.abs(a%cols-b%cols)<=1).map(b=>[a,b])))
     if(!pair)return ''
     const [a,b]=pair;cells[b]=cells[a];cells[a]=null
   }else if(!free.length)return ''
   else if(name==='临时施工'||name==='快递车占道'){
     const i=choose(free);closed.add(i)
     if(lot.blockers()==null||!lot.pair(true)){closed.clear();return ''}
     untilBlock=now+10000
   }else{
     if(free.length<2)return ''
     const a=choose(free),b=choose(free.filter(i=>i!==a))
     cells[a]=cells[b]=choose(lot.types.filter(m=>name!=='奶蛙车聚会'||m>=9))
   }
   if(cells.some(v=>v!=null)&&!lot.pair(true))lot.shuffle()
   refresh()
   return name
 }
 function advance(t){
   if(!Number.isInteger(t)||t<now||t>limit)throw Error('时间无效')
   let notice=''
   while(Math.min(next,untilBlock||Infinity)<=t){
     if(untilBlock&&untilBlock<=next){
       now=untilBlock;untilBlock=0;closed.clear();refresh();notice='道路恢复'
     }else{
       now=next
       const name=plan[turn++%plan.length]
       next+=level===3?9500:13000
       notice=event(name)||notice
     }
   }
   now=t
   return notice
 }
 function take(t,a,b){
   advance(t)
   if(!Number.isInteger(a)||!Number.isInteger(b)||!bays[a]||!bays[b])throw Error('车位无效')
   const path=lot.link(a,b)
   if(!path)throw Error('连线无效')
   cells[a]=cells[b]=null
   stats.combo=t-stats.last<=3000?stats.combo+1:1
   stats.last=t;stats.pairs++;stats.best=Math.max(stats.best,stats.combo)
   const gain=Math.round([100,120,150][path.length-2]*multiplier(stats.combo))
   stats.score+=gain
   if(cells.some(m=>m!=null)&&!lot.pair(true))lot.shuffle()
   refresh()
   return {path,gain}
 }
 return {lot,stats,limit,advance,take,status(){
   const name=plan[turn%plan.length],left=Math.ceil((next-now)/1000)
   return {kind:plan[(turn-1)%plan.length]==='临时施工'?6:5,
   text:[open&&safe>now?'保护 '+Math.ceil((safe-now)/1000)+' 秒':'',
     untilBlock?'封路 '+Math.ceil((untilBlock-now)/1000)+' 秒':'',
     left<=3&&next<limit&&(!open||level===4&&next>=safe)?name+' · '+left+' 秒后':''].filter(Boolean).join(' · ')}
 }}
}
if(typeof module!=='undefined')module.exports=weeklyRace
