"""v2.4 economy and tools, isolated Chromium profile on port 3000."""
from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which('chromium'))
    t=b.new_page(viewport=dict(width=390,height=844))
    t.set_default_timeout(6500)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    ev=t.evaluate
    t.goto('http://localhost:3000/')
    t.click('.shopHome')
    assert t.locator("article button:disabled").count()==4
    t.click('.backGame')
    assert ev("""()=>{
      level=1;score=100000
      settle(false);if(wallet().balance!==0)return false
      let prev=0
      for(const n of [1300,800,800,480,480,480,240]){
        settle(true);if(wallet().balance-prev!==n)return false
        prev+=n
      }
      let w=wallet();w.day='yesterday';saveWallet(w);settle(true)
      if(wallet().balance!==prev+800)return false
      level=4;score=8000;prev=wallet().balance;settle(true)
      return wallet().balance===prev+4300
    }""")
    ev('localStorage.clear();saveWallet({...wallet(),balance:24000})')
    t.click('.shopHome')
    t.locator('article button').first.click()
    t.get_by_text('取消',exact=True).click()
    assert ev('wallet().balance===24000')
    for i in range(4):
        t.locator('.tabs button').first.click()
        t.locator('article button').nth(i).click()
        t.click('dialog .gold')
    t.reload()
    assert ev("wallet().stock.join()==='1,1,1,1'&&wallet().balance===0")
    print('wallet, purchase, reload OK')
    ev("sound=false;start(2);trafficTick(3700);trafficTick(6100);nextTrip=0;trafficTick(6400)")
    assert ev("trip.inward")
    t.locator('.tools button').last.click()
    t.wait_for_timeout(250)
    assert ev("mode==='market'")
    t.locator('article button').nth(1).click()
    assert ev("badgeActive()&&!trip&&used[1]===1")
    assert ev("""()=>{
      let x=badgeEnd-300
      arriving=true;beginTrip(x)
      if(trip?.inward)return false
      resetTraffic();arriving=true;beginTrip(badgeEnd+1)
      return trip?.inward
    }""")
    for i in (0,2,3):
        ev('start(1)')
        t.locator('.tools button').last.click()
        t.locator('article button').nth(i).click()
        if i==0:
            assert t.locator('.clue').count()==2
            for _ in range(2):t.locator('.clue').first.click()
        if i==3:
            t.click('#aim')
            assert ev('wallet().stock[3]===1')
            ev("market('bag');activate(3)")
            before=ev('score')
            t.locator('.tile').first.click()
            assert ev('score')==before and t.locator('.tile').count()==49
    assert ev("wallet().stock.every(n=>!n)")
    print('all four tools OK')
    assert ev("""()=>{
       for(let n=1;n<=4;n++){
         start(n)
         saveWallet({...wallet(),stock:[4,3,3,3]})
         if(n===4){
           market('bag');activate(1)
           runEvent('下课铃',100);trafficTick(2600)
           runEvent('上课高峰',2700);if(trip)return false
           runEvent('奶蛙车聚会',3000);if(trip)return false
         }
         if(n!==4){
           market('bag');activate(3)
           pick(lot.cells.findIndex(m=>m!=null))
         }
         const stock=wallet().stock.join()
         market('bag')
         for(let j=0;j<4;j++){
           if(!blocked(j)||spend(j))return false
           activate(j)
         }
         if(targeting||wallet().stock.join()!==stock)return false
         exitMarket()
       }
       return true
    }""")
    assert not errors,errors
    print('shared tool cap and level 4 traffic OK')
