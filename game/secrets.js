// Discoveries are local to this browser, like the wallet and garage.
let night=false, touches=0, streak=[], parade=false, lanterns, nextChime, nextVisitor
const book=()=>wallet().discoveries||{}
function remember(change){
 const w=wallet()
 w.discoveries={...w.discoveries,...change}
 saveWallet(w)
}
function moonProgress(){
 const w=wallet(),d=book()
 return [[1,2,3,4].filter(n=>w.ordinary?.[n]).length,Object.keys(w.hard||{}).length,[d.away,d.found,d.parade].filter(Boolean).length]
}
function moonReady(){
 const [a,b,c]=moonProgress()
 return a===4&&b>0&&c===3
}
function albumCard(i){return i===2?'album/crew0.webp':'album/card'+i+'.webp'}
function runner(i){return `<img class="milk" src="album/crew${i}.webp" alt="">`}
function milk(face=''){
 const eyes=face==='sleep'||face==='blink'?'<path d="M27 39q6 5 12 0m22 0q6 5 12 0"/>':[33,67].map(x=>`<circle cx="${x}" cy="38" r="8" fill="#98b764"/><circle cx="${x-1}" cy="38" r="5" fill="#211d28"/><circle cx="${x-2}" cy="36" r="1" stroke="white"/>`).join('')
 return `<svg class="milk" viewBox="0 0 100 104" fill="none" stroke="#61392b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <ellipse cx="50" cy="96" rx="38" ry="5" fill="#422143" opacity=".17" stroke="none"/>
 <path fill="#ad702c" d="M40 85Q4 93 20 98H39L45 90M60 85Q96 93 80 98H61L55 90"/>
 <path fill="#ffce43" d="M18 49C22 26 27 16 49 16S78 27 82 49C105 87 80 93 50 93S-5 87 18 49Z"/>
 <path d="M26 30Q35 17 57 20" stroke="#fff59a" stroke-width="4"/>
 ${face==='back'?'':`<ellipse cx="50" cy="73" rx="27" ry="19" fill="#fff0bc" stroke="none"/>
 ${eyes}<path d="M43 48h14"/>
 <path d="M20 49h9m42 0h9" stroke="#ff8870" opacity="${face==='pink'?1:.48}" stroke-width="6"/>
 <path d="M17 59Q9 73 33 77M83 59Q91 73 67 77" stroke-width="12" stroke="#e9a730"/>
 <path d="${face==='cross'?'M31 68L63 77M69 68L37 77':'M32 76l6 -3m-5 6l6 -2m29 -1l-6 -3m5 6l-6 -2'}" stroke="#87522a" stroke-width="5"/>
 ${face==='angry'?'<path d="M24 27l17 6m18 0 17-6" stroke-width="4"/>':''}`}
 ${face==='hat'?'<path fill="#35355d" d="M13 26L23 20L28 5Q48 0 72 6L77 20L87 26Z"/><path stroke="#597ac8" stroke-width="6" d="M27 17h46"/><path d="M28 55Q50 64 74 55L67 64L72 83H59L56 66H32Z" fill="#3952a2"/>':''}
 ${face==='sleep'?'<path fill="#6861be" d="M20 28Q55 -15 89 23Q71 14 78 28Q49 17 20 28Z"/><circle cx="89" cy="23" r="6" fill="#fff5cc"/><path d="M19 27Q53 19 78 28" stroke="#fff5cc" stroke-width="6"/>':''}
 ${face==='lamp'?'<path d="M65 71L87 63V83"/><circle cx="87" cy="85" r="10" fill="#ffdc70"/><path d="M87 79v11" stroke="white" stroke-width="4"/>':''}
 </svg>`
}
function installBook(){
 const d=book()
 touches=0
 $('nav').insertAdjacentHTML('afterbegin',`<button class="notebook" onclick="diary()" aria-label="清华园日记"><svg viewBox="0 0 28 28" width="23" height="23" fill="#ffe391" stroke="#432e5d" stroke-width="2" stroke-linejoin="round"><path d="M5 3H23V25H5Z"/><path d="M2 8H8M2 14H8M2 20H8M11 9H20M11 14H17"/></svg>日记</button>`)
 $('nav').insertAdjacentHTML('afterbegin',`<button class="journal" onclick="journal()" aria-label="清华园奇遇录"><img src="album/crew0.webp" alt="">奇遇录</button>`)
 if(moonReady())main.insertAdjacentHTML('beforeend','<button class="moonGate" onclick="startNight()" aria-label="凌晨的清华园">☾</button>')
 if(d.missing){
   $('.home h1').innerHTML='我的蛙呢<span>？</span>'
   $('.home').classList.add('away')
   main.insertAdjacentHTML('beforeend','<button class="lost gold" onclick="garage(1)"><img src="album/card1.webp" alt="">去宿舍找蛙 →</button>')
 }else{
   $('.coverArt').insertAdjacentHTML('beforeend','<button class="poke" aria-label="戳戳奶蛙" onclick="poke(this)"></button>')
 }
}
function discovery(index,title,reward,detail,next,action){
 const inGame=mode==='play'
 if(inGame){paused=performance.now();mode='discovery'}
 show(`<section class="discovery"><img src="${albumCard(index)}" alt="">
 <small>✦　清华园奇遇录 · ${action}　✦</small>
 <h2>${title}</h2><strong>${reward}</strong><p>${detail}</p>
 <button class="gold">${inGame?'继续游戏':mode==='result'?'查看结算':'知道了'}</button></section>`)
 $('.discovery button').onclick=()=>{
   if(inGame)resume()
   else closeBox()
   if(next)next()
 }
 ping(960,.32)
}
function moonNotice(next){
 discovery(3,'凌晨的清华园','隐藏关卡已解锁','回到首页，点月亮就能出发。<br>在灯光下开出一条回寝的路吧！',next,'新关卡')
}
function journal(){
 const d=book(),[a,b,c]=moonProgress()
 const pages=[
 [d.away,'我的蛙呢？','试试在首页戳奶蛙 50 次。','获得生气奶蛙车'],
 [d.found,'离家出走的蛙',d.missing?'去宿舍停车场，找一双偷看你的眼睛。':'第 50 戳后选「继续戳」，再去宿舍找蛙。','奶蛙又回到了封面。'],
 [d.parade,'奶蛙集体出逃','连消三对不同款奶蛙，或试试十连击。','称号 · 奶蛙保护协会会长'],
 [d.dawn,'凌晨的清华园',moonReady()?'月亮升起了，来走一趟夜路吧。':'完成下面的清单，等月亮升起。','获得晚安奶蛙车']]
 const missing=stages.slice(1).filter((name,i)=>!wallet().ordinary?.[i+1])
 const tasks=[
 [c===3,'收集前三次奇遇',c+'/3'],
 [a===4,'普通模式通关',a+'/4'],
 [b>0,'任一困难关通关',Math.min(1,b)+'/1']]
 show(`<section class="journalPage"><small>清华园手记　✦　${pages.filter(r=>r[0]).length} / 4</small><h2>清华园奇遇录</h2>
 ${pages.map(([open,title,hint,reward],i)=>`<article class="${open?'known':''}"><img src="${albumCard(i)}" alt=""><div><b>0${i+1}　${open?title:'？？？'}</b><p>${open?reward:hint}</p></div></article>`).join('')}
 <section class="moonList"><b>☾　月夜入场清单</b>
 ${tasks.map(([done,label,count])=>`<div class="${done?'done':''}"><span>${done?'✓':'○'}　${label}</span><strong>${count}</strong></div>`).join('')}
 ${missing.length?`<p>还差 · ${missing.join('、')}</p>`:''}</section>
 ${moonReady()?'<button class="gold" onclick="startNight()">☾　进入凌晨的清华园</button>':''}
 <button onclick="closeBox()">合上</button></section>`)
}
const reactions=[
 [1,'有事蛙？'],[5,'你在叫我？'],[10,'你不用上课吗？'],[20,'已读不回。'],
 [30,'立案了。嫌疑人是你。'],[40,'我先看看下课没。'],[47,'我要申请离校。']]
