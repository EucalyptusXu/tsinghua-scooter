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
 for(const src of ['away.webp',...Array.from({length:9},(_,i)=>'album/poke'+i+'.webp')]){
   const img=new Image()
   img.fetchPriority='low'
   img.src=src
 }
 $('nav').insertAdjacentHTML('afterbegin',`<button class="journal" onclick="journal()" aria-label="清华园奇遇录"><img src="album/card2.webp" alt="">奇遇录</button>`)
 if(moonReady())main.insertAdjacentHTML('beforeend','<button class="moonGate" onclick="startNight()" aria-label="凌晨的清华园">☾</button>')
 if(d.missing){
   $('.home h1').innerHTML='我的蛙呢<span>？</span>'
   $('.home').classList.add('away')
   main.insertAdjacentHTML('beforeend','<button class="lost gold" onclick="garage(1)">去宿舍找蛙 →</button>')
 }else{
   main.insertAdjacentHTML('beforeend','<button class="poke" aria-label="戳戳奶蛙" onclick="poke(this)"></button>')
 }
}
function discovery(index,title,reward,detail,next,action){
 const inGame=mode==='play'
 if(inGame){paused=performance.now();mode='discovery'}
 show(`<section class="discovery"><img src="album/card${index}.webp" alt="">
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
 ${pages.map(([open,title,hint,reward],i)=>`<article class="${open?'known':''}"><img src="album/card${i}.webp" alt=""><div><b>0${i+1}　${open?title:'？？？'}</b><p>${open?reward:hint}</p></div></article>`).join('')}
 <section class="moonList"><b>☾　月夜入场清单</b>
 ${tasks.map(([done,label,count])=>`<div class="${done?'done':''}"><span>${done?'✓':'○'}　${label}</span><strong>${count}</strong></div>`).join('')}
 ${missing.length?`<p>还差 · ${missing.join('、')}</p>`:''}</section>
 ${moonReady()?'<button class="gold" onclick="startNight()">☾　进入凌晨的清华园</button>':''}
 <button onclick="closeBox()">合上</button></section>`)
}
const reactions=[
 [1,1,'哎哟。'],[3,2,'谁在按喇叭？'],[5,3,'那是我的脸！'],[8,4,'你干嘛？'],
 [12,4,'手指不累吗？'],[15,4,'你不用上课吗？'],[20,5,'本人已下线。'],
 [30,6,'立案了，嫌疑人是你。'],[40,7,'我先伸头看看下课没。'],[47,8,'气压超标！']]
