(()=>{
'use strict';
function mount(){
const root=document.querySelector('#v5extras');if(!root)return;
root.innerHTML=`<h3>タイムライン V6</h3><p>ここで編集するのは表示のみ。実処理の状態は変更しません。</p>
<label>トラック名 <input data-newtrack maxlength="32"></label><button data-add>追加</button>
<ol data-tracks></ol><label>再生位置 <input type="range" min="0" max="10" step=".05" value="0" data-seek></label> <output data-preview></output>
<button data-play>再生</button><button data-stop>停止</button><button data-rewind>巻戻し</button>
<button data-export>テンプレートを書き出す</button><button data-import>テンプレートを読み込む</button><label>テンプレート JSON <textarea data-json rows="3"></textarea></label><p data-tmsg role="status"></p>
<h3>幕間「閑話休題」上映リスト V6</h3><p>内蔵した合成数式の研究見本。第4次の Math-Art 正本参照作品は既存の幕間で引き続き利用できます。</p>
<label>作品検索 <input data-search type="search"></label><label>区分 <select data-filter><option value="all">すべて</option><option value="synthetic">合成</option><option value="fixed">固定作品由来</option></select></label><ol data-items></ol><label>新規登録（合成の説明カード） <input maxlength="60" data-card></label><button data-register>登録</button><p data-cat></p><label>上映設定 JSON <textarea data-listjson rows="2"></textarea></label><button data-exportlist>JSON書出</button><button data-importlist>JSON読込</button><label>上映秒数 <input data-duration type="number" min="2" max="30" value="6"></label><button data-save>保存</button><button data-restore>復元</button>
<button data-watch>上映</button><button data-pause>停止</button><button data-skip>次の作品</button>
<label><input data-reduce type="checkbox">動きなし</label><div data-stage aria-live="off"></div><p data-imsg role="status"></p>`;
const q=s=>root.querySelector('[data-'+s+']');
const button=(label,fn)=>Object.assign(document.createElement('button'),{textContent:label,onclick:fn});
const kinds=['文字','数式アート','カメラ','エフェクト','窓配置','警告の演出見本','処理状態の表示見本','グラフ'];
let tracks=kinds.map((name,i)=>({name,start:i*.5,end:Math.min(10,3+i),kind:i}));
let seq=[{id:'rosette',seconds:6,enabled:true},{id:'orbit',seconds:6,enabled:true},{id:'twilight',seconds:10,enabled:true}],idx=0,playing=false,timer=0,t0=0,raf=0,warning=0,processing='idle',previewTimer=0,elapsed=0,needResume=false;
const catalog={rosette:{label:'花形曲線',formula:'r=24 cos(5t), x=r cos(t), y=r sin(t)'},orbit:{label:'リサージュ曲線',formula:'x=32 sin(3t), y=24 sin(4t)'},twilight:{label:'薄明の吊橋：主索のみ',formula:'Math-Art 固定式由来・実測でない・素材複製なし',fixed:true}};
function swap(a,i,d){if(i+d<0||i+d>=a.length)return;[a[i],a[i+d]]=[a[i+d],a[i]];}
function timeline(){q('tracks').replaceChildren();tracks.forEach((t,i)=>{
const li=document.createElement('li');
const sel=(label,key,options,initial)=>{const l=document.createElement('label'),n=document.createElement('select');options.forEach((v,i)=>n.add(new Option(v,i)));n.value=t[key]??initial;n.onchange=()=>{t[key]=Number(n.value);draw()};l.append(label,n);return l};
const key=(label,prop,initial)=>{const l=document.createElement('label'),n=document.createElement('input');n.type='number';n.min=0;n.max=100;n.value=t[prop]??initial;n.onchange=()=>{if(Number.isFinite(n.valueAsNumber)&&n.valueAsNumber>=0&&n.valueAsNumber<=100)t[prop]=n.valueAsNumber;else n.value=t[prop]??initial;draw()};l.append(label,n);return l};
const field=(label,key)=>{const l=document.createElement('label'), n=document.createElement('input');n.type='number';n.min='0';n.max='10';n.step='.25';n.value=t[key];n.onchange=()=>{const v=n.valueAsNumber;if(Number.isFinite(v)&&v>=0&&v<=10&&(key==='start'?v<t.end:v>t.start)){t[key]=v;draw();}else{n.value=t[key];q('tmsg').textContent='開始より後に終了する、0〜10秒の区間を設定してください。';}};l.append(label,n);return l;};
li.append(t.name+' ',field('開始 ', 'start'),field('終了 ', 'end'),sel('部品 ', 'kind',kinds,0),sel('イージング ', 'ease',['線形','加速','減速','加減速'],0),sel('条件 ', 'condition',['常時','待機','処理中','結果受信','警告あり'],0),key('始点 % ', 'from',0),key('終点 % ', 'to',100),button('上へ',()=>{swap(tracks,i,-1);timeline();}),button('下へ',()=>{swap(tracks,i,1);timeline();}),button('複製',()=>{if(tracks.length<24)tracks.splice(i+1,0,{...t});timeline();}),button('削除',()=>{tracks.splice(i,1);timeline();}));q('tracks').append(li);
});draw();}
function draw(){const t=Number(q('seek').value), condition=[true,processing==='idle',processing==='running',processing==='completed',warning>0];q('preview').textContent=t.toFixed(2)+' 秒｜'+(tracks.filter(a=>t>=a.start&&t<a.end&&condition[a.condition??0]).map(a=>{let u=(t-a.start)/(a.end-a.start);u=[u,u*u,u*(2-u),u*u*(3-2*u)][a.ease??0];return a.name+' '+Math.round((a.from??0)+u*((a.to??100)-(a.from??0)))+'%'}).join(' → ')||'表示なし');}
q('add').onclick=()=>{const n=q('newtrack').value.trim();if(n&&tracks.length<24){tracks.push({name:n,start:0,end:2,kind:0});timeline();}};
q('seek').oninput=()=>{clearInterval(previewTimer);draw();};
q('play').onclick=()=>{clearInterval(previewTimer);const from=Number(q('seek').value)>=10?0:Number(q('seek').value), start=performance.now();previewTimer=setInterval(()=>{const t=from+(performance.now()-start)/1000;q('seek').value=Math.min(10,t);draw();if(t>=10)clearInterval(previewTimer);},50);};
q('stop').onclick=()=>clearInterval(previewTimer);q('rewind').onclick=()=>{clearInterval(previewTimer);q('seek').value=0;draw();};
q('export').onclick=()=>{q('json').value=JSON.stringify({version:'vpl6-track-1',tracks},null,2);};
function parseTimeline(raw){
 if(typeof raw!=='string'||raw.length>16000)throw Error();
 const v=JSON.parse(raw), legacy=v?.version==='vpl5-track-1';
 if(!v||Object.keys(v).sort().join(',')!=='tracks,version'||(!legacy&&v.version!=='vpl6-track-1')||!Array.isArray(v.tracks)||v.tracks.length>24)throw Error();
 return v.tracks.map(t=>{
   const allowed=legacy?['end','kind','name','start']:['end','kind','name','start','from','to','ease','condition'];
   if(!t||Object.keys(t).some(k=>!allowed.includes(k))||typeof t.name!=='string'||!t.name.trim()||t.name.length>32||!Number.isFinite(t.start)||!Number.isFinite(t.end)||t.start<0||t.start>=t.end||t.end>10||!Number.isInteger(t.kind)||t.kind<0||t.kind>=(legacy?7:kinds.length))throw Error();
   const {name,start,end,kind}=t;
   const rest={from:0,to:100,ease:0,condition:0};
   for(const [k,max] of Object.entries({from:100,to:100,ease:3,condition:4}))if(!legacy&&Object.hasOwn(t,k)){const n=t[k];if(!Number.isFinite(n)||n<0||n>max||(['ease','condition'].includes(k)&&!Number.isInteger(n)))throw Error();rest[k]=n;}
   return {name,start,end,kind,...rest};
 });
}
q('import').onclick=()=>{try{const next=parseTimeline(q('json').value);clearInterval(previewTimer);tracks=next;timeline();q('tmsg').textContent='読み込み済み。V5は既定の0→100・線形・常時に移行します。';}catch{q('tmsg').textContent='読込拒否。現在の設定を保持。V4複合のデータは下の旧エディターで開いてください。';}};
function playlist(){q('items').replaceChildren();const needle=q('search').value.trim();seq.forEach((v,i)=>{const work=catalog[v.id], group=work.fixed?'fixed':'synthetic';if(!work.label.includes(needle)||(q('filter').value!=='all'&&q('filter').value!==group))return;const li=document.createElement('li');
 const l=document.createElement('label'), check=document.createElement('input');check.type='checkbox';check.checked=v.enabled;check.onchange=()=>{v.enabled=check.checked;stop();q('imsg').textContent='設定変更。上映は手動で再開できます。';};l.append(check,'上映する');
 li.append(work.label+' ／ '+v.seconds+'秒 ／ '+(group==='fixed'?'固定式の独立再描画':'合成・内蔵')+' ',l,button('秒数を適用',()=>{const n=q('duration').valueAsNumber;if(Number.isInteger(n)&&n>=2&&n<=30){stop();v.seconds=n;playlist();}else q('imsg').textContent='2〜30秒を指定してください。';}),button('上に移す',()=>{stop();swap(seq,i,-1);playlist();}),button('プレビュー',()=>{if(v.enabled){idx=i;start();}else q('imsg').textContent='無効な作品です。';}));q('items').append(li);});}
const nextEnabled=from=>{for(let j=0;j<seq.length;j++){const k=(from+j)%seq.length;if(seq[k].enabled)return k;}return -1;};
q('search').oninput=playlist;q('filter').onchange=playlist;
q('register').onclick=()=>{const label=q('card').value.trim();if(!label||seq.length>=12)return;const id=Array.from({length:12},(_,i)=>'card-'+i).find(k=>!Object.hasOwn(catalog,k));if(!id)return;catalog[id]={label,formula:'利用者の説明カード（合成、外部素材なし）',card:true};seq.push({id,seconds:6,enabled:true});q('card').value='';playlist();};
function frame(now){if(!playing)return;elapsed=now-t0;const v=seq[idx], t=elapsed/1000;
if(t>v.seconds){idx=(idx+1)%seq.length;start();return;}
const noMotion=q('reduce').checked||matchMedia('(prefers-reduced-motion: reduce)').matches;
const title=q('stage').querySelector('b'),svg=q('stage').querySelector('svg');
title.textContent=t<.7&&!noMotion?'閑話休題':catalog[v.id].label+' ｜ '+catalog[v.id].formula;
let pts=[];for(let i=0;i<=120;i++){const u=i/120*Math.PI*2, phase=noMotion?0:t*.4;
const x=126+i/120*508,a=330+59*Math.cos(2*Math.PI*(noMotion?0:t%10)/10),y=94+a*(Math.cosh(254/a)-Math.cosh((x-380)/a));
const xy=v.id==='twilight'?[(x-380)/7,(y-150)/5]:catalog[v.id].card?[0,0]:v.id==='rosette'?[24*Math.cos(5*u)*Math.cos(u+phase),24*Math.cos(5*u)*Math.sin(u+phase)]:[32*Math.sin(3*u+phase),24*Math.sin(4*u)];pts.push((40+xy[0]).toFixed(2)+','+(32+xy[1]).toFixed(2));}
svg.querySelector('polyline').setAttribute('points',pts.join(' '));raf=requestAnimationFrame(frame);}
function available(){return !warning&&(processing==='idle'||processing==='waiting');}
function stop(){playing=false;cancelAnimationFrame(raf);q('stage').replaceChildren();}
function start(){stop();if(!available()){q('imsg').textContent='処理中または警告あり。上映より情報を優先します。';return;}idx=nextEnabled(idx);if(idx<0){idx=0;q('imsg').textContent='有効な作品がありません';return;}playing=true;t0=performance.now();q('stage').innerHTML='<b>閑話休題</b><svg viewBox="0 0 80 64" width="220" style="max-width:100%;display:block;color:#b75631" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width=".8"/></svg>';raf=requestAnimationFrame(frame);q('imsg').textContent='上映中。実処理とは独立しています。';}
q('watch').onclick=()=>{needResume=false;start();};q('pause').onclick=()=>{needResume=false;stop();q('imsg').textContent='停止しました。';};q('skip').onclick=()=>{idx=(idx+1)%seq.length;start();};
const listKey='vpl-scouter-v6-intermission-1';
function writeConfig(){return JSON.stringify({version:1,entries:seq.map(e=>({...e,...(catalog[e.id].card?{label:catalog[e.id].label}:{})}))});}
function loadConfig(raw){
 if(typeof raw!=='string'||raw.length>5000)throw Error();
 const d=JSON.parse(raw), legacy=Array.isArray(d), list=legacy?d:d?.entries;
 if((!legacy&&(d?.version!==1||Object.keys(d).sort().join(',')!=='entries,version'))||!Array.isArray(list)||!list.length||list.length>12)throw Error();
 const ids=new Set(),cards={};
 const next=list.map(v=>{if(!v||typeof v.id!=='string'||ids.has(v.id)||!Number.isInteger(v.seconds)||v.seconds<2||v.seconds>30)throw Error();
 const card=/^card-(?:[0-9]|1[01])$/.test(v.id), builtin=['rosette','orbit','twilight'].includes(v.id);
 if(legacy?(!['rosette','orbit'].includes(v.id)||Object.keys(v).sort().join(',')!=='id,seconds'):(!builtin&&!card||typeof v.enabled!=='boolean'||Object.keys(v).sort().join(',')!==(card?'enabled,id,label,seconds':'enabled,id,seconds')))throw Error();
 if(card){if(typeof v.label!=='string'||!v.label.trim()||v.label.length>60)throw Error();cards[v.id]={label:v.label,formula:'利用者の説明カード（合成、外部素材なし）',card:true};}
 ids.add(v.id);return {id:v.id,seconds:v.seconds,enabled:legacy?true:v.enabled};});
 stop();for(const k of Object.keys(catalog))if(catalog[k].card)delete catalog[k];Object.assign(catalog,cards);seq=next;idx=0;playlist();
}
q('exportlist').onclick=()=>{q('listjson').value=writeConfig();};
q('importlist').onclick=()=>{try{loadConfig(q('listjson').value);q('imsg').textContent='JSONを読み込みました。';}catch{q('imsg').textContent='読込拒否。現在のリストを保持。';}};
q('save').onclick=()=>{try{const value=writeConfig();localStorage.setItem(listKey,value);if(localStorage.getItem(listKey)!==value)throw Error();q('imsg').textContent='このブラウザーの直後読戻し一致。長期保持は保証しません。';}catch{q('imsg').textContent='保存を確認できません。JSON書出しを利用してください。';}};
q('restore').onclick=()=>{try{loadConfig(localStorage.getItem(listKey)??localStorage.getItem('vpl-scouter-v5-intermission-1'));q('imsg').textContent='上映リストを復元しました。V5の項目は有効に移行します。';}catch{q('imsg').textContent='読込不可。現在のリストは保持しました。';}};
document.addEventListener('vpl5:state',e=>{warning=e.detail?.warningCount??0;processing=e.detail?.processing??'unknown';draw();if(playing&&!available()){stop();needResume=true;q('imsg').textContent='上映を中断しました。警告と処理情報を優先します。';}else if(needResume&&available()){needResume=false;q('imsg').textContent='上映できます。再開するには「上映」を押してください。';}});
timeline();playlist();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
