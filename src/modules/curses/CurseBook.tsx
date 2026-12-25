import { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ShieldCheck,
  Clock,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { getCardPreview } from '../../data';
import { isRecordDue } from '../../engine/fsrs';
import { AudioButton } from '../../components/AudioButton';
import type { SkillDomain } from '../../types/ielts';

interface CurseBookProps {
  onStartCurseVocab: () => void;
}

type FilterTab = 'cursed' | 'due' | 'all' | SkillDomain;

const DOMAIN_BADGE: Record<SkillDomain, { label: string; cls: string }> = {
  vocab: { label: '词汇替换', cls: 'bg-blue-50 text-card-vocab' },
  colloc: { label: '学术搭配', cls: 'bg-amber-50 text-amber-700' },
  grammar: { label: '长难句', cls: 'bg-purple-50 text-card-grammar' },
  listening: { label: '英澳听辨', cls: 'bg-emerald-50 text-emerald-700' },
};

export function CurseBook({ onStartCurseVocab }: CurseBookProps) {
  const { records, accent, resetProgress } = useGameStore();
  const [filter, setFilter] = useState<FilterTab>('cursed');
  const [query, setQuery] = useState('');

  const allRecords = useMemo(() => Object.values(records), [records]);
  const cursedRecords = useMemo(() => allRecords.filter((r) => r.isCursed), [allRecords]);
  const dueRecords = useMemo(() => allRecords.filter((r) => isRecordDue(r)), [allRecords]);
  const masteredRecords = useMemo(
    () => allRecords.filter((r) => !r.isCursed && r.reps >= 1),
    [allRecords]
  );

  const cursedVocabCount = cursedRecords.filter((r) => r.domain === 'vocab').length;

  const filteredItems = useMemo(() => {
    const base = allRecords.filter((r) => {
      if (filter === 'cursed') return r.isCursed;
      if (filter === 'due') return isRecordDue(r);
      if (filter === 'all') return true;
      return r.domain === filter;
    });

    return base
      .map((rec) => ({ rec, preview: getCardPreview(rec.cardId, rec.domain, accent) }))
      .filter((item): item is { rec: typeof item.rec; preview: NonNullable<typeof item.preview> } => {
        if (!item.preview) return false;
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          item.preview.title.toLowerCase().includes(q) ||
          item.preview.subtitle.toLowerCase().includes(q) ||
          item.preview.detail.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(b.rec.isCursed) - Number(a.rec.isCursed));
  }, [allRecords, filter, query, accent]);

  const tabs: { key: FilterTab; label: string }[] = [
    { key: 'cursed', label: `红色诅咒 (${cursedRecords.length})` },
    { key: 'due', label: `到期复习 (${dueRecords.length})` },
    { key: 'all', label: `全部记录 (${allRecords.length})` },
    { key: 'vocab', label: '词汇' },
    { key: 'colloc', label: '搭配' },
    { key: 'grammar', label: '语法' },
    { key: 'listening', label: '听力' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">FSRS 记忆库 & 诅咒错题本</h1>
          <p className="text-sm text-muted mt-0.5">
            答错自动生成红色诅咒卡，连续答对 2 次即可净化并获 +20 金币
          </p>
        </div>

        {cursedVocabCount > 0 && (
          <button
            type="button"
            onClick={onStartCurseVocab}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-card-curse hover:bg-red-600 text-white text-sm font-bold transition-colors shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            立即净化 {cursedVocabCount} 张词汇诅咒卡
          </button>
        )}
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card-base p-4 border-l-4 border-l-card-curse">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700">
            <AlertTriangle className="w-4 h-4" /> 待净化诅咒
          </div>
          <div className="text-2xl font-extrabold text-ink mt-1">{cursedRecords.length}</div>
        </div>
        <div className="card-base p-4 border-l-4 border-l-card-colloc">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <Clock className="w-4 h-4" /> FSRS 今日到期
          </div>
          <div className="text-2xl font-extrabold text-ink mt-1">{dueRecords.length}</div>
        </div>
        <div className="card-base p-4 border-l-4 border-l-card-listen">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="w-4 h-4" /> 已掌握卡牌
          </div>
          <div className="text-2xl font-extrabold text-ink mt-1">{masteredRecords.length}</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                filter === t.key
                  ? 'bg-london text-white'
                  : 'bg-white border border-gray-200 text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px]">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索单词/语法/解析..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-gray-200 text-sm focus:outline-none focus:border-london"
          />
        </div>
      </div>

      {/* List */}
      {filteredItems.length === 0 ? (
        <div className="card-base p-10 text-center">
          <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <p className="font-bold text-ink">
            {allRecords.length === 0
              ? '还没有学习记录，先去「咖啡馆速刷场」打一局吧！'
              : '当前筛选下没有待处理的卡牌，状态极佳！'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map(({ rec, preview }) => {
            const badge = DOMAIN_BADGE[rec.domain];
            return (
              <div
                key={rec.cardId}
                className={`card-base p-4 border-l-4 ${
                  rec.isCursed ? 'border-l-card-curse' : 'border-l-emerald-500'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-[11px] font-bold text-muted">
                        Band {preview.band.toFixed(1)}
                      </span>
                      {rec.isCursed ? (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-50 text-card-curse">
                          诅咒中 · 净化进度 {rec.cleanseStreak}/2
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700">
                          已巩固 · 复习 {rec.reps} 次
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-ink">{preview.title}</h3>
                    <p className="text-sm font-medium text-gray-700">{preview.subtitle}</p>
                    <p className="text-xs text-muted leading-relaxed">{preview.detail}</p>
                  </div>

                  <div className="shrink-0">
                    <AudioButton
                      mp3Path={preview.mp3Path}
                      text={preview.audioText}
                      accent={accent}
                      compact
                      showSlow={false}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {allRecords.length > 0 && (
        <div className="pt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('确定清空本地所有学习记录与金币进度吗？')) {
                resetProgress();
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-card-curse transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            重置本地测试数据
          </button>
        </div>
      )}
    </div>
  );
}
