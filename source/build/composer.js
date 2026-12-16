// Composer integration adapted from Prompt Queue Sender (PaulSec, MIT).
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
const norm = text => String(text ?? '').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').trim();
const result = (code,message) => ({code,message});
const attr = (el,k) => el?.getAttribute(k) || '';
const fresh = () => /^\/(?:work\/?)?$/.test(location.pathname) &&
  !document.querySelector('main [data-message-author-role], main [data-testid^="conversation-turn-"]');
const supportedHost = () => location.protocol==='https:' && ['chatgpt.com','chat.openai.com'].includes(location.hostname);

async function waitFor(probe, timeout) {
  const end = performance.now()+timeout;
  do {
    const value = probe();
    if (value) return value;
    await sleep(65);
  } while (performance.now()<end);
  return null;
}

function visible(el) {
  if (!el?.isConnected || el.closest('[hidden],[aria-hidden="true"]')) return false;
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  return box.width>0 && box.height>0 && style.display!=='none' && style.visibility!=='hidden';
}

function disabled(el) {
  return !el || el.matches(':disabled,[disabled],[aria-disabled="true"],[data-disabled]:not([data-disabled="false"])') ||
    !!el.closest('[inert],[aria-disabled="true"]') || getComputedStyle(el).pointerEvents==='none';
}

const composerArea = '[data-type="unified-composer"],[data-testid="composer"],[data-testid="work-composer"],form';
function locateEditor() {
  const queries = [
    '#prompt-textarea,[data-testid="prompt-textarea"],[data-testid="composer-input"],[data-testid="work-composer-input"]',
    '[contenteditable][aria-label*="ChatGPT" i],textarea[aria-label*="ChatGPT" i],[contenteditable][data-placeholder*="ChatGPT" i]',
    'main form textarea,main .ProseMirror[contenteditable],main [contenteditable][role="textbox"],[data-type="unified-composer"] [contenteditable],[data-testid="composer"] [contenteditable]',
    'main [contenteditable="true"],main [contenteditable="plaintext-only"],main textarea'
  ];
  for (const query of queries) {
    const matches = [...document.querySelectorAll(query)].filter(el=>
      (el.tagName==='TEXTAREA' || el.isContentEditable) && visible(el) &&
      !el.closest('aside,nav,article,[role="dialog"],[data-message-author-role],[role="menu"],[role="search"]') &&
      !el.parentElement?.isContentEditable);
    if (matches.length) return matches.length===1 ? matches[0] : null;
  }
  return null;
}

function readEditor(el) {
  if (!el) return '';
  if (el.tagName==='TEXTAREA') return norm(el.value);
  function lines(node) {
    if (node.nodeType===Node.TEXT_NODE) return node.nodeValue;
    if (node.nodeType!==Node.ELEMENT_NODE) return '';
    if (node.matches('br.ProseMirror-trailingBreak,[data-lexical-zero-width],.ProseMirror-widget')) return '';
    if (node.tagName==='BR') return '\n';
    if (node.childNodes.length===1 && node.firstChild.nodeName==='BR') return '';
    let text = '', previousBlock = false;
    for (const child of node.childNodes) {
      const block = ['P','DIV','LI'].includes(child.nodeName);
      if (child.previousSibling && (block || previousBlock)) text+='\n';
      text+=lines(child);
      previousBlock=block;
    }
    return text;
  }
  return norm(lines(el));
}

function sameForm(editor,b) {
  const form = editor.closest('form');
  return !!form && (b.form===form || b.closest('form')===form);
}

function distance(a,b) {
  const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
  return Math.hypot(Math.max(x.left-y.right,y.left-x.right,0),Math.max(x.top-y.bottom,y.top-x.bottom,0));
}

function candidateButtons(editor) {
  const area = editor.closest(composerArea);
  const buttons = document.querySelectorAll('button,[role="button"],input[type="submit"]');
  return [...buttons].filter(b=>!b.closest('article,aside,nav,[role="menu"],[role="dialog"],[role="listbox"],[data-message-author-role],[data-testid^="conversation-turn-"],[contenteditable="true"]') &&
    visible(b) && (area?.contains(b) || sameForm(editor,b) || distance(editor,b)<=220));
}

