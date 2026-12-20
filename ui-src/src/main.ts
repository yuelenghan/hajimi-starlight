import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

type PetState =
  | 'idle'
  | 'greet'
  | 'thinking'
  | 'reading'
  | 'coding'
  | 'running'
  | 'exploring'
  | 'working'
  | 'happy'
  | 'error'
  | 'surprised'
  | 'celebrate'
  | 'sleepy';

interface HistoryItem {
  ts: number;
  state: string;
  event: string;
  toolName: string;
  bubble: string;
}

interface PetProfile {
  affection: number;
  pats: number;
  treats: number;
  plays: number;
  lastInteractionAt: number;
}

interface Snapshot {
  state: string;
  effectiveState: PetState;
  bubble: string;
  event: string;
  toolName: string;
  modelName: string;
  updatedAt: number;
  serverNow: number;
  ageSeconds: number;
  toolCount: number;
  history: HistoryItem[];
  profile: PetProfile;
  previewState?: PetState | null;
  lastAction?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'star' | 'heart' | 'dot' | 'code' | 'confetti' | 'zzz' | 'sweat';
  text?: string;
  rot: number;
  vrot: number;
}

interface Toy {
  kind: 'candy' | 'yarn';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  active: boolean;
  life: number;
}

const STATE_META: Record<PetState, { label: string; color: string; bubble: string }> = {
  idle: { label: '悠闲巡逻', color: '#8B7CFF', bubble: '在星夜横梁上慢慢散步喵~' },
  greet: { label: '打招呼', color: '#6EE7B7', bubble: '新冒险开始啦喵~ ✨' },
  thinking: { label: '思考中', color: '#C4A7FF', bubble: '歪头思考中…喵？' },
  reading: { label: '翻资料', color: '#60A5FA', bubble: '认真翻代码书喵 📖' },
  coding: { label: '敲代码', color: '#8EEAC5', bubble: '哒哒哒敲代码中喵 ⌨️' },
  running: { label: '跑命令', color: '#F6C177', bubble: '冲呀！跑命令中喵 ⚡' },
  exploring: { label: '探索中', color: '#7DD3FC', bubble: '星夜巡逻探索中喵 🔭' },
  working: { label: '干活中', color: '#A5B4FC', bubble: '努力干活中喵 🐾' },
  happy: { label: '开心', color: '#6EE7B7', bubble: '这一步搞定啦喵 ✨' },
  error: { label: '报错啦', color: '#FB7185', bubble: '呜哇报错了喵 💦' },
  surprised: { label: '急刹车', color: '#F472B6', bubble: '收到！紧急刹车喵 🐾' },
  celebrate: { label: '庆祝中', color: '#F6C177', bubble: '大功告成喵 🎉' },
  sleepy: { label: '打瞌睡', color: '#949CC2', bubble: '呼噜噜…星夜小憩中 Zzz' },
};

const PREVIEW_BUTTONS: Array<{ id: 'live' | PetState; label: string }> = [
  { id: 'live', label: '实时联动' },
  { id: 'thinking', label: '思考' },
  { id: 'coding', label: '敲代码' },
  { id: 'running', label: '跑命令' },
  { id: 'reading', label: '翻资料' },
  { id: 'error', label: '报错' },
  { id: 'celebrate', label: '庆祝' },
  { id: 'sleepy', label: '打瞌睡' },
];

function buildDOM(): {
  canvas: HTMLCanvasElement;
  stateBadge: HTMLElement;
  stateDot: HTMLElement;
  modePill: HTMLElement;
  bubbleEl: HTMLElement;
  affectionEl: HTMLElement;
  toolCountEl: HTMLElement;
  metaEl: HTMLElement;
  historyEl: HTMLElement;
  previewRow: HTMLElement;
  btnPat: HTMLButtonElement;
  btnFeed: HTMLButtonElement;
  btnPlay: HTMLButtonElement;
} {
  const root = document.getElementById('app')!;
  root.innerHTML = `
    <div class="shell">
      <header class="hud">
        <div class="hud-left">
          <span class="brand-star" aria-hidden="true">✦</span>
          <span class="brand-title">哈基米星夜</span>
          <span class="state-badge" id="stateBadge">
            <span class="state-dot" id="stateDot"></span>
            <span id="stateLabel">悠闲巡逻</span>
          </span>
        </div>
        <div class="hud-right">
          <span class="mode-pill" id="modePill">实时联动</span>
        </div>
      </header>

      <div class="stage-wrap">
        <canvas id="stageCanvas" aria-label="哈基米星夜互动舞台"></canvas>
        <div class="speech" id="bubbleEl">准备就绪！发一条指令试试看喵~</div>
      </div>

      <section class="stats-bar">
        <div class="stat"><span class="stat-k">好感度</span><span class="stat-v gold" id="affectionEl">12</span></div>
        <div class="stat"><span class="stat-k">工具调用</span><span class="stat-v blue" id="toolCountEl">0</span></div>
        <div class="stat stat-meta"><span class="stat-k">当前动作</span><span class="stat-v muted" id="metaEl">待机监听中</span></div>
      </section>

      <section class="dock">
        <button class="act-btn pat" id="btnPat" type="button"><span>🫶</span> 摸摸头</button>
        <button class="act-btn feed" id="btnFeed" type="button"><span>✦</span> 喂星光糖</button>
        <button class="act-btn play" id="btnPlay" type="button"><span>🧶</span> 抛毛线球</button>
      </section>

      <section class="preview-strip" id="previewRow" aria-label="动作预览"></section>

      <section class="history-card">
        <div class="history-head">最近动态</div>
        <ul class="history-list" id="historyEl">
          <li class="history-empty">等待 Antigravity 生命周期事件…</li>
        </ul>
      </section>
    </div>
  `;

  return {
    canvas: document.getElementById('stageCanvas') as HTMLCanvasElement,
    stateBadge: document.getElementById('stateBadge')!,
    stateDot: document.getElementById('stateDot')!,
    modePill: document.getElementById('modePill')!,
    bubbleEl: document.getElementById('bubbleEl')!,
    affectionEl: document.getElementById('affectionEl')!,
    toolCountEl: document.getElementById('toolCountEl')!,
    metaEl: document.getElementById('metaEl')!,
    historyEl: document.getElementById('historyEl')!,
    previewRow: document.getElementById('previewRow')!,
    btnPat: document.getElementById('btnPat') as HTMLButtonElement,
    btnFeed: document.getElementById('btnFeed') as HTMLButtonElement,
    btnPlay: document.getElementById('btnPlay') as HTMLButtonElement,
  };
}

