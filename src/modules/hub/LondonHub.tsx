import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Flame,
  Coins,
  CheckCircle2,
  Circle,
  Sparkles,
  BookOpen,
  Layers,
  GitBranch,
  Headphones,
  AlertTriangle,
  SlidersHorizontal,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { useGameStore, getDaysUntilExam } from '../../store/useGameStore';
import { DOMAIN_TOTALS } from '../../data';
import { estimateBandFromRecords } from '../../engine/bandEstimator';
import { RadarChart } from '../../components/RadarChart';

export type BlitzMode = 'paraphrase' | 'collocation' | 'grammar' | 'listening';

interface LondonHubProps {
  onStartMode: (mode: BlitzMode) => void;
  onOpenCurses: () => void;
  onOpenDungeons: () => void;
}

const LANDMARKS = [
  { day: 1, name: '大英图书馆', band: '6.0', desc: '建立 7.5+ 同义替换基底' },
  { day: 14, name: '伦敦政经 LSE', band: '6.5', desc: '首次 14 天模考 Boss 战' },
  { day: 42, name: '牛津拉德克利夫', band: '7.0', desc: '攻克长难句与学术搭配' },
  { day: 70, name: '剑桥国王学院', band: '7.5', desc: '英澳 Part 3-4 全盲听' },
  { day: 90, name: 'Offer 收割日', band: '7.5+', desc: '决战考场，分手雅思' },
];

