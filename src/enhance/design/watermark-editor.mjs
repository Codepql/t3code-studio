import { studioText } from '../overlay.mjs';

export function createWatermarkEditor(host,image,alpha,notify) {
  const key='t3code-enhance:watermark-layout';
  const defaults={x:54,y:48,zoom:100,protect:false};
  let base={...defaults,alpha}, draft;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved && [saved.x,saved.y,saved.zoom].every(Number.isFinite))
      base={...base,x:Math.max(0,Math.min(100,saved.x)),y:Math.max(0,Math.min(100,saved.y)),
        zoom:Math.min(200,Math.max(25,saved.zoom)),protect:saved.protect===true};
  } catch {}
  let redraw;
  function paint(){
    const state=draft??base;
    image.style.left=state.x+'%';
    image.style.top=state.y+'%';
    image.style.transform='translate(-50%,-50%) scale('+state.zoom/100+')';
    host.style.setProperty('--wm-alpha',String((state.protect?Math.min(25,state.alpha):state.alpha)/100));
    host.hidden=state.alpha===0;
    notify(state.alpha);
    redraw?.(state);
  }
  function change(values){draft={...(draft??base),...values};paint();}
  function commit(){
    if(!draft)return;
    const {alpha,...layout}=draft;
    localStorage.setItem(key,JSON.stringify(layout));
    localStorage.setItem('t3code-enhance:watermark-alpha',String(alpha));
    base=draft;draft=null;paint();
  }
  function mount(container,make) {
    const box=make('details','','setting-fold');
    box.append(make('summary',studioText('聊天水印布局','Chat watermark')));
    const area=make('div'), dot=make('span','✦');
    area.style.cssText='height:104px;margin:8px 0;position:relative;touch-action:none;overflow:hidden;cursor:move;border:1px dashed var(--enhance-muted);border-radius:10px;background:var(--enhance-fill)';
    dot.style.cssText='position:absolute;transform:translate(-50%,-50%);color:var(--enhance-accent);font-size:24px';
    area.append(dot);
    function move(event){
      const rect=area.getBoundingClientRect();
      const pct=n=>Math.round(Math.max(0,Math.min(100,n*100)));
      change({x:pct((event.clientX-rect.left)/rect.width),y:pct((event.clientY-rect.top)/rect.height)});
    }
    area.onpointerdown=event=>{area.setPointerCapture(event.pointerId);move(event);};
    area.onpointermove=event=>{if(area.hasPointerCapture(event.pointerId))move(event);};
    box.append(make('p',studioText('拖动星标调整位置，保存更改后生效。','Drag the star, then save changes.'),'footnote'),area);
    const tools=make('div','','choices');
    for(const [label,value] of [[studioText('左','Left'),{x:20}],[studioText('居中','Center'),{x:50,y:50}],
      [studioText('右','Right'),{x:80}],[studioText('重置','Reset'),{...defaults,alpha:30}]]){
      const b=make('button',label,'entry');b.type='button';b.onclick=()=>change(value);tools.append(b);
    }
    box.append(tools);
    const controls=[];
    for(const [prop,label] of [['x',studioText('水平','X')],['y',studioText('垂直','Y')],['zoom',studioText('缩放','Scale')],['alpha',studioText('不透明度','Opacity')]]){
      const row=make('label',label), input=make('input'), out=make('output');
      Object.assign(input,{type:'range',min:prop==='zoom'?25:0,max:prop==='zoom'?200:100});
      row.style.cssText='display:grid;grid-template-columns:5em minmax(0,1fr) 4em;gap:6px';
      input.oninput=()=>change({[prop]:Number(input.value)});
      controls.push(state=>{input.value=state[prop];out.textContent=state[prop]+'%';});
      row.append(input,out);box.append(row);
    }
    const protect=make('label',studioText('阅读保护（最高 25%）','Reading mode (max 25%)')), check=make('input');
    check.type='checkbox';check.onchange=()=>change({protect:check.checked});protect.prepend(check);
    box.append(protect);container.append(box);
    redraw=state=>{for(const sync of controls)sync(state);check.checked=state.protect;
      dot.style.left=state.x+'%';dot.style.top=state.y+'%';dot.style.fontSize=state.zoom*.24+'px';};
    paint();
  }
  return {mount,paint,commit,cancel(){draft=null;paint();},quick(value){
    base={...base,alpha:value};if(draft)draft.alpha=value;paint();
  }};
}
