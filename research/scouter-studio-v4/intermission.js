function setupIntermission(){
 const $=k=>document.getElementById('vpl-art-'+k),card=$('card'),svg=$('svg'),slate=$('slate'),banner=$('banner'),source=$('src'),formula=$('formula');
 if(!card)return;
 const mq=matchMedia('(prefers-reduced-motion: reduce)');
 let host={state:'idle',priority:0},local=false,playing=false,paused=false,raf=0,last=0,t=0,probe=false,draw,describe,sampled=-1;
 const say=s=>{if(banner.textContent!==s)banner.textContent=s};
 function fallback(){
  svg.replaceChildren();svg.setAttribute('viewBox','0 0 760 470');svg.setAttribute('aria-label','合成標本：リサージュ曲線');
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('fill','none');p.setAttribute('stroke','#79d6df');p.setAttribute('stroke-width','4');svg.append(p);
  source.textContent='作品取得・描画失敗の代替：合成曲線。Math-Art作品ではありません。';
  draw=x=>p.setAttribute('d',Array.from({length:181},(_,i)=>{const u=i*Math.PI/90;return (i?'L':'M')+(380+250*Math.cos(3*u+x))+' '+(235+170*Math.sin(2*u))}).join(''));
  describe=()=>{formula.textContent='合成曲線 x=380+250 cos(3u+t), y=235+170 sin(2u)。元作品の瞳は未取得。'}
 }
 function art(){
  const {cat,evaluateFormula,createStage}=pinnedMathArt,eye=cat.formulas.find(f=>f.id==='cat-eyes-02');svg.replaceChildren();const stage=createStage(svg,()=>{});
  stage.reset(cat);svg.setAttribute('aria-label','弧を描く猫');
  source.textContent='弧を描く猫・UKI-02 / Math-Art #83固定 21d8eaa / 固定数式からSVG再描画 / 4.8秒周期';
  draw=x=>stage.render(cat,{t:x,edits:{},graph:false,raw:false,selection:'',pins:new Set(),solo:false,overlay:false,count:cat.formulas.length,unit:'formula',view:cat.viewBox,dim:false});
  describe=x=>{const e=evaluateFormula(eye,x,cat).elements[0],p=e.points[12];formula.textContent='cat-eyes-02 / '+e.id+' · '+x.toFixed(3)+' s · 標本 #12 ('+p[0].toFixed(3)+', '+p[1].toFixed(3)+') SVG 座標'};
 }
 const hostIdle=()=>['waiting','idle'].includes(host.state)&&host.priority<=1;
 const idle=()=>hostIdle()&&!local&&!$('disabled').checked;
 const still=()=>mq.matches||$('still').checked;
 function render(x){if(sampled===x)return;sampled=x;try{draw(x);describe(x)}catch{fallback();draw(x);describe(x)}}
 function stop(){playing=paused=probe=false;cancelAnimationFrame(raf);card.hidden=true;slate.hidden=false;svg.style.display='none'}
 function tick(now){
  if(!playing||paused)return;
  if(!idle()){stop();return}
  if(!last)last=now;
  const d=now-last;if(d>=1000/24){t+=d/1000;last=now}
  if(probe&&t>=2.376){
   stop();local=true;say('⚠ 重大警告（合成）：受領対象が変更されました。完了ではありません。');
   document.dispatchEvent(new CustomEvent('vpl-art-notice'));return;
  }
  slate.hidden=!still()&&t>=.6;svg.style.display=still()||t>=.6?'block':'none';
  if(d>=1000/24&&(still()||t>=.6))render(still()?0:Math.max(0,t-.6)%4.8);
  if(t>=5.4){stop();say('上映終了。処理状態とは別です。');return}
  raf=requestAnimationFrame(tick)
 }
 function start(demo=false){
  if(!idle()){if(hostIdle()&&!local)say('幕間は無効です。');return}
  stop();sampled=-1;try{$('fallback').checked?fallback():art()}catch{fallback()}
  card.hidden=false;render(0);say('待機中：幕間'+(still()?'（静止画）':''));
  if(still())svg.style.display='block';
  playing=true;probe=demo;t=last=0;
  if(!still()||demo)raf=requestAnimationFrame(tick)
 }
 $('play').onclick=()=>start();$('demo').onclick=()=>start(true);
 $('skip').onclick=()=>{if(playing){stop();say('上映を終了。処理状態とは別です。')}};
 $('pause').onclick=()=>{if(!playing||(still()&&!probe))return;paused=!paused;cancelAnimationFrame(raf);if(paused)say('幕間を一時停止。処理状態とは別です。');else{say('待機中：幕間を再開');last=0;raf=requestAnimationFrame(tick)}};
 $('clear').onclick=()=>{if(local){local=false;document.dispatchEvent(new CustomEvent('vpl-art-clear'));if(hostIdle())say('模擬警告終了。上映は手動で再開できます。')}};
 $('disabled').onchange=()=>{if($('disabled').checked&&playing){stop();say('幕間を無効化しました。処理状態とは別です。')}};
 const motion=()=>{if(playing){cancelAnimationFrame(raf);last=0;if(still()){slate.hidden=false;svg.style.display='block';render(0)}if(!paused&&(!still()||probe))raf=requestAnimationFrame(tick)}};
 $('still').onchange=motion;mq.addEventListener('change',motion);
 document.addEventListener('vpl-signal',e=>{const d=e.detail;if(!d||typeof d.state!=='string'||!Number.isInteger(d.priority)||d.priority<0||d.priority>4)return;host=d;if(!hostIdle()){stop();say((d.priority>=2?'⚠ 警告：':'情報：')+String(d.message||d.state))}else{local=false;if(!playing)say('待機中：幕間上映が利用できます。')}});
}
