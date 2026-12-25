import { createPetWidget, type TelemetrySnapshot } from './petView';

declare global {
  interface Window {
    __HAJIMI_UPDATE__?: (snap: TelemetrySnapshot) => void;
    __HAJIMI_TOGGLE_COLLAPSE__?: () => void;
    __HAJIMI_TOGGLE_CARD__?: () => void;
    __HAJIMI_CLOSE_CARD__?: () => void;
    __HAJIMI_CLOSE_OVERLAYS__?: () => void;
    __HAJIMI_ACTOR_HOVER__?: (x: number, y: number) => void;
    __HAJIMI_TRIGGER_INTERACT__?: (kind: 'pet' | 'poke', relX?: number, relY?: number) => void;
    __HAJIMI_FPS_METRICS__?: () => { renderedFrames: number; mode: string; stripCols: number };
    __HAJIMI_SET_BUBBLE__?: (show: boolean) => void;
    __HAJIMI_SET_LANG__?: (lang: 'en' | 'zh') => void;
    __HAJIMI_SET_DRAGGING__?: (dragging: boolean) => void;
    __HAJIMI_SET_ALWAYS_ON_TOP__?: (val: boolean) => void;
    __HAJIMI_SET_THEME__?: (mode: 'auto' | 'system' | 'dark' | 'light') => void;
    __HAJIMI_SET_PAUSED__?: (paused: boolean) => void;
    __HAJIMI_SET_EDGE_LAYOUT__?: (cardBelow: boolean, bubbleBelow: boolean, cardShiftX: number, tipAbove?: boolean) => void;
    __HAJIMI_SET_CACHE_HOVER__?: (zone: 'perch' | 'card' | '') => void;
    webkit?: {
      messageHandlers?: {
        hajimi?: {
          postMessage: (msg: unknown) => void;
        };
      };
    };
  }
}

const mount = document.getElementById('app')!;
const pet = createPetWidget(mount, {
  assetBaseUrl: '../assets/pet/',
  onToggleCollapse: (collapsed) => {
    reportHitRects();
    postToHost({ type: 'collapsedChanged', collapsed });
  },
  onCardToggle: (open) => {
    reportHitRects();
    postToHost({ type: open ? 'cardOpened' : 'cardClosed' });
  },
  onBuddyToggleBubble: (showBubble) => {
    postToHost({ type: 'setShowBubble', showBubble });
  },
  onLangChange: (lang) => {
    postToHost({ type: 'setLang', lang });
  },
  onToggleAlwaysOnTop: (alwaysOnTop) => postToHost({ type: 'setAlwaysOnTop', alwaysOnTop }),
  onRefreshQuota: () => postToHost({ type: 'refreshQuota' }),
  onOutfitChange: (outfitMode) => postToHost({ type: 'setOutfitMode', outfitMode }),
  onInteract: (action) => postToHost({ type: 'interact', action }),
  onLayoutChange: () => reportHitRects(),
});

function postToHost(msg: unknown): void {
  try {
    window.webkit?.messageHandlers?.hajimi?.postMessage(msg);
  } catch {
    // ignore in standalone browser
  }
}

let lastVisualInsetsSig = '';
let lastHitRectsSig = '';
let hitRectsRaf: number | null = null;

const actorEl = pet.root.querySelector('#petActor') as HTMLElement | null;
const pillsRowEl = pet.root.querySelector('.status-pills-row') as HTMLElement | null;
const hoverCardEl = pet.root.querySelector('.hover-card') as HTMLElement | null;
const perchCacheEl = pet.root.querySelector('#perchCacheCell') as HTMLElement | null;
const hcCacheWrapEl = pet.root.querySelector('#hcCacheWrap') as HTMLElement | null;

