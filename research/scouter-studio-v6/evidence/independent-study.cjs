const fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:'/workspace/scratch/e622c1e9421e/yama-work/run-browser/chromium',args:['--no-sandbox']});const result=[];const check=(name,expected,actual)=>result.push({name,expected,actual,pass:JSON.stringify(expected)===JSON.stringify(actual)});try{
 const page=await browser.newPage({viewport:{width:390,height:840}});
 await page.setContent(fs.readFileSync(process.argv[2],'utf8'));
 const x=s=>page.locator('#v6'+s);
 for(const order of ['AB','BA']){
 await x('order').selectOption(order); await x('start').click(); await x('finish').click();
 await x('start').click(); await x('answer').fill('not to persist'); await x('interrupt').click();
 const data=JSON.parse(await x('studyJSON').inputValue()).trials;
 check(order+' actual identity',order,data.map(v=>v.arm).join(''));
 check(order+' blank and interruption',[['unanswered',null,null],['interrupted',null,null]],data.map(v=>[v.status,v.answer,v.ratings['視認性']]));
 check(order+' interruption metadata',['participant',null],[data[1].interruptionReason,data[1].elapsedMs]);
 await x('clear').click();check(order+' clear','',await x('studyJSON').inputValue());
 }
 await page.close();
 const jsOff=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 await jsOff.setContent(fs.readFileSync(process.argv[3],'utf8'));
 await jsOff.locator('h1').waitFor();
 check('static 320px JS-off visible',true,await jsOff.locator('body').innerText().then(x=>x.includes('Scouter Studio V6')&&x.includes('重大')));
 check('static no scripts',0,await jsOff.locator('script').count());
 await jsOff.close();
 }finally{await browser.close()}
 console.log(JSON.stringify({pass:result.filter(x=>x.pass).length,total:result.length,result},null,2));if(result.some(x=>!x.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2})