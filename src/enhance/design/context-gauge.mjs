import { studioText } from '../overlay.mjs';
// Created once per dashboard. Keep the orbit alive across data refreshes.
export function createContextGauge() {
  const svg = (name, attributes) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };
  const gauge = document.createElement('div');
  gauge.className = 'context-gauge';
  const face = svg('svg', { viewBox: '-150 -150 300 300', 'aria-hidden': 'true' });
  const gradient = svg('linearGradient', { id: 'orbit-ink', x1: 0, y1: 1, x2: 1, y2: 0 });
  for (const [offset, color] of [[0,'cache'], [.5,'input'], [1,'output']]) {
    gradient.append(svg('stop', { offset, 'stop-color': 'var(--enhance-' + color + ')' }));
  }
  const lines = [];
  for (let k = 0; k < 24; k++) {
    for (let i = 0; i < 120; i++) {
      const a = i * Math.PI / 60;
      const r = 114 + 10 * Math.cos(a * 3 + k * .13) + 7 * Math.sin(a * 5 - k * .09) + k * .52;
      lines.push((i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1));
    }
    lines.push('Z');
  }
  const arc = svg('circle', { r: 91, pathLength: 100, transform: 'rotate(-90)', class: 'context-arc' });
  face.append(gradient,
    svg('path', { d: lines.join(''), stroke: 'url(#orbit-ink)', class: 'orbit' }),
    svg('circle', { r: 91, stroke: 'var(--enhance-border)', 'stroke-width': 5 }),
    svg('circle', { r: 82, stroke: 'var(--enhance-muted)', 'stroke-width': 3, 'stroke-dasharray': '1 5.44', opacity: .5 }),
    arc);
  const label = document.createElement('span');
  const number = document.createElement('strong');
  const caption = document.createElement('span');
  gauge.append(face, label, number, caption);
  return (value, tone, compact, percent, integer) => {
    const rate = value.contextRate;
    const known = rate != null && value.max > 0;
    label.textContent = known ? studioText('上下文占用', 'Context usage') : studioText('上下文已用', 'Used');
    number.textContent = known ? percent.format(value.used / value.max) : value.used == null ? '—' : compact.format(value.used);
    // Reattaching on a state change must not jump back to the initial angle.
    face.querySelector('.orbit').style.animationDelay = -(performance.now() % 32000) + 'ms';
    caption.textContent = known ? compact.format(value.used) + ' / ' + compact.format(value.max)
      : value.used == null ? studioText('暂无数据', 'Unavailable') : 'Tokens';
    gauge.title = value.used == null ? '' : integer.format(value.used) + (known ? ' / ' + integer.format(value.max) : '') + ' Tokens';
    gauge.dataset.tone = tone;
    arc.setAttribute('stroke-dasharray', (known ? Math.min(100, rate * 100) : 0) + ' 100');
    arc.style.visibility = known && rate > 0 ? 'visible' : 'hidden';
    return gauge;
  };
}
