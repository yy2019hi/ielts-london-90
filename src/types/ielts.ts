export type AccentType = 'uk' | 'au';

export type SkillDomain = 'vocab' | 'colloc' | 'grammar' | 'listening';

export interface WordCollocation {
  phrase: string;
  zh: string;
}

export interface WordCard {
  id: string;
  word: string;
  band: number;
  ipaUk: string;
  pos: string;
  meaningZh: string;
  basicEquivalent: string;
  synonymsIelts: string[];
  distractors: string[];
  collocations: WordCollocation[];
  exampleEn: string;
  exampleZh: string;
  trapTipZh: string;
  topic: string;
  /** Optional authoritative open-source lexicon tags */
  books?: string[];
  inCet6?: boolean;
  source?: string;
  hasLocalAudio?: boolean;
}

export interface CollocationCard {
  id: string;
  left: string;
  right: string;
  fullPhrase: string;
  band: number;
  meaningZh: string;
  basicEquivalent: string;
  exampleEn: string;
  exampleZh: string;
  topic: string;
}

export interface GrammarCard {
  id: string;
  band: number;
  tag: string;
  sentence: string;
  blankQuestion: string;
  answer: string;
  distractors: string[];
  coreClause: string;
  tipZh: string;
  topic: string;
}

export interface ListeningClip {
  id: string;
  band: number;
  part: 1 | 2 | 3 | 4;
  accent: AccentType;
  speakerRole: string;
  sceneTitle: string;
  questionZh: string;
  questionEn: string;
  audioScript: string;
  answer: string;
  distractors: string[];
  paraphraseNoteZh: string;
  trapNoteZh: string;
}

export interface FSRSRecord {
  cardId: string;
  domain: SkillDomain;
  due: string; // ISO date string
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  state: number; // 0 New, 1 Learning, 2 Review, 3 Relearning
  lastReview?: string;
  isCursed: boolean;
  cleanseStreak: number; // Needs 2 consecutive correct answers to purify curse
}

export interface DailyChecklist {
  date: string; // YYYY-MM-DD
  paraphraseDone: boolean;
  collocationDone: boolean;
  grammarDone: boolean;
  listeningDone: boolean;
}

export interface SessionSummary {
  mode: 'paraphrase' | 'collocation' | 'grammar' | 'listening' | 'curse_review';
  correctCount: number;
  totalCount: number;
  maxCombo: number;
  coinsEarned: number;
  xpEarned: number;
  wrongIds: string[];
  purifiedIds: string[];
}
