import { createThemeLibrary } from './theme-library.mjs';
import { studioText } from '../overlay.mjs';

export function createLibraryPanel({ appearance, make, settings, ambient, notice, save }) {
  const library = createThemeLibrary(appearance);
  const libraryPanel = make('details', '', 'theme-library');
  libraryPanel.append(make('summary', studioText('本地配色与外观库', 'Saved styles')));
  const name = make('input');
  name.type = 'text';
  name.maxLength = 48;
  name.placeholder = studioText('主题名称', 'Theme name');
  name.setAttribute('aria-label', studioText('主题名称', 'Theme name'));
  const saved = make('select');
  saved.setAttribute('aria-label', studioText('已保存主题', 'Saved themes'));
  const themeFile = make('input');
  themeFile.type = 'file';
  themeFile.accept = '.json,application/json';
  themeFile.hidden = true;
  const libraryActions = make('div', '', 'choices');
  function libraryButton(label, action) {
    const button = make('button', label, 'entry');
    button.type = 'button';
    button.onclick = async () => {
      try { await action(); }
      catch (error) {
        if (error?.name !== 'AbortError') notice.textContent = error instanceof SyntaxError ? studioText('主题文件格式无效', 'Invalid theme') : error.message;
      }
    };
    libraryActions.append(button);
    return button;
  }
  function refreshLibrary() {
    saved.replaceChildren(new Option(studioText('选择已保存主题', 'Choose theme'), ''));
    for (const entry of library.saved) saved.append(new Option(entry.name, entry.name));
  }
  function selectTheme(entry) {
    name.value = entry.name;
    ambient.cancel();
    save({ ...entry.appearance, workspace: entry.appearance.workspace ?? appearance.value.workspace });
  }
  saved.onchange = () => {
    const entry = library.saved.find(item => item.name === saved.value);
    if (entry) selectTheme(entry);
  };
  themeFile.onchange = async () => {
    const file = themeFile.files?.[0];
    themeFile.value = '';
    if (!file) return;
    try {
      const entry = await library.parseFile(file);
      if (!settings.hidden) selectTheme(entry);
    } catch (error) { if (!settings.hidden) notice.textContent = error instanceof SyntaxError ? studioText('主题文件格式无效', 'Invalid theme') : error.message; }
  };
  libraryButton(studioText('导入 JSON', 'Import JSON'), () => themeFile.click());
  const portable = () => library.portable(name.value.trim() || appearance.themes[appearance.value.theme].label, appearance.value);
  libraryButton(studioText('收藏当前外观', 'Save style'), () => {
    const entry = portable();
    library.save(entry);
    refreshLibrary();
    saved.value = entry.name;
    notice.textContent = studioText('已保存到本地配色与外观库', 'Saved to library');
  });
  libraryButton(studioText('导出 JSON', 'Export JSON'), () => library.export(portable()));
  libraryButton(studioText('分享主题和快捷卡片','Share theme and shortcuts'), () => {
    if(confirm(studioText('文件会包含主题文案和卡片提示词，请先检查隐私。继续？','Includes text and prompts. Check privacy before sharing. Continue?')))
      return library.export(library.portable(name.value.trim()||'Studio',appearance.value,true));
  });
  libraryButton(studioText('移除收藏', 'Remove'), () => {
    if (!saved.value) return;
    library.remove(saved.value);
    refreshLibrary();
    notice.textContent = studioText('已移除收藏', 'Removed');
  });
  refreshLibrary();
  return tintControls => {
    libraryPanel.append(name, saved, themeFile, tintControls, libraryActions);
    return libraryPanel;
  };
}
