"""English layout and touch regressions. Offline by default, no leaderboard writes."""
import os
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright


base = 'https://tsinghua-mobilecar.netlify.app/'
# Coordinates whose taps used to cancel the tool instead of removing a ride.
targets = {
    (320, 568): [(160, 387), (179, 388), (48, 417), (145, 392)],
    (375, 760): [(188, 569), (210, 569), (207, 558), (169, 575)],
    (393, 716): [(196, 527), (219, 527), (219, 534), (177, 533)],
}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(has_touch=True, is_mobile=True, locale='en-US')
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    if not os.getenv('LIVE_LANGUAGE'):
        def local(route):
            path = route.request.url.removeprefix(base).split('?')[0] or 'index.html'
            route.fulfill(path=Path('game') / path)
        page.route(base + '**', local)
    page.route('**/api/**', lambda r: r.fulfill(json={'token': 'offline'}))
    page.goto(base + '?lang=en')
    ev = page.evaluate
    ev('''()=>{
      sound=false
      saveWallet({...wallet(),stock:[0,0,0,20],ordinary:{1:1,2:1,3:1}})
      window.disjoint=(a,b)=>{
        const x=$(a).getBoundingClientRect(),y=$(b).getBoundingClientRect()
        return x.right<=y.left||x.left>=y.right||x.bottom<=y.top||x.top>=y.bottom
      }
      return document.fonts.ready
    }''')
    for (w, h), points in targets.items():
        page.set_viewport_size(dict(width=w, height=h))
        for n, (x, y) in enumerate(points, 1):
            ev('''n=>{
              let seed=43
              Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
              sessionStorage.removeItem('six-gates')
              gateDraw={last:'南门',left:[]}
              difficult=false
              start(n)
            }''', n)
            stock = ev('wallet().stock[3]')
            for cancel in [True, False]:
                page.tap('.tools button:last-child')
                page.tap('button[onclick="activate(3)"]')
                assert ev("""()=>targeting&&[...document.querySelectorAll('.tile')].every(tile=>{
                  const r=tile.getBoundingClientRect()
                  return !$('#targetBar').contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
                })"""), (w, n, 'covered')
                if cancel:
                    page.tap('#aim')
                    assert ev('!targeting&&!used[3]&&wallet().stock[3]') == stock
            assert ev('([x,y])=>!!document.elementFromPoint(x,y)?.closest(".tile")', [x, y]), (w,n,x,y)
            before = ev('lot.remaining()')
            page.touchscreen.tap(x, y)
            assert ev('[targeting,used[3],wallet().stock[3],lot.remaining(),score]') == [
                False, 1, stock - 1, before - 1, 0], (w,n,'miss')
        print(w, 'cancel and remove OK')
    for w,h in [*targets, (360,640), (430,932), (568,320), (844,390)]:
        page.set_viewport_size(dict(width=w, height=h))
        ev('difficult=false;garage(4)')
        assert ev("""()=> {
          const el=$('.garage select'),s=getComputedStyle(el)
          const ctx=document.createElement('canvas').getContext('2d')
          ctx.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily
          const room=el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-18
          return [...el.options].every(o=>ctx.measureText(o.text).width<=room)
        }"""), (w, 'picker')
        for hard in [False,True]:
            ev("""hard=>{
              difficult=hard
              sessionStorage.setItem('six-gates',JSON.stringify({last:'东门',left:['南门']}))
              start(3);resizeBoard(1)
              if(!disjoint('#message','#exit'))throw Error('exit covered on entry')
              message('');crowdTick(crowd.grace+crowd.limit-250)
              if(!$('#campusRadio').textContent||!disjoint('#campusRadio','#exit'))throw Error('north exit covered')
              start(2);message('');crowdTick(crowd.grace+crowd.limit-250)
              if(getComputedStyle($('#mine b')).visibility==='visible'&&!disjoint('#mine b','#campusRadio'))
                throw Error('speech covered')
            }""",hard)
        print(w,'map and selection OK')
    assert not errors, errors
    browser.close()
