// Serialized into the renderer. Relationships come from the host's thread lineage.
export function createAgentGalaxy(make, states, canAnimate) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = (tag, attributes = {}) => {
    const node = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  };
  const key = row => JSON.stringify([row.environmentId, row.id]);
  const compare = (a, b) => a.localeCompare(b);
  const card = make('section', '', 'bento-card galaxy');
  const toolbar = make('div', '', 'galaxy-toolbar');
  const viewport = svg('svg', { class: 'galaxy-map', role: 'group', tabindex: 0,
    'aria-label': '智能体拓扑。用方向键平移，使用加减按钮缩放。' });
  const world = svg('g');
  viewport.append(world);
  const detail = make('div', '', 'galaxy-detail');
  detail.setAttribute('aria-live', 'polite');
  const note = make('p', '按项目分组。连线表示宿主已确认的子智能体关系。', 'footnote');
  const track = new Map();
  let selected, scale = 1, x = 0, y = 0, sceneWidth = 720, sceneHeight = 400;
  let rowsByKey = new Map(), lastFrame, mounted = false, drag;
  let runningEffects = [], expandedHost;
  function button(text, label, onClick) {
    const node = make('button', text, 'entry');
    node.type = 'button';
    node.setAttribute('aria-label', label);
    node.onclick = onClick;
    toolbar.append(node);
    return node;
  }
  function camera() {
    viewport.setAttribute('viewBox', [x, y, sceneWidth / scale, sceneHeight / scale].join(' '));
  }
  function zoom(value) {
    const next = Math.max(.75, Math.min(3.5, value));
    x += sceneWidth / scale / 2 - sceneWidth / next / 2;
    y += sceneHeight / scale / 2 - sceneHeight / next / 2;
    scale = next;
    camera();
  }
  button('−', '缩小拓扑', () => zoom(scale / 1.25));
  button('+', '放大拓扑', () => zoom(scale * 1.25));
  button('重置', '重置拓扑视角', () => { x = y = 0; scale = 1; camera(); });
  const full = button('全屏观赏', '全屏观赏', () => {
    const on = card.toggleAttribute('data-expanded');
    if (on) expandedHost = card.getRootNode().host;
    expandedHost?.toggleAttribute('data-galaxy-expanded', on);
    if (!on) expandedHost = undefined;
    full.textContent = on ? '退出观赏' : '全屏观赏';
    full.setAttribute('aria-pressed', String(on));
    full.setAttribute('aria-label', full.textContent);
  });
  card.append(toolbar, viewport, note, detail);
  function closeExpanded(restoreFocus = true) {
    if (!card.hasAttribute('data-expanded')) return false;
    full.click();
    if (restoreFocus) full.focus();
    return true;
  }
  viewport.onpointerdown = event => {
    if (event.button !== 0 || event.target.closest('.galaxy-node')) return;
    const factor = Math.max(sceneWidth / viewport.clientWidth, sceneHeight / viewport.clientHeight) / scale;
    drag = { id: event.pointerId, left: x, top: y, startX: event.clientX, startY: event.clientY, factor };
    viewport.setPointerCapture(event.pointerId);
  };
  viewport.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    x = drag.left - (event.clientX - drag.startX) * drag.factor;
    y = drag.top - (event.clientY - drag.startY) * drag.factor;
    camera();
  };
  viewport.onlostpointercapture = () => { drag = undefined; };
  viewport.onkeydown = event => {
    if (event.target !== viewport) return;
    const offset = { ArrowLeft:[-40,0], ArrowRight:[40,0], ArrowUp:[0,-40], ArrowDown:[0,40] }[event.key];
    if (!offset) return;
    event.preventDefault();
    x += offset[0] / scale;
    y += offset[1] / scale;
    camera();
  };

  function select(id) {
    selected = id;
    for (const node of world.querySelectorAll('.galaxy-node')) {
      node.setAttribute('aria-pressed', String(node.dataset.key === id));
    }
    const row = rowsByKey.get(id);
    if (!row) {
      detail.replaceChildren(make('p', '选择节点查看会话详情。'));
      return;
    }
    detail.replaceChildren(make('strong', row.title), make('p', [row.project, row.environment,
      states[row.status]?.label ?? '关联会话'].join(' · ')));
    if (Number.isFinite(row.startedAt)) {
      detail.append(make('p', '开始于 ' + new Date(row.startedAt).toLocaleString('zh-CN')));
    }
    if ([row.environmentId, row.id].every(value => /^[A-Za-z0-9_-]+$/.test(value))) {
      const link = make('a', '打开会话');
      link.href = '/' + encodeURIComponent(row.environmentId) + '/' + encodeURIComponent(row.id);
      detail.append(link);
    }
  }

  function layout(rows) {
    const projects = new Map();
    const parents = new Map();
    const children = new Map();
    for (const row of rows) {
      const id = key(row);
      const parent = JSON.stringify([row.environmentId, row.parentId]);
      if (parent !== id && rowsByKey.has(parent)) parents.set(id, parent);
    }
    // Malformed cycles have no root. Remove their links and render the nodes separately.
    for (const [id] of parents) {
      const visited = new Set([id]);
      let current = parents.get(id);
      while (current && !visited.has(current)) {
        visited.add(current);
        current = parents.get(current);
      }
      if (current) parents.delete(id);
    }
    for (const [id, parent] of parents) {
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(id);
    }
    for (const row of rows) {
      const id = key(row);
      if (parents.has(id)) continue;
      const project = JSON.stringify([row.environmentId, row.projectId ?? row.project]);
      if (!projects.has(project)) projects.set(project, []);
      projects.get(project).push(id);
    }
    const points = new Map(), labels = [], orbits = [];
    let top = 16;
    for (const project of [...projects.keys()].sort(compare)) {
      const roots = projects.get(project).sort(compare);
      const first = rowsByKey.get(roots[0]);
      labels.push({ x: 18, y: top + 14, label: first.project + ' · ' + first.environment });
      top += 36;
      let solitary = 0;
      function finishRow() {
        if (solitary % 4) top += 68;
        solitary = 0;
      }
      for (const root of roots) {
        if (!children.has(root)) {
          points.set(root, {x:90 + solitary % 4 * 180, y:top + 26, depth:0});
          if (++solitary % 4 === 0) top += 68;
          continue;
        }
        finishRow();
        const levels = [[root]];
        while (true) {
          const next = levels.at(-1).flatMap(id => children.get(id) ?? []).sort(compare);
          if (!next.length) break;
          levels.push(next);
        }
        const radii = [0];
        levels.slice(1).forEach((level, index) => {
          radii.push(Math.max(radii[index] + 54, level.length * 36 / (2 * Math.PI)));
        });
        const outer = radii.at(-1);
        const center = { x: Math.max(360, outer + 42), y: top + Math.max(36, outer + 25) };
        sceneWidth = Math.max(sceneWidth, center.x * 2);
        for (const [depth, level] of levels.entries()) {
          const radius = radii[depth];
          if (radius) orbits.push({ ...center, radius });
          level.forEach((id, index) => {
            const angle = index / level.length * 2 * Math.PI - Math.PI / 2;
            points.set(id, { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius, depth });
          });
        }
        top += Math.max(84, outer * 2 + 58);
      }
      finishRow();
    }
    sceneHeight = Math.max(220, top + 20);
    return { parents, points, labels, orbits };
  }
  function animate(node, frames, options) {
    if (!canAnimate() || !node.animate) return;
    const effect = node.animate(frames, options);
    runningEffects.push(effect);
    effect.onfinish = effect.oncancel = () => {
      runningEffects = runningEffects.filter(item => item !== effect);
      if (node.classList.contains('galaxy-departing')) node.remove();
    };
  }
  function pause() {
    const effects = runningEffects;
    runningEffects = [];
    for (const effect of effects) {
      effect.onfinish = effect.oncancel = null;
      effect.cancel();
    }
    for (const node of world.querySelectorAll('.galaxy-departing')) node.remove();
    if (drag && viewport.hasPointerCapture?.(drag.id)) viewport.releasePointerCapture(drag.id);
    drag = undefined;
  }

  return {
    card,
    closeExpanded,
    pause,
    dispose() {
      pause();
      world.replaceChildren();
      detail.replaceChildren();
      rowsByKey.clear();
      track.clear();
      lastFrame = undefined;
      mounted = false;
    },
    update(rows) {
      if (lastFrame === rows) return;
      const focused = viewport.getRootNode().activeElement?.dataset.key;
      sceneWidth = 720;
      lastFrame = rows;
      pause();
      const previous = new Map(track);
      track.clear();
      rowsByKey = new Map(rows.map(row => [key(row), row]));
      const { parents, points, labels, orbits } = layout(rows);
      world.replaceChildren();
      for (const { x, y, radius } of orbits) world.append(svg('circle', { cx:x, cy:y, r:radius, class:'galaxy-orbit' }));
      for (const { x, y, label } of labels) {
        const text = svg('text', { x, y, class:'galaxy-label' });
        text.textContent = label.length > 49 ? label.slice(0, 48) + '…' : label;
        world.append(text);
      }
      for (const [id, parent] of parents) {
        const a = points.get(parent), b = points.get(id);
        const path = { x1:a.x, y1:a.y, x2:b.x, y2:b.y };
        world.append(svg('line', { ...path, class:'galaxy-edge' }));
        if (rowsByKey.get(id).status === 'active') world.append(svg('line', { ...path, class:'galaxy-particles' }));
      }
      for (const [id, point] of points) {
        const row = rowsByKey.get(id);
        const tone = states[row.status]?.tone ?? 'normal';
        const node = svg('g', { class:'galaxy-node', tabindex:0, role:'button', 'data-tone':tone,
          'aria-label':row.title + ' · ' + (states[row.status]?.label ?? '关联会话') });
        node.dataset.key = id;
        node.dataset.focusKey = 'galaxy-' + id;
        const center = 'translate(' + point.x + 'px,' + point.y + 'px)';
        node.style.transform = center;
        const radius = point.depth ? 9 : 15;
        const title = svg('title');
        title.textContent = row.title;
        node.append(title, svg('circle', {r:radius + 8, class:'galaxy-hit'}),
          svg('circle', {r:radius, class:'galaxy-core'}), svg('circle', {r:point.depth ? 3 : 5, class:'galaxy-center'}));
        if (!point.depth) {
          const name = svg('text', { x:0, y:31, 'text-anchor':'middle', class:'galaxy-label' });
          name.textContent = row.title.length > 20 ? row.title.slice(0, 19) + '…' : row.title;
          node.append(name);
        }
        node.onclick = () => select(id);
        node.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(id); }
        };
        world.append(node);
        const parentPoint = previous.get(parents.get(id)) ?? points.get(parents.get(id));
        const origin = previous.get(id) ?? parentPoint;
        if (mounted && origin && (origin.x !== point.x || origin.y !== point.y) && canAnimate()) {
          const trail = svg('line', {x1:origin.x,y1:origin.y,x2:point.x,y2:point.y,
            class:'galaxy-edge galaxy-departing','aria-hidden':'true'});
          world.insertBefore(trail, node);
          animate(trail, [{opacity:.55},{opacity:0}], {duration:520});
          animate(node, [{ transform:'translate(' + origin.x + 'px,' + origin.y + 'px)', opacity:previous.has(id) ? 1 : .25 },
            { transform:center, opacity:1 }], {duration:440,easing:'cubic-bezier(.2,.7,.2,1)'});
        }
        track.set(id, point);
        if (id === focused) node.focus({preventScroll:true});
      }
      if (mounted && canAnimate()) {
        for (const [id, point] of previous) {
          if (points.has(id)) continue;
          const fading = svg('circle', {cx:point.x,cy:point.y,r:8,class:'galaxy-departing','aria-hidden':'true'});
          world.append(fading);
          animate(fading, [{opacity:.6},{opacity:0}], {duration:380});
        }
      }
      mounted = true;
      select(rowsByKey.has(selected) ? selected : null);
      camera();
    },
  };
}
