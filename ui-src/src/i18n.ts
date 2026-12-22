export type Lang = 'en' | 'zh';
export const DEFAULT_LANG: Lang = 'en';

export function normalizeLang(v: unknown): Lang {
  return String(v || '').trim().toLowerCase() === 'zh' ? 'zh' : 'en';
}

export type PersonaKey = 'neon' | 'carbon' | 'helium' | 'hydrogen' | 'opus' | 'sonnet';
export type FestivalKey = 'normal' | 'commander' | 'christmas' | 'spring' | 'midautumn' | 'halloween';

export const PERSONA_I18N: Record<Lang, Record<PersonaKey, {
  name: string;
  short: string;
  role: string;
  models: string;
  desc: string;
}>> = {
  en: {
    neon: {
      name: 'Starlight Hajimi',
      short: 'Neon',
      role: 'Flagship Architect · Gemini Neon',
      models: 'Gemini Neon (Orchestrator Planner)',
      desc: 'Starlight catgirl · Flagship architecture planning & global orchestration',
    },
    carbon: {
      name: 'Silver Carbon',
      short: 'Carbon',
      role: 'Hardcore Engineer · Gemini Carbon',
      models: 'Gemini Carbon (Orchestrator Planner)',
      desc: 'Obsidian catgirl · Deep engineering & complex problem solving',
    },
    helium: {
      name: 'Mint Helium',
      short: 'Helium',
      role: 'Turbo Executor · Gemini Helium',
      models: 'Gemini Helium (High-Speed Executor)',
      desc: 'Mint-breeze catgirl · Hyper-fast coding & rapid execution',
    },
    hydrogen: {
      name: 'Sky Hydrogen',
      short: 'Hydrogen',
      role: 'Agile Vanguard · Gemini Hydrogen',
      models: 'Gemini Hydrogen (Default Executor & Subagent)',
      desc: 'Sky-blue twin-tail catgirl · Nimble all-round scout & parallel clone lead',
    },
    opus: {
      name: 'Scholar Opus',
      short: 'Opus',
      role: 'Deep Reasoner · Claude Opus',
      models: 'Claude Opus 5.5 (840K · Deep Reasoning)',
      desc: 'Terracotta-haired scholar lady · 840K deep analysis & calm poise',
    },
    sonnet: {
      name: 'Graceful Sonnet',
      short: 'Sonnet',
      role: 'All-Round Partner · Claude Sonnet',
      models: 'Claude Sonnet 5.5 (840K · Graceful Collab)',
      desc: 'Coral-apricot lady · Warm, lucid all-round collaboration',
    },
  },
  zh: {
    neon: {
      name: '星夜哈基米',
      short: 'Neon',
      role: '旗舰架构 · Gemini Neon',
      models: 'Gemini Neon（Orchestrator 规划接力）',
      desc: '星夜猫娘 · 旗舰架构规划与全局调度',
    },
    carbon: {
      name: '银曜哈基米',
      short: 'Carbon',
      role: '硬核攻坚 · Gemini Carbon',
      models: 'Gemini Carbon（Orchestrator 规划接力）',
      desc: '银曜猫娘 · 硬核工程攻坚主力',
    },
    helium: {
      name: '薄荷哈基米',
      short: 'Helium',
      role: '极速冲刺 · Gemini Helium',
      models: 'Gemini Helium（高频极速执行）',
      desc: '薄荷猫娘 · 极速编码与高效执行',
    },
    hydrogen: {
      name: '澄空哈基米',
      short: 'Hydrogen',
      role: '轻盈先锋 · Gemini Hydrogen',
      models: 'Gemini Hydrogen（全计划标配 · 默认执行者 & 子代理）',
      desc: '澄空冰蓝双马尾猫娘 · 轻盈全能先锋与并行分身主力',
    },
    opus: {
      name: '知性书卷 · Opus',
      short: 'Opus',
      role: '深度推演 · Claude Opus',
      models: 'Claude Opus 5.5（840K · 深度推演）',
      desc: '赤陶长发知性小姐姐 · 840K 深度推演',
    },
    sonnet: {
      name: '温柔知性 · Sonnet',
      short: 'Sonnet',
      role: '优雅协作 · Claude Sonnet',
      models: 'Claude Sonnet 5.5（840K · 优雅协作）',
      desc: '珊瑚杏发温柔小姐姐 · 优雅全能协作',
    },
  },
};

export const TEMPERAMENT_I18N: Record<Lang, Record<PersonaKey, {
  badge: string;
  thinkBubble: string;
}>> = {
  en: {
    hydrogen: { badge: '⚡ Hyper Dash', thinkBubble: 'Brain overheating… 💦' },
    helium: { badge: '⚡ Turbo Sprint', thinkBubble: 'Thinking at mach speed… 💦' },
    sonnet: { badge: '⚡ Nimble Thinker', thinkBubble: 'Connecting ideas swiftly… ✳' },
    neon: { badge: '✦ Star Mapper', thinkBubble: 'Mapping starlight…' },
    carbon: { badge: '🏛️ Deep Forge', thinkBubble: 'Deep reasoning…' },
    opus: { badge: '🏛️ Quiet Scholar', thinkBubble: 'Quietly contemplating… ✳' },
  },
  zh: {
    hydrogen: { badge: '⚡ 急躁冲刺', thinkBubble: '绞尽脑汁中… 💦' },
    helium: { badge: '⚡ 疾风冲刺', thinkBubble: '大脑高速运转中… 💦' },
    sonnet: { badge: '⚡ 灵巧快手', thinkBubble: '灵感飞速串联中… ✳' },
    neon: { badge: '✦ 从容星图', thinkBubble: '星图推演中…' },
    carbon: { badge: '🏛️ 深沉硬核', thinkBubble: '深沉推演中…' },
    opus: { badge: '🏛️ 渊博哲思', thinkBubble: '静心沉思中… ✳' },
  },
};

