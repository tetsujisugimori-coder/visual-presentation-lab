from pathlib import Path
p=Path(__file__).parent
s=(p/'baseline/core.js').read_text()
def subst(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new)
subst(" if(locked&&shape(previous))r=place(previous.x,previous.y);\n else if(eff==='free')"," if(eff==='dock')r=dock;\n else if(eff==='follow'&&!valid){r=dock;fallback='target-unavailable';}\n else if(locked&&previous?.docked&&['follow','avoid'].includes(eff)){r=dock;fallback='locked-dock';}\n else if(locked&&shape(previous)&&(!['follow','avoid'].includes(eff)||grade(place(previous.x,previous.y))===0))r=place(previous.x,previous.y);\n else if(eff==='free')")
subst(" else if(eff==='dock')r=dock;\n else if(eff==='follow'||eff==='avoid'){"," else if(eff==='follow'||eff==='avoid'){")
subst("return {...r,mode:","return {...r,docked:eff==='dock'||fallback!==null,mode:")
a=s.index(' let meta,seq'); b=s.index(' function copy',a)
s=s[:a]+''' let meta,seq,wseq,state,result,partial,warnings,seen,usedWarnings;
 const audit=[]; let integrityFault=null;
 const refuse=reason=>({ok:false,reason});
 const exhausted=reason=>{integrityFault ??= reason;return refuse(reason);};
 const validScope=s=>s&&ident(s.targetId)&&Number.isSafeInteger(s.generation)&&s.generation>=0&&ident(s.processId);
 const same=s=>s&&Object.keys(meta).every(k=>s[k]===meta[k]);
 function record(kind,details={}){audit.push({order:audit.length+1,...meta,kind,...details});}
 function init(s){meta={targetId:s.targetId,generation:s.generation,processId:s.processId};seq=wseq=-1;state='idle';result=null;partial=null;warnings=new Map();seen=new Set();usedWarnings=new Set();record('scope-open');}
 if(!validScope(scope))throw new TypeError('invalid scope');
 init(scope);
 function ranked(){return [...warnings.values()].sort((a,b)=>levels.indexOf(b.level)-levels.indexOf(a.level)||a.seq-b.seq);}
 function reset(s){
  if(!validScope(s))return refuse('invalid-scope');
  if(integrityFault)return refuse('integrity-fault');
  if(warnings.size)return refuse('warning-pending');
  if(s.generation<=meta.generation)return refuse('generation-not-increasing');
  if(audit.length>=8000)return refuse('audit-capacity');
  init(s);return {ok:true};
 }
 function dismiss(id,expected){
  if(!same(expected))return refuse('stale-scope');
  const top=ranked()[0];
  if(!top||top.id!==id)return refuse('not-active-warning');
  warnings.delete(id);record('warning-dismiss',{warningId:id,level:top.level,eventId:top.eventId});
  return {ok:true};
 }
 function snapshot(){const q=ranked().map(x=>({...x}));return {...meta,seq,state,integrityFault,result:copy(result),partial:copy(partial),warnings:q,activeWarning:q[0]||null};}
 function history(){return audit.map(x=>({...x}));}
'''+s[b:]
subst("  if(seen.size>=4096)return refuse('capacity');","  if(integrityFault)return refuse('integrity-fault');")
subst("   if(usedWarnings.has(p.id))return refuse('duplicate-warning');if(warnings.size>=128)return refuse('capacity');","   if(usedWarnings.has(p.id))return refuse('duplicate-warning');\n   const critical=p.level==='critical';\n   if(critical&&(warnings.size>=144||seen.size>=4112||audit.length>=8016))return exhausted('critical-capacity');\n   if(!critical&&(warnings.size>=128||seen.size>=4096||audit.length>=8000))return refuse('reserve-protected');")
subst("   if(!['start','progress'","   if(seen.size>=4096)return refuse('reserve-protected');\n   if(!['start','progress'")
subst("warnings.set(p.id,{id:p.id,level:p.level,text:p.text,seq:++wseq});usedWarnings.add(p.id);","warnings.set(p.id,{id:p.id,level:p.level,text:p.text,eventId:e.eventId,sourceSeq:e.seq,seq:++wseq});usedWarnings.add(p.id);record('warning-received',{warningId:p.id,level:p.level,eventId:e.eventId,sourceSeq:e.seq});")
subst("dismiss:id=>warnings.delete(id),reset","dismiss,reset,history")
s=s.replace("0.5.0-research","0.6.0-research").replace("ScouterV5Core","ScouterV6Core")
(p/'core.js').write_text(s)
