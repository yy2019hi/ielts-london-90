import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Flame, Sparkles, Volume2, CheckCircle2 } from 'lucide-react';
import { COLLOCATIONS_75 } from '../../data';
import { useGameStore } from '../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../engine/audio';
import { SessionResultModal } from '../../components/SessionResultModal';
import type { CollocationCard, SessionSummary } from '../../types/ielts';

interface CollocationMatchGameProps {
  onExit: () => void;
}

const ROUNDS = 3;
const PAIRS_PER_ROUND = 4;

export function CollocationMatchGame({ onExit }: CollocationMatchGameProps) {
  const { records, accent, muted, recordAnswer, completeSession } = useGameStore();
  const [seed, setSeed] = useState(0);

  const allRounds = useMemo(() => {
    const picked = pickSmartDeck(COLLOCATIONS_75, records, ROUNDS * PAIRS_PER_ROUND);
    const chunks: CollocationCard[][] = [];
    for (let i = 0; i < picked.length; i += PAIRS_PER_ROUND) {
      chunks.push(picked.slice(i, i + PAIRS_PER_ROUND));
    }
    return chunks;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const currentPairs = allRounds[roundIdx] ?? [];

  const leftCards = useMemo(() => shuffleArray(currentPairs), [currentPairs]);
  const rightCards = useMemo(() => shuffleArray(currentPairs), [currentPairs]);

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);
  const [lastMatched, setLastMatched] = useState<CollocationCard | null>(null);

  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [purifiedIds, setPurifiedIds] = useState<string[]>([]);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const evaluatePair = (leftId: string, rightId: string) => {
    setAttemptsCount((a) => a + 1);
    const leftCard = currentPairs.find((c) => c.id === leftId);

    if (leftId === rightId && leftCard) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setCorrectCount((c) => c + 1);

      const outcome = recordAnswer(leftCard.id, 'colloc', true, nextCombo >= 3);
      if (outcome.justPurified) {
        setPurifiedIds((prev) => [...prev, leftCard.id]);
      }

      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setLastMatched(leftCard);
      setSelectedLeft(null);
      setSelectedRight(null);

      playSfx(nextCombo >= 3 ? 'combo' : 'correct', muted);
      playIeltsAudio({
        mp3Path: `./audio/colloc/${leftCard.id}.mp3`,
        text: leftCard.fullPhrase,
        accent,
      });

      // Check round completion
      if (nextMatched.length === currentPairs.length) {
        setTimeout(() => {
          if (roundIdx + 1 >= allRounds.length) {
            const totalTargets = allRounds.reduce((acc, r) => acc + r.length, 0);
            const finalCorrect = correctCount + 1;
            const finalMaxCombo = Math.max(maxCombo, nextCombo);
            const coinsEarned = finalCorrect * 4 + finalMaxCombo * 2;
            const xpEarned = finalCorrect * 10 + finalMaxCombo * 5;
            completeSession('collocation', coinsEarned, xpEarned);
            playSfx('complete', muted);
            setSummary({
              mode: 'collocation',
              correctCount: finalCorrect,
              totalCount: Math.max(totalTargets, attemptsCount + 1),
              maxCombo: finalMaxCombo,
              coinsEarned,
              xpEarned,
              wrongIds,
              purifiedIds: outcome.justPurified ? [...purifiedIds, leftCard.id] : purifiedIds,
            });
          } else {
            setRoundIdx((r) => r + 1);
            setMatchedIds([]);
            setSelectedLeft(null);
            setSelectedRight(null);
          }
        }, 700);
      }
    } else {
      setCombo(0);
      setWrongPair({ left: leftId, right: rightId });
      playSfx('wrong', muted);
      if (leftCard) {
        recordAnswer(leftCard.id, 'colloc', false, false);
        setWrongIds((prev) => (prev.includes(leftCard.id) ? prev : [...prev, leftCard.id]));
      }
      setTimeout(() => {
        setWrongPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 480);
    }
  };

  const handleTapLeft = (id: string) => {
    if (matchedIds.includes(id) || wrongPair) return;
    if (selectedRight) {
      evaluatePair(id, selectedRight);
    } else {
      setSelectedLeft((prev) => (prev === id ? null : id));
    }
  };

  const handleTapRight = (id: string) => {
    if (matchedIds.includes(id) || wrongPair) return;
    if (selectedLeft) {
      evaluatePair(selectedLeft, id);
    } else {
      setSelectedRight((prev) => (prev === id ? null : id));
    }
  };

  const handleReplay = () => {
    setSummary(null);
    setRoundIdx(0);
    setMatchedIds([]);
    setSelectedLeft(null);
    setSelectedRight(null);
    setLastMatched(null);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAttemptsCount(0);
    setWrongIds([]);
    setPurifiedIds([]);
    setSeed((s) => s + 1);
  };

  if (summary) {
    return <SessionResultModal summary={summary} onReplay={handleReplay} onExit={onExit} />;
  }

  const totalPairs = allRounds.length * PAIRS_PER_ROUND;
  const donePairs = roundIdx * PAIRS_PER_ROUND + matchedIds.length;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Header */}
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
            className="h-full bg-card-colloc rounded-full transition-all duration-300"
            style={{ width: `${(donePairs / Math.max(1, totalPairs)) * 100}%` }}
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
            第 {roundIdx + 1} / {allRounds.length} 轮
          </span>
        </div>
      </div>

      {/* Main Board */}
      <div className="card-base p-5 sm:p-6 border-t-4 border-t-card-colloc">
        <div className="mb-5">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700">
            Band 7.5+ 学术搭配连招
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-ink mt-2">
            将左侧动词/形容词与右侧名词短语精准配对
          </h2>
          <p className="text-xs text-muted mt-0.5">
            配对成功自动播放地道英音连读，并解锁 5.5 vs 7.5+ 表达对比
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Left column */}
          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 px-1">
              核心动作 / 修饰词
            </div>
            {leftCards.map((card) => {
              const isMatched = matchedIds.includes(card.id);
              const isSelected = selectedLeft === card.id;
              const isWrong = wrongPair?.left === card.id;

              return (
                <motion.button
                  key={`L-${card.id}`}
                  type="button"
                  animate={isWrong ? { x: [-5, 5, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.3 }}
                  disabled={isMatched}
                  onClick={() => handleTapLeft(card.id)}
                  className={`w-full min-h-[66px] p-3.5 rounded-xl border-2 text-left font-bold transition-all active:scale-[0.98] ${
                    isMatched
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-700 opacity-60'
                      : isWrong
                      ? 'bg-red-50 border-card-curse text-red-800'
                      : isSelected
                      ? 'bg-amber-50 border-card-colloc text-amber-950 ring-2 ring-amber-200'
                      : 'bg-white border-gray-200 hover:border-amber-300 text-ink'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm sm:text-base">{card.left}</span>
                    {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </div>
                  <div className="text-[11px] font-normal text-muted mt-0.5">{card.topic}</div>
                </motion.button>
              );
            })}
          </div>

          {/* Right column */}
          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-london px-1">
              高频搭配对象
            </div>
            {rightCards.map((card) => {
              const isMatched = matchedIds.includes(card.id);
              const isSelected = selectedRight === card.id;
              const isWrong = wrongPair?.right === card.id;

              return (
                <motion.button
                  key={`R-${card.id}`}
                  type="button"
                  animate={isWrong ? { x: [-5, 5, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.3 }}
                  disabled={isMatched}
                  onClick={() => handleTapRight(card.id)}
                  className={`w-full min-h-[66px] p-3.5 rounded-xl border-2 text-left font-semibold transition-all active:scale-[0.98] ${
                    isMatched
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-700 opacity-60'
                      : isWrong
                      ? 'bg-red-50 border-card-curse text-red-800'
                      : isSelected
                      ? 'bg-blue-50 border-london text-london ring-2 ring-blue-200'
                      : 'bg-white border-gray-200 hover:border-blue-300 text-ink'
                  }`}
                >
                  <div className="text-sm sm:text-base">{card.right}</div>
                  <div className="text-[11px] font-normal text-muted mt-0.5">{card.meaningZh}</div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Live Match Insight Ribbon */}
        <AnimatePresence mode="wait">
          {lastMatched && (
            <motion.div
              key={lastMatched.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-5 p-4 rounded-xl bg-amber-50/80 border border-amber-200"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span className="font-extrabold text-amber-950">{lastMatched.fullPhrase}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white text-amber-800 font-semibold">
                    替代 {lastMatched.basicEquivalent}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    playIeltsAudio({
                      mp3Path: `./audio/colloc/${lastMatched.id}.mp3`,
                      text: lastMatched.fullPhrase,
                      accent,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 hover:text-amber-950"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  重播
                </button>
              </div>
              <p className="text-xs sm:text-sm text-ink mt-1.5">{lastMatched.exampleEn}</p>
              <p className="text-xs text-muted mt-0.5">{lastMatched.exampleZh}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
