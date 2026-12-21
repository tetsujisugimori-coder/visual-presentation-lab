from pathlib import Path
p=Path(__file__).parent
s=(p/'baseline/ui.js').read_text()
s=s.replace("globalThis.ScouterV5Core","globalThis.ScouterV6Core").replace("let settings=base()","let moves=0;\nlet settings=base()").replace("const isDock=r=>!settings.locked&&(r.mode==='dock'||r.fallback!==null);","const isDock=r=>r.docked;").replace("previous=r;","if(previous&&(previous.docked!==r.docked||(!r.docked&&Math.hypot(previous.x-r.x,previous.y-r.y)>2)))moves++;previous=r;")
s=s.replace("const lines=['fixed','free','follow','dock','avoid','hybrid'].map((m,i)=>'ABCDEF'[i]+' '+row(C.layout({...args,locked:false,previous:null,mode:m})).map((v,n)=>n?v+'%':v).join(' ／ '));","""const rows=['fixed','free','follow','dock','avoid','hybrid'].map((m,i)=>{const k=C.layout({...args,locked:false,previous:null,mode:m}), a=row(k);return {mode:m,label:'ABCDEF'[i],targetCover:a[1],actionCover:a[2],occupancy:Math.round(100*k.w*k.h/(W*H)),docked:k.docked}});
 const lines=rows.map(k=>k.label+' '+(k.docked?'枠外の下部':'枠内を重畳')+' ／ '+k.targetCover+'% ／ '+k.actionCover+'%');
 document.dispatchEvent(new CustomEvent('v6:metrics',{detail:{rows,actions,moves}}));""")
s=s.replace("$('control').onclick=()=>set($('task'),'主操作 '+(++actions)+' 回');","$('control').onclick=()=>{set($('task'),'主操作 '+(++actions)+' 回');renderLayout();};")
s=s.replace("if(settings.locked)return;settings.x","if(settings.locked||previous?.docked)return;settings.x")
s=s.replace("generation++;scope={...scope,generation,processId:'p'+generation};runtime.reset(scope);last=null;","const next={...scope,generation:generation+1,processId:'p'+(generation+1)};const out=runtime.reset(next);if(!out.ok){set($('event'),'拒否：'+out.reason);return;}generation++;scope=next;last=null;")
s=s.replace("runtime.dismiss(w.id)","runtime.dismiss(w.id,scope)")
s=s.replace("new ResizeObserver(renderLayout).observe(stage);","""$('audit').onclick=()=>{$('event').textContent=runtime.history().map(r=>r.order+': '+r.kind+'／世代 '+r.generation+'／'+(r.warningId??'-')).join(' ｜ ');};
new ResizeObserver(renderLayout).observe(stage);
visualViewport?.addEventListener('resize',renderLayout);
window.addEventListener('resize',renderLayout);""")
s=s.replace("s.activeWarning?names", "s.integrityFault?'重大：警告受付の上限。情報の完全性を確認できません。停止中。':s.activeWarning?names").replace("warningCount:s.warnings.length","warningCount:s.warnings.length+Number(Boolean(s.integrityFault))")
# The guarded display modes reserve a separate dock even when locked.
(p/'ui.js').write_text(s)
h=(p/'baseline/panel.html').read_text().replace('配置・警告の比較｜第5次','配置・警告の比較｜第6次').replace('<p id="v5event"></p>','<button id="v5audit">警告来歴を表示</button><p id="v5event" role="status"></p>').replace('#v5warn ol{margin:0}','#v5warn ol{margin:0} #v5dock{padding-bottom:env(safe-area-inset-bottom)} #v5event{overflow-wrap:anywhere}')
(p/'panel.html').write_text(h)
