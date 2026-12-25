import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Coins,
  Flame,
  Map,
  Sparkles,
  Coffee,
  Glasses,
  Feather,
  AlertTriangle,
} from 'lucide-react';
import { RELICS } from '../../data/story_quests';
import { COLLOCATIONS_75, GRAMMAR_75, LISTENING_75, WORDS_75 } from '../../data';
import { getWorldIeltsBundle } from '../../data/world_specific_ielts';
import { pickSmartDeck } from '../../engine/fsrs';
import { bgmEngine } from '../../engine/bgm';
import { useGameStore } from '../../store/useGameStore';
import { VisualNovelScene } from './VisualNovelScene';
import { StudyGrimoire } from './StudyGrimoire';
import { MinionEncounterBattle } from './battles/MinionEncounterBattle';
import { CafeRushBattle, type BattleResult } from './battles/CafeRushBattle';
import { SpireDuelBattle } from './battles/SpireDuelBattle';
import { SyntaxShieldBattle } from './battles/SyntaxShieldBattle';
import { HearingCourtBattle } from './battles/HearingCourtBattle';
import type { StoryChapter } from '../../types/rpg';

interface StoryQuestRunnerProps {
  chapter: StoryChapter;
  onExitToMap: () => void;
}

type QuestStage = 'intro' | 'study' | 'minion' | 'boss' | 'outro' | 'loot';

const RELIC_ICON_MAP = {
  coffee: Coffee,
  glasses: Glasses,
  quill: Feather,
  badge: Award,
};

