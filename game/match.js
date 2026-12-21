const rand=n=>Math.floor(Math.random()*n)
let lot,score,combo,best,chainAt,selected,until,paused,road,pairs,session=0,notice
function start(stage=level,match=null,moon=false){
 night=moon
 crowd=null
 level=stage
 // Keep the chosen level on reload, including when entering from the canteen.
 const url=new URL(location.href)
 if(night)url.searchParams.delete('difficulty')
 if(url.searchParams.get('level')!==String(level)){
   url.searchParams.set('level',level)
   history.replaceState(history.state,'',url)
 }
 const dining=level===2,ring=level>=3,twin=level===4
 closeBox();session++
 const vertical=innerHeight>innerWidth*1.15
 lot=difficult?hardParking(level,vertical,car[0],level===3?nextGate():undefined):twin?parking(18,21,car[0],false,true):ring?parking(vertical?12:16,vertical?18:14,car[0],false,true,undefined,nextGate()):dining?parking(vertical?10:14,vertical?13:9,car[0],true):parking(vertical?5:10,vertical?10:5,car[0])
 score=combo=best=pairs=0;chainAt=-Infinity;selected=null;used=[0,0,0,0];badgeEnd=0;targeting=false;road=null
 prepareSecrets()
 openTourStage()
 const {rows,cols,start,exit}=lot
 const duration=night?150:(lot.hard?hardLevels:normalLevels)[level][1]
 main.innerHTML=`<section class="play match ${location.hostname.endsWith(".netlify.app")?"hosted":""} ${lot.dense?'dense':''} ${lot.hard?'hard':''} ${twin?'meal ring twin':ring?'meal ring':dining?'meal':''}">
 <header><div class="scoreboard"><b class="place">${stages[level]}</b><div class="points"><span id="points"></span> 分</div></div>
 <div id="time">${String(Math.floor(duration/60)).padStart(2,'0')}:${String(duration%60).padStart(2,'0')}</div><button aria-label="暂停" onclick="pause()">${icon('pause')}</button><button aria-label="声音设置" class="soundButton" onclick="soundtrack.settings()">${soundtrack.symbol()}</button></header>
 <div id="view"><div id="field" style="--cols:${cols};--rows:${rows}">
 <div id="world"></div>
 <div id="board">
 ${twin?twinArt():ring?ringArt():dining?'<div class="hall"></div><div id="traffic"></div>':''}
 <div id="mine" style="--depth:${lot.depth};left:${(start%cols+.5)*100/cols}%">${student(0)}${bike(car)}<b><span id="rescue"></span></b></div>
 <div id="exit" style="left:${(exit%cols+.5)*100/cols}%"><span>${ring?"↑":"↓"}</span> 出口</div>
 <svg class="wires" viewBox="0 0 ${cols*100} ${rows*100}" preserveAspectRatio="none"><polyline id="escapePath"/></svg>
 <div id="tiles"></div>
 </div></div></div>
 <aside><span id="combo"></span><span id="message" role="status"></span></aside>
 <button id="aim" hidden onclick="cancelTarget()">点一辆车挪走 · 取消 ×</button>
 <div id="permit" hidden><img src="goods/1.webp" alt="">禁止停车 <span></span></div>
 <div id="raceEvent"></div><footer><div class="tools"><button onclick="market()"><img src="goods/store.svg" alt="">商店</button><button onclick="market('bag')"><img src="goods/bag.svg" alt="">背包</button></div>
 ${ring?'<canvas id="mini" width="240" height="176" aria-label="关卡小地图，点门区定位，点中心复位" onclick="focusGate(event)"></canvas>':''}
 ${ring?'<button id="locate" onclick="focusCar()" aria-label="放大并定位我的车">⊕ 定位我的车<span></span></button>':''}
 <button id="leave" class="gold" hidden onclick="leaveForClass()">${['','开出去上课','回去午睡','骑去李兆基','骑车回寝'][level]} →</button>
 <div class="magnify"><button aria-label="缩小" onclick="resizeBoard(zoom/1.25)">−</button><button onclick="resizeBoard(1)" id="percent">100%</button><button aria-label="放大" onclick="resizeBoard(zoom*1.25)">＋</button></div></footer></section>`
 if(lot.hard&&!ring&&start%cols>=cols/2)$('#mine').classList.add('fromRight')
 if(twin)setupChallenge()
 else if(level===3)placeGates()
 else{
   lot.origin=[start%cols+.5,lot.depth-.5]
   lot.destination=[exit%cols+.5,ring?-.6:rows+.6]
 }
 if(night)nightSetup()
 else initCrowd()
 mode='play';soundtrack.scene('play');campus();bindMap();paint();update()
 if(level===1&&!night&&book().missing)hideFrog()
 resetTraffic();resetMove()
 if(ring&&portraitMap())$('#percent').title="全景 · 点小地图放大分区"
 else if(twin||ring&&Math.min(innerWidth,innerHeight)<=600)focusCar()
 else if(lot.hard&&ring){
   const rect=$('#board').getBoundingClientRect()
   if(Math.min(rect.width/cols,rect.height/rows)<30)focusCar()
 }
 startAt=performance.now()
 until=startAt+duration*1000
 frogTalk()
 message(night?'先消除灯下的车，让灯光照亮归途':twin?challenge.intro:ring?'从'+lot.zone(start)+'出发，绕楼去'+lot.zone(exit):dining?'饭点到了，小心有人来停车！':'点两辆同款车，帮我开条路！',3800)
 ping()
}
function cell(i){return $('#tiles').children[i]}
function tileHTML(m,i){
 if(lot.obstacles.has(i)||lot.closed.has(i))return obstacleHTML(i)
 if(!lot.bays[i])return '<div class="outside"></div>'
 return m==null?'<div></div>':`<button class="tile" aria-label="${models[m][0]}" onclick="pick(${i})">${bike([m,0])}</button>`
}
function emptyLot(){return !lot.cells.some(m=>m!=null)}
function paint(){
 selected=null
 $('#tiles').innerHTML=lot.cells.map(tileHTML).join('')
}
function message(text,ms=1700){
 clearTimeout(notice)
 $('#message').textContent=text
 notice=setTimeout(()=>{if($('#message'))$('#message').textContent=''},ms)
}
function xy(i){return [(i%lot.cols+.5)*100,(Math.floor(i/lot.cols)+.5)*100]}
// Speech follows the gameplay clock, including pauses, shops and discoveries.
const frogLines=[
 ['月亮也没睡呀。','嘘，别吵醒室友。','天快亮啦！','快回寝！'],
 ['全校的车都在这？','我就眯了五分钟…','铃要响了！','早八快迟到了！'],
 ['都来抢鸡腿啦？','还能睡半小时吗？','午休快没啦！','午觉泡汤啦！'],
 ['车都绕楼一圈了！','谁把我夹中间了？','组会要开始了！','组长又催啦！'],
 ['两栋楼，没条缝？','要不咱俩飞过去？','室友催我啦！','快！我要睡了！']
]
function frogTalk(now=performance.now()){
 const left=until-now
 const phase=left<=10000?3:left<=25000?2:left<=(until-startAt)/2?1:0
 const line=road?(night?'回寝喽！':'路通啦，走！'):lot.detour||frogLines[night?0:level][phase]
 const bubble=$('#rescue')
 if(bubble.textContent!==line){
   bubble.textContent=line
   if(lot.ring)$('#locate span').textContent=line
 }
 bubble.classList.toggle('ready',!!road)
}
function update(){
 tourDelta()
 if(level===1)tuckFrog()
 if(night)lightBoard()
 $('#points').textContent=score
 const before=road
 road=lot.reachable()
 if(crowd)crowdRoad(before)
 if(!before&&road)soundtrack.flourish([0,7,12])
 if(lot.twin)roadChanged(before)
 if(lot.ring){if(road&&!lot.twin)resetMove();drawMini()}
 $('#leave').hidden=!road
 if(lot.ring)$('#locate').hidden=!!road
 lot.detour=closedLane()
 frogTalk()
 $('#exit').classList.toggle('ready',!!road)
 const route=road?[lot.origin.map(n=>100*n),...road.map(xy),lot.destination.map(n=>100*n)]:[]
 $('#escapePath').setAttribute('points',route.join(' '))
}
function live(){
 if(mode!=='play')return false
 const now=performance.now()
 if(now<until)return true
 finish(!!road);return false
}
function unselect(){
 if(selected!==null)cell(selected).classList.remove('chosen')
 selected=null
}
function pick(i){
 if(!live()||lot.cells[i]==null||night&&!lanterns.has(i))return
 if(targeting)return removeBike(i)
 if(lot.ring&&moving?.from===i)resetMove()
 const a=selected
 if(a!==null||!cell(i).classList.contains('clue'))document.querySelectorAll('.clue').forEach(el=>el.classList.remove('clue'))
 else cell(i).classList.remove('clue')
 unselect()
 if(a===i)return
 const path=a===null?null:lot.link(a,i)
 if(!path){
   selected=i;cell(i).classList.add('chosen')
   if(a!==null){
     message(lot.cells[a]===lot.cells[i]?'连不上，先挪开挡路的车吧':'这两辆不一样哦')
     for(const k of [a,i]){
       cell(k).querySelector('svg').animate([0,-5,5,-4,4,0].map(x=>({translate:x+'px 0',filter:x?'drop-shadow(0 0 5px #e42c28)':'none'})),310)
     }
     ping(185)
   }else ping(550)
   return
 }
 const model=lot.cells[a]
 const now=performance.now()
 tourPair(now-startAt,a,i)
 combo=now-chainAt<=3000?combo+1:1
 chainAt=now;best=Math.max(combo,best);pairs++
 const turns=path.length-2,bonus=multiplier(combo),gain=Math.round([100,120,150][turns]*bonus)
 score+=gain

 effect(path,gain)
 for(const k of [a,i]){
   lot.cells[k]=null
   const el=cell(k);el.disabled=true;el.className='gone';el.setAttribute('aria-hidden','true')
 }
 if(!night)comboTraffic(now-startAt)
 afterMatch(model,a,i)
 const rescued=recover()
 update()
 if(emptyLot()){message('清空啦！');return}
 if(rescued)return
 if(!road&&lot.ring&&lot.zone(a)!==lot.zone(i))message('跨区连上啦！')
 else if(!road)message('')
}
function effect(path,gain){
 celebrate(combo)
 const svg=$('.wires')
 const line=document.createElementNS(svg.namespaceURI,'polyline')
 line.setAttribute('points',path.map(xy).join(' '));line.classList.add('spark')
 if(combo>=5)line.style.stroke=combo>=20?'#ff9bef':combo>=15?'#c49aff':combo>=10?'#ff9246':'#ffde47'
 svg.append(line)
 for(const i of [path[0],path.at(-1)]){
   const [x,y]=xy(i)
   const sparks=combo>=15?10:combo>=5?8:6
   for(let j=0;j<sparks;j++){
     const star=document.createElement('i')
     star.className='glint'
     star.style.cssText='left:'+x/lot.cols+'%;top:'+y/lot.rows+'%;--angle:'+j*360/sparks+'deg'
     $('#board').append(star)
     setTimeout(()=>star.remove(),550)
   }
 }
 const pop=document.createElement('strong'),[px,py]=xy(path.at(-1))
 pop.className='float';pop.textContent='✦ +'+gain+' ✦'
 pop.style.left=px/lot.cols+'%';pop.style.top=py/lot.rows+'%'
 $('#board').append(pop)
 setTimeout(()=>line.remove(),360);setTimeout(()=>pop.remove(),800)
}
function pause(){
 if(!live())return
 mode='pause';paused=performance.now()
 show(`<section class="pausedGame"><h2>暂停中</h2>
 <div class="line"><button aria-label="返回首页" onclick="home()">${icon('home')}</button>
 <button class="gold" aria-label="继续游戏" autofocus onclick="resume()">${icon('play')}</button></div></section>`)
 $('.pausedGame .gold').focus()
}
function resume(){
 const dt=performance.now()-paused
 startAt+=dt;chainAt+=dt;until+=dt;closeBox();mode='play'
}
function leaveForClass(){
 const now=performance.now()
 if(live()&&road)finish(true,now)
}
function finish(win,now=performance.now()){
 if(mode!=='play')return
 if(modal.open&&$('.mixer'))closeBox()
 const elapsed=Math.min(until-startAt,Math.floor(now-startAt))

 const fullRun=win&&level===4&&tour?.stages.length===3&&!!trace
 const status=finishTour(win,Math.max(1,Math.round(elapsed)))
 $('#leave').hidden=true
 unselect()
 document.querySelectorAll('.clue').forEach(el=>el.classList.remove('clue'))
 resetTraffic();resetMove()
 if(crowd){
   $('#riders').replaceChildren();$('#campusRadio').remove();$('#rushMeter').remove()
   crowd=null
 }
 mode='result';soundtrack.scene('home')
 cancelTarget()
 const firstDawn=night&&win&&!book().dawn,wasReady=moonReady()
 if(night&&win){
   remember({dawn:true})
   $('.match').classList.add('dawn')
   $('#mine').insertAdjacentHTML('beforeend',milk('sleep'))
 }
 const receipt=night?'':settle(win)
 const personal=win&&!night?personalBest(elapsed):''
 const token=session
 const result=()=>{
   if(session!==token)return
   show(`<h2>${lot.hard?'困难 · ':''}${win?'小电驴得救啦！':'时间到了'}</h2><div style="width:138px;margin:auto">${bike(car)}</div>
   <p>${night?(win?'天亮了，清华园早安！':'再试试点亮回家的路吧。'):win?(lot.twin?(fullRun?'四关全过啦！回寝睡觉！':'终于能回寝啦！'):lot.ring?'下一站，李兆基大楼！':lot.dining?'午觉保住了！':'还好，赶得上早八！'):'出口未通，再试一次吧！'}</p>
   <h2>${score} 分</h2><p>消除 ${pairs} 对 · 最高 ${best} 连击</p>${receipt}
   <div class="resultInfo">用时 ${(elapsed/1000).toFixed(2)} 秒 <div>${personal}</div><div id="rankStatus">${rankEscape(status.text)}</div></div>
   ${night?nightButtons(win):`
   ${win&&level===4?'<button class="boardLink" onclick="board()">查看风云榜</button>':''}
   ${win&&level<4?`<button class="gold" onclick="advanceTour()">下一关 · ${stages[level+1]} →</button>`:''}
   <div class="line"><button onclick="garage()">换辆车</button><button class="${win&&level<4?'':'gold'}" onclick="start()">再玩一次</button></div>`}
   <p><button onclick="home()">返回首页</button></p>`)
 }
 if(!win){ping(180,.45);result();return}
 message(night?'天亮啦，早点休息。':'出口已通，出发！');resizeBoard(1)
 ping(1050,.6)
 const rider=$('#mine')
 rider.classList.add('depart')
 const points=[lot.origin,...road.map(i=>xy(i).map(v=>v/100)),lot.destination]
 const anim=rider.animate(points.map(([u,v])=>({left:u*100/lot.cols+'%',top:v*100/lot.rows+'%'})),{duration:Math.min(2600,points.length*165),delay:480,fill:'forwards'})
 anim.onfinish=()=>{
   if(session!==token)return
   const ending=night?7:6
   const wrap=()=>(night||level===4)&&!wallet().stories?.[ending]?readStory(ending,result):result()
   if(firstDawn)discovery(3,'凌晨的清华园','已解锁 · 晚安奶蛙车','天亮了！去车库选它，陪你走下一程。',wrap,'彩蛋集齐')
   else if(!wasReady&&moonReady())moonNotice(wrap)
   else wrap()
 }
}
function tick(){
 if(live()){
   const now=performance.now(),left=Math.ceil((until-now)/1000)
   frogTalk(now)
   $('#time').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0')
   $('#time').style.color=left<=10?'#c23541':''
   const ratio=Math.max(0,1-(now-chainAt)/3000)
   $('#combo').textContent=ratio?combo+' 连击 ×'+multiplier(combo):''
   $('#combo').style.setProperty('--chain',ratio*100+'%')
   const permit=$('#permit')
   if(!permit.hidden){
     const left=Math.ceil((badgeEnd-now+startAt)/1000)
     permit.hidden=left<=0
     permit.querySelector('span').textContent=left+' 秒'
   }
   dormTick(now-startAt)
   // Only one class-change event may own a parking bay at a time.
   if(night)midnight(now-startAt)
   else{
     crowdTick(now-startAt)
     if(lot.twin)challengeTick(now-startAt)
     else if(lot.ring&&!crowd.wave)moveTick(now-startAt)
     else if(lot.dining&&!crowd.wave)trafficTick(now-startAt)
   }
 }
 requestAnimationFrame(tick)
}
modal.oncancel=e=>{e.preventDefault();if($('.mixer'))$('#audioDone').click();else if(modal.classList.contains('story'))$('.skip').click();else if($('.discovery button'))$('.discovery button').click();else if(mode==='pause')resume();else if(mode==='market')exitMarket();else if(mode==='home')closeBox()}
window.onkeydown=e=>{
 if(e.key==='Escape'&&modal.open&&$('.mixer')){
   e.preventDefault();$('#audioDone').click();return
 }
 if(e.key==='Escape'&&mode==='play'){e.preventDefault();if(targeting)cancelTarget();else pause()}}
window.onblur=pause
document.onvisibilitychange=()=>{if(document.hidden)pause()}
requestAnimationFrame(tick)
