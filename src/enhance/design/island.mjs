// The progress track stays fixed. Only the separate decorative SVG group moves.
export function createIsland(make, enabled = () => true) {
  const core = make('span', '', 'energy');
  const ns = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs) => {
    const node = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  };
  const face = svg('svg', { viewBox: '-16 -16 32 32', 'aria-hidden': 'true' });
  const track = svg('circle', { r: 9.5, class: 'track' });
  const progress = svg('circle', { r: 9.5, class: 'progress', pathLength: 100, transform: 'rotate(-90)' });
  const orbit = svg('g', { class: 'satellites' });
  orbit.append(svg('circle', { r: 14, 'stroke-dasharray': '19 10 4 55' }),
    svg('circle', { r: 14, 'stroke-dasharray': '12 76', transform: 'rotate(190)' }));
  const particles = svg('g', { class: 'particles' });
  for (const angle of [0,120,240]) {
    particles.append(svg('circle', { r: 1.8, cy: -13, transform: 'rotate(' + angle + ')' }));
  }
  const fleet = svg('g', { class: 'fleet' });
  for (const angle of [35, -35]) {
    const plane = svg('g', { transform: 'rotate(' + angle + ')' });
    plane.append(svg('ellipse', { rx: 7, ry: 3 }),
      svg('ellipse', { rx: 7, ry: 3, pathLength: 100, class: 'pilot' }));
    fleet.append(plane);
  }
  const spark = svg('g', { class: 'spark' });
  spark.append(svg('path', { d: 'M-14 0A14 14 0 0 1 0 -14' }),
    svg('circle', { cx: 0, cy: -14, r: 1.6 }));
  const mark = svg('path', { class: 'mark' });
  face.append(track, progress, orbit, particles, fleet, spark,
    svg('path', { d:'M-5 0H5', class:'scan' }), mark);
  core.append(face);
  const symbols = {
    approval: 'M0 -5V1 M0 5v.1', input: 'M-5 -4H5V3H-1L-4 5V3H-5Z',
    completed: 'M-5 0l3 3 7-7', failed: 'M-4 -4l8 8M-4 4l8-8',
    stopped: 'M-3 -3h6v6h-6Z', queued: 'M0 -5V0L4 2', command: 'M-4 -4l4 4-4 4M1 4h4',
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let previous = new Map(), next, frame, widthMotion, jobs = [], priorKey, priorRun;
  let changedRun = false;
  function stop() {
    if (frame != null) cancelAnimationFrame(frame);
    frame = undefined;
    widthMotion?.cancel();
    widthMotion = undefined;
    for (const update of jobs) update(1);
    jobs = [];
  }
  return {
    core,
    start(state, ratio, tone) {
      stop();
      next = new Map();
      changedRun = priorKey !== state.key || priorRun !== state.runId;
      if (!state.key || changedRun) previous.clear();
      priorKey = state.key;
      priorRun = state.runId;
      // Never interpolate across sessions, even when both are in the same phase.
      if (changedRun) {
        for (const animation of core.getAnimations?.({ subtree: true }) ?? []) {
          if (animation.transitionProperty) animation.cancel();
          else animation.currentTime = 0;
        }
      }
      progress.style.transition = changedRun ? 'none' : '';
      core.dataset.tone = tone;
      progress.style.strokeDasharray = Math.min(100, Math.max(0, (ratio ?? 0) * 100)) + ' 100';
      progress.style.visibility = ratio > 0 ? 'visible' : 'hidden';
      mark.setAttribute('d', symbols[state.phase] ?? (ratio == null ? 'M-3 0h6' : 'M0 0h.1'));
    },
    number(node, key, amount, printer) {
      if (amount == null) return;
      next.set(key, amount);
      const old = previous.get(key);
      if (enabled('numbers') && !reduced.matches && old != null && old !== amount) {
        jobs.push(t => { node.textContent = printer.format(old + (amount - old) * t); });
      }
    },
    finish(button, oldWidth, animate) {
      previous = next;
      if (reduced.matches || document.hidden || !document.hasFocus() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const width = button.offsetWidth;
      if (!changedRun && enabled('flow') && animate && oldWidth && width && oldWidth !== width && button.animate) {
        widthMotion?.cancel();
        widthMotion = button.animate([{width: oldWidth + 'px'}, {width: width + 'px'}],
          { duration: 320, easing: 'cubic-bezier(.2,.8,.25,1)' });
      }
      if (!jobs.length) return;
      const start = performance.now();
      function tick(now) {
        const progress = Math.max(0, Math.min(1, (now - start) / 400));
        for (const update of jobs) update(1 - (1 - progress) ** 3);
        if (progress < 1) frame = requestAnimationFrame(tick);
      }
      tick(start);
    },
    stop,
    dispose: stop,
  };
}

export const islandCSS = `
  .usage-strip { --signal: var(--enhance-accent); position: relative; gap: 1px; padding: 1px 4px 1px 0;
    box-shadow: inset 0 1px 0 #ffffff16, 0 2px 12px color-mix(in srgb,var(--signal) 10%, transparent); }
  .usage-strip[data-phase="output"], .usage-strip[data-phase="agents"] { --signal: var(--enhance-cache); }
  .usage-strip:is([data-phase="approval"],[data-phase="input"],[data-phase="command"]) { --signal: var(--enhance-warn); }
  .usage-strip[data-phase="completed"] { --signal: var(--enhance-ok); }
  .usage-strip[data-phase="failed"] { --signal: var(--enhance-danger); }
  .usage-strip:is([data-phase],[data-phase]:has(.fold[aria-expanded="true"])) {
    border-color: color-mix(in srgb, var(--signal) 36%,var(--enhance-bg)); }
  .usage-strip .summary { flex: none; overflow: hidden; padding-block: 0; justify-content: flex-start; }
  .usage-strip .summary > * { flex: none; }
  .usage-strip[data-phase]:not([data-phase="idle"]) {
    background: linear-gradient(105deg, color-mix(in srgb, var(--signal) 12%, transparent), transparent 86%),
      var(--enhance-bg); }
  .usage-strip .fold { width: 19px; min-height: 26px; }
  .energy { display: grid; place-items: center; flex: none; color: var(--signal); width: 26px; height: 26px; }
  .energy svg { width: 26px; height: 26px; overflow: visible; stroke-width: 1.8; }
  .energy .track { stroke: var(--enhance-border-strong); }
  .energy .progress { transition: stroke-dasharray .38s ease; stroke: var(--enhance-accent); stroke-width: 2.4; }
  .energy[data-tone="warn"] .progress { stroke: var(--enhance-warn); }
  .energy[data-tone="urgent"] .progress { stroke: var(--enhance-danger); }
  .energy .mark { stroke-width: 2.4; }
  .energy .particles { fill: currentColor; stroke: none; }
  .energy :is(.particles,.scan,.spark,.fleet) { display: none; }
  .energy .fleet ellipse { stroke-width: 1; opacity: .55; }
  .energy .fleet .pilot { stroke-width: 2.4; stroke-dasharray: 1 99; opacity: 1; }
  .energy .fleet g:last-child { color: var(--enhance-accent); stroke: currentColor; }
  .energy .fleet g:last-child .pilot { stroke-dashoffset: 50; }
  .energy .spark path { stroke-width: 1; opacity: .5; }
  .energy .spark circle { stroke: none; fill: currentColor; }
  .energy .scan { stroke-width: 1.2; opacity: .75; }
  .usage-strip[data-phase="agents"] .fleet,
  .usage-strip[data-phase="output"] .spark { display: block; }
  .usage-strip[data-phase="output"] .satellites { opacity: .32; }
  .usage-strip[data-phase="thinking"] .mark { filter: drop-shadow(0 0 2px currentColor); }
  .energy .satellites { opacity: .85; }
  .phase-label { font-weight: 600; color: var(--signal); font-size: 11.5px; }
  .elapsed { color: var(--enhance-muted); font-size: 10px; margin-inline: 3px; }
  .usage-strip .metric { padding-inline: 3px; }
  .usage-strip .metric[data-kind="context"] { padding-inline-start: 0; }
  .usage-strip .metric[data-kind="context"] small { display: none; }
  .usage-strip[data-phase="thinking"] .particles,
  .usage-strip[data-phase="command"] .scan { display: block; }
  .usage-strip:is([data-phase="approval"],[data-phase="input"],[data-phase="failed"]) .satellites { opacity: .25; }
  @media (prefers-reduced-motion: no-preference) {
    @keyframes island-spin { to { transform: rotate(360deg); } }
    @keyframes island-flight { to { stroke-dashoffset: -100; } }
    @keyframes island-return { to { stroke-dashoffset: 150; } }
    @keyframes gather { from { transform: scale(1.12); } to { transform: scale(.23); opacity: 0; } }
    @keyframes sweep { from { transform: translateY(-6px); } to { transform: translateY(6px); } }
    @keyframes breathe { 50% { opacity: .48; } }
    @keyframes ripple { from { box-shadow: 0 0 0 0 color-mix(in srgb,var(--signal) 50%,transparent); }
      to { box-shadow: 0 0 0 9px transparent; } }
    .usage-strip[data-phase="idle"] .satellites { animation: island-spin 14s linear infinite, breathe 4s ease-in-out infinite; }
    .usage-strip:is([data-phase="active"],[data-phase="output"],[data-phase="agents"]) .satellites {
      animation: island-spin 1.6s linear infinite; filter: drop-shadow(0 0 2px currentColor); }
    .usage-strip[data-phase="output"] .spark { animation: island-spin 1.12s linear infinite; }
    [data-phase="agents"] .fleet .pilot { animation: island-flight 1.8s linear infinite; }
    [data-phase="agents"] .fleet g:last-child .pilot { animation: island-return 2.4s linear infinite; }
    .usage-strip[data-phase="thinking"] .particles { animation: gather 1.4s ease-in infinite; }
    .usage-strip[data-phase="command"] .scan { animation: sweep 1.2s ease-in-out alternate infinite; }
    .usage-strip[data-phase="command"] .satellites { animation: breathe 1.2s ease infinite; }
    .usage-strip[data-phase="completed"][data-pulse] { animation: ripple .72s ease-out; }
    @keyframes island-error { 35% { box-shadow: inset 0 0 10px color-mix(in srgb,var(--signal) 24%,transparent); } }
    .usage-strip[data-phase="failed"] { animation: island-error .32s ease-out; }
  }
  @media (prefers-reduced-motion: no-preference) {
    :host([data-ultra]) .usage-strip { isolation: isolate; }
    :host([data-ultra]) .usage-strip:hover .energy { translate: 1px -1px; transition: translate 180ms ease; }
    :host([data-ultra]) .usage-strip:is([data-phase="active"],[data-phase="thinking"],[data-phase="output"],
      [data-phase="agents"],[data-phase="command"])::before {
      content: ''; position: absolute; inset: -1px; z-index: -1; border-radius: inherit; pointer-events: none;
      box-shadow: 0 0 24px 3px color-mix(in srgb,var(--signal) 32%,transparent); animation: breathe 2.6s ease-in-out infinite; }
    :host([data-ultra]) .usage-strip:is([data-phase="output"],[data-phase="active"]) .particles {
      display: block; animation: island-spin 2.4s linear infinite reverse; }
    :host([data-paused]) .usage-strip::before, :host([data-paused]) .usage-strip::after { animation-play-state: paused; }
  }
  :host([data-no-orbit]) .energy .satellites { animation: none; }
  :host([data-no-flow]) .usage-strip::before,
  :host([data-no-flow]) .energy :is(.scan,.spark) { animation: none; }
  :host([data-no-flow]) .energy .progress { transition: none; }
  :host([data-no-particles]) .usage-strip .energy .particles { display: none; }
  :host([data-no-particles]) .energy .pilot { display: none; }
  :host([data-no-orbit]) .energy .pilot { animation: none !important; }
  :host([data-no-celebration]) .usage-strip[data-phase="completed"][data-pulse],
  :host([data-zen]) .usage-strip, :host([data-zen]) .energy * { animation: none !important; }
  @media (prefers-reduced-motion: reduce) { .energy .progress { transition: none; } }
  :host([data-paused]) .usage-strip, :host([data-paused]) .energy * { animation-play-state: paused !important; }
`;
