import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AccentType, DailyChecklist, FSRSRecord, SkillDomain, WordCard } from '../types/ielts';
import type { HeroGender, ShopItemId } from '../types/rpg';
import type { WeaponId } from '../data/weapons';
import { applyCardReview, type ReviewOutcome } from '../engine/fsrs';

function getTodayKey(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getDefaultExamDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 90);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function createFreshDaily(date: string): DailyChecklist {
  return {
    date,
    paraphraseDone: false,
    collocationDone: false,
    grammarDone: false,
    listeningDone: false,
  };
}

const DEFAULT_INVENTORY: Record<ShopItemId, number> = {
  potion_flatwhite: 1,
  watch_slow: 1,
  ink_breaker: 1,
  holy_water: 0,
};

export interface MockExamRecord {
  setId: string;
  date: string;
  listeningBand: number;
  readingBand: number;
  writingBand: number;
  speakingBand: number;
  overallBand: number;
}

interface GameState {
  targetBand: number;
  examDate: string;
  streak: number;
  lastActiveDate: string | null;
  coins: number;
  xp: number;
  accent: AccentType;
  speechRate: number;
  muted: boolean;
  bgmEnabled: boolean;
  immersionMode: boolean;
  blindModeDefault: boolean;
  records: Record<string, FSRSRecord>;
  daily: DailyChecklist;
  totalSessions: number;

  // RPG Hero, Weapons & Adventure Progression
  heroGender: HeroGender;
  heroName: string;
  equippedWeapon: WeaponId;
  ownedWeapons: WeaponId[];
  prologueSeen: boolean;
  completedChapters: string[];
  completedSides: string[];
  relics: string[];
  inventory: Record<ShopItemId, number>;
  claimedMysteryDate: string | null;
  freeRoamUnlocked: boolean;

  // Personal True-Exam Companion & Mock Exam History
  customWords: WordCard[];
  mockHistory: MockExamRecord[];
  wildMonstersSlain: number;

  recordAnswer: (
    cardId: string,
    domain: SkillDomain,
    correct: boolean,
    fast?: boolean
  ) => ReviewOutcome;
  completeSession: (
    mode: 'paraphrase' | 'collocation' | 'grammar' | 'listening' | 'curse_review',
    coinsEarned: number,
    xpEarned: number
  ) => void;
  setHeroProfile: (gender: HeroGender, name: string) => void;
  buyWeapon: (weaponId: WeaponId, price: number) => boolean;
  equipWeapon: (weaponId: WeaponId) => void;
  recordWildHuntVictory: (coinsEarned: number, xpEarned: number) => void;
  addCustomWords: (words: WordCard[]) => void;
  removeCustomWord: (id: string) => void;
  saveMockExamResult: (rec: MockExamRecord) => void;
  markPrologueSeen: (bonusCoins?: number) => void;
  completeChapter: (chapterId: string, relicId: string, bonusCoins: number, bonusXp: number) => void;
  completeSideCase: (sideId: string, bonusCoins: number, bonusXp: number, rewardItem?: ShopItemId) => void;
  buyShopItem: (itemId: ShopItemId, price: number) => boolean;
  useShopItem: (itemId: ShopItemId) => boolean;
  purifyOneCurseWithWater: () => string | null;
  claimMysteryReward: (coins: number, itemId: ShopItemId) => void;
  toggleFreeRoam: () => void;
  toggleBgm: () => void;
  toggleImmersionMode: () => void;
  setAccent: (accent: AccentType) => void;
  setSpeechRate: (rate: number) => void;
  toggleMute: () => void;
  toggleBlindModeDefault: () => void;
  setTargetBand: (band: number) => void;
  setExamDate: (isoDate: string) => void;
  resetProgress: () => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      targetBand: 7.5,
      examDate: getDefaultExamDate(),
      streak: 1,
      lastActiveDate: getTodayKey(),
      coins: 120,
      xp: 0,
      accent: 'uk',
      speechRate: 1.0,
      muted: false,
      bgmEnabled: true,
      immersionMode: false,
      blindModeDefault: false,
      records: {},
      daily: createFreshDaily(getTodayKey()),
      totalSessions: 0,

      heroGender: 'boy',
      heroName: '林舟',
      equippedWeapon: 'sapphire_card',
      ownedWeapons: ['sapphire_card'],
      prologueSeen: false,
      completedChapters: [],
      completedSides: [],
      relics: [],
      inventory: { ...DEFAULT_INVENTORY },
      claimedMysteryDate: null,
      freeRoamUnlocked: false,

