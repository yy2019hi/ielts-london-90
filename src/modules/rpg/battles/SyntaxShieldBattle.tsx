import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Heart,
  Shield,
  ShieldOff,
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
  GitBranch,
} from 'lucide-react';
import { GRAMMAR_75 } from '../../../data';
import { getHeroPortrait, useGameStore } from '../../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../../engine/audio';
import { AudioButton } from '../../../components/AudioButton';
import { DynamicBattleStage } from '../../../components/DynamicBattleStage';
import { BattleSkillDock } from '../components/BattleSkillDock';
import type { GrammarCard } from '../../../types/ielts';
import type { ShopItemId } from '../../../types/rpg';
import type { SpriteKind } from '../../../engine/sprites';
import type { BattleResult } from './CafeRushBattle';

interface SyntaxShieldBattleProps {
  preferredIds?: string[];
  sceneImage?: string;
  enemyKind?: SpriteKind;
  enemyName?: string;
  grammarPool?: GrammarCard[];
  onFinish: (result: BattleResult) => void;
  onExit: () => void;
}

const TOTAL_SHIELDS = 5;

export function SyntaxShieldBattle({
  preferredIds,
  sceneImage = './art/scene_spire.jpg',
  enemyKind = 'warden',
  enemyName = '紫金语法巨像',
  grammarPool,
  onFinish,
  onExit,
}: SyntaxShieldBattleProps) {
  const { records, accent, muted, heroGender, heroName, recordAnswer, useShopItem } = useGameStore();
  const [seed, setSeed] = useState(0);

  const sourcePool = grammarPool && grammarPool.length >= 5 ? grammarPool : GRAMMAR_75;

  const deck = useMemo<GrammarCard[]>(() => {
    if (preferredIds && preferredIds.length > 0) {
      const pref = preferredIds
        .map((id) => sourcePool.find((g) => g.id === id))
        .filter((g): g is GrammarCard => Boolean(g));
      const rest = pickSmartDeck(
        sourcePool.filter((g) => !preferredIds.includes(g.id)),
        records,
        6
      );
      return [...shuffleArray(pref), ...rest];
    }
    return pickSmartDeck(sourcePool, records, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, sourcePool]);

  const [turnIdx, setTurnIdx] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [shieldsLeft, setShieldsLeft] = useState(TOTAL_SHIELDS);
  const [energy, setEnergy] = useState(2);
  const [surgeActive, setSurgeActive] = useState(false);
  const [eliminatedOpts, setEliminatedOpts] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [purifiedIds, setPurifiedIds] = useState<string[]>([]);
  const [attackTick, setAttackTick] = useState(0);
  const [enemyAttackTick, setEnemyAttackTick] = useState(0);
  const [healTick, setHealTick] = useState(0);
  const [ultBurstText, setUltBurstText] = useState<string | null>(null);
  const [floatingPop, setFloatingPop] = useState<{ id: number; text: string; isBossHit: boolean } | null>(null);

  const current = deck[turnIdx % deck.length];
  const options = useMemo(
    () => (current ? shuffleArray([current.answer, ...current.distractors]) : []),
    [current]
  );

  const isAnswered = selected !== null;
  const isDefeated = playerHp <= 0;
  const heroPortrait = getHeroPortrait(heroGender);

  useEffect(() => () => stopSpeaking(), []);

  const eliminateTwo = () => {
    if (!current) return false;
    const wrongs = options.filter((o) => o !== current.answer && !eliminatedOpts.includes(o));
    if (wrongs.length === 0) return false;
    setEliminatedOpts((prev) => [...prev, ...shuffleArray(wrongs).slice(0, 2)]);
    return true;
  };

  const handleUseItem = (itemId: ShopItemId) => {
    if (itemId === 'potion_flatwhite') {
      if (!useShopItem('potion_flatwhite')) return;
      setPlayerHp((hp) => Math.min(100, hp + 45));
      setHealTick((t) => t + 1);
      playSfx('correct', muted);
    } else if (itemId === 'watch_slow') {
      if (!eliminateTwo() || !useShopItem('watch_slow')) return;
      playSfx('correct', muted);
    } else if (itemId === 'ink_breaker') {
      if (!useShopItem('ink_breaker')) return;
      const nextShields = Math.max(0, shieldsLeft - 1);
      setShieldsLeft(nextShields);
      setAttackTick((t) => t + 1);
      setUltBurstText('破盾圣墨 · 护盾粉碎!!');
      setTimeout(() => setUltBurstText(null), 850);
      setFloatingPop({ id: Date.now(), text: '-1 法阵碎裂!', isBossHit: true });
      playSfx('combo', muted);
      if (nextShields <= 0 && current) {
        setSelected(current.answer);
      }
    }
  };

  const handleCast = useCallback(
    (choice: string) => {
      if (isAnswered || !current || isDefeated) return;
      setSelected(choice);
      setAnsweredCount((n) => n + 1);

      const isCorrect = choice === current.answer;
      const nextCombo = isCorrect ? combo + 1 : 0;
      const outcome = recordAnswer(current.id, 'grammar', isCorrect, nextCombo >= 3);

      if (isCorrect) {
        const breakCount = surgeActive ? 2 : 1;
        setShieldsLeft((s) => Math.max(0, s - breakCount));
        setSurgeActive(false);
        setEnergy((e) => Math.min(3, e + 1));
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setCorrectCount((c) => c + 1);
        if (outcome.justPurified) setPurifiedIds((p) => [...p, current.id]);
        setAttackTick((t) => t + 1);
        if (surgeActive) {
          setUltBurstText('双倍破盾斩 · -2 法阵!!');
          setTimeout(() => setUltBurstText(null), 850);
        }
        setFloatingPop({
          id: Date.now(),
          text: surgeActive ? '-2 法阵暴碎!!' : '-1 法阵碎裂!',
          isBossHit: true,
        });
        playSfx(surgeActive || nextCombo >= 3 ? 'combo' : 'correct', muted);
      } else {
        setPlayerHp((hp) => Math.max(0, hp - 25));
        setEnemyAttackTick((t) => t + 1);
        setFloatingPop({ id: Date.now(), text: '-25 法阵反噬!', isBossHit: false });
        setSurgeActive(false);
        setCombo(0);
        setWrongIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
        playSfx('wrong', muted);
      }
    },
    [isAnswered, current, isDefeated, combo, recordAnswer, surgeActive, muted]
  );

  const handleNext = useCallback(() => {
    stopSpeaking();
    if (shieldsLeft <= 0) {
      playSfx('complete', muted);
      onFinish({
        victory: true,
        correctCount,
        totalCount: Math.max(1, answeredCount),
        maxCombo,
        coinsEarned: correctCount * 10 + maxCombo * 5,
        xpEarned: correctCount * 20 + maxCombo * 6,
        wrongIds,
        purifiedIds,
      });
      return;
    }
    setTurnIdx((t) => t + 1);
    setSelected(null);
    setEliminatedOpts([]);
  }, [shieldsLeft, muted, onFinish, correctCount, answeredCount, maxCombo, wrongIds, purifiedIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isDefeated || !current) return;
      if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = options[Number(e.key) - 1];
        if (opt && !eliminatedOpts.includes(opt)) handleCast(opt);
      } else if (isAnswered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      } else if (isAnswered && e.key === ' ') {
        e.preventDefault();
        playIeltsAudio({ text: current.sentence, accent });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDefeated, current, isAnswered, options, eliminatedOpts, handleCast, handleNext, accent]);

  const handleRetry = () => {
    setPlayerHp(100);
    setShieldsLeft(TOTAL_SHIELDS);
    setEnergy(2);
    setSurgeActive(false);
    setEliminatedOpts([]);
    setTurnIdx(0);
    setSelected(null);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setWrongIds([]);
    setSeed((s) => s + 1);
  };

  if (!current) return null;
  const parts = current.blankQuestion.split('___');

  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl border border-purple-400/35 bg-slate-950 text-white">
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
            <ArrowLeft className="w-3.5 h-3.5" /> 撤回地图
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400/50 text-purple-200 text-xs font-black">
            <Heart className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
            剩余紫色法阵护盾：{shieldsLeft} / {TOTAL_SHIELDS}
          </span>
        </div>

        <DynamicBattleStage
          sceneImage={sceneImage}
          heroKind={heroGender === 'girl' ? 'hero_girl' : 'hero_boy'}
          enemyKind={enemyKind}
          heroName={heroName}
          enemyName={enemyName}
          heroHp={playerHp}
          heroMaxHp={100}
          enemyHp={shieldsLeft}
          enemyMaxHp={TOTAL_SHIELDS}
          shieldCount={shieldsLeft}
          attackTick={attackTick}
          enemyAttackTick={enemyAttackTick}
          healTick={healTick}
          ultBurstText={ultBurstText}
          heroPortraitUrl={heroPortrait}
          floatingText={floatingPop}
        />

        <div className="flex items-center gap-2">
          {Array.from({ length: TOTAL_SHIELDS }).map((_, i) => {
            const intact = i < shieldsLeft;
            return (
              <div
                key={i}
                className={`flex-1 h-7 rounded-xl border flex items-center justify-center transition-all ${
                  intact
                    ? 'bg-purple-500/30 border-purple-300 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,0.45)]'
                    : 'bg-slate-900/60 border-slate-700 text-slate-600'
                }`}
              >
                {intact ? <Shield className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4 sm:p-5 bg-slate-950 border-t border-purple-400/25 space-y-4">
        {isDefeated ? (
          <div className="py-10 text-center space-y-4">
            <h3 className="text-xl font-extrabold text-red-400">被长难句法阵反噬了！</h3>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-sm"
            >
              <RotateCcw className="w-4 h-4" /> 重整旗鼓破盾
            </button>
          </div>
        ) : (
          <>
            <BattleSkillDock
              energy={energy}
              surgeActive={surgeActive}
              canEliminate={!isAnswered && eliminatedOpts.length < 2}
              disabled={isAnswered || shieldsLeft <= 0}
              onUseInsight={() => {
                if (energy < 1 || !eliminateTwo()) return;
                setEnergy((e) => e - 1);
                playSfx('correct', muted);
              }}
              onUseSurge={() => {
                if (energy < 2 || surgeActive) return;
                setEnergy((e) => e - 2);
                setSurgeActive(true);
                playSfx('combo', muted);
              }}
              onUseHeal={() => {
                if (energy < 2) return;
                setEnergy((e) => e - 2);
                setPlayerHp((hp) => Math.min(100, hp + 30));
                setHealTick((t) => t + 1);
                playSfx('correct', muted);
              }}
              onUseItem={handleUseItem}
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-200 text-xs font-bold">
                  <GitBranch className="w-3.5 h-3.5" />
                  法阵结构：{current.tag} · Band {current.band.toFixed(1)}
                </span>

                <div className="p-5 rounded-2xl bg-slate-900 border border-purple-400/35 text-lg sm:text-xl leading-relaxed font-serif text-purple-50 shadow-inner">
                  {parts[0]}
                  <span
                    className={`inline-block mx-1.5 px-3 py-0.5 rounded-lg font-sans font-black border-2 ${
                      !isAnswered
                        ? 'bg-purple-500/25 border-dashed border-purple-300 text-purple-200'
                        : 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    }`}
                  >
                    {isAnswered ? current.answer : '______'}
                  </span>
                  {parts[1]}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {options.map((opt, idx) => {
                    const isElim = eliminatedOpts.includes(opt);
                    const isCorrect = opt === current.answer;
                    const isSel = selected === opt;
                    let cls =
                      'bg-slate-900 border-slate-700 hover:border-purple-400 hover:bg-slate-800 text-white';

                    if (isElim && !isAnswered) {
                      cls = 'bg-slate-950 border-slate-800 text-slate-600 line-through opacity-35 cursor-not-allowed';
                    } else if (isAnswered) {
                      if (isCorrect) {
                        cls = 'bg-emerald-950/90 border-emerald-400 text-emerald-100';
                      } else if (isSel && !isCorrect) {
                        cls = 'bg-red-950/90 border-red-500 text-red-100';
                      } else {
                        cls = 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-60';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isAnswered || isElim}
                        onClick={() => handleCast(opt)}
                        className={`p-4 rounded-xl border-2 font-extrabold text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${cls}`}
                      >
                        <span>{opt}</span>
                        <span className="shrink-0">
                          {isAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                          {isAnswered && isSel && !isCorrect && <XCircle className="w-5 h-5 text-red-400" />}
                          {!isAnswered && !isElim && (
                            <span className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-800 border border-slate-600 text-[11px] text-slate-300">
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
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-slate-900 border border-purple-400/35 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                        <Sparkles className="w-4 h-4" />
                        法阵碎裂 · 长难句主干提纯
                      </span>
                      <AudioButton
                        text={current.sentence}
                        accent={accent}
                        label="朗读全句"
                        compact
                        showSlow={false}
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-purple-950/70 border border-purple-400/30 text-sm font-bold text-purple-100">
                      {current.coreClause}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300">{current.tipZh}</p>

                    <button
                      type="button"
                      onClick={handleNext}
                      className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 hover:from-purple-400 hover:to-fuchsia-400 text-white font-black text-sm inline-flex items-center justify-center gap-2"
                    >
                      <span>{shieldsLeft <= 0 ? `全法阵击碎！击败 ${enemyName} 领取遗物` : '击碎下一层法阵'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
}
