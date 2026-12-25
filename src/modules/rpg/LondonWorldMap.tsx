import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Coins,
  Lock,
  CheckCircle2,
  Compass,
  Sparkles,
  Coffee,
  Glasses,
  Feather,
  Award,
  AlertTriangle,
  Play,
  Unlock,
  UserCog,
  ShoppingBag,
  ScrollText,
  BookOpen,
  Gamepad2,
  Map as MapIcon,
} from 'lucide-react';
import { CHARACTERS, RELICS, STORY_CHAPTERS } from '../../data/story_quests';
import { DOMAIN_TOTALS } from '../../data';
import {
  useGameStore,
  getDaysUntilExam,
  getHunterLevel,
  getHeroPortrait,
} from '../../store/useGameStore';
import { estimateBandFromRecords } from '../../engine/bandEstimator';
import { RadarChart } from '../../components/RadarChart';
import { LondonWalkableWorld } from './LondonWalkableWorld';
import type { SideCase, StoryChapter } from '../../types/rpg';

interface LondonWorldMapProps {
  onStartChapter: (chapter: StoryChapter) => void;
  onReplayPrologue: () => void;
  onOpenCurses: () => void;
  onOpenShop: () => void;
  onOpenBounties: () => void;
  onOpenMultiverse: () => void;
  onOpenHeroProfile: () => void;
  onEngageRoamingSide: (side: SideCase) => void;
}

const RELIC_ICON_MAP = {
  coffee: Coffee,
  glasses: Glasses,
  quill: Feather,
  badge: Award,
};

