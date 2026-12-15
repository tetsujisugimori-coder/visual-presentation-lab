import json, hashlib,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
f=root/'Scouter-Studio-V5.html'
broot=Path(os.environ.get('BROWSER_ROOT','/workspace/scratch/e622c1e9421e/yama-work/run-browser'))
rows=[]
with sync_playwright() as pw:
 for kind,bin in [('chromium','chromium'),('webkit','webkit-2336/pw_run.sh')]:
  with getattr(pw,kind).launch(executable_path=str(broot/bin)) as b:
   for w in [390,1280]:
    for motion in ['no-preference','reduce']:
     p=b.new_page(viewport={'width':w,'height':850},reduced_motion=motion)
     def el(s):return p.locator(s)
     def click(s):el(s).click(timeout=2400)
     def val(s):return el(s).inner_text()
     def sel(s,v):el(s).select_option(v)
     def run(name,fn):
      try:p.goto(f.as_uri());r=fn();result={'pass':bool(r)}
      except Exception as e:result={'pass':False,'error':str(e)}
      rows.append({'engine':kind,'version':b.version,'width':w,'motion':motion,'test':name,**result})
     def placements():
      for m in ['fixed','free','follow','dock','avoid','hybrid']:
       sel('#v5mode',m)
       r=el('#v5panel').bounding_box();s=el('#v5stage').bounding_box()
       if not (r['width']>0 and s['x']-1<=r['x']<=s['x']+s['width']-r['width']+1):return False
       if el('#v5stage #v5panel').count() and not(s['y']-1<=r['y']<=s['y']+s['height']-r['height']+1):return False
      return el('nav[aria-label="9工房"] a').count()==9
     def focus():
      sel('#v5mode','dock');el('#v5handle').focus();p.keyboard.press('ArrowRight')
      return p.evaluate('document.activeElement.id')=='v5handle' and el('#v5mode').input_value()=='free'
     def queue():
      click('#v5extras [data-watch]')
      click('#v5w1');click('#v5w2');click('#v5critical')
      if el('#v5queue li').count()!=3 or '重大警告' not in val('#v5active'):return False
      el('#v5dismiss').focus();p.keyboard.press('Enter')
      if p.evaluate('document.activeElement.id')!='v5dismiss' or '測定値' not in val('#v5active') or el('#v5queue li').count()!=2:return False
      click('#v5dismiss')
      return '縁' in val('#v5active') and '中断' in val('#v5extras [data-imsg]')
     def result():
      if '未開始' not in val('#v5truth') or '固定の比較見本' not in val('#v5reading'):return False
      click('#v5start'); click('#v5old')
      if 'stale-scope' not in val('#v5event'):return False
      click('#v5outorder')
      if 'out-of-order' not in val('#v5event'):return False
      click('#v5w1');click('#v5result'); prev=val('#v5truth')
      click('#v5repeat')
      if 'duplicate' not in val('#v5event'):return False
      click('#v5extras [data-rewind]');sel('#v5mode','avoid')
      return '41 mm' in prev and '合成図 C-3' in prev and val('#v5truth')==prev and el('#v5queue li').count()==1
     def resize():
      sel('#v5mode','follow');click('#v5lost')
      if el('#v5dock #v5panel').count()!=1:return False
      click('#v5lost');sel('#v5mode','avoid');click('#v5fill')
      if el('#v5dock #v5panel').count()!=1:return False
      p.set_viewport_size({'width':844,'height':390})
      r=el('#v5panel').bounding_box();return r['x']>=0 and r['x']+r['width']<=845 and el('#v5dock #v5panel').count()==1
     def nomutate():
      sel('#v5mode','hybrid');sel('#v5hybrid','follow')
      click('#v5 > details > summary');click('#v5export')
      v=el('#v5settings').input_value()
      el('#v5settings').fill('{"version": 100}');click('#v5import')
      if '維持' not in val('#v5configstatus') or el('#v5hybrid').input_value()!='follow':return False
      sel('#v5mode','fixed');el('#v5settings').fill(v);click('#v5import')
      return el('#v5mode').input_value()=='hybrid' and el('#v5hybrid').input_value()=='follow'
     def timeline():
      el('#v5extras [data-newtrack]').fill('試験トラック');click('#v5extras [data-add]')
      click('#v5extras [data-export]')
      t=el('#v5extras [data-json]').input_value()
      el('#v5extras [data-json]').fill('{}');click('#v5extras [data-import]')
      if '試験トラック' not in val('#v5extras [data-tracks]'):return False
      el('#v5extras [data-json]').fill(t);click('#v5extras [data-import]')
      return '試験トラック' in val('#v5extras [data-tracks]') and '未開始' in val('#v5truth')
     def evaluation():
      click('#v5eval summary')
      click('#v5evalStart');click('#v5evalSubmit')
      if '未入力' not in val('#v5evalStatus'):return False
      el('#v5evalValue').fill('41');el('#v5evalUnit').fill('mm');el('#v5evalSource').fill('C-3')
      click('#v5evalSubmit');click('#v5evalStart');click('#v5evalStop');click('#v5evalExport')
      rec=json.loads(el('#v5evalJson').input_value())['records']
      return len(rec)==2 and rec[0]['correct']==[True,True,True] and rec[0]['rating'] is None and rec[1]['correct'] is None
     for name,fn in [('six modes / nine rooms',placements),('focus across dock reparent',focus),('priority / same-rank / intermission',queue),('result and event guards',result),('responsive safety docking',resize),('setting roundtrip and refusal',nomutate),('timeline roundtrip and failure',timeline),('human prototype synthetic records',evaluation)]:run(name,fn)
     p.close()
out={'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'passed':sum(x['pass'] for x in rows),'total':len(rows),'rows':rows}
(root/(os.environ.get('REPORT','browser-final.json'))).write_text(json.dumps(out,ensure_ascii=False,indent=2)); print(out['passed'],out['total']); print([x for x in rows if not x['pass']][:14])
