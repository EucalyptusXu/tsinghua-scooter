'use strict'
const $=s=>document.querySelector(s), statusLine=$('output')
const keys=['tsinghua.market.v24','campus.racer','campus.audio','campus.mute']
const encoder=new TextEncoder()
const read=()=>keys.map(k=>localStorage.getItem(k))
const apply=values=>keys.forEach((k,i)=>values[i]===null?localStorage.removeItem(k):localStorage.setItem(k,values[i]))
async function derive(password,salt){
 const raw=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
function validate(values){
 if(!Array.isArray(values)||values.length!==keys.length||!values.every(v=>v===null||typeof v==='string')||!values.some(Boolean))throw Error()
 const [wallet,key,audio]=values
 if(key!==null&&!/^[a-f0-9]{64}$/.test(key))throw Error()
 if(audio!==null)JSON.parse(audio)
 if(wallet!==null){
   const w=JSON.parse(wallet)
   if(!Number.isSafeInteger(w.balance)||!Array.isArray(w.stock)||w.stock.length!==4||
      !w.stock.every(Number.isSafeInteger)||!w.first||!w.best)throw Error()
 }
}
async function transfer(save){
 const password=$('#pass').value
 if(password.length<10)return '请输入至少 10 个字符的搬家密码。'
 if(Object.keys(localStorage).some(k=>k.startsWith('campus.fullRun.')))return '有成绩待提交，请先回游戏打开风云榜完成同步。'
 const current=read()
 if(save){
   if(!current.some(Boolean))return '未找到存档，请用原来玩游戏的浏览器打开旧站。'
   validate(current)
   const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
   const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(password,salt),encoder.encode(JSON.stringify(current)))
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob(['SC01',salt,iv,encrypted],{type:'application/octet-stream'}))
   link.download='清华园-'+Date.now()+'.scooter'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   return '请保存下载的文件和密码。原存档仍留在此浏览器。'
 }
 const file=$('#file').files[0]
 if(!file||file.size>1048576)return '请选择本人导出的存档。'
 const b=new Uint8Array(await file.arrayBuffer())
 if(new TextDecoder().decode(b.slice(0,4))!=='SC01')throw Error()
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(20,32)},await derive(password,b.slice(4,20)),b.slice(32))
 const values=JSON.parse(new TextDecoder().decode(plain))
 validate(values)
 if(current.some(Boolean)&&!confirm('会覆盖此站的身份、积分和进度。建议先取消并备份当前存档。确定覆盖？'))return '已取消恢复。'
 try{apply(values)}catch(e){apply(current);throw e}
 return '已恢复，请返回游戏。排行榜历史由站长另行迁移。'
}
for(const button of document.querySelectorAll('button'))button.onclick=async()=>{
 const toggle=value=>document.querySelectorAll('button').forEach(b=>b.disabled=value)
 toggle(true)
 try{statusLine.textContent=await transfer(button.id==='save')}
 catch{statusLine.textContent='操作失败，请检查密码、存档文件及浏览器存储权限。'}
 finally{toggle(false)}
}
