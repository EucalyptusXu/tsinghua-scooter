// All times below are elapsed play milliseconds, excluding pauses and the shop.
let crowd
const rushNames=['','下课回寝潮','干饭大军','六教上课潮','全校学术报告']
const rushCalls=['','紫荆同学下课回寝啦！','下课铃响，干饭大军来了！','上课铃响，同学们赶往六教！','报告即将开始，师生集中入场！']
function initCrowd(clock=0){
 const n=level-1,h=lot.hard
 crowd={warn:(h?[7,5,4,3]:[10,8,7,5])[n]*1000,
   limit:(h?[10,8,7,6]:[15,12,10,8])[n]*1000,
   cleared:lot.cells.map(()=>-Infinity),next:clock+parkingDelay(),visits:0,added:0,
   size:(h?[6,12,16,20]:[4,6,8,10])[n],max:h?5:3,cool:h?18000:25000,
   count:0,base:clock,grace:clock+8000,safe:0,rest:0,freeze:0,immune:0,
   warning:false,gates:[],actors:[],wave:null,banner:0,blink:false,notes:[]}
 if(!$('#rushMeter')){
   $('.match').insertAdjacentHTML('beforeend','<div id="rushMeter"><strong></strong><div role="progressbar" aria-label="拥堵值" aria-valuemin="0" aria-valuemax="100"><i></i></div></div><div id="campusRadio" role="status"></div>')
   $('#board').insertAdjacentHTML('beforeend','<div id="riders"></div>')
 }
}
function playClock(){return performance.now()-startAt}
function broadcast(text,t,kind='news',ms=2400){
 const node=$('#campusRadio')
 node.textContent=text;node.className=kind
 crowd.banner=t+ms
 const pitches=kind==='alarm'?[587,784,587]:kind==='arrival'?
  [[],[880,1319,880],[659,523,587,392],[392,523,659,784],[523,659,784,1047]][level]:[784,1047]
 crowd.notes=pitches.map((hz,i)=>[t+i*165,hz])
}
function warningOff(){
 const had=crowd.warning
 crowd.warning=false;crowd.gates=[];crowd.blink=false
 if(had&&level===3)drawMini()
 if($('#campusRadio').className==='alarm'){$('#campusRadio').textContent='';crowd.notes=[]}
}
function freeSlots(){
 const {bays,cells,closed,start,exit}=lot
 return bays.flatMap((b,i)=>b&&i!==start&&i!==exit&&!closed.has(i)&&cells[i]==null&&(!lot.layered||playClock()-crowd.cleared[i]>=3000)?[i]:[])
}
function shuffled(list){
 for(let k=list.length-1;k>0;k--){
   const j=rand(k+1);[list[j],list[k]]=[list[k],list[j]]
 }
 return list
}
// Recover one minimum-blocker driving route, even before the road is open.
function priorityRoad(){
 if(road)return road
 const {start,exit,cols,cells,bays,closed}=lot
 const cost=cells.map(()=>Infinity),prev=[],queue=[start]
 cost[start]=0
 while(queue.length){
   const a=queue.shift()
   for(const b of [a-cols,a+cols,a-1,a+1]){
     if(!bays[b]||closed.has(b)||Math.abs(a%cols-b%cols)>1)continue
     const d=cost[a]+Number(cells[b]!=null)+lot.back[b].length
     if(d>=cost[b])continue
     cost[b]=d;prev[b]=a;queue.push(b)
   }
 }
 const path=[]
 for(let i=exit;i!=null;i=prev[i])path.push(i)
 return path
}
function chooseGates(){
 const free=freeSlots(),gates=shuffled(Object.keys(gateColors).filter(g=>g!=='楼间'))
 const count=g=>free.filter(i=>lot.zone(i)===g).length
 return gates.sort((a,b)=>Math.min(crowd.size/2,count(b))-Math.min(crowd.size/2,count(a))).slice(0,2)
}
function waveSlots(){
 const path=priorityRoad(),cols=lot.cols
 const distance=i=>Math.min(...path.map(j=>Math.abs(i%cols-j%cols)+Math.abs(Math.floor(i/cols)-Math.floor(j/cols))))
 const free=shuffled(freeSlots()).filter(i=>level!==3||crowd.gates.includes(lot.zone(i)))
 const count=Math.min(crowd.size,free.length-free.length%2,lot.layered?parkingRoom():Infinity)
 const picked=[]
 for(let k=0;k<count;k++){
   const gate=crowd.gates[k%2]
   let choices=gate?free.filter(i=>lot.zone(i)===gate):free
   if(!choices.length)choices=free
   if(k%4===0||k%4===3){
     const nearest=Math.min(...choices.map(distance))
     choices=choices.filter(i=>distance(i)===nearest)
   }
   const i=choices[rand(choices.length)]
   free.splice(free.indexOf(i),1);picked.push(i)
 }
 return picked
}
function bayPoint(i){return [i%lot.cols+.5,Math.floor(i/lot.cols)+.5]}
function approaches(i){
 const [x,y]=bayPoint(i),{cols:c,rows:r,depth:d,wing:w}=lot
 const near=x<c/2
 if(level===1)return [[near?-2:c+2,y],[c/2,-.8]]
 if(level===2)return [y<d?[near?-2:c+2,y]:[x,r+2],[c/2,d-.5]]
 const zone=lot.zone(i)
 if(zone==='楼间')return [[x,y<r/2?-2:r+2],[near?c/2-1:c/2+1,r/2]]
 if(zone==='北门')return [[x,-2],[lot.layered&&lot.twin?(near?3:7):lot.dense?(near?5:13):lot.twin?(near?4.5:11.5):c/2,d-(lot.layered?lot.hallRows:lot.dense?12:lot.twin?9:lot.hallRows)]]
 if(zone==='南门')return [[x,r+2],[lot.layered&&lot.twin?(near?3:7):lot.dense?(near?5:13):lot.twin?(near?4.5:11.5):c/2,d]]
 return [[near?-2:c+2,y],[near?w:c-w,r/2]]
}
function actor(i,model,t,j){
 const [edge,door]=approaches(i)
 const node=document.createElement('div')
 node.className='rushRider'
 node.innerHTML=student(1+j%2)+(model==null?'':bike([model,0]))
 $('#riders').append(node)
 const a={node,edge,door,pos:bayPoint(i),i,t,phase:'ride'}
 crowd.actors.push(a)
 return a
}
function positionRider(a,from,to,p){
 const x=from[0]+(to[0]-from[0])*p,y=from[1]+(to[1]-from[1])*p
 a.current=[x,y]
 a.node.style.left=x/lot.cols*100+'%'
 a.node.style.top=y/lot.rows*100+'%'
 a.node.style.transform='translate(-50%,-50%) scaleX('+(to[0]>from[0]?-1:1)+')'
}
function turnAway(a,t){
 if(!a.current){a.node.remove();a.phase='done';return}
 a.phase='return';a.t=t;a.pos=a.current
}
function divertWave(t){
 if(!crowd.wave)return
 for(const a of crowd.actors)if(a.phase==='ride')turnAway(a,t)
 crowd.wave=null
}
function stopIncoming(t){
 divertWave(t)
 if(trip?.inward){
   for(const [j,r] of trip.riders.entries()){
     const a=actor(trip.ids[j],trip.model,t,j)
     a.current=[parseFloat(r.el.style.left)*lot.cols/100,parseFloat(r.el.style.top)*lot.rows/100]
     turnAway(a,t)
   }
   resetTraffic();nextTrip=t+3500
 }
}
function crowdRoad(before){
 const t=playClock()
 if(!before&&road){
   crowd.safe=level===1?Infinity:t+10000
   crowd.base=t;warningOff();stopIncoming(t)
   if(lot.layered&&moving)resetMove()
 }else if(before&&!road){
   crowd.safe=0
   broadcast('又堵上了！',t)
 }
 if(emptyLot())divertWave(t)
}
function protectParking(t){
 crowd.base=t;warningOff();stopIncoming(t)
 if(lot.twin&&['上课高峰','奶蛙车聚会'].includes(challenge.warning?.name)){
   challenge.warning=null;challenge.next=t+3500
 }
}
function comboTraffic(t){
 const c=crowd
 c.base=t
 if(c.warning)broadcast('危机解除 · 继续加油！',t,'news',1450)
 warningOff()
 if(combo===5){
   frogReact('streak',t)
   c.freeze=t+5000;broadcast('5 连击 · 拥堵暂停 5 秒',t)
 }else if(combo===10){
   const seconds=lot.dense?8:10
   frogReact('immune',t)
   c.immune=t+seconds*1000;divertWave(t);broadcast('10 连击 · 人潮免疫 '+seconds+' 秒',t)
 }else if(combo===8||combo===15){
   const count=combo===8?1:lot.dense?2:3
   let left=0
   for(let j=0;j<count;j++){
     const ids=shuffled(lot.cells.flatMap((m,i)=>m!=null&&i!==moving?.from&&i!==selected&&!cell(i).classList.contains('clue')?[i]:[]))
     const a=ids.find(i=>ids.some(b=>i!==b&&lot.cells[i]===lot.cells[b]))
     if(a==null)break
     const b=ids.find(i=>i!==a&&lot.cells[i]===lot.cells[a])
     for(const i of [a,b]){
       const rider=actor(i,lot.cells[i],t,left++)
       rider.phase='return'
     }
     rideAway([a,b])
   }
   broadcast(combo+' 连击 · 校园畅通，'+left+' 辆车离开',t)
 }
}
function launchWave(t){
 const c=crowd,ids=waveSlots()
 // Students without parking spaces walk in from the edge of the campus.
 if(ids.length<c.size){
   const lanes=shuffled(lot.bays.flatMap((b,i)=>b&&(!c.gates.length||c.gates.includes(lot.zone(i)))?[i]:[]))
   for(let j=0;j<Math.min(10,c.size-ids.length,lanes.length);j++){
     const a=actor(lanes[j],null,t+j*155,j)
     a.phase='walk';a.node.classList.add('walking')
     a.pos=a.edge.map((v,k)=>v*.64+a.door[k]*.36)
   }
 }
 c.base=t;warningOff()
 c.count++;c.rest=t+c.cool
 frogReact('rush',t)
 if(!ids.length){
   broadcast(rushCalls[level]+' · 步行入场',t,'arrival',2800)
   return
 }
 sendRiders(ids,t)
 broadcast(rushCalls[level]+' · '+ids.length+' 辆',t,'arrival',3200)
}
function sendRiders(ids,t,regular=false,behind=false){
 const wave=crowd.wave={groups:[],parked:0,regular}
 for(let i=0;i<ids.length;i+=2){
   const options=lot.types.filter(m=>!behind||!ids.some(k=>lot.cells[k]===m))
   const model=options[rand(options.length)]
   const due=lot.layered?t+1250+i*245:t+1800+(i%6)*410
   const team=ids.slice(i,i+2).map((id,j)=>actor(id,model,due-(lot.layered?1120:1550)+j*110,i+j))
   wave.groups.push({model,due,team,behind,front:team.map(a=>lot.cells[a.i])})
 }
}
function parkPair(group,t){
 const {model,team}=group,ids=team.map(a=>a.i)
 const clues=lot.cells.flatMap((_,i)=>cell(i).classList.contains('clue')?[i]:[])
 if(clues.length===1&&selected!=null)clues.push(selected)
 const ready=i=>!lot.closed.has(i)&&(!lot.layered||t-crowd.cleared[i]>=3000)
 let ok=ids.every(ready)&&!badgeActive(t)&&t>=crowd.safe
 if(group.behind){
   ok=ok&&ids.every((i,j)=>lot.cells[i]===group.front[j]&&lot.cells[i]!=null&&!lot.back[i].length&&i!==selected&&!clues.includes(i))
   if(ok)for(const i of ids)lot.back[i].push(model)
 }else if(ok&&ids.every(i=>lot.cells[i]==null)){
   for(const i of ids)lot.cells[i]=model
   ok=!!lot.pair(true)&&(clues.length!==2||!!lot.link(...clues))
   if(!ok)for(const i of ids)lot.cells[i]=null
 }else ok=false
 if(!ok){team.forEach(a=>turnAway(a,t));return}
 if(lot.layered){
   crowd.added+=2
   if(trace){
     logTour('park',ids,model,group.behind)
     for(const i of ids)trace.cells[i]=lot.cells[i]
   }
 }
 crowd.wave.parked+=2
 for(const a of team){
   cell(a.i).outerHTML=tileHTML(lot.cells[a.i],a.i)
   a.phase='walk';a.t=t;a.node.classList.add('walking')
   a.node.querySelector('svg').remove()
 }
 update()
}
function animateRush(t){
 const c=crowd,w=c.wave
 if(w){
   for(const g of w.groups)if(!g.finished&&t>=g.due){
     g.finished=true;parkPair(g,t)
   }
   if(w.groups.every(g=>g.finished)){
     c.wave=null
     if(w.regular){
       if(w.parked)frogReact('arrival',t)
       else message('还好，骑走了！')
     }
     else broadcast('人潮散去 · '+w.parked+' 辆车停入',t,'news',1550)
   }
 }
 c.actors=c.actors.filter(a=>{
   if(a.phase==='done')return false
   const dt=t-a.t
   if(dt<0)return true
   a.node.style.visibility='visible'
   if(a.phase==='ride'){
     positionRider(a,a.edge,a.pos,1-(1-Math.min(1,dt/(lot.layered?1010:1400)))**2)
     return true
   }
   const walk=a.phase==='walk',f=dt/(walk?1650:1150)
   if(f>=1){a.node.remove();return false}
   positionRider(a,a.pos,walk?a.door:a.edge,walk?f:f*f)
   if(walk)gait(a.node.firstChild,dt,true,-1)
   a.node.style.opacity=Math.min(1,(1-f)*4)
   return true
 })
}
function crowdTick(t){
 const c=crowd
 animateRush(t)
 const label=$('#rushMeter strong'),meter=$('#rushMeter div')
 if(t>=c.banner)$('#campusRadio').textContent=''
 while(c.notes.length&&c.notes[0][0]<=t)ping(c.notes.shift()[1],.22)
 const left=end=>Math.ceil((end-t)/1000)+'秒'
 const quiet=Math.max(c.base,c.grace,c.safe,c.rest,c.freeze,c.immune,badgeEnd)
 const idle=Math.max(0,t-quiet)
 let text,percent=0
 if(emptyLot()||road&&level===1)text='路通啦'
 else if(badgeActive(t))text='名牌 '+left(badgeEnd)
 else if(c.wave)text='人潮入场'
 else if(t<c.safe)text='保护 '+left(c.safe)
 else if(t<c.immune)text='免疫 '+left(c.immune)
 else if(t<c.freeze)text='冻结 '+left(c.freeze)
 else if(c.count>=c.max||lot.layered&&!parkingRoom())text='人潮已结束'
 else if(t<c.grace)text='观察 '+left(c.grace)
 else if(t<c.rest)text='冷却 '+left(c.rest)
 else{
   percent=Math.min(100,Math.floor(idle/c.limit*100))
   text='拥堵 '+percent+'%'
   if(idle>=c.warn&&!c.warning){
     c.warning=true
     if(level===3)c.gates=chooseGates()
     broadcast((c.gates.join('、')||rushNames[level])+' · 快消一对！',t,'alarm',c.limit-idle+100)
   }
   if(c.warning&&level===3&&c.blink!==(Math.floor(t/350)%2===0)){
     c.blink=!c.blink;drawMini()
   }
   if(idle>=c.limit&&!moving&&!trip&&(!lot.layered||parkingRoom()>0)){
     launchWave(t)
     text=c.wave?'人潮入场':'车位已满'
     percent=0
   }
 }
 if(label.textContent!==text)label.textContent=text
 meter.firstElementChild.style.width=percent+'%'
 meter.setAttribute('aria-valuenow',percent)
 $('#rushMeter').classList.toggle('danger',c.warning)
}

