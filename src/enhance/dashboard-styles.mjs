export const entryCSS = `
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
export const panelCSS = dockWidth => `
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
    .prompts-page :is(input,textarea,select) { color:var(--enhance-text); background:var(--enhance-bg);
      border:1px solid var(--enhance-edge); border-radius:8px; font:inherit; padding:7px; box-sizing:border-box;
      width:100%; min-width:0; margin:4px 0; }
    .prompts-page textarea { resize:vertical; }
    .prompts-page :is(input,textarea,select):focus-visible { outline:2px solid var(--enhance-accent); }
    .prompts-page select { flex:1; max-width:100%; }
    .prompts-page .choices { display:flex; flex-wrap:wrap; align-items:center; gap:4px; }
    .prompt-results .entry:first-child { flex:1; white-space:normal; overflow-wrap:anywhere; justify-content:start; text-align:start; }
    .prompt-results .choices { border-top:1px solid var(--enhance-border); padding:4px 0; }
    .prompts-page .entry[aria-pressed=true] { color:var(--enhance-accent); background:var(--enhance-fill); }
    .prompt-vars label { overflow-wrap:anywhere; }
    .session-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(132px,100%),1fr)); gap:7px; }
    .session-grid .agent-text { padding:9px; align-content:start; overflow-wrap:anywhere; grid-template-columns:minmax(0,1fr); }
    .session-grid .card-head { flex-wrap:wrap; margin:0; }
    .entry.session-pin { flex:none; font-size:16px; padding:3px 5px; }
    .session-pin[aria-pressed=true] { color:var(--enhance-warn); }
    .session-link { display:block; padding:4px 0; width:100%; color:var(--enhance-text); background:none;
      border:0; cursor:pointer; font:inherit; text-align:start; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; }
    .session-link:hover { color:var(--enhance-accent); text-decoration:underline; }
    .session-link:focus-visible { white-space:normal; overflow-wrap:anywhere; outline:2px solid var(--enhance-accent); }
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
  `;
