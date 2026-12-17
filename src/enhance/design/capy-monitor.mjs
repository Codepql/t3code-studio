// Serialized into the renderer. Raw host keys never leave this closure.
export function createCapyMonitor() {
  let owner, serial=0;
  const labels={context:'上下文已用',five:'5 小时剩余',week:'每周剩余',model:'模型',project:'项目',
    tokens:'本轮 Token',cache:'缓存命中率',today:'今日 Token · 当前环境',recent:'最近任务'};
  const ratio=v=>Number.isFinite(v)&&v>=0&&v<=1?Math.round(v*1000)/10:null;
  const safe=v=>typeof v==='string'&&/^[\p{L}\p{N} ._+()\-]{1,48}$/u.test(v)?v:null;
  function quota(windows,key,now) {
    const matches=(windows||[]).filter(w=>{
      if(w.durationMinutes!=null)return w.durationMinutes===(key==='five'?300:10080);
      return key==='week'?w.kind==='weekly'||/^(每周|周额度|weekly\b|week\b)/i.test(w.label):
        w.kind!=='weekly'&&/^5\s*(小时|hours?\b|h\b)/i.test(w.label);
    });
    if(matches.length!==1)return {};
    const entry=matches[0],reset=Date.parse(entry.resetsAt);
    if(reset<=now)return {};
    return {value:ratio(entry.remaining),reset:Number.isFinite(reset)?reset:null};
  }
  function snapshot(prefs,run,count,data,extra={},now=Date.now()){
    const same=!!run?.key&&run.key===data?.threadKey;
    const id=same?JSON.stringify([run.key,extra.provider]):null;
    if(owner!==id){owner=id;serial++;}
    const out={version:1,at:now,session:same?serial:0,full:prefs.full,known:Number.isSafeInteger(count)};
    const session=same?data:null;
    if(prefs.context)out.context=ratio(session?.contextRate);
    for(const key of ['five','week'])if(prefs[key]){
      const q=quota(session?.quota,key,now);
      out[key]=q.value??null;
      if(q.reset)out[key+'Reset']=q.reset;
    }
    if(prefs.full){
      if(prefs.model)out.model=safe(session?.model);
      if(prefs.project)out.project=same?safe(extra.project):null;
      if(prefs.cache)out.cache=ratio(session?.cacheRate);
      if(prefs.tokens)out.tokens=same&&run.runId&&extra.runId===run.runId?extra.tokens??null:null;
      if(prefs.today)out.today=same&&Number.isSafeInteger(extra.today)&&extra.today>=0?extra.today:null;
      if(prefs.recent)out.recent=same?extra.recent??null:null;
    }
    return out;
  }
  function mount(panel){
    const region=document.createElement('section');
    panel.insertBefore(region,panel.querySelector('div'));
    const fields={};
    for(const [key,label] of Object.entries(labels)){
      const line=document.createElement('div');
      line.className='metric';
      line.innerHTML='<span></span><b></b><meter min="0" max="100"></meter><small></small>';
      line.firstChild.textContent=label;
      region.append(line);fields[key]=line;
    }
    return function render(info){
      for(const [key,line] of Object.entries(fields)){
        line.hidden=!info||!Object.hasOwn(info,key);
        if(line.hidden)continue;
        const [,value,bar,reset]=line.children;
        const v=info[key],percent=['context','five','week','cache'].includes(key);
        value.textContent=v==null?'—':percent?v+'%':typeof v==='number'?v.toLocaleString('zh-CN'):v;
        bar.hidden=!percent||v==null;
        bar.value=percent?v??0:0;
        line.classList.toggle('warn',key==='context'&&v>=80);
        if(key==='context')line.firstChild.textContent=v>=80?'上下文已用 · 偏高':labels.context;
        const due=info[key+'Reset'];
        const minutes=Math.ceil((due-Date.now())/60000);
        reset.textContent=due&&minutes>0?'距重置 '+Math.floor(minutes/60)+' 小时 '+minutes%60+' 分':'';
        line.tabIndex=reset.textContent?0:-1;
        line.title=reset.textContent;
      }
    };
  }
  return {snapshot,mount};
}
