(() => {
'use strict';
const E=window.ScouterEngine, s=E.createSession(), q=id=>document.getElementById(id), stage=q('stage'), visual=q('visual');
const kinds={observed:'標本の確定属性',hypothesis:'模擬の推定',manual:'手動記録',unavailable:'未取得',unknown:'不明'};
let selected=null, current=null, last=null, blocked=false, ticket=0, appActions=0;
const el=(tag,content)=>{const a=document.createElement(tag);if(content!==undefined)a.textContent=content;return a};
const N='http://www.w3.org/2000/svg';
const svg=(view,label)=>{const a=document.createElementNS(N,'svg');a.setAttribute('viewBox',view);a.setAttribute('role','img');a.setAttribute('aria-label',label);return a};
function shape(a,tag,attributes){const x=document.createElementNS(N,tag);for(const [k,v] of Object.entries(attributes))x.setAttribute(k,v);a.append(x);return x}
function meter(state, text){q('status').textContent=text;q('status').dataset.status=state;q('theater').dispatchEvent(new CustomEvent('scouter:state',{detail:{state,label:text}}))}
function clear(label){last=null;q('facts').replaceChildren(el('p',label));q('download').disabled=true;meter('idle',label)}
function coords(){
 const v=visual.firstElementChild, box=q('tracked');box.hidden=!(current&&v&&!blocked);
 if (!v) return;
 const a=v.getBoundingClientRect(), b=stage.getBoundingClientRect();
 if(!box.hidden) Object.assign(box.style,{left:a.x-b.x+stage.scrollLeft-stage.clientLeft+'px',top:a.y-b.y+stage.scrollTop-stage.clientTop+'px',width:a.width+'px',height:a.height+'px'});
 q('stage-meta').textContent='表示位置 '+Math.round(a.x)+', '+Math.round(a.y)+' ／ '+Math.round(a.width)+'×'+Math.round(a.height)+' CSS px';
}
function paintSpace(t,mode){
 const a=svg('0 0 380 170','合成3D部材：'+mode);
 const p=(x,y,z)=>mode==='iso'?[55+x*48+y*28,126+x*8-y*16-z*35]:mode==='section'?[52+x*62,140-z*50]:[52+x*62,135-y*65];
 for(const [i,c] of [...t.parts].reverse().entries()){
  const [x,y,z]=c.origin,[w,h,d]=c.size,col=i?'#94daca':'#eaad71';
  const f=(arr,fill)=>shape(a,'polygon',{points:arr.map(v=>p(...v).join(',')).join(' '),fill,stroke:'#18292d','stroke-width':2});
  if(mode==='iso'){f([[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]],col);f([[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],i?'#d0f6ea':'#ffe5b8');f([[x+w,y,z],[x+w,y+h,z],[x+w,y+h,z+d],[x+w,y,z+d]],col)}
  else if(mode==='plan'){if(!i)f([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],col);else{const h0=f([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],'none');h0.setAttribute('stroke','#a2e7cb');h0.setAttribute('stroke-dasharray','7 4')}}
  else f([[x,y+(h/2),z],[x+w,y+(h/2),z],[x+w,y+(h/2),z+d],[x,y+(h/2),z+d]],col)
 }
 const title=shape(a,'text',{x:15,y:20,fill:'#edf6f0','font-size':'13'});title.textContent={iso:'3D座標の等角投影',section:'縦断：y = 0.5 m',plan:'平面：2部材が重なる（点線＝上側）'}[mode];
 return a
}
function space(){q('space-scene').replaceChildren(paintSpace(E.samples.space[0],q('space-view').value))}
function paint(){
 visual.replaceChildren();
 const t=selected;
 if(!t){visual.append(el('p','対象が消失しました'));q('structure').replaceChildren(el('p','対象なし'));coords();return}
 if(t.domain==='math'){
  const {curve}=E.adapters.plot(t);
  const a=svg('0 0 340 155','現在の評価済み二次曲線');
  const px=x=>25+(x+3)*48,py=y=>137-y*13;
  shape(a,'path',{d:'M25 137 H313 M169 141 V14',stroke:'#6b7e91',fill:'none'});
  shape(a,'polyline',{points:curve.map(p=>[px(p.x),py(p.y)].join(',')).join(' '),fill:'none',stroke:'#a2e7cb','stroke-width':3});
  for(const item of [curve[0],curve[20],curve[40]])shape(a,'circle',{cx:px(item.x),cy:py(item.y),r:4,fill:'#ffc47a'});
  visual.append(a)
 }
 if(t.domain==='code')visual.append(el('pre',t.source));
 if(t.domain==='ui'){
  const b=el('button',t.name);b.id='sample-action';b.type='button';b.setAttribute('aria-describedby','sample-events');
  const x=el('p','実イベント 0件（この標本内のみ）');x.id='sample-events';
  b.addEventListener('click',()=>{appActions++;x.textContent='実イベント '+appActions+'件（合成UIのクリックのみ）'});
  visual.append(b,x);appActions=0
 }
 if(t.domain==='space')visual.append(paintSpace(t,'iso'));
 const list=el('ul');for(const r of E.inspect(t).slice(0,5))list.append(el('li',r.label+' ｜ '+r.value));
 q('structure').replaceChildren(el('p',t.name+'／世代 '+t.rev+'：現在選択中の標本の属性（解析要求前でも参照できます）'),list);
 coords();
}
function show(r){
 last=r;q('facts').replaceChildren();
 const key=el('p',r.source+' ｜ '+r.requestId);key.className='mono';q('facts').append(key);
 for(const row of r.facts){
  const z=el('div');z.className='fact';const badge=el('span',kinds[row.kind]??row.kind);badge.className='badge';badge.dataset.kind=row.kind==='hypothesis'?'inferred':row.kind;
  z.append(el('strong',row.label),badge,el('p',row.value),el('small','根拠：'+row.source));q('facts').append(z)
 }
 if(selected?.domain==='ui'&&visual.querySelector('button')&&(r.mode==='nonAI'||r.mode==='hybrid')&&!blocked){
  const x=E.adapters.component(selected,visual.querySelector('button')).screen;
  q('facts').append(el('p','補足観測（解析時の実DOMRect）：'+[x.x,x.y,x.width,x.height].map(n=>n.toFixed(1)).join(', ')+' CSS px'))
 }
 q('download').disabled=false;meter('ready','現在の対象の結果を確認')
}
function unfixed(){ticket++;s.capture(null);current=null;q('capture-status').textContent='対象未固定';q('run').disabled=true;clear('未実行');coords()}
function settle(r,n){
 const result=s.accept(r);
 if(n!==ticket){q('fault-state').textContent='遅着結果を破棄：現在の表示は変更していません';return}
 if(result.status==='ready')show(result);else{clear('古い結果を破棄。対象を捕捉し直してください。');meter('stale','古い結果・取消');}
}
function change(){blocked=false;stage.classList.remove('pan');stage.querySelector('.cover')?.remove();selected=E.targets(q('domain').value)[Number(q('target').value)]??null;unfixed();paint()}
function domain(){
 q('target').replaceChildren(...E.targets(q('domain').value).map((t,i)=>new Option(t.name+' ｜ 世代 '+t.rev,String(i))));change()
}
q('domain').onchange=domain;q('target').onchange=change;q('space-view').onchange=space;
q('mode').onchange=()=>q('manualfield').hidden=q('mode').value!=='manual';
q('capture').onclick=()=>{if(!selected||blocked){q('capture-status').textContent='対象なし、または被覆中。固定できません';return}
 s.capture(selected);current=selected;ticket++;clear('固定済み・未解析');q('run').disabled=false;q('capture-status').textContent='固定 '+current.id+' @'+current.rev;coords()
};
q('release').onclick=unfixed;
q('helper').onclick=()=>q('capture-status').textContent=(selected?selected.name+'の詳細を参照':'対象なし')+'｜通常操作は発行していません';
q('run').onclick=()=>{const request=s.request(q('mode').value,q('manual').value);if(!request)return;const n=++ticket;last=null;q('download').disabled=true;q('facts').replaceChildren();meter('pending','解析要求を処理中');settle(s.resolve(request),n)};
q('apply-fault').onclick=()=>{
 const f=q('fault').value;
 if(f==='pan'||f==='scroll'){
  if(f==='pan')stage.classList.toggle('pan');else stage.scrollIntoView({block:'center'});
  coords();q('fault-state').textContent='画面位置を再測定。対象の版や結果は変更しません。';return;
 }
 if(f==='overlap'){
  const v=stage.querySelector('.cover');
  if(v){v.remove();blocked=false;coords();q('fault-state').textContent='被覆解除。再捕捉してください。';return;}
  const x=el('div','別の重なり要素');x.className='cover';stage.append(x);blocked=true;unfixed();q('fault-state').textContent='被覆を再現。元対象の強調と結果を取り消しました。';return
 }
 if(f==='vanish'){selected=null;unfixed();paint();q('fault-state').textContent='対象消失。現在の解析結果はありません。';return;}
 if(f==='delay'){
  if(!current){q('fault-state').textContent='先に対象を捕捉してください。';return;}
  const first=s.request('nonAI'), old=s.resolve(first), n=++ticket, next=s.request(q('mode').value,q('manual').value);
  settle(s.resolve(next),++ticket);
  setTimeout(()=>settle(old,n),120);q('fault-state').textContent='旧要求・新要求の順序を入れ替える故障を注入';return
 }
 if(f==='revise'){
  if(!selected){q('fault-state').textContent='初期化または再選択してください';return}
  const arr=E.targets(selected.domain);
  if(arr.length<2){q('fault-state').textContent='数式またはUIの標本を選ぶと世代差替えを試せます';return}
  q('target').value=q('target').value==='0'?'1':'0';change();q('fault-state').textContent='同じIDを別世代へ差替え。旧結果を消去、再捕捉が必要です。'
 }
};
q('reset').onclick=()=>{q('domain').value='math';domain();q('fault-state').textContent='標本を初期状態に戻しました'};
q('download').onclick=()=>{if(!last)return;const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)],{type:'application/json'}));a.download='scouter-result.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
window.addEventListener('resize',coords);window.addEventListener('scroll',coords,{passive:true});
if(window.mountTheater)window.mountTheater(q('theater'));
domain();space();q('init').textContent='JavaScript 初期化済み ｜ オフライン・外部接続なし';
})();
