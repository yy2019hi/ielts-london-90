import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Flame,
  EyeOff,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Headphones,
} from 'lucide-react';
import { WORDS_75 } from '../../data';
import { useGameStore } from '../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../engine/audio';
import { AudioButton } from '../../components/AudioButton';
import { SessionResultModal } from '../../components/SessionResultModal';
import type { SessionSummary, WordCard } from '../../types/ielts';

interface ParaphraseGameProps {
  onExit: () => void;
  curseOnly?: boolean;
}

interface QuestionItem {
  card: WordCard;
  options: { id: string; label: string; sub?: string; isCorrect: boolean }[];
}

function buildQuestions(
  cards: WordCard[],
  blindMode: boolean
): QuestionItem[] {
  return cards.map((card) => {
    if (blindMode) {
      const otherWords = shuffleArray(WORDS_75.filter((w) => w.id !== card.id)).slice(0, 3);
      const opts = shuffleArray([
        {
          id: card.id,
          label: card.meaningZh,
          sub: `≈ ${card.basicEquivalent}`,
          isCorrect: true,
        },
        ...otherWords.map((w) => ({
          id: w.id,
          label: w.meaningZh,
          sub: `≈ ${w.basicEquivalent}`,
          isCorrect: false,
        })),
      ]);
      return { card, options: opts };
    }

    const distractorWords = shuffleArray(
      card.distractors.length >= 3
        ? card.distractors.slice(0, 3)
        : WORDS_75.filter((w) => w.id !== card.id)
            .slice(0, 3)
            .map((w) => w.word)
    );

    const opts = shuffleArray([
      { id: card.word, label: card.word, isCorrect: true },
      ...distractorWords.map((d) => ({ id: d, label: d, isCorrect: false })),
    ]);

    return { card, options: opts };
  });
}

