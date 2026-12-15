from pathlib import Path
import sys
p=Path(sys.argv[1] if len(sys.argv)>1 else '.')
(p/'owner').mkdir(exist_ok=True)
get=lambda f:(p/f).read_text(encoding='utf-8')
base='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scouter Studio | VPL</title><style>'
def write(name,html): (p/'owner'/name).write_text(html,encoding='utf-8')
h=get('portal/portal.css')
js='\n'.join(get(x) for x in ['engine/scouter-engine.js','theater/theater.js','portal/portal.js'])
write('Scouter-Studio.html',base+h+get('theater/theater.css')+'</style></head><body><noscript><p>操作にはJavaScriptが必要です。静的版 <strong>Scouter-Studio-Static.html</strong> を開いてください。</p></noscript>'+get('portal/frame.html')+'<script>'+js+'</script></body></html>')
extra=(p/'portal/static-extra.html').read_text() if (p/'portal/static-extra.html').exists() else ''
write('Scouter-Studio-Static.html',base+h+'</style></head><body>'+get('portal/static.html')+extra+'</body></html>')
