const a=require("node:assert/strict"),s=require("./math-adapter.js");
const receive=s.receiver();
const p=s.packet(0,1);
const controls=[[null,"unavailable"],[{...p,targetId:"wrong"},"scope"],[{...p,generation:"old"},"scope"],[{...p,formulaId:"other"},"scope"],[{...p,time:5},"time"],[{...p,value:0},"value"],[{...p,sequence:2},"duplicate-or-sequence"],[{...p,unit:"meters"},"scope"]];
let n=0;
for(const [x,r] of controls){a.deepEqual(receive(x),{accepted:false,reason:r});console.log(++n,r);}
const b=receive(p);a.equal(b.accepted,true);a.ok(b.observation.receivedAt);console.log(++n,"A source");
a.equal(receive(p).accepted,false);console.log(++n,"duplicate");
const c=receive(s.packet(5,2));a.equal(c.accepted,true);a.ok(Math.abs(c.observation.value-b.observation.value-42.09245516120489)<1e-9);console.log(++n,"B delta");
console.log(n+"/"+n);
