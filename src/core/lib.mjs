import crypto from 'node:crypto';

export const sha = b => crypto.createHash('sha256').update(b).digest('hex');
export function archive(buffer) {
  const headerSize = buffer.readUInt32LE(4);
  const tree = JSON.parse(buffer.subarray(16, 16 + buffer.readUInt32LE(12)));
  const entries = [];
  function visit(dir, prefix = '') {
    for (const [name, entry] of Object.entries(dir.files || {})) {
      const path = prefix + name;
      if (entry.files) visit(entry, path + '/');
      else entries.push({ path, entry });
    }
  }
  visit(tree);
  const read = path => {
    const e = entries.find(x => x.path === path)?.entry;
    if (!e || e.unpacked || e.link) throw Error('Unsupported archive entry: ' + path);
    return buffer.subarray(8 + headerSize + Number(e.offset), 8 + headerSize + Number(e.offset) + e.size);
  };
  return { tree, entries, read };
}

export function rebuild(original, replacements) {
  const a = archive(original), parts = [];
  let offset = 0;
  for (const { path, entry } of a.entries) {
    if (entry.unpacked || entry.link) continue;
    const bytes = replacements.get(path) ?? a.read(path);
    entry.offset = String(offset);
    entry.size = bytes.length;
    offset += bytes.length;
    parts.push(bytes);
    if (replacements.has(path)) {
      const blockSize = entry.integrity?.blockSize || 4194304;
      const blocks = [];
      for (let i = 0; i < bytes.length; i += blockSize) blocks.push(sha(bytes.subarray(i, i + blockSize)));
      entry.integrity = { algorithm: 'SHA256', hash: sha(bytes), blockSize, blocks };
    }
  }
  const json = Buffer.from(JSON.stringify(a.tree));
  const payloadSize = Math.ceil((4 + json.length) / 4) * 4;
  const header = Buffer.alloc(8 + 4 + payloadSize);
  header.writeUInt32LE(4, 0);
  header.writeUInt32LE(4 + payloadSize, 4);
  header.writeUInt32LE(payloadSize, 8);
  header.writeUInt32LE(json.length, 12);
  json.copy(header, 16);
  return Buffer.concat([header, ...parts]);
}

export const isClientAsset = ({ path, entry }) => path.startsWith('apps/server/dist/client/assets/') && path.endsWith('.js') && !entry.unpacked && !entry.link;

export function clientEntry(a,clients=a.entries.filter(isClientAsset)) {
  let entryPath = null;
  const htmlEntry = a.entries.find(item => item.path === 'apps/server/dist/client/index.html' && !item.entry.unpacked && !item.entry.link);
  if (htmlEntry) {
    const html = a.read(htmlEntry.path).toString('utf8');
    const match = html.match(/src=["']\/?assets\/(index-[A-Za-z0-9_-]+\.js)["']/);
    if (match) {
      const candidate = 'apps/server/dist/client/assets/' + match[1];
      if (clients.some(item => item.path === candidate)) entryPath = candidate;
    }
  }
  if (!entryPath) {
    const indexAssets = clients.filter(item => /\/index-[A-Za-z0-9_-]+\.js$/.test(item.path));
    if (indexAssets.length === 1) entryPath = indexAssets[0].path;
  }
  return entryPath;
}

export function injectArchive(buffer, { enhanceScript, updateScript }) {
  const a = archive(buffer);
  const clients = a.entries.filter(isClientAsset);
  const replacements = new Map();
  let dashboardInjected = false;
  if (enhanceScript) {
    const entryPath = clientEntry(a, clients);
    if (entryPath) {
      const current = (replacements.get(entryPath) ?? a.read(entryPath)).toString('utf8');
      const markerName = PATCH_MARKER + 'Enhance';
      if (!current.includes(markerName)) {
        const snippet = `\n;(function ${markerName}(){const boot=()=>{try{${enhanceScript}}catch{}};if(document.body)boot();else document.addEventListener("DOMContentLoaded",boot,{once:true});})();\n`;
        const mapIndex = current.lastIndexOf('\n//# sourceMappingURL=');
        const updated = mapIndex >= 0
          ? current.slice(0, mapIndex) + snippet + current.slice(mapIndex)
          : current + snippet;
        replacements.set(entryPath, Buffer.from(updated));
        dashboardInjected = true;
      }
    }
  }
  if (dashboardInjected && updateScript) {
    const backend = 'apps/server/dist/bin.mjs';
    const source = a.read(backend).toString('utf8');
    const offset = source.startsWith('#!') ? source.indexOf('\n') + 1 : 0;
    const updated = source.slice(0, offset) + updateScript + ';\n' + source.slice(offset);
    replacements.set(backend, Buffer.from(updated));
  }
  const stats = { fileCount: replacements.size, dashboardInjected };
  if (!replacements.size) return { patched: null, ...stats };
  const patched = rebuild(buffer, replacements), verified = archive(patched);
  // Every other packed resource must be byte-for-byte identical.
  for (const { path, entry } of a.entries) {
    if (entry.unpacked || entry.link) continue;
    const expected = replacements.get(path) ?? a.read(path);
    if (!verified.read(path).equals(expected)) throw Error('重建资源校验失败：' + path);
  }
  return { patched, ...stats };
}

export const PATCH_MARKER = '__t3zhCommandLabels';
