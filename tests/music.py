"""Exercise real Web Audio source starts and the combo milestones on touch."""
from playwright.sync_api import sync_playwright
import os, shutil
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'))
    t=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    errors=[]
    t.on('pageerror',lambda e:errors.append(e.stack))
    t.set_default_timeout(8000)
    t.add_init_script("""window.tracks=[];window.notes=0
    const audioStart=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...a){
      if(this.loop)tracks.push(Math.round(this.buffer.duration))
      return audioStart.apply(this,a)
    }
    const noteStart=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...a){notes++;return noteStart.apply(this,a)}
    """)
    ev=t.evaluate
    t.goto(os.getenv('GAME_URL','http://localhost:3000/'))
    ev('saveWallet({...wallet(),ordinary:{1:{},2:{},3:{}}})')
    t.tap('.home .gold')
    t.wait_for_function("tracks[0]===89 && ctx.state==='running'")
    t.select_option('select','4')
    t.tap('.garage .gold')
    t.tap('.skip')
    t.wait_for_function("tracks[1]===116")
    assert ev("""()=>{
      parade=true
      for(let i=1;i<=20;i++){
        const [a,b]=lot.pair(true),old=notes,count=lot.cells.filter(x=>x!=null).length
        chainAt=performance.now()
        pick(a);pick(b)
        if(combo!==i||notes-old<6)return false
        if([5,8,10,15,20].includes(i)&&!$('.comboArt strong').textContent.startsWith(i+' '))return false
        if(i===10&&Math.abs(crowd.immune-chainAt+startAt-8000)>1)return false
        if(i===15&&count-lot.cells.filter(x=>x!=null).length!==6)return false
      }
      return true
    }""")
    t.tap('.soundButton')
    assert ev("mode==='pause'")
    t.tap('[data-channel="fx"]')
    assert ev("()=>{const n=notes;celebrate(5);return n===notes&&$('#sample').disabled}")
    t.tap('[data-channel="fx"]')
    t.fill('#vol-fx','73')
    t.fill('#vol-music','32')
    t.tap('[data-channel="music"]')
    for count in [6,8,12,16,18,22,26]:
        before=ev('notes')
        t.tap('#sample')
        assert ev('notes')-before==count,(count,ev('notes')-before)
    t.keyboard.press('Escape')
    assert ev("mode==='play'&&!modal.open")
    t.reload()
    t.tap('.soundButton')
    assert t.input_value('#vol-fx')=='73' and t.input_value('#vol-music')=='32'
    assert t.get_by_role('switch',name='背景音乐').get_attribute('aria-checked')=='false'
    t.tap('#sample')
    assert ev('notes===6&&tracks.length===0')
    t.tap('[data-channel="music"]')
    t.wait_for_function("tracks[0]===89")
    t.tap('#audioDone')
    t.tap('.home .gold')
    t.tap('.garage .gold')
    t.wait_for_function("tracks[1]===116")
    ev("until=0")
    t.wait_for_function("tracks[2]===89")
    ev("localStorage.removeItem('campus.audio');localStorage.setItem('campus.mute','yes')")
    t.reload()
    t.tap('.soundButton')
    assert ev("!ctx&&$('#sample').disabled")
    t.tap('[data-channel="fx"]')
    t.tap('#sample')
    assert ev('notes===6&&tracks.length===0')
    t.tap('[data-channel="music"]')
    t.wait_for_function("tracks[0]===89")
    t.check('#onlyClear')
    assert ev("""()=>{const old=notes;ping();soundtrack.flourish([0,7,12]);return notes===old}""")
    t.reload()
    t.tap('.soundButton')
    assert t.is_checked('#onlyClear')
    t.tap('#sample')
    assert ev('notes===6&&tracks.length===0')
    t.uncheck('#onlyClear')
    t.wait_for_function("tracks[0]===89")
    assert not errors,errors
    print('Audio loops, 20 clears, perks, preview, channel settings and mute migration OK')
