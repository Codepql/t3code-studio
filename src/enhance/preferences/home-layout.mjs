import { studioText } from '../overlay.mjs';

export function createHomeLayout(parent,make,open) {
  const key='t3code-enhance:home-layout';
  const labels={context:studioText('上下文','Context'),tokens:studioText('累计用量','Total tokens'),
    cache:studioText('缓存','Cache'),signal:studioText('活动状态','Activity'),turn:studioText('本轮','Turn'),quota:studioText('额度','Quota')};
  const keys=Object.keys(labels);
  let order=keys.slice(), hidden=new Set(),pins=new Set(),width=0;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved?.order)){
      order=[...new Set([...saved.order.filter(k=>keys.includes(k)),...keys])];
      pins=new Set(saved.pins);hidden=new Set(saved.hidden);
      if(Number.isInteger(saved.width))width=saved.width;
    }
  }catch{}
  const settings=make('details','','setting-fold'), rows=make('div'),slider=make('input'),size=make('output');
  settings.append(make('summary',studioText('首页布局 · 自动保存','Home layout · Autosave')),rows);
  const label=make('label',studioText('停靠宽度','Dock width'));
  Object.assign(slider,{type:'range',min:312,max:620,step:4});
  label.append(slider,size);settings.append(label);parent.append(settings);
  const doc=document.documentElement;
  function setWidth(value){
    width=value?Math.max(312,Math.min(620,Math.round(value))):0;
    slider.value=width||380;
    size.textContent=width?width+'px':studioText('自动','Auto');
    if(width)doc.style.setProperty('--t3-studio-width','min('+width+'px,45vw)');
    else doc.style.removeProperty('--t3-studio-width');
  }
  function button(text,action){
    const el=make('button',text,'entry');el.type='button';el.onclick=action;return el;
  }
  function save(){
    try {localStorage.setItem(key,JSON.stringify({order,width,pins:[...pins],hidden:[...hidden]}));}
    catch {size.textContent=studioText('仅当前窗口','Window only');}
  }
  function draw(){
    rows.replaceChildren();
    for(const [idx,id] of order.entries()){
      const line=make('div','','choices');
      const toggle=(set,on,off)=>button(set.has(id)?on:off,()=>{
        if(set.has(id))set.delete(id);else set.add(id);
        save();draw();
      });
      line.append(make('span',labels[id]),toggle(hidden,studioText('显示','Show'),studioText('隐藏','Hide')),
        toggle(pins,studioText('取消置顶','Unpin'),studioText('置顶','Pin')));
      for(const delta of [-1,1]){
        const move=button(delta<0?'↑':'↓',()=>{
          order.splice(idx,1);order.splice(idx+delta,0,id);save();draw();
          rows.children[idx+delta].querySelector('button')?.focus();
        });
        move.disabled=!order[idx+delta];move.title=labels[id]+move.textContent;line.append(move);
      }
      rows.append(line);
    }
  }
  slider.oninput=()=>setWidth(+slider.value);slider.onchange=save;
  settings.append(button(studioText('重置布局','Reset layout'),()=>{
    order=keys.slice();hidden.clear();pins.clear();setWidth(0);save();draw();
  }));
  setWidth(width);draw();
  function arrange(content){
    const shortcuts=make('div','','choices');
    for(const [name,action] of [[studioText('待处理','Pending'),'pending'],[studioText('最近提醒','Alerts'),'inbox'],
      [studioText('看板','Board'),'board'],[studioText('提示词','Prompts'),'prompts']]){
      const b=button(name,()=>open(action));b.dataset.focusKey='home-'+action;shortcuts.append(b);
    }
    content.prepend(shortcuts);
    const tiles=content.querySelector('.usage-summary');
    const cards=[...content.querySelectorAll('[data-home]')];
    for(const id of [...order].sort((a,b)=>Number(pins.has(b))-Number(pins.has(a)))){
      const card=cards.find(el=>el.dataset.home===id);
      if(!card)continue;
      card.hidden=hidden.has(id);
      content.append(card);
    }
    tiles?.remove();
  }
  return {arrange,signature:()=>JSON.stringify([order,[...pins],[...hidden]]),dispose:()=>setWidth(0)};
}