function poke(btn){
 const n=++touches
 const [at,pose,line]=reactions.findLast(([at])=>n>=at)
 ping(pose===7?220+n*5:350+pose*45,.09)
 if(n===1){
   btn.innerHTML='<i class="reaction"></i><span role="status"></span>'
   btn.firstChild.style.backgroundImage='url(album/poke0.webp)'
 }
 const art=btn.firstChild
 for(const animation of art.getAnimations())animation.cancel()
 const setPose=i=>art.style.backgroundImage='url(album/poke'+i+'.webp)'
 setPose(pose)
 const bubble=btn.lastChild
 bubble.textContent=line+'　'+n+'/50'
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const side=n%2?1:-1
   const motion=art.animate([
     {transform:'translateY(0)'},
     {transform:'translateY(-'+(pose>=7?9:4)+'%) rotate('+side*(pose>=7?8:4)+'deg)'},
     {transform:'translateY(0)'}
   ],{duration:n===at?350:190,easing:'ease-out'})
   motion.onfinish=()=>{if(n===touches&&pose===1)setPose(0)}
 }
 if(n===50){
   touches=0
   const unlocked=book().away
   if(!unlocked)remember({away:true})
   show(`<div class="giant"><div class="impact"><img src="album/poke8.webp" alt="气到喷蒸汽的奶蛙"></div><small>第 50 戳 · 彩蛋「我的蛙呢？」</small><h2>${unlocked?'已收藏':'已解锁'} · 生气奶蛙车</h2><p>车已放进车库。再戳我就离家出走！</p><button onclick="home()">给奶蛙道歉</button> <button class="gold" onclick="runAway()">继续戳</button></div>`)
 }
}
function runAway(){
 remember({away:true,missing:true})
 home()
 main.insertAdjacentHTML('beforeend','<img class="flee" src="album/poke8.webp" alt="">')
 discovery(0,'奶蛙离家出走了！','生气奶蛙车已收藏','点「去宿舍找蛙」，在车阵里找到我吧。',null,'我的蛙呢？')
}
function hideFrog(){
 const i=shuffled(lot.cells.flatMap((m,i)=>m!=null?[i]:[]))[0]
 const [x,y]=xy(i)
 $('#board').insertAdjacentHTML('beforeend',`<button class="stowaway" aria-label="找回奶蛙" style="left:${x/lot.cols}%;top:${y/lot.rows}%">${milk('pink')}</button>`)
 $('.stowaway').onclick=e=>{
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
 if(!round&&!night){
   // Preserve all legal matches by permuting whole model classes.
   const pool=shuffled(frogs.filter(m=>m!==car[0]&&!lot.types.includes(m)))
   let need=3-lot.types.filter(isFrog).length
   for(const old of lot.types.slice().reverse()){
     if(need<=0)break
     if(isFrog(old)||!pool.length)continue
     const next=pool.pop()
     lot.types[lot.types.indexOf(old)]=next
     lot.cells.forEach((m,i)=>{if(m===old)lot.cells[i]=next})
     need--
   }
 }
}
function afterMatch(model,a,b){
 if(night){lightNear(a);lightNear(b);return}
 if(parade||demoted)return
 streak=isFrog(model)?[...streak.slice(-2),model]:[]
 if(new Set(streak).size!==3&&!(combo===10&&Math.random()<.35))return
 parade=true
 const firstParade=!round&&!book().parade,wasReady=firstParade&&moonReady()
 let removed=0
 if(!round){
   remember({parade:true})
   const candidates=shuffled(lot.cells.flatMap((m,i)=>isFrog(m)&&i!==moving?.from&&!cell(i).classList.contains('clue')?[i]:[]))
   while(candidates.length&&removed<3){
     const u=candidates.pop(),idx=candidates.findIndex(i=>lot.cells[u]===lot.cells[i])
     if(idx<0)continue
     const v=candidates.splice(idx,1)[0]
     for(const i of [u,v]){
       lot.cells[i]=null;cell(i).outerHTML=tileHTML(null,i)
       const [x,y]=xy(i)
       $('#board').insertAdjacentHTML('beforeend',`<i class="jumpFrog" style="left:${x/lot.cols}%;top:${y/lot.rows}%">${milk()}</i>`)
     }
     removed++
   }
   broadcast('发现黄色生物！奶蛙出逃 · 带走 '+removed+' 对车',playClock(),'arrival',4200)
 }
 $('.match').insertAdjacentHTML('beforeend',`<div class="parade" aria-hidden="true">${milk('hat')}<div>${milk('pink')}${milk('hat')}${bike([15])}${milk('cross')}</div></div>`)
 const node=$('.parade'),jumpers=document.querySelectorAll('.jumpFrog')
 setTimeout(()=>{node.remove();jumpers.forEach(el=>el.remove())},4600)
 if(firstParade)discovery(2,'奶蛙集体出逃','获得称号 · 奶蛙保护协会会长',removed?'奶蛙们顺路帮你挪走了 '+removed+' 对车！':'奶蛙们排着队溜走了！',!wasReady&&moonReady()?()=>moonNotice():null,'新彩蛋')
}
function startNight(){
 if(!moonReady())return
 difficult=false
 start(1,null,true)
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
   el.setAttribute('aria-label',dark?'路灯未亮':models[m][0])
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
 $('#board').insertAdjacentHTML('beforeend',`<div class="visitor" style="top:${rand(70)+10}%">${kind===0?milk('lamp'):kind===1?bike([2]):'🐈'}</div>`)
 const el=$('.visitor')
 el.animate([{left:'-12%',opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.75},{left:'108%',opacity:0}],{duration:4800}).onfinish=()=>el.remove()
 if(kind===0){
   const dark=lot.cells.flatMap((m,i)=>m!=null&&!lanterns.has(i)?[i]:[])
   if(dark.length){lightNear(dark[rand(dark.length)]);lightBoard()}
 }
}
function nightButtons(win){
 return `${win?'<p>辛苦啦，早点回去休息吧。<br>已收藏 · 晚安奶蛙车</p>':''}<button class="gold" onclick="startNight()">再走一次夜路</button>`
}
