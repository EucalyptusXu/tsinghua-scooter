// Each chapter is saved independently of rank, wallet balance and difficulty.
const chapters={
 1:['07:52','早八生死时速','冲去上早八！',
 [0,'我','清华大学，紫荆宿舍。作为一名早八选手，我把七点的闹钟按到了七点五十二。','完了！还有八分钟！'],
 [1,'我','我冲下楼，看见满满一片车海。','我昨天停的时候，明明还能出来啊？！'],
 [2,'奶蛙','我的小电驴被堵在最里面了！点两辆同款车，连线最多拐两次，消出一条通往出口的路。','早安。老师开始点名了。']],
 2:['12:35','干饭容易，离开很难','保卫我的午休！',
 [3,'我','紫荆食堂的最后一口饭下肚。午休计划精确到分钟。','现在出发，还能睡四十分钟！'],
 [4,'奶蛙','外面又来了一拨人。有人骑走，有人停进来。趁出口还通着，赶紧出发！','恭喜。你有永久车位了。']],
 3:['15:10','我到底停在哪个门？','六教大逃亡！',
 [5,'我','六教下课铃响。我收好电脑，突然忘了一件事。','我从南门进来的吧？……北门？'],
 [6,'奶蛙','东、南、西、北。四个门外全是车。点小地图中心看全楼。隔着门区也能连！','咱俩一人找两个门？'],
 [7,'我','刚认出那对后视镜，就有同学在挪车。再看一眼出口，路线可能变了。','同学！麻烦把我的蛙也挪回来！']],
 4:['21:47','最后一辆，最后一战','带奶蛙回家！',
 [8,'我','李兆基大楼。保存，提交，合上电脑。','今天终于没有待办了！'],
 [9,'奶蛙','两栋楼之间停满了车。我绕到楼侧，发现那边也一样。','新增待办一项。'],
 [10,'我','通道可能临时封闭，也会有新车停进来。看准楼间和两侧的空当。','今天，我一定要把你骑回去！']],
 5:['00:17','今晚，只有我们','一起回寝',
 [12,'清华园','平时只顾着赶路，今晚才发现，路灯把树影铺了这么远。','有只猫，陪我走了半条街。'],
 [13,'奶蛙','一盏小灯在等我。消掉灯下的同款车，相邻的车位也会亮起来。','辛苦啦。我们回家吧。']],
 6:['22:03','今天的最后一程','查看结算',
 [11,'我','风吹过耳边。今天第一次，前面的路上连一辆车也没有。','明天我一定记住停车的位置。']],
 7:['破晓','清华园，早安','查看结算',
 [14,'奶蛙','荷塘边的风有一点凉。我们没有赶时间，绕了远路。','这次，慢点骑。'],
 [15,'清华园','日记写到最后一行，窗外已经亮了。','明天的闹钟，替她关掉吧。']]
}
function enterChapter(n){
 if(n!==5)n=playable(n)
 const play=()=>start(n===5?1:n,null,n===5)
 if(wallet().stories?.[n])play()
 else readStory(n,play)
}
function diary(){
 const seen=wallet().stories||{}
 show(`<section class="diary"><small>清华园的一天　·　${Object.keys(chapters).filter(i=>seen[i]).length} / 7</small><h2>清华园日记</h2>
 ${[1,2,3,4,6,5,7].map(i=>{
 const [time,title,,[img]]=chapters[i]
 return `<button ${seen[i]?'':'disabled'} onclick="readStory(${i})"><img src="diary/${img}.webp" alt=""><span><small>${time} · ${i>5?'尾声':'开篇'}</small><br>${seen[i]?title:i>5?'通关'+(i===6?'李兆基大楼':'夜间挑战')+'后解锁':'进入'+(stages[i]||'夜间挑战')+'后解锁'}</span>${seen[i]?'›':'◇'}</button>`
 }).join('')}<button onclick="closeBox()">合上日记</button></section>`)
}
function readStory(id,done){
 const [time,title,cta,...pages]=chapters[id]
 let page=0
 const w=wallet()
 if(!w.stories?.[id]){w.stories={...w.stories,[id]:true};saveWallet(w)}
 function finishStory(){
   modal.classList.remove('story')
   modal.onkeydown=null
   closeBox()
   if(done)done()
   else diary()
 }
 function turn(step){
   page=Math.max(0,page+step)
   if(page>=pages.length)return finishStory()
   const [img,who,caption,line]=pages[page]
   const label=page+1===pages.length?(done?cta:'回到日记'):'下一页 →'
   modal.classList.add('story')
   show(`<div class="comic"><header><small>${time}</small><b>${title}</b><button class="skip">${done?'跳过剧情':'返回日记'}</button></header>
   <button class="frame" aria-label="${label}，点击画面翻页"><img alt="${title} · 第 ${page+1} 页" src="diary/${img}.webp"></button>
   <section aria-live="polite"><p>${caption}</p><div class="speech"><b>${who}</b><span>${line}</span></div></section>
   <div class="turn"><button class="prev" ${page?'':'disabled'}>上一页</button><small aria-label="第 ${page+1} 页，共 ${pages.length} 页">${pages.map((_,i)=>i===page?'●':'○').join(' ')}</small><button class="gold">${label}</button></div></div>`)
   modal.scrollTop=0
   $('.skip').onclick=finishStory
   $('.prev').onclick=()=>turn(-1)
   $('.frame').onclick=$('.turn .gold').onclick=()=>turn(1)
   $('.turn .gold').focus({preventScroll:true})
   if(pages[page+1])new Image().src='diary/'+pages[page+1][0]+'.webp'
   ping([523,659,784][page],.16)
 }
 modal.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
 }
 turn(0)
}
