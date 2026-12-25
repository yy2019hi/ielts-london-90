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
} from 'lucide-react';
import { COLLOCATIONS_75, GRAMMAR_75, LISTENING_75, WORDS_75 } from '../../../data';
import { getWorldIeltsBundle } from '../../../data/world_specific_ielts';
import { getHeroPortrait, useGameStore } from '../../../store/useGameStore';
import { pickSmartDeck, shuffleArray } from '../../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../../engine/audio';
import { AudioButton } from '../../../components/AudioButton';
import { DynamicBattleStage } from '../../../components/DynamicBattleStage';
import { BattleSkillDock } from '../components/BattleSkillDock';
import type { SkillDomain } from '../../../types/ielts';
import type { ShopItemId, WorldId } from '../../../types/rpg';
import type { BattleResult } from './CafeRushBattle';

interface MinionEncounterBattleProps {
  titleBadge: string;
  sceneImage: string;
  worldId?: WorldId;
  enemyId: 'gremlin' | 'wraith';
  enemyNameZh: string;
  enemyNameEn: string;
  enemyMaxHp: number;
  tauntEn: string;
  tauntZh: string;
  domain: SkillDomain;
  preferredIds?: string[];
  onFinish: (result: BattleResult) => void;
  onExit: () => void;
}

interface UnifiedQuestion {
  id: string;
  domain: SkillDomain;
  band: number;
  tag: string;
  promptEn: string;
  promptZh: string;
  audioText?: string;
  mp3Path?: string;
  audioAccent?: 'uk' | 'au';
  isAudioChallenge?: boolean;
  answer: string;
  options: string[];
  explainZh: string;
}

function buildEncounterDeck(
  domain: SkillDomain,
  records: ReturnType<typeof useGameStore.getState>['records'],
  accent: 'uk' | 'au',
  preferredIds?: string[],
  worldId?: WorldId
): UnifiedQuestion[] {
  const bundle = getWorldIeltsBundle(worldId, {
    collocations: COLLOCATIONS_75,
    grammar: GRAMMAR_75,
    listening: LISTENING_75,
  });

  const prioritize = <T extends { id: string }>(pool: T[], count: number): T[] => {
    if (preferredIds && preferredIds.length > 0) {
      const pref = preferredIds
        .map((id) => pool.find((x) => x.id === id))
        .filter((x): x is T => Boolean(x));
      const rest = pickSmartDeck(
        pool.filter((x) => !preferredIds.includes(x.id)),
        records,
        Math.max(0, count - pref.length)
      );
      return shuffleArray([...pref, ...rest]).slice(0, count);
    }
    return pickSmartDeck(pool, records, count);
  };

  if (domain === 'vocab') {
    return prioritize(WORDS_75, 8).map((w) => ({
      id: w.id,
      domain: 'vocab',
      band: w.band,
      tag: `同义替换 · ${w.topic}`,
      promptEn: `Upgrade "${w.basicEquivalent}" (≈ ${w.synonymsIelts.slice(0, 2).join(' / ')})`,
      promptZh: `选出「${w.meaningZh}」对应的 Band ${w.band.toFixed(1)} 学术替换词`,
      audioText: w.word,
      mp3Path: `./audio/words/${w.id}_${accent}.mp3`,
      audioAccent: accent,
      answer: w.word,
      options: shuffleArray([w.word, ...w.distractors.slice(0, 3)]),
      explainZh: `${w.word} ${w.ipaUk}：${w.exampleEn}｜避坑：${w.trapTipZh}`,
    }));
  }

  if (domain === 'colloc') {
    const picked = prioritize(bundle.collocations, 8);
    return picked.map((c) => {
      const others = shuffleArray(bundle.collocations.filter((x) => x.id !== c.id))
        .slice(0, 3)
        .map((x) => x.right);
      return {
        id: c.id,
        domain: 'colloc',
        band: c.band,
        tag: `地道搭配 · ${c.topic}`,
        promptEn: `${c.left} + _______`,
        promptZh: `凑出「${c.meaningZh}」（替代中式 "${c.basicEquivalent}"）`,
        audioText: c.fullPhrase,
        mp3Path: `./audio/colloc/${c.id}.mp3`,
        audioAccent: 'uk',
        answer: c.right,
        options: shuffleArray([c.right, ...others]),
        explainZh: `${c.fullPhrase} — ${c.exampleEn} (${c.exampleZh})`,
      };
    });
  }

  if (domain === 'grammar') {
    return prioritize(bundle.grammar, 6).map((g) => ({
      id: g.id,
      domain: 'grammar',
      band: g.band,
      tag: g.tag,
      promptEn: g.blankQuestion,
      promptZh: `主干目标：${g.coreClause}`,
      audioText: g.sentence,
      audioAccent: accent,
      answer: g.answer,
      options: shuffleArray([g.answer, ...g.distractors.slice(0, 3)]),
      explainZh: `${g.tipZh}｜完整句：${g.sentence}`,
    }));
  }

  return prioritize(bundle.listening, 4).map((l) => ({
    id: l.id,
    domain: 'listening',
    band: l.band,
    tag: `IELTS Part ${l.part} · ${l.accent === 'au' ? 'AU 澳音' : 'UK 英音'}`,
    promptEn: l.questionEn,
    promptZh: l.questionZh,
    audioText: l.audioScript,
    mp3Path: `./audio/listening/${l.id}.mp3`,
    audioAccent: l.accent,
    isAudioChallenge: true,
    answer: l.answer,
    options: shuffleArray([l.answer, ...l.distractors.slice(0, 3)]),
    explainZh: `同义密码：${l.paraphraseNoteZh}｜避坑：${l.trapNoteZh}`,
  }));
}

