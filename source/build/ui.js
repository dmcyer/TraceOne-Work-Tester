const get = (key, fallback) => {try{return GM_getValue(key,fallback);}catch{return fallback;}};
const set = (key,value) => {try{GM_setValue(key,value);return true;}catch{return false;}};
const copy = text => {if(typeof GM_setClipboard==='function'){GM_setClipboard(text,'text');return Promise.resolve();}return navigator.clipboard.writeText(text);};
const host=document.createElement('div');
if (!document.getElementById('traceone-work-tester-host')) {
 host.id='traceone-work-tester-host'; document.documentElement.append(host);
 const shadow=host.attachShadow({mode:'closed'});
 shadow.innerHTML=`<style>
 :host{all:initial;position:fixed;right:18px;bottom:18px;z-index:2147483600;display:block;font-family:system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
 *{box-sizing:border-box}button,select,textarea,input{font:inherit}button{cursor:pointer}button:disabled{opacity:.55;cursor:not-allowed}
 #launcher{border:1px solid #d2e9dc;color:#e4fff1;background:#173c30;border-radius:999px;padding:10px 15px;font:600 13px/1.4 system-ui;box-shadow:0 5px 25px #0003;float:right}
 #panel{width:min(380px, calc(100vw - 36px));max-height:min(84vh,850px);overflow:auto;border-radius:16px;background:#f1f6f2;color:#17352d;border:1px solid #b5c9be;box-shadow:0 10px 45px #0003;margin-bottom:8px;font:13px/1.5 system-ui,sans-serif}
 [hidden]{display:none!important}header{position:sticky;top:0;z-index:1;background:#173c30;color:#ecfff4;padding:15px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px}header h2{font-size:18px;line-height:1.3;margin:0 0 2px}header small{color:#acd7c0;font-size:11px}header button{border:0;color:#e4fff1;background:transparent;line-height:1;font-size:22px;padding:0 4px}
 .body{padding:12px;display:grid;gap:10px}.note{font-size:11.5px;line-height:1.5;padding:9px;background:#fff5d8;color:#705518;border-radius:8px}.section{background:#fff;border:1px solid #dce8df;border-radius:11px;padding:12px;display:grid;gap:8px}.section h3{font-size:14px;margin:0}.eyebrow{color:#227959;font-size:10px;font-weight:700;letter-spacing:.09em}label,small,.muted{font-size:11.5px;color:#526a5e}p{margin:0;overflow-wrap:anywhere}.status{font-size:12px;color:#3e6453;overflow-wrap:anywhere}.status.error{color:#ac4034}
 select,textarea{width:100%;border:1px solid #cbdad0;border-radius:8px;background:#fff;color:#17352d;padding:8px}textarea{resize:vertical;min-height:80px;font:12px/1.4 ui-monospace,monospace}
 .row{display:flex;gap:7px;flex-wrap:wrap;align-items:center}.row button{flex:1}#send{flex:1.4}#action{min-height:36px}.btn{border:1px solid #cbdad0;border-radius:8px;background:#e9f5ee;color:#195d44;padding:8px 10px;font-weight:600}.primary{border-color:#176f50;background:#176f50;color:#fff}.quiet{background:none;border:0;color:#176f50;padding:3px 0;font-weight:600;flex:0 0 auto!important;white-space:nowrap}.check{display:flex;gap:6px;align-items:flex-start}.check input{accent-color:#176f50}summary{cursor:pointer;color:#176f50;font-size:12px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:10px;max-height:180px;overflow:auto;padding:6px;background:#eff5ef;border-radius:6px;margin:5px 0 0}
 #result{scroll-margin-top:64px}#result[data-verdict="match"]{border-color:#479c7b}#result[data-verdict="mismatch"]{border-color:#ca9258}#resultTitle{font-size:17px;margin:0}.metrics{display:grid;grid-template-columns:1fr 1fr;gap:6px}.metrics div{padding:7px;border-radius:6px;background:#eff5ef;min-width:0}.metrics strong{display:block;font-size:12px;overflow-wrap:anywhere}.metrics span{font-size:10px;color:#526a5e}.historyItem{border-top:1px solid #dce8df;padding:6px 0 0;font-size:11.5px;overflow-wrap:anywhere}a{color:#176f50}button:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #479c7b;outline-offset:2px}
 @media(prefers-color-scheme:dark){#panel{background:#14231d;color:#ecf7f0;border-color:#3f5547}.section{background:#1b2d24;border-color:#344b3e}.eyebrow,.quiet,a,summary{color:#9bdfbc}label,small,.muted,.metrics span{color:#b6c9ba}.note{background:#39301d;color:#f1dcaa}select,textarea{background:#17271f;color:#edf7ef;border-color:#3f5547}.btn{background:#244a37;color:#c4f5d9;border-color:#3b624a}.primary{background:#a0e3bd;color:#163b2a}.metrics div,pre{background:#14231d}.status{color:#a6d8b9}.status.error{color:#ffaea0}.historyItem{border-color:#344b3e}}
 @media(max-width:1640px){#panel{position:fixed;left:14px;bottom:62px;max-height:min(84vh,calc(100vh - 84px))}}
 #panel{overscroll-behavior:contain}#sample{white-space:nowrap;min-width:max-content}
 #panel[data-thread]{left:auto;right:16px}
 .dock{display:flex;gap:6px;justify-content:flex-end;align-items:center;font:600 13px/1.4 system-ui}
 #quick{border-radius:999px;padding:10px 14px;box-shadow:0 3px 12px #0002}
 .historyItem summary{white-space:pre-line;line-height:1.6}.historyItem dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:8px 0}.historyItem dt{opacity:.75}.historyItem dd{margin:0;overflow-wrap:anywhere}
 .body,.section{grid-template-columns:minmax(0,1fr)}#history{display:grid;gap:6px;min-width:0}#quickStatus{font-weight:600}#archive[open]{display:grid}
 #bankDetails:not([open]){display:block}#bankDetails[open]{display:grid}#bankDetails summary{font-weight:600}
 #archive:not([open]){display:block}#archive summary{font-weight:600}#archive[open]>summary{margin-bottom:8px}
 </style>
 <section id="panel" hidden aria-label="TraceOne Work 指纹测试"><header><div><h2>TraceOne · Work 指纹测试</h2><small>v${VERSION} · 48 对冻结题 · 本地评分</small></div><button id="close" type="button" aria-label="关闭面板">×</button></header><div class="body">
 <div class="section"><span class="eyebrow">一键检测 · 当前网页型号</span><p class="status" id="quickStatus" role="status">在独立标签页发送一次，结果会显示在这里。</p><button id="cancelQuick" hidden class="btn">停止检测</button><button class="quiet" id="jumpHistory">查看历史与导出 ↓</button></div>
 <div class="note"><strong>手动发送请使用空白对话。</strong>参考数据来自 Codex Low；Work 的系统提示、上下文和推理档位可能改变指纹。结果不是模型身份或降智证明。</div>
 <details class="section" id="bankDetails"><summary>参考库与评分器 · 检查更新</summary>
 <p class="muted" id="bankInfo"></p>
 <small>数据和评分器由 <a id="bankLink" target="_blank" rel="noopener noreferrer">TraceOne</a> 提供，基于 ModelTrace。仅点更新时连接 GitHub，不发送回答或历史。评分器变更需升级脚本。</small>
 <div class="row"><button class="btn" id="bankUpdate">检查并更新参考库</button><button class="btn" id="bankReset">恢复内置库</button></div>
 <p class="status" id="bankStatus" role="status"></p></details>
 <div class="section"><span class="eyebrow">01 / 手动测试</span><label for="expected">目标模型</label><select id="expected"><option value="">仅识别，不指定对照目标</option></select><p id="expectedText" class="status">未指定对照目标</p><p id="pageModel" class="muted">网页模型显示：待检查</p><div class="row"><button id="switchModel" class="btn">切换网页模型</button><button id="refreshModel" class="btn">使用当前模型</button></div>
 <label class="check"><input id="capture" type="checkbox" checked> 单次发送后自动分析本题回复</label><button id="fill" class="btn primary">填入原题</button><div class="row"><button id="send" class="btn">填入并发送一次</button><button id="copy" class="btn">复制原题</button></div><p id="action" class="status" role="status">请先确认页面型号与强度。</p><p id="composerState" class="muted">发送控件：待检查</p><button id="diagnostic" class="btn">复制页面诊断（不含聊天内容）</button><small>仅复制控件状态及型号。</small>
 <details><summary>查看完整冻结原题</summary><pre id="question"></pre></details></div>
 <div class="section"><span class="eyebrow">02 / 分析</span><p class="muted">也可通过网页复制回答，再粘贴完整 JSON。</p><textarea id="answer" rows="5" spellcheck="false" aria-label="完整模型回答" placeholder='例如 [[247,"Nike"], ...]'></textarea>
 <div class="row"><button id="analyze" class="btn primary" disabled>分析指纹</button><button id="clear" class="btn">清空</button></div><label class="check"><input id="auto" type="checkbox" checked> 粘贴后自动分析</label><label class="check"><input id="save" type="checkbox" checked> 保存详细检测记录（逐项答案可在历史中另选）</label><div class="row"><button id="sample" class="quiet">试用公开样本</button><small id="length">0 字符</small></div><p id="analysis" class="status" role="status">所有参考数据已内置。</p></div>
 <div id="result" class="section" hidden><span class="eyebrow" id="resultSource">03 / 结果</span><h3 id="resultTitle"></h3><p id="resultDetail" class="muted"></p><div class="metrics"><div><span>指纹预测</span><strong id="prediction"></strong></div><div><span>参考目标</span><strong id="expectation"></strong></div><div><span>有效数字</span><strong id="pairs"></strong></div><div><span>支持分 / 阈值</span><strong id="score"></strong></div></div><p class="muted" id="format"></p><button id="copyResult" class="btn">复制检测摘要</button></div>
 <details id="archive" class="section"><summary id="historyTitle">本地历史</summary>
 <label class="check"><input type="checkbox" id="savePairs">额外保存数字与品牌答案（仅对新记录生效）</label>
 <small>JSON 含已保存的逐项答案，CSV 仅含检测指标。达到 500 条后暂停写入，请先导出备份。</small>
 <div class="row"><button id="json" class="btn">导出 JSON</button><button id="csv" class="btn">导出 CSV</button></div>
 <p class="status" role="status" id="archiveStatus"></p><div id="history"></div><button id="clearHistory" class="quiet">清除历史</button></details>
 <small>非官方工具。<a href="https://github.com/wangchao0708/TraceOne" target="_blank" rel="noopener noreferrer">上游 TraceOne</a> · 内置 Codex Low 参考库 b0e0649。</small>
 </div></section><div class="dock"><button id="quick" class="btn primary" title="在独立新对话发送一次测试，使用一次模型请求">一键检测 · 发 1 次</button><button id="launcher" type="button" aria-expanded="false">◎ 模型指纹测试</button></div>`;
 // Keyboard shortcuts in the host document can redirect paste to its composer
 // before a shadow-root listener runs. Keep the answer in a blank local frame.
 const answer = shadow.getElementById('answer');
 const field = document.createElement('iframe');
 field.id='answerFrame';
 field.title='TraceOne 本地评分输入区';
 field.style.cssText='width:100%;height:104px;border:0;display:block;color-scheme:light dark';
 answer.before(field);
 const frameDoc=field.contentDocument;
 if (frameDoc?.body) {
   frameDoc.body.style.cssText='margin:0;background:transparent;color-scheme:light dark';
   answer.style.cssText='display:block;width:100%;height:104px;box-sizing:border-box;padding:8px;resize:none;border:1px solid #648776;border-radius:8px;font:12px/1.4 monospace';
   frameDoc.body.append(answer);
 } else field.remove();
 const $ = id => id==='answer' ? answer : shadow.getElementById(id);
 const readPage = document.createElement('button');
 readPage.type='button';
 readPage.id='readPage';
 readPage.className='btn';
 readPage.textContent='分析本页原题回复';
 (field.isConnected ? field : answer).before(readPage);
 let latest = null, busy = false, origin = 'user', watchId = 0;
 let measured = null, sampleModel = '', waitingForReply = null;
 let visitedThread = false;
 // Invalidate the pending test before a user can open a different conversation.
 const stopWatching = ()=>{watchId++;waitingForReply=null;};
 window.addEventListener('popstate',stopWatching);
 window.addEventListener('pagehide',stopWatching);
 document.addEventListener('click',event=>{
   if (event.isTrusted && event.target.closest?.('a,button,[role="button"],[role="link"]')) stopWatching();
 },true);
 for (const id of models) $('expected').append(new Option(name(id),id));
 const lastExpected = get('traceone-work-expected','');
 if (models.includes(lastExpected)) $('expected').value=lastExpected;
 for (const id of ['save','auto','capture','savePairs']) {
   $(id).checked = get('traceone-work-'+id,id!=='savePairs')!==false;
   $(id).onchange = ()=>{
     set('traceone-work-'+id,$(id).checked);
     if (id==='capture') stopWatching();
     if(id==='save') $('savePairs').disabled=!$('save').checked;
   };
 }
 $('savePairs').disabled=!$('save').checked;
 $('jumpHistory').onclick=()=>{$('archive').open=true;renderHistory();$('archive').scrollIntoView({block:'nearest'});};
 $('question').textContent = PAIRS48_PROMPT;
 function show(id,text,error=false) {
   const el = $(id);
   if (el.textContent!==text) el.textContent=text;
   el.classList.toggle('error',error);
 }

 function updatePageStatus() {
   const info = readModelControl();
   const editor = locateEditor();
   const state = sendState(editor);
   const text = info.label ? name(info.label) + (info.effort ? ' · '+info.effort : '') : '请检查网页模型菜单';
   show('pageModel','网页显示 '+text);
   show('composerState','发送控件 '+sendLabels[state.kind]);
   const target = $('expected').value;
   const different = !!target && target!==info.label;
   show('expectedText',different ? '目标 '+name(target)+' 与网页显示不同，请先切换或使用当前模型。' :
     (target ? '参考目标 '+name(target) : '仅识别指纹'), different);
   $('send').disabled = busy || different || !fresh() || attemptedRoute===location.pathname;
   $('switchModel').disabled = busy || !target;
   $('refreshModel').disabled = busy;
   $('fill').disabled = busy;
   readPage.disabled=busy || !conversationRoute();
   $('panel').toggleAttribute('data-thread',conversationRoute());
   if (!fresh() && !measured && !busy) show('composerState','已有会话 · 可分析本页原题回复');
   return info;
 }
 function toggle(open) {
   $('panel').hidden=!open;
   $('launcher').setAttribute('aria-expanded',String(open));
   if (open) updatePageStatus();
 }
 $('launcher').onclick = ()=>toggle($('panel').hidden);
 $('close').onclick = ()=>toggle(false);
 setInterval(()=>{
   if (attemptedRoute!==null) {
     if (!fresh()) visitedThread=true;
     else if (visitedThread && !busy) {
       attemptedRoute=null;
       visitedThread=false;
       stopWatching();
       measured=null;
       if (origin==='work') {
         $('answer').value='';
         resetInput();
       }
     }
   }
   if (!$('panel').hidden && !document.hidden && !busy) updatePageStatus();
 },1200);
 function updateInput() {
   const n = $('answer').value.length;
   $('length').textContent = n.toLocaleString()+' 字符';
   $('analyze').disabled = busy || !$('answer').value.trim();
 }
 function lock(value) {
   busy=value;
   $('savePairs').disabled=busy || !$('save').checked;
   for (const id of ['expected','clear','sample','answer','quick','save','capture','bankUpdate','bankReset']) $(id).disabled=value;
   updateInput();
   updatePageStatus();
 }
 function hideResult() {
   latest=null;
   $('result').hidden=true;
 }
 /* INSERT archive */
 /* INSERT bank */
 function selectTarget(id) {
   $('expected').value=id;
   set('traceone-work-expected',id);
   hideResult();
   updatePageStatus();
 }
 $('expected').onchange=()=>selectTarget($('expected').value);
 $('refreshModel').onclick=()=>{
   const current = updatePageStatus().label;
   if (!models.includes(current)) return show('action','当前显示的型号没有对应的参考库。',true);
   selectTarget(current);
   show('action','已将 '+name(current)+' 设为指纹对照目标。');
 };
 $('switchModel').onclick=async()=>{
   if (busy) return;
   lock(true);
   show('action','正在打开网页模型菜单…');
   try {
     const o = await switchDisplayedModel($('expected').value);
     show('action',o.message,!['model_already','model_switched'].includes(o.code));
   } catch {
     show('action','无法切换，请核对网页菜单。',true);
   } finally {
     lock(false);
   }
 };

 async function collect(id,manual=false) {
   const active = ()=>id===watchId && (manual || $('capture').checked) && !$('answer').value && !busy;
   const {text,reason} = await waitForTestReply(active,manual);
   if (!active()) return;
   if (!text) {
     show('action',reason+'。可使用网页复制后粘贴。',true);
     return show('analysis',reason+'。请使用网页复制按钮，再粘贴到分析框。',true);
   }
   origin=manual ? 'page' : 'work';
   $('answer').value=text;
   updateInput();
   show('action','已核对本页原题及唯一回复。');
   await analyze();
 }
 readPage.onclick=async()=>{
   if (busy || !conversationRoute()) return;
   if ($('answer').value) return show('analysis','请先清空分析框，再读取本页回复。',true);
   show('analysis','正在核对原题与本页回答…');
   show('action','正在核对原题与本页回答…');
   await collect(++watchId,true);
 };
 async function inputAction(send) {
   if (busy) return;
   const info = updatePageStatus();
   if (send && $('send').disabled) return;
   const id = ++watchId;
   lock(true);
   show('action','正在校验工作页和完整原题…');
   try {
     const o = await fillComposer(PAIRS48_PROMPT,send,send ? $('expected').value : '');
     show('action',o.message,!['filled','submitted'].includes(o.code));
     if (o.code==='submitted') {
       measured={webModel:info.label || null,effort:info.effort || null,started:Date.now()};
       if (id===watchId && $('capture').checked && !$('answer').value) {
         show('analysis','正在等待本题回复，也可手动粘贴。');
         waitingForReply=id;
         setTimeout(()=>collect(id).finally(()=>{if(waitingForReply===id)waitingForReply=null;}),0);
       }
     }
   } catch {
     show('action','操作未完成，请核对网页状态和诊断。',true);
   } finally {
     lock(false);
   }
 }
 $('fill').onclick=()=>inputAction(false);
 $('send').onclick=()=>inputAction(true);
 $('copy').onclick=async()=>{
   try {await copy(PAIRS48_PROMPT); show('action','原题已复制。');}
   catch {show('action','请展开完整原题后手动复制。',true);}
 };
 $('diagnostic').onclick=async()=>{
   try {
     await copy(JSON.stringify(diagnostic(PAIRS48_PROMPT),null,2));
     show('action','已复制页面诊断。');
     updatePageStatus();
   } catch {show('action','诊断复制失败。',true);}
 };
 function resetInput() {
   stopWatching();
   origin='user';
   updateInput();
   hideResult();
   show('analysis',$('answer').value ? '等待分析。' : '请粘贴完整回答。');
 }
 $('clear').onclick=()=>{$('answer').value=''; resetInput();};
 $('answer').addEventListener('input',resetInput);
 answer.addEventListener('paste',event=>{
   const text=event.clipboardData?.getData('text/plain');
   if (typeof text!=='string') return;
   event.preventDefault();
   answer.setRangeText(text,answer.selectionStart,answer.selectionEnd,'end');
   resetInput();
   if ($('auto').checked) setTimeout(()=>analyze(),0);
 });
 $('sample').onclick=()=>{
   if ($('answer').value.trim() && !confirm('替换输入框内容为公开样本？')) return;
   const sample = PUBLIC_SAMPLES.find(x=>x.model===$('expected').value) || PUBLIC_SAMPLES[0];
   sampleModel=sample.model;
   $('answer').value=sample.response;
   resetInput();
   origin='sample';
   show('analysis','已载入 '+name(sampleModel)+' 公开样本，将用该样本的标签自检。');
 };
 async function analyze() {
   const text=$('answer').value.trim();
   if (busy || !text) return;
   if (text.length>40000) return show('analysis','回答长度超过 40,000 字符。',true);
   lock(true);
   hideResult();
   show('analysis','正在解压本地指纹库并评分…');
   const expected=origin==='sample' ? sampleModel : $('expected').value, source=origin;
   try {
     latest=await scoreRecord(text,expected,source,source==='work' ? measured : null);
     displayResult(latest);
     show('analysis','本地分析完成 · '+archiveRecord(latest,text));
     if (!$('panel').hidden) $('result').scrollIntoView({block:'nearest'});
   } catch (error) {
     show('analysis','评分未完成，'+error.message,true);
   } finally {
     lock(false);
   }
 }
 $('analyze').onclick=analyze;
 $('copyResult').onclick=async()=>{
   if (!latest) return;
   try {await copy(JSON.stringify(latest,null,2)); show('analysis','已复制检测摘要。');}
   catch {show('analysis','复制失败。',true);}
 };
 async function scoreRecord(text,expected,source,context){
     const {bank,score,warning}=await activeBank();
     const r=await score(text);
     let code='unknown',verdict='无法判断',detail=r.path==='invalid'
       ? '请核对 JSON 格式和 48 对回答的完整性。' : '参考库支持分不足。';
     if (r.label) {
       if (!expected) {
         code='identified'; verdict='已识别行为指纹'; detail='已达到参考库的识别阈值。';
       } else if (r.label===expected) {
         code='match'; verdict='指纹一致'; detail='本次回答与参考目标的行为特征一致。';
       } else {
         code='mismatch'; verdict='指纹有差异'; detail='工作模式、推理强度和上下文均可能影响指纹，请结合测试环境复核。';
       }
     }
     const {started,...page}=context || {};
     return {
       id:crypto.randomUUID(),version:VERSION,detail,near:Number.isFinite(r.near)?r.near:null,
       durationMs:started?Date.now()-started:null,...page,
       time:new Date().toISOString(),source,expected,predicted:r.label??null,verdict,code,
       used:r.used??0,valid:!!r.valid,support:Number.isFinite(r.support)?r.support:null,
       threshold:Number.isFinite(r.threshold)?r.threshold:null,path:r.path,
       reference:bankReference(bank),referenceLabel:bankLabel(bank),referenceWarning:warning,

     };
 }
 function displayResult(row){
     const {code,source,expected,verdict,detail}=row;
     $('result').dataset.verdict=code;
     $('resultSource').textContent=source==='quick' ? '一键检测 · '+name(row.webModel)+' '+(row.effort||'') : source==='sample' ? '公开样本' : source==='work' ?
       '工作页 · '+name(row.webModel)+' '+(row.effort||'') :
       source==='page' ? '本页原题回复 · 本地评分' : '粘贴回答 · 本地评分';
     show('resultTitle',verdict);
     show('resultDetail',detail);
     show('prediction',name(row.predicted));
     show('expectation',expected ? name(expected) : '未指定');
     show('pairs',row.used+' / 48');
     show('score',row.support!==null && row.threshold!==null ?
       row.support.toFixed(3)+' / '+row.threshold.toFixed(3) : '—');
     show('format',(row.valid?'格式完整':'存在格式偏差')+' · '+row.path+' · 支持分不代表概率。'+(row.referenceLabel?' '+row.referenceLabel:'')+(row.referenceWarning?' '+row.referenceWarning:''));
     $('result').hidden=false;
 }
 /* INSERT quick */
 updateInput();
}
