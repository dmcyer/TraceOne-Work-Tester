export async function verifyQuick({browser,fixture,script,replay,pageErrors,assert,readFileSync}){
 // Two real browser tabs, local fixtures only. Emulate the userscript manager's
 // shared storage and tab handle without accessing a personal Edge profile.
 const context=await browser.newContext({acceptDownloads:true});
 let scenario='normal';
 await context.route('**/*',route=>route.request().url().startsWith('https://chatgpt.com/') ? route.fulfill({contentType:'text/html',body:fixture}):route.abort());
 const setup=async tab=>{
   tab.on('pageerror',e=>pageErrors.push(e.message));
   await tab.evaluate(({scenario,reply})=>{
     window.GM_getValue=(k,d)=>JSON.parse(localStorage.getItem(k)??'null')??d;
     window.GM_setValue=(k,v)=>{
       const previous=JSON.parse(localStorage.getItem(k)??'null');
       localStorage.setItem(k,JSON.stringify(v));
       for(const item of window.__gmListeners?.values()||[])if(item.key===k)item.callback(k,previous,v,false);
     };
     window.__gmListeners=new Map();let listenerSequence=0;
     window.GM_addValueChangeListener=(key,callback)=>{const listenerId=++listenerSequence;__gmListeners.set(listenerId,{key,callback});return listenerId;};
     window.GM_removeValueChangeListener=listenerId=>__gmListeners.delete(listenerId);
     window.addEventListener('storage',event=>{
       if(!event.key)return;
       if(location.hash && scenario==='startup-lease-isolated' && event.key==='traceone-quick-v1')return;
       const oldValue=JSON.parse(event.oldValue??'null'),newValue=JSON.parse(event.newValue??'null');
       for(const item of window.__gmListeners.values())if(item.key===event.key)item.callback(event.key,oldValue,newValue,true);
     });
     window.GM_openInTab=(url,options)=>{
       if(options.active!==true)throw Error('test tab must open in the foreground');
     window.__startLeaseTimer?.();
     window.testTab=window.open(url,'_blank');
     return localStorage.getItem('test-closed-handle')==='1'
       ? {closed:true,close:()=>{void testTab.close();}}
       : testTab;
     };
   if(location.hash && scenario==='startup-lease-isolated'){
     const realNow=Date.now.bind(Date);Date.now=()=>realNow()+59000;
     const blocker=document.createElement('div');blocker.dataset.testid='conversation-turn-delayed';document.querySelector('main').append(blocker);
     setTimeout(()=>blocker.remove(),2000);
     const id=location.hash.match(/^#traceone-run=([a-f0-9-]{36})$/)?.[1];
     window.__quickMonitor=[];
     const monitor=new BroadcastChannel('traceone-quick-v1:'+id);
     monitor.onmessage=event=>window.__quickMonitor.push({type:event.data?.type,expires:event.data?.expires});
   }
 let delayedReads=location.hash && scenario.startsWith('startup-race')?4:0;
   const storedGet=(k,d)=>JSON.parse(localStorage.getItem(k)??'null')??d;
   if(location.hash && scenario.startsWith('resume-approved')){
     const job=storedGet('traceone-quick-v1',null);
     if(job)localStorage.setItem('traceone-quick-v1',JSON.stringify({...job,phase:'approved',owner:'resume-test-owner'}));
   }
   if(location.hash && scenario.includes('isolated')){
     window.GM_getValue=(k,d)=>k==='traceone-quick-v1'?d:storedGet(k,d);
   }else window.GM_getValue=(k,d)=>k==='traceone-quick-v1' && delayedReads-->0?d:storedGet(k,d);
     if(location.hash){
       if(scenario==='mismatch')document.querySelector('header button').textContent='GPT-6.2 Sol Max';
       if(scenario==='switch')document.querySelector('header button').textContent='GPT-6.3 Astra';
       if(scenario==='history-throws')history.replaceState=()=>{throw new DOMException('blocked history update','SecurityError');};
       document.querySelector('#work-send').addEventListener('click',()=>{
         localStorage.setItem('submits',String(Number(localStorage.getItem('submits'))+1));
         history.pushState({},'','/c/test');
         const section=document.createElement('section');
         section.setAttribute('aria-label','对话');
         section.innerHTML='<div><div><span></span></div><button aria-label="复制消息"></button></div><div><h5>ChatGPT</h5><div class="work-output"></div><button aria-label="复制"></button></div>';
         section.querySelector('span').textContent=lastSubmitted;
         section.querySelector('.work-output').textContent=reply;
         document.querySelector('main').append(section);
       });
     }
   },{scenario,reply:replay[1].response});
   await tab.addScriptTag({content:script});
 };
 const main=await context.newPage();await main.goto('https://chatgpt.com/c/previous');
 await main.evaluate(()=>{
   document.querySelector('#prompt-textarea').innerText='unchanged draft';
   localStorage.setItem('traceone-work-expected',JSON.stringify('gpt-6.3-astra'));
   localStorage.setItem('traceone-work-history',JSON.stringify([{time:'2026-12-14',verdict:'old',used:48,predicted:'gpt-6.3-astra',reference:'=1+1'}]));
 });
 await setup(main);
 const panel=async(id,prop='textContent')=>main.evaluate(([id,prop])=>__testPanel.getElementById(id)[prop],[id,prop]);
 const clickPanel=async id=>main.evaluate(id=>__testPanel.getElementById(id).click(),id);
 const getRows=async()=>main.evaluate(()=>GM_getValue('traceone-work-history',[]));
 const launch=async()=>{
   if(scenario.startsWith('startup-lease'))await main.evaluate(()=>{
     const realNow=Date.now.bind(Date);
     window.__traceRealNow=realNow;
     window.__traceNowOffset=0;
     Date.now=()=>realNow()+window.__traceNowOffset;
     window.__startLeaseTimer=()=>setTimeout(()=>{window.__traceNowOffset=59000;},500);
   });
   const box=await main.evaluate(()=>{const b=__testPanel.getElementById('quick').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];});
   const popup=main.waitForEvent('popup',{timeout:5000});await main.mouse.click(...box);
   const child=await popup;await child.waitForLoadState();
   await setup(child);return child;
 };
 const finished=async()=>{
   try{await main.waitForFunction(()=>!__testPanel.getElementById('quick').disabled,null,{timeout:12000});}
   catch(e){console.log('Quick failure:',await panel('quickStatus'),pageErrors);throw e;}
 };
 const download=async id=>{
   const pending=main.waitForEvent('download',{timeout:4000});await clickPanel(id);
   const file=await pending;return readFileSync(await file.path(),'utf8');
 };
 scenario='startup-race-isolated';await main.evaluate(()=>localStorage.setItem('test-closed-handle','1'));
 const firstTab=await launch();await finished();
 assert.match(await panel('quickStatus'),/已存档/);
 assert.equal(await panel('result','hidden'),false);
 assert.equal(await main.evaluate(()=>document.querySelector('#prompt-textarea').innerText),'unchanged draft');
 assert.equal(await main.evaluate(()=>clicks),0);
 const initialRows=await getRows();assert.equal(initialRows.length,2);assert.equal(initialRows[0].expected,'gpt-6.2-sol');
 assert.equal(initialRows[0].source,'quick');assert.equal(initialRows[0].pairs,undefined);
 assert.equal(initialRows[0].used,48);assert.equal(initialRows[1].verdict,'old');
 console.log('PASS: one click, second tab, GM storage isolation fallback, original draft intact, automatic return and legacy history.');
 assert.ok(firstTab.isClosed());
 await main.evaluate(()=>localStorage.removeItem('test-closed-handle'));scenario='startup-lease-isolated';
 const leaseTab=await launch();
 await main.waitForTimeout(1200);
 const leaseJob=await main.evaluate(()=>GM_getValue('traceone-quick-v1'));
 assert.equal(leaseJob?.phase,'open');assert.ok(leaseJob.expires>leaseJob.started+60000);
 assert.ok(await leaseTab.evaluate(()=>__quickMonitor.some(message=>message.type==='heartbeat')));
 await finished();assert.match(await panel('quickStatus'),/已存档/);assert.equal((await getRows()).length,3);await leaseTab.close();
 await main.evaluate(()=>{Date.now=window.__traceRealNow;delete window.__traceRealNow;delete window.__traceNowOffset;delete window.__startLeaseTimer;});
 console.log('PASS: BroadcastChannel heartbeat refreshes the child lease with isolated GM storage and delayed Work readiness.');
 scenario='resume-approved-isolated';
 const resumedTab=await launch();await finished();
 assert.match(await panel('quickStatus'),/已存档/);assert.equal(await main.evaluate(()=>localStorage.getItem('submits')),'3');assert.equal((await getRows()).length,4);
 console.log('PASS: with isolated GM storage, child resumes an approved task re-sent by the parent over BroadcastChannel and submits once.');
 await resumedTab.close();
 scenario='history-throws';
 await launch();await finished();assert.match(await panel('quickStatus'),/已存档/);assert.equal((await getRows()).length,5);
 console.log('PASS: child continues safely when history URL cleanup throws after readiness.');
 scenario='normal';
 await clickPanel('jumpHistory');await clickPanel('savePairs');
 scenario='switch';await launch();await finished();assert.match(await panel('quickStatus'),/已存档/);
 await clickPanel('jumpHistory');
 const exported=JSON.parse(await download('json')).records;
 assert.equal(exported.length,6);assert.deepEqual(exported[0].pairs,JSON.parse(replay[1].response));
 const csv=await download('csv');assert.ok(csv.startsWith('\ufeff'));assert.equal(csv.trim().split('\r\n').length,7);
 assert.ok(csv.includes("'=1+1"));assert.ok(!csv.includes('unchanged draft'));assert.ok(!csv.includes(exported[0].pairs[0][1]));
 await main.evaluate(()=>__testPanel.querySelector('.historyItem').open=true);
 await main.waitForFunction(()=>__testPanel.querySelector('.historyItem pre'));
 const perRow=main.waitForEvent('download',{timeout:4000});
 await main.evaluate(()=>__testPanel.querySelector('.historyItem button').click());
 assert.deepEqual(JSON.parse(readFileSync(await (await perRow).path(),'utf8')).records,[exported[0]]);
 console.log('PASS: model switch, optional 48-pair archive, expandable details, actual JSON/CSV and single-record downloads.');
 scenario='mismatch';const wrong=await launch();await finished();assert.match(await panel('quickStatus'),/强度/);assert.equal(await wrong.evaluate(()=>clicks),0);await wrong.close();
 scenario='normal';const cancelled=await launch();await clickPanel('cancelQuick');await main.waitForTimeout(1200);assert.equal(await cancelled.evaluate(()=>clicks),0);await cancelled.close();
 assert.equal(await main.evaluate(()=>localStorage.getItem('submits')),'5');assert.equal((await getRows()).length,6);
 await clickPanel('save');await launch();await finished();
 assert.match(await panel('quickStatus'),/未存档/);assert.deepEqual(await getRows(),exported);
 await clickPanel('save');
 await main.evaluate(()=>GM_setValue('traceone-work-history',Array.from({length:500},(_,i)=>({time:'2026-12-14',verdict:'retained',used:48,id:String(i)}))));
 await launch();await finished();assert.match(await panel('quickStatus'),/已满/);
 const full=JSON.parse(await download('json')).records;
 assert.equal(full.length,500);assert.equal(full[499].id,'499');assert.equal(full[0].id,'0');
 assert.equal(await main.evaluate(()=>localStorage.getItem('submits')),'7');
 console.log('PASS: save disabled leaves history intact; 500 entries kept and exported in full.');
 assert.deepEqual(pageErrors,[]);await context.close();
 console.log('PASS: effort mismatch and cancellation prevent sending, no duplicate records.');
}
