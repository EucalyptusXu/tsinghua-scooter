"""Two isolated browser profiles against a temporary, empty database."""
from playwright.sync_api import sync_playwright
import os, subprocess, time, shutil
server=subprocess.Popen(['node','server.cjs'],env=dict(os.environ,PORT='3187',BOARD_DB=':memory:'))
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=shutil.which('chromium'))
  errors=[]
  players=[]
  def check(t):
   t.wait_for_selector('.honor')
   t.wait_for_function("ranking && ranking.profile.name && document.querySelector('.entry')")
  for i,(w,h) in enumerate([(1366,768),(390,844)]):
   t=b.new_page(viewport=dict(width=w,height=h))
   players.append(t)
   t.set_default_timeout(12000)
   t.on('pageerror',lambda e:errors.append(str(e)))
   t.goto('http://localhost:3187/')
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
   t.click('.boardLink')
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
   print('weekly',ev(solve))
   t.click('#leave')
   t.wait_for_selector('.boardLink')
   print(t.inner_text('#rankStatus'))
   assert '本周最佳' in t.inner_text('#rankStatus')
   t.click('.boardLink')
   check(t)
   assert ev('ranking.rows.length')==i+1
  t=players[0]
  for m in ['score','time','best','pairs']:
   t.evaluate("m=>board(1,m)",m)
   assert t.evaluate("ranking.rows.length===2&&ranking.rows[0].player!==ranking.rows[1].player")
  t.screenshot(path='work/ranks.jpg')
  t=players[1]
  t.screenshot(path='work/ranks-phone.jpg')
  t.click('.entry button')
  t.wait_for_selector('.raceLabel')
  t.click('[aria-label=暂停]')
  assert t.evaluate('demoted&&!round')
  t.click('dialog .gold')
  assert t.locator('.tools button').count()==2
  assert not errors,errors
  print('PASS')
finally:
 server.terminate()
 server.wait()