// Report interactive hit rects & dynamic visual insets (so clones + smoke NEVER clip past screen bounds!)
function flushHitRects(): void {
  const rects: Array<{ x: number; y: number; w: number; h: number; kind: string }> = [];
  const panelH = window.innerHeight || 900;
  let minLeft = Infinity;
  let maxRight = -Infinity;
  let minTop = Infinity;
  let maxBottom = -Infinity;
  const expandBounds = (r: DOMRect, pad = 0) => {
    if (r.width <= 0 || r.height <= 0) return;
    minLeft = Math.min(minLeft, r.left - pad);
    maxRight = Math.max(maxRight, r.right + pad);
    minTop = Math.min(minTop, r.top - pad);
    maxBottom = Math.max(maxBottom, r.bottom + pad);
  };

  const collapsedNow = pet.isCollapsed();
  const cardOpenNow = pet.isCardOpen();
  const expectedClones = collapsedNow ? 0 : pet.getExpectedCloneSlotCount();

  if (collapsedNow) {
    const r = pet.orb.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) rects.push({ x: r.left, y: r.top, w: r.width, h: r.height, kind: 'orb' });
  } else {
    // Anchor visualInsets base bounds to the non-animating .pet-stage frame so
    // star spins, hover highlights, or actor bounces never jitter window clamping.
    const sr = pet.root.getBoundingClientRect();
    if (sr.width > 0 && sr.height > 0) {
      const stageCx = sr.left + sr.width * 0.5;
      minLeft = Math.min(minLeft, stageCx - 96);
      maxRight = Math.max(maxRight, stageCx + 103);
      minTop = Math.min(minTop, sr.bottom - 150);
      maxBottom = Math.max(maxBottom, sr.bottom);
    }
    const br = pet.buddy.getBoundingClientRect();
    if (br.width > 0 && br.height > 0) {
      rects.push({ x: br.left, y: br.top, w: br.width, h: br.height, kind: 'buddy' });
    }
    if (actorEl) {
      const ar = actorEl.getBoundingClientRect();
      if (ar.width > 0 && ar.height > 0) {
        rects.push({ x: ar.left, y: ar.top, w: ar.width, h: ar.height, kind: 'actor' });
      }
    }
    const pr = pet.perch.getBoundingClientRect();
    if (pr.width > 0 && pr.height > 0) {
      rects.push({ x: pr.left, y: pr.top, w: pr.width, h: pr.height, kind: 'perch' });
    }
    const clones = pet.root.querySelectorAll('.pet-clone');
    for (let i = 0; i < clones.length; i++) {
      const clone = clones[i];
      if (clone.classList.contains('leaving')) continue;
      const cr = clone.getBoundingClientRect();
      if (cr.width > 0 && cr.height > 0) {
        rects.push({ x: cr.left, y: cr.top, w: cr.width, h: cr.height, kind: 'clone' });
        expandBounds(cr, 6);
      }
    }
    const drones = pet.root.querySelectorAll('.bg-drone');
    for (let i = 0; i < drones.length; i++) {
      const orb = drones[i];
      if (orb.classList.contains('bg-leaving')) continue;
      const or = orb.getBoundingClientRect();
      if (or.width > 0 && or.height > 0) expandBounds(or, 4);
    }
    if (pillsRowEl && pillsRowEl.querySelector('.show')) {
      expandBounds(pillsRowEl.getBoundingClientRect(), 2);
    }
    // Reserve theoretical clone slot bounds immediately during 920ms summon hand-seal so clones never materialize off-screen
    if (expectedClones > 0 && sr.width > 0 && sr.height > 0) {
      const slotLeft = sr.left + 4 - 6;
      const slotRight = sr.right - 4 + 6;
      const slotTop = expectedClones >= 7
        ? sr.bottom - (118 + 56) - 6
        : expectedClones >= 5
          ? sr.bottom - (102 + 56) - 6
          : expectedClones >= 3
            ? sr.bottom - (66 + 56) - 6
            : sr.bottom - (14 + 56) - 6;
      minLeft = Math.min(minLeft, slotLeft);
      maxRight = Math.max(maxRight, slotRight);
      minTop = Math.min(minTop, slotTop);
      maxBottom = Math.max(maxBottom, sr.bottom);
    }
  }
  if (cardOpenNow && hoverCardEl) {
    const cr = hoverCardEl.getBoundingClientRect();
    if (cr.width > 0 && cr.height > 0) rects.push({ x: cr.left, y: cr.top, w: cr.width, h: cr.height, kind: 'card' });
  }
  if (pet.isBuddyWheelOpen()) {
    const btns = pet.root.querySelectorAll('.buddy-wheel .bw-btn');
    for (let i = 0; i < btns.length; i++) {
      const br = btns[i].getBoundingClientRect();
      if (br.width > 0 && br.height > 0) {
        rects.push({ x: br.left, y: br.top, w: br.width, h: br.height, kind: 'card' });
        expandBounds(br, 4);
      }
    }
  }
  const cacheHoverRects: Array<{ x: number; y: number; w: number; h: number; kind: 'perch' | 'card' }> = [];
  if (!collapsedNow && !cardOpenNow && perchCacheEl) {
    const r = perchCacheEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) cacheHoverRects.push({ x: r.left, y: r.top, w: r.width, h: r.height, kind: 'perch' });
  }
  if (cardOpenNow && hcCacheWrapEl) {
    const r = hcCacheWrapEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) cacheHoverRects.push({ x: r.left, y: r.top, w: r.width, h: r.height, kind: 'card' });
  }

  let hitSig = '';
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    hitSig += `${r.kind}:${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)};`;
  }
  hitSig += '|';
  for (let i = 0; i < cacheHoverRects.length; i++) {
    const r = cacheHoverRects[i];
    hitSig += `${r.kind}:${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)};`;
  }
  if (hitSig !== lastHitRectsSig) {
    lastHitRectsSig = hitSig;
    postToHost({ type: 'hitRects', rects, cacheHoverRects });
  }

  if (!collapsedNow && Number.isFinite(minLeft) && Number.isFinite(maxRight)) {
    const left = Math.max(4, Math.floor(minLeft));
    const right = Math.min(360, Math.ceil(maxRight));
    const bottom = Math.max(380, Math.floor(panelH - maxBottom));
    const top = Math.min(760, Math.ceil(panelH - minTop));
    const expanded = expectedClones > 0 || pet.root.classList.contains('has-bg-tasks');
    const sig = `${left}|${right}|${bottom}|${top}|${expanded}`;
    if (sig !== lastVisualInsetsSig) {
      lastVisualInsetsSig = sig;
      postToHost({ type: 'visualInsets', left, right, bottom, top, expanded });
    }
  }
}

