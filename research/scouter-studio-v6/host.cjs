'use strict';
const http=require('node:http');
const source=require('./math-data.js');
const core=require('./core.js');
function query(input){return source.read(input)}
function handler(req,res){
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('Cache-Control','no-store');
 let result,status;
 if(req.method!=='GET'){result={ok:false,reason:'READ_ONLY'};status=405;}
 else{
 const {pathname,searchParams:q}=new URL(req.url,'http://127.0.0.1');
 if(pathname!=='/v1/fixed-math'){result={ok:false,reason:'NOT_FOUND'};status=404;}
 else if([...q.keys()].some(k=>!['workId','targetId','generation','aTime','bTime','x'].includes(k)||q.getAll(k).length!==1)){result={ok:false,reason:'INVALID_QUERY'};status=400;}
 else{const input=Object.fromEntries(q);for(const k of ['aTime','bTime','x'])if(Object.hasOwn(input,k))input[k]=input[k].trim()===''?NaN:Number(input[k]);result=query(input);status=result.ok?200:422;}
 }
 res.writeHead(status);res.end(JSON.stringify(result));
}
function open(){return http.createServer(handler);}
if(require.main===module)open().listen(7416,'127.0.0.1',()=>console.log('Local read-only API: http://127.0.0.1:7416/v1/fixed-math'));
module.exports={core,source,query,open};
