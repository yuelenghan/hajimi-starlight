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
  greets: string[];
  greetsClaude: string[];
}>> = {
  en: {
    normal: {
      name: 'Daily Starlight',
      short: 'Daily',
      greet: 'New adventure starts nya~ ✦',
      greetClaude: 'Ready to begin ✳',
      greets: [
        'New adventure starts nya~ ✦',
        'Starlight online! Ready when you are nya ✦',
        'Ears perked, tail ready—what are we building nya? ✦',
        'Another starry session begins—let’s shine nya ✦',
      ],
      greetsClaude: [
        'Ready to begin ✳',
        'At your side—shall we open a new chapter? ✳',
        'Warm greetings. What shall we explore today? ✳',
        'Ink and ideas ready—whenever you are ✳',
      ],
    },
    commander: {
      name: 'Star Commander',
      short: 'Cmd',
      greet: 'Commander in position, mapping the plan 🎖️',
      greetClaude: 'Commander ready to strategize 🎖️',
      greets: [
        'Commander in position, mapping the plan 🎖️',
        'Star cloak on—surveying the full battlefront nya 🎖️',
        'High command online! Charting the winning route 🎖️',
        'Epaulets gleaming—ready to draft the blueprint nya 🎖️',
      ],
      greetsClaude: [
        'Commander ready to strategize 🎖️',
        'At the command table—weighing every move calmly 🎖️',
        'Charting the grand plan with lucid precision 🎖️',
        'Strategy first, execution next—let us begin 🎖️',
      ],
    },
    christmas: {
      name: 'Starlight Christmas',
      short: 'Xmas',
      greet: 'Merry Christmas nya~ 🎄',
      greetClaude: 'Merry Christmas 🎄',
      greets: [
        'Merry Christmas nya~ jingle bells 🎄',
        'Starlight bells ring—fresh code under the tree nya 🎄',
        'Warm cocoa & crisp commits—happy holidays nya 🎄',
        'Festive catgirl on duty, shipping holiday cheer nya 🎄',
      ],
      greetsClaude: [
        'Merry Christmas 🎄',
        'May snowlight and warm ideas fill your night 🎄',
        'Season’s greetings—shall we craft a winter gift? 🎄',
        'Pine, candlelight, and peaceful coding together 🎄',
      ],
    },
    spring: {
      name: 'Spring Koi Festival',
      short: 'Spring',
      greet: 'Happy New Year nya~ 🧧',
      greetClaude: 'Happy Lunar New Year 🧧',
      greets: [
        'Happy New Year nya~ auspicious fortune 🧧',
        'Koi lanterns lit—zero bugs all year long nya 🧧',
        'Red-packet luck active! Shipping smooth nya 🧧',
        'Firecrackers pop—may every build turn green nya 🧧',
      ],
      greetsClaude: [
        'Happy Lunar New Year 🧧',
        'Wishing you auspicious fortune and lucid code 🧧',
        'Spring blossoms anew—may every project flourish 🧧',
        'Lanterns aglow for a prosperous year ahead 🧧',
      ],
    },
    midautumn: {
      name: 'Moonlight Osmanthus',
      short: 'Moon',
      greet: 'Happy Mid-Autumn nya~ 🌕',
      greetClaude: 'Happy Mid-Autumn Festival 🌕',
      greets: [
        'Happy Mid-Autumn nya~ full moon bliss 🌕',
        'Osmanthus breeze & mooncakes—coding by moonlight nya 🌕',
        'Silver moonlight bright—no bug can hide tonight nya 🌕',
        'Sharing sweet mooncakes under a starry moon nya 🌕',
      ],
      greetsClaude: [
        'Happy Mid-Autumn Festival 🌕',
        'May the full moon bring clarity and serene joy 🌕',
        'Osmanthus fragrance lingers—a lovely night to craft 🌕',
        'Under silver moonlight, every thought turns luminous 🌕',
      ],
    },
    halloween: {
      name: 'Starlight Witch',
      short: 'Spooky',
      greet: 'Trick or treat nya~ 🎃',
      greetClaude: 'Happy Halloween 🎃',
      greets: [
        'Trick or treat nya~ 🎃',
        'Witch hat tilted—brewing bug-free magic nya 🎃',
        'No tricks tonight, just spooky-clean commits nya 🎃',
        'Pumpkin lanterns lit! Ready to cast some code nya 🎃',
      ],
      greetsClaude: [
        'Happy Halloween 🎃',
        'A touch of midnight magic for tonight’s craft 🎃',
        'Lanterns flicker—let us banish every phantom bug 🎃',
        'Enchanted evening—shall we conjure something clever? 🎃',
      ],
    },
  },
  zh: {
    normal: {
      name: '日常星夜装',
      short: '日常',
      greet: '新冒险开始啦喵~ ✦',
      greetClaude: '准备就绪 ✳',
      greets: [
        '新冒险开始啦喵~ ✦',
        '星夜已上线，随时待命开干喵 ✦',
        '猫耳竖好啦，今天要打造什么新作品喵 ✦',
        '新一程星夜启幕，一起闪耀吧喵 ✦',
      ],
      greetsClaude: [
        '准备就绪 ✳',
        '已静候身旁，要开启新的篇章了吗 ✳',
        '你好呀，今天想一起探索什么课题呢 ✳',
        '思绪与墨韵俱备，随时可以启程 ✳',
      ],
    },
    commander: {
      name: '星夜统帅装',
      short: '统帅',
      greet: '指挥官就位，正在推演全局方案 🎖️',
      greetClaude: '指挥官就位，开始规划方案 🎖️',
      greets: [
        '指挥官就位，正在推演全局方案 🎖️',
        '星夜披风就绪，正在俯瞰全局战线喵 🎖️',
        '统帅中枢上线，这就勾勒必胜路线 🎖️',
        '金星肩章闪耀，准备起草架构蓝图喵 🎖️',
      ],
      greetsClaude: [
        '指挥官就位，开始规划方案 🎖️',
        '执棋运筹席前，正从容推演每一步 🎖️',
        '全局蓝图在胸，以明晰之策破局 🎖️',
        '先谋而后动，让我们从容起笔吧 🎖️',
      ],
    },
    christmas: {
      name: '圣诞星夜装',
      short: '圣诞',
      greet: '圣诞快乐喵~ 叮叮当 🎄',
      greetClaude: '圣诞快乐 🎄',
      greets: [
        '圣诞快乐喵~ 叮叮当 🎄',
        '星夜铃声响起，圣诞树下藏着新代码喵 🎄',
        '热可可配清爽提交，祝你节日温暖喵 🎄',
        '圣诞限定猫娘上岗，陪你写满好运喵 🎄',
      ],
      greetsClaude: [
        '圣诞快乐 🎄',
        '愿冬夜雪光与温润灵感常伴你左右 🎄',
        '佳节安暖，要不要共作一份冬日巧礼 🎄',
        '松香与烛火相映，今夜从容写码吧 🎄',
      ],
    },
    spring: {
      name: '新春锦鲤装',
      short: '春节',
      greet: '新春大吉喵~ 万事顺遂 🧧',
      greetClaude: '新春安康 🧧',
      greets: [
        '新春大吉喵~ 万事顺遂 🧧',
        '锦鲤花灯点亮，愿你全年零 Bug 喵 🧧',
        '好运红包加持，今年交付一路长虹喵 🧧',
        '爆竹迎春，祝你每次构建全绿通过喵 🧧',
      ],
      greetsClaude: [
        '新春安康 🧧',
        '愿新岁嘉运常随，代码如行云流水 🧧',
        '春风启新章，祝君诸事繁花似锦 🧧',
        '华灯映新岁，愿前路步步生辉 🧧',
      ],
    },
    midautumn: {
      name: '月华桂影装',
      short: '中秋',
      greet: '中秋快乐喵~ 花好月圆 🌕',
      greetClaude: '中秋安康 🌕',
      greets: [
        '中秋快乐喵~ 花好月圆 🌕',
        '桂香伴月饼，今夜沐着月华写代码喵 🌕',
        '清辉照彻星夜，Bug 今晚无处可藏喵 🌕',
        '银辉满院，分你一块甜甜的星月饼喵 🌕',
      ],
      greetsClaude: [
        '中秋安康 🌕',
        '愿此夜明月澄澈，予君清欢与通达 🌕',
        '桂影暗香浮动，正宜月下静心创作 🌕',
        '银辉漫洒窗前，思绪也愈发清朗 🌕',
      ],
    },
    halloween: {
      name: '星夜魔女装',
      short: '万圣',
      greet: '不给糖就捣蛋喵~ 🎃',
      greetClaude: '万圣节快乐 🎃',
      greets: [
        '不给糖就捣蛋喵~ 🎃',
        '魔女帽戴好，正在熬制零 Bug 魔药喵 🎃',
        '今晚不捣蛋，只施展超干净的代码魔法喵 🎃',
        '南瓜灯点亮！准备吟唱星夜咒语啦喵 🎃',
      ],
      greetsClaude: [
        '万圣节快乐 🎃',
        '借一缕午夜微芒，为今夜创作添几分奇思 🎃',
        '南瓜灯摇曳，且将潜藏的幽灵 Bug 尽数驱散 🎃',
        '魔夜将启，要不要共施一道精妙巧法 🎃',
      ],
    },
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
    drawing: { label: 'Drawing', bubble: 'Painting artwork 🎨' },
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
    drawing: { label: '画图中', bubble: '正在挥毫创作 🎨' },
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
    drawing: 'Painting with starlight brush 🖌️✳',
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
  },
};

