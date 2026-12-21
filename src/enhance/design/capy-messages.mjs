import { studioText } from '../overlay.mjs';
// Serialized into the renderer. Keep run identity and notification history in memory only.
export function createCapyMessages() {
  const personalities=[studioText('佛系', 'Calm'),studioText('打工人', 'Busy'),studioText('毒舌', 'Snarky'),studioText('萌系', 'Cute'),studioText('专业', 'Pro'),studioText('沉默', 'Silent')];
  // [label, enabled by default, one line per speaking personality]
  const library={
    start:[studioText('开始任务', 'Started'),false,'慢慢来，已经开始了。','收到！这就开工。','需求收到了，先别改。','小爪子开工啦！','任务已启动。'],
    long:[studioText('运行满 10 分钟', 'Running for 10 minutes'),false,'还在忙，喝口茶吧。','这单有点大，还在敲。','还在跑，催也不会更快。','还在努力敲键盘呢。','任务持续运行中，耗时 {耗时}。'],
    done:[studioText('任务完成', 'Completed'),true,'好了，慢慢看，不着急。','干完了，可以下班了吗？','写完了，别又改需求啊。','主人，任务完成啦！✨','任务已完成，耗时 {耗时}。'],
    fail:[studioText('任务失败', 'Failed'),true,'这次没跑通，回来看看吧。','遇到点问题，需要你帮忙。','翻车了，快来看看。','呜，卡住了，帮帮我吧。','任务失败，请返回查看。'],
    wait:[studioText('等待确认或输入', 'Waiting for you'),true,'这个需要你点个头。','老板，到你拍板了。','轮到你了，别装没看见。','等你回来点一下哦！','任务等待审批或输入。'],
    context:[studioText('上下文达到 80%', '80% context'),true,'脑袋快装满啦。','上下文用到八成了。','再聊下去要记不住了。','小脑袋快满啦！','上下文已用至少 80%。'],
    low:[studioText('额度剩余不超过 10%', 'Low quota'),true,'额度不多，省着用吧。','老板，粮草不多了。','钱包比我先下班了。','能量见底啦！','当前账户有额度窗口剩余不超过 10%。'],
    night:[studioText('深夜开工', 'Late night'),false,'夜深了，早点休息。','夜班搭子已上线。','又熬夜？明天可别赖我。','月亮陪我们一起加班。','已进入夜间时段。'],
    idle:[studioText('空闲满 30 分钟', 'Idle 30 minutes'),false,'我先眯一会儿。','没新活，我去泡杯咖啡。','这么安静，我差点睡着。','有事记得叫醒我哦。','已连续空闲 30 分钟。'],
    rest:[studioText('连续运行两小时', 'Running for two hours'),false,'起来走走吧，我帮你看着。','两小时啦，活动一下肩膀。','电脑不用伸腰，你得伸。','起来伸个懒腰吧！','已连续运行两小时，建议休息。'],
  };
  const prefs={voice:0,quiet:false,sound:false,tones:{wait:0,fail:0,done:0},sounds:{wait:false,fail:false,done:false},minSeconds:15,muteUntil:0,cooldown:30,types:{},lines:{}};
  const allowed=[0,15,30,60,300];
  for(const [key,row] of Object.entries(library))prefs.types[key]=row[1];
  const storage='t3code-enhance:capy-messages-v1';
  function restore(saved){
    if(!saved)return;
    if(Number.isInteger(saved.voice)&&personalities[saved.voice])prefs.voice=saved.voice;
    for(const k of Object.keys(prefs.tones))if([0,1,2].includes(saved.tones?.[k]))prefs.tones[k]=saved.tones[k];
    if(allowed.includes(saved.cooldown))prefs.cooldown=saved.cooldown;
    prefs.quiet=saved.quiet===true;
    prefs.sound=saved.sound===true;
    for(const k of Object.keys(prefs.sounds)) prefs.sounds[k]=saved.sounds?.[k] ?? prefs.sound;
    if([0,15,30,60,300].includes(saved.minSeconds))prefs.minSeconds=saved.minSeconds;
    if(Number.isSafeInteger(saved.muteUntil))prefs.muteUntil=saved.muteUntil;
    for(const key of Object.keys(library)){
      if(typeof saved.types?.[key]==='boolean')prefs.types[key]=saved.types[key];
      for(let i=0;i<5;i++){
        const id=i+'-'+key;
        if(typeof saved.lines?.[id]==='string')prefs.lines[id]=saved.lines[id].slice(0,90);
      }
    }
  }
  const muted=()=>Date.now()<prefs.muteUntil||prefs.quiet||prefs.voice===5;
  function line(key,seconds){
    if(muted())return '';
    const en={start:'Started',long:'Still working',done:'Task completed',fail:'Task failed',wait:'Approval or input needed',context:'Context at 80%',low:'Quota low',night:'Working late',idle:'Idle',rest:'Time for a break'};
    let text=prefs.lines[prefs.voice+'-'+key]?.trim()||studioText(library[key][prefs.voice+2],en[key]);
    if(Number.isFinite(seconds)&&seconds>=0){
      const t=Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
      text=text.replaceAll('{耗时}',t);
    }else text=text.replace(/[，,、 ]*(?:耗时|用时)?\s*\{耗时\}/g,'');
    return text.trim().slice(0,110);
  }
  const seen=new Set(), cool=new Map();
  let previous, idleSince, sequence=0, pressure, low;
  function sample(run,count,usage,extra={},suppressed=false,now=Date.now()){
    const owner=run?.key;
    const active=['active','thinking','output','command','agents'].includes(run?.phase);
    const waiting=['approval','input'].includes(run?.phase);
    const idle=run?.phase==='idle'&&count===0;
    const id=run?.runId;
    const time=Number.isFinite(run?.elapsed)?run.elapsed:null;
    const scope=JSON.stringify([owner,extra.provider]);
    const prior=previous;
    const continuous=prior&&owner&&prior.owner===owner&&now>=prior.at&&now-prior.at<9000;
    const same=continuous&&id&&id===prior.id;
    previous={owner,id,scope,phase:run?.phase,active,waiting,idle,time,at:now};
    if(!continuous||!idle||!prior.idle)idleSince=now;
    if(!continuous||scope!==prior.scope){pressure=undefined;low=undefined;}
    const events=[];
    function once(key){
      const token=JSON.stringify([owner,id,key]);
      if(!id||seen.has(token))return;
      seen.add(token);
      if(seen.size>384)seen.delete(seen.values().next().value);
      events.push(key);
    }
    // A dashboard batch (including an empty baseline) owns all session notifications.
    if (!extra.alerts) {
      if(same&&prior.phase!==run.phase&&run.phase==='failed')once('fail');
      if(same&&prior.phase!==run.phase&&run.phase==='completed'&&(extra.duration??prior.time??0)>=prefs.minSeconds)once('done');
      if(continuous&&waiting&&(!same||!prior.waiting))once('wait');
    }
    if(usage&&usage.threadKey===owner){
      if(Number.isFinite(usage.contextRate)){
        const high=usage.contextRate>=(extra.contextLimit??80)/100;
        if(high&&pressure===false)events.push('context');
        pressure=high;
      }
      const quotas=usage.quota?.filter(w=>Number.isFinite(w.remaining)&&!(Date.parse(w.resetsAt)<=now));
      if(quotas?.length){
        const depleted=quotas.some(w=>w.remaining<=.1);
        if(depleted&&low===false)events.push('low');
        low=depleted;
      }
    }
    if(continuous&&active&&(!same||!prior.active&&!prior.waiting)){
      once('start');
      const hour=new Date(now).getHours();
      if(hour>=23||hour<5)once('night');
    }
    if(same&&active&&prior.active&&prior.time!=null&&time!=null){
      if(prior.time<600&&time>=600)once('long');
      if(prior.time<7200&&time>=7200)once('rest');
    }
    if(idle&&now-idleSince>=1800000&&prior.at-idleSince<1800000)events.push('idle');
    if(suppressed||muted())return null;
    const alerts = extra.alerts ?? (extra.alert ? [extra.alert] : []);
    const eligible = alerts.filter(item => prefs.types[item.event] &&
      (item.event !== 'done' || item.duration >= prefs.minSeconds) &&
      now - (cool.get(JSON.stringify([item.key,item.status ?? item.event])) ?? -Infinity) >= prefs.cooldown * 1000);
    if (eligible.length) {
      for (const item of eligible) {
        cool.set(JSON.stringify([item.key,item.status ?? item.event]), now);
        if (cool.size > 384) cool.delete(cool.keys().next().value);
      }
      const urgent = eligible[0], summary = eligible.length > 1;
      const category = {wait:studioText('等待处理','Needs attention'),fail:studioText('失败','Failed'),done:studioText('已完成','Completed')};
      const text = summary ? eligible.length + studioText(' 条提醒 · ',' alerts · ') + category[urgent.event] : line(urgent.event,urgent.duration);
      return {id:++sequence,text,until:now+5800,tone:prefs.tones[urgent.event],sound:prefs.sounds[urgent.event],event:urgent.event,
        target:summary ? 'inbox' : urgent.key, record:summary ? null : urgent.id};
    }
    if(!continuous)return null;
    const event=events.find(k=>prefs.types[k]&&now-(cool.get(k)??-Infinity)>=prefs.cooldown*1000 &&
      now-(cool.get(JSON.stringify([owner,k]))??-Infinity)>=prefs.cooldown*1000);
    if(!event)return null;
    cool.set(event,now);
    const text=event==='context'&&extra.contextLimit&&extra.contextLimit!==80 ?
      studioText('上下文已达 ','Context reached ')+extra.contextLimit+'%' : line(event,time??extra.duration);
    return text?{id:++sequence,text,until:now+5800,sound:prefs.sounds[event]??prefs.sound,target:owner,event}:null;
  }
  function settings(parent,make,clear){
    try{restore(JSON.parse(localStorage.getItem(storage)));}catch{}
    const box=make('details');
    box.append(make('summary',studioText('消息气泡与性格', 'Messages')));
    parent.append(box);
    const save=()=>{
      clear();
      try{localStorage.setItem(storage,JSON.stringify(prefs));}catch{}
    };
    function select(label,options,value,change){
      const row=make('label',label+'　'),input=make('select');
      row.style.cssText='display:block;margin:6px 0';
      input.style.cssText='max-width:65%;background:var(--enhance-bg);color:inherit';
      for(const [k,v] of Object.entries(options))input.add(new Option(v,k));
      input.value=String(value);
      input.onchange=()=>{change(input.value);save();};
      row.append(input);box.append(row);return input;
    }
    function toggle(label,obj,key){
      const row=make('label'),check=make('input');
      check.type='checkbox';check.checked=obj[key];
      check.onchange=()=>{obj[key]=check.checked;save();};
      row.style.cssText='display:inline-flex;align-items:center;gap:4px;margin:4px;';
      row.append(check,label);box.append(row);
    }
    select(studioText('性格', 'Personality'),personalities,prefs.voice,v=>{prefs.voice=+v;refresh();});
    select(studioText('同类冷却', 'Cooldown'),Object.fromEntries(allowed.map(v=>[v,v?v+' 秒':studioText('无冷却', 'None')])),prefs.cooldown,v=>prefs.cooldown=+v);
    toggle(studioText('免打扰', 'Do not disturb'),prefs,'quiet');select(studioText('完成提醒最短秒数','Minimum duration (s)'),allowed.map(String).reduce((map,v)=>({...map,[v]:v}),{}),prefs.minSeconds,v=>prefs.minSeconds=+v);
    for(const kind of ['wait','fail','done']){
      toggle(library[kind][0]+studioText('提示音',' sound'),prefs.sounds,kind);
      select(library[kind][0],[studioText('清脆','Chime'),studioText('低音','Low'),studioText('高音','High')],prefs.tones[kind],v=>prefs.tones[kind]=+v);
    }
    const mute=make('button','','entry');
    mute.type='button';
    const refreshMute=()=>mute.textContent=prefs.muteUntil>Date.now()?studioText('取消静音','Unmute'):studioText('静音 30 分钟','Mute 30 min');
    mute.onclick=()=>{prefs.muteUntil=prefs.muteUntil>Date.now()?0:Date.now()+1800000;save();refreshMute();};
    refreshMute();box.append(mute);
    box.append(make('p',studioText('按事件提醒 · 闲聊默认关闭', 'Event notifications'),'footnote'));
    for(const [k,v] of Object.entries(library))toggle(v[0],prefs.types,k);
    const event=select(studioText('编辑文案', 'Edit'),Object.fromEntries(Object.entries(library).map(([k,v])=>[k,v[0]])),'done',refresh);
    const input=make('textarea');input.maxLength=90;input.rows=2;
    input.style.cssText='width:100%;box-sizing:border-box;background:transparent;color:inherit;border:1px solid var(--enhance-edge);border-radius:8px;padding:6px';
    input.setAttribute('aria-label',studioText('本地气泡文案', 'Custom message'));
    const reset=make('button',studioText('还原这条文案', 'Reset message'),'entry');reset.type='button';
    const key=()=>prefs.voice+'-'+event.value;
    function refresh(){
      input.disabled=reset.disabled=prefs.voice===5;
      input.placeholder=library[event.value][prefs.voice+2]||studioText('仅动画，不显示气泡', 'Animation only');
      input.value=prefs.lines[key()]||'';
    }
    input.oninput=()=>{prefs.lines[key()]=input.value;save();};
    reset.onclick=()=>{delete prefs.lines[key()];refresh();save();};
    box.append(input,reset,make('p','支持 {耗时}。文案仅在本机使用，修改立即保存。','footnote'));
    refresh();
  }
  return {sample,settings,muted,line,restore,get minSeconds(){return prefs.minSeconds;},reset(){previous=undefined;}};
}
