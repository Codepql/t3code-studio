// The 0.1.14 renderer passes the official details-card snapshot to a sibling
// of the composer. Use the committed tree and match both halves of its identity.
export function readSessionUsage(form, readHistory, observeRun, monitorTurn) {
  const marker = Object.keys(form).find(key => key.startsWith('__reactFiber$'));
  const rootOf = fiber => { while (fiber?.return) fiber = fiber.return; return fiber; };
  let fiber = marker && form[marker];
  const root = rootOf(fiber);
  if (root?.stateNode?.current && root.stateNode.current !== root) fiber = fiber.alternate;
  if (!fiber) return null;

  let scope = fiber;
  while (scope && !Object.hasOwn(scope.memoizedProps ?? {}, 'activeThreadId')) scope = scope.return;
  const composer = scope?.memoizedProps;
  if (!composer?.environmentId || !composer.activeThreadId) {
    if (composer?.routeKind === 'draft' && composer.draftId) observeRun?.(composer);
    return null;
  }

  const visited = new Set();
  let remaining = 2500;
  let details, history, timeline, monitorRows;
  const watchWork = observeRun && (composer.phase === 'running' ||
    composer.activeThread?.runtime?.status === 'running' || composer.activeThread?.latestRun?.status === 'running');
  function finish() {
    const runId=composer.activeThread?.runtime?.activeRunId ?? composer.activeThread?.activeRunId ??
      composer.activeThread?.latestRun?.runId ?? composer.activeThread?.latestRunId;
    const meta={provider:details?.providerInstanceId,project:composer.projectName,runId};
    if(monitorTurn && runId && monitorRows){
      for(let i=monitorRows.length-1;i>=0;i--){
        const row=monitorRows[i];
        if(row?.message?.threadId!==composer.activeThreadId || row.message.runId!==runId ||
            row.message.role!=='assistant' || row.projectedItem?.item?.threadId!==composer.activeThreadId ||
            row.projectedItem?.item?.runId!==runId || row.projectedItem?.visibility==='inherited')continue;
        const turn=monitorTurn(row);
        if(turn && !turn.partial && turn.input!=null && turn.output!=null &&
          Number.isSafeInteger(turn.input+turn.output))meta.tokens=turn.input+turn.output;
        break;
      }
    }
    observeRun?.(composer, timeline,meta);
    return details ? { ...snapshot(details), history: history ?? [] } : null;
  }
  function matchesTimeline(node) {
    for (let cursor = node; cursor; cursor = cursor.return) {
      const thread = cursor.memoizedProps?.threadDetailRef;
      if (thread) return thread.threadId === composer.activeThreadId && thread.environmentId === composer.environmentId;
    }
    return false;
  }
  for (let parent = scope.return; parent && parent.return && remaining > 0; parent = parent.return) {
    const pending = [parent.child];
    while (pending.length && remaining > 0) {
      const node = pending.pop();
      if (!node) continue;
      if (node.sibling) pending.push(node.sibling);
      if (visited.has(node) || node === scope) continue;
      visited.add(node);
      remaining--;

      const props = node.memoizedProps;
      const usage = props?.usage;
      if (props?.threadId === composer.activeThreadId && props.environmentId === composer.environmentId &&
          usage && Object.hasOwn(usage, 'contextWindow') && Array.isArray(usage.providers)) {
        details ??= usage;
      }
      if (((readHistory && history == null) || (watchWork && !timeline) || (monitorTurn && !monitorRows)) &&
          Array.isArray(props?.data) && matchesTimeline(node)) {
        if(monitorTurn && !monitorRows && props.data.some(row=>row?.message?.threadId===composer.activeThreadId))monitorRows=props.data;
        if (readHistory && history == null) history = readHistory(props.data, composer.activeThreadId);
        if (watchWork && props.data.slice(-100).some(row => row?.projectedItem?.item?.threadId === composer.activeThreadId)) {
          timeline = props.data;
        }
      }
      if (details && (!readHistory || history != null) && (!watchWork || timeline) && (!monitorTurn || monitorRows)) return finish();
      if (node.child) pending.push(node.child);
    }
  }
  return finish();

  function snapshot(usage) {
    const number = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
    const text = value => typeof value === 'string' && value ? value : null;
    const context = usage.contextWindow ?? {};
    const used = number(context.usedTokens), max = number(context.maxTokens);
    const lastInput = number(context.lastInputTokens), lastCached = number(context.lastCachedInputTokens);
    const input = number(context.inputTokens), cached = number(context.cachedInputTokens);
    const ratio = (part, total) => part !== null && total > 0 && part <= total ? part / total : null;
    const latestRate = ratio(lastCached, lastInput);
    const model = text(usage.model) ?? text(usage.model?.modelId) ?? text(usage.model?.id);
    const provider = usage.providers.find(item => item.instanceId === usage.providerInstanceId);
    const limits = provider?.usageLimits;
    const quota = [];
    if (Array.isArray(limits?.windows) && !limits.needsUsageAccess && !limits.zeroSpendCap) {
      for (const window of limits.windows) {
        if (window.modelIds?.length && !window.modelIds.includes(model)) continue;
        if (window.providerIds?.length && !window.providerIds.includes(provider.driver)) continue;
        const usedPercent = number(window.usedPercent);
        if (usedPercent === null || usedPercent > 100 || !text(window.label)) continue;
        quota.push({
          label: window.label,
          kind: window.kind,
          ...(number(window.windowDurationMins) > 0 ? { durationMinutes: window.windowDurationMins } : {}),
          remaining: (100 - usedPercent) / 100,
          resetsAt: text(window.resetsAt),
        });
      }
    }
    return {
      threadKey: JSON.stringify([composer.environmentId, composer.activeThreadId]),
      model,
      used, max,
      contextRate: used !== null && max > 0 ? Math.min(1, used / max) : null,
      total: number(context.totalProcessedTokens),
      input: lastInput, output: number(context.lastOutputTokens), cached: lastCached,
      cacheRate: latestRate ?? ratio(cached, input),
      cachePeriod: latestRate === null ? '累计' : '最近一轮',
      quota,
      quotaCheckedAt: text(limits?.checkedAt),
    };
  }
}
