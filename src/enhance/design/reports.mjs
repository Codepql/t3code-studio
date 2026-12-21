import { studioText } from '../overlay.mjs';
// Callers provide formatted numeric fields, date coverage and anonymous daily totals only.
export function showReportPoster(kind, fields, details = {}) {
  const turn = kind === 'turn';
  const title = turn ? studioText('任务战报', 'Turn report') : details.year ? studioText('年度回顾', 'Year in review') : studioText('期间回顾', 'Period review');
  const canvas = document.createElement('canvas');
  canvas.width = turn ? 1440 : 1080;
  canvas.height = turn ? 840 : 1440;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('data-t3code-poster', '');
  dialog.setAttribute('aria-label', studioText('脱敏海报预览', 'Private preview'));
  dialog.style.cssText = 'box-sizing:border-box;width:min(820px,94vw);max-height:94dvh;padding:18px;border:1px solid var(--enhance-edge,#475569);border-radius:18px;background:var(--enhance-bg,#111827);color:var(--enhance-text,white);box-shadow:0 24px 90px #0006;overflow:auto';
  const header = document.createElement('h2');
  header.textContent = studioText('脱敏海报预览', 'Private preview');
  header.style.cssText = 'font:600 16px system-ui;margin:0 0 12px';
  const image = document.createElement('img');
  image.alt = ['T3 Code', title, details.note, ...fields.map(pair => pair.join(' '))].filter(Boolean).join('，');
  image.style.cssText = 'display:block;width:auto;max-width:100%;max-height:65dvh;margin:0 auto 14px;border-radius:10px';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:8px';
  const palette = document.createElement('select');
  palette.setAttribute('aria-label',studioText('海报配色', 'Poster palette'));
  palette.append(new Option(studioText('当前主题', 'Current theme'), 'theme'), new Option(studioText('高对比 · 黑金', 'High contrast · Gold'), 'contrast'));
  palette.style.marginInlineEnd = 'auto';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = studioText('关闭预览', 'Close preview');
  close.onclick = () => dialog.close();
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.style.cssText = 'font-size:12px;margin:8px 0 0';
  actions.append(palette, close);

  // Resolve light-dark() on a themed element. Never rasterize host DOM or wallpaper.
  const contrast = ['#07090e','#ffffff','#d3d9e3','#ffda72','#9fffea'];
  function colors() {
    if (palette.value === 'contrast') return contrast;
    const probe = document.createElement('span');
    dialog.append(probe);
    const result = ['bg','text','muted','accent','cache'].map((key, i) => {
      probe.style.color = 'var(--enhance-' + key + ',' + contrast[i] + ')';
      return getComputedStyle(probe).color;
    });
    probe.remove();
    return result;
  }
  function draw() {
    const [bg, ink, muted, accent, secondary] = colors();
    const tau = 2 * Math.PI;
    function text(value, x, y, size, max, color = ink, weight = 600, align = 'left') {
      const font = px => weight + ' ' + px + 'px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.font = font(size);
      const measured = ctx.measureText(value).width;
      if (measured > max) ctx.font = font(Math.max(20, Math.floor(size * max / measured)));
      ctx.textAlign = align;
      ctx.fillStyle = color;
      ctx.fillText(value, x, y, max);
    }
    function line(x, y, endX, endY, color, opacity = .22) {
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(endX,endY);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function ring(x, y, r, ratio, label, value) {
      ctx.save();
      ctx.translate(x,y);
      for (let i = 0; i < 100; i++) {
        const major = i % 10 === 0;
        line(0,-r-10,0,-r-(major ? 29 : 18),accent,major ? .9 : .4);
        ctx.rotate(tau / 100);
      }
      const arc = (radius, amount, color, weight, opacity) => {
        ctx.beginPath();
        ctx.arc(0,0,radius,-Math.PI/2,tau * amount - Math.PI/2);
        ctx.lineWidth = weight;
        ctx.strokeStyle = color;
        ctx.globalAlpha = opacity;
        ctx.stroke();
        ctx.globalAlpha = 1;
      };
      arc(r,1,accent,10,.15);
      arc(r-14,1,accent,2,.32);
      if (ratio != null && ratio > 0) {
        const spectrum = ctx.createLinearGradient(-r,0,r,0);
        spectrum.addColorStop(0,secondary);
        spectrum.addColorStop(1,accent);
        ctx.lineCap = 'round';
        arc(r,ratio,spectrum,10,1);
      }
      text(value,0,12,r*.44,r*1.52,ink,700,'center');
      text(label,0,52,23,r*1.5,muted,500,'center');
      ctx.restore();
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0,0,width,height);
    const glow = ctx.createRadialGradient(width*.79,290,0,width*.79,290,600);
    glow.addColorStop(0,accent);
    glow.addColorStop(1,bg);
    ctx.globalAlpha = .14;
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,width,height);
    ctx.globalAlpha = 1;
    const edge = width - 76;
    text('T3  /  CODE',76,94,30,240,accent,700);
    text(title,edge,94,30,560,ink,600,'right');
    line(76,132,edge,132,muted);
    const hero = fields.find(([label]) => label === (turn ? studioText('输出 Token', 'Output tokens') : studioText('累计 Token', 'Tokens'))) ?? fields[0];
    text(hero?.[0] ?? studioText('用量未上报', 'No usage data'),76,turn ? 253 : 254,34,500,muted,500);
    text(hero?.[1] ?? '—',70,turn ? 426 : 400,turn ? 166 : 128,turn ? 786 : 560);
    if (turn) {
      const hit = fields.find(([label]) => label === studioText('缓存命中率', 'Cache hit rate'));
      ring(1128,360,156,details.hit,studioText('缓存命中率', 'Cache hit rate'),hit?.[1] ?? '—');
      const rest = fields.filter(pair => pair !== hero && pair !== hit);
      line(76,580,edge,580,muted);
      rest.forEach(([label,value],i) => {
        const dense = rest.length > 4;
        const columns = dense ? Math.ceil(rest.length/2) : rest.length;
        const span = (edge - 76) / columns;
        const x = 76 + span*(i%columns);
        const y = dense ? 612 + Math.floor(i/columns)*88 : 647;
        text(label,x,y,dense ? 22 : 26,span-24,muted,500);
        text(value,x,y+(dense ? 42 : 71),dense ? 36 : 52,span-24);
      });
    } else {
      const values = Object.fromEntries(fields);
      const days = details.days;
      const known = days.filter(value => value != null);
      ring(832,344,126,known.length / days.length,studioText('日期覆盖', 'Coverage'),known.length + '/' + days.length);
      text(values[studioText('统计期间', 'Period')],76,494,32,924,accent);
      line(76,552,edge,552,muted);
      text(studioText('每日 Token', 'Daily tokens'),76,626,32,400);
      text(studioText('空心为未上报  ·  灰点为零', 'Hollow: missing · Grey: zero'),edge,626,22,490,muted,500,'right');
      const offset = (new Date(details.start + 'T00:00:00Z').getUTCDay()+6)%7;
      const columns = Math.ceil((offset + days.length)/7);
      const step = Math.min(38, 920/columns);
      const peak = Math.max(...known);
      const compact = columns <= 7;
      if (compact) {
        text(studioText('单日最高 Token', 'Peak daily tokens'),76,770,26,380,muted,500);
        text(peak.toLocaleString('zh-CN'),76,854,65,445);
        line(560,694,560,906,muted);
      }
      days.forEach((amount,i) => {
        const slot = i + offset;
        const x = (compact ? 806 : width/2) + (Math.floor(slot/7)-(columns-1)/2)*step;
        const y = 800 + (slot%7-3)*step;
        ctx.beginPath();
        ctx.arc(x,y,step*.32,0,tau);
        if (amount == null) {
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = muted;
          ctx.stroke();
        } else {
          ctx.fillStyle = amount ? accent : muted;
          ctx.globalAlpha = amount ? .36 + .64*Math.sqrt(amount/peak) : .25;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
      line(76,972,edge,972,muted);
      [studioText('有活动的日期', 'Active days'),studioText('宿主使用记录', 'Usage records')].forEach((label,i) => {
        const x = 76 + i*475;
        text(label,x,1045,28,415,muted,500);
        text(values[label],x,1137,76,415);
      });
      if (values[studioText('期间成就', 'Highlights')]) text(values[studioText('期间成就', 'Highlights')],76,1278,64,928,secondary);
    }
    text(details.note,76,height-44,23,width-400,muted,500);
    text('LOCAL  /  T3',edge,height-44,22,200,accent,700,'right');
    image.src = canvas.toDataURL('image/png');
  }
  palette.onchange = draw;
  if (typeof window.showSaveFilePicker === 'function') {
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = studioText('保存 PNG', 'Save PNG');
    save.onclick = async () => {
      palette.disabled = save.disabled = true;
      status.textContent = '';
      try {
        const file = await window.showSaveFilePicker({
          suggestedName: kind === 'turn' ? 't3code-task-report.png' : 't3code-usage-review.png',
          types: [{ description:studioText('PNG 图片', 'PNG image'), accept:{'image/png':['.png']} }],
        });
        if (!dialog.open) return;
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!dialog.open) return;
        if (!blob) throw Error('PNG encoding failed');
        const stream = await file.createWritable();
        try { await stream.write(blob); await stream.close(); }
        catch (error) { await stream.abort().catch(() => {}); throw error; }
        status.textContent = studioText('PNG 已保存。', 'PNG saved.');
      } catch (error) {
        if (error?.name === 'AbortError') return;
        status.textContent = studioText('保存未完成。可右键预览图片，选择另存为。', 'Save failed. Right-click to save the preview.');
      } finally {
        palette.disabled = save.disabled = false;
      }
    };
    actions.insertBefore(save, close);
  } else status.textContent = studioText('右键预览图片，选择另存为。', 'Right-click the preview to save.');
  for (const control of actions.children) {
    control.style.cssText += ';font:500 13px system-ui;color:inherit;background:var(--enhance-bg,#111827);border:1px solid var(--enhance-edge,#475569);padding:7px 12px;border-radius:9px;cursor:pointer';
    if (control.tagName === 'BUTTON' && control !== close) {
      control.style.background = 'var(--enhance-accent,#ffda72)';
      control.style.color = 'var(--enhance-bg,#111827)';
    }
  }
  dialog.append(header, image, actions, status);
  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
    canvas.width = canvas.height = 0;
    dialog.remove();
  }, { once:true });
  document.body.append(dialog);
  dialog.showModal();
  draw();
}

