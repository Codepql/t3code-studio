import { studioText } from './overlay.mjs';
// Consume only the committed composer's matching thread and its scoped timeline.
// Do not retain a React node, timeline content, or global agent count between samples.
export function createRunTracker() {
  const live = new Set(['preparing', 'starting', 'connecting', 'running', 'waiting']);
  const labels = {
    idle: '', active: studioText('运行中', 'Running'), thinking: studioText('思考中', 'Thinking'), output: studioText('生成中', 'Generating'), command: studioText('执行命令', 'Executing'),
    agents: studioText('协作中', 'Agents'), approval: studioText('等待审批', 'Approval'), input: studioText('等待输入', 'Input needed'), queued: studioText('排队中', 'Queued'),
    completed: studioText('已完成', 'Completed'), failed: studioText('运行失败', 'Failed'), stopped: studioText('已停止', 'Stopped'),
  };
  let previous;
  const settled = new Set();

  function currentWork(rows, threadId, runId) {
    const agents = new Set();
    let stage;
    // Inspect only recent entries. Older or unidentifiable work stays generic.
    for (let i = rows.length - 1; i >= Math.max(0, rows.length - 100); i--) {
      const item = rows[i]?.projectedItem?.item;
      if (!item || item.runId !== runId || item.threadId !== threadId) continue;
      if (item.status !== 'running') continue;
      if (item.type === 'subagent' && item.subagentId) agents.add(item.subagentId);
      if (item.type === 'reasoning' && item.streaming) stage ??= 'thinking';
      if (item.type === 'assistant_message' && item.streaming) stage ??= 'output';
      if (item.type === 'command_execution') stage ??= 'command';
    }
    return { stage: agents.size > 1 ? 'agents' : stage ?? 'active', count: agents.size };
  }

  return function sample(composer, timeline, activity, now = Date.now()) {
    const thread = composer?.activeThread;
    const id = composer?.activeThreadId, env = composer?.environmentId;
    if (!id || !env || (thread && (thread.id !== id || thread.environmentId !== env))) {
      previous = undefined;
      return { key: null, phase: 'idle', label: '' };
    }
    const key = JSON.stringify([env, id]);
    const row = activity?.rows?.find(item => item.id === id && item.environmentId === env);
    const activeId = thread?.runtime?.activeRunId ?? thread?.activeRunId;
    const runs = Array.isArray(composer.activeThreadRuns) ? composer.activeThreadRuns : [];
    const latest = thread?.latestRun;
    const wanted = activeId ?? latest?.runId ?? thread?.latestRunId;
    // Some host builds project idle as latestRun.completed. Only an actual run
    // record can confirm success, and interruption always overrides that projection.
    const record = wanted ? runs.find(r => r?.runId === wanted) : null;
    const run = record ?? (latest?.runId === wanted ? latest : null);
    const runId = typeof wanted === 'string' && wanted ? wanted : null;
    const token = runId ? JSON.stringify([key, runId]) : null;
    const same = token && previous?.token === token;
    const status = run?.status;
    const stopped = thread?.latestRunStopRequested || thread?.source?.latestRunStopRequested ||
      [status, latest?.runId === wanted ? latest?.status : null].some(value =>
        ['interrupted','cancelled','rolled_back','stopped'].includes(value));
    const children = Number.isSafeInteger(thread?.runningSubagentCount) ? thread.runningSubagentCount : 0;
    const busy = live.has(composer.phase) || live.has(thread?.runtime?.status) || row?.status === 'active';
    const running = live.has(status) || (activeId && !status && busy);
    const pendingApproval = composer.activePendingApproval || composer.pendingApprovals?.length ||
      thread?.hasPendingApprovals || thread?.pendingSubagentRequest === 'approval' || row?.status === 'approval';
    const pendingInput = composer.pendingUserInputs?.length || thread?.hasPendingUserInput ||
      thread?.pendingSubagentRequest === 'user_input' || row?.status === 'input';
    let phase = 'idle', count = 0, until = 0;
    let armed = Boolean(token && running && !stopped && !settled.has(token));
    if (pendingApproval) phase = 'approval';
    else if (pendingInput) phase = 'input';
    else if (children > 1 && !stopped && status !== 'failed') {
      phase = 'agents';
      count = children;
    } else if (stopped || record?.status === 'completed' || status === 'failed') {
      if (same && previous.armed && !settled.has(token)) {
        phase = stopped ? 'stopped' : status;
        until = now + (phase === 'failed' ? 8000 : 2700);
      } else if (same && previous.until > now && previous.phase === (stopped ? 'stopped' : status)) {
        ({ phase, until } = previous);
      } else if (busy && !stopped) phase = 'active';
      if (token) {
        settled.add(token);
        if (settled.size > 128) settled.delete(settled.values().next().value);
      }
      armed = false;
    } else if (running || busy) {
      phase = 'active';
      if (running && runId && Array.isArray(timeline)) {
        const work = currentWork(timeline, id, runId);
        phase = work.stage;
        count = work.count;
      }
    } else if (row?.status === 'queued' || status === 'queued') phase = 'queued';
    previous = { token, phase, until, armed };
    const started = Date.parse(run?.startedAt ?? thread?.runtime?.activityStartedAt);
    const elapsed = running && Number.isFinite(started) && now >= started ? Math.floor((now - started) / 1000) : null;
    return { key, runId, phase, label: phase === 'agents' ? count + studioText(' 个子智能体', ' agents') : labels[phase], elapsed };
  };
}
