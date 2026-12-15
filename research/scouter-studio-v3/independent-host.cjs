const test=require('node:test'),assert=require('node:assert/strict'),{create,adapters}=require('./v2/engine.js');
const t={id:'target',version:'local',generation:6,domain:'math',units:'mm',coordinateSystem:'xy'};
function setup(){let n=5;const e=create({clock:()=>n,maxAgeMs:5});e.select(t);const r=e.request('deterministic');return {e,r,now:m=>n=m,d:{id:'res',target:t,provenance:'computed',evidence:'proof',acquiredAt:n,data:{x:4}}}}
test('Cloned request cannot acquire acceptance',()=>{const {e,r,d}=setup();assert.equal(e.deliver({...r},d).ok,false);assert.equal(e.deliver(r,d).status,'complete')});
test('Specific units and coordinate system required',()=>{const {e,r,d}=setup();for(const patch of [{units:'m'},{coordinateSystem:'XYZ'}]) assert.equal(e.deliver(r,{...d,target:{...t,...patch}}).ok,false)});
test('Same ID newer generation rejects old token',()=>{const {e,r,d}=setup();e.select({...t,generation:7});assert.equal(e.deliver(r,d).ok,false);assert.equal(e.state().last,null)});
test('Expiration does not produce current result',()=>{const {e,r,d,now}=setup();now(11);assert.equal(e.deliver(r,d).ok,false);assert.equal(e.state().last,null)});
test('Viewport-independent quadrant math data numerical oracle',()=>{const a=adapters.math({a:-2,b:2,c:2,x:1});assert.equal(a.y,2);assert.equal(a.slope,-2);assert.deepEqual(a.range.max,[.5,2.5])});
test('Axis-aligned exact face contact differs from overlap',()=>{const a=adapters.space([{id:'a',origin:[1,2,3],size:[1,1,1]},{id:'b',origin:[2,2,3],size:[1,1,1]}],3.5);assert.equal(a.links[0].type,'contact');assert.deepEqual(a.links[0].extent,[0,1,1]);assert.equal(a.section.length,2)});
