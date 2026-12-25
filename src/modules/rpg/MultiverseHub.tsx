import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Play,
  CheckCircle2,
  Lock,
  Unlock,
  Compass,
  BookOpen,
  Award,
  Gamepad2,
  List,
} from 'lucide-react';
import {
  CLOUDPEAK_CHAPTERS,
  EMBERVALE_CHAPTERS,
  MULTIVERSE_WORLDS,
} from '../../data/multiverse_worlds';
import { CHARACTERS, RELICS, STORY_CHAPTERS } from '../../data/story_quests';
import { useGameStore } from '../../store/useGameStore';
import { WorldWalkableCanvas, type WorldRoamingMob } from './WorldWalkableCanvas';
import { MinionEncounterBattle } from './battles/MinionEncounterBattle';
import type { StoryChapter, WorldId } from '../../types/rpg';

interface MultiverseHubProps {
  onStartChapter: (chapter: StoryChapter) => void;
  onGoLondonWalk: () => void;
}

export function MultiverseHub({ onStartChapter, onGoLondonWalk }: MultiverseHubProps) {
  const { completedChapters, freeRoamUnlocked, toggleFreeRoam, completeSession } = useGameStore();
  const [selectedWorld, setSelectedWorld] = useState<WorldId>('embervale');
  const [viewMode, setViewMode] = useState<'walk' | 'chapters'>('walk');
  const [activeRoamingMob, setActiveRoamingMob] = useState<WorldRoamingMob | null>(null);
  const [mobVictoryToast, setMobVictoryToast] = useState<string | null>(null);

  const worldMeta =
    MULTIVERSE_WORLDS.find((w) => w.id === selectedWorld) ?? MULTIVERSE_WORLDS[1];

  const chapters: StoryChapter[] =
    selectedWorld === 'london'
      ? STORY_CHAPTERS
      : selectedWorld === 'embervale'
      ? EMBERVALE_CHAPTERS
      : CLOUDPEAK_CHAPTERS;

  const isUnlocked = (idx: number) => {
    if (freeRoamUnlocked || idx === 0) return true;
    const prev = chapters[idx - 1];
    return Boolean(prev && completedChapters.includes(prev.id));
  };

  if (activeRoamingMob) {
    return (
      <MinionEncounterBattle
        titleBadge={`${
          activeRoamingMob.worldId === 'embervale' ? '余烬魔界遭遇战' : '云峰 404 遭遇战'
        } · ${activeRoamingMob.enemyNameZh}`}
        sceneImage={activeRoamingMob.sceneImage}
        worldId={activeRoamingMob.worldId}
        enemyId={activeRoamingMob.enemyId}
        enemyNameZh={activeRoamingMob.enemyNameZh}
        enemyNameEn={activeRoamingMob.enemyNameEn}
        enemyMaxHp={70}
        tauntEn={activeRoamingMob.tauntEn}
        tauntZh={activeRoamingMob.tauntZh}
        domain={activeRoamingMob.domain}
        onFinish={(res) => {
          const mode =
            activeRoamingMob.domain === 'colloc'
              ? 'collocation'
              : activeRoamingMob.domain === 'listening'
              ? 'listening'
              : activeRoamingMob.domain === 'grammar'
              ? 'grammar'
              : 'paraphrase';
          completeSession(mode, res.coinsEarned + 25, res.xpEarned + 40);
          setMobVictoryToast(
            `⚔️ 成功净化「${activeRoamingMob.enemyNameZh}」！获得 +${res.coinsEarned + 25} 金币与跨界实战经验！`
          );
          setTimeout(() => setMobVictoryToast(null), 4500);
          setActiveRoamingMob(null);
        }}
        onExit={() => setActiveRoamingMob(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Chrono Watch Multiverse Header */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-amber-950/80 border-2 border-amber-400/40 p-5 sm:p-6 text-white shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/45 text-amber-300 text-xs font-black">
              <Sparkles className="w-3.5 h-3.5" /> 时空怀表 · 独立 2D 跨界冒险宇宙
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">
              自由跑图穿越三大宇宙，100% 专属剧情 + 专属 IELTS 7.5+ 题库与英澳音频！
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              《魔界社畜 KPI 求生记》与《404 寝室的辉煌惨案》均已配备<strong>独立 2D 可操纵跑图地图</strong>、<strong>专属动效 Q 版角色（沈言、噗噗、魔王、莱拉、维恩、林默、苏晚、龟将军、橘猫亚里士多德）</strong>以及完全定制的雅思听辨/搭配/长难句题库！
            </p>
          </div>

          <button
            type="button"
            onClick={toggleFreeRoam}
            className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-black transition-colors ${
              freeRoamUnlocked
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-amber-400'
            }`}
          >
            {freeRoamUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>{freeRoamUnlocked ? '全部异界章节已解锁' : '一键解锁全宇宙章节'}</span>
          </button>
        </div>
      </div>

      {/* 3 World Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {MULTIVERSE_WORLDS.map((w) => {
          const wChs =
            w.id === 'london'
              ? STORY_CHAPTERS
              : w.id === 'embervale'
              ? EMBERVALE_CHAPTERS
              : CLOUDPEAK_CHAPTERS;
          const clearedCount = wChs.filter((c) => completedChapters.includes(c.id)).length;
          const active = selectedWorld === w.id;

          return (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedWorld(w.id)}
              className={`group text-left rounded-2xl overflow-hidden border-2 transition-all shadow-xl bg-slate-950 ${
                active
                  ? 'border-amber-400 ring-2 ring-amber-400/30 scale-[1.01]'
                  : 'border-slate-700/80 hover:border-slate-500 opacity-85 hover:opacity-100'
              }`}
            >
              <div className="relative h-32 overflow-hidden">
                <img
                  src={w.id === 'embervale' ? './art/worlds/map_embervale.jpg' : w.bannerImage}
                  alt={w.nameZh}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent" />
                <span
                  className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-black shadow ${w.badgeCls}`}
                >
                  {w.sourceNovelZh}
                </span>
                <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-slate-950/80 border border-white/20 text-[10px] font-bold text-amber-300">
                  通关 {clearedCount}/{wChs.length}
                </span>
              </div>
              <div className="p-4">
                <h2 className="text-base font-black text-white">{w.nameZh}</h2>
                <div className="text-[11px] font-semibold text-slate-400">{w.nameEn}</div>
                <p className="text-xs text-slate-300 mt-1.5 line-clamp-2 leading-relaxed">
                  {w.taglineZh}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {mobVictoryToast && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-950/90 border border-emerald-400/60 text-emerald-200 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg">
          <Award className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{mobVictoryToast}</span>
        </div>
      )}

      {/* Selected World Stage */}
      <div
        className={`rounded-3xl overflow-hidden border-2 bg-slate-950 text-white shadow-2xl ${worldMeta.themeAccent}`}
      >
        <div className="p-4 sm:p-5 bg-slate-900/90 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
              <BookOpen className="w-4 h-4" />
              <span>{worldMeta.sourceNovelZh}</span>
            </div>
            <h2 className="text-xl font-black mt-0.5">{worldMeta.nameZh}</h2>
            <p className="text-xs text-slate-300 mt-0.5">{worldMeta.introZh}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {selectedWorld === 'london' ? (
              <button
                type="button"
                onClick={onGoLondonWalk}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
              >
                <Compass className="w-4 h-4" /> 进入 2D 伦敦自由跑图
              </button>
            ) : (
              <div className="inline-flex rounded-xl bg-slate-950 border border-slate-700 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('walk')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black inline-flex items-center gap-1.5 transition-colors ${
                    viewMode === 'walk'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" /> 2D 独立跑图探索
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('chapters')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black inline-flex items-center gap-1.5 transition-colors ${
                    viewMode === 'chapters'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> 章节剧情总览
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 2D Independent Walkable World Map for Embervale & Cloudpeak */}
        {selectedWorld !== 'london' && viewMode === 'walk' && (
          <div className="p-4 sm:p-5">
            <WorldWalkableCanvas
              worldId={selectedWorld}
              onStartChapter={onStartChapter}
              onEngageRoamingMob={(mob) => setActiveRoamingMob(mob)}
              onReturnToLondon={onGoLondonWalk}
            />
          </div>
        )}

        {/* Chapters List (Always visible in London or Chapters view, plus compact quick cards below map!) */}
        {(selectedWorld === 'london' || viewMode === 'chapters') && (
          <div className="p-4 sm:p-6 space-y-4">
            {chapters.map((ch, idx) => {
              const unlocked = isUnlocked(idx);
              const cleared = completedChapters.includes(ch.id);
              const lead = CHARACTERS[ch.leadCharacter];
              const relic = RELICS[ch.rewardRelicId];

              return (
                <motion.div
                  key={ch.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  className="rounded-2xl overflow-hidden bg-slate-900/95 border border-slate-700/90 hover:border-amber-400/50 transition-all flex flex-col md:flex-row"
                >
                  <div className="relative md:w-64 h-40 md:h-auto shrink-0 overflow-hidden bg-slate-950">
                    <img
                      src={ch.sceneImage}
                      alt={ch.titleZh}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-amber-400/40 text-amber-300 text-[11px] font-black">
                      {ch.bandRange} · {ch.locationZh}
                    </span>
                  </div>

                  <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base sm:text-lg font-black text-white">
                            {ch.titleZh}
                          </h3>
                          {cleared && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> 已通关
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-amber-300">
                          {ch.skillFocusZh}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {ch.subtitleZh}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-400">
                        <span>
                          搭档/登场：<strong className="text-amber-200">{lead.nameZh}</strong>
                        </span>
                        <span>
                          小怪：<strong className="text-orange-300">{ch.minion.nameZh}</strong>
                        </span>
                        <span>
                          Boss：<strong className="text-purple-300">{ch.bossNameZh}</strong>
                        </span>
                        {relic && (
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                            <Award className="w-3.5 h-3.5" /> 掉落「{relic.nameZh}」
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onStartChapter(ch)}
                          className="w-full sm:w-auto py-2.5 px-6 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-transform active:scale-95"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>
                            {cleared ? '重温本幕穿越剧情与战斗' : '拧动怀表 · 穿越开启本幕！'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={toggleFreeRoam}
                          className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5" /> 通关前一幕解锁（或点此全解锁）
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
