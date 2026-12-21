// Talk uses elapsed play time only. It never draws from the parking RNG.
// Each scene has an opening, a second half, and a final countdown.
const frogLines=[
 [
  ['月亮也没睡呀。','嘘，别吵醒室友。','车灯借我照照？','树影里有只蛙！','蛙也得打卡吗？','风把哈欠吹跑了。'],
  ['宿舍还亮着一盏灯。','谁还在赶作业呀？','我先眯一只眼。','月亮陪咱俩加班。','听见鸟叫了吗？','被窝还认得我吗？'],
  ['天边有点白了。','太阳要来接班啦！','快回寝！']
 ],
 [
  ['全校的车都在这？','我就眯了五分钟…','谁替我按了贪睡？','书带了，魂没带。','早八能外卖吗？','我的包子要凉了！'],
  ['室友都坐下了吧？','给我留个后排！','早餐改成课间吃。','我能蹭辆车吗？','课本先替我去。','我听见翻书声了！'],
  ['老师进教室了吧？','要点名了吧！','早八快迟到了！']
 ],
 [
  ['都来抢鸡腿啦？','闻着像糖醋里脊。','我还装得下个包子。','是谁点了两份饭？','肚子比车筐还满。','饭卡揣哪儿了？'],
  ['还能睡半小时吗？','困得想趴车座了。','借我靠一下嘛。','枕头在召唤我。','梦里还有鸡腿吗？','我的午休在缩水！'],
  ['还能眯十分钟！','午觉快泡汤啦！','快！抢救午休！']
 ],
 [
  ['车都绕楼一圈了！','我该从哪个门溜？','四个门，全是车。','这楼会自己转吗？','我好像来过这儿。','书包里谁在震？','今天组会谁讲？','这门课查考勤吗？'],
  ['小组群又响了。','投影仪连上了吗？','我的稿子呢？','让我先清清嗓子。','组长发来一个问号。','我先回个在路上。','这次真在路上！','给我留把椅子！'],
  ['组会要开始了！','组长又催啦！','先替我开个场！']
 ],
 [
  ['两栋楼，没条缝？','中间能挤过去吗？','我收收肚子。','这楼是双胞胎吧？','报告听懂几成？','我记住了茶歇。','左边还是右边？','车铃都按累了。'],
  ['室友问我到哪了。','还在楼下，真的。','今天走哪边近？','要不咱俩飞过去？','我蹬腿你掌舵！','蛙腿都蹬酸了！','枕头给我留着！','眼皮要合上了。'],
  ['室友要锁门啦！','被窝快凉啦！','快！我要睡了！']
 ]
]
const frogEvents={
 rush:[
  null,
  ['下课的都回来啦！','你们下课，我早八？','给出门的留条缝！'],
  ['干饭大军到了！','鸡腿今天半价吗？','都冲着那锅肉去的？'],
  ['上课铃把人召来了！','这节课要点名吧？','教室还有空位吗？'],
  ['报告厅坐得下吗？','谁的报告这么火？','大伙都来听讲啦！']
 ],
 arrival:[
  null,
  ['我刚腾的地儿！','又有人回寝啦。'],
  ['又来两个吃饭的！','这俩也来抢鸡腿？'],
  ['又有同学来上课啦！','踩着铃声到的吧？','车停好，快进教室！'],
  ['听报告的又来了！','楼下也要加座吗？']
 ],
 leave:['谢谢让路！','这俩先溜了！','顺路捎上我呗？'],
 move:['哎，车自己长腿了？','同学，往旁边挪点！','轻点儿，我怕痒。'],
 swap:['阿姨又给车调座了！','咦，换同桌啦？'],
 jam:['谁又把路堵上啦！','刚才明明能走的！'],
 truck:['我的快递到了吗？','师傅，借过一下！'],
 works:['这儿也在施工？','小心，绕开锥桶！'],
 streak:['五连！喘口气。','手速借我用用！'],
 immune:['十连！人都看呆了。','这手速，选课稳了！'],
 permit:['学生会的，借过！','名牌一亮，真管用！'],
 parade:['等等我，蛙友们！','蛙都跑哪儿去了？'],
 lamp:['谁提着灯来啦？','蛙友来接我了！'],
 rider:['还有人没睡呀？','夜骑也不叫我？'],
 cat:['嘘，小猫巡逻呢。','猫同学也上夜课？']
}
function resetSpeech(){
 lot.speech={counts:{},event:null}
}
function frogReact(kind,t=playClock()){
 const state=lot.speech
 if(road||lot.detour||until-startAt-t<=10000)return
 // A new crowd or a reblocked road takes precedence over casual chatter.
 const major=kind==='rush'||kind==='jam'||kind==='parade'||kind==='permit'
 if(!major&&state.event&&t<state.event.end)return
 const options=kind==='arrival'||kind==='rush'?frogEvents[kind][level]:frogEvents[kind]
 const index=state.counts[kind]||0
 state.counts[kind]=index+1
 state.event={line:options[index%options.length],end:t+3600}
 frogTalk(startAt+t)
}
function frogTalk(now=performance.now()){
 const left=until-now,t=Math.max(0,now-startAt),half=(until-startAt)/2
 const [first,second,hurry]=frogLines[night?0:level]
 const state=lot.speech
 if(state.event&&(road||lot.detour||left<=10000||t>=state.event.end))state.event=null
 let line
 if(road)line=night?'回寝喽！':'路通啦，走！'
 else if(lot.detour)line=lot.detour
 else if(state.event)line=state.event.line
 else if(left<=25000)line=hurry[left<=10000?2:left<=17000?1:0]
 else{
   const pool=t<half?first:second
   const slot=Math.floor((t<half?t:t-half)/12000)
   line=pool[(slot+session-1)%pool.length]
 }
 const bubble=$('#rescue')
 if(bubble.textContent!==line){
   bubble.textContent=line
   if(lot.ring)$('#locate span').textContent=line
   else $('.scoreboard').dataset.speech=line
 }
 bubble.classList.toggle('ready',!!road)
}
