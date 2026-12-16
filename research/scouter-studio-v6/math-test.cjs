'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const mod=require('./math-data.js');
const {workId,targetId,generation}=mod.source, req={workId,targetId,generation};
test('fixed source A/B at exact central coordinate',()=>{const r=mod.read(req);assert.equal(r.ok,true);assert.equal(r.A.a,389);assert.equal(r.B.a,271);assert.ok(Math.abs(r.A.y-179.91392743886087)<1e-10);assert.ok(Math.abs(r.B.y-222.00638260006576)<1e-10);assert.ok(Math.abs(r.deltaY-42.09245516120489)<1e-10);});
test('both ends anchored across model times',()=>{for(const x of [126,634])for(const t of [0,2.5,5,7.5,9.999]){const r=mod.read({...req,aTime:t,x});assert.equal(r.A.y,94);assert.equal(r.B.y,94);}});
test('refuse bad inputs without mutation',()=>{for(const [r,e] of [[null,'INVALID_REQUEST'],[[], 'INVALID_REQUEST'],[{...req,targetId:'other'},'WRONG_TARGET'],[{...req,generation:'old'},'WRONG_GENERATION'],[{...req,aTime:NaN},'OUT_OF_RANGE'],[{...req,bTime:10},'OUT_OF_RANGE'],[{...req,x:125},'OUT_OF_RANGE'],[{...req,x:'380'},'OUT_OF_RANGE']]) assert.equal(mod.read(r).reason,e);assert.equal(mod.read(req).ok,true);});
test('objects are immutable, no write API',()=>{const r=mod.read(req);assert.throws(()=>{r.A.y=0},TypeError);assert.throws(()=>{r.source.generation='old'},TypeError);assert.deepEqual(Object.keys(mod),['source','read']);});
test('browser global loads in isolated JS realm',()=>{const vm=require('node:vm');const c=vm.createContext({});vm.runInContext(require('node:fs').readFileSync(require.resolve('./math-data.js'),'utf8'),c);assert.equal(c.ScouterMathV6.read(req).A.y,mod.read(req).A.y);});

