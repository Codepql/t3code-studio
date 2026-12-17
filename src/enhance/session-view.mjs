import { createCapy, capySheet } from './design/capy.mjs';
import { createContextGauge } from './design/context-gauge.mjs';
import { createAgentGalaxy } from './design/agent-galaxy.mjs';
import { createAmbientBackground } from './design/ambient-background.mjs';
import { createWorkspace } from './design/workspace.mjs';
import { createThemeLibrary } from './preferences/theme-library.mjs';
import { createInsightReports, showReportPoster } from './design/reports.mjs';
import { createIsland, islandCSS } from './design/island.mjs';
import { createRunTracker } from './session-run.mjs';

// Runs in the desktop renderer. Only the adapter supplies data to this view.
export function mountSessionDashboard(readUsage, readActivity, taskBoard, translation, knownUsageBuild = true, insightsBoard = null, aggregateInsights = null, packageVersion, updater = null, appearance = null) {
  const composerSelector = '[data-chat-composer-form="true"]';
  const controlsSelector = '[data-chat-composer-resting-controls], [data-chat-composer-footer-controls]';
  const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat('zh-CN');
  const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 });
  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const format = (formatter, value) => value == null ? '未上报' : formatter.format(value);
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
  const effectEnabled = key => appearance?.value.motion !== 'zen' && appearance?.value.effects?.[key] !== false;
  const island = createIsland(make, effectEnabled);
  let run = trackRun(null), composing = false;
  const usageTone = rate => rate == null ? 'normal' : rate >= .9 ? 'urgent' : rate >= .72 ? 'warn' : 'ok';
  const quotaTone = remaining => remaining == null ? 'normal' : remaining <= .1 ? 'urgent' : remaining <= .25 ? 'warn' : 'ok';
  const cacheTone = rate => rate == null ? 'normal' : rate >= .5 ? 'ok' : rate >= .2 ? 'normal' : 'warn';

  const style = `
    :host {
      --enhance-text: var(--foreground, CanvasText);
      --enhance-muted: var(--muted-foreground, GrayText);
      --enhance-bg: var(--popover, var(--background, Canvas));
      --enhance-fill: color-mix(in srgb, var(--enhance-text) 5%, transparent);
      --enhance-card: color-mix(in srgb, var(--enhance-text) 3.5%, transparent);
      --enhance-card-hover: color-mix(in srgb, var(--enhance-text) 6.5%, transparent);
      --enhance-border: color-mix(in srgb, var(--enhance-text) 11%, transparent);
      --enhance-border-strong: color-mix(in srgb, var(--enhance-text) 18%, transparent);
      --enhance-accent: light-dark(#2563eb, #60a5fa);
      --enhance-ok: light-dark(#15803d, #4ade80);
      --enhance-warn: light-dark(#b45309, #fbbf24);
      --enhance-danger: light-dark(#b91c1c, #f87171);
      --enhance-input: light-dark(#2563eb, #60a5fa);
      --enhance-cache: light-dark(#059669, #34d399);
      --enhance-output: light-dark(#7c3aed, #a78bfa);
      color: var(--enhance-text);
      font: 12px/1.45 var(--enhance-font, system-ui, sans-serif);
      font-variant-numeric: tabular-nums;
    }
    button { font: inherit; color: inherit; cursor: pointer; }
    :is(button,a,summary,input,select):focus-visible {
      outline: 2px solid var(--enhance-focus,var(--enhance-accent)); outline-offset: 2px; }
    .entry:focus-visible { box-shadow: 0 0 0 2px var(--enhance-bg); }
    svg { width: 14px; height: 14px; flex: none; stroke: currentColor; stroke-width: 1.7; fill: none;
      stroke-linecap: round; stroke-linejoin: round; }
    svg.filled { fill: currentColor; stroke: none; }
    .entry { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 0;
      max-width: 100%; min-height: 27px; box-sizing: border-box; padding: 3px 8px; border: 1px solid transparent;
      border-radius: 8px; background: transparent; font-variant-numeric: tabular-nums;
      transition-property: background-color, color, border-color, box-shadow;
      transition-duration: var(--enhance-speed,150ms); transition-timing-function: var(--enhance-ease,ease); }
    .sidebar { display: flex; justify-content: flex-start; width: calc(100% - 12px); margin: 4px 6px 6px;
      padding: 6px 9px; min-height: 32px; text-align: start; color: var(--enhance-muted); border-radius: 9px; }
    .sidebar svg { color: var(--enhance-accent); }
    .sidebar .name { flex: 1; color: var(--enhance-text); font-weight: 500; }
    .counter { display: inline-flex; align-items: center; gap: 4px; border-radius: 999px;
      background: var(--enhance-fill); border: 1px solid var(--enhance-border); padding: 1px 6px;
      font-size: 10px; font-weight: 550; line-height: 1.3; }
    .counter.urgent { color: var(--enhance-warn); background: color-mix(in srgb, var(--enhance-warn) 12%, transparent);
      border-color: color-mix(in srgb, var(--enhance-warn) 28%, transparent); }
    .counter.running { color: var(--enhance-ok); background: color-mix(in srgb, var(--enhance-ok) 12%, transparent);
      border-color: color-mix(in srgb, var(--enhance-ok) 28%, transparent); }
    .pulse-dot { width: 6px; height: 6px; border-radius: 999px; background: currentColor; flex: none;
      animation: enhance-pulse 2s ease-in-out infinite; }
    @keyframes enhance-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .45; transform: scale(.82); } }
    .usage-strip { display: flex; align-items: center; border: 1px solid transparent;
      border-radius: 999px; }
    .usage-strip:has(.fold[aria-expanded="true"]) { background: var(--enhance-fill); border-color: var(--enhance-border); }
    .usage-strip .entry { min-height: 24px; border-radius: 999px; }
    .fold { width: 24px; padding: 0; color: var(--enhance-muted); }
    .fold svg { stroke-width: 2.2; }
    .fold[aria-expanded="false"] svg { transform: rotate(180deg); }
    .fold[aria-expanded="false"] ~ .summary :is(small, b),
    .fold[aria-expanded="false"] ~ .summary .metric::before { display: none; }
    .summary + .summary { padding-inline: 0; }
    .entry[data-update] .metric:first-child, .sidebar[data-update] .name { position: relative; }
    .entry[data-update] .metric:first-child::after, .sidebar[data-update] .name::after {
      content: ""; display: inline-block; width: 7px; height: 7px; border-radius: 50%;
      background: light-dark(#16a34a, #4ade80); box-shadow: 0 0 0 1.5px var(--enhance-bg);
      margin-inline-start: 6px; vertical-align: 2px; }
    .entry[data-update] .metric:first-child::after { position: absolute; inset-inline-start: 15px;
      top: -1px; margin: 0; }
    .summary { padding: 2px 4px 2px 0; gap: 2px; white-space: nowrap;
      color: var(--enhance-muted); border-radius: 999px;
    }
    .summary[aria-expanded="true"] { background: color-mix(in srgb, var(--enhance-accent) 10%, transparent);
      border-color: color-mix(in srgb, var(--enhance-accent) 32%, transparent); color: var(--enhance-text); }
    .sidebar[aria-expanded="true"] { background: var(--enhance-fill); border-color: var(--enhance-border); color: var(--enhance-text); }
    .metric { display: inline-flex; align-items: center; gap: 4px; padding: 1px 5px; border-radius: 999px;
      color: var(--enhance-muted); position: relative; }
    .metric + .metric::before { content: ""; position: absolute; inset-inline-start: -1px; top: 50%;
      width: 1px; height: 10px; transform: translateY(-50%); background: var(--enhance-border); }
    .metric b { color: var(--enhance-text); font-weight: 600; font-size: 11px; }
    .metric small { font-size: 10px; line-height: 1; opacity: .88; }
    .metric[data-kind="quota"] svg, .metric[data-kind="context"] svg { color: var(--enhance-accent); }
    .metric[data-kind="cache"] svg { color: var(--enhance-cache); }
    .metric[data-tone="ok"] b, .metric[data-tone="ok"] svg { color: var(--enhance-ok); }
    .metric[data-tone="warn"] b, .metric[data-tone="warn"] svg { color: var(--enhance-warn); }
    .metric[data-tone="urgent"] b, .metric[data-tone="urgent"] svg { color: var(--enhance-danger); }
    .usage-strip[data-collapsed] .metric:not([data-kind="quota"]) { display: none; }
    :host([data-density="compact"]) .metric[data-kind="cache"]:not(:first-child) { display: none; }
    @media (hover: hover) {
      .entry:hover { background: var(--enhance-fill); color: var(--enhance-text); }
      .summary:hover { background: var(--enhance-card-hover); border-color: var(--enhance-border-strong); color: var(--enhance-text); }
    }
    @media (prefers-reduced-motion: reduce) {
      .entry, .ring-fill, .meter > span { transition: none !important; }
      .pulse-dot { animation: none !important; }
    }
    .usage-strip, .usage-strip:has(.fold[aria-expanded="true"]), .entry.sidebar {
      background: var(--enhance-surface, var(--enhance-bg)); border-color: var(--enhance-edge, var(--enhance-border)); }
    .entry.sidebar:hover, .entry.sidebar[aria-expanded="true"] {
      background: var(--enhance-card); border-color: var(--enhance-accent); }
    @media (forced-colors: active) { .entry { border-color: ButtonText; } }
  `;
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
  const inline = entry('会话用量', 'entry summary');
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
    fold.title = collapsed ? '展开用量详情' : '收起用量详情';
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
  const sidebar = entry('星空驾驶舱', 'entry sidebar');
  sidebar.host.id = 't3code-enhance-dashboard-entry';
  const panelHost = make('div');
  panelHost.id = 't3code-enhance-dashboard-panel';
  panelHost.style.cssText = 'position:fixed;z-index:2147483647';
  panelHost.hidden = true;
  const dockWidth = 'clamp(312px, 28vw, 420px)';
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
  panel.setAttribute('aria-label', '星空驾驶舱');
  panel.tabIndex = -1;
  const heading = make('header');
  const title = make('strong', '星空驾驶舱');
  const brandIcon = make('span', '', 'brand-icon');
  brandIcon.append(icon('dashboard'));
  const headerTitle = make('div', '', 'heading-title');
  headerTitle.append(brandIcon, title);
  const headerActions = make('div', '', 'heading-actions');
  const language = make('button', '', 'entry language');
  language.type = 'button';
  language.hidden = !translation;
  language.setAttribute('aria-label', '界面汉化');
  language.append(make('span', '', 'lang-dot'), make('span', '汉化'));
  const close = make('button', '', 'entry close');
  close.replaceChildren(icon('close'), make('span', '关闭', 'sr-only'));
  close.setAttribute('aria-label', '关闭');
  close.type = 'button';
  const appearanceButton = make('button', '外观', 'entry appearance');
  appearanceButton.type = 'button';
  appearanceButton.hidden = !appearance;
  appearanceButton.setAttribute('aria-controls', 'appearance-settings');
  const settings = make('div', '', 'appearance-settings');
  settings.id = 'appearance-settings';
  const themeButton = make('button','主题','entry appearance');
  const petButton = make('button','桌面宠物','entry monitor-button pet-entry');
  petButton.prepend(icon('paw'));
  const pages = {};
  const triggers = {theme:themeButton,appearance:appearanceButton,pet:petButton};
  for(const [key,button] of Object.entries(triggers)){
    button.type='button';
    button.hidden=key!=='pet'&&!appearance;
    const page=pages[key]=make('div','','settings-page '+key+'-page');
    page.id='dashboard-settings-'+key;
    page.setAttribute('role','region');
    page.setAttribute('aria-label',button.textContent);
    button.setAttribute('aria-controls',page.id);
    settings.append(page);
  }
  let activePage, settingsActions, settingsNotice;
  const ambient = appearance ? createAmbientBackground() : null;
  const workspace = appearance ? createWorkspace(appearance) : null;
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
    if(settingsActions)settingsActions.hidden=!open||open==='pet';
    settings.scrollTop=0;
  }
  showSettings(false);
  for(const [key,button] of Object.entries(triggers)){
    button.onclick=()=>{showSettings(activePage===key?false:key);position();};
  }
  // Only the artwork is shared with the composer. No run tracker or completion events.
  function createRehearsal() {
    const phases = [
      ['idle', '待机', .32], ['thinking', '思考', .35], ['output', '生成', .43],
      ['command', '执行', .48], ['agents', '协作', .58], ['completed', '成功', .64],
      ['failed', '失败', .76],
    ];
    const demo = createIsland(make, effectEnabled);
    const box = make('details', '', 'rehearsal');
    const heading = make('summary', '外观试映台');
    const count = make('span');
    heading.append(count);
    const reel = make('div', '', 'reel');
    const strip = make('div', '', 'usage-strip');
    const label = make('span', '', 'phase-label');
    const wave = make('span', '', 'signal-stage');
    wave.setAttribute('aria-hidden', 'true');
    for (const height of [18,34,22,48,76,36,20,40,88,60,30,44,68,26,38,16]) {
      const bar = make('i');
      bar.style.setProperty('--height', height + '%');
      bar.style.setProperty('--delay', -wave.childElementCount * .17 + 's');
      wave.append(bar);
    }
    strip.onanimationend = strip.onanimationcancel = clearPulse;
    strip.append(demo.core, label, wave);
    const play = make('button', '', 'entry');
    play.type = 'button';
    reel.append(strip, play);
    const choices = make('div', '', 'choices');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', '演示状态');
    box.append(heading, choices);
    pages.appearance.append(box);
    let index = 0, timer, paused = false;
    const duration = 1800;
    let remaining = duration, deadline;
    function draw() {
      const [phase, name, ratio] = phases[index];
      count.textContent = '演示 · ' + (index + 1) + ' / ' + phases.length;
      setIslandPhase(strip, phase);
      label.textContent = name;
      demo.start({ phase, key: 'sample' }, ratio, usageTone(ratio));
      wave.toggleAttribute('data-active', index > 0 && index < 5);
      for (const [i, button] of Array.from(choices.children).entries()) {
        button.setAttribute('aria-pressed', String(i === index));
      }
    }
    function stop(freeze = true) {
      clearTimeout(timer);
      timer = undefined;
      paused = false;
      box.toggleAttribute('data-still', freeze);
      play.textContent = index ? '重播演示' : '播放演示';
    }
    function reset() {
      index = 0;
      stop();
      demo.stop();
      draw();
    }
    function pause() {
      if (timer == null) { box.toggleAttribute('data-still', true); return; }
      remaining = Math.max(0, deadline - performance.now());
      stop();
      paused = true;
      play.textContent = '继续演示';
    }
    function advance(delay) {
      if (!box.open || pages.appearance.hidden || document.hidden || disposed) return reset();
      paused = false;
      box.removeAttribute('data-still');
      play.textContent = '暂停演示';
      deadline = performance.now() + delay;
      timer = setTimeout(() => {
        if (index === phases.length - 1) return stop();
        index++;
        draw();
        advance(duration);
      }, delay);
    }
    play.onclick = () => {
      if (timer != null) return pause();
      if (paused) return advance(remaining);
      reset();
      advance(duration);
    };
    phases.forEach(([, name], i) => {
      const button = make('button', name, 'entry');
      button.type = 'button';
      button.onclick = () => { index = i; stop(false); draw(); };
      button.onkeydown = event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        const length = phases.length;
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 :
          (i + (event.key === 'ArrowRight' ? 1 : -1) + length) % length;
        choices.children[next].focus();
        choices.children[next].click();
      };
      choices.append(button);
    });
    function syncMotion() {
      const still = reducedMotion.matches || appearance.value.motion === 'zen';
      if (still) stop();
      play.hidden = still;
    }
    box.ontoggle = () => {
      if (box.open) choices.before(reel);
      else { reset(); reel.remove(); }
    };
    reducedMotion.addEventListener('change', syncMotion);
    reset();
    return {
      reset, pause, syncMotion,
      dispose() {
        stop();
        demo.dispose();
        box.ontoggle = null;
        reducedMotion.removeEventListener('change', syncMotion);
      },
    };
  }
  let unsubscribe;
  if (appearance) {
    const labelFor=text=>make('div',text,'setting-label');
    function fold(title){
      const section=make('details','','setting-fold');
      section.append(make('summary',title));
      return section;
    }
    const fine=fold('透明度、模糊与圆角'), effects=fold('特效与提示音'), wallpaperFold=fold('背景与壁纸');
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
    workspace.settings(pages.theme, make, save);
    pages.appearance.append(labelFor('驾驶舱配色'));
    const theme = picker('驾驶舱配色', Object.fromEntries(Object.entries(appearance.themes).map(([key, item]) => [key, item.label])));
    for (const button of theme.children) {
      const swatch = make('span', '', 'swatch');
      const { accent, cache } = appearance.themes[button.value];
      swatch.style.background = 'linear-gradient(135deg, light-dark(' + accent.join() + '), light-dark(' + cache.join() + '))';
      button.prepend(swatch);
    }
    pages.appearance.append(labelFor('明暗模式'));
    const mode = picker('明暗模式', { auto: '跟随宿主', light: '浅色', dark: '深色' });
    pages.appearance.append(labelFor('动效强度'));
    const intensity = picker('动效强度', { zen: 'Zen 节能', pro: 'Pro 标准', ultra: 'Ultra 极致' });
    pages.appearance.append(labelFor('面板材质'));
    const material = picker('材质', { glass: '磨砂玻璃', solid: '实色' });
    const sliders = new Map();
    for (const [key, text, min, max, unit] of [
      ['transparency','背景透明度',0,20,'%'], ['blur','背景模糊',0,24,'px'],
      ['glow','环境光',0,24,'%'], ['radius','圆角',4,24,'px'], ['backgroundStrength','背景强度',0,35,'%'],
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
    toggles.setAttribute('aria-label', '独立效果');
    for (const [key, label] of [
      ['orbit','能量环'], ['flow','流光与过渡'], ['numbers','数字滚动'], ['spotlight','鼠标高光'],
      ['particles','粒子'], ['celebration','完成光波'], ['sound','任务完成提示音'],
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
    const reset = make('button', '恢复默认', 'entry');
    const apply = make('button', '保存更改', 'entry');
    const cancel = make('button', '取消预览', 'entry');
    reset.type = apply.type = cancel.type = 'button';
    const notice = settingsNotice = make('span');
    notice.setAttribute('role', 'status');
    const background = picker('动态背景', {
      off:'关闭背景', aurora:'极光流体', stars:'星空', grid:'点阵', matrix:'数字雨', particles:'漂浮微粒', contours:'等高线',
    },wallpaperFold);
    for (const button of background.children) button.onclick = () => save({
      ...appearance.value, background: button.value,
    });
    const backdrop = make('div', '', 'choices');
    const pauseBackground = make('button', '暂停背景', 'entry');
    const maskBackground = make('button', '边缘遮罩', 'entry');
    const pickWallpaper = make('button', '选择本地壁纸', 'entry');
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
      } catch (error) { if (!settings.hidden) notice.textContent = error.message || '壁纸无法打开'; }
    };
    backdrop.append(pauseBackground, maskBackground, pickWallpaper, wallpaper);
    wallpaperFold.prepend(background,backdrop);
    pages.appearance.append(wallpaperFold,fine,effects);
    rehearsal = createRehearsal();

    const library = createThemeLibrary(appearance);
    const libraryPanel = make('details', '', 'theme-library');
    libraryPanel.append(make('summary', '本地配色与外观库'));
    const name = make('input');
    name.type = 'text';
    name.maxLength = 48;
    name.placeholder = '主题名称';
    name.setAttribute('aria-label', '主题名称');
    const saved = make('select');
    saved.setAttribute('aria-label', '已保存主题');
    const themeFile = make('input');
    themeFile.type = 'file';
    themeFile.accept = '.json,application/json';
    themeFile.hidden = true;
    const libraryActions = make('div', '', 'choices');
    function libraryButton(label, action) {
      const button = make('button', label, 'entry');
      button.type = 'button';
      button.onclick = async () => {
        try { await action(); }
        catch (error) {
          if (error?.name !== 'AbortError') notice.textContent = error instanceof SyntaxError ? '主题文件格式无效' : error.message;
        }
      };
      libraryActions.append(button);
      return button;
    }
    function refreshLibrary() {
      saved.replaceChildren(new Option('选择已保存主题', ''));
      for (const entry of library.saved) saved.append(new Option(entry.name, entry.name));
    }
    function selectTheme(entry) {
      name.value = entry.name;
      ambient.cancel();
      save({ ...entry.appearance, workspace: appearance.value.workspace });
    }
    saved.onchange = () => {
      const entry = library.saved.find(item => item.name === saved.value);
      if (entry) selectTheme(entry);
    };
    themeFile.onchange = async () => {
      const file = themeFile.files?.[0];
      themeFile.value = '';
      if (!file) return;
      try {
        const entry = await library.parseFile(file);
        if (!settings.hidden) selectTheme(entry);
      } catch (error) { if (!settings.hidden) notice.textContent = error instanceof SyntaxError ? '主题文件格式无效' : error.message; }
    };
    libraryButton('导入 JSON', () => themeFile.click());
    const portable = () => library.portable(name.value.trim() || appearance.themes[appearance.value.theme].label, appearance.value);
    libraryButton('收藏当前外观', () => {
      const entry = portable();
      library.save(entry);
      refreshLibrary();
      saved.value = entry.name;
      notice.textContent = '已保存到本地配色与外观库';
    });
    libraryButton('导出 JSON', () => library.export(portable()));
    libraryButton('移除收藏', () => {
      if (!saved.value) return;
      library.remove(saved.value);
      refreshLibrary();
      notice.textContent = '已移除收藏';
    });
    refreshLibrary();
    const tintControls = make('div', '', 'choices theme-tints');
    const colorInputs = ['浅色光晕','深色光晕'].map(label => {
      const wrapper = make('label', label);
      const field = make('input');
      field.type = 'color';
      field.setAttribute('aria-label', label);
      field.oninput = () => save({ ...appearance.value, tint: colorInputs.map(input => input.value) });
      wrapper.append(field);
      tintControls.append(wrapper);
      return field;
    });
    const tintReset = make('button', '还原主题光晕', 'entry');
    tintReset.type = 'button';
    tintReset.onclick = () => save({ ...appearance.value, tint: undefined });
    tintControls.append(tintReset);
    libraryPanel.append(name, saved, themeFile, tintControls, libraryActions);
    theme.after(libraryPanel);
    const actions = settingsActions = make('div', '', 'appearance-actions');
    actions.append(notice, reset, cancel, apply);
    settings.append(actions);
    function syncAppearance() {
      rehearsal.syncMotion();
      const value = appearance.value;
      ambient.apply(value);
      workspace.sync();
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
      notice.textContent = '正在预览';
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
        workspace.resetDrafts();
        const custom = space?.template === 'custom' ? space : space?.custom;
        save({...appearance.value,workspace:{version:1,template:'orbit',copies:space?.copies,custom}});
      }else{
        ambient.cancel();
        save({workspace:space});
      }
    };
    cancel.onclick = () => { rehearsal.reset(); ambient.cancel(); workspace.resetDrafts(); appearance.cancel(); notice.textContent = ''; };
    apply.onclick = async () => {
      apply.disabled = true;
      try {
        const upload = workspace.pendingUpload;
        if (upload) await upload;
        if (settings.hidden || upload !== workspace.pendingUpload) return;
        const value = appearance.value;
        if (value.background === 'wallpaper') await ambient.commit();
        else ambient.cancel();
        if (settings.hidden || appearance.value !== value) return;
        workspace.resetDrafts();
        notice.textContent = appearance.save(value) ? '已保存' : '仅本窗口生效';
      } catch { notice.textContent = '无法保存壁纸，当前预览仍可取消。'; }
      finally { apply.disabled = false; }
    };
    unsubscribe = appearance.subscribe(() => { clearMotion(); island.stop(); syncAppearance(); });
    syncAppearance();

  }
  headerActions.append(themeButton, appearanceButton, language, close);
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
  views.setAttribute('aria-label', '星空驾驶舱视图');
  const overviewButton = make('button', '当前', 'entry');
  overviewButton.title = '当前会话用量';
  const historyButton = make('button', '历史', 'entry');
  historyButton.title = '逐轮历史趋势';
  const insightsButton = make('button', '洞察', 'entry');
  insightsButton.title = '近 7 天全局洞察与按模型分布';
  const activityButton = make('button', 'Agent', 'entry');
  activityButton.title = 'Agent 运行状态';
  const tasksButton = make('button', '任务', 'entry');
  tasksButton.title = '定时任务与工作流看板';
  overviewButton.type = historyButton.type = insightsButton.type = activityButton.type = tasksButton.type = 'button';
  const marker = make('span', '', 'view-marker');
  marker.setAttribute('aria-hidden', 'true');
  views.append(overviewButton, historyButton, insightsButton, activityButton, tasksButton, marker);
  const footer = make('footer');
  const official = make('button', '官方用量', 'entry official');
  official.type = 'button';
  official.hidden = true;
  const expand = make('button', '打开星空驾驶舱', 'entry expand');
  expand.type = 'button';
  expand.append(icon('next'));
  const links = make('div', '', 'links');
  const github = make('a', 'GitHub', 'entry');
  github.href = 'https://github.com/Codepql/t3code-zh-cn';
  github.target = '_blank';
  github.rel = 'noopener noreferrer';
  github.prepend(icon('github'));
  github.append(icon('external'));
  const check = make('button', '检查更新', 'entry');
  check.type = 'button';
  check.title = '汉化包 v' + packageVersion;
  check.prepend(icon('cache'));
  const result = make('div', '', 'update-result');
  const message = make('div');
  message.setAttribute('role', 'status');
  const release = make('div', '', 'release');
  const versionLabel = make('strong');
  const changelog = make('a', '更新日志', 'entry');
  changelog.href = github.href + '/blob/main/CHANGELOG.md';
  changelog.target = '_blank';
  changelog.rel = 'noopener noreferrer';
  const copy = make('button', '复制升级命令', 'entry');
  copy.type = 'button';
  const install = make('button', '更新并重启', 'entry install');
  install.type = 'button';
  const canInstall = updater && location.protocol === 't3code:' && location.host === 'app';
  install.hidden = !canInstall;
  copy.hidden = Boolean(canInstall);
  let latestVersion, installing = false, closeTimer;
  install.addEventListener('click', async event => {
    if (!event.isTrusted || !canInstall || installing || request || release.hidden) return;
    installing = true;
    install.disabled = check.disabled = true;
    install.textContent = '正在下载…';
    message.textContent = '校验通过后将自动重启 T3 Code。';
    position();
    function reset(text) {
      installing = false;
      install.disabled = check.disabled = false;
      install.textContent = '重试更新';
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
      install.textContent = '等待退出…';
      message.textContent = '下载完成，请允许 T3 Code 正常退出。';
      closeTimer = setTimeout(() => reset('窗口未关闭，更新已超时。'), 61000);
      window.close();
    } catch {
      reset('助手不可用或下载校验失败，请检查网络后重试。');
    }
  });
  const command = make('code', 'npx t3code-zh-cn@latest upgrade');
  command.hidden = true;
  release.append(versionLabel, changelog, install, copy);
  release.hidden = true;
  result.append(release, message, command);
  links.append(github, check);
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(command.textContent);
      message.textContent = '已复制，请退出 T3 Code 后在终端运行。';
      clearTimeout(copyTimer);
      const checkmark = make('span', '✓', 'copy-check');
      checkmark.setAttribute('aria-hidden', 'true');
      copy.replaceChildren(checkmark, '已复制');
      playMotion('copy', checkmark, [{ scale: .5, opacity: 0 }, { scale: 1, opacity: 1 }], 190);
      copyTimer = setTimeout(() => { copy.textContent = '复制升级命令'; }, 1600);
    } catch {
      command.hidden = false;
      message.textContent = '请手动复制，退出 T3 Code 后在终端运行。';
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
    const newer = version.localeCompare(packageVersion, 'en', { numeric: true }) > 0;
    release.hidden = !newer;
    command.hidden = true;
    versionLabel.textContent = '新版 v' + version;
    for (const button of [inline.button, sidebar.button]) {
      button.toggleAttribute('data-update', newer);
      if (newer) button.setAttribute('aria-description', '汉化包 v' + version + ' 可更新');
      else button.removeAttribute('aria-description');
    }
    syncUpdateVisibility();
  }
  let request;
  async function checkVersion(manual = false) {
    if (request || installing) return;
    const controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort(), 8000);
    check.disabled = true;
    install.disabled = true;
    if (manual) {
      message.textContent = '正在检查汉化包更新…';
      syncUpdateVisibility();
      position();
    }
    try {
      const response = await fetch('https://registry.npmjs.org/t3code-zh-cn/latest', {
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal,
      });
      if (!response.ok) throw Error();
      const { version } = await response.json();
      if (request !== controller) return;
      if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) throw Error();
      message.textContent = manual ? (version === packageVersion ? '汉化包已是最新版 v' + version :
        '本地 v' + packageVersion + ' · npm 最新版 v' + version) : '';
      showVersion(version);
    } catch {
      if (!manual || request !== controller) return;
      const npm = make('a', '前往 npm 查看版本');
      npm.href = 'https://www.npmjs.com/package/t3code-zh-cn';
      npm.target = '_blank';
      npm.rel = 'noopener noreferrer';
      message.replaceChildren('检查失败，', npm);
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
  const monitorButton = make('button', '桌面悬浮窗', 'entry monitor-button');
  monitorButton.type = 'button';
  monitorButton.hidden = !updater?.monitor;
  monitorButton.setAttribute('aria-pressed', 'false');
  const monitorStatus = make('p', '', 'footnote monitor-status');
  monitorStatus.setAttribute('role', 'status');
  monitorStatus.hidden = true;
  const monitorSection = make('div', '', 'monitor-section');

  monitorSection.append(petButton, monitorButton, monitorStatus);
  let monitorOwner, monitorActive = false, monitorBusy = false, monitorDisposed = false;
  let desiredMonitor=false;
  const capy=createCapy({make,container:pages.pet,desktop:!!updater?.monitor,sheet:capySheet,saved:()=>workspace?.savedLook(),
    still:()=>reducedMotion.matches||appearance?.saved?.motion==='zen',
    connect(value){desiredMonitor=value;updateMonitorControls();void reconcileMonitor();},
    dashboard(edit){
      if(trigger && mode!=='full')dismiss();
      if(!trigger)toggle(sidebar.button);
      if(edit){showSettings('pet');position();}
    },
  });
  const sampleMonitorRun = createRunTracker();
  function updateMonitorControls(text = '') {
    const ordinary=monitorActive&&!capy.enabled;
    monitorButton.textContent=ordinary?'关闭桌面悬浮窗':'桌面悬浮窗';
    monitorButton.title=capy.enabled?'切换到普通悬浮窗':monitorButton.textContent;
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
    const motion = reducedMotion.matches || value.effects?.flow === false ? 'zen' : value.motion ?? 'pro';
    return [...colors,motion,signalMode].join('|');
  }
  async function monitorRequest(action, sample, active = 0) {
    const owner = monitorOwner;
    if (!owner) return false;
    const headers = { 'X-T3ZH-Key': updater.token, 'X-T3ZH-Monitor': owner, 'X-T3ZH-Action': action };
    if (sample) {
      if(capy.enabled)headers['X-T3ZH-Pet']=capy.packet();
      headers['X-T3ZH-Phase'] = sample.phase;
      headers['X-T3ZH-Elapsed'] = sample.elapsed == null ? '-' : String(Math.min(9999999, sample.elapsed));
      headers['X-T3ZH-Active'] = String(Math.min(99999, active));
      const style = monitorStyle();
      if (style) headers['X-T3ZH-Style'] = style;
    }
    try {
      const response = await fetch('http://127.0.0.1:' + updater.port + '/monitor', {
        method: 'POST', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers, signal: AbortSignal.timeout(action === 'open' ? 8000 : 3400), keepalive: action === 'close',
      });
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
      updateMonitorControls('正在打开桌面悬浮窗…');
      const opened = await monitorRequest('open');
      if (!monitorDisposed) {
        monitorActive = opened;
        if(!opened){desiredMonitor=false;void monitorRequest('close');}
        capy.native(opened);
        updateMonitorControls(opened ? '' : '桌面悬浮窗暂不可用，可继续使用应用内浮层。');
      }
    }
    monitorBusy = monitorButton.disabled = false;
    syncTimer();
    void reconcileMonitor();
  };
  function pushMonitor(sample, state, usage, composer, extra={}) {
    const count = state?.counts;
    const total = (count?.active ?? 0) + (count?.queued ?? 0) + (count?.approval ?? 0) + (count?.input ?? 0);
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
      const recent=composer?.activeThreadRuns?.find?.(r=>r.runId===sample.runId);
      const start=Date.parse(recent?.startedAt),end=Date.parse(recent?.completedAt??recent?.endedAt);
      if(Number.isFinite(start)&&end>=start)extra.duration=Math.floor((end-start)/1000);
      if(recent)extra.recent=({completed:'已完成',failed:'失败',interrupted:'已停止',cancelled:'已取消',running:'运行中'})[recent.status];
      capy.sample(sample,count?total:null,usage,extra);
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
        updateMonitorControls(capy.enabled?'桌面连接已断开，已切换到应用内桌宠。重新启用桌宠可重试。':'桌面悬浮窗已关闭或断开。');
        syncTimer();
      }
    });
  }
  function closeDesktopMonitor() {
    if (!monitorOwner) return;
    monitorDisposed = true;
    monitorActive = false;
    void monitorRequest('close');
    syncTimer();
  }
  footer.append(result, links, official, monitorSection, expand);
  panel.append(heading, settings, views, content, footer);
  root.append(make('style', style + islandCSS + `
    .panel { box-sizing: border-box; container: dashboard / inline-size;
      width: min(456px, calc(100vw - 24px)); max-height: calc(100dvh - 24px);
      display: flex; flex-direction: column; overflow: hidden; border-radius: var(--enhance-radius,16px);
      color: var(--enhance-text); background: var(--enhance-surface, var(--enhance-bg));
      border: 1px solid var(--enhance-border-strong);
      box-shadow: var(--enhance-shadow,0 16px 44px #0003); }
    .panel[data-mode="quick"] :is(.appearance,.monitor-section) { display:none; }
    .monitor-section { display:flex; gap:3px; flex-wrap:wrap; justify-content:flex-end; margin-inline-start:auto; max-width:100%; }
    .monitor-status { flex-basis:100%; }
    .pet-entry svg { width:15px; height:15px; transform:rotate(-12deg); }
    .pet-entry[aria-expanded=true] { background:var(--enhance-fill); border-color:var(--enhance-edge); }
    .setting-label { font-size:11px; font-weight:600; color:var(--enhance-muted); margin:10px 4px 5px; }
    .setting-label:first-child { margin-top:2px; }
    .setting-fold { border-top:1px solid var(--enhance-edge); padding:2px 4px; }
    .setting-fold summary,.pet-page summary { cursor:pointer; line-height:30px; font-size:12px; }
    .setting-fold[open] summary { color:var(--enhance-accent); }
    .theme-gallery { display:grid; grid-template-columns:repeat(auto-fit,minmax(84px,1fr)); gap:6px; margin-bottom:8px; }
    .theme-gallery .entry { display:flex; flex-direction:column; padding:4px; gap:4px; font-size:11px; }
    .theme-gallery .entry[aria-pressed=true] { border-color:var(--enhance-accent); color:var(--enhance-accent); background:var(--enhance-fill); }
    .theme-thumb { width:100%; aspect-ratio:1.85; border-radius:5px; display:grid; place-items:center; font-size:20px;
      background:var(--enhance-fill) center/cover; color:var(--enhance-accent); }
    .orbit-thumb { background:radial-gradient(circle at 68% 35%,#e5dbff,#827ae8 10%,#443c95 21%,transparent 22%),linear-gradient(140deg,#10132b,#5356aa); }
    .custom-theme { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; margin-bottom:8px; }
    .custom-theme > input,.theme-gallery + select { min-width:0; box-sizing:border-box; width:100%; padding:7px;
      background:var(--enhance-bg); color:inherit; border:1px solid var(--enhance-edge); border-radius:7px; }
    .custom-theme > input,.custom-theme [role=status] { grid-column:1/-1; }
    .custom-theme .choices { margin:0; flex-wrap:wrap; }
    .custom-theme [role=status]:empty { display:none; }
    .pet-head strong { min-width:0; overflow-wrap:anywhere; }
    .pet-head button { flex:none; }
    .pet-head { display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:8px; }
    .pet-head .entry { border:1px solid var(--enhance-edge); color:var(--enhance-accent); background:var(--enhance-fill); }
    .pet-head .entry[aria-pressed=false],.appearance-actions .entry:last-child { background:var(--enhance-fill); color:var(--enhance-accent); border-color:var(--enhance-accent); font-weight:600; }
    .pet-page input,.pet-page select { max-width:100%; min-width:0; padding:5px; border:1px solid var(--enhance-edge); border-radius:7px; color:inherit; background:var(--enhance-bg); }
    .pet-page details { border-top:1px solid var(--enhance-edge); margin-top:6px; }
    .monitor-button { color: var(--enhance-accent); font-size: 11px; }
    .appearance { color: var(--enhance-accent); padding: 3px 6px; }
    .rehearsal { margin: 6px 0 10px; border-block: 1px solid var(--enhance-edge);
      padding: 5px 0; font-size: 11px; }
    .rehearsal summary { cursor: pointer; line-height: 24px; color: var(--enhance-text); }
    .rehearsal summary span { float: right; font-variant-numeric: tabular-nums; color: var(--enhance-muted); }
    .reel { display: flex; gap: 8px; align-items: center; padding: 9px 6px;
      border-radius: var(--enhance-radius); background: var(--enhance-surface);
      backdrop-filter: blur(var(--enhance-blur)); }
    .reel .usage-strip { flex: 1; min-width: 0; gap: 6px; padding: 3px 10px 3px 4px; }
    .reel .energy, .reel .energy svg { width: 32px; height: 32px; }
    .reel .phase-label { white-space: nowrap; color: var(--enhance-text); }
    .reel .signal-stage { display: flex; align-items: center; flex: 1; gap: 2px;
      height: 22px; background: transparent; }
    .reel .signal-stage i { flex: 1; background: var(--signal); }
    .reel .entry { color: var(--enhance-accent); background: var(--enhance-fill); }
    .reel .entry[hidden] { display: none; }
    .rehearsal .choices { gap: 2px; margin: 5px 0 0; }
    .rehearsal .choices button { padding: 2px; }
    .rehearsal[data-still] .usage-strip, .rehearsal[data-still] .usage-strip *,
    .rehearsal[data-still] .usage-strip::before, .rehearsal[data-still] .usage-strip::after {
      animation-play-state: paused !important; transition: none !important; }
    .rehearsal:not([open]) .usage-strip, .rehearsal:not([open]) .usage-strip *,
    :host([data-zen]) .rehearsal .usage-strip *, :host([data-zen]) .rehearsal .usage-strip {
      animation: none !important; transition: none !important; }
    .appearance-settings { margin: 0 12px 10px; padding: 8px; max-height: 46dvh;
      flex-shrink: 0; border: 1px solid var(--enhance-edge);
      border-radius: var(--enhance-radius); background: var(--enhance-bg); overflow: auto; }
    .choices { display: flex; flex-wrap: wrap; gap: var(--enhance-space); margin-bottom: 6px; }
    .choices button { flex: 1 0 auto; font-size: 11px; padding: 4px; gap: 4px; color: var(--enhance-muted); }
    .choices [aria-pressed="true"], .appearance[aria-expanded="true"] {
      color: var(--enhance-accent); background: var(--enhance-fill); border-color: var(--enhance-edge); }
    .choices [aria-pressed="true"] { box-shadow: inset 0 -2px var(--enhance-accent); }
    .swatch { width: 10px; height: 10px; border-radius: 50%; }
    .appearance-actions { position:sticky; bottom:-8px; z-index:1; padding:6px 0; border-top:1px solid var(--enhance-edge); background:var(--enhance-bg); display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end;
      font-size: 11px; color: var(--enhance-muted); }
    .appearance-actions [role="status"] { margin-inline-end: auto; }
    .appearance-slider { display: grid; grid-template-columns: 6em minmax(0,1fr) 3em; align-items: center;
      gap: 6px; margin-block: 5px; }
    .appearance-slider input { width: 100%; margin: 0; accent-color: var(--enhance-accent); }
    .appearance-slider output { text-align: end; }
    .theme-library { border: 1px solid var(--enhance-edge); padding: 6px; border-radius: 8px; margin-block: 7px; }
    .theme-library summary { cursor: pointer; color: var(--enhance-accent); }
    .theme-library :is(input[type="text"],select) { display: block; box-sizing: border-box; width: 100%;
      margin: 5px 0; padding: 4px; border-radius: 6px; border: 1px solid var(--enhance-edge);
      color: var(--enhance-text); background: var(--enhance-bg); font: inherit; }
    .theme-tints label { display: inline-flex; align-items: center; gap: 3px; }
    .theme-tints input { width: 24px; padding: 0; }
    .choices button:disabled { opacity: .52; cursor: default; }
    :host([data-no-orbit]) .context-gauge .orbit, :host([data-no-flow]) .signal-stage * { animation: none; }
    :host([data-no-flow]) :is(.view-marker,.entry) { transition: none; }
    :host([data-no-flow]) .entry:active { scale: 1; }
    .panel[data-mode="quick"] { width: min(364px, calc(100vw - 24px)); }
    :host([data-docked="true"]) .panel { width: ${dockWidth}; height: calc(100dvh - 40px); max-height: none;
      border-block-end: 0; border-inline-end: 0; border-radius: 14px 0 0 0;
      border-color: var(--enhance-border);
      box-shadow: -8px 0 28px oklch(0 0 0 / .08); }
    :host([data-docked="true"]) .content { flex: 1; }
    .panel:focus { outline: none; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
      padding: 12px 14px 10px; }
    .heading-title, .heading-actions { display: flex; align-items: center; gap: 8px; }
    .brand-icon { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px;
      border-radius: 7px; background: color-mix(in srgb, var(--enhance-accent) 13%, transparent);
      color: var(--enhance-accent); }
    .brand-icon svg { width: 13px; height: 13px; }
    .heading-actions .close { padding: 4px; min-height: 26px; width: 26px; border-radius: 7px; color: var(--enhance-muted); }
    .language { border-radius: 999px; border-color: var(--enhance-border); color: var(--enhance-muted);
      padding: 2px 9px; min-height: 25px; gap: 5px; font-size: 11px; font-weight: 550; }
    .lang-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--enhance-border-strong);
      transition: background 150ms ease; }
    .language[aria-pressed="true"] { color: var(--enhance-accent);
      background: color-mix(in srgb, var(--enhance-accent) 12%, transparent);
      border-color: color-mix(in srgb, var(--enhance-accent) 32%, transparent); }
    .language[aria-pressed="true"] .lang-dot { background: var(--enhance-accent); }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    [hidden] { display: none !important; }
    strong { font-size: 13.5px; font-weight: 650; letter-spacing: -.01em; }
    p { margin: 0; color: var(--enhance-muted); }
    .content { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 2px 14px 14px;
      display: flex; flex-direction: column; gap: 10px; scrollbar-width: thin;
      scrollbar-color: var(--enhance-border-strong) transparent; }
    .content::-webkit-scrollbar { width: 6px; }
    .content::-webkit-scrollbar-track { background: transparent; }
    .content::-webkit-scrollbar-thumb { background: var(--enhance-border-strong); border-radius: 999px; }
    footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px; padding: 8px 12px;
      border-top: 1px solid var(--enhance-border); background: color-mix(in srgb, var(--enhance-text) 2%, transparent); }
    .links { display: flex; color: var(--enhance-muted); }
    .links .entry { padding-inline: 5px; color: inherit; text-decoration: none; }
    .update-result { flex-basis: 100%; padding: 2px 4px 6px; overflow-wrap: anywhere; color: var(--enhance-muted); }
    .release { display: flex; align-items: center; flex-wrap: wrap; gap: 3px; }
    .release strong { color: var(--enhance-ok); margin-inline-end: auto; }
    .release .entry { font-size: 11.5px; padding-inline: 5px; text-decoration: none; }
    .release button { color: var(--enhance-text); background: var(--enhance-fill); }
    .release .install { padding-inline: 9px; background: #1d4ed8; color: white; }
    .release .install:hover { background: #1e40af; color: white; }
    .release .install:disabled { cursor: wait; opacity: .7; }
    .update-result code { display: block; user-select: all; }
    .update-result a { color: var(--enhance-accent); }
    .official { color: var(--enhance-muted); font-size: 11.5px; }
    .expand { margin-inline-start: auto; color: var(--enhance-accent); font-size: 11.5px; font-weight: 550; gap: 3px; }
    .views { display: flex; gap: 3px; margin: 0 14px 10px; padding: 3px; border-radius: 10px;
      background: var(--enhance-fill); border: 1px solid var(--enhance-border); }
    .views .entry { flex: 1; color: var(--enhance-muted); white-space: nowrap; padding: 4px 6px; min-height: 26px;
      border-radius: 7px; font-size: 11.5px; }
    .views [aria-pressed="true"] { background: var(--enhance-bg); border-color: var(--enhance-border);
      color: var(--enhance-text); font-weight: 600; box-shadow: 0 1px 3px oklch(0 0 0 / .08); }
    .panel[data-mode="quick"] > .views, .panel[data-mode="quick"] .language,
    .panel:not([data-mode="quick"]) .expand { display: none; }

    .content > * { flex-shrink: 0; }
    .content { overflow-wrap: anywhere; }
    .views { position: relative; }
    .view-marker { position: absolute; inset: auto auto 0 0; width: 20%; height: 2px;
      pointer-events: none; background: var(--enhance-accent);
      transform: translateX(calc(100% * var(--view-index, 0))); }
    .copy-check { color: var(--enhance-ok); }
    .panel[data-mode="full"] .bento-card[data-spotlight] {
      background: radial-gradient(circle at var(--light-x) var(--light-y),
        var(--enhance-spotlight,transparent),transparent 140px),var(--enhance-card); }
    @media (prefers-reduced-motion: no-preference) {
      .view-marker { transition: transform 240ms cubic-bezier(.2,.75,.3,1); }
      .entry { transition-property: scale, background-color, color, border-color, box-shadow; }
      .entry:active { scale: .96; }
    }
    :host([data-suspended]) :is(.orbit,.pulse-dot) { animation-play-state: paused; }
    .panel[data-mode="full"] .views { padding: 0; background: none; border: 0;
      border-bottom: 1px solid var(--enhance-border); border-radius: 0; }
    .panel[data-mode="full"] .views .entry { border: 0; border-radius: 0; padding-block: 8px; }
    .panel[data-mode="full"] .views [aria-pressed="true"] { color: var(--enhance-accent);
      background: none; box-shadow: none; }
    .context-gauge { display: flex; align-items: center; justify-content: center;
      flex-direction: column; position: relative; isolation: isolate; margin: -8px auto;
      width: min(100%, clamp(190px, 28dvh, 272px)); aspect-ratio: 1; container-type: inline-size;
      background: radial-gradient(circle, transparent 30%, color-mix(in srgb,var(--enhance-accent) 10%,transparent) 53%,transparent 70%);
      color: var(--enhance-muted); }
    .panel[data-mode="quick"] .context-gauge { width: min(100%, 162px); }
    .panel[data-mode="quick"] .context-gauge strong { font-size: 21px; }
    .context-gauge > svg { position: absolute; inset: 0; width: 100%; height: 100%; stroke: none;
      filter: drop-shadow(0 0 4px color-mix(in srgb,var(--enhance-accent) 30%,transparent)); z-index: -1; }
    .context-gauge .orbit { stroke-width: .8; opacity: .65; transform-origin: 0 0; }
    @media (prefers-reduced-motion: no-preference) {
      .context-gauge .orbit { animation: orbit 32s linear infinite; }
      @keyframes orbit { to { transform: rotate(360deg); } }
    }
    .context-gauge strong { font-size: 13cqi; font-weight: 600; color: var(--enhance-text); line-height: 1.25; }
    .context-gauge span { font-size: clamp(10px,4.6cqi,12px); }
    .context-arc { stroke-width: 6; stroke: var(--enhance-accent); }
    .context-gauge[data-tone="warn"] .context-arc { stroke: var(--enhance-warn); }
    .context-gauge[data-tone="urgent"] .context-arc { stroke: var(--enhance-danger); }
    .panel[data-mode="full"] .usage-tile strong { font-size: 19px; }
    .panel[data-mode="full"] :is(.bento-card,.usage-tile,.kpi-box) {
      box-shadow: inset 0 1px 0 light-dark(#fff9,#ffffff09);
      background: linear-gradient(130deg,light-dark(#ffffff75,#ffffff06),transparent 70%),var(--enhance-card); }
    @supports (backdrop-filter: blur(1px)) {
      .panel { backdrop-filter: blur(var(--enhance-blur,10px)); }
    }
    .panel[data-mode="full"] .usage-tile { padding: 10px 12px; }
    .quota-label { overflow-wrap: anywhere; }
    .quota .meter > span { background-image: linear-gradient(90deg,transparent,#fff3); }
    /* Bento Cards & Typography */
    .model-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .model-pill { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 3px 9px;
      border-radius: 999px; background: var(--enhance-card); border: 1px solid var(--enhance-border);
      font-size: 11px; color: var(--enhance-text); font-weight: 550; overflow: hidden; }
    .model-pill .dot { width: 6px; height: 6px; border-radius: 999px; background: var(--enhance-accent); flex: none; }
    .model-pill span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bento-card { padding: 11px 12px; border-radius: var(--enhance-radius,12px); background: var(--enhance-card);
      border: 1px solid var(--enhance-border); display: flex; flex-direction: column; gap: 8px; }
    .card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .card-title { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600;
      color: var(--enhance-text); }
    .card-title svg { width: 13px; height: 13px; color: var(--enhance-muted); }
    .pill-badge { display: inline-flex; align-items: center; gap: 4px; padding: 1px 7px; border-radius: 999px;
      font-size: 10.5px; font-weight: 550; font-variant-numeric: tabular-nums;
      background: var(--enhance-fill); color: var(--enhance-muted); border: 1px solid var(--enhance-border); }
    .pill-badge[data-tone="ok"] { color: var(--enhance-ok);
      background: color-mix(in srgb, var(--enhance-ok) 12%, transparent);
      border-color: color-mix(in srgb, var(--enhance-ok) 26%, transparent); }
    .pill-badge[data-tone="warn"] { color: var(--enhance-warn);
      background: color-mix(in srgb, var(--enhance-warn) 12%, transparent);
      border-color: color-mix(in srgb, var(--enhance-warn) 26%, transparent); }
    .pill-badge[data-tone="urgent"] { color: var(--enhance-danger);
      background: color-mix(in srgb, var(--enhance-danger) 12%, transparent);
      border-color: color-mix(in srgb, var(--enhance-danger) 26%, transparent); }
    .usage-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 7px; }
    .usage-tile { padding: 9px 10px; background: var(--enhance-card); border: 1px solid var(--enhance-border);
      border-radius: var(--enhance-radius,11px); min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .usage-tile .tile-label { display: inline-flex; align-items: center; gap: 4px; color: var(--enhance-muted); font-size: 11px; }
    .usage-tile .tile-label svg { width: 12px; height: 12px; }
    .usage-tile strong { font-size: 15.5px; font-weight: 700; letter-spacing: -.02em; font-variant-numeric: tabular-nums; line-height: 1.2; }
    .usage-tile[data-tone="ok"] strong { color: var(--enhance-ok); }
    .usage-tile[data-tone="warn"] strong { color: var(--enhance-warn); }
    .usage-tile[data-tone="urgent"] strong { color: var(--enhance-danger); }
    .usage-tile .tile-sub { font-size: 10px; color: var(--enhance-muted); font-variant-numeric: tabular-nums;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    /* Progress Meters & Stacked Bar */
    .meter { height: 5px; border-radius: 999px; background: var(--enhance-fill); overflow: hidden; }
    .meter > span { display: block; height: 100%; border-radius: inherit; background: var(--enhance-accent);
      transition: width 220ms ease, background 180ms ease; }
    .meter[data-tone="ok"] > span { background: var(--enhance-ok); }
    .meter[data-tone="warn"] > span { background: var(--enhance-warn); }
    .meter[data-tone="urgent"] > span { background: var(--enhance-danger); }
    .stacked-bar { display: flex; height: 8px; border-radius: 999px; overflow: hidden;
      background: var(--enhance-fill); gap: 1.5px; }
    .stacked-seg { height: 100%; min-width: 2px; transition: width 220ms ease; }
    .seg-uncached { background: var(--enhance-input); }
    .seg-cached { background: var(--enhance-cache); }
    .seg-output { background: var(--enhance-output); }
    .legend-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    .legend-item { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
    .legend-label { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; color: var(--enhance-muted); }
    .legend-dot { width: 7px; height: 7px; border-radius: 2px; flex: none; }
    .legend-val { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--enhance-text); }
    .kv-list { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, max-content); gap: 5px 10px;
      margin: 0; padding-top: 6px; border-top: 1px solid var(--enhance-border); font-size: 11.5px; }
    .kv-list dt { color: var(--enhance-muted); }
    .kv-list dd { margin: 0; text-align: end; font-variant-numeric: tabular-nums; font-weight: 550; overflow-wrap: anywhere; }

    /* Quota rows */
    .quota-list { display: flex; flex-direction: column; gap: 10px; }
    .quota { display: flex; flex-direction: column; gap: 5px; }
    .quota-line { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .quota-label { font-size: 11.5px; color: var(--enhance-text); font-weight: 500; }
    .quota-meta { font-size: 10.5px; color: var(--enhance-muted); }
    .footnote { font-size: 10.5px; color: var(--enhance-muted); opacity: .85; }

    /* History Chart & Table */
    .chart-wrap { position: relative; height: 92px; padding-top: 6px; }
    .chart-grid { position: absolute; inset: 6px 0 0; display: flex; flex-direction: column; justify-content: space-between;
      pointer-events: none; }
    .chart-grid span { border-top: 1px dashed var(--enhance-border); }
    .chart { position: relative; height: 100%; display: flex; align-items: flex-end; gap: 4px; }
    .column { height: 100%; display: flex; flex: 1; flex-direction: column-reverse; justify-content: flex-start;
      border-radius: 4px 4px 0 0; overflow: hidden; opacity: .9; transition: opacity 120ms ease, transform 120ms ease; }
    .column:hover { opacity: 1; transform: translateY(-1px); }
    .column span { width: 100%; min-height: 1px; }
    .chart-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 10.5px; color: var(--enhance-muted); }
    .chart-legend span { display: inline-flex; align-items: center; gap: 4px; }
    .timeline { margin: 0 0 0 5px; padding: 0 0 0 15px; list-style: none; border-left: 1px solid var(--enhance-edge); }
    .timeline li { position: relative; margin-bottom: 10px; }
    .timeline li::before { content: ''; position: absolute; left: -20px; top: 15px; border-radius: 50%;
      width: 8px; height: 8px; background: var(--enhance-accent); box-shadow: 0 0 0 4px var(--enhance-bg); }
    .timeline time { color: var(--enhance-muted); font-size: 11px; }
    .chart .column { border: none; padding: 0; background: transparent; min-width: 0; }
    .chart .column span { background-image: linear-gradient(90deg, #ffffff26, transparent); }
    .chart .column:is(:hover, :focus-visible) { box-shadow: inset 0 0 0 1px var(--enhance-edge); opacity: 1; }
    .trend-detail { min-height: 2.9em; color: var(--enhance-muted); font-size: 11px; white-space: pre-line; }
    .chart-wrap .chart { gap: 3px; }
    .signal-modes { display: flex; flex-wrap: wrap; gap: 4px; }
    .signal-modes [aria-pressed="true"] { color: var(--enhance-accent); border-color: var(--enhance-edge);
      background: var(--enhance-fill); }
    .signal-stage { height: 68px; overflow: hidden; border-radius: 8px;
      background: repeating-linear-gradient(0deg,transparent 0 16px,var(--enhance-border) 16px 17px); }
    .signal-stage svg { width: 100%; height: 100%; color: var(--enhance-accent); }
    .signal-stage path { vector-effect: non-scaling-stroke; }
    .signal-stage .echo { color: var(--enhance-cache); opacity: .32; }
    .signal-stage i { display: block; width: 100%; height: var(--height); border-radius: 2px;
      background: linear-gradient(var(--enhance-accent),var(--enhance-cache)); }
    .signal-stage[data-mode="bars"] { display: grid; grid-template-columns: repeat(28,minmax(0,1fr));
      gap: 3px; align-items: center; padding-inline: 8px; }
    @media (prefers-reduced-motion: no-preference) {
      .signal-stage[data-active] path:not(.echo) { stroke-dasharray: 13 3; animation: signal-flow 2.8s linear infinite; }
      .signal-stage[data-active] i { animation: signal-scale 1.6s ease-in-out infinite alternate; animation-delay: var(--delay); }
      @keyframes signal-flow { to { stroke-dashoffset: -64; } }
      @keyframes signal-scale { from { transform: scaleY(.4); opacity: .55; } to { transform: scaleY(1); opacity: 1; } }
    }
    :host([data-suspended]) .signal-stage * { animation-play-state: paused; }
    .chart-wrap .chart:has(.column:hover) .column:not(:hover) { opacity: .6; }
    .mini-tag { display: inline-block; margin-inline-start: 4px; padding: 0 4px; border-radius: 4px;
      font-size: 9.5px; background: var(--enhance-fill); color: var(--enhance-muted); }

    /* Agent Activity & Task Board */
    .kpi-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
    .kpi-box { padding: 8px 6px; border-radius: 10px; background: var(--enhance-card);
      border: 1px solid var(--enhance-border); display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .kpi-box .kpi-label { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; color: var(--enhance-muted); white-space: nowrap; }
    .kpi-box strong { font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .status-dot { width: 6px; height: 6px; border-radius: 999px; flex: none; background: var(--enhance-muted); }
    .status-dot[data-tone="ok"] { background: var(--enhance-ok); }
    .status-dot[data-tone="warn"] { background: var(--enhance-warn); }
    .status-dot[data-tone="urgent"] { background: var(--enhance-danger); }
    .status-dot[data-tone="accent"] { background: var(--enhance-accent); }
    .agent-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; }
    .galaxy-toolbar { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
    .heat-frame { display: grid; grid-template-columns: 15px minmax(0,1fr); gap: 5px; }
    .heat-weekdays, .usage-heatmap { display: grid; grid-template-rows: repeat(7,12px); gap: 3px; }
    .heat-weekdays { font-size: 9px; color: var(--enhance-muted); }
    .usage-heatmap { grid-auto-flow: column; padding: 2px; overflow-x: auto; }
    .heat-cell { width: 12px; height: 12px; padding: 0; border: 0; border-radius: 3px; background: var(--enhance-fill); }
    .heat-cell[data-level="missing"] { background: none; border: 1px dashed var(--enhance-border-strong); }
    .heat-cell[data-level="1"] { background: color-mix(in srgb,var(--enhance-cache) 30%,var(--enhance-bg)); }
    .heat-cell[data-level="2"] { background: color-mix(in srgb,var(--enhance-cache) 50%,var(--enhance-bg)); }
    .heat-cell[data-level="3"] { background: color-mix(in srgb,var(--enhance-cache) 72%,var(--enhance-bg)); }
    .heat-cell[data-level="4"] { background: var(--enhance-cache); }
    .heat-cell:is(:hover,:focus-visible) { outline: 1px solid var(--enhance-accent); outline-offset: 0; }
    .heat-detail { min-height: 1.5em; font-variant-numeric: tabular-nums; }
    .recap-dialog {
      box-sizing: border-box; width: min(760px,94vw); max-height: 92dvh; overflow: auto;
      color: var(--enhance-text); background: var(--enhance-bg); box-shadow: var(--enhance-shadow);
      border: 1px solid var(--enhance-edge); border-radius: var(--enhance-radius);
      padding: clamp(12px,3vw,30px); font: inherit; overscroll-behavior: contain;
    }
    .recap-dialog::backdrop { background: #060918ad; backdrop-filter: blur(10px); }
    .recap-dialog .card-head { margin-bottom: 16px; }
    .recap-dialog .card-head strong { font-size: 18px; }
    .recap-rail { display: flex; gap: 4px; margin-block: 4px; }
    .recap-rail span { flex: 1; height: 3px; border-radius: 3px; background: var(--enhance-border); }
    .recap-rail [data-lit] { background: var(--enhance-accent); }
    .recap-reading {
      --ink: var(--enhance-accent); container-type: inline-size;
      position: relative; isolation: isolate; overflow: hidden; border-radius: var(--enhance-radius);
      background: radial-gradient(ellipse at 50% 105%,color-mix(in srgb,var(--ink) 14%,transparent),transparent 70%),
        var(--enhance-bg); text-align: center;
    }
    .recap-reading:is([data-chapter="usage"],[data-chapter="model"]) { --ink: var(--enhance-input); }
    .recap-reading:is([data-chapter="award"],[data-chapter="poster"]) { --ink: var(--enhance-cache); }
    .recap-reading::before, .recap-reading::after {
      content: ''; position: absolute; pointer-events: none; z-index: -1; inset: 50% auto auto 50%;
      width: 84%; aspect-ratio: 1; border: 1px solid color-mix(in srgb,var(--ink) 15%,transparent);
      border-radius: 50%; transform: translate(-50%,-50%) rotate(-18deg) scaleY(.58);
    }
    .recap-reading::after { width: 95%; border-style: dashed; transform: translate(-50%,-50%) rotate(18deg) scaleY(.54); }
    .recap-reading[data-chapter="calendar"]::before, .recap-reading[data-chapter="calendar"]::after { display:none; }
    .recap-frame { display:flex; flex-direction:column; align-items:center; justify-content:center;
      box-sizing:border-box; min-height:224px; padding:20px 12px; gap:10px; overflow-wrap:anywhere; }
    .recap-frame > * { max-width:100%; }
    .recap-frame strong { color:var(--ink); font-size:clamp(26px,11cqi,80px); line-height:1.15;
      font-variant-numeric: tabular-nums; letter-spacing:-.035em; }
    .recap-frame strong[data-long="true"] { font-size:clamp(19px,6.6cqi,48px); }
    .recap-frame .recap-hint { font-size:11px; }
    .recap-reading[data-chapter="poster"] .recap-frame {
      min-height: unset; width:min(82%,330px); aspect-ratio: 4/5; margin:18px auto;
      border:1px solid var(--enhance-edge); border-radius:var(--enhance-radius);
      box-shadow:var(--enhance-shadow); background:var(--enhance-surface); container-type:inline-size;
    }
    .recap-stamp { border-top:1px solid var(--enhance-edge); padding-top:10px; font-size:11px; }
    .recap-dialog .recap-frame { min-height:clamp(270px,48dvh,490px); gap:18px; font-size:16px; }
    .recap-dialog .recap-hint { font-size:13px; }
    .recap-calendar { display:grid; width:100%; gap:2px; grid-template-rows:repeat(7,auto); }
    .recap-calendar i { aspect-ratio:1; background:var(--enhance-border-strong); border-radius:30%; }
    .recap-calendar [data-missing] { background:none; box-shadow:inset 0 0 0 1px var(--enhance-border); }
    .recap-index { color:var(--enhance-muted); font-variant-numeric:tabular-nums; white-space:nowrap; }
    .recap-nav { margin-block:8px; }
    .recap-nav .entry { padding-inline:6px; }
    .recap-nav [aria-disabled="true"] { color:var(--enhance-muted); cursor:default; opacity:.62; }
    .recap-nav .entry:last-child { margin-inline-start:auto; color:var(--enhance-accent); background:var(--enhance-fill); }
    .recap-dialog .footnote { overflow-wrap:anywhere; }
    .galaxy-toolbar [aria-pressed="true"] { background: var(--enhance-fill); color: var(--enhance-accent);
      border-color: var(--enhance-edge); }
    .galaxy-map { display: block; width: 100%; height: clamp(200px, 33vh, 390px);
      border: 1px solid var(--enhance-border); border-radius: 12px;
      background: radial-gradient(ellipse at 50% 45%,var(--enhance-fill),transparent),var(--enhance-bg);
      touch-action: none; cursor: grab; }
    .galaxy-map:active { cursor: grabbing; }
    .galaxy-jump { box-sizing:border-box; width:100%; min-width:0; max-width:100%;
      border:1px solid var(--enhance-edge); border-radius:8px; padding:6px 8px;
      color:var(--enhance-text); background:var(--enhance-bg); font:inherit; text-overflow:ellipsis; }
    .galaxy-map:focus-visible { outline:2px solid var(--enhance-focus); outline-offset:1px; }
    .galaxy-map :is(.galaxy-orbit,.galaxy-edge,.galaxy-particles) { vector-effect: non-scaling-stroke; pointer-events: none; }
    .galaxy-orbit { stroke: var(--enhance-border-strong); stroke-dasharray: 2 5; }
    .galaxy-edge { stroke: var(--enhance-accent); opacity: .4; }
    .galaxy-particles { stroke: var(--enhance-cache); stroke-width: 2; stroke-dasharray: 1 14; }
    .galaxy-label { font-size: 12px; fill: var(--enhance-muted); stroke: none; pointer-events: none; }
    .galaxy-captions .galaxy-label { font-size:13px; paint-order:stroke; stroke:var(--enhance-bg);
      stroke-width:4px; stroke-linejoin:round; fill:var(--enhance-text); }
    .galaxy-captions [data-rank="0"] { fill:var(--enhance-accent); font-weight:750; }
    .galaxy-captions [data-rank="1"] { fill:var(--enhance-warn); font-weight:650; }
    .galaxy-map [data-dim] { opacity:.23; }
    .galaxy-map [data-dim]:is(:hover,:focus-visible) { opacity:1; }
    .galaxy-map .galaxy-edge[data-connected] { stroke-width:2; opacity:1; }
    .galaxy-map .galaxy-particles[data-dim] { visibility:hidden; animation-play-state:paused; }
    .galaxy-alert { fill:currentColor; stroke:none; font-size:13px; font-weight:800; }
    .galaxy-halo { fill:none; stroke:currentColor; stroke-width:1.5; opacity:0; }
    .galaxy-node[data-neighbor] .galaxy-halo { opacity:.75; stroke-dasharray:3 4; }
    .galaxy-node[aria-pressed="true"] .galaxy-halo { opacity:1; stroke-dasharray:20 6 3 6;
      filter:drop-shadow(0 0 3px currentColor); }
    .galaxy-node:focus-visible .galaxy-halo { opacity:1; stroke:var(--enhance-focus); }
    @media(prefers-reduced-motion:no-preference) {
      :host(:not([data-zen]):not([data-no-flow])) .galaxy-map :is(.galaxy-node,.galaxy-edge,.galaxy-halo) {
        transition:opacity 180ms ease; }
    }
    .galaxy-node { color: var(--enhance-accent); cursor: pointer; }
    .galaxy-node[data-tone="ok"] { color: var(--enhance-ok); }
    .galaxy-node[data-tone="warn"] { color: var(--enhance-warn); }
    .galaxy-node[data-tone="urgent"] { color: var(--enhance-danger); }
    .galaxy-hit { fill: transparent; stroke: none; }
    .galaxy-core { stroke: currentColor; fill: color-mix(in srgb,currentColor 16%,var(--enhance-bg)); }
    .galaxy-center { stroke: none; fill: currentColor; }
    .galaxy-node:is(:focus-visible,[aria-pressed="true"]) .galaxy-core { stroke-width: 4; }
    .galaxy-departing { fill: var(--enhance-accent); stroke: none; }
    .galaxy-detail { display: grid; gap: 3px; }
    .galaxy-detail a { color: var(--enhance-accent); justify-self: start; }
    :host([data-galaxy-expanded]) { inset: 0 !important; overflow: auto; background: var(--enhance-bg); }
    :host([data-galaxy-expanded]) .panel { width: 100vw; height: 100dvh; max-height: none; border-radius: 0; }
    :host([data-galaxy-expanded]) :is(.panel > header,.panel > .views,.panel > footer,.content > .galaxy-toolbar) { display: none; }
    :host([data-galaxy-expanded]) .galaxy-map { height: calc(100dvh - 255px); min-height: 170px; }
    @media(prefers-reduced-motion:no-preference) {
      .galaxy-particles { animation: galaxy-stream 1.8s linear infinite; }
      @keyframes galaxy-stream { to { stroke-dashoffset: -30; } }
    }
    :host([data-suspended]) .galaxy-particles { animation-play-state: paused; }
    :host([data-no-particles]) .galaxy-particles { display: none; }
    .agent-text { min-width: 0; display: grid; gap: 2px; }
    .agent-text small { font-size: 10.5px; color: var(--enhance-muted); }
    .agent-list .agent-text a:focus-visible, .task-row a:focus-visible { white-space: normal; }
    .agent-icon { width: 28px; height: 28px; display: grid; place-items: center;
      background: var(--enhance-fill); border-radius: 9px; flex: none; }
    .agent-icon svg { color: inherit; }
    .agent-icon[data-tone="urgent"] { color: var(--enhance-danger); }
    .agent-icon[data-tone="warn"] { color: var(--enhance-warn); }
    .agent-icon[data-tone="ok"] { color: var(--enhance-ok); }
    .agent-list .agent-text { flex: 1; }
    .agent-list .pill-badge, .task-row .pill-badge { flex: none; }
    .coverage { padding: 8px 10px; border-inline-start: 2px solid var(--enhance-warn);
      background: var(--enhance-fill); font-size: 11px; }
    .task-row .last-result { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--enhance-muted); }
    .task-row .last-result[data-failed] { color: var(--enhance-danger); }
    .card-title svg { flex: none; }
    .card-head .pill-badge { flex: none; }
    .card-head .card-title { min-width: 0; }
    .kpi-row .kpi-box strong { font-size: 19px; }
    .kpi-row .kpi-box[data-status="approval"] { color: var(--enhance-danger); border-color: currentColor; }
    .kpi-row .kpi-box[data-status="input"] { color: var(--enhance-warn); border-color: currentColor; }
    .agent-list li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 0;
      border-bottom: 1px solid var(--enhance-border); }
    .agent-list li:last-child { border-bottom: 0; padding-bottom: 0; }
    .agent-list li:first-child { padding-top: 2px; }
    .agent-list a, .task-row a { color: var(--enhance-text); text-decoration: none; font-weight: 500;
      min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .agent-list a:hover, .task-row a:hover { color: var(--enhance-accent); text-decoration: underline; }
    .shortcut-bar { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
    .shortcut-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      padding: 6px 10px; border-radius: 9px; text-decoration: none; font-size: 11.5px; font-weight: 550;
      color: var(--enhance-text); background: var(--enhance-card); border: 1px solid var(--enhance-border);
      transition: background 150ms ease, border-color 150ms ease, color 150ms ease; }
    .shortcut-btn svg { width: 12px; height: 12px; color: var(--enhance-muted); }
    .shortcut-btn:hover { background: var(--enhance-card-hover); border-color: var(--enhance-border-strong); color: var(--enhance-accent); }
    .shortcut-btn:hover svg { color: var(--enhance-accent); }
    .task-list { display: flex; flex-direction: column; }
    .task-row { display: flex; flex-direction: column; gap: 3px; padding: 7px 0;
      border-bottom: 1px solid var(--enhance-border); }
    .task-row:last-child { border-bottom: 0; padding-bottom: 0; }
    .task-row:first-child { padding-top: 2px; }
    .task-row-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .task-row p { font-size: 10.5px; color: var(--enhance-muted); }

    /* Global Insights & Per-Model Breakdown */
    .range-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .range-tabs { display: inline-flex; gap: 2px; padding: 2px; border-radius: 999px;
      background: var(--enhance-fill); border: 1px solid var(--enhance-border); }
    .range-btn { padding: 2px 9px; min-height: 22px; border: 0; border-radius: 999px;
      background: transparent; color: var(--enhance-muted); font-size: 11px; font-weight: 550;
      transition: background 140ms ease, color 140ms ease; }
    .range-btn[aria-pressed="true"] { background: var(--enhance-bg); color: var(--enhance-text);
      box-shadow: 0 1px 2px oklch(0 0 0 / .08); }
    .insights-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
    .day-axis { display: flex; justify-content: space-between; font-size: 10px; color: var(--enhance-muted); }
    .model-list .meter > span { background: linear-gradient(90deg,var(--enhance-accent),var(--enhance-input)); }
    .model-list { display: flex; flex-direction: column; gap: 9px; }
    .model-row { display: flex; flex-direction: column; gap: 4px; }
    .model-row-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
    .model-row-id { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
    .model-name { font-size: 11.5px; font-weight: 600; color: var(--enhance-text);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .provider-tag { flex: none; max-width: 42%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
      padding: 0 5px; border-radius: 999px; font-size: 9.5px; font-weight: 550;
      text-transform: uppercase; letter-spacing: .02em; background: var(--enhance-fill);
      color: var(--enhance-muted); border: 1px solid var(--enhance-border); }
    .model-row-val { flex: none; font-size: 11.5px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--enhance-text); }
    .model-row-meta { display: flex; justify-content: space-between; gap: 8px; font-size: 10px;
      color: var(--enhance-muted); font-variant-numeric: tabular-nums; }

    /* Empty State */
    .empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; gap: 6px; padding: 22px 14px; border-radius: 12px;
      background: var(--enhance-card); border: 1px dashed var(--enhance-border-strong); }
    .empty-state svg { width: 20px; height: 20px; color: var(--enhance-muted); opacity: .7; }
    .empty-state p { font-size: 11.5px; color: var(--enhance-muted); }

    /* Keep the same hierarchy in a narrow dock and a floating panel. */
    .heading-actions, .heading-actions .close { flex: none; }
    .heading-actions .close { color: var(--enhance-text); }
    .heading-actions .close:hover { color: var(--enhance-danger); }
    .panel :is(.usage-tile,.kpi-box,.context-gauge) strong {
      font-variant-numeric: lining-nums tabular-nums; font-weight: 700; }
    .status-dot[data-tone="warn"] { border-radius: 1px; transform: rotate(45deg); }
    .status-dot[data-tone="urgent"] { border-radius: 1px; }
    .panel :is(.choices,.views) .entry:focus-visible { outline-offset: -2px; }
    .rehearsal summary:focus-visible { outline-offset: 0; border-radius: 4px; }
    @container dashboard (max-width: 360px) {
      header { padding: 9px 10px; gap: 4px; flex-wrap: nowrap; }
      .heading-title { min-width: 0; gap: 5px; }
      .heading-title strong { font-size: 13px; overflow-wrap: anywhere; }
      .heading-actions { gap: 3px; }
      .heading-actions .appearance { padding-inline:4px; font-size:12px; }
      .monitor-button { padding-inline:4px; }
      .heading-title .brand-icon { display:none; }
      .language { padding-inline: 6px; }
      .views { margin: 0 8px 7px; gap: 0; }
      .views .entry { padding-inline: 2px; font-size: 11.5px; }
      .appearance-settings { margin: 0 8px 6px; padding: 6px; }
      .appearance-settings .choices[aria-label="主题"] {
        display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); }
      .appearance-settings .choices button { padding-inline: 2px; gap: 3px; }
      .appearance-slider { grid-template-columns: 5.5em minmax(0,1fr) 3em; gap: 4px; }
      .reel { gap: 4px; padding-inline: 2px; }
      .reel .usage-strip { gap: 4px; padding-right: 6px; }
      .reel .signal-stage { gap: 1px; }
      .content { padding: 3px 9px 10px; gap: 7px; }
      .context-gauge { max-width: 190px; }
      .bento-card { padding: 9px; }
      .card-head, .model-row-meta { flex-wrap: wrap; gap: 4px; }
      .card-head .pill-badge { white-space: normal; max-width: 100%; box-sizing: border-box; }
      .usage-summary, .insights-grid, .kpi-row {
        grid-template-columns: repeat(2,minmax(0,1fr)); gap: 5px; }
      .usage-summary .usage-tile:last-child:nth-child(odd), .usage-tile[data-long-value] {
        grid-column: 1 / -1; }
      .panel[data-mode="full"] .usage-tile, .kpi-box { padding: 8px; }
      .panel[data-mode="full"] .usage-tile strong, .kpi-row .kpi-box strong {
        font-size: clamp(15px,5.3cqi,18px); }
      .usage-tile .tile-sub { white-space: normal; overflow-wrap: anywhere; }
      .usage-tile .tile-label svg, .shortcut-btn svg { display: none; }
      .legend-grid { gap: 4px; }
      .legend-label { gap: 3px; }
      .chart-wrap .chart { gap: 1px; }
      .kv-list { grid-template-columns: minmax(0, 2fr) minmax(0,3fr); gap: 5px; }
      .model-row-val { max-width: 50%; text-align: end; }
      .shortcut-btn { padding-inline: 4px; white-space: normal; }
      footer { padding: 6px 8px; }
      .links { flex-wrap: wrap; }
      .links .entry { padding-inline: 3px; }
    }
    @container dashboard (max-width: 320px) {
      .brand-icon { display: none; }
      .agent-icon { width: 20px; height: 20px; border-radius: 6px; }
      .agent-list li, .task-row-head { gap: 5px; }
      .agent-list .pill-badge, .task-row .pill-badge {
        max-width: 45%; white-space: normal; box-sizing: border-box; }
      .panel[data-mode="full"] .views .entry { padding-block: 6px; }
      .context-gauge { max-width: 164px; }
      .rehearsal .choices { display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); }
      .rehearsal .choices button { padding-inline: 0; }
      .appearance-actions { gap: 2px; }
      .appearance-actions .entry { padding-inline: 4px; }
      .legend-grid { grid-template-columns: 1fr; }
      .legend-item { flex-direction: row; justify-content: space-between; align-items: baseline; gap: 6px; }
      .legend-val { text-align: end; }
      .empty-state { padding: 14px 8px; }
    }
    @container dashboard (max-width: 300px) {
      header { flex-wrap:wrap; }
      .heading-actions { margin-inline-start:auto; }
    }
    @container dashboard (max-width: 265px) {
      .usage-summary, .insights-grid, .shortcut-bar { grid-template-columns: 1fr; }
      .rehearsal .choices, .appearance-settings .choices[aria-label="主题"] {
        grid-template-columns: repeat(3,minmax(0,1fr)); }
      .reel .signal-stage { display: none; }
      .lang-dot { display: none; }
    }
  `), panel);

  const scrollPositions = new Map();
  let galaxy, showGalaxy = false;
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
      ['uncached', firstLabel, 'seg-uncached'], ['cached', '缓存读取', 'seg-cached'], ['output', '输出', 'seg-output'],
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
    return [make('p', '单位 Token · 聚焦图表后用方向键查看', 'footnote'), wrap, axis, legend, detail];
  }

  function renderHistory(history) {
    if (!history.length) {
      content.append(emptyBox('当前会话尚无已加载的逐轮用量记录。'));
      return;
    }
    const time = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const points = history.map((turn, index) => {
      const date = turn.completedAt == null ? '时间未上报' : time.format(turn.completedAt);
      const known = turn.input != null && turn.cached != null && turn.cached <= turn.input;
      const rate = known && turn.input > 0 ? percent.format(turn.cached / turn.input) : '—';
      const tick = '#' + (index + 1);
      return { ...turn, tick, id: turn.turnId, date, rate, uncached: known ? turn.input - turn.cached : null,
        heading: tick + ' · ' + date + ' · 命中 ' + rate + (turn.partial ? ' · 部分数据' : '') };
    });
    const card = make('div', '', 'bento-card');
    const head = make('div', '', 'card-head');
    const title = make('span', '', 'card-title');
    title.append(icon('tokens'), '逐轮 Token 趋势');
    head.append(title, pill('最近 ' + points.length + ' 轮'));
    card.append(head, ...trend(points, '未缓存输入'));
    const timeline = make('ol', '', 'timeline');
    timeline.setAttribute('aria-label', '逐轮 Token 明细，最新在前');
    for (const point of points.reverse()) {
      const item = make('li', '', 'bento-card');
      const header = make('div', '', 'card-head');
      const date = make('time', point.tick + ' · ' + point.date);
      if (point.partial) date.append(make('span', '部分', 'mini-tag'));
      header.append(date, pill('命中 ' + point.rate));
      const values = make('div', '', 'legend-grid');
      for (const [label, amount, cls] of [
        ['未缓存输入', point.uncached, 'seg-uncached'], ['缓存读取', point.cached, 'seg-cached'], ['输出', point.output, 'seg-output'],
      ]) {
        const field = make('div', '', 'legend-item');
        const caption = make('span', '', 'legend-label');
        caption.append(make('span', '', 'legend-dot ' + cls), label);
        field.append(caption, make('span', format(integer, amount), 'legend-val'));
        values.append(field);
      }
      item.append(header, values);
      if (point.input != null) item.append(make('p', '输入合计 ' + integer.format(point.input), 'footnote'));
      timeline.append(item);
    }
    content.append(card, timeline);
  }
  function renderActivity() {
    if (!activity) {
      closeGalaxy();
      content.append(emptyBox('当前桌面尚未提供可读取的会话状态。'));
      return;
    }
    const meta = {
      approval: { label: '等待审批', tone: 'urgent' },
      input: { label: '等待输入', tone: 'warn' },
      active: { label: '运行中', tone: 'ok' },
      queued: { label: '排队中', tone: 'normal' },
    };
    const switcher = make('div', '', 'galaxy-toolbar');
    switcher.setAttribute('role', 'group');
    switcher.setAttribute('aria-label', 'Agent 视图');
    for (const [label, graph] of [['列表', false], ['星系', true]]) {
      const button = make('button', label, 'entry');
      button.type = 'button';
      button.dataset.focusKey = 'agent-' + label;
      button.setAttribute('aria-pressed', String(showGalaxy === graph));
      button.onclick = () => {
        if (showGalaxy === graph) return;
        if (!graph) closeGalaxy();
        showGalaxy = graph;
        update();
      };
      switcher.append(button);
    }
    content.append(switcher);
    if (showGalaxy) {
      const rows = activity.topology ?? activity.rows;
      if (!rows.length) {
        closeGalaxy();
        galaxy?.dispose();
        galaxy = undefined;
        content.append(emptyBox('当前没有运行中或等待处理的会话。'));
        return;
      }
      galaxy ??= createAgentGalaxy(make, meta, () => effectEnabled('particles') &&
        !reducedMotion.matches && !document.hidden);
      content.append(galaxy.card);
      galaxy.update(rows);
      return;
    }
    const kpiRow = make('div', '', 'kpi-row');
    for (const [key, info] of Object.entries(meta)) {
      const count = activity.counts[key];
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
    if (!activity.rows.length) {
      content.append(emptyBox('当前没有运行中或等待处理的会话。'));
      return;
    }
    for (const [title, states] of [['需要你处理', ['approval', 'input']], ['执行队列', ['active', 'queued']]]) {
      const rows = states.flatMap(status => activity.rows.filter(row => row.status === status));
      if (!rows.length) continue;
      const card = make('div', '', 'bento-card');
      const head = make('div', '', 'card-head');
      head.append(make('span', title, 'card-title'), pill(rows.length + ' 个会话'));
      const items = make('ul', '', 'agent-list');
      for (const task of rows) {
        const info = meta[task.status];
        const line = make('li');
        const mark = make('span', '', 'agent-icon');
        mark.dataset.tone = info.tone;
        mark.append(icon(task.status));
        const text = make('div', '', 'agent-text');
        const canOpen = [task.id, task.environmentId].every(id => /^[A-Za-z0-9_-]+$/.test(id));
        const name = make(canOpen ? 'a' : 'span', task.title);
        name.title = task.title;
        if (canOpen) {
          name.href = '/' + encodeURIComponent(task.environmentId) + '/' + encodeURIComponent(task.id);
          name.dataset.focusKey = JSON.stringify(['agent', task.environmentId, task.id]);
        }
        text.append(name, make('small', task.project + ' · ' + task.environment));
        line.append(mark, text, pill(info.label, info.tone));
        items.append(line);
      }
      card.append(head, items);
      content.append(card);
    }
  }
  function renderTasks() {
    const shortcuts = make('div', '', 'shortcut-bar');
    for (const [label, href] of [['官方定时任务', '/settings/scheduled-tasks'], ['官方工作流', '/workflows']]) {
      const link = make('a', label, 'shortcut-btn');
      link.dataset.focusKey = href;
      link.href = href;
      link.append(icon('external'));
      shortcuts.append(link);
    }
    content.append(shortcuts);
    if (!taskBoard || !tasks.length) {
      content.append(emptyBox(taskBoard ? '暂无可读取的环境。' : '当前桌面构建未适配任务数据。'));
      return;
    }
    const labels = {
      blocked: ['受策略限制', 'urgent'], disabled: ['已停用', 'normal'], enabled: ['已启用', 'ok'],
      running: ['运行中', 'ok'], waiting: ['等待中', 'warn'], paused: ['已暂停', 'warn'],
      completed: ['已完成', 'ok'], stopped: ['已停止', 'normal'], skipped: ['已跳过', 'normal'],
      cancelled: ['已取消', 'normal'], never: ['从未运行', 'normal'], succeeded: ['成功', 'ok'], failed: ['失败', 'urgent'],
    };
    const time = value => new Date(value).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    for (const environment of tasks) {
      for (const [key, name] of [['scheduled', '定时任务'], ['workflows', '工作流']]) {
        const stream = environment[key];
        const card = make('div', '', 'bento-card');
        const head = make('div', '', 'card-head');
        const title = make('span', '', 'card-title');
        title.append(icon(key === 'scheduled' ? 'context' : 'workflows'), name + ' · ' + environment.label);
        head.append(title);
        if (stream.state === 'ready') head.append(pill(stream.total + ' 项'));
        card.append(head);
        if (stream.state !== 'ready' || !stream.rows.length) {
          const status = { loading: '正在读取…', unavailable: '当前环境未提供数据', ready: '暂无记录' };
          card.append(make('p', status[stream.state]));
          content.append(card);
          continue;
        }
        const items = make('div', '', 'task-list');
        for (const task of stream.rows) {
          const row = make('div', '', 'task-row');
          const rowHead = make('div', '', 'task-row-head');
          const query = new URLSearchParams({ env: environment.id, run: task.id });
          const link = make('a', task.title ?? '未命名任务');
          link.title = link.textContent;
          link.href = key === 'scheduled' ? '/settings/scheduled-tasks' : '/workflows?' + query;
          link.dataset.focusKey = JSON.stringify([key, environment.id, task.id]);
          const [statusLabel, statusTone] = labels[task.status] ?? ['未知状态', 'normal'];
          rowHead.append(link, pill(statusLabel, statusTone));
          const details = [];
          if (task.next) details.push('下次 ' + time(task.next));
          if (task.last) details.push((key === 'scheduled' ? '上次 ' : '更新 ') + time(task.last));
          row.append(rowHead);
          if (details.length) row.append(make('p', details.join(' · ')));
          if (task.lastStatus) {
            const result = make('span', '上次结果 · ' + (labels[task.lastStatus]?.[0] ?? '未知'), 'last-result');
            result.toggleAttribute('data-failed', task.lastStatus === 'failed');
            row.append(result);
          }
          items.append(row);
        }
        card.append(items);
        if (stream.total > stream.rows.length) {
          card.append(make('p', '显示 ' + stream.rows.length + ' / ' + stream.total + ' 条，完整记录见官方页面。', 'footnote'));
        }
        content.append(card);
      }
    }
  }
  function quotaPeriod(window) {
    if (window.durationMinutes && window.durationMinutes < 1440) {
      return window.durationMinutes % 60 === 0 ? window.durationMinutes / 60 + 'h' : window.durationMinutes + 'm';
    }
    if (window.kind === 'weekly' || /^(?:每周|周额度|week(?:ly)?\b)/i.test(window.label)) return '周';
    if (/^(?:会话|session\b)/i.test(window.label)) return '会话';
    if (window.kind === 'monthly' || /^(?:月额度|month(?:ly)?\b)/i.test(window.label)) return '月';
    const hours = /^(\d+(?:\.\d+)?)\s*(?:hours?\b|h\b|小时)/i.exec(window.label);
    return hours ? hours[1] + 'h' : window.kind === 'session' ? '短周期' : '额度';
  }
  function countdown(current, resetsAt) {
    const end = Date.parse(resetsAt);
    if (!Number.isFinite(end)) return '';
    let minutes = Math.ceil((end - current) / 60000);
    if (minutes <= 0) return '已到重置时间，等待供应商更新';
    const days = Math.floor(minutes / 1440);
    minutes %= 1440;
    const hours = Math.floor(minutes / 60);
    minutes %= 60;
    const parts = [days && days + '天', hours && hours + '小时', minutes && minutes + '分钟'].filter(Boolean);
    return parts.slice(0, 2).join(' ') + '后重置';
  }
  function renderInline() {
    const value = data ?? {};
    const limits = value.quota ?? [];
    const tightest = [...limits].sort((a, b) => a.remaining - b.remaining)[0];
    const regular = [
      ['context', '上下文', value.contextRate, percent, usageTone(value.contextRate), null],
      ['tokens', 'Token', value.total, compact, 'normal', null],
      ['cache', '缓存', value.cacheRate, percent, cacheTone(value.cacheRate), null],
    ].filter(([, , amount]) => amount != null);
    const compactMode = collapsed || density === 'narrow' || Boolean(run.label);
    const visibleLimits = !compactMode && density === 'normal'
      ? [...new Set([limits[0], tightest, limits[1]])].filter(Boolean).slice(0, 2)
      : [tightest].filter(Boolean);
    const quotaMetrics = visibleLimits.map(limit => ['quota', quotaPeriod(limit), limit.remaining, percent, quotaTone(limit.remaining)]);
    const elapsed = run.elapsed != null && ['active','thinking','output','agents','command'].includes(run.phase) &&
      !collapsed && density !== 'narrow' ? run.elapsed : null;
    const badgeKey = JSON.stringify([run.key, run.runId, run.phase, run.label, elapsed, density, collapsed, regular, limits]);
    if (badgeKey === chromeKey) return;
    const oldWidth = inline.button.offsetWidth;
    const animate = chromeKey != null;
    chromeKey = badgeKey;
    setIslandPhase(strip, run.phase);
    strip.toggleAttribute('data-collapsed', collapsed);
    island.start(run, value.contextRate, usageTone(value.contextRate));
    const contextLabels = regular.map(([, name, amount, printer]) => name + ' ' + printer.format(amount));
    const quotaLabels = limits.map(limit => limit.label + '剩余 ' + percent.format(limit.remaining));
    const description = ['上下文与缓存', run.label, ...contextLabels].filter(Boolean).join('，');
    inline.button.setAttribute('aria-label', description);
    quotaButton.setAttribute('aria-label', ['供应商额度', ...quotaLabels].join('，'));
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
      content.append(emptyBox('当前桌面构建未适配全局洞察数据。'));
      return;
    }
    const rangeBar = make('div', '', 'range-bar');
    const rangeTitle = make('span', '统计周期', 'footnote');
    const rangeTabs = make('div', '', 'range-tabs');
    rangeTabs.setAttribute('role', 'group');
    rangeTabs.setAttribute('aria-label', '洞察时间范围');
    for (const span of [7, 30]) {
      const btn = make('button', '近 ' + span + ' 天', 'range-btn');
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
    calendarTabs.setAttribute('aria-label', '热力图统计周期');
    const calendarPeriods = { month:'本月', year:'今年', 'last-year':'去年' };
    for (const [period, label] of Object.entries(calendarPeriods)) {
      const button = make('button', label, 'entry');
      button.type = 'button';
      button.dataset.focusKey = 'range-' + period;
      button.setAttribute('aria-pressed', String(insightsDays === period));
      button.onclick = () => { if (insightsDays !== period) { insightsDays = period; update(); } };
      calendarTabs.append(button);
    }
    const periodLabel = calendarPeriods[insightsDays] ?? '近 ' + insightsDays + ' 天';
    content.append(rangeBar, calendarTabs);

    const summary = aggregateInsights(insights);
    if (summary.state === 'loading') {
      content.append(emptyBox('正在读取' + periodLabel + '全局用量…'));
      return;
    }
    if (summary.state !== 'ready') {
      content.append(emptyBox(summary.state === 'empty' ? '暂无可读取的环境。' : '当前环境暂未提供全局用量数据。'));
      return;
    }
    if (summary.environmentCount < insights.length) {
      const excluded = insights.filter(env => env.summary?.state !== 'ready').map(env => env.label || env.id);
      content.append(make('p', '已汇总 ' + summary.environmentCount + ' / ' + insights.length +
        ' 个环境，未计入：' + excluded.join('、'), 'coverage'));
    }
    const kpiGrid = make('div', '', 'insights-grid');
    const kpis = [
      ['tokens', periodLabel + '费用', summary.costUsd > 0 ? currency.format(summary.costUsd) : '未计价', 'normal',
        summary.environmentCount > 1 ? summary.environmentCount + ' 个环境汇总' : '按本地记录汇总'],
      ['cache', '缓存已省', summary.cacheSavingsUsd > 0 ? currency.format(summary.cacheSavingsUsd) : '$0.00',
        summary.cacheSavingsUsd > 0 ? 'ok' : 'normal',
        summary.cacheRate != null ? '全局命中 ' + percent.format(summary.cacheRate) : '暂无缓存统计'],
      ['insights', '累计 Token', compact.format(summary.totalTokens), 'normal',
        integer.format(summary.records) + ' 次请求 · ' + integer.format(summary.sessions) + ' 会话'],
      ['cache', '缓存命中率', summary.cacheRate != null ? percent.format(summary.cacheRate) : '未上报',
        cacheTone(summary.cacheRate), '缓存读取 ' + compact.format(summary.cached)],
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

    if (insightsDays === 30 || !Number.isInteger(insightsDays)) {
      renderReports ??= createInsightReports(make, integer, showReportPoster, () => effectEnabled('flow'));
      content.append(...renderReports(summary, insightsDays));
    }
    if (summary.daily.length && Number.isInteger(insightsDays)) {
      const trendCard = make('div', '', 'bento-card');
      const head = make('div', '', 'card-head');
      const cardTitle = make('span', '', 'card-title');
      cardTitle.append(icon('insights'), '近 ' + insightsDays + ' 天用量趋势');
      head.append(cardTitle, pill(summary.daily.length + ' 天'));
      trendCard.append(head);

      const points = summary.daily.map(day => ({
        ...day, id: day.day, tick: day.day.slice(5).replace('-', '/'),
        ...(day.reported === false ? { uncached: null, cached: null, output: null } : {}),
        heading: day.reported === false ? day.day + ' · 无返回记录' : day.day + ' · ' + integer.format(day.totalTokens) + ' Token · ' +
          (day.costUsd > 0 ? currency.format(day.costUsd) : '未计价') + ' · ' + integer.format(day.records) + ' 次请求',
      }));
      trendCard.append(...trend(points, '未缓存/写入'));
      content.append(trendCard);
    }

    const modelCard = make('div', '', 'bento-card');
    const modelHead = make('div', '', 'card-head');
    const modelTitle = make('span', '', 'card-title');
    modelTitle.append(icon('tokens'), '按模型用量分布');
    modelHead.append(modelTitle, pill(summary.models.length + ' 模型'));
    modelCard.append(modelHead);
    if (!summary.models.length) {
      modelCard.append(make('p', periodLabel + '暂无模型用量记录。'));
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
        const left = '占比 ' + percent.format(item.share) + (item.cacheRate != null ? ' · 缓存 ' + percent.format(item.cacheRate) : '');
        meta.append(make('span', left), make('span', integer.format(item.records) + ' 次请求'));
        row.append(rowHead, meter, meta);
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
    label.append(icon('insights'), '活动动画');
    heading.append(label, pill(run.label || '待机'));
    const controls = make('div', '', 'signal-modes');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', '活动动画样式');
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
    for (const [key, text] of [['wave','波形'], ['bars','频谱'], ['pulse','脉冲']]) {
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
    card.append(heading, controls, stage, make('p', '生成速率暂无数据 · 波形仅表示活动状态', 'footnote'));
    return card;
  }

  function render() {
    const value = data ?? {};
    panel.dataset.mode = mode;
    const contextOnly = mode === 'quick' && view === 'overview';
    title.textContent = mode === 'full' ? '星空驾驶舱' : contextOnly ? '上下文与缓存' : '供应商额度';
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
    if (view === 'insights') {
      renderInsights();
      return;
    }
    if (view === 'tasks') {
      renderTasks();
      return;
    }
    if (view !== 'activity') closeGalaxy();
    if (view === 'activity') {
      renderActivity();
      return;
    }
    if (!data) {
      if (view === 'overview' && mode === 'full' && activeForm) content.append(activitySignal());
      content.append(emptyBox(!knownUsageBuild ? '此桌面构建尚未适配会话用量。' :
        activeForm ? '当前会话暂无可用的用量数据。' : '打开一个会话以查看用量。'));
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
    if (view === 'overview') {
      gauge ??= createContextGauge();
      content.append(gauge(value, usageTone(value.contextRate), compact, percent, integer));
    }
    const tiles = make('div', '', 'usage-summary');
    for (const [name, label, amount, printer, tone, sub] of [
      ['tokens', '本会话累计处理', value.total, compact, 'normal', value.total != null ? integer.format(value.total) + ' Token' : null],
      ['cache', '缓存命中', value.cacheRate, percent, cacheTone(value.cacheRate), value.cachePeriod],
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
      tiles.append(tile);
    }
    if (view !== 'quota' && tiles.childElementCount) content.append(tiles);
    if (view === 'overview' && mode === 'full') content.append(activitySignal());
    if (contextOnly && value.used != null && value.max != null) {
      content.append(list([['剩余上下文', integer.format(Math.max(0, value.max - value.used)) + ' tokens']]));
    }

    if (mode === 'full') {
      const hasTurnData = value.input != null || value.output != null || value.cached != null;
      const turnCard = make('div', '', 'bento-card');
      const turnHead = make('div', '', 'card-head');
      const turnTitle = make('span', '', 'card-title');
      turnTitle.append(icon('tokens'), '最近一轮构成');
      turnHead.append(turnTitle);
      if (value.cacheRate != null && value.cachePeriod === '最近一轮') {
        turnHead.append(pill('缓存 ' + percent.format(value.cacheRate), cacheTone(value.cacheRate)));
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
            [uncached ?? 0, 'seg-uncached', '未缓存输入'],
            [cached, 'seg-cached', '缓存读取'],
            [output, 'seg-output', '输出'],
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
          ['未缓存输入', uncached, 'seg-uncached'],
          ['缓存读取', value.cached, 'seg-cached'],
          ['输出', value.output, 'seg-output'],
        ]) {
          const item = make('div', '', 'legend-item');
          const cap = make('span', '', 'legend-label');
          cap.append(make('span', '', 'legend-dot ' + cls), label);
          item.append(cap, make('span', format(integer, amount), 'legend-val'));
          legend.append(item);
        }
        turnCard.append(legend);
      } else {
        turnCard.append(make('p', '当前会话暂无单轮 Token 明细。'));
      }
      if (value.input != null && (value.cached == null || value.cached > value.input)) {
        turnCard.append(list([['输入总量', integer.format(value.input)]]));
      }
      content.append(turnCard);
    }

    if (!contextOnly) {
      const quotaCard = make('div', '', 'bento-card');
      const quotaHead = make('div', '', 'card-head');
      const quotaTitle = make('span', '', 'card-title');
      quotaTitle.append(icon('quota'), '当前供应商额度');
      quotaHead.append(quotaTitle);
      if (value.quota.length) quotaHead.append(pill(value.quota.length + ' 档'));
      quotaCard.append(quotaHead);
      if (value.quota.length) {
        const quotaList = make('div', '', 'quota-list');
        for (const window of value.quota) {
          const resetsAt = Date.parse(window.resetsAt);
          const tone = quotaTone(window.remaining);
          const quota = make('div', '', 'quota'), line = make('div', '', 'quota-line');
          const meter = make('div', '', 'meter'), fill = make('span');
          line.append(make('span', window.label, 'quota-label'), pill('剩余 ' + percent.format(window.remaining), tone));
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
          quotaCard.append(make('p', '额度更新于 ' + new Date(value.quotaCheckedAt).toLocaleString('zh-CN'), 'footnote'));
        }
      } else {
        quotaCard.append(make('p', '未上报'));
      }
      content.append(quotaCard);
    }
    if (contextOnly && !tiles.childElementCount && value.used == null) {
      content.append(emptyBox('等待当前会话上报用量。'));
    }
    if (trigger) position();
  }
  function update() {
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
    if (control && inline.host.parentElement !== control) control.append(inline.host);
    else if (!control) inline.host.remove();
    if (current) {
      const span = current.getBoundingClientRect().width;
      density = span < 560 ? 'narrow' : span < 635 ? 'compact' : 'normal';
      inline.host.dataset.density = density;
    }
    const menu = [...document.querySelectorAll('[data-slot="sidebar-content"]')].find(element =>
      !element.closest('[role="dialog"]') && visible(element));
    if (menu && sidebar.host.parentElement !== menu) menu.prepend(sidebar.host);
    else if (!menu) sidebar.host.remove();
    try { activity = readActivity?.(menu, Boolean(trigger) && view === 'activity' && showGalaxy) ?? null; }
    catch { activity = null; }
    tasks = taskBoard?.setEnvironments(trigger && view === 'tasks' ? activity?.environments ?? [] : []) ?? [];
    insights = insightsBoard?.setEnvironments((trigger && view === 'insights') || capy.wantsToday ? activity?.environments ?? [] : [], trigger && view === 'insights' ? insightsDays : 7) ?? [];
    const pending = activity ? activity.counts.approval + activity.counts.input : 0;
    const running = activity ? activity.counts.active + activity.counts.queued : 0;
    const nextSidebarKey = pending + ':' + running;
    if (nextSidebarKey !== sidebarKey) {
      sidebarKey = nextSidebarKey;
      const badges = [];
      if (pending) badges.push(make('span', '待处理 ' + pending, 'counter urgent'));
      if (running) {
        const runBadge = make('span', '', 'counter running');
        runBadge.append(make('span', '', 'pulse-dot'), '在途 ' + running);
        badges.push(runBadge);
      }
      sidebar.button.replaceChildren(icon('dashboard'), make('span', '星空驾驶舱', 'name'), ...badges);
    }
    if (trigger === sidebar.button && !menu && control && mode === 'full') {
      trigger.setAttribute('aria-expanded', 'false');
      trigger = inline.button;
      trigger.setAttribute('aria-expanded', 'true');
    }
    if (trigger && !docked && !trigger.getRootNode().host?.isConnected) dismiss();
    official.hidden = (mode === 'quick' && view === 'overview') || !officialUsage();
    if (translation) language.setAttribute('aria-pressed', String(translation.enabled()));
    let composer, timeline, monitorMeta;
    try {
      data = current ? readUsage(current, Boolean(trigger) && view === 'history', (props, rows, meta) => {
        monitorMeta=meta;
        composer = props;
        timeline = rows;
      },capy.wantsTokens) : null;
    } catch { data = null; }
    workspace?.update(current, composer);
    const previousRun = run;
    const before = previousRun.key;
    run = trackRun(composer, timeline, activity);
    ambient?.state(before === run.key && ['active','thinking','output','command','agents'].includes(run.phase));
    if (monitorActive||capy.enabled) pushMonitor(sampleMonitorRun(composer, timeline, activity), activity,data,composer,monitorMeta);
    if (run.phase === 'completed' && (previousRun.phase !== 'completed' ||
        previousRun.key !== run.key || previousRun.runId !== run.runId)) {
      completionSound(run.key, run.runId);
    }
    if (before !== run.key && mode === 'quick' && trigger) dismiss();
    if (!composing || before !== run.key) renderInline();
    if (!trigger) return;
    const scope = JSON.stringify([mode, view, view === 'insights' ? insightsDays : ['overview', 'history'].includes(view) ? data?.threadKey ?? location.pathname : null]);
    const payload = view === 'activity' ? activity : view === 'tasks' ? tasks : view === 'insights' ? insights : data;
    const signal = view === 'overview' && mode === 'full' ? [run.phase, run.label] : null;
    const key = JSON.stringify([Boolean(current), scope, payload, signal, view === 'activity' && showGalaxy]);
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
  language.addEventListener('click', () => { translation?.toggle(); update(); });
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
    inline.host.toggleAttribute('data-paused', document.hidden);
    panelHost.toggleAttribute('data-suspended', document.hidden);
    ambient?.visibility();
    workspace?.visibility();
    if (document.hidden) {
      rehearsal?.pause();
      galaxy?.pause();
      clearMotion();
      island.stop();
      stopAudio();
      trackRun(null);
      taskBoard?.setEnvironments([]);
      insightsBoard?.setEnvironments([]);
    } else { update(); position(); }
    syncTimer();
  };
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  document.head.append(dockRules);
  document.body.append(panelHost);
  update();
  checkVersion();
  const updateTimer = setInterval(checkVersion, 6 * 60 * 60 * 1000);
  window.addEventListener('pagehide', closeDesktopMonitor);
  const resumeDesktopMonitor = () => { monitorDisposed = false; if(capy.enabled)capy.start(); updateMonitorControls(); syncTimer(); };
  window.addEventListener('pageshow', resumeDesktopMonitor);
  function poll() {
    if (!document.hidden) { update(); return; }
    if (!monitorActive || monitorBusy) return;
    let composer, timeline, snapshot, monitorMeta, usage=null;
    try {
      if (activeForm?.isConnected) usage=readUsage(activeForm, false, (props, items, meta) => {
        monitorMeta=meta;
        composer = props;
        timeline = items;
      },capy.wantsTokens);
      snapshot = readActivity?.(sidebar.host.parentElement);
    } catch { /* A hidden or suspended host may have no current state. */ }
    insights=insightsBoard?.setEnvironments(capy.wantsToday?snapshot?.environments??[]:[],7)??[];
    pushMonitor(sampleMonitorRun(composer, timeline, snapshot), snapshot, usage,composer,monitorMeta);
  }
  let timer, disposed = false;
  function syncTimer() {
    if (disposed) {
      if (timer) { clearInterval(timer); timer = undefined; }
      return;
    }
    const needed = !document.hidden || monitorActive;
    if (needed && !timer) timer = setInterval(poll, 750);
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
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('pointerdown', onPointer, true);
    document.removeEventListener('keydown', onKey, true);
    inline.host.remove();
    sidebar.host.remove();
    panelHost.remove();
    dockRules.remove();
  };
}
