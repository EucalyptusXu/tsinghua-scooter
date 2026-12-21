const raceRules={parking,routeSeeds,multiplier}
const categories={time:'最快通关',score:'最高积分',best:'最高连击',pairs:'最少消除'}
const frogNames=['捧肚','托腮','思考','鼠鼠','侦探','秋叶','无能为力','圣诞','害羞']
const raceAvatars=[0,9,10,11,12,13,14,15,16]
const rankEscape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const displayMetric=(k,v)=>v==null?'—':k==='time'?(v/100).toFixed(2)+' 秒':fmt(v)+({score:' 分',best:' 连击',pairs:' 对'})[k]
const weekName=w=>new Date((w*7+4)*86400000).toISOString().slice(0,10)
let identityKey,ranking,rankLevel=1,metric='time',rankRequest=0,round=null,demoted=false
async function rankApi(action,params={}){
 if(!identityKey){
   try{identityKey=localStorage.getItem('campus.racer')}catch{}
   if(!identityKey){
     identityKey=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
     try{localStorage.setItem('campus.racer',identityKey)}catch{}
   }
 }
 const unlocked=[1,2,3,4].reduce((s,n)=>s|(wallet().first[n]?1<<(n-1):0),0)
 const r=await fetch('/api/rank',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,key:identityKey,unlocked,...params}),signal:AbortSignal.timeout(10000)})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('暂时连不上榜单，请稍后刷新')
 const result=await r.json()
 if(!r.ok)throw Object.assign(Error(result.error),{rejected:r.status===400&&result.error!=='请求失败，请重试'})
 return result
}
function portrait(i){
 const j=raceAvatars.indexOf(i)
 const details=[
   '<path d="M21 61q19-18 20 1m38-1q-19-18-20 1" stroke="#926030" stroke-width="8"/>',
   '<path d="M15 66 25 46m60 20L75 46" stroke="#865137" stroke-width="10"/>',
   '<path d="M33 70 48 55l8-3" stroke="#845332" stroke-width="9"/>',
   '<circle cx="18" cy="19" r="16" fill="#ffdf76"/><circle cx="82" cy="19" r="16" fill="#ffdf76"/>',
   '<path d="M16 21Q24 17 32 5H68L84 22Z" fill="#30336b"/><path d="M15 22H85M24 67H76" stroke="#364993" stroke-width="7"/>',
   '<path d="M8 54Q40 86 92 54L73 74H27Z" fill="#d57b32"/><path d="M48 14Q62 -4 79 10Q69 25 48 14Z" fill="#c57b24"/>',
   '<path d="M18 51 23 31 37 21" stroke="#885b38" stroke-width="9"/><path d="M30 64H70" stroke="#cb3443" stroke-width="8"/>',
   '<path d="M23 19Q31 -7 69 9L86 28 64 18Z" fill="#d33e48"/><path d="M22 21H74" stroke="white" stroke-width="8"/><circle cx="86" cy="28" r="7" fill="white"/>',
   '<path d="M21 46h10m38 0h10" stroke="#ff747c" stroke-width="8"/>'
 ][j]
 return `<span class="face f${i}" aria-label="${frogNames[j]}奶蛙"><svg viewBox="0 0 100 80" stroke="#50324c" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M12 65Q17 11 50 11T88 65Q50 88 12 65Z" fill="#ffd94d"/><g fill="#9ac465"><circle cx="33" cy="35" r="10"/><circle cx="67" cy="35" r="10"/></g><g fill="#292139"><circle cx="34" cy="35" r="5"/><circle cx="66" cy="35" r="5"/></g><path d="M42 48q8 ${j===1||j===3?6:0} 16 0"/>${details}</svg></span>`
}
function rankFrame(content){
 mode='rank';closeBox()
 main.innerHTML=`<section class="rankScreen"><div class="honor">
 <div class="rhead"><button onclick="home()">‹ 首页</button><h2>清华园风云榜</h2><button onclick="editIdentity()" ${ranking?'':'disabled'}>我的身份</button></div>${content}</div></section>`
}
async function board(stage=level,k=metric,period){
 const seq=++rankRequest
 rankLevel=stage;metric=k
 rankFrame('<p role="status">正在读取成绩…</p>')
 try{
   const data=await rankApi('board',{level:stage,metric:k,period})
   if(seq!==rankRequest||mode!=='rank')return
   ranking=data
   renderRank()
 }catch(e){
   if(seq===rankRequest&&mode==='rank')rankFrame('<p>榜单连接失败，请检查网络。</p><button onclick="board(rankLevel)">重试</button>')
 }
}
function renderRank(){
 const {week,period,weeks,profile:p,rows,records}=ranking
 const unlocked=n=>p.unlocks&(1<<(n-1))
 const tabs=stages.slice(1).map((s,j)=>`<button aria-pressed="${j+1===rankLevel}" onclick="board(${j+1})">${unlocked(j+1)?'':'🔒'}${s}</button>`).join('')
 const mine=rows.findIndex(r=>r.player===p.id)
 const gap=mine>0?Math.abs(rows[mine-1][metric]-rows[mine][metric]):0
 const secondary={time:'pairs',score:'time',best:'score',pairs:'time'}[metric]
 const tie=mine>0&&rows[mine-1][secondary]!==rows[mine][secondary]?'同成绩，按'+categories[secondary]+'排序':'同成绩，先提交者在前'
 const podium=[1,0,2].map(i=>{
   const r=rows[i]
   return `<div class="stand s${i}">${r?portrait(r.avatar):'<span class="vacant">?</span>'}<strong>${r?rankEscape(r.name):'虚位以待'}</strong>
   <div>${r?displayMetric(metric,r[metric]):'—'}</div><b>${i+1}</b></div>`
 }).join('')
 const list=rows.map((r,i)=>`<div class="rrow ${mine===i?'self':''}"><b>${i+1}</b>${portrait(r.avatar)}<div>${rankEscape(r.name)}${mine===i?' · 我':''}<small>${rankEscape(r.school)} ${rankEscape(r.title)}</small></div><img src="fleet/${r.ride}.webp" alt="${models[r.ride][0]}"><strong>${displayMetric(metric,r[metric])}</strong></div>`).join('')
 const record=values=>Object.keys(categories).map(k=>`<span>${categories[k]}<b>${displayMetric(k,values[k])}</b></span>`).join('')
 rankFrame(`<div class="rtabs">${tabs}</div>
 ${!unlocked(rankLevel)?`<div class="locked">${portrait(0)}<h3>首次通关后解锁 · ${stages[rankLevel]}</h3><p>先在普通模式打通出口，解锁本关四个榜单。</p><button class="gold" onclick="garage(rankLevel)">去普通模式</button></div>`:
 `<div class="rtabs medals">${Object.entries(categories).map(([k,name])=>`<button aria-pressed="${metric===k}" onclick="board(rankLevel,'${k}',${period})">${name}</button>`).join('')}</div>
 <div class="rbar"><select aria-label="比赛周" onchange="board(rankLevel,metric,+this.value)">${[week,...weeks].map(w=>`<option value="${w}" ${w===period?'selected':''}>${w===week?'本周':'历届'} · ${weekName(w)} 起</option>`).join('')}</select>
 <button onclick="board(rankLevel,metric,${period})">刷新</button></div>
 <div class="podium">${podium}</div>
 <div class="rlist">${list||'本周还没有成绩，来争第一名吧！'}</div>
 <div class="myLine">${mine<0?'我 · 本期还未上榜':'我 · 第 '+(mine+1)+' 名　'+displayMetric(metric,rows[mine][metric])} ${mine>0?' · '+(gap?'距上一名 '+displayMetric(metric,gap):tie):''}</div>
 <details><summary>我的纪录与比赛规则</summary><h4>个人排位最佳</h4><div class="records">${record(records)}</div><h4>本机普通模式最佳</h4><div class="records">${record(wallet().ordinary?.[rankLevel]||{})}</div><h4>本机困难模式最佳</h4><div class="records">${record(wallet().hard?.[rankLevel]||{})}</div>
 <p>北京时间周一零点换图。四榜分别保留本周最佳，跨周未完成的比赛不入榜。时间相同看消除数，积分相同看用时，连击相同看积分，消除数相同看用时。仍相同则先提交者优先。冠军称号下周可佩戴。</p></details>
 <div class="entry"><small>每周同图 · 禁用道具 · 暂停或切出转普通局</small>
 <button class="gold" onclick="${p.name?'beginRace(this)':'editIdentity()'}">${p.name?'开始本周排位':'创建身份参加排位'}</button></div>`}
 <div id="rankWarn" role="status"></div>`)
}
function editIdentity(){
 ++rankRequest
 const {profile:p,earned}=ranking
 const ride=p.ride??(car[0]>16?0:car[0])
 rankFrame(`<form class="identity" onsubmit="saveIdentity(event)"><h3>我的校园身份</h3><small>昵称、学院和排位成绩将在榜单公开。建议使用化名，学院可留空。</small>
 <div class="fields"><label>昵称<input name="nickname" required maxlength="12" placeholder="2～12 个字" value="${rankEscape(p.name)}"></label>
 <label>学院 · 选填<input name="school" maxlength="24" placeholder="可留空" value="${rankEscape(p.school)}"></label></div>
 <div class="faces">${raceAvatars.map((i,j)=>`<label><input type="radio" name="avatar" value="${i}" ${(p.avatar??0)===i?'checked':''}>${portrait(i)}${frogNames[j]}</label>`).join('')}</div>
 <div class="fields"><label>个人座驾<select name="ride" onchange="this.nextElementSibling.src='fleet/'+this.value+'.webp'">${[...raceAvatars,1,2,3,4].map(i=>`<option value="${i}" ${ride===i?'selected':''}>${models[i][0]}</option>`).join('')}</select><img src="fleet/${ride}.webp" alt=""></label>
 <label>荣誉称号<select name="title">${earned.map(s=>`<option ${p.title===s?'selected':''}>${s}</option>`).join('')}</select></label></div>
 <small>上榜后这些资料会展示给其他玩家，请勿填写真实姓名或学号。身份由此浏览器保管，清除站点数据后无法找回。</small><p id="rankWarn"></p>
 <button type="button" onclick="renderRank()">返回</button> <button class="gold">保存身份</button></form>`)
}
async function saveIdentity(e){
 e.preventDefault()
 const d=Object.fromEntries(new FormData(e.target))
 try{
   await rankApi('profile',{name:d.nickname,school:d.school,avatar:+d.avatar,ride:+d.ride,title:d.title})
   if(mode==='rank')await board(rankLevel)
 }catch(e){if($('#rankWarn'))$('#rankWarn').textContent=e.message}
}
async function beginRace(btn,n=rankLevel){
 btn.disabled=true
 const origin=mode,seq=++rankRequest
 try{
   const info=await rankApi('begin',{level:n})
   if(seq!==rankRequest||mode!==origin)return
   rankLevel=n
   car=[ranking.profile.ride,0]
   start(n,{...info,engine:weeklyRace(n,info.week),log:[]})
 }catch(e){btn.disabled=false;if($('#rankWarn'))$('#rankWarn').textContent=e.message}
}
function syncRace(t){
 const e=round.engine
 const notice=e.advance(t),s=e.status()
 if(level===4)challenge.closure=lot.closed.size?{kind:s.kind}:null
 $('#raceEvent').textContent=s.text
 if(notice){
   const i=selected
   paint()
   if(i!==null&&lot.cells[i]!=null){selected=i;cell(i).classList.add('chosen')}
   update();message(notice)
 }
}
function rankedButtons(win,waiting){
 const lock=waiting?'disabled':''
 const next=level+1
 const unlocked=ranking.profile.unlocks&(1<<(next-1))
 return `<div class="rankActions">
 ${win&&level<4?(unlocked?`<button class="gold" ${lock} onclick="beginRace(this,${next})">下一关排位赛 · ${stages[next]}</button>`:`<button ${lock} onclick="enterChapter(${next})">普通挑战 · 通关解锁${stages[next]}排位</button>`):''}
 <button ${lock} onclick="beginRace(this,${level})">再次挑战本关排位</button>
 <button class="boardLink" onclick="board(level)">返回风云榜</button></div><small id="rankWarn"></small>`
}
function raceResult(win,time){
 const info={text:demoted?'本局已转普通模式，不计排名':''}
 if(!win||!round)return info
 const game=session, payload={level,token:round.token,log:round.log,time}
 info.text='正在校验排位成绩，确认后可继续挑战…'
 function lockNext(waiting){
   info.waiting=waiting
   if(session!==game||mode!=='result')return
   for(const btn of document.querySelectorAll('.rankActions button:not(.boardLink)'))btn.disabled=waiting
   if($('#checkRank'))$('#checkRank').disabled=info.sending
 }
 function status(text){
   info.text=text
   if(session===game&&mode==='result'&&$('#rankStatus'))$('#rankStatus').textContent=text
 }
 async function send(){
   if(info.sending)return
   info.sending=true
   lockNext(true)
   if(info.retry)status('正在重新核对成绩…')
   try{
     let result
     for(let i=0;i<3&&!result;i++){
       try{
         if(i){
           status('正在确认成绩…')
           await new Promise(resolve=>setTimeout(resolve,450*i))
           const found=await rankApi('receipt',{level:payload.level,token:payload.token})
           if(!found.pending){result=found;break}
         }
         result=await rankApi('finish',payload)
       }catch(e){
         if(e.rejected&&!i){info.retry=false;status('未上榜 · '+e.message);return}
       }
     }
     if(!result){
       status('暂时无法确认，请联网后核对成绩')
       info.retry=true
       if(session===game&&$('#checkRank'))$('#checkRank').hidden=false
       return
     }
     info.retry=false
     if(session===game&&$('#checkRank'))$('#checkRank').hidden=true
     const {ranks,before,records}=result
     status('本周最佳名次 · '+Object.values(categories).map((s,i)=>s+' #'+ranks[i]+(before[i]>ranks[i]?' ↑'+(before[i]-ranks[i]):'')).join('　')+
       '\n个人历史最佳 · '+Object.keys(categories).map(k=>displayMetric(k,records[k])).join(' / '))
   }finally{
     info.sending=false
     lockNext(!!info.retry)
     if(session===game&&$('#checkRank'))$('#checkRank').hidden=!info.retry
   }
 }
 round.recheck=send
 send()
 return info
}
function personalBest(elapsed){
 const w=wallet()
 const group=lot.hard?'hard':'ordinary'
 w[group]??={}
 const last=w[group][level]||{}
 const current={time:Math.round(elapsed/10),score,best,pairs}
 const improved=[]
 for(const [key,value] of Object.entries(current)){
   const minimize=key==='time'||key==='pairs'
   if(last[key]==null||(minimize?value<last[key]:value>last[key])){
     last[key]=value
     improved.push(categories[key])
   }
 }
 w[group][level]=last
 saveWallet(w)
 return improved.length?'个人新纪录 · '+improved.join('、'):''
}
