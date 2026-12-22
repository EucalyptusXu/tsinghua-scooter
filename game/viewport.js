let zoom=1,dragX=0,dragY=0,startAt
function portraitMap(){return innerWidth<=600&&innerHeight>innerWidth*1.15}
function resizeBoard(value,anchor){
 const v=$('#view'),field=$('#field')
 const {rows,cols}=lot
 const w=v.clientWidth,h=v.clientHeight
 const tall=lot.twin?w<h:rows>cols
 const old=zoom
 zoom=Math.min(lot.ring?(h<300?10:6):lot.layered?4:2.6,Math.max(1,value))
 if(anchor){
   dragX=anchor.x-(anchor.x-dragX)*zoom/old
   dragY=anchor.y-(anchor.y-dragY)*zoom/old
 }
 // Keep the scene, parking bays and hit targets in one coordinate system.
 const width=w*zoom,height=h*zoom
 let pitch=lot.ring?Math.min(width*(tall ? 0.96 : 0.82)/cols,height*.085):lot.dining?Math.min(width*(tall?0.096:0.060),height*0.108):Math.min(width*(tall ? 0.18 : 0.071),height*.134)
 if(lot.hard&&!lot.ring)pitch=Math.min(pitch,width*(tall ? .96 : .84)/cols)
 const sideGate=lot.ring&&lot.destination[1]>0&&lot.destination[1]<rows
 const compact=lot.ring&&h<=540&&w>=490
 const portrait=portraitMap()&&w<h
 // Two HUD rows plus a notice. On the hard northeast route the
 // event countdown sits directly above the exit and needs another line.
 const phoneTop=lot.twin&&lot.hard&&lot.variant===0?150:132
 const top=portrait&&lot.ring?phoneTop:compact?76:lot.ring?Math.max(h*.125,w<=600?106:82):0
 const bottom=portrait&&lot.ring?(sideGate?76:96):compact?68:lot.ring?Math.max(h*.16,w<=600?104:80):0
 if(sideGate)pitch=Math.min(pitch,(width-30*zoom)/ (cols+1))
 // Leave the first row of the hard canteen below both zoom buttons.
 let unit=lot.ring?(h-top-bottom)*zoom/rows:lot.dining?height*(tall?Math.min(.056,(Math.min(.865,1-88/h)-90/h)/13):0.082):height*(tall ? 0.058 : 0.095)
 if(lot.hard&&!lot.ring)unit*=lot.dining?(tall?13:9)/rows:(tall?10:5)/rows
 // Reduce surplus space on the longer axis without shrinking the bikes.
 if(pitch>unit)pitch=unit+(pitch-unit)*.6
 if(lot.ring&&pitch>unit*1.65)pitch=unit*1.65
 if(!portrait&&lot.ring&&unit>pitch)unit=pitch+(unit-pitch)*.65
 // Fill the vertical space between the dorm entrance and exit.
 if(portrait&&tall&&!lot.ring&&!lot.dining)unit=Math.max(h*.5,h-246)*zoom/rows
 let center=portrait&&tall&&!lot.ring&&!lot.dining ? .5+21/h:lot.ring ? 0.5+(top-bottom)/(2*h):lot.dining?(tall ? Math.min(.865,1-88/h)-rows*.5*unit/height : 0.50):tall ? 0.542 : 0.608
 if(lot.layered){
   const short=h<450
   const above=short?74:lot.ring?(portrait?phoneTop:sideGate?109:129):lot.dining?108:Math.max(134,h*.235)
   const below=short?66:sideGate?74:portrait&&lot.ring?Math.max(100,Math.min(120,h*.13)):100
   const space=Math.max(80,h-above-below)
   unit=space*zoom/rows
   pitch=Math.min((width-(sideGate?64:12)*zoom)/cols,unit*1.28)
   unit=Math.min(unit,pitch*1.48)
   center=.5+(above-below)/(2*h)
 }
 // Keep the full map centered. While zoomed, allow even the outermost
 // bays to move well inside the controls, without losing the whole board.
 const mobile=(lot.ring||lot.layered)&&zoom>1&&Math.min(w,h)<=600
 const marginX=mobile&&portrait?4:mobile?Math.min(w*.32,116):0,marginY=mobile&&portrait?Math.max(top,bottom):mobile?Math.min(h*.44,176):0
 const bx=mobile?Math.max(0,(cols*pitch-w)/2+marginX): (width-w)/2
 const by=mobile?Math.max(0,(rows*unit-h)/2+marginY+Math.abs(center-.5)*height): (height-h)/2
 dragX=Math.max(-bx,Math.min(bx,dragX))
 dragY=Math.max(-by,Math.min(by,dragY))
 field.style.width=width+'px'
 field.style.height=height+'px'
 field.style.setProperty('--unit',unit+'px')
 field.style.setProperty('--pitch',pitch+'px')
 field.classList.toggle('tall',tall)
 field.style.transform='translate(-50%,-50%) translate('+dragX+'px,'+dragY+'px)'
 $('#board').style.top=center*100+'%'
 $('#percent').textContent=Math.round(zoom*100)+'%'
 const scale=lot.twin?Math.min(pitch/255,unit/147):lot.ring?Math.min(pitch/160,unit/125):lot.dining?Math.min((cols-2*lot.wing)*pitch/1260,unit/125):Math.min(width/(tall ? 910 : 1136),height*(tall ? 0.00073 : 0.00099))
 const world=$('#world')
 world.style.top=(height*center-unit*rows/2-104*scale+unit*(lot.depth-.75))+'px'
 if(lot.twin)world.style.left=(5.5-cols/2)*pitch+width/2+'px'
 if(lot.ring){
   // Clip the board behind the HUD, but leave the campus backdrop continuous.
   const y0=h/2+(center-.5)*height+dragY-rows*unit/2
   const hud=w<=780||h<=540?78:105
   lot.mask=mobile?[80,hud]:[0,0]
   $('#board').style.clipPath=mobile?'inset('+(80-y0)+'px -100% '+(y0+rows*unit-h+hud)+'px -100%)':'none'
   drawMini()
 }
 world.style.transform='translateX(-50%) scale('+scale+')'
}
function bindMap(){
 const v=$('#view'),points=new Map()
 let blockClick=false
 startAt=performance.now()
 resizeBoard(1)
 const local=e=>{
   const r=v.getBoundingClientRect()
   return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
 }
 v.onwheel=e=>{e.preventDefault();resizeBoard(zoom*Math.exp(-e.deltaY*.002),local(e))}
 v.onpointerdown=e=>{
   if(!points.size)blockClick=false
   const p=local(e)
   const touchGrid=e.pointerType==='touch'&&e.target.closest('#tiles')
   const tile=touchGrid?e.target.closest('.tile'):null
   points.set(e.pointerId,{...p,origin:p,tile})
   if(points.size>1)blockClick=true
   // A parked bike can be replaced while the finger is down.
   const capture=touchGrid?v:e.target
   capture.setPointerCapture(e.pointerId)
 }
 const moved=(point,p,e)=>{
   const limit=e.pointerType==='touch'?(zoom===1?24:14):7
   return Math.hypot(p.x-point.origin.x,p.y-point.origin.y)>limit
 }
 v.onpointermove=e=>{
   const prev=points.get(e.pointerId)
   if(!prev)return
   const p=local(e),other=[...points.values()].find(a=>a!==prev)
   if(moved(prev,p,e))blockClick=true
   if(other){
     const dist=a=>Math.max(1,Math.hypot(a.x-other.x,a.y-other.y))
     resizeBoard(zoom*dist(p)/dist(prev),other)
   }else if(blockClick&&zoom>1){
     dragX+=p.x-prev.x;dragY+=p.y-prev.y;resizeBoard(zoom)
   }
   Object.assign(prev,p)
 }
 v.onpointerup=e=>{
   const point=points.get(e.pointerId)
   points.delete(e.pointerId)
   if(!point?.tile)return
   // Mobile browsers may drop click after a small slip. Activate once on
   // release, checking the actual hit underneath the captured pointer.
   const tap=!blockClick&&!moved(point,local(e),e)
   blockClick=true
   if(tap&&document.elementFromPoint(e.clientX,e.clientY)?.closest('.tile')===point.tile)
     point.tile.click()
 }
 v.onpointercancel=v.onlostpointercapture=e=>{
   if(points.delete(e.pointerId))blockClick=true
 }
 v.addEventListener('click',e=>{
   if(blockClick&&(e.detail||e.pointerType==='touch'))e.stopPropagation()
 },true)
}
window.onresize=()=>{if(document.getElementById('field'))resizeBoard(zoom)}
