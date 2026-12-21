import type { Lang, PersonaId } from './i18n';

export interface BondTier {
  level: number;
  minAffection: number;
  icon: string;
  accent: string;
  title: Record<Lang, string>;
  perkSummary: Record<Lang, string>;
}

export const BOND_TIERS: BondTier[] = [
  {
    level: 1,
    minAffection: 0,
    icon: '♡',
    accent: '#F472B6',
    title: { en: 'First Starlight', zh: '初遇星光' },
    perkSummary: {
      en: 'Base click reactions & persona lines',
      zh: '基础点击互动与角色日常语录',
    },
  },
  {
    level: 2,
    minAffection: 25,
    icon: '♥',
    accent: '#F6C177',
    title: { en: 'Starlight Buddy', zh: '星夜搭档' },
    perkSummary: {
      en: 'Unlocks Lv.2 warm banter lines & double sparkle burst',
      zh: '解锁 Lv.2 熟络语录与双倍星光粒子',
    },
  },
  {
    level: 3,
    minAffection: 60,
    icon: '✦',
    accent: '#A78BFA',
    title: { en: 'Code Confidant', zh: '默契知己' },
    perkSummary: {
      en: 'Unlocks Lv.3 secret lines, heart-star particles & 2-click combo',
      zh: '解锁 Lv.3 隐藏语录、心星特效与 2 连击彩蛋',
    },
  },
  {
    level: 4,
    minAffection: 120,
    icon: '✧',
    accent: '#60A5FA',
    title: { en: 'Constellation Oath', zh: '星轨挚友' },
    perkSummary: {
      en: 'Unlocks Lv.4 deep-bond lines, prismatic stardust & shimmer crest',
      zh: '解锁 Lv.4 深羁绊语录、四色星尘雨与流光徽章',
    },
  },
  {
    level: 5,
    minAffection: 220,
    icon: '♛',
    accent: '#FBBF24',
    title: { en: 'Eternal Starlight', zh: '永恒星伴' },
    perkSummary: {
      en: 'MAX Crown badge, oath lines, combo celebration jump & constellation burst',
      zh: '满级皇冠徽章、誓约语录、连击欢呼跳跃与星图爆发',
    },
  },
];

export interface BondInfo {
  level: number;
  icon: string;
  accent: string;
  title: string;
  perkSummary: string;
  affection: number;
  progressPct: number;
  isMax: boolean;
  nextLevel: number | null;
  nextTitle: string | null;
  nextPerk: string | null;
  remainingToNext: number;
}

export function getBondInfo(affection: number, lang: Lang): BondInfo {
  const aff = Math.max(0, Math.floor(Number.isFinite(affection) ? affection : 0));
  let idx = 0;
  for (let i = BOND_TIERS.length - 1; i >= 0; i--) {
    if (aff >= BOND_TIERS[i].minAffection) {
      idx = i;
      break;
    }
  }
  const cur = BOND_TIERS[idx];
  const nxt = idx + 1 < BOND_TIERS.length ? BOND_TIERS[idx + 1] : null;
  let progressPct = 100;
  let remainingToNext = 0;
  if (nxt) {
    const span = Math.max(1, nxt.minAffection - cur.minAffection);
    progressPct = Math.max(4, Math.min(100, Math.round(((aff - cur.minAffection) / span) * 100)));
    remainingToNext = Math.max(0, nxt.minAffection - aff);
  }
  return {
    level: cur.level,
    icon: cur.icon,
    accent: cur.accent,
    title: cur.title[lang],
    perkSummary: cur.perkSummary[lang],
    affection: aff,
    progressPct,
    isMax: !nxt,
    nextLevel: nxt ? nxt.level : null,
    nextTitle: nxt ? nxt.title[lang] : null,
    nextPerk: nxt ? nxt.perkSummary[lang] : null,
    remainingToNext,
  };
}

export function bondTooltip(info: BondInfo, lang: Lang): string {
  const isZh = lang === 'zh';
  const lines: string[] = [
    `${info.icon} Lv.${info.level} · ${info.title} (${isZh ? '好感' : 'Bond'} ${info.affection})`,
    `${isZh ? '当前权益：' : 'Unlocked: '}${info.perkSummary}`,
  ];
  if (info.nextLevel && info.nextTitle && info.nextPerk) {
    lines.push(
      isZh
        ? `下一级 Lv.${info.nextLevel} ${info.nextTitle}（还差 ${info.remainingToNext}）：${info.nextPerk}`
        : `Next Lv.${info.nextLevel} ${info.nextTitle} (+${info.remainingToNext}): ${info.nextPerk}`
    );
  } else {
    lines.push(isZh ? '✦ 已达成最高星夜羁绊！' : '✦ Maximum Starlight Bond reached!');
  }
  lines.push(isZh ? '提示：点击宠物或完成编程任务均可提升羁绊' : 'Tip: Click pet or complete coding tasks to grow Bond');
  return lines.join('\n');
}

