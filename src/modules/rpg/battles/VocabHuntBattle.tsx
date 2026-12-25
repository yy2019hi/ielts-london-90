import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Flame,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Headphones,
  Sparkles,
  Keyboard,
  Delete,
} from 'lucide-react';
import { WORDS_75 } from '../../../data';
import {
  filterWordsByBook,
  useFullIeltsLexicon,
  type IeltsBookId,
} from '../../../data/lexiconLoader';
import { getWeaponById } from '../../../data/weapons';
import { getHeroPortrait, useGameStore } from '../../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../../engine/audio';
import { AudioButton } from '../../../components/AudioButton';
import { DynamicBattleStage } from '../../../components/DynamicBattleStage';
import { BattleSkillDock } from '../components/BattleSkillDock';
import type { WordCard } from '../../../types/ielts';
import type { ShopItemId } from '../../../types/rpg';
import type { SpriteKind } from '../../../engine/sprites';

export type VocabDrillMode = 'progressive' | 'meaning' | 'spelling' | 'synonym' | 'context';

interface VocabHuntBattleProps {
  biomeTitle: string;
  sceneImage: string;
  monsterKind: SpriteKind;
  monsterNameZh: string;
  topicFilter: string[] | 'ALL' | 'CUSTOM';
  bookFilter?: IeltsBookId;
  drillMode?: VocabDrillMode;
  onVictory: (summary: {
    correctCount: number;
    totalCount: number;
    coinsEarned: number;
    xpEarned: number;
    masteredWords: string[];
  }) => void;
  onExit: () => void;
}

type StageType = 'meaning' | 'spelling' | 'synonym' | 'context';

function pickStageForWord(reps: number, drillMode: VocabDrillMode): StageType {
  if (drillMode !== 'progressive') return drillMode;
  if (reps <= 0) return 'meaning';
  if (reps === 1) return 'spelling';
  if (reps === 2) return 'synonym';
  return 'context';
}

const STAGE_LABELS: Record<StageType, { title: string; badge: string; color: string }> = {
  meaning: { title: '1阶 · 听音认义破防', badge: '认义', color: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  spelling: { title: '2阶 · 听音拼写斩杀', badge: '拼写', color: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  synonym: { title: '3阶 · 同义替换暴击', badge: '同义', color: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
  context: { title: '4阶 · 学术语境绝杀', badge: '语境', color: 'bg-purple-500/20 text-purple-200 border-purple-400/40' },
};

export function VocabHuntBattle({
  biomeTitle,
  sceneImage,
  monsterKind,
  monsterNameZh,
  topicFilter,
  bookFilter = 'all',
  drillMode = 'progressive',
  onVictory,
  onExit,
}: VocabHuntBattleProps) {
  const { words: fullLexicon } = useFullIeltsLexicon();
  const {
    records,
    customWords,
    accent,
    muted,
    heroGender,
    heroName,
    equippedWeapon,
    relics,
    recordAnswer,
    useShopItem,
    recordWildHuntVictory,
  } = useGameStore();

  const weapon = getWeaponById(equippedWeapon);
  const heroPortrait = getHeroPortrait(heroGender);
  const [seed, setSeed] = useState(0);

  const activePool = useMemo<WordCard[]>(() => {
    const base = fullLexicon.length > 0 ? fullLexicon : WORDS_75;
    if (topicFilter === 'CUSTOM') {
      return customWords.length > 0 ? customWords : base;
    }
    const byBook = filterWordsByBook(base, bookFilter);
    const bookBase = byBook.length >= 4 ? byBook : base;
    if (topicFilter === 'ALL') {
      return bookFilter === 'all' ? [...customWords, ...bookBase] : bookBase;
    }
    const filtered = bookBase.filter((w) => topicFilter.includes(w.topic));
    return filtered.length >= 6 ? filtered : bookBase;
  }, [fullLexicon, customWords, topicFilter, bookFilter]);

  const deck = useMemo<WordCard[]>(() => {
    // Sample a fresh slice when pool is huge so every monster encounter feels varied!
    const candidates =
      activePool.length > 80 ? shuffleArray(activePool).slice(0, 80) : activePool;
    return pickSmartDeck(candidates, records, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, topicFilter, bookFilter, activePool.length]);

  const monsterMaxHp = 110;
  const [turnIdx, setTurnIdx] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [enemyHp, setEnemyHp] = useState(monsterMaxHp);
  const [energy, setEnergy] = useState(Math.min(3, 2 + weapon.startApBonus));
  const [surgeActive, setSurgeActive] = useState(false);
  const [eliminatedOpts, setEliminatedOpts] = useState<string[]>([]);

  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [spellingInput, setSpellingInput] = useState('');
  const [spellingEvaluated, setSpellingEvaluated] = useState<boolean | null>(null);

  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [masteredWords, setMasteredWords] = useState<string[]>([]);

  const [attackTick, setAttackTick] = useState(0);
  const [enemyAttackTick, setEnemyAttackTick] = useState(0);
  const [healTick, setHealTick] = useState(0);
  const [ultBurstText, setUltBurstText] = useState<string | null>(null);
  const [floatPop, setFloatPop] = useState<{ id: number; text: string; isBossHit: boolean } | null>(null);

  const currentWord = deck[turnIdx % deck.length];
  const currentReps = currentWord ? records[currentWord.id]?.reps ?? 0 : 0;
  const stage: StageType = useMemo(
    () => (currentWord ? pickStageForWord(currentReps, drillMode) : 'meaning'),
    // Lock stage for the current turn so answering doesn't flip the UI mid-turn
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [turnIdx, currentWord?.id, drillMode]
  );

  const isAnswered = stage === 'spelling' ? spellingEvaluated !== null : selectedChoice !== null;
  const isDefeated = playerHp <= 0;

  // Build choices for multiple-choice stages (meaning / synonym / context)
  const choiceData = useMemo<{
    answer: string;
    options: { id: string; label: string; sub?: string }[];
  }>(() => {
    if (!currentWord) return { answer: '', options: [] };
    const distractorSource = activePool.length >= 12 ? activePool : WORDS_75;
    const sampleOthers = (count: number) => {
      const picked: WordCard[] = [];
      const used = new Set<string>([currentWord.id, currentWord.word.toLowerCase()]);
      let guard = 0;
      while (picked.length < count && guard < 80) {
        guard++;
        const cand = distractorSource[Math.floor(Math.random() * distractorSource.length)];
        if (cand && !used.has(cand.id) && !used.has(cand.word.toLowerCase())) {
          used.add(cand.id);
          used.add(cand.word.toLowerCase());
          picked.push(cand);
        }
      }
      return picked;
    };

    if (stage === 'meaning') {
      const others = sampleOthers(3);
      return {
        answer: currentWord.id,
        options: shuffleArray([
          { id: currentWord.id, label: currentWord.meaningZh, sub: `${currentWord.pos} · ≈ ${currentWord.basicEquivalent}` },
          ...others.map((w) => ({ id: w.id, label: w.meaningZh, sub: `${w.pos} · ≈ ${w.basicEquivalent}` })),
        ]),
      };
    }

    const distractors =
      currentWord.distractors.length >= 3
        ? currentWord.distractors.slice(0, 3)
        : sampleOthers(3).map((w) => w.word);

    return {
      answer: currentWord.word,
      options: shuffleArray([
        { id: currentWord.word, label: currentWord.word },
        ...distractors.map((d) => ({ id: d, label: d })),
      ]),
    };
  }, [currentWord, stage, activePool]);

  // Letter tiles for mobile-friendly Spelling Forge
  const spellingLetters = useMemo(() => {
    if (!currentWord || stage !== 'spelling') return [];
    const chars = currentWord.word.toLowerCase().split('');
    const extraPool = 'aeiourstnlcdmp'.split('');
    const extras = shuffleArray(extraPool).slice(0, Math.min(3, Math.max(2, 12 - chars.length)));
    return shuffleArray([...chars, ...extras]);
  }, [currentWord, stage]);

  const hasLocalMp3 = Boolean(
    currentWord && (currentWord.hasLocalAudio || currentWord.id.startsWith('w_'))
  );

  const playCurrentAudio = useCallback(
    (rate = 1.0) => {
      if (!currentWord) return;
      playIeltsAudio({
        mp3Path: hasLocalMp3 ? `./audio/words/${currentWord.id}_${accent}.mp3` : undefined,
        text: currentWord.word,
        accent,
        rate,
      });
    },
    [currentWord, accent, hasLocalMp3]
  );

  // Auto-play pronunciation on entry for Meaning & Spelling stages
  useEffect(() => {
    if (currentWord && !isDefeated && (stage === 'meaning' || stage === 'spelling')) {
      playCurrentAudio(1.0);
    }
    return () => stopSpeaking();
  }, [turnIdx, stage, currentWord, isDefeated, playCurrentAudio]);

  const resolveAttackOutcome = useCallback(
    (isCorrect: boolean) => {
      if (!currentWord) return;
      setAnsweredCount((n) => n + 1);
      const nextCombo = isCorrect ? combo + 1 : 0;
      recordAnswer(currentWord.id, 'vocab', isCorrect, nextCombo >= 3);

      if (isCorrect) {
        const hasMonocle = relics.includes('relic_monocle');
        const doubleHit = Math.random() < weapon.doubleStrikeChance;
        const base = weapon.baseDamage + (stage === 'spelling' ? 8 : 0);
        const mult =
          (surgeActive ? 2.0 : nextCombo >= 3 ? 1.35 : 1.0) *
          (1 + weapon.critBonus) *
          (hasMonocle ? 1.15 : 1) *
          (doubleHit ? 1.5 : 1);
        const dmg = Math.round(base * mult);
        const nextEnemy = Math.max(0, enemyHp - dmg);

        setEnemyHp(nextEnemy);
        setSurgeActive(false);
        setEnergy((e) => Math.min(3, e + 1));
        setCombo(nextCombo);
        setCorrectCount((c) => c + 1);
        setMasteredWords((prev) => (prev.includes(currentWord.word) ? prev : [...prev, currentWord.word]));

        setAttackTick((t) => t + 1);
        if (surgeActive || doubleHit) {
          setUltBurstText(
            doubleHit ? `${weapon.nameZh} · 二连星轨斩!!` : `${weapon.nameZh} · 2.0x 暴击!!`
          );
          setTimeout(() => setUltBurstText(null), 850);
        }
        setFloatPop({
          id: Date.now(),
          text: doubleHit ? `-${dmg} 二连斩!!` : `-${dmg} 斩杀!`,
          isBossHit: true,
        });
        playSfx(surgeActive || doubleHit || nextCombo >= 3 ? 'combo' : 'correct', muted);
      } else {
        setPlayerHp((hp) => Math.max(0, hp - 18));
        setSurgeActive(false);
        setCombo(0);
        setEnemyAttackTick((t) => t + 1);
        setFloatPop({ id: Date.now(), text: '-18 遭到反噬!', isBossHit: false });
        playSfx('wrong', muted);
      }
    },
    [currentWord, combo, recordAnswer, relics, weapon, stage, surgeActive, enemyHp, muted]
  );

  const handleSelectOption = useCallback(
    (optId: string) => {
      if (isAnswered || isDefeated) return;
      setSelectedChoice(optId);
      resolveAttackOutcome(optId === choiceData.answer);
      if (stage === 'synonym' || stage === 'context') {
        playCurrentAudio(1.0);
      }
    },
    [isAnswered, isDefeated, resolveAttackOutcome, choiceData.answer, stage, playCurrentAudio]
  );

  const handleSubmitSpelling = useCallback(() => {
    if (isAnswered || isDefeated || !currentWord) return;
    const cleaned = spellingInput.trim().toLowerCase();
    if (!cleaned) return;
    const ok = cleaned === currentWord.word.toLowerCase();
    setSpellingEvaluated(ok);
    resolveAttackOutcome(ok);
  }, [isAnswered, isDefeated, currentWord, spellingInput, resolveAttackOutcome]);

  const handleNext = useCallback(() => {
    stopSpeaking();
    if (enemyHp <= 0) {
      const goldMult = 1 + weapon.goldBonus;
      const coinsEarned = Math.round((correctCount * 9 + 25) * goldMult);
      const xpEarned = correctCount * 16 + 35;
      recordWildHuntVictory(coinsEarned, xpEarned);
      playSfx('complete', muted);
      onVictory({
        correctCount,
        totalCount: Math.max(1, answeredCount),
        coinsEarned,
        xpEarned,
        masteredWords,
      });
      return;
    }
    setTurnIdx((t) => t + 1);
    setSelectedChoice(null);
    setSpellingInput('');
    setSpellingEvaluated(null);
    setEliminatedOpts([]);
  }, [
    enemyHp,
    weapon.goldBonus,
    correctCount,
    recordWildHuntVictory,
    muted,
    onVictory,
    answeredCount,
    masteredWords,
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isDefeated || !currentWord) return;
      if (stage === 'spelling' && !isAnswered) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSubmitSpelling();
        }
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        playCurrentAudio(1.0);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        playCurrentAudio(0.78);
      } else if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = choiceData.options[Number(e.key) - 1];
        if (opt && !eliminatedOpts.includes(opt.id)) handleSelectOption(opt.id);
      } else if (isAnswered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isDefeated,
    currentWord,
    stage,
    isAnswered,
    handleSubmitSpelling,
    playCurrentAudio,
    choiceData.options,
    eliminatedOpts,
    handleSelectOption,
    handleNext,
  ]);

  const eliminateTwoOrHintSpelling = () => {
    if (!currentWord) return false;
    if (stage === 'spelling') {
      const target = currentWord.word.toLowerCase();
      const revealLen = Math.min(target.length - 1, Math.max(3, Math.ceil(target.length * 0.55)));
      setSpellingInput(target.slice(0, revealLen));
      return true;
    }
    const wrongs = choiceData.options.filter(
      (o) => o.id !== choiceData.answer && !eliminatedOpts.includes(o.id)
    );
    if (wrongs.length === 0) return false;
    setEliminatedOpts((prev) => [...prev, ...shuffleArray(wrongs).slice(0, 2).map((w) => w.id)]);
    return true;
  };

  const handleUseItem = (itemId: ShopItemId) => {
    if (itemId === 'potion_flatwhite') {
      if (!useShopItem('potion_flatwhite')) return;
      setPlayerHp((hp) => Math.min(100, hp + 45));
      setHealTick((t) => t + 1);
      playSfx('correct', muted);
    } else if (itemId === 'watch_slow') {
      if (!eliminateTwoOrHintSpelling() || !useShopItem('watch_slow')) return;
      playSfx('correct', muted);
    } else if (itemId === 'ink_breaker') {
      if (!useShopItem('ink_breaker')) return;
      const next = Math.max(0, enemyHp - 30);
      setEnemyHp(next);
      setAttackTick((t) => t + 1);
      setUltBurstText('破盾圣墨 · TRUE STRIKE!!');
      setTimeout(() => setUltBurstText(null), 850);
      setFloatPop({ id: Date.now(), text: '-30 圣墨真伤!', isBossHit: true });
      playSfx('combo', muted);
      if (next <= 0 && currentWord) {
        if (stage === 'spelling') setSpellingEvaluated(true);
        else setSelectedChoice(choiceData.answer);
      }
    }
  };

  const handleRetry = () => {
    setPlayerHp(100);
    setEnemyHp(monsterMaxHp);
    setEnergy(Math.min(3, 2 + weapon.startApBonus));
    setSurgeActive(false);
    setTurnIdx(0);
    setSelectedChoice(null);
    setSpellingInput('');
    setSpellingEvaluated(null);
    setEliminatedOpts([]);
    setCombo(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setSeed((s) => s + 1);
  };

  if (!currentWord) return null;

  // Build masked context sentence for Stage 4
  const contextSentence = currentWord.exampleEn.replace(
    new RegExp(`\\b${currentWord.word}\\w*`, 'i'),
    '_______'
  );
  const stageMeta = STAGE_LABELS[stage];

  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl border border-amber-400/35 bg-slate-950 text-white">
      {/* Top 60FPS Animated Battle Arena */}
      <div className="p-3 sm:p-4 bg-slate-950 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onExit();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-white/15 text-xs font-bold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 返回野外地图
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {combo >= 2 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                <Flame className="w-3.5 h-3.5" /> x{combo}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-amber-400/35 text-amber-200 text-xs font-bold">
              ⚔️ {weapon.nameZh} (攻 {weapon.baseDamage})
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300 text-xs font-bold">
              {biomeTitle}
            </span>
          </div>
        </div>

        <DynamicBattleStage
          sceneImage={sceneImage}
          heroKind={heroGender === 'girl' ? 'hero_girl' : 'hero_boy'}
          enemyKind={monsterKind}
          heroName={heroName}
          enemyName={monsterNameZh}
          heroHp={playerHp}
          heroMaxHp={100}
          enemyHp={enemyHp}
          enemyMaxHp={monsterMaxHp}
          attackTick={attackTick}
          enemyAttackTick={enemyAttackTick}
          healTick={healTick}
          ultBurstText={ultBurstText}
          heroPortraitUrl={heroPortrait}
          floatingText={floatPop}
        />
      </div>

      {/* 4-Stage Vocab Hunting Deck */}
      <div className="p-4 sm:p-5 bg-slate-950 border-t border-amber-400/20 space-y-4">
        {isDefeated ? (
          <div className="py-8 text-center space-y-4">
            <h3 className="text-xl font-black text-red-400">野外刷词战败！</h3>
            <p className="text-sm text-slate-300">错词已存入红色诅咒祭坛，升级武器或补血再战！</p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 text-slate-950 font-black text-sm"
            >
              <RotateCcw className="w-4 h-4" /> 重新刷怪
            </button>
          </div>
        ) : (
          <>
            <BattleSkillDock
              energy={energy}
              surgeActive={surgeActive}
              canEliminate={!isAnswered && (stage === 'spelling' || eliminatedOpts.length < 2)}
              disabled={isAnswered || enemyHp <= 0}
              onUseInsight={() => {
                if (energy < 1 || !eliminateTwoOrHintSpelling()) return;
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

            {/* Stage Prompt Panel */}
            <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-full border text-xs font-extrabold ${stageMeta.color}`}>
                  {stageMeta.title} · Band {currentWord.band.toFixed(1)}
                </span>
                <AudioButton
                  mp3Path={
                    hasLocalMp3
                      ? `./audio/words/${currentWord.id}_${accent}.mp3`
                      : undefined
                  }
                  text={currentWord.word}
                  accent={accent}
                  label={accent === 'au' ? '澳音' : '英音'}
                  compact
                />
              </div>

              {stage === 'meaning' && (
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-amber-300">
                    {currentWord.word}{' '}
                    <span className="text-sm font-normal text-slate-400">{currentWord.ipaUk}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    听发音并选出该词在雅思学术场景中的准确含义：
                  </p>
                </div>
              )}

              {stage === 'spelling' && (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Headphones className="w-5 h-5 text-emerald-400 shrink-0 mt-1" />
                    <div>
                      <div className="text-base sm:text-lg font-extrabold text-white">
                        {currentWord.pos} {currentWord.meaningZh}
                        <span className="text-sm font-normal text-amber-300 ml-2">
                          (≈ {currentWord.basicEquivalent})
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        听英/澳发音拼出完整单词（首字母提示：{currentWord.word[0].toUpperCase()}... 共 {currentWord.word.length} 个字母）
                      </p>
                    </div>
                  </div>

                  {/* PC Direct Keyboard Input + Submit */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Keyboard className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        disabled={isAnswered}
                        value={spellingInput}
                        onChange={(e) => setSpellingInput(e.target.value)}
                        placeholder="键盘输入或点击下方字母块拼写..."
                        autoComplete="off"
                        className="w-full pl-9 pr-9 py-3 rounded-xl bg-slate-950 border-2 border-emerald-400/50 focus:border-amber-400 focus:outline-none text-base font-black tracking-wider text-white"
                      />
                      {spellingInput && !isAnswered && (
                        <button
                          type="button"
                          onClick={() => setSpellingInput((s) => s.slice(0, -1))}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                          title="退格"
                        >
                          <Delete className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {!isAnswered && (
                      <button
                        type="button"
                        onClick={handleSubmitSpelling}
                        className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shrink-0"
                      >
                        拼写斩杀!
                      </button>
                    )}
                  </div>

                  {/* Mobile-Friendly Tap Letter Tiles */}
                  {!isAnswered && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {spellingLetters.map((ch, idx) => (
                        <button
                          key={`${ch}-${idx}`}
                          type="button"
                          onClick={() => setSpellingInput((s) => s + ch)}
                          className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-slate-600 font-black text-sm uppercase transition-colors active:scale-90"
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  )}

                  {isAnswered && (
                    <div
                      className={`p-3 rounded-xl border text-sm font-bold ${
                        spellingEvaluated
                          ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                          : 'bg-red-950/80 border-red-500 text-red-200'
                      }`}
                    >
                      {spellingEvaluated
                        ? `✓ 完美拼写：${currentWord.word}！`
                        : `✗ 你的拼写 "${spellingInput}" 有误，正确拼写为：${currentWord.word}`}
                    </div>
                  )}
                </div>
              )}

              {stage === 'synonym' && (
                <div>
                  <p className="text-xs text-amber-300 font-bold mb-1">
                    将低分基础表达升级为 Band {currentWord.band.toFixed(1)} 同义词：
                  </p>
                  <div className="text-2xl font-black text-white">
                    “{currentWord.basicEquivalent}”{' '}
                    <span className="text-sm font-normal text-slate-300">
                      ({currentWord.pos} {currentWord.meaningZh})
                    </span>
                  </div>
                </div>
              )}

              {stage === 'context' && (
                <div>
                  <p className="text-xs text-purple-300 font-bold mb-1">
                    学术语境精准填空（Band {currentWord.band.toFixed(1)}）：
                  </p>
                  <p className="text-base sm:text-lg font-serif text-white leading-relaxed">
                    {contextSentence}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{currentWord.exampleZh}</p>
                </div>
              )}
            </div>

            {/* Multiple-Choice Cards for Stages 1, 3, 4 */}
            {stage !== 'spelling' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {choiceData.options.map((opt, idx) => {
                  const isElim = eliminatedOpts.includes(opt.id);
                  const isRight = opt.id === choiceData.answer;
                  const isSel = selectedChoice === opt.id;

                  let cls =
                    'bg-slate-900 border-slate-700 hover:border-amber-400 hover:bg-slate-800 text-white';
                  if (isElim && !isAnswered) {
                    cls = 'bg-slate-950 border-slate-800 text-slate-600 line-through opacity-35 cursor-not-allowed';
                  } else if (isAnswered) {
                    if (isRight) cls = 'bg-emerald-950/90 border-emerald-400 text-emerald-100';
                    else if (isSel && !isRight) cls = 'bg-red-950/90 border-red-500 text-red-100';
                    else cls = 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-60';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isAnswered || isElim}
                      onClick={() => handleSelectOption(opt.id)}
                      className={`p-3.5 sm:p-4 rounded-xl border-2 text-left transition-all active:scale-[0.98] flex items-center justify-between gap-2 ${cls}`}
                    >
                      <div>
                        <div className="text-sm sm:text-base font-extrabold">{opt.label}</div>
                        {opt.sub && <div className="text-xs text-slate-400 mt-0.5">{opt.sub}</div>}
                      </div>
                      <span className="shrink-0">
                        {isAnswered && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                        {isAnswered && isSel && !isRight && <XCircle className="w-5 h-5 text-red-400" />}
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
            )}

            {/* Answer Breakdown + Next Attack */}
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-700 space-y-2.5"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span className="font-black text-amber-300 text-sm">
                    {currentWord.word} {currentWord.ipaUk}
                  </span>
                  <span className="text-slate-300">
                    {currentWord.pos} {currentWord.meaningZh}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-serif text-slate-200">{currentWord.exampleEn}</p>
                <p className="text-xs text-blue-200/90">
                  <strong>记忆避坑：</strong>
                  {currentWord.trapTipZh}
                </p>

                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>{enemyHp <= 0 ? '魔物已斩杀！收取词魂与金币' : '继续追击下一词'}</span>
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
