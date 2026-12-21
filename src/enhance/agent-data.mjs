// T3 Code 0.1.14's main sidebar consumes a live thread list before applying
// project filters or collapsing groups. Read that committed list only.
export function readAgentActivity(sidebar, includeTopology = false, includeRecent = false) {
  if (!sidebar) return null;
  const marker = Object.keys(sidebar).find(key => key.startsWith('__reactFiber$'));
  let fiber = marker && sidebar[marker];
  let root = fiber;
  while (root?.return) root = root.return;
  if (root?.stateNode?.current && root.stateNode.current !== root) fiber = fiber.alternate;
  const validThread = entry => typeof entry?.id === 'string' && entry.id && typeof entry.environmentId === 'string' && entry.environmentId &&
    typeof entry.hasPendingApprovals === 'boolean' && typeof entry.hasPendingUserInput === 'boolean' &&
    entry.archivedAt !== undefined && [entry.runtime, entry.latestRun].every(value =>
      value === null || (typeof value?.status === 'string' && value.status.length > 0));
  for (; fiber; fiber = fiber.return) {
    const caches = fiber.updateQueue?.memoCache?.data;
    if (!Array.isArray(caches)) continue;
    // A changed compiler cache size is acceptable only when both list slots
    // still exist and a unique, nonempty thread list proves the schema.
    const candidates = caches.filter(cache => Array.isArray(cache) &&
      Array.isArray(cache[28]) && Array.isArray(cache[29]) &&
      (cache.length === 308 || cache[29].length > 0) && cache[29].every(validThread));
    if (candidates.length > 1) return null;
    if (!candidates.length) continue;
    const [sidebarCache] = candidates;
    const metadata = caches.find(cache => Array.isArray(cache) && cache.length === 35 &&
      cache[24] instanceof Map && cache[25] instanceof Map && cache[26] instanceof Map);
    return summarize(sidebarCache[29], metadata);
  }
  return null;

  function summarize(threads, metadata) {
    const active = new Set(['preparing', 'starting', 'connecting', 'running']);
    const counts = { approval: 0, input: 0, active: 0, queued: 0 };
    const rows = [], recent = [], sessions = new Map();
    const seen = new Set();
    for (const thread of threads) {
      if (thread.archivedAt !== null || !thread.id || !thread.environmentId) continue;
      const runtime = thread.runtime?.status, latest = thread.latestRun?.status;
      let status;
      if (thread.hasPendingApprovals || thread.pendingSubagentRequest === 'approval') status = 'approval';
      else if (thread.hasPendingUserInput || thread.pendingSubagentRequest === 'user_input') status = 'input';
      else if (runtime === 'queued' || (latest === 'queued' && (!runtime || runtime === 'idle'))) status = 'queued';
      else if (thread.remoteWorking || active.has(runtime) || (!runtime && active.has(latest))) status = 'active';
      else if (includeRecent && ['failed','completed'].includes(latest) &&
          !thread.latestRunStopRequested && !thread.source?.latestRunStopRequested) status = latest;
      else if (includeRecent) status = 'idle';
      else continue;
      const key = JSON.stringify([thread.environmentId, thread.id]);
      if (seen.has(key)) continue;
      seen.add(key);
      if (Object.hasOwn(counts,status)) counts[status]++;
      const projectKey = thread.environmentId + ':' + thread.projectId;
      const project = metadata?.[26].get(projectKey) ?? metadata?.[25].get(projectKey)?.title;
      const environment = metadata?.[24].get(thread.environmentId);
      const row = {
        id: thread.id,
        environmentId: thread.environmentId,
        title: typeof thread.title === 'string' && thread.title ? thread.title : '未命名会话',
        project: typeof project === 'string' && project ? project : '未分组',
        environment: typeof environment === 'string' && environment ? environment : '环境 ' + thread.environmentId,
        status,
      };
      if (includeRecent) {
        const run = thread.latestRun;
        const detail = { ...row, projectId:thread.projectId, run:thread.runtime?.activeRunId || run?.runId || run?.startedAt || null,
          started:Date.parse(run?.startedAt), ended:Date.parse(run?.completedAt ?? run?.endedAt) };
        sessions.set(key, detail);
        if (status !== 'idle') recent.push(detail);
      }
      if (Object.hasOwn(counts,status)) rows.push(row);
    }
    let topology;
    if (includeTopology) {
      const identity = (environmentId, id) => JSON.stringify([environmentId, id]);
      const byId = new Map(threads.filter(item => item.archivedAt === null)
        .map(item => [identity(item.environmentId, item.id), item]));
      const graph = new Map(rows.map(item => [identity(item.environmentId, item.id), { ...item }]));
      for (const [id, row] of graph) {
        const thread = byId.get(id);
        if (!thread) continue;
        row.projectId = thread.projectId;
        const startedAt = Date.parse(thread.latestRun?.startedAt);
        if (Number.isFinite(startedAt)) row.startedAt = startedAt;
        const lineage = thread.lineage;
        if (lineage?.relationshipToParent !== 'subagent' || typeof lineage.parentThreadId !== 'string') continue;
        const parentId = identity(thread.environmentId, lineage.parentThreadId);
        const parent = parentId !== id && byId.get(parentId);
        if (!parent) continue;
        row.parentId = parent.id;
        if (!graph.has(parentId)) {
          const projectKey = parent.environmentId + ':' + parent.projectId;
          graph.set(parentId, {
            id: parent.id, environmentId: parent.environmentId, environment: row.environment,
            projectId: parent.projectId, project: metadata?.[26].get(projectKey) ?? metadata?.[25].get(projectKey)?.title ?? row.project,
            title: parent.title || '未命名会话',
            status: parent.latestRun?.status === 'failed' ? 'failed' : 'linked',
          });
        }
      }
      topology = [...graph.values()];
    }
    const priority = ['approval', 'input', 'active', 'queued'];
    rows.sort((a, b) => a.environment.localeCompare(b.environment) || a.project.localeCompare(b.project) ||
      priority.indexOf(a.status) - priority.indexOf(b.status));
    const environments = metadata?.[24] instanceof Map ? [...metadata[24]]
      .filter(([id, label]) => typeof id === 'string' && id && typeof label === 'string')
      .map(([id, label]) => ({ id, label })) : [];
    return { counts, rows, environments, ...(includeRecent ? { recent, sessions } : {}), ...(includeTopology ? { topology } : {}) };
  }
}
