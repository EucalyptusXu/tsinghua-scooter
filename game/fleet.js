const models=[
 ['捧肚奶蛙','奶油白 · 双手捧肚'],
 ['粉兔车','长耳粉兔 · 草莓贴纸'],
 ['普通白车','白色细车架 · 黑色网筐'],
 ['普通黑车','方形大灯 · 黑色尾箱'],
 ['运动电摩','蓝白车身 · 闪电纹'],
 ['青瓷复古车','鼠尾草绿 · 圆灯'],
 ['红色载物车','红色大尾箱'],
 ['银灰通勤车','黑色挡风被'],
 ['晴空蓝小电驴','浅蓝车身 · 银色网筐'], 
 ['托腮奶蛙','天空蓝 · 歪头托腮'],
 ['思考奶蛙','薄荷绿 · 单手托下巴'],
 ['鼠鼠奶蛙','蜜橘色 · 圆耳握拳'],
 ['侦探奶蛙','深海蓝 · 礼帽和围巾'],
 ['秋叶奶蛙','焦糖棕 · 坐在落叶里'],
 ['无能为力蛙','香芋紫 · 扶额红胸牌'],
 ['圣诞奶蛙','莓果红 · 圣诞帽和围巾'],
 ['害羞奶蛙','樱花粉 · 脸红冒爱心'],
 ['生气奶蛙','奇遇限定 · 红焰围巾'],['晚安奶蛙','奇遇限定 · 星空睡帽']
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
 const hint='我的车不参与配对。点两辆同款车，最多拐两次。'
 return `<div class="showroom"><div class="preview"><h2>${models[m][0]}</h2><small>${models[m][1]}</small>${bike(car)}<div class="plate">尾号 ${plate}</div></div>
 <div class="catalog"><div class="families">
 <button aria-pressed="${frog}" onclick="choose(lastFrog)">奶蛙系列 · ${family.length}</button>
 <button aria-pressed="${!frog}" onclick="choose(lastOther)">其他车型 · 4</button></div>
 <div class="models ${frog?'frogs':'others'}">${group.map(i=>`<button aria-pressed="${i===m}" onclick="choose(${i})">${bike([i,0])}${models[i][0]}</button>`).join('')}</div>
 <small>${hint}</small></div></div>`
}
