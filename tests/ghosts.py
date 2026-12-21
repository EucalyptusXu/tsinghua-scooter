"""Check the layered fronts, stacked artwork, preview order and actual tap targets."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import os

url='https://tsinghua-mobilecar.netlify.app/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which('chromium'))
    t=b.new_page(is_mobile=True,has_touch=True)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    if not os.getenv('LIVE_GHOSTS'):
        def fixture(r):
            file=r.request.url.removeprefix(url).split('?')[0] or 'index.html'
            r.fulfill(path=Path('game')/file)
        t.route(url+'**',fixture)
    t.route('**/api/**',lambda r:r.abort())
    t.goto(url)
    t.evaluate('sound=false')
    for w,h in [(320,568),(375,760),(393,852),(568,320),(844,390),(800,600),(1280,720)]:
        t.set_viewport_size(dict(width=w,height=h))
        for level in [1,2,3,4]:
            i=t.evaluate("""n=>{
              // Include a north-facing exit in the space below the timer.
              if(n===3)sessionStorage.setItem('six-gates',JSON.stringify({last:'东门',left:['南门']}))
              start(n);resizeBoard(1)
              if(document.querySelectorAll('.rear').length!==lot.back.flat().length)throw Error('count')
              const i=lot.back.findIndex(s=>s.length===(n>2?2:1))
              for(const [k,stack] of lot.back.entries()){
                const tile=cell(k),box=tile.getBoundingClientRect()
                if(!stack.length)continue
                const layers=[...tile.querySelectorAll('.rear,.front')]
                if(layers.length!==stack.length+1||!layers.at(-1).matches('.front'))throw Error('order')
                stack.forEach((id,j)=>{
                  const el=layers[j],img=el.querySelector('img')
                  if(!img.src.endsWith('/fleet/'+id+'.webp')||!getComputedStyle(img).filter.includes('brightness(0.'))throw Error('rear art')
                  if(getComputedStyle(el).pointerEvents!=='none')throw Error('rear steals taps')
                  const r=el.getBoundingClientRect(),next=layers[j+1].getBoundingClientRect()
                  if(r.top<box.top-1||next.bottom>box.bottom+1||Math.abs(r.left-next.left)>1||Math.abs(r.width-next.width)>1||
                     next.top-r.top<r.height*.25||next.top>=r.bottom)throw Error('overlap '+n+' '+k+' '+[r.top,next.top,box.top,r.height])
                })
              }
              return i
            }""",level)
            target=t.locator('#tiles > *').nth(i)
            target.tap()
            t.wait_for_function("()=>[...document.querySelectorAll('#rearPreview img')].every(el=>el.naturalWidth)")
            assert t.evaluate("""i=>{
              const queue=[...document.querySelectorAll('#rearPreview img')]
              return selected===i&&queue.length===lot.back[i].length&&queue.every((img,j)=>img.src.endsWith('/fleet/'+lot.back[i].at(-1-j)+'.webp'))
            }""",i),(w,h,level,'preview')
            overlap=t.evaluate("""()=>{
              const r=$('#rearPreview').getBoundingClientRect()
              const hits=[]
              for(const s of ['.scoreboard','.magnify','#rushMeter','#time','.soundButton','[aria-label=暂停]','#exit','#permit']){
                if(s==='#permit')$(s).hidden=false
                const f=$(s).getBoundingClientRect()
                if(Math.min(r.right,f.right)>Math.max(r.left,f.left)&&Math.min(r.bottom,f.bottom)>Math.max(r.top,f.top))hits.push(s)
                if(s==='#permit')$(s).hidden=true
              }
              return hits
            }""")
            if overlap:errors.append((w,h,level,overlap))
            # Tapping a dark strip still acts on the front of this same bay.
            x,y=target.evaluate("""tile=>{
              const r=tile.firstElementChild.getBoundingClientRect()
              const next=tile.children[1].getBoundingClientRect()
              return [r.left+r.width/2,(r.top+next.top)/2]
            }""")
            t.touchscreen.tap(x,y)
            assert t.evaluate('selected===null'),(w,h,level,'strip')
            assert t.locator('#rearPreview img').count()==0
        print(w,h,errors)
    for n in [1,2,3,4]:
        t.evaluate("""n=>{
          start(n);parade=true
          let revealed=0
          for(let j=0;j<100&&!road;j++){
            const [a,b]=lot.pair()
            const i=lot.back[a].length?a:b,k=i===a?b:a
            const next=lot.back[i].at(-1)
            // Isolate a manual reveal from the 8/15-combo auto-departures.
            // They can remove the newly uncovered bike in the same turn.
            chainAt=-Infinity
            pick(i);pick(k)
            if($('#rearPreview img'))throw Error('stale preview')
            if(document.querySelectorAll('.rear').length!==lot.back.flat().length)throw Error('layer mismatch')
            if(next!=null){
              if(lot.cells[i]!==next)throw Error('wrong front '+n+' seed '+lot.seed)
              if(!cell(i).querySelector('.front.pullForward image')?.getAttribute('href').endsWith('/'+next+'.webp'))throw Error('wrong reveal art')
              revealed++
            }
          }
          if(!road)throw Error('no exit '+n+' seed '+lot.seed)
          if(!revealed)throw Error('no manual reveal '+n+' seed '+lot.seed)
        }""",n)
    t.evaluate("""()=>{
      saveWallet({...wallet(),stock:[0,0,0,1]})
      start(4)
      const i=lot.back.findIndex(s=>s.length===2),next=lot.back[i].at(-1)
      removeBike(i)
      if(lot.cells[i]!==next||!cell(i).querySelector('.front.pullForward')||lot.back[i].length!==1)throw Error('item reveal')
      difficult=true;start(1)
      if($('.rear')||$('#rearPreview')||$('#tiles .front')||$('#message').textContent.includes('先消前排'))throw Error('single layer')
    }""")
    assert not errors,errors
    b.close()