export const FESTIVAL_I18N: Record<Lang, Record<FestivalKey, {
  name: string;
  short: string;
  greet: string;
  greetClaude: string;
}>> = {
  en: {
    normal: { name: 'Daily Starlight', short: 'Daily', greet: 'New adventure starts nya~ ✦', greetClaude: 'Ready to begin ✳' },
    commander: { name: 'Star Commander', short: 'Cmd', greet: 'Commander in position, mapping the plan 🎖️', greetClaude: 'Commander ready to strategize 🎖️' },
    christmas: { name: 'Starlight Christmas', short: 'Xmas', greet: 'Merry Christmas nya~ 🎄', greetClaude: 'Merry Christmas 🎄' },
    spring: { name: 'Spring Koi Festival', short: 'Spring', greet: 'Happy New Year nya~ 🧧', greetClaude: 'Happy Lunar New Year 🧧' },
    midautumn: { name: 'Moonlight Osmanthus', short: 'Moon', greet: 'Happy Mid-Autumn nya~ 🌕', greetClaude: 'Happy Mid-Autumn Festival 🌕' },
    halloween: { name: 'Starlight Witch', short: 'Spooky', greet: 'Trick or treat nya~ 🎃', greetClaude: 'Happy Halloween 🎃' },
  },
  zh: {
    normal: { name: '日常星夜装', short: '日常', greet: '新冒险开始啦喵~ ✦', greetClaude: '准备就绪 ✳' },
    commander: { name: '星夜统帅装', short: '统帅', greet: '指挥官就位，正在推演全局方案 🎖️', greetClaude: '指挥官就位，开始规划方案 🎖️' },
    christmas: { name: '圣诞星夜装', short: '圣诞', greet: '圣诞快乐喵~ 叮叮当 🎄', greetClaude: '圣诞快乐 🎄' },
    spring: { name: '新春锦鲤装', short: '春节', greet: '新春大吉喵~ 万事顺遂 🧧', greetClaude: '新春安康 🧧' },
    midautumn: { name: '月华桂影装', short: '中秋', greet: '中秋快乐喵~ 花好月圆 🌕', greetClaude: '中秋安康 🌕' },
    halloween: { name: '星夜魔女装', short: '万圣', greet: '不给糖就捣蛋喵~ 🎃', greetClaude: '万圣节快乐 🎃' },
  },
};

export const MOOD_I18N: Record<Lang, Record<string, { label: string; bubble: string }>> = {
  en: {
    idle: { label: 'Idle', bubble: '' },
    greet: { label: 'Greeting', bubble: 'New session started ✦' },
    thinking: { label: 'Thinking', bubble: 'Thinking…' },
    reading: { label: 'Reading', bubble: 'Reading files 📖' },
    coding: { label: 'Coding', bubble: 'Writing code ⌨️' },
    running: { label: 'Running Task', bubble: 'Running task ⚙️' },
    exploring: { label: 'Exploring', bubble: 'Searching the web 🔭' },
    working: { label: 'Working', bubble: 'Working on task ⚙️' },
    compacting: { label: 'Compacting', bubble: 'Compacting context ✦' },
    summoning: { label: 'Summoning', bubble: 'Summoning clones ✦' },
    drawing: { label: 'Drawing', bubble: '' },
    bg_tasks: { label: 'Background', bubble: 'Background tasks running ⚙️' },
    handoff_commander: { label: 'To Commander', bubble: 'Handing off to Commander 🎖️' },
    handoff_executor: { label: 'To Executor', bubble: 'Handing off to Executor ⚡' },
    happy: { label: 'Step Done', bubble: 'Step completed ✦' },
    error: { label: 'Error', bubble: 'Something went wrong 💦' },
    surprised: { label: 'Stopped', bubble: 'Stopped manually 🐾' },
    celebrate: { label: 'All Done', bubble: 'All tasks complete 🎉' },
    goal: { label: 'Goal Mode', bubble: 'Goal locked — pushing to finish 🎯' },
    quota_warn: { label: 'Low Quota', bubble: 'Remaining quota is low…' },
    sleepy: { label: 'Sleepy', bubble: '' },
  },
  zh: {
    idle: { label: '待机', bubble: '' },
    greet: { label: '打招呼', bubble: '新会话开始啦 ✦' },
    thinking: { label: '思考中', bubble: '正在思考…' },
    reading: { label: '查文件', bubble: '正在查文件 📖' },
    coding: { label: '写代码', bubble: '正在写代码 ⌨️' },
    running: { label: '运行任务', bubble: '正在运行任务 ⚙️' },
    exploring: { label: '查资料', bubble: '正在上网查资料 🔭' },
    working: { label: '处理中', bubble: '正在处理任务 ⚙️' },
    compacting: { label: '压缩记忆', bubble: '正在压缩上下文 ✦' },
    summoning: { label: '召唤分身', bubble: '正在召唤分身 ✦' },
    drawing: { label: '画图中', bubble: '' },
    bg_tasks: { label: '后台任务', bubble: '后台任务运行中 ⚙️' },
    handoff_commander: { label: '移交指挥官', bubble: '交接给指挥官规划 🎖️' },
    handoff_executor: { label: '移交执行者', bubble: '交接给执行者冲刺 ⚡' },
    happy: { label: '完成一步', bubble: '这一步完成了 ✦' },
    error: { label: '出错了', bubble: '执行出错了 💦' },
    surprised: { label: '已停止', bubble: '已手动停止 🐾' },
    celebrate: { label: '全部完成', bubble: '任务全部完成 🎉' },
    goal: { label: '目标冲刺', bubble: '目标锁定，全力推进中 🎯' },
    quota_warn: { label: '额度偏低', bubble: '剩余额度偏低啦…' },
    sleepy: { label: '打盹中', bubble: '' },
  },
};

