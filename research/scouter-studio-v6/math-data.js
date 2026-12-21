(function (root, make) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.ScouterMathV6 = make();
})(globalThis, function () {
  'use strict';
  const freeze = Object.freeze;
  const source = freeze({
    workId:'twilight-catenary', title:'薄明の吊橋', targetId:'twilight-catenary-main-cable',
    elementId:'twilight-catenary-main-cable-1', partId:'suspension', part:'手前の懸垂線',
    generation:'f3a2dc1d84fc689c7de06c2ffa700d8bfdd0c7ce', workBlob:'c185a7642fb67722598663202a963124af0216bc',
    evaluatorBlob:'44623fa899d8c625e507ed6851fb22fe69c407db',
    url:'https://github.com/tetsujisugimori-coder/Math-Art-Lab/blob/f3a2dc1d84fc689c7de06c2ffa700d8bfdd0c7ce/research/formula-analysis/phase4-works.js',
    units:'作品座標・下向きが正', durationSec:10
  });
  const formula = 'a=330+59 cos(2πt/10); y=94+a(cosh(254/a)−cosh((x−380)/a))';
  const reject = reason => freeze({ok:false,reason});
  function read(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reject('INVALID_REQUEST');
    const {workId,targetId,generation,aTime=0,bTime=5,x=380}=input;
    if (workId!==source.workId || targetId!==source.targetId) return reject('WRONG_TARGET');
    if (generation!==source.generation) return reject('WRONG_GENERATION');
    const validTime = t => Number.isFinite(t) && t>=0 && t<10;
    if (!validTime(aTime)||!validTime(bTime)||!Number.isFinite(x)||x<126||x>634) return reject('OUT_OF_RANGE');
    function sample(timeSec) {
      const a=330+59*Math.cos(2*Math.PI*timeSec/10);
      const y=94+a*(Math.cosh(254/a)-Math.cosh((x-380)/a));
      return freeze({timeSec,x,y,a,units:source.units,status:'FIXED_MODEL_COMPUTATION'});
    }
    const A=sample(aTime),B=sample(bTime);
    return freeze({ok:true,classification:'REAL_ARTWORK_FIXED_MODEL_DERIVATION',source,formula,A,B,deltaY:B.y-A.y,
      certainty:'計算値（数値近似）。実測・ライブ描画との同期・現在の編集状態はいずれも未確認。'});
  }
  return freeze({source,read});
});

