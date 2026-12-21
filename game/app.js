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
 <div class="homeActions"><button class="gold" onclick="ping();garage(pageStage())">${icon('play')} 开始游戏</button>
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
 show(`<section class="howTo"><h2>玩法说明</h2>
 <p>一共 4 关，限时帮你的车找到出口！</p>
 <p>点两辆同款车，连上就能消除。连线最多拐两次，不能穿过车和楼。</p>
 <p>路通就能走，不用清空停车场。</p>
 <p>通关赚积分，去<b>清华园小卖部</b>换道具。</p>
 <p>同一难度连过四关，成绩自动登上<b>风云榜</b>。</p>
 <button class="gold" onclick="closeBox()">知道了</button></section>`)
}
const stages=['','紫荆宿舍','紫荆食堂','六教','李兆基大楼']
// Only a consecutive run of saved wins unlocks later stages. Reading a
// comic or finishing a later level in an earlier release cannot skip a gap.
function nextStage(){
 const cleared=wallet()[difficult?'hard':'ordinary']
 return [1,2,3,4].find(n=>!cleared?.[n])??5
}
function playable(n,next=nextStage()){
 return Number.isInteger(n)&&n>=1&&n<=Math.min(next,4)?n:next<=4?next:1
}
function pageStage(){
 return playable(Number(new URLSearchParams(location.search).get('level')))
}
let level=pageStage()
function garage(stage=level){
 const next=nextStage()
 level=playable(stage,next)
 const picker=next===1?'<span class="firstStop">紫荆宿舍</span>':
   `<select aria-label="选择关卡" onchange="garage(+this.value)">${stages.slice(1,next+1).map((name,i)=>
     `<option value="${i+1}" ${level===i+1?'selected':''}>${i+1===next?'继续':i+1} · ${name}</option>`).join('')}</select>`
 mode='garage';closeBox()
 main.innerHTML=`<section class="wrap"><div class="card garage"><h2>请选择你的战车</h2>${difficultyControls()}
 ${showroom()}
 <div class="line"><button onclick="home()">返回首页</button>${picker}<button class="gold" onclick="enterChapter(level)">开始上学</button></div></div></section>`
}
home()
