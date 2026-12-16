// Export template accepts only display values assembled from fixed labels and numeric fields.
export function showReportPoster(kind, fields) {
  const title = kind === 'turn' ? 'T3 Code · 任务战报' : 'T3 Code · 用量回顾';
  const canvas = document.createElement('canvas');
  canvas.width = 940;
  canvas.height = 248 + fields.length * 94;
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  const fill = context.createLinearGradient(0, 0, width, height);
  fill.addColorStop(0, '#211a40');
  fill.addColorStop(.53, '#131426');
  fill.addColorStop(1, '#083740');
  context.fillStyle = fill;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = '#8b7ab8';
  context.strokeRect(26, 26, width - 52, height - 52);
  context.fillStyle = '#ede7ff';
  context.font = 'bold 49px "Microsoft YaHei", sans-serif';
  context.fillText(title, 66, 111, 808);
  fields.forEach(([label, value], index) => {
    const y = 201 + index * 94;
    context.fillStyle = '#baabd2';
    context.font = '25px "Microsoft YaHei", sans-serif';
    context.fillText(label, 66, y, 390);
    context.textAlign = 'right';
    context.fillStyle = '#9aeee2';
    context.font = 'bold 29px "Microsoft YaHei", sans-serif';
    context.fillText(value, width - 66, y, 420);
    context.textAlign = 'left';
    context.strokeStyle = '#ffffff23';
    context.beginPath();
    context.moveTo(66, y + 23);
    context.lineTo(width - 66, y + 23);
    context.stroke();
  });
  context.fillStyle = '#baabd2';
  context.font = '21px "Microsoft YaHei", sans-serif';
  context.fillText('本地统计 · 脱敏预览', 66, height - 50);

  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', '脱敏海报预览');
  dialog.style.cssText = 'width:min(620px,88vw);max-height:88vh;padding:16px;border:1px solid #8777a8;border-radius:14px;background:#181427;color:#efe9ff';
  const header = document.createElement('h2');
  header.textContent = '脱敏海报预览';
  const image = document.createElement('img');
  image.alt = title + '。' + fields.map(([label, value]) => label + ' ' + value).join('，');
  image.src = canvas.toDataURL('image/png');
  image.style.cssText = 'display:block;width:auto;max-width:100%;max-height:61vh;margin:0 auto 12px';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '关闭预览';
  close.onclick = () => dialog.close();
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  actions.append(close);
  if (typeof window.showSaveFilePicker === 'function') {
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = '保存 PNG';
    save.onclick = async () => {
      try {
        const file = await window.showSaveFilePicker({
          suggestedName: kind === 'turn' ? 't3code-task-report.png' : 't3code-usage-review.png',
          types: [{ description:'PNG 图片', accept:{'image/png':['.png']} }],
        });
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw Error('PNG encoding failed');
        const stream = await file.createWritable();
        try { await stream.write(blob); await stream.close(); }
        catch (error) { await stream.abort().catch(() => {}); throw error; }
        status.textContent = 'PNG 已保存。';
      } catch (error) {
        if (error?.name === 'AbortError') return;
        status.textContent = '保存未完成。可右键预览图片，选择另存为。';
      }
    };
    actions.prepend(save);
  } else status.textContent = '右键预览图片，选择另存为。';
  dialog.append(header, image, actions, status);
  dialog.addEventListener('close', () => { image.removeAttribute('src'); dialog.remove(); }, { once:true });
  document.body.append(dialog);
  dialog.showModal();
}

export function createTurnReport(usage, showPoster, animate = true) {
  const number = new Intl.NumberFormat('zh-CN');
  const hit = usage.input > 0 && usage.cached != null && usage.cached <= usage.input
    ? new Intl.NumberFormat('zh-CN', { style:'percent', maximumFractionDigits:1 }).format(usage.cached / usage.input) : null;
  const values = [
    ['输入 Token', usage.input], ['输出 Token', usage.output], ['缓存读取 Token', usage.cached],
  ].filter(([, value]) => value != null).map(([label, value]) => [label, number.format(value), value]);
  if (hit != null) values.push(['缓存命中率', hit]);
  if (usage.duration != null) values.push(['轮次耗时', number.format(Math.floor(usage.duration / 1000)) + ' 秒']);
  const make = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };
  const report = make('details');
  report.className = 't3e-turn-report';
  const header = make('summary', '✓ 任务战报' + (usage.partial ? ' · 部分上报' : ''));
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
  const exportButton = make('button','预览脱敏 PNG');
  exportButton.type = 'button';
  exportButton.onclick = () => showPoster('turn', values.map(([label,value]) => [label,value]));
  body.append(grid, exportButton);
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

