import wordsRaw from './words_75.json';
import collocationsRaw from './collocations_75.json';
import grammarRaw from './grammar_75.json';
import listeningRaw from './listening_75.json';
import {
  EMBERVALE_COLLOCATIONS,
  EMBERVALE_GRAMMAR,
  EMBERVALE_LISTENING,
  CLOUDPEAK_COLLOCATIONS,
  CLOUDPEAK_GRAMMAR,
  CLOUDPEAK_LISTENING,
} from './world_specific_ielts';
import { getCachedLexiconWords } from './lexiconLoader';
import type {
  CollocationCard,
  GrammarCard,
  ListeningClip,
  SkillDomain,
  WordCard,
} from '../types/ielts';

export const WORDS_75 = wordsRaw as WordCard[];
export const COLLOCATIONS_75 = collocationsRaw as CollocationCard[];
export const GRAMMAR_75 = grammarRaw as GrammarCard[];
export const LISTENING_75 = listeningRaw as ListeningClip[];

export const DOMAIN_TOTALS: Record<SkillDomain, number> = {
  vocab: WORDS_75.length,
  colloc: COLLOCATIONS_75.length,
  grammar: GRAMMAR_75.length,
  listening: LISTENING_75.length,
};

export interface CardPreview {
  id: string;
  domain: SkillDomain;
  title: string;
  subtitle: string;
  band: number;
  detail: string;
  audioText: string;
  mp3Path?: string;
}

export function getCardPreview(
  cardId: string,
  domain: SkillDomain,
  accent: 'uk' | 'au' = 'uk'
): CardPreview | null {
  if (domain === 'vocab') {
    const w =
      WORDS_75.find((item) => item.id === cardId) ??
      getCachedLexiconWords().find((item) => item.id === cardId);
    if (!w) return null;
    const hasLocal = w.hasLocalAudio || w.id.startsWith('w_');
    return {
      id: w.id,
      domain,
      title: `${w.word}  ${w.ipaUk}`,
      subtitle: `${w.pos} ${w.meaningZh}（替代 ${w.basicEquivalent}）`,
      band: w.band,
      detail: `${w.exampleEn} — ${w.trapTipZh}`,
      audioText: w.word,
      mp3Path: hasLocal ? `./audio/words/${w.id}_${accent}.mp3` : undefined,
    };
  }
  if (domain === 'colloc') {
    const allCollocs = [...COLLOCATIONS_75, ...EMBERVALE_COLLOCATIONS, ...CLOUDPEAK_COLLOCATIONS];
    const c = allCollocs.find((item) => item.id === cardId);
    if (!c) return null;
    return {
      id: c.id,
      domain,
      title: c.fullPhrase,
      subtitle: `${c.meaningZh}（替代 ${c.basicEquivalent}）`,
      band: c.band,
      detail: `${c.exampleEn} (${c.exampleZh})`,
      audioText: c.fullPhrase,
      mp3Path: `./audio/colloc/${c.id}.mp3`,
    };
  }
  if (domain === 'grammar') {
    const allGrammar = [...GRAMMAR_75, ...EMBERVALE_GRAMMAR, ...CLOUDPEAK_GRAMMAR];
    const g = allGrammar.find((item) => item.id === cardId);
    if (!g) return null;
    return {
      id: g.id,
      domain,
      title: g.tag,
      subtitle: g.sentence,
      band: g.band,
      detail: `主干：${g.coreClause}｜解析：${g.tipZh}`,
      audioText: g.sentence,
    };
  }
  const allListening = [...LISTENING_75, ...EMBERVALE_LISTENING, ...CLOUDPEAK_LISTENING];
  const l = allListening.find((item) => item.id === cardId);
  if (!l) return null;
  return {
    id: l.id,
    domain,
    title: `Part ${l.part} · ${l.sceneTitle}`,
    subtitle: `${l.questionZh} → ${l.answer}`,
    band: l.band,
    detail: `${l.paraphraseNoteZh}｜避坑：${l.trapNoteZh}`,
    audioText: l.audioScript,
    mp3Path: `./audio/listening/${l.id}.mp3`,
  };
}
