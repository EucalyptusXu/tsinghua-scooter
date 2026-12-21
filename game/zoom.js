let zoom=1,pan=null
function mapInput(v){
 zoom=1;pan=null
 const points=new Map()
 let pinch=null,drag=null
 const bar=document.createElement('div')
 bar.id='zoom'
 bar.innerHTML='<button aria-label="缩小">−</button><button aria-label="恢复默认缩放">100%</button><button aria-label="放大">＋</button>'
 v.after(bar)
 function minimum(){return Math.min(.7,v.clientWidth/(six?2280:dining?2064:1200)*zoom/scale,v.clientHeight/(six?2392:dining?1400:945)*zoom/scale)}
 function adjust(value,center){
   if(mode!=='play')return
   zoom=clamp(value,minimum(),2.6)
   if(center)pan=center
   bar.children[1].textContent=Math.round(zoom*100)+'%'
   draw(false)
 }
 bar.children[0].onclick=()=>adjust(zoom/1.25)
 bar.children[1].onclick=()=>{pan=null;adjust(1)}
 bar.children[2].onclick=()=>adjust(zoom*1.25)
 function worldAt(px,py){
   const b=$('#world').getBoundingClientRect()
   return {x:(px-b.left)/scale-32,y:(py-b.top)/scale}
 }
 v.onwheel=e=>{
   e.preventDefault()
   const point=worldAt(e.clientX,e.clientY)
   const factor=clamp(zoom*Math.exp(clamp(-e.deltaY*.002,-.4,.4)),minimum(),2.6)/zoom
   if(factor===1)return
   const r=v.getBoundingClientRect()
   adjust(zoom*factor,{x:point.x+(r.left+r.width/2-e.clientX)/(scale*factor),y:point.y+(r.top+r.height/2-e.clientY)/(scale*factor)})
 }
 function gesture(){
   const [a,b]=points.values()
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 v.onpointerdown=e=>{
   if(e.target.closest('#mini'))return
   if(mode!=='play')return
   v.setPointerCapture(e.pointerId)
   points.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(points.size>1){
     stick=drag=null
     pinch={...gesture(),zoom,center:pan||{x,y}}
     return
   }
   const slot=e.target.closest('.slot')
   const origin={slot,x:e.clientX,y:e.clientY,dx:0,dy:0}
   if(e.pointerType==='touch')stick=origin
   else drag={...origin,center:pan||{x,y}}
 }
 v.onpointermove=e=>{
   if(!points.has(e.pointerId)||mode!=='play')return
   points.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(pinch&&points.size>=2){
     const g=gesture()
     adjust(pinch.zoom*g.d/pinch.d,{x:pinch.center.x+(pinch.x-g.x)/scale,y:pinch.center.y+(pinch.y-g.y)/scale})
   }else if(stick){
     stick.dx=e.clientX-stick.x;stick.dy=e.clientY-stick.y
   }else if(drag){
     drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y
     if(Math.hypot(drag.dx,drag.dy)>6)pan={x:drag.center.x-drag.dx/scale,y:drag.center.y-drag.dy/scale}
   }
 }
 v.onpointerup=v.onpointercancel=v.onlostpointercapture=e=>{
   if(!points.delete(e.pointerId))return
   const press=stick||drag
   if(!pinch&&mode==='play'&&e.type==='pointerup'&&stick&&!stick.stepped){
     const dy=e.clientY-stick.y
     if(Math.abs(dy)>6&&Math.abs(dy)>=Math.abs(e.clientX-stick.x))crossRow(Math.sign(dy))
   }
   if(!pinch&&mode==='play'&&e.type==='pointerup'&&press?.slot&&!press.stepped&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<7)walk(+press.slot.dataset.i)
   stick=drag=null
   if(!points.size)pinch=null
 }
}
