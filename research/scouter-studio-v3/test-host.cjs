const assert=require('node:assert/strict');
const E=require(process.argv[2]);
let now=10000;const e=E.create({clock:()=>now});
const info={id:'width',version:'V3',generation:1,domain:'math',units:'mm',coordinateSystem:'sample'};
const data={id:'accepted',target:info,provenance:'computed',evidence:'same evaluated samples',acquiredAt:now,data:{y:3}};
let cases=0;function ok(name,test){test();console.log('PASS',name);cases++}
e.select(info);
const a=e.request('deterministic'),b=e.request('deterministic');
ok('Node host accepts current request',()=>assert.equal(e.deliver(b,data).status,'complete'));
ok('Node host rejects older same-epoch request',()=>assert.equal(e.deliver(a,{...data,id:'late'}).ok,false));
ok('math single function produces result and plotted point',()=>{let d=E.adapters.math({a:1,b:1,x:1});assert.equal(d.y,2);assert.deepEqual(d.points[75],[1,2]);assert.equal(d.slope,3)});
ok('non-executable code limits grammar',()=>assert.equal(E.adapters.code('fetch("x")').warnings.length,1));
ok('3D plane only shows intersected box and dimensions',()=>assert.deepEqual(E.adapters.space([{id:'pillar',origin:[0,0,0],size:[3,4,5]}],3).section[0].size,[3,4]));
console.log(cases+' assertions; Node '+process.version);
