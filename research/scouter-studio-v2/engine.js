(function(root){
"use strict";
const freeze=v=>{if(v&&typeof v==="object"){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v};
const json=v=>JSON.parse(JSON.stringify(v));
const domains=["math","code","ui","space"], modes=["deterministic","mock","mixed","manual"], provenance=["observed","computed","inferred","manual","unknown"];
const str=v=>typeof v==="string"&&v.trim().length>0&&v.length<1000;
const safe=(v,depth=0)=>depth<9&&(v===null||typeof v==="boolean"||typeof v==="string"&&v.length<50000||Number.isFinite(v)||Array.isArray(v)&&v.length<=500&&v.every(x=>safe(x,depth+1))||(Object.getPrototypeOf(v??false)===Object.prototype&&Object.keys(v).every(k=>!["__proto__","prototype","constructor"].includes(k)&&safe(v[k],depth+1))));
const target=v=>{if(!v||![v.id,v.version,v.units,v.coordinateSystem].every(str)||!Number.isSafeInteger(v.generation)||v.generation<0||!domains.includes(v.domain))throw Error("TARGET_INVALID");return freeze({id:v.id,version:v.version,generation:v.generation,domain:v.domain,units:v.units,coordinateSystem:v.coordinateSystem})};
function create({clock=Date.now,maxAgeMs=30000}={}){
 if(!(Number.isFinite(maxAgeMs)&&maxAgeMs>0))throw Error("OPTIONS_INVALID");
 let selected=null,epoch=0,seq=0,last=null;
 const active=new Map(),used=new Set();
 function select(t){selected=target(t);epoch++;active.clear();used.clear();last=null;return selected}
 function request(mode){if(!selected)throw Error("NO_SELECTION");if(!modes.includes(mode))throw Error("MODE_INVALID");const r=freeze({api:"0.2",id:"request-"+ ++seq,selected,epoch,mode,sequence:seq,issuedAt:clock()});active.clear();last=null;active.set(r.id,r);return r}
 function check(r){return r?.epoch!==epoch?"STALE_TARGET":used.has(r.id)?"DUPLICATE_REQUEST":r.sequence<seq?"SUPERSEDED_REQUEST":active.get(r.id)!==r?"REQUEST_UNKNOWN":null}
 function reject(reason){return {ok:false,reason}}
 function finish(r,status,body){active.delete(r.id);used.add(r.id);last=freeze({ok:true,status,requestId:r.id,selected:r.selected,mode:r.mode,...body});return last}
 function deliver(r,d){const error=check(r);if(error)return reject(error);if(!d||!str(d.id)||!provenance.includes(d.provenance)||!str(d.evidence)||!Number.isFinite(d.acquiredAt)||!safe(d.data))return reject("RESULT_INVALID");if(used.has("result:"+d.id))return reject("DUPLICATE_RESULT");const now=clock();if(d.acquiredAt<r.issuedAt||d.acquiredAt>now||now-d.acquiredAt>maxAgeMs||now-r.issuedAt>maxAgeMs)return reject("EXPIRED");if(!d.target||Object.keys(r.selected).some(k=>d.target[k]!==r.selected[k]))return reject("RESULT_TARGET_MISMATCH");if(r.mode==="mock"&&d.provenance!=="inferred"||r.mode==="manual"&&d.provenance!=="manual")return reject("PROVENANCE_MISMATCH");if(d.error!=null&&(!Number.isFinite(d.error)||d.error<0))return reject("ERROR_INVALID");used.add("result:"+d.id);return finish(r,"complete",{resultId:d.id,provenance:d.provenance,evidence:d.evidence,acquiredAt:d.acquiredAt,ageMs:now-d.acquiredAt,error:d.error??null,data:json(d.data)})}
 return {select,request,deliver,cancel(r){const e=check(r);return e?reject(e):finish(r,"cancelled",{})},fail(r,reason){const e=check(r);return e?reject(e):str(reason)?finish(r,"failed",{reason}):reject("ERROR_INVALID")},state:()=>({selected,epoch,last,pending:active.size})};
}
function sampleMath({a=1,b=0,c=0,min=-2,max=2,x=1,previousA=a}={}){
 if(![a,b,c,min,max,x,previousA].every(Number.isFinite)||min>=max||x<min||x>max)throw Error("MATH_DOMAIN");
 const f=u=>a*u*u+b*u+c;
 const vertex=a!==0?-b/(2*a):null;
 const points=Array.from({length:101},(_,i)=>{const u=min+(max-min)*i/100;return [u,f(u)]});
 const bounds=[min,max,...(vertex!==null&&vertex>min&&vertex<max?[vertex]:[])].map(u=>[u,f(u)]).sort((p,q)=>p[1]-q[1]);
 const d={equation:"a·x²+b·x+c",a,b,c,min,max,x,y:f(x),slope:2*a*x+b,delta:f(x)-(previousA*x*x+b*x+c),range:{min:bounds[0],max:bounds.at(-1)},points};
 if(!safe(d))throw Error("MATH_OVERFLOW");return d;
}
function code(source){
 if(typeof source!=="string"||source.length>4000)throw Error("CODE_INPUT");
 const lines=source.split(/\r?\n/);
 const out={facts:[],links:[],warnings:[]};
 const tok="[A-Za-z_][A-Za-z_0-9]*";
 for(let i=0;i<lines.length;i++){
 const l=lines[i];if(!l.trim())continue;
 const m=l.match(new RegExp("^\\s*(?:(const) ("+tok+") = ([0-9]+);|(function) ("+tok+")\\(("+tok+")\\) \\{ return ("+tok+")(?: \\+ ("+tok+"|[0-9]+))?; \\}|("+tok+")\\(("+tok+")\\);)\\s*$"));
 const line=i+1;
 if(!m){out.warnings.push({line,reason:"教材文法の範囲外"});continue}
 const fact=m[1]?{kind:"constant",name:m[2],literal:m[3]}:m[4]?{kind:"function",name:m[5],parameter:m[6],refs:[m[7],m[8]].filter(x=>x&&new RegExp("^"+tok+"$").test(x)&&x!==m[6])}:{kind:"call",name:m[9],refs:[m[9],m[10]]};
 out.facts.push({...fact,line,column:l.indexOf(fact.name,m[1]?l.indexOf("const")+5:m[4]?l.indexOf("function")+8:0)+1});for(const ref of fact.refs??[])out.links.push({fromLine:line,ref,kind:"lexical candidate"});
 }
 return out;
}
function ui(el){
 if(!el?.getBoundingClientRect||!el.ownerDocument)throw Error("UI_ELEMENT");
 const d=el.ownerDocument,view=d.defaultView,r=el.getBoundingClientRect(),s=view.getComputedStyle(el),x=r.left+r.width/2,y=r.top+r.height/2,hit=d.elementFromPoint(x,y);
 return {declared:{tag:el.tagName,role:el.getAttribute("role"),disabled:el.hasAttribute("disabled"),ariaDisabled:el.getAttribute("aria-disabled"),hierarchy:Array.from((function*(n){while(n){yield n.tagName;n=n.parentElement}})(el))},observed:{x:r.left,y:r.top,width:r.width,height:r.height,display:s.display,opacity:Number(s.opacity),visibility:s.visibility,pointerEvents:s.pointerEvents,centerHit:el.contains(hit),disabled:el.matches(":disabled"),withinViewport:x>=0&&x<view.innerWidth&&y>=0&&y<view.innerHeight},limitation:"中心のヒット検査。視認や全入力経路の保証ではない"};
}
function space(parts,plane=0){
 if(!Array.isArray(parts)||parts.length>40||!Number.isFinite(plane))throw Error("SPACE_INPUT");
 const ids=new Set();const boxes=parts.map(p=>{if(!p||!str(p.id)||ids.has(p.id)||![p.origin,p.size].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))||p.size.some(n=>n<=0))throw Error("SPACE_PART");ids.add(p.id);const end=p.origin.map((x,i)=>x+p.size[i]);if(!end.every(Number.isFinite))throw Error("SPACE_OVERFLOW");return {...p,end}});
 const links=[];for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1)){const shared=a.origin.map((n,k)=>Math.min(a.end[k],b.end[k])-Math.max(n,b.origin[k]));if(shared.every(x=>x>=0))links.push({a:a.id,b:b.id,type:shared.includes(0)?"contact":"overlap",extent:shared})}
 return {boxes,links,section:boxes.filter(p=>p.origin[2]<=plane&&plane<=p.end[2]).map(p=>({id:p.id,origin:p.origin.slice(0,2),size:p.size.slice(0,2)})),plane,limitation:"軸平行の合成部材。接触は接合・耐力の保証ではない"};
}
const api={target,create,adapters:{math:sampleMath,code,ui,space},sampleMath};
if(typeof module==="object"&&module.exports)module.exports=api;else root.VPLAnalyze=api;
})(globalThis);
