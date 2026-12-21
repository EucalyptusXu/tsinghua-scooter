let previousPanel=null
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const paths={home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',play:'M6 4L20 12L6 20Z',help:'M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',on:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',off:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15',pause:'M8 5V19M16 5V19',bell:'M4 17H20Q18 14 18 10A6 6 0 0 0 6 10Q6 14 4 17M10 20Q12 23 14 20M12 2V4'}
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
function help(){
 show(`<section class="howTo"><h2>怎么开出去？</h2>
 <p>点两辆同款车，连上就能消掉。连线只能横着走或竖着走，最多拐两次，不能穿过车和楼。</p>
 <p>给自己的车清出一条路，点<b>右下角的出发按钮</b>就过关。不用清空停车场，开车也不限转弯次数。</p>
 <details><summary>路通了，能继续消吗？</summary><p>可以！宿舍的路通了就不会再堵。其他三关有 10 秒保护，之后可能再堵。倒计时结束时，路还通就会自动出发。</p></details>
 <details><summary>怎么拿高分？</summary><p>直连得 100 分，拐一次 120 分，拐两次 150 分。3 秒内再消一对，就有连击加成。拥堵快满时，赶紧消一对，别让人潮涌进来。</p></details>
 <details><summary>道具和小地图怎么用？</summary><p>用积分去小卖部换道具，在背包里使用。每关只能用一次。点小地图切换区域，点中心看全景。</p></details>
 <details><summary>怎么上榜？</summary><p>选同一难度，从宿舍一口气连过四关，成绩会自动公开。单独选后面的关卡只算练习。</p></details>
 <button class="gold" onclick="closeBox()">知道了</button></section>`)
}
const stages=['','紫荆宿舍','紫荆食堂','六教','李兆基大楼']
let level=Number(new URLSearchParams(location.search).get('level'))
if(![1,2,3,4].includes(level))level=1
function garage(stage=level){
 level=stage
 mode='garage';closeBox()
 main.innerHTML=`<section class="wrap"><div class="card garage"><h2>请选择你的战车</h2>${difficultyControls()}
 ${showroom()}
 <div class="line"><button onclick="home()">返回首页</button><select aria-label="选择关卡" onchange="garage(+this.value)">${stages.slice(1).map((name,i)=>`<option value="${i+1}" ${level===i+1?"selected":""}>${i+1} · ${name}</option>`).join("")}</select><button class="gold" onclick="enterChapter(level)">开始上学</button></div></div></section>`
}
home()
