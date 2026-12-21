// Two original seamless loops and a shared, gesture-unlocked Web Audio bus.
let sound=true,ctx
try{sound=localStorage.getItem('campus.mute')!=='yes'}catch{}
const soundtrack=(()=>{
 let bus,active,wanted='home'
 const buffers=new Map()
 function wake(){
   if(!sound||document.hidden||!window.AudioContext)return
   if(!ctx){
     try{
       ctx=new AudioContext()
       bus=ctx.createGain()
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
   if(!sound||!bus||document.hidden||active?.key===key)return
   const buffer=await load(key)
   if(!buffer||!sound||document.hidden||wanted!==key||active?.key===key)return
   const t=ctx.currentTime
   if(active){
     active.level.gain.setTargetAtTime(0,t,.095)
     active.source.stop(t+.55)
   }
   const source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=buffer;source.loop=true
   source.connect(level).connect(bus)
   level.gain.setValueAtTime(0,t)
   level.gain.setTargetAtTime(key==='home'?.48:.42,t,.11)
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
 function toggle(btn){
   sound=!sound
   try{localStorage.setItem('campus.mute',sound?'no':'yes')}catch{}
   btn.innerHTML=icon(sound?'on':'off')
   if(sound)unlock()
   if(bus)bus.gain.setTargetAtTime(sound?1:0,ctx.currentTime,.012)
   if(sound)ping(784,.18)
 }
 function tone(hz,duration,volume,delay=0,type='sine',end=hz){
   if(!sound||!bus||document.hidden)return
   const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
   o.type=type;o.frequency.setValueAtTime(hz,t)
   if(hz!==end)o.frequency.exponentialRampToValueAtTime(end,t+duration*.65)
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.005)
   g.gain.exponentialRampToValueAtTime(.0001,t+duration)
   o.connect(g).connect(bus);o.start(t);o.stop(t+duration+.01)
 }
 const scale=[0,2,4,7,9,12,14,16,19,21]
 function flourish(notes){
   notes.forEach((semitones,i)=>{
     const f=523.25*2**(semitones/12)
     tone(f,.38,.093,.04+.064*i)
     tone(f*1.5,.26,.032,.04+.064*i,'triangle')
   })
 }
 function clear(n){
   // Keep long runs within a comfortable two-octave register.
   const step=n<=10?n-1:5+(n-1)%5
   const f=392*2**((scale[step]-7)/12)
   tone(1650,.038,.04,0,'triangle',650)
   tone(360,.115,.092,0,'sine',122)
   tone(f,.39,.16,.022);tone(f*2.004,.17,.047,.024)
   if(n>=8)tone(f*1.5,.27,.04,.044)
   const riff={5:[0,4,7],8:[7,12,7,12],10:[0,4,7,12,16],15:[12,9,7,4,7,12],20:[0,7,12,16,14,19,24]}[n]
   if(riff)flourish(riff)
   else if(n>20&&n%5===0)flourish(n%10?[9,7,4,7,12]:[4,9,12,16,19])
 }
 return {scene,toggle,tone,clear,flourish}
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
