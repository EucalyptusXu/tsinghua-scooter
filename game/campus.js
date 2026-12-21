// Distances are in world units, time excludes pauses.
let walkers=[],nextStudent,studentIndex,x=568,y=239
function student(type){
 return '<span class="student type'+type+'"></span>'
}
function gait(el,clock,walking,dir){
 const frame=walking?[0,1,2,1][Math.floor(clock/145)%4]:1
 el.dataset.frame=frame
 if(dir)el.style.transform='scaleX('+Math.sign(dir)+')'
}
function campus(){
 walkers=[];studentIndex=0;nextStudent=2000
 {
   spawnStudent(0)
   spawnStudent(-1750)
 }
 const breeze=document.createElement('div')
 breeze.className='breeze'
 for(let i=0;i<16;i++){
   const leaf=document.createElement('i')
   leaf.style.cssText='left:'+rand(100)+'%;top:'+rand(85)+'%;animation-duration:'+(6+rand(6))+'s;animation-delay:-'+rand(10)+'s'
   breeze.append(leaf)
 }
 $('#view').append(breeze)
}
function spawnStudent(t){
 const index=studentIndex++,enter=index%2===1
 const side=[-1,1,1,-1][index%4]
 const lane=568+side*108*(1+rand(4)),edge=side<0?-90:1226
 const door=568+side*19
 const points=[[door,40],[door,104],[lane,104]]
 if(index%3===2)points.push([lane,85],[edge,85])
 else points.push([edge,104])
 if(enter)points.reverse()
 const node=document.createElement('div')
 node.className='pedestrian'
 node.innerHTML=student(1+(index+Math.floor(index/4))%2)
 $('#world').append(node)
 walkers.push({node,points,t,speed:.129+rand(30)/1000,enter})
}
function dormTick(clock){
 if(clock>=nextStudent){spawnStudent(clock);nextStudent=clock+1900+rand(1400)}
 for(const w of [...walkers]){
   let distance=(clock-w.t)*w.speed
   const {node,points}=w
   let i=1
   for(;i<points.length;i++){
     const [ax,ay]=points[i-1],[bx,by]=points[i]
     const len=Math.hypot(bx-ax,by-ay)
     if(distance>len){distance-=len;continue}
     const px=ax+(bx-ax)*distance/len,py=ay+(by-ay)*distance/len
     node.style.transform='translate('+px+'px,'+py+'px)'
     node.style.opacity=Math.min(1,Math.min(px+90,1226-px)/110,(py-40)/43,Math.max(.28,Math.hypot(x-px,y-py)/85))
     gait(node.firstChild,clock-w.t,true,bx-ax)
     break
   }
   if(i===points.length){node.remove();walkers.splice(walkers.indexOf(w),1)}
 }
}
