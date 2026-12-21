const {chromium,webkit}=require('playwright'), fs=require('node:fs');
const file=process.argv[2], which=process.argv[3], ver=process.argv[4]||'6';
const paths='/workspace/scratch/e622c1e9421e/yama-work/run-browser';
const type=which==='wpe'?webkit:chromium;
const opts=which==='wpe'?{executablePath:paths+'/webkit-2336/minibrowser-wpe/MiniBrowser'}:{executablePath:paths+'/chromium',args:['--no-sandbox']};
(async()=>{const browser=await type.launch(opts); const result=[]; try{
for(const viewport of [{width:390,height:840},{width:1280,height:900}]){
  const page=await browser.newPage({viewport,reducedMotion:'reduce'}), errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.setContent(fs.readFileSync(file,'utf8'));
  const parent=()=>page.locator('#v5panel').evaluate(e=>e.parentElement.id);
  const p=prefix=>page.locator('#v5'+prefix);
  const check=(name,expected,actual)=>result.push({width:viewport.width,name,expected,actual,pass:JSON.stringify(expected)===JSON.stringify(actual)});
  await p('mode').selectOption('dock');check('select dock parent','v5dock',await parent());
  await p('lock').check();check('locked dock parent','v5dock',await parent());
  await page.setViewportSize({width:viewport.height,height:viewport.width});check('rotated dock parent','v5dock',await parent());
  await p('lock').uncheck();await p('mode').selectOption('follow');await p('lost').click();check('absent target docks','v5dock',await parent());
  await p('lock').check();check('absent locked target docks','v5dock',await parent());
  await p('w1').click();await p('w2').click();await p('critical').click();
  check('critical first',true,(await p('active').innerText()).startsWith('重大警告'));
  await p('new').click();check('new scope refused under critical',true,(await p('active').innerText()).startsWith('重大警告'));
  await p('dismiss').click();check('ordinary warning restored',true,(await p('active').innerText()).includes('測定値を再確認'));
  await p('dismiss').click();check('equal warning retained',true,(await p('active').innerText()).includes('対象の縁が不明瞭'));
  await p('dismiss').click();check('all explicitly removed',true,(await p('active').innerText()).includes('警告なし'));
  if(ver==='6'){ await p('new').click();
    const q=k=>page.locator('#v5extras [data-'+k+']');
    const track={version:'vpl5-track-1',tracks:[{name:'V5 audit',start:0,end:9,kind:3}]};
    await q('json').fill(JSON.stringify(track));await q('import').click();await q('export').click();
    const out=JSON.parse(await q('json').inputValue());
    check('V5 timeline migrate', [0,100,0,0], [out.tracks[0].from,out.tracks[0].to,out.tracks[0].ease,out.tracks[0].condition]);
    await q('json').fill('{bad');await q('import').click();await q('export').click();
    check('invalid template retains V6 state',out,JSON.parse(await q('json').inputValue()));
    const enabled=q('items').locator('input[type=checkbox]');
    await enabled.first().uncheck();await q('exportlist').click();await q('importlist').click();
    check('playlist disabled round trip',false,await enabled.first().isChecked());
    await q('watch').click();check('playlist opens',true,await q('stage').locator('svg').count()===1);
    await p('critical').click();check('critical interrupts',0,await q('stage').locator('svg').count());
    await p('dismiss').click();check('dismiss never auto-resumes',0,await q('stage').locator('svg').count());
    check('fixed Math A/B data point',true,await page.evaluate(()=>{const m=globalThis.ScouterMathV6.read(globalThis.ScouterMathV6.source); return JSON.stringify(m).includes('179.913927')&&JSON.stringify(m).includes('222.006382')}));
  }
  check('page errors',[],errors);
  await page.close();
}
} finally {await browser.close()}
console.log(JSON.stringify({which,version:browser.version(),variant:ver,file,pass:result.filter(r=>r.pass).length,total:result.length,result},null,2));if(result.some(x=>!x.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2});
