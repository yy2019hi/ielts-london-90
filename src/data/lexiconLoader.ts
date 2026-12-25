import { useEffect, useState } from 'react';
import { WORDS_75 } from './index';
import type { WordCard } from '../types/ielts';

export type IeltsBookId =
  | 'all'
  | 'flagship_75'
  | 'listening_spelling'
  | 'academic_awl'
  | 'reading_paraphrase'
  | 'ielts_exclusive';

export interface IeltsPhraseItem {
  phrase: string;
  zh: string;
  headword: string;
  topic: string;
}

export interface LexiconSourceInfo {
  name: string;
  count: number;
  note: string;
}

export interface LexiconMeta {
  totalWords: number;
  totalPhrases: number;
  cet6OverlapCount: number;
  ieltsExclusiveCount: number;
  bookCounts: Record<string, number>;
  topicCounts: Record<string, number>;
  sources: LexiconSourceInfo[];
}

export interface IeltsBookDef {
  id: IeltsBookId;
  nameZh: string;
  tagZh: string;
  descZh: string;
  badgeCls: string;
  borderCls: string;
}

export const IELTS_BOOK_DEFS: IeltsBookDef[] = [
  {
    id: 'flagship_75',
    nameZh: 'Band 7.5+ 精讲王牌词',
    tagZh: '英澳真人级 MP3',
    descZh: '人工精编 57 个雅思高频提分词，全配双口音神经语音 MP3、考场避坑与地道替换。',
    badgeCls: 'bg-amber-400 text-slate-950',
    borderCls: 'border-amber-400/50',
  },
  {
    id: 'listening_spelling',
    nameZh: '雅思听力高频拼写库',
    tagZh: 'Part 1–4 拼写专攻',
    descZh: '源自开源雅思听力高频场景词库，专打拼写失分点，强烈建议开「专练拼写」刷怪！',
    badgeCls: 'bg-emerald-400 text-slate-950',
    borderCls: 'border-emerald-400/50',
  },
  {
    id: 'academic_awl',
    nameZh: 'Coxhead AWL 学术核心词',
    tagZh: '写作 & 阅读 7.5+',
    descZh: '国际语言学界公认的 570 个学术核心词表（Academic Word List），直击雅思大作文与阅读主干。',
    badgeCls: 'bg-sky-400 text-slate-950',
    borderCls: 'border-sky-400/50',
  },
  {
    id: 'reading_paraphrase',
    nameZh: '雅思阅读同义替换库',
    tagZh: '自带同义词簇',
    descZh: '从开源雅思核心全库提炼出带完整同义替换簇与双语例句的词汇，专攻阅读 T/F/NG 定位！',
    badgeCls: 'bg-purple-400 text-slate-950',
    borderCls: 'border-purple-400/50',
  },
  {
    id: 'ielts_exclusive',
    nameZh: '雅思独有进阶词（剔除六级重合）',
    tagZh: '六级考生直冲雅思',
    descZh: '自动比对工作区 CET-6 六级大纲与两本六级小说词表，只筛出六级未覆盖的纯雅思进阶词！',
    badgeCls: 'bg-rose-400 text-slate-950',
    borderCls: 'border-rose-400/50',
  },
  {
    id: 'all',
    nameZh: '雅思权威全量总库',
    tagZh: '全集汇总',
    descZh: '完整汇集精讲王牌词 + 开源 IELTS_3 / IELTSluan_2 + AWL + 听力高频拼写词库。',
    badgeCls: 'bg-slate-200 text-slate-950',
    borderCls: 'border-slate-500/60',
  },
];

let cachedWords: WordCard[] | null = null;
let cachedPhrases: IeltsPhraseItem[] | null = null;
let cachedMeta: LexiconMeta | null = null;
let inflightPromise: Promise<{
  words: WordCard[];
  phrases: IeltsPhraseItem[];
  meta: LexiconMeta | null;
}> | null = null;

function enrichFlagshipFallback(): WordCard[] {
  return WORDS_75.map((w) => ({
    ...w,
    books: w.books ?? ['flagship_75', 'reading_paraphrase'],
    hasLocalAudio: true,
    source: w.source ?? 'Band 7.5+ 精讲王牌 (配英澳原声MP3)',
  }));
}

export async function loadFullIeltsLexicon(): Promise<{
  words: WordCard[];
  phrases: IeltsPhraseItem[];
  meta: LexiconMeta | null;
}> {
  if (cachedWords && cachedPhrases) {
    return { words: cachedWords, phrases: cachedPhrases, meta: cachedMeta };
  }
  if (!inflightPromise) {
    inflightPromise = Promise.all([
      fetch('./data/ielts_lexicon_full.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('./data/ielts_phrases_full.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('./data/lexicon_meta.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([wData, pData, mData]) => {
      cachedWords = Array.isArray(wData) && wData.length > 0 ? (wData as WordCard[]) : enrichFlagshipFallback();
      cachedPhrases = Array.isArray(pData) ? (pData as IeltsPhraseItem[]) : [];
      cachedMeta = mData && typeof mData === 'object' ? (mData as LexiconMeta) : null;
      return { words: cachedWords, phrases: cachedPhrases, meta: cachedMeta };
    });
  }
  return inflightPromise;
}

export function getCachedLexiconWords(): WordCard[] {
  return cachedWords ?? enrichFlagshipFallback();
}

export function filterWordsByBook(words: WordCard[], book: IeltsBookId): WordCard[] {
  if (book === 'all') return words;
  return words.filter((w) => w.books?.includes(book));
}

export function useFullIeltsLexicon() {
  const [words, setWords] = useState<WordCard[]>(() => cachedWords ?? enrichFlagshipFallback());
  const [phrases, setPhrases] = useState<IeltsPhraseItem[]>(() => cachedPhrases ?? []);
  const [meta, setMeta] = useState<LexiconMeta | null>(() => cachedMeta);
  const [loading, setLoading] = useState<boolean>(() => !cachedWords);

  useEffect(() => {
    let active = true;
    if (cachedWords) {
      setLoading(false);
      return;
    }
    loadFullIeltsLexicon().then((res) => {
      if (!active) return;
      setWords(res.words);
      setPhrases(res.phrases);
      setMeta(res.meta);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return { words, phrases, meta, loading };
}
