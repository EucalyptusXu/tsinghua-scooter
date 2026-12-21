"""Check the shop tabs and all selectable models in an isolated browser."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which('chromium'))
    t=b.new_page(viewport=dict(width=393,height=716),is_mobile=True,has_touch=True)
    t.set_default_timeout(10000)
    t.route('**/api/**',lambda r:r.abort())
    t.goto(os.getenv('GAME_URL','http://localhost:3000/'))
    ev=t.evaluate
    ev("sound=false;remember({away:true,dawn:true})")
    t.tap('.shopHome')
    assert t.locator('.tabs button').all_text_contents()==['小卖部','我的背包']
    for tab in ['last-child','first-child']:
        t.tap('.tabs button:'+tab)
        assert t.locator('article').count()==4 and '积分规则' not in t.inner_text('dialog')
    t.tap('.backGame')
    t.tap('.home .gold')
    assert t.inner_text('.preview small')=='一只大肚子的经典款奶蛙'
    for w,h in [(393,716),(320,568),(667,375),(1280,800)]:
        t.set_viewport_size(dict(width=w,height=h))
        descriptions=ev("""()=>{
          const ids=[...frogs,17,18,1,2,3,4]
          return ids.map(i=>{
            choose(i)
            const preview=$('.preview'), text=preview.querySelector('small')
            const a=preview.getBoundingClientRect(),r=text.getBoundingClientRect()
            if(preview.innerText.includes('尾号')||preview.querySelector('.plate')||
               r.left<a.left-1||r.right>a.right+1||r.bottom>a.bottom+1||
               r.right>$('.models').getBoundingClientRect().left+1&&r.bottom>$('.models').getBoundingClientRect().top+1)throw Error('preview '+i)
            return text.innerText
          })
        }""")
        assert len(set(descriptions))==15 and all(s and '·' not in s for s in descriptions)
        t.tap('.families button:first-child')
        t.tap('.models button:first-child')
        if os.getenv('SHOTS'):
            t.wait_for_timeout(350)
            t.screenshot(path='work/v363/'+str(w)+'.png')
        print(w,h,'OK')
    b.close()
