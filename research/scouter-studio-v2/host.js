(()=>{
'use strict';
const $=id=>document.getElementById(id), A=VPLAnalyze, E=A.create(), W=setupWindow();
let generation=0,serial=0,previous,previousA=1,projection=false;
const sample='const offset = 2;\nfunction shift(x) { return x + offset; }\nshift(offset);';
$('sample-code').textContent=sample;
const parts=[{id:'pillar',origin:[0,0,0],size:[30,30,65]},{id:'beam',origin:[0,0,65],size:[120,30,19]}];
const top=document.createElementNS('http://www.w3.org/2000/svg','svg');
function shape(tag,att){const n=document.createElementNS(top.namespaceURI,tag);for(const [k,v] of Object.entries(att))n.setAttribute(k,v);return n}
function math(draw=true){const a=Number($('coef').value), d=A.adapters.math({a,b:1,c:0,x:1,previousA});if(draw)$('graph').replaceChildren(shape('path',{d:'M0 85H420 M210 0V170',stroke:'#466079'}),shape('polyline',{points:d.points.map(([x,y])=>[210+95*x,85-5*y].join(',')).join(' '),fill:'none',stroke:'#7cebdc','stroke-width':3}));return d}
function space(draw=true){const d=A.adapters.space(parts,Number($('section-z').value));if(!draw)return d;const f=([x,y,z])=>[54+x*1.6+y*.82,169+y*.35-z*1.4], poly=(pts,fill)=>shape('polygon',{points:pts.map(f).map(x=>x.join(',')).join(' '),fill,stroke:'#99bdcd'});const svg=$('space');svg.replaceChildren();for(const b of d.boxes){const [x,y,z]=b.origin,[X,Y,Z]=b.end;const hi=b.id===$('part').value;svg.append(poly([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],hi?'#008b86':'#314f6c'),poly([[X,y,z],[X,Y,z],[X,Y,Z],[X,y,Z]],hi?'#04736a':'#223c53'),poly([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],hi?'#2ba797':'#456680'))}for(const b of d.section){const [x,y]=b.origin,[w,h]=b.size,z=d.plane;svg.append(poly([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],'#fdb86590'))}$('section-data').textContent='断面 '+d.plane+' mm｜'+(d.section.map(x=>x.id).join('、')||'なし')+'｜部材間接触 '+d.links.length;return d}
function spec(){const d=$('domain').value;return {id:'sample-'+d,version:'V2',generation,domain:d,units:d==='space'?'mm':d==='ui'?'CSS px':'unitless',coordinateSystem:d==='space'?'XYZ':d==='ui'?'viewport':'sample'}}
function reset(msg){if(projection){W.present({title:'解析結果は無効',text:'対象・条件が変わりました。再捕捉して解析してください。'});projection=false;}$('result').textContent='';$('analysis-status').textContent=msg}
function capture(){const t=E.select(spec());$('capture-status').textContent=t.id+'／世代 '+t.generation;reset('新規捕捉：結果なし');return t}
function packet(r,data,provenance,evidence){return {id:'result-'+ ++serial,target:r.selected,provenance,evidence,acquiredAt:Date.now(),data,error:null}}
$('capture').onclick=capture;
$('swap').onclick=()=>{generation++;capture();$('capture-status').textContent+='（差替え済み）'};
$('lose').onclick=()=>{generation++;E.select({...spec(),id:'absent'});$('capture-status').textContent='対象消失';reset('対象を再捕捉してください')};
$('late').onclick=()=>{if(!previous){$('capture-status').textContent='先に解析してください';return}const r=E.deliver(previous,packet(previous,{},'unknown','遅着の合成故障対照'));$('capture-status').textContent='旧応答：'+(r.ok?'受領':r.reason)};
$('domain').onchange=()=>{generation++;capture()};
$('run').onclick=()=>{try{
 let t=E.state().selected;if(!t)t=capture();if(t.id==='absent'){reset('対象消失：再捕捉が必要');return}
 const mode=$('mode').value,r=E.request(mode);previous=r;const d=r.selected.domain;
 const data=d==='math'?math():d==='code'?A.adapters.code(sample):d==='ui'?A.adapters.ui($('real-action')):space();
 const base=d==='ui'?'observed':'computed';
 const out=E.deliver(r,packet(r,mode==='mock'?{note:'模擬の見立て。実AI未接続'}:mode==='manual'?{note:$('annotation').value||'未記入'}:mode==='mixed'?{measured:data,interpretation:'模擬解説（推定・確認未了）'}:data,mode==='manual'?'manual':mode==='mock'?'inferred':base,mode==='mock'?'固定の模擬応答':mode==='manual'?'利用者の合成注記':'この画面の隔離標本'));
 $('analysis-status').textContent=out.ok?'解析完了（'+out.provenance+'）':out.reason;$('result').textContent=JSON.stringify(out,(_,v)=>Array.isArray(v)&&v.length===101?'101点（図に使用）':v,2);
 }catch(e){$('analysis-status').textContent=e.message}};
$('expose').onclick=()=>{const r=E.state().last;if(!r||r.status!=='complete'){$('analysis-status').textContent='完了した解析結果がありません';return}projection=true;W.present({title:'解析結果の根拠',text:r.selected.id+' 世代 '+r.selected.generation+' ／ '+r.provenance+' ／ '+r.evidence});};
$('notify').onclick=()=>{projection=false;const t='合成ホスト：取得待ち。結果は未取得です。';$('urgent').textContent=t;W.present({title:'処理状態',text:t})};
let clicks=0;$('real-action').onclick=()=>{$('counter').textContent=String(++clicks)};
$('coef').oninput=()=>{math();previousA=Number($('coef').value);generation++;E.select({...spec(),id:'absent'});reset('標本変更：再捕捉が必要')};$('section-z').oninput=()=>{space();generation++;E.select({...spec(),id:'absent'});reset('断面変更：再捕捉が必要')};$('part').onchange=()=>space();
const c=$('lens'),ctx=c.getContext('2d');let center=[210,115];
function lens(){const z=+$('lens-zoom').value,w=+$('lens-warp').value,[a,b]=center,S=80;ctx.clearRect(0,0,420,230);const transform=(x,y)=>{const dx=x-a,dy=y-b,F=z*(1+w*.65*Math.min(1,(dx*dx+dy*dy)/(S*S)));return[a+dx*F,b+dy*F]};function grid(step,fn){ctx.beginPath();for(let x=-20;x<=440;x+=step){for(let y=-20;y<=250;y+=3){const [P,Q]=fn(x,y);(y===-20?ctx.moveTo:ctx.lineTo).call(ctx,P,Q)}}for(let y=-20;y<=250;y+=step){for(let x=-20;x<=440;x+=3){const [P,Q]=fn(x,y);(x===-20?ctx.moveTo:ctx.lineTo).call(ctx,P,Q)}}ctx.stroke()}ctx.strokeStyle='#43566d';grid(20,(x,y)=>[x,y]);ctx.save();ctx.beginPath();ctx.arc(a,b,S,0,Math.PI*2);ctx.clip();ctx.fillStyle='#121f33';ctx.fillRect(0,0,420,230);ctx.strokeStyle='#83e0d7';grid(20,transform);ctx.restore();ctx.beginPath();ctx.arc(a,b,S,0,Math.PI*2);ctx.lineWidth=$('lens-edge').checked?4:1;ctx.stroke();ctx.lineWidth=1;$('lens-data').textContent='標本座標 '+a.toFixed(0)+', '+b.toFixed(0)+'｜倍率 '+z+'｜歪み '+w}
function move(x,y){if($('lens-lock').checked)return;center=[Math.max(0,Math.min(420,x)),Math.max(0,Math.min(230,y))];lens()}
c.addEventListener('pointerdown',e=>{const r=c.getBoundingClientRect();move((e.clientX-r.left)*420/r.width,(e.clientY-r.top)*230/r.height)});
c.onkeydown=e=>{const v={ArrowUp:[0,-10],ArrowDown:[0,10],ArrowLeft:[-10,0],ArrowRight:[10,0]}[e.key];if(v){e.preventDefault();move(center[0]+v[0],center[1]+v[1])}};
for(const id of ['lens-zoom','lens-warp','lens-edge','lens-lock'])$(id).oninput=lens;
math();space();lens();$('boot').textContent='操作可能｜オフライン標本・実AI未接続';
})();
