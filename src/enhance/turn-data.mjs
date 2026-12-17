// Only the final, non-streaming assistant row receives its provider turn's
// reported totals. A thread snapshot describes a different time window.
export function readReplyUsage(element, readTurn = readCompletedTurn, workFor) {
  const marker = Object.keys(element).find(key => key.startsWith('__reactFiber$'));
  const start = marker && element[marker];
  const rootOf = fiber => { while (fiber?.return) fiber = fiber.return; return fiber; };
  const root = rootOf(start);
  let fiber = root?.stateNode?.current && root.stateNode.current !== root ? start.alternate : start;
  const messageId = element.dataset.messageId;
  for (let depth = 0; messageId && fiber && depth < 8; depth++, fiber = fiber.return) {
    const row = fiber.memoizedProps?.row;
    if (row?.kind !== 'message' || row.message?.id !== messageId) continue;
    const usage = readTurn(row);
    if (!usage || !workFor || row.projectedItem?.visibility === 'inherited') return usage;
    for (let parent = fiber.return; parent; parent = parent.return) {
      const data = parent.memoizedProps?.data;
      if (!Array.isArray(data)) continue;
      const work = workFor(data,row);
      if (work) return { ...usage, work };
    }
    return usage;
  }
  return null;
}

// Serialized into the renderer. Match the exact owning row and discard paths after counting.
export function indexTurnWork(rows) {
  const groups = new Map();
  function identity(item) {
    const ids = [item?.threadId,item?.runId,item?.providerTurnId];
    return ids.every(id => typeof id === 'string' && id) ? JSON.stringify(ids) : null;
  }
  function collect(projection) {
    const item = projection?.item;
    if (!item?.id || projection.visibility === 'inherited' || item.status !== 'completed' ||
        !['file_change','subagent'].includes(item.type)) return;
    const key = identity(item);
    if (!key || (projection.providerTurn && projection.providerTurn.id !== item.providerTurnId)) return;
    if (!groups.has(key)) groups.set(key,{ seen:new Set(), paths:new Set(), agents:new Set(), lines:true, added:0, removed:0 });
    const group = groups.get(key);
    if (group.seen.has(item.id)) return;
    group.seen.add(item.id);
    if (item.type === 'subagent') {
      if (typeof item.subagentId === 'string' && item.subagentId) group.agents.add(item.subagentId);
      return;
    }
    const paths = Array.isArray(item.changes) && item.changes.length ?
      item.changes.map(change => change?.path) : [item.fileName];
    for (const path of paths) if (typeof path === 'string' && path.trim()) group.paths.add(path);
    if (![item.additions,item.deletions].every(n => Number.isSafeInteger(n) && n >= 0)) group.lines = false;
    else {
      group.added += item.additions;
      group.removed += item.deletions;
    }
  }
  for (const row of rows) {
    collect(row?.projectedItem);
    collect(row?.entry?.projectedItem);
    if (Array.isArray(row?.groupedEntries)) for (const entry of row.groupedEntries) collect(entry?.projectedItem);
  }
  const result = new WeakMap();
  for (const row of rows) {
    if (row?.kind !== 'message') continue;
    const item = row.projectedItem?.item;
    const group = groups.get(identity(item));
    if (!group || row.message?.threadId !== item.threadId || row.message.runId !== item.runId) continue;
    const work = {};
    if (group.agents.size) work.agents = group.agents.size;
    if (group.paths.size) {
      work.files = group.paths.size;
      if (group.lines && Number.isSafeInteger(group.added) && Number.isSafeInteger(group.removed)) {
        work.added = group.added;
        work.removed = group.removed;
      }
    }
    if (Object.keys(work).length) result.set(row,work);
  }
  return result;
}

export function readCompletedTurn(row) {
  const message = row?.message;
  if (row?.kind !== 'message' || !message?.id || message.role !== 'assistant' ||
      message.streaming !== false || row.showAssistantMeta !== true) return null;
  const item = row.projectedItem?.item, turn = row.projectedItem?.providerTurn;
  if (!turn?.id || item?.type !== 'assistant_message' || item.messageId !== message.id ||
      item.providerTurnId !== turn.id || turn.status !== 'completed') return null;
  const usage = turn.turnTokenUsage;
  if (usage?.usageScope !== 'main_agent' || !['complete', 'partial'].includes(usage.usageStatus)) return null;
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
  const input = count(usage.inputTokens), output = count(usage.outputTokens), cached = count(usage.cachedInputTokens);
  if (input === null && output === null && cached === null) return null;
  return { turnId: turn.id, input, output, cached, partial: usage.usageStatus === 'partial' };
}

export function readTurnHistory(rows, threadId, readTurn = readCompletedTurn) {
  if (!Array.isArray(rows)) return null;
  const latest = [], seen = new Set();
  let matched = false;
  for (let i = rows.length - 1; i >= 0 && latest.length < 20; i--) {
    const row = rows[i];
    if (row?.kind !== 'message' || row.message?.threadId !== threadId) continue;
    matched = true;
    const usage = readTurn(row);
    if (!usage || seen.has(usage.turnId)) continue;
    seen.add(usage.turnId);
    const timestamp = Date.parse(row.projectedItem.providerTurn.completedAt ?? row.message.createdAt);
    latest.push({ ...usage, completedAt: Number.isFinite(timestamp) ? timestamp : null });
  }
  return matched ? latest.reverse() : null;
}