// Regular traffic shares the same clock, parking budget and reservations as
// idle waves. A visit can add one pair, never an unbounded stream of bikes.
function parkingDelay(){
 return [0,18000,10000,8000,6000][level]+rand([0,7001,5001,4001,4001][level])
}
function parkingRoom(){return Math.max(0,[0,8,14,22,30][level]-crowd.added)}
function layerTick(t){
 const c=crowd
 if(lot.twin&&challenge.closure&&t>=challenge.closure.end){
   const i=challenge.closure.i
   challenge.closure=null;lot.closed.clear();cell(i).outerHTML=tileHTML(null,i);update()
 }
 if(lot.twin&&challenge.warning){
   if(road&&t<c.safe){challenge.warning=null;return}
   if(t<challenge.warning.at||c.wave)return
   temporaryBlock(challenge.warning.kind,t)
   challenge.warning=null
   if(challenge.closure)message('借过一下，十秒就走！')
   return
 }
 if(moving){moveTick(t);return}
 if(c.wave||c.warning||emptyLot()||t<c.safe||t<c.next||t<c.immune||t<c.freeze)return
 c.next=t+parkingDelay()
 const visit=++c.visits
 const available=i=>i!==lot.start&&i!==lot.exit&&i!==selected&&t-c.cleared[i]>=3000&&!cell(i).classList.contains('clue')
 const ids=shuffled(lot.cells.flatMap((m,i)=>m!=null&&available(i)?[i]:[]))
 if(level>=3&&visit%5===3&&!road){
   nextMove=0;moveTick(t)
   if(moving)return
 }
 if(lot.twin&&visit%6===5&&!challenge.closure){
   const kind=rand(2)?5:6
   challenge.warning={kind,at:t+3000}
   message('3 秒后有'+streets[kind],3000)
   return
 }
 if(level>=3&&visit%7===0&&selected==null&&!$('.clue')){
   const a=ids[0],b=ids.find(k=>lot.zone(k)===lot.zone(a)&&lot.cells[k]!==lot.cells[a])
   if(b!=null){
     const swap=()=>{[lot.cells[a],lot.cells[b]]=[lot.cells[b],lot.cells[a]]}
     swap()
     if(lot.pair(true)){
       if(trace){logTour('swap',a,b);for(const i of [a,b])trace.cells[i]=lot.cells[i]}
       for(const i of [a,b])cell(i).outerHTML=tileHTML(lot.cells[i],i)
       update();frogReact('swap',t);return
     }
     swap()
   }
 }
 const free=shuffled(freeSlots()),single=ids.filter(i=>!lot.back[i].length)
 const behind=level>1&&single.length>=2&&(free.length<2||visit%4===0)
 if((level===1||visit%4!==2)&&parkingRoom()&&!badgeActive(t)&&(behind||free.length>=2)){
   // Aim one of the two arrivals near a likely exit route.
   const pool=behind?single:free,path=new Set(priorityRoad())
   const first=pool.find(i=>path.has(i))??pool[0]
   sendRiders([first,pool.find(i=>i!==first)],t,true,behind)
   return
 }
 if(level===1||visit%4!==2)return
 const a=ids.find(k=>ids.some(i=>i!==k&&lot.cells[k]===lot.cells[i]))
 if(a==null)return
 const b=ids.find(i=>i!==a&&lot.cells[i]===lot.cells[a])
 for(const i of [a,b])actor(i,lot.cells[i],t,0).phase='return'
 rideAway([a,b]);recover();update();frogReact('leave',t)
}
