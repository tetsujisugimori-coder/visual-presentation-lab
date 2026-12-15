from pathlib import Path
import json
p=Path(__file__).resolve().parent
v=p.parent/'scouter-studio-v3'
op=(v/'Scouter-Studio-V3.html').read_text()
old_ev=(v/'eval.html').read_text()
assert old_ev in op
op=op.replace(old_ev,(p/'eval.html').read_text(),1)
a=op.index('function setupEvaluation'); b=op.index('setupTimeline();setupEvaluation();',a)
op=op[:a]+(p/'eval.js').read_text()+'\n'+op[b:]
op=op.replace('<section id="timeline-v3">',(p/'editor.html').read_text()+(p/'intermission.html').read_text()+'<section id="timeline-v3">',1)
op=op.replace('<h3>演出タイムライン</h3>','<h3>第3次：演出タイムライン（比較用）</h3>')
op=op.replace('setupTimeline();setupEvaluation();','setupTimeline();setupEvaluation();\n'+'\n'.join((p/x).read_text() for x in ['editor-core.js','math-art-pinned.js','intermission.js','editor-ui.js'])+'\nsetupIntermission();setupEditorV4();')
op=op.replace('Scouter Studio V3','Scouter Studio V4').replace('Scouter-Studio-V3-Static.html','Scouter-Studio-V4-Static.html').replace('<sup>V3</sup>','<sup>V4</sup>').replace('第3次・オフライン標本','第4次・オフライン標本').replace("version:'V3'","version:'V4'")
op=op.replace('<nav aria-label="9工房">','<nav aria-label="第4次の主な入口"><a href="#editor-v4">演出エディター</a><a href="#vpl-art">幕間「閑話休題」</a><a href="#r9">読み取り比較</a></nav><nav aria-label="9工房">')
(p/'Scouter-Studio-V4.html').write_text(op)
old=(v/'Scouter-Studio-V3-Static.html').read_text()
a=old.index('<body') if '<body' in old else old.index('<main>')
heading=old[:a].replace('V3','V4')
(p/'Scouter-Studio-V4-Static.html').write_text(heading+(p/'static-fragment.html').read_text())
