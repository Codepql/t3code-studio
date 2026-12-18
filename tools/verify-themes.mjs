// Optional browser check. Uses Playwright and local Chrome, no desktop installation.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { buildEnhanceExpression } from '../src/enhance/index.mjs';
import { themes } from '../src/enhance/design/themes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 840 } });
  page.setDefaultTimeout(3000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../docs/plan/aurora/index.html', import.meta.url).href);
  await page.setContent((await page.content()).replace('<script src="app.js"></script>', ''));
  await page.evaluate(() => {
    document.querySelectorAll('#panel,#island,.open,#reply').forEach(el => el.remove());
    document.querySelector('header').textContent = 'T3 Code   /   外观验证 · 模拟数据';
    const form = document.querySelector('.composer');
    const root = { stateNode: {} };
    root.stateNode.current = root;
    const route = { return: root };
    const identity = { threadId: 'one', environmentId: 'local' };
    const composer = { return: route, memoizedProps: { activeThreadId: 'one', environmentId: 'local' } };
    route.child = composer;
    form.__reactFiber$fixture = { return: composer };
    composer.sibling = { return: route, memoizedProps: { ...identity, usage: {
      model: 'GPT-5.4', providers: [],
      contextWindow: { usedTokens: 84000, maxTokens: 256000, totalProcessedTokens: 128600,
        lastInputTokens: 2816, lastCachedInputTokens: 2602, lastOutputTokens: 624 },
    } } };
    const el = document.querySelector('#message');
    el.dataset.messageRole = 'assistant';
    el.dataset.messageId = 'msg';
    const row = {
      kind: 'message', showAssistantMeta: true,
      message: { id: 'msg', role: 'assistant', streaming: false, threadId:'one', runId:'run' },
      projectedItem: {
        item: { type: 'assistant_message', messageId: 'msg', providerTurnId: 'turn',threadId:'one', runId:'run' },
        providerTurn: { id: 'turn', status: 'completed', turnTokenUsage: {
          usageScope: 'main_agent', usageStatus: 'complete', inputTokens: 2816, outputTokens: 624, cachedInputTokens: 2602,
        } },
      },
    };
    const work = {projectedItem:{item:{id:'edit',threadId:'one',runId:'run',providerTurnId:'turn',
      type:'file_change',status:'completed',fileName:'private.txt',additions:15,deletions:0}}};
    el.__reactFiber$fixture = { return: { memoizedProps: { row }, return:{memoizedProps:{data:[row,work]}} } };
  });
  // Supply the custom desktop URL only inside the expression's lexical scope.
  const expression = buildEnhanceExpression(null);
  await page.evaluate(()=>{document.documentElement.lang='zh-CN';});
  const mount = () => page.evaluate(source =>
    new Function('location', 'return ' + source)({ protocol: 't3code:', host: 'app', pathname: '/' }), expression);
  const dispose = () => page.evaluate(() => window['t3code-enhance-overlay'].dispose());
  const css = (selector, name) => page.locator(selector).first().evaluate((el, key) =>
    getComputedStyle(el).getPropertyValue(key), name);
  const host = await css('#send', 'font-size');
  assert.ok(await mount());
  assert.ok(await mount());
  assert.equal(await page.locator('#t3code-enhance-appearance').count(), 1);
  const report = page.locator('[data-t3code-enhance-report]');
  await report.locator('summary').click();
  await report.getByText('预览脱敏 PNG').click();
  const poster = page.locator('dialog[data-t3code-poster] img');
  await poster.evaluate(img => img.decode());
  assert.equal(await poster.evaluate(img => img.naturalWidth),1440);
  assert.match(await poster.getAttribute('alt'),/累计增删行 \+15 \/ −0/);
  assert.doesNotMatch(await poster.getAttribute('alt'),/private\.txt/);
  await page.keyboard.press('Escape');
  await poster.waitFor({state:'detached'});
  await report.locator('summary').click();
  await page.click('.sidebar');
  await page.click('.appearance');
  const output = 'docs/plan/aurora/themes';
  await mkdir(output, { recursive: true });
  for (const [key, theme] of Object.entries(themes)) {
    await page.click('button[value="' + key + '"]');
    for (const [i, mode] of ['light','dark'].entries()) {
      await page.evaluate(light => document.body.classList.toggle('light', light), i === 0);
      await page.click('button[value="' + mode + '"]');
      await page.waitForTimeout(250);
      for (const selector of ['.panel','.usage-strip','.sidebar','[data-t3code-enhance-reply-usage]']) {
        assert.equal(await css(selector, 'color-scheme'), mode);
        assert.ok((await css(selector, '--enhance-accent')).includes(theme.accent[i]));
      }
      assert.equal(await css('#send', 'font-size'), host);
      assert.equal(await css('#send', '--enhance-accent'), '');
      await page.screenshot({ path: output + '/' + key + '-' + mode + '.png' });
    }
  }
  await page.getByRole('button', { name: '保存外观', exact: true }).click();
  await dispose();
  assert.equal(await page.locator('#t3code-enhance-appearance').count(), 0);
  await mount();
  await page.click('.sidebar');
  await page.click('.appearance');
  assert.equal(await page.getAttribute('button[value="porcelain"]','aria-pressed'), 'true');
  await page.getByRole('button', { name: '恢复默认', exact: true }).click();
  assert.equal(await page.getAttribute('button[value="aurora"]','aria-pressed'), 'true');
  assert.equal(await page.getAttribute('button[value="auto"]','aria-pressed'), 'true');
  await page.evaluate(() => document.documentElement.classList.add('light'));
  assert.equal(await css('.panel', 'color-scheme'), 'light');
  await page.evaluate(() => document.documentElement.className = 'dark');
  assert.equal(await css('.panel', 'color-scheme'), 'dark');
  await page.setViewportSize({ width: 344, height: 700 });
  // The full view stays open when the sidebar disappears.
  await page.waitForSelector('.sidebar', { state: 'hidden' });
  assert.ok(await page.isVisible('.appearance-settings'));
  await page.locator('.rehearsal summary').click();
  await page.locator('.reel').waitFor();
  assert.ok(await page.locator('.appearance-settings').evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('.appearance-settings'), false);
  await page.click('.close');
  await page.click('#usage-summary');
  assert.equal(await page.isVisible('.appearance'), false);
  await dispose();
  assert.deepEqual(errors, []);
  console.log('Verified ' + Object.keys(themes).length + ' themes, both modes, host isolation, persistence, reset and cleanup.');
} finally {
  await browser.close();
}
