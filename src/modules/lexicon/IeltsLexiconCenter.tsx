import { useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  Volume2,
  Swords,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Database,
  ChevronLeft,
  ChevronRight,
  Layers,
  Filter,
} from 'lucide-react';
import {
  IELTS_BOOK_DEFS,
  filterWordsByBook,
  useFullIeltsLexicon,
  type IeltsBookId,
} from '../../data/lexiconLoader';
import { COLLOCATIONS_75 } from '../../data';
import { playIeltsAudio } from '../../engine/audio';
import { useGameStore } from '../../store/useGameStore';
import { VocabHuntBattle, type VocabDrillMode } from '../rpg/battles/VocabHuntBattle';

const PAGE_SIZE = 24;

export function IeltsLexiconCenter() {
  const { words, phrases, meta, loading } = useFullIeltsLexicon();
  const { accent, records } = useGameStore();

  const [viewMode, setViewMode] = useState<'words' | 'phrases'>('words');
  const [selectedBook, setSelectedBook] = useState<IeltsBookId>('flagship_75');
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unmastered' | 'mastered' | 'cursed'>('all');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [battleLaunch, setBattleLaunch] = useState<{
    book: IeltsBookId;
    title: string;
    drillMode: VocabDrillMode;
  } | null>(null);

  const masteredSet = useMemo(() => {
    const s = new Set<string>();
    Object.values(records).forEach((r) => {
      if (r.domain === 'vocab' && !r.isCursed && r.reps >= 1) s.add(r.cardId);
    });
    return s;
  }, [records]);

  const cursedSet = useMemo(() => {
    const s = new Set<string>();
    Object.values(records).forEach((r) => {
      if (r.domain === 'vocab' && r.isCursed) s.add(r.cardId);
    });
    return s;
  }, [records]);

  const bookWords = useMemo(() => filterWordsByBook(words, selectedBook), [words, selectedBook]);

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookWords.filter((w) => {
      if (topicFilter !== 'ALL' && w.topic !== topicFilter) return false;
      if (statusFilter === 'mastered' && !masteredSet.has(w.id)) return false;
      if (statusFilter === 'unmastered' && masteredSet.has(w.id)) return false;
      if (statusFilter === 'cursed' && !cursedSet.has(w.id)) return false;
      if (q) {
        const hit =
          w.word.toLowerCase().includes(q) ||
          w.meaningZh.toLowerCase().includes(q) ||
          w.synonymsIelts.some((s) => s.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [bookWords, searchQuery, topicFilter, statusFilter, masteredSet, cursedSet]);

  const allPhrases = useMemo(() => {
    const curated = COLLOCATIONS_75.map((c) => ({
      phrase: c.fullPhrase,
      zh: `${c.meaningZh}（替代 ${c.basicEquivalent}）`,
      headword: c.left,
      topic: c.topic,
      mp3Path: `./audio/colloc/${c.id}.mp3`,
      curated: true,
    }));
    const open = phrases.map((p) => ({
      ...p,
      mp3Path: undefined as string | undefined,
      curated: false,
    }));
    const q = searchQuery.trim().toLowerCase();
    return [...curated, ...open].filter(
      (p) =>
        !q ||
        p.phrase.toLowerCase().includes(q) ||
        p.zh.toLowerCase().includes(q) ||
        p.headword.toLowerCase().includes(q)
    );
  }, [phrases, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil((viewMode === 'words' ? filteredWords.length : allPhrases.length) / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const visibleWords = filteredWords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const visiblePhrases = allPhrases.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeBookDef = IELTS_BOOK_DEFS.find((b) => b.id === selectedBook) ?? IELTS_BOOK_DEFS[0];

  if (battleLaunch) {
    return (
      <VocabHuntBattle
        biomeTitle={`📚 分册刷词实战 · ${battleLaunch.title}`}
        sceneImage="./art/scene_spire.jpg"
        monsterKind={battleLaunch.drillMode === 'spelling' ? 'wraith' : 'gremlin'}
        monsterNameZh={`${battleLaunch.title}守卫`}
        topicFilter="ALL"
        bookFilter={battleLaunch.book}
        drillMode={battleLaunch.drillMode}
        onVictory={() => setBattleLaunch(null)}
        onExit={() => setBattleLaunch(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header + Transparent Open-Source Provenance */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950/85 to-slate-950 border-2 border-amber-400/35 p-5 sm:p-6 text-white shadow-2xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/45 text-amber-300 text-xs font-black">
              <Database className="w-3.5 h-3.5" /> 权威开源雅思词库总览 · 来源完全透明
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">
              雅思权威词库与分册背词中心 ({words.length.toLocaleString()} 词 · {allPhrases.length} 词组)
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              不再只有 57 个样板词！已整合开源 <strong className="text-amber-300">IELTS_3 / IELTSluan_2</strong>、
              <strong className="text-sky-300">Coxhead AWL 学术 570 词</strong>与
              <strong className="text-emerald-300">雅思听力高频拼写 996 词</strong>，并与你的六级小说词表交叉标注去重。
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 text-center">
              <div className="text-[11px] text-slate-400">雅思总词条</div>
              <div className="text-lg sm:text-xl font-black text-amber-300">
                {loading ? '...' : words.length.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 text-center">
              <div className="text-[11px] text-slate-400">去六级纯雅思</div>
              <div className="text-lg sm:text-xl font-black text-rose-300">
                {meta ? meta.ieltsExclusiveCount.toLocaleString() : '...'}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 text-center">
              <div className="text-[11px] text-slate-400">已征服(FSRS)</div>
              <div className="text-lg sm:text-xl font-black text-emerald-300">
                {masteredSet.size}
              </div>
            </div>
          </div>
        </div>

        {/* Transparent Data Provenance Strip */}
        {meta && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-white/10">
            {meta.sources.map((src) => (
              <div
                key={src.name}
                className="rounded-xl bg-slate-950/75 border border-slate-800 px-3 py-2 text-xs"
              >
                <div className="font-extrabold text-amber-200 flex items-center justify-between gap-1">
                  <span className="truncate">{src.name}</span>
                  <span className="text-white shrink-0">{src.count}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{src.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6 IELTS Book Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {IELTS_BOOK_DEFS.map((b) => {
          const count = b.id === 'all' ? words.length : meta?.bookCounts?.[b.id] ?? filterWordsByBook(words, b.id).length;
          const bookMastered = filterWordsByBook(words, b.id).filter((w) => masteredSet.has(w.id)).length;
          const active = selectedBook === b.id && viewMode === 'words';
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setViewMode('words');
                setSelectedBook(b.id);
                setPage(1);
              }}
              className={`text-left rounded-2xl p-4 border-2 transition-all bg-slate-950 ${
                active
                  ? `${b.borderCls} ring-2 ring-amber-400/30 shadow-xl`
                  : 'border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${b.badgeCls}`}>
                  {b.tagZh}
                </span>
                <span className="text-xs font-black text-amber-300">
                  {count.toLocaleString()} 词
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-white mt-2">{b.nameZh}</h2>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">{b.descZh}</p>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                <span>已掌握 {bookMastered} 词</span>
                <span className="text-emerald-300 font-bold">
                  {count > 0 ? Math.round((bookMastered / count) * 100) : 0}%
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full"
                  style={{ width: `${count > 0 ? Math.min(100, (bookMastered / count) * 100) : 0}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Action Bar: Launch Book Into Battle + View Mode Toggle + Filters */}
      <div className="rounded-2xl bg-slate-900/95 border border-slate-700/80 p-4 space-y-3 text-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setViewMode('words');
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 ${
                viewMode === 'words'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" /> 当前词书：{activeBookDef.nameZh} ({filteredWords.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('phrases');
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 ${
                viewMode === 'phrases'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" /> 高频词组搭配库 ({allPhrases.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setBattleLaunch({
                  book: selectedBook,
                  title: activeBookDef.nameZh,
                  drillMode: 'progressive',
                })
              }
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 shadow-lg"
            >
              <Swords className="w-4 h-4" /> 带着本词书去四阶打怪背词
            </button>
            <button
              type="button"
              onClick={() =>
                setBattleLaunch({
                  book: selectedBook,
                  title: `${activeBookDef.nameZh}·拼写特训`,
                  drillMode: 'spelling',
                })
              }
              className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-black text-xs inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> 专练听音拼写
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={
                viewMode === 'words'
                  ? '搜索英文单词、中文释义或同义词（如 mitigate / 气候 / corroborate）...'
                  : '搜索高频雅思词组搭配（如 curb / carbon / 缓解）...'
              }
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs sm:text-sm text-white"
            />
          </div>

          {viewMode === 'words' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs">
                <Filter className="w-3.5 h-3.5 text-amber-400" />
                <select
                  value={topicFilter}
                  onChange={(e) => {
                    setTopicFilter(e.target.value);
                    setPage(1);
                  }}
                  className="bg-transparent text-slate-200 font-bold focus:outline-none"
                >
                  <option value="ALL" className="bg-slate-900">全场景话题</option>
                  <option value="Environment" className="bg-slate-900">Environment 环保</option>
                  <option value="Technology" className="bg-slate-900">Technology 科技</option>
                  <option value="Economics" className="bg-slate-900">Economics 经济</option>
                  <option value="Urbanisation" className="bg-slate-900">Urbanisation 城市</option>
                  <option value="Education" className="bg-slate-900">Education 教育</option>
                  <option value="Health" className="bg-slate-900">Health 医疗</option>
                  <option value="Research" className="bg-slate-900">Research 科研</option>
                  <option value="General" className="bg-slate-900">General 通用学术</option>
                </select>
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as typeof statusFilter);
                  setPage(1);
                }}
                className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-200 focus:outline-none"
              >
                <option value="all" className="bg-slate-900">全部状态</option>
                <option value="unmastered" className="bg-slate-900">未征服</option>
                <option value="mastered" className="bg-slate-900">已掌握</option>
                <option value="cursed" className="bg-slate-900">红咒错词</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Word Cards Grid OR Phrases Grid */}
      {viewMode === 'words' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleWords.map((w) => {
            const isMastered = masteredSet.has(w.id);
            const isCursed = cursedSet.has(w.id);
            const isOpen = expandedId === w.id;
            return (
              <div
                key={w.id}
                onClick={() => setExpandedId(isOpen ? null : w.id)}
                className={`cursor-pointer rounded-2xl p-4 border transition-all bg-slate-950 text-white ${
                  isCursed
                    ? 'border-red-500/50 bg-red-950/20'
                    : isMastered
                    ? 'border-emerald-500/45 bg-emerald-950/15'
                    : 'border-slate-800 hover:border-amber-400/45'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-lg font-black text-amber-300">{w.word}</span>
                      {w.ipaUk && <span className="text-xs text-slate-400">{w.ipaUk}</span>}
                    </div>
                    <div className="text-xs text-slate-200 font-semibold mt-0.5">
                      <span className="text-amber-200/80 mr-1">{w.pos}</span>
                      {w.meaningZh}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playIeltsAudio({
                        mp3Path: w.hasLocalAudio ? `./audio/words/${w.id}_${accent}.mp3` : undefined,
                        text: w.word,
                        accent,
                      });
                    }}
                    className="p-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/30 border border-amber-400/35 text-amber-300 shrink-0"
                    title="听英/澳发音"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-200">
                    Band {w.band.toFixed(1)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">{w.topic}</span>
                  {w.inCet6 ? (
                    <span className="px-2 py-0.5 rounded bg-slate-800/90 text-slate-400">
                      六级重合词
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-200">
                      雅思独有进阶
                    </span>
                  )}
                  {isMastered && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" /> 已征服
                    </span>
                  )}
                  {isCursed && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-red-500/25 text-red-200">
                      <AlertTriangle className="w-3 h-3" /> 红咒
                    </span>
                  )}
                </div>

                {/* Synonyms Preview */}
                {w.synonymsIelts.length > 0 && (
                  <div className="mt-2 text-[11px] text-sky-300/90 truncate">
                    同义替换：{w.synonymsIelts.join(' / ')}
                  </div>
                )}

                {/* Expanded Details */}
                {isOpen && (
                  <div className="mt-3 pt-3 border-t border-slate-800 space-y-2 text-xs">
                    {w.collocations.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold text-amber-300">高频搭配：</div>
                        {w.collocations.map((col) => (
                          <div key={col.phrase} className="text-slate-200">
                            • <strong>{col.phrase}</strong> — {col.zh}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="font-serif italic text-slate-100">{w.exampleEn}</div>
                      {w.exampleZh && <div className="text-slate-400 mt-0.5">{w.exampleZh}</div>}
                    </div>
                    <div className="text-[11px] text-blue-200/90">{w.trapTipZh}</div>
                    {w.source && (
                      <div className="text-[10px] text-slate-500">词条来源：{w.source}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visiblePhrases.map((p, idx) => (
            <div
              key={`${p.phrase}-${idx}`}
              className="rounded-2xl p-4 border border-slate-800 bg-slate-950 text-white flex items-start justify-between gap-2.5"
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black ${
                      p.curated ? 'bg-amber-400 text-slate-950' : 'bg-indigo-500/25 text-indigo-200'
                    }`}
                  >
                    {p.curated ? '精讲 7.5+ 搭配' : '开源雅思短语'}
                  </span>
                  <span className="text-[10px] text-slate-400">{p.topic}</span>
                </div>
                <div className="text-base font-black text-amber-200 mt-1.5">{p.phrase}</div>
                <div className="text-xs text-slate-300 mt-0.5">{p.zh}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  playIeltsAudio({
                    mp3Path: p.mp3Path,
                    text: p.phrase,
                    accent,
                  })
                }
                className="p-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/30 border border-amber-400/35 text-amber-300 shrink-0"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900/90 border border-slate-800 px-4 py-3 text-xs text-slate-300">
        <span>
          第 <strong className="text-amber-300">{safePage}</strong> / {totalPages} 页（共{' '}
          {(viewMode === 'words' ? filteredWords.length : allPhrases.length).toLocaleString()} 条）
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 font-bold inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> 上一页
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 font-bold inline-flex items-center gap-1"
          >
            下一页 <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
