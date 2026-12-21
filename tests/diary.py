"""Exercise all 16 panels, both endings and saved rereading without entering ranked games."""
from playwright.sync_api import sync_playwright
from shutil import which
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=which('chromium'))
 t=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
 t.set_default_timeout(14000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://localhost:3000/')
 ev=t.evaluate
 ev('saveWallet({...wallet(),discoveries:{away:true,found:true,parade:true},hard:{1:{}}})')
 def read(i):
  pages={1:3,2:2,3:3,4:3,5:2,6:1,7:2}[i]
  t.wait_for_selector('.story[open]')
  assert ev("mode!=='play'")
  if i==1:
   t.tap('.frame')
   t.tap('.prev')
  for j in range(pages):
   t.wait_for_function('document.querySelector(".frame img")?.naturalWidth>0')
   assert ev('document.querySelector(".frame img").src.endsWith("/"+chapters['+str(i)+']['+str(3+j)+'][0]+".webp")')
   t.tap('.turn .gold')
  print('chapter',i)
 t.tap('.home .gold')
 t.tap('.garage .gold')
 for i in range(1,5):
  read(i)
  assert ev("mode==='play'&&performance.now()-startAt<3000")
  assert ev("""()=>{for(let i=0;i<120&&!road;i++){const [a,b]=lot.pair();pick(a);pick(b)}return !!road}""")
  t.tap('#leave')
  if i<4:t.tap('dialog[open] .gold')
  else:
   t.tap('.discovery button')
   read(6)
   t.get_by_text('返回首页',exact=True).tap()
 t.tap('.moonGate')
 read(5)
 assert ev("""()=>{
 for(let k=0;k<30&&!road;k++){
 const ids=lot.cells.flatMap((m,i)=>m!=null&&!cell(i).disabled?[i]:[])
 const a=ids.find(i=>ids.some(j=>i!==j&&lot.cells[i]===lot.cells[j]&&lot.link(i,j)))
 const b=ids.find(j=>a!==j&&lot.cells[a]===lot.cells[j]&&lot.link(a,j))
 pick(a);pick(b)
 }return !!road}""")
 t.tap('#leave')
 t.tap('.discovery button')
 read(7)
 t.reload()
 t.tap('.notebook')
 assert '7 / 7' in t.inner_text('.diary')
 t.locator('.diary button').first.tap()
 t.keyboard.press('Escape')
 t.get_by_text('合上日记').tap()
 t.tap('.moonGate')
 assert ev("mode==='play'&&night&&!modal.open")
 assert not errors,errors
 print('PASS')
