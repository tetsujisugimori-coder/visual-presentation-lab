(()=>{'use strict';
const $=id=>document.getElementById('v5eval'+id),records=[];let pending=null;
const mode=()=>document.getElementById('v5mode').value;
const hybrid=()=>document.getElementById('v5hybrid').value;
const output=t=>{$('Status').textContent=t;};
function finish(reason){
 if(!pending){output('計測を先に開始してください。');return}
 const values=['Value','Unit','Source'].map(k=>$(k).value.trim());
 if(reason==='answered'&&(mode()!==pending.mode||hybrid()!==pending.hybrid))reason='mode-changed';
 if(reason==='answered'&&values.some(v=>!v)){output('未入力があります。回答または中断を選んでください。');return}
 const correct=reason==='answered'?[values[0]==='41',values[1].toLowerCase()==='mm',values[2].toUpperCase()==='C-3']:null;
 const rate=reason==='answered'&&$('Rating').value?Number($('Rating').value):null;
 records.push({...pending,durationMs:Math.round(performance.now()-pending.at),reason,correct,rating:rate});
 delete records.at(-1).at;pending=null;output(correct?'回答を記録：'+correct.filter(Boolean).length+'/3。主観評定 '+(rate??'未評価'):'中断を記録：'+reason+'。採点外。');
}
$('Start').onclick=()=>{if(pending){output('進行中です。先に回答か中断を選んでください。');return}
 for(const k of ['Value','Unit','Source','Rating'])$(k).value='';
 pending={number:records.length+1,mode:mode(),hybrid:hybrid(),width:innerWidth,height:innerHeight,at:performance.now()};
 output('計測中。読み取り・移動・入力を含みます。');
};
$('Submit').onclick=()=>finish('answered');$('Stop').onclick=()=>finish('skipped');
$('Export').onclick=()=>{$('Json').value=JSON.stringify({version:1,fixture:'sample-a',participant:'unverified',records},null,2);};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)finish('page-hidden')});
})();
