"""Responsive home, illustration alignment, rotation and garage touch checks."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=which('chromium'))
    t = b.new_page(is_mobile=True, has_touch=True)
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(os.getenv('GAME_URL', 'http://localhost:3000/'))
    t.evaluate('document.fonts.ready')
    for w, h in [(320,568),(568,320),(375,667),(667,375),(390,844),(844,390),
                 (430,932),(932,430),(768,1024),(1024,768),(1366,768)]:
        t.set_viewport_size(dict(width=w,height=h))
        t.wait_for_timeout(140)
        issues = t.evaluate("""() => {
          const issues = []
          for (const el of document.querySelectorAll('main button')) {
            const r = el.getBoundingClientRect()
            if (!r.width) continue
            if (r.left < -1 || r.top < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 ||
                !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
              issues.push([el.className, el.textContent, r.toJSON()])
          }
          const a = document.querySelector('.coverArt').getBoundingClientRect()
          if (a.width && (a.left+.52*a.width<0 || a.left+.935*a.width>innerWidth ||
              a.top+.15*a.height<0 || a.top+.91*a.height>innerHeight))
            issues.push(a.toJSON())
          if (innerWidth < innerHeight && a.top+.91*a.height >
              document.querySelector('.homeActions').getBoundingClientRect().top)
            issues.push('overlap')
          return issues
        }""")
        assert not issues, (w,h,issues)
        t.tap('.poke')
        assert '/50' in t.inner_text('.poke')
        if t.is_visible('.expandArt'):
            t.tap('.expandArt')
            t.evaluate("document.querySelector('.fullArt img').decode()")
            img = t.locator('.fullArt img').bounding_box()
            assert img['width'] <= w and abs(img['width']/img['height']-1672/941)<.01
            t.tap('.fullArt button')
        t.tap('.home .gold')
        assert t.evaluate("""() => document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('.garage .line button,.garage .line select')].every(el=>{
            const r=el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) && r.width && r.left>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
          })"""), (w,h)
        t.locator('.garage .line button').first.tap()
        print(w,h,'OK')
    assert not errors, errors
    b.close()
