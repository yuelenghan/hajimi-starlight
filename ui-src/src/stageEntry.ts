import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { PERSONA_SPRITES, SPRITES } from './sprites.generated';
import {
  HANDOFF_DURATION_MS,
  HANDOFF_OUTFIT_DURATION_MS,
  HANDOFF_OUTFIT_PREVIEW_CYCLE_MS,
  HANDOFF_PREVIEW_CYCLE_MS,
  computeOutfitHandoffState,
  drawHandoffCharacter,
  drawHandoffParticleLayer,
  type HandoffPersonaId,
} from './handoffFx';
import { bondTooltip, getBondInfo } from './bondLevels';
import {
  DEFAULT_LANG,
  FESTIVAL_I18N,
  MOOD_I18N,
  normalizeLang,
  PERSONA_I18N,
  STAGE_I18N,
  TEMPERAMENT_I18N,
  TOOL_LABELS_I18N,
  UI_STRINGS,
  fmtCountdown,
  type Lang,
} from './i18n';
import {
  cacheRateTier,
  createPetWidget,
  fmtTokens,
  MOOD_LABELS,
  FESTIVAL_META,
  PERSONA_META,
  PERSONA_ORDER,
  PERSONA_TEMPERAMENT,
  resolveCacheHealth,
  type CacheModelMetric,
  type FestivalId,
  type FestivalPackMap,
  type OutfitMode,
  type PersonaId,
  type PetMood,
  type TelemetrySnapshot,
} from './petView';

const ACTION_PILL_IDS: Array<'live' | PetMood> = [
  'live', 'idle', 'thinking', 'reading', 'coding', 'running',
  'drawing', 'summoning', 'compacting', 'bg_tasks', 'goal',
  'handoff_commander', 'handoff_executor', 'celebrate', 'error', 'quota_warn', 'sleepy',
];

interface GalleryActionDef {
  mood: PetMood;
  spriteKey: string;
  fx?: string;
}

const GALLERY_ACTIONS: GalleryActionDef[] = [
  { mood: 'idle', spriteKey: 'wink' },
  { mood: 'thinking', spriteKey: 'think1', fx: '?' },
  { mood: 'coding', spriteKey: 'laptop', fx: '{ }' },
  { mood: 'reading', spriteKey: 'read1', fx: '📖' },
  { mood: 'running', spriteKey: 'sew1', fx: '⚙' },
  { mood: 'drawing', spriteKey: 'draw1', fx: '🍌' },
  { mood: 'summoning', spriteKey: 'summon1' },
  { mood: 'compacting', spriteKey: 'compact1' },
  { mood: 'bg_tasks', spriteKey: 'bg1', fx: '⚙' },
  { mood: 'handoff_commander', spriteKey: 'idle_open', fx: '🎖️' },
  { mood: 'handoff_executor', spriteKey: 'idle_open', fx: '⚡' },
  { mood: 'celebrate', spriteKey: 'jump', fx: '✦' },
  { mood: 'goal', spriteKey: 'goal', fx: '🎯' },
  { mood: 'error', spriteKey: 'error', fx: '💦' },
  { mood: 'sleepy', spriteKey: 'sleep', fx: 'Z' },
];

const STAGE_VERSION = 'v8.4.0';
const WARDROBE_MODES: OutfitMode[] = ['auto', 'normal', 'commander', 'christmas', 'spring', 'midautumn', 'halloween'];

let currentLang: Lang = DEFAULT_LANG;
let localLangOverrideUntil = 0;

function makeEmptyPreviewSnap(): TelemetrySnapshot {
  return {
    state: 'idle',
    effectiveState: 'idle',
    mood: 'idle',
    bubble: '',
    actionLabel: '',
    event: 'preview',
    toolName: '',
    modelName: '',
    updatedAt: 0,
    serverNow: 0,
    ageSeconds: 0,
    toolCount: 0,
    history: [],
    profile: { affection: 0, pats: 0, treats: 0, plays: 0, showBubble: true, lang: currentLang },
    context: {
      available: false,
      usedTokens: 0,
      limitTokens: 0,
      usedRatio: 0,
      model: '',
      source: STAGE_I18N[currentLang].disconnectedSource,
      isReferenceLimit: false,
      cache: {
        available: false,
        sessionHitRatio: 0,
        sessionHitPercent: 0,
        sessionCacheReadTokens: 0,
        sessionTotalInputTokens: 0,
        turnCount: 0,
        latestAvailable: false,
        latestHitRatio: 0,
        latestHitPercent: 0,
        latestCacheReadTokens: 0,
        latestTotalInputTokens: 0,
        latestModel: '',
        subagentCount: 0,
        byModel: [],
      },
    },
    quota: {
      available: false,
      source: 'agy usage --json',
      groupName: '',
      fetchedAt: 0,
      fiveHour: { available: false, remainingFraction: 0, remainingPercent: 0, resetTime: '', resetInSeconds: null, resetText: '' },
      weekly: { available: false, remainingFraction: 0, remainingPercent: 0, resetTime: '', resetInSeconds: null, resetText: '' },
      allGroups: [],
    },
    alerts: {
      quotaLow: false,
      low5h: false,
      lowWeekly: false,
      contextHigh: false,
      quotaMessage: '',
      contextMessage: '',
    },
  };
}

let activeFestival: FestivalId = 'normal';
let activeFestivalPack: FestivalPackMap | null = null;

function packForPersona(pid: PersonaId): Record<string, string> {
  const base = PERSONA_SPRITES[pid] || PERSONA_SPRITES.neon;
  if (activeFestival !== 'normal' && activeFestivalPack?.[pid]) {
    const fPack = activeFestivalPack[pid]!;
    return {
      ...base,
      ...fPack,
      idle_open: fPack.idle_open || fPack.greet || fPack.wink || base.idle_open,
      cheer: fPack.cheer || fPack.greet || fPack.jump || base.cheer,
      celebrate: fPack.celebrate || fPack.jump || fPack.greet || base.celebrate,
      goal: fPack.goal || fPack.greet || base.goal,
    };
  }
  return base;
}

function spriteFor(pid: PersonaId, key: string): string {
  const pack = packForPersona(pid);
  if (key === 'error') return pack.error || pack.think || pack.wink || SPRITES.wink;
  if (key === 'read1') return pack.read1 || pack.read || pack.wink || SPRITES.wink;
  if (key === 'think1') {
    const fPack = activeFestival !== 'normal' ? activeFestivalPack?.[pid] : null;
    if (fPack?.think) return fPack.think;
    return pack.think1 || pack.think || pack.wink || SPRITES.wink;
  }
  if (key === 'sew1') return pack.sew1 || pack.task1 || pack.bg1 || pack.wink || SPRITES.wink;
  if (key === 'task1') return pack.task1 || pack.bg1 || pack.greet || pack.wink || SPRITES.wink;
  if (key === 'idle_open') return pack.idle_open || pack.greet || pack.wink || SPRITES.wink;
  if (key === 'goal') return pack.goal || pack.greet || pack.wink || SPRITES.wink;
  return pack[key] || pack.wink || SPRITES.wink;
}

function handoffPartnerFor(pid: PersonaId, mood: PetMood): PersonaId {
  return mood === 'handoff_commander'
    ? (pid === 'carbon' ? 'neon' : 'carbon')
    : (pid === 'helium' ? 'neon' : 'helium');
}

const MAX_STAGE_IMG_CACHE = 64;
const stageImgCache = new Map<string, HTMLImageElement>();
function getStageCachedImage(src: string): HTMLImageElement | null {
  if (!src) return null;
  const hit = stageImgCache.get(src);
  if (hit) {
    stageImgCache.delete(src);
    stageImgCache.set(src, hit);
    return hit.complete && hit.naturalWidth > 0 ? hit : null;
  }
  while (stageImgCache.size >= MAX_STAGE_IMG_CACHE) {
    const oldestKey = stageImgCache.keys().next().value;
    if (!oldestKey) break;
    stageImgCache.delete(oldestKey);
  }
  const im = new Image();
  im.decoding = 'async';
  im.src = src;
  stageImgCache.set(src, im);
  return im.complete && im.naturalWidth > 0 ? im : null;
}

function setTileCanvasActive(item: GalleryAnimTile, active: boolean): void {
  if (item.canvasActive === active) return;
  item.canvasActive = active;
  if (active) {
    item.canvas.classList.add('active');
    item.img.style.opacity = '0';
  } else {
    item.canvas.classList.remove('active');
    item.img.style.opacity = '';
  }
}

function drawGalleryHandoffTurnaround(item: GalleryAnimTile, elapsed: number): void {
  const ctx = item.ctx;
  if (!ctx) return;
  const partner = handoffPartnerFor(item.persona, item.mood);
  const isOutfitMode = activeFestival !== 'normal';
  const durMs = isOutfitMode ? HANDOFF_OUTFIT_DURATION_MS : HANDOFF_DURATION_MS;
  const cycleMs = isOutfitMode ? HANDOFF_OUTFIT_PREVIEW_CYCLE_MS : HANDOFF_PREVIEW_CYCLE_MS;
  const cycleIdx = Math.floor(elapsed / cycleMs);
  const forward = cycleIdx % 2 === 0;
  const fromPid = (forward ? item.persona : partner) as HandoffPersonaId;
  const toPid = (forward ? partner : item.persona) as HandoffPersonaId;
  const tInCycle = elapsed % cycleMs;
  const p = tInCycle < durMs ? tInCycle / durMs : 1;
  const plan = computeOutfitHandoffState(p, isOutfitMode, isOutfitMode);

  const stripFrom = getStageStrip(fromPid, 'spin', true);
  const stripTo = getStageStrip(toPid, 'spin', true);
  const activeStrip = plan.swapped ? stripTo : stripFrom;

  const pFrom = packForPersona(fromPid);
  const pTo = packForPersona(toPid);
  const fromSrc = pFrom.idle_open || pFrom.greet || pFrom.wink || SPRITES.wink;
  const toSrc = pTo.idle_open || pTo.greet || pTo.wink || SPRITES.wink;
  const fromImg = getStageCachedImage(fromSrc);
  const toImg = getStageCachedImage(toSrc);

  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const cx = cw * 0.5;
  const footY = ch * (isOutfitMode ? (150 / 160) : (149 / 160));
  const particleScale = (cw / 128) * 0.62;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  // Pass 1: Back-half 3D orbiting starlight particles
  drawHandoffParticleLayer(ctx, {
    cx,
    footY,
    scale: particleScale,
    p,
    angleNorm: plan.angleNorm,
    fromPid,
    toPid,
    pass: 'back',
  });

  // Pass 2: Locked 1.00x single-frame character turnaround / Starlight Silhouette Weave
  const drew = drawHandoffCharacter(ctx, {
    cw,
    ch,
    p,
    plan,
    fromPid,
    toPid,
    spinImg: (activeStrip && activeStrip.ready && !activeStrip.failed) ? activeStrip.img : null,
    spinCols: activeStrip?.cols || 18,
    fromImg,
    toImg,
    isLight: currentTheme === 'light',
  });
  if (!drew) {
    setTileCanvasActive(item, false);
    return;
  }

  // Pass 3: Front-half 3D orbiting particles + 180° starlight veil + weave shimmer + reveal sparkles
  drawHandoffParticleLayer(ctx, {
    cx,
    footY,
    scale: particleScale,
    p,
    angleNorm: plan.angleNorm,
    fromPid,
    toPid,
    pass: 'front',
    weaveProgress: plan.weaveProgress,
  });

  setTileCanvasActive(item, true);
}

