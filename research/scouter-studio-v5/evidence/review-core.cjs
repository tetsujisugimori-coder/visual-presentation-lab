const assert=require('node:assert/strict'), C=require(process.argv[2]); const rows=[];
function tc(name,fn){try{fn();rows.push({name,pass:true})}catch(e){rows.push({name,pass:false,error:e.message})}}
const base={viewport:{w:600,h:400},panel:{w:240,h:160},target:{x:270,y:140,w:110,h:90},avoid:[],manual:{x:100,y:90}};
function nonoverlap(a,b){return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))}
for(const v of [{w:320,h:568},{w:568,h:320},{w:1280,h:800}])for(const mode of ['fixed','free','follow','dock','avoid','hybrid'])
tc(mode+' bounds '+v.w+'x'+v.h,()=>{const p=C.layout({...base,mode,viewport:v,hybrid:'follow',manual:{x:1e4,y:-99}});assert(p.w>0&&p.h>0);assert(p.x>=0&&p.y>=0&&p.x+p.w<=v.w+.5&&p.y+p.h<=v.h+.5,JSON.stringify(p));});
tc('free respects safe manual x/y',()=>{let p=C.layout({...base,mode:'free'});assert.equal(p.x,100);assert.equal(p.y,90)});
tc('hybrid uses requested follow policy',()=>{let a=C.layout({...base,mode:'follow'}), b=C.layout({...base,mode:'hybrid',hybrid:'follow'});assert.deepEqual([a.x,a.y],[b.x,b.y])});
tc('missing target fallback remains bounded',()=>{let a=C.layout({...base,mode:'follow',target:null});assert(a.x>=0&&a.y>=0&&a.x+a.w<=600&&a.y+a.h<=400)});
tc('avoid finds unobstructed area',()=>{const r={x:330,y:0,w:270,h:400}; const p=C.layout({...base,mode:'avoid',target:null,avoid:[r]});assert.equal(nonoverlap(p,r),0,JSON.stringify(p))});
tc('follow moves with target',()=>{let a=C.layout({...base,mode:'follow',target:{x:30,y:50,w:80,h:75}}), b=C.layout({...base,mode:'follow',target:{x:210,y:110,w:80,h:75}});assert(a.x!==b.x||a.y!==b.y)});
tc('nonfinite coordinates cannot escape layout',()=>{let a=C.layout({...base,mode:'free',manual:{x:NaN,y:Infinity}});assert(Number.isFinite(a.x)&&Number.isFinite(a.y)&&a.x>=0&&a.y>=0)});

const sc={targetId:'A',generation:2,processId:'P'}, ev=(seq,type,payload={},override={})=>({...sc,seq,type,payload,eventId:'a'+seq,...override});
function ok(r,e){assert.equal(r.apply(e).ok,true)}
function no(r,e){assert.equal(r.apply(e).ok,false)}
const warning=(id,level='warning')=>({id,level,text:id});
const evidence={value:0,unit:'mm',source:'fixture'};
tc('same-priority queue, high interrupt and ordered resume',()=>{const r=C.createRuntime(sc);ok(r,ev(1,'warning',warning('w1')));ok(r,ev(2,'warning',warning('w2')));ok(r,ev(3,'warning',warning('w3','critical')));assert.equal(r.snapshot().activeWarning.id,'w3');r.dismiss('w3');assert.equal(r.snapshot().activeWarning.id,'w1');r.dismiss('w1');assert.equal(r.snapshot().activeWarning.id,'w2')});
tc('dismissed ID replay blocked and warning text intact',()=>{const r=C.createRuntime(sc);ok(r,ev(1,'warning',warning('w1')));r.dismiss('w1');no(r,ev(2,'warning',warning('w1')));assert.equal(r.snapshot().warnings.length,0)});
tc('wrong scope and wrong target make no changes',()=>{const r=C.createRuntime(sc);ok(r,ev(1,'start'));const before=r.snapshot();for(const t of [{targetId:'B'},{generation:1},{processId:'Q'}])no(r,ev(2,'result',evidence,t));assert.deepEqual(r.snapshot(),before)});
tc('incomplete result rejected; no false completion',()=>{const r=C.createRuntime(sc);no(r,ev(0,'result',evidence));ok(r,ev(1,'start'));no(r,ev(2,'result',{...evidence,source:''}));assert.equal(r.snapshot().state,'running');ok(r,ev(2,'result',evidence));assert.equal(r.snapshot().result.value,0)});
tc('warning queue survives valid result and host instances isolate',()=>{const r=C.createRuntime(sc), other=C.createRuntime(sc);ok(r,ev(0,'start'));ok(r,ev(1,'warning',warning('w1')));ok(r,ev(2,'result',evidence));assert.equal(r.snapshot().activeWarning.id,'w1');assert.equal(other.snapshot().result,null);assert.equal(other.snapshot().warnings.length,0)});
tc('duplicate event IDs and stale sequence rejected',()=>{const r=C.createRuntime(sc);ok(r,ev(3,'start'));no(r,ev(4,'progress',{}, {eventId:'a3'}));no(r,ev(2,'result',evidence));ok(r,ev(4,'progress'))});
tc('cancel cannot be replaced by late result',()=>{const r=C.createRuntime(sc);ok(r,ev(1,'start'));ok(r,ev(2,'cancel'));no(r,ev(3,'result',evidence));assert.equal(r.snapshot().result,null)});
tc('unknown fields settings reject; fixed good remains',()=>{const good={mode:'hybrid',hybrid:'avoid',locked:true,x:1,y:2};const packet=C.encodeSettings(good);assert.throws(()=>C.decodeSettings(JSON.stringify({...good,version:1,extra:2})));assert.deepEqual(C.decodeSettings(packet),{version:1,...good})});
tc('snapshot mutable view does not affect source',()=>{const r=C.createRuntime(sc);ok(r,ev(1,'start'));ok(r,ev(2,'result',evidence));const s=r.snapshot();s.result.value=90;assert.equal(r.snapshot().result.value,0)});
tc('duplicate rectangular blockers not double counted',()=>{const r={x:400,y:10,w:90,h:55};const a=C.layout({...base,mode:'fixed',target:null,avoid:[r]}), b=C.layout({...base,mode:'fixed',target:null,avoid:[r,r]});assert.equal(a.occlusion,b.occlusion)});
tc('delayed critical distinct ID preempts and notice survives',()=>{const r=C.createRuntime(sc);ok(r,ev(9,'warning',warning('n','notice')));ok(r,ev(6,'warning',warning('urgent','critical')));assert.equal(r.snapshot().activeWarning.id,'urgent');r.dismiss('urgent');assert.equal(r.snapshot().activeWarning.id,'n')}); console.log(JSON.stringify({version:C.version,node:process.version,rows},null,2));