export function createTurnReport(usage, showPoster, animate = true) {
  const number = new Intl.NumberFormat('zh-CN');
  const hit = usage.input > 0 && usage.cached != null && usage.cached <= usage.input
    ? new Intl.NumberFormat('zh-CN', { style:'percent', maximumFractionDigits:1 }).format(usage.cached / usage.input) : null;
  const values = [
    [studioText('输入 Token', 'Input tokens'), usage.input], [studioText('输出 Token', 'Output tokens'), usage.output], [studioText('缓存读取 Token', 'Cached tokens'), usage.cached],
  ].filter(([, value]) => value != null).map(([label, value]) => [label, number.format(value), value]);
  if (hit != null) values.push([studioText('缓存命中率', 'Cache hit rate'), hit]);
  if (usage.duration != null) values.push([studioText('轮次耗时', 'Duration'), number.format(Math.floor(usage.duration / 1000)) + studioText(' 秒', ' s')]);
  const work = usage.work;
  if (work?.files) values.push([studioText('涉及文件', 'Files'),number.format(work.files),work.files]);
  if (work?.added != null && work.removed != null) {
    values.push([studioText('累计增删行', 'Lines changed'),'+' + number.format(work.added) + ' / −' + number.format(work.removed)]);
  }
  if (work?.agents) values.push([studioText('已完成子智能体', 'Completed agents'),number.format(work.agents),work.agents]);
  const make = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };
  const report = make('details');
  report.className = 't3e-turn-report';
  const header = make('summary', studioText('✓ 任务战报', '✓ Turn report') + (usage.partial ? studioText(' · 部分上报', ' · Partial') : ''));
  const body = make('div');
  body.className = 't3e-report-body';
  const grid = make('dl');
  grid.className = 't3e-report-grid';
  const counters = [];
  for (const [label, value, raw] of values) {
    const item = make('div');
    const count = make('dd', value);
    counters.push({ count, raw, value });
    item.append(make('dt',label),count);
    grid.append(item);
  }
  const exportButton = make('button',studioText('预览脱敏 PNG', 'Preview PNG'));
  exportButton.type = 'button';
  exportButton.onclick = () => showPoster('turn', values.map(([label,value]) => [label,value]), {
    hit: hit == null ? null : usage.cached / usage.input,
    note: (usage.partial ? studioText('主智能体 · 部分上报', 'Primary agent · Partial') : studioText('主智能体 · 单轮用量', 'Primary agent · Turn usage')) +
      (work ? studioText(' · 工作统计仅含已加载的完成记录', ' · Loaded work only') : ''),
  });
  body.append(grid);
  if (work) body.append(make('small',studioText('工作统计仅含本轮已加载的完成记录。增删行按操作累计，可能包含重复编辑。', 'Only completed items in this turn are counted. Repeated edits may be included.')));
  body.append(exportButton);
  report.append(header, body);
  let counterFrame;
  function endCounters() {
    if (counterFrame != null) cancelAnimationFrame(counterFrame);
    counterFrame = undefined;
    for (const { count, value } of counters) count.textContent = value;
  }
  if (animate) report.addEventListener('toggle', () => {
    if (!report.open) { endCounters(); return; }
    if (report.dataset.animated) return;
    report.dataset.animated = 'true';
    if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    body.animate?.([{ clipPath:'inset(0 100% 0 0)', opacity:.3 }, { clipPath:'inset(0)', opacity:1 }],
      { duration:330, easing:'ease-out' });
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / 430);
      const stop = progress === 1 || document.hidden || !report.open || !report.isConnected;
      for (const { count, raw, value } of counters) {
        count.textContent = stop || raw == null ? value : number.format(Math.round(raw * progress));
      }
      counterFrame = stop ? undefined : requestAnimationFrame(tick);
    }
    counterFrame = requestAnimationFrame(tick);
  });
  return report;
}

