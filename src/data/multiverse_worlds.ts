import type { StoryChapter, WorldId } from '../types/rpg';

export interface MultiverseWorldMeta {
  id: WorldId;
  nameZh: string;
  nameEn: string;
  sourceNovelZh: string;
  taglineZh: string;
  bannerImage: string;
  themeAccent: string;
  badgeCls: string;
  introEn: string;
  introZh: string;
}

export const MULTIVERSE_WORLDS: MultiverseWorldMeta[] = [
  {
    id: 'london',
    nameZh: '世界一 · 雾都伦敦（主世界）',
    nameEn: 'World I · Misty London',
    sourceNovelZh: '原创主线《伦敦迷雾 90 天》',
    taglineZh: '90 天冲刺 Band 7.5+ Offer：苏活咖啡馆、迷雾词塔、威斯敏斯特与维多利亚听证所',
    bannerImage: './art/map_london.jpg',
    themeAccent: 'border-amber-400/50',
    badgeCls: 'bg-amber-400 text-slate-950',
    introEn: 'The origin realm of the Chrono Rift Watch—conquer four London districts to lift the Babel Fog.',
    introZh: '时空怀表的起源主世界——净化伦敦四大城区，驱散巴别迷雾。',
  },
  {
    id: 'embervale',
    nameZh: '世界二 · 余烬魔界（奇幻穿越）',
    nameEn: 'World II · Embervale Kingdom',
    sourceNovelZh: '联动原创小说《魔界社畜 KPI 求生记》',
    taglineZh: '穿越进破产魔王城堡！携手沈言、精灵审计官莱拉、矮人老荆与喷火小铜龙噗噗，用 7.5+ 英语手撕维恩大法师冲刺上市 IPO！',
    bannerImage: './art/worlds/ember_ipo.jpg',
    themeAccent: 'border-orange-400/55',
    badgeCls: 'bg-orange-500 text-white',
    introEn: 'A warm amber fantasy realm where a burnt-out office manager must save a Demon Lord’s castle from bankruptcy using sharp academic English and spreadsheets!',
    introZh: '复古暖金色的异界魔法王国：帮加班穿越的沈言用 7.5+ 商务与学术英语，拯救爱喝花茶的魔王城堡、打赢珊瑚厅审计听证并敲响上市钟！',
  },
  {
    id: 'cloudpeak',
    nameZh: '世界三 · 云峰大学 404 寝室（校园穿越）',
    nameEn: 'World III · Cloudpeak Campus 404',
    sourceNovelZh: '联动原创小说《404 寝室的辉煌惨案》',
    taglineZh: '穿越回爆笑大学校园！携手林默、680 分冷面女神苏晚、工科狂人大鹏、龟将军与破坏王橘猫亚里士多德，破试卷失窃案、打赢毕业答辩！',
    bannerImage: './art/worlds/world_campus_404.jpg',
    themeAccent: 'border-sky-400/55',
    badgeCls: 'bg-sky-500 text-white',
    introEn: 'A chaotic autumn university campus filled with toaster-alarm inventions, midnight radio mysteries, a grumpy mascot tortoise, and a thesis-chewing orange cat!',
    introZh: '金秋银杏飘落的爆笑大学校园：一边应对大鹏的奇葩吐司机发明和暴躁龟将军，一边搭档苏晚破解深夜广播台失踪模考卷悬案，抢救被橘猫啃烂的论文！',
  },
];

