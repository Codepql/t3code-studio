import { studioText } from '../overlay.mjs';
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
    'aria-label': studioText('智能体拓扑。方向键平移，加减按钮缩放，选中节点后按回车聚焦，Home 返回全图。', 'Agent graph. Pan with arrows, zoom with plus or minus, press Enter to focus and Home to reset.') });
  const world = svg('g');
  viewport.append(world);
  const captions = svg('g', { class:'galaxy-captions', 'aria-hidden':'true' });
  const jump = make('select', '', 'galaxy-jump');
  jump.setAttribute('aria-label',studioText('定位星系节点', 'Locate node'));
  jump.dataset.focusKey = 'galaxy-jump';
  const status = row => row.status === 'failed' ? studioText('最近运行失败', 'Last run failed') : states[row.status]?.label ?? studioText('关联会话', 'Linked session');
  const urgent = row => ['approval','failed','input'].includes(row.status);
  const nodes = new Map(), edges = new Map();
  let lineage = new Map(), projectLabels = [];
  const detail = make('div', '', 'galaxy-detail');
  detail.setAttribute('aria-live', 'polite');
  const note = make('p', studioText('按项目分组。连线表示宿主已确认的子智能体关系。', 'Grouped by project. Links indicate confirmed agent relationships.'), 'footnote');
  const track = new Map();
  let selected, scale = 1, x = 0, y = 0, sceneWidth = 720, sceneHeight = 400;
  let rowsByKey = new Map(), lastFrame, mounted = false, drag;
  let runningEffects = [], expandedHost;
  function button(text, label, onClick) {
    const node = make('button', text, 'entry');
    node.type = 'button';
    node.setAttribute('aria-label', label);
    node.dataset.focusKey = 'galaxy-control-' + label;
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
  button('−', studioText('缩小拓扑', 'Zoom out'), () => zoom(scale / 1.25));
  button('+', studioText('放大拓扑', 'Zoom in'), () => zoom(scale * 1.25));
  function overview() {
    x = y = 0;
    scale = 1;
    select(null);
    camera();
  }
  button(studioText('返回全图', 'Reset view'), studioText('返回全图', 'Reset view'), overview);
  jump.onchange = () => jump.value ? select(jump.value, true) : overview();
  const full = button(studioText('全屏观赏', 'Fullscreen'), studioText('全屏观赏', 'Fullscreen'), () => {
    const on = card.toggleAttribute('data-expanded');
    if (on) expandedHost = card.getRootNode().host;
    expandedHost?.toggleAttribute('data-galaxy-expanded', on);
    if (!on) expandedHost = undefined;
    full.textContent = on ? studioText('退出观赏', 'Exit fullscreen') : studioText('全屏观赏', 'Fullscreen');
    full.setAttribute('aria-pressed', String(on));
    full.setAttribute('aria-label', full.textContent);
  });
  card.append(toolbar, jump, viewport, note, detail);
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
    if (event.key === 'Home') { event.preventDefault(); overview(); return; }
    if (event.target !== viewport) return;
    const offset = { ArrowLeft:[-40,0], ArrowRight:[40,0], ArrowUp:[0,-40], ArrowDown:[0,40] }[event.key];
    if (!offset) return;
    event.preventDefault();
    x += offset[0] / scale;
    y += offset[1] / scale;
    camera();
  };

  // Place high-priority labels first. Reserve the node hit areas and the project headings.
  function arrangeLabels(neighbors) {
    captions.replaceChildren();
    const reserved = projectLabels.map(({y}) => [0,y-14,sceneWidth,y+4]);
    const ordered = [];
    for (const [id, point] of track) {
      const r = point.depth ? 12 : 18;
      reserved.push([point.x-r,point.y-r,point.x+r,point.y+r]);
      const row = rowsByKey.get(id);
      const rank = id === selected ? 0 : urgent(row) ? 1 : neighbors.has(id) ? 2 : point.depth ? 4 : 3;
      if (rank < 3 || (!selected && (track.size <= 12 || (!point.depth && track.size <= 28)))) {
        ordered.push({id,point,row,r,rank});
      }
    }
    ordered.sort((a,b) => a.rank-b.rank || compare(a.id,b.id));
    for (const {id,point,row,r,rank} of ordered) {
      const text = svg('text', { class:'galaxy-label', 'text-anchor':'middle', 'data-rank':rank });
      const title = Array.from(row.title);
      const prefix = rank === 1 ? status(row) + ' · ' : '';
      const limit = rank === 0 ? 20 : rank === 1 ? 7 : 10;
      text.textContent = prefix + title.slice(0,limit).join('') + (title.length > limit ? '…' : '');
      const half = Array.from(text.textContent).length * 7 + 5;
      const {x:cx,y:cy} = point;
      const candidates = [[cx,cy+r+12],[cx,cy-r-12],[cx+r+half+4,cy],[cx-r-half-4,cy]];
      let placed = false;
      for (const [left,y] of candidates) {
        const x = Math.max(half+3, Math.min(sceneWidth-half-3,left));
        if (y < 10 || y > sceneHeight-10 || reserved.some(([l,t,r,b]) =>
          x+half > l && x-half < r && y+10 > t && y-10 < b)) continue;
        reserved.push([x-half,y-10,x+half,y+10]);
        text.setAttribute('x',x);
        text.setAttribute('y',y+5);
        captions.append(text);
        placed = true;
        break;
      }
      if (!placed && id === selected) note.textContent = studioText('当前聚焦 · ', 'Focus · ') + row.title;
    }
  }

  function select(id, center = false) {
    selected = id;
    jump.value = id ?? '';
    const neighbors = new Set();
    let childCount = 0;
    for (const [child,parent] of lineage) {
      const connected = id === child || id === parent;
      if (connected) neighbors.add(id === child ? parent : child);
      if (id === parent) childCount++;
      for (const edge of edges.get(child)) {
        edge.toggleAttribute('data-connected',connected);
        edge.toggleAttribute('data-dim',Boolean(id) && !connected);
      }
    }
    for (const [key,node] of nodes) {
      node.setAttribute('aria-pressed', String(key === id));
      node.toggleAttribute('data-neighbor',neighbors.has(key));
      node.toggleAttribute('data-dim',Boolean(id) && id !== key && !neighbors.has(key) && !urgent(rowsByKey.get(key)));
    }
    note.textContent = id ? studioText('仅高亮已确认的直属父子关系。', 'Only confirmed direct relationships are highlighted.') : studioText('按项目分组。选择节点聚焦，按 Home 返回全图。', 'Grouped by project. Select to focus, Home to reset.');
    arrangeLabels(neighbors);
    const row = rowsByKey.get(id);
    if (!row) {
      detail.replaceChildren(make('p', studioText('选择节点查看会话详情。', 'Select a node to view details.')));
      return;
    }
    if (center) {
      const point = track.get(id);
      scale = Math.max(scale, Math.min(3.5, Math.max(1.5,sceneHeight / 360)));
      x = point.x - sceneWidth / (2 * scale);
      y = point.y - sceneHeight / (2 * scale);
      camera();
    }
    detail.replaceChildren(make('strong', row.title), make('p', [row.project, row.environment,
      status(row)].join(' · ')));
    const parent = rowsByKey.get(lineage.get(id));
    detail.append(make('p', [parent && studioText('父会话 · ', 'Parent · ') + parent.title, childCount && studioText('直属子节点 ', 'Children ') + childCount]
      .filter(Boolean).join(' / ') || studioText('暂无已确认的父子关系', 'No confirmed relationships')));
    if (Number.isFinite(row.startedAt)) {
      detail.append(make('p', studioText('开始于 ', 'Started ') + new Date(row.startedAt).toLocaleString('zh-CN')));
    }
    if ([row.environmentId, row.id].every(value => /^[A-Za-z0-9_-]+$/.test(value))) {
      const link = make('a', studioText('打开会话', 'Open session'));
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
    const checked = new Set();
    for (const [id] of parents) {
      const path = new Map();
      let current = id;
      while (current && !checked.has(current) && !path.has(current)) {
        path.set(current, path.size);
        current = parents.get(current);
      }
      for (const [node,index] of path) {
        if (path.has(current) && index >= path.get(current)) parents.delete(node);
        checked.add(node);
      }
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
      nodes.clear();
      edges.clear();
      lineage.clear();
      projectLabels = [];
      jump.replaceChildren();
      captions.replaceChildren();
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
      lineage = parents;
      projectLabels = labels;
      nodes.clear();
      edges.clear();
      const all = make('option',studioText('全部节点 · ', 'All · ') + rowsByKey.size);
      all.value = '';
      jump.replaceChildren(all);
      const entries = [...rowsByKey].sort((a,b) => Number(urgent(b[1])) - Number(urgent(a[1])) || compare(a[0],b[0]));
      for (const [id,row] of entries) {
        const option = make('option',[status(row),row.title,row.project,row.environment].join(' · '));
        option.value = id;
        jump.append(option);
      }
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
        const lines = [svg('line', { ...path, class:'galaxy-edge' })];
        if (rowsByKey.get(id).status === 'active') lines.push(svg('line', { ...path, class:'galaxy-particles' }));
        edges.set(id,lines);
        world.append(...lines);
      }
      for (const [id, point] of points) {
        const row = rowsByKey.get(id);
        const tone = row.status === 'failed' ? 'urgent' : states[row.status]?.tone ?? 'normal';
        const node = svg('g', { class:'galaxy-node', tabindex:0, role:'button', 'data-tone':tone,
          'aria-label':[row.title,status(row),row.project,row.environment].join(' · ') });
        nodes.set(id,node);
        node.dataset.key = id;
        node.dataset.focusKey = 'galaxy-' + id;
        const center = 'translate(' + point.x + 'px,' + point.y + 'px)';
        node.style.transform = center;
        const radius = point.depth ? 9 : 15;
        const title = svg('title');
        title.textContent = node.getAttribute('aria-label');
        node.append(title, svg('circle', {r:radius + 8, class:'galaxy-hit'}),
          svg('circle', {r:radius + 6, class:'galaxy-halo'}),
          svg('circle', {r:radius, class:'galaxy-core'}));
        if (urgent(row)) {
          const symbol = svg('text', { x:0, y:4, 'text-anchor':'middle', class:'galaxy-alert' });
          symbol.textContent = row.status === 'failed' ? '×' : row.status === 'approval' ? '!' : '?';
          node.append(symbol);
        } else node.append(svg('circle', {r:point.depth ? 3 : 5, class:'galaxy-center'}));
        node.onclick = () => select(id,true);
        node.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(id,true); }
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
      world.append(captions);
      if (selected && !points.has(selected)) return overview();
      if (selected && previous.has(selected)) {
        x += points.get(selected).x - previous.get(selected).x;
        y += points.get(selected).y - previous.get(selected).y;
      }
      select(selected ?? null);
      camera();
    },
  };
}
