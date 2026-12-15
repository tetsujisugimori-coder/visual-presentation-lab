from pathlib import Path
import hashlib,datetime,json,sys,collections
from playwright.sync_api import sync_playwright
out=Path('/tmp/v4review'); d=Path('/tmp/vpl4/repo/research/scouter-studio-v4')
full=not any(x in ['eval-only','editor-only'] for x in sys.argv)
editor_only='editor-only' in sys.argv
name='Scouter-Studio-V4.html' if full else ('editor-only.html' if editor_only else 'eval-only.html')
f=d/name if full else out/name
s=d/'Scouter-Studio-V4-Static.html'
if editor_only:
    f.write_text('<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width"><style>*{box-sizing:border-box}[hidden]{display:none!important}</style>'+ (d/'editor.html').read_text()+'<script>'+ (d/'editor-core.js').read_text()+(d/'editor-ui.js').read_text()+'\nsetupEditorV4()</script>')
elif not full:
    e=Path('/tmp/vpl4eval')
    f.write_text('<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width"><style>[hidden]{display:none!important}textarea{width:95%} article{box-sizing:border-box}</style>'+ (e/'eval.html').read_text()+'<script>'+ (e/'eval.js').read_text()+'\nsetupEvaluation()</script>')
data={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'file':name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'results':[],'browsers':{}}
base=Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
def probes(p,ck):
    def e(id):return p.locator('#ev-'+id)
    def start():
        e('start').click();e('status').filter(has_text='回答受付中').wait_for()
    def submit(v,source,state):
        e('value').fill(v);e('source').fill(source);e('state').select_option(state);e('submit').click()
    def rows():
        e('export').click();return json.loads(e('out').input_value())
    ck('neutral before task; no answer in text or form',lambda:all(x not in p.locator('body').inner_text() for x in ['27 mm','54 mm','図D-4','図E-5']) and e('form').is_hidden())
    def pair():
        start();submit('27 mm','図D-4','観測')
        for k,v in zip(['beauty','imm','load'],['5','4','1']):e(k).select_option(v)
        e('feel').click()
        start();submit('54 cm','図E-5','推定')
        assert all(e(k).input_value()=='' for k in ['beauty','imm','load'])
        e('feel').click()
        x=rows();a,b=x['records']
        return x['pairSubmitted'] and not x['pairRated'] and a['subjective']=={'beauty':5,'imm':4,'load':1} and all(v is None for v in b['subjective'].values()) and b['ratingStatus']=='declined' and b['accuracy']=={'valueUnit':False,'source':True,'state':True}
    ck('rating belongs to completed item only; incorrect unit is recorded separately',pair)
    p.reload()
    def skipped():
        start(); e('skip').click()
        start(); submit('54 mm','図E-5','推定')
        x=rows(); a,b=x['records']
        return not x['pairSubmitted'] and a['outcome']=='skipped' and a['accuracy'] is None and a['elapsedMs'] is None and a['ratingStatus']=='not-applicable' and all(b['accuracy'].values())
    ck('skip is not submitted; no made-up accuracy or timing',skipped)
    p.reload()
    def hidden():
        start()
        p.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
        x=rows();a=x['records'][0];return a['outcome']=='hidden' and not x['pairSubmitted'] and a['elapsedMs'] is None and e('form').is_hidden()
    ck('injected document hiding invalidates and clears task',hidden)
    p.reload()
    def invalid():
        start();submit('   ','図D-4','観測');return e('form').is_visible() and '空欄' in e('status').inner_text() and rows()['records']==[]
    ck('unusable whitespace answer cannot enter denominator',invalid)
    p.reload()
    def priors():
        e('preset-export').click(); old=json.loads(e('preset-json').input_value())
        new={**old,'weights':[0,1,2,3,4,5,0,1,2,3]}
        e('preset-json').fill(json.dumps(new,ensure_ascii=False));e('preset-import').click()
        e('preset-export').click();assert json.loads(e('preset-json').input_value())==new
        e('preset-json').fill(json.dumps({**new,'weights':[6]*10},ensure_ascii=False));e('preset-import').click()
        assert '拒否' in e('preset-status').inner_text()
        e('preset-export').click();assert json.loads(e('preset-json').input_value())==new
        e('defect').check();return 'HOLD' in e('prior').inner_text()
    ck('ten non-aggregating weights roundtrip; invalid settings preserve edited copy; HOLD',priors)

