// Also embedded in the renderer. Only the public CLI entry is installable.
export function releaseStatus(meta, installed) {
  const name = 't3code-studio';
  const version = meta?.version;
  const stable = /^(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})$/;
  if (meta?.name !== name || typeof version !== 'string' || !stable.test(version) ||
      version === '0.0.0' || !['bin/t3code-studio.mjs','./bin/t3code-studio.mjs'].includes(meta.bin?.[name]) ||
      typeof meta.dist?.integrity !== 'string' || !meta.dist.integrity.startsWith('sha512-')) return 'unavailable';
  if (version === installed) return 'current';
  return version.localeCompare(installed,'en',{numeric:true}) > 0 ? 'newer' : 'ahead';
}