export function createInsightReports(make, integer, showPoster) {
  let metric = 'totalTokens', page = 0, activeDay;
  const metrics = { totalTokens:'Token', records:'使用记录' };
  return function renderReports(summary, periodKind) {
    const card = make('section', '', 'bento-card usage-report');
    const yearly = ['year','last-year'].includes(periodKind);
    const title = make('strong', yearly ? '年度活动热力图' : periodKind === 'month' ? '本月活动热力图' : '近 30 天活动热力图');
    const options = make('div', '', 'galaxy-toolbar');
    options.setAttribute('role','group');
    options.setAttribute('aria-label','热力图指标');
    const frame = make('div', '', 'heat-frame');
    const weekdays = make('div', '', 'heat-weekdays');
    for (const day of ['一','二','三','四','五','六','日']) weekdays.append(make('span', day));
    const grid = make('div', '', 'usage-heatmap');
    grid.setAttribute('role','group');
    grid.setAttribute('aria-label','使用日历');
    frame.append(weekdays,grid);
    const report = make('p', '', 'heat-detail');
    const times = summary.daily;
    const reported = times.filter(day => day.reported !== false);
    const dates = reported.map(day => day.day);
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const start = times[0]?.day, end = times.at(-1)?.day;
    const gap = times.length - reported.length;
    function draw() {
      grid.replaceChildren();
      for (const button of options.children) button.setAttribute('aria-pressed', String(button.value === metric));
      if (!times.length) {
        report.textContent = '没有可用的每日统计。';
        return;
      }
      const offset = (new Date(start + 'T00:00:00Z').getUTCDay() + 6) % 7;
      grid.style.gridTemplateColumns = 'repeat(' + Math.ceil((times.length + offset) / 7) + ', 12px)';
      for (let i = 0; i < offset; i++) grid.append(make('span'));
      const peak = Math.max(1, ...reported.map(day => day[metric]));
      const buttons = [];
      function inspect(index) {
        const day = times[index];
        activeDay = day.day;
        report.textContent = day.day + ' · ' + (day.reported === false
          ? '无返回记录'
          : integer.format(day[metric]) + ' ' + metrics[metric]);
      }
      for (const [index, day] of times.entries()) {
        const cell = make('button', '', 'heat-cell');
        cell.type = 'button';
        cell.tabIndex = (activeDay ?? end) === day.day ? 0 : -1;
        cell.dataset.focusKey = 'heat-' + day.day;
        cell.dataset.level = day.reported === false ? 'missing' : day[metric] === 0 ? '0'
          : String(Math.min(4, Math.ceil(Math.sqrt(day[metric] / peak) * 4)));
        cell.setAttribute('aria-label', day.day + ' ' + (cell.dataset.level === 'missing' ? '无返回记录' : integer.format(day[metric]) + ' ' + metrics[metric]));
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
    const legend = make('p','空格表示未返回记录，深色表示数值较高。','footnote');
    const period = make('p', start && end ? start + ' 至 ' + end + ' · ' + timeZone + ' · ' + gap + ' 天未返回记录' : '', 'footnote');
    card.append(title, options, frame, report, legend, period);

    const recap = make('section', '', 'bento-card usage-recap');
    const completeYear = yearly && !gap && summary.coverageComplete && start?.endsWith('-01-01') && end?.endsWith('-12-31');
    const heading = completeYear ? '年度回顾' : '期间回顾';
    recap.append(make('strong', heading));
    if (!reported.length) {
      recap.append(make('p','有每日统计后可生成回顾。'));
      return [card,recap];
    }
    const tokenTotal = reported.reduce((sum, day) => sum + day.totalTokens, 0);
    const recordTotal = reported.reduce((sum, day) => sum + day.records, 0);
    const active = reported.filter(day => day.records > 0 || day.totalTokens > 0).length;
    const milestone = active >= 20 ? '持续创作' : active >= 7 ? '渐入佳境' : active > 0 ? '开工记录' : '暂无活动';
    const latest = dates.at(-1);
    const top = summary.models.find(model => model.totalTokens > 0 && model.model !== 'unknown');
    const slides = [
      ['累计 Token', integer.format(tokenTotal)], ['宿主使用记录', integer.format(recordTotal)],
      ['有活动的日期', integer.format(active)], ['最近有统计的日期', latest],
      ...(top ? [['Token 用量最高模型', top.model]] : []), ['期间成就', milestone],
    ];
    const reading = make('div', '', 'recap-reading');
    reading.setAttribute('aria-live','polite');
    const nav = make('div', '', 'galaxy-toolbar');
    const back = make('button','上一页','entry'), next = make('button','下一页','entry');
    const exportButton = make('button','预览脱敏海报','entry');
    for (const button of [back,next,exportButton]) button.type = 'button';
    function slide() {
      page = Math.min(page, slides.length - 1);
      const [label, value] = slides[page];
      reading.replaceChildren(make('p',label),make('strong',value));
      back.disabled = page === 0;
      next.disabled = page === slides.length - 1;
    }
    back.onclick = () => { if (page > 0) page--; slide(); };
    next.onclick = () => { if (page < slides.length - 1) page++; slide(); };
    exportButton.onclick = () => showPoster('recap', [
      ['统计期间', dates[0] + ' 至 ' + latest], ['累计 Token', integer.format(tokenTotal)],
      ['宿主使用记录', integer.format(recordTotal)], ['有活动的日期', integer.format(active)], ['期间成就', milestone],
    ]);
    nav.append(back,next,exportButton);
    slide();
    recap.append(reading, nav, make('p','基于已返回日期。使用记录数与去重会话数口径不同。','footnote'));
    return [card,recap];
  };
}
