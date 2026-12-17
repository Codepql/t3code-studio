// Each pair is [light, dark]. Only this bundled catalogue supplies CSS values.
export const themes = {
  aurora: {
    label: '极光', radius: 14, glow: 14,
    bg: ['#f7f7ff', '#151622'], text: ['#20213c', '#f0efff'], muted: ['#535575', '#b6b6ce'],
    accent: ['#6541c7', '#b4a1ff'], input: ['#305fc0', '#83aaff'],
    cache: ['#00776f', '#53dece'], output: ['#803ac0', '#ca97ff'],
  },
  obsidian: {
    label: '黑曜石', radius: 8, glow: 3,
    bg: ['#f1f2f4', '#131416'], text: ['#1a1c20', '#f4f4f5'], muted: ['#50535a', '#b6b8bf'],
    accent: ['#414957', '#d2d4de'], input: ['#3c6090', '#9abde8'],
    cache: ['#126550', '#84d2b8'], output: ['#824d2a', '#e4b08c'],
  },
  glacier: {
    label: '冰川', radius: 16, glow: 11,
    bg: ['#f1faff', '#0c1c29'], text: ['#102b40', '#e1f4ff'], muted: ['#395c70', '#a4c6d8'],
    accent: ['#00669d', '#60cfff'], input: ['#006cb3', '#62c6ff'],
    cache: ['#007363', '#49e3c6'], output: ['#5840b5', '#b5a7ff'],
  },
  cyber: {
    label: '霓虹', radius: 7, glow: 16,
    bg: ['#f0fbfc', '#061923'],
    text: ['#092c39', '#defaff'],
    muted: ['#345761', '#a0cdd6'],
    accent: ['#006277', '#00f5ff'],
    input: ['#006895', '#56c9fb'],
    cache: ['#16613e', '#75f9b2'],
    output: ['#75388b', '#efadff'],
  },
  matrix: {
    label: '矩阵', radius: 8, glow: 15,
    bg: ['#effbf3', '#07170f'],
    text: ['#14331f', '#d9ffdf'],
    muted: ['#45654c', '#9accab'],
    accent: ['#00652f', '#00e676'],
    input: ['#356744', '#b9ed92'],
    cache: ['#006658', '#70e5bf'],
    output: ['#715320', '#eecc83'],
  },
  sakura: {
    label: '樱落', radius: 17, glow: 12,
    bg: ['#fff4fa', '#2a1625'],
    text: ['#402439', '#fff1f8'],
    muted: ['#76506c', '#dab2cd'],
    accent: ['#99265e', '#f9a8d4'],
    input: ['#743e9e', '#c8abff'],
    cache: ['#397163', '#9de0cb'],
    output: ['#a13679', '#fbbaeb'],
  },
  amber: {
    label: '琥珀', radius: 10, glow: 13,
    bg: ['#fff9ea', '#24180b'],
    text: ['#382707', '#fff3d8'],
    muted: ['#6b552e', '#d5bb8d'],
    accent: ['#855007', '#f59e0b'],
    input: ['#91601e', '#f4c778'],
    cache: ['#3d6b39', '#b9dc90'],
    output: ['#9a4622', '#f5af85'],
  },
  porcelain: {
    label: '白瓷', radius: 12, glow: 4,
    bg: ['#ffffff', '#20232b'], text: ['#142037', '#f9faff'], muted: ['#525d72', '#bdc5d9'],
    accent: ['#2155bf', '#94b7ff'], input: ['#2155bf', '#94b7ff'],
    cache: ['#047557', '#68d9ad'], output: ['#99407d', '#f6a5cf'],
  },
};

export function themeCSS(theme, mode, options = {}) {
  const solid = options.material === 'solid' || options.motion === 'zen';
  const opacity = 100 - (solid ? 0 : options.transparency ?? 0);
  const glow = solid ? 0 : options.glow ?? theme.glow;
  const tint = Array.isArray(options.tint) && options.tint.length === 2 &&
    options.tint.every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))
    ? 'light-dark(' + options.tint.join(',') + ')' : 'var(--enhance-accent)';
  const scope = ':is(#t3code-dream-space,#t3code-enhance-session-usage,#t3code-enhance-dashboard-entry,#t3code-enhance-dashboard-panel,[data-t3code-enhance-reply-usage],[data-t3code-enhance-report],[data-t3code-poster])';
  const colors = ['bg', 'text', 'muted', 'accent', 'input', 'cache', 'output'].map(key =>
    '--enhance-' + key + ':light-dark(' + theme[key].join(',') + ');').join('\n');
  const scheme = mode === 'auto'
    ? `:is(html,body):is(.dark,[data-theme="dark"]) ${scope}{color-scheme:dark}
       :is(html,body):is(.light,[data-theme="light"]) ${scope}{color-scheme:light}`
    : `${scope}{color-scheme:${mode}}`;
  return `${scheme}
    ${scope} {
      ${colors}
      --enhance-ok: light-dark(#11683a,#64dfa1);
      --enhance-warn: light-dark(#914700,#ffcd64);
      --enhance-danger: light-dark(#a72836,#ff8998);
      --enhance-tint: ${tint};
      --enhance-radius: ${options.radius ?? theme.radius}px;
      --enhance-blur: ${solid ? 0 : options.blur ?? 10}px;
      --enhance-opacity: ${opacity}%;
      --enhance-space: 4px;
      --enhance-speed: ${options.motion === 'zen' ? 0 : 150}ms;
      --enhance-ease: cubic-bezier(.2,.7,.25,1);
      --enhance-focus: color-mix(in srgb,var(--enhance-accent) 84%,var(--enhance-text));
      --enhance-border: color-mix(in srgb,var(--enhance-text) 15%,transparent);
      --enhance-border-strong: color-mix(in srgb,var(--enhance-text) 29%,transparent);
      --enhance-spotlight: light-dark(
        color-mix(in srgb,var(--enhance-accent) 6%,transparent),
        color-mix(in srgb,var(--enhance-accent) 15%,transparent));
      --enhance-halo: light-dark(
        color-mix(in srgb,var(--enhance-tint) ${Math.round(glow * .5)}%,transparent),
        color-mix(in srgb,var(--enhance-tint) ${glow}%,transparent));
      --enhance-font: system-ui, "Segoe UI", "Microsoft YaHei", sans-serif;
      --enhance-shadow: inset 0 1px 0 light-dark(#fffc,#ffffff12), 0 2px 6px light-dark(#2125470d,#0002),
        0 14px 42px light-dark(#2125471a,#0006);
      --enhance-edge: color-mix(in srgb, var(--enhance-accent) 33%,var(--enhance-bg));
      --enhance-card: linear-gradient(125deg, light-dark(
        color-mix(in srgb,var(--enhance-accent) 4%,transparent),
        color-mix(in srgb,var(--enhance-accent) 8%,transparent)),transparent),
        color-mix(in srgb,light-dark(white,var(--enhance-text)) 5%,var(--enhance-bg));
      --enhance-surface: radial-gradient(ellipse 90% 290px at 100% 0,var(--enhance-halo),transparent),
        color-mix(in srgb,var(--enhance-bg) var(--enhance-opacity),transparent);
    }
    @media(prefers-reduced-motion:reduce){${scope}{--enhance-speed:0ms}}
  `;
}
