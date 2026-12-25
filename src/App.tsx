import { useState, useEffect, useCallback } from 'react';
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
  Gauge,
  Maximize2,
  Minimize2,
  Smartphone,
  X,
} from 'lucide-react';
import { useGameStore } from './store/useGameStore';
import { PROLOGUE_DIALOGUE } from './data/story_quests';
import { loadFullIeltsLexicon } from './data/lexiconLoader';
import { setGlobalSpeechRate, unlockMobileAudio } from './engine/audio';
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

const SPEED_OPTIONS = [0.75, 0.9, 1.0, 1.15, 1.3];

export default function App() {
  const {
    streak,
    coins,
    accent,
    setAccent,
    speechRate,
    setSpeechRate,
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

  // Mobile Orientation & Fullscreen Console State
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [forcedLandscape, setForcedLandscape] = useState(false);
  const [dismissPortraitTip, setDismissPortraitTip] = useState(false);
  const [landscapeToast, setLandscapeToast] = useState<string | null>(null);

  const isNativePhoneLandscape = viewport.w > viewport.h && viewport.h <= 540;
  const isPhoneLandscape = forcedLandscape || isNativePhoneLandscape;
  const isPhonePortrait = !forcedLandscape && viewport.h > viewport.w && viewport.w < 820;

  // Sync forced-landscape flag to <html data-forced-landscape="1"> for rotated touch coordinate math & CSS
  useEffect(() => {
    document.documentElement.dataset.forcedLandscape = forcedLandscape ? '1' : '0';
    return () => {
      document.documentElement.dataset.forcedLandscape = '0';
    };
  }, [forcedLandscape]);

  // If user physically tilts phone to native landscape, disable CSS 90deg rotation so it never double-rotates!
  useEffect(() => {
    if (forcedLandscape && viewport.w > viewport.h) {
      setForcedLandscape(false);
    }
  }, [forcedLandscape, viewport.w, viewport.h]);

  const cursedCount = Object.values(records).filter((r) => r.isCursed).length;
  const showingPrologue = !prologueSeen || replayingPrologue;
  const isInScene =
    showingPrologue || activeChapter !== null || activeSide !== null || purifyingCurseVocab;

  // Keep global audio playback rate synced with store
  useEffect(() => {
    setGlobalSpeechRate(speechRate);
  }, [speechRate]);

  useEffect(() => {
    loadFullIeltsLexicon().catch(() => {});
  }, []);

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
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

  const cycleSpeechSpeed = useCallback(() => {
    const idx = SPEED_OPTIONS.findIndex((s) => Math.abs(s - speechRate) < 0.03);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeechRate(next);
  }, [speechRate, setSpeechRate]);

  const toggleLandscapeFullscreen = useCallback(async () => {
    // If already in forced landscape or fullscreen, exit back to normal view cleanly
    if (forcedLandscape || document.fullscreenElement) {
      setForcedLandscape(false);
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }
      try {
        (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
      } catch {
        // ignore
      }
      return;
    }

    // Try native browser fullscreen + hardware landscape lock first
    try {
      const root = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen (e.g. iOS Safari)
    }

    let nativeLocked = false;
    try {
      const ori = screen.orientation as unknown as { lock?: (m: string) => Promise<void> };
      if (ori?.lock) {
        await ori.lock('landscape');
        nativeLocked = true;
      }
    } catch {
      nativeLocked = false;
    }

    // If screen is still vertical (e.g. phone Rotation Lock is ON or iPhone Safari),
    // immediately activate True 90-Degree Forced Landscape Mode!
    window.setTimeout(() => {
      if (!nativeLocked && window.innerHeight > window.innerWidth) {
        setForcedLandscape(true);
        setLandscapeToast('🎮 已切换强力横屏掌机模式！横握手机即可畅玩，点左侧「竖屏」可随时退出');
        setTimeout(() => setLandscapeToast(null), 3500);
      } else if (window.innerHeight > window.innerWidth) {
        setForcedLandscape(true);
      }
    }, 150);
  }, [forcedLandscape]);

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

  const switchTab = (next: NavTab) => {
    setActiveChapter(null);
    setActiveSide(null);
    setPurifyingCurseVocab(false);
    setReplayingPrologue(false);
    setTab(next);
  };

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

  const formattedSpeed = `${speechRate.toFixed(2).replace(/\.00$/, '.0')}x`;

  return (
    <div
      className={
        forcedLandscape
          ? 'forced-landscape-shell text-slate-100 flex flex-row'
          : 'min-h-screen bg-[#0B1120] text-slate-100 flex flex-col lg:flex-row'
      }
    >
      {/* 1. Desktop Full Sidebar (only >= 1024px and tall screens, never crowds phone landscape!) */}
      {!isPhoneLandscape && (
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-950/95 border-r border-amber-400/15 p-5 justify-between z-20 overflow-y-auto">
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
                    onClick={() => switchTab(item.key)}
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
                切换少年/少女主角与声线
              </button>
            </div>
          </div>

          {/* Bottom Audio / Speed / BGM / Accent Controls */}
          <div className="space-y-2.5 pt-4 mt-4 border-t border-slate-800/90">
            {/* Global Speech Speed Selector */}
            <div className="px-1 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-sky-400" />
                  英语语速
                </span>
                <span className="text-sky-300 font-black">{formattedSpeed}</span>
              </div>
              <div className="grid grid-cols-5 gap-1 rounded-lg bg-slate-900 border border-slate-800 p-0.5">
                {SPEED_OPTIONS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSpeechRate(spd)}
                    className={`py-1 rounded-md text-[10px] font-bold transition-colors ${
                      Math.abs(speechRate - spd) < 0.03
                        ? 'bg-sky-400 text-slate-950 font-black'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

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
      )}

      {/* 2. Phone Handheld Console Slim Left Rail (auto-activates in Native OR Forced Landscape!) */}
      {isPhoneLandscape && (
        <aside
          className={`${
            forcedLandscape ? 'sticky top-0 h-full shrink-0' : 'fixed inset-y-0 left-0'
          } w-16 bg-slate-950/96 border-r border-amber-400/25 z-40 flex flex-col items-center justify-between py-2 px-1 overflow-y-auto`}
        >
          <div className="flex flex-col items-center gap-1 w-full">
            {navItems.slice(0, 7).map((item) => {
              const Icon = item.icon;
              const isActive = !isInScene && tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => switchTab(item.key)}
                  className={`w-full py-1.5 rounded-xl flex flex-col items-center justify-center text-[9px] font-bold transition-colors ${
                    isActive
                      ? 'bg-amber-400/20 text-amber-300 border border-amber-400/45'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="mt-0.5 leading-none">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center gap-1.5 pt-2 border-t border-slate-800 w-full">
            <button
              type="button"
              onClick={cycleSpeechSpeed}
              className="w-full py-1.5 rounded-lg bg-slate-900 border border-sky-400/40 text-sky-300 text-[10px] font-black"
              title="切换全局语速"
            >
              {formattedSpeed}
            </button>
            <button
              type="button"
              onClick={toggleLandscapeFullscreen}
              className="w-full py-1.5 rounded-lg bg-amber-400/25 border border-amber-400/55 text-amber-200 flex flex-col items-center justify-center gap-0.5 text-[9px] font-black"
              title="退出横屏返回竖屏"
            >
              {forcedLandscape || isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span>{forcedLandscape ? '竖屏' : isFullscreen ? '退全屏' : '全屏'}</span>
            </button>
          </div>
        </aside>
      )}

      {/* 3. Mobile Portrait / Tablet Top Bar */}
      {!isPhoneLandscape && (
        <header className="lg:hidden sticky top-0 z-30 bg-slate-950/92 backdrop-blur-md border-b border-amber-400/20 px-3 py-2 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 font-serif font-black flex items-center justify-center text-xs shrink-0">
              7.5
            </div>
            <span className="font-black text-white text-xs sm:text-sm truncate">伦敦迷雾 90 天</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Global Speech Speed Quick Pill */}
            <button
              type="button"
              onClick={cycleSpeechSpeed}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-sky-400/45 text-sky-300 text-[11px] font-black active:scale-95"
              title="点击调节英语语速"
            >
              <Gauge className="w-3.5 h-3.5" />
              {formattedSpeed}
            </button>

            {/* 1-Tap Landscape Fullscreen Button */}
            <button
              type="button"
              onClick={toggleLandscapeFullscreen}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-400/20 border border-amber-400/50 text-amber-200 text-[11px] font-black active:scale-95"
              title="切换横屏全屏掌机模式"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>横屏</span>
            </button>

            <span className="hidden xs:inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 text-[11px] font-bold">
              <Flame className="w-3 h-3 text-amber-400" />
              {streak}
            </span>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 text-[11px] font-bold">
              <Coins className="w-3 h-3 text-amber-400" />
              {coins}
            </span>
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
              <Music className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>
      )}

      {/* Portrait Mobile Friendly Landscape Invitation Banner */}
      {isPhonePortrait && !dismissPortraitTip && (
        <div className="lg:hidden bg-gradient-to-r from-amber-500/20 via-indigo-950 to-sky-500/20 border-b border-amber-400/35 px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-100 font-bold min-w-0">
            <Smartphone className="w-4 h-4 text-amber-400 rotate-90 shrink-0" />
            <span className="truncate">横屏畅玩 2D 跑图与剧情画面更爽！</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleLandscapeFullscreen}
              className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[11px]"
            >
              一键横屏全屏
            </button>
            <button
              type="button"
              onClick={() => setDismissPortraitTip(true)}
              className="p-1 text-slate-400 hover:text-white"
              aria-label="关闭提示"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Landscape Guidance Toast (for browsers like iPhone Safari that require physical phone tilt) */}
      {landscapeToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md rounded-2xl bg-slate-950/95 border-2 border-amber-400/75 px-4 py-3 text-xs sm:text-sm font-bold text-amber-100 shadow-2xl text-center">
          {landscapeToast}
        </div>
      )}

      {/* Main Content Stage */}
      <main
        className={`flex-1 w-full mx-auto ${
          forcedLandscape
            ? 'px-2 py-2 max-w-none overflow-y-auto'
            : isPhoneLandscape
            ? 'pl-16 pr-2 py-2 max-w-none'
            : 'lg:ml-64 px-3 sm:px-6 lg:px-8 py-3 sm:py-6 pb-24 lg:pb-10 max-w-6xl'
        }`}
      >
        {renderMain()}
      </main>

      {/* Mobile Portrait Bottom Dock (5 Core Worlds) */}
      {!isInScene && !isPhoneLandscape && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-slate-950/95 backdrop-blur-md border-t border-amber-400/20 px-1.5 pt-1.5 safe-bottom grid grid-cols-5">
          {mobileDockItems.map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => switchTab(item.key)}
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