      customWords: [],
      mockHistory: [],
      wildMonstersSlain: 0,

      recordAnswer: (cardId, domain, correct, fast = false) => {
        const currentRecords = get().records;
        const outcome = applyCardReview(currentRecords[cardId], cardId, domain, correct, fast);
        set((state) => ({
          records: {
            ...state.records,
            [cardId]: outcome.record,
          },
          coins: state.coins + (outcome.justPurified ? 20 : 0),
        }));
        return outcome;
      },

      completeSession: (mode, coinsEarned, xpEarned) => {
        const today = getTodayKey();
        set((state) => {
          const prevDate = state.lastActiveDate;
          let nextStreak = state.streak;

          if (prevDate !== today) {
            if (prevDate) {
              const prevMs = new Date(prevDate + 'T00:00:00').getTime();
              const todayMs = new Date(today + 'T00:00:00').getTime();
              const diffDays = Math.round((todayMs - prevMs) / (1000 * 60 * 60 * 24));
              nextStreak = diffDays === 1 ? state.streak + 1 : 1;
            } else {
              nextStreak = 1;
            }
          }

          const currentDaily =
            state.daily.date === today ? { ...state.daily } : createFreshDaily(today);

          if (mode === 'paraphrase') currentDaily.paraphraseDone = true;
          if (mode === 'collocation') currentDaily.collocationDone = true;
          if (mode === 'grammar') currentDaily.grammarDone = true;
          if (mode === 'listening') currentDaily.listeningDone = true;

          const coinMultiplier = state.relics.includes('relic_flat_white') ? 1.15 : 1;
          const xpMultiplier = state.relics.includes('relic_quill') ? 1.25 : 1;

          return {
            coins: state.coins + Math.round(coinsEarned * coinMultiplier),
            xp: state.xp + Math.round(xpEarned * xpMultiplier),
            streak: nextStreak,
            lastActiveDate: today,
            daily: currentDaily,
            totalSessions: state.totalSessions + 1,
          };
        });
      },

      setHeroProfile: (heroGender, heroName) =>
        set({ heroGender, heroName: heroName.trim() || '林舟' }),

      buyWeapon: (weaponId, price) => {
        const state = get();
        if (state.ownedWeapons.includes(weaponId)) {
          set({ equippedWeapon: weaponId });
          return true;
        }
        if (state.coins < price) return false;
        set({
          coins: state.coins - price,
          ownedWeapons: [...state.ownedWeapons, weaponId],
          equippedWeapon: weaponId,
        });
        return true;
      },

      equipWeapon: (weaponId) => {
        if (get().ownedWeapons.includes(weaponId)) {
          set({ equippedWeapon: weaponId });
        }
      },

      recordWildHuntVictory: (coinsEarned, xpEarned) =>
        set((state) => ({
          coins: state.coins + coinsEarned,
          xp: state.xp + xpEarned,
          wildMonstersSlain: state.wildMonstersSlain + 1,
        })),

      addCustomWords: (words) =>
        set((state) => {
          const existingIds = new Set(state.customWords.map((w) => w.word.toLowerCase()));
          const fresh = words.filter((w) => !existingIds.has(w.word.toLowerCase()));
          return { customWords: [...fresh, ...state.customWords] };
        }),

      removeCustomWord: (id) =>
        set((state) => ({
          customWords: state.customWords.filter((w) => w.id !== id),
        })),

      saveMockExamResult: (rec) =>
        set((state) => ({
          mockHistory: [rec, ...state.mockHistory.slice(0, 14)],
          coins: state.coins + 120,
          xp: state.xp + 200,
        })),

      markPrologueSeen: (bonusCoins = 0) =>
        set((state) => ({
          prologueSeen: true,
          coins: state.coins + bonusCoins,
        })),

      completeChapter: (chapterId, relicId, bonusCoins, bonusXp) =>
        set((state) => {
          const alreadyDone = state.completedChapters.includes(chapterId);
          return {
            completedChapters: alreadyDone
              ? state.completedChapters
              : [...state.completedChapters, chapterId],
            relics: state.relics.includes(relicId) ? state.relics : [...state.relics, relicId],
            coins: state.coins + (alreadyDone ? Math.round(bonusCoins * 0.4) : bonusCoins),
            xp: state.xp + (alreadyDone ? Math.round(bonusXp * 0.4) : bonusXp),
          };
        }),

