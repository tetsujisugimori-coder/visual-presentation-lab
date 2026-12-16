const assert=require('node:assert/strict');
const {test}=require('node:test');
const {core,source,open}=require('../host.cjs');
const s={targetId:'sample',generation:1,processId:'p1'};
const ev=(seq,type,payload={},x={})=>({...s,seq,eventId:'event-'+seq,type,payload,...x});
const warning=(seq,id,level)=>ev(seq,'warning',{id,level,text:id});
test('saturation preserves urgent reserve, then explicitly stops and keeps queue',()=>{
 const r=core.createRuntime(s);
 for(let i=0;i<128;i++)assert.equal(r.apply(warning(i,'n'+i,'info')).ok,true);
 assert.equal(r.apply(warning(128,'extra','info')).reason,'reserve-protected');
 for(let i=0;i<16;i++)assert.equal(r.apply(warning(1000+i,'c'+i,'critical')).ok,true);
 assert.equal(r.snapshot().activeWarning.id,'c0');assert.equal(r.snapshot().warnings.length,144);
 assert.equal(r.apply(warning(3000,'overflow','critical')).reason,'critical-capacity');
 assert.equal(r.snapshot().integrityFault,'critical-capacity');assert.equal(r.snapshot().warnings.length,144);
 assert.equal(r.apply(ev(3001,'start')).reason,'integrity-fault');
 while(r.snapshot().activeWarning)assert.equal(r.dismiss(r.snapshot().activeWarning.id,s).ok,true);
 assert.equal(r.reset({...s,generation:2}).reason,'integrity-fault');
});
test('result, rendering and returned copies cannot erase warnings',()=>{
 const r=core.createRuntime(s);r.apply(ev(2,'start'));r.apply(warning(1,'warn','critical'));
 r.apply(ev(3,'result',{value:41,unit:'mm',source:'fixture'}));const q=r.snapshot();q.warnings[0].text='changed';q.result.value=0;q.activeWarning.id='changed';
 assert.equal(r.snapshot().warnings[0].text,'warn');assert.equal(r.snapshot().result.value,41);assert.equal(r.snapshot().activeWarning.id,'warn');
 assert.equal(r.dismiss('warn',{...s,processId:'other'}).reason,'stale-scope');assert.equal(r.dismiss('warn',s).ok,true);assert.equal(r.history().at(-1).kind,'warning-dismiss');
});
test('read-only API success, stale scope, target, duplicate and disconnected',async()=>{
 const server=open();
 await new Promise((ok,err)=>server.once('error',err).listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+'/v1/fixed-math', {workId,targetId,generation}=source.source;
 const qs=new URLSearchParams({workId,targetId,generation});
 try {
  const valid=await fetch(url+'?'+qs);assert.equal(valid.status,200);assert.ok((await valid.json()).B.y>200);
  for(const k of ['targetId','generation']){const bad=new URLSearchParams(qs);bad.set(k,'other');assert.equal((await fetch(url+'?'+bad)).status,422);}
  assert.equal((await fetch(url+'?'+qs+'&x=380&x=380')).status,400);
  assert.equal((await fetch(url+'?'+qs,{method:'POST'})).status,405);
 }finally{await new Promise(ok=>server.close(ok))}
 await assert.rejects(fetch(url+'?'+qs));
});
