export function createAmbientBackground() {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;inset:0;z-index:3;pointer-events:none;contain:strict';
  host.hidden = true;
  const root = host.attachShadow({ mode:'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host([hidden]) { display:none; }
    .layer { position:absolute; inset:0; overflow:hidden; opacity:var(--strength,.16); }
    :host(:not([data-unmasked])) .layer { mask-image:radial-gradient(ellipse,transparent 0 32%,#000 92%); }
    .motion, img { position:absolute; inset:0; width:100%; height:100%; }
    img { object-fit:cover; }
    .rain { display:none; }
    [data-mode="aurora"] .motion { inset:-15%; width:130%; height:130%;
      background:radial-gradient(ellipse at 24% 24%, #9a59ff 0,transparent 48%),
        radial-gradient(ellipse at 76% 57%, #08cbcd 0,transparent 50%);
      animation:drift 20s ease-in-out infinite alternate; }
    [data-mode="stars"] .motion, [data-mode="particles"] .motion {
      inset:-10%; width:120%; height:120%;
      background-image:radial-gradient(circle,#a2cffb 1px,transparent 2px),
        radial-gradient(circle,#b09cf2 1px,transparent 2px),radial-gradient(circle,#7ce5cd 1px,transparent 2px);
      background-position:0 0,15px 30px,68px 68px; background-size:113px 91px,79px 137px,159px 129px;
      animation:drift 50s linear infinite alternate; }
    [data-mode="particles"] .motion { background-size:63px 67px,95px 77px,141px 133px;
      filter:blur(.5px); animation-duration:24s; }
    [data-mode="grid"] .motion { background:radial-gradient(circle,#7fb2ff 1px,transparent 1.8px) 0 0/24px 24px;
      animation:grid 6s ease-in-out infinite alternate; }
    [data-mode="contours"] .motion { inset:-10%; width:120%; height:120%;
      background:repeating-radial-gradient(ellipse at 67% 43%,transparent 0 18px,#a293f9 19px 20px,transparent 21px 29px);
      animation:drift 26s ease-in-out infinite alternate; }
    [data-mode="matrix"] .rain { display:grid; grid-template-columns:repeat(13,1fr); position:absolute;
      inset:-36% 0 -5%; color:#00e676; font:700 17px/1.5 monospace; }
    .rain span { writing-mode:vertical-rl; letter-spacing:8px; opacity:.72;
      animation:fall var(--duration) linear infinite; animation-delay:var(--delay); }
    .edge { position:absolute; inset:0; border:1px solid #aa93ff66; box-shadow:inset 0 0 72px #76a2ff38;
      opacity:0; transition:opacity .45s; pointer-events:none; }
    :host([data-working]) .edge { opacity:calc(var(--strength,.16) * 2); }
    :host([data-paused]) *, :host([data-paused]) .rain span { animation-play-state:paused; }
    @media(prefers-reduced-motion:reduce) { *, .rain span { animation:none!important; transition:none!important; } }
    @keyframes drift { to { transform:translate(6%,-6%) scale(1.06); } }
    @keyframes grid { to { opacity:.45; } }
    @keyframes fall { to { transform:translateY(42%); } }
  `;
  const layer = document.createElement('div');
  layer.className = 'layer';
  const motion = document.createElement('div');
  motion.className = 'motion';
  const rain = document.createElement('div');
  rain.className = 'rain';
  for (let column = 0; column < 13; column++) {
    const text = document.createElement('span');
    const bits = '10100101101101000101011010011001';
    text.textContent = bits.slice(column) + bits + bits.slice(0,column);
    text.style.setProperty('--duration', (10 + column * 1.7) + 's');
    text.style.setProperty('--delay', (-column * .9) + 's');
    rain.append(text);
  }
  const image = document.createElement('img');
  image.alt = '';
  image.hidden = true;
  image.style.display = 'none';
  const edge = document.createElement('div');
  edge.className = 'edge';
  layer.append(motion, rain, image);
  root.append(style, layer, edge);
  document.body.append(host);

  let low=false;
  let persisted, pending, objectUrl, database, disposed = false;
  let settings = {}, working = false, serial = 0, selection = 0;
  function draw() {
    const mode = settings.background;
    const blob = pending ?? persisted;
    const showImage = mode === 'wallpaper' && !!blob;
    host.hidden = !mode || settings.motion === 'zen' || (mode === 'wallpaper' && !blob);
    host.toggleAttribute('data-unmasked', settings.backgroundMask === false);
    host.toggleAttribute('data-paused', low || document.hidden || !document.hasFocus() || matchMedia("(prefers-reduced-motion: reduce)").matches || settings.backgroundPaused === true);
    host.toggleAttribute('data-working', working && settings.effects?.flow !== false && !settings.backgroundPaused);
    host.style.setProperty('--strength', String((settings.backgroundStrength ?? 16) / 100));
    layer.dataset.mode = mode ?? '';
    if (showImage && image.dataset.current !== String(serial)) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      image.src = objectUrl;
      image.dataset.current = String(serial);
    } else if (!showImage && objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = undefined;
      image.removeAttribute('src');
      delete image.dataset.current;
    }
    image.hidden = !showImage;
    image.style.display = showImage ? '' : 'none';
  }
  const connect = () => database ??= new Promise((resolve,reject) => {
    const request = indexedDB.open('t3code-enhance-wallpaper', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => {
      if (disposed) { request.result.close(); reject(Error('窗口已关闭')); }
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
  async function storage(mode, write) {
    const db = await connect();
    return new Promise((resolve,reject) => {
      const tx = db.transaction('images',mode);
      const request = write(tx.objectStore('images'));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }
  function imageSize(bytes, type) {
    const view = new DataView(bytes);
    if (type === 'image/png' && view.byteLength >= 24 && view.getUint32(0) === 0x89504e47 &&
        view.getUint32(4) === 0x0d0a1a0a && view.getUint32(12) === 0x49484452) {
      return [view.getUint32(16), view.getUint32(20)];
    }
    if (type === 'image/webp' && view.byteLength >= 30 && view.getUint32(0) === 0x52494646 &&
        view.getUint32(8) === 0x57454250) {
      const marker = view.getUint32(12);
      if (marker === 0x56503858) {
        const uint24 = offset => view.getUint16(offset,true) + view.getUint8(offset+2) * 65536;
        return [uint24(24) + 1, uint24(27) + 1];
      }
      if (marker === 0x5650384c && view.getUint8(20) === 0x2f) {
        const size = view.getUint32(21,true);
        return [(size & 0x3fff) + 1, ((size >>> 14) & 0x3fff) + 1];
      }
      if (marker === 0x56503820 && view.getUint8(23) === 0x9d && view.getUint8(24) === 1 &&
          view.getUint8(25) === 0x2a) return [view.getUint16(26,true) & 0x3fff,view.getUint16(28,true) & 0x3fff];
    }
    if (type === 'image/jpeg' && view.byteLength >= 4 && view.getUint16(0) === 0xffd8) {
      let offset = 2;
      while (offset + 4 <= view.byteLength && view.getUint8(offset++) === 0xff) {
        while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
        if (offset + 3 > view.byteLength) break;
        const marker = view.getUint8(offset++);
        if (marker === 0xda || marker === 0xd9) break;
        const length = view.getUint16(offset);
        if (length < 2 || offset + length > view.byteLength) break;
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4,0xc8,0xcc].includes(marker) && length >= 8) {
          return [view.getUint16(offset + 5), view.getUint16(offset + 3)];
        }
        offset += length;
      }
    }
    return [];
  }
  function apply(value) {
    settings = value;
    draw();
    if (value.background === 'wallpaper' && !pending && !persisted && !database) {
      void storage('readonly', store => store.get('wallpaper')).then(blob => {
        if (disposed) return;
        persisted = blob;
        serial++;
        draw();
      }).catch(() => {});
    }
  }
  return {
    apply,
    get hasWallpaper() { return Boolean(pending ?? persisted); },
    state(value) {
      if (working === value) return;
      working = value;
      if (!host.hidden) draw();
    },
    visibility(reduced=false){low=reduced;draw();},
    async previewWallpaper(file) {
      if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type) ||
          file.size < 1 || file.size > 12 * 1024 * 1024) throw Error('请选择不超过 12 MB 的 JPG、PNG 或 WebP');
      const ticket = ++selection;
      const [width, height] = imageSize(await file.arrayBuffer(), file.type);
      if (!width || !height || width > 8192 || height > 8192 ||
          width * height > 32e6 || Math.max(width,height) / Math.min(width,height) > 6) {
        throw Error('图片尺寸或宽高比超出范围');
      }
      if (disposed || ticket !== selection) return false;
      const resizeWidth = Math.max(1, Math.floor(Math.min(width,1440,2160 * Math.min(width,height) / Math.max(width,height))));
      const bitmap = await createImageBitmap(file, { resizeWidth, resizeQuality:'high' });
      try {
        if (bitmap.height > 2560) throw Error('图片宽高比超出范围');
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext('2d').drawImage(bitmap,0,0);
        const resized = await new Promise(resolve => canvas.toBlob(resolve,'image/webp',.85));
        if (!resized) throw Error('无法读取壁纸');
        if (disposed || ticket !== selection) return false;
        pending = resized;
        serial++;
        draw();
        return true;
      } finally { bitmap.close(); }
    },
    async commit() {
      if (!pending) return;
      const candidate = pending;
      await storage('readwrite', store => store.put(candidate,'wallpaper'));
      if (!disposed && pending === candidate) {
        persisted = pending;
        pending = undefined;
        serial++;
        draw();
      }
    },
    cancel() { selection++; if (pending) { pending = undefined; serial++; draw(); } },
    dispose() {
      disposed = true;
      selection++;
      pending = undefined;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = undefined;
      image.removeAttribute('src');
      if (database) void database.then(db => db.close()).catch(() => {});
      host.remove();
    },
  };
}
