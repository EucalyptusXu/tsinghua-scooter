"""Check the real game in an isolated mobile browser. Never send scores."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import os

url='https://tsinghua-mobilecar.netlify.app/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which('chromium'))
    page=b.new_page(is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.stack))
    if not os.getenv('LIVE_SPEECH'):
        def local(route):
            path=route.request.url.removeprefix(url).split('?')[0] or 'index.html'
            route.fulfill(path=Path('game')/path)
        page.route(url+'**',local)
    page.route('**/api/**',lambda route:route.abort())
    page.goto(url)
    ev=page.evaluate
    ev('sound=false')
    for w,h in [(320,568),(375,760),(393,852),(568,320),(640,360),(844,390),(800,600),(1280,720)]:
        page.set_viewport_size(dict(width=w,height=h))
        ev("""()=>{
          for(let j=0;j<9;j++){
            difficult=j>=4&&j<8
            start(j%4+1,null,j===8)
            const line='又有同学来上课啦！'
            $('#rescue').textContent=line
            if(lot.ring)$('#locate span').textContent=line
            else $('.scoreboard').dataset.speech=line
            for(const factor of [zoom,1,1.75]){
              resizeBoard(factor)
              const b=$('#mine b').getBoundingClientRect(),s=$('#mine .student').getBoundingClientRect()
              if(b.width&&b.x<s.right&&b.right>s.x&&b.y<s.top+s.height*.44&&b.bottom+2>s.y)throw Error('face '+j+' '+factor)
              if(!b.width){
                const visible=lot.ring?$('#locate span').getBoundingClientRect().width:
                  getComputedStyle($('.scoreboard'),'::after').content.includes(line)
                if(!visible)throw Error('no caption '+j)
              }
            }
          }
        }""")
        print(w,h,'OK')
    ev("""()=>{
      const check=(ok,label)=>{if(!ok)throw Error(label)}
      const text=()=>$('#rescue').textContent
      const say=t=>{frogTalk(startAt+t);return text()}
      for(const hard of [false,true]){
        difficult=hard
        for(let n=1;n<=4;n++){
          start(n)
          check(say(0)!==say(12000),'opening')
          const due=crowd.grace+crowd.limit
          crowdTick(due-500);crowdTick(due)
          check(text()===frogEvents.rush[n][0],'rush '+n)
          const current=text()
          frogReact('move',due+200)
          check(say(due+3000)===current,'interruption')
          check(say(due+3700)!==current,'expiry')
          frogReact('rush',due+4000)
          check(text()===frogEvents.rush[n][1],'repeat '+n)
          frogTalk(until-9000)
          check(text()===frogLines[n][2][2],'last seconds')
        }
      }
      difficult=false;start(3)
      // A regular visit puts real bikes in the second row. No line before landing.
      const t=crowd.next
      layerTick(t)
      check(crowd.wave.regular&&!lot.speech.event,'approach')
      crowdTick(t+1600)
      check(crowd.added===2&&text()===frogEvents.arrival[3][0],'class arrival')
      const arrival=text()
      // Advance both ends of the simulated clock together, then pause for 6s.
      const duration=until-startAt
      startAt=performance.now()-t-2000
      until=startAt+duration
      pause()
      startAt-=6000;until-=6000;paused-=6000
      resume()
      frogTalk()
      check(text()===arrival,'pause')
      road=[1];frogTalk()
      check(!lot.speech.event&&$('#rescue').classList.contains('ready'),'road')
      update()
      check(text()===frogEvents.jam[0],'blocked again')
      start(2)
      check(!lot.speech.event,'event leaked')
      start(1,null,true)
      midnight(3000)
      check(['cat','lamp','rider'].some(k=>frogEvents[k].includes(text())),'night')
    }""")
    assert not errors,errors
    print('PASS')
    b.close()
