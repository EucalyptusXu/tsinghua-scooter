// 20 × 18 bays around a 12 × 8 building. Nodes lie at aisle intersections.
let six=false,seen,heading,shift,nextShift,moveCount,movedMine,ringUntil
const gates=['北门','东门','南门','西门']
const entrances=[[1108,735],[1756,1231],[1108,1727],[460,1231]]
const insideSix=(u,v)=>u>476&&u<1740&&v>753&&v<1709
function district(u,v){
 if(v<239)return 0
 if(v>2223)return 2
 if(u<460)return 3
 if(u>1756)return 1
 if(v<=753)return 0
 if(v>=1709)return 2
 return u<1108?3:1
}
function fillSix(){
 cars=[];traffic=[];inspecting=-1
 seen=new Set();heading=180;shift=null;nextShift=3800;moveCount=0;movedMine=false;ringUntil=0
 for(let r=0;r<18;r++)for(let col=0;col<20;col++){
   const x=82+108*col,y=176+124*r
   if(insideSix(x,y))continue
   cars.push({x,y,r,col,z:district(x,y),a:true})
 }
 // Leave openings spaced along each side, so even corner bikes can be moved.
 for(let z=0;z<4;z++){
   const group=cars.filter(c=>c.z===z)
   const gaps=group.length-60
   for(let j=0;j<gaps;j++){
     const lo=Math.floor(j*group.length/gaps),hi=Math.floor((j+1)*group.length/gaps)
     group[lo+rand(hi-lo)].a=null
   }
 }
 distribute()
}
function sixBuilding(){
 return '<div class="sixBlock"><b>第六教学楼</b></div>'+entrances.map(([u,v],z)=>
 '<div class="gate g'+z+'" style="left:'+u+'px;top:'+v+'px">'+gates[z]+'</div>').join('')
}
function gateButtons(){
 return '<div id="zones">'+[3,0,1,2].map(i=>'<button data-g="'+i+'" onclick="goGate('+i+')">'+gates[i]+'</button>').join('')+'</div>'
}
function miniMap(){
 return `<button id="mini" aria-label="收起或展开六教小地图" onclick="this.classList.toggle('folded')">
 <svg viewBox="0 0 160 150"><rect x="12" y="12" width="136" height="126" rx="12" fill="#f5e7ca"/>
 <path id="tracks" fill="none" stroke="#77bd87" stroke-linecap="round" stroke-width="10"/>
 <rect x="44" y="47" width="72" height="56" rx="4" fill="#ab795b" stroke="#754934" stroke-width="2"/>
 <rect x="54" y="56" width="52" height="38" fill="#f5d49d"/>
 <text x="80" y="80">六教</text><text x="80" y="13">北</text><text x="80" y="149">南</text>
 <text x="8" y="80">西</text><text x="152" y="80">东</text>
 <path id="pin" d="M0 -10L7 7L0 4L-7 7Z" fill="#7935d1" stroke="white" stroke-width="2"/>
 </svg><span id="here"></span></button>`
}
function trackSix(){
 const z=district(x,y)
 if(playerX!==x||playerY!==y)heading=90+Math.atan2(y-playerY,x-playerX)*180/Math.PI
 const u=20+(x-28)/18,v=20+(y-115)*110/2232
 const key=Math.round(u/6)+','+Math.round(v/6)
 if(!seen.has(key)){
   seen.add(key)
   const p=$('#tracks')
   p.setAttribute('d',(p.getAttribute('d')||'')+'M'+u+' '+v+'h.1')
 }
 $('#pin').setAttribute('transform','translate('+u+' '+v+') rotate('+heading+')')
 const label=gates[z]+'附近'
 if($('#here').textContent!==label){
   $('#here').textContent=label
   document.querySelectorAll('#zones button').forEach(b=>b.classList.toggle('active',+b.dataset.g===z))
 }
}
// Find a shortest connected route between aisle intersections.
function sixRoute(sx,sy,tx,ty){
 const col=u=>Math.round((u-28)/108),row=v=>Math.round((v-115)/124)
 const point=n=>[28+n%21*108,115+Math.floor(n/21)*124]
 const start=row(sy)*21+col(sx),end=row(ty)*21+col(tx)
 const q=[start],prev=new Map([[start,null]])
 for(let j=0;j<q.length&&!prev.has(end);j++){
   const n=q[j]
   for(const k of [n-21,n+21,n-1,n+1]){
     if(k<0||k>=399||prev.has(k)||Math.abs(k%21-n%21)>1||insideSix(...point(k)))continue
     prev.set(k,n);q.push(k)
   }
 }
 if(!prev.has(end))return []
 const path=[]
 for(let n=end;n!==null;n=prev.get(n))path.push(point(n))
 path.reverse()
 const [lx,ly]=path[0]
 if(Math.abs(sx-lx)>16)path.unshift([sx,ly])
 path.push([tx,ty])
 return path
}
function goGate(z){
 if(mode!=='play')return
 cancelRoute();stick=null
 route=sixRoute(x,y,...entrances[z])
}
function sixAddress(i){
 const c=cars[i]
 return gates[c.z]+'区 · 全图第 '+(c.r+1)+' 排 '+(c.col+1)+' 列'
}
function startShift(time){
 if(focus||time<ringUntil||mode!=='play')return
 const mine=!movedMine&&moveCount>=1
 const available=cars.filter((c,i)=>c.a&&!c.busy&&i!==goal&&i!==inspecting&&
   (mine?i===target:i!==target)&&Math.hypot(c.x-x,c.y-y)>100)
 if(!available.length){nextShift=time+900;return}
 const dist=c=>Math.hypot(c.x-x,c.y-y)
 available.sort((a,b)=>dist(a)-dist(b))
 const from=available[rand(Math.min(4,available.length))]
 const distance=c=>Math.hypot(c.x-from.x,c.y-from.y)
 const empty=cars.filter(c=>!c.a&&!c.busy&&c.z===from.z).sort((a,b)=>distance(a)-distance(b))
 const to=empty[0]
 if(!to)return
 const i=cars.indexOf(from),j=cars.indexOf(to)
 const sy=from.y+(to.y>=from.y?63:-61),ty=to.y+(to.y>from.y?-61:63)
 const path=[[from.x,sy],...sixRoute(from.x,sy,to.x,ty),[to.x,to.y]]
 const node=document.createElement('div')
 node.className='pushBike'
 node.innerHTML=bike(from.a)+student(1+rand(2))
 $('#world').append(node)
 from.busy=to.busy=true
 slot(i).classList.add('movingOut')
 slot(j).classList.add('reserved')
 shift={from,to,i,j,path,node,u:from.x,v:from.y,mine,start:time}
 note(gates[from.z]+'有人在挪车，留意空车位！')
}
function shiftTick(time){
 if(!shift){
   if(time>=nextShift)startShift(time)
   if(!shift)return
 }
 const s=shift
 let step=time-s.start<600?0:Math.min(65,Math.max(0,time-s.last))*.17
 s.last=time
 while(step>0&&s.path.length){
   const [tx,ty]=s.path[0],dx=tx-s.u,dy=ty-s.v,d=Math.hypot(dx,dy)
   if(dx)s.face=Math.sign(dx)
   if(step<d){s.u+=step*dx/d;s.v+=step*dy/d;break}
   s.u=tx;s.v=ty;s.path.shift();step-=d
 }
 s.node.style.transform='translate('+s.u+'px,'+s.v+'px)'
 gait(s.node.querySelector('.student'),time,true,s.face)
 if(s.path.length)return
 const {from,to,i,j}=s
 to.a=from.a;to.id=from.id;from.a=null;from.id=null
 from.busy=to.busy=false
 slot(i).innerHTML='';slot(i).className='slot vacant'
 slot(j).innerHTML=bike(to.a);slot(j).className='slot'
 if(s.mine){target=j;movedMine=true}
 s.node.remove();shift=null;moveCount++;nextShift=time+(moveCount===1?5700:13500)
 note(s.mine?'你的车被挪到了'+gates[to.z]+'附近！':gates[to.z]+'的同学把车挪好了')
}

// Class change: students follow the main paths from the four doors.
function gateCrowd(){
 entrances.forEach(([u,v],i)=>{
   const node=document.createElement('div')
   node.className='pedestrian'
   node.innerHTML=student(1+i%2)
   $('#world').append(node)
   walkers.push({node,u,v,i})
 })
}
function crowdTick(clock){
 for(const {node,u,v,i} of walkers){
   const t=clock+i*3900,cycle=Math.floor(t/8800),phase=(t%8800)/8800
   const f=cycle%2?1-phase:phase
   const dir=cycle%4<2?1:-1
   const offset=dir*Math.min(1,f*1.65)*(i%2?372:432)
   const outward=Math.max(0,f*1.65-1)*(i%2?820:990)
   const px=u+(i%2?(i===1?outward:-outward):offset)
   const py=v+(i%2?offset:(i===0?-outward:outward))
   node.style.transform='translate('+px+'px,'+py+'px)'
   node.style.opacity=clamp(Math.min(f*10,(1-f)*10,Math.hypot(px-x,py-y)/100),0,1)
   gait(node.firstChild,t,true,(cycle%2?-1:1)*(i%2?i===1?1:-1:dir))
 }
}
