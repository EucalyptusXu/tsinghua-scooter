// Six rows along each wing and four rows across the south entrance.
let dining=false,traffic=[],nextRide,arrival,inspecting=-1
const front=859, zones=['左侧','正门','右侧']
const area=(px,py)=>py>=front-18?1:px<1000?0:2
function newBike(){
 function number(){return String(Math.floor(Math.random()*10000)).padStart(4,'0')}

 let id=number()
 while(cars.some(c=>c.id===id))id=number()
 return {a:randomCommuter(),id}
}
function fillDining(){
 cars=[];traffic=[];nextRide=1400;arrival=true;inspecting=-1
 for(let r=0;r<10;r++)for(let col=0;col<18;col++){
   if(r<6&&col>=5&&col<13)continue
   cars.push({x:82+108*col,y:176+r*124,r,col,a:null})
 }
 for(let z=0;z<3;z++){
   const spaces=cars.filter(c=>area(c.x,c.y)==z&&!(c.r===7&&c.col===9))
   for(let i=0;spaces.length>(z===1?3:4);i++){
     const c=spaces.splice(rand(spaces.length),1)[0]
     c.a=true
   }
 }
 distribute()
}
function address(i){
 if(six)return sixAddress(i)
 const c=cars[i]
 if(!dining)return '第 '+(1+Math.floor(i/10))+ ' 排'
 return zones[area(c.x,c.y)]+'区第 '+(c.r<6?c.r+1:c.r-5)+' 排，第 '+(c.col>=13&&c.r<6?c.col-12:c.col+1)+' 个车位'
}
function building(){return '<div id="hall"></div>'}
function tabs(){
 return '<div id="zones">'+zones.map((n,i)=>'<button onclick="visit('+i+')">'+n+'</button>').join('')+'</div>'
}
// Connect the two wings via the front path. Never take a diagonal shortcut through the hall.
function pathTo(tx,ty){
 const lx=28+108*Math.round((x-28)/108),ly=115+124*Math.round((y-115)/124)
 const destLane=28+108*Math.round((tx-28)/108)
 const points=Math.abs(lx-x)<17?[[lx,y]]:[[x,ly],[lx,ly]]
 if(ty<front && (lx>568&&lx<1432 || (lx<=568)!=(tx<1000))){
   points.push([lx,front],[destLane,front],[destLane,ty])
 }else points.push([lx,ty])
 points.push([tx,ty])
 return points
}
function visit(z){
 if(mode!='play')return
 cancelRoute();stick=null
 route=pathTo([352,1000,1648][z],z===1?983:487)
}
function launchRide(){
 const incoming=arrival
 const free=cars.filter((c,i)=>!!c.a!==incoming&&!c.busy&&i!==target&&i!==goal&&i!==inspecting)
 if(!free.length)return
 const distance=c=>Math.hypot(c.x-x,c.y-y)
 const min=Math.min(...free.map(distance))
 const local=free.filter(c=>distance(c)<min+280)
 const c=nextRide===1400?free.reduce((a,b)=>distance(a)<distance(b)?a:b):local[rand(local.length)],i=cars.indexOf(c)
 const vehicle=incoming?newBike():{a:c.a,id:c.id}
 c.busy=true
 const side=c.x<1000?-105:2105,road=c.y+63
 const entry=[[side,road],[c.x,road],[c.x,c.y]]
 const lane=c.x+(c.x<1000?54:-54)
 const foot=[[c.x,c.y],[c.x,road],[lane,road],[lane,front],[1000,front],[1000,801]]
 const person=student(1+rand(2))
 const sprite=document.createElement('div')
 sprite.className='rider'
 $('#world').append(sprite)
 const ride={c,i,vehicle,sprite,person,incoming,entry,foot,phase:0}
 traffic.push(ride);beginLeg(ride)
 arrival=!arrival
 const label=zones[area(c.x,c.y)]+'区 · '
 note(label+(incoming?(isFrog(vehicle.a[0])?models[vehicle.a[0]][0]+'来吃饭啦！':'有同学骑车来吃饭了'):'有同学吃完饭来取车了'))
}
function beginLeg(r){
 const {c,i,vehicle,sprite,person,incoming,entry,foot,phase}=r
 r.riding=incoming===!phase
 if(phase){
   if(incoming)Object.assign(c,vehicle)
   else c.a=null
   slot(i).innerHTML=c.a?bike(c.a):''
   slot(i).classList.toggle('vacant',!c.a)
   if(incoming)c.busy=false
 }
 r.points=(r.riding?entry:foot).slice()
 if(!incoming)r.points.reverse()
 ;[r.px,r.py]=r.points.shift()
 sprite.innerHTML=r.riding?bike(vehicle.a)+person:person
 sprite.classList.toggle('onfoot',!r.riding)
}
function trafficTick(now){
 const time=now-startAt
 if(time>=nextRide){launchRide();nextRide=time+3400+rand(1100)}
 for(const r of [...traffic]){
   const [tx,ty]=r.points[0],dx=tx-r.px,dy=ty-r.py
   const d=Math.hypot(dx,dy),step=Math.min(60,Math.max(0,now-last))*(r.riding?.45:.32)
   if(d<=step){
     r.px=tx;r.py=ty;r.points.shift()
     if(!r.points.length){
       if(r.phase){
         if(!r.incoming)r.c.busy=false
         r.sprite.remove();traffic.splice(traffic.indexOf(r),1);continue
       }
       r.phase=1;beginLeg(r)
     }
   }else{r.px+=step*dx/d;r.py+=step*dy/d}
   gait(r.sprite.querySelector('.student'),time,!r.riding,-1)
   if(dx)r.facing=dx>0?-1:1
   r.sprite.style.transform='translate('+r.px+'px,'+r.py+'px) scaleX('+(r.facing||1)+')'
 }
}