const ui = buildDOM();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// State model
let snapshot: Snapshot = {
  state: 'idle',
  effectiveState: 'idle',
  bubble: '准备就绪！发一条指令试试看喵~',
  event: '',
  toolName: '',
  modelName: '',
  updatedAt: 0,
  serverNow: Date.now() / 1000,
  ageSeconds: 999,
  toolCount: 0,
  history: [],
  profile: { affection: 12, pats: 0, treats: 0, plays: 0, lastInteractionAt: 0 },
};

let previewState: PetState | null = null;
let overrideBubble: { text: string; until: number } | null = null;
let reactMood: { state: PetState; until: number } | null = null;
let lastEffectiveState: PetState = 'idle';
let canCallTools = false;
let pollInFlight = false;
let pollTimer: number | null = null;

// Preview buttons
const previewBtnMap = new Map<string, HTMLButtonElement>();
for (const item of PREVIEW_BUTTONS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'preview-pill' + (item.id === 'live' ? ' active' : '');
  b.textContent = item.label;
  b.addEventListener('click', () => {
    if (item.id === 'live') {
      previewState = null;
    } else {
      previewState = item.id;
      triggerStateBurst(item.id);
    }
    syncPreviewButtons();
    renderHud();
  });
  previewBtnMap.set(item.id, b);
  ui.previewRow.appendChild(b);
}

function syncPreviewButtons(): void {
  const activeKey = previewState ?? 'live';
  previewBtnMap.forEach((btn, key) => {
    btn.classList.toggle('active', key === activeKey);
  });
  ui.modePill.textContent = previewState ? '预览动作' : '实时联动';
  ui.modePill.classList.toggle('preview', Boolean(previewState));
}

function getDisplayState(): PetState {
  const now = performance.now();
  if (reactMood && now < reactMood.until) return reactMood.state;
  if (previewState) return previewState;
  return snapshot.effectiveState in STATE_META ? snapshot.effectiveState : 'idle';
}

function formatAge(sec: number): string {
  if (snapshot.updatedAt <= 0) return '待机监听中';
  if (sec < 3) return '刚刚';
  if (sec < 60) return `${Math.round(sec)}s 前`;
  if (sec < 3600) return `${Math.round(sec / 60)}m 前`;
  return `${Math.round(sec / 3600)}h 前`;
}

