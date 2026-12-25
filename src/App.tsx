import { useState, useEffect } from 'react';
import {
  Map,
  Trees,
  Sparkles,
  Database,
  GraduationCap,
  Award,
  Swords,
  ScrollText,
  AlertTriangle,
  Volume2,
  VolumeX,
  Music,
  Flame,
  Coins,
  UserCog,
} from 'lucide-react';
import { useGameStore } from './store/useGameStore';
import { PROLOGUE_DIALOGUE } from './data/story_quests';
import { loadFullIeltsLexicon } from './data/lexiconLoader';
import { unlockMobileAudio } from './engine/audio';
import { bgmEngine } from './engine/bgm';
import { LondonWorldMap } from './modules/rpg/LondonWorldMap';
import { WildernessWordMap } from './modules/rpg/WildernessWordMap';
import { MultiverseHub } from './modules/rpg/MultiverseHub';
import { IeltsLexiconCenter } from './modules/lexicon/IeltsLexiconCenter';
import { StoryQuestRunner } from './modules/rpg/StoryQuestRunner';
import { VisualNovelScene } from './modules/rpg/VisualNovelScene';
import { BakerStreetShop } from './modules/rpg/BakerStreetShop';
import { GuildBountyBoard } from './modules/rpg/GuildBountyBoard';
import { HeroProfileModal } from './modules/rpg/HeroProfileModal';
import { MinionEncounterBattle } from './modules/rpg/battles/MinionEncounterBattle';
import { FullSkillsHub } from './modules/skills/FullSkillsHub';
import { WestminsterExamHall } from './modules/exam/WestminsterExamHall';
import { ParaphraseGame } from './modules/blitz/ParaphraseGame';
import { CurseBook } from './modules/curses/CurseBook';
import type { SideCase, StoryChapter } from './types/rpg';

type NavTab =
  | 'world'
  | 'multiverse'
  | 'wilderness'
  | 'lexicon'
  | 'skills'
  | 'exam'
  | 'shop'
  | 'bounties'
  | 'curses';

