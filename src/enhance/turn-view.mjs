import { studioText } from './overlay.mjs';
export function mountReplyUsage(readReplyUsage, makeReport, guard = (_, run) => run()) {
  const selector = '[data-message-role="assistant"][data-message-id]';
  const label = 'data-t3code-enhance-reply-usage';
  const styleId = 't3code-enhance-reply-usage-style';
  const reportLabel = 'data-t3code-enhance-report';
  const format = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  const exact = new Intl.NumberFormat('zh-CN');
  const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 0 });

  let styleNode = document.getElementById(styleId);
  if (!styleNode) {
    styleNode = document.createElement('style');
    styleNode.id = styleId;
    styleNode.textContent = `
      [${label}] { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 7px;
        margin-block-start: 6px; padding: 2px 9px; border-radius: 999px;
        font: 11px/1.45 var(--enhance-font,system-ui,sans-serif); font-variant-numeric: tabular-nums;
        color: var(--enhance-muted,GrayText);
        background: var(--enhance-card,Canvas);
        border: 1px solid var(--enhance-edge,transparent);
        transition: border-color var(--enhance-speed,150ms) var(--enhance-ease,ease); }
      [${label}]:hover { border-color: var(--enhance-accent); }
      [${label}] .t3e-item { display: inline-flex; align-items: center; gap: 4px; }
      [${label}] .t3e-dot { width: 6px; height: 6px; border-radius: 999px; flex: none; }
      [${label}] .t3e-input { background: var(--enhance-input); }
      [${label}] .t3e-cache { background: var(--enhance-cache); }
      [${label}] .t3e-output { background: var(--enhance-output); }
      [${label}] .t3e-val { color: var(--enhance-text,CanvasText); font-weight: 550; }
      [${label}] .t3e-hit { color: var(--enhance-ok); font-weight: 600; }
      [${label}] .t3e-tag { padding: 0 5px; border-radius: 999px; font-size: 10px;
        background: color-mix(in srgb, var(--foreground, CanvasText) 7%, transparent); }
      [${reportLabel}] { max-width: 420px; margin-block-start: 8px; padding: 7px 9px;
        color: var(--enhance-text,CanvasText); background: var(--enhance-card,Canvas);
        border: 1px solid var(--enhance-edge,GrayText); border-radius: var(--enhance-radius,12px);
        font: 12px/1.45 var(--enhance-font,system-ui,sans-serif); }
      [${reportLabel}] summary { cursor: pointer; color: var(--enhance-accent); }
      [${reportLabel}] .t3e-report-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(100px,1fr));
        gap: 7px; margin: 8px 0; }
      [${reportLabel}] dt { color: var(--enhance-muted,GrayText); }
      [${reportLabel}] dd { margin: 0; font-size: 16px; font-weight: 650; overflow-wrap: anywhere; }
      [${reportLabel}] button { cursor: pointer; border: 1px solid var(--enhance-edge,GrayText); border-radius: 7px;
        padding: 4px 6px; color: var(--enhance-accent,CanvasText); background: transparent; }
    `;
    document.head.append(styleNode);
  }

  function makeItem(dotClass, caption, amount, extra) {
    const item = document.createElement('span');
    item.className = 't3e-item';
    const dot = document.createElement('span');
    dot.className = 't3e-dot ' + dotClass;
    const val = document.createElement('span');
    val.className = 't3e-val';
    val.textContent = format.format(amount);
    item.append(dot, caption + ' ', val);
    if (extra) {
      const hit = document.createElement('span');
      hit.className = 't3e-hit';
      hit.textContent = extra;
      item.append(' ', hit);
    }
    return item;
  }

  // React replaces the timeline array on projection changes. Do not keep old rows alive.
  const workCache = new WeakMap();
  function update() {
    const displayed = new Map();
    for (const row of document.querySelectorAll(selector)) {
      if (!row.getClientRects().length || row.closest('[inert],[aria-hidden="true"]')) continue;
      let usage;
      try { usage = readReplyUsage(row,workCache); } catch { continue; }
      if (usage) displayed.set(usage.turnId, { row, usage });
    }
    const activeRows = new Set();
    for (const { row, usage } of displayed.values()) {
      activeRows.add(row);
      const hitRate = usage.input > 0 && usage.cached !== null && usage.cached <= usage.input
        ? usage.cached / usage.input : null;
      const key = JSON.stringify([usage.turnId, usage.input, usage.cached, usage.output, usage.partial, usage.duration, usage.work]);
      let badge = row.querySelector(':scope > [' + label + ']');
      if (!badge) {
        badge = document.createElement('div');
        badge.setAttribute(label, '');
        row.append(badge);
      }
      if (badge.dataset.key !== key) {
        badge.dataset.key = key;
        const nodes = [];
        if (usage.input !== null) nodes.push(makeItem('t3e-input', studioText('输入', 'Input'), usage.input));
        if (usage.cached !== null) {
          nodes.push(makeItem('t3e-cache', studioText('缓存', 'Cache'), usage.cached, hitRate !== null ? '(' + percent.format(hitRate) + ')' : null));
        }
        if (usage.output !== null) nodes.push(makeItem('t3e-output', studioText('输出', 'Output'), usage.output));
        if (usage.partial) {
          const tag = document.createElement('span');
          tag.className = 't3e-tag';
          tag.textContent = studioText('部分上报', 'Partial');
          nodes.push(tag);
        }
        badge.replaceChildren(...nodes);
        const previousReport = row.querySelector(':scope > [' + reportLabel + ']');
        const open = previousReport?.open ?? false;
        const alreadyAnimated = previousReport?.dataset.animated;
        previousReport?.remove();
        const report = makeReport?.(usage);
        if (report) {
          report.setAttribute(reportLabel, '');
          if (alreadyAnimated) report.dataset.animated = alreadyAnimated;
          report.open = open;
          row.append(report);
        }
        const pairs = [[studioText('输入', 'Input'), usage.input], [studioText('缓存读取', 'Cache reads'), usage.cached], [studioText('输出', 'Output'), usage.output]].filter(([, count]) => count !== null);
        badge.title = pairs.map(([k, count]) => k + ' ' + exact.format(count) + ' Token').join(' · ') +
          (hitRate !== null ? studioText(' · 缓存命中 ', ' · Cache hit ') + percent.format(hitRate) : '');
      }
    }
    for (const badge of document.querySelectorAll('[' + label + '],[' + reportLabel + ']')) {
      if (!activeRows.has(badge.parentElement)) badge.remove();
    }
  }
  let timer;
  const refresh = () => guard('reply-update', update);
  const onVisibility = () => {
    clearInterval(timer);
    if(document.hidden || !document.hasFocus())return;
    refresh();
    timer=setInterval(refresh, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1600 : 800);
  };
  window.addEventListener('blur',onVisibility);
  window.addEventListener('focus',onVisibility);
  document.addEventListener('visibilitychange', onVisibility);
  onVisibility();
  return () => {
    clearInterval(timer);
    window.removeEventListener('blur',onVisibility);
    window.removeEventListener('focus',onVisibility);
    document.removeEventListener('visibilitychange', onVisibility);
    for (const badge of document.querySelectorAll('[' + label + '],[' + reportLabel + ']')) badge.remove();
    document.getElementById(styleId)?.remove();
  };
}
