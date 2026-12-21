"""Check actual touch targets through all stages. Never post a score."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from shutil import which

url='https://tsinghua-mobilecar.netlify.app/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which('chromium'))
    t=b.new_page(is_mobile=True,has_touch=True)
    t.set_default_timeout(10000)
    if not os.getenv('LIVE_EXIT'):
        def local(r):
            path=r.request.url.split('?')[0].removeprefix(url) or 'index.html'
            r.fulfill(path=Path('game')/path)
        t.route(url+'**',local)
    t.route('**/api/**',lambda r:r.abort())
    t.goto(url)
    t.evaluate("""() => {
      sound=false
      saveWallet({...wallet(),stories:{1:true,2:true,3:true,4:true,6:true}})
    }""")
    for w,h in [(393,716),(320,568),(844,390),(568,320)]:
        t.set_viewport_size(dict(width=w,height=h))
        if w==320 or not os.getenv('LIVE_EXIT'):
            t.evaluate("""()=>{
                let f=document.getElementById('nl-badge-frame')
                if(!f){ f=document.createElement('iframe');f.id='nl-badge-frame';document.body.append(f) }
                f.style.cssText='position:fixed!important;right:0;bottom:0;width:194px;height:64px;border:0;z-index:2147483645'
            }""")
        t.evaluate('start(1)')
        for stage in range(1,5):
            t.wait_for_function("n=>level===n && mode==='play'",arg=stage)
            # Set up an open route without relying on random parking or the timer.
            assert t.evaluate("()=>{lot.cells.fill(null);paint();update();return !!road}")
            t.wait_for_timeout(200)
            assert t.evaluate("""()=>{
              const b=document.querySelector('#leave'),r=b.getBoundingClientRect()
              return r.right<=innerWidth && r.bottom<=innerHeight-64 &&
                [.08,.5,.92].every(x=>b.contains(document.elementFromPoint(r.left+x*r.width,r.y+r.height/2)))
            }"""),(w,h,stage)
            assert t.evaluate("""()=>[...document.querySelectorAll(".magnify button")].every(el=>{
              const r=el.getBoundingClientRect()
              return r.top>=0 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            })"""),(w,h,stage,"zoom")
            t.tap('#leave')
            t.evaluate("document.querySelector('#mine').getAnimations().forEach(a=>a.finish())")
            if stage<4:
                t.tap('dialog[open] button[onclick="advanceTour()"]')
            else:
                t.wait_for_selector('dialog[open] .boardLink')
            print(w,h,stage,'OK')
    b.close()