export function ParaphraseGame({ onExit, curseOnly = false }: ParaphraseGameProps) {
  const {
    records,
    accent,
    muted,
    blindModeDefault,
    recordAnswer,
    completeSession,
  } = useGameStore();

  const [blindMode, setBlindMode] = useState(blindModeDefault);
  const [roundSeed, setRoundSeed] = useState(0);

  const deck = useMemo(() => {
    const pool = curseOnly
      ? WORDS_75.filter((w) => records[w.id]?.isCursed)
      : WORDS_75;
    const picked = pickSmartDeck(pool.length > 0 ? pool : WORDS_75, records, 10);
    return buildQuestions(picked, blindMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundSeed, blindMode, curseOnly]);

  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [purifiedIds, setPurifiedIds] = useState<string[]>([]);
  const [justPurifiedBanner, setJustPurifiedBanner] = useState(false);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  const current = deck[index];
  const isAnswered = selectedId !== null;
  const isCurrentCursed = current ? Boolean(records[current.card.id]?.isCursed) : false;

  const playCurrentWord = useCallback(
    (rate = 1.0) => {
      if (!current) return;
      const suffix = accent === 'au' ? 'au' : 'uk';
      playIeltsAudio({
        mp3Path: `./audio/words/${current.card.id}_${suffix}.mp3`,
        text: current.card.word,
        accent,
        rate,
      });
    },
    [current, accent]
  );

  // Auto-play audio in blind mode
  useEffect(() => {
    if (blindMode && current && !summary) {
      playCurrentWord(1.0);
    }
    return () => stopSpeaking();
  }, [index, blindMode, current, summary, playCurrentWord]);

  const handleSelect = useCallback(
    (optionId: string, isCorrect: boolean) => {
      if (isAnswered || !current) return;
      setSelectedId(optionId);

      const nextCombo = isCorrect ? combo + 1 : 0;
      const outcome = recordAnswer(current.card.id, 'vocab', isCorrect, nextCombo >= 3);

      if (isCorrect) {
        setCorrectCount((c) => c + 1);
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        playSfx(nextCombo >= 3 ? 'combo' : 'correct', muted);
        if (outcome.justPurified) {
          setPurifiedIds((prev) => [...prev, current.card.id]);
          setJustPurifiedBanner(true);
        }
      } else {
        setCombo(0);
        setWrongIds((prev) => (prev.includes(current.card.id) ? prev : [...prev, current.card.id]));
        playSfx('wrong', muted);
      }

      if (!blindMode) {
        playCurrentWord(1.0);
      }
    },
    [isAnswered, current, combo, recordAnswer, muted, blindMode, playCurrentWord]
  );

  const handleNext = useCallback(() => {
    if (!current) return;
    setJustPurifiedBanner(false);
    if (index + 1 >= deck.length) {
      const coinsEarned = correctCount * 4 + maxCombo * 3;
      const xpEarned = correctCount * 10 + maxCombo * 5;
      completeSession(curseOnly ? 'curse_review' : 'paraphrase', coinsEarned, xpEarned);
      playSfx('complete', muted);
      setSummary({
        mode: curseOnly ? 'curse_review' : 'paraphrase',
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
    setSelectedId(null);
  }, [
    current,
    index,
    deck.length,
    correctCount,
    maxCombo,
    completeSession,
    curseOnly,
    muted,
    wrongIds,
    purifiedIds,
  ]);

  // Keyboard shortcuts: 1-4 answer, Enter next, Space replay, R slow
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary || !current) return;
      if (e.key === ' ') {
        e.preventDefault();
        playCurrentWord(1.0);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        playCurrentWord(0.78);
      } else if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = current.options[idx];
        if (opt) handleSelect(opt.id, opt.isCorrect);
      } else if (isAnswered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [summary, current, isAnswered, handleSelect, handleNext, playCurrentWord]);

  const handleReplay = () => {
    setSummary(null);
    setIndex(0);
    setSelectedId(null);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setWrongIds([]);
    setPurifiedIds([]);
    setRoundSeed((s) => s + 1);
  };

  if (summary) {
    return <SessionResultModal summary={summary} onReplay={handleReplay} onExit={onExit} />;
  }

  if (!current) return null;

  const progress = ((index + (isAnswered ? 1 : 0)) / deck.length) * 100;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onExit();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          退出
        </button>

        <div className="flex-1 max-w-xs h-2.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-card-vocab rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center gap-2">
          {combo >= 2 && (
            <motion.span
              key={combo}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold"
            >
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              x{combo}
            </motion.span>
          )}
          <button
            type="button"
            onClick={() => {
              setBlindMode((b) => !b);
              setIndex(0);
              setSelectedId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-semibold transition-colors ${
              blindMode
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
            title="开启盲听：隐藏拼写，只靠英/澳发音选义"
          >
            {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{blindMode ? '盲听开启' : '盲听模式'}</span>
          </button>
        </div>
      </div>

      {/* Prompt Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${current.card.id}-${blindMode}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className={`card-base p-5 sm:p-7 border-t-4 ${
            isCurrentCursed ? 'border-t-card-curse' : 'border-t-card-vocab'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-card-vocab">
                Band {current.card.band.toFixed(1)} · {current.card.topic}
              </span>
              {isCurrentCursed && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-card-curse">
                  <AlertTriangle className="w-3 h-3" />
                  诅咒卡 ({records[current.card.id]?.cleanseStreak ?? 0}/2)
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-muted">
              {index + 1} / {deck.length}
            </span>
          </div>

          {blindMode ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <Headphones className="w-8 h-8" />
              </div>
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                盲听辨义模式 · {accent === 'au' ? '澳大利亚口音' : '英式口音'}
              </p>
              <h2 className="text-xl font-bold text-ink mt-1">
                {isAnswered ? (
                  <span>
                    {current.card.word}{' '}
                    <span className="text-base font-normal text-muted">{current.card.ipaUk}</span>
                  </span>
                ) : (
                  '听发音，选出该 7.5+ 学术词的准确含义'
                )}
              </h2>
              <div className="mt-4">
                <AudioButton
                  mp3Path={`./audio/words/${current.card.id}_${accent}.mp3`}
                  text={current.card.word}
                  accent={accent}
                  label={accent === 'au' ? '重播澳音' : '重播英音'}
                />
              </div>
            </div>
          ) : (
            <div>
              <p className="text-xs font-semibold text-muted mb-1.5">
                将基础表达升级为 Band {current.card.band.toFixed(1)} 雅思同义替换词：
              </p>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-ink">
                  “{current.card.basicEquivalent}”
                </h2>
                <span className="text-sm font-semibold text-muted">
                  ({current.card.pos} {current.card.meaningZh})
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted">同义线索：</span>
                {current.card.synonymsIelts.map((syn) => (
                  <span
                    key={syn}
                    className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium"
                  >
                    {syn}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 4 Option Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
            {current.options.map((opt, idx) => {
              const isSelected = selectedId === opt.id;
              let styleClass =
                'bg-white border-gray-200 hover:border-blue-400 hover:bg-blue-50/40 text-ink';

              if (isAnswered) {
                if (opt.isCorrect) {
                  styleClass = 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-200';
                } else if (isSelected && !opt.isCorrect) {
                  styleClass = 'bg-red-50 border-card-curse text-red-900';
                } else {
                  styleClass = 'bg-gray-50 border-gray-200 text-gray-400 opacity-70';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelect(opt.id, opt.isCorrect)}
                  className={`relative text-left p-4 rounded-xl border-2 font-semibold transition-all active:scale-[0.98] ${styleClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-base font-bold">{opt.label}</div>
                      {opt.sub && <div className="text-xs text-muted mt-0.5">{opt.sub}</div>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isAnswered && opt.isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      )}
                      {isAnswered && isSelected && !opt.isCorrect && (
                        <XCircle className="w-5 h-5 text-card-curse" />
                      )}
                      {!isAnswered && <span className="kbd-pill">{idx + 1}</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Post-answer 7.5+ Deep Breakdown */}
          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 pt-5 border-t border-gray-100 space-y-3"
            >
              {justPurifiedBanner && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  诅咒已净化！额外奖励 +20 金币
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-lg font-extrabold text-london">{current.card.word}</span>
                  <span className="text-sm text-muted ml-2">{current.card.ipaUk}</span>
                </div>
                <AudioButton
                  mp3Path={`./audio/words/${current.card.id}_${accent}.mp3`}
                  text={current.card.word}
                  accent={accent}
                  compact
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {current.card.collocations.map((col) => (
                  <span
                    key={col.phrase}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold"
                  >
                    {col.phrase} · {col.zh}
                  </span>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-canvas border border-gray-200/70 text-sm">
                <p className="font-medium text-ink">{current.card.exampleEn}</p>
                <p className="text-xs text-muted mt-1">{current.card.exampleZh}</p>
              </div>

              <div className="text-xs text-blue-900 bg-blue-50/80 border border-blue-100 rounded-xl p-3">
                <strong>7.5+ 考场避坑：</strong>
                {current.card.trapTipZh}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-full py-3.5 px-4 rounded-xl bg-london hover:bg-london-accent text-white font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{index + 1 >= deck.length ? '查看本局战报' : '下一张卡牌'}</span>
                <ArrowRight className="w-4 h-4" />
                <span className="hidden sm:inline text-xs font-normal text-blue-200 ml-1">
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
