const C=require('./core.js'), s={targetId:'offline-sample',generation:1,processId:'example'};
const runtime=C.createRuntime(s);
runtime.apply({...s,eventId:'start',seq:1,type:'start'});
runtime.apply({...s,eventId:'result',seq:2,type:'result',payload:{value:41,unit:'mm',source:'demo'}});
process.stdout.write(JSON.stringify(runtime.snapshot(),null,2)+'\n');
