import { motion } from 'framer-motion';
import { Award, Coins, Flame, RotateCcw, Map, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { SessionSummary } from '../types/ielts';

interface SessionResultModalProps {
  summary: SessionSummary;
  onReplay: () => void;
  onExit: () => void;
}

const MODE_LABELS: Record<SessionSummary['mode'], string> = {
  paraphrase: '同义替换防线',
  collocation: '搭配闪电配对',
  grammar: '语法断桥冲刺',
  listening: '英澳听辨突击',
  curse_review: '红色诅咒净化战',
};

export function SessionResultModal({ summary, onReplay, onExit }: SessionResultModalProps) {
  const accuracy =
    summary.totalCount > 0 ? Math.round((summary.correctCount / summary.totalCount) * 100) : 0;

  const bandTag =
    accuracy >= 90 ? 'Band 8.0+ 级别发挥' : accuracy >= 75 ? 'Band 7.5 稳步达标' : '继续磨砺 7.5+ 精度';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-lg mx-auto card-base p-6 sm:p-8 text-center"
    >
      <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-london flex items-center justify-center mb-4">
        <Award className="w-9 h-9" />
      </div>

      <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-london mb-2">
        {MODE_LABELS[summary.mode]} · 战报
      </span>
      <h2 className="text-2xl font-bold text-ink">{bandTag}</h2>
      <p className="text-sm text-muted mt-1">
        本次作答 {summary.correctCount} / {summary.totalCount} 题，FSRS 遗忘曲线已自动更新下次复习节点。
      </p>

      <div className="grid grid-cols-3 gap-3 my-6">
        <div className="rounded-xl bg-canvas border border-gray-200/70 p-3">
          <div className="text-xs text-muted">准确率</div>
          <div className="text-2xl font-extrabold text-london mt-0.5">{accuracy}%</div>
        </div>
        <div className="rounded-xl bg-canvas border border-gray-200/70 p-3">
          <div className="text-xs text-muted flex items-center justify-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            最高连击
          </div>
          <div className="text-2xl font-extrabold text-amber-600 mt-0.5">x{summary.maxCombo}</div>
        </div>
        <div className="rounded-xl bg-canvas border border-gray-200/70 p-3">
          <div className="text-xs text-muted flex items-center justify-center gap-1">
            <Coins className="w-3.5 h-3.5 text-amber-500" />
            获得金币
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-0.5">+{summary.coinsEarned}</div>
        </div>
      </div>

      <div className="space-y-2 mb-6 text-left">
        {summary.purifiedIds.length > 0 && (
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              成功净化 <strong>{summary.purifiedIds.length}</strong> 张红色诅咒卡！额外奖励 +{summary.purifiedIds.length * 20} 金币
            </span>
          </div>
        )}
        {summary.wrongIds.length > 0 && (
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              新增/保留 <strong>{summary.wrongIds.length}</strong> 张红色诅咒卡，已自动存入「诅咒错题本」等待净化。
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onReplay}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-london hover:bg-london-accent text-white font-semibold transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          再来一局
        </button>
        <button
          type="button"
          onClick={onExit}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white hover:bg-gray-50 text-ink border border-gray-200 font-semibold transition-colors"
        >
          <Map className="w-4 h-4" />
          返回伦敦地图
        </button>
      </div>
    </motion.div>
  );
}
