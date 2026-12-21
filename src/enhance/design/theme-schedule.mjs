import { studioText } from '../overlay.mjs';

export function createThemeSchedule(catalog, defaults) {
  const key='t3code-enhance:theme-schedule';
  const themes=[...catalog.values()].filter(t=>t.id!=='custom');
  const valid=id=>themes.some(t=>t.id===id);
  let prefs={favorites:[],mode:'off',day:'',night:'',paused:false}, manual=false;
  try {
    const data=JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data?.favorites)) prefs={...prefs,...data,favorites:data.favorites.filter(valid)};
  } catch {}
  const projectStorage='t3code-enhance:project-themes';
  let bindings=new Map(),projectKey='',binding;
  try{
    const saved=JSON.parse(localStorage.getItem(projectStorage));
    if(Array.isArray(saved))bindings=new Map(saved.filter(pair=>Array.isArray(pair)&&typeof pair[0]==='string'&&valid(pair[1])));
  }catch{}
  let render, status, note, dirty=true, signature='', selected='', source='';
  function save(){
    dirty=true;manual=false;
    try {localStorage.setItem(key,JSON.stringify(prefs));}
    catch { if(note)note.textContent=studioText('仅当前窗口有效','Window only'); }
    render?.();
  }
  function tick(composer,now=new Date()){
    const day=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
    const dark=prefs.mode==='system'?matchMedia('(prefers-color-scheme:dark)').matches:now.getHours()<7||now.getHours()>=19;
    const thread=composer?.activeThread;
    const env=composer?.environmentId;
    const id=thread && thread.id===composer.activeThreadId && thread.environmentId===env ?
      thread.projectId : composer?.projectId ?? composer?.activeProjectId;
    projectKey=[env,id].every(value=>typeof value==='string'&&value)?JSON.stringify([env,id]):'';
    const next=JSON.stringify([day,dark,manual,projectKey]);
    if (!dirty && next===signature) return false;
    signature=next;dirty=false;selected='';
    source=studioText('全局默认','Global');
    if(binding){
      binding.disabled=!projectKey;
      binding.value=bindings.get(projectKey)??'';
      binding.options[0].text=projectKey?studioText('使用全局规则','Use global rules'):studioText('无项目标识','No project ID');
    }
    if(manual || prefs.paused) source=studioText('手动','Manual');
    else if(projectKey && bindings.has(projectKey)){
      selected=bindings.get(projectKey);source=studioText('当前项目','Project');
    } else {
      const scheduled=dark?prefs.night:prefs.day;
      if(['clock','system'].includes(prefs.mode)&&valid(scheduled)){
        selected=scheduled;source=dark?studioText('夜间','Night'):studioText('日间','Day');
      } else if(prefs.daily && prefs.favorites.length) {
        if(prefs.date!==day||!prefs.favorites.includes(prefs.pick)){
          prefs.date=day;prefs.pick=prefs.favorites[Math.floor(Math.random()*prefs.favorites.length)];
          save();
        }
        selected=prefs.pick;source=studioText('每日随机','Daily');
      }
    }
    if(status)status.textContent=source+(selected?' · '+catalog.get(selected).label:'');
    return true;
  }
  function effective(base){
    if(!selected||manual||base.template===selected)return base;
    return {...defaults,template:selected,enabled:true,custom:base.template==='custom'?base:base.custom,copies:base.copies};
  }
  function mount(parent,make){
    const box=make('details','','setting-fold');
    box.append(make('summary',studioText('主题规则 · 自动保存','Theme rules · Autosave')));
    status=make('p','','footnote');note=make('p','','footnote');
    const choices=make('div','','choices');
    function button(label,fn){
      const b=make('button',label,'entry'); b.type='button';b.onclick=fn;
      return b;
    }
    const pause=button('',()=>{prefs.paused=!prefs.paused;save();});
    const daily=button(studioText('每日随机','Daily shuffle'),()=>{prefs.daily=!prefs.daily;save();});
    const resume=button(studioText('清除临时手选','Clear manual override'),()=>{prefs.paused=false;save();});
    choices.append(pause,daily,resume);
    box.append(status,choices);
    for(const [prop,label] of [['mode',studioText('自动切换','Schedule')],['day',studioText('日间','Day')],['night',studioText('夜间','Night')]]){
      const row=make('label',label+' '), input=make('select');
      row.style.display='block';
      const options=prop==='mode'?[['off',studioText('关闭','Off')],['clock',studioText('本地时间 7–19 时','Local 7am–7pm')],['system',studioText('系统明暗','System')]]:
        [['',studioText('未指定','Unset')],...themes.map(t=>[t.id,t.label])];
      for(const [id,text] of options)input.add(new Option(text,id));
      input.value=prefs[prop];input.onchange=()=>{prefs[prop]=input.value;save();};
      row.append(input);box.append(row);
    }
    const project=make('label',studioText('当前项目主题 ','Project theme '));
    binding=make('select');binding.disabled=true;
    binding.add(new Option(studioText('无项目标识','No project ID'),''));
    for(const t of themes)binding.add(new Option(t.label,t.id));
    binding.onchange=()=>{
      if(!projectKey)return;
      if(valid(binding.value)) bindings.set(projectKey,binding.value);else bindings.delete(projectKey);
      try{localStorage.setItem(projectStorage,JSON.stringify([...bindings]));}
      catch{note.textContent=studioText('绑定仅本窗口有效','Binding applies to this window only');}
      manual=false;dirty=true;
    };
    project.append(binding);box.append(project);
    const list=make('div','','choices');
    const stars=themes.map(t=>{
      const b=button(t.label,()=>{
        prefs.favorites=prefs.favorites.includes(t.id)?prefs.favorites.filter(x=>x!==t.id):[...prefs.favorites,t.id];
        save();
      });
      list.append(b);return [b,t];
    });
    box.append(make('p',studioText('每日随机从收藏中选取。','Shuffle uses your favorites.'),'footnote'),list,note);
    parent.append(box);
    render=()=>{
      pause.textContent=prefs.paused?studioText('继续','Resume'):studioText('暂停','Pause');
      daily.setAttribute('aria-pressed',String(!!prefs.daily));
      for(const [b,t] of stars){
        const on=prefs.favorites.includes(t.id);b.textContent=(on?'★ ':'☆ ')+t.label;b.setAttribute('aria-pressed',String(on));
      }
    };
    dirty=true;render();
  }
  return {tick,effective,mount,manual(value){manual=value;dirty=true;}};
}
