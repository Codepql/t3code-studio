import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionInbox } from '../src/enhance/session-inbox.mjs';
import { createCapyMessages } from '../src/enhance/design/capy-messages.mjs';
import { releaseStatus } from '../src/enhance/release-status.mjs';
import { readAgentActivity } from '../src/enhance/agent-data.mjs';

// Synthetic snapshots only, no host installation, external calls or persisted settings.
const session = (status, seconds = 30, run = 'r') => ({
  title:'private title', status, run, started:1000, ended:1000 + seconds*1000,
});
const snapshot = (...rows) => ({
  environments:[{id:'local'},{id:'remote'}],
  sessions:new Map(rows.map((row,i) => [JSON.stringify([i ? 'remote' : 'local',String(i%2)]),row])),
});

test('one sample records all concurrent changes but produces a single notification', () => {
  const inbox = createSessionInbox();
  const pet = createCapyMessages();
  const live = session('active');
  inbox.collect(snapshot(live,live,live),null,15,40000);
  const changed = snapshot(session('completed'),session('failed'),session('input'));
  const alerts = inbox.collect(changed,null,15,41000);
  assert.deepEqual(inbox.records.map(row => row.status),['input','failed','completed']);
  assert.equal(JSON.stringify(inbox.records).includes('private title'),false);
  assert.equal(pet.sample(null,0,null,{alerts},false,41000).target,'inbox');
  assert.deepEqual(inbox.collect(changed,null,15,42000),[]);
  inbox.clear();
  assert.deepEqual(inbox.collect(changed,null,15,43000),[]);
});

test('muting suppresses delivery but preserves the record and never replays it', () => {
  const pet = createCapyMessages(), inbox = createSessionInbox();
  pet.restore({quiet:true});
  const live = session('active');
  inbox.collect(snapshot(live,live,live));
  const state = snapshot(session('completed',14),session('completed',15),session('completed',NaN));
  const alerts = inbox.collect(state);
  assert.equal(inbox.records.length,1);
  assert.equal(pet.sample(null,0,null,{alerts}),null);
  pet.restore({quiet:false});
  assert.equal(pet.sample(null,0,null,{alerts:inbox.collect(state)}),null);
});

test('baseline, disconnection, re-entering approval and the bounded inbox', () => {
  const inbox = createSessionInbox();
  const waiting = snapshot(session('approval'));
  const active = snapshot(session('active'));
  assert.deepEqual(inbox.collect(waiting),[]);
  inbox.collect(null);
  assert.deepEqual(inbox.collect(snapshot(session('failed'))),[]);
  inbox.reset();
  for (let i=0;i<51;i++) {
    inbox.collect(active);
    const current = {key:'["local","0"]',phase:'approval',runId:'r'};
    assert.equal(inbox.collect(waiting,current).length,1);
    assert.equal(inbox.collect(waiting).length,0);
  }
  assert.equal(inbox.records.length,50);
  assert.equal(inbox.records.at(-1).id,2);
});

test('a changed cache length requires an unambiguous nonempty valid thread list', () => {
  const cache = Array(310);
  cache[28] = [];
  const sidebar = {__reactFiber$example:{updateQueue:{memoCache:{data:[cache]}}}};
  cache[29] = [];
  assert.equal(readAgentActivity(sidebar),null);
  cache[29] = [{id:'a',environmentId:'local',hasPendingApprovals:false,hasPendingUserInput:false,
    archivedAt:null,runtime:{status:'running'},latestRun:null}];
  assert.equal(readAgentActivity(sidebar).counts.active,1);
  cache[29][0].runtime = {};
  assert.equal(readAgentActivity(sidebar),null);
});

test('only public stable releases with the expected CLI are offered', () => {
  const name = 't3code-studio';
  const meta = {name,version:'0.2.4',bin:{[name]:'bin/t3code-studio.mjs'},dist:{integrity:'sha512-sample'}};
  assert.equal(releaseStatus(meta,'0.2.3'),'newer');
  assert.equal(releaseStatus(meta,'0.2.4'),'current');
  assert.equal(releaseStatus(meta,'0.2.5'),'ahead');
  for (const change of [{version:'0.0.0-stage'},{version:'0.3.0-rc.1'},{name:'other'},{bin:{}},{dist:{}}]) {
    assert.equal(releaseStatus({...meta,...change},'0.2.3'),'unavailable');
  }
});
