"""Run complete browser journeys against a fresh database, never the public site."""
from playwright.sync_api import sync_playwright
import os, subprocess, shutil, time

def test(scenario='boards',port=3187):
 server=subprocess.Popen(['node','tests/function-server.mjs' if os.getenv('TEST_POSTGRES')=='1' else 'server.cjs'],env=dict(os.environ,PORT=str(port),BOARD_DB=':memory:'))
 try:
  with sync_playwright() as p:
   b=p.chromium.launch(executable_path=shutil.which('chromium'))
   errors=[]
   def page(width,height):
    t=b.new_page(viewport=dict(width=width,height=height),has_touch=True)
    t.set_default_timeout(20000)
    t.on('pageerror',lambda e:errors.append(e.stack))
    t.goto('http://localhost:'+str(port)+'/')
    t.evaluate("sound=false;saveWallet({...wallet(),stock:[5,5,5,5],stories:{1:true,2:true,3:true,4:true,6:true},discoveries:{parade:true}})")
    return t
   t=page(1280,720)
   ev=t.evaluate
   viewer=page(390,844)
   t.click('.rmenu')
   t.wait_for_selector('.entry')
   assert ev("ranking.rows.length===0")
   t.click('.rhead button:last-child')
   t.fill('input[name=nickname]','骑车去上课')
   t.locator('.faces label').nth(2).click()
   t.click('.identity .gold')
   t.wait_for_selector('.entry')
   attempts=[]
   def capture(route):
    body=route.request.post_data_json
    if body['action']!='tourFinish':return route.continue_()
    attempts.append(body)
    if scenario=='lost' and len(attempts)==1:
     assert route.fetch().ok
     return route.abort('failed')
    if scenario=='late':
     reply=route.fetch()
     time.sleep(.4)
     return route.fulfill(response=reply)
    return route.continue_()
   t.route('**/api/rank',capture)
   for hard in ([False,True] if scenario=='boards' else [False]):
    ev('h=>board(h)',hard)
    t.click('.entry .gold')
    t.click('.garage .gold')
    scores=[]
    for i in range(4):
     assert ev('level===%s && !!trace && used.every(x=>!x)'%(i+1))
     stats=ev("""i=>{
       market('bag');activate(i)
       if(targeting)pick(lot.start)
       if(used[i]!==1)throw Error('tool')
       for(let j=0;j<200&&!road;j++){const [a,b]=lot.pair();pick(a);pick(b)}
       if(!road)throw Error('blocked')
       return [score,best,pairs]
     }""",i)
     scores.append(stats)
     t.click('#leave')
     if i<3:
      t.wait_for_selector('button[onclick="advanceTour()"]')
      assert len(attempts)==0
      t.click('button[onclick="advanceTour()"]')
    t.wait_for_selector('.finishCard .boardLink')
    assert not t.locator('.receipt,.resultInfo,#rankStatus').count()
    ev('lastSubmission')
    assert ev("!uploadWarning && !Object.keys(localStorage).some(k=>k.startsWith(pendingKey))")
    data=attempts[-1]
    assert data['hard']==hard
    if scenario=='lost':assert len(attempts)==2 and attempts[0]==attempts[1]
    if scenario=='late':
     assert ev("async()=>!!(await rankApi('tourStart',{hard:false})).token")
     assert ev("async d=>(await rankApi('tourFinish',d)).ranks",data)==[1,1,1,1]
    for metric in ['time','score','best','pairs']:
     viewer.evaluate("([h,k])=>board(h,k)",[hard,metric])
     assert viewer.locator('.rrow').count()==1
     row=viewer.evaluate('ranking.rows[0]')
     assert row['name']=='骑车去上课' and row['score']==sum(x[0] for x in scores)
     assert row['best']==max(x[1] for x in scores) and row['pairs']==sum(x[2] for x in scores)
     assert row['time']==(sum(s['time'] for s in data['stages'])+5)//10
    if not hard:
     viewer.evaluate("board(false,'time',true)")
     assert viewer.locator('.rrow').count()==0
     viewer.get_by_text('返回新榜').click()
     viewer.wait_for_selector('.rrow')
    print(scenario,hard,row['score'],row['pairs'],'OK')
    assert ev("""async d=>{
     const {token}=await rankApi('tourStart',{hard:d.hard,layered:d.layered})
     for(const bad of [d.stages.slice(1),d.stages.slice().reverse(),d.stages.map((s,i)=>i?s:{...s,log:[]})]){
       try{await rankApi('tourFinish',{hard:d.hard,layered:d.layered,token,stages:bad});return false}catch(e){if(!e.rejected)return false}
     }
     return true
    }""",data)
    attempts.clear()
   ev("start(4)")
   assert ev('!trace')
   assert not errors,errors
   print('PASS')
 finally:
  server.terminate()
  server.wait()
if __name__=='__main__':test()
