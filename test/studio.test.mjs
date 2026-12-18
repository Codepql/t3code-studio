import test from 'node:test';
import assert from 'node:assert/strict';
import { studioLanguage, mountOverlay } from '../src/enhance/overlay.mjs';
import { usageWarning, usageMarkdown } from '../src/enhance/dashboard-insights.mjs';
import { studioBackup } from '../src/enhance/preferences/backup.mjs';
import { createCapyMessages } from '../src/enhance/design/capy-messages.mjs';
import { runInNewContext } from 'node:vm';

test('Studio follows lang, respects overrides and isolates repeated failures', () => {
  assert.equal(studioLanguage('auto','en-US'),'en');
  assert.equal(studioLanguage('zh-CN','en'),'zh-CN');
  let attempts=0, control, cleanup=0;
  const window={};
  const env={
    location:{protocol:'t3code:',host:'app'},window,
    document:{body:{append(node){control=node;}},documentElement:{lang:'en'},createElement:()=>({style:{},remove(){}})},
    MutationObserver:class {observe(){} disconnect(){}},
  };
  const mount=runInNewContext('('+mountOverlay+')',env);
  mount((_,locale)=>{
    for(let n=0;n<5;n++)locale.guard('bad',()=>{attempts++;throw Error();});
    return ()=>cleanup++;
  },null,studioLanguage);
  assert.equal(attempts,3);
  control.onclick();
  assert.equal(cleanup,1);
});

test('only known counts and model families appear in Markdown',()=>{
  const report=usageMarkdown({models:[{model:'private/secret',totalTokens:42}],sessions:null,
    title:'private-title',totalTokens:42,cacheSavingsUsd:0},['2026-12-18','private']);
  assert.doesNotMatch(report,/private|secret|undefined/);
  assert.match(report,/2026-12-18/);
  assert.match(report,/42 tokens/);
  assert.match(report,/—/);
});

test('warnings require a threshold or enough recent turns',()=>{
  assert.equal(usageWarning({history:[]}), '');
  assert.match(usageWarning({contextRate:.8}),/80%/);
  const turn={input:100,output:20,cached:5};
  assert.match(usageWarning({history:[turn,turn,turn]}),/缓存/);
  assert.match(usageWarning({history:[turn,turn,turn,{...turn,input:500}]}),/Token/);
});

test('short completions are silent and alerts keep only a local target',()=>{
  const pet=createCapyMessages();
  const sample=(event,duration)=>pet.sample({key:'a',phase:'idle'},0,null,{alert:{key:'b',event,duration}});
  assert.equal(sample('done',12),null);
  assert.equal(sample('wait').target,'b');
  assert.equal(sample('done',15).sound,false);
  pet.restore({quiet:true});
  assert.equal(sample('fail'),null);
});

test('preference restore and scoped reset never touch host storage',()=>{
  const records=new Map([['private','secret'],['t3code-enhance:language','en'],['t3code-enhance:capy-v1','{}']]);
  const api=studioBackup({getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)});
  const backup=api.snapshot();
  assert.doesNotMatch(JSON.stringify(backup),/secret/);
  api.restore({...backup,values:{}},'pet');
  assert.equal(records.get('t3code-enhance:language'),'en');
  assert.equal(records.has('t3code-enhance:capy-v1'),false);
  api.restore(backup);
  assert.equal(records.get('t3code-enhance:capy-v1'),'{}');
  assert.throws(()=>api.restore({...backup,values:{private:'x'}}));
  assert.equal(records.get('private'),'secret');
});
