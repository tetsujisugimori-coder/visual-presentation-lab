function setupWindow(root=document) {
  const by=k=>root.querySelector('#tw-'+k), one=(k,f)=>by(k).addEventListener('click',f);
  if(!by('shell') || by('shell').dataset.ready)return;
  by('shell').dataset.ready='1';
  const shell=by('shell'),card=by('card'),fields=['place','style','size','pad','width','alpha','ms','side'];
  const initial=Object.freeze({version:1,place:'panel',style:'A',size:20,pad:16,width:480,alpha:100,ms:0,side:'end'});
  const enums={place:['panel','notice','float','bottom','hud','lens'],style:['A','B','C','D'],side:['start','end']};
  const bounds={size:[16,32],pad:[8,28],width:[240,720],alpha:[65,100],ms:[0,1800]};
  const allowed=x=>x&&Object.getPrototypeOf(x)===Object.prototype&&x.version===1&&Object.keys(x).length===9&&fields.every(k=>enums[k]?enums[k].includes(x[k]):Number.isInteger(x[k])&&x[k]>=bounds[k][0]&&x[k]<=bounds[k][1]);
  const get=()=>Object.fromEntries([['version',1],...fields.map(k=>[k,enums[k]?by(k).value:Number(by(k).value)])]);
  let config=initial,anim=null, trial=null,step=0,opener=null; const records=[];
  function draw(){shell.className='tw-'+config.place+(config.side==='start'?' tw-start':'');card.dataset.style=config.style;['size','pad','width','alpha'].forEach(k=>shell.style.setProperty('--tw-'+k,config[k]/(k==='alpha'?100:1)+(k==='alpha'?'':'px')));}
  function load(x){config=Object.freeze({...x});fields.forEach(k=>by(k).value=x[k]);draw();}
  function stop(label='演出停止中'){if(anim){anim.cancel();anim=null;} by('playstate').textContent=label;}
  function show(trigger){if(trigger)opener=trigger; shell.hidden=false;card.hidden=false;by('fold').setAttribute('aria-expanded','true');}
  function stamp(packet){by('head').textContent=packet.title;by('facts').textContent=packet.text;}
  function cancelTrial(){if(trial){trial=null;by('score').textContent='表示条件が変わったので課題を取り消しました。';}}
  const sample=(v,fault=false)=>({title:fault?'参考値':'観測値',text:`${v} mm\n状態：${fault?'合成':'観測'}\n根拠：図${v===25?'A':'B'}-2\n処理状態：${fault?'確認前':'表示済み'}（架空の標本）`});
  one('open',()=>{show(by('open'));shell.focus();});
  function close(){cancelTrial();stop();shell.hidden=true;(opener||by('open')).focus();}
  one('close',close);shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
  one('fold',()=>{cancelTrial();card.hidden=!card.hidden;by('fold').setAttribute('aria-expanded',String(!card.hidden));});
  one('stop',()=>stop());
  one('play',()=>{cancelTrial();show(by('play'));stop(); if(!config.ms||window.matchMedia('(prefers-reduced-motion: reduce)').matches||!card.animate){stop('演出省略（情報は表示済み）');return;}
    by('playstate').textContent='演出再生中';const a=card.animate([{transform:'translateY(4px)'},{transform:'translateY(0px)'}],config.ms);anim=a;
    a.onfinish=()=>{if(anim===a){anim=null;by('playstate').textContent='演出終了（証拠判定とは別）';}};});
  for(const k of fields)by(k).addEventListener('change',()=>{cancelTrial();const x=get();if(allowed(x)){stop();load(x);by('template-status').textContent='編集案を反映';}else{load(config);by('template-status').textContent='設定範囲を確認してください';}});
  one('reset',()=>{cancelTrial();stop();load(initial);});one('export',()=>{by('json').value=JSON.stringify(config,null,2);});
  one('import',()=>{try{const raw=by('json').value;if(raw.length>2048)throw Error();const x=JSON.parse(raw);if(!allowed(x))throw Error();cancelTrial();stop();load(x);by('template-status').textContent='復元済み。固定テンプレートは変更していません。';}catch{by('template-status').textContent='不正な設定を拒否。現在の表示を維持しました。';}});
  by('order').addEventListener('change',()=>{step=0;cancelTrial();});
  function ready(fault){
    const order=Number(by('order').value), pairing=[['A','B'],['B','A'],['A','B'],['B','A']][order], idx=step%2;
    const v=fault?25:((order<2)===(idx===0)?25:52);
    const style=fault?'D':pairing[idx]; if(!fault)step++;
    stop(fault?'演出終了（証拠判定とは別）':'演出なし（強度0）');load({...initial,style});show();stamp(sample(v,fault));
    by('form').reset();const state={v,style,fault,order,index:idx+1,start:null,clicks:0};trial=state;
    by('score').textContent='表示された値・単位、根拠、状態を入力してください。';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{if(trial===state)state.start=performance.now();}));
  }
  one('start',()=>ready(false));one('fault',()=>ready(true));
  by('form').addEventListener('click',()=>{if(trial)trial.clicks++;});
  by('form').addEventListener('submit',e=>{e.preventDefault();if(!trial||trial.start===null){by('score').textContent='先に課題を表示してください。';return;}
    const {v,style,fault,order,index,start,clicks}=trial;trial=null;
    const input=by('answer').value.normalize('NFKC').trim().replace(/\s/g,'').toLowerCase();
    const checks={valueAndUnit:input===v+'mm',figure:by('figure').value.normalize('NFKC').trim().toUpperCase().replace(/^図/,'')===(v===25?'A-2':'B-2'),state:by('kind').value===(fault?'合成':'観測')};
    const correct=Object.values(checks).every(Boolean);const elapsedMs=Math.round(performance.now()-start);
    records.push({style,fault,order,index,checks,correct,elapsedMs,formClicks:clicks,opinion:by('opinion').value,viewport:[innerWidth,innerHeight],template:config});
    by('score').textContent=`${correct?'正答':'誤答'}：値と単位 ${checks.valueAndUnit?'○':'×'}／根拠 ${checks.figure?'○':'×'}／状態 ${checks.state?'○':'×'}、${elapsedMs} ms`;
  });
  one('save-results',()=>{by('results').value=JSON.stringify({version:1,timeBasis:'double-rAF; approximate visible opportunity',participants:'local self-report; not authenticated',records},null,2);});
  load(initial);stamp(sample(25));return Object.freeze({show,close,present(packet){cancelTrial();if(!packet||typeof packet.title!=='string'||typeof packet.text!=='string')throw new TypeError('display packet');stamp(packet);}});
}
