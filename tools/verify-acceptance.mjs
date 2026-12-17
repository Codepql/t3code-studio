// Isolated renderer acceptance checks. Uses Playwright and local Chrome; no live desktop data.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mountSessionDashboard } from '../src/enhance/session-view.mjs';
import { createContextGauge } from '../src/enhance/design/context-gauge.mjs';
import { createIsland, islandCSS } from '../src/enhance/design/island.mjs';
import { createAgentGalaxy } from '../src/enhance/design/agent-galaxy.mjs';
import { createAmbientBackground } from '../src/enhance/design/ambient-background.mjs';
import { createThemeLibrary } from '../src/enhance/preferences/theme-library.mjs';
import { createInsightReports, showReportPoster } from '../src/enhance/design/reports.mjs';
import { createRunTracker } from '../src/enhance/session-run.mjs';
import { aggregateInsights } from '../src/enhance/insights-data.mjs';
import { themes, themeCSS } from '../src/enhance/design/themes.mjs';
import { createAppearance, normalizeAppearance } from '../src/enhance/preferences/appearance.mjs';

function mount(dashboard, aggregate, appearance) {
  const history = Array.from({ length: 20 }, (_, i) => ({
    turnId: String(i), completedAt: Date.UTC(2026, 11, 16, 4, i * 5),
    input: 600 + (i * 797) % 4800, cached: i === 18 ? null : 250 + i * 17,
    output: 80 + (i * 331) % 1500, partial: i === 18,
  }));
  const stats = {
    threadKey: 'local:one', model: 'GPT-5.4', used: 84000, max: 256000, contextRate: 84000 / 256000,
    total: 128600, input: 2816, cached: 2602, output: 624, cacheRate: 2602 / 2816, cachePeriod: '最近一轮', history,
    quota: ['会话额度', '每周额度'].map((label, i) => ({
      label, remaining: i ? .97 : .89,
      resetsAt: new Date(Date.now() + (i ? 93500000 : 5400000)).toISOString(),
    })),
  };
  const baseAgents = ['active', 'queued', 'approval', 'input'].map((status, i) => ({
    status, id: String(i), environmentId: 'local', environment: i === 2 ? '开发环境' : '本地',
    project: i === 2 ? 'dashboard' : 't3code-zh-cn',
    title: ['检查历史记录的缓存读取量', '生成中文词典', '等待确认更新仪表盘的视觉设计并同步调整窄屏布局', '选择当前项目的测试目录'][i],
  })).map((row, i) => ({ ...row, id: i === 3 ? 'dup' : row.id }));
  window.topologyCount = 10;
  window.topologyRows = () => Array.from({ length: window.topologyCount }, (_, i) => {
    const environmentId = i % 2 ? 'dev' : 'local';
    const status = ['active', 'queued', 'approval', 'input'][i % 4];
    return {
      status, id: i === 1 ? 'dup' : 'node-' + i, environmentId,
      environment: environmentId === 'dev' ? '开发环境' : '本地',
      project: i % 3 ? 't3code-zh-cn' : 'dashboard',
      title: i % 5 === 0 ? '同名会话标题' + i : '会话 ' + (i + 1),
      ...(i > 2 && i % 4 ? { parentId: 'node-0' } : {}),
    };
  });
  const activity = () => {
    const topology = window.topologyRows();
    const rows = topology.slice(0, 4);
    return {
      counts: {
        active: topology.filter(row => row.status === 'active').length,
        queued: topology.filter(row => row.status === 'queued').length,
        approval: topology.filter(row => row.status === 'approval').length,
        input: topology.filter(row => row.status === 'input').length,
      },
      rows, topology, environments: [],
    };
  };
  const task = (title, status, lastStatus) => ({
    id: title, title, status, lastStatus,
    last: '2026-12-16T04:20:00Z', next: lastStatus ? '2026-12-17T04:20:00Z' : null,
  });
  const stream = (...rows) => ({ state: 'ready', total: rows.length, rows });
  const tasks = [{
    id: 'local', label: '本地',
    scheduled: stream(task('每日翻译覆盖率检查', 'enabled', 'failed'), task('同步主题快照', 'enabled', 'succeeded')),
    workflows: stream(task('桌面端预览', 'running'), task('词典构建', 'completed')),
  }];
  function insightRows(days) {
    const rows = Array.from({ length: days }, (_, i) => {
      const cached = 4200 + (i * 11001) % 40000, uncached = 2300 + i * 210, output = 4700 + i * 105;
      return {
        day: '2026-11-' + String(i + 1).padStart(2, '0'), uncached, cached, output, cacheWrite: 0,
        records: i + 7, sessions: 3, costUsd: 1.25 + i / 6, cacheSavingsUsd: .45 + i / 11,
        totalTokens: cached + uncached + output,
        model: ['GPT-5.4', 'GPT-5.4 mini', 'GPT-5.3 Codex'][i % 3], provider: 'Codex',
      };
    });
    return [{ id: 'local', label: '本地', summary: { state: 'ready', rows } }];
  }
  window.scenario = 'ready';
  const scenario = (ready, empty, unavailable) =>
    window.scenario === 'empty' ? empty : window.scenario === 'unavailable' ? unavailable : ready;
  const dispose = dashboard(
    () => scenario(stats, { history: [], quota: [] }, null),
    () => scenario(activity(), { counts: { approval: 0, input: 0, active: 0, queued: 0 }, rows: [], topology: [] }, null),
    { setEnvironments: () => scenario(tasks, [], []), dispose() {} },
    { enabled: () => true, toggle() {} }, true,
    { setEnvironments: (_, days) => scenario(insightRows(days), [], insightRows(days)), dispose() {} },
    aggregate, '0.1.1', null, appearance);
  window.cleanup = () => { dispose(); appearance.dispose(); };
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 930 } });
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack ?? error.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../docs/plan/aurora/index.html', import.meta.url).href);
  // Reload only the fixture markup. The prototype installs its own global Esc
  // handler, which references controls removed below.
  await page.setContent((await page.content()).replace('<script src="app.js"></script>', ''));
  await page.evaluate(() => {
    document.querySelectorAll('#panel,#island,.open,#reply').forEach(el => el.remove());
    document.querySelector('header').textContent = 'T3 Code   /   集中验收 · 模拟数据';
    const origSetInterval = window.setInterval, origClearInterval = window.clearInterval;
    const origRaf = window.requestAnimationFrame, origCancelRaf = window.cancelAnimationFrame;
    window.__intervals = new Set();
    window.__rafs = new Set();
    window.setInterval = function (fn, ms, ...args) {
      const id = origSetInterval(fn, ms, ...args);
      window.__intervals.add(id);
      return id;
    };
    window.clearInterval = function (id) {
      window.__intervals.delete(id);
      return origClearInterval(id);
    };
    window.requestAnimationFrame = function (fn) {
      let id;
      id = origRaf(now => {
        window.__rafs.delete(id);
        fn(now);
      });
      window.__rafs.add(id);
      return id;
    };
    window.cancelAnimationFrame = function (id) {
      window.__rafs.delete(id);
      return origCancelRaf(id);
    };
  });
  await page.addScriptTag({ content: `{
    const createContextGauge = (${createContextGauge});
    const createIsland = (${createIsland});
    const createAgentGalaxy = (${createAgentGalaxy});
    const createAmbientBackground = (${createAmbientBackground});
    const createThemeLibrary = (${createThemeLibrary});
    const createInsightReports = (${createInsightReports});
    const showReportPoster = (${showReportPoster});
    const createRunTracker = (${createRunTracker});
    const islandCSS = ${JSON.stringify(islandCSS)};
    const appearance = (${createAppearance})(${JSON.stringify(themes)}, (${normalizeAppearance}), (${themeCSS}));
    (${mount})((${mountSessionDashboard}), (${aggregateInsights}), appearance);
  }` });

  const panel = page.locator('#t3code-enhance-dashboard-panel');
  const content = page.locator('.content');
  const active = selector => page.locator(selector).evaluate(el => {
    const root = el.getRootNode();
    const node = root.activeElement ?? document.activeElement;
    return Boolean(node && (node === el || el.contains(node)));
  });

  // Visibility-aware polling and repeated open/close lifecycle.
  const timerCount = () => page.evaluate(() => window.__intervals.size);
  const rafCount = () => page.evaluate(() => window.__rafs.size);
  const baselineTimers = await timerCount();
  assert.ok(baselineTimers >= 2, 'expected polling and update timers');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await timerCount(), baselineTimers - 1, 'hidden window should pause polling timer');
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await timerCount(), baselineTimers, 'visible window should resume polling timer');
  for (let i = 0; i < 30; i++) {
    await page.click('.sidebar');
    await page.keyboard.press('Escape');
  }
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#t3code-enhance-dashboard-panel').count(), 1);
  assert.equal(await page.locator('#t3code-enhance-session-usage').count(), 1);
  assert.equal(await page.locator('#t3code-enhance-dashboard-entry').count(), 1);
  assert.equal(await page.locator('#t3code-enhance-appearance').count(), 1);
  assert.equal(await rafCount(), 0, 'animations should settle after closing');
  assert.equal(await timerCount(), baselineTimers, 'open/close must not leak timers');

  // Keyboard navigation, appearance settings and theme import preview/cancel.
  await page.click('.sidebar');
  await panel.focus();
  await page.keyboard.press('Tab');
  assert.ok(await page.locator('.appearance, .close, .views button').first().evaluate(el => {
    const root = el.getRootNode();
    return Boolean(root.activeElement);
  }));
  await page.click('.appearance');
  assert.ok(await page.isVisible('.appearance-settings'));
  await page.locator('.appearance-settings input[type="range"]').first().focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('.appearance-settings'), false);
  assert.ok(await active('.appearance'));
  await page.click('.appearance');
  const sample = page.locator('.rehearsal');
  await sample.locator('summary').click();
  await sample.getByText('播放演示',{exact:true}).click();
  await sample.getByText('暂停演示',{exact:true}).click();
  assert.equal(await sample.locator('.usage-strip').getAttribute('data-phase'),'idle');
  await sample.getByText('继续演示',{exact:true}).click();
  await sample.locator('[data-phase="thinking"]').waitFor({timeout:4000});
  await sample.getByRole('button',{name:'协作',exact:true}).click();
  await page.keyboard.press('ArrowRight');
  assert.equal(await sample.locator('.usage-strip').getAttribute('data-phase'),'completed');
  await page.emulateMedia({ reducedMotion:'reduce' });
  await sample.locator('.reel button').waitFor({state:'hidden'});
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await sample.locator('summary').click();
  await sample.locator('.reel').waitFor({state:'detached'});
  await page.getByRole('button', { name: '白瓷', exact: true }).click();
  await page.getByRole('button', { name: '保存外观', exact: true }).click();
  await page.waitForTimeout(50);
  const jsonInput = page.locator('.appearance-settings input[type="file"][accept*="json"]');
  await jsonInput.setInputFiles({
    name: 'bad.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 1, name: '坏主题', appearance: { background: 'wallpaper' } })),
  });
  await page.waitForTimeout(50);
  assert.match(await page.locator('.appearance-actions [role="status"]').innerText(), /不支持|格式无效/);
  await page.getByRole('button', { name: '取消预览', exact: true }).click();
  assert.equal(await page.getAttribute('button[value="porcelain"]', 'aria-pressed'), 'true');
  await jsonInput.setInputFiles({
    name: 'good.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      version: 1, name: '夜间樱落',
      appearance: { theme: 'sakura', mode: 'dark', blur: 6, background: 'stars' },
    })),
  });
  await page.waitForTimeout(80);
  assert.equal(await page.getAttribute('button[value="sakura"]', 'aria-pressed'), 'true');
  assert.equal(await page.getAttribute('button[value="dark"]', 'aria-pressed'), 'true');
  const ambientHost = page.locator('body > div[aria-hidden="true"]').last();
  assert.equal(await ambientHost.getAttribute('hidden'), null, 'background preview should be visible');
  await page.getByRole('button', { name: '取消预览', exact: true }).click();
  assert.equal(await page.getAttribute('button[value="sakura"]', 'aria-pressed'), 'false');
  assert.equal(await page.getAttribute('button[value="porcelain"]', 'aria-pressed'), 'true');
  assert.notEqual(await ambientHost.getAttribute('hidden'), null, 'cancelled background should hide');
  await page.getByRole('button', { name: '选择本地壁纸', exact: true }).click();
  const imageInput = page.locator('.appearance-settings input[type="file"][accept*="image"]');
  const png = Buffer.alloc(26);
  png.writeUInt32BE(0x89504e47, 0);
  png.writeUInt32BE(0x0d0a1a0a, 4);
  png.writeUInt32BE(13, 8);
  png.write('IHDR', 12, 'ascii');
  png.writeUInt32BE(9000, 16);
  png.writeUInt32BE(10, 20);
  await imageInput.setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: png });
  await page.waitForTimeout(80);
  assert.match(await page.locator('.appearance-actions [role="status"]').innerText(), /尺寸|宽高比|16 KB|无法/);
  await page.click('.close');
  assert.ok(await active('.sidebar'));

  // Agent galaxy: 50 nodes, cross-environment duplicate id, keyboard, fullscreen escape.
  await page.click('.sidebar');
  await page.locator('.views button').nth(3).click();
  assert.ok(await content.innerText().then(text => text.includes('需要你处理')));
  await page.getByRole('button', { name: '星系', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#t3code-enhance-dashboard-panel')?.shadowRoot?.querySelectorAll('.galaxy-node').length === 10);
  await page.evaluate(() => { window.topologyCount = 50; });
  await page.waitForFunction(() => document.querySelector('#t3code-enhance-dashboard-panel')?.shadowRoot?.querySelectorAll('.galaxy-node').length === 50);
  await page.evaluate(() => { window.topologyCount = 1; });
  await page.waitForFunction(() => document.querySelector('#t3code-enhance-dashboard-panel')?.shadowRoot?.querySelectorAll('.galaxy-node').length === 1);
  await page.evaluate(() => { window.topologyCount = 0; });
  await page.waitForFunction(() => document.querySelector('#t3code-enhance-dashboard-panel')?.shadowRoot?.textContent.includes('当前没有运行中或等待处理的会话'));
  await page.evaluate(() => { window.topologyCount = 10; });
  await page.getByRole('button', { name: '列表', exact: true }).click();
  await page.getByRole('button', { name: '星系', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#t3code-enhance-dashboard-panel')?.shadowRoot?.querySelectorAll('.galaxy-node').length === 10);
  const viewport = page.locator('.galaxy-map');
  const jump = page.locator('.galaxy-jump');
  await jump.selectOption(JSON.stringify(['local','node-0']));
  assert.equal(await viewport.locator('[data-neighbor]').count(),1);
  assert.equal(await viewport.locator('.galaxy-edge[data-connected]').count(),1);
  assert.equal(await viewport.locator('.galaxy-node[aria-pressed="true"]').count(),1);
  await page.getByRole('button',{name:'返回全图'}).click();
  assert.equal(await viewport.locator('[data-neighbor],[data-dim]').count(),0);
  const boxBefore = await viewport.getAttribute('viewBox');
  await viewport.focus();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await viewport.getAttribute('viewBox'), boxBefore);
  const zoomedBefore = await viewport.getAttribute('viewBox');
  await page.locator('button[aria-label="放大拓扑"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(20);
  const zoomedAfter = await viewport.getAttribute('viewBox');
  const widthOf = value => Number(value.split(' ')[2]);
  assert.ok(widthOf(zoomedAfter) < widthOf(zoomedBefore));
  await page.getByRole('button', { name: '全屏观赏', exact: true }).click();
  assert.notEqual(await panel.getAttribute('data-galaxy-expanded'), null);
  await page.keyboard.press('Escape');
  assert.equal(await panel.getAttribute('data-galaxy-expanded'), null);
  await page.waitForTimeout(50);
  assert.ok(await active('button[aria-label="全屏观赏"]'));

  // Insights heatmap keyboard, recap pagination and redacted poster dialog.
  await page.locator('.views button').nth(2).click();
  await page.locator('.range-btn').last().click();
  await page.waitForTimeout(50);
  const cells = page.locator('.heat-cell');
  assert.equal(await cells.count(), 30);
  await cells.first().focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('.heat-detail').innerText(), /2026-11-08/);
  await page.keyboard.press('ArrowDown');
  assert.match(await page.locator('.heat-detail').innerText(), /2026-11-09/);
  const recap = page.locator('.usage-recap');
  const launch = recap.getByRole('button',{name:'沉浸回顾'});
  await launch.click();
  const immersive = page.locator('.recap-dialog');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await immersive.locator('.recap-calendar').waitFor({timeout:2500});
  await immersive.getByRole('button',{name:'预览脱敏海报'}).click();
  const poster = page.locator('dialog[data-t3code-poster]');
  const original = await poster.locator('img').getAttribute('src');
  await poster.locator('select').selectOption('contrast');
  assert.ok(original !== await poster.locator('img').getAttribute('src'));
  await poster.locator('img').evaluate(img => img.decode());
  assert.equal(await poster.locator('img').evaluate(img => img.naturalHeight),1440);
  await page.keyboard.press('Escape');
  await poster.waitFor({state:'detached'});
  assert.ok(await immersive.isVisible());
  await page.keyboard.press('Escape');
  await immersive.waitFor({state:'detached'});
  assert.ok(await active('[data-focus-key="recap-open"]'));
  const firstSlide = await page.locator('.recap-reading strong').innerText();
  await recap.getByRole('button', { name: '下一页', exact: true }).click();
  assert.notEqual(await page.locator('.recap-reading strong').innerText(), firstSlide);
  await recap.getByRole('button', { name: '预览脱敏海报', exact: true }).click();
  const dialog = page.locator('dialog[aria-label="脱敏海报预览"]');
  await dialog.waitFor();
  const alt = await dialog.locator('img').getAttribute('alt');
  assert.doesNotMatch(alt, /t3code-zh-cn|dashboard|C:\\|\/Users\//);
  await dialog.getByRole('button', { name: '关闭预览', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });

  // Dispose from a clean hidden/visible state returns all resources.
  await page.click('.close');
  await page.evaluate(() => window.cleanup());
  await page.waitForTimeout(120);
  assert.equal(await page.locator('#t3code-enhance-dashboard-panel').count(), 0);
  assert.equal(await page.locator('#t3code-enhance-session-usage').count(), 0);
  assert.equal(await page.locator('#t3code-enhance-dashboard-entry').count(), 0);
  assert.equal(await page.locator('#t3code-enhance-appearance').count(), 0);
  assert.equal(await timerCount(), 0, 'dispose should clear timers');
  assert.equal(await rafCount(), 0, 'dispose should cancel animation frames');
  assert.deepEqual(errors, []);
  console.log('Acceptance checks passed: visibility timers, 30x open/close, keyboard, theme import/cancel, background/wallpaper fallback, galaxy 0/1/10/50, heatmap/recap/poster redaction and cleanup.');
} finally {
  await browser.close();
}
