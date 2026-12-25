import type { AccentType, SkillDomain } from './ielts';

export type HeroGender = 'boy' | 'girl';

export type CharacterId =
  | 'arthur'
  | 'claire'
  | 'warden'
  | 'barnaby'
  | 'gremlin'
  | 'wraith'
  | 'lyra'
  | 'shenyan'
  | 'suwan'
  | 'linmo'
  | 'player'
  | 'narrator';

export interface CharacterProfile {
  id: CharacterId;
  nameZh: string;
  nameEn: string;
  titleZh: string;
  portrait?: string;
  accent?: AccentType;
  themeColor: string;
  badgeBg: string;
}

export interface VocabHighlight {
  word: string;
  ipa: string;
  zh: string;
}

export interface DialogueChoice {
  labelEn: string;
  labelZh: string;
  replySpeaker: CharacterId;
  replyEn: string;
  replyZh: string;
  bonusCoins?: number;
}

export interface DialogueLine {
  speaker: CharacterId;
  en: string;
  zh: string;
  vocabHints?: VocabHighlight[];
  choices?: DialogueChoice[];
}

export interface RelicItem {
  id: string;
  nameZh: string;
  nameEn: string;
  effectZh: string;
  icon: 'coffee' | 'glasses' | 'quill' | 'badge';
  colorClass: string;
}

export type ShopItemId = 'potion_flatwhite' | 'watch_slow' | 'ink_breaker' | 'holy_water';

export interface ShopItem {
  id: ShopItemId;
  nameZh: string;
  nameEn: string;
  price: number;
  descZh: string;
  battleUsable: boolean;
  icon: 'potion' | 'watch' | 'ink' | 'water';
  colorClass: string;
}

export type QuestBattleKind = 'cafe_colloc' | 'spire_vocab' | 'spire_grammar' | 'hearing_case';

export interface MinionConfig {
  enemyId: 'gremlin' | 'wraith';
  nameZh: string;
  nameEn: string;
  hp: number;
  domain: SkillDomain;
  tauntEn: string;
  tauntZh: string;
}

export type WorldId = 'london' | 'embervale' | 'cloudpeak';

export interface StoryChapter {
  id: string;
  worldId?: WorldId;
  chapterNum: number;
  titleZh: string;
  titleEn: string;
  locationZh: string;
  locationEn: string;
  subtitleZh: string;
  bandRange: string;
  skillFocusZh: string;
  studyDomain: SkillDomain;
  battleKind: QuestBattleKind;
  sceneImage: string;
  leadCharacter: CharacterId;
  minion: MinionConfig;
  bossNameZh: string;
  bossNameEn: string;
  mapPin: { x: number; y: number };
  rewardCoins: number;
  rewardXp: number;
  rewardRelicId: string;
  introDialogue: DialogueLine[];
  outroDialogue: DialogueLine[];
}

export interface SideCase {
  id: string;
  titleZh: string;
  titleEn: string;
  client: CharacterId;
  locationZh: string;
  sceneImage: string;
  band: string;
  domain: SkillDomain;
  enemyId: 'gremlin' | 'wraith';
  enemyNameZh: string;
  enemyNameEn: string;
  enemyHp: number;
  briefEn: string;
  briefZh: string;
  rewardCoins: number;
  rewardXp: number;
  rewardItemId?: ShopItemId;
}

export interface MysteryEncounter {
  id: string;
  titleZh: string;
  locationZh: string;
  promptEn: string;
  promptZh: string;
  questionEn: string;
  answer: string;
  distractors: string[];
  explainZh: string;
  rewardCoins: number;
  rewardItemId: ShopItemId;
}
