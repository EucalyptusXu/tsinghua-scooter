// Level 4 runs on the pause-adjusted clock shared by the pedestrians.
let challenge
const streets=['绿化带','石墩','施工围栏','棚柱','快递堆','快递车','临时施工']
const symbols=[
 '<rect x="3" y="24" width="42" height="17" rx="5" fill="#c68051"/><path fill="#457d3e" d="M5 33Q-2 7 15 13Q24-4 34 13Q52 9 44 33Z"/><circle cx="19" cy="16" r="10" fill="#85b642"/><path fill="#ffe59c" d="M9 21h5v5H9zm17-6h6v6h-6z"/>',
 '<ellipse cx="24" cy="38" rx="19" ry="5" fill="#70585b"/><circle cx="23" cy="23" r="16" fill="#8797a3"/><circle cx="18" cy="17" r="9" fill="#cfd7d7"/>',
 '<path d="M10 15L6 42M38 15l4 27" stroke="#73412a" stroke-width="5"/><rect x="2" y="10" width="44" height="22" rx="2" fill="#f57928"/><path stroke="#fff6cc" stroke-width="6" d="M4 29l11-16m2 16l11-16m2 16l11-16"/>',
 '<path fill="#45525d" d="M12 42v-6h7V7h10v29h7v6Z"/><path stroke="#ffd751" stroke-width="6" d="M18 29l12-7m-12-3l12-7"/><rect x="6" y="3" width="36" height="7" rx="2" fill="#517593"/>',
 '<path d="M3 41V23h10V6h22v16h10v19Z" fill="#d69047"/><path d="M3 23h42M24 23v18" stroke="#84402b" stroke-width="2"/><path stroke="#ffda89" stroke-width="6" d="M24 7v15m-11 2v16m22 0V24"/>',
 '<rect x="2" y="9" width="27" height="27" rx="3" fill="#f5a728"/><path d="M30 36V15h9l8 11v10Z" fill="#117397"/><path stroke="white" stroke-width="4" d="M6 19h18m-15 7h12"/><circle cx="12" cy="37" r="5"/><circle cx="37" cy="37" r="5"/>',
 '<path fill="#f3592c" d="M5 43v-5h5L21 5h6l11 33h5v5Z"/><path stroke="#fff" stroke-width="5" d="M18 20h12M14 31h20"/>'
]
function obstacleHTML(i){
 const kind=lot.closed.has(i)?challenge.closure.kind:lot.obstacles.get(i)
 return `<div class="outside barrier ${kind>4?'temporary':''}" ${boardLabel(streets[kind],'title')}><svg viewBox="0 0 48 48" role="img" ${boardLabel(streets[kind])}>${symbols[kind]}</svg></div>`
}
function closedLane(){
 if(!lot.dense||!lot.closed.size)return ''
 const lane=['西门','楼间','东门'].find(zone=>lot.blockers(zone)==null)
 return lane?lane.replace('门','边')+'封了，换条路！':''
}
function setupChallenge(){
 const {start,exit,dx,dy,variant}=lot
 const end=lot.dense?[0,dy]:[[0,-1],[0,1],[1,0],[-1,0]][variant]
 const point=(i,x,y)=>[i%lot.cols+.5+x,Math.floor(i/lot.cols)+.5+y]
 lot.origin=point(start,dx,dy)
 lot.destination=point(exit,...end)
 for(const [node,p] of [[$('#mine'),lot.origin],[$('#exit'),lot.destination]]){
   node.style.left=p[0]*100/lot.cols+'%';node.style.top=p[1]*100/lot.rows+'%'
 }
 $('#mine').dataset.door=lot.dense?(dy<0?'南门':'北门'):['南门','北门','东门','西门'][variant]
 if(!lot.dense&&variant>=2)$('#exit').classList.add('sideExit')
 $('#exit span').textContent=lot.dense?(dy<0?'↑':'↓'):['↑','↓','→','←'][variant]
 $('.match').insertAdjacentHTML('beforeend','<div id="signal" role="status"></div>')
 $('#percent').setAttribute('aria-label','一键全景')
 $('#percent').title='一键全景'
 challenge={intro:lot.dense?(dy<0?'出口在北边！':'出口在南边！'):['西翼出发 · 东北出口','东翼出发 · 西南出口','楼间出发 · 东侧出口','楼间出发 · 西侧出口'][variant],safe:0,next:4500,queue:[],warning:null,closure:null,frog:false}
}
function centerMap(x,y,factor){
 resizeBoard(factor)
 const b=$('#board').getBoundingClientRect(),v=$('#view').getBoundingClientRect()
 dragX+=v.width/2-b.left-b.width*x/lot.cols
 dragY+=v.height/2-b.top-b.height*y/lot.rows
 resizeBoard(zoom)
}
function focusCar(){
 const board=$('#board').getBoundingClientRect()
 // Keep the smaller cell dimension usable on short landscape screens.
 const factor=Math.max(innerWidth<600?1.5:1.32,(Math.min(innerWidth,innerHeight)<=600?40:34)*zoom/Math.min(board.width/lot.cols,board.height/lot.rows))
 centerMap(...lot.origin,factor)
}
function focusPair([a,b]){
 const [x,y]=xy(a),[u,v]=xy(b)
 const factor=Math.min(zoom,1350/(Math.abs(x-u)+120),1350/(Math.abs(y-v)+120))
 centerMap((x+u)/200,(y+v)/200,Math.max(1,factor))
}
function roadChanged(before){
 if(!before&&road){
   const clock=performance.now()-startAt
   challenge.safe=clock+10000
   challenge.next=challenge.safe-3000
   challenge.secondWave=false
   challenge.warning=null
   resetTraffic();resetMove()
 }else if(before&&!road){
   challenge.safe=0
 }
}
function temporaryBlock(kind,clock){
 const marked=lot.cells.flatMap((_,i)=>cell(i).classList.contains('clue')?[i]:[])
 if(marked.length===1&&selected!=null)marked.push(selected)
 const spaces=lot.bays.flatMap((ok,i)=>ok&&lot.cells[i]==null&&i!==lot.start&&i!==lot.exit?[i]:[])
 const candidates=(road?[...road.slice(1,-1),...spaces]:spaces).filter(i=>!lot.layered||clock-crowd.cleared[i]>=3000)
 for(const i of candidates){
   lot.closed.add(i)
   const safe=lot.blockers()!=null&&lot.pair(true)&&(marked.length!==2||lot.link(...marked))
   if(!safe){lot.closed.clear();continue}
   challenge.closure={kind,i,end:clock+10000}
   cell(i).outerHTML=obstacleHTML(i)
   update()
   frogReact(kind===5?'truck':'works',clock)
   return
 }
}
function runEvent(name,clock){
 const s=challenge
 s.frog=name==='奶蛙车聚会'
 s.secondWave=false
 if(name==='临时施工'||name==='快递车占道'){
   temporaryBlock(name==='临时施工'?6:5,clock)
 }else if(name==='同学借道'){
   nextMove=0;moveTick(clock)
 }else{
   arriving=name!=='下课铃'
   if(!(arriving&&badgeActive(clock))&&curbPairs(arriving).length){
     if(!arriving)ping(1100,.4)
     beginTrip(clock)
     s.secondWave=name==='下课铃'||s.frog
   }
 }
 s.next=clock+8000+rand(2500)
}
function challengeTick(clock){
 const s=challenge
 const notice=$('#signal')
 if(s.closure&&clock>=s.closure.end){
   const i=s.closure.i
   s.closure=null;lot.closed.clear()
   cell(i).outerHTML=tileHTML(null,i);update()
 }
 const left=Math.ceil((s.safe-clock)/1000)
 const protectedRoad=road&&left>0
 if(emptyLot()){
   notice.textContent=''
   return
 }
 if(crowd?.wave){
   setCopy(notice,s.closure?streets[s.closure.kind]+' · '+Math.ceil((s.closure.end-clock)/1000)+' 秒':'')
   return
 }
 if(!s.warning&&clock>=s.next&&!trip&&!moving&&(!s.closure||s.closure.end<=clock+3000)){
   if(!s.queue.length)s.queue=['下课铃','快递车占道','上课高峰','同学借道','临时施工','奶蛙车聚会']
   let name
   if(road&&s.safe){
     name=!badgeActive(clock)&&curbPairs(true).some(o=>o.ids.some(i=>road.includes(i)))?'上课高峰':'快递车占道'
   }else{
     const idx=s.queue.length===6?0:rand(s.queue.length)
     name=s.queue.splice(idx,1)[0]
   }
   if(badgeActive(clock)&&['上课高峰','奶蛙车聚会'].includes(name))name='同学借道'
   s.warning={name,at:clock+3000}
 }
 if(!protectedRoad&&!crowd?.wave){
   if(s.warning&&clock>=s.warning.at){
     const name=s.warning.name
     s.warning=null;s.safe=0
     runEvent(name,clock)
   }
   if(trip){
     trafficTick(clock)
     if(!trip&&s.secondWave&&!road){
       s.secondWave=false
       if(curbPairs(s.frog).length){arriving=s.frog;beginTrip(clock)}
     }
   }else if(moving)moveTick(clock)
 }
 const alert=s.warning?s.warning.name+(clock>=s.warning.at?' · 等待人潮散去':' · '+Math.ceil((s.warning.at-clock)/1000)+' 秒后'):''
 const timer=s.closure?streets[s.closure.kind]+' · '+Math.ceil((s.closure.end-clock)/1000)+' 秒':''
 setCopy(notice,[road&&left<=0?'小心再堵':'',alert||timer].filter(Boolean).join('  |  '))
}
