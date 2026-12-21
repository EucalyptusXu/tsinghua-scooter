"""Use a fresh browser and intercept rank calls, including when run on a deploy."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which('chromium'))
    t=b.new_page(viewport=dict(width=393,height=716),has_touch=True,is_mobile=True)
    t.set_default_timeout(10000)
    errors=[]
    t.on('pageerror',lambda err:errors.append(str(err)))
    t.route('**/api/**',lambda route:route.fulfill(json={'token':'local-test'}))
    ev=t.evaluate
    t.goto(os.getenv('GAME_URL','http://localhost:3000/').split('?')[0]+'?level=4')
    def snap(name):
        if os.getenv('SHOTS'):
            t.screenshot(path=os.environ['SHOTS']+'/'+name+'.png')
    def choices(*ids):
        assert t.locator('.garage option').evaluate_all('els=>els.map(e=>+e.value)')==list(ids)
    t.tap('.homeActions button:last-child')
    assert all(word in t.inner_text('.howTo') for word in ('4 关','出口','小卖部','道具','风云榜'))
    snap('help')
    t.tap('.howTo button')
    ev('sound=false;saveWallet({...wallet(),stories:{1:true,2:true,3:true,4:true,6:true}})')
    t.tap('.home .gold')
    assert ev('level===1') and not t.locator('select').count()
    snap('first')
    t.tap('.garage .gold')
    ev('until=0')
    t.tap('.finishCard .finishHome')
    t.tap('.home .gold')
    choices()
    t.tap('.garage .gold')
    for n in range(1,5):
        assert ev('level')==n
        ev("lot.cells.fill(null);paint();score=2420;pairs=best=11;update()")
        t.tap('#leave')
        ev("document.querySelector('#mine').getAnimations().forEach(a=>a.finish())")
        text=t.inner_text('dialog[open] .finishCard')
        assert '2420 分' in text and '消除 11 对 · 最高 11 连击' in text
        assert not any(word in text for word in ('积分','余额','收益','用时','新纪录','挑战','已过','已同步'))
        assert ev('wallet().ordinary[level].score===2420 && wallet().count[level]===1')
        if n==1:
            assert '宿舍通关，去紫荆食堂吧！' in text and ev('wallet().balance===984')
            snap('win')
            t.reload()
            t.tap('.home .gold')
            choices(1,2)
            assert ev('level===2')
            t.tap('.dOptions button:last-child')
            choices()
            assert ev('difficult && level===1')
            t.tap('.dOptions button:first-child')
            choices(1,2)
            assert ev('level===2')
            snap('second')
            t.tap('.garage .gold')
        elif n<4:
            t.tap('button[onclick="advanceTour()"]')
        else:
            t.tap('.finishHome')
            t.tap('.home .gold')
            choices(1,2,3,4)
        print('stage',n,'OK')
    ev('saveWallet({...wallet(),ordinary:{1:{},4:{}}});garage(4)')
    choices(1,2)
    assert ev('level===2')
    t.select_option('select','1')
    assert ev('level===1')
    assert not errors,errors
    b.close()
