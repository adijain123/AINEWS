import app from './dist/server/index.js'
import http from 'node:http'
http.createServer(async(q,s)=>{
try{
let r=await app.fetch(new Request('http://localhost:8787'+q.url))
s.writeHead(r.status,Object.fromEntries(r.headers))
s.end(Buffer.from(await r.arrayBuffer()))
}catch{s.writeHead(500);s.end()}
}).listen(8787,'127.0.0.1',()=>console.log('http://127.0.0.1:8787'))
