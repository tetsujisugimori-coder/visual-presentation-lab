(()=>{
'use strict';
function mount(){
const root=document.querySelector('#v5extras');if(!root)return;
root.innerHTML=`<h3>タイムライン V5</h3><p>ここで編集するのは表示のみ。実処理の状態は変更しません。</p>
<label>トラック名 <input data-newtrack maxlength="32"></label><button data-add>追加</button>
<ol data-tracks></ol><label>再生位置 <input type="range" min="0" max="10" step=".05" value="0" data-seek></label> <output data-preview></output>
<button data-play>再生</button><button data-stop>停止</button><button data-rewind>巻戻し</button>
<button data-export>テンプレートを書き出す</button><button data-import>テンプレートを読み込む</button><label>テンプレート JSON <textarea data-json rows="3"></textarea></label><p data-tmsg role="status"></p>
<h3>幕間「閑話休題」上映リスト V5</h3><p>内蔵した合成数式の研究見本。第4次の Math-Art 正本参照作品は既存の幕間で引き続き利用できます。</p>
<ol data-items></ol><label>上映秒数 <input data-duration type="number" min="2" max="30" value="6"></label><button data-save>保存</button><button data-restore>復元</button>
<button data-watch>上映</button><button data-pause>停止</button><button data-skip>次の作品</button>
<label><input data-reduce type="checkbox">動きなし</label><div data-stage aria-live="off"></div><p data-imsg role="status"></p>`;
const q=s=>root.querySelector('[data-'+s+']');
const button=(label,fn)=>Object.assign(document.createElement('button'),{textContent:label,onclick:fn});
const kinds=['文字','数式アート','カメラ','エフェクト','窓配置','警告の演出見本','処理状態の表示見本'];
let tracks=kinds.map((name,i)=>({name,start:i*.5,end:Math.min(10,3+i),kind:i}));
let seq=[{id:'rosette',seconds:6},{id:'orbit',seconds:6}],idx=0,playing=false,timer=0,t0=0,raf=0,warning=0,processing='idle',previewTimer=0,elapsed=0,needResume=false;
const catalog={rosette:{label:'花形曲線',formula:'r=24 cos(5t), x=r cos(t), y=r sin(t)'},orbit:{label:'リサージュ曲線',formula:'x=32 sin(3t), y=24 sin(4t)'}};
function swap(a,i,d){if(i+d<0||i+d>=a.length)return;[a[i],a[i+d]]=[a[i+d],a[i]];}
function timeline(){q('tracks').replaceChildren();tracks.forEach((t,i)=>{
const li=document.createElement('li');
const field=(label,key)=>{const l=document.createElement('label'), n=document.createElement('input');n.type='number';n.min='0';n.max='10';n.step='.25';n.value=t[key];n.onchange=()=>{const v=n.valueAsNumber;if(Number.isFinite(v)&&v>=0&&v<=10&&(key==='start'?v<t.end:v>t.start)){t[key]=v;draw();}else{n.value=t[key];q('tmsg').textContent='開始より後に終了する、0〜10秒の区間を設定してください。';}};l.append(label,n);return l;};
li.append(t.name+' ',field('開始 ', 'start'),field('終了 ', 'end'),button('上へ',()=>{swap(tracks,i,-1);timeline();}),button('下へ',()=>{swap(tracks,i,1);timeline();}),button('複製',()=>{if(tracks.length<24)tracks.splice(i+1,0,{...t});timeline();}),button('削除',()=>{tracks.splice(i,1);timeline();}));q('tracks').append(li);
});draw();}
function draw(){const t=Number(q('seek').value);q('preview').textContent=t.toFixed(2)+' 秒｜'+(tracks.filter(a=>t>=a.start&&t<a.end).map(a=>a.name).join(' → ')||'表示なし');}
q('add').onclick=()=>{const n=q('newtrack').value.trim();if(n&&tracks.length<24){tracks.push({name:n,start:0,end:2,kind:0});timeline();}};
q('seek').oninput=()=>{clearInterval(previewTimer);draw();};
q('play').onclick=()=>{clearInterval(previewTimer);const from=Number(q('seek').value)>=10?0:Number(q('seek').value), start=performance.now();previewTimer=setInterval(()=>{const t=from+(performance.now()-start)/1000;q('seek').value=Math.min(10,t);draw();if(t>=10)clearInterval(previewTimer);},50);};
q('stop').onclick=()=>clearInterval(previewTimer);q('rewind').onclick=()=>{clearInterval(previewTimer);q('seek').value=0;draw();};
q('export').onclick=()=>{q('json').value=JSON.stringify({version:'vpl5-track-1',tracks},null,2);};
q('import').onclick=()=>{try{if(q('json').value.length>16000)throw Error();const v=JSON.parse(q('json').value);if(Object.keys(v).length!==2||v.version!=='vpl5-track-1'||!Array.isArray(v.tracks)||v.tracks.length>24||!v.tracks.every(t=>t&&Object.keys(t).sort().join(',')==='end,kind,name,start'&&typeof t.name==='string'&&t.name.trim()&&t.name.length<=32&&Number.isFinite(t.start)&&Number.isFinite(t.end)&&0<=t.start&&t.start<t.end&&t.end<=10&&Number.isInteger(t.kind)&&t.kind>=0&&t.kind<7))throw Error();tracks=v.tracks;timeline();q('tmsg').textContent='V5テンプレートを読込みました。';}catch{q('tmsg').textContent='形式を確認してください。現在の設定は保持しました。旧版は従来のエディターで開けます。';}};
function playlist(){q('items').replaceChildren();seq.forEach((v,i)=>{const li=document.createElement('li');li.append(catalog[v.id].label+' ／ '+v.seconds+'秒 ／ 合成・内蔵・オフライン ',button('秒数を適用',()=>{const n=q('duration').valueAsNumber;if(Number.isInteger(n)&&n>=2&&n<=30){seq[i]={id:v.id,seconds:n};playlist();}else q('imsg').textContent='2〜30秒を指定してください。';}),button('上に移す',()=>{stop();swap(seq,i,-1);playlist();}),button('プレビュー',()=>{idx=i;start();}));q('items').append(li);});}
function frame(now){if(!playing)return;elapsed=now-t0;const v=seq[idx], t=elapsed/1000;
if(t>v.seconds){idx=(idx+1)%seq.length;start();return;}
const noMotion=q('reduce').checked||matchMedia('(prefers-reduced-motion: reduce)').matches;
const title=q('stage').querySelector('b'),svg=q('stage').querySelector('svg');
title.textContent=t<.7&&!noMotion?'閑話休題':catalog[v.id].label+' ｜ '+catalog[v.id].formula;
let pts=[];for(let i=0;i<=120;i++){const u=i/120*Math.PI*2, phase=noMotion?0:t*.4;
const xy=v.id==='rosette'?[24*Math.cos(5*u)*Math.cos(u+phase),24*Math.cos(5*u)*Math.sin(u+phase)]:[32*Math.sin(3*u+phase),24*Math.sin(4*u)];pts.push((40+xy[0]).toFixed(2)+','+(32+xy[1]).toFixed(2));}
svg.querySelector('polyline').setAttribute('points',pts.join(' '));raf=requestAnimationFrame(frame);}
function available(){return !warning&&(processing==='idle'||processing==='waiting');}
function stop(){playing=false;cancelAnimationFrame(raf);q('stage').replaceChildren();}
function start(){stop();if(!available()){q('imsg').textContent='処理中または警告あり。上映より情報を優先します。';return;}playing=true;t0=performance.now();q('stage').innerHTML='<b>閑話休題</b><svg viewBox="0 0 80 64" width="220" style="max-width:100%;display:block;color:#b75631" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width=".8"/></svg>';raf=requestAnimationFrame(frame);q('imsg').textContent='上映中。実処理とは独立しています。';}
q('watch').onclick=()=>{needResume=false;start();};q('pause').onclick=()=>{needResume=false;stop();q('imsg').textContent='停止しました。';};q('skip').onclick=()=>{idx=(idx+1)%seq.length;start();};
q('save').onclick=()=>{try{const key='vpl-scouter-v5-intermission-1', value=JSON.stringify(seq);localStorage.setItem(key,value);if(localStorage.getItem(key)!==value)throw Error();q('imsg').textContent='このブラウザーで保存後の読戻しを確認しました。';}catch{q('imsg').textContent='保存を確認できませんでした。';}};
q('restore').onclick=()=>{try{const raw=localStorage.getItem('vpl-scouter-v5-intermission-1');if(!raw||raw.length>512)throw Error();const next=JSON.parse(raw);if(!Array.isArray(next)||next.length!==2||new Set(next.map(v=>v?.id)).size!==2||next.some(v=>!v||!Object.hasOwn(catalog,v.id)||Object.keys(v).length!==2||!Number.isInteger(v.seconds)||v.seconds<2||v.seconds>30))throw Error();stop();seq=next;idx=0;playlist();q('imsg').textContent='上映リストを復元しました。';}catch{q('imsg').textContent='読込不可。現在のリストは保持しました。';}};
document.addEventListener('vpl5:state',e=>{warning=e.detail?.warningCount??0;processing=e.detail?.processing??'unknown';if(playing&&!available()){stop();needResume=true;q('imsg').textContent='上映を中断しました。警告と処理情報を優先します。';}else if(needResume&&available()){needResume=false;q('imsg').textContent='上映できます。再開するには「上映」を押してください。';}});
timeline();playlist();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
