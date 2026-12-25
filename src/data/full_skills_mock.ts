export interface SpeakingPrompt {
  id: string;
  part: 1 | 2 | 3;
  topicZh: string;
  examinerAccent: 'uk' | 'au';
  examinerName: string;
  questionEn: string;
  questionZh: string;
  band55Sample: string;
  band75Model: string;
  targetPhrases: { phrase: string; zh: string }[];
  tipZh: string;
}

export interface WritingTask {
  id: string;
  taskType: 'Task 1' | 'Task 2';
  topicZh: string;
  promptEn: string;
  weakDraftEn: string;
  highlightWeak: string;
  questionZh: string;
  answer: string;
  distractors: string[];
  band75RewriteEn: string;
  examinerNoteZh: string;
}

export interface ReadingPassage {
  id: string;
  titleEn: string;
  titleZh: string;
  band: number;
  paragraphs: string[];
  questions: {
    id: string;
    statementEn: string;
    answer: 'TRUE' | 'FALSE' | 'NOT GIVEN';
    evidenceQuote: string;
    paraphraseNoteZh: string;
  }[];
}

export interface FullMockExamSet {
  id: string;
  titleZh: string;
  titleEn: string;
  difficulty: string;
  descZh: string;
  listeningClipIds: string[];
  readingPassageId: string;
  writingTaskIds: string[];
  speakingPromptId: string;
}

export const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  {
    id: 'sp_p1_city',
    part: 1,
    topicZh: '居住城市与交通',
    examinerAccent: 'uk',
    examinerName: '考官 · Arthur',
    questionEn: 'What is one thing you would like to improve about public transport in your city?',
    questionZh: '你最希望改善所在城市公共交通的哪一点？',
    band55Sample: 'I think traffic jams are very bad during rush hour, so the government should build more buses to make it better.',
    band75Model:
      'Well, peak-hour congestion can be quite overwhelming, so I’d love to see the city expand underground rail lines to alleviate traffic pressure and offer commuters a more reliable alternative.',
    targetPhrases: [
      { phrase: 'alleviate', zh: '缓解（拥堵/压力）' },
      { phrase: 'peak-hour congestion', zh: '高峰期拥堵' },
      { phrase: 'reliable alternative', zh: '可靠的替代方案' },
    ],
    tipZh: 'Part 1 冲 7.5+ 秘诀：先用自然口语过渡词（Well / Honestly），再顺手带出 1–2 个精准搭配（alleviate congestion），避免死背书面模板。',
  },
  {
    id: 'sp_p2_tech',
    part: 2,
    topicZh: '改变日常的科技工具',
    examinerAccent: 'au',
    examinerName: '前考官 · Claire',
    questionEn: 'Describe a piece of technology that has become ubiquitous in your daily routine and explain how it affects your productivity.',
    questionZh: '描述一项在你日常生活中无处不在的科技产品，并说明它如何影响你的效率。',
    band55Sample: 'My smartphone is everywhere now. It is very useful for study, but sometimes it makes me waste too much time on videos.',
    band75Model:
      'Honestly, my tablet has become virtually ubiquitous in how I study. While it fosters deep focus when I annotate papers, I have to strike a delicate balance because endless notifications can easily undermine my concentration.',
    targetPhrases: [
      { phrase: 'virtually ubiquitous', zh: '几乎无处不在' },
      { phrase: 'strike a delicate balance', zh: '取得微妙平衡' },
      { phrase: 'undermine my concentration', zh: '削弱我的专注力' },
    ],
    tipZh: 'Part 2 拿高分的关键是“正反辩证（While..., I have to...）”+ 具体细节，用 undermine 替代 destroy/break 瞬间显地道。',
  },
  {
    id: 'sp_p3_ai',
    part: 3,
    topicZh: '自动化与未来就业',
    examinerAccent: 'uk',
    examinerName: '考官 · Syntax Examiner',
    questionEn: 'Do you believe artificial intelligence will render most traditional human jobs obsolete in the coming decades?',
    questionZh: '你认为人工智能会在未来几十年淘汰大多数传统人类工作吗？',
    band55Sample: 'Maybe yes, many simple jobs will disappear, so people have to learn new things to find work.',
    band75Model:
      'Not necessarily across the board. Automation will certainly render routine clerical work obsolete, albeit gradually. However, roles demanding empathy and pragmatic judgment are far more resilient, provided universities adapt their curricula.',
    targetPhrases: [
      { phrase: 'render ... obsolete', zh: '使……被淘汰' },
      { phrase: 'albeit gradually', zh: '尽管是渐进的' },
      { phrase: 'resilient', zh: '有韧性的/抗冲击的' },
    ],
    tipZh: 'Part 3 必杀技：绝不一边倒回答 Yes/No！先用 Not necessarily across the board 展现思辨，再用 albeit / provided 展示复杂句掌控力。',
  },
  {
    id: 'sp_p3_env',
    part: 3,
    topicZh: '气候政策与公众责任',
    examinerAccent: 'au',
    examinerName: '前考官 · Claire',
    questionEn: 'Should governments rely more on strict penalties or financial incentives to curb carbon emissions?',
    questionZh: '政府应更多依靠严厉惩罚还是经济激励来控制碳排放？',
    band55Sample: 'I think both are important because strict rules stop pollution and giving money encourages green energy.',
    band75Model:
      'A pragmatic combination works best. Stringent regulations act as a vital deterrent against heavy polluters, whereas targeted subsidies provide fresh impetus for households to adopt green alternatives.',
    targetPhrases: [
      { phrase: 'stringent regulations', zh: '严格法规' },
      { phrase: 'act as a deterrent', zh: '起到威慑作用' },
      { phrase: 'fresh impetus', zh: '新的推动力' },
    ],
    tipZh: '对比类 Part 3 黄金骨架：A pragmatic combination works best + X acts as..., whereas Y provides...，逻辑极其清晰！',
  },
];

