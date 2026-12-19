// Serialized into the dashboard. Keep titles and host objects out of the history.
export function createSessionInbox() {
  const kinds = { approval:'wait', input:'wait', failed:'fail', completed:'done' };
  const priority = { wait:0, fail:1, done:2 };
  let previous, scope, sampledAt, serial = 0;
  const records = [];
  function reset() { previous = scope = sampledAt = undefined; }
  function collect(activity, current, minSeconds = 15, now = Date.now()) {
    if (!activity?.sessions) { reset(); return []; }
    const environments = JSON.stringify(activity.environments.map(item => item.id).sort());
    const prior = scope === environments && now >= sampledAt && now - sampledAt < 9000 ? previous : null;
    const next = new Map(), batch = [];
    for (const [key, row] of activity.sessions) {
      let { status, run, started, ended } = row;
      // The current composer may report a transition before the sidebar does.
      if (current?.key === key && (!run || !current.runId || current.runId === run)) {
        if (['approval','input'].includes(current.phase) ||
            (['completed','failed','stopped'].includes(current.phase) && !['approval','input'].includes(status))) {
          status = current.phase;
          run ||= current.runId;
          if (Number.isFinite(current.started) && current.ended >= current.started) {
            started = current.started;
            ended = current.ended;
          }
        }
      }
      const before = prior?.get(key);
      const sameRun = before && (!before.run || !run || before.run === run);
      const unchanged = sameRun && before.status === status;
      const entry = { status, run, since:unchanged ? before.since : now, terminal:sameRun ? before.terminal : null };
      next.set(key, entry);
      const event = kinds[status];
      // A terminal state already present at startup or after reconnect is history.
      if (!before && ['completed','failed'].includes(status)) entry.terminal = status;
      if (status === 'stopped') entry.terminal = 'stopped';
      if (!prior || unchanged || !event) continue;
      if (event !== 'wait') {
        if (!before || (run && entry.terminal)) continue;
        entry.terminal = status;
      }
      const duration = Number.isFinite(started) && ended >= started ? (ended - started) / 1000 : null;
      if (event === 'done' && (duration === null || duration < minSeconds)) continue;
      const actual = event !== 'wait' && Number.isFinite(ended) && ended <= now;
      batch.push({ key, status, event, duration, time:actual ? ended : now, observed:!actual });
    }
    previous = next;
    scope = environments;
    sampledAt = now;
    batch.sort((a,b) => priority[a.event] - priority[b.event] || a.key.localeCompare(b.key));
    const fresh = batch.map(item => {
      item.id = ++serial;
      const { id, key, status, time, observed } = item;
      return { id, key, status, time, observed, read:false };
    });
    if (fresh.length) records.splice(0, records.length, ...fresh.concat(records).slice(0,50));
    return batch;
  }
  return { collect, records, reset, since:key => previous?.get(key)?.since,
    clear() { records.length = 0; } };
}
