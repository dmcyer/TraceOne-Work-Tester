 // A click opens a foreground tab. Only a fresh, matching request in userscript
 // storage can authorize it. The fragment alone never authorizes a submission.
 const jobKey='traceone-quick-v1';
 const replyKey='traceone-quick-reply-v1';
 const startupLeaseMs=60000,startupLimitMs=180000;
 const currentJob=()=>get(jobKey,null);
 const jobAlive=j=>j && j.expires>Date.now() && !['done','error','cancel'].includes(j.phase);
 const listenQuickValue=(key,callback)=>{
   if(typeof GM_addValueChangeListener!=='function')return null;
   try{return GM_addValueChangeListener(key,(name,oldValue,newValue,remote)=>{if(remote)callback(newValue);});}catch{return null;}
 };
 const removeQuickValueListener=id=>{if(id===null||id===undefined)return;try{GM_removeValueChangeListener?.(id);}catch{}};
 function changeJob(id,patch){
   const job=currentJob();
   return jobAlive(job) && job.id===id && set(jobKey,{...job,...patch});
 }
 const workerId=location.hash.match(/^#traceone-run=([a-f0-9-]{36})$/)?.[1];
 let pendingId='', workerActive=false, quickChannel=null, quickReplyListener=null;
 const quickMessage=(s,error=false)=>show('quickStatus',s,error);
 function postQuickMessage(type,fields={}){
   try{quickChannel?.postMessage({id:pendingId||workerId,type,...fields});}catch{ /* GM storage remains the fallback. */ }
 }
 function closeQuickChannel(){try{quickChannel?.close();}catch{}quickChannel=null;}
 function finishQuick(message,error=false){
   closeQuickChannel();
   removeQuickValueListener(quickReplyListener);quickReplyListener=null;
   pendingId='';lock(false);$('cancelQuick').hidden=true;
   quickMessage(message,error);renderHistory();
 }
 $('cancelQuick').onclick=()=>{
   if(!pendingId) return;
   const job=currentJob();
   if(job?.phase==='done') return;
   if(changeJob(pendingId,{phase:'cancel'})){
     postQuickMessage('cancel');
     finishQuick('已停止检测。若请求已发出，不会撤回，也不会重发。');
   }
 };
 $('quick').onclick=async event=>{
   if(!event.isTrusted || busy || workerActive || pendingId) return;
   if(waitingForReply!==null && waitingForReply===watchId){
     toggle(true);$('panel').scrollTop=0;return quickMessage('请先等本页检测结束，或取消勾选本页自动分析。',true);
   }
   toggle(true);$('panel').scrollTop=0;
   const {label,effort}=readModelControl();
   if(!supportedHost() || !models.includes(label)) return quickMessage('未识别出支持的当前型号，请打开有明确型号的工作页。',true);
   if(jobAlive(currentJob())) return quickMessage('已有检测正在运行，请等待完成。',true);
   if(typeof GM_openInTab!=='function') return quickMessage('需要篡改猴的打开标签页权限，请更新脚本。',true);
   const id=crypto.randomUUID(),started=Date.now();
   const job={id,started,expires:started+startupLeaseMs,phase:'open',label,effort,origin:location.origin};
   if(!set(jobKey,job)) return quickMessage('本地任务创建失败，没有发送。',true);
   pendingId=id;stopWatching();hideResult();lock(true);$('cancelQuick').hidden=false;
   quickMessage('正在新建独立测试页 · '+name(label)+' '+effort);
   let heartbeat=0,lastPulse=0;
   const acceptWorkerMessage=message=>{
     if(!message || message.id!==id) return;
     const current=currentJob();
     if(!jobAlive(current) || current.id!==id) return;
     if(message.type==='hello'){
       if(['open','ready','approved'].includes(current.phase)) postQuickMessage('task',{task:current});
       return;
     }
     if(message.type==='ready' && current.phase==='open' && message.owner){
       if(changeJob(id,{phase:'approved',owner:message.owner})) postQuickMessage('approved',{owner:message.owner});
       return;
     }
     if(message.type==='sent' && current.phase==='approved' && current.owner===message.owner){
       changeJob(id,{phase:'sent',expires:message.expires});
       return;
     }
     if(message.type==='done' && current.phase==='sent' && current.owner===message.owner){
       changeJob(id,{phase:'done',record:message.record,saved:message.saved,safeClose:message.safeClose,finished:message.finished,expires:message.expires});
       return;
     }
     if(message.type==='error' && (!current.owner || !message.owner || current.owner===message.owner))
       changeJob(id,{phase:'error',message:message.message||'独立测试页启动失败，未发送。'});
   };
   quickReplyListener=listenQuickValue(replyKey,acceptWorkerMessage);
   if(typeof BroadcastChannel==='function'){
     try{
       quickChannel=new BroadcastChannel(jobKey+':'+id);
       quickChannel.onmessage=event=>acceptWorkerMessage(event.data);
     }catch{quickChannel=null;}
   }
   const root=/^\/work(?:\/|$)/.test(location.pathname)?'/work':'/';
   let tab;
   try { tab=await GM_openInTab(location.origin+root+'#traceone-run='+id,{active:true,insert:true,setParent:true}); }
   catch {changeJob(id,{phase:'cancel'});return finishQuick('无法打开测试页，没有发送。',true);}
   while(pendingId===id){
     await sleep(400);
     if(pendingId!==id) return;
     const j=currentJob();
     if(!j || j.id!==id) return finishQuick('任务状态已失效，请检查测试页。',true);
     if(jobAlive(j) && Date.now()-lastPulse>700){
       lastPulse=Date.now();
       const starting=['open','ready','approved'].includes(j.phase);
       const expires=starting?Math.min(lastPulse+startupLeaseMs,j.started+startupLimitMs):j.expires;
       const pulse=++heartbeat;
       set(jobKey,{...j,expires,pulse});
       if(starting) postQuickMessage('heartbeat',{expires,pulse,owner:j.owner||''});
     }
     if(j.phase==='done'){
       latest=j.record;
       if(j.safeClose && Date.now()-j.finished<2500 && tab) {try{tab.close();}catch{ /* Keep the test page open. */ }}
       set(jobKey,null);
       finishQuick('检测完成 · '+j.saved);
       displayResult(latest);toggle(true);$('result').scrollIntoView({block:'nearest'});return;
     }
     if(j.phase==='error') return finishQuick(j.message,true);
     if(!jobAlive(j)){
       changeJob(id,{phase:'cancel'});
       postQuickMessage('cancel');
       return finishQuick('检测等待超时，请检查测试对话。不会自动重发。',true);
     }
     if(j.phase==='ready' && changeJob(id,{phase:'approved',owner:j.owner})) postQuickMessage('approved',{owner:j.owner});
     if(j.phase==='approved') quickMessage('正在核对测试页的型号、强度和输入框…');
     if(j.phase==='sent') quickMessage('已发送一次，正在等待回答并自动评分…');
   }
 };
 async function runWorker(id){
   let workerJob=null, workerPhase='', workerOwner='', workerCancelled=false, lastHello=0;
   let taskListener=null, replySequence=0;
   workerActive=true;lock(true);
   if(typeof BroadcastChannel==='function'){
     try{
       quickChannel=new BroadcastChannel(jobKey+':'+id);
       quickChannel.onmessage=event=>{
         const message=event.data;
         if(!message || message.id!==id) return;
         if(message.type==='task' && message.task?.id===id && ['open','ready','approved'].includes(message.task.phase) && jobAlive(message.task)){
           workerJob=message.task;workerPhase=message.task.phase;
         }else if(message.type==='approved' && message.owner){
           workerOwner=message.owner;workerPhase='approved';
           if(workerJob) workerJob={...workerJob,phase:'approved',owner:message.owner};
         }else if(message.type==='heartbeat' && Number.isFinite(message.expires)){
           if(!workerJob || workerJob.id!==id || (workerJob.owner && message.owner!==workerJob.owner)) return;
           workerJob={...workerJob,expires:Math.max(workerJob.expires||0,message.expires),pulse:Math.max(workerJob.pulse||0,message.pulse||0),owner:workerJob.owner||message.owner};
         }else if(message.type==='cancel'){
           workerCancelled=true;workerPhase='cancel';
           if(workerJob) workerJob={...workerJob,phase:'cancel'};
         }
       };
     }catch{quickChannel=null;}
   }
   const readWorkerJob=()=>{
     const candidate=currentJob();
     if(candidate?.id===id){
       const rank={open:0,ready:1,approved:2,sent:3,done:4};
       const terminal=['error','cancel'].includes(candidate.phase);
       if(terminal || !workerJob || (rank[candidate.phase]??-1)>=(rank[workerPhase]??-1)){
         workerJob=candidate;workerPhase=candidate.phase;workerOwner=candidate.owner||workerOwner;
       }else workerJob={...workerJob,...candidate,phase:workerPhase,owner:workerOwner,expires:Math.max(workerJob.expires||0,candidate.expires||0)};
       return workerJob;
     }
     return workerJob;
   };
   taskListener=listenQuickValue(jobKey,candidate=>{
     if(!candidate || candidate.id!==id)return;
     const rank={open:0,ready:1,approved:2,sent:3,done:4};
     const terminal=['error','cancel'].includes(candidate.phase);
     if(terminal || !workerJob || (rank[candidate.phase]??-1)>=(rank[workerPhase]??-1)){
       workerJob=candidate;workerPhase=candidate.phase;workerOwner=candidate.owner||workerOwner;
     }
     if(candidate.phase==='cancel')workerCancelled=true;
   });
   const reportWorker=(type,fields={})=>{
     postQuickMessage(type,fields);
     try{GM_setValue(replyKey,{id:workerId||id,type,...fields,sequence:++replySequence,at:Date.now()});}catch{}
     const phases={ready:'ready',approved:'approved',sent:'sent',done:'done',error:'error',cancel:'cancel'};
     if(workerJob && phases[type]) workerJob={...workerJob,...fields,phase:phases[type]};
     if(fields.owner) workerOwner=fields.owner;
     if(phases[type]) workerPhase=phases[type];
   };
   // The random fragment identifies a request, but does not authorize one.
   // Read the matching GM value or obtain the same still-live task from its
   // opener over a per-request BroadcastChannel.
   const boot=await waitFor(()=>{
     const candidate=readWorkerJob();
     if(!candidate && quickChannel && Date.now()-lastHello>250){postQuickMessage('hello');lastHello=Date.now();}
     if(!candidate || candidate.id!==id) return null;
     if(!jobAlive(candidate) || !['open','ready','approved'].includes(candidate.phase)) return {stop:true};
     if(candidate.origin!==location.origin) return {error:'测试页与启动页面不匹配，未发送。'};
     if(!models.includes(candidate.label)) return {error:'测试页型号暂不支持，未发送。'};
     if(candidate.phase!=='open' && !candidate.owner) return {error:'启动任务缺少确认信息，未发送。'};
     if(!fresh()) return null;
     return {job:candidate};
   },10000);
   if(!boot){
     const candidate=readWorkerJob();
     if(jobAlive(candidate) && candidate.id===id && ['open','ready','approved'].includes(candidate.phase) && candidate.origin===location.origin)
       {const message='独立测试页未就绪，未发送。';changeJob(id,{phase:'error',message});reportWorker('error',{message});}
     else if(!candidate){
       const message='未收到与本页编号匹配的启动任务，未发送。';reportWorker('error',{message});
       toggle(true);quickMessage(message,true);
     }
     closeQuickChannel();removeQuickValueListener(taskListener);workerActive=false;lock(false);
     return;
   }
   if(boot.stop){quickMessage('启动已停止或授权已过期，未发送。',true);closeQuickChannel();removeQuickValueListener(taskListener);workerActive=false;lock(false);return;}
   if(boot.error){changeJob(id,{phase:'error',message:boot.error});reportWorker('error',{message:boot.error});quickMessage(boot.error,true);closeQuickChannel();removeQuickValueListener(taskListener);workerActive=false;lock(false);return;}
   const job=boot.job;
   const owner=job.owner||crypto.randomUUID();
   workerOwner=owner;workerJob=job;workerPhase=job.phase;
   if(job.phase==='open'){
     workerPhase='ready';
     changeJob(id,{phase:'ready',owner});
     reportWorker('ready',{owner});
   }else if(job.phase==='ready') reportWorker('ready',{owner});
   toggle(true);quickMessage('独立测试页 · 正在准备检查。');
   // URL cleanup is cosmetic. Some SPA/browser contexts can reject it; that
   // must not abort the worker after it has already reported readiness.
   try{window.history.replaceState(window.history.state,'',location.pathname+location.search);}catch{}
   const active=()=>{const j=readWorkerJob();return !workerCancelled && jobAlive(j) && j.id===id && (j.owner===owner || workerOwner===owner);};
   const approved=()=>active() && (readWorkerJob()?.phase==='approved' || workerPhase==='approved');
   const fail=message=>{if(active())changeJob(id,{phase:'error',message});reportWorker('error',{message,owner});quickMessage(message,true);};
   quickMessage('独立测试页 · 请等待自动完成。');
   let touched=false;
   const interrupt=e=>{if(e.isTrusted)touched=true;};
   for(const type of ['pointerdown','keydown','popstate','pagehide']) window.addEventListener(type,interrupt,true);
   try{
     if(!await waitFor(approved,12000)) return fail('未收到启动确认，未发送。');
     const ready=await waitFor(()=>!active() || touched || (locateEditor() && readModelControl().label),18000);
     if(!ready || !approved() || touched || !fresh()) return fail('新页面未就绪或被操作，未发送。');
     const editor=locateEditor();
     if(!editor || readEditor(editor) || attachments(editor) || generating(editor)) return fail('测试页存在草稿、附件或正在生成，未发送。');
     if(readModelControl().label!==job.label){
       const switched=await switchDisplayedModel(job.label);
       if(!['model_switched','model_already'].includes(switched.code)) return fail(switched.message+' 未发送。');
     }
     await sleep(350);
     const matches=()=>{
       const info=readModelControl();
       return approved() && !touched && fresh() && info.label===job.label && info.effort===job.effort;
     };
     if(!matches()) return fail('新页型号或推理强度与原页不一致，或操作已中断。未发送。');
     const sent=await fillComposer(PAIRS48_PROMPT,true,job.label,matches);
     if(sent.code!=='submitted') return fail(sent.message);
     const sentExpiry=Date.now()+330000;
     changeJob(id,{phase:'sent',expires:sentExpiry});
     reportWorker('sent',{owner,expires:sentExpiry});
     quickMessage('已发送一次，正在等待回答。');
     const reply=await waitForTestReply(()=>active() && !touched);
     if(!active())return;
     if(!reply.text || touched) return fail('已发送，自动读取中断或超时。请在测试页点「分析本页原题回复」，无需重发。');
     const path=location.pathname;
     const record=await scoreRecord(reply.text,job.label,'quick',{webModel:job.label,effort:job.effort||null,started:job.started});
     if(!active() || touched || path!==location.pathname) return fail('检测已中断，请检查测试页。');
     if(record.path==='invalid') return fail('回答格式无法评分，请查看测试页，无需重发。');
     const saved=archiveRecord(record,reply.text);
     latest=record;displayResult(record);quickMessage('检测完成 · '+saved);
     const finalEditor=locateEditor();
     const safeClose=finalEditor && !readEditor(finalEditor) && !attachments(finalEditor) && conversationRoute() && testReply(conversationRoot())===reply.text;
     const finished=Date.now();
     changeJob(id,{phase:'done',record,saved,safeClose,finished,expires:finished});
     reportWorker('done',{owner,record,saved,safeClose,finished,expires:finished});
   }catch{fail('检测中断，请核对独立测试页。不会自动重发。');}
   finally{
     for(const type of ['pointerdown','keydown','popstate','pagehide']) window.removeEventListener(type,interrupt,true);
     workerActive=false;lock(false);
     closeQuickChannel();
     removeQuickValueListener(taskListener);
   }
 }
 if(workerId){toggle(true);quickMessage('正在验证独立测试页授权…');void runWorker(workerId);}