export const CLAUDE_BUBBLES_I18N: Record<Lang, Record<string, string>> = {
  en: {
    greet: 'Ready ✳',
    thinking: 'Thinking… ✳',
    reading: 'Reading files 📖',
    coding: 'Writing code ⌨️',
    running: 'Running task ⚙️',
    exploring: 'Searching the web 🔭',
    working: 'Working on task ✳',
    compacting: 'Compacting context ✳',
    summoning: 'Summoning subagents ✳',
    bg_tasks: 'Background tasks running ✳',
    handoff_commander: 'Handing off to Commander ✳',
    handoff_executor: 'Handing off to Executor ✳',
    happy: 'Step completed ✳',
    error: 'Encountered an error 💦',
    surprised: 'Stopped manually ✳',
    celebrate: 'All tasks complete ✳',
    goal: 'Steadfast on the goal until complete 🎯✳',
    quota_warn: 'Quota is running low…',
    sleepy: 'Resting quietly Zzz',
  },
  zh: {
    greet: '准备就绪 ✳',
    thinking: '正在思考… ✳',
    reading: '正在查文件 📖',
    coding: '正在写代码 ⌨️',
    running: '正在运行任务 ⚙️',
    exploring: '正在上网查资料 🔭',
    working: '正在处理任务 ✳',
    compacting: '正在压缩上下文 ✳',
    summoning: '正在召唤分身 ✳',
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
  },
};

export const PERSONA_MOOD_BUBBLES_I18N: Record<Lang, Record<PersonaKey, Partial<Record<string, string>>>> = {
  en: {
    hydrogen: {
      coding: 'Paws at warp speed! Spamming keys nya ⌨️⚡',
      running: 'Spinning the Gemini wheel to mach 10 nya ⚙️🔥',
      working: 'Full speed ahead! Almost done nya ⚙️⚡',
      reading: 'Flipping 512K pages at lightspeed nya 📖⚡',
      compacting: 'Frantic biscuits! Stuffing 512K cube nya ✦💦',
      bg_tasks: 'So many Gemini orbs! Batting ’em all nya ⚡',
      summoning: 'Shadow-cat squad, go go go nya! ✦⚡',
      thinking: 'Brain overheating! Give me 1 sec nya 💦',
      celebrate: 'Zoom—all done! What’s next nya?! 🎉⚡',
      error: 'Puffed tail alert! Dashing to fix it nya 💦',
      greet: 'Ready to zoom! Gimme a task nya 🐾⚡',
      goal: 'NO SLEEP TIL GOAL DONE!! Full turbo nya 🔥🎯',
    },
    helium: {
      coding: 'Goggles down! Turbo-typing at mach speed nya ⌨️💨',
      running: 'Full throttle on the Gemini wheel nya ⚙️💨',
      working: 'Blazing through tasks—too slow nya ⚙️💨',
      reading: 'Turbo-scanning the 512K codex nya 📖💨',
      compacting: 'Speed-kneading 512K into the cube nya ✦💨',
      bg_tasks: 'Juggling 4-color orbs—bring more nya ⚡',
      summoning: 'Launching high-speed cat clones nya! ✦💨',
      thinking: 'Overclocking brain… almost got it nya 💦',
      celebrate: 'First across the finish line nya 🏆⚡',
      error: 'Whoa! Bristled tail—patching fast nya 💦',
      greet: 'Engines hot! Let’s sprint nya 🐾💨',
      goal: 'Headband tied! Crushing this goal nonstop nya 🔥🎯',
    },
    neon: {
      coding: 'Poised and unhurried, weaving starlight code ✦',
      running: 'One graceful paw flick—Gemini core hums ✦',
      working: 'Steady starlight cadence, all in hand ✦',
      reading: 'Savoring the floating 512K codex calmly 📖✦',
      compacting: 'Two poised kneads—512K cube sealed neatly ✦',
      bg_tasks: 'Orchestrating 4-color Gemini orbs with grace ✦',
      summoning: 'Summoning starlight constellation clones ✦',
      thinking: 'Mapping the starlight constellation calmly… ✦',
      celebrate: 'All unfolded right as starlight foretold nya ✦',
      error: 'A ripple in the stars—resolving calmly ✦',
      greet: 'Starlight awaits. Shall we begin nya? ✦',
      goal: 'Star-beacon locked. Seeing this goal all the way through ✦🎯',
    },
    carbon: {
      coding: 'Steady, surgical, zero-defect engineering 🏛️',
      running: 'One cool flick of the Gemini wheel—handled ⚙️',
      working: 'Executing with calm, stoic precision ⚙️',
      reading: 'Visor locked on 512K context—reading calmly 📖',
      compacting: 'Compressing 512K cube with stoic precision ✦',
      bg_tasks: 'Parallel tasks? Catching every orb effortlessly 🏛️',
      summoning: 'Deploying clone formation cleanly ✦',
      thinking: 'Patience. Reasoning through the optimal path…',
      celebrate: 'Mission accomplished. As expected nya.',
      error: 'Hmph… an anomaly. Fixing it immediately.',
      greet: 'Standing by. State the objective nya.',
      goal: 'Target locked. Zero compromise until mission complete 🎯',
    },
    opus: {
      coding: 'Crafting clean architecture with quiet mastery ✳',
      running: 'Methodically verifying each execution step ⚙️✳',
      working: 'Progressing steadily with calm clarity ✳',
      reading: 'Deeply absorbing 840K context calmly 📖✳',
      compacting: 'Distilling 840K memory with scholarly care ✳',
      bg_tasks: 'Guiding background streams effortlessly ✳',
      thinking: 'Quietly contemplating the deeper structure… ✳',
      celebrate: 'Gracefully concluded, a pleasure as always ✳',
      error: 'A slight snag—analyzing the root cause ✳',
      goal: 'Lantern lit—steadfast until every requirement is met 🎯✳',
    },
    sonnet: {
      coding: 'Inspiration struck! Nimble fingers flying ⌨️✳',
      running: 'Quick and lively—results coming right up ⚙️✳',
      working: 'Breezing right through this step ✳✨',
      reading: 'Quickly flipping through to spot key lines 📖✳',
      compacting: 'Tidying up our 840K notes in a flash ✳',
      bg_tasks: 'Keeping every task spinning smoothly ✳✨',
      thinking: 'Wheels turning fast… almost got it 💦✳',
      celebrate: 'Ta-da~ Wrapped up cleanly ✳✨',
      error: 'Oops! Let me tidy that right up 💦✳',
      goal: 'Eyes on the prize! Powered up to finish this goal 🎯✳',
    },
  },
  zh: {
    hydrogen: {
      coding: '猫爪起飞！无影手狂敲代码中喵 ⌨️⚡',
      running: 'Gemini 星核滚轮转冒烟啦！快点快点喵 ⚙️🔥',
      working: '全速冲刺中！马上就好啦喵 ⚙️⚡',
      reading: '哗啦哗啦光速翻完 512K 典籍啦 📖⚡',
      compacting: '猛踩奶！全塞进 512K 星光晶盒里喵 ✦💦',
      bg_tasks: '好多四色星球！左右开弓全接住喵 ⚡',
      summoning: '影分身小猫们，冲鸭冲鸭喵！✦⚡',
      thinking: '脑壳要冒烟啦！再给我一秒喵 💦',
      celebrate: '咻——全搞定！下一个任务在哪喵 🎉⚡',
      error: '呜哇炸毛啦！我马上冲去修喵 💦',
      greet: '等不及想干活啦！快派任务喵 🐾⚡',
      goal: '冲鸭冲鸭！不肝完目标绝不睡觉喵 🔥🎯',
    },
    helium: {
      coding: '护目镜戴好！极速敲爆键盘喵 ⌨️💨',
      running: 'Gemini 星核滚轮全速超频冲刺喵 ⚙️💨',
      working: '疾风推进中！根本停不下来喵 ⚙️💨',
      reading: '一目十行！疾风扫完 512K 典籍 📖💨',
      compacting: '光速踩奶打包！晶盒压得严严实实喵 ✦💨',
      bg_tasks: '四色星球全在掌心，太慢啦再来点喵 ⚡',
      summoning: '疾风分身出击！刷刷刷全搞定喵 ✦💨',
      thinking: '大脑超频运转中…别催我喵 💦',
      celebrate: '冲线第一名！完美收工喵 🏆⚡',
      error: '哎呀炸尾啦！极速排查修复中喵 💦',
      greet: '引擎预热完毕，随时起飞喵 🐾💨',
      goal: '必胜头带绑好！全速碾压目标绝不停歇喵 🔥🎯',
    },
    neon: {
      coding: '胸有成竹，优雅落键星图成章 ✦',
      running: '轻拨一爪，Gemini 星核自会优雅运转 ✦',
      working: '从容推进，一切尽在星轨之中 ✦',
      reading: '细品悬浮 512K 典籍，脉络尽收眼底 📖✦',
      compacting: '优雅踩两下奶，512K 晶盒严丝合缝 ✦',
      bg_tasks: '从容调度四色星球，稳如星轨 ✦',
      summoning: '星辉凝聚，从容召出星图分身 ✦',
      thinking: '星图在胸，从容推演全局方案… ✦',
      celebrate: '一切皆如星图所料，优雅收官喵 ✦',
      error: '星轨微澜，莫慌，从容化解 ✦',
      greet: '星夜静好，准备开始新推演了吗喵 ✦',
      goal: '星标锁定，不达目标绝不收爪 ✦🎯',
    },
    carbon: {
      coding: '稳扎稳打，零容错硬核重构中 🏛️',
      running: '单爪轻推 Gemini 星核滚轮，稳稳跑完 ⚙️',
      working: '冷静执行，步步为营 ⚙️',
      reading: '金目镜锁定 512K 关键线索，沉心审阅 📖',
      compacting: '淡定踩实 512K 记忆晶盒，冗余清零 ✦',
      bg_tasks: '多线程并行？淡定接稳每一颗星球 🏛️',
      summoning: '分身编队部署完毕，静候战果 ✦',
      thinking: '莫急，容我深沉推演最优解…',
      celebrate: '任务达成，意料之中喵。',
      error: '哼……发现异常，立刻精准排除。',
      greet: '银曜就位，有硬骨头直接交给我喵。',
      goal: '目标锁死，通宵零失误推进到底 🎯',
    },
    opus: {
      coding: '字斟句酌，雕琢优雅架构 ✳',
      running: '有条不紊地验证每一道工序 ⚙️✳',
      working: '从容推进，不疾不徐 ✳',
      reading: '沉心通读 840K 卷宗，洞悉全貌 📖✳',
      compacting: '提炼 840K 上下文精华，条理井然 ✳',
      bg_tasks: '从容统筹各项后台流转 ✳',
      thinking: '静心深思，斟酌全局脉络… ✳',
      celebrate: '圆满落幕，合作愉快 ✳',
      error: '遇到一点波折，正在冷静定位根因 ✳',
      goal: '星灯长明，沉心笃行直至目标圆满达成 🎯✳',
    },
    sonnet: {
      coding: '灵感涌现！指尖飞舞敲代码中 ⌨️✳',
      running: '手脚麻利，马上跑出结果给你看 ⚙️✳',
      working: '轻快推进中，眨眼就好 ✳✨',
      reading: '快速翻阅定位要点，马上就好 📖✳',
      compacting: '刷刷几下把 840K 笔记整理清爽 ✳',
      bg_tasks: '多线并行也游刃有余，好轻快 ✳✨',
      thinking: '脑筋飞速转动中…快想出来啦 💦✳',
      celebrate: '哒哒~ 漂亮搞定啦 ✳✨',
      error: '哎呀出小岔子啦，我立刻收拾好 💦✳',
      goal: '干劲拉满！一口气拿下全部目标 🎯✳',
    },
  },
};