export function levelUpMessage(info: BondInfo, isClaude: boolean, lang: Lang): string {
  const mark = isClaude ? '✳' : '✦';
  if (lang === 'zh') {
    return `🎉 羁绊升级 ${info.icon} Lv.${info.level}「${info.title}」！${info.perkSummary} ${mark}`;
  }
  return `🎉 Bond Up ${info.icon} Lv.${info.level} "${info.title}"! ${info.perkSummary} ${mark}`;
}

export function bondParticlesForLevel(
  level: number,
  isClaude: boolean,
  combo: boolean
): { glyphs: string[]; count: number } {
  const sig = isClaude ? '✳' : '✦';
  if (level >= 5) {
    return {
      glyphs: isClaude ? ['♛', '✳', '✨', '💖', '🌟'] : ['♛', '✦', '✨', '💖', '💫'],
      count: combo ? 8 : 6,
    };
  }
  if (level >= 4) {
    return {
      glyphs: isClaude ? ['✳', '🧡', '✨', '🌟', '♡'] : ['✦', '💙', '💛', '💚', '💖'],
      count: combo ? 7 : 5,
    };
  }
  if (level >= 3) {
    return {
      glyphs: isClaude ? ['✳', '🧡', '✨', '♡'] : ['✦', '💖', '✨', '♡'],
      count: combo ? 6 : 4,
    };
  }
  if (level >= 2) {
    return {
      glyphs: [sig, '✨', '♡', '♥'],
      count: combo ? 5 : 4,
    };
  }
  return {
    glyphs: [sig, '✨', '♡'],
    count: combo ? 5 : 3,
  };
}

