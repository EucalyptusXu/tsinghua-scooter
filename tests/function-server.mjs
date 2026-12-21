import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,sep} from 'node:path'
import rank from '../netlify/functions/rank.mjs'
const root=resolve('game')
createServer(async(req,res)=>{
 try{
   if(req.url==='/api/rank'){
     let body=''
     for await(const part of req.setEncoding('utf8'))body+=part
     const response=await rank(new Request('http://localhost/api/rank',{method:req.method,headers:req.headers,body}))
     res.writeHead(response.status,Object.fromEntries(response.headers))
     return res.end(await response.text())
   }
   const path=new URL(req.url,'http://localhost').pathname
   const file=resolve(root,'.'+(path==='/'?'/index.html':path))
   if(!file.startsWith(root+sep))throw Error()
   const bytes=await readFile(file)
   res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html'})[file.split('.').pop()]||'application/octet-stream')
   res.end(bytes)
 }catch{res.writeHead(404).end()}
}).listen(Number(process.env.PORT),'127.0.0.1')
