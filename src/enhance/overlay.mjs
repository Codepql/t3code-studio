export function studioLanguage(setting, host) {
  return ['en', 'zh-CN'].includes(setting) ? setting : /^en(?:-|$)/i.test(host) ? 'en' : 'zh-CN';
}

// Direct module consumers (including offline previews) default to Chinese.
export const studioText = zh => zh;

export function mountOverlay(mountDashboard, readUsage, languageFor) {
  if (location.protocol !== 't3code:' || location.host !== 'app' || !document.body) return false;
  const id = 't3code-enhance-overlay';
  if (window[id]?.isConnected()) return true;
  const key = 't3code-enhance:language';
  let setting = 'auto', current, dispose;
  try { setting = localStorage.getItem(key) || setting; } catch {}
  const faults = new Map();
  let recovery;
  function guard(name, run, fallback) {
    if (faults.get(name) >= 3) return fallback;
    try { return run(); }
    catch {
      faults.set(name, (faults.get(name) || 0) + 1);
      if (!recovery) {
        recovery = document.createElement('button');
        recovery.textContent = current === 'en' ? 'Studio · Disable enhancements' : 'Studio · 安全模式（停用增强）';
        recovery.style.cssText = 'position:fixed;bottom:12px;right:12px;z-index:2147483647;background:#202033;color:white;padding:8px;border-radius:10px';
        recovery.onclick = () => {
          window[id].dispose();
          // A temporary launcher polls this flag. Keep it disabled until reload.
          window[id] = { isConnected: () => true, dispose: () => { delete window[id]; } };
        };
        document.body.append(recovery);
      }
      return fallback;
    }
  }
  const refresh = () => {
    const lang = languageFor(setting, document.documentElement.lang || navigator.language);
    if (lang === current) return;
    guard('cleanup', () => dispose?.());
    current = lang;
    dispose = guard('mount', () => mountDashboard(readUsage, { guard, lang, setting, restart() {
      setting=localStorage.getItem(key)||'auto';
      current=null;
      refresh();
    }, change(next) {
      setting = next;
      try { localStorage.setItem(key, next); } catch {}
      refresh();
    } }));
  };
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributeFilter:['lang'] });
  window[id] = { isConnected: () => true, dispose() {
    observer.disconnect();
    guard('cleanup', () => dispose?.());
    recovery?.remove();
    delete window[id];
  } };
  refresh();
  return true;
}
