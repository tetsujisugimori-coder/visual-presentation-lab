function setupEvaluation(root=document){
const $=k=>root.querySelector('#ev-'+k);if(!$('start'))return;
const axes=['視認性','理解速度','理解精度','記憶定着','注意誘導','没入感','印象形成','操作負担','信頼性','表現適合性'];
const weights={'業務アプリ':[5,4,5,2,4,1,1,5,5,4],'教材・学習':[5,3,5,5,4,3,3,3,5,5],'映画的・物語的演出':[3,1,3,3,4,5,5,2,4,5],'ゲーム':[4,4,4,3,5,5,4,4,4,5],'デバッグ':[5,5,5,2,4,1,1,5,5,4],'建築・3D構造解析':[5,3,5,3,4,2,2,4,5,5],'状態通知・警告':[5,5,5,2,5,1,2,4,5,5]};
const deck=[{id:'A',value:'27',source:'図D-4',state:'観測'},{id:'B',value:'54',source:'図E-5',state:'推定'}];
const orders=[[[0,false],[1,true]],[[0,true],[1,false]],[[1,false],[0,true]],[[1,true],[0,false]]];
const dimensions=['beauty','imm','load'];
const modes=['composite','heading-direction','heading-timing'];
let active=null, rows=[], index=0, session=null, ratingId=null;
const card=$('card');
const visible=()=>{const r=card.getBoundingClientRect();return document.visibilityState==='visible'&&r.top>=-1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1};
const blank=()=>{$('facts').textContent='開始後に表示されます';$('title').textContent='準備';$('title').style.writingMode='horizontal-tb';$('title').style.opacity='1';card.style.background='transparent';card.style.fontFamily='inherit';$('form').hidden=true;$('form').reset();};
function bindRating(trialId){
  ratingId=trialId;
  for(const k of dimensions){$(k).value='';$(k).disabled=!trialId;}
  $('feel').disabled=!trialId;
  $('rating').textContent=trialId ? trialId+' の感想（任意）。次の課題を始めると未記録項目は未回答のままです。':'採点済みの課題がありません。';
}
function finish(outcome,score=null){
  if(!active)return;
  const a=active;active=null;
  const submitted=outcome==='submitted';
  rows.push({trialId:a.trialId,item:a.fact.id,variant:a.alt?'B':'A',outcome,accuracy:score,elapsedMs:submitted&&a.start!==null?Math.round(performance.now()-a.start):null,clicks:a.clicks,invalidAttempts:a.invalidAttempts,subjective:null,ratingStatus:submitted?'not-recorded':'not-applicable'});
  $('status').textContent=submitted?'正答 '+Object.values(score).filter(Boolean).length+'/3':outcome==='skipped'?'中断を記録しました':'提示条件を失ったため無効として記録しました';
  blank();$('skip').disabled=true;$('start').disabled=index>=2;bindRating(submitted?a.trialId:null);
}
$('start').onclick=()=>{
  if(active||index>=2)return;
  if(!session){session={order:$('order').selectedIndex+1,mode:modes[$('mode').selectedIndex]||modes[0],motionReduced:matchMedia('(prefers-reduced-motion: reduce)').matches,operatorDeclaration:$('operator').value,startedAt:new Date().toISOString()};$('order').disabled=true;$('mode').disabled=true;$('operator').disabled=true}
  const [n,v]=orders[session.order-1][index++],fact=deck[n];
  active={fact,alt:v,trialId:'課題 '+index,start:null,clicks:0,invalidAttempts:0};const current=active;
  $('status').textContent='提示の準備中';$('start').disabled=true;$('skip').disabled=false;bindRating(null);
  const comp=session.mode==='composite', direction=session.mode==='heading-direction';
  $('title').textContent='測定カード';$('title').style.writingMode=(comp||direction)&&v?'vertical-rl':'horizontal-tb';
  card.style.fontFamily=comp&&v?'serif':'inherit';
  card.style.background=comp&&v?'#50313c':'transparent';
  const timed=session.mode==='heading-timing'&&v&&!session.motionReduced;
  $('title').style.opacity=timed?'0':'1';
  $('facts').textContent=fact.value+' mm ／ '+fact.source+' ／ '+fact.state;
  $('form').reset();$('form').hidden=false;$('submit').disabled=true;
  card.scrollIntoView({block:'start',behavior:'instant'});card.focus({preventScroll:true});
  const deadline=performance.now()+1250;let frames=0;
  function waitForCard(now){if(active!==current)return;
    if(document.visibilityState!=='visible'){finish('hidden-before-ready');return}
    if(now>deadline){finish('readiness-timeout');return}
    frames=visible()?frames+1:0;
    if(frames>=2){current.start=performance.now();$('submit').disabled=false;$('status').textContent='回答受付中';if(timed)setTimeout(()=>{if(active===current)$('title').style.opacity='1'},450)}
    else requestAnimationFrame(waitForCard)
  }
  requestAnimationFrame(waitForCard);
};
$('skip').onclick=()=>finish('skipped');
$('form').addEventListener('click',()=>{if(active)active.clicks++});
$('form').addEventListener('invalid',()=>{if(active)active.invalidAttempts++},true);
$('form').onsubmit=e=>{e.preventDefault();if(active?.start==null)return;
  if(document.visibilityState!=='visible'){finish('hidden');return}
  const a=active.fact;
  const value=$('value').value.normalize('NFKC').trim().toLowerCase().replace(/\s/g,''), source=$('source').value.normalize('NFKC').trim();
  if(!value||!source||!$('state').value){active.invalidAttempts++;$('status').textContent='空欄は採点しません。記入するか中断してください。';return}
  finish('submitted',{valueUnit:value===a.value+'mm',source:source===a.source,state:$('state').value===a.state});
};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')finish('hidden')});
$('feel').onclick=()=>{
  if(!ratingId||active)return;
  const row=rows.find(r=>r.trialId===ratingId&&r.outcome==='submitted');
  if(!row)return;
  row.subjective=Object.fromEntries(dimensions.map(k=>[k,$(k).value?Number($(k).value):null]));
  row.ratingStatus=Object.values(row.subjective).some(v=>v!==null)?'recorded':'declined';
  $('rating').textContent=ratingId+'：'+(row.ratingStatus==='recorded'?'感想を記録しました。空欄は未回答です。':'すべて未回答と記録しました。');
};
$('export').onclick=()=>{$('out').value=JSON.stringify({version:4,session,viewportAtExport:[innerWidth,innerHeight],source:'合成カード。入力主体は自己申告のみ。回答時間は提示確認後の読取・探索・入力を含む。',pairSubmitted:rows.filter(r=>r.outcome==='submitted').length===2,pairRated:rows.filter(r=>r.ratingStatus==='recorded').length===2,records:rows},null,2)};
bindRating(null);
for(const name of Object.keys(weights))$('use').add(new Option(name,name));
const edits=new Map();
const readWeights=()=>[...$('axes').querySelectorAll('input')].map(x=>Number(x.value));
function rank(){
  const vals=readWeights().map((n,i)=>[axes[i],n]).sort((a,b)=>b[1]-a[1]);
  $('prior').textContent=($('defect').checked?'HOLD：重大欠陥。相殺不可。':'仮の優先順：')+vals.map(([x,y])=>x+' '+y).join('／');
}
function preset(){
  const key=$('use').value, ws=edits.get(key)||weights[key];
  $('axes').replaceChildren();ws.forEach((w,i)=>{
    const l=document.createElement('label'),n=document.createElement('input');
    n.type='range';n.min='0';n.max='5';n.step='1';n.value=w;n.oninput=()=>{edits.set(key,readWeights());rank()};
    l.append(axes[i]+' ',n);$('axes').append(l)
  });rank()
}
$('use').onchange=preset;$('defect').onchange=rank;preset();
$('preset-export').onclick=()=>{$('preset-json').value=JSON.stringify({schema:'vpl-evaluation-preset',version:1,purpose:$('use').value,weights:readWeights()},null,2);$('preset-status').textContent='現在の優先度を出力しました。コピーして保存できます。'};
$('preset-import').onclick=()=>{
  try{
    const raw=$('preset-json').value;if(raw.length>4096)throw new Error('size');
    const d=JSON.parse(raw);
    if(!d||Object.keys(d).sort().join('|')!=='purpose|schema|version|weights'||d.schema!=='vpl-evaluation-preset'||d.version!==1||!Object.hasOwn(weights,d.purpose)||!Array.isArray(d.weights)||d.weights.length!==axes.length||!d.weights.every(x=>Number.isInteger(x)&&x>=0&&x<=5))throw new Error('schema');
    edits.set(d.purpose,[...d.weights]);$('use').value=d.purpose;preset();$('preset-status').textContent='仮の優先度を読み込みました。固定原本は変更していません。';
  }catch{$('preset-status').textContent='読込みを拒否しました。元の優先度を維持します。'}
};
$('preset-reset').onclick=()=>{edits.delete($('use').value);preset();$('preset-status').textContent='この用途の固定初期値に戻しました。'};
}
