const categories={time:'最快通关',score:'最高积分',best:'最高连击',pairs:'最少消除'}
const frogNames=['捧肚','托腮','思考','鼠鼠','侦探','秋叶','无能为力','圣诞','害羞']
const raceAvatars=[0,9,10,11,12,13,14,15,16]
const rankEscape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const displayMetric=(k,v)=>v==null?'—':k==='time'?(v/100).toFixed(2)+' 秒':fmt(v)+({score:' 分',best:' 连击',pairs:' 对'})[k]
let identityKey,ranking,rankHard=false,metric='time',rankRequest=0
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
 const j=Math.max(0,raceAvatars.indexOf(i))
 return `<span class="face f${raceAvatars[j]}" style="--portrait:url(fleet/${raceAvatars[j]}.webp)" role="img" aria-label="${models[raceAvatars[j]][0]}"></span>`
}
function rankFrame(content){
 mode='rank';closeBox()
 main.innerHTML=`<section class="rankScreen"><div class="honor">
 <div class="rhead"><button onclick="home()">‹ 首页</button><div class="honorTitle"><h2>清华园风云榜</h2><span>四关总榜</span></div><button onclick="editIdentity()" ${ranking?'':'disabled'}>我的身份</button></div>${content}</div></section>`
 localize(main)
}
let archive=false
async function board(hard=difficult,k=metric,old=false){
 archive=!hard&&old
 const seq=++rankRequest
 rankHard=hard;metric=k
 rankFrame('<p role="status">正在读取成绩…</p>')
 try{
   await lastSubmission
   const pending=(await flushTours())||uploadWarning
   const data=await rankApi('tourBoard',{hard,metric:k,layered:!hard&&!archive})
   if(seq!==rankRequest||mode!=='rank')return
   ranking={...data,pending}
   renderRank()
 }catch(e){
   if(seq===rankRequest&&mode==='rank')rankFrame('<p>榜单连接失败，请检查网络。</p><button onclick="board(rankHard)">重试</button>')
 }
}
function renderRank(){
 const {profile:p,records}=ranking
 const rows=ranking.rows.map(r=>({...r,name:r.name||(language==='en'?'Rider ':'骑士 ')+r.player,ride:r.ride??0,avatar:r.avatar??0}))
 const tabs=['普通','困难'].map((s,i)=>`<button aria-pressed="${!!i===rankHard}" onclick="board(${!!i})">${s}</button>`).join('')
 const mine=rows.findIndex(r=>r.player===p.id)
 const gap=mine>0?Math.abs(rows[mine-1][metric]-rows[mine][metric]):0
 const secondary={time:'pairs',score:'time',best:'score',pairs:'time'}[metric]
 const tie=mine>0&&rows[mine-1][secondary]!==rows[mine][secondary]?'同成绩，按'+categories[secondary]+'排序':'同成绩，先提交者在前'
 const podium=[1,0,2].map(i=>{
   const r=rows[i]
   return `<div class="stand s${i}">${r?portrait(r.avatar):`<span class="vacant"><img src="fleet/${[0,9,12][i]}.webp" alt=""></span>`}<strong ${r?'translate="no"':''}>${r?rankEscape(r.name):'虚位以待'}</strong>
   <div>${r?displayMetric(metric,r[metric]):'—'}</div><b>${i+1}</b></div>`
 }).join('')
 const list=rows.map((r,i)=>`<div class="rrow ${mine===i?'self':''}"><b>${i+1}</b>${portrait(r.avatar)}<div><span translate="no">${rankEscape(r.name)}</span>${mine===i?' · 我':''}<small><span translate="no">${rankEscape(r.school)}</span> ${rankEscape(r.title)}</small></div><img src="fleet/${r.ride}.webp" alt="${models[r.ride][0]}"><strong>${displayMetric(metric,r[metric])}</strong></div>`).join('')
 const record=values=>Object.keys(categories).map(k=>`<span>${categories[k]}<b>${displayMetric(k,values[k])}</b></span>`).join('')
 rankFrame(`<div class="rtabs">${tabs}</div>
 <div class="rtabs medals">${Object.entries(categories).map(([k,name])=>`<button aria-pressed="${metric===k}" onclick="board(rankHard,'${k}',archive)">${name}</button>`).join('')}</div>
 <div class="rbar"><small>${archive?'经典榜 · ':''}${rows.length} 人通关</small>${rankHard?'':`<button onclick="board(false,metric,!archive)">${archive?'返回新榜':'查看旧榜'}</button>`}<button onclick="board(rankHard,metric,archive)">刷新</button></div>
 <div class="podium">${podium}</div>
 <div class="rlist">${list||'还没有人连过四关，来争第一名吧！'}</div>
 <div class="myLine">${mine<0?'我 · 还未上榜':'我 · 第 '+(mine+1)+' 名　'+displayMetric(metric,rows[mine][metric])} ${mine>0?' · '+(gap?'距上一名 '+displayMetric(metric,gap):tie):''}</div>
 <details><summary>我的纪录与上榜规则</summary><h4>${rankHard?'困难':'普通'} · 四关个人最佳</h4><div class="records">${record(records)}</div>
 <p>选同一难度，从宿舍连过四关，成绩就会自动公开。中途失败、重玩、回首页或刷新会中断挑战。每关可用一件道具。总用时只算游玩时间，积分和消除对数相加，连击取四关最高。每人每项保留历次最佳。时间相同看消除数，积分相同看用时，连击相同看积分，消除数相同看用时。仍相同则先提交者优先。</p>
 <p>本机身份 · ${p.id?'骑士 '+p.id:'首次挑战时生成编号'}。昵称可改，换设备或清除网站数据后无法自动找回。</p></details>
 <div class="entry"><small>${archive?"旧榜仅供回顾，新成绩计入新榜":"从宿舍连过四关，成绩自动公开"}</small>
 <button class="gold" onclick="chooseDifficulty(rankHard,1)">挑战${rankHard?'困难':'普通'}四关</button></div>
 <div id="rankWarn" role="status">${rankEscape(ranking.pending)}</div>`)
}
function editIdentity(){
 ++rankRequest
 const {profile:p,earned}=ranking
 const ride=p.ride??(car[0]>16?0:car[0])
 rankFrame(`<form class="identity" onsubmit="saveIdentity(event)"><h3>我的校园身份</h3><small>昵称、学院和四关成绩将在榜单公开。建议使用化名，学院可留空。</small>
 <div class="fields"><label>昵称<input name="nickname" required maxlength="12" placeholder="2～12 个字" value="${rankEscape(p.name)}"></label>
 <label>学院 · 选填<input name="school" maxlength="24" placeholder="可留空" value="${rankEscape(p.school)}"></label></div>
 <div class="faces">${raceAvatars.map((i,j)=>`<label><input type="radio" name="avatar" value="${i}" ${(p.avatar??0)===i?'checked':''}>${portrait(i)}${frogNames[j]}</label>`).join('')}</div>
 <div class="fields"><label>个人座驾<select name="ride" onchange="this.nextElementSibling.src='fleet/'+this.value+'.webp'">${[...raceAvatars,1,2,3,4].map(i=>`<option value="${i}" ${ride===i?'selected':''}>${models[i][0]}</option>`).join('')}</select><img src="fleet/${ride}.webp" alt=""></label>
 <label>荣誉称号<select name="title">${earned.map(s=>`<option value="${rankEscape(s)}" ${p.title===s?'selected':''}>${s}</option>`).join('')}</select></label></div>
 <small>上榜后这些资料会展示给其他玩家，请勿填写真实姓名或学号。身份由此浏览器保管，清除站点数据后无法找回。</small><p id="rankWarn"></p>
 <button type="button" onclick="renderRank()">返回</button> <button class="gold">保存身份</button></form>`)
}
async function saveIdentity(e){
 e.preventDefault()
 const d=Object.fromEntries(new FormData(e.target))
 try{
   await rankApi('profile',{name:d.nickname,school:d.school,avatar:+d.avatar,ride:+d.ride,title:d.title})
   if(mode==='rank')await board(rankHard)
 }catch(e){if($('#rankWarn'))setCopy($('#rankWarn'),e.message)}
}
// Only the result screen's Next button can carry a run to the next stage.
let tour=null,carryTour=false,trace=null
function advanceTour(){
 carryTour=!!tour&&tour.stages.length===level
 enterChapter(level+1)
}
function openTourStage(){
 trace=null
 if(night)tour=null
 else if(level===1){
   const hard=lot.hard
   const run={hard,stages:[],ticket:null}
   tour=run
   run.ticket=rankApi('tourStart',{hard,layered:lot.layered}).catch(()=>{
     if(run===tour&&mode==='play')message('没连上排行榜，这局不能上榜',4500)
     return null
   })
 }else if(!carryTour||!tour||tour.hard!==lot.hard||tour.stages.length!==level-1)tour=null
 carryTour=false
 if(!tour)return
 const {cols,rows,gate,seed,types,hard}=lot
 trace={cells:lot.cells.slice(),block:[],stage:{stage:level,hard,cols,rows,gate,seed,types:types.slice(),log:[]}}
}
function logTour(op,...args){
 const log=trace.stage.log
 log.push([op,Math.max(log.at(-1)?.[1]||0,playClock()),...args])
}
function tourDelta(){
 if(!trace)return
 const changes=[]
 lot.cells.forEach((v,k)=>{
   if(v!==trace.cells[k]){changes.push(k,v);trace.cells[k]=v}
 })
 if(changes.length)logTour('change',changes)
 const block=[...lot.closed]
 if(String(block)!==String(trace.block)){logTour('block',block);trace.block=block}
}
function tourPair(time,a,b){
 if(!trace)return
 tourDelta()
 const log=trace.stage.log
 log.push(['pair',Math.max(time,log.at(-1)?.[1]||0),a,b])
 for(const k of [a,b])trace.cells[k]=lot.back[k].at(-1)??null
}
function tourShuffle(paid){
 tourDelta()
 lot.shuffle()
 if(trace){
   logTour('shuffle',lot.cells.map(v=>v==null?'.':v.toString(36)).join(''),paid)
   trace.cells=lot.cells.slice()
 }
}
const pendingKey='campus.fullRun.'
const uploads=new Map()
async function submitTour(data){
 const key=pendingKey+data.token
 if(uploads.has(key))return uploads.get(key)
 const request=(async()=>{
   for(let n=0;n<3;n++){
     try{
       const result=await rankApi('tourFinish',data)
       try{localStorage.removeItem(key)}catch{}
       return result
     }catch(e){
       if(e.rejected){
         try{localStorage.removeItem(key)}catch{}
         throw e
       }
       if(n===2)throw Error('待同步 · 联网后打开风云榜重试')
       await new Promise(resolve=>setTimeout(resolve,450*(n+1)))
     }
   }
 })()
 uploads.set(key,request)
 try{return await request}finally{uploads.delete(key)}
}
async function flushTours(){
 let keys=[],message=''
 try{keys=Object.keys(localStorage).filter(k=>k.startsWith(pendingKey))}catch{}
 for(const k of keys){
   try{const d=JSON.parse(localStorage.getItem(k));if(d)await submitTour(d)}catch(e){message=e.message}
 }
 return message
}
// Keep network details on the leaderboard, away from the result card.
let lastSubmission=null,uploadWarning=''
function finishTour(win,time){
 if(night)return
 if(!win||!trace||!tour){
   trace=tour=null
   return
 }
 tourDelta()
 const s=trace.stage
 s.time=time;s.tool=used.findIndex(Boolean)
 // A final timer tick can arrive after the time limit.
 for(const row of s.log)row[1]=Math.min(row[1],time)
 tour.stages.push(s)
 trace=null
 if(level<4)return
 const run=tour
 tour=null
 uploadWarning=''
 lastSubmission=run.ticket.then(async ticket=>{
   if(!ticket){uploadWarning='开局时没连上排行榜，成绩未同步';return}
   const data={token:ticket.token,hard:run.hard,layered:!run.hard,stages:run.stages}
   let saved=false
   try{localStorage.setItem(pendingKey+ticket.token,JSON.stringify(data));saved=true}catch{}
   try{await submitTour(data)}
   catch(e){if(!saved||e.rejected)uploadWarning=e.message}
 })
}
function personalBest(elapsed){
 const w=wallet()
 const group=lot.hard?'hard':'ordinary'
 w[group]??={}
 const last=w[group][level]||{}
 const current={time:Math.round(elapsed/10),score,best,pairs}
 for(const [key,value] of Object.entries(current)){
   const minimize=key==='time'||key==='pairs'
   if(last[key]==null||(minimize?value<last[key]:value>last[key])){
     last[key]=value
   }
 }
 w[group][level]=last
 saveWallet(w)
}