export const TOOL_LABELS_I18N: Record<Lang, Record<string, string>> = {
  en: {
    read_file: 'Reading files 📖',
    view_file: 'Viewing files 📖',
    grep_search: 'Searching code 🔎',
    find_by_name: 'Finding files 🔎',
    list_dir: 'Browsing folder 📂',
    write_file: 'Writing file ⌨️',
    edit_file: 'Editing code ⌨️',
    replace_file_content: 'Editing code ⌨️',
    multi_replace_file_content: 'Editing code ⌨️',
    run_command: 'Running command ⚙️',
    search_web: 'Searching web 🔭',
    read_url_content: 'Reading webpage 🔭',
    invoke_subagent: 'Summoning clone ✦',
    define_subagent: 'Preparing clone ✦',
    generate_image: 'Generating art 🍌',
    browser: 'Using browser 🔭',
    manage_task: 'Checking tasks ⚙️',
  },
  zh: {
    read_file: '正在查文件 📖',
    view_file: '正在看文件 📖',
    grep_search: '正在搜代码 🔎',
    find_by_name: '正在找文件 🔎',
    list_dir: '正在浏览目录 📂',
    write_file: '正在写文件 ⌨️',
    edit_file: '正在改代码 ⌨️',
    replace_file_content: '正在改代码 ⌨️',
    multi_replace_file_content: '正在改代码 ⌨️',
    run_command: '正在运行任务 ⚙️',
    search_web: '正在上网查资料 🔭',
    read_url_content: '正在读网页 🔭',
    invoke_subagent: '正在召唤分身 ✦',
    define_subagent: '正在准备分身 ✦',
    generate_image: '正在画图 🍌',
    browser: '正在操作浏览器 🔭',
    manage_task: '正在查看任务 ⚙️',
  },
};