export function StoryQuestRunner({ chapter, onExitToMap }: StoryQuestRunnerProps) {
  const { records, completeSession, completeChapter } = useGameStore();
  const [stage, setStage] = useState<QuestStage>('intro');
  const [minionResult, setMinionResult] = useState<BattleResult | null>(null);
  const [bossResult, setBossResult] = useState<BattleResult | null>(null);

  const worldBundle = useMemo(
    () =>
      getWorldIeltsBundle(chapter.worldId, {
        collocations: COLLOCATIONS_75,
        grammar: GRAMMAR_75,
        listening: LISTENING_75,
      }),
    [chapter.worldId]
  );

  // Pick 6 smart Band 7.5+ cards once per chapter run so Study -> Minion -> Boss reinforce the exact same cards!
  const studyIds = useMemo(() => {
    if (chapter.studyDomain === 'vocab') {
      return pickSmartDeck(WORDS_75, records, 6).map((w) => w.id);
    }
    if (chapter.studyDomain === 'colloc') {
      return pickSmartDeck(worldBundle.collocations, records, 6).map((c) => c.id);
    }
    if (chapter.studyDomain === 'grammar') {
      return pickSmartDeck(worldBundle.grammar, records, 6).map((g) => g.id);
    }
    return pickSmartDeck(worldBundle.listening, records, 4).map((l) => l.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter.id, worldBundle]);

  // Dynamic Scene BGM switching
  useEffect(() => {
    if (stage === 'minion' || stage === 'boss') {
      bgmEngine.setTheme(
        chapter.battleKind === 'hearing_case' ? 'hearing_mystery' : 'battle_spire'
      );
    } else {
      bgmEngine.setTheme('london_map');
    }
  }, [stage, chapter.battleKind]);

  const handleMinionFinish = (res: BattleResult) => {
    setMinionResult(res);
    setStage('boss');
  };

  const handleBossFinish = (res: BattleResult) => {
    setBossResult(res);
    const totalCoins = (minionResult?.coinsEarned ?? 0) + res.coinsEarned;
    const totalXp = (minionResult?.xpEarned ?? 0) + res.xpEarned;

    const sessionMode =
      chapter.battleKind === 'cafe_colloc'
        ? 'collocation'
        : chapter.battleKind === 'spire_vocab'
        ? 'paraphrase'
        : chapter.battleKind === 'spire_grammar'
        ? 'grammar'
        : 'listening';

    completeSession(sessionMode, totalCoins, totalXp);
    completeChapter(chapter.id, chapter.rewardRelicId, chapter.rewardCoins, chapter.rewardXp);
    setStage('outro');
  };

  // 4-Step Adventure Breadcrumb Bar
  const stepsBar = (
    <div className="mb-3 flex items-center justify-center gap-1.5 sm:gap-2 text-[11px] font-bold">
      {[
        { k: 'intro', label: '1. 接取任务' },
        { k: 'study', label: '2. 战前速学' },
        { k: 'minion', label: '3. 清理小怪' },
        { k: 'boss', label: '4. Boss 决战' },
      ].map((s, idx) => {
        const order = ['intro', 'study', 'minion', 'boss', 'outro', 'loot'];
        const curIdx = order.indexOf(stage);
        const done = curIdx > idx;
        const active = curIdx === idx;
        return (
          <span
            key={s.k}
            className={`px-2.5 py-1 rounded-full border transition-all ${
              active
                ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-sm'
                : done
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            {s.label}
          </span>
        );
      })}
    </div>
  );

  if (stage === 'intro') {
    return (
      <div>
        {stepsBar}
        <VisualNovelScene
          sceneImage={chapter.sceneImage}
          locationBadge={`${chapter.locationZh} · 接取主线任务`}
          lines={chapter.introDialogue}
          defaultPartnerId={chapter.leadCharacter}
          onComplete={() => setStage('study')}
        />
      </div>
    );
  }

  if (stage === 'study') {
    return (
      <div>
        {stepsBar}
        <StudyGrimoire
          domain={chapter.studyDomain}
          worldId={chapter.worldId}
          chapterTitle={chapter.titleZh}
          sceneImage={chapter.sceneImage}
          studyIds={studyIds}
          onReadyForBattle={() => setStage('minion')}
          onExit={onExitToMap}
        />
      </div>
    );
  }

  if (stage === 'minion') {
    return (
      <div>
        {stepsBar}
        <MinionEncounterBattle
          titleBadge={`Step 3 / 4 · ${chapter.locationZh} 街头清怪`}
          sceneImage={chapter.sceneImage}
          worldId={chapter.worldId}
          enemyId={chapter.minion.enemyId}
          enemyNameZh={chapter.minion.nameZh}
          enemyNameEn={chapter.minion.nameEn}
          enemyMaxHp={chapter.minion.hp}
          tauntEn={chapter.minion.tauntEn}
          tauntZh={chapter.minion.tauntZh}
          domain={chapter.minion.domain}
          preferredIds={studyIds}
          onFinish={handleMinionFinish}
          onExit={onExitToMap}
        />
      </div>
    );
  }

  if (stage === 'boss') {
    const isEmbervale = chapter.worldId === 'embervale';
    const isCloudpeak = chapter.worldId === 'cloudpeak';

    return (
      <div>
        {stepsBar}
        {chapter.battleKind === 'cafe_colloc' ? (
          <CafeRushBattle
            sceneImage={chapter.sceneImage}
            partnerPortrait={
              isCloudpeak
                ? './art/worlds/char_suwan.jpg'
                : isEmbervale
                ? './art/worlds/char_shenyan.jpg'
                : './art/char_claire.jpg'
            }
            partnerName={isCloudpeak ? '苏晚 (学生会副主席)' : isEmbervale ? '沈言' : '克莱尔'}
            meterLabel={isCloudpeak ? '404 寝室答辩信用 HP' : '咖啡馆口碑 HP'}
            openingLine={
              isCloudpeak
                ? '马主任和龟将军正盯着 404 创业计划书！快把左侧动词与右侧学术名词配出 7.5+ 地道搭配！'
                : undefined
            }
            collocationPool={worldBundle.collocations}
            onFinish={handleBossFinish}
            onExit={onExitToMap}
          />
        ) : chapter.battleKind === 'spire_vocab' ? (
          <SpireDuelBattle
            preferredIds={studyIds}
            sceneImage={chapter.sceneImage}
            enemyKind={isEmbervale ? 'malakor' : 'warden'}
            enemyName={isEmbervale ? '玛拉科尔魔王 · 破产考验' : '黑雾考官 · Boss'}
            openingTaunt={
              isEmbervale
                ? '“放下茶杯之前，用 Band 7.5+ 商业词汇说服本王别把城堡抵押给维恩！”'
                : undefined
            }
            onFinish={handleBossFinish}
            onExit={onExitToMap}
          />
        ) : chapter.battleKind === 'spire_grammar' ? (
          <SyntaxShieldBattle
            preferredIds={studyIds}
            sceneImage={chapter.sceneImage}
            enemyKind={isEmbervale ? 'vane' : isCloudpeak ? 'aristotle' : 'warden'}
            enemyName={
              isEmbervale
                ? '维恩大法师 · 垄断法阵'
                : isCloudpeak
                ? '橘猫亚里士多德 & 答辩评委团'
                : '紫金语法巨像'
            }
            grammarPool={worldBundle.grammar}
            onFinish={handleBossFinish}
            onExit={onExitToMap}
          />
        ) : (
          <HearingCourtBattle
            sceneImage={chapter.sceneImage}
            partnerPortrait={
              isEmbervale
                ? './art/worlds/char_lyra.jpg'
                : isCloudpeak
                ? './art/worlds/char_suwan.jpg'
                : './art/char_arthur.jpg'
            }
            partnerName={
              isEmbervale ? '精灵审计官莱拉' : isCloudpeak ? '苏晚 (680分军师)' : 'Arthur Sterling'
            }
            listeningPool={worldBundle.listening}
            onFinish={handleBossFinish}
            onExit={onExitToMap}
          />
        )}
      </div>
    );
  }

  if (stage === 'outro') {
    return (
      <VisualNovelScene
        sceneImage={chapter.sceneImage}
        locationBadge={`${chapter.locationZh} · Boss 击破`}
        lines={chapter.outroDialogue}
        defaultPartnerId={chapter.leadCharacter}
        onComplete={() => setStage('loot')}
      />
    );
  }

  const relic = RELICS[chapter.rewardRelicId];
  const RelicIcon = RELIC_ICON_MAP[relic.icon];
  const combinedCorrect = (minionResult?.correctCount ?? 0) + (bossResult?.correctCount ?? 0);
  const combinedTotal = (minionResult?.totalCount ?? 0) + (bossResult?.totalCount ?? 0);
  const combinedCombo = Math.max(minionResult?.maxCombo ?? 0, bossResult?.maxCombo ?? 0);
  const combinedCoins =
    (minionResult?.coinsEarned ?? 0) + (bossResult?.coinsEarned ?? 0) + chapter.rewardCoins;
  const combinedWrong = Array.from(
    new Set([...(minionResult?.wrongIds ?? []), ...(bossResult?.wrongIds ?? [])])
  );
  const acc = combinedTotal > 0 ? Math.round((combinedCorrect / combinedTotal) * 100) : 100;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-xl mx-auto rounded-3xl overflow-hidden shadow-2xl border-2 border-amber-400/50 bg-slate-950 text-white p-6 sm:p-8 text-center"
    >
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-extrabold mb-3">
        <Sparkles className="w-3.5 h-3.5" />
        <span>主线城区净化 · BOSS DEFEATED!</span>
      </div>

      <h2 className="text-2xl sm:text-3xl font-black text-white">{chapter.titleZh}</h2>
      <p className="text-sm text-slate-300 mt-1">
        战前速学 → 清理小怪 → 击破 Boss 全程通关！下一城区已解锁！
      </p>

      <div className="my-6 p-4 rounded-2xl bg-slate-900 border border-amber-400/40 flex items-center gap-4 text-left">
        <div
          className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${relic.colorClass} text-white flex items-center justify-center shrink-0 shadow-lg`}
        >
          <RelicIcon className="w-7 h-7" />
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            获得永久传奇遗物
          </div>
          <div className="text-base font-black text-white">{relic.nameZh}</div>
          <div className="text-xs text-slate-300 mt-0.5">{relic.effectZh}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
          <div className="text-[11px] text-slate-400">总命中率</div>
          <div className="text-xl font-black text-emerald-400 mt-0.5">{acc}%</div>
        </div>
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
          <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <Flame className="w-3 h-3 text-amber-400" /> 最高连击
          </div>
          <div className="text-xl font-black text-amber-300 mt-0.5">x{combinedCombo}</div>
        </div>
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
          <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <Coins className="w-3 h-3 text-amber-400" /> 总伦敦币
          </div>
          <div className="text-xl font-black text-amber-400 mt-0.5">+{combinedCoins}</div>
        </div>
      </div>

      {combinedWrong.length > 0 && (
        <div className="mb-5 px-3.5 py-2.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs flex items-center gap-2 text-left">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
          <span>
            本次冒险有 {combinedWrong.length} 道错题已封印入「红色诅咒祭坛」，记得净化或去贝克街买圣水！
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={onExitToMap}
        className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg"
      >
        <Map className="w-4 h-4" />
        {chapter.worldId === 'embervale'
          ? '返回余烬魔界 2D 大地图 →'
          : chapter.worldId === 'cloudpeak'
          ? '返回云峰 404 校园 2D 大地图 →'
          : '返回伦敦冒险大地图 →'}
      </button>
    </motion.div>
  );
}