function esc(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const root = document.getElementById('app')!;
root.innerHTML = `
  <div class="shell">
    <header class="hud">
      <div class="hud-l">
        <span class="star">✦</span>
        <span class="title" id="stageTitle"></span>
        <span class="badge" id="versionBadge">${STAGE_VERSION}</span>
        <span class="badge" id="badge"></span>
      </div>
      <div class="hud-r">
        <span class="model-tag" id="modelTag"></span>
        <button class="btn-sm" id="btnLangToggle" type="button"></button>
        <button class="btn-sm" id="btnAlwaysOnTop" type="button"></button>
        <button class="btn-sm" id="btnThemeToggle" type="button"></button>
        <button class="btn-sm" id="btnPat" type="button"><span id="patBtnText"></span> (<span id="affEl">--</span>)</button>
        <button class="btn-sm gold" id="btnRefresh" type="button"></button>
      </div>
    </header>

    <section class="hero-grid" id="heroStage">
      <div class="hero-stage-box">
        <div id="petMount"></div>
        <div class="composer-edge">
          <span id="hintLine"></span>
        </div>
      </div>

      <div class="hero-panel">
        <div class="panel-block">
          <div class="panel-head">
            <span id="lblPersonaSwitch"></span>
            <button type="button" class="mini-pill active" id="btnPersonaAuto"></button>
          </div>
          <div class="persona-chips" id="personaChips"></div>
        </div>

        <div class="panel-block">
          <div class="panel-head">
            <span id="lblActionPreview"></span>
            <span style="display:inline-flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="mini-pill clone-btn" id="btnClonePreview"></button>
              <button type="button" class="mini-pill clone-btn" id="btnBgPreview"></button>
            </span>
          </div>
          <div class="pills" id="previewRow"></div>
        </div>

        <div class="panel-block">
          <div class="panel-head">
            <span id="lblWardrobeTitle"></span>
            <span class="gh-tip" id="wardrobeStatus"></span>
          </div>
          <div class="pills" id="wardrobeRow"></div>
        </div>

        <div class="kpi-grid">
          <div class="kpi">
            <div class="kpi-top"><span class="k-name" id="kCtxName"></span><span class="k-pct" id="kCtxPct">--</span></div>
            <div class="kpi-val" id="kCtxVal">--</div>
            <div class="kpi-sub" id="kCtxSrc">--</div>
          </div>
          <div class="kpi kpi-cache" id="kCacheCard">
            <div class="kpi-top"><span class="k-name" id="kCacheName"></span><span class="k-pct mint" id="kCachePct">--</span></div>
            <div class="kpi-val" id="kCacheVal">--</div>
            <div class="kpi-sub" id="kCacheSub">--</div>
            <div class="kpi-cache-tip" id="kCacheTip" role="tooltip"></div>
          </div>
          <div class="kpi">
            <div class="kpi-top"><span class="k-name" id="kGemName"></span><span class="k-pct" id="kGemPct">--</span></div>
            <div class="kpi-val" id="kGemVal">--</div>
            <div class="kpi-sub" id="kGemSub">--</div>
          </div>
          <div class="kpi">
            <div class="kpi-top"><span class="k-name" id="kClaName"></span><span class="k-pct gold" id="kClaPct">--</span></div>
            <div class="kpi-val" id="kClaVal">--</div>
            <div class="kpi-sub" id="kClaSub">--</div>
          </div>
        </div>
      </div>
    </section>

    <section class="gallery-wrap">
      <div class="gallery-head">
        <div class="gh-l">
          <h2 id="galleryTitle"></h2>
          <span class="gh-count" id="galleryCount"></span>
        </div>
        <span class="gh-tip" id="galleryTip"></span>
      </div>
      <div id="galleryRoot"></div>
    </section>

    <section class="hist">
      <div class="hist-head" id="histHead"></div>
      <ul id="histList"><li class="empty" id="histEmpty"></li></ul>
    </section>
  </div>
`;

const pet = createPetWidget(document.getElementById('petMount')!, {
  assetBaseUrl: '../assets/pet/',
  lang: currentLang,
  loadStripUri: (pid, actionKey, fid) => fetchStripUriViaMcp(pid, actionKey, fid),
  onBuddyToggleBubble: (showBubble) => {
    if (!canCallTools) return;
    void app
      .callServerTool({ name: 'set_hajimi_prefs', arguments: { showBubble } })
      .then((res) => {
        if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
      })
      .catch(() => {});
  },
  onLangChange: (lang) => {
    setStageLang(lang, true);
  },
  onToggleAlwaysOnTop: (alwaysOnTop) => syncAlwaysOnTopToServer(alwaysOnTop),
  onRefreshQuota: () => {
    void triggerQuotaRefresh();
  },
  onInteract: (action) => {
    const curAff = Number(affEl.textContent);
    if (Number.isFinite(curAff)) affEl.textContent = String(curAff + (action === 'pet' ? 2 : 1));
    if (!canCallTools) return;
    void app
      .callServerTool({ name: 'interact_hajimi', arguments: { action } })
      .then((res) => {
        if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
      })
      .catch(() => {});
  },
  onOutfitChange: (outfitMode) => {
    selectedOutfitMode = outfitMode;
    updateWardrobeButtons();
    if (!canCallTools) return;
    void app
      .callServerTool({ name: 'set_hajimi_prefs', arguments: { outfitMode } })
      .then((res) => {
        if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
      })
      .catch(() => {});
  },
  loadFestivalPack: async (fid) => {
    const cachedGlobal = window.__HAJIMI_FESTIVAL_PACKS__?.[fid];
    if (cachedGlobal) return cachedGlobal;
    if (window.location.protocol === 'file:') {
      const viaScript = await new Promise<FestivalPackMap | null>((resolve) => {
        const el = document.createElement('script');
        el.src = `../assets/pet/festivals/${fid}.js?v=844`;
        el.async = true;
        el.onload = () => resolve(window.__HAJIMI_FESTIVAL_PACKS__?.[fid] || null);
        el.onerror = () => {
          el.remove();
          resolve(null);
        };
        document.head.appendChild(el);
      });
      if (viaScript) return viaScript;
    }
    if (!canCallTools) return null;
    try {
      const res = await app.callServerTool({ name: 'get_hajimi_festival_pack', arguments: { festivalId: fid } });
      const sc = res?.structuredContent as { pack?: FestivalPackMap | null } | undefined;
      return sc?.pack ?? null;
    } catch {
      return null;
    }
  },
  onFestivalLoaded: (fid, pack) => {
    activeFestival = fid;
    activeFestivalPack = pack;
    refreshAllGallerySprites();
    updateWardrobeButtons();
    for (const item of runTileImgs) {
      if (item.visible && item.stripAction) getStageStrip(item.persona, item.stripAction);
    }
    startGalleryTicker();
  },
});

const heroStage = document.getElementById('heroStage')!;
const stageTitle = document.getElementById('stageTitle')!;
const badge = document.getElementById('badge')!;
const modelTag = document.getElementById('modelTag')!;
const btnLangToggle = document.getElementById('btnLangToggle') as HTMLButtonElement;
const btnAlwaysOnTop = document.getElementById('btnAlwaysOnTop') as HTMLButtonElement;
const btnThemeToggle = document.getElementById('btnThemeToggle') as HTMLButtonElement;
const patBtn = document.getElementById('btnPat') as HTMLButtonElement;
const patBtnText = document.getElementById('patBtnText')!;
const btnRefresh = document.getElementById('btnRefresh') as HTMLButtonElement;
const hintLine = document.getElementById('hintLine')!;
const lblPersonaSwitch = document.getElementById('lblPersonaSwitch')!;
const lblActionPreview = document.getElementById('lblActionPreview')!;
const lblWardrobeTitle = document.getElementById('lblWardrobeTitle')!;
const kCtxName = document.getElementById('kCtxName')!;
const kCacheCard = document.getElementById('kCacheCard')!;
const kCacheName = document.getElementById('kCacheName')!;
const kCachePct = document.getElementById('kCachePct')!;
const kCacheVal = document.getElementById('kCacheVal')!;
const kCacheSub = document.getElementById('kCacheSub')!;
const kCacheTip = document.getElementById('kCacheTip')!;
const kGemName = document.getElementById('kGemName')!;
const kClaName = document.getElementById('kClaName')!;
const kCtxPct = document.getElementById('kCtxPct')!;
const kCtxVal = document.getElementById('kCtxVal')!;
const kCtxSrc = document.getElementById('kCtxSrc')!;
const kGemPct = document.getElementById('kGemPct')!;
const kGemVal = document.getElementById('kGemVal')!;
const kGemSub = document.getElementById('kGemSub')!;
const kClaPct = document.getElementById('kClaPct')!;
const kClaVal = document.getElementById('kClaVal')!;
const kClaSub = document.getElementById('kClaSub')!;
const affEl = document.getElementById('affEl')!;
const galleryTitle = document.getElementById('galleryTitle')!;
const galleryCount = document.getElementById('galleryCount')!;
const galleryTip = document.getElementById('galleryTip')!;
const histHead = document.getElementById('histHead')!;
const histList = document.getElementById('histList')!;
const previewRow = document.getElementById('previewRow')!;
const wardrobeRow = document.getElementById('wardrobeRow')!;
const wardrobeStatus = document.getElementById('wardrobeStatus')!;
const personaChips = document.getElementById('personaChips')!;
const btnPersonaAuto = document.getElementById('btnPersonaAuto') as HTMLButtonElement;
const btnClonePreview = document.getElementById('btnClonePreview') as HTMLButtonElement;
const btnBgPreview = document.getElementById('btnBgPreview') as HTMLButtonElement;
const galleryRoot = document.getElementById('galleryRoot')!;

let currentTheme: 'dark' | 'light' = 'dark';
let manualThemeLock = false;
let latestSnap: TelemetrySnapshot | null = null;
let previewMood: PetMood | null = null;
let previewPersona: PersonaId | null = null;
let tempMood: { mood: PetMood; bubble: string; until: number } | null = null;
let patResetTimer: number | null = null;
let canCallTools = false;
let resolveMcpReady: (() => void) | null = null;
const mcpReadyPromise = new Promise<void>((r) => { resolveMcpReady = r; });
let pollInFlight = false;
let selectedOutfitMode: OutfitMode = 'auto';

const pillMap = new Map<string, HTMLButtonElement>();
const wbBtnMap = new Map<OutfitMode, HTMLButtonElement>();
const chipMap = new Map<PersonaId, HTMLButtonElement>();
const avatarImgMap = new Map<PersonaId, HTMLImageElement>();
const tileList: Array<{ el: HTMLButtonElement; persona: PersonaId; mood: PetMood }> = [];
const tileImgRefs: Array<{ img: HTMLImageElement; persona: PersonaId; spriteKey: string; mood: PetMood }> = [];
interface GalleryAnimTile {
  el: HTMLButtonElement;
  img: HTMLImageElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  persona: PersonaId;
  mood: PetMood;
  stripAction: string | null;
  frameMs: number;
  frames: string[];
  every: number;
  visible: boolean;
  lastDrawImg: HTMLImageElement | null;
  lastDrawIdx: number;
  canvasActive: boolean;
}
const runTileImgs: GalleryAnimTile[] = [];
const tileElemToAnim = new WeakMap<Element, GalleryAnimTile>();
let galleryObserver: IntersectionObserver | null = null;
const MAX_STAGE_STRIP_CACHE = 120;
const stageStripCache = new Map<string, { img: HTMLImageElement; cols: number; cyclic: boolean; ready: boolean; failed: boolean }>();
const mcpStripUriCache = new Map<string, Promise<string | null>>();
let mcpStripInFlight = 0;
const mcpStripQueue: Array<() => void> = [];

function fetchStripUriViaMcp(pid: PersonaId, actionKey: string, fid: FestivalId): Promise<string | null> {
  const key = `${fid}:${pid}:${actionKey}`;
  const cached = mcpStripUriCache.get(key);
  if (cached) return cached;
  const p = new Promise<string | null>((resolve) => {
    const startAfterReady = () => {
      const run = () => {
        if (!canCallTools) {
          mcpStripUriCache.delete(key);
          resolve(null);
          return;
        }
        mcpStripInFlight += 1;
        void app
          .callServerTool({ name: 'get_hajimi_strip', arguments: { personaId: pid, actionKey, festivalId: fid } })
          .then((res) => {
            const sc = res?.structuredContent as { dataUri?: string | null } | undefined;
            if (!sc?.dataUri) mcpStripUriCache.delete(key);
            resolve(sc?.dataUri || null);
          })
          .catch(() => {
            mcpStripUriCache.delete(key);
            resolve(null);
          })
          .finally(() => {
            mcpStripInFlight = Math.max(0, mcpStripInFlight - 1);
            const next = mcpStripQueue.shift();
            if (next) next();
          });
      };
      if (mcpStripInFlight < 6) run();
      else mcpStripQueue.push(run);
    };
    if (canCallTools) {
      startAfterReady();
    } else {
      void Promise.race([
        mcpReadyPromise,
        new Promise<void>((r) => window.setTimeout(r, 4000)),
      ]).then(startAfterReady);
    }
  });
  mcpStripUriCache.set(key, p);
  return p;
}

const FESTIVAL_STAGE_STRIP_OUTFITS = new Set<FestivalId>(['commander', 'christmas', 'spring', 'midautumn', 'halloween']);
const FESTIVAL_STAGE_STRIP_ACTIONS = new Set(['read', 'sew', 'bg', 'coding', 'draw', 'think', 'compact', 'goal']);
const FESTIVAL_STAGE_EXTRA_STRIP_ACTIONS: Partial<Record<FestivalId, Set<string>>> = {
  halloween: new Set(['celebrate', 'summon']),
  commander: new Set(['idle', 'sleepy']),
};

function hasFestivalStageStrip(fid: FestivalId, actionKey: string): boolean {
  if (!FESTIVAL_STAGE_STRIP_OUTFITS.has(fid)) return false;
  return FESTIVAL_STAGE_STRIP_ACTIONS.has(actionKey) || Boolean(FESTIVAL_STAGE_EXTRA_STRIP_ACTIONS[fid]?.has(actionKey));
}

function getStageStrip(pid: PersonaId, actionKey: string, forceBase = false): { img: HTMLImageElement; cols: number; cyclic: boolean; ready: boolean; failed: boolean } | null {
  const useFest = !forceBase && hasFestivalStageStrip(activeFestival, actionKey);
  if (!forceBase && activeFestival !== 'normal' && !useFest) return null;
  const festId: FestivalId = useFest ? activeFestival : 'normal';
  const key = useFest ? `${festId}:${pid}:${actionKey}` : `${pid}:${actionKey}`;
  const hit = stageStripCache.get(key);
  if (hit) {
    stageStripCache.delete(key);
    stageStripCache.set(key, hit);
    return hit;
  }
  const isFile = window.location.protocol === 'file:';
  if (!isFile && !canCallTools) return null; // wait until MCP bridge connects before caching
  while (stageStripCache.size >= MAX_STAGE_STRIP_CACHE) {
    const oldestKey = stageStripCache.keys().next().value;
    if (!oldestKey) break;
    const old = stageStripCache.get(oldestKey);
    stageStripCache.delete(oldestKey);
    if (old) {
      old.ready = false;
      old.img.onload = null;
      old.img.onerror = null;
      old.img.src = '';
    }
  }
  const im = new Image();
  im.decoding = 'async';
  const entry = { img: im, cols: 18, cyclic: false, ready: false, failed: false };
  const mcpKey = `${festId}:${pid}:${actionKey}`;
  const fin = () => {
    if (im.naturalWidth > 0 && im.naturalHeight > 0) {
      const c = Math.max(1, Math.round(im.naturalWidth / im.naturalHeight));
      entry.cols = c;
      entry.cyclic = c === 24 || c === 18 || c === 12;
    }
    entry.ready = true;
    // Release retained base64 data URI promise once decoded into Image bitmap
    mcpStripUriCache.delete(mcpKey);
  };
  let triedMcp = false;
  const loadMcp = () => {
    if (triedMcp || !canCallTools) {
      entry.failed = true;
      return;
    }
    triedMcp = true;
    void fetchStripUriViaMcp(pid, actionKey, festId).then((uri) => {
      if (uri) im.src = uri;
      else entry.failed = true;
    });
  };
  im.onload = () => {
    if (typeof im.decode === 'function') im.decode().then(fin).catch(fin);
    else fin();
  };
  im.onerror = () => loadMcp();
  stageStripCache.set(key, entry);
  if (isFile) {
    im.src = useFest
      ? `../assets/pet/strips/${festId}/${pid}/${actionKey}.webp?v=844`
      : `../assets/pet/strips/${pid}/${actionKey}.webp?v=844`;
  } else {
    loadMcp();
  }
  return entry;
}

let lastStageThemeSig = '';
function applyStageTheme(theme: 'dark' | 'light', themeInfo?: TelemetrySnapshot['theme']): void {
  const pal = themeInfo?.[theme];
  const sig = `${theme}|${currentLang}|${pal?.background || ''}|${pal?.primary || ''}|${pal?.foreground || ''}|${pal?.accent2 || ''}`;
  if (sig === lastStageThemeSig) return;
  lastStageThemeSig = sig;
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  pet.setTheme(theme, themeInfo);
  const st = STAGE_I18N[currentLang];
  btnThemeToggle.textContent = theme === 'light' ? st.themeLight : st.themeDark;
  btnThemeToggle.title = st.themeTitle;
}

function syncAlwaysOnTopUi(val: boolean): void {
  const st = STAGE_I18N[currentLang];
  btnAlwaysOnTop.classList.toggle('gold', val);
  btnAlwaysOnTop.textContent = val ? st.pinBtnOn : st.pinBtn;
  btnAlwaysOnTop.title = st.pinBtnTitle;
  btnAlwaysOnTop.setAttribute('aria-pressed', val ? 'true' : 'false');
}

function syncAlwaysOnTopToServer(alwaysOnTop: boolean): void {
  syncAlwaysOnTopUi(alwaysOnTop);
  if (!canCallTools) return;
  void app
    .callServerTool({ name: 'set_hajimi_prefs', arguments: { alwaysOnTop } })
    .then((res) => {
      if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
    })
    .catch(() => {});
}

btnAlwaysOnTop.addEventListener('click', () => {
  const next = !pet.isAlwaysOnTop();
  pet.setAlwaysOnTop(next, { fromHost: false, silent: false });
  syncAlwaysOnTopToServer(next);
});

btnThemeToggle.addEventListener('click', () => {
  manualThemeLock = true;
  applyStageTheme(currentTheme === 'dark' ? 'light' : 'dark', latestSnap?.theme);
});

function setStageLang(lang: Lang, persist = true): void {
  const next = normalizeLang(lang);
  currentLang = next;
  if (persist) localLangOverrideUntil = Date.now() + 3500;
  if (pet.getLang() !== next) {
    pet.setLang(next, { fromHost: !persist, silent: true });
  }
  applyStageLang();
  if (latestSnap) {
    renderKpisAndHistory(latestSnap);
  }
  if (persist && canCallTools) {
    void app
      .callServerTool({ name: 'set_hajimi_prefs', arguments: { lang: next } })
      .then((res) => {
        if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
      })
      .catch(() => {});
  }
}

btnLangToggle.addEventListener('click', () => {
  setStageLang(currentLang === 'en' ? 'zh' : 'en', true);
});

let lastWardrobeUiSig = '';
function updateWardrobeButtons(): void {
  const sig = `${selectedOutfitMode}|${activeFestival}|${currentLang}`;
  if (sig === lastWardrobeUiSig) return;
  lastWardrobeUiSig = sig;
  const isZh = currentLang === 'zh';
  const fI18n = FESTIVAL_I18N[currentLang];
  wbBtnMap.forEach((btn, mode) => {
    btn.classList.toggle('active', mode === selectedOutfitMode);
    if (mode === 'auto') {
      btn.textContent = isZh ? '自动跟随（统帅/节日）' : 'Auto (Commander / Festivals)';
    } else {
      const m = fI18n[mode];
      btn.textContent = `${FESTIVAL_META[mode].emoji} ${m.name}`;
    }
  });
  const activeMeta = fI18n[activeFestival];
  const emoji = FESTIVAL_META[activeFestival].emoji;
  wardrobeStatus.textContent = selectedOutfitMode === 'auto'
    ? (isZh ? `自动 · 当前：${emoji} ${activeMeta.short}` : `Auto · ${emoji} ${activeMeta.short}`)
    : (isZh ? `手动试穿：${emoji} ${activeMeta.name}` : `Selected: ${emoji} ${activeMeta.name}`);
}

function refreshAllGallerySprites(): void {
  chipMap.forEach((btn, pid) => {
    const img = btn.querySelector('img');
    if (img) img.src = spriteFor(pid, 'wink');
  });
  avatarImgMap.forEach((img, pid) => {
    img.src = spriteFor(pid, 'wink');
  });
  for (const ref of tileImgRefs) {
    ref.img.src = spriteFor(ref.persona, ref.spriteKey);
  }
  for (const entry of runTileImgs) {
    const pack = packForPersona(entry.persona);
    const base = PERSONA_SPRITES[entry.persona] || PERSONA_SPRITES.neon;
    const fPack = activeFestival !== 'normal' ? activeFestivalPack?.[entry.persona] : undefined;
    const openIdle = pack.idle_open || pack.greet || pack.wink || SPRITES.wink;
    if (entry.mood === 'running') {
      const f = (fPack?.sew1 && fPack?.sew2)
        ? [fPack.sew1, fPack.sew2]
        : (activeFestival !== 'normal' && fPack)
          ? [fPack.laptop || fPack.greet || openIdle]
          : ([base.sew1 || base.bg1, base.sew2 || base.bg2].filter(Boolean) as string[]);
      entry.frames = f.length > 0 ? f : [openIdle];
    } else if (entry.mood === 'handoff_commander' || entry.mood === 'handoff_executor') {
      entry.frames = [openIdle];
    } else if (entry.mood === 'coding') {
      const f = (fPack?.coding1 && fPack?.coding2)
        ? [fPack.coding1, fPack.coding2]
        : (activeFestival !== 'normal' && fPack?.laptop)
          ? [fPack.laptop]
          : ([base.coding1 || base.laptop, base.coding2].filter(Boolean) as string[]);
      entry.frames = f.length > 0 ? f : [openIdle];
    } else if (entry.mood === 'reading') {
      const f = (fPack?.read1 && fPack?.read2)
        ? [fPack.read1, fPack.read2]
        : (activeFestival !== 'normal' && fPack?.read)
          ? [fPack.read]
          : ([base.read1 || base.read, base.read2].filter(Boolean) as string[]);
      entry.frames = f.length > 0 ? f : [openIdle];
    } else if (entry.mood === 'thinking') {
      if (entry.persona === 'neon') {
        const pose = (activeFestival !== 'normal' && fPack?.think) ? fPack.think : (base.think1 || base.think || openIdle);
        entry.frames = [pose];
      } else if (activeFestival !== 'normal' && fPack?.think1 && fPack?.think2) {
        entry.frames = [fPack.think1, fPack.think2];
      } else if (activeFestival !== 'normal' && fPack?.think) {
        entry.frames = [fPack.think];
      } else {
        const f = [base.think1 || base.think, base.think2].filter(Boolean) as string[];
        entry.frames = f.length > 0 ? f : [openIdle];
      }
    } else if (entry.mood === 'bg_tasks') {
      entry.frames = (activeFestival !== 'normal' && fPack)
        ? ((fPack.bg1 && fPack.bg2) ? [fPack.bg1, fPack.bg2] : [fPack.bg1 || fPack.greet || openIdle])
        : ([base.bg1, base.bg2].filter(Boolean) as string[]);
    } else if (entry.mood === 'celebrate') {
      entry.frames = [pack.jump || pack.cheer || pack.greet || openIdle];
    } else if (entry.mood === 'summoning') {
      entry.frames = [pack.summon1 || pack.summon2 || openIdle];
    } else if (entry.mood === 'drawing') {
      entry.frames = (activeFestival !== 'normal' && fPack)
        ? ((fPack.draw1 && fPack.draw2) ? [fPack.draw1, fPack.draw2] : [fPack.draw1 || fPack.greet || openIdle])
        : ([base.draw1, base.draw2].filter(Boolean) as string[]);
    } else if (entry.mood === 'compacting') {
      entry.frames = [pack.compact1, pack.compact2].filter(Boolean) as string[];
    } else if (entry.mood === 'goal') {
      entry.frames = [(activeFestival !== 'normal' && fPack?.goal) ? fPack.goal : (pack.goal || pack.greet || openIdle)];
    } else if (entry.mood === 'idle') {
      entry.frames = [openIdle];
    } else if (entry.mood === 'sleepy') {
      entry.frames = [pack.sleep || openIdle];
    } else if (entry.mood === 'error') {
      entry.frames = [pack.error || pack.think || openIdle];
    }
    entry.lastDrawImg = null;
    entry.lastDrawIdx = -1;
    if (entry.frames.length > 0) entry.img.src = entry.frames[0];
  }
}

for (const mode of WARDROBE_MODES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pill' + (mode === 'auto' ? ' active' : '');
  b.addEventListener('click', () => {
    selectedOutfitMode = mode;
    const targetFid: FestivalId = mode === 'auto'
      ? (latestSnap?.festival?.autoTarget || (latestSnap?.orchestrator?.role === 'commander' ? 'commander' : (latestSnap?.festival?.detectedToday || 'normal')))
      : mode;
    void pet.setFestival(targetFid, mode);
    updateWardrobeButtons();
    if (!canCallTools) return;
    void app
      .callServerTool({ name: 'set_hajimi_prefs', arguments: { outfitMode: mode } })
      .then((res) => {
        if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
      })
      .catch(() => {});
  });
  wbBtnMap.set(mode, b);
  wardrobeRow.appendChild(b);
}

let lastSelectionUiSig = '';
function updateSelectionUi(): void {
  const activeClone = pet.isClonePreview();
  const activeBg = pet.isBgPreview();
  const aot = pet.isAlwaysOnTop();
  const sig = `${previewMood ?? ''}|${previewPersona ?? ''}|${currentLang}|${activeClone ? 1 : 0}|${activeBg ? 1 : 0}|${aot ? 1 : 0}`;
  if (sig === lastSelectionUiSig) return;
  lastSelectionUiSig = sig;

  const isZh = currentLang === 'zh';
  const st = STAGE_I18N[currentLang];
  const mMap = MOOD_I18N[currentLang];
  const pMap = PERSONA_I18N[currentLang];
  pillMap.forEach((btn, k) => {
    btn.classList.toggle('active', k === (previewMood ?? 'live'));
    btn.textContent = k === 'live' ? st.liveBadge : (mMap[k]?.label || k);
  });
  btnPersonaAuto.classList.toggle('active', previewPersona === null);
  chipMap.forEach((btn, pid) => btn.classList.toggle('active', previewPersona === pid));
  tileList.forEach(({ el, persona, mood }) => {
    el.classList.toggle('active', previewPersona === persona && previewMood === mood);
  });

  if (previewPersona && previewMood) {
    badge.textContent = `${isZh ? '预览：' : 'Preview: '}${pMap[previewPersona].short} · ${mMap[previewMood]?.label || previewMood}`;
  } else if (previewPersona) {
    badge.textContent = `${isZh ? '预览：' : 'Preview: '}${pMap[previewPersona].short}`;
  } else if (previewMood) {
    badge.textContent = `${isZh ? '预览：' : 'Preview: '}${mMap[previewMood]?.label || previewMood}`;
  } else {
    badge.textContent = st.liveBadge;
  }

  btnClonePreview.classList.toggle('active', activeClone);
  btnClonePreview.textContent = activeClone
    ? (isZh ? '✦ 关闭分身预览' : '✦ Stop ×3 Clones')
    : st.clonePreviewBtn;
  btnBgPreview.classList.toggle('active', activeBg);
  btnBgPreview.textContent = activeBg
    ? (isZh ? '⚙ 关闭后台预览' : '⚙ Stop ×3 BG')
    : st.bgPreviewBtn;
  syncAlwaysOnTopUi(aot);
}

let lastStageOverridePersona: PersonaId | null | undefined = undefined;
function applyStagePreview(scrollIfNeeded = false): void {
  if (previewPersona !== lastStageOverridePersona) {
    lastStageOverridePersona = previewPersona;
    pet.setPersonaOverride(previewPersona);
  }
  const snap = latestSnap ?? makeEmptyPreviewSnap();
  const now = performance.now();
  const useTemp = tempMood && now < tempMood.until;
  pet.update(snap, useTemp ? tempMood!.mood : previewMood, useTemp ? tempMood!.bubble : null);
  updateSelectionUi();
  if (scrollIfNeeded) {
    const rect = heroStage.getBoundingClientRect();
    if (rect.top < 0 || rect.top > window.innerHeight * 0.6) {
      heroStage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

for (const pid of PERSONA_ORDER) {
  const meta = PERSONA_META[pid];
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'p-chip';
  btn.dataset.pid = pid;
  btn.style.setProperty('--chip-c', meta.color);
  btn.style.setProperty('--chip-c2', meta.accent2);
  btn.innerHTML = `
    <img src="${spriteFor(pid, 'wink')}" alt="${esc(pid)}" draggable="false" />
    <span class="p-chip-txt">
      <strong class="chip-name"></strong>
      <small class="chip-role"></small>
    </span>
  `;
  btn.addEventListener('click', () => {
    previewPersona = previewPersona === pid ? null : pid;
    applyStagePreview(false);
  });
  chipMap.set(pid, btn);
  personaChips.appendChild(btn);
}

btnPersonaAuto.addEventListener('click', () => {
  previewPersona = null;
  applyStagePreview(false);
});

for (const id of ACTION_PILL_IDS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pill' + (id === 'live' ? ' active' : '');
  b.addEventListener('click', () => {
    const nextMood = id === 'live' ? null : id;
    if (nextMood && nextMood === previewMood) {
      if (nextMood === 'idle') {
        pet.playIdleDuet();
      } else {
        pet.cycleBubble();
      }
      return;
    }
    previewMood = nextMood;
    applyStagePreview(false);
  });
  pillMap.set(id, b);
  previewRow.appendChild(b);
}

btnClonePreview.addEventListener('click', () => {
  pet.setClonePreview(!pet.isClonePreview());
  updateSelectionUi();
});
btnBgPreview.addEventListener('click', () => {
  pet.setBgPreview(!pet.isBgPreview());
  updateSelectionUi();
});

const galleryGroupRefs: Array<{ id: string; titleEl: HTMLElement; badgeEl: HTMLElement }> = [];
const galleryPersonaRefs: Array<{ pid: PersonaId; nameEl: HTMLElement; roleEl: HTMLElement; tempEl: HTMLElement; subEl: HTMLElement; tryBtn: HTMLButtonElement; avatarImg: HTMLImageElement | null }> = [];
const galleryTileTextRefs: Array<{ tile: HTMLButtonElement; img: HTMLImageElement; labelEl: HTMLElement; hintEl: HTMLElement; pid: PersonaId; mood: PetMood; isClaude: boolean }> = [];

function updateGalleryLang(): void {
  const isZh = currentLang === 'zh';
  const st = STAGE_I18N[currentLang];
  const pMap = PERSONA_I18N[currentLang];
  const tMap = TEMPERAMENT_I18N[currentLang];
  const mMap = MOOD_I18N[currentLang];
  for (const gRef of galleryGroupRefs) {
    const group = st.families.find((f) => f.id === gRef.id);
    if (!group) continue;
    gRef.titleEl.innerHTML = `<i>${group.icon}</i>${esc(group.title)}`;
    gRef.badgeEl.textContent = group.badge;
  }
  for (const pRef of galleryPersonaRefs) {
    const pi = pMap[pRef.pid];
    const ti = tMap[pRef.pid];
    pRef.nameEl.textContent = pi.name;
    pRef.roleEl.textContent = pi.role;
    pRef.tempEl.textContent = ti.badge;
    pRef.subEl.textContent = `${pi.models} · ${pi.desc}`;
    pRef.tryBtn.textContent = isZh ? '在舞台试玩' : 'Try on Stage';
    if (pRef.avatarImg) pRef.avatarImg.alt = pi.name;
  }
  for (const tRef of galleryTileTextRefs) {
    const pi = pMap[tRef.pid];
    const hintsMap = tRef.isClaude ? st.galleryHintsClaude : st.galleryHints;
    const actLabel = mMap[tRef.mood]?.label || tRef.mood;
    const actHint = hintsMap[tRef.mood] || st.galleryHints[tRef.mood] || '';
    tRef.tile.title = isZh ? `在上方舞台试玩：${pi.name} · ${actLabel}` : `Preview on stage: ${pi.name} · ${actLabel}`;
    tRef.img.alt = `${pi.name} ${actLabel}`;
    tRef.labelEl.textContent = actLabel;
    tRef.hintEl.textContent = actHint;
  }
}

function buildGallery(): void {
  if (galleryObserver) {
    galleryObserver.disconnect();
    galleryObserver = null;
  }
  galleryRoot.innerHTML = '';
  avatarImgMap.clear();
  tileList.length = 0;
  tileImgRefs.length = 0;
  runTileImgs.length = 0;
  galleryGroupRefs.length = 0;
  galleryPersonaRefs.length = 0;
  galleryTileTextRefs.length = 0;

  const hasIO = typeof IntersectionObserver !== 'undefined';
  if (hasIO) {
    galleryObserver = new IntersectionObserver(
      (entries) => {
        let anyVisible = false;
        for (const ent of entries) {
          const anim = tileElemToAnim.get(ent.target);
          if (!anim) continue;
          anim.visible = ent.isIntersecting;
          if (anim.visible) {
            anyVisible = true;
            if (anim.stripAction) getStageStrip(anim.persona, anim.stripAction);
          }
        }
        if (anyVisible) startGalleryTicker();
      },
      { rootMargin: '80px 0px', threshold: 0.01 },
    );
  }

  const isZh = currentLang === 'zh';
  const st = STAGE_I18N[currentLang];
  const pMap = PERSONA_I18N[currentLang];
  const tMap = TEMPERAMENT_I18N[currentLang];
  const mMap = MOOD_I18N[currentLang];

  for (const group of st.families) {
    const sec = document.createElement('div');
    sec.className = `gallery-group family-${group.id}`;
    sec.innerHTML = `
      <div class="group-head">
        <span class="group-title"><i>${group.icon}</i>${esc(group.title)}</span>
        <span class="group-badge">${esc(group.badge)}</span>
      </div>
    `;
    galleryGroupRefs.push({
      id: group.id,
      titleEl: sec.querySelector('.group-title') as HTMLElement,
      badgeEl: sec.querySelector('.group-badge') as HTMLElement,
    });

    const list = document.createElement('div');
    list.className = 'persona-list';

    for (const pid of group.ids) {
      const meta = PERSONA_META[pid];
      const pi = pMap[pid];
      const temp = PERSONA_TEMPERAMENT[pid];
      const ti = tMap[pid];
      const card = document.createElement('article');
      card.className = 'persona-card';
      card.dataset.persona = pid;
      card.dataset.temperament = temp.tier;
      card.style.setProperty('--card-c', meta.color);
      card.style.setProperty('--card-c2', meta.accent2);

      const head = document.createElement('div');
      head.className = 'pc-head';
      head.innerHTML = `
        <div class="pc-identity">
          <div class="pc-avatar">
            <img src="${spriteFor(pid, 'wink')}" alt="${esc(pi.name)}" draggable="false" />
          </div>
          <div class="pc-info">
            <div class="pc-name">
              <span class="pc-emblem">${group.id === 'claude' ? '✳' : '✦'}</span>
              <strong class="pc-name-txt">${esc(pi.name)}</strong>
              <span class="pc-role pc-role-main">${esc(pi.role)}</span>
              <span class="pc-role pc-role-temp" style="opacity:0.9;">${esc(ti.badge)}</span>
            </div>
            <div class="pc-sub">${esc(pi.models)} · ${esc(pi.desc)}</div>
          </div>
        </div>
        <button type="button" class="pc-try-btn">${isZh ? '在舞台试玩' : 'Try on Stage'}</button>
      `;
      const avImg = head.querySelector('.pc-avatar img') as HTMLImageElement | null;
      if (avImg) avatarImgMap.set(pid, avImg);
      const tryBtn = head.querySelector('.pc-try-btn') as HTMLButtonElement;
      galleryPersonaRefs.push({
        pid,
        nameEl: head.querySelector('.pc-name-txt') as HTMLElement,
        roleEl: head.querySelector('.pc-role-main') as HTMLElement,
        tempEl: head.querySelector('.pc-role-temp') as HTMLElement,
        subEl: head.querySelector('.pc-sub') as HTMLElement,
        tryBtn,
        avatarImg: avImg,
      });
      tryBtn.addEventListener('click', () => {
        previewPersona = pid;
        if (!previewMood) previewMood = 'idle';
        applyStagePreview(true);
      });

      const grid = document.createElement('div');
      grid.className = 'action-grid';

      for (const act of GALLERY_ACTIONS) {
        const isClaude = group.id === 'claude';
        const hintsMap = isClaude ? st.galleryHintsClaude : st.galleryHints;
        const actLabel = mMap[act.mood]?.label || act.mood;
        const actHint = hintsMap[act.mood] || st.galleryHints[act.mood] || '';
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'action-tile';
        tile.dataset.persona = pid;
        tile.dataset.mood = act.mood;
        tile.title = isZh ? `在上方舞台试玩：${pi.name} · ${actLabel}` : `Preview on stage: ${pi.name} · ${actLabel}`;

        const tileFxGlyph = isClaude && act.mood === 'celebrate'
          ? '✳'
          : isClaude && act.mood === 'drawing'
            ? '🖌️'
            : act.fx;
        const fxHtml = act.mood === 'compacting'
          ? `<span class="t-pack-snap">${isClaude ? '✳' : '✦'}</span><span class="t-pack-note">♪</span>`
          : act.mood === 'summoning'
            ? `<span class="t-seal-floor"></span><span class="t-poof t-poof-l"></span><span class="t-poof t-poof-r"></span>`
            : (tileFxGlyph ? `<span class="t-fx t-fx-${act.mood}">${esc(tileFxGlyph)}</span>` : '');
        tile.innerHTML = `
          <div class="t-stage">
            ${fxHtml}
            <img src="${spriteFor(pid, act.spriteKey)}" alt="${esc(pi.name)} ${esc(actLabel)}" decoding="async" draggable="false" />
            <canvas class="t-cv" width="136" height="136" aria-hidden="true"></canvas>
          </div>
          <span class="t-label">${esc(actLabel)}</span>
          <span class="t-hint">${esc(actHint)}</span>
        `;

        const imgEl = tile.querySelector('img') as HTMLImageElement;
        const cvEl = tile.querySelector('.t-cv') as HTMLCanvasElement;
        const cvCtx = cvEl.getContext('2d');
        galleryTileTextRefs.push({
          tile,
          img: imgEl,
          labelEl: tile.querySelector('.t-label') as HTMLElement,
          hintEl: tile.querySelector('.t-hint') as HTMLElement,
          pid,
          mood: act.mood,
          isClaude,
        });
        tileImgRefs.push({ img: imgEl, persona: pid, spriteKey: act.spriteKey, mood: act.mood });
        const t = PERSONA_TEMPERAMENT[pid];
        const base = PERSONA_SPRITES[pid] || PERSONA_SPRITES.neon;
        const pack = packForPersona(pid);
        const pushAnim = (stripAction: string | null, frameMs: number, frames: string[], every: number) => {
          const anim: GalleryAnimTile = {
            el: tile, img: imgEl, canvas: cvEl, ctx: cvCtx, persona: pid, mood: act.mood,
            stripAction, frameMs, frames, every, visible: !hasIO,
            lastDrawImg: null, lastDrawIdx: -1, canvasActive: false,
          };
          runTileImgs.push(anim);
          tileElemToAnim.set(tile, anim);
          galleryObserver?.observe(tile);
        };
        if (act.mood === 'idle') {
          pushAnim('idle', 180, [pack.idle_open || pack.wink || SPRITES.wink], 3);
        } else if (act.mood === 'sleepy') {
          pushAnim('sleepy', 240, [pack.sleep || pack.wink || SPRITES.wink], 4);
        } else if (act.mood === 'error') {
          pushAnim('error', 180, [pack.error || pack.think || pack.wink || SPRITES.wink], 3);
        } else if (act.mood === 'running') {
          const frames = [pack.sew1 || base.sew1, pack.sew2 || base.sew2].filter(Boolean) as string[];
          if (frames.length > 0) pushAnim('sew', t.sewFrameMs, frames, Math.max(1, Math.round(t.sewFrameMs / 75)));
        } else if (act.mood === 'reading') {
          const frames = [pack.read1 || base.read1 || pack.read, pack.read2 || base.read2].filter(Boolean) as string[];
          if (frames.length > 0) pushAnim('read', t.readFrameMs, frames, Math.max(2, Math.round(t.readFrameMs / 75)));
        } else if (act.mood === 'thinking') {
          const fPack = activeFestival !== 'normal' ? activeFestivalPack?.[pid] : null;
          let frames: string[];
          const useThinkStrip = activeFestival === 'normal' || FESTIVAL_STAGE_STRIP_OUTFITS.has(activeFestival);
          if (pid === 'neon') {
            frames = [(fPack?.think) ? fPack.think : (base.think1 || base.think || pack.wink)];
          } else if (fPack?.think1 && fPack?.think2) {
            frames = [fPack.think1, fPack.think2];
          } else if (fPack?.think) {
            frames = [fPack.think];
          } else {
            frames = [base.think1 || pack.think, base.think2].filter(Boolean) as string[];
          }
          if (frames.length > 0) pushAnim(useThinkStrip ? 'think' : null, t.thinkFrameMs, frames, Math.max(3, Math.round(t.thinkFrameMs / 75)));
        } else if (act.mood === 'coding') {
          const fPack = activeFestival !== 'normal' ? activeFestivalPack?.[pid] : null;
          const frames = (fPack?.coding1 && fPack?.coding2)
            ? [fPack.coding1, fPack.coding2]
            : (activeFestival !== 'normal' && fPack?.laptop)
              ? [fPack.laptop]
              : ([base.coding1 || pack.laptop, base.coding2].filter(Boolean) as string[]);
          if (frames.length > 0) pushAnim('coding', t.codeMs, frames, Math.max(1, Math.round(t.codeMs / 75)));
        } else if (act.mood === 'celebrate') {
          const frames = [pack.jump || pack.cheer || pack.greet || SPRITES.wink];
          pushAnim('celebrate', Math.round(t.celCycleMs / 2), frames, Math.max(3, Math.round(t.celCycleMs / 240)));
        } else if (act.mood === 'goal') {
          pushAnim('goal', 220, [pack.goal || pack.greet || pack.wink || SPRITES.wink], 3);
        } else if (act.mood === 'drawing') {
          const fPack = activeFestival !== 'normal' ? activeFestivalPack?.[pid] : null;
          const frames = (activeFestival !== 'normal' && fPack)
            ? ((fPack.draw1 && fPack.draw2) ? [fPack.draw1, fPack.draw2] : [fPack.draw1 || fPack.greet || pack.wink])
            : ([base.draw1, base.draw2].filter(Boolean) as string[]);
          if (frames.length > 0) pushAnim('draw', t.drawMs, frames, Math.max(2, Math.round(t.drawMs / 75)));
        } else if (act.mood === 'summoning') {
          const frames = [pack.summon1 || pack.summon2 || pack.wink || SPRITES.wink];
          pushAnim('summon', t.summonMs, frames, Math.max(2, Math.round(t.summonMs / 75)));
        } else if (act.mood === 'compacting') {
          const frames = [pack.compact1, pack.compact2].filter(Boolean) as string[];
          if (frames.length > 0) pushAnim('compact', t.compactMs, frames, Math.max(4, Math.round(t.compactMs / 75)));
        } else if (act.mood === 'bg_tasks') {
          const fPack = activeFestival !== 'normal' ? activeFestivalPack?.[pid] : null;
          const frames = (activeFestival !== 'normal' && fPack)
            ? ((fPack.bg1 && fPack.bg2) ? [fPack.bg1, fPack.bg2] : [fPack.bg1 || fPack.greet || pack.wink])
            : ([base.bg1, base.bg2].filter(Boolean) as string[]);
          if (frames.length > 0) pushAnim('bg', t.bgMs, frames, Math.max(2, Math.round(t.bgMs / 75)));
        } else if (act.mood === 'handoff_commander' || act.mood === 'handoff_executor') {
          pushAnim(null, 260, [pack.idle_open || pack.greet || pack.wink || SPRITES.wink], 7);
        }

        tile.addEventListener('click', () => {
          if (previewPersona === pid && previewMood === act.mood) {
            pet.cycleBubble();
            return;
          }
          previewPersona = pid;
          previewMood = act.mood;
          applyStagePreview(true);
        });

        tileList.push({ el: tile, persona: pid, mood: act.mood });
        grid.appendChild(tile);
      }

      card.appendChild(head);
      card.appendChild(grid);
      list.appendChild(card);
    }

    sec.appendChild(list);
    galleryRoot.appendChild(sec);
  }
}

function applyStageLang(): void {
  const isZh = currentLang === 'zh';
  const st = STAGE_I18N[currentLang];
  const ui = UI_STRINGS[currentLang];
  const pMap = PERSONA_I18N[currentLang];

  stageTitle.textContent = st.title;
  btnLangToggle.textContent = ui.langBtnLabel;
  btnLangToggle.title = ui.langBtnTitle;
  patBtnText.textContent = st.patBtn;
  btnRefresh.textContent = st.refreshBtn;
  hintLine.textContent = st.hintLine;
  lblPersonaSwitch.textContent = st.personaSwitchTitle;
  btnPersonaAuto.textContent = st.autoFollow;
  lblActionPreview.textContent = st.actionPreviewTitle;
  lblWardrobeTitle.textContent = st.wardrobeTitle;
  kCtxName.textContent = st.kpiContext;
  kCacheName.textContent = st.kpiCache;
  kGemName.textContent = isZh ? 'Gemini 5h/周' : 'Gemini 5h / Wk';
  kClaName.textContent = isZh ? 'Claude 5h/周' : 'Claude 5h / Wk';
  galleryTitle.textContent = st.galleryTitle;
  galleryCount.textContent = isZh ? '6 款形象 × 15 组动作 = 90 个实时动画' : '6 Personas × 15 Actions = 90 Live Animations';
  galleryTip.textContent = st.gallerySub;
  histHead.textContent = st.historyTitle;

  if (!latestSnap) {
    modelTag.textContent = st.detecting;
    kCtxSrc.textContent = isZh ? '等待会话数据' : 'Waiting for session';
    kCacheSub.textContent = isZh ? '等待会话数据' : 'Waiting for session';
    kCacheTip.innerHTML = `<div class="kt-head"><span>${esc(ui.cacheTipTitle)}</span></div><div class="kt-empty">${esc(ui.cacheWaiting)}</div>`;
    kGemSub.textContent = isZh ? '配额池未加载' : 'Quota pool pending';
    kClaSub.textContent = isZh ? '配额池未加载' : 'Quota pool pending';
    histList.innerHTML = `<li class="empty">${esc(st.historyEmpty)}</li>`;
  }

  chipMap.forEach((btn, pid) => {
    const pi = pMap[pid];
    const nEl = btn.querySelector('.chip-name');
    const rEl = btn.querySelector('.chip-role');
    if (nEl) nEl.textContent = pi.name;
    if (rEl) rEl.textContent = pi.role;
  });

  lastStageThemeSig = '';
  lastWardrobeUiSig = '';
  lastSelectionUiSig = '';
  lastStageCacheTipSig = '';
  lastStageHistSig = '';
  applyStageTheme(currentTheme, latestSnap?.theme);
  updateWardrobeButtons();
  updateSelectionUi();
  if (tileList.length === 0) {
    buildGallery();
  } else {
    updateGalleryLang();
  }
}

let galleryRaf: number | null = null;
let galleryLastStepAt = 0;
let galleryStartAt = 0;
const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function crispStageKeyframes(cols: number): number[] {
  if (cols === 24) return [0, 4, 8, 12, 16, 20];
  if (cols === 20) return [0, 5, 10, 15];
  if (cols === 18) return Array.from({ length: 17 }, (_, i) => i);
  if (cols === 16) return [0, 4, 8, 12];
  if (cols === 9 || cols === 10) return [0, cols - 1];
  return Array.from({ length: Math.max(1, cols) }, (_, i) => i);
}
const stageKfCache = new Map<number, number[]>();
function getCachedStageKeyframes(cols: number): number[] {
  let cached = stageKfCache.get(cols);
  if (!cached) {
    cached = crispStageKeyframes(cols);
    stageKfCache.set(cols, cached);
  }
  return cached;
}

function drawGalleryStrip(
  item: GalleryAnimTile,
  entry: { img: HTMLImageElement; cols: number; cyclic: boolean },
  norm: number,
  cyclic: boolean,
): void {
  const ctx = item.ctx;
  if (!ctx || !entry.img.naturalWidth || !entry.img.naturalHeight) return;
  const keys = getCachedStageKeyframes(entry.cols);
  let idx: number;
  if (cyclic) {
    const w = ((norm % 1) + 1) % 1;
    idx = keys[Math.floor(w * keys.length) % keys.length];
  } else {
    const c = Math.max(0, Math.min(1, norm));
    idx = keys[Math.round(c * (keys.length - 1))];
  }
  if (entry.img === item.lastDrawImg && idx === item.lastDrawIdx) return;
  item.lastDrawImg = entry.img;
  item.lastDrawIdx = idx;

  const sw = entry.img.naturalWidth / entry.cols;
  const sh = entry.img.naturalHeight;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  ctx.clearRect(0, 0, cw, ch);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = 1;
  ctx.drawImage(entry.img, idx * sw, 0, sw, sh, 0, 0, cw, ch);
}

const GALLERY_FRAME_INTERVAL_MS = 50;
const STAGE_SPEED_MAP: Record<PersonaId, number> = {
  hydrogen: 0.64, helium: 0.70, sonnet: 0.78, neon: 1.12, carbon: 1.28, opus: 1.36,
};

function galleryTickStep(now: number): void {
  if (document.hidden || prefersReduced) {
    galleryRaf = null;
    return;
  }
  if (galleryLastStepAt > 0 && (now - galleryLastStepAt) < GALLERY_FRAME_INTERVAL_MS) {
    galleryRaf = requestAnimationFrame(galleryTickStep);
    return;
  }
  galleryLastStepAt = now;
  const elapsed = now - galleryStartAt;
  let visibleCount = 0;
  for (const item of runTileImgs) {
    if (!item.visible) continue;
    visibleCount += 1;
    if (item.mood === 'handoff_commander' || item.mood === 'handoff_executor') {
      drawGalleryHandoffTurnaround(item, elapsed);
      continue;
    }
    const strip = item.stripAction ? getStageStrip(item.persona, item.stripAction) : null;
    if (strip && strip.ready && !strip.failed && item.ctx) {
      setTileCanvasActive(item, true);
      const tCfg = PERSONA_TEMPERAMENT[item.persona] || PERSONA_TEMPERAMENT.neon;
      const tierScale = STAGE_SPEED_MAP[item.persona] ?? (tCfg.tier === 'turbo' ? 0.70 : (tCfg.tier === 'titan' ? 1.30 : 1.12));
      const keys = getCachedStageKeyframes(strip.cols);
      if (keys.length >= 15) {
        const effScale = (item.stripAction === 'idle' || item.stripAction === 'sleepy' || item.stripAction === 'think')
          ? Math.min(1.25, Math.max(0.88, tierScale))
          : tierScale;
        const baseMs = item.stripAction === 'sleepy' ? 2800
          : item.stripAction === 'idle' ? 2500
            : item.stripAction === 'think' ? 2350
              : item.stripAction === 'read' ? 2100
                : item.stripAction === 'draw' ? 2100
                  : item.stripAction === 'compact' ? 1950
                    : item.stripAction === 'coding' ? 1650
                      : item.stripAction === 'sew' ? 1750 : 1950;
        const cyclicMs = Math.round(baseMs * effScale);
        const phase = (elapsed % cyclicMs) / cyclicMs;
        drawGalleryStrip(item, strip, phase, true);
      } else if (keys.length >= 12) {
        const baseMs = item.stripAction === 'sew' ? 880 : item.stripAction === 'coding' ? 920 : item.stripAction === 'bg' ? 1080 : 1020;
        const cyclicMs = Math.round(baseMs * tierScale);
        const phase = (elapsed % cyclicMs) / cyclicMs;
        drawGalleryStrip(item, strip, phase, true);
      } else if (keys.length >= 4) {
        const baseMs = item.stripAction === 'coding' ? 760 : item.stripAction === 'sew' ? 780 : item.stripAction === 'read' ? 960 : item.stripAction === 'draw' ? 900 : item.stripAction === 'compact' ? 900 : item.stripAction === 'think' ? 1080 : 880;
        const cyclicMs = Math.round(baseMs * tierScale);
        const phase = (elapsed % cyclicMs) / cyclicMs;
        drawGalleryStrip(item, strip, phase, true);
      } else {
        const twoMs = Math.round((item.stripAction === 'sew' ? 760 : item.stripAction === 'bg' ? 860 : 820) * tierScale);
        const phase = (elapsed % twoMs) / twoMs;
        drawGalleryStrip(item, strip, phase < 0.5 ? 0 : 1, false);
      }
    } else {
      // Show crisp single pose cleanly (zero 2-frame hard-cutting); smooth CSS micro-animations handle motion when no strip is active
      setTileCanvasActive(item, false);
      const holdSrc = item.frames[0];
      if (holdSrc && item.img.src !== holdSrc) item.img.src = holdSrc;
    }
  }
  if (visibleCount === 0) {
    // No gallery tiles currently in viewport — pause rAF completely until IntersectionObserver wakes it!
    galleryRaf = null;
    return;
  }
  galleryRaf = requestAnimationFrame(galleryTickStep);
}

function startGalleryTicker(): void {
  if (prefersReduced || document.hidden || galleryRaf !== null || runTileImgs.length === 0) return;
  galleryStartAt = performance.now();
  galleryLastStepAt = 0;
  galleryRaf = requestAnimationFrame(galleryTickStep);
}

function stopGalleryTicker(): void {
  if (galleryRaf !== null) {
    cancelAnimationFrame(galleryRaf);
    galleryRaf = null;
  }
}

let stagePollTimer: number | null = null;
const STAGE_POLL_INTERVAL_MS = 1250;

function startStagePoller(): void {
  if (stagePollTimer !== null || document.hidden || !canCallTools) return;
  stagePollTimer = window.setInterval(() => {
    if (!document.hidden && canCallTools) void poll();
  }, STAGE_POLL_INTERVAL_MS);
}

function stopStagePoller(): void {
  if (stagePollTimer !== null) {
    window.clearInterval(stagePollTimer);
    stagePollTimer = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopGalleryTicker();
    stopStagePoller();
  } else {
    startGalleryTicker();
    if (canCallTools) {
      void poll();
      startStagePoller();
    }
  }
});

function renderGroupKpi(
  group: { name: string; buckets: Record<string, { available: boolean; remainingPercent: number; remainingFraction: number; resetTime: string; resetText: string }> } | undefined,
  pctEl: HTMLElement,
  valEl: HTMLElement,
  subEl: HTMLElement,
  normalColor: string,
): void {
  const isZh = currentLang === 'zh';
  const ui = UI_STRINGS[currentLang];
  if (!group) {
    pctEl.textContent = '--';
    valEl.textContent = ui.noData;
    subEl.textContent = isZh ? '等待配额同步' : 'Waiting for quota sync';
    return;
  }
  const b5 = group.buckets?.['5h'];
  const bw = group.buckets?.weekly;
  const p5 = b5?.available ? `${b5.remainingPercent}%` : '--';
  const pw = bw?.available ? `${bw.remainingPercent}%` : '--';
  const low = Boolean((b5?.available && b5.remainingFraction < 0.25) || (bw?.available && bw.remainingPercent <= 10));
  pctEl.textContent = p5;
  pctEl.style.color = low ? '#FB7185' : normalColor;
  valEl.textContent = `5h ${p5} · ${ui.wkShort} ${pw}`;
  const rst = b5?.available && b5.resetTime
    ? (isZh ? `5h ${fmtCountdown(b5.resetTime, b5.resetText, currentLang)}后重置` : `5h resets in ${fmtCountdown(b5.resetTime, b5.resetText, currentLang)}`)
    : (b5?.available ? (isZh ? '5h 满额' : '5h Full') : (isZh ? '等待刷新' : 'Pending'));
  subEl.textContent = rst;
}

let lastStageCacheTipSig = '';
let lastStageHistSig = '';

function renderKpisAndHistory(snap: TelemetrySnapshot): void {
  const isZh = currentLang === 'zh';
  const st = STAGE_I18N[currentLang];
  const ui = UI_STRINGS[currentLang];
  const tLabels = TOOL_LABELS_I18N[currentLang];
  const mMap = MOOD_I18N[currentLang];

  modelTag.textContent = snap.modelShort || snap.modelName || snap.quota?.groupName || st.detecting;
  const bondInfo = getBondInfo(snap.profile?.affection ?? 0, currentLang);
  affEl.textContent = `${bondInfo.icon} Lv.${bondInfo.level} · ${bondInfo.title}`;
  patBtn.title = bondTooltip(bondInfo, currentLang);

  const ctx = snap.context;
  const pct = ctx?.available ? Math.round(ctx.usedRatio * 100) : null;
  kCtxPct.textContent = pct !== null ? `${pct}%` : '--';
  kCtxPct.style.color = pct !== null && pct >= 90 ? '#F472B6' : pct !== null && pct >= 75 ? '#F6C177' : '#8B7CFF';
  kCtxVal.textContent = ctx?.available ? `${fmtTokens(ctx.usedTokens)} / ${fmtTokens(ctx.limitTokens)}` : ui.noData;
  kCtxSrc.textContent = ctx?.source || (isZh ? '未检测到会话日志' : 'No session transcript');

  const cache = ctx?.cache;
  if (cache?.available) {
    const byModel: CacheModelMetric[] = Array.isArray(cache.byModel) ? cache.byModel : [];
    let cacheSig = `1|${currentLang}|${cache.turnCount}|${cache.sessionCacheReadTokens}|${cache.sessionTotalInputTokens}|${cache.latestAvailable ? 1 : 0}|${cache.latestCacheReadTokens}|${cache.latestTotalInputTokens}|${cache.subagentCount || 0}`;
    for (let i = 0; i < byModel.length; i++) {
      const m = byModel[i];
      cacheSig += `|${m.model}:${m.turnCount}:${m.sessionCacheReadTokens}:${m.sessionTotalInputTokens}:${Math.round(m.latestHitPercent)}`;
    }
    if (cacheSig !== lastStageCacheTipSig) {
      lastStageCacheTipSig = cacheSig;
      const health = resolveCacheHealth(cache);
      const sessPct = Math.max(0, Math.min(100, Math.round(cache.sessionHitPercent)));
      const lastAvail = Boolean(cache.latestAvailable);
      const lastPct = lastAvail ? Math.max(0, Math.min(100, Math.round(cache.latestHitPercent))) : 0;
      const sessCachedStr = fmtTokens(cache.sessionCacheReadTokens);
      const sessTotalStr = fmtTokens(cache.sessionTotalInputTokens);
      const lastCachedStr = fmtTokens(cache.latestCacheReadTokens);
      const lastTotalStr = fmtTokens(cache.latestTotalInputTokens);
      const sessCls = health === 'low' ? ' low' : health === 'warn' ? ' warn' : '';
      const lastMiss = Boolean(lastAvail && cache.turnCount >= 2 && lastPct === 0);
      const lastWarn = Boolean(lastAvail && !lastMiss && cache.latestHitRatio < 0.5);
      const lastCls = !lastAvail ? ' dim' : lastMiss ? ' low' : lastWarn ? ' warn' : '';
      const subCnt = Math.max(0, Math.round(Number(cache.subagentCount || 0)));
      const callsMeta = subCnt > 0
        ? `${ui.cacheCallsFmt(cache.turnCount)} · ${ui.cacheSubagentsFmt(subCnt)}`
        : ui.cacheCallsFmt(cache.turnCount);
      const subParts = [`${sessCachedStr} / ${sessTotalStr}`];
      if (byModel.length >= 2) subParts.push(ui.cacheModelsFmt(byModel.length));
      if (subCnt > 0) subParts.push(ui.cacheSubagentsFmt(subCnt));
      const modelsHtml = byModel.length > 0
        ? `<div class="kt-models">${byModel.map((m) => {
            const mpct = Math.max(0, Math.min(100, Math.round(m.sessionHitPercent)));
            const mlpct = Math.max(0, Math.min(100, Math.round(m.latestHitPercent)));
            const mTier = cacheRateTier(m.sessionHitRatio, m.turnCount, false);
            const mlTier = cacheRateTier(m.latestHitRatio, m.turnCount, true);
            const dotColor = (m.model === 'compaction' || m.model === 'unknown')
              ? '#94A3B8'
              : ((m.personaId && PERSONA_META[m.personaId as PersonaId]?.color) || '#8B7CFF');
            const mTok = `${fmtTokens(m.sessionCacheReadTokens)} / ${fmtTokens(m.sessionTotalInputTokens)}`;
            return `<div class="kt-m">`
              + `<div class="kt-m-top"><span class="kt-m-dot" style="background:${dotColor};"></span><span class="kt-m-id">${esc(m.model)}</span><span class="kt-pct${mTier ? ` ${mTier}` : ''}">${mpct}%</span></div>`
              + `<div class="kt-m-sub"><span>${esc(ui.cacheModelCallsShortFmt(m.turnCount))} · ${esc(mTok)}</span><span class="kt-m-last${mlTier ? ` ${mlTier}` : ''}">${esc(ui.cacheLastPrefix)} ${mlpct}%</span></div>`
              + `</div>`;
          }).join('')}</div>`
        : '';
      kCachePct.textContent = `${sessPct}%`;
      kCachePct.className = 'k-pct ' + (health === 'low' ? 'low' : health === 'warn' ? 'warn' : 'mint');
      kCacheVal.textContent = `${ui.cacheLastPrefix} ${lastAvail ? `${lastPct}%` : '--'} · ${ui.cacheCallsFmt(cache.turnCount)}`;
      kCacheSub.textContent = subParts.join(' · ');
      kCacheTip.innerHTML = `<div class="kt-head"><span>${esc(ui.cacheTipTitle)}</span><span class="kt-calls">${esc(callsMeta)}</span></div>`
        + `<div class="kt-row"><span class="kt-k">${esc(ui.cacheSessionLabel)}</span><span class="kt-tok">${esc(sessCachedStr)} / ${esc(sessTotalStr)}</span><span class="kt-pct${sessCls}">${sessPct}%</span></div>`
        + `<div class="kt-row"><span class="kt-k">${esc(ui.cacheLatestLabel)}</span><span class="kt-tok">${lastAvail ? `${esc(lastCachedStr)} / ${esc(lastTotalStr)}` : esc(ui.cachePending)}</span><span class="kt-pct${lastCls}">${lastAvail ? `${lastPct}%` : '--'}</span></div>`
        + modelsHtml;
      kCacheCard.removeAttribute('title');
    }
  } else {
    const emptySig = `0|${currentLang}`;
    if (emptySig !== lastStageCacheTipSig) {
      lastStageCacheTipSig = emptySig;
      kCachePct.textContent = '--';
      kCachePct.className = 'k-pct mint';
      kCacheVal.textContent = ui.noData;
      kCacheSub.textContent = isZh ? '等待会话数据' : 'Waiting for session';
      kCacheTip.innerHTML = `<div class="kt-head"><span>${esc(ui.cacheTipTitle)}</span></div><div class="kt-empty">${esc(ui.cacheWaiting)}</div>`;
      kCacheCard.removeAttribute('title');
    }
  }

  const groups = snap.quota?.allGroups || [];
  const gemGroup = groups.find((g) => g.name.toLowerCase().includes('gemini'))
    ?? (snap.quota?.available && snap.quota.groupName.toLowerCase().includes('gemini')
      ? { name: snap.quota.groupName, buckets: { '5h': snap.quota.fiveHour, weekly: snap.quota.weekly } }
      : undefined);
  const claGroup = groups.find((g) => g.name.toLowerCase().includes('claude') || g.name.toLowerCase().includes('gpt'))
    ?? (snap.quota?.available && (snap.quota.groupName.toLowerCase().includes('claude') || snap.quota.groupName.toLowerCase().includes('gpt'))
      ? { name: snap.quota.groupName, buckets: { '5h': snap.quota.fiveHour, weekly: snap.quota.weekly } }
      : undefined);

  renderGroupKpi(gemGroup, kGemPct, kGemVal, kGemSub, '#60A5FA');
  renderGroupKpi(claGroup, kClaPct, kClaVal, kClaSub, '#F6C177');

  const items = (snap.history || []).slice().reverse().slice(0, 6);
  const isClaudeSession = snap.personaId === 'opus' || snap.personaId === 'sonnet';
  let histSig = `${currentLang}|${isClaudeSession ? 1 : 0}|${items.length}`;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    histSig += `|${it.ts}:${it.state}:${it.toolName || ''}:${it.bubble || ''}`;
  }
  if (histSig !== lastStageHistSig) {
    lastStageHistSig = histSig;
    if (items.length === 0) {
      histList.innerHTML = `<li class="empty">${esc(st.historyEmpty)}</li>`;
    } else {
      histList.innerHTML = items
        .map((it) => {
          const d = new Date(it.ts * 1000);
          const t = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
          const m = (it.state in MOOD_LABELS ? it.state : 'idle') as PetMood;
          const c = MOOD_LABELS[m].color;
          const tool = it.toolName ? ` <span class="h-tool">${esc(it.toolName)}</span>` : '';
          const rawText = (it.toolName && tLabels[it.toolName]) || mMap[m]?.bubble || mMap[m]?.label || it.bubble;
          const text = isClaudeSession ? rawText.replace(/✦/g, '✳').replace(/🐾/g, '✳') : rawText;
          return `<li><i style="background:${c}"></i><span>${esc(text)}${tool}</span><time>${t}</time></li>`;
        })
        .join('');
    }
  }
}

function render(snap: TelemetrySnapshot): void {
  latestSnap = snap;
  if (snap.profile?.lang && Date.now() >= localLangOverrideUntil) {
    const incoming = normalizeLang(snap.profile.lang);
    if (incoming !== currentLang) {
      currentLang = incoming;
      pet.setLang(incoming, { fromHost: true, silent: true });
      applyStageLang();
    }
  }
  if (!manualThemeLock && (snap.theme?.mode === 'dark' || snap.theme?.mode === 'light')) {
    applyStageTheme(snap.theme.mode, snap.theme);
  }
  const now = performance.now();
  const useTemp = tempMood && now < tempMood.until;
  if (snap.festival?.outfitMode) {
    selectedOutfitMode = snap.festival.outfitMode;
  }
  if (previewPersona !== lastStageOverridePersona) {
    lastStageOverridePersona = previewPersona;
    pet.setPersonaOverride(previewPersona);
  }
  pet.update(snap, useTemp ? tempMood!.mood : previewMood, useTemp ? tempMood!.bubble : null);
  updateSelectionUi();
  updateWardrobeButtons();
  renderKpisAndHistory(snap);
}

patBtn.addEventListener('click', () => {
  const isClaude = previewPersona === 'opus' || previewPersona === 'sonnet'
    || (!previewPersona && (latestSnap?.personaId === 'opus' || latestSnap?.personaId === 'sonnet'));
  const isZh = currentLang === 'zh';
  tempMood = {
    mood: 'celebrate',
    bubble: isClaude
      ? (isZh ? '收到啦，能量满格 ✳' : 'Received, full energy ✳')
      : (isZh ? '呼噜呼噜~ 最喜欢摸头啦喵 ♡' : 'Purrr~ headpats are the best nya ♡'),
    until: performance.now() + 3000,
  };
  if (patResetTimer !== null) window.clearTimeout(patResetTimer);
  patResetTimer = window.setTimeout(() => {
    patResetTimer = null;
    tempMood = null;
    applyStagePreview(false);
  }, 3050);
  applyStagePreview(false);
  if (!canCallTools) return;
  void app
    .callServerTool({ name: 'interact_hajimi', arguments: { action: 'pat' } })
    .then((res) => {
      if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
    })
    .catch(() => {});
});

async function triggerQuotaRefresh(): Promise<void> {
  if (!canCallTools) return;
  btnRefresh.textContent = currentLang === 'zh' ? '↻ 刷新中…' : '↻ Refreshing…';
  try {
    const res = await app.callServerTool({ name: 'refresh_hajimi_quota', arguments: {} });
    if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
  } catch {
    // ignore transient quota refresh failure
  } finally {
    btnRefresh.textContent = STAGE_I18N[currentLang].refreshBtn;
  }
}

btnRefresh.addEventListener('click', () => {
  void triggerQuotaRefresh();
});

applyStageLang();
startGalleryTicker();

const app = new App({ name: 'Hajimi Starlight Companion', version: '8.4.0' }, {});
app.ontoolinput = () => {};
app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    const snap = result.structuredContent as unknown as TelemetrySnapshot & { previewState?: string };
    if (snap.previewState && snap.previewState in MOOD_LABELS) {
      previewMood = snap.previewState as PetMood;
    }
    render(snap);
  }
};
app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) {
    applyDocumentTheme(ctx.theme);
    if (!manualThemeLock) {
      applyStageTheme(ctx.theme === 'light' ? 'light' : 'dark', latestSnap?.theme);
    }
  }
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function poll(): Promise<void> {
  if (!canCallTools || pollInFlight) return;
  pollInFlight = true;
  try {
    const res = await app.callServerTool({ name: 'get_hajimi_state', arguments: {} });
    if (res?.structuredContent) render(res.structuredContent as unknown as TelemetrySnapshot);
  } catch {
    // ignore transient error
  } finally {
    pollInFlight = false;
  }
}

(async () => {
  applyStageTheme('dark');
  try {
    await app.connect();
    const ctx = app.getHostContext();
    if (ctx?.theme) {
      applyDocumentTheme(ctx.theme);
      applyStageTheme(ctx.theme === 'light' ? 'light' : 'dark', latestSnap?.theme);
    }
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    canCallTools = Boolean(app.getHostCapabilities()?.serverTools);
    resolveMcpReady?.();
    if (canCallTools) {
      // Clear any pre-connect failed entries and immediately warm visible gallery strips
      for (const [k, v] of stageStripCache) {
        if (v.failed) stageStripCache.delete(k);
      }
      for (const item of runTileImgs) {
        if (item.visible && item.stripAction) getStageStrip(item.persona, item.stripAction);
      }
      startGalleryTicker();
      await poll();
      startStagePoller();
      window.addEventListener('focus', () => void poll());
    }
  } catch {
    // Standalone preview fallback
  }
})();
