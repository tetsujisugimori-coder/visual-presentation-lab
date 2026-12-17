'use strict';
// Independent headless use; no window or DOM simulated.
const {create,adapters}=require('./engine.js');
const clock=()=>0;
for(const specimen of [
 {id:'math-example',domain:'math',units:'dimensionless',coordinateSystem:'cartesian-xy',payload:()=>adapters.math({a:2,b:1,c:0,x:1})},
 {id:'code-example',domain:'code',units:'source line and column',coordinateSystem:'one-based source',payload:()=>adapters.code('const amount = 2;\nfunction grow(x) { return x + amount; }\ngrow(amount);')}
]){
 const e=create({clock});
 const t=e.select({id:specimen.id,domain:specimen.domain,version:'0.2',generation:1,units:specimen.units,coordinateSystem:specimen.coordinateSystem});
 const r=e.request('deterministic');
 const x=e.deliver(r,{target:t,id:'result-'+t.id,provenance:'computed',evidence:'isolated reproducible example',acquiredAt:clock(),data:specimen.payload(),error:null});
 if(!x.ok)throw Error(x.reason);
 console.log(JSON.stringify({id:t.id,stage:x.status,outputs:Object.keys(x.data)}));
}
