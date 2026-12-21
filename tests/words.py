"""Garage, timed speech, road-open priority and icon-only pause controls."""
from playwright.sync_api import sync_playwright
from shutil import which
import os
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which('chromium'))
    t=b.new_page(has_touch=True,is_mobile=True)
    t.set_default_timeout(8000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(e.stack))
    t.route('**/api/**',lambda r:r.abort())
    t.goto(os.getenv('GAME_URL','http://localhost:3000/'))
    ev=t.evaluate
    ev('sound=false;garage()')
    for hard in (False,True):
        t.tap('.dOptions button:'+('last-child' if hard else 'first-child'))
        assert t.inner_text('.garage>h2')=='请选择你的战车'
        assert t.inner_text('.garage .gold')=='开始上学'
        assert not any(s in t.inner_text('.garage') for s in ['打通出口','自动公开','参与配对','单关练习'])
    for w,h in [(320,568),(393,716),(1280,720)]:
        t.set_viewport_size(dict(width=w,height=h))
        for n in range(1,10):
            ev(f'difficult={str(4<n<9).lower()};start({(n-1)%4+1},null,{str(n==9).lower()})')
            speech=ev("""()=>{
              const lines=[]
              for(const pct of [.95,.45,.05]){
                frogTalk(until-(until-startAt)*pct)
                const text=$('#rescue').textContent
                if(lot.ring && text!==$('#locate span').textContent)throw Error('mobile line')
                lines.push(text)
              }
              return lines
            }""")
            assert len(set(speech))==3 and not any('挡' in s for s in speech),speech
            if n in (1,5):assert '早八快迟到了' in speech[-1]
            ev('pause()')
            assert t.inner_text('dialog').strip()=='暂停中'
            t.get_by_role('button',name='继续游戏',exact=True).tap()
            assert ev("mode==='play'")
            ev('lot.cells.fill(null);paint();update()')
            assert t.is_visible('#leave') and ev("$('#rescue').classList.contains('ready')")
        ev('pause()')
        t.get_by_role('button',name='返回首页',exact=True).tap()
        assert t.is_visible('.home')
        print(w,h,'OK')
    assert not errors,errors
    b.close()
