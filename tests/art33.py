"""Exercise leaderboard art and the hidden frog in an isolated browser."""
from playwright.sync_api import sync_playwright
import os,shutil
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'))
    t=b.new_page(has_touch=True,is_mobile=True,viewport=dict(width=320,height=568))
    t.set_default_timeout(6000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(e.stack))
    t.goto(os.getenv('GAME_URL','http://localhost:3000/'))
    ev=t.evaluate
    ev('sound=false')
    t.tap('.rmenu')
    t.wait_for_selector('.locked')
    ev("""ranking.profile.unlocks=15;ranking.rows=raceAvatars.map((avatar,i)=>({
      avatar,ride:avatar,name:'奶蛙同学',school:'建筑学院',time:1234+i}));renderRank()""")
    for w,h in [(320,568),(390,844),(568,320),(1280,720)]:
        t.set_viewport_size(dict(width=w,height=h))
        assert ev("document.documentElement.scrollWidth<=innerWidth&&$('.honor').scrollWidth<=$('.honor').clientWidth")
        assert ev("""()=>{const c=$('.s0 .face').getBoundingClientRect()
          return c.top-17>$('.podium').getBoundingClientRect().top}""")
    ev('editIdentity()')
    assert ev("""()=>raceAvatars.every((m,i)=>getComputedStyle(document.querySelectorAll('.faces .face')[i],':before').backgroundImage.includes('fleet/'+m+'.webp'))""")
    ev('remember({missing:true});home()')
    for w,h in [(320,568),(390,844),(568,320),(1280,720)]:
        t.set_viewport_size(dict(width=w,height=h))
        for hard in [False,True]:
            ev('h=>{difficult=h;start(1)}',hard)
            for z in [1,1.3,1]:
                assert ev("""z=>{
                  resizeBoard(z)
                  const btn=$('.stowaway'),k=Number(btn.dataset.bay)
                  const center=el=>{const r=el.getBoundingClientRect()
                    return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)}
                  if(z===1&&center(btn)!==btn)return false
                  if(z===1&&!cell(k).contains(center(cell(k))))return false
                  lot.cells[k]=null;paint();update()
                  return Number(btn.dataset.bay)!==k&&!!cell(+btn.dataset.bay)
                }""",z),(w,h,hard,z)
            print(w,h,hard,'OK')
    t.tap('.stowaway')
    assert ev('book().found&&!book().missing')
    assert not errors,errors