export function LondonWorldMap({
  onStartChapter,
  onReplayPrologue,
  onOpenCurses,
  onOpenShop,
  onOpenBounties,
  onOpenMultiverse,
  onOpenHeroProfile,
  onEngageRoamingSide,
}: LondonWorldMapProps) {
  const {
    targetBand,
    examDate,
    streak,
    coins,
    xp,
    records,
    completedChapters,
    completedSides,
    relics,
    heroGender,
    heroName,
    freeRoamUnlocked,
    toggleFreeRoam,
  } = useGameStore();

  const daysLeft = getDaysUntilExam(examDate);
  const hunter = getHunterLevel(xp);
  const heroPortrait = getHeroPortrait(heroGender);
  const estimate = estimateBandFromRecords(records, DOMAIN_TOTALS);
  const cursedCount = Object.values(records).filter((r) => r.isCursed).length;

  const nextChapterIdx = STORY_CHAPTERS.findIndex((c) => !completedChapters.includes(c.id));
  const currentMainChapter =
    nextChapterIdx === -1
      ? STORY_CHAPTERS[STORY_CHAPTERS.length - 1]
      : STORY_CHAPTERS[nextChapterIdx];

  const [selectedChapter, setSelectedChapter] = useState<StoryChapter>(currentMainChapter);
  const [mapMode, setMapMode] = useState<'walk' | 'overview'>('walk');

  const isChapterUnlocked = (ch: StoryChapter) => {
    if (freeRoamUnlocked) return true;
    if (ch.chapterNum === 1) return true;
    const prev = STORY_CHAPTERS[ch.chapterNum - 2];
    return Boolean(prev && completedChapters.includes(prev.id));
  };

  const selectedUnlocked = isChapterUnlocked(selectedChapter);
  const selectedCleared = completedChapters.includes(selectedChapter.id);
  const selectedChar = CHARACTERS[selectedChapter.leadCharacter];
  const selectedRelic = RELICS[selectedChapter.rewardRelicId];

  return (
    <div className="space-y-5">
      {/* Protagonist RPG Status HUD */}
      <div className="rounded-2xl bg-slate-900/95 border border-amber-400/25 p-4 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onOpenHeroProfile}
              className="relative shrink-0 group focus:outline-none"
              title="点击切换二次元少年/少女主角或修改昵称"
            >
              <div className="w-14 h-16 rounded-2xl overflow-hidden border-2 border-amber-400/80 group-hover:border-emerald-400 shadow-lg bg-slate-950 transition-colors">
                <img
                  src={heroPortrait}
                  alt={heroName}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black shadow">
                Lv.{hunter.level}
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-base text-white">{heroName}</span>
                <span className="text-xs font-bold text-amber-300">· {hunter.title}</span>
                <span className="px-2 py-0.5 rounded-full bg-blue-500/25 border border-blue-400/40 text-blue-200 text-[11px] font-bold">
                  Band {estimate.overallBand.toFixed(1)} → {targetBand.toFixed(1)}+
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="w-32 sm:w-44 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(8, hunter.progressPct)}%` }}
                  />
                </div>
                <span className="text-[11px] text-slate-400 font-semibold">
                  距考试 {daysLeft} 天
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs font-bold">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>{streak} 天</span>
            </div>
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-xs font-black text-amber-300 transition-colors"
              title="前往贝克街道具商店"
            >
              <Coins className="w-4 h-4 text-amber-400" />
              <span>{coins} 币 · 商店</span>
            </button>
            <button
              type="button"
              onClick={toggleFreeRoam}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                freeRoamUnlocked
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {freeRoamUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{freeRoamUnlocked ? '全章自由探索' : '提前解锁全章'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenHeroProfile}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200"
              title="切换主角形象与备考目标"
            >
              <UserCog className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">主角设定</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode Toggle: 2D Free-Walk Exploration vs Quick Chapter Overview */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-2xl bg-slate-900/95 border border-amber-400/25 p-1 text-xs font-black">
          <button
            type="button"
            onClick={() => setMapMode('walk')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all ${
              mapMode === 'walk'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            <span>2D 自由跑图探索</span>
          </button>
          <button
            type="button"
            onClick={() => setMapMode('overview')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all ${
              mapMode === 'overview'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>主线章节总览</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onReplayPrologue}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300"
        >
          <BookOpen className="w-3.5 h-3.5 text-amber-400" />
          <span>重温序章</span>
        </button>
      </div>

      {/* Illustrated Interactive London Exploration Map */}
      {mapMode === 'walk' ? (
        <LondonWalkableWorld
          onEnterChapter={onStartChapter}
          onEnterShop={onOpenShop}
          onEnterBounties={onOpenBounties}
          onEnterMultiverse={onOpenMultiverse}
          onEngageRoamingSide={onEngageRoamingSide}
        />
      ) : (
      <div className="relative rounded-3xl overflow-hidden border-2 border-amber-400/35 shadow-2xl bg-slate-950">
        <div className="relative w-full aspect-[4/3] sm:aspect-[16/9]">
          <img
            src="./art/map_london.jpg"
            alt="伦敦冒险探索大地图"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/35 pointer-events-none" />

          {/* Active Main Quest Tracker */}
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 max-w-[215px] sm:max-w-xs rounded-2xl bg-slate-950/82 backdrop-blur-md border border-amber-400/40 p-3 text-white shadow-lg">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300 uppercase tracking-wider">
              <Compass className="w-3.5 h-3.5" />
              <span>主线冒险进度 ({completedChapters.length}/4)</span>
            </div>
            <div className="text-xs sm:text-sm font-black mt-1 leading-snug">
              {currentMainChapter.titleZh}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              接任务 → 学基础 → 打小怪 → 战 Boss
            </div>
          </div>

          {/* Quick Replay Prologue Button Top-Right */}
          <button
            type="button"
            onClick={onReplayPrologue}
            className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/80 hover:bg-slate-900 backdrop-blur-md border border-white/20 text-xs font-bold text-slate-200"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>序章</span>
          </button>

          {/* Dashed Golden Exploration Route */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <polyline
              points={STORY_CHAPTERS.map((c) => `${c.mapPin.x},${c.mapPin.y}`).join(' ')}
              fill="none"
              stroke="rgba(251, 191, 36, 0.7)"
              strokeWidth="0.65"
              strokeDasharray="1.8 1.6"
            />
          </svg>

          {/* 4 Main Chapter Landmark Pins */}
          {STORY_CHAPTERS.map((ch) => {
            const unlocked = isChapterUnlocked(ch);
            const cleared = completedChapters.includes(ch.id);
            const isSelected = selectedChapter.id === ch.id;
            const isMainActive = currentMainChapter.id === ch.id && !cleared;

            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedChapter(ch)}
                style={{ left: `${ch.mapPin.x}%`, top: `${ch.mapPin.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group focus:outline-none"
              >
                {(isMainActive || isSelected) && (
                  <span className="absolute -inset-2.5 rounded-full bg-amber-400/45 animate-ping pointer-events-none" />
                )}

                <div
                  className={`relative flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-full border-2 shadow-xl transition-transform duration-150 ${
                    isSelected ? 'scale-110' : 'group-hover:scale-105'
                  } ${
                    cleared
                      ? 'bg-emerald-600/95 border-emerald-200 text-white'
                      : unlocked
                      ? 'bg-amber-400 border-white text-slate-950'
                      : 'bg-slate-900/90 border-slate-500 text-slate-300'
                  }`}
                >
                  {cleared ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : unlocked ? (
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="text-[11px] sm:text-xs font-black whitespace-nowrap">
                    Ch.{ch.chapterNum} {ch.locationZh.split(' · ')[0]}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Exploration Pin: Baker Street Merchant Shop (Left Street) */}
          <button
            type="button"
            onClick={onOpenShop}
            style={{ left: '12%', top: '44%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group"
          >
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-rose-700/95 hover:bg-rose-600 border-2 border-amber-200 text-white text-[11px] font-black shadow-xl transition-transform group-hover:scale-105 whitespace-nowrap">
              <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
              <span>贝克街商店</span>
            </div>
          </button>

          {/* Exploration Pin: Side Quest Guild Board (Thames Bridge Center) */}
          <button
            type="button"
            onClick={onOpenBounties}
            style={{ left: '53%', top: '82%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group"
          >
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-indigo-700/95 hover:bg-indigo-600 border-2 border-amber-200 text-white text-[11px] font-black shadow-xl transition-transform group-hover:scale-105 whitespace-nowrap">
              <ScrollText className="w-3.5 h-3.5 text-amber-300" />
              <span>支线悬赏 ({completedSides.length}/4)</span>
            </div>
          </button>
        </div>

        {/* Selected Chapter Quest Dossier */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedChapter.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-slate-950/95 border-t border-amber-400/25 p-4 sm:p-6 text-white"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                {selectedChar.portrait && (
                  <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden border-2 border-amber-400/50 shrink-0 shadow-lg bg-slate-900">
                    <img
                      src={selectedChar.portrait}
                      alt={selectedChar.nameZh}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                      {selectedChapter.bandRange} · {selectedChapter.skillFocusZh}
                    </span>
                    {selectedCleared && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                        已净化
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg sm:text-xl font-black text-white">
                    {selectedChapter.titleZh}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {selectedChapter.subtitleZh}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-400">
                    <span>
                      街头小怪：<strong className="text-orange-300">{selectedChapter.minion.nameZh}</strong>
                    </span>
                    <span>
                      守关 Boss：<strong className="text-purple-300">{selectedChapter.bossNameZh}</strong>
                    </span>
                    <span>
                      掉落：<strong className="text-amber-300">「{selectedRelic.nameZh}」</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 flex flex-col gap-2 min-w-[205px]">
                {selectedUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onStartChapter(selectedChapter)}
                    className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 inline-flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{selectedCleared ? '再次挑战本章冒险' : '接取任务 · 出发探索！'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={toggleFreeRoam}
                    className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-4 h-4" />
                    <span>通关前章解锁（或点此全解锁）</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      )}

      {/* Bottom Exploration Dock: Curses + Relics + Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          {/* Multiverse Rift Callout Banner */}
          <button
            type="button"
            onClick={onOpenMultiverse}
            className="w-full text-left rounded-2xl p-4 bg-gradient-to-r from-purple-950/90 via-indigo-950/90 to-amber-950/80 hover:brightness-110 border-2 border-fuchsia-400/45 text-white flex items-center justify-between gap-3 shadow-lg transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-fuchsia-500 to-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-black text-amber-200">
                  🌌 时空怀表 · 穿越多元小说宇宙（6 大全新剧情幕！）
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  穿越《魔界社畜 KPI 求生记》余烬魔界 & 《404 寝室的辉煌惨案》云峰校园，收集 6 件跨界传奇遗物！
                </div>
              </div>
            </div>
            <span className="text-xs font-black text-amber-300 shrink-0">穿越 →</span>
          </button>

          {/* Quick Links Row for Mobile & PC */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenBounties}
              className="rounded-2xl p-4 bg-indigo-950/80 hover:bg-indigo-900/80 border border-indigo-400/35 text-left text-white transition-colors"
            >
              <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold">
                <ScrollText className="w-4 h-4" /> 探索支线 & 奇遇
              </div>
              <div className="text-sm font-black mt-1">贝克街悬赏公告板</div>
              <div className="text-[11px] text-slate-300 mt-0.5">4 宗支线案件 + 今日宝箱</div>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="rounded-2xl p-4 bg-rose-950/75 hover:bg-rose-900/75 border border-rose-400/35 text-left text-white transition-colors"
            >
              <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold">
                <ShoppingBag className="w-4 h-4" /> 战前补给商店
              </div>
              <div className="text-sm font-black mt-1">贝克街魔法杂货铺</div>
              <div className="text-[11px] text-slate-300 mt-0.5">药水 · 怀表 · 破盾圣墨</div>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCurses}
            className={`w-full text-left rounded-2xl p-4 border transition-all flex items-center justify-between gap-3 ${
              cursedCount > 0
                ? 'bg-red-950/75 hover:bg-red-950/95 border-red-500/50 text-red-100 shadow-lg'
                : 'bg-slate-900/90 hover:bg-slate-900 border-slate-700/80 text-slate-200'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  cursedCount > 0 ? 'bg-red-600 text-white' : 'bg-slate-800 text-emerald-400'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm">
                  {cursedCount > 0
                    ? `红色诅咒祭坛：${cursedCount} 张错题诅咒卡待净化！`
                    : '红色诅咒祭坛（FSRS 智能记忆库）'}
                </div>
                <div className="text-xs opacity-80 mt-0.5">
                  战败/答错的题会自动生成诅咒卡，连对 2 次或用圣水净化！
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-300 shrink-0">查看 →</span>
          </button>

          {/* Relics Bag */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-700/80 p-4 text-white">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                传奇遗物收藏 ({relics.length} / {Object.keys(RELICS).length})
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.values(RELICS).map((relic) => {
                const owned = relics.includes(relic.id);
                const Icon = RELIC_ICON_MAP[relic.icon];
                return (
                  <div
                    key={relic.id}
                    className={`rounded-xl p-2.5 border flex items-start gap-2.5 ${
                      owned
                        ? 'bg-slate-800/90 border-amber-400/40'
                        : 'bg-slate-950/60 border-slate-800 opacity-55'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        owned
                          ? `bg-gradient-to-br ${relic.colorClass} text-white`
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white">
                        {owned ? relic.nameZh : '？？？未解锁遗物'}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {relic.effectZh}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Radar */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-gray-200 p-5 shadow-card">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="font-extrabold text-base text-ink">猎人四维 Band 档案</h3>
              <p className="text-xs text-muted">实时追踪你的 7.5+ 核心能力成长</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-london text-xs font-extrabold">
              Est. Band {estimate.overallBand.toFixed(1)}
            </span>
          </div>
          <RadarChart domains={estimate.domains} />
        </div>
      </div>
    </div>
  );
}