export const WRITING_TASKS: WritingTask[] = [
  {
    id: 'wr_t2_01',
    taskType: 'Task 2',
    topicZh: '科技与教育 · 词汇精准升级',
    promptEn: 'Some argue that excessive reliance on standardised testing harms students’ creativity.',
    weakDraftEn: 'Using too many standard exams can [kill creative thinking] and make students only remember answers.',
    highlightWeak: 'kill creative thinking',
    questionZh: '将中括号里的 Band 5.5 表达升级为最具学术力度的 Band 7.5+ 搭配：',
    answer: 'stifle independent creativity',
    distractors: [
      'delete creative minds',
      'break down imagination fast',
      'stop clever thinking completely',
    ],
    band75RewriteEn:
      'Over-reliance on standardised testing can stifle independent creativity, reducing learning to superficial rote memorisation.',
    examinerNoteZh: '考官评分标准（LR 7.5+）明确偏好 stifle creativity（扼杀创造力）和 superficial rote memorisation（肤浅的死记硬背），拒绝口语化的 kill / stop。',
  },
  {
    id: 'wr_t1_01',
    taskType: 'Task 1',
    topicZh: '图表动态趋势 · 暴跌与激增',
    promptEn: 'Summarise the sharp contrast between print newspaper sales (down 55%) and digital subscriptions (up 180%) from 2010 to 2020.',
    weakDraftEn: '[Print sales went down very sharply], while online news buyers went up a lot.',
    highlightWeak: 'Print sales went down very sharply',
    questionZh: '选择最地道、紧凑的 Task 1 Band 8.0 对比开头句：',
    answer: 'Whereas print circulation plummeted by over half, digital subscriptions surged nearly threefold.',
    distractors: [
      'Despite print circulation plummeted by half, digital subscriptions were rising very high.',
      'Print circulation dropped down deeply and online subscriptions got much bigger.',
      'Although print circulation plummeted, but digital subscriptions surged nearly threefold.',
    ],
    band75RewriteEn:
      'Whereas print circulation plummeted by over half between 2010 and 2020, digital subscriptions surged nearly threefold.',
    examinerNoteZh: '注意两个常见 6.0 扣分坑：Despite 后不能接完整句子；Although 与 but 绝不能连用！Whereas + plummeted + surged 是 Task 1 满分对比组合。',
  },
  {
    id: 'wr_t2_02',
    taskType: 'Task 2',
    topicZh: '城市规划 · 让步平衡论证',
    promptEn: 'Cities face tension between preserving historic landmarks and building affordable housing.',
    weakDraftEn: 'City leaders need to [find a good middle way] between old buildings and new cheap homes.',
    highlightWeak: 'find a good middle way',
    questionZh: '选出考官最认可的 Band 7.5+ 学术平衡表达：',
    answer: 'strike a delicate balance between heritage preservation and housing affordability',
    distractors: [
      'make a fair middle line between old houses and cheap flats',
      'hit an equal center of heritage and building homes',
      'reach a soft average between historic beauty and housing',
    ],
    band75RewriteEn:
      'Municipal planners must strike a delicate balance between heritage preservation and housing affordability.',
    examinerNoteZh: 'strike a delicate balance between A and B 是雅思议论文双边讨论题（Discuss both views）最稳妥的 7.5+ 招牌搭配！',
  },
  {
    id: 'wr_t2_03',
    taskType: 'Task 2',
    topicZh: '环保政策 · 虚拟倒装高分句',
    promptEn: 'What policy would most effectively reduce private car dependency in major cities?',
    weakDraftEn: '[If governments give more money to trains], fewer commuters would drive to work.',
    highlightWeak: 'If governments give more money to trains',
    questionZh: '将普通条件句升级为 Band 8.0 虚拟倒装高分句（GRA 8.0）：',
    answer: 'Were governments to allocate substantial funding to public rail',
    distractors: [
      'Should governments allocated substantial funding to public rail',
      'Had governments to allocate substantial funding to public rail',
      'Were governments allocating substantial funding to public rail yesterday',
    ],
    band75RewriteEn:
      'Were governments to allocate substantial funding to public rail, commuter car dependency would decline markedly.',
    examinerNoteZh: 'Were + 主语 + to do（省略 if 的将来虚拟倒装）搭配主句 would decline markedly，在写作 GRA 语法多样性维度极易拉开分数差距。',
  },
];

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 'rd_urban_cooling',
    titleEn: 'Rethinking Urban Heat: Can Timber & Green Roofs Cool Megacities?',
    titleZh: '重塑城市降温：绿植屋顶与海绵规划真能给超大城市降温吗？',
    band: 7.5,
    paragraphs: [
      'Over the past two decades, dense metropolitan centres have experienced markedly higher night-time temperatures than surrounding rural counties—a phenomenon largely attributed to heat-retaining asphalt and glass towers. While tree-planting campaigns are widely celebrated, urban climatologists caution that isolated street trees yield only a negligible cooling effect during extreme heatwaves.',
      'By contrast, continuous green-roof corridors paired with permeable pavements have shown far more promising outcomes. A five-year survey across twelve European municipalities found that retrofitting just thirty percent of flat commercial roofs lowered summer indoor cooling demand by up to eighteen percent, albeit requiring substantial upfront maintenance budgets.',
      'Critics nonetheless highlight a glaring discrepancy in early pilot data: several warm-climate cities logged sensor readings at different rooftop heights, rendering cross-city comparisons tentative at best. Consequently, researchers insist that stringent measurement protocols be standardised before national subsidies are allocated.',
    ],
    questions: [
      {
        id: 'rd_q1',
        statementEn: 'Planting individual trees along city streets dramatically lowers temperatures during severe heatwaves.',
        answer: 'FALSE',
        evidenceQuote: 'urban climatologists caution that isolated street trees yield only a negligible cooling effect during extreme heatwaves.',
        paraphraseNoteZh: '题干 dramatically lowers（大幅降温）与原文 negligible cooling effect（微乎其微的降温效果）直接矛盾 → 选 FALSE！',
      },
      {
        id: 'rd_q2',
        statementEn: 'Installing green roofs on commercial buildings can cut electricity needs for cooling, though initial upkeep is costly.',
        answer: 'TRUE',
        evidenceQuote: 'lowered summer indoor cooling demand by up to eighteen percent, albeit requiring substantial upfront maintenance budgets.',
        paraphraseNoteZh: '同义替换：cut electricity needs = lowered cooling demand；though initial upkeep is costly = albeit requiring substantial upfront maintenance budgets → 选 TRUE！',
      },
      {
        id: 'rd_q3',
        statementEn: 'Most European residents are willing to pay higher local taxes to fund green-roof retrofits.',
        answer: 'NOT GIVEN',
        evidenceQuote: '（原文仅提到需要统一标准后再划拨国家补贴，完全未提及“居民是否愿意缴纳更高地方税”）',
        paraphraseNoteZh: '典型 NOT GIVEN 陷阱：文中提到 national subsidies 和 maintenance budgets，但从未讨论居民纳税意愿！',
      },
    ],
  },
  {
    id: 'rd_ancient_mortar',
    titleEn: 'Why Roman Concrete Outlasts Modern Steel-Reinforced Piers',
    titleZh: '为何古罗马混凝土比现代钢筋码头更耐海水侵蚀？',
    band: 8.0,
    paragraphs: [
      'Engineers have long puzzled over why ancient Roman marine harbours remain structurally resilient after two millennia of pounding waves, whereas contemporary Portland cement piers frequently deteriorate within decades. Initial theories assumed the Romans simply enjoyed milder Mediterranean storms—a hypothesis conclusively refuted by geological records of historic tsunamis.',
      'Recent X-ray imaging of cores drilled from Italian breakwaters revealed a self-healing mechanism whereby seawater percolating through microscopic cracks reacts with volcanic ash and quicklime, crystallising new interlocking minerals that bolster the concrete over time rather than eroding it.',
      'Notwithstanding its extraordinary durability, volcanic-ash concrete cures considerably more slowly than modern mixes and achieves lower initial compressive strength. Builders therefore view it not as a wholesale replacement for skyscrapers, but as a viable long-term alternative for coastal flood barriers.',
    ],
    questions: [
      {
        id: 'rd_m1',
        statementEn: 'Geological evidence proved that Roman harbours survived mainly because ancient Mediterranean storms were weaker.',
        answer: 'FALSE',
        evidenceQuote: 'a hypothesis conclusively refuted by geological records of historic tsunamis.',
        paraphraseNoteZh: '原文 conclusively refuted（确凿驳倒）与题干 proved（证实）完全相反 → 选 FALSE！',
      },
      {
        id: 'rd_m2',
        statementEn: 'Seawater entering tiny fractures in Roman harbour concrete actually helps strengthen the structure over time.',
        answer: 'TRUE',
        evidenceQuote: 'seawater percolating through microscopic cracks reacts with volcanic ash... crystallising new interlocking minerals that bolster the concrete over time.',
        paraphraseNoteZh: '高分同义替换：tiny fractures = microscopic cracks；strengthen = bolster → 选 TRUE！',
      },
      {
        id: 'rd_m3',
        statementEn: 'Volcanic-ash concrete is cheaper per tonne to manufacture today than conventional Portland cement.',
        answer: 'NOT GIVEN',
        evidenceQuote: '（原文讨论了固化速度慢和初期抗压强度低，但从未比较两者的每吨制造成本）',
        paraphraseNoteZh: '文章没有给出任何价格/成本对比数据 → 选 NOT GIVEN！',
      },
    ],
  },
];

