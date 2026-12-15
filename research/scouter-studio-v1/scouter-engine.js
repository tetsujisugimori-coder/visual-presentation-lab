/* VPL Scouter draft contract 0.1; offline; no external requests. */
(function(root){
'use strict';
const deep=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(deep);Object.freeze(o)}return o};
const clone=o=>JSON.parse(JSON.stringify(o));
const samples=deep({
math:[{id:'arc',rev:1,name:'二次曲線',domain:'math',coeff:[.4,0,1],bounds:[-3,3]},{id:'arc',rev:2,name:'二次曲線',domain:'math',coeff:[.8,-.2,1],bounds:[-3,3]}],
code:[{id:'code',rev:1,name:'固定教材の関数',domain:'code',source:'function total(x) { const offset = 3; return x + offset; }'}],
ui:[{id:'open',rev:1,name:'図面を開く',domain:'ui',node:{type:'button',parent:'preview-toolbar',action:'preview',state:'ready',bounds:[12,18,104,40]}},{id:'open',rev:2,name:'図面を開く',domain:'ui',node:{type:'button',parent:'preview-toolbar',action:'compare',state:'ready',bounds:[12,18,104,40]}}],
space:[{id:'box',rev:1,name:'梁と台座の教材',domain:'space',parts:[{id:'beam',origin:[0,0,1],size:[4,1,1]},{id:'base',origin:[0,0,0],size:[4,1,1]}]}]
});
function targets(domain){return samples[domain]||[]}
function valid(t){
 if(!t||typeof t.id!=='string'||!t.id.length||!Number.isSafeInteger(t.rev)||t.rev<1||!Object.hasOwn(samples,t.domain))return false;
 const vector=(x,n)=>Array.isArray(x)&&x.length===n&&Array.from(x).every(Number.isFinite);
 const isText=x=>typeof x==='string'&&x.length>0&&x.length<=1000;
 if(t.domain==='math')return vector(t.coeff,3)&&vector(t.bounds,2)&&t.bounds[0]<t.bounds[1];
 if(t.domain==='code')return isText(t.source);
 if(t.domain==='ui')return !!t.node&&['type','parent','action','state'].every(k=>isText(t.node[k]))&&vector(t.node.bounds,4)&&t.node.bounds[2]>0&&t.node.bounds[3]>0;
 return Array.isArray(t.parts)&&t.parts.length===2&&t.parts.every(p=>!!p&&isText(p.id)&&vector(p.origin,3)&&vector(p.size,3)&&p.size.every(v=>v>0))&&t.parts[0].id!==t.parts[1].id;
}
function origin(t){return t.domain+'/'+t.id+'@'+t.rev}
function encode(t){return JSON.stringify(t)}
function evaluate(t,x){const [a,b,c]=t.coeff;return a*x*x+b*x+c}
function curve(t,n=41){if(!valid(t)||t.domain!=='math'||!Number.isInteger(n)||n<2||n>1000)throw Error('curve contract');const [a,b]=t.bounds;return Array.from({length:n},(_,i)=>{const x=a+(b-a)*i/(n-1);return {x,y:evaluate(t,x)}})}
// Lexer/parser intentionally accepts exactly this demonstration grammar, never eval.
function parseCode(s){
 const r=/(?:[A-Za-z_]\w*|\d+|[^\s])/g; const ts=[...s.matchAll(r)];
 const match=/^function ([A-Za-z_]\w*)\(([A-Za-z_]\w*)\) \{ const ([A-Za-z_]\w*) = (\d+); return ([A-Za-z_]\w*) \+ ([A-Za-z_]\w*); \}$/u.exec(s);
 if(!match||match[2]!==match[5]||match[3]!==match[6]||match[2]===match[3])return null;
 const [,fn,param,local,literal]=match;
 return {fn,param,local,literal:Number(literal),sourceOffset:ts[1].index,dependency:[param,local]};
}
function inspect(t){
 if(!valid(t))return [];
 const src=origin(t), rows=[];
 const f=(label,value,kind='observed')=>rows.push({label,value:String(value),kind,source:src});
 if(t.domain==='math'){const[a,b,c]=t.coeff;f('描画式',a+'x² + ('+b+')x + '+c);f('係数',t.coeff.join(' / '));f('定義域',t.bounds.join(' ～ '));f('中点評価',curve(t,3)[1].y);f('座標系','xy・無次元');const prior=targets('math').find(x=>x.id===t.id&&x.rev===t.rev-1);if(prior)f('係数差分 Δa',t.coeff[0]-prior.coeff[0]);}
 if(t.domain==='code'){const a=parseCode(t.source);if(!a)f('構文','教材文法の外','unavailable');else{f('関数',a.fn);f('入力 / 局所変数',a.param+' / '+a.local);f('return の参照',a.dependency.join(' → '));f('ソース位置','L1:C'+(a.sourceOffset+1));f('実行ログ','未実行','unavailable')}}
 if(t.domain==='ui'){f('要素・階層',t.node.type+' ← '+t.node.parent);f('座標・寸法',t.node.bounds.join(', ')+' px（教材の設定値）');f('状態・操作',t.node.state+' / '+t.node.action);f('イベント配送','実DOMでは未観測','unavailable')}
 if(t.domain==='space'){const [a,b]=t.parts;for(const p of t.parts)f(p.id,p.origin.join('/')+' m ／ '+p.size.join('×')+' m');const p=b.origin[2]+b.size[2];f('断面と接続','水平断面 z='+p+' m ／ 面の高さの差 '+(a.origin[2]-p)+' m');f('支持・強度','未検証','unknown')}
 return rows;
}
const modes=Object.freeze(['nonAI','ai','hybrid','manual']);
let sessionSequence=0;
function createSession(){
 let version=0,seq=0,target=null,accepted=null,pending=null,expected=null; const sessionId=++sessionSequence;
 const status=(s)=>deep({status:s,facts:[]});
 return Object.freeze({
 capture(t){version++;pending=null;expected=null;accepted=null;target=valid(t)?deep(clone(t)):null;return target},
 request(mode,manualText=''){if(!target||!modes.includes(mode)||typeof manualText!=='string'||manualText.length>1000)return null;expected=null;accepted=null;const id='s'+sessionId+'-r'+(++seq);pending=deep({id,requestId:id,version,targetId:target.id,rev:target.rev,domain:target.domain,source:origin(target),fingerprint:encode(target),mode,manualText,target});return pending;},
 resolve(q){if(!pending||pending!==q)return status('stale');if(expected)return expected;
 const base=q.mode==='nonAI'||q.mode==='hybrid'?inspect(q.target):[];
 if(q.mode==='manual') base.push({label:'手動注釈',value:q.manualText||'未入力',kind:q.manualText?'manual':'unavailable',source:q.source});
 if(q.mode==='ai'||q.mode==='hybrid')base.push({label:'模擬AI・説明候補',value:'構造の変化を示す候補。確定事実ではありません。',kind:'hypothesis',source:'offline-synthetic'});
 expected=deep({status:'ready',id:q.id+'-result',resultId:q.id+'-result',requestId:q.id,targetId:q.targetId,rev:q.rev,source:q.source,domain:q.domain,mode:q.mode,facts:base});return expected;},
 accept(r){if(!r||r!==expected||!pending||!target||pending.fingerprint!==encode(target)||pending.version!==version)return status('stale');accepted=r;pending=null;expected=null;return r;},
 cancel(){pending=null;expected=null;accepted=null;return status('cancelled')},
 current(){return {target,result:accepted,status:pending?'pending':accepted?'ready':target?'captured':'idle'}}
 });
}
const adapters=Object.freeze({
 plot(t){return {curve:curve(t),facts:inspect(t),axis:'xy/dimensionless',source:origin(t)}},
 component(t,element){if(!valid(t)||t.domain!=='ui')throw Error('component contract');const r=element?.getBoundingClientRect?.();return {facts:inspect(t),screen:r?{x:r.x,y:r.y,width:r.width,height:r.height,unit:'CSS px',basis:'DOMRect'}:null,source:origin(t)}}
});
root.ScouterEngine=Object.freeze({samples,targets,inspect,curve,createSession,parseCode,adapters,modes,version:'0.1.0-research'});
})(globalThis);
