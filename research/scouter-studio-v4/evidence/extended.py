from pathlib import Path
from playwright.sync_api import sync_playwright
import json,datetime,hashlib
f=Path('/tmp/vpl4/repo/research/scouter-studio-v4/Scouter-Studio-V4.html')
base=Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
records=[]
with sync_playwright() as pw:
 for eng,engine,bin in [('Chromium',pw.chromium,base/'chromium'),('WPE',pw.webkit,base/'webkit-2336/pw_run.sh')]:
  br=engine.launch(executable_path=str(bin)); p=br.new_page(viewport={'width':844,'height':390}); p.goto(f.as_uri())
  def e(k):return p.locator('#ed-'+k)
  def a(k):return p.locator('#vpl-art-'+k)
  def ck(name,test):
   try: assert test();rec=(eng,br.version,name,'PASS',None)
   except Exception as ex: rec=(eng,br.version,name,'FAIL',repr(ex))
   records.append(rec)
  def queue():
   e('warn').click();e('level').select_option('action');e('warn').click()
   assert '重大警告' in e('notice').inner_text()
   e('unwarn').click();assert '操作要求' in e('notice').inner_text()
   e('unwarn').click();return e('notice').is_hidden()
  ck('critical is not hidden by queued action; explicit clear surfaces next',queue)
  def anyinfo():
   e('level').select_option('critical');e('warn').click();e('start').click();e('complete').click()
   assert '41 mm' in e('truth').inner_text() and '重大警告' in e('notice').inner_text()
   return '⚠' in a('banner').inner_text() and a('card').is_hidden()
  ck('result arrives during warning without dismissing critical or showing art',anyinfo)
  def land():
   return p.evaluate('innerWidth===844 && innerHeight===390 && document.documentElement.scrollWidth<=innerWidth')
  ck('landscape-size 844×390 no browser viewport overflow',land)
  br.close()
p=Path('/tmp/v4review/extended.json')
p.write_text(json.dumps({'time':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'records':records},ensure_ascii=False,indent=2))
print(*records,sep='\n')
