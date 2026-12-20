const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const els={}; let now=30,frames=[]; const calls=[];
class E{
 constructor(){this.value='';this.style={};this.disabled=false;this.checked=false;this.selectedIndex=0;this.children=[];this.handlers={};}
 add(x){if(!this.children.length)this.value=x.value;this.children.push(x)}
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.children=[...a]}
 querySelectorAll(){return this.children.flatMap(x=>x.children.filter(c=>typeof c==='object'))}
 addEventListener(name,c){this.handlers[name]=c}
 getBoundingClientRect(){return {top:4,left:4,bottom:100,right:100}}
 focus(){}
 scrollIntoView(){}
 reset(){for(const k of ['value','source','state'])(els[k]??=new E()).value=''}
}
const document={visibilityState:'visible',querySelector:id=>els[id.slice(4)]??=new E(),createElement:()=>new E(), addEventListener:(name,c)=>document[name]=c};
const ctx={document,innerWidth:400,innerHeight:800,performance:{now:()=>now},requestAnimationFrame:f=>frames.push(f),matchMedia:()=>({matches:false}),Option:class{constructor(a,v){this.value=v}},setTimeout:fn=>calls.push(fn)};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'eval.js'),'utf8')+'\nsetupEvaluation()',ctx);
const $=k=>document.querySelector('#ev-'+k);
const start=()=>{$('start').onclick();assert.equal($('feel').disabled,true);assert.equal($('submit').disabled,true);frames.shift()(now);frames.shift()(now+=16);};
const submit=(value,source,state)=>{$('value').value=value;$('source').value=source;$('state').value=state;$('form').onsubmit({preventDefault(){}})};
const data=()=>{$('export').onclick();return JSON.parse($('out').value)};
assert.equal($('facts').textContent,undefined); // V4 HTML only contains the neutral message (see test below).
assert.match(fs.readFileSync(path.join(__dirname,'eval.html'),'utf8'),/id="ev-facts">開始後に表示されます/);
start();assert.match($('facts').textContent,/27 mm/);submit('27 mm','図D-4','観測');
$('beauty').value='5';$('imm').value='4';$('load').value='1';$('feel').onclick();
assert.deepEqual(data().records[0].subjective,{beauty:5,imm:4,load:1});
start();assert.equal($('beauty').value,'');assert.equal($('imm').value,'');assert.equal($('load').value,'');
submit('1 mm','miss','観測');assert.equal(data().pairSubmitted,true);assert.equal(data().pairRated,false);
assert.deepEqual(data().records[1].accuracy,{valueUnit:false,source:false,state:false});
$('feel').onclick();assert.equal(data().records[1].ratingStatus,'declined');assert.deepEqual(data().records[1].subjective,{beauty:null,imm:null,load:null});
$('preset-export').onclick();const orig=$('preset-json').value, p=JSON.parse(orig);p.weights[0]=0;$('preset-json').value=JSON.stringify(p);$('preset-import').onclick();$('preset-export').onclick();assert.equal(JSON.parse($('preset-json').value).weights[0],0);
p.weights[0]=9;$('preset-json').value=JSON.stringify(p);$('preset-import').onclick();$('preset-export').onclick();assert.equal(JSON.parse($('preset-json').value).weights[0],0);
$('preset-reset').onclick();$('preset-export').onclick();assert.equal($('preset-json').value,orig);
console.log('PASS: neutral setup, reset, two scoring and rating records, wrong answers, no inherited ratings, preset edit/export/reject/reset.');

