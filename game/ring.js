// One continuous parking graph. Gate labels are landmarks, not barriers.
function ringArt(){
 return `<div id="sixHall" style="top:${(lot.northEdge+lot.hallRows/2)*100/lot.rows}%;height:${lot.hallRows*100/lot.rows}%"><b>北门</b><b>东门</b><b>南门</b><b>西门</b><strong>第六教学楼</strong></div>`
}
const gateColors={'楼间':'#b78624','北门':'#5073a3','东门':'#ac5431','南门':'#7149a8','西门':'#297866'}
function drawMini(){
 const mini=$('#mini')
 if(!mini)return
 const c=mini.getContext('2d'),{cols,rows,bays,cells,zone,start,exit}=lot
 const w=224/cols,h=160/rows
 c.clearRect(0,0,240,176)
 c.save();c.translate(8,8)
 bays.forEach((valid,i)=>{
   if(lot.obstacles.has(i)||lot.closed.has(i)){
     c.fillStyle=lot.closed.has(i)?'#e04030':'#39254c'
     c.fillRect(i%cols*w,Math.floor(i/cols)*h,w,h);return
   }
   if(!valid)return
   c.fillStyle=crowd?.blink&&crowd.gates.includes(zone(i))?'#ff3838':cells[i]==null?'#badfba':gateColors[zone(i)]
   c.fillRect(i%cols*w,Math.floor(i/cols)*h,w-1,h-1)
 })
 c.font='bold 22px sans-serif';c.textAlign='center'
 c.fillStyle='#38274e'
 for(const [label,x,y] of lot.twin?[['西',66,89],['东',158,89]]:[['北',112,65],['南',112,111],['西',76,88],['东',148,88]])c.fillText(language==='en'?{北:'N',南:'S',东:'E',西:'W'}[label]:label,x,y)
 const mark=(i,color)=>{
   c.fillStyle=color;c.strokeStyle='#38274e';c.lineWidth=2
   c.beginPath();c.arc((i%cols+.5)*w,(Math.floor(i/cols)+.5)*h,8,0,7);c.fill();c.stroke()
 }
 if(road)for(const i of road){c.fillStyle='#17a870';c.fillRect(i%cols*w,Math.floor(i/cols)*h,w,h)}
 mark(start,'#ffdb33');mark(exit,'#50ff9b')
 if(moving)mark(moving.to,'#ff5656')
 if(zoom>1){
   const r=$('#board').getBoundingClientRect(),v=$('#view').getBoundingClientRect()
   const [top,bottom]=lot.mask||[0,0]
   const x=Math.max(0,v.left-r.left),y=Math.max(0,v.top+top-r.top)
   c.strokeStyle='#ffdc66';c.lineWidth=5
   c.strokeRect(x*224/r.width,y*160/r.height,(Math.min(v.right,r.right)-r.left-x)*224/r.width,(Math.min(v.bottom-bottom,r.bottom)-r.top-y)*160/r.height)
 }
 c.restore()
}
function focusGate(e){
 if(!live())return
 const r=e.currentTarget.getBoundingClientRect()
 const u=(e.clientX-r.left)/r.width-.5,v=(e.clientY-r.top)/r.height-.5
 if(Math.max(Math.abs(u),Math.abs(v))<.1){resizeBoard(1);return}
 // The canvas includes an eight-pixel border around the logical map.
 const x=((e.clientX-r.left)/r.width*240-8)/224
 const y=((e.clientY-r.top)/r.height*176-8)/160
 // A portrait overview opens the tapped sector at touch-friendly scale.
 const rect=$('#board').getBoundingClientRect()
 const factor=zoom===1&&portraitMap()?Math.max(1.4,40/Math.min(rect.width/lot.cols,rect.height/lot.rows)):zoom
 centerMap(x*lot.cols,y*lot.rows,factor)
}
let moving,nextMove
function resetMove(){
 if(moving)cell(moving.from)?.classList.remove("pushing")
 moving?.node.remove()
 moving=null
 nextMove=performance.now()-startAt+6500+rand(3400)
 if($('#mini'))drawMini()
}
function moveTick(clock){
 if(road&&!lot.twin&&!lot.layered)return
 if(!moving){
   if(clock<nextMove)return
   const {cells,cols,bays,start,exit}=lot
   const choices=[]
   cells.forEach((m,from)=>{
     if(m==null||lot.back[from].length||from===selected||from===start||from===exit||cell(from).classList.contains('clue'))return
     for(const to of [from-1,from+1,from-cols,from+cols]){
       if(lot.layered&&clock-crowd.cleared[to]<3000||lot.closed.has(to)||!bays[to]||cells[to]!=null||to===start||to===exit||Math.abs(from%cols-to%cols)>1)continue
       choices.push({from,to})
     }
   })
   if(!choices.length){nextMove=clock+1200;return}
   const {from,to}=choices[rand(choices.length)]
   const node=document.createElement('div')
   node.className='relocate'
   node.innerHTML=student(1+rand(2))+bike([cells[from],0])
   $('#board').append(node)
   moving={from,to,node,time:clock}
   frogReact('move',clock)
   message((lot.twin?lot.zone(from).replace('门','侧'):lot.zone(from))+'有同学在挪车',1900)
   drawMini()
 }
 const {from,to,node,time}=moving
 const t=Math.min(1,(clock-time)/(lot.layered?1150:1900))
 const f=t*t*(3-2*t)
 const [a,b]=xy(from),[x,y]=xy(to)
 node.style.left=(a+(x-a)*f)/lot.cols+'%'
 node.style.top=(b+(y-b)*f)/lot.rows+'%'
 cell(from).classList.add('pushing')
 if(t<1)return
 const marked=lot.cells.flatMap((_,i)=>cell(i).classList.contains('clue')?[i]:[])
 if(marked.length===1&&selected!=null)marked.push(selected)
 const model=lot.cells[from]
 lot.cells[from]=null;lot.cells[to]=model
 if(selected===from||marked.includes(from)||(marked.length===2&&!lot.link(...marked))||!lot.pair(true)){
   lot.cells[to]=null;lot.cells[from]=model
   cell(from).classList.remove('pushing')
 }else{
   cell(from).outerHTML=tileHTML(null,from)
   cell(to).outerHTML=tileHTML(model,to)
 }
 resetMove()
 update()
 if(road)message('路通啦！可以出发了')
}

