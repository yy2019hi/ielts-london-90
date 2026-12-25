import { Swords, SearchCheck, Trophy, ArrowRight, Sparkles } from 'lucide-react';
import type { BlitzMode } from '../hub/LondonHub';

interface UpcomingDungeonsProps {
  onStartListeningTrial: (mode: BlitzMode) => void;
}

export function UpcomingDungeons({ onStartListeningTrial }: UpcomingDungeonsProps) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">伦敦高阶副本版图（V2 / V3 乐高扩展）</h1>
        <p className="text-sm text-muted mt-0.5">
          按照总蓝图分期解锁——你在 V1 积累的词库掌握度和红色诅咒卡将无缝继承到以下副本
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* V2 Roguelike Spire */}
        <div className="card-base p-6 border-t-4 border-t-card-colloc flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Swords className="w-6 h-6" />
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                V2 下一期开发
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-ink">考鸭词塔 · Roguelike 卡牌</h2>
            <p className="text-sm text-gray-600 mt-2 leading-relaxed">
              爬塔冲刺 Band 6.0 → 8.5。单词变攻击卡，连续打出合法学术搭配触发 <strong>2.0x Combo 暴击</strong>；精英怪带长难句护盾，Boss 放招前只给 10 秒英/澳口音盲听提示！
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-muted">
              <li>• 自动把你 V1 的红色诅咒卡塞进战斗卡组逼你净化</li>
              <li>• 遗物构筑：英音助听器、词根透视镜、连击放大器</li>
            </ul>
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100 text-xs font-semibold text-amber-700 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            V1 跑通顺手后，随时告诉 AI 启动 V2 词塔模块！
          </div>
        </div>

        {/* V3 London Hearing Room */}
        <div className="card-base p-6 border-t-4 border-t-card-listen flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <SearchCheck className="w-6 h-6" />
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                V3 完整案件 · V1 已开先导试玩
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-ink">伦敦听证所 · 推理破案</h2>
            <p className="text-sm text-gray-600 mt-2 leading-relaxed">
              1:1 映射雅思听力 Part 1–4 真实场景（租房纠纷、博物馆失窃、剑桥实验复盘、海洋生态听证）。拖拉波形抓同义替换矛盾，按下「异议！」当庭破案。
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-muted">
              <li>• V1 已内置 8 段英/澳口音 Part 1–4 先导听辨微案</li>
              <li>• V3 将扩充为多轮证人盘问 + 完整波形切片精听</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onStartListeningTrial('listening')}
            className="mt-5 w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            先试玩 V1 英澳 Part 1–4 听辨突击
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Every 14 Days Mock Boss */}
      <div className="card-base p-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-london text-white flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-ink">每 14 天模考 Boss 战 & 云端分手卡（V3–V4）</h3>
            <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
              限时混合大考动态定级 Band 分，通关解锁伦敦名校地标徽章与可分享至小红书的战报卡片；V4 接入 Supabase 实现手机电脑云同步与早鸟激活码变现。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
