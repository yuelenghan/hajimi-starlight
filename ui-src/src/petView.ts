import { PERSONA_SPRITES, SPRITES } from './sprites.generated';
import { createPetMeshRenderer, MESH_PROFILES } from './petMeshRenderer';
import {
  HANDOFF_DURATION_MS,
  HANDOFF_OUTFIT_DURATION_MS,
  HANDOFF_OUTFIT_PREVIEW_CYCLE_MS,
  HANDOFF_PREVIEW_CYCLE_MS,
  computeOutfitHandoffState,
  drawHandoffCharacter,
  drawHandoffParticleLayer,
  type HandoffFramePlan,
  type HandoffPersonaId,
} from './handoffFx';
import {
  bondParticlesForLevel,
  bondTooltip,
  getBondInfo,
  levelUpMessage,
  pickBondTouchLine,
} from './bondLevels';
import {
  DEFAULT_LANG,
  FESTIVAL_I18N,
  MOOD_I18N,
  CLAUDE_BUBBLES_I18N,
  PERSONA_MOOD_BUBBLES_I18N,
  getMoodBubblePool,
  normalizeLang,
  PERSONA_I18N,
  TEMPERAMENT_I18N,
  TOOL_LABELS_I18N,
  TOUCH_LINES_I18N,
  UI_STRINGS,
  fmtCountdown as i18nFmtCountdown,
  type Lang,
} from './i18n';

export type PersonaId = 'neon' | 'carbon' | 'helium' | 'hydrogen' | 'opus' | 'sonnet';

export type FestivalId = 'normal' | 'commander' | 'christmas' | 'spring' | 'midautumn' | 'halloween';
export type OutfitMode = 'auto' | FestivalId;

export const FESTIVAL_ORDER: FestivalId[] = ['normal', 'commander', 'christmas', 'spring', 'midautumn', 'halloween'];

export const FESTIVAL_META: Record<FestivalId, { id: FestivalId; name: string; short: string; emoji: string }> = {
  normal:    { id: 'normal',    name: '日常星夜装', short: '日常', emoji: '✦' },
  commander: { id: 'commander', name: '星夜统帅装', short: '统帅', emoji: '🎖️' },
  christmas: { id: 'christmas', name: '圣诞星夜装', short: '圣诞', emoji: '🎄' },
  spring:    { id: 'spring',    name: '新春锦鲤装', short: '春节', emoji: '🧧' },
  midautumn: { id: 'midautumn', name: '月华桂影装', short: '中秋', emoji: '🌕' },
  halloween: { id: 'halloween', name: '星夜魔女装', short: '万圣', emoji: '🎃' },
};

export type FestivalPackMap = Record<string, Record<string, string>>;

declare global {
  interface Window {
    __HAJIMI_FESTIVAL_PACKS__?: Partial<Record<FestivalId, FestivalPackMap>>;
  }
}

export const PERSONA_ORDER: PersonaId[] = ['neon', 'carbon', 'helium', 'hydrogen', 'opus', 'sonnet'];

export const PERSONA_META: Record<PersonaId, { name: string; short: string; role: string; color: string; accent2: string }> = {
  neon:     { name: '星图贤者 · Neon',     short: '星图',   role: '旗舰架构规划',   color: '#8B7CFF', accent2: '#60A5FA' },
  carbon:   { name: '碳晶攻坚手 · Carbon', short: '碳晶',   role: '硬核工程主力',   color: '#CBD5E1', accent2: '#F59E0B' },
  helium:   { name: '疾风先驱 · Helium', short: '疾风',   role: '极速编码执行',   color: '#34D399', accent2: '#38BDF8' },
  hydrogen: { name: '澄空灵猫 · Hydrogen', short: '澄空',   role: '轻盈全能先锋',   color: '#38BDF8', accent2: '#67E8F9' },
  opus:     { name: '典雅学者 · Opus',     short: 'Opus',   role: '840K 深度推演', color: '#D97757', accent2: '#F6C177' },
  sonnet:   { name: '诗意才女 · Sonnet',   short: 'Sonnet', role: '优雅全能协作',   color: '#E8836B', accent2: '#FDA4AF' },
};

export type TemperamentTier = 'turbo' | 'sage' | 'titan';
export interface PersonaTemperament {
  tier: TemperamentTier;
  badge: string;
  readFrameMs: number;
  readDurSec: number;
  sewFrameMs: number;
  taskFrameMs: number;
  taskDurSec: number;
  thinkFrameMs: number;
  thinkDurSec: number;
  codeMs: number;
  codeBeatSec: number;
  drawMs: number;
  compactMs: number;
  summonMs: number;
  bgMs: number;
  bgGearSec: number;
  exploreSpeed: number;
  exploreCycleSec: number;
  celCycleMs: number;
  celHeightPx: number;
  errDurSec: number;
  idleDurSec: number;
  idleStrollMinMs: number;
  sleepDurSec: number;
  thinkBubble: string;
}

export const PERSONA_TEMPERAMENT: Record<PersonaId, PersonaTemperament> = {
  hydrogen: {
    tier: 'turbo', badge: '⚡ 极速急躁',
    readFrameMs: 130, readDurSec: 0.75, sewFrameMs: 105, taskFrameMs: 110, taskDurSec: 0.65, thinkFrameMs: 240, thinkDurSec: 1.35,
    codeMs: 75, codeBeatSec: 0.75, drawMs: 145, compactMs: 420, summonMs: 190,
    bgMs: 180, bgGearSec: 2.0, exploreSpeed: 62, exploreCycleSec: 0.52,
    celCycleMs: 920, celHeightPx: 8.0, errDurSec: 2.0, idleDurSec: 2.8,
    idleStrollMinMs: 7500, sleepDurSec: 3.8, thinkBubble: '绞尽脑汁中… 💦',
  },
  helium: {
    tier: 'turbo', badge: '⚡ 疾风冲刺',
    readFrameMs: 260, readDurSec: 0.85, sewFrameMs: 125, taskFrameMs: 130, taskDurSec: 0.75, thinkFrameMs: 420, thinkDurSec: 1.50,
    codeMs: 95, codeBeatSec: 0.88, drawMs: 165, compactMs: 480, summonMs: 210,
    bgMs: 205, bgGearSec: 2.3, exploreSpeed: 58, exploreCycleSec: 0.55,
    celCycleMs: 980, celHeightPx: 7.5, errDurSec: 2.2, idleDurSec: 3.0,
    idleStrollMinMs: 8500, sleepDurSec: 4.1, thinkBubble: '大脑高速运转中… 💦',
  },
  sonnet: {
    tier: 'turbo', badge: '⚡ 灵巧快手',
    readFrameMs: 195, readDurSec: 0.95, sewFrameMs: 150, taskFrameMs: 155, taskDurSec: 0.85, thinkFrameMs: 320, thinkDurSec: 1.65,
    codeMs: 115, codeBeatSec: 1.00, drawMs: 185, compactMs: 540, summonMs: 225,
    bgMs: 225, bgGearSec: 2.6, exploreSpeed: 54, exploreCycleSec: 0.58,
    celCycleMs: 1040, celHeightPx: 7.0, errDurSec: 2.4, idleDurSec: 3.2,
    idleStrollMinMs: 9500, sleepDurSec: 4.4, thinkBubble: '灵感飞速串联中… ✳',
  },
  neon: {
    tier: 'sage', badge: '✦ 从容星图',
    readFrameMs: 360, readDurSec: 1.25, sewFrameMs: 230, taskFrameMs: 225, taskDurSec: 0.88, thinkFrameMs: 680, thinkDurSec: 2.80,
    codeMs: 165, codeBeatSec: 1.25, drawMs: 240, compactMs: 680, summonMs: 280,
    bgMs: 280, bgGearSec: 3.4, exploreSpeed: 50, exploreCycleSec: 0.58,
    celCycleMs: 1160, celHeightPx: 6.5, errDurSec: 2.4, idleDurSec: 3.6,
    idleStrollMinMs: 11500, sleepDurSec: 4.8, thinkBubble: '星图推演中…',
  },
  carbon: {
    tier: 'titan', badge: '🏛️ 深沉硬核',
    readFrameMs: 540, readDurSec: 2.15, sewFrameMs: 310, taskFrameMs: 270, taskDurSec: 1.35, thinkFrameMs: 1150, thinkDurSec: 4.40,
    codeMs: 215, codeBeatSec: 1.75, drawMs: 330, compactMs: 880, summonMs: 360,
    bgMs: 360, bgGearSec: 4.6, exploreSpeed: 38, exploreCycleSec: 0.70,
    celCycleMs: 1280, celHeightPx: 5.5, errDurSec: 3.2, idleDurSec: 4.4,
    idleStrollMinMs: 16500, sleepDurSec: 5.5, thinkBubble: '深沉推演中…',
  },
  opus: {
    tier: 'titan', badge: '🏛️ 渊博哲思',
    readFrameMs: 620, readDurSec: 2.45, sewFrameMs: 350, taskFrameMs: 305, taskDurSec: 1.55, thinkFrameMs: 1350, thinkDurSec: 5.00,
    codeMs: 250, codeBeatSec: 2.10, drawMs: 370, compactMs: 960, summonMs: 400,
    bgMs: 400, bgGearSec: 5.2, exploreSpeed: 34, exploreCycleSec: 0.76,
    celCycleMs: 1360, celHeightPx: 5.0, errDurSec: 3.6, idleDurSec: 4.8,
    idleStrollMinMs: 18500, sleepDurSec: 6.0, thinkBubble: '静心沉思中… ✳',
  },
};

export type PetMood =
  | 'idle'
  | 'greet'
  | 'thinking'
  | 'reading'
  | 'coding'
  | 'running'
  | 'exploring'
  | 'working'
  | 'compacting'
  | 'summoning'
  | 'drawing'
  | 'bg_tasks'
  | 'handoff_commander'
  | 'handoff_executor'
  | 'happy'
  | 'error'
  | 'surprised'
  | 'celebrate'
  | 'goal'
  | 'quota_warn'
  | 'sleepy';

export interface BucketMetric {
  available: boolean;
  remainingFraction: number;
  remainingPercent: number;
  resetTime: string;
  resetInSeconds: number | null;
  resetText: string;
  description?: string;
}

export interface SubagentClone {
  conversationId: string;
  shortId: string;
  personaId: PersonaId;
  state: string;
  actionLabel: string;
  model: string;
  modelShort: string;
  ttlRemainingSeconds?: number;
}

export interface BackgroundTaskItem {
  taskId: string;
  shortId: string;
  toolName: string;
  summary: string;
  isDaemon?: boolean;
  createdAt?: number;
}

export interface CacheModelMetric {
  model: string;
  personaId?: PersonaId | string;
  sessionHitRatio: number;
  sessionHitPercent: number;
  sessionCacheReadTokens: number;
  sessionTotalInputTokens: number;
  turnCount: number;
  latestHitRatio: number;
  latestHitPercent: number;
  latestCacheReadTokens: number;
  latestTotalInputTokens: number;
}

export interface CacheMetrics {
  available: boolean;
  sessionHitRatio: number;
  sessionHitPercent: number;
  sessionCacheReadTokens: number;
  sessionTotalInputTokens: number;
  turnCount: number;
  latestAvailable: boolean;
  latestHitRatio: number;
  latestHitPercent: number;
  latestCacheReadTokens: number;
  latestTotalInputTokens: number;
  latestModel?: string;
  subagentCount?: number;
  byModel?: CacheModelMetric[];
}

export type CacheHealthTier = 'none' | 'mint' | 'warn' | 'low';

export function cacheRateTier(ratio: number, turnCount: number, isLatest = false): '' | 'warn' | 'low' {
  if (turnCount >= 2 && (isLatest ? Math.round(ratio * 100) === 0 : ratio < 0.2)) return 'low';
  if (ratio < 0.5) return 'warn';
  return '';
}

export function resolveCacheHealth(cache?: CacheMetrics | null): CacheHealthTier {
  if (!cache?.available) return 'none';
  if (cache.turnCount >= 2 && ((cache.latestAvailable && cache.latestHitPercent === 0) || cache.sessionHitRatio < 0.2)) {
    return 'low';
  }
  if (cache.sessionHitRatio < 0.5 || (cache.latestAvailable && cache.latestHitRatio < 0.5)) {
    return 'warn';
  }
  return 'mint';
}

export interface TelemetrySnapshot {
  state: string;
  effectiveState: string;
  mood: PetMood;
  bubble: string;
  actionLabel: string;
  event: string;
  toolName: string;
  modelName: string;
  modelShort?: string;
  orchestrator?: {
    enabled: boolean;
    role: 'commander' | 'executor' | 'solo';
    planMode: boolean;
    roleLabel: string;
    plannerModel?: string;
    executorModel?: string;
    modelPending?: boolean;
  };
  personaId?: PersonaId;
  persona?: { id: string; name: string; subtitle: string; accent: string; accent2: string };
  activeConversationId?: string;
  activeSessionTitle?: string;
  subagents?: SubagentClone[];
  subagentCount?: number;
  bgTasks?: BackgroundTaskItem[];
  bgTaskCount?: number;
  goalMode?: { active: boolean };
  updatedAt: number;
  serverNow: number;
  ageSeconds: number;
  settleState?: string;
  settleAfterSeconds?: number;
  toolCount: number;
  history: Array<{ ts: number; state: string; event: string; toolName: string; actionLabel?: string; bubble: string }>;
  profile: { affection: number; pats: number; treats: number; plays: number; showBubble?: boolean; alwaysOnTop?: boolean; outfitMode?: OutfitMode; lang?: Lang };
  festival?: {
    outfitMode: OutfitMode;
    detectedToday: FestivalId;
    autoTarget?: FestivalId;
    activeFestival: FestivalId;
    meta?: { id: FestivalId; name: string; short: string; emoji: string; greet?: string };
    available?: string[];
  };
  context: {
    available: boolean;
    usedTokens: number;
    inputTokens?: number;
    cacheReadTokens?: number;
    outputTokens?: number;
    limitTokens: number;
    usedRatio: number;
    model: string;
    source: string;
    isReferenceLimit: boolean;
    cache?: CacheMetrics;
  };
  quota: {
    available: boolean;
    source: string;
    groupName: string;
    fetchedAt: number;
    fiveHour: BucketMetric;
    weekly: BucketMetric;
    allGroups?: Array<{ name: string; buckets: Record<string, BucketMetric> }>;
  };
  alerts: {
    quotaLow: boolean;
    low5h: boolean;
    lowWeekly: boolean;
    contextHigh: boolean;
    quotaMessage: string;
    contextMessage: string;
  };
  theme?: {
    mode: 'dark' | 'light' | 'system';
    preset?: string;
    dark?: { background?: string; primary?: string; foreground?: string; accent2?: string };
    light?: { background?: string; primary?: string; foreground?: string; accent2?: string };
  };
  petManifest?: {
    mode?: 'svg' | 'spritesheet' | 'frames';
    fps?: number;
    spriteWidth?: number;
    spriteHeight?: number;
    spritesheets?: Record<string, { src: string; frames: number; columns: number }>;
    frames?: Record<string, string[]>;
  };
}

export const MOOD_LABELS: Record<PetMood, { label: string; color: string; bubble: string }> = {
  idle: { label: '待机', color: '#8B7CFF', bubble: '' },
  greet: { label: '打招呼', color: '#6EE7B7', bubble: '新会话开始啦 ✦' },
  thinking: { label: '思考中', color: '#C4A7FF', bubble: '正在思考…' },
  reading: { label: '查文件', color: '#60A5FA', bubble: '正在查文件 📖' },
  coding: { label: '写代码', color: '#8EEAC5', bubble: '正在写代码 ⌨️' },
  running: { label: '运行任务', color: '#F6C177', bubble: '正在运行任务 ⚙️' },
  exploring: { label: '查资料', color: '#7DD3FC', bubble: '正在上网查资料 🔭' },
  working: { label: '处理中', color: '#A5B4FC', bubble: '正在处理任务 ⚙️' },
  compacting: { label: '压缩记忆', color: '#A78BFA', bubble: '正在压缩上下文 ✦' },
  summoning: { label: '召唤分身', color: '#38BDF8', bubble: '正在召唤分身 ✦' },
  drawing: { label: '画图中', color: '#F472B6', bubble: '正在挥毫创作 🎨' },
  bg_tasks: { label: '后台任务', color: '#38BDF8', bubble: '后台任务运行中 ⚙️' },
  handoff_commander: { label: '移交指挥官', color: '#F6C177', bubble: '交接给指挥官规划 🎖️' },
  handoff_executor: { label: '移交执行者', color: '#38BDF8', bubble: '交接给执行者冲刺 ⚡' },
  happy: { label: '完成一步', color: '#6EE7B7', bubble: '这一步完成了 ✦' },
  error: { label: '出错了', color: '#FB7185', bubble: '执行出错了 💦' },
  surprised: { label: '已停止', color: '#F472B6', bubble: '已手动停止 🐾' },
  celebrate: { label: '全部完成', color: '#F6C177', bubble: '任务全部完成 🎉' },
  goal: { label: '目标冲刺', color: '#F59E0B', bubble: '目标锁定，全力推进中 🎯' },
  quota_warn: { label: '额度偏低', color: '#FB7185', bubble: '剩余额度偏低啦…' },
  sleepy: { label: '打盹中', color: '#949CC2', bubble: '' },
};

const CLAUDE_MOOD_BUBBLES: Partial<Record<PetMood, string>> = {
  greet: '准备就绪 ✳',
  thinking: '正在思考… ✳',
  reading: '正在查文件 📖',
  coding: '正在写代码 ⌨️',
  running: '正在运行任务 ⚙️',
  exploring: '正在上网查资料 🔭',
  working: '正在处理任务 ✳',
  compacting: '正在压缩上下文 ✳',
  summoning: '正在召唤分身 ✳',
  drawing: '星芒画笔创作中 🖌️✳',
  bg_tasks: '后台任务运行中 ✳',
  handoff_commander: '交接给指挥官规划 ✳',
  handoff_executor: '交接给执行者冲刺 ✳',
  happy: '这一步完成了 ✳',
  error: '执行出错了 💦',
  surprised: '已手动停止 ✳',
  celebrate: '任务全部完成 ✳',
  goal: '锁定目标，一步步稳健达成 🎯✳',
  quota_warn: '剩余额度偏低，注意节省…',
  sleepy: '空闲打盹中 Zzz',
};

const MIN_ACTION_MS = 3000;
const COMPACT_HOLD_MS = 3000;
const BUBBLE_ROTATE_MS = 7800;
const PASSIVE_MOODS = new Set<PetMood>(['idle', 'sleepy', 'quota_warn']);
const TRANSIENT_SETTLE_MOODS = new Set<PetMood>(['celebrate', 'greet', 'happy', 'surprised', 'handoff_commander', 'handoff_executor']);

const ACTIVE_RUN_MOODS = new Set<PetMood>(['exploring']);
const ACTIVE_BUBBLE_MOODS = new Set<PetMood>([
  'greet', 'thinking', 'reading', 'coding', 'running', 'exploring', 'drawing',
  'working', 'compacting', 'summoning', 'bg_tasks', 'handoff_commander', 'handoff_executor',
  'happy', 'error', 'surprised', 'celebrate', 'goal', 'quota_warn',
]);

export function fmtTokens(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n === 512_000 || n === 524_288) return '512k';
  if (n === 1_000_000 || n === 1_048_576) return '1M';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1)}k`;
  return String(Math.round(n));
}

export function fmtCountdown(iso: string, fallbackText: string, lang: Lang = DEFAULT_LANG): string {
  return i18nFmtCountdown(iso, fallbackText, lang);
}

export const PET_SHARED_CSS = `
  .pet-stage {
    --t-bg: #0F1020;
    --t-primary: #8B7CFF;
    --t-fg: #E8EAF6;
    --t-accent2: #F6C177;
    --p-accent: #8B7CFF;
    --p-accent2: #60A5FA;
    --p-border: rgba(184, 174, 255, 0.34);
    --p-glow: rgba(139, 124, 255, 0.44);
    --card-shift-x: 0px;
    --bubble-h: 24px;
    position: relative;
    width: 332px;
    height: 212px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    user-select: none;
    -webkit-user-select: none;
  }
  .pet-stage[data-theme="light"] {
    --t-bg: #F7F8FF;
    --t-primary: #6D5CE7;
    --t-fg: #1E2242;
    --t-accent2: #B45309;
  }
  .pet-stage[data-persona="helium"] {
    --p-accent: #34D399;
    --p-accent2: #38BDF8;
    --p-border: rgba(52, 211, 153, 0.44);
    --p-glow: rgba(56, 189, 248, 0.44);
  }
  .pet-stage[data-persona="hydrogen"] {
    --p-accent: #38BDF8;
    --p-accent2: #67E8F9;
    --p-border: rgba(56, 189, 248, 0.46);
    --p-glow: rgba(103, 232, 249, 0.44);
  }
  .pet-stage[data-persona="carbon"] {
    --p-accent: #CBD5E1;
    --p-accent2: #F59E0B;
    --p-border: rgba(245, 158, 11, 0.42);
    --p-glow: rgba(245, 158, 11, 0.36);
  }
  .pet-stage[data-persona="opus"] {
    --p-accent: #D97757;
    --p-accent2: #F6C177;
    --p-border: rgba(217, 119, 87, 0.48);
    --p-glow: rgba(217, 119, 87, 0.42);
  }
  .pet-stage[data-persona="sonnet"] {
    --p-accent: #E8836B;
    --p-accent2: #FDA4AF;
    --p-border: rgba(232, 131, 107, 0.48);
    --p-glow: rgba(232, 131, 107, 0.42);
  }
  .pet-stage.persona-swap .pet-actor {
    animation: hjPersonaPop 0.34s cubic-bezier(0.22, 1, 0.36, 1) 1;
  }
  @keyframes hjPersonaPop {
    0%   { transform: scale(0.88) translateY(4px); opacity: 0.72; }
    65%  { transform: scale(1.06) translateY(-4px); opacity: 1; }
    100% { transform: scale(1) translateY(0); opacity: 1; }
  }

  /* Restraint speech bubble — fixed width, full-text wrap, hidden peacefully when calm idle or sleepy */
  .pet-bubble {
    position: absolute;
    bottom: 150px;
    left: 50%;
    transform: translateX(-50%) translateY(7px) scale(0.84);
    width: 192px;
    min-width: 192px;
    max-width: 192px;
    box-sizing: border-box;
    padding: 4px 10px;
    border-radius: 12px;
    background: linear-gradient(180deg, rgba(26, 29, 56, 0.95), rgba(18, 20, 40, 0.96));
    border: 1px solid var(--p-border);
    color: #E8EAF6;
    font-size: 10.5px;
    font-weight: 500;
    line-height: 1.38;
    text-align: center;
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-word;
    overflow: visible;
    box-shadow: 0 6px 16px rgba(6, 7, 18, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    opacity: 0;
    transition: opacity 0.24s ease, transform 0.30s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.22s ease, bottom 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    z-index: 30;
    pointer-events: none;
  }
  .pet-bubble.visible {
    opacity: 1;
    transform: translateX(-50%) translateY(0) scale(1);
  }
  .pet-stage:not(.collapsed).has-clones .pet-bubble,
  .pet-stage:not(.collapsed).has-goal .pet-bubble {
    bottom: 175px;
  }
  .pet-stage:not(.collapsed).has-bg-tasks .pet-bubble {
    bottom: var(--bg-bubble-bottom, 175px);
  }
  .pet-stage:not(.collapsed).has-bg-elevated .pet-bubble {
    bottom: var(--bg-bubble-bottom, 238px);
  }
  .pet-stage:not(.collapsed).has-bg-elevated.has-bg-tall .pet-bubble {
    bottom: var(--bg-bubble-bottom, 276px);
  }
  .pet-stage.is-paused,
  .pet-stage.is-paused *,
  .pet-stage.is-paused *::before {
    animation-play-state: paused !important;
  }
  .pet-bubble.warn {
    border-color: rgba(251, 113, 133, 0.58);
    color: #FFE4E6;
  }
  .pet-bubble.gold {
    border-color: rgba(246, 193, 119, 0.56);
    color: #FEF3C7;
  }
  .pet-stage[data-theme="light"] .pet-bubble {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.97), rgba(245, 246, 255, 0.96));
    border-color: rgba(109, 92, 231, 0.28);
    color: #1E2242;
    box-shadow: 0 6px 16px rgba(60, 65, 110, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }
  .pet-bubble.bubble-swap {
    animation: hjBubbleSwap 0.24s cubic-bezier(0.22, 1, 0.36, 1) 1;
  }
  @keyframes hjBubbleSwap {
    0%   { opacity: 0.45; transform: translateX(-50%) translateY(3px) scale(0.96); }
    100% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
  }

  /* Living pixel-anime character anchor */
  .pet-anchor {
    position: relative;
    width: 324px;
    height: 146px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    cursor: grab;
    pointer-events: auto;
  }
  .pet-anchor:active { cursor: grabbing; }

  .pet-actor {
    position: relative;
    z-index: 3;
    width: 128px;
    height: 128px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    transform-origin: 50% 92%;
    transition: transform 0.28s ease;
    will-change: transform;
    backface-visibility: hidden;
    cursor: grab;
    pointer-events: auto;
    touch-action: none;
  }
  .pet-actor:active,
  .pet-stage.is-dragging .pet-actor {
    cursor: grabbing;
  }
  .pet-actor.raf-motion {
    transition: none !important;
  }
  .pet-touch-wrap {
    position: relative;
    width: 128px;
    height: 128px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    transform-origin: 50% 88%;
    will-change: transform;
    transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .pet-touch-wrap.duet-active {
    transition: none !important;
  }
  .pet-touch-wrap.tap-pop {
    animation: hjTouchTap 0.42s cubic-bezier(0.22, 1, 0.36, 1) 1;
  }
  .pet-touch-wrap.tap-combo {
    animation: hjTouchCombo 0.56s cubic-bezier(0.22, 1, 0.36, 1) 1;
  }
  .pet-touch-wrap.pet-purr {
    animation: hjTouchPurr 0.52s ease-in-out 1;
  }
  .pet-touch-wrap.pet-blush::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: 24px;
    width: 82px;
    height: 52px;
    transform: translateX(-50%);
    border-radius: 50%;
    background: radial-gradient(ellipse, rgba(244, 114, 182, 0.28), transparent 72%);
    pointer-events: none;
    z-index: 0;
  }
  @keyframes hjTouchTap {
    0%   { transform: scale(1, 1) translateY(0); }
    24%  { transform: scale(1.045, 0.955) translateY(1.5px); }
    56%  { transform: scale(0.98, 1.03) translateY(-4px); }
    80%  { transform: scale(1.01, 0.99) translateY(0.5px); }
    100% { transform: scale(1, 1) translateY(0); }
  }
  @keyframes hjTouchCombo {
    0%   { transform: scale(1, 1) translateY(0); }
    20%  { transform: scale(1.04, 0.96) translateY(1.5px); }
    50%  { transform: scale(0.985, 1.03) translateY(-5px); }
    78%  { transform: scale(1.01, 0.99) translateY(0.5px); }
    100% { transform: scale(1, 1) translateY(0); }
  }
  @keyframes hjTouchPurr {
    0%   { transform: scale(1, 1) rotate(0deg); }
    32%  { transform: scale(1.025, 0.975) rotate(var(--pet-lean, 3.2deg)); }
    68%  { transform: scale(1.01, 0.99) rotate(calc(var(--pet-lean, 3.2deg) * 0.45)); }
    100% { transform: scale(1, 1) rotate(0deg); }
  }
  .pet-touch-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: visible;
    z-index: 12;
  }
  .touch-ripple {
    display: none !important;
  }
  @keyframes hjTouchRipple {
    0%   { transform: translate(-50%, -50%) scale(0.35); opacity: 0.95; }
    100% { transform: translate(-50%, -50%) scale(3.2); opacity: 0; }
  }
  .touch-particle {
    position: absolute;
    font-size: 13px;
    line-height: 1;
    pointer-events: none;
    transform: translate(-50%, -50%);
    filter: drop-shadow(0 0 6px rgba(244, 114, 182, 0.72));
    animation: hjTouchFloat var(--tp-dur, 0.85s) cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  @keyframes hjTouchFloat {
    0%   { opacity: 0; transform: translate(-50%, -50%) scale(0.5); }
    20%  { opacity: 1; transform: translate(calc(-50% + var(--tp-dx, 0px) * 0.3), calc(-50% - 8px)) scale(1.12); }
    100% { opacity: 0; transform: translate(calc(-50% + var(--tp-dx, 0px)), calc(-50% - 34px)) scale(0.75); }
  }
  .pet-clone.clone-boing {
    animation: hjCloneBoing 0.44s cubic-bezier(0.22, 1, 0.36, 1) 1 !important;
  }
  @keyframes hjCloneBoing {
    0%   { transform: scale(1, 1) translateY(0); }
    28%  { transform: scale(1.07, 0.93) translateY(1px); }
    62%  { transform: scale(0.97, 1.05) translateY(-4.5px); }
    100% { transform: scale(1, 1) translateY(0); }
  }
  .pet-flip {
    position: relative;
    width: 128px;
    height: 128px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    transform-origin: 50% 92%;
    will-change: transform;
    backface-visibility: hidden;
  }
  .pet-shadow {
    position: absolute;
    left: 50%;
    bottom: 6px;
    width: 62px;
    height: 12px;
    margin-left: -31px;
    border-radius: 50%;
    background: radial-gradient(ellipse at center, rgba(10, 12, 28, 0.58) 0%, rgba(10, 12, 28, 0.20) 62%, transparent 100%);
    pointer-events: none;
    z-index: 2;
    will-change: transform, opacity;
  }
  .pet-stage[data-theme="light"] .pet-shadow {
    background: radial-gradient(ellipse at center, rgba(70, 76, 128, 0.34) 0%, rgba(70, 76, 128, 0.10) 62%, transparent 100%);
  }
  .pet-anchor::before {
    content: "";
    position: absolute;
    left: 50%;
    bottom: 6px;
    transform: translateX(-50%);
    width: 148px;
    height: 118px;
    border-radius: 50%;
    pointer-events: none;
    z-index: 1;
    transition: background 0.35s ease, opacity 0.35s ease;
  }
  .pet-stage[data-theme="dark"] .pet-anchor::before,
  .pet-stage[data-theme="light"] .pet-anchor::before {
    background: none;
    opacity: 0;
  }

  .pet-img {
    width: 128px;
    height: 128px;
    object-fit: contain;
    display: block;
    filter: drop-shadow(0 6px 10px rgba(8, 10, 26, 0.46));
    transition: filter 0.32s ease;
    transform-origin: 50% 92%;
    backface-visibility: hidden;
    position: relative;
    z-index: 2;
    -webkit-user-drag: none;
  }
  .pet-img-prev {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 1;
    pointer-events: none;
    opacity: 0;
  }
  .pet-img-prev.fading {
    opacity: 0;
  }
  /* Crisp Retina 2x canvas & WebGL 2D mesh renderers (zero per-frame CSS drop-shadow blur) */
  .pet-canvas,
  .pet-gl-canvas {
    width: 128px;
    height: 128px;
    display: none;
    position: relative;
    z-index: 2;
    pointer-events: none;
    transform-origin: 50% 92%;
    backface-visibility: hidden;
  }
  .pet-flip.use-canvas .pet-canvas {
    display: block;
  }
  .pet-flip.use-webgl .pet-gl-canvas {
    display: block;
  }
  .pet-flip.use-webgl .pet-canvas,
  .pet-flip.use-canvas .pet-gl-canvas {
    display: none;
  }
  .pet-flip.use-canvas .pet-img,
  .pet-flip.use-canvas .pet-img-prev,
  .pet-flip.use-webgl .pet-img,
  .pet-flip.use-webgl .pet-img-prev {
    position: absolute;
    left: 0;
    top: 0;
    opacity: 0 !important;
    pointer-events: none;
  }
  /* Orchestrator handoff: 360° in-place spin transformation (clean, zero fluorescent backdrop) */
  .pet-actor.is-spinning {
    perspective: 480px;
  }
  .pet-flip.spin-glow {
    transform-style: preserve-3d;
  }
  .pet-stage[data-handoff-dir="to-commander"] .pet-flip.spin-glow .pet-img,
  .pet-stage[data-handoff-dir="to-executor"] .pet-flip.spin-glow .pet-img {
    filter: drop-shadow(0 6px 10px rgba(8, 10, 26, 0.46));
  }
  .fx-handoff-flash {
    display: none;
  }
  .fx-handoff-aura {
    display: none;
  }
  .fx-handoff-canvas {
    position: absolute;
    left: 50%;
    bottom: -18px;
    width: 272px;
    height: 204px;
    transform: translateX(-50%);
    pointer-events: none;
    display: none;
  }
  .fx-handoff-canvas.active {
    display: block;
  }
  .fx-handoff-back { z-index: 2; }
  .fx-handoff-front { z-index: 5; }
  .pet-stage.collapsed .fx-handoff-canvas { display: none !important; }
  .pet-stage[data-theme="light"] .pet-img {
    filter: drop-shadow(0 5px 9px rgba(86, 92, 148, 0.22));
  }
  .pet-img.pose-blend {
    animation: none;
  }

  /* Flanking Starlight Shadow Clones for concurrent subagents */
  .pet-clones {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 4;
  }
  .pet-stage.collapsed .pet-clones,
  .pet-stage.collapsed .pet-bg-orbs,
  .pet-stage.collapsed .pet-holo-ring,
  .pet-stage.collapsed .status-pills-row { display: none; }
  .pet-clone {
    position: absolute;
    width: 58px;
    height: 56px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    pointer-events: none;
    backface-visibility: hidden;
    transition: left 0.34s cubic-bezier(0.22, 1, 0.36, 1), right 0.34s cubic-bezier(0.22, 1, 0.36, 1), bottom 0.34s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pet-clone.entering img,
  .pet-clone.entering .c-cv {
    animation: hjCloneReveal 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .pet-clone.entering .c-fx,
  .pet-clone.entering .c-spark {
    animation: hjCloneTagIn 0.38s ease-out 0.14s both;
  }
  .pet-clone.leaving {
    animation: none;
  }
  .pet-clone.leaving img,
  .pet-clone.leaving .c-cv,
  .pet-clone.leaving .c-fx,
  .pet-clone.leaving .c-spark {
    animation: hjCloneVanish 0.21s ease-in forwards;
  }
  .ninja-smoke {
    position: absolute;
    left: 50%;
    bottom: 6px;
    width: 68px;
    height: 64px;
    margin-left: -34px;
    pointer-events: none;
    z-index: 6;
    transform-origin: 50% 56%;
  }
  .ninja-smoke.poof-in {
    animation: hjSmokePoofIn 0.54s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  .ninja-smoke.poof-out {
    animation: hjSmokePoofOut 0.54s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  .pet-clone.slot-0 { left: 4px; bottom: 14px; }
  .pet-clone.slot-1 { right: 2px; bottom: 14px; animation-delay: 0.4s; }
  .pet-clone.slot-2 { left: 2px; bottom: 66px; animation-delay: 0.9s; }
  .pet-clone.slot-3 { right: 2px; bottom: 66px; animation-delay: 1.4s; }
  .pet-clone.slot-4 { left: 52px; bottom: 102px; animation-delay: 0.7s; }
  .pet-clone.slot-5 { right: 52px; bottom: 102px; animation-delay: 1.15s; }
  .pet-clone.slot-6 { left: 2px; bottom: 118px; animation-delay: 0.55s; }
  .pet-clone.slot-7 { right: 2px; bottom: 118px; animation-delay: 1.55s; }
  .pet-clone img {
    width: 54px;
    height: 54px;
    object-fit: contain;
    opacity: 0.94;
    filter: drop-shadow(0 4px 6px rgba(8, 10, 26, 0.42));
    transition: filter 0.32s ease;
    -webkit-user-drag: none;
  }
  .pet-clone .c-cv {
    position: absolute;
    bottom: 0;
    left: 2px;
    width: 54px;
    height: 54px;
    display: none;
    opacity: 0.94;
    pointer-events: none;
  }
  .pet-clone .c-cv.active { display: block; }
  .pet-stage[data-theme="light"] .pet-clone img {
    filter: drop-shadow(0 3px 6px rgba(86, 92, 148, 0.20));
  }
  .pet-clone .c-spark {
    position: absolute;
    top: 2px; right: 4px;
    font-size: 9px;
    color: var(--c-color, #F6C177);
    text-shadow: 0 0 6px var(--c-glow, rgba(246, 193, 119, 0.8));
  }
  .pet-clone .c-fx {
    position: absolute;
    left: -2px;
    top: -4px;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    z-index: 5;
  }
  .pet-clone .c-fx-think {
    font-size: 13px;
    font-weight: 800;
    color: #C4B5FD;
    text-shadow: 0 0 8px rgba(139, 124, 255, 0.9);
    animation: hjFloatBob 1.6s ease-in-out infinite;
  }
  .pet-clone .c-fx-tangle {
    font-size: 12px;
    filter: drop-shadow(0 0 5px rgba(251, 113, 133, 0.9));
    animation: hjGearSpin 0.85s linear infinite;
  }
  .pet-clone .c-fx-meditate {
    font-size: 11px;
    color: #F6C177;
    text-shadow: 0 0 8px rgba(246, 193, 119, 0.95);
    animation: hjFloatBob 3.4s ease-in-out infinite;
  }
  .pet-clone .c-fx-code {
    font-size: 9px;
    font-weight: 800;
    font-family: ui-monospace, SFMono-Regular, monospace;
    color: #6EE7B7;
    text-shadow: 0 0 8px rgba(52, 211, 153, 0.85);
    animation: hjSparkUp 1.5s ease-out infinite;
  }
  .pet-clone .c-fx-read {
    font-size: 10px;
    color: #7DD3FC;
    text-shadow: 0 0 8px rgba(56, 189, 248, 0.85);
    animation: hjSparkUp 2.1s ease-out infinite;
  }
  .pet-clone .c-fx-draw {
    left: -4px;
    top: -8px;
    width: 28px;
    height: 24px;
  }
  .pet-clone .c-fx-draw .draw-stroke {
    stroke-dasharray: 28;
    stroke-dashoffset: 28;
    animation: hjPaintStroke 1.1s ease-in-out infinite;
  }
  .pet-clone .c-fx-draw .draw-dot {
    animation: hjSparkUp 1.4s ease-out infinite;
  }
  .pet-clone .c-fx-task {
    font-size: 11px;
    color: #F6C177;
    text-shadow: 0 0 8px rgba(246, 193, 119, 0.9);
    animation: hjGearSpin 1.8s linear infinite;
  }
  .pet-clone .c-fx-run {
    left: -6px;
    top: 22px;
    width: 14px;
    height: 10px;
  }
  .pet-clone .c-fx-run i {
    display: block;
    height: 1.5px;
    width: 10px;
    margin: 2px 0;
    border-radius: 2px;
    background: linear-gradient(90deg, transparent, rgba(125, 211, 252, 0.9));
    animation: hjRunStreak 0.58s linear infinite;
  }
  .pet-clone .c-fx-run i:nth-child(2) { width: 7px; animation-delay: 0.2s; }
  .fx-paint-arc {
    position: absolute;
    left: calc(50% + 22px);
    bottom: 84px;
    width: 44px;
    height: 36px;
    opacity: 0;
    pointer-events: none;
    z-index: 6;
  }
  .fx-paint-arc .draw-stroke {
    stroke-dasharray: 56;
    stroke-dashoffset: 56;
  }
  .fx-paint-dot {
    position: absolute;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    opacity: 0;
    pointer-events: none;
    z-index: 6;
  }
  .fx-paint-dot-1 { left: calc(50% + 36px); bottom: 108px; background: #4285F4; box-shadow: 0 0 8px #4285F4; }
  .fx-paint-dot-2 { left: calc(50% + 52px); bottom: 92px; background: #FBBC04; box-shadow: 0 0 8px #FBBC04; }
  .fx-paint-dot-3 { left: calc(50% + 28px); bottom: 76px; background: #34A853; box-shadow: 0 0 8px #34A853; }
  .pet-stage[data-persona="opus"] .fx-paint-dot-1,
  .pet-stage[data-persona="sonnet"] .fx-paint-dot-1 { background: #D97757; box-shadow: 0 0 8px #D97757; }
  .pet-stage[data-persona="opus"] .fx-paint-dot-2,
  .pet-stage[data-persona="sonnet"] .fx-paint-dot-2 { background: #F6C177; box-shadow: 0 0 8px #F6C177; }
  .pet-stage[data-persona="opus"] .fx-paint-dot-3,
  .pet-stage[data-persona="sonnet"] .fx-paint-dot-3 { background: #FDA4AF; box-shadow: 0 0 8px #FDA4AF; }
  @keyframes hjPaintStroke {
    0%   { stroke-dashoffset: 56; opacity: 0.2; }
    45%  { stroke-dashoffset: 0; opacity: 1; }
    85%  { stroke-dashoffset: 0; opacity: 0.7; }
    100% { stroke-dashoffset: -56; opacity: 0; }
  }
  @keyframes hjRunStreak {
    0%   { transform: translateX(4px); opacity: 0; }
    40%  { opacity: 0.9; }
    100% { transform: translateX(-6px); opacity: 0; }
  }
  .status-pills-row {
    position: absolute;
    left: 50%;
    bottom: 150px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    max-width: 312px;
    pointer-events: none;
    z-index: 29;
    transition: bottom 0.30s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pet-stage:not(.collapsed).has-bg-elevated .status-pills-row {
    bottom: 144px;
  }
  .clone-count-pill,
  .bg-task-pill,
  .goal-mode-pill {
    padding: 0 0;
    border-radius: 999px;
    background: rgba(20, 22, 44, 0.86);
    border: 0 solid var(--p-border);
    color: var(--p-accent2);
    font-size: 9px;
    font-weight: 700;
    white-space: nowrap;
    pointer-events: none;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    max-width: 0;
    opacity: 0;
    overflow: hidden;
    transform: scale(0.62) translateY(6px);
    transition: opacity 0.24s ease, transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1), max-width 0.28s ease, padding 0.24s ease, border-width 0.2s ease;
  }
  .bg-task-pill {
    border-color: rgba(56, 189, 248, 0.56);
    color: #7DD3FC;
    box-shadow: 0 0 10px rgba(56, 189, 248, 0.24);
  }
  .pet-stage[data-persona="opus"] .bg-task-pill,
  .pet-stage[data-persona="sonnet"] .bg-task-pill {
    border-color: rgba(246, 193, 119, 0.58);
    color: #FDE68A;
    box-shadow: 0 0 10px rgba(246, 193, 119, 0.22);
  }
  .bg-task-pill .bg-gear-ic {
    display: inline-block;
    animation: hjGearSpin 3.4s linear infinite;
  }
  .goal-mode-pill {
    border-color: rgba(245, 158, 11, 0.62);
    color: #FDE68A;
    box-shadow: 0 0 10px rgba(245, 158, 11, 0.28);
  }
  .clone-count-pill.show,
  .bg-task-pill.show,
  .goal-mode-pill.show {
    max-width: 160px;
    padding: 1px 7px;
    border-width: 1px;
    opacity: 1;
    transform: scale(1) translateY(0);
  }
  .pet-stage[data-theme="light"] .clone-count-pill {
    background: rgba(255, 255, 255, 0.92);
    color: var(--p-accent);
  }
  .pet-stage[data-theme="light"] .bg-task-pill {
    background: rgba(255, 255, 255, 0.94);
    border-color: rgba(14, 165, 233, 0.45);
    color: #0284C7;
  }

  /* Orbiting Chrono-Gear Task Drones (1:1 visual count for running Background Tasks) */
  .pet-bg-orbs {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 5;
  }
  .bg-drone {
    position: absolute;
    width: 66px;
    margin-left: -33px;
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
    transition: left 0.36s cubic-bezier(0.22, 1, 0.36, 1), bottom 0.36s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .bg-drone.bg-entering {
    animation: none;
  }
  .bg-drone.bg-entering .bg-drone-core {
    animation: hjBgWarpIn 0.52s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  }
  .bg-drone.bg-entering .bg-tag {
    animation: hjCloneTagIn 0.38s ease-out 0.14s both;
  }
  .bg-drone.bg-leaving {
    animation: none;
    z-index: 8;
  }
  .bg-drone.bg-leaving .bg-drone-core {
    animation: hjBgDoneOut 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    filter: none;
  }
  .bg-drone.bg-leaving .bg-num {
    color: #6EE7B7;
    font-size: 12px;
  }
  .bg-drone.bg-leaving .bg-tag {
    animation: hjCloneVanish 0.22s ease-in forwards;
  }
  .bg-warp-ring {
    position: absolute;
    left: 50%;
    top: 14px;
    width: 52px;
    height: 52px;
    margin: -26px 0 0 -26px;
    pointer-events: none;
    z-index: 1;
    animation: hjBgWarpRing 0.54s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  .bg-done-burst {
    position: absolute;
    left: 50%;
    top: 14px;
    width: 58px;
    height: 58px;
    margin: -29px 0 0 -29px;
    pointer-events: none;
    z-index: 9;
    animation: hjBgDoneBurst 0.54s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  @keyframes hjBgWarpIn {
    0%   { opacity: 0; transform: scale(0.12) rotate(-180deg); }
    62%  { opacity: 1; transform: scale(1.18) rotate(12deg); }
    100% { opacity: 1; transform: scale(1) rotate(0deg); }
  }
  @keyframes hjBgWarpRing {
    0%   { opacity: 0.95; transform: scale(0.22) rotate(0deg); }
    60%  { opacity: 0.85; transform: scale(1.06) rotate(90deg); }
    100% { opacity: 0; transform: scale(1.38) rotate(150deg); }
  }
  @keyframes hjBgDoneOut {
    0%   { opacity: 1; transform: scale(1) translateY(0) rotate(0deg); }
    32%  { opacity: 1; transform: scale(1.22) translateY(-4px) rotate(120deg); }
    100% { opacity: 0; transform: scale(0.12) translateY(-18px) rotate(240deg); }
  }
  @keyframes hjBgDoneBurst {
    0%   { opacity: 0.95; transform: scale(0.25) rotate(0deg); }
    55%  { opacity: 1; transform: scale(1.08) rotate(28deg); }
    100% { opacity: 0; transform: scale(1.42) rotate(48deg); }
  }
  .bg-drone .bg-drone-core {
    position: relative;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    filter: drop-shadow(0 2px 4px rgba(8, 10, 26, 0.35));
  }
  .bg-drone svg.bg-gear-svg {
    position: absolute;
    inset: 0;
    width: 28px;
    height: 28px;
    animation: hjGearSpin var(--bg-gear-dur, 3.4s) linear infinite;
  }
  .bg-drone.rev svg.bg-gear-svg {
    animation-direction: reverse;
    animation-duration: calc(var(--bg-gear-dur, 3.4s) * 1.2);
  }
  .bg-drone .bg-num {
    position: relative;
    z-index: 2;
    font-size: 10px;
    font-weight: 800;
    line-height: 1;
    color: #FFFFFF;
    text-shadow: 0 1px 3px rgba(6, 7, 18, 0.9);
    font-variant-numeric: tabular-nums;
  }
  .bg-drone .bg-tag {
    margin-top: 1px;
    padding: 0 4px;
    border-radius: 999px;
    background: rgba(16, 18, 38, 0.86);
    border: 1px solid var(--d-color, rgba(56, 189, 248, 0.55));
    color: #E0F2FE;
    font-size: 7px;
    line-height: 1.35;
    white-space: nowrap;
    max-width: 64px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .bg-drone.is-daemon .bg-tag {
    color: #A7F3D0;
  }
  .pet-stage[data-theme="light"] .bg-drone .bg-tag {
    background: rgba(255, 255, 255, 0.94);
    color: #0F172A;
  }
  .pet-holo-ring {
    display: none !important;
  }
  .pet-stage[data-beat="bg_tasks"] .pet-holo-ring,
  .pet-stage.has-bg-tasks .pet-holo-ring {
    display: none !important;
  }
  @keyframes hjClonePoof {
    0%   { opacity: 0; transform: scale(0.4) translateY(8px); }
    70%  { opacity: 1; transform: scale(1.08) translateY(-2px); }
    100% { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes hjCloneBob {
    0%, 100% { transform: none; }
  }

  .hc-sub-row {
    display: none;
    margin-top: 5px;
    padding: 3px 6px;
    border-radius: 7px;
    background: rgba(52, 211, 153, 0.12);
    border: 1px solid rgba(52, 211, 153, 0.32);
    color: #6EE7B7;
    font-size: 9px;
    font-weight: 600;
  }
  .hc-sub-row.show { display: block; }
  .pet-stage[data-theme="light"] .hc-sub-row { color: #047857; background: rgba(5, 150, 105, 0.08); }
  .hc-bg-row {
    display: none;
    margin-top: 4px;
    padding: 3px 6px;
    border-radius: 7px;
    background: rgba(56, 189, 248, 0.12);
    border: 1px solid rgba(56, 189, 248, 0.34);
    color: #7DD3FC;
    font-size: 9px;
    font-weight: 600;
    line-height: 1.38;
  }
  .hc-bg-row.show { display: block; }
  .pet-stage[data-theme="light"] .hc-bg-row { color: #0369A1; background: rgba(14, 165, 233, 0.08); border-color: rgba(14, 165, 233, 0.28); }
  .hc-foot-btn {
    border: 1px solid rgba(184, 174, 255, 0.28);
    background: rgba(139, 124, 255, 0.12);
    color: #C4B5FD;
    font-size: 8.5px;
    font-weight: 600;
    padding: 0 6px;
    border-radius: 999px;
    cursor: pointer;
  }
  .hc-foot-btn.active {
    background: rgba(52, 211, 153, 0.20);
    border-color: rgba(52, 211, 153, 0.55);
    color: #6EE7B7;
  }
  .pet-stage[data-theme="light"] .hc-foot-btn { color: #5B4BD6; border-color: rgba(109, 92, 231, 0.26); }

  /* Interactive anime "Starlight Familiar 2.0" — strictly clear of ALL 6 personas' hands, laptops, canvases & slates! */
  .pet-buddy-btn {
    position: absolute;
    left: calc(50% + 59px);
    right: auto;
    bottom: 38px;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    background: transparent;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    pointer-events: auto;
    z-index: 7;
    outline: none;
    overflow: visible;
    will-change: transform;
    transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease;
  }
  .pet-buddy-btn.is-following {
    transition: opacity 0.28s ease;
  }
  .pet-buddy-btn .bf-carrier {
    position: relative;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: visible;
    pointer-events: none;
    will-change: transform;
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pet-buddy-btn .bf-wrap {
    width: 36px;
    height: 36px;
    overflow: visible;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: hjBuddyFloat 3.4s ease-in-out infinite;
    transform-origin: 50% 58%;
    transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .pet-buddy-btn.duet-active .bf-carrier,
  .pet-buddy-btn.mood-orbit .bf-carrier {
    transition: none !important;
  }
  .pet-buddy-btn.duet-active .bf-wrap,
  .pet-buddy-btn.mood-orbit .bf-wrap {
    animation: none !important;
    transition: none !important;
  }
  .pet-buddy-btn:hover .bf-wrap { transform: scale(1.14) rotate(-8deg); }
  .pet-buddy-btn:active .bf-wrap { transform: scale(0.90) rotate(6deg); }
  .pet-buddy-btn:hover .bf-twinkles i { animation-duration: 1.5s; }
  .pet-buddy-svg {
    width: 34px;
    height: 34px;
    overflow: visible;
    pointer-events: none;
    transform-origin: 50% 50%;
    animation: hjStarBreathe 3.6s ease-in-out infinite;
    transition: transform 0.36s cubic-bezier(0.34, 1.4, 0.64, 1), opacity 0.3s ease;
  }
  .bf-body {
    stroke: rgba(255, 255, 255, 0.42);
    stroke-width: 1.1;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .bf-inner-facet {
    transform-origin: 24px 24px;
    animation: hjStarFacet 2.8s ease-in-out infinite;
    transition: opacity 0.25s ease;
  }
  .pet-buddy-btn.is-claude .bf-inner-facet,
  .pet-buddy-btn.is-jelly .bf-inner-facet {
    opacity: 0 !important;
    animation: none;
  }
  .bf-claude-spokes {
    transform-origin: 24px 24px;
    animation: hjClaudeSpokesIdle 5.8s ease-in-out infinite;
  }
  .bf-glint {
    transform-origin: 31px 14.5px;
    opacity: 0;
    animation: hjStarGlint 4.6s ease-in-out infinite;
  }
  .pet-buddy-btn.is-claude .bf-glint,
  .pet-stage[data-mood="sleepy"] .bf-glint {
    opacity: 0 !important;
    animation: none;
  }
  .bf-spec {
    transition: opacity 0.22s ease;
  }
  .pet-buddy-btn.is-claude .bf-spec {
    opacity: 0.45;
  }
  .bf-face {
    transform-origin: 24px 24px;
    animation: hjBfFaceLook 7.2s ease-in-out infinite;
  }
  .pet-stage[data-mood="sleepy"] .bf-face,
  .pet-stage[data-mood="error"] .bf-face {
    animation: none;
  }
  .bf-cheeks {
    opacity: 0;
    transition: opacity 0.2s ease;
  }
  .pet-buddy-btn.face-happy .bf-cheeks,
  .pet-buddy-btn.shy .bf-cheeks,
  .pet-buddy-btn.duet-shimmer .bf-cheeks {
    opacity: 0.72;
  }
  .bf-eyes-happy, .bf-eyes-sleep, .bf-eyes-warn, .bf-sweat { opacity: 0; transition: opacity 0.16s ease; }
  .bf-eyes-normal { transform-origin: 24px 23.5px; animation: hjBfBlink 3.9s ease-in-out infinite; transition: opacity 0.16s ease; }
  .pet-buddy-btn.face-happy .bf-eyes-normal,
  .pet-buddy-btn.face-sleep .bf-eyes-normal,
  .pet-buddy-btn.face-warn .bf-eyes-normal,
  .pet-buddy-btn.duet-shimmer .bf-eyes-normal { opacity: 0; }
  .pet-buddy-btn.face-happy .bf-eyes-happy,
  .pet-buddy-btn.duet-shimmer .bf-eyes-happy { opacity: 1; }
  .pet-buddy-btn.face-sleep .bf-eyes-sleep { opacity: 1; }
  .pet-buddy-btn.face-warn .bf-eyes-warn,
  .pet-buddy-btn.face-warn .bf-sweat { opacity: 1; }
  .bf-twinkles {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .bf-twinkles i {
    position: absolute;
    font-style: normal;
    line-height: 1;
    opacity: 0;
    transform-origin: center;
    animation: hjMiniTwinkle 3.2s ease-in-out infinite;
  }
  .bf-twinkles i:nth-child(1) { left: -4px; top: 2px; font-size: 7.5px; color: #60A5FA; animation-duration: 3.2s; animation-delay: 0s; }
  .bf-twinkles i:nth-child(2) { left: 30px; top: -4px; font-size: 8.5px; color: #C4A7FF; animation-duration: 4.1s; animation-delay: 1.1s; }
  .bf-twinkles i:nth-child(3) { left: 32px; top: 24px; font-size: 7px; color: #F6C177; animation-duration: 3.7s; animation-delay: 2.0s; }
  .pet-buddy-btn.is-claude .bf-twinkles i:nth-child(1) { color: #EA9672; }
  .pet-buddy-btn.is-claude .bf-twinkles i:nth-child(2) { color: #F6C177; }
  .pet-buddy-btn.is-claude .bf-twinkles i:nth-child(3) { color: #FDE68A; }
  .pet-stage[data-mood="sleepy"] .bf-twinkles i { opacity: 0.16; animation-duration: 6.4s; }
  .pet-stage[data-beat="celebrate"] .bf-twinkles i,
  .pet-stage[data-beat="summoning"] .bf-twinkles i,
  .pet-stage[data-beat="goal"] .bf-twinkles i,
  .pet-stage[data-beat="handoff_commander"] .bf-twinkles i,
  .pet-stage[data-beat="handoff_executor"] .bf-twinkles i,
  .pet-buddy-btn.duet-active .bf-twinkles i { animation-duration: 1.45s; }
  .bf-mini-hearts {
    position: absolute;
    inset: -10px -8px 0 -8px;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.25s ease;
  }
  .bf-mini-hearts i {
    position: absolute;
    font-style: normal;
    font-size: 9px;
    line-height: 1;
    color: #F472B6;
    text-shadow: 0 0 6px rgba(244, 114, 182, 0.55);
  }
  .bf-mini-hearts i:nth-child(1) { left: 6px; top: 8px; }
  .bf-mini-hearts i:nth-child(2) { right: 4px; top: 14px; color: #60A5FA; font-size: 7.5px; }
  .pet-buddy-btn.show-hearts .bf-mini-hearts { opacity: 1; }
  .pet-buddy-btn.show-hearts .bf-mini-hearts i:nth-child(1) { animation: hjHeartRise 1.6s ease-out infinite; }
  .pet-buddy-btn.show-hearts .bf-mini-hearts i:nth-child(2) { animation: hjHeartRise 1.6s ease-out 0.65s infinite; }

  /* Choreographed companion spots — always stay strictly OUTSIDE character's hand/laptop/slate zone during active work (x >= +57px) */
  .pet-stage[data-beat="celebrate"] .pet-buddy-btn { transform: translate(-2px, -54px); }
  .pet-stage[data-beat="celebrate"] .bf-wrap { animation: hjBuddyCheer 0.72s ease-in-out infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="celebrate"] .bf-wrap,
  .pet-stage[data-persona="helium"][data-beat="celebrate"] .bf-wrap { animation: hjBuddyCheer 0.56s ease-in-out infinite; }
  .pet-stage[data-persona="carbon"][data-beat="celebrate"] .bf-wrap,
  .pet-stage[data-persona="opus"][data-beat="celebrate"] .bf-wrap { animation: hjBuddyCheer 0.94s ease-in-out infinite; }
  .pet-stage[data-beat="celebrate"] .pet-buddy-btn.is-claude .bf-claude-spokes { animation: hjOrbitSpin 2.6s linear infinite; }

  .pet-stage[data-beat="coding"] .pet-buddy-btn { transform: translate(2px, -8px); }
  .pet-stage[data-beat="coding"] .bf-wrap { animation: hjBuddyType 0.48s ease-in-out infinite; }
  .pet-stage[data-beat="coding"] .pet-buddy-svg { animation: hjStarTiltBeat 0.96s ease-in-out infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="coding"] .bf-wrap,
  .pet-stage[data-persona="helium"][data-beat="coding"] .bf-wrap { animation: hjBuddyType 0.36s ease-in-out infinite; }
  .pet-stage[data-persona="carbon"][data-beat="coding"] .bf-wrap { animation: hjBuddySteadyWork 1.9s ease-in-out infinite; }
  .pet-stage[data-persona="opus"][data-beat="coding"] .bf-wrap { animation: hjBuddySteadyWork 2.2s ease-in-out infinite; }
  .pet-stage[data-persona="sonnet"][data-beat="coding"] .bf-wrap { animation: hjBuddyType 0.54s ease-in-out infinite; }
  .pet-stage[data-beat="coding"] .pet-buddy-btn.is-claude .bf-claude-spokes { animation: hjClaudeSpokesWork 1.4s ease-in-out infinite; }

  .pet-stage[data-beat="reading"] .pet-buddy-btn { transform: translate(0px, -18px); }
  .pet-stage[data-beat="reading"] .bf-wrap { animation: hjBuddyRead 2.6s ease-in-out infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="reading"] .bf-wrap,
  .pet-stage[data-persona="helium"][data-beat="reading"] .bf-wrap,
  .pet-stage[data-persona="sonnet"][data-beat="reading"] .bf-wrap { animation: hjBuddyRead 1.85s ease-in-out infinite; }
  .pet-stage[data-persona="carbon"][data-beat="reading"] .bf-wrap,
  .pet-stage[data-persona="opus"][data-beat="reading"] .bf-wrap { animation: hjBuddyRead 3.5s ease-in-out infinite; }

  .pet-stage[data-beat="sleepy"] .pet-buddy-btn { transform: translate(-34px, 12px); }
  .pet-stage[data-persona="opus"][data-beat="sleepy"] .pet-buddy-btn,
  .pet-stage[data-persona="sonnet"][data-beat="sleepy"] .pet-buddy-btn { transform: translate(-22px, 10px); }
  .pet-stage[data-beat="sleepy"] .bf-wrap { animation: hjBuddySleep 4.6s ease-in-out infinite; }

  .pet-stage[data-beat="thinking"] .pet-buddy-btn { transform: translate(2px, -28px); }
  .pet-stage[data-beat="thinking"] .bf-wrap { animation: hjBuddyThink 2.5s ease-in-out infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .bf-wrap { animation: hjBuddyThinkTurbo 1.25s ease-in-out infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .bf-twinkles i { animation-duration: 1.4s; }
  .pet-stage[data-persona="helium"][data-beat="thinking"] .pet-buddy-btn { transform: translate(1px, -32px); }
  .pet-stage[data-persona="helium"][data-beat="thinking"] .bf-wrap { animation: hjBuddyThinkAgile 1.55s ease-in-out infinite; }
  .pet-stage[data-persona="sonnet"][data-beat="thinking"] .bf-wrap { animation: hjBuddyThinkAgile 1.75s ease-in-out infinite; }
  .pet-stage[data-persona="sonnet"][data-beat="thinking"] .pet-buddy-btn.is-claude .bf-claude-spokes { animation: hjOrbitSpin 4.2s linear infinite; }
  .pet-stage[data-persona="carbon"][data-beat="thinking"] .bf-wrap { animation: hjBuddyThinkTitan 3.6s ease-in-out infinite; }
  .pet-stage[data-persona="opus"][data-beat="thinking"] .bf-wrap { animation: hjBuddyThinkTitan 4.2s ease-in-out infinite; }
  .pet-stage[data-beat="thinking"] .pet-buddy-btn.is-claude .bf-claude-spokes { animation: hjOrbitSpin 7.5s linear infinite; }
  .pet-stage[data-persona="opus"][data-beat="thinking"] .pet-buddy-btn.is-claude .bf-claude-spokes { animation: hjOrbitSpin 9.2s linear infinite; }

  .pet-stage[data-beat="running"] .pet-buddy-btn { transform: translate(2px, -14px); }
  .pet-stage[data-beat="running"] .bf-wrap { animation: hjBuddyType 0.50s ease-in-out infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="running"] .bf-wrap,
  .pet-stage[data-persona="helium"][data-beat="running"] .bf-wrap { animation: hjBuddyType 0.38s ease-in-out infinite; }
  .pet-stage[data-persona="carbon"][data-beat="running"] .bf-wrap,
  .pet-stage[data-persona="opus"][data-beat="running"] .bf-wrap { animation: hjBuddySteadyWork 1.85s ease-in-out infinite; }
  .pet-stage[data-beat="running"] .pet-buddy-svg { transform: rotate(7deg); }

  .pet-stage[data-beat="bg_tasks"] .pet-buddy-btn { transform: translate(2px, -12px); }
  .pet-stage[data-beat="bg_tasks"] .bf-wrap { animation: hjBuddyType 0.62s ease-in-out infinite; }
  .pet-stage[data-persona="carbon"][data-beat="bg_tasks"] .bf-wrap,
  .pet-stage[data-persona="opus"][data-beat="bg_tasks"] .bf-wrap { animation: hjBuddySteadyWork 2.1s ease-in-out infinite; }
  .pet-stage[data-beat="bg_tasks"] .bf-twinkles i { animation-duration: 2.0s; }

  .pet-stage[data-beat="happy"] .pet-buddy-btn,
  .pet-stage[data-beat="greet"] .pet-buddy-btn { transform: translate(0px, -22px); }
  .pet-stage[data-beat="happy"] .bf-wrap,
  .pet-stage[data-beat="greet"] .bf-wrap { animation: hjBuddyGreet 1.3s ease-in-out infinite; }
  .pet-stage[data-beat="goal"] .pet-buddy-btn { transform: translate(2px, -24px); }
  .pet-stage[data-beat="goal"] .bf-wrap { animation: hjBuddyGoal 1.7s ease-in-out infinite; }
  .pet-stage[data-beat="goal"] .bf-inner-facet { animation-duration: 1.5s; }
  .pet-stage[data-beat="compacting"] .pet-buddy-btn { transform: translate(2px, -14px); }
  .pet-stage[data-beat="compacting"] .bf-wrap { animation: hjBuddyCompact 1.15s ease-in-out infinite; }
  .pet-stage[data-beat="summoning"] .pet-buddy-btn { transform: translate(3px, -30px); }
  .pet-stage[data-beat="summoning"] .bf-wrap { animation: hjBuddySummon 1.25s ease-in-out infinite; }
  .pet-stage[data-beat="handoff_commander"] .bf-wrap,
  .pet-stage[data-beat="handoff_executor"] .bf-wrap { animation: hjBuddyHandoff 0.95s cubic-bezier(0.22, 1, 0.36, 1) infinite; }

  .pet-stage[data-beat] .pet-buddy-btn.mood-orbit,
  .pet-stage[data-beat] .pet-buddy-btn.duet-active {
    transform: translate(0px, 0px) !important;
  }

  .buddy-ring {
    display: none !important;
  }
  .pet-buddy-btn.duet-glint .bf-glint {
    animation: hjGlintBurst 0.85s ease-out 1;
  }
  .pet-buddy-btn.duet-active.is-claude .bf-claude-spokes {
    animation: hjOrbitSpin 2.8s linear infinite;
  }
  .pet-buddy-btn.spinning .bf-wrap {
    animation: hjMagicSpin 0.68s cubic-bezier(0.22, 1, 0.36, 1) 1;
  }
  .pet-buddy-btn.bubble-muted .pet-buddy-svg {
    opacity: 0.80;
  }

  .pet-stage[data-mood="error"] .bf-wrap,
  .pet-stage[data-mood="surprised"] .bf-wrap {
    animation: hjBuddyStartle 1.35s ease-in-out infinite;
  }
  .pet-stage[data-persona="opus"][data-mood="error"] .bf-wrap,
  .pet-stage[data-persona="sonnet"][data-mood="error"] .bf-wrap,
  .pet-stage[data-persona="opus"][data-mood="surprised"] .bf-wrap,
  .pet-stage[data-persona="sonnet"][data-mood="surprised"] .bf-wrap {
    animation: hjBuddyClaudeAlert 1.55s ease-in-out infinite;
  }
  .pet-stage[data-mood="quota_warn"] .bf-wrap {
    animation: hjBuddyWarn 2.2s ease-in-out infinite;
  }
  .pet-stage[data-mood="error"] .pet-buddy-svg,
  .pet-stage[data-mood="quota_warn"] .pet-buddy-svg {
    animation: hjWarnPulse 1.6s ease-in-out infinite;
  }
  .pet-stage[data-mood="sleepy"] .pet-buddy-btn { opacity: 0.78; }
  .pet-stage[data-mood="sleepy"]:not(:hover) .bf-wrap,
  .pet-stage[data-mood="sleepy"]:not(:hover) .bf-carrier,
  .pet-stage[data-mood="sleepy"]:not(:hover) .pet-buddy-svg,
  .pet-stage[data-mood="sleepy"]:not(:hover) .bf-inner-facet,
  .pet-stage[data-mood="sleepy"]:not(:hover) .bf-claude-spokes,
  .pet-stage[data-mood="sleepy"]:not(:hover) .bf-eyes-normal,
  .pet-stage[data-mood="sleepy"]:not(:hover) .bf-twinkles i {
    animation-play-state: paused;
  }

  /* Starlight burst sparks & shy Easter-egg heart */
  .buddy-sparks { position: absolute; inset: 0; pointer-events: none; }
  .buddy-sparks i {
    position: absolute;
    left: 50%; top: 50%;
    font-style: normal;
    font-size: 9px;
    color: #F6C177;
    opacity: 0;
    transform: translate(-50%, -50%);
  }
  .buddy-sparks i:nth-child(2) { color: #C4A7FF; font-size: 8px; }
  .buddy-sparks i:nth-child(3) { color: #60A5FA; font-size: 8px; }
  .buddy-sparks i:nth-child(4) { color: #8EEAC5; font-size: 9px; }
  .buddy-sparks i:nth-child(5) { color: #F472B6; font-size: 7.5px; }
  .buddy-sparks i:nth-child(6) { color: #FDE68A; font-size: 8px; }
  .pet-buddy-btn.is-claude .buddy-sparks i:nth-child(1) { color: #D97757; }
  .pet-buddy-btn.is-claude .buddy-sparks i:nth-child(2) { color: #EA9672; }
  .pet-buddy-btn.is-claude .buddy-sparks i:nth-child(3) { color: #F6C177; }
  .pet-buddy-btn.is-claude .buddy-sparks i:nth-child(4) { color: #FDE68A; }
  .pet-buddy-btn.is-claude .buddy-sparks i:nth-child(5) { color: #FDA4AF; }
  .pet-buddy-btn.is-claude .buddy-sparks i:nth-child(6) { color: #C25A39; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(1) { animation: hjBurstTL 0.68s ease-out 1; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(2) { animation: hjBurstTR 0.68s ease-out 1; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(3) { animation: hjBurstBL 0.68s ease-out 1; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(4) { animation: hjBurstBR 0.68s ease-out 1; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(5) { animation: hjBurstT 0.72s ease-out 1; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(6) { animation: hjBurstR 0.72s ease-out 1; }

  .buddy-heart {
    position: absolute;
    top: -4px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 13px;
    color: #F472B6;
    opacity: 0;
    pointer-events: none;
  }
  .pet-buddy-btn.shy .buddy-heart {
    animation: hjSparkUp 0.9s ease-out 1;
  }

  .buddy-toast {
    position: absolute;
    bottom: 56px;
    right: -28px;
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(20, 22, 44, 0.90);
    border: 1px solid rgba(246, 193, 119, 0.45);
    color: #FEF3C7;
    font-size: 9.5px;
    font-weight: 600;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transform: translateY(6px) scale(0.76);
    transition: opacity 0.20s ease, transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
    box-shadow: 0 4px 12px rgba(6, 7, 18, 0.45);
  }
  .pet-buddy-btn.show-toast .buddy-toast {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  .pet-stage[data-theme="light"] .buddy-toast {
    background: rgba(255, 255, 255, 0.94);
    border-color: rgba(180, 83, 9, 0.32);
    color: #92400E;
  }

  /* Soft mood micro-FX */
  .pet-fx {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 6;
  }
  .fx-item {
    position: absolute;
    font-weight: 700;
    opacity: 0;
    pointer-events: none;
  }
  .fx-code-1 { left: calc(50% + 36px); bottom: 104px; color: #8EEAC5; font-size: 11px; font-family: ui-monospace, SFMono-Regular, monospace; }
  .fx-code-2 { left: calc(50% - 58px); bottom: 84px;  color: #60A5FA; font-size: 11px; font-family: ui-monospace, SFMono-Regular, monospace; }
  .fx-q      { left: calc(50% + 34px); bottom: 108px; color: #C4A7FF; font-size: 16px; }
  .fx-star-1 { left: calc(50% - 52px); bottom: 96px;  color: #F6C177; font-size: 13px; }
  .fx-star-2 { left: calc(50% + 38px); bottom: 102px; color: #F472B6; font-size: 12px; }
  .fx-zzz-1  { left: calc(50% + 30px); bottom: 88px;  color: #C4B5FD; font-size: 13px; }
  .fx-zzz-2  { left: calc(50% + 42px); bottom: 106px; color: #93C5FD; font-size: 10px; }
  .fx-sweat  { left: calc(50% + 32px); bottom: 104px; color: #7DD3FC; font-size: 13px; }
  /* Ninja Shadow Clone Summoning FX: floor magic seal + flanking anime smoke puffs + sparks */
  .fx-seal-floor {
    display: none !important;
  }
  .fx-poof {
    position: absolute;
    width: 26px;
    height: 20px;
    border-radius: 999px;
    background: radial-gradient(circle, rgba(248, 250, 255, 0.94), rgba(203, 213, 255, 0.62));
    box-shadow: -8px 4px 0 -2px rgba(240, 244, 255, 0.80), 9px 3px 0 -3px rgba(212, 218, 255, 0.74);
    opacity: 0;
    backface-visibility: hidden;
    pointer-events: none;
  }
  .fx-poof-l { left: calc(50% - 62px); bottom: 38px; }
  .fx-poof-r { left: calc(50% + 36px); bottom: 38px; }
  .fx-ghost {
    display: none;
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 120px;
    height: 120px;
    margin-left: -60px;
    object-fit: contain;
    opacity: 0;
    pointer-events: none;
    backface-visibility: hidden;
    filter: brightness(1.18) saturate(0.72) drop-shadow(0 0 10px rgba(56, 189, 248, 0.92));
    z-index: 2;
    -webkit-user-drag: none;
  }
  /* Never show clone ghosts during hand-seal — clones ONLY materialize after seal ends with ninja smoke! */
  .pet-stage[data-beat="summoning"] .fx-ghost { display: none; }

  /* Cozy Suitcase Packing FX (delicate warm effort dashes -> golden clasp snap + musical note!) */
  .fx-pack-effort {
    position: absolute;
    left: calc(50% + 26px);
    bottom: 102px;
    width: 16px;
    height: 10px;
    opacity: 0;
    pointer-events: none;
  }
  .fx-pack-effort::before,
  .fx-pack-effort::after {
    content: "";
    position: absolute;
    width: 7px;
    height: 2px;
    border-radius: 2px;
    background: #F6C177;
  }
  .fx-pack-effort::before { left: 0; top: 5px; transform: rotate(32deg); }
  .fx-pack-effort::after  { right: 0; top: 1px; transform: rotate(-28deg); }
  .fx-pack-snap {
    position: absolute;
    left: 50%;
    bottom: 32px;
    width: 18px;
    height: 18px;
    line-height: 18px;
    text-align: center;
    margin-left: -9px;
    font-size: 18px;
    color: #FDE047;
    text-shadow: 0 0 12px rgba(246, 193, 119, 0.95);
    opacity: 0;
    pointer-events: none;
  }
  .fx-pack-note {
    position: absolute;
    left: calc(50% - 44px);
    bottom: 92px;
    color: #F6C177;
    font-size: 13px;
    font-weight: 700;
    opacity: 0;
    pointer-events: none;
  }

  /* Eliza-inspired rising vertical starlight streaks beneath celebratory jumps */
  .fx-streak {
    position: absolute;
    bottom: 6px;
    width: 2.2px;
    height: 24px;
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(246, 193, 119, 0.65), transparent);
    opacity: 0;
    pointer-events: none;
  }
  .fx-streak-1 { left: calc(50% - 44px); height: 22px; background: linear-gradient(180deg, #DBEAFE, #4285F4, transparent); }
  .fx-streak-2 { left: calc(50% - 22px); height: 30px; background: linear-gradient(180deg, #FEF3C7, #FBBC04, transparent); }
  .fx-streak-3 { left: calc(50% + 2px);  height: 26px; background: linear-gradient(180deg, #DCFCE7, #34A853, transparent); }
  .fx-streak-4 { left: calc(50% + 24px); height: 32px; background: linear-gradient(180deg, #FEE2E2, #EA4335, transparent); }
  .fx-streak-5 { left: calc(50% + 44px); height: 20px; background: linear-gradient(180deg, #EDE9FE, #8B7CFF, transparent); }

  .pet-stage[data-beat="idle-cheer"] .pet-actor { animation: hjGentleHop calc(var(--idle-dur, 3.4s) * 0.34) ease-in-out infinite; }
  .pet-stage[data-beat="idle-cheer"] .fx-star-1 { animation: hjSparkUp calc(var(--idle-dur, 3.4s) * 0.42) ease-out infinite; }
  .pet-stage[data-beat="idle-read"] .fx-star-1 { animation: hjSparkUp var(--read-dur, 1.45s) ease-out infinite; }

  .pet-stage[data-beat="greet"] .fx-star-1 { animation: hjSparkUp calc(var(--idle-dur, 3.4s) * 0.55) ease-out infinite; }
  .pet-stage[data-beat="happy"] .pet-actor { animation: hjGentleHop calc(var(--bg-dur, 0.9s) * 1.2) ease-in-out 1; }
  .pet-stage[data-beat="happy"] .fx-star-1 { animation: hjSparkUp calc(var(--bg-dur, 0.9s) * 1.35) ease-out infinite; }
  /* Working shares steady grounded-table crank animation with running (zero flicker!) */

  .pet-stage[data-beat="coding"] .fx-code-1 { animation: hjSparkUp var(--code-beat, 1.4s) ease-out infinite; }
  .pet-stage[data-beat="coding"] .fx-code-2 { animation: hjSparkUp var(--code-beat, 1.4s) ease-out calc(var(--code-beat, 1.4s) * 0.42) infinite; }

  .fx-skid-dust {
    position: absolute;
    left: 50%;
    bottom: 6px;
    width: 8px;
    height: 8px;
    margin-left: -4px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(248, 250, 255, 0.92) 0%, rgba(196, 181, 253, 0.48) 65%, transparent 100%);
    pointer-events: none;
    z-index: 4;
    animation: hjSkidDust 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  @keyframes hjSkidDust {
    0%   { opacity: 0.92; transform: translate(var(--dx0, 0px), var(--dy0, 0px)) scale(0.75); }
    100% { opacity: 0; transform: translate(var(--dx1, 14px), var(--dy1, -10px)) scale(1.65); }
  }

  /* Thinking: turbo = overheating brain struggle | sage = calm • • ? | titan = serene deep meditation */
  .pet-stage[data-beat="thinking"] .fx-q { animation: hjFloatBob 1.7s ease-in-out infinite; opacity: 1; }
  .pet-stage[data-beat="thinking"] .fx-think-dot-1 { animation: hjThinkDot 1.7s ease-in-out 0.1s infinite; }
  .pet-stage[data-beat="thinking"] .fx-think-dot-2 { animation: hjThinkDot 1.7s ease-in-out 0.32s infinite; }

  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .fx-think-dot-1,
  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .fx-think-dot-2 { opacity: 0 !important; animation: none; }
  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .fx-q { color: #FB7185; animation: hjThinkQStress 0.95s ease-in-out infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .fx-tangle { opacity: 1; animation: hjTangleSpin 1.45s linear infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .fx-brain-steam-1 { animation: hjBrainSteam 1.25s ease-out infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .fx-brain-steam-2 { animation: hjBrainSteam 1.25s ease-out 0.55s infinite; }
  .pet-stage[data-persona="hydrogen"][data-beat="thinking"] .fx-sweat { opacity: 1; animation: hjSweatDrop 1.30s ease-in infinite; }

  .pet-stage[data-persona="sonnet"][data-beat="thinking"] .fx-q { color: #FDBA74; animation: hjFloatBob 1.45s ease-in-out infinite; }
  .pet-stage[data-persona="sonnet"][data-beat="thinking"] .fx-think-dot { background: #F6C177; box-shadow: 0 0 7px rgba(246, 193, 119, 0.85); }
  .pet-stage[data-persona="sonnet"][data-beat="thinking"] .fx-think-dot-1 { animation: hjThinkDot 1.35s ease-in-out 0.08s infinite; }
  .pet-stage[data-persona="sonnet"][data-beat="thinking"] .fx-think-dot-2 { animation: hjThinkDot 1.35s ease-in-out 0.26s infinite; }
  .pet-stage[data-persona="sonnet"][data-beat="thinking"] .fx-deep-mote-1 { animation: hjDeepMote 2.2s ease-in-out infinite; }

  .pet-stage[data-persona="helium"][data-beat="thinking"] .fx-q { color: #6EE7B7; animation: hjFloatBob 1.3s ease-in-out infinite; }
  .pet-stage[data-persona="helium"][data-beat="thinking"] .fx-think-dot { background: #38BDF8; box-shadow: 0 0 7px rgba(56, 189, 248, 0.85); }
  .pet-stage[data-persona="helium"][data-beat="thinking"] .fx-think-dot-1 { animation: hjThinkDot 1.2s ease-in-out 0.06s infinite; }
  .pet-stage[data-persona="helium"][data-beat="thinking"] .fx-think-dot-2 { animation: hjThinkDot 1.2s ease-in-out 0.22s infinite; }

  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-deep-mote-1 { animation: hjDeepMote 3.2s ease-in-out infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-deep-mote-2 { animation: hjDeepMote 3.6s ease-in-out 1.4s infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-q { color: #F6C177; animation: hjFloatBob 3.4s ease-in-out infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-think-dot { background: #F6C177; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-think-dot-1 { animation: hjThinkDot 3.4s ease-in-out 0.2s infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-think-dot-2 { animation: hjThinkDot 3.4s ease-in-out 0.85s infinite; }

  .fx-tangle {
    position: absolute;
    left: calc(50% + 22px);
    bottom: 106px;
    width: 22px;
    height: 22px;
    opacity: 0;
    pointer-events: none;
    z-index: 8;
    filter: drop-shadow(0 0 5px rgba(251, 113, 133, 0.55));
  }
  .fx-brain-steam {
    position: absolute;
    bottom: 118px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 244, 246, 0.96), rgba(253, 164, 175, 0.62));
    border: 1px solid rgba(42, 37, 80, 0.20);
    opacity: 0;
    pointer-events: none;
    z-index: 8;
  }
  .fx-brain-steam-1 { left: calc(50% - 14px); }
  .fx-brain-steam-2 { left: calc(50% + 8px); width: 7.5px; height: 7.5px; }
  .fx-meditate-halo {
    display: none !important;
  }
  .fx-deep-mote {
    position: absolute;
    font-size: 9px;
    color: #FDE68A;
    text-shadow: 0 0 8px rgba(246, 193, 119, 0.95);
    opacity: 0;
    pointer-events: none;
    z-index: 6;
  }
  .fx-deep-mote-1 { left: calc(50% - 46px); bottom: 52px; }
  .fx-deep-mote-2 { left: calc(50% + 36px); bottom: 70px; font-size: 8px; color: #C4B5FD; }

  .fx-think-dot {
    position: absolute;
    border-radius: 50%;
    background: #A78BFA;
    border: 1px solid rgba(255, 255, 255, 0.72);
    box-shadow: 0 0 7px rgba(139, 124, 255, 0.9);
    opacity: 0;
    pointer-events: none;
  }
  .fx-think-dot-1 { left: calc(50% + 20px); bottom: 94px; width: 4.5px; height: 4.5px; }
  .fx-think-dot-2 { left: calc(50% + 27px); bottom: 102px; width: 5.5px; height: 5.5px; }

  /* Reading: real Flow hand-drawn page-flip sprite pair (read1/read2), temperament-paced */
  .pet-stage[data-beat="reading"] .fx-star-1 { animation: hjSparkUp var(--read-dur, 1.25s) ease-out infinite; }

  /* Running Task: star-core wheel / astrolabe spark accents (legacy sewing-machine steam puffs retired) */
  .fx-crank-puff {
    display: none;
  }
  .fx-crank-spark {
    position: absolute;
    left: calc(50% + 34px);
    bottom: 64px;
    font-size: 10px;
    color: #FDE047;
    text-shadow: 0 0 8px rgba(246, 193, 119, 0.95);
    opacity: 0;
    pointer-events: none;
    z-index: 7;
  }
  .fx-crank-spark-2 {
    position: absolute;
    left: calc(50% + 42px);
    bottom: 82px;
    font-size: 9px;
    color: #FB923C;
    opacity: 0;
    pointer-events: none;
    z-index: 7;
  }
  .pet-stage[data-temperament="turbo"][data-beat="running"] .fx-crank-spark-2 { animation: hjSparkUp 0.45s ease-out 0.18s infinite; }
  .pet-stage[data-beat="running"] .fx-crank-spark,
  .pet-stage[data-beat="working"] .fx-crank-spark { animation: hjSparkUp calc(var(--task-beat, 0.88s) * 1.1) ease-out infinite; }

  /* Celebrate jump is driven by phase-locked 60fps rAF startCelebrateJump (crouch -> push-off -> tucked jump -> land) */
  .pet-stage[data-beat="celebrate"] .fx-star-1 { animation: hjSparkUp 1.15s ease-out infinite; }
  .pet-stage[data-beat="celebrate"] .fx-star-2 { animation: hjSparkUp 1.25s ease-out 0.35s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-1 { animation: hjStreakUp 0.95s ease-out 0.04s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-2 { animation: hjStreakUp 0.95s ease-out 0.16s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-3 { animation: hjStreakUp 0.95s ease-out 0.08s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-4 { animation: hjStreakUp 0.95s ease-out 0.22s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-5 { animation: hjStreakUp 0.95s ease-out 0.12s infinite; }

  .pet-stage[data-beat="error"] .fx-sweat { animation: hjSweatDrop calc(var(--err-dur, 2.4s) * 0.58) ease-in infinite; opacity: 1; }
  .pet-stage[data-beat="quota_warn"] .fx-sweat { animation: hjSweatDrop calc(var(--err-dur, 2.4s) * 0.95) ease-in infinite; opacity: 0.72; }

  .pet-stage[data-beat="sleepy"] .fx-zzz-1 { animation: hjZzz calc(var(--sleep-dur, 4.8s) * 0.62) ease-in-out infinite; }
  .pet-stage[data-beat="sleepy"] .fx-zzz-2 { animation: hjZzz calc(var(--sleep-dur, 4.8s) * 0.62) ease-in-out calc(var(--sleep-dur, 4.8s) * 0.24) infinite; }

  .pet-stage[data-beat="compacting"] .fx-pack-effort { animation: hjPackEffort var(--compact-dur, 1.36s) ease-out infinite; }
  .pet-stage[data-beat="compacting"] .fx-pack-snap { animation: hjPackSnap var(--compact-dur, 1.36s) ease-out infinite; }
  .pet-stage[data-beat="compacting"] .fx-pack-note { animation: hjPackNote var(--compact-dur, 1.36s) ease-out infinite; }

  .pet-stage[data-beat="summoning"] .fx-seal-floor { display: none; }
  .pet-stage[data-beat="summoning"] .fx-poof-l { animation: hjNinjaPoofL calc(var(--summon-dur, 0.76s) * 2.0) cubic-bezier(0.16, 1, 0.3, 1) infinite; }
  .pet-stage[data-beat="summoning"] .fx-poof-r { animation: hjNinjaPoofR calc(var(--summon-dur, 0.76s) * 2.0) cubic-bezier(0.16, 1, 0.3, 1) 0.08s infinite; }
  .pet-stage[data-beat="summoning"] .fx-ghost-l { animation: hjGhostSplitL calc(var(--summon-dur, 0.76s) * 2.0) cubic-bezier(0.16, 1, 0.3, 1) infinite; }
  .pet-stage[data-beat="summoning"] .fx-ghost-r { animation: hjGhostSplitR calc(var(--summon-dur, 0.76s) * 2.0) cubic-bezier(0.16, 1, 0.3, 1) infinite; }

  .pet-stage[data-beat="bg_tasks"] .fx-star-1 { animation: hjSparkUp calc(var(--bg-dur, 1.6s) * 1.1) ease-out infinite; }

  .pet-stage[data-beat="drawing"] .fx-paint-arc { opacity: 1; }
  .pet-stage[data-beat="drawing"] .fx-paint-arc .draw-stroke { animation: hjPaintStroke var(--draw-dur, 1.2s) ease-in-out infinite; }
  .pet-stage[data-beat="drawing"] .fx-paint-dot-1 { animation: hjSparkUp calc(var(--draw-dur, 1.2s) * 1.1) ease-out infinite; }
  .pet-stage[data-beat="drawing"] .fx-paint-dot-2 { animation: hjSparkUp calc(var(--draw-dur, 1.2s) * 1.25) ease-out calc(var(--draw-dur, 1.2s) * 0.28) infinite; }
  .pet-stage[data-beat="drawing"] .fx-paint-dot-3 { animation: hjSparkUp calc(var(--draw-dur, 1.2s) * 1.15) ease-out calc(var(--draw-dur, 1.2s) * 0.56) infinite; }
  /* Nano Banana: floating 4-point star flies into her hand and morphs into the yellow banana brush (Gemini only)! */
  .pet-stage[data-beat="drawing"]:not([data-persona="opus"]):not([data-persona="sonnet"]) .pet-buddy-btn .pet-buddy-svg {
    transform: translate(-34px, 10px) scale(0.28) rotate(-35deg);
    opacity: 0.08;
    filter: none;
    transition: transform 0.36s cubic-bezier(0.34, 1.4, 0.64, 1), opacity 0.3s ease;
  }
  .pet-stage[data-beat="drawing"][data-persona="opus"] .pet-buddy-btn .bf-wrap,
  .pet-stage[data-beat="drawing"][data-persona="sonnet"] .pet-buddy-btn .bf-wrap {
    animation: hjBuddyPaint 1.6s ease-in-out infinite;
  }
  .pet-stage[data-beat="drawing"][data-persona="opus"] .pet-buddy-btn .bf-claude-spokes,
  .pet-stage[data-beat="drawing"][data-persona="sonnet"] .pet-buddy-btn .bf-claude-spokes {
    animation: hjOrbitSpin 4.8s linear infinite;
  }

  /* Subtle facing flip helper */
  .pet-actor.flip .pet-img { transform: scaleX(-1); }

  /* =========================================================
     Frosted Starlight Perch — Clean Symmetrical Quota HUD
     ========================================================= */
  .perch {
    position: relative;
    width: 192px;
    height: 32px;
    margin-top: -10px;
    border-radius: 12px;
    background: linear-gradient(180deg, rgba(26, 29, 56, 0.94), rgba(18, 20, 40, 0.96));
    border: 1px solid var(--p-border);
    box-shadow: 0 8px 20px rgba(6, 7, 18, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.10);
    display: grid;
    grid-template-columns: 1fr 1px 1fr 1px 1fr;
    align-items: center;
    overflow: visible;
    z-index: 6;
    cursor: pointer;
    pointer-events: auto;
    transform: translateZ(0);
    backface-visibility: hidden;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .perch:hover,
  .pet-stage.cache-hover-perch .perch {
    border-color: color-mix(in srgb, var(--p-accent) 72%, #FFFFFF 22%);
    box-shadow: 0 10px 22px rgba(6, 7, 18, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.14);
  }
  .pet-stage.cache-hover-perch:not(.show-card) .perch,
  .pet-stage:not(.native-host):not(.show-card) .perch:has(#perchCacheCell:hover) {
    z-index: 40;
  }
  .pet-stage.is-dragging .perch {
    cursor: grabbing;
    border-color: var(--p-accent2);
    box-shadow: 0 12px 26px rgba(6, 7, 18, 0.54), inset 0 1px 0 rgba(255, 255, 255, 0.18);
  }
  .pet-stage[data-theme="light"] .perch {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.97), color-mix(in srgb, var(--t-bg) 95%, #FFFFFF));
    border-color: color-mix(in srgb, var(--t-primary) 34%, transparent);
    box-shadow: 0 8px 20px rgba(60, 65, 110, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.92);
  }
  .pet-stage[data-theme="light"] .perch:hover {
    border-color: color-mix(in srgb, var(--t-primary) 72%, transparent);
    box-shadow: 0 10px 22px rgba(60, 65, 110, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.96);
  }
  .pet-stage[data-theme="dark"] .perch {
    background: linear-gradient(180deg, color-mix(in srgb, var(--t-bg) 88%, rgba(28, 31, 60, 0.95)), color-mix(in srgb, var(--t-bg) 92%, rgba(16, 18, 38, 0.96)));
    border-color: color-mix(in srgb, var(--p-accent) 42%, transparent);
  }
  /* Hair-thin top Context Aura strip clipped neatly inside rounded top edge */
  .ctx-aura {
    position: absolute;
    top: 0; left: 10px; right: 10px;
    height: 2px;
    border-radius: 999px;
    background: rgba(139, 124, 255, 0.14);
    overflow: hidden;
    pointer-events: none;
  }
  .ctx-aura > i {
    display: block;
    height: 100%;
    width: 0%;
    background: linear-gradient(90deg, #8B7CFF, #60A5FA);
    transition: width 0.55s ease, background 0.3s ease;
  }

  .perch-sep {
    width: 1px;
    height: 14px;
    background: rgba(184, 174, 255, 0.22);
  }
  .pet-stage[data-theme="light"] .perch-sep {
    background: rgba(109, 92, 231, 0.18);
  }

  .q-cell {
    position: relative;
    height: 100%;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2.5px;
    padding: 0 3px;
    font-size: 10px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    color: #E8EAF6;
  }
  .pet-stage[data-theme="light"] .q-cell { color: #1E2242; }
  .q-dot {
    width: 4.5px;
    height: 4.5px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .q-dot.gold { background: #F6C177; box-shadow: 0 0 6px rgba(246, 193, 119, 0.7); }
  .q-dot.blue { background: #60A5FA; box-shadow: 0 0 6px rgba(96, 165, 250, 0.7); }
  .q-dot.mint { background: #34D399; box-shadow: 0 0 6px rgba(52, 211, 153, 0.72); }
  .q-dot.warn { background: #F6C177; box-shadow: 0 0 6px rgba(246, 193, 119, 0.75); }
  .q-dot.dim  { background: #64748B; opacity: 0.55; }
  .q-dot.low  { background: #FB7185; box-shadow: 0 0 8px rgba(251, 113, 133, 0.9); }
  .q-lbl { color: #949CC2; font-size: 8.5px; font-weight: 500; }
  .pet-stage[data-theme="light"] .q-lbl { color: #64748B; }
  .q-num { font-weight: 700; font-size: 10px; letter-spacing: -0.2px; }
  .q-num.low { color: #FB7185; }
  .pet-stage[data-theme="light"] .q-num.low { color: #E11D48; }
  .q-meter {
    position: absolute;
    left: 5px; right: 5px; bottom: 2px;
    height: 2px;
    border-radius: 999px;
    background: rgba(148, 156, 194, 0.14);
    overflow: hidden;
  }
  .q-meter.q-meter-cache {
    overflow: visible;
  }
  .q-cell:first-child .q-meter { left: 9px; }
  .q-cell:last-child .q-meter { right: 9px; }

  /* Custom frosted cache-hit hover popovers (work in macOS NonActivatingPanel & Stage WebView) */
  .cache-tip {
    position: absolute;
    box-sizing: border-box;
    padding: 6px 8px;
    border-radius: 10px;
    background: linear-gradient(180deg, rgba(24, 27, 52, 0.98), rgba(16, 18, 36, 0.99));
    border: 1px solid rgba(52, 211, 153, 0.44);
    box-shadow: 0 12px 26px rgba(6, 7, 18, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    color: #E8EAF6;
    font-size: 9.2px;
    line-height: 1.38;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transform: translateY(4px) scale(0.96);
    transition: opacity 0.16s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
    z-index: 45;
  }
  .pet-stage[data-theme="light"] .cache-tip {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.99), rgba(245, 247, 255, 0.98));
    border-color: rgba(5, 150, 105, 0.34);
    box-shadow: 0 10px 24px rgba(60, 65, 110, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.95);
    color: #1E2242;
  }
  .cache-tip-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    font-weight: 700;
    font-size: 9.2px;
    padding-bottom: 3px;
    margin-bottom: 3px;
    border-bottom: 1px solid rgba(167, 155, 255, 0.18);
  }
  .pet-stage[data-theme="light"] .cache-tip-head { border-bottom-color: rgba(109, 92, 231, 0.14); }
  .cache-tip-calls { font-weight: 500; color: #949CC2; font-size: 8.6px; }
  .pet-stage[data-theme="light"] .cache-tip-calls { color: #64748B; }
  .cache-tip-row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px;
    padding: 1px 0;
  }
  .cache-tip-k { color: #949CC2; font-size: 8.8px; }
  .pet-stage[data-theme="light"] .cache-tip-k { color: #64748B; }
  .cache-tip-tok { text-align: right; color: #CBD5E1; font-size: 8.8px; }
  .pet-stage[data-theme="light"] .cache-tip-tok { color: #334155; }
  .cache-tip-pct { font-weight: 700; text-align: right; min-width: 26px; color: #6EE7B7; }
  .cache-tip-pct.warn { color: #F6C177; }
  .cache-tip-pct.low { color: #FB7185; }
  .cache-tip-pct.dim { color: #949CC2; font-weight: 500; }
  .pet-stage[data-theme="light"] .cache-tip-pct { color: #059669; }
  .pet-stage[data-theme="light"] .cache-tip-pct.warn { color: #B45309; }
  .pet-stage[data-theme="light"] .cache-tip-pct.low { color: #E11D48; }
  .pet-stage[data-theme="light"] .cache-tip-pct.dim { color: #64748B; }
  .cache-tip-empty { color: #949CC2; font-size: 8.8px; padding: 1px 0; }
  .pet-stage[data-theme="light"] .cache-tip-empty { color: #64748B; }
  .cache-tip-models {
    margin-top: 4px;
    padding-top: 4px;
    border-top: 1px solid rgba(167, 155, 255, 0.16);
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-height: 152px;
    overflow-y: auto;
  }
  .pet-stage[data-theme="light"] .cache-tip-models { border-top-color: rgba(109, 92, 231, 0.14); }
  .cache-tip-m { display: flex; flex-direction: column; gap: 1px; }
  .cache-tip-m-top {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px;
  }
  .cache-tip-m-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    flex-shrink: 0;
    box-shadow: 0 0 0 0.5px rgba(148, 156, 194, 0.45);
  }
  .cache-tip-m-id {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 8.2px;
    font-weight: 600;
    letter-spacing: -0.2px;
    color: #E8EAF6;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pet-stage[data-theme="light"] .cache-tip-m-id { color: #1E2242; }
  .cache-tip-m-sub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-left: 9px;
    font-size: 7.9px;
    color: #949CC2;
  }
  .pet-stage[data-theme="light"] .cache-tip-m-sub { color: #64748B; }
  .cache-tip-m-last { font-weight: 600; color: #6EE7B7; }
  .cache-tip-m-last.warn { color: #F6C177; }
  .cache-tip-m-last.low { color: #FB7185; }
  .pet-stage[data-theme="light"] .cache-tip-m-last { color: #059669; }
  .pet-stage[data-theme="light"] .cache-tip-m-last.warn { color: #B45309; }
  .pet-stage[data-theme="light"] .cache-tip-m-last.low { color: #E11D48; }

  .perch-cache-tip {
    right: -21px;
    top: calc(100% + 7px);
    bottom: auto;
    width: 232px;
    transform: translateX(var(--card-shift-x, 0px)) translateY(-4px) scale(0.96);
  }
  .pet-stage.tip-above .perch-cache-tip {
    top: auto;
    bottom: 160px;
    transform: translateX(var(--card-shift-x, 0px)) translateY(4px) scale(0.96);
  }
  .pet-stage.tip-above:not(.collapsed).has-clones .perch-cache-tip,
  .pet-stage.tip-above:not(.collapsed).has-goal .perch-cache-tip {
    bottom: 176px;
  }
  .pet-stage.tip-above:not(.collapsed).has-bg-tasks .perch-cache-tip {
    bottom: calc(var(--bg-bubble-bottom, 175px) + 2px);
  }
  .pet-stage.tip-above:not(.collapsed).has-bubble .perch-cache-tip {
    bottom: calc(160px + var(--bubble-h, 24px));
  }
  .pet-stage.tip-above:not(.collapsed).has-clones.has-bubble .perch-cache-tip,
  .pet-stage.tip-above:not(.collapsed).has-goal.has-bubble .perch-cache-tip {
    bottom: calc(182px + var(--bubble-h, 24px));
  }
  .pet-stage.tip-above:not(.collapsed).has-bg-tasks.has-bubble .perch-cache-tip {
    bottom: calc(var(--bg-bubble-bottom, 175px) + var(--bubble-h, 24px) + 8px);
  }
  .pet-stage:not(.native-host):not(.show-card):not(.is-dragging):not(.collapsed) #perchCacheCell:hover .perch-cache-tip,
  .pet-stage.cache-hover-perch:not(.show-card):not(.is-dragging):not(.collapsed) .perch-cache-tip {
    opacity: 1;
    transform: translateX(var(--card-shift-x, 0px)) translateY(0) scale(1);
  }
  .hc-cache-wrap { position: relative; }
  .hc-cache-tip {
    left: -4px;
    right: -4px;
    top: 26px;
    transform: translateY(-4px) scale(0.96);
  }
  .hc-cache-tip .cache-tip-models {
    max-height: 122px;
  }
  .pet-stage:not(.native-host) .hc-cache-wrap:hover .hc-cache-tip,
  .pet-stage.show-card.cache-hover-card .hc-cache-tip {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  .hc-cache-models {
    display: none;
    flex-direction: column;
    gap: 2px;
    margin: -1px 0 4px;
    padding: 3px 5px;
    border-radius: 7px;
    background: rgba(15, 17, 34, 0.42);
    border: 1px solid rgba(167, 155, 255, 0.12);
    max-height: 82px;
    overflow-y: auto;
  }
  .hc-cache-models.show { display: flex; }
  .pet-stage[data-theme="light"] .hc-cache-models {
    background: rgba(109, 92, 231, 0.05);
    border-color: rgba(109, 92, 231, 0.14);
  }
  .hc-cm-row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 4px;
    font-size: 8px;
    line-height: 1.28;
    font-variant-numeric: tabular-nums;
  }
  .hc-cm-dot {
    width: 4.5px;
    height: 4.5px;
    border-radius: 50%;
    flex-shrink: 0;
    box-shadow: 0 0 0 0.5px rgba(148, 156, 194, 0.45);
  }
  .hc-cm-id {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 7.9px;
    letter-spacing: -0.22px;
    color: #CBD5E1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pet-stage[data-theme="light"] .hc-cm-id { color: #334155; }
  .hc-cm-calls { color: #949CC2; font-size: 7.8px; white-space: nowrap; }
  .pet-stage[data-theme="light"] .hc-cm-calls { color: #64748B; }
  .hc-cm-pct { font-weight: 700; text-align: right; min-width: 22px; color: #6EE7B7; white-space: nowrap; }
  .hc-cm-pct.warn { color: #F6C177; }
  .hc-cm-pct.low { color: #FB7185; }
  .pet-stage[data-theme="light"] .hc-cm-pct { color: #059669; }
  .pet-stage[data-theme="light"] .hc-cm-pct.warn { color: #B45309; }
  .pet-stage[data-theme="light"] .hc-cm-pct.low { color: #E11D48; }
  .q-meter > i {
    display: block;
    height: 100%;
    border-radius: 999px;
    transition: width 0.5s ease, background 0.3s ease;
  }
  .q-tick {
    display: none;
    position: absolute;
    top: -1px;
    left: 0%;
    width: 2px;
    height: 4px;
    border-radius: 1px;
    transform: translateX(-50%);
    background: #FFFFFF;
    box-shadow: 0 0 4px rgba(255, 255, 255, 0.75);
    pointer-events: none;
    transition: left 0.45s ease, background 0.25s ease;
  }
  .q-tick.show { display: block; }
  .q-tick.low { background: #FB7185; box-shadow: 0 0 5px rgba(251, 113, 133, 0.95); }
  .q-tick.warn { background: #FDE68A; box-shadow: 0 0 4px rgba(246, 193, 119, 0.85); }
  .pet-stage[data-theme="light"] .q-tick { background: #1E2242; box-shadow: 0 0 3px rgba(30, 34, 66, 0.35); }
  .pet-stage[data-theme="light"] .q-tick.low { background: #E11D48; box-shadow: 0 0 4px rgba(225, 29, 72, 0.55); }
  .pet-stage[data-theme="light"] .q-tick.warn { background: #B45309; box-shadow: 0 0 3px rgba(180, 83, 9, 0.45); }

  /* Collapsed orb */
  .pet-orb {
    display: none;
    position: relative;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #2C3168, #14162D);
    border: 1.5px solid var(--p-accent2);
    box-shadow: 0 6px 16px rgba(6, 7, 18, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.12);
    align-items: center;
    justify-content: center;
    color: #F6C177;
    font-size: 20px;
    cursor: grab;
    pointer-events: auto;
  }
  .pet-orb:active { cursor: grabbing; }
  .orb-emblem {
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
    overflow: visible;
  }
  .orb-emblem svg {
    width: 22px;
    height: 22px;
    display: block;
    overflow: visible;
  }
  .orb-dot {
    position: absolute;
    top: 2px; right: 2px;
    width: 9px; height: 9px;
    border-radius: 50%;
    background: #FB7185;
    border: 1.5px solid #0F1020;
    display: none;
  }
  .orb-dot.show { display: block; }
  .pet-stage.collapsed {
    width: 56px;
    height: 56px;
    justify-content: center;
  }
  .pet-stage.collapsed .pet-anchor,
  .pet-stage.collapsed .perch,
  .pet-stage.collapsed .pet-bubble { display: none; }
  .pet-stage.collapsed .pet-orb {
    display: flex;
    animation: hjOrbPopIn 0.36s cubic-bezier(0.34, 1.56, 0.64, 1) 1;
  }
  .pet-stage.collapsed .pet-orb:hover {
    animation: hjOrbPulse 2.8s ease-in-out infinite;
  }
  .pet-stage.expanding .pet-anchor,
  .pet-stage.expanding .perch {
    animation: hjStageBloom 0.34s cubic-bezier(0.34, 1.42, 0.64, 1) 1;
  }
  @keyframes hjOrbPopIn {
    0%   { opacity: 0; transform: scale(0.35) rotate(-60deg); }
    68%  { opacity: 1; transform: scale(1.12) rotate(8deg); }
    100% { opacity: 1; transform: scale(1) rotate(0deg); }
  }
  @keyframes hjStageBloom {
    0%   { opacity: 0; transform: scale(0.72) translateY(12px); }
    72%  { opacity: 1; transform: scale(1.03) translateY(-2px); }
    100% { opacity: 1; transform: scale(1) translateY(0); }
  }

  /* Layered starlight hover detail card (compact pet-matched width, zero cross-window blur) */
  .hover-card {
    position: absolute;
    bottom: 164px;
    left: 50%;
    transform: translateX(calc(-50% + var(--card-shift-x, 0px))) translateY(10px) scale(0.92);
    width: 232px;
    max-height: 460px;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 8px 9px;
    border-radius: 13px;
    background: linear-gradient(180deg, rgba(24, 27, 52, 0.97), rgba(17, 19, 38, 0.98));
    border: 1px solid rgba(184, 174, 255, 0.36);
    box-shadow: 0 16px 36px rgba(6, 7, 18, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    color: #E8EAF6;
    font-size: 11px;
    line-height: 1.32;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.22s ease, transform 0.28s cubic-bezier(0.34, 1.28, 0.64, 1), bottom 0.24s cubic-bezier(0.22, 1, 0.36, 1);
    z-index: 25;
    scrollbar-width: thin;
    scrollbar-color: rgba(167, 155, 255, 0.35) transparent;
  }
  .hover-card::-webkit-scrollbar { width: 4px; }
  .hover-card::-webkit-scrollbar-track { background: transparent; }
  .hover-card::-webkit-scrollbar-thumb { background: rgba(167, 155, 255, 0.35); border-radius: 999px; }
  .hover-card::-webkit-scrollbar-thumb:hover { background: rgba(196, 181, 253, 0.55); }
  .pet-stage[data-theme="light"] .hover-card::-webkit-scrollbar-thumb { background: rgba(109, 92, 231, 0.28); }
  .pet-stage:not(.collapsed).has-clones .hover-card,
  .pet-stage:not(.collapsed).has-goal .hover-card { bottom: 176px; }
  .pet-stage:not(.collapsed).has-bg-tasks .hover-card { bottom: calc(var(--bg-bubble-bottom, 175px) + 2px); }
  .pet-stage:not(.collapsed).has-bubble .hover-card { bottom: calc(160px + var(--bubble-h, 24px)); }
  .pet-stage:not(.collapsed).has-clones.has-bubble .hover-card,
  .pet-stage:not(.collapsed).has-goal.has-bubble .hover-card { bottom: calc(182px + var(--bubble-h, 24px)); }
  .pet-stage:not(.collapsed).has-bg-tasks.has-bubble .hover-card { bottom: calc(var(--bg-bubble-bottom, 175px) + var(--bubble-h, 24px) + 8px); }
  .pet-stage:not(.collapsed).has-bg-elevated .hover-card { bottom: calc(var(--bg-bubble-bottom, 238px) + 2px); }
  .pet-stage:not(.collapsed).has-bg-elevated.has-bubble .hover-card { bottom: calc(var(--bg-bubble-bottom, 238px) + var(--bubble-h, 24px) + 8px); }
  .pet-stage:not(.collapsed).has-bg-elevated.has-bg-tall .hover-card { bottom: calc(var(--bg-bubble-bottom, 276px) + 2px); }
  .pet-stage:not(.collapsed).has-bg-elevated.has-bg-tall.has-bubble .hover-card { bottom: calc(var(--bg-bubble-bottom, 276px) + var(--bubble-h, 24px) + 8px); }
  .pet-stage[data-theme="light"] .pet-orb {
    background: radial-gradient(circle at 35% 30%, #FFFFFF, #E6E9FC);
    border-color: var(--t-primary);
    color: var(--t-accent2);
    box-shadow: 0 6px 18px rgba(80, 86, 150, 0.24), inset 0 0 10px rgba(255, 255, 255, 0.85);
  }
  .pet-stage[data-theme="light"] .hover-card {
    background: color-mix(in srgb, var(--t-bg) 94%, #FFFFFF);
    border-color: color-mix(in srgb, var(--t-primary) 28%, transparent);
    color: var(--t-fg);
    box-shadow: 0 14px 32px rgba(60, 65, 110, 0.18);
  }
  .pet-stage[data-theme="dark"] .hover-card {
    background: color-mix(in srgb, var(--t-bg) 92%, rgba(20, 22, 44, 0.94));
    border-color: color-mix(in srgb, var(--t-primary) 34%, transparent);
    color: var(--t-fg);
  }
  .pet-stage.show-card .hover-card {
    opacity: 1;
    transform: translateX(calc(-50% + var(--card-shift-x, 0px))) translateY(0) scale(1);
    pointer-events: auto;
  }
  .pet-stage.collapsed .hover-card {
    bottom: 58px;
    left: 50%;
    right: auto;
    transform: translateX(calc(-50% + var(--card-shift-x, 0px))) translateY(10px) scale(0.92);
  }
  .pet-stage.collapsed.show-card .hover-card { transform: translateX(calc(-50% + var(--card-shift-x, 0px))) translateY(0) scale(1); }

  /* Smart top-edge downward flip so hover-card & bubble stay inside screen near the menu bar */
  .pet-stage.card-below .hover-card,
  .pet-stage.card-below:not(.collapsed).has-clones .hover-card,
  .pet-stage.card-below:not(.collapsed).has-bg-tasks .hover-card,
  .pet-stage.card-below:not(.collapsed).has-goal .hover-card,
  .pet-stage.card-below:not(.collapsed).has-bubble .hover-card,
  .pet-stage.card-below:not(.collapsed).has-clones.has-bubble .hover-card,
  .pet-stage.card-below:not(.collapsed).has-bg-tasks.has-bubble .hover-card,
  .pet-stage.card-below:not(.collapsed).has-goal.has-bubble .hover-card,
  .pet-stage.card-below:not(.collapsed).has-bg-elevated .hover-card,
  .pet-stage.card-below:not(.collapsed).has-bg-elevated.has-bubble .hover-card,
  .pet-stage.card-below:not(.collapsed).has-bg-elevated.has-bg-tall .hover-card,
  .pet-stage.card-below:not(.collapsed).has-bg-elevated.has-bg-tall.has-bubble .hover-card {
    bottom: auto;
    top: calc(100% + 8px);
    max-height: 400px;
    overflow-y: auto;
  }
  .pet-stage.collapsed.card-below .hover-card {
    bottom: auto;
    top: calc(100% + 6px);
  }
  .pet-stage.bubble-below .pet-bubble,
  .pet-stage.bubble-below:not(.collapsed).has-clones .pet-bubble,
  .pet-stage.bubble-below:not(.collapsed).has-bg-tasks .pet-bubble,
  .pet-stage.bubble-below:not(.collapsed).has-goal .pet-bubble,
  .pet-stage.bubble-below:not(.collapsed).has-bg-elevated .pet-bubble,
  .pet-stage.bubble-below:not(.collapsed).has-bg-elevated.has-bg-tall .pet-bubble {
    bottom: auto;
    top: calc(100% + 6px);
  }
  .pet-stage.bubble-below .status-pills-row {
    bottom: auto;
    top: calc(100% + 6px);
  }
  .pet-stage.bubble-below.has-bubble .status-pills-row {
    bottom: auto;
    top: calc(100% + var(--bubble-h, 24px) + 10px);
  }
  .pet-stage.card-below.bubble-below:not(.collapsed).has-bubble .hover-card {
    top: calc(100% + var(--bubble-h, 24px) + 12px);
  }
  .pet-stage.card-below.bubble-below:not(.collapsed).has-clones .hover-card,
  .pet-stage.card-below.bubble-below:not(.collapsed).has-bg-tasks .hover-card,
  .pet-stage.card-below.bubble-below:not(.collapsed).has-goal .hover-card {
    top: calc(100% + 36px);
  }
  .pet-stage.card-below.bubble-below:not(.collapsed).has-clones.has-bubble .hover-card,
  .pet-stage.card-below.bubble-below:not(.collapsed).has-bg-tasks.has-bubble .hover-card,
  .pet-stage.card-below.bubble-below:not(.collapsed).has-goal.has-bubble .hover-card,
  .pet-stage.card-below.bubble-below:not(.collapsed).has-bg-elevated.has-bubble .hover-card,
  .pet-stage.card-below.bubble-below:not(.collapsed).has-bg-elevated.has-bg-tall.has-bubble .hover-card {
    top: calc(100% + var(--bubble-h, 24px) + 36px);
  }

  .hc-title { display: flex; align-items: center; justify-content: space-between; font-weight: 700; font-size: 10px; margin-bottom: 4px; gap: 3px; white-space: nowrap; }
  .hc-title > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .hc-right { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
  .hc-icon-btn {
    width: 18px; height: 18px; border-radius: 999px;
    border: 1px solid rgba(148, 156, 194, 0.28);
    background: rgba(148, 156, 194, 0.11);
    color: #CBD5E1; font-size: 10px; line-height: 1;
    display: inline-flex; align-items: center; justify-content: center;
    padding: 0; cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
  }
  .hc-icon-btn:hover { border-color: rgba(196, 181, 253, 0.6); color: #FFFFFF; background: rgba(139, 124, 255, 0.22); }
  .hc-icon-btn.active { border-color: rgba(52, 211, 153, 0.56); background: rgba(52, 211, 153, 0.20); color: #6EE7B7; }
  #hcBubbleBtn.active { border-color: rgba(139, 124, 255, 0.56); background: rgba(139, 124, 255, 0.22); color: #DDD6FE; }
  #hcRefreshBtn.spinning { animation: hjRefreshSpin 0.55s cubic-bezier(0.22, 1, 0.36, 1) 1; }
  @keyframes hjRefreshSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .pet-stage[data-theme="light"] .hc-icon-btn { background: rgba(109, 92, 231, 0.08); border-color: rgba(109, 92, 231, 0.20); color: #475569; }
  .pet-stage[data-theme="light"] .hc-icon-btn:hover { background: rgba(109, 92, 231, 0.16); color: #1E2242; }
  .pet-stage[data-theme="light"] .hc-icon-btn.active { background: rgba(5, 150, 105, 0.12); border-color: rgba(5, 150, 105, 0.42); color: #047857; }
  .pet-stage[data-theme="light"] #hcBubbleBtn.active { background: rgba(109, 92, 231, 0.16); border-color: rgba(109, 92, 231, 0.42); color: #4F46E5; }
  .hc-top-btn { padding: 1px 5px !important; font-size: 8.5px !important; }
  .hc-close {
    width: 18px; height: 18px; border: 0; border-radius: 50%;
    background: rgba(148, 156, 194, 0.16); color: #949CC2;
    font-size: 12px; line-height: 1; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center;
    padding: 0; transition: background 0.15s ease, color 0.15s ease;
  }
  .hc-close:hover { background: rgba(251, 113, 133, 0.24); color: #E8EAF6; }
  .pet-stage[data-theme="light"] .hc-close:hover { color: #1E2242; }
  .perch-aot-badge {
    position: absolute;
    left: 3px;
    top: 2px;
    font-size: 6.5px;
    line-height: 1;
    opacity: 0;
    transform: scale(0.68);
    transition: opacity 0.2s ease, transform 0.2s ease;
    pointer-events: none;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.55));
    z-index: 6;
  }
  .pet-stage.is-always-top .perch-aot-badge {
    opacity: 1;
    transform: scale(1);
  }
  .pet-stage.is-always-top .pet-orb {
    box-shadow: 0 0 12px rgba(52, 211, 153, 0.55), 0 4px 14px rgba(10, 12, 28, 0.45);
    border-color: rgba(52, 211, 153, 0.72);
  }
  .hc-top-btn {
    font-size: 9px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 999px;
    cursor: pointer;
    border: 1px solid rgba(148, 156, 194, 0.30);
    background: rgba(148, 156, 194, 0.12);
    color: #CBD5E1;
    white-space: nowrap;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
  }
  .hc-top-btn:hover {
    border-color: rgba(196, 181, 253, 0.55);
    color: #FFFFFF;
  }
  .hc-top-btn.active {
    background: rgba(52, 211, 153, 0.22);
    border-color: rgba(52, 211, 153, 0.58);
    color: #6EE7B7;
    box-shadow: 0 0 8px rgba(52, 211, 153, 0.25);
  }
  .pet-stage[data-theme="light"] .hc-top-btn {
    background: rgba(109, 92, 231, 0.08);
    border-color: rgba(109, 92, 231, 0.22);
    color: #475569;
  }
  .pet-stage[data-theme="light"] .hc-top-btn.active {
    background: rgba(5, 150, 105, 0.12);
    border-color: rgba(5, 150, 105, 0.42);
    color: #047857;
  }
  .hc-row { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 4px; padding: 1px 0; }
  .hc-label { color: #949CC2; font-size: 9px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hc-val { font-weight: 600; font-variant-numeric: tabular-nums; font-size: 9.2px; text-align: right; white-space: nowrap; }
  .hc-sub { color: #949CC2; font-size: 9px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .hc-ctx-model { color: #C4B5FD; font-size: 8.8px; font-weight: 600; }
  .pet-stage[data-theme="light"] .hc-ctx-model { color: #6D5CE7; }
  .hc-bar { height: 4px; border-radius: 999px; background: rgba(148, 156, 194, 0.18); overflow: hidden; margin: 2px 0 4px; }
  .hc-bar > i { display: block; height: 100%; border-radius: 999px; transition: width 0.4s ease; }
  .hc-cache-row { margin-top: 1px; }
  .hc-cache-last { font-size: 8.6px; font-weight: 600; color: #6EE7B7; }
  .hc-cache-last.warn { color: #F6C177; }
  .hc-cache-last.low { color: #FB7185; }
  .hc-cache-last.dim { color: #949CC2; font-weight: 500; }
  .pet-stage[data-theme="light"] .hc-cache-last { color: #059669; }
  .pet-stage[data-theme="light"] .hc-cache-last.warn { color: #B45309; }
  .pet-stage[data-theme="light"] .hc-cache-last.low { color: #E11D48; }
  .pet-stage[data-theme="light"] .hc-cache-last.dim { color: #64748B; }
  .hc-cache-pct { font-weight: 700; color: #6EE7B7; }
  .hc-cache-pct.warn { color: #F6C177; }
  .hc-cache-pct.low { color: #FB7185; }
  .hc-cache-pct.dim { color: #949CC2; font-weight: 500; }
  .pet-stage[data-theme="light"] .hc-sub.hc-cache-pct { color: #059669; }
  .pet-stage[data-theme="light"] .hc-sub.hc-cache-pct.warn { color: #B45309; }
  .pet-stage[data-theme="light"] .hc-sub.hc-cache-pct.low { color: #E11D48; }
  .pet-stage[data-theme="light"] .hc-sub.hc-cache-pct.dim { color: #64748B; }
  .hc-bar.hc-cache-bar { position: relative; overflow: visible; }
  .hc-bar-tick {
    display: none;
    position: absolute;
    top: -1px;
    left: 0%;
    width: 2px;
    height: 6px;
    border-radius: 1px;
    transform: translateX(-50%);
    background: #FFFFFF;
    box-shadow: 0 0 4px rgba(255, 255, 255, 0.8);
    pointer-events: none;
    transition: left 0.4s ease, background 0.25s ease;
  }
  .hc-bar-tick.show { display: block; }
  .hc-bar-tick.low { background: #FB7185; box-shadow: 0 0 5px rgba(251, 113, 133, 0.9); }
  .hc-bar-tick.warn { background: #FDE68A; box-shadow: 0 0 4px rgba(246, 193, 119, 0.85); }
  .pet-stage[data-theme="light"] .hc-bar-tick { background: #1E2242; box-shadow: 0 0 3px rgba(30, 34, 66, 0.35); }
  .pet-stage[data-theme="light"] .hc-bar-tick.low { background: #E11D48; }
  .pet-stage[data-theme="light"] .hc-bar-tick.warn { background: #B45309; }

  .hc-section {
    margin-top: 5px; padding-top: 4px;
    border-top: 1px solid rgba(167, 155, 255, 0.16);
  }
  .pet-stage[data-theme="light"] .hc-section { border-top-color: rgba(109, 92, 231, 0.14); }
  .hc-sec-head {
    display: flex; align-items: center; justify-content: space-between; gap: 4px;
    font-size: 9px; font-weight: 600; color: #949CC2; margin-bottom: 3px;
  }
  .hc-groups { display: grid; grid-template-columns: 1fr; gap: 4px; }
  .hc-group-box {
    padding: 3.5px 7px; border-radius: 8px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(167, 155, 255, 0.14);
    min-width: 0;
  }
  .hc-group-box.active-group {
    background: rgba(139, 124, 255, 0.12);
    border-color: rgba(139, 124, 255, 0.42);
  }
  .pet-stage[data-theme="light"] .hc-group-box { background: rgba(109, 92, 231, 0.05); border-color: rgba(109, 92, 231, 0.12); }
  .pet-stage[data-theme="light"] .hc-group-box.active-group { background: rgba(109, 92, 231, 0.10); border-color: rgba(109, 92, 231, 0.36); }
  .hc-g-head { display: flex; align-items: center; justify-content: space-between; gap: 3px; font-size: 9px; font-weight: 700; margin-bottom: 1.5px; white-space: nowrap; }
  .hc-g-dot { display: inline-block; width: 5.5px; height: 5.5px; border-radius: 50%; margin-right: 4px; vertical-align: middle; flex-shrink: 0; }
  .hc-g-row {
    display: grid; grid-template-columns: 20px 34px 1fr; align-items: center; gap: 4px;
    font-size: 9px; font-variant-numeric: tabular-nums; padding: 0.5px 0;
  }
  .hc-g-row .g-lbl { color: #949CC2; }
  .hc-g-row .g-pct { font-weight: 700; }
  .hc-g-row .g-pct.low { color: #FB7185; }
  .hc-g-row .g-rst { color: #949CC2; text-align: right; font-size: 9px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .hc-swatches {
    display: flex; align-items: center; justify-content: space-between; gap: 4px;
    padding: 2px 0 1px;
  }
  .hc-sw-name { font-size: 8.8px; font-weight: 600; color: var(--p-accent2); display: flex; flex: 1 1 auto; min-width: 0; align-items: center; gap: 3px; overflow: hidden; }
  .hc-sw-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hc-role-pill { font-size: 8px; padding: 0.5px 4px; border-radius: 999px; font-weight: 700; letter-spacing: 0.2px; flex-shrink: 0; white-space: nowrap; }
  .hc-role-pill.commander { color: #1E1B2E; background: linear-gradient(135deg, #F6C177, #FDE68A); }
  .hc-role-pill.executor { color: #0B192C; background: linear-gradient(135deg, #38BDF8, #6EE7B7); }
  /* 4-point star radial command wheel (right-click or long-press on star) */
  .buddy-wheel {
    position: absolute;
    left: calc(50% + 59px);
    bottom: 38px;
    width: 40px;
    height: 40px;
    pointer-events: none;
    z-index: 16;
  }
  .bw-btn {
    position: absolute;
    left: 6px;
    top: 6px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1px solid rgba(196, 181, 253, 0.42);
    background: linear-gradient(180deg, rgba(26, 29, 58, 0.96), rgba(18, 20, 42, 0.97));
    color: #E8EAF6;
    font-size: 12px;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    cursor: pointer;
    opacity: 0;
    transform: translate(0, 0) scale(0.42);
    box-shadow: 0 5px 14px rgba(6, 7, 18, 0.48);
    transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.16s ease, border-color 0.15s ease, background 0.15s ease;
    pointer-events: none;
  }
  .pet-stage[data-theme="light"] .bw-btn {
    background: rgba(255, 255, 255, 0.94);
    border-color: rgba(109, 92, 231, 0.34);
    color: #1E2242;
    box-shadow: 0 5px 14px rgba(86, 92, 148, 0.24);
  }
  .bw-btn.active {
    border-color: #F6C177;
    background: rgba(246, 193, 119, 0.26);
  }
  .bw-btn:hover {
    border-color: #A78BFA;
    background: rgba(139, 124, 255, 0.34);
  }
  .pet-stage.wheel-open .buddy-wheel { pointer-events: auto; }
  .pet-stage.wheel-open .bw-btn { opacity: 1; pointer-events: auto; }
  .pet-stage.wheel-open .bw-btn[data-bact="bubble"]   { transform: translate(0px, -42px) scale(1); }
  .pet-stage.wheel-open .bw-btn[data-bact="top"]      { transform: translate(36px, -22px) scale(1); }
  .pet-stage.wheel-open .bw-btn[data-bact="pet"]      { transform: translate(36px, 22px) scale(1); }
  .pet-stage.wheel-open .bw-btn[data-bact="collapse"] { transform: translate(0px, 42px) scale(1); }
  .pet-stage.wheel-open.wheel-inward .bw-btn[data-bact="top"]      { transform: translate(-36px, -22px) scale(1); }
  .pet-stage.wheel-open.wheel-inward .bw-btn[data-bact="pet"]      { transform: translate(-36px, 22px) scale(1); }

  /* Compact Affection bar inside hover card */
  .hc-affection {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 2px 0 1px;
    padding: 2px 6px;
    border-radius: 7px;
    background: rgba(244, 114, 182, 0.10);
    border: 1px solid rgba(244, 114, 182, 0.24);
    font-size: 8.5px;
    color: #FBCFE8;
  }
  .pet-stage[data-theme="light"] .hc-affection {
    background: rgba(236, 72, 153, 0.08);
    border-color: rgba(236, 72, 153, 0.24);
    color: #9D174D;
  }
  .hc-aff-lv {
    font-weight: 700;
    color: #F6C177;
    white-space: nowrap;
  }
  .pet-stage[data-theme="light"] .hc-aff-lv { color: #B45309; }
  .hc-aff-bar {
    flex: 1 1 auto;
    height: 4px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.10);
    overflow: hidden;
  }
  .pet-stage[data-theme="light"] .hc-aff-bar { background: rgba(15, 23, 42, 0.10); }
  .hc-aff-bar i {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #F472B6, #F6C177);
    transition: width 0.28s ease;
  }
  .hc-aff-stats {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    opacity: 0.9;
  }
  .hc-affection.tier-4 {
    background: rgba(96, 165, 250, 0.13);
    border-color: rgba(147, 197, 253, 0.36);
  }
  .hc-affection.tier-5 {
    background: linear-gradient(90deg, rgba(251, 191, 36, 0.16), rgba(244, 114, 182, 0.14));
    border-color: rgba(251, 191, 36, 0.48);
  }
  .hc-affection.tier-5 .hc-aff-bar i {
    background: linear-gradient(90deg, #FBBF24, #F472B6, #A78BFA);
  }

  .hc-wardrobe {
    display: flex; align-items: center; justify-content: space-between; gap: 3px;
    padding: 2px 0 1px;
  }
  .hc-wb-lbl { font-size: 8.2px; color: #949CC2; font-weight: 600; white-space: nowrap; }
  .hc-wb-list { display: flex; align-items: center; gap: 1.5px; flex-wrap: nowrap; }
  .wb-btn {
    border: 1px solid rgba(184, 174, 255, 0.24);
    background: rgba(255, 255, 255, 0.05);
    color: #E8EAF6; font-size: 8.5px; font-weight: 600; line-height: 1.2;
    padding: 1px 2.5px; border-radius: 999px; cursor: pointer;
    transition: transform 0.12s ease, border-color 0.15s ease, background 0.15s ease;
  }
  .wb-btn:hover { transform: translateY(-1px); border-color: var(--p-accent); }
  .wb-btn.active { border-color: var(--p-accent2); background: rgba(246, 193, 119, 0.22); color: #FEF3C7; }
  .pet-stage[data-theme="light"] .hc-wb-lbl { color: #5B6285; }
  .pet-stage[data-theme="light"] .wb-btn { background: rgba(109, 92, 231, 0.06); color: #1E2242; border-color: rgba(109, 92, 231, 0.20); }
  .pet-stage[data-theme="light"] .wb-btn.active { background: rgba(217, 119, 6, 0.16); border-color: rgba(217, 119, 6, 0.50); color: #92400E; }
  .hc-sw-list { display: flex; align-items: center; gap: 2.5px; flex-shrink: 0; }
  .sw-dot {
    width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid rgba(255, 255, 255, 0.25);
    padding: 0; cursor: pointer; transition: transform 0.14s ease, box-shadow 0.14s ease;
  }
  .sw-dot:hover { transform: scale(1.18); }
  .sw-dot.active { border-color: #FFFFFF; box-shadow: 0 0 8px var(--p-glow); transform: scale(1.16); }
  .sw-auto {
    border: 1px solid rgba(184, 174, 255, 0.28);
    background: rgba(255, 255, 255, 0.05);
    color: #949CC2; font-size: 7.8px; font-weight: 600;
    padding: 1px 4px; border-radius: 999px; cursor: pointer;
  }
  .sw-auto.active { color: #E8EAF6; border-color: var(--p-accent); background: rgba(139, 124, 255, 0.18); }

  .hc-foot {
    margin-top: 4px; padding-top: 4px;
    border-top: 1px solid rgba(167, 155, 255, 0.16);
    font-size: 8.5px; color: #7A82A8;
    display: flex; align-items: center; justify-content: space-between; gap: 4px;
  }
  .hc-foot > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  /* Keyframes (zero body wobble/sway/shake — let hand-drawn sprites & FX carry the life!) */
  @keyframes hjBreath { 0%, 100% { transform: none; } }
  @keyframes hjSleepBreath { 0%, 100% { transform: none; } }
  @keyframes hjTyping { 0%, 100% { transform: none; } }
  @keyframes hjThinkSway { 0%, 100% { transform: none; } }
  @keyframes hjThinkDot {
    0%, 100% { opacity: 0.28; transform: translateY(1.5px) scale(0.85); }
    45%      { opacity: 0.95; transform: translateY(-1.5px) scale(1.08); }
  }
  @keyframes hjCrankPulse { 0%, 100% { transform: none; } }
  @keyframes hjCrankPuff {
    0%   { opacity: 0; transform: translate(0, 2px) scale(0.5); }
    28%  { opacity: 0.92; transform: translate(-2px, -6px) scale(1.05); }
    100% { opacity: 0; transform: translate(-7px, -20px) scale(1.65); }
  }
  @keyframes hjSweatDrop {
    0%   { opacity: 0; transform: translateY(-2px) scale(0.85); }
    25%  { opacity: 1; transform: translateY(0px) scale(1); }
    80%  { opacity: 0.9; transform: translateY(7px) scale(0.95); }
    100% { opacity: 0; transform: translateY(10px) scale(0.75); }
  }
  @keyframes hjWorriedShiver { 0%, 100% { transform: none; } }
  @keyframes hjSighBreath { 0%, 100% { transform: none; } }
  @keyframes hjSleepNod { 0%, 100% { transform: none; } }
  @keyframes hjThinkStruggle { 0%, 100% { transform: none; } }
  @keyframes hjThinkQStress {
    0%, 100% { transform: translateY(0px); }
    50%      { transform: translateY(-1.5px); }
  }
  @keyframes hjTangleSpin {
    from { transform: rotate(0deg) scale(0.96); }
    50%  { transform: rotate(180deg) scale(1.04); }
    to   { transform: rotate(360deg) scale(0.96); }
  }
  @keyframes hjBrainSteam {
    0%   { opacity: 0; transform: translateY(2px) scale(0.45); }
    28%  { opacity: 0.94; transform: translateY(-6px) scale(1.04); }
    100% { opacity: 0; transform: translateY(-20px) scale(1.55); }
  }
  @keyframes hjThinkDeep { 0%, 100% { transform: none; } }
  @keyframes hjMeditateSpin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes hjDeepMote {
    0%   { opacity: 0; transform: translateY(6px) scale(0.75); }
    45%  { opacity: 0.92; transform: translateY(-10px) scale(1.06); }
    100% { opacity: 0; transform: translateY(-26px) scale(0.65); }
  }
  @keyframes hjReadFrantic { 0%, 100% { transform: none; } }
  @keyframes hjReadDeep { 0%, 100% { transform: none; } }
  @keyframes hjCrankFrantic { 0%, 100% { transform: none; } }
  @keyframes hjCrankSteady { 0%, 100% { transform: none; } }
  @keyframes hjCodingOverdrive { 0%, 100% { transform: none; } }
  @keyframes hjCodingSteady { 0%, 100% { transform: none; } }
  @keyframes hjTitanFrown { 0%, 100% { transform: none; } }
  @keyframes hjJump { 0%, 100% { transform: translateY(0px); } 38% { transform: translateY(-8px); } 70% { transform: translateY(0px); } }
  @keyframes hjShake { 0%, 100% { transform: none; } }
  .pet-stage[data-theme="light"] .hc-sw-name { color: var(--p-accent); }
  .pet-stage[data-theme="light"] .sw-auto { background: rgba(109, 92, 231, 0.06); color: #5B6285; border-color: rgba(109, 92, 231, 0.22); }
  .pet-stage[data-theme="light"] .sw-auto.active { color: #1E2242; background: rgba(109, 92, 231, 0.14); border-color: var(--p-accent); }
  .pet-stage[data-theme="light"] .s-meta { color: #5B6285; }
  .pet-stage[data-theme="light"] .hc-sec-head { color: #5B6285; }
  .pet-stage[data-theme="light"] .hc-label { color: #5B6285; }
  .pet-stage[data-theme="light"] .hc-sub { color: #5B6285; }
  .pet-stage[data-theme="light"] .hc-foot { color: #6B7299; border-top-color: rgba(109, 92, 231, 0.14); }
  .pet-stage[data-theme="light"] .hc-g-row .g-lbl,
  .pet-stage[data-theme="light"] .hc-g-row .g-rst { color: #5B6285; }
  .pet-stage[data-theme="light"] .sw-dot.active { border-color: #1E2242; }

  @keyframes hjJumpArc {
    0%   { transform: translateY(0px) scale(1.02, 0.975); }
    24%  { transform: translateY(-10px) scale(0.985, 1.02); }
    48%  { transform: translateY(-12px) scale(1, 1); }
    78%  { transform: translateY(0px) scale(1.025, 0.97); }
    100% { transform: translateY(0px) scale(1, 1); }
  }
  @keyframes hjStreakUp {
    0%   { opacity: 0; transform: translateY(8px) scaleY(0.5); }
    28%  { opacity: 0.92; transform: translateY(-10px) scaleY(1.1); }
    100% { opacity: 0; transform: translateY(-48px) scaleY(0.4); }
  }
  @keyframes hjBfBlink {
    0%, 44%, 49%, 91%, 96%, 100% { transform: scaleY(1); }
    46.5%, 93.5% { transform: scaleY(0.1); }
  }
  @keyframes hjBfFaceLook {
    0%, 26%, 54%, 80%, 100% { transform: translate(0px, 0px); }
    32%, 44% { transform: translate(-1.1px, -0.3px); }
    62%, 72% { transform: translate(1.0px, -0.2px); }
  }
  @keyframes hjStarBreathe {
    0%, 100% { transform: scale(1) rotate(0deg); }
    50%      { transform: scale(1.045) rotate(1.5deg); }
  }
  @keyframes hjStarFacet {
    0%, 100% { opacity: 0.14; transform: scale(0.92) rotate(0deg); }
    50%      { opacity: 0.36; transform: scale(1.06) rotate(4deg); }
  }
  @keyframes hjStarGlint {
    0%, 72%, 100% { opacity: 0; transform: scale(0.25) rotate(0deg); }
    80%           { opacity: 0.96; transform: scale(1.08) rotate(35deg); }
    88%           { opacity: 0.52; transform: scale(0.82) rotate(68deg); }
    95%           { opacity: 0; transform: scale(0.2) rotate(90deg); }
  }
  @keyframes hjGlintBurst {
    0%   { opacity: 0; transform: scale(0.2) rotate(0deg); }
    35%  { opacity: 1; transform: scale(1.42) rotate(45deg); }
    72%  { opacity: 0.72; transform: scale(1.05) rotate(82deg); }
    100% { opacity: 0; transform: scale(0.2) rotate(115deg); }
  }
  @keyframes hjClaudeSpokesIdle {
    0%, 100% { transform: rotate(-4deg) scale(0.98); }
    50%      { transform: rotate(8deg) scale(1.04); }
  }
  @keyframes hjClaudeSpokesWork {
    0%, 100% { transform: rotate(-10deg) scale(1.0); }
    50%      { transform: rotate(12deg) scale(1.05); }
  }
  @keyframes hjMiniTwinkle {
    0%, 100% { opacity: 0; transform: translateY(2px) scale(0.45) rotate(0deg); }
    38%      { opacity: 0.92; transform: translateY(-2px) scale(1.05) rotate(22deg); }
    62%      { opacity: 0.45; transform: translateY(-4px) scale(0.82) rotate(45deg); }
  }
  @keyframes hjStarTiltBeat {
    0%, 100% { transform: rotate(-4deg) scale(1); }
    50%      { transform: rotate(4deg) scale(1.04); }
  }
  @keyframes hjHeartRise {
    0%   { opacity: 0; transform: translateY(4px) scale(0.7); }
    28%  { opacity: 0.95; transform: translateY(-4px) scale(1.05); }
    100% { opacity: 0; transform: translateY(-16px) scale(0.8); }
  }
  @keyframes hjBuddyFloat {
    0%, 100% { transform: translateY(0px); }
    25%      { transform: translate(1.8px, -3.2px) rotate(3.2deg) scale(1.025, 0.985); }
    50%      { transform: translate(0px, -5px) rotate(0deg) scale(0.985, 1.03); }
    75%      { transform: translate(-1.8px, -2.6px) rotate(-3.5deg) scale(1.02, 0.985); }
  }
  @keyframes hjBuddyCheer {
    0%, 100% { transform: translate(0px, 0px) rotate(0deg) scale(1.06, 0.94); }
    24%      { transform: translate(-3.5px, -8px) rotate(-14deg) scale(0.95, 1.06); }
    50%      { transform: translate(1.5px, -11px) rotate(13deg) scale(1.04, 1.04); }
    76%      { transform: translate(-2px, -3.5px) rotate(-7deg) scale(0.98, 1.02); }
  }
  @keyframes hjBuddyType {
    0%, 100% { transform: translateY(0px) scale(1.02, 0.98); }
    26%      { transform: translate(-2.6px, -4.2px) rotate(-6deg) scale(0.97, 1.04); }
    52%      { transform: translate(0.6px, -0.4px) rotate(3.5deg) scale(1.04, 0.96); }
    78%      { transform: translate(-1.8px, -4.6px) rotate(5deg) scale(0.96, 1.04); }
  }
  @keyframes hjBuddySteadyWork {
    0%, 100% { transform: translate(0px, 0px) rotate(-1.5deg) scale(1, 1); }
    50%      { transform: translate(-2.2px, -3.2px) rotate(2deg) scale(1.025, 0.985); }
  }
  @keyframes hjBuddyThink {
    0%, 100% { transform: translate(0px, 0px) rotate(-7deg) scale(1); }
    25%      { transform: translate(-4.5px, -5.0px) rotate(-14deg) scale(1.03); }
    50%      { transform: translate(0px, -2.2px) rotate(6deg) scale(0.98); }
    75%      { transform: translate(2.4px, -5.2px) rotate(11deg) scale(1.03); }
  }
  @keyframes hjBuddyThinkTurbo {
    0%, 100% { transform: translate(0px, 0px) rotate(-10deg) scale(1.02, 0.97); }
    20%      { transform: translate(-5.5px, -6.2px) rotate(-18deg) scale(0.96, 1.05); }
    42%      { transform: translate(2.0px, -2.5px) rotate(16deg) scale(1.05, 0.95); }
    68%      { transform: translate(-4.8px, -7.0px) rotate(-14deg) scale(0.97, 1.04); }
    86%      { transform: translate(1.8px, -1.2px) rotate(10deg) scale(1.03, 0.97); }
  }
  @keyframes hjBuddyThinkAgile {
    0%, 100% { transform: translate(0px, 0px) rotate(-5deg); }
    28%      { transform: translate(-5.0px, -5.8px) rotate(-13deg) scale(1.04); }
    58%      { transform: translate(1.8px, -2.0px) rotate(9deg) scale(0.98); }
    82%      { transform: translate(-2.4px, -4.6px) rotate(-6deg) scale(1.03); }
  }
  @keyframes hjBuddyThinkTitan {
    0%, 100% { transform: translate(0px, 0px) rotate(-3deg); }
    35%      { transform: translate(-3.4px, -4.2px) rotate(-7deg) scale(1.02); }
    70%      { transform: translate(1.4px, -2.6px) rotate(5deg) scale(0.99); }
  }
  @keyframes hjBuddyRead {
    0%, 100% { transform: translate(0px, 0px) rotate(-2deg); }
    32%      { transform: translate(-4.2px, -1.8px) rotate(-11deg) scale(1.02); }
    56%      { transform: translate(-3.2px, -4.4px) rotate(-6deg) scale(1.03); }
    78%      { transform: translate(1.2px, -3.2px) rotate(4deg) scale(0.99); }
  }
  @keyframes hjBuddyGreet {
    0%, 100% { transform: translate(0px, 0px) rotate(0deg) scale(1.04, 0.96); }
    22%      { transform: translate(-3.5px, -6.5px) rotate(-10deg) scale(0.96, 1.05); }
    44%      { transform: translate(0px, 0px) rotate(5deg) scale(1.03, 0.97); }
    66%      { transform: translate(-2.5px, -5.5px) rotate(9deg) scale(0.97, 1.04); }
    86%      { transform: translate(0px, 0px) rotate(-2deg) scale(1, 1); }
  }
  @keyframes hjBuddyGoal {
    0%, 100% { transform: translate(0px, 0px) rotate(-3deg) scale(1, 1); }
    35%      { transform: translate(-2.5px, -5.5px) rotate(4deg) scale(1.08, 1.08); }
    68%      { transform: translate(1.2px, -2.4px) rotate(-2deg) scale(1.02, 1.02); }
  }
  @keyframes hjBuddyCompact {
    0%, 100% { transform: translate(0px, 0px) scale(1, 1); }
    32%      { transform: translate(-3.5px, 2.5px) scale(1.14, 0.82) rotate(-8deg); }
    56%      { transform: translate(1.2px, -6.5px) scale(0.88, 1.15) rotate(8deg); }
    80%      { transform: translate(-0.8px, -1.2px) scale(1.04, 0.97) rotate(-2deg); }
  }
  @keyframes hjBuddySummon {
    0%, 100% { transform: translate(0px, 0px) rotate(-6deg) scale(0.98); }
    33%      { transform: translate(-4.5px, -7px) rotate(10deg) scale(1.08); }
    66%      { transform: translate(2.0px, -3.5px) rotate(-12deg) scale(1.04); }
  }
  @keyframes hjBuddyHandoff {
    0%   { transform: rotate(0deg) scale(0.96) translateY(0px); }
    50%  { transform: rotate(180deg) scale(1.12) translateY(-5px); }
    100% { transform: rotate(360deg) scale(0.96) translateY(0px); }
  }
  @keyframes hjBuddyPaint {
    0%, 100% { transform: translate(-2px, 0px) rotate(-10deg); }
    35%      { transform: translate(2.5px, -5.5px) rotate(9deg); }
    70%      { transform: translate(-1px, -2.4px) rotate(-5deg); }
  }
  @keyframes hjBuddySleep {
    0%, 100% { transform: translate(0px, 0px) rotate(-9deg) scale(1.03, 0.95); }
    50%      { transform: translate(-2.0px, 3.6px) rotate(4deg) scale(0.98, 1.02); }
  }
  @keyframes hjBuddyStartle {
    0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
    12%      { transform: translate(2.4px, -6.5px) rotate(15deg) scale(0.94, 1.08); }
    26%      { transform: translate(-2.4px, -3.0px) rotate(-12deg) scale(1.05, 0.95); }
    40%      { transform: translate(1.8px, -4.0px) rotate(9deg); }
    58%      { transform: translate(-3.0px, -1.4px) rotate(-7deg); }
  }
  @keyframes hjBuddyClaudeAlert {
    0%, 100% { transform: translate(0px, 0px) rotate(0deg) scale(1); }
    24%      { transform: translate(1.6px, -4.6px) rotate(8deg) scale(1.04); }
    54%      { transform: translate(-2.2px, -2.4px) rotate(-6deg) scale(0.99); }
    80%      { transform: translate(0.8px, -1.2px) rotate(3deg) scale(1.01); }
  }
  @keyframes hjBuddyWarn {
    0%, 100% { transform: rotate(-5deg) translateY(0px); }
    50%      { transform: rotate(5deg) translate(-1.8px, -3.0px); }
  }
  @keyframes hjOrbitSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes hjMagicSpin {
    0%   { transform: rotate(0deg) scale(1); }
    14%  { transform: rotate(-22deg) scale(1.08, 0.88); }
    52%  { transform: rotate(225deg) scale(1.26); }
    82%  { transform: rotate(372deg) scale(0.96); }
    100% { transform: rotate(360deg) scale(1); }
  }
  @keyframes hjWarnPulse { 0%, 100% { opacity: 0.82; } 50% { opacity: 1; } }
  @keyframes hjBurstTL { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.6); } 100% { opacity: 0; transform: translate(-27px,-26px) scale(1.12) rotate(-35deg); } }
  @keyframes hjBurstTR { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.6); } 100% { opacity: 0; transform: translate(20px,-24px) scale(1.12) rotate(35deg); } }
  @keyframes hjBurstBL { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.6); } 100% { opacity: 0; transform: translate(-25px,18px) scale(1.12) rotate(28deg); } }
  @keyframes hjBurstBR { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.6); } 100% { opacity: 0; transform: translate(20px,19px) scale(1.12) rotate(-28deg); } }
  @keyframes hjBurstT  { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.5); } 100% { opacity: 0; transform: translate(-2px,-31px) scale(1.08) rotate(50deg); } }
  @keyframes hjBurstR  { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.5); } 100% { opacity: 0; transform: translate(28px,-1px) scale(1.08) rotate(-50deg); } }
  @keyframes hjFloatBob { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-5px); } }
  @keyframes hjSparkUp {
    0%   { opacity: 0; transform: translateY(4px) scale(0.75); }
    35%  { opacity: 0.95; transform: translateY(-8px) scale(1); }
    100% { opacity: 0; transform: translateY(-20px) scale(0.6); }
  }
  @keyframes hjZzz {
    0%   { opacity: 0; transform: translate(0, 2px) scale(0.8); }
    40%  { opacity: 0.88; }
    100% { opacity: 0; transform: translate(10px, -16px) scale(1.1); }
  }
  @keyframes hjSealPulse { 0%, 100% { transform: none; } }
  @keyframes hjSealFloor {
    0%   { opacity: 0; transform: scale(0.55); }
    22%  { opacity: 0.92; transform: scale(1.0); }
    78%  { opacity: 0.72; transform: scale(1.12); }
    100% { opacity: 0; transform: scale(1.24); }
  }
  @keyframes hjNinjaPoofL {
    0%   { opacity: 0; transform: translate(12px, 6px) scale(0.3); }
    20%  { opacity: 0.95; transform: translate(0px, 0px) scale(1.0); }
    65%  { opacity: 0.62; transform: translate(-14px, -10px) scale(1.28); }
    100% { opacity: 0; transform: translate(-22px, -18px) scale(1.45); }
  }
  @keyframes hjNinjaPoofR {
    0%   { opacity: 0; transform: translate(-12px, 6px) scale(0.3); }
    20%  { opacity: 0.95; transform: translate(0px, 0px) scale(1.0); }
    65%  { opacity: 0.62; transform: translate(14px, -10px) scale(1.28); }
    100% { opacity: 0; transform: translate(22px, -18px) scale(1.45); }
  }
  @keyframes hjGhostSplitL {
    0%   { opacity: 0; transform: translateX(0px) scale(0.95); }
    18%  { opacity: 0.68; transform: translateX(-28px) scale(0.90); }
    58%  { opacity: 0.50; transform: translateX(-56px) scale(0.84); }
    100% { opacity: 0; transform: translateX(-68px) scale(0.80); }
  }
  @keyframes hjGhostSplitR {
    0%   { opacity: 0; transform: translateX(0px) scale(0.95); }
    18%  { opacity: 0.68; transform: translateX(28px) scale(0.90); }
    58%  { opacity: 0.50; transform: translateX(56px) scale(0.84); }
    100% { opacity: 0; transform: translateX(68px) scale(0.80); }
  }
  @keyframes hjPackBob { 0%, 100% { transform: none; } }
  @keyframes hjPackEffort {
    0%, 4%  { opacity: 0; transform: scale(0.6) translateY(2px); }
    18%     { opacity: 0.95; transform: scale(1.05) translateY(-1px); }
    34%     { opacity: 0.35; }
    44%     { opacity: 0.95; transform: scale(1.1) translateY(-2px); }
    52%, 100% { opacity: 0; }
  }
  @keyframes hjPackSnap {
    0%, 48% { opacity: 0; transform: scale(0.3) rotate(0deg); }
    62%     { opacity: 1; transform: scale(1.22) rotate(20deg); }
    86%     { opacity: 0.55; transform: scale(0.9) rotate(40deg); }
    100%    { opacity: 0; transform: scale(0.4) rotate(55deg); }
  }
  @keyframes hjPackNote {
    0%, 50% { opacity: 0; transform: translateY(6px) scale(0.7); }
    68%     { opacity: 0.95; transform: translateY(-2px) scale(1); }
    100%    { opacity: 0; transform: translateY(-16px) scale(0.85); }
  }
  @keyframes hjOrbPulse {
    0%, 100% { transform: scale(1); }
    50%      { transform: scale(1.06); }
  }
  @keyframes hjGearSpin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes hjOrbFloat { 0%, 100% { transform: none; } }
  @keyframes hjConductPulse { 0%, 100% { transform: none; } }
  @keyframes hjHoloPulse {
    0%, 100% { transform: scale(0.96); opacity: 0.62; }
    50%      { transform: scale(1.04); opacity: 0.88; }
  }
  @keyframes hjCodingFocus { 0%, 100% { transform: none; } }
  @keyframes hjReadFocus { 0%, 100% { transform: none; } }
  @keyframes hjGreetSway { 0%, 100% { transform: none; } }
  @keyframes hjGentleHop {
    0%, 100% { transform: translateY(0px) scale(1, 1); }
    20%      { transform: translateY(0px) scale(1.02, 0.975); }
    50%      { transform: translateY(-4.5px) scale(0.985, 1.02); }
    80%      { transform: translateY(0px) scale(1.015, 0.98); }
  }
  @keyframes hjStartleOnce { 0%, 100% { transform: none; } }
  @keyframes hjWorriedBreath { 0%, 100% { transform: none; } }
  @keyframes hjCloneReveal {
    0%   { opacity: 0; transform: scale(0.42); }
    28%  { opacity: 0; transform: scale(0.65); }
    72%  { opacity: 1; transform: scale(1.06); }
    100% { opacity: 0.92; transform: scale(1); }
  }
  @keyframes hjCloneTagIn {
    0%   { opacity: 0; transform: translateY(4px) scale(0.8); }
    100% { opacity: 1; transform: translateY(0px) scale(1); }
  }
  @keyframes hjCloneVanish {
    0%   { opacity: 0.92; transform: scale(1); }
    45%  { opacity: 0.5; transform: scale(0.86); }
    100% { opacity: 0; transform: scale(0.28); }
  }
  @keyframes hjSmokePoofIn {
    0%   { opacity: 0; transform: scale(0.25); }
    20%  { opacity: 0.98; transform: scale(1.18); }
    58%  { opacity: 0.80; transform: scale(1.36) translateY(-5px); }
    100% { opacity: 0; transform: scale(1.52) translateY(-13px); }
  }
  @keyframes hjSmokePoofOut {
    0%   { opacity: 0; transform: scale(0.28); }
    22%  { opacity: 0.98; transform: scale(1.22); }
    62%  { opacity: 0.78; transform: scale(1.40) translateY(-8px); }
    100% { opacity: 0; transform: scale(1.58) translateY(-18px); }
  }

  @media (prefers-reduced-motion: reduce) {
    .pet-img, .pet-actor, .pet-touch-wrap, .pet-buddy-btn, .bf-carrier, .bf-wrap, .pet-buddy-svg, .bf-inner-facet, .bf-glint, .bf-face, .bf-twinkles i, .bf-claude-spokes, .bf-eyes-normal, .buddy-sparks i, .bf-mini-hearts i, .buddy-ring, .fx-item, .fx-seal-floor, .fx-poof, .fx-ghost, .fx-pack-effort, .fx-pack-snap, .fx-pack-note, .fx-handoff-aura .hf-ribbon, .fx-handoff-aura .hf-ring, .fx-crank-puff, .fx-crank-spark, .fx-crank-spark-2, .fx-think-dot, .fx-tangle, .fx-brain-steam, .fx-meditate-halo, .fx-deep-mote, .pet-orb, .bg-drone, .bg-gear-svg, .bg-gear-ic, .pet-holo-ring { animation: none !important; }
  }
`;

export interface PetWidgetHandle {
  root: HTMLElement;
  anchor: HTMLElement;
  perch: HTMLElement;
  buddy: HTMLElement;
  orb: HTMLElement;
  update: (snap: TelemetrySnapshot, previewMood?: PetMood | null, overrideBubble?: string | null) => void;
  setCollapsed: (collapsed: boolean) => void;
  setTheme: (theme: 'dark' | 'light', themeInfo?: TelemetrySnapshot['theme']) => void;
  isCollapsed: () => boolean;
  toggleCard: () => void;
  setCardOpen: (open: boolean) => void;
  isCardOpen: () => boolean;
  setShowBubble: (show: boolean, opts?: { fromHost?: boolean; silent?: boolean }) => void;
  cycleBubble: () => void;
  playIdleDuet: () => void;
  isBubbleVisible: () => boolean;
  setLang: (lang: Lang, opts?: { fromHost?: boolean; silent?: boolean }) => void;
  getLang: () => Lang;
  setDragging: (dragging: boolean) => void;
  setAlwaysOnTop: (val: boolean, opts?: { fromHost?: boolean; silent?: boolean }) => void;
  isAlwaysOnTop: () => boolean;
  setPersonaOverride: (persona: PersonaId | null) => void;
  setClonePreview: (on: boolean) => void;
  isClonePreview: () => boolean;
  getExpectedCloneSlotCount: () => number;
  setBgPreview: (on: boolean) => void;
  isBgPreview: () => boolean;
  setPaused: (paused: boolean) => void;
  setFestival: (festival: FestivalId, outfitMode?: OutfitMode) => Promise<void>;
  getFestival: () => FestivalId;
  setEdgeLayout: (cardBelow: boolean, bubbleBelow: boolean, cardShiftX: number, tipAbove?: boolean) => void;
  setCacheHover: (zone: 'perch' | 'card' | '') => void;
  handleExternalActorHover: (clientX: number, clientY: number) => void;
  closeBuddyWheel: () => void;
  isBuddyWheelOpen: () => boolean;
  triggerPetInteraction: (kind: 'pet' | 'poke', relX?: number, relY?: number) => void;
  getFpsMetrics: () => { renderedFrames: number; mode: string; stripCols: number };
}

export function createPetWidget(
  container: HTMLElement,
  opts?: {
    assetBaseUrl?: string;
    lang?: Lang;
    onToggleCollapse?: (collapsed: boolean) => void;
    onCardToggle?: (open: boolean) => void;
    onBuddyToggleBubble?: (showBubble: boolean) => void;
    onLangChange?: (lang: Lang) => void;
    onToggleAlwaysOnTop?: (alwaysOnTop: boolean) => void;
    onRefreshQuota?: () => void;
    onOutfitChange?: (mode: OutfitMode) => void;
    onInteract?: (action: 'pet' | 'poke', detail: { zone: 'head' | 'cheek' | 'body'; streak: number }) => void;
    loadFestivalPack?: (festivalId: FestivalId) => Promise<FestivalPackMap | null>;
    onFestivalLoaded?: (festivalId: FestivalId, pack: FestivalPackMap | null) => void;
    loadStripUri?: (personaId: PersonaId, actionKey: string, festivalId: FestivalId) => Promise<string | null>;
    onLayoutChange?: () => void;
  },
): PetWidgetHandle {
  const assetBase = opts?.assetBaseUrl ?? '';
  container.innerHTML = `
    <div class="pet-stage" id="petStage" data-mood="idle" data-beat="idle-wink" data-persona="neon" data-temperament="sage" data-theme="dark" data-stroll="false">
      <!-- Hover Frosted Detail Card (Option A: Dual-Group Quotas + Multi-Session Switcher) -->
      <div class="hover-card" id="hoverCard">
        <div class="hc-title">
          <span id="hcTitleText">✦ Hajimi Starlight</span>
          <span class="hc-right">
            <button class="hc-icon-btn" id="hcRefreshBtn" type="button" title="Refresh quotas now" aria-label="Refresh quotas">↻</button>
            <button class="hc-icon-btn active" id="hcBubbleBtn" type="button" title="Toggle overhead status bubble" aria-pressed="true">💬</button>
            <button class="hc-icon-btn" id="hcTopPinBtn" type="button" title="Always on top" aria-pressed="false">📌</button>
            <button class="hc-top-btn" id="hcLangBtn" type="button" title="Switch to 中文">EN</button>
            <button class="hc-close" id="hcClose" type="button" aria-label="Close details" title="Close">×</button>
          </span>
        </div>

        <div class="hc-row">
          <span class="hc-label"><span id="hcCtxLabel">Context</span> <span class="hc-ctx-model" id="hcCtxModel"></span></span>
          <span class="hc-val" id="hcCtxVal">--</span>
          <span class="hc-sub" id="hcCtxPct">--</span>
        </div>
        <div class="hc-bar"><i id="hcCtxBar" style="width:0%;background:#8B7CFF;"></i></div>

        <div class="hc-cache-wrap" id="hcCacheWrap">
          <div class="hc-row hc-cache-row" id="hcCacheRow">
            <span class="hc-label"><span id="hcCacheLabel">Cache</span> <span class="hc-cache-last dim" id="hcCacheLast"></span></span>
            <span class="hc-val" id="hcCacheVal">--</span>
            <span class="hc-sub hc-cache-pct dim" id="hcCachePct">--</span>
          </div>
          <div class="hc-bar hc-cache-bar"><i id="hcCacheBar" style="width:0%;background:#34D399;"></i><span class="hc-bar-tick" id="hcCacheTick"></span></div>
          <div class="hc-cache-models" id="hcCacheModels"></div>
          <div class="cache-tip hc-cache-tip" id="hcCacheTip" role="tooltip"></div>
        </div>

        <div class="hc-swatches">
          <span class="hc-sw-name" id="hcPersonaName">✦ Starlight Hajimi</span>
          <span class="hc-sw-list" id="hcSwList">
            ${PERSONA_ORDER.map((id) => `<button type="button" class="sw-dot" data-pid="${id}" title="" style="background:linear-gradient(135deg,${PERSONA_META[id].color},${PERSONA_META[id].accent2})"></button>`).join('')}
            <button type="button" class="sw-auto active" id="hcSwAuto" title="">Auto</button>
          </span>
        </div>

        <div class="hc-wardrobe">
          <span class="hc-wb-lbl" id="hcWbLbl">Wardrobe</span>
          <span class="hc-wb-list" id="hcWbList">
            <button type="button" class="wb-btn active" data-om="auto" title="">Auto</button>
            <button type="button" class="wb-btn" data-om="normal" title="">✦</button>
            <button type="button" class="wb-btn" data-om="commander" title="">🎖️</button>
            <button type="button" class="wb-btn" data-om="christmas" title="">🎄</button>
            <button type="button" class="wb-btn" data-om="spring" title="">🧧</button>
            <button type="button" class="wb-btn" data-om="midautumn" title="">🌕</button>
            <button type="button" class="wb-btn" data-om="halloween" title="">🎃</button>
          </span>
        </div>

        <div class="hc-affection" id="hcAffection">
          <span class="hc-aff-lv" id="hcAffLv">♡ Lv.1</span>
          <span class="hc-aff-bar"><i id="hcAffFill" style="width:12%;"></i></span>
          <span class="hc-aff-stats" id="hcAffStats">Aff 12 · Pet 0 / Tap 0</span>
        </div>

        <div class="hc-section">
          <div class="hc-sec-head"><span id="hcPoolHead">Quota Pools</span></div>
          <div class="hc-groups" id="hcGroups"></div>
        </div>

        <div class="hc-sub-row" id="hcSubRow"></div>
        <div class="hc-bg-row" id="hcBgRow"></div>

        <div class="hc-foot">
          <span id="hcSource">transcript · agy usage</span>
          <span style="display:inline-flex;gap:4px;">
            <button type="button" class="hc-foot-btn" id="hcClonePreviewBtn" title="">Clones</button>
            <button type="button" class="hc-foot-btn" id="hcBgPreviewBtn" title="">BG</button>
          </span>
        </div>
      </div>

      <!-- Compact Action Pill (hidden in calm idle/sleepy) -->
      <div class="pet-bubble" id="petBubble"></div>
      <div class="status-pills-row">
        <div class="goal-mode-pill" id="goalModePill"></div>
        <div class="clone-count-pill" id="cloneCountPill"></div>
        <div class="bg-task-pill" id="bgTaskPill"></div>
      </div>

      <!-- Living Pixel-Anime Hajimi Anchor -->
      <div class="pet-anchor" id="petAnchor">
        <div class="pet-holo-ring" aria-hidden="true"></div>
        <svg class="fx-meditate-halo" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#F6C177" stroke-width="1.3" stroke-dasharray="6 5" opacity="0.72" />
          <circle cx="60" cy="60" r="44" fill="none" stroke="#A78BFA" stroke-width="1.1" stroke-dasharray="2 6" opacity="0.65" />
          <circle cx="60" cy="6" r="2.6" fill="#FDE68A" />
          <circle cx="114" cy="60" r="2.2" fill="#C4B5FD" />
          <circle cx="60" cy="114" r="2.6" fill="#FDE68A" />
          <circle cx="6" cy="60" r="2.2" fill="#C4B5FD" />
        </svg>
        <div class="pet-clones" id="petClones" aria-hidden="true"></div>
        <div class="pet-bg-orbs" id="petBgOrbs" aria-hidden="true"></div>
        <div class="pet-fx">
          <span class="fx-item fx-code-1">{ }</span>
          <span class="fx-item fx-code-2">=&gt;</span>
          <span class="fx-item fx-q">?</span>
          <span class="fx-think-dot fx-think-dot-1"></span>
          <span class="fx-think-dot fx-think-dot-2"></span>
          <svg class="fx-tangle" viewBox="0 0 28 28" aria-hidden="true">
            <path d="M5 16 C3 7, 16 2, 22 9 C27 16, 17 26, 9 22 C3 19, 8 9, 16 10 C22 11, 21 20, 13 19 C8 18, 9 13, 14 13" fill="none" stroke="#2A2550" stroke-width="4" stroke-linecap="round" opacity="0.45" />
            <path d="M5 16 C3 7, 16 2, 22 9 C27 16, 17 26, 9 22 C3 19, 8 9, 16 10 C22 11, 21 20, 13 19 C8 18, 9 13, 14 13" fill="none" stroke="#FB7185" stroke-width="2.1" stroke-linecap="round" />
          </svg>
          <span class="fx-brain-steam fx-brain-steam-1"></span>
          <span class="fx-brain-steam fx-brain-steam-2"></span>
          <span class="fx-deep-mote fx-deep-mote-1">✦</span>
          <span class="fx-deep-mote fx-deep-mote-2">✳</span>
          <span class="fx-item fx-star-1">✦</span>
          <span class="fx-item fx-star-2">♡</span>
          <span class="fx-item fx-zzz-1">Z</span>
          <span class="fx-item fx-zzz-2">z</span>
          <span class="fx-item fx-sweat">💦</span>
          <svg class="fx-handoff-aura" viewBox="0 0 148 138" aria-hidden="true">
            <defs>
              <linearGradient id="handoffGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#F6C177" />
                <stop offset="50%" stop-color="#C4B5FD" />
                <stop offset="100%" stop-color="#38BDF8" />
              </linearGradient>
            </defs>
            <circle class="hf-ring" cx="74" cy="72" r="56" fill="none" stroke-width="1.6" stroke-dasharray="10 7" opacity="0.58" />
            <circle class="hf-ribbon" cx="74" cy="72" r="62" fill="none" stroke="url(#handoffGrad)" stroke-width="2.2" stroke-linecap="round" />
          </svg>
          <span class="fx-crank-puff fx-crank-puff-1"></span>
          <span class="fx-crank-puff fx-crank-puff-2"></span>
          <span class="fx-crank-spark">✦</span>
          <span class="fx-crank-spark-2">⚡</span>
          <span class="fx-streak fx-streak-1"></span>
          <span class="fx-streak fx-streak-2"></span>
          <span class="fx-streak fx-streak-3"></span>
          <span class="fx-streak fx-streak-4"></span>
          <span class="fx-streak fx-streak-5"></span>
          <span class="fx-seal-floor"></span>
          <span class="fx-poof fx-poof-l"></span>
          <span class="fx-poof fx-poof-r"></span>
          <img class="fx-ghost fx-ghost-l" id="fxGhostL" src="${SPRITES.wink}" alt="" draggable="false" />
          <img class="fx-ghost fx-ghost-r" id="fxGhostR" src="${SPRITES.wink}" alt="" draggable="false" />
          <span class="fx-pack-effort"></span>
          <span class="fx-pack-snap">✦</span>
          <span class="fx-pack-note">♪</span>
          <svg class="fx-paint-arc" viewBox="0 0 44 36" aria-hidden="true">
            <defs>
              <linearGradient id="paintGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#4285F4" />
                <stop offset="35%" stop-color="#FBBC04" />
                <stop offset="70%" stop-color="#34A853" />
                <stop offset="100%" stop-color="#EA4335" />
              </linearGradient>
            </defs>
            <path class="draw-stroke" d="M6 10 Q 22 2 36 22 T 18 30" fill="none" stroke="url(#paintGrad)" stroke-width="2.6" stroke-linecap="round" />
          </svg>
          <span class="fx-paint-dot fx-paint-dot-1"></span>
          <span class="fx-paint-dot fx-paint-dot-2"></span>
          <span class="fx-paint-dot fx-paint-dot-3"></span>
          <span class="fx-handoff-flash" id="fxHandoffFlash" aria-hidden="true"></span>
        </div>

        <div class="pet-shadow" id="petShadow" aria-hidden="true"></div>
        <canvas class="fx-handoff-canvas fx-handoff-back" id="fxHandoffBack" width="0" height="0" aria-hidden="true"></canvas>

        <div class="pet-actor" id="petActor" title="Click to interact">
          <div class="pet-touch-wrap" id="petTouchWrap">
            <div class="pet-flip" id="petFlip">
              <canvas class="pet-gl-canvas" id="petGlCanvas" width="256" height="256" aria-hidden="true"></canvas>
              <canvas class="pet-canvas" id="petCanvas" width="256" height="256" aria-hidden="true"></canvas>
              <img class="pet-img pet-img-prev" id="petImgPrev" src="${SPRITES.idle_open || SPRITES.wink}" alt="" draggable="false" aria-hidden="true" />
              <img class="pet-img" id="petImg" src="${SPRITES.idle_open || SPRITES.wink}" alt="Hajimi Starlight" draggable="false" />
            </div>
          </div>
          <div class="pet-touch-layer" id="petTouchLayer" aria-hidden="true"></div>
        </div>
        <canvas class="fx-handoff-canvas fx-handoff-front" id="fxHandoffFront" width="0" height="0" aria-hidden="true"></canvas>

        <button class="pet-buddy-btn" id="petBuddyBtn" type="button" title="Click: details · Double-click: bubble · Right-click/hold: quick menu" aria-label="Starlight Hub: click details, double-click bubble, right-click quick menu" aria-pressed="true">
          <svg class="buddy-ring" viewBox="0 0 46 46" aria-hidden="true">
            <circle cx="23" cy="23" r="20" fill="none" stroke-width="1.3" stroke-dasharray="4 4" stroke-linecap="round" />
          </svg>
          <span class="buddy-toast" id="buddyToast">Syncing…</span>
          <span class="bf-carrier" id="bfCarrier" aria-hidden="true">
            <span class="buddy-sparks" aria-hidden="true"><i>✦</i><i>✦</i><i>✦</i><i>✦</i><i>✧</i><i>✦</i></span>
            <span class="bf-twinkles" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i></span>
            <span class="buddy-heart" aria-hidden="true">♡</span>
            <span class="bf-mini-hearts" aria-hidden="true"><i>♡</i><i>♡</i></span>
            <span class="bf-wrap" id="bfWrap" aria-hidden="true">
              <svg class="pet-buddy-svg" id="petBuddySvg" viewBox="0 0 48 48" aria-hidden="true">
                <defs>
                  <linearGradient id="bfGradGem" x1="10%" y1="10%" x2="90%" y2="90%">
                    <stop offset="0%" stop-color="#4285F4" />
                    <stop offset="44%" stop-color="#6B8AFD" />
                    <stop offset="76%" stop-color="#9B72CB" />
                    <stop offset="100%" stop-color="#D96570" />
                  </linearGradient>
                  <linearGradient id="bfGradCla" x1="14%" y1="10%" x2="86%" y2="90%">
                    <stop offset="0%" stop-color="#EA9672" />
                    <stop offset="50%" stop-color="#D97757" />
                    <stop offset="100%" stop-color="#C25A39" />
                  </linearGradient>
                </defs>
                <path class="bf-body" id="bfBody" fill="url(#bfGradGem)" d="M24,2.5 C25.8,15.4 32.6,22.2 45.5,24 C32.6,25.8 25.8,32.6 24,45.5 C22.2,32.6 15.4,25.8 2.5,24 C15.4,22.2 22.2,15.4 24,2.5 Z" />
                <path class="bf-inner-facet" d="M24,9.5 C25.1,18.2 29.8,22.9 38.5,24 C29.8,25.1 25.1,29.8 24,38.5 C22.9,29.8 18.2,25.1 9.5,24 C18.2,22.9 22.9,18.2 24,9.5 Z" fill="rgba(255,255,255,0.22)" />
                <g class="bf-claude-rays" id="bfClaudeRays" fill="url(#bfGradCla)" opacity="0">
                  <g class="bf-claude-spokes">
                    <rect x="22.1" y="3.4" width="3.8" height="17.6" rx="1.9" transform="rotate(-3 24 24)" />
                    <rect x="22.3" y="5.0" width="3.4" height="16.0" rx="1.7" transform="rotate(28 24 24)" />
                    <rect x="22.0" y="3.8" width="4.0" height="17.2" rx="2.0" transform="rotate(59 24 24)" />
                    <rect x="22.2" y="4.8" width="3.6" height="16.2" rx="1.8" transform="rotate(91 24 24)" />
                    <rect x="22.1" y="3.6" width="3.8" height="17.4" rx="1.9" transform="rotate(121 24 24)" />
                    <rect x="22.3" y="5.2" width="3.4" height="15.8" rx="1.7" transform="rotate(152 24 24)" />
                    <rect x="22.0" y="3.5" width="4.0" height="17.5" rx="2.0" transform="rotate(182 24 24)" />
                    <rect x="22.3" y="4.9" width="3.4" height="16.1" rx="1.7" transform="rotate(213 24 24)" />
                    <rect x="22.1" y="3.9" width="3.8" height="17.1" rx="1.9" transform="rotate(243 24 24)" />
                    <rect x="22.2" y="5.1" width="3.6" height="15.9" rx="1.8" transform="rotate(274 24 24)" />
                    <rect x="22.0" y="3.7" width="4.0" height="17.3" rx="2.0" transform="rotate(304 24 24)" />
                    <rect x="22.3" y="4.7" width="3.4" height="16.3" rx="1.7" transform="rotate(334 24 24)" />
                  </g>
                  <circle class="bf-claude-core" cx="24" cy="24" r="8.5" />
                </g>
                <ellipse class="bf-spec" cx="20.4" cy="18.8" rx="2.4" ry="1.2" transform="rotate(-32 20.4 18.8)" fill="rgba(255,255,255,0.58)" />
                <path class="bf-glint" d="M31,11 L31.9,13.6 L34.5,14.5 L31.9,15.4 L31,18 L30.1,15.4 L27.5,14.5 L30.1,13.6 Z" fill="#FFFFFF" />
                <g class="bf-face">
                  <g class="bf-cheeks">
                    <ellipse cx="18.4" cy="25.6" rx="1.5" ry="0.9" fill="#FDA4AF" />
                    <ellipse cx="29.6" cy="25.6" rx="1.5" ry="0.9" fill="#FDA4AF" />
                  </g>
                  <g class="bf-eyes-normal" fill="#FFFFFF" opacity="0.92">
                    <ellipse cx="21.0" cy="23.5" rx="1.15" ry="1.45" />
                    <ellipse cx="27.0" cy="23.5" rx="1.15" ry="1.45" />
                  </g>
                  <g class="bf-eyes-happy" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round">
                    <path d="M19.5,23.8 Q21.0,21.8 22.5,23.8" />
                    <path d="M25.5,23.8 Q27.0,21.8 28.5,23.8" />
                  </g>
                  <g class="bf-eyes-sleep" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity="0.88">
                    <path d="M19.6,23.6 Q21.0,25.0 22.4,23.6" />
                    <path d="M25.6,23.6 Q27.0,25.0 28.4,23.6" />
                  </g>
                  <g class="bf-eyes-warn" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19.6,22.4 L22.0,23.6 L19.6,24.8" />
                    <path d="M28.4,22.4 L26.0,23.6 L28.4,24.8" />
                  </g>
                  <path class="bf-sweat" d="M33.2,14.0 C33.2,14.0 35.4,17.0 35.4,18.2 C35.4,19.3 34.4,20.2 33.2,20.2 C32.0,20.2 31.0,19.3 31.0,18.2 C31.0,17.0 33.2,14.0 33.2,14.0 Z" fill="#E0F2FE" stroke="#4285F4" stroke-width="0.9" />
                  <path d="M22.2,26.2 Q24,27.8 25.8,26.2" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity="0.92" />
                </g>
              </svg>
            </span>
          </span>
        </button>

        <div class="buddy-wheel" id="buddyWheel" role="menu" aria-label="Starlight quick menu">
          <button type="button" class="bw-btn active" data-bact="bubble" role="menuitem" title="Toggle overhead status bubble">💬</button>
          <button type="button" class="bw-btn" data-bact="top" role="menuitem" title="Toggle always on top">📌</button>
          <button type="button" class="bw-btn" data-bact="pet" role="menuitem" title="Headpat (+2 affection)">🫶</button>
          <button type="button" class="bw-btn" data-bact="collapse" role="menuitem" title="Collapse to star orb">🌙</button>
        </div>
      </div>

      <!-- Frosted Starlight Perch: 5h & Weekly Quotas + Top Context Aura -->
      <div class="perch" id="petPerch">
        <div class="ctx-aura"><i id="ctxAuraFill"></i></div>
        <span class="perch-aot-badge" id="perchAotBadge" title="Always on top">📌</span>
        <div class="q-cell">
          <span class="q-dot gold" id="dot5h"></span>
          <span class="q-lbl">5h</span>
          <span class="q-num" id="num5h">--</span>
          <span class="q-meter"><i id="bar5h" style="width:0%;background:#F6C177;"></i></span>
        </div>
        <div class="perch-sep"></div>
        <div class="q-cell">
          <span class="q-dot blue" id="dotWk"></span>
          <span class="q-lbl" id="perchWkLbl">Wk</span>
          <span class="q-num" id="numWk">--</span>
          <span class="q-meter"><i id="barWk" style="width:0%;background:#60A5FA;"></i></span>
        </div>
        <div class="perch-sep"></div>
        <div class="q-cell" id="perchCacheCell">
          <span class="q-dot dim" id="dotCache"></span>
          <span class="q-lbl" id="perchCacheLbl">Hit</span>
          <span class="q-num" id="numCache">--</span>
          <span class="q-meter q-meter-cache"><i id="barCache" style="width:0%;background:#34D399;"></i><span class="q-tick" id="tickCacheLast"></span></span>
          <div class="cache-tip perch-cache-tip" id="perchCacheTip" role="tooltip"></div>
        </div>
      </div>

      <!-- Collapsed Starlight Orb -->
      <div class="pet-orb" id="petOrb">
        <span class="orb-emblem" id="orbEmblem">✦</span>
        <span class="orb-dot" id="orbDot"></span>
      </div>
    </div>
  `;

  const stage = container.querySelector('#petStage') as HTMLElement;
  const anchor = container.querySelector('#petAnchor') as HTMLElement;
  const actor = container.querySelector('#petActor') as HTMLElement;
  const petTouchWrap = container.querySelector('#petTouchWrap') as HTMLElement;
  const petTouchLayer = container.querySelector('#petTouchLayer') as HTMLElement;
  const petFlip = container.querySelector('#petFlip') as HTMLElement;
  const petGlCanvas = container.querySelector('#petGlCanvas') as HTMLCanvasElement;
  const meshRenderer = createPetMeshRenderer(petGlCanvas);
  const petCanvas = container.querySelector('#petCanvas') as HTMLCanvasElement;
  const petCtx = petCanvas.getContext('2d');
  const fxHandoffFlash = container.querySelector('#fxHandoffFlash') as HTMLElement;
  const fxHandoffBack = container.querySelector('#fxHandoffBack') as HTMLCanvasElement;
  const fxHandoffBackCtx = fxHandoffBack.getContext('2d');
  const fxHandoffFront = container.querySelector('#fxHandoffFront') as HTMLCanvasElement;
  const fxHandoffFrontCtx = fxHandoffFront.getContext('2d');
  const petShadow = container.querySelector('#petShadow') as HTMLElement;
  const perch = container.querySelector('#petPerch') as HTMLElement;
  const buddyBtn = container.querySelector('#petBuddyBtn') as HTMLButtonElement;
  const bfCarrier = container.querySelector('#bfCarrier') as HTMLElement;
  const bfWrap = container.querySelector('#bfWrap') as HTMLElement;
  const buddyWheel = container.querySelector('#buddyWheel') as HTMLElement;
  const bfBody = container.querySelector('#bfBody') as SVGPathElement;
  const bfClaudeRays = container.querySelector('#bfClaudeRays') as SVGGElement;
  const buddySparkIcons = Array.from(container.querySelectorAll('.buddy-sparks i')) as HTMLElement[];
  const buddyTwinkleIcons = Array.from(container.querySelectorAll('.bf-twinkles i')) as HTMLElement[];
  const wbNormalBtn = container.querySelector('.wb-btn[data-om="normal"]') as HTMLButtonElement | null;
  const fxStar1 = container.querySelector('.fx-star-1') as HTMLElement | null;
  const fxDeepMote1 = container.querySelector('.fx-deep-mote-1') as HTMLElement | null;
  const fxCrankSpark = container.querySelector('.fx-crank-spark') as HTMLElement | null;
  const fxPackSnap = container.querySelector('.fx-pack-snap') as HTMLElement | null;
  const paintGradStops = Array.from(container.querySelectorAll('#paintGrad stop')) as SVGStopElement[];
  const buddyToast = container.querySelector('#buddyToast') as HTMLElement;
  const orb = container.querySelector('#petOrb') as HTMLElement;
  const orbEmblem = container.querySelector('#orbEmblem') as HTMLElement | null;
  const orbDot = container.querySelector('#orbDot') as HTMLElement;
  const petImgPrev = container.querySelector('#petImgPrev') as HTMLImageElement;
  const petImg = container.querySelector('#petImg') as HTMLImageElement;
  const fxGhostL = container.querySelector('#fxGhostL') as HTMLImageElement;
  const fxGhostR = container.querySelector('#fxGhostR') as HTMLImageElement;
  const bubbleEl = container.querySelector('#petBubble') as HTMLElement;

  const ctxAuraFill = container.querySelector('#ctxAuraFill') as HTMLElement;
  const dot5h = container.querySelector('#dot5h') as HTMLElement;
  const num5h = container.querySelector('#num5h') as HTMLElement;
  const bar5h = container.querySelector('#bar5h') as HTMLElement;
  const dotWk = container.querySelector('#dotWk') as HTMLElement;
  const numWk = container.querySelector('#numWk') as HTMLElement;
  const barWk = container.querySelector('#barWk') as HTMLElement;
  const dotCache = container.querySelector('#dotCache') as HTMLElement;
  const numCache = container.querySelector('#numCache') as HTMLElement;
  const barCache = container.querySelector('#barCache') as HTMLElement;
  const tickCacheLast = container.querySelector('#tickCacheLast') as HTMLElement;
  const perchCacheTip = container.querySelector('#perchCacheTip') as HTMLElement;

  const hcTitleText = container.querySelector('#hcTitleText') as HTMLElement;
  const hcRefreshBtn = container.querySelector('#hcRefreshBtn') as HTMLButtonElement;
  const hcLangBtn = container.querySelector('#hcLangBtn') as HTMLButtonElement;
  const hcBubbleBtn = container.querySelector('#hcBubbleBtn') as HTMLButtonElement;
  const hcTopPinBtn = container.querySelector('#hcTopPinBtn') as HTMLButtonElement;
  const hcCtxLabel = container.querySelector('#hcCtxLabel') as HTMLElement;
  const hcCacheRow = container.querySelector('#hcCacheRow') as HTMLElement;
  const hcCacheLabel = container.querySelector('#hcCacheLabel') as HTMLElement;
  const hcCacheLast = container.querySelector('#hcCacheLast') as HTMLElement;
  const hcCacheVal = container.querySelector('#hcCacheVal') as HTMLElement;
  const hcCachePct = container.querySelector('#hcCachePct') as HTMLElement;
  const hcCacheBar = container.querySelector('#hcCacheBar') as HTMLElement;
  const hcCacheTick = container.querySelector('#hcCacheTick') as HTMLElement;
  const hcCacheModels = container.querySelector('#hcCacheModels') as HTMLElement;
  const hcCacheTip = container.querySelector('#hcCacheTip') as HTMLElement;
  const hcWbLbl = container.querySelector('#hcWbLbl') as HTMLElement;
  const hcPoolHead = container.querySelector('#hcPoolHead') as HTMLElement;
  const hoverCard = container.querySelector('#hoverCard') as HTMLElement;
  const perchWkLbl = container.querySelector('#perchWkLbl') as HTMLElement;
  const perchCacheLbl = container.querySelector('#perchCacheLbl') as HTMLElement;
  const perchAotBadge = container.querySelector('#perchAotBadge') as HTMLElement;
  const hcAffection = container.querySelector('#hcAffection') as HTMLElement;
  const hcAffLv = container.querySelector('#hcAffLv') as HTMLElement;
  const hcAffFill = container.querySelector('#hcAffFill') as HTMLElement;
  const hcAffStats = container.querySelector('#hcAffStats') as HTMLElement;
  const hcCtxModel = container.querySelector('#hcCtxModel') as HTMLElement;
  const hcCtxVal = container.querySelector('#hcCtxVal') as HTMLElement;
  const hcCtxPct = container.querySelector('#hcCtxPct') as HTMLElement;
  const hcCtxBar = container.querySelector('#hcCtxBar') as HTMLElement;
  const hcGroups = container.querySelector('#hcGroups') as HTMLElement;
  const hcPersonaName = container.querySelector('#hcPersonaName') as HTMLElement;
  const hcSwList = container.querySelector('#hcSwList') as HTMLElement;
  const hcSwAuto = container.querySelector('#hcSwAuto') as HTMLButtonElement;
  const hcWbList = container.querySelector('#hcWbList') as HTMLElement;
  const petClones = container.querySelector('#petClones') as HTMLElement;
  const petBgOrbs = container.querySelector('#petBgOrbs') as HTMLElement;
  const cloneCountPill = container.querySelector('#cloneCountPill') as HTMLElement;
  const bgTaskPill = container.querySelector('#bgTaskPill') as HTMLElement;
  const goalModePill = container.querySelector('#goalModePill') as HTMLElement;
  const hcSubRow = container.querySelector('#hcSubRow') as HTMLElement;
  const hcBgRow = container.querySelector('#hcBgRow') as HTMLElement;
  const hcClonePreviewBtn = container.querySelector('#hcClonePreviewBtn') as HTMLButtonElement;
  const hcBgPreviewBtn = container.querySelector('#hcBgPreviewBtn') as HTMLButtonElement;
  const hcSource = container.querySelector('#hcSource') as HTMLElement;
  const hcClose = container.querySelector('#hcClose') as HTMLButtonElement;

  let collapsed = false;
  let paused = false;
  let cardOpen = false;
  let wheelOpen = false;
  let showBubble = true;
  let alwaysOnTop = false;
  let currentLang: Lang = normalizeLang(opts?.lang);
  let localLangOverrideUntil = 0;
  let isDraggingState = false;
  let localAffection = 12;
  let localPats = 0;
  let localPlays = 0;
  let localInteractSyncUntil = 0;
  let interactBubbleUntil = 0;
  let interactBubbleText = '';
  let interactRestoreTimer: number | null = null;
  let interactBubbleTimer: number | null = null;
  let localTopOverrideUntil = 0;
  let previewClones = false;
  let previewBgTasks = false;
  let lastBgSig = '';
  let cloneSummonTimer: number | null = null;
  let cloneExpireTimer: number | null = null;
  let lastCloneSig = '';
  let localBubbleOverrideUntil = 0;
  let currentPersona: PersonaId = 'neon';
  let overridePersona: PersonaId | null = null;
  let currentFestival: FestivalId = 'normal';
  let desiredFestival: FestivalId = 'normal';
  let currentOutfitMode: OutfitMode = 'auto';
  let localOutfitOverrideUntil = 0;
  const festivalCache: Partial<Record<FestivalId, FestivalPackMap>> = {};
  const festivalInFlight: Partial<Record<FestivalId, Promise<FestivalPackMap | null>>> = {};
  let lastSnap: TelemetrySnapshot | null = null;
  let runTimer: number | null = null;
  let runIdx = 0;
  let handoffRaf: number | null = null;
  let handoffLoopTimer: number | null = null;
  let handoffGen = 0;
  let activeHandoffTarget: { src: string; pid: PersonaId; nonDaily: boolean; modelPending: boolean } | null = null;
  let lastLiveOrchRole: 'commander' | 'executor' | 'solo' | '' = '';
  let lastLiveConvId = '';
  let lastLiveRenderedSrc = '';
  let lastLivePersona: PersonaId = 'neon';
  let pendingLiveHandoff: {
    fromSrc: string;
    fromPersona: PersonaId;
    fromFestival: FestivalId;
    dir: 'to-commander' | 'to-executor';
    modelPending?: boolean;
  } | null = null;
  let lastMood: PetMood | '' = '';
  let lastCustomBaseBubble = '';
  let lastPreviewMode = false;
  let poseStartedAt = 0;
  let pendingTransition: { mood: PetMood; snap: TelemetrySnapshot; bubble: string; previewMode: boolean } | null = null;
  let postHandoffTransition: { mood: PetMood; snap: TelemetrySnapshot; bubble: string; previewMode: boolean } | null = null;
  let pendingTimer: number | null = null;
  let settleTimer: number | null = null;
  let settleSeq = 0;
  let countdownTimer: number | null = null;
  let layoutTimer: number | null = null;

  function notifyLayoutChange(): void {
    opts?.onLayoutChange?.();
    if (layoutTimer !== null) window.clearTimeout(layoutTimer);
    layoutTimer = window.setTimeout(() => {
      layoutTimer = null;
      opts?.onLayoutChange?.();
    }, 230);
  }

  // Strict 1-to-1 pose mapping matching Antigravity's actual live run state (zero cross-pose mixing)
  interface BeatSpec {
    beat: string;
    frames: string[];
    frameMs?: number;
    flipCycle?: boolean;
    patrolMs?: number;
  }

  function inferPersonaId(modelName: string, explicit?: string): PersonaId {
    if (explicit && explicit in PERSONA_META) return explicit as PersonaId;
    const low = (modelName || '').toLowerCase();
    if (low.includes('opus')) return 'opus';
    if (low.includes('sonnet') || low.includes('claude')) return 'sonnet';
    if (low.includes('hydrogen')) return 'hydrogen';
    if (low.includes('helium')) return 'helium';
    if (low.includes('carbon') || low === 'gemini-pro-orchestrator') return 'carbon';
    return 'neon';
  }

  function isClaudePersona(pid: PersonaId = currentPersona): boolean {
    return pid === 'opus' || pid === 'sonnet';
  }

  function getSpritesFor(personaId: PersonaId = currentPersona, fid: FestivalId = currentFestival): Record<string, string> {
    const base = PERSONA_SPRITES[personaId] || PERSONA_SPRITES.neon;
    if (fid !== 'normal') {
      const fPack = festivalCache[fid]?.[personaId] || window.__HAJIMI_FESTIVAL_PACKS__?.[fid]?.[personaId];
      if (fPack) {
        return {
          ...base,
          ...fPack,
          // Never leak Normal clothes into Commander/Holiday idle, greet, cheer, or celebrate poses!
          idle_open: fPack.idle_open || fPack.greet || fPack.wink || base.idle_open,
          cheer: fPack.cheer || fPack.greet || fPack.jump || base.cheer,
          celebrate: fPack.celebrate || fPack.jump || fPack.greet || base.celebrate,
          goal: fPack.goal || fPack.greet || base.goal,
        };
      }
    }
    return base;
  }

  function getActiveSprites(personaId: PersonaId = currentPersona): Record<string, string> {
    return getSpritesFor(personaId, currentFestival);
  }

  function getFestivalOnlyPack(personaId: PersonaId = currentPersona): Record<string, string> | null {
    if (currentFestival === 'normal') return null;
    return festivalCache[currentFestival]?.[personaId] || window.__HAJIMI_FESTIVAL_PACKS__?.[currentFestival]?.[personaId] || null;
  }

  function getCompatibleBlinkSprite(personaId: PersonaId = currentPersona): string | undefined {
    if (currentFestival === 'normal') {
      const base = PERSONA_SPRITES[personaId] || PERSONA_SPRITES.neon;
      return base.wink && base.wink !== base.idle_open ? base.wink : undefined;
    }
    const fPack = getFestivalOnlyPack(personaId);
    return fPack?.idle_blink && fPack?.idle_open && fPack.idle_blink !== fPack.idle_open
      ? fPack.idle_blink
      : undefined;
  }

  function loadFestivalScript(fid: FestivalId): Promise<FestivalPackMap | null> {
    return new Promise((resolve) => {
      const existing = window.__HAJIMI_FESTIVAL_PACKS__?.[fid];
      if (existing) {
        resolve(existing);
        return;
      }
      const base = assetBase || '../assets/pet/';
      const el = document.createElement('script');
      el.src = `${base}festivals/${fid}.js?v=844`;
      el.async = true;
      el.onload = () => resolve(window.__HAJIMI_FESTIVAL_PACKS__?.[fid] || null);
      el.onerror = () => resolve(null);
      document.head.appendChild(el);
    });
  }

  async function ensureFestivalPack(fid: FestivalId): Promise<FestivalPackMap | null> {
    if (fid === 'normal') return null;
    if (festivalCache[fid]) return festivalCache[fid]!;
    if (window.__HAJIMI_FESTIVAL_PACKS__?.[fid]) {
      festivalCache[fid] = window.__HAJIMI_FESTIVAL_PACKS__![fid]!;
      return festivalCache[fid]!;
    }
    if (!festivalInFlight[fid]) {
      const loader = opts?.loadFestivalPack
        ? opts.loadFestivalPack(fid)
        : loadFestivalScript(fid);
      festivalInFlight[fid] = loader.then((pack) => {
        delete festivalInFlight[fid];
        if (pack) festivalCache[fid] = pack;
        return pack;
      }).catch(() => {
        delete festivalInFlight[fid];
        return null;
      });
    }
    return festivalInFlight[fid]!;
  }

  const hcWbBtns = Array.from(hcWbList.querySelectorAll<HTMLButtonElement>('.wb-btn'));
  const hcSwDots = Array.from(hcSwList.querySelectorAll<HTMLButtonElement>('.sw-dot'));
  let lastWardrobeMode: OutfitMode | '' = '';
  let lastTemperamentPid: PersonaId | '' = '';
  let lastPersonaUiSig = '';
  let lastOrbClaude: boolean | null = null;

  function applyWardrobeUi(mode: OutfitMode): void {
    if (mode === lastWardrobeMode) return;
    lastWardrobeMode = mode;
    for (let i = 0; i < hcWbBtns.length; i++) {
      hcWbBtns[i].classList.toggle('active', hcWbBtns[i].dataset.om === mode);
    }
  }

  function commitFestivalChange(fid: FestivalId, reRenderPose = true): void {
    if (currentFestival === fid) {
      applyPersonaUi(currentPersona);
      return;
    }
    currentFestival = fid;
    lastPersonaUiSig = '';
    stage.dataset.festival = fid;
    const inHandoff = handoffRaf !== null || pendingLiveHandoff !== null;
    if (!inHandoff) {
      stage.classList.remove('persona-swap');
      void stage.offsetWidth;
      stage.classList.add('persona-swap');
      window.setTimeout(() => stage.classList.remove('persona-swap'), 380);
    } else {
      stage.classList.remove('persona-swap');
    }
    applyPersonaUi(currentPersona);

    // If a live handoff spin is currently mid-flight, update its landing sprite seamlessly
    // instead of cancelling/restarting the transformation animation.
    if (handoffRaf !== null && activeHandoffTarget) {
      const nextPack = getActiveSprites(activeHandoffTarget.pid);
      const nextIdle = nextPack.idle_open || nextPack.greet || nextPack.wink || SPRITES.wink;
      activeHandoffTarget.src = nextIdle;
      activeHandoffTarget.nonDaily = fid !== 'normal';
      getCachedImage(nextIdle);
    } else if (reRenderPose && !pendingLiveHandoff) {
      if (lastSnap && !collapsed) {
        applyStatePose((lastMood || 'idle') as PetMood, lastSnap);
      } else {
        petImg.src = getActiveSprites(currentPersona).wink || SPRITES.wink;
      }
    }
    lastCloneSig = '';
    if (previewClones) {
      renderClones(PREVIEW_CLONES, PREVIEW_CLONES.length);
    } else if (lastSnap?.subagents) {
      renderClones(lastSnap.subagents, lastSnap.subagentCount || lastSnap.subagents.length);
    }
  }

  function applyFestivalSyncIfReady(fid: FestivalId, outfitMode?: OutfitMode, reRenderPose = false): boolean {
    desiredFestival = fid;
    if (outfitMode) {
      currentOutfitMode = outfitMode;
      applyWardrobeUi(outfitMode);
    }
    if (fid === 'normal') {
      opts?.onFestivalLoaded?.('normal', null);
      commitFestivalChange('normal', reRenderPose);
      return true;
    }
    const cached = festivalCache[fid] || window.__HAJIMI_FESTIVAL_PACKS__?.[fid];
    if (cached) {
      festivalCache[fid] = cached;
      opts?.onFestivalLoaded?.(fid, cached);
      commitFestivalChange(fid, reRenderPose);
      return true;
    }
    return false;
  }

  async function setFestival(fid: FestivalId, outfitMode?: OutfitMode): Promise<void> {
    if (applyFestivalSyncIfReady(fid, outfitMode, true)) {
      return;
    }
    const pack = await ensureFestivalPack(fid);
    if (!pack || desiredFestival !== fid) return;
    opts?.onFestivalLoaded?.(fid, pack);
    commitFestivalChange(fid, true);
  }

  hcWbBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const mode = (btn.dataset.om || 'auto') as OutfitMode;
      currentOutfitMode = mode;
      localOutfitOverrideUntil = Date.now() + 2000;
      applyWardrobeUi(mode);
      const targetFid: FestivalId = mode === 'auto'
        ? (lastSnap?.festival?.autoTarget || (lastSnap?.orchestrator?.role === 'commander' ? 'commander' : (lastSnap?.festival?.detectedToday || 'normal')))
        : mode;
      void setFestival(targetFid, mode);
      opts?.onOutfitChange?.(mode);
    });
  });

  function applyPersonaTemperament(pid: PersonaId): void {
    if (pid === lastTemperamentPid) return;
    lastTemperamentPid = pid;
    const t = PERSONA_TEMPERAMENT[pid] || PERSONA_TEMPERAMENT.neon;
    stage.dataset.temperament = t.tier;
    stage.style.setProperty('--read-dur', `${t.readDurSec}s`);
    stage.style.setProperty('--task-beat', `${t.taskDurSec}s`);
    stage.style.setProperty('--think-dur', `${t.thinkDurSec}s`);
    stage.style.setProperty('--code-beat', `${t.codeBeatSec}s`);
    stage.style.setProperty('--draw-dur', `${((t.drawMs * 5) / 1000).toFixed(2)}s`);
    stage.style.setProperty('--compact-dur', `${((t.compactMs * 2) / 1000).toFixed(2)}s`);
    stage.style.setProperty('--summon-dur', `${((t.summonMs * 2.7) / 1000).toFixed(2)}s`);
    stage.style.setProperty('--bg-dur', `${((t.bgMs * 5.6) / 1000).toFixed(2)}s`);
    stage.style.setProperty('--bg-gear-dur', `${t.bgGearSec}s`);
    stage.style.setProperty('--err-dur', `${t.errDurSec}s`);
    stage.style.setProperty('--idle-dur', `${t.idleDurSec}s`);
    stage.style.setProperty('--sleep-dur', `${t.sleepDurSec}s`);
  }

  const ORB_GEMINI_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="orbGemGrad" x1="10%" y1="10%" x2="90%" y2="90%"><stop offset="0%" stop-color="#4285F4"/><stop offset="48%" stop-color="#9B72CB"/><stop offset="100%" stop-color="#F6C177"/></linearGradient></defs><path fill="url(#orbGemGrad)" d="M12,1.6 C13.0,8.2 15.8,11.0 22.4,12 C15.8,13.0 13.0,15.8 12,22.4 C11.0,15.8 8.2,13.0 1.6,12 C8.2,11.0 11.0,8.2 12,1.6 Z"/></svg>`;
  const ORB_CLAUDE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#D97757"><rect x="11.05" y="1.7" width="1.9" height="8.8" rx="0.95" transform="rotate(-3 12 12)"/><rect x="11.15" y="2.5" width="1.7" height="8.0" rx="0.85" transform="rotate(28 12 12)"/><rect x="11.0" y="1.9" width="2.0" height="8.6" rx="1.0" transform="rotate(59 12 12)"/><rect x="11.1" y="2.4" width="1.8" height="8.1" rx="0.9" transform="rotate(91 12 12)"/><rect x="11.05" y="1.8" width="1.9" height="8.7" rx="0.95" transform="rotate(121 12 12)"/><rect x="11.15" y="2.6" width="1.7" height="7.9" rx="0.85" transform="rotate(152 12 12)"/><rect x="11.0" y="1.75" width="2.0" height="8.75" rx="1.0" transform="rotate(182 12 12)"/><rect x="11.15" y="2.45" width="1.7" height="8.05" rx="0.85" transform="rotate(213 12 12)"/><rect x="11.05" y="1.95" width="1.9" height="8.55" rx="0.95" transform="rotate(243 12 12)"/><rect x="11.1" y="2.55" width="1.8" height="7.95" rx="0.9" transform="rotate(274 12 12)"/><rect x="11.0" y="1.85" width="2.0" height="8.65" rx="1.0" transform="rotate(304 12 12)"/><rect x="11.15" y="2.35" width="1.7" height="8.15" rx="0.85" transform="rotate(334 12 12)"/><circle cx="12" cy="12" r="4.25"/></g></svg>`;

  function applyPersonaUi(active: PersonaId): void {
    const orchRole = lastSnap?.orchestrator?.role || '';
    const orchEnabled = lastSnap?.orchestrator?.enabled ? 1 : 0;
    const sig = `${active}|${currentFestival}|${currentLang}|${orchRole}|${orchEnabled}|${overridePersona ?? ''}`;
    if (sig === lastPersonaUiSig) return;
    lastPersonaUiSig = sig;

    applyPersonaTemperament(active);
    const meta = PERSONA_I18N[currentLang][active];
    const ui = UI_STRINGS[currentLang];
    const claude = isClaudePersona(active);
    const emblem = claude ? '✳' : '✦';
    if (lastOrbClaude !== claude) {
      lastOrbClaude = claude;
      buddyBtn.classList.toggle('is-claude', claude);
      bfBody.setAttribute('fill', claude ? 'url(#bfGradCla)' : 'url(#bfGradGem)');
      syncFamiliarGeometry(morphCurrent);
      if (orbEmblem) orbEmblem.innerHTML = claude ? ORB_CLAUDE_SVG : ORB_GEMINI_SVG;
      if (wbNormalBtn) wbNormalBtn.textContent = emblem;
      if (fxStar1) fxStar1.textContent = emblem;
      if (fxDeepMote1) fxDeepMote1.textContent = emblem;
      if (fxCrankSpark) fxCrankSpark.textContent = emblem;
      if (fxPackSnap) fxPackSnap.textContent = emblem;
      buddySparkIcons.forEach((el, idx) => { el.textContent = idx === 4 ? '✧' : emblem; });
      buddyTwinkleIcons.forEach((el, idx) => { el.textContent = idx === 1 ? '✧' : emblem; });
      const gradCols = claude
        ? ['#D97757', '#F6C177', '#FDA4AF', '#FDE68A']
        : ['#4285F4', '#FBBC04', '#34A853', '#EA4335'];
      paintGradStops.forEach((st, idx) => {
        if (gradCols[idx]) st.setAttribute('stop-color', gradCols[idx]);
      });
    }
    const fBadge = currentFestival !== 'normal' ? ` ${FESTIVAL_META[currentFestival].emoji}` : '';
    hcTitleText.textContent = (claude ? (currentLang === 'zh' ? '✳ Claude 伴侣' : '✳ Claude') : (currentLang === 'zh' ? '✦ 哈基米星夜' : '✦ Hajimi')) + fBadge;
    const rolePill = orchRole === 'commander'
      ? `<span class="hc-role-pill commander">🎖️ ${escHtml(ui.roleCommander)}</span>`
      : orchRole === 'executor' && orchEnabled
        ? `<span class="hc-role-pill executor">⚡ ${escHtml(ui.roleExecutor)}</span>`
        : '';
    hcPersonaName.innerHTML = `<span class="hc-sw-title">${emblem} ${escHtml(meta.name)}</span>${rolePill}`;
    hcSwAuto.classList.toggle('active', overridePersona === null);
    for (let i = 0; i < hcSwDots.length; i++) {
      hcSwDots[i].classList.toggle('active', hcSwDots[i].dataset.pid === active);
    }
    if (activeCloneDom.size > 0) updateClonePillsAndSlots(activeCloneDom.size);
    if (lastMood) applyBubble(lastMood);
  }

  function switchPersonaIfNeeded(target: PersonaId, snap: TelemetrySnapshot | null, reRenderPose = true): void {
    if (target === currentPersona) {
      applyPersonaUi(target);
      return;
    }
    currentPersona = target;
    stage.dataset.persona = target;
    clearBuddyTrick();
    stopMoodCompanionLoop();
    const inHandoff = handoffRaf !== null || pendingLiveHandoff !== null;
    if (!inHandoff) {
      stage.classList.remove('persona-swap');
      void stage.offsetWidth;
      stage.classList.add('persona-swap');
      window.setTimeout(() => stage.classList.remove('persona-swap'), 380);
    } else {
      stage.classList.remove('persona-swap');
    }
    applyPersonaUi(target);
    // If a live handoff spin is currently mid-flight (e.g. Commander->Executor model arrives
    // shortly after exit_plan_mode), seamlessly redirect the landing persona & outfit!
    if (handoffRaf !== null && activeHandoffTarget) {
      const nextPack = getActiveSprites(target);
      const nextIdle = nextPack.idle_open || nextPack.greet || nextPack.wink || SPRITES.wink;
      activeHandoffTarget.pid = target;
      activeHandoffTarget.src = nextIdle;
      activeHandoffTarget.nonDaily = currentFestival !== 'normal';
      activeHandoffTarget.modelPending = false;
      getStripFor(target, 'spin', true);
      getCachedImage(nextIdle);
    } else if (reRenderPose && !pendingLiveHandoff) {
      if (snap && !collapsed) {
        applyStatePose((lastMood || 'idle') as PetMood, snap);
      } else if (!snap) {
        const pack = getActiveSprites(target);
        petImg.src = pack.wink || SPRITES.wink;
      }
    }
  }

  function setPersonaOverride(persona: PersonaId | null): void {
    overridePersona = persona;
    const target = persona ?? (lastSnap ? inferPersonaId(lastSnap.modelName, lastSnap.personaId) : 'neon');
    switchPersonaIfNeeded(target, lastSnap);
  }

  hcSwList.querySelectorAll<HTMLButtonElement>('.sw-dot').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const pid = btn.dataset.pid as PersonaId;
      if (pid && pid in PERSONA_META) {
        setPersonaOverride(overridePersona === pid ? null : pid);
      }
    });
  });
  hcSwAuto.addEventListener('click', (e) => {
    e.stopPropagation();
    setPersonaOverride(null);
  });

  // =========================================================================
  // Double-Buffered Frame Swapper + Starlight Familiar 2.0 Bezier Morph Engine
  // + Unified 60fps rAF Gait & Patrol Engine (zero idle CPU!)
  // =========================================================================
  let currentFrameSrc = petImg.src;
  let crossfadeRaf: number | null = null;
  function setPetFrame(src: string, _instant = true): void {
    if (!src || src === currentFrameSrc) return;
    currentFrameSrc = src;
    if (crossfadeRaf !== null) {
      cancelAnimationFrame(crossfadeRaf);
      crossfadeRaf = null;
    }
    petImgPrev.classList.remove('fading');
    petImg.src = src;
  }

  // Authentic razor-sharp Gemini 4-point sparkle Bezier silhouette (26 numeric coordinates)
  const STAR_NUMS = [
    24, 2.5, 25.8, 15.4, 32.6, 22.2, 45.5, 24,
    32.6, 25.8, 25.8, 32.6, 24, 45.5,
    22.2, 32.6, 15.4, 25.8, 2.5, 24,
    15.4, 22.2, 22.2, 15.4, 24, 2.5,
  ];
  const JELLY_NUMS = [
    24, 10.2, 32.8, 10.2, 39.2, 22.8, 38.8, 31.2,
    38.4, 38.0, 31.2, 37.8, 24, 34.4,
    16.8, 37.8, 9.6, 38.0, 9.2, 31.2,
    8.8, 22.8, 15.2, 10.2, 24, 10.2,
  ];
  function buildMorphPath(t: number): string {
    const v = STAR_NUMS.map((a, i) => (a + (JELLY_NUMS[i] - a) * t).toFixed(1));
    return `M${v[0]},${v[1]} C${v[2]},${v[3]} ${v[4]},${v[5]} ${v[6]},${v[7]} C${v[8]},${v[9]} ${v[10]},${v[11]} ${v[12]},${v[13]} C${v[14]},${v[15]} ${v[16]},${v[17]} ${v[18]},${v[19]} C${v[20]},${v[21]} ${v[22]},${v[23]} ${v[24]},${v[25]} Z`;
  }
  let morphCurrent = 0;
  let morphTarget = 0;
  let morphRaf: number | null = null;
  let morphStartT = 0;
  let morphFrom = 0;

  function syncFamiliarGeometry(t: number): void {
    if (isClaudePersona(currentPersona)) {
      bfBody.setAttribute('opacity', '0');
      bfBody.style.display = 'none';
      bfClaudeRays.style.display = '';
      bfClaudeRays.setAttribute('opacity', '1');
    } else {
      bfBody.style.display = '';
      bfBody.setAttribute('d', buildMorphPath(t));
      bfBody.setAttribute('opacity', '1');
      bfClaudeRays.setAttribute('opacity', '0');
      bfClaudeRays.style.display = 'none';
    }
  }

  function setFamiliarShape(isJelly: boolean, face: 'normal' | 'happy' | 'sleep' | 'warn', showHearts: boolean): void {
    morphTarget = isJelly ? 1 : 0;
    buddyBtn.classList.toggle('is-jelly', isJelly);
    buddyBtn.classList.toggle('face-happy', face === 'happy');
    buddyBtn.classList.toggle('face-sleep', face === 'sleep');
    buddyBtn.classList.toggle('face-warn', face === 'warn');
    buddyBtn.classList.toggle('show-hearts', showHearts);
    if (Math.abs(morphCurrent - morphTarget) < 0.01) {
      morphCurrent = morphTarget;
      syncFamiliarGeometry(morphCurrent);
      return;
    }
    if (morphRaf !== null) cancelAnimationFrame(morphRaf);
    morphFrom = morphCurrent;
    morphStartT = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - morphStartT) / 320);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      morphCurrent = morphFrom + (morphTarget - morphFrom) * e;
      syncFamiliarGeometry(morphCurrent);
      if (p < 1) {
        morphRaf = requestAnimationFrame(step);
      } else {
        morphRaf = null;
      }
    };
    morphRaf = requestAnimationFrame(step);
  }

  let gaitRaf: number | null = null;
  let idleBlinkTimer: number | null = null;
  let idleChoreoTimer: number | null = null;
  let idleRestoreTimer: number | null = null;
  let buddyTrickTimer: number | null = null;
  let buddyHovered = false;
  let lastIdleDuetKind: StarDuetKind | '' = '';

  type StarDuetKind =
    | 'cat-laser-pounce'
    | 'cat-cheek-nuzzle'
    | 'cat-paw-swat'
    | 'cat-ear-radar'
    | 'cat-star-juggle'
    | 'claude-astrolabe-orbit'
    | 'claude-waltz-glide'
    | 'react-poke-dart'
    | 'react-poke-nuzzle'
    | 'react-poke-swat'
    | 'react-poke-chime'
    | 'react-pet-snuggle'
    | 'react-pet-claude'
    | 'react-star-click';

  // Strictly separate cat-trait duets (4 Gemini catgirls) from scholarly/poetic duets (Claude Opus & Sonnet)
  const IDLE_DUET_POOLS: Record<PersonaId, readonly StarDuetKind[]> = {
    hydrogen: ['cat-laser-pounce', 'cat-star-juggle', 'cat-ear-radar', 'cat-laser-pounce', 'cat-cheek-nuzzle'],
    helium:   ['cat-laser-pounce', 'cat-ear-radar', 'cat-star-juggle', 'cat-cheek-nuzzle', 'cat-paw-swat'],
    neon:     ['cat-cheek-nuzzle', 'cat-ear-radar', 'cat-cheek-nuzzle', 'cat-laser-pounce', 'cat-paw-swat'],
    carbon:   ['cat-paw-swat', 'cat-ear-radar', 'cat-paw-swat', 'cat-cheek-nuzzle'],
    opus:     ['claude-astrolabe-orbit', 'claude-astrolabe-orbit', 'claude-waltz-glide'],
    sonnet:   ['claude-waltz-glide', 'claude-waltz-glide', 'claude-astrolabe-orbit'],
  };

  interface ActiveStarDuet {
    kind: StarDuetKind;
    startAt: number;
    durMs: number;
    rafId: number | null;
    isIdleSkit: boolean;
    combo: boolean;
    touchedBody: boolean;
    changedFamiliar: boolean;
    firedCues: Set<string>;
  }

  let activeDuet: ActiveStarDuet | null = null;
  let duetPoseRestoreTimer: number | null = null;
  let moodOrbitRaf: number | null = null;
  let moodOrbitStartAt = 0;
  let moodOrbitActiveMood: PetMood | '' = '';
  let moodOrbitLastSparkAt = 0;

  const MOOD_ORBIT_SUPPORTED = new Set<PetMood>([
    'thinking', 'reading', 'coding', 'running', 'working', 'bg_tasks',
    'celebrate', 'goal', 'compacting', 'summoning', 'error', 'surprised',
    'quota_warn', 'greet', 'happy',
  ]);

  const duetMesh = {
    active: false,
    lookX: 0,
    lookY: 0,
    lookStrength: 0,
    earFoldBias: 0,
    earRateMult: 1,
    tailSpeedMult: 1,
    purrBoost: 0,
    touchMode: 0,
    touchX: 0,
    touchY: 0,
    touchStrength: 0,
  };

  let patrolHitTick = 0;
  let gaitX = 0;
  let gaitDir = 1; // 1 = right, -1 = left
  let gaitPhase = 0;
  let gaitTurnUntil = 0;
  let gaitLastTs = 0;
  let buddyFollowX = 0;
  let buddyFollowY = 0;
  let buddyFollowInit = false;

  function resetDuetMesh(): void {
    duetMesh.active = false;
    duetMesh.lookX = 0;
    duetMesh.lookY = 0;
    duetMesh.lookStrength = 0;
    duetMesh.earFoldBias = 0;
    duetMesh.earRateMult = 1;
    duetMesh.tailSpeedMult = 1;
    duetMesh.purrBoost = 0;
    duetMesh.touchMode = 0;
    duetMesh.touchX = 0;
    duetMesh.touchY = 0;
    duetMesh.touchStrength = 0;
  }

  function restoreIdleClipPose(): void {
    if (lastMood !== 'idle' || paused || collapsed) return;
    const pack = getActiveSprites(currentPersona);
    const openIdle = pack.idle_open || pack.greet || pack.wink || SPRITES.wink;
    const blinkSrc = getCompatibleBlinkSprite(currentPersona);
    if (currentFestival === 'normal' || hasFestivalStrip(currentFestival, 'idle')) {
      startSmoothClip('idle', [openIdle], 180, true, false);
    } else if (meshRenderer.supported) {
      startMeshPoseLoop(openIdle, 'idle', blinkSrc);
    } else {
      setPetFrame(openIdle, true);
    }
  }

  function flashDuetPose(useJump: boolean, holdMs: number): void {
    if (paused || collapsed || lastMood !== 'idle') return;
    const pack = getActiveSprites(currentPersona);
    const poseAction = useJump ? 'celebrate' : 'greet';
    const poseSrc = useJump
      ? (pack.jump || pack.cheer || pack.celebrate || pack.greet || pack.wink)
      : (pack.cheer || pack.greet || pack.wink);
    if (!poseSrc) return;
    if (currentFestival === 'normal' || hasFestivalStrip(currentFestival, poseAction)) {
      startSmoothClip(poseAction, [poseSrc], useJump ? 320 : 400, true, false);
    } else if (meshRenderer.supported) {
      startMeshPoseLoop(poseSrc, poseAction);
    } else {
      setPetFrame(poseSrc, true);
    }
    if (duetPoseRestoreTimer !== null) window.clearTimeout(duetPoseRestoreTimer);
    duetPoseRestoreTimer = window.setTimeout(() => {
      duetPoseRestoreTimer = null;
      restoreIdleClipPose();
    }, holdMs);
  }

  function clearDuetPoseTimer(restoreIfIdle = false): void {
    if (duetPoseRestoreTimer !== null) {
      window.clearTimeout(duetPoseRestoreTimer);
      duetPoseRestoreTimer = null;
      if (restoreIfIdle) restoreIdleClipPose();
    }
  }

  function stopMoodCompanionLoop(): void {
    if (moodOrbitRaf !== null) {
      cancelAnimationFrame(moodOrbitRaf);
      moodOrbitRaf = null;
    }
    moodOrbitActiveMood = '';
    buddyBtn.classList.remove('mood-orbit');
    if (!activeDuet) {
      resetDuetMesh();
      bfCarrier.style.transform = '';
      bfWrap.style.transform = '';
    }
  }

  function startMoodCompanionLoop(mood: PetMood): void {
    stopMoodCompanionLoop();
    if (!MOOD_ORBIT_SUPPORTED.has(mood)) return;
    if (paused || collapsed || document.hidden) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    moodOrbitActiveMood = mood;
    moodOrbitStartAt = performance.now();
    moodOrbitLastSparkAt = moodOrbitStartAt;

    const tickMood = (now: number) => {
      if (moodOrbitActiveMood !== mood || paused || collapsed || document.hidden) {
        moodOrbitRaf = null;
        return;
      }
      // Yield cleanly while a click/poke/pat duet plays or when user hovers/opens card/drags
      if (activeDuet) {
        buddyBtn.classList.remove('mood-orbit');
        moodOrbitRaf = requestAnimationFrame(tickMood);
        return;
      }
      if (buddyHovered || cardOpen || wheelOpen || isDraggingState) {
        if (buddyBtn.classList.contains('mood-orbit')) {
          buddyBtn.classList.remove('mood-orbit');
          bfCarrier.style.transform = '';
          bfWrap.style.transform = '';
          resetDuetMesh();
        }
        moodOrbitRaf = requestAnimationFrame(tickMood);
        return;
      }

      if (!buddyBtn.classList.contains('mood-orbit')) {
        buddyBtn.classList.add('mood-orbit');
      }

      const elapsed = (now - moodOrbitStartAt) / 1000;
      const pid = currentPersona;
      const isClaude = isClaudePersona(pid);
      let bx = 0;
      let by = -18;
      let bRot = 0;
      let bsx = 1;
      let bsy = 1;
      let lookX = 0;
      let lookY = 0;
      let lookStr = 0;
      let earBias = 0;

      if (mood === 'thinking') {
        if (pid === 'hydrogen') {
          // Overheating kitten: star zips rapidly in wide halo loops over both ears!
          const w = elapsed * ((Math.PI * 2) / 1.65);
          bx = -72 + 34 * Math.cos(w);
          by = -43 + 7.5 * Math.sin(w * 2);
          bRot = 24 * Math.sin(w * 2);
          bsx = 1 + 0.06 * Math.cos(w * 2);
          bsy = 1 - 0.06 * Math.cos(w * 2);
          lookX = Math.max(-1, Math.min(1, (bx + 74) / 36));
          lookY = 0.85;
          lookStr = 0.9;
        } else if (pid === 'helium') {
          // Agile turbo kitten: playful figure-8 cat-teaser arc above her ears
          const w = elapsed * ((Math.PI * 2) / 2.15);
          bx = -70 + 32 * Math.cos(w);
          by = -40 + 10 * Math.sin(w * 2);
          bRot = 18 * Math.sin(w * 2);
          lookX = Math.max(-1, Math.min(1, (bx + 72) / 34));
          lookY = 0.80;
          lookStr = 0.85;
          earBias = -0.35;
        } else if (pid === 'carbon') {
          // Stoic titan cat: star drifts brazenly right in front of her visor, gets glared off, repeats!
          const p = (elapsed % 3.6) / 3.6;
          if (p < 0.45) {
            const u = duetSeg(p, 0, 0.45);
            bx = duetLerp(-16, -54, u);
            by = duetLerp(-40, -30, u) - 4 * Math.sin(u * Math.PI * 2);
            bRot = -14 * u;
            earBias = 0.72 * duetSeg(p, 0.25, 0.45);
          } else if (p < 0.65) {
            const u = (p - 0.45) / 0.20;
            bx = -54 - 3 * Math.sin(u * Math.PI * 2);
            by = -30 - 3 * Math.abs(Math.sin(u * Math.PI * 2));
            bRot = -16 + 8 * Math.sin(u * Math.PI * 2);
            earBias = 0.82;
          } else {
            const u = duetSeg(p, 0.65, 1.0);
            bx = duetLerp(-54, -16, u);
            by = duetLerp(-30, -40, u) - 6 * Math.sin(u * Math.PI);
            bRot = duetLerp(-16, 10, u) * (1 - u);
            earBias = 0.72 * (1 - u);
          }
          lookX = 0.72;
          lookY = 0.35;
          lookStr = 0.82;
        } else if (pid === 'opus') {
          // 840K deep scholar: serene wide astrolabe arc across upper hemisphere (zero cat traits)
          const w = elapsed * ((Math.PI * 2) / 4.6);
          bx = -64 + 40 * Math.cos(w);
          by = -41 - 10 * Math.sin(w);
          bRot = 8 * Math.sin(w);
          lookX = Math.max(-0.75, Math.min(0.75, (bx + 68) / 46));
          lookY = 0.65;
          lookStr = 0.65;
        } else if (pid === 'sonnet') {
          // Poetic collaborator: lyrical S-ribbon weave above shoulders
          const w = elapsed * ((Math.PI * 2) / 2.75);
          bx = -64 + 36 * Math.cos(w);
          by = -39 + 11 * Math.sin(w * 2);
          bRot = 14 * Math.cos(w * 2);
          lookX = Math.max(-0.8, Math.min(0.8, (bx + 68) / 42));
          lookY = 0.65;
          lookStr = 0.72;
        } else {
          // Neon flagship catgirl: luminous constellation crescent sweeping overhead
          const w = elapsed * ((Math.PI * 2) / 3.1);
          bx = -64 + 34 * Math.cos(w);
          by = -43 + 9 * Math.sin(w);
          bRot = 12 * Math.sin(w);
          lookX = Math.max(-0.9, Math.min(0.9, (bx + 68) / 40));
          lookY = 0.72;
          lookStr = 0.78;
        }
      } else if (mood === 'reading') {
        // Warm floating reading lamp hovering right near the book/eye-line & dipping on page turns
        const per = (pid === 'hydrogen' || pid === 'helium' || pid === 'sonnet') ? 1.85
          : (pid === 'carbon' || pid === 'opus') ? 3.4 : 2.55;
        const w = elapsed * ((Math.PI * 2) / per);
        const dip = Math.max(0, Math.sin(w));
        bx = (isClaude ? -38 : -48) - 8 * dip;
        by = -36 + 11 * dip;
        bRot = (isClaude ? -10 : -16) - 9 * dip;
        bsx = 1 + 0.04 * dip;
        bsy = 1 + 0.04 * dip;
        lookX = 0.55;
        lookY = 0.25 - 0.15 * dip;
        lookStr = 0.55;
      } else if (mood === 'coding' || mood === 'running' || mood === 'working' || mood === 'bg_tasks') {
        if (pid === 'hydrogen' || pid === 'helium') {
          // Hyped turbo kittens: star zips between shoulder-peek & excited ear-high cheer-hop!
          const w = elapsed * ((Math.PI * 2) / 1.45);
          bx = -28 + 18 * Math.cos(w);
          by = -34 - 12 * Math.abs(Math.sin(w));
          bRot = -14 * Math.cos(w);
          bsx = 1 + 0.07 * Math.sin(w * 2);
          bsy = 1 - 0.07 * Math.sin(w * 2);
          lookX = 0.7;
          lookY = 0.45;
          lookStr = 0.65;
        } else if (pid === 'carbon' || pid === 'opus') {
          // Disciplined steady floating tactical lamp / lantern hovering close beside shoulder
          const w = elapsed * ((Math.PI * 2) / 3.2);
          bx = -34 + 10 * Math.sin(w);
          by = -36 + 5 * Math.cos(w);
          bRot = -6 * Math.cos(w);
          lookX = 0.5;
          lookY = 0.35;
          lookStr = 0.45;
        } else {
          // Neon & Sonnet: attentive shoulder co-pilot leaning in & tapping rhythm
          const w = elapsed * ((Math.PI * 2) / 2.1);
          bx = -38 + 14 * Math.sin(w);
          by = -32 - 8 * Math.abs(Math.sin(w * 1.5));
          bRot = -12 + 10 * Math.sin(w);
          bsx = 1 + 0.05 * Math.sin(w * 3);
          bsy = 1 - 0.05 * Math.sin(w * 3);
          lookX = 0.62;
          lookY = 0.38;
          lookStr = 0.58;
        }
      } else if (mood === 'celebrate') {
        // Wide joyful victory ribbon loop all the way across her head!
        const per = (pid === 'hydrogen' || pid === 'helium') ? 1.65 : (pid === 'carbon' || pid === 'opus') ? 2.45 : 2.0;
        const w = elapsed * ((Math.PI * 2) / per);
        bx = -54 + 52 * Math.cos(w);
        by = -35 - 15 * Math.sin(w * 2);
        bRot = 20 * Math.sin(w * 2);
        bsx = 1 + 0.09 * Math.abs(Math.sin(w));
        bsy = 1 + 0.09 * Math.abs(Math.sin(w));
        lookX = Math.max(-0.9, Math.min(0.9, (bx + 62) / 52));
        lookY = 0.7;
        lookStr = 0.72;
      } else if (mood === 'goal') {
        // Guiding North Star hovering right above her crown!
        const w = elapsed * ((Math.PI * 2) / 2.4);
        bx = -76 + 16 * Math.sin(w);
        by = -48 - 3.5 * Math.cos(w * 2);
        bRot = 10 * Math.sin(w);
        bsx = 1.06 + 0.06 * Math.sin(w * 2);
        bsy = 1.06 + 0.06 * Math.sin(w * 2);
        lookX = 0.15 * Math.sin(w);
        lookY = 0.92;
        lookStr = 0.78;
      } else if (mood === 'error' || mood === 'surprised' || mood === 'quota_warn') {
        // Startled leap away -> worried swoop right over to pat/comfort -> recoil!
        const p = (elapsed % 2.8) / 2.8;
        if (p < 0.25) {
          const u = duetSeg(p, 0, 0.25);
          bx = duetLerp(-42, 2, u);
          by = duetLerp(-30, -46, u);
          bRot = 22 * Math.sin(u * Math.PI * 4);
          bsx = 0.92;
          bsy = 1.10;
        } else if (p < 0.75) {
          const u = duetSeg(p, 0.25, 0.50);
          const pat = p >= 0.50 ? Math.sin(((p - 0.50) / 0.25) * Math.PI * 2) : 0;
          bx = duetLerp(2, isClaude ? -42 : -48, u) - 3 * pat;
          by = duetLerp(-46, -32, u) + 3 * Math.abs(pat);
          bRot = -14 * u + 6 * pat;
          lookX = 0.78;
          lookY = 0.35;
          lookStr = 0.75;
        } else {
          const u = duetSeg(p, 0.75, 1.0);
          bx = duetLerp(isClaude ? -42 : -48, -42, u);
          by = -32 - 6 * Math.sin(u * Math.PI);
          bRot = -8 * (1 - u);
          lookX = 0.65;
          lookStr = 0.55;
        }
      } else if (mood === 'compacting') {
        // Helper star bounces right onto the suitcase lid to press it shut, then pops up on clasp snap!
        const p = (elapsed % 1.45) / 1.45;
        if (p < 0.42) {
          const u = duetSeg(p, 0, 0.42);
          bx = -46;
          by = duetLerp(-44, -14, u);
          bsx = 1 + 0.18 * u;
          bsy = 1 - 0.20 * u;
          bRot = -10 * u;
        } else {
          const u = duetSeg(p, 0.42, 1.0);
          bx = -46 + 10 * Math.sin(u * Math.PI);
          by = duetLerp(-14, -44, u) - 6 * Math.sin(u * Math.PI);
          bsx = 0.92 + 0.08 * u;
          bsy = 1.12 - 0.12 * u;
          bRot = 14 * Math.sin(u * Math.PI);
        }
        lookX = 0.55;
        lookY = 0.4;
        lookStr = 0.6;
      } else if (mood === 'summoning') {
        // Active chakra beacon orbiting overhead around her hand-seal
        const w = elapsed * ((Math.PI * 2) / 1.8);
        bx = -64 + 40 * Math.cos(w);
        by = -42 + 9 * Math.sin(w);
        bRot = 18 * Math.cos(w);
        bsx = 1.06;
        bsy = 1.06;
        lookX = Math.max(-0.9, Math.min(0.9, (bx + 66) / 42));
        lookY = 0.8;
        lookStr = 0.7;
      } else {
        // greet / happy: lively welcoming hop right next to her cheek
        const w = elapsed * ((Math.PI * 2) / 1.5);
        bx = -44 + 10 * Math.sin(w);
        by = -30 - 12 * Math.abs(Math.sin(w));
        bRot = -12 * Math.cos(w);
        lookX = 0.72;
        lookY = 0.45;
        lookStr = 0.68;
      }

      const safeBx = Math.max(-108, Math.min(4, bx));
      const safeBy = Math.max(-52, Math.min(12, by));
      bfCarrier.style.transform = `translate3d(${safeBx.toFixed(1)}px, ${safeBy.toFixed(1)}px, 0)`;
      bfWrap.style.transform = `rotate(${bRot.toFixed(1)}deg) scale(${bsx.toFixed(3)}, ${bsy.toFixed(3)})`;

      duetMesh.active = true;
      duetMesh.lookX = lookX;
      duetMesh.lookY = lookY;
      duetMesh.lookStrength = lookStr;
      duetMesh.earFoldBias = isClaude ? 0 : earBias;
      duetMesh.earRateMult = (mood === 'thinking' && !isClaude) ? 1.55 : 1;
      duetMesh.tailSpeedMult = (mood === 'celebrate' && !isClaude) ? 1.5 : 1;
      duetMesh.purrBoost = 0;
      duetMesh.touchMode = 0;
      duetMesh.touchStrength = 0;

      // Occasional subtle ambient sparks near star during lively moods
      if (now - moodOrbitLastSparkAt > (mood === 'celebrate' ? 1400 : 2600)) {
        moodOrbitLastSparkAt = now;
        if (mood === 'celebrate' || mood === 'thinking' || mood === 'reading' || mood === 'goal') {
          const rx = Math.max(0.18, Math.min(0.84, (safeBx + 79) / 128 + 0.5));
          const ry = Math.max(0.12, Math.min(0.68, 0.52 + safeBy / 128));
          const glyphs = isClaude
            ? (mood === 'celebrate' ? ['✳', '✨', '♪'] : ['✳', '✧'])
            : (mood === 'celebrate' ? ['✦', '♡', '✨'] : ['✦', '✧']);
          spawnTouchParticles(rx, ry, glyphs, mood === 'celebrate' ? 3 : 2);
        }
      }

      moodOrbitRaf = requestAnimationFrame(tickMood);
    };
    moodOrbitRaf = requestAnimationFrame(tickMood);
  }

  function restoreFamiliarForCurrentMood(): void {
    const m = (lastMood || (stage.dataset.mood as PetMood) || 'idle') as PetMood;
    if (m === 'running' || m === 'exploring' || m === 'working') {
      setFamiliarShape(true, 'happy', true);
    } else if (m === 'coding' || m === 'bg_tasks') {
      setFamiliarShape(true, 'happy', m === 'coding');
    } else if (m === 'celebrate' || m === 'happy' || m === 'greet' || m === 'goal') {
      setFamiliarShape(true, 'happy', true);
    } else if (m === 'handoff_commander' || m === 'handoff_executor') {
      setFamiliarShape(false, 'happy', true);
    } else if (m === 'thinking') {
      setFamiliarShape(false, currentPersona === 'hydrogen' ? 'warn' : 'normal', false);
    } else if (m === 'sleepy') {
      setFamiliarShape(false, 'sleep', false);
    } else if (m === 'error' || m === 'surprised' || m === 'quota_warn') {
      setFamiliarShape(false, 'warn', false);
    } else {
      setFamiliarShape(false, 'normal', false);
    }
  }

  function clearBuddyTrick(): void {
    clearDuetPoseTimer(true);
    if (activeDuet) {
      if (activeDuet.rafId !== null) {
        cancelAnimationFrame(activeDuet.rafId);
        activeDuet.rafId = null;
      }
      const hadBody = activeDuet.touchedBody;
      const hadFamiliar = activeDuet.changedFamiliar;
      activeDuet = null;
      resetDuetMesh();
      buddyBtn.classList.remove('duet-active', 'duet-shimmer', 'duet-glint', 'shy', 'burst');
      petTouchWrap.classList.remove('pet-blush');
      bfCarrier.style.transform = '';
      bfWrap.style.transform = '';
      if (hadBody) {
        petTouchWrap.classList.remove('duet-active');
        petTouchWrap.style.transform = '';
        if (gaitRaf === null) {
          petShadow.style.transform = '';
          petShadow.style.opacity = '';
        }
      }
      if (hadFamiliar) {
        restoreFamiliarForCurrentMood();
      }
    } else {
      if (!moodOrbitActiveMood) {
        resetDuetMesh();
        bfCarrier.style.transform = '';
        bfWrap.style.transform = '';
      }
      buddyBtn.classList.remove('duet-active', 'duet-shimmer', 'duet-glint');
    }
  }

  function duetClamp01(v: number): number {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }
  function duetSmooth(t: number): number {
    const c = duetClamp01(t);
    return c * c * (3 - 2 * c);
  }
  function duetLerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }
  function duetSeg(p: number, a: number, b: number): number {
    return duetSmooth((p - a) / Math.max(0.0001, b - a));
  }

  function triggerDuetSparkBurst(withGlint = false): void {
    buddyBtn.classList.remove('burst', 'duet-glint');
    void buddyBtn.offsetWidth;
    buddyBtn.classList.add('burst');
    if (withGlint) buddyBtn.classList.add('duet-glint');
    window.setTimeout(() => buddyBtn.classList.remove('burst', 'duet-glint'), 780);
  }

  function playStarDuet(kind: StarDuetKind, cfg?: { isIdleSkit?: boolean; combo?: boolean }): void {
    if (paused || collapsed || document.hidden) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const isIdleSkit = Boolean(cfg?.isIdleSkit);
    const combo = Boolean(cfg?.combo);
    const isClaude = isClaudePersona(currentPersona);

    // Enforce strict catgirl vs Claude isolation on all idle skits
    if (isIdleSkit) {
      if (isClaude && kind.startsWith('cat-')) return;
      if (!isClaude && kind.startsWith('claude-')) return;
      if (lastMood !== 'idle' || cardOpen || wheelOpen || isDraggingState || buddyHovered) return;
    } else {
      // Avoid fighting patrol gait, handoff spin, or Gemini's banana-brush morph during drawing
      if (lastMood === 'exploring' || lastMood === 'handoff_commander' || lastMood === 'handoff_executor') return;
      if (lastMood === 'drawing' && !isClaude && kind !== 'react-star-click') return;
    }

    clearBuddyTrick();

    const speedMul = currentPersona === 'hydrogen' ? 0.88
      : currentPersona === 'helium' ? 0.93
        : currentPersona === 'sonnet' ? 0.96
          : currentPersona === 'neon' ? 1.04
            : currentPersona === 'carbon' ? 1.06
              : 1.10;
    const baseDurMs: Record<StarDuetKind, number> = {
      'cat-laser-pounce': 3200,
      'cat-cheek-nuzzle': 3400,
      'cat-paw-swat': 3200,
      'cat-ear-radar': 2900,
      'cat-star-juggle': 3050,
      'claude-astrolabe-orbit': 3500,
      'claude-waltz-glide': 3100,
      'react-poke-dart': combo ? 1320 : 1020,
      'react-poke-nuzzle': combo ? 1320 : 1080,
      'react-poke-swat': combo ? 1240 : 1040,
      'react-poke-chime': combo ? 1260 : 1080,
      'react-pet-snuggle': 1700,
      'react-pet-claude': 1650,
      'react-star-click': 720,
    };
    const durMs = Math.round(baseDurMs[kind] * (isIdleSkit ? speedMul : 1));
    const drivesBody = isIdleSkit;
    const controlsStar = kind !== 'react-star-click';

    const duet: ActiveStarDuet = {
      kind,
      startAt: performance.now(),
      durMs,
      rafId: null,
      isIdleSkit,
      combo,
      touchedBody: drivesBody,
      changedFamiliar: false,
      firedCues: new Set<string>(),
    };
    activeDuet = duet;

    if (controlsStar) {
      buddyBtn.classList.add('duet-active');
    }
    if (drivesBody) {
      petTouchWrap.classList.add('duet-active');
    }
    wakeClipLoop();

    const fireOnce = (tag: string, fn: () => void) => {
      if (!duet.firedCues.has(tag)) {
        duet.firedCues.add(tag);
        fn();
      }
    };

    const tick = (now: number) => {
      if (activeDuet !== duet || paused || collapsed || document.hidden) return;
      if (duet.isIdleSkit && (lastMood !== 'idle' || cardOpen || wheelOpen || isDraggingState || buddyHovered)) {
        clearBuddyTrick();
        return;
      }
      const p = (now - duet.startAt) / duet.durMs;
      if (p >= 1) {
        clearBuddyTrick();
        return;
      }

      let bx = 0;
      let by = 0;
      let bRot = 0;
      let bsx = 1;
      let bsy = 1;
      let petX = 0;
      let petY = 0;
      let petRot = 0;
      let petSx = 1;
      let petSy = 1;
      let shScale = 1;
      let shOp = 0.90;

      resetDuetMesh();
      duetMesh.active = true;

      if (kind === 'cat-laser-pounce') {
        if (p < 0.14) {
          const u = duetSeg(p, 0, 0.14);
          bx = duetLerp(0, -46, u);
          by = duetLerp(0, -46, u);
          bRot = -18 * u;
          duetMesh.lookX = 0.78 * u;
          duetMesh.lookY = 0.88 * u;
          duetMesh.lookStrength = u;
          duetMesh.earFoldBias = -0.65 * u;
          duetMesh.earRateMult = 1 + 1.3 * u;
          duetMesh.tailSpeedMult = 1 + 1.2 * u;
        } else if (p < 0.44) {
          // Teasing figure-8 laser arc + authentic feline butt-wiggle crouch anticipation!
          const u = (p - 0.14) / 0.30;
          bx = -74 + 30 * Math.cos(u * Math.PI * 2);
          by = -44 + 7.5 * Math.sin(u * Math.PI * 4);
          bRot = 22 * Math.sin(u * Math.PI * 4);
          bsx = 1 + 0.08 * Math.cos(u * Math.PI * 4);
          bsy = 1 - 0.08 * Math.cos(u * Math.PI * 4);
          const crouch = Math.sin(u * Math.PI);
          const wiggle = Math.sin(u * Math.PI * 6) * crouch;
          petX = 3.2 * wiggle;
          petY = 4.2 * crouch;
          petSx = 1 + 0.085 * crouch;
          petSy = 1 - 0.092 * crouch;
          petRot = ((bx + 74) / 30) * 4.5 + 1.6 * wiggle;
          shScale = 1 + 0.12 * crouch;
          duetMesh.lookX = Math.max(-1, Math.min(1, (bx + 76) / 30));
          duetMesh.lookY = 0.92;
          duetMesh.lookStrength = 1;
          duetMesh.earFoldBias = -0.78;
          duetMesh.earRateMult = 2.6;
          duetMesh.tailSpeedMult = 2.8;
          duetMesh.touchMode = 3;
          duetMesh.touchX = duetMesh.lookX * 0.7;
          duetMesh.touchY = -0.95;
          duetMesh.touchStrength = 0.92 * crouch;
          fireOnce('laser-glint', () => {
            buddyBtn.classList.add('face-happy', 'duet-glint');
            duet.changedFamiliar = true;
            spawnTouchParticles(0.54, 0.14, ['✦', '✧'], 2);
          });
        } else if (p < 0.64) {
          // BIG CAT POUNCE LUNGE + frantic 720° evasive star escape!
          const u = (p - 0.44) / 0.20;
          const arc = Math.sin(u * Math.PI);
          petX = 15.0 * arc;
          petY = -18.0 * arc;
          petRot = 8.2 * arc;
          petSx = 1 - 0.065 * arc;
          petSy = 1 + 0.095 * arc;
          shScale = 1 - 0.34 * arc;
          shOp = 0.90 - 0.44 * arc;
          const dodge = duetSmooth(u);
          bx = duetLerp(-44, 4, dodge);
          by = duetLerp(-44, -34, dodge) - 10 * arc;
          bRot = 720 * dodge;
          bsx = 0.90 + 0.16 * arc;
          bsy = 1.12 - 0.10 * arc;
          duetMesh.lookX = 0.92;
          duetMesh.lookY = 0.72 * (1 - u * 0.35);
          duetMesh.lookStrength = 1;
          duetMesh.earFoldBias = -0.84;
          duetMesh.tailSpeedMult = 3.0;
          duetMesh.touchMode = 3;
          duetMesh.touchX = 0.95;
          duetMesh.touchY = 1.0;
          duetMesh.touchStrength = arc;
          fireOnce('pounce-dodge', () => {
            duet.changedFamiliar = true;
            setFamiliarShape(false, 'warn', false);
            flashDuetPose(true, 620);
            triggerDuetSparkBurst(false);
            spawnTouchParticles(0.72, 0.20, ['🐾', '⚡', '✦', '💦'], 5);
          });
        } else if (p < 0.82) {
          // Bouncy landing squash + mocking star double-hop!
          const u = (p - 0.64) / 0.18;
          const land = Math.sin(u * Math.PI);
          petY = 3.4 * land;
          petSx = 1 + 0.075 * land;
          petSy = 1 - 0.08 * land;
          petRot = -2.2 * land;
          const dblHop = Math.abs(Math.sin(u * Math.PI * 2));
          bx = duetLerp(4, -10, land);
          by = -30 - 14 * dblHop;
          bRot = 720 - 16 * Math.sin(u * Math.PI * 2);
          duetMesh.lookX = 0.88 * (1 - u * 0.35);
          duetMesh.lookY = 0.42 * (1 - u * 0.35);
          duetMesh.lookStrength = 1 - u * 0.35;
          duetMesh.tailSpeedMult = 1.8;
          fireOnce('pounce-giggle', () => {
            duet.changedFamiliar = true;
            setFamiliarShape(false, 'happy', false);
          });
        } else {
          const u = duetSeg(p, 0.82, 1.0);
          bx = duetLerp(4, 0, u);
          by = duetLerp(-30, 0, u);
          bRot = 720;
          duetMesh.lookX = 0.5 * (1 - u);
          duetMesh.lookY = 0.2 * (1 - u);
          duetMesh.lookStrength = 0.6 * (1 - u);
        }
      } else if (kind === 'cat-cheek-nuzzle') {
        if (p < 0.22) {
          const u = duetSeg(p, 0, 0.22);
          bx = duetLerp(0, -56, u);
          by = duetLerp(0, -24, u);
          bRot = -16 * u;
          duetMesh.lookX = 0.88 * u;
          duetMesh.lookY = 0.25 * u;
          duetMesh.lookStrength = u;
          if (p >= 0.08) {
            fireOnce('nuzzle-soft', () => {
              duet.changedFamiliar = true;
              setFamiliarShape(true, 'happy', false);
            });
          }
        } else if (p < 0.76) {
          // Deep mutual cheek nuzzle with visible rosy blush, happy pose flash, folded ears & purr!
          const u = (p - 0.22) / 0.54;
          const env = Math.sin(u * Math.PI);
          const rub = Math.sin(u * Math.PI * 3.5);
          bx = -56 - 5.5 * rub;
          by = -24 + 3.2 * Math.cos(u * Math.PI * 3.5);
          bRot = -16 + 10 * rub;
          bsx = 0.90 + 0.09 * rub;
          bsy = 1.10 - 0.09 * rub;
          petX = 9.0 * env + 1.5 * rub * env;
          petY = 2.2 * env;
          petRot = 8.5 * env + 1.6 * rub * env;
          petSx = 1 + 0.045 * env;
          petSy = 1 - 0.045 * env;
          duetMesh.lookX = 0.92;
          duetMesh.lookY = 0.22;
          duetMesh.lookStrength = env;
          duetMesh.earFoldBias = 0.72 * env;
          duetMesh.purrBoost = 0.0028 * env;
          duetMesh.tailSpeedMult = 0.68;
          duetMesh.touchMode = 1;
          duetMesh.touchX = 0.92;
          duetMesh.touchY = -0.1;
          duetMesh.touchStrength = 1.0 * env;
          fireOnce('nuzzle-blush', () => {
            duet.changedFamiliar = true;
            buddyBtn.classList.add('shy', 'show-hearts', 'duet-shimmer');
            petTouchWrap.classList.add('pet-blush');
            flashDuetPose(false, 1350);
            spawnTouchParticles(0.68, 0.34, ['♡', '💕', '✦', '♪'], 5);
          });
          if (p >= 0.48) {
            fireOnce('nuzzle-hearts2', () => {
              spawnTouchParticles(0.66, 0.26, ['♡', '💕', '✨'], 4);
            });
          }
        } else {
          const u = duetSeg(p, 0.76, 1.0);
          bx = duetLerp(-56, 0, u);
          by = duetLerp(-24, 0, u) - 6 * Math.sin(u * Math.PI);
          bRot = duetLerp(-16, 0, u);
          duetMesh.lookX = 0.55 * (1 - u);
          duetMesh.lookStrength = 0.55 * (1 - u);
          duetMesh.earFoldBias = 0.28 * (1 - u);
          if (p >= 0.80) {
            fireOnce('nuzzle-end', () => {
              buddyBtn.classList.remove('shy', 'duet-shimmer');
              petTouchWrap.classList.remove('pet-blush');
              setFamiliarShape(false, 'happy', false);
            });
          }
        }
      } else if (kind === 'cat-paw-swat') {
        if (p < 0.16) {
          const u = duetSeg(p, 0, 0.16);
          bx = duetLerp(0, -58, u);
          by = duetLerp(0, -32, u);
          bRot = -14 * u;
          duetMesh.lookX = 0.72 * u;
          duetMesh.lookY = 0.38 * u;
          duetMesh.lookStrength = u;
        } else if (p < 0.36) {
          // Star bounces brazenly right in front of her visor 3 times -> Carbon airplane ears + anime anger vein!
          const u = (p - 0.16) / 0.20;
          bx = -58 - 4.5 * Math.sin(u * Math.PI * 3);
          by = -32 - 7.5 * Math.abs(Math.sin(u * Math.PI * 3));
          bRot = -16 * Math.sin(u * Math.PI * 3);
          duetMesh.lookX = 0.72;
          duetMesh.lookY = 0.38;
          duetMesh.lookStrength = 1;
          duetMesh.earFoldBias = 0.95 * duetSeg(p, 0.18, 0.34);
          duetMesh.tailSpeedMult = 1.9;
          fireOnce('swat-tease', () => {
            duet.changedFamiliar = true;
            setFamiliarShape(false, 'happy', false);
          });
          if (p >= 0.28) {
            fireOnce('swat-anger', () => {
              spawnTouchParticles(0.66, 0.20, ['💢'], 2);
            });
          }
        } else if (p < 0.48) {
          // Dramatic wind-up left -> CRISP CAT PAW SWAT RIGHT!
          const u = (p - 0.36) / 0.12;
          if (u < 0.42) {
            const w = duetSmooth(u / 0.42);
            petX = -6.0 * w;
            petRot = -6.2 * w;
            petSx = 1 + 0.04 * w;
            petSy = 1 - 0.04 * w;
            bx = -58;
            by = -32;
            duetMesh.earFoldBias = 0.98;
            duetMesh.lookX = 0.72;
            duetMesh.lookY = 0.38;
            duetMesh.lookStrength = 1;
          } else {
            const s = duetSmooth((u - 0.42) / 0.58);
            petX = duetLerp(-6.0, 14.5, s);
            petRot = duetLerp(-6.2, 9.2, s);
            petSx = 0.94 + 0.08 * s;
            petSy = 1.05 - 0.04 * s;
            bx = duetLerp(-58, -14, s);
            by = duetLerp(-32, -48, s);
            bRot = 140 * s;
            bsx = 1.24 - 0.24 * s;
            bsy = 0.78 + 0.22 * s;
            duetMesh.lookX = 0.95;
            duetMesh.lookY = 0.45;
            duetMesh.lookStrength = 1;
            duetMesh.earFoldBias = 0.96;
            duetMesh.touchMode = 4;
            duetMesh.touchX = 1.0;
            duetMesh.touchY = 0.15;
            duetMesh.touchStrength = Math.sin(s * Math.PI);
            fireOnce('swat-hit', () => {
              duet.changedFamiliar = true;
              setFamiliarShape(false, 'warn', false);
              triggerDuetSparkBurst(false);
              spawnTouchParticles(0.72, 0.32, ['💥', '✦', '💢', '✧'], 5);
            });
          }
        } else if (p < 0.80) {
          // Star flies to right edge, COMICALLY SQUASHES / BONKS against wall, ricochets dizzy 720°!
          const u = (p - 0.48) / 0.32;
          const recov = duetSeg(p, 0.48, 0.62);
          petX = 14.5 * (1 - recov);
          petRot = 9.2 * (1 - recov);
          if (u < 0.22) {
            const k = duetSmooth(u / 0.22);
            bx = duetLerp(-14, 4, k);
            by = duetLerp(-48, -46, k);
            bRot = duetLerp(140, 320, k);
            // Comic wall-bonk squash on impact!
            const bonk = u > 0.14 ? Math.sin(((u - 0.14) / 0.08) * Math.PI) : 0;
            bsx = 1 - 0.28 * bonk;
            bsy = 1 + 0.30 * bonk;
            if (u > 0.16) {
              fireOnce('swat-bonk', () => {
                triggerDuetSparkBurst(false);
                spawnTouchParticles(0.86, 0.22, ['💦', '✧'], 2);
              });
            }
          } else if (u < 0.68) {
            const k = (u - 0.22) / 0.46;
            bx = duetLerp(4, -26, Math.sin(k * Math.PI));
            by = duetLerp(-46, -12, k) - 12 * Math.sin(k * Math.PI);
            bRot = duetLerp(320, 660, k);
          } else {
            const k = (u - 0.68) / 0.32;
            bx = duetLerp(4, -2, k);
            by = -12 - 10 * Math.sin(k * Math.PI);
            bRot = duetLerp(660, 720, k);
          }
          duetMesh.lookX = duetLerp(0.95, 0.55, u);
          duetMesh.lookY = 0.28 * (1 - u);
          duetMesh.lookStrength = 1 - u * 0.35;
          duetMesh.earFoldBias = 0.68 * (1 - u);
        } else {
          const u = (p - 0.80) / 0.20;
          const shake = u < 0.42 ? Math.sin((u / 0.42) * Math.PI * 3) * 18 : 0;
          bx = duetLerp(-2, 0, duetSmooth(u));
          by = duetLerp(-12, 0, duetSmooth(u));
          bRot = 720 + shake;
          duetMesh.lookX = 0.45 * (1 - u);
          duetMesh.lookStrength = 0.5 * (1 - u);
          if (p >= 0.85) {
            fireOnce('swat-sheepish', () => {
              setFamiliarShape(false, 'happy', false);
            });
          }
        }
      } else if (kind === 'cat-ear-radar') {
        if (p < 0.34) {
          const u = duetSeg(p, 0, 0.16);
          const hover = p >= 0.16 ? Math.sin(((p - 0.16) / 0.18) * Math.PI * 2) : 0;
          bx = duetLerp(0, -50, u);
          by = duetLerp(0, -48, u) - 3.5 * hover;
          bRot = -14 * u + 10 * hover;
          petRot = 7.0 * u;
          petX = 3.5 * u;
          duetMesh.lookX = 0.96 * u;
          duetMesh.lookY = 0.92 * u;
          duetMesh.lookStrength = u;
          duetMesh.earFoldBias = -0.46 * u;
          duetMesh.earRateMult = 1 + 1.8 * u;
          if (p >= 0.18) {
            fireOnce('radar-r', () => {
              buddyBtn.classList.add('duet-glint');
              spawnTouchParticles(0.76, 0.14, ['？', '✦'], 2);
            });
          }
        } else if (p < 0.70) {
          const zip = duetSeg(p, 0.34, 0.48);
          const hover = p >= 0.48 ? Math.sin(((p - 0.48) / 0.22) * Math.PI * 2) : 0;
          bx = duetLerp(-50, -104, zip);
          by = duetLerp(-48, -46, zip) - 4 * Math.sin(zip * Math.PI) - 3.5 * hover;
          bRot = duetLerp(-14, -346, zip) + 10 * hover;
          petRot = duetLerp(7.0, -8.2, zip);
          petX = duetLerp(3.5, -4.5, zip);
          duetMesh.lookX = duetLerp(0.96, -0.98, zip);
          duetMesh.lookY = 0.92;
          duetMesh.lookStrength = 1;
          duetMesh.earFoldBias = -0.52;
          duetMesh.earRateMult = 2.8;
          duetMesh.tailSpeedMult = 1.9;
          if (p >= 0.50) {
            fireOnce('radar-l', () => {
              duet.changedFamiliar = true;
              setFamiliarShape(false, 'happy', false);
              spawnTouchParticles(0.22, 0.14, ['？', '✧', '✦'], 3);
            });
          }
        } else {
          const u = duetSeg(p, 0.70, 1.0);
          bx = duetLerp(-104, 0, u);
          by = duetLerp(-46, 0, u) - 14 * Math.sin(u * Math.PI);
          bRot = duetLerp(-346, -360, u) + 16 * Math.sin(u * Math.PI);
          petRot = -8.2 * (1 - u);
          petX = -4.5 * (1 - u);
          duetMesh.lookX = duetLerp(-0.98, 0.65, u) * (1 - u * 0.45);
          duetMesh.lookY = 0.85 * (1 - u);
          duetMesh.lookStrength = 1 - u;
          fireOnce('radar-caught', () => {
            flashDuetPose(false, 650);
            triggerDuetSparkBurst(true);
          });
        }
      } else if (kind === 'cat-star-juggle') {
        if (p < 0.12) {
          const u = duetSeg(p, 0, 0.12);
          bx = duetLerp(0, -48, u);
          by = duetLerp(0, -22, u);
          duetMesh.lookX = 0.84 * u;
          duetMesh.lookY = 0.58 * u;
          duetMesh.lookStrength = u;
          duetMesh.earFoldBias = -0.62 * u;
        } else if (p < 0.84) {
          // 3 rapid energetic kitten boop-juggles!
          const totalU = (p - 0.12) / 0.72;
          const bounceIdx = Math.min(2, Math.floor(totalU * 3));
          const bU = (totalU * 3) % 1;
          const loft = Math.sin(bU * Math.PI);
          const xAnchors = [-48, -56, -44];
          bx = xAnchors[bounceIdx] + (bounceIdx === 1 ? 8 : -6) * bU;
          by = -20 - 31 * loft;
          bRot = bounceIdx * 360 + 360 * bU;
          bsx = bU < 0.16 ? 1.22 : (0.94 + 0.08 * loft);
          bsy = bU < 0.16 ? 0.80 : (1.08 - 0.08 * loft);
          const boop = bU < 0.28 ? Math.sin((bU / 0.28) * Math.PI) : 0;
          petY = -12.5 * boop;
          petX = 7.0 * boop;
          petRot = 5.2 * boop;
          petSx = 1 - 0.05 * boop;
          petSy = 1 + 0.08 * boop;
          shScale = 1 - 0.26 * boop;
          shOp = 0.90 - 0.30 * boop;
          duetMesh.lookX = 0.78;
          duetMesh.lookY = 0.5 + 0.48 * loft;
          duetMesh.lookStrength = 1;
          duetMesh.earFoldBias = -0.74;
          duetMesh.earRateMult = 2.5;
          duetMesh.tailSpeedMult = 2.7;
          duetMesh.touchMode = 3;
          duetMesh.touchX = 0.7;
          duetMesh.touchY = boop > 0.01 ? 0.95 : -0.3;
          duetMesh.touchStrength = Math.max(0.3, boop);
          fireOnce(`juggle-${bounceIdx}`, () => {
            duet.changedFamiliar = true;
            setFamiliarShape(false, 'happy', false);
            if (bounceIdx === 1) flashDuetPose(true, 720);
            spawnTouchParticles(0.68, 0.22, ['🐾', '✦', '♪'], 3);
          });
        } else {
          const u = duetSeg(p, 0.84, 1.0);
          bx = duetLerp(-48, 0, u);
          by = duetLerp(-20, 0, u) - 10 * Math.sin(u * Math.PI);
          bRot = 1080;
          duetMesh.lookX = 0.65 * (1 - u);
          duetMesh.lookY = 0.35 * (1 - u);
          duetMesh.lookStrength = 1 - u;
        }
      } else if (kind === 'claude-astrolabe-orbit') {
        if (p < 0.14) {
          const u = duetSeg(p, 0, 0.14);
          bx = duetLerp(0, -18, u);
          by = duetLerp(0, -34, u);
          bRot = -10 * u;
          duetMesh.lookX = 0.72 * u;
          duetMesh.lookY = 0.60 * u;
          duetMesh.lookStrength = u * 0.9;
        } else if (p < 0.84) {
          const u = (p - 0.14) / 0.70;
          const angle = u * Math.PI * 1.18;
          bx = -63 + 45 * Math.cos(angle);
          by = -34 - 18 * Math.sin(u * Math.PI);
          bRot = -10 * Math.cos(u * Math.PI * 2);
          bsx = 1 + 0.08 * Math.sin(u * Math.PI);
          bsy = 1 + 0.08 * Math.sin(u * Math.PI);
          const poise = Math.sin(u * Math.PI);
          petRot = ((bx + 63) / 45) * 4.2;
          petY = -2.8 * poise;
          duetMesh.lookX = Math.max(-0.9, Math.min(0.9, (bx + 70) / 44));
          duetMesh.lookY = 0.82 * poise;
          duetMesh.lookStrength = 0.92;
          duetMesh.touchMode = 5;
          duetMesh.touchX = duetMesh.lookX * 0.6;
          duetMesh.touchY = 0;
          duetMesh.touchStrength = 0.95 * poise;
          if (p >= 0.28) {
            fireOnce('opus-trail-1', () => {
              spawnTouchParticles(0.72, 0.18, ['✳', '✧'], 2);
            });
          }
          if (p >= 0.46) {
            fireOnce('opus-apex', () => {
              duet.changedFamiliar = true;
              setFamiliarShape(false, 'happy', false);
              flashDuetPose(false, 950);
              triggerDuetSparkBurst(false);
              spawnTouchParticles(0.50, 0.12, ['✳', '✧', '✨'], 4);
            });
          }
          if (p >= 0.68) {
            fireOnce('opus-trail-2', () => {
              spawnTouchParticles(0.24, 0.20, ['✳', '✨'], 2);
            });
          }
        } else {
          const u = duetSeg(p, 0.84, 1.0);
          bx = duetLerp(-101, 0, u);
          by = duetLerp(-34, 0, u) - 10 * Math.sin(u * Math.PI);
          bRot = -10 * (1 - u);
          duetMesh.lookX = duetLerp(-0.65, 0.2, u) * (1 - u);
          duetMesh.lookStrength = 0.65 * (1 - u);
        }
      } else if (kind === 'claude-waltz-glide') {
        if (p < 0.84) {
          const u = p / 0.84;
          const env = Math.sin(u * Math.PI);
          bx = -56 * env - 42 * Math.sin(u * Math.PI * 2);
          by = -34 * env - 14 * Math.sin(u * Math.PI * 2);
          bRot = 20 * Math.cos(u * Math.PI * 2);
          bsx = 1 + 0.08 * env;
          bsy = 1 + 0.08 * env;
          petRot = 5.2 * Math.sin(u * Math.PI * 2) * env;
          petX = 4.5 * Math.sin(u * Math.PI * 2) * env;
          petY = -4.5 * Math.abs(Math.sin(u * Math.PI * 2)) * env;
          duetMesh.lookX = Math.max(-0.9, Math.min(0.9, (bx + 68) / 46));
          duetMesh.lookY = 0.72 * env;
          duetMesh.lookStrength = 0.9 * env;
          duetMesh.touchMode = 5;
          duetMesh.touchX = Math.sin(u * Math.PI * 2) * 0.7;
          duetMesh.touchY = 0;
          duetMesh.touchStrength = 0.95 * env;
          fireOnce('sonnet-waltz-1', () => {
            duet.changedFamiliar = true;
            setFamiliarShape(false, 'happy', false);
            flashDuetPose(false, 1100);
          });
          if (p >= 0.24) {
            fireOnce('sonnet-note-1', () => {
              spawnTouchParticles(0.72, 0.20, ['♪', '✳', '✧'], 4);
            });
          }
          if (p >= 0.54) {
            fireOnce('sonnet-note-2', () => {
              triggerDuetSparkBurst(false);
              spawnTouchParticles(0.28, 0.18, ['✳', '♪', '✨'], 4);
            });
          }
        } else {
          const u = duetSeg(p, 0.84, 1.0);
          bx = duetLerp(-2, 0, u);
          by = duetLerp(-4, 0, u);
          bRot = 20 * (1 - u);
          duetMesh.lookStrength = 0.3 * (1 - u);
        }
      } else if (kind === 'react-poke-dart') {
        const env = Math.sin(p * Math.PI);
        if (duet.combo) {
          bx = -56 * env - 24 * Math.sin(p * Math.PI * 2);
          by = -42 * env - 8 * Math.sin(p * Math.PI * 2);
          bRot = 360 * duetSmooth(p);
        } else {
          bx = -50 * env;
          by = -38 * env;
          bRot = -22 * env + 14 * Math.sin(p * Math.PI * 2);
        }
        bsx = 1 + 0.12 * env;
        bsy = 1 + 0.12 * env;
        duetMesh.lookX = 0.9 * env;
        duetMesh.lookY = 0.72 * env;
        duetMesh.lookStrength = env;
        duetMesh.earFoldBias = -0.55 * env;
        fireOnce('poke-dart', () => {
          duet.changedFamiliar = true;
          setFamiliarShape(false, 'happy', duet.combo);
          triggerDuetSparkBurst(true);
        });
      } else if (kind === 'react-poke-nuzzle') {
        const env = Math.sin(p * Math.PI);
        bx = (duet.combo ? -56 : -46) * env;
        by = (duet.combo ? -26 : -24) * env;
        bRot = -18 * env;
        bsx = 1 - 0.08 * env;
        bsy = 1 + 0.08 * env;
        duetMesh.lookX = 0.88 * env;
        duetMesh.lookY = 0.28 * env;
        duetMesh.lookStrength = env;
        fireOnce('poke-nuzzle', () => {
          duet.changedFamiliar = true;
          setFamiliarShape(duet.combo, 'happy', duet.combo);
          if (duet.combo) buddyBtn.classList.add('shy');
          triggerDuetSparkBurst(true);
        });
      } else if (kind === 'react-poke-swat') {
        if (p < 0.34) {
          const u = duetSeg(p, 0, 0.34);
          bx = duetLerp(0, -52, u);
          by = duetLerp(0, -28, u);
          bRot = -16 * u;
          duetMesh.lookX = 0.78 * u;
          duetMesh.lookY = 0.36 * u;
          duetMesh.lookStrength = u;
          duetMesh.earFoldBias = 0.78 * u;
        } else {
          const u = (p - 0.34) / 0.66;
          const arc = Math.sin(u * Math.PI);
          bx = duetLerp(-52, 0, duetSmooth(u)) + 4 * arc;
          by = duetLerp(-28, 0, duetSmooth(u)) - (duet.combo ? 26 : 18) * arc;
          bRot = duet.combo ? 720 * duetSmooth(u) : 360 * duetSmooth(u);
          duetMesh.lookX = 0.82 * (1 - u);
          duetMesh.lookStrength = 1 - u;
          duetMesh.earFoldBias = 0.78 * (1 - u);
          fireOnce('poke-swat-hit', () => {
            duet.changedFamiliar = true;
            setFamiliarShape(false, 'warn', false);
            triggerDuetSparkBurst(false);
            spawnTouchParticles(0.70, 0.30, ['💥', '✦'], 3);
          });
        }
      } else if (kind === 'react-poke-chime') {
        const env = Math.sin(p * Math.PI);
        const reachX = currentPersona === 'sonnet' ? -48 : -34;
        const reachY = currentPersona === 'sonnet' ? -40 : -34;
        bx = reachX * env;
        by = reachY * env;
        bRot = (duet.combo ? 360 : 26) * env;
        bsx = 1 + 0.12 * env;
        bsy = 1 + 0.12 * env;
        duetMesh.lookX = 0.75 * env;
        duetMesh.lookY = 0.60 * env;
        duetMesh.lookStrength = 0.88 * env;
        fireOnce('poke-chime', () => {
          duet.changedFamiliar = true;
          setFamiliarShape(false, 'happy', duet.combo);
          triggerDuetSparkBurst(false);
        });
      } else if (kind === 'react-pet-snuggle') {
        const reachX = currentPersona === 'carbon' ? -46 : -54;
        const reachY = currentPersona === 'carbon' ? -24 : -26;
        const env = p < 0.20
          ? duetSeg(p, 0, 0.20)
          : p < 0.78
            ? 1
            : 1 - duetSeg(p, 0.78, 1.0);
        const rub = p >= 0.20 && p <= 0.78 ? Math.sin(((p - 0.20) / 0.58) * Math.PI * 3) : 0;
        bx = reachX * env - 5.0 * rub;
        by = reachY * env + 2.8 * Math.abs(rub);
        bRot = -16 * env + 9 * rub;
        bsx = 1 - 0.08 * env + 0.06 * rub;
        bsy = 1 + 0.08 * env - 0.06 * rub;
        duetMesh.lookX = 0.88 * env;
        duetMesh.lookY = 0.25 * env;
        duetMesh.lookStrength = env;
        duetMesh.purrBoost = 0.0024 * env;
        fireOnce('pet-snuggle', () => {
          duet.changedFamiliar = true;
          buddyBtn.classList.add('shy', 'duet-shimmer');
          setFamiliarShape(true, 'happy', true);
          triggerDuetSparkBurst(true);
        });
      } else if (kind === 'react-pet-claude') {
        const env = p < 0.20
          ? duetSeg(p, 0, 0.20)
          : p < 0.78
            ? 1
            : 1 - duetSeg(p, 0.78, 1.0);
        const sway = p >= 0.20 && p <= 0.78 ? Math.sin(((p - 0.20) / 0.58) * Math.PI * 2.5) : 0;
        bx = -42 * env + 5 * sway;
        by = -34 * env - 4 * Math.abs(sway);
        bRot = 18 * sway;
        bsx = 1 + 0.10 * env;
        bsy = 1 + 0.10 * env;
        duetMesh.lookX = 0.72 * env;
        duetMesh.lookY = 0.52 * env;
        duetMesh.lookStrength = 0.85 * env;
        fireOnce('pet-claude', () => {
          duet.changedFamiliar = true;
          setFamiliarShape(false, 'happy', true);
          triggerDuetSparkBurst(false);
        });
      } else if (kind === 'react-star-click') {
        const env = Math.sin(p * Math.PI);
        duetMesh.lookX = 0.94 * env;
        duetMesh.lookY = 0.28 * env;
        duetMesh.lookStrength = env;
        if (!isClaude) {
          duetMesh.earFoldBias = duet.combo ? 0.52 * env : -0.58 * env;
          duetMesh.earRateMult = 2.0;
        }
      }

      if (controlsStar) {
        // Strictly clamp star flight inside stage/overlay safe bounds so zero clipping ever occurs
        const safeBx = Math.max(-110, Math.min(4, bx));
        const safeBy = Math.max(-52, Math.min(12, by));
        bfCarrier.style.transform = `translate3d(${safeBx.toFixed(1)}px, ${safeBy.toFixed(1)}px, 0)`;
        bfWrap.style.transform = `rotate(${bRot.toFixed(1)}deg) scale(${bsx.toFixed(3)}, ${bsy.toFixed(3)})`;
      }
      if (drivesBody) {
        petTouchWrap.style.transform = `translate3d(${petX.toFixed(1)}px, ${petY.toFixed(1)}px, 0) rotate(${petRot.toFixed(2)}deg) scale(${petSx.toFixed(3)}, ${petSy.toFixed(3)})`;
        if (gaitRaf === null) {
          petShadow.style.transform = `translate3d(${(petX * 0.75).toFixed(1)}px, 0, 0) scaleX(${shScale.toFixed(3)})`;
          petShadow.style.opacity = shOp.toFixed(2);
        }
      }

      duet.rafId = requestAnimationFrame(tick);
    };
    duet.rafId = requestAnimationFrame(tick);
  }

  function pickNextIdleDuet(pid: PersonaId): StarDuetKind {
    const pool = IDLE_DUET_POOLS[pid] || IDLE_DUET_POOLS.neon;
    const distinct = Array.from(new Set(pool));
    let choice = pool[Math.floor(Math.random() * pool.length)];
    if (choice === lastIdleDuetKind && distinct.length > 1) {
      const others = pool.filter((k) => k !== lastIdleDuetKind);
      choice = others[Math.floor(Math.random() * others.length)];
    }
    lastIdleDuetKind = choice;
    return choice;
  }

  function playIdleDuetNow(): void {
    if (paused || collapsed || document.hidden || lastMood !== 'idle') return;
    if (cardOpen || wheelOpen || isDraggingState || buddyHovered) return;
    const choice = pickNextIdleDuet(currentPersona);
    playStarDuet(choice, { isIdleSkit: true });
    scheduleBuddyIdleTrick();
  }

  function scheduleBuddyIdleTrick(initial = false): void {
    if (buddyTrickTimer !== null) {
      window.clearTimeout(buddyTrickTimer);
      buddyTrickTimer = null;
    }
    if (paused || collapsed || document.hidden || lastMood !== 'idle') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const isPreviewLike = lastPreviewMode || lastSnap?.event === 'preview';
    const delay = initial
      ? (isPreviewLike ? (950 + Math.random() * 350) : (3400 + Math.random() * 2000))
      : (isPreviewLike ? (3200 + Math.random() * 1400) : (5600 + Math.random() * 3400));
    buddyTrickTimer = window.setTimeout(() => {
      buddyTrickTimer = null;
      if (lastMood !== 'idle' || paused || collapsed || document.hidden) return;
      if (!buddyBtn.classList.contains('spinning') && !activeDuet && !cardOpen && !wheelOpen && !isDraggingState && !buddyHovered) {
        const choice = pickNextIdleDuet(currentPersona);
        playStarDuet(choice, { isIdleSkit: true });
      }
      scheduleBuddyIdleTrick(false);
    }, delay);
  }

  function stopIdleTimers(): void {
    if (idleBlinkTimer !== null) { window.clearTimeout(idleBlinkTimer); idleBlinkTimer = null; }
    if (idleChoreoTimer !== null) { window.clearTimeout(idleChoreoTimer); idleChoreoTimer = null; }
    if (idleRestoreTimer !== null) { window.clearTimeout(idleRestoreTimer); idleRestoreTimer = null; }
    if (buddyTrickTimer !== null) { window.clearTimeout(buddyTrickTimer); buddyTrickTimer = null; }
    clearBuddyTrick();
    stopMoodCompanionLoop();
  }

  function resetActorAndBuddyTransforms(): void {
    actor.classList.remove('raf-motion');
    actor.style.transform = '';
    petTouchWrap.classList.remove('duet-active', 'pet-blush');
    petTouchWrap.style.transform = '';
    petFlip.style.transform = '';
    petShadow.style.transform = '';
    petShadow.style.opacity = '';
    buddyBtn.classList.remove('is-following', 'duet-active', 'mood-orbit', 'duet-shimmer', 'duet-glint');
    buddyBtn.style.transform = '';
    bfCarrier.style.transform = '';
    bfWrap.style.transform = '';
    buddyFollowInit = false;
  }

  // =========================================================================
  // 60 FPS Retina Canvas Renderer + Pre-Decoded Optical-Flow Strip Cache
  // =========================================================================
  const MAX_IMG_CACHE = 64;
  const imgCache = new Map<string, HTMLImageElement>();
  const MAX_STRIP_CACHE = 48;
  const stripCache = new Map<string, { img: HTMLImageElement; cols: number; cyclic: boolean; ready: boolean; failed: boolean }>();
  let clipRaf: number | null = null;
  let clipSleepTimer: number | null = null;
  let clipWakeFn: (() => void) | null = null;
  let fpsRenderedFrames = 0;
  let activeRenderMode = 'img';
  let activeStripCols = 0;
  let renderSurface: 'img' | 'canvas' | 'webgl' = 'img';
  let lastCanvasDrawImg: HTMLImageElement | null = null;
  let lastCanvasDrawIdx = -2;

  function cancelClipSchedule(): void {
    if (clipRaf !== null) {
      cancelAnimationFrame(clipRaf);
      clipRaf = null;
    }
    if (clipSleepTimer !== null) {
      window.clearTimeout(clipSleepTimer);
      clipSleepTimer = null;
    }
    clipWakeFn = null;
  }

  function setRenderSurface(next: 'img' | 'canvas' | 'webgl'): void {
    if (next === renderSurface) return;
    renderSurface = next;
    petFlip.classList.toggle('use-canvas', next === 'canvas');
    petFlip.classList.toggle('use-webgl', next === 'webgl');
  }

  function setRenderMode(mode: string, cols = 0): void {
    if (mode === activeRenderMode && cols === activeStripCols) return;
    activeRenderMode = mode;
    activeStripCols = cols;
    stage.dataset.renderMode = mode;
    stage.dataset.stripCols = String(cols);
  }

  function getCachedImage(src: string): HTMLImageElement | null {
    if (!src) return null;
    const existing = imgCache.get(src);
    if (existing) {
      imgCache.delete(src);
      imgCache.set(src, existing);
      return existing.complete && existing.naturalWidth > 0 ? existing : null;
    }
    while (imgCache.size >= MAX_IMG_CACHE) {
      const oldestKey = imgCache.keys().next().value;
      if (!oldestKey) break;
      imgCache.delete(oldestKey);
    }
    const im = new Image();
    im.decoding = 'async';
    im.src = src;
    imgCache.set(src, im);
    return im.complete && im.naturalWidth > 0 ? im : null;
  }

  const STRIP_COLS_BY_ACTION: Record<string, number> = {
    idle: 18, sleepy: 18, error: 18, goal: 18,
    read: 18, sew: 18, draw: 18, coding: 18, think: 18, compact: 18, summon: 18, bg: 18,
    celebrate: 18, greet: 18, run: 18, spin: 18,
  };

  const FESTIVAL_STRIP_OUTFITS = new Set<FestivalId>(['commander', 'christmas', 'spring', 'midautumn', 'halloween']);
  const FESTIVAL_STRIP_ACTIONS = new Set(['read', 'sew', 'bg', 'coding', 'draw', 'think', 'compact', 'goal']);
  const FESTIVAL_EXTRA_STRIP_ACTIONS: Partial<Record<FestivalId, Set<string>>> = {
    halloween: new Set(['celebrate', 'summon']),
    commander: new Set(['idle', 'sleepy']),
  };

  function hasFestivalStrip(fid: FestivalId, actionKey: string): boolean {
    if (!FESTIVAL_STRIP_OUTFITS.has(fid)) return false;
    return FESTIVAL_STRIP_ACTIONS.has(actionKey) || Boolean(FESTIVAL_EXTRA_STRIP_ACTIONS[fid]?.has(actionKey));
  }

  function getStripFor(pid: PersonaId, actionKey: string, forceBase = false): { img: HTMLImageElement; cols: number; cyclic: boolean; ready: boolean; failed: boolean } | null {
    if (!assetBase && !opts?.loadStripUri) return null;
    const defaultCols = STRIP_COLS_BY_ACTION[actionKey];
    if (!defaultCols) return null;
    const useFest = !forceBase && hasFestivalStrip(currentFestival, actionKey);
    if (!forceBase && !useFest && currentFestival !== 'normal' && actionKey !== 'spin') return null;
    const festId: FestivalId = useFest ? currentFestival : 'normal';
    const key = useFest ? `${festId}:${pid}:${actionKey}` : `${pid}:${actionKey}`;
    const existing = stripCache.get(key);
    if (existing) {
      // Refresh LRU recency
      stripCache.delete(key);
      stripCache.set(key, existing);
      return existing;
    }
    while (stripCache.size >= MAX_STRIP_CACHE) {
      const oldestKey = stripCache.keys().next().value;
      if (!oldestKey) break;
      const oldEntry = stripCache.get(oldestKey);
      stripCache.delete(oldestKey);
      if (oldEntry) {
        oldEntry.ready = false;
        oldEntry.img.onload = null;
        oldEntry.img.onerror = null;
        oldEntry.img.src = '';
      }
    }
    const im = new Image();
    im.decoding = 'async';
    const entry = { img: im, cols: defaultCols, cyclic: actionKey === 'run' || actionKey === 'spin', ready: false, failed: false };
    let triedMcp = false;
    const finalize = () => {
      if (im.naturalWidth > 0 && im.naturalHeight > 0) {
        const detected = Math.max(1, Math.round(im.naturalWidth / im.naturalHeight));
        entry.cols = detected;
        entry.cyclic = detected === 24 || detected === 18 || detected === 12 || actionKey === 'run' || actionKey === 'spin';
      }
      entry.ready = true;
    };
    const loadViaMcp = () => {
      if (triedMcp || !opts?.loadStripUri) {
        entry.failed = true;
        return;
      }
      triedMcp = true;
      void opts.loadStripUri(pid, actionKey, festId).then((uri) => {
        if (uri) {
          im.src = uri;
        } else {
          entry.failed = true;
          stripCache.delete(key);
        }
      }).catch(() => {
        entry.failed = true;
        stripCache.delete(key);
      });
    };
    im.onload = () => {
      if (typeof im.decode === 'function') {
        im.decode().then(finalize).catch(finalize);
      } else {
        finalize();
      }
    };
    im.onerror = () => loadViaMcp();
    stripCache.set(key, entry);
    if (assetBase && window.location.protocol === 'file:') {
      im.src = useFest
        ? `${assetBase}strips/${festId}/${pid}/${actionKey}.webp?v=844`
        : `${assetBase}strips/${pid}/${actionKey}.webp?v=844`;
    } else if (opts?.loadStripUri) {
      loadViaMcp();
    } else if (assetBase) {
      im.src = useFest
        ? `${assetBase}strips/${festId}/${pid}/${actionKey}.webp?v=844`
        : `${assetBase}strips/${pid}/${actionKey}.webp?v=844`;
    }
    return entry;
  }

  // Return ONLY the 100% crisp, hand-drawn anime cel keyframes inside each strip,
  // skipping baked-in optical-flow / alpha-crossfade ghost in-betweens!
  function crispKeyframesForCols(cols: number): number[] {
    if (cols === 24) return [0, 4, 8, 12, 16, 20];
    if (cols === 20) return [0, 5, 10, 15];
    if (cols === 18) return Array.from({ length: 17 }, (_, i) => i);
    if (cols === 16) return [0, 4, 8, 12];
    if (cols === 9 || cols === 10) return [0, cols - 1];
    return Array.from({ length: Math.max(1, cols) }, (_, i) => i);
  }
  const crispKfCache = new Map<number, number[]>();
  function getCachedCrispKeyframes(cols: number): number[] {
    let cached = crispKfCache.get(cols);
    if (!cached) {
      cached = crispKeyframesForCols(cols);
      crispKfCache.set(cols, cached);
    }
    return cached;
  }

  // Crisp single-frame anime cel renderer (ZERO baked-in ghost frames, ZERO double-exposure).
  // `norm` is normalized progress in [0, 1) for cyclic strips or [0, 1] for non-cyclic strips.
  function drawCanvasStripCel(
    entry: { img: HTMLImageElement; cols: number },
    norm: number,
    cyclic: boolean,
  ): void {
    if (!petCtx || !entry.img.naturalWidth || !entry.img.naturalHeight) return;
    const keys = getCachedCrispKeyframes(entry.cols);
    let idx: number;
    if (cyclic) {
      const wrapped = ((norm % 1) + 1) % 1;
      idx = keys[Math.floor(wrapped * keys.length) % keys.length];
    } else {
      const clamped = Math.max(0, Math.min(1, norm));
      idx = keys[Math.round(clamped * (keys.length - 1))];
    }
    setRenderSurface('canvas');
    if (entry.img === lastCanvasDrawImg && idx === lastCanvasDrawIdx) return;
    lastCanvasDrawImg = entry.img;
    lastCanvasDrawIdx = idx;

    const sw = entry.img.naturalWidth / entry.cols;
    const sh = entry.img.naturalHeight;
    const cw = petCanvas.width;
    const ch = petCanvas.height;
    petCtx.clearRect(0, 0, cw, ch);
    petCtx.imageSmoothingEnabled = true;
    petCtx.imageSmoothingQuality = 'high';
    petCtx.globalAlpha = 1;
    petCtx.drawImage(entry.img, idx * sw, 0, sw, sh, 0, 0, cw, ch);
    fpsRenderedFrames += 1;
  }

  function drawCanvasSingleImage(src: string): boolean {
    if (!petCtx || !src) return false;
    const im = getCachedImage(src);
    if (!im) return false;
    setRenderSurface('canvas');
    if (im === lastCanvasDrawImg && lastCanvasDrawIdx === -1) return true;
    lastCanvasDrawImg = im;
    lastCanvasDrawIdx = -1;
    const cw = petCanvas.width;
    const ch = petCanvas.height;
    petCtx.clearRect(0, 0, cw, ch);
    petCtx.imageSmoothingEnabled = true;
    petCtx.imageSmoothingQuality = 'high';
    petCtx.globalAlpha = 1;
    petCtx.drawImage(im, 0, 0, cw, ch);
    fpsRenderedFrames += 1;
    return true;
  }

  // Live interactive touch impulse fed into WebGL feline mesh shader
  let meshTouchX = 0;
  let meshTouchY = 0;
  let meshTouchMode = 0; // 0=none, 1=pet, 2=poke, 5=Claude poise nod
  let meshTouchStartAt = 0;
  let meshTouchDurMs = 1200;

  function wakeClipLoop(): void {
    if (clipSleepTimer !== null && clipWakeFn) {
      window.clearTimeout(clipSleepTimer);
      clipSleepTimer = null;
      const wake = clipWakeFn;
      wake();
    }
  }

  function triggerMeshTouch(mode: 1 | 2 | 5, relX: number, relY: number, durMs: number): void {
    meshTouchX = Math.max(-1, Math.min(1, (relX - 0.5) * 2));
    meshTouchY = Math.max(-1, Math.min(1, (relY - 0.5) * 2));
    meshTouchMode = mode;
    meshTouchStartAt = performance.now();
    meshTouchDurMs = durMs;
    // Immediately wake any low-FPS idle/sleepy sleep timer so touch feedback is instant at 60-120fps
    wakeClipLoop();
  }

  // Per-persona temperament speed & energy multipliers:
  // Hyper-impatient fast models (hydrogen/helium/sonnet) move ~2x faster & bouncier than composed flagships (neon/carbon/opus)!
  const PERSONA_SPEED_SCALE: Record<PersonaId, number> = {
    hydrogen: 0.64,
    helium: 0.70,
    sonnet: 0.78,
    neon: 1.12,
    carbon: 1.28,
    opus: 1.36,
  };

  const dampedMeshProfileCache: Record<string, typeof MESH_PROFILES[string]> = {};

  const meshDynamicScratch = {
    isCatgirl: true,
    touchX: 0,
    touchY: 0,
    touchStrength: 0,
    touchMode: 0,
    earFoldBias: 0,
    tailSpeedMult: 1,
    earRateMult: 1,
    headBobMult: 0.55,
    lookX: 0,
    lookY: 0,
    lookStrength: 0,
    purrBoost: 0,
  };

  function buildMeshDynamic(profileKey: string): typeof meshDynamicScratch {
    const isCatgirl = !isClaudePersona(currentPersona);
    const tCfg = PERSONA_TEMPERAMENT[currentPersona] || PERSONA_TEMPERAMENT.neon;
    const now = performance.now();
    let touchStrength = 0;
    if (meshTouchMode > 0 && meshTouchStartAt > 0) {
      const p = (now - meshTouchStartAt) / Math.max(1, meshTouchDurMs);
      if (p < 1) {
        touchStrength = Math.pow(1 - p, 1.6);
      } else {
        meshTouchMode = 0;
      }
    }
    const useDuetTouch = touchStrength <= 0.002 && duetMesh.active && duetMesh.touchMode > 0 && duetMesh.touchStrength > 0.002;
    meshDynamicScratch.isCatgirl = isCatgirl;
    meshDynamicScratch.touchX = useDuetTouch ? duetMesh.touchX : meshTouchX;
    meshDynamicScratch.touchY = useDuetTouch ? duetMesh.touchY : meshTouchY;
    meshDynamicScratch.touchStrength = useDuetTouch ? duetMesh.touchStrength : touchStrength;
    meshDynamicScratch.touchMode = useDuetTouch ? duetMesh.touchMode : (touchStrength > 0.002 ? meshTouchMode : 0);
    const baseEarFold = (currentPersona === 'hydrogen' && profileKey === 'thinking') ? 0.65 : 0.0;
    const baseTailSpeed = currentPersona === 'hydrogen' ? 1.80
      : currentPersona === 'helium' ? 1.65
        : currentPersona === 'neon' ? 0.78
          : currentPersona === 'carbon' ? 0.62
            : 1.0;
    const baseEarRate = currentPersona === 'hydrogen' ? 1.85
      : currentPersona === 'helium' ? 1.65
        : currentPersona === 'neon' ? 0.76
          : currentPersona === 'carbon' ? 0.60
            : 1.0;
    meshDynamicScratch.earFoldBias = baseEarFold + (duetMesh.active && isCatgirl ? duetMesh.earFoldBias : 0.0);
    meshDynamicScratch.tailSpeedMult = baseTailSpeed * (duetMesh.active && isCatgirl ? duetMesh.tailSpeedMult : 1.0);
    meshDynamicScratch.earRateMult = baseEarRate * (duetMesh.active && isCatgirl ? duetMesh.earRateMult : 1.0);
    meshDynamicScratch.headBobMult = tCfg.tier === 'turbo' ? 1.55 : (tCfg.tier === 'titan' ? 0.42 : 0.55);
    meshDynamicScratch.lookX = duetMesh.active ? duetMesh.lookX : 0;
    meshDynamicScratch.lookY = duetMesh.active ? duetMesh.lookY : 0;
    meshDynamicScratch.lookStrength = duetMesh.active ? duetMesh.lookStrength : 0;
    meshDynamicScratch.purrBoost = (duetMesh.active && isCatgirl) ? duetMesh.purrBoost : 0;
    return meshDynamicScratch;
  }

  function drawMeshFrame(
    img: HTMLImageElement,
    frameIdx: number,
    totalCols: number,
    timeSec: number,
    profileKey: string,
  ): boolean {
    if (!meshRenderer.supported) return false;
    const profile = MESH_PROFILES[profileKey] || MESH_PROFILES.idle;
    const dyn = buildMeshDynamic(profileKey);
    const damp = (totalCols >= 15 && dyn.touchStrength <= 0.001 && dyn.lookStrength <= 0.005) ? 0.35 : 1.0;
    let effProfile = profile;
    if (damp < 1.0) {
      const cacheKey = profileKey in MESH_PROFILES ? profileKey : 'idle';
      let cached = dampedMeshProfileCache[cacheKey];
      if (!cached) {
        cached = {
          ...profile,
          breathAmp: profile.breathAmp * 0.30,
          swayAmp: 0.0,
          hairWaveAmp: profile.hairWaveAmp * 0.35,
          headBobAmp: 0.0,
          tailAmp: (profile.tailAmp ?? 0.014) * damp,
          earTwitchAmp: (profile.earTwitchAmp ?? 0.014) * damp,
        };
        dampedMeshProfileCache[cacheKey] = cached;
      }
      effProfile = cached;
    }
    const ok = meshRenderer.draw(img, frameIdx, totalCols, timeSec, effProfile, dyn);
    if (ok) {
      setRenderSurface('webgl');
      fpsRenderedFrames += 1;
    }
    return ok;
  }

  function disableCanvasLayer(): void {
    lastCanvasDrawImg = null;
    lastCanvasDrawIdx = -2;
    meshRenderer.clear();
    if (petCtx) petCtx.clearRect(0, 0, petCanvas.width, petCanvas.height);
    setRenderSurface('img');
  }

  function clearHandoffFxCanvases(): void {
    fxHandoffBack.classList.remove('active');
    fxHandoffFront.classList.remove('active');
    if (fxHandoffBack.width !== 0 || fxHandoffBack.height !== 0) {
      fxHandoffBack.width = 0;
      fxHandoffBack.height = 0;
    }
    if (fxHandoffFront.width !== 0 || fxHandoffFront.height !== 0) {
      fxHandoffFront.width = 0;
      fxHandoffFront.height = 0;
    }
  }

  function stopHandoffMorph(): void {
    handoffGen += 1;
    if (handoffRaf !== null) {
      cancelAnimationFrame(handoffRaf);
      handoffRaf = null;
    }
    if (handoffLoopTimer !== null) {
      window.clearTimeout(handoffLoopTimer);
      handoffLoopTimer = null;
    }
    activeHandoffTarget = null;
    lastCanvasDrawImg = null;
    lastCanvasDrawIdx = -2;
    petImgPrev.classList.remove('fading');
    clearHandoffFxCanvases();
    actor.classList.remove('is-spinning');
    petFlip.classList.remove('spin-glow');
    petFlip.style.removeProperty('--spin-flash');
    petFlip.style.transform = '';
    actor.style.transform = '';
    petShadow.style.transform = '';
    petShadow.style.opacity = '';
    fxHandoffFlash.classList.remove('burst');
    delete stage.dataset.handoffDir;
  }

  // =========================================================================
  // Silky 60fps Starlight Orbital Transformation (Curated 360° + Weave + 3D FX)
  // =========================================================================
  function startHandoffMorph(
    fromSrc: string,
    toSrc: string,
    dir: 'to-commander' | 'to-executor',
    durationMs?: number,
    fromPid: PersonaId = currentPersona,
    toPid: PersonaId = currentPersona,
    fromNonDaily?: boolean,
    toNonDaily?: boolean,
    modelPending = false,
  ): void {
    const gen = ++handoffGen;
    if (handoffRaf !== null) {
      cancelAnimationFrame(handoffRaf);
      handoffRaf = null;
    }
    if (crossfadeRaf !== null) {
      cancelAnimationFrame(crossfadeRaf);
      crossfadeRaf = null;
    }
    stage.classList.remove('persona-swap');
    petImgPrev.classList.remove('fading');
    lastCanvasDrawImg = null;
    lastCanvasDrawIdx = -2;
    const effFromNonDaily = fromNonDaily ?? (currentFestival !== 'normal');
    const effToNonDaily = toNonDaily ?? (currentFestival !== 'normal');
    const effDur = durationMs ?? ((effFromNonDaily || effToNonDaily) ? HANDOFF_OUTFIT_DURATION_MS : HANDOFF_DURATION_MS);
    activeHandoffTarget = { src: toSrc, pid: toPid, nonDaily: effToNonDaily, modelPending: Boolean(modelPending) };
    getStripFor(fromPid, 'spin', true);
    getStripFor(toPid, 'spin', true);
    getCachedImage(fromSrc);
    getCachedImage(toSrc);
    stage.dataset.handoffDir = dir;
    setRenderMode('starlight-orbit-60fps', 16);
    const prefersReduced = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (paused || collapsed || document.hidden || prefersReduced || !petCtx) {
      const finalSrc = activeHandoffTarget?.src || toSrc || fromSrc;
      petImg.src = finalSrc;
      currentFrameSrc = finalSrc;
      activeHandoffTarget = null;
      clearHandoffFxCanvases();
      disableCanvasLayer();
      delete stage.dataset.handoffDir;
      return;
    }

    // Lazily allocate 544x408 handoff FX backing stores only while a handoff runs
    if (fxHandoffBack.width !== 544 || fxHandoffBack.height !== 408) {
      fxHandoffBack.width = 544;
      fxHandoffBack.height = 408;
    }
    if (fxHandoffFront.width !== 544 || fxHandoffFront.height !== 408) {
      fxHandoffFront.width = 544;
      fxHandoffFront.height = 408;
    }

    const HANDOFF_MODEL_WAIT_MAX_MS = 2200;
    const fxScale = 2;
    const fxCx = fxHandoffFront.width * 0.5;
    const fxFootY = (204 - 18 - 128 * (13 / 160)) * fxScale;
    const t0 = performance.now();
    let effectiveStart = t0;
    let holdStartAt: number | null = null;
    let fxCanvasesShown = false;

    const step = (now: number) => {
      if (handoffGen !== gen || paused || collapsed || document.hidden || !petCtx) {
        if (handoffGen === gen) stopHandoffMorph();
        return;
      }
      const curToNonDaily = activeHandoffTarget?.nonDaily ?? effToNonDaily;
      const curToPid = (activeHandoffTarget?.pid || toPid) as HandoffPersonaId;
      const curToSrc = activeHandoffTarget?.src || toSrc;
      const stillPendingModel = Boolean(activeHandoffTarget?.modelPending);
      const holdP = curToNonDaily ? 0.74 : (effFromNonDaily ? 0.56 : 0.48);

      let p = Math.min(1, (now - effectiveStart) / effDur);
      let plan: HandoffFramePlan;
      if (stillPendingModel && p >= holdP) {
        if (holdStartAt === null) holdStartAt = now;
        const heldMs = now - holdStartAt;
        if (heldMs < HANDOFF_MODEL_WAIT_MAX_MS) {
          // Stay spinning smoothly in pure glowing starlight silhouette while awaiting target model confirmation
          effectiveStart = now - holdP * effDur;
          p = holdP;
          const basePlan = computeOutfitHandoffState(holdP, effFromNonDaily, curToNonDaily);
          if (effFromNonDaily || curToNonDaily) {
            const loopAngle = (basePlan.angleNorm + heldMs / 1050) % 1.0;
            plan = {
              angleNorm: loopAngle,
              vel: 0.72,
              swapped: loopAngle >= 0.50,
              renderMode: 'silhouette',
              weaveProgress: -1,
              weaveTarget: 'spin',
            };
          } else {
            plan = basePlan;
          }
        } else {
          if (activeHandoffTarget) activeHandoffTarget.modelPending = false;
          holdStartAt = null;
          plan = computeOutfitHandoffState(p, effFromNonDaily, curToNonDaily);
        }
      } else {
        holdStartAt = null;
        plan = computeOutfitHandoffState(p, effFromNonDaily, curToNonDaily);
      }

      const activePid = (plan.swapped ? curToPid : fromPid) as HandoffPersonaId;
      const strip = getStripFor(activePid, 'spin', true);

      const cw = petCanvas.width;
      const ch = petCanvas.height;
      petCtx.setTransform(1, 0, 0, 1, 0, 0);
      petCtx.clearRect(0, 0, cw, ch);

      drawHandoffCharacter(petCtx, {
        cw,
        ch,
        p,
        plan,
        fromPid: fromPid as HandoffPersonaId,
        toPid: curToPid,
        spinImg: (strip && strip.ready && !strip.failed) ? strip.img : null,
        spinCols: strip?.cols || 18,
        fromImg: getCachedImage(fromSrc),
        toImg: getCachedImage(curToSrc),
        isLight: stage.dataset.theme === 'light',
      });

      if (fxHandoffBackCtx) {
        if (!fxCanvasesShown) fxHandoffBack.classList.add('active');
        fxHandoffBackCtx.setTransform(1, 0, 0, 1, 0, 0);
        fxHandoffBackCtx.clearRect(0, 0, fxHandoffBack.width, fxHandoffBack.height);
        drawHandoffParticleLayer(fxHandoffBackCtx, {
          cx: fxCx,
          footY: fxFootY,
          scale: fxScale,
          p,
          angleNorm: plan.angleNorm,
          fromPid: fromPid as HandoffPersonaId,
          toPid: curToPid,
          pass: 'back',
        });
      }
      if (fxHandoffFrontCtx) {
        if (!fxCanvasesShown) fxHandoffFront.classList.add('active');
        fxHandoffFrontCtx.setTransform(1, 0, 0, 1, 0, 0);
        fxHandoffFrontCtx.clearRect(0, 0, fxHandoffFront.width, fxHandoffFront.height);
        drawHandoffParticleLayer(fxHandoffFrontCtx, {
          cx: fxCx,
          footY: fxFootY,
          scale: fxScale,
          p,
          angleNorm: plan.angleNorm,
          fromPid: fromPid as HandoffPersonaId,
          toPid: curToPid,
          pass: 'front',
          weaveProgress: plan.weaveProgress,
        });
      }
      fxCanvasesShown = true;

      setRenderSurface('canvas');
      petShadow.style.transform = '';
      petShadow.style.opacity = '';
      fpsRenderedFrames += 1;

      if (p < 1) {
        handoffRaf = requestAnimationFrame(step);
      } else {
        handoffRaf = null;
        const finalSrc = activeHandoffTarget?.src || toSrc || fromSrc;
        activeHandoffTarget = null;
        clearHandoffFxCanvases();
        petImg.src = finalSrc;
        currentFrameSrc = finalSrc;
        petShadow.style.transform = '';
        petShadow.style.opacity = '';
        const finish = () => {
          if (handoffGen !== gen) return;
          disableCanvasLayer();
          delete stage.dataset.handoffDir;
          if (pendingTransition && pendingTimer === null) {
            const nextP = pendingTransition;
            pendingTransition = null;
            commitMood(nextP.mood, nextP.snap, nextP.bubble, nextP.previewMode);
            scheduleSettleAfter(nextP.snap, nextP.mood);
          }
        };
        if (petImg.complete && petImg.naturalWidth > 0) {
          finish();
        } else if (typeof petImg.decode === 'function') {
          petImg.decode().then(finish, finish);
        } else {
          finish();
        }
      }
    };
    step(t0);
  }

  function startHandoffPreviewLoop(dir: 'to-commander' | 'to-executor'): void {
    const partnerA: PersonaId = (currentPersona === 'carbon' || currentPersona === 'helium')
      ? (dir === 'to-commander' ? 'helium' : 'carbon')
      : currentPersona;
    const partnerB: PersonaId = dir === 'to-commander'
      ? (partnerA === 'carbon' ? 'neon' : 'carbon')
      : (partnerA === 'helium' ? 'neon' : 'helium');
    const srcA = (getActiveSprites(partnerA).idle_open || getActiveSprites(partnerA).wink || SPRITES.wink);
    const srcB = (getActiveSprites(partnerB).idle_open || getActiveSprites(partnerB).wink || SPRITES.wink);
    let forward = true;
    const runPass = () => {
      if (paused || collapsed || document.hidden) return;
      const nonDaily = currentFestival !== 'normal';
      const durMs = nonDaily ? HANDOFF_OUTFIT_DURATION_MS : HANDOFF_DURATION_MS;
      const cycleMs = nonDaily ? HANDOFF_OUTFIT_PREVIEW_CYCLE_MS : HANDOFF_PREVIEW_CYCLE_MS;
      startHandoffMorph(
        forward ? srcA : srcB,
        forward ? srcB : srcA,
        dir,
        durMs,
        forward ? partnerA : partnerB,
        forward ? partnerB : partnerA,
        nonDaily,
        nonDaily,
      );
      forward = !forward;
      handoffLoopTimer = window.setTimeout(runPass, cycleMs);
    };
    runPass();
  }

  function stopRunLoop(keepCanvas = false): void {
    stopHandoffMorph();
    if (runTimer !== null) {
      window.clearInterval(runTimer);
      runTimer = null;
    }
    cancelClipSchedule();
    if (gaitRaf !== null) {
      cancelAnimationFrame(gaitRaf);
      gaitRaf = null;
    }
    petCanvas.style.transform = '';
    if (!keepCanvas) disableCanvasLayer();
    stopIdleTimers();
    actor.classList.remove('flip');
    resetActorAndBuddyTransforms();
  }

  function getAdaptiveFrameIntervalMs(profileOrAction: string | null, now: number): number {
    if (meshTouchMode > 0 && meshTouchStartAt > 0 && (now - meshTouchStartAt) < Math.max(1500, meshTouchDurMs)) {
      return 0;
    }
    if (duetMesh.active) {
      return 16;
    }
    const effMood = lastMood || profileOrAction || 'idle';
    if (effMood === 'sleepy' || profileOrAction === 'sleepy') {
      return 125; // ~8 FPS peaceful rest
    }
    if (
      effMood === 'idle' ||
      effMood === 'quota_warn' ||
      profileOrAction === 'idle' ||
      profileOrAction === 'quota_warn'
    ) {
      return 55; // ~18 FPS smooth anime idle breathing + ear/tail sway
    }
    return 16; // ~60 FPS cap for active work states
  }

  function scheduleNextClipTick(step: (now: number) => void, minInterval: number): void {
    if (minInterval >= 50) {
      clipRaf = null;
      clipWakeFn = () => {
        if (paused || collapsed || document.hidden || clipRaf !== null) return;
        clipRaf = requestAnimationFrame(step);
      };
      clipSleepTimer = window.setTimeout(() => {
        clipSleepTimer = null;
        if (paused || collapsed || document.hidden) return;
        clipRaf = requestAnimationFrame(step);
      }, Math.max(12, Math.floor(minInterval - 8)));
    } else {
      clipWakeFn = null;
      clipRaf = requestAnimationFrame(step);
    }
  }

  function startMeshPoseLoop(src: string, profileKey: string, blinkSrc?: string): void {
    if (runTimer !== null) { window.clearInterval(runTimer); runTimer = null; }
    cancelClipSchedule();
    if (!src) return;
    getCachedImage(src);
    if (blinkSrc && blinkSrc !== src) getCachedImage(blinkSrc);
    if (!meshRenderer.supported || paused || collapsed || document.hidden) {
      disableCanvasLayer();
      setPetFrame(src, true);
      setRenderMode('img', 0);
      return;
    }
    const startTs = performance.now();
    let nextBlinkAt = blinkSrc && blinkSrc !== src ? startTs + 3200 + Math.random() * 1800 : Infinity;
    let blinkEndAt = 0;
    let lastDrawTs = 0;

    const step = (now: number) => {
      if (paused || collapsed || document.hidden) {
        cancelClipSchedule();
        return;
      }
      const minInterval = getAdaptiveFrameIntervalMs(profileKey, now);
      if (lastDrawTs > 0 && minInterval > 0 && (now - lastDrawTs) < minInterval) {
        const remaining = minInterval - (now - lastDrawTs);
        scheduleNextClipTick(step, remaining >= 24 ? remaining : 0);
        return;
      }
      lastDrawTs = now;
      let activeSrc = src;
      if (blinkSrc && blinkSrc !== src) {
        if (now >= nextBlinkAt && blinkEndAt === 0) {
          blinkEndAt = now + 125;
        }
        if (blinkEndAt > 0) {
          if (now < blinkEndAt) {
            activeSrc = blinkSrc;
          } else {
            blinkEndAt = 0;
            nextBlinkAt = now + 3400 + Math.random() * 1800;
          }
        }
      }
      const im = getCachedImage(activeSrc) || getCachedImage(src);
      if (im && drawMeshFrame(im, 0, 1, (now - startTs) / 1000, profileKey)) {
        setRenderMode('webgl-60fps', 1);
      } else {
        setPetFrame(activeSrc, true);
      }
      scheduleNextClipTick(step, minInterval);
    };
    setRenderMode('webgl-60fps', 1);
    clipRaf = requestAnimationFrame(step);
  }

  function startSmoothClip(
    actionKey: string | null,
    frames: string[],
    frameMs = 200,
    isPingPong: boolean | 'pageflip' = true,
    forceBase = false,
  ): void {
    if (runTimer !== null) { window.clearInterval(runTimer); runTimer = null; }
    cancelClipSchedule();
    petCanvas.style.transform = '';
    frames.forEach((f) => getCachedImage(f));
    const strip = actionKey ? getStripFor(currentPersona, actionKey, forceBase) : null;
    if (frames.length === 0) return;

    const profileKey = actionKey === 'read' ? 'reading' : actionKey === 'think' ? 'thinking' : (actionKey || 'idle');

    if (paused || collapsed || document.hidden) {
      if (strip && strip.ready && !strip.failed) {
        drawCanvasStripCel(strip, 0, false);
      } else if (!drawCanvasSingleImage(frames[0])) {
        setPetFrame(frames[0], true);
      }
      return;
    }

    if (!strip && frames.length <= 1) {
      startMeshPoseLoop(frames[0], profileKey);
      return;
    }

    const startTs = performance.now();
    let lastDrawTs = 0;
    const tCfg = PERSONA_TEMPERAMENT[currentPersona] || PERSONA_TEMPERAMENT.neon;
    const tierScale = PERSONA_SPEED_SCALE[currentPersona] ?? (tCfg.tier === 'turbo' ? 0.70 : (tCfg.tier === 'titan' ? 1.30 : 1.12));
    // Steady, silky GPU-accelerated anime cel cadence:
    // - 18-frame Veo 3.1 true anime strips: ALL 18 crisp hand-drawn frames (~12-15 FPS broadcast anime!)
    // - 12-frame Live2D strips (commander/*): all 12 crisp frames in ~960–1150ms
    // - 6-keyframe hand-drawn strips (legacy 24f): crisp 6 cels in ~760–1080ms
    // + state-adaptive WebGL feline ear/tail/hair/purr mesh deformation (60 FPS active/touch, 18 FPS idle, 8 FPS sleepy)
    const effScale = (actionKey === 'idle' || actionKey === 'sleepy' || actionKey === 'think')
      ? Math.min(1.25, Math.max(0.88, tierScale))
      : tierScale;
    const strip18Ms = Math.round(
      (actionKey === 'sleepy' ? 2800
        : actionKey === 'idle' ? 2500
          : actionKey === 'think' ? 2350
            : actionKey === 'read' ? 2100
              : actionKey === 'draw' ? 2100
                : actionKey === 'compact' ? 1950
                  : actionKey === 'error' ? 1750
                    : actionKey === 'bg' ? 2000
                      : actionKey === 'greet' ? 1900
                        : actionKey === 'summon' ? 1850
                          : actionKey === 'celebrate' ? 1650
                            : actionKey === 'coding' ? 1650
                              : actionKey === 'sew' ? 1750 : 1950) * effScale
    );
    const strip12Ms = Math.round(
      (actionKey === 'sew' ? 880 : actionKey === 'coding' ? 920 : actionKey === 'bg' ? 1080 : actionKey === 'greet' ? 980 : 1060) * tierScale
    );
    const strip6Ms = Math.round(
      (actionKey === 'coding' ? 760 : actionKey === 'sew' ? 780 : actionKey === 'read' ? 960 : actionKey === 'draw' ? 900 : actionKey === 'compact' ? 900 : actionKey === 'think' ? 1080 : 880) * tierScale
    );
    const stripTwoCelMs = Math.round(
      (isPingPong === 'pageflip' ? 960 : actionKey === 'sew' ? 760 : actionKey === 'bg' ? 860 : 820) * tierScale
    );
    const fallbackCycleMs = Math.max(580, isPingPong === 'pageflip' ? frameMs * 2.4 : frameMs * 2.2);

    const step = (now: number) => {
      if (paused || collapsed || document.hidden) {
        cancelClipSchedule();
        return;
      }
      const minInterval = getAdaptiveFrameIntervalMs(actionKey || profileKey, now);
      if (lastDrawTs > 0 && minInterval > 0 && (now - lastDrawTs) < minInterval) {
        const remaining = minInterval - (now - lastDrawTs);
        scheduleNextClipTick(step, remaining >= 24 ? remaining : 0);
        return;
      }
      lastDrawTs = now;
      const elapsed = now - startTs;
      const timeSec = elapsed / 1000;
      if (strip && strip.ready && !strip.failed) {
        const keys = getCachedCrispKeyframes(strip.cols);
        let celIdx: number;
        if (keys.length >= 15) {
          const phase = (elapsed % strip18Ms) / strip18Ms;
          celIdx = keys[Math.floor(phase * keys.length) % keys.length];
        } else if (keys.length >= 12) {
          const phase = (elapsed % strip12Ms) / strip12Ms;
          celIdx = keys[Math.floor(phase * keys.length) % keys.length];
        } else if (keys.length >= 4) {
          const phase = (elapsed % strip6Ms) / strip6Ms;
          celIdx = keys[Math.floor(phase * keys.length) % keys.length];
        } else {
          const phase = (elapsed % stripTwoCelMs) / stripTwoCelMs;
          celIdx = keys[phase < 0.5 ? 0 : keys.length - 1];
        }
        if (drawMeshFrame(strip.img, celIdx, strip.cols, timeSec, profileKey)) {
          setRenderMode('webgl-60fps', keys.length);
        } else {
          drawCanvasStripCel(strip, keys.indexOf(celIdx) / Math.max(1, keys.length), true);
          setRenderMode('cel-steady', keys.length);
        }
      } else if (actionKey === null && frames.length > 2) {
        const total = frames.length;
        const phase = (elapsed % fallbackCycleMs) / fallbackCycleMs;
        const idx = Math.floor(phase * total) % total;
        const im = getCachedImage(frames[idx]);
        if (im && drawMeshFrame(im, 0, 1, timeSec, profileKey)) {
          setRenderMode('webgl-60fps', total);
        } else if (drawCanvasSingleImage(frames[idx])) {
          setRenderMode('cel-steady', total);
        } else {
          setPetFrame(frames[idx], true);
          setRenderMode('img', 0);
        }
      } else {
        // Hold single crisp pose smoothly via 60fps WebGL mesh while strip loads or when absent (ZERO 2-frame hard-cutting!)
        const holdSrc = frames[0];
        const im = getCachedImage(holdSrc);
        if (im && drawMeshFrame(im, 0, 1, timeSec, profileKey)) {
          setRenderMode('webgl-60fps', 1);
        } else if (drawCanvasSingleImage(holdSrc)) {
          setRenderMode('cel-steady', 1);
        } else {
          setPetFrame(holdSrc, true);
          setRenderMode('img', 0);
        }
      }
      scheduleNextClipTick(step, minInterval);
    };
    clipRaf = requestAnimationFrame(step);
  }

  function startFrameLoop(frames: string[], frameMs = 140, _instant = false, actionKey: string | null = null): void {
    startSmoothClip(actionKey, frames, frameMs, true);
  }

  // Phase-locked 60fps celebratory jump: plays in-frame 18f celebrate strip at ground baseline without double-jump stacking,
  // or animates a single crisp festival celebratory pose along a springy parabola when no 18f celebrate strip exists.
  function startCelebrateJump(cheerFrame: string, jumpFrame: string): void {
    if (gaitRaf !== null) { cancelAnimationFrame(gaitRaf); gaitRaf = null; }
    cancelClipSchedule();
    if (runTimer !== null) { window.clearInterval(runTimer); runTimer = null; }
    const celStrip = getStripFor(currentPersona, 'celebrate');
    getCachedImage(cheerFrame);
    getCachedImage(jumpFrame);
    const tCfg = PERSONA_TEMPERAMENT[currentPersona] || PERSONA_TEMPERAMENT.neon;
    const tierScale = PERSONA_SPEED_SCALE[currentPersona] ?? 1.0;
    const stripCycleMs = Math.round(1650 * tierScale);
    const startTs = performance.now();
    const cycleMs = tCfg.celCycleMs;
    const jumpPeak = tCfg.celHeightPx;
    if (paused || document.hidden || collapsed) {
      setPetFrame(cheerFrame, true);
      return;
    }
    actor.classList.add('raf-motion');
    const step = (now: number) => {
      if (paused || collapsed || document.hidden) {
        gaitRaf = null;
        return;
      }
      const elapsed = now - startTs;
      const hasReady18 = Boolean(
        celStrip && celStrip.ready && !celStrip.failed && getCachedCrispKeyframes(celStrip.cols).length >= 12
      );
      if (hasReady18 && celStrip) {
        const cKeys = getCachedCrispKeyframes(celStrip.cols);
        const sp = (elapsed % stripCycleMs) / stripCycleMs;
        const cIdx = cKeys[Math.floor(sp * cKeys.length) % cKeys.length];
        if (drawMeshFrame(celStrip.img, cIdx, celStrip.cols, elapsed / 1000, 'celebrate')) {
          setRenderMode('webgl-60fps', cKeys.length);
        } else {
          drawCanvasStripCel(celStrip, sp, true);
          setRenderMode('cel-60fps', cKeys.length);
        }
        // 18f celebrate strips already draw full vertical jump arcs inside the sprite frames;
        // keep actor anchored on ground baseline while pulsing shadow in sync with the airborne phase.
        actor.style.transform = 'translate3d(0px, 0px, 0) scale(1, 1)';
        const airArc = sp >= 0.14 && sp < 0.86 ? Math.sin(((sp - 0.14) / 0.72) * Math.PI) : 0;
        const shScale = Math.max(0.64, 1 - airArc * 0.28);
        petShadow.style.transform = `scaleX(${shScale.toFixed(3)})`;
        petShadow.style.opacity = String(Math.max(0.32, 0.90 - airArc * 0.42));
        gaitRaf = requestAnimationFrame(step);
        return;
      }
      const p = (elapsed % cycleMs) / cycleMs;
      let y = 0;
      let sy = 1;
      let sx = 1;
      if (p < 0.15) {
        const t = p / 0.15;
        sy = 1 - 0.045 * Math.sin(t * Math.PI);
        sx = 1 / Math.sqrt(sy);
      } else if (p < 0.27) {
        const t = (p - 0.15) / 0.12;
        y = -4 * t;
        sy = 1 + 0.024 * (1 - t);
        sx = 1 / Math.sqrt(sy);
      } else if (p < 0.73) {
        const t = (p - 0.27) / 0.46;
        y = -4 - jumpPeak * Math.sin(t * Math.PI);
        sy = 1 + 0.018 * Math.sin(t * Math.PI);
        sx = 1 / Math.sqrt(sy);
      } else if (p < 0.85) {
        const t = (p - 0.73) / 0.12;
        y = -4 * (1 - t);
        sy = 1 + 0.018 * t;
        sx = 1 / Math.sqrt(sy);
      } else {
        const t = (p - 0.85) / 0.15;
        sy = 1 - 0.035 * Math.sin(t * Math.PI);
        sx = 1 / Math.sqrt(sy);
      }
      if (celStrip && celStrip.ready && !celStrip.failed) {
        drawCanvasStripCel(celStrip, 0, false);
        setRenderMode('cel-60fps', 1);
      } else {
        // Non-daily outfits without an 18f celebrate strip: animate ONE crisp celebratory pose smoothly at 60fps!
        const poseSrc = jumpFrame || cheerFrame;
        const im = getCachedImage(poseSrc);
        if (im && drawMeshFrame(im, 0, 1, elapsed / 1000, 'celebrate')) {
          setRenderMode('webgl-60fps', 1);
        } else if (drawCanvasSingleImage(poseSrc)) {
          setRenderMode('cel-60fps', 1);
        } else {
          setPetFrame(poseSrc, true);
        }
      }
      actor.style.transform = `translate3d(0px, ${y.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      const shScale = Math.max(0.62, 1 + y * 0.022);
      petShadow.style.transform = `scaleX(${shScale.toFixed(3)})`;
      petShadow.style.opacity = String(Math.max(0.28, 0.90 + y * 0.032));
      gaitRaf = requestAnimationFrame(step);
    };
    gaitRaf = requestAnimationFrame(step);
  }

  // Smooth 60fps chakra-pulse summoning loop for non-daily outfits (ZERO 2-frame hard-cutting!)
  function startSummonPulse(sealSrc: string): void {
    if (gaitRaf !== null) { cancelAnimationFrame(gaitRaf); gaitRaf = null; }
    cancelClipSchedule();
    if (runTimer !== null) { window.clearInterval(runTimer); runTimer = null; }
    if (!sealSrc) return;
    getCachedImage(sealSrc);
    if (paused || document.hidden || collapsed) {
      setPetFrame(sealSrc, true);
      return;
    }
    actor.classList.add('raf-motion');
    const startTs = performance.now();
    const tCfg = PERSONA_TEMPERAMENT[currentPersona] || PERSONA_TEMPERAMENT.neon;
    const cycleMs = Math.max(920, Math.round(tCfg.summonMs * 4.2));
    const step = (now: number) => {
      if (paused || collapsed || document.hidden) {
        gaitRaf = null;
        return;
      }
      const elapsed = now - startTs;
      const timeSec = elapsed / 1000;
      const p = (elapsed % cycleMs) / cycleMs;
      const wave = Math.sin(p * Math.PI * 2);
      const y = -3.8 * wave;
      const sy = 1 + 0.024 * wave;
      const sx = 1 / Math.sqrt(sy);
      const im = getCachedImage(sealSrc);
      if (im && drawMeshFrame(im, 0, 1, timeSec, 'summon')) {
        setRenderMode('webgl-60fps', 1);
      } else if (drawCanvasSingleImage(sealSrc)) {
        setRenderMode('cel-60fps', 1);
      } else {
        setPetFrame(sealSrc, true);
      }
      actor.style.transform = `translate3d(0px, ${y.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      const shScale = Math.max(0.76, 1 + y * 0.02);
      petShadow.style.transform = `scaleX(${shScale.toFixed(3)})`;
      petShadow.style.opacity = String(Math.max(0.45, 0.90 + y * 0.025));
      gaitRaf = requestAnimationFrame(step);
    };
    gaitRaf = requestAnimationFrame(step);
  }

  interface PatrolCfg {
    span: number;
    speed: number;
    cycleSec: number;
    bouncePx: number;
    leanDeg: number;
    singleLap?: boolean;
    onDone?: () => void;
  }

  function spawnSkidDust(x: number, dir: number): void {
    const fxHost = stage.querySelector('.pet-fx');
    if (!fxHost) return;
    for (let i = 0; i < 3; i++) {
      const puff = document.createElement('span');
      puff.className = 'fx-skid-dust';
      const spreadX = x + dir * (12 + i * 5);
      const driftX = spreadX + dir * (14 + i * 6);
      const driftY = -(6 + i * 4);
      puff.style.setProperty('--dx0', `${spreadX.toFixed(1)}px`);
      puff.style.setProperty('--dy0', `${(-i * 1.5).toFixed(1)}px`);
      puff.style.setProperty('--dx1', `${driftX.toFixed(1)}px`);
      puff.style.setProperty('--dy1', `${driftY.toFixed(1)}px`);
      puff.style.animationDelay = `${i * 35}ms`;
      fxHost.appendChild(puff);
      window.setTimeout(() => puff.remove(), 420);
    }
  }

  function startPatrolGait(frames: string[], idleFrame: string, cfg: PatrolCfg): void {
    if (gaitRaf !== null) { cancelAnimationFrame(gaitRaf); gaitRaf = null; }
    if (runTimer !== null) { window.clearInterval(runTimer); runTimer = null; }
    buddyBtn.classList.add('is-following');
    if (!buddyFollowInit) {
      buddyFollowX = gaitX - gaitDir * 76 - 79;
      buddyFollowY = -8;
      buddyFollowInit = true;
    }
    gaitLastTs = performance.now();
    gaitTurnUntil = 0;
    let lapsDone = 0;

    // Human-natural 3-phase turnaround: run -> skid (小滑步刹停) -> pivot (停稳换脚转身) -> opposite push-off!
    // petFlip scaleX is STRICTLY ±1 at ALL times (ZERO paper-card squash flip!).
    type GaitMode = 'run' | 'skid' | 'pivot';
    let mode: GaitMode = 'run';
    const SKID_MS = 250;
    const PIVOT_MS = 135;
    const skidDist = Math.min(11, cfg.span * 0.26);
    let skidStartAt = 0;
    let skidStartX = 0;
    let skidOldDir = gaitDir;
    let pivotStartAt = 0;

    if (paused || document.hidden || collapsed) {
      setPetFrame(frames[0]);
      return;
    }

    const runStrip = getStripFor(currentPersona, 'run');
    const idleStrip = getStripFor(currentPersona, 'idle');
    frames.forEach((f) => getCachedImage(f));
    getCachedImage(idleFrame);
    actor.classList.add('raf-motion');
    const gaitStartTs = performance.now();

    const tick = (now: number) => {
      if (paused || collapsed || document.hidden) {
        gaitRaf = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - gaitLastTs) / 1000));
      const timeSec = (now - gaitStartTs) / 1000;
      gaitLastTs = now;

      let y = 0;
      let sx = 1;
      let sy = 1;
      let lean = 0;

      if (mode === 'skid') {
        const p = Math.min(1, (now - skidStartAt) / SKID_MS);
        const slideFrac = 1 - (1 - p) * (1 - p);
        gaitX = skidStartX + skidOldDir * skidDist * slideFrac;
        if (runStrip && runStrip.ready && !runStrip.failed) {
          if (drawMeshFrame(runStrip.img, 0, runStrip.cols, timeSec, 'run')) {
            setRenderMode('webgl-60fps', getCachedCrispKeyframes(runStrip.cols).length);
          } else {
            drawCanvasStripCel(runStrip, 0, false);
          }
        } else {
          const skidImg = getCachedImage(frames[0]);
          if (skidImg && drawMeshFrame(skidImg, 0, 1, timeSec, 'run')) {
            setRenderMode('webgl-60fps', frames.length);
          } else if (!drawCanvasSingleImage(frames[0])) {
            disableCanvasLayer();
            setPetFrame(frames[0], true);
          }
        }
        lean = 0;
        sy = 1;
        sx = 1;
        y = 0;
        petFlip.dataset.dir = String(skidOldDir);
        petFlip.style.transform = `scaleX(${skidOldDir})`;
        if (p >= 1) {
          gaitX = skidOldDir * cfg.span;
          gaitDir = skidOldDir === 1 ? -1 : 1;
          mode = 'pivot';
          pivotStartAt = now;
          lapsDone += 1;
          if (cfg.singleLap && lapsDone >= 2 && Math.abs(gaitX) <= cfg.span) {
            gaitRaf = null;
            cfg.onDone?.();
            return;
          }
        }
      } else if (mode === 'pivot') {
        const p = Math.min(1, (now - pivotStartAt) / PIVOT_MS);
        if (idleStrip && idleStrip.ready && !idleStrip.failed) {
          if (drawMeshFrame(idleStrip.img, 0, idleStrip.cols, timeSec, 'idle')) {
            setRenderMode('webgl-60fps', getCachedCrispKeyframes(idleStrip.cols).length);
          } else {
            drawCanvasStripCel(idleStrip, 0, false);
          }
        } else {
          const idleImg = getCachedImage(idleFrame);
          if (idleImg && drawMeshFrame(idleImg, 0, 1, timeSec, 'idle')) {
            setRenderMode('webgl-60fps', 1);
          } else if (!drawCanvasSingleImage(idleFrame)) {
            disableCanvasLayer();
            setPetFrame(idleFrame, true);
          }
        }
        if (p < 0.5) {
          const q = p * 2;
          lean = 0;
          y = 0;
          petFlip.dataset.dir = String(skidOldDir);
          petFlip.style.transform = `scaleX(${skidOldDir})`;
        } else {
          const q = (p - 0.5) * 2;
          lean = 0;
          sy = 1;
          sx = 1;
          y = 0;
          petFlip.dataset.dir = String(gaitDir);
          petFlip.style.transform = `scaleX(${gaitDir})`;
        }
        if (p >= 1) {
          mode = 'run';
          gaitPhase = 0;
        }
      } else {
        const goneBehind = gaitDir === 1 ? (gaitX + cfg.span) : (cfg.span - gaitX);
        const accelZone = cfg.span * 0.30;
        const accel = goneBehind < accelZone
          ? (0.30 + 0.70 * Math.sin((Math.max(0, goneBehind) / accelZone) * (Math.PI / 2)))
          : 1.0;
        const speedRatio = accel;
        const v = cfg.speed * speedRatio;
        gaitX += gaitDir * v * dt;

        const nextRemAhead = gaitDir === 1 ? (cfg.span - gaitX) : (gaitX + cfg.span);
        if (nextRemAhead <= skidDist) {
          mode = 'skid';
          skidStartAt = now;
          skidStartX = gaitX;
          skidOldDir = gaitDir;
          spawnSkidDust(gaitX, gaitDir);
        } else {
          gaitPhase += (dt / cfg.cycleSec) * Math.PI * 2 * (0.45 + 0.55 * speedRatio);
          if (gaitPhase >= Math.PI * 2) gaitPhase -= Math.PI * 2;
          const normPhase = gaitPhase / (Math.PI * 2);
          if (runStrip && runStrip.ready && !runStrip.failed) {
            const keys = getCachedCrispKeyframes(runStrip.cols);
            const cIdx = keys[Math.floor(normPhase * keys.length) % keys.length];
            if (drawMeshFrame(runStrip.img, cIdx, runStrip.cols, timeSec, 'run')) {
              setRenderMode('webgl-60fps', keys.length);
            } else {
              drawCanvasStripCel(runStrip, normPhase, true);
              setRenderMode('cel-60fps', keys.length);
            }
            // 18-frame run.webp already bakes in vertical stride motion — keep baseline locked
            y = 0;
            sy = 1;
            sx = 1;
          } else {
            const idx = Math.floor(normPhase * frames.length) % frames.length;
            const im = getCachedImage(frames[idx]);
            if (im && drawMeshFrame(im, 0, 1, timeSec, 'run')) {
              setRenderMode('webgl-60fps', frames.length);
            } else if (drawCanvasSingleImage(frames[idx])) {
              setRenderMode('cel-60fps', frames.length);
            } else {
              setPetFrame(frames[idx]);
            }
            // Smooth 60 FPS running stride arc for 4-frame festival fallback
            const strideArc = Math.abs(Math.sin(gaitPhase));
            y = -2.0 * strideArc;
            sy = 1 + 0.014 * (strideArc - 0.4);
            sx = 1 / Math.sqrt(sy);
          }
        }
        lean = 0;
        petFlip.dataset.dir = String(gaitDir);
        petFlip.style.transform = `scaleX(${gaitDir})`;
      }

      actor.style.transform = `translate3d(${gaitX.toFixed(1)}px, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;

      petShadow.style.transform = `translate3d(${gaitX.toFixed(1)}px, 0, 0)`;
      petShadow.style.opacity = '0.92';

      const targetBx = gaitX - gaitDir * 76 - 79;
      const targetBy = -10;
      const k = 1 - Math.exp(-dt * 5.6);
      buddyFollowX += (targetBx - buddyFollowX) * k;
      buddyFollowY += (targetBy - buddyFollowY) * k;
      buddyBtn.style.transform = `translate3d(${buddyFollowX.toFixed(1)}px, ${buddyFollowY.toFixed(1)}px, 0)`;

      patrolHitTick += 1;
      if (patrolHitTick % 12 === 0) opts?.onLayoutChange?.();

      gaitRaf = requestAnimationFrame(tick);
    };
    gaitRaf = requestAnimationFrame(tick);
  }

  function scheduleIdleChoreo(pack: Record<string, string>): void {
    stopIdleTimers();
    if (paused || collapsed || document.hidden) return;
    const openFrame = pack.idle_open || pack.greet || pack.wink || SPRITES.wink;
    const winkFrame = getCompatibleBlinkSprite(currentPersona) || pack.idle_blink || pack.wink || openFrame;

    // Crisp anime eye-blink every 3.4 - 5.2s (zero semi-transparent ghost blink frames!)
    const queueBlink = () => {
      const wait = 3400 + Math.random() * 1800;
      idleBlinkTimer = window.setTimeout(() => {
        if (lastMood !== 'idle' || stage.dataset.beat !== 'idle-wink' || paused || collapsed) return;
        setPetFrame(winkFrame, true);
        idleRestoreTimer = window.setTimeout(() => {
          idleRestoreTimer = null;
          if (lastMood !== 'idle' || stage.dataset.beat !== 'idle-wink' || paused || collapsed) return;
          setPetFrame(openFrame, true);
          queueBlink();
        }, 125);
      }, wait);
    };
    queueBlink();
    // Stay accurately idle (calm breathing + natural blinking) — never mimic reading/running/cheering when Antigravity is idle!
  }

  function getStateSpec(mood: PetMood, personaId: PersonaId = currentPersona): BeatSpec & { forceBase?: boolean } {
    const base = PERSONA_SPRITES[personaId] || PERSONA_SPRITES.neon;
    const fPack = getFestivalOnlyPack(personaId);
    const pack = getActiveSprites(personaId);
    const t = PERSONA_TEMPERAMENT[personaId] || PERSONA_TEMPERAMENT.neon;
    const openIdle = pack.idle_open || pack.greet || pack.wink || SPRITES.wink;
    const runFrames = [pack.run1, pack.run2, pack.run3, pack.run4].filter(Boolean) as string[];
    const framesRun = runFrames.length > 0 ? runFrames : [openIdle];
    const hasFestCode2 = Boolean(fPack?.coding1 && fPack?.coding2);
    const hasFestLaptop = Boolean(fPack?.laptop);
    const codeFrames = hasFestCode2
      ? [fPack!.coding1!, fPack!.coding2!]
      : hasFestLaptop
        ? [fPack!.laptop!]
        : ([base.coding1 || base.laptop, base.coding2].filter(Boolean) as string[]);
    const celFrames = [pack.jump, pack.cheer || pack.greet].filter(Boolean) as string[];
    switch (mood) {
      case 'thinking': {
        if (personaId === 'neon') {
          const pose = (currentFestival !== 'normal' && fPack?.think)
            ? fPack.think
            : (base.think1 || base.think || openIdle);
          return { beat: 'thinking', frames: [pose], frameMs: t.thinkFrameMs, forceBase: false };
        }
        if (currentFestival !== 'normal') {
          if (fPack?.think1 && fPack?.think2) {
            return { beat: 'thinking', frames: [fPack.think1, fPack.think2], frameMs: t.thinkFrameMs, forceBase: false };
          }
          if (fPack?.think) {
            return { beat: 'thinking', frames: [fPack.think], frameMs: t.thinkFrameMs, forceBase: false };
          }
        }
        const tFrames = [base.think1 || base.think, base.think2].filter(Boolean) as string[];
        return { beat: 'thinking', frames: tFrames.length > 0 ? tFrames : [openIdle], frameMs: t.thinkFrameMs, forceBase: false };
      }
      case 'coding':
        return { beat: 'coding', frames: codeFrames.length > 0 ? codeFrames : [openIdle], frameMs: t.codeMs, forceBase: !hasFestCode2 && !hasFestLaptop && currentFestival !== 'normal' };
      case 'reading': {
        const hasFestRead2 = Boolean(fPack?.read1 && fPack?.read2);
        const hasFestRead1 = Boolean(fPack?.read);
        const rFrames = hasFestRead2
          ? [fPack!.read1!, fPack!.read2!]
          : hasFestRead1
            ? [fPack!.read!]
            : ([base.read1 || base.read, base.read2].filter(Boolean) as string[]);
        return { beat: 'reading', frames: rFrames.length > 0 ? rFrames : [openIdle], frameMs: t.readFrameMs, forceBase: !hasFestRead2 && !hasFestRead1 && currentFestival !== 'normal' };
      }
      case 'compacting': {
        const cFrames = [pack.compact1, pack.compact2].filter(Boolean) as string[];
        return { beat: 'compacting', frames: cFrames.length > 0 ? cFrames : [pack.read || base.read1 || openIdle], frameMs: t.compactMs, forceBase: currentFestival !== 'normal' && !(fPack?.compact1 && fPack?.compact2) };
      }
      case 'summoning': {
        const sFrames = [pack.summon1, pack.summon2].filter(Boolean) as string[];
        return { beat: 'summoning', frames: sFrames.length > 0 ? sFrames : [openIdle], frameMs: t.summonMs, forceBase: false };
      }
      case 'drawing': {
        if (currentFestival !== 'normal' && fPack) {
          if (fPack.draw1 && fPack.draw2) {
            return { beat: 'drawing', frames: [fPack.draw1, fPack.draw2], frameMs: t.drawMs, forceBase: false };
          }
          if (fPack.draw1) {
            return { beat: 'drawing', frames: [fPack.draw1], frameMs: t.drawMs, forceBase: false };
          }
          return { beat: 'drawing', frames: [fPack.greet || openIdle], frameMs: t.drawMs, forceBase: false };
        }
        const dFrames = [base.draw1 || base.read1 || openIdle, base.draw2 || base.greet || openIdle].filter(Boolean) as string[];
        return { beat: 'drawing', frames: dFrames.length > 0 ? dFrames : [openIdle], frameMs: t.drawMs, forceBase: false };
      }
      case 'bg_tasks': {
        if (currentFestival !== 'normal' && fPack) {
          if (fPack.bg1 && fPack.bg2) {
            return { beat: 'bg_tasks', frames: [fPack.bg1, fPack.bg2], frameMs: t.bgMs, forceBase: false };
          }
          if (fPack.bg1) {
            return { beat: 'bg_tasks', frames: [fPack.bg1], frameMs: t.bgMs, forceBase: false };
          }
          return { beat: 'bg_tasks', frames: [fPack.greet || openIdle], frameMs: t.bgMs, forceBase: false };
        }
        const bFrames = [base.bg1 || base.greet || base.wink, base.bg2 || base.read1 || base.think1].filter(Boolean) as string[];
        return { beat: 'bg_tasks', frames: bFrames.length > 0 ? bFrames : [openIdle], frameMs: t.bgMs, forceBase: false };
      }
      case 'handoff_commander':
        return { beat: 'handoff_commander', frames: [openIdle] };
      case 'handoff_executor':
        return { beat: 'handoff_executor', frames: [openIdle] };
      case 'running': {
        const hasFestSew = Boolean(fPack?.sew1 && fPack?.sew2);
        const sewFrames = hasFestSew
          ? [fPack!.sew1!, fPack!.sew2!]
          : (currentFestival !== 'normal' && fPack)
            ? [fPack.laptop || fPack.greet || openIdle]
            : ([base.sew1, base.sew2].filter(Boolean) as string[]);
        return { beat: 'running', frames: sewFrames.length > 0 ? sewFrames : [openIdle], frameMs: t.sewFrameMs, forceBase: !hasFestSew && currentFestival === 'normal' };
      }
      case 'exploring':
        return { beat: 'pace', frames: framesRun, frameMs: 145, flipCycle: true, patrolMs: 4200 };
      case 'working': {
        const hasFestSew = Boolean(fPack?.sew1 && fPack?.sew2);
        const wFrames = hasFestSew
          ? [fPack!.sew1!, fPack!.sew2!]
          : (currentFestival !== 'normal' && fPack)
            ? [fPack.laptop || fPack.greet || openIdle]
            : ([base.sew1, base.sew2].filter(Boolean) as string[]);
        return { beat: 'working', frames: wFrames.length > 0 ? wFrames : [openIdle], frameMs: Math.round(t.sewFrameMs * 1.15), forceBase: !hasFestSew && currentFestival === 'normal' };
      }
      case 'greet':
        return { beat: 'greet', frames: [pack.cheer || pack.greet || openIdle], frameMs: 520 };
      case 'happy':
        return { beat: 'happy', frames: [pack.cheer || pack.greet || openIdle], frameMs: 360 };
      case 'celebrate':
        return { beat: 'celebrate', frames: celFrames.length > 0 ? celFrames : [openIdle], frameMs: 340 };
      case 'goal': {
        const gPose = (currentFestival !== 'normal' && fPack)
          ? (fPack.goal || fPack.greet || openIdle)
          : (pack.goal || pack.greet || openIdle);
        return { beat: 'goal', frames: [gPose], frameMs: 360, forceBase: false };
      }
      case 'error':
      case 'surprised':
        return { beat: 'error', frames: [pack.error || pack.think || openIdle] };
      case 'quota_warn':
        return { beat: 'quota_warn', frames: [pack.error || pack.think || openIdle] };
      case 'sleepy':
        return { beat: 'sleepy', frames: [pack.sleep || openIdle] };
      default:
        return { beat: 'idle-wink', frames: [openIdle] };
    }
  }

  const bubbleDeckMap = new Map<string, number[]>();
  const bubbleLastIdxMap = new Map<string, number>();
  let activeBubbleSlotKey = '';
  let activeBubbleIdx = 0;
  let bubbleRotateTimer: number | null = null;

  function nextBubbleIndex(deckKey: string, poolSize: number): number {
    if (poolSize <= 1) return 0;
    let deck = bubbleDeckMap.get(deckKey);
    if (!deck || deck.length === 0) {
      deck = Array.from({ length: poolSize }, (_, i) => i);
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      const prevIdx = bubbleLastIdxMap.get(deckKey);
      if (prevIdx !== undefined && deck[deck.length - 1] === prevIdx) {
        [deck[0], deck[deck.length - 1]] = [deck[deck.length - 1], deck[0]];
      }
      bubbleDeckMap.set(deckKey, deck);
    }
    const idx = deck.pop()!;
    bubbleLastIdxMap.set(deckKey, idx);
    return idx;
  }

  function clearBubbleRotateTimer(): void {
    if (bubbleRotateTimer !== null) {
      window.clearTimeout(bubbleRotateTimer);
      bubbleRotateTimer = null;
    }
  }

  function animateBubbleSwap(): void {
    bubbleEl.classList.remove('bubble-swap');
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add('bubble-swap');
  }

  function hasLiveQuotaAlert(mood: PetMood, snap: TelemetrySnapshot | null, previewMode: boolean): boolean {
    if (previewMode || mood !== 'quota_warn' || !snap?.alerts) return false;
    return Boolean((snap.alerts.quotaLow && snap.alerts.quotaMessage) || (snap.alerts.contextHigh && snap.alerts.contextMessage));
  }

  function localizedBubbleForMood(
    mood: PetMood,
    fallbackText: string,
    toolName = '',
    personaId: PersonaId = currentPersona,
    forceNew = false,
    convId = '',
  ): string {
    const festKey: FestivalId = mood === 'greet' ? currentFestival : 'normal';
    const effConv = convId || lastLiveConvId || '';
    const slotKey = `${effConv}|${personaId}|${mood}|${festKey}|${toolName}`;
    const pool = getMoodBubblePool(currentLang, personaId, mood, festKey, toolName);
    if (pool.length === 0) return fallbackText || '';
    if (forceNew || slotKey !== activeBubbleSlotKey) {
      activeBubbleSlotKey = slotKey;
      activeBubbleIdx = nextBubbleIndex(slotKey, pool.length);
    }
    return pool[activeBubbleIdx % pool.length];
  }

  function cycleBubble(animate = true): void {
    const mood = (lastMood || (stage.dataset.mood as PetMood) || 'idle') as PetMood;
    if (!mood || !(lastPreviewMode || ACTIVE_BUBBLE_MOODS.has(mood))) return;
    if (hasLiveQuotaAlert(mood, lastSnap, lastPreviewMode)) return;
    const nextText = localizedBubbleForMood(mood, '', lastSnap?.toolName || '', currentPersona, true);
    if (!nextText) return;
    lastCustomBaseBubble = nextText;
    applyBubble(mood);
    if (animate && showBubble && !(interactBubbleText && Date.now() < interactBubbleUntil)) {
      animateBubbleSwap();
    }
    scheduleBubbleRotate();
  }

  function scheduleBubbleRotate(): void {
    clearBubbleRotateTimer();
    if (paused || collapsed || !showBubble || !lastMood) return;
    if (!(lastPreviewMode || ACTIVE_BUBBLE_MOODS.has(lastMood))) return;
    if (hasLiveQuotaAlert(lastMood, lastSnap, lastPreviewMode)) return;
    const festKey: FestivalId = lastMood === 'greet' ? currentFestival : 'normal';
    const pool = getMoodBubblePool(currentLang, currentPersona, lastMood, festKey, lastSnap?.toolName || '');
    if (pool.length <= 1) return;
    bubbleRotateTimer = window.setTimeout(() => {
      bubbleRotateTimer = null;
      if (paused || collapsed || !showBubble || document.hidden) return;
      if (interactBubbleText && Date.now() < interactBubbleUntil) {
        const waitMs = Math.max(250, interactBubbleUntil - Date.now() + 250);
        bubbleRotateTimer = window.setTimeout(() => {
          bubbleRotateTimer = null;
          cycleBubble(true);
        }, waitMs);
        return;
      }
      cycleBubble(true);
    }, BUBBLE_ROTATE_MS);
  }

  function formatBubbleForPersona(text: string, mood: PetMood): string {
    const hasCjk = /[\u4e00-\u9fff]/.test(text);
    if (currentLang === 'en' && hasCjk) {
      return localizedBubbleForMood(mood, '', lastSnap?.toolName || '');
    }
    if (mood === 'thinking') {
      return text || localizedBubbleForMood('thinking', '', '', currentPersona);
    }
    if (!isClaudePersona(currentPersona)) return text;
    if (!text || text.includes('喵') || /\bnya\b/i.test(text)) {
      return localizedBubbleForMood(mood, '', '', currentPersona);
    }
    return text.replace(/喵[~？!！…\s]*/g, '').replace(/\bnya~?\b/gi, '').replace(/✦/g, '✳').trim();
  }

  let lastBubbleHeight = 0;
  let lastBubbleRenderSig = '';
  function syncBubbleHeight(forceNotify = false): void {
    const h = stage.classList.contains('has-bubble') ? Math.ceil(bubbleEl.offsetHeight) : 0;
    const changed = h !== lastBubbleHeight;
    lastBubbleHeight = h;
    stage.style.setProperty('--bubble-h', `${h > 0 ? h : 24}px`);
    if ((changed || forceNotify) && cardOpen) notifyLayoutChange();
  }

  function applyBubble(mood: PetMood): void {
    const now = Date.now();
    let isVis = false;
    let text = '';
    let isWarn = false;
    let isGold = false;

    if (interactBubbleText && now < interactBubbleUntil) {
      if (showBubble) {
        isVis = true;
        text = interactBubbleText;
        isGold = true;
      }
    } else if (showBubble) {
      const raw = lastCustomBaseBubble;
      text = raw ? formatBubbleForPersona(raw, mood) : '';
      isVis = Boolean(text && (lastPreviewMode || ACTIVE_BUBBLE_MOODS.has(mood)));
      if (isVis) {
        isWarn = mood === 'error' || mood === 'quota_warn';
        isGold = mood === 'celebrate' || mood === 'happy' || mood === 'running' || mood === 'goal';
      }
    }

    const sig = isVis ? `1|${isWarn ? 1 : 0}|${isGold ? 1 : 0}|${text}` : '0';
    if (sig === lastBubbleRenderSig) return;
    lastBubbleRenderSig = sig;

    const prev = stage.classList.contains('has-bubble');
    if (isVis) {
      bubbleEl.textContent = text;
      bubbleEl.classList.add('visible');
      bubbleEl.classList.toggle('warn', isWarn);
      bubbleEl.classList.toggle('gold', isGold);
    } else {
      bubbleEl.classList.remove('visible');
    }
    stage.classList.toggle('has-bubble', isVis);
    syncBubbleHeight(prev !== isVis);
  }

  function triggerPoseBlend(): void {
    petImg.classList.remove('pose-blend');
    void petImg.offsetWidth;
    petImg.classList.add('pose-blend');
  }

  const CANVAS_DRIVEN_MOODS = new Set<PetMood>([
    'idle', 'sleepy', 'error', 'surprised', 'quota_warn',
    'running', 'working', 'exploring', 'celebrate', 'goal', 'coding', 'reading',
    'thinking', 'drawing', 'compacting', 'summoning', 'greet', 'happy', 'bg_tasks',
    'handoff_commander', 'handoff_executor',
  ]);

  function applyStatePose(mood: PetMood, snap: TelemetrySnapshot): void {
    const pack = getActiveSprites(currentPersona);
    const openIdle = pack.idle_open || pack.greet || pack.wink || SPRITES.wink;
    const spec = getStateSpec(mood, currentPersona);
    stopRunLoop(CANVAS_DRIVEN_MOODS.has(mood));
    stage.dataset.beat = spec.beat;
    applyBubble(mood);
    if (!CANVAS_DRIVEN_MOODS.has(mood)) triggerPoseBlend();

    // Gemini 4-point star by default whenever no task is running (idle/sleepy/quota_warn);
    // morphs into expressive animated familiar during active tasks!
    const tCfg = PERSONA_TEMPERAMENT[currentPersona] || PERSONA_TEMPERAMENT.neon;
    if (mood === 'running' || mood === 'exploring' || mood === 'working') {
      setFamiliarShape(true, 'happy', true);
    } else if (mood === 'coding' || mood === 'bg_tasks') {
      setFamiliarShape(true, 'happy', mood === 'coding');
    } else if (mood === 'celebrate' || mood === 'happy' || mood === 'greet' || mood === 'goal') {
      setFamiliarShape(true, 'happy', true);
    } else if (mood === 'handoff_commander' || mood === 'handoff_executor') {
      setFamiliarShape(false, 'happy', true);
    } else if (mood === 'thinking') {
      setFamiliarShape(false, currentPersona === 'hydrogen' ? 'warn' : 'normal', false);
    } else if (mood === 'sleepy') {
      setFamiliarShape(false, 'sleep', false);
    } else if (mood === 'error' || mood === 'surprised' || mood === 'quota_warn') {
      setFamiliarShape(false, 'warn', false);
    } else {
      setFamiliarShape(false, 'normal', false);
    }

    if (MOOD_ORBIT_SUPPORTED.has(mood)) {
      startMoodCompanionLoop(mood);
    }

    if (mood === 'summoning') {
      const ghostSrc = pack.summon2 || pack.summon1 || pack.wink || SPRITES.wink;
      fxGhostL.src = ghostSrc;
      fxGhostR.src = ghostSrc;
    }

    if (mood === 'handoff_commander' || mood === 'handoff_executor') {
      const dir: 'to-commander' | 'to-executor' = mood === 'handoff_commander' ? 'to-commander' : 'to-executor';
      if (lastPreviewMode) {
        startHandoffPreviewLoop(dir);
      } else {
        const fromSrc = pendingLiveHandoff?.fromSrc || lastLiveRenderedSrc || openIdle;
        const fromPid = pendingLiveHandoff?.fromPersona || lastLivePersona || currentPersona;
        const fromNonDaily = (pendingLiveHandoff?.fromFestival ?? currentFestival) !== 'normal';
        const toNonDaily = currentFestival !== 'normal';
        const isModelPending = Boolean(pendingLiveHandoff?.modelPending ?? snap.orchestrator?.modelPending)
          && fromPid === currentPersona;
        pendingLiveHandoff = null;
        startHandoffMorph(fromSrc, openIdle, dir, undefined, fromPid, currentPersona, fromNonDaily, toNonDaily, isModelPending);
      }
      return;
    }

    const customList = assetBase ? snap.petManifest?.frames?.[mood] : undefined;
    if (customList && customList.length > 0 && snap.petManifest?.mode === 'custom') {
      const urls = customList.map((f) => `${assetBase}${f}`);
      startFrameLoop(urls, spec.frameMs || 140);
      return;
    }

    const fb = Boolean(spec.forceBase);
    if (mood === 'running' || mood === 'working') {
      startSmoothClip('sew', spec.frames, spec.frameMs || tCfg.sewFrameMs, true, fb);
      return;
    }
    if (mood === 'exploring') {
      startPatrolGait(spec.frames, openIdle, { span: 26, speed: tCfg.exploreSpeed, cycleSec: tCfg.exploreCycleSec, bouncePx: 0, leanDeg: 0 });
      return;
    }
    if (mood === 'celebrate') {
      const cheerF = pack.cheer || pack.greet || openIdle;
      const jumpF = pack.jump || cheerF;
      startCelebrateJump(cheerF, jumpF);
      return;
    }
    if (mood === 'coding') {
      stage.style.setProperty('--code-beat', `${tCfg.codeBeatSec}s`);
      startSmoothClip('coding', spec.frames, spec.frameMs || tCfg.codeMs, true, fb);
      return;
    }
    if (mood === 'reading') {
      startSmoothClip('read', spec.frames, spec.frameMs || tCfg.readFrameMs, 'pageflip', fb);
      return;
    }
    if (mood === 'thinking') {
      startSmoothClip('think', spec.frames, spec.frameMs || tCfg.thinkFrameMs, true, fb);
      return;
    }
    if (mood === 'drawing') {
      startSmoothClip('draw', spec.frames, spec.frameMs || tCfg.drawMs, true, fb);
      return;
    }
    if (mood === 'compacting') {
      startSmoothClip('compact', spec.frames, spec.frameMs || tCfg.compactMs, true, fb);
      return;
    }
    if (mood === 'summoning') {
      if (currentFestival === 'normal' || hasFestivalStrip(currentFestival, 'summon')) {
        startSmoothClip('summon', spec.frames, spec.frameMs || tCfg.summonMs, true, fb);
      } else {
        startSummonPulse(pack.summon1 || pack.summon2 || openIdle);
      }
      return;
    }
    if (mood === 'greet' || mood === 'happy') {
      if (currentFestival === 'normal') {
        startSmoothClip('greet', spec.frames, spec.frameMs || 420, true, fb);
      } else {
        startMeshPoseLoop(spec.frames[0] || openIdle, 'greet');
      }
      return;
    }
    if (mood === 'bg_tasks') {
      startSmoothClip('bg', spec.frames, spec.frameMs || tCfg.bgMs, true, fb);
      return;
    }
    if (mood === 'goal') {
      startSmoothClip('goal', spec.frames, spec.frameMs || 360, true, false);
      return;
    }
    if (mood === 'idle') {
      const blinkSrc = getCompatibleBlinkSprite(currentPersona);
      if (currentFestival === 'normal' || hasFestivalStrip(currentFestival, 'idle')) {
        startSmoothClip('idle', [openIdle], 180, true, false);
      } else if (meshRenderer.supported) {
        startMeshPoseLoop(openIdle, 'idle', blinkSrc);
      } else {
        setPetFrame(openIdle);
        if (blinkSrc) scheduleIdleChoreo(pack);
      }
      scheduleBuddyIdleTrick(true);
      return;
    }
    if (mood === 'sleepy') {
      if (currentFestival === 'normal' || hasFestivalStrip(currentFestival, 'sleepy')) {
        startSmoothClip('sleepy', [pack.sleep || openIdle], 240, true, false);
      } else {
        startMeshPoseLoop(pack.sleep || openIdle, 'sleepy');
      }
      return;
    }
    if (mood === 'error' || mood === 'surprised' || mood === 'quota_warn') {
      if (currentFestival === 'normal') {
        startSmoothClip('error', [pack.error || pack.think || openIdle], 180, true, false);
      } else {
        startMeshPoseLoop(pack.error || pack.think || openIdle, mood === 'quota_warn' ? 'quota_warn' : 'error');
      }
      return;
    }
    if (spec.frames.length > 1) {
      startFrameLoop(spec.frames, spec.frameMs || 140);
    } else {
      startMeshPoseLoop(spec.frames[0] || openIdle, mood);
    }
  }

  petImg.addEventListener('error', () => {
    const mood = (stage.dataset.mood as PetMood) || 'idle';
    const fallback = getStateSpec(mood).frames[0];
    if (petImg.src !== fallback) petImg.src = fallback;
  });

  function stopCountdownTimer(): void {
    if (countdownTimer !== null) {
      window.clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function closeBuddyWheel(): void {
    if (!wheelOpen) return;
    wheelOpen = false;
    stage.classList.remove('wheel-open');
    opts?.onLayoutChange?.();
    window.setTimeout(() => opts?.onLayoutChange?.(), 260);
  }

  function setBuddyWheelOpen(open: boolean): void {
    if (open) {
      if (cardOpen) setCardOpen(false);
      wheelOpen = true;
      stage.classList.add('wheel-open');
      syncWheelStates();
      playBuddyFx(false);
      opts?.onLayoutChange?.();
      window.setTimeout(() => opts?.onLayoutChange?.(), 260);
    } else {
      closeBuddyWheel();
    }
  }

  function syncWheelStates(): void {
    const bBtn = buddyWheel.querySelector<HTMLButtonElement>('[data-bact="bubble"]');
    const tBtn = buddyWheel.querySelector<HTMLButtonElement>('[data-bact="top"]');
    if (bBtn) bBtn.classList.toggle('active', showBubble);
    if (tBtn) tBtn.classList.toggle('active', alwaysOnTop);
    hcBubbleBtn.classList.toggle('active', showBubble);
    hcBubbleBtn.setAttribute('aria-pressed', String(showBubble));
    hcBubbleBtn.textContent = '💬';
    hcBubbleBtn.style.opacity = showBubble ? '1' : '0.52';
    hcTopPinBtn.classList.toggle('active', alwaysOnTop);
    hcTopPinBtn.setAttribute('aria-pressed', String(alwaysOnTop));
    hcTopPinBtn.textContent = '📌';
    hcTopPinBtn.style.opacity = alwaysOnTop ? '1' : '0.68';
  }

  let lastAffSig = '';
  function renderAffectionUi(): void {
    const themeMode = stage.dataset.theme || '';
    const sig = `${localAffection}|${currentLang}|${themeMode}`;
    if (sig === lastAffSig) return;
    lastAffSig = sig;
    const info = getBondInfo(localAffection, currentLang);
    hcAffLv.textContent = `${info.icon} Lv.${info.level} · ${info.title}`;
    hcAffLv.style.color = themeMode === 'light' ? '' : info.accent;
    hcAffFill.style.width = `${info.progressPct}%`;
    hcAffStats.textContent = info.isMax ? 'MAX' : `${info.affection}`;
    hcAffection.title = bondTooltip(info, currentLang);
    hcAffection.classList.toggle('tier-4', info.level === 4);
    hcAffection.classList.toggle('tier-5', info.level >= 5);
  }

  function setCardOpen(open: boolean): void {
    if (open && wheelOpen) closeBuddyWheel();
    cardOpen = open;
    stage.classList.toggle('show-card', cardOpen);
    if (cardOpen && !paused) {
      renderAffectionUi();
      updateCountdowns();
      stopCountdownTimer();
      countdownTimer = window.setInterval(updateCountdowns, 1000);
    } else {
      stopCountdownTimer();
    }
    opts?.onCardToggle?.(cardOpen);
    window.setTimeout(() => opts?.onLayoutChange?.(), 310);
  }

  hoverCard.addEventListener('transitionend', (e) => { if (e.target === hoverCard) opts?.onLayoutChange?.(); });
  buddyWheel.addEventListener('transitionend', (e) => { if (e.target === buddyWheel) opts?.onLayoutChange?.(); });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (cardOpen) setCardOpen(false);
      if (wheelOpen) closeBuddyWheel();
    }
  });

  function toggleCard(): void {
    setCardOpen(!cardOpen);
  }

  hcClose.addEventListener('click', (e) => {
    e.stopPropagation();
    setCardOpen(false);
  });

  // Starlight Familiar interactions + redesigned command hub:
  // 1-click = toggle detail card | 2-click = toggle overhead bubble | right-click / long-press = radial wheel
  let starClickTimer: number | null = null;
  let starLongTimer: number | null = null;
  let starLongFired = false;
  let starDownPt = { x: 0, y: 0 };
  let toastTimer: number | null = null;

  function showBuddyToast(text: string, ms = 1400): void {
    buddyToast.textContent = text;
    buddyBtn.classList.add('show-toast');
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      buddyBtn.classList.remove('show-toast');
    }, ms);
  }

  function playBuddyFx(shy = false): void {
    clearBuddyTrick();
    buddyBtn.classList.remove('spinning', 'burst', 'shy');
    void buddyBtn.offsetWidth;
    buddyBtn.classList.add('spinning', 'burst');
    if (shy) buddyBtn.classList.add('shy');
    window.setTimeout(() => buddyBtn.classList.remove('spinning', 'burst', 'shy'), 750);
  }

  function notifyPetStarClicked(shy = false): void {
    if (paused || collapsed || lastMood === 'exploring') return;
    if (isClaudePersona(currentPersona)) {
      triggerMeshTouch(5, 0.78, 0.36, 650);
    } else {
      triggerMeshTouch(shy ? 1 : 2, 0.78, 0.35, shy ? 720 : 540);
    }
    playStarDuet('react-star-click', { combo: shy });
  }

  function setShowBubble(val: boolean, cfg?: { fromHost?: boolean; silent?: boolean }): void {
    showBubble = Boolean(val);
    buddyBtn.classList.toggle('bubble-muted', !showBubble);
    buddyBtn.setAttribute('aria-pressed', String(showBubble));
    syncWheelStates();
    if (!cfg?.fromHost) {
      localBubbleOverrideUntil = Date.now() + 1400;
    }
    applyBubble((lastMood || (stage.dataset.mood as PetMood) || 'idle') as PetMood);
    if (showBubble) {
      scheduleBubbleRotate();
    } else {
      clearBubbleRotateTimer();
    }
    if (!cfg?.silent) {
      playBuddyFx(false);
      showBuddyToast(showBubble ? UI_STRINGS[currentLang].toastBubbleOn : UI_STRINGS[currentLang].toastBubbleOff, 1400);
    }
  }

  function setDragging(dragging: boolean): void {
    const next = Boolean(dragging);
    if (next || isDraggingState) {
      suppressClickUntil = Date.now() + 320;
    }
    isDraggingState = next;
    stage.classList.toggle('is-dragging', isDraggingState);
    if (isDraggingState) {
      clearBuddyTrick();
      actorPressDown = false;
      actorPressTravel = 0;
    }
  }

  function applyLangUi(): void {
    const ui = UI_STRINGS[currentLang];
    const pMap = PERSONA_I18N[currentLang];
    const fMap = FESTIVAL_I18N[currentLang];

    lastPersonaUiSig = '';
    lastBubbleRenderSig = '';
    lastAffSig = '';
    lastCacheUiSig = '';
    lastCtxUiSig = '';
    lastGroupsSig = '';
    lastCloneSig = '';

    hcLangBtn.textContent = ui.langBtnLabel;
    hcLangBtn.title = ui.langBtnTitle;
    hcRefreshBtn.title = ui.refreshTitle;
    hcRefreshBtn.setAttribute('aria-label', ui.refreshTitle);
    hcBubbleBtn.title = ui.bubbleBtnTitle;
    hcTopPinBtn.title = ui.pinTopBtnTitle;
    hcClose.setAttribute('aria-label', ui.closeLabel);
    hcClose.title = ui.closeTitle;
    hcCtxLabel.textContent = ui.contextLabel;
    hcCacheLabel.textContent = ui.cacheLabel;
    hcSwAuto.textContent = ui.autoBtn;
    hcSwAuto.title = ui.autoModelTitle;
    hcSwDots.forEach((btn) => {
      const pid = btn.dataset.pid as PersonaId;
      if (pid && pMap[pid]) {
        btn.title = `${ui.previewPrefix}${pMap[pid].name} (${pMap[pid].role})`;
      }
    });
    hcWbLbl.textContent = ui.wardrobeLabel;
    hcWbBtns.forEach((btn) => {
      const om = (btn.dataset.om || 'auto') as OutfitMode;
      if (om === 'auto') {
        btn.textContent = ui.autoBtn;
        btn.title = ui.wardrobeAutoTitle;
      } else if (fMap[om]) {
        btn.title = fMap[om].name;
      }
    });
    hcPoolHead.textContent = ui.quotaPoolsTitle;
    hcClonePreviewBtn.title = ui.clonePreviewTitle;
    hcClonePreviewBtn.textContent = previewClones
      ? (currentLang === 'zh' ? '关分身' : 'Stop')
      : ui.clonePreviewBtn;
    hcBgPreviewBtn.title = ui.bgPreviewTitle;
    hcBgPreviewBtn.textContent = previewBgTasks
      ? (currentLang === 'zh' ? '关后台' : 'Stop')
      : ui.bgPreviewBtn;
    perch.removeAttribute('title');
    perchWkLbl.textContent = ui.wkShort;
    perchCacheLbl.textContent = ui.cacheShort;
    perchAotBadge.title = ui.perchAotTitle;
    anchor.removeAttribute('title');
    actor.removeAttribute('title');
    petImg.alt = ui.appName;
    orb.removeAttribute('title');
    buddyBtn.title = ui.buddyTitle;
    buddyBtn.setAttribute('aria-label', ui.buddyAria);
    buddyWheel.setAttribute('aria-label', ui.wheelAria);
    const wB = buddyWheel.querySelector<HTMLButtonElement>('[data-bact="bubble"]');
    const wT = buddyWheel.querySelector<HTMLButtonElement>('[data-bact="top"]');
    const wP = buddyWheel.querySelector<HTMLButtonElement>('[data-bact="pet"]');
    const wC = buddyWheel.querySelector<HTMLButtonElement>('[data-bact="collapse"]');
    if (wB) wB.title = ui.wheelBubbleTitle;
    if (wT) wT.title = ui.wheelTopTitle;
    if (wP) wP.title = ui.wheelPetTitle;
    if (wC) wC.title = ui.wheelCollapseTitle;

    syncWheelStates();
    applyPersonaUi(currentPersona);
    renderAffectionUi();
    updateClonePillsAndSlots(activeCloneDom.size);
    updateCountdowns();
    if (lastSnap) {
      renderGroupsFromSnap(lastSnap);
    } else {
      hcGroups.innerHTML = `<div class="hc-g-row"><span class="g-lbl">--</span><span class="g-pct">--</span><span class="g-rst">${escHtml(ui.noQuotaData)}</span></div>`;
      hcCtxVal.textContent = ui.noData;
      hcCacheVal.textContent = ui.noData;
      hcCachePct.textContent = '--';
      hcCacheLast.textContent = '';
      hcCacheModels.innerHTML = '';
      hcCacheModels.classList.remove('show');
      const emptyTip = buildCacheTipHtml(null);
      perchCacheTip.innerHTML = emptyTip;
      hcCacheTip.innerHTML = emptyTip;
      hcSource.textContent = `${ui.sourcePrefix}transcript + agy`;
    }
    if (lastMood) {
      if (hasLiveQuotaAlert(lastMood, lastSnap, lastPreviewMode) && lastSnap) {
        lastCustomBaseBubble = lastSnap.alerts.quotaLow
          ? UI_STRINGS[currentLang].quotaWarnFmt(lastSnap.alerts.quotaMessage || '', isClaudePersona(currentPersona))
          : (lastSnap.alerts.contextMessage || localizedBubbleForMood(lastMood, '', lastSnap?.toolName || ''));
      } else {
        lastCustomBaseBubble = (lastPreviewMode || ACTIVE_BUBBLE_MOODS.has(lastMood))
          ? localizedBubbleForMood(lastMood, '', lastSnap?.toolName || '')
          : '';
      }
      applyBubble(lastMood);
      scheduleBubbleRotate();
    }
  }

  function setLang(lang: Lang, cfg?: { fromHost?: boolean; silent?: boolean }): void {
    const next = normalizeLang(lang);
    currentLang = next;
    interactBubbleText = '';
    interactBubbleUntil = 0;
    if (!cfg?.fromHost) {
      localLangOverrideUntil = Date.now() + 3500;
    }
    applyLangUi();
    if (!cfg?.silent) {
      showBuddyToast(next === 'zh' ? '已切换为中文' : 'Switched to English', 1200);
    }
  }

  function setAlwaysOnTop(val: boolean, cfg?: { fromHost?: boolean; silent?: boolean }): void {
    alwaysOnTop = Boolean(val);
    stage.classList.toggle('is-always-top', alwaysOnTop);
    hcTopPinBtn.classList.toggle('active', alwaysOnTop);
    hcTopPinBtn.setAttribute('aria-pressed', alwaysOnTop ? 'true' : 'false');
    syncWheelStates();
    if (!cfg?.fromHost) {
      localTopOverrideUntil = Date.now() + 1800;
    }
    if (!cfg?.silent) {
      showBuddyToast(alwaysOnTop ? UI_STRINGS[currentLang].toastTopOn : UI_STRINGS[currentLang].toastTopOff, 1500);
    }
  }

  hcRefreshBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hcRefreshBtn.classList.remove('spinning');
    void hcRefreshBtn.offsetWidth;
    hcRefreshBtn.classList.add('spinning');
    window.setTimeout(() => hcRefreshBtn.classList.remove('spinning'), 560);
    showBuddyToast(UI_STRINGS[currentLang].toastRefreshing, 1100);
    opts?.onRefreshQuota?.();
  });

  hcLangBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const next: Lang = currentLang === 'en' ? 'zh' : 'en';
    setLang(next, { fromHost: false, silent: true });
    opts?.onLangChange?.(next);
  });

  hcBubbleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !showBubble;
    setShowBubble(next, { fromHost: false, silent: false });
    opts?.onBuddyToggleBubble?.(next);
  });

  hcTopPinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !alwaysOnTop;
    setAlwaysOnTop(next, { fromHost: false, silent: false });
    opts?.onToggleAlwaysOnTop?.(next);
  });

  buddyBtn.addEventListener('pointerenter', () => {
    buddyHovered = true;
    if (activeDuet?.isIdleSkit) clearBuddyTrick();
    if (buddyBtn.classList.contains('mood-orbit')) {
      buddyBtn.classList.remove('mood-orbit');
      bfCarrier.style.transform = '';
      bfWrap.style.transform = '';
      resetDuetMesh();
    }
  });
  buddyBtn.addEventListener('pointerdown', (e) => {
    if (activeDuet?.isIdleSkit) clearBuddyTrick();
    if (buddyBtn.classList.contains('mood-orbit')) {
      buddyBtn.classList.remove('mood-orbit');
      bfCarrier.style.transform = '';
      bfWrap.style.transform = '';
      resetDuetMesh();
    }
    if (e.button !== 0) return;
    starLongFired = false;
    starDownPt = { x: e.clientX, y: e.clientY };
    if (starLongTimer !== null) window.clearTimeout(starLongTimer);
    starLongTimer = window.setTimeout(() => {
      starLongTimer = null;
      starLongFired = true;
      setBuddyWheelOpen(!wheelOpen);
    }, 380);
  });
  buddyBtn.addEventListener('pointermove', (e) => {
    if (starLongTimer !== null && Math.hypot(e.clientX - starDownPt.x, e.clientY - starDownPt.y) > 8) {
      window.clearTimeout(starLongTimer);
      starLongTimer = null;
    }
  });
  const cancelStarLong = () => {
    if (starLongTimer !== null) {
      window.clearTimeout(starLongTimer);
      starLongTimer = null;
    }
  };
  buddyBtn.addEventListener('pointerup', cancelStarLong);
  buddyBtn.addEventListener('pointercancel', () => {
    buddyHovered = false;
    cancelStarLong();
  });
  buddyBtn.addEventListener('pointerleave', () => {
    buddyHovered = false;
    cancelStarLong();
  });

  buddyBtn.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    cancelStarLong();
    if (starClickTimer !== null) { window.clearTimeout(starClickTimer); starClickTimer = null; }
    setBuddyWheelOpen(!wheelOpen);
  });

  buddyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (starLongFired) {
      starLongFired = false;
      return;
    }
    if (e.detail >= 2) {
      if (starClickTimer !== null) { window.clearTimeout(starClickTimer); starClickTimer = null; }
      const next = !showBubble;
      setShowBubble(next, { fromHost: false, silent: true });
      playBuddyFx(true);
      notifyPetStarClicked(true);
      showBuddyToast(next ? UI_STRINGS[currentLang].toastBubbleOn : UI_STRINGS[currentLang].toastBubbleOff, 1400);
      opts?.onBuddyToggleBubble?.(next);
      return;
    }
    if (starClickTimer !== null) window.clearTimeout(starClickTimer);
    starClickTimer = window.setTimeout(() => {
      starClickTimer = null;
      playBuddyFx(false);
      notifyPetStarClicked(false);
      if (wheelOpen) {
        closeBuddyWheel();
      } else {
        toggleCard();
      }
    }, 210);
  });

  buddyWheel.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest('.bw-btn') as HTMLButtonElement | null;
    if (!btn) return;
    e.stopPropagation();
    const act = btn.dataset.bact;
    closeBuddyWheel();
    if (act === 'bubble') {
      const next = !showBubble;
      setShowBubble(next, { fromHost: false, silent: false });
      opts?.onBuddyToggleBubble?.(next);
    } else if (act === 'top') {
      const next = !alwaysOnTop;
      setAlwaysOnTop(next, { fromHost: false, silent: false });
      opts?.onToggleAlwaysOnTop?.(next);
    } else if (act === 'pet') {
      triggerPetInteraction('pet', 0.5, 0.28);
    } else if (act === 'collapse') {
      setCollapsed(true);
    }
  });

  // =========================================================================
  // Direct Tactile Pet Interaction Engine (Tap/Poke + Hover/Drag Stroke Petting)
  // =========================================================================
  let pokeStreak = 0;
  let pokeStreakTimer: number | null = null;
  let lastPokeSendAt = 0;
  let lastPetSendAt = 0;
  let strokeStreak = 0;
  let strokeStreakTimer: number | null = null;
  let actorPressDown = false;
  let actorPressStart = { x: 0, y: 0 };
  let actorPressStartAt = 0;
  let actorPressTravel = 0;
  let suppressClickUntil = 0;

  function spawnTouchRipple(relX: number, relY: number, color = '#F6C177'): void {
    const el = document.createElement('span');
    el.className = 'touch-ripple';
    el.style.left = `${Math.round(relX * 100)}%`;
    el.style.top = `${Math.round(relY * 100)}%`;
    el.style.borderColor = color;
    petTouchLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 560);
  }

  function spawnTouchParticles(relX: number, relY: number, glyphs: string[], count: number): void {
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'touch-particle';
      p.textContent = glyphs[i % glyphs.length];
      p.style.left = `${Math.round(relX * 100 + (Math.random() - 0.5) * 26)}%`;
      p.style.top = `${Math.round(relY * 100 + (Math.random() - 0.5) * 14)}%`;
      p.style.setProperty('--tp-dx', `${Math.round((Math.random() - 0.5) * 44)}px`);
      p.style.setProperty('--tp-dur', `${(0.68 + Math.random() * 0.34).toFixed(2)}s`);
      petTouchLayer.appendChild(p);
      window.setTimeout(() => p.remove(), 1100);
    }
  }

  function flashTouchBubble(text: string, ms = 2100): void {
    interactBubbleText = text;
    interactBubbleUntil = Date.now() + ms;
    const curMood = (lastMood || (stage.dataset.mood as PetMood) || 'idle') as PetMood;
    if (showBubble) {
      applyBubble(curMood);
    } else {
      showBuddyToast(text, Math.min(ms, 1700));
    }
    if (interactBubbleTimer !== null) window.clearTimeout(interactBubbleTimer);
    interactBubbleTimer = window.setTimeout(() => {
      interactBubbleTimer = null;
      interactBubbleText = '';
      interactBubbleUntil = 0;
      applyBubble((lastMood || (stage.dataset.mood as PetMood) || 'idle') as PetMood);
    }, ms + 20);
  }

  function brieflyFlashHappyPose(useCelebrate = false): void {
    if (paused || collapsed) return;
    const curMood = (lastMood || 'idle') as PetMood;
    if (curMood !== 'idle' && curMood !== 'sleepy' && curMood !== 'happy' && curMood !== 'greet') return;
    const pack = getActiveSprites(currentPersona);
    const happyAction = useCelebrate ? 'celebrate' : 'greet';
    const happySrc = useCelebrate
      ? (pack.celebrate || pack.jump || pack.cheer || pack.greet || pack.wink)
      : (pack.cheer || pack.greet || pack.wink);
    if (!happySrc) return;
    if (currentFestival === 'normal' || hasFestivalStrip(currentFestival, happyAction)) {
      startSmoothClip(happyAction, [happySrc], useCelebrate ? 340 : 420, true, false);
    } else if (meshRenderer.supported) {
      startMeshPoseLoop(happySrc, happyAction);
    } else {
      setPetFrame(happySrc, true);
    }
    if (interactRestoreTimer !== null) window.clearTimeout(interactRestoreTimer);
    interactRestoreTimer = window.setTimeout(() => {
      interactRestoreTimer = null;
      const nowMood = (lastMood || 'idle') as PetMood;
      if (nowMood === 'idle' || nowMood === 'sleepy') {
        const p = getActiveSprites(currentPersona);
        const restSrc = nowMood === 'sleepy' ? (p.sleep || p.wink) : (p.idle_open || p.wink);
        const restAction = nowMood === 'sleepy' ? 'sleepy' : 'idle';
        if (currentFestival === 'normal' || hasFestivalStrip(currentFestival, restAction)) {
          startSmoothClip(restAction, [restSrc], nowMood === 'sleepy' ? 240 : 180, true, false);
        } else if (meshRenderer.supported) {
          startMeshPoseLoop(restSrc, nowMood, nowMood === 'idle' ? getCompatibleBlinkSprite(currentPersona) : undefined);
        } else {
          setPetFrame(restSrc, true);
        }
        setFamiliarShape(false, nowMood === 'sleepy' ? 'sleep' : 'normal', false);
      }
    }, useCelebrate ? 1800 : 1650);
  }

  function playPokeStarReaction(combo: boolean): void {
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const blockedMood = lastMood === 'exploring'
      || lastMood === 'handoff_commander'
      || lastMood === 'handoff_executor'
      || (lastMood === 'drawing' && !isClaudePersona(currentPersona));
    if (reduced || blockedMood) {
      playBuddyFx(combo);
      return;
    }
    const kind: StarDuetKind = isClaudePersona(currentPersona)
      ? 'react-poke-chime'
      : currentPersona === 'carbon'
        ? 'react-poke-swat'
        : currentPersona === 'neon'
          ? 'react-poke-nuzzle'
          : 'react-poke-dart';
    playStarDuet(kind, { combo });
  }

  function triggerPetInteraction(kind: 'pet' | 'poke', relX = 0.5, relY = 0.34, leanDir = 1): void {
    if (collapsed) return;
    const rx = Math.max(0.12, Math.min(0.88, relX));
    const ry = Math.max(0.12, Math.min(0.88, relY));
    const zone: 'head' | 'cheek' | 'body' = ry < 0.38 ? 'head' : (ry < 0.58 ? 'cheek' : 'body');
    const lines = (TOUCH_LINES_I18N[currentLang][currentPersona] || TOUCH_LINES_I18N[currentLang].neon);
    const isClaude = isClaudePersona(currentPersona);
    const now = Date.now();
    const prevBond = getBondInfo(localAffection, currentLang);

    if (kind === 'poke') {
      triggerMeshTouch(isClaude ? 5 : 2, rx, ry, 750);
      pokeStreak += 1;
      if (pokeStreakTimer !== null) window.clearTimeout(pokeStreakTimer);
      pokeStreakTimer = window.setTimeout(() => { pokeStreak = 0; }, 1600);

      localAffection += 1;
      localPlays += 1;
      localInteractSyncUntil = now + 1800;
      const nextBond = getBondInfo(localAffection, currentLang);
      const leveledUp = nextBond.level > prevBond.level;
      // Lv.3+ unlocks faster 2-click combo reactions!
      const comboThreshold = nextBond.level >= 3 ? 2 : 3;
      const combo = pokeStreak >= comboThreshold;

      petTouchWrap.classList.remove('tap-pop', 'tap-combo', 'pet-purr');
      void petTouchWrap.offsetWidth;
      petTouchWrap.classList.add((combo || leveledUp) ? 'tap-combo' : 'tap-pop');
      spawnTouchRipple(rx, ry, leveledUp ? '#FBBF24' : (combo ? '#F472B6' : (isClaude ? '#F6C177' : '#8B7CFF')));
      if (leveledUp) {
        spawnTouchParticles(rx, ry, ['🎉', nextBond.icon, isClaude ? '✳' : '✦', '✨', '💖'], 10);
        playPokeStarReaction(true);
        brieflyFlashHappyPose(true);
        flashTouchBubble(levelUpMessage(nextBond, isClaude, currentLang), 3600);
      } else {
        const fx = bondParticlesForLevel(nextBond.level, isClaude, combo);
        spawnTouchParticles(rx, ry, fx.glyphs, fx.count);
        playPokeStarReaction(combo);
        brieflyFlashHappyPose(combo && nextBond.level >= 5);
        const baseMsg = combo
          ? lines.pokeCombo
          : (zone === 'head' ? lines.pokeHead : (zone === 'cheek' ? lines.pokeCheek : lines.pokeBody));
        const msg = pickBondTouchLine(currentPersona, nextBond.level, currentLang, baseMsg, combo);
        flashTouchBubble(msg, 2200);
      }
      renderAffectionUi();
      if (now - lastPokeSendAt >= 850) {
        lastPokeSendAt = now;
        opts?.onInteract?.('poke', { zone, streak: pokeStreak });
      }
      return;
    }

    // Explicit pat action (via starlight quick menu / stage pat button)
    triggerMeshTouch(isClaude ? 5 : 1, rx, ry, 1450);
    strokeStreak += 1;
    if (strokeStreakTimer !== null) window.clearTimeout(strokeStreakTimer);
    strokeStreakTimer = window.setTimeout(() => { strokeStreak = 0; }, 2200);
    const sustained = strokeStreak >= 2;

    localAffection += 2;
    localPats += 1;
    localInteractSyncUntil = now + 1800;
    const nextBond = getBondInfo(localAffection, currentLang);
    const leveledUp = nextBond.level > prevBond.level;

    petTouchWrap.style.setProperty('--pet-lean', `${leanDir >= 0 ? 3.6 : -3.6}deg`);
    petTouchWrap.classList.remove('tap-pop', 'tap-combo', 'pet-purr');
    void petTouchWrap.offsetWidth;
    petTouchWrap.classList.add('pet-purr', 'pet-blush');
    window.setTimeout(() => petTouchWrap.classList.remove('pet-blush'), 900);
    setFamiliarShape(!isClaude, 'happy', true);
    playStarDuet(isClaude ? 'react-pet-claude' : 'react-pet-snuggle', { combo: sustained || leveledUp });
    if (leveledUp) {
      spawnTouchParticles(rx, ry, ['🎉', nextBond.icon, isClaude ? '✳' : '✦', '✨', '💖'], 10);
      brieflyFlashHappyPose(true);
      flashTouchBubble(levelUpMessage(nextBond, isClaude, currentLang), 3600);
    } else {
      const fx = bondParticlesForLevel(nextBond.level, isClaude, sustained);
      spawnTouchParticles(rx, ry, fx.glyphs, fx.count);
      brieflyFlashHappyPose(sustained && nextBond.level >= 5);
      const baseMsg = sustained ? lines.petPurr : (zone === 'head' ? lines.petHead : lines.petBody);
      const msg = pickBondTouchLine(currentPersona, nextBond.level, currentLang, baseMsg, sustained);
      flashTouchBubble(msg, 2300);
    }
    renderAffectionUi();
    if (now - lastPetSendAt >= 900) {
      lastPetSendAt = now;
      opts?.onInteract?.('pet', { zone, streak: strokeStreak });
    }
  }

  // Click-only direct interaction: hovering or dragging the pet never triggers interaction
  actor.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || isDraggingState) return;
    e.stopPropagation();
    if (wheelOpen) closeBuddyWheel();
    actorPressDown = true;
    actorPressStart = { x: e.clientX, y: e.clientY };
    actorPressStartAt = performance.now();
    actorPressTravel = 0;
  });
  actor.addEventListener('pointermove', (e) => {
    if (!actorPressDown || isDraggingState) return;
    actorPressTravel = Math.max(actorPressTravel, Math.hypot(e.clientX - actorPressStart.x, e.clientY - actorPressStart.y));
  });
  actor.addEventListener('pointerup', (e) => {
    if (!actorPressDown || isDraggingState) {
      actorPressDown = false;
      return;
    }
    e.stopPropagation();
    const elapsed = performance.now() - actorPressStartAt;
    const wasCleanClick = actorPressTravel < 5 && elapsed < 450 && Date.now() >= suppressClickUntil;
    actorPressDown = false;
    if (wasCleanClick) {
      const rect = actor.getBoundingClientRect();
      const rx = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
      const ry = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.36;
      triggerPetInteraction('poke', rx, ry, 1);
    }
  });
  actor.addEventListener('pointercancel', () => { actorPressDown = false; });
  actor.addEventListener('pointerleave', () => { actorPressDown = false; });

  // Subagent clone cute tap bounce Easter egg
  petClones.addEventListener('click', (e) => {
    const clone = (e.target as HTMLElement | null)?.closest('.pet-clone') as HTMLElement | null;
    if (!clone) return;
    e.stopPropagation();
    clone.classList.remove('clone-boing');
    void clone.offsetWidth;
    clone.classList.add('clone-boing');
    window.setTimeout(() => clone.classList.remove('clone-boing'), 460);
  });

  function handleExternalActorHover(_clientX: number, _clientY: number): void {
    // Hover-to-pet intentionally disabled so moving cursor or dragging never inflates interactions.
  }

  function isHandoffMood(m: PetMood | ''): boolean {
    return m === 'handoff_commander' || m === 'handoff_executor';
  }

  function clearPendingTransition(): void {
    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    pendingTransition = null;
    postHandoffTransition = null;
  }

  function commitMood(mood: PetMood, snap: TelemetrySnapshot, bubble: string, previewMode: boolean): void {
    clearPendingTransition();
    clearSettleTimer();
    if (!isHandoffMood(mood)) {
      pendingLiveHandoff = null;
    }
    lastMood = mood;
    lastCustomBaseBubble = bubble;
    lastPreviewMode = previewMode;
    poseStartedAt = Date.now();
    stage.dataset.mood = mood;
    applyStatePose(mood, snap);
    scheduleBubbleRotate();
  }

  function clearSettleTimer(): void {
    settleSeq += 1;
    if (settleTimer !== null) {
      window.clearTimeout(settleTimer);
      settleTimer = null;
    }
  }

  function scheduleSettleAfter(snap: TelemetrySnapshot, committedMood: PetMood): void {
    clearSettleTimer();
    if (lastPreviewMode) return;
    const rawTarget = snap.settleState as PetMood | undefined;
    const settleAfterSec = Number(snap.settleAfterSeconds || 0);
    let targetSettle: PetMood | undefined = rawTarget && rawTarget in MOOD_LABELS ? rawTarget : undefined;
    let delayMs = Math.round(settleAfterSec * 1000);

    // If a transient mood was deferred and just committed, guarantee it still settles
    // cleanly AFTER playing its full >= 3s duration.
    if (!targetSettle && TRANSIENT_SETTLE_MOODS.has(committedMood)) {
      targetSettle = (committedMood === 'handoff_commander' || committedMood === 'handoff_executor')
        ? 'thinking'
        : 'idle';
      delayMs = MIN_ACTION_MS + 200;
    }
    if (!targetSettle || targetSettle === committedMood) return;
    if (TRANSIENT_SETTLE_MOODS.has(committedMood)) {
      delayMs = Math.max(delayMs, MIN_ACTION_MS + 100);
    }
    const mySeq = settleSeq;
    settleTimer = window.setTimeout(() => {
      settleTimer = null;
      if (mySeq !== settleSeq || lastPreviewMode || pendingTransition || lastMood !== committedMood) return;
      let nextMood: PetMood = targetSettle!;
      let settleBubble = ACTIVE_BUBBLE_MOODS.has(nextMood)
        ? localizedBubbleForMood(nextMood, MOOD_LABELS[nextMood].bubble, '', currentPersona, true)
        : '';
      if (nextMood === 'idle' && (snap.alerts?.quotaLow || snap.alerts?.contextHigh)) {
        nextMood = 'quota_warn';
        settleBubble = snap.alerts.quotaLow
          ? UI_STRINGS[currentLang].quotaWarnFmt(snap.alerts.quotaMessage || '', isClaudePersona(currentPersona))
          : (snap.alerts.contextMessage || localizedBubbleForMood('quota_warn', MOOD_I18N[currentLang].quota_warn.bubble, '', currentPersona, true));
      }
      const settledSnap: TelemetrySnapshot = {
        ...snap,
        mood: nextMood,
        settleState: nextMood === 'idle' ? 'sleepy' : '',
        settleAfterSeconds: nextMood === 'idle' ? 120 : 0,
      };
      applyMoodTransition(nextMood, settledSnap, settleBubble, false);
    }, Math.max(200, delayMs));
  }

  function applyMoodTransition(mood: PetMood, snap: TelemetrySnapshot, bubble: string, previewMode: boolean, forceImmediate = false): void {
    const nowMs = Date.now();
    // Never let a quick post-handoff mood (e.g. thinking/coding arriving 100ms after exit_plan_mode)
    // cancel or overwrite a queued handoff transformation waiting on the 3s floor!
    if (!previewMode && !forceImmediate && pendingTransition && isHandoffMood(pendingTransition.mood) && !isHandoffMood(mood)) {
      pendingTransition.snap = snap;
      pendingTransition.bubble = localizedBubbleForMood(
        pendingTransition.mood,
        '',
        '',
        currentPersona,
        false,
        String(snap.activeConversationId || ''),
      );
      postHandoffTransition = { mood, snap, bubble, previewMode };
      return;
    }
    if (mood === lastMood) {
      clearPendingTransition();
      lastCustomBaseBubble = bubble;
      lastPreviewMode = previewMode;
      applyBubble(mood);
      return;
    }
    const holdMs = lastMood === 'compacting' ? COMPACT_HOLD_MS : MIN_ACTION_MS;
    const elapsed = nowMs - poseStartedAt;
    if (!lastMood || previewMode || forceImmediate || PASSIVE_MOODS.has(lastMood) || (elapsed >= holdMs && handoffRaf === null)) {
      commitMood(mood, snap, bubble, previewMode);
      scheduleSettleAfter(snap, mood);
      return;
    }
    // Enforce >= 3s minimum display per animation within the same session so rapid tool switches never flash!
    // Coalesce pendingTransition to Antigravity's latest real state so we always catch up accurately after 3s.
    clearSettleTimer();
    pendingTransition = { mood, snap, bubble, previewMode };
    if (pendingTimer === null) {
      const waitMs = Math.max(50, holdMs - elapsed);
      pendingTimer = window.setTimeout(() => {
        pendingTimer = null;
        // Never truncate an in-flight handoff transformation mid-spin; finish() will flush pendingTransition.
        if (handoffRaf !== null) return;
        if (pendingTransition) {
          const p = pendingTransition;
          const post = isHandoffMood(p.mood) ? postHandoffTransition : null;
          pendingTransition = null;
          postHandoffTransition = null;
          commitMood(p.mood, p.snap, p.bubble, p.previewMode);
          scheduleSettleAfter(p.snap, p.mood);
          if (post && post.mood !== p.mood) {
            applyMoodTransition(post.mood, post.snap, post.bubble, post.previewMode);
          }
        }
      }, waitMs);
    }
  }

  function setCollapsed(val: boolean): void {
    collapsed = val;
    stage.classList.toggle('collapsed', collapsed);
    if (collapsed) {
      clearPendingTransition();
      clearSettleTimer();
      clearBubbleRotateTimer();
      stopRunLoop();
      stopCloneTicker();
      setCardOpen(false);
    } else if (lastSnap && lastMood) {
      stage.classList.remove('expanding');
      void stage.offsetWidth;
      stage.classList.add('expanding');
      window.setTimeout(() => stage.classList.remove('expanding'), 380);
      applyStatePose(lastMood, lastSnap);
      scheduleBubbleRotate();
      syncCloneTicker();
    }
    opts?.onToggleCollapse?.(collapsed);
  }

  function setPaused(val: boolean): void {
    paused = Boolean(val);
    stage.classList.toggle('is-paused', paused);
    if (paused) {
      clearBubbleRotateTimer();
      stopRunLoop();
      stopCloneTicker();
      stopCountdownTimer();
    } else {
      if (!collapsed && lastSnap && lastMood) {
        applyStatePose(lastMood, lastSnap);
        scheduleBubbleRotate();
      }
      syncCloneTicker();
      if (cardOpen) {
        updateCountdowns();
        stopCountdownTimer();
        countdownTimer = window.setInterval(updateCountdowns, 1000);
      }
    }
  }
  function setTheme(theme: 'dark' | 'light', themeInfo?: TelemetrySnapshot['theme']): void {
    stage.dataset.theme = theme;
    const pal = themeInfo?.[theme];
    const fallback = theme === 'light'
      ? { background: '#F7F8FF', primary: '#6D5CE7', foreground: '#1E2242', accent2: '#B45309' }
      : { background: '#0F1020', primary: '#8B7CFF', foreground: '#E8EAF6', accent2: '#F6C177' };
    stage.style.setProperty('--t-bg', pal?.background || fallback.background);
    stage.style.setProperty('--t-primary', pal?.primary || fallback.primary);
    stage.style.setProperty('--t-fg', pal?.foreground || fallback.foreground);
    stage.style.setProperty('--t-accent2', pal?.accent2 || fallback.accent2);
  }

  function setClonePreview(on: boolean): void {
    previewClones = Boolean(on);
    hcClonePreviewBtn.classList.toggle('active', previewClones);
    hcClonePreviewBtn.textContent = previewClones
      ? (currentLang === 'zh' ? '关分身' : 'Stop')
      : UI_STRINGS[currentLang].clonePreviewBtn;
    if (previewClones) {
      syncClonesWithSummonChoreo(PREVIEW_CLONES, PREVIEW_CLONES.length);
    } else {
      const liveSubs = lastSnap?.subagents || [];
      syncClonesWithSummonChoreo(liveSubs, lastSnap?.subagentCount || liveSubs.length);
    }
  }

  const PREVIEW_BG_TASKS: BackgroundTaskItem[] = [
    { taskId: 'pv-bg-1', shortId: '101', toolName: 'run_command', summary: 'christmas', isDaemon: false },
    { taskId: 'pv-bg-2', shortId: '102', toolName: 'run_command', summary: 'pack cmd', isDaemon: false },
    { taskId: 'pv-bg-3', shortId: '103', toolName: 'run_command', summary: 'overlay', isDaemon: true },
  ];

  // Two-zone non-overlapping constellation slots:
  // 1. BG_SLOTS_SOLO: flanking sky wings strictly clear of #petActor ([-57..+57]), buddy (+59..+99), and stage edges ([-162..+162])
  // Counts 1..3 stay strictly below the default 175px bubble bottom; counts 4..6 lift the bubble via --bg-bubble-bottom.
  const BG_SLOTS_SOLO: Record<number, Array<{ x: number; b: number }>> = {
    1: [{ x: -100, b: 104 }],
    2: [{ x: -100, b: 104 }, { x: 102, b: 104 }],
    3: [{ x: -104, b: 64 }, { x: -100, b: 118 }, { x: 104, b: 104 }],
    4: [{ x: -106, b: 64 }, { x: -102, b: 118 }, { x: 104, b: 96 }, { x: 100, b: 148 }],
    5: [{ x: -108, b: 64 }, { x: -104, b: 118 }, { x: 0, b: 176 }, { x: 104, b: 96 }, { x: 100, b: 148 }],
    6: [{ x: -110, b: 64 }, { x: -108, b: 116 }, { x: -46, b: 178 }, { x: 46, b: 178 }, { x: 112, b: 94 }, { x: 120, b: 144 }],
  };
  // 2. BG_SLOTS_ELEVATED: when shadow clones are ALSO active, gears glide smoothly to the upper sky halo (b >= 178px, clear of ALL clones!)
  const BG_SLOTS_ELEVATED: Record<number, Array<{ x: number; b: number }>> = {
    1: [{ x: 0, b: 178 }],
    2: [{ x: -74, b: 178 }, { x: 74, b: 178 }],
    3: [{ x: -94, b: 178 }, { x: 0, b: 186 }, { x: 94, b: 178 }],
    4: [{ x: -104, b: 178 }, { x: -36, b: 186 }, { x: 36, b: 186 }, { x: 104, b: 178 }],
    5: [{ x: -102, b: 178 }, { x: 0, b: 178 }, { x: 102, b: 178 }, { x: -58, b: 224 }, { x: 58, b: 224 }],
    6: [{ x: -102, b: 178 }, { x: 0, b: 178 }, { x: 102, b: 178 }, { x: -102, b: 224 }, { x: 0, b: 224 }, { x: 102, b: 224 }],
  };
  const BG_DRONE_HEIGHT_PX = 42;

  const activeBgDom = new Map<string, HTMLElement>();
  let lastBgTasksCache: BackgroundTaskItem[] = [];
  let lastBgShownCount = 0;

  function gearSvgHtml(strokeColor: string, fillGrad: string): string {
    return `<svg class="bg-gear-svg" viewBox="0 0 28 28" aria-hidden="true">
      <path d="M12.4 1.6h3.2l.6 2.8a9.2 9.2 0 0 1 2.2.9l2.4-1.5 2.3 2.3-1.5 2.4c.4.7.7 1.4.9 2.2l2.9.6v3.2l-2.9.6a9.2 9.2 0 0 1-.9 2.2l1.5 2.4-2.3 2.3-2.4-1.5a9.2 9.2 0 0 1-2.2.9l-.6 2.9h-3.2l-.6-2.9a9.2 9.2 0 0 1-2.2-.9l-2.4 1.5-2.3-2.3 1.5-2.4a9.2 9.2 0 0 1-.9-2.2l-2.8-.6v-3.2l2.8-.6c.2-.8.5-1.5.9-2.2L4.9 6.1l2.3-2.3 2.4 1.5c.7-.4 1.4-.7 2.2-.9l.6-2.8Z"
        fill="${fillGrad}" stroke="${strokeColor}" stroke-width="1.35" stroke-linejoin="round" />
      <circle cx="14" cy="14" r="7.1" fill="rgba(16,18,38,0.82)" stroke="rgba(255,255,255,0.45)" stroke-width="0.9" />
    </svg>`;
  }

  function warpRingSvgHtml(color: string): string {
    return `<svg class="bg-warp-ring" viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r="20" fill="none" stroke="${color}" stroke-width="1.6" stroke-dasharray="5 4" />
      <path d="M26 2 L27.6 7.4 L33 9 L27.6 10.6 L26 16 L24.4 10.6 L19 9 L24.4 7.4 Z" fill="#FDE68A" />
      <circle cx="43" cy="26" r="2.2" fill="${color}" />
      <circle cx="9" cy="26" r="2.2" fill="#FDE68A" />
      <circle cx="26" cy="44" r="2" fill="${color}" />
    </svg>`;
  }

  function doneBurstSvgHtml(): string {
    return `<svg class="bg-done-burst" viewBox="0 0 58 58" aria-hidden="true">
      <circle cx="29" cy="29" r="18" fill="none" stroke="#6EE7B7" stroke-width="1.6" stroke-dasharray="4 5" />
      <path d="M29 3 L30.8 8.2 L36 10 L30.8 11.8 L29 17 L27.2 11.8 L22 10 L27.2 8.2 Z" fill="#FDE68A" />
      <circle cx="10" cy="18" r="2.6" fill="#6EE7B7" />
      <circle cx="48" cy="18" r="2.6" fill="#F472B6" />
      <circle cx="12" cy="42" r="2.2" fill="#60A5FA" />
      <circle cx="46" cy="42" r="2.2" fill="#F6C177" />
      <circle cx="29" cy="51" r="2.4" fill="#6EE7B7" />
    </svg>`;
  }

  function bgSlotsFor(count: number): Array<{ x: number; b: number }> {
    const hasClones = stage.classList.contains('has-clones') || activeCloneDom.size > 0 || pendingSpawnQueue.length > 0;
    const table = hasClones ? BG_SLOTS_ELEVATED : BG_SLOTS_SOLO;
    return table[Math.max(1, Math.min(6, count))] || table[6];
  }

  function syncBgBubbleClearance(slots: Array<{ x: number; b: number }> | null): void {
    if (!slots || slots.length === 0) {
      stage.style.removeProperty('--bg-bubble-bottom');
      return;
    }
    let maxTop = 0;
    for (const pos of slots) {
      // Any drone whose 66px width overlaps or sits near the 192px bubble horizontal band [-96..+96]
      if (Math.abs(pos.x) < 130) {
        maxTop = Math.max(maxTop, pos.b + BG_DRONE_HEIGHT_PX);
      }
    }
    const clearance = Math.max(175, maxTop + 10);
    stage.style.setProperty('--bg-bubble-bottom', `${clearance}px`);
  }

  function repositionBgDrones(): void {
    const hasClones = stage.classList.contains('has-clones') || activeCloneDom.size > 0 || pendingSpawnQueue.length > 0;
    const visible = activeBgDom.size;
    stage.classList.toggle('has-bg-elevated', hasClones && visible > 0);
    stage.classList.toggle('has-bg-tall', hasClones && visible >= 5);
    if (visible <= 0) {
      syncBgBubbleClearance(null);
      return;
    }
    const slots = bgSlotsFor(visible);
    syncBgBubbleClearance(slots);
    let idx = 0;
    activeBgDom.forEach((el) => {
      const pos = slots[idx] || { x: 0, b: hasClones ? 186 : 146 };
      el.style.left = `calc(50% + ${pos.x}px)`;
      el.style.bottom = `${pos.b}px`;
      idx += 1;
    });
    notifyLayoutChange();
  }

  function renderBgTasks(list: BackgroundTaskItem[], totalCount: number, silentImmediate = false): void {
    const shown = Math.max(totalCount, list.length);
    const hasClones = stage.classList.contains('has-clones') || activeCloneDom.size > 0 || pendingSpawnQueue.length > 0;
    const sig = list.map((t) => `${t.taskId}:${t.summary}:${t.isDaemon ? 1 : 0}`).join('|') + `#${shown}:${currentPersona}:${hasClones ? 1 : 0}`;
    if (sig === lastBgSig) return;
    lastBgSig = sig;
    lastBgTasksCache = list;
    lastBgShownCount = shown;

    const capped = list.slice(0, 6);
    const nextIds = new Set(capped.map((t) => t.taskId));

    // 1. Departing tasks vanish immediately on conversation switch, or pop into a mint checkmark burst on live completion
    for (const [tid, el] of [...activeBgDom.entries()]) {
      if (!nextIds.has(tid)) {
        activeBgDom.delete(tid);
        if (silentImmediate) {
          el.remove();
          continue;
        }
        el.classList.remove('bg-entering');
        el.classList.add('bg-leaving');
        const numEl = el.querySelector('.bg-num');
        if (numEl) numEl.textContent = '✓';
        el.insertAdjacentHTML('beforeend', doneBurstSvgHtml());
        notifyLayoutChange();
        window.setTimeout(() => {
          el.remove();
          if (activeBgDom.size === 0) {
            stage.classList.remove('has-bg-tasks', 'has-bg-elevated', 'has-bg-tall');
            syncBgBubbleClearance(null);
          }
          notifyLayoutChange();
        }, 560);
      }
    }

    if (shown <= 0 && capped.length === 0) {
      bgTaskPill.classList.remove('show');
      hcBgRow.classList.remove('show');
      stage.classList.remove('has-bg-tasks', 'has-bg-elevated', 'has-bg-tall');
      syncBgBubbleClearance(null);
      notifyLayoutChange();
      return;
    }

    const slots = bgSlotsFor(Math.max(1, capped.length));
    syncBgBubbleClearance(slots);
    const claude = isClaudePersona(currentPersona);
    capped.forEach((t, idx) => {
      const pos = slots[idx] || { x: 0, b: hasClones ? 186 : 146 };
      const isDaemon = Boolean(t.isDaemon);
      const color = isDaemon ? '#34D399' : (claude ? '#FDBA74' : '#38BDF8');
      const fill = isDaemon ? 'rgba(52,211,153,0.45)' : (claude ? 'rgba(246,193,119,0.50)' : 'rgba(56,189,248,0.46)');
      const labelNum = idx === 5 && shown > 6 ? `+${shown - 5}` : String(idx + 1);
      const rawTag = isDaemon
        ? (currentLang === 'zh' ? '守护' : 'Daemon')
        : (t.summary || (currentLang === 'zh' ? `任务${idx + 1}` : `Task ${idx + 1}`)).replace(/^(Generate|Slice|Start|Run|Build)\s+/i, '').slice(0, 9);

      const existing = activeBgDom.get(t.taskId);
      if (existing) {
        existing.classList.toggle('rev', idx % 2 === 1);
        existing.classList.toggle('is-daemon', isDaemon);
        existing.style.left = `calc(50% + ${pos.x}px)`;
        existing.style.bottom = `${pos.b}px`;
        existing.style.setProperty('--d-color', color);
        existing.style.setProperty('--d-glow', `${color}AA`);
        const numEl = existing.querySelector('.bg-num');
        if (numEl) numEl.textContent = labelNum;
        const tagEl = existing.querySelector('.bg-tag');
        if (tagEl) tagEl.textContent = rawTag;
      } else {
        const el = document.createElement('div');
        el.className = `bg-drone${silentImmediate ? '' : ' bg-entering'}${idx % 2 === 1 ? ' rev' : ''}${isDaemon ? ' is-daemon' : ''}`;
        el.dataset.tid = t.taskId;
        el.style.left = `calc(50% + ${pos.x}px)`;
        el.style.bottom = `${pos.b}px`;
        el.style.setProperty('--d-color', color);
        el.style.setProperty('--d-glow', `${color}AA`);
        el.style.animationDelay = `${(idx * 0.24).toFixed(2)}s`;
        el.innerHTML = `${silentImmediate ? '' : warpRingSvgHtml(color)}<span class="bg-drone-core">${gearSvgHtml(color, fill)}<b class="bg-num">${escHtml(labelNum)}</b></span><span class="bg-tag">${escHtml(rawTag)}</span>`;
        petBgOrbs.appendChild(el);
        activeBgDom.set(t.taskId, el);
        if (!silentImmediate) {
          window.setTimeout(() => {
            el.classList.remove('bg-entering');
            const ring = el.querySelector('.bg-warp-ring');
            if (ring) ring.remove();
          }, 560);
        }
      }
    });

    bgTaskPill.innerHTML = `<span class="bg-gear-ic">⚙</span><span>${escHtml(UI_STRINGS[currentLang].bgPillFmt(shown))}</span>`;
    bgTaskPill.classList.add('show');
    stage.classList.add('has-bg-tasks');
    stage.classList.toggle('has-bg-elevated', hasClones && capped.length > 0);
    stage.classList.toggle('has-bg-tall', hasClones && capped.length >= 5);
    notifyLayoutChange();
    const desc = list.slice(0, 3).map((t, i) => `${i + 1}. ${t.isDaemon ? (currentLang === 'zh' ? '[守护] ' : '[Daemon] ') : ''}${t.summary}`).join(' · ');
    hcBgRow.textContent = `⚙ ${UI_STRINGS[currentLang].bgTasksLabel} ×${shown}${desc ? (currentLang === 'zh' ? '：' : ': ') + desc : ''}`;
    hcBgRow.classList.add('show');
  }

  function setBgPreview(on: boolean): void {
    previewBgTasks = Boolean(on);
    hcBgPreviewBtn.classList.toggle('active', previewBgTasks);
    hcBgPreviewBtn.textContent = previewBgTasks
      ? (currentLang === 'zh' ? '关后台' : 'Stop')
      : UI_STRINGS[currentLang].bgPreviewBtn;
    if (previewBgTasks) {
      renderBgTasks(PREVIEW_BG_TASKS, PREVIEW_BG_TASKS.length);
      if (!collapsed && lastSnap && (!lastMood || PASSIVE_MOODS.has(lastMood))) {
        commitMood('bg_tasks', lastSnap, currentLang === 'zh' ? '3 个后台任务运行中 ⚙️' : '3 background tasks running ⚙️', true);
      }
    } else {
      const liveBg = lastSnap?.bgTasks || [];
      renderBgTasks(liveBg, lastSnap?.bgTaskCount || liveBg.length);
      if (!collapsed && lastSnap && lastMood === 'bg_tasks' && (lastSnap.bgTaskCount || 0) === 0) {
        const rMood = (lastSnap.mood in MOOD_LABELS ? lastSnap.mood : 'idle') as PetMood;
        const rBubble = ACTIVE_BUBBLE_MOODS.has(rMood)
          ? localizedBubbleForMood(rMood, lastSnap.bubble || '', lastSnap.toolName || '', currentPersona)
          : '';
        commitMood(rMood, lastSnap, rBubble, false);
        scheduleSettleAfter(lastSnap, rMood);
      }
    }
  }

  const isNativeHost = Boolean((window as unknown as { webkit?: { messageHandlers?: { hajimi?: unknown } } }).webkit?.messageHandlers?.hajimi);
  if (isNativeHost) stage.classList.add('native-host');
  let perchClickTimer: number | null = null;

  // Never collapse when rapidly tapping/poking the pet body! Only double-clicking the bottom grip bar collapses.
  actor.addEventListener('dblclick', (e) => {
    e.stopPropagation();
  });
  perch.addEventListener('click', (e) => {
    if (isNativeHost) return; // native macOS Swift drag-vs-click state machine handles perch click cleanly
    e.stopPropagation();
    if (e.detail >= 2) {
      if (perchClickTimer !== null) { window.clearTimeout(perchClickTimer); perchClickTimer = null; }
      return;
    }
    if (perchClickTimer !== null) window.clearTimeout(perchClickTimer);
    perchClickTimer = window.setTimeout(() => {
      perchClickTimer = null;
      toggleCard();
    }, 220);
  });
  perch.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    if (perchClickTimer !== null) { window.clearTimeout(perchClickTimer); perchClickTimer = null; }
    setCollapsed(true);
  });
  orb.addEventListener('click', (e) => {
    if (isNativeHost) return;
    e.stopPropagation();
    setCollapsed(false);
  });
  orb.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    setCollapsed(false);
  });

  function escHtml(s: string): string {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function shortGroupTitle(name: string): string {
    const low = name.toLowerCase();
    if (low.includes('claude') || low.includes('gpt')) return 'Claude & GPT';
    if (low.includes('gemini')) return 'Gemini Models';
    return name || 'Quota';
  }

  function groupDotColor(name: string): string {
    const low = name.toLowerCase();
    return low.includes('claude') || low.includes('gpt') ? '#F6C177' : '#8B7CFF';
  }

  const PREVIEW_CLONES: SubagentClone[] = [
    { conversationId: 'pv-1', shortId: 'pv1', personaId: 'hydrogen', state: 'drawing', actionLabel: '', model: 'gemini-4-hydrogen-high', modelShort: 'Gemini Hydrogen' },
    { conversationId: 'pv-2', shortId: 'pv2', personaId: 'opus', state: 'thinking', actionLabel: '', model: 'claude-opus-5-5-high', modelShort: 'Claude Opus' },
    { conversationId: 'pv-3', shortId: 'pv3', personaId: 'carbon', state: 'coding', actionLabel: '', model: 'gemini-4-carbon-high', modelShort: 'Gemini Carbon' },
  ];

  function cloneFramesFor(pid: PersonaId, state: string): string[] {
    // Field subagents are operatives, not commanders — keep everyday (or today's holiday) uniform when auto-wearing commander regalia
    let pack: Record<string, string>;
    if (currentFestival === 'commander' && currentOutfitMode === 'auto') {
      const todayFid = lastSnap?.festival?.detectedToday;
      const holidayPack = todayFid && todayFid !== 'normal'
        ? (festivalCache[todayFid]?.[pid] || window.__HAJIMI_FESTIVAL_PACKS__?.[todayFid]?.[pid])
        : null;
      const base = PERSONA_SPRITES[pid] || PERSONA_SPRITES.neon;
      pack = holidayPack ? { ...base, ...holidayPack } : base;
    } else {
      pack = getActiveSprites(pid);
    }
    if (state === 'drawing') {
      const f = [pack.draw1, pack.draw2].filter(Boolean) as string[];
      return f.length > 0 ? f : [pack.read || pack.wink || SPRITES.wink];
    }
    if (state === 'coding') {
      const f = [pack.coding1 || pack.laptop, pack.coding2].filter(Boolean) as string[];
      return f.length > 0 ? f : [pack.wink || SPRITES.wink];
    }
    if (state === 'running') {
      const f = [pack.sew1 || pack.task1 || pack.bg1, pack.sew2 || pack.task2 || pack.bg2].filter(Boolean) as string[];
      return f.length > 0 ? f : [pack.wink || SPRITES.wink];
    }
    if (state === 'exploring') {
      const f = [pack.run1, pack.run2, pack.run3, pack.run4].filter(Boolean) as string[];
      return f.length > 0 ? f : [pack.read || pack.wink || SPRITES.wink];
    }
    if (state === 'reading') {
      const f = [pack.read1 || pack.read, pack.read2].filter(Boolean) as string[];
      return f.length > 0 ? f : [pack.wink || SPRITES.wink];
    }
    if (state === 'thinking') {
      if (pid === 'neon') {
        return [pack.think || pack.think1 || pack.wink || SPRITES.wink];
      }
      if (pack !== (PERSONA_SPRITES[pid] || PERSONA_SPRITES.neon) && pack.think && !(pack.think1 && pack.think2)) {
        return [pack.think];
      }
      const f = [pack.think1 || pack.think, pack.think2].filter(Boolean) as string[];
      return f.length > 0 ? f : [pack.wink || SPRITES.wink];
    }
    if (state === 'working' || state === 'bg_tasks') {
      const f = [pack.bg1 || pack.wink, pack.bg2 || pack.read].filter(Boolean) as string[];
      return f.length > 0 ? f : [pack.wink || SPRITES.wink];
    }
    if (state === 'celebrate' || state === 'happy') return [pack.jump || pack.cheer || pack.wink || SPRITES.wink];
    if (state === 'sleepy') return [pack.sleep || pack.wink || SPRITES.wink];
    return [pack.idle_open || pack.wink || SPRITES.wink];
  }

  function cloneFxHtml(state: string, pid: PersonaId = 'neon'): string {
    const tier = (PERSONA_TEMPERAMENT[pid] || PERSONA_TEMPERAMENT.neon).tier;
    const sym = isClaudePersona(pid) ? '✳' : '✦';
    if (state === 'drawing') {
      return `<span class="c-fx c-fx-star" data-state="drawing" aria-hidden="true">${sym}</span>`;
    }
    if (state === 'thinking') {
      if (pid === 'hydrogen') return `<span class="c-fx c-fx-tangle" data-state="thinking" aria-hidden="true">🌀</span>`;
      if (tier === 'titan' || pid === 'sonnet') return `<span class="c-fx c-fx-meditate" data-state="thinking" aria-hidden="true">${sym}</span>`;
      return `<span class="c-fx c-fx-think" data-state="thinking" aria-hidden="true">?</span>`;
    }
    if (state === 'coding') return `<span class="c-fx c-fx-code" data-state="coding" aria-hidden="true">{ }</span>`;
    if (state === 'reading') return `<span class="c-fx c-fx-read" data-state="reading" aria-hidden="true">📖</span>`;
    if (state === 'running') return `<span class="c-fx c-fx-task" data-state="running" aria-hidden="true">⚙</span>`;
    if (state === 'exploring') return `<span class="c-fx c-fx-run" data-state="exploring" aria-hidden="true"><i></i><i></i></span>`;
    return '';
  }

  function cloneStripActionFor(state: string): string | null {
    if (state === 'coding') return 'coding';
    if (state === 'running') return 'sew';
    if (state === 'reading') return 'read';
    if (state === 'thinking') return 'think';
    if (state === 'drawing') return 'draw';
    if (state === 'working' || state === 'bg_tasks') return 'bg';
    if (state === 'compacting') return 'compact';
    if (state === 'celebrate' || state === 'happy') return 'celebrate';
    if (state === 'sleepy') return 'sleepy';
    if (state === 'error') return 'error';
    if (state === 'idle') return 'idle';
    return null;
  }

  const SUMMON_SEAL_MS = 920;
  const activeCloneDom = new Map<string, HTMLElement>();
  interface CloneAnimEntry {
    pid: PersonaId;
    state: string;
    stripAction: string | null;
    frames: string[];
    img: HTMLImageElement;
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D | null;
    every: number;
    lastDrawImg: HTMLImageElement | null;
    lastDrawIdx: number;
    canvasActive: boolean;
  }
  const activeCloneAnim = new Map<string, CloneAnimEntry>();
  const pendingSpawnQueue: SubagentClone[] = [];
  let cloneTick = 0;
  let cloneStartTs = 0;
  let cloneFrameTimer: number | null = null;
  let summonGateTimer: number | null = null;
  let summonGen = 0;
  let preSummonMood: PetMood = 'idle';
  let preSummonBubble = '';

  function cloneEveryFor(pid: PersonaId, state: string): number {
    const t = PERSONA_TEMPERAMENT[pid] || PERSONA_TEMPERAMENT.neon;
    if (state === 'coding') return Math.max(1, Math.round(t.codeMs / 75));
    if (state === 'running') return Math.max(1, Math.round(t.sewFrameMs / 75));
    if (state === 'reading') return Math.max(2, Math.round(t.readFrameMs / 75));
    if (state === 'thinking') return Math.max(3, Math.round(t.thinkFrameMs / 75));
    if (state === 'drawing') return Math.max(2, Math.round(t.drawMs / 75));
    if (state === 'exploring') return 2;
    return 3;
  }

  let cloneFrameRaf: number | null = null;
  let cloneLastStepAt = 0;

  function stopCloneTicker(): void {
    if (cloneFrameTimer !== null) {
      window.clearInterval(cloneFrameTimer);
      cloneFrameTimer = null;
    }
    if (cloneFrameRaf !== null) {
      cancelAnimationFrame(cloneFrameRaf);
      cloneFrameRaf = null;
    }
  }

  function cloneRafStep(now: number): void {
    if (activeCloneDom.size === 0 || collapsed || paused || document.hidden) {
      cloneFrameRaf = null;
      return;
    }
    if (cloneStartTs === 0) cloneStartTs = now;
    const elapsed = now - cloneStartTs;
    const forceBaseClone = currentFestival === 'commander' && currentOutfitMode === 'auto';
    if (now - cloneLastStepAt >= 33) {
      cloneLastStepAt = now;
      cloneTick += 1;
      activeCloneAnim.forEach((info) => {
        const strip = info.stripAction ? getStripFor(info.pid, info.stripAction, forceBaseClone) : null;
        if (strip && strip.ready && !strip.failed && info.ctx) {
          const keys = getCachedCrispKeyframes(strip.cols);
          const tierScale = PERSONA_SPEED_SCALE[info.pid] ?? 1.0;
          const effScale = (info.stripAction === 'idle' || info.stripAction === 'sleepy' || info.stripAction === 'think')
            ? Math.min(1.25, Math.max(0.88, tierScale))
            : tierScale;
          const baseMs = info.stripAction === 'sleepy' ? 2800
            : info.stripAction === 'idle' ? 2500
              : info.stripAction === 'think' ? 2350
                : info.stripAction === 'coding' ? 1650
                  : info.stripAction === 'sew' ? 1750
                    : info.stripAction === 'read' ? 2100
                      : info.stripAction === 'draw' ? 2100
                        : info.stripAction === 'compact' ? 1950
                          : info.stripAction === 'celebrate' ? 1650 : 2000;
          const cycMs = Math.round(baseMs * effScale);
          const phase = (elapsed % cycMs) / cycMs;
          const idx = keys[Math.floor(phase * keys.length) % keys.length];
          if (!info.canvasActive) {
            info.canvasActive = true;
            info.canvas.classList.add('active');
            info.img.style.opacity = '0';
          }
          if (strip.img !== info.lastDrawImg || idx !== info.lastDrawIdx) {
            info.lastDrawImg = strip.img;
            info.lastDrawIdx = idx;
            const sw = strip.img.naturalWidth / strip.cols;
            const sh = strip.img.naturalHeight;
            info.ctx.clearRect(0, 0, info.canvas.width, info.canvas.height);
            info.ctx.imageSmoothingEnabled = true;
            info.ctx.imageSmoothingQuality = 'high';
            info.ctx.drawImage(strip.img, idx * sw, 0, sw, sh, 0, 0, info.canvas.width, info.canvas.height);
          }
        } else {
          if (info.canvasActive) {
            info.canvasActive = false;
            info.canvas.classList.remove('active');
            info.img.style.opacity = '';
          }
          if (info.state === 'exploring' && info.frames.length > 2) {
            const scaled = Math.max(1, info.every * 2);
            if (cloneTick % scaled === 0) {
              const idx = Math.floor(cloneTick / scaled) % info.frames.length;
              const next = info.frames[idx];
              if (next && info.img.src !== next) info.img.src = next;
            }
          } else if (info.frames[0] && info.img.src !== info.frames[0]) {
            info.img.src = info.frames[0];
          }
        }
      });
    }
    cloneFrameRaf = requestAnimationFrame(cloneRafStep);
  }

  function syncCloneTicker(): void {
    if (activeCloneDom.size === 0 || collapsed || paused || document.hidden) {
      stopCloneTicker();
      return;
    }
    if (cloneFrameRaf !== null) return;
    cloneLastStepAt = performance.now();
    cloneStartTs = cloneLastStepAt;
    cloneFrameRaf = requestAnimationFrame(cloneRafStep);
  }

  function ninjaSmokeSvgHtml(): string {
    return `<svg viewBox="0 0 68 64" width="68" height="64" aria-hidden="true">
      <g fill="rgba(248,250,255,0.95)" stroke="rgba(196,181,253,0.68)" stroke-width="1.3">
        <circle cx="34" cy="34" r="17" />
        <circle cx="20" cy="36" r="12" />
        <circle cx="48" cy="36" r="12" />
        <circle cx="25" cy="22" r="10.5" />
        <circle cx="43" cy="22" r="10.5" />
        <circle cx="34" cy="18" r="9.5" />
      </g>
      <circle cx="34" cy="32" r="9" fill="rgba(255,255,255,0.96)" />
      <path d="M34 19 L36.6 29.4 L47 32 L36.6 34.6 L34 45 L31.4 34.6 L21 32 L31.4 29.4 Z" fill="rgba(246,193,119,0.88)" />
    </svg>`;
  }

  function spawnSmokeBurst(parent: HTMLElement, mode: 'poof-in' | 'poof-out'): void {
    const sm = document.createElement('span');
    sm.className = `ninja-smoke ${mode}`;
    sm.innerHTML = ninjaSmokeSvgHtml();
    parent.appendChild(sm);
    window.setTimeout(() => sm.remove(), 580);
  }

  function updateClonePillsAndSlots(totalShown: number): void {
    // Re-index active DOM clones cleanly so slot transitions slide smoothly
    let idx = 0;
    activeCloneDom.forEach((el) => {
      for (let s = 0; s < 8; s++) el.classList.remove(`slot-${s}`);
      el.classList.add(`slot-${Math.min(idx, 7)}`);
      idx += 1;
    });
    const shown = Math.max(totalShown, activeCloneDom.size);
    if (shown <= 0) {
      cloneCountPill.classList.remove('show');
      hcSubRow.classList.remove('show');
      const prev = stage.classList.contains('has-clones');
      stage.classList.remove('has-clones');
      repositionBgDrones();
      if (prev) notifyLayoutChange();
      return;
    }
    const ui = UI_STRINGS[currentLang];
    const emblem = isClaudePersona(currentPersona) ? '✳' : '✦';
    cloneCountPill.textContent = shown > 8
      ? `${emblem} ${ui.clonesPillFmt(shown)} (+${shown - 8})`
      : `${emblem} ${ui.clonesPillFmt(shown)}`;
    cloneCountPill.classList.add('show');
    const prevClones = stage.classList.contains('has-clones');
    stage.classList.toggle('has-clones', true);
    repositionBgDrones();
    if (!prevClones) notifyLayoutChange();
    hcSubRow.textContent = currentLang === 'zh'
      ? `${emblem} 分身协同：${shown} 个子代理并行运行中`
      : `${emblem} Subagents: ${shown} clone(s) running in parallel`;
    hcSubRow.classList.add('show');
  }

  function materializeCloneNode(c: SubagentClone, totalHint: number): void {
    const cid = c.conversationId;
    if (activeCloneDom.has(cid)) return;
    lastCloneSig = '';
    const pid = (c.personaId in PERSONA_META ? c.personaId : 'neon') as PersonaId;
    const meta = PERSONA_META[pid];
    const frames = cloneFramesFor(pid, c.state);
    const el = document.createElement('div');
    el.className = `pet-clone entering slot-${Math.min(activeCloneDom.size, 7)}`;
    el.dataset.cid = cid;
    el.dataset.state = c.state;
    el.dataset.pid = pid;
    el.style.setProperty('--c-color', meta.color);
    el.style.setProperty('--c-glow', `${meta.color}88`);
    el.innerHTML = `<span class="c-spark">${pid === 'opus' || pid === 'sonnet' ? '✳' : '✦'}</span>${cloneFxHtml(c.state, pid)}<img src="${frames[0]}" alt="${escHtml(meta.name)}" draggable="false" /><canvas class="c-cv" width="108" height="108" aria-hidden="true"></canvas>`;
    const imgEl = el.querySelector('img') as HTMLImageElement;
    const cvEl = el.querySelector('.c-cv') as HTMLCanvasElement;
    const cvCtx = cvEl.getContext('2d');
    const stripAction = cloneStripActionFor(c.state);
    if (stripAction) getStripFor(pid, stripAction, currentFestival === 'commander' && currentOutfitMode === 'auto');
    petClones.appendChild(el);
    activeCloneDom.set(cid, el);
    activeCloneAnim.set(cid, {
      pid, state: c.state, stripAction, frames, img: imgEl, canvas: cvEl, ctx: cvCtx,
      every: cloneEveryFor(pid, c.state), lastDrawImg: null, lastDrawIdx: -1, canvasActive: false,
    });
    syncCloneTicker();
    spawnSmokeBurst(el, 'poof-in');
    window.setTimeout(() => el.classList.remove('entering'), 460);
    updateClonePillsAndSlots(totalHint);
    notifyLayoutChange();
  }

  function removeCloneNodeWithSmoke(cid: string, totalHint: number): void {
    const el = activeCloneDom.get(cid);
    if (!el) return;
    lastCloneSig = '';
    activeCloneDom.delete(cid);
    activeCloneAnim.delete(cid);
    syncCloneTicker();
    el.classList.remove('entering');
    el.classList.add('leaving');
    spawnSmokeBurst(el, 'poof-out');
    updateClonePillsAndSlots(totalHint);
    notifyLayoutChange();
    window.setTimeout(() => {
      el.remove();
      if (activeCloneDom.size === 0 && pendingSpawnQueue.length === 0) {
        updateClonePillsAndSlots(0);
      }
      notifyLayoutChange();
    }, 560);
  }

  function syncClonesWithSummonChoreo(list: SubagentClone[], totalCount: number, silentImmediate = false): void {
    const capped = list.slice(0, 8);
    let cloneSig = `${totalCount}|${currentPersona}|${currentFestival}|${currentOutfitMode}|${currentLang}|${capped.length}`;
    for (let i = 0; i < capped.length; i++) {
      const c = capped[i];
      cloneSig += `|${c.conversationId}:${c.personaId}:${c.state}`;
    }
    if (!silentImmediate && pendingSpawnQueue.length === 0 && activeCloneDom.size === capped.length && cloneSig === lastCloneSig) {
      return;
    }
    lastCloneSig = cloneSig;
    const nextIds = new Set(capped.map((c) => c.conversationId));

    // 1. Departures vanish (immediately on conversation switch, else in a ninja smoke cloud "嘭!")
    for (const cid of [...activeCloneDom.keys()]) {
      if (!nextIds.has(cid)) {
        if (silentImmediate) {
          const el = activeCloneDom.get(cid);
          activeCloneDom.delete(cid);
          activeCloneAnim.delete(cid);
          el?.remove();
        } else {
          removeCloneNodeWithSmoke(cid, Math.max(totalCount, capped.length));
        }
      }
    }
    if (silentImmediate) {
      updateClonePillsAndSlots(activeCloneDom.size);
      syncCloneTicker();
    }
    // Remove any canceled clones from pending queue
    for (let i = pendingSpawnQueue.length - 1; i >= 0; i--) {
      if (!nextIds.has(pendingSpawnQueue[i].conversationId)) {
        pendingSpawnQueue.splice(i, 1);
      }
    }

    // 2. Existing active clones update persona/sprite/animation FX smoothly in-place (zero text tags, zero flicker!)
    const fresh: SubagentClone[] = [];
    for (const c of capped) {
      const existing = activeCloneDom.get(c.conversationId);
      if (existing) {
        const pid = (c.personaId in PERSONA_META ? c.personaId : 'neon') as PersonaId;
        const meta = PERSONA_META[pid];
        const img = existing.querySelector('img') as HTMLImageElement | null;
        const frames = cloneFramesFor(pid, c.state);
        if (img) {
          const prevAnim = activeCloneAnim.get(c.conversationId);
          const cvEl = prevAnim?.canvas || (existing.querySelector('.c-cv') as HTMLCanvasElement);
          const cvCtx = prevAnim?.ctx ?? (cvEl ? cvEl.getContext('2d') : null);
          const stripAction = cloneStripActionFor(c.state);
          if (stripAction) getStripFor(pid, stripAction, currentFestival === 'commander' && currentOutfitMode === 'auto');
          if (!prevAnim || prevAnim.state !== c.state || prevAnim.frames[0] !== frames[0]) {
            img.src = frames[0];
          }
          const sameAnim = Boolean(prevAnim && prevAnim.pid === pid && prevAnim.stripAction === stripAction);
          activeCloneAnim.set(c.conversationId, {
            pid,
            state: c.state,
            stripAction,
            frames,
            img,
            canvas: cvEl,
            ctx: cvCtx,
            every: cloneEveryFor(pid, c.state),
            lastDrawImg: sameAnim ? prevAnim!.lastDrawImg : null,
            lastDrawIdx: sameAnim ? prevAnim!.lastDrawIdx : -1,
            canvasActive: prevAnim ? prevAnim.canvasActive : false,
          });
        }
        if (existing.dataset.state !== c.state || existing.dataset.pid !== pid) {
          existing.dataset.state = c.state;
          existing.dataset.pid = pid;
          const oldFx = existing.querySelector('.c-fx');
          if (oldFx) oldFx.remove();
          const fxHtml = cloneFxHtml(c.state, pid);
          if (fxHtml && img) img.insertAdjacentHTML('beforebegin', fxHtml);
        }
        const spark = existing.querySelector('.c-spark');
        if (spark) spark.textContent = pid === 'opus' || pid === 'sonnet' ? '✳' : '✦';
        existing.style.setProperty('--c-color', meta.color);
        existing.style.setProperty('--c-glow', `${meta.color}88`);
      } else {
        const qIdx = pendingSpawnQueue.findIndex((q) => q.conversationId === c.conversationId);
        if (qIdx >= 0) {
          pendingSpawnQueue[qIdx] = c;
        } else {
          fresh.push(c);
        }
      }
    }
    updateClonePillsAndSlots(activeCloneDom.size);
    syncCloneTicker();

    // 3. STRICT ORDER: New clones NEVER appear before the summoning hand-seal finishes!
    if (fresh.length === 0) return;
    pendingSpawnQueue.push(...fresh);
    notifyLayoutChange();
    if (summonGateTimer !== null) return;

    if (collapsed || paused || silentImmediate) {
      // When collapsed/paused/switching sessions, materialize cleanly without forcing seal pose
      const batch = pendingSpawnQueue.splice(0, pendingSpawnQueue.length);
      batch.forEach((c) => materializeCloneNode(c, Math.max(totalCount, capped.length)));
      return;
    }

    preSummonMood = (lastMood && lastMood !== 'summoning' ? lastMood : 'idle') as PetMood;
    preSummonBubble = lastCustomBaseBubble;
    const summonBubble = localizedBubbleForMood('summoning', MOOD_LABELS.summoning.bubble, '', currentPersona, true);
    if (lastSnap) {
      commitMood('summoning', lastSnap, summonBubble, previewClones);
    } else {
      clearPendingTransition();
      lastMood = 'summoning';
      lastCustomBaseBubble = summonBubble;
      lastPreviewMode = previewClones;
      poseStartedAt = Date.now();
      stage.dataset.mood = 'summoning';
      applyStatePose('summoning', {} as TelemetrySnapshot);
      scheduleBubbleRotate();
    }
    const mySummonGen = summonGen;
    summonGateTimer = window.setTimeout(() => {
      if (mySummonGen !== summonGen) return;
      summonGateTimer = null;
      const batch = pendingSpawnQueue.splice(0, pendingSpawnQueue.length);
      batch.forEach((c, idx) => {
        window.setTimeout(() => {
          if (mySummonGen !== summonGen) return;
          materializeCloneNode(c, Math.max(totalCount, activeCloneDom.size + batch.length - idx));
        }, idx * 65);
      });
      if (lastMood === 'summoning') {
        const restoreMood = (lastSnap?.mood && lastSnap.mood !== 'summoning' && lastSnap.mood in MOOD_LABELS
          ? lastSnap.mood
          : preSummonMood) as PetMood;
        const restoreBubble = restoreMood === preSummonMood
          ? preSummonBubble
          : (ACTIVE_BUBBLE_MOODS.has(restoreMood)
            ? localizedBubbleForMood(restoreMood, lastSnap?.bubble || MOOD_LABELS[restoreMood].bubble, lastSnap?.toolName || '', currentPersona, true)
            : '');
        window.setTimeout(() => {
          if (mySummonGen !== summonGen) return;
          if (lastMood === 'summoning') {
            if (lastSnap) {
              commitMood(restoreMood, lastSnap, restoreBubble, false);
              scheduleSettleAfter(lastSnap, restoreMood);
            } else {
              lastMood = restoreMood;
              lastCustomBaseBubble = restoreBubble;
              lastPreviewMode = false;
              stage.dataset.mood = restoreMood;
              applyStatePose(restoreMood, {} as TelemetrySnapshot);
              scheduleBubbleRotate();
            }
          }
        }, 260);
      }
    }, SUMMON_SEAL_MS);
  }

  function renderClones(list: SubagentClone[], totalCount: number, silentImmediate = false): void {
    syncClonesWithSummonChoreo(list, totalCount, silentImmediate);
  }



  hcClonePreviewBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setClonePreview(!previewClones);
  });
  hcBgPreviewBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setBgPreview(!previewBgTasks);
  });

  function updateCountdowns(): void {
    const fullStr = currentLang === 'zh' ? '满额' : 'Full';
    hcGroups.querySelectorAll<HTMLElement>('[data-reset-iso]').forEach((el) => {
      const iso = el.dataset.resetIso || '';
      const fb = el.dataset.resetFallback || '';
      el.textContent = iso ? fmtCountdown(iso, fb, currentLang) : (fb || fullStr);
    });
  }

  function modelDotColor(m: CacheModelMetric): string {
    if (m.model === 'compaction' || m.model === 'unknown') return '#94A3B8';
    const pid = m.personaId as PersonaId | undefined;
    return (pid && PERSONA_META[pid]?.color) || '#8B7CFF';
  }

  function buildCacheTipHtml(cache?: CacheMetrics | null): string {
    const ui = UI_STRINGS[currentLang];
    if (!cache?.available) {
      return `<div class="cache-tip-head"><span>${escHtml(ui.cacheTipTitle)}</span></div><div class="cache-tip-empty">${escHtml(ui.cacheWaiting)}</div>`;
    }
    const health = resolveCacheHealth(cache);
    const sessPct = Math.max(0, Math.min(100, Math.round(cache.sessionHitPercent)));
    const lastAvail = Boolean(cache.latestAvailable);
    const lastPct = lastAvail ? Math.max(0, Math.min(100, Math.round(cache.latestHitPercent))) : 0;
    const lastMiss = Boolean(lastAvail && cache.turnCount >= 2 && lastPct === 0);
    const lastWarn = Boolean(lastAvail && !lastMiss && cache.latestHitRatio < 0.5);
    const sessCls = health === 'low' ? ' low' : health === 'warn' ? ' warn' : '';
    const lastCls = !lastAvail ? ' dim' : lastMiss ? ' low' : lastWarn ? ' warn' : '';
    const sessTok = `${fmtTokens(cache.sessionCacheReadTokens)} / ${fmtTokens(cache.sessionTotalInputTokens)}`;
    const lastTok = lastAvail
      ? `${fmtTokens(cache.latestCacheReadTokens)} / ${fmtTokens(cache.latestTotalInputTokens)}`
      : ui.cachePending;
    const subCnt = Math.max(0, Math.round(Number(cache.subagentCount || 0)));
    const callsMeta = subCnt > 0
      ? `${ui.cacheCallsFmt(cache.turnCount)} · ${ui.cacheSubagentsFmt(subCnt)}`
      : ui.cacheCallsFmt(cache.turnCount);
    const models = Array.isArray(cache.byModel) ? cache.byModel : [];
    const modelsHtml = models.length > 0
      ? `<div class="cache-tip-models">${models.map((m) => {
          const mpct = Math.max(0, Math.min(100, Math.round(m.sessionHitPercent)));
          const mlpct = Math.max(0, Math.min(100, Math.round(m.latestHitPercent)));
          const mTier = cacheRateTier(m.sessionHitRatio, m.turnCount, false);
          const mlTier = cacheRateTier(m.latestHitRatio, m.turnCount, true);
          const mTok = `${fmtTokens(m.sessionCacheReadTokens)} / ${fmtTokens(m.sessionTotalInputTokens)}`;
          return `<div class="cache-tip-m">`
            + `<div class="cache-tip-m-top"><span class="cache-tip-m-dot" style="background:${modelDotColor(m)};"></span><span class="cache-tip-m-id">${escHtml(m.model)}</span><span class="cache-tip-pct${mTier ? ` ${mTier}` : ''}">${mpct}%</span></div>`
            + `<div class="cache-tip-m-sub"><span>${escHtml(ui.cacheModelCallsShortFmt(m.turnCount))} · ${escHtml(mTok)}</span><span class="cache-tip-m-last${mlTier ? ` ${mlTier}` : ''}">${escHtml(ui.cacheLastPrefix)} ${mlpct}%</span></div>`
            + `</div>`;
        }).join('')}</div>`
      : '';
    return `<div class="cache-tip-head"><span>${escHtml(ui.cacheTipTitle)}</span><span class="cache-tip-calls">${escHtml(callsMeta)}</span></div>`
      + `<div class="cache-tip-row"><span class="cache-tip-k">${escHtml(ui.cacheSessionLabel)}</span><span class="cache-tip-tok">${escHtml(sessTok)}</span><span class="cache-tip-pct${sessCls}">${sessPct}%</span></div>`
      + `<div class="cache-tip-row"><span class="cache-tip-k">${escHtml(ui.cacheLatestLabel)}</span><span class="cache-tip-tok">${escHtml(lastTok)}</span><span class="cache-tip-pct${lastCls}">${lastAvail ? `${lastPct}%` : '--'}</span></div>`
      + modelsHtml;
  }

  function setCacheHover(zone: 'perch' | 'card' | ''): void {
    stage.classList.toggle('cache-hover-perch', zone === 'perch');
    stage.classList.toggle('cache-hover-card', zone === 'card');
  }

  let lastCacheUiSig = '';
  let lastCtxUiSig = '';
  let lastGroupsSig = '';

  function renderCacheUi(snap: TelemetrySnapshot): void {
    const ui = UI_STRINGS[currentLang];
    const cache = snap.context?.cache;
    const avail = Boolean(cache?.available);
    let cacheSig = `${currentLang}|${avail ? 1 : 0}`;
    const byModel = avail && cache && Array.isArray(cache.byModel) ? cache.byModel : [];
    if (avail && cache) {
      cacheSig += `|${cache.turnCount}|${cache.sessionCacheReadTokens}|${cache.sessionTotalInputTokens}|${cache.latestAvailable ? 1 : 0}|${cache.latestCacheReadTokens}|${cache.latestTotalInputTokens}|${cache.subagentCount || 0}`;
      for (let i = 0; i < byModel.length; i++) {
        const m = byModel[i];
        cacheSig += `|${m.model}:${m.turnCount}:${m.sessionCacheReadTokens}:${m.sessionTotalInputTokens}:${Math.round(m.latestHitPercent)}`;
      }
    }
    if (cacheSig === lastCacheUiSig) return;
    lastCacheUiSig = cacheSig;

    const health = resolveCacheHealth(cache);
    const sessPct = avail ? Math.max(0, Math.min(100, Math.round(cache!.sessionHitPercent))) : 0;
    const lastAvail = Boolean(avail && cache!.latestAvailable);
    const lastPct = lastAvail ? Math.max(0, Math.min(100, Math.round(cache!.latestHitPercent))) : 0;
    const lastMiss = Boolean(lastAvail && cache!.turnCount >= 2 && lastPct === 0);
    const lastWarn = Boolean(lastAvail && !lastMiss && cache!.latestHitRatio < 0.5);
    const barColor = health === 'low' ? '#FB7185' : health === 'warn' ? '#F6C177' : '#34D399';
    const tipHtml = buildCacheTipHtml(cache);
    perchCacheTip.innerHTML = tipHtml;
    hcCacheTip.innerHTML = tipHtml;

    // Perch 3rd cell (exact 192px symmetrical triad)
    dotCache.className = 'q-dot ' + (health === 'none' ? 'dim' : health);
    numCache.textContent = avail ? `${sessPct}%` : '--';
    numCache.classList.toggle('low', health === 'low');
    barCache.style.width = `${sessPct}%`;
    barCache.style.background = barColor;
    tickCacheLast.style.left = `${lastPct}%`;
    tickCacheLast.className = 'q-tick' + (lastAvail ? ' show' : '') + (lastMiss ? ' low' : lastWarn ? ' warn' : '');

    // Hover detail card cache row + bar + per-model breakdown
    if (!avail || !cache) {
      hcCacheLast.textContent = '';
      hcCacheLast.className = 'hc-cache-last dim';
      hcCacheVal.textContent = ui.noData;
      hcCachePct.textContent = '--';
      hcCachePct.className = 'hc-sub hc-cache-pct dim';
      hcCacheBar.style.width = '0%';
      hcCacheBar.style.background = '#34D399';
      hcCacheTick.className = 'hc-bar-tick';
      hcCacheModels.innerHTML = '';
      hcCacheModels.classList.remove('show');
      hcCacheRow.removeAttribute('title');
      return;
    }

    const sessCachedStr = fmtTokens(cache.sessionCacheReadTokens);
    const sessTotalStr = fmtTokens(cache.sessionTotalInputTokens);
    const lastCachedStr = fmtTokens(cache.latestCacheReadTokens);
    const lastTotalStr = fmtTokens(cache.latestTotalInputTokens);
    hcCacheLast.textContent = lastAvail
      ? `· ${ui.cacheLastPrefix} ${lastPct}%`
      : `· ${ui.cacheLastPrefix} --`;
    hcCacheLast.className = 'hc-cache-last' + (!lastAvail ? ' dim' : lastMiss ? ' low' : lastWarn ? ' warn' : '');
    hcCacheVal.textContent = `${sessCachedStr} / ${sessTotalStr}`;
    hcCachePct.textContent = `${sessPct}%`;
    hcCachePct.className = 'hc-sub hc-cache-pct' + (health === 'low' ? ' low' : health === 'warn' ? ' warn' : '');
    hcCacheBar.style.width = `${sessPct}%`;
    hcCacheBar.style.background = barColor;
    hcCacheTick.style.left = `${lastPct}%`;
    hcCacheTick.className = 'hc-bar-tick' + (lastAvail ? ' show' : '') + (lastMiss ? ' low' : lastWarn ? ' warn' : '');
    if (byModel.length > 0) {
      hcCacheModels.innerHTML = byModel.map((m) => {
        const mpct = Math.max(0, Math.min(100, Math.round(m.sessionHitPercent)));
        const mTier = cacheRateTier(m.sessionHitRatio, m.turnCount, false);
        return `<div class="hc-cm-row" title="${escHtml(m.model)}">`
          + `<span class="hc-cm-dot" style="background:${modelDotColor(m)};"></span>`
          + `<span class="hc-cm-id">${escHtml(m.model)}</span>`
          + `<span class="hc-cm-calls">${escHtml(ui.cacheModelCallsShortFmt(m.turnCount))}</span>`
          + `<span class="hc-cm-pct${mTier ? ` ${mTier}` : ''}">${mpct}%</span>`
          + `</div>`;
      }).join('');
      hcCacheModels.classList.add('show');
    } else {
      hcCacheModels.innerHTML = '';
      hcCacheModels.classList.remove('show');
    }
    hcCacheRow.removeAttribute('title');
    void lastCachedStr;
    void lastTotalStr;
  }

  function renderGroupsFromSnap(snap: TelemetrySnapshot): void {
    const ui = UI_STRINGS[currentLang];
    const ctx = snap.context;
    const ctxRatio = ctx?.available ? Math.max(0, Math.min(1, ctx.usedRatio)) : 0;
    const ctxPctInt = Math.round(ctxRatio * 100);
    const ctxModelName = snap.modelShort || (snap.quota?.groupName ? shortGroupTitle(snap.quota.groupName) : '');
    const ctxSig = `${currentLang}|${ctx?.available ? 1 : 0}|${ctx?.usedTokens || 0}|${ctx?.limitTokens || 0}|${ctxPctInt}|${ctxModelName}`;
    if (ctxSig !== lastCtxUiSig) {
      lastCtxUiSig = ctxSig;
      const ctxHex = ctxRatio >= 0.9 ? '#F472B6' : ctxRatio >= 0.75 ? '#F6C177' : '#8B7CFF';
      hcCtxModel.textContent = ctxModelName ? `· ${ctxModelName}` : '';
      hcCtxVal.textContent = ctx?.available ? `${fmtTokens(ctx.usedTokens)} / ${fmtTokens(ctx.limitTokens)}` : ui.noData;
      hcCtxPct.textContent = ctx?.available ? `${ctxPctInt}%` : '--';
      hcCtxBar.style.width = `${ctxPctInt}%`;
      hcCtxBar.style.background = ctxHex;
    }
    renderCacheUi(snap);

    const rawGroups = snap.quota?.allGroups && snap.quota.allGroups.length > 0
      ? snap.quota.allGroups
      : (snap.quota?.available
          ? [{ name: snap.quota.groupName || 'Quota', buckets: { '5h': snap.quota.fiveHour, weekly: snap.quota.weekly } }]
          : []);
    let groupsSig = `${currentLang}|${snap.quota?.groupName || ''}|${rawGroups.length}`;
    for (let i = 0; i < rawGroups.length; i++) {
      const g = rawGroups[i];
      const b5 = g.buckets?.['5h'];
      const bw = g.buckets?.weekly;
      groupsSig += `|${g.name}:${b5?.available ? b5.remainingPercent : -1}:${b5?.resetTime || ''}:${b5?.resetText || ''}:${bw?.available ? bw.remainingPercent : -1}:${bw?.resetTime || ''}:${bw?.resetText || ''}`;
    }
    let groupsChanged = false;
    if (groupsSig !== lastGroupsSig) {
      lastGroupsSig = groupsSig;
      groupsChanged = true;
      if (rawGroups.length === 0) {
        hcGroups.innerHTML = `<div class="hc-g-row"><span class="g-lbl">--</span><span class="g-pct">--</span><span class="g-rst">${escHtml(ui.noQuotaData)}</span></div>`;
      } else {
        hcGroups.innerHTML = rawGroups
          .map((g) => {
            const isCur = g.name === snap.quota?.groupName;
            const b5 = g.buckets?.['5h'];
            const bw = g.buckets?.weekly;
            const b5Pct = b5?.available ? `${b5.remainingPercent}%` : '--';
            const b5Low = Boolean(b5?.available && b5.remainingFraction < 0.25);
            const bwPct = bw?.available ? `${bw.remainingPercent}%` : '--';
            const bwLow = Boolean(bw?.available && bw.remainingPercent <= 10);
            return `<div class="hc-group-box${isCur ? ' active-group' : ''}">
              <div class="hc-g-head">
                <span><i class="hc-g-dot" style="background:${groupDotColor(g.name)}"></i>${escHtml(shortGroupTitle(g.name))}</span>
                <span class="hc-sub">${isCur ? escHtml(ui.activeTag) : ''}</span>
              </div>
              <div class="hc-g-row">
                <span class="g-lbl">5h</span>
                <span class="g-pct${b5Low ? ' low' : ''}">${b5Pct}</span>
                <span class="g-rst" data-reset-iso="${escHtml(b5?.resetTime || '')}" data-reset-fallback="${escHtml(b5?.resetText || '')}">--</span>
              </div>
              <div class="hc-g-row">
                <span class="g-lbl">${escHtml(ui.wkShort)}</span>
                <span class="g-pct${bwLow ? ' low' : ''}">${bwPct}</span>
                <span class="g-rst" data-reset-iso="${escHtml(bw?.resetTime || '')}" data-reset-fallback="${escHtml(bw?.resetText || '')}">--</span>
              </div>
            </div>`;
          })
          .join('');
      }
    }
    if (groupsChanged || cardOpen) updateCountdowns();
  }

  let lastPerchAuraSig = '';
  let lastPerchQuotaSig = '';
  let lastHcSourceText = '';

  function update(snap: TelemetrySnapshot, previewMood?: PetMood | null, overrideBubble?: string | null): void {
    lastSnap = snap;
    if (snap.profile?.lang && Date.now() >= localLangOverrideUntil) {
      const incoming = normalizeLang(snap.profile.lang);
      if (incoming !== currentLang) {
        currentLang = incoming;
        applyLangUi();
      }
    }
    const mood: PetMood =
      previewMood && previewMood in MOOD_LABELS
        ? previewMood
        : snap.mood in MOOD_LABELS
          ? snap.mood
          : 'idle';

    const targetPersona = overridePersona ?? inferPersonaId(snap.modelName, snap.personaId);
    const nextPreviewMode = Boolean(previewMood || overrideBubble);
    const nextConvId = String(snap.activeConversationId || '');
    const switchedConversation = !nextPreviewMode && Boolean(lastLiveConvId && nextConvId && nextConvId !== lastLiveConvId);

    if (switchedConversation) {
      if (interactBubbleTimer !== null) {
        window.clearTimeout(interactBubbleTimer);
        interactBubbleTimer = null;
      }
      interactBubbleText = '';
      interactBubbleUntil = 0;
      if (interactRestoreTimer !== null) {
        window.clearTimeout(interactRestoreTimer);
        interactRestoreTimer = null;
      }
      if (summonGateTimer !== null) {
        window.clearTimeout(summonGateTimer);
        summonGateTimer = null;
      }
      summonGen += 1;
      pendingSpawnQueue.length = 0;
      stopHandoffMorph();
      pendingLiveHandoff = null;
      activeBubbleSlotKey = '';
      clearPendingTransition();
      clearSettleTimer();
    }

    const nextBubble = overrideBubble
      ? overrideBubble
      : previewMood
        ? localizedBubbleForMood(previewMood, MOOD_LABELS[previewMood].bubble, '', targetPersona, false, nextConvId)
        : hasLiveQuotaAlert(mood, snap, false)
          ? (snap.alerts.quotaLow
            ? UI_STRINGS[currentLang].quotaWarnFmt(snap.alerts.quotaMessage || '', isClaudePersona(targetPersona))
            : snap.alerts.contextMessage)
          : ACTIVE_BUBBLE_MOODS.has(mood)
            ? localizedBubbleForMood(mood, snap.bubble || MOOD_LABELS[mood].bubble, snap.toolName || '', targetPersona, false, nextConvId)
            : '';

    if (
      typeof snap.profile?.showBubble === 'boolean' &&
      Date.now() >= localBubbleOverrideUntil &&
      snap.profile.showBubble !== showBubble
    ) {
      setShowBubble(snap.profile.showBubble, { fromHost: true, silent: true });
    }
    if (
      typeof snap.profile?.alwaysOnTop === 'boolean' &&
      Date.now() >= localTopOverrideUntil &&
      snap.profile.alwaysOnTop !== alwaysOnTop
    ) {
      setAlwaysOnTop(snap.profile.alwaysOnTop, { fromHost: true, silent: true });
    }

    // Eagerly warm-load Commander and today's holiday outfit packs in Orchestrator sessions so role switches are instant
    if (snap.orchestrator?.enabled) {
      void ensureFestivalPack('commander');
      const todayFest = snap.festival?.detectedToday;
      if (todayFest && todayFest !== 'normal' && todayFest !== 'commander') {
        void ensureFestivalPack(todayFest);
      }
    }

    const prevFestivalBeforeUpdate = currentFestival;
    const prevRole = lastLiveOrchRole;
    const prevMoodBeforeUpdate = lastMood;
    const prevPersona = lastLivePersona || currentPersona;
    const prevPackBeforeUpdate = getSpritesFor(prevPersona, prevFestivalBeforeUpdate);
    const prevIdleBeforeUpdate =
      prevPackBeforeUpdate.idle_open || prevPackBeforeUpdate.greet || prevPackBeforeUpdate.wink || lastLiveRenderedSrc || currentFrameSrc || SPRITES.wink;
    const nextRole = snap.orchestrator?.role || '';
    const autoRoleFlip = !nextPreviewMode
      && !switchedConversation
      && Boolean(snap.orchestrator?.enabled)
      && ((prevRole === 'commander' && nextRole === 'executor') || (prevRole === 'executor' && nextRole === 'commander'));
    if (!nextPreviewMode && !switchedConversation && (mood === 'handoff_commander' || mood === 'handoff_executor' || autoRoleFlip)) {
      const dir: 'to-commander' | 'to-executor' =
        mood === 'handoff_commander' || nextRole === 'commander' ? 'to-commander' : 'to-executor';
      const targetHandoffMood: PetMood = dir === 'to-commander' ? 'handoff_commander' : 'handoff_executor';
      const sameHandoffActive = lastMood === targetHandoffMood && !autoRoleFlip;
      if (!sameHandoffActive) {
        if (!pendingLiveHandoff) {
          pendingLiveHandoff = {
            fromSrc: prevIdleBeforeUpdate,
            fromPersona: prevPersona,
            fromFestival: prevFestivalBeforeUpdate,
            dir,
            modelPending: Boolean(snap.orchestrator?.modelPending),
          };
        } else {
          pendingLiveHandoff.dir = dir;
          pendingLiveHandoff.modelPending = Boolean(snap.orchestrator?.modelPending);
        }
      }
    } else if (pendingLiveHandoff && !snap.orchestrator?.modelPending) {
      pendingLiveHandoff.modelPending = false;
    }

    let festivalChangedSync = false;
    if (snap.festival && Date.now() >= localOutfitOverrideUntil) {
      const mode = (snap.festival.outfitMode || 'auto') as OutfitMode;
      currentOutfitMode = mode;
      applyWardrobeUi(mode);
      const fid = (snap.festival.activeFestival || 'normal') as FestivalId;
      if (fid !== currentFestival) {
        // Apply synchronously when cached (or 'normal') so handoff/pose immediately uses the right outfit!
        if (applyFestivalSyncIfReady(fid, mode, false)) {
          festivalChangedSync = true;
        } else {
          void setFestival(fid, mode);
        }
      } else {
        desiredFestival = fid;
      }
    }

    let personaChanged = false;
    if (targetPersona !== currentPersona) {
      personaChanged = true;
      switchPersonaIfNeeded(targetPersona, snap, false);
    } else {
      applyPersonaUi(targetPersona);
    }

    if (handoffRaf !== null && activeHandoffTarget && !snap.orchestrator?.modelPending) {
      activeHandoffTarget.modelPending = false;
    }

    if (autoRoleFlip && mood !== 'handoff_commander' && mood !== 'handoff_executor' && pendingLiveHandoff) {
      const dir = pendingLiveHandoff.dir;
      const hMood: PetMood = dir === 'to-commander' ? 'handoff_commander' : 'handoff_executor';
      applyMoodTransition(hMood, snap, localizedBubbleForMood(hMood, '', '', targetPersona, false, nextConvId), false, switchedConversation);
    } else {
      applyMoodTransition(mood, snap, nextBubble, nextPreviewMode, switchedConversation);
    }

    if (
      (festivalChangedSync || personaChanged)
      && lastMood
      && lastMood === prevMoodBeforeUpdate
      && !collapsed
      && handoffRaf === null
      && pendingLiveHandoff === null
    ) {
      if (personaChanged && !overrideBubble && ACTIVE_BUBBLE_MOODS.has(lastMood as PetMood)) {
        lastCustomBaseBubble = localizedBubbleForMood(lastMood as PetMood, '', snap.toolName || '', targetPersona, false, nextConvId);
        applyBubble(lastMood as PetMood);
      }
      applyStatePose(lastMood as PetMood, snap);
    }

    if (!nextPreviewMode) {
      lastLiveOrchRole = snap.orchestrator?.role || '';
      if (nextConvId) lastLiveConvId = nextConvId;
      const livePack = getSpritesFor(currentPersona, currentFestival);
      lastLiveRenderedSrc = livePack.idle_open || livePack.greet || livePack.wink || currentFrameSrc;
      lastLivePersona = currentPersona;
    }

    // Zero-polling local settle timer (only reschedule immediately if no deferred transition is queued)
    if (!pendingTransition && lastMood) {
      scheduleSettleAfter(snap, lastMood as PetMood);
    }

    // Context top aura bar (hcCtx* detail rows are updated inside renderGroupsFromSnap)
    const ctx = snap.context;
    const ctxRatio = ctx?.available ? Math.max(0, Math.min(1, ctx.usedRatio)) : 0;
    const ctxPctInt = Math.round(ctxRatio * 100);
    const ctxColor = ctxRatio >= 0.9 ? '#F472B6' : ctxRatio >= 0.75 ? '#F6C177' : 'linear-gradient(90deg, #8B7CFF, #60A5FA)';
    const auraSig = `${ctxPctInt}|${ctxColor}`;
    if (auraSig !== lastPerchAuraSig) {
      lastPerchAuraSig = auraSig;
      ctxAuraFill.style.width = `${ctxPctInt}%`;
      ctxAuraFill.style.background = ctxColor;
    }

    // 5-hour & weekly quota cells on Frosted Starlight Perch
    const five = snap.quota?.fiveHour;
    const fiveAvail = Boolean(five?.available);
    const fivePct = fiveAvail ? five.remainingPercent : 0;
    const low5h = fiveAvail && five.remainingFraction < 0.25;
    const wk = snap.quota?.weekly;
    const wkAvail = Boolean(wk?.available);
    const wkPct = wkAvail ? wk.remainingPercent : 0;
    const lowWk = wkAvail && wkPct <= 10;
    const perchQuotaSig = `${fiveAvail ? 1 : 0}|${fivePct}|${low5h ? 1 : 0}|${wkAvail ? 1 : 0}|${wkPct}|${lowWk ? 1 : 0}`;
    if (perchQuotaSig !== lastPerchQuotaSig) {
      lastPerchQuotaSig = perchQuotaSig;
      num5h.textContent = fiveAvail ? `${fivePct}%` : '--';
      num5h.classList.toggle('low', low5h);
      dot5h.className = 'q-dot ' + (low5h ? 'low' : 'gold');
      bar5h.style.width = `${fivePct}%`;
      bar5h.style.background = low5h ? '#FB7185' : '#F6C177';

      numWk.textContent = wkAvail ? `${wkPct}%` : '--';
      numWk.classList.toggle('low', lowWk);
      dotWk.className = 'q-dot ' + (lowWk ? 'low' : 'blue');
      barWk.style.width = `${wkPct}%`;
      barWk.style.background = lowWk ? '#FB7185' : 'linear-gradient(90deg, #60A5FA, #8B7CFF)';
    }

    renderGroupsFromSnap(snap);

    // Render concurrent subagent shadow clones + one-shot TTL auto-clear (zero polling)
    if (cloneExpireTimer !== null) {
      window.clearTimeout(cloneExpireTimer);
      cloneExpireTimer = null;
    }
    if (previewClones) {
      renderClones(PREVIEW_CLONES, PREVIEW_CLONES.length);
    } else {
      const liveSubs = snap.subagents || [];
      renderClones(liveSubs, snap.subagentCount || liveSubs.length, switchedConversation);
      if (liveSubs.length > 0) {
        const minTtl = Math.min(...liveSubs.map((s) => Number(s.ttlRemainingSeconds || 90)));
        cloneExpireTimer = window.setTimeout(() => {
          cloneExpireTimer = null;
          if (!previewClones) renderClones([], 0);
        }, Math.max(1000, Math.round(minTtl * 1000)));
      }
    }

    if (previewBgTasks || (previewMood === 'bg_tasks' && (snap.bgTaskCount || 0) === 0)) {
      renderBgTasks(PREVIEW_BG_TASKS, PREVIEW_BG_TASKS.length);
    } else {
      const liveBg = snap.bgTasks || [];
      renderBgTasks(liveBg, snap.bgTaskCount || liveBg.length, switchedConversation);
    }

    const goalActive = Boolean(snap.goalMode?.active || previewMood === 'goal');
    stage.classList.toggle('has-goal', goalActive);
    if (goalActive) {
      goalModePill.textContent = currentLang === 'zh' ? '🎯 目标模式' : '🎯 Goal';
      goalModePill.classList.add('show');
    } else {
      goalModePill.classList.remove('show');
    }

    if (snap.profile && Date.now() >= localInteractSyncUntil) {
      if (typeof snap.profile.affection === 'number') localAffection = snap.profile.affection;
      if (typeof snap.profile.pats === 'number') localPats = snap.profile.pats;
      if (typeof snap.profile.plays === 'number') localPlays = snap.profile.plays;
      renderAffectionUi();
    }

    orbDot.classList.toggle('show', low5h || lowWk || Boolean(snap.alerts?.contextHigh));
    const nextSourceText = `${ctx?.available ? 'transcript' : 'no-ctx'} · ${snap.quota?.available ? 'agy usage' : 'offline'}`;
    if (nextSourceText !== lastHcSourceText) {
      lastHcSourceText = nextSourceText;
      hcSource.textContent = nextSourceText;
    }
  }

  let lastCardBelow = false;
  let lastBubbleBelow = false;
  let lastCardShiftX = 0;
  let lastTipAbove = false;
  function setEdgeLayout(cardBelow: boolean, bubbleBelow: boolean, cardShiftX: number, tipAbove = false): void {
    const sx = Math.round(cardShiftX);
    const ta = Boolean(tipAbove);
    const changed = cardBelow !== lastCardBelow || bubbleBelow !== lastBubbleBelow || sx !== lastCardShiftX || ta !== lastTipAbove;
    lastCardBelow = cardBelow;
    lastBubbleBelow = bubbleBelow;
    lastCardShiftX = sx;
    lastTipAbove = ta;
    stage.classList.toggle('card-below', cardBelow);
    stage.classList.toggle('bubble-below', bubbleBelow);
    stage.classList.toggle('tip-above', ta);
    stage.classList.toggle('wheel-inward', sx < -16);
    stage.style.setProperty('--card-shift-x', `${sx}px`);
    if (changed) notifyLayoutChange();
  }

  applyPersonaTemperament(currentPersona);
  stage.dataset.persona = currentPersona;
  applyLangUi();

  return {
    root: stage,
    anchor,
    perch,
    buddy: buddyBtn,
    orb,
    update,
    setCollapsed,
    setTheme,
    isCollapsed: () => collapsed,
    toggleCard,
    setCardOpen,
    isCardOpen: () => cardOpen,
    setShowBubble,
    cycleBubble: () => cycleBubble(true),
    playIdleDuet: playIdleDuetNow,
    isBubbleVisible: () => showBubble,
    setLang,
    getLang: () => currentLang,
    setDragging,
    setAlwaysOnTop,
    isAlwaysOnTop: () => alwaysOnTop,
    setPersonaOverride,
    setClonePreview,
    isClonePreview: () => previewClones,
    getExpectedCloneSlotCount: () => Math.min(8, activeCloneDom.size + pendingSpawnQueue.length),
    setBgPreview,
    isBgPreview: () => previewBgTasks,
    setPaused,
    setFestival,
    getFestival: () => currentFestival,
    setEdgeLayout,
    setCacheHover,
    handleExternalActorHover,
    closeBuddyWheel,
    isBuddyWheelOpen: () => wheelOpen,
    triggerPetInteraction,
    getFpsMetrics: () => ({ renderedFrames: fpsRenderedFrames, mode: activeRenderMode, stripCols: activeStripCols }),
  };
}
