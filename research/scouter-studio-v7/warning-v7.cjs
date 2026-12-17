const ScouterWarningV7=(()=>{
const STR=x=>typeof x==="string"&&x.length>0&&x.length<=200;
const INT=x=>Number.isSafeInteger(x)&&x>=0;
const scopeOk=x=>x&&STR(x.target)&&STR(x.process)&&INT(x.generation);
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,"0")};
const steps={ack:["observer","unacknowledged","acknowledged"],work:["operator","acknowledged","responding"],propose:["operator","responding","candidate"],verify:["verifier","candidate","verified"],clear:["supervisor","verified","cleared"]};
function create(scope,limits={}) {
 if(!scopeOk(scope)) throw Error("invalid scope");
 scope={target:scope.target,process:scope.process,generation:scope.generation};
 limits={normal:limits.normal??128,critical:limits.critical??16,journal:limits.journal??512};
 if(Object.values(limits).some(n=>!INT(n)||n<1||n>512))throw Error("invalid limits");
 const warnings=new Map(),ids=new Set(),journal=[];
 let stop=null;
 const ranked=()=>[...warnings.values()].filter(w=>w.state!=="cleared").sort((a,b)=>Number(b.severity==="critical")-Number(a.severity==="critical")||a.seq-b.seq);
 const view=()=>({scope:{...scope},stop,top:ranked()[0]?{...ranked()[0]}:null,active:ranked().map(w=>({...w})),history:[...warnings.values()].filter(w=>w.state==="cleared").map(w=>({...w})),next:journal.length+1});
 const lock=(why)=>{stop??=why;return{ok:false,reason:why};};
 function apply(e){
  const deny=reason=>({ok:false,reason});
  if(stop)return deny(stop);
  if(!scopeOk(e)||e.target!==scope.target||e.process!==scope.process||e.generation!==scope.generation)return deny("foreign-scope");
  if(!STR(e.id)||!STR(e.warningId)||!STR(e.evidence)||!INT(e.seq)||typeof e.action!=="string")return deny("event-shape");
  if(ids.has(e.id))return deny("duplicate");
  if(e.seq!==journal.length+1)return deny("sequence");
  const old=warnings.get(e.warningId);
  let w;
  if(e.action==="raise"){
   if(e.role!=="source"||!["normal","critical"].includes(e.severity)||old)return deny("invalid-raise");
   if(ranked().filter(w=>w.severity===e.severity).length>=limits[e.severity]){
    if(e.severity==="critical")return lock("critical-capacity");
    return deny("normal-capacity");
   }
   w={warningId:e.warningId,seq:e.seq,severity:e.severity,state:"unacknowledged",origin:e.evidence};
  }else{
   const step=Object.hasOwn(steps,e.action)?steps[e.action]:null;
   if(!old||!step||e.role!==step[0]||old.state!==step[1])return deny("invalid-transition");
   if(e.action==="clear"&&ranked()[0]?.warningId!==e.warningId)return deny("not-top");
   w={...old,state:step[2]};
  }
  if(journal.length>=limits.journal)return lock("journal-capacity");
  const rec={...scope,id:e.id,seq:e.seq,action:e.action,warningId:e.warningId,role:e.role,evidence:e.evidence};
  if(e.action==="raise")rec.severity=e.severity;
  warnings.set(e.warningId,w);ids.add(e.id);journal.push(rec);
  return{ok:true,state:w.state};
 }
 function dump(){
  const body=JSON.stringify({version:1,scope,limits,journal,stop});
  return JSON.stringify({body,checksum:hash(body)});
 }
 return{apply,view,dump,lock};
}
function restore(scope,text){
 try{
  // A full journal can contain 512 events, each with five escaped 200-character fields.
  if(typeof text!=="string"||text.length>4_000_000)throw Error();
  const {body,checksum}=JSON.parse(text);
  if(typeof body!=="string"||hash(body)!==checksum)throw Error();
  const r=JSON.parse(body);
  if(r.version!==1||!Array.isArray(r.journal)||r.journal.length>512)throw Error();
  if(!scopeOk(r.scope)||["target","process","generation"].some(k=>r.scope[k]!==scope[k]))throw Error();
  const api=create(scope,r.limits);
  for(const e of r.journal)if(!api.apply(e).ok)throw Error();
  if(r.stop!==null){
   if(!["critical-capacity","journal-capacity","persistence-uncertain"].includes(r.stop))throw Error();
   api.lock(r.stop);
  }
  if(JSON.parse(api.dump()).body!==body)throw Error();
  return api;
 }catch{const api=create(scope);api.lock("persistence-uncertain");return api;}
}
return {create,restore};
})();
if(typeof module==="object"&&module.exports)module.exports=ScouterWarningV7;
