"""Check real touch sequences on the board, with leaderboard requests isolated."""
import os
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright

url = 'https://tsinghua-mobilecar.netlify.app/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport=dict(width=430, height=746), is_mobile=True,
                            has_touch=True, device_scale_factor=2)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    if not os.getenv('LIVE_TILES'):
        def local(r):
            path = r.request.url.removeprefix(url).split('?')[0] or 'index.html'
            r.fulfill(path=Path('game') / path)
        page.route(url + '**', local)
    page.route('**/api/**', lambda r: r.fulfill(json={'token': 'offline'}))
    page.goto(url + '?lang=zh')
    ev = page.evaluate
    session = page.context.new_cdp_session(page)

    def touch(event, *coords):
        points = [dict(id=i, x=x, y=y) for i, (x, y) in enumerate(coords)]
        session.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=points))
        page.wait_for_timeout(24)

    def pos(i):
        return ev('''i=>{
          const r=cell(i).getBoundingClientRect()
          return [r.x+r.width/2,r.y+r.height/2]
        }''', i)

    def slip(i, dx, dy):
        x, y = pos(i)
        touch('touchStart', (x, y))
        touch('touchMove', (x+dx, y+dy))
        touch('touchEnd')

    ev('''()=>{
      sound=false
      saveWallet({...wallet(),stock:[0,0,0,2]})
      start(2)
      crowd.next=crowd.grace=1e6
      for(const [i,m] of [[31,11],[60,7],[61,14],[62,7],[68,1],[69,7],[70,1],[71,16]]){
        lot.cells[i]=m
        lot.back[i]=[]
      }
      lot.back[69]=[1]
      paint()
      broadcast('干饭大军 · 快消一对！',playClock(),'alarm',30000)
    }''')
    for i in (68, 70):
        for move in [(0, 8), (6, 5), (0, -10), (0, 17)]:
            page.touchscreen.tap(*pos(31))
            assert ev('selected') == 31
            slip(i, *move)
            assert ev("i=>selected===i&&cell(i).classList.contains('chosen')", i)
            page.touchscreen.tap(*pos(i))
            assert ev('selected') is None
    assert ev('pairs===0 && !lot.link(68,70)')
    ev('resizeBoard(1.25)')
    slip(60, 0, 10)
    assert ev('selected===60 && !dragX && !dragY')
    ev('resizeBoard(1)')
    page.mouse.click(*pos(60))
    assert ev('selected===null')

    # Crossing to the neighbouring ticket, even by only a few pixels, must
    # not use a move token. Pinching and dragging must not trigger it either.
    page.tap('.tools button:last-child')
    page.tap('button[onclick="activate(3)"]')
    edge = ev('cell(68).getBoundingClientRect().right')
    y = pos(68)[1]
    touch('touchStart', (edge-4, y))
    touch('touchMove', (edge+4, y))
    touch('touchEnd')
    slip(68, 70, 0)
    assert ev('targeting && wallet().stock[3]===2 && !dragX && !dragY')
    x, y = pos(68)
    touch('touchStart', (x, y), (x+100, y))
    touch('touchMove', (x-30, y), (x+130, y))
    touch('touchEnd')
    assert ev('zoom>1 && targeting && !used[3]')
    ev('resizeBoard(1);resizeBoard(1.5)')
    xy = ev('''()=>[...document.querySelectorAll('.tile')].map(el=>el.getBoundingClientRect())
      .filter(r=>r.top>180&&r.bottom<500&&r.left>80&&r.right<340)
      .map(r=>[r.x+r.width/2,r.y+r.height/2])[0]''')
    touch('touchStart', xy)
    touch('touchMove', (xy[0]-68, xy[1]))
    touch('touchEnd')
    assert ev('dragX<0 && targeting && !used[3]')
    ev('resizeBoard(1)')
    touch('touchStart', pos(68))
    ev('cell(68).outerHTML=tileHTML(lot.cells[68],68)')
    touch('touchEnd')
    touch('touchStart', pos(68))
    touch('touchCancel')
    assert ev('targeting && wallet().stock[3]===2')
    slip(68, 0, 9)
    assert ev('!targeting && wallet().stock[3]===1 && lot.cells[68]==null && used[3]===1')
    print('Dining: bottom row, pinch, drag, replacement, cancel and move token OK')

    page.set_viewport_size(dict(width=393, height=671))
    ev('''()=>{
      sessionStorage.setItem('six-gates', JSON.stringify({last:'南门',left:['西门']}))
      start(3)
      crowd.next=crowd.grace=1e6
      for(const i of [64,65,72,73]){
        lot.cells[i]=(i===65||i===72)?4:null
        lot.back[i]=[]
      }
      paint()
    }''')
    slip(65, 8, 0)
    slip(72, 0, 9)
    assert ev('pairs===1&&score===120&&selected===null')
    print('Building 6: one-turn match scores exactly once')

    for hard in [False, True]:
        for stage in range(1, 5):
            ev('''([hard,stage])=>{
              difficult=hard
              start(stage)
              resizeBoard(1)
              crowd.next=crowd.grace=1e6
            }''', [hard, stage])
            bottom = ev('''()=>lot.cells.flatMap((m,i)=>
              m!=null && i>=lot.cells.length-lot.cols ? [i] : [])''')
            assert bottom, (hard, stage)
            for i in {bottom[0], bottom[-1]}:
                slip(i, 0, 8)
                assert ev('selected') == i, (hard, stage, i)
                page.touchscreen.tap(*pos(i))
                assert ev('selected===null')
    print('Normal and hard: both ends of the bottom row OK')

    for w,h in [(375,667),(393,671)]:
        page.set_viewport_size(dict(width=w, height=h))
        ev('difficult=true;start(2);resizeBoard(1)')
        assert ev("""cell(11).getBoundingClientRect().top >
          $('.magnify button:last-child').getBoundingClientRect().bottom""")
    assert not errors, errors
    print('Hard dining: zoom control clear of first row')
    browser.close()
