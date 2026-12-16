(()=>{
const api=globalThis.ScouterMathV6,{workId,targetId,generation,url}=api.source;
const input=document.getElementById('v6Time'),out=document.getElementById('v6MathOut');
document.getElementById('v6Source').href=url;
document.getElementById('v6Read').onclick=()=>{
 const x=api.read({workId,targetId,generation,bTime:input.valueAsNumber});
 out.textContent=x.ok?'A '+x.A.timeSec+' 秒：'+x.A.y.toFixed(3)+' ／ B '+x.B.timeSec+' 秒：'+x.B.y.toFixed(3)+' ／ 差 '+x.deltaY.toFixed(3)+'（'+x.A.units+'）｜'+x.formula+'｜固定モデル計算、ライブ未確認':'取得拒否：'+x.reason;
};
})();
