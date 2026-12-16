import {createHash} from 'node:crypto';
export async function verifyBank({browser,fixture,script,assert,readFileSync}){
 const page=await browser.newPage({viewport:{width:1280,height:950}});
 page.setDefaultTimeout(8000);
 await page.route('**/*',r=>r.request().url()==='https://chatgpt.com/work'?r.fulfill({contentType:'text/html',body:fixture}):r.abort());
 await page.goto('https://chatgpt.com/work');
 const files=JSON.parse(script.match(/PINNED = (\{.*?\});/)[1]);
 const blobs={};
 for(const path of Object.keys(files).filter(p=>p.startsWith('dist/data/'))){
   const bytes=Buffer.from(readFileSync('TraceOne-Web-Tester/vendor/traceone/'+path.slice(5),'utf8')+'\n ');
   const sha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
   files[path]=sha;blobs[sha]={sha,encoding:'base64',content:bytes.toString('base64'),size:bytes.length};
 }
 await page.evaluate(({files,blobs})=>{
   const store=new Map();window.GM_getValue=(k,d)=>structuredClone(store.get(k)??d);
   window.GM_setValue=(k,v)=>store.set(k,structuredClone(v));
   window.mode='ok';window.calls=[];
   window.GM_xmlhttpRequest=o=>{
     const prefix='https://api.github.com/repos/wangchao0708/TraceOne/';
     if(!o.url.startsWith(prefix)||!o.anonymous||o.method!=='GET'||o.data)throw Error('unexpected request');
     const path=o.url.slice(prefix.length);calls.push(path);
     if(mode==='offline')return o.onerror();
     const sha='1'.repeat(40);let data;
     if(path==='commits?sha=main&per_page=1')data=[{sha:(mode==='ok'?'a':'b').repeat(40),commit:{tree:{sha}}}];
     else if(path===`git/trees/${sha}?recursive=1`)data={sha,tree:Object.entries(files).map(([path,id])=>({path,type:'blob',size:blobs[id]?.size,sha:mode==='code'&&path==='dist/pairs48.js'?'4'.repeat(40):id}))};
     else if(path.startsWith('git/blobs/')){data={...blobs[path.slice(10)]};if(mode==='bad')data.content='e30=';}
     else throw Error('unexpected path');
     o.onload({status:200,finalUrl:o.url,responseText:JSON.stringify(data)});
   };
 },{files,blobs});
 await page.addScriptTag({content:script});
 const run=async id=>{
   const pos=await page.evaluate(id=>{const el=__testPanel.getElementById(id);el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];},id);
   await page.mouse.click(...pos);
   await page.waitForFunction(()=>!__testPanel.getElementById('bankUpdate').disabled);
 };
 const status=()=>page.evaluate(()=>__testPanel.getElementById('bankStatus').textContent);
 await page.evaluate(()=>{__testPanel.getElementById('launcher').click();__testPanel.getElementById('bankDetails').open=true;});
 await page.waitForFunction(()=>__testPanel.getElementById('bankInfo').textContent);
 assert.equal(await page.evaluate(()=>calls.length),0);
 await run('bankUpdate');assert.match(await status(),/11 个公开样本/);
 await run('bankUpdate');assert.match(await status(),/已是当前/);
 await page.evaluate(()=>{mode='code';});await run('bankUpdate');assert.match(await status(),/升级脚本/);
 await page.evaluate(()=>{mode='offline';});await run('bankUpdate');assert.match(await status(),/无法连接/);
 const sample=async()=>{
  await page.evaluate(()=>{for(const id of ['clear','sample','analyze'])__testPanel.getElementById(id).click();});
  await page.waitForFunction(()=>!__testPanel.getElementById('result').hidden);
  return page.evaluate(()=>__testPanel.getElementById('format').textContent);
 };
 assert.match(await sample(),/aaaaaaa/);
 await page.evaluate(()=>{const k='traceone-reference-v1',v=GM_getValue(k);v.payload[1]='e30=';GM_setValue(k,v);});
 assert.match(await sample(),/异常/);
 await run('bankReset');assert.match(await sample(),/内置/);
 await page.evaluate(()=>{mode='bad';});await run('bankUpdate');assert.match(await status(),/校验/);
 assert.equal(await page.evaluate(()=>GM_getValue('traceone-reference-v1',null)),null);
 assert.equal(await page.evaluate(()=>clicks),0);
 console.log('PASS: opt-in bank update, pinned scorer, integrity, offline reuse, damaged storage and reset.');
 await page.close();
}
