"""Touch zoom, pan, minimap and corner selection on short phone screens."""
from playwright.sync_api import sync_playwright
import os, shutil
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'))
    t=b.new_page(has_touch=True,is_mobile=True)
    errors=[]
    t.on('pageerror',lambda e:errors.append(e.stack))
    t.goto(os.getenv('GAME_URL','http://localhost:3000/'))
    ev=t.evaluate
    for w,h in [(320,568),(390,844),(568,320),(844,390)]:
        t.set_viewport_size(dict(width=w,height=h))
        for stage in [3,4]:
            ev(f'sound=false;start({stage})')
            if w<h:
                assert ev("zoom===1")
                t.tap('#locate')
            assert ev("""()=>{const r=$('.tile').getBoundingClientRect()
              return Math.min(r.width,r.height)>=39.9}"""),(w,stage)
            old=ev('zoom')
            r=t.locator('#mini').bounding_box()
            for x,y in [(.1,.1),(.9,.9)]:
                t.touchscreen.tap(r['x']+x*r['width'],r['y']+y*r['height'])
                assert ev('zoom')==old
                hit=ev("""([x,y])=>{
                  const tiles=[...document.querySelectorAll('.tile')]
                  if(x>.5)tiles.reverse()
                  const a=tiles[0],r=a.getBoundingClientRect()
                  return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
                }""",[x,y])
                assert hit,(w,h,stage,x)
            t.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
            assert ev('zoom===1&&dragX===0&&dragY===0')
            print(w,h,stage,'OK')
    assert not errors,errors
