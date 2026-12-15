import json,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
file=Path('/tmp/vpl5/Scouter-Studio-V5.html'); rows=[]
with sync_playwright() as pw:
 for kind,exe in [('chromium','chromium'),('webkit','webkit-2336/pw_run.sh')]:
  with getattr(pw,kind).launch(executable_path='/workspace/scratch/e622c1e9421e/yama-work/run-browser/'+exe) as b:
   p=b.new_page(viewport={'width':320,'height':650},has_touch=True,reduced_motion='reduce');p.goto(file.as_uri());p.set_default_timeout(2000)
   def ck(name,fn):
    try: row={'pass':bool(fn())}
    except Exception as e: row={'pass':False,'error':str(e)}
    rows.append({'browser':kind,'version':b.version,'width':320,'test':name,**row})
   def touch():
    p.tap('#v5control');return '1 回' in p.inner_text('#v5task')
   def evals():
    for k in ['Start','Stop','Export']:p.click('#v5eval'+k)
    out=json.loads(p.input_value('#v5evalJson'));v=out['records'][0]
    return v['reason']=='skipped' and v['correct'] is None and v['rating'] is None and out['participant']=='unverified'
   def next_none():
    for k,val in [('Start',None),('Value','41'),('Unit','mm'),('Source','C-3'),('Submit',None),('Export',None)]:
     if val is None:p.click('#v5eval'+k)
     else:p.fill('#v5eval'+k,val)
    out=json.loads(p.input_value('#v5evalJson'));v=out['records'][-1]
    return all(v['correct']) and v['rating'] is None
   def playlist():
    root='#v5extras '
    old=p.inner_text(root+'[data-items]')
    p.eval_on_selector(root+'[data-items]',"e=>localStorage.setItem('vpl-scouter-v5-intermission-1','%bad%')")
    p.click(root+'[data-restore]');return '保持' in p.inner_text(root+'[data-imsg]') and old==p.inner_text(root+'[data-items]')
   p.locator('#v5evalStart').evaluate("e=>e.closest('details').querySelector('summary').click()")
   for n,f in [('touch primary operation',touch),('skipped is unscored',evals),('next answer no rating carried',next_none),('invalid saved playlist retains current',playlist)]:ck(n,f)
   p.close()
out={'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'rows':rows};Path('/tmp/vpl5-review/browser-extra.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print(out)
