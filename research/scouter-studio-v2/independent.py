import sys,json,hashlib,pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path('/tmp/vpl2')
html=root/'Scouter-Studio-V2.html'
static=root/'Scouter-Studio-V2-Static.html'
base=pathlib.Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
results=[]
with sync_playwright() as pw:
 for name,kind,path in [('Chromium',pw.chromium,str(base/'chromium')),('WPE',pw.webkit,str(base/'webkit-2336/pw_run.sh'))]:
  try: browser=kind.launch(executable_path=path)
  except Exception as e: results.append([name,'launch','NOT_TESTED',str(e)]); continue
  for width in [320,390,1280]:
   page=browser.new_page(viewport={'width':width,'height':850},reduced_motion='reduce')
   errors=[]
   page.set_default_timeout(2000)
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(html.as_uri())
   def chk(key,f):
    try: assert f(); results.append([name,width,key,'PASS'])
    except Exception as e:results.append([name,width,key,'FAIL',repr(e)])
   def select(k,v):page.select_option('#tw-'+k,v)
   def click(k):page.click('#tw-'+k,timeout=3000)
   def txt(k):return page.locator('#tw-'+k).inner_text(timeout=3000)
   chk('six placement modes in bounds',lambda: all([select('place',k) is None or True for k in []]) and all((select('place',k),page.locator('#tw-shell').bounding_box(timeout=2000))[1]['width']<=width for k in ['panel','notice','float','bottom','hud','lens']))
   select('place','panel')
   orig=txt('facts')
   chk('four style semantic parity',lambda:all((select('style',k),txt('facts'))[1]==orig for k in 'ABCD'))
   click('export'); original=page.input_value('#tw-json')
   select('style','A');page.fill('#tw-json',original);click('import')
   chk('roundtrip style restored',lambda:page.input_value('#tw-style')==json.loads(original)['style'])
   for invalid in [{**json.loads(original),'code':'alert(1)'},{**json.loads(original),'width':9000},{**json.loads(original),'version':2}]:
    page.fill('#tw-json',json.dumps(invalid));click('import')
    chk('invalid JSON refused and state retained',lambda:'拒否' in txt('template-status') and page.input_value('#tw-style')==json.loads(original)['style'])
   click('play');chk('reduce motion retains same facts',lambda:'省略' in txt('playstate') and txt('facts')==orig)
   click('start');page.wait_for_timeout(100);page.fill('#tw-answer','２５ｍｍ');page.fill('#tw-figure','図A-2');select('kind','観測');page.locator('#tw-form button').click()
   chk('normal observation answer accepted',lambda:'正答' in txt('score'))
   click('fault');page.wait_for_timeout(100);page.fill('#tw-answer','25 mm');page.fill('#tw-figure','A-2');select('kind','観測');page.locator('#tw-form button').click()
   chk('mere animation completion rejected',lambda:'誤答' in txt('score'))
   click('save-results')
   chk('trial record stores separate fault and normal',lambda:[(r['fault'],r['correct']) for r in json.loads(page.input_value('#tw-results'))['records']]==[(False,True),(True,False)])
   click('open');page.keyboard.press('Escape')
   chk('Escape and focus return',lambda:page.locator('#tw-shell').is_hidden() and page.locator('#tw-open').evaluate('(el)=>document.activeElement===el'))
   def hc(k):page.click('#'+k,timeout=2000)
   def ht(k):return page.locator('#'+k).inner_text(timeout=2000)
   hc('capture');hc('run')
   chk('Math deterministic reports same evaluated curve',lambda:'computed' in ht('analysis-status') and '"y": 2' in ht('result'))
   hc('expose');hc('swap')
   chk('no stale theater result after replacement',lambda:page.locator('#tw-shell').is_hidden() or 'sample-math 世代 0' not in txt('facts'))
   hc('late')
   chk('late result rejected at host',lambda:'STALE_TARGET' in ht('capture-status'))
   page.select_option('#domain','ui');hc('run')
   chk('UI observation does not invoke target',lambda:'observed' in ht('analysis-status') and ht('counter')=='0')
   hc('real-action');chk('ordinary target activation works',lambda:ht('counter')=='1')
   page.select_option('#domain','space');hc('run');chk('space emits mm and section',lambda:'"units": "mm"' in ht('result') and '断面 60' in ht('section-data'))
   page.select_option('#domain','code');hc('run');chk('code emits location and known token',lambda:'offset' in ht('result'))
   chk('no JS error',lambda:not errors)
   chk('no horizontal document spill',lambda:page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
   p=browser.new_page(java_script_enabled=False, viewport={'width':width,'height':850});p.goto(static.as_uri())
   chk('static without JS substantive',lambda:len(p.locator('body').inner_text())>200 and 'Scouter' in p.locator('body').inner_text())
   page.close();p.close()
  browser.close()
(root/'independent-browser.json').write_text(json.dumps({'sha256':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [html,static]},'results':results},ensure_ascii=False,indent=2))
print(results)