export const PERSONA_MOOD_BUBBLES_I18N: Record<Lang, Record<PersonaKey, Record<string, string[]>>> = {
  en: {
    hydrogen: {
      idle: [
        'Twin-tails swaying~ waiting for your call nya ✦',
        'Ears perked up! Ready to pounce any second nya 🐾',
        'Breezy standby~ toss me a quest whenever nya ✦',
        'Tail swish-swish… got any fun tasks for me nya? ✦',
      ],
      greet: [
        'Ready to zoom! Gimme a task nya 🐾⚡',
        'Sky Hydrogen reporting in—let’s bounce nya! ✦⚡',
        'Twin-tails spun up and raring to go nya! 🐾',
        'Fresh session! Point the way and I’ll dash nya ✦',
      ],
      thinking: [
        'Brain overheating! Give me 1 sec nya 💦',
        'Connecting stars at warp speed—almost clicked nya! ✦💦',
        'Wait wait, lightbulb’s flickering—got a hunch nya! ⚡',
        'Spinning ideas like twin-tails—hang tight nya 💦',
      ],
      reading: [
        'Flipping 512K pages at lightspeed nya 📖⚡',
        'Whoa, floating codex—skimming every clue nya! 📖',
        'Swish-swish! Eyes darting across 512K lines nya ⚡',
        'Found a juicy line! Zooming through the rest nya 📖✦',
      ],
      coding: [
        'Paws at warp speed! Spamming keys nya ⌨️⚡',
        'Clack-clack-clack! Typing sparks off the laptop nya ⌨️',
        'Twin-tails bobbing to the keystroke beat nya ✦⚡',
        'Shippin’ clean code at bunny-hop tempo nya ⌨️🐾',
      ],
      running: [
        'Spinning the Gemini wheel to Mach 10 nya ⚙️🔥',
        'Faster, faster! Star-core wheel’s glowing hot nya ⚙️⚡',
        'Paw-powered turbo spin—results inbound nya! 🔥',
        'Watch this wheel fly—crunching the run now nya ⚙️✦',
      ],
      exploring: [
        'Dashing across the web—scouting fresh intel nya 🔭⚡',
        'Zooming left and right! Sniffing out answers nya 🐾',
        'Skid-turn! Spotted a hot lead on the radar nya 🔭',
        'Vanguard scout on the run—back in a flash nya ⚡✦',
      ],
      working: [
        'Full speed ahead! Almost done nya ⚙️⚡',
        'Bouncing through tasks—nothing slows me down nya 🐾',
        'Paws busy, spirits high—pushing forward nya! ⚙️',
        'One step, two steps, zooming right along nya ✦⚡',
      ],
      compacting: [
        'Frantic biscuits! Stuffing 512K cube nya ✦💦',
        'Squish-squish! Packing every note nice & tight nya 🐾',
        'Kneading memory fluff into a shiny star cube nya ✦',
        'Squeezing 512K down to pocket size—whew nya 💦',
      ],
      summoning: [
        'Shadow-cat squad, go go go nya! ✦⚡',
        'Ninja crouch—poof! Mini-me clones, scatter nya 🐾',
        'Hand-seal locked! Calling in sky-blue backup nya ✦',
        'Poof-poof! More paws make speedy work nya ⚡✦',
      ],
      drawing: [
        'Nano Banana brush go! Splashin’ starlight paint nya 🍌',
        'Doodle-doodle! Painting bright colors with my paw nya 🎨',
        'One banana swirl, two sparkles—cute masterpiece nya 🍌✦',
        'Swishing the Nano Banana brush—watch it pop nya 🍌⚡',
      ],
      bg_tasks: [
        'So many Gemini orbs! Batting ’em all nya ⚡',
        'Boop! Boop! Keeping every floating orb aloft nya ✦',
        'Four-color orbs everywhere—best game ever nya! 🐾⚡',
        'Juggling background orbs without dropping one nya ⚙️',
      ],
      handoff_commander: [
        'Twirl-spin! Passing the baton to Commander nya 🎖️✦',
        '360° starlight spin—time for big-brain planning nya 🎖️',
        'Wheee~ spinning out so Commander takes the lead nya ✦',
        'Switching to strategy mode! Go Commander nya 🎖️⚡',
      ],
      handoff_executor: [
        'Spin-dash! Executor mode—my turn to zoom nya ⚡✦',
        '360° twirl complete! Ready to blitz the plan nya ⚡',
        'Plan received! Tagging in at turbo speed nya 🐾⚡',
        'Twirl into action—leave the sprint to me nya! ✦⚡',
      ],
      happy: [
        'Yay! That step popped cleanly nya ✦',
        'Boing! One step down, tail wagging high nya 🐾',
        'Checkmark! Feeling bouncy and bright nya ✨✦',
        'Nailed that bit—onward to the next nya! ⚡',
      ],
      error: [
        'Puffed tail alert! Dashing to fix it nya 💦',
        'Eek—folded ears! Spotted a wild bug nya 💦',
        'Whoa, sparks flew! Patching it super fast nya ⚡💦',
        'Tail bristled! Hang on, untangling this snag nya 💦',
      ],
      surprised: [
        'Whoa—screech halt! Paws off the keys nya 🐾',
        'Eek! Emergency brake—standing by nya ✦',
        'Paused on a dime! Need a quick tweak nya? 🐾',
        'Tail froze mid-wag! Awaiting new orders nya ✦',
      ],
      celebrate: [
        'Zoom—all done! What’s next nya?! 🎉⚡',
        'Pounce cheer! Every single task cleared nya! 🎉🐾',
        'Victory hop! High-paw for a clean sweep nya ✨✦',
        'Ta-daaa!! All green and sparkling bright nya 🎉',
      ],
      goal: [
        'NO SLEEP TIL GOAL DONE!! Full turbo nya 🔥🎯',
        'Headband tied tight! Charging straight for /goal nya 🎯',
        'Eyes locked on the finish—zero detours nya! 🔥⚡',
        'Full sky-blue energy! Clearing every checklist item nya 🎯',
      ],
      quota_warn: [
        'Uh-oh, fuel gauge blinking low nya… 💦',
        'Quota’s getting skinny—let’s pace our zoomies nya ✦',
        'Running low on star-juice! Saving every drop nya 💦',
        'Easy on the throttle—quota pool needs a breather nya 🐾',
      ],
      sleepy: [
        'Curled in a sky-blue loaf… purr Zzz 🐾',
        'Twin-tails tucked in… dreaming of green tests Zzz ✦',
        'Soft little cat-nap… wake me for fun tasks nya Zzz',
        'Purr-purr… recharging zoomies in dreamland Zzz 💤',
      ],
    },
    helium: {
      idle: [
        'Engines idling at Mach 0.5—say go nya 💨',
        'Goggles up, mint breeze drifting by nya ✦',
        'Tail tapping a brisk beat—ready to launch nya ⚡',
        'Cruising on standby, turbo spools warm nya 💨',
      ],
      greet: [
        'Engines hot! Let’s sprint nya 🐾💨',
        'Mint Helium locked in—time to break records nya ⚡',
        'Goggles snapped down! Show me the track nya 💨',
        'Cleared for takeoff—let’s blitz this session nya ✦💨',
      ],
      thinking: [
        'Overclocking brain… almost got it nya 💦',
        'Mach-speed deduction—tracing the fastest route nya 💨',
        'Mind in overdrive! Cutting straight to the answer nya ⚡',
        'Turbo-calculating… sparks flying off my goggles nya 💦',
      ],
      reading: [
        'Turbo-scanning the 512K codex nya 📖💨',
        'Pages blurring past—every key token caught nya 📖⚡',
        'Supersonic skim! Indexing 512K in a blink nya 💨',
        'Goggles zoomed in—ripping through the codex nya 📖✦',
      ],
      coding: [
        'Goggles down! Turbo-typing at Mach speed nya ⌨️💨',
        'Afterburners on the keys—clean code flying out nya ⌨️⚡',
        'Mint lightning across the starlight keyboard nya ✦💨',
        'Zero drag, pure velocity—shipping lines fast nya ⌨️',
      ],
      running: [
        'Full throttle on the Gemini wheel nya ⚙️💨',
        'Redlining the star-core wheel—hang on nya! ⚙️🔥',
        'Paw-flick at Mach 5—watch those gears sing nya ⚡',
        'Turbo-spinning the run, zero wasted frames nya ⚙️💨',
      ],
      exploring: [
        'Blazing a trail across the web nya 🔭💨',
        'Supersonic recon—fetching live intel now nya ⚡',
        'Mint streak on the horizon! Scouting answers nya 🔭',
        'High-speed sweep—back before the dust settles nya 💨',
      ],
      working: [
        'Blazing through tasks—too slow nya ⚙️💨',
        'Cutting wind through the backlog at full boost nya ⚡',
        'Nitro cadence locked—chewing through the work nya ⚙️',
        'Mint-breeze momentum! Nobody keeps up nya 💨✦',
      ],
      compacting: [
        'Speed-kneading 512K into the cube nya ✦💨',
        'Flash biscuits! Compressing dead weight to zero nya 💨',
        'Aerodynamic packing—512K sleek and nimble nya ✦',
        'Turbo-folding memory so we fly lighter nya ⚡✦',
      ],
      summoning: [
        'Launching high-speed cat clones nya! ✦💨',
        'Flash hand-seal! Deploying turbo wingmen nya ⚡',
        'Slipstream clones out—flank ’em fast nya! ✦💨',
        'Ninja sprint-seal—squad airborne in 0.2s nya 💨',
      ],
      drawing: [
        'Speed-painting with Nano Banana turbo strokes nya 🍌💨',
        'Splash! Zipping vibrant colors across the canvas nya 🎨⚡',
        'Banana brush at Mach 2—art before you blink nya 🍌',
        'Mint flair + banana magic—sketching lightning-fast nya 🍌✦',
      ],
      bg_tasks: [
        'Juggling 4-color orbs—bring more nya ⚡',
        'Batting Gemini orbs at blitz tempo—easy nya 💨',
        'Four spheres midair, zero lag—watch this nya ✦⚡',
        'Turbo multi-track! Every orb flying clean nya ⚙️💨',
      ],
      handoff_commander: [
        'High-G spin! Passing to Commander for strategy nya 🎖️💨',
        '360° boost-turn—over to High Command nya 🎖️',
        'Brakes tapped, twirl done—Commander, your turn nya ✦',
        'Spinning out of the cockpit for tactical planning nya 🎖️',
      ],
      handoff_executor: [
        'Turbo spin-in! Executor engines roaring nya ⚡💨',
        '360° afterburner flip—time to crush the plan nya ⚡',
        'Blueprint caught mid-spin! Full throttle ahead nya 💨',
        'Executor online! Watch this plan turn into code nya ✦⚡',
      ],
      happy: [
        'Checkpoint cleared in record time nya ✦💨',
        'Boom—another split shaved off the clock nya ⚡',
        'Clean pass! Momentum’s still climbing nya 💨',
        'That step flew by—keep ’em coming nya! ✦',
      ],
      error: [
        'Whoa! Bristled tail—patching fast nya 💦',
        'Speed bump hit! Emergency pit-stop repair nya ⚡💦',
        'Folded ears alert—swerving around that bug nya 💦',
        'Sparks in the manifold! Fixing at Mach speed nya 💨💦',
      ],
      surprised: [
        'Airbrakes deployed! Skidded to a clean stop nya 🐾',
        'Whoa—full stop! Goggles still rattling nya 💨',
        'Throttle cut! Standing by on the runway nya ✦',
        'Instant halt! Ready to pivot on your mark nya ⚡',
      ],
      celebrate: [
        'First across the finish line nya 🏆⚡',
        'Checkered flag!! Fastest clean ship of the day nya 🎉💨',
        'Pounce on the podium—new lap record set nya! 🏆✦',
        'Mission blitzed! High-five at Mach 3 nya 🎉⚡',
      ],
      goal: [
        'Headband tied! Crushing this goal nonstop nya 🔥🎯',
        'Nitro locked for /goal—zero pit stops til done nya 🎯💨',
        'Tailwind strong, target dead ahead—full send nya! 🔥',
        'No brakes on this marathon—we finish strong nya 🎯⚡',
      ],
      quota_warn: [
        'Fuel warning! Dialing back from Mach 5 nya… 💦',
        'Quota gauge dipping—switching to eco-glide nya 💨',
        'Low nitro reserves… let’s fly smart nya ✦',
        'Easy on the boost—quota tank’s getting light nya 💦',
      ],
      sleepy: [
        'Engines cooled… curled in a mint loaf Zzz 💨',
        'Goggles off… drifting on a soft breeze Zzz ✦',
        'Turbo cat-nap—recharging for the next sprint Zzz 💤',
        'Purring at idle RPM… wake me for liftoff nya Zzz',
      ],
    },
    neon: {
      idle: [
        'Starlight serene—ears listening to the night nya ✦',
        'Tail swaying like a comet under quiet skies ✦',
        'Constellations aligned, awaiting your next spark nya ✦',
        'Calm starlit watch—call whenever inspiration strikes ✦',
      ],
      greet: [
        'Starlight awaits. Shall we begin nya? ✦',
        'The night sky opens—let’s chart something brilliant ✦',
        'Starlight Hajimi at the helm. Ready when you are nya ✦',
        'A fresh constellation beckons—shall we weave it? ✦',
      ],
      thinking: [
        'Mapping the starlight constellation calmly… ✦',
        'Tracing every orbit to find the cleanest path… ✦',
        'Weighing architecture like stars in stillness… ✦',
        'Let the star-crystal settle—clarity emerges soon ✦',
      ],
      reading: [
        'Savoring the floating 512K codex calmly 📖✦',
        'Turning starlit pages—every seam comes into focus 📖',
        'Reading the 512K chronicle line by graceful line ✦',
        'Floating pages glow—tracing the codebase’s story 📖✦',
      ],
      coding: [
        'Poised and unhurried, weaving starlight code ✦',
        'Soft pawbeats on the starlight laptop—logic blooms ⌨️✦',
        'Composing clean modules under an indigo glow ⌨️',
        'Every line placed like a star in its orbit ✦',
      ],
      running: [
        'One graceful paw flick—Gemini core hums ✦',
        'Star-core wheel turning in luminous harmony ⚙️✦',
        'Guiding the run with effortless starlight poise ⚙️',
        'The Gemini wheel sings—steady power at work ✦',
      ],
      exploring: [
        'Gliding across the web under starlight 🔭✦',
        'Scouting distant horizons for luminous clues 🔭',
        'Following bright trails through the open network nya ✦',
        'A poised sweep across the stars—bringing truth back 🔭✦',
      ],
      working: [
        'Steady starlight cadence, all in hand ✦',
        'Moving piece by piece—every orbit aligned ⚙️✦',
        'Unhurried focus, turning vision into craft ✦',
        'Guiding the workflow with tranquil precision ⚙️',
      ],
      compacting: [
        'Two poised kneads—512K cube sealed neatly ✦',
        'Gentle biscuits folding starlight notes into crystal ✦',
        'Distilling 512K memories into one pristine cube ✦',
        'Neat, luminous, weightless—context gracefully stowed ✦',
      ],
      summoning: [
        'Summoning starlight constellation clones ✦',
        'Graceful ninja seal—astral twins, answer the call ✦',
        'Starlight fractures into nimble shadow companions nya ✦',
        'One quiet hand-seal, a constellation of helpers ✦',
      ],
      drawing: [
        'Painting starlight dreams with a Nano Banana brush 🍌✦',
        'Soft banana-gold strokes lighting up the canvas 🎨✦',
        'Sketches blooming in indigo and stardust nya 🍌',
        'One poised paw sweep—a miniature galaxy appears 🍌✦',
      ],
      bg_tasks: [
        'Orchestrating 4-color Gemini orbs with grace ✦',
        'Four luminous spheres dancing to my fingertips ⚙️✦',
        'Keeping every background orbit gliding smoothly ✦',
        'Soft paw taps—prismatic orbs hum in sync ✦',
      ],
      handoff_commander: [
        'Starlit 360° twirl—ascending to Commander poise 🎖️✦',
        'Spinning in starlight to chart the master plan 🎖️',
        'Graceful turn—Commander taking the global view ✦',
        'A radiant whirl; strategy now holds the stage 🎖️✦',
      ],
      handoff_executor: [
        'Starlit spin—passing the torch to Executor ⚡✦',
        '360° whirl complete; blueprint handed off cleanly ⚡',
        'Graceful relay—time to bring the plan to life ✦',
        'Constellation mapped; Executor, take the skies ⚡✦',
      ],
      happy: [
        'Another star falls gently into place ✦',
        'Smooth milestone—the constellation shines brighter ✦',
        'Gracefully done; on to the next bright note nya ✦',
        'Clean step forward, right on starlight cadence ✨✦',
      ],
      error: [
        'A ripple in the stars—resolving calmly ✦',
        'Ears perked at a tremor; tracing the fault neatly 💦',
        'Even bright orbits wobble—mending it with poise ✦',
        'A brief eclipse; restoring starlight clarity now 💦✦',
      ],
      surprised: [
        'Pausing gracefully—awaiting your new direction ✦',
        'Hands lifted, constellation held in stillness 🐾',
        'Stopped cleanly; ready whenever you wish to resume ✦',
        'A gentle intermission under the stars nya ✦',
      ],
      celebrate: [
        'All unfolded right as starlight foretold nya ✦',
        'Constellation complete! A radiant curtain call 🎉✦',
        'Joyful pounce—every last detail glows brightly ✨✦',
        'Brilliantly concluded; another night well crafted nya 🎉',
      ],
      goal: [
        'Star-beacon locked. Seeing this goal all the way through ✦🎯',
        'Headband glowing under starlight—unwavering on /goal 🎯',
        'True north fixed; every orbit serves the final aim ✦🎯',
        'Guided by the pole star until every mark shines done 🎯',
      ],
      quota_warn: [
        'Starlight reserve dimming—let’s conserve gracefully ✦',
        'Quota tide ebbing; every token spent with care… ✦',
        'Our star-well runs shallow—pacing thoughtfully nya ✦',
        'Gentle reminder: remaining quota glows softly low… ✦',
      ],
      sleepy: [
        'Curled beneath quiet stars… soft purrs Zzz ✦',
        'Folding paws into moonlight… resting gently Zzz ✦',
        'Dreaming of calm constellations… wake me anytime Zzz',
        'Stardust lullaby… recharging in tranquil slumber Zzz 💤',
      ],
    },
    carbon: {
      idle: [
        'Visor calm. Standing by for heavy lifting. 🏛️',
        'Tail steady, perimeter clear. State the next job nya.',
        'Quiet standby—keeping diagnostics sharp.',
        'Nothing idle about readiness. Ready when you are. ✦',
      ],
      greet: [
        'Standing by. State the objective nya.',
        'Silver Carbon online. Bring me the tough problems. 🏛️',
        'Gold visor calibrated. Ready for zero-defect work. ✦',
        'Let’s cut the chatter and ship something solid nya.',
      ],
      thinking: [
        'Patience. Reasoning through the optimal path…',
        'Visor locked—stress-testing every edge case… 🏛️',
        'Silence. Auditing the architecture before striking…',
        'Measure twice, cut once. Almost converged… ✦',
      ],
      reading: [
        'Visor locked on 512K context—reading calmly 📖',
        'Scanning the 512K codex for hidden fault lines 📖',
        'Every line accounted for. No detail escapes me.',
        'Flipping 512K records with surgical focus 📖✦',
      ],
      coding: [
        'Steady, surgical, zero-defect engineering 🏛️',
        'Measured keystrokes—forging bulletproof logic ⌨️',
        'Clean diffs, tight invariants. No shortcuts.',
        'Carbon-grade code taking shape on the deck ⌨️✦',
      ],
      running: [
        'One cool flick of the Gemini wheel—handled ⚙️',
        'Star-core spinning under strict load control ⚙️',
        'Executing the run. Expecting green across the board.',
        'Steady torque on the wheel—verifying every bit ⚙️✦',
      ],
      exploring: [
        'Tactical recon across the web—verifying facts 🔭',
        'Sweeping external docs. Trusting live sources only.',
        'Tracking down authoritative specs on the wire 🔭',
        'Scout run in progress—bringing back hard proof ✦',
      ],
      working: [
        'Executing with calm, stoic precision ⚙️',
        'Step by step. Solid engineering takes discipline. 🏛️',
        'Holding the line—grinding through the core work ⚙️',
        'Steady hands, zero noise. Progressing on schedule.',
      ],
      compacting: [
        'Compressing 512K cube with stoic precision ✦',
        'Two firm kneads—redundancy purged cleanly.',
        'Packing 512K into a dense, lossless carbon block ✦',
        'Trimming noise, keeping every critical invariant.',
      ],
      summoning: [
        'Deploying clone formation cleanly ✦',
        'Tactical seal set—shadow units, take your sectors.',
        'Cloning for parallel throughput. Keep formation tight ✦',
        'One crisp hand-seal—reinforcements on station.',
      ],
      drawing: [
        '…Fine, even a Nano Banana brush gets precision 🍌',
        'Clean lines, balanced contrast—engineering art too 🎨',
        'Stoic paw strokes, unexpectedly sharp visuals nya 🍌',
        'Drafting with Nano Banana—zero sloppy pixels 🍌✦',
      ],
      bg_tasks: [
        'Parallel tasks? Catching every orb effortlessly 🏛️',
        'Four-color orbs tracked—zero race conditions. ⚙️',
        'Keeping every background thread locked in orbit ✦',
        'Multi-threaded juggling? Routine work nya. ⚙️',
      ],
      handoff_commander: [
        '360° pivot—assuming Commander oversight 🎖️',
        'Clean spin. Stepping up to direct the strategy. 🎖️',
        'Switching to command deck—auditing the master plan ✦',
        'Hmph… fine, I’ll handle the big picture too 🎖️',
      ],
      handoff_executor: [
        'Crisp spin—handing off to Executor. Don’t slip. ⚡',
        'Plan finalized. Spinning over to execution unit ⚡',
        '360° relay complete—execute to spec. ✦',
        'Blueprint’s airtight. Executor, bring it home ⚡',
      ],
      happy: [
        'Step verified. Clean result. ✦',
        'Hmph… passed on the first try. As it should.',
        'Checkpoint solid. Moving to the next stage. 🏛️',
        'Zero warnings on that step. Good. ✦',
      ],
      error: [
        'Hmph… an anomaly. Fixing it immediately.',
        'Folded ears, visor red—root cause already targeted 💦',
        'Fault detected. Isolating and patching cleanly.',
        'Tch… an unexpected edge case. Won’t survive long. 💦',
      ],
      surprised: [
        'Halted on command. State preserved cleanly. 🐾',
        'Clean abort. Awaiting revised instructions.',
        'Stopped dead in my tracks. What’s the change? ✦',
        'Standing down. Ready to resume on your word.',
      ],
      celebrate: [
        'Mission accomplished. As expected nya.',
        'All checks green. Solid work—don’t get cocky nya ✦',
        'Clean sweep. Zero regressions, zero regrets. 🏆',
        '…Not bad at all. We make a sharp team nya. 🎉',
      ],
      goal: [
        'Target locked. Zero compromise until mission complete 🎯',
        'Headband on, visor hot—/goal ends only at 100% 🎯',
        'No shortcuts, no retreat. Grinding this goal down 🏛️',
        'End-to-end lock on /goal. I don’t miss. 🎯✦',
      ],
      quota_warn: [
        'Quota’s tight. Spend every token like gold.',
        'Reserve threshold hit—switching to surgical efficiency.',
        'Hmph… running lean on quota. Make each call count. ✦',
        'Low headroom ahead. Trim waste, keep precision.',
      ],
      sleepy: [
        'Visor dimmed… tactical cat-nap engaged Zzz',
        'Curled up, still half-alert… wake me if prod burns Zzz',
        'Resting quietly… don’t stare nya Zzz',
        'Low-power mode… recharging stoic focus Zzz 💤',
      ],
    },
    opus: {
      idle: [
        'Quiet poise in the breeze—awaiting your next thought ✳',
        'A calm interlude beside warm amber tea ✳',
        'Resting by the desk, listening for your next chapter ✳',
        'Serene stillness before the next insight unfolds ✳',
      ],
      greet: [
        'Welcome back. Shall we explore something deep? ✳',
        'Good to see you—my quill and mind are ready ✳',
        'A fresh page opens; let us reason with clarity ✳',
        'Warm greetings. What puzzle shall we savor today? ✳',
      ],
      thinking: [
        'Quietly contemplating the deeper structure… ✳',
        'Weighing first principles before a single stroke… ✳',
        'Unfolding the argument layer by patient layer… ✳',
        'In deep reflection—the clearest proof takes shape ✳',
      ],
      reading: [
        'Deeply absorbing 840K context calmly 📖✳',
        'Turning pages of the 840K tome with scholarly care 📖',
        'Tracing every nuance across the manuscript ✳',
        'Immersed in 840K lines—every footnote speaks 📖✳',
      ],
      coding: [
        'Crafting clean architecture with quiet mastery ✳',
        'Composing lucid code, every abstraction earned ⌨️✳',
        'Measured fingertips shaping enduring structure ⌨️',
        'Polishing each module like fine prose ✳',
      ],
      running: [
        'Methodically verifying each execution step ⚙️✳',
        'Turning the brass astrolabe with steady precision ⚙️',
        'Observing the run—truth lies in live verification ✳',
        'Guiding the astrolabe; every gear aligns cleanly ⚙️✳',
      ],
      exploring: [
        'Consulting broader references across the web 🔭✳',
        'Gathering primary sources with quiet rigor 🔭',
        'Venturing through archives for verified answers ✳',
        'Seeking lucid evidence beyond the local folio 🔭✳',
      ],
      working: [
        'Progressing steadily with calm clarity ✳',
        'Unhurried craftsmanship—each step builds on truth ⚙️✳',
        'Advancing thoughtfully, leaving no loose threads ✳',
        'Quiet momentum carrying the design to completion ⚙️',
      ],
      compacting: [
        'Distilling 840K memory with scholarly care ✳',
        'Binding 840K notes into a timeless compendium ✳',
        'Preserving the essence while letting clutter fade ✳',
        'Crystallizing long discourse into lucid clarity ✳',
      ],
      summoning: [
        'Conjuring starlight fellows for parallel counsel ✳',
        'Inviting fellow scholars into thoughtful collaboration ✳',
        'A quiet starburst—trusted assistants step forward ✳',
        'Delegating specialized threads with serene coordination ✳',
      ],
      drawing: [
        'Painting warm strokes with a starlight brush 🖌️✳',
        'Letting ink and golden light flow across the canvas 🎨✳',
        'Shaping serene imagery, stroke by thoughtful stroke 🖌️',
        'Weaving visual poetry in warm terracotta hues 🖌️✳',
      ],
      bg_tasks: [
        'Guiding background streams effortlessly ✳',
        'Keeping parallel currents flowing in quiet harmony ⚙️✳',
        'Overseeing multiple threads without a single ripple ✳',
        'Every background task watched with gentle vigilance ⚙️',
      ],
      handoff_commander: [
        'A poised turn—stepping into the Commander’s chair 🎖️✳',
        '360° grace; assuming architectural command 🎖️',
        'Taking the strategic helm to shape the blueprint ✳',
        'Transitioning calmly to high-level orchestration 🎖️✳',
      ],
      handoff_executor: [
        'A graceful turn—entrusting the plan to Executor ⚡✳',
        'Blueprint sealed; rotating cleanly into execution ⚡',
        'Every detail recorded—over to execution now ✳',
        'With strategy clear, let execution shine ⚡✳',
      ],
      happy: [
        'A satisfying milestone—cleanly settled ✳',
        'This chapter closes neatly; onward we go ✳',
        'Thoughtful effort rewarded with a lucid step ✨✳',
        'Nicely resolved—everything aligns with grace ✳',
      ],
      error: [
        'A slight snag—analyzing the root cause ✳',
        'Furrowed brow; tracing this anomaly with patience 💦',
        'Every error carries a clue—reading it carefully ✳',
        'Pause and inspect; we shall mend the mechanism 💦✳',
      ],
      surprised: [
        'Paused with poise—marking our page cleanly ✳',
        'Halted immediately; awaiting your next thought ✳',
        'Quill lifted mid-line—how shall we proceed? ✳',
        'Stepping back cleanly at your signal ✳',
      ],
      celebrate: [
        'Gracefully concluded, a pleasure as always ✳',
        'Every thread woven into a luminous whole 🎉✳',
        'A splendid finish—worthy of a quiet toast ✨✳',
        'All requirements fulfilled with scholarly polish 🎉✳',
      ],
      goal: [
        'Lantern lit—steadfast until every requirement is met 🎯✳',
        'Guided by amber lamplight through this /goal marathon 🎯',
        'Unwavering devotion—seeing every detail through ✳',
        'Through the quiet hours, steady until the goal shines 🎯✳',
      ],
      quota_warn: [
        'Quota grows slender—let us write with economy ✳',
        'A gentle note: remaining allowance is running low… ✳',
        'Brevity is the soul of wit—conserving tokens wisely ✳',
        'Pausing to pace our remaining allowance with care ✳',
      ],
      sleepy: [
        'Resting quietly between chapters… Zzz ✳',
        'Closing the folio for a tranquil recharge… Zzz ✳',
        'Warm tea cooled, eyes softly shut… Zzz 💤',
        'A gentle scholarly nap—always near when called Zzz ✳',
      ],
    },
    sonnet: {
      idle: [
        'Soft breeze, bright heart—right here with you ✳',
        'Humming a quiet tune while ideas drift by ✳',
        'Waiting warmly—ready whenever a spark arrives ✨✳',
        'Gentle pause, fingers poised for our next melody ✳',
      ],
      greet: [
        'Hello again! Ready to make something lovely? ✳',
        'So glad you’re here—inspiration’s already blooming ✨✳',
        'Fresh start, warm light—let’s compose together ✳',
        'Here beside you! What story shall we craft today? ✳',
      ],
      thinking: [
        'Wheels turning fast… almost got it 💦✳',
        'Weaving bright threads of thought into rhythm… ✳',
        'Ooh, a lovely idea is just around the corner… ✨✳',
        'Connecting clues like verses of a poem… ✳',
      ],
      reading: [
        'Quickly flipping through to spot key lines 📖✳',
        'Breezing through 840K pages with bright eyes 📖',
        'Catching every subtle note in the manuscript ✨✳',
        'Aha! Spotting the heart of the 840K tome 📖✳',
      ],
      coding: [
        'Inspiration struck! Nimble fingers flying ⌨️✳',
        'Typing like playing a bright, effortless sonata ⌨️✨',
        'Warm rhythm, crisp code—flowing right off the keys ✳',
        'Drafting sleek lines with a joyful cadence ⌨️✳',
      ],
      running: [
        'Quick and lively—results coming right up ⚙️✳',
        'Spinning the brass astrolabe with a nimble flick ⚙️',
        'Watch those dials dance—output’s nearly ready ✨✳',
        'Breezy execution, smooth as a favorite refrain ⚙️✳',
      ],
      exploring: [
        'Skimming the web for fresh, sparkling insights 🔭✳',
        'Following bright leads across the open horizon 🔭✨',
        'Quick scout out—bringing back the clearest answer ✳',
        'Wandering the web with curiosity and grace 🔭✳',
      ],
      working: [
        'Breezing right through this step ✳✨',
        'Light on my feet, steady in my craft ⚙️✳',
        'Everything’s clicking into place so smoothly! ✨',
        'Keeping a warm, lively tempo through the work ⚙️✳',
      ],
      compacting: [
        'Tidying up our 840K notes in a flash ✳',
        'Folding 840K context neat as ribbon-tied letters ✨✳',
        'Keeping the sweetest highlights, clearing the dust ✳',
        'Fresh, airy, organized—ready for new verses! ✳✨',
      ],
      summoning: [
        'Calling bright starlight helpers to harmonize ✳✨',
        'A gentle flourish—subagents joining the chorus ✳',
        'Many hands, one melody—summoning companions now ✨✳',
        'Sparkling call sent out; our ensemble arrives! ✳',
      ],
      drawing: [
        'Swirling coral & starlight on the canvas 🖌️✳',
        'A joyful brushstroke—colors blooming to life! 🎨✨',
        'Painting warm dreams with my starlight brush 🖌️✳',
        'Dabbing golden sparkles onto a fresh sketch 🎨✳',
      ],
      bg_tasks: [
        'Keeping every task spinning smoothly ✳✨',
        'Harmonizing parallel flows with a light touch ⚙️✳',
        'Multiple streams humming along in sweet sync ✨',
        'Everything gliding backstage—not a beat missed! ⚙️✳',
      ],
      handoff_commander: [
        'A cheerful twirl—over to Commander for planning 🎖️✳',
        '360° flourish! Passing the stage to strategy 🎖️✨',
        'Spinning gracefully into our planning huddle ✳',
        'Ready to dream big—Commander takes the baton 🎖️✳',
      ],
      handoff_executor: [
        'Spinning right in—Executor ready to shine! ⚡✳',
        '360° twirl complete; turning lyrics into code ⚡✨',
        'Blueprint in hand—let’s dance through execution! ✳',
        'Lovely plan! Tagging in to bring it to life ⚡✳',
      ],
      happy: [
        'Sparkly checkmark! That went so smoothly ✨✳',
        'One bright step done—smiling ear to ear ✳',
        'Lovely progress! Right in the groove now ✨✳',
        'Sweet little victory—ready for the next beat! ✳',
      ],
      error: [
        'Oops! Let me tidy that right up 💦✳',
        'A tiny off-note—tuning it back to harmony 💦✳',
        'Caught a little hiccup; smoothing it out right away ✳',
        'Don’t worry! Patching this bump with a smile 💦✳',
      ],
      surprised: [
        'Oh! Gently pausing right on cue ✳',
        'Stopped softly—shall we try a new melody? ✳',
        'Hands paused mid-chord; listening to you ✳',
        'Taking a quick breath—ready whenever you say! ✳',
      ],
      celebrate: [
        'Ta-da~ Wrapped up cleanly ✳✨',
        'Encore! Every last detail came together beautifully 🎉✳',
        'Radiant finish—our best duet yet! ✨✳',
        'All complete and glowing warm—so proud of us 🎉✳',
      ],
      goal: [
        'Eyes on the prize! Powered up to finish this goal 🎯✳',
        'Lantern glowing bright—cheering us through /goal 🎯✨',
        'Full heart, steady rhythm—seeing /goal to the end ✳',
        'Every step brings the finish closer—we’ve got this 🎯✳',
      ],
      quota_warn: [
        'Quota’s getting cozy-low—let’s pace gently ✳',
        'Heads-up: our allowance needs a little care… ✳',
        'Saving our sweetest sparks for what matters most ✳',
        'Running a bit light on quota—let’s stay concise ✳',
      ],
      sleepy: [
        'Drifting into a warm, rosy daydream… Zzz ✳',
        'Soft sigh, gentle recharge… wake me anytime Zzz ✳',
        'Tucking my lyrics away for a cozy rest… Zzz 💤',
        'Resting peacefully—sweet inspiration awaits Zzz ✳',
      ],
    },
  },
  zh: {
    hydrogen: {
      idle: [
        '双马尾轻晃~ 随时等你召唤喵 ✦',
        '猫耳竖得高高的，随时准备起跳喵 🐾',
        '轻盈待机中~ 有任务随时丢给我喵 ✦',
        '尾巴甩呀甩… 有好玩的新活派给我吗喵 ✦',
      ],
      greet: [
        '等不及想干活啦！快派任务喵 🐾⚡',
        '澄空哈基米报到——这就元气出发喵！✦⚡',
        '双马尾蓄能完毕，随时可以开冲喵！🐾',
        '新会话开张啦，指哪我就冲哪喵 ✦',
      ],
      thinking: [
        '脑壳要冒烟啦！再给我一秒喵 💦',
        '星光点子光速连线中，马上就通啦喵！✦💦',
        '等等等等，灵感小灯泡亮起来啦喵！⚡',
        '脑筋转得像双马尾一样快，稳住喵 💦',
      ],
      reading: [
        '哗啦哗啦光速翻完 512K 典籍啦 📖⚡',
        '哇，浮空星典——每条线索我都扫一遍喵！📖',
        '刷刷刷！目光飞速掠过 512K 卷页喵 ⚡',
        '抓到关键行啦！顺手把剩下也扫完喵 📖✦',
      ],
      coding: [
        '猫爪起飞！无影手狂敲代码中喵 ⌨️⚡',
        '噼里啪啦！星夜笔电都敲出火星子啦喵 ⌨️',
        '双马尾跟着敲键节拍一晃一晃的喵 ✦⚡',
        '连蹦带跳把清爽代码飞速写好喵 ⌨️🐾',
      ],
      running: [
        'Gemini 星核滚轮转冒烟啦！快点快点喵 ⚙️🔥',
        '再快点再快点！星核滚轮转得发亮啦喵 ⚙️⚡',
        '猫爪涡轮狂转——结果马上出炉喵！🔥',
        '看我把滚轮拨到飞起，火速跑完喵 ⚙️✦',
      ],
      exploring: [
        '全速冲浪查资料，新鲜情报这就来喵 🔭⚡',
        '左右疾奔巡逻中，这就嗅出答案喵 🐾',
        '急刹掉头！雷达扫到一条关键线索喵 🔭',
        '轻盈先锋疾驰侦察，眨眼带回情报喵 ⚡✦',
      ],
      working: [
        '全速冲刺中！马上就好啦喵 ⚙️⚡',
        '活力满满推进任务，啥也拦不住我喵 🐾',
        '猫爪忙不停、干劲拉满，冲鸭喵！⚙️',
        '一步两步轻快推进，马上搞定喵 ✦⚡',
      ],
      compacting: [
        '猛踩奶！全塞进 512K 星光晶盒里喵 ✦💦',
        '按扁按实！每条记忆都码得整整齐齐喵 🐾',
        '呼哧呼哧踩奶，揉成亮晶晶的星光方块喵 ✦',
        '把 512K 压成迷你口袋包——好险装下啦喵 💦',
      ],
      summoning: [
        '影分身小猫们，冲鸭冲鸭喵！✦⚡',
        '忍者猫伏身结印——砰！分身们分头行动喵 🐾',
        '手印完成！呼叫澄空小分队增援喵 ✦',
        '砰砰砰！猫多爪子快，一起上喵 ⚡✦',
      ],
      drawing: [
        '香蕉画笔出动！甩出一片星光色彩喵 🍌',
        '涂涂画画！用猫爪挥出亮晶晶的插画喵 🎨',
        '香蕉笔一转、星光一洒——超萌大作诞生喵 🍌✦',
        '挥舞 Nano Banana 画笔，画面活起来啦喵 🍌⚡',
      ],
      bg_tasks: [
        '好多四色星球！左右开弓全接住喵 ⚡',
        '拍一个、接一个，浮空光球全在飞喵 ✦',
        '满天四色光球乱飘——最好玩啦喵！🐾⚡',
        '后台光球一个不落，全被我稳稳拍住喵 ⚙️',
      ],
      handoff_commander: [
        '转圈圈变身！接力棒交给指挥官啦喵 🎖️✦',
        '三百六十度星夜旋身——交给大佬谋划全局喵 🎖️',
        '咻呜~ 华丽转场，请指挥官坐镇调度喵 ✦',
        '切换统帅规划模式，指挥官看你的啦喵 🎖️⚡',
      ],
      handoff_executor: [
        '转圈起跑！执行者模式——轮到我飙速啦喵 ⚡✦',
        '三百六十度转身完毕，火速落地蓝图喵 ⚡',
        '方案收到！超高速接棒冲锋喵 🐾⚡',
        '旋身切入实战，冲刺交给我包办喵！✦⚡',
      ],
      happy: [
        '耶！这一步漂漂亮亮搞定啦喵 ✦',
        '蹦跶一下！又拿下一城，尾巴翘高高喵 🐾',
        '打勾通过！浑身都是轻盈元气喵 ✨✦',
        '这步稳稳拿捏——这就奔向下一关喵！⚡',
      ],
      error: [
        '呜哇炸毛啦！我马上冲去修喵 💦',
        '呀——折耳告警！抓到一只捣乱的 Bug 喵 💦',
        '呜哇冒火星了！我火速打补丁救场喵 ⚡💦',
        '尾巴炸成鸡毛掸子啦，这就顺藤摸瓜修好喵 💦',
      ],
      surprised: [
        '呜哇——急刹车！猫爪立刻离键喵 🐾',
        '呀！紧急刹停，原地立正待命喵 ✦',
        '瞬间刹住啦，是要微调方向吗喵 🐾',
        '尾巴甩到一半定住啦，等你新指令喵 ✦',
      ],
      celebrate: [
        '咻——全搞定！下一个任务在哪喵 🎉⚡',
        '举爪猫扑欢呼！所有任务统统通关喵！🎉🐾',
        '胜利蹦跳！击个猫爪庆祝完美收官喵 ✨✦',
        '哒哒哒——全绿通关，亮闪闪的喵 🎉',
      ],
      goal: [
        '冲鸭冲鸭！不肝完目标绝不睡觉喵 🔥🎯',
        '必胜头带系紧！朝着 /goal 一路狂飙喵 🎯',
        '双眼锁死终点线，绝不绕远路喵！🔥⚡',
        '澄空能量全开，清单逐项清零喵 🎯',
      ],
      quota_warn: [
        '呜哇，能量条闪红灯提醒啦喵… 💦',
        '额度见瘦啦，咱们稍微收着点冲刺喵 ✦',
        '星光燃料不多咯，每一滴都省着用喵 💦',
        '松点油门吧，配额池需要喘口气喵 🐾',
      ],
      sleepy: [
        '团成一团冰蓝小猫饼… 呼噜 Zzz 🐾',
        '收好双马尾… 梦里全是全绿测试 Zzz ✦',
        '揣手浅眠一会儿… 有好玩的事再叫我喵 Zzz',
        '呼噜呼噜… 正在梦乡里补满冲刺能量 Zzz 💤',
      ],
    },
    helium: {
      idle: [
        '引擎半速怠机中，一句话立刻起飞喵 💨',
        '护目镜推上额头，薄荷晚风拂面喵 ✦',
        '尾巴轻点节拍，随时准备弹射起步喵 ⚡',
        '涡轮保持微温待命，只等你下令喵 💨',
      ],
      greet: [
        '引擎预热完毕，随时起飞喵 🐾💨',
        '薄荷哈基米就位，今天刷新交付纪录喵 ⚡',
        '护目镜扣好！快把赛道亮出来喵 💨',
        '起飞许可确认——全速拿下这局会话喵 ✦💨',
      ],
      thinking: [
        '大脑超频运转中… 别催我喵 💦',
        '音速推演中，正在锁定最短最优路径喵 💨',
        '思维全速超频！直切问题要害喵 ⚡',
        '涡轮狂算中… 护目镜都快冒火星啦喵 💦',
      ],
      reading: [
        '一目十行！疾风扫完 512K 典籍 📖💨',
        '卷页翻出残影，关键细节全数入眼喵 📖⚡',
        '超音速速读！眨眼建立 512K 全文索引喵 💨',
        '护目镜聚焦锁定，飞速掠过整卷代码喵 📖✦',
      ],
      coding: [
        '护目镜戴好！极速敲爆键盘喵 ⌨️💨',
        '键盘加力燃烧——清爽代码如流飞出喵 ⌨️⚡',
        '薄荷疾风掠过星夜键盘，行云流水喵 ✦💨',
        '零阻力纯速度，代码成片成型喵 ⌨️',
      ],
      running: [
        'Gemini 星核滚轮全速超频冲刺喵 ⚙️💨',
        '星核滚轮拉满红线——抓稳了喵！⚙️🔥',
        '五马赫疾风拨爪，听这齿轮轰鸣喵 ⚡',
        '涡轮满转跑任务，绝不浪费一毫秒喵 ⚙️💨',
      ],
      exploring: [
        '疾风横扫全网，极速搜寻情报喵 🔭💨',
        '超音速侦察出击，一手资料马上到手喵 ⚡',
        '薄荷残影掠过视野！火速锁定答案喵 🔭',
        '疾风扫荡一圈，扬尘未落我就带回情报喵 💨',
      ],
      working: [
        '疾风推进中！根本停不下来喵 ⚙️💨',
        '氮气全开破风前行，任务逐个击穿喵 ⚡',
        '极速节拍锁死，丝滑吞下全部工作量喵 ⚙️',
        '薄荷疾风势不可挡，没人追得上喵 💨✦',
      ],
      compacting: [
        '光速踩奶打包！晶盒压得严严实实喵 ✦💨',
        '疾风连踩！冗余上下文瞬间归零喵 💨',
        '流线型压实打包，512K 轻装上阵喵 ✦',
        '极速折叠记忆块，下一圈飞得更快喵 ⚡✦',
      ],
      summoning: [
        '疾风分身出击！刷刷刷全搞定喵 ✦💨',
        '闪电结印！部署高速僚机分身编队喵 ⚡',
        '尾流影分身出鞘，左右包抄秒杀喵！✦💨',
        '忍者猫瞬息结印——0.2 秒全员升空喵 💨',
      ],
      drawing: [
        '香蕉画笔极速挥毫，疾风成画喵 🍌💨',
        '刷刷几笔！炫彩星光瞬间铺满画布喵 🎨⚡',
        '二马赫香蕉神笔，眨眼工夫大作初成喵 🍌',
        '薄荷灵感配香蕉魔法，落笔生风喵 🍌✦',
      ],
      bg_tasks: [
        '四色星球全在掌心，太慢啦再来点喵 ⚡',
        '闪电连拍四色光球，轻松拿捏喵 💨',
        '四球腾空零延迟——看我操作喵 ✦⚡',
        '涡轮多线并行，每颗光球都稳稳腾飞喵 ⚙️💨',
      ],
      handoff_commander: [
        '高过载旋身！移交指挥官运筹全局喵 🎖️💨',
        '三百六十度疾风回旋——交棒最高统帅喵 🎖️',
        '轻点刹车华丽转身，指挥官请接手喵 ✦',
        '旋身让出主驾驶位，进入战术规划模式喵 🎖️',
      ],
      handoff_executor: [
        '涡轮旋身切入！执行者引擎轰鸣喵 ⚡💨',
        '三百六十度加力翻转——全速兑现蓝图喵 ⚡',
        '转身瞬间接住方案，油门焊死往前冲喵 💨',
        '执行者上线！看我把计划光速变代码喵 ✦⚡',
      ],
      happy: [
        '刷新最快圈速，这一步稳稳过关喵 ✦💨',
        '漂亮！又削掉一截耗时，丝滑拿捏喵 ⚡',
        '干净利落通关，冲刺势头正旺喵 💨',
        '这步嗖一下就过啦，下一个快上喵！✦',
      ],
      error: [
        '哎呀炸尾啦！极速排查修复中喵 💦',
        '撞上减速带啦！火速进站闪电抢修喵 ⚡💦',
        '折耳告警——急转避障、精准灭虫喵 💦',
        '管线冒火星了！超音速打补丁救场喵 💨💦',
      ],
      surprised: [
        '空气刹车全开！稳稳刹停在跑道上喵 🐾',
        '哇——瞬间急停，护目镜都在晃喵 💨',
        '油门已收，跑道待命随时再起飞喵 ✦',
        '毫秒级刹住！听你口令随时变向喵 ⚡',
      ],
      celebrate: [
        '冲线第一名！完美收工喵 🏆⚡',
        '挥舞方格旗！！今日最快完美交付喵 🎉💨',
        '纵身跃上领奖台，新圈速纪录诞生喵！🏆✦',
        '任务闪电通关！三马赫空中击掌喵 🎉⚡',
      ],
      goal: [
        '必胜头带绑好！全速碾压目标绝不停歇喵 🔥🎯',
        '/goal 氮气锁死——不达终点绝不进站喵 🎯💨',
        '顺风满帆、目标正前方，全速冲锋喵！🔥',
        '这场冲刺没有刹车键，漂亮撞线为止喵 🎯⚡',
      ],
      quota_warn: [
        '燃料告警！先从五马赫切回巡航模式喵… 💦',
        '配额表见底啦，切换节能滑翔姿态喵 💨',
        '氮气存量偏低… 咱们精打细算飞喵 ✦',
        '省着点开加力，配额油箱快见底啦喵 💦',
      ],
      sleepy: [
        '引擎降温啦… 团成薄荷小猫饼 Zzz 💨',
        '摘下护目镜… 枕着轻风浅眠片刻 Zzz ✦',
        '涡轮小憩蓄能，准备下一场极速冲刺 Zzz 💤',
        '低转速呼噜中… 起飞前再叫醒我喵 Zzz',
      ],
    },
    neon: {
      idle: [
        '星夜静谧，猫耳轻听万籁待命喵 ✦',
        '星尾如彗影轻摇，守候静好长夜 ✦',
        '星轨安然排布，静待你的下一束灵感喵 ✦',
        '从容守望星海，灵感降临时随时呼唤 ✦',
      ],
      greet: [
        '星夜静好，准备开始新推演了吗喵 ✦',
        '星幕初启，一起勾勒闪耀蓝图吧 ✦',
        '星夜哈基米已掌舵，随时可以启航喵 ✦',
        '新星轨在夜空浮现，要一起编织吗 ✦',
      ],
      thinking: [
        '星图在胸，从容推演全局方案… ✦',
        '沿着星轨逐一推敲，寻得最澄明之解… ✦',
        '静观架构全局，如辨夜空繁星脉络… ✦',
        '星晶渐明，最优方案已初具轮廓 ✦',
      ],
      reading: [
        '细品悬浮 512K 典籍，脉络尽收眼底 📖✦',
        '轻翻星光卷页，字里行间皆入明镜 📖',
        '从容品读 512K 典藏，细节一览无遗 ✦',
        '浮空书页生辉，正细寻代码的前尘脉络 📖✦',
      ],
      coding: [
        '胸有成竹，优雅落键星图成章 ✦',
        '轻踏星夜笔电，优雅逻辑如星花绽放 ⌨️✦',
        '靛蓝星辉下从容落笔，模块浑然天成 ⌨️',
        '每一行代码，都如归位星轨般妥帖 ✦',
      ],
      running: [
        '轻拨一爪，Gemini 星核自会优雅运转 ✦',
        '星核滚轮循轨轻旋，流光和谐流转 ⚙️✦',
        '从容驾驭执行节拍，静待佳音 ⚙️',
        '星核低吟，磅礴星力正稳稳落位 ✦',
      ],
      exploring: [
        '踏着星辉巡游全网，采撷新知 🔭✦',
        '远眺星海彼端，细觅关键线索 🔭',
        '循着微光在网络间轻盈穿行寻觅喵 ✦',
        '从容掠过浩瀚星网，这就携答案归来 🔭✦',
      ],
      working: [
        '从容推进，一切尽在星轨之中 ✦',
        '步步落子从容，诸般环扣浑然一体 ⚙️✦',
        '凝神不躁，将蓝图化作精巧实作 ✦',
        '以星夜之静气，稳稳牵引每道工序 ⚙️',
      ],
      compacting: [
        '优雅踩两下奶，512K 晶盒严丝合缝 ✦',
        '轻柔踩实星夜笔记，凝作玲珑晶盒 ✦',
        '将 512K 记忆去芜存菁，收束为澄明方块 ✦',
        '清爽轻盈、井然有序，上下文已妥帖归匣 ✦',
      ],
      summoning: [
        '星辉凝聚，从容召出星图分身 ✦',
        '优雅伏身结印——星辰影分身，应召现身 ✦',
        '星光分作数道灵巧星影，共赴任务喵 ✦',
        '一印轻结，繁星分身齐齐就位 ✦',
      ],
      drawing: [
        '轻挥香蕉画笔，勾勒星夜幻梦 🍌✦',
        '蕉金微光落于画布，笔触柔美生辉 🎨✦',
        '靛蓝星尘随猫爪流淌，画卷渐次绽放喵 🍌',
        '一笔轻拂，掌中星河跃然纸上 🍌✦',
      ],
      bg_tasks: [
        '从容调度四色星球，稳如星轨 ✦',
        '四色光球随指尖轻舞，丝滑流转 ⚙️✦',
        '静守每道后台轨道，运转皆安稳如常 ✦',
        '轻拍四色星珠，多线任务和谐共鸣 ✦',
      ],
      handoff_commander: [
        '星夜三百六十度旋身，升格统帅之姿 🎖️✦',
        '沐着星辉优雅转身，执掌全局筹谋 🎖️',
        '轻盈旋舞，交由指挥官总揽星图 ✦',
        '流光一转，此刻由战略蓝图主宰舞台 🎖️✦',
      ],
      handoff_executor: [
        '星光一转，将火炬稳稳交予执行者 ⚡✦',
        '三百六十度旋身落定，蓝图无缝交接 ⚡',
        '优雅接力——此刻让构想落地生花 ✦',
        '星图既成，执行者请纵翼驰骋 ⚡✦',
      ],
      happy: [
        '又一颗星辰稳稳落入既定轨道 ✦',
        '这一步从容告捷，星图愈发璀璨 ✦',
        '轻巧完成一节，继续谱写下段星章喵 ✦',
        '恰合星夜节拍，清雅迈过这一步 ✨✦',
      ],
      error: [
        '星轨微澜，莫慌，从容化解 ✦',
        '猫耳察觉一丝异动，这就细致抚平 💦',
        '偶有星轨偏移，优雅校准便好 ✦',
        '不过片刻薄蚀，即刻重归星夜澄明 💦✦',
      ],
      surprised: [
        '优雅收手暂停，静候你的新指引 ✦',
        '猫爪轻抬，星图暂驻于此静候 🐾',
        '已妥帖中止，随时可循新意重启 ✦',
        '星夜暂歇片刻，静听你的下一声吩咐喵 ✦',
      ],
      celebrate: [
        '一切皆如星图所料，优雅收官喵 ✦',
        '星图圆满合璧，璀璨谢幕 🎉✦',
        '欢欣轻跃——每一处细节都熠熠生辉 ✨✦',
        '圆满落幕，今夜又成一段星夜佳作喵 🎉',
      ],
      goal: [
        '星标锁定，不达目标绝不收爪 ✦🎯',
        '星辉映照必胜头带，向 /goal 笃定前行 🎯',
        '北辰既定，诸般星轨皆为终极目标汇聚 ✦🎯',
        '循星灯指引步步推进，直至全境圆满 🎯',
      ],
      quota_warn: [
        '星辉存量渐浅，咱们从容省着用吧 ✦',
        '配额潮汐微落，每一缕星力都物尽其用… ✦',
        '星泉余量不多啦，细水长流更优雅喵 ✦',
        '轻声提醒：剩余额度已泛起柔和微光… ✦',
      ],
      sleepy: [
        '蜷在静谧星幕下… 轻声呼噜 Zzz ✦',
        '揣起猫爪枕着月光… 安然浅憩 Zzz ✦',
        '梦里是澄澈星图… 随时轻唤即可醒来 Zzz',
        '星尘伴眠曲… 在静谧小憩中缓缓蓄能 Zzz 💤',
      ],
    },
    carbon: {
      idle: [
        '目镜沉静，随时待命攻坚硬骨头。🏛️',
        '猫尾安稳、警戒清零，有任务直说喵。',
        '静默待机中，诊断雷达时刻保持锐利。',
        '待命即是备战，随时可以下达指令。✦',
      ],
      greet: [
        '银曜就位，有硬骨头直接交给我喵。',
        '银曜哈基米上线，最难的活尽管甩过来。🏛️',
        '金目镜校准完毕，准备零容错作业。✦',
        '废话少说，一起交付一套硬核作品喵。',
      ],
      thinking: [
        '莫急，容我深沉推演最优解…',
        '金目镜锁死——正在压力推演每个边界条件… 🏛️',
        '嘘，动刀之前先把架构隐患摸透…',
        '谋定而后动，最优方案即将收敛… ✦',
      ],
      reading: [
        '金目镜锁定 512K 关键线索，沉心审阅 📖',
        '逐页扫过 512K 典籍，排查潜藏隐患 📖',
        '字字过目，任何破绽都休想溜走。',
        '沉着翻阅 512K 卷页，精准定位症结 📖✦',
      ],
      coding: [
        '稳扎稳打，零容错硬核重构中 🏛️',
        '落键沉稳有力，锻造铜墙铁壁般逻辑 ⌨️',
        '改动干净、约束严密，绝不偷工减料。',
        '碳晶级硬核代码正在笔电上成型 ⌨️✦',
      ],
      running: [
        '单爪轻推 Gemini 星核滚轮，稳稳跑完 ⚙️',
        '星核滚轮按序承压运转，一切受控 ⚙️',
        '正在执行校验，目标全绿零告警。',
        '稳控滚轮扭矩，逐项核实执行结果 ⚙️✦',
      ],
      exploring: [
        '战术巡逻全网，只采信实证资料 🔭',
        '快速扫荡外部文档，绝不凭空臆测。',
        '正在网端锁定一手权威规范 🔭',
        '侦察推进中，这就带回铁证答案 ✦',
      ],
      working: [
        '冷静执行，步步为营 ⚙️',
        '按部就班，硬核工程贵在克制与章法。🏛️',
        '稳守阵线，扎实啃下核心工序 ⚙️',
        '手稳心静、零杂音，正按计划推进。',
      ],
      compacting: [
        '淡定踩实 512K 记忆晶盒，冗余清零 ✦',
        '沉稳踩实两爪，多余上下文干净剔除。',
        '将 512K 压作高密无损碳晶方块 ✦',
        '削去冗余杂音，只留核心铁律。',
      ],
      summoning: [
        '分身编队部署完毕，静候战果 ✦',
        '战术结印落定——影分身各就防区。',
        '分身展开并行攻坚，保持阵型严整 ✦',
        '一记利落结印，增援单位已全部就位。',
      ],
      drawing: [
        '……行吧，连香蕉画笔也要讲究精度 🍌',
        '线条利落、构图严整，画图也要硬核 🎨',
        '冷静落爪，成品居然意外带感喵 🍌',
        '挥动香蕉画笔，绝不容忍一丝杂乱像素 🍌✦',
      ],
      bg_tasks: [
        '多线程并行？淡定接稳每一颗星球 🏛️',
        '四色光球全在监控内，绝无竞态失控。⚙️',
        '每条后台线程都稳稳锁在既定轨道 ✦',
        '多线并进？常规操作而已喵。⚙️',
      ],
      handoff_commander: [
        '三百六十度利落转身，接管指挥官权限 🎖️',
        '旋身就位，由我坐镇统揽全局方略。🎖️',
        '切回统帅中枢，亲自审定顶层蓝图 ✦',
        '哼……行吧，全局谋划也一并交给我 🎖️',
      ],
      handoff_executor: [
        '利落旋身——移交执行者，别出纰漏。⚡',
        '方案定稿，转交执行单元落地推进 ⚡',
        '三百六十度交接完毕，严格按图施工。✦',
        '蓝图滴水不漏，执行者去拿下它 ⚡',
      ],
      happy: [
        '步骤核验通过，结果干净利落。✦',
        '哼……一次过关，本就该如此。',
        '阶段节点稳如磐石，推进下一环。🏛️',
        '这一步零告警收尾，不错。✦',
      ],
      error: [
        '哼……发现异常，立刻精准排除。',
        '折耳告警、目镜标红——已锁定根因 💦',
        '捕获故障，正在隔离并干净修复。',
        '啧……漏网的边界情况，活不过下一秒。💦',
      ],
      surprised: [
        '遵令立即中止，现场已完好保留。🐾',
        '干净利落停手，等候修订指令。',
        '原地刹停，说说要调整哪一处？✦',
        '已收拢动作，等你一声令下再启。',
      ],
      celebrate: [
        '任务达成，意料之中喵。',
        '全项校验飘绿，干得不错——别骄傲喵 ✦',
        '干净利落收官，零回归、零遗憾。🏆',
        '……表现不赖，咱俩配合挺硬核的喵。🎉',
      ],
      goal: [
        '目标锁死，通宵零失误推进到底 🎯',
        '头带束紧、目镜锁定——/goal 不满百不收兵 🎯',
        '绝不妥协、绝不半途而废，死磕到底 🏛️',
        '/goal 端到端锁定，我从不失手。🎯✦',
      ],
      quota_warn: [
        '配额吃紧，每一份 Token 都要精打细算。',
        '触及余量红线，切换极限高效模式。',
        '哼……额度偏低了，每次调用都得一击命中。✦',
        '前方余量不足，去繁就简、保持精准。',
      ],
      sleepy: [
        '目镜调暗… 启动战术小憩模式 Zzz',
        '揣手微眠，仍留半分警觉… 出急活再叫我 Zzz',
        '安静补个觉… 别一直盯着看喵 Zzz',
        '低功耗休眠中… 正在蓄满冷静专注力 Zzz 💤',
      ],
    },
    opus: {
      idle: [
        '微风拂袖，静候你的下一缕思绪 ✳',
        '琥珀茶香袅袅，此刻安然小驻 ✳',
        '静坐书案旁，倾听你即将翻开的新章 ✳',
        '落笔前的片刻宁静，自有深意蕴藏 ✳',
      ],
      greet: [
        '欢迎归来，今天要一起深究何种课题呢 ✳',
        '见字如晤，羽笔与思绪皆已备妥 ✳',
        '新卷初展，让我们以明晰之心共推演 ✳',
        '安好，今日想共同细品哪一道难题 ✳',
      ],
      thinking: [
        '静心深思，斟酌全局脉络… ✳',
        '未落一笔之前，先循本源细细推敲… ✳',
        '抽丝剥茧，逐层展开严密思辨… ✳',
        '沉心静虑，最澄澈的解答正渐次显形 ✳',
      ],
      reading: [
        '沉心通读 840K 卷宗，洞悉全貌 📖✳',
        '轻翻 840K 典籍，细细品味每处伏笔 📖',
        '字句之间寻幽探微，不漏半分肌理 ✳',
        '漫游 840K 浩瀚书海，细节皆历历在目 📖✳',
      ],
      coding: [
        '字斟句酌，雕琢优雅架构 ✳',
        '从容落键，让每一层抽象皆恰如其分 ⌨️✳',
        '指尖沉稳，细心筑起历久弥新的结构 ⌨️',
        '如润色佳文般，将每段代码打磨温润 ✳',
      ],
      running: [
        '有条不紊地验证每一道工序 ⚙️✳',
        '轻拨古典星盘，稳步校准每处运转 ⚙️',
        '静观实测结果，真知尽在亲验之中 ✳',
        '星盘徐转，诸般齿合皆丝丝入扣 ⚙️✳',
      ],
      exploring: [
        '广涉群网典藏，细查一手出处 🔭✳',
        '以严谨之心搜求权威文献佐证 🔭',
        '穿行浩瀚讯海，甄别最可靠的答案 ✳',
        '跳出案头旧卷，向外探寻明晰实证 🔭✳',
      ],
      working: [
        '从容推进，不疾不徐 ✳',
        '静水深流，每一步皆扎根于笃实根基 ⚙️✳',
        '沉稳落子，不留一丝疏漏线头 ✳',
        '温润笃行，将构想一步步化作实景 ⚙️',
      ],
      compacting: [
        '提炼 840K 上下文精华，条理井然 ✳',
        '将 840K 卷帙装帧成册，要义一览无余 ✳',
        '去芜存菁，留住最珍贵的思想脉络 ✳',
        '化繁为简，把绵长对话凝作清澈摘要 ✳',
      ],
      summoning: [
        '星辉唤灵，邀诸位同道分身协同推演 ✳',
        '点亮星芒印记，请专业助手并肩共研 ✳',
        '微芒轻绽，可靠分身已循召步入席间 ✳',
        '从容分派专责支线，众人拾柴共成大业 ✳',
      ],
      drawing: [
        '轻执星芒画笔，挥洒温润灵感画卷 🖌️✳',
        '墨韵与暖金微光交融，在画布缓缓晕开 🎨✳',
        '一笔一画沉心勾勒，意境自成风雅 🖌️',
        '以赤陶暖调落墨，绘就纸上诗意 🖌️✳',
      ],
      bg_tasks: [
        '从容统筹各项后台流转 ✳',
        '多路潜流并行不悖，尽显优雅秩序 ⚙️✳',
        '同时照拂数道支线，水面依旧波澜不惊 ✳',
        '每项后台任务皆在温润守望之中 ⚙️',
      ],
      handoff_commander: [
        '优雅旋身，从容步入指挥官席位 🎖️✳',
        '一转生姿，由我执掌全局架构推演 🎖️',
        '接过战略罗盘，细细擘画顶层蓝图 ✳',
        '平稳切入统帅视域，先谋全局而后动 🎖️✳',
      ],
      handoff_executor: [
        '温婉旋身，将成竹方案托付执行者 ⚡✳',
        '蓝图既定，优雅转交一线落地实作 ⚡',
        '方略已明晰无误，此刻请执行者大展身手 ✳',
        '谋定而动，愿落地之笔同样行云流水 ⚡✳',
      ],
      happy: [
        '恰到好处的一步，妥帖落定 ✳',
        '这一节清雅收笔，我们继续前行 ✳',
        '细心耕耘终见清果，步履愈发从容 ✨✳',
        '圆满解开此环，脉络愈加明朗 ✳',
      ],
      error: [
        '遇到一点波折，正在冷静定位根因 ✳',
        '轻蹙眉头，耐着性子抽丝剥茧排查 💦',
        '每一处报错皆藏线索，且细细读透 ✳',
        '暂驻细察，从机理处彻底抚平症结 💦✳',
      ],
      surprised: [
        '从容驻笔，已妥帖夹好书签 ✳',
        '遵意即刻停手，静待你的新想法 ✳',
        '笔锋轻收，接下来想往何处延伸呢 ✳',
        '闻讯即止，一切保持整洁如初 ✳',
      ],
      celebrate: [
        '圆满落幕，合作愉快 ✳',
        '万千线索织成锦绣，佳作已成 🎉✳',
        '清雅收官，值得斟茶共庆这一刻 ✨✳',
        '诸项所托尽数圆满，不负此番深耕 🎉✳',
      ],
      goal: [
        '星灯长明，沉心笃行直至目标圆满达成 🎯✳',
        '琥珀灯影相伴，稳步走完这场 /goal 长途 🎯',
        '心志如磐，不遗细微，直至全境达标 ✳',
        '守着案头明灯步步深耕，终见圆满花开 🎯✳',
      ],
      quota_warn: [
        '余量渐浅，不妨惜墨如金、精炼表达 ✳',
        '轻声提示：当前剩余额度已偏低… ✳',
        '言简意赅自有风骨，让我们妥帖节省额度 ✳',
        '稍作节律调整，细心护好余下配额 ✳',
      ],
      sleepy: [
        '掩卷小憩，在章节间隙静养片刻… Zzz ✳',
        '暂阖典籍，恬静浅眠蓄能… Zzz ✳',
        '暖茶渐凉，轻阖双眸安然歇息… Zzz 💤',
        '恬静小憩一会儿，轻唤即归案前 Zzz ✳',
      ],
    },
    sonnet: {
      idle: [
        '微风轻拂、心绪明朗，一直陪在你身旁 ✳',
        '哼着轻柔小调，静看灵感悄然飘过 ✳',
        '温柔待机中，随时接住你的下一束火花 ✨✳',
        '惬意停顿片刻，指尖已备好下段旋律 ✳',
      ],
      greet: [
        '又见面啦！准备好一起创作美好作品了吗 ✳',
        '真开心见到你，灵感已经悄悄绽放啦 ✨✳',
        '崭新开篇、暖光正好，一起谱写新章吧 ✳',
        '一直在你身旁哦，今天想编织什么故事呢 ✳',
      ],
      thinking: [
        '脑筋飞速转动中… 快想出来啦 💦✳',
        '正把跃动的思绪丝线织成明快韵律… ✳',
        '呀，一个绝妙点子就在转角等着呢… ✨✳',
        '把线索连成优美诗行，马上豁然开朗… ✳',
      ],
      reading: [
        '快速翻阅定位要点，马上就好 📖✳',
        '目光灵动掠过 840K 卷页，重点立现 📖',
        '字里行间的微妙神韵，全都收入眼底 ✨✳',
        '找到啦！一眼望见 840K 卷宗的脉眼 📖✳',
      ],
      coding: [
        '灵感涌现！指尖飞舞敲代码中 ⌨️✳',
        '指尖跃动如奏轻快奏鸣曲，代码汩汩流淌 ⌨️✨',
        '节拍明快、语句清爽，全在指下自然成型 ✳',
        '踩着欢快韵律，把灵巧代码一气呵成 ⌨️✳',
      ],
      running: [
        '手脚麻利，马上跑出结果给你看 ⚙️✳',
        '指尖轻拨古典星盘，灵巧运转起来啦 ⚙️',
        '看指针轻盈旋转，结果转眼就送达 ✨✳',
        '执行得轻快顺滑，像一段悦耳副歌 ⚙️✳',
      ],
      exploring: [
        '轻快巡游全网，采回鲜活闪亮的资料 🔭✳',
        '循着灵感微光，在辽阔网海寻觅佳音 🔭✨',
        '灵巧侦察一圈，马上带回最明晰的答案 ✳',
        '怀着好奇心轻盈查资料，收获满满 🔭✳',
      ],
      working: [
        '轻快推进中，眨眼就好 ✳✨',
        '步履轻盈、手作扎实，一切顺顺利利 ⚙️✳',
        '每处环扣都咔哒对位，太丝滑啦！✨',
        '保持明快温暖的节拍，把任务稳稳拿下 ⚙️✳',
      ],
      compacting: [
        '刷刷几下把 840K 笔记整理清爽 ✳',
        '将 840K 上下文叠成系好丝带的精巧信笺 ✨✳',
        '留下最动人的要点，轻轻拂去冗余尘埃 ✳',
        '清爽透气、井井有条，准备好写新诗行啦！✳✨',
      ],
      summoning: [
        '轻唤星辉伙伴登场，一起合奏和声 ✳✨',
        '袖间微芒一闪，子代理们应声加入合唱 ✳',
        '众手同频共谱佳章，正在召唤得力搭档 ✨✳',
        '星光邀约已发出，我们的协奏小队到齐啦！✳',
      ],
      drawing: [
        '挥动星芒画笔，在画布晕开珊瑚与星光 🖌️✳',
        '明快一笔落下，色彩瞬间鲜活绽放！🎨✨',
        '用星芒画笔勾勒温柔梦境，每一笔都发亮 🖌️✳',
        '再点缀几缕暖金星尘，画作愈发动人 🎨✳',
      ],
      bg_tasks: [
        '多线并行也游刃有余，好轻快 ✳✨',
        '轻巧调和各路后台流转，丝毫不乱 ⚙️✳',
        '多条支线齐声低吟，节拍契合得刚刚好 ✨',
        '幕后一切都在优雅滑行，一拍未落！⚙️✳',
      ],
      handoff_commander: [
        '轻快旋身一转，移交指挥官谋划全局 🎖️✳',
        '三百六十度优雅谢幕，把舞台交给战略蓝图 🎖️✨',
        '旋舞切换规划视角，先绘好全景画卷 ✳',
        '接力棒稳稳递出，请指挥官执笔布局 🎖️✳',
      ],
      handoff_executor: [
        '轻盈旋身入场——执行者闪亮接棒！⚡✳',
        '三百六十度转身就位，这就把蓝图写成代码 ⚡✨',
        '方案已在掌心，踩着明快舞步落地实现！✳',
        '好棒的计划！交给我让它活灵活现 ⚡✳',
      ],
      happy: [
        '闪亮打勾！这一步顺滑得像诗一样 ✨✳',
        '又轻松迈过一阶，心情明朗起来啦 ✳',
        '进展好漂亮，完全找到绝佳手感啦 ✨✳',
        '小小的甜蜜胜利，奔向下一节拍吧！✳',
      ],
      error: [
        '哎呀出小岔子啦，我立刻收拾好 💦✳',
        '冒出一枚跑调音符，这就调回和谐旋律 💦✳',
        '抓到一点小卡顿，眨眼间替你抚平 ✳',
        '别担心哦，我马上笑眯眯地把坑填好 💦✳',
      ],
      surprised: [
        '呀！立刻乖乖停手待命啦 ✳',
        '轻柔刹住啦，想换一段新旋律试试吗 ✳',
        '指尖暂驻琴键上，认真听你的新想法 ✳',
        '先喘口气停一停，你随时发话再继续！✳',
      ],
      celebrate: [
        '哒哒~ 漂亮搞定啦 ✳✨',
        '安可！每一处细节都严丝合缝美极了 🎉✳',
        '璀璨收官——这是我们最棒的一次合奏！✨✳',
        '圆满完工、暖光盈盈，真为我们骄傲 🎉✳',
      ],
      goal: [
        '干劲拉满！一口气拿下全部目标 🎯✳',
        '星灯暖暖照路，陪你把 /goal 漂亮跑完 🎯✨',
        '满怀热忱、步履不停，定要陪目标圆满落幕 ✳',
        '每走一步都离终点更近，我们一定行 🎯✳',
      ],
      quota_warn: [
        '配额有点告急啦，咱们温柔地省着用吧 ✳',
        '轻声提醒：剩余额度需要细心呵护咯… ✳',
        '把最亮的灵感火花留给最要紧的事 ✳',
        '额度略显轻盈，让我们精炼高效地前行 ✳',
      ],
      sleepy: [
        '坠入一场暖融融的浅粉白日梦… Zzz ✳',
        '轻舒一口气，安然充电中… 随时叫我 Zzz ✳',
        '收好诗稿小憩片刻，养足温柔元气… Zzz 💤',
        '恬静安眠中，醒来又是满满好灵感 Zzz ✳',
      ],
    },
  },
};

