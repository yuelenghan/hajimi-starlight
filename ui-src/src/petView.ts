import { PERSONA_SPRITES, SPRITES } from './sprites.generated';
import {
  DEFAULT_LANG,
  FESTIVAL_I18N,
  MOOD_I18N,
  CLAUDE_BUBBLES_I18N,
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
    idleStrollMinMs: 9500, sleepDurSec: 4.4, thinkBubble: '努力动脑中… 💦',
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
  };
  personaId?: PersonaId;
  persona?: { id: string; name: string; subtitle: string; accent: string; accent2: string };
  activeConversationId?: string;
  activeSessionTitle?: string;
  pinnedConversationId?: string;
  subagents?: SubagentClone[];
  subagentCount?: number;
  bgTasks?: BackgroundTaskItem[];
  bgTaskCount?: number;
  sessions?: Array<{
    conversationId: string;
    shortId: string;
    title?: string;
    workspaceName?: string;
    effectiveState: string;
    actionLabel: string;
    model: string;
    modelShort: string;
    groupType: string;
    personaId?: PersonaId;
    usedTokens: number;
    limitTokens: number;
    usedRatio: number;
    usedPercent: number;
    contextAvailable: boolean;
    ageSeconds: number;
    isActive: boolean;
    isPinned: boolean;
  }>;
  updatedAt: number;
  serverNow: number;
  ageSeconds: number;
  settleState?: string;
  settleAfterSeconds?: number;
  toolCount: number;
  history: Array<{ ts: number; state: string; event: string; toolName: string; actionLabel?: string; bubble: string }>;
  profile: { affection: number; pats: number; treats: number; plays: number; showBubble?: boolean; alwaysOnTop?: boolean; pinnedConversationId?: string; outfitMode?: OutfitMode; lang?: Lang };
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
    limitTokens: number;
    usedRatio: number;
    model: string;
    source: string;
    isReferenceLimit: boolean;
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
  drawing: { label: '画图中', color: '#F472B6', bubble: '' },
  bg_tasks: { label: '后台任务', color: '#38BDF8', bubble: '后台任务运行中 ⚙️' },
  handoff_commander: { label: '移交指挥官', color: '#F6C177', bubble: '交接给指挥官规划 🎖️' },
  handoff_executor: { label: '移交执行者', color: '#38BDF8', bubble: '交接给执行者冲刺 ⚡' },
  happy: { label: '完成一步', color: '#6EE7B7', bubble: '这一步完成了 ✦' },
  error: { label: '出错了', color: '#FB7185', bubble: '执行出错了 💦' },
  surprised: { label: '已停止', color: '#F472B6', bubble: '已手动停止 🐾' },
  celebrate: { label: '全部完成', color: '#F6C177', bubble: '任务全部完成 🎉' },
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
  drawing: '',
  bg_tasks: '后台任务运行中 ✳',
  handoff_commander: '交接给指挥官规划 ✳',
  handoff_executor: '交接给执行者冲刺 ✳',
  happy: '这一步完成了 ✳',
  error: '执行出错了 💦',
  surprised: '已手动停止 ✳',
  celebrate: '任务全部完成 ✳',
  quota_warn: '剩余额度偏低，注意节省…',
  sleepy: '空闲打盹中 Zzz',
};

const MIN_ACTION_MS = 250;
const COMPACT_HOLD_MS = 1200;
const PASSIVE_MOODS = new Set<PetMood>(['idle', 'sleepy', 'quota_warn']);
const PREEMPTIVE_MOODS = new Set<PetMood>(['thinking', 'coding', 'reading', 'running', 'drawing', 'exploring', 'compacting', 'summoning', 'handoff_commander', 'handoff_executor', 'error', 'surprised']);

