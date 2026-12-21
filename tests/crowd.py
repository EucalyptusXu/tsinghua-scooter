"""Exercise live game functions with an accelerated pause-adjusted clock."""
from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as p:
 b=p.chromium.launch(executable_path=which('chromium'))
 t=b.new_page(viewport={'width':390,'height':844})
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://localhost:3000/')
 ev=t.evaluate
 ev("""()=>{
  sound=false
  window.at=x=>{startAt=performance.now()-x;crowdTick(x)}
  window.ensure=(ok,msg)=>{if(!ok)throw Error(msg)}
  window.total=()=>lot.cells.filter(m=>m!=null).length
  window.playPair=()=>{const [a,b]=lot.pair();pick(a);pick(b)}
  window.openSpaces=()=>{
    const ids=shuffled(freeSlots())
    for(let j=0;j<16;j++){
     const candidates=shuffled(lot.cells.flatMap((v,i)=>v!=null&&i!==lot.start&&i!==lot.exit?[i]:[]))
     const a=candidates.find(i=>candidates.some(k=>k!==i&&lot.cells[k]===lot.cells[i]))
     const b=candidates.find(i=>i!==a&&lot.cells[a]===lot.cells[i])
     lot.cells[a]=lot.cells[b]=null
    }
    paint();recover();update()
  }
 }""")
 for hard in (False,True):
  for n in range(1,5):
   ev("""([hard,n])=>{
    difficult=hard;start(n)
    const due=8000+crowd.limit
    at(due-500);at(due);at(due+700)
    ensure(crowd.actors.some(a=>a.phase==='walk'),'walk-in')
    at(due+5100);ensure(!crowd.actors.length,'actor cleanup')
   }""",[hard,n])
   print(n,hard,ev("""([hard,n])=>{
    difficult=hard;start(n);openSpaces()
    const c=crowd,trigger=8000+c.limit,initial=total()
    at(7999);ensure(!c.warning,'grace')
    at(8000+c.warn);ensure(c.warning,'warning')
    if(n===3)ensure(c.gates.length===2,'zones')
    const [a,b]=lot.pair();pick(a);ensure(c.warning,'selection');pick(b);ensure(!c.warning,'clear')
    const due=c.base+c.limit
    at(due-10);ensure(c.warning,'warn again')
    at(due+5);ensure(c.wave,'no wave')
    const size=c.wave.groups.length*2
    ensure(size<=c.size&&size>0,'size')
    at(due+1100);ensure(document.querySelectorAll('.rushRider:not(.walking)').length===size,'animation')
    at(due+4200)
    ensure(total()===initial-2+size&&lot.pair(true)&&!c.wave,'landing')
    ensure(c.count===1&&c.rest>due+4200,'cooldown')
    const second=c.rest+c.limit+1
    at(second-500);at(second)
    ensure(c.wave,'second wave')
    at(second+1250)
    const before=total()
    saveWallet({...wallet(),stock:[0,2,0,0]});market('bag');activate(1)
    ensure(!c.wave&&badgeActive()&&used[1]===1,'permit')
    at(badgeEnd-1);ensure(!c.warning&&total()===before,'no parking')
    at(badgeEnd+1);ensure(!badgeActive()&&!c.warning,'end badge')
    return [size,c.limit,used[1]]
   }""",[hard,n]))
 print(ev("""()=>{
   difficult=true;start(4)
   const startCount=total()
   parade=true; // Isolate combo effects from random discoveries.
   for(let i=1;i<=15;i++){
    chainAt=performance.now()
    playPair()
    if(i===5)ensure(crowd.freeze>playClock(),'freeze')
    if(i===8)ensure(total()===startCount-18,'bonus 8')
    if(i===10)ensure(crowd.immune>playClock(),'immune')
   }
   ensure(total()===startCount-38&&pairs===15,'bonus 15')
   return 'combos passed'
 }"""))
 for n in range(1,5):
  print('exit',n,ev("""n=>{
   difficult=false;start(n);parade=true; // Isolate road protection from the discovery dialog.
   for(let j=0;j<110&&!road;j++){chainAt=-Infinity;playPair()}
   ensure(road,'open');const opened=playClock()
   at(opened+9999);ensure(road&&!crowd.wave,'safe')
   if(n===1){at(opened+45000);ensure(!crowd.wave&&road,'permanent');return 'safe'}
   const due=crowd.safe+crowd.limit
   at(due-1000);at(due+2);ensure(crowd.wave,'no return')
   at(due+5000)
   ensure($('#leave').hidden===!road,'button')
   return road?'alternate path':'blocked'
  }""",n))
 assert not errors, errors
 print('PASS')
