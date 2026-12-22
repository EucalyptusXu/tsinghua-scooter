// The entry link can pin a language for judges. Otherwise reuse this browser's choice.
let language=new URLSearchParams(location.search).get('lang')
if(!['zh','en'].includes(language)){
 language='zh'
 try{if(localStorage.getItem('campus.language')==='en')language='en'}catch{}
}
function setDocumentLanguage(){
 document.documentElement.lang=language==='en'?'en':'zh-CN'
 document.title=language==='en'?'Where’s My Scooter? · Tsinghua Match & Ride':'我的车呢？ · 清华园电动车连连看'
}
setDocumentLanguage()

function languageButton(){
 return '<button type="button" class="language" onclick="toggleLanguage()" translate="no"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2 12h20"/></svg><span></span></button>'
}
function toggleLanguage(){
 language=language==='en'?'zh':'en'
 try{localStorage.setItem('campus.language',language)}catch{}
 const url=new URL(location.href)
 if(url.searchParams.has('lang')){
   url.searchParams.set('lang',language)
   history.replaceState(history.state,'',url)
 }
 setDocumentLanguage()
 // Change only labels. Keep board, timers, event handlers and form values intact.
 localize(main,true)
 if(modal.open)localize(modal,true)
 if($('.match')){
   $('.scoreboard').dataset.speech=$('#rescue').textContent
   if(lot.ring)drawMini()
 }
}

const word=s=>Object.hasOwn(englishCopy,s)?englishCopy[s]:s
function english(s){
 if(!/[\u3400-\u9fff]/.test(s))return s
 if(Object.hasOwn(englishCopy,s))return englishCopy[s]
 if(s.startsWith('选同一难度，从宿舍连过四关'))return 'Clear all four levels in order on one difficulty. A loss, retry, refresh or return home ends the run. You can use one item per level. Each board keeps your personal best. Tied for time? Fewer pairs wins. Tied for score or pairs? The faster run wins. For combos, the higher score wins. If you’re still tied, the earlier run wins.'
 if(s.startsWith('本机身份'))return 'Browser profile · '+(s.match(/骑士 (\S+?)。/)?.[1]||'ID assigned on your first run')+'. You can change your name. Your profile stays on this device. Clearing site data erases it.'
 if(s.startsWith('还差 · '))return 'Still needed · '+s.slice(5).split('、').map(word).join(', ')
 if(s.startsWith('✦')&&s.includes('奇遇录'))return '✦ '+word(s.split(' · ')[1].replace(/✦/g,'').trim())+' ✦'
 if(s.startsWith('豆角 · '))return 'Bean · '+english(s.slice(5))
 if(s.endsWith(' · 仅本页保存'))return english(s.split(' · 仅本页保存')[0])+' · Saved for this session only'
 if(s.includes('，后面是'))return s.split('，后面是').map(word).join(', behind it: ')
 if(s.includes('，点击画面翻页'))return word(s.split('，')[0])+'. Tap the picture to continue.'
 if(s.includes('快消一对！'))return s.split(' · ')[0].split('、').map(word).join(' & ')+' · Match a pair!'
 if(s.includes('小心再堵'))return s.includes('|')?'⚠ '+english(s.split('|')[1].trim()):'Exit may close!'
 if(s.includes(' · 等待人潮散去'))return word(s.split(' · ')[0])+' · Waiting for traffic'
 if(s.endsWith(' 已放入背包'))return word(s.split(' 已放入背包')[0])+' added to your bag.'
 if(s.startsWith('我 · 第'))return s.replace('我 · 第 ','My rank · #').replace(' 名','').replace('距上一名 ','Gap: ').replace('同成绩，先提交者在前','Tie: first submission wins').replace(/同成绩，按(.+)排序/,(_,k)=>'Tie: '+word(k)).replace(/([\d,.]+) (秒|分|对|连击)/g,(_,v,u)=>metricText(v,u))
 if(s.startsWith('第 ')&&s.includes(' 页，共'))return s.replace(/第 (\d+) 页，共 (\d+) 页/,'Page $1 of $2')
 if(s.includes(' · 第 ')&&s.endsWith(' 页'))return word(s.split(' · ')[0])+' · Page '+s.match(/\d+/)[0]
 for(const [pattern,render] of copyPatterns){
   const m=s.match(pattern)
   if(m)return render(...m.slice(1))
 }
 return s
}
function countText(n,unit){
 return n+' '+unit+(String(n)==='1'?'':'s')
}
function metricText(n,unit){
 if(unit==='对')return countText(n,'pair')
 if(unit==='连击')return n+'-hit combo'
 if(unit==='秒')return n+'s'
 return n+(n==='1'?' pt':' pts')
}
const copyPatterns=[
 [/^(\d+) 连击 ×(.+)$/, (n,v)=>n+'-hit combo ×'+v],
 [/^(继续|[1-4]) · (紫荆宿舍|紫荆食堂|六教|李兆基大楼)$/, (n,v)=>(n==='继续'?'Next':n)+' · '+shortPlace[v]],
 [/^(奶蛙系列|其他车型) · (\d+)$/, (v,n)=>word(v)+' · '+n],
 [/^下一关 · (.+) →$/,v=>'Next · '+word(v)+' →'],
 [/^消除 (\d+) 对 · 最高 (\d+) 连击$/, (a,b)=>countText(a,'pair')+' · Best combo '+b],
 [/^([\d,.]+) (秒|分|对|连击)$/, metricText],
 [/^试听 (\d+) 连击$/,v=>'Preview ×'+v],
 [/^积分 ([\d,]+)$/,n=>countText(n,'credit')],
 [/^([\d,]+) 积分$/,n=>countText(n,'credit')],
 [/^持有 (\d+)$/,n=>'Owned: '+n],
 [/^花费 ([\d,]+) 积分购买 1 件？$/,n=>'Buy one for '+n+' credits?'],
 [/^购买后余额 ([\d,]+) 积分$/,n=>'Balance after purchase: '+n],
 [/^(经典榜 · )?(\d+) 人通关$/, (old,n)=>(old?'Archive · ':'')+countText(n,'finisher')],
 [/^(普通|困难) · 四关个人最佳$/,v=>word(v)+' · Personal bests'],
 [/^清华园的一天\s*·\s*(.*)$/,n=>'A day at Tsinghua · '+n],
 [/^清华园手记\s*✦\s*(.*)$/,n=>'Campus secrets ✦ '+n],
 [/^(\S+) · (尾声|开篇)$/, (t,k)=>word(t)+(k==='尾声'?' · Epilogue':' · Chapter')],
 [/^(通关|进入)(.*)后解锁$/, (v,n)=>(v==='通关'?'Clear ':'Enter ')+(n==='夜间挑战'?'the night ride':word(n))+' to unlock'],
 [/^(0\d)\s+(.+)$/, (n,v)=>n+' · '+(v==='？？？'?'???':word(v))],
 [/^([✓○])\s+(.+)$/, (mark,v)=>mark+' '+word(v)],
 [/^(.+?)\s+(\d+\/50)$/, (v,n)=>word(v)+' '+n],
 [/^奶蛙们顺路帮你挪走了 (\d+) 对车！$/,n=>'The frogs took '+countText(n,'pair')+' with them!'],
 [/^发现黄色生物！奶蛙出逃 · 带走 (\d+) 对车$/,n=>'Frog escape! '+countText(n,'pair')+' gone'],
 [/^从(.*?)出发，绕楼去(.*)$/, (a,b)=>word(a)+' → '+word(b)],
 [/^(.*?)有同学在挪车$/,v=>'Scooter moved · '+word(v)],
 [/^这对能拿 (\d+) 分起$/,n=>'At least '+n+' pts for this pair.'],
 [/^(观察|名牌|保护|冻结|免疫|冷却) (\d+)秒$/, (v,n)=>word(v)+' '+n+'s'],
 [/^拥堵 (\d+%)$/,n=>'Congestion '+n],
 [/^10 连击 · 人潮免疫 (\d+) 秒$/,n=>'10-hit combo · Rush shield '+n+'s'],
 [/^(\d+) 连击 · 校园畅通，(\d+) 辆车离开$/, (n,v)=>n+'-hit combo · '+countText(v,'rider')+' left'],
 [/^人潮散去 · (\d+) 辆车停入$/,n=>'Rush over · '+n+' parked'],
 [/^(.+) · 步行入场$/,v=>word(v)+' · On foot'],
 [/^(.+) · (\d+) 辆$/, (v,n)=>word(v)+' · '+countText(n,'rider')],
 [/^3 秒后有(.+)$/,v=>word(v)+' in 3s'],
 [/^(.+) · (\d+) 秒(后)?$/, (v,n,soon)=>word(v)+(soon?' in ':' · ')+n+'s']
]

