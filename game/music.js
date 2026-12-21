// Independent channels share one gesture-unlocked context and peak compressor.
let sound=true,ctx
const soundtrack=(()=>{
 let bus,active,wanted='home',impact
 const channels={music:{value:65},fx:{value:90}}
 try{
   const saved=JSON.parse(localStorage.getItem('campus.audio')||'null')
   channels.fx.only=!!saved?.fx?.only
   for(const [key,c] of Object.entries(channels)){
     const v=saved?.[key]
     if(Number.isInteger(v?.value)&&v.value>=0&&v.value<=100)c.value=v.value
     c.muted=saved?!!v?.muted:localStorage.getItem('campus.mute')==='yes'
   }
 }catch{}
 const volume=c=>c.muted||(c===channels.music&&channels.fx.only)?0:c.value/100
 const audible=()=>volume(channels.music)||volume(channels.fx)
 const symbol=()=>icon(sound&&audible()?'on':'off')
 function sync(){
   for(const c of Object.values(channels)){
     if(c.node)c.node.gain.setTargetAtTime(volume(c),ctx.currentTime,.008)
   }
 }
 const buffers=new Map()
 function wake(){
   if(!sound||!audible()||document.hidden||!window.AudioContext)return
   if(!ctx){
     try{
       ctx=new AudioContext()
       bus=ctx.createGain()
       for(const c of Object.values(channels)){
         c.node=ctx.createGain()
         c.node.gain.value=volume(c)
         c.node.connect(bus)
       }
       const limiter=ctx.createDynamicsCompressor()
       limiter.threshold.value=-10;limiter.ratio.value=6
       bus.connect(limiter).connect(ctx.destination)
     }catch{return}
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
 }
 function load(key){
   if(!buffers.has(key))buffers.set(key,fetch('music/'+key+'.mp3').then(r=>{
     if(!r.ok)throw Error('Music unavailable')
     return r.arrayBuffer()
   }).then(data=>ctx.decodeAudioData(data)).catch(()=>{buffers.delete(key);return null}))
   return buffers.get(key)
 }
 async function scene(key){
   wanted=key
   if(active&&active.key!==key&&!volume(channels.music)){active.source.stop();active=null}
   if(!sound||!volume(channels.music)||!bus||document.hidden||active?.key===key)return
   const buffer=await load(key)
   if(!buffer||!sound||!volume(channels.music)||document.hidden||wanted!==key||active?.key===key)return
   const t=ctx.currentTime
   if(active){
     active.level.gain.setTargetAtTime(0,t,.095)
     active.source.stop(t+.55)
   }
   const source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=buffer;source.loop=true
   source.connect(level).connect(channels.music.node)
   level.gain.setValueAtTime(0,t)
   level.gain.setTargetAtTime(key==='home'?.65:.55,t,.11)
   source.start(t)
   active={key,source,level}
   if(key==='home')load('play')
 }
 function unlock(){wake();scene(wanted)}
 for(const type of ['click','keydown','pointerup'])document.addEventListener(type,()=>{
   if(!bus||ctx.state!=='running'||active?.key!==wanted)unlock()
 },true)
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden)ctx?.suspend().catch(()=>{})
   else unlock()
 })
 function settings(){
   if(mode==='play'){
     if(!live())return
     if(!round){mode='pause';paused=performance.now()}
   }
   const row=(k,name)=>`<div class="soundRow">
     <button type="button" data-channel="${k}" aria-label="${name}" role="switch"></button>
     <label for="vol-${k}">${name}</label><output for="vol-${k}"></output>
     <input id="vol-${k}" type="range" min="0" max="100" value="${channels[k].value}">
   </div>`
   show(`<section class="mixer" aria-label="声音设置">
     <h2>声音设置</h2>
     ${mode==='play'&&round?'<small>排位赛计时中</small>':''}
     ${row('music','背景音乐')}${row('fx','音效')}
     <label class="onlyClear"><input type="checkbox" id="onlyClear">只听消除和连击</label>
     <div class="listen"><button id="sample"></button><button class="gold" id="audioDone">完成</button></div>
   </section>`)
   const samples=[1,3,5,8,10,15,20]
   let index=0
   const sample=$('#sample')
   function refresh(){
     for(const [k,c] of Object.entries(channels)){
       const btn=$('[data-channel="'+k+'"]'),on=!!volume(c)
       btn.innerHTML=icon(on?'on':'off')
       btn.setAttribute('aria-checked',String(on))
       btn.parentNode.querySelector('output').textContent=on?c.value+'%':'已关闭'
       btn.parentNode.classList.toggle('muted',!on)
     }
     $('#onlyClear').checked=!!channels.fx.only
     sample.disabled=!volume(channels.fx)
     sample.textContent=index?'试听 '+samples[index]+' 连击':'试听消除'
     $('.soundButton').innerHTML=symbol()
   }
   function save(){
     try{
       localStorage.setItem('campus.audio',JSON.stringify(channels,['music','fx','value','muted','only']))
     }catch{}
     unlock();sync();refresh()
   }
   for(const [k,c] of Object.entries(channels)){
     const slider=$('#vol-'+k)
     slider.oninput=()=>{
       c.value=Number(slider.value);c.muted=false
       if(k==='music')channels.fx.only=false
       save()
     }
     $('[data-channel="'+k+'"]').onclick=()=>{
       c.muted=!!volume(c)
       if(k==='music')channels.fx.only=false
       if(!c.value){c.value=k==='music'?65:90;slider.value=c.value}
       save()
     }
   }
   $('#onlyClear').onchange=e=>{
     const fx=channels.fx
     fx.only=e.target.checked
     if(fx.only){
       fx.muted=false
       if(!fx.value){fx.value=90;$('#vol-fx').value=90}
     }
     save()
   }
   sample.onclick=()=>{clear(samples[index]);index=(index+1)%samples.length;refresh()}
   $('#audioDone').onclick=()=>mode==='pause'?resume():closeBox()
   refresh()
 }
 function tone(hz,duration,amplitude,delay=0,type='sine',end=hz){
   if(!sound||!volume(channels.fx)||!bus||document.hidden)return
   const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
   o.type=type;o.frequency.setValueAtTime(hz,t)
   if(hz!==end)o.frequency.exponentialRampToValueAtTime(end,t+duration*.65)
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amplitude,t+.005)
   g.gain.exponentialRampToValueAtTime(.0001,t+duration)
   o.connect(g).connect(channels.fx.node);o.start(t);o.stop(t+duration+.01)
 }
 const scale=[0,2,4,7,9,12,14,16,19,21]
 function flourish(notes){
   notes.forEach((semitones,i)=>{
     const f=523.25*2**(semitones/12)
     tone(f,.38,.093,.04+.064*i)
     tone(f*1.5,.26,.032,.04+.064*i,'triangle')
   })
 }
 // Short band-limited clack, then a pitched rebound. Cache the transient.
 function strike(n){
   if(!impact){
     impact=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.055),ctx.sampleRate)
     const data=impact.getChannelData(0)
     for(let i=0;i<data.length;i++){
       const t=i/ctx.sampleRate
       data[i]=(Math.random()*2-1)*Math.exp(-105*t)*Math.min(1,1400*t)
     }
   }
   const hit=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
   hit.buffer=impact
   filter.type='bandpass';filter.frequency.value=1250+Math.min(n,12)*62;filter.Q.value=.85
   gain.gain.value=.65
   hit.connect(filter).connect(gain).connect(channels.fx.node)
   hit.start()
 }
 function clear(n){
   if(!sound||!volume(channels.fx)||!bus||document.hidden)return
   const step=n<=10?n-1:5+(n-1)%5
   const f=392*2**((scale[step]-7)/12)
   strike(n)
   tone(505,.105,.32,0,'triangle',184)
   tone(1130+step*42,.061,.19,.009,'sine',560)
   tone(f,.42,.31,.026)
   tone(f*2.004,.19,.094,.029)
   if(n>=3)tone(f*.75,.13,.14,.065,'triangle',f)
   if(n>=5)tone(f*1.5,.29,.10,.043)
   if(n>=8)tone(f*.5,.21,.14,.10)
   if(n>=10)tone(f*1.25,.21,.082,.145,'triangle')
   if(n>=15)tone(f*(n%2?1:.75),.25,.09,.195)
   if(n>=20)tone(f*.5,.31,.09,.25)
   const riff={5:[0,4,7],8:[7,12,7,12],10:[0,4,7,12,16],15:[12,9,7,4,7,12],20:[0,7,12,16,14,19,24]}[n]
   if(riff)flourish(riff)
   else if(n>20&&n%5===0)flourish(n%10?[9,7,4,7,12]:[4,9,12,16,19])
 }
 return {scene,settings,symbol,clear,
   tone(...args){if(!channels.fx.only)tone(...args)},
   flourish(notes){if(!channels.fx.only)flourish(notes)}
 }
})()
function ping(freq=650,d=.1){soundtrack.tone(freq,d,.075)}
function celebrate(n){
 soundtrack.clear(n)
 const words={5:'手感来了！',8:'清华车神！',10:'全校让路！',15:'奶蛙暴走！',20:'清华园传说！'}
 if(!words[n]&&!(n>20&&n%5===0))return
 const tier=Math.min(n,20),el=document.createElement('div')
 el.className='comboArt tier'+tier
 el.innerHTML=`<img src="album/poke${({5:0,8:2,10:6,15:8,20:3})[tier]}.webp" alt=""><strong>${n} 连击</strong><em>${words[tier]}</em>`
 $('.comboArt')?.remove()
 $('.match').append(el)
 setTimeout(()=>el.remove(),1150)
}
