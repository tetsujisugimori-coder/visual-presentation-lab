(() => {
'use strict';
window.mountTheater = root => {
 if (!root || root.dataset.mounted) return;
 root.dataset.mounted = 'yes'; root.classList.add('vpt');
 root.innerHTML = `<p>同じ情報を、別の見せ方で。実行・解析はここから開始しません。</p>
<div class="vpt-controls"><label>窓の形式 <select data-k="placement"><option value="inline">固定パネル</option><option value="notice">通常通知</option><option value="float">フローティング</option><option value="bottom">下部パネル</option></select></label>
<label>演出 <select data-k="preset"><option value="quiet">静かな表示</option><option value="column">縦組み・明朝</option><option value="frame">計器・引出線</option><option value="blocks">色面・反転</option></select></label>
<label>文字 <input data-k="copy" type="text" maxlength="30" value="観測面を切り替える"></label>
<label>配色 <select data-k="palette"><option value="ink">深緑</option><option value="paper">紙色</option><option value="plum">紫紺</option></select></label>
<label>時間 ms <input data-k="duration" type="range" min="120" max="1600" value="680"><output data-k="durationValue">680</output></label>
<label>動きの強さ <input data-k="strength" type="range" min="0" max="10" value="3"><output data-k="strengthValue">3</output></label>
<label>透過度 <input data-k="opacity" type="range" min="55" max="100" value="100"></label>
<label>窓幅 <select data-k="width"><option value="normal">標準</option><option value="small">小型</option><option value="wide">広い</option></select></label>
<label>窓枠 <select data-k="border"><option value="round">角丸</option><option value="square">矩形</option></select></label>
</div><div class="vpt-actions"><button type="button" data-k="play">演出を見る</button><button type="button" data-k="stop">停止</button><button type="button" data-k="fold" aria-expanded="true">折り畳む</button><button type="button" data-k="hide" aria-pressed="false">窓を隠す</button><button type="button" data-k="pin" aria-pressed="false">位置を固定</button></div>
<p>処理の状態：<strong data-k="source">未取得（この窓から操作なし）</strong><br>演出の状態：<strong data-k="stage" role="status">待機</strong></p>
<div class="vpt-stage"><div class="vpt-window" data-k="window"><div class="vpt-title"><button type="button" data-k="handle" aria-label="窓を移動。矢印キーでも移動">窓を移動</button><button type="button" data-k="close">閉じる</button></div><div class="vpt-screen" data-k="screen" aria-label="情報演出の標本">
<div class="vpt-kicker">投影標本 01 / INFORMATION</div><strong data-k="headline">観測面を切り替える</strong><svg role="img" aria-label="同一データのサンプルグラフ" viewBox="0 0 292 58"><path d="M0 54H292M0 12H292" stroke="currentColor" opacity=".25"/><path d="M4 46L47 30 92 35 144 18 193 31 241 19 288 8" stroke="currentColor" stroke-width="2" fill="none"/></svg>
<small>表示用合成データ · 解析結果ではありません</small></div></div></div>
<h3>光学の比較</h3><p>実用モードは歪みゼロ。魚眼と周辺圧縮はキャンバスの変形近似です。回転・傾きの厳密な光学計算ではありません。</p>
<div class="vpt-controls">
<label>処理 <select data-k="optic"><option value="uniform">均一拡大・歪みゼロ</option><option value="compress">周辺圧縮</option><option value="fish">魚眼近似</option><option value="outline">輪郭強調</option></select></label>
<label>倍率 <input data-k="zoom" type="range" min="100" max="300" value="175"></label>
<label>歪み <input data-k="warp" type="range" min="0" max="70" value="30"></label>
<label>透明度 <input data-k="alpha" type="range" min="15" max="100" value="92"></label>
<label>形 <select data-k="shape"><option value="circle">円</option><option value="rect">矩形</option><option value="path">自由形状標本</option></select></label>
<label>サイズ <input data-k="size" type="range" min="45" max="140" value="92"></label>
<label><input data-k="tracking" type="checkbox"> ポインター追従（未選択＝固定）</label>
</div><p><button type="button" data-k="left">左にずらす</button> <button type="button" data-k="right">右にずらす</button> <button type="button" data-k="center">中央に戻す</button></p>
<canvas data-k="canvas" width="600" height="276" role="img" aria-label="拡大と歪みを比較するグリッドと文字列">標本：斜行する観測線、格子、文字列「観測面」</canvas>
<p data-k="lensStatus">固定 / 歪みゼロ</p>`;
 const q = key => root.querySelector('[data-k="'+key+'"]');
 const win=q('window'), screen=q('screen'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let pinned=false, folded=false, visible=true, offset=[0,0], animation=null, serial=0;
 const stage=text=>{q('stage').textContent=text};
 function stop(message='停止'){ serial++; animation?.cancel(); animation=null; stage(message); }
 function position(dX=0,dY=0) {
  if (!pinned && q('placement').value==='float') {
   const a=win.getBoundingClientRect();
   const x = Math.max(4-a.left,Math.min(innerWidth-4-a.right,dX));
   const y = Math.max(10-a.top,Math.min(innerHeight-10-a.bottom,dY));
   offset[0]+=x;offset[1]+=y;
  }
  win.style.translate=q('placement').value==='float'?offset[0]+'px '+offset[1]+'px':'none';
 }
 function apply() {
  win.dataset.placement=q('placement').value; win.dataset.palette=q('palette').value;
  win.dataset.width=q('width').value; win.dataset.border=q('border').value; screen.dataset.preset=q('preset').value;
  win.style.opacity=+q('opacity').value/100;
  q('headline').textContent=q('copy').value||'（無題）';
  q('durationValue').value=q('duration').value; q('strengthValue').value=q('strength').value;
  q('handle').disabled=pinned||q('placement').value!=='float'; position();
 }
 for(const name of ['placement','preset','palette','width','border','opacity','copy','duration','strength']) q(name).addEventListener('input',()=>{if(name==='placement') offset=[0,0]; apply()});
 function visibility(v,ret=false) {visible=v; win.hidden=!v; q('hide').setAttribute('aria-pressed',String(!v)); q('hide').textContent=v?'窓を隠す':'窓を表示';if(!v)stop('非表示');if(ret)q('hide').focus();}
 root.addEventListener('scouter:state', e => {
  const d=e.detail;
  if(d && typeof d.state==='string'){q('source').textContent=d.state.slice(0,100)+(typeof d.label==='string'?' / '+d.label.slice(0,60):'');}
 });
 q('hide').onclick=()=>visibility(!visible); q('close').onclick=()=>visibility(false,true);
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&win.contains(document.activeElement))visibility(false,true);});
 q('pin').onclick=()=>{pinned=!pinned;q('pin').textContent=pinned?'固定を解除':'位置を固定';q('pin').setAttribute('aria-pressed',String(pinned));apply()};
 q('fold').onclick=()=>{folded=!folded;screen.hidden=folded;q('fold').textContent=folded?'開く':'折り畳む';q('fold').setAttribute('aria-expanded',String(!folded));if(folded)stop('折り畳み')};
 q('stop').onclick=()=>stop();
 reduced.addEventListener?.('change',()=>{if(reduced.matches)stop('動き軽減により停止')});
 q('play').onclick=()=>{
  visibility(true); if(folded)q('fold').click();
  stop('表示'); if(reduced.matches||+q('strength').value===0||!screen.animate){stage('動きなし・表示');return;}
  const token=serial, power=+q('strength').value;
  animation=screen.animate([{transform:'translateY('+power*2+'px)',opacity:.48},{transform:'none',opacity:1}],{duration:+q('duration').value,easing:'ease-out'});
  stage('演出中'); animation.finished.then(()=>{if(token===serial)stage('演出終了（処理完了ではない）');}).catch(()=>{});
 };
 const handle=q('handle'); let drag=null;
 handle.addEventListener('pointerdown',e=>{if(handle.disabled||e.button!==0)return;drag=[e.pointerId,e.clientX,e.clientY];handle.setPointerCapture(e.pointerId)});
 handle.addEventListener('pointermove',e=>{if(!drag||drag[0]!==e.pointerId)return;position(e.clientX-drag[1],e.clientY-drag[2]);drag=[e.pointerId,e.clientX,e.clientY]});
 for(const event of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(event,()=>{drag=null});
 handle.addEventListener('keydown',e=>{const d={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];if(d){e.preventDefault();position(...d)}});
 window.addEventListener('resize',()=>{offset=[0,0];win.style.translate='none'});
 const c=q('canvas'), ctx=c.getContext('2d'), world=document.createElement('canvas'); world.width=c.width;world.height=c.height;
 const g=world.getContext('2d'),w=c.width,h=c.height;let x=w/2,y=h/2;
 g.fillStyle='#ebefe2';g.fillRect(0,0,w,h);g.strokeStyle='#a4baa9';g.lineWidth=1;
 for(let i=0;i<=w;i+=24){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();}
 for(let i=0;i<=h;i+=24){g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}
 g.fillStyle='#193b32';g.font='30px system-ui'; g.fillText('観測面 / FIELD',80,110); g.font='21px system-ui';g.fillText('12.5 m    レンズ試験文字',200,163);
 g.strokeStyle='#765229'; g.lineWidth=4;g.beginPath();g.moveTo(24,200);g.lineTo(552,43);g.stroke();
 const image=g.getImageData(0,0,w,h).data;
 function draw(){
  ctx.drawImage(world,0,0);const zoom=+q('zoom').value/100, r=+q('size').value, mode=q('optic').value, warp=+q('warp').value/100;
  q('warp').disabled=!['compress','fish'].includes(mode);
  ctx.save();ctx.beginPath();
  const form=q('shape').value;
  if(form==='circle')ctx.arc(x,y,r,0,2*Math.PI);
  else if(form==='rect')ctx.rect(x-r,y-r*.67,r*2,r*1.34);
  else{ctx.moveTo(x-r,y-r*.45);ctx.bezierCurveTo(x-r*.6,y-r*1.2,x+r*.6,y-r*.8,x+r,y-r*.25);ctx.bezierCurveTo(x+r*.8,y+r*.9,x-r*.6,y+r*.9,x-r,y+r*.22);ctx.closePath();}
  ctx.lineWidth=4;ctx.strokeStyle='#135c48';ctx.stroke();ctx.clip();ctx.globalAlpha=+q('alpha').value/100;
  if(warp>0&&q('warp').disabled===false){
   const box=document.createElement('canvas');box.width=box.height=r*2;
   const bc=box.getContext('2d'), tile=bc.createImageData(r*2,r*2);
   for(let j=0;j<r*2;j++)for(let i=0;i<r*2;i++){
    const dx=i-r,dy=j-r,dist=Math.min(1,Math.hypot(dx,dy)/r);
    const f=mode==='fish'?1+warp*dist*dist:1+warp*dist;
    const sx=Math.max(0,Math.min(w-1,Math.round(x+dx*f/zoom))), sy=Math.max(0,Math.min(h-1,Math.round(y+dy*f/zoom)));
    const p=(j*r*2+i)*4,s=(sy*w+sx)*4;
    tile.data[p]=image[s];tile.data[p+1]=image[s+1];tile.data[p+2]=image[s+2];tile.data[p+3]=255;
   }
   bc.putImageData(tile,0,0);ctx.drawImage(box,x-r,y-r);
  } else {
   if(mode==='outline')ctx.filter='contrast(1.5)';
   ctx.translate(x,y);ctx.scale(zoom,zoom);ctx.drawImage(world,-x,-y);
  }
  ctx.restore();
  q('lensStatus').textContent=(q('tracking').checked?'追従':'固定')+' / '+zoom.toFixed(2)+' 倍 / '+(q('warp').disabled||!warp?'歪みゼロ':'歪み '+q('warp').value);
 }
 for(const k of ['optic','zoom','warp','alpha','shape','size','tracking'])q(k).addEventListener('input',draw);
 function shift(delta){x=Math.max(35,Math.min(w-35,x+delta));draw();}
 q('left').onclick=()=>shift(-36);q('right').onclick=()=>shift(36);q('center').onclick=()=>{x=w/2;y=h/2;draw()};
 c.addEventListener('pointermove',e=>{if(!q('tracking').checked||e.pointerType==='touch')return;const a=c.getBoundingClientRect();x=(e.clientX-a.left)*w/a.width;y=(e.clientY-a.top)*h/a.height;draw()});
 apply(); draw();
};
})();