// Coordinates in the original cover, relative to (860,280). The vehicle never changes.
function expression(at){
 const blink='<path d="M125 93q8 6 18 1M177 96q11 7 21 1" fill="none" stroke="#452d23" stroke-width="3" stroke-linecap="round"/>'
 const mask='<ellipse cx="134" cy="93" rx="11" ry="12" fill="#ffdb45"/><ellipse cx="188" cy="97" rx="14" ry="13" fill="#ffdf50"/>'
 const cheek='<ellipse cx="132" cy="115" rx="14" ry="9" fill="url(#flush)"/><ellipse cx="204" cy="118" rx="15" ry="9" fill="url(#flush)"/>'
 const eyes='<g fill="#7da542" stroke="#637d35"><ellipse cx="134" cy="93" rx="9" ry="11"/><circle cx="188" cy="97" r="12"/></g><g fill="#181815"><circle cx="134" cy="92" r="6"/><circle cx="186" cy="95" r="7"/></g>'
 const face=eyes+'<path d="M136 113l39 4" stroke="#503022" stroke-width="2.5"/>'
 const head='<path d="M103 140Q114 129 118 90L119 55C121 -5 210 -8 222 46L231 128L234 144Q165 130 103 140Z" fill="url(#lemon)"/><path d="M106 136Q114 129 118 90L119 55C121 -5 210 -8 222 46L231 128" fill="none" stroke="#855025" stroke-width="1.6"/>'
 const hat='<g transform="rotate(8 163 66)" stroke="#302438" stroke-width="2"><path d="M117 68Q119 15 142 23L180 22Q205 15 213 69" fill="#30375f"/><path fill="#486abd" d="M117 52H212V69H117Z"/><ellipse cx="165" cy="69" rx="75" ry="10" fill="#23284b"/></g>'
 const hand='<path d="M67 181Q64 175 92 133L101 118Q109 111 110 126Q120 119 121 131Q132 128 126 141L115 151Q95 208 73 196Z" fill="url(#arm)" stroke="#995818" stroke-width="2"/>'
 const steam='<path d="M108 74Q69 78 80 52Q51 50 65 28Q88 17 91 42Q108 41 98 59Z" fill="#fffdf2" stroke="#714733" stroke-width="2"/>'
 const mirror=x=>x+'<g transform="translate(325 5) scale(-1 1)">'+x+'</g>'
 const pose=at===1?'<g class="blink">'+mask+blink+'</g>':
 at===5?mask+'<g transform="rotate(-7 163 97)">'+eyes+'</g>'+cheek:
 at===10?'<path fill="url(#tummy)" d="M71 185Q99 130 166 146Q215 148 221 205L193 221Q147 196 111 215L80 205Z"/>'+mirror(hand):
 at===20?mask+blink+'<path d="M149 52h2m12 0h2m12 0h2" stroke="#94521f" stroke-width="5" stroke-linecap="round"/>':
 at===30?hat+'<circle cx="188" cy="98" r="24" fill="#c3eeff55" stroke="#563320" stroke-width="5"/><path d="M204 117l25 36" stroke="#54321f" stroke-width="9"/>':
 at===40?head+'<g transform="translate(0 -56)">'+face+'</g>':
 cheek+mirror(steam)
 return `<svg aria-hidden="true" viewBox="0 0 320 245"><defs>
 <radialGradient id="flush"><stop stop-color="#ff664b"/><stop offset="1" stop-color="#ff6040" stop-opacity="0"/></radialGradient>
 <linearGradient id="lemon" x2=".2" y2="1"><stop stop-color="#fff177"/><stop offset="1" stop-color="#ffce34"/></linearGradient>
 <radialGradient id="tummy" cy="0" r="1"><stop stop-color="#fff6df"/><stop offset="1" stop-color="#ffdfa7"/></radialGradient>
 <linearGradient id="arm" x2="0" y2="1"><stop stop-color="#79501e"/><stop offset=".32" stop-color="#9b6221"/><stop offset=".5" stop-color="#ffc531"/><stop offset="1" stop-color="#ea9b1a"/></linearGradient>
 </defs>${pose}</svg>`
}
function poke(btn){
 const n=++touches
 const [at,line]=reactions.findLast(([at])=>n>=at)
 ping(350+at*6,.09)
 btn.innerHTML=expression(at)+'<span role="status">'+line+'　'+n+'/50</span>'
 localize(btn)
 btn.classList.toggle('peeking',at>=30)
 if(n===50){
   touches=0
   const unlocked=book().away
   if(!unlocked)remember({away:true})
   show(`<div class="giant"><div class="impact"><img src="diary/10.webp" alt="奶蛙系上了必胜头带"></div><small>第 50 戳 · 彩蛋「我的蛙呢？」</small><h2>${unlocked?'已收藏':'已解锁'} · 生气奶蛙车</h2><p>车已放进车库。再戳我就离家出走！</p><button onclick="home()">给奶蛙道歉</button> <button class="gold" onclick="runAway()">继续戳</button></div>`)
 }
}
function runAway(){
 remember({away:true,missing:true})
 home()
 main.insertAdjacentHTML('beforeend','<img class="flee" src="album/poke8.webp" alt="">')
 discovery(0,'奶蛙离家出走了！','生气奶蛙车已收藏','点「去宿舍找蛙」，仔细看看，谁在车座后面偷看你？',null,'我的蛙呢？')
}
// The painted head sits behind the vehicle. Only its exposed corner is tappable.
function tuckFrog(){
 const btn=$('.stowaway')
 if(!btn)return
 const current=lot.cells[btn.dataset.bay]
 if(!btn.classList.contains("uncovered")&&current!=null&&Number(btn.dataset.ride)===current)return
 const candidates=lot.cells.flatMap((m,i)=>m!=null?[i]:[])
 const suitable=candidates.filter(i=>[2,4,5,7,8].includes(lot.cells[i]))
 const inner=suitable.filter(i=>i%lot.cols<lot.cols-1&&i>=lot.cols)
 const pool=inner.length?inner:suitable.length?suitable:candidates.filter(i=>![3,6].includes(lot.cells[i]))
 if(pool.length){
   const i=pool[rand(pool.length)]
   btn.dataset.bay=i
   btn.dataset.ride=lot.cells[i]
   const [x,y]=xy(i)
   btn.style.left=x/lot.cols+'%'
   btn.style.top=y/lot.rows+'%'
 }
 if(!pool.length&&!btn.dataset.bay){
   btn.style.left='50%';btn.style.top='50%'
 }
 btn.classList.toggle('uncovered',!pool.length)
}
function hideFrog(){
 $('#board').insertAdjacentHTML('beforeend',`<button class="stowaway" aria-label="找回奶蛙"><span></span></button>`)
 tuckFrog()
 $('.stowaway').onclick=e=>{
   if(!live()||targeting)return
   e.currentTarget.remove()
   const wasReady=moonReady()
   remember({found:true,missing:false})
   discovery(1,'离家出走的蛙','找回奶蛙啦！','它已经坐回首页的小电驴上了。',!wasReady&&moonReady()?()=>moonNotice():null,'彩蛋达成')
   message('抓到啦！奶蛙回家了 · 奇遇录 +1',3500)
   ping(880,.4)
 }
}
function prepareSecrets(){
 parade=false;streak=[]
 if(!night){
   // Preserve all legal matches by permuting whole model classes.
   const pool=shuffled(frogs.filter(m=>m!==car[0]&&!lot.types.includes(m)))
   let need=3-lot.types.filter(isFrog).length
   for(const old of lot.types.slice().reverse()){
     if(need<=0)break
     if(isFrog(old)||!pool.length)continue
     const next=pool.pop()
     lot.remap(lot.types.map(m=>m===old?next:m))
     lot.types[lot.types.indexOf(old)]=next
     need--
   }
 }
}
function afterMatch(model,a,b){
 if(night){lightNear(a);lightNear(b);return}
 if(parade)return
 streak=isFrog(model)?[...streak.slice(-2),model]:[]
 if(new Set(streak).size!==3&&!(combo===10&&Math.random()<.35))return
 parade=true
 const firstParade=!book().parade,wasReady=firstParade&&moonReady()
 let removed=0
 {
   remember({parade:true})
   const candidates=shuffled(lot.cells.flatMap((m,i)=>isFrog(m)&&i!==moving?.from&&!cell(i).classList.contains('clue')?[i]:[]))
   while(candidates.length&&removed<3){
     const u=candidates.pop(),idx=candidates.findIndex(i=>lot.cells[u]===lot.cells[i])
     if(idx<0)continue
     const v=candidates.splice(idx,1)[0]
     rideAway([u,v])
     for(const i of [u,v]){
       const [x,y]=xy(i)
       $('#board').insertAdjacentHTML('beforeend',`<i class="jumpFrog" style="left:${x/lot.cols}%;top:${y/lot.rows}%">${runner(i%3+1)}</i>`)
     }
     removed++
   }
   frogReact('parade')
   broadcast('发现黄色生物！奶蛙出逃 · 带走 '+removed+' 对车',playClock(),'arrival',4200)
 }
 $('.match').insertAdjacentHTML('beforeend',`<div class="parade" aria-hidden="true">${runner(1)}<div>${runner(2)}${runner(1)}${bike([15])}${runner(3)}</div></div>`)
 const node=$('.parade'),jumpers=document.querySelectorAll('.jumpFrog')
 setTimeout(()=>{node.remove();jumpers.forEach(el=>el.remove())},4600)
 if(firstParade)discovery(2,'奶蛙集体出逃','获得称号 · 奶蛙保护协会会长',removed?'奶蛙们顺路帮你挪走了 '+removed+' 对车！':'奶蛙们排着队溜走了！',!wasReady&&moonReady()?()=>moonNotice():null,'新彩蛋')
}
function startNight(){
 if(!moonReady())return
 difficult=false
 enterChapter(5)
}
function lightNear(i){
 const c=lot.cols
 lot.cells.forEach((_,j)=>{
   if(Math.abs(i%c-j%c)+Math.abs(Math.floor(i/c)-Math.floor(j/c))<=1)lanterns.add(j)
 })
}
function lightBoard(){
 const ids=[...lanterns].filter(i=>lot.cells[i]!=null)
 // Never leave the player without a visible legal move.
 if(!ids.some((a,k)=>ids.slice(k+1).some(b=>lot.cells[b]===lot.cells[a]&&lot.link(a,b)))){
   for(const i of lot.pair(true)||[])lightNear(i)
 }
 lot.cells.forEach((m,i)=>{
   if(m==null)return
   const el=cell(i),dark=!lanterns.has(i)
   el.classList.toggle('darkBay',dark)
   el.disabled=dark
   const label=dark?'路灯未亮':models[m][0]
   el.dataset.zh=label
   el.setAttribute('aria-label',language==='en'?english(label):label)
 })
}
function nightSetup(){
 $('.match').classList.add('night')
 $('.place').textContent='凌晨 2:30'
 $('.tools').innerHTML='<span class="raceLabel">☾ 月夜</span>'
 $('#leave').textContent='骑车回寝 →'
 lanterns=new Set()
 lightNear(lot.start)
 lightNear(lot.exit)
 nextChime=0;nextVisitor=2500
}
function midnight(t){
 if(t>=nextChime){
   const notes=[392,493.88,587,740,659,587,493.88,440,329.6,392,493.88,587,659,493.88,440,392]
   const k=Math.floor(t/820)%notes.length
   if(sound){
     ping(notes[k],1.2)
     if(k%4===0)ping(notes[k]/2,1.75)
   }
   nextChime=t+820
 }
 if(t<nextVisitor||road)return
 nextVisitor=t+9000+rand(5000)
 const kind=rand(3)
 frogReact(['lamp','rider','cat'][kind],t)
 $('#board').insertAdjacentHTML('beforeend',`<div class="visitor" style="top:${rand(70)+10}%">${kind===0?milk('lamp'):kind===1?bike([2]):'🐈'}</div>`)
 const el=$('.visitor')
 el.animate([{left:'-12%',opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.75},{left:'108%',opacity:0}],{duration:4800}).onfinish=()=>el.remove()
 if(kind===0){
   const dark=lot.cells.flatMap((m,i)=>m!=null&&!lanterns.has(i)?[i]:[])
   if(dark.length){lightNear(dark[rand(dark.length)]);lightBoard()}
 }
}
function nightButtons(){
 return `<button class="gold" onclick="startNight()">再走一次夜路</button>`
}
