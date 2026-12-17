import { createWorkspaceTools } from './workspace-tools.mjs';
import { createStudio } from './studio.mjs';

// Serialized into the desktop renderer. The host owns the editor and its project picker.
export function createWorkspace(appearance, artwork = []) {
  const studio=createStudio();
  const defaults = {
    version: 1, template: 'orbit', enabled: false, keepBackground: true, motion: true,
    layers: { stars: true, planet: true }, cards: [], title: '', subtitle: '',
  };
  const read = () => appearance.value.workspace ?? defaults;
  const host = document.createElement('section');
  host.id = 't3code-dream-space';
  host.setAttribute('aria-label', '梦幻工作空间');
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host{display:block;container-type:inline-size;pointer-events:auto;margin:0 auto 14px;width:100%;
        font:14px/1.45 system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
        color:var(--enhance-text);--tone:var(--enhance-tint)}
      *{box-sizing:border-box}
      section{position:relative;isolation:isolate;overflow:hidden;border-radius:var(--enhance-radius);
        background:radial-gradient(ellipse at 80% 120%,color-mix(in srgb,var(--tone) 50%,#345197),transparent 65%),
          linear-gradient(120deg,#10132b,#251f51 70%,#161733);color:white;padding:clamp(18px,3.6cqw,36px)}
      section:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#070f25a8,transparent 85%)}
      .art,svg{pointer-events:none}
      .art{position:absolute;inset:0;overflow:hidden;z-index:-1;mask-image:linear-gradient(90deg,transparent 35%,black 70%)}
      .planet{position:absolute;width:30%;aspect-ratio:1;right:7%;top:50%;transform:translateY(-45%)}
      .planet:before,.planet:after{content:"";position:absolute;inset:0;border-radius:50%}
      .planet:before{background:radial-gradient(circle at 32% 20%,#fcf1ff,#bda1ff 11%,#5755bb 33%,#24215c 57%,#0a0c29 78%);
        box-shadow:inset 4px 3px 8px #b4faff,0 0 38px #8369ff80}
      .planet:after{inset:32% -34%;transform:rotate(-23deg);border:2px solid #c0f5ff;
        clip-path:polygon(0 0,19% 0,19% 50%,81% 50%,81% 0,100% 0,100% 100%,0 100%);
        box-shadow:0 0 0 4px #9c85ff66,0 0 0 8px #b2caff33,0 0 0 12px #89eaff22}
      .stars{position:absolute;inset:0;background:radial-gradient(1px 1px at 12% 26%,white,transparent) 0 0/39px 53px,
        radial-gradient(1.5px 1.5px at 65% 39%,#acfdff,transparent) 0 0/89px 71px}
      small{color:#bdefff;font:600 11px ui-monospace,monospace;letter-spacing:.12em}
      h2,p{margin:0;max-width:60%;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
      h2{margin:8px 0 8px;font-size:clamp(20px,3.6cqw,34px);line-height:1.24;letter-spacing:-.02em}
      p{color:#d3d9f8;font-size:clamp(12px,1.5cqw,14.5px);line-height:1.55}
      nav[hidden]{display:none}
      nav{display:grid;grid-template-columns:repeat(var(--count,4),minmax(0,1fr));gap:10px;margin-top:10px}
      button{font:inherit;font-size:13px;cursor:pointer;border-radius:14px;color:var(--enhance-text);
        padding:12px 10px;border:1px solid var(--enhance-edge);background:var(--enhance-bg);
        transition:transform .18s cubic-bezier(.2,.8,.2,1),border-color .18s ease,background-color .18s ease,box-shadow .18s ease}
      button:hover,button:focus-visible{border-color:var(--tone);background:color-mix(in srgb,var(--tone) 9%,var(--enhance-bg))}
      svg{vertical-align:middle;color:var(--tone)}
      @container(max-width:490px){nav{grid-template-columns:repeat(2,minmax(0,1fr))}button{padding:8px}p{font-size:12px}}
      @media(max-height:670px){section{padding:14px 18px}h2{margin:4px 0;font-size:19px}p{display:none}button{padding:8px 6px}}
      @media(max-height:500px){:host{display:none}}
      @media(prefers-reduced-motion:no-preference){
        :host([motion]) .stars{animation:travel 32s linear infinite}
        :host([motion]) .spread{animation:enter .34s cubic-bezier(.2,.8,.2,1)}
        @keyframes travel{to{background-position:39px 53px,-89px 71px}}
        @keyframes enter{from{opacity:0;transform:translateY(8px)}}
      }

      /* Compact, cohesive top theme ribbon */
      header{min-height:var(--dream-head,40px);display:flex;gap:8px;align-items:center;padding:0 4px 10px;
        font:600 clamp(14px,1.6cqw,17px)/1.2 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
        color:var(--ink);letter-spacing:.03em}
      header svg{width:18px;height:18px;flex:none;color:var(--spot)}
      header .blossom,:host([skin=sakura]) header .orbit-mark{display:none}
      :host([skin=sakura]) header .blossom{display:block;color:#d6557b}
      header .tag{font-style:normal;font-size:11px;font-weight:500;letter-spacing:.04em;padding:2px 9px;border-radius:999px;
        color:var(--spot);background:color-mix(in srgb,var(--spot) 11%,transparent);
        border:1px solid color-mix(in srgb,var(--spot) 24%,transparent)}
      header .tag:empty{display:none}
      header:after{content:"";flex:0 1 clamp(24px,7cqw,88px);height:1px;margin-left:2px;
        background:linear-gradient(90deg,color-mix(in srgb,var(--spot) 45%,transparent),transparent)}
      :host([compact]) .fx,:host([compact]) .fx b,:host([compact]) .stars{animation-play-state:paused!important}
      :host([compact]) .poster{height:0;overflow:clip;visibility:hidden}

      /* Magazine-grade hero poster card */
      .spread{--line:color-mix(in srgb,var(--spot) 22%,transparent);
        --glass:linear-gradient(180deg,rgba(255,255,255,.88),rgba(255,255,255,.74));
        --glass-border:color-mix(in srgb,var(--spot) 20%,rgba(255,255,255,.85));
        --glass-hover:linear-gradient(180deg,rgba(255,255,255,.96),color-mix(in srgb,var(--spot) 7%,rgba(255,255,255,.9)));
        position:relative;isolation:isolate;overflow:hidden;border-radius:24px;background:var(--paper);color:var(--ink);
        box-shadow:0 1px 2px rgba(0,0,0,.05),0 20px 50px rgba(0,0,0,.11),inset 0 1px 0 rgba(255,255,255,.55)}
      :host([dark]) .spread{
        --glass:linear-gradient(180deg,color-mix(in srgb,var(--paper) 62%,rgba(255,255,255,.11)),color-mix(in srgb,var(--paper) 78%,rgba(10,12,24,.45)));
        --glass-border:color-mix(in srgb,var(--spot) 24%,rgba(255,255,255,.14));
        --glass-hover:linear-gradient(180deg,color-mix(in srgb,var(--spot) 16%,rgba(255,255,255,.08)),color-mix(in srgb,var(--paper) 70%,transparent));
        box-shadow:0 1px 2px rgba(0,0,0,.22),0 24px 60px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.12)}
      .spread:after{content:"";position:absolute;inset:0;border:1px solid var(--line);border-radius:inherit;pointer-events:none;z-index:3}
      .spread .art{overflow:hidden;border-radius:inherit;mask-image:none}
      .art :is(.scene,.veil,.fx,.stars){border-radius:inherit}
      :host([skin]) section{background:transparent;color:var(--ink);min-height:clamp(164px,26cqw,252px);
        display:flex;flex-direction:column;justify-content:center;padding:clamp(22px,3.6cqw,38px) clamp(24px,4.8cqw,52px) clamp(14px,2cqw,24px)}
      :host([skin]) section:before,:host(:not([skin])) .spread section{background:transparent}
      :host([skin]) small{color:var(--spot)}
      :host([skin]) p{color:color-mix(in srgb,var(--ink) 80%,transparent)}
      :host([skin]) :is(p,h2){max-width:56%}
      :host([skin]) section :is(h2,p,small,.signature){width:fit-content}
      .scene,.subject,.veil,.fx{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
      .scene{filter:saturate(1.06)}
      .veil{background:linear-gradient(96deg,var(--paper) 0%,color-mix(in srgb,var(--paper) 93%,transparent) 38%,color-mix(in srgb,var(--paper) 45%,transparent) 64%,transparent 88%)}
      .subject{left:auto;right:2.5%;top:4%;width:40%;height:72%;object-fit:contain;object-position:center bottom;
        filter:drop-shadow(0 12px 24px rgba(15,18,36,.24))}
      .spread .planet{top:34%}
      .lettering{display:none}
      .spread small{display:block;letter-spacing:.08em;opacity:.85}
      .spread small:before{content:"";display:inline-block;width:18px;height:1px;margin-right:8px;vertical-align:middle;background:currentColor;opacity:.7}
      .spread h2{margin-block:8px 8px;font-weight:700;letter-spacing:-.01em}
      .spread p{letter-spacing:.015em}

      /* Frosted-glass quick-action cards */
      .spread nav{position:relative;z-index:2;margin:0;padding:0 clamp(14px,3cqw,28px) clamp(14px,2.4cqw,24px);gap:clamp(8px,1.2cqw,14px)}
      .spread button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;
        min-height:clamp(86px,12cqw,116px);padding:12px 10px;border-radius:16px;
        background:var(--glass);backdrop-filter:blur(16px) saturate(1.25);-webkit-backdrop-filter:blur(16px) saturate(1.25);
        border:1px solid var(--glass-border);color:var(--ink);
        box-shadow:0 4px 16px rgba(0,0,0,.06),inset 0 1px 0 rgba(255,255,255,.65)}
      :host([dark]) .spread button{box-shadow:0 8px 22px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.1)}
      .spread button svg{display:block;flex:none;width:38px;height:38px;padding:9px;margin:0 0 2px;border-radius:12px;
        color:var(--spot);background:color-mix(in srgb,var(--spot) 13%,transparent);
        border:1px solid color-mix(in srgb,var(--spot) 22%,transparent);
        transition:transform .18s ease,background-color .18s ease,border-color .18s ease}
      .spread button span{display:block;max-width:100%;font-size:13.5px;font-weight:600;line-height:1.3;
        white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .spread button em{display:block;max-width:100%;font-style:normal;font-size:11px;line-height:1.35;
        color:color-mix(in srgb,var(--ink) 66%,transparent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .spread button em:empty{display:none}
      .spread button:focus-visible{outline:2px solid var(--spot);outline-offset:-2px}
      @media(hover:hover){
        .spread button:hover{transform:translateY(-2px);background:var(--glass-hover);
          border-color:color-mix(in srgb,var(--spot) 58%,transparent);
          box-shadow:0 10px 24px color-mix(in srgb,var(--spot) 18%,rgba(0,0,0,.08)),inset 0 1px 0 rgba(255,255,255,.5)}
        .spread button:hover svg{transform:scale(1.06);background:color-mix(in srgb,var(--spot) 20%,transparent);
          border-color:color-mix(in srgb,var(--spot) 42%,transparent)}
      }

      @media(min-height:660px){
        @container(min-width:540px){
          .spread section,:host([skin]) .spread section{min-height:clamp(192px,min(28cqw,29vh),310px);
            padding:clamp(26px,3.8cqw,42px) clamp(28px,5.2cqw,56px) clamp(16px,2.2cqw,26px)}
          .spread h2{font-size:clamp(24px,3.5cqw,38px);line-height:1.25}
          .spread p{font-size:clamp(13px,1.45cqw,15.5px)}
          .lettering:not(:empty){display:block;color:var(--spot);
            font:italic 600 clamp(18px,2.5cqw,30px)/1.2 "Segoe Script","Lucida Handwriting","Brush Script MT",cursive;
            transform:rotate(-2.5deg);transform-origin:left;margin:0 0 8px;width:fit-content;opacity:.92}
          .lettering:not(:empty) + small{display:none}
        }
      }

      /* Per-theme signature aesthetics */
      /* 1. Sakura: soft rose-silk editorial + seamlessly blended kimono portrait */
      :host([skin=sakura]) .spread{background:linear-gradient(125deg,#fff7f9 0%,#fdeef3 55%,#f9dce6 100%);
        box-shadow:0 2px 6px rgba(176,72,108,.07),0 20px 52px rgba(176,72,108,.13),inset 0 1px 0 rgba(255,255,255,.9)}
      :host([skin=sakura]) .veil{background:linear-gradient(96deg,#fff7f9f5 0%,#fdecf2eb 36%,#fce4ec85 60%,transparent 86%)}
      :host([skin=sakura]) h2{font-family:Georgia,"Songti SC","STSong",serif;color:#4a2031}
      :host([skin=sakura]) .lettering{color:#d15078;text-shadow:0 2px 12px rgba(209,80,120,.18)}
      :host([skin=sakura]) .spread button svg{border-radius:50%;background:linear-gradient(135deg,#ffe4ee,#ffd2e2);color:#c43f6a;border-color:#f3a8c280}
      :host([skin=sakura][portrait]) .spread .subject{left:auto;right:0;top:0;width:47%;height:100%;object-fit:cover;
        object-position:50% 16%;transform:none;border:none;box-shadow:none;filter:saturate(1.04) contrast(1.02);
        -webkit-mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.45) 18%,#000 42%,#000 100%);
        mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.45) 18%,#000 42%,#000 100%)}
      :host([skin=sakura][portrait]) .fx{right:38%}

      /* 2. Wealth: festive warm parchment-gold & imperial vermilion */
      :host([skin=wealth]) .spread{background:linear-gradient(120deg,#fff9e8 0%,#ffefc9 55%,#ffe2a6 100%);
        box-shadow:0 2px 6px rgba(180,68,20,.08),0 20px 50px rgba(180,68,20,.14),inset 0 0 0 1px rgba(217,155,38,.35)}
      :host([skin=wealth]) .veil{background:linear-gradient(96deg,#fff8e6f7 0%,#ffefc9e8 40%,#ffe4aa66 66%,transparent 88%)}
      :host([skin=wealth]) h2{font-family:"Songti SC","STSong",Georgia,serif;color:#7c190f;text-shadow:0 1px 0 rgba(255,244,210,.9)}
      :host([skin=wealth]) .spread button svg{border-radius:10px;background:linear-gradient(135deg,#fff0cc,#ffd996);color:#b92416;border-color:#d99b2666}

      /* 3. Forest: serene editorial sage-milk paper */
      :host([skin=forest]) .spread{background:linear-gradient(125deg,#f6f9f1 0%,#e9f1e2 60%,#dde9d4 100%)}
      :host([skin=forest]) .veil{background:linear-gradient(96deg,#f5f8f0f6 0%,#e9f1e2ea 40%,#dfebd566 66%,transparent 88%)}
      :host([skin=forest]) h2{font-family:Georgia,"Songti SC",serif;color:#1d3524}
      :host([skin=forest]) .spread button svg{background:linear-gradient(135deg,#e4f2e6,#cfe7d3);color:#2f683a;border-color:#7fb08855}

      /* 4. Cyberpunk: deep midnight indigo + dual cyan/magenta neon HUD */
      :host([skin=cyberpunk]) .spread{background:linear-gradient(125deg,#080c21 0%,#121536 58%,#1a123a 100%);
        box-shadow:0 2px 8px rgba(0,0,0,.35),0 24px 60px rgba(8,14,42,.55),inset 0 1px 0 rgba(56,242,230,.22)}
      :host([skin=cyberpunk]) .veil{background:linear-gradient(96deg,#080d22f5 0%,#0f1434e0 38%,#14153a60 66%,transparent 90%)}
      :host([skin=cyberpunk]) .lettering{font-family:ui-monospace,Consolas,monospace;font-style:normal;font-size:clamp(12px,1.5cqw,16px);
        letter-spacing:.26em;text-transform:uppercase;transform:none;color:#38f2e6}
      :host([skin=cyberpunk]) h2{font-family:ui-monospace,Consolas,monospace;letter-spacing:.03em;color:#f0fdff;text-shadow:0 0 24px rgba(56,242,230,.45)}
      :host([skin=cyberpunk]) .art:before{content:"";position:absolute;z-index:2;inset:14px auto auto 14px;width:18px;height:18px;
        border-top:2px solid #38f2e688;border-left:2px solid #38f2e688;border-radius:4px 0 0 0;pointer-events:none}
      :host([skin=cyberpunk]) .spread button svg{background:linear-gradient(135deg,rgba(56,242,230,.18),rgba(168,85,247,.16));
        color:#5ffbf1;border-color:rgba(56,242,230,.32)}

      /* 5. Black-Gold: obsidian stage spotlight + champagne gold foil */
      :host([skin=black-gold]) .spread{background:linear-gradient(120deg,#121014 0%,#1f1916 58%,#292019 100%);
        box-shadow:0 2px 8px rgba(0,0,0,.45),0 24px 60px rgba(0,0,0,.58),inset 0 1px 0 rgba(232,185,106,.24)}
      :host([skin=black-gold]) .veil{background:linear-gradient(98deg,#111014fa 0%,#1c1614eb 38%,#1b161458 68%,#150f0c66 100%)}
      :host([skin=black-gold]) h2{font-family:"STSong","Songti SC",Georgia,serif;letter-spacing:.04em;
        background:linear-gradient(135deg,#fff6da 0%,#f1c67a 52%,#d69a43 100%);-webkit-background-clip:text;color:transparent}
      :host([skin=black-gold]) .spread p{font:italic clamp(13px,1.5cqw,16px)/1.5 Georgia,serif;color:#e0c39a}
      :host([skin=black-gold]) .art:before{content:"";position:absolute;z-index:2;inset:8% auto 14% 2%;
        width:12px;border-left:1px solid #e4b66c55;border-block:1px solid #e4b66c55;pointer-events:none}
      :host([skin=black-gold]) .spread button svg{background:linear-gradient(135deg,rgba(232,185,106,.18),rgba(232,185,106,.06));
        color:#f1c67a;border-color:rgba(232,185,106,.32);stroke-width:1.6}

      /* 6. Galaxy: electric twilight indigo-violet nebula */
      :host([skin=galaxy]) .spread{background:linear-gradient(125deg,#0d1029 0%,#1a1645 56%,#271856 100%);
        box-shadow:0 2px 8px rgba(0,0,0,.35),0 24px 60px rgba(24,16,66,.55),inset 0 1px 0 rgba(168,148,255,.24)}
      :host([skin=galaxy]) .veil{background:linear-gradient(96deg,#0d1029f5 0%,#181542e0 38%,#21174e55 66%,transparent 90%)}
      :host([skin=galaxy]) .spread button svg{background:linear-gradient(135deg,rgba(155,138,255,.22),rgba(116,214,255,.16));
        color:#b5a8ff;border-color:rgba(155,138,255,.35)}

      /* 7. Inspiration: bright cheerful cream-mint pastel + multi-color card badges */
      :host([skin=inspiration]) .spread{background:linear-gradient(125deg,#fffcf2 0%,#f0fbf7 58%,#e7f7f2 100%)}
      :host([skin=inspiration]) .veil{background:linear-gradient(96deg,#fffcf2f5 0%,#f2fbf7ea 40%,#e8f7f260 66%,transparent 88%)}
      :host([skin=inspiration]) .spread button:nth-child(1) svg{background:#dcfce7;color:#0f8a65;border-color:#86efac}
      :host([skin=inspiration]) .spread button:nth-child(2) svg{background:#ffedd5;color:#d95d24;border-color:#fdba74}
      :host([skin=inspiration]) .spread button:nth-child(3) svg{background:#e0f2fe;color:#0284c7;border-color:#7dd3fc}
      :host([skin=inspiration]) .spread button:nth-child(4) svg{background:#fef3c7;color:#b45309;border-color:#fcd34d}

      /* 8. Capybara: cozy latte-cream café */
      :host([skin=capybara]) .spread{background:linear-gradient(125deg,#fef6e8 0%,#fae9cf 60%,#f5dcb8 100%)}
      :host([skin=capybara]) .veil{background:linear-gradient(96deg,#fef6e8f6 0%,#fae9cfe8 40%,#f4dab560 66%,transparent 88%)}
      :host([skin=capybara]) .subject{image-rendering:pixelated}
      :host([skin=capybara]) .spread button svg{background:linear-gradient(135deg,#fde9cc,#f7d3a4);color:#9f471e;border-color:#d98b5466}

      /* Custom skin */
      :host([skin=custom]) section{background:color-mix(in srgb,var(--paper) 82%,transparent)}
      :host([skin=custom]) section :is(h2,p,small){background:transparent}
      :host([skin=custom]) .veil{background:linear-gradient(90deg,var(--paper) 40%,transparent 85%)}
      :host([skin=custom]) p{display:-webkit-box}

      /* Ambient theme particle effects */
      .fx{overflow:hidden;pointer-events:none;z-index:1}
      .fx b{position:absolute;left:var(--x);top:var(--y);width:9px;height:9px;background:#fff0bc;
        clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);
        animation:glint 3s ease-in-out infinite alternate;animation-delay:var(--delay)!important}
      :host([skin=sakura]) b{background:#ff9eb8;border-radius:80% 0;clip-path:none;animation:petal 7s linear infinite}
      :host([skin=galaxy]) b{width:56px;height:1px;clip-path:none;background:linear-gradient(90deg,#c8bfff,transparent);animation:comet 6s linear infinite}
      :host([skin=wealth]) b{border-radius:50%;border:2px solid #f4b632;clip-path:none;box-shadow:0 0 8px #ffe494}
      :host([skin=forest]) b{width:80px;height:180%;top:-40%;clip-path:none;background:#fffbd428;filter:blur(12px);animation:sway 7s ease-in-out infinite alternate}
      :host([skin=cyberpunk]) b{width:76px;height:1px;background:#4ef9ee;box-shadow:0 0 8px #38f2e6;clip-path:none;animation:scan 4s linear infinite}
      :host([skin=black-gold]) .fx{left:50%;width:50%;background:linear-gradient(110deg,transparent 43%,#ffe19a26 50%,transparent 56%) 130% 0/300% 100%;animation:shine 7s infinite}
      :host([skin=inspiration]) b{background:#f59e0b;width:13px;height:13px;animation:bounce 2.8s infinite}
      :host([skin=capybara]) b{left:84%;top:64%;clip-path:none;width:4px;height:10px;background:#fff9;animation:steam 3s infinite}
      :host([skin=capybara]) .subject{animation:type 1.3s steps(2) infinite}
      :host(:not([motion])) .art *{animation:none!important}
      @media(prefers-reduced-motion:reduce){.art *{animation:none!important}}
      @keyframes glint{from{opacity:.2;transform:scale(.4)}to{transform:scale(1.25) rotate(90deg)}}
      @keyframes petal{from{top:-8%;transform:translateX(30px)}to{top:110%;transform:translateX(-50px) rotate(270deg)}}
      @keyframes comet{from{opacity:0;transform:rotate(-25deg) translateX(120px)}25%{opacity:1}50%,to{opacity:0;transform:rotate(-25deg) translateX(-150px)}}
      @keyframes sway{from{transform:skew(-19deg)}to{transform:skew(-34deg)}}
      @keyframes scan{from{top:0;opacity:0}40%{opacity:1}to{top:100%;opacity:0}}
      @keyframes shine{60%,to{background-position:-45% 0}}
      @keyframes bounce{40%{transform:translateY(-8px) rotate(32deg)}}
      @keyframes steam{to{transform:translate(10px,-42px);opacity:0}}
      @keyframes type{25%,75%{transform:translateY(1px)}}

      /* Layout variants (custom templates) */
      :host([layout=right]) section{align-items:flex-end;text-align:right}
      :host([layout=right]) .subject{left:3%;right:auto}
      :host([layout=right]) .veil{transform:scaleX(-1)}
      :host([layout=right]) .planet{left:7%;right:auto}
      :host([layout=center]) section{text-align:center;align-items:center}
      :host([layout=center]) .subject{left:30%;right:auto}
      :host([layout=center]) .veil{background:var(--paper);opacity:.84}
      :host([layout=wide]) section{justify-content:end;padding-block:22px;min-height:clamp(185px,34cqw,280px)}
      :host([layout=wide]) .subject{width:46%;right:2%;object-position:bottom}

      @media(max-height:700px){
        :host([skin]) .spread section{min-height:132px;padding-block:16px 14px}
        .spread h2{font-size:clamp(18px,3.2cqw,26px);margin-block:5px}
        .spread button{min-height:72px;padding:8px 6px}
        .spread button svg{width:30px;height:30px;padding:6px}
      }
      @container(max-width:490px){
        .spread small:before{display:none}
        .spread small{font-size:10px;letter-spacing:0}
        .spread nav{gap:6px;padding:0 10px 10px}
        .spread button{min-height:74px;padding:8px 6px}
        .spread button span{font-size:12px}
        .spread button em{display:none}
      }
      small,.signature{max-width:60%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      .signature:not(:empty){margin-top:8px;font:italic 13px Georgia,serif;opacity:.85}
      .prompt:not(:empty){margin:8px 4px 0;color:var(--enhance-muted);font-size:12px;overflow-wrap:anywhere}
      .art .fx[data-effect]:not([data-effect=auto]) b{background:var(--spot);width:10px;height:10px;clip-path:none;border:none;border-radius:50%;filter:none;box-shadow:none;left:var(--x);top:var(--y)}
      .art .fx[data-effect=petal] b{animation:petal 6s linear infinite;border-radius:100% 0!important;background:#ff9fbe!important}
      .art .fx[data-effect=glint] b{animation:glint 4s infinite alternate;box-shadow:0 0 10px var(--spot)!important}
      .art .fx[data-effect=comet] b{animation:comet 5s linear infinite}
      .art .fx[data-effect=bounce] b{animation:bounce 3s infinite;clip-path:polygon(50% 0,64% 35%,100% 50%,64% 65%,50% 100%,36% 65%,0 50%,36% 35%)!important}
      .art .fx[data-effect=shine]{background:linear-gradient(110deg,transparent 44%,#ffffff66,transparent 56%) 130% 0/300% 100%;animation:shine 5s infinite}
      .fx[data-effect=shine] b{display:none}
      :host([motion]) .fx,:host([motion]) .fx b{animation-duration:var(--cycle)!important}
      :host([paused]) *{animation-play-state:paused!important}
      :host(:not([motion])) .fx,:host(:not([motion])) .fx b{animation:none!important}
      @media(prefers-reduced-motion:reduce){.fx,.fx b{animation:none!important}}
    </style>
    <header><svg class="blossom" aria-hidden="true" viewBox="0 0 32 32" fill="#f9c5cd" stroke="currentColor">
      <path d="M16 13C9 8 10 3 14 2l2 2 2-2c4 1 5 6-2 11ZM19 15C22 7 28 7 30 10l-1 2 2 2c0 4-6 6-12 1ZM18 19C26 19 28 24 26 27l-3-.4-1 3C18 31 14 27 18 19ZM14 19C18 27 14 31 10 30l-1-3-3 .4C4 24 6 19 14 19ZM13 15C7 20 1 18 1 14l2-2-1-2C4 7 10 7 13 15Z"/>
      <circle cx="16" cy="16" r="3" fill="#ffedbb"/></svg>
      <svg class="orbit-mark" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5">
      <circle cx="16" cy="16" r="10"/><ellipse cx="16" cy="16" rx="16" ry="4" transform="rotate(-32 16 16)"/>
      <path fill="currentColor" stroke="none" d="M24 0l1.6 4.4L30 6l-4.4 1.6L24 12l-1.6-4.4L18 6l4.4-1.6Z"/></svg><span></span><i class="tag"></i></header>
    <div class="poster"><div class="spread"><div class="art" aria-hidden="true"><img class="scene" hidden alt=""><div class="veil" hidden></div><img class="subject" hidden alt=""><div class="fx" hidden></div><div class="planet"></div><div class="stars"></div></div>
    <section><div class="lettering" aria-hidden="true"></div><small></small><h2></h2><p></p><div class="signature"></div>
    </section><nav aria-label="快捷起草"></nav></div><div class="prompt"></div></div>`;
  const select = selector => shadow.querySelector(selector);
  const style = document.createElement('style');
  style.textContent = `
    #t3code-dream-space { margin:0 auto clamp(10px,1.4vh,16px); }
    @media(max-height:500px) { #t3code-dream-space { display:none; } }
    [data-t3-dream] [data-chat-composer-main-surface] {
      border-radius:18px;box-shadow:0 0 0 1px color-mix(in srgb,var(--t3-dream-ink) 22%,transparent),
        0 10px 30px color-mix(in srgb,var(--t3-dream-ink) 10%,transparent)
    }
    /* The native empty draft reserves half the viewport before its editor.
       Center the whole composition instead, leaving the editor in normal flow. */
    @media(min-height:501px) {
      #root [data-chat-composer-overlay]:has(#t3code-dream-space)::before,
      #root [data-chat-composer-overlay]:has(#t3code-dream-space)::after {
        content:"";flex:1 1 0!important;min-height:0;pointer-events:none;
      }
      #root [data-chat-composer-stack]:has(> #t3code-dream-space) {
        --chat-content-max-width:72rem;--dream-head:40px;
        max-width:var(--chat-content-max-width);
      }
      #root:has([data-thread-details-panel="inline"]) [data-chat-composer-stack]:has(> #t3code-dream-space) {
        --dream-head:44px;
      }
      #root [data-chat-composer-stack]:has(> #t3code-dream-space) > div.absolute:has([data-draft-project-trigger]) {
        inset:0 0 auto auto;top:0;
        max-width:46%;z-index:2;
      }
      #root [data-chat-composer-stack]:has(> #t3code-dream-space) > div.absolute:has(h1):not(:has([data-draft-project-trigger])) {
        position:relative;inset:auto;
      }
      #root [data-chat-composer-stack]:has(> #t3code-dream-space) p:has([data-draft-project-trigger]) {
        margin:0;justify-content:flex-end;
      }
      #root [data-chat-composer-overlay]:has(#t3code-dream-space) > .chat-composer-lane {
        padding-inline:clamp(14px,3vw,42px);
      }
    }
    @media(max-height:740px) {
      #root [data-chat-composer-stack]:has(> #t3code-dream-space) {--dream-head:36px}
    }
    #root :is([data-t3-dream="draft"],[data-t3-dream="conversation"]) [data-chat-composer-main-surface] {
      background:color-mix(in srgb,var(--dream-card) 90%,transparent)!important;
      backdrop-filter:blur(16px) saturate(1.2);-webkit-backdrop-filter:blur(16px) saturate(1.2);
      border:1px solid var(--dream-edge);border-radius:18px;
      box-shadow:0 2px 6px rgba(0,0,0,.05),0 14px 36px rgba(0,0,0,.08);
      transition:border-color .18s ease,box-shadow .18s ease;
    }
    #root :is([data-t3-dream="draft"],[data-t3-dream="conversation"]) [data-chat-composer-main-surface]:focus-within {
      border-color:color-mix(in srgb,var(--dream-spot) 70%,transparent);
      box-shadow:0 0 0 3px color-mix(in srgb,var(--dream-spot) 15%,transparent),0 14px 36px rgba(0,0,0,.1);
    }
    #root :is([data-t3-dream="draft"],[data-t3-dream="conversation"]) :is([data-chat-composer-body],[data-chat-composer-surface],[data-chat-composer-footer]) {
      background:transparent!important;
    }
    [data-t3-dream-anchor] { position:relative!important; isolation:isolate; }
  `;
  // Keep one continuous canvas behind the shell even when switching threads
  // temporarily unmounts the composer. Only clear the host's layout surfaces.
  const backdrop = document.createElement('style');
  let lastScene;
  function syncBackground() {
    const config = read();
    if (!config.enabled) {
      backdrop.remove();
      lastScene = null;
      return;
    }
    const t = catalog.get(config.template);
    const gold = config.template === 'black-gold';
    const paper = config.color || (gold ? '#111114' : t?.base || '#151933');
    const ink = studio.readable(paper,config.ink || t?.ink || '#efedff');
    const spot = studio.readable(paper,config.accent || t?.accent || '#c2b4ff');
    const dark = studio.readable(paper,'#ffffff') === '#ffffff';
    // The small landscape illustration belongs inside the poster. The shell
    // uses scalable lighting, except when the user explicitly chose a photo.
    const scene = config.bg ? 'linear-gradient(var(--dream-mask),var(--dream-mask)),url("' + config.bg + '")'
      : gold ? 'radial-gradient(ellipse 68% 48% at 86% 8%,#d49a482c,transparent 56%),radial-gradient(ellipse 52% 48% at 14% 94%,#9750441c,transparent 54%)'
      : 'radial-gradient(ellipse 70% 50% at 88% 4%,color-mix(in srgb,var(--dream-spot) 16%,transparent),transparent 58%),radial-gradient(ellipse 56% 48% at 14% 96%,color-mix(in srgb,var(--dream-spot) 10%,transparent),transparent 56%)';
    const chatScene = config.bg ? scene
      : t?.bg ? `${scene},linear-gradient(color-mix(in srgb,var(--dream-surface) ${dark ? '84%' : '86%'},transparent),color-mix(in srgb,var(--dream-surface) ${dark ? '88%' : '90%'},transparent)),url("${t.bg}")`
      : scene;
    const key = paper + ink + spot + scene + chatScene;
    if (key === lastScene) return;
    lastScene = key;
    backdrop.textContent = `
      #root {
        --dream-surface:${paper};--dream-ink:${ink};--dream-spot:${spot};
        --dream-mask:color-mix(in srgb,var(--dream-surface) ${dark ? '68%' : '74%'},transparent);
        --dream-card:color-mix(in srgb,var(--dream-surface) ${dark ? '93%,white' : '34%,white'});
        --dream-edge:color-mix(in srgb,var(--dream-spot) ${dark ? '24%' : '20%'},var(--dream-surface));
        --dream-muted:color-mix(in srgb,var(--dream-ink) 74%,var(--dream-surface));
        --dream-hover:color-mix(in srgb,var(--dream-spot) 11%,var(--dream-card));
        --app-chrome-background:var(--dream-surface);--toolbar-background:var(--dream-surface);
        --toolbar-foreground:var(--dream-ink);--toolbar-border:var(--dream-edge);
        --sidebar:color-mix(in srgb,var(--dream-surface) ${dark ? '96%,black' : '82%,white'});
        --sidebar-foreground:var(--dream-ink);--sidebar-muted-foreground:var(--dream-muted);
        --sidebar-row-active:var(--dream-hover);--sidebar-row-selected:var(--dream-hover);
        --sidebar-row-hover:var(--dream-hover);--sidebar-control-surface:var(--dream-card);
        --sidebar-border:var(--dream-edge);--sidebar-stage-fade:var(--dream-surface);
        --sidebar-accent:var(--dream-hover);--sidebar-accent-foreground:var(--dream-ink);
        background:${scene},var(--dream-surface) !important;
        background-size:cover!important;background-position:center!important;background-attachment:fixed!important;
        min-height:100dvh;
      }
      #root:not(:has(#t3code-dream-space)) {
        background:${chatScene},var(--dream-surface) !important;
        background-size:cover!important;background-position:center!important;background-attachment:fixed!important;
      }
      /* T3 computes these aliases on :root and again on [data-app-sidebar].
         Changing --foreground below those nodes leaves inherited text stale. */
      #root,
      #root :is([data-app-sidebar],[data-slot="sidebar"],[data-slot="sidebar-inner"],[data-chat-header],
        [data-thread-details-card],[data-slot="composer-host"],[data-chat-composer-stack],
        [data-chat-composer-overlay],div:has(> [data-inline] > h1),div:has(> h1 + p [data-draft-project-trigger])) {
        color-scheme:${dark ? 'dark' : 'light'};color:var(--dream-ink);
        --background:var(--dream-surface);--foreground:var(--dream-ink);--muted-foreground:var(--dream-muted);
        --card:var(--dream-card);--card-foreground:var(--dream-ink);--surface-raised:var(--dream-card);
        --popover:var(--dream-card);--popover-foreground:var(--dream-ink);--muted:var(--dream-hover);
        --accent:var(--dream-hover);--accent-foreground:var(--dream-ink);--border:var(--dream-edge);
        --primary:var(--dream-spot);--primary-foreground:var(--dream-surface);--ring:var(--dream-spot);
        --contrast-foreground:var(--dream-ink);--contrast-card-foreground:var(--dream-ink);
        --contrast-popover-foreground:var(--dream-ink);--contrast-message-foreground:var(--dream-ink);
        --contrast-sidebar-foreground:var(--dream-ink);--contrast-sidebar-muted-foreground:var(--dream-muted);
        --contrast-muted-foreground:var(--dream-muted);--contrast-secondary-label:var(--dream-muted);
        --contrast-placeholder:var(--dream-muted);--contrast-icon-muted:var(--dream-muted);
        --contrast-toolbar-foreground:var(--dream-ink);--contrast-toolbar-control-foreground:var(--dream-ink);
        --contrast-secondary-foreground:var(--dream-ink);--contrast-accent-foreground:var(--dream-ink);
        --contrast-border:var(--dream-edge);--contrast-toolbar-border:var(--dream-edge);
        --contrast-sidebar-border:var(--dream-edge);--contrast-sidebar-row-hover:var(--dream-hover);
        --contrast-sidebar-row-active:var(--dream-hover);--contrast-sidebar-row-selected:var(--dream-hover);
        --contrast-accent:var(--dream-hover);--contrast-input:var(--dream-edge);--contrast-ring:var(--dream-spot);
        --toolbar-control:var(--dream-card);--toolbar-control-hover:var(--dream-hover);
        --toolbar-control-foreground:var(--dream-ink);--placeholder:var(--dream-muted);
        --icon-muted:var(--dream-muted);--secondary-label:var(--dream-muted);
        --color-foreground:var(--dream-ink);--color-muted-foreground:var(--dream-muted);
        --color-background:var(--dream-surface);--color-card:var(--dream-card);--color-card-foreground:var(--dream-ink);
        --color-popover:var(--dream-card);--color-popover-foreground:var(--dream-ink);
        --color-muted:var(--dream-hover);--color-secondary:var(--dream-hover);--color-secondary-foreground:var(--dream-ink);
        --color-accent:var(--dream-hover);--color-accent-foreground:var(--dream-ink);--color-border:var(--dream-edge);
        --secondary:var(--dream-hover);--secondary-foreground:var(--dream-ink);
        --chat-composer-glass-surface:var(--dream-card)!important;--chat-composer-outline:var(--dream-edge)!important;
      }
      /* Keep user message bubbles legible when app light/dark mode differs from the active theme. */
      #root [data-message-role="user"] {
        color:var(--dream-ink)!important;
      }
      #root [data-message-role="user"] :is([class*="bg-"],[class*="rounded-2xl"],[class*="rounded-3xl"],[class*="rounded-xl"]) {
        background:color-mix(in srgb,var(--dream-spot) ${dark ? '18%' : '11%'},var(--dream-card))!important;
        border-color:var(--dream-edge)!important;
        color:var(--dream-ink)!important;
      }
      #root [data-message-role="user"] :is(p,span,div,li,code,pre,a) {
        color:var(--dream-ink)!important;
      }
      /* Keep sidebar switches & footer icon toggles legible without blinding white fills. */
      #root [data-app-sidebar] :is([role="switch"],[data-slot="switch"]) {
        background:color-mix(in srgb,var(--dream-spot) 28%,var(--dream-card))!important;
        border:1px solid var(--dream-edge)!important;
      }
      #root [data-app-sidebar] :is([role="switch"],[data-slot="switch"]) > span {
        background:var(--dream-spot)!important;
        color:var(--dream-surface)!important;
      }
      #root :is([data-chat-header],[data-app-sidebar],[data-thread-details-card],
        [data-chat-composer-stack]) :is(.text-foreground,.text-card-foreground,.text-sidebar-foreground,[contenteditable=true]):not([role="switch"]):not([data-state="checked"]):not([data-slot="sidebar-footer"] button *) {
        color:var(--dream-ink)!important;
      }
      #root :is([data-chat-header],[data-app-sidebar],[data-thread-details-card],
        [data-chat-composer-stack]) :is(.text-muted-foreground,.text-secondary-label,.text-icon-muted,.text-placeholder) {
        color:var(--dream-muted)!important;
      }
      #root [data-chat-composer-form] :is(input,textarea)::placeholder {
        color:var(--dream-muted);opacity:1;
      }
      #root :is(#t3code-enhance-dashboard-entry,#t3code-enhance-session-usage) {
        --enhance-surface:var(--dream-card);--enhance-card:var(--dream-hover);--enhance-card-hover:var(--dream-hover);
        --enhance-accent:var(--dream-spot);--enhance-text:var(--dream-ink);--enhance-muted:var(--dream-muted);
        --enhance-fill:var(--dream-hover);--enhance-edge:var(--dream-edge);--enhance-border:var(--dream-edge);
      }
      #root :is([data-slot="sidebar-wrapper"],[data-slot="sidebar-inset"],[data-slot="sidebar"],
        [data-slot="sidebar-container"],[data-workspace-area="conversation"],.messages-timeline-scroll,
        div:has([data-slot="sidebar-wrapper"]),div:has([data-workspace-area="conversation"]),
        div:has([data-chat-composer-overlay]),div:has(.messages-timeline-scroll)) {
        background:transparent!important;
      }
      #root :is([data-slot="sidebar-inner"],[data-chat-header],[data-thread-details-card]) {
        background:color-mix(in srgb,var(--dream-surface) 84%,transparent)!important;
      }
      #root [data-slot="sidebar-inner"] {
        border-right:1px solid var(--dream-edge);
      }
      #root [data-thread-details-card] {
        background:var(--dream-card)!important;border-color:var(--dream-edge)!important;
      }
      #root [data-slot="composer-host"] {background:transparent!important}
      @media(min-height:501px) {
        #root:has(#t3code-dream-space) [data-inline] > h1:has([data-draft-project-trigger]) > span:first-child:not(:has([data-draft-project-trigger])),
        #root:has(#t3code-dream-space) h1:has(+ p [data-draft-project-trigger]):not(:has(button,a)) {display:none}
        #root:has(#t3code-dream-space) [data-draft-project-trigger] {
          font-size:12.5px;color:var(--dream-ink);background:var(--dream-card);border:1px solid var(--dream-edge);
          padding:4px 12px;border-radius:999px;max-width:100%;
          box-shadow:0 2px 8px rgba(0,0,0,.05);
        }
      }
    `;
    if (!backdrop.isConnected) document.head.append(backdrop);
  }
  let current, props, decorated, lastValue, lastMinute;
  const tools=createWorkspaceTools();
  const icons=[
    'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
    'M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 6 6',
    'M4 7h16M8 4l-2 3v8a6 6 0 0 0 12 0V7l-2-3M3 12h3m12 0h3M12 11v9',
    'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
    'M4 5l7 7-7 7M12 19h8',
    'M5 3h10l4 4v14H5ZM9 11h6M9 15h6',
  ];
  const project=()=>typeof props?.projectName==='string'?props.projectName:'';
  const expand=config=>tools.variables(config,project());
  function insert(prompt) {
    const editor=current?.querySelector('[data-testid="composer-editor"][contenteditable="true"],.tiptap[contenteditable="true"]');
    if (!editor || !host.isConnected || !prompt) return;
    editor.focus();
    const selection=window.getSelection();
    if (!selection)return;
    const end=editor.lastElementChild?.matches('p')?editor.lastElementChild:editor;
    selection.collapse(end,end.childNodes.length);
    document.execCommand('insertText',false,(editor.textContent.trim()?' ':'')+expand(read())(prompt));
  }
  function updateText(config,target) {
    const find=q=>target.shadowRoot.querySelector(q);
    const t=catalog.get(config.template), format=expand(config);
    find('h2').textContent=format(config.title||t?.title||'今天，想创造点什么？');
    find('p').textContent=format(config.subtitle||t?.subtitle||'从一个想法出发，把它变成现实。');
    find('.signature').textContent=format(config.signature);
    find('.prompt').textContent=target===host?format(config.placeholder):'';
    find('header span').textContent=t?.label||'星轨';
    find('header .tag').textContent=t?.tag||'';
    find('.lettering').textContent=t?.lettering||'';
    find('small').textContent=[format('{时间问候}'),config.nickname,format('{当前时间}')].filter(Boolean).join('　/　');
    const nav=find('nav'),items=tools.cards(config).filter(c=>!c.hidden);
    nav.hidden=!items.length;
    nav.style.setProperty('--count',items.length>4?3:Math.max(1,items.length));
    while(nav.children.length>items.length)nav.lastChild.remove();
    items.forEach((card,i)=>{
      let b=nav.children[i];
      if(!b){
        b=document.createElement('button');
        b.type='button';
        b.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path/></svg><span></span><em></em>';
        nav.append(b);
      }
      b.querySelector('path').setAttribute('d',icons[card.icon]);
      b.querySelector('span').textContent=format(card.title);
      b.querySelector('em').textContent=format(card.subtitle);
      b.title=format(card.prompt);
      b.disabled=target!==host||!card.prompt.trim();
      b.onclick=()=>insert(card.prompt);
    });
  }
  let lastProject, observedStack;
  // Measure the full illustration even while folded so expanding the editor
  // cannot cause a resize loop. Keep the native project picker and form usable.
  const fit = new ResizeObserver(() => {
    const overlay = observedStack?.closest('[data-chat-composer-overlay]');
    if (!overlay?.clientHeight || !host.isConnected) return;
    const poster = select('.poster');
    const available = overlay.clientHeight - observedStack.offsetHeight + poster.offsetHeight;
    const required = select('.spread').offsetHeight + select('.prompt').offsetHeight + 12;
    host.toggleAttribute('compact', available < required);
  });
  function releaseArt(target){
    if (target === host) {
      fit.disconnect();
      observedStack = null;
      host.removeAttribute('compact');
    }
    target.remove();
    for(const img of target.shadowRoot.querySelectorAll('img')){
      img.onerror=null;
      img.removeAttribute('src');
      img.hidden=true;
    }
  }
  function detach() {
    releaseArt(host);
    releaseKeepsake();
    style.remove();
    if (decorated) {
      decorated.removeAttribute('data-t3-dream');
      decorated.style.removeProperty('--t3-dream-ink');
      decorated.style.removeProperty('--t3-dream-radius');
      decorated = null;
    }
    lastValue = null;
  }
  const keepsake = document.createElement('aside');
  keepsake.id = 't3code-dream-keepsake';
  keepsake.setAttribute('aria-label', '主题装饰小卡');
  const keepShadow = keepsake.attachShadow({ mode: 'open' });
  keepShadow.innerHTML = `
    <style>
      :host{position:absolute;right:20px;bottom:122px;z-index:24;pointer-events:auto;
        font:11px/1.25 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
      :host([fixed]){position:fixed;right:22px;bottom:124px}
      *{box-sizing:border-box}
      button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;
        transition:transform .2s cubic-bezier(.2,.8,.2,1),opacity .2s ease,box-shadow .2s ease}
      .card{width:84px;padding:7px 7px 7px;border-radius:16px;
        background:color-mix(in srgb,var(--paper,#151933) 76%,transparent);
        backdrop-filter:blur(14px) saturate(1.25);-webkit-backdrop-filter:blur(14px) saturate(1.25);
        border:1px solid color-mix(in srgb,var(--spot,#c2b4ff) 32%,rgba(255,255,255,.16));
        color:var(--ink,#fff);box-shadow:0 10px 28px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.22)}
      :host(:not([dark])) .card{background:rgba(255,255,255,.84);
        border-color:color-mix(in srgb,var(--spot,#b53862) 26%,rgba(255,255,255,.9));
        box-shadow:0 8px 24px rgba(0,0,0,.1),inset 0 1px 0 rgba(255,255,255,.95)}
      .card img{display:block;width:100%;height:68px;object-fit:contain;object-position:center bottom;
        pointer-events:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.18))}
      .card span{display:block;max-width:100%;margin-top:5px;font-size:10.5px;font-weight:600;letter-spacing:.02em;
        opacity:.86;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      :host([portrait]) .card{width:88px;padding:5px 5px 14px;border-radius:7px;background:#fffdf9;
        border:1px solid rgba(181,56,98,.2);transform:rotate(2.5deg);color:#5c283c;
        box-shadow:0 10px 26px rgba(120,42,72,.22),0 1px 3px rgba(0,0,0,.08)}
      :host([portrait]) .card img{height:88px;object-fit:cover;object-position:50% 16%;border-radius:3px;filter:none}
      :host([portrait]) .card span{margin-top:6px;font:italic 600 10.5px/1 Georgia,"Songti SC",serif;color:#a13a5e}
      :host([skin=capybara]) .card img{image-rendering:pixelated}
      .card:hover,.card:focus-visible{transform:translateY(-3px) rotate(0deg) scale(1.04);
        box-shadow:0 14px 32px color-mix(in srgb,var(--spot,#b53862) 26%,rgba(0,0,0,.22))}
      .pill{display:none;width:34px;height:34px;border-radius:50%;align-items:center;justify-content:center;font-size:15px;
        background:color-mix(in srgb,var(--paper,#151933) 86%,transparent);color:var(--spot,#c2b4ff);
        backdrop-filter:blur(12px);border:1px solid color-mix(in srgb,var(--spot,#c2b4ff) 38%,transparent);
        box-shadow:0 6px 18px rgba(0,0,0,.18)}
      :host(:not([dark])) .pill{background:rgba(255,255,255,.88)}
      .pill:hover,.pill:focus-visible{transform:scale(1.08)}
      .alpha{position:absolute;top:-9px;right:-8px;z-index:2;padding:2px 6px;border-radius:999px;font-size:9.5px;font-weight:650;
        background:color-mix(in srgb,var(--paper,#151933) 90%,transparent);color:var(--spot,#c2b4ff);
        border:1px solid color-mix(in srgb,var(--spot,#c2b4ff) 42%,transparent);box-shadow:0 3px 10px rgba(0,0,0,.18);
        opacity:0;transform:scale(.9);pointer-events:none;transition:opacity .16s ease,transform .16s ease}
      :host(:not([dark])) .alpha{background:rgba(255,255,255,.94)}
      :host(:hover) .alpha,:host(:focus-within) .alpha{opacity:1;transform:scale(1);pointer-events:auto}
      .alpha:hover{transform:scale(1.08)}
      :host([folded]) .card,:host([folded]) .alpha{display:none}
      :host([folded]) .pill{display:flex}
      @media(max-width:780px){:host(:not([folded])){opacity:.82;transform:scale(.84);transform-origin:right bottom}}
      @media(max-height:520px){:host{display:none}}
    </style>
    <button type="button" class="alpha" title="切换中间水印透明度">30%</button>
    <button type="button" class="card" title="点击收起主题小卡"><img alt=""><span></span></button>
    <button type="button" class="pill" title="展开主题小卡">✦</button>`;
  const watermark = document.createElement('div');
  watermark.id = 't3code-dream-watermark';
  watermark.setAttribute('aria-hidden', 'true');
  const wmShadow = watermark.attachShadow({ mode: 'open' });
  wmShadow.innerHTML = `
    <style>
      :host{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
      :host([fixed]){position:fixed;z-index:0}
      img{position:absolute;left:54%;top:48%;transform:translate(-50%,-50%);max-height:66%;max-width:min(480px,58%);
        width:auto;height:auto;object-fit:contain;opacity:var(--wm-alpha,.3);transition:opacity .25s ease;
        -webkit-mask-image:linear-gradient(180deg,#000 0%,#000 76%,transparent 100%);
        mask-image:linear-gradient(180deg,#000 0%,#000 76%,transparent 100%)}
      :host([portrait]) img{width:min(440px,54%);height:68%;max-height:none;max-width:none;object-fit:cover;object-position:50% 18%;
        -webkit-mask-image:radial-gradient(ellipse 66% 70% at 50% 48%,#000 36%,rgba(0,0,0,.6) 64%,transparent 90%);
        mask-image:radial-gradient(ellipse 66% 70% at 50% 48%,#000 36%,rgba(0,0,0,.6) 64%,transparent 90%)}
      :host([dark]) img{filter:saturate(.94)}
      :host([skin=capybara]) img{image-rendering:pixelated}
      @media(max-height:520px){:host{display:none}}
    </style><img alt="">`;
  const keepKey = 't3code-enhance:keepsake-folded';
  const wmKey = 't3code-enhance:watermark-alpha';
  const wmLevels = [30, 40, 50, 60, 0, 15];
  let keepFolded = false;
  let wmAlpha = 30;
  try { keepFolded = sessionStorage.getItem(keepKey) === '1'; } catch {}
  try {
    const raw = localStorage.getItem(wmKey);
    const saved = raw == null ? NaN : Number(raw);
    if (wmLevels.includes(saved)) wmAlpha = saved;
  } catch {}
  keepsake.toggleAttribute('folded', keepFolded);
  function syncWatermarkAlpha() {
    watermark.style.setProperty('--wm-alpha', String(wmAlpha / 100));
    watermark.hidden = wmAlpha === 0;
    keepShadow.querySelector('.alpha').textContent = wmAlpha === 0 ? '关' : wmAlpha + '%';
  }
  syncWatermarkAlpha();
  function toggleKeepsake() {
    keepFolded = !keepFolded;
    keepsake.toggleAttribute('folded', keepFolded);
    try { sessionStorage.setItem(keepKey, keepFolded ? '1' : '0'); } catch {}
  }
  keepShadow.querySelector('.alpha').onclick = event => {
    event.stopPropagation();
    wmAlpha = wmLevels[(wmLevels.indexOf(wmAlpha) + 1) % wmLevels.length];
    syncWatermarkAlpha();
    try { localStorage.setItem(wmKey, String(wmAlpha)); } catch {}
  };
  keepShadow.querySelector('.card').onclick = toggleKeepsake;
  keepShadow.querySelector('.pill').onclick = toggleKeepsake;
  let keepAnchor = null;
  function releaseKeepsake() {
    keepsake.remove();
    watermark.remove();
    keepShadow.querySelector('img').removeAttribute('src');
    wmShadow.querySelector('img').removeAttribute('src');
    if (keepAnchor) { keepAnchor.removeAttribute('data-t3-dream-anchor'); keepAnchor = null; }
  }
  function paintKeepsake(config, stack) {
    const t = catalog.get(config.template);
    const hero = config.layers.planet && (config.hero || t?.hero);
    if (!hero) { releaseKeepsake(); return; }
    const base = config.color || t?.base || '#151933';
    const ink = studio.readable(base, config.ink || t?.ink || '#ffffff');
    const accent = studio.readable(base, config.accent || t?.accent || '#c2b4ff');
    const dark = studio.readable(base, '#ffffff') === '#ffffff';
    const isPortrait = config.template === 'sakura' && !config.hero;
    keepsake.setAttribute('skin', config.template);
    keepsake.toggleAttribute('dark', dark);
    keepsake.toggleAttribute('portrait', isPortrait);
    keepsake.style.setProperty('--paper', base);
    keepsake.style.setProperty('--ink', ink);
    keepsake.style.setProperty('--spot', accent);
    watermark.setAttribute('skin', config.template);
    watermark.toggleAttribute('dark', dark);
    watermark.toggleAttribute('portrait', isPortrait);
    syncWatermarkAlpha();
    const img = keepShadow.querySelector('img');
    if (img.getAttribute('src') !== hero) img.src = hero;
    const wmImg = wmShadow.querySelector('img');
    if (wmImg.getAttribute('src') !== hero) wmImg.src = hero;
    keepShadow.querySelector('.card span').textContent = t?.label || '自定义';
    keepShadow.querySelector('.pill').textContent = config.template === 'sakura' ? '🌸' : '✦';
    const container = stack.closest('[data-slot="sidebar-inset"]') || stack.closest('[data-workspace-area="conversation"]') || stack.closest('main');
    if (container) {
      keepsake.removeAttribute('fixed');
      watermark.removeAttribute('fixed');
      if (keepAnchor !== container) {
        if (keepAnchor) keepAnchor.removeAttribute('data-t3-dream-anchor');
        keepAnchor = container;
        container.setAttribute('data-t3-dream-anchor', '');
      }
      if (watermark.parentNode !== container) container.prepend(watermark);
      if (keepsake.parentNode !== container) container.append(keepsake);
    } else {
      keepsake.setAttribute('fixed', '');
      watermark.setAttribute('fixed', '');
      if (watermark.parentNode !== document.body) document.body.prepend(watermark);
      if (keepsake.parentNode !== document.body) document.body.append(keepsake);
    }
  }
  const catalog = new Map(artwork.map(t => [t.id,t]));
  catalog.set('custom',{id:'custom',label:'自定义',base:'#222342'});
  const fx = select('.fx');
  for (let i=0; i<9; i++) {
    const dot = document.createElement('b');
    dot.style.cssText = '--x:'+(43+i*23%55)+'%;--y:'+(7+i*31%86)+'%;--delay:-'+(i*.79)+'s';
    fx.append(dot);
  }
  function source(img, url, fallback) {
    if (img.getAttribute('src') === (url || null)) return;
    img.hidden = !url;
    img.onerror = () => {
      if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
      else img.hidden = true;
    };
    if (url) img.src = url;
    else img.removeAttribute('src');
  }
  function paint(config, target = host) {
    const select = q=>target.shadowRoot.querySelector(q);
    const fx=select('.fx');
    target.toggleAttribute('paused',document.hidden);
    const previous=target.dataset.template;
    if(previous!==config.template){
      target.dataset.template=config.template;
      if(previous && target.isConnected && config.motion && appearance.value.motion!=='zen' && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        select('section').animate?.([{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,easing:'ease-out'});
      }
    }
    const t = catalog.get(config.template);
    const base = config.color || t?.base || '#151933';
    const ink = studio.readable(base,config.ink || t?.ink || '#ffffff');
    const accent = studio.readable(base,config.accent || t?.accent || '#c2b4ff');
    const dark = studio.readable(base,'#ffffff') === '#ffffff';
    const skin = t || config.color || config.ink || config.accent || config.primary || config.bg || config.hero || config.effect && config.effect!=='auto';
    if(skin) target.setAttribute('skin',config.template);
    else target.removeAttribute('skin');
    target.toggleAttribute('dark',dark);
    target.setAttribute('layout',config.layout||'left');
    target.toggleAttribute('motion',config.motion && appearance.value.motion!=='zen');
    for(const [name,val] of Object.entries({paper:base,ink,spot:accent,primary:config.primary||accent,
      focus:(t?.x || 76)+'%'})) target.style.setProperty('--'+name,val);
    const hero = config.layers.planet && (config.hero || t?.hero);
    target.toggleAttribute('portrait',config.template === 'sakura' && !!hero && !config.hero);
    source(select('.scene'),config.template === 'custom' ? '' : config.bg || t?.bg,t?.bg);
    source(select('.subject'),hero,t?.hero);
    for (const [selector,v] of [['.scene',config.bgView],['.subject',config.heroView]]) {
      const style=select(selector).style;
      style.translate=(v?.x??0)+'% '+(v?.y??0)+'%';
      style.scale=((v?.flip?-1:1)*(v?.zoom??100)/100)+' '+((v?.zoom??100)/100);
      style.clipPath='inset('+['top','right','bottom','left'].map(side=>(v?.[side]||0)+'%').join(' ')+')';
      style.opacity=(v?.opacity??100)/100;
      style.filter='blur('+(v?.blur??0)+'px)';
    }
    select('.veil').hidden = !skin || (config.template === 'custom' && !hero);
    const effect=config.effect || 'auto';
    fx.hidden = !config.layers.stars || effect==='none' || (effect==='auto' && !t?.hero);
    fx.dataset.effect=effect;
    fx.style.opacity=(config.strength??100)/100;
    fx.style.setProperty('--cycle',400/(config.speed||100)+'s');
    select('.planet').hidden = !!t || !config.layers.planet || !!config.hero;
    select('.stars').hidden = !!t || !config.layers.stars || effect!=='auto';
    updateText(config,target);
    if(target===host){lastMinute=Math.floor(Date.now()/60000);lastProject=project();}
  }
  function update(form, composer) {
    current = form;
    props = composer;
    const config = read();
    const hasMessages = Boolean(composer?.activeThreadRuns?.length || composer?.activeThread?.messages?.length);
    const draft = composer?.routeKind === 'draft' && composer.draftId && !hasMessages;
    const conversation = (composer?.routeKind === 'server' && composer.activeThreadId) ||
      (composer?.routeKind === 'draft' && composer.draftId && hasMessages);
    const stack = form?.closest('[data-chat-composer-stack="true"]');
    if (!config.enabled || !stack || !form.isConnected || (!draft && !conversation) ||
        composer.phase === 'loading' || composer.isLoading === true) {
      if (decorated) detach();
      return;
    }
    if (decorated !== form) {
      detach();
      decorated = form;
      document.head.append(style);
    }
    const value = appearance.value;
    const mode = draft ? 'draft' : 'conversation';
    if (form.dataset.t3Dream !== mode) form.dataset.t3Dream = mode;
    if (lastValue !== value || (draft && !host.isConnected)) {
      const theme = appearance.themes[value.theme];
      form.style.setProperty('--t3-dream-ink',config.primary || config.accent || catalog.get(config.template)?.accent || config.color || 'light-dark('+(value.tint ?? theme.accent).join(',')+')');
      form.style.setProperty('--t3-dream-radius',(value.radius ?? theme.radius)+'px');
      host.toggleAttribute('motion', config.motion && value.motion !== 'zen');
      if(draft)paint(config);
      lastValue = value;
    }
    if (!draft) {
      if (host.isConnected) releaseArt(host);
      paintKeepsake(config, stack);
      return;
    }
    releaseKeepsake();
    if (host.parentNode !== stack) stack.prepend(host);
    if (observedStack !== stack) {
      fit.disconnect();
      observedStack = stack;
      fit.observe(stack);
      fit.observe(select('.spread'));
      const overlay = stack.closest('[data-chat-composer-overlay]');
      if (overlay) fit.observe(overlay);
    }
    const minute=Math.floor(Date.now()/60000);
    if (lastMinute!==minute || lastProject!==project()) {
      lastMinute=minute;
      lastProject=project();
      updateText(config,host);
    }
  }
  const controls = [];
  let pendingUpload;
  const uploads = new Map();
  function resetDrafts() {
    uploads.clear();
    pendingUpload = null;
  }
  function settings(container, make, preview) {
    const gallery = make('div','','theme-gallery');
    const editor = make('div','','custom-theme');
    const note = make('div');
    note.setAttribute('role','status');
    container.append(gallery,editor);
    function change(changes) {
      preview({ ...appearance.value, workspace:{ ...read(), ...changes } });
    }
    function choose(template, copy) {
      const old = read();
      if (!copy && old.enabled && template === old.template) return;
      resetDrafts();
      note.textContent = '';
      const { copies, custom, ...active } = old;
      const previous = active.template === 'custom' ? active : custom;
      const next = copy || (template === 'custom' && previous) || { ...defaults, template };
      preview({ ...appearance.value, workspace:{
        ...next, enabled:true, keepBackground:true, copies,
        custom:next.template === 'custom' ? undefined : previous,
      } });
    }
    for (const t of [{id:'orbit',label:'星轨'}, ...catalog.values()]) {
      const button = make('button','','entry');
      button.type = 'button';
      const thumb = make('span','','theme-thumb');
      thumb.setAttribute('aria-hidden','true');
      if (t.thumb) thumb.style.backgroundImage = 'url("' + t.thumb + '")';
      else if (t.id === 'custom') thumb.textContent = '＋';
      else thumb.classList.add('orbit-thumb');
      if (t.id === 'sakura') {
        thumb.style.background = 'url("' + t.thumb + '") 82% 16% / auto 115% no-repeat, url("' + t.bg + '") center / cover';
      }
      button.append(thumb,make('span',t.label));
      button.onclick = () => choose(t.id);
      gallery.append(button);
      controls.push(() => {
        const space = read();
        button.setAttribute('aria-pressed',String(space.enabled && space.template === t.id));
        if (t.id === 'custom') {
          const saved = space.template === 'custom' ? space : space.custom;
          thumb.style.backgroundImage = saved?.bg ? 'url("' + saved.bg + '")' : '';
          thumb.textContent = saved?.bg ? '' : '＋';
        }
      });
    }
    const copies = make('select');
    copies.setAttribute('aria-label','复用旧版主题副本');
    gallery.after(copies);
    let signature;
    controls.push(() => {
      const names = (read().copies || []).map(c => c.name);
      copies.hidden = !names.length;
      if (signature === JSON.stringify(names)) return;
      signature = JSON.stringify(names);
      copies.replaceChildren(new Option('已保存的副本',''), ...names.map((name,i) => new Option(name,String(i))));
    });
    copies.onchange = () => {
      const copy = read().copies?.[copies.value];
      if (copy) choose(copy.config.template,copy.config);
      copies.value = '';
    };
    controls.push(() => {
      editor.hidden = !read().enabled || read().template !== 'custom';
      if (editor.hidden) note.textContent = '';
    });
    for (const [key,label] of [['bg','背景图'],['hero','主体图']]) {
      const row = make('div','','choices');
      const file = make('input');
      file.type = 'file';
      file.accept = 'image/png,image/jpeg,image/webp';
      file.hidden = true;
      const upload = make('button','','entry');
      const remove = make('button','移除','entry');
      upload.type = remove.type = 'button';
      remove.setAttribute('aria-label','移除'+label);
      upload.onclick = () => file.click();
      remove.onclick = () => { uploads.delete(key); change({ [key]:'' }); note.textContent = ''; };
      file.onchange = () => {
        const image = file.files?.[0];
        file.value = '';
        if (!image) return;
        const task = loadImage(image, () => uploads.get(key) === task);
        uploads.set(key,task);
        pendingUpload = Promise.all(uploads.values());
      };
      async function loadImage(image,isCurrent) {
        note.textContent = '正在处理图片…';
        try {
          const url = await studio.upload(image);
          if (!isCurrent() || editor.hidden || !container.isConnected) return;
          change({ [key]:url, [key+'View']:{}, layers:{...read().layers,planet:true} });
          note.textContent = '';
        } catch (error) {
          if (isCurrent()) note.textContent = error.name === 'Error' ? error.message : '图片无法读取，请换一张图片。';
        }
      }
      controls.push(() => {
        remove.hidden = !read()[key];
        upload.textContent = (read()[key] ? '替换' : '上传') + label;
      });
      row.append(file,upload,remove);
      editor.append(row);
    }
    for (const [key,label,limit] of [['title','新会话标题',48],['subtitle','新会话内容',96]]) {
      const field = make('input');
      field.type = 'text';
      field.placeholder = label;
      field.maxLength = limit;
      field.setAttribute('aria-label',label);
      field.oninput = event => { if (!event.isComposing) change({ [key]:field.value }); };
      field.oncompositionend = () => change({ [key]:field.value });
      controls.push(() => {
        if (field.getRootNode().activeElement !== field) field.value = read()[key] || '';
      });
      editor.append(field);
    }
    editor.append(note);
  }
  return {
    visibility(){ host.toggleAttribute('paused',document.hidden); },
    savedLook(){
      const space=appearance.saved?.workspace;
      return {space,template:catalog.get(space?.template)};
    },
    settings, update,
    resetDrafts,
    get pendingUpload() { return pendingUpload; },
    sync() { controls.forEach(refresh => refresh()); syncBackground(); update(current,props); },
    dispose() { resetDrafts(); backdrop.remove(); detach(); current = props = null; },
  };
}