export function createInsightReports(make, integer, showPoster, motion = () => true) {
  let metric = 'totalTokens', page = 0, activeDay, previousRange;
  const metrics = { totalTokens:'Token', records:studioText('使用记录', 'Records') };
  return function renderReports(summary, periodKind) {
    const card = make('section', '', 'bento-card usage-report');
    const yearly = ['year','last-year'].includes(periodKind);
    const title = make('strong', yearly ? studioText('年度活动热力图', 'Annual heatmap') : periodKind === 'month' ? studioText('本月活动热力图', 'Monthly heatmap') : studioText('近 30 天活动热力图', '30-day heatmap'));
    const options = make('div', '', 'galaxy-toolbar');
    options.setAttribute('role','group');
    options.setAttribute('aria-label',studioText('热力图指标', 'Metric'));
    const frame = make('div', '', 'heat-frame');
    const weekdays = make('div', '', 'heat-weekdays');
    for (const day of [studioText('一', 'M'),studioText('二', 'T'),studioText('三', 'W'),studioText('四', 'T'),studioText('五', 'F'),studioText('六', 'S'),studioText('日', 'S')]) weekdays.append(make('span', day));
    const grid = make('div', '', 'usage-heatmap');
    grid.setAttribute('role','group');
    grid.setAttribute('aria-label',studioText('使用日历', 'Calendar'));
    frame.append(weekdays,grid);
    const report = make('p', '', 'heat-detail');
    const times = summary.daily;
    const unavailable=day=>day.reported===false || (metric==='totalTokens'?day.tokensUnknown:day.recordsUnknown);
    const coverage=make('p','','footnote');
    report.setAttribute('aria-live','polite');
    const reported = times.filter(day => day.reported !== false);
    const dates = reported.map(day => day.day);
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const start = times[0]?.day, end = times.at(-1)?.day;
    const gap = times.length - reported.length;
    function draw() {
      grid.replaceChildren();
      for (const button of options.children) button.setAttribute('aria-pressed', String(button.value === metric));
      if (!times.length) {
        report.textContent = studioText('没有可用的每日统计。', 'Daily data unavailable.');
        return;
      }
      const offset = (new Date(start + 'T00:00:00Z').getUTCDay() + 6) % 7;
      grid.style.gridTemplateColumns = 'repeat(' + Math.ceil((times.length + offset) / 7) + ', 12px)';
      for (let i = 0; i < offset; i++) grid.append(make('span'));
      const visible=times.filter(day=>!unavailable(day));
      coverage.textContent=studioText('可查询天数 ','Available days ')+visible.length+'/'+times.length+
        studioText(' · 已上报零值 ',' · Reported zero ')+visible.filter(day=>day[metric]===0).length;
      const peak = Math.max(1,...visible.map(day=>day[metric]));
      const buttons = [];
      function inspect(index) {
        const day = times[index];
        activeDay = day.day;
        const details = day.reported===false ? [studioText('无返回记录','No record returned')] : [
          (day.tokensUnknown?'—':integer.format(day.totalTokens))+' Token',
          (day.recordsUnknown?'—':integer.format(day.records))+studioText(' 次记录',' records'),
          day.unpriced?studioText('定价不完整','Incomplete pricing'):studioText('预估 ','Est. ')+'$'+day.costUsd.toFixed(3),
          studioText('缓存读取 ','Cached ')+(day.tokensUnknown?'—':integer.format(day.cached)),
        ];
        report.textContent=[day.day,...details].join(' · ');
      }
      for (const [index, day] of times.entries()) {
        const cell = make('button', '', 'heat-cell');
        cell.type = 'button';
        cell.tabIndex = (activeDay ?? end) === day.day ? 0 : -1;
        cell.dataset.focusKey = 'heat-' + day.day;
        cell.dataset.level = unavailable(day) ? 'missing' : day[metric] === 0 ? '0'
          : String(Math.min(4, Math.ceil(Math.sqrt(day[metric] / peak) * 4)));
        cell.setAttribute('aria-label', day.day + ' ' + (cell.dataset.level === 'missing' ? studioText('无返回记录', 'Missing') : integer.format(day[metric]) + ' ' + metrics[metric]));
        cell.onpointerenter = () => { inspect(index); };
        cell.onclick = cell.onfocus = () => {
          for (const button of buttons) button.tabIndex = button === cell ? 0 : -1;
          inspect(index);
        };
        cell.onkeydown = event => {
          const shift = { ArrowRight:7, ArrowLeft:-7, ArrowDown:1, ArrowUp:-1 }[event.key];
          const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : index + shift;
          if (!Number.isInteger(target)) return;
          event.preventDefault();
          buttons[target]?.focus();
        };
        buttons.push(cell);
        grid.append(cell);
      }
      const selected = times.findIndex(day => day.day === activeDay);
      const initial = selected < 0 ? times.length - 1 : selected;
      if (!buttons.some(button => button.tabIndex === 0)) buttons[initial].tabIndex = 0;
      inspect(initial);
    }
    for (const [key, label] of Object.entries(metrics)) {
      const button = make('button', label, 'entry');
      button.type = 'button';
      button.value = key;
      button.onclick = () => { metric = key; draw(); };
      options.append(button);
    }
    draw();
    const legend = make('p',studioText('空格表示未返回记录，深色表示数值较高。', 'Blanks are missing. Darker cells indicate higher usage.'),'footnote');
    const period = make('p', start && end ? start + studioText(' 至 ', ' to ') + end + ' · ' + timeZone + ' · ' + gap + studioText(' 天未返回记录', ' missing days') : '', 'footnote');
    card.append(title, options, coverage, frame, report, legend, period);

    const recap = make('section', '', 'bento-card usage-recap');
    if (!reported.length) {
      recap.append(make('strong', studioText('期间回顾', 'Period review')), make('p',studioText('有每日统计后可生成回顾。', 'Daily data required.')));
      return [card,recap];
    }
    const range = periodKind + ':' + start + ':' + end;
    if (range !== previousRange) page = 0;
    previousRange = range;
    const year = start.slice(0,4);
    const first = Date.UTC(Number(year),0,1);
    const completeYear = yearly && summary.coverageComplete && !gap &&
      times.length === (Date.UTC(Number(year)+1,0,1)-first)/86400000 &&
      times.every((day,i) => day.day === new Date(first+i*86400000).toISOString().slice(0,10));
    const active = reported.filter(day => day.records > 0 || day.totalTokens > 0).length;
    const top = summary.models.find(model => model.totalTokens > 0 && model.model !== 'unknown');
    // Both the immersive view and the PNG use this snapshot. Model names stay on screen.
    const review = {
      year: completeYear, start, range: start + studioText(' 至 ', ' to ') + end,
      heading: completeYear ? studioText('年度回顾', 'Year in review') : studioText('期间回顾', 'Period review'),
      cover: completeYear ? year : integer.format(reported.length) + studioText(' 天', ' d'),
      tokens: integer.format(reported.reduce((sum, day) => sum + day.totalTokens, 0)),
      records: integer.format(reported.reduce((sum, day) => sum + day.records, 0)),
      active: integer.format(active),
      achievement: active >= 20 ? studioText('持续创作', 'Steady progress') : active >= 7 ? studioText('渐入佳境', 'Gaining momentum') : active ? studioText('开工记录', 'Getting started') : '',
      days: times.map(day => day.reported === false ? null : day.totalTokens),
      note: timeZone + ' · ' + gap + studioText(' 天未返回记录', ' missing days') + (summary.coverageComplete ? '' : studioText(' · 部分覆盖', ' · Partial coverage')),
      coverage: studioText('已返回 ', 'Reported ') + reported.length + '/' + times.length + studioText(' 天 · ', ' days · ') + dates[0] + studioText(' 至 ', ' to ') + dates.at(-1),
    };
    const fields = [
      [studioText('统计期间', 'Period'),review.range], [studioText('累计 Token', 'Tokens'),review.tokens],
      [studioText('宿主使用记录', 'Usage records'),review.records], [studioText('有活动的日期', 'Active days'),review.active],
      ...(review.achievement ? [[studioText('期间成就', 'Highlights'),review.achievement]] : []),
    ];
    const slides = [
      ['cover',completeYear ? studioText('创作年历', 'Annual calendar') : studioText('有统计的日期', 'Days reported'),review.cover,review.coverage],
      ['usage',studioText('累计 Token', 'Tokens'),review.tokens,studioText('宿主使用记录 ', 'Records ') + review.records + studioText(' 条，按已返回日期汇总', ' across reported days')],
      ['calendar',studioText('有活动的日期', 'Active days'),review.active + studioText(' 天', ' d'),studioText('每日 Token · 空心为未上报，灰点为零', 'Daily tokens · Hollow means missing, grey means zero')],
      ...(top ? [['model',studioText('已知模型中 Token 用量最高', 'Highest token usage by known model'),top.model,integer.format(top.totalTokens) + ' Token']] : []),
      ...(review.achievement ? [['award',studioText('期间成就', 'Highlights'),review.achievement,studioText('在 ', 'Active on ') + review.active + studioText(' 个日期留下了创作记录', ' days')]] : []),
      ['poster',review.heading + studioText(' · 脱敏海报', ' · Private poster'),review.tokens,studioText('累计 Token · ', 'Total tokens · ') + review.active + studioText(' 个活跃日', ' active days')],
    ];
    const heading = make('strong',review.heading);
    const open = make('button',studioText('沉浸回顾', 'Review'),'entry');
    open.type = 'button';
    open.dataset.focusKey = 'recap-open';
    open.setAttribute('aria-haspopup','dialog');
    const head = make('div','','card-head');
    head.append(heading,open);
    recap.append(head);

    function deck(container, expanded) {
      let index = Math.min(page,slides.length-1);
      const reading = make('div','','recap-reading');
      reading.setAttribute('aria-live','polite');
      reading.setAttribute('aria-atomic','true');
      const rail = make('div','','recap-rail');
      rail.setAttribute('aria-hidden','true');
      const steps = slides.map(() => make('span'));
      rail.append(...steps);
      const nav = make('div','','galaxy-toolbar recap-nav');
      const back = make('button',studioText('上一页', 'Previous'),'entry'), next = make('button',studioText('下一页', 'Next'),'entry');
      const number = make('span','','recap-index');
      const exportButton = make('button',studioText('预览脱敏海报', 'Preview poster'),'entry');
      for (const [key,button] of [['back',back],['next',next],['export',exportButton]]) {
        button.type = 'button';
        button.dataset.focusKey = 'recap-' + key;
      }
      function slide(target) {
        const direction = Math.sign(target-index);
        index = Math.min(slides.length-1,Math.max(0,target));
        if (!expanded) page = index;
        const [kind,label,value,hint] = slides[index];
        const frame = make('div','','recap-frame');
        const main = make('strong',value);
        main.dataset.long = String(value.length > 9);
        frame.append(make('p',label),main);
        if (kind === 'calendar') {
          const calendar = make('div','','recap-calendar');
          calendar.setAttribute('aria-hidden','true');
          const offset = (new Date(review.start+'T00:00:00Z').getUTCDay()+6)%7;
          const columns = Math.ceil((review.days.length+offset)/7);
          calendar.style.gridTemplateColumns = 'repeat(' + columns + ',minmax(0,1fr))';
          calendar.style.maxWidth = columns*17 + 'px';
          const peak = Math.max(1,...review.days);
          review.days.forEach((amount,i) => {
            const dot = make('i');
            dot.style.gridArea = ((offset+i)%7+1) + ' / ' + (Math.floor((offset+i)/7)+1);
            if (amount == null) dot.dataset.missing = '';
            else if (amount > 0) {
              dot.style.background = 'var(--enhance-accent)';
              dot.style.opacity = String(.38+.62*Math.sqrt(amount/peak));
            }
            calendar.append(dot);
          });
          frame.append(calendar);
        }
        frame.append(make('p',hint,'recap-hint'));
        if (kind === 'poster') {
          frame.append(make('p',review.range,'recap-stamp'));
        }
        reading.dataset.chapter = kind;
        reading.replaceChildren(frame);
        number.textContent = (index+1) + ' / ' + slides.length;
        steps.forEach((step,i) => step.toggleAttribute('data-lit',i<=index));
        back.setAttribute('aria-disabled',String(index===0));
        next.setAttribute('aria-disabled',String(index===slides.length-1));
        if (direction && motion() && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          frame.animate?.([{opacity:0, transform:'translateX(' + direction*18 + 'px)'},{opacity:1,transform:'none'}],
            { duration:280, easing:'cubic-bezier(.2,.75,.3,1)' });
        }
      }
      back.onclick = () => { if (index>0) slide(index-1); };
      next.onclick = () => { if (index<slides.length-1) slide(index+1); };
      exportButton.onclick = () => showPoster('recap', fields, review);
      container.onkeydown = event => {
        if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.stopPropagation();
        event.preventDefault();
        if (event.key === 'ArrowLeft') back.click();
        else next.click();
      };
      nav.append(back,number,next,exportButton);
      container.append(rail,reading,nav,make('p',review.range + ' · ' + review.note,'footnote'),
        make('p',review.coverage,'footnote'));
      slide(index);
    }
    deck(recap,false);
    open.onclick = () => {
      const root = recap.getRootNode();
      const dialog = make('dialog','','recap-dialog');
      dialog.setAttribute('aria-label',review.heading);
      const bar = make('div','','card-head');
      const exit = make('button',studioText('退出回顾', 'Exit review'),'entry');
      exit.type = 'button';
      exit.onclick = () => dialog.close();
      bar.append(make('strong',review.heading),exit);
      dialog.append(bar);
      deck(dialog,true);
      dialog.onclose = () => {
        dialog.remove();
        if (root.host?.hidden || !root.host?.isConnected) return;
        const target = root.querySelector('[data-focus-key="recap-open"]') ?? root.querySelector('.panel');
        target?.focus({preventScroll:true});
      };
      root.append(dialog);
      dialog.showModal();
      exit.focus();
    };
    return [card,recap];
  };
}
