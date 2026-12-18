// Playwright smoke test of the actual injected expression with synthetic committed React props.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { buildEnhanceExpression } from '../src/enhance/index.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({viewport:{width:1450,height:840}});
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/^https?:/, route => route.abort());
  await page.goto(new URL('../docs/plan/aurora/index.html',import.meta.url).href);
  await page.evaluate(() => {
    document.querySelectorAll('#panel,#island,.open,#reply').forEach(el=>el.remove());
    document.querySelector('header').textContent='T3 Code   /   灵动岛验证 · 模拟数据';
    const composer = {activeThreadId:'chat',environmentId:'local'};
    const ref = {threadId:'chat',environmentId:'local'};
    const parent = {return:{}};
    const node = {return:parent,memoizedProps:composer};
    parent.child = node;
    const contextWindow = {usedTokens:84000,maxTokens:256000,totalProcessedTokens:128600,
      lastInputTokens:2816,lastCachedInputTokens:2602,lastOutputTokens:624};
    const usage = {model:'GPT-5.4',contextWindow,providerInstanceId:'local',
      providers:[{instanceId:'local',usageLimits:{windows:[{label:'会话',usedPercent:11},{label:'每周',usedPercent:3}]}}]};
    const timeline = {...ref,threadDetailRef:ref,usage};
    node.sibling = {return:parent,memoizedProps:timeline};
    document.querySelector('.composer').__reactFiber$fixture={return:node};
    window.show = (phase,runId='one') => {
      const status = ['completed','failed','interrupted','queued','idle'].includes(phase)?phase:'running';
      composer.phase=status==='running'?'running':'idle';
      composer.activeThread={id:'chat',environmentId:'local',latestRun:{runId,status,
        startedAt:new Date(Date.now()-12400).toISOString()}};
      composer.activeThreadRuns=[composer.activeThread.latestRun];
      composer.pendingUserInputs=phase==='input'?[{}]:[];
      composer.pendingApprovals=phase==='approval'?[{}]:[];
      const type={thinking:'reasoning',output:'assistant_message',command:'command_execution',agents:'subagent'}[phase];
      timeline.data=Array.from({length:phase==='agents'?3:1},(_,i)=>({projectedItem:{item:{
        threadId:'chat',runId,status,type,subagentId:String(i),streaming:true,
      }}}));
      contextWindow.usedTokens=phase==='approval'?246000:84000;
    };
    window.show('idle');
    window.ripples = [];
    window.countRipples = () => document.querySelector('#t3code-enhance-session-usage').shadowRoot
      .addEventListener('animationstart', e=>{
        if(e.animationName==='ripple')window.ripples.push(e.target.dataset.phase);
      });
  });
  const resources = process.argv[2] ? await readFile(process.argv[2]) : null;
  await page.evaluate(()=>{document.documentElement.lang='zh-CN';});
  const mount = () => page.evaluate(script=>new Function('location','return '+script)(
    {protocol:'t3code:',host:'app',pathname:'/'}),buildEnhanceExpression(resources));
  await mount();
  await page.evaluate(()=>window.countRipples());
  const out='docs/plan/aurora/island';
  await mkdir(out,{recursive:true});
  const strip=page.locator('.usage-strip');
  const badge=page.locator('#usage-summary');
  const panel=page.locator('#t3code-enhance-dashboard-panel');
  async function set(phase, run='one') {
    await page.evaluate(([phase,run])=>window.show(phase,run),[phase,run]);
    await page.waitForSelector('.usage-strip[data-phase="'+phase+'"]');
    await page.waitForTimeout(420);
  }
  async function shot(name) {
    const box=await strip.boundingBox();
    const send=await page.locator('#send').boundingBox();
    assert.ok(box.x>=0 && box.x+box.width<=page.viewportSize().width);
    assert.ok(box.x>=send.x+send.width || box.x+box.width<=send.x);
    await page.screenshot({path:out+'/'+name+'.png',
      clip:{x:Math.round(box.x)-6,y:Math.round(box.y)-12,width:Math.ceil(box.width)+12,height:Math.ceil(box.height)+24}});
  }
  await page.waitForTimeout(450);
  await shot('idle');
  for(const phase of ['thinking','output','command','agents','approval','input','active','completed']){
    await set(phase);
    await shot(phase);
  }
  await page.waitForTimeout(950);
  assert.deepEqual(await page.evaluate(()=>window.ripples),['completed']);
  await set('active','two');
  await set('failed','two');
  await shot('failed');
  await set('active','three');
  await page.evaluate(()=>window.show('interrupted','three'));
  await page.waitForSelector('.usage-strip[data-phase="stopped"]');
  assert.equal(await page.locator('.energy .progress').evaluate(el=>el.style.strokeDasharray.startsWith('32.8')),true);
  await page.locator('textarea').fill('验证中文输入与切换会话');
  await page.locator('textarea').focus();
  await page.dispatchEvent('textarea','compositionstart');
  await badge.hover();
  await page.waitForTimeout(320);
  assert.ok(!await panel.isVisible());
  await page.dispatchEvent('textarea','compositionend');
  assert.equal(await page.locator('textarea').inputValue(),'验证中文输入与切换会话');
  await page.mouse.move(5,5);
  await badge.hover();
  await panel.waitFor({state:'visible'});
  await badge.click();
  await page.mouse.move(5,5);
  await page.waitForTimeout(400);
  assert.ok(await panel.isVisible());
  await panel.screenshot({path:out+'/preview.png'});
  await page.keyboard.press('Escape');
  assert.ok(await badge.evaluate(el=>el.matches(':focus')));
  await page.keyboard.press('Enter');
  await page.click('.expand');
  assert.equal(await panel.getAttribute('data-docked'),'true');
  await page.keyboard.press('Escape');
  await page.click('.fold');
  await page.waitForTimeout(400);
  await shot('folded');
  await page.setViewportSize({width:360,height:720});
  await page.emulateMedia({reducedMotion:'reduce'});
  await set('approval','four');
  await shot('narrow');
  assert.equal(await strip.evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await page.click('.fold');
  await set('agents','four');
  await shot('narrow-expanded');
  assert.ok(await page.locator('.composer').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.evaluate(()=>window['t3code-enhance-overlay'].dispose());
  assert.equal(await strip.count(),0);
  assert.deepEqual(errors,[]);
  console.log('Island states, completion deduplication, IME events, pinning, keyboard, narrow and reduced motion passed.');
} finally {
  await browser.close();
}
