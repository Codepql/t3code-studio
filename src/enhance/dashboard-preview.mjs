import { studioText } from './overlay.mjs';
import { createIsland } from './design/island.mjs';

export function createRehearsal(make, effectEnabled, clearPulse, pages, setIslandPhase, usageTone, reducedMotion, appearance, isDisposed) {
  const phases = [
    ['idle', studioText('待机', 'Idle'), .32], ['thinking', studioText('思考', 'Thinking'), .35], ['output', studioText('生成', 'Generating'), .43],
    ['command', studioText('执行', 'Executing'), .48], ['agents', studioText('协作', 'Agents'), .58], ['completed', studioText('成功', 'Success'), .64],
    ['failed', studioText('失败', 'Failed'), .76],
  ];
  const demo = createIsland(make, effectEnabled);
  const box = make('details', '', 'rehearsal');
  const heading = make('summary', studioText('外观试映台', 'Preview'));
  const count = make('span');
  heading.append(count);
  const reel = make('div', '', 'reel');
  const strip = make('div', '', 'usage-strip');
  const label = make('span', '', 'phase-label');
  const wave = make('span', '', 'signal-stage');
  wave.setAttribute('aria-hidden', 'true');
  for (const height of [18,34,22,48,76,36,20,40,88,60,30,44,68,26,38,16]) {
    const bar = make('i');
    bar.style.setProperty('--height', height + '%');
    bar.style.setProperty('--delay', -wave.childElementCount * .17 + 's');
    wave.append(bar);
  }
  strip.onanimationend = strip.onanimationcancel = clearPulse;
  strip.append(demo.core, label, wave);
  const play = make('button', '', 'entry');
  play.type = 'button';
  reel.append(strip, play);
  const choices = make('div', '', 'choices');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', studioText('演示状态', 'Demo status'));
  box.append(heading, choices);
  pages.appearance.append(box);
  let index = 0, timer, paused = false;
  const duration = 1800;
  let remaining = duration, deadline;
  function draw() {
    const [phase, name, ratio] = phases[index];
    count.textContent = '演示 · ' + (index + 1) + ' / ' + phases.length;
    setIslandPhase(strip, phase);
    label.textContent = name;
    demo.start({ phase, key: 'sample' }, ratio, usageTone(ratio));
    wave.toggleAttribute('data-active', index > 0 && index < 5);
    for (const [i, button] of Array.from(choices.children).entries()) {
      button.setAttribute('aria-pressed', String(i === index));
    }
  }
  function stop(freeze = true) {
    clearTimeout(timer);
    timer = undefined;
    paused = false;
    box.toggleAttribute('data-still', freeze);
    play.textContent = index ? studioText('重播演示', 'Replay') : studioText('播放演示', 'Play');
  }
  function reset() {
    index = 0;
    stop();
    demo.stop();
    draw();
  }
  function pause() {
    if (timer == null) { box.toggleAttribute('data-still', true); return; }
    remaining = Math.max(0, deadline - performance.now());
    stop();
    paused = true;
    play.textContent = studioText('继续演示', 'Resume');
  }
  function advance(delay) {
    if (!box.open || pages.appearance.hidden || document.hidden || isDisposed()) return reset();
    paused = false;
    box.removeAttribute('data-still');
    play.textContent = studioText('暂停演示', 'Pause');
    deadline = performance.now() + delay;
    timer = setTimeout(() => {
      if (index === phases.length - 1) return stop();
      index++;
      draw();
      advance(duration);
    }, delay);
  }
  play.onclick = () => {
    if (timer != null) return pause();
    if (paused) return advance(remaining);
    reset();
    advance(duration);
  };
  phases.forEach(([, name], i) => {
    const button = make('button', name, 'entry');
    button.type = 'button';
    button.onclick = () => { index = i; stop(false); draw(); };
    button.onkeydown = event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const length = phases.length;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 :
        (i + (event.key === 'ArrowRight' ? 1 : -1) + length) % length;
      choices.children[next].focus();
      choices.children[next].click();
    };
    choices.append(button);
  });
  function syncMotion() {
    const still = reducedMotion.matches || appearance.value.motion === 'zen';
    if (still) stop();
    play.hidden = still;
  }
  box.ontoggle = () => {
    if (box.open) choices.before(reel);
    else { reset(); reel.remove(); }
  };
  reducedMotion.addEventListener('change', syncMotion);
  reset();
  return {
    reset, pause, syncMotion,
    dispose() {
      stop();
      demo.dispose();
      box.ontoggle = null;
      reducedMotion.removeEventListener('change', syncMotion);
    },
  };
}
