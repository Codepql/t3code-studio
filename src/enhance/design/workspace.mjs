import { createThemeSchedule } from './theme-schedule.mjs';
import { createWatermarkEditor } from './watermark-editor.mjs';
import { createCards, createBackground, workspaceHTML, workspaceCSS, keepsakeHTML, watermarkHTML } from '../renderer-parts.mjs';
import { studioText } from '../overlay.mjs';
import { createWorkspaceTools } from './workspace-tools.mjs';
import { createStudio } from './studio.mjs';

// Serialized into the desktop renderer. The host owns the editor and its project picker.
export function createWorkspace(appearance, artwork = []) {
  const studio=createStudio();
  const english = {
    sakura:['Spring','A letter from spring','Where will you start today?'],
    galaxy:['Galaxy','Beyond the stars','Every line opens up a new frontier.'],
    wealth:['Fortune','Make it pay','One less bug, one step closer.'],
    forest:['Forest','Take your time','Give your ideas room to grow.'],
    cyberpunk:['Cyberpunk','Neon city','Ready for your next command.'],
    'black-gold':['Black gold','Create something remarkable','The stage is yours.'],
    inspiration:['Inspiration','Start with an idea','Let your mind wander.'],
    capybara:['Capybara','Time for coffee','One thing at a time.'],
  };
  if(studioText(false,true))artwork=artwork.map(t=>{
    const [label,title,subtitle]=english[t.id]??[t.lettering,t.lettering,''];
    return {...t,label,title,subtitle,tag:t.lettering};
  });
  const defaults = {
    version: 1, template: 'orbit', enabled: false, keepBackground: true, motion: true,
    layers: { stars: true, planet: true }, cards: [], title: '', subtitle: '',
  };
  const read = () => schedule.effective(appearance.value.workspace ?? defaults);
  const host = document.createElement('section');
  host.id = 't3code-dream-space';
  host.setAttribute('aria-label', studioText('梦幻工作空间', 'Workspace'));
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = workspaceHTML;
  const select = selector => shadow.querySelector(selector);
  const style = document.createElement('style');
  style.textContent = workspaceCSS;
  // Keep one continuous canvas behind the shell even when switching threads
  // temporarily unmounts the composer. Only clear the host's layout surfaces.
  const backdrop = document.createElement('style');
  let lowPower=false;
  let current, props, decorated, lastValue, lastMinute;
  const tools=createWorkspaceTools();
  const icons=[
    'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
    'M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 6 6',
    'M4 7h16M8 4l-2 3v8a6 6 0 0 0 12 0V7l-2-3M3 12h3m12 0h3M12 11v9',
    'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
    'M4 5l7 7-7 7M12 19h8',
    'M5 3h10l4 4v14H5ZM9 11h6M9 15h6',
  ];
  const project=()=>typeof props?.projectName==='string'?props.projectName:'';
  const expand=config=>tools.variables(config,project());
  let lastProject, observedStack;
  // Measure the full illustration even while folded so expanding the editor
  // cannot cause a resize loop. Keep the native project picker and form usable.
  const fit = new ResizeObserver(() => {
    const overlay = observedStack?.closest('[data-chat-composer-overlay]');
    if (!overlay?.clientHeight || !host.isConnected) return;
    const poster = select('.poster');
    const available = overlay.clientHeight - observedStack.offsetHeight + poster.offsetHeight;
    const required = select('.spread').offsetHeight + select('.prompt').offsetHeight + 12;
    host.toggleAttribute('compact', available < required);
  });
  function releaseArt(target){
    if (target === host) {
      fit.disconnect();
      observedStack = null;
      host.removeAttribute('compact');
    }
    target.remove();
    for(const img of target.shadowRoot.querySelectorAll('img')){
      img.onerror=null;
      img.removeAttribute('src');
      img.hidden=true;
    }
  }
  function detach() {
    releaseArt(host);
    releaseKeepsake();
    style.remove();
    if (decorated) {
      decorated.removeAttribute('data-t3-dream');
      decorated.style.removeProperty('--t3-dream-ink');
      decorated.style.removeProperty('--t3-dream-radius');
      decorated = null;
    }
    lastValue = null;
  }
  const keepsake = document.createElement('aside');
  keepsake.id = 't3code-dream-keepsake';
  keepsake.setAttribute('aria-label', studioText('主题装饰小卡', 'Theme card'));
  const keepShadow = keepsake.attachShadow({ mode: 'open' });
  keepShadow.innerHTML = keepsakeHTML;
  const watermark = document.createElement('div');
  watermark.id = 't3code-dream-watermark';
  watermark.setAttribute('aria-hidden', 'true');
  const wmShadow = watermark.attachShadow({ mode: 'open' });
  wmShadow.innerHTML = watermarkHTML;
  const keepKey = 't3code-enhance:keepsake-folded';
  const wmKey = 't3code-enhance:watermark-alpha';
  const wmLevels = [30, 40, 50, 60, 0, 15];
  let keepFolded = false;
  let wmAlpha = 30;
  try { keepFolded = localStorage.getItem(keepKey) === '1'; } catch {}
  try {
    const raw = localStorage.getItem(wmKey);
    const saved = raw == null ? NaN : Number(raw);
    if (Number.isInteger(saved) && saved>=0 && saved<=100) wmAlpha = saved;
  } catch {}
  keepsake.toggleAttribute('folded', keepFolded);
  const layoutEditor=createWatermarkEditor(watermark,wmShadow.querySelector('img'),wmAlpha,value=>{
    wmAlpha=value;
    keepShadow.querySelector('.alpha').textContent=value===0?studioText('关','Off'):value+'%';
  });
  layoutEditor.paint();
  function toggleKeepsake() {
    keepFolded = !keepFolded;
    keepsake.toggleAttribute('folded', keepFolded);
    try { localStorage.setItem(keepKey, keepFolded ? '1' : '0'); } catch {}
  }
  keepShadow.querySelector('.alpha').onclick = event => {
    event.stopPropagation();
    wmAlpha = wmLevels[(wmLevels.indexOf(wmAlpha) + 1) % wmLevels.length];
    layoutEditor.quick(wmAlpha);
    try { localStorage.setItem(wmKey, String(wmAlpha)); } catch {}
  };
  keepShadow.querySelector('.card').onclick = toggleKeepsake;
  keepShadow.querySelector('.pill').onclick = toggleKeepsake;
  let keepAnchor = null;
  function releaseKeepsake() {
    keepsake.remove();
    watermark.remove();
    keepShadow.querySelector('img').removeAttribute('src');
    wmShadow.querySelector('img').removeAttribute('src');
    if (keepAnchor) { keepAnchor.removeAttribute('data-t3-dream-anchor'); keepAnchor = null; }
  }
  function paintKeepsake(config, stack) {
    const t = catalog.get(config.template);
    const hero = config.layers.planet && (config.hero || t?.hero);
    if (!hero) { releaseKeepsake(); return; }
    const base = config.color || t?.base || '#151933';
    const ink = studio.readable(base, config.ink || t?.ink || '#ffffff');
    const accent = studio.readable(base, config.accent || t?.accent || '#c2b4ff');
    const dark = studio.readable(base, '#ffffff') === '#ffffff';
    const isPortrait = config.template === 'sakura' && !config.hero;
    keepsake.setAttribute('skin', config.template);
    keepsake.toggleAttribute('dark', dark);
    keepsake.toggleAttribute('portrait', isPortrait);
    keepsake.style.setProperty('--paper', base);
    keepsake.style.setProperty('--ink', ink);
    keepsake.style.setProperty('--spot', accent);
    watermark.setAttribute('skin', config.template);
    watermark.toggleAttribute('dark', dark);
    watermark.toggleAttribute('portrait', isPortrait);

    const img = keepShadow.querySelector('img');
    if (img.getAttribute('src') !== hero) img.src = hero;
    const wmImg = wmShadow.querySelector('img');
    if (wmImg.getAttribute('src') !== hero) wmImg.src = hero;
    keepShadow.querySelector('.card span').textContent = t?.label || studioText('自定义', 'Custom');
    keepShadow.querySelector('.pill').textContent = config.template === 'sakura' ? '🌸' : '✦';
    const container = stack.closest('[data-slot="sidebar-inset"]') || stack.closest('[data-workspace-area="conversation"]') || stack.closest('main');
    if (container) {
      keepsake.removeAttribute('fixed');
      watermark.removeAttribute('fixed');
      if (keepAnchor !== container) {
        if (keepAnchor) keepAnchor.removeAttribute('data-t3-dream-anchor');
        keepAnchor = container;
        container.setAttribute('data-t3-dream-anchor', '');
      }
      if (watermark.parentNode !== container) container.prepend(watermark);
      if (keepsake.parentNode !== container) container.append(keepsake);
    } else {
      keepsake.setAttribute('fixed', '');
      watermark.setAttribute('fixed', '');
      if (watermark.parentNode !== document.body) document.body.prepend(watermark);
      if (keepsake.parentNode !== document.body) document.body.append(keepsake);
    }
  }
  const catalog = new Map(artwork.map(t => [t.id,t]));
  catalog.set('custom',{id:'custom',label:studioText('自定义', 'Custom'),base:'#222342'});
  const schedule=createThemeSchedule(catalog,defaults);
  const updateText = createCards(() => current, host, expand, read, catalog, tools, icons);
  const syncBackground = createBackground(read, studio, backdrop, catalog);
  const fx = select('.fx');
  for (let i=0; i<9; i++) {
    const dot = document.createElement('b');
    dot.style.cssText = '--x:'+(43+i*23%55)+'%;--y:'+(7+i*31%86)+'%;--delay:-'+(i*.79)+'s';
    fx.append(dot);
  }
  function source(img, url, fallback) {
    if (img.getAttribute('src') === (url || null)) return;
    img.hidden = !url;
    img.onerror = () => {
      if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
      else img.hidden = true;
    };
    if (url) img.src = url;
    else img.removeAttribute('src');
  }
  function paint(config, target = host) {
    const select = q=>target.shadowRoot.querySelector(q);
    const fx=select('.fx');
    target.toggleAttribute('paused',lowPower || document.hidden || !document.hasFocus() || matchMedia("(prefers-reduced-motion: reduce)").matches);
    const previous=target.dataset.template;
    if(previous!==config.template){
      target.dataset.template=config.template;
      if(previous && target.isConnected && config.motion && appearance.value.motion!=='zen' && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        select('section').animate?.([{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,easing:'ease-out'});
      }
    }
    const t = catalog.get(config.template);
    const base = config.color || t?.base || '#151933';
    const ink = studio.readable(base,config.ink || t?.ink || '#ffffff');
    const accent = studio.readable(base,config.accent || t?.accent || '#c2b4ff');
    const dark = studio.readable(base,'#ffffff') === '#ffffff';
    const skin = t || config.color || config.ink || config.accent || config.primary || config.bg || config.hero || config.effect && config.effect!=='auto';
    if(skin) target.setAttribute('skin',config.template);
    else target.removeAttribute('skin');
    target.toggleAttribute('dark',dark);
    target.setAttribute('layout',config.layout||'left');
    target.toggleAttribute('motion',config.motion && appearance.value.motion!=='zen');
    for(const [name,val] of Object.entries({paper:base,ink,spot:accent,primary:config.primary||accent,
      focus:(t?.x || 76)+'%'})) target.style.setProperty('--'+name,val);
    const hero = config.layers.planet && (config.hero || t?.hero);
    target.toggleAttribute('portrait',config.template === 'sakura' && !!hero && !config.hero);
    source(select('.scene'),config.template === 'custom' ? '' : config.bg || t?.bg,t?.bg);
    source(select('.subject'),hero,t?.hero);
    for (const [selector,v] of [['.scene',config.bgView],['.subject',config.heroView]]) {
      const style=select(selector).style;
      style.translate=(v?.x??0)+'% '+(v?.y??0)+'%';
      style.scale=((v?.flip?-1:1)*(v?.zoom??100)/100)+' '+((v?.zoom??100)/100);
      style.clipPath='inset('+['top','right','bottom','left'].map(side=>(v?.[side]||0)+'%').join(' ')+')';
      style.opacity=(v?.opacity??100)/100;
      style.filter='blur('+(v?.blur??0)+'px)';
    }
    select('.veil').hidden = !skin || (config.template === 'custom' && !hero);
    const effect=config.effect || 'auto';
    fx.hidden = !config.layers.stars || effect==='none' || (effect==='auto' && !t?.hero);
    fx.dataset.effect=effect;
    fx.style.opacity=(config.strength??100)/100;
    fx.style.setProperty('--cycle',400/(config.speed||100)+'s');
    select('.planet').hidden = !!t || !config.layers.planet || !!config.hero;
    select('.stars').hidden = !!t || !config.layers.stars || effect!=='auto';
    updateText(config,target);
    if(target===host){lastMinute=Math.floor(Date.now()/60000);lastProject=project();}
  }
  function update(form, composer) {
    current = form;
    props = composer;
    if(schedule.tick(composer)){
      lastValue=null;syncBackground();controls.forEach(refresh=>refresh());
    }
    const config = read();
    const hasMessages = Boolean(composer?.activeThreadRuns?.length || composer?.activeThread?.messages?.length);
    const draft = composer?.routeKind === 'draft' && composer.draftId && !hasMessages;
    const conversation = (composer?.routeKind === 'server' && composer.activeThreadId) ||
      (composer?.routeKind === 'draft' && composer.draftId && hasMessages);
    const stack = form?.closest('[data-chat-composer-stack="true"]');
    if (!config.enabled || !stack || !form.isConnected || (!draft && !conversation) ||
        composer.phase === 'loading' || composer.isLoading === true) {
      if (decorated) detach();
      return;
    }
    if (decorated !== form) {
      detach();
      decorated = form;
      document.head.append(style);
    }
    const value = appearance.value;
    const mode = draft ? 'draft' : 'conversation';
    if (form.dataset.t3Dream !== mode) form.dataset.t3Dream = mode;
    if (lastValue !== value || (draft && !host.isConnected)) {
      const theme = appearance.themes[value.theme];
      form.style.setProperty('--t3-dream-ink',config.primary || config.accent || catalog.get(config.template)?.accent || config.color || 'light-dark('+(value.tint ?? theme.accent).join(',')+')');
      form.style.setProperty('--t3-dream-radius',(value.radius ?? theme.radius)+'px');
      host.toggleAttribute('motion', config.motion && value.motion !== 'zen');
      if(draft)paint(config);
      lastValue = value;
    }
    if (!draft) {
      if (host.isConnected) releaseArt(host);
      paintKeepsake(config, stack);
      return;
    }
    releaseKeepsake();
    if (host.parentNode !== stack) stack.prepend(host);
    if (observedStack !== stack) {
      fit.disconnect();
      observedStack = stack;
      fit.observe(stack);
      fit.observe(select('.spread'));
      const overlay = stack.closest('[data-chat-composer-overlay]');
      if (overlay) fit.observe(overlay);
    }
    const minute=Math.floor(Date.now()/60000);
    if (lastMinute!==minute || lastProject!==project()) {
      lastMinute=minute;
      lastProject=project();
      updateText(config,host);
    }
  }
  const controls = [];
  let thumbnails;
  let pendingUpload;
  const uploads = new Map();
  function resetDrafts() {
    layoutEditor.cancel();
    uploads.clear();
    pendingUpload = null;
  }
  function settings(container, make, preview) {
    thumbnails = new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        const thumb=entry.target;
        const item=catalog.get(thumb.dataset.template);
        if(item?.thumb)thumb.style.backgroundImage='url("'+item.thumb+'")';
        thumbnails.unobserve(thumb);
      }
    });
    const gallery = make('div','','theme-gallery');
    const editor = make('div','','custom-theme');
    const note = make('div');
    note.setAttribute('role','status');
    container.append(gallery,editor);
    layoutEditor.mount(container,make);
    schedule.mount(container,make);
    function change(changes) {
      preview({ ...appearance.value, workspace:{ ...read(), ...changes } });
    }
    function choose(template, copy) {
      const old = appearance.value.workspace ?? defaults;
      schedule.manual(true);
      if (!copy && old.enabled && template === old.template) { update(current,props);return; }
      resetDrafts();
      note.textContent = '';
      const { copies, custom, ...active } = old;
      const previous = active.template === 'custom' ? active : custom;
      const next = copy || (template === 'custom' && previous) || { ...defaults, template };
      preview({ ...appearance.value, workspace:{
        ...next, enabled:true, keepBackground:true, copies,
        custom:next.template === 'custom' ? undefined : previous,
      } });
    }
    for (const t of [{id:'orbit',label:studioText('星轨', 'Orbit')}, ...catalog.values()]) {
      const button = make('button','','entry');
      button.type = 'button';
      const thumb = make('span','','theme-thumb');
      thumb.setAttribute('aria-hidden','true');
      if (t.thumb) {
        thumb.dataset.template=t.id;
        thumbnails.observe(thumb);
      }
      else if (t.id === 'custom') thumb.textContent = '＋';
      else thumb.classList.add('orbit-thumb');
      button.append(thumb,make('span',t.label));
      button.onclick = () => choose(t.id);
      gallery.append(button);
      controls.push(() => {
        const space = read();
        button.setAttribute('aria-pressed',String(space.enabled && space.template === t.id));
        if (t.id === 'custom') {
          const saved = space.template === 'custom' ? space : space.custom;
          thumb.style.backgroundImage = saved?.bg ? 'url("' + saved.bg + '")' : '';
          thumb.textContent = saved?.bg ? '' : '＋';
        }
      });
    }
    const copies = make('select');
    copies.setAttribute('aria-label',studioText('复用旧版主题副本', 'Reuse saved copy'));
    gallery.after(copies);
    let signature;
    controls.push(() => {
      const names = (read().copies || []).map(c => c.name);
      copies.hidden = !names.length;
      if (signature === JSON.stringify(names)) return;
      signature = JSON.stringify(names);
      copies.replaceChildren(new Option(studioText('已保存的副本', 'Saved copies'),''), ...names.map((name,i) => new Option(name,String(i))));
    });
    copies.onchange = () => {
      const copy = read().copies?.[copies.value];
      if (copy) choose(copy.config.template,copy.config);
      copies.value = '';
    };
    controls.push(() => {
      editor.hidden = !read().enabled || read().template !== 'custom';
      if (editor.hidden) note.textContent = '';
    });
    for (const [key,label] of [['bg',studioText('背景图', 'Background')],['hero',studioText('主体图', 'Artwork')]]) {
      const row = make('div','','choices');
      const file = make('input');
      file.type = 'file';
      file.accept = 'image/png,image/jpeg,image/webp';
      file.hidden = true;
      const upload = make('button','','entry');
      const remove = make('button',studioText('移除', 'Remove'),'entry');
      upload.type = remove.type = 'button';
      remove.setAttribute('aria-label',studioText('移除', 'Remove')+label);
      upload.onclick = () => file.click();
      remove.onclick = () => { uploads.delete(key); change({ [key]:'' }); note.textContent = ''; };
      file.onchange = () => {
        const image = file.files?.[0];
        file.value = '';
        if (!image) return;
        const task = loadImage(image, () => uploads.get(key) === task);
        uploads.set(key,task);
        pendingUpload = Promise.all(uploads.values());
      };
      async function loadImage(image,isCurrent) {
        note.textContent = studioText('正在处理图片…', 'Processing…');
        try {
          const url = await studio.upload(image);
          if (!isCurrent() || editor.hidden || !container.isConnected) return;
          change({ [key]:url, [key+'View']:{}, layers:{...read().layers,planet:true} });
          note.textContent = '';
        } catch (error) {
          if (isCurrent()) note.textContent = error.name === 'Error' ? error.message : studioText('图片无法读取，请换一张图片。', 'Cannot read image.');
        }
      }
      controls.push(() => {
        remove.hidden = !read()[key];
        upload.textContent = (read()[key] ? studioText('替换', 'Replace') : studioText('上传', 'Upload')) + label;
      });
      row.append(file,upload,remove);
      editor.append(row);
    }
    for (const [key,label,limit] of [['title',studioText('新会话标题', 'Title'),48],['subtitle',studioText('新会话内容', 'Prompt'),96]]) {
      const field = make('input');
      field.type = 'text';
      field.placeholder = label;
      field.maxLength = limit;
      field.setAttribute('aria-label',label);
      field.oninput = event => { if (!event.isComposing) change({ [key]:field.value }); };
      field.oncompositionend = () => change({ [key]:field.value });
      controls.push(() => {
        if (field.getRootNode().activeElement !== field) field.value = read()[key] || '';
      });
      editor.append(field);
    }
    editor.append(note);
  }
  return {
    visibility(low=false){lowPower=low;host.toggleAttribute('paused',low || document.hidden || !document.hasFocus() || matchMedia("(prefers-reduced-motion: reduce)").matches); },
    savedLook(){
      const space=schedule.effective(appearance.saved?.workspace??defaults);
      return {space,template:catalog.get(space?.template)};
    },
    currentSpace(){
      const {copies,custom,shortcuts,nickname,signature,cards,...visual}=read();
      return visual;
    },
    thumbnail(space){return space.hero||space.bg||catalog.get(space.template)?.thumb;},
    useAsset(kind,value){
      const old=read();
      const next=kind==='theme'?value:{...old,template:'custom',[kind]:value,layers:{...old.layers,planet:true}};
      schedule.manual(true);
      appearance.preview({...appearance.value,workspace:{...next,enabled:true,keepBackground:true,copies:old.copies,
        shortcuts:old.shortcuts,nickname:old.nickname,signature:old.signature}});
    },
    settings, update, commitLayout:layoutEditor.commit,
    resetDrafts, clearManual(){schedule.manual(false);},
    get pendingUpload() { return pendingUpload; },
    sync() { controls.forEach(refresh => refresh()); syncBackground(); update(current,props); },
    dispose() { thumbnails?.disconnect(); resetDrafts(); backdrop.remove(); detach(); current = props = null; },
  };
}
