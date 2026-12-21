"""Simulate losing every accepted result response across four consecutive ranked stages."""
from playwright.sync_api import sync_playwright
import os, subprocess, time, shutil
server=subprocess.Popen(['node','server.cjs'],env=dict(os.environ,PORT='3199',BOARD_DB=':memory:'))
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
   t.goto('http://localhost:3199/')
   ev=t.evaluate
   ev('sound=false;saveWallet({...wallet(),stories:{1:true,2:true,3:true,4:true,6:true},discoveries:{parade:true}})')
   t.click('.rmenu')
   t.wait_for_selector('.locked')
   assert ev("ranking.profile.unlocks===0")
   t.click('.locked button')
   t.click('.garage .gold')
   solve="""()=>{for(let i=0;i<100&&!road;i++){const [a,b]=lot.pair();pick(a);pick(b)}return [score,pairs]}"""
   print('ordinary',ev(solve))
   t.click('#leave')
   for n in range(2,5):
    t.click('dialog button.gold')
    ev(solve)
    t.click('#leave')
   t.click('.boardLink')
   t.wait_for_selector('.entry')
   ev("board(1)")
   t.click('.entry button')
   t.fill('input[name=nickname]', ['骑车去上课','豆角同学'][i])
   t.fill('input[name=school]','测试学院')
   t.locator('.faces label').nth(i+1).click()
   t.click('.identity .gold')
   check(t)
   t.click('.entry button')
   t.wait_for_selector('.raceLabel')
   t.click('.soundButton')
   assert '排位赛计时中' in t.inner_text('.mixer')
   assert ev("mode==='play'&&!!round&&!demoted")
   t.keyboard.press('Escape')
   assert ev("!modal.open&&mode==='play'&&!!round&&!demoted")
   assert not t.locator('.tools button').count()
   if not i:layout=ev('lot.cells')
   else:assert layout==ev('lot.cells')
   def drop_reply(route):
    if route.request.post_data_json['action']=='finish':
     r=route.fetch()
     print('server accepted',r.status,r.json().get('ranks'))
     route.abort('failed')
    else:route.continue_()
   t.route('**/api/rank',drop_reply)
   for n in range(1,5):
    t.wait_for_selector('.raceLabel')
    t.wait_for_function("n=>mode==='play'&&level===n",arg=n)
    assert ev('[level,!!round]')==[n,True]
    print('weekly',n,ev(solve))
    t.click('#leave')
    t.wait_for_selector('.boardLink')
    t.wait_for_function("document.querySelector('#rankStatus').textContent.includes('个人历史最佳')")
    if n<4:t.click('.rankActions .gold')
   t.click('.boardLink')
   check(t)
   assert ev('ranking.rows.length===1')
   assert not errors,errors
   print('PASS')
finally:
 server.terminate()
 server.wait()
