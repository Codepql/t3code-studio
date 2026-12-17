export function normalizeAppearance(value, themes) {
  const valid = value && (value.version == null || value.version === 1);
  const options = {};
  if (valid) {
    const space = value.workspace;
    const templates = ['orbit','sakura','galaxy','wealth','forest','cyberpunk','black-gold','inspiration','capybara','custom'];
    function normalizeSpace(space) {
      if (space?.version !== 1 || !templates.includes(space.template)) return null;
      const bounded = (v,min,max,fallback) => Number.isFinite(v) ? Math.min(max,Math.max(min,Math.round(v))) : fallback;
      const layer = (v={}) => ({
        left:bounded(v?.left,0,45,0), right:bounded(v?.right,0,45,0),
        top:bounded(v?.top,0,45,0), bottom:bounded(v?.bottom,0,45,0),
        x:bounded(v?.x,-100,100,0), y:bounded(v?.y,-100,100,0), zoom:bounded(v?.zoom,50,300,100),
        opacity:bounded(v?.opacity,0,100,100), blur:bounded(v?.blur,0,24,0), flip:v?.flip===true,
      });
      const color = v => typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v) ? v : '';
      const image = v => typeof v === 'string' && v.length <= 180000 &&
        /^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(v) ? v : '';
      const text = (v, limit) => typeof v === 'string' ? v.trim().slice(0, limit) : '';
      return {
        version: 1, template: space.template, enabled: space.enabled === true,
        color: typeof space.color === 'string' && /^#[a-f0-9]{6}$/i.test(space.color) ? space.color : '',
        bgView:layer(space.bgView),heroView:layer(space.heroView),
        layout:['left','right','center','wide'].includes(space.layout)?space.layout:'left',
        effect:['petal','glint','comet','bounce','shine','none'].includes(space.effect)?space.effect:'auto',
        speed:bounded(space.speed,25,200,100),strength:bounded(space.strength,0,100,100),
        nickname:text(space.nickname,20),signature:text(space.signature,36),placeholder:text(space.placeholder,60),
        primary:color(space.primary),accent:color(space.accent),ink:color(space.ink),
        bg: image(space.bg), hero: image(space.hero),
        keepBackground: space.keepBackground === true,
        motion: space.motion !== false,
        layers: { stars: space.layers?.stars !== false, planet: space.layers?.planet !== false },
        title: text(space.title, 48), subtitle: text(space.subtitle, 96),
        ...(Array.isArray(space.shortcuts) ? { shortcuts:space.shortcuts.slice(0,6).map((c,i)=>({
          title:text(c?.title,32)||'快捷操作 '+(i+1), subtitle:text(c?.subtitle,64),
          prompt:text(c?.prompt,2000), hidden:c?.hidden===true, icon:bounded(c?.icon,0,5,0),
        })) } : {}),
        cards: Array.isArray(space.cards) ? space.cards.slice(0, 4).map(v => text(v, 20)) : [],
      };
    }
    const normalized = normalizeSpace(space);
    if (normalized) {
      options.workspace = normalized;
      if (normalized.template !== 'custom' && space.custom?.template === 'custom') {
        normalized.custom = normalizeSpace(space.custom);
      }
      normalized.copies = Array.isArray(space.copies) ? space.copies.slice(0,8).flatMap(item => {
        const config = normalizeSpace(item?.config);
        return config && typeof item.name === 'string' ? [{ name:item.name.slice(0,32), config }] : [];
      }) : [];
    }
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
