import { studioText } from '../overlay.mjs';

// Local library, separate from shareable theme shortcuts.
export function createPromptLibrary(page, make, getForm) {
  const storage = 't3code-enhance:prompt-library-v1';
  const vars = /\{\{\s*([^{}\n]{1,48}?)\s*\}\}/g;
  const message = make('p','','footnote');
  message.setAttribute('role','status');
  let entries = [], editing, favorites = false;
  try {
    const saved = JSON.parse(localStorage.getItem(storage) ?? '[]');
    if (!Array.isArray(saved) || !saved.every(item => [item?.id,item?.name,item?.group,item?.body].every(s => typeof s === 'string'))) throw Error();
    entries = saved;
  } catch {
    page.append(make('p',studioText('本地提示词库不可用，未覆盖原数据。','Local library unavailable. Existing data preserved.')));
    return;
  }
  function button(text, action) {
    const control = make('button',text,'entry');
    control.type = 'button';
    control.onclick = action;
    return control;
  }
  function field(text, limit, tag = 'input') {
    const input = make(tag);
    input.setAttribute('aria-label',text);
    input.placeholder = text;
    input.maxLength = limit;
    return input;
  }
  const search = field(studioText('搜索标题、分类或正文','Search name, category or text'),100);
  search.type = 'search';
  const group = make('select');
  group.setAttribute('aria-label',studioText('分类筛选','Filter category'));
  const star = button(studioText('★ 收藏','★ Favorites'),() => {
    favorites = !favorites;
    draw();
  });
  const results = make('div','','prompt-results');
  const tools = make('div','','choices');
  const editor = make('div','','prompt-editor');
  const name = field(studioText('提示词名称','Name'),60);
  const category = field(studioText('分类（可选）','Category (optional)'),40);
  const body = field(studioText('正文，使用 {{变量名}} 留空','Prompt with {{variables}}'),8000,'textarea');
  body.rows = 5;
  const variables = make('div','','prompt-vars');
  const inputs = new Map();
  function fields() {
    const names = new Set([...body.value.matchAll(vars)].map(match => match[1].trim()).filter(Boolean));
    for (const key of inputs.keys()) if (!names.has(key)) inputs.delete(key);
    variables.replaceChildren();
    for (const key of names) {
      if (!inputs.has(key)) inputs.set(key,field(key,1000));
      const label = make('label',key);
      label.append(inputs.get(key));
      variables.append(label);
    }
  }
  function edit(item) {
    editing = item?.id;
    name.value = item?.name ?? '';
    category.value = item?.group ?? '';
    body.value = item?.body ?? '';
    inputs.clear();
    fields();
    message.textContent = '';
    results.hidden = true;
    tools.hidden = search.hidden = true;
    editor.hidden = false;
    name.focus();
  }
  function back() {
    editor.hidden = true;
    tools.hidden = search.hidden = results.hidden = false;
    inputs.clear();
    variables.replaceChildren();
    draw();
    search.focus();
  }
  function store(next) {
    try {
      localStorage.setItem(storage,JSON.stringify(next));
      entries = next;
      message.textContent = '';
      return true;
    } catch {
      message.textContent = studioText('本机存储空间不足或不可用，未保存。','Local storage unavailable. Not saved.');
      return false;
    }
  }
  function save() {
    if (!name.value.trim() || !body.value.trim()) {
      message.textContent = studioText('请填写名称和正文。','Enter a name and prompt.');
      return;
    }
    const item = {id:editing ?? crypto.randomUUID(), name:name.value.trim(), group:category.value.trim(), body:body.value,
      star:entries.find(entry => entry.id === editing)?.star === true};
    if (!store([item,...entries.filter(entry => entry.id !== editing)])) return;
    search.value = group.value = '';
    favorites = false;
    back();
    message.textContent = studioText('已保存模板，不保存变量值。','Template saved without variable values.');
  }
  async function use(copy) {
    for (const input of inputs.values()) {
      if (input.value.trim()) continue;
      message.textContent = studioText('请填完变量。','Fill all variables.');
      input.focus();
      return;
    }
    const text = body.value.replace(vars,(match,key) => inputs.get(key.trim())?.value ?? match);
    if (!text.trim()) { body.focus(); return; }
    if (copy) {
      try {
        await navigator.clipboard.writeText(text);
        message.textContent = studioText('已复制。','Copied.');
      } catch { message.textContent = studioText('无法访问剪贴板。','Clipboard unavailable.'); }
      return;
    }
    const form = getForm();
    const target = form?.querySelector('[data-testid="composer-editor"][contenteditable="true"],.tiptap[contenteditable="true"]');
    if (target?.isConnected && target.getClientRects().length && !target.closest('[inert],[aria-hidden="true"]')) {
      target.focus();
      const last = target.lastElementChild?.matches('p') ? target.lastElementChild : target;
      const selection = window.getSelection();
      if (selection && document.activeElement === target) {
        selection.collapse(last,last.childNodes.length);
        if (document.execCommand('insertText',false,(target.textContent.trim() ? ' ' : '') + text)) {
          message.textContent = studioText('已追加到草稿。','Added to draft.');
          return;
        }
      }
    }
    message.textContent = studioText('未找到可写输入框，请复制后粘贴。','No writable composer. Copy and paste instead.');
  }
  function draw() {
    const selected = group.value;
    group.replaceChildren(new Option(studioText('所有分类','All categories'),''));
    const groups = new Set(entries.map(item => item.group).filter(Boolean));
    for (const text of groups) group.add(new Option(text,text));
    if (groups.has(selected)) group.value = selected;
    star.setAttribute('aria-pressed',String(favorites));
    const query = search.value.trim().toLowerCase();
    results.replaceChildren();
    for (const item of entries.slice().sort((a,b) => Number(!!b.star) - Number(!!a.star))) {
      if ((favorites && !item.star) || (group.value && item.group !== group.value) ||
          ![item.name,item.group,item.body].some(value => value.toLowerCase().includes(query))) continue;
      const row = make('div','','choices');
      const open = button(item.name + (item.group ? ' · ' + item.group : ''),() => edit(item));
      const pin = button(item.star ? '★' : '☆',() => {
        if (store(entries.map(other => other === item ? {...item,star:!item.star} : other))) draw();
      });
      pin.setAttribute('aria-pressed',String(!!item.star));
      pin.setAttribute('aria-label',studioText('切换收藏 ','Toggle favorite ') + item.name);
      const remove = button(studioText('删除','Delete'),() => {
        remove.textContent = studioText('确认删除','Confirm');
        remove.onclick = () => { if (store(entries.filter(other => other !== item))) draw(); };
      });
      row.append(open,pin,remove);
      results.append(row);
    }
    if (!results.childElementCount) results.append(make('p',entries.length ? studioText('没有匹配项。','No matches.') :
      studioText('新建一个常用提示词，用 {{任务}} 标出每次要填的内容。','Create a prompt with {{task}} as a placeholder.'),'footnote'));
  }
  search.oninput = group.onchange = draw;
  body.oninput = fields;
  tools.append(group,star,button(studioText('新建','New'),() => edit()));
  const actions = make('div','','choices');
  actions.append(button(studioText('返回','Back'),back),button(studioText('保存','Save'),save),
    button(studioText('复制','Copy'),() => use(true)),button(studioText('追加到草稿','Add to draft'),() => use(false)));
  editor.append(name,category,body,variables,actions);
  editor.hidden = true;
  page.append(make('strong',studioText('本机提示词库','Local prompts')),search,tools,editor,message,results);
  draw();
}