export default function App() {
  const {
    streak,
    coins,
    accent,
    setAccent,
    muted,
    toggleMute,
    bgmEnabled,
    toggleBgm,
    records,
    prologueSeen,
    markPrologueSeen,
    completeSideCase,
  } = useGameStore();

  const [tab, setTab] = useState<NavTab>('world');
  const [activeChapter, setActiveChapter] = useState<StoryChapter | null>(null);
  const [activeSide, setActiveSide] = useState<SideCase | null>(null);
  const [purifyingCurseVocab, setPurifyingCurseVocab] = useState(false);
  const [replayingPrologue, setReplayingPrologue] = useState(false);
  const [showHeroModal, setShowHeroModal] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const cursedCount = Object.values(records).filter((r) => r.isCursed).length;
  const showingPrologue = !prologueSeen || replayingPrologue;
  const isInScene =
    showingPrologue || activeChapter !== null || activeSide !== null || purifyingCurseVocab;

  useEffect(() => {
    loadFullIeltsLexicon().catch(() => {});
  }, []);

  useEffect(() => {
    const unlock = () => {
      unlockMobileAudio();
      setAudioUnlocked(true);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!audioUnlocked) return;
    bgmEngine.setEnabled(bgmEnabled);
    if (!bgmEnabled) return;

    if (activeSide) {
      bgmEngine.setTheme(activeSide.domain === 'listening' ? 'hearing_mystery' : 'battle_spire');
    } else if (tab === 'wilderness') {
      bgmEngine.setTheme('battle_spire');
    } else if (tab === 'exam') {
      bgmEngine.setTheme('hearing_mystery');
    } else if (!activeChapter) {
      bgmEngine.setTheme('london_map');
    }
  }, [audioUnlocked, bgmEnabled, activeSide, activeChapter, tab]);

  const navItems: {
    key: NavTab;
    label: string;
    shortLabel: string;
    icon: typeof Map;
    badge?: number;
    mobileDock?: boolean;
  }[] = [
    { key: 'world', label: '伦敦主城地图', shortLabel: '主城', icon: Map, mobileDock: true },
    { key: 'multiverse', label: '穿越多元宇宙', shortLabel: '异界', icon: Sparkles, mobileDock: true },
    { key: 'wilderness', label: '野外刷词地图', shortLabel: '刷词', icon: Trees, mobileDock: true },
    { key: 'lexicon', label: '权威雅思词库 (6000+)', shortLabel: '词库', icon: Database, mobileDock: true },
    { key: 'skills', label: '听说读全科工坊', shortLabel: '全科', icon: GraduationCap },
    { key: 'exam', label: '威斯敏斯特考场', shortLabel: '模考', icon: Award, mobileDock: true },
    { key: 'shop', label: '武器锻造商店', shortLabel: '武器', icon: Swords },
    { key: 'bounties', label: '支线悬赏板', shortLabel: '支线', icon: ScrollText },
    { key: 'curses', label: '红色诅咒祭坛', shortLabel: '诅咒', icon: AlertTriangle, badge: cursedCount },
  ];

  const mobileDockItems = navItems.filter((i) => i.mobileDock);

  const renderMain = () => {
    if (showingPrologue) {
      return (
        <VisualNovelScene
          sceneImage="./art/map_london.jpg"
          locationBadge="序章 · 初抵雾都伦敦"
          lines={PROLOGUE_DIALOGUE}
          defaultPartnerId="arthur"
          onComplete={(bonusCoins) => {
            markPrologueSeen(prologueSeen ? 0 : bonusCoins);
            setReplayingPrologue(false);
          }}
        />
      );
    }

    if (activeChapter) {
      return (
        <StoryQuestRunner
          chapter={activeChapter}
          onExitToMap={() => setActiveChapter(null)}
        />
      );
    }

    if (activeSide) {
      return (
        <MinionEncounterBattle
          titleBadge={`支线悬赏 · ${activeSide.locationZh}`}
          sceneImage={activeSide.sceneImage}
          enemyId={activeSide.enemyId}
          enemyNameZh={activeSide.enemyNameZh}
          enemyNameEn={activeSide.enemyNameEn}
          enemyMaxHp={activeSide.enemyHp}
          tauntEn={activeSide.briefEn}
          tauntZh={activeSide.briefZh}
          domain={activeSide.domain}
          onFinish={(res) => {
            completeSideCase(
              activeSide.id,
              activeSide.rewardCoins + res.coinsEarned,
              activeSide.rewardXp + res.xpEarned,
              activeSide.rewardItemId
            );
            setActiveSide(null);
            setTab('bounties');
          }}
          onExit={() => setActiveSide(null)}
        />
      );
    }

    if (purifyingCurseVocab) {
      return <ParaphraseGame onExit={() => setPurifyingCurseVocab(false)} curseOnly />;
    }

    if (tab === 'world') {
      return (
        <LondonWorldMap
          onStartChapter={(ch) => setActiveChapter(ch)}
          onReplayPrologue={() => setReplayingPrologue(true)}
          onOpenCurses={() => setTab('curses')}
          onOpenShop={() => setTab('shop')}
          onOpenBounties={() => setTab('bounties')}
          onOpenMultiverse={() => setTab('multiverse')}
          onOpenHeroProfile={() => setShowHeroModal(true)}
          onEngageRoamingSide={(side) => setActiveSide(side)}
        />
      );
    }

    if (tab === 'multiverse') {
      return (
        <MultiverseHub
          onStartChapter={(ch) => setActiveChapter(ch)}
          onGoLondonWalk={() => setTab('world')}
        />
      );
    }

    if (tab === 'wilderness') {
      return <WildernessWordMap onOpenLexicon={() => setTab('lexicon')} />;
    }

    if (tab === 'lexicon') {
      return <IeltsLexiconCenter />;
    }

    if (tab === 'skills') {
      return <FullSkillsHub />;
    }

    if (tab === 'exam') {
      return <WestminsterExamHall />;
    }

    if (tab === 'bounties') {
      return <GuildBountyBoard onStartSideCase={(side) => setActiveSide(side)} />;
    }

    if (tab === 'shop') {
      return <BakerStreetShop />;
    }

    return (
      <div className="rounded-3xl bg-canvas text-ink p-4 sm:p-6 shadow-xl">
        <CurseBook onStartCurseVocab={() => setPurifyingCurseVocab(true)} />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Dark-Indigo RPG Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-slate-950/95 border-r border-amber-400/15 p-5 justify-between z-20 overflow-y-auto">
        <div>
          <div className="flex items-center gap-3 px-2 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 font-serif font-black flex items-center justify-center text-lg shadow-lg shadow-amber-500/20">
              7.5
            </div>
            <div>
              <div className="font-black text-white leading-tight tracking-tight">伦敦迷雾 90 天</div>
              <div className="text-[11px] font-semibold text-amber-300/80">全科冒险 RPG 世界</div>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = !isInScene && tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveChapter(null);
                    setActiveSide(null);
                    setPurifyingCurseVocab(false);
                    setReplayingPrologue(false);
                    setTab(item.key);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    isActive
                      ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-red-600 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-4 px-1">
            <button
              type="button"
              onClick={() => setShowHeroModal(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 hover:text-amber-200 transition-colors"
            >
              <UserCog className="w-4 h-4 text-amber-400" />
              切换少年/少女主角
            </button>
          </div>
        </div>

        {/* Bottom Audio / BGM / Accent Controls */}
        <div className="space-y-2 pt-4 mt-4 border-t border-slate-800/90">
          <div className="flex items-center justify-between text-xs font-semibold px-1">
            <span className="text-slate-400">默认口音</span>
            <div className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setAccent('uk')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  accent === 'uk' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-400'
                }`}
              >
                UK
              </button>
              <button
                type="button"
                onClick={() => setAccent('au')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  accent === 'au' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-400'
                }`}
              >
                AU
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setAudioUnlocked(true);
              toggleBgm();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300"
          >
            <span className="flex items-center gap-2">
              <Music className={`w-4 h-4 ${bgmEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
              伦敦配乐 BGM
            </span>
            <span className={bgmEnabled ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
              {bgmEnabled ? '开启' : '关闭'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleMute}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300"
          >
            <span className="flex items-center gap-2">
              {muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
              战斗音效 SFX
            </span>
            <span>{muted ? '静音' : '开启'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 bg-slate-950/92 backdrop-blur-md border-b border-amber-400/20 px-3 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 font-serif font-black flex items-center justify-center text-sm">
            7.5
          </div>
          <span className="font-black text-white text-sm">伦敦迷雾 90 天</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 text-xs font-bold">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            {streak}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 text-xs font-bold">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            {coins}
          </span>
          {cursedCount > 0 && (
            <button
              type="button"
              onClick={() => setTab('curses')}
              className="px-2 py-1 rounded-lg bg-red-600 text-white text-xs font-black"
            >
              咒 {cursedCount}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setAudioUnlocked(true);
              toggleBgm();
            }}
            className={`p-1.5 rounded-lg border ${
              bgmEnabled
                ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-500'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 md:ml-64 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 md:pb-10 max-w-6xl w-full mx-auto">
        {renderMain()}
      </main>

      {/* Mobile Bottom Dock (5 Core Worlds) */}
      {!isInScene && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-slate-950/95 backdrop-blur-md border-t border-amber-400/20 px-1.5 pt-1.5 safe-bottom grid grid-cols-5">
          {mobileDockItems.map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
                  isActive ? 'text-amber-300' : 'text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="mt-0.5">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}

      {showHeroModal && <HeroProfileModal onClose={() => setShowHeroModal(false)} />}
    </div>
  );
}
