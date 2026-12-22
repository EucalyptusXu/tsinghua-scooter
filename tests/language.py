"""Test both languages with a fresh browser profile. Never send player data."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base = 'https://tsinghua-mobilecar.netlify.app/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport=dict(width=375, height=760), is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    if not os.getenv('LIVE_LANGUAGE'):
        def fixture(r):
            file = r.request.url.removeprefix(base).split('?')[0] or 'index.html'
            r.fulfill(path=Path('game')/file)
        page.route(base+'**', fixture)
    page.route('**/api/**', lambda r: r.abort())
    page.set_default_timeout(10000)
    ev = page.evaluate

    def check_english():
        # Ignore player content, the switch to Chinese and signs painted on buildings.
        leaks = ev(r"""()=>{
          const left=[]
          const scan=s=>{if(/[\u3400-\u9fff]/.test(s))left.push(s)}
          for(const el of document.querySelectorAll('main *, dialog[open] *')){
            if(el.closest('[translate=no],svg text'))continue
            for(const a of ['title','aria-label','alt','placeholder'])scan(el.getAttribute(a))
            for(const n of el.childNodes)if(n.nodeType===3)scan(n.data)
          }
          return [...new Set(left)]
        }""")
        assert not leaks, leaks

    page.goto(base)
    assert ev('document.documentElement.lang') == 'zh-CN'
    page.tap('nav .language')
    assert ev('document.documentElement.lang') == 'en'
    page.reload()
    assert page.inner_text('.home h1') == 'Where’s My Scooter?'
    check_english()
    ev('sound=false')
    missing = ev(r"""()=>[...Object.values(chapters).flat(2),...frogLines.flat(2),
      ...Object.values(frogEvents).flat(2),...models.flat()]
      .filter(s=>s&&/[\u3400-\u9fff]/.test(english(s+'')))""")
    assert not missing, missing
    assert ev('''()=>['北侧有同学在挪车','南侧有同学在挪车','1 人通关','2 人通关',
      '1 对','2 对','5 连击','1 积分','2 积分'].map(english)''') == [
        'Scooter moved · North', 'Scooter moved · South', '1 finisher', '2 finishers',
        '1 pair', '2 pairs', '5-hit combo', '1 credit', '2 credits']
    assert ev('''()=>['四关记录校验失败','榜单暂时不可用，请稍后重试'].every(
        key=>english(key)!==key)''')
    for panel in ['help()', 'market()', "market('bag')", 'journal()', 'diary()']:
        ev(panel)
        check_english()
        ev("mode==='market'?exitMarket():closeBox()")
    ev("saveWallet({...wallet(),balance:5000});market();confirmBuy(0)")
    check_english()
    ev('buy(0)')
    check_english()
    ev('exitMarket()')
    page.tap('.home .gold')
    assert page.locator('.dOptions button').all_text_contents() == ['Normal','Hard']
    check_english()
    page.tap('.garage .gold')
    check_english()
    page.tap('.skip')
    page.wait_for_selector('#board')
    check_english()
    ev('lot.pair().forEach(i=>pick(i))')
    page.tap('.soundButton')
    state = '[mode,paused,until,lot.seed,lot.cells,lot.back,score,pairs]'
    before = ev(state)
    assert before[0] == 'pause' and before[-1] == 1
    check_english()
    page.tap('.mixer .language')
    assert page.inner_text('.place') == '紫荆宿舍'
    assert ev(state) == before
    page.tap('.mixer .language')
    assert ev(state) == before
    check_english()
    page.tap('#audioDone')
    assert ev('mode') == 'play'
    print('Home, story, speech, marketplace, settings and active game OK')
    for n in [2,3,4,1]:
        ev('n=>{start(n,null,n===1);lot.pair().forEach(i=>pick(i))}', n)
        check_english()
        ev('pause()')
        check_english()
        ev('resume()')
    ev("""ranking={profile:{name:'普通',school:'日记',title:'清华园骑士',id:1},
        earned:['清华园骑士'],pending:'四关记录校验失败',records:{},rows:[{name:'普通',school:'日记',title:'清华园骑士',player:1,time:2700}]}
        renderRank()""")
    check_english()
    assert page.inner_text('.stand.s0 strong') == '普通'
    ev('editIdentity()')
    check_english()
    assert page.input_value('[name=title]') == '清华园骑士'
    assert page.input_value('[name=nickname]') == '普通'
    ev("home();for(let i=0;i<50;i++)poke($('.poke'))")
    check_english()
    ev('''home(); saveWallet({...wallet(),ordinary:{1:1,2:1,3:1,4:1},hard:{1:1},
           discoveries:{away:true,found:true,parade:true,dawn:true}});journal()''')
    check_english()
    ev('closeBox();garage(4)')
    check_english()
    page.goto(base+'?level=2&lang=zh')
    assert ev('language') == 'zh'
    page.tap('nav .language')
    assert '?level=2&lang=en' in page.url
    page.tap('nav .language')
    page.goto(base+'?lang=en')
    assert page.inner_text('.home h1') == 'Where’s My Scooter?'
    assert not errors, errors
    print('All maps, profile data and language links OK')
    browser.close()