function formatClock(ts: number): string {
  const d = new Date(ts * 1000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function renderHud(): void {
  const st = getDisplayState();
  const meta = STATE_META[st] || STATE_META.idle;
  const labelEl = document.getElementById('stateLabel')!;
  labelEl.textContent = meta.label;
  ui.stateDot.style.background = meta.color;
  ui.stateDot.style.boxShadow = `0 0 10px ${meta.color}`;
  ui.stateBadge.style.borderColor = `${meta.color}66`;

  const now = performance.now();
  let bubble = meta.bubble;
  if (overrideBubble && now < overrideBubble.until) {
    bubble = overrideBubble.text;
  } else if (!previewState && snapshot.bubble) {
    bubble = snapshot.bubble;
  }
  ui.bubbleEl.textContent = bubble;

  ui.affectionEl.textContent = String(snapshot.profile.affection);
  ui.toolCountEl.textContent = String(snapshot.toolCount);

  if (previewState) {
    ui.metaEl.textContent = `预览：${meta.label}`;
  } else if (snapshot.toolName) {
    ui.metaEl.textContent = `${snapshot.toolName} · ${formatAge(snapshot.ageSeconds)}`;
  } else if (snapshot.event) {
    ui.metaEl.textContent = `${snapshot.event} · ${formatAge(snapshot.ageSeconds)}`;
  } else {
    ui.metaEl.textContent = formatAge(snapshot.ageSeconds);
  }

  // History
  const items = (snapshot.history || []).slice().reverse().slice(0, 5);
  if (items.length === 0) {
    ui.historyEl.innerHTML = `<li class="history-empty">等待 Antigravity 生命周期事件…</li>`;
  } else {
    ui.historyEl.innerHTML = items
      .map((it) => {
        const s = (it.state as PetState) in STATE_META ? (it.state as PetState) : 'idle';
        const c = STATE_META[s].color;
        const safeTool = it.toolName ? ` <span class="h-tool">${escapeHtml(it.toolName)}</span>` : '';
        return `<li><span class="h-dot" style="background:${c}"></span><span class="h-text">${escapeHtml(it.bubble)}${safeTool}</span><span class="h-time">${formatClock(it.ts)}</span></li>`;
      })
      .join('');
  }
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applySnapshot(next: unknown): void {
  if (!next || typeof next !== 'object') return;
  const s = next as Partial<Snapshot>;
  snapshot = {
    ...snapshot,
    ...s,
    profile: { ...snapshot.profile, ...(s.profile || {}) },
    history: Array.isArray(s.history) ? s.history : snapshot.history,
  };
  if (s.previewState && s.previewState in STATE_META) {
    previewState = s.previewState;
    syncPreviewButtons();
  }
  const st = getDisplayState();
  if (st !== lastEffectiveState) {
    lastEffectiveState = st;
    triggerStateBurst(st);
  }
  renderHud();
}

// ============================================================
// 60fps Starlight Stage Physics & Chibi Anime Cat-Girl Canvas
// ============================================================
const ctx = ui.canvas.getContext('2d')!;
let W = 380;
let H = 260;
let dpr = 1;

interface BgStar {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  color: string;
}

const bgStars: BgStar[] = Array.from({ length: 46 }, (_, i) => ({
  x: (Math.sin(i * 12.9898) * 43758.5453) % 1,
  y: (Math.sin(i * 78.233) * 43758.5453) % 1,
  r: 0.7 + ((i * 17) % 10) * 0.17,
  phase: i * 1.1,
  speed: 0.8 + (i % 5) * 0.35,
  color: i % 7 === 0 ? '#F6C177' : i % 3 === 0 ? '#93C5FD' : '#E8EAF6',
})).map((s) => ({ ...s, x: Math.abs(s.x), y: Math.abs(s.y) * 0.78 }));

// Pet physics
const pet = {
  x: 190,
  y: 0, // offset above groundY (negative is up)
  vx: 0,
  vy: 0,
  facing: 1,
  targetX: 250,
  wanderTimer: 2.0,
  hopTimer: 0.9,
  blinkTimer: 2.8,
  blinkDur: 0,
  earTwitch: 0,
  squishX: 1,
  squishY: 1,
  hairSway: 0,
  moodPulse: 0,
  lastActionTime: 0,
};

// Companion kitten physics
const kitten = {
  x: 130,
  y: 0,
  vy: 0,
  facing: 1,
  hopTimer: 1.4,
};

const particles: Particle[] = [];
const toys: Toy[] = [];

function ledgeY(): number {
  return H - 36;
}

function resizeCanvas(): void {
  const rect = ui.canvas.getBoundingClientRect();
  W = Math.max(240, rect.width || 380);
  H = Math.max(200, rect.height || 260);
  dpr = Math.min(2.5, window.devicePixelRatio || 1);
  ui.canvas.width = Math.round(W * dpr);
  ui.canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pet.x = Math.max(54, Math.min(W - 54, pet.x || W * 0.55));
  kitten.x = Math.max(36, Math.min(W - 36, pet.x - 56));
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function spawnParticle(p: Partial<Particle> & { x: number; y: number }): void {
  if (particles.length > 90) particles.shift();
  particles.push({
    vx: 0,
    vy: -40,
    life: 0,
    maxLife: 1.0,
    size: 5,
    color: '#F6C177',
    kind: 'star',
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 4,
    ...p,
  });
}

function triggerStateBurst(st: PetState): void {
  const py = ledgeY() + pet.y - 52;
  if (st === 'celebrate' || st === 'happy' || st === 'greet') {
    pet.vy = st === 'celebrate' ? -300 : -230;
    pet.squishX = 0.88;
    pet.squishY = 1.14;
    const colors = ['#F6C177', '#8B7CFF', '#60A5FA', '#6EE7B7', '#F472B6'];
    const count = st === 'celebrate' ? 18 : 8;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 70 + Math.random() * 140;
      spawnParticle({
        x: pet.x + (Math.random() - 0.5) * 20,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        maxLife: 0.9 + Math.random() * 0.6,
        size: 4 + Math.random() * 4,
        color: colors[i % colors.length],
        kind: st === 'celebrate' ? 'confetti' : 'star',
      });
    }
  } else if (st === 'error') {
    pet.vy = -170;
    spawnParticle({ x: pet.x + 22, y: py - 8, vx: 12, vy: -20, maxLife: 0.9, size: 7, color: '#60A5FA', kind: 'sweat' });
  } else if (st === 'surprised') {
    pet.vy = -260;
  }
}

function triggerInteract(action: 'pat' | 'feed' | 'play'): void {
  const now = performance.now();
  if (action === 'pat') {
    reactMood = { state: 'happy', until: now + 2200 };
    overrideBubble = { text: '呼噜呼噜~ 最喜欢摸头啦喵 ♡', until: now + 2600 };
    pet.vy = -210;
    pet.squishX = 1.16;
    pet.squishY = 0.86;
    pet.earTwitch = 0.55;
    for (let i = 0; i < 7; i++) {
      spawnParticle({
        x: pet.x + (Math.random() - 0.5) * 34,
        y: ledgeY() + pet.y - 68,
        vx: (Math.random() - 0.5) * 70,
        vy: -55 - Math.random() * 55,
        maxLife: 1.0 + Math.random() * 0.4,
        size: 6 + Math.random() * 3,
        color: i % 2 === 0 ? '#F472B6' : '#F6C177',
        kind: i % 3 === 0 ? 'star' : 'heart',
      });
    }
  } else if (action === 'feed') {
    overrideBubble = { text: '哇！是蜂蜜金星光糖喵！✦', until: now + 2800 };
    const tx = 64 + Math.random() * (W - 128);
    toys.push({ kind: 'candy', x: tx, y: 26, vx: (Math.random() - 0.5) * 20, vy: 40, rot: 0, active: true, life: 8 });
  } else {
    overrideBubble = { text: '毛线球别跑！哈基米来啦~ 🧶', until: now + 2800 };
    const dir = pet.x < W * 0.5 ? 1 : -1;
    toys.push({
      kind: 'yarn',
      x: Math.max(40, Math.min(W - 40, pet.x + dir * 18)),
      y: ledgeY() - 90,
      vx: dir * (160 + Math.random() * 80),
      vy: -140,
      rot: 0,
      active: true,
      life: 9,
    });
  }
  renderHud();

  // Optimistic local update if server tool unavailable
  if (!canCallTools) {
    snapshot.profile.affection += action === 'feed' ? 3 : action === 'play' ? 2 : 1;
    renderHud();
    return;
  }
  void app
    .callServerTool({ name: 'interact_hajimi', arguments: { action } })
    .then((res) => {
      if (res?.structuredContent) applySnapshot(res.structuredContent);
    })
    .catch(() => {});
}

ui.btnPat.addEventListener('click', () => triggerInteract('pat'));
ui.btnFeed.addEventListener('click', () => triggerInteract('feed'));
ui.btnPlay.addEventListener('click', () => triggerInteract('play'));
ui.canvas.addEventListener('click', (e) => {
  const rect = ui.canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const dx = mx - pet.x;
  const dy = my - (ledgeY() + pet.y - 38);
  if (Math.hypot(dx, dy) < 58) {
    triggerInteract('pat');
  } else {
    // Clicking anywhere on the ledge beckons Hajimi over with a cute hop!
    pet.targetX = Math.max(54, Math.min(W - 54, mx));
    pet.vy = -170;
    spawnParticle({ x: mx, y: Math.min(ledgeY() - 10, my), vx: 0, vy: -24, maxLife: 0.7, size: 6, color: '#8B7CFF', kind: 'star' });
  }
});

let lastFrame = performance.now();
let elapsed = 0;

function update(dt: number): void {
  elapsed += dt;
  const st = getDisplayState();
  const margin = 52;

  // Update toys
  const gy = ledgeY();
  for (let i = toys.length - 1; i >= 0; i--) {
    const toy = toys[i];
    toy.life -= dt;
    toy.vy += 680 * dt;
    toy.x += toy.vx * dt;
    toy.y += toy.vy * dt;
    toy.rot += toy.vx * dt * 0.04;
    if (toy.x < 24) {
      toy.x = 24;
      toy.vx = Math.abs(toy.vx) * 0.78;
    } else if (toy.x > W - 24) {
      toy.x = W - 24;
      toy.vx = -Math.abs(toy.vx) * 0.78;
    }
    if (toy.y > gy - 11) {
      toy.y = gy - 11;
      toy.vy = Math.abs(toy.vy) > 45 ? -toy.vy * (toy.kind === 'yarn' ? 0.68 : 0.42) : 0;
      toy.vx *= toy.kind === 'yarn' ? 0.92 : 0.8;
    }
    if (toy.life <= 0) toys.splice(i, 1);
  }

  // Movement behavior per state
  const activeToy = toys.length > 0 ? toys[toys.length - 1] : null;
  let speed = 58;
  let hopInterval = 1.6;
  let hopPower = 185;

  if (activeToy) {
    pet.targetX = Math.max(margin, Math.min(W - margin, activeToy.x));
    speed = 195;
    hopInterval = 0.48;
    hopPower = 235;
    if (Math.abs(pet.x - activeToy.x) < 26 && pet.y > -26 && activeToy.y > gy - 42) {
      if (activeToy.kind === 'candy') {
        toys.pop();
        reactMood = { state: 'celebrate', until: performance.now() + 1800 };
        overrideBubble = { text: '嚼嚼嚼…好甜呀喵！★', until: performance.now() + 2400 };
        triggerStateBurst('happy');
      } else {
        // Bat the yarn ball across the ledge!
        activeToy.vx = (pet.x < W * 0.5 ? 1 : -1) * (150 + Math.random() * 110);
        activeToy.vy = -210;
        pet.vy = -215;
        spawnParticle({ x: activeToy.x, y: activeToy.y - 8, vx: 0, vy: -30, maxLife: 0.6, size: 6, color: '#F472B6', kind: 'heart' });
      }
    }
  } else {
    switch (st) {
      case 'running':
        speed = 185;
        hopInterval = 0.52;
        hopPower = 250;
        break;
      case 'celebrate':
        speed = 92;
        hopInterval = 0.56;
        hopPower = 290;
        break;
      case 'happy':
      case 'greet':
        speed = 80;
        hopInterval = 0.72;
        hopPower = 225;
        break;
      case 'exploring':
        speed = 96;
        hopInterval = 1.0;
        hopPower = 200;
        break;
      case 'error':
        speed = 46;
        hopInterval = 0.9;
        hopPower = 155;
        break;
      case 'coding':
      case 'reading':
      case 'sleepy':
        speed = 14;
        hopInterval = 99;
        hopPower = 0;
        break;
      case 'thinking':
        speed = 36;
        hopInterval = 2.4;
        hopPower = 120;
        break;
      default:
        speed = 62;
        hopInterval = 1.5;
        hopPower = 175;
    }

    pet.wanderTimer -= dt;
    if (pet.wanderTimer <= 0 && !reducedMotion) {
      if (st === 'sleepy') {
        pet.wanderTimer = 4.0;
      } else {
        pet.targetX = margin + Math.random() * Math.max(40, W - margin * 2);
        pet.wanderTimer = st === 'running' ? 0.9 + Math.random() * 0.9 : 2.1 + Math.random() * 2.2;
      }
    }
  }

  // Horizontal steering
  if (!reducedMotion && (st !== 'sleepy' || activeToy)) {
    const dx = pet.targetX - pet.x;
    if (Math.abs(dx) > 6) {
      const targetVx = Math.sign(dx) * Math.min(speed, Math.abs(dx) * 3.4);
      pet.vx += (targetVx - pet.vx) * Math.min(1, dt * 8);
      pet.facing = dx >= 0 ? 1 : -1;
    } else {
      pet.vx *= Math.pow(0.05, dt);
    }
  } else {
    pet.vx *= Math.pow(0.02, dt);
  }
  pet.x = Math.max(margin, Math.min(W - margin, pet.x + pet.vx * dt));

  // Hopping & gravity
  pet.hopTimer -= dt;
  if (!reducedMotion && pet.hopTimer <= 0 && pet.y >= -1 && hopPower > 0) {
    pet.vy = -hopPower;
    pet.squishX = 0.87;
    pet.squishY = 1.15;
    pet.hopTimer = hopInterval * (0.8 + Math.random() * 0.4);
  }

  pet.vy += 880 * dt;
  pet.y += pet.vy * dt;
  if (pet.y > 0) {
    if (pet.vy > 130) {
      pet.squishX = 1.16;
      pet.squishY = 0.84;
    }
    pet.y = 0;
    pet.vy = 0;
  }

  // Spring-back squash & stretch
  pet.squishX += (1 - pet.squishX) * Math.min(1, dt * 10);
  pet.squishY += (1 - pet.squishY) * Math.min(1, dt * 10);
  pet.hairSway += (-pet.vx * 0.045 - pet.hairSway) * Math.min(1, dt * 8);
  pet.earTwitch = Math.max(0, pet.earTwitch - dt * 1.8);

  // Blinking
  pet.blinkTimer -= dt;
  if (pet.blinkTimer <= 0) {
    pet.blinkDur = 0.13;
    pet.blinkTimer = 2.6 + Math.random() * 3.0;
  }
  if (pet.blinkDur > 0) pet.blinkDur -= dt;

  // Companion kitten spring-follow
  const desiredKittenX = Math.max(28, Math.min(W - 28, pet.x - pet.facing * 52));
  const kdx = desiredKittenX - kitten.x;
  kitten.x += kdx * Math.min(1, dt * 3.8);
  if (Math.abs(kdx) > 4) kitten.facing = kdx > 0 ? 1 : -1;
  kitten.hopTimer -= dt;
  if (!reducedMotion && kitten.hopTimer <= 0 && kitten.y >= -1 && st !== 'sleepy') {
    kitten.vy = st === 'running' || st === 'celebrate' ? -195 : -130;
    kitten.hopTimer = st === 'running' ? 0.6 : 1.5 + Math.random() * 1.1;
  }
  kitten.vy += 820 * dt;
  kitten.y += kitten.vy * dt;
  if (kitten.y > 0) {
    kitten.y = 0;
    kitten.vy = 0;
  }

  // Ambient state particles
  pet.moodPulse += dt;
  if (!reducedMotion && st === 'coding' && pet.moodPulse > 0.42) {
    pet.moodPulse = 0;
    const glyphs = ['{ }', '=>', '<>', '✦', 'py'];
    spawnParticle({
      x: pet.x + pet.facing * (24 + Math.random() * 14),
      y: gy + pet.y - 26,
      vx: pet.facing * (12 + Math.random() * 18),
      vy: -32 - Math.random() * 22,
      maxLife: 1.0,
      size: 10,
      color: Math.random() > 0.4 ? '#8EEAC5' : '#60A5FA',
      kind: 'code',
      text: glyphs[Math.floor(Math.random() * glyphs.length)],
    });
  } else if (!reducedMotion && st === 'running' && Math.abs(pet.vx) > 90 && pet.moodPulse > 0.14) {
    pet.moodPulse = 0;
    spawnParticle({
      x: pet.x - pet.facing * 20,
      y: gy + pet.y - 6,
      vx: -pet.facing * 35,
      vy: -12 - Math.random() * 16,
      maxLife: 0.45,
      size: 4,
      color: '#F6C177',
      kind: 'dot',
    });
  } else if (!reducedMotion && st === 'sleepy' && pet.moodPulse > 1.25) {
    pet.moodPulse = 0;
    spawnParticle({
      x: pet.x + 18,
      y: gy + pet.y - 54,
      vx: 10,
      vy: -24,
      maxLife: 1.9,
      size: 11,
      color: '#C4B5FD',
      kind: 'zzz',
      text: 'Z',
    });
  } else if (!reducedMotion && st === 'error' && pet.moodPulse > 0.9) {
    pet.moodPulse = 0;
    spawnParticle({
      x: pet.x + 22,
      y: gy + pet.y - 56,
      vx: 16,
      vy: -20,
      maxLife: 0.8,
      size: 6,
      color: '#60A5FA',
      kind: 'sweat',
    });
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vrot * dt;
    if (p.kind === 'confetti') p.vy += 240 * dt;
  }
}

function drawFourPointStar(x: number, y: number, r: number, color: string, alpha = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.28, -r * 0.28);
  ctx.lineTo(r, 0);
  ctx.lineTo(r * 0.28, r * 0.28);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.28, r * 0.28);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-r * 0.28, -r * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHeart(x: number, y: number, s: number, color: string, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.45);
  ctx.bezierCurveTo(-s, -s * 0.25, -s * 0.55, -s, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.55, -s, s, -s * 0.25, 0, s * 0.45);
  ctx.fill();
  ctx.restore();
}

function drawBackdrop(st: PetState): void {
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0F1020');
  grad.addColorStop(0.55, '#14162E');
  grad.addColorStop(1, '#191B36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Ambient nebula glows
  const accent = (STATE_META[st] || STATE_META.idle).color;
  const g1 = ctx.createRadialGradient(W * 0.22, H * 0.22, 10, W * 0.22, H * 0.22, W * 0.5);
  g1.addColorStop(0, 'rgba(139,124,255,0.20)');
  g1.addColorStop(1, 'rgba(15,16,32,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W * 0.78, H * 0.35, 10, W * 0.78, H * 0.35, W * 0.48);
  g2.addColorStop(0, 'rgba(96,165,250,0.16)');
  g2.addColorStop(1, 'rgba(15,16,32,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Subtle crescent moon
  ctx.save();
  ctx.translate(W - 56, 46);
  ctx.fillStyle = 'rgba(246,193,119,0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(246,193,119,0.72)';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14162E';
  ctx.beginPath();
  ctx.arc(7, -4, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Twinkling stars
  for (const s of bgStars) {
    const twinkle = reducedMotion ? 0.65 : 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * s.speed + s.phase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Frosted "Starlight Composer Ledge" at bottom (where Hajimi hops & plays)
  const gy = ledgeY();
  const barH = 26;
  const barX = 12;
  const barW = W - 24;

  // Subtle glow above ledge
  const edgeGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  edgeGrad.addColorStop(0, 'rgba(139,124,255,0.25)');
  edgeGrad.addColorStop(0.5, accent);
  edgeGrad.addColorStop(1, 'rgba(96,165,250,0.3)');

  ctx.save();
  ctx.fillStyle = 'rgba(22, 24, 48, 0.78)';
  roundRect(barX, gy, barW, barH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(184, 174, 255, 0.32)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Top glowing runway hairline
  ctx.strokeStyle = edgeGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(barX + 10, gy + 0.5);
  ctx.lineTo(barX + barW - 10, gy + 0.5);
  ctx.stroke();

  // Subtle fake composer placeholder shimmer inside the ledge
  ctx.fillStyle = 'rgba(148, 156, 194, 0.42)';
  ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('✦ Starlight Composer Ledge · 点击哈基米摸摸头', barX + 12, gy + 16.5);
  ctx.restore();
}

function roundRect(x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawKitten(st: PetState): void {
  const gy = ledgeY();
  const shadowScale = Math.max(0.45, 1 + kitten.y / 90);
  ctx.fillStyle = 'rgba(8, 9, 20, 0.45)';
  ctx.beginPath();
  ctx.ellipse(kitten.x, gy + 1, 14 * shadowScale, 3.6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(kitten.x, gy + kitten.y);
  ctx.scale(kitten.facing, 1);

  const bob = st === 'sleepy' ? Math.sin(elapsed * 2) * 1.2 : 0;

  // Tail
  ctx.strokeStyle = '#EAEAF8';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.quadraticCurveTo(-20, -16 + Math.sin(elapsed * 4) * 3, -15, -24);
  ctx.stroke();

  // Body
  ctx.fillStyle = '#EAEAF8';
  ctx.beginPath();
  ctx.ellipse(0, -9 + bob, 12, st === 'sleepy' ? 8 : 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#F5F6FF';
  ctx.beginPath();
  ctx.arc(8, -19 + bob, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.beginPath();
  ctx.moveTo(1, -24 + bob);
  ctx.lineTo(2, -33 + bob);
  ctx.lineTo(7, -26 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -26 + bob);
  ctx.lineTo(15, -33 + bob);
  ctx.lineTo(16, -24 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(196,181,253,0.7)';
  ctx.beginPath();
  ctx.moveTo(2.5, -25.5 + bob);
  ctx.lineTo(3, -30 + bob);
  ctx.lineTo(6, -26.5 + bob);
  ctx.closePath();
  ctx.fill();

  // Eyes
  if (st === 'sleepy' || st === 'happy' || st === 'celebrate') {
    ctx.strokeStyle = '#2A2F58';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(5, -18.5 + bob, 2, Math.PI, 0, st === 'sleepy');
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11.5, -18.5 + bob, 2, Math.PI, 0, st === 'sleepy');
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2A2F58';
    ctx.beginPath();
    ctx.arc(5, -19 + bob, 1.5, 0, Math.PI * 2);
    ctx.arc(11.5, -19 + bob, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny blush
  ctx.fillStyle = 'rgba(244,114,182,0.42)';
  ctx.beginPath();
  ctx.ellipse(2.5, -16 + bob, 2, 1.1, 0, 0, Math.PI * 2);
  ctx.ellipse(13.5, -16 + bob, 2, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHajimi(st: PetState): void {
  const gy = ledgeY();
  const shadowScale = Math.max(0.45, 1 + pet.y / 110);
  ctx.fillStyle = 'rgba(8, 9, 20, 0.5)';
  ctx.beginPath();
  ctx.ellipse(pet.x, gy + 1.5, 24 * shadowScale, 5.2 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(pet.x, gy + pet.y);
  ctx.scale(pet.facing * pet.squishX, pet.squishY);

  const breath = Math.sin(elapsed * (st === 'sleepy' ? 2.1 : 4.2)) * (st === 'sleepy' ? 1.8 : 1.1);
  const stride = Math.min(1, Math.abs(pet.vx) / 110) * Math.sin(elapsed * 14);
  const headTilt = st === 'thinking' ? Math.sin(elapsed * 2.5) * 0.14 + 0.12 : st === 'sleepy' ? 0.14 : Math.sin(elapsed * 3) * 0.03;

  // Flowing indigo cat tail
  ctx.save();
  ctx.strokeStyle = '#31366C';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  const tailWag = Math.sin(elapsed * (st === 'happy' || st === 'celebrate' ? 9 : 4)) * 7;
  ctx.beginPath();
  ctx.moveTo(-12, -20 + breath);
  ctx.bezierCurveTo(-34, -22, -38, -48 + tailWag, -24, -52 + tailWag);
  ctx.stroke();
  ctx.strokeStyle = '#C4B5FD';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-27, -49 + tailWag);
  ctx.lineTo(-23, -52 + tailWag);
  ctx.stroke();
  ctx.restore();

  // Back hair layer (sways with horizontal velocity)
  ctx.fillStyle = '#262A56';
  ctx.beginPath();
  ctx.moveTo(-22, -48 + breath);
  ctx.quadraticCurveTo(-30 + pet.hairSway * 0.7, -20, -18 + pet.hairSway, -12);
  ctx.lineTo(18 + pet.hairSway * 0.6, -12);
  ctx.quadraticCurveTo(28 + pet.hairSway * 0.4, -22, 22, -48 + breath);
  ctx.closePath();
  ctx.fill();

  // Boots / legs
  ctx.fillStyle = '#1E2142';
  ctx.beginPath();
  ctx.ellipse(-7 + stride * 6, -6 - Math.max(0, stride * 3), 5.8, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(8 - stride * 6, -6 - Math.max(0, -stride * 3), 5.8, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cozy dark-indigo starry capelet/body
  const bodyGrad = ctx.createLinearGradient(0, -34, 0, -8);
  bodyGrad.addColorStop(0, '#30366B');
  bodyGrad.addColorStop(1, '#1E2247');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = 'rgba(139,124,255,0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-14, -33 + breath);
  ctx.quadraticCurveTo(0, -39 + breath, 14, -33 + breath);
  ctx.lineTo(22, -11);
  ctx.quadraticCurveTo(0, -6, -22, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden collar trim & tiny blue-violet ribbon
  ctx.strokeStyle = 'rgba(246,193,119,0.78)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12, -31 + breath);
  ctx.lineTo(0, -23 + breath);
  ctx.lineTo(12, -31 + breath);
  ctx.stroke();
  ctx.fillStyle = '#60A5FA';
  ctx.beginPath();
  ctx.arc(0, -26.5 + breath, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Tiny starlight buttons
  ctx.fillStyle = '#F6C177';
  ctx.beginPath();
  ctx.arc(0, -19 + breath, 1.5, 0, Math.PI * 2);
  ctx.arc(0, -14 + breath, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Little waving/typing arms
  const armWave = st === 'greet' || st === 'celebrate' ? Math.sin(elapsed * 12) * 10 - 12 : st === 'coding' ? Math.sin(elapsed * 22) * 3 : 0;
  ctx.fillStyle = '#3B417A';
  ctx.beginPath();
  ctx.ellipse(-16, -22 + breath + (st === 'coding' ? -armWave : 0), 4.8, 7.5, 0.35, 0, Math.PI * 2);
  ctx.ellipse(16, -23 + breath + armWave, 4.8, 7.5, st === 'greet' || st === 'celebrate' ? -1.1 : -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Head group (tilts adorably!)
  ctx.save();
  ctx.translate(0, -50 + breath);
  ctx.rotate(headTilt);

  // Cute anime face base
  ctx.fillStyle = '#FCECE7';
  ctx.beginPath();
  ctx.ellipse(0, 0, 23, 19.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft sakura blush
  ctx.fillStyle = st === 'error' ? 'rgba(251,113,133,0.48)' : 'rgba(244,114,182,0.38)';
  ctx.beginPath();
  ctx.ellipse(-13, 5.5, 4.5, 2.3, 0, 0, Math.PI * 2);
  ctx.ellipse(13, 5.5, 4.5, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes by state
  const isBlinking = pet.blinkDur > 0;
  if (st === 'happy' || st === 'celebrate' || st === 'greet') {
    ctx.strokeStyle = '#2B2E58';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-8.5, 1.5, 4.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.5, 1.5, 4.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (st === 'sleepy' || isBlinking) {
    ctx.strokeStyle = '#2B2E58';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12.5, 1);
    ctx.quadraticCurveTo(-8.5, 3.5, -4.5, 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.5, 1);
    ctx.quadraticCurveTo(8.5, 3.5, 12.5, 1);
    ctx.stroke();
  } else if (st === 'error') {
    ctx.strokeStyle = '#3B2F52';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-6, 1);
    ctx.lineTo(-12, 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, -2);
    ctx.lineTo(6, 1);
    ctx.lineTo(12, 4);
    ctx.stroke();
  } else {
    // Expressive starry blue-violet anime eyes
    for (const ex of [-8.5, 8.5]) {
      const eyeGrad = ctx.createLinearGradient(0, -5, 0, 6);
      eyeGrad.addColorStop(0, '#272D6B');
      eyeGrad.addColorStop(0.65, '#4F63C9');
      eyeGrad.addColorStop(1, '#93C5FD');
      ctx.fillStyle = eyeGrad;
      ctx.beginPath();
      ctx.ellipse(ex, 0.5, 4.3, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 1.4, -1.6, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st === 'coding' || st === 'running' ? '#F6C177' : '#C7D2FE';
      ctx.beginPath();
      ctx.arc(ex - 1.3, 3.1, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Mouth
  ctx.strokeStyle = '#6A4E5E';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (st === 'error' || st === 'surprised') {
    ctx.arc(0, 8.5, 2.5, 0, Math.PI * 2);
  } else if (st === 'sleepy') {
    ctx.arc(0, 8.2, 1.6, 0, Math.PI);
  } else {
    ctx.moveTo(-3.8, 7.5);
    ctx.quadraticCurveTo(-1.9, 9.8, 0, 7.2);
    ctx.quadraticCurveTo(1.9, 9.8, 3.8, 7.5);
  }
  ctx.stroke();

  // Indigo-to-lavender bob hair crown & bangs
  const hairGrad = ctx.createLinearGradient(0, -24, 0, 14);
  hairGrad.addColorStop(0, '#2F3466');
  hairGrad.addColorStop(0.65, '#484F93');
  hairGrad.addColorStop(1, '#96A0D8');
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.moveTo(-24, -1);
  ctx.quadraticCurveTo(-26, -24, 0, -24.5);
  ctx.quadraticCurveTo(26, -24, 24, -1);
  ctx.lineTo(20, -6);
  ctx.lineTo(14, -2);
  ctx.lineTo(9, -12);
  ctx.lineTo(3, -3);
  ctx.lineTo(-3, -12);
  ctx.lineTo(-9, -3);
  ctx.lineTo(-15, -11);
  ctx.lineTo(-20, -5);
  ctx.closePath();
  ctx.fill();

  // Side framing locks
  ctx.beginPath();
  ctx.moveTo(-23, -3);
  ctx.quadraticCurveTo(-22 + pet.hairSway * 0.2, 18, -16 + pet.hairSway * 0.25, 21);
  ctx.quadraticCurveTo(-14, 12, -16, -2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(23, -3);
  ctx.quadraticCurveTo(22 + pet.hairSway * 0.2, 18, 16 + pet.hairSway * 0.25, 21);
  ctx.quadraticCurveTo(14, 12, 16, -2);
  ctx.closePath();
  ctx.fill();

  // Fluffy cat ears (with subtle twitch!)
  const twitch = Math.sin(elapsed * 26) * pet.earTwitch * 0.25;
  ctx.save();
  ctx.translate(-14, -16);
  ctx.rotate(-0.18 + twitch);
  ctx.fillStyle = '#33386B';
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.lineTo(-4, -20);
  ctx.lineTo(9, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(196,181,253,0.68)';
  ctx.beginPath();
  ctx.moveTo(-5, 1);
  ctx.lineTo(-3, -14);
  ctx.lineTo(5, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(14, -16);
  ctx.rotate(0.18 - twitch);
  ctx.fillStyle = '#33386B';
  ctx.beginPath();
  ctx.moveTo(-9, -2);
  ctx.lineTo(4, -20);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(196,181,253,0.68)';
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.lineTo(3, -14);
  ctx.lineTo(5, 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Iconic glowing warm honey-gold four-point star hairclip (#F6C177)
  const glowR = 8.5 + Math.sin(elapsed * 4) * 1.2;
  drawFourPointStar(13.5, -10, glowR + 2, 'rgba(246,193,119,0.38)', 0.9);
  drawFourPointStar(13.5, -10, glowR, '#F6C177', 1);
  ctx.fillStyle = '#FFF9E5';
  ctx.beginPath();
  ctx.arc(13.5, -10, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // end head

  // State props!
  if (st === 'reading') {
    ctx.save();
    ctx.translate(22, -26 + Math.sin(elapsed * 3) * 2.5);
    ctx.fillStyle = '#2A3366';
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 1.4;
    roundRect(-10, -7, 20, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 7);
    ctx.stroke();
    ctx.restore();
  } else if (st === 'coding') {
    // Mini holographic starlight keyboard in front of her
    ctx.save();
    ctx.translate(24, -14);
    ctx.fillStyle = 'rgba(139,124,255,0.22)';
    ctx.strokeStyle = '#8EEAC5';
    ctx.lineWidth = 1.2;
    roundRect(-14, -4, 28, 9, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (st === 'thinking') {
    ctx.save();
    ctx.translate(24, -76 + Math.sin(elapsed * 3.5) * 4);
    ctx.fillStyle = 'rgba(25,27,54,0.88)';
    ctx.strokeStyle = '#C4A7FF';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F6C177';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 0.5);
    ctx.restore();
  } else if (st === 'surprised') {
    ctx.save();
    ctx.translate(24, -78);
    ctx.fillStyle = '#F472B6';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }

  ctx.restore();
}

function drawToys(): void {
  for (const toy of toys) {
    ctx.save();
    ctx.translate(toy.x, toy.y);
    ctx.rotate(toy.rot);
    if (toy.kind === 'candy') {
      drawFourPointStar(0, 0, 13, 'rgba(246,193,119,0.35)', 0.9);
      drawFourPointStar(0, 0, 10, '#F6C177', 1);
      ctx.fillStyle = '#FFF9E5';
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cute lavender-pink yarn ball
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FCE7F3';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0.3, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.quadraticCurveTo(0, 2, 7, -3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawParticles(): void {
  for (const p of particles) {
    const t = p.life / p.maxLife;
    const alpha = Math.max(0, 1 - t);
    if (p.kind === 'star') {
      drawFourPointStar(p.x, p.y, p.size * (0.7 + 0.3 * alpha), p.color, alpha);
    } else if (p.kind === 'heart') {
      drawHeart(p.x, p.y, p.size, p.color, alpha);
    } else if (p.kind === 'code' || p.kind === 'zzz') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.font = `bold ${p.size}px ui-monospace, SFMono-Regular, monospace`;
      ctx.fillText(p.text || '✦', p.x, p.y);
      ctx.restore();
    } else if (p.kind === 'sweat') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.size);
      ctx.quadraticCurveTo(p.x + p.size * 0.7, p.y + p.size * 0.4, p.x, p.y + p.size);
      ctx.quadraticCurveTo(p.x - p.size * 0.7, p.y + p.size * 0.4, p.x, p.y - p.size);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'confetti') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  const st = getDisplayState();
  update(dt);
  drawBackdrop(st);
  drawToys();
  drawKitten(st);
  drawHajimi(st);
  drawParticles();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
renderHud();

// ============================================================
// Official @modelcontextprotocol/ext-apps Integration
// ============================================================
const app = new App({ name: 'Hajimi Starlight Stage', version: '1.1.0' }, {});

app.ontoolinput = () => {};
app.ontoolresult = (result) => {
  if (result?.structuredContent) applySnapshot(result.structuredContent);
};
app.onhostcontextchanged = (hostCtx) => {
  if (hostCtx.theme) applyDocumentTheme(hostCtx.theme);
  if (hostCtx.styles?.variables) applyHostStyleVariables(hostCtx.styles.variables);
};

async function pollState(): Promise<void> {
  if (!canCallTools || pollInFlight) return;
  pollInFlight = true;
  try {
    const res = await app.callServerTool({ name: 'get_hajimi_state', arguments: {} });
    if (res?.structuredContent) applySnapshot(res.structuredContent);
  } catch {
    // Ignore transient polling failures
  } finally {
    pollInFlight = false;
  }
}

(async () => {
  try {
    await app.connect();
    const hostCtx = app.getHostContext();
    if (hostCtx?.theme) applyDocumentTheme(hostCtx.theme);
    if (hostCtx?.styles?.variables) applyHostStyleVariables(hostCtx.styles.variables);
    const caps = app.getHostCapabilities();
    canCallTools = Boolean(caps?.serverTools);
    if (canCallTools) {
      await pollState();
      pollTimer = window.setInterval(pollState, 1200);
    }
  } catch {
    // Standalone browser preview fallback works cleanly
  }
})();

window.addEventListener('beforeunload', () => {
  if (pollTimer !== null) window.clearInterval(pollTimer);
});
