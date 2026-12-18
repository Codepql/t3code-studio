// Only known appearance values are portable. Wallpaper files live in a separate local store.
export function createThemeLibrary(appearance, env = window) {
  const storageKey = 't3code-enhance:theme-library';
  const ranges = { transparency:[0,20], blur:[0,24], glow:[0,24], radius:[4,24], backgroundStrength:[0,35] };
  const enums = {
    theme: Object.keys(appearance.themes), mode: ['auto','light','dark'], motion: ['zen','pro','ultra'],
    material: ['glass','solid'], background: ['aurora','stars','grid','matrix','particles','contours'],
  };
  const flags = new Set(['sound','backgroundPaused','backgroundMask']);
  const effects = new Set(['orbit','flow','numbers','spotlight','particles','celebration']);
  const plain = value => value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
  const color = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  function parse(entry) {
    if (!plain(entry) || Object.keys(entry).some(key => !['version','name','appearance'].includes(key)) ||
        entry.version !== 1 || typeof entry.name !== 'string' || !entry.name.trim() || entry.name.length > 48 ||
        /[\u0000-\u001f\u007f]/.test(entry.name) || !plain(entry.appearance)) throw Error('无效的主题文件');
    const options = entry.appearance;
    if (options.workspace) {
      const space=options.workspace;
      const allowed=['version','template','enabled','color','layout','effect','speed','strength','primary','accent','ink',
        'keepBackground','motion','layers','title','subtitle','placeholder','shortcuts','cards'];
      if(!plain(space)||Object.keys(space).some(key=>!allowed.includes(key))||
          !appearance.normalize(options).workspace || (space.shortcuts && (!Array.isArray(space.shortcuts)||space.shortcuts.length>6||
          space.shortcuts.some(card=>!plain(card)||typeof card.prompt!=='string'||card.prompt.length>2000))))
        throw Error('无效的工作空间配置');
    }
    for (const [key, value] of Object.entries(options)) {
      if (key === 'workspace' && options.workspace) continue;
      if (key === 'version' && value === 1) continue;
      if (Object.hasOwn(enums,key) && enums[key].includes(value)) continue;
      if (Object.hasOwn(ranges,key) && Number.isInteger(value) && value >= ranges[key][0] && value <= ranges[key][1]) continue;
      if (flags.has(key) && typeof value === 'boolean') continue;
      if (key === 'tint' && Array.isArray(value) && value.length === 2 && value.every(color)) continue;
      if (key === 'effects' && plain(value) &&
          Object.entries(value).every(([name, state]) => effects.has(name) && typeof state === 'boolean')) continue;
      throw Error('主题文件含有不支持的外观字段');
    }
    const result=appearance.normalize(options);
    if(result.workspace){
      const {bg,hero,custom,copies,nickname,signature,bgView,heroView,...safe}=result.workspace;
      result.workspace=safe;
    }
    return { version: 1, name: entry.name.trim(), appearance: result };
  }
  function portable(name, value, shareWorkspace=false) {
    // Local workspace copy and prompts do not belong in legacy portable themes.
    const { background, workspace, ...rest } = value;
    if(shareWorkspace && workspace){
      const {bg,hero,custom,copies,nickname,signature,bgView,heroView,...safe}=workspace;
      const privatePath=/(?:[a-z]:[\\/]|file:|\\\\|(?:^|\s)\/|~\/)/i;
      rest.workspace=JSON.parse(JSON.stringify(safe,(_,v)=>typeof v==='string'&&privatePath.test(v)?'':v));
      if(privatePath.test(name))name='Studio';
    }
    if (background && background !== 'wallpaper') rest.background = background;
    return parse({ version:1, name, appearance:rest });
  }
  let saved = [];
  try {
    const raw = env.localStorage.getItem(storageKey);
    const list = JSON.parse(raw || '[]');
    if (Array.isArray(list)) for (const entry of list.slice(0,16)) {
      try { saved.push(parse(entry)); } catch { /* Skip only the unusable entry. */ }
    }
    if (raw != null && JSON.stringify(list) !== JSON.stringify(saved)) {
      try { env.localStorage.setItem(storageKey, JSON.stringify(saved)); } catch { /* Clean the list next time storage is writable. */ }
    }
  } catch { /* The library may be unavailable in this renderer. */ }
  function store(entries) {
    try { env.localStorage.setItem(storageKey, JSON.stringify(entries)); }
    catch { throw Error('本地主题库不可用或存储空间不足'); }
    saved = entries;
  }
  return {
    parseFile: async file => {
      if (!file || file.size < 2 || file.size > 98304) throw Error('请选择 96 KB 以内的主题 JSON');
      return parse(JSON.parse(await file.text()));
    },
    portable,
    get saved() { return saved; },
    save(entry) {
      const valid = parse(entry);
      store([valid, ...saved.filter(item => item.name !== valid.name)].slice(0,16));
    },
    remove(name) { store(saved.filter(item => item.name !== name)); },
    async export(entry) {
      const text = JSON.stringify(parse(entry), null, 2);
      if (typeof env.showSaveFilePicker === 'function') {
        const file = await env.showSaveFilePicker({ suggestedName:'t3code-theme.json',
          types:[{ description:'T3 Code 主题', accept:{'application/json':['.json']} }] });
        const stream = await file.createWritable();
        try { await stream.write(text); await stream.close(); }
        catch (error) { await stream.abort().catch(() => {}); throw error; }
        return;
      }
      const link = env.document.createElement('a');
      const url = URL.createObjectURL(new Blob([text], { type:'application/json' }));
      link.href = url;
      link.download = 't3code-theme.json';
      env.document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    },
  };
}