/* ==================== 世界二：余烬魔界（3 大跨界章节） ==================== */
export const EMBERVALE_CHAPTERS: StoryChapter[] = [
  {
    id: 'ev_ch1_boardroom',
    worldId: 'embervale',
    chapterNum: 1,
    titleZh: '余烬第一幕 · 魔王破产早会与炭笔神迹',
    titleEn: 'Embervale Act I · The Charcoal Spreadsheet Miracle',
    locationZh: '余烬魔王城堡 · 议事大厅',
    locationEn: 'Malakor Castle Boardroom',
    subtitleZh: '刚拧动时空怀表就掉进魔王破产早会！帮沈言、老荆与小铜龙噗噗用 Band 7.5+ 经济同义词救下破产财报！',
    bandRange: 'Band 7.5',
    skillFocusZh: '商业经济 C1/C2 同义替换决斗',
    studyDomain: 'vocab',
    battleKind: 'spire_vocab',
    sceneImage: './art/worlds/ember_boardroom.jpg',
    leadCharacter: 'shenyan',
    minion: {
      enemyId: 'gremlin',
      nameZh: '哥布林错账小鬼',
      nameEn: 'Goblin Ledger Gremlin',
      hp: 65,
      domain: 'vocab',
      tauntEn: 'Oops! I wrote "money went down a lot" instead of "plummeted"—Lord Malakor is furious!',
      tauntZh: '糟糕！我把财报写成了 “money went down a lot”，魔王茶杯都要捏碎了！',
    },
    bossNameZh: '清算使者 · 破产封印',
    bossNameEn: 'Bankruptcy Herald',
    mapPin: { x: 24, y: 55 },
    rewardCoins: 110,
    rewardXp: 160,
    rewardRelicId: 'relic_puff_mug',
    introDialogue: [
      {
        speaker: 'narrator',
        en: 'Your golden London pocket watch spins wildly! In a flash of amber sparks, you crash-land beside a giant charcoal spreadsheet inside a candlelit Gothic Demon Castle.',
        zh: '你手中的伦敦时空怀表骤然加速旋转！一道琥珀流光闪过，你一头栽进了烛火摇曳的魔界哥特会议厅——面前立着一块巨大的炭笔 Excel 木板！',
      },
      {
        speaker: 'shenyan',
        en: 'Whoa, another traveller?! Grab this chalk! Lord Malakor is sipping herbal tea while his castle faces imminent insolvency—our Goblin clerks wrote clunky Band 5 words all over the quarterly report!',
        zh: '哇，又一个穿越者？！快接住炭笔！爱喝养生花茶的玛拉科尔魔王正盯着破产通知书发飙，手下哥布林居然把季度财报写满了土味 5 分词！',
        vocabHints: [
          { word: 'plummet', ipa: '/ˈplʌm.ɪt/', zh: '暴跌，骤降' },
          { word: 'bolster', ipa: '/ˈbəʊl.stər/', zh: '提振，加强（信心/经济）' },
        ],
      },
      {
        speaker: 'player',
        en: 'Relax! I brought Band 7.5+ academic lexicon straight from London. Let me review the financial upgrades, clear out those Ledger Gremlins, and stun the Demon Lord!',
        zh: '稳住前辈！我可是刚从伦敦带回全套 Band 7.5+ 学术词库的猎人！先翻魔导书热身，清掉错账小鬼，再帮你们搞定魔王早会！',
        choices: [
          {
            labelEn: '"Let’s turn this bankruptcy report into a Band 8.0 miracle!"',
            labelZh: '“把这份破产财报改成 8.0 分神迹，惊艳魔王！”',
            replySpeaker: 'shenyan',
            replyEn: 'Haha, Puff just burped a cheer-up flame for you! Study these words first, then smash the Bankruptcy Herald!',
            replyZh: '哈哈，小铜龙噗噗都激动得打了个火嗝！先速学本幕核心词，再去迎战清算使者！',
            bonusCoins: 15,
          },
        ],
      },
    ],
    outroDialogue: [
      {
        speaker: 'shenyan',
        en: 'Incredible! Lord Malakor nearly dropped his porcelain teacup—he just promoted both of us! Take Puff’s Ember Thermos as a thank-you.',
        zh: '神了！玛拉科尔魔王惊得差点把骨瓷茶杯摔了——当场给我们批了创业启动资金！这只「噗噗的龙火保温杯」送你留念！',
      },
      {
        speaker: 'lyra',
        en: 'Not so fast, Shen Yan. I am Auditor Lyra of the Elven Commission. Tomorrow morning at the Coral Chamber, you shall answer for every environmental discrepancy!',
        zh: '别高兴得太早，沈言。我是精灵王国审计官莱拉——明天一早在珊瑚议事厅，你们必须就每一处生态数据出入接受听证审查！',
      },
    ],
  },
  {
    id: 'ev_ch2_coral_audit',
    worldId: 'embervale',
    chapterNum: 2,
    titleZh: '余烬第二幕 · 珊瑚议事厅生态听证会',
    titleEn: 'Embervale Act II · The Coral Chamber Audit',
    locationZh: '余烬王国 · 珊瑚石议事厅',
    locationEn: 'Coral Ecological Chamber',
    subtitleZh: '精灵审计官莱拉举着发光金鹅毛笔突袭听证！识破维恩大法师的英/澳口音栽赃，配合噗噗当庭揭穿秘密排污管！',
    bandRange: 'Band 7.5–8.0',
    skillFocusZh: '英澳听证推理 + 拍案 OBJECTION!',
    studyDomain: 'listening',
    battleKind: 'hearing_case',
    sceneImage: './art/worlds/ember_coral.jpg',
    leadCharacter: 'lyra',
    minion: {
      enemyId: 'wraith',
      nameZh: '维恩谣言迷雾灵',
      nameEn: 'Vane’s Rumour Wraith',
      hp: 65,
      domain: 'listening',
      tauntEn: 'Archmage Vane paid me to distort every witness tape! You’ll never catch the real culprit!',
      tauntZh: '维恩大法师花重金雇我篡改证词口音！你休想听出真正的排污凶手！',
    },
    bossNameZh: '珊瑚厅生态审判（四连证词）',
    bossNameEn: 'Coral Ecological Hearing',
    mapPin: { x: 52, y: 45 },
    rewardCoins: 140,
    rewardXp: 195,
    rewardRelicId: 'relic_lyra_quill',
    introDialogue: [
      {
        speaker: 'lyra',
        en: 'Order in the Coral Chamber! Archmage Vane claims your zero-calorie mana tea factory is contaminating the river. If you fail to corroborate your innocence, I will fine every coin you own!',
        zh: '珊瑚议事厅肃静！维恩大法师举报你们的零卡魔力茶工坊污染河道。如果拿不出确凿证据佐证清白，我的金鹅毛笔立刻扣光你们的金币！',
        vocabHints: [
          { word: 'corroborate', ipa: '/kəˈrɒb.ə.reɪt/', zh: '用证据证实，佐证' },
          { word: 'discrepancy', ipa: '/dɪˈskrep.ən.si/', zh: '差异，出入，不符' },
        ],
      },
      {
        speaker: 'shenyan',
        en: 'Wait—Puff is sniffing something smoky behind that coral pillar! Listen closely to the British and Australian witness recordings and catch Vane’s contradictions!',
        zh: '等等——小铜龙噗噗正对着珊瑚石柱后面狂嗅黑烟！仔细听证人录音里的同义改写和改口破绽，当庭戳穿维恩！',
        choices: [
          {
            labelEn: '"Leave the witness tapes to me—Puff, get ready to rip that pipe open!"',
            labelZh: '“证词录音交给我——噗噗，准备一爪扒开维恩的排污管！”',
            replySpeaker: 'lyra',
            replyEn: 'Hmph. Show me Band 7.5+ precision, hunter, and I might actually respect your evidence.',
            replyZh: '哼，拿出 Band 7.5+ 级别的听证精度吧，猎人——如果证据确凿，我绝不冤枉好人！',
          },
        ],
      },
    ],
    outroDialogue: [
      {
        speaker: 'narrator',
        en: 'BOOM! Puff claws open the hidden brass pipe behind the pillar, blasting black soot straight onto Archmage Vane’s golden hat as the entire chamber erupts in laughter!',
        zh: '轰！噗噗一爪扒开石柱暗管，黑烟精准喷了维恩大法师满脸，整个珊瑚议事厅笑翻了天！',
      },
      {
        speaker: 'lyra',
        en: 'Impressive cross-examination. Vane’s monopoly permit is suspended, and you’ve earned my Golden Audit Quill. Next stop: the Grand Kingdom IPO Bell!',
        zh: '精彩的当庭质证。维恩的垄断执照暂停，这支「黄金审计鹅毛笔」归你了。下一站——决战王国上市敲钟日！',
      },
    ],
  },
  {
    id: 'ev_ch3_ipo_finale',
    worldId: 'embervale',
    chapterNum: 3,
    titleZh: '余烬终幕 · 魔界上市敲钟与霸王条款破盾',
    titleEn: 'Embervale Finale · The Grand IPO Bell',
    locationZh: '余烬王国广场 · 上市高台',
    locationEn: 'Embervale Grand IPO Plaza',
    subtitleZh: '敲钟前夜维恩布下 5 层垄断霸王条款长难句护盾！与沈言、莱拉并肩破盾，在金色夕阳中敲响魔界上市钟！',
    bandRange: 'Band 7.5–8.5',
    skillFocusZh: '霸王条款长难句 5 层护盾破防',
    studyDomain: 'grammar',
    battleKind: 'spire_grammar',
    sceneImage: './art/worlds/ember_ipo.jpg',
    leadCharacter: 'lyra',
    minion: {
      enemyId: 'gremlin',
      nameZh: '霸王条款墨鬼',
      nameEn: 'Monopoly Clause Imp',
      hp: 70,
      domain: 'grammar',
      tauntEn: 'Hidden clauses everywhere! Nobody ever reads inverted sentences before signing!',
      tauntZh: '合同里藏满倒装和从句陷阱！从来没人签字前看得懂长难句！',
    },
    bossNameZh: '维恩大法师 · 垄断法阵',
    bossNameEn: 'Archmage Vane’s Monopoly Seal',
    mapPin: { x: 76, y: 38 },
    rewardCoins: 175,
    rewardXp: 250,
    rewardRelicId: 'relic_ipo_bell',
    introDialogue: [
      {
        speaker: 'lyra',
        en: 'Archmage Vane cast five violet monopoly barriers around the bronze IPO bell! Not only did he weave inverted clauses into the charter, but he also hid participle traps on every line!',
        zh: '维恩大法师在上市古铜钟周围布下了五层紫色霸王条款法阵！他不仅在招股书里塞满否定倒装，还埋了层层分词与 Whereby 陷阱！',
      },
      {
        speaker: 'shenyan',
        en: 'We’ve come all the way from an overtime desk to the Kingdom Plaza! Break through these five syntax shields with us and let’s ring that IPO bell together!',
        zh: '从凌晨两点加班工位一路逆袭到王国上市广场，就差这最后一步！帮我们把五层霸王语法护盾全拆碎，一起敲钟！',
        choices: [
          {
            labelEn: '"Let’s shatter Vane’s clauses and ring the golden IPO bell!"',
            labelZh: '“拆碎维恩的霸王条款，敲响余烬上市钟！”',
            replySpeaker: 'lyra',
            replyEn: 'With my quill and your syntax mastery, Vane doesn’t stand a chance. Charge!',
            replyZh: '有我的审计笔和你的长难句破盾术，维恩毫无胜算。出击！',
          },
        ],
      },
    ],
    outroDialogue: [
      {
        speaker: 'narrator',
        en: 'CLANG—! Golden confetti rains across Embervale Plaza as Shen Yan, Lyra, and you ring the bronze IPO bell, while Bramble waves his goggles and Lord Malakor raises his teacup high!',
        zh: '铛——！夕阳熔金，礼花金屑漫天飞舞！沈言、莱拉与你共同敲响古铜上市钟，老荆挥舞护目镜欢呼，魔王高举茶杯致意，小铜龙噗噗盘旋钟顶！',
      },
      {
        speaker: 'shenyan',
        en: 'From overtime survivor to legend! Your pocket watch is humming again—looks like another chaotic campus universe is calling for help!',
        zh: '从加班社畜到异界大掌柜，圆满收官！你怀里的时空怀表又亮了——听起来有个鸡飞狗跳的大学寝室正在疯狂求救！',
      },
    ],
  },
];

