import pathlib,json,sys,datetime
from playwright.sync_api import sync_playwright
artifact=pathlib.Path('/tmp/v4review/Scouter-Studio-V3.html')
base=pathlib.Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
res={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'file':artifact.name,'trials':[]}
with sync_playwright() as pw:
 for kind,b,exe in [('Chromium',pw.chromium,base/'chromium'),('WPE',pw.webkit,base/'webkit-2336/pw_run.sh')]:
  br=b.launch(executable_path=str(exe));p=br.new_page(viewport={'width':390,'height':860});p.goto(artifact.as_uri())
  def ev(k): return p.locator('#ev-'+k)
  def answer(n,s,state):
   ev('start').click();ev('status').filter(has_text='回答受付中').wait_for();ev('value').fill(n);ev('source').fill(s);ev('state').select_option(state);ev('form').locator('button').click()
  answer('27 mm','図D-4','観測')
  for k,v in zip(['beauty','imm','load'],['5','4','1']):ev(k).select_option(v)
  ev('feel').click()
  answer('54 mm','図E-5','推定')
  ev('feel').click();ev('export').click();rows=json.loads(ev('out').input_value())['records']
  html=p.locator('#tl-truth').evaluate('''e=>{window.count=0;new MutationObserver(ms=>window.count+=ms.length).observe(e,{childList:true,characterData:true,subtree:true});return e.textContent}''')
  p.locator('#tl-play').click();p.wait_for_timeout(220);p.locator('#tl-pause').click()
  res['trials'].append({'engine':kind,'version':br.version,'width':390,'ratingRows':rows,'unchangedTruth':p.locator('#tl-truth').inner_text()==html,'truthDomMutations':p.evaluate('window.count')})
  br.close()
out=json.dumps(res,ensure_ascii=False,indent=2)
pathlib.Path('/tmp/v4review/v3-failure.json').write_text(out);print(out)