export const TOUCH_LINES_I18N: Record<Lang, Record<PersonaKey, {
  pokeHead: string; pokeCheek: string; pokeBody: string; pokeCombo: string;
  petHead: string; petBody: string; petPurr: string;
}>> = {
  en: {
    neon: {
      pokeHead: "Hey~ don't poke my ahoge nya ✦", pokeCheek: 'Soft cheeks, right nya? ♡', pokeBody: "I'm paying attention nya~",
      pokeCombo: 'Whoa! One more poke and I strike back nya ✦', petHead: 'Purrr~ headpats feel so good nya ♡', petBody: 'Cuddle energy +2 nya~', petPurr: "Tail won't stop wagging nya ♡♡",
    },
    carbon: {
      pokeHead: '…hands off the headset nya.', pokeCheek: "Hmph, I'll let it slide this time nya.", pokeBody: 'Just tell me the task nya.',
      pokeCombo: "E-enough! That tickles nya…", petHead: '…not bad at all nya.', petBody: "I'll allow one more pat nya ♡", petPurr: "Purr… don't tell anyone nya ♡",
    },
    helium: {
      pokeHead: 'Whoa! My goggles slipped nya ⚡', pokeCheek: 'Full charge! Ready to launch nya!', pokeBody: 'Poke boost +120% speed nya!',
      pokeCombo: 'Haha tickles, keep going nya ⚡', petHead: 'Zoom—headpat recharge complete nya ♡', petBody: 'Sprint mood maxed out nya!', petPurr: 'Purrr! Liftoff time nya ♡♡',
    },
    hydrogen: {
      pokeHead: 'Eek~ my twin tails bounced nya', pokeCheek: 'Super squishy huh nya? ♡', pokeBody: 'Need a quick hand nya~?',
      pokeCombo: 'Waah so ticklish nya~ ♡', petHead: 'Mmm~ more headpats please nya ♡', petBody: 'Love hanging out with you nya~', petPurr: 'Floating on cloud nine nya ♡♡',
    },
    opus: {
      pokeHead: 'Careful, my glasses will slip ✳', pokeCheek: 'Hehe, reminding me to take a break?', pokeBody: 'Ready for deep analysis ✳',
      pokeCombo: 'What am I going to do with you ✳', petHead: 'So gentle, thank you ✳', petBody: 'That felt wonderfully calming ♡', petPurr: "Restored and ready to continue together ✳",
    },
    sonnet: {
      pokeHead: 'Oh~ you got me ✳', pokeCheek: 'Hmm? Want to chat for a bit?', pokeBody: 'Right here beside you ✳',
      pokeCombo: 'Haha, that really tickles ♡', petHead: 'Such a warm pat, thank you ✳', petBody: 'Even inspiration feels softer now ♡', petPurr: 'So happy to stay by your side ✳',
    },
  },
  zh: {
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
  },
};

