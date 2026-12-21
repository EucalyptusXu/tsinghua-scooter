"""Test live detours, closure, zoom and the three-route readout in normal level 4."""
from playwright.sync_api import sync_playwright
from shutil import which
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=which("chromium"))
 t=b.new_page()
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://localhost:3000/')
 for w,h in [(390,844),(568,320),(1280,720),(844,390),(320,568)]:
  t.set_viewport_size(dict(width=w,height=h))
  t.evaluate('sound=false;start(4);resizeBoard(1)')
  assert t.evaluate("""()=>{
   const tiles=Array.from(document.querySelectorAll('.tile'))
   return tiles.length===224&&tiles.every(el=>{
    const r=el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   })
  }"""),(w,h)
  for zone in ['西门','楼间','东门']:
   assert t.evaluate("""z=>{
    start(4)
    const {cells,cols,depth}=lot
    for(let i=0;i<cells.length;i++)
     if(i<4*cols||i>=depth*cols||lot.zone(i)===z)cells[i]=null
    paint();update()
    if(!road||!challenge.safe||document.querySelector('#leave').hidden)return false
    for(let i=9*cols;i<10*cols;i++)if(lot.bays[i]&&lot.zone(i)===z)lot.closed.add(i)
    update()
    return !road&&document.querySelector('#rescue').textContent.includes('封')
   }""",zone),zone
  print(w,h,'PASS')
 assert not errors,errors
