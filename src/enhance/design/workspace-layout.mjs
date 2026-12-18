export const workspaceHTML = `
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
export const workspaceCSS = `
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
export const keepsakeHTML = `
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
export const watermarkHTML = `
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