function reportHitRects(): void {
  if (hitRectsRaf !== null) return;
  if (typeof requestAnimationFrame === 'function') {
    hitRectsRaf = requestAnimationFrame(() => {
      hitRectsRaf = null;
      flushHitRects();
    });
  } else {
    flushHitRects();
  }
}

if (typeof ResizeObserver !== 'undefined') {
  const ro = new ResizeObserver(() => reportHitRects());
  ro.observe(pet.root);
  if (hoverCardEl) ro.observe(hoverCardEl);
}
window.addEventListener('resize', reportHitRects);

// Follow Antigravity's active theme (from config.json via telemetry.py) by default;
// fall back to OS preference only when Antigravity reports "system" or unavailable.
let themePref: 'auto' | 'dark' | 'light' = 'auto';
let lastThemeInfo: TelemetrySnapshot['theme'] | undefined;
let lastAppliedThemeSig = '';
const colorSchemeMq = typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-color-scheme: light)')
  : null;

function applyEffectiveTheme(): void {
  let effective: 'dark' | 'light';
  if (themePref === 'dark' || themePref === 'light') {
    effective = themePref;
  } else if (lastThemeInfo?.mode === 'dark' || lastThemeInfo?.mode === 'light') {
    effective = lastThemeInfo.mode;
  } else {
    effective = colorSchemeMq?.matches ? 'light' : 'dark';
  }
  const sig = `${effective}|${lastThemeInfo?.preset || ''}|${lastThemeInfo?.accent || ''}|${lastThemeInfo?.surface || ''}|${lastThemeInfo?.background || ''}|${lastThemeInfo?.card || ''}`;
  if (sig === lastAppliedThemeSig) return;
  lastAppliedThemeSig = sig;
  pet.setTheme(effective, lastThemeInfo);
}

