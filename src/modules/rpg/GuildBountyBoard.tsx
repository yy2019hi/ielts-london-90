import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ScrollText,
  Coins,
  Swords,
  CheckCircle2,
  Sparkles,
  Gift,
  Check,
  X,
} from 'lucide-react';
import { MYSTERY_ENCOUNTERS, SHOP_ITEMS, SIDE_CASES } from '../../data/shop_and_sides';
import { CHARACTERS } from '../../data/story_quests';
import { useGameStore } from '../../store/useGameStore';
import { shuffleArray } from '../../engine/fsrs';
import { playSfx } from '../../engine/audio';
import type { SideCase } from '../../types/rpg';

interface GuildBountyBoardProps {
  onStartSideCase: (side: SideCase) => void;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function GuildBountyBoard({ onStartSideCase }: GuildBountyBoardProps) {
  const { completedSides, claimedMysteryDate, claimMysteryReward, muted } = useGameStore();

  const today = getTodayKey();
  const mysteryAlreadyClaimed = claimedMysteryDate === today;
  const dailyMystery = MYSTERY_ENCOUNTERS[new Date().getDate() % MYSTERY_ENCOUNTERS.length];

  const [mysteryOpen, setMysteryOpen] = useState(false);
  const [mysteryOptions] = useState(() =>
    shuffleArray([dailyMystery.answer, ...dailyMystery.distractors])
  );
  const [mysteryChoice, setMysteryChoice] = useState<string | null>(null);

  const handleMysteryPick = (opt: string) => {
    if (mysteryChoice) return;
    setMysteryChoice(opt);
    if (opt === dailyMystery.answer) {
      playSfx('combo', muted);
      claimMysteryReward(dailyMystery.rewardCoins, dailyMystery.rewardItemId);
    } else {
      playSfx('wrong', muted);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-amber-400" />
            贝克街支线悬赏板 & 奇遇探索
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            自由接取伦敦街头支线案件，刷金币买商店道具，挑战每日隐藏彩蛋宝箱
          </p>
        </div>
      </div>

      {/* Daily London Street Mystery Chest */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-950/75 via-slate-900 to-indigo-950/80 border-2 border-amber-400/45 p-5 text-white shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-lg">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                今日街头探索奇遇 · {dailyMystery.locationZh}
              </div>
              <h2 className="text-lg font-black mt-0.5">{dailyMystery.titleZh}</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                解开 1 道 Band 8.0 雾都彩蛋谜题，直接赢取 +{dailyMystery.rewardCoins} 伦敦币 + 商店道具！
              </p>
            </div>
          </div>

          {mysteryAlreadyClaimed ? (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              今日奇遇已开启
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setMysteryOpen((v) => !v)}
              className="py-2.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shrink-0 transition-transform active:scale-95"
            >
              {mysteryOpen ? '收起宝箱' : '调查神秘宝箱 ✦'}
            </button>
          )}
        </div>

        {mysteryOpen && !mysteryAlreadyClaimed && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 pt-4 border-t border-amber-400/25 space-y-3"
          >
            <p className="text-sm font-serif text-amber-100">{dailyMystery.promptEn}</p>
            <p className="text-xs text-slate-300">{dailyMystery.promptZh}</p>
            <div className="p-3.5 rounded-xl bg-slate-950/85 border border-slate-700 font-serif text-base text-white">
              {dailyMystery.questionEn}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {mysteryOptions.map((opt) => {
                const isRight = opt === dailyMystery.answer;
                const isPicked = mysteryChoice === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(mysteryChoice)}
                    onClick={() => handleMysteryPick(opt)}
                    className={`p-3 rounded-xl border-2 text-left font-bold text-sm flex items-center justify-between ${
                      !mysteryChoice
                        ? 'bg-slate-900 border-slate-700 hover:border-amber-400 text-white'
                        : isRight
                        ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                        : isPicked
                        ? 'bg-red-950 border-red-500 text-red-200'
                        : 'bg-slate-900/50 border-slate-800 text-slate-500'
                    }`}
                  >
                    <span>{opt}</span>
                    {mysteryChoice && isRight && <Check className="w-4 h-4 text-emerald-400" />}
                    {mysteryChoice && isPicked && !isRight && <X className="w-4 h-4 text-red-400" />}
                  </button>
                );
              })}
            </div>
            {mysteryChoice && (
              <div className="p-3 rounded-xl bg-slate-950/80 border border-amber-400/30 text-xs text-amber-100">
                {mysteryChoice === dailyMystery.answer ? '🎉 宝箱开启成功！已发放金币与道具！ ' : '宝箱暂未开启，明天再来挑战！ '}
                {dailyMystery.explainZh}
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* 4 Side Case Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SIDE_CASES.map((side) => {
          const client = CHARACTERS[side.client];
          const cleared = completedSides.includes(side.id);
          const rewardItem = side.rewardItemId
            ? SHOP_ITEMS.find((i) => i.id === side.rewardItemId)
            : null;

          return (
            <div
              key={side.id}
              className="rounded-2xl overflow-hidden bg-slate-900/95 border border-slate-700/90 hover:border-amber-400/50 text-white flex flex-col justify-between shadow-lg transition-all"
            >
              <div>
                {/* Mini Scene Header */}
                <div className="relative h-28 p-4 flex items-end justify-between overflow-hidden">
                  <img
                    src={side.sceneImage}
                    alt={side.titleZh}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

                  <div className="relative z-10 flex items-center gap-2.5">
                    {client.portrait && (
                      <div className="w-11 h-11 rounded-xl overflow-hidden border border-amber-400/60 shrink-0">
                        <img
                          src={client.portrait}
                          alt={client.nameZh}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    )}
                    <div>
                      <span className="text-[11px] font-bold text-amber-300">
                        委托人：{client.nameZh} · {side.band}
                      </span>
                      <h3 className="text-base font-black text-white leading-tight">{side.titleZh}</h3>
                    </div>
                  </div>

                  {cleared && (
                    <span className="relative z-10 px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold">
                      已完成
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-2">
                  <p className="text-xs sm:text-sm font-serif italic text-slate-200 leading-relaxed">
                    “{side.briefEn}”
                  </p>
                  <p className="text-xs text-slate-400">{side.briefZh}</p>
                  <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-bold">
                      <Coins className="w-3.5 h-3.5" /> +{side.rewardCoins} 金币
                    </span>
                    {rewardItem && (
                      <span className="px-2.5 py-1 rounded-lg bg-purple-950/70 border border-purple-400/35 text-purple-200 font-bold">
                        掉落：{rewardItem.nameZh}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 pt-0">
                <button
                  type="button"
                  onClick={() => onStartSideCase(side)}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-transform active:scale-95"
                >
                  <Swords className="w-4 h-4" />
                  <span>{cleared ? '再次刷取悬赏' : `迎战 ${side.enemyNameZh}`}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