def editor(p,ck):
    def e(k):return p.locator('#ed-'+k)
    def j():
        e('export').click();return json.loads(e('json').input_value())
    def notify(level,mode):
        e('level').select_option(level);e('policy').select_option(mode);e('warn').click()
    def test_truth():
        e('start').click();e('seek').focus();e('seek').press('End')
        assert '演出終了' in e('clock').inner_text() and '解析中' in e('truth').inner_text() and '未取得' in e('truth').inner_text()
        e('complete').click();s=e('truth').inner_text(); assert '41 mm' in s and '合成図 C-3' in s
        e('back').click()
        return s==e('truth').inner_text() and '0.00 秒' in e('clock').inner_text()
    ck('end does not imply process completion; rewind cannot rewrite actual result',test_truth)
    def test_mutations():
        e('start').click()
        count=lambda:p.evaluate('window.truthN')
        e('truth').evaluate("e=>{window.truthN=0;new MutationObserver(m=>window.truthN+=m.length).observe(e,{childList:true,subtree:true,characterData:true})}")
        e('play').click();p.wait_for_timeout(170);e('pause').click()
        before=count();e('complete').click()
        return before==0 and count()==1
    ck('unchanged live region has zero mutations, state change exactly one',test_mutations)
    def old():
        e('start').click();e('swap').click();a=e('truth').inner_text()
        e('late').click();assert e('truth').inner_text()==a and '旧結果を拒否' in e('log').inner_text()
        e('start').click();e('start').click();a=e('truth').inner_text();e('late').click()
        return e('truth').inner_text()==a and '旧結果を拒否' in e('log').inner_text()
    ck('old generation and superseded same-generation late reports stay out',old)
    def warn(mode):
        e('unwarn').click();e('back').click();e('play').click();p.wait_for_timeout(145)
        notify('critical',mode)
        e('warn').focus()
        state=e('clock').inner_text()
        e('fold').press('Enter')
        notice=e('notice')
        return notice.is_visible() and '重大警告' in notice.inner_text() and e('preview').is_hidden() and e('fold').evaluate('(x)=>x===document.activeElement') and (('再生中' in state)==(mode in ['rail','maintain']))
    def folded_reset():
        if e("preview").is_hidden():e("fold").click()
    def critical():
        e('unwarn').click();notify('critical','rail');notify('normal','rail')
        return '重大警告' in e('notice').inner_text()
    ck('critical notice is not overwritten by a later normal notice',critical)
    e('unwarn').click();folded_reset()
    def jsonfault():
        e('json').evaluate("(x)=>{x.closest('details').open=true}")
        old=j();s=e('truth').inner_text()
        item={**old,'rules':[old['rules'][0],old['rules'][0]]}
        e('json').fill(json.dumps(item,ensure_ascii=False));e('import').click()
        assert '拒否' in e('log').inner_text()
        return j()==old and e('truth').inner_text()==s
    ck('competing template priorities rejected transactionally',jsonfault)
    def add_undo_redo():
        a=len(e('grid').locator('.ed-row').all());e('add').click();assert e('grid').locator('.ed-row').count()==a+1
        e('undo').click();assert e('grid').locator('.ed-row').count()==a
        e('redo').click();return e('grid').locator('.ed-row').count()==a+1
    ck('clip edit is independently undone and redone',add_undo_redo)
    def shelf():
        e('save').click(); before=e('shelf').locator('option').count();e('delete').click();assert e('shelf').locator('option').count()==before-1
        e('restore').click();return e('shelf').locator('option').count()==before
    ck('copy shelf preserves a separately restorable revision',shelf)
    def reduced():
        p.emulate_media(reduced_motion='reduce')
        e('play').click()
        state=e('clock').inner_text()
        notify('critical','rail')
        ok='再生中' not in state and '動き省略' in e('effects').inner_text() and e('notice').is_visible()
        p.emulate_media(reduced_motion='no-preference')
        return ok
    ck('OS reduced motion suppresses playback but keeps critical notice',reduced)
    def warn_control(mode):
        folded_reset()
        return warn(mode)
    for mode in ['maintain','pause','interrupt','rail']:
        ck('critical notice independent of folded display: '+mode,lambda:warn_control(mode))
