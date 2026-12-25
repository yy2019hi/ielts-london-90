import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Flame,
  Headphones,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { WORDS_75 } from '../../../data';
import { getHeroPortrait, useGameStore } from '../../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../../engine/audio';
import { AudioButton } from '../../../components/AudioButton';
import { DynamicBattleStage } from '../../../components/DynamicBattleStage';
import { BattleSkillDock } from '../components/BattleSkillDock';
import type { WordCard } from '../../../types/ielts';
import type { ShopItemId } from '../../../types/rpg';
import type { SpriteKind } from '../../../engine/sprites';
import type { BattleResult } from './CafeRushBattle';

interface SpireDuelBattleProps {
  preferredIds?: string[];
  sceneImage?: string;
  enemyKind?: SpriteKind;
  enemyName?: string;
  openingTaunt?: string;
  onFinish: (result: BattleResult) => void;
  onExit: () => void;
}

const BOSS_MAX_HP = 120;
const PLAYER_MAX_HP = 100;

export function SpireDuelBattle({
  preferredIds,
  sceneImage = './art/scene_spire.jpg',
  enemyKind = 'warden',
  enemyName = '黑雾考官 · Boss',
  openingTaunt = '“Face my lexical seals! Upgrade pedestrian English into Band 7.5+ weapons!”',
  onFinish,
  onExit,
}: SpireDuelBattleProps) {
  const {
    records,
    accent,
    muted,
    relics,
    heroGender,
    heroName,
    recordAnswer,
    useShopItem,
  } = useGameStore();

  const [seed, setSeed] = useState(0);
  const deck = useMemo(() => {
    if (preferredIds && preferredIds.length > 0) {
      const pref = preferredIds
        .map((id) => WORDS_75.find((w) => w.id === id))
        .filter((w): w is WordCard => Boolean(w));
      const rest = pickSmartDeck(
        WORDS_75.filter((w) => !preferredIds.includes(w.id)),
        records,
        8
      );
      return [...shuffleArray(pref), ...rest];
    }
    return pickSmartDeck(WORDS_75, records, 14);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const [turnIdx, setTurnIdx] = useState(0);
  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [bossHp, setBossHp] = useState(BOSS_MAX_HP);
  const [energy, setEnergy] = useState(2);
  const [surgeActive, setSurgeActive] = useState(false);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);

  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [purifiedIds, setPurifiedIds] = useState<string[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attackTick, setAttackTick] = useState(0);
  const [enemyAttackTick, setEnemyAttackTick] = useState(0);
  const [healTick, setHealTick] = useState(0);
  const [ultBurstText, setUltBurstText] = useState<string | null>(null);
  const [dmgBanner, setDmgBanner] = useState<{ id: number; text: string; isBossHit: boolean } | null>(
    null
  );
  const [wardenTaunt, setWardenTaunt] = useState(openingTaunt);

  const currentCard: WordCard | undefined = deck[turnIdx % deck.length];
  const isMistStealth = bossHp <= 60 && turnIdx % 2 === 1;
  const isAnswered = selectedId !== null;
  const isDefeated = playerHp <= 0;
  const hasMonocle = relics.includes('relic_monocle');
  const heroPortrait = getHeroPortrait(heroGender);

  const options = useMemo<{ id: string; label: string; sub?: string; isCorrect: boolean }[]>(() => {
    if (!currentCard) return [];
    if (isMistStealth) {
      const others = shuffleArray(WORDS_75.filter((w) => w.id !== currentCard.id)).slice(0, 3);
      return shuffleArray([
        {
          id: currentCard.id,
          label: currentCard.meaningZh,
          sub: `≈ ${currentCard.basicEquivalent}`,
          isCorrect: true,
        },
        ...others.map((w) => ({
          id: w.id,
          label: w.meaningZh,
          sub: `≈ ${w.basicEquivalent}`,
          isCorrect: false,
        })),
      ]);
    }

    const distractors = shuffleArray(currentCard.distractors).slice(0, 3);
    return shuffleArray([
      { id: currentCard.word, label: currentCard.word, isCorrect: true },
      ...distractors.map((d) => ({ id: d, label: d, isCorrect: false })),
    ]);
  }, [currentCard, isMistStealth]);

  const playWord = useCallback(
    (rate = 1.0) => {
      if (!currentCard) return;
      playIeltsAudio({
        mp3Path: `./audio/words/${currentCard.id}_${accent}.mp3`,
        text: currentCard.word,
        accent,
        rate,
      });
    },
    [currentCard, accent]
  );

  useEffect(() => {
    if (isMistStealth && currentCard && !isDefeated) {
      setWardenTaunt('【二阶段 · 迷雾隐身】隐藏文字，只靠英/澳发音识破我的真身！');
      playWord(1.0);
    }
    return () => stopSpeaking();
  }, [turnIdx, isMistStealth, currentCard, isDefeated, playWord]);

  const eliminateTwo = () => {
    const wrongs = options.filter((o) => !o.isCorrect && !eliminatedIds.includes(o.id));
    if (wrongs.length === 0) return false;
    setEliminatedIds((prev) => [...prev, ...shuffleArray(wrongs).slice(0, 2).map((w) => w.id)]);
    return true;
  };

  const handleUseInsight = () => {
    if (energy < 1 || !eliminateTwo()) return;
    setEnergy((e) => e - 1);
    playSfx('correct', muted);
    setDmgBanner({ id: Date.now(), text: '破雾透视! 排除 2 项', isBossHit: true });
  };

  const handleUseSurge = () => {
    if (energy < 2 || surgeActive) return;
    setEnergy((e) => e - 2);
    setSurgeActive(true);
    playSfx('combo', muted);
    setDmgBanner({ id: Date.now(), text: '2.0x 牛津暴击斩就绪!', isBossHit: true });
  };

  const handleUseHeal = () => {
    if (energy < 2) return;
    setEnergy((e) => e - 2);
    setPlayerHp((hp) => Math.min(PLAYER_MAX_HP, hp + 30));
    setHealTick((t) => t + 1);
    playSfx('correct', muted);
    setDmgBanner({ id: Date.now(), text: '+30 HP 伯爵茶治愈!', isBossHit: true });
  };

  const handleUseItem = (itemId: ShopItemId) => {
    if (itemId === 'potion_flatwhite') {
      if (!useShopItem('potion_flatwhite')) return;
      setPlayerHp((hp) => Math.min(PLAYER_MAX_HP, hp + 45));
      setHealTick((t) => t + 1);
      playSfx('correct', muted);
      setDmgBanner({ id: Date.now(), text: '+45 HP 澳白药水!', isBossHit: true });
    } else if (itemId === 'watch_slow') {
      if (!eliminateTwo() || !useShopItem('watch_slow')) return;
      playSfx('correct', muted);
      setDmgBanner({ id: Date.now(), text: '消雾怀表排错 2 项!', isBossHit: true });
    } else if (itemId === 'ink_breaker') {
      if (!useShopItem('ink_breaker')) return;
      const nextBoss = Math.max(0, bossHp - 30);
      setBossHp(nextBoss);
      setAttackTick((t) => t + 1);
      setUltBurstText('破盾圣墨 · TRUE STRIKE!!');
      setTimeout(() => setUltBurstText(null), 900);
      playSfx('combo', muted);
      setDmgBanner({ id: Date.now(), text: '-30 圣墨真伤!!', isBossHit: true });
      if (nextBoss <= 0) {
        setSelectedId(options.find((o) => o.isCorrect)?.id ?? 'kill');
        setWardenTaunt('可恶……竟然被破盾圣墨一击斩杀！');
      }
    }
  };

  const handleAttack = useCallback(
    (optId: string, isCorrect: boolean) => {
      if (isAnswered || !currentCard || isDefeated) return;
      setSelectedId(optId);
      setAnsweredCount((n) => n + 1);

      const nextCombo = isCorrect ? combo + 1 : 0;
      const outcome = recordAnswer(currentCard.id, 'vocab', isCorrect, nextCombo >= 3);

      if (isCorrect) {
        const baseDmg = isMistStealth ? 28 : 20;
        const critMult =
          (surgeActive ? 2.0 : nextCombo >= 3 ? 1.5 : 1) * (hasMonocle ? 1.2 : 1);
        const dmg = Math.round(baseDmg * critMult);
        const nextBossHp = Math.max(0, bossHp - dmg);

        setBossHp(nextBossHp);
        setSurgeActive(false);
        setEnergy((e) => Math.min(3, e + 1));
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setCorrectCount((c) => c + 1);
        if (outcome.justPurified) setPurifiedIds((p) => [...p, currentCard.id]);

        setAttackTick((t) => t + 1);
        if (surgeActive || isMistStealth) {
          setUltBurstText(surgeActive ? '牛津暴击斩 · 2.0x CRIT!!' : '迷雾破隐反杀!!');
          setTimeout(() => setUltBurstText(null), 850);
        }
        setDmgBanner({
          id: Date.now(),
          text: surgeActive
            ? `-${dmg} 牛津暴击斩!!`
            : isMistStealth
            ? `-${dmg} 破隐反杀!!`
            : nextCombo >= 3
            ? `-${dmg} 学术暴击!!`
            : `-${dmg} 命中!`,
          isBossHit: true,
        });

        setWardenTaunt(
          nextBossHp <= 0
            ? '不可能……我的词狱封印竟然被彻底击穿了！'
            : nextBossHp <= 60 && bossHp > 60
            ? '哼，竟逼我进入二阶段……下一回合迎接「迷雾盲听」吧！'
            : '精准的 C1/C2 替换……能量 +1⚡！'
        );
        playSfx(surgeActive || nextCombo >= 3 || isMistStealth ? 'combo' : 'correct', muted);
        if (!isMistStealth) playWord(1.0);
      } else {
        const nextPlayerHp = Math.max(0, playerHp - 20);
        setPlayerHp(nextPlayerHp);
        setSurgeActive(false);
        setCombo(0);
        setWrongIds((prev) => (prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]));
        setEnemyAttackTick((t) => t + 1);
        setDmgBanner({ id: Date.now(), text: '-20 遭到反击!', isBossHit: false });
        setWardenTaunt(`平庸的选择！正确答案是「${currentCard.word}」，已塞入红色诅咒卡！`);
        playSfx('wrong', muted);
        playWord(1.0);
      }
    },
    [
      isAnswered,
      currentCard,
      isDefeated,
      combo,
      recordAnswer,
      isMistStealth,
      surgeActive,
      hasMonocle,
      bossHp,
      muted,
      playWord,
      playerHp,
    ]
  );

  const handleNextTurn = useCallback(() => {
    stopSpeaking();
    if (bossHp <= 0) {
      playSfx('complete', muted);
      onFinish({
        victory: true,
        correctCount,
        totalCount: Math.max(1, answeredCount),
        maxCombo,
        coinsEarned: correctCount * 8 + maxCombo * 5,
        xpEarned: correctCount * 16 + maxCombo * 6,
        wrongIds,
        purifiedIds,
      });
      return;
    }
    setTurnIdx((t) => t + 1);
    setSelectedId(null);
    setEliminatedIds([]);
  }, [bossHp, muted, onFinish, correctCount, answeredCount, maxCombo, wrongIds, purifiedIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isDefeated || !currentCard) return;
      if (e.key === ' ') {
        e.preventDefault();
        playWord(1.0);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        playWord(0.78);
      } else if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = options[Number(e.key) - 1];
        if (opt && !eliminatedIds.includes(opt.id)) handleAttack(opt.id, opt.isCorrect);
      } else if (isAnswered && e.key === 'Enter') {
        e.preventDefault();
        handleNextTurn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDefeated, currentCard, isAnswered, options, eliminatedIds, handleAttack, handleNextTurn, playWord]);

  const handleRetry = () => {
    setPlayerHp(PLAYER_MAX_HP);
    setBossHp(BOSS_MAX_HP);
    setEnergy(2);
    setSurgeActive(false);
    setEliminatedIds([]);
    setTurnIdx(0);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setWrongIds([]);
    setSelectedId(null);
    setSeed((s) => s + 1);
  };

  if (!currentCard) return null;

  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl border border-blue-400/35 bg-slate-950 text-white">
      {/* 60FPS Animated Boss Duel Arena */}
      <div className="p-3 sm:p-4 bg-slate-950 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onExit();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-white/15 text-xs font-bold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 撤退
          </button>

          <div className="flex items-center gap-2">
            {combo >= 2 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                <Flame className="w-3.5 h-3.5" /> 连击 x{combo}
              </span>
            )}
            <span className="px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400/50 text-purple-200 text-xs font-black">
              Step 4 / 4 · BOSS 决战 {isMistStealth ? '(盲听破隐中!)' : ''}
            </span>
          </div>
        </div>

        <DynamicBattleStage
          sceneImage={sceneImage}
          heroKind={heroGender === 'girl' ? 'hero_girl' : 'hero_boy'}
          enemyKind={enemyKind}
          heroName={heroName}
          enemyName={enemyName}
          heroHp={playerHp}
          heroMaxHp={PLAYER_MAX_HP}
          enemyHp={bossHp}
          enemyMaxHp={BOSS_MAX_HP}
          attackTick={attackTick}
          enemyAttackTick={enemyAttackTick}
          healTick={healTick}
          ultBurstText={ultBurstText}
          heroPortraitUrl={heroPortrait}
          floatingText={dmgBanner}
        />

        <div className="rounded-xl bg-slate-900/90 border border-purple-400/25 px-3.5 py-2 text-xs text-purple-100">
          <strong className="text-purple-300">{enemyName}：</strong>
          {wardenTaunt}
        </div>
      </div>

      {/* Hand + Active Skills */}
      <div className="p-4 sm:p-5 bg-slate-950 border-t border-blue-400/20 space-y-4">
        {isDefeated ? (
          <div className="py-10 text-center space-y-4">
            <h3 className="text-xl font-extrabold text-red-400">被黑雾考官击退了！</h3>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
            >
              <RotateCcw className="w-4 h-4" /> 复活再战 Boss
            </button>
          </div>
        ) : (
          <>
            <BattleSkillDock
              energy={energy}
              surgeActive={surgeActive}
              canEliminate={!isAnswered && eliminatedIds.length < 2}
              disabled={isAnswered || bossHp <= 0}
              onUseInsight={handleUseInsight}
              onUseSurge={handleUseSurge}
              onUseHeal={handleUseHeal}
              onUseItem={handleUseItem}
            />

            <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4">
              {isMistStealth ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
                      <Headphones className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-emerald-300">
                        【二阶段 · 迷雾隐身盲听突袭】
                      </div>
                      <div className="text-sm sm:text-base font-bold text-white mt-0.5">
                        {isAnswered
                          ? `${currentCard.word} ${currentCard.ipaUk}`
                          : '听英/澳发音，选出它的准确含义击破隐身！'}
                      </div>
                    </div>
                  </div>
                  <AudioButton
                    mp3Path={`./audio/words/${currentCard.id}_${accent}.mp3`}
                    text={currentCard.word}
                    accent={accent}
                    label="重播破隐"
                  />
                </div>
              ) : (
                <div>
                  <div className="text-xs font-bold text-blue-300 mb-1">
                    打出 Band {currentCard.band.toFixed(1)} 同义替换攻击卡升级基础词：
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="text-2xl font-black text-white">
                      “{currentCard.basicEquivalent}”
                    </span>
                    <span className="text-sm text-slate-300">
                      ({currentCard.pos} {currentCard.meaningZh})
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-slate-400">同义线索：</span>
                    {currentCard.synonymsIelts.map((syn) => (
                      <span
                        key={syn}
                        className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-blue-200 text-xs font-semibold"
                      >
                        {syn}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {options.map((opt, idx) => {
                const isElim = eliminatedIds.includes(opt.id);
                const isSel = selectedId === opt.id;
                let cls =
                  'bg-slate-900 border-slate-700 hover:border-blue-400 hover:bg-slate-800 text-white';

                if (isElim && !isAnswered) {
                  cls = 'bg-slate-950 border-slate-800 text-slate-600 line-through opacity-35 cursor-not-allowed';
                } else if (isAnswered) {
                  if (opt.isCorrect) {
                    cls = 'bg-emerald-950/90 border-emerald-400 text-emerald-100';
                  } else if (isSel && !opt.isCorrect) {
                    cls = 'bg-red-950/90 border-red-500 text-red-100';
                  } else {
                    cls = 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-60';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isAnswered || isElim}
                    onClick={() => handleAttack(opt.id, opt.isCorrect)}
                    className={`p-4 rounded-xl border-2 text-left transition-all active:scale-[0.98] flex items-center justify-between gap-2 ${cls}`}
                  >
                    <div>
                      <div className="text-base font-extrabold">{opt.label}</div>
                      {opt.sub && <div className="text-xs text-slate-400 mt-0.5">{opt.sub}</div>}
                    </div>
                    <span className="shrink-0">
                      {isAnswered && opt.isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                      {isAnswered && isSel && !opt.isCorrect && <XCircle className="w-5 h-5 text-red-400" />}
                      {!isAnswered && !isElim && (
                        <span className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-800 border border-slate-600 text-[11px] font-bold text-slate-300">
                          {idx + 1}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-700 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-base font-black text-amber-300">{currentCard.word}</span>
                    <span className="text-xs text-slate-400 ml-2">{currentCard.ipaUk}</span>
                  </div>
                  <AudioButton
                    mp3Path={`./audio/words/${currentCard.id}_${accent}.mp3`}
                    text={currentCard.word}
                    accent={accent}
                    compact
                  />
                </div>
                <p className="text-xs sm:text-sm text-slate-200">{currentCard.exampleEn}</p>
                <p className="text-xs text-blue-200/90">
                  <strong>考场避坑：</strong>
                  {currentCard.trapTipZh}
                </p>

                <button
                  type="button"
                  onClick={handleNextTurn}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>{bossHp <= 0 ? `${enemyName} 倒下了！领取传奇遗物` : '下一回合出牌'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