const sendName = /^(?:send(?: (?:a |the )?(?:message|prompt))?|submit(?: message| prompt)?|发送(?:消息|提示词|提示)?|傳送(?:訊息|提示詞|提示)?|送出(?:訊息|提示)?|提交(?:消息|提示词)?)(?:[ （(]*(?:enter|回车|回車|↵)[）)]?)?$/iu;
const excluded = /stop|cancel|voice|dictat|microphone|speech|upload|attach|record|feedback|停止|取消|语音|語音|听写|聽寫|麦克风|麥克風|上传|上傳|附件|反馈|回饋/iu;
const marker = /^(?:(?:work-)?composer-|chat-)?(?:send|submit)(?:-button)?$/i;

function buttonKind(b) {
  const labels = [attr(b,'aria-label'),attr(b,'title'),attr(b,'data-tooltip-content'),b.innerText].map(norm).filter(Boolean);
  if ([b.id,attr(b,'data-testid'),...labels].some(s=>excluded.test(s))) return 'excluded';
  if (labels.some(s=>sendName.test(s))) return 'send';
  if (marker.test(attr(b,'data-testid')) || marker.test(b.id)) return 'marked';
  return 'other';
}

function sendState(editor) {
  if (!editor) return {kind:'missing_editor',items:[]};
  const items = candidateButtons(editor).filter(b=>['send','marked'].includes(buttonKind(b)));
  if (items.length!==1) return {kind:items.length ? 'ambiguous' : 'missing',items};
  return {kind:disabled(items[0]) ? 'disabled' : 'ready',button:items[0],items};
}

function generating(editor) {
  return !!editor && candidateButtons(editor).some(b=>
    /^(?:stop-button|stop-generating|停止|停止生成|停止回复|停止串流|stop|stop generating|stop streaming|stop response)$/i.test(attr(b,'data-testid')) ||
    /^(?:停止(?:生成|回答|回复|回覆|串流|工作)?|stop(?: generating| streaming| response| working)?)$/i.test(attr(b,'aria-label')));
}

function attachments(editor) {
  const scope = editor.closest(composerArea) || editor.closest('main') || editor.parentElement;
  const selectors = '[data-testid*="attachment" i],[data-testid*="file-preview" i],button[aria-label*="Remove file" i],button[aria-label*="Remove attachment" i],button[aria-label*="移除附件"],button[aria-label*="删除附件"],button[aria-label*="移除文件"],button[aria-label*="删除文件"]';
  return [...scope.querySelectorAll(selectors)].some(b=>visible(b) && !b.closest('article,[data-message-author-role]') &&
    !b.matches('button[data-testid*="add" i],button[data-testid*="upload" i],button[data-testid*="picker" i]'));
}

function selectEditor(editor) {
  editor.focus();
  const range = document.createRange();
  range.selectNodeContents(editor);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

async function writePrompt(editor,prompt) {
  const before = readEditor(editor);
  if (before && before!==prompt) return false;
  if (before===prompt && sendState(editor).kind==='ready') return true;
  editor.focus();
  if (editor.tagName==='TEXTAREA') {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
    setter.call(editor,prompt);
    editor.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:prompt}));
    editor.dispatchEvent(new Event('change',{bubbles:true}));
  } else {
    selectEditor(editor);
    try {
      const data = new DataTransfer();
      data.setData('text/plain',prompt);
      editor.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,composed:true,clipboardData:data}));
    } catch { /* Try a native editing command below if the editor did not accept paste. */ }
    await sleep(150);
    if (locateEditor()===editor && readEditor(editor)===before &&
        (!before || sendState(editor).kind!=='ready')) {
      selectEditor(editor);
      document.execCommand('insertText',false,prompt);
    }
  }
  await sleep(160);
  return readEditor(locateEditor())===prompt;
}