def intermission(p,ck):
    def a(k):return p.locator('#vpl-art-'+k)
    def e(k):return p.locator('#ed-'+k)
    def art():
        a('still').check();a('play').click()
        assert a('card').is_visible() and '21d8eaa' in a('src').inner_text()
        p.locator('#vpl-art details summary').click()
        return 'cat-eyes-02' in a('formula').inner_text() and '238.600' in a('formula').inner_text() and a('svg').locator('path').count()>10
    ck('actual pinned Cat work is rendered; static equivalent and formula agree',art)
    def fallback():
        a('skip').click();a('fallback').check();a('play').click()
        return a('card').is_visible() and 'Math-Art作品ではありません' in a('src').inner_text() and '未取得' in a('formula').text_content()
    ck('art retrieval failure substitutes a clearly labelled non-original',fallback)
    def interrupt():
        a('skip').click();a('fallback').uncheck();a('still').uncheck()
        a('demo').focus();a('demo').press('Enter')
        a('banner').filter(has_text='受領対象').wait_for(timeout=6500)
        assert a('card').is_hidden()
        assert a('demo').evaluate('e=>e===document.activeElement')
        a('play').click();assert a('card').is_hidden()
        a('clear').click();a('play').click()
        return a('card').is_visible()
    ck('scheduled synthetic warning interrupts art, keeps focus, blocks restart until cleared',interrupt)
    def editor_starts():
        e('start').click()
        assert a('card').is_hidden()
        a('play').click()
        return a('card').is_hidden()
    ck('processing event interrupts or inhibits intermission without changing job',editor_starts)
with sync_playwright() as pw:
 for kind,b,exe in [('Chromium',pw.chromium,base/'chromium'),('WPE',pw.webkit,base/'webkit-2336/pw_run.sh')]:
    br=b.launch(executable_path=str(exe));data['browsers'][kind]=br.version
    for width in [390,1280]:
      p=br.new_page(viewport={'width':width,'height':860});p.set_default_timeout(2300);errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f.as_uri())
      def ck(title,op):
        try: assert op(); result='PASS'; err=None
        except Exception as e:result='FAIL';err=repr(e)
        data['results'].append([kind,width,title,result,err])
      if full:
        ck('nine workshop routes',lambda:all(p.locator('#r'+str(i)).count()==1 for i in range(1,10)))
        ck('operation viewport does not overflow',lambda:p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
      if not editor_only:probes(p,ck)
      if full or editor_only:
        p.reload();editor(p,ck)
      if full:
        p.reload();intermission(p,ck)
      ck('no uncaught JavaScript errors',lambda:not errors)
      p.close()
      if full:
        stat=br.new_page(viewport={'width':width,'height':860},java_script_enabled=False);stat.goto(s.as_uri())
        ck('static includes V4 results without executable scripts or width overflow',lambda:stat.locator('script').count()==0 and '第4次' in stat.locator('body').inner_text() and stat.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        stat.close()
    br.close()
log=out/('browser-'+sys.argv[1]+'.json')
log.write_text(json.dumps(data,ensure_ascii=False,indent=2))
print(collections.Counter(x[3] for x in data['results']))
for row in data['results']:
 if row[3]!='PASS':print(row)
