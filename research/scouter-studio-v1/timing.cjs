/* Local engine-only measurement. Not model latency, rendering, or production cost. */
require('./scouter-engine.js');
const E=globalThis.ScouterEngine, s=E.createSession();
const src=E.samples.math[0];
const report={method:'performance.now; 20 independent batches of 500 operations, midpoint median of nearest-rank and p95 time per operation; same in-memory math fixture; rotated mode order',clock:process.version,date:new Date().toISOString(),unit:'microseconds / operation',rounds:{}};
const modes=['nonAI','ai','hybrid','manual'];
const one=m=>{s.capture(src);return s.accept(s.resolve(s.request(m,'教材注記')))};
modes.forEach(m=>{for(let i=0;i<500;i++)one(m);report.rounds[m]=[];});
for(let round=0;round<20;round++)for(let j=0;j<4;j++){const m=modes[(round+j)%4], a=performance.now();for(let i=0;i<500;i++)one(m);report.rounds[m].push((performance.now()-a)*2);}
report.summary=Object.fromEntries(modes.map(m=>{const a=[...report.rounds[m]].sort((x,y)=>x-y);return[m,{median:(a[9]+a[10])/2,p95:a[18]}];}));console.log(JSON.stringify(report,null,2));
