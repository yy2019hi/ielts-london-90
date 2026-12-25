import { useState } from 'react';
import { Zap, Eye, Flame, Heart, Backpack, FlaskConical, Watch, Droplets } from 'lucide-react';
import { useGameStore } from '../../../store/useGameStore';
import type { ShopItemId } from '../../../types/rpg';

interface BattleSkillDockProps {
  energy: number;
  maxEnergy?: number;
  surgeActive: boolean;
  canEliminate: boolean;
  disabled?: boolean;
  onUseInsight: () => void; // Cost 1 AP: eliminate 2 wrong options
  onUseSurge: () => void; // Cost 2 AP: 2x damage next hit
  onUseHeal: () => void; // Cost 2 AP: +30 HP
  onUseItem: (itemId: ShopItemId) => void;
}

export function BattleSkillDock({
  energy,
  maxEnergy = 3,
  surgeActive,
  canEliminate,
  disabled = false,
  onUseInsight,
  onUseSurge,
  onUseHeal,
  onUseItem,
}: BattleSkillDockProps) {
  const { inventory } = useGameStore();
  const [bagOpen, setBagOpen] = useState(false);

  const totalBattleItems =
    (inventory.potion_flatwhite ?? 0) +
    (inventory.watch_slow ?? 0) +
    (inventory.ink_breaker ?? 0);

  return (
    <div className="rounded-2xl bg-slate-900/95 border border-amber-400/25 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Energy Crystals */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-extrabold text-amber-300 mr-1">能量 AP</span>
          {Array.from({ length: maxEnergy }).map((_, i) => {
            const lit = i < energy;
            return (
              <span
                key={i}
                className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all ${
                  lit
                    ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.6)]'
                    : 'bg-slate-800 border-slate-700 text-slate-600'
                }`}
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
              </span>
            );
          })}
        </div>

        {/* 3 Active Skills + Bag Toggle */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || energy < 1 || !canEliminate}
            onClick={onUseInsight}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/35 disabled:opacity-35 border border-blue-400/40 text-blue-200 text-xs font-bold transition-colors"
            title="消耗 1 能量：排掉 2 个错误选项"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>破雾透视</span>
            <span className="text-[10px] text-amber-300">1⚡</span>
          </button>

          <button
            type="button"
            disabled={disabled || energy < 2 || surgeActive}
            onClick={onUseSurge}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors disabled:opacity-35 ${
              surgeActive
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : 'bg-amber-500/20 hover:bg-amber-500/35 border-amber-400/40 text-amber-200'
            }`}
            title="消耗 2 能量：本回合答对造成 2.0 倍暴击伤害"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{surgeActive ? '2x暴击就绪!' : '牛津暴击斩'}</span>
            {!surgeActive && <span className="text-[10px] text-amber-300">2⚡</span>}
          </button>

          <button
            type="button"
            disabled={disabled || energy < 2}
            onClick={onUseHeal}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 disabled:opacity-35 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition-colors"
            title="消耗 2 能量：立刻回复 +30 HP"
          >
            <Heart className="w-3.5 h-3.5" />
            <span>伯爵茶回血</span>
            <span className="text-[10px] text-amber-300">2⚡</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => setBagOpen((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
              bagOpen
                ? 'bg-purple-500 text-white border-purple-300'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
            }`}
          >
            <Backpack className="w-3.5 h-3.5" />
            <span>道具({totalBattleItems})</span>
          </button>
        </div>
      </div>

      {/* Expandable Consumables Pocket */}
      {bagOpen && (
        <div className="pt-2 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            disabled={disabled || (inventory.potion_flatwhite ?? 0) <= 0}
            onClick={() => {
              onUseItem('potion_flatwhite');
              setBagOpen(false);
            }}
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-950/60 hover:bg-amber-900/70 disabled:opacity-40 border border-amber-500/40 text-left text-xs"
          >
            <span className="flex items-center gap-1.5 font-bold text-amber-200">
              <FlaskConical className="w-3.5 h-3.5" />
              澳白药水 (+45 HP)
            </span>
            <span className="font-black text-white">x{inventory.potion_flatwhite ?? 0}</span>
          </button>

          <button
            type="button"
            disabled={disabled || (inventory.watch_slow ?? 0) <= 0 || !canEliminate}
            onClick={() => {
              onUseItem('watch_slow');
              setBagOpen(false);
            }}
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-950/60 hover:bg-blue-900/70 disabled:opacity-40 border border-blue-500/40 text-left text-xs"
          >
            <span className="flex items-center gap-1.5 font-bold text-blue-200">
              <Watch className="w-3.5 h-3.5" />
              消雾怀表 (排错2项)
            </span>
            <span className="font-black text-white">x{inventory.watch_slow ?? 0}</span>
          </button>

          <button
            type="button"
            disabled={disabled || (inventory.ink_breaker ?? 0) <= 0}
            onClick={() => {
              onUseItem('ink_breaker');
              setBagOpen(false);
            }}
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-purple-950/60 hover:bg-purple-900/70 disabled:opacity-40 border border-purple-500/40 text-left text-xs"
          >
            <span className="flex items-center gap-1.5 font-bold text-purple-200">
              <Droplets className="w-3.5 h-3.5" />
              破盾圣墨 (30真伤)
            </span>
            <span className="font-black text-white">x{inventory.ink_breaker ?? 0}</span>
          </button>
        </div>
      )}
    </div>
  );
}
