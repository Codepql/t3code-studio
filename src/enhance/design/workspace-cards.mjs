import { studioText } from '../overlay.mjs';

export function createCards(getCurrent, host, expand, read, catalog, tools, icons) {
  function insert(prompt) {
    const editor=getCurrent()?.querySelector('[data-testid="composer-editor"][contenteditable="true"],.tiptap[contenteditable="true"]');
    if (!editor || !host.isConnected || !prompt) return;
    editor.focus();
    const selection=window.getSelection();
    if (!selection)return;
    const end=editor.lastElementChild?.matches('p')?editor.lastElementChild:editor;
    selection.collapse(end,end.childNodes.length);
    document.execCommand('insertText',false,(editor.textContent.trim()?' ':'')+expand(read())(prompt));
  }
  function updateText(config,target) {
    const find=q=>target.shadowRoot.querySelector(q);
    const t=catalog.get(config.template), format=expand(config);
    find('h2').textContent=format(config.title||t?.title||studioText('今天，想创造点什么？', 'What will you create today?'));
    find('p').textContent=format(config.subtitle||t?.subtitle||studioText('从一个想法出发，把它变成现实。', 'Make your idea a reality.'));
    find('.signature').textContent=format(config.signature);
    find('.prompt').textContent=target===host?format(config.placeholder):'';
    find('header span').textContent=t?.label||'星轨';
    find('header .tag').textContent=t?.tag||'';
    find('.lettering').textContent=t?.lettering||'';
    find('small').textContent=[format('{时间问候}'),config.nickname,format('{当前时间}')].filter(Boolean).join('　/　');
    const nav=find('nav'),items=tools.cards(config).filter(c=>!c.hidden);
    nav.hidden=!items.length;
    nav.style.setProperty('--count',items.length>4?3:Math.max(1,items.length));
    while(nav.children.length>items.length)nav.lastChild.remove();
    items.forEach((card,i)=>{
      let b=nav.children[i];
      if(!b){
        b=document.createElement('button');
        b.type='button';
        b.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path/></svg><span></span><em></em>';
        nav.append(b);
      }
      b.querySelector('path').setAttribute('d',icons[card.icon]);
      b.querySelector('span').textContent=format(card.title);
      b.querySelector('em').textContent=format(card.subtitle);
      b.title=format(card.prompt);
      b.disabled=target!==host||!card.prompt.trim();
      b.onclick=()=>insert(card.prompt);
    });
  }
  return updateText;
}
