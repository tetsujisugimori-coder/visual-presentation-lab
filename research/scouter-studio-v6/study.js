(() => {
  'use strict';
  const root = document.getElementById('v6study');
  if (!root) return;
  const modes = ['固定','自由移動','対象追従','下部ドッキング','自動回避','複合'];
  const uses = ['業務・警告監視','数式解析','プログラミング','3D造形・CAD','歴史体験・鑑賞','スマートフォン'];
  const axes = ['視認性','理解速度','理解精度','記憶定着','注意誘導','没入感','印象形成','操作負担','信頼性','表現適合性','警告認識','美的魅力','疲労'];
  const options = values => values.map((s,i) => '<option value="'+i+'">'+s+'</option>').join('');
  root.innerHTML = '<h3>配置方式比較・人による評価票</h3><p>同一場面の幾何測定。遮蔽は重なり面積であり、操作不能や読みにくさの実測ではありません。</p><p id="v6metricSummary">機械測定未受信</p><ul id="v6metricRows"></ul><p>配置と警告で、同じ画面・対象・警告条件のままA/Bを比較します。各試行で結果の値（単位込み）、根拠、重大警告の有無を探してください。操作は下の票に転記します。</p><p><label>用途 <select id="v6use">'+options(uses)+'</select></label> <label>A方式 <select id="v6a">'+options(modes)+'</select></label> <label>B方式 <select id="v6b">'+options(modes)+'</select></label> <label>提示順 <select id="v6order"><option>AB</option><option>BA</option></select></label></p><p><label>演出方式・課題ID（個人情報不要） <input id="v6task" maxlength="64"></label></p><p>開始するまでデータは収集しません。ページを閉じると消えます。外部送信なし。</p><p><button id="v6start" type="button">同意して試行開始</button> <button id="v6finish" type="button">試行を記録</button> <button id="v6interrupt" type="button">中断を記録</button> <button id="v6clear" type="button">手元の記録を消去</button></p><p id="v6studyStatus" role="status">人による評価は未実施。</p><p><label>読取：値（単位込み） <input id="v6answer" maxlength="64"></label> <label>読取：根拠 <input id="v6source" maxlength="100"></label> <label>重大警告 <select id="v6noticed"><option value="">未回答</option><option>認識した</option><option>認識しなかった</option><option>該当なし</option></select></label></p><details><summary>評価軸（任意、空欄は未評価）</summary><p>1: 低い、5: 高い。負担と疲労では5が高負担です。理解速度・精度の評点は自己評価です。</p>'+axes.map((s,i)=>'<label>'+s+' <select id="v6rating'+i+'"><option value="">未評価</option>'+[1,2,3,4,5].map(n=>'<option>'+n+'</option>').join('')+'</select></label> ').join('')+'</details><p><label>比較票 JSON（必要なら手動コピー） <textarea id="v6studyJSON" rows="5" readonly></textarea></label></p>';
  const e = id => root.querySelector('#v6'+id);
  e('b').value = '3';
  const fields = ['use','a','b','order','task'];
  const counts = {actions:null,moves:null};
  let run = null, rows = [], position = 0;
  const number = v => typeof v==='number' && Number.isFinite(v) ? v : null;
  function showMetrics(ev) {
    const d = ev.detail || {};
    const data = Array.isArray(d.rows) ? d.rows : [];
    counts.actions = number(d.actions); counts.moves = number(d.moves);
    e('metricRows').replaceChildren(...data.slice(0,6).map(r => {
      const li = document.createElement('li');
      const fmt = x => number(x) === null ? '未計測' : String(Math.round(x*1000)/1000);
      li.textContent = String(r.mode)+': 対象遮蔽 '+fmt(r.targetCover)+'／主操作遮蔽 '+fmt(r.actionCover)+'／占有 '+fmt(r.occupancy)+(r.docked?'（退避・ドッキング）':'');
      return li;
    }));
    e('metricSummary').textContent = 'イベント受信時点の操作 '+(counts.actions??'未計測')+'／移動 '+(counts.moves??'未計測')+'。比較値の単位は配置工房の凡例を参照。';
  }
  document.addEventListener('v6:metrics',showMetrics);
  function delta(after,before) { return after!==null && before!==null && after>=before ? after-before : null; }
  function clearInputs() { for(const x of ['answer','source','noticed',...axes.map((_,i)=>'rating'+i)]) e(x).value=''; }
  function refresh(message) {
    for (const f of fields) e(f).disabled = run!==null || rows.length>0;
    e('start').disabled = run!==null || position>=2;
    e('finish').disabled = e('interrupt').disabled = run===null;
    e('studyStatus').textContent = message;
    e('studyJSON').value = rows.length ? JSON.stringify({schema:'scouter-v6-study/1',classification:'participant_self_recorded',trials:rows},null,2) : '';
  }
  e('start').onclick = () => {
    if(e('a').value===e('b').value) { refresh('異なる方式を選んでください。'); return; }
    clearInputs();
    const order = e('order').value==='AB' ? 'AB':'BA', arm=order[position];
    run = {arm, mode:modes[Number(e(arm.toLowerCase()).value)], use:uses[Number(e('use').value)], task:e('task').value.trim()||null, order, t:performance.now(), counts:{...counts}, viewport:[innerWidth,innerHeight], reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
    refresh(arm+'：'+run.mode+'。配置工房を指定方式にし、結果と警告を確認してください。');
  };
  function finish(interrupted,reason) {
    if(!run) return;
    const {t,counts:before,...rest}=run;
    const elapsed=Math.round(performance.now()-t);
    rows.push({...rest,status:interrupted?'interrupted':e('answer').value.trim()&&e('source').value.trim()?'self_recorded':'unanswered',
      interruptionReason:reason, elapsedMs:interrupted?null:elapsed,
      actions:delta(counts.actions,before.actions),moves:delta(counts.moves,before.moves),
      answer:interrupted?null:e('answer').value.trim()||null, source:interrupted?null:e('source').value.trim()||null, warning:interrupted?null:e('noticed').value||null,
      ratings:Object.fromEntries(axes.map((s,i)=>[s,!interrupted&&e('rating'+i).value ? Number(e('rating'+i).value):null]))});
    run=null; position++; clearInputs();
    refresh(position===2?'両枠を記録。未回答・中断を含みます。':'1枠を記録。次の試行を開始できます。');
  }
  e('finish').onclick=()=>finish(false,null);
  e('interrupt').onclick=()=>finish(true,'participant');
  document.addEventListener('visibilitychange',()=>{if(document.hidden) finish(true,'page_hidden');});
  e('clear').onclick=()=>{run=null;rows=[];position=0;clearInputs();refresh('手元の記録を消去しました。');};
  refresh('人による評価は未実施。');
})();