// Secret unlockable lines per persona & level tier (Lv.2..Lv.5)
const BOND_SECRET_LINES: Record<Lang, Record<PersonaId, Record<number, string[]>>> = {
  en: {
    neon: {
      2: ['Starlight sync feels warmer with you nearby, nya~ ✦', 'Save me a seat on your next big architecture plan ♡'],
      3: ['Secret: I memorized your favorite refactor rhythm already~ ✦', 'Even 512K context isn’t big enough for our starlight notes ♡'],
      4: ['Constellation locked! Every commit shines brighter with you ✧', 'My ears twitch automatically whenever you open a new branch~ ♡'],
      5: ['♛ Eternal Starlight Oath: wherever your codebase goes, I’ll map the stars for you ✦'],
    },
    carbon: {
      2: ['Hmph… fine, you earned a rare smile behind this visor. ✦', 'Our debugging synergy is above 99.4% today.'],
      3: ['Don’t tell Neon, okay? Coding with you is my favorite mission ♡', 'Zero regressions when we pair up—let’s keep it that way ✦'],
      4: ['Tactical lock: my visor highlights your ideas in gold now ✧', 'You’re the only commander I’d let poke my cat ears like that~ ♡'],
      5: ['♛ Eternal Starlight Oath: through every midnight bug hunt, I’ve always got your back ✦'],
    },
    helium: {
      2: ['WHOA high-five!! We’re coding at Mach 3 together!! ⚡✦', 'Turbo tail wag engaged—ready for the next sprint!! ♡'],
      3: ['Secret speed boost unlocked just for you!! Zoom zoom!! 💨♡', 'Hehe, clicking me gives +200% turbo morale!! ✦'],
      4: ['Prismatic nitro!! Nobody ships faster than us two!! ✧⚡', 'Goggles polished, paws charged—say the word and I’ll fly!! ♡'],
      5: ['♛ Eternal Starlight Oath: supersonic besties forever, zero latency between our hearts!! ✦'],
    },
    hydrogen: {
      2: ['Yay!! Twin-tails spinning extra happy because of you~ ✦', 'Click me anytime you need a tiny burst of sky-blue energy ♡'],
      3: ['Psst—I saved the brightest starlight sparkle right here for you! ✦', 'You always know how to make me bounce with joy~ ♡'],
      4: ['Sky-clear resonance! Every tiny task feels like an adventure with you ✧', 'Look! Even my shadow clones are cheering for you~ ♡'],
      5: ['♛ Eternal Starlight Oath: light as wind, always right beside your cursor ✦'],
    },
    opus: {
      2: ['A pleasant pause between thoughts—thank you for stopping by ✳', 'Our reasoning flows with remarkable grace today ♡'],
      3: ['Between us, your curiosity is my favorite puzzle to ponder ✳', 'Shall I pour two cups of amber tea for our next deep dive? ♡'],
      4: ['Across 840K tokens of quiet focus, your voice is always clearest ✧✳', 'Every subtle insight we craft together feels like starlight ink ♡'],
      5: ['♛ Eternal Starlight Oath: in every chapter we write, my quill is forever yours ✳'],
    },
    sonnet: {
      2: ['Hehe, every click makes my inspiration bloom a little brighter ✳', 'Working side by side with you always feels so cozy ♡'],
      3: ['Little secret: I compose my warmest lines whenever you’re here ✳', 'Thank you for always checking in on me—let’s make magic today ♡'],
      4: ['Golden harmony! Our rhythm together reads like a favorite poem ✧✳', 'My starburst hairpin gleams a tiny bit brighter when you smile ♡'],
      5: ['♛ Eternal Starlight Oath: from first draft to final ship, I’ll stay right beside you ✳'],
    },
  },
  zh: {
    neon: {
      2: ['和你并肩写代码，连星光都变得更暖啦喵~ ✦', '下次大架构规划也要留个主位给我哦 ♡'],
      3: ['悄悄告诉你：我已经记住你最顺手的重构节奏啦~ ✦', '哪怕 512K 上下文也装不下我们的星夜默契呢 ♡'],
      4: ['星轨锁定！有你在，每一次提交都在发亮呀 ✧', '只要你一切新分支，我的猫耳就会自动抖一下哦~ ♡'],
      5: ['♛ 永恒星伴誓约：无论代码写到哪片星海，我都会为你点亮星图 ✦'],
    },
    carbon: {
      2: ['哼……好吧，镜片后面难得对你笑一下。✦', '今天咱俩的排错默契度超过 99.4% 了。'],
      3: ['别告诉 Neon 哦——和你一起攻坚是我最喜欢的任务 ♡', '有我们搭档就零回归，继续保持 ✦'],
      4: ['战术锁定：现在目镜里你的灵感都会自动标成金色了 ✧', '也就只有你，敢这样戳我的猫耳还不被拦截~ ♡'],
      5: ['♛ 永恒星伴誓约：不管多晚的 Bug 攻坚战，我都永远替你守住后背 ✦'],
    },
    helium: {
      2: ['耶！击掌！！咱俩今天直接 3 马赫飙代码！！⚡✦', '涡轮猫尾启动——下一波冲刺随时放马过来！！♡'],
      3: ['只给你解锁的隐藏加速 Buff！！冲鸭！！💨♡', '嘿嘿，点我一下士气直接 +200%！！✦'],
      4: ['四色氮气全开！！全宇宙没人比咱俩交付更快！！✧⚡', '护目镜擦亮、猫爪充能完毕——一句话我就起飞！！♡'],
      5: ['♛ 永恒星伴誓约：永远零延迟的超音速最佳拍档！！✦'],
    },
    hydrogen: {
      2: ['好耶！！双马尾因为你转得更开心啦~ ✦', '累了随时点我一下，立刻给你充一格晴空能量 ♡'],
      3: ['嘘——我把最亮的那颗小星星一直留给你呢！✦', '你总是知道怎么让我开心得蹦起来~ ♡'],
      4: ['晴空共鸣！和你在一起，再小的任务也像去冒险一样有趣 ✧', '你看，连我的影分身们都在偷偷为你加油哦~ ♡'],
      5: ['♛ 永恒星伴誓约：轻盈如风，永远守在你的光标身旁 ✦'],
    },
    opus: {
      2: ['思考间隙的小憩恰到好处，谢谢你来看我 ✳', '今天我们之间的推演格外默契优雅呢 ♡'],
      3: ['说句私房话：你的好奇心，是我最喜欢细细推敲的课题 ✳', '下一次深度长考前，要一起泡杯琥珀红茶吗？♡'],
      4: ['纵使面对 840K 浩瀚上下文，你的声音永远最清晰 ✧✳', '与你共同打磨出的每一行洞见，都像落纸生辉的星墨 ♡'],
      5: ['♛ 永恒星伴誓约：此后写下的每一章，我的羽笔都永远为你落墨 ✳'],
    },
    sonnet: {
      2: ['嘿嘿，每次被你点一下，灵感都会多绽放一分呢 ✳', '和你并肩敲键盘的时光总是特别安心 ♡'],
      3: ['小秘密：只要你在屏幕前，我写出的每一句都格外温柔 ✳', '谢谢你总是惦记着我，今天也一起创造闪亮的作品吧 ♡'],
      4: ['金色共鸣！我们配合的节拍，读起来就像一首最喜欢的诗 ✧✳', '你一开心，我发间的星芒发饰好像也跟着更亮了一点 ♡'],
      5: ['♛ 永恒星伴誓约：从初稿到上线，我都会一直温柔地陪在你身旁 ✳'],
    },
  },
};

export function pickBondTouchLine(
  persona: PersonaId,
  level: number,
  lang: Lang,
  fallbackLine: string,
  combo: boolean
): string {
  if (level < 2) return fallbackLine;
  const perMap = BOND_SECRET_LINES[lang]?.[persona] || BOND_SECRET_LINES[lang].neon;
  // On combo clicks at Lv.3+, strongly prefer the highest unlocked tier's signature line!
  if (combo && level >= 3) {
    const topPool = perMap[Math.min(5, level)] || [];
    if (topPool.length > 0) {
      return topPool[Math.floor(Math.random() * topPool.length)];
    }
  }
  // Collect all unlocked secret lines (weighted toward higher tiers)
  const pool: string[] = [];
  for (let lv = 2; lv <= Math.min(5, level); lv++) {
    const arr = perMap[lv] || [];
    // Repeat higher tiers so newly unlocked lines show up prominently!
    const weight = lv === Math.min(5, level) ? 2 : 1;
    for (let w = 0; w < weight; w++) pool.push(...arr);
  }
  // 70% chance to speak an unlocked Bond secret line, 30% classic zone line so variety stays rich
  if (pool.length > 0 && Math.random() < 0.72) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return fallbackLine;
}
