import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Flame,
  CheckCircle2,
  XCircle,
  GitBranch,
  ArrowRight,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { GRAMMAR_75 } from '../../data';
import { useGameStore } from '../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../engine/audio';
import { AudioButton } from '../../components/AudioButton';
import { SessionResultModal } from '../../components/SessionResultModal';
import type { GrammarCard, SessionSummary } from '../../types/ielts';

interface GrammarBridgeGameProps {
  onExit: () => void;
}

interface GrammarItem {
  card: GrammarCard;
  options: string[];
}

export function GrammarBridgeGame({ onExit }: GrammarBridgeGameProps) {
  const { records, accent, muted, recordAnswer, completeSession } = useGameStore();
  const [seed, setSeed] = useState(0);

  const deck = useMemo<GrammarItem[]>(() => {
    const picked = pickSmartDeck(GRAMMAR_75, records, 8);
    return picked.map((card) => ({
      card,
      options: shuffleArray([card.answer, ...card.distractors]),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [purifiedIds, setPurifiedIds] = useState<string[]>([]);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  const current = deck[index];
  const isAnswered = selected !== null;
  const isCurrentCursed = current ? Boolean(records[current.card.id]?.isCursed) : false;

  useEffect(() => () => stopSpeaking(), []);

  const handleSelect = useCallback(
    (choice: string) => {
      if (isAnswered || !current) return;
      setSelected(choice);
      const isCorrect = choice === current.card.answer;
      const nextCombo = isCorrect ? combo + 1 : 0;
      const outcome = recordAnswer(current.card.id, 'grammar', isCorrect, nextCombo >= 3);

      if (isCorrect) {
        setCorrectCount((c) => c + 1);
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        playSfx(nextCombo >= 3 ? 'combo' : 'correct', muted);
        if (outcome.justPurified) {
          setPurifiedIds((prev) => [...prev, current.card.id]);
        }
      } else {
        setCombo(0);
        setWrongIds((prev) => (prev.includes(current.card.id) ? prev : [...prev, current.card.id]));
        playSfx('wrong', muted);
      }
    },
    [isAnswered, current, combo, recordAnswer, muted]
  );

  const handleNext = useCallback(() => {
    stopSpeaking();
    if (index + 1 >= deck.length) {
      const coinsEarned = correctCount * 5 + maxCombo * 3;
      const xpEarned = correctCount * 12 + maxCombo * 5;
      completeSession('grammar', coinsEarned, xpEarned);
      playSfx('complete', muted);
      setSummary({
        mode: 'grammar',
        correctCount,
        totalCount: deck.length,
        maxCombo,
        coinsEarned,
        xpEarned,
        wrongIds,
        purifiedIds,
      });
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  }, [index, deck.length, correctCount, maxCombo, completeSession, muted, wrongIds, purifiedIds]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary || !current) return;
      if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = current.options[Number(e.key) - 1];
        if (opt) handleSelect(opt);
      } else if (isAnswered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      } else if (isAnswered && e.key === ' ') {
        e.preventDefault();
        playIeltsAudio({ text: current.card.sentence, accent });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [summary, current, isAnswered, handleSelect, handleNext, accent]);

  const handleReplay = () => {
    setSummary(null);
    setIndex(0);
    setSelected(null);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setWrongIds([]);
    setPurifiedIds([]);
    setSeed((s) => s + 1);
  };

  if (summary) {
    return <SessionResultModal summary={summary} onReplay={handleReplay} onExit={onExit} />;
  }

  if (!current) return null;

  const parts = current.card.blankQuestion.split('___');
  const progress = ((index + (isAnswered ? 1 : 0)) / deck.length) * 100;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onExit();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          退出
        </button>

        <div className="flex-1 max-w-xs h-2.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-card-grammar rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center gap-2">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              x{combo}
            </span>
          )}
          <span className="text-xs font-bold text-muted">
            {index + 1} / {deck.length}
          </span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.card.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className={`card-base p-5 sm:p-7 border-t-4 ${
            isCurrentCursed ? 'border-t-card-curse' : 'border-t-card-grammar'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-card-grammar">
                <GitBranch className="w-3.5 h-3.5" />
                {current.card.tag}
              </span>
              <span className="text-xs font-semibold text-muted">
                Band {current.card.band.toFixed(1)}
              </span>
              {isCurrentCursed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-50 text-card-curse">
                  <AlertTriangle className="w-3 h-3" />
                  诅咒卡
                </span>
              )}
            </div>
          </div>

          {/* Sentence Bridge Box */}
          <div className="p-4 sm:p-5 rounded-2xl bg-canvas border border-purple-100 text-lg sm:text-xl leading-relaxed font-serif text-ink">
            {parts[0]}
            <span
              className={`inline-block mx-1.5 px-3 py-0.5 rounded-lg font-sans font-extrabold border-2 transition-colors ${
                !isAnswered
                  ? 'bg-purple-50 border-dashed border-card-grammar text-card-grammar'
                  : selected === current.card.answer
                  ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                  : 'bg-emerald-50 border-emerald-500 text-emerald-800'
              }`}
            >
              {isAnswered ? current.card.answer : '______'}
            </span>
            {parts[1]}
          </div>

          {/* Choices */}
          <div className="grid grid-cols-2 gap-3 mt-6">
            {current.options.map((opt, idx) => {
              const isCorrect = opt === current.card.answer;
              const isSelected = selected === opt;
              let styleClass =
                'bg-white border-gray-200 hover:border-purple-400 hover:bg-purple-50/40 text-ink';

              if (isAnswered) {
                if (isCorrect) {
                  styleClass = 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-200';
                } else if (isSelected && !isCorrect) {
                  styleClass = 'bg-red-50 border-card-curse text-red-900';
                } else {
                  styleClass = 'bg-gray-50 border-gray-200 text-gray-400 opacity-70';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelect(opt)}
                  className={`p-4 rounded-xl border-2 font-bold text-left transition-all active:scale-[0.98] flex items-center justify-between gap-2 ${styleClass}`}
                >
                  <span className="text-base">{opt}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {isAnswered && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    )}
                    {isAnswered && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 text-card-curse" />
                    )}
                    {!isAnswered && <span className="kbd-pill">{idx + 1}</span>}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Long-sentence Core Backbone + Tip */}
          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 pt-5 border-t border-gray-100 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-800">
                  <Sparkles className="w-4 h-4 text-card-grammar" />
                  长难句主干提纯（阅读抓核心训练）
                </div>
                <AudioButton
                  text={current.card.sentence}
                  accent={accent}
                  label="朗读全句"
                  compact
                  showSlow={false}
                />
              </div>

              <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 text-sm font-semibold text-purple-950">
                {current.card.coreClause}
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs sm:text-sm text-blue-950">
                <strong>7.5+ 语法拆解：</strong>
                {current.card.tipZh}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-full py-3.5 px-4 rounded-xl bg-card-grammar hover:bg-purple-700 text-white font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{index + 1 >= deck.length ? '查看本局战报' : '下一句长难句'}</span>
                <ArrowRight className="w-4 h-4" />
                <span className="hidden sm:inline text-xs font-normal text-purple-200 ml-1">
                  Enter
                </span>
              </button>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
