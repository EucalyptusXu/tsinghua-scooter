// The wallet is shared across levels. Only successes advance the local daily counter.
const saveKey='tsinghua.market.v24'
const items=[
 ['智能 AI 豆角的一次通话',3000,3,'高亮一对车，优先帮你开路'],
 ['学生会名牌',5000,2,'四关通用 · 禁停 30 秒，清空拥堵值'],
 ['召唤管车阿姨',6000,2,'重新排列剩余车辆，保留空位'],
 ['挪别人车',10000,2,'点选移走一辆车，不计分']
]
const rates=[null,[20,800,500],[25,1500,800],[30,2500,1200],[35,3500,1500]]
const fmt=n=>n.toLocaleString('en-US')
let fallback=null,marketFrom,used,badgeEnd,targeting
function wallet(){
 let w=fallback
 if(!w)try{w=JSON.parse(localStorage.getItem(saveKey))}catch{}
 if(!w)w={balance:0,stock:[0,0,0,0],first:{},best:{}}
 const day=new Date().toDateString()
 if(w.day!==day){w.day=day;w.count={}}
 return w
}
function saveWallet(w){
 try{localStorage.setItem(saveKey,JSON.stringify(w));fallback=null}
 catch{fallback=w}
}
function settle(win){
 const w=wallet(),[rate,cap,bonus]=rates[level]
 const n=(w.count[level]||0)+1
 const percent=n<=3?100:n<=6?60:30
 const base=win?Math.floor(Math.min(cap,Math.floor(score*rate/100))*percent/100):0
 const first=win&&!w.first[level]?bonus:0
 if(win){
   w.balance+=base+first
   w.count[level]=n;w.first[level]=true
   w.best[level]=Math.max(w.best[level]||0,score)
   saveWallet(w)
 }
 return '<div class="receipt"><strong>积分 +'+fmt(base+first)+'　余额 '+fmt(w.balance)+'</strong><br>'+
 (win?'今日第 '+n+' 次通关 · 收益 '+percent+'%'+(first?' · 含首通 +'+first:''):'未通关，本局不入账')+
 (fallback?'<br>浏览器禁止存储，仅本页有效':'')+'</div>'
}
function badgeActive(clock=performance.now()-startAt){return clock<badgeEnd}
function blocked(i){
 if(marketFrom!=='play')return '局内使用'
 if(emptyLot())return '已清场'
 if(used[i]>=items[i][2])return '已达上限'
 if(i===1){
   if(badgeActive(paused-startAt))return '生效中'
   if(level===1&&road)return '车流已停'
 }
 if(i===0&&$('.clue'))return '已提示'
 if(i===2&&new Set(lot.cells.filter(m=>m!=null)).size<2)return '无需洗牌'
 return ''
}
function market(tab='shop',note=''){
 if(mode==='play'&&round)return
 if(mode!=='market'){
   if(mode!=='home'&&!live())return
   marketFrom=mode
   if(mode==='play'){paused=performance.now();cancelTarget()}
   mode='market'
 }
 const w=wallet(),bag=tab==='bag',rules=tab==='rules'
 const panel=rules?'<p>通关后按得分比例兑换，先取整并封顶，再乘当日收益比例向下取整。首次通关另加奖励。</p><table><tr><th>地点</th><th>比例</th><th>上限</th><th>首通</th><th>今日通关</th></tr>'+
 rates.slice(1).map(([r,c,f],j)=>'<tr><td>'+stages[j+1]+'</td><td>'+r+'%</td><td>'+c+'</td><td>'+(w.first[j+1]?'已领':'+'+f)+'</td><td>'+(w.count[j+1]||0)+'</td></tr>').join('')+
 '</table><p>各关独立计算。每天前 3 次全额，第 4～6 次为 60%，之后为 30%。当地零点重置。失败和退出不发积分，已用道具不退。积分与背包保存在当前浏览器。</p>':
 '<div class="shelves">'+items.map(([name,cost,limit,desc],i)=>{
   const reason=bag?(w.stock[i]?blocked(i):'未拥有'):(cost>w.balance?'积分不足':'')
   return `<article><img src="goods/${i}.webp" alt=""><div><h3>${name}</h3><small>${desc}</small>
   <div class="price">${bag?(marketFrom==='play'?'本局剩 '+(limit-used[i])+' 次':'每局限 '+limit+' 次'):fmt(cost)+' 积分'} <em>持有 ${w.stock[i]}</em></div></div>
   <button ${reason?'disabled':''} onclick="${bag?'activate':'confirmBuy'}(${i})">${reason||(bag?'使用':'购买')}</button></article>`
 }).join('')+'</div>'
 modal.className='market'
 show(`<img class="counter" src="goods/counter.webp" alt="奶蛙店长在校园小卖部递出汽水"><div class="shopHead"><h2>清华园小卖部</h2><b>积分 ${fmt(w.balance)}</b><button onclick="exitMarket()" aria-label="关闭">×</button></div>
 <div class="tabs">${['小卖部','我的背包','积分规则'].map((s,i)=>`<button aria-pressed="${tab===['shop','bag','rules'][i]}" onclick="market('${['shop','bag','rules'][i]}')">${s}</button>`).join('')}</div>
 <div class="shopNote" role="status">${note||(bag?'道具跨关保留，用一次少一件。':'奶蛙店长 · 今天也要顺利骑车去上课哦！')}${fallback?' · 仅本页保存':''}</div>${panel}
 <button class="backGame" onclick="exitMarket()">${marketFrom==='play'?'已暂停 · 返回游戏':'返回首页'}</button>`)
 modal.scrollTop=0
}
function exitMarket(){
 modal.className=''
 if(marketFrom==='play')resume()
 else{mode='home';closeBox()}
}
function confirmBuy(i){
 const [name,cost]=items[i]
 if(wallet().balance<cost)return market('shop','积分不足')
 show(`<img class="counter" src="goods/counter.webp" alt="奶蛙店长在校园小卖部递出汽水"><div class="confirm"><img src="goods/${i}.webp" alt=""><h2>${name}</h2>花费 ${fmt(cost)} 积分购买 1 件？<p>购买后余额 ${fmt(wallet().balance-cost)} 积分</p>
 <div class="line"><button onclick="market()">取消</button><button class="gold" onclick="buy(${i})">确认购买</button></div></div>`)
}
function buy(i){
 const w=wallet(),[name,cost]=items[i]
 if(w.balance<cost)return market('shop','积分不足')
 w.balance-=cost;w.stock[i]++;saveWallet(w)
 ping(980);market('bag',name+' 已放入背包')
}
function spend(i){
 const w=wallet()
 if(!w.stock[i]||used[i]>=items[i][2])return false
 w.stock[i]--;used[i]++;saveWallet(w);return true
}
function activate(i){
 if(mode!=='market'||blocked(i))return
 if(i===3){
   exitMarket();unselect();targeting=true;$('#aim').hidden=false
   $('#view').classList.add('aiming');return
 }
 const hint=i===0?lot.hint():null
 if(i===0&&!hint)return market('bag','暂时没有可提示的车')
 if(!spend(i))return market('bag','库存不足')
 exitMarket()
 if(i===0){
   unselect();resetMove()
   hint.move.forEach(k=>cell(k).classList.add('clue'))
   if(lot.twin)focusPair(hint.move)
   else resizeBoard(1)
   message('豆角 · '+hint.text,3000)
 }else if(i===1){
   badgeEnd=performance.now()-startAt+30000
   protectParking(playClock())
   $('#permit').hidden=false
   message('学生会正在管理停车，请稍后再来！',2300)
 }else{
   resetMove();lot.shuffle();paint()
   $('#tiles').animate([{opacity:.3,translate:'0 -10px'},{opacity:1,translate:'0 0'}],420)
   message('管车阿姨 · 已重新排好车辆！')
   ping(1250,.22)
 }
 update();ping(830)
}
function cancelTarget(){
 targeting=false;$('#aim').hidden=true;$('#view').classList.remove('aiming')
}
function removeBike(i){
 cancelTarget()
 if(!spend(3)){message('背包里没有挪车道具了');return}
 resetMove();unselect();lot.cells[i]=null
 // After two different removals, rebalance just one model, never a second bay.
 const odd=new Set()
 for(const m of lot.cells)if(m!=null){if(odd.has(m))odd.delete(m);else odd.add(m)}
 if(odd.size===2){
   const [a,b]=odd
   lot.cells[lot.cells.indexOf(a)]=b
 }
 paint();recover();update();ping(460)
 message(road?'已挪车，出口畅通！':'已挪走这辆车，不计分')
}
function recover(){
 if(emptyLot()||lot.pair(true))return false
 resetMove()
 if(lot.cells.filter(m=>m!=null).length===1){
   lot.cells.fill(null);paint();message('最后一辆落单车被车主骑走了')
 }else{
   lot.shuffle();paint();message('没有可连的车，已免费洗牌')
 }
 return true
}
