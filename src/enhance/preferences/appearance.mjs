export function normalizeAppearance(value, themes) {
  const valid = value && (value.version == null || value.version === 1);
  const options = {};
  if (valid) {
    if (value.material === 'solid') options.material = 'solid';
    if (['aurora','stars','grid','matrix','particles','contours','wallpaper'].includes(value.background)) {
      options.background = value.background;
    }
    if (value.backgroundPaused === true) options.backgroundPaused = true;
    if (value.backgroundMask === false) options.backgroundMask = false;
    if (Array.isArray(value.tint) && value.tint.length === 2 &&
        value.tint.every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))) {
      options.tint = value.tint.map(color => color.toLowerCase());
    }
    for (const [key, min, max] of [['transparency',0,20], ['blur',0,24], ['glow',0,24], ['radius',4,24], ['backgroundStrength',0,35]]) {
      if (Number.isFinite(value[key])) options[key] = Math.max(min, Math.min(max, Math.round(value[key])));
    }
    const effects = {};
    for (const key of ['orbit','flow','numbers','spotlight','particles','celebration']) {
      if (typeof value.effects?.[key] === 'boolean') effects[key] = value.effects[key];
    }
    if (Object.keys(effects).length) options.effects = effects;
  }
  return {
    version: 1,
    ...options,
    ...(valid && ['zen','ultra'].includes(value.motion) ? { motion: value.motion } : {}),
    ...(valid && value.sound === true ? { sound: true } : {}),
    theme: valid && typeof value.theme === 'string' && Object.hasOwn(themes, value.theme) ? value.theme : 'aurora',
    mode: valid && ['auto', 'light', 'dark'].includes(value.mode) ? value.mode : 'auto',
  };
}

// Serialized into the renderer. Keep the storage key independent of translation and usage folding.
export function createAppearance(themes, normalize, css, env = window) {
  const key = 't3code-enhance:appearance';
  const style = env.document.createElement('style');
  style.id = 't3code-enhance-appearance';
  env.document.head.append(style);
  const listeners = new Set();
  let current, committed, saved, previewing = false;
  function apply(value) {
    current = normalize(value, themes);
    style.textContent = css(themes[current.theme], current.mode, current);
    for (const listener of listeners) listener();
  }
  function load() {
    let value, raw, parsed = false;
    try {
      raw = env.localStorage.getItem(key);
      if (raw != null) { value = JSON.parse(raw); parsed = true; }
    } catch { /* Missing storage or invalid JSON uses the defaults. */ }
    apply(value);
    committed = current;
    saved = current;
    previewing = false;
    // Write versioned, validated preferences back once so old fields are migrated in place.
    if (parsed && raw !== JSON.stringify(current)) {
      try { env.localStorage.setItem(key, JSON.stringify(current)); } catch { /* Keep the normalized value for this window. */ }
    }
  }
  function onStorage(event) {
    if (event.key === key || event.key === null) load();
  }
  load();
  env.addEventListener('storage', onStorage);
  return {
    themes,
    normalize: value => normalize(value, themes),
    get value() { return current; },
    get saved() { return saved; },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    preview(value) { previewing = true; apply(value); },
    cancel() {
      if (!previewing) return;
      previewing = false;
      apply(committed);
    },
    save(value) {
      previewing = false;
      apply(value);
      committed = current;
      try { env.localStorage.setItem(key, JSON.stringify(current)); }
      catch { return false; }
      saved = current;
      return true;
    },
    dispose() {
      env.removeEventListener('storage', onStorage);
      listeners.clear();
      style.remove();
    },
  };
}