// A four-gate draw survives reloads in this tab. Never repeat across rounds.
let gateDraw={last:'南门',left:[]}
function nextGate(){
 const gates=['东门','西门','南门','北门']
 try{
   const saved=JSON.parse(sessionStorage.getItem('six-gates'))
   if(saved&&gates.includes(saved.last)&&Array.isArray(saved.left)&&
      saved.left.every(g=>gates.includes(g)&&g!==saved.last)&&new Set(saved.left).size===saved.left.length)gateDraw=saved
 }catch{}
 if(!gateDraw.left.length)gateDraw.left=gates
 const choices=gateDraw.left.filter(g=>g!==gateDraw.last)
 const last=choices[rand(choices.length)]
 gateDraw={last,left:gateDraw.left.filter(g=>g!==last)}
 try{sessionStorage.setItem('six-gates',JSON.stringify(gateDraw))}catch{}
 return last
}
function placeGates(){
 const {start,exit,cols,rows,zone}=lot
 const door=zone(start),out=zone(exit)
 const [dx,dy,arrow]={'东门':[-1,0,'←'],'西门':[1,0,'→'],'北门':[0,1,'↓'],'南门':[0,-1,'↑']}[door]
 const point=i=>[i%cols+.5+dx,Math.floor(i/cols)+.5+dy]
 lot.origin=point(start)
 lot.destination=point(exit)
 const mine=$('#mine'),label=$('#exit')
 for(const [node,pt] of [[mine,lot.origin],[label,lot.destination]]){
   node.style.left=pt[0]*100/cols+'%'
   node.style.top=pt[1]*100/rows+'%'
 }
 mine.dataset.door=door
 label.innerHTML='<span>'+arrow+'</span> '+out+'出口'
 if(dx)label.classList.add('sideExit')
 else if(dy===1)label.classList.add('southExit')
 document.querySelectorAll('#sixHall b').forEach(el=>{if(el.textContent===door)el.hidden=true})
}
