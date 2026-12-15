const {strict:a}=require('node:assert');
const V=require('./engine.js');
const t={id:'a',version:'x',generation:3,domain:'math',units:'mm',coordinateSystem:'xy'};
let time=300; const e=V.create({clock:()=>time,maxAgeMs:5});
const r=()=>e.request('deterministic');const d=(id='x',extra={})=>({id,provenance:'computed',evidence:'fixture',data:{value:11},target:t,acquiredAt:time,...extra});
const cases=[['late same generation',()=>{e.select(t);const old=r(),fresh=r();a.equal(e.deliver(fresh,d()).ok,true);a.equal(e.deliver(old,d('y')).ok,false);a.equal(e.state().last.resultId,'x')}],['lookalike clone is not authority',()=>{e.select(t);a.equal(e.deliver({...r()},d()).ok,false)}],['wrong unit refused',()=>{e.select(t);a.equal(e.deliver(r(),d('y',{target:{...t,units:'cm'}})).ok,false)}],['cancelled cannot complete',()=>{e.select(t);const q=r();e.cancel(q);a.equal(e.deliver(q,d()).ok,false)}],['expiry',()=>{e.select(t);const q=r();time+=6;a.equal(e.deliver(q,d()).ok,false)}],['quadratic independent oracle',()=>{const x=V.sampleMath({a:2,b:-8,c:9,min:0,max:3,x:3});a.deepEqual([x.y,x.slope,x.range.min,x.range.max],[3,4,[2,1],[0,9]])}]];
const out=cases.map(([k,f])=>{try{f();return [k,'PASS']}catch(e){return[k,'FAIL',String(e)]}});console.log(JSON.stringify(out,null,2));if(out.some(x=>x[1]==='FAIL'))process.exitCode=1;
