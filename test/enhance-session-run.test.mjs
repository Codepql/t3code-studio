import assert from 'node:assert/strict';
import test from 'node:test';
import { createRunTracker } from '../src/enhance/session-run.mjs';
import { readSessionUsage } from '../src/enhance/session-data.mjs';

function props(status = 'running', runId = 'one', id = 'chat') {
  return {
    activeThreadId: id, environmentId: 'local', activeThreadRuns: [{ status, runId, startedAt: '2026-12-16T00:00:00Z' }],
    activeThread: { id, environmentId: 'local', latestRun: { status, runId, startedAt: '2026-12-16T00:00:00Z' } },
  };
}
const item = (type, extra) => ({ projectedItem: { item: {
  type, threadId: 'chat', runId: 'one', status: 'running', streaming: true, ...extra,
} } });

test('only matching committed run items identify specific work or collaboration', () => {
  const read = createRunTracker();
  assert.equal(read(props(), [item('reasoning')]).phase, 'thinking');
  assert.equal(read(props(), [item('assistant_message')]).phase, 'output');
  assert.equal(read(props(), [item('command_execution')]).phase, 'command');
  assert.equal(read(props(), [item('reasoning', { streaming: false }), item('command_execution', { runId: 'other' }),
    item('assistant_message', { threadId: 'other' }), item('reasoning', { status: 'completed' })]).phase, 'active');
  const child = id => item('subagent', { subagentId: id });
  assert.equal(read(props(), [child('a'), child('a')]).phase, 'active');
  assert.equal(read(props(), [child('a'), child('b')]).label, '2 个子智能体');
});

test('pending actions take priority and unrelated environments never signal the composer', () => {
  const read = createRunTracker();
  const composer = props();
  const activity = { rows: [{ environmentId: 'remote', id: 'chat', status: 'approval' }] };
  assert.equal(read(composer, [], activity).phase, 'active');
  composer.pendingUserInputs = [{}];
  assert.equal(read(composer, [], activity).phase, 'input');
  activity.rows[0].environmentId = 'local';
  assert.equal(read(composer, [], activity).phase, 'approval');
  composer.activeThread.id = 'other';
  assert.equal(read(composer, [], activity).phase, 'idle');
  assert.equal(read(null, [], activity).phase, 'idle');
});

test('completion requires a witnessed matching run, expires and cannot replay', () => {
  const read = createRunTracker();
  assert.equal(read(props('completed')).phase, 'idle');
  read(props('running', 'two'));
  assert.equal(read(props('completed', 'two'), [], null, 100).phase, 'completed');
  assert.equal(read(props('completed', 'two'), [], null, 3000).phase, 'idle');
  read(props('running', 'two'));
  assert.equal(read(props('completed', 'two')).phase, 'idle');
  read(props('running', 'three'));
  assert.equal(read(props('completed', 'three', 'other')).phase, 'idle');
  read(props('running', 'four'));
  read(null);
  assert.equal(read(props('completed', 'four')).phase, 'idle');
  read(props('running', 'five'));
  assert.equal(read(props('completed', 'six')).phase, 'idle');
});

test('stop, interrupted, cancelled, failure and missing data do not celebrate', () => {
  for (const status of ['interrupted','cancelled','rolled_back','failed','completed']) {
    const read = createRunTracker();
    read(props());
    const end = props(status);
    if (status === 'completed') end.activeThread.latestRunStopRequested = true;
    assert.equal(read(end).phase, status === 'failed' ? 'failed' : 'stopped');
    assert.notEqual(read(props('completed')).phase, 'completed');
  }
  const read = createRunTracker();
  read(props('running', null));
  assert.equal(read(props('completed', null)).phase, 'idle');
  assert.equal(read(props('queued')).phase, 'queued');
});

test('active run ID wins over a previous success and elapsed time uses the actual start', () => {
  const composer = props('completed');
  composer.activeThread.runtime = { activeRunId:'new', status:'running' };
  composer.activeThreadRuns = [{runId:'new',status:'running',startedAt:'2026-12-16T00:00:00Z'}];
  const sample = createRunTracker()(composer, [], null, Date.parse('2026-12-16T00:00:12Z'));
  assert.equal(sample.runId,'new');
  assert.equal(sample.phase,'active');
  assert.equal(sample.elapsed,12);
});

test('0.1.16 idle projection cannot celebrate without a matching completed run record', () => {
  const read = createRunTracker();
  read(props());
  const shell = props('completed');
  shell.activeThreadRuns = [];
  assert.equal(read(shell).phase, 'idle');
  const interrupted = props('completed','two');
  read(props('running','two'));
  interrupted.activeThreadRuns = [{ runId: 'two', status: 'interrupted' }];
  assert.equal(read(interrupted).phase,'stopped');
  const background = props('running','three');
  background.activeThread.runningSubagentCount = 4;
  assert.equal(read(background).label,'4 个子智能体');
  background.activeThread.pendingSubagentRequest = 'approval';
  assert.equal(read(background).phase,'approval');
});

test('composer state works without usage and timeline lookup rejects a different environment', () => {
  const parent = {return:{}};
  const composer = {memoizedProps:props(),return:parent};
  parent.child = composer;
  const ref = {threadId:'chat',environmentId:'remote'};
  composer.sibling = {return:parent,memoizedProps:{threadDetailRef:ref,data:[item('reasoning')]}};
  const form = {__reactFiber$test:{return:composer}};
  const read = createRunTracker();
  let phase;
  const observe = (props, rows) => { phase = read(props,rows).phase; };
  assert.equal(readSessionUsage(form,null,observe),null);
  assert.equal(phase,'active');
  ref.environmentId='local';
  readSessionUsage(form,null,observe);
  assert.equal(phase,'thinking');
});