export function MinionEncounterBattle({
  titleBadge,
  sceneImage,
  worldId,
  enemyId,
  enemyNameZh,
  enemyNameEn,
  enemyMaxHp,
  tauntEn,
  tauntZh,
  domain,
  preferredIds,
  onFinish,
  onExit,
}: MinionEncounterBattleProps) {
  const {
    records,
    accent,
    muted,
    heroGender,
    heroName,
    relics,
    recordAnswer,
    useShopItem,
  } = useGameStore();

  const [seed, setSeed] = useState(0);
  const deck = useMemo(
    () => buildEncounterDeck(domain, records, accent, preferredIds, worldId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed, domain, worldId]
  );

  const [turnIdx, setTurnIdx] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [enemyHp, setEnemyHp] = useState(enemyMaxHp);
  const [energy, setEnergy] = useState(2);
  const [surgeActive, setSurgeActive] = useState(false);
  const [eliminatedOpts, setEliminatedOpts] = useState<string[]>([]);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);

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
  const [floatPop, setFloatPop] = useState<{ id: number; text: string; good: boolean } | null>(null);
  const [statusLog, setStatusLog] = useState(`${tauntEn} (${tauntZh})`);

  const current = deck[turnIdx % deck.length];
  const isAnswered = selectedOpt !== null;
  const isDefeated = playerHp <= 0;
  const isEnemyDead = enemyHp <= 0;

  const heroPortrait = getHeroPortrait(heroGender);
  const hasMonocle = relics.includes('relic_monocle');

  const triggerPop = (text: string, good: boolean) => {
    setFloatPop({ id: Date.now(), text, good });
  };

  useEffect(() => {
    if (current?.isAudioChallenge && !isDefeated && !isEnemyDead) {
      playIeltsAudio({
        mp3Path: current.mp3Path,
        text: current.audioText ?? '',
        accent: current.audioAccent ?? accent,
      });
    }
    return () => stopSpeaking();
  }, [turnIdx, current, isDefeated, isEnemyDead, accent]);

  const eliminateTwoWrongs = useCallback(() => {
    if (!current || isAnswered) return false;
    const wrongChoices = current.options.filter(
      (o) => o !== current.answer && !eliminatedOpts.includes(o)
    );
    if (wrongChoices.length === 0) return false;
    const toRemove = shuffleArray(wrongChoices).slice(0, 2);
    setEliminatedOpts((prev) => [...prev, ...toRemove]);
    return true;
  }, [current, isAnswered, eliminatedOpts]);

  const handleUseInsight = () => {
    if (energy < 1 || !eliminateTwoWrongs()) return;
    setEnergy((e) => e - 1);
    playSfx('correct', muted);
    triggerPop('破雾透视！排除 2 项', true);
    setStatusLog('技能【破雾透视】发动：迷雾散去，已划掉 2 个干扰陷阱！');
  };

  const handleUseSurge = () => {
    if (energy < 2 || surgeActive) return;
    setEnergy((e) => e - 2);
    setSurgeActive(true);
    playSfx('combo', muted);
    triggerPop('2.0x 暴击充能!!', true);
    setStatusLog('技能【牛津暴击斩】蓄力完毕：下一击答对将造成双倍暴击伤害！');
  };

  const handleUseHeal = () => {
    if (energy < 2) return;
    setEnergy((e) => e - 2);
    setPlayerHp((hp) => Math.min(100, hp + 30));
    setHealTick((t) => t + 1);
    playSfx('correct', muted);
    triggerPop('+30 HP 伯爵茶治愈', true);
    setStatusLog('技能【伯爵茶治愈】发动：恢复了 30 点生命值！');
  };

  const handleUseBagItem = (itemId: ShopItemId) => {
    if (itemId === 'potion_flatwhite') {
      if (!useShopItem('potion_flatwhite')) return;
      setPlayerHp((hp) => Math.min(100, hp + 45));
      setHealTick((t) => t + 1);
      playSfx('correct', muted);
      triggerPop('+45 HP 澳白药水!', true);
      setStatusLog('饮用了【浓缩澳白药水】，生命值大幅恢复 +45 HP！');
    } else if (itemId === 'watch_slow') {
      if (!eliminateTwoWrongs()) return;
      if (!useShopItem('watch_slow')) return;
      playSfx('correct', muted);
      triggerPop('消雾怀表生效!', true);
      setStatusLog('使用了【黄铜消雾怀表】，不耗能量直接排除 2 个错误选项！');
    } else if (itemId === 'ink_breaker') {
      if (!useShopItem('ink_breaker')) return;
      const nextHp = Math.max(0, enemyHp - 30);
      setEnemyHp(nextHp);
      setAttackTick((t) => t + 1);
      setUltBurstText('破盾圣墨 · TRUE STRIKE!!');
      setTimeout(() => setUltBurstText(null), 900);
      playSfx('combo', muted);
      triggerPop('-30 圣墨真伤!!', true);
      setStatusLog(
        nextHp <= 0
          ? '【破盾圣墨瓶】一击斩杀魔物！点击下方领取战利品！'
          : '投掷【破盾圣墨瓶】，对魔物造成 30 点真实伤害！'
      );
      if (nextHp <= 0) {
        setSelectedOpt(current?.answer ?? 'item_kill');
      }
    }
  };

  const handleAnswer = useCallback(
    (choice: string) => {
      if (isAnswered || !current || isDefeated || isEnemyDead) return;
      setSelectedOpt(choice);
      setAnsweredCount((n) => n + 1);

      const isCorrect = choice === current.answer;
      const nextCombo = isCorrect ? combo + 1 : 0;
      const outcome = recordAnswer(current.id, current.domain, isCorrect, nextCombo >= 3);

      if (isCorrect) {
        const base = 22;
        const mult = (surgeActive ? 2.0 : nextCombo >= 3 ? 1.4 : 1.0) * (hasMonocle ? 1.2 : 1);
        const dmg = Math.round(base * mult);
        const nextEnemyHp = Math.max(0, enemyHp - dmg);

        setEnemyHp(nextEnemyHp);
        setSurgeActive(false);
        setEnergy((e) => Math.min(3, e + 1));
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setCorrectCount((c) => c + 1);
        if (outcome.justPurified) setPurifiedIds((p) => [...p, current.id]);

        setAttackTick((t) => t + 1);
        if (surgeActive) {
          setUltBurstText('牛津暴击斩 · 2.0x CRIT!!');
          setTimeout(() => setUltBurstText(null), 850);
        }
        triggerPop(surgeActive ? `-${dmg} 牛津暴击斩!!` : `-${dmg} 命中!`, true);
        setStatusLog(
          nextEnemyHp <= 0
            ? `${enemyNameZh} 已被净化击溃！`
            : `精准打击！能量 +1⚡，再接再厉！`
        );
        playSfx(surgeActive || nextCombo >= 3 ? 'combo' : 'correct', muted);
        if (current.audioText && !current.isAudioChallenge) {
          playIeltsAudio({
            mp3Path: current.mp3Path,
            text: current.audioText,
            accent: current.audioAccent ?? accent,
          });
        }
      } else {
        const nextHp = Math.max(0, playerHp - 18);
        setPlayerHp(nextHp);
        setSurgeActive(false);
        setCombo(0);
        setWrongIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
        setEnemyAttackTick((t) => t + 1);
        triggerPop('-18 魔物反击!', false);
        setStatusLog(`糟糕！正确答案是「${current.answer}」，错题已收入红色诅咒祭坛。`);
        playSfx('wrong', muted);
      }
    },
    [
      isAnswered,
      current,
      isDefeated,
      isEnemyDead,
      combo,
      recordAnswer,
      surgeActive,
      hasMonocle,
      enemyHp,
      enemyNameZh,
      muted,
      accent,
      playerHp,
    ]
  );

  const handleNext = useCallback(() => {
    stopSpeaking();
    if (enemyHp <= 0) {
      playSfx('complete', muted);
      onFinish({
        victory: true,
        correctCount,
        totalCount: Math.max(1, answeredCount),
        maxCombo,
        coinsEarned: correctCount * 7 + maxCombo * 4,
        xpEarned: correctCount * 14 + maxCombo * 5,
        wrongIds,
        purifiedIds,
      });
      return;
    }
    setTurnIdx((t) => t + 1);
    setSelectedOpt(null);
    setEliminatedOpts([]);
  }, [enemyHp, muted, onFinish, correctCount, answeredCount, maxCombo, wrongIds, purifiedIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isDefeated || !current) return;
      if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = current.options[Number(e.key) - 1];
        if (opt && !eliminatedOpts.includes(opt)) handleAnswer(opt);
      } else if (isAnswered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      } else if (e.key === ' ' && current.audioText) {
        e.preventDefault();
        playIeltsAudio({
          mp3Path: current.mp3Path,
          text: current.audioText,
          accent: current.audioAccent ?? accent,
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDefeated, current, isAnswered, eliminatedOpts, handleAnswer, handleNext, accent]);

  const handleRetry = () => {
    setPlayerHp(100);
    setEnemyHp(enemyMaxHp);
    setEnergy(2);
    setSurgeActive(false);
    setTurnIdx(0);
    setSelectedOpt(null);
    setEliminatedOpts([]);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setWrongIds([]);
    setSeed((s) => s + 1);
  };

  if (!current) return null;

  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl border border-amber-400/35 bg-slate-950 text-white">
      {/* 60FPS Animated Side-View JRPG Battle Stage */}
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
            <span className="px-3 py-1 rounded-full bg-slate-900 border border-amber-400/40 text-amber-200 text-xs font-bold">
              {titleBadge}
            </span>
          </div>
        </div>

        <DynamicBattleStage
          sceneImage={sceneImage}
          heroKind={heroGender === 'girl' ? 'hero_girl' : 'hero_boy'}
          enemyKind={enemyId}
          heroName={heroName}
          enemyName={enemyNameZh}
          heroHp={playerHp}
          heroMaxHp={100}
          enemyHp={enemyHp}
          enemyMaxHp={enemyMaxHp}
          attackTick={attackTick}
          enemyAttackTick={enemyAttackTick}
          healTick={healTick}
          ultBurstText={ultBurstText}
          heroPortraitUrl={heroPortrait}
          floatingText={
            floatPop ? { id: floatPop.id, text: floatPop.text, isBossHit: floatPop.good } : null
          }
        />

        <div className="rounded-xl bg-slate-900/90 border border-white/10 px-3.5 py-2 text-xs text-slate-200 flex items-center justify-between gap-2">
          <span>{statusLog}</span>
          <span className="hidden sm:inline text-[11px] text-amber-300 font-bold shrink-0">
            {surgeActive ? '🔥 2.0x 暴击蓄力中' : enemyNameEn}
          </span>
        </div>
      </div>

      {/* Battle Cards & Active Skill Dock */}
      <div className="p-4 sm:p-5 bg-slate-950 border-t border-amber-400/20 space-y-4">
        {isDefeated ? (
          <div className="py-10 text-center space-y-4">
            <h3 className="text-xl font-black text-red-400">被街头魔物击退了！</h3>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
            >
              <RotateCcw className="w-4 h-4" /> 重新迎战
            </button>
          </div>
        ) : (
          <>
            {/* Active Energy Skills & Bag */}
            <BattleSkillDock
              energy={energy}
              surgeActive={surgeActive}
              canEliminate={!isAnswered && eliminatedOpts.length < 2}
              disabled={isAnswered || isEnemyDead}
              onUseInsight={handleUseInsight}
              onUseSurge={handleUseSurge}
              onUseHeal={handleUseHeal}
              onUseItem={handleUseBagItem}
            />

            {/* Question Card */}
            <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 text-xs font-bold">
                  Band {current.band.toFixed(1)} · {current.tag}
                </span>
                {current.isAudioChallenge && current.audioText && (
                  <AudioButton
                    mp3Path={current.mp3Path}
                    text={current.audioText}
                    accent={current.audioAccent ?? accent}
                    label="重播听辨录音"
                    compact
                  />
                )}
              </div>

              <div className="flex items-start gap-2.5">
                {current.isAudioChallenge && (
                  <Headphones className="w-5 h-5 text-emerald-400 shrink-0 mt-1" />
                )}
                <div>
                  <h3 className="text-base sm:text-lg font-serif font-bold text-white leading-relaxed">
                    {current.promptEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-0.5">{current.promptZh}</p>
                </div>
              </div>
            </div>

            {/* 4 Attack Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {current.options.map((opt, idx) => {
                const isElim = eliminatedOpts.includes(opt);
                const isCorrect = opt === current.answer;
                const isSel = selectedOpt === opt;

                let cls =
                  'bg-slate-900 border-slate-700 hover:border-amber-400 hover:bg-slate-800 text-white';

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
                    onClick={() => handleAnswer(opt)}
                    className={`p-3.5 sm:p-4 rounded-xl border-2 text-left font-bold flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${cls}`}
                  >
                    <span className="text-sm sm:text-base">{opt}</span>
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
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-700 space-y-3"
              >
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{current.explainZh}</p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>{enemyHp <= 0 ? '小怪已肃清！直面守关大 Boss →' : '继续攻击'}</span>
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
