import { studioText } from './overlay.mjs';

export function createSessionBoard(make, pill, inbox, openTarget, refresh, notice) {
  const storage = 't3code-enhance:session-pins-v1';
  const key = row => JSON.stringify([row.environmentId,row.id]);
  const pinned = new Set();
  try {
    const stored = JSON.parse(localStorage.getItem(storage));
    if (Array.isArray(stored)) for (const id of stored) if (typeof id === 'string') pinned.add(id);
  } catch {}
  const first = (a,b) => Number(pinned.has(key(b))) - Number(pinned.has(key(a)));
  function pin(row) {
    const id = key(row);
    const label = pinned.has(id) ? studioText('取消置顶','Unpin') : studioText('收藏置顶','Pin session');
    const button = make('button',pinned.has(id) ? '★' : '☆','entry session-pin');
    button.type = 'button';
    button.dataset.focusKey = 'pin-' + id;
    button.setAttribute('aria-pressed',String(pinned.has(id)));
    button.setAttribute('aria-label',label + ' · ' + row.title);
    button.title = label;
    button.onclick = () => {
      if (pinned.has(id)) pinned.delete(id); else pinned.add(id);
      try { localStorage.setItem(storage,JSON.stringify([...pinned])); }
      catch { notice(studioText('置顶仅本窗口有效。','Pins saved in this window only.')); }
      refresh();
    };
    return button;
  }
  function next(activity, current, pendingOnly = true) {
    const rows = [...(activity?.sessions?.values() ?? [])].filter(row =>
      !pendingOnly || ['approval','input'].includes(row.status)).sort(first);
    if (!rows.length) {
      notice(pendingOnly ? studioText('当前没有待处理会话。','Nothing pending.') : studioText('未找到会话。','No sessions found.'));
      return;
    }
    const start = rows.findIndex(row => key(row) === current);
    openTarget(key(rows[(start + 1) % rows.length]),undefined,pendingOnly);
  }
  function board(rows, meta) {
    const grid = make('div','','session-grid');
    for (const row of rows.sort(first)) {
      const id = key(row), info = meta[row.status];
      const tile = make('section','','bento-card agent-text');
      const head = make('div','','card-head');
      head.append(pill(info.label,info.tone),pin(row));
      const name = make('button',row.title,'session-link');
      name.type = 'button';
      name.title = row.title;
      name.dataset.focusKey = 'board-' + id;
      name.onclick = () => openTarget(id);
      tile.append(head,name,make('small',row.project + ' · ' + row.environment));
      const since = inbox.since(id);
      if (since != null && ['approval','input','active','queued'].includes(row.status)) {
        const minutes = Math.max(0,Math.floor((Date.now()-since)/60000));
        tile.append(make('small',studioText('已观察 ','Observed ') + (minutes || '<1') + studioText(' 分钟',' min')));
      }
      grid.append(tile);
    }
    return grid;
  }
  return { pin, next, board, first, isPinned:row => pinned.has(key(row)) };
}
