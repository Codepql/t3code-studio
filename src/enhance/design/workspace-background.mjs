export function createBackground(read, studio, backdrop, catalog) {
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
      : t?.bg ? `${scene},linear-gradient(color-mix(in srgb,var(--dream-surface) ${dark ? '94%' : '96%'},transparent),color-mix(in srgb,var(--dream-surface) ${dark ? '88%' : '90%'},transparent)),url("${t.bg}")`
      : scene;
    const key = paper + ink + spot + scene + chatScene;
    if (key === lastScene) return;
    lastScene = key;
    backdrop.textContent = `
      #root {
        --dream-surface:${paper};--dream-ink:${ink};--dream-spot:${spot};
        --dream-mask:color-mix(in srgb,var(--dream-surface) ${dark ? '92%' : '94%'},transparent);
        --dream-card:color-mix(in srgb,var(--dream-surface) ${dark ? '93%,white' : '34%,white'});
        --dream-edge:color-mix(in srgb,var(--dream-spot) ${dark ? '24%' : '20%'},var(--dream-surface));
        --dream-muted:var(--dream-ink);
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
      #root :is([data-chat-header],[data-slot="titlebar"],[data-app-sidebar]) button:not([disabled]):not([aria-pressed="true"]),
      #root [data-chat-composer-form] :is(input,textarea,[contenteditable="true"]) {
        color:var(--dream-ink)!important;caret-color:var(--dream-ink);
      }
      #root [data-message-role] pre, #root [data-message-role] pre code {
        background:var(--dream-surface)!important;color:var(--dream-ink)!important;
      }
      #root [data-message-role] pre code span {
        color:var(--shiki-${dark ? 'dark' : 'light'},var(--dream-ink))!important;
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
  return syncBackground;
}
