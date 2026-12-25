import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, CheckCircle2, Swords, Sparkles, Volume2, ArrowLeft } from 'lucide-react';
import { COLLOCATIONS_75, GRAMMAR_75, LISTENING_75, WORDS_75 } from '../../data';
import { getWorldIeltsBundle } from '../../data/world_specific_ielts';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../engine/audio';
import { useGameStore } from '../../store/useGameStore';
import type { SkillDomain } from '../../types/ielts';
import type { WorldId } from '../../types/rpg';

interface StudyGrimoireProps {
  domain: SkillDomain;
  worldId?: WorldId;
  chapterTitle: string;
  sceneImage: string;
  studyIds: string[];
  onReadyForBattle: () => void;
  onExit: () => void;
}

interface StudyEntry {
  id: string;
  band: number;
  headEn: string;
  subEn?: string;
  zh: string;
  upgradeNote: string;
  exampleEn: string;
  tipZh: string;
  audioText: string;
  mp3Path?: string;
  audioAccent?: 'uk' | 'au';
}

function resolveEntries(
  domain: SkillDomain,
  ids: string[],
  accent: 'uk' | 'au',
  worldId?: WorldId
): StudyEntry[] {
  const bundle = getWorldIeltsBundle(worldId, {
    collocations: COLLOCATIONS_75,
    grammar: GRAMMAR_75,
    listening: LISTENING_75,
  });

  if (domain === 'vocab') {
    return ids
      .map((id) => WORDS_75.find((w) => w.id === id))
      .filter((w): w is NonNullable<typeof w> => Boolean(w))
      .map((w) => ({
        id: w.id,
        band: w.band,
        headEn: w.word,
        subEn: `${w.ipaUk} · ${w.pos}`,
        zh: w.meaningZh,
        upgradeNote: `替代基础词 "${w.basicEquivalent}" ｜ 同义：${w.synonymsIelts.join(' / ')}`,
        exampleEn: w.exampleEn,
        tipZh: w.trapTipZh,
        audioText: w.word,
        mp3Path: `./audio/words/${w.id}_${accent}.mp3`,
        audioAccent: accent,
      }));
  }

  if (domain === 'colloc') {
    return ids
      .map((id) => bundle.collocations.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({
        id: c.id,
        band: c.band,
        headEn: c.fullPhrase,
        subEn: `${c.left} + ${c.right}`,
        zh: c.meaningZh,
        upgradeNote: `告别中式 "${c.basicEquivalent}" → 升级地道 Band ${c.band.toFixed(1)}`,
        exampleEn: c.exampleEn,
        tipZh: c.exampleZh,
        audioText: c.fullPhrase,
        mp3Path: `./audio/colloc/${c.id}.mp3`,
        audioAccent: 'uk',
      }));
  }

  if (domain === 'grammar') {
    return ids
      .map((id) => bundle.grammar.find((g) => g.id === id))
      .filter((g): g is NonNullable<typeof g> => Boolean(g))
      .map((g) => ({
        id: g.id,
        band: g.band,
        headEn: g.tag,
        subEn: `核心锚点词：${g.answer}`,
        zh: `主干提纯：${g.coreClause}`,
        upgradeNote: `Band ${g.band.toFixed(1)} 高分语法结构`,
        exampleEn: g.sentence,
        tipZh: g.tipZh,
        audioText: g.sentence,
        audioAccent: accent,
      }));
  }

  return ids
    .map((id) => bundle.listening.find((l) => l.id === id))
    .filter((l): l is NonNullable<typeof l> => Boolean(l))
    .map((l) => ({
      id: l.id,
      band: l.band,
      headEn: `Part ${l.part} · ${l.sceneTitle}`,
      subEn: `${l.accent === 'au' ? 'AU 澳洲口音' : 'UK 英式口音'} · ${l.speakerRole}`,
      zh: `核心同义替换：${l.paraphraseNoteZh}`,
      upgradeNote: `常见考场陷阱预警`,
      exampleEn: l.questionEn,
      tipZh: l.trapNoteZh,
      audioText: l.audioScript,
      mp3Path: `./audio/listening/${l.id}.mp3`,
      audioAccent: l.accent,
    }));
}

export function StudyGrimoire({
  domain,
  worldId,
  chapterTitle,
  sceneImage,
  studyIds,
  onReadyForBattle,
  onExit,
}: StudyGrimoireProps) {
  const { accent, muted } = useGameStore();
  const entries = resolveEntries(domain, studyIds, accent, worldId);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const toggleChecked = (id: string) => {
    playSfx('correct', muted);
    setCheckedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl border border-amber-400/35 bg-slate-950 text-white">
      {/* Header with Scene Atmosphere */}
      <div className="relative p-5 sm:p-6 overflow-hidden border-b border-amber-400/20">
        <img
          src={sceneImage}
          alt={chapterTitle}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/60" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onExit();
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white mr-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> 返回
              </button>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-extrabold">
                <BookOpen className="w-3.5 h-3.5" />
                Step 2 / 4 · 战前速学魔导书
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              先掌握这 {entries.length} 张核心底牌，再去清怪战 Boss！
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              接下来的小怪战与 Boss 战会直接考验以下 Band 7.5+ 考点，听完原音即可出征（已预习 {checkedIds.length}/{entries.length}）
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onReadyForBattle();
            }}
            className="shrink-0 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 inline-flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <Swords className="w-4 h-4" />
            <span>整装出发 · 迎战街头小怪！</span>
          </button>
        </div>
      </div>

      {/* Study Cards Grid */}
      <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {entries.map((entry, idx) => {
          const isLearned = checkedIds.includes(entry.id);
          return (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`rounded-2xl p-4 border transition-all ${
                isLearned
                  ? 'bg-emerald-950/35 border-emerald-400/50'
                  : 'bg-slate-900/95 border-slate-700/90 hover:border-amber-400/45'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-200">
                    Band {entry.band.toFixed(1)}
                  </span>
                  <h3 className="text-lg font-black text-amber-300 mt-1.5">{entry.headEn}</h3>
                  {entry.subEn && <div className="text-xs text-slate-400">{entry.subEn}</div>}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    playIeltsAudio({
                      mp3Path: entry.mp3Path,
                      text: entry.audioText,
                      accent: entry.audioAccent ?? accent,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  听原音
                </button>
              </div>

              <p className="text-sm font-bold text-white mt-2">{entry.zh}</p>
              <p className="text-xs text-amber-200/90 mt-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                {entry.upgradeNote}
              </p>

              <div className="mt-2.5 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                <div className="font-serif italic text-slate-100">{entry.exampleEn}</div>
                <div className="text-slate-400 mt-1">{entry.tipZh}</div>
              </div>

              <button
                type="button"
                onClick={() => toggleChecked(entry.id)}
                className={`mt-3 w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  isLearned
                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isLearned ? '已收入脑海魔导书 ✓' : '标记已记住'}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Launch Bar */}
      <div className="p-4 sm:p-5 bg-slate-900/80 border-t border-slate-800 flex justify-center">
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onReadyForBattle();
          }}
          className="w-full sm:w-auto py-3.5 px-8 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg"
        >
          <Swords className="w-4 h-4" />
          学好了！立即进入街头小怪遭遇战 →
        </button>
      </div>
    </div>
  );
}