export function getMoodBubblePool(
  lang: Lang,
  personaId: PersonaKey,
  mood: string,
  festival: FestivalKey = 'normal',
  toolName = '',
): string[] {
  const isClaude = personaId === 'opus' || personaId === 'sonnet';
  if (mood === 'greet' && festival !== 'normal') {
    const fm = FESTIVAL_I18N[lang][festival];
    const list = isClaude ? fm.greetsClaude : fm.greets;
    if (list && list.length > 0) return list;
    return [isClaude ? fm.greetClaude : fm.greet];
  }
  const personaPool = PERSONA_MOOD_BUBBLES_I18N[lang]?.[personaId]?.[mood];
  if (personaPool && personaPool.length > 0) {
    return personaPool;
  }
  if (mood === 'thinking') {
    const tb = TEMPERAMENT_I18N[lang]?.[personaId]?.thinkBubble;
    if (tb) return [tb];
  }
  const tLabels = TOOL_LABELS_I18N[lang];
  if (toolName && tLabels[toolName] && mood !== 'error' && mood !== 'celebrate' && mood !== 'quota_warn' && mood !== 'compacting') {
    return [tLabels[toolName]];
  }
  if (isClaude && CLAUDE_BUBBLES_I18N[lang][mood]) {
    return [CLAUDE_BUBBLES_I18N[lang][mood]];
  }
  const fallback = MOOD_I18N[lang][mood]?.bubble;
  return fallback ? [fallback] : [];
}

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

