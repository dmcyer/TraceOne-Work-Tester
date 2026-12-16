// Read only the single test exchange. Work has a dedicated conversation region,
// collapsed user bubbles, and sometimes no data-message-author-role attributes.
const conversationRoute = () => /^\/(?:work\/)?c\/[^/]+\/?$/.test(location.pathname);
const squish = value => norm(value).replace(/\s+/g,' ');
const frozenText = squish(PAIRS48_PROMPT);
const userCopy = 'button[aria-label="复制消息"],button[aria-label="複製訊息"],button[aria-label="Copy message" i]';
const answerCopy = 'button[aria-label="复制"],button[aria-label="複製"],button[aria-label="Copy" i],button[data-testid="copy-turn-action-button"]';

function conversationRoot() {
  const area = document.querySelector('[aria-label="对话"],[aria-label="對話"],[aria-label="Conversation" i]');
  return area || document.querySelector('main,[role="main"]');
}

function exactBubble(node) {
  if (!node || node.matches('button,textarea,[contenteditable="true"]')) return false;
  return squish(node.textContent)===frozenText || squish(node.innerText)===frozenText;
}

function findQuestion(root) {
  const users = root.querySelectorAll('[data-message-author-role="user"]');
  if (users.length>1) return null;
  if (users.length===1) {
    const user = users[0];
    if (exactBubble(user)) return user;
    return [...user.querySelectorAll('.whitespace-pre-wrap,[dir="auto"],[class*="line-clamp"]')].find(exactBubble);
  }
  const copies = root.querySelectorAll(userCopy);
  if (copies.length!==1) return null;
  // Only inspect siblings within the user bubble. Never include other turns.
  let branch = copies[0];
  for (let depth=0; depth<8 && branch.parentElement && branch.parentElement!==root; depth++) {
    const parent = branch.parentElement;
    if (parent.querySelector('[data-message-author-role="assistant"],.markdown,h1,h2,h3,h4,h5,h6')) break;
    for (const sibling of parent.children) {
      if (sibling===branch || sibling.matches('button,svg')) continue;
      if (exactBubble(sibling)) return sibling;
      const child = [...sibling.querySelectorAll('div,span,p')].find(exactBubble);
      if (child) return child;
    }
    branch = parent;
  }
  return null;
}

function extractArray(body) {
  if (!body || body.closest('[aria-busy="true"]') || body.querySelector('[aria-busy="true"],.result-streaming')) return '';
  const code = body.querySelector('pre code');
  const text = (code ? code.textContent : body.innerText || '').trim();
  if (text.length>40000 || !/^\[\s*\[/.test(text) || !/\]\s*\]$/.test(text)) return '';
  const fence = String.fromCharCode(96).repeat(3);
  return code ? fence+'json\n'+text+'\n'+fence : text;
}

function testReply(root, state={}) {
  state.phase='找不到对话区域';
  if (!root) return '';
  state.phase='未能核对唯一的 48 对原题';
  const question = findQuestion(root);
  if (!question) return '';
  state.phase='原题已核对，等待完整回答';
  const follows = el=>!!(question.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
  const replies = root.querySelectorAll('[data-message-author-role="assistant"]');
  if (replies.length>1) return '';
  if (replies.length===1) {
    const reply = replies[0];
    if (!follows(reply) || !visible(reply)) return '';
    return extractArray(reply.querySelector('.markdown') || reply);
  }
  const blocks = [...root.querySelectorAll('.markdown,[data-message-content],.prose')].filter(follows);
  if (blocks.length===1) {
    const text = extractArray(blocks[0]);
    if (text) return text;
  }
  const copies = [...root.querySelectorAll(answerCopy)].filter(follows);
  if (copies.length!==1) return '';
  // The Work renderer may split a JSON array into dozens of elements.
  // Bound the range by the verified question and sole response control.
  const range = document.createRange();
  range.setStartAfter(question);
  range.setEndBefore(copies[0]);
  const raw = range.toString();
  state.phase='已核对题目和复制按钮，等待 JSON 结束';
  if (raw.length>50000) return '';
  const start=raw.search(/\[\s*\[/);
  const end=raw.lastIndexOf(']');
  if (start<0 || end<start || !/\]\s*\]$/.test(raw.slice(start,end+1))) return '';
  const array=raw.slice(start,end+1);
  try {
    const grid=JSON.parse(array);
    if (![47,48].includes(grid.length) || !grid.every(pair=>Array.isArray(pair) && pair.length===2)) return '';
  } catch { return ''; }
  return array;
}

async function waitForTestReply(stillActive, manual=false) {
  let last = '', bound = '';
  const state = {};
  for (let i=0; i<(manual ? 6 : 300) && stillActive(); i++) {
    await sleep(manual ? 350 : 1000);
    if (!stillActive()) break;
    const path = location.pathname;
    // Work can replace a draft route with the permanent conversation route.
    // Bind after validating the question, not on the first transient location.
    if (bound && bound!==path) break;
    if (!conversationRoute() && !/^\/(?:work\/?)?$/.test(path)) continue;
    if (generating(locateEditor())) {
      last='';
      continue;
    }
    const text = testReply(conversationRoot(),state);
    if (text && conversationRoute()) bound=path;
    if (text && text===last) return {text};
    last=text;
  }
  return {text:'',reason:state.phase || '请等待回答完成后再试'};
}
