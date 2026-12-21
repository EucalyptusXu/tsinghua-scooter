// Traffic uses elapsed play time, so both riding and parking freeze on pause.
let trip,nextTrip,arriving
function resetTraffic(){
 trip=null;nextTrip=3500;arriving=false
 $('#traffic')?.replaceChildren()
}
function curbPairs(inward){
 const {cols,rows,bays,cells}=lot,options=[]
 for(const side of [-1,1,0]){
   const lanes=[]
   for(let r=0;r<(side?rows:cols);r++){
     for(let k=0;k<(side?cols:rows);k++){
       const i=side?r*cols+(side<0?k:cols-1-k):(rows-k-1)*cols+r
       if(lot.closed.has(i)||!bays[i]){if(lot.twin)break;continue}
       if(inward){
         if(cells[i]!=null)break
         if(i!==lot.start&&i!==lot.exit)lanes.push(i)
       }else if(cells[i]!=null){
         if(i!==lot.exit&&i!==lot.start&&i!==selected&&!cell(i).classList.contains('clue'))lanes.push(i)
         break
       }
     }
   }
   for(const a of lanes)for(const b of lanes){
     if(side?Math.floor(a/cols)>=Math.floor(b/cols):a%cols>=b%cols)continue
     if((inward||cells[a]===cells[b])&&(side||Math.abs(a%cols-b%cols)>1))options.push({ids:[a,b],side})
   }
 }
 return options
}
function changeBays(ids,model){
 for(const i of ids){
   lot.cells[i]=model
   cell(i).outerHTML=tileHTML(model,i)
 }
 recover()
 update()
}
function beginTrip(clock){
 let inward=arriving&&!badgeActive(clock),options=curbPairs(inward)
 if(!options.length&&!badgeActive(clock)){inward=!inward;options=curbPairs(inward)}
 if(!options.length){nextTrip=clock+2500;return}
 if(inward&&road&&lot.twin){
   const blocking=options.filter(o=>o.ids.some(i=>road.includes(i)))
   if(blocking.length)options=blocking
 }
 const {ids,side}=options[rand(options.length)]
 const modelsInPlay=lot.twin&&challenge.frog?lot.types.filter(m=>m===0||m>=9):lot.types
 const model=inward?modelsInPlay[rand(modelsInPlay.length)]:lot.cells[ids[0]]
 const riders=ids.map((i,j)=>{
   const el=document.createElement('div')
   el.className='commuter'
   el.innerHTML=student(j+1)+bike([model,0])
   $('#traffic').append(el)
   const [x,y]=xy(i)
   el.style.top=y/lot.rows+'%'
   el.style.left=x/lot.cols+'%'
   el.style.setProperty('--facing',side?(inward?side:-side):1)
   return {el,axis:side?'left':'top',target:side?x/lot.cols:y/lot.rows,edge:side<0?-18:118}
 })
 trip={ids,model,inward,riders,time:clock}
 arriving=!inward
 if(!inward){changeBays(ids,null);frogReact('leave',clock)}
 message(inward?(lot.twin&&challenge.frog?'奶蛙车来啦':lot.twin?'上课前，两位同学来停车':'饭点到了，两位同学来停车'):'两位同学骑车离开了',2000)
}
function trafficTick(clock){
 if(road&&!lot.twin){if(trip)resetTraffic();return}
 if(!trip){
   if(clock>=nextTrip)beginTrip(clock)
   return
 }
 const {ids,model,inward,riders,time}=trip
 const t=Math.min(1,(clock-time)/2300)
 riders.forEach(({el,axis,target,edge},j)=>{
   const progress=Math.min(1,Math.max(0,(t-j*.12)/.88))
   const f=inward?(1-progress)**2:progress**2
   el.style[axis]=target+(edge-target)*f+'%'
   el.style.opacity=Math.min(1,(1-f)*6)
 })
 if(t<1)return
 if(inward&&!badgeActive(clock)&&ids.every(i=>lot.cells[i]==null)){
   // A newly parked pair must not obstruct an active hint or add more
   // than one blocker to the best route.
   const before=lot.blockers()
   const marked=lot.cells.flatMap((_,i)=>cell(i).classList.contains('clue')?[i]:[])
   if(marked.length===1&&selected!=null)marked.push(selected)
   for(const i of ids)lot.cells[i]=model
   const safe=lot.blockers()<=before+1&&(marked.length!==2||lot.link(...marked))
   for(const i of ids)lot.cells[i]=null
   if(safe){changeBays(ids,model);frogReact('arrival',clock)}
   else message('同学换了个地方停车')
 }
 $('#traffic').replaceChildren()
 trip=null;nextTrip=clock+4800+rand(2000)
}
