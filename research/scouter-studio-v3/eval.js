function setupEvaluation(root=document){
const $=k=>root.querySelector('#ev-'+k);if(!$('start'))return;
const axes=['視認性','理解速度','理解精度','記憶定着','注意誘導','没入感','印象形成','操作負担','信頼性','表現適合性'];
const weights={'業務アプリ':[5,4,5,2,4,1,1,5,5,4],'教材・学習':[5,3,5,5,4,3,3,3,5,5],'映画的・物語的演出':[3,1,3,3,4,5,5,2,4,5],'ゲーム':[4,4,4,3,5,5,4,4,4,5],'デバッグ':[5,5,5,2,4,1,1,5,5,4],'建築・3D構造解析':[5,3,5,3,4,2,2,4,5,5],'状態通知・警告':[5,5,5,2,5,1,2,4,5,5]};
const c=[{id:'A',value:'27',source:'図D-4',state:'観測'},{id:'B',value:'54',source:'図E-5',state:'推定'}];
const orders=[[[0,false],[1,true]],[[0,true],[1,false]],[[1,false],[0,true]],[[1,true],[0,false]]];
let active=null, rows=[], index=0, session=null;
const card=$('card'), visible=()=>{const r=card.getBoundingClientRect();return document.visibilityState==='visible'&&r.top>=-1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1};
const blank=()=>{$('facts').textContent='開始後に表示されます';$('title').textContent='準備';$('title').style.writingMode='horizontal-tb';$('form').hidden=true;};
function finish(outcome,score=null){
if(!active)return;const a=active;active=null;
rows.push({item:a.fact.id,style:a.vertical?'B':'A',outcome,accuracy:score,elapsedMs:outcome==='submitted'&&a.start!==null?Math.round(performance.now()-a.start):null,clicks:a.clicks});
$('status').textContent=outcome==='submitted'?'正答 '+Object.values(score).filter(Boolean).length+'/3':outcome==='skipped'?'中断を記録しました':'提示条件を失ったため無効として記録しました';
blank();$('skip').disabled=true;$('start').disabled=index>=2;$('feel').disabled=outcome!=='submitted';
}
$('start').onclick=()=>{
if(active||index>=2)return;
if(!session){session={order:$('order').selectedIndex+1,mode:$('mode').value};$('order').disabled=true;$('mode').disabled=true}
const [n,v]=orders[session.order-1][index++],fact=c[n];
active={fact,vertical:v,start:null,clicks:0};const current=active;
$('start').disabled=true;$('skip').disabled=false;$('feel').disabled=true;
$('title').textContent='測定カード';$('title').style.writingMode=v?'vertical-rl':'horizontal-tb';
card.style.fontFamily=$('mode').selectedIndex===0&&v?'serif':'inherit';
card.style.background=$('mode').selectedIndex===0&&v?'#50313c':'transparent';
$('facts').textContent=fact.value+' mm ／ '+fact.source+' ／ '+fact.state;
$('form').reset();$('form').hidden=false;
card.scrollIntoView({block:'start',behavior:'instant'});card.focus({preventScroll:true});
const deadline=performance.now()+1250;let frames=0;
function waitForCard(now){if(active!==current)return;if(document.visibilityState!=='visible'||now>deadline){finish('interrupted');return}frames=visible()?frames+1:0;if(frames>=2){active.start=performance.now();$('status').textContent='回答受付中'}else requestAnimationFrame(waitForCard)}
requestAnimationFrame(waitForCard);
};
$('skip').onclick=()=>finish('skipped');
$('form').addEventListener('click',()=>{if(active)active.clicks++});
$('form').onsubmit=e=>{e.preventDefault();if(active?.start==null)return;
const a=active.fact;
finish('submitted',{valueUnit:$('value').value.normalize('NFKC').trim().toLowerCase().replace(/\s/g,'')===a.value+'mm',source:$('source').value.normalize('NFKC').trim()===a.source,state:$('state').value===a.state});
};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')finish('interrupted')});
$('feel').onclick=()=>{const row=rows.at(-1);if(row?.outcome==='submitted')row.subjective=Object.fromEntries(['beauty','imm','load'].map(k=>[k,$(k).value?Number($(k).value):null]));};
$('export').onclick=()=>{$('out').value=JSON.stringify({version:3,session,viewport:[innerWidth,innerHeight],source:'合成カードへの入力。人・自動入力の判別なし',pairSubmitted:rows.filter(r=>r.outcome==='submitted').length===2,records:rows},null,2)};
for(const name of Object.keys(weights))$('use').add(new Option(name,name));
function rank(){const vals=[...$('axes').querySelectorAll('input')].map((x,i)=>[axes[i],Number(x.value)]).sort((a,b)=>b[1]-a[1]);$('prior').textContent=($('defect').checked?'HOLD：重大欠陥。相殺不可。':'仮の優先順：')+vals.map(([x,y])=>x+' '+y).join('／')}
function preset(){$('axes').replaceChildren();weights[$('use').value].forEach((w,i)=>{const l=document.createElement('label'),n=document.createElement('input');n.type='range';n.min=0;n.max=5;n.value=w;n.oninput=rank;l.append(axes[i]+' ',n);$('axes').append(l)});rank()}
$('use').onchange=preset;$('defect').onchange=rank;preset();
}
