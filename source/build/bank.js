// Only the two data blobs may change. Keep the prompt and executable scorer pinned.
const bankKey='traceone-reference-v1';
const blobId=id=>typeof id==='string' && /^[a-f0-9]{40}$/.test(id);
const dataPaths=['dist/data/pairs48-v1.json','dist/data/astra63-v1.json'];
const limits=[6000000,1000000];
const builtBank={commit:BASE_REV,ids:dataPaths.map(path=>PINNED[path])};
const builtinScore=scoreLocal;
const bankLabel=bank=>`TraceOne ${bank.commit.slice(0,7)} · ${bank===builtBank?'内置':'本地更新'}`;
const bankReference=bank=>`TraceOne 数据 ${bank.commit} / 评分器 ${BASE_REV} / Codex Low`;
function github(path){
  return new Promise((resolve,reject)=>{
    if(typeof GM_xmlhttpRequest!=='function')return reject(Error('缺少 GitHub 请求权限，请核对篡改猴设置。'));
    const fail=()=>reject(Error('无法连接 GitHub，请稍后重试。'));
    const url='https://api.github.com/repos/wangchao0708/TraceOne/'+path;
    GM_xmlhttpRequest({method:'GET',url,anonymous:true,redirect:'error',timeout:25000,nocache:true,
      onerror:fail,onabort:fail,ontimeout:fail,onload:r=>{
        if(r.status===403 || r.status===429)return reject(Error('GitHub 限流或拒绝访问，请稍后再试。'));
        if(r.status!==200 || (r.finalUrl && r.finalUrl!==url))return fail();
        try{resolve(JSON.parse(r.responseText));}catch{fail();}
      }});
  });
}
async function decodeBank(bank){
  if(bank.base!==BASE_REV || !blobId(bank.commit) || bank.ids?.length!==2)throw Error('缓存版本不兼容');
  const [raw,astra]=await Promise.all(dataPaths.map(async (_,i)=>{
    const content=bank.payload[i];
    if(!blobId(bank.ids[i]) || typeof content!=='string' || content.length>limits[i]*1.5)throw Error('数据长度异常');
    const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0));
    if(bytes.length>limits[i])throw Error('数据过大');
    // Git uses the object header as part of its blob identifier.
    const blob=new Blob([`blob ${bytes.length}\0`,bytes]);
    const digest=await crypto.subtle.digest('SHA-1',await blob.arrayBuffer());
    const id=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    if(id!==bank.ids[i])throw Error('文件校验失败');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }));
  if(raw.schema!=='traceone-pairs48-v1' || JSON.stringify(raw.ranges)!==JSON.stringify((await readAsset('./data/pairs48-v1.json')).ranges) || astra.route!=='gpt-6.3-astra')throw Error('数据结构不兼容');
  const data=preparePairs48(raw);
  const score=text=>identifyCodex(text,data,astra);
  for(const sample of PUBLIC_SAMPLES){
    const r=score(sample.response);
    if(!r.valid || r.label!==sample.model || !Number.isFinite(r.support))throw Error('公开样本自检未通过');
  }
  return score;
}
let memoBank;
async function activeBank(){
  const stored=get(bankKey,null);
  if(!stored)return {bank:builtBank,score:builtinScore};
  if(memoBank && memoBank.bank.commit===stored.commit && memoBank.bank.base===stored.base &&
     dataPaths.every((_,i)=>memoBank.bank.ids[i]===stored.ids?.[i] && memoBank.bank.payload[i]===stored.payload?.[i]))return memoBank;
  try{const score=await decodeBank(stored);return memoBank={bank:stored,score};}
  catch{return {bank:builtBank,score:builtinScore,warning:'本地更新数据异常或不兼容，已使用内置库。'};}
}
async function updateBank(){
  const current=await activeBank();
  const [head]=await github('commits?sha=main&per_page=1');
  const commit=head?.sha,treeId=head?.commit?.tree?.sha;
  if(!blobId(commit) || !blobId(treeId))throw Error('无法识别上游版本。');
  if(commit===current.bank.commit && !current.warning)return '已是当前上游版本。';
  const tree=await github(`git/trees/${treeId}?recursive=1`);
  if(tree.truncated || tree.sha!==treeId || !Array.isArray(tree.tree))throw Error('上游文件列表不完整。');
  const files=new Map(tree.tree.filter(f=>f.type==='blob').map(f=>[f.path,f]));
  for(const path of Object.keys(PINNED)){
    if(!dataPaths.includes(path) && files.get(path)?.sha!==PINNED[path])throw Error('上游题目或评分器有变化，请升级脚本后再试。');
  }
  const ids=dataPaths.map((path,i)=>{
    const f=files.get(path);
    if(!blobId(f?.sha) || !Number.isInteger(f.size) || f.size<=0 || f.size>limits[i])throw Error('上游数据不兼容，请检查脚本新版。');
    return f.sha;
  });
  if(ids.every((id,i)=>id===current.bank.ids[i]) && !current.warning)return '上游参考数据没有变化。';
  let candidate=null,score;
  if(!ids.every((id,i)=>id===builtBank.ids[i])){
    const payload=await Promise.all(ids.map(async id=>{
      const file=await github('git/blobs/'+id);
      if(file.sha!==id || file.encoding!=='base64' || typeof file.content!=='string')throw Error('下载的文件不完整。');
      return file.content.replace(/\s/g,'');
    }));
    candidate={commit,base:BASE_REV,ids,payload};
    try{score=await decodeBank(candidate);}catch{throw Error('文件校验或公开样本自检失败。');}
  }
  if(!set(bankKey,candidate))throw Error('保存失败，请检查本地存储空间。');
  memoBank=candidate?{bank:candidate,score}:null;
  return candidate?`已更新到 ${commit.slice(0,7)}，${PUBLIC_SAMPLES.length} 个公开样本自检通过。`:'上游数据与内置库相同，已切回内置库。';
}
async function showBank(){
  const {bank,warning}=await activeBank();
  show('bankInfo',`参考库 ${bankLabel(bank)} · 评分器 ${BASE_REV.slice(0,7)}`);
  $('bankLink').href='https://github.com/wangchao0708/TraceOne/tree/'+bank.commit;
  if(warning)show('bankStatus',warning,true);
}
async function changeBank(event,restore){
  if(!event.isTrusted || busy)return;
  if(waitingForReply!==null && waitingForReply===watchId)return show('bankStatus','请等本次检测结束。',true);
  lock(true);
  try{
    if(restore){
      if(!set(bankKey,null))throw Error('无法保存设置。');
      memoBank=null;
      show('bankStatus','已恢复内置库。后续评分将使用内置数据。');
    }else{
      show('bankStatus','正在检查 GitHub 上的 TraceOne 版本…');
      show('bankStatus',await updateBank());
    }
  }catch(e){show('bankStatus',e.message+' 已保留原数据。',true);}
  finally{lock(false);await showBank();}
}
$('bankDetails').ontoggle=()=>{if($('bankDetails').open)void showBank();};
$('bankUpdate').onclick=e=>changeBank(e,false);
$('bankReset').onclick=e=>changeBank(e,true);
