let previousPanel=null
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const paths={play:'M6 4L20 12L6 20Z',help:'M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',on:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',off:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15',pause:'M8 5V19M16 5V19',bell:'M4 17H20Q18 14 18 10A6 6 0 0 0 6 10Q6 14 4 17M10 20Q12 23 14 20M12 2V4'}
const icon=k=>`<svg class="icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" fill="${k=='play'?'currentColor':'none'}"><path d="${paths[k]}"/></svg>`
let mode,car=[0,0],plate=number()
function number(){return String(Math.floor(Math.random()*10000)).padStart(4,'0')}
function show(html){modal.innerHTML=html;modal.showModal()}
const closeBox=()=>modal.close()
function home(){
 previousPanel=null
 mode='home';soundtrack.scene('home');closeBox()
 main.innerHTML=`<nav><button class="shopHome" onclick="market()"><img src="goods/store.svg" alt="">清华园小卖部</button><button aria-label="声音设置" class="round soundButton" onclick="soundtrack.settings()">${soundtrack.symbol()}</button></nav>
 <section class="home"><h1>我的车呢<span>？</span></h1><div class="ribbon">清华园连连看</div>
 <div class="homeActions"><button class="gold" onclick="ping();garage()">${icon('play')} 开始游戏</button>
 <button class="rmenu" onclick="board()">清华园风云榜</button>
 <button onclick="help()">${icon('help')} 玩法说明</button></div></section>
 <div class="coverSlot"><div class="coverArt"></div>
 <button class="expandArt" aria-label="查看完整封面" onclick="viewCover()"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/></svg></button></div>`
 installBook()
}

function viewCover(){
 const art=$('.home').classList.contains('away')?'away':'cover'
 show(`<div class="fullArt"><img src="${art}.webp" alt="清华园校园封面"><button onclick="closeBox()">返回首页</button></div>`)
}
function help(){show(`<h2>连线救出小电驴</h2><p>选车时可切换普通与困难。点击首页奇遇录查看月夜解锁进度。困难模式车辆更多、开路更长、时间更短。同一难度从宿舍连续打通四关自动上榜，每关任选一种道具用一次。请从「我的车」到标记的出口清出一条路，<b>路通即可出发</b>。点「开出去上课」立即结算，或继续冲分，时间到时若路通会自动出发。</p><p>点两辆同款车，沿棋盘内的空格横竖连接。直连得 100 分，拐一次得 120 分，拐两次得 150 分。不能穿过其他车。3 秒内再消一对可获得连击加成。</p><p>食堂饭点会有同学成对停车或离开。六教每局换门出发，绕到对面的出口，可跨区连线，不能穿楼。第四关有固定障碍和临时封路。时间到须仍有路。</p><p><b>人潮危机 · 普通和困难模式</b><br>前 8 秒可安心观察。久未消除会触发人潮，预警时消掉一对即可解除。宿舍路通后永久安全，其余关卡保护 10 秒，之后可能再堵。名牌可全关禁停 30 秒。</p><p>5 连击冻结拥堵 5 秒，10 连击免疫人潮 10 秒。8 和 15 连击分别让 1 对、3 对车离场。普通李兆基关卡的 10 连击免疫为 8 秒，15 连击移走 2 对。点小地图定位，点中心恢复全景。出路可以任意转弯。车旁数字表示沿途最少要清走的车辆数。通关赚积分，在清华园小卖部购买道具，从背包使用。豆角提示、学生会名牌、阿姨洗牌和定点挪车均需购买。死局自动免费洗牌。</p><button class="gold" onclick="closeBox()">知道了</button>`)}
const stages=['','紫荆宿舍','紫荆食堂','六教','李兆基大楼']
let level=Number(new URLSearchParams(location.search).get('level'))
if(![1,2,3,4].includes(level))level=1
function garage(stage=level){
 level=stage
 mode='garage';closeBox()
 main.innerHTML=`<section class="wrap"><div class="card garage"><h2>今天救哪辆车？</h2>${difficultyControls(level)}
 ${showroom()}
 <small class="tourNote">${level===1?'连过四关自动公开成绩 · 每关可用一件道具':'单关练习 · 从宿舍开始连过四关才能上榜'}</small>
 <div class="line"><button onclick="home()">返回首页</button><select aria-label="选择关卡" onchange="garage(+this.value)">${stages.slice(1).map((name,i)=>`<option value="${i+1}" ${level===i+1?"selected":""}>${i+1} · ${name}</option>`).join("")}</select><button class="gold" onclick="enterChapter(level)">开始连线</button></div></div></section>`
}
home()