export const MOCK_EXAM_SETS: FullMockExamSet[] = [
  {
    id: 'mock_set_a',
    titleZh: '全真模拟套卷 A · 伦敦城市与生态（1:1 仿写）',
    titleEn: 'Westminster Full Mock Set A · Urban & Ecology',
    difficulty: 'Target Band 7.5',
    descZh: '完整覆盖 听力(UK/AU Part 1-4) → 阅读(T/F/NG 城市降温) → 写作(Task 1 & 2 升级) → 口语(麦克风模拟)，考完直出四科 Band 成绩单！',
    listeningClipIds: ['l_p1_01', 'l_p2_01', 'l_p3_01', 'l_p4_01'],
    readingPassageId: 'rd_urban_cooling',
    writingTaskIds: ['wr_t1_01', 'wr_t2_01'],
    speakingPromptId: 'sp_p1_city',
  },
  {
    id: 'mock_set_b',
    titleZh: '全真模拟套卷 B · 科技、建筑与政策（1:1 仿写）',
    titleEn: 'Oxford Academic Mock Set B · Tech & Heritage',
    difficulty: 'Target Band 8.0',
    descZh: '高阶 8.0 难度仿写卷：澳音诊所与市政听证 → 古罗马混凝土阅读 T/F/NG → 城市平衡与虚拟倒装写作 → AI 自动化 Part 3 口语思辨！',
    listeningClipIds: ['l_p1_02', 'l_p2_02', 'l_p3_02', 'l_p4_02'],
    readingPassageId: 'rd_ancient_mortar',
    writingTaskIds: ['wr_t2_02', 'wr_t2_03'],
    speakingPromptId: 'sp_p3_ai',
  },
];
