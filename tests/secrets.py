"""Local browser test for stories, progression, and night lighting."""
from playwright.sync_api import sync_playwright
from shutil import which
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=which('chromium'))
 t=b.new_page(viewport=dict(width=1280,height=720))
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(os.environ.get('GAME_URL','http://localhost:3000/'))
 ev=t.evaluate
 ev('sound=false')
 t.click('.poke')
 ev("()=>{for(let j=1;j<50;j++)document.querySelector('.poke').click()}")
 assert "已解锁 · 生气奶蛙车" in t.inner_text("dialog") and ev("book().away")
 t.get_by_text("给奶蛙道歉",exact=True).click()
 assert ev("book().away&&!book().missing")
 ev("()=>{for(let j=0;j<50;j++)document.querySelector('.poke').click()}")
 t.get_by_text("继续戳",exact=True).click()
 assert ev("book().missing") and "去宿舍找蛙" in t.inner_text(".discovery")
 t.reload()
 t.click('.lost')
 t.click('.garage .gold')
 t.click('.skip')
 t.click('.stowaway')
 assert ev('book().found&&!book().missing')
 assert "找回奶蛙" in t.inner_text(".discovery") and ev("mode==='discovery'")
 t.keyboard.press('Escape')
 assert ev("mode==='play'")
 print('returned')
 ev("""()=>{
 const ids=lot.cells.flatMap((m,i)=>m!=null?[i]:[])
 ;[ids[4],ids[6]]=[ids[6],ids[4]]
 for(let j=0;j<ids.length;j+=2)lot.cells[ids[j]]=lot.cells[ids[j+1]]=[9,10,11][j/2%3]
 paint();update()
 for(const i of ids.slice(0,6))cell(i).click()
 }""")
 print(ev('[pairs,lot.cells.filter(m=>m!=null).length,book()]'))
 assert ev("book().parade&&lot.remaining()===34")
 assert t.locator(".discovery img").get_attribute("src")=="album/crew0.webp"
 assert t.locator(".parade img.milk").count()==4
 assert "奶蛙保护协会会长" in t.inner_text(".discovery")
 t.click(".discovery button")
 assert ev("mode==='play'")
 ev("home()")
 assert not t.locator('.moonGate').count()
 ev('()=>{const w=wallet();w.ordinary={1:{},2:{},3:{},4:{}};w.hard={1:{}};saveWallet(w);home()}')
 t.click('.journal')
 t.screenshot(path='work/journal.jpg')
 t.get_by_text('合上',exact=True).click()
 t.click('.moonGate')
 t.click('.skip')
 assert t.locator('.darkBay').count()
 t.click('[aria-label="暂停"]')
 assert t.inner_text("dialog").strip()=="暂停中" and "骑车回寝" in t.text_content("#leave")
 t.click("dialog .gold")
 t.screenshot(path='work/night.jpg')
 print('night opened')
 print(ev("""()=>{
 for(let k=0;k<30&&!road;k++){
   const ids=lot.cells.flatMap((m,i)=>m!=null&&!cell(i).disabled?[i]:[])
   const a=ids.find(i=>ids.some(j=>i!==j&&lot.cells[i]===lot.cells[j]&&lot.link(i,j)))
   if(a==null)throw Error('dark deadlock')
   const b=ids.find(j=>j!==a&&lot.cells[a]===lot.cells[j]&&lot.link(a,j))
   cell(a).click();cell(b).click()
 }
 return [pairs,!!road]
 }"""))
 t.click('#leave')
 t.wait_for_selector('dialog[open]')
 assert ev('book().dawn&&!wallet().first[1]')
 assert "已解锁 · 晚安奶蛙车" in t.inner_text(".discovery")
 t.click(".discovery button")
 t.click('.skip')
 assert "再走一次夜路"  in t.inner_text("dialog")
 t.reload()
 t.set_viewport_size(dict(width=390,height=844))
 t.screenshot(path='work/home28.jpg')
 t.click('.home .gold')
 t.locator('.models button').last.click()
 t.screenshot(path='work/garage28.jpg')
 assert ev('car[0]===18')
 assert not errors,errors
 print('PASS')
