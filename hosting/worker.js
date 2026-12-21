// Reserved QA identity on the original production site only.
const production=rankingService(weeklyRace,2),standard=rankingService(weeklyRace)
export default {
 async fetch(request,env){
   const path=new URL(request.url).pathname
   const {api,check}=new URL(request.url).hostname==="tsinghua-scooter.xumingxing1999.chatgpt.site"?production:standard
   if(path==='/api/rank'){
     const headers={'Cache-Control':'no-store'}
     try{
       check(request.method==='POST'&&request.headers.get('content-type')==='application/json')
       check(Number(request.headers.get('content-length'))<60000)
       let body=''
       const decoder=new TextDecoder()
       for await(const chunk of request.body){
         body+=decoder.decode(chunk,{stream:true})
         check(body.length<20000)
       }
       return Response.json(await api(JSON.parse(body),env.DB),{headers})
     }catch(e){
       return Response.json({error:/^[一-鿿]/.test(e.message)?e.message:'请求失败，请重试'},{status:400,headers})
     }
   }
   const key=path==='/'?'/index.html':path
   if(!Object.hasOwn(files,key))return new Response('Not found',{status:404})
   const [type,data]=files[key]
   return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers:{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}})
 }
}
