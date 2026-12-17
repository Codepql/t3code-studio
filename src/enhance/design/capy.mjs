import { capyLook, tintCapy } from './capy-look.mjs';
import { createCapyMessages } from './capy-messages.mjs';
import { createCapyMonitor } from './capy-monitor.mjs';
export const capySheet=new URL('./capy.png',import.meta.url).href;
// Serialized into the renderer. Only validated display metrics, preferences and a pose index cross the bridge.
export function createCapy({sheet,make,container,desktop,connect,dashboard,still,saved}) {
  const key='t3code-enhance:capy-v1';
  const sizes=[64,96,128,192,256];
  const links={follow:'跟随主题',fixed:'固定装扮',color:'只跟随颜色',off:'关闭联动'};
  const prefs={enabled:false,link:'follow',outfit:0,eggs:true,name:'卡皮 Capy',size:128,top:true,motion:true,bubble:true,
    pass:false,wheel:false,fullscreen:true,inspect:true,full:false,context:true,five:true,week:true,model:true,project:false,tokens:true,cache:true,today:false,recent:false,until:0,x:null,y:null};
  try {
    const stored=JSON.parse(localStorage.getItem(key));
    if(stored)for(const k of Object.keys(prefs)){
      if(typeof prefs[k]==='boolean'&&typeof stored[k]==='boolean')prefs[k]=stored[k];
      if(['x','y','until'].includes(k)&&Number.isFinite(stored[k]))prefs[k]=stored[k];
    }
    if(typeof stored?.link==='string'&&Object.hasOwn(links,stored.link))prefs.link=stored.link;
    if([0,1,2].includes(stored?.outfit))prefs.outfit=stored.outfit;
    if(sizes.includes(stored?.size))prefs.size=stored.size;
    if(typeof stored?.name==='string')prefs.name=stored.name.slice(0,18);
  }catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}};
  const menu=make('div'), summary=make('strong'),head=make('div','','pet-head');
  menu.style.cssText='font-size:12px;padding:4px';
  head.append(summary);menu.append(head);container.append(menu);
  const row=make('div','','choices');
  const name=make('input');name.value=prefs.name;name.maxLength=18;name.setAttribute('aria-label','宠物名字');
  name.style.cssText='width:102px;background:transparent;color:inherit;border:1px solid currentColor;border-radius:6px';
  const size=make('select');size.setAttribute('aria-label','宠物大小');
  for(const n of sizes)size.add(new Option(n+' px',n));
  row.append(name,size);menu.append(row);
  const behavior=make('details'), switchesRow=make('div','','choices');
  behavior.append(make('summary','交互与显示'),switchesRow);
  const wardrobe=make('div','','choices');
  const link=make('select'), outfit=make('select');
  link.setAttribute('aria-label','装扮联动方式');
  outfit.setAttribute('aria-label','固定装扮');
  for(const [k,v] of Object.entries(links))link.add(new Option(v,k));
  const names=['原版 · 紫卫衣','樱花 · 春日来信','赛博 · 霓虹电流'];
  names.forEach((v,i)=>outfit.add(new Option(v,i)));
  link.value=prefs.link;
  const outfitHint=make('p','','footnote');
  const eggs=make('button','互动彩蛋','entry');
  eggs.type='button';
  wardrobe.append(link,outfit,eggs);
  menu.append(wardrobe,outfitHint,behavior);
  let look={outfit:0,tint:''},lastLook='',lastLink='',url,peek=0,coffee=0,nextCoffee=0;
  function scheduleCoffee(now){nextCoffee=now+25000+Math.random()*55000;}
  let probe,rows=96;
  function releaseSheet(){
    if(probe){probe.onload=probe.onerror=null;probe.removeAttribute('src');probe=null;}
    if(url)URL.revokeObjectURL(url);
    url=null;pet.style.backgroundImage='';pet.textContent='';
    lastLook='';
  }
  function dress(){
    const applied=saved?.();
    look=capyLook(prefs,applied?.space,applied?.template);
    const next=look.outfit+'/'+look.tint;
    const local=prefs.enabled&&!native;
    if(lastLink===prefs.link&&lastLook===(local?next:'external/'+next)&&eggs.getAttribute('aria-pressed')===String(prefs.eggs))return;
    lastLink=prefs.link;
    outfit.value=String(look.outfit);
    outfit.disabled=prefs.link!=='fixed';
    eggs.setAttribute('aria-pressed',String(prefs.eggs));
    outfitHint.textContent=names[look.outfit]+(look.tint?' · '+look.tint:'')+(['follow','color'].includes(prefs.link)?' · 仅跟随已保存主题':' · '+links[prefs.link]);
    if(!local){releaseSheet();lastLook='external/'+next;return;}
    if(lastLook===next)return;
    if(probe&&prefs.motion&&!still()&&host.isConnected)pet.animate?.(
      [{opacity:.35,filter:'brightness(1.6)'},{opacity:1,filter:'none'}],{duration:260});
    releaseSheet();
    lastLook=next;
    if(look.tint&&sheet.startsWith('data:image/png;base64,')){
      const bytes=Uint8Array.from(atob(sheet.split(',')[1]),c=>c.charCodeAt(0));
      url=URL.createObjectURL(new Blob([tintCapy(bytes,look.tint)],{type:'image/png'}));
    }
    probe=new Image();
    probe.onerror=()=>{
      if(url){URL.revokeObjectURL(url);url=null;probe.src=sheet;return;}
      pet.textContent='☕ 卡皮';
      pet.style.backgroundImage='linear-gradient(135deg,#443969,#241e38)';
    };
    probe.onload=()=>{
      rows=Math.floor(probe.naturalHeight/80);
      if(rows<1||probe.naturalWidth!==768||probe.naturalHeight%80)return probe.onerror();
      pet.style.backgroundSize='800% '+(rows*100)+'%';
      pet.style.backgroundImage='url('+(url||sheet)+')';
      display();
    };
    probe.src=url||sheet;
  }
  link.onchange=()=>{prefs.link=link.value;save();dress();sync();};
  outfit.onchange=()=>{prefs.outfit=Number(outfit.value);save();dress();sync();};
  eggs.onclick=()=>{prefs.eggs=!prefs.eggs;peek=coffee=love=0;save();dress();};
  function awaken(){
    const now=Date.now();
    peek=now+800;coffee=0;scheduleCoffee(now);
  }
  const switches={enabled:'启用桌宠',inspect:'点击查看',top:'置顶',motion:'动画',bubble:'消息气泡',pass:'鼠标穿透',wheel:'滚轮缩放',fullscreen:'全屏隐藏'};
  const monitor=createCapyMonitor();
  let snapshot,staleTimer,pinned=false,contextMenu=false;
  const options=make('details');
  options.append(make('summary','仪表盘字段'));
  const fields=make('div','','choices');options.append(fields);menu.append(options);
  const metrics={full:'完整模式',context:'上下文',five:'5 小时',week:'每周',model:'模型',project:'项目名称',tokens:'本轮 Token',cache:'缓存命中率',today:'今日 Token',recent:'最近任务'};
  const buttons={};
  for(const [k,label] of Object.entries(metrics))buttons[k]=add(fields,label,k);
  let native=false,hidden=false,disposed=false,timeout,click,animation,drag,pose=0,lastPhase,started=Date.now(),celebrate=0,love=0;
  const host=make('div');host.style.cssText='position:fixed;z-index:2147483646;touch-action:none';
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
    button{cursor:pointer;font:13px system-ui;color:#fff5f0;background:#29233e;border:none;padding:7px;border-radius:8px}
    button:hover{background:#554579}
    .pet{display:block;padding:0;background-color:transparent!important;touch-action:none;image-rendering:pixelated}
    aside{position:absolute;box-sizing:border-box;width:min(320px,96vw);max-height:92vh;overflow:auto;padding:16px;background:linear-gradient(140deg,#29223af7,#101122fa);backdrop-filter:blur(18px);
      color:#f8f3ff;font:13px/1.7 system-ui;border:1px solid #927fe8;border-radius:15px;box-shadow:0 8px 24px #17132f55}
    aside button{margin:2px}strong{display:block;overflow-wrap:anywhere}
    aside strong{font-size:16px;color:#ffe2b9}
    aside>span{color:#c5bbff}
    section{margin:10px 0}
    .metric:not([hidden]){display:grid;grid-template-columns:auto 1fr;gap:3px;padding:5px 0}
    .metric b{justify-self:end;text-align:right;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
    .metric meter{grid-column:1 / -1;width:100%;height:10px}
    meter::-webkit-meter-bar{background:#494261;border:0}
    meter::-webkit-meter-optimum-value{background:linear-gradient(90deg,#987dfa,#58e1d1)}
    .warn{color:#ffbe72}.warn meter::-webkit-meter-optimum-value{background:#ffa443}
    .metric small{display:none;grid-column:1 / -1;color:#9ee6fc}
    .metric:is(:focus,:hover) small:not(:empty){display:block}
    .speech{position:absolute;box-sizing:border-box;width:max-content;max-width:min(256px,94vw);
      color:#fff4df;background:linear-gradient(125deg,#373053,#19162df7);border:1px solid #b8a5f9;
      padding:11px 16px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;border-radius:18px 18px 18px 5px;
      box-shadow:0 6px 22px #160f3644;text-align:left}
    .speech:hover{border-color:#ffcca3}
    aside footer{color:#b9afd2;font-size:11px}
    </style><button class="pet"></button><aside hidden role="dialog" aria-label="卡皮仪表盘"><strong></strong><span></span><footer></footer><div></div></aside>`;
  const pet=root.querySelector('.pet'),panel=root.querySelector('aside'),list=root.querySelector('div');
  const messages=createCapyMessages();
  const speech=make('button','','speech');
  speech.type='button';speech.hidden=true;
  speech.setAttribute('aria-label','点击返回 T3 Code');
  speech.setAttribute('aria-live','polite');
  root.append(speech);
  let message,expiry,chime;
  function clearMessage(){
    message=null;speech.hidden=true;clearTimeout(expiry);
    if(chime){void chime.close().catch(()=>{});chime=null;}
  }
  messages.settings(menu,make,clearMessage);
  const quiet=()=>messages.muted()||!prefs.bubble||!prefs.enabled||hidden||prefs.until>Date.now()||
    (prefs.fullscreen&&!!document.fullscreenElement);
  function placeSpeech(){
    if(speech.hidden)return;
    const x=(prefs.size-speech.offsetWidth)/2;
    speech.style.left=Math.max(-host.offsetLeft,Math.min(x,innerWidth-host.offsetLeft-speech.offsetWidth))+'px';
    speech.style.top=(host.offsetTop>speech.offsetHeight+10?-speech.offsetHeight-6:host.offsetHeight+5)+'px';
  }
  function announce(next){
    clearMessage();
    message=next;
    expiry=setTimeout(clearMessage,Math.max(0,next.until-Date.now()));
    if(native||!host.isConnected||document.hidden)return;
    speech.textContent=next.text;
    speech.hidden=false;
    placeSpeech();
    if(next.sound&&window.AudioContext){
      try{
        chime=new AudioContext();
        const tone=chime.createOscillator(),gain=chime.createGain();
        gain.gain.setValueAtTime(.035,chime.currentTime);
        gain.gain.exponentialRampToValueAtTime(.0001,chime.currentTime+.22);
        tone.frequency.value=784;tone.connect(gain);gain.connect(chime.destination);
        tone.start();tone.stop(chime.currentTime+.24);
      }catch{}
    }
  }
  speech.onclick=()=>{clearMessage();command('return');};
  const render=monitor.mount(panel);
  function refresh(){
    render(snapshot);
    root.querySelector('footer').textContent=snapshot&&('five' in snapshot||'week' in snapshot)?'额度范围 · 当前供应商账户':'';
    if(!panel.hidden)move(prefs.x,prefs.y);
  }
  function closePanel(){
    panel.hidden=true;pet.setAttribute('aria-expanded','false');
  }
  pet.setAttribute('aria-expanded','false');

  function move(x,y){
    const w=prefs.size,h=w*80/96;
    host.style.left=Math.max(0,Math.min(innerWidth-w,x??innerWidth-w-24))+'px';
    host.style.top=Math.max(0,Math.min(innerHeight-h,y??innerHeight-h-32))+'px';
    placeSpeech();
    const pw=panel.offsetWidth,ph=panel.offsetHeight;
    const ox=host.offsetLeft,oy=host.offsetTop;
    const side=ox>=pw+6?-pw-6:innerWidth-ox-w>=pw+6?w+6:null;
    panel.style.left=(side??Math.max(-ox,Math.min(0,innerWidth-ox-pw)))+'px';
    panel.style.top=(side!==null?Math.max(-oy,Math.min(0,innerHeight-oy-ph)):
      oy>ph+4?-ph-4:Math.max(-oy,Math.min(h+4,innerHeight-oy-ph)))+'px';
  }
  function display(){
    clearTimeout(animation);
    animation=null;
    if(!host.isConnected||host.hidden||document.hidden)return;
    const now=Date.now(),intro=prefs.eggs&&prefs.motion&&!still()&&now<peek&&pose===0;
    const mode=drag?.moved?10:prefs.eggs&&now<love&&pose!==5&&pose!==6?9:intro?15:pet.matches(':hover')&&pose===0?8:pose;
    const tick=mode===15?100:mode===4?75:mode===1?100:mode===2?150:220;
    const frame=mode===15?Math.max(0,Math.floor((800-peek+now)/100)):!prefs.motion||still()?3:Math.floor((mode===2?1200-celebrate+now:now)/tick)%8;
    const index=mode+(prefs.size<128?16:0)+look.outfit*32;
    const row=index<rows?index:mode<rows?mode:0;
    pet.style.backgroundPosition=(frame*100/7)+'% '+(row*100/Math.max(1,rows-1))+'%';
    if(prefs.motion&&!still())animation=setTimeout(display,tick);
    else animation=null;
  }
  function sync(){
    dress();
    if(quiet()||prefs.pass){clearMessage();pet.title='';}
    listen(prefs.enabled&&!native);
    if(!prefs.enabled){
      messages.reset();clearMessage();clearTimeout(staleTimer);snapshot=null;pose=0;
    }
    if(!prefs.enabled||native){clearTimeout(click);click=drag=null;}
    for(const k in buttons)buttons[k].setAttribute('aria-pressed',String(prefs[k]));
    size.value=String(prefs.size);
    summary.textContent=prefs.name+(prefs.enabled?(native?' · 桌面模式':' · 应用内'):' · 未开启');
    buttons.enabled.textContent=prefs.enabled?'关闭桌宠':'开启桌宠';
    clearTimeout(timeout);
    const rest=prefs.until-Date.now();
    if(prefs.enabled&&rest>0)timeout=setTimeout(()=>{prefs.until=0;save();sync();},Math.min(rest+10,1800010));
    host.hidden=hidden||rest>0||(prefs.fullscreen&&!!document.fullscreenElement);
    host.style.pointerEvents=prefs.pass?'none':'auto';
    host.style.zIndex=prefs.top?'2147483646':'20';
    pet.style.width=prefs.size+'px';pet.style.height=prefs.size*80/96+'px';
    pet.setAttribute('aria-label',prefs.name);
    if(host.hidden||prefs.pass){clearTimeout(click);click=drag=null;}
    if(!prefs.enabled||!prefs.inspect||prefs.pass||host.hidden||native)closePanel();
    if(!disposed&&prefs.enabled&&!native){
      if(!host.isConnected)document.body.append(host);
      move(prefs.x,prefs.y);display();
    }else{host.remove();clearTimeout(animation);}
  }
  function command(action){
    if(disposed)return;
    if(action==='pin'){pinned=!pinned;return;}
    if(Object.hasOwn(metrics,action)){
      prefs[action]=!prefs[action];snapshot=null;refresh();save();sync();
      if(!panel.hidden&&!contextMenu)popup(false,true);
      return;
    }
    if(action==='dashboard'){dashboard(false);return;}
    if(action==='return'){window.focus();closePanel();return;}
    if(action==='inspectPanel'){popup(false);return;}
    if(action==='settings'){dashboard(true);buttons.enabled.focus({preventScroll:true});return;}
    if(action==='rest')prefs.until=Date.now()+1800000;
    else if(action==='hide')hidden=true;
    else if(action==='resume'){hidden=false;prefs.until=0;prefs.pass=false;}
    else if(action==='larger'||action==='smaller')prefs.size=sizes[Math.max(0,Math.min(4,sizes.indexOf(prefs.size)+(action==='larger'?1:-1)))];
    else if(action==='off'||action==='bar'||action==='round'||action==='enabled'){
      prefs.enabled=action==='enabled'&&!prefs.enabled;
      hidden=false;prefs.until=0;prefs.pass=false;
      if(prefs.enabled)awaken();
      if(desktop)connect(prefs.enabled||action==='bar'||action==='round',action);
    }else if(Object.hasOwn(switches,action))prefs[action]=!prefs[action];
    save();sync();
  }
  function add(parent,label,action){
    const b=make('button',label,'entry');b.type='button';b.onclick=()=>{closePanel();command(action);};parent.append(b);return b;
  }
  for(const [k,label] of Object.entries(switches))buttons[k]=add(switchesRow,label,k);
  head.append(buttons.enabled);
  row.append(buttons.inspect);
  add(switchesRow,'休息 30 分钟','rest');add(row,'恢复显示与交互','resume');
  name.onchange=()=>{prefs.name=name.value.trim()||'卡皮 Capy';name.value=prefs.name;save();sync();};
  size.onchange=()=>{prefs.size=Number(size.value);save();sync();};
  function popup(context,force=false){
    clearMessage();
    contextMenu=context;
    if(!context&&!prefs.inspect)return;
    if(!force&&!context&&!panel.hidden){closePanel();return;}
    list.replaceChildren();
    add(list,'返回 T3','return');
    if(!context){
      const toggle=add(list,prefs.full?'极简':'完整','full');
      toggle.onclick=()=>{command('full');list.children[1]?.focus();};
      const pin=add(list,pinned?'取消固定':'固定','pin');
      pin.onclick=()=>{command('pin');pin.textContent=pinned?'取消固定':'固定';};
      if(prefs.full){add(list,'驾驶舱','dashboard');add(list,'设置','settings');}
      const close=add(list,'关闭','close');
      close.onclick=()=>{closePanel();pet.focus();};
    }else add(list,'驾驶舱','dashboard');
    if(context){
      for(const [k,label] of Object.entries(switches))if(k!=='enabled')add(list,label,k);
      for(const [k,label] of Object.entries({larger:'放大',smaller:'缩小',settings:'装扮与设置',rest:'休息 30 分钟',hide:'隐藏',off:'关闭'}))add(list,label,k);
    }
    panel.hidden=false;pet.setAttribute('aria-expanded','true');refresh();
  }
  pet.oncontextmenu=e=>{e.preventDefault();popup(true);};
  pet.onpointerdown=e=>{
    if(e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,left:host.offsetLeft,top:host.offsetTop};
    pet.setPointerCapture(e.pointerId);
  };
  pet.onpointermove=e=>{
    if(!drag)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if(Math.hypot(x,y)>5)drag.moved=true;
    if(drag.moved){closePanel();move(drag.left+x,drag.top+y);}
  };
  pet.onpointercancel=()=>drag=null;
  pet.onpointerup=()=>{
    if(!drag)return;
    const moved=drag.moved;drag=null;
    if(moved){
      clearTimeout(click);click=null;
      prefs.x=host.offsetLeft<20?0:innerWidth-host.offsetLeft-prefs.size<20?innerWidth-prefs.size:host.offsetLeft;
      prefs.y=host.offsetTop;save();sync();return;
    }
    if(click){clearTimeout(click);click=null;command('return');return;}
    love=Date.now()+750;
    click=setTimeout(()=>{click=null;popup(false);},300);
  };
  pet.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();popup(false);if(!panel.hidden)list.firstChild.focus();}};
  pet.onwheel=e=>{if(prefs.wheel){e.preventDefault();command(e.deltaY<0?'larger':'smaller');}};
  function sample(run,count,data,extra){
    const now=Date.now(),phase=run?.phase||'idle';
    if(phase!==lastPhase){
      started=now;celebrate=phase==='completed'&&lastPhase?now+1200:0;lastPhase=phase;
    }
    if(!prefs.enabled)return;
    dress();
    const next=messages.sample(run,count,data,extra,quiet()||prefs.pass||!panel.hidden||(!native&&document.hidden),now);
    if(next)announce(next);
    snapshot=monitor.snapshot(prefs,run,count,data,extra,now);
    refresh();
    clearTimeout(staleTimer);
    staleTimer=setTimeout(()=>{
      messages.reset();clearMessage();snapshot=null;pose=14;display();pet.title='';root.querySelector('span').textContent='等待同步';refresh();
    },9000);
    const active=['active','thinking','output','agents','command'].includes(phase);
    pose=phase==='failed'?6:['approval','input'].includes(phase)?5:celebrate>now?2:
      active?(count>1||phase==='agents'?4:phase==='thinking'?3:1):
      data?.quota?.some(q=>q.remaining<=.1)?12:data?.contextRate>=.8?13:
      now-started>180000?7:0;
    if(pose!==0||phase!=='idle'){coffee=0;scheduleCoffee(now);}
    else if(prefs.eggs&&prefs.motion&&!still()){
      if(now>=nextCoffee){coffee=now+3200;scheduleCoffee(now);}
      if(now<coffee)pose=11;
    }
    if(!animation&&!native&&!document.hidden&&!host.hidden)display();
    const duration=Number.isFinite(run?.elapsed)?Math.floor(run.elapsed/60)+':'+String(run.elapsed%60).padStart(2,'0'):'—';
    const label=(run?.label||'待机')+' · '+duration+' · '+(count??'—')+' 个活动会话';
    root.querySelector('strong').textContent=prefs.name;
    root.querySelector('span').textContent=label;
    pet.title=quiet()?'':label;
  }
  const resize=()=>move(prefs.x,prefs.y);
  const escape=e=>{if(e.key==='Escape'&&!panel.hidden){closePanel();if(root.activeElement)pet.focus();}};
  const blur=()=>{if(contextMenu||!pinned)closePanel();};
  const outside=e=>{if((contextMenu||!pinned)&&!e.composedPath().includes(host))closePanel();};
  let listeners;
  function listen(active){
    if(!active){listeners?.abort();listeners=null;return;}
    if(listeners)return;
    listeners=new AbortController();
    const opts={signal:listeners.signal};
    window.addEventListener('blur',blur,opts);
    document.addEventListener('keydown',escape,opts);
    window.addEventListener('resize',resize,opts);
    document.addEventListener('fullscreenchange',sync,opts);
    document.addEventListener('visibilitychange',display,opts);
    document.addEventListener('pointerdown',outside,{...opts,capture:true});
  }
  return {
    start(){awaken();sync();if(prefs.enabled&&desktop)connect(true,'enabled');},
    get wantsTokens(){return prefs.enabled&&prefs.full&&prefs.tokens;},
    get wantsToday(){return prefs.enabled&&prefs.full&&prefs.today;},
    get quiet(){return prefs.enabled&&(messages.muted()||hidden||prefs.until>Date.now()||(message?.sound&&message.event==='done'));},
    get enabled(){return prefs.enabled;},
    native(value){if(native!==value){clearMessage();messages.reset();}native=value;sync();},
    command,sample,
    packet(){
      if(!prefs.enabled)return '';
      return encodeURIComponent(JSON.stringify({...look,eggs:prefs.eggs,message:quiet()?null:message,snapshot,pose,size:prefs.size,name:prefs.name,pass:prefs.pass,top:prefs.top,
        motion:prefs.motion&&!still(),bubble:!quiet(),inspect:prefs.inspect,wheel:prefs.wheel,
        hidden:hidden||prefs.until>Date.now(),fullscreen:prefs.fullscreen}));
    },
    dispose(){
      listen(false);releaseSheet();
      clearMessage();disposed=true;clearTimeout(staleTimer);clearTimeout(timeout);clearTimeout(click);clearTimeout(animation);host.remove();menu.remove();

    },
  };
}
