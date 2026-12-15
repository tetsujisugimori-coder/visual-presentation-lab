function setupEditorV4(){
'use strict';
const E=VplEditor,$=key=>document.getElementById('ed-'+key),copy=structuredClone;
if(!$('preview'))return;
const names=['対象捕捉','走査','文字・数値','拡大','色変化','フェード','HUD','強調','場面転換','表示終了'];
const sn=['待機','捕捉','開始','解析中','部分結果','解析終了','警告','失敗','取消','新情報'];
const ln=['通常','注意','警告','重大警告','操作要求'];
const tx=(e,s)=>{if(e.textContent!==s)e.textContent=s}, named=(items,k,ls)=>ls[items.indexOf(k)]??k;
const truth=E.processor();let tpl=E.defaults(),undo=[],redo=[],shelf=[],removed=null, shelfId=0,clipCount=10;
let t=0,last=0,raf=0,playing=false,fold=false,notice=null,notices=[],previousJob=null,resultId=0;
const rank=x=>({normal:0,notice:1,warning:2,action:3,critical:4})[x];
const sysMotion=matchMedia('(prefers-reduced-motion: reduce)');
function log(s){tx($('log'),s)}
function bounds(){const a=$('from').valueAsNumber,b=$('to').valueAsNumber;return Number.isFinite(a)&&Number.isFinite(b)&&0<=a&&a<b&&b<=12?[a,b]:null}
function paint(){
 const s=truth.snapshot(),p=s.packet,show=$('preview'),motif=$('motif'),state=notice&&E.levels.indexOf(notice.level)>=2?'warning':s.state;
 const frame=E.frame(tpl,t,state),reduced=tpl.reduce||sysMotion.matches;
 tx($('truth'),'合成実処理｜'+named(E.states,s.state,sn)+'｜対象 '+s.target.id+' / 版 '+s.target.version+' / 世代 '+s.target.generation+(p?'｜'+p.value+' '+p.unit+'｜根拠 '+p.source+'｜座標 '+p.coordinates+'｜要求 '+p.request+'・結果 '+p.result:'｜値・単位・根拠は未取得')+'｜検証済み・正式受入とは別');
 if(notice){$('notice').hidden=false;tx($('notice'),(E.levels.indexOf(notice.level)>=2?'⚠ ':'ℹ ')+named(E.levels,notice.level,ln)+'：'+notice.text)}else{$('notice').hidden=true;tx($('notice'),'')}
 show.hidden=fold;
 $('fold').setAttribute('aria-expanded',String(!fold));
 show.style.backgroundColor=tpl.color;const rgb=[1,3,5].map(i=>parseInt(tpl.color.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);const L=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];show.style.color=L>.179?'#000':'#fff';
 show.style.padding=tpl.pad+'px';show.style.opacity=tpl.alpha;
 show.style.borderRadius=tpl.place==='レンズ'?'45%':'.7rem';show.style.width=tpl.place==='通知'?'min(100%,21rem)':tpl.place==='浮動'||tpl.place==='HUD'?'min(100%,27rem)':'100%';show.style.marginRight=tpl.place==='浮動'||tpl.place==='HUD'?'0':'auto';
 motif.style.fontFamily=tpl.style==='縦組み・明朝'?'serif':'inherit';
 motif.style.writingMode=tpl.style==='縦組み・明朝'?'vertical-rl':'horizontal-tb';
 motif.style.letterSpacing=tpl.style==='HUD'?'.17em':'normal';show.style.boxShadow=tpl.style==='色面'?'inset 5px 0 #f0a95e':'none';
 const v=frame.values;motif.style.transform=reduced?'none':'translateX('+v.x+'px) scale('+v.scale*v.lens+') rotate('+v.rotate+'deg) skewX('+v.distortion*15+'deg)';
 motif.style.opacity=String(reduced?1:v.opacity*v.text);motif.style.filter=reduced?'none':'hue-rotate('+v.hue+'deg)';motif.style.textDecoration=!reduced&&v.emphasis>.5?'underline':'none';
 const main=frame.rule??frame.active[0];show.style.borderStyle=!reduced&&main?.track==='scan'?'dashed':'solid';show.style.backgroundImage=!reduced&&main?.track==='hud'?'repeating-linear-gradient(90deg,transparent 0 29px,#afdbfa45 30px)':'none';
 tx($('effects'),reduced?'動き省略：値・根拠・警告は別欄に表示':(frame.rule?'条件 → '+named(E.tracks,frame.rule.track,names)+' ／ ':'')+(frame.active.map(c=>named(E.tracks,c.track,names)).join('・')||'演出なし'));
 $('seek').value=t;tx($('clock'),t.toFixed(2)+' 秒｜'+(playing?'演出再生中':t>=12?'演出終了':'停止')+' （実処理とは別）');graph();
}
function graph(){
 const k=$('curve-prop').value||'scale',[lo,hi]=E.bases[k];const X=x=>12+320*x/12,Y=v=>96-88*(v-lo)/(hi-lo);const ys=x=>Y(E.at(tpl.keys,k,x));
 const d=Array.from({length:49},(_,i)=>(i?'L':'M')+X(i/4).toFixed(1)+' '+ys(i/4).toFixed(1)).join(' ');
 if($('line').getAttribute('d')!==d)$('line').setAttribute('d',d);$('dot').setAttribute('cx',X(t));$('dot').setAttribute('cy',ys(t));tx($('coord'),k+' = '+E.at(tpl.keys,k,t).toFixed(3)+' ／ '+t.toFixed(2)+' 秒');
}
function pause(){playing=false;cancelAnimationFrame(raf);paint()}
function play(){
 if(playing)return;
 if(notice&&E.levels.indexOf(notice.level)>=2&&['pause','interrupt'].includes($('policy').value)){log('通知解除後に再生できます');return}
 if(sysMotion.matches||tpl.reduce){log('動き軽減：自動再生を省略。位置の手動確認は可能です');return}
 const b=bounds();if(!b){log('開始と終了の範囲を確認してください');return}if(t<b[0]||t>=b[1])t=b[0];
 playing=true;last=performance.now();function tick(now){const d=Math.max(0,now-last)*tpl.speed/1000;last=now;t+=d;if(t>=b[1]){if($('loop').checked)t=b[0]+(t-b[0])%(b[1]-b[0]);else{t=b[1];playing=false}}paint();if(playing)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);paint();
}
function edit(next,redraw=false){
 if(!E.valid(next)){log('拒否：不正な時間・項目・優先度。現在の設定を保持');return false}
 undo.push(tpl);if(undo.length>40)undo.shift();redo=[];tpl=next;log('演出設定だけを更新');
 if(redraw)form();else strips();
 if(tpl.reduce&&playing)pause();else paint();return true
}
function option(e,items,ls=items){e.replaceChildren(...items.map((s,i)=>new Option(ls[i],s)))}
function itemField(holder,field,values,ls,val,change,min,max,step='1'){
 const l=document.createElement('label');l.textContent=field+' ';let e;
 if(values){e=document.createElement('select');option(e,values,ls)}else{e=document.createElement('input');e.type='number';e.min=min;e.max=max;e.step=step}e.value=val;e.onchange=()=>change(values?e.value:e.valueAsNumber,e);l.append(e);holder.append(l)
}
function button(s,action){const b=document.createElement('button');b.textContent=s;b.onclick=action;return b}
function strip(row,c){const i=row.querySelector('i');if(!i)return;const z=Number($('magnify').value);i.style.left=c.start/12*100*z+'%';i.style.width=(c.end-c.start)/12*100*z+'%'}
function strips(){[...$('grid').children].forEach((r,i)=>{if(tpl.clips[i])strip(r,tpl.clips[i])})}
function form(){
 const scalar=['speed','style','place','color','pad','alpha','reduce','name','group'];
 for(const k of scalar){const e=$(k);if(k==='reduce')e.checked=tpl[k];else e.value=tpl[k];
 e.onchange=()=>{const v=k==='reduce'?e.checked:['speed','pad','alpha'].includes(k)?e.valueAsNumber:e.value;if(!edit({...tpl,[k]:v})){if(k==='reduce')e.checked=tpl[k];else e.value=tpl[k]}}}
 const make=(dest,arr,def)=>{$(dest).replaceChildren(...tpl[arr].map((data,i)=>{
  const row=document.createElement('div');row.className='ed-row';
  const heading=document.createElement('b');heading.textContent=(arr==='clips'?data.id:'項目 '+(i+1));row.append(heading);
  const change=(k,v,e)=>{const next=copy(tpl);next[arr][i][k]=v;if(!edit(next,false))e.value=tpl[arr][i][k];else if(k==='property'){const position=Array.from(row.querySelectorAll('input,select')).indexOf(e);form();$(dest).children[i]?.querySelectorAll('input,select')[position]?.focus()}};
  for(const [k,l,choices,labels,min,max,step] of def(data))itemField(row,l,choices,labels,data[k],(v,e)=>change(k,v,e),min,max,step);
  if(arr==='clips'){
   row.append(button('複製',()=>{const next=copy(tpl);next.clips.push({...tpl.clips[i],id:newClipId()});if(edit(next,true))$('grid').lastElementChild?.querySelector('select')?.focus()}));
   const bar=document.createElement('span');bar.className='ed-strip';bar.setAttribute('aria-hidden','true');bar.append(document.createElement('i'));row.append(bar);strip(row,data)
  }
  row.append(button('削除',()=>{const next=copy(tpl);next[arr].splice(i,1);if(edit(next,true))($(dest).children[i]?.querySelector('select,input')??$(dest).parentNode.querySelector('summary')).focus()}));
  return row;
 }))};
 make('grid','clips',()=>[['track','トラック',E.tracks,names],['start','開始',null,null,0,12,'.05'],['end','終了',null,null,0,12,'.05'],['layer','優先',null,null,0,20]]);
 make('keys','keys',k=>[['property','属性',Object.keys(E.bases)],['at','時刻',null,null,0,12,'.05'],['value','値',null,null,...E.bases[k.property].slice(0,2),'.05'],['ease','補間',Object.keys(E.eases),['直線','加速','減速','加減速']]]);
 make('rules','rules',()=>[['state','状態',E.states,sn],['track','演出',E.tracks,names],['priority','優先',null,null,0,20]]);
}
function newClipId(){let id;do{id='c'+clipCount++}while(tpl.clips.some(c=>c.id===id));return id}
function signal(state,priority='normal',message){const locked=notice&&E.levels.indexOf(notice.level)>=2;if(locked){state='warning';priority=notice.level;message=notice.text}document.dispatchEvent(new CustomEvent('vpl-signal',{detail:{state,priority:E.levels.indexOf(priority),message}}))}
function job(){if(truth.snapshot().job)previousJob=truth.snapshot().job;truth.begin();truth.running();signal('running');paint()}
function result(state){
 const j=truth.snapshot().job;const ok=j&&truth.accept({...j,result:'r'+ ++resultId,observed:Date.now(),state,unit:'mm',coordinates:'local-XY',source:'合成図 C-3',value:state==='partial'?19:41});
 log(ok?'合成結果を受理':'受理できる要求がありません');
 if(ok)signal(state);paint()
}
function alarm(level,text,origin='editor'){
 if(notice&&rank(notice.level)>rank(level)){if(rank(level)>=2&&notices.length<10)notices.push({level,text,origin});log('既存の優先通知を保持しました');return}
 if(notice&&rank(notice.level)>=2&&notice.level!==level&&notices.length<10)notices.push(notice);
 notice={level,text,origin};const how=E.warning(level,$('policy').value);if(how==='interrupt'){t=0;pause()}else if(how==='pause')pause();
 signal(E.levels.indexOf(level)>=2?'warning':truth.snapshot().state,level,text);paint()
}
$('start').onclick=job;$('partial').onclick=()=>result('partial');$('complete').onclick=()=>result('complete');
$('swap').onclick=()=>{previousJob=truth.snapshot().job??previousJob;truth.resetTarget();signal('captured');paint()};
$('late').onclick=()=>{if(!previousJob){log('先に解析開始と差替え、または連続要求を操作してください');return}
 const ok=truth.accept({...previousJob,result:'r'+ ++resultId,observed:Date.now(),state:'complete',value:99,unit:'mm',coordinates:'local-XY',source:'合成図 C-3'});log(ok?'FAIL：旧結果が通過':'旧結果を拒否');paint()};
$('fail').onclick=()=>{truth.stop('failed');alarm('warning','解析失敗。結果は確定していません。')};
$('canceljob').onclick=()=>{truth.stop('cancelled');signal('cancelled');paint()};
$('warn').onclick=()=>alarm($('level').value,'合成通知：対象の確認が必要です。');
$('unwarn').onclick=()=>{notice=null;notices.sort((a,b)=>rank(b.level)-rank(a.level));const next=notices.shift();if(next)alarm(next.level,next.text,next.origin);else{signal(truth.snapshot().state);paint()}};
$('play').onclick=play;$('pause').onclick=pause;$('back').onclick=()=>{t=bounds()?.[0]??0;pause()};$('seek').oninput=()=>{t=Number($('seek').value);pause()};$('fold').onclick=()=>{fold=!fold;paint()};$('magnify').onchange=strips;
sysMotion.addEventListener('change',()=>sysMotion.matches?pause():paint());
$('add').onclick=()=>edit({...tpl,clips:[...tpl.clips,{id:newClipId(),track:'text',layer:0,start:0,end:1}]},true);
$('keyadd').onclick=()=>{const property=$('curve-prop').value;const at=Array.from({length:25},(_,i)=>i/2).find(x=>!tpl.keys.some(k=>k.property===property&&k.at===x));if(at===undefined){log('この属性は追加できません');return}edit({...tpl,keys:[...tpl.keys,{property,at,value:E.at(tpl.keys,property,at),ease:'linear'}]},true)};
$('ruleadd').onclick=()=>{const state=E.states.find(s=>!tpl.rules.some(r=>r.state===s&&r.priority===0));if(state===undefined){log('既存条件を選んで編集してください');return}edit({...tpl,rules:[...tpl.rules,{state,track:'hud',priority:0}]},true)};
$('undo').onclick=()=>{if(undo.length){redo.push(tpl);tpl=undo.pop();form();pause();log('演出編集を取消')}};
$('redo').onclick=()=>{if(redo.length){undo.push(tpl);tpl=redo.pop();form();pause();log('演出編集を復元')}};
$('export').onclick=()=>{$('json').value=JSON.stringify(tpl,null,2);log('現在の設定をJSONへ複製')};
$('import').onclick=()=>{try{const imported=E.parse($('json').value);edit(imported,true);log('読み込み成功。処理状態は不変')}catch(e){log('読み込み拒否：'+e.message+'。現在の設定を保持')}};
function shelfView(){let f=$('filter').value.trim().toLowerCase();const rows=shelf.filter(x=>(x.tpl.name+' '+x.tpl.group).toLowerCase().includes(f));option($('shelf'),rows.map(x=>String(x.id)),rows.map(x=>x.tpl.name+'｜'+x.tpl.group+'｜v2 / #'+x.id))}
$('save').onclick=()=>{if(shelf.length>=30){log('棚の上限：30件');return}shelf.push({id:++shelfId,tpl:copy(tpl)});shelfView();log('固定版とは別のコピーを登録')};
$('load').onclick=()=>{const x=shelf.find(x=>String(x.id)===$('shelf').value);if(x)edit(copy(x.tpl),true)};
$('delete').onclick=()=>{const i=shelf.findIndex(x=>String(x.id)===$('shelf').value);if(i>=0){removed=shelf.splice(i,1)[0];shelfView();log('棚から取り外し。編集中の設定は不変')}};
$('restore').onclick=()=>{if(removed&&shelf.length<30){shelf.push(removed);removed=null;shelfView();log('取り外した版を復元')}};
$('filter').oninput=shelfView;$('reset').onclick=()=>edit(E.defaults(),true);
document.addEventListener('vpl-art-notice',()=>alarm('critical','幕間の合成警告：受領対象が変わりました。','art'));
document.addEventListener('vpl-art-clear',()=>{if(notice?.origin==='art')$('unwarn').click()});
$('idle').onclick=()=>{if(notice){log('先に通知を解除してください');return}truth.idle();signal('idle');paint()};
option($('style'),E.styles);option($('place'),E.places);option($('curve-prop'),Object.keys(E.bases));$('curve-prop').value='scale';$('curve-prop').onchange=graph;
form();paint();
}