      completeSideCase: (sideId, bonusCoins, bonusXp, rewardItem) =>
        set((state) => {
          const already = state.completedSides.includes(sideId);
          const nextInv = { ...state.inventory };
          if (rewardItem) {
            nextInv[rewardItem] = (nextInv[rewardItem] ?? 0) + 1;
          }
          return {
            completedSides: already ? state.completedSides : [...state.completedSides, sideId],
            coins: state.coins + (already ? Math.round(bonusCoins * 0.5) : bonusCoins),
            xp: state.xp + (already ? Math.round(bonusXp * 0.5) : bonusXp),
            inventory: nextInv,
          };
        }),

      buyShopItem: (itemId, price) => {
        const state = get();
        if (state.coins < price) return false;
        set({
          coins: state.coins - price,
          inventory: {
            ...state.inventory,
            [itemId]: (state.inventory[itemId] ?? 0) + 1,
          },
        });
        return true;
      },

      useShopItem: (itemId) => {
        const state = get();
        const qty = state.inventory[itemId] ?? 0;
        if (qty <= 0) return false;
        set({
          inventory: {
            ...state.inventory,
            [itemId]: qty - 1,
          },
        });
        return true;
      },

      purifyOneCurseWithWater: () => {
        const state = get();
        if ((state.inventory.holy_water ?? 0) <= 0) return null;
        const cursed = Object.values(state.records).find((r) => r.isCursed);
        if (!cursed) return null;
        set({
          inventory: {
            ...state.inventory,
            holy_water: state.inventory.holy_water - 1,
          },
          records: {
            ...state.records,
            [cursed.cardId]: {
              ...cursed,
              isCursed: false,
              cleanseStreak: 0,
            },
          },
        });
        return cursed.cardId;
      },

      claimMysteryReward: (coins, itemId) =>
        set((state) => ({
          claimedMysteryDate: getTodayKey(),
          coins: state.coins + coins,
          xp: state.xp + 40,
          inventory: {
            ...state.inventory,
            [itemId]: (state.inventory[itemId] ?? 0) + 1,
          },
        })),

      toggleFreeRoam: () => set((s) => ({ freeRoamUnlocked: !s.freeRoamUnlocked })),
      toggleBgm: () => set((s) => ({ bgmEnabled: !s.bgmEnabled })),
      toggleImmersionMode: () => set((s) => ({ immersionMode: !s.immersionMode })),
      setAccent: (accent) => set({ accent }),
      setSpeechRate: (speechRate) => set({ speechRate: Math.max(0.65, Math.min(1.4, speechRate)) }),
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      toggleBlindModeDefault: () => set((s) => ({ blindModeDefault: !s.blindModeDefault })),
      setTargetBand: (targetBand) => set({ targetBand }),
      setExamDate: (examDate) => set({ examDate }),
      resetProgress: () =>
        set({
          streak: 1,
          lastActiveDate: getTodayKey(),
          coins: 120,
          xp: 0,
          records: {},
          daily: createFreshDaily(getTodayKey()),
          totalSessions: 0,
          equippedWeapon: 'sapphire_card',
          ownedWeapons: ['sapphire_card'],
          prologueSeen: false,
          completedChapters: [],
          completedSides: [],
          relics: [],
          inventory: { ...DEFAULT_INVENTORY },
          claimedMysteryDate: null,
          freeRoamUnlocked: false,
          customWords: [],
          mockHistory: [],
          wildMonstersSlain: 0,
        }),
    }),
    {
      name: 'london90-v3-adventure-storage',
    }
  )
);

export function getHeroPortrait(gender: HeroGender): string {
  return gender === 'girl' ? './art/hero_girl.jpg' : './art/hero_boy.jpg';
}

export function getDaysUntilExam(examDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(examDate + 'T00:00:00');
  const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export function getHunterLevel(xp: number): { level: number; title: string; progressPct: number } {
  const level = Math.floor(xp / 150) + 1;
  const progressPct = Math.round(((xp % 150) / 150) * 100);
  const titles = [
    '帕丁顿初来者',
    '苏活区见习猎人',
    '词塔破雾勇者',
    '泰晤士听证侦探',
    '牛津 7.5+ 猎人',
    '伦敦学术传奇',
  ];
  const title = titles[Math.min(titles.length - 1, level - 1)];
  return { level, title, progressPct };
}