const ACTIVE_RUN_MOODS = new Set<PetMood>(['exploring']);
const ACTIVE_BUBBLE_MOODS = new Set<PetMood>([
  'greet', 'thinking', 'reading', 'coding', 'running', 'exploring',
  'working', 'compacting', 'summoning', 'bg_tasks', 'handoff_commander', 'handoff_executor',
  'happy', 'error', 'surprised', 'celebrate', 'quota_warn',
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

  /* Restraint speech pill — hidden peacefully when calm idle or sleepy */
  .pet-bubble {
    position: absolute;
    bottom: 150px;
    left: 50%;
    transform: translateX(-50%) translateY(7px) scale(0.84);
    max-width: 222px;
    padding: 3px 10px;
    border-radius: 999px;
    background: rgba(20, 22, 44, 0.86);
    border: 1px solid var(--p-border);
    color: #E8EAF6;
    font-size: 10.5px;
    font-weight: 500;
    line-height: 1.35;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    box-shadow: 0 6px 16px rgba(6, 7, 18, 0.42);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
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
  .pet-stage:not(.collapsed).has-bg-tasks .pet-bubble {
    bottom: 175px;
  }
  .pet-stage:not(.collapsed).has-bg-elevated .pet-bubble {
    bottom: 224px;
  }
  .pet-stage:not(.collapsed).has-bg-elevated.has-bg-tall .pet-bubble {
    bottom: 266px;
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
    background: rgba(255, 255, 255, 0.9);
    border-color: rgba(109, 92, 231, 0.28);
    color: #1E2242;
    box-shadow: 0 6px 16px rgba(60, 65, 110, 0.14);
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
    0%   { transform: scale(1, 1); }
    30%  { transform: scale(1.02, 0.98); }
    65%  { transform: scale(1.01, 0.99); }
    100% { transform: scale(1, 1); }
  }
  .pet-touch-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: visible;
    z-index: 12;
  }
  .touch-ripple {
    position: absolute;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 2px solid rgba(246, 193, 119, 0.92);
    box-shadow: 0 0 10px rgba(139, 124, 255, 0.8);
    transform: translate(-50%, -50%) scale(0.3);
    opacity: 0.95;
    animation: hjTouchRipple 0.52s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    pointer-events: none;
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
    width: 58px;
    height: 11px;
    margin-left: -29px;
    border-radius: 50%;
    background: radial-gradient(ellipse at center, rgba(10, 12, 28, 0.50) 0%, rgba(10, 12, 28, 0.16) 60%, transparent 100%);
    pointer-events: none;
    z-index: 2;
    will-change: transform, opacity;
  }
  .pet-stage[data-theme="light"] .pet-shadow {
    background: radial-gradient(ellipse at center, rgba(70, 76, 128, 0.28) 0%, rgba(70, 76, 128, 0.08) 60%, transparent 100%);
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
  .pet-stage[data-theme="dark"] .pet-anchor::before {
    background: radial-gradient(circle, color-mix(in srgb, var(--p-accent) 22%, transparent) 0%, color-mix(in srgb, var(--p-accent2) 8%, transparent) 44%, transparent 70%);
    opacity: 0.78;
  }
  .pet-stage[data-theme="light"] .pet-anchor::before {
    background: radial-gradient(circle, rgba(255, 255, 255, 0.50) 0%, color-mix(in srgb, var(--p-accent) 12%, transparent) 44%, transparent 70%);
    opacity: 0.72;
  }

  .pet-img {
    width: 128px;
    height: 128px;
    object-fit: contain;
    display: block;
    filter: brightness(0.89) contrast(1.07) saturate(1.06) drop-shadow(0 6px 11px color-mix(in srgb, var(--p-accent) 44%, rgba(4, 5, 16, 0.72)));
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
    transition: opacity 52ms linear;
  }
  .pet-img-prev.fading {
    opacity: 0.60;
    transition: none;
  }
  /* 60fps Retina 2x canvas renderer (pre-decoded optical-flow strips + sub-frame blending) */
  .pet-canvas {
    width: 128px;
    height: 128px;
    display: none;
    position: relative;
    z-index: 2;
    pointer-events: none;
    transform-origin: 50% 92%;
    backface-visibility: hidden;
    filter: drop-shadow(0 6px 10px rgba(8, 10, 26, 0.56));
    transition: filter 0.32s ease;
  }
  .pet-stage[data-theme="light"] .pet-canvas {
    filter: brightness(1.09) contrast(0.95) saturate(1.07) drop-shadow(0 5px 9px rgba(86, 92, 148, 0.24));
  }
  .pet-flip.use-canvas .pet-canvas {
    display: block;
  }
  .pet-flip.use-canvas .pet-img,
  .pet-flip.use-canvas .pet-img-prev {
    position: absolute;
    left: 0;
    top: 0;
    opacity: 0 !important;
    pointer-events: none;
  }
  /* Orchestrator handoff: 360° in-place spin transformation + starlight flash burst */
  .pet-actor.is-spinning {
    perspective: 480px;
  }
  .pet-flip.spin-glow {
    transform-style: preserve-3d;
  }
  .pet-stage[data-handoff-dir="to-commander"] .pet-flip.spin-glow .pet-img,
  .pet-stage[data-handoff-dir="to-commander"] .pet-flip.spin-glow .pet-canvas {
    filter: drop-shadow(0 0 18px rgba(246, 193, 119, 0.92)) brightness(calc(1 + var(--spin-flash, 0) * 0.55));
  }
  .pet-stage[data-handoff-dir="to-executor"] .pet-flip.spin-glow .pet-img,
  .pet-stage[data-handoff-dir="to-executor"] .pet-flip.spin-glow .pet-canvas {
    filter: drop-shadow(0 0 18px rgba(56, 189, 248, 0.95)) brightness(calc(1 + var(--spin-flash, 0) * 0.55));
  }
  .fx-handoff-flash {
    position: absolute;
    left: 50%;
    bottom: 24px;
    width: 112px;
    height: 112px;
    border-radius: 50%;
    transform: translateX(-50%) scale(0.2);
    opacity: 0;
    pointer-events: none;
    z-index: 9;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.95) 0%, rgba(246, 193, 119, 0.65) 38%, transparent 72%);
  }
  .pet-stage[data-handoff-dir="to-executor"] .fx-handoff-flash {
    background: radial-gradient(circle, rgba(255, 255, 255, 0.95) 0%, rgba(56, 189, 248, 0.68) 38%, transparent 72%);
  }
  .fx-handoff-flash.burst {
    animation: hjHandoffFlash 0.52s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  @keyframes hjHandoffFlash {
    0%   { opacity: 0; transform: translateX(-50%) scale(0.25); }
    24%  { opacity: 0.96; transform: translateX(-50%) scale(1.18); }
    100% { opacity: 0; transform: translateX(-50%) scale(1.85); }
  }
  .fx-handoff-aura {
    position: absolute;
    left: 50%;
    bottom: 8px;
    width: 148px;
    height: 138px;
    transform: translateX(-50%);
    opacity: 0;
    pointer-events: none;
    z-index: 1;
    filter: drop-shadow(0 0 8px rgba(196, 181, 253, 0.65));
  }
  .fx-handoff-aura .hf-ribbon {
    stroke-dasharray: 120 260;
    stroke-dashoffset: 0;
    opacity: 0.45;
  }
  .pet-stage[data-beat="handoff_commander"] .fx-handoff-aura,
  .pet-stage[data-beat="handoff_executor"] .fx-handoff-aura {
    opacity: 1;
  }
  .pet-stage[data-beat="handoff_commander"] .fx-handoff-aura .hf-ribbon,
  .pet-stage[data-beat="handoff_executor"] .fx-handoff-aura .hf-ribbon {
    animation: hjHandoffAura 1.8s linear infinite;
    transform-origin: 74px 72px;
  }
  .pet-stage[data-beat="handoff_commander"] .fx-handoff-aura .hf-ring {
    stroke: #F6C177;
    animation: hjOrbitSpin 3.2s linear infinite;
    transform-origin: 74px 72px;
  }
  .pet-stage[data-beat="handoff_executor"] .fx-handoff-aura .hf-ring {
    stroke: #38BDF8;
    animation: hjOrbitSpin 1.8s linear reverse infinite;
    transform-origin: 74px 72px;
  }
  @keyframes hjHandoffAura {
    from { stroke-dashoffset: 0; opacity: 0.38; }
    50%  { stroke-dashoffset: -190; opacity: 0.68; }
    to   { stroke-dashoffset: -380; opacity: 0.38; }
  }
  .pet-stage[data-theme="light"] .pet-img {
    filter: brightness(1.09) contrast(0.95) saturate(1.07) drop-shadow(0 5px 9px rgba(86, 92, 148, 0.24));
  }
  .pet-img.pose-blend {
    animation: hjPoseBlend 0.14s cubic-bezier(0.22, 1, 0.36, 1) 1;
  }
  @keyframes hjPoseBlend {
    from { opacity: 1; transform: none; }
    to   { opacity: 1; transform: none; }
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
    animation: hjCloneBob 2.8s ease-in-out 0.42s infinite;
  }
  .pet-clone.entering img {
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
    opacity: 0.90;
    filter: brightness(0.88) contrast(1.08) drop-shadow(0 0 8px var(--c-glow, rgba(139, 124, 255, 0.65)));
    transition: filter 0.32s ease;
    -webkit-user-drag: none;
  }
  .pet-stage[data-theme="light"] .pet-clone img {
    filter: brightness(1.08) contrast(0.96) saturate(1.06) drop-shadow(0 0 6px color-mix(in srgb, var(--c-color, #8B7CFF) 45%, transparent));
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
  .bg-task-pill {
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
  .clone-count-pill.show,
  .bg-task-pill.show {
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
    animation: hjOrbFloat 2.4s ease-in-out infinite;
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
    filter: drop-shadow(0 0 12px rgba(52, 211, 153, 0.92));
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
    filter: drop-shadow(0 0 6px var(--d-glow, rgba(56, 189, 248, 0.72)));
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
    position: absolute;
    left: 50%;
    bottom: 6px;
    width: 112px;
    height: 26px;
    margin-left: -56px;
    border-radius: 50%;
    border: 1.5px dashed rgba(56, 189, 248, 0.72);
    box-shadow: 0 0 16px rgba(56, 189, 248, 0.28), inset 0 0 10px rgba(246, 193, 119, 0.16);
    opacity: 0;
    transform: scale(0.55);
    pointer-events: none;
    z-index: 2;
    transition: opacity 0.32s ease, transform 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .pet-stage[data-persona="opus"] .pet-holo-ring,
  .pet-stage[data-persona="sonnet"] .pet-holo-ring {
    border-color: rgba(246, 193, 119, 0.76);
    box-shadow: 0 0 16px rgba(246, 193, 119, 0.26), inset 0 0 10px rgba(253, 164, 175, 0.14);
  }
  .pet-stage[data-beat="bg_tasks"] .pet-holo-ring,
  .pet-stage.has-bg-tasks .pet-holo-ring {
    opacity: 0.78;
    transform: scale(1);
    animation: hjHoloPulse 2.4s ease-in-out infinite;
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
    will-change: transform;
    transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease;
  }
  .pet-buddy-btn.is-following {
    transition: opacity 0.28s ease;
  }
  .pet-buddy-btn .bf-wrap {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: hjBuddyFloat 3.1s ease-in-out infinite;
    transform-origin: 50% 60%;
  }
  .pet-buddy-btn:hover .bf-wrap { transform: scale(1.12); }
  .pet-buddy-btn:active .bf-wrap { transform: scale(0.92); }
  .pet-buddy-svg {
    width: 34px;
    height: 34px;
    overflow: visible;
    pointer-events: none;
    filter: drop-shadow(0 0 7px rgba(246, 193, 119, 0.48));
    transition: filter 0.3s ease, transform 0.36s cubic-bezier(0.34, 1.4, 0.64, 1), opacity 0.3s ease;
  }
  .pet-stage[data-persona="opus"] .pet-buddy-svg,
  .pet-stage[data-persona="sonnet"] .pet-buddy-svg {
    filter: drop-shadow(0 0 8px rgba(232, 131, 107, 0.55));
  }
  .bf-body {
    stroke: #2A2550;
    stroke-width: 2.15;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .bf-eyes-happy, .bf-eyes-sleep, .bf-eyes-warn, .bf-sweat { opacity: 0; transition: opacity 0.16s ease; }
  .bf-eyes-normal { transform-origin: 24px 23.5px; animation: hjBfBlink 3.9s ease-in-out infinite; transition: opacity 0.16s ease; }
  .pet-buddy-btn.face-happy .bf-eyes-normal,
  .pet-buddy-btn.face-sleep .bf-eyes-normal,
  .pet-buddy-btn.face-warn .bf-eyes-normal { opacity: 0; }
  .pet-buddy-btn.face-happy .bf-eyes-happy { opacity: 1; }
  .pet-buddy-btn.face-sleep .bf-eyes-sleep { opacity: 1; }
  .pet-buddy-btn.face-warn .bf-eyes-warn,
  .pet-buddy-btn.face-warn .bf-sweat { opacity: 1; }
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

  /* Choreographed companion spots — always stay strictly OUTSIDE character's hand/laptop/slate zone (x >= +59px) */
  .pet-stage[data-beat="celebrate"] .pet-buddy-btn { transform: translate(-2px, -58px); }
  .pet-stage[data-beat="celebrate"] .bf-wrap { animation: hjBuddyCheer 0.68s ease-in-out infinite; }
  .pet-stage[data-beat="coding"] .pet-buddy-btn { transform: translate(4px, -6px); }
  .pet-stage[data-beat="coding"] .bf-wrap { animation: hjBuddyType 0.44s ease-in-out infinite; }
  .pet-stage[data-beat="sleepy"] .pet-buddy-btn { transform: translate(0px, 14px); }
  .pet-stage[data-beat="thinking"] .pet-buddy-btn { transform: translate(4px, -28px); }
  .pet-stage[data-beat="running"] .pet-buddy-btn { transform: translate(4px, -12px); }
  .pet-stage[data-beat="running"] .bf-wrap { animation: hjBuddyType 0.54s ease-in-out infinite; }
  .pet-stage[data-beat="bg_tasks"] .pet-buddy-btn { transform: translate(4px, -10px); }
  .pet-stage[data-beat="bg_tasks"] .bf-wrap { animation: hjBuddyType 0.62s ease-in-out infinite; }

  .buddy-ring {
    position: absolute;
    inset: 0;
    width: 40px;
    height: 40px;
    pointer-events: none;
    opacity: 0.24;
    transition: opacity 0.22s ease;
  }
  .buddy-ring circle {
    stroke: #F6C177;
    transition: stroke 0.3s ease;
  }
  .pet-buddy-btn:hover .buddy-ring,
  .pet-buddy-btn.syncing .buddy-ring {
    opacity: 0.92;
    animation: hjOrbitSpin 5s linear infinite;
  }
  .pet-buddy-btn.is-jelly .buddy-ring { opacity: 0; }
  .pet-buddy-btn.is-jelly:hover .buddy-ring { opacity: 0.72; }
  .pet-buddy-btn.spinning .bf-wrap {
    animation: hjMagicSpin 0.65s cubic-bezier(0.22, 1, 0.36, 1) 1;
  }
  .pet-buddy-btn.bubble-muted .buddy-ring {
    opacity: 0.12;
  }
  .pet-buddy-btn.bubble-muted .pet-buddy-svg {
    opacity: 0.80;
  }

  /* State-synced magic halo colors */
  .pet-stage[data-mood="thinking"] .pet-buddy-svg { filter: drop-shadow(0 0 10px rgba(196, 167, 255, 0.85)); }
  .pet-stage[data-mood="thinking"] .buddy-ring circle { stroke: #C4A7FF; }
  .pet-stage[data-mood="coding"] .pet-buddy-svg { filter: drop-shadow(0 0 10px rgba(142, 234, 197, 0.82)); }
  .pet-stage[data-mood="coding"] .buddy-ring circle { stroke: #8EEAC5; }
  .pet-stage[data-mood="reading"] .pet-buddy-svg { filter: drop-shadow(0 0 10px rgba(96, 165, 250, 0.85)); }
  .pet-stage[data-mood="reading"] .buddy-ring circle { stroke: #60A5FA; }
  .pet-stage[data-mood="running"] .pet-buddy-svg,
  .pet-stage[data-mood="exploring"] .pet-buddy-svg,
  .pet-stage[data-mood="working"] .pet-buddy-svg { filter: drop-shadow(0 0 11px rgba(246, 193, 119, 0.92)); }
  .pet-stage[data-mood="running"] .buddy-ring circle { stroke: #F6C177; }
  .pet-stage[data-mood="celebrate"] .pet-buddy-svg,
  .pet-stage[data-mood="happy"] .pet-buddy-svg { filter: drop-shadow(0 0 12px rgba(246, 193, 119, 0.95)); }
  .pet-stage[data-mood="error"] .pet-buddy-svg,
  .pet-stage[data-mood="quota_warn"] .pet-buddy-svg {
    filter: drop-shadow(0 0 11px rgba(251, 113, 133, 0.9));
    animation: hjWarnPulse 1.6s ease-in-out infinite;
  }
  .pet-stage[data-mood="error"] .buddy-ring circle,
  .pet-stage[data-mood="quota_warn"] .buddy-ring circle { stroke: #FB7185; }
  .pet-stage[data-mood="sleepy"] .pet-buddy-btn { opacity: 0.78; }
  .pet-stage[data-mood="sleepy"] .bf-wrap { animation-duration: 5.2s; }
  .pet-stage[data-mood="sleepy"] .pet-buddy-svg { filter: drop-shadow(0 0 5px rgba(148, 156, 194, 0.45)); }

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
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(1) { animation: hjBurstTL 0.65s ease-out 1; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(2) { animation: hjBurstTR 0.65s ease-out 1; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(3) { animation: hjBurstBL 0.65s ease-out 1; }
  .pet-buddy-btn.burst .buddy-sparks i:nth-child(4) { animation: hjBurstBR 0.65s ease-out 1; }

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
    position: absolute;
    left: 50%;
    bottom: 4px;
    width: 108px;
    height: 28px;
    margin-left: -54px;
    border-radius: 50%;
    border: 1.5px solid color-mix(in srgb, var(--p-accent2) 82%, #38BDF8);
    box-shadow: 0 0 14px color-mix(in srgb, var(--p-accent) 62%, transparent), inset 0 0 10px color-mix(in srgb, var(--p-accent2) 34%, transparent);
    opacity: 0;
    backface-visibility: hidden;
    pointer-events: none;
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

  /* Mood-specific & visual-beat animations (temperament + speed scaled via CSS vars!) */
  .pet-stage[data-beat="idle-wink"] .pet-img, .pet-stage[data-beat="idle-wink"] .pet-canvas { animation: hjBreath var(--idle-dur, 3.4s) ease-in-out infinite; }
  .pet-stage[data-beat="idle-cheer"] .pet-actor { animation: hjGentleHop calc(var(--idle-dur, 3.4s) * 0.34) ease-in-out infinite; }
  .pet-stage[data-beat="idle-cheer"] .fx-star-1 { animation: hjSparkUp calc(var(--idle-dur, 3.4s) * 0.42) ease-out infinite; }
  .pet-stage[data-beat="idle-read"] .fx-star-1 { animation: hjSparkUp var(--read-dur, 1.45s) ease-out infinite; }

  .pet-stage[data-beat="greet"] .pet-img, .pet-stage[data-beat="greet"] .pet-canvas { animation: hjGreetSway calc(var(--idle-dur, 3.4s) * 0.5) ease-in-out infinite; }
  .pet-stage[data-beat="greet"] .fx-star-1 { animation: hjSparkUp calc(var(--idle-dur, 3.4s) * 0.55) ease-out infinite; }
  .pet-stage[data-beat="happy"] .pet-actor { animation: hjGentleHop calc(var(--bg-dur, 0.9s) * 1.2) ease-in-out 1; }
  .pet-stage[data-beat="happy"] .fx-star-1 { animation: hjSparkUp calc(var(--bg-dur, 0.9s) * 1.35) ease-out infinite; }
  /* Working shares steady grounded-table crank animation with running (zero flicker!) */

  .pet-stage[data-beat="coding"] .pet-img, .pet-stage[data-beat="coding"] .pet-canvas { animation: hjCodingFocus var(--code-beat, 1.4s) ease-in-out infinite; }
  .pet-stage[data-temperament="turbo"][data-beat="coding"] .pet-img, .pet-stage[data-temperament="turbo"][data-beat="coding"] .pet-canvas { animation: hjCodingOverdrive var(--code-beat, 0.5s) ease-in-out infinite; }
  .pet-stage[data-temperament="titan"][data-beat="coding"] .pet-img, .pet-stage[data-temperament="titan"][data-beat="coding"] .pet-canvas { animation: hjCodingSteady var(--code-beat, 1.9s) ease-in-out infinite; }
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

  /* Thinking: turbo = painful overheating brain struggle | sage = calm • • ? | titan = serene deep meditation */
  .pet-stage[data-beat="thinking"] .pet-img, .pet-stage[data-beat="thinking"] .pet-canvas { animation: hjThinkSway var(--think-dur, 2.8s) ease-in-out infinite; }
  .pet-stage[data-beat="thinking"] .fx-q { animation: hjFloatBob 1.7s ease-in-out infinite; opacity: 1; }
  .pet-stage[data-beat="thinking"] .fx-think-dot-1 { animation: hjThinkDot 1.7s ease-in-out 0.1s infinite; }
  .pet-stage[data-beat="thinking"] .fx-think-dot-2 { animation: hjThinkDot 1.7s ease-in-out 0.32s infinite; }

  .pet-stage[data-temperament="turbo"][data-beat="thinking"] .pet-img, .pet-stage[data-temperament="turbo"][data-beat="thinking"] .pet-canvas { animation: hjThinkStruggle var(--think-dur, 1.5s) ease-in-out infinite; }
  .pet-stage[data-temperament="turbo"][data-beat="thinking"] .fx-think-dot-1,
  .pet-stage[data-temperament="turbo"][data-beat="thinking"] .fx-think-dot-2 { opacity: 0 !important; animation: none; }
  .pet-stage[data-temperament="turbo"][data-beat="thinking"] .fx-q { color: #FB7185; text-shadow: 0 0 8px rgba(251, 113, 133, 0.72); animation: hjThinkQStress 0.95s ease-in-out infinite; }
  .pet-stage[data-temperament="turbo"][data-beat="thinking"] .fx-tangle { opacity: 1; animation: hjTangleSpin 1.45s linear infinite; }
  .pet-stage[data-temperament="turbo"][data-beat="thinking"] .fx-brain-steam-1 { animation: hjBrainSteam 1.25s ease-out infinite; }
  .pet-stage[data-temperament="turbo"][data-beat="thinking"] .fx-brain-steam-2 { animation: hjBrainSteam 1.25s ease-out 0.55s infinite; }
  .pet-stage[data-temperament="turbo"][data-beat="thinking"] .fx-sweat { opacity: 1; animation: hjSweatDrop 1.30s ease-in infinite; }

  .pet-stage[data-temperament="titan"][data-beat="thinking"] .pet-img, .pet-stage[data-temperament="titan"][data-beat="thinking"] .pet-canvas { animation: hjThinkDeep var(--think-dur, 4.6s) ease-in-out infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-meditate-halo { opacity: 0.92; animation: hjMeditateSpin 14s linear infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-deep-mote-1 { animation: hjDeepMote 3.2s ease-in-out infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-deep-mote-2 { animation: hjDeepMote 3.6s ease-in-out 1.4s infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-q { color: #F6C177; text-shadow: 0 0 10px rgba(246, 193, 119, 0.78); animation: hjFloatBob 3.4s ease-in-out infinite; }
  .pet-stage[data-temperament="titan"][data-beat="thinking"] .fx-think-dot { background: #F6C177; box-shadow: 0 0 8px rgba(246, 193, 119, 0.85); }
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
    position: absolute;
    left: 50%;
    bottom: 14px;
    width: 118px;
    height: 118px;
    margin-left: -59px;
    opacity: 0;
    pointer-events: none;
    z-index: 1;
    transition: opacity 0.45s ease;
    filter: drop-shadow(0 0 12px rgba(246, 193, 119, 0.35));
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
  .pet-stage[data-beat="reading"] .pet-img, .pet-stage[data-beat="reading"] .pet-canvas,
  .pet-stage[data-beat="idle-read"] .pet-img, .pet-stage[data-beat="idle-read"] .pet-canvas { animation: hjReadFocus var(--read-dur, 1.25s) ease-in-out infinite; }
  .pet-stage[data-temperament="turbo"][data-beat="reading"] .pet-img, .pet-stage[data-temperament="turbo"][data-beat="reading"] .pet-canvas,
  .pet-stage[data-temperament="turbo"][data-beat="idle-read"] .pet-img, .pet-stage[data-temperament="turbo"][data-beat="idle-read"] .pet-canvas { animation: hjReadFrantic var(--read-dur, 0.42s) ease-in-out infinite; }
  .pet-stage[data-temperament="titan"][data-beat="reading"] .pet-img, .pet-stage[data-temperament="titan"][data-beat="reading"] .pet-canvas,
  .pet-stage[data-temperament="titan"][data-beat="idle-read"] .pet-img, .pet-stage[data-temperament="titan"][data-beat="idle-read"] .pet-canvas { animation: hjReadDeep var(--read-dur, 2.25s) ease-in-out infinite; }
  .pet-stage[data-beat="reading"] .fx-star-1 { animation: hjSparkUp var(--read-dur, 1.25s) ease-out infinite; }

  /* Running Task: real Flow hand-drawn vintage hand-crank sewing machine (sew1/sew2) + gentle steam/sparks */
  .fx-crank-puff {
    position: absolute;
    left: calc(50% - 46px);
    bottom: 72px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 253, 245, 0.96), rgba(196, 224, 255, 0.65));
    border: 1px solid rgba(42, 37, 80, 0.22);
    opacity: 0;
    pointer-events: none;
    z-index: 7;
  }
  .fx-crank-puff-2 { left: calc(50% - 38px); bottom: 76px; width: 5.5px; height: 5.5px; }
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
  .pet-stage[data-beat="running"] .fx-crank-puff-1,
  .pet-stage[data-beat="working"] .fx-crank-puff-1 { animation: hjCrankPuff calc(var(--task-beat, 0.88s) * 1.4) ease-out infinite; }
  .pet-stage[data-beat="running"] .fx-crank-puff-2,
  .pet-stage[data-beat="working"] .fx-crank-puff-2 { animation: hjCrankPuff calc(var(--task-beat, 0.88s) * 1.4) ease-out calc(var(--task-beat, 0.88s) * 0.65) infinite; }
  .pet-stage[data-beat="running"] .fx-crank-spark,
  .pet-stage[data-beat="working"] .fx-crank-spark { animation: hjSparkUp calc(var(--task-beat, 0.88s) * 1.1) ease-out infinite; }
  .pet-stage[data-beat="running"] .pet-img, .pet-stage[data-beat="running"] .pet-canvas { animation: hjCrankPulse var(--task-beat, 0.88s) ease-in-out infinite; }
  .pet-stage[data-temperament="turbo"][data-beat="running"] .pet-img, .pet-stage[data-temperament="turbo"][data-beat="running"] .pet-canvas { animation: hjCrankFrantic var(--task-beat, 0.40s) ease-in-out infinite; }
  .pet-stage[data-temperament="titan"][data-beat="running"] .pet-img, .pet-stage[data-temperament="titan"][data-beat="running"] .pet-canvas { animation: hjCrankSteady var(--task-beat, 1.40s) ease-in-out infinite; }
  .pet-stage[data-beat="working"] .pet-img, .pet-stage[data-beat="working"] .pet-canvas { animation: hjCrankPulse calc(var(--task-beat, 0.88s) * 1.15) ease-in-out infinite; }

  /* Celebrate jump is now driven by phase-locked 60fps rAF startCelebrateJump (crouch -> push-off -> tucked jump -> land)! */
  .pet-stage[data-beat="celebrate"] .fx-star-1 { animation: hjSparkUp 1.15s ease-out infinite; }
  .pet-stage[data-beat="celebrate"] .fx-star-2 { animation: hjSparkUp 1.25s ease-out 0.35s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-1 { animation: hjStreakUp 0.95s ease-out 0.04s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-2 { animation: hjStreakUp 0.95s ease-out 0.16s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-3 { animation: hjStreakUp 0.95s ease-out 0.08s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-4 { animation: hjStreakUp 0.95s ease-out 0.22s infinite; }
  .pet-stage[data-beat="celebrate"] .fx-streak-5 { animation: hjStreakUp 0.95s ease-out 0.12s infinite; }

  .pet-stage[data-beat="error"] .pet-actor { animation: hjStartleOnce 0.42s ease-out 1, hjWorriedShiver var(--err-dur, 2.4s) ease-in-out 0.42s infinite; }
  .pet-stage[data-temperament="titan"][data-beat="error"] .pet-actor { animation: hjTitanFrown var(--err-dur, 3.4s) ease-in-out infinite; }
  .pet-stage[data-beat="error"] .fx-sweat { animation: hjSweatDrop calc(var(--err-dur, 2.4s) * 0.58) ease-in infinite; opacity: 1; }
  .pet-stage[data-beat="quota_warn"] .pet-img, .pet-stage[data-beat="quota_warn"] .pet-canvas { animation: hjSighBreath var(--idle-dur, 3.6s) ease-in-out infinite; }
  .pet-stage[data-beat="quota_warn"] .fx-sweat { animation: hjSweatDrop calc(var(--err-dur, 2.4s) * 0.95) ease-in infinite; opacity: 0.72; }

  .pet-stage[data-beat="sleepy"] .pet-img, .pet-stage[data-beat="sleepy"] .pet-canvas { animation: hjSleepNod var(--sleep-dur, 4.8s) ease-in-out infinite; }
  .pet-stage[data-beat="sleepy"] .fx-zzz-1 { animation: hjZzz calc(var(--sleep-dur, 4.8s) * 0.62) ease-in-out infinite; }
  .pet-stage[data-beat="sleepy"] .fx-zzz-2 { animation: hjZzz calc(var(--sleep-dur, 4.8s) * 0.62) ease-in-out calc(var(--sleep-dur, 4.8s) * 0.24) infinite; }

  .pet-stage[data-beat="compacting"] .pet-img, .pet-stage[data-beat="compacting"] .pet-canvas { animation: hjPackBob var(--compact-dur, 1.36s) ease-in-out infinite; }
  .pet-stage[data-beat="compacting"] .fx-pack-effort { animation: hjPackEffort var(--compact-dur, 1.36s) ease-out infinite; }
  .pet-stage[data-beat="compacting"] .fx-pack-snap { animation: hjPackSnap var(--compact-dur, 1.36s) ease-out infinite; }
  .pet-stage[data-beat="compacting"] .fx-pack-note { animation: hjPackNote var(--compact-dur, 1.36s) ease-out infinite; }
  .pet-stage[data-beat="compacting"] .buddy-ring circle { stroke: #F6C177; }
  .pet-stage[data-beat="compacting"] .pet-buddy-btn .buddy-ring { opacity: 0.78; }
  .pet-stage[data-beat="compacting"] .pet-buddy-svg { filter: drop-shadow(0 0 10px rgba(246, 193, 119, 0.85)); }

  .pet-stage[data-beat="summoning"] .pet-img, .pet-stage[data-beat="summoning"] .pet-canvas { animation: hjSealPulse calc(var(--summon-dur, 0.76s) * 0.9) ease-in-out infinite; }
  .pet-stage[data-beat="summoning"] .fx-seal-floor { animation: hjSealFloor calc(var(--summon-dur, 0.76s) * 2.0) ease-out infinite; }
  .pet-stage[data-beat="summoning"] .fx-poof-l { animation: hjNinjaPoofL calc(var(--summon-dur, 0.76s) * 2.0) cubic-bezier(0.16, 1, 0.3, 1) infinite; }
  .pet-stage[data-beat="summoning"] .fx-poof-r { animation: hjNinjaPoofR calc(var(--summon-dur, 0.76s) * 2.0) cubic-bezier(0.16, 1, 0.3, 1) 0.08s infinite; }
  .pet-stage[data-beat="summoning"] .fx-ghost-l { animation: hjGhostSplitL calc(var(--summon-dur, 0.76s) * 2.0) cubic-bezier(0.16, 1, 0.3, 1) infinite; }
  .pet-stage[data-beat="summoning"] .fx-ghost-r { animation: hjGhostSplitR calc(var(--summon-dur, 0.76s) * 2.0) cubic-bezier(0.16, 1, 0.3, 1) infinite; }
  .pet-stage[data-beat="summoning"] .pet-buddy-btn .buddy-ring { opacity: 0.96; animation: hjOrbitSpin calc(var(--summon-dur, 0.76s) * 2.2) linear infinite; }
  .pet-stage[data-beat="summoning"] .buddy-ring circle { stroke: #38BDF8; }
  .pet-stage[data-beat="summoning"] .pet-buddy-svg { filter: drop-shadow(0 0 12px rgba(56, 189, 248, 0.95)); }

  .pet-stage[data-beat="bg_tasks"] .pet-img, .pet-stage[data-beat="bg_tasks"] .pet-canvas { animation: hjConductPulse var(--bg-dur, 1.6s) ease-in-out infinite; }
  .pet-stage[data-beat="bg_tasks"] .fx-star-1 { animation: hjSparkUp calc(var(--bg-dur, 1.6s) * 1.1) ease-out infinite; }

  .pet-stage[data-beat="drawing"] .pet-img, .pet-stage[data-beat="drawing"] .pet-canvas { animation: hjCodingFocus var(--draw-dur, 1.2s) ease-in-out infinite; }
  .pet-stage[data-beat="drawing"] .fx-paint-arc { opacity: 1; }
  .pet-stage[data-beat="drawing"] .fx-paint-arc .draw-stroke { animation: hjPaintStroke var(--draw-dur, 1.2s) ease-in-out infinite; }
  .pet-stage[data-beat="drawing"] .fx-paint-dot-1 { animation: hjSparkUp calc(var(--draw-dur, 1.2s) * 1.1) ease-out infinite; }
  .pet-stage[data-beat="drawing"] .fx-paint-dot-2 { animation: hjSparkUp calc(var(--draw-dur, 1.2s) * 1.25) ease-out calc(var(--draw-dur, 1.2s) * 0.28) infinite; }
  .pet-stage[data-beat="drawing"] .fx-paint-dot-3 { animation: hjSparkUp calc(var(--draw-dur, 1.2s) * 1.15) ease-out calc(var(--draw-dur, 1.2s) * 0.56) infinite; }
  /* Nano Banana: floating 4-point star flies into her hand and morphs into the yellow banana brush! */
  .pet-stage[data-beat="drawing"] .pet-buddy-btn .pet-buddy-svg {
    transform: translate(-34px, 10px) scale(0.28) rotate(-35deg);
    opacity: 0.08;
    filter: drop-shadow(0 0 12px rgba(251, 188, 4, 0.95));
    transition: transform 0.36s cubic-bezier(0.34, 1.4, 0.64, 1), opacity 0.3s ease;
  }
  .pet-stage[data-beat="drawing"] .pet-buddy-btn .buddy-ring {
    opacity: 0.72;
    animation: hjOrbitSpin 5.5s linear infinite;
  }
  .pet-stage[data-beat="drawing"] .buddy-ring circle {
    stroke: #FBBC04;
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
    background: rgba(20, 22, 44, 0.82);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border: 1px solid var(--p-border);
    box-shadow: 0 8px 22px rgba(6, 7, 18, 0.45), 0 0 14px color-mix(in srgb, var(--p-glow) 35%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    display: grid;
    grid-template-columns: 1fr 1px 1fr;
    align-items: center;
    overflow: visible;
    z-index: 6;
    cursor: pointer;
    pointer-events: auto;
    transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.16s ease;
  }
  .perch:hover {
    border-color: color-mix(in srgb, var(--p-accent) 72%, #FFFFFF 22%);
    box-shadow: 0 10px 24px rgba(6, 7, 18, 0.52), 0 0 16px color-mix(in srgb, var(--p-accent) 45%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.14);
    transform: translateY(-0.5px);
  }
  .pet-stage.is-dragging .perch {
    cursor: grabbing;
    border-color: var(--p-accent2);
    box-shadow: 0 12px 28px rgba(6, 7, 18, 0.58), 0 0 20px color-mix(in srgb, var(--p-accent2) 60%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.18);
  }
  .pet-stage[data-theme="light"] .perch {
    background: color-mix(in srgb, var(--t-bg) 92%, rgba(255, 255, 255, 0.96));
    border-color: color-mix(in srgb, var(--t-primary) 34%, transparent);
    box-shadow: 0 8px 22px rgba(60, 65, 110, 0.16);
  }
  .pet-stage[data-theme="light"] .perch:hover {
    border-color: color-mix(in srgb, var(--t-primary) 72%, transparent);
    box-shadow: 0 10px 24px rgba(60, 65, 110, 0.22), 0 0 12px color-mix(in srgb, var(--t-primary) 28%, transparent);
  }
  .pet-stage[data-theme="dark"] .perch {
    background: color-mix(in srgb, var(--t-bg) 82%, rgba(20, 22, 44, 0.88));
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
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0 8px;
    font-size: 10.5px;
    font-variant-numeric: tabular-nums;
    color: #E8EAF6;
  }
  .pet-stage[data-theme="light"] .q-cell { color: #1E2242; }
  .q-dot {
    width: 5.5px;
    height: 5.5px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .q-dot.gold { background: #F6C177; box-shadow: 0 0 6px rgba(246, 193, 119, 0.7); }
  .q-dot.blue { background: #60A5FA; box-shadow: 0 0 6px rgba(96, 165, 250, 0.7); }
  .q-dot.low  { background: #FB7185; box-shadow: 0 0 8px rgba(251, 113, 133, 0.9); }
  .q-lbl { color: #949CC2; font-size: 9.5px; font-weight: 500; }
  .pet-stage[data-theme="light"] .q-lbl { color: #64748B; }
  .q-num { font-weight: 700; font-size: 11px; }
  .q-num.low { color: #FB7185; }
  .q-meter {
    position: absolute;
    left: 6px; right: 6px; bottom: 2px;
    height: 2px;
    border-radius: 999px;
    background: rgba(148, 156, 194, 0.14);
    overflow: hidden;
  }
  .q-meter > i {
    display: block;
    height: 100%;
    border-radius: 999px;
    transition: width 0.5s ease, background 0.3s ease;
  }

  /* Collapsed orb */
  .pet-orb {
    display: none;
    position: relative;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #2C3168, #14162D);
    border: 1.5px solid var(--p-accent2);
    box-shadow: 0 0 18px var(--p-glow), inset 0 0 10px rgba(246, 193, 119, 0.22);
    align-items: center;
    justify-content: center;
    color: #F6C177;
    font-size: 20px;
    cursor: grab;
    pointer-events: auto;
    animation: hjOrbPulse 2.8s ease-in-out infinite;
  }
  .pet-orb:active { cursor: grabbing; }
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
    animation: hjOrbPopIn 0.36s cubic-bezier(0.34, 1.56, 0.64, 1) 1, hjOrbPulse 2.8s ease-in-out 0.36s infinite;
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

  /* Frosted hover detail card (compact pet-matched width, zero-scroll) */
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
    background: rgba(20, 22, 44, 0.94);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(184, 174, 255, 0.36);
    box-shadow: 0 16px 36px rgba(6, 7, 18, 0.62);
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
  .hover-card::-webkit-scrollbar,
  .hc-sessions::-webkit-scrollbar { width: 4px; }
  .hover-card::-webkit-scrollbar-track,
  .hc-sessions::-webkit-scrollbar-track { background: transparent; }
  .hover-card::-webkit-scrollbar-thumb,
  .hc-sessions::-webkit-scrollbar-thumb { background: rgba(167, 155, 255, 0.35); border-radius: 999px; }
  .hover-card::-webkit-scrollbar-thumb:hover,
  .hc-sessions::-webkit-scrollbar-thumb:hover { background: rgba(196, 181, 253, 0.55); }
  .pet-stage[data-theme="light"] .hover-card::-webkit-scrollbar-thumb,
  .pet-stage[data-theme="light"] .hc-sessions::-webkit-scrollbar-thumb { background: rgba(109, 92, 231, 0.28); }
  .pet-stage:not(.collapsed).has-clones .hover-card,
  .pet-stage:not(.collapsed).has-bg-tasks .hover-card { bottom: 176px; }
  .pet-stage:not(.collapsed).has-bubble .hover-card { bottom: 184px; }
  .pet-stage:not(.collapsed).has-clones.has-bubble .hover-card,
  .pet-stage:not(.collapsed).has-bg-tasks.has-bubble .hover-card { bottom: 206px; }
  .pet-stage:not(.collapsed).has-bg-elevated .hover-card { bottom: 226px; }
  .pet-stage:not(.collapsed).has-bg-elevated.has-bg-tall .hover-card { bottom: 270px; }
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
  .pet-stage.card-below:not(.collapsed).has-bubble .hover-card,
  .pet-stage.card-below:not(.collapsed).has-clones.has-bubble .hover-card,
  .pet-stage.card-below:not(.collapsed).has-bg-tasks.has-bubble .hover-card {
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
  .pet-stage.bubble-below:not(.collapsed).has-bg-tasks .pet-bubble {
    bottom: auto;
    top: calc(100% + 6px);
  }
  .pet-stage.bubble-below .status-pills-row {
    bottom: auto;
    top: calc(100% + 34px);
  }
  .pet-stage.card-below.bubble-below:not(.collapsed).has-bubble .hover-card {
    top: calc(100% + 36px);
  }
  .pet-stage.card-below.bubble-below:not(.collapsed).has-clones .hover-card {
    top: calc(100% + 36px);
  }
  .pet-stage.card-below.bubble-below:not(.collapsed).has-clones.has-bubble .hover-card {
    top: calc(100% + 60px);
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
    left: 4px;
    top: 3px;
    font-size: 7.5px;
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
  .hc-pin-badge {
    font-size: 9px; font-weight: 600; padding: 1px 6px; border-radius: 999px;
    background: rgba(139, 124, 255, 0.18); color: #C4B5FD;
    border: 1px solid rgba(139, 124, 255, 0.30);
    white-space: nowrap;
  }
  .hc-pin-badge.pinned {
    background: rgba(246, 193, 119, 0.20); color: #F6C177;
    border-color: rgba(246, 193, 119, 0.48);
  }
  .pet-stage[data-theme="light"] .hc-pin-badge { background: rgba(109, 92, 231, 0.12); color: #5B4BD6; border-color: rgba(109, 92, 231, 0.24); }
  .pet-stage[data-theme="light"] .hc-pin-badge.pinned { background: rgba(217, 119, 6, 0.14); color: #B45309; border-color: rgba(217, 119, 6, 0.34); }

  .hc-row { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 4px; padding: 1px 0; }
  .hc-label { color: #949CC2; font-size: 9px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hc-val { font-weight: 600; font-variant-numeric: tabular-nums; font-size: 9.2px; text-align: right; white-space: nowrap; }
  .hc-sub { color: #949CC2; font-size: 9px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .hc-ctx-model { color: #C4B5FD; font-size: 8.8px; font-weight: 600; }
  .pet-stage[data-theme="light"] .hc-ctx-model { color: #6D5CE7; }
  .hc-bar { height: 4px; border-radius: 999px; background: rgba(148, 156, 194, 0.18); overflow: hidden; margin: 2px 0 4px; }
  .hc-bar > i { display: block; height: 100%; border-radius: 999px; transition: width 0.4s ease; }

  .hc-section {
    margin-top: 5px; padding-top: 4px;
    border-top: 1px solid rgba(167, 155, 255, 0.16);
  }
  .pet-stage[data-theme="light"] .hc-section { border-top-color: rgba(109, 92, 231, 0.14); }
  .hc-sec-head {
    display: flex; align-items: center; justify-content: space-between; gap: 4px;
    font-size: 9px; font-weight: 600; color: #949CC2; margin-bottom: 3px;
  }
  .hc-sec-actions { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }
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

  .hc-auto-btn {
    border: 1px solid rgba(184, 174, 255, 0.28);
    background: rgba(139, 124, 255, 0.12);
    color: #C4B5FD; font-size: 8.5px; font-weight: 600;
    padding: 1px 6px; border-radius: 999px; cursor: pointer;
  }
  .hc-auto-btn:hover { border-color: rgba(196, 181, 253, 0.6); color: #E8EAF6; }
  .hc-auto-btn.is-auto { display: none; }
  .pet-stage[data-theme="light"] .hc-auto-btn { color: #5B4BD6; border-color: rgba(109, 92, 231, 0.24); }

  .hc-sessions { display: flex; flex-direction: column; gap: 3px; max-height: 118px; overflow-y: auto; scrollbar-width: thin; }
  .sess-row {
    width: 100%; text-align: left;
    display: grid; grid-template-columns: 7px minmax(0, 1fr) auto; align-items: center; gap: 6px;
    padding: 3px 6px; border-radius: 7px;
    border: 1px solid rgba(167, 155, 255, 0.14);
    background: rgba(255, 255, 255, 0.03);
    color: #E8EAF6; font-size: 9.5px; cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease;
  }
  .sess-row:hover { border-color: rgba(196, 181, 253, 0.5); background: rgba(139, 124, 255, 0.12); }
  .sess-row.active { border-color: rgba(139, 124, 255, 0.45); background: rgba(139, 124, 255, 0.14); }
  .sess-row.pinned { border-color: rgba(246, 193, 119, 0.62); background: rgba(246, 193, 119, 0.12); }
  .pet-stage[data-theme="light"] .sess-row { color: #1E2242; background: rgba(109, 92, 231, 0.04); border-color: rgba(109, 92, 231, 0.12); }
  .pet-stage[data-theme="light"] .sess-row.pinned { background: rgba(217, 119, 6, 0.10); border-color: rgba(217, 119, 6, 0.42); }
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
    background: rgba(20, 22, 46, 0.90);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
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

  .s-dot { width: 6px; height: 6px; border-radius: 50%; }
  .s-dot.neon   { background: #8B7CFF; }
  .s-dot.helium   { background: #34D399; }
  .s-dot.hydrogen { background: #38BDF8; }
  .s-dot.carbon { background: #F59E0B; }
  .s-dot.opus   { background: #D97757; }
  .s-dot.sonnet { background: #E8836B; }
  .s-dot.gemini { background: #8B7CFF; }
  .s-dot.claude { background: #F6C177; }
  .s-col { display: flex; flex-direction: column; min-width: 0; gap: 1px; }
  .s-title { font-size: 10px; font-weight: 600; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .s-meta { color: #949CC2; font-size: 8.5px; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .s-ctx { font-weight: 700; font-size: 9.5px; font-variant-numeric: tabular-nums; white-space: nowrap; }

  .perch-pin {
    position: absolute; top: 3px; right: 4px;
    width: 5px; height: 5px; border-radius: 50%;
    background: #F6C177; box-shadow: 0 0 6px rgba(246, 193, 119, 0.95);
    display: none; pointer-events: none;
  }
  .perch.is-pinned .perch-pin { display: block; }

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
  @keyframes hjHeartRise {
    0%   { opacity: 0; transform: translateY(4px) scale(0.7); }
    28%  { opacity: 0.95; transform: translateY(-4px) scale(1.05); }
    100% { opacity: 0; transform: translateY(-16px) scale(0.8); }
  }
  @keyframes hjBuddyFloat { 0%, 100% { transform: none; } }
  @keyframes hjBuddyCheer {
    0%, 100% { transform: translateY(0px) scale(1.03, 0.97); }
    45%      { transform: translateY(-6.5px) scale(0.975, 1.035); }
  }
  @keyframes hjBuddyType { 0%, 100% { transform: none; } }
  @keyframes hjOrbitSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes hjMagicSpin {
    0%   { transform: rotate(0deg) scale(1); }
    45%  { transform: rotate(210deg) scale(1.22); }
    100% { transform: rotate(360deg) scale(1); }
  }
  @keyframes hjWarnPulse { 0%, 100% { opacity: 0.82; } 50% { opacity: 1; } }
  @keyframes hjBurstTL { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.7); } 100% { opacity: 0; transform: translate(-26px,-26px) scale(1.1); } }
  @keyframes hjBurstTR { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.7); } 100% { opacity: 0; transform: translate(18px,-24px) scale(1.1); } }
  @keyframes hjBurstBL { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.7); } 100% { opacity: 0; transform: translate(-24px,16px) scale(1.1); } }
  @keyframes hjBurstBR { 0% { opacity: 1; transform: translate(-50%,-50%) scale(0.7); } 100% { opacity: 0; transform: translate(18px,18px) scale(1.1); } }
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
    .pet-img, .pet-actor, .pet-buddy-btn, .buddy-ring, .fx-item, .fx-seal-floor, .fx-poof, .fx-ghost, .fx-pack-effort, .fx-pack-snap, .fx-pack-note, .fx-handoff-aura .hf-ribbon, .fx-handoff-aura .hf-ring, .fx-crank-puff, .fx-crank-spark, .fx-crank-spark-2, .fx-think-dot, .fx-tangle, .fx-brain-steam, .fx-meditate-halo, .fx-deep-mote, .pet-orb, .bg-drone, .bg-gear-svg, .bg-gear-ic, .pet-holo-ring { animation: none !important; }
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
  setEdgeLayout: (cardBelow: boolean, bubbleBelow: boolean, cardShiftX: number) => void;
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
    onPinSession?: (conversationId: string) => void;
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

        <div class="hc-section" id="hcSessSection">
          <div class="hc-sec-head">
            <span id="hcSessHead">Sessions · Click to pin</span>
            <span class="hc-sec-actions">
              <span class="hc-pin-badge" id="hcPinBadge">Auto</span>
              <button class="hc-auto-btn is-auto" id="hcAutoBtn" type="button">Auto</button>
            </span>
          </div>
          <div class="hc-sessions" id="hcSessions"></div>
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

        <div class="pet-actor" id="petActor" title="Tap to interact · Slide horizontally to pet">
          <div class="pet-touch-wrap" id="petTouchWrap">
            <div class="pet-flip" id="petFlip">
              <canvas class="pet-canvas" id="petCanvas" width="256" height="256" aria-hidden="true"></canvas>
              <img class="pet-img pet-img-prev" id="petImgPrev" src="${SPRITES.idle_open || SPRITES.wink}" alt="" draggable="false" aria-hidden="true" />
              <img class="pet-img" id="petImg" src="${SPRITES.idle_open || SPRITES.wink}" alt="Hajimi Starlight" draggable="false" />
            </div>
          </div>
          <div class="pet-touch-layer" id="petTouchLayer" aria-hidden="true"></div>
        </div>

        <button class="pet-buddy-btn" id="petBuddyBtn" type="button" title="Click: details · Double-click: bubble · Right-click/hold: quick menu" aria-label="Starlight Hub: click details, double-click bubble, right-click quick menu" aria-pressed="true">
          <svg class="buddy-ring" viewBox="0 0 46 46" aria-hidden="true">
            <circle cx="23" cy="23" r="20" fill="none" stroke-width="1.3" stroke-dasharray="4 4" stroke-linecap="round" />
          </svg>
          <span class="buddy-sparks" aria-hidden="true"><i>✦</i><i>✦</i><i>✦</i><i>✦</i></span>
          <span class="buddy-heart" aria-hidden="true">♡</span>
          <span class="bf-mini-hearts" aria-hidden="true"><i>♡</i><i>♡</i></span>
          <span class="buddy-toast" id="buddyToast">Syncing…</span>
          <span class="bf-wrap" id="bfWrap" aria-hidden="true">
            <svg class="pet-buddy-svg" id="petBuddySvg" viewBox="0 0 48 48" aria-hidden="true">
              <defs>
                <linearGradient id="bfGradGem" x1="12%" y1="8%" x2="88%" y2="92%">
                  <stop offset="0%" stop-color="#7DD3FC" />
                  <stop offset="36%" stop-color="#C4B5FD" />
                  <stop offset="72%" stop-color="#F9A8D4" />
                  <stop offset="100%" stop-color="#FDE68A" />
                </linearGradient>
                <linearGradient id="bfGradCla" x1="12%" y1="8%" x2="88%" y2="92%">
                  <stop offset="0%" stop-color="#FDBA74" />
                  <stop offset="52%" stop-color="#FDA4AF" />
                  <stop offset="100%" stop-color="#FDE68A" />
                </linearGradient>
              </defs>
              <path class="bf-body" id="bfBody" fill="url(#bfGradGem)" d="M24,4 C27.2,15.6 32.4,20.8 44,24 C32.4,27.2 27.2,32.4 24,44 C20.8,32.4 15.6,27.2 4,24 C15.6,20.8 20.8,15.6 24,4 Z" />
              <ellipse cx="18.8" cy="18.2" rx="3.1" ry="1.8" transform="rotate(-28 18.8 18.2)" fill="rgba(255,255,255,0.72)" />
              <ellipse cx="17.8" cy="25.6" rx="2.3" ry="1.3" fill="rgba(251,113,133,0.45)" />
              <ellipse cx="30.2" cy="25.6" rx="2.3" ry="1.3" fill="rgba(251,113,133,0.45)" />
              <g class="bf-eyes-normal" fill="#2A2550">
                <ellipse cx="19.6" cy="23.2" rx="1.75" ry="2.25" />
                <ellipse cx="28.4" cy="23.2" rx="1.75" ry="2.25" />
                <circle cx="19.1" cy="22.3" r="0.65" fill="#FFFFFF" />
                <circle cx="27.9" cy="22.3" r="0.65" fill="#FFFFFF" />
              </g>
              <g class="bf-eyes-happy" fill="none" stroke="#2A2550" stroke-width="2" stroke-linecap="round">
                <path d="M17.5,23.6 Q19.6,20.8 21.7,23.6" />
                <path d="M26.3,23.6 Q28.4,20.8 30.5,23.6" />
              </g>
              <g class="bf-eyes-sleep" fill="none" stroke="#2A2550" stroke-width="1.8" stroke-linecap="round">
                <path d="M17.6,23.2 Q19.6,25.2 21.6,23.2" />
                <path d="M26.4,23.2 Q28.4,25.2 30.4,23.2" />
              </g>
              <g class="bf-eyes-warn" fill="none" stroke="#2A2550" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17.6,21.8 L20.8,23.3 L17.6,24.8" />
                <path d="M30.4,21.8 L27.2,23.3 L30.4,24.8" />
              </g>
              <path class="bf-sweat" d="M34.2,13.5 C34.2,13.5 36.8,17.2 36.8,18.6 C36.8,20.0 35.6,21.0 34.2,21.0 C32.8,21.0 31.6,20.0 31.6,18.6 C31.6,17.2 34.2,13.5 34.2,13.5 Z" fill="#7DD3FC" stroke="#2A2550" stroke-width="1.2" />
              <path d="M21.4,26.6 Q24,28.8 26.6,26.6" fill="none" stroke="#2A2550" stroke-width="1.65" stroke-linecap="round" />
            </svg>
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
        <span class="perch-pin" id="perchPin" title="Session pinned"></span>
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
      </div>

      <!-- Collapsed Starlight Orb -->
      <div class="pet-orb" id="petOrb">
        ✦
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
  const petCanvas = container.querySelector('#petCanvas') as HTMLCanvasElement;
  const petCtx = petCanvas.getContext('2d');
  const fxHandoffFlash = container.querySelector('#fxHandoffFlash') as HTMLElement;
  const petShadow = container.querySelector('#petShadow') as HTMLElement;
  const perch = container.querySelector('#petPerch') as HTMLElement;
  const buddyBtn = container.querySelector('#petBuddyBtn') as HTMLButtonElement;
  const buddyWheel = container.querySelector('#buddyWheel') as HTMLElement;
  const bfBody = container.querySelector('#bfBody') as SVGPathElement;
  const buddyToast = container.querySelector('#buddyToast') as HTMLElement;
  const orb = container.querySelector('#petOrb') as HTMLElement;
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

  const hcTitleText = container.querySelector('#hcTitleText') as HTMLElement;
  const hcRefreshBtn = container.querySelector('#hcRefreshBtn') as HTMLButtonElement;
  const hcLangBtn = container.querySelector('#hcLangBtn') as HTMLButtonElement;
  const hcBubbleBtn = container.querySelector('#hcBubbleBtn') as HTMLButtonElement;
  const hcTopPinBtn = container.querySelector('#hcTopPinBtn') as HTMLButtonElement;
  const hcPinBadge = container.querySelector('#hcPinBadge') as HTMLElement;
  const hcCtxLabel = container.querySelector('#hcCtxLabel') as HTMLElement;
  const hcWbLbl = container.querySelector('#hcWbLbl') as HTMLElement;
  const hcPoolHead = container.querySelector('#hcPoolHead') as HTMLElement;
  const hcSessHead = container.querySelector('#hcSessHead') as HTMLElement;
  const hoverCard = container.querySelector('#hoverCard') as HTMLElement;
  const perchWkLbl = container.querySelector('#perchWkLbl') as HTMLElement;
  const perchPin = container.querySelector('#perchPin') as HTMLElement;
  const perchAotBadge = container.querySelector('#perchAotBadge') as HTMLElement;
  const hcAffLv = container.querySelector('#hcAffLv') as HTMLElement;
  const hcAffFill = container.querySelector('#hcAffFill') as HTMLElement;
  const hcAffStats = container.querySelector('#hcAffStats') as HTMLElement;
  const hcCtxModel = container.querySelector('#hcCtxModel') as HTMLElement;
  const hcCtxVal = container.querySelector('#hcCtxVal') as HTMLElement;
  const hcCtxPct = container.querySelector('#hcCtxPct') as HTMLElement;
  const hcCtxBar = container.querySelector('#hcCtxBar') as HTMLElement;
  const hcGroups = container.querySelector('#hcGroups') as HTMLElement;
  const hcSessSection = container.querySelector('#hcSessSection') as HTMLElement;
  const hcSessions = container.querySelector('#hcSessions') as HTMLElement;
  const hcAutoBtn = container.querySelector('#hcAutoBtn') as HTMLButtonElement;
  const hcPersonaName = container.querySelector('#hcPersonaName') as HTMLElement;
  const hcSwList = container.querySelector('#hcSwList') as HTMLElement;
  const hcSwAuto = container.querySelector('#hcSwAuto') as HTMLButtonElement;
  const hcWbList = container.querySelector('#hcWbList') as HTMLElement;
  const petClones = container.querySelector('#petClones') as HTMLElement;
  const petBgOrbs = container.querySelector('#petBgOrbs') as HTMLElement;
  const cloneCountPill = container.querySelector('#cloneCountPill') as HTMLElement;
  const bgTaskPill = container.querySelector('#bgTaskPill') as HTMLElement;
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
  let localPinOverrideUntil = 0;
  let localPinnedId = '';
  let currentPersona: PersonaId = 'neon';
  let overridePersona: PersonaId | null = null;
  let currentFestival: FestivalId = 'normal';
  let currentOutfitMode: OutfitMode = 'auto';
  let localOutfitOverrideUntil = 0;
  const festivalCache: Partial<Record<FestivalId, FestivalPackMap>> = {};
  const festivalInFlight: Partial<Record<FestivalId, Promise<FestivalPackMap | null>>> = {};
  let lastSnap: TelemetrySnapshot | null = null;
  let runTimer: number | null = null;
  let runIdx = 0;
  let handoffRaf: number | null = null;
  let handoffLoopTimer: number | null = null;
  let lastLiveOrchRole: 'commander' | 'executor' | 'solo' | '' = '';
  let lastLiveRenderedSrc = '';
  let lastLivePersona: PersonaId = 'neon';
  let pendingLiveHandoff: { fromSrc: string; fromPersona: PersonaId; dir: 'to-commander' | 'to-executor' } | null = null;
  let lastMood: PetMood | '' = '';
  let lastCustomBaseBubble = '';
  let lastPreviewMode = false;
  let poseStartedAt = 0;
  let pendingTransition: { mood: PetMood; snap: TelemetrySnapshot; bubble: string; previewMode: boolean } | null = null;
  let pendingTimer: number | null = null;
  let settleTimer: number | null = null;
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

  const RUN_FRAMES = [SPRITES.run1, SPRITES.run2, SPRITES.run3, SPRITES.run4];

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

  function getActiveSprites(personaId: PersonaId = currentPersona): Record<string, string> {
    const base = PERSONA_SPRITES[personaId] || PERSONA_SPRITES.neon;
    if (currentFestival !== 'normal') {
      const fPack = festivalCache[currentFestival]?.[personaId] || window.__HAJIMI_FESTIVAL_PACKS__?.[currentFestival]?.[personaId];
      if (fPack) {
        return {
          ...base,
          ...fPack,
          // Never leak Normal clothes into Commander/Holiday idle_open!
          idle_open: fPack.idle_open || fPack.greet || fPack.wink || base.idle_open,
        };
      }
    }
    return base;
  }

  function getFestivalOnlyPack(personaId: PersonaId = currentPersona): Record<string, string> | null {
    if (currentFestival === 'normal') return null;
    return festivalCache[currentFestival]?.[personaId] || window.__HAJIMI_FESTIVAL_PACKS__?.[currentFestival]?.[personaId] || null;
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
      el.src = `${base}festivals/${fid}.js?v=680`;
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

  function applyWardrobeUi(mode: OutfitMode): void {
    hcWbList.querySelectorAll<HTMLButtonElement>('.wb-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.om === mode);
    });
  }

  async function setFestival(fid: FestivalId, outfitMode?: OutfitMode): Promise<void> {
    if (outfitMode) {
      currentOutfitMode = outfitMode;
      applyWardrobeUi(outfitMode);
    }
    if (fid !== 'normal') {
      const pack = await ensureFestivalPack(fid);
      if (!pack) return;
      opts?.onFestivalLoaded?.(fid, pack);
    } else {
      opts?.onFestivalLoaded?.('normal', null);
    }
    if (currentFestival === fid) {
      applyPersonaUi(currentPersona);
      return;
    }
    currentFestival = fid;
    stage.dataset.festival = fid;
    stage.classList.remove('persona-swap');
    void stage.offsetWidth;
    stage.classList.add('persona-swap');
    window.setTimeout(() => stage.classList.remove('persona-swap'), 380);
    applyPersonaUi(currentPersona);
    if (lastSnap && !collapsed) {
      applyStatePose((lastMood || 'idle') as PetMood, lastSnap);
    } else {
      petImg.src = getActiveSprites(currentPersona).wink || SPRITES.wink;
    }
    lastCloneSig = '';
    if (previewClones) {
      renderClones(PREVIEW_CLONES, PREVIEW_CLONES.length);
    } else if (lastSnap?.subagents) {
      renderClones(lastSnap.subagents, lastSnap.subagentCount || lastSnap.subagents.length);
    }
  }

  hcWbList.querySelectorAll<HTMLButtonElement>('.wb-btn').forEach((btn) => {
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

  function applyPersonaUi(active: PersonaId): void {
    applyPersonaTemperament(active);
    const meta = PERSONA_I18N[currentLang][active];
    const ui = UI_STRINGS[currentLang];
    const claude = isClaudePersona(active);
    bfBody.setAttribute('fill', claude ? 'url(#bfGradCla)' : 'url(#bfGradGem)');
    const fBadge = currentFestival !== 'normal' ? ` ${FESTIVAL_META[currentFestival].emoji}` : '';
    hcTitleText.textContent = (claude ? (currentLang === 'zh' ? '✳ Claude 伴侣' : '✳ Claude') : (currentLang === 'zh' ? '✦ 哈基米星夜' : '✦ Hajimi')) + fBadge;
    const orchRole = lastSnap?.orchestrator?.role;
    const rolePill = orchRole === 'commander'
      ? `<span class="hc-role-pill commander">🎖️ ${escHtml(ui.roleCommander)}</span>`
      : orchRole === 'executor' && lastSnap?.orchestrator?.enabled
        ? `<span class="hc-role-pill executor">⚡ ${escHtml(ui.roleExecutor)}</span>`
        : '';
    hcPersonaName.innerHTML = `<span class="hc-sw-title">${claude ? '✳' : '✦'} ${escHtml(meta.name)}</span>${rolePill}`;
    hcSwAuto.classList.toggle('active', overridePersona === null);
    hcSwList.querySelectorAll<HTMLButtonElement>('.sw-dot').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pid === active);
    });
    if (lastMood) applyBubble(lastMood);
  }

  function switchPersonaIfNeeded(target: PersonaId, snap: TelemetrySnapshot | null): void {
    if (target === currentPersona) {
      applyPersonaUi(target);
      return;
    }
    currentPersona = target;
    stage.dataset.persona = target;
    stage.classList.remove('persona-swap');
    void stage.offsetWidth;
    stage.classList.add('persona-swap');
    window.setTimeout(() => stage.classList.remove('persona-swap'), 380);
    applyPersonaUi(target);
    if (snap && !collapsed) {
      applyStatePose((lastMood || 'idle') as PetMood, snap);
    } else if (!snap) {
      const pack = getActiveSprites(target);
      petImg.src = pack.wink || SPRITES.wink;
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
  function setPetFrame(src: string, instant = false): void {
    if (!src || src === currentFrameSrc) return;
    const prevSrc = currentFrameSrc;
    currentFrameSrc = src;
    if (crossfadeRaf !== null) {
      cancelAnimationFrame(crossfadeRaf);
      crossfadeRaf = null;
    }
    if (instant) {
      petImgPrev.classList.remove('fading');
      petImg.src = src;
      return;
    }
    petImgPrev.src = prevSrc;
    petImgPrev.classList.add('fading');
    petImg.src = src;
    crossfadeRaf = requestAnimationFrame(() => {
      crossfadeRaf = null;
      petImgPrev.classList.remove('fading');
    });
  }

  // Exact matching 4-segment cubic Bezier paths (26 numeric coordinates) for silky WebKit-safe morphing!
  const STAR_NUMS = [
    24, 4, 27.2, 15.6, 32.4, 20.8, 44, 24,
    32.4, 27.2, 27.2, 32.4, 24, 44,
    20.8, 32.4, 15.6, 27.2, 4, 24,
    15.6, 20.8, 20.8, 15.6, 24, 4,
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

  function setFamiliarShape(isJelly: boolean, face: 'normal' | 'happy' | 'sleep' | 'warn', showHearts: boolean): void {
    morphTarget = isJelly ? 1 : 0;
    buddyBtn.classList.toggle('is-jelly', isJelly);
    buddyBtn.classList.toggle('face-happy', face === 'happy');
    buddyBtn.classList.toggle('face-sleep', face === 'sleep');
    buddyBtn.classList.toggle('face-warn', face === 'warn');
    buddyBtn.classList.toggle('show-hearts', showHearts);
    if (Math.abs(morphCurrent - morphTarget) < 0.01) {
      morphCurrent = morphTarget;
      bfBody.setAttribute('d', buildMorphPath(morphCurrent));
      return;
    }
    if (morphRaf !== null) cancelAnimationFrame(morphRaf);
    morphFrom = morphCurrent;
    morphStartT = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - morphStartT) / 320);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      morphCurrent = morphFrom + (morphTarget - morphFrom) * e;
      bfBody.setAttribute('d', buildMorphPath(morphCurrent));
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
  let patrolHitTick = 0;
  let gaitX = 0;
  let gaitDir = 1; // 1 = right, -1 = left
  let gaitPhase = 0;
  let gaitTurnUntil = 0;
  let gaitLastTs = 0;
  let buddyFollowX = 0;
  let buddyFollowY = 0;
  let buddyFollowInit = false;

  function stopIdleTimers(): void {
    if (idleBlinkTimer !== null) { window.clearTimeout(idleBlinkTimer); idleBlinkTimer = null; }
    if (idleChoreoTimer !== null) { window.clearTimeout(idleChoreoTimer); idleChoreoTimer = null; }
    if (idleRestoreTimer !== null) { window.clearTimeout(idleRestoreTimer); idleRestoreTimer = null; }
  }

  function resetActorAndBuddyTransforms(): void {
    actor.style.transform = '';
    petFlip.style.transform = '';
    petShadow.style.transform = '';
    petShadow.style.opacity = '';
    buddyBtn.classList.remove('is-following');
    buddyBtn.style.transform = '';
    buddyFollowInit = false;
  }

  // =========================================================================
  // 60 FPS Retina Canvas Renderer + Pre-Decoded Optical-Flow Strip Cache
  // =========================================================================
  const imgCache = new Map<string, HTMLImageElement>();
  const MAX_STRIP_CACHE = 18;
  const stripCache = new Map<string, { img: HTMLImageElement; cols: number; cyclic: boolean; ready: boolean; failed: boolean }>();
  let clipRaf: number | null = null;
  let fpsRenderedFrames = 0;
  let activeRenderMode = 'img';
  let activeStripCols = 0;

  function setRenderMode(mode: string, cols = 0): void {
    activeRenderMode = mode;
    activeStripCols = cols;
    stage.dataset.renderMode = mode;
    stage.dataset.stripCols = String(cols);
  }

  function getCachedImage(src: string): HTMLImageElement | null {
    if (!src) return null;
    const existing = imgCache.get(src);
    if (existing) return existing.complete && existing.naturalWidth > 0 ? existing : null;
    const im = new Image();
    im.decoding = 'async';
    im.src = src;
    imgCache.set(src, im);
    return im.complete && im.naturalWidth > 0 ? im : null;
  }

  const STRIP_COLS_BY_ACTION: Record<string, number> = {
    read: 24, sew: 24, draw: 18, coding: 24, think: 18, compact: 18, summon: 9, bg: 18,
    celebrate: 9, greet: 9, blink: 18, run: 20, spin: 16,
  };

  function getStripFor(pid: PersonaId, actionKey: string, forceBase = false): { img: HTMLImageElement; cols: number; cyclic: boolean; ready: boolean; failed: boolean } | null {
    if (!assetBase && !opts?.loadStripUri) return null;
    const defaultCols = STRIP_COLS_BY_ACTION[actionKey];
    if (!defaultCols) return null;
    const useFest = !forceBase && currentFestival === 'commander' && (actionKey === 'read' || actionKey === 'sew');
    if (!forceBase && !useFest && currentFestival !== 'normal' && actionKey !== 'spin') return null;
    const key = useFest ? `commander:${pid}:${actionKey}` : `${pid}:${actionKey}`;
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
        entry.cyclic = detected === 24 || actionKey === 'run' || actionKey === 'spin';
      }
      entry.ready = true;
    };
    const loadViaMcp = () => {
      if (triedMcp || !opts?.loadStripUri) {
        entry.failed = true;
        return;
      }
      triedMcp = true;
      void opts.loadStripUri(pid, actionKey, useFest ? 'commander' : 'normal').then((uri) => {
        if (uri) {
          im.src = uri;
        } else {
          entry.failed = true;
        }
      }).catch(() => {
        entry.failed = true;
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
        ? `${assetBase}strips/commander/${pid}/${actionKey}.webp?v=720`
        : `${assetBase}strips/${pid}/${actionKey}.webp?v=720`;
    } else if (opts?.loadStripUri) {
      loadViaMcp();
    } else if (assetBase) {
      im.src = useFest
        ? `${assetBase}strips/commander/${pid}/${actionKey}.webp?v=720`
        : `${assetBase}strips/${pid}/${actionKey}.webp?v=720`;
    }
    return entry;
  }

  // Zero-flicker solid-base symmetric blending: base frame ALWAYS drawn at alpha=1.0!
  // Eliminates the Porter-Duff 0.75 opacity dip that caused pulsing mid-frame flicker.
  function drawCanvasStripBlend(
    entry: { img: HTMLImageElement; cols: number },
    f: number,
    cyclic: boolean,
  ): void {
    if (!petCtx || !entry.img.naturalWidth || !entry.img.naturalHeight) return;
    const sw = entry.img.naturalWidth / entry.cols;
    const sh = entry.img.naturalHeight;
    const cw = petCanvas.width;
    const ch = petCanvas.height;
    let i0: number;
    let i1: number;
    let frac: number;
    if (cyclic) {
      const wrapped = ((f % entry.cols) + entry.cols) % entry.cols;
      i0 = Math.floor(wrapped) % entry.cols;
      i1 = (i0 + 1) % entry.cols;
      frac = wrapped - Math.floor(wrapped);
    } else {
      const clamped = Math.max(0, Math.min(entry.cols - 1, f));
      i0 = Math.floor(clamped);
      i1 = Math.min(entry.cols - 1, i0 + 1);
      frac = clamped - i0;
    }
    petCtx.clearRect(0, 0, cw, ch);
    petCtx.imageSmoothingEnabled = true;
    petCtx.imageSmoothingQuality = 'high';
    if (frac <= 0.5 || i1 === i0) {
      petCtx.globalAlpha = 1;
      petCtx.drawImage(entry.img, i0 * sw, 0, sw, sh, 0, 0, cw, ch);
      if (frac > 0.01 && i1 !== i0) {
        petCtx.globalAlpha = frac;
        petCtx.drawImage(entry.img, i1 * sw, 0, sw, sh, 0, 0, cw, ch);
      }
    } else {
      petCtx.globalAlpha = 1;
      petCtx.drawImage(entry.img, i1 * sw, 0, sw, sh, 0, 0, cw, ch);
      const inv = 1 - frac;
      if (inv > 0.01) {
        petCtx.globalAlpha = inv;
        petCtx.drawImage(entry.img, i0 * sw, 0, sw, sh, 0, 0, cw, ch);
      }
    }
    petCtx.globalAlpha = 1;
    petFlip.classList.add('use-canvas');
    fpsRenderedFrames += 1;
  }

  function drawCanvasImagePair(srcA: string, srcB: string, blend: number): boolean {
    if (!petCtx) return false;
    const imA = getCachedImage(srcA);
    const imB = getCachedImage(srcB);
    if (!imA) return false;
    const cw = petCanvas.width;
    const ch = petCanvas.height;
    petCtx.clearRect(0, 0, cw, ch);
    petCtx.imageSmoothingEnabled = true;
    petCtx.imageSmoothingQuality = 'high';
    const b = Math.max(0, Math.min(1, blend));
    if (!imB || srcA === srcB || b <= 0.01) {
      petCtx.globalAlpha = 1;
      petCtx.drawImage(imA, 0, 0, cw, ch);
    } else if (b <= 0.5) {
      petCtx.globalAlpha = 1;
      petCtx.drawImage(imA, 0, 0, cw, ch);
      petCtx.globalAlpha = b;
      petCtx.drawImage(imB, 0, 0, cw, ch);
    } else {
      petCtx.globalAlpha = 1;
      petCtx.drawImage(imB, 0, 0, cw, ch);
      const inv = 1 - b;
      if (inv > 0.01) {
        petCtx.globalAlpha = inv;
        petCtx.drawImage(imA, 0, 0, cw, ch);
      }
    }
    petCtx.globalAlpha = 1;
    petFlip.classList.add('use-canvas');
    fpsRenderedFrames += 1;
    return true;
  }

  function disableCanvasLayer(): void {
    petFlip.classList.remove('use-canvas');
  }

  function stopHandoffMorph(): void {
    if (handoffRaf !== null) {
      cancelAnimationFrame(handoffRaf);
      handoffRaf = null;
    }
    if (handoffLoopTimer !== null) {
      window.clearTimeout(handoffLoopTimer);
      handoffLoopTimer = null;
    }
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
  // Sailor Moon 360° Magical Transformation Renderer (True Turnaround + Ribbons)
  // =========================================================================
  function drawSailorStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, alpha: number): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
    ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
    ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
    ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHelicalRibbonHalf(
    ctx: CanvasRenderingContext2D,
    cw: number,
    ch: number,
    p: number,
    phaseOffset: number,
    colorA: string,
    colorB: string,
    frontPass: boolean,
  ): void {
    const cx = cw * 0.5;
    const baseY = ch * 0.88;
    const topY = ch * 0.18;
    const unwind = p > 0.78 ? (p - 0.78) / 0.22 : 0;
    const fadeIn = Math.min(1, p / 0.16);
    const fadeOut = 1 - Math.pow(unwind, 1.3);
    const alpha = fadeIn * fadeOut * (frontPass ? 0.96 : 0.62);
    if (alpha <= 0.02) return;

    const head = Math.min(1.15, p * 1.38);
    const tail = Math.max(0, head - 0.58 - (p > 0.7 ? 0.18 : 0));
    const steps = 42;
    const baseRx = (cw * 0.29) * (1 + unwind * 0.95);
    const spinTurns = 2.6;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let segOpen = false;
    const flushPath = (width: number, style: string, a: number) => {
      if (!segOpen) return;
      ctx.globalAlpha = a;
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.stroke();
      segOpen = false;
    };

    const drawRibbonStroke = (width: number, style: string, a: number) => {
      segOpen = false;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const h = tail + (head - tail) * u;
        if (h < 0 || h > 1.08) {
          flushPath(width, style, a);
          continue;
        }
        const theta = h * Math.PI * 2 * spinTurns + p * Math.PI * 4.5 + phaseOffset;
        const z = Math.sin(theta);
        const belongsHere = frontPass ? z >= -0.05 : z <= 0.05;
        const rx = baseRx * (0.86 + 0.26 * Math.sin(h * Math.PI));
        const px = cx + Math.cos(theta) * rx;
        const py = baseY - h * (baseY - topY) + Math.sin(theta) * 10;
        if (belongsHere) {
          if (!segOpen) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            segOpen = true;
          } else {
            ctx.lineTo(px, py);
          }
        } else {
          flushPath(width, style, a);
        }
      }
      flushPath(width, style, a);
    };

    drawRibbonStroke(frontPass ? 13 : 10, colorA, alpha * 0.34);
    drawRibbonStroke(frontPass ? 6.5 : 5.0, colorB, alpha * 0.85);
    drawRibbonStroke(frontPass ? 2.4 : 1.8, '#FFFFFF', alpha * 0.96);
    ctx.restore();
  }

  function drawTurnaroundAngle(
    ctx: CanvasRenderingContext2D,
    pid: PersonaId,
    fallbackSrc: string,
    angleNorm: number,
    drawY: number,
    cw: number,
    ch: number,
    glowTint: number,
  ): void {
    const strip = getStripFor(pid, 'spin', true);
    const charW = cw * 0.86;
    const charH = ch * 0.86;
    const dx = (cw - charW) * 0.5;
    const dy = (ch - charH) * 0.58 + drawY;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (strip && strip.ready && !strip.failed) {
      const f = (((angleNorm % 1) + 1) % 1) * strip.cols;
      const i0 = Math.floor(f) % strip.cols;
      const i1 = (i0 + 1) % strip.cols;
      const frac = f - Math.floor(f);
      const sw = strip.img.naturalWidth / strip.cols;
      const sh = strip.img.naturalHeight;
      if (frac <= 0.5) {
        ctx.globalAlpha = 1;
        ctx.drawImage(strip.img, i0 * sw, 0, sw, sh, dx, dy, charW, charH);
        if (frac > 0.01) {
          ctx.globalAlpha = frac;
          ctx.drawImage(strip.img, i1 * sw, 0, sw, sh, dx, dy, charW, charH);
        }
      } else {
        ctx.globalAlpha = 1;
        ctx.drawImage(strip.img, i1 * sw, 0, sw, sh, dx, dy, charW, charH);
        const inv = 1 - frac;
        if (inv > 0.01) {
          ctx.globalAlpha = inv;
          ctx.drawImage(strip.img, i0 * sw, 0, sw, sh, dx, dy, charW, charH);
        }
      }
    } else {
      const b = PERSONA_SPRITES[pid] || PERSONA_SPRITES.neon;
      const a4 = [
        fallbackSrc || b.idle_open || b.wink,
        b.spin_r || fallbackSrc || b.idle_open,
        b.spin_back || fallbackSrc || b.idle_open,
        b.spin_l || fallbackSrc || b.idle_open,
      ];
      const f = (((angleNorm % 1) + 1) % 1) * 4;
      const i0 = Math.floor(f) % 4;
      const i1 = (i0 + 1) % 4;
      const frac = f - Math.floor(f);
      const im0 = getCachedImage(a4[i0]);
      const im1 = getCachedImage(a4[i1]);
      if (im0) {
        if (frac <= 0.5 || !im1) {
          ctx.globalAlpha = 1;
          ctx.drawImage(im0, dx, dy, charW, charH);
          if (im1 && frac > 0.01) {
            ctx.globalAlpha = frac;
            ctx.drawImage(im1, dx, dy, charW, charH);
          }
        } else {
          ctx.globalAlpha = 1;
          ctx.drawImage(im1, dx, dy, charW, charH);
          ctx.globalAlpha = 1 - frac;
          ctx.drawImage(im0, dx, dy, charW, charH);
        }
      }
    }
    if (glowTint > 0.02) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = glowTint * 0.62;
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(0, 0, cw, ch);
    }
    ctx.restore();
  }

  function startHandoffMorph(
    fromSrc: string,
    toSrc: string,
    dir: 'to-commander' | 'to-executor',
    durationMs = 1450,
    fromPid: PersonaId = currentPersona,
    toPid: PersonaId = currentPersona,
  ): void {
    if (handoffRaf !== null) {
      cancelAnimationFrame(handoffRaf);
      handoffRaf = null;
    }
    if (crossfadeRaf !== null) {
      cancelAnimationFrame(crossfadeRaf);
      crossfadeRaf = null;
    }
    getStripFor(fromPid, 'spin', true);
    getStripFor(toPid, 'spin', true);
    getCachedImage(fromSrc);
    getCachedImage(toSrc);
    stage.dataset.handoffDir = dir;
    setRenderMode('sailor-spin-60fps', 16);
    if (paused || collapsed || document.hidden || !petCtx) {
      petImg.src = toSrc || fromSrc;
      currentFrameSrc = toSrc || fromSrc;
      disableCanvasLayer();
      return;
    }
    const isCmd = dir === 'to-commander';
    const colA = isCmd ? '#F472B6' : '#38BDF8';
    const colB = isCmd ? '#FDE68A' : '#6EE7B7';
    const colC = isCmd ? '#C4B5FD' : '#E0F2FE';
    let particlesBurst = false;
    const t0 = performance.now();

    const step = (now: number) => {
      if (paused || collapsed || document.hidden || !petCtx) {
        stopHandoffMorph();
        return;
      }
      const p = Math.min(1, (now - t0) / durationMs);
      const cw = petCanvas.width;
      const ch = petCanvas.height;
      petCtx.clearRect(0, 0, cw, ch);

      const floorAlpha = Math.sin(p * Math.PI) * 0.85;
      petCtx.save();
      petCtx.translate(cw * 0.5, ch * 0.87);
      petCtx.scale(1, 0.30);
      petCtx.rotate(p * Math.PI * 3);
      petCtx.globalAlpha = floorAlpha;
      petCtx.strokeStyle = colB;
      petCtx.lineWidth = 4;
      petCtx.beginPath();
      petCtx.arc(0, 0, 74 + Math.sin(p * Math.PI) * 16, 0, Math.PI * 2);
      petCtx.stroke();
      petCtx.setLineDash([12, 10]);
      petCtx.strokeStyle = colA;
      petCtx.lineWidth = 2.6;
      petCtx.beginPath();
      petCtx.arc(0, 0, 92, 0, Math.PI * 2);
      petCtx.stroke();
      petCtx.restore();

      drawHelicalRibbonHalf(petCtx, cw, ch, p, 0, colA, colB, false);
      drawHelicalRibbonHalf(petCtx, cw, ch, p, Math.PI, colC, colA, false);

      let spinAngle = 0;
      let liftY = 0;
      let activePid: PersonaId = fromPid;
      let activeFallback = fromSrc;
      let glowTint = 0;

      if (p < 0.12) {
        const u = p / 0.12;
        liftY = 2 * Math.sin(u * Math.PI);
        spinAngle = 0;
      } else if (p < 0.50) {
        const u = (p - 0.12) / 0.38;
        const e = u * u * (3 - 2 * u);
        spinAngle = e * 0.5;
        liftY = -13 * Math.sin(u * Math.PI * 0.5);
        glowTint = Math.pow(u, 1.8) * 0.85;
        activePid = fromPid;
        activeFallback = fromSrc;
      } else if (p < 0.86) {
        const u = (p - 0.50) / 0.36;
        const e = u * u * (3 - 2 * u);
        spinAngle = 0.5 + e * 0.5;
        liftY = -13 * Math.cos(u * Math.PI * 0.5);
        glowTint = Math.pow(1 - u, 1.8) * 0.85;
        activePid = toPid;
        activeFallback = toSrc;
      } else {
        const u = (p - 0.86) / 0.14;
        spinAngle = 0;
        liftY = -1.5 * (1 - u);
        activePid = toPid;
        activeFallback = toSrc;
      }

      if (p >= 0.49 && !particlesBurst) {
        particlesBurst = true;
        spawnTouchParticles(0.5, 0.42, isCmd ? ['✦', '☾', '✨', '♡'] : ['⚡', '✦', '✨', '☾'], 7);
      }

      const haloAlpha = Math.exp(-Math.pow((p - 0.5) / 0.16, 2));
      if (haloAlpha > 0.04) {
        petCtx.save();
        const grad = petCtx.createRadialGradient(cw * 0.5, ch * 0.48 + liftY, 10, cw * 0.5, ch * 0.48 + liftY, 114);
        grad.addColorStop(0, `rgba(255,255,255,${(haloAlpha * 0.92).toFixed(3)})`);
        grad.addColorStop(0.45, isCmd ? `rgba(244,114,182,${(haloAlpha * 0.55).toFixed(3)})` : `rgba(56,189,248,${(haloAlpha * 0.55).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        petCtx.fillStyle = grad;
        petCtx.fillRect(0, 0, cw, ch);
        petCtx.restore();
      }

      drawTurnaroundAngle(petCtx, activePid, activeFallback, spinAngle, liftY, cw, ch, glowTint);

      drawHelicalRibbonHalf(petCtx, cw, ch, p, 0, colA, colB, true);
      drawHelicalRibbonHalf(petCtx, cw, ch, p, Math.PI, colC, colA, true);

      if (haloAlpha > 0.08) {
        drawSailorStar(petCtx, cw * 0.5, ch * 0.45 + liftY, 26 + haloAlpha * 68, '#FFFFFF', haloAlpha * 0.72);
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + p * 5;
          const dist = 54 + (1 - haloAlpha) * 34;
          drawSailorStar(
            petCtx,
            cw * 0.5 + Math.cos(ang) * dist,
            ch * 0.48 + liftY + Math.sin(ang) * (dist * 0.65),
            8 + (k % 2) * 5,
            k % 2 === 0 ? colB : '#FFFFFF',
            haloAlpha * 0.95,
          );
        }
      }

      petFlip.classList.add('use-canvas');
      const shScale = Math.max(0.62, 1 + liftY * 0.014);
      petShadow.style.transform = `scaleX(${shScale.toFixed(3)})`;
      petShadow.style.opacity = String(Math.max(0.28, 0.90 + liftY * 0.02));
      fpsRenderedFrames += 1;

      if (p < 1) {
        handoffRaf = requestAnimationFrame(step);
      } else {
        handoffRaf = null;
        petImg.src = toSrc || fromSrc;
        currentFrameSrc = toSrc || fromSrc;
        petShadow.style.transform = '';
        petShadow.style.opacity = '';
        disableCanvasLayer();
        delete stage.dataset.handoffDir;
      }
    };
    handoffRaf = requestAnimationFrame(step);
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
      startHandoffMorph(
        forward ? srcA : srcB,
        forward ? srcB : srcA,
        dir,
        1450,
        forward ? partnerA : partnerB,
        forward ? partnerB : partnerA,
      );
      forward = !forward;
      handoffLoopTimer = window.setTimeout(runPass, 2350);
    };
    runPass();
  }

  function stopRunLoop(keepCanvas = false): void {
    stopHandoffMorph();
    if (runTimer !== null) {
      window.clearInterval(runTimer);
      runTimer = null;
    }
    if (clipRaf !== null) {
      cancelAnimationFrame(clipRaf);
      clipRaf = null;
    }
    if (gaitRaf !== null) {
      cancelAnimationFrame(gaitRaf);
      gaitRaf = null;
    }
    if (!keepCanvas) disableCanvasLayer();
    stopIdleTimers();
    actor.classList.remove('flip');
    resetActorAndBuddyTransforms();
  }

  function startSmoothClip(
    actionKey: string | null,
    frames: string[],
    frameMs = 200,
    isPingPong: boolean | 'pageflip' = true,
    forceBase = false,
  ): void {
    if (runTimer !== null) { window.clearInterval(runTimer); runTimer = null; }
    if (clipRaf !== null) { cancelAnimationFrame(clipRaf); clipRaf = null; }
    frames.forEach((f) => getCachedImage(f));
    const strip = actionKey ? getStripFor(currentPersona, actionKey, forceBase) : null;
    if (frames.length === 0) return;

    if (strip && strip.ready && !strip.failed) {
      drawCanvasStripBlend(strip, 0, false);
    } else if (!drawCanvasImagePair(frames[0], frames[0], 0)) {
      setPetFrame(frames[0], true);
    }

    if (paused || collapsed || document.hidden) return;
    if (!strip && frames.length <= 1) {
      setRenderMode('img', 0);
      return;
    }
    const startTs = performance.now();
    const cycleMs = Math.max(180, isPingPong === 'pageflip' ? frameMs * 2.8 : frameMs * 2.0);
    const computeU = (phase: number): number => {
      if (isPingPong === 'pageflip') {
        if (phase < 0.58) {
          const t = phase / 0.58;
          return 1 - Math.pow(1 - t, 2.2);
        }
        if (phase < 0.72) return 1;
        const t = (phase - 0.72) / 0.28;
        return 1 - (t * t * (3 - 2 * t));
      }
      return 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
    };

    const step = (now: number) => {
      if (paused || collapsed || document.hidden) {
        clipRaf = null;
        return;
      }
      const elapsed = now - startTs;
      if (strip && strip.ready && !strip.failed) {
        if (strip.cyclic) {
          // True 6-keyframe / 24-frame continuous forward cycle at 60 FPS!
          const cyclicMs = Math.max(720, Math.round(frameMs * 4.5));
          const phase = (elapsed % cyclicMs) / cyclicMs;
          drawCanvasStripBlend(strip, phase * strip.cols, true);
        } else if (isPingPong) {
          const phase = (elapsed % cycleMs) / cycleMs;
          const u = computeU(phase);
          drawCanvasStripBlend(strip, u * (strip.cols - 1), false);
        } else {
          const phase = (elapsed % cycleMs) / cycleMs;
          drawCanvasStripBlend(strip, phase * strip.cols, true);
        }
        setRenderMode('strip-60fps', strip.cols);
      } else {
        const total = frames.length;
        if (isPingPong && total === 2) {
          const phase = (elapsed % cycleMs) / cycleMs;
          const u = computeU(phase);
          const drew = drawCanvasImagePair(frames[0], frames[1], u);
          if (drew) {
            setRenderMode('blend-60fps', total);
          } else {
            setPetFrame(frames[u >= 0.5 ? 1 : 0], true);
            setRenderMode('img', 0);
          }
        } else {
          const pos = (elapsed / Math.max(80, frameMs)) % total;
          const i0 = Math.floor(pos) % total;
          const i1 = (i0 + 1) % total;
          const frac = pos - Math.floor(pos);
          const smooth = frac * frac * (3 - 2 * frac);
          const drew = drawCanvasImagePair(frames[i0], frames[i1], smooth);
          if (drew) {
            setRenderMode('blend-60fps', total);
          } else {
            setPetFrame(frames[i0], true);
            setRenderMode('img', 0);
          }
        }
      }
      clipRaf = requestAnimationFrame(step);
    };
    clipRaf = requestAnimationFrame(step);
  }

  function startFrameLoop(frames: string[], frameMs = 140, _instant = false, actionKey: string | null = null): void {
    startSmoothClip(actionKey, frames, frameMs, true);
  }

  // Phase-locked 60fps celebratory jump using 9-frame celebrate strip (cheer -> jump -> cheer) mapped to elevation!
  function startCelebrateJump(cheerFrame: string, jumpFrame: string): void {
    if (gaitRaf !== null) { cancelAnimationFrame(gaitRaf); gaitRaf = null; }
    if (clipRaf !== null) { cancelAnimationFrame(clipRaf); clipRaf = null; }
    if (runTimer !== null) { window.clearInterval(runTimer); runTimer = null; }
    const celStrip = getStripFor(currentPersona, 'celebrate');
    getCachedImage(cheerFrame);
    getCachedImage(jumpFrame);
    const tCfg = PERSONA_TEMPERAMENT[currentPersona] || PERSONA_TEMPERAMENT.neon;
    const startTs = performance.now();
    const cycleMs = tCfg.celCycleMs;
    const jumpPeak = tCfg.celHeightPx;
    if (paused || document.hidden || collapsed) {
      setPetFrame(cheerFrame, true);
      return;
    }
    const step = (now: number) => {
      if (paused || collapsed || document.hidden) {
        gaitRaf = null;
        return;
      }
      const p = ((now - startTs) % cycleMs) / cycleMs;
      let y = 0;
      let sy = 1;
      let sx = 1;
      let jumpBlend = 0;
      if (p < 0.15) {
        const t = p / 0.15;
        sy = 1 - 0.045 * Math.sin(t * Math.PI);
        sx = 1 / Math.sqrt(sy);
        jumpBlend = 0;
      } else if (p < 0.27) {
        const t = (p - 0.15) / 0.12;
        y = -4 * t;
        sy = 1 + 0.024 * (1 - t);
        sx = 1 / Math.sqrt(sy);
        jumpBlend = Math.sin(t * (Math.PI / 2)) * 0.55;
      } else if (p < 0.73) {
        const t = (p - 0.27) / 0.46;
        y = -4 - jumpPeak * Math.sin(t * Math.PI);
        sy = 1 + 0.018 * Math.sin(t * Math.PI);
        sx = 1 / Math.sqrt(sy);
        jumpBlend = 0.55 + 0.45 * Math.sin(t * Math.PI);
      } else if (p < 0.85) {
        const t = (p - 0.73) / 0.12;
        y = -4 * (1 - t);
        sy = 1 + 0.018 * t;
        sx = 1 / Math.sqrt(sy);
        jumpBlend = Math.cos(t * (Math.PI / 2)) * 0.55;
      } else {
        const t = (p - 0.85) / 0.15;
        sy = 1 - 0.035 * Math.sin(t * Math.PI);
        sx = 1 / Math.sqrt(sy);
        jumpBlend = 0;
      }
      if (celStrip && celStrip.ready && !celStrip.failed) {
        drawCanvasStripBlend(celStrip, jumpBlend * (celStrip.cols - 1), false);
        setRenderMode('strip-60fps', celStrip.cols);
      } else {
        const drew = drawCanvasImagePair(cheerFrame, jumpFrame, jumpBlend);
        if (drew) {
          setRenderMode('blend-60fps', 2);
        } else {
          setPetFrame(jumpBlend >= 0.5 ? jumpFrame : cheerFrame, true);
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

  interface PatrolCfg {
    span: number;
    speed: number;
    cycleSec: number;
    bouncePx: number;
    leanDeg: number;
    singleLap?: boolean;
    onDone?: () => void;
  }

  const CODING_SPEED_MS: Record<PersonaId, number> = {
    hydrogen: 75,
    helium: 95,
    sonnet: 115,
    neon: 165,
    carbon: 210,
    opus: 245,
  };
  const CODING_BEAT_SEC: Record<PersonaId, number> = {
    hydrogen: 0.75,
    helium: 0.88,
    sonnet: 1.00,
    neon: 1.25,
    carbon: 1.75,
    opus: 2.10,
  };
  const TASK_SPEED_MS: Record<PersonaId, number> = {
    hydrogen: 165,
    helium: 180,
    sonnet: 195,
    neon: 230,
    carbon: 250,
    opus: 265,
  };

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
    frames.forEach((f) => getCachedImage(f));
    getCachedImage(idleFrame);

    const tick = (now: number) => {
      if (paused || collapsed || document.hidden) {
        gaitRaf = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - gaitLastTs) / 1000));
      gaitLastTs = now;

      let y = 0;
      let sx = 1;
      let sy = 1;
      let lean = 0;

      if (mode === 'skid') {
        const p = Math.min(1, (now - skidStartAt) / SKID_MS);
        const slideFrac = 1 - (1 - p) * (1 - p);
        gaitX = skidStartX + skidOldDir * skidDist * slideFrac;
        disableCanvasLayer();
        setPetFrame(frames[0], true);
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
        disableCanvasLayer();
        setPetFrame(idleFrame, true);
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
            drawCanvasStripBlend(runStrip, normPhase * runStrip.cols, true);
            setRenderMode('strip-60fps', runStrip.cols);
          } else {
            const fPos = normPhase * frames.length;
            const i0 = Math.floor(fPos) % frames.length;
            const i1 = (i0 + 1) % frames.length;
            const drew = drawCanvasImagePair(frames[i0], frames[i1], fPos - Math.floor(fPos));
            if (drew) {
              setRenderMode('blend-60fps', frames.length);
            } else {
              setPetFrame(frames[i0]);
            }
          }
        }

        y = 0;
        sy = 1;
        sx = 1;
        lean = 0;
        petFlip.dataset.dir = String(gaitDir);
        petFlip.style.transform = `scaleX(${gaitDir})`;
      }

      actor.style.transform = `translate3d(${gaitX.toFixed(1)}px, 0px, 0)`;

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
    const winkFrame = pack.wink || openFrame;

    // Natural silky 60fps anime eye-blink every 3.2 - 5.0s using 9-frame blink strip
    const queueBlink = () => {
      const wait = 3200 + Math.random() * 1800;
      idleBlinkTimer = window.setTimeout(() => {
        if (lastMood !== 'idle' || stage.dataset.beat !== 'idle-wink' || paused || collapsed) return;
        const blinkStrip = getStripFor(currentPersona, 'blink');
        getCachedImage(openFrame);
        getCachedImage(winkFrame);
        const bt0 = performance.now();
        const bDur = 260;
        const bStep = (now: number) => {
          if (lastMood !== 'idle' || stage.dataset.beat !== 'idle-wink' || paused || collapsed) {
            clipRaf = null;
            return;
          }
          const p = Math.min(1, (now - bt0) / bDur);
          const u = Math.sin(p * Math.PI);
          if (blinkStrip && blinkStrip.ready && !blinkStrip.failed) {
            drawCanvasStripBlend(blinkStrip, u * (blinkStrip.cols - 1), false);
            setRenderMode('strip-60fps', blinkStrip.cols);
          } else {
            const drew = drawCanvasImagePair(openFrame, winkFrame, u);
            if (!drew) setPetFrame(u >= 0.5 ? winkFrame : openFrame, true);
          }
          if (p < 1) {
            clipRaf = requestAnimationFrame(bStep);
          } else {
            clipRaf = null;
            disableCanvasLayer();
            setPetFrame(openFrame, true);
            queueBlink();
          }
        };
        clipRaf = requestAnimationFrame(bStep);
      }, wait);
    };
    queueBlink();

    // Gentle spontaneous mini-beat paced by persona temperament
    const idleCfg = PERSONA_TEMPERAMENT[currentPersona] || PERSONA_TEMPERAMENT.neon;
    idleChoreoTimer = window.setTimeout(() => {
      if (lastMood !== 'idle' || paused || collapsed || document.hidden) return;
      const roll = Math.random();
      if (roll < 0.40) {
        const runFrames = [pack.run1, pack.run2, pack.run3, pack.run4].filter(Boolean) as string[];
        if (runFrames.length >= 2) {
          stage.dataset.beat = 'idle-stroll';
          setFamiliarShape(true, 'happy', true);
          startPatrolGait(runFrames, openFrame, {
            span: 24,
            speed: Math.round(idleCfg.exploreSpeed * 0.78),
            cycleSec: Math.min(0.84, idleCfg.exploreCycleSec * 1.12),
            bouncePx: 0,
            leanDeg: 0,
            singleLap: true,
            onDone: () => {
              resetActorAndBuddyTransforms();
              if (lastMood === 'idle') {
                stage.dataset.beat = 'idle-wink';
                setFamiliarShape(false, 'normal', false);
                setPetFrame(openFrame);
                scheduleIdleChoreo(pack);
              }
            },
          });
          return;
        }
      } else if (roll < 0.72) {
        stage.dataset.beat = 'idle-cheer';
        setFamiliarShape(true, 'happy', true);
        setPetFrame(pack.cheer || pack.greet || pack.jump || openFrame);
        idleRestoreTimer = window.setTimeout(() => {
          if (lastMood === 'idle') {
            stage.dataset.beat = 'idle-wink';
            setFamiliarShape(false, 'normal', false);
            setPetFrame(openFrame);
            scheduleIdleChoreo(pack);
          }
        }, 1500);
        return;
      } else {
        stage.dataset.beat = 'idle-read';
        setFamiliarShape(false, 'normal', false);
        const fPack = getFestivalOnlyPack(currentPersona);
        const baseP = PERSONA_SPRITES[currentPersona] || PERSONA_SPRITES.neon;
        const hasFestRead = Boolean(fPack?.read1 && fPack?.read2);
        const rFrames = hasFestRead
          ? [fPack!.read1!, fPack!.read2!]
          : ([baseP.read1 || baseP.read, baseP.read2].filter(Boolean) as string[]);
        if (rFrames.length > 1) {
          startSmoothClip('read', rFrames, idleCfg.readFrameMs, 'pageflip', !hasFestRead && currentFestival !== 'normal');
        } else {
          setPetFrame(rFrames[0] || openFrame);
        }
        idleRestoreTimer = window.setTimeout(() => {
          if (lastMood === 'idle') {
            if (clipRaf !== null) { cancelAnimationFrame(clipRaf); clipRaf = null; }
            disableCanvasLayer();
            stage.dataset.beat = 'idle-wink';
            setPetFrame(openFrame);
            scheduleIdleChoreo(pack);
          }
        }, 2800);
        return;
      }
      scheduleIdleChoreo(pack);
    }, idleCfg.idleStrollMinMs + Math.random() * 4000);
  }

  function getStateSpec(mood: PetMood, personaId: PersonaId = currentPersona): BeatSpec & { forceBase?: boolean } {
    const base = PERSONA_SPRITES[personaId] || PERSONA_SPRITES.neon;
    const fPack = getFestivalOnlyPack(personaId);
    const pack = getActiveSprites(personaId);
    const t = PERSONA_TEMPERAMENT[personaId] || PERSONA_TEMPERAMENT.neon;
    const openIdle = pack.idle_open || pack.greet || pack.wink || SPRITES.wink;
    const runFrames = [pack.run1, pack.run2, pack.run3, pack.run4].filter(Boolean) as string[];
    const framesRun = runFrames.length > 0 ? runFrames : [openIdle];
    const hasFestCode = Boolean(fPack?.coding1 && fPack?.coding2);
    const codeFrames = hasFestCode
      ? [fPack!.coding1!, fPack!.coding2!]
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
        return { beat: 'coding', frames: codeFrames.length > 0 ? codeFrames : [openIdle], frameMs: t.codeMs, forceBase: !hasFestCode && currentFestival !== 'normal' };
      case 'reading': {
        const hasFestRead = Boolean(fPack?.read1 && fPack?.read2);
        const rFrames = hasFestRead
          ? [fPack!.read1!, fPack!.read2!]
          : ([base.read1 || base.read, base.read2].filter(Boolean) as string[]);
        return { beat: 'reading', frames: rFrames.length > 0 ? rFrames : [openIdle], frameMs: t.readFrameMs, forceBase: !hasFestRead && currentFestival !== 'normal' };
      }
      case 'compacting': {
        const cFrames = [pack.compact1, pack.compact2].filter(Boolean) as string[];
        return { beat: 'compacting', frames: cFrames.length > 0 ? cFrames : [base.read1 || openIdle], frameMs: t.compactMs, forceBase: currentFestival !== 'normal' && !(fPack?.compact1 && fPack?.compact2) };
      }
      case 'summoning': {
        const sFrames = [pack.summon1, pack.summon2].filter(Boolean) as string[];
        return { beat: 'summoning', frames: sFrames.length > 0 ? sFrames : [openIdle], frameMs: t.summonMs };
      }
      case 'drawing': {
        const dFrames = [base.draw1 || base.read1 || openIdle, base.draw2 || base.greet || openIdle].filter(Boolean) as string[];
        return { beat: 'drawing', frames: dFrames.length > 0 ? dFrames : [openIdle], frameMs: t.drawMs, forceBase: currentFestival !== 'normal' };
      }
      case 'bg_tasks': {
        const bFrames = [base.bg1 || base.greet || base.wink, base.bg2 || base.read1 || base.think1].filter(Boolean) as string[];
        return { beat: 'bg_tasks', frames: bFrames.length > 0 ? bFrames : [openIdle], frameMs: t.bgMs, forceBase: currentFestival !== 'normal' };
      }
      case 'handoff_commander':
        return { beat: 'handoff_commander', frames: [openIdle] };
      case 'handoff_executor':
        return { beat: 'handoff_executor', frames: [openIdle] };
      case 'running': {
        const hasFestSew = Boolean(fPack?.sew1 && fPack?.sew2);
        const sewFrames = hasFestSew
          ? [fPack!.sew1!, fPack!.sew2!]
          : ([base.sew1, base.sew2].filter(Boolean) as string[]);
        return { beat: 'running', frames: sewFrames.length > 0 ? sewFrames : [openIdle], frameMs: t.sewFrameMs, forceBase: !hasFestSew && currentFestival !== 'normal' };
      }
      case 'exploring':
        return { beat: 'pace', frames: framesRun, frameMs: 145, flipCycle: true, patrolMs: 4200 };
      case 'working': {
        const hasFestSew = Boolean(fPack?.sew1 && fPack?.sew2);
        const wFrames = hasFestSew
          ? [fPack!.sew1!, fPack!.sew2!]
          : ([base.sew1, base.sew2].filter(Boolean) as string[]);
        return { beat: 'working', frames: wFrames.length > 0 ? wFrames : [openIdle], frameMs: Math.round(t.sewFrameMs * 1.15), forceBase: !hasFestSew && currentFestival !== 'normal' };
      }
      case 'greet':
        return { beat: 'greet', frames: [openIdle, pack.cheer || pack.greet || openIdle], frameMs: 520 };
      case 'happy':
        return { beat: 'happy', frames: [openIdle, pack.cheer || pack.greet || openIdle], frameMs: 360 };
      case 'celebrate':
        return { beat: 'celebrate', frames: celFrames.length > 0 ? celFrames : [openIdle], frameMs: 340 };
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

  function localizedBubbleForMood(mood: PetMood, fallbackText: string, toolName = ''): string {
    const tLabels = TOOL_LABELS_I18N[currentLang];
    const mMap = MOOD_I18N[currentLang];
    const claudeMap = CLAUDE_BUBBLES_I18N[currentLang];
    const tempMap = TEMPERAMENT_I18N[currentLang][currentPersona];
    if (mood === 'thinking') {
      return tempMap?.thinkBubble || mMap.thinking.bubble;
    }
    if (toolName && tLabels[toolName] && mood !== 'error' && mood !== 'celebrate' && mood !== 'quota_warn' && mood !== 'compacting') {
      return tLabels[toolName];
    }
    if (mood === 'greet' && currentFestival !== 'normal') {
      const fm = FESTIVAL_I18N[currentLang][currentFestival];
      return isClaudePersona(currentPersona) ? fm.greetClaude : fm.greet;
    }
    if (isClaudePersona(currentPersona) && claudeMap[mood]) {
      return claudeMap[mood];
    }
    if (mMap[mood]?.bubble) return mMap[mood].bubble;
    return fallbackText || '';
  }

  function formatBubbleForPersona(text: string, mood: PetMood): string {
    const hasCjk = /[\u4e00-\u9fff]/.test(text);
    if (currentLang === 'en' && hasCjk) {
      return localizedBubbleForMood(mood, '', lastSnap?.toolName || '');
    }
    if (mood === 'thinking') {
      return TEMPERAMENT_I18N[currentLang][currentPersona]?.thinkBubble || text;
    }
    if (!isClaudePersona(currentPersona)) return text;
    if (CLAUDE_BUBBLES_I18N[currentLang][mood] && (!text || text.includes('喵') || /\bnya\b/i.test(text))) {
      return CLAUDE_BUBBLES_I18N[currentLang][mood]!;
    }
    return text.replace(/喵[~？!！…\s]*/g, '').replace(/\bnya~?\b/gi, '').replace(/✦/g, '✳').trim();
  }

  function applyBubble(mood: PetMood): void {
    const now = Date.now();
    if (interactBubbleText && now < interactBubbleUntil) {
      if (!showBubble) {
        bubbleEl.classList.remove('visible');
        stage.classList.remove('has-bubble');
        return;
      }
      bubbleEl.textContent = interactBubbleText;
      bubbleEl.classList.add('visible');
      bubbleEl.classList.remove('warn');
      bubbleEl.classList.add('gold');
      const prev = stage.classList.contains('has-bubble');
      stage.classList.add('has-bubble');
      if (!prev && cardOpen) notifyLayoutChange();
      return;
    }
    if (!showBubble) {
      const prev = stage.classList.contains('has-bubble');
      bubbleEl.classList.remove('visible');
      stage.classList.remove('has-bubble');
      if (prev && cardOpen) notifyLayoutChange();
      return;
    }
    const raw = lastCustomBaseBubble;
    const text = raw ? formatBubbleForPersona(raw, mood) : '';
    const isVis = Boolean(text && (lastPreviewMode || ACTIVE_BUBBLE_MOODS.has(mood)));
    if (isVis) {
      bubbleEl.textContent = text;
      bubbleEl.classList.add('visible');
      bubbleEl.classList.toggle('warn', mood === 'error' || mood === 'quota_warn');
      bubbleEl.classList.toggle('gold', mood === 'celebrate' || mood === 'happy' || mood === 'running');
    } else {
      bubbleEl.classList.remove('visible');
    }
    const prev = stage.classList.contains('has-bubble');
    stage.classList.toggle('has-bubble', isVis);
    if (prev !== isVis && cardOpen) notifyLayoutChange();
  }

  function triggerPoseBlend(): void {
    petImg.classList.remove('pose-blend');
    void petImg.offsetWidth;
    petImg.classList.add('pose-blend');
  }

  const CANVAS_DRIVEN_MOODS = new Set<PetMood>([
    'running', 'working', 'exploring', 'celebrate', 'coding', 'reading',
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

    // Update shape-shifting Starlight Familiar 2.0 form, face & hearts to match mood!
    const tCfg = PERSONA_TEMPERAMENT[currentPersona] || PERSONA_TEMPERAMENT.neon;
    if (mood === 'running' || mood === 'exploring' || mood === 'working') {
      setFamiliarShape(true, 'happy', true);
    } else if (mood === 'coding' || mood === 'bg_tasks') {
      setFamiliarShape(true, 'happy', mood === 'coding');
    } else if (mood === 'celebrate' || mood === 'happy' || mood === 'greet') {
      setFamiliarShape(true, 'happy', true);
    } else if (mood === 'handoff_commander' || mood === 'handoff_executor') {
      setFamiliarShape(false, 'happy', true);
    } else if (mood === 'thinking') {
      setFamiliarShape(false, tCfg.tier === 'turbo' ? 'warn' : 'normal', false);
    } else if (mood === 'sleepy') {
      setFamiliarShape(true, 'sleep', false);
    } else if (mood === 'error' || mood === 'surprised' || mood === 'quota_warn') {
      setFamiliarShape(false, 'warn', false);
    } else {
      setFamiliarShape(false, 'normal', false);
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
        pendingLiveHandoff = null;
        if (fromSrc && (fromSrc !== openIdle || fromPid !== currentPersona)) {
          startHandoffMorph(fromSrc, openIdle, dir, 1450, fromPid, currentPersona);
        } else {
          startHandoffPreviewLoop(dir);
        }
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
      if (spec.frames.length <= 1) {
        disableCanvasLayer();
        setPetFrame(spec.frames[0] || openIdle, true);
        setRenderMode('img', 0);
      } else {
        startSmoothClip('think', spec.frames, spec.frameMs || tCfg.thinkFrameMs, true, fb);
      }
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
      startSmoothClip('summon', spec.frames, spec.frameMs || tCfg.summonMs, true, fb);
      return;
    }
    if (mood === 'greet' || mood === 'happy') {
      startSmoothClip('greet', spec.frames, spec.frameMs || 420, true, fb);
      return;
    }
    if (mood === 'bg_tasks') {
      startSmoothClip('bg', spec.frames, spec.frameMs || tCfg.bgMs, true, fb);
      return;
    }
    if (mood === 'idle') {
      setPetFrame(openIdle);
      scheduleIdleChoreo(pack);
      return;
    }
    if (spec.frames.length > 1) {
      startFrameLoop(spec.frames, spec.frameMs || 140);
    } else {
      setPetFrame(spec.frames[0]);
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

  function renderAffectionUi(): void {
    const lv = Math.max(1, Math.floor(localAffection / 25) + 1);
    const pct = Math.max(4, Math.min(100, Math.round(((localAffection % 25) / 25) * 100)));
    hcAffLv.textContent = `♡ Lv.${lv}`;
    hcAffFill.style.width = `${pct}%`;
    hcAffStats.textContent = UI_STRINGS[currentLang].affectionFmt(localAffection, localPats, localPlays);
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

  hoverCard.addEventListener('transitionend', () => opts?.onLayoutChange?.());
  buddyWheel.addEventListener('transitionend', () => opts?.onLayoutChange?.());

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
    buddyBtn.classList.remove('spinning', 'burst', 'shy');
    void buddyBtn.offsetWidth;
    buddyBtn.classList.add('spinning', 'burst');
    if (shy) buddyBtn.classList.add('shy');
    window.setTimeout(() => buddyBtn.classList.remove('spinning', 'burst', 'shy'), 750);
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
    if (!cfg?.silent) {
      playBuddyFx(false);
      showBuddyToast(showBubble ? UI_STRINGS[currentLang].toastBubbleOn : UI_STRINGS[currentLang].toastBubbleOff, 1400);
    }
  }

  function setDragging(dragging: boolean): void {
    isDraggingState = Boolean(dragging);
    stage.classList.toggle('is-dragging', isDraggingState);
    if (isDraggingState) {
      actorPressDown = false;
      actorPressTravel = 0;
      actorPressStroked = false;
      strokeLastPt = null;
      strokeAccum = 0;
    }
  }

  function applyLangUi(): void {
    const ui = UI_STRINGS[currentLang];
    const pMap = PERSONA_I18N[currentLang];
    const fMap = FESTIVAL_I18N[currentLang];

    hcLangBtn.textContent = ui.langBtnLabel;
    hcLangBtn.title = ui.langBtnTitle;
    hcRefreshBtn.title = ui.refreshTitle;
    hcRefreshBtn.setAttribute('aria-label', ui.refreshTitle);
    hcBubbleBtn.title = ui.bubbleBtnTitle;
    hcTopPinBtn.title = ui.pinTopBtnTitle;
    hcClose.setAttribute('aria-label', ui.closeLabel);
    hcClose.title = ui.closeTitle;
    hcCtxLabel.textContent = ui.contextLabel;
    hcSwAuto.textContent = ui.autoBtn;
    hcSwAuto.title = ui.autoModelTitle;
    hcSwList.querySelectorAll<HTMLButtonElement>('.sw-dot').forEach((btn) => {
      const pid = btn.dataset.pid as PersonaId;
      if (pid && pMap[pid]) {
        btn.title = `${ui.previewPrefix}${pMap[pid].name} (${pMap[pid].role})`;
      }
    });
    hcWbLbl.textContent = ui.wardrobeLabel;
    hcWbList.querySelectorAll<HTMLButtonElement>('.wb-btn').forEach((btn) => {
      const om = (btn.dataset.om || 'auto') as OutfitMode;
      if (om === 'auto') {
        btn.textContent = ui.autoBtn;
        btn.title = ui.wardrobeAutoTitle;
      } else if (fMap[om]) {
        btn.title = fMap[om].name;
      }
    });
    hcPoolHead.textContent = ui.quotaPoolsTitle;
    hcSessHead.textContent = ui.sessionsTitle;
    hcAutoBtn.textContent = ui.autoFollowBtn;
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
    perchPin.title = ui.perchPinTitle;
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
    applyPinUi(localPinnedId);
    applyPersonaUi(currentPersona);
    renderAffectionUi();
    updateClonePillsAndSlots(activeCloneDom.size);
    updateCountdowns();
    if (lastSnap) {
      renderGroupsAndSessionsFromSnap(lastSnap);
    } else {
      hcGroups.innerHTML = `<div class="hc-g-row"><span class="g-lbl">--</span><span class="g-pct">--</span><span class="g-rst">${escHtml(ui.noQuotaData)}</span></div>`;
      hcCtxVal.textContent = ui.noData;
      hcSource.textContent = `${ui.sourcePrefix}transcript + agy`;
    }
    if (lastMood) {
      lastCustomBaseBubble = localizedBubbleForMood(lastMood, '', lastSnap?.toolName || '');
      applyBubble(lastMood);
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

  buddyBtn.addEventListener('pointerdown', (e) => {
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
  buddyBtn.addEventListener('pointercancel', cancelStarLong);
  buddyBtn.addEventListener('pointerleave', cancelStarLong);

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
      showBuddyToast(next ? UI_STRINGS[currentLang].toastBubbleOn : UI_STRINGS[currentLang].toastBubbleOff, 1400);
      opts?.onBuddyToggleBubble?.(next);
      return;
    }
    if (starClickTimer !== null) window.clearTimeout(starClickTimer);
    starClickTimer = window.setTimeout(() => {
      starClickTimer = null;
      playBuddyFx(false);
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
  const PERSONA_TOUCH_LINES: Record<PersonaId, {
    pokeHead: string; pokeCheek: string; pokeBody: string; pokeCombo: string;
    petHead: string; petBody: string; petPurr: string;
  }> = {
    neon: {
      pokeHead: '哎呀~ 别戳呆毛喵 ✦', pokeCheek: '脸颊软软的吧喵♡', pokeBody: '我在认真看呢喵~',
      pokeCombo: '喵呜！再戳要反击啦 ✦', petHead: '呼噜噜~ 摸头好舒服喵♡', petBody: '贴贴能量 +2 喵~', petPurr: '尾巴摇不停啦喵♡♡',
    },
    carbon: {
      pokeHead: '……别碰耳机喵。', pokeCheek: '哼，这次先原谅你喵。', pokeBody: '有任务直接吩咐就行喵。',
      pokeCombo: '够、够了啦！有点痒喵…', petHead: '……还蛮舒服的喵。', petBody: '勉强让你多摸一下喵♡', petPurr: '呼噜…别说出去喵♡',
    },
    helium: {
      pokeHead: '哇啊！护目镜歪啦喵⚡', pokeCheek: '能量满格！随时起飞喵！', pokeBody: '戳戳提速 120% 喵！',
      pokeCombo: '哈哈好痒呀别停喵⚡', petHead: '咻——摸头充能成功喵♡', petBody: '冲刺心情超棒喵！', petPurr: '呼噜噜！起飞咯喵♡♡',
    },
    hydrogen: {
      pokeHead: '呀~ 双马尾晃起来了喵', pokeCheek: '软乎乎的嘛喵♡', pokeBody: '需要我帮忙吗喵~',
      pokeCombo: '呜哇好痒喵~ ♡', petHead: '唔嗯~ 再多摸摸头喵♡', petBody: '最喜欢和你贴贴喵~', petPurr: '幸福到飘起来啦喵♡♡',
    },
    opus: {
      pokeHead: '轻点哦，眼镜要滑啦 ✳', pokeCheek: '呵呵，是在提醒我休息吗？', pokeBody: '随时准备深度推演 ✳',
      pokeCombo: '真拿你没办法呀，笑 ✳', petHead: '很温柔呢，谢谢你 ✳', petBody: '心情瞬间沉淀下来了 ♡', petPurr: '被治愈到了，继续并肩吧 ✳',
    },
    sonnet: {
      pokeHead: '呀~ 被你点到啦 ✳', pokeCheek: '嗯？想和我聊聊天吗？', pokeBody: '一直在这里陪着你 ✳',
      pokeCombo: '哈哈，真的好痒呀 ♡', petHead: '好温暖的抚摸，谢谢你 ✳', petBody: '感觉灵感都变温柔了 ♡', petPurr: '好开心，一直陪着你呀 ✳',
    },
  };

  let pokeStreak = 0;
  let pokeStreakTimer: number | null = null;
  let lastPokeSendAt = 0;
  let lastPetSendAt = 0;
  let strokeLastPt: { x: number; y: number; t: number } | null = null;
  let strokeAccum = 0;
  let strokeLastDir = 0;
  let strokeStreak = 0;
  let strokeStreakTimer: number | null = null;
  let strokeActiveUntil = 0;
  let actorPressDown = false;
  let actorPressStart = { x: 0, y: 0 };
  let actorPressTravel = 0;
  let actorPressStroked = false;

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

  function brieflyFlashHappyPose(): void {
    if (paused || collapsed) return;
    const curMood = (lastMood || 'idle') as PetMood;
    if (curMood !== 'idle' && curMood !== 'sleepy' && curMood !== 'happy' && curMood !== 'greet') return;
    const pack = getActiveSprites(currentPersona);
    const happySrc = pack.cheer || pack.greet || pack.wink;
    if (!happySrc) return;
    setPetFrame(happySrc, false);
    if (interactRestoreTimer !== null) window.clearTimeout(interactRestoreTimer);
    interactRestoreTimer = window.setTimeout(() => {
      interactRestoreTimer = null;
      const nowMood = (lastMood || 'idle') as PetMood;
      if (nowMood === 'idle' || nowMood === 'sleepy') {
        const p = getActiveSprites(currentPersona);
        setPetFrame(nowMood === 'sleepy' ? (p.sleep || p.wink) : (p.idle_open || p.wink));
      }
    }, 900);
  }

  function triggerPetInteraction(kind: 'pet' | 'poke', relX = 0.5, relY = 0.34, leanDir = 1): void {
    if (collapsed) return;
    const rx = Math.max(0.12, Math.min(0.88, relX));
    const ry = Math.max(0.12, Math.min(0.88, relY));
    const zone: 'head' | 'cheek' | 'body' = ry < 0.38 ? 'head' : (ry < 0.58 ? 'cheek' : 'body');
    const lines = (TOUCH_LINES_I18N[currentLang][currentPersona] || TOUCH_LINES_I18N[currentLang].neon);
    const isClaude = isClaudePersona(currentPersona);
    const now = Date.now();

    if (kind === 'poke') {
      pokeStreak += 1;
      if (pokeStreakTimer !== null) window.clearTimeout(pokeStreakTimer);
      pokeStreakTimer = window.setTimeout(() => { pokeStreak = 0; }, 1600);
      const combo = pokeStreak >= 3;
      petTouchWrap.classList.remove('tap-pop', 'tap-combo', 'pet-purr');
      void petTouchWrap.offsetWidth;
      petTouchWrap.classList.add(combo ? 'tap-combo' : 'tap-pop');
      spawnTouchRipple(rx, ry, combo ? '#F472B6' : (isClaude ? '#F6C177' : '#8B7CFF'));
      spawnTouchParticles(rx, ry, isClaude ? ['✳', '✨', '♡'] : ['✦', '✨', '♡'], combo ? 5 : 3);
      playBuddyFx(combo);
      brieflyFlashHappyPose();
      const msg = combo
        ? lines.pokeCombo
        : (zone === 'head' ? lines.pokeHead : (zone === 'cheek' ? lines.pokeCheek : lines.pokeBody));
      flashTouchBubble(msg, 2100);
      localAffection += 1;
      localPlays += 1;
      localInteractSyncUntil = now + 1800;
      renderAffectionUi();
      if (now - lastPokeSendAt >= 850) {
        lastPokeSendAt = now;
        opts?.onInteract?.('poke', { zone, streak: pokeStreak });
      }
      return;
    }

    // Petting / stroke response
    strokeStreak += 1;
    if (strokeStreakTimer !== null) window.clearTimeout(strokeStreakTimer);
    strokeStreakTimer = window.setTimeout(() => { strokeStreak = 0; }, 2200);
    const sustained = strokeStreak >= 2;
    petTouchWrap.style.setProperty('--pet-lean', `${leanDir >= 0 ? 3.6 : -3.6}deg`);
    petTouchWrap.classList.remove('tap-pop', 'tap-combo', 'pet-purr');
    void petTouchWrap.offsetWidth;
    petTouchWrap.classList.add('pet-purr', 'pet-blush');
    window.setTimeout(() => petTouchWrap.classList.remove('pet-blush'), 900);
    spawnTouchParticles(rx, ry, sustained ? ['♡', '💕', isClaude ? '✳' : '✦'] : ['♡', isClaude ? '✳' : '✦'], sustained ? 4 : 3);
    setFamiliarShape(true, 'happy', true);
    brieflyFlashHappyPose();
    const msg = sustained ? lines.petPurr : (zone === 'head' ? lines.petHead : lines.petBody);
    flashTouchBubble(msg, 2300);
    localAffection += 2;
    localPats += 1;
    localInteractSyncUntil = now + 1800;
    renderAffectionUi();
    if (now - lastPetSendAt >= 900) {
      lastPetSendAt = now;
      opts?.onInteract?.('pet', { zone, streak: strokeStreak });
    }
  }

  function handleActorStrokeMove(clientX: number, clientY: number, isPressed: boolean): void {
    if (collapsed) return;
    const rect = actor.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const inside = clientX >= rect.left - 8 && clientX <= rect.right + 8 && clientY >= rect.top - 8 && clientY <= rect.bottom + 8;
    if (!inside && !isPressed) {
      strokeLastPt = null;
      strokeAccum = 0;
      return;
    }
    const now = performance.now();
    if (!strokeLastPt || now - strokeLastPt.t > 650) {
      strokeLastPt = { x: clientX, y: clientY, t: now };
      strokeAccum = 0;
      strokeLastDir = 0;
      return;
    }
    const dx = clientX - strokeLastPt.x;
    const dy = clientY - strokeLastPt.y;
    const step = Math.hypot(dx, dy);
    if (step < 3) return;
    strokeLastPt = { x: clientX, y: clientY, t: now };
    strokeAccum += step;
    const dir = Math.abs(dx) >= 4 ? Math.sign(dx) : strokeLastDir;
    const reversed = strokeLastDir !== 0 && dir !== 0 && dir !== strokeLastDir;
    if (dir !== 0) strokeLastDir = dir;
    if (isPressed && strokeAccum >= 10) actorPressStroked = true;
    const nowMs = Date.now();
    if ((strokeAccum >= 44 || (reversed && strokeAccum >= 22)) && nowMs >= strokeActiveUntil) {
      strokeAccum = 0;
      strokeActiveUntil = nowMs + 420;
      const rx = (clientX - rect.left) / rect.width;
      const ry = (clientY - rect.top) / rect.height;
      triggerPetInteraction('pet', rx, ry, dir || 1);
    }
  }

  actor.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || isDraggingState) return;
    e.stopPropagation();
    if (wheelOpen) closeBuddyWheel();
    actorPressDown = true;
    actorPressStart = { x: e.clientX, y: e.clientY };
    actorPressTravel = 0;
    actorPressStroked = false;
    strokeLastPt = { x: e.clientX, y: e.clientY, t: performance.now() };
    strokeAccum = 0;
  });
  actor.addEventListener('pointermove', (e) => {
    if (isDraggingState) return;
    if (actorPressDown) {
      actorPressTravel = Math.max(actorPressTravel, Math.hypot(e.clientX - actorPressStart.x, e.clientY - actorPressStart.y));
      // When native host is active, pressed-pointer drags move the pet directly instead of stroking
      if (isNativeHost) return;
    }
    handleActorStrokeMove(e.clientX, e.clientY, actorPressDown);
  });
  actor.addEventListener('pointerup', (e) => {
    if (!actorPressDown || isDraggingState) {
      actorPressDown = false;
      return;
    }
    e.stopPropagation();
    const wasTap = actorPressTravel < 10 && !actorPressStroked;
    actorPressDown = false;
    if (wasTap) {
      const rect = actor.getBoundingClientRect();
      const rx = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
      const ry = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.36;
      triggerPetInteraction('poke', rx, ry, 1);
    }
  });
  actor.addEventListener('pointercancel', () => { actorPressDown = false; strokeLastPt = null; });
  actor.addEventListener('pointerleave', () => { actorPressDown = false; strokeLastPt = null; strokeAccum = 0; });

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

  function handleExternalActorHover(clientX: number, clientY: number): void {
    if (actorPressDown) return;
    handleActorStrokeMove(clientX, clientY, false);
  }

  function clearPendingTransition(): void {
    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    pendingTransition = null;
  }

  function commitMood(mood: PetMood, snap: TelemetrySnapshot, bubble: string, previewMode: boolean): void {
    clearPendingTransition();
    lastMood = mood;
    lastCustomBaseBubble = bubble;
    lastPreviewMode = previewMode;
    poseStartedAt = Date.now();
    stage.dataset.mood = mood;
    applyStatePose(mood, snap);
  }

  function clearSettleTimer(): void {
    if (settleTimer !== null) {
      window.clearTimeout(settleTimer);
      settleTimer = null;
    }
  }

  function applyMoodTransition(mood: PetMood, snap: TelemetrySnapshot, bubble: string, previewMode: boolean): void {
    const nowMs = Date.now();
    if (mood === lastMood) {
      clearPendingTransition();
      lastCustomBaseBubble = bubble;
      lastPreviewMode = previewMode;
      applyBubble(mood);
    } else if (lastMood === 'compacting' && !previewMode && mood !== 'error' && (nowMs - poseStartedAt) < COMPACT_HOLD_MS) {
      pendingTransition = { mood, snap, bubble, previewMode };
      const waitMs = Math.max(50, COMPACT_HOLD_MS - (nowMs - poseStartedAt));
      if (pendingTimer !== null) window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(() => {
        pendingTimer = null;
        if (pendingTransition) {
          const p = pendingTransition;
          pendingTransition = null;
          commitMood(p.mood, p.snap, p.bubble, p.previewMode);
        }
      }, waitMs);
    } else if (!lastMood || previewMode || PASSIVE_MOODS.has(lastMood) || PREEMPTIVE_MOODS.has(mood) || (nowMs - poseStartedAt) >= MIN_ACTION_MS) {
      commitMood(mood, snap, bubble, previewMode);
    } else {
      pendingTransition = { mood, snap, bubble, previewMode };
      if (pendingTimer === null) {
        const waitMs = Math.max(50, MIN_ACTION_MS - (nowMs - poseStartedAt));
        pendingTimer = window.setTimeout(() => {
          pendingTimer = null;
          if (pendingTransition) {
            const p = pendingTransition;
            pendingTransition = null;
            commitMood(p.mood, p.snap, p.bubble, p.previewMode);
          }
        }, waitMs);
      }
    }
  }

  function setCollapsed(val: boolean): void {
    collapsed = val;
    stage.classList.toggle('collapsed', collapsed);
    if (collapsed) {
      clearPendingTransition();
      clearSettleTimer();
      stopRunLoop();
      stopCloneTicker();
      setCardOpen(false);
    } else if (lastSnap && lastMood) {
      stage.classList.remove('expanding');
      void stage.offsetWidth;
      stage.classList.add('expanding');
      window.setTimeout(() => stage.classList.remove('expanding'), 380);
      applyStatePose(lastMood, lastSnap);
      syncCloneTicker();
    }
    opts?.onToggleCollapse?.(collapsed);
  }

  function setPaused(val: boolean): void {
    paused = Boolean(val);
    stage.classList.toggle('is-paused', paused);
    if (paused) {
      stopRunLoop();
      stopCloneTicker();
      stopCountdownTimer();
    } else {
      if (!collapsed && lastSnap && lastMood) {
        applyStatePose(lastMood, lastSnap);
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
  const BG_SLOTS_SOLO: Record<number, Array<{ x: number; b: number }>> = {
    1: [{ x: -96, b: 104 }],
    2: [{ x: -96, b: 104 }, { x: 96, b: 104 }],
    3: [{ x: -104, b: 98 }, { x: -86, b: 148 }, { x: 104, b: 104 }],
    4: [{ x: -106, b: 96 }, { x: -86, b: 146 }, { x: 86, b: 146 }, { x: 106, b: 96 }],
    5: [{ x: -108, b: 96 }, { x: -94, b: 144 }, { x: 0, b: 204 }, { x: 94, b: 144 }, { x: 108, b: 96 }],
    6: [{ x: -108, b: 96 }, { x: -98, b: 144 }, { x: -66, b: 192 }, { x: 66, b: 192 }, { x: 98, b: 144 }, { x: 108, b: 96 }],
  };
  // 2. BG_SLOTS_ELEVATED: when shadow clones are ALSO active, gears glide smoothly to the upper sky halo (b >= 178px, clear of ALL clones!)
  const BG_SLOTS_ELEVATED: Record<number, Array<{ x: number; b: number }>> = {
    1: [{ x: 0, b: 178 }],
    2: [{ x: -74, b: 178 }, { x: 74, b: 178 }],
    3: [{ x: -94, b: 178 }, { x: 0, b: 186 }, { x: 94, b: 178 }],
    4: [{ x: -104, b: 178 }, { x: -36, b: 186 }, { x: 36, b: 186 }, { x: 104, b: 178 }],
    5: [{ x: -102, b: 178 }, { x: 0, b: 178 }, { x: 102, b: 178 }, { x: -58, b: 222 }, { x: 58, b: 222 }],
    6: [{ x: -102, b: 178 }, { x: 0, b: 178 }, { x: 102, b: 178 }, { x: -102, b: 222 }, { x: 0, b: 222 }, { x: 102, b: 222 }],
  };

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

  function repositionBgDrones(): void {
    const hasClones = stage.classList.contains('has-clones') || activeCloneDom.size > 0 || pendingSpawnQueue.length > 0;
    const visible = activeBgDom.size;
    stage.classList.toggle('has-bg-elevated', hasClones && visible > 0);
    stage.classList.toggle('has-bg-tall', hasClones && visible >= 5);
    if (visible <= 0) return;
    const slots = bgSlotsFor(visible);
    let idx = 0;
    activeBgDom.forEach((el) => {
      const pos = slots[idx] || { x: 0, b: hasClones ? 186 : 146 };
      el.style.left = `calc(50% + ${pos.x}px)`;
      el.style.bottom = `${pos.b}px`;
      idx += 1;
    });
    notifyLayoutChange();
  }

  function renderBgTasks(list: BackgroundTaskItem[], totalCount: number): void {
    const shown = Math.max(totalCount, list.length);
    const hasClones = stage.classList.contains('has-clones') || activeCloneDom.size > 0 || pendingSpawnQueue.length > 0;
    const sig = list.map((t) => `${t.taskId}:${t.summary}:${t.isDaemon ? 1 : 0}`).join('|') + `#${shown}:${currentPersona}:${hasClones ? 1 : 0}`;
    if (sig === lastBgSig) return;
    lastBgSig = sig;
    lastBgTasksCache = list;
    lastBgShownCount = shown;

    const capped = list.slice(0, 6);
    const nextIds = new Set(capped.map((t) => t.taskId));

    // 1. Departing tasks pop into a mint checkmark + starlight confetti burst!
    for (const [tid, el] of [...activeBgDom.entries()]) {
      if (!nextIds.has(tid)) {
        activeBgDom.delete(tid);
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
          }
          notifyLayoutChange();
        }, 560);
      }
    }

    if (shown <= 0 && capped.length === 0) {
      bgTaskPill.classList.remove('show');
      hcBgRow.classList.remove('show');
      stage.classList.remove('has-bg-tasks', 'has-bg-elevated', 'has-bg-tall');
      notifyLayoutChange();
      return;
    }

    const slots = bgSlotsFor(Math.max(1, capped.length));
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
        el.className = `bg-drone bg-entering${idx % 2 === 1 ? ' rev' : ''}${isDaemon ? ' is-daemon' : ''}`;
        el.dataset.tid = t.taskId;
        el.style.left = `calc(50% + ${pos.x}px)`;
        el.style.bottom = `${pos.b}px`;
        el.style.setProperty('--d-color', color);
        el.style.setProperty('--d-glow', `${color}AA`);
        el.style.animationDelay = `${(idx * 0.24).toFixed(2)}s`;
        el.innerHTML = `${warpRingSvgHtml(color)}<span class="bg-drone-core">${gearSvgHtml(color, fill)}<b class="bg-num">${escHtml(labelNum)}</b></span><span class="bg-tag">${escHtml(rawTag)}</span>`;
        petBgOrbs.appendChild(el);
        activeBgDom.set(t.taskId, el);
        window.setTimeout(() => {
          el.classList.remove('bg-entering');
          const ring = el.querySelector('.bg-warp-ring');
          if (ring) ring.remove();
        }, 560);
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
        commitMood((lastSnap.mood in MOOD_LABELS ? lastSnap.mood : 'idle') as PetMood, lastSnap, lastSnap.bubble || '', false);
      }
    }
  }

  const isNativeHost = Boolean((window as unknown as { webkit?: { messageHandlers?: { hajimi?: unknown } } }).webkit?.messageHandlers?.hajimi);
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

  function applyPinUi(pinnedId: string): void {
    const isPinned = Boolean(pinnedId);
    const ui = UI_STRINGS[currentLang];
    hcPinBadge.textContent = isPinned ? `📌 ${ui.pinnedBadge}` : ui.autoBadge;
    hcPinBadge.classList.toggle('pinned', isPinned);
    hcAutoBtn.classList.toggle('is-auto', !isPinned);
    perch.classList.toggle('is-pinned', isPinned);
  }

  function handlePinSelect(targetId: string): void {
    const next = targetId && targetId === localPinnedId ? '' : targetId;
    localPinnedId = next;
    localPinOverrideUntil = Date.now() + 1400;
    applyPinUi(next);
    hcSessions.querySelectorAll<HTMLButtonElement>('.sess-row').forEach((btn) => {
      btn.classList.toggle('pinned', Boolean(next) && btn.dataset.cid === next);
    });
    opts?.onPinSession?.(next);
  }

  hcAutoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handlePinSelect('');
  });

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
    if (state === 'drawing') {
      return `<span class="c-fx c-fx-draw" data-state="drawing" aria-hidden="true">
        <svg viewBox="0 0 28 24" width="26" height="22">
          <path class="draw-stroke" d="M3 16 Q 12 3 23 11" fill="none" stroke="url(#paintGrad)" stroke-width="2.1" stroke-linecap="round" />
          <circle class="draw-dot" cx="23" cy="11" r="2.2" fill="#FBBC04" />
        </svg>
        <span style="position:absolute;right:-3px;top:-4px;font-size:10px;">🍌</span>
      </span>`;
    }
    if (state === 'thinking') {
      if (tier === 'turbo') return `<span class="c-fx c-fx-tangle" data-state="thinking" aria-hidden="true">🌀</span>`;
      if (tier === 'titan') return `<span class="c-fx c-fx-meditate" data-state="thinking" aria-hidden="true">✦</span>`;
      return `<span class="c-fx c-fx-think" data-state="thinking" aria-hidden="true">?</span>`;
    }
    if (state === 'coding') return `<span class="c-fx c-fx-code" data-state="coding" aria-hidden="true">{ }</span>`;
    if (state === 'reading') return `<span class="c-fx c-fx-read" data-state="reading" aria-hidden="true">📖</span>`;
    if (state === 'running') return `<span class="c-fx c-fx-task" data-state="running" aria-hidden="true">⚙</span>`;
    if (state === 'exploring') return `<span class="c-fx c-fx-run" data-state="exploring" aria-hidden="true"><i></i><i></i></span>`;
    return '';
  }

  const SUMMON_SEAL_MS = 920;
  const activeCloneDom = new Map<string, HTMLElement>();
  const activeCloneAnim = new Map<string, { frames: string[]; state: string; img: HTMLImageElement; every: number }>();
  const pendingSpawnQueue: SubagentClone[] = [];
  let cloneTick = 0;
  let cloneFrameTimer: number | null = null;
  let summonGateTimer: number | null = null;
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
    if (now - cloneLastStepAt >= 33) {
      cloneLastStepAt = now;
      cloneTick += 1;
      activeCloneAnim.forEach((info) => {
        const scaled = Math.max(1, info.every * 2);
        if (info.frames.length > 1 && cloneTick % scaled === 0) {
          const idx = Math.floor(cloneTick / scaled) % info.frames.length;
          const next = info.frames[idx];
          if (next && info.img.src !== next) info.img.src = next;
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
    cloneCountPill.textContent = shown > 8
      ? `✦ ${ui.clonesPillFmt(shown)} (+${shown - 8})`
      : `✦ ${ui.clonesPillFmt(shown)}`;
    cloneCountPill.classList.add('show');
    const prevClones = stage.classList.contains('has-clones');
    stage.classList.toggle('has-clones', true);
    repositionBgDrones();
    if (!prevClones) notifyLayoutChange();
    hcSubRow.textContent = currentLang === 'zh'
      ? `✦ 分身协同：${shown} 个子代理并行运行中`
      : `✦ Subagents: ${shown} clone(s) running in parallel`;
    hcSubRow.classList.add('show');
  }

  function materializeCloneNode(c: SubagentClone, totalHint: number): void {
    const cid = c.conversationId;
    if (activeCloneDom.has(cid)) return;
    const pid = (c.personaId in PERSONA_META ? c.personaId : 'neon') as PersonaId;
    const meta = PERSONA_META[pid];
    const frames = cloneFramesFor(pid, c.state);
    const el = document.createElement('div');
    el.className = `pet-clone entering slot-${Math.min(activeCloneDom.size, 7)}`;
    el.dataset.cid = cid;
    el.dataset.state = c.state;
    el.style.setProperty('--c-color', meta.color);
    el.style.setProperty('--c-glow', `${meta.color}88`);
    el.innerHTML = `<span class="c-spark">${pid === 'opus' || pid === 'sonnet' ? '✳' : '✦'}</span>${cloneFxHtml(c.state, pid)}<img src="${frames[0]}" alt="${escHtml(meta.name)}" draggable="false" />`;
    const imgEl = el.querySelector('img') as HTMLImageElement;
    petClones.appendChild(el);
    activeCloneDom.set(cid, el);
    activeCloneAnim.set(cid, { frames, state: c.state, img: imgEl, every: cloneEveryFor(pid, c.state) });
    syncCloneTicker();
    spawnSmokeBurst(el, 'poof-in');
    window.setTimeout(() => el.classList.remove('entering'), 460);
    updateClonePillsAndSlots(totalHint);
    notifyLayoutChange();
  }

  function removeCloneNodeWithSmoke(cid: string, totalHint: number): void {
    const el = activeCloneDom.get(cid);
    if (!el) return;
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

  function syncClonesWithSummonChoreo(list: SubagentClone[], totalCount: number): void {
    const capped = list.slice(0, 8);
    const nextIds = new Set(capped.map((c) => c.conversationId));

    // 1. Departures vanish IMMEDIATELY in a ninja smoke cloud ("嘭!")
    for (const cid of [...activeCloneDom.keys()]) {
      if (!nextIds.has(cid)) {
        removeCloneNodeWithSmoke(cid, Math.max(totalCount, capped.length));
      }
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
          if (!prevAnim || prevAnim.state !== c.state || prevAnim.frames[0] !== frames[0]) {
            img.src = frames[0];
          }
          activeCloneAnim.set(c.conversationId, { frames, state: c.state, img, every: cloneEveryFor(pid, c.state) });
        }
        if (existing.dataset.state !== c.state) {
          existing.dataset.state = c.state;
          const oldFx = existing.querySelector('.c-fx');
          if (oldFx) oldFx.remove();
          const fxHtml = cloneFxHtml(c.state, pid);
          if (fxHtml && img) img.insertAdjacentHTML('beforebegin', fxHtml);
        }
        const spark = existing.querySelector('.c-spark');
        if (spark) spark.textContent = pid === 'opus' || pid === 'sonnet' ? '✳' : '✦';
        existing.style.setProperty('--c-color', meta.color);
        existing.style.setProperty('--c-glow', `${meta.color}88`);
      } else if (!pendingSpawnQueue.some((q) => q.conversationId === c.conversationId)) {
        fresh.push(c);
      }
    }
    updateClonePillsAndSlots(activeCloneDom.size);
    syncCloneTicker();

    // 3. STRICT ORDER: New clones NEVER appear before the summoning hand-seal finishes!
    if (fresh.length === 0) return;
    pendingSpawnQueue.push(...fresh);
    notifyLayoutChange();
    if (summonGateTimer !== null) return;

    if (collapsed || paused) {
      // When collapsed/paused, materialize cleanly without forcing seal pose
      const batch = pendingSpawnQueue.splice(0, pendingSpawnQueue.length);
      batch.forEach((c) => materializeCloneNode(c, Math.max(totalCount, capped.length)));
      return;
    }

    preSummonMood = (lastMood && lastMood !== 'summoning' ? lastMood : 'idle') as PetMood;
    preSummonBubble = lastCustomBaseBubble;
    if (lastSnap) {
      commitMood('summoning', lastSnap, MOOD_LABELS.summoning.bubble, previewClones);
    } else {
      clearPendingTransition();
      lastMood = 'summoning';
      lastCustomBaseBubble = MOOD_LABELS.summoning.bubble;
      lastPreviewMode = previewClones;
      poseStartedAt = Date.now();
      stage.dataset.mood = 'summoning';
      applyStatePose('summoning', {} as TelemetrySnapshot);
    }
    summonGateTimer = window.setTimeout(() => {
      summonGateTimer = null;
      const batch = pendingSpawnQueue.splice(0, pendingSpawnQueue.length);
      batch.forEach((c, idx) => {
        window.setTimeout(() => {
          materializeCloneNode(c, Math.max(totalCount, activeCloneDom.size + batch.length - idx));
        }, idx * 65);
      });
      if (lastMood === 'summoning') {
        const restoreMood = (lastSnap?.mood && lastSnap.mood !== 'summoning' && lastSnap.mood in MOOD_LABELS
          ? lastSnap.mood
          : preSummonMood) as PetMood;
        const restoreBubble = restoreMood === preSummonMood ? preSummonBubble : (lastSnap?.bubble || MOOD_LABELS[restoreMood].bubble);
        window.setTimeout(() => {
          if (lastMood === 'summoning') {
            if (lastSnap) {
              commitMood(restoreMood, lastSnap, restoreBubble, false);
            } else {
              lastMood = restoreMood;
              lastCustomBaseBubble = restoreBubble;
              lastPreviewMode = false;
              stage.dataset.mood = restoreMood;
              applyStatePose(restoreMood, {} as TelemetrySnapshot);
            }
          }
        }, 260);
      }
    }, SUMMON_SEAL_MS);
  }

  function renderClones(list: SubagentClone[], totalCount: number): void {
    syncClonesWithSummonChoreo(list, totalCount);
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

  function renderGroupsAndSessionsFromSnap(snap: TelemetrySnapshot): void {
    const ui = UI_STRINGS[currentLang];
    const isZh = currentLang === 'zh';
    const ctx = snap.context;
    const ctxRatio = ctx?.available ? Math.max(0, Math.min(1, ctx.usedRatio)) : 0;
    const ctxHex = ctxRatio >= 0.9 ? '#F472B6' : ctxRatio >= 0.75 ? '#F6C177' : '#8B7CFF';
    const activeSess = (snap.sessions || []).find((s) => s.isActive);
    hcCtxModel.textContent = activeSess ? `· ${activeSess.modelShort}` : (snap.quota?.groupName ? `· ${shortGroupTitle(snap.quota.groupName)}` : '');
    hcCtxVal.textContent = ctx?.available ? `${fmtTokens(ctx.usedTokens)} / ${fmtTokens(ctx.limitTokens)}` : ui.noData;
    hcCtxPct.textContent = ctx?.available ? `${Math.round(ctxRatio * 100)}%` : '--';
    hcCtxBar.style.width = `${Math.round(ctxRatio * 100)}%`;
    hcCtxBar.style.background = ctxHex;

    const rawGroups = snap.quota?.allGroups && snap.quota.allGroups.length > 0
      ? snap.quota.allGroups
      : (snap.quota?.available
          ? [{ name: snap.quota.groupName || 'Quota', buckets: { '5h': snap.quota.fiveHour, weekly: snap.quota.weekly } }]
          : []);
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
          const bwLow = Boolean(bw?.available && bw.remainingPercent <= 5);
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

    const sessList = snap.sessions || [];
    if (sessList.length === 0) {
      hcSessSection.style.display = 'none';
    } else {
      hcSessSection.style.display = '';
      const titleCounts = new Map<string, number>();
      for (const s of sessList) {
        const base = s.title || (isZh ? `会话 #${s.shortId}` : `Session #${s.shortId}`);
        titleCounts.set(base, (titleCounts.get(base) || 0) + 1);
      }
      hcSessions.innerHTML = sessList
        .map((s) => {
          const isPin = Boolean(localPinnedId) && s.conversationId === localPinnedId;
          const m = (s.effectiveState in MOOD_LABELS ? s.effectiveState : 'idle') as PetMood;
          const stateText = MOOD_I18N[currentLang][m]?.label || s.actionLabel || MOOD_LABELS[m].label;
          const ctxStr = s.contextAvailable ? `${s.usedPercent}%` : '--';
          const ctxClr = s.usedPercent >= 90 ? '#F472B6' : s.usedPercent >= 75 ? '#F6C177' : '#C4B5FD';
          const baseTitle = s.title || (isZh ? `会话 #${s.shortId}` : `Session #${s.shortId}`);
          const sessTitle = (titleCounts.get(baseTitle) || 0) > 1 && !baseTitle.includes(s.shortId)
            ? `${baseTitle} · #${s.shortId}`
            : baseTitle;
          const tip = isZh
            ? `${sessTitle} (${isPin ? '再次点击取消锁定' : '点击锁定跟随此会话'})`
            : `${sessTitle} (${isPin ? 'Click again to unpin' : 'Click to pin session'})`;
          const pId = inferPersonaId(s.model, s.personaId);
          return `<button type="button" class="sess-row${s.isActive ? ' active' : ''}${isPin ? ' pinned' : ''}" data-cid="${escHtml(s.conversationId)}" title="${escHtml(tip)}">
            <i class="s-dot ${pId}"></i>
            <span class="s-col">
              <span class="s-title">${isPin ? '📌 ' : ''}${escHtml(sessTitle)}</span>
              <span class="s-meta">${escHtml(s.modelShort)} · ${escHtml(stateText.slice(0, 14))}</span>
            </span>
            <span class="s-ctx" style="color:${ctxClr}">${ctxStr}</span>
          </button>`;
        })
        .join('');
      hcSessions.querySelectorAll<HTMLButtonElement>('.sess-row').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          handlePinSelect(btn.dataset.cid || '');
        });
      });
    }
    updateCountdowns();
  }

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

    const nextPreviewMode = Boolean(previewMood || overrideBubble);
    const nextBubble = overrideBubble
      ? overrideBubble
      : previewMood
        ? localizedBubbleForMood(previewMood, MOOD_LABELS[previewMood].bubble)
        : ACTIVE_BUBBLE_MOODS.has(mood)
          ? localizedBubbleForMood(mood, snap.bubble || MOOD_LABELS[mood].bubble, snap.toolName || '')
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

    if (snap.festival && Date.now() >= localOutfitOverrideUntil) {
      const mode = (snap.festival.outfitMode || 'auto') as OutfitMode;
      currentOutfitMode = mode;
      applyWardrobeUi(mode);
      const fid = (snap.festival.activeFestival || 'normal') as FestivalId;
      if (fid !== currentFestival) {
        void setFestival(fid, mode);
      }
    }

    const prevRole = lastLiveOrchRole;
    const prevRenderedSrc = lastLiveRenderedSrc || currentFrameSrc;
    const nextRole = snap.orchestrator?.role || '';
    const autoRoleFlip = !nextPreviewMode
      && Boolean(snap.orchestrator?.enabled)
      && ((prevRole === 'commander' && nextRole === 'executor') || (prevRole === 'executor' && nextRole === 'commander'));
    const prevPersona = lastLivePersona || currentPersona;
    if (!nextPreviewMode && (mood === 'handoff_commander' || mood === 'handoff_executor' || autoRoleFlip)) {
      const dir: 'to-commander' | 'to-executor' =
        mood === 'handoff_commander' || nextRole === 'commander' ? 'to-commander' : 'to-executor';
      pendingLiveHandoff = { fromSrc: prevRenderedSrc, fromPersona: prevPersona, dir };
    }

    const targetPersona = overridePersona ?? inferPersonaId(snap.modelName, snap.personaId);
    if (targetPersona !== currentPersona) {
      switchPersonaIfNeeded(targetPersona, snap);
    } else {
      applyPersonaUi(targetPersona);
    }

    if (autoRoleFlip && mood !== 'handoff_commander' && mood !== 'handoff_executor' && pendingLiveHandoff) {
      const dir = pendingLiveHandoff.dir;
      const fromSrc = pendingLiveHandoff.fromSrc;
      const fromPid = pendingLiveHandoff.fromPersona;
      pendingLiveHandoff = null;
      const hMood: PetMood = dir === 'to-commander' ? 'handoff_commander' : 'handoff_executor';
      applyMoodTransition(hMood, snap, localizedBubbleForMood(hMood, ''), false);
      const nextPack = getActiveSprites(currentPersona);
      const nextSrc = nextPack.idle_open || nextPack.wink || SPRITES.wink;
      startHandoffMorph(fromSrc, nextSrc, dir, 1450, fromPid, currentPersona);
    } else {
      applyMoodTransition(mood, snap, nextBubble, nextPreviewMode);
    }

    if (!nextPreviewMode) {
      if (snap.orchestrator?.role) lastLiveOrchRole = snap.orchestrator.role;
      lastLiveRenderedSrc = currentFrameSrc;
      lastLivePersona = currentPersona;
    }

    // Zero-polling local settle timer (latch expiry -> thinking/idle -> sleepy)
    clearSettleTimer();
    const targetSettle = snap.settleState as PetMood | undefined;
    const settleAfterSec = Number(snap.settleAfterSeconds || 0);
    if (!nextPreviewMode && targetSettle && targetSettle in MOOD_LABELS && settleAfterSec > 0) {
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        let nextMood: PetMood = targetSettle;
        let settleBubble = MOOD_LABELS[nextMood].bubble;
        if (nextMood === 'idle' && (snap.alerts?.quotaLow || snap.alerts?.contextHigh)) {
          nextMood = 'quota_warn';
          settleBubble = snap.alerts.quotaLow
            ? UI_STRINGS[currentLang].quotaWarnFmt(snap.alerts.quotaMessage || '', isClaudePersona(currentPersona))
            : (snap.alerts.contextMessage || MOOD_I18N[currentLang].quota_warn.bubble);
        }
        applyMoodTransition(nextMood, snap, settleBubble, false);
        if (nextMood === 'idle') {
          settleTimer = window.setTimeout(() => {
            settleTimer = null;
            applyMoodTransition('sleepy', snap, MOOD_LABELS.sleepy.bubble, false);
          }, 120_000);
        }
      }, Math.max(200, Math.round(settleAfterSec * 1000)));
    }

    // Context top aura bar + active session context
    const ctx = snap.context;
    const ctxRatio = ctx?.available ? Math.max(0, Math.min(1, ctx.usedRatio)) : 0;
    const ctxColor = ctxRatio >= 0.9 ? '#F472B6' : ctxRatio >= 0.75 ? '#F6C177' : 'linear-gradient(90deg, #8B7CFF, #60A5FA)';
    const ctxHex = ctxRatio >= 0.9 ? '#F472B6' : ctxRatio >= 0.75 ? '#F6C177' : '#8B7CFF';
    ctxAuraFill.style.width = `${Math.round(ctxRatio * 100)}%`;
    ctxAuraFill.style.background = ctxColor;
    const activeSess = (snap.sessions || []).find((s) => s.isActive);
    hcCtxModel.textContent = activeSess ? `· ${activeSess.modelShort}` : (snap.quota?.groupName ? `· ${shortGroupTitle(snap.quota.groupName)}` : '');
    hcCtxVal.textContent = ctx?.available ? `${fmtTokens(ctx.usedTokens)} / ${fmtTokens(ctx.limitTokens)}` : UI_STRINGS[currentLang].noData;
    hcCtxPct.textContent = ctx?.available ? `${Math.round(ctxRatio * 100)}%` : '--';
    hcCtxBar.style.width = `${Math.round(ctxRatio * 100)}%`;
    hcCtxBar.style.background = ctxHex;

    // 5-hour quota cell on Frosted Starlight Perch (active/pinned session's group)
    const five = snap.quota?.fiveHour;
    const fiveAvail = Boolean(five?.available);
    const fivePct = fiveAvail ? five.remainingPercent : 0;
    const low5h = fiveAvail && five.remainingFraction < 0.25;
    num5h.textContent = fiveAvail ? `${fivePct}%` : '--';
    num5h.classList.toggle('low', low5h);
    dot5h.className = 'q-dot ' + (low5h ? 'low' : 'gold');
    bar5h.style.width = `${fivePct}%`;
    bar5h.style.background = low5h ? '#FB7185' : '#F6C177';

    // Weekly quota cell on Frosted Starlight Perch
    const wk = snap.quota?.weekly;
    const wkAvail = Boolean(wk?.available);
    const wkPct = wkAvail ? wk.remainingPercent : 0;
    const lowWk = wkAvail && wkPct <= 5;
    numWk.textContent = wkAvail ? `${wkPct}%` : '--';
    numWk.classList.toggle('low', lowWk);
    dotWk.className = 'q-dot ' + (lowWk ? 'low' : 'blue');
    barWk.style.width = `${wkPct}%`;
    barWk.style.background = lowWk ? '#FB7185' : 'linear-gradient(90deg, #60A5FA, #8B7CFF)';

    if (Date.now() >= localPinOverrideUntil) {
      localPinnedId = String(snap.pinnedConversationId || snap.profile?.pinnedConversationId || '');
    }
    applyPinUi(localPinnedId);
    renderGroupsAndSessionsFromSnap(snap);

    // Render concurrent subagent shadow clones + one-shot TTL auto-clear (zero polling)
    if (cloneExpireTimer !== null) {
      window.clearTimeout(cloneExpireTimer);
      cloneExpireTimer = null;
    }
    if (previewClones) {
      renderClones(PREVIEW_CLONES, PREVIEW_CLONES.length);
    } else {
      const liveSubs = snap.subagents || [];
      renderClones(liveSubs, snap.subagentCount || liveSubs.length);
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
      renderBgTasks(liveBg, snap.bgTaskCount || liveBg.length);
    }

    if (snap.profile && Date.now() >= localInteractSyncUntil) {
      if (typeof snap.profile.affection === 'number') localAffection = snap.profile.affection;
      if (typeof snap.profile.pats === 'number') localPats = snap.profile.pats;
      if (typeof snap.profile.plays === 'number') localPlays = snap.profile.plays;
      renderAffectionUi();
    }

    orbDot.classList.toggle('show', low5h || lowWk || Boolean(snap.alerts?.contextHigh));
    hcSource.textContent = `${ctx?.available ? 'transcript' : 'no-ctx'} · ${snap.quota?.available ? 'agy usage' : 'offline'}`;
    updateCountdowns();
  }

  let lastCardBelow = false;
  let lastBubbleBelow = false;
  let lastCardShiftX = 0;
  function setEdgeLayout(cardBelow: boolean, bubbleBelow: boolean, cardShiftX: number): void {
    const sx = Math.round(cardShiftX);
    const changed = cardBelow !== lastCardBelow || bubbleBelow !== lastBubbleBelow || sx !== lastCardShiftX;
    lastCardBelow = cardBelow;
    lastBubbleBelow = bubbleBelow;
    lastCardShiftX = sx;
    stage.classList.toggle('card-below', cardBelow);
    stage.classList.toggle('bubble-below', bubbleBelow);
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
    handleExternalActorHover,
    closeBuddyWheel,
    isBuddyWheelOpen: () => wheelOpen,
    triggerPetInteraction,
    getFpsMetrics: () => ({ renderedFrames: fpsRenderedFrames, mode: activeRenderMode, stripCols: activeStripCols }),
  };
}
