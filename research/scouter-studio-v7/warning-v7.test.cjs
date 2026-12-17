const {test}=require('node:test'),a=require('node:assert/strict'),{create,restore}=require('./warning-v7.cjs');
const scope={target:'T',process:'P',generation:7};
const fixtures=(limits)=>{let w=create(scope,limits),n=0;return [w,(action,warningId,role,more={})=>w.apply({...scope,seq:w.view().next,id:'e'+(++n),action,warningId,role,evidence:'fixture',...more})]};
function resolve(f,id){for(const [x,r] of [['ack','observer'],['work','operator'],['propose','operator'],['verify','verifier']])a.equal(f(x,id,r).ok,true);}
test('critical interrupt and FIFO recovery, history preserved',()=>{const [w,f]=fixtures();for(const [id,severity] of [['a','normal'],['b','normal'],['c','critical'],['d','critical']])a.equal(f('raise',id,'source',{severity}).ok,true);a.equal(w.view().top.warningId,'c');resolve(f,'d');a.equal(f('clear','d','supervisor').reason,'not-top');resolve(f,'c');a.equal(w.view().top.state,'verified');f('clear','c','supervisor');a.equal(w.view().top.warningId,'d');f('clear','d','supervisor');a.deepEqual(w.view().active.map(x=>x.warningId),['a','b']);a.equal(w.view().history.length,2);});
test('ack before resolution fails release and role enforced',()=>{const [w,f]=fixtures();f('raise','a','source',{severity:'critical'});a.equal(f('ack','a','supervisor').ok,false);f('ack','a','observer');a.equal(f('clear','a','supervisor').ok,false);a.equal(w.view().top.state,'acknowledged');});
test('duplicate, late, wrong process, generation and target rejected',()=>{const [w,f]=fixtures();f('raise','a','source',{severity:'normal'});const base={...scope,seq:2,id:'z',role:'observer',evidence:'x',warningId:'a',action:'ack'};for(const o of [{id:'e1'},{seq:1},{process:'wrong'},{generation:6},{target:'wrong'}])a.equal(w.apply({...base,...o}).ok,false);a.equal(w.view().top.state,'unacknowledged');});
test('normal saturation retains a reserved critical slot',()=>{const [w,f]=fixtures({normal:1,critical:1});f('raise','a','source',{severity:'normal'});a.equal(f('raise','b','source',{severity:'normal'}).reason,'normal-capacity');a.equal(f('raise','c','source',{severity:'critical'}).ok,true);a.equal(w.view().top.warningId,'c');});
test('critical saturation sticky and restored',()=>{const [w,f]=fixtures({critical:1});f('raise','a','source',{severity:'critical'});a.equal(f('raise','b','source',{severity:'critical'}).reason,'critical-capacity');a.equal(f('ack','a','observer').ok,false);a.deepEqual(restore(scope,w.dump()).view(),w.view());});
test('persistence replays accepted journal without erasing acknowledged warning',()=>{const [w,f]=fixtures();f('raise','a','source',{severity:'critical'});f('ack','a','observer');a.deepEqual(restore(scope,w.dump()).view(),w.view());});
test('bad input, foreign scope, missing or altered snapshot fail closed',()=>{const [w,f]=fixtures();f('raise','a','source',{severity:'critical'});for(const s of [null,'{',w.dump().replace('critical','normal'),w.dump().slice(0,-3)])a.equal(restore(scope,s).view().stop,'persistence-uncertain');a.equal(restore({...scope,generation:8},w.dump()).view().stop,'persistence-uncertain');});
test('fresh process actually reconstructs state',()=>{const [w,f]=fixtures();f('raise','a','source',{severity:'critical'});const {stdout,status}=require('node:child_process').spawnSync(process.execPath,['-e','process.stdout.write(JSON.stringify(require("./warning-v7.cjs").restore(JSON.parse(process.argv[1]),process.argv[2]).view()))',JSON.stringify(scope),w.dump()],{encoding:'utf8',cwd:__dirname});a.equal(status,0);a.deepEqual(JSON.parse(stdout),w.view());});
test('journal exhaustion cannot silently resume',()=>{const [w,f]=fixtures({journal:1});f('raise','a','source',{severity:'normal'});a.equal(f('ack','a','observer').reason,'journal-capacity');a.equal(restore(scope,w.dump()).view().stop,'journal-capacity');});

test('a full journal with maximum-length escaped fields can be restored', () => {
  const fill = '\u0000'.repeat(200);
  const scope = { target: fill, process: fill, generation: 7 };
  const w = create(scope);
  const steps = [['raise', 'source'], ['ack', 'observer'], ['work', 'operator'], ['propose', 'operator']];
  for (let warning = 0; warning < 128; warning++) {
    for (const [action, role] of steps) {
      const seq = w.view().next;
      const id = String(seq).padStart(200, '\u0000');
      const warningId = String(warning).padStart(200, '\u0000');
      const result = w.apply({ ...scope, seq, id, warningId, action, role, evidence: fill, severity: 'normal' });
      a.equal(result.ok, true, result.reason);
    }
  }
  a.equal(w.view().next, 513);
  a.deepEqual(restore(scope, w.dump()).view(), w.view());
});

test('an object that coerces to a known action cannot enter the journal', () => {
  const [w, emit] = fixtures();
  emit('raise', 'a', 'source', { severity: 'critical' });
  const before = w.dump();
  const result = emit({ toString: () => 'ack' }, 'a', 'observer');
  a.equal(result.reason, 'event-shape');
  a.equal(w.dump(), before);
});