export function LondonHub({ onStartMode, onOpenCurses, onOpenDungeons }: LondonHubProps) {
  const {
    targetBand,
    examDate,
    streak,
    coins,
    records,
    daily,
    setTargetBand,
    setExamDate,
  } = useGameStore();

  const [editingGoal, setEditingGoal] = useState(false);

  const daysLeft = getDaysUntilExam(examDate);
  const daysElapsed = Math.max(1, 90 - daysLeft + 1);
  const estimate = estimateBandFromRecords(records, DOMAIN_TOTALS);

  const cursedList = Object.values(records).filter((r) => r.isCursed);
  const masteredCount = Object.values(records).filter((r) => !r.isCursed && r.reps >= 1).length;

  const dailyTasks: {
    key: BlitzMode;
    done: boolean;
    title: string;
    subtitle: string;
    mins: string;
    color: string;
    bg: string;
    icon: typeof BookOpen;
  }[] = [
    {
      key: 'paraphrase',
      done: daily.paraphraseDone,
      title: '同义替换防线',
      subtitle: '10 组 Band 7.5+ C1/C2 核心替换词（支持盲听）',
      mins: '3 分钟',
      color: 'text-card-vocab',
      bg: 'bg-blue-50 border-blue-100',
      icon: BookOpen,
    },
    {
      key: 'collocation',
      done: daily.collocationDone,
      title: '搭配闪电配对',
      subtitle: '12 组学术高频 Collocation 连招，告别中式英语',
      mins: '3 分钟',
      color: 'text-card-colloc',
      bg: 'bg-amber-50 border-amber-100',
      icon: Layers,
    },
    {
      key: 'grammar',
      done: daily.grammarDone,
      title: '语法断桥冲刺',
      subtitle: '8 句倒装/让步/分词长难句破盾 + 主干提纯',
      mins: '4 分钟',
      color: 'text-card-grammar',
      bg: 'bg-purple-50 border-purple-100',
      icon: GitBranch,
    },
    {
      key: 'listening',
      done: daily.listeningDone,
      title: '英澳听辨突击',
      subtitle: '5 段 Part 1–4 英/澳口音干扰项转折真题风训练',
      mins: '5 分钟',
      color: 'text-card-listen',
      bg: 'bg-emerald-50 border-emerald-100',
      icon: Headphones,
    },
  ];

  const completedToday = dailyTasks.filter((t) => t.done).length;

  return (
    <div className="space-y-5">
      {/* Top Hero Card */}
      <div className="card-base p-5 sm:p-6 bg-gradient-to-br from-london via-[#1E3A8A] to-[#1D4ED8] text-white border-none relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Day {Math.min(90, daysElapsed)} / 90 · 伦敦备考征程</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight">
              距目标 Band {targetBand.toFixed(1)}+ 还有{' '}
              <span className="text-amber-300">{daysLeft}</span> 天
            </h1>
            <p className="text-blue-100 text-sm mt-1">
              当前四维预估：
              <strong className="text-white text-base mx-1">Band {estimate.overallBand.toFixed(1)}</strong>
              · 已点亮 {masteredCount} 张 7.5+ 核心卡牌
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center">
            <div className="px-3.5 py-2 rounded-xl bg-white/12 backdrop-blur-sm border border-white/15 text-center min-w-[74px]">
              <div className="flex items-center justify-center gap-1 text-amber-300 text-xs font-semibold">
                <Flame className="w-3.5 h-3.5" /> 连胜
              </div>
              <div className="text-lg font-extrabold">{streak} 天</div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-white/12 backdrop-blur-sm border border-white/15 text-center min-w-[74px]">
              <div className="flex items-center justify-center gap-1 text-amber-300 text-xs font-semibold">
                <Coins className="w-3.5 h-3.5" /> 金币
              </div>
              <div className="text-lg font-extrabold">{coins}</div>
            </div>
            <button
              type="button"
              onClick={() => setEditingGoal((v) => !v)}
              className="p-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 transition-colors"
              title="自定义目标分数与考试日期"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline Goal Settings */}
        {editingGoal && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 pt-4 border-t border-white/15 flex flex-wrap items-center gap-4 text-sm"
          >
            <div className="flex items-center gap-2">
              <span className="text-blue-100">目标分数：</span>
              {[6.5, 7.0, 7.5, 8.0].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setTargetBand(b)}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                    targetBand === b
                      ? 'bg-amber-400 text-london'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {b.toFixed(1)}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2">
              <span className="text-blue-100">考试日期：</span>
              <input
                type="date"
                value={examDate}
                onChange={(e) => e.target.value && setExamDate(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-white text-ink text-xs font-semibold"
              />
            </label>
          </motion.div>
        )}
      </div>

      {/* Red Curse Alert Banner */}
      {cursedList.length > 0 && (
        <motion.button
          type="button"
          onClick={onOpenCurses}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full text-left flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-red-50 hover:bg-red-100/80 border border-red-200 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-card-curse text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-red-900">
                你有 {cursedList.length} 张红色「错题诅咒卡」待净化！
              </div>
              <div className="text-xs text-red-700">
                在任意副本答错会自动生成诅咒卡，连续答对 2 次即可净化并获 +20 金币奖励。
              </div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-red-600 shrink-0" />
        </motion.button>
      )}

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Daily 15-Min Pass */}
        <div className="lg:col-span-7 card-base p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-ink">今日 15 分钟通关包</h2>
              <p className="text-xs text-muted">
                四维全覆盖，零选择困难 · 今日已完成 {completedToday} / 4
              </p>
            </div>
            <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-london rounded-full transition-all duration-300"
                style={{ width: `${(completedToday / 4) * 100}%` }}
              />
            </div>
          </div>

          <div className="space-y-3">
            {dailyTasks.map((task) => {
              const Icon = task.icon;
              return (
                <button
                  key={task.key}
                  type="button"
                  onClick={() => onStartMode(task.key)}
                  className="w-full text-left group flex items-center gap-3.5 p-3.5 rounded-2xl border border-gray-200/90 hover:border-blue-300 hover:shadow-card-hover bg-white transition-all active:scale-[0.99]"
                >
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${task.bg} ${task.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink text-sm sm:text-base">{task.title}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-muted">
                        {task.mins}
                      </span>
                    </div>
                    <p className="text-xs text-muted truncate mt-0.5">{task.subtitle}</p>
                  </div>
                  {task.done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-300 group-hover:text-london transition-colors shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right column: Radar + London Landmarks */}
        <div className="lg:col-span-5 space-y-5">
          <div className="card-base p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-ink">7.5+ 四维能力雷达</h2>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-london">
                Est. Band {estimate.overallBand.toFixed(1)}
              </span>
            </div>
            <RadarChart domains={estimate.domains} />
          </div>

          <div className="card-base p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-ink">90 天伦敦地标进度</h2>
              <button
                type="button"
                onClick={onOpenDungeons}
                className="text-xs font-semibold text-london hover:underline"
              >
                查看 V2/V3 副本 →
              </button>
            </div>
            <div className="space-y-2.5">
              {LANDMARKS.map((lm) => {
                const unlocked = daysElapsed >= lm.day;
                return (
                  <div
                    key={lm.name}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                      unlocked
                        ? 'bg-blue-50/70 border-blue-200 text-ink'
                        : 'bg-gray-50 border-gray-200/70 text-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {unlocked ? (
                        <span className="w-2 h-2 rounded-full bg-london" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-gray-400" />
                      )}
                      <div>
                        <span className="font-bold">Day {lm.day} · {lm.name}</span>
                        <span className="hidden sm:inline text-muted ml-2">{lm.desc}</span>
                      </div>
                    </div>
                    <span className="font-bold text-london">{lm.band}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