colorSchemeMq?.addEventListener('change', () => {
  if (themePref === 'auto' && (!lastThemeInfo || lastThemeInfo.mode === 'system')) {
    applyEffectiveTheme();
  }
});
applyEffectiveTheme();

window.__HAJIMI_UPDATE__ = (snap: TelemetrySnapshot) => {
  if (snap.theme) {
    lastThemeInfo = snap.theme;
  }
  applyEffectiveTheme();
  pet.update(snap);
  reportHitRects();
};

window.__HAJIMI_TOGGLE_COLLAPSE__ = () => {
  pet.setCollapsed(!pet.isCollapsed());
  reportHitRects();
};

window.__HAJIMI_TOGGLE_CARD__ = () => {
  pet.toggleCard();
  reportHitRects();
};

window.__HAJIMI_CLOSE_CARD__ = () => {
  pet.setCardOpen(false);
  reportHitRects();
};

window.__HAJIMI_CLOSE_OVERLAYS__ = () => {
  pet.setCardOpen(false);
  pet.closeBuddyWheel();
  reportHitRects();
};

window.__HAJIMI_ACTOR_HOVER__ = (x: number, y: number) => {
  pet.handleExternalActorHover(Number(x), Number(y));
};

window.__HAJIMI_TRIGGER_INTERACT__ = (kind: 'pet' | 'poke', relX?: number, relY?: number) => {
  pet.triggerPetInteraction(kind, relX, relY);
};

window.__HAJIMI_FPS_METRICS__ = () => pet.getFpsMetrics();

window.__HAJIMI_SET_BUBBLE__ = (show: boolean) => {
  pet.setShowBubble(Boolean(show), { fromHost: true, silent: false });
  reportHitRects();
};

window.__HAJIMI_SET_LANG__ = (lang: 'en' | 'zh') => {
  pet.setLang(lang === 'zh' ? 'zh' : 'en', { fromHost: true, silent: true });
  reportHitRects();
};

window.__HAJIMI_SET_DRAGGING__ = (dragging: boolean) => {
  pet.setDragging(Boolean(dragging));
};

window.__HAJIMI_SET_ALWAYS_ON_TOP__ = (val: boolean) => {
  pet.setAlwaysOnTop(Boolean(val), { fromHost: true, silent: true });
};

window.__HAJIMI_SET_THEME__ = (mode: 'auto' | 'system' | 'dark' | 'light') => {
  themePref = mode === 'dark' || mode === 'light' ? mode : 'auto';
  applyEffectiveTheme();
};

window.__HAJIMI_SET_PAUSED__ = (paused: boolean) => {
  pet.setPaused(Boolean(paused));
};

window.__HAJIMI_SET_EDGE_LAYOUT__ = (cardBelow: boolean, bubbleBelow: boolean, cardShiftX: number, tipAbove = false) => {
  pet.setEdgeLayout(Boolean(cardBelow), Boolean(bubbleBelow), Number(cardShiftX) || 0, Boolean(tipAbove));
  reportHitRects();
};

window.__HAJIMI_SET_CACHE_HOVER__ = (zone: 'perch' | 'card' | '') => {
  pet.setCacheHover(zone === 'perch' || zone === 'card' ? zone : '');
};

flushHitRects();
postToHost({ type: 'ready' });
