import { BookOpen, Layers, GitBranch, Headphones, ArrowRight, EyeOff, Keyboard } from 'lucide-react';
import { DOMAIN_TOTALS } from '../../data';
import { useGameStore } from '../../store/useGameStore';
import type { BlitzMode } from '../hub/LondonHub';

interface BlitzLobbyProps {
  onSelectMode: (mode: BlitzMode) => void;
}

export function BlitzLobby({ onSelectMode }: BlitzLobbyProps) {
  const { blindModeDefault, toggleBlindModeDefault, accent, setAccent } = useGameStore();

  const modes: {
    id: BlitzMode;
    title: string;
    enTitle: string;
    desc: string;
    poolCount: number;
    time: string;
    accentBorder: string;
    badgeBg: string;
    icon: typeof BookOpen;
  }[] = [
    {
      id: 'paraphrase',
      title: '同义替换防线',
      enTitle: 'Paraphrase Blitz',
      desc: '把 Band 5.5 基础表达秒升 Band 7.5+ C1/C2 学术替换词，支持一键盲听模式。',
      poolCount: DOMAIN_TOTALS.vocab,
      time: '10 题 · 约 3 分钟',
      accentBorder: 'border-t-card-vocab',
      badgeBg: 'bg-blue-50 text-card-vocab',
      icon: BookOpen,
    },
    {
      id: 'collocation',
      title: '搭配闪电配对',
      enTitle: 'Collocation Match',
      desc: '左右两列 4x4 学术固定搭配连招消消乐，配对成功自动朗读地道连读。',
      poolCount: DOMAIN_TOTALS.colloc,
      time: '12 组 · 约 3 分钟',
      accentBorder: 'border-t-card-colloc',
      badgeBg: 'bg-amber-50 text-amber-700',
      icon: Layers,
    },
    {
      id: 'grammar',
      title: '语法断桥冲刺',
      enTitle: 'Syntax Bridge',
      desc: '专攻 7.5+ 倒装、让步 Albeit、分词状语与 Whereby 从句，每题附长难句主干提纯。',
      poolCount: DOMAIN_TOTALS.grammar,
      time: '8 句 · 约 4 分钟',
      accentBorder: 'border-t-card-grammar',
      badgeBg: 'bg-purple-50 text-card-grammar',
      icon: GitBranch,
    },
    {
      id: 'listening',
      title: '英澳听辨突击',
      enTitle: 'UK / AU Listening Trap',
      desc: '覆盖 IELTS Part 1–4 真实场景，专抓英/澳口音、数字改口与“先扬后抑”干扰项。',
      poolCount: DOMAIN_TOTALS.listening,
      time: '5 案 · 约 5 分钟',
      accentBorder: 'border-t-card-listen',
      badgeBg: 'bg-emerald-50 text-emerald-700',
      icon: Headphones,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">咖啡馆速刷场</h1>
          <p className="text-sm text-muted mt-0.5">
            3–5 分钟极速一局 · 智能 FSRS 优先抽取到期词与红色诅咒卡
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setAccent('uk')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                accent === 'uk' ? 'bg-london text-white' : 'text-muted hover:text-ink'
              }`}
            >
              UK 英音
            </button>
            <button
              type="button"
              onClick={() => setAccent('au')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                accent === 'au' ? 'bg-london text-white' : 'text-muted hover:text-ink'
              }`}
            >
              AU 澳音
            </button>
          </div>

          <button
            type="button"
            onClick={toggleBlindModeDefault}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
              blindModeDefault
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5" />
            默认盲听：{blindModeDefault ? '开' : '关'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modes.map((mode) => {
          const Icon = mode.icon;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelectMode(mode.id)}
              className={`card-base border-t-4 ${mode.accentBorder} p-5 text-left hover:shadow-card-hover hover:-translate-y-0.5 transition-all flex flex-col justify-between group`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${mode.badgeBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-muted">
                    题库 {mode.poolCount} · {mode.time}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-ink">{mode.title}</h2>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  {mode.enTitle}
                </p>
                <p className="text-sm text-gray-600 mt-2 leading-relaxed">{mode.desc}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-sm font-bold text-london">
                <span>立即开局</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop Keyboard Shortcut Hint */}
      <div className="hidden sm:flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white border border-gray-200/80 text-xs text-muted">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <Keyboard className="w-4 h-4 text-london" />
          电脑端全键盘极速操作指南：
        </div>
        <div className="flex items-center gap-3">
          <span>
            <span className="kbd-pill">1</span>-<span className="kbd-pill">4</span> 选牌
          </span>
          <span>
            <span className="kbd-pill">Space</span> 播音
          </span>
          <span>
            <span className="kbd-pill">R</span> 0.8x 慢速
          </span>
          <span>
            <span className="kbd-pill">Enter</span> 下一题
          </span>
        </div>
      </div>
    </div>
  );
}
