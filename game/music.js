// Independent channels share one gesture-unlocked context and peak compressor.
let sound=true,ctx
const soundtrack=(()=>{
 let bus,active,wanted='home'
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
     mode='pause';paused=performance.now()
   }
   const row=(k,name)=>`<div class="soundRow">
     <button type="button" data-channel="${k}" aria-label="${name}" role="switch"></button>
     <label for="vol-${k}">${name}</label><output for="vol-${k}"></output>
     <input id="vol-${k}" type="range" min="0" max="100" value="${channels[k].value}">
   </div>`
   show(`<section class="mixer" aria-label="声音设置">
     <div class="settingsHead"><h2>声音设置</h2>${languageButton()}</div>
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
       setCopy(btn.parentNode.querySelector('output'),on?c.value+'%':'已关闭')
       btn.parentNode.classList.toggle('muted',!on)
     }
     $('#onlyClear').checked=!!channels.fx.only
     sample.disabled=!volume(channels.fx)
     setCopy(sample,index?'试听 '+samples[index]+' 连击':'试听消除')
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
 // A cluster of short rising bubbles. Higher combos change the rhythm,
 // without raising the peak level or stacking glass-like partials.
 const pitches=[392,440,494,523,587]
 const accents={
   5:[0,2],8:[2,1,3],10:[0,2,3,4],15:[4,3,1,2,3],20:[0,2,3,4,2,3]
 }
 function flourish(notes){
   notes.forEach((semitones,i)=>tone(392*2**(semitones/12),.34,.064,.07+.079*i))
 }
 function clear(n){
   if(!sound||!volume(channels.fx)||!bus||document.hidden)return
   const f=pitches[(n-1)%5],at=ctx.currentTime
   function bubble(hz,delay,level,duration){
     const t=at+delay
     for(const harmonic of [1,2]){
       const o=ctx.createOscillator(),g=ctx.createGain()
       const a=level*(harmonic===1?1:.11),d=duration/harmonic
       o.frequency.setValueAtTime(hz*.73*harmonic,t)
       o.frequency.exponentialRampToValueAtTime(hz*harmonic,t+.019)
       o.frequency.exponentialRampToValueAtTime(hz*1.32*harmonic,t+.058)
       g.gain.setValueAtTime(0,t)
       g.gain.linearRampToValueAtTime(a,t+.008)
       g.gain.exponentialRampToValueAtTime(a*.36,t+d*.45)
       g.gain.exponentialRampToValueAtTime(.00005,t+d)
       o.connect(g).connect(channels.fx.node)
       o.start(t);o.stop(t+d+.003)
     }
   }
   bubble(f*.82,0,.144,.081)
   bubble(f,.036,.183,.108)
   bubble(f*1.16,.091,.106,.092)
   if(n>=3)bubble(f*.93,.131,.079,.082)
   if(n>=6)bubble(f*1.13,.173,.075,.09)
   if(n>=11)bubble(f*.79,.212,.064,.081)
   if(n>=16)bubble(f,.251,.06,.078)
   const motif=accents[n]||(n>20&&n%5===0?accents[n%10?15:20]:null)
   if(motif)motif.forEach((key,i)=>bubble(pitches[key],.186+.041*Math.min(3,Math.floor(n/5)-1)+.065*i,.085,.105))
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
 localize(el)
 $('.comboArt')?.remove()
 $('.match').append(el)
 setTimeout(()=>el.remove(),1150)
}
