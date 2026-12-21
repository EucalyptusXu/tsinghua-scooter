const models=[
 ['捧肚奶蛙','一只大肚子的经典款奶蛙'],
 ['粉兔车','两只耳朵专听八卦'],
 ['普通白车','停进车堆就会隐身'],
 ['普通黑车','看着很酷，尾箱里有包子'],
 ['运动电摩','静止时也有超速的气质'],
 ['青瓷复古车','刚从老照片里骑出来'],
 ['红色载物车','后备箱里装着半个宿舍'],
 ['银灰通勤车','一到周一就没电'],
 ['晴空蓝小电驴','晴天限定，阴天也蓝'],
 ['托腮奶蛙','托住了脸，没托住困意'],
 ['思考奶蛙','在想中午吃什么'],
 ['鼠鼠奶蛙','一只混进蛙群的鼠鼠'],
 ['侦探奶蛙','破了很多案，没找到车'],
 ['秋叶奶蛙','一片叶子养胖了一只蛙'],
 ['无能为力蛙','尽力了，还是早八'],
 ['圣诞奶蛙','给每辆车都送了一双袜子'],
 ['害羞奶蛙','对视三秒就熟了'],
 ['生气奶蛙','还记得你戳的那五十下'],
 ['晚安奶蛙','蛙睡着了，梦里满电']
]
const frogs=[0,9,10,11,12,13,14,15,16]
const isFrog=m=>frogs.includes(m)||m===17||m===18
let lastFrog=0,lastOther=1,arrivals=0
function bike([m]){
 return `<svg class="bike" viewBox="0 0 100 100" aria-label="${models[m][0]}"><image href="fleet/${m}.webp" width="100" height="100"/></svg>`
}
function choose(i){
 if(isFrog(i))lastFrog=i
 else lastOther=i
 car=[i,0]
 ping()
 garage()
}
function showroom(){
 const m=car[0],frog=isFrog(m)
 const family=[...frogs,...(book().away?[17]:[]),...(book().dawn?[18]:[])]
 const group=frog?family:[1,2,3,4]
 return `<div class="showroom"><div class="preview"><h2>${models[m][0]}</h2><small>${models[m][1]}</small>${bike(car)}</div>
 <div class="catalog"><div class="families">
 <button aria-pressed="${frog}" onclick="choose(lastFrog)">奶蛙系列 · ${family.length}</button>
 <button aria-pressed="${!frog}" onclick="choose(lastOther)">其他车型 · 4</button></div>
 <div class="models ${frog?'frogs':'others'}">${group.map(i=>`<button aria-pressed="${i===m}" onclick="choose(${i})">${bike([i,0])}${models[i][0]}</button>`).join('')}</div>
 </div></div>`
}
