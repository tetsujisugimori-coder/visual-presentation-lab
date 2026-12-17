const http=require('node:http'),a=require('node:assert/strict'),s=require('./math-adapter.js');
(async()=>{
 const h=http.createServer((q,r)=>{if(q.method!=='GET')return r.writeHead(405).end();if(!['/0','/5'].includes(q.url))return r.writeHead(404).end();
  r.setHeader('content-type','application/json');const t=Number(q.url.slice(1));r.end(JSON.stringify(s.packet(t,t===0?1:2)));});
 await new Promise(r=>h.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+h.address().port;
 const receive=s.receiver();
 try{for(const t of [0,5]){const f=await fetch(root+'/'+t);a.equal(receive(await f.json()).accepted,true);console.log('PASS fixed payload',t);}
 a.equal((await fetch(root+'/0',{method:'POST'})).status,405);console.log('PASS read-only');
 a.equal((await fetch(root+'/unknown')).status,404);console.log('PASS unknown');
 }finally{await new Promise(r=>h.close(r));}
 await a.rejects(()=>fetch(root+'/0'));a.equal(receive(null).accepted,false);console.log('PASS loopback disconnect / no false receipt');
})().catch(x=>{console.error(x);process.exitCode=1;});
