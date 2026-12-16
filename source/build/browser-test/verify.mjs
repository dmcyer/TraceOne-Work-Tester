import {verifyBank} from './bank.mjs';
import {verifyQuick} from './quick.mjs';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url), {chromium:pw}=require('playwright');
const script=readFileSync('TraceOne-Work-Tester-v1.4.8.user.js','utf8');
const boundary=script.indexOf('/* UI_START */');assert.ok(boundary>0);
const hooks=script.slice(0,boundary)+'\nwindow.__traceTests={fillComposer,readModelControl,switchDisplayedModel,diagnostic,PAIRS48_PROMPT,scoreLocal,PUBLIC_SAMPLES,testReply};})();';
const fixture=`<!doctype html><html><head><meta charset="utf-8"><style>body{font:14px system-ui;margin:0}main{margin:160px auto;width:680px}#composer-area{border:1px solid #aaa;padding:12px}#prompt-textarea{min-height:70px;max-height:180px;overflow:auto;white-space:pre-wrap}button{padding:9px;display:inline-block}header{padding:15px}#menu{padding:8px;border:1px solid #aaa;position:absolute;background:white}</style></head><body><header><button data-testid="model-switcher-dropdown-button" aria-haspopup="menu" aria-controls="menu">GPT-6.2 Sol</button><div role="menu" id="menu" hidden><button role="menuitemradio" data-model-id="gpt-6.3-astra">GPT-6.3 Astra</button><button role="menuitemradio" data-model-id="gpt-6.2-sol">GPT-6.2 Sol</button></div></header><main><h1>Work fixture</h1><div id="composer-area" data-type="unified-composer"><form id="form"><div id="prompt-textarea" contenteditable="true" role="textbox"></div></form><button id="work-send" data-testid="work-composer-send-button" aria-label="发送" disabled>↑</button><button aria-label="Voice mode">Voice</button></div></main><script>window.clicks=0;window.lastSubmitted='';const editor=document.getElementById('prompt-textarea'),send=document.getElementById('work-send'),picker=document.querySelector('[data-testid=model-switcher-dropdown-button]'),menu=document.getElementById('menu');editor.addEventListener('paste',e=>{if(!e.clipboardData)return;e.preventDefault();editor.textContent=e.clipboardData.getData('text/plain');editor.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste'}));});editor.addEventListener('input',()=>{send.disabled=!editor.innerText.trim()|| !!window.forceDisabled;});send.addEventListener('click',()=>{window.clicks++;window.lastSubmitted=editor.innerText;editor.textContent='';editor.dispatchEvent(new InputEvent('input',{bubbles:true}));});picker.onclick=()=>menu.hidden=!menu.hidden;for(const opt of menu.children){opt.onclick=()=>{picker.textContent=opt.textContent;menu.hidden=true;};}window.GM_getValue=(k,v)=>v;window.GM_setValue=()=>{};window.GM_setClipboard=t=>{window.copied=t};const attach=Element.prototype.attachShadow;Element.prototype.attachShadow=function(o){const root=attach.call(this,o);if(this.id==='traceone-work-tester-host')window.__testPanel=root;return root;};</script></body></html>`;
let browser;
try{
 try{
   const channel = process.platform==='win32' ? 'msedge' : undefined;
   browser=await pw.launch({headless:true,channel});
   console.log('Browser:',channel || 'chromium',browser.version());
 }
 catch(error){if(process.platform!=='linux')throw error;const {default:chromium}=await import('@sparticuz/chromium');const executablePath=await chromium.executablePath();console.log('Chromium available:',executablePath);browser=await pw.launch({executablePath,headless:true,args:[...chromium.args,'--no-sandbox']});}
 const page=await browser.newPage({viewport:{width:1280,height:900}});await page.route('**/*',r=>r.request().url().startsWith('https://chatgpt.com/')?r.fulfill({status:200,contentType:'text/html',body:fixture}):r.abort());
 const reset=async(path='/work')=>{await page.goto('https://chatgpt.com'+path);await page.addScriptTag({content:hooks});};
 await reset();const prompt=await page.evaluate(()=>__traceTests.PAIRS48_PROMPT);
 let r=await page.evaluate(()=>__traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,false));assert.equal(r.code,'filled');assert.equal(await page.evaluate(()=>document.getElementById('prompt-textarea').innerText.trim()),prompt);
 r=await page.evaluate(()=>__traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true));assert.equal(r.code,'submitted');assert.equal(await page.evaluate(()=>clicks),1);assert.equal((await page.evaluate(()=>lastSubmitted)).trim(),prompt);console.log('PASS: browser-native Work fixture, paste updates enabled state, external send button, exact submission.');
 await reset();await page.evaluate(()=>{document.getElementById('prompt-textarea').textContent='SECRET DRAFT';});r=await page.evaluate(()=>__traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true));assert.equal(r.code,'draft');assert.equal(await page.evaluate(()=>document.getElementById('prompt-textarea').innerText),'SECRET DRAFT');assert.equal(await page.evaluate(()=>clicks),0);console.log('PASS: preserve draft.');
 await reset();await page.evaluate(()=>{window.forceDisabled=true;});r=await page.evaluate(()=>__traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true));assert.equal(r.code,'disabled');assert.equal(await page.evaluate(()=>clicks),0);let diag=await page.evaluate(()=>__traceTests.diagnostic(__traceTests.PAIRS48_PROMPT));assert.equal(diag.sendState,'disabled');assert.ok(diag.composer.exactTestPrompt);assert.ok(!JSON.stringify(diag).includes(prompt));console.log('PASS: disabled remains disabled, diagnostic includes exact-prompt boolean, no answer.');
 await reset();await page.evaluate(()=>{const other=document.getElementById('work-send').cloneNode(true);other.id='work-send-two';document.getElementById('work-send').after(other);});r=await page.evaluate(()=>__traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true));assert.equal(r.code,'ambiguous');assert.equal(await page.evaluate(()=>clicks),0);console.log('PASS: ambiguous buttons not clicked.');
 await reset('/work/c/mock-private-id');r=await page.evaluate(()=>__traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true));assert.equal(r.code,'manual_thread');assert.equal(await page.evaluate(()=>clicks),0);diag=await page.evaluate(()=>__traceTests.diagnostic(__traceTests.PAIRS48_PROMPT));assert.ok(!JSON.stringify(diag).includes('mock-private-id'));console.log('PASS: old thread requires manual send and diagnostics redact path.');
 await reset();r=await page.evaluate(()=>__traceTests.switchDisplayedModel('gpt-6.3-astra'));assert.equal(r.code,'model_switched');assert.equal(await page.evaluate(()=>__traceTests.readModelControl().label),'gpt-6.3-astra');r=await page.evaluate(()=>__traceTests.switchDisplayedModel('gpt-6-luna'));assert.equal(r.code,'model_menu_open');assert.equal(await page.evaluate(()=>__traceTests.readModelControl().label),'gpt-6.3-astra');console.log('PASS: exact model switch only, missing target does not switch.');
 // Score in an actual browser JS runtime using the single-file artifact.
 await reset();for(const row of await page.evaluate(()=>__traceTests.PUBLIC_SAMPLES)){const pred=await page.evaluate(text=>__traceTests.scoreLocal(text),row.response);assert.equal(pred.label,row.model);}console.log('PASS: 11 public samples score in actual browser engine.');
 const replay=readFileSync('TraceOne-Web-Tester/tests/confirmation-astra63-v1.jsonl','utf8').trim().split('\n').map(JSON.parse);const predictions=await page.evaluate(async rows=>{const out=[];for(const row of rows){out.push((await __traceTests.scoreLocal(row.response)).label);}return out;},replay);assert.deepEqual(predictions,replay.map(r=>r.label));console.log('PASS: 165/165 published predictions reproduced in actual browser engine.');
 // Mount the complete versioned artifact. Open closed shadow root using the fixture-only test hook.
 await page.goto('https://chatgpt.com/work');const pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));await page.addScriptTag({content:script});
 await page.evaluate(()=>__testPanel.getElementById('launcher').click());
 assert.equal(await page.evaluate(()=>__testPanel.getElementById('panel').hidden),false);await page.evaluate(()=>{const select=__testPanel.getElementById('expected');select.value='gpt-6.3-astra';select.dispatchEvent(new Event('change',{bubbles:true}));});assert.match(await page.evaluate(()=>__testPanel.getElementById('expectedText').textContent),/GPT-6.3 Astra/);
 assert.equal(await page.evaluate(()=>document.querySelector('[data-testid=model-switcher-dropdown-button]').textContent),'GPT-6.2 Sol');
 await page.evaluate(()=>__testPanel.getElementById('switchModel').click());await page.waitForFunction(()=>__testPanel.getElementById('action').textContent.includes('已确认网页显示模型切换'));assert.equal(await page.evaluate(()=>document.querySelector('[data-testid=model-switcher-dropdown-button]').textContent),'GPT-6.3 Astra');
 await page.evaluate(()=>__testPanel.getElementById('send').click());await page.waitForFunction(()=>__testPanel.getElementById('action').textContent.includes('已确认提交一次'));assert.equal(await page.evaluate(()=>clicks),1);
 await page.evaluate(()=>__testPanel.getElementById('diagnostic').click());await page.waitForFunction(()=>window.copied);assert.equal(JSON.parse(await page.evaluate(()=>copied)).version,'1.4.8');
 await page.evaluate(()=>__testPanel.getElementById('sample').click());await page.evaluate(()=>__testPanel.getElementById('analyze').click());await page.waitForFunction(()=>!__testPanel.getElementById('result').hidden);assert.match(await page.evaluate(()=>__testPanel.getElementById('resultTitle').textContent),/指纹一致/);assert.deepEqual(pageErrors,[]);console.log('PASS: complete userscript panel dropdown, actual model switch, one send, metadata diagnostics, public sample analysis in real Chromium fixture.');
 // Work UI observed in Edge: combined model and effort, separate nested radio list,
 // pointerdown trigger, and a native send button that replaces voice after paste.
 await reset('/');
 await page.evaluate(()=>{
   document.querySelector('header').remove();
   const area=document.querySelector('#composer-area');
   area.innerHTML='<div contenteditable="true" aria-label="使用 ChatGPT 工作"><p><br></p></div><button aria-haspopup="menu" aria-label="选择 ChatGPT 模型"><span>GPT-6.3 Astra</span><span>Max</span></button><button aria-label="听写"></button><button aria-label="开始语音"></button>';
   const editor=area.firstElementChild, picker=editor.nextElementSibling, send=area.lastElementChild;
   editor.onpaste=e=>{
     e.preventDefault();
     editor.replaceChildren(...e.clipboardData.getData('text/plain').split('\n').map(line=>{
       const p=document.createElement('p');
       if(line) p.textContent=line;
       else p.append(document.createElement('br'));
       return p;
     }));
     send.setAttribute('aria-label','发送');
   };
   send.onclick=()=>{window.clicks++;editor.replaceChildren()};
   picker.onpointerdown=e=>{
     e.preventDefault();
     const menu=document.createElement('div');
     menu.role='menu';
     document.body.append(menu);
     menu.onkeydown=event=>{if(event.key==='Escape')menu.remove()};
     function display(level){
       menu.innerHTML='<div role="menuitem">选择模型</div><div role="menuitem">强度</div>';
       picker.innerText='选择推理强度';
       menu.firstChild.onclick=()=>{
         menu.innerHTML='<div role="menuitemradio">GPT-6.2 Astra</div><div role="menuitemradio">GPT-6.2 Sol</div><div role="menuitemradio">GPT-5.6 Sol 将于 12月23日 下线</div>';
         for (const item of menu.children) item.onclick=()=>{
           const target=item.innerText.split(' 将于')[0];
           display('轻度');
           menu.addEventListener('keydown',()=>picker.innerText=target+' '+level);
         };
       };
     }
     display('轻度');
   };
 });
 assert.equal((await page.evaluate(()=>__traceTests.readModelControl().effort)),'Max');
 assert.equal((await page.evaluate(()=>__traceTests.switchDisplayedModel('gpt-6.2-sol'))).code,'model_switched');
 assert.equal((await page.evaluate(()=>__traceTests.readModelControl().label)),'gpt-6.2-sol');
 assert.equal((await page.evaluate(()=>__traceTests.switchDisplayedModel('gpt-5.6-sol'))).code,'model_switched');
 assert.equal(await page.evaluate(()=>__traceTests.diagnostic(__traceTests.PAIRS48_PROMPT).sendState),'missing');
 assert.equal(await page.evaluate(async()=> (await __traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true)).code),'submitted');
 assert.equal(await page.evaluate(async()=> (await __traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true)).code),'already_clicked');
 assert.equal(await page.evaluate(()=>clicks),1);
 console.log('PASS: Work submenu, combined label, retirement note, voice to send, repeat guard.');
 await reset('/');
 await page.evaluate(()=>{
   const main=document.querySelector('main');
   main.innerHTML='<div data-message-author-role="user" style="white-space:pre-wrap"></div><div data-message-author-role="assistant"></div>';
   main.firstChild.innerText=__traceTests.PAIRS48_PROMPT;
   main.lastChild.innerText=__traceTests.PUBLIC_SAMPLES[0].response;
 });
 assert.equal(await page.evaluate(()=>__traceTests.testReply(document.querySelector('main'))),await page.evaluate(()=>__traceTests.PUBLIC_SAMPLES[0].response));
 await page.evaluate(()=>document.querySelector('main').firstChild.innerText='Other question');
 assert.equal(await page.evaluate(()=>__traceTests.testReply(document.querySelector('main'))),'');
 assert.equal(await page.evaluate(async()=> (await __traceTests.scoreLocal('[]')).path),'invalid');
 console.log('PASS: reply scoped to original prompt and invalid input rejected.');
 await reset('/');
 const changed = await page.evaluate(async()=>{
   document.querySelector('#prompt-textarea').addEventListener('paste',()=>{
     document.querySelector('header button').textContent='GPT-6.3 Astra';
   });
   return __traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true,'gpt-6.2-sol');
 });
 assert.equal(changed.code,'model_changed');
 assert.equal(await page.evaluate(()=>clicks),0);
 await reset('/');
 await page.evaluate(()=>{
   document.querySelector('#form').insertAdjacentHTML('afterbegin','<div data-testid="file-preview">file</div>');
 });
 assert.equal(await page.evaluate(async()=> (await __traceTests.fillComposer(__traceTests.PAIRS48_PROMPT,true)).code),'attachment');
 assert.equal(await page.evaluate(()=>clicks),0);
 console.log('PASS: model changes during fill and attachments both stop submission.');

 async function testPanelSend(navigate, workLayout=false, sampleIndex=0) {
   // Both replies contain 48 pairs. The reference scorer accepts 47 in the first and 48 in the second.
   const sample=replay[sampleIndex];
   await page.goto('https://chatgpt.com/');
   await page.evaluate(()=>{
     window.saved={'traceone-work-history':[{time:'2026-12-13',predicted:'gpt-6.1-sol',verdict:'old',used:48}]};
     window.GM_getValue=(k,fallback)=>saved[k]??fallback;
     window.GM_setValue=(k,v)=>saved[k]=v;
   });
   await page.addScriptTag({content:script});
   await page.evaluate(({response,workLayout})=>{
     document.querySelector('#work-send').addEventListener('click',()=>{
       history.pushState({},'', '/c/test');
       const main=document.querySelector('main');
       if(workLayout){
         const area=document.createElement('section');
         area.setAttribute('aria-label','对话');
         area.innerHTML='<div><div><span></span><button>显示更多</button></div><div><button aria-label="复制消息"></button></div></div><div><h5>ChatGPT 说</h5><div class="work-output"></div><button aria-label="复制"></button></div>';
         area.querySelector('span').textContent=window.lastSubmitted.replace(/\s+/g,' ');
         const output=area.querySelector('.work-output');
         const json=JSON.stringify(JSON.parse(response));
         for(let i=0;i<json.length;i+=15){
           const piece=document.createElement('span');
           piece.textContent=json.slice(i,i+15);
           output.append(piece);
         }
         main.append(area);
         return;
       }
       const user=document.createElement('div'),assistant=document.createElement('div');
       user.dataset.messageAuthorRole='user';
       user.style.whiteSpace='pre-wrap';
       user.innerText=window.lastSubmitted;
       assistant.dataset.messageAuthorRole='assistant';
       assistant.innerText=response;
       main.append(user,assistant);
     });
     __testPanel.getElementById('launcher').click();
     __testPanel.getElementById('refreshModel').click();
     __testPanel.getElementById('send').click();
   },{response:sample.response,workLayout});
   await page.waitForFunction(()=>__testPanel.getElementById('action').textContent.includes('已确认提交一次'));
   if(navigate) {
     await page.goBack();
     await page.waitForTimeout(2500);
     assert.equal(await page.evaluate(()=>__testPanel.getElementById('answerFrame').contentDocument.getElementById('answer').value),'');
     assert.equal(await page.evaluate(()=>saved['traceone-work-history'].length),1);
     return;
   }
   await page.waitForFunction(()=>!__testPanel.getElementById('result').hidden,null,{timeout:8000});
   const entries=await page.evaluate(()=>saved['traceone-work-history']);
   assert.equal(await page.evaluate(()=>clicks),1);
   assert.equal((await page.evaluate(()=>lastSubmitted)).trim(),prompt);
   assert.equal(entries.length,2);
   assert.equal(entries[0].used,[47,48][sampleIndex]);
   {
     const actual=await page.evaluate(()=>__testPanel.getElementById('answerFrame').contentDocument.getElementById('answer').value);
     assert.deepEqual(JSON.parse(actual),JSON.parse(sample.response));
   }
   assert.equal(entries[0].predicted,sample.label);
   assert.equal(entries[0].webModel,'gpt-6.2-sol');
   assert.equal(entries[1].verdict,'old');
   assert.equal(entries[0].source,'work');
   assert.ok(!JSON.stringify(entries).includes('Nike'));
 }
 await testPanelSend(false);
 await testPanelSend(true);
 await testPanelSend(false,true);
 await testPanelSend(false,true,1);
 console.log('PASS: one local submit, split Work reply without role markers, all 48 pairs, automatic scoring and history.');
 assert.deepEqual(pageErrors,[]);
 console.log('PASS: automatic local scoring, old history retained, no answer in history, navigation cancels capture.');
 await page.goto('https://chatgpt.com/');
 await page.setViewportSize({width:1458,height:917});
 await page.addStyleTag({content:'#work-send {float:right}'});
 await page.addScriptTag({content:script});
 await page.evaluate(()=>{
   __testPanel.getElementById('launcher').click();
   __testPanel.getElementById('refreshModel').click();
   __testPanel.getElementById('sample').click();
   const target=__testPanel.getElementById('expected');
   target.value='gpt-6.3-astra';
   target.dispatchEvent(new Event('change'));
   __testPanel.getElementById('analyze').click();
 });
 await page.waitForFunction(()=>!__testPanel.getElementById('result').hidden);
 assert.equal(await page.evaluate(()=>__testPanel.getElementById('prediction').textContent),'GPT-6.2 Sol');
 assert.equal(await page.evaluate(()=>__testPanel.getElementById('expectation').textContent),'GPT-6.2 Sol');
 assert.equal(await page.evaluate(()=>__testPanel.getElementById('result').dataset.verdict),'match');
 assert.equal(await page.evaluate(()=>__testPanel.getElementById('history').childElementCount),0);
 assert.ok(await page.evaluate(()=>__testPanel.getElementById('panel').getBoundingClientRect().right < document.querySelector('#work-send').getBoundingClientRect().left));
 console.log('PASS: self-check uses sample label, skips history, and leaves native send control exposed.');
 await page.goto('https://chatgpt.com/c/test');
 await page.addScriptTag({content:script});
 await page.evaluate(({question,response})=>{
   const area=document.createElement('section');
   area.setAttribute('aria-label','对话');
   area.innerHTML='<div><div><span></span><button>显示更多</button></div><div><button aria-label="复制消息"></button></div></div><div><h5>ChatGPT 说</h5><div class="markdown"></div><button aria-label="复制"></button></div>';
   area.querySelector('span').textContent=question.replace(/\s+/g,' ');
   const message=area.querySelector('.markdown');
   message.className='work-output';
   for (const line of response.split('\n')) {
     const div=document.createElement('div');
     div.textContent=line;
     message.append(div);
   }
   document.querySelector('main').append(area);
   __testPanel.getElementById('launcher').click();
   __testPanel.getElementById('readPage').click();
 },{question:prompt,response:replay[0].response});
 await page.waitForFunction(()=>!__testPanel.getElementById('result').hidden,null,{timeout:5000});
 assert.match(await page.evaluate(()=>__testPanel.getElementById('resultSource').textContent),/本页原题回复/);
 await page.evaluate(response=>{
   __testPanel.getElementById('clear').click();
   const answer=__testPanel.getElementById('answerFrame').contentDocument.getElementById('answer');
   answer.focus();
   document.addEventListener('paste',()=>document.getElementById('prompt-textarea').textContent='misdirected',true);
   const data=new DataTransfer();
   data.setData('text/plain',response);
   answer.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,composed:true,cancelable:true,clipboardData:data}));
 },replay[0].response);
 await page.waitForFunction(()=>!__testPanel.getElementById('result').hidden,null,{timeout:5000});
 assert.equal(await page.evaluate(()=>document.getElementById('prompt-textarea').innerText),'');
 assert.match(await page.evaluate(()=>__testPanel.getElementById('resultSource').textContent),/粘贴回答/);
 assert.deepEqual(pageErrors,[]);
 console.log('PASS: collapsed Work question, same-page scoring and isolated paste.');

 await verifyBank({browser,fixture,script,assert,readFileSync});
 await verifyQuick({browser,fixture,script,replay,pageErrors,assert,readFileSync});
}finally{await browser?.close();}
