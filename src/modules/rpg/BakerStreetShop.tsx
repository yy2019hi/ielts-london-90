import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Coins,
  FlaskConical,
  Watch,
  Droplets,
  Sparkles,
  ShoppingBag,
  Volume2,
  ShieldCheck,
  Swords,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { SHOP_ITEMS } from '../../data/shop_and_sides';
import { WEAPONS, type WeaponDef } from '../../data/weapons';
import { CHARACTERS } from '../../data/story_quests';
import { useGameStore } from '../../store/useGameStore';
import { playIeltsAudio, playSfx } from '../../engine/audio';
import type { ShopItem } from '../../types/rpg';

const ITEM_ICON_MAP = {
  potion: FlaskConical,
  watch: Watch,
  ink: Droplets,
  water: Sparkles,
};

export function BakerStreetShop() {
  const {
    coins,
    inventory,
    records,
    muted,
    equippedWeapon,
    ownedWeapons,
    buyShopItem,
    buyWeapon,
    equipWeapon,
    purifyOneCurseWithWater,
  } = useGameStore();

  const [shopTab, setShopTab] = useState<'weapons' | 'items'>('weapons');
  const [barnabyLine, setBarnabyLine] = useState({
    en: 'Welcome to Baker Street Forge & Emporium! Upgrade your weapon to unleash stronger slashes in the Wilderness and Word Spire!',
    zh: '欢迎来到贝克街武器锻造与补给铺！换一把趁手的传奇武器，跑图和战斗里的手持外观与斩击特效都会实时升级！',
  });

  const cursedCount = Object.values(records).filter((r) => r.isCursed).length;
  const barnaby = CHARACTERS.barnaby;

  const handleWeaponAction = (w: WeaponDef) => {
    if (ownedWeapons.includes(w.id)) {
      equipWeapon(w.id);
      playSfx('correct', muted);
      setBarnabyLine({
        en: `Equipped "${w.nameEn}"! Notice its new glow in your hand on the London map!`,
        zh: `已为你装备「${w.nameZh}」！现在回到伦敦地图或野外刷词区就能看到主角亲手握着它出招！`,
      });
      return;
    }
    if (coins < w.price) {
      playSfx('wrong', muted);
      setBarnabyLine({
        en: `You need ${w.price} London coins for "${w.nameEn}". Go hunt wild vocabulary monsters to farm coins fast!`,
        zh: `锻造「${w.nameZh}」需要 ${w.price} 枚伦敦币，先去「野外刷词」砍几只小怪赚金币吧！`,
      });
      return;
    }
    if (buyWeapon(w.id, w.price)) {
      playSfx('combo', muted);
      setBarnabyLine({
        en: `Forged and equipped "${w.nameEn}"! May your Band 7.5+ strikes cleave through the Babel Fog!`,
        zh: `锻造成功并已自动装备「${w.nameZh}」！快去野外刷词区试试它的全新斩击特效吧！`,
      });
    }
  };

  const handleBuyItem = (item: ShopItem) => {
    if (coins < item.price) {
      playSfx('wrong', muted);
      setBarnabyLine({
        en: 'Short on London coins? Clear a wild vocab monster or side bounty and come right back!',
        zh: '伦敦币不够啦？去野外刷词或支线悬赏赚赏金再来！',
      });
      return;
    }
    if (buyShopItem(item.id, item.price)) {
      playSfx('correct', muted);
      setBarnabyLine({
        en: `Splendid! Packed "${item.nameEn}" into your battle satchel.`,
        zh: `已将「${item.nameZh}」装进你的战斗背包！`,
      });
    }
  };

  const handleUseHolyWater = () => {
    const purified = purifyOneCurseWithWater();
    if (!purified) {
      playSfx('wrong', muted);
      return;
    }
    playSfx('combo', muted);
    setBarnabyLine({
      en: 'Poof! One stubborn Red Curse dissolved in emerald mist!',
      zh: '圣水生效！已直接净化祭坛里 1 张顽固红色诅咒卡！',
    });
  };

  return (
    <div className="space-y-5">
      {/* Shopkeeper Header */}
      <div className="rounded-3xl overflow-hidden border border-amber-400/35 bg-slate-950 text-white shadow-2xl">
        <div className="relative p-5 sm:p-6 overflow-hidden">
          <img
            src="./art/scene_cafe.jpg"
            alt="Baker Street Forge"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-rose-950/75 to-slate-950/85" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-24 h-32 rounded-2xl overflow-hidden border-2 border-amber-400/70 shadow-xl shrink-0 bg-slate-900">
              <img
                src={barnaby.portrait}
                alt={barnaby.nameZh}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-rose-700 text-white text-xs font-black">
                    {barnaby.nameZh}
                  </span>
                  <span className="text-xs text-amber-200 font-semibold">
                    Baker Street Forge & Shop · 武器锻造与道具铺
                  </span>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-black shadow-md">
                  <Coins className="w-4 h-4" />
                  <span>{coins} 伦敦币</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-amber-400/30">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm sm:text-base font-serif text-white leading-relaxed">
                    “{barnabyLine.en}”
                  </p>
                  <button
                    type="button"
                    onClick={() => playIeltsAudio({ text: barnabyLine.en, accent: 'uk' })}
                    className="p-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-300 mt-1">{barnabyLine.zh}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Tab Switcher: Weapons Forge vs Consumable Potions */}
      <div className="inline-flex rounded-2xl bg-slate-900 border border-amber-400/30 p-1 text-xs sm:text-sm font-black">
        <button
          type="button"
          onClick={() => setShopTab('weapons')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl transition-all ${
            shopTab === 'weapons'
              ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>武器锻造库 ({ownedWeapons.length}/{WEAPONS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setShopTab('items')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl transition-all ${
            shopTab === 'items'
              ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <FlaskConical className="w-4 h-4" />
          <span>战斗药水与道具</span>
        </button>
      </div>

      {/* Weapons Forge Grid */}
      {shopTab === 'weapons' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WEAPONS.map((w) => {
            const isOwned = ownedWeapons.includes(w.id);
            const isEquipped = equippedWeapon === w.id;
            const canAfford = coins >= w.price;

            return (
              <motion.div
                key={w.id}
                whileHover={{ y: -2 }}
                className={`rounded-2xl p-5 border-2 text-white flex flex-col justify-between gap-4 shadow-lg ${
                  isEquipped
                    ? 'bg-slate-900 border-amber-400 ring-2 ring-amber-400/25'
                    : 'bg-slate-900/95 border-slate-700/90 hover:border-amber-400/50'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${w.gradientClass} text-slate-950 flex items-center justify-center shrink-0 shadow-lg`}
                      >
                        <Swords className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-base font-black text-white">{w.nameZh}</h3>
                        <div className="text-[11px] font-semibold text-slate-400">{w.nameEn}</div>
                      </div>
                    </div>

                    {isEquipped && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-black shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 装备中
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{w.loreZh}</p>

                  {/* Weapon Stats Badges */}
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-amber-300">
                      攻击力 {w.baseDamage}
                    </span>
                    {w.critBonus > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-rose-300">
                        暴击 +{Math.round(w.critBonus * 100)}%
                      </span>
                    )}
                    {w.startApBonus > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-cyan-300 inline-flex items-center gap-0.5">
                        <Zap className="w-3 h-3" /> 起手 +{w.startApBonus} AP
                      </span>
                    )}
                    {w.doubleStrikeChance > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-purple-300">
                        {Math.round(w.doubleStrikeChance * 100)}% 二连斩
                      </span>
                    )}
                    {w.goldBonus > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-emerald-300">
                        金币 +{Math.round(w.goldBonus * 100)}%
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isEquipped}
                  onClick={() => handleWeaponAction(w)}
                  className={`w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm transition-all active:scale-95 ${
                    isEquipped
                      ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-default'
                      : isOwned
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : canAfford
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isEquipped
                    ? '当前正在手持出战'
                    : isOwned
                    ? '切换装备这把武器'
                    : `锻造并装备 · ${w.price} 伦敦币`}
                </button>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SHOP_ITEMS.map((item) => {
            const Icon = ITEM_ICON_MAP[item.icon];
            const owned = inventory[item.id] ?? 0;
            const canAfford = coins >= item.price;

            return (
              <motion.div
                key={item.id}
                whileHover={{ y: -2 }}
                className="rounded-2xl bg-slate-900/95 border border-slate-700/90 hover:border-amber-400/45 p-5 text-white flex flex-col justify-between gap-4 shadow-lg"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.colorClass} text-white flex items-center justify-center shrink-0 shadow-lg`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-extrabold text-base text-white">{item.nameZh}</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-xs font-bold text-amber-300">
                        持有 x{owned}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-400">{item.nameEn}</div>
                    <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                      {item.descZh}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleBuyItem(item)}
                    className={`flex-1 py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-95 ${
                      canAfford
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>购买 · {item.price} 金币</span>
                  </button>

                  {item.id === 'holy_water' && owned > 0 && cursedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleUseHolyWater}
                      className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      立刻净化 1 张
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
