(function(root){'use strict';
const modes=['fixed','free','follow','dock','avoid','hybrid'],levels=['info','notice','warning','critical'];
const finite=(v,d=0)=>Number.isFinite(v)?v:d,clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const shape=r=>r&&['x','y','w','h'].every(k=>Number.isFinite(r[k]))&&r.w>0&&r.h>0;
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
function layout({mode,viewport,panel,target,avoid=[],manual={},hybrid='fixed',locked=false,previous,inset=10}){
 const W=Math.max(1,finite(viewport.w,1)),H=Math.max(1,finite(viewport.h,1)),m=clamp(finite(inset,10),0,(Math.min(W,H)-1)/2),w=clamp(finite(panel.w,260),1,W-2*m),h=clamp(finite(panel.h,130),1,H-2*m);
 const place=(x,y)=>({x:clamp(x,m,W-m-w),y:clamp(y,m,H-m-h),w,h});
 const tr=place(W-w-m,m),br=place(W-w-m,H-h-m),tl=place(m,m),bl=place(m,H-h-m),dock=place((W-w)/2,H-m-h),stage={x:0,y:0,w:W,h:H};
 const valid=shape(target)&&overlap(target,stage)>0, blockers=[...(valid?[target]:[]),...avoid.filter(shape)];
 const grade=p=>{
  const hits=blockers.filter(b=>overlap(p,b)>0).map(b=>[Math.max(p.x,b.x),Math.min(p.x+p.w,b.x+b.w),Math.max(p.y,b.y),Math.min(p.y+p.h,b.y+b.h)]);
  const xs=[...new Set(hits.flatMap(h=>h.slice(0,2)))].sort((a,b)=>a-b);
  let area=0;
  for(let i=1;i<xs.length;i++){const l=xs[i-1],r=xs[i];let end=-Infinity,length=0;
   for(const [,,a,b] of hits.filter(h=>h[0]<r&&h[1]>l).sort((a,b)=>a[2]-b[2])){length+=Math.max(0,b-Math.max(end,a));end=Math.max(end,b);}
   area+=(r-l)*length;
  }return area;
 };
 const eff=mode==='hybrid'&&modes.slice(0,-1).includes(hybrid)?hybrid:mode;
 let r=tr,fallback=null;
 if(eff==='dock')r=dock;
 else if(eff==='follow'&&!valid){r=dock;fallback='target-unavailable';}
 else if(locked&&previous?.docked&&['follow','avoid'].includes(eff)){r=dock;fallback='locked-dock';}
 else if(locked&&shape(previous)&&(!['follow','avoid'].includes(eff)||grade(place(previous.x,previous.y))===0))r=place(previous.x,previous.y);
 else if(eff==='free')r=place(finite(manual.x,tr.x),finite(manual.y,tr.y));
 else if(eff==='follow'||eff==='avoid'){
  if(eff==='follow'&&!valid){r=dock;fallback='target-unavailable';}
  else {const candidates=eff==='follow'?[place(target.x+target.w+m,target.y),place(target.x-w-m,target.y),place(target.x,target.y+target.h+m),place(target.x,target.y-h-m),tr,tl,br,bl,dock]:[tr,tl,br,bl,dock];
   const exact=candidates.find(p=>grade(p)===0); r=exact||dock;
   const prev=shape(previous)?place(previous.x,previous.y):null;
   if(exact&&prev&&grade(prev)===0&&Math.hypot(prev.x-exact.x,prev.y-exact.y)<24)r=prev;
   if(!exact)fallback='dock-reserve-space';
  }
 }
 return {...r,docked:eff==='dock'||fallback!==null,mode:modes.includes(eff)?eff:'fixed',fallback,occlusion:Math.min(1,grade(r)/(w*h))};
}
const ident=v=>typeof v==='string'&&v.length>0&&v.length<=128;
function createRuntime(scope){
 let meta,seq,wseq,state,result,partial,warnings,seen,usedWarnings;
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
 function copy(v){return v===null?null:{...v};}
 function apply(e){const refuse=reason=>({ok:false,reason});
  if(!e||Object.keys(meta).some(k=>e[k]!==meta[k]))return refuse('stale-scope');
  if(!ident(e.eventId)||!Number.isSafeInteger(e.seq)||e.seq<0)return refuse('invalid-event');
  if(seen.has(e.eventId))return refuse('duplicate'); if(e.type!=='warning'&&e.seq<=seq)return refuse('out-of-order');
  if(integrityFault)return refuse('integrity-fault');
  const p=e.payload||{},t=e.type;
  if(t==='warning'){
   if(!ident(p.id)||!levels.includes(p.level)||!ident(p.text))return refuse('invalid-warning');
   if(usedWarnings.has(p.id))return refuse('duplicate-warning');
   const critical=p.level==='critical';
   if(critical&&(warnings.size>=144||seen.size>=4112||audit.length>=8016))return exhausted('critical-capacity');
   if(!critical&&(warnings.size>=128||seen.size>=4096||audit.length>=8000))return refuse('reserve-protected');
   warnings.set(p.id,{id:p.id,level:p.level,text:p.text,eventId:e.eventId,sourceSeq:e.seq,seq:++wseq});usedWarnings.add(p.id);record('warning-received',{warningId:p.id,level:p.level,eventId:e.eventId,sourceSeq:e.seq});
  }else{
   if(seen.size>=4096)return refuse('reserve-protected');
   if(!['start','progress','partial','result','fail','cancel','uncertain'].includes(t))return refuse('unknown-type');
   if(t==='start'?state!=='idle':!['running','uncertain'].includes(state))return refuse('invalid-transition');
   if(t==='result'||t==='partial'){
    if(!Number.isFinite(p.value)||!ident(p.unit)||!ident(p.source))return refuse('missing-evidence');
    const data={value:p.value,unit:p.unit,source:p.source};if(t==='result')result=data;else partial=data;
   }
   state=t==='result'?'completed':t==='fail'?'failed':t==='cancel'?'cancelled':t==='uncertain'?'uncertain':'running';seq=e.seq;
  }
  seen.add(e.eventId);return {ok:true};
 }
 return {apply,snapshot,dismiss,reset,history};
}
function settings(v){if(!v||!modes.includes(v.mode)||!modes.slice(0,-1).includes(v.hybrid)||typeof v.locked!=='boolean'||!Number.isFinite(v.x)||!Number.isFinite(v.y)||Math.abs(v.x)>100000||Math.abs(v.y)>100000)throw new TypeError('invalid settings');return {version:1,mode:v.mode,hybrid:v.hybrid,locked:v.locked,x:v.x,y:v.y};}
const encodeSettings=v=>JSON.stringify(settings(v));
const decodeSettings=s=>{if(typeof s!=='string'||s.length>2048)throw new TypeError('invalid settings');const v=JSON.parse(s);if(!v||v.version!==1||Object.keys(v).some(k=>!['version','mode','hybrid','locked','x','y'].includes(k)))throw new TypeError('invalid settings version or fields');return settings(v);};
const api={version:'0.6.0-research',layout,overlap,createRuntime,encodeSettings,decodeSettings};root.ScouterV6Core=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
