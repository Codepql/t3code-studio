import { studioText } from '../overlay.mjs';
import { capyLook, tintCapy } from './capy-look.mjs';
import { createCapyMessages } from './capy-messages.mjs';
import { createCapyMonitor } from './capy-monitor.mjs';
export const capySheet=new URL('./capy.png',import.meta.url).href;
// Serialized into the renderer. Only validated display metrics, preferences and a pose index cross the bridge.
export function createCapy({sheet,make,container,desktop,connect,dashboard,still,saved,openTarget,shortcut}) {
  const key='t3code-enhance:capy-v1';
  const sizes=[64,96,128,192,256];
  const links={follow:studioText('跟随主题', 'Theme'),fixed:studioText('固定装扮', 'Fixed'),color:studioText('只跟随颜色', 'Color only'),off:studioText('关闭联动', 'Off')};
  const prefs={enabled:false,link:'follow',outfit:0,eggs:true,name:'卡皮 Capy',size:128,opacity:100,fade:false,walk:false,nap:true,top:true,motion:true,bubble:true,
    pass:false,wheel:false,fullscreen:true,inspect:true,full:false,context:true,five:true,week:true,model:true,project:false,tokens:true,cache:true,today:false,recent:false,until:0,x:null,y:null};
  try {
    const stored=JSON.parse(localStorage.getItem(key));
    if(stored)for(const k of Object.keys(prefs)){
      if(typeof prefs[k]==='boolean'&&typeof stored[k]==='boolean')prefs[k]=stored[k];
      if(['x','y','until'].includes(k)&&Number.isFinite(stored[k]))prefs[k]=stored[k];
    }
    if(typeof stored?.link==='string'&&Object.hasOwn(links,stored.link))prefs.link=stored.link;
    if([0,1,2].includes(stored?.outfit))prefs.outfit=stored.outfit;
    if(Number.isFinite(stored?.opacity)) prefs.opacity=Math.max(15,Math.min(100,stored.opacity));
    if(sizes.includes(stored?.size))prefs.size=stored.size;
    if(typeof stored?.name==='string')prefs.name=stored.name.slice(0,18);
  }catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}};
  const menu=make('div'), summary=make('strong'),head=make('div','','pet-head');
  menu.style.cssText='font-size:12px;padding:4px';
  summary.setAttribute('role','status');
  head.append(summary);menu.append(head);container.append(menu);
  const row=make('div','','choices');
  const name=make('input');name.value=prefs.name;name.maxLength=18;name.setAttribute('aria-label',studioText('宠物名字', 'Name'));
  name.style.cssText='width:102px;background:transparent;color:inherit;border:1px solid currentColor;border-radius:6px';
  const size=make('select');size.setAttribute('aria-label',studioText('宠物大小', 'Size'));
  for(const n of sizes)size.add(new Option(n+' px',n));
  row.append(name,size);menu.append(row);
  const behavior=make('details'), switchesRow=make('div','','choices');
  behavior.append(make('summary',studioText('交互与显示', 'Interaction')),switchesRow);
  const wardrobe=make('div','','choices');
  const link=make('select'), outfit=make('select');
  link.setAttribute('aria-label',studioText('装扮联动方式', 'Outfit sync'));
  outfit.setAttribute('aria-label',studioText('固定装扮', 'Fixed'));
  for(const [k,v] of Object.entries(links))link.add(new Option(v,k));
  const names=[studioText('原版 · 紫卫衣', 'Purple hoodie'),studioText('樱花 · 春日来信', 'Spring'),studioText('赛博 · 霓虹电流', 'Neon')];
  names.forEach((v,i)=>outfit.add(new Option(v,i)));
  link.value=prefs.link;
  const outfitHint=make('p','','footnote');
  const eggs=make('button',studioText('互动彩蛋', 'Surprises'),'entry');
  eggs.type='button';
  wardrobe.append(link,outfit,eggs);
  menu.append(wardrobe,outfitHint,behavior);
  let look={outfit:0,tint:''},lastLook='',lastLink='',url,peek=0,coffee=0,nextCoffee=0;
  function scheduleCoffee(now){nextCoffee=now+25000+Math.random()*55000;}
  const assetKey='t3code-enhance:pet-image';
  const validImage=value=>typeof value==='string' && value.length<1500000 && /^data:image\/(png|gif|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value);
  let custom='', single=false, previewObserver;
  try {
    const value=localStorage.getItem(assetKey);
    if(validImage(value))custom=value;
  } catch {}
  const file=make('input'), preview=make('img'), status=make('p','','footnote');
  file.type='file';file.accept='image/png,image/webp,image/gif';
  file.setAttribute('aria-label',studioText('自定义桌宠','Custom pet'));
  file.style.maxWidth='100%';
  preview.width=96;preview.height=80;preview.alt='';
  preview.style.objectFit='contain';
  preview.hidden=!custom;
  if(custom){
    const observePreview=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)&&custom){preview.src=custom;observePreview.disconnect();}
    });
    observePreview.observe(preview);
    previewObserver=observePreview;
  }
  const resetImage=make('button',studioText('恢复卡皮','Use Capy'),'entry');
  resetImage.type='button';
  menu.append(make('p',studioText('自定义桌宠 · 单图或 8 列图集','Custom pet · Image or 8-column sprite sheet')),file,preview,resetImage,status);
  // Only decoded pixels cross the authenticated local bridge. Single images
  // use one repeated row, so the native cropper needs no new image format.
  async function desktopSheet(source) {
    const image = new Image();
    image.src = source;
    await image.decode();
    const w = image.naturalWidth, h = image.naturalHeight;
    if (!w || !h || w > 2048 || h > 7680 || w*h > 6000000) throw Error();
    const atlas = w === 768 && h % 80 === 0;
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = atlas ? h : 80;
    const ctx = canvas.getContext('2d');
    if (atlas) ctx.drawImage(image,0,0);
    else {
      const scale = Math.min(96/w,80/h);
      for (let x=0;x<8;x++) ctx.drawImage(image,x*96+(96-w*scale)/2,(80-h*scale)/2,w*scale,h*scale);
    }
    try {
      const png = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
      if (!png || png.size > 1450000) throw Error();
      return png;
    } finally { canvas.width = canvas.height = 0; }
  }
  function changeImage(value) {
    if(disposed)return;
    if(value)localStorage.setItem(assetKey,value);
    else localStorage.removeItem(assetKey);
    custom=value;
    single=false;
    preview.hidden=!value;
    if(value)preview.src=value;else preview.removeAttribute('src');
    releaseSheet();
    if(desktop&&prefs.enabled)connect(true);
    sync();
  }
  resetImage.onclick=()=>{changeImage('');status.textContent='';};
  file.onchange=async()=>{
    const input=file.files?.[0];
    file.value='';
    if(!input)return;
    try {
      if(input.size>1024*1024)throw Error();
      const value=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);reader.onerror=reject;
        reader.readAsDataURL(input);
      });
      if(!validImage(value))throw Error();
      const image=new Image();
      image.src=value;await image.decode();
      if(image.naturalWidth>2048||image.naturalHeight>7680||image.naturalHeight*image.naturalWidth>6000000)throw Error();
      changeImage(value);
      status.textContent=studioText('已应用','Applied');
    }catch{
      changeImage('');
      status.textContent=studioText('图片无效或超过 1 MB，已恢复卡皮。','Invalid image or over 1 MB. Capy restored.');
    }
  };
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
    outfitHint.textContent=names[look.outfit]+(look.tint?' · '+look.tint:'')+(['follow','color'].includes(prefs.link)?studioText(' · 仅跟随已保存主题', ' · Saved themes only'):' · '+links[prefs.link]);
    if(!local){releaseSheet();lastLook='external/'+next;return;}
    if(lastLook===next)return;
    if(probe&&prefs.motion&&!still()&&host.isConnected)pet.animate?.(
      [{opacity:.35,filter:'brightness(1.6)'},{opacity:1,filter:'none'}],{duration:260});
    releaseSheet();
    lastLook=next;
    if(!custom&&look.tint&&sheet.startsWith('data:image/png;base64,')){
      const bytes=Uint8Array.from(atob(sheet.split(',')[1]),c=>c.charCodeAt(0));
      url=URL.createObjectURL(new Blob([tintCapy(bytes,look.tint)],{type:'image/png'}));
    }
    probe=new Image();
    probe.onerror=()=>{
      if(custom){changeImage('');return;}
      if(url){URL.revokeObjectURL(url);url=null;probe.src=sheet;return;}
      pet.textContent='☕ 卡皮';
      pet.style.backgroundImage='linear-gradient(135deg,#443969,#241e38)';
    };
    probe.onload=()=>{
      single=!!custom&&(probe.naturalWidth!==768||probe.naturalHeight%80!==0);
      if(single){
        pet.style.backgroundSize='contain';
        pet.style.backgroundRepeat='no-repeat';
        pet.style.backgroundImage='url('+custom+')';
        display();return;
      }
      rows=Math.floor(probe.naturalHeight/80);
      if(rows<1||probe.naturalWidth!==768||probe.naturalHeight%80)return probe.onerror();
      pet.style.backgroundSize='800% '+(rows*100)+'%';
      pet.style.backgroundImage='url('+(custom||url||sheet)+')';
      display();
    };
    probe.src=custom||url||sheet;
  }
  link.onchange=()=>{prefs.link=link.value;save();dress();sync();};
  outfit.onchange=()=>{prefs.outfit=Number(outfit.value);save();dress();sync();};
  eggs.onclick=()=>{prefs.eggs=!prefs.eggs;peek=coffee=love=0;save();dress();};
  function awaken(){
    const now=Date.now();
    peek=now+800;coffee=0;scheduleCoffee(now);
  }
  const switches={fade:studioText('悬停淡化','Fade on hover'),walk:studioText('闲时散步','Idle stroll'),nap:studioText('闲时趴睡','Idle nap'),enabled:studioText('启用桌宠', 'Enable pet'),inspect:studioText('点击查看', 'Click for details'),top:studioText('置顶', 'On top'),motion:studioText('动画', 'Motion'),bubble:studioText('消息气泡', 'Bubbles'),pass:studioText('鼠标穿透', 'Click through'),wheel:studioText('滚轮缩放', 'Wheel zoom'),fullscreen:studioText('全屏隐藏', 'Hide in fullscreen')};
  const monitor=createCapyMonitor();
  let snapshot,staleTimer,pinned=false,contextMenu=false;
  const options=make('details');
  options.append(make('summary',studioText('仪表盘字段', 'Metrics')));
  const fields=make('div','','choices');options.append(fields);menu.append(options);
  const metrics={full:studioText('完整模式', 'Full mode'),context:studioText('上下文', 'Context'),five:studioText('5 小时', '5 hours'),week:studioText('每周', 'Weekly'),model:studioText('模型', 'Model'),project:studioText('项目名称', 'Project'),tokens:studioText('本轮 Token', 'Turn tokens'),cache:studioText('缓存命中率', 'Cache hit rate'),today:studioText('今日 Token', 'Today'),recent:studioText('最近任务', 'Latest')};
  const buttons={};
  for(const [k,label] of Object.entries(metrics))buttons[k]=add(fields,label,k);
  let native=false,hidden=false,disposed=false,timeout,click,animation,drag,pose=0,lastPhase,started=Date.now(),celebrate=0,love=0;
  const host=make('div');host.style.cssText='position:fixed;z-index:2147483647;touch-action:none';
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
    button{cursor:pointer;font:13px system-ui;color:#fff5f0;background:#29233e;border:none;padding:7px;border-radius:8px}
    button:hover{background:#554579}
    .pet{display:block;padding:0;background-color:transparent!important;touch-action:none;image-rendering:pixelated}
    .pet[data-fade]:hover:not(:focus-visible){opacity:.23!important}
    @media(prefers-reduced-motion:no-preference){
      .pet[data-walk]:not(:hover):not(:focus){animation:stroll 9s ease-in-out infinite}
      @keyframes stroll{0%,60%,100%{translate:0}80%{translate:var(--step) -2px}}
    }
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
  speech.setAttribute('aria-label',studioText('点击返回 T3 Code', 'Return to T3 Code'));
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
    if(message?.until>Date.now()&&['wait','fail'].includes(message.event)&&!['wait','fail'].includes(next.event))return;
    clearMessage();
    message=next;
    targets.set(next.id,{ target:next.target, until:next.until, record:next.record });
    if(targets.size>16)targets.delete(targets.keys().next().value);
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
        tone.frequency.value=[784,523,988][next.tone]??784;tone.connect(gain);gain.connect(chime.destination);
        tone.start();tone.stop(chime.currentTime+.24);
      }catch{}
    }
  }
  const targets=new Map();
  function focusSession(id) {
    if (disposed) return;
    const entry=targets.get(id);
    targets.delete(id);
    window.focus();
    if (!entry || entry.until <= Date.now()) openTarget(null);
    else if (entry.target) openTarget(entry.target,entry.record);
  }
  speech.onclick=()=>{focusSession(message?.id);clearMessage();};
  const render=monitor.mount(panel);
  function refresh(){
    render(snapshot);
    root.querySelector('footer').textContent=snapshot&&('five' in snapshot||'week' in snapshot)?studioText('额度范围 · 当前供应商账户', 'Current provider quota'):'';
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
    if(single){pet.style.backgroundPosition='center';return;}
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
  let failedDesktop=false;
  let placement=0;
  const alpha=make('input'), level=make('output'), opacityRow=make('label',studioText('桌宠不透明度 ','Pet opacity '));
  Object.assign(alpha,{type:'range',min:'15',max:'100',value:String(prefs.opacity)});
  alpha.oninput=()=>{prefs.opacity=Number(alpha.value);paintOpacity();};
  alpha.onchange=save;
  function paintOpacity(){
    level.textContent=prefs.opacity+'%';
    pet.style.opacity=String(prefs.opacity/100);
    pet.toggleAttribute('data-fade',prefs.fade);
  }
  opacityRow.append(alpha,level);
  add(opacityRow,studioText('恢复默认','Default'),'opaque');
  behavior.append(opacityRow);
  function sync(){
    paintOpacity();
    dress();
    if(quiet()||prefs.pass){clearMessage();pet.title='';}
    listen(prefs.enabled&&!native);
    if(!prefs.enabled){
      messages.reset();clearMessage();clearTimeout(staleTimer);snapshot=null;pose=0;
    }
    if(!prefs.enabled||native){clearTimeout(click);click=drag=null;}
    for(const k in buttons)buttons[k].setAttribute('aria-pressed',String(prefs[k]));
    size.value=String(prefs.size);
    const state = !prefs.enabled ? studioText('未开启','Off') :
      hidden ? studioText('已隐藏','Hidden') : prefs.until>Date.now() ? studioText('休息中','Resting') :
      prefs.fullscreen && document.fullscreenElement ? studioText('全屏隐藏','Hidden in fullscreen') :
      native ? studioText('已开启 · 桌面模式','On · Desktop') :
      desktop && failedDesktop ? studioText('已回退 · 应用内','Fallback · In app') : studioText('已开启 · 应用内','On · In app');
    const label = prefs.name+' · '+state;
    if (summary.textContent !== label) summary.textContent=label;
    buttons.enabled.textContent=prefs.enabled?studioText('关闭桌宠', 'Disable'):studioText('开启桌宠', 'Enable');
    clearTimeout(timeout);
    const rest=prefs.until-Date.now();
    if(prefs.enabled&&rest>0)timeout=setTimeout(()=>{prefs.until=0;save();sync();},Math.min(rest+10,1800010));
    host.hidden=hidden||rest>0||(prefs.fullscreen&&!!document.fullscreenElement);
    host.style.pointerEvents=prefs.pass?'none':'auto';
    host.style.zIndex=prefs.top?'2147483647':'20';
    pet.style.width=prefs.size+'px';pet.style.height=prefs.size*80/96+'px';
    pet.setAttribute('aria-label',prefs.name);
    if(host.hidden||prefs.pass){clearTimeout(click);click=drag=null;}
    if(!prefs.enabled||!prefs.inspect||prefs.pass||host.hidden||native)closePanel();
    if(!disposed&&prefs.enabled&&!native){
      if(!host.isConnected){
        document.body.append(host);
        if (prefs.motion && !still()) host.animate?.([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:250});
      }
      move(prefs.x,prefs.y);display();
    }else{host.remove();clearTimeout(animation);}
  }
  function command(action){
    if(action.startsWith('focus-')){focusSession(Number(action.slice(6)));return;}
    if(disposed)return;
    if(action==='opaque'){prefs.opacity=100;alpha.value='100';}
    if(action==='resume'||action==='resetPosition'){
      if(action==='resetPosition')prefs.x=prefs.y=null;
      placement = action==='resetPosition' ? -Date.now() : Date.now();
      hidden=false;prefs.until=0;prefs.pass=false;prefs.fullscreen=false;
      prefs.top=true;
      if (!prefs.enabled) {prefs.enabled=true;awaken();if(desktop)connect(true);}
      status.textContent=studioText('已找回，已启用置顶并解除穿透与全屏隐藏。','Located. On top, click-through and fullscreen hiding disabled.');
    }
    if(action==='pin'){pinned=!pinned;return;}
    if(Object.hasOwn(metrics,action)){
      prefs[action]=!prefs[action];snapshot=null;refresh();save();sync();
      if(!panel.hidden&&!contextMenu)popup(false,true);
      return;
    }
    if (['sessions','tasks','next'].includes(action)) { shortcut(action); return; }
    if (action === 'outfit') {
      if (custom) { dashboard(true); status.textContent=studioText('请先恢复卡皮，再切换内置装扮。','Restore Capy before cycling outfits.'); return; }
      prefs.link = link.value = 'fixed';
      prefs.outfit = (look.outfit + 1) % names.length;
      save(); sync(); return;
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
      failedDesktop=false;
      if(prefs.enabled){
        awaken();
        status.textContent=studioText('桌宠已开启，拖动即可调整位置。','Pet enabled. Drag to reposition.');
      } else status.textContent='';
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
  add(switchesRow,studioText('休息 30 分钟', 'Rest 30 min'),'rest');add(row,studioText('找回桌宠','Find pet'),'resume');
  add(row,studioText('重置位置','Reset position'),'resetPosition');
  name.onchange=()=>{prefs.name=name.value.trim()||'卡皮 Capy';name.value=prefs.name;save();sync();};
  size.onchange=()=>{prefs.size=Number(size.value);save();sync();};
  function popup(context,force=false){
    clearMessage();
    contextMenu=context;
    if(!context&&!prefs.inspect)return;
    if(!force&&!context&&!panel.hidden){closePanel();return;}
    list.replaceChildren();
    add(list,studioText('返回 T3', 'Back to T3'),'return');
    if(!context){
      const toggle=add(list,prefs.full?studioText('极简', 'Mini'):studioText('完整', 'Full'),'full');
      toggle.onclick=()=>{command('full');list.children[1]?.focus();};
      const pin=add(list,pinned?studioText('取消固定', 'Unpin'):studioText('固定', 'Pin'),'pin');
      pin.onclick=()=>{command('pin');pin.textContent=pinned?studioText('取消固定', 'Unpin'):studioText('固定', 'Pin');};
      if(prefs.full){add(list,studioText('驾驶舱', 'Dashboard'),'dashboard');add(list,studioText('设置', 'Settings'),'settings');}
      const close=add(list,studioText('关闭', 'Close'),'close');
      close.onclick=()=>{closePanel();pet.focus();};
    }else add(list,studioText('驾驶舱', 'Dashboard'),'dashboard');
    if(context){
      add(list,studioText('切换会话','Sessions'),'sessions');
      add(list,studioText('下一个待处理','Next pending'),'next');
      add(list,studioText('查看任务','Tasks'),'tasks');
      add(list,studioText('切换装扮','Cycle outfit'),'outfit');
      for(const [k,label] of Object.entries(switches))if(k!=='enabled')add(list,label,k);
      for(const [k,label] of Object.entries({larger:studioText('放大', 'Larger'),smaller:studioText('缩小', 'Smaller'),settings:studioText('装扮与设置', 'Outfit and settings'),rest:studioText('休息 30 分钟', 'Rest 30 min'),hide:studioText('隐藏', 'Hide'),off:studioText('关闭', 'Close')}))add(list,label,k);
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
      messages.reset();clearMessage();snapshot=null;pose=14;display();pet.title='';root.querySelector('span').textContent=studioText('等待同步', 'Syncing');refresh();
    },9000);
    const active=['active','thinking','output','agents','command'].includes(phase);
    pose=message?.event==='wait'?5:message?.event==='fail'?6:phase==='failed'?6:['approval','input'].includes(phase)?5:celebrate>now?2:
      active?(count>1||phase==='agents'?4:phase==='thinking'?3:1):
      data?.quota?.some(q=>q.remaining<=.1)?12:data?.contextRate>=(extra.contextLimit??80)/100?13:
      prefs.nap&&prefs.motion&&!still()&&now-started>180000?7:0;
    pet.style.setProperty('--step',host.offsetLeft>40?'-32px':'32px');
    pet.toggleAttribute('data-walk',prefs.walk&&prefs.motion&&!still()&&phase==='idle'&&pose===0&&!drag&&panel.hidden);
    if(pose!==0||phase!=='idle'){coffee=0;scheduleCoffee(now);}
    else if(prefs.eggs&&prefs.motion&&!still()){
      if(now>=nextCoffee){coffee=now+3200;scheduleCoffee(now);}
      if(now<coffee)pose=11;
    }
    if(!animation&&!native&&!document.hidden&&!host.hidden)display();
    const duration=Number.isFinite(run?.elapsed)?Math.floor(run.elapsed/60)+':'+String(run.elapsed%60).padStart(2,'0'):'—';
    const label=(run?.label||studioText('待机', 'Idle'))+' · '+duration+' · '+(count??'—')+studioText(' 个活动会话', ' active sessions');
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
    get image(){return custom;},
    setImage(value){if(validImage(value))changeImage(value);else throw Error();},
    get custom(){return prefs.enabled ? custom : '';},
    desktopSheet,
    get wantsTokens(){return prefs.enabled&&prefs.full&&prefs.tokens;},
    get wantsToday(){return prefs.enabled&&prefs.full&&prefs.today;},
    get minSeconds(){return messages.minSeconds;},
    get quiet(){return prefs.enabled&&(messages.muted()||hidden||prefs.until>Date.now()||message?.sound);},
    get enabled(){return prefs.enabled;},
    native(value){failedDesktop=!value&&prefs.enabled;if(native!==value){clearMessage();messages.reset();}native=value;sync();},
    command,sample,
    packet(){
      if(!prefs.enabled)return '';
      return encodeURIComponent(JSON.stringify({...look,placement,opacity:prefs.opacity,fade:prefs.fade,walk:prefs.walk&&lastPhase==='idle',custom:Boolean(custom),eggs:prefs.eggs,message:quiet()||!message?null:{id:message.id,text:message.text,sound:message.sound,tone:message.tone,until:message.until},snapshot,pose,size:prefs.size,name:prefs.name,pass:prefs.pass,top:prefs.top,
        motion:prefs.motion&&!still(),bubble:!quiet(),inspect:prefs.inspect,wheel:prefs.wheel,
        hidden:hidden||prefs.until>Date.now(),fullscreen:prefs.fullscreen}));
    },
    dispose(){
      previewObserver?.disconnect();
      listen(false);releaseSheet();
      targets.clear();clearMessage();disposed=true;clearTimeout(staleTimer);clearTimeout(timeout);clearTimeout(click);clearTimeout(animation);host.remove();menu.remove();

    },
  };
}
