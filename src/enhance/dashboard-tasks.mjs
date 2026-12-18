import { studioText } from './overlay.mjs';

export function renderTasks(make, icon, content, taskBoard, tasks, pill, emptyBox) {
  const shortcuts = make('div', '', 'shortcut-bar');
  for (const [label, href] of [[studioText('官方定时任务', 'Schedules'), '/settings/scheduled-tasks'], [studioText('官方工作流', 'Workflows'), '/workflows']]) {
    const link = make('a', label, 'shortcut-btn');
    link.dataset.focusKey = href;
    link.href = href;
    link.append(icon('external'));
    shortcuts.append(link);
  }
  content.append(shortcuts);
  if (!taskBoard || !tasks.length) {
    content.append(emptyBox(taskBoard ? studioText('暂无可读取的环境。', 'No environments.') : studioText('当前桌面构建未适配任务数据。', 'Tasks unavailable.')));
    return;
  }
  const labels = {
    blocked: [studioText('受策略限制', 'Restricted'), 'urgent'], disabled: [studioText('已停用', 'Disabled'), 'normal'], enabled: [studioText('已启用', 'Enabled'), 'ok'],
    running: [studioText('运行中', 'Running'), 'ok'], waiting: [studioText('等待中', 'Waiting'), 'warn'], paused: [studioText('已暂停', 'Paused'), 'warn'],
    completed: [studioText('已完成', 'Completed'), 'ok'], stopped: [studioText('已停止', 'Stopped'), 'normal'], skipped: [studioText('已跳过', 'Skipped'), 'normal'],
    cancelled: [studioText('已取消', 'Cancelled'), 'normal'], never: [studioText('从未运行', 'Never run'), 'normal'], succeeded: [studioText('成功', 'Success'), 'ok'], failed: [studioText('失败', 'Failed'), 'urgent'],
  };
  const time = value => new Date(value).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  for (const environment of tasks) {
    for (const [key, name] of [['scheduled', studioText('定时任务', 'Schedules')], ['workflows', studioText('工作流', 'Workflows')]]) {
      const stream = environment[key];
      const card = make('div', '', 'bento-card');
      const head = make('div', '', 'card-head');
      const title = make('span', '', 'card-title');
      title.append(icon(key === 'scheduled' ? 'context' : 'workflows'), name + ' · ' + environment.label);
      head.append(title);
      if (stream.state === 'ready') head.append(pill(stream.total + studioText(' 项', ' items')));
      card.append(head);
      if (stream.state !== 'ready' || !stream.rows.length) {
        const status = { loading: studioText('正在读取…', 'Loading…'), unavailable: studioText('当前环境未提供数据', 'Unavailable'), ready: studioText('暂无记录', 'No records') };
        card.append(make('p', status[stream.state]));
        content.append(card);
        continue;
      }
      const items = make('div', '', 'task-list');
      for (const task of stream.rows) {
        const row = make('div', '', 'task-row');
        const rowHead = make('div', '', 'task-row-head');
        const query = new URLSearchParams({ env: environment.id, run: task.id });
        const link = make('a', task.title ?? studioText('未命名任务', 'Untitled task'));
        link.title = link.textContent;
        link.href = key === 'scheduled' ? '/settings/scheduled-tasks' : '/workflows?' + query;
        link.dataset.focusKey = JSON.stringify([key, environment.id, task.id]);
        const [statusLabel, statusTone] = labels[task.status] ?? [studioText('未知状态', 'Unknown'), 'normal'];
        rowHead.append(link, pill(statusLabel, statusTone));
        const details = [];
        if (task.next) details.push(studioText('下次 ', 'Next ') + time(task.next));
        if (task.last) details.push((key === 'scheduled' ? studioText('上次 ', 'Last ') : studioText('更新 ', 'Updated ')) + time(task.last));
        row.append(rowHead);
        if (details.length) row.append(make('p', details.join(' · ')));
        if (task.lastStatus) {
          const result = make('span', studioText('上次结果 · ', 'Last result · ') + (labels[task.lastStatus]?.[0] ?? studioText('未知', 'Unknown')), 'last-result');
          result.toggleAttribute('data-failed', task.lastStatus === 'failed');
          row.append(result);
        }
        items.append(row);
      }
      card.append(items);
      if (stream.total > stream.rows.length) {
        card.append(make('p', studioText('显示 ', 'Showing ') + stream.rows.length + ' / ' + stream.total + studioText(' 条，完整记录见官方页面。', ' items. See app for details.'), 'footnote'));
      }
      content.append(card);
    }
  }
}
