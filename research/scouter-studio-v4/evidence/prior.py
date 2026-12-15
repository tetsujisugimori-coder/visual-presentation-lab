import json, pathlib, subprocess, hashlib, datetime, sys
from playwright.sync_api import sync_playwright
root=pathlib.Path('/tmp/v4review')
base=pathlib.Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
run=sys.argv[1] if len(sys.argv)>1 else 'independent-browser'
args=sys.argv[2:]
pages=[root/'Scouter-Studio-V3.html',root/'Scouter-Studio-V3-Static.html']
records=[]
facts={'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'files':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in pages},'results':records}
def verify(engine,width,title,f):
 try: assert f(); result=['PASS']
 except Exception as e: result=['FAIL',repr(e)]
 records.append([engine,width,title,*result])
def exists(page,sel):return page.locator(sel).count()>0
with sync_playwright() as pw:
 for kind,b in [('Chromium',pw.chromium),('WPE',pw.webkit)]:
  path=base/('chromium' if kind=='Chromium' else 'webkit-2336/pw_run.sh')
  try: br=b.launch(executable_path=str(path))
  except Exception as e:records.append([kind,None,'launch','NOT_TESTED',str(e)]);continue
  facts[kind]=br.version
  for width in [390,1280]:
   p=br.new_page(viewport={'width':width,'height':860})
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(1800);p.goto(pages[0].as_uri())
   def ck(title,f):verify(kind,width,title,f)
   ck('nine workshop routes',lambda:all(exists(p,'#r'+str(i)) for i in range(1,10)))
   ck('no viewport overflow',lambda:p.evaluate("document.documentElement.scrollWidth <= innerWidth"))
   if exists(p,'#ev-start'):
    def ev(k):return p.locator('#ev-'+k)
    def wait_ready():ev('status').filter(has_text='回答受付中').wait_for(); return True
    def selected_text():return ev('order').inner_text()
    def result():
     ev('export').click()
     return json.loads(ev('out').input_value())
    ck('neutral idle and sequence labels',lambda:all(x not in p.locator('body').inner_text()+selected_text() for x in ['27 mm','54 mm','図D-4','図E-5']))
    ev('start').click()
    ck('clock starts with card entirely visible',lambda:wait_ready() and ev('card').evaluate('(x)=>{const r=x.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}'))
    p.evaluate("document.getElementById('ev-start').click()")
    ck('double Next preserves item A',lambda:'27 mm' in ev('facts').inner_text() and ev('start').is_disabled())
    ev('skip').click()
    ck('explicit skip terminal row, no fictitious time',lambda: (lambda r:r['records'][0]['outcome']=='skipped' and r['records'][0]['elapsedMs'] is None and not r['pairSubmitted'])(result()))
    ev('start').click()
    ck('second item starts independently',lambda:wait_ready() and '54 mm' in ev('facts').inner_text())
    ev('value').fill('54 mm'); ev('source').fill('図E-5');ev('state').select_option('推定')
    ev('form').locator('button').click()
    ck('separate accuracy fields; partial pair not promoted',lambda:(lambda r:all(r['records'][1]['accuracy'].values()) and r['records'][1]['outcome']=='submitted' and not r['pairSubmitted'])(result()))
    p.reload()
    ev('start').click()
    wait_ready()
    p.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    ck('simulated background interruption recorded with no time',lambda: (lambda r:r['records'][0]['outcome']=='interrupted' and r['records'][0]['elapsedMs'] is None)(result()))
    ev('defect').check()
    ck('critical defect is noncompensatory',lambda:'HOLD' in ev('prior').inner_text())
   if exists(p,'#tl-case'):
    def tl(k):return p.locator('#tl-'+k)
    expected={'finish':('解析中','未取得','演出終了'),'stale':('解析中','未取得','演出終了'),'fail':('失敗','未取得','停止'),'absent':('対象消失','未取得','停止'),'pause':('解析終了','41 mm','停止'),'reduce':('解析終了','41 mm','停止'),'back':('解析終了','41 mm','0.00 秒')}
    for name,(state,value,stage) in expected.items():
     def fault():
      tl('case').select_option(name);tl('fault').click();return state in tl('truth').inner_text() and value in tl('truth').inner_text() and stage in tl('time').inner_text() and 'PASS' in tl('log').inner_text()
     ck('timeline case '+name,fault)
    tl('export').click()
    snapshot=json.loads(tl('json').input_value())
    saved_truth=tl('truth').inner_text()
    tl('reset').click()
    ck('presentation reset preserves completed truth/value/evidence',lambda:tl('truth').inner_text()==saved_truth)
    tl('export').click(); snapshot=json.loads(tl('json').input_value())
    tl('seek').focus()
    tl('seek').press('ArrowRight')
    ck('keyboard seek updates only presentation',lambda:float(tl('seek').input_value())>0 and tl('truth').inner_text()==saved_truth)
    hostile={**snapshot,'unsupportedKey':1}
    tl('json').fill(json.dumps(hostile));tl('import').click();tl('export').click()
    ck('unknown JSON key rejected without modifying prior settings',lambda:json.loads(tl('json').input_value())==snapshot)
   ck('no global browser error',lambda:not errors)
   p.close()
   s=br.new_page(viewport={'width':width,'height':860},java_script_enabled=False);s.goto(pages[1].as_uri())
   ck('substantial static text, no script tags',lambda:len(s.locator('body').inner_text())>300 and not exists(s,'script'))
   ck('no viewport overflow on static',lambda:s.evaluate("document.documentElement.scrollWidth <= innerWidth"))
   s.close()
  br.close()
(root / (run+'.json')).write_text(json.dumps(facts,ensure_ascii=False,indent=2))
print(json.dumps(facts,ensure_ascii=False,indent=2))
