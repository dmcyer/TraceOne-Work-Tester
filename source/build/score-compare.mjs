import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const read = path=>readFileSync(path,'utf8');
const vend = 'TraceOne-Web-Tester/vendor/traceone/';
const esm = async path=>import("data:text/javascript;base64,"+Buffer.from(read(vend+path)).toString('base64'));
const {preparePairs48,identifyCodex} = await esm('pairs48.js');
const {PUBLIC_SAMPLES} = await esm('public-samples.js');
const data=preparePairs48(JSON.parse(read(vend+'data/pairs48-v1.json')));
const astra=JSON.parse(read(vend+'data/astra63-v1.json'));
const script=read('TraceOne-Work-Tester-v1.4.8.user.js');
const score = new Function('return '+script.slice(script.indexOf('(function(){'),script.indexOf('/* UI_START */'))+'\nreturn scoreLocal;})();')();
const inputs=[...PUBLIC_SAMPLES,...read('TraceOne-Web-Tester/tests/confirmation-astra63-v1.jsonl').trim().split('\n').map(JSON.parse)];
const first=PUBLIC_SAMPLES[0].response;
const variants=['[]','',first.slice(0,-6),first.replace('247','247.0'),'~~~json\n'+first+'\n~~~',JSON.stringify(JSON.parse(first).slice(1)),JSON.stringify(JSON.parse(first).map(([n,b],i)=>[i<6?999:n,b])),'\x60\x60\x60json\n'+first+'\n\x60\x60\x60'];
const stats={};
for(const text of [...inputs.map(x=>x.response),...variants]){
  const r=await score(text);
  const original=identifyCodex(text,data,astra);
  assert.deepStrictEqual(r,original);
  stats[r.path]=(stats[r.path]||0)+1;
}
const {label,used,support,threshold,path}=await score(first);
console.log('All returned fields identical',inputs.length+variants.length,stats);
console.log({label,used,support,threshold,path});
