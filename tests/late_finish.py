"""Delay a valid finish across another start. No public API calls."""
from playwright.sync_api import sync_playwright
import os, subprocess, time, shutil
server=subprocess.Popen(['node','server.cjs'],env=dict(os.environ,PORT='3211',BOARD_DB=':memory:'))
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=shutil.which('chromium'))
  errors=[]
  players=[]
  def check(t):
   t.wait_for_selector('.honor')
   t.wait_for_function("ranking && ranking.profile.name && document.querySelector('.entry')")
  for i,(w,h) in enumerate([(1366,768)]):
   t=b.new_page(viewport=dict(width=w,height=h))
   players.append(t)
   t.set_default_timeout(12000)
   t.on('pageerror',lambda e:errors.append(str(e)))
   t.goto('http://localhost:3211/')
   ev=t.evaluate
   ev('sound=false')
   ev("()=>{const w=wallet();w.first={1:true,2:true,3:true,4:true};saveWallet(w)}")
   solve="""()=>{for(let i=0;i<100&&!road;i++){const [a,b]=lot.pair();pick(a);pick(b)}return [score,pairs]}"""
   t.click('.rmenu')
   t.wait_for_selector('.entry')
   t.click('.entry button')
   t.fill('input[name=nickname]', ['骑车去上课','豆角同学'][i])
   t.fill('input[name=school]','测试学院')
   t.locator('.faces label').nth(i+1).click()
   t.click('.identity .gold')
   check(t)
   t.click('.entry button')
   t.wait_for_selector('.raceLabel')
   assert not t.locator('.tools button').count()
   if not i:layout=ev('lot.cells')
   else:assert layout==ev('lot.cells')
   held=[]
   def hold(route):
    if route.request.post_data_json['action']=='finish':held.append(route)
    else:route.continue_()
   t.route('**/api/rank',hold)
   print('first',ev(solve))
   t.click('#leave')
   t.wait_for_selector('.boardLink')
   assert t.locator('.rankActions .gold').is_disabled()
   assert t.get_by_text('再次挑战本关排位').is_disabled()
   # Simulate a new race starting in a second tab before the first finish arrives.
   assert ev("async()=>!!(await rankApi('begin',{level:2})).token")
   r=held[0].fetch()
   assert r.status==200,r.json()
   held[0].fulfill(response=r)
   t.wait_for_function("document.querySelector('#rankStatus').textContent.includes('个人历史最佳')")
   assert ev("async()=> (await rankApi('board',{level:1,metric:'score'})).rows.length")==1
   t.click('.rankActions .gold')
   t.wait_for_function("level===2&&mode==='play'&&!!round")
   assert not errors,errors
   print('PASS: late finish counted after new ticket and next ranked level playable')
finally:
 server.terminate()
 server.wait()
