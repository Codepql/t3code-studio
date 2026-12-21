import { createBudget } from './budget.mjs';
import { createHomeLayout } from './preferences/home-layout.mjs';
import { createAssetShelf } from './preferences/asset-shelf.mjs';
import { createPromptLibrary } from './preferences/prompt-library.mjs';
import { createSessionBoard } from './session-board.mjs';
import { releaseStatus } from './release-status.mjs';
import { createSessionInbox } from './session-inbox.mjs';
import { backupControls, usageWarning, usageMarkdown, entryCSS, panelCSS, createRehearsal, drawHistory, renderTasks } from './renderer-parts.mjs';
import { studioText } from './overlay.mjs';
import { createCapy, capySheet } from './design/capy.mjs';
import { createContextGauge } from './design/context-gauge.mjs';
import { createAgentGalaxy } from './design/agent-galaxy.mjs';
import { createAmbientBackground } from './design/ambient-background.mjs';
import { createWorkspace } from './design/workspace.mjs';
import { createLibraryPanel } from './preferences/library-panel.mjs';
import { createInsightReports, showReportPoster } from './design/reports.mjs';
import { createIsland, islandCSS } from './design/island.mjs';
import { createRunTracker } from './session-run.mjs';

// Runs in the desktop renderer. Only the adapter supplies data to this view.
export function mountSessionDashboard(readUsage, readActivity, taskBoard, locale, knownUsageBuild = true, insightsBoard = null, aggregateInsights = null, packageVersion, updater = null, appearance = null, hostInfo = {}) {
  const modules=locale?.modules;
  const enabled=modules?.prefs??{dashboard:true,pet:true,workspace:true,stats:true};
  const reduced=()=>modules?.reduced===true;
  const guard = locale?.guard ?? ((_, fn) => fn());
  const composerSelector = '[data-chat-composer-form="true"]';
  const controlsSelector = '[data-chat-composer-resting-controls], [data-chat-composer-footer-controls]';
  const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat('zh-CN');
  const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 });
  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const format = (formatter, value) => value == null ? studioText('未上报', 'Unavailable') : formatter.format(value);
  const make = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const shapes = {
    paw:'M12 10c-2 0-3.2 1.9-4.5 3.5C6 15 4 16 4 18.2 4 20.3 5.8 22 8 21.4c3.1-.9 4.9-.9 8 0 2.2.6 4-1.1 4-3.2 0-2.2-2-3.2-3.5-4.7C15.2 11.9 14 10 12 10ZM3.2 6.5a2.2 3 0 1 0 .1 0ZM9 1.6a2.2 3.2 0 1 0 .1 0ZM15 1.6a2.2 3.2 0 1 0 .1 0ZM20.8 6.5a2.2 3 0 1 0 .1 0Z',
    approval: 'M12 3l9 4v5c0 4-4 7-9 10-5-3-9-6-9-10V7zM12 8v5m0 3v.1',
    input: 'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',
    active: 'M8 4l12 8-12 8z',
    queued: 'M6 3h12m-12 18h12M7 3v4l10 10v4M17 3v4L7 17v4',
    workflows: 'M3 3h6v6H3zM15 15h6v6h-6zM6 9v9h9',
    context: 'M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0m8-5v5l3 2',
    tokens: 'M5 7.5 12 4l7 3.5-7 3.5-7-3.5Zm0 4.5 7 3.5 7-3.5m-14 4.5 7 3.5 7-3.5',
    cache: 'M5 12a7 7 0 0 1 12-5l2 2m0-4v4h-4m4 3a7 7 0 0 1-12 5l-2-2m0 4v-4h4',
    quota: 'M4 13a8 8 0 1 1 16 0v3H4v-3Zm8 0 4-4',
    dashboard: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    close: 'm6 6 12 12M6 18 18 6',
    next: 'm9 6 6 6-6 6',
    external: 'M7 17 17 7m0 0H9m8 0v8',
    github: 'M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.4-5.26 5.68.42.36.79 1.07.79 2.16 0 1.56-.01 2.82-.01 3.2 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z',
    insights: 'M4 19h16M7 16v-5m5 5V7m5 9v-8',
    empty: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm4 5h8m-6 3h4',
  };
  const filledShapes = new Set(['github','paw']);
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    if (filledShapes.has(name)) svg.setAttribute('class', 'filled');
    path.setAttribute('d', shapes[name]);
    svg.append(path);
    return svg;
  }
  const trackRun = createRunTracker();
  const effectEnabled = key => !reduced() && appearance?.value.motion !== 'zen' && appearance?.value.effects?.[key] !== false;
  const island = createIsland(make, effectEnabled);
  let run = trackRun(null), composing = false;
  const usageTone = rate => rate == null ? 'normal' : rate >= .9 ? 'urgent' : rate >= .72 ? 'warn' : 'ok';
  const quotaTone = remaining => remaining == null ? 'normal' : remaining <= .1 ? 'urgent' : remaining <= .25 ? 'warn' : 'ok';
  const cacheTone = rate => rate == null ? 'normal' : rate >= .5 ? 'ok' : rate >= .2 ? 'normal' : 'warn';

  const style = entryCSS;
  function entry(label, className) {
    const host = make('div');
    host.style.flex = '0 0 auto';
    const root = host.attachShadow({ mode: 'open' });
    const button = make('button', label, className);
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    root.append(make('style', style), button);
    button.addEventListener('click', () => toggle(button));
    return { host, button };
  }
  const inline = entry(studioText('会话用量', 'Session usage'), 'entry summary');
  inline.host.id = 't3code-enhance-session-usage';
  inline.host.shadowRoot.append(make('style', islandCSS));
  const strip = make('div', '', 'usage-strip');
  function setIslandPhase(target, phase) {
    if (target.dataset.phase === phase) return;
    target.dataset.phase = phase;
    target.removeAttribute('data-pulse');
    if (phase !== 'completed' || !effectEnabled('celebration') || reducedMotion.matches || document.hidden) return;
    target.setAttribute('data-pulse', '');
  }
  function clearPulse(event) {
    if (event.animationName === 'ripple' && event.target === event.currentTarget) {
      event.currentTarget.removeAttribute('data-pulse');
    }
  }
  strip.onanimationend = strip.onanimationcancel = clearPulse;
  const fold = make('button', '', 'entry fold');
  fold.type = 'button';
  fold.append(icon('next'));
  inline.button.id = 'usage-summary';
  const quotaButton = inline.button.cloneNode(false);
  quotaButton.id = 'quota-summary';
  quotaButton.addEventListener('click', () => toggle(quotaButton));
  fold.setAttribute('aria-controls', 'usage-summary quota-summary');
  inline.button.replaceWith(strip);
  strip.append(fold, inline.button, quotaButton);
  const collapsedKey = 't3code-enhance:usage-collapsed';
  let collapsed = false;
  try { collapsed = localStorage.getItem(collapsedKey) === 'true'; }
  catch { /* Storage can be unavailable in a restricted renderer. */ }
  function syncFold() {
    fold.title = collapsed ? studioText('展开用量详情', 'Expand usage') : studioText('收起用量详情', 'Collapse usage');
    fold.setAttribute('aria-label', fold.title);
    fold.setAttribute('aria-expanded', String(!collapsed));
  }
  syncFold();
  fold.addEventListener('click', () => {
    collapsed = !collapsed;
    syncFold();
    renderInline();
    position();
    try { localStorage.setItem(collapsedKey, String(collapsed)); }
    catch { /* Keep the selection for this session. */ }
  });
  const sidebar = entry(studioText('星空驾驶舱', 'Dashboard'), 'entry sidebar');
  sidebar.host.id = 't3code-enhance-dashboard-entry';
  const panelHost = make('div');
  panelHost.id = 't3code-enhance-dashboard-panel';
  panelHost.style.cssText = 'position:fixed;z-index:2147483646';
  panelHost.hidden = true;
  const dockWidth = 'var(--t3-studio-width,clamp(312px, 28vw, 420px))';
  const dockRules = make('style', `
    body:has(> #t3code-enhance-dashboard-panel[data-docked="true"]:not([hidden])) > #root {
      inline-size: calc(100% - ${dockWidth}); max-inline-size: calc(100% - ${dockWidth});
    }
  `);
  const root = panelHost.attachShadow({ mode: 'open' });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Map();
  let copyTimer, spotlight, audio, audioTimer;
  function stopAudio() {
    clearTimeout(audioTimer);
    if (audio) void audio.close().catch(() => {});
    audio = undefined;
  }
  function completionSound(key, runId) {
    if (capy.quiet || !appearance?.value.sound || !key || !runId || document.hidden || !document.hasFocus()) return;
    const play = () => {
      if (capy.quiet || !appearance.value.sound || !inline.host.isConnected || document.hidden || !document.hasFocus()) return;
      try {
        const storageKey = 't3code-enhance:played-runs';
        const receipt = JSON.stringify([key, runId]);
        const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
        const recent = Array.isArray(stored) ? stored : [];
        if (recent.includes(receipt) || !window.AudioContext) return;
        localStorage.setItem(storageKey, JSON.stringify([...recent.slice(-63), receipt]));
        stopAudio();
        audio = new AudioContext();
        const start = audio.currentTime;
        const gain = audio.createGain();
        gain.connect(audio.destination);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.exponentialRampToValueAtTime(.06, start + .03);
        gain.gain.exponentialRampToValueAtTime(.0001, start + .27);
        for (const [frequency, offset] of [[660, 0], [990, .08]]) {
          const tone = audio.createOscillator();
          tone.frequency.value = frequency;
          tone.connect(gain);
          tone.start(start + offset);
          tone.stop(start + .28);
        }
        void audio.resume().catch(() => {});
        audioTimer = setTimeout(stopAudio, 510);
      } catch { stopAudio(); }
    };
    if (navigator.locks?.request) {
      void navigator.locks.request('t3code-enhance:completion-audio', play).catch(() => {});
    } else play();
  }
  function playMotion(key, node, frames, duration) {
    animations.get(key)?.cancel();
    if (!effectEnabled('flow') || reducedMotion.matches || document.hidden || !node.animate) return;
    const motion = node.animate(frames, { duration, easing: 'cubic-bezier(.18,.76,.27,1)' });
    animations.set(key, motion);
    motion.onfinish = motion.oncancel = () => {
      if (animations.get(key) === motion) animations.delete(key);
    };
  }
  function clearSpotlight() {
    spotlight?.removeAttribute('data-spotlight');
    spotlight = null;
  }
  function clearMotion() {
    for (const motion of animations.values()) motion.cancel();
    animations.clear();
    clearSpotlight();
  }
  const panel = make('section', '', 'panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', studioText('星空驾驶舱', 'Dashboard'));
  panel.tabIndex = -1;
  const heading = make('header');
  const title = make('strong', studioText('星空驾驶舱', 'Dashboard'));
  const brandIcon = make('span', '', 'brand-icon');
  brandIcon.append(icon('dashboard'));
  const headerTitle = make('div', '', 'heading-title');
  headerTitle.append(brandIcon, title);
  const headerActions = make('div', '', 'heading-actions');
  const language = make('select', '', 'entry language');
  language.setAttribute('aria-label', 'Studio Language / 语言');
  for (const [id, label] of [['auto','Auto'],['zh-CN','中文'],['en','English']]) language.add(new Option(label,id));
  language.value = locale?.setting || 'auto';
  language.onchange = () => locale?.change?.(language.value);
  const close = make('button', '', 'entry close');
  close.replaceChildren(icon('close'), make('span', studioText('关闭', 'Close'), 'sr-only'));
  close.setAttribute('aria-label', studioText('关闭', 'Close'));
  close.type = 'button';
  const appearanceButton = make('button', studioText('外观', 'Appearance'), 'entry appearance');
  appearanceButton.type = 'button';
  appearanceButton.hidden = !appearance;
  appearanceButton.setAttribute('aria-controls', 'appearance-settings');
  const settings = make('div', '', 'appearance-settings');
  settings.id = 'appearance-settings';
  const themeButton = make('button',studioText('主题', 'Themes'),'entry appearance');
  const petButton = make('button',studioText('桌面宠物', 'Desktop pet'),'entry monitor-button pet-entry');
  petButton.prepend(icon('paw'));
  const pages = {};
  const promptsButton = make('button',studioText('提示词','Prompts'),'entry monitor-button');
  const triggers = {theme:themeButton,appearance:appearanceButton,pet:petButton,prompts:promptsButton};
  for(const [key,button] of Object.entries(triggers)){
    button.type='button';
    button.hidden=['theme','appearance'].includes(key)&&!appearance;
    const page=pages[key]=make('div','','settings-page '+key+'-page');
    page.id='dashboard-settings-'+key;
    page.setAttribute('role','region');
    page.setAttribute('aria-label',button.textContent);
    button.setAttribute('aria-controls',page.id);
    settings.append(page);
  }
  guard('prompts',() => createPromptLibrary(pages.prompts,make,() => activeForm));
  const diagnosis = make('details','','setting-fold');
  const report = make('div','','footnote');
  diagnosis.append(make('summary',studioText('兼容性诊断','Compatibility')),report);
  function showReport() {
    const yes=studioText('运行中','Live'), sample=studioText('等待样本','Awaiting sample');
    const labels={entry:studioText('入口','Entry'),sidebar:studioText('侧栏','Sidebar'),
      composer:studioText('输入框','Composer'),usage:studioText('用量','Usage'),
      tasks:studioText('任务','Tasks'),bridge:studioText('桌面连接','Desktop bridge')};
    const live={entry:true,sidebar:!!activity,composer:!!activeForm,usage:!!data,
      tasks:tasks.some(item=>item.scheduled?.state==='ready'||item.workflows?.state==='ready'),bridge:monitorActive};
    const rows=['T3 Code ' + [hostInfo.version,hostInfo.commit].filter(Boolean).join(' ') + ' · Studio ' + packageVersion,
      hostInfo.installed ? studioText('安装模式','Installed') : studioText('临时预览','Preview')];
    for (const [key,label] of Object.entries(labels)) rows.push(label+' · '+(live[key] ? yes :
      key==='bridge' && !updater?.monitor ? studioText('不可用','Unavailable') :
      hostInfo.capabilities?.[key] ? sample : studioText('未识别，需核对','Unconfirmed')));
    rows.push(studioText('退出后也可用命令行复查','To recheck after quitting, run'),
      'npx t3code-studio@latest doctor');
    const signal=rows.join('\n');
    if(report.textContent!==signal){report.style.whiteSpace='pre-line';report.textContent=signal;}
  }
  let diagnosticRequest;
  if (updater?.port && updater.token) {
    const checkFiles = make('button',studioText('检查备份和文件占用','Check backup and file owners'),'entry');
    const result = make('p','','footnote');
    result.setAttribute('role','status');
    checkFiles.type='button';
    checkFiles.onclick=async()=>{
      checkFiles.disabled=true;
      const controller=diagnosticRequest=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),15000);
      result.textContent=studioText('正在检查…','Checking…');
      try {
        const response=await fetch('http://127.0.0.1:'+updater.port+'/diagnose',{
          method:'POST',headers:{'X-T3ZH-Key':updater.token},signal:controller.signal,
        });
        if(!response.ok)throw Error();
        const {backup,owners}=await response.json();
        const message=backup?studioText('备份校验通过','Backup verified'):studioText('备份未通过校验','Backup not verified');
        const holders=owners ? owners.join(', ') || studioText('未发现','None found') : studioText('无法查询','Unknown');
        result.textContent=message+studioText(' · 文件占用（可能包含当前应用） ',' · File owners (may include this app) ')+holders;
      }catch{ result.textContent=studioText('本机查询不可用，请运行 doctor。','Local check unavailable. Run doctor.'); }
      finally{clearTimeout(timeout);checkFiles.disabled=false;diagnosticRequest=null;}
    };
    diagnosis.append(checkFiles,result);
  }
  diagnosis.ontoggle=()=>{ if(diagnosis.open) showReport(); };
  pages.appearance.append(language,diagnosis);
  if(modules)pages.appearance.prepend(modules.box);
  if(!enabled.workspace)themeButton.hidden=true;
  if(!enabled.pet)petButton.hidden=true;
  if(locale?.restart)backupControls(pages.appearance,make,locale.restart);
  const budgetNotice=make('span','','sr-only');
  budgetNotice.setAttribute('role','status');
  panel.append(budgetNotice);
  const budget=createBudget(pages.appearance,make,text=>{
    budgetNotice.textContent=text;
    sidebar.button.title=text;
  });
  const homeLayout=createHomeLayout(pages.appearance,make,action=>{
    if(action==='prompts'){showSettings('prompts');position();return;}
    filter=action==='pending'?'pending':'all';
    openView('activity',action==='pending'?'list':action);
  });
  let activePage, settingsActions, settingsNotice;
  const ambient = appearance ? createAmbientBackground() : null;
  const workspace = appearance && enabled.workspace ? guard("workspace", () => createWorkspace(appearance)) : null;
  let rehearsal;
  function showSettings(open) {
    if(open&&activePage==='appearance'&&open!=='appearance')rehearsal?.reset();
    if (!open) {
      if(settingsNotice)settingsNotice.textContent='';
      rehearsal?.reset();
      ambient?.cancel();
      workspace?.resetDrafts();
      appearance?.cancel();
    }
    settings.hidden = !open;
    activePage=open||null;
    for(const [key,page] of Object.entries(pages)){
      page.hidden=key!==activePage;
      triggers[key].setAttribute('aria-expanded',String(!page.hidden));
    }
    if(settingsActions)settingsActions.hidden=!['theme','appearance'].includes(open);
    settings.scrollTop=0;
  }
  showSettings(false);
  for(const [key,button] of Object.entries(triggers)){
    button.onclick=()=>{showSettings(activePage===key?false:key);position();};
  }
  // Only the artwork is shared with the composer. No run tracker or completion events.
  let unsubscribe;
  if (appearance) {
    const labelFor=text=>make('div',text,'setting-label');
    function fold(title){
      const section=make('details','','setting-fold');
      section.append(make('summary',title));
      return section;
    }
    const fine=fold(studioText('透明度、模糊与圆角', 'Opacity, blur and corners')), effects=fold(studioText('特效与提示音', 'Effects and sound')), wallpaperFold=fold(studioText('背景与壁纸', 'Background'));
    function picker(label, options, target=pages.appearance) {
      const group = make('div', '', 'choices');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', label);
      for (const [value, text] of Object.entries(options)) {
        const button = make('button', text, 'entry');
        button.type = 'button';
        button.value = value;
        group.append(button);
      }
      target.append(group);
      return group;
    }
    guard('workspace', () => workspace?.settings(pages.theme, make, save));
    pages.appearance.append(labelFor(studioText('驾驶舱配色', 'Dashboard colors')));
    const theme = picker(studioText('驾驶舱配色', 'Dashboard colors'), Object.fromEntries(Object.entries(appearance.themes).map(([key, item]) => [key, studioText(item.label, key[0].toUpperCase()+key.slice(1))])));
    for (const button of theme.children) {
      const swatch = make('span', '', 'swatch');
      const { accent, cache } = appearance.themes[button.value];
      swatch.style.background = 'linear-gradient(135deg, light-dark(' + accent.join() + '), light-dark(' + cache.join() + '))';
      button.prepend(swatch);
    }
    pages.appearance.append(labelFor(studioText('明暗模式', 'Color mode')));
    const mode = picker(studioText('明暗模式', 'Color mode'), { auto: studioText('跟随宿主', 'System'), light: studioText('浅色', 'Light'), dark: studioText('深色', 'Dark') });
    pages.appearance.append(labelFor(studioText('动效强度', 'Motion')));
    const intensity = picker(studioText('动效强度', 'Motion'), { zen: studioText('Zen 节能', 'Zen'), pro: studioText('Pro 标准', 'Pro'), ultra: studioText('Ultra 极致', 'Ultra') });
    pages.appearance.append(labelFor(studioText('面板材质', 'Surface')));
    const material = picker(studioText('材质', 'Material'), { glass: studioText('磨砂玻璃', 'Glass'), solid: studioText('实色', 'Solid') });
    const sliders = new Map();
    for (const [key, text, min, max, unit] of [
      ['transparency',studioText('背景透明度', 'Opacity'),0,20,'%'], ['blur',studioText('背景模糊', 'Blur'),0,24,'px'],
      ['glow',studioText('环境光', 'Glow'),0,24,'%'], ['radius',studioText('圆角', 'Radius'),4,24,'px'], ['backgroundStrength',studioText('背景强度', 'Intensity'),0,35,'%'],
    ]) {
      const label = make('label', '', 'appearance-slider');
      const input = make('input');
      input.type = 'range';
      input.min = min;
      input.max = max;
      input.setAttribute('aria-label', text);
      const value = make('output');
      label.append(make('span', text), input, value);
      (key==='backgroundStrength'?wallpaperFold:fine).append(label);
      sliders.set(key, { input, value, unit });
      input.oninput = () => save({ ...appearance.value, [key]: Number(input.value) });
    }
    const switches = new Map();
    const toggles = make('div', '', 'choices');
    toggles.setAttribute('role', 'group');
    toggles.setAttribute('aria-label', studioText('独立效果', 'Effects'));
    for (const [key, label] of [
      ['orbit',studioText('能量环', 'Ring')], ['flow',studioText('流光与过渡', 'Transitions')], ['numbers',studioText('数字滚动', 'Counters')], ['spotlight',studioText('鼠标高光', 'Spotlight')],
      ['particles',studioText('粒子', 'Particles')], ['celebration',studioText('完成光波', 'Ripple')], ['sound',studioText('任务完成提示音', 'Completion sound')],
    ]) {
      const button = make('button', label, 'entry');
      button.type = 'button';
      button.onclick = () => {
        const { effects, sound } = appearance.value;
        if (key === 'sound') save({ ...appearance.value, sound: !sound });
        else save({ ...appearance.value, effects: { ...effects, [key]: effects?.[key] === false } });
      };
      switches.set(key, button);
      toggles.append(button);
    }
    effects.append(toggles);
    const reset = make('button', studioText('恢复默认', 'Reset'), 'entry');
    const apply = make('button', studioText('保存更改', 'Save'), 'entry');
    const cancel = make('button', studioText('取消预览', 'Cancel'), 'entry');
    reset.type = apply.type = cancel.type = 'button';
    const notice = settingsNotice = make('span');
    notice.setAttribute('role', 'status');
    const background = picker(studioText('动态背景', 'Animated background'), {
      off:studioText('关闭背景', 'None'), aurora:studioText('极光流体', 'Aurora'), stars:studioText('星空', 'Stars'), grid:studioText('点阵', 'Dots'), matrix:studioText('数字雨', 'Matrix'), particles:studioText('漂浮微粒', 'Dust'), contours:studioText('等高线', 'Contours'),
    },wallpaperFold);
    for (const button of background.children) button.onclick = () => save({
      ...appearance.value, background: button.value,
    });
    const backdrop = make('div', '', 'choices');
    const pauseBackground = make('button', studioText('暂停背景', 'Pause'), 'entry');
    const maskBackground = make('button', studioText('边缘遮罩', 'Vignette'), 'entry');
    const pickWallpaper = make('button', studioText('选择本地壁纸', 'Choose wallpaper'), 'entry');
    pauseBackground.type = maskBackground.type = pickWallpaper.type = 'button';
    pauseBackground.onclick = () => save({ ...appearance.value, backgroundPaused: !appearance.value.backgroundPaused });
    maskBackground.onclick = () => save({ ...appearance.value, backgroundMask: appearance.value.backgroundMask === false });
    const wallpaper = make('input');
    wallpaper.type = 'file';
    wallpaper.accept = 'image/png,image/jpeg,image/webp';
    wallpaper.hidden = true;
    pickWallpaper.onclick = () => wallpaper.click();
    wallpaper.onchange = async () => {
      const file = wallpaper.files?.[0];
      wallpaper.value = '';
      if (!file) return;
      try {
        if (await ambient.previewWallpaper(file) && !settings.hidden) save({ ...appearance.value, background: 'wallpaper' });
      } catch (error) { if (!settings.hidden) notice.textContent = error.message || studioText('壁纸无法打开', 'Cannot open wallpaper'); }
    };
    backdrop.append(pauseBackground, maskBackground, pickWallpaper, wallpaper);
    wallpaperFold.prepend(background,backdrop);
    pages.appearance.append(wallpaperFold,fine,effects);
    rehearsal = createRehearsal(make, effectEnabled, clearPulse, pages, setIslandPhase, usageTone, reducedMotion, appearance, () => disposed);

    const tintControls = make('div', '', 'choices theme-tints');
    const colorInputs = [studioText('浅色光晕', 'Light glow'),studioText('深色光晕', 'Dark glow')].map(label => {
      const wrapper = make('label', label);
      const field = make('input');
      field.type = 'color';
      field.setAttribute('aria-label', label);
      field.oninput = () => save({ ...appearance.value, tint: colorInputs.map(input => input.value) });
      wrapper.append(field);
      tintControls.append(wrapper);
      return field;
    });
    const tintReset = make('button', studioText('还原主题光晕', 'Reset glow'), 'entry');
    tintReset.type = 'button';
    tintReset.onclick = () => save({ ...appearance.value, tint: undefined });
    tintControls.append(tintReset);
    const libraryPanel = createLibraryPanel({ appearance, make, settings, ambient, notice, save });
    theme.after(libraryPanel(tintControls));
    const actions = settingsActions = make('div', '', 'appearance-actions');
    actions.append(notice, reset, cancel, apply);
    settings.append(actions);
    function syncAppearance() {
      rehearsal.syncMotion();
      const value = appearance.value;
      ambient.apply(value);
      guard('workspace', () => workspace?.sync());
      for (const [index, field] of colorInputs.entries()) {
        field.value = (value.tint ?? appearance.themes[value.theme].accent)[index];
      }
      const zen = value.motion === 'zen';
      for (const button of background.children) button.setAttribute('aria-pressed', String(button.value === (value.background ?? 'off')));
      pauseBackground.setAttribute('aria-pressed', String(Boolean(value.backgroundPaused)));
      maskBackground.setAttribute('aria-pressed', String(value.backgroundMask !== false));
      pickWallpaper.setAttribute('aria-pressed', String(value.background === 'wallpaper'));
      for (const host of [inline.host, panelHost]) {
        host.toggleAttribute('data-ultra', value.motion === 'ultra');
        host.toggleAttribute('data-zen', zen);
        for (const key of ['orbit','flow','particles','celebration']) {
          host.toggleAttribute('data-no-' + key, !effectEnabled(key));
        }
      }
      if (!value.sound) stopAudio();
      for (const [key, group] of Object.entries({ theme, mode, material, motion: intensity })) {
        const selection = value[key] ?? (key === 'motion' ? 'pro' : 'glass');
        for (const button of group.children) {
          button.setAttribute('aria-pressed', String(button.value === selection));
        }
      }
      const defaults = { transparency: 0, blur: 10, backgroundStrength: 16, glow: appearance.themes[value.theme].glow,
        radius: appearance.themes[value.theme].radius };
      for (const [key, slider] of sliders) {
        slider.input.disabled = key === 'backgroundStrength' ? zen || !value.background : key !== 'radius' && (zen || value.material === 'solid');
        const number = value[key] ?? defaults[key];
        slider.input.value = number;
        slider.value.textContent = number + slider.unit;
      }
      for (const [key, button] of switches) {
        button.disabled = zen && key !== 'sound';
        button.setAttribute('aria-pressed', String(key === 'sound' ? Boolean(value.sound) : effectEnabled(key)));
      }
    }
    function save(value) {
      appearance.preview(value);
      notice.textContent = studioText('正在预览', 'Preview');
    }
    for (const [key, group] of Object.entries({ material, motion: intensity })) {
      for (const button of group.children) button.onclick = () => save({ ...appearance.value, [key]: button.value });
    }
    for (const [key, group] of Object.entries({ theme, mode })) {
      for (const button of group.children) {
        button.onclick = () => {
          if (appearance.value[key] === button.value) return;
          save({ ...appearance.value, [key]: button.value });
          const bounds = panel.getBoundingClientRect();
          const origin = button.getBoundingClientRect();
          const center = (origin.left + origin.width / 2 - bounds.left) + 'px ' +
            (origin.top + origin.height / 2 - bounds.top) + 'px';
          const radius = Math.ceil(Math.hypot(bounds.width, bounds.height));
          if (globalThis.CSS?.supports('clip-path', 'circle(20px at 0px 0px)')) {
            playMotion('theme', panel, [{ clipPath: 'circle(24px at ' + center + ')' },
              { clipPath: 'circle(' + radius + 'px at ' + center + ')' }], 280);
          } else playMotion('theme', panel, [{ opacity: .7 }, { opacity: 1 }], 160);
        };
      }
    }
    reset.onclick = () => {
      const {workspace:space}=appearance.value;
      if(activePage==='theme'){
        workspace?.resetDrafts();
        const custom = space?.template === 'custom' ? space : space?.custom;
        save({...appearance.value,workspace:{version:1,template:'orbit',copies:space?.copies,custom}});
      }else{
        ambient.cancel();
        save({workspace:space});
      }
    };
    cancel.onclick = () => { rehearsal.reset(); ambient.cancel(); workspace?.resetDrafts(); workspace?.clearManual(); appearance.cancel(); notice.textContent = ''; };
    apply.onclick = async () => {
      apply.disabled = true;
      try {
        const upload = workspace?.pendingUpload;
        if (upload) await upload;
        if (settings.hidden || upload !== workspace?.pendingUpload) return;
        const value = appearance.value;
        if (value.background === 'wallpaper') await ambient.commit();
        else ambient.cancel();
        if (settings.hidden || appearance.value !== value) return;
        workspace?.commitLayout();
        workspace?.resetDrafts();
        notice.textContent = appearance.save(value) ? studioText('已保存', 'Saved') : studioText('仅本窗口生效', 'This window only');
      } catch { notice.textContent = studioText('无法保存壁纸，当前预览仍可取消。', 'Could not save wallpaper. You can still cancel.'); }
      finally { apply.disabled = false; }
    };
    unsubscribe = appearance.subscribe(() => { clearMotion(); island.stop(); syncAppearance(); });
    syncAppearance();

  }
  headerActions.append(themeButton, appearanceButton, close);
  heading.append(headerTitle, headerActions);
  const content = make('div', '', 'content');
  content.onpointermove = event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches || !effectEnabled('spotlight')) return;
    const card = event.target.closest('.bento-card');
    if (card !== spotlight) clearSpotlight();
    if (!card) return;
    spotlight = card;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--light-x', (event.clientX - bounds.left) + 'px');
    card.style.setProperty('--light-y', (event.clientY - bounds.top) + 'px');
    card.setAttribute('data-spotlight', '');
  };
  content.onpointerleave = clearSpotlight;
  const views = make('div', '', 'views');
  views.setAttribute('role', 'group');
  views.setAttribute('aria-label', studioText('星空驾驶舱视图', 'Dashboard views'));
  const overviewButton = make('button', studioText('当前', 'Now'), 'entry');
  overviewButton.title = studioText('当前会话用量', 'Session usage');
  const historyButton = make('button', studioText('历史', 'History'), 'entry');
  historyButton.title = studioText('逐轮历史趋势', 'Usage by turn');
  const insightsButton = make('button', studioText('洞察', 'Insights'), 'entry');
  insightsButton.title = studioText('近 7 天全局洞察与按模型分布', '7-day usage by model');
  const activityButton = make('button', 'Agent', 'entry');
  activityButton.title = studioText('Agent 运行状态', 'Agent status');
  const tasksButton = make('button', studioText('任务', 'Tasks'), 'entry');
  tasksButton.title = studioText('定时任务与工作流看板', 'Schedules and workflows');
  overviewButton.type = historyButton.type = insightsButton.type = activityButton.type = tasksButton.type = 'button';
  const marker = make('span', '', 'view-marker');
  marker.setAttribute('aria-hidden', 'true');
  views.hidden=!enabled.dashboard;
  if(!enabled.stats){historyButton.disabled=insightsButton.disabled=true;}
  views.append(overviewButton, historyButton, insightsButton, activityButton, tasksButton, marker);
  const footer = make('footer');
  const official = make('button', studioText('官方用量', 'Usage'), 'entry official');
  official.type = 'button';
  official.hidden = true;
  const expand = make('button', studioText('打开星空驾驶舱', 'Open dashboard'), 'entry expand');
  expand.type = 'button';
  expand.append(icon('next'));
  const links = make('div', '', 'links');
  const github = make('a', 'GitHub', 'entry');
  github.href = 'https://github.com/Codepql/t3code-studio';
  github.target = '_blank';
  github.rel = 'noopener noreferrer';
  github.prepend(icon('github'));
  github.append(icon('external'));
  const check = make('button', studioText('检查更新', 'Check updates'), 'entry');
  check.type = 'button';
  check.title = 'Studio v' + packageVersion;
  check.prepend(icon('cache'));
  const result = make('div', '', 'update-result');
  const message = make('div');
  message.setAttribute('role', 'status');
  const release = make('div', '', 'release');
  const versionLabel = make('strong');
  const changelog = make('a', studioText('更新日志', 'Changelog'), 'entry');
  changelog.href = github.href + '/blob/main/CHANGELOG.md';
  changelog.target = '_blank';
  changelog.rel = 'noopener noreferrer';
  const copy = make('button', studioText('复制升级命令', 'Copy command'), 'entry');
  copy.type = 'button';
  const install = make('button', studioText('更新并重启', 'Update and restart'), 'entry install');
  install.type = 'button';
  const canInstall = updater && location.protocol === 't3code:' && location.host === 'app';
  install.hidden = !canInstall;
  copy.hidden = Boolean(canInstall);
  let latestVersion, installing = false, closeTimer;
  install.addEventListener('click', async event => {
    if (!event.isTrusted || !canInstall || installing || request || release.hidden) return;
    const selected = latestVersion;
    await checkVersion(true);
    if (!panelHost.isConnected || !latestVersion) return;
    if (selected !== latestVersion) {
      showVersion(null);
      message.textContent = studioText('最新版本已变化，请重新检查。','Version changed. Check again.');
      syncUpdateVisibility();
      return;
    }
    installing = true;
    install.disabled = check.disabled = true;
    install.textContent = studioText('正在下载…', 'Downloading…');
    message.textContent = studioText('校验通过后将自动重启 T3 Code。', 'T3 Code will restart after verification.');
    position();
    function reset(text) {
      installing = false;
      install.disabled = check.disabled = false;
      install.textContent = studioText('重试更新', 'Retry');
      message.textContent = text;
      copy.hidden = false;
      position();
    }
    try {
      const response = await fetch('http://127.0.0.1:' + updater.port + '/update', {
        method: 'POST', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { 'X-T3ZH-Key': updater.token, 'X-T3ZH-Version': latestVersion },
        signal: AbortSignal.timeout(135000),
      });
      if (!response.ok || await response.text() !== 'ready') throw Error();
      if (!panelHost.isConnected) return;
      install.textContent = studioText('等待退出…', 'Exiting…');
      message.textContent = studioText('下载完成，请允许 T3 Code 正常退出。', 'Download complete. Allow T3 Code to close.');
      closeTimer = setTimeout(() => reset(studioText('窗口未关闭，更新已超时。', 'Window still open. Update timed out.')), 61000);
      window.close();
    } catch {
      reset(studioText('助手不可用或下载校验失败，请检查网络后重试。', 'Update unavailable. Check your connection and retry.'));
    }
  });
  const command = make('code', 'npx t3code-studio@latest upgrade');
  command.hidden = true;
  release.append(versionLabel, changelog, install, copy);
  release.hidden = true;
  result.append(release, message, command);
  links.append(github, check);
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(command.textContent);
      message.textContent = studioText('已复制，请退出 T3 Code 后在终端运行。', 'Copied. Quit T3 Code and run in a terminal.');
      clearTimeout(copyTimer);
      const checkmark = make('span', '✓', 'copy-check');
      checkmark.setAttribute('aria-hidden', 'true');
      copy.replaceChildren(checkmark, studioText('已复制', 'Copied'));
      playMotion('copy', checkmark, [{ scale: .5, opacity: 0 }, { scale: 1, opacity: 1 }], 190);
      copyTimer = setTimeout(() => { copy.textContent = studioText('复制升级命令', 'Copy command'); }, 1600);
    } catch {
      command.hidden = false;
      message.textContent = studioText('请手动复制，退出 T3 Code 后在终端运行。', 'Copy manually and run after quitting T3 Code.');
    }
    position();
  });

  function syncUpdateVisibility() {
    const contextOnly = mode === 'quick' && view === 'overview';
    links.hidden = !contextOnly;
    result.hidden = !(contextOnly || mode === 'full') || (release.hidden && !message.textContent);
  }
  function showVersion(version) {
    latestVersion = version;
    const newer = Boolean(version);
    release.hidden = !newer;
    command.hidden = true;
    versionLabel.textContent = newer ? studioText('新版 v','New v') + version : '';
    for (const button of [inline.button, sidebar.button]) {
      button.toggleAttribute('data-update', newer);
      if (newer) button.setAttribute('aria-description', 'Studio v' + version + studioText(' 可更新', ' available'));
      else button.removeAttribute('aria-description');
    }
    syncUpdateVisibility();
  }
  let request;
  async function checkVersion(manual = false) {
    if (request || installing) return;
    const controller = new AbortController();
    request = controller;
    showVersion(null);
    const timeout = setTimeout(() => controller.abort(), 8000);
    check.disabled = true;
    install.disabled = true;
    if (manual) {
      message.textContent = studioText('正在检查Studio更新…', 'Checking Studio updates…');
      syncUpdateVisibility();
      position();
    }
    try {
      const response = await fetch('https://registry.npmjs.org/t3code-studio/latest', {
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal,
      });
      const meta = response.ok ? await response.json() : null;
      if (request !== controller) return;
      if (!response.ok && response.status !== 404) throw Error();
      const state = response.status === 404 ? 'missing' : releaseStatus(meta,packageVersion);
      const labels = {
        newer:studioText('可更新至 v','Update available v') + meta?.version,
        current:studioText('已是最新版 v','Up to date v') + packageVersion,
        ahead:studioText('本地版本较新，无需降级。','Local version is newer. No downgrade needed.'),
        missing:studioText('npm 未查到此包，请稍后重试。','Package not found on npm. Retry later.'),
        unavailable:studioText('暂无可安装的稳定版。','No installable stable release yet.'),
      };
      message.textContent = manual ? labels[state] : '';
      showVersion(state === 'newer' ? meta.version : null);
    } catch (error) {
      if (request !== controller) return;
      message.textContent = !manual ? '' : controller.signal.aborted ?
        studioText('检查超时，请重试。','Request timed out. Retry.') : error instanceof SyntaxError ?
        studioText('暂无可安装的稳定版。','No installable stable release yet.') :
        studioText('无法连接 npm，请检查网络后重试。','Unable to reach npm. Check your connection and retry.');
      showVersion(null);
    } finally {
      clearTimeout(timeout);
      if (request === controller) {
        request = null;
        check.disabled = false;
        install.disabled = false;
        position();
      }
    }
  }
  check.addEventListener('click', () => checkVersion(true));
  const monitorButton = make('button', studioText('桌面悬浮窗', 'Monitor'), 'entry monitor-button');
  monitorButton.type = 'button';
  monitorButton.hidden = !updater?.monitor;
  monitorButton.setAttribute('aria-pressed', 'false');
  const monitorStatus = make('p', '', 'footnote monitor-status');
  monitorStatus.setAttribute('role', 'status');
  monitorStatus.hidden = true;
  const monitorSection = make('div', '', 'monitor-section');

  monitorSection.append(promptsButton,petButton, monitorButton, monitorStatus);
  let monitorOwner, monitorActive = false, monitorBusy = false, monitorDisposed = false;
  let desiredMonitor=false;
  const capy=(enabled.pet && guard('pet', () => createCapy({make,openTarget,container:pages.pet,desktop:!!updater?.monitor,sheet:capySheet,saved:()=>workspace?.savedLook(),
    still:()=>reduced()||reducedMotion.matches||(!monitorActive&&!document.hasFocus())||appearance?.saved?.motion==='zen',
    connect(value){desiredMonitor=value;updateMonitorControls();void reconcileMonitor();},
    shortcut(action) {
      if (!enabled.dashboard){openView('overview');return;}
      if (action === 'tasks') openView('tasks');
      else {
        filter = 'all';
        openView('activity','list');
        if (action === 'next') sessions.next(activity,run.key);
      }
    },
    dashboard(edit){
      if(trigger && mode!=='full')dismiss();
      if(!trigger)toggle(sidebar.button);
      if(edit){showSettings('pet');position();}
    },
  }))) || { start(){}, dispose(){}, command(){}, native(){} };
  const closeShelf = workspace && guard('assets',()=>createAssetShelf(pages.theme,make,appearance,workspace,capy));
  const sampleMonitorRun = createRunTracker();
  function updateMonitorControls(text = '') {
    const ordinary=monitorActive&&!capy.enabled;
    monitorButton.textContent=ordinary?studioText('关闭桌面悬浮窗', 'Close monitor'):studioText('桌面悬浮窗', 'Monitor');
    monitorButton.title=capy.enabled?studioText('切换到普通悬浮窗', 'Switch to monitor'):monitorButton.textContent;
    monitorButton.setAttribute('aria-pressed',String(ordinary));
    monitorStatus.textContent = text;
    monitorStatus.hidden = !text;
  }
  function monitorStyle() {
    const value = appearance?.saved;
    const theme = value && appearance.themes[value.theme];
    if (!theme) return;
    const hostMode = document.body.closest('.dark,.light,[data-theme="dark"],[data-theme="light"]');
    const dark = value.mode === 'auto' ? (hostMode ? hostMode.matches('.dark,[data-theme="dark"]') :
      matchMedia('(prefers-color-scheme: dark)').matches) : value.mode === 'dark';
    const colors = ['bg','text','muted','accent','cache'].map(key => theme[key][dark ? 1 : 0]);
    if (!colors.every(color => /^#[0-9a-f]{6}$/i.test(color))) return;
    const motion = reduced() || document.hidden || !document.hasFocus() || reducedMotion.matches || value.effects?.flow === false ? 'zen' : value.motion ?? 'pro';
    return [...colors,motion,signalMode].join('|');
  }
  let sentImage = '';
  async function monitorRequest(action, sample, active = 0) {
    const owner = monitorOwner;
    if (action !== 'sample') sentImage = '';
    const source = sample && capy.custom || '';
    if (!owner) return false;
    const headers = { 'X-T3ZH-Key': updater.token, 'X-T3ZH-Lang':locale?.lang??'zh-CN', 'X-T3ZH-Monitor': owner, 'X-T3ZH-Action': action };
    if (sample) {
      if(capy.enabled)headers['X-T3ZH-Pet']=capy.packet();
      headers['X-T3ZH-Phase'] = sample.phase;
      headers['X-T3ZH-Elapsed'] = sample.elapsed == null ? '-' : String(Math.min(9999999, sample.elapsed));
      headers['X-T3ZH-Active'] = String(Math.min(99999, active));
      const style = monitorStyle();
      if (style) headers['X-T3ZH-Style'] = style;
    }
    try {
      const body = source && sentImage !== source ? await capy.desktopSheet(source) : undefined;
      if (sample && (monitorDisposed || source !== (capy.custom || ''))) return true;
      const response = await fetch('http://127.0.0.1:' + updater.port + '/monitor', {
        method: 'POST', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers, body, signal: AbortSignal.timeout(action === 'open' ? 8000 : 3400), keepalive: action === 'close',
      });
      if (response.ok && sample && !monitorDisposed) sentImage = source;
      const command=response.headers.get('X-T3ZH-Pet');
      if(command&&response.ok&&!monitorDisposed)capy.command(command);
      return response.ok;
    } catch { return false; }
  }
  monitorButton.onclick = () => {
    if(capy.enabled){capy.command('bar');return;}
    desiredMonitor=!monitorActive;
    void reconcileMonitor();
  };
  async function reconcileMonitor() {
    if (monitorBusy || monitorDisposed || desiredMonitor===monitorActive) return;
    monitorBusy = monitorButton.disabled = true;
    if (monitorActive) {
      monitorActive = false;
      await monitorRequest('close');
      capy.native(false);
      updateMonitorControls();
    } else {
      monitorOwner ??= crypto.randomUUID();
      updateMonitorControls(studioText('正在打开桌面悬浮窗…', 'Opening monitor…'));
      const opened = await monitorRequest('open');
      if (!monitorDisposed) {
        monitorActive = opened;
        if(!opened){desiredMonitor=false;void monitorRequest('close');}
        capy.native(opened);
        updateMonitorControls(opened ? '' : studioText('桌面悬浮窗暂不可用，可继续使用应用内浮层。', 'Monitor unavailable. Using in-app overlay.'));
      }
    }
    monitorBusy = monitorButton.disabled = false;
    syncTimer();
    void reconcileMonitor();
  };
  const inbox = createSessionInbox();
  const sessions = createSessionBoard(make,pill,inbox,openTarget,() => { rendered = null; update(); },updateMonitorControls);
  function pushMonitor(sample, state, usage, composer, extra={}) {
    const count = state?.counts;
    const total = (count?.active ?? 0) + (count?.queued ?? 0) + (count?.approval ?? 0) + (count?.input ?? 0);
    const runRecord = sample.runId && composer?.activeThreadRuns?.find?.(item => item.runId === sample.runId);
    const startTime = Date.parse(runRecord?.startedAt), endTime = Date.parse(runRecord?.completedAt ?? runRecord?.endedAt);
    if (Number.isFinite(startTime) && endTime >= startTime) extra.duration = (endTime - startTime) / 1000;
    extra.contextLimit=budget.limit;
    extra.alerts = inbox.collect(state, { ...sample, started:startTime, ended:endTime }, capy.minSeconds);
    if(capy.enabled){
      if(capy.wantsToday){
        const now=new Date(), day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
        const env=insights.find(e=>e.id===composer?.environmentId);
        if(env?.summary?.state==='ready'){
          const entries=env.summary.rows.filter(r=>r.day===day);
          const unique=new Set(entries.map(r=>JSON.stringify([r.provider,r.model])));
          if(entries.length&&unique.size===entries.length&&entries.every(r=>r.validTokens!==false))
            extra.today=entries.reduce((sum,r)=>sum+r.totalTokens,0);
        }
      }
      const recent=runRecord;
      if(recent)extra.recent=({completed:studioText('已完成', 'Completed'),failed:studioText('失败', 'Failed'),interrupted:studioText('已停止', 'Stopped'),cancelled:studioText('已取消', 'Cancelled'),running:studioText('运行中', 'Running')})[recent.status];
      guard('pet', () => capy.sample(sample,count?total:null,usage,extra));
    }
    if(!monitorActive||monitorBusy)return;
    monitorBusy = true;
    void monitorRequest('sample', sample, total).then(ok => {
      monitorBusy = false;
      if (ok)void reconcileMonitor();
      if (!ok && !monitorDisposed) {
        desiredMonitor=monitorActive=false;
        void monitorRequest('close');
        capy.native(false);
        updateMonitorControls(capy.enabled?studioText('桌面连接已断开，已切换到应用内桌宠。重新启用桌宠可重试。', 'Desktop disconnected. Using in-app pet.'):studioText('桌面悬浮窗已关闭或断开。', 'Monitor disconnected.'));
        syncTimer();
      }
    });
  }
  function closeDesktopMonitor() {
    inbox.reset();
    inbox.clear();
    if (!monitorOwner) return;
    monitorDisposed = true;
    monitorActive = false;
    void monitorRequest('close');
    syncTimer();
  }
  footer.append(result, links, official, monitorSection, expand);
  panel.append(heading, settings, views, content, footer);
  root.append(make('style', style + islandCSS + panelCSS(dockWidth)), panel);

  const scrollPositions = new Map();
  let galaxy, agentMode = 'list';
  function closeGalaxy() {
    galaxy?.closeExpanded(false);
    galaxy?.pause();
  }
  let trigger, activeForm, data, activity, tasks = [], insights = [], insightsDays = 7, rendered, scrollKey, chromeKey, sidebarKey, mode = 'full', view = 'overview', fullView = 'overview';
  let docked = false, density = 'normal';
  let preview = false, hoverTimer;
  function leavePreview() {
    clearTimeout(hoverTimer);
    if (preview) hoverTimer = setTimeout(() => {
      if (preview && !root.activeElement) dismiss();
    }, 240);
  }
  for (const button of [inline.button, quotaButton]) {
    button.addEventListener('pointerenter', event => {
      if (composing || event.pointerType !== 'mouse' || (trigger && !preview)) return;
      clearTimeout(hoverTimer);
      if (trigger !== button) hoverTimer = setTimeout(() => toggle(button, true), 150);
    });
    button.addEventListener('pointerleave', leavePreview);
  }
  panelHost.addEventListener('pointerenter', () => clearTimeout(hoverTimer));
  panelHost.addEventListener('pointerleave', leavePreview);
  panelHost.addEventListener('pointerdown', () => { preview = false; });
  function syncDock() {
    docked = Boolean(trigger) && mode === 'full' && innerWidth >= 1100 && Boolean(document.querySelector('body > #root'));
    panelHost.dataset.docked = String(docked);
  }
  function dismiss(restoreFocus = false) {
    root.querySelector('.recap-dialog[open]')?.close();
    closeGalaxy();
    clearMotion();
    showSettings(false);
    clearTimeout(hoverTimer);
    preview = false;
    panelHost.hidden = true;
    trigger?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger?.focus();
    trigger = undefined;
    syncDock();
    if (view === 'tasks') taskBoard?.setEnvironments([]);
    if (view === 'insights') insightsBoard?.setEnvironments([]);
  }
  function position() {
    if (!trigger) return;
    if (docked) {
      panelHost.style.left = '';
      panelHost.style.insetInlineEnd = '0';
      panelHost.style.top = '40px';
      return;
    }
    panelHost.style.insetInlineEnd = '';
    const rect = trigger.getBoundingClientRect();
    const width = panelHost.offsetWidth, height = panelHost.offsetHeight;
    const anchor = mode === 'quick' ? rect.right - width : trigger === sidebar.button ? rect.right + 8 : rect.left;
    panelHost.style.left = Math.max(12, Math.min(anchor, innerWidth - width - 12)) + 'px';
    const anchorTop = mode === 'quick' && activeForm ? activeForm.getBoundingClientRect().top : rect.top;
    const top = anchorTop >= height + 20 ? anchorTop - height - 8 : rect.top >= height + 20 ? rect.top - height - 8 : rect.bottom + 8;
    panelHost.style.top = Math.max(12, Math.min(trigger === sidebar.button ? rect.top : top, innerHeight - height - 12)) + 'px';
  }
  function toggle(button, hovering = false) {
    clearTimeout(hoverTimer);
    if (trigger === button && preview) {
      preview = hovering;
      if (!hovering) panel.focus({ preventScroll: true });
      return;
    }
    if (trigger === button) return dismiss(true);
    dismiss();
    preview = hovering;
    trigger = button;
    mode = button === sidebar.button ? 'full' : 'quick';
    view = mode === 'full' ? fullView : button === quotaButton ? 'quota' : 'overview';
    syncDock();
    trigger.setAttribute('aria-expanded', 'true');
    panelHost.hidden = false;
    update();
    position();
    if (!docked) {
      const above = panelHost.getBoundingClientRect().bottom < button.getBoundingClientRect().bottom;
      panel.style.transformOrigin = above ? 'bottom right' : 'top right';
      playMotion('panel', panel, [{ opacity: .4, transform: 'translateY(' + (above ? 6 : -6) + 'px) scale(.97)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' }], 340);
      const orb = panel.querySelector('.context-gauge svg');
      if (mode === 'quick' && orb) playMotion('orb', orb, [{ scale: .76, opacity: .45 }, { scale: 1, opacity: 1 }], 410);
    }
    if (!hovering) panel.focus({ preventScroll: true });
  }
  const onPointer = event => {
    if (event.target.closest?.('dialog[data-t3code-poster]')) return;
    const nodes = event.composedPath();
    if (trigger && !docked && !nodes.includes(panelHost) && !nodes.includes(trigger)) dismiss();
  };
  const onKey = event => {
    if (event.isComposing || composing || event.target.closest?.('dialog[data-t3code-poster]')) return;
    if (root.querySelector('.recap-dialog[open]')) return;
    if (event.key === 'Escape' && galaxy?.closeExpanded()) {
      event.stopPropagation();
      return;
    }
    if (event.key === 'Escape' && trigger && (!docked || event.composedPath().includes(panelHost))) {
      event.stopPropagation();
      if (!settings.hidden) {
        const opener=triggers[activePage];
        showSettings(false);
        position();
        opener?.focus();
        return;
      }
      dismiss(!preview);
    }
  };
  function emptyBox(text) {
    const box = make('div', '', 'empty-state');
    box.append(icon('empty'), make('p', text));
    return box;
  }
  function pill(text, tone) {
    const badge = make('span', text, 'pill-badge');
    if (tone && tone !== 'normal') badge.dataset.tone = tone;
    return badge;
  }
  function list(rows) {
    const dl = make('dl', '', 'kv-list');
    for (const [label, value] of rows) dl.append(make('dt', label), make('dd', value));
    return dl;
  }
  function trend(points, firstLabel) {
    const wrap = make('div', '', 'chart-wrap');
    const grid = make('div', '', 'chart-grid');
    grid.setAttribute('aria-hidden', 'true');
    grid.append(make('span'), make('span'), make('span'));
    const chart = make('div', '', 'chart');
    const detail = make('div', '', 'trend-detail');
    const axis = make('div', '', 'day-axis');
    const legend = make('div', '', 'chart-legend');
    const series = [
      ['uncached', firstLabel, 'seg-uncached'], ['cached', studioText('缓存读取', 'Cache reads'), 'seg-cached'], ['output', studioText('输出', 'Output'), 'seg-output'],
    ];
    for (const [, label, cls] of series) {
      const item = make('span');
      item.append(make('span', '', 'legend-dot ' + cls), label);
      legend.append(item);
    }
    const peak = Math.max(1, ...points.map(p => (p.uncached ?? 0) + (p.cached ?? 0) + (p.output ?? 0)));
    points.forEach((point, index) => {
      const column = make('button', '', 'column');
      column.type = 'button';
      column.tabIndex = index === points.length - 1 ? 0 : -1;
      column.dataset.focusKey = 'chart-' + point.id;
      column.onkeydown = event => {
        const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: points.length - 1 }[event.key];
        if (target == null) return;
        event.preventDefault();
        chart.children[target]?.focus({ preventScroll: true });
      };
      const values = series.map(([key, label]) => label + ' ' + format(integer, point[key])).join(' · ');
      const info = point.heading + '\n' + values;
      column.setAttribute('aria-label', info);
      const inspect = () => { detail.textContent = info; };
      column.onpointerenter = column.onclick = inspect;
      column.onfocus = () => {
        chart.querySelector('[tabindex="0"]').tabIndex = -1;
        column.tabIndex = 0;
        inspect();
      };
      if (index === points.length - 1) inspect();
      for (const [key, , cls] of series) {
        if (!(point[key] > 0)) continue;
        const bar = make('span', '', cls);
        bar.style.height = (point[key] / peak * 100).toFixed(2) + '%';
        column.append(bar);
      }
      chart.append(column);
      if (index === 0 || index === points.length - 1 || (points.length >= 5 && index === Math.floor(points.length / 2))) {
        axis.append(make('span', point.tick));
      }
    });
    wrap.append(grid, chart);
    return [make('p', studioText('单位 Token · 聚焦图表后用方向键查看', 'Tokens · Focus chart and use arrow keys'), 'footnote'), wrap, axis, legend, detail];
  }

  function renderHistory(history) { drawHistory(history, content, emptyBox, percent, make, icon, pill, trend, format, integer); }
  let filter='all';
  function sessionFilters() {
    const group=make('div','','choices');
    for(const [key,label] of [['all',studioText('全部','All')],['pins',studioText('收藏','Pinned')],['pending',studioText('待处理','Pending')],['running',studioText('在途','Running')],['failed',studioText('报错','Failed')],['completed',studioText('已完成','Done')]]){
      const button=make('button',label,'entry');
      button.type='button';
      button.dataset.focusKey='filter-'+key;
      button.setAttribute('aria-pressed',String(key===filter && view==='activity'));
      button.onclick=()=>{filter=key;if(agentMode!=='board')agentMode='list';closeGalaxy();view=fullView='activity';update();};
      group.append(button);
    }
    content.append(group);
  }
  function openView(page, section) {
    if (trigger && mode !== 'full') dismiss();
    if (!settings.hidden) showSettings(false);
    if (section) { agentMode = section; closeGalaxy(); }
    view = fullView = page;
    if (!trigger) toggle(sidebar.button);
    else { update(); panel.focus({preventScroll:true}); }
  }
  function openTarget(key, recordId, pendingOnly = false) {
    const record = inbox.records.find(item => item.id === recordId);
    if (record) record.read = true;
    if (key === 'inbox') { openView('activity','inbox'); content.scrollTop = 0; return; }
    // Only activate a live, exact host link. Never synthesize a document navigation.
    let target;
    try { target = readActivity(sidebar.host.parentElement,false,true)?.sessions?.get(key); } catch {}
    if (target && (!pendingOnly || ['approval','input'].includes(target.status)) && [target.environmentId,target.id].every(id => /^[A-Za-z0-9_-]+$/.test(id))) {
      const href = '/' + target.environmentId + '/' + target.id;
      if (location.pathname === href) {
        updateMonitorControls(studioText('已在当前会话。','Already in this session.'));
        update();
        return;
      }
      const link = [...sidebar.host.parentElement.querySelectorAll('a')].find(node =>
        node.pathname === href && node.protocol === location.protocol && node.host === location.host && !node.target);
      if (link) {
        updateMonitorControls();
        link.click();
        link.focus();
        update();
        return;
      }
    }
    if (recordId != null || !key) openView('activity','inbox');
    else if (!trigger) openView('activity','list');
    else update();
    updateMonitorControls(studioText('会话已不可用，请在侧栏确认会话仍可见。','Session unavailable. Check that it is visible in the sidebar.'));
  }
  function renderInbox(meta) {
    const card = make('section','','bento-card');
    const header = make('div','','card-head');
    const unread = inbox.records.filter(item => !item.read).length;
    const clear = make('button',studioText('清空记录','Clear history'),'entry');
    clear.type = 'button';
    clear.dataset.focusKey = 'clear-history';
    clear.disabled = !inbox.records.length;
    clear.onclick = () => { inbox.clear(); update(); root.querySelector('[data-focus-key="agent-inbox"]')?.focus(); };
    header.append(pill(unread + studioText(' 条未读',' unread')),clear);
    card.append(header,make('p',studioText('仅保留本窗口最近 50 条，刷新清空。','Last 50 in this window. Cleared on reload.'),'footnote'));
    if (!inbox.records.length) card.append(emptyBox(studioText('本窗口暂未记录到提醒。','No alerts in this window yet.')));
    const items = make('ul','','agent-list');
    for (const item of inbox.records) {
      const row = activity?.sessions?.get(item.key);
      const info = meta[item.status];
      const line = make('li'), text = make('div','','agent-text');
      const mark = make('span','','agent-icon');
      mark.dataset.tone = info.tone;
      mark.append(icon(({failed:'close',completed:'context'})[item.status] ?? item.status));
      const button = make('button',row?.title || studioText('会话不可用','Session unavailable'),'session-link');
      button.type = 'button';
      button.dataset.focusKey = 'alert-' + item.id;
      button.title = button.textContent;
      button.onclick = () => openTarget(item.key,item.id);
      const minutes = Math.max(0,Math.floor((Date.now()-item.time)/60000));
      const relative = minutes ? minutes + studioText(' 分钟前','m ago') : studioText('刚刚','Just now');
      const time = make('small',(item.observed ? studioText('观察于 ','Seen ') : '') + relative);
      time.title = new Date(item.time).toLocaleString();
      const current = !row ? studioText('当前状态未知','Current state unknown') :
        row.status === item.status ? '' : ['idle','failed','completed'].includes(row.status) ?
          studioText('当前已结束','Now ended') : studioText('当前 · ','Now · ') + meta[row.status].label;
      text.append(pill((item.read ? '' : '● ') + info.label,info.tone),button,time);
      if (current) text.append(make('small',current));
      line.append(mark,text);
      items.append(line);
    }
    card.append(items);
    content.append(card);
  }
  function renderActivity() {
    const meta = {
      approval: { label: studioText('等待审批', 'Approval'), tone: 'urgent' },
      input: { label: studioText('等待输入', 'Input needed'), tone: 'warn' },
      active: { label: studioText('运行中', 'Running'), tone: 'ok' },
      queued: { label: studioText('排队中', 'Queued'), tone: 'normal' },
    };
    Object.assign(meta,{failed:{label:studioText('报错','Failed'),tone:'urgent'},completed:{label:studioText('已完成','Done'),tone:'ok'}});
    const switcher = make('div', '', 'galaxy-toolbar');
    switcher.setAttribute('role', 'group');
    switcher.setAttribute('aria-label', studioText('Agent 视图', 'Agent view'));
    for (const [section,label] of [['list',studioText('列表','List')],['board',studioText('看板','Board')],['galaxy',studioText('星系','Galaxy')],
      ['inbox',studioText('最近提醒','Recent alerts')]]) {
      const button = make('button',label,'entry');
      button.type = 'button';
      button.dataset.focusKey = 'agent-' + section;
      button.setAttribute('aria-pressed', String(agentMode === section));
      button.onclick = () => {
        if (agentMode === section) return;
        closeGalaxy();
        filter = 'all';
        agentMode = section;
        update();
        content.scrollTop = 0;
      };
      switcher.append(button);
    }
    content.append(switcher);
    if (agentMode === 'inbox') return renderInbox(meta);
    if (!activity) {
      closeGalaxy();
      content.append(emptyBox(studioText('当前桌面尚未提供可读取的会话状态。','Session status unavailable.')));
      return;
    }
    const next = make('button',studioText('下一个待处理','Next pending'),'entry');
    next.type = 'button';
    next.dataset.focusKey = 'next-session';
    next.disabled = !(activity.counts.approval + activity.counts.input);
    next.onclick = () => sessions.next(activity,run.key);
    switcher.append(next);
    if (agentMode !== 'galaxy') sessionFilters();
    if (agentMode === 'galaxy') {
      const rows = activity.topology ?? activity.rows;
      if (!rows.length) {
        closeGalaxy();
        galaxy?.dispose();
        galaxy = undefined;
        content.append(emptyBox(studioText('当前没有运行中或等待处理的会话。', 'No active or pending sessions.')));
        return;
      }
      galaxy ??= createAgentGalaxy(make, meta, () => effectEnabled('particles') &&
        !reducedMotion.matches && !document.hidden && document.hasFocus());
      content.append(galaxy.card);
      galaxy.update(rows);
      return;
    }
    const kpiRow = make('div', '', 'kpi-row');
    for (const [key,count] of Object.entries(activity.counts)) {
      const info = meta[key];
      const box = make('div', '', 'kpi-box');
      if (count) box.dataset.status = key;
      const label = make('span', '', 'kpi-label');
      const dot = make('span', '', key === 'active' && count > 0 ? 'status-dot pulse-dot' : 'status-dot');
      if (info.tone !== 'normal') dot.dataset.tone = info.tone;
      label.append(dot, info.label);
      box.append(label, make('strong', integer.format(count)));
      kpiRow.append(box);
    }
    content.append(kpiRow);
    const statesByFilter={pending:['approval','input'],running:['active','queued'],failed:['failed'],completed:['completed']};
    meta.idle = { label:studioText('空闲','Idle'), tone:'normal' };
    const visibleRows = [...activity.sessions.values()].filter(row => {
      if (filter === 'pins') return sessions.isPinned(row);
      if (filter !== 'all') return statesByFilter[filter]?.includes(row.status);
      if (sessions.isPinned(row)) return true;
      return agentMode === 'board' ? Object.hasOwn(activity.counts,row.status) : row.status !== 'idle';
    });
    if (!visibleRows.length) {
      content.append(emptyBox(studioText('当前没有运行中或等待处理的会话。', 'No active or pending sessions.')));
      return;
    }
    if (agentMode === 'board') { content.append(sessions.board(visibleRows,meta)); return; }
    for (const [title, states] of [[studioText('收藏置顶','Pinned'),null],[studioText('需要你处理', 'Needs attention'), ['approval', 'input']], [studioText('执行队列', 'Queue'), ['active', 'queued']], [studioText('结果','Results'),['failed','completed']]]) {
      const rows = states ? states.flatMap(status => visibleRows.filter(row => row.status === status && !sessions.isPinned(row))) : visibleRows.filter(sessions.isPinned);
      if (!rows.length) continue;
      const card = make('div', '', 'bento-card');
      const head = make('div', '', 'card-head');
      head.append(make('span', title, 'card-title'), pill(rows.length + studioText(' 个会话', ' sessions')));
      const items = make('ul', '', 'agent-list');
      for (const task of rows) {
        const info = meta[task.status];
        const line = make('li');
        const mark = make('span', '', 'agent-icon');
        mark.dataset.tone = info.tone;
        mark.append(icon(shapes[task.status]?task.status:'active'));
        const text = make('div', '', 'agent-text');
        const canOpen = [task.id, task.environmentId].every(id => /^[A-Za-z0-9_-]+$/.test(id));
        const name = make(canOpen ? 'a' : 'span', task.title);
        name.title = task.title;
        if (canOpen) {
          name.onclick = event => { event.preventDefault(); openTarget(JSON.stringify([task.environmentId,task.id])); };
          name.href = '/' + encodeURIComponent(task.environmentId) + '/' + encodeURIComponent(task.id);
          name.dataset.focusKey = JSON.stringify(['agent', task.environmentId, task.id]);
        }
        text.append(name, make('small', task.project + ' · ' + task.environment));
        line.append(mark, text, pill(info.label, info.tone),sessions.pin(task));
        items.append(line);
      }
      card.append(head, items);
      content.append(card);
    }
  }
  function quotaPeriod(window) {
    if (window.durationMinutes && window.durationMinutes < 1440) {
      return window.durationMinutes % 60 === 0 ? window.durationMinutes / 60 + 'h' : window.durationMinutes + 'm';
    }
    if (window.kind === 'weekly' || /^(?:每周|周额度|week(?:ly)?\b)/i.test(window.label)) return studioText('周', 'Week');
    if (/^(?:会话|session\b)/i.test(window.label)) return studioText('会话', 'Session');
    if (window.kind === 'monthly' || /^(?:月额度|month(?:ly)?\b)/i.test(window.label)) return studioText('月', 'Month');
    const hours = /^(\d+(?:\.\d+)?)\s*(?:hours?\b|h\b|小时)/i.exec(window.label);
    return hours ? hours[1] + 'h' : window.kind === 'session' ? studioText('短周期', 'Short') : studioText('额度', 'Quota');
  }
  function countdown(current, resetsAt) {
    const end = Date.parse(resetsAt);
    if (!Number.isFinite(end)) return '';
    let minutes = Math.ceil((end - current) / 60000);
    if (minutes <= 0) return studioText('已到重置时间，等待供应商更新', 'Waiting for provider');
    const days = Math.floor(minutes / 1440);
    minutes %= 1440;
    const hours = Math.floor(minutes / 60);
    minutes %= 60;
    const parts = [days && days + studioText('天', 'd'), hours && hours + studioText('小时', 'h'), minutes && minutes + studioText('分钟', 'm')].filter(Boolean);
    return parts.slice(0, 2).join(' ') + studioText('后重置', ' until reset');
  }
  function renderInline() {
    const value = data ?? {};
    const limits = value.quota ?? [];
    const tightest = [...limits].sort((a, b) => a.remaining - b.remaining)[0];
    const regular = [
      ['context', studioText('上下文', 'Context'), value.contextRate, percent, usageTone(value.contextRate), null],
      ['tokens', 'Token', value.total, compact, 'normal', null],
      ['cache', studioText('缓存', 'Cache'), value.cacheRate, percent, cacheTone(value.cacheRate), null],
    ].filter(([, , amount]) => amount != null);
    const compactMode = collapsed || density === 'narrow' || Boolean(run.label);
    const visibleLimits = !compactMode && density === 'normal'
      ? [...new Set([limits[0], tightest, limits[1]])].filter(Boolean).slice(0, 2)
      : [tightest].filter(Boolean);
    const quotaMetrics = visibleLimits.map(limit => ['quota', quotaPeriod(limit), limit.remaining, percent, quotaTone(limit.remaining)]);
    const elapsed = run.elapsed != null && ['active','thinking','output','agents','command'].includes(run.phase) &&
      !collapsed && density !== 'narrow' ? run.elapsed : null;
    const warning = usageWarning(value,budget.limit);
    const badgeKey = JSON.stringify([warning, run.key, run.runId, run.phase, run.label, elapsed, density, collapsed, regular, limits]);
    if (badgeKey === chromeKey) return;
    const oldWidth = inline.button.offsetWidth;
    const animate = chromeKey != null;
    chromeKey = badgeKey;
    setIslandPhase(strip, run.phase);
    strip.toggleAttribute('data-collapsed', collapsed);
    island.start(run, value.contextRate, usageTone(value.contextRate));
    const contextLabels = regular.map(([, name, amount, printer]) => name + ' ' + printer.format(amount));
    const quotaLabels = limits.map(limit => limit.label + studioText('剩余 ', 'Remaining ') + percent.format(limit.remaining));
    const description = [studioText('上下文与缓存', 'Context and cache'), run.label, ...contextLabels].filter(Boolean).join('，');
    inline.button.setAttribute('aria-label', description);
    quotaButton.setAttribute('aria-label', [studioText('供应商额度', 'Provider quota'), ...quotaLabels].join('，'));
    const slots = [];
    if (run.label && (!collapsed || ['input','approval','failed'].includes(run.phase))) {
      slots.push(make('span', run.label, 'phase-label'));
      if (elapsed != null) slots.push(make('span', elapsed < 60 ? elapsed + 's' :
        Math.floor(elapsed / 60) + ':' + String(elapsed % 60).padStart(2, '0'), 'elapsed'));
    } else if (!collapsed) {
      const metrics = compactMode ? regular.filter(([key]) => key === 'context') : regular;
      if (!metrics.some(([key]) => key === 'context')) slots.push(make('b', '—'));
      slots.push(...metrics.map(makeChip));
    }
    // Keep the SVG attached so timer updates never restart the orbit or progress transition.
    if (island.core.parentNode !== inline.button) inline.button.replaceChildren(island.core);
    while (island.core.nextSibling) island.core.nextSibling.remove();
    inline.button.title = warning;
    if (warning) {
      inline.button.setAttribute('aria-label', description+' · '+warning);
      slots.push(make('b','⚠','warn'));
    }
    inline.button.append(...slots);
    quotaButton.replaceChildren(...(quotaMetrics.length ? quotaMetrics : [['quota']]).map(makeChip));
    island.finish(inline.button, oldWidth, animate);
  }
  function makeChip([name, label, amount, printer, tone]) {
    const chip = make('span', '', 'metric');
    chip.dataset.kind = name;
    if (tone && tone !== 'normal') chip.dataset.tone = tone;
    chip.setAttribute('aria-hidden', 'true');
    if (name !== 'context') chip.append(icon(name));
    if (label && !(name === 'quota' && (density !== 'normal' || run.label))) chip.append(make('small', label));
    const number = make('b', amount == null ? '—' : printer.format(amount));
    chip.append(number);
    island.number(number, name + ':' + label, amount, printer);
    return chip;
  }
  let renderReports;
  function renderInsights() {
    if (!insightsBoard || !aggregateInsights) {
      content.append(emptyBox(studioText('当前桌面构建未适配全局洞察数据。', 'Insights unavailable.')));
      return;
    }
    const rangeBar = make('div', '', 'range-bar');
    const rangeTitle = make('span', studioText('统计周期', 'Period'), 'footnote');
    const rangeTabs = make('div', '', 'range-tabs');
    rangeTabs.setAttribute('role', 'group');
    rangeTabs.setAttribute('aria-label', studioText('洞察时间范围', 'Range'));
    for (const span of [1, 7, 30]) {
      const btn = make('button', studioText('近 ', 'Last ') + span + studioText(' 天', ' d'), 'range-btn');
      btn.type = 'button';
      btn.dataset.focusKey = 'range-' + span;
      btn.setAttribute('aria-pressed', String(insightsDays === span));
      btn.addEventListener('click', () => {
        if (insightsDays !== span) { insightsDays = span; update(); }
      });
      rangeTabs.append(btn);
    }
    rangeBar.append(rangeTitle, rangeTabs);
    const calendarTabs = make('div', '', 'galaxy-toolbar');
    calendarTabs.setAttribute('role', 'group');
    calendarTabs.setAttribute('aria-label', studioText('热力图统计周期', 'Heat map period'));
    const calendarPeriods = { month:studioText('本月', 'Month'), year:studioText('今年', 'Year'), 'last-year':studioText('去年', 'Last year') };
    for (const [period, label] of Object.entries(calendarPeriods)) {
      const button = make('button', label, 'entry');
      button.type = 'button';
      button.dataset.focusKey = 'range-' + period;
      button.setAttribute('aria-pressed', String(insightsDays === period));
      button.onclick = () => { if (insightsDays !== period) { insightsDays = period; update(); } };
      calendarTabs.append(button);
    }
    const periodLabel = calendarPeriods[insightsDays] ?? studioText('近 ', 'Last ') + insightsDays + studioText(' 天', ' d');
    content.append(rangeBar, calendarTabs);

    const summary = aggregateInsights(insights);
    if (summary.state === 'loading') {
      content.append(emptyBox(studioText('正在读取', 'Loading') + periodLabel + studioText('全局用量…', 'usage…')));
      return;
    }
    if (summary.state !== 'ready') {
      content.append(emptyBox(summary.state === 'empty' ? studioText('暂无可读取的环境。', 'No environments.') : studioText('当前环境暂未提供全局用量数据。', 'No usage data.')));
      return;
    }
    if ([1,7].includes(insightsDays)) {
      const ready=insights.filter(x=>x.summary?.state==='ready').map(x=>x.summary);
      const rows=ready.flatMap(x=>x.rows);
      const report={...summary};
      for(const field of ['sessions','costUsd','cacheSavingsUsd','totalTokens']){
        if(!rows.length||rows.some(row=>row.missing?.includes(field)||field==='totalTokens'&&row.validTokens===false))report[field]=null;
      }
      const markdown=usageMarkdown(report,ready[0]?.days??rows.map(x=>x.day));
      const bar=make('div','','choices');
      const copy=make('button',studioText('复制摘要','Copy summary'),'entry');
      const download=make('button',studioText('下载 Markdown','Save Markdown'),'entry');
      copy.type=download.type='button';
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(markdown);copy.textContent=studioText('已复制','Copied');}
        catch{copy.textContent=studioText('复制失败，请下载','Use download');}
      };
      download.onclick=()=>{
        const link=make('a');
        link.href=URL.createObjectURL(new Blob([markdown],{type:'text/markdown'}));
        link.download='studio-'+insightsDays+'d.md';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),2000);
      };
      bar.append(copy,download);content.append(bar);
    }
    if (summary.environmentCount < insights.length) {
      const excluded = insights.filter(env => env.summary?.state !== 'ready').map(env => env.label || env.id);
      content.append(make('p', studioText('已汇总 ', 'Included ') + summary.environmentCount + ' / ' + insights.length +
        studioText(' 个环境，未计入：', ' environments. Excluded') + excluded.join('、'), 'coverage'));
    }
    const sourceRows=insights.flatMap(env=>env.summary?.rows??[]);
    const complete=key=>sourceRows.length>0&&sourceRows.every(row=>!row.missing?.includes(key));
    const knownTokens=sourceRows.length>0&&sourceRows.every(row=>row.validTokens!==false);
    const kpiGrid = make('div', '', 'insights-grid');
    const kpis = [
      ['tokens', periodLabel + studioText('费用', 'Cost'), complete('costUsd') ? currency.format(summary.costUsd) : studioText('未计价', 'Unpriced'), 'normal',
        summary.environmentCount > 1 ? summary.environmentCount + studioText(' 个环境汇总', ' environments') : studioText('按本地记录汇总', 'Local records')],
      ['cache', studioText('缓存已省', 'Savings'), complete('cacheSavingsUsd') ? currency.format(summary.cacheSavingsUsd) : '—',
        summary.cacheSavingsUsd > 0 ? 'ok' : 'normal',
        summary.cacheRate != null ? studioText('全局命中 ', 'Hit rate ') + percent.format(summary.cacheRate) : studioText('暂无缓存统计', 'No cache data')],
      ['insights', studioText('累计 Token', 'Tokens'), knownTokens ? compact.format(summary.totalTokens) : '—', 'normal',
        integer.format(summary.records) + studioText(' 次请求 · ', ' requests · ') + integer.format(summary.sessions) + studioText(' 会话', ' Session')],
      ['cache', studioText('缓存命中率', 'Cache hit rate'), summary.cacheRate != null ? percent.format(summary.cacheRate) : studioText('未上报', 'Unavailable'),
        cacheTone(summary.cacheRate), studioText('缓存读取 ', 'Cache reads ') + compact.format(summary.cached)],
    ];
    for (const [iconName, label, val, tone, sub] of kpis) {
      const tile = make('div', '', 'usage-tile');
      if (tone && tone !== 'normal') tile.dataset.tone = tone;
      const cap = make('span', '', 'tile-label');
      cap.append(icon(iconName), label);
      tile.toggleAttribute('data-long-value', String(val).length > 10);
      tile.append(cap, make('strong', val), make('span', sub, 'tile-sub'));
      kpiGrid.append(tile);
    }
    content.append(kpiGrid);
    const days=summary.daily.filter(day=>day.reported&&!day.tokensUnknown);
    if(days.length>=2){
      const a=days.at(-2),b=days.at(-1),delta=b.totalTokens-a.totalTokens;
      content.append(make('p',a.day+' → '+b.day+' · '+(delta>0?'+':'')+integer.format(delta)+' Token','coverage'));
    }
    const ranges=new Set(summary.daily.map(day=>day.day));
    const measured=[],observed=[];
    for(const row of activity?.recent??[]){
      const key=JSON.stringify([row.environmentId,row.id]);
      const label=(row.projectId?row.project+' · ':'')+row.title;
      if(['completed','failed'].includes(row.status)&&Number.isFinite(row.started)&&row.ended>=row.started&&row.ended<=Date.now()){
        const end=new Date(row.ended);
        const day=[end.getFullYear(),String(end.getMonth()+1).padStart(2,'0'),String(end.getDate()).padStart(2,'0')].join('-');
        if(ranges.has(day))measured.push([label,row.ended-row.started]);
      } else if(row.status==='active'&&Number.isFinite(inbox.since(key))&&insightsDays!=='last-year'){
        observed.push([label,Math.max(0,Date.now()-inbox.since(key))]);
      }
    }
    const ranking=make('section','','bento-card');
    ranking.append(make('strong',studioText('会话最近一轮耗时','Latest run per session')));
    for(const [items,caption] of [[measured,studioText('所选期间结束','Ended in period')],[observed,studioText('当前运行 · 连续观察','Active now · observed')]]){
      if(!items.length)continue;
      ranking.append(make('p',caption,'footnote'));
      ranking.append(list(items.sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,ms])=>
        [name,Math.floor(ms/60000)+'m '+Math.floor(ms/1000%60)+'s'])));
    }
    if(!measured.length)ranking.append(make('p',studioText('期间内无可核实起止时间的结果。','No confirmed start/end pairs.'),'footnote'));
    content.append(ranking);

    if (insightsDays === 30 || !Number.isInteger(insightsDays)) {
      renderReports ??= createInsightReports(make, integer, showReportPoster, () => effectEnabled('flow'));
      content.append(...renderReports(summary, insightsDays));
    }
    if (summary.daily.length && Number.isInteger(insightsDays)) {
      const trendCard = make('div', '', 'bento-card');
      const head = make('div', '', 'card-head');
      const cardTitle = make('span', '', 'card-title');
      cardTitle.append(icon('insights'), studioText('近 ', 'Last ') + insightsDays + studioText(' 天用量趋势', ' day trend'));
      head.append(cardTitle, pill(summary.daily.length + studioText(' 天', ' d')));
      trendCard.append(head);

      const points = summary.daily.map(day => ({
        ...day, id: day.day, tick: day.day.slice(5).replace('-', '/'),
        ...(day.reported === false || day.tokensUnknown ? { uncached: null, cached: null, output: null } : {}),
        heading: day.reported === false || day.tokensUnknown ? day.day + studioText(' · 无返回记录', ' · No records') : day.day + ' · ' + integer.format(day.totalTokens) + ' Token · ' +
          (day.costUsd > 0 ? currency.format(day.costUsd) : studioText('未计价', 'Unpriced')) + ' · ' + integer.format(day.records) + studioText(' 次请求', ' requests'),
      }));
      trendCard.append(...trend(points, studioText('未缓存/写入', 'Uncached/write')));
      content.append(trendCard);
    }

    const modelCard = make('div', '', 'bento-card');
    const modelHead = make('div', '', 'card-head');
    const modelTitle = make('span', '', 'card-title');
    modelTitle.append(icon('tokens'), studioText('按模型用量分布', 'By model'));
    modelHead.append(modelTitle, pill(summary.models.length + studioText(' 模型', ' Model')));
    modelCard.append(modelHead);
    if (!summary.models.length) {
      modelCard.append(make('p', periodLabel + studioText('暂无模型用量记录。', 'No model records.')));
    } else {
      const listEl = make('div', '', 'model-list');
      for (const item of summary.models) {
        const row = make('div', '', 'model-row');
        const rowHead = make('div', '', 'model-row-head');
        const idWrap = make('div', '', 'model-row-id');
        const nameEl = make('span', item.model, 'model-name');
        nameEl.title = item.model;
        idWrap.append(nameEl, make('span', item.provider, 'provider-tag'));
        const valText = (item.costUsd > 0 ? currency.format(item.costUsd) + ' · ' : '') + compact.format(item.totalTokens);
        rowHead.append(idWrap, make('span', valText, 'model-row-val'));
        const meter = make('div', '', 'meter'), fill = make('span');
        meter.setAttribute('aria-hidden', 'true');
        fill.style.width = (item.share * 100).toFixed(1) + '%';
        meter.append(fill);
        const meta = make('div', '', 'model-row-meta');
        const left = studioText('占比 ', 'Share ') + percent.format(item.share) + (item.cacheRate != null ? studioText(' · 缓存 ', ' · Cache ') + percent.format(item.cacheRate) : '');
        meta.append(make('span', left), make('span', integer.format(item.records) + studioText(' 次请求', ' requests')));
        const price=make('small',studioText('预估费用 ','Est. cost ')+(item.unpriced?'—':currency.format(item.costUsd))+
          studioText(' · 缓存已省 ',' · Saved ')+(item.savingsUnknown?'—':currency.format(item.cacheSavingsUsd)),'footnote');
        row.append(rowHead, meter, meta,price);
        listEl.append(row);
      }
      modelCard.append(listEl);
    }
    content.append(modelCard);
  }
  let gauge, signalMode = 'wave';
  const signalKey = 't3code-enhance:signal-mode';
  try {
    const stored = localStorage.getItem(signalKey);
    if (['wave','bars','pulse'].includes(stored)) signalMode = stored;
  } catch { /* Keep the default when storage is disabled. */ }
  function activitySignal() {
    const card = make('section', '', 'bento-card');
    const heading = make('div', '', 'card-head');
    const label = make('span', '', 'card-title');
    label.append(icon('insights'), studioText('活动动画', 'Activity'));
    heading.append(label, pill(run.label || studioText('待机', 'Idle')));
    const controls = make('div', '', 'signal-modes');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', studioText('活动动画样式', 'Activity style'));
    const stage = make('div', '', 'signal-stage');
    stage.setAttribute('aria-hidden', 'true');
    stage.toggleAttribute('data-active', ['active','thinking','output','agents','command'].includes(run.phase));
    function draw() {
      stage.replaceChildren();
      stage.dataset.mode = signalMode;
      for (const button of controls.children) {
        button.setAttribute('aria-pressed', String(button.value === signalMode));
      }
      if (signalMode === 'bars') {
        for (let i = 0; i < 28; i++) {
          const bar = make('i');
          bar.style.setProperty('--height', (18 + 69 * Math.abs(Math.sin(i * .62) * Math.cos(i * .17))) + '%');
          bar.style.setProperty('--delay', -(i % 7) * .18 + 's');
          stage.append(bar);
        }
        return;
      }
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 320 68');
      svg.setAttribute('preserveAspectRatio', 'none');
      const path = signalMode === 'pulse'
        ? 'M0 34H47l8-3 7 3h21l10-8 9 14 12-34 11 53 12-25h35l10-5 8 5h27l10-8 8 13 13-30 12 46 12-21h48'
        : 'M0 33C18 33 25 20 43 20S75 52 94 52 115 12 137 12 159 54 181 54 204 23 222 23 246 43 263 43 290 27 320 32';
      for (const echo of [true,false]) {
        const line = document.createElementNS(ns, 'path');
        line.setAttribute('d', path);
        if (echo) {
          line.classList.add('echo');
          line.setAttribute('transform', 'translate(0 6)');
        }
        svg.append(line);
      }
      stage.append(svg);
    }
    for (const [key, text] of [['wave',studioText('波形', 'Wave')], ['bars',studioText('频谱', 'Bars')], ['pulse',studioText('脉冲', 'Pulse')]]) {
      const button = make('button', text, 'entry');
      button.type = 'button';
      button.value = key;
      button.dataset.focusKey = 'signal-' + key;
      button.onclick = () => {
        signalMode = key;
        try { localStorage.setItem(signalKey,key); } catch { /* Window-local selection. */ }
        draw();
      };
      controls.append(button);
    }
    draw();
    card.append(heading, controls, stage, make('p', studioText('生成速率暂无数据 · 波形仅表示活动状态', 'Speed unavailable · Activity only'), 'footnote'));
    return card;
  }

  function render() {
    const value = data ?? {};
    panel.dataset.mode = mode;
    const contextOnly = mode === 'quick' && view === 'overview';
    title.textContent = mode === 'full' ? studioText('星空驾驶舱', 'Dashboard') : contextOnly ? studioText('上下文与缓存', 'Context and cache') : studioText('供应商额度', 'Provider quota');
    panel.setAttribute('aria-label', title.textContent);
    brandIcon.replaceChildren(icon(mode === 'full' ? 'dashboard' : contextOnly ? 'context' : 'quota'));
    syncUpdateVisibility();
    clearSpotlight();
    content.replaceChildren();
    views.style.setProperty('--view-index', Math.max(0, ['overview','history','insights','activity','tasks'].indexOf(view)));
    overviewButton.setAttribute('aria-pressed', String(view === 'overview'));
    historyButton.setAttribute('aria-pressed', String(view === 'history'));
    insightsButton.setAttribute('aria-pressed', String(view === 'insights'));
    activityButton.setAttribute('aria-pressed', String(view === 'activity'));
    tasksButton.setAttribute('aria-pressed', String(view === 'tasks'));
    if(!enabled.dashboard){
      content.append(emptyBox(studioText('驾驶舱已暂停，可在外观 → 模块管理中重新启用。','Dashboard paused. Enable in Appearance → Modules.')));
      return;
    }
    if (view === 'insights') {
      renderInsights();
      return;
    }
    if (view === 'tasks') {
      sessionFilters();
      renderTasks(make, icon, content, taskBoard, tasks, pill, emptyBox);
      return;
    }
    if (view !== 'activity') closeGalaxy();
    if (view === 'activity') {
      renderActivity();
      return;
    }
    if (!data) {
      if (view === 'overview' && mode === 'full' && activeForm) content.append(activitySignal());
      content.append(emptyBox(!knownUsageBuild ? studioText('此桌面构建尚未适配会话用量。', 'Usage unavailable on this build.') :
        activeForm ? studioText('当前会话暂无可用的用量数据。', 'No usage available.') : studioText('打开一个会话以查看用量。', 'Open a session to see usage.')));
      return;
    }
    if (view === 'history') {
      renderHistory(value.history ?? []);
      return;
    }
    if (value.model) {
      const bar = make('div', '', 'model-bar');
      const badge = make('div', '', 'model-pill');
      badge.title = value.model;
      badge.append(make('span', '', 'dot'), make('span', value.model));
      bar.append(badge);
      content.append(bar);
    }
    if(view==='overview' && mode==='full' && budget.description)content.append(make('p',budget.description,'coverage'));
    if (view === 'overview') {
      const warning=usageWarning(value,budget.limit);
      if(warning)content.append(make('p','⚠ '+warning,'bento-card'));
      gauge ??= createContextGauge();
      const contextCard=gauge(value, usageTone(value.contextRate), compact, percent, integer);
      contextCard.dataset.home='context';
      content.append(contextCard);
    }
    const tiles = make('div', '', 'usage-summary');
    for (const [name, label, amount, printer, tone, sub] of [
      ['tokens', studioText('本会话累计处理', 'Session total'), value.total, compact, 'normal', value.total != null ? integer.format(value.total) + ' Token' : null],
      ['cache', studioText('缓存命中', 'Cache hit'), value.cacheRate, percent, cacheTone(value.cacheRate), value.cachePeriod],
    ]) {
      if (amount == null) continue;
      const tile = make('div', '', 'usage-tile');
      if (tone !== 'normal') tile.dataset.tone = tone;
      const caption = make('span', '', 'tile-label');
      caption.append(icon(name), label);
      const formatted = printer.format(amount);
      tile.toggleAttribute('data-long-value', formatted.length > 10);
      tile.append(caption, make('strong', formatted));
      if (sub) tile.append(make('span', sub, 'tile-sub'));
      if (name === 'cache') {
        const meter = make('div', '', 'meter'), fill = make('span');
        meter.setAttribute('aria-hidden', 'true');
        meter.dataset.tone = tone;
        fill.style.width = (amount * 100) + '%';
        meter.append(fill);
        tile.append(meter);
      }
      tile.dataset.home=name;
      tiles.append(tile);
    }
    if (view !== 'quota' && tiles.childElementCount) content.append(tiles);
    if (view === 'overview' && mode === 'full') {
      const signal=activitySignal();signal.dataset.home='signal';content.append(signal);
    }
    if (contextOnly && value.used != null && value.max != null) {
      content.append(list([[studioText('剩余上下文', 'Remaining'), integer.format(Math.max(0, value.max - value.used)) + ' tokens']]));
    }

    if (mode === 'full') {
      const hasTurnData = value.input != null || value.output != null || value.cached != null;
      const turnCard = make('div', '', 'bento-card');
      const turnHead = make('div', '', 'card-head');
      const turnTitle = make('span', '', 'card-title');
      turnTitle.append(icon('tokens'), studioText('最近一轮构成', 'Last turn breakdown'));
      turnHead.append(turnTitle);
      if (value.cacheRate != null && value.cachePeriod === '最近一轮') {
        turnHead.append(pill(studioText('缓存 ', 'Cache ') + percent.format(value.cacheRate), cacheTone(value.cacheRate)));
      }
      turnCard.append(turnHead);
      if (hasTurnData) {
        const cached = value.cached ?? 0;
        const uncached = value.input != null && value.cached != null && value.input >= cached ? value.input - cached : null;
        const output = value.output ?? 0;
        const totalTurn = (uncached ?? 0) + cached + output;
        if (totalTurn > 0 && uncached != null && value.output != null) {
          const bar = make('div', '', 'stacked-bar');
          bar.setAttribute('aria-hidden', 'true');
          for (const [part, cls, tip] of [
            [uncached ?? 0, 'seg-uncached', studioText('未缓存输入', 'Uncached input')],
            [cached, 'seg-cached', studioText('缓存读取', 'Cache reads')],
            [output, 'seg-output', studioText('输出', 'Output')],
          ]) {
            if (!(part > 0)) continue;
            const seg = make('span', '', 'stacked-seg ' + cls);
            seg.style.width = (part / totalTurn * 100).toFixed(2) + '%';
            seg.title = tip + ' ' + integer.format(part);
            bar.append(seg);
          }
          turnCard.append(bar);
        }
        const legend = make('div', '', 'legend-grid');
        for (const [label, amount, cls] of [
          [studioText('未缓存输入', 'Uncached input'), uncached, 'seg-uncached'],
          [studioText('缓存读取', 'Cache reads'), value.cached, 'seg-cached'],
          [studioText('输出', 'Output'), value.output, 'seg-output'],
        ]) {
          const item = make('div', '', 'legend-item');
          const cap = make('span', '', 'legend-label');
          cap.append(make('span', '', 'legend-dot ' + cls), label);
          item.append(cap, make('span', format(integer, amount), 'legend-val'));
          legend.append(item);
        }
        turnCard.append(legend);
      } else {
        turnCard.append(make('p', studioText('当前会话暂无单轮 Token 明细。', 'No turn breakdown.')));
      }
      if (value.input != null && (value.cached == null || value.cached > value.input)) {
        turnCard.append(list([[studioText('输入总量', 'Total input'), integer.format(value.input)]]));
      }
      turnCard.dataset.home='turn';content.append(turnCard);
    }

    if (!contextOnly) {
      const quotaCard = make('div', '', 'bento-card');
      const quotaHead = make('div', '', 'card-head');
      const quotaTitle = make('span', '', 'card-title');
      quotaTitle.append(icon('quota'), studioText('当前供应商额度', 'Provider quota'));
      quotaHead.append(quotaTitle);
      if (value.quota.length) quotaHead.append(pill(value.quota.length + studioText(' 档', ' tiers')));
      quotaCard.append(quotaHead);
      if (value.quota.length) {
        const quotaList = make('div', '', 'quota-list');
        for (const window of value.quota) {
          const resetsAt = Date.parse(window.resetsAt);
          const tone = quotaTone(window.remaining);
          const quota = make('div', '', 'quota'), line = make('div', '', 'quota-line');
          const meter = make('div', '', 'meter'), fill = make('span');
          line.append(make('span', window.label, 'quota-label'), pill(studioText('剩余 ', 'Remaining ') + percent.format(window.remaining), tone));
          meter.setAttribute('aria-hidden', 'true');
          if (tone !== 'normal') meter.dataset.tone = tone;
          fill.style.width = (window.remaining * 100).toFixed(1) + '%';
          meter.append(fill);
          quota.append(line, meter);
          if (Number.isFinite(resetsAt)) {
            const reset = make('p', countdown(Date.now(), window.resetsAt), 'quota-meta');
            reset.dataset.resetAt = window.resetsAt;
            reset.title = new Date(resetsAt).toLocaleString('zh-CN');
            quota.append(reset);
          }
          quotaList.append(quota);
        }
        quotaCard.append(quotaList);
        if (Number.isFinite(Date.parse(value.quotaCheckedAt))) {
          quotaCard.append(make('p', studioText('额度更新于 ', 'Updated ') + new Date(value.quotaCheckedAt).toLocaleString('zh-CN'), 'footnote'));
        }
      } else {
        quotaCard.append(make('p', studioText('未上报', 'Unavailable')));
      }
      quotaCard.dataset.home='quota';content.append(quotaCard);
    }
    if (contextOnly && !tiles.childElementCount && value.used == null) {
      content.append(emptyBox(studioText('等待当前会话上报用量。', 'Waiting for usage.')));
    }
    if (trigger) position();
  }
  function update() { guard('dashboard-update', refreshDashboard); }
  function refreshDashboard() {
    const forms = Array.from(document.querySelectorAll(composerSelector));
    const visible = element => element.getClientRects().length > 0 && !element.closest('[inert], [aria-hidden="true"]');
    const focused = document.activeElement?.closest?.(composerSelector);
    const current = focused && visible(focused) ? focused : (forms.includes(activeForm) && visible(activeForm) ? activeForm : forms.find(visible));
    if (current !== activeForm) {
      composing = false;
      if (mode === 'quick') dismiss();
    }
    activeForm = current;
    const control = current && [...current.querySelectorAll(controlsSelector)].find(visible);
    if (control && enabled.dashboard && enabled.stats && inline.host.parentElement !== control) control.append(inline.host);
    else if (!control||!enabled.dashboard||!enabled.stats) inline.host.remove();
    if (current) {
      const span = current.getBoundingClientRect().width;
      density = span < 560 ? 'narrow' : span < 635 ? 'compact' : 'normal';
      inline.host.dataset.density = density;
    }
    const menu = [...document.querySelectorAll('[data-slot="sidebar-content"]')].find(element =>
      !element.closest('[role="dialog"]') && visible(element));
    if (menu && sidebar.host.parentElement !== menu) menu.prepend(sidebar.host);
    else if (!menu) sidebar.host.remove();
    try { activity = readActivity?.(menu, Boolean(trigger) && view === 'activity' && agentMode === 'galaxy', true) ?? null; }
    catch { activity = null; }
    tasks = taskBoard?.setEnvironments(trigger && view === 'tasks' ? activity?.environments ?? [] : []) ?? [];
    insights = insightsBoard?.setEnvironments((trigger && view === 'insights') || capy.wantsToday || budget.enabled ? activity?.environments ?? [] : [], trigger && view === 'insights' ? insightsDays : 7) ?? [];
    let composer, timeline, monitorMeta;
    try {
      data = current ? readUsage(current, true, (props, rows, meta) => {
        monitorMeta=meta;
        composer = props;
        timeline = rows;
      },capy.wantsTokens) : null;
    } catch { data = null; }
    if (!enabled.stats) data=null;
    else budget.update(insights,data,capy.quiet);
    if(!budget.warning)sidebar.button.removeAttribute('title');
    const pending = activity ? activity.counts.approval + activity.counts.input : 0;
    const running = activity ? activity.counts.active + activity.counts.queued : 0;
    const nextSidebarKey = budget.warning+'|'+( !activity ? 'unknown' : pending + ':' + running);
    if (nextSidebarKey !== sidebarKey) {
      sidebarKey = nextSidebarKey;
      const badges = [];
      if(budget.warning){const badge=make('span','!','counter urgent');badge.title=budget.warning;badges.push(badge);}
      if (!activity) badges.push(make('span',studioText('暂不可用','Unavailable'),'counter'));
      if (pending) badges.push(make('span', studioText('待处理 ', 'Pending ') + pending, 'counter urgent'));
      if (running) {
        const runBadge = make('span', '', 'counter running');
        runBadge.append(make('span', '', 'pulse-dot'), studioText('在途 ', 'Running ') + running);
        badges.push(runBadge);
      }
      for(const badge of activity ? badges : [])badge.onclick=event=>{
        if(badge.title){event.stopPropagation();openView('overview');showSettings('appearance');return;}
        event.stopPropagation();
        filter=badge.classList.contains('urgent')?'pending':'running';
        agentMode='list';
        view=fullView='activity';
        if(!trigger)toggle(sidebar.button);else update();
      };
      sidebar.button.replaceChildren(icon('dashboard'), make('span', studioText('星空驾驶舱', 'Dashboard'), 'name'), ...badges);
    }
    if (trigger === sidebar.button && !menu && control && mode === 'full') {
      trigger.setAttribute('aria-expanded', 'false');
      trigger = inline.button;
      trigger.setAttribute('aria-expanded', 'true');
    }
    if (trigger && !docked && !trigger.getRootNode().host?.isConnected) dismiss();
    official.hidden = (mode === 'quick' && view === 'overview') || !officialUsage();
    if (diagnosis.open && activePage==='appearance') showReport();
    guard('workspace', () => workspace?.update(current, composer));
    const previousRun = run;
    const before = previousRun.key;
    run = trackRun(composer, timeline, activity);
    ambient?.state(before === run.key && ['active','thinking','output','command','agents'].includes(run.phase));
    pushMonitor(sampleMonitorRun(composer, timeline, activity), activity,data,composer,monitorMeta);
    if (activity && run.phase === 'completed' && (previousRun.phase !== 'completed' ||
        previousRun.key !== run.key || previousRun.runId !== run.runId)) {
      completionSound(run.key, run.runId);
    }
    if (before !== run.key && mode === 'quick' && trigger) dismiss();
    if (!composing || before !== run.key) renderInline();
    if (!trigger) return;
    const scope = JSON.stringify([mode, view, view === 'insights' ? insightsDays : ['overview', 'history'].includes(view) ? data?.threadKey ?? location.pathname : null]);
    const payload = view === 'activity' ? [activity,activity?.sessions && [...activity.sessions.values()]
      .filter(row => row.status === 'idle' && sessions.isPinned(row))] : view === 'tasks' ? tasks : view === 'insights' ? [insights,activity?.recent,Math.floor(Date.now()/30000)] : data;
    const signal = view === 'overview' && mode === 'full' ? [run.phase, run.label] : null;
    const key = JSON.stringify([Boolean(current), scope, filter, payload, signal,homeLayout.signature(),budget.limit,budget.description, view === 'activity' && [agentMode, agentMode === 'board' && Math.floor(Date.now()/10000), agentMode === 'inbox' && [inbox.records, Math.floor(Date.now()/60000)]]]);
    if (key !== rendered) {
      const preserve = scope === scrollKey;
      if (!preserve && scrollKey) {
        scrollPositions.delete(scrollKey);
        scrollPositions.set(scrollKey, content.scrollTop);
        if (scrollPositions.size > 24) scrollPositions.delete(scrollPositions.keys().next().value);
      }
      const top = preserve ? content.scrollTop : scrollPositions.get(scope) ?? 0;
      const focusedKey = root.activeElement?.dataset.focusKey;
      const restoreFocus = focusedKey && content.contains(root.activeElement);
      rendered = key;
      scrollKey = scope;
      render();
      if(enabled.dashboard&&view==='overview'&&mode==='full')homeLayout.arrange(content);
      content.scrollTop = top;
      if (restoreFocus) {
        const control = [...content.querySelectorAll('[data-focus-key]')].find(element => element.dataset.focusKey === focusedKey);
        (control ?? panel).focus({ preventScroll: true });
      }
      position();
    }
    for (const reset of content.querySelectorAll('[data-reset-at]')) {
      const label = countdown(Date.now(), reset.dataset.resetAt);
      if (reset.textContent !== label) reset.textContent = label;
    }
  }

  overviewButton.addEventListener('click', () => { view = fullView = 'overview'; update(); });
  historyButton.addEventListener('click', () => { view = fullView = 'history'; update(); });
  insightsButton.addEventListener('click', () => { view = fullView = 'insights'; update(); });
  activityButton.addEventListener('click', () => { view = fullView = 'activity'; update(); });
  tasksButton.addEventListener('click', () => { view = fullView = 'tasks'; update(); });
  expand.addEventListener('click', () => {
    mode = 'full';
    view = fullView;
    syncDock();
    update();
    panel.focus({ preventScroll: true });
  });
  function officialUsage() {
    return document.querySelector('a[href="/usage"], button[aria-label="Usage"], button[aria-label="用量"]');
  }
  official.addEventListener('click', () => {
    const target = officialUsage();
    if (target) { dismiss(); target.click(); }
  });
  close.addEventListener('click', () => dismiss(true));
  document.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('keydown', onKey, true);
  const onResize = () => { syncDock(); update(); position(); };
  const onComposition = event => {
    composing = event.type === 'compositionstart' && Boolean(event.target.closest?.(composerSelector));
    if (composing) {
      clearTimeout(hoverTimer);
      if (preview) dismiss();
    } else if (event.type === 'compositionend') renderInline();
  };
  document.addEventListener('compositionstart', onComposition, true);
  document.addEventListener('compositionend', onComposition, true);
  const onVisibility = () => {
    for (const host of [inline.host,panelHost]) {
      for(const key of ['orbit','flow','particles','celebration'])host.toggleAttribute('data-no-'+key,!effectEnabled(key));
    }
    const paused = reduced() || document.hidden || !document.hasFocus() || reducedMotion.matches;
    clearInterval(timer);
    timer = null;
    inline.host.toggleAttribute('data-paused', paused);
    panelHost.toggleAttribute('data-suspended', paused);
    ambient?.visibility(reduced());
    workspace?.visibility(reduced());
    if (paused) {
      rehearsal?.pause();
      galaxy?.pause();
      clearMotion();
      island.stop();
      stopAudio();
      if(document.hidden){
        trackRun(null);
        taskBoard?.setEnvironments([]);
        insightsBoard?.setEnvironments([]);
      }
    } else { update(); position(); }
    syncTimer();
  };
  let timer, disposed = false;
  window.addEventListener('blur', onVisibility);
  window.addEventListener('focus', onVisibility);
  reducedMotion.addEventListener('change', onVisibility);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  modules?.watch(onVisibility);
  if(reduced())onVisibility();
  document.head.append(dockRules);
  document.body.append(panelHost);
  update();
  checkVersion();
  const updateTimer = setInterval(checkVersion, 6 * 60 * 60 * 1000);
  window.addEventListener('pagehide', closeDesktopMonitor);
  const resumeDesktopMonitor = () => { monitorDisposed = false; if(capy.enabled)capy.start(); updateMonitorControls(); syncTimer(); };
  window.addEventListener('pageshow', resumeDesktopMonitor);
  function poll() {
    if (!document.hidden && (document.hasFocus() || !monitorActive)) { update(); return; }
    if (!monitorActive || monitorBusy) return;
    let composer, timeline, snapshot, monitorMeta, usage=null;
    try {
      if (activeForm?.isConnected) usage=readUsage(activeForm, false, (props, items, meta) => {
        monitorMeta=meta;
        composer = props;
        timeline = items;
      },capy.wantsTokens);
      snapshot = readActivity?.(sidebar.host.parentElement, false, true);
    } catch { /* A hidden or suspended host may have no current state. */ }
    insights=insightsBoard?.setEnvironments(capy.wantsToday||budget.enabled?snapshot?.environments??[]:[],7)??[];
    if(enabled.stats)budget.update(insights,usage,capy.quiet);
    pushMonitor(sampleMonitorRun(composer, timeline, snapshot), snapshot, enabled.stats?usage:null,composer,monitorMeta);
  }
  function syncTimer() {
    if (disposed) {
      if (timer) { clearInterval(timer); timer = undefined; }
      return;
    }
    const needed = !document.hidden || monitorActive;
    if (!needed) { inbox.reset(); sampleMonitorRun(null); }
    if (needed && !timer) timer = setInterval(() => guard('poll', poll), document.hidden || !document.hasFocus() ? 2500 : reduced()||reducedMotion.matches ? 1200 : 750);
    else if (!needed && timer) { clearInterval(timer); timer = undefined; }
  }
  syncTimer();
  capy.start();
  return () => {
    disposed = true;
    capy.dispose();
    clearTimeout(closeTimer);
    clearInterval(updateTimer);
    request?.abort();
    request = null;
    clearTimeout(hoverTimer);
    if (timer) { clearInterval(timer); timer = undefined; }
    ambient?.dispose();
    diagnosticRequest?.abort();
    closeShelf?.();
    workspace?.dispose();
    closeDesktopMonitor();
    window.removeEventListener('pagehide', closeDesktopMonitor);
    window.removeEventListener('pageshow', resumeDesktopMonitor);
    closeGalaxy();
    galaxy?.dispose?.();
    rehearsal?.dispose();
    document.querySelector('dialog[data-t3code-poster][open]')?.close();
    root.querySelector('.recap-dialog[open]')?.close();
    island.dispose();
    clearTimeout(copyTimer);
    clearMotion();
    stopAudio();
    document.removeEventListener('compositionstart', onComposition, true);
    document.removeEventListener('compositionend', onComposition, true);
    unsubscribe?.();
    taskBoard?.dispose();
    insightsBoard?.dispose();
    window.removeEventListener('blur', onVisibility);
    window.removeEventListener('focus', onVisibility);
    reducedMotion.removeEventListener('change', onVisibility);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('pointerdown', onPointer, true);
    document.removeEventListener('keydown', onKey, true);
    inline.host.remove();
    sidebar.host.remove();
    panelHost.remove();
    homeLayout.dispose();
    dockRules.remove();
  };
}
