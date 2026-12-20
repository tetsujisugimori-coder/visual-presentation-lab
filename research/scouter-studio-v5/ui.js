(()=>{'use strict';
const $=id=>document.getElementById('v5'+id), C=globalThis.ScouterV5Core,stage=$('stage'),panel=$('panel'),target=$('target'),handle=$('handle');
const base=()=>({mode:'fixed',hybrid:'fixed',locked:false,x:10,y:10});
let settings=base(),previous=null,pos=0,show=true,zoom=false,crowd=false,actions=0,generation=1,serial=0,last=null,drag=null;
let scope={targetId:'sample-a',generation,processId:'p1'},runtime=C.createRuntime(scope);
const set=(node,txt)=>{if(node.textContent!==txt)node.textContent=txt};
const labels={idle:'未開始',running:'処理中',completed:'結果受信（検証・正式受入とは別）',cancelled:'取消',failed:'失敗',uncertain:'未確定'};
function rect(n){const r=n.getBoundingClientRect(),s=stage.getBoundingClientRect();return {x:r.x-s.x-stage.clientLeft,y:r.y-s.y-stage.clientTop,w:r.width,h:r.height}}
function renderLayout(){
 const W=stage.clientWidth,H=stage.clientHeight;
 if(W<2)return;
 const coords=[[.1,.24],[.60,.08],[.44,.68],[1.1,.2]][pos];
 target.hidden=!show;target.style.display=show?'grid':'none';target.style.width=(zoom?104:75)+'px';target.style.height=(zoom?70:52)+'px';target.style.left=Math.floor(W*coords[0])+'px';target.style.top=Math.floor(H*coords[1])+'px';
 const t=show?rect(target):null,b=rect($('control')),a=crowd?[b,{x:0,y:0,w:W,h:H}]:[b];
 const args={viewport:{w:W,h:H},panel:{w:Number($('size').value),h:117},target:t,avoid:a,manual:settings,hybrid:settings.hybrid,locked:settings.locked,previous};
 const isDock=r=>!settings.locked&&(r.mode==='dock'||r.fallback!==null);
 const row=r=>{
   const q=isDock(r),p=q?0:Math.round(100*C.overlap(r,b)/Math.max(1,b.w*b.h));
   const k=q?0:t?Math.round(100*C.overlap(r,t)/Math.max(1,t.w*t.h)):0;
   return [q?'枠外の下部':'枠内を重畳',k,p];
 };
 const r=C.layout({...args,mode:settings.mode});previous=r;
 const dock=isDock(r);
 const parent=dock?$('dock'):stage;if(panel.parentNode!==parent){const focused=panel.contains(document.activeElement)?document.activeElement:null;parent.append(panel);if(focused)focused.focus({preventScroll:true});}
 panel.hidden=$('hide').checked;panel.style.position=dock?'relative':'absolute';
 panel.style.left=dock?'0':r.x+'px';panel.style.top=dock?'0':r.y+'px';
 panel.style.width=r.w+'px';panel.style.height=r.h+'px';panel.style.opacity=Number($('alpha').value)/100;
 const [where,k,p]=row(r);set($('occlude'),panel.hidden?'小窓は非表示':where+'｜対象の遮蔽 '+k+'%｜主操作の遮蔽 '+p+'%'+(r.fallback?'｜下部へ退避':''));
 const lines=['fixed','free','follow','dock','avoid','hybrid'].map((m,i)=>'ABCDEF'[i]+' '+row(C.layout({...args,locked:false,previous:null,mode:m})).map((v,n)=>n?v+'%':v).join(' ／ '));
 set($('compare'),lines.join('\n'));$('compare').style.whiteSpace='pre-line';
}
function truth(){
 const s=runtime.snapshot();
 set($('truth'),'処理：'+labels[s.state]+(s.result?'｜'+s.result.value+' '+s.result.unit+'｜根拠：'+s.result.source:''));
 const names={critical:'重大警告',warning:'警告',notice:'注意',info:'通知'};
 set($('active'),s.activeWarning?names[s.activeWarning.level]+'：'+s.activeWarning.text+'（'+s.warnings.length+'件）':'警告なし');
 if($('queue').dataset.ids!==s.warnings.map(w=>w.id).join(',')){
 $('queue').dataset.ids=s.warnings.map(w=>w.id).join(',');$('queue').replaceChildren(...s.warnings.map(w=>Object.assign(document.createElement('li'),{textContent:names[w.level]+'：'+w.text})));
 }
 document.dispatchEvent(new CustomEvent('vpl5:state',{detail:{processing:s.state,warningCount:s.warnings.length}}));
}
function apply(e){const o=runtime.apply(e);set($('event'),o.ok?'受付：'+e.type:'拒否：'+o.reason);truth();}
function emit(type,payload,override={}){last={...scope,eventId:'e'+(++serial),seq:serial,type,payload,...override};apply(last);}
for(const k of ['mode','hybrid','lock'])$(k).onchange=()=>{settings.mode=$('mode').value;settings.hybrid=$('hybrid').value;settings.locked=$('lock').checked;renderLayout()};
for(const k of ['hide','size','alpha'])$(k).oninput=renderLayout;
$('move').onclick=()=>{pos=(pos+1)%4;renderLayout()};$('zoom').onclick=()=>{zoom=!zoom;renderLayout()};
$('lost').onclick=()=>{show=!show;renderLayout()};$('fill').onclick=()=>{crowd=!crowd;renderLayout()};
$('control').onclick=()=>set($('task'),'主操作 '+(++actions)+' 回');
function move(x,y){if(settings.locked)return;settings.x=x;settings.y=y;if(settings.mode==='hybrid')settings.hybrid='free';else settings.mode='free';sync();}
function sync(){for(const k of ['mode','hybrid'])$(k).value=settings[k];$('lock').checked=settings.locked;renderLayout();}
$('reset').onclick=()=>{settings=base();previous=null;$('size').value=255;$('alpha').value=100;$('hide').checked=false;sync()};
handle.onkeydown=e=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(d&&previous){e.preventDefault();move(previous.x+d[0],previous.y+d[1]);}};
handle.onpointerdown=e=>{if(settings.locked||panel.parentNode!==stage||e.button!==0)return;drag={x:e.clientX-previous.x,y:e.clientY-previous.y,id:e.pointerId};handle.setPointerCapture(e.pointerId);};
handle.onpointermove=e=>{if(drag?.id===e.pointerId)move(e.clientX-drag.x,e.clientY-drag.y);};
handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=()=>{drag=null};
$('start').onclick=()=>emit('start');const data={value:41,unit:'mm',source:'合成図 C-3'};
$('result').onclick=()=>emit('result',data);$('cancel').onclick=()=>emit('cancel');$('old').onclick=()=>emit('result',data,{generation:scope.generation-1});$('outorder').onclick=()=>emit('result',data,{seq:0});$('repeat').onclick=()=>{if(last)apply(last)};
$('new').onclick=()=>{if(runtime.snapshot().warnings.length){set($('event'),'未解除の警告を確認してください');return;}generation++;scope={...scope,generation,processId:'p'+generation};runtime.reset(scope);last=null;truth();set($('event'),'新しい合成試行');};
for(const [k,level,name] of [['w1','warning','測定値を再確認'],['w2','warning','対象の縁が不明瞭'],['critical','critical','対象照合の重要通知']])$(k).onclick=()=>emit('warning',{id:k,level,text:name});
$('dismiss').onclick=()=>{const w=runtime.snapshot().activeWarning;if(w)runtime.dismiss(w.id);truth();};
$('export').onclick=()=>{const p=settings.locked&&previous?previous:settings; $('settings').value=C.encodeSettings({...settings,x:p.x,y:p.y});set($('configstatus'),'このJSONをコピーして保管できます')};
$('import').onclick=()=>{try{settings=C.decodeSettings($('settings').value);previous=settings.locked?{x:settings.x,y:settings.y,w:1,h:1}:null;sync();set($('configstatus'),'読込み済み')}catch{set($('configstatus'),'無効なJSON。以前の設定を維持')}};
new ResizeObserver(renderLayout).observe(stage);sync();truth();
})();
