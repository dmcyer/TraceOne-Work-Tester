// Work can show a model next to a reasoning level and replace that button's
// contents with a slider while its first menu is open.
const models = ['gpt-6.3-astra','gpt-6.2-astra','gpt-6.2-sol','gpt-6.1-terra','gpt-6.1-sol','gpt-6-astra','gpt-6-sol','gpt-6-luna','gpt-5.6-sol','gpt-5.6-terra','gpt-5.6-luna'];

function name(id) {
  if (!id) return '未知';
  return id.replace(/^gpt/, 'GPT').replace(/-(astra|sol|terra|luna)$/i,
    (_, family) => ' ' + family[0].toUpperCase() + family.slice(1));
}

function modelInfo(text) {
  const raw = norm(text).replace(/[‑‐–—−]/g, '-');
  const matches = [...raw.matchAll(/\bGPT[\s_-]*(\d+(?:\.\d+)?)[\s_·-]*(Astra|Sol|Terra|Luna)/ig)];
  if (matches.length !== 1) return null;
  const [match, version, family] = matches[0];
  const tail = raw.slice(matches[0].index + match.length).replace(/^[\s·|,，:：/()-]+/, '');
  const effort = tail.match(/^(Extra High|Very High|XHigh|High|Medium|Low|Max|Standard|Extended|最高|极高|超高|高|中等|中|轻度|低|标准|輕度|極高|標準)(?![a-z])/i)?.[1] || '';
  if (/^[a-z0-9]/i.test(tail) && !effort && !/^(?:retir|available|sunset|current|selected|legacy|deprecat)/i.test(tail)) return null;
  return {label:'gpt-' + version + '-' + family.toLowerCase(), effort};
}

const modelButtonName = /^(?:选择(?:\s*ChatGPT\s*)?模型|選擇(?:\s*ChatGPT\s*)?模型|模型选[择擇]器|模型選擇器|(?:select|choose|switch) (?:a |the )?(?:ChatGPT )?model|(?:ChatGPT )?model (?:selector|picker|switcher))(?:$|[，,:： ])/i;
const submenuName = /^(?:选择模型|選擇模型|切换模型|切換模型|模型|(?:select|choose|switch|change) (?:a )?model|models?)$/i;
const menuSelector = '[role="menu"],[role="listbox"]';
const optionSelector = '[role="menuitemradio"],[role="menuitem"],[role="menuitemcheckbox"],[role="option"],[role="radio"],button';

function modelFromControl(node) {
  const names = [node.innerText, attr(node,'aria-label'), attr(node,'data-model-id'), attr(node,'data-value'), attr(node,'title')];
  const info = names.map(modelInfo).filter(Boolean);
  if (info.length) return new Set(info.map(x=>x.label)).size === 1 ? info[0] : null;
  const generic = names.map(norm).find(s=>/^(?:GPT[- ]?\d+(?:\.\d+)?(?:\s+(?:Thinking|Pro|Auto))?|Thinking|Pro|Auto|即时|思考|自动|默认|預設|Default)$/i.test(s));
  return generic ? {label:generic, effort:''} : null;
}

function readModelControl() {
  const buttons = document.querySelectorAll('button,[role="button"]');
  const explicit = [], fallback = [];
  for (const b of buttons) {
    if (b.closest('aside,nav,article,[data-message-author-role],[data-testid^="conversation-turn-"],[role="menu"],[role="listbox"],[role="dialog"],[contenteditable="true"]')) continue;
    const marked = /^(?:work-)?model-(?:switcher|selector|picker)(?:-|$)/i.test(attr(b,'data-testid'));
    if (marked || modelButtonName.test(attr(b,'aria-label')) || modelButtonName.test(attr(b,'title'))) {
      if (visible(b)) explicit.push(b);
    } else if (b.matches('[aria-haspopup="menu"],[aria-haspopup="listbox"]') && visible(b) && modelInfo(b.innerText)) {
      fallback.push(b);
    }
  }
  const list = explicit.length ? explicit : fallback;
  const button = list.length === 1 ? list[0] : null;
  const info = button && modelFromControl(button);
  return {button, count:list.length, label:info?.label || '', effort:info?.effort || ''};
}

function activeMenus() {
  return [...document.querySelectorAll(menuSelector)].filter(m=>visible(m) && attr(m,'data-state')!=='closed');
}

function menuRows(menu) {
  return [...menu.querySelectorAll(optionSelector)].filter(row=>
    visible(row) && row.closest(menuSelector)===menu && !row.parentElement.closest(optionSelector)?.closest(menuSelector));
}

function openPicker(button) {
  // Radix listens on pointerdown. Plain HTML controls use click.
  const event = new PointerEvent('pointerdown', {pointerType:'mouse',button:0,buttons:1,bubbles:true,cancelable:true});
  button.dispatchEvent(event);
  button.dispatchEvent(new PointerEvent('pointerup', {pointerType:'mouse',button:0,buttons:0,bubbles:true}));
  if (!event.defaultPrevented && attr(button,'aria-expanded')!=='true' && !activeMenus().length) button.click();
}

async function closePicker() {
  const menu = activeMenus().at(-1);
  if (!menu) return;
  menu.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape',code:'Escape',bubbles:true,cancelable:true}));
  await waitFor(()=>!activeMenus().length, 450);
}

async function switchDisplayedModel(expected) {
  if (!models.includes(expected)) return result('model_unselected','请先选一个目标模型。');
  const picker = readModelControl();
  if (!picker.button || disabled(picker.button)) return result('model_missing','未找到唯一可用的模型控件。请确认已进入工作模式。');
  if (picker.label === expected) return result('model_already','网页已经显示 ' + name(expected) + '。');
  if (activeMenus().length || generating(locateEditor())) return result('busy','请先关闭其他菜单或等待回复结束。');
  const route = location.pathname;
  const missing = result('model_menu_open','未找到唯一可用的同名选项，请检查网页模型菜单。');
  openPicker(picker.button);
  try {
    let enteredSubmenu = false;
    const choice = await waitFor(()=>{
      if (location.pathname !== route) return {abort:true};
      const rows = activeMenus().flatMap(menuRows);
      const targets = rows.filter(row => modelFromControl(row)?.label===expected);
      if (targets.length) return targets.length===1 && !disabled(targets[0]) ? {node:targets[0]} : {abort:true};
      if (!enteredSubmenu) {
        const next = rows.filter(row=>[attr(row,'aria-label'),row.innerText].some(t=>submenuName.test(norm(t))));
        if (next.length===1 && !disabled(next[0])) {
          enteredSubmenu = true;
          next[0].click();
        }
      }
      return null;
    }, 2600);
    if (!choice?.node || !visible(choice.node) || disabled(choice.node)) return missing;
    choice.node.click();
    // Choosing a radio item in Work brings back the reasoning menu.
    await sleep(230);
  } finally {
    await closePicker();
  }
  const after = await waitFor(()=>{
    const now = readModelControl();
    return now.label===expected && now;
  }, 2000);
  if (!after) return result('model_unconfirmed','网页尚未显示目标型号，请核对菜单后再发送。');
  const changed = after.effort && picker.effort && after.effort!==picker.effort;
  return result('model_switched','已确认网页显示模型切换为 ' + name(expected) +
    (changed ? '。网页将推理强度从 ' + picker.effort + ' 调整为 ' + after.effort + '，请核对。' : '。'));
}
