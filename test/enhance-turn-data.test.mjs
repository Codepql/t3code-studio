import assert from 'node:assert/strict';
import test from 'node:test';
import { indexTurnWork, readReplyUsage, readTurnHistory } from '../src/enhance/turn-data.mjs';

function workFixture() {
  const { row, element } = fixture();
  const scope = { threadId:'thread', runId:'run', providerTurnId:'turn-1' };
  Object.assign(row.message,scope);
  Object.assign(row.projectedItem.item,scope);
  const entry = (overrides = {}) => ({ projectedItem: { item: {
    ...scope, id:'a', type:'file_change', status:'completed', fileName:'private.txt',
    additions:4, deletions:0, ...overrides,
  } } });
  return { row, element, entry };
}

test('counts grouped and expanded work once and exports only same-turn numeric totals', () => {
  const { row, element, entry } = workFixture();
  const groupedEntries = [
    entry(), entry({id:'b', changes:[{path:'private.txt'},{path:'other.txt'}]}),
    entry({id:'c',type:'subagent',subagentId:'agent'}),
    entry({id:'d',type:'subagent',subagentId:'agent'}),
  ];
  const data = [row, {groupedEntries}, {entry:entry()}, ...groupedEntries];
  element.__reactFiber$test.return.return = {memoizedProps:{data}};
  const usage = readReplyUsage(element,undefined,(rows,message) => indexTurnWork(rows).get(message));
  assert.deepEqual(usage.work,{files:2,agents:1,added:8,removed:0});
  assert.equal(indexTurnWork(data).has({...row}),false);
});

test('rejects foreign, inherited, failed, incomplete and unscoped operations', () => {
  const {row,entry} = workFixture();
  const inherited = entry();
  inherited.projectedItem.visibility = 'inherited';
  const foreign = entry();
  foreign.projectedItem.providerTurn = {id:'other'};
  const data = [row, inherited, foreign, entry({runId:'other'}),entry({threadId:'other'}),
    entry({providerTurnId:'other'}),entry({providerTurnId:null}),entry({status:'failed'}),entry({status:'running'})];
  assert.equal(indexTurnWork(data).has(row),false);
});

test('keeps distinct file count but omits line totals when a component is unknown', () => {
  const {row,entry} = workFixture();
  const data = [row,entry(),entry({id:'b',deletions:undefined})];
  assert.deepEqual(indexTurnWork(data).get(row),{files:1});
});

function fixture() {
  const message = { id: 'message-1', role: 'assistant', streaming: false };
  const item = { type: 'assistant_message', messageId: message.id, providerTurnId: 'turn-1' };
  const turn = {
    id: 'turn-1', status: 'completed',
    tokenUsage: { inputTokens: 9000, outputTokens: 1100 },
    turnTokenUsage: { usageScope: 'main_agent', usageStatus: 'complete', inputTokens: 320, outputTokens: 0, cachedInputTokens: 100 },
  };
  const row = { kind: 'message', showAssistantMeta: true, message, projectedItem: { item, providerTurn: turn } };
  const element = { dataset: { messageId: message.id }, '__reactFiber$test': { return: { memoizedProps: { row } } } };
  return { row, turn, element };
}

test('uses the reported turn, rather than the cumulative snapshot, for reply usage', () => {
  const { element } = fixture();
  assert.deepEqual(readReplyUsage(element), { turnId: 'turn-1', input: 320, output: 0, cached: 100, partial: false });
});

test('only attaches to matching final assistant messages and preserves missing fields', () => {
  const { row, turn, element } = fixture();
  turn.turnTokenUsage.usageStatus = 'partial';
  delete turn.turnTokenUsage.inputTokens;
  assert.deepEqual(readReplyUsage(element), { turnId: 'turn-1', input: null, output: 0, cached: 100, partial: true });
  row.message.streaming = true;
  assert.equal(readReplyUsage(element), null);
  row.message.streaming = false;
  row.showAssistantMeta = false;
  assert.equal(readReplyUsage(element), null);
  row.showAssistantMeta = true;
  row.projectedItem.item.providerTurnId = 'different-turn';
  assert.equal(readReplyUsage(element), null);
  row.projectedItem.item.providerTurnId = turn.id;
  delete turn.turnTokenUsage;
  assert.equal(readReplyUsage(element), null);
});

test('history keeps the last 20 reported turns in timeline order, without duplicate or foreign rows', () => {
  const rows = [];
  for (let i = 1; i <= 22; i++) {
    const { row, turn } = fixture();
    row.message.threadId = 'active';
    turn.id = row.projectedItem.item.providerTurnId = 'turn-' + i;
    turn.completedAt = '2026-12-08T00:' + String(i).padStart(2, '0') + ':00Z';
    turn.turnTokenUsage.inputTokens = i;
    rows.push(row);
  }
  rows.push(rows.at(-1));
  const foreign = fixture().row;
  foreign.message.threadId = 'other';
  rows.push(foreign);
  const history = readTurnHistory(rows, 'active');
  assert.equal(history.length, 20);
  assert.equal(history[0].input, 3);
  assert.equal(history.at(-1).input, 22);
  assert.equal(history.at(-1).completedAt, Date.parse('2026-12-08T00:22:00Z'));
  assert.equal(readTurnHistory(rows, 'unknown'), null);
});
