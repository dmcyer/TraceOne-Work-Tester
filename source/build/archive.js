 // Local archive. Keep the original key so updates retain v1.2.x summaries.
 const archiveKey='traceone-work-history';
 const columns=[['time','时间 UTC'],['source','来源'],['webModel','网页型号'],['effort','推理强度'],
   ['expected','对照目标'],['predicted','指纹预测'],['verdict','结论'],['used','有效数 / 48'],['valid','格式完整'],
   ['support','支持分'],['threshold','阈值'],['path','判定路径'],['near','参考重合度'],['durationMs','耗时（毫秒）'],
   ['detail','说明'],['version','脚本版本'],['reference','参考库'],['id','记录编号'],['code','结论代码']];
 const sourceNames={quick:'一键检测',work:'本页发送',page:'本页读取',user:'手动输入',sample:'公开样本'};
 function readArchive(){
   const rows=get(archiveKey,[]);
   return Array.isArray(rows) ? rows.filter(r=>r && typeof r==='object' && (!r.predicted || typeof r.predicted==='string')) : [];
 }
 function archiveRecord(record,text){
   if (!$('save').checked || !get('traceone-work-save',true) || record.source==='sample' || record.path==='invalid') return '未存档';
   const row={...record};
   if ($('savePairs').checked && get('traceone-work-savePairs',false)) {
     try {
       const pairs=JSON.parse(text.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
       if ([47,48].includes(pairs.length) && pairs.every(p=>Array.isArray(p) && p.length===2 && Number.isSafeInteger(p[0]) && typeof p[1]==='string' && p[1].length<=120)) row.pairs=pairs;
     } catch { /* Never archive arbitrary text. */ }
   }
   const entries=readArchive();
   if (entries.length>=500) return '历史已满，请先导出再清理。本次未存档';
   if (!set(archiveKey,[row,...entries])) return '存档失败，请检查本地空间';
   renderHistory();
   return $('savePairs').checked && !row.pairs ? '已归档，回答格式不支持逐项保存' : '已存档';
 }
 function displayField(row,key){
   const value=row[key];
   if (value==null || value==='') return '—';
   if (key==='source') return sourceNames[value] || String(value);
   if (typeof value==='boolean') return value?'是':'否';
   return String(value);
 }
 function renderHistory(){
   const rows=readArchive(), box=$('history');
   box.replaceChildren();
   $('historyTitle').textContent=`本地历史 · ${rows.length} / 500`;
   for(const k of ['csv','json','clearHistory']) $(k).disabled=!rows.length;
   if (!rows.length) return;
   let offset=0;
   function more(){
     const batch=rows.slice(offset,offset+20);
     for(const row of batch){
       const entry=document.createElement('details'), summary=document.createElement('summary');
       entry.className='historyItem';
       summary.textContent=`${new Date(row.time).toLocaleString()} · ${row.verdict || '历史记录'}\n${name(row.predicted)} · ${row.used??'—'}/48`;
       entry.append(summary);
       entry.ontoggle=()=>{
         if(!entry.open || entry.childElementCount>1) return;
         const info=document.createElement('dl');
         for(const [key,label] of columns){
           const dt=document.createElement('dt'),dd=document.createElement('dd');
           dt.textContent=label;
           dd.textContent=displayField(row,key);
           info.append(dt,dd);
         }
         entry.append(info);
         if(Array.isArray(row.pairs)){
           const pre=document.createElement('pre');
           pre.textContent=row.pairs.map(([n,b],i)=>`${i+1}. ${n}  ${b}`).join('\n');
           entry.append(pre);
         }
         const button=document.createElement('button');
         button.className='quiet';button.textContent='导出这条 JSON';
         button.onclick=()=>downloadRows([row],'json');entry.append(button);
       };
       box.append(entry);
     }
     offset+=batch.length;
     if(offset<rows.length){
       const next=document.createElement('button');next.className='quiet';next.textContent='更多记录';
       next.onclick=()=>{next.remove();more();};box.append(next);
     }
   }
   more();
 }
 function csvField(value){
   let text=String(value??'');
   if(typeof value==='string' && /^[\s\uFEFF]*[=+@\-]/.test(text)) text="'"+text;
   return '"'+text.replace(/"/g,'""')+'"';
 }
 function downloadRows(rows,format){
   if(!rows.length) return;
   try{
     const json=format==='json';
     const data=json ? JSON.stringify({schema:'traceone.history.v1',exportedAt:new Date().toISOString(),records:rows},null,2) :
       '\uFEFF'+[columns.map(([,label])=>label),...rows.map(row=>columns.map(([key])=>row[key]))].map(r=>r.map(csvField).join(',')).join('\r\n')+'\r\n';
     const url=URL.createObjectURL(new Blob([data],{type:json?'application/json':'text/csv;charset=utf-8'}));
     const a=document.createElement('a');a.href=url;
     a.download='TraceOne-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+format;
     shadow.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
     show('archiveStatus',`已请求下载 ${rows.length} 条记录，请查看浏览器下载列表。`);
   } catch {show('archiveStatus','无法生成导出文件，请检查浏览器下载设置。',true);}
 }
 for(const kind of ['csv','json']) $(kind).onclick=()=>downloadRows(readArchive(),kind);
 $('archive').ontoggle=()=>{if($('archive').open)renderHistory();};
 $('clearHistory').onclick=()=>{
   if(busy || !readArchive().length || !confirm('清除本脚本的全部历史和已保存的答案？请先导出备份。')) return;
   if(set(archiveKey,[])){renderHistory();show('archiveStatus','历史已清除。');}
   else show('archiveStatus','清除失败。',true);
 };
 renderHistory();
