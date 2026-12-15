/* Scouter 0.4. Time positions are presentation only. */
const VplEditor=(()=>{
const tracks=['capture','scan','text','zoom','color','fade','hud','emphasis','cut','exit'];
const states=['idle','captured','start','running','partial','complete','warning','failed','cancelled','new'];
const levels=['normal','notice','warning','critical','action'];
const eases={linear:t=>t,in:t=>t*t,out:t=>1-(1-t)**2,inout:t=>t<.5?2*t*t:1-2*(1-t)**2};
const places=['固定','通知','浮動','下部','HUD','レンズ'],styles=['静かな表示','縦組み・明朝','HUD','色面'];
const bases={x:[-24,24,0],scale:[.7,1.4,1],rotate:[-25,25,0],opacity:[.45,1,1],hue:[0,360,0],emphasis:[0,1,0],lens:[1,2,1],distortion:[0,.4,0],text:[0,1,1]};
const exact=(x,ks)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join(',')===ks.split(',').sort().join(',');
const num=(v,a,b)=>Number.isFinite(v)&&a<=v&&v<=b, label=s=>typeof s==='string'&&s.length>0&&s.length<=48&&!/[<>{}\u0000-\u001f]/u.test(s);
const key=k=>Object.hasOwn(bases,k);
const ease=k=>Object.hasOwn(eases,k);
const defaults=()=>({version:2,name:'標準タイムライン',group:'実験',style:styles[0],place:places[0],color:'#173e58',pad:16,alpha:1,speed:1,reduce:false,
 clips:tracks.map((track,i)=>({id:'c'+i,track,layer:i,start:i,end:i+2})),
 keys:[{property:'scale',at:0,value:1,ease:'linear'},{property:'scale',at:5,value:1.2,ease:'inout'},{property:'scale',at:12,value:1,ease:'out'}],
 rules:[{state:'running',track:'scan',priority:1},{state:'complete',track:'text',priority:10},{state:'warning',track:'emphasis',priority:10}]});
function valid(t){
 return exact(t,'version,name,group,style,place,color,pad,alpha,speed,reduce,clips,keys,rules')&&t.version===2&&label(t.name)&&label(t.group)&&styles.includes(t.style)&&places.includes(t.place)&&typeof t.color==='string'&&/^#[0-9a-f]{6}$/i.test(t.color)&&num(t.pad,4,36)&&num(t.alpha,.75,1)&&num(t.speed,.25,3)&&typeof t.reduce==='boolean'&&
 Array.isArray(t.clips)&&t.clips.length<=32&&new Set(t.clips.map(c=>c?.id)).size===t.clips.length&&t.clips.every(c=>exact(c,'id,track,layer,start,end')&&typeof c.id==='string'&&/^c[0-9]{1,6}$/.test(c.id)&&tracks.includes(c.track)&&Number.isInteger(c.layer)&&num(c.layer,0,20)&&num(c.start,0,12)&&num(c.end,0,12)&&c.start<c.end)&&
 Array.isArray(t.keys)&&t.keys.length<=48&&new Set(t.keys.map(k=>k?.property+':'+k?.at)).size===t.keys.length&&t.keys.every(k=>exact(k,'property,at,value,ease')&&key(k.property)&&num(k.at,0,12)&&num(k.value,...bases[k.property].slice(0,2))&&ease(k.ease))&&
 Array.isArray(t.rules)&&t.rules.length<=24&&new Set(t.rules.map(r=>r?.state+':'+r?.priority)).size===t.rules.length&&t.rules.every(r=>exact(r,'state,track,priority')&&states.includes(r.state)&&tracks.includes(r.track)&&Number.isInteger(r.priority)&&num(r.priority,0,20));
}
function parse(raw){
 if(typeof raw!=='string'||raw.length>24000) throw Error('JSON の上限を超えています');
 let x=JSON.parse(raw);
 if(exact(x,'version,style,place,color,pad,alpha,speed,reduce,cues')&&x.version===1&&Array.isArray(x.cues)&&x.cues.length===10&&new Set(x.cues.map(c=>c?.kind)).size===10){
  const names=['対象捕捉','走査','文字・数値','拡大・縮小','色変化','フェード','図形・HUD','強調表示','場面転換','表示終了'];
  if(!x.cues.every(c=>exact(c,'kind,start,end')&&names.includes(c.kind)))throw Error('旧版に未知の演出があります');
  const {cues,...settings}=x;
  x={...defaults(),...settings,version:2,name:'第3次からの複製',alpha:Math.max(.75,settings.alpha),clips:cues.map((c,i)=>({id:'c'+i,track:tracks[names.indexOf(c.kind)],layer:i,start:c.start,end:c.end}))};
  if(!num(settings.alpha,.5,1))throw Error('旧版の透明度が不正です');
 }
 if(!valid(x)) throw Error('未知の項目・参照・優先順位の重複・範囲不正があります');
 return x;
}
function at(keys,prop,t){
 const list=keys.filter(k=>k.property===prop).sort((a,b)=>a.at-b.at);
 if(!list.length)return bases[prop][2];
 if(t<=list[0].at)return list[0].value;
 const b=list.find(k=>k.at>=t);if(!b)return list.at(-1).value;
 const a=list[list.indexOf(b)-1];return a.value+(b.value-a.value)*eases[b.ease]((t-a.at)/(b.at-a.at));
}
function frame(tpl,t,state){
 const rule=tpl.rules.filter(r=>r.state===state).sort((a,b)=>b.priority-a.priority)[0]??null;
 return {rule,active:tpl.clips.filter(c=>c.start<=t&&t<c.end).sort((a,b)=>b.layer-a.layer),values:Object.fromEntries(Object.keys(bases).map(k=>[k,at(tpl.keys,k,t)]))};
}
function processor(now=()=>Date.now()){
 let state='idle',target=Object.freeze({id:'sample-3',version:'1',generation:1}),job=null,packet=null,serial=0;const done=new Set();
 return Object.freeze({
 snapshot:()=>({state,target,job,packet}),
 resetTarget(){target=Object.freeze({...target,generation:target.generation+1});job=packet=null;state='captured'},
 begin(){job=Object.freeze({...target,request:++serial,issued:now()});packet=null;state='start';return job},
 idle(){job=packet=null;state='idle'},
 running(){if(state==='start')state='running'},
 stop(reason){if(['failed','cancelled'].includes(reason)&&job){state=reason;job=null;packet=null}},
 accept(r){
  if(!r||!job||!['start','running','partial'].includes(state)||r.id!==job.id||r.version!==job.version||r.generation!==job.generation||r.request!==job.request||
   typeof r.result!=='string'||!/^r[0-9]{1,8}$/.test(r.result)||done.has(r.result)||!num(r.observed,job.issued,now())||now()-r.observed>20000||
   !num(r.value,-100000,100000)||r.unit!=='mm'||r.coordinates!=='local-XY'||r.source!=='合成図 C-3'||!['partial','complete'].includes(r.state))return false;
  done.add(r.result);if(done.size>100)done.delete(done.values().next().value);
  state=r.state;packet=Object.freeze({id:r.id,version:r.version,generation:r.generation,request:r.request,result:r.result,observed:r.observed,value:r.value,unit:r.unit,coordinates:r.coordinates,source:r.source});return true
 }
 });
}
function warning(level,mode){
 if(!levels.includes(level)||!['maintain','pause','interrupt','rail'].includes(mode))throw Error('未知の警告条件');
 return levels.indexOf(level)<2?'none':mode==='interrupt'?'interrupt':mode==='pause'?'pause':'continue';
}
return Object.freeze({tracks:Object.freeze(tracks),styles:Object.freeze(styles),places:Object.freeze(places),states:Object.freeze(states),levels:Object.freeze(levels),bases:Object.freeze(Object.fromEntries(Object.entries(bases).map(([k,v])=>[k,Object.freeze(v)]))),eases:Object.freeze(eases),defaults,valid,parse,at,frame,processor,warning});
})();
if(typeof module!=='undefined')module.exports=VplEditor;