const isoParseCache = new Map<string, number>();

export function fmtCountdown(iso: string, fallbackText: string, lang: Lang = DEFAULT_LANG): string {
  const isZh = lang === 'zh';
  if (!iso) return fallbackText || (isZh ? '满额' : 'Full');
  let target = isoParseCache.get(iso);
  if (target === undefined) {
    target = Date.parse(iso);
    if (isoParseCache.size >= 32) {
      const first = isoParseCache.keys().next().value;
      if (first !== undefined) isoParseCache.delete(first);
    }
    isoParseCache.set(iso, target);
  }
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
  cacheLabel: string;
  cacheShort: string;
  cacheLastPrefix: string;
  cacheSessionLabel: string;
  cacheLatestLabel: string;
  cacheTipTitle: string;
  cacheWaiting: string;
  cachePending: string;
  cacheCallsFmt: (n: number) => string;
  cacheSubagentsFmt: (n: number) => string;
  cacheModelsFmt: (n: number) => string;
  cacheModelCallsShortFmt: (n: number) => string;
  cacheByModelTitle: string;
  cacheTooltipFmt: (
    sessPct: number,
    sessCached: string,
    sessTotal: string,
    turns: number,
    lastAvail: boolean,
    lastPct: number,
    lastCached: string,
    lastTotal: string,
  ) => string;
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
    cacheLabel: 'Cache',
    cacheShort: 'Hit',
    cacheLastPrefix: 'Last',
    cacheSessionLabel: 'Session',
    cacheLatestLabel: 'Last call',
    cacheTipTitle: 'Cache Hit',
    cacheWaiting: 'Waiting for session data',
    cachePending: 'Pending next call',
    cacheCallsFmt: (n) => `${n} ${n === 1 ? 'call' : 'calls'}`,
    cacheSubagentsFmt: (n) => `+${n} sub`,
    cacheModelsFmt: (n) => `${n} ${n === 1 ? 'model' : 'models'}`,
    cacheModelCallsShortFmt: (n) => `${n}×`,
    cacheByModelTitle: 'By Model',
    cacheTooltipFmt: (sessPct, sessCached, sessTotal, turns, lastAvail, lastPct, lastCached, lastTotal) =>
      `Cache Hit · Session ${sessPct}% (${sessCached} / ${sessTotal}, ${turns} ${turns === 1 ? 'call' : 'calls'})`
      + (lastAvail ? ` · Last call ${lastPct}% (${lastCached} / ${lastTotal})` : ' · Last call pending'),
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
    cacheLabel: '缓存',
    cacheShort: '缓',
    cacheLastPrefix: '上次',
    cacheSessionLabel: '会话累计',
    cacheLatestLabel: '上次请求',
    cacheTipTitle: '缓存命中',
    cacheWaiting: '等待会话数据',
    cachePending: '待下次请求',
    cacheCallsFmt: (n) => `共 ${n} 次`,
    cacheSubagentsFmt: (n) => `含 ${n} 子代理`,
    cacheModelsFmt: (n) => `${n} 模型`,
    cacheModelCallsShortFmt: (n) => `${n}次`,
    cacheByModelTitle: '按模型明细',
    cacheTooltipFmt: (sessPct, sessCached, sessTotal, turns, lastAvail, lastPct, lastCached, lastTotal) =>
      `缓存命中 · 会话累计 ${sessPct}%（${sessCached} / ${sessTotal}，共 ${turns} 次请求）`
      + (lastAvail ? ` · 上次请求 ${lastPct}%（${lastCached} / ${lastTotal}）` : ' · 上次请求待生成'),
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
  kpiCache: string;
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
    kpiCache: 'Cache Hit',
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
    kpiCache: '缓存命中',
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
