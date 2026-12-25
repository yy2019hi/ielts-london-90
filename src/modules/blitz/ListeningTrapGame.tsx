import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Flame,
  Headphones,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ArrowRight,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { LISTENING_75 } from '../../data';
import { useGameStore } from '../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../engine/audio';
import { AudioButton } from '../../components/AudioButton';
import { SessionResultModal } from '../../components/SessionResultModal';
import type { ListeningClip, SessionSummary } from '../../types/ielts';

interface ListeningTrapGameProps {
  onExit: () => void;
}

interface ListeningItem {
  clip: ListeningClip;
  options: string[];
}

export function ListeningTrapGame({ onExit }: ListeningTrapGameProps) {
  const { records, muted, recordAnswer, completeSession } = useGameStore();
  const [seed, setSeed] = useState(0);

  const deck = useMemo<ListeningItem[]>(() => {
    const picked = pickSmartDeck(LISTENING_75, records, 5);
    return picked.map((clip) => ({
      clip,
      options: shuffleArray([clip.answer, ...clip.distractors]),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [peekScript, setPeekScript] = useState(false);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [purifiedIds, setPurifiedIds] = useState<string[]>([]);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  const current = deck[index];
  const isAnswered = selected !== null;
  const isCurrentCursed = current ? Boolean(records[current.clip.id]?.isCursed) : false;

  const playClip = useCallback(
    (rate = 1.0) => {
      if (!current) return;
      playIeltsAudio({
        mp3Path: `./audio/listening/${current.clip.id}.mp3`,
        text: current.clip.audioScript,
        accent: current.clip.accent,
        rate,
      });
    },
    [current]
  );

  useEffect(() => {
    if (current && !summary) {
      playClip(1.0);
    }
    return () => stopSpeaking();
  }, [index, current, summary, playClip]);

  const handleSelect = useCallback(
    (choice: string) => {
      if (isAnswered || !current) return;
      setSelected(choice);
      const isCorrect = choice === current.clip.answer;
      const nextCombo = isCorrect ? combo + 1 : 0;
      const outcome = recordAnswer(current.clip.id, 'listening', isCorrect, nextCombo >= 2);

      if (isCorrect) {
        setCorrectCount((c) => c + 1);
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        playSfx(nextCombo >= 3 ? 'combo' : 'correct', muted);
        if (outcome.justPurified) {
          setPurifiedIds((prev) => [...prev, current.clip.id]);
        }
      } else {
        setCombo(0);
        setWrongIds((prev) => (prev.includes(current.clip.id) ? prev : [...prev, current.clip.id]));
        playSfx('wrong', muted);
      }
    },
    [isAnswered, current, combo, recordAnswer, muted]
  );

  const handleNext = useCallback(() => {
    stopSpeaking();
    setPeekScript(false);
    if (index + 1 >= deck.length) {
      const coinsEarned = correctCount * 8 + maxCombo * 3;
      const xpEarned = correctCount * 16 + maxCombo * 6;
      completeSession('listening', coinsEarned, xpEarned);
      playSfx('complete', muted);
      setSummary({
        mode: 'listening',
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
      if (e.key === ' ') {
        e.preventDefault();
        playClip(1.0);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        playClip(0.78);
      } else if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = current.options[Number(e.key) - 1];
        if (opt) handleSelect(opt);
      } else if (isAnswered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [summary, current, isAnswered, handleSelect, handleNext, playClip]);

  const handleReplay = () => {
    setSummary(null);
    setIndex(0);
    setSelected(null);
    setPeekScript(false);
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
            className="h-full bg-card-listen rounded-full transition-all duration-300"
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
          key={current.clip.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className={`card-base p-5 sm:p-7 border-t-4 ${
            isCurrentCursed ? 'border-t-card-curse' : 'border-t-card-listen'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
                IELTS Part {current.clip.part} · Band {current.clip.band.toFixed(1)}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-london">
                {current.clip.accent === 'au' ? 'AU 澳洲口音' : 'UK 英式口音'}
              </span>
              {isCurrentCursed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-50 text-card-curse">
                  <AlertTriangle className="w-3 h-3" />
                  诅咒卡
                </span>
              )}
            </div>
            <span className="text-xs text-muted font-medium">{current.clip.speakerRole}</span>
          </div>

          {/* Audio Tape Panel */}
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 mb-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Headphones className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-sm font-bold text-emerald-950">{current.clip.sceneTitle}</div>
                  <div className="text-xs text-emerald-700">注意听转折词与同义改写，小心首词干扰！</div>
                </div>
              </div>

              <AudioButton
                mp3Path={`./audio/listening/${current.clip.id}.mp3`}
                text={current.clip.audioScript}
                accent={current.clip.accent}
                label="播放录音"
              />
            </div>

            {!isAnswered && (
              <div className="mt-3 pt-3 border-t border-emerald-200/60 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setPeekScript((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
                >
                  {peekScript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {peekScript ? '隐藏原文（回归盲听）' : '听不懂？点此查看原音字幕'}
                </button>
              </div>
            )}

            {(peekScript || isAnswered) && (
              <div className="mt-3 p-3 rounded-xl bg-white/90 border border-emerald-100 text-sm text-ink leading-relaxed">
                “{current.clip.audioScript}”
              </div>
            )}
          </div>

          {/* Question */}
          <div className="mb-4">
            <h2 className="text-base sm:text-lg font-bold text-ink">{current.clip.questionEn}</h2>
            <p className="text-xs sm:text-sm text-muted mt-0.5">{current.clip.questionZh}</p>
          </div>

          {/* Choices */}
          <div className="space-y-2.5">
            {current.options.map((opt, idx) => {
              const isCorrect = opt === current.clip.answer;
              const isSelected = selected === opt;
              let styleClass =
                'bg-white border-gray-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-ink';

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
                  className={`w-full p-3.5 sm:p-4 rounded-xl border-2 text-left font-semibold transition-all active:scale-[0.99] flex items-center justify-between gap-3 ${styleClass}`}
                >
                  <span className="text-sm sm:text-base">{opt}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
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

          {/* Post-answer Paraphrase & Trap Breakdown */}
          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 pt-5 border-t border-gray-100 space-y-3"
            >
              <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-100 text-xs sm:text-sm text-blue-950">
                <div className="font-bold flex items-center gap-1.5 mb-1">
                  <Sparkles className="w-4 h-4 text-london" />
                  同义替换密码
                </div>
                {current.clip.paraphraseNoteZh}
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs sm:text-sm text-amber-950">
                <strong>干扰项防坑指南：</strong>
                {current.clip.trapNoteZh}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{index + 1 >= deck.length ? '查看本局战报' : '下一段听证录音'}</span>
                <ArrowRight className="w-4 h-4" />
                <span className="hidden sm:inline text-xs font-normal text-emerald-200 ml-1">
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