/* ==================== 世界三：云峰大学 404 寝室（3 大跨界章节） ==================== */
export const CLOUDPEAK_CHAPTERS: StoryChapter[] = [
  {
    id: 'cp_ch1_coffee_404',
    worldId: 'cloudpeak',
    chapterNum: 1,
    titleZh: '云峰第一幕 · 404 寝室咖啡垄断案',
    titleEn: 'Dorm 404 Act I · The Campus Coffee Monopoly',
    locationZh: '云峰大学 · 404 寝室楼下',
    locationEn: 'Cloudpeak Dorm 404',
    subtitleZh: '穿越进云峰大学 404 寝室！帮林默、大鹏和小鱼用 Band 7.5+ 地道搭配舌战 680 分学霸苏晚与暴躁龟将军！',
    bandRange: 'Band 7.0–7.5',
    skillFocusZh: '校园创业学术搭配 Collocation 连招',
    studyDomain: 'colloc',
    battleKind: 'cafe_colloc',
    sceneImage: './art/worlds/world_campus_404.jpg',
    leadCharacter: 'linmo',
    minion: {
      enemyId: 'gremlin',
      nameZh: '大鹏失控吐司机词灵',
      nameEn: 'Runaway Toaster-Alarm Imp',
      hp: 60,
      domain: 'colloc',
      tauntEn: 'BEEP! Toast burnt! Switching Dorm 404 business pitch into broken Chinglish!',
      tauntZh: '嘀嘀！大鹏的吐司机背词闹钟冒烟了！正在把 404 创业计划书乱改成中式英语！',
    },
    bossNameZh: '马主任与龟将军查寝大军',
    bossNameEn: 'Dean Ma & General Shell Inspection',
    mapPin: { x: 25, y: 65 },
    rewardCoins: 105,
    rewardXp: 150,
    rewardRelicId: 'relic_general_shell',
    introDialogue: [
      {
        speaker: 'linmo',
        en: 'Wait—did a London trench-coat hunter just pop out of our dorm closet?! Perfect timing! Big Peng’s toaster-alarm caught fire, and Student Council VP Su Wan is downstairs with Dean Ma and his grumpy tortoise General Shell!',
        zh: '等等——咱们 404 衣柜里怎么蹦出个穿伦敦风衣的少年猎人？！来得太巧了！大鹏的吐司机闹钟刚冒黑烟，学生会副主席苏晚正带着马主任和暴躁乌龟「龟将军」堵在楼下查寝！',
      },
      {
        speaker: 'suwan',
        en: 'Lin Mo, your “Dorm 404 Coffee Startup” flyer is riddled with awkward Band 5 expressions. Unless you can strike a delicate balance and present proper Band 7.5 collocations, Dean Ma is confiscating your espresso pot!',
        zh: '林默，你们 404 的创业传单全是生硬的 5 分中式搭配。要是拿不出像样的 7.5+ 地道商业搭配，马主任立刻没收你们的咖啡壶！',
        vocabHints: [
          { word: 'strike a delicate balance', ipa: '', zh: '取得微妙平衡' },
          { word: 'lucrative', ipa: '/ˈluː.krə.tɪv/', zh: '利润丰厚的' },
        ],
      },
      {
        speaker: 'player',
        en: 'Don’t sweat it, Dorm 404! Let me brush up on these collocation combos, tame that smoking toaster imp, and win over Su Wan and General Shell!',
        zh: '404 的兄弟们别慌！看我先速学本幕地道搭配，按住大鹏那台暴走吐司机词灵，再凭硬核 7.5+ 搭配折服苏晚和龟将军！',
        choices: [
          {
            labelEn: '"Let’s save Dorm 404’s coffee empire with Band 7.5 collocations!"',
            labelZh: '“用 Band 7.5 学术搭配保住 404 咖啡帝国！”',
            replySpeaker: 'linmo',
            replyEn: 'Legendary! Zhou Xiaoyu is already putting your name on our Series-A PPT slide!',
            replyZh: '太仗义了！周小鱼已经把你写进咱们 A 轮融资 PPT 联合创始人名单了！',
            bonusCoins: 15,
          },
        ],
      },
    ],
    outroDialogue: [
      {
        speaker: 'suwan',
        en: 'Well... I admit those academic collocations were remarkably polished. Even General Shell stopped glaring and munched a lettuce leaf. You pass—for now.',
        zh: '行吧……我承认这套 7.5+ 地道搭配确实无懈可击，连龟将军都消气低头啃生菜了。这次查寝算你们过关！',
      },
      {
        speaker: 'linmo',
        en: 'Yes!! Hold on—our Campus Radio hotline just blew up! Someone stole Dean Ma’s sealed mock exam papers and left only a crispy pastry crust behind!',
        zh: '耶！！等等——校园广播台热线炸了！马主任办公室里密封的模拟卷离奇失踪，现场只留下一块酥脆派皮！',
      },
    ],
  },
  {
    id: 'cp_ch2_radio_mystery',
    worldId: 'cloudpeak',
    chapterNum: 2,
    titleZh: '云峰第二幕 · 深夜广播台失踪试卷悬案',
    titleEn: 'Dorm 404 Act II · The Vanishing Mock Papers',
    locationZh: '云峰大学 · 广播塔与广场钟摆',
    locationEn: 'Campus Radio & Pendulum Plaza',
    subtitleZh: '化身校园大侦探！搭档苏晚与林默核查备份英/澳音轨，在广场大钟摆下拍案「异议！」揭穿凯文糕点箱乌龙！',
    bandRange: 'Band 7.5–8.0',
    skillFocusZh: '校园侦探英澳听辨 Part 1–4',
    studyDomain: 'listening',
    battleKind: 'hearing_case',
    sceneImage: './art/worlds/world_campus_404.jpg',
    leadCharacter: 'suwan',
    minion: {
      enemyId: 'wraith',
      nameZh: '广播干扰杂音灵',
      nameEn: 'Static Broadcast Wraith',
      hp: 65,
      domain: 'listening',
      tauntEn: 'Static noise everywhere! Good luck telling pastry coupons from exam boxes in an Aussie accent!',
      tauntZh: '滋滋杂音全开！看你在澳音和英音里分不分辨得出糕点券和试卷箱！',
    },
    bossNameZh: '广场钟摆直播大破案',
    bossNameEn: 'Pendulum Plaza Live Verdict',
    mapPin: { x: 54, y: 40 },
    rewardCoins: 145,
    rewardXp: 200,
    rewardRelicId: 'relic_404_mic',
    introDialogue: [
      {
        speaker: 'suwan',
        en: 'Big Peng recovered four backup audio tapes from the biochemistry lab and campus broadcast booth. Kevin from the Elite English Club is trying to pin the missing mock papers on Dorm 404!',
        zh: '大鹏从生化实验室和广播台抢救出了四盘备份音轨！精英社的顾凯文正企图把失踪模拟卷的黑锅扣到 404 寝室头上！',
      },
      {
        speaker: 'linmo',
        en: 'All eyes are on the Pendulum Plaza live broadcast! Listen past every mid-sentence twist and shout OBJECTION to clear our name!',
        zh: '全校都在看广场大钟摆直播破案！听穿每段录音里“先 A 后改 B”的陷阱，果断拍案「异议！」替 404 洗清冤屈！',
        choices: [
          {
            labelEn: '"Play the backup tapes—the real culprit is going down live!"',
            labelZh: '“播放广播备份音轨——全校直播揪出乌龙真凶！”',
            replySpeaker: 'suwan',
            replyEn: 'Stay sharp. Watch for paraphrased times, rooms, and hesitant denials. Rolling tape!',
            replyZh: '保持冷静，盯紧时间改动、地点替换和委婉否定。磁带开始转动！',
          },
        ],
      },
    ],
    outroDialogue: [
      {
        speaker: 'suwan',
        en: 'Bullseye! Kevin’s assistant accidentally swapped the bakery pastry box with the sealed mock papers! Dean Ma just dropped every charge and awarded us the Midnight Radio Mic.',
        zh: '精准命中！原来是顾凯文手下把糕点优惠券箱子和密封模拟卷搬混了！马主任当场撤回指控，还颁给了咱们「404 午夜广播金话筒」！',
      },
      {
        speaker: 'linmo',
        en: 'Uh oh... Professor Chen’s orange cat Aristotle just bolted into the carpentry workshop with half of my thesis outline in his mouth!!',
        zh: '大事不好……陈教授那只傲娇橘猫「亚里士多德」叼着我半份毕业论文提纲冲进木工坊啦！！',
      },
    ],
  },
  {
    id: 'cp_ch3_thesis_cat',
    worldId: 'cloudpeak',
    chapterNum: 3,
    titleZh: '云峰终幕 · 橘猫亚里士多德与论文大答辩',
    titleEn: 'Dorm 404 Finale · Aristotle’s Thesis Defense',
    locationZh: '云峰大学 · 艺术画廊答辩厅',
    locationEn: 'Cloudpeak Art Gallery Defense',
    subtitleZh: '救回被橘猫啃烂的论文提纲！在画廊公开答辩用 5 招 Band 8.0 倒装/分词/从句击碎评委护盾，迎橘猫天才一爪！',
    bandRange: 'Band 7.5–8.5',
    skillFocusZh: '论文答辩 8.0 长难句破盾终战',
    studyDomain: 'grammar',
    battleKind: 'spire_grammar',
    sceneImage: './art/worlds/world_campus_404.jpg',
    leadCharacter: 'linmo',
    minion: {
      enemyId: 'gremlin',
      nameZh: '被啃碎的论文残页灵',
      nameEn: 'Chewed-Outline Gremlin',
      hp: 70,
      domain: 'grammar',
      tauntEn: 'Meow-hehe! Half your thesis clauses are missing verbs—good luck facing Professor Chen!',
      tauntZh: '喵嘻嘻！你的论文提纲被啃掉一半谓语动词——祝你好运面对陈教授！',
    },
    bossNameZh: '论文答辩终极评委团法阵',
    bossNameEn: 'Grand Thesis Defense Panel',
    mapPin: { x: 78, y: 52 },
    rewardCoins: 180,
    rewardXp: 260,
    rewardRelicId: 'relic_aristotle_paw',
    introDialogue: [
      {
        speaker: 'linmo',
        en: 'Aristotle chewed half my thesis outline and knocked milk tea onto our survey tablet—yet Professor Chen’s public defense in the Art Gallery starts in five minutes!',
        zh: '橘猫亚里士多德啃烂了我半份提纲，还把珍珠奶茶泼在了调研平板上——偏偏陈教授的画廊公开答辩五分钟后就要开场！',
      },
      {
        speaker: 'suwan',
        en: 'Calm down! We rebuilt the empirical data from Big Peng’s offline server. Now we just need rock-solid Band 8.0 inversions, participles, and relative clauses to break through the panel’s five tough questioning rounds!',
        zh: '冷静！大鹏刚从断网土法服务器里救回了实证数据。现在只要拿出无懈可击的 Band 8.0 倒装、分词和定语从句，就能击碎评委团的五轮连环质询护盾！',
        choices: [
          {
            labelEn: '"Let’s ace this defense—and leave the final click to Aristotle!"',
            labelZh: '“拿下这场传奇答辩——压轴一爪交给橘猫亚里士多德！”',
            replySpeaker: 'linmo',
            replyEn: 'For Dorm 404, for Band 7.5+, and for 618+ glory—let’s crush it!',
            replyZh: '为了 404 寝室，为了 Band 7.5+ 与 618 分传奇——冲啊！',
          },
        ],
      },
    ],
    outroDialogue: [
      {
        speaker: 'narrator',
        en: 'Aristotle strolls gracefully onto the lectern and lands one genius paw squarely on the projector key—flashing the finale chart to thunderous applause across the Art Gallery!',
        zh: '亚里士多德迈着优雅猫步走上讲台，天才一爪精准点开压轴图表——整个艺术画廊爆发出雷鸣般的掌声，全票通过！',
      },
      {
        speaker: 'suwan',
        en: 'Under the campus lanterns, even Dean Ma is clapping. Whenever London feels overwhelming, remember Dorm 404 always has a desk—and a terrible toaster—waiting for you!',
        zh: '校园灯笼下，连马主任都在鼓掌。以后在伦敦冲刺 7.5+ 累了，随时拧动时空怀表回 404 寝室喘口气——大鹏的吐司机永远为你留着位置！',
      },
    ],
  },
];

export const ALL_MULTIVERSE_CHAPTERS: Record<WorldId, StoryChapter[]> = {
  london: [], // populated via STORY_CHAPTERS in UI
  embervale: EMBERVALE_CHAPTERS,
  cloudpeak: CLOUDPEAK_CHAPTERS,
};
