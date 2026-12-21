"""Accelerate ordinary play and replay actual browser traces without posting a score."""
from playwright.sync_api import sync_playwright
from shutil import which
from pathlib import Path
import json, subprocess

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which("chromium"))
    t=b.new_page(viewport=dict(width=375,height=790),has_touch=True)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    def local(r):
        path=r.request.url.split('?')[0].removeprefix('https://campus.test/') or 'index.html'
        r.fulfill(path=Path('game')/path)
    t.route('https://campus.test/**',local)
    t.route('**/api/**',lambda r:r.abort())
    t.goto('https://campus.test/')
    t.evaluate("sound=false;saveWallet({...wallet(),stock:[10,10,10,10],discoveries:{parade:true}})")
    for run in range(3):
        result=t.evaluate("""run=>{
          const stages=[]
          for(let n=1;n<=4;n++){
            if(n!==1){tour.stages=stages;carryTour=true}
            start(n)
            const check=(v,msg)=>{if(!v)throw Error(n+': '+msg)}
            const at=t=>{startAt=performance.now()-t;until=startAt+normalLevels[n][1]*1000;crowdTick(t);layerTick(t)}
            const play=()=>{
              const [a,b]=lot.pair(),total=lot.remaining()
              pick(a);pick(b)
              check(lot.remaining()<=total-2,'pair')
              check(!lot.back.some((s,i)=>s.length&&lot.cells[i]==null),'buried bike')
              check(document.querySelectorAll('#tiles .rear').length===lot.back.flat().length,'rear count')
              check(!!road===!lot.blockers(),'road')
            }
            parade=true
            play()
            for(const k of freeSlots())check(crowd.cleared[k]<0,'fresh bay')
            if(n>1){
              crowd.next=1000
              at(1001)
              check(crowd.wave?.groups[0].behind,'second row arrival')
              at(2700)
              check(crowd.added===2,'arrival')
            }
            for(let t=4000;t<=(n===1?22000:76000)&&!road;t+=500){
              at(t)
              if(t%4500===0)play()
            }
            if(!road){
              const item=(run+n)%4
              market('bag');activate(item)
              if(targeting)pick(lot.cells.findIndex(m=>m!=null))
              if(item===0){
                const marked=lot.cells.flatMap((_,i)=>cell(i).classList.contains('clue')?[i]:[])
                check(marked.length===2&&lot.link(...marked),'hint')
                marked.forEach(pick)
              }
            }
            for(let k=0;k<100&&!road;k++)play()
            check(road,'blocked')
            tourDelta()
            const s=trace.stage
            s.time=Math.ceil(playClock());s.tool=used.findIndex(Boolean)
            stages.push(s)
          }
          return stages
        }""",run)
        check="const s=JSON.parse(require('fs').readFileSync(0));console.log(require('./hosting/tour.cjs')(s,false,true))"
        subprocess.run(['node','-e',check],input=json.dumps(result),text=True,check=True)
        print(sorted(set(r[0] for s in result for r in s['log'])))
    assert not errors, errors
    b.close()
