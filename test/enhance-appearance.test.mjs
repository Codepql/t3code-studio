import test from 'node:test';
import assert from 'node:assert/strict';
import { themes, themeCSS } from '../src/enhance/design/themes.mjs';
import { createAppearance, normalizeAppearance } from '../src/enhance/preferences/appearance.mjs';
import { buildEnhanceExpression } from '../src/enhance/index.mjs';

const defaults = { version: 1, theme: 'aurora', mode: 'auto' };

test('appearance migrates unversioned preferences and rejects unknown fields and versions', () => {
  assert.deepEqual(normalizeAppearance({ theme: 'glacier', mode: 'dark', extra: 1 }, themes),
    { version: 1, theme: 'glacier', mode: 'dark' });
  for (const value of [null, 0, { theme: '__proto__', mode: 'invalid' }, { version: 2, theme: 'obsidian' }]) {
    assert.deepEqual(normalizeAppearance(value, themes), defaults);
  }
});

test('appearance persists, resets independently and cleans up cross-window synchronization', () => {
  const env = new EventTarget();
  const styles = new Set();
  const records = new Map([['t3code-enhance:usage-collapsed','true'], ['t3code-enhance:translate-ui','1']]);
  env.document = {
    createElement: () => ({ remove() { styles.delete(this); } }),
    head: { append: style => styles.add(style) },
  };
  const storage = env.localStorage = {
    getItem: key => records.get(key),
    setItem: (key, value) => records.set(key, value),
  };
  const mount = () => createAppearance(themes, normalizeAppearance, themeCSS, env);
  const first = mount();
  assert.deepEqual(first.value, defaults);
  assert.equal(first.save({ theme: 'glacier', mode: 'dark' }), true);
  first.dispose();
  const second = mount();
  assert.equal(styles.size, 1);
  assert.equal(second.value.theme, 'glacier');
  assert.match([...styles][0].textContent, /color-scheme:dark/);
  const key = 't3code-enhance:appearance';
  const changed = () => env.dispatchEvent(Object.assign(new Event('storage'), { key }));
  let notifications = 0;
  const off = second.subscribe(() => notifications++);
  records.set(key, '{broken');
  changed();
  assert.deepEqual(second.value, defaults);
  off();
  second.save(null);
  assert.equal(notifications, 1);
  assert.equal(records.get('t3code-enhance:usage-collapsed'), 'true');
  assert.equal(records.get('t3code-enhance:translate-ui'), '1');
  second.dispose();
  changed();
  assert.equal(styles.size, 0);
  assert.equal(storage.getItem(key), JSON.stringify(defaults));
  Object.defineProperty(env, 'localStorage', { get() { throw Error('unavailable'); } });
  const temporary = mount();
  assert.equal(temporary.save({ theme: 'porcelain' }), false);
  assert.equal(temporary.value.theme, 'porcelain');
  temporary.dispose();
});

test('appearance migrates legacy preferences in place without touching unrelated keys or corrupt data', () => {
  const key = 't3code-enhance:appearance';
  const records = new Map([
    [key, JSON.stringify({ theme: 'glacier', mode: 'dark', legacy: true })],
    ['t3code-enhance:usage-collapsed', 'true'],
    ['t3code-enhance:translate-ui', '1'],
  ]);
  const env = new EventTarget();
  env.document = { createElement: () => ({ remove() {} }), head: { append() {} } };
  env.localStorage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) };
  const app = createAppearance(themes, normalizeAppearance, themeCSS, env);
  assert.deepEqual(app.value, { version: 1, theme: 'glacier', mode: 'dark' });
  assert.deepEqual(JSON.parse(records.get(key)), app.value);
  assert.equal(records.get('t3code-enhance:usage-collapsed'), 'true');
  assert.equal(records.get('t3code-enhance:translate-ui'), '1');
  app.dispose();
  records.set(key, '{broken');
  const fallback = createAppearance(themes, normalizeAppearance, themeCSS, env);
  assert.deepEqual(fallback.value, defaults);
  assert.equal(records.get(key), '{broken');
  fallback.dispose();
});

test('all themes ship in a syntactically complete injected script with legible foregrounds', () => {
  const script = buildEnhanceExpression(null, {});
  assert.doesNotThrow(() => new Function(script));
  function luminance(hex) {
    return hex.slice(1).match(/../g).reduce((sum, part, i) => {
      const v = parseInt(part, 16) / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);
  }
  for (const theme of Object.values(themes)) {
    assert.ok(script.includes(theme.label));
    for (const i of [0,1]) {
      const bg = luminance(theme.bg[i]);
      for (const key of ['text','muted','accent']) {
        const fg = luminance(theme[key][i]);
        assert.ok((Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05) >= 4.5, theme.label + key);
      }
    }
  }
});
