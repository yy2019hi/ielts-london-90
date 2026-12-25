export type WeaponId =
  | 'sapphire_card'
  | 'soho_penblade'
  | 'lantern_staff'
  | 'oxford_halberd'
  | 'cambridge_twins';

export interface WeaponDef {
  id: WeaponId;
  nameZh: string;
  nameEn: string;
  price: number;
  baseDamage: number;
  critBonus: number; // e.g., 0.15 = +15%
  startApBonus: number; // extra starting AP in battle
  doubleStrikeChance: number; // 0 - 1
  goldBonus: number; // e.g., 0.25 = +25%
  beamColor: string;
  glowColor: string;
  loreZh: string;
  effectZh: string;
  gradientClass: string;
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'sapphire_card',
    nameZh: '蓝宝石新手词卡',
    nameEn: 'Sapphire Lexicon Card',
    price: 0,
    baseDamage: 20,
    critBonus: 0,
    startApBonus: 0,
    doubleStrikeChance: 0,
    goldBonus: 0,
    beamColor: '#38BDF8',
    glowColor: '#0284C7',
    loreZh: '亚瑟在帕丁顿车站送给你的入门魔导卡，能将 7.5+ 词汇化为蓝光斩击。',
    effectZh: '基础攻击 20 · 蓝光魔导斩击',
    gradientClass: 'from-sky-500 to-blue-600',
  },
  {
    id: 'soho_penblade',
    nameZh: '苏活钢笔长剑',
    nameEn: 'Soho Fountain Blade',
    price: 120,
    baseDamage: 26,
    critBonus: 0.15,
    startApBonus: 0,
    doubleStrikeChance: 0.1,
    goldBonus: 0.1,
    beamColor: '#FBBF24',
    glowColor: '#D97706',
    loreZh: '以维多利亚纯金钢笔尖锻造的细剑，挥动间划出炽热琥珀金弧光。',
    effectZh: '攻击 26 · 暴击 +15% · 金币 +10% · 琥珀金斩击',
    gradientClass: 'from-amber-400 to-orange-600',
  },
  {
    id: 'lantern_staff',
    nameZh: '迷雾提灯法杖',
    nameEn: 'Gaslamp Sonic Staff',
    price: 220,
    baseDamage: 30,
    critBonus: 0.2,
    startApBonus: 1,
    doubleStrikeChance: 0.12,
    goldBonus: 0.15,
    beamColor: '#2DD4BF',
    glowColor: '#0D9488',
    loreZh: '嵌有泰晤士河畔防雾煤气提灯的长杖，开局即充盈满格专注能量。',
    effectZh: '攻击 30 · 开局能量 +1⚡（满 3 起手）· 翡翠声波冲击',
    gradientClass: 'from-teal-400 to-emerald-600',
  },
  {
    id: 'oxford_halberd',
    nameZh: '牛津紫金裁决杖',
    nameEn: 'Oxford Sovereign Halberd',
    price: 360,
    baseDamage: 36,
    critBonus: 0.3,
    startApBonus: 1,
    doubleStrikeChance: 0.2,
    goldBonus: 0.2,
    beamColor: '#C084FC',
    glowColor: '#9333EA',
    loreZh: '仿黑雾考官权杖重铸的紫金裁决魔杖，专克长难句护盾与高阶魔物。',
    effectZh: '攻击 36 · 暴击 +30% · 20% 二连斩 · 紫雷贯穿特效',
    gradientClass: 'from-purple-500 to-fuchsia-600',
  },
  {
    id: 'cambridge_twins',
    nameZh: '剑桥圣光怀表双刃',
    nameEn: 'Cambridge Chrono Blades',
    price: 540,
    baseDamage: 44,
    critBonus: 0.4,
    startApBonus: 1,
    doubleStrikeChance: 0.35,
    goldBonus: 0.35,
    beamColor: '#FDE047',
    glowColor: '#F59E0B',
    loreZh: '传说级 Offer 猎人终极武装，掌控考场时间流速，挥斩金色星轨。',
    effectZh: '攻击 44 · 35% 触发二连斩 · 金币 +35% · 圣金星轨斩',
    gradientClass: 'from-yellow-300 via-amber-400 to-rose-500',
  },
];

export function getWeaponById(id: WeaponId): WeaponDef {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}