export function fmtCountdown(iso: string, fallbackText: string, lang: Lang = DEFAULT_LANG): string {
  const isZh = lang === 'zh';
  if (!iso) return fallbackText || (isZh ? '满额' : 'Full');
  const target = Date.parse(iso);
  if (Number.isNaN(target)) return fallbackText || (isZh ? '待刷新' : 'Pending');
  const sec = Math.max(0, Math.floor((target - Date.now()) / 1000));
  if (sec <= 0) return isZh ? '即将重置' : 'Resetting soon';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (isZh) {
    if (d > 0) return `${d}天${h}小时`;
    if (h > 0) return `${h}小时${m}分`;
    if (m > 0) return `${m}分${String(s).padStart(2, '0')}秒`;
    return `${s}秒`;
  }
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

export const UI_STRINGS: Record<Lang, {
  appName: string;
  langBtnLabel: string;
  langBtnTitle: string;
  bubbleBtn: string;
  bubbleBtnTitle: string;
  pinTopBtn: string;
  pinTopBtnTitle: string;
  refreshTitle: string;
  toastRefreshing: string;
  quotaWarnFmt: (msg: string, isClaude: boolean) => string;
  closeLabel: string;
  closeTitle: string;
  contextLabel: string;
  noData: string;
  autoBtn: string;
  autoModelTitle: string;
  previewPrefix: string;
  wardrobeLabel: string;
  wardrobeAutoTitle: string;
  affectionFmt: (aff: number, pats: number, taps: number) => string;
  quotaPoolsTitle: string;
  noQuotaData: string;
  activeTag: string;
  wkShort: string;
  wkLong: string;
  statusWorking: string;
  statusDone: string;
  statusIdle: string;
  roleCommander: string;
  roleExecutor: string;
  roleOrchestrator: string;
  subagentsLabel: string;
  bgTasksLabel: string;
  clonesPillFmt: (n: number) => string;
  bgPillFmt: (n: number) => string;
  previewCloneLabel: string;
  previewBgLabel: string;
  sourcePrefix: string;
  clonePreviewBtn: string;
  clonePreviewTitle: string;
  bgPreviewBtn: string;
  bgPreviewTitle: string;
  footHint: string;
  perchTitle: string;
  perchGripTip: string;
  perchDraggingTip: string;
  perchAotTitle: string;
  anchorTitle: string;
  actorTitle: string;
  orbTitle: string;
  orbDragTip: string;
  buddyTitle: string;
  buddyAria: string;
  wheelAria: string;
  wheelBubbleTitle: string;
  wheelTopTitle: string;
  wheelPetTitle: string;
  wheelCollapseTitle: string;
  toastBubbleOn: string;
  toastBubbleOff: string;
  toastTopOn: string;
  toastTopOff: string;
  toastCollapse: string;
  toastSynced: string;
  toastQuotaLowPrefix: string;
  toastClonePreviewOn: string;
  toastClonePreviewOff: string;
  toastBgPreviewOn: string;
  toastBgPreviewOff: string;
  cloneTaskItems: Array<{ label: string; model: string }>;
  bgTaskItems: Array<{ label: string; cmd: string }>;
}> = {
  en: {
    appName: 'Hajimi Starlight',
    langBtnLabel: 'EN',
    langBtnTitle: 'Switch to 中文',
    bubbleBtn: 'Bubble',
    bubbleBtnTitle: 'Show or hide overhead status bubble',
    pinTopBtn: 'Pin',
    pinTopBtnTitle: 'Always on top: stay visible even when Antigravity is hidden',
    refreshTitle: 'Refresh quotas now',
    toastRefreshing: 'Refreshing…',
    quotaWarnFmt: (msg, isClaude) => msg ? `Low quota… ${msg}` : (isClaude ? 'Quota is running low' : 'Quota is running low nya~'),
    closeLabel: 'Close details',
    closeTitle: 'Close',
    contextLabel: 'Context',
    noData: 'No data',
    autoBtn: 'Auto',
    autoModelTitle: 'Follow active model automatically',
    previewPrefix: 'Preview: ',
    wardrobeLabel: 'Wardrobe',
    wardrobeAutoTitle: 'Auto Commander & festival outfit switching',
    affectionFmt: (aff, pats, taps) => `Aff ${aff} · Pet ${pats} / Tap ${taps}`,
    quotaPoolsTitle: 'Quota Pools',
    noQuotaData: 'No quota data',
    activeTag: 'Active',
    wkShort: 'Wk',
    wkLong: 'Wk',
    statusWorking: 'Working',
    statusDone: 'Done',
    statusIdle: 'Idle',
    roleCommander: 'Commander',
    roleExecutor: 'Executor',
    roleOrchestrator: 'Orchestrator',
    subagentsLabel: 'Subagents',
    bgTasksLabel: 'BG Tasks',
    clonesPillFmt: (n) => `×${n} Clones`,
    bgPillFmt: (n) => `BG ×${n}`,
    previewCloneLabel: 'Preview',
    previewBgLabel: 'Preview',
    sourcePrefix: 'Source: ',
    clonePreviewBtn: 'Clones',
    clonePreviewTitle: 'Preview 3 parallel subagent clones',
    bgPreviewBtn: 'BG',
    bgPreviewTitle: 'Preview 3 parallel background tasks',
    footHint: 'Drag pet to move · Click to interact',
    perchTitle: 'Click: quotas · Drag: move · Double-click: collapse',
    perchGripTip: '⋮⋮ Drag · Click quotas',
    perchDraggingTip: '⋮⋮ Dragging…',
    perchAotTitle: 'Always on top enabled (toggle in details or menu bar)',
    anchorTitle: 'Drag the bottom grip bar to move · Double-click grip to collapse',
    actorTitle: 'Click to interact · Drag to move',
    orbTitle: 'Drag to move · Click to expand',
    orbDragTip: '⋮⋮ Drag · Click',
    buddyTitle: 'Click: details · Double-click: bubble · Right-click/hold: quick menu',
    buddyAria: 'Starlight Hub: click details, double-click bubble, right-click quick menu',
    wheelAria: 'Starlight quick menu',
    wheelBubbleTitle: 'Toggle overhead status bubble',
    wheelTopTitle: 'Toggle always on top',
    wheelPetTitle: 'Headpat (+2 affection)',
    wheelCollapseTitle: 'Collapse to star orb',
    toastBubbleOn: 'Bubble ON',
    toastBubbleOff: 'Bubble OFF',
    toastTopOn: 'Pinned on top',
    toastTopOff: 'Unpinned',
    toastCollapse: 'Collapsing',
    toastSynced: 'Synced',
    toastQuotaLowPrefix: 'Low quota… ',
    toastClonePreviewOn: 'Previewing ×3 clones',
    toastClonePreviewOff: 'Clone preview off',
    toastBgPreviewOn: 'Previewing ×3 BG tasks',
    toastBgPreviewOff: 'BG preview off',
    cloneTaskItems: [
      { label: 'Research', model: 'Gemini Hydrogen' },
      { label: 'Coding', model: 'Gemini Helium' },
      { label: 'Review', model: 'Claude Sonnet 5.5' },
    ],
    bgTaskItems: [
      { label: 'Unit tests', cmd: 'pytest -q' },
      { label: 'Build UI', cmd: 'node build.mjs' },
      { label: 'Typecheck', cmd: 'tsc --noEmit' },
    ],
  },
  zh: {
    appName: '哈基米星夜',
    langBtnLabel: '中文',
    langBtnTitle: '切换为 English',
    bubbleBtn: '气泡',
    bubbleBtnTitle: '显示或隐藏头顶状态气泡',
    pinTopBtn: '置顶',
    pinTopBtnTitle: '开启全局置顶：切换到其他应用或隐藏 Antigravity 时依然在最顶层陪伴',
    refreshTitle: '立即刷新配额',
    toastRefreshing: '正在刷新配额…',
    quotaWarnFmt: (msg, isClaude) => msg ? `注意省点用${isClaude ? '' : '喵'}…${msg}` : (isClaude ? '配额告急，注意节省' : '配额快见底啦喵…'),
    closeLabel: '收起详情',
    closeTitle: '关闭',
    contextLabel: '上下文',
    noData: '暂无数据',
    autoBtn: '自动',
    autoModelTitle: '随当前模型自动切换',
    previewPrefix: '预览：',
    wardrobeLabel: '星夜衣橱',
    wardrobeAutoTitle: '指挥官与节日自动智能换装',
    affectionFmt: (aff, pats, taps) => `好感 ${aff} · 抚 ${pats} / 触 ${taps}`,
    quotaPoolsTitle: '账户配额池',
    noQuotaData: '暂无配额数据',
    activeTag: '当前',
    wkShort: '周',
    wkLong: '周',
    statusWorking: '工作中',
    statusDone: '已完成',
    statusIdle: '待机',
    roleCommander: '指挥官',
    roleExecutor: '执行者',
    roleOrchestrator: '编排',
    subagentsLabel: '并行分身',
    bgTasksLabel: '后台任务',
    clonesPillFmt: (n) => `×${n} 分身并行`,
    bgPillFmt: (n) => `后台 ×${n}`,
    previewCloneLabel: '预览',
    previewBgLabel: '预览',
    sourcePrefix: '来源: ',
    clonePreviewBtn: '分身',
    clonePreviewTitle: '一键预览 3 个并行子代理分身',
    bgPreviewBtn: '后台',
    bgPreviewTitle: '一键预览 3 个并行后台任务',
    footHint: '拖动移动 · 点击互动',
    perchTitle: '单击查看额度 · 按住拖动 · 双击收起',
    perchGripTip: '⋮⋮ 拖动 · 点击看额度',
    perchDraggingTip: '⋮⋮ 移动中…',
    perchAotTitle: '已开启全局置顶（可在详情卡或菜单栏关闭）',
    anchorTitle: '拖动底部抓手条移动位置 · 双击抓手收起',
    actorTitle: '点击互动 · 拖动移动位置',
    orbTitle: '拖动移动 · 单击展开',
    orbDragTip: '⋮⋮ 拖动 · 点击',
    buddyTitle: '单击展开详情 · 双击开关气泡 · 右键/长按快捷菜单',
    buddyAria: '星光控制中枢：单击展开详情，双击开关气泡，右键打开快捷菜单',
    wheelAria: '星光使魔快捷菜单',
    wheelBubbleTitle: '显示/隐藏头顶状态气泡',
    wheelTopTitle: '开启/关闭全局置顶',
    wheelPetTitle: '贴贴摸头 (+2 好感)',
    wheelCollapseTitle: '收起为星光球',
    toastBubbleOn: '气泡已开启',
    toastBubbleOff: '气泡已隐藏',
    toastTopOn: '已全局置顶',
    toastTopOff: '已取消置顶',
    toastCollapse: '收起为星光',
    toastSynced: '同步中…',
    toastQuotaLowPrefix: '注意省点用…',
    toastClonePreviewOn: '已开启 ×3 分身预览',
    toastClonePreviewOff: '已关闭分身预览',
    toastBgPreviewOn: '已开启 ×3 后台预览',
    toastBgPreviewOff: '已关闭后台预览',
    cloneTaskItems: [
      { label: '检索资料', model: 'Gemini Hydrogen' },
      { label: '编写代码', model: 'Gemini Helium' },
      { label: '复核方案', model: 'Claude Sonnet 5.5' },
    ],
    bgTaskItems: [
      { label: '单元测试', cmd: 'pytest -q' },
      { label: '构建界面', cmd: 'node build.mjs' },
      { label: '类型检查', cmd: 'tsc --noEmit' },
    ],
  },
};

export const STAGE_I18N: Record<Lang, {
  title: string;
  liveBadge: string;
  detecting: string;
  pinBtn: string;
  pinBtnOn: string;
  pinBtnTitle: string;
  themeDark: string;
  themeLight: string;
  themeTitle: string;
  patBtn: string;
  refreshBtn: string;
  hintLine: string;
  personaSwitchTitle: string;
  autoFollow: string;
  actionPreviewTitle: string;
  clonePreviewBtn: string;
  bgPreviewBtn: string;
  wardrobeTitle: string;
  kpiContext: string;
  kpiFiveHour: string;
  kpiWeekly: string;
  kpiAffection: string;
  kpiLiveSource: string;
  historyTitle: string;
  historyEmpty: string;
  galleryTitle: string;
  gallerySub: string;
  disconnectedSource: string;
  patToast: (aff: number) => string;
  families: Array<{ id: 'gemini' | 'claude'; icon: string; title: string; badge: string; ids: PersonaKey[] }>;
  galleryHints: Record<string, string>;
  galleryHintsClaude: Record<string, string>;
}> = {
  en: {
    title: 'Hajimi Starlight · Personas & Action Gallery',
    liveBadge: 'Live Sync',
    detecting: 'Detecting',
    pinBtn: '📌 Pin',
    pinBtnOn: '📌 Pinned',
    pinBtnTitle: 'Keep desktop companion visible on top even when Antigravity is hidden',
    themeDark: '🌙 Dark',
    themeLight: '☀️ Light',
    themeTitle: 'Preview dark/light theme',
    patBtn: '🫶 Pat',
    refreshBtn: '↻ Refresh',
    hintLine: 'Click pet to interact · Click 4-point star for details · Double-click star for bubble · Right-click for quick menu',
    personaSwitchTitle: 'Persona',
    autoFollow: 'Auto',
    actionPreviewTitle: 'Action Preview',
    clonePreviewBtn: '✦ ×3 Clones',
    bgPreviewBtn: '⚙ ×3 BG',
    wardrobeTitle: 'Wardrobe · Commander & Festival Outfits',
    kpiContext: 'Context',
    kpiFiveHour: '5h Quota',
    kpiWeekly: 'Weekly Quota',
    kpiAffection: 'Affection',
    kpiLiveSource: 'Live Source',
    historyTitle: 'Recent Activity',
    historyEmpty: 'No hook events yet',
    galleryTitle: 'Full Cast & 15-Action Showcase',
    gallerySub: 'Click any tile to preview that persona + action live above',
    disconnectedSource: 'No active session',
    patToast: (aff) => `Headpat received ♡ Affection ${aff}`,
    families: [
      { id: 'gemini', icon: '✦', title: 'Gemini · Hajimi Starlight Family', badge: '4 Personas · 512K Context · Orchestrator Ready', ids: ['neon', 'carbon', 'helium', 'hydrogen'] },
      { id: 'claude', icon: '✳', title: 'Claude · Scholarly Companion Family', badge: '2 Personas · 840K Context', ids: ['opus', 'sonnet'] },
    ],
    galleryHints: {
      idle: 'Tail sway & feline ear twitch',
      thinking: 'Gemini ✦ star-constellation pondering',
      coding: 'Cat paws on Gemini ✦ starlight laptop',
      reading: 'Flipping floating 512K Gemini ✦ codex',
      running: 'Paw-spinning Gemini ✦ star-core wheel',
      drawing: 'Nano Banana 🍌 paw-painting',
      summoning: 'Feline ninja-crouch clone seal',
      compacting: 'Cat kneading 512K Gemini ✦ memory cube',
      bg_tasks: 'Batting floating 4-color Gemini ✦ orbs',
      handoff_commander: 'Sailor-style 360° spin',
      handoff_executor: 'Sailor-style 360° spin',
      celebrate: 'Happy cat-pounce cheer',
      goal: 'Hachimaki target-lock /goal marathon',
      error: 'Startled folded-ear puff alert',
      sleepy: 'Curled purring cat-nap loaf',
    },
    galleryHintsClaude: {
      idle: 'Gentle breeze & serene poise',
      thinking: 'Claude ✳ starburst contemplation',
      coding: 'Graceful fingertips drafting code',
      reading: 'Turning pages of an 840K tome',
      running: 'Spinning brass astrolabe steadily',
      drawing: 'Starlight brush painting warm strokes',
      summoning: 'Starlight conjuring subagent clones',
      compacting: 'Distilling 840K memory essence',
      bg_tasks: 'Orchestrating parallel background flows',
      handoff_commander: 'Sailor-style 360° spin',
      handoff_executor: 'Sailor-style 360° spin',
      celebrate: 'Radiant cheer & graceful wrap-up',
      goal: 'Lantern-lit /goal steadfast marathon',
      error: 'Furrowed brow · calm diagnostics',
      sleepy: 'Peaceful rest & quiet recharge',
    },
  },
  zh: {
    title: '哈基米星夜 · 全形象与动作图鉴',
    liveBadge: '实时联动',
    detecting: '检测中',
    pinBtn: '📌 置顶',
    pinBtnOn: '📌 已置顶',
    pinBtnTitle: '开启后即使隐藏或切出 Antigravity 页面，桌面宠物也会置顶显示',
    themeDark: '🌙 深色',
    themeLight: '☀️ 浅色',
    themeTitle: '切换深色/浅色主题预览',
    patBtn: '🫶 摸摸头',
    refreshBtn: '↻ 刷新配额',
    hintLine: '点击宠物直接互动 · 单击四角星看详情 · 双击开关气泡 · 右键快捷菜单',
    personaSwitchTitle: '形象切换',
    autoFollow: '自动跟随',
    actionPreviewTitle: '动作预览',
    clonePreviewBtn: '✦ 分身×3 预览',
    bgPreviewBtn: '⚙ 后台×3 预览',
    wardrobeTitle: '星夜衣橱 · 指挥官与节日自动换装',
    kpiContext: '上下文',
    kpiFiveHour: '5h 配额',
    kpiWeekly: '周配额',
    kpiAffection: '好感度',
    kpiLiveSource: '实时数据源',
    historyTitle: '最近动作记录',
    historyEmpty: '暂无 Hook 记录',
    galleryTitle: '全家族角色 × 15 动作图鉴',
    gallerySub: '点击任意卡片即可在上方舞台实时预览',
    disconnectedSource: '未连接实时会话',
    patToast: (aff) => `摸摸头收到啦 ♡ 好感 ${aff}`,
    families: [
      { id: 'gemini', icon: '✦', title: 'Gemini · 哈基米星夜家族', badge: '4 款形象 · 512k 上下文 · 支持 Orchestrator 双模接力', ids: ['neon', 'carbon', 'helium', 'hydrogen'] },
      { id: 'claude', icon: '✳', title: 'Claude · 二次元知性伴侣家族', badge: '2 款形象 · 840k 上下文', ids: ['opus', 'sonnet'] },
    ],
    galleryHints: {
      idle: '轻摇猫尾 · 竖耳待机',
      thinking: '反重力 Gemini ✦ 星图/星晶思考',
      coding: '双爪敲击 Gemini ✦ 星夜笔电',
      reading: '猫爪翻阅悬浮 512K Gemini 典籍',
      running: '猫爪拨动 Gemini ✦ 星核滚轮执行',
      drawing: 'Nano Banana 🍌 香蕉画笔创作',
      summoning: '忍者猫伏身结印召唤分身',
      compacting: '猫咪踩奶压紧 512K 星光晶盒',
      bg_tasks: '猫爪扑打悬浮四色 Gemini ✦ 光球',
      handoff_commander: '美少女式转圈变身',
      handoff_executor: '美少女式转圈变身',
      celebrate: '举爪猫扑 · 开心欢呼',
      goal: '必胜头带 · /goal 目标全力推进',
      error: '受惊炸毛 · 折耳竖尾提醒',
      sleepy: '揣手团成毛球呼噜打盹',
    },
    galleryHintsClaude: {
      idle: '微风拂发 · 温婉待机',
      thinking: 'Claude ✳ 星芒哲思推演',
      coding: '指尖飞舞 · 优雅编写代码',
      reading: '沉心翻阅 840K 浩瀚卷宗',
      running: '拨动古典星盘稳步执行',
      drawing: '星芒画笔挥洒灵感画卷',
      summoning: '星辉唤灵 · 协同子代理分身',
      compacting: '凝练 840K 上下文记忆精华',
      bg_tasks: '从容统筹多路后台流转',
      handoff_commander: '美少女式 360° 转圈交接',
      handoff_executor: '美少女式 360° 转圈交接',
      celebrate: '欣然欢呼 · 优雅收官',
      goal: '星灯长明 · /goal 目标笃行到底',
      error: '轻蹙眉头 · 冷静排查异常',
      sleepy: '恬静小憩 · 浅眠蓄能',
    },
  },
};
