import test from 'node:test';
import assert from 'node:assert/strict';
import { themes } from '../src/enhance/design/themes.mjs';
import { normalizeAppearance } from '../src/enhance/preferences/appearance.mjs';
import { createThemeLibrary } from '../src/enhance/preferences/theme-library.mjs';

const appearance = { themes, normalize: value => normalizeAppearance(value, themes) };
const storageKey = 't3code-enhance:theme-library';

function makeEnv(initial = new Map()) {
  const env = new EventTarget();
  env.records = initial;
  env.document = { body: { append() {}, removeChild() {} }, createElement: () => ({ click() {}, remove() {} }) };
  env.localStorage = {
    getItem: key => initial.get(key) ?? null,
    setItem: (key, value) => initial.set(key, value),
  };
  return env;
}

test('theme library rejects unsupported files and keeps only portable appearance fields', async () => {
  const env = makeEnv();
  const library = createThemeLibrary(appearance, env);
  await assert.rejects(library.parseFile({ size: 1, text: async () => '{}' }), /96 KB/);
  await assert.rejects(library.parseFile({ size: 20, text: async () => JSON.stringify({
    version: 1, name: 'x', appearance: { background: 'wallpaper' },
  }) }), /不支持/);
  await assert.rejects(library.parseFile({ size: 20, text: async () => JSON.stringify({
    version: 1, name: 'x', appearance: { css: 'body{display:none}' },
  }) }), /不支持/);
  await assert.rejects(library.parseFile({ size: 20, text: async () => JSON.stringify({
    version: 2, name: 'x', appearance: {},
  }) }), /无效的主题文件/);

  const portable = library.portable('夜间冰川', {
    version: 1, theme: 'glacier', mode: 'dark', background: 'wallpaper',
    blur: 8, effects: { orbit: false }, sound: true,
  });
  assert.equal(portable.name, '夜间冰川');
  assert.equal(portable.appearance.background, undefined);
  assert.equal(portable.appearance.theme, 'glacier');
  assert.equal(portable.appearance.effects.orbit, false);
  library.save(portable);
  assert.deepEqual(library.saved, [portable]);
  library.remove(portable.name);
  assert.deepEqual(library.saved, []);
});

test('theme library drops bad saved entries, rewrites the sanitized list and reports storage failure', () => {
  const stored = JSON.stringify([
    { version: 1, name: '保留', appearance: { theme: 'sakura' } },
    { version: 1, name: '坏条目', appearance: { background: 'wallpaper' } },
  ]);
  const env = makeEnv(new Map([[storageKey, stored]]));
  const library = createThemeLibrary(appearance, env);
  assert.equal(library.saved.length, 1);
  assert.equal(library.saved[0].name, '保留');
  assert.deepEqual(JSON.parse(env.records.get(storageKey)), library.saved);

  env.localStorage.setItem = () => { throw Error('QuotaExceededError'); };
  assert.throws(() => library.save({ version: 1, name: '新主题', appearance: {} }), /本地主题库不可用/);
  assert.throws(() => library.remove('保留'), /本地主题库不可用/);
});

test('explicit workspace sharing strips personal fields and absolute paths', async () => {
  const lib=createThemeLibrary(appearance,makeEnv());
  const value=appearance.normalize({workspace:{
    version:1,template:'galaxy',nickname:'private',title:'My sky',
    shortcuts:[{title:'Notes',prompt:'open /Users/private/note'}],
  }});
  const portable=lib.portable('Sky',value,true);
  const text=JSON.stringify(portable);
  assert.doesNotMatch(text,/private/);
  const entry=await lib.parseFile({size:text.length,text:async()=>text});
  assert.equal(entry.appearance.workspace.title,'My sky');
  assert.equal(entry.appearance.workspace.shortcuts[0].prompt,'');
});
