from pathlib import Path
p=Path(__file__).parent
r=lambda f:(p/f).read_text()
s=r('baseline/Scouter-Studio-V5.html')
for f in ('core.js','panel.html','ui.js','extras.js'):
 baseline=r('baseline/'+f)
 assert s.count(baseline)==1,(f,s.count(baseline))
 s=s.replace(baseline,r(f),1)
s=s.replace('Scouter Studio V5','Scouter Studio V6').replace('Scouter-Studio-V5-Static.html','Scouter-Studio-V6-Static.html').replace('第5次：配置と警告','第6次：配置と警告')
section='''<section id="v6math"><h2>Math-Art固定データ：薄明の吊橋</h2><p>実作品の固定式から計算した主索の中央。通信しない読み取り専用であり、映像・実物の測定とは別です。</p><label>B時刻（秒） <input id="v6Time" type="number" min="0" max="9.99" step=".25" value="5"></label> <button id="v6Read">A/Bを読み取る</button><output id="v6MathOut" aria-live="polite"></output><p><a id="v6Source" href="https://github.com/tetsujisugimori-coder/Math-Art-Lab/pull/88">固定式の出典</a></p></section><section id="v6study"></section>'''
s=s.replace('<section id="v5extras"',section+'<section id="v5extras"',1)
js=r('math-data.js')+r('math-ui.js')+((p/'study.js').read_text() if (p/'study.js').exists() else '')
s=s.replace('</html>','<script>\n'+js+'\n</script></html>',1)
(p/'Scouter-Studio-V6.html').write_text(s)
