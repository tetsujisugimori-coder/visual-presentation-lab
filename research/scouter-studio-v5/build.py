from pathlib import Path
import re
p=Path(__file__).parent
s=(p/'v4.html').read_text()
s=s.replace('<title>Scouter Studio V4','<title>Scouter Studio V5',1).replace('<h1>Scouter Studio V4','<h1>Scouter Studio V5',1)
s=re.sub(r'<h1>Scouter Studio[^<]*(?:<[^>]+>[^<]*</[^>]+>)?</h1>', '<h1>Scouter Studio V5</h1>',s,count=1)
s=s.replace('Scouter-Studio-V4-Static.html','Scouter-Studio-V5-Static.html',1)
s=s.replace('<section id="r1">','<p><a href="#v5">第5次：配置と警告</a> ｜ <a href="#v5extras">編集・幕間リスト</a> ｜ <a href="#r9">読み取り評価</a></p><section id="r1">',1)
s=s.replace('<section id="v2-theater">',(p/'panel.html').read_text()+'<section id="v5extras" aria-label="演出編集・幕間リスト"></section><p>以下は固定V4由来の比較標本。第5次の警告・実処理とは独立した系統です。</p><section id="v2-theater">',1)
s=s.replace('<section id="r9">','<section id="r9">'+(p/'eval5.html').read_text(),1)
s=s.replace('</html>','<script>'+ '\n'.join((p/f).read_text() for f in ('core.js','extras.js','ui.js','eval5.js'))+'</script></html>')
(p/'Scouter-Studio-V5.html').write_text(s)
