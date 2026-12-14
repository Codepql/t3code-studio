// Runs in the desktop renderer. Only the adapter supplies data to this view.
export function mountSessionDashboard(readUsage, readActivity, taskBoard, translation, knownUsageBuild = true, insightsBoard = null, aggregateInsights = null, packageVersion, updater = null) {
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
    context: 'M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0m8-5v5l3 2',
    tokens: 'M5 7.5 12 4l7 3.5-7 3.5-7-3.5Zm0 4.5 7 3.5 7-3.5m-14 4.5 7 3.5 7-3.5',
    cache: 'M5 12a7 7 0 0 1 12-5l2 2m0-4v4h-4m4 3a7 7 0 0 1-12 5l-2-2m0 4v-4h4',
    quota: 'M4 13a8 8 0 1 1 16 0v3H4v-3Zm8 0 4-4',
    dashboard: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    close: 'm6 6 12 12M6 18 18 6',
    next: 'm9 6 6 6-6 6',
    external: 'M7 17 17 7m0 0H9m8 0v8',
    insights: 'M4 19h16M7 16v-5m5 5V7m5 9v-8',
    empty: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm4 5h8m-6 3h4',
  };
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', shapes[name]);
    svg.append(path);
    return svg;
  }
  function progressRing(ratio, tone) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 18 18');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('ring');
    if (tone) svg.dataset.tone = tone;
    const radius = 6.5;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(1, ratio ?? 0));
    const track = document.createElementNS(ns, 'circle');
    track.setAttribute('cx', '9');
    track.setAttribute('cy', '9');
    track.setAttribute('r', String(radius));
    track.classList.add('ring-track');
    const arc = document.createElementNS(ns, 'circle');
    arc.setAttribute('cx', '9');
    arc.setAttribute('cy', '9');
    arc.setAttribute('r', String(radius));
    arc.setAttribute('stroke-dasharray', `${(clamped * circumference).toFixed(2)} ${circumference.toFixed(2)}`);
    arc.classList.add('ring-fill');
    svg.append(track, arc);
    return svg;
  }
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
      font: 12px/1.45 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    button { font: inherit; color: inherit; cursor: pointer; }
    button:focus-visible, a:focus-visible { outline: 2px solid var(--enhance-accent); outline-offset: 2px; }
    svg { width: 14px; height: 14px; flex: none; stroke: currentColor; stroke-width: 1.7; fill: none;
      stroke-linecap: round; stroke-linejoin: round; }
    .entry { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 0;
      max-width: 100%; min-height: 27px; box-sizing: border-box; padding: 3px 8px; border: 1px solid transparent;
      border-radius: 8px; background: transparent; font-variant-numeric: tabular-nums;
      transition: background 150ms ease, border-color 150ms ease, color 150ms ease, box-shadow 150ms ease; }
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
    .ring { width: 13px; height: 13px; transform: rotate(-90deg); }
    .ring-track { fill: none; stroke: var(--enhance-border-strong); stroke-width: 2.2; }
    .ring-fill { fill: none; stroke: var(--enhance-accent); stroke-width: 2.2; stroke-linecap: round;
      transition: stroke-dasharray 220ms ease, stroke 180ms ease; }
    .ring[data-tone="ok"] .ring-fill { stroke: var(--enhance-ok); }
    .ring[data-tone="warn"] .ring-fill { stroke: var(--enhance-warn); }
    .ring[data-tone="urgent"] .ring-fill { stroke: var(--enhance-danger); }
    :host([data-density="compact"]) .metric[data-kind="cache"]:not(:first-child) { display: none; }
    @media (hover: hover) {
      .entry:hover { background: var(--enhance-fill); color: var(--enhance-text); }
      .summary:hover { background: var(--enhance-card-hover); border-color: var(--enhance-border-strong); color: var(--enhance-text); }
    }
    @media (prefers-reduced-motion: reduce) {
      .entry, .ring-fill, .meter > span { transition: none !important; }
      .pulse-dot { animation: none !important; }
    }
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
  const strip = make('div', '', 'usage-strip');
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
  const sidebar = entry('增强仪表盘', 'entry sidebar');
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
  const panel = make('section', '', 'panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '增强仪表盘');
  panel.tabIndex = -1;
  const heading = make('header');
  const title = make('strong', '增强仪表盘');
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
  headerActions.append(language, close);
  heading.append(headerTitle, headerActions);
  const content = make('div', '', 'content');
  const views = make('div', '', 'views');
  views.setAttribute('role', 'group');
  views.setAttribute('aria-label', '仪表盘视图');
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
  views.append(overviewButton, historyButton, insightsButton, activityButton, tasksButton);
  const footer = make('footer');
  const official = make('button', '官方用量', 'entry official');
  official.type = 'button';
  official.hidden = true;
  const expand = make('button', '打开完整仪表盘', 'entry expand');
  expand.type = 'button';
  expand.append(icon('next'));
  const links = make('div', '', 'links');
  const github = make('a', 'GitHub', 'entry');
  github.href = 'https://github.com/Codepql/t3code-zh-cn';
  github.target = '_blank';
  github.rel = 'noopener noreferrer';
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
  footer.append(result, links, official, expand);
  panel.append(heading, views, content, footer);
  root.append(make('style', style + `
    .panel { box-sizing: border-box; width: min(456px, calc(100vw - 24px)); max-height: calc(100dvh - 24px);
      display: flex; flex-direction: column; overflow: hidden; border-radius: 16px;
      color: var(--enhance-text); background: var(--enhance-bg);
      border: 1px solid var(--enhance-border-strong);
      box-shadow: 0 20px 50px oklch(0 0 0 / .18), 0 4px 12px oklch(0 0 0 / .08); }
    .panel[data-mode="quick"] { width: min(364px, calc(100vw - 24px)); }
    :host([data-docked="true"]) .panel { width: ${dockWidth}; height: calc(100dvh - 40px); max-height: none;
      border-block-end: 0; border-inline-end: 0; border-radius: 14px 0 0 0;
      border-color: var(--enhance-border);
      box-shadow: -8px 0 28px oklch(0 0 0 / .08); }
    :host([data-docked="true"]) .content { flex: 1; }
    .panel:focus { outline: none; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 8px;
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

    /* Bento Cards & Typography */
    .model-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .model-pill { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 3px 9px;
      border-radius: 999px; background: var(--enhance-card); border: 1px solid var(--enhance-border);
      font-size: 11px; color: var(--enhance-text); font-weight: 550; overflow: hidden; }
    .model-pill .dot { width: 6px; height: 6px; border-radius: 999px; background: var(--enhance-accent); flex: none; }
    .model-pill span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bento-card { padding: 11px 12px; border-radius: 12px; background: var(--enhance-card);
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
      border-radius: 11px; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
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
    .table-wrap { border-radius: 12px; border: 1px solid var(--enhance-border); overflow: hidden; background: var(--enhance-card); }
    table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; font-size: 11px; }
    thead th { text-align: right; padding: 6px 8px; font-weight: 600; color: var(--enhance-muted); font-size: 10.5px;
      background: color-mix(in srgb, var(--enhance-text) 4%, transparent); border-bottom: 1px solid var(--enhance-border); }
    tbody td { text-align: right; padding: 6px 8px; border-bottom: 1px solid var(--enhance-border); }
    tbody tr:last-child td { border-bottom: 0; }
    tbody tr:hover { background: var(--enhance-card-hover); }
    th:first-child, td:first-child { text-align: left; }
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
    .day-axis { display: flex; gap: 4px; margin-top: 4px; font-size: 9.5px; color: var(--enhance-muted);
      font-variant-numeric: tabular-nums; }
    .day-axis span { flex: 1; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .model-list { display: flex; flex-direction: column; gap: 9px; }
    .model-row { display: flex; flex-direction: column; gap: 4px; }
    .model-row-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
    .model-row-id { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
    .model-name { font-size: 11.5px; font-weight: 600; color: var(--enhance-text);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .provider-tag { flex: none; padding: 0 5px; border-radius: 999px; font-size: 9.5px; font-weight: 550;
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
  `), panel);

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
      if (event.pointerType !== 'mouse' || (trigger && !preview)) return;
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
    const top = rect.top >= height + 20 ? rect.top - height - 8 : rect.bottom + 8;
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
    if (!hovering) panel.focus({ preventScroll: true });
  }
  const onPointer = event => {
    const nodes = event.composedPath();
    if (trigger && !docked && !nodes.includes(panelHost) && !nodes.includes(trigger)) dismiss();
  };
  const onKey = event => {
    if (event.key === 'Escape' && trigger && (!docked || event.composedPath().includes(panelHost))) {
      event.stopPropagation();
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
  function renderHistory(history) {
    const count = history.length;
    if (!count) {
      content.append(emptyBox('当前会话尚无已加载的逐轮用量记录。'));
      return;
    }
    const time = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const chartCard = make('div', '', 'bento-card');
    const head = make('div', '', 'card-head');
    const cardTitle = make('span', '', 'card-title');
    cardTitle.append(icon('tokens'), '逐轮 Token 趋势');
    head.append(cardTitle, pill('最近 ' + count + ' / 20 轮'));
    chartCard.append(head);

    const wrap = make('div', '', 'chart-wrap');
    const grid = make('div', '', 'chart-grid');
    grid.setAttribute('aria-hidden', 'true');
    grid.append(make('span'), make('span'), make('span'));
    const chart = make('div', '', 'chart');
    chart.setAttribute('aria-hidden', 'true');
    const breakdown = history.map(turn => {
      const cached = turn.cached ?? 0;
      const uncached = Math.max(0, (turn.input ?? 0) - cached);
      const output = turn.output ?? 0;
      return { turn, uncached, cached, output, total: uncached + cached + output };
    });
    const max = Math.max(1, ...breakdown.map(item => item.total));
    for (const item of breakdown) {
      const column = make('div', '', 'column');
      const date = item.turn.completedAt === null ? '未上报' : time.format(item.turn.completedAt);
      const hitRate = item.turn.input > 0 && item.turn.cached != null ? ' · 缓存命中 ' + percent.format(item.turn.cached / item.turn.input) : '';
      column.title = `${date}\n未缓存输入 ${format(integer, item.uncached)} · 缓存读取 ${format(integer, item.turn.cached)} · 输出 ${format(integer, item.turn.output)}${hitRate}`;
      for (const [amount, cls] of [[item.uncached, 'seg-uncached'], [item.cached, 'seg-cached'], [item.output, 'seg-output']]) {
        if (!(amount > 0)) continue;
        const bar = make('span', '', cls);
        bar.style.height = (amount / max * 100).toFixed(2) + '%';
        column.append(bar);
      }
      chart.append(column);
    }
    wrap.append(grid, chart);

    const legend = make('div', '', 'chart-legend');
    for (const [label, cls] of [['未缓存输入', 'seg-uncached'], ['缓存读取', 'seg-cached'], ['输出', 'seg-output']]) {
      const item = make('span');
      item.append(make('span', '', 'legend-dot ' + cls), label);
      legend.append(item);
    }
    chartCard.append(wrap, legend);
    content.append(chartCard);

    const tableWrap = make('div', '', 'table-wrap');
    const table = make('table'), thead = make('thead'), tbody = make('tbody'), headers = make('tr');
    table.setAttribute('aria-label', '逐轮 Token 明细');
    for (const label of ['完成时间', '输入', '缓存读取', '输出']) {
      const column = make('th', label);
      column.scope = 'col';
      headers.append(column);
    }
    thead.append(headers);
    for (const turn of history.slice().reverse()) {
      const row = make('tr');
      const date = turn.completedAt === null ? '未上报' : time.format(turn.completedAt);
      const timeCell = make('td', date);
      if (turn.partial) timeCell.append(make('span', '部分', 'mini-tag'));
      row.append(timeCell);
      for (const key of ['input', 'cached', 'output']) row.append(make('td', format(integer, turn[key])));
      tbody.append(row);
    }
    table.append(thead, tbody);
    tableWrap.append(table);
    content.append(tableWrap);
  }
  function renderActivity() {
    if (!activity) {
      content.append(emptyBox('当前桌面尚未提供可读取的会话状态。'));
      return;
    }
    const meta = {
      approval: { label: '等待审批', tone: 'urgent' },
      input: { label: '等待输入', tone: 'warn' },
      active: { label: '运行中', tone: 'ok' },
      queued: { label: '排队中', tone: 'normal' },
    };
    const kpiRow = make('div', '', 'kpi-row');
    for (const [key, info] of Object.entries(meta)) {
      const count = activity.counts[key];
      const box = make('div', '', 'kpi-box');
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
    let currentGroup, items;
    for (const task of activity.rows) {
      const group = JSON.stringify([task.environmentId, task.project]);
      if (group !== currentGroup) {
        currentGroup = group;
        const card = make('div', '', 'bento-card');
        const head = make('div', '', 'card-head');
        head.append(make('span', task.project, 'card-title'), pill(task.environment));
        items = make('ul', '', 'agent-list');
        card.append(head, items);
        content.append(card);
      }
      const line = make('li');
      const idIsSafe = value => /^[A-Za-z0-9_-]+$/.test(value);
      const canOpen = idIsSafe(task.id) && idIsSafe(task.environmentId);
      const name = make(canOpen ? 'a' : 'span', task.title);
      if (canOpen) {
        name.href = '/' + encodeURIComponent(task.environmentId) + '/' + encodeURIComponent(task.id);
        name.title = task.title;
        name.dataset.focusKey = JSON.stringify(['agent', task.environmentId, task.id]);
      }
      const info = meta[task.status] ?? { label: task.status, tone: 'normal' };
      line.append(name, pill(info.label, info.tone));
      items.append(line);
    }
  }
  function renderTasks() {
    const shortcuts = make('div', '', 'shortcut-bar');
    for (const [label, href] of [['官方定时任务', '/settings/scheduled-tasks'], ['官方工作流', '/workflows']]) {
      const link = make('a', label, 'shortcut-btn');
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
        head.append(make('span', environment.label + ' · ' + name, 'card-title'));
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
          link.href = key === 'scheduled' ? '/settings/scheduled-tasks' : '/workflows?' + query;
          link.dataset.focusKey = JSON.stringify([key, environment.id, task.id]);
          const [statusLabel, statusTone] = labels[task.status] ?? ['未知状态', 'normal'];
          rowHead.append(link, pill(statusLabel, statusTone));
          const details = [];
          if (task.next) details.push('下次 ' + time(task.next));
          if (task.last) details.push((key === 'scheduled' ? '上次 ' : '更新 ') + time(task.last));
          if (task.lastStatus && task.lastStatus !== 'never') {
            details.push('上次结果：' + (labels[task.lastStatus]?.[0] ?? '未知'));
          }
          row.append(rowHead);
          if (details.length) row.append(make('p', details.join(' · ')));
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
    if (window.kind === 'weekly' || /^(?:周额度|week(?:ly)?\b)/i.test(window.label)) return '周';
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
    const visibleLimits = !collapsed && density === 'normal' ? [...new Set([...limits.slice(0, 1), tightest, ...limits.slice(1, 2)])].filter(Boolean).slice(0, 2) : [tightest].filter(Boolean);
    const quotaMetrics = visibleLimits.map(limit => ['quota', quotaPeriod(limit), limit.remaining, percent, quotaTone(limit.remaining)]);
    const badgeKey = JSON.stringify([density, collapsed, regular, limits.map(limit => [limit.label, limit.remaining, quotaPeriod(limit)])]);
    if (badgeKey === chromeKey) return;
    chromeKey = badgeKey;
    const context = density === 'narrow' ? regular.slice(0, 1) : regular;
    const contextLabels = regular.map(([, name, amount, printer]) => name + ' ' + printer.format(amount));
    const quotaLabels = limits.map(limit => limit.label + '剩余 ' + percent.format(limit.remaining));
    inline.button.setAttribute('aria-label', ['上下文与缓存', ...contextLabels].join('，'));
    quotaButton.setAttribute('aria-label', ['供应商额度', ...quotaLabels].join('，'));
    inline.button.replaceChildren(...(context.length ? context : [['context']]).map(makeChip));
    quotaButton.replaceChildren(...(quotaMetrics.length ? quotaMetrics : [['quota']]).map(makeChip));
  }
  function makeChip([name, label, amount, printer, tone]) {
    const chip = make('span', '', 'metric');
    chip.dataset.kind = name;
    if (tone && tone !== 'normal') chip.dataset.tone = tone;
    chip.setAttribute('aria-hidden', 'true');
    chip.append(name === 'context' && amount != null ? progressRing(amount, tone) : icon(name));
    if (label) chip.append(make('small', label));
    chip.append(make('b', amount == null ? '—' : printer.format(amount)));
    return chip;
  }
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
      btn.setAttribute('aria-pressed', String(insightsDays === span));
      btn.addEventListener('click', () => {
        if (insightsDays !== span) { insightsDays = span; update(); }
      });
      rangeTabs.append(btn);
    }
    rangeBar.append(rangeTitle, rangeTabs);
    content.append(rangeBar);

    const summary = aggregateInsights(insights);
    if (summary.state === 'loading') {
      content.append(emptyBox('正在读取近 ' + insightsDays + ' 天全局用量…'));
      return;
    }
    if (summary.state !== 'ready') {
      content.append(emptyBox(summary.state === 'empty' ? '暂无可读取的环境。' : '当前环境暂未提供全局用量数据。'));
      return;
    }
    const kpiGrid = make('div', '', 'insights-grid');
    const kpis = [
      ['tokens', '近 ' + insightsDays + ' 天费用', summary.costUsd > 0 ? currency.format(summary.costUsd) : '未计价', 'normal',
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
      tile.append(cap, make('strong', val), make('span', sub, 'tile-sub'));
      kpiGrid.append(tile);
    }
    content.append(kpiGrid);

    if (summary.daily.length) {
      const trendCard = make('div', '', 'bento-card');
      const head = make('div', '', 'card-head');
      const cardTitle = make('span', '', 'card-title');
      cardTitle.append(icon('insights'), '近 ' + insightsDays + ' 天用量趋势');
      head.append(cardTitle, pill(summary.daily.length + ' 天'));
      trendCard.append(head);

      const wrap = make('div', '', 'chart-wrap');
      const grid = make('div', '', 'chart-grid');
      grid.setAttribute('aria-hidden', 'true');
      grid.append(make('span'), make('span'), make('span'));
      const chart = make('div', '', 'chart');
      chart.setAttribute('aria-hidden', 'true');
      const axis = make('div', '', 'day-axis');
      const maxDay = Math.max(1, ...summary.daily.map(d => d.uncached + d.cached + d.output));
      const dense = summary.daily.length > 10;
      const step = dense ? Math.ceil(summary.daily.length / 5) : 1;
      summary.daily.forEach((day, index) => {
        const col = make('div', '', 'column');
        col.title = `${day.day}\n总 Token ${integer.format(day.totalTokens)} · 费用 ${currency.format(day.costUsd)} · 请求 ${integer.format(day.records)} 次`;
        for (const [amount, cls] of [[day.uncached, 'seg-uncached'], [day.cached, 'seg-cached'], [day.output, 'seg-output']]) {
          if (!(amount > 0)) continue;
          const bar = make('span', '', cls);
          bar.style.height = (amount / maxDay * 100).toFixed(2) + '%';
          col.append(bar);
        }
        chart.append(col);
        const showTick = !dense || index === 0 || index === summary.daily.length - 1 || index % step === 0;
        axis.append(make('span', showTick ? day.day.slice(5).replace('-', '/') : ''));
      });
      wrap.append(grid, chart);
      const legend = make('div', '', 'chart-legend');
      for (const [label, cls] of [['未缓存/写入', 'seg-uncached'], ['缓存读取', 'seg-cached'], ['输出', 'seg-output']]) {
        const item = make('span');
        item.append(make('span', '', 'legend-dot ' + cls), label);
        legend.append(item);
      }
      trendCard.append(wrap, axis, legend);
      content.append(trendCard);
    }

    const modelCard = make('div', '', 'bento-card');
    const modelHead = make('div', '', 'card-head');
    const modelTitle = make('span', '', 'card-title');
    modelTitle.append(icon('tokens'), '按模型用量分布');
    modelHead.append(modelTitle, pill(summary.models.length + ' 模型'));
    modelCard.append(modelHead);
    if (!summary.models.length) {
      modelCard.append(make('p', '近 7 天暂无模型用量记录。'));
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
        fill.style.width = Math.max(2, item.share * 100).toFixed(1) + '%';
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
  function render() {
    const value = data ?? {};
    panel.dataset.mode = mode;
    const contextOnly = mode === 'quick' && view === 'overview';
    title.textContent = mode === 'full' ? '增强仪表盘' : contextOnly ? '上下文与缓存' : '供应商额度';
    panel.setAttribute('aria-label', title.textContent);
    brandIcon.replaceChildren(icon(mode === 'full' ? 'dashboard' : contextOnly ? 'context' : 'quota'));
    syncUpdateVisibility();
    content.replaceChildren();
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
    if (view === 'activity') {
      renderActivity();
      return;
    }
    if (!data) {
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
    const tiles = make('div', '', 'usage-summary');
    for (const [name, label, amount, printer, progress, tone, sub] of [
      ['context', '上下文占用', value.contextRate, percent, value.contextRate, usageTone(value.contextRate),
        value.used != null && value.max != null ? compact.format(value.used) + ' / ' + compact.format(value.max) : null],
      ['tokens', '累计处理', value.total, compact, null, 'normal', value.total != null ? integer.format(value.total) + ' tok' : null],
      ['cache', '缓存命中', value.cacheRate, percent, null, cacheTone(value.cacheRate), value.cachePeriod],
    ]) {
      if (amount == null) continue;
      const tile = make('div', '', 'usage-tile');
      if (tone && tone !== 'normal') tile.dataset.tone = tone;
      const caption = make('span', '', 'tile-label');
      caption.append(icon(name), label);
      tile.append(caption, make('strong', printer.format(amount)));
      if (progress != null) {
        const meter = make('div', '', 'meter'), fill = make('span');
        meter.setAttribute('aria-hidden', 'true');
        if (tone && tone !== 'normal') meter.dataset.tone = tone;
        fill.style.width = (progress * 100).toFixed(1) + '%';
        meter.append(fill);
        tile.append(meter);
      }
      if (sub) tile.append(make('span', sub, 'tile-sub'));
      tiles.append(tile);
    }
    if (view !== 'quota' && tiles.childElementCount) content.append(tiles);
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
      if (value.cacheRate != null) {
        turnHead.append(pill('缓存 ' + percent.format(value.cacheRate), cacheTone(value.cacheRate)));
      }
      turnCard.append(turnHead);
      if (hasTurnData) {
        const cached = value.cached ?? 0;
        const uncached = value.input != null ? Math.max(0, value.input - cached) : null;
        const output = value.output ?? 0;
        const totalTurn = (uncached ?? 0) + cached + output;
        if (totalTurn > 0) {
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
      turnCard.append(list([
        ['上下文已用 / 上限', format(integer, value.used) + ' / ' + format(integer, value.max)],
        ['累计处理 Token', format(integer, value.total)],
      ]));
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
    if (contextOnly && !tiles.childElementCount) {
      content.append(emptyBox('等待当前会话上报用量。'));
    }
    if (trigger) position();
  }
  function update() {
    const forms = Array.from(document.querySelectorAll(composerSelector));
    const visible = element => element.getClientRects().length > 0 && !element.closest('[inert], [aria-hidden="true"]');
    const focused = document.activeElement?.closest?.(composerSelector);
    const current = focused && visible(focused) ? focused : (forms.includes(activeForm) && visible(activeForm) ? activeForm : forms.find(visible));
    if (current !== activeForm && mode === 'quick') dismiss();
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
    try { activity = readActivity?.(menu) ?? null; }
    catch { activity = null; }
    tasks = taskBoard?.setEnvironments(trigger && view === 'tasks' ? activity?.environments ?? [] : []) ?? [];
    insights = insightsBoard?.setEnvironments(trigger && view === 'insights' ? activity?.environments ?? [] : [], insightsDays) ?? [];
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
      sidebar.button.replaceChildren(icon('dashboard'), make('span', '增强仪表盘', 'name'), ...badges);
    }
    if (trigger && !docked && !trigger.getRootNode().host?.isConnected) dismiss();
    official.hidden = (mode === 'quick' && view === 'overview') || !officialUsage();
    if (translation) language.setAttribute('aria-pressed', String(translation.enabled()));
    try { data = current ? readUsage(current, Boolean(trigger) && view === 'history') : null; }
    catch { data = null; }
    renderInline();
    if (!trigger) return;
    const scope = JSON.stringify([mode, view, view === 'insights' ? insightsDays : ['overview', 'history'].includes(view) ? data?.threadKey ?? location.pathname : null]);
    const payload = view === 'activity' ? activity : view === 'tasks' ? tasks : view === 'insights' ? insights : data;
    const key = JSON.stringify([Boolean(current), scope, payload]);
    if (key !== rendered) {
      const preserve = scope === scrollKey;
      const top = preserve ? content.scrollTop : 0;
      const focusedKey = preserve && root.activeElement?.dataset.focusKey;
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
  const onVisibility = () => {
    if (document.hidden) {
      taskBoard?.setEnvironments([]);
      insightsBoard?.setEnvironments([]);
    } else { update(); position(); }
  };
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  document.head.append(dockRules);
  document.body.append(panelHost);
  update();
  checkVersion();
  const updateTimer = setInterval(checkVersion, 6 * 60 * 60 * 1000);
  const timer = setInterval(() => { if (!document.hidden) update(); }, 750);
  return () => {
    clearTimeout(closeTimer);
    clearInterval(updateTimer);
    request?.abort();
    request = null;
    clearTimeout(hoverTimer);
    clearInterval(timer);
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