const sendLabels = {ready:'可发送',disabled:'网页禁用',ambiguous:'有多个候选',missing:'尚未出现',missing_editor:'未定位输入框'};
let fillInProgress = false;
let attemptedRoute = null;
async function fillComposer(prompt,submit=false,requestedModel='',allowSubmit=()=>true) {
  if (fillInProgress) return result('busy','正在处理上一操作。');
  fillInProgress = true;
  try {
    if (!supportedHost() || prompt!==PAIRS48_PROMPT) return result('invalid','仅支持在 ChatGPT 官网填写原题。');
    const route = location.pathname;
    const initialModel = submit ? readModelControl() : null;
    if (requestedModel && initialModel?.label!==requestedModel) {
      return result('model_mismatch','网页型号与目标不一致，请先核对模型。');
    }
    if (submit && attemptedRoute===route) return result('already_clicked','本页已点击过发送，先核实网页状态。');
    const editor = locateEditor();
    if (!editor || disabled(editor) || editor.readOnly) return result('missing','找不到唯一可用的输入框。请打开空白工作页。');
    if (generating(editor)) return result('busy','请等待网页完成回复。');
    if (attachments(editor)) return result('attachment','发现附件，请先确认输入区。');
    const before = readEditor(editor);
    if (before && before!==prompt) return result('draft','保留了已有草稿。请使用空白新对话。');
    if (!await writePrompt(editor,prompt)) return result('verify_failed','输入框与原题有差异，请检查页面诊断或使用原生粘贴。');
    if (!submit) {
      const state = sendState(locateEditor());
      return result('filled','已核对 48 行原题，发送按钮' + sendLabels[state.kind] + '。');
    }
    if (!fresh()) return result('manual_thread','当前为已有会话，请核对上下文后手动发送。');
    let state;
    const ready = await waitFor(()=>{
      const live = locateEditor();
      if (location.pathname!==route || !fresh() || !live || live.readOnly || disabled(live) ||
          readEditor(live)!==prompt || generating(live) || attachments(live) || activeMenus().length) return 'changed';
      state = sendState(live);
      return state.kind==='ready' || state.kind==='ambiguous';
    },3500);
    if (ready==='changed') return result('changed','页面或输入状态发生变化，已暂停发送。');
    if (!ready || state.kind!=='ready') return result(state.kind==='missing'?'missing_button':state.kind,
      '发送按钮' + sendLabels[state.kind] + '。请核对页面诊断。');
    const currentModel = readModelControl();
    if (currentModel.label!==initialModel.label || currentModel.effort!==initialModel.effort) {
      return result('model_changed','网页型号或强度已变化，请确认后再发送。');
    }
    if (!allowSubmit()) return result('cancelled','任务已中止，未发送。');
    attemptedRoute = route;
    state.button.click();
    const accepted = await waitFor(()=>{
      const next = locateEditor();
      return generating(next) || (next && !readEditor(next)) || !!document.querySelector('main [data-message-author-role="user"]');
    },4500);
    if (!accepted) return result('unconfirmed','已点击一次，网页尚未确认。请查看对话，避免重复发送。');
    return result('submitted','已确认提交一次。请等待测试回答。');
  } finally {
    fillInProgress = false;
  }
}

function diagnostic(prompt) {
  const editor = locateEditor(), state = sendState(editor), p = readModelControl();
  const text = readEditor(editor);
  return {
    version:VERSION, host:location.hostname, routeKind:fresh()?'new':'other',
    composer:editor ? {
      tag:editor.tagName,form:!!editor.closest('form'),editable:editor.isContentEditable,
      empty:!text,exactTestPrompt:text===prompt,lines:text.split('\n').length,
      generating:generating(editor),attachmentIndicator:attachments(editor)
    } : null,
    sendState:state.kind,
    nearbyButtons:editor ? candidateButtons(editor).slice(0,24).map(b=>({
      tag:b.tagName,kind:buttonKind(b),disabled:disabled(b),sameForm:sameForm(editor,b),
      distance:Math.round(distance(editor,b))
    })) : [],
    modelPicker:{count:p.count,visibleLabel:p.label||null,effort:p.effort||null}
  };
}
