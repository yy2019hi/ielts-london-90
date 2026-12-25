import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Heart, Flame, Sparkles, Volume2, CheckCircle2, RotateCcw } from 'lucide-react';
import { COLLOCATIONS_75 } from '../../../data';
import { getHeroPortrait, useGameStore } from '../../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../../engine/audio';
import type { CollocationCard } from '../../../types/ielts';

export interface BattleResult {
  victory: boolean;
  correctCount: number;
  totalCount: number;
  maxCombo: number;
  coinsEarned: number;
  xpEarned: number;
  wrongIds: string[];
  purifiedIds: string[];
}

interface CafeRushBattleProps {
  sceneImage?: string;
  partnerPortrait?: string;
  partnerName?: string;
  meterLabel?: string;
  openingLine?: string;
  collocationPool?: CollocationCard[];
  onFinish: (result: BattleResult) => void;
  onExit: () => void;
}

const ROUNDS = 2;
const PAIRS_PER_ROUND = 4;

export function CafeRushBattle({
  sceneImage = './art/scene_cafe.jpg',
  partnerPortrait = './art/char_claire.jpg',
  partnerName = '克莱尔',
  meterLabel = '咖啡馆口碑 HP',
  openingLine = '金融城精英们进店了！快把左侧核心动词与右侧学术名词配成 7.5+ 地道搭配端上桌！',
  collocationPool,
  onFinish,
  onExit,
}: CafeRushBattleProps) {
  const { records, accent, muted, heroGender, heroName, recordAnswer } = useGameStore();
  const heroPortrait = getHeroPortrait(heroGender);
  const [seed, setSeed] = useState(0);

  const sourcePool = collocationPool && collocationPool.length >= 8 ? collocationPool : COLLOCATIONS_75;

  const allRounds = useMemo(() => {
    const picked = pickSmartDeck(sourcePool, records, ROUNDS * PAIRS_PER_ROUND);
    const chunks: CollocationCard[][] = [];
    for (let i = 0; i < picked.length; i += PAIRS_PER_ROUND) {
      chunks.push(picked.slice(i, i + PAIRS_PER_ROUND));
    }
    return chunks;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, sourcePool]);

  const [roundIdx, setRoundIdx] = useState(0);
  const currentPairs = allRounds[roundIdx] ?? [];
  const leftCards = useMemo(() => shuffleArray(currentPairs), [currentPairs]);
  const rightCards = useMemo(() => shuffleArray(currentPairs), [currentPairs]);

  const [cafeHp, setCafeHp] = useState(100);
  const [claireLine, setClaireLine] = useState(openingLine);
  const [floatingPop, setFloatingPop] = useState<{ id: number; text: string; good: boolean } | null>(null);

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
  const [failed, setFailed] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const triggerPop = (text: string, good: boolean) => {
    setFloatingPop({ id: Date.now(), text, good });
  };

  const evaluatePair = (leftId: string, rightId: string) => {
    setAttemptsCount((a) => a + 1);
    const leftCard = currentPairs.find((c) => c.id === leftId);

    if (leftId === rightId && leftCard) {
      const nextCombo = combo + 1;
      const nextCorrect = correctCount + 1;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);

      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setCorrectCount(nextCorrect);
      setCafeHp((hp) => Math.min(100, hp + 5));

      const outcome = recordAnswer(leftCard.id, 'colloc', true, nextCombo >= 3);
      const nextPurified = outcome.justPurified ? [...purifiedIds, leftCard.id] : purifiedIds;
      if (outcome.justPurified) setPurifiedIds(nextPurified);

      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setLastMatched(leftCard);
      setSelectedLeft(null);
      setSelectedRight(null);

      setClaireLine(
        nextCombo >= 3
          ? `绝了！x${nextCombo} 澳白连招！“${leftCard.fullPhrase}” 直接把 LSE 教授听服了！`
          : `漂亮！“${leftCard.fullPhrase}” 完美替代土味 “${leftCard.basicEquivalent}”！`
      );
      triggerPop(nextCombo >= 3 ? `澳白暴击 x${nextCombo}!` : '+1 完美上菜!', true);

      playSfx(nextCombo >= 3 ? 'combo' : 'correct', muted);
      playIeltsAudio({
        mp3Path: `./audio/colloc/${leftCard.id}.mp3`,
        text: leftCard.fullPhrase,
        accent,
      });

      if (nextMatched.length === currentPairs.length) {
        setTimeout(() => {
          if (roundIdx + 1 >= allRounds.length) {
            playSfx('complete', muted);
            onFinish({
              victory: true,
              correctCount: nextCorrect,
              totalCount: Math.max(ROUNDS * PAIRS_PER_ROUND, attemptsCount + 1),
              maxCombo: nextMaxCombo,
              coinsEarned: nextCorrect * 6 + nextMaxCombo * 4,
              xpEarned: nextCorrect * 14 + nextMaxCombo * 6,
              wrongIds,
              purifiedIds: nextPurified,
            });
          } else {
            setRoundIdx((r) => r + 1);
            setMatchedIds([]);
            setClaireLine('第一波客人满意离开了！第二波金融城分析师刚推门进来，保持连击！');
          }
        }, 750);
      }
    } else {
      setCombo(0);
      setWrongPair({ left: leftId, right: rightId });
      const nextHp = Math.max(0, cafeHp - 20);
      setCafeHp(nextHp);
      setClaireLine('哎呀！这不是地道搭配，客人皱眉了！口碑 -20，错误已记入红色诅咒便利贴！');
      triggerPop('-20 客人皱眉!', false);
      playSfx('wrong', muted);

      if (leftCard) {
        recordAnswer(leftCard.id, 'colloc', false, false);
        setWrongIds((prev) => (prev.includes(leftCard.id) ? prev : [...prev, leftCard.id]));
      }

      setTimeout(() => {
        setWrongPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
        if (nextHp <= 0) {
          setFailed(true);
        }
      }, 520);
    }
  };

  const handleTapLeft = (id: string) => {
    if (matchedIds.includes(id) || wrongPair || failed) return;
    if (selectedRight) evaluatePair(id, selectedRight);
    else setSelectedLeft((prev) => (prev === id ? null : id));
  };

  const handleTapRight = (id: string) => {
    if (matchedIds.includes(id) || wrongPair || failed) return;
    if (selectedLeft) evaluatePair(selectedLeft, id);
    else setSelectedRight((prev) => (prev === id ? null : id));
  };

  const handleRetry = () => {
    setFailed(false);
    setCafeHp(100);
    setRoundIdx(0);
    setMatchedIds([]);
    setSelectedLeft(null);
    setSelectedRight(null);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAttemptsCount(0);
    setWrongIds([]);
    setLastMatched(null);
    setClaireLine('深呼吸，重新开店！这次一定把 7.5+ 学术搭配稳稳拿下！');
    setSeed((s) => s + 1);
  };

  const doneCount = roundIdx * PAIRS_PER_ROUND + matchedIds.length;
  const totalCount = ROUNDS * PAIRS_PER_ROUND;

  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl border border-amber-400/30 bg-slate-950 text-white">
      {/* Illustrated Cafe Stage Header */}
      <div className="relative min-h-[195px] sm:min-h-[220px] p-4 sm:p-5 flex flex-col justify-between overflow-hidden">
        <img
          src={sceneImage}
          alt={partnerName}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/45" />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onExit();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/70 border border-white/15 text-xs font-bold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            撤回地图
          </button>

          <div className="flex items-center gap-2">
            {combo >= 2 && (
              <motion.span
                key={combo}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black"
              >
                <Flame className="w-3.5 h-3.5" />
                连招 x{combo}
              </motion.span>
            )}
            <span className="px-3 py-1 rounded-full bg-slate-950/75 border border-amber-400/35 text-amber-200 text-xs font-bold">
              订单进度 {doneCount} / {totalCount}
            </span>
          </div>
        </div>

        {/* Hero + Claire Portrait + Reputation HP + Dialogue */}
        <div className="relative z-10 mt-4 flex items-end gap-3">
          <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-2xl overflow-hidden border-2 border-emerald-400/75 shadow-xl shrink-0 bg-slate-900 hidden sm:block">
            <img
              src={heroPortrait}
              alt={heroName}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <motion.div
            animate={wrongPair ? { x: [-4, 4, -4, 4, 0] } : { x: 0 }}
            className="w-20 h-24 sm:w-24 sm:h-28 rounded-2xl overflow-hidden border-2 border-amber-400/70 shadow-xl shrink-0 bg-slate-900"
          >
            <img
              src={partnerPortrait}
              alt={partnerName}
              className="w-full h-full object-cover object-top"
            />
          </motion.div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-amber-300 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {meterLabel}
              </span>
              <span className="font-black text-white">{cafeHp} / 100</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  cafeHp > 40 ? 'bg-gradient-to-r from-amber-400 to-emerald-400' : 'bg-red-500'
                }`}
                style={{ width: `${cafeHp}%` }}
              />
            </div>

            <div className="relative rounded-xl bg-slate-950/85 border border-amber-400/30 px-3.5 py-2 text-xs sm:text-sm text-amber-50 leading-snug">
              <strong className="text-amber-300 mr-1.5">{partnerName}：</strong>
              {claireLine}

              <AnimatePresence>
                {floatingPop && (
                  <motion.div
                    key={floatingPop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.85 }}
                    animate={{ opacity: 1, y: -26, scale: 1.05 }}
                    exit={{ opacity: 0 }}
                    className={`absolute right-3 top-0 px-2.5 py-0.5 rounded-full text-xs font-black shadow-lg ${
                      floatingPop.good ? 'bg-amber-400 text-slate-950' : 'bg-red-600 text-white'
                    }`}
                  >
                    {floatingPop.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Card Matching Counter Area */}
      <div className="p-4 sm:p-6 bg-slate-950 border-t border-amber-400/20">
        {failed ? (
          <div className="py-10 text-center space-y-4">
            <h3 className="text-xl font-extrabold text-red-400">咖啡馆口碑跌破底线！</h3>
            <p className="text-sm text-slate-300">
              别气馁，刚才配错的词组已经记入红色诅咒便利贴，再来一次稳稳过关！
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              重新迎战早高峰
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-2.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 px-1">
                  左侧 · 核心动作 / 修饰词
                </div>
                {leftCards.map((card) => {
                  const isMatched = matchedIds.includes(card.id);
                  const isSelected = selectedLeft === card.id;
                  const isWrong = wrongPair?.left === card.id;

                  return (
                    <motion.button
                      key={`L-${card.id}`}
                      type="button"
                      animate={isWrong ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
                      disabled={isMatched}
                      onClick={() => handleTapLeft(card.id)}
                      className={`w-full min-h-[64px] p-3.5 rounded-xl border-2 text-left transition-all active:scale-[0.98] ${
                        isMatched
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 opacity-50'
                          : isWrong
                          ? 'bg-red-950/80 border-red-500 text-red-100'
                          : isSelected
                          ? 'bg-amber-400/20 border-amber-400 text-amber-100 shadow-lg shadow-amber-500/15'
                          : 'bg-slate-900 border-slate-700 hover:border-amber-400/70 text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-extrabold text-sm sm:text-base">
                        <span>{card.left}</span>
                        {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{card.topic}</div>
                    </motion.button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-300 px-1">
                  右侧 · 学术搭配对象
                </div>
                {rightCards.map((card) => {
                  const isMatched = matchedIds.includes(card.id);
                  const isSelected = selectedRight === card.id;
                  const isWrong = wrongPair?.right === card.id;

                  return (
                    <motion.button
                      key={`R-${card.id}`}
                      type="button"
                      animate={isWrong ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
                      disabled={isMatched}
                      onClick={() => handleTapRight(card.id)}
                      className={`w-full min-h-[64px] p-3.5 rounded-xl border-2 text-left transition-all active:scale-[0.98] ${
                        isMatched
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 opacity-50'
                          : isWrong
                          ? 'bg-red-950/80 border-red-500 text-red-100'
                          : isSelected
                          ? 'bg-blue-500/20 border-blue-400 text-blue-100 shadow-lg shadow-blue-500/15'
                          : 'bg-slate-900 border-slate-700 hover:border-blue-400/70 text-white'
                      }`}
                    >
                      <div className="font-bold text-sm sm:text-base">{card.right}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{card.meaningZh}</div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Live Band 5.5 -> 7.5+ Upgrade Strip */}
            {lastMatched && (
              <motion.div
                key={lastMatched.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/35"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span className="font-extrabold text-amber-200">{lastMatched.fullPhrase}</span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-slate-300 text-[11px]">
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
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-amber-200"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> 重播
                  </button>
                </div>
                <p className="text-xs text-slate-200 mt-1.5">{lastMatched.exampleEn}</p>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