// Preserve the original strings for reversible, in-place switches. Weak keys
// let old views and transient messages go away as soon as they leave the DOM.
const originalCopy=new WeakMap()
// New tiles and riders may appear between screen renders. Labels here
// come exclusively from the fixed vehicle and obstacle catalogs.
function boardLabel(zh,key='aria-label'){
 return language==='en'?`data-zh="${zh}" ${key}="${english(zh)}"`:`${key}="${zh}"`
}
function localize(root,switching=false){
 const en=language==='en'
 for(const btn of root.querySelectorAll('.language')){
   btn.querySelector('span').textContent=en?'中文':'English'
   btn.lang=en?'zh-CN':'en'
   btn.title=en?'切换到中文':'Switch to English'
 }
 if(!en&&!switching)return
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 let node
 while(node=walker.nextNode()){
   if(node.parentElement.closest('[translate=no]'))continue
   const zh=originalCopy.get(node)??node.data
   if(!/[\u3400-\u9fff？]/.test(zh))continue
   if(!en){node.data=zh;continue}
   originalCopy.set(node,zh)
   const key=zh.trim()
   const short=node.parentElement.matches('.place')?shortPlace[key]:null
   node.data=key==='？'?'?':zh.replace(key,()=>short??english(key))
 }
 for(const el of root.querySelectorAll('[aria-label],[title],[alt],[placeholder]')){
   if(el.closest('[translate=no]'))continue
   const attrs=originalCopy.get(el)||{}
   for(const key of ['aria-label','title','alt','placeholder']){
     const value=el.getAttribute(key)
     if(!value)continue
     const zh=el.dataset.zh??attrs[key]??value
     if(!/[\u3400-\u9fff]/.test(zh))continue
     attrs[key]=zh
     el.setAttribute(key,en?english(zh):zh)
   }
   originalCopy.set(el,attrs)
 }
}
// Labels updated during a turn use a fast path. The scoreboard and clock
// should not cause a DOM scan on every animation frame.
function setCopy(el,zh){
 const old=el.firstChild
 if(old&&originalCopy.get(old)===zh)return
 const s=language==='en'?english(zh):zh
 if(el.textContent!==s)el.textContent=s
 if(el.firstChild)originalCopy.set(el.firstChild,zh)
 return true
}
