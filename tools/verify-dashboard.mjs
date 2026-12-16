// Isolated renderer fixtures. Run with Playwright and Chrome, no live desktop data.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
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
  const history = Array.from({length:20}, (_,i) => ({
    turnId: String(i), completedAt: Date.UTC(2026,11,16,4,i*5),
    input: 600 + (i*797)%4800, cached: i===18 ? null : 250+i*17, output: 80+(i*331)%1500, partial:i===18,
  }));
  const stats = { threadKey:'local:one', model:'GPT-5.4', used:84000, max:256000, contextRate:84000/256000,
    total:128600, input:2816, cached:2602, output:624, cacheRate:2602/2816, cachePeriod:'最近一轮', history,
    quota: ['会话额度','每周额度'].map((label,i) => ({ label, remaining:i ? .97 : .89,
      resetsAt: new Date(Date.now()+(i?93500000:5400000)).toISOString() })) };
  const agents = ['active','queued','approval','input'].map((status,i) => ({
    status, id:String(i), environmentId:'local', environment:i===2?'开发环境':'本地',
    project:i===2?'dashboard':'t3code-zh-cn',
    title:['检查历史记录的缓存读取量','生成中文词典','等待确认更新仪表盘的视觉设计并同步调整窄屏布局','选择当前项目的测试目录'][i],
  }));
  const activity = {counts:{active:1,queued:1,approval:1,input:1}, rows:agents, environments:[]};
  const task = (title, status, lastStatus) => ({id:title, title, status, lastStatus,
    last:'2026-12-16T04:20:00Z', next:lastStatus?'2026-12-17T04:20:00Z':null});
  const stream = (...rows) => ({state:'ready', total:rows.length, rows});
  const tasks = [
    {id:'local',label:'本地',scheduled:stream(task('每日翻译覆盖率检查','enabled','failed'),task('同步主题快照','enabled','succeeded')),
      workflows:stream(task('桌面端预览','running'),task('词典构建','completed'))},
    {id:'dev',label:'开发环境',scheduled:{state:'loading'},workflows:{state:'unavailable'}},
  ];
  function insightRows(days) {
    const rows = Array.from({length:days},(_,i)=>{
      const cached = 4200 + (i*11001)%40000, uncached = 2300+i*210, output = 4700+i*105;
      return {day:'2026-11-'+String(i+1).padStart(2,'0'),uncached,cached,output,cacheWrite:0,
        records:i+7, sessions:3, costUsd:1.25+i/6, cacheSavingsUsd:.45+i/11, totalTokens:cached+uncached+output,
        model:['GPT-5.4','GPT-5.4 mini','GPT-5.3 Codex'][i%3],provider:'Codex'};
    });
    return [{id:'local',label:'本地',summary:{state:'ready',rows}}, {id:'dev',label:'开发环境',summary:{state:'unavailable'}}];
  }
  window.scenario = 'ready';
  const scenario = (ready, empty, unavailable) => window.scenario==='empty'?empty:window.scenario==='unavailable'?unavailable:ready;
  const dispose = dashboard(
    () => scenario(window.noLimit ? {...stats, max:null, contextRate:null} : stats, {history:[],quota:[]}, null),
    () => scenario(activity, {counts:{approval:0,input:0,active:0,queued:0},rows:[]}, null),
    {setEnvironments:()=>scenario(tasks,[],[tasks[1]]),dispose(){}}, {enabled:()=>true,toggle(){}}, true,
    {setEnvironments:(_,days)=>scenario(insightRows(days),[],[insightRows(days)[1]]),dispose(){}},
    aggregate, '0.1.1', null, appearance);
  window.cleanup = () => { dispose(); appearance.dispose(); };
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({viewport:{width:1366,height:930}});
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../docs/plan/aurora/index.html',import.meta.url).href);
  await page.evaluate(()=>{
    document.querySelectorAll('#panel,#island,.open,#reply').forEach(el=>el.remove());
    document.querySelector('header').textContent='T3 Code   /   五视图验证 · 模拟数据';
  });
  await page.addScriptTag({content:`{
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
  }`});
  const out = 'docs/plan/aurora/dashboard';
  await mkdir(out,{recursive:true});
  const panel=page.locator('#t3code-enhance-dashboard-panel');
  const content=page.locator('.content');
  const tab = i=>page.locator('.views button').nth(i).click();
  const pages=['overview','history','insights','agents','tasks'];
  const capture = async name=>{
    await page.waitForTimeout(260);
    await panel.screenshot({path:out+'/'+name+'.png'});
  };
  await page.click('.sidebar');
  for(const [i,name] of pages.entries()){
    await tab(i);
    await capture(name);
    assert.ok(await content.evaluate(el=>el.scrollWidth<=el.clientWidth),name);
  }
  await tab(1);
  assert.equal(await page.locator('.timeline li').count(),20);
  assert.match(await page.locator('.timeline li').nth(1).innerText(),/未上报/);
  await content.evaluate(el=>el.scrollTop=200);
  await tab(2);
  await page.click('.range-btn:last-child');
  assert.equal(await page.locator('.column').count(),30);
  assert.ok(await page.locator('.range-btn:last-child').evaluate(el=>el.matches(':focus')));
  assert.match(await content.innerText(),/未计入：开发环境/);
  await page.locator('.chart .column[tabindex="0"]').focus();
  await page.keyboard.press('Home');
  assert.match(await page.locator('.trend-detail').innerText(),/2026-11-01/);
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('.trend-detail').innerText(),/2026-11-02/);
  await tab(1);
  assert.equal(await content.evaluate(el=>el.scrollTop),200);
  await tab(3);
  assert.match(await page.locator('.agent-list li').first().innerText(),/等待审批/);
  await tab(4);
  assert.match(await content.innerText(),/上次结果 · 失败/);
  await page.evaluate(()=>window.noLimit=true);
  await tab(0);
  assert.equal(await page.locator('.context-gauge strong').innerText(),'84K');
  for(const scenario of ['empty','unavailable','ready']){
    await page.evaluate(value=>window.scenario=value,scenario);
    for(let i=0;i<5;i++){
      await tab(i);
      assert.ok((await content.innerText()).trim().length);
      if(scenario!=='ready')assert.doesNotMatch(await content.innerText(),/GPT-5.4|每日翻译|确认更新/);
    }
  }
  await page.click('.close');
  assert.ok(await page.locator('.sidebar').evaluate(el=>el.matches(':focus')));
  assert.equal(await page.locator('#root').evaluate(el=>el.clientWidth),1366);
  await page.setViewportSize({width:360,height:720});
  await page.evaluate(()=>{window.noLimit=false;document.body.classList.add('light')});
  await page.click('#usage-summary');
  await page.click('.expand');
  for(let i=0;i<5;i++){
    await tab(i);
    assert.ok(await content.evaluate(el=>el.scrollWidth<=el.clientWidth),pages[i]);
    assert.ok(await panel.evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
  }
  await tab(0);
  await capture('narrow');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#usage-summary').evaluate(el=>el.matches(':focus')));
  await page.evaluate(()=>window.cleanup());
  assert.deepEqual(errors,[]);
  console.log('All five views passed desktop, narrow, missing data, focus and scroll checks.');
} finally {
  await browser.close();
}
