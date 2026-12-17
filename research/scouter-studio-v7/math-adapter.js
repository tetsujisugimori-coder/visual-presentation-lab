(function(root){
"use strict";
const fixed=Object.freeze({targetId:"twilight-catenary",generation:"f3a2dc1d84fc689c7de06c2ffa700d8bfdd0c7ce",formulaId:"twilight-catenary-main-cable",elementId:"twilight-catenary-main-cable-1",x:380,unit:"artwork-coordinate",source:"https://github.com/tetsujisugimori-coder/Math-Art-Lab/blob/f3a2dc1d84fc689c7de06c2ffa700d8bfdd0c7ce/research/formula-analysis/phase4-works.js",tree:"9c1b0e65c50a65d596a68d54d57e3e7fb4a195a2",sourceGitBlob:"c185a7642fb67722598663202a963124af0216bc",sourceSHA256:"d87990fca2e4bc9b47da4c650bbe789e7c168f48bb83bb306837c1592333db71",basis:"Recomputed from independently acquired fixed original AST + evaluator, y positive downward; not physical or live"});
const readings=Object.freeze({0:179.91392743886087,5:222.00638260006576});
function receiver(requestedTimes=[0,5],clock=()=>new Date().toISOString()){
 let last=0;
 if(!Array.isArray(requestedTimes)||requestedTimes.some(t=>!Object.hasOwn(readings,t)||typeof t!=="number"))throw new Error("unsupported time");
 const request=Object.freeze([...requestedTimes]);
 return (packet)=>{
  const reject=reason=>({accepted:false,reason});
  if(!packet||typeof packet!=="object")return reject("unavailable");
  if(Object.keys(fixed).some(k=>packet[k]!==fixed[k]))return reject("scope");
  if(!Number.isSafeInteger(packet.sequence)||packet.sequence!==last+1)return reject("duplicate-or-sequence");
  if(request[last]===undefined||packet.time!==request[last])return reject("time");
  if(typeof packet.value!=="number"||!Number.isFinite(packet.value)||Math.abs(packet.value-readings[packet.time])>1e-9)return reject("value");
  const receivedAt=clock();if(typeof receivedAt!=="string"||Number.isNaN(Date.parse(receivedAt)))return reject("clock");
  last++;
  return {accepted:true,observation:Object.freeze({...fixed,sequence:last,time:packet.time,value:packet.value,receivedAt,kind:"fixed-source-offline"})};
 };
}
function packet(time,sequence){return Object.freeze({...fixed,sequence,time,value:readings[time]});}
const api=Object.freeze({fixed,packet,receiver,readings});if(typeof module==="object"&&module.exports)module.exports=api;else root.MathArtScouterV7=api;
})(globalThis);
