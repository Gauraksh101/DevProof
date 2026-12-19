const http=require('node:http'),fs=require('node:fs')
const files={'/':'index.html','/core.mjs':'core.mjs','/app.mjs':'app.mjs'}
http.createServer((req,res)=>{
  if(!Object.hasOwn(files,req.url)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',req.url==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8')
  res.end(fs.readFileSync(files[req.url]))
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
