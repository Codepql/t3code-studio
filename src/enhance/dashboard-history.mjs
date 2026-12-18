import { studioText } from './overlay.mjs';

export function renderHistory(history, content, emptyBox, percent, make, icon, pill, trend, format, integer) {
  if (!history.length) {
    content.append(emptyBox(studioText('当前会话尚无已加载的逐轮用量记录。', 'No turn data loaded.')));
    return;
  }
  const time = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const points = history.map((turn, index) => {
    const date = turn.completedAt == null ? studioText('时间未上报', 'Time unavailable') : time.format(turn.completedAt);
    const known = turn.input != null && turn.cached != null && turn.cached <= turn.input;
    const rate = known && turn.input > 0 ? percent.format(turn.cached / turn.input) : '—';
    const tick = '#' + (index + 1);
    return { ...turn, tick, id: turn.turnId, date, rate, uncached: known ? turn.input - turn.cached : null,
      heading: tick + ' · ' + date + studioText(' · 命中 ', ' · Hit ') + rate + (turn.partial ? studioText(' · 部分数据', ' · Partial') : '') };
  });
  const card = make('div', '', 'bento-card');
  const head = make('div', '', 'card-head');
  const title = make('span', '', 'card-title');
  title.append(icon('tokens'), studioText('逐轮 Token 趋势', 'Tokens per turn'));
  head.append(title, pill(studioText('最近 ', 'Last ') + points.length + studioText(' 轮', ' turns')));
  card.append(head, ...trend(points, studioText('未缓存输入', 'Uncached input')));
  const timeline = make('ol', '', 'timeline');
  timeline.setAttribute('aria-label', studioText('逐轮 Token 明细，最新在前', 'Tokens per turn, newest first'));
  for (const point of points.reverse()) {
    const item = make('li', '', 'bento-card');
    const header = make('div', '', 'card-head');
    const date = make('time', point.tick + ' · ' + point.date);
    if (point.partial) date.append(make('span', studioText('部分', 'Partial'), 'mini-tag'));
    header.append(date, pill(studioText('命中 ', 'Hit ') + point.rate));
    const values = make('div', '', 'legend-grid');
    for (const [label, amount, cls] of [
      [studioText('未缓存输入', 'Uncached input'), point.uncached, 'seg-uncached'], [studioText('缓存读取', 'Cache reads'), point.cached, 'seg-cached'], [studioText('输出', 'Output'), point.output, 'seg-output'],
    ]) {
      const field = make('div', '', 'legend-item');
      const caption = make('span', '', 'legend-label');
      caption.append(make('span', '', 'legend-dot ' + cls), label);
      field.append(caption, make('span', format(integer, amount), 'legend-val'));
      values.append(field);
    }
    item.append(header, values);
    if (point.input != null) item.append(make('p', studioText('输入合计 ', 'Input ') + integer.format(point.input), 'footnote'));
    timeline.append(item);
  }
  content.append(card, timeline);
}
