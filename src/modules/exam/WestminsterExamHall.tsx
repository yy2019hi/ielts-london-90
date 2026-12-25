import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Clock,
  FileCheck2,
  Upload,
  Swords,
  Trash2,
  ShieldAlert,
  Play,
  ArrowRight,
  CheckCircle2,
  Volume2,
  Sparkles,
} from 'lucide-react';
import { LISTENING_75 } from '../../data';
import {
  MOCK_EXAM_SETS,
  READING_PASSAGES,
  SPEAKING_PROMPTS,
  WRITING_TASKS,
  type FullMockExamSet,
} from '../../data/full_skills_mock';
import { shuffleArray } from '../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../engine/audio';
import { useGameStore, type MockExamRecord } from '../../store/useGameStore';
import { AudioButton } from '../../components/AudioButton';
import { VocabHuntBattle } from '../rpg/battles/VocabHuntBattle';
import type { WordCard } from '../../types/ielts';

function scoreToHalfBand(ratio: number): number {
  const raw = 5.0 + ratio * 3.5;
  return Math.min(8.5, Math.max(5.0, Math.round(raw * 2) / 2));
}

const SAMPLE_COMPANION_TEXT = `ubiquitous | 无处不在的 | everywhere / widespread | Smartphones have become ubiquitous in modern classrooms.
discrepancy | 数据或说法的差异出入 | difference / mismatch | Auditors spotted a sharp discrepancy in the financial report.
alleviate | 缓解减轻（拥堵/贫困） | ease / relieve | Better rail links help alleviate peak-hour congestion.
corroborate | 用证据证实佐证 | confirm / verify | New fossils corroborate the earlier migration theory.`;

export function WestminsterExamHall() {
  const {
    mockHistory,
    customWords,
    addCustomWords,
    removeCustomWord,
    saveMockExamResult,
    recordAnswer,
    muted,
  } = useGameStore();

  const [hallTab, setHallTab] = useState<'mock' | 'companion'>('mock');
  const [activeSet, setActiveSet] = useState<FullMockExamSet | null>(null);
  const [customHuntActive, setCustomHuntActive] = useState(false);

  // Personal True-Exam Companion Importer state
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const handleParseImport = () => {
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: WordCard[] = [];
    for (const line of lines) {
      const parts = line.split(/[|｜\t]/).map((p) => p.trim());
      if (parts.length < 2) continue;
      const word = parts[0];
      const meaningZh = parts[1];
      const basicEquivalent = parts[2] || meaningZh;
      const exampleEn = parts[3] || `This Band 7.5+ term "${word}" frequently appears in IELTS exams.`;
      parsed.push({
        id: `custom_${word.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now() % 10000}`,
        word,
        band: 7.5,
        ipaUk: '',
        pos: '词条',
        meaningZh,
        basicEquivalent,
        synonymsIelts: basicEquivalent.split('/').map((s) => s.trim()).filter(Boolean),
        distractors: ['alleviate', 'obsolete', 'ambiguous'],
        collocations: [],
        exampleEn,
        exampleZh: meaningZh,
        trapTipZh: '来自你的个人真题伴侣导入词库，已同步纳入 FSRS 记忆曲线！',
        topic: 'Custom',
      });
    }

    if (parsed.length === 0) {
      setImportFeedback('未识别到有效词条，请按「英文单词 | 中文释义 | 同义词 | 例句」格式每行输入一条。');
      return;
    }

    addCustomWords(parsed);
    playSfx('combo', muted);
    setImportText('');
    setImportFeedback(`成功导入 ${parsed.length} 个个人真题词条！现在可以直接生成「个人真题精英怪」开刷！`);
  };

  if (customHuntActive) {
    return (
      <VocabHuntBattle
        biomeTitle="✨ 个人真题私有词库副本"
        sceneImage="./art/scene_exam_hall.jpg"
        monsterKind="warden"
        monsterNameZh="真题词魂精英怪"
        topicFilter="CUSTOM"
        drillMode="progressive"
        onVictory={() => setCustomHuntActive(false)}
        onExit={() => setCustomHuntActive(false)}
      />
    );
  }

  if (activeSet) {
    return (
      <MockExamRunner
        examSet={activeSet}
        onFinish={(result) => {
          saveMockExamResult(result);
          setActiveSet(null);
        }}
        onRecordWrong={(id, domain) => recordAnswer(id, domain, false, false)}
        onCancel={() => {
          stopSpeaking();
          setActiveSet(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Grand Westminster Exam Hall Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-amber-400/35 bg-slate-950 text-white shadow-2xl p-5 sm:p-7">
        <img
          src="./art/scene_exam_hall.jpg"
          alt="Westminster Examination Hall"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/60" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-black">
              <Award className="w-3.5 h-3.5" /> 威斯敏斯特大考场 · 双轨备考引擎
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">全真 1:1 模拟套卷 & 个人真题伴侣</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              轨道 A 提供 100% 原创合法可商用的 1:1 雅思四科高仿套卷；轨道 B 让你把正版剑桥真题错词/同义替换私有导入本地，秒变专属精英怪刷到滚瓜烂熟！
            </p>
          </div>

          <div className="inline-flex rounded-2xl bg-slate-950/90 border border-amber-400/35 p-1 text-xs font-black self-start">
            <button
              type="button"
              onClick={() => setHallTab('mock')}
              className={`px-4 py-2 rounded-xl transition-all ${
                hallTab === 'mock' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              全真模拟套卷 ({MOCK_EXAM_SETS.length})
            </button>
            <button
              type="button"
              onClick={() => setHallTab('companion')}
              className={`px-4 py-2 rounded-xl transition-all ${
                hallTab === 'companion' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              个人真题导入舱 ({customWords.length})
            </button>
          </div>
        </div>
      </div>

      {hallTab === 'mock' ? (
        <div className="space-y-5">
          {/* Mock Exam Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MOCK_EXAM_SETS.map((set) => (
              <div
                key={set.id}
                className="rounded-2xl bg-slate-900/95 border border-slate-700 hover:border-amber-400/55 p-5 text-white flex flex-col justify-between gap-4 shadow-xl"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-200 text-xs font-bold">
                      {set.difficulty}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> 约 8–10 分钟精炼全科
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-amber-200">{set.titleZh}</h2>
                  <div className="text-[11px] font-semibold text-slate-400">{set.titleEn}</div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{set.descZh}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSet(set)}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 transition-transform active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" /> 进入威斯敏斯特考场开考
                </button>
              </div>
            ))}
          </div>

          {/* Past Mock Exam Score Report Cards */}
          {mockHistory.length > 0 && (
            <div className="rounded-2xl bg-slate-900/95 border border-slate-700 p-5 text-white space-y-3">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-400" /> 历史全真模考成绩单
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {mockHistory.map((h, i) => (
                  <div
                    key={`${h.setId}-${i}`}
                    className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-amber-300">
                        {MOCK_EXAM_SETS.find((s) => s.id === h.setId)?.titleZh ?? h.setId}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        听 {h.listeningBand.toFixed(1)} · 读 {h.readingBand.toFixed(1)} · 写{' '}
                        {h.writingBand.toFixed(1)} · 说 {h.speakingBand.toFixed(1)} ({h.date})
                      </div>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-300 font-black text-lg shrink-0">
                      {h.overallBand.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Track B: Legal Personal True-Exam Companion Importer */
        <div className="space-y-4">
          <div className="rounded-2xl bg-blue-950/50 border border-blue-400/35 p-4 text-xs sm:text-sm text-blue-100 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-amber-300">商业合规与真题备考两全方案：</strong>
              这里的数据 100% 仅保存在你自己的本地设备中（软件不分发版权原题）。你平时刷完正版剑桥真题（剑 4–剑 19），只需把错词、同义替换或难句粘贴进来，就能瞬间生成专属精英怪开刷并同步进 FSRS 记忆曲线！
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/95 border border-slate-700 p-5 text-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <Upload className="w-4 h-4 text-amber-400" />
                批量导入我的剑桥真题错词 / 同义替换
              </h2>
              <button
                type="button"
                onClick={() => setImportText(SAMPLE_COMPANION_TEXT)}
                className="text-xs font-bold text-amber-300 hover:underline"
              >
                填入示例模板试试看
              </button>
            </div>

            <p className="text-xs text-slate-400">
              每行 1 条，用竖线 <code className="text-amber-300">|</code> 分隔：
              <code className="ml-1 text-slate-200">英文单词 | 中文释义 | 同义替换(选填) | 真题语境例句(选填)</code>
            </p>

            <textarea
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="例如：&#10;scrutinise | 仔细审查 | inspect / examine | Regulators scrutinise clinical datasets."
              className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs sm:text-sm text-white font-mono"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleParseImport}
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm inline-flex items-center gap-1.5"
              >
                <Upload className="w-4 h-4" /> 导入本地私有题库
              </button>

              {customWords.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCustomHuntActive(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm inline-flex items-center gap-1.5"
                >
                  <Swords className="w-4 h-4" /> 立刻挑战我的真题词魂精英怪 ({customWords.length}词)
                </button>
              )}
            </div>

            {importFeedback && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-400/40 text-xs text-emerald-200 font-bold">
                {importFeedback}
              </div>
            )}
          </div>

          {customWords.length > 0 && (
            <div className="rounded-2xl bg-slate-900/95 border border-slate-700 p-5 text-white space-y-2.5">
              <h3 className="font-bold text-sm text-amber-300">
                已导入的个人私有真题词 ({customWords.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {customWords.map((w) => (
                  <div
                    key={w.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm text-white truncate">{w.word}</div>
                      <div className="text-xs text-slate-400 truncate">
                        {w.meaningZh} · ≈ {w.basicEquivalent}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCustomWord(w.id)}
                      className="p-1.5 text-slate-500 hover:text-red-400 shrink-0"
                      title="删除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ==================== Full 4-Skill Mock Exam Runner ==================== */
function MockExamRunner({
  examSet,
  onFinish,
  onRecordWrong,
  onCancel,
}: {
  examSet: FullMockExamSet;
  onFinish: (record: MockExamRecord) => void;
  onRecordWrong: (id: string, domain: 'listening' | 'grammar' | 'vocab') => void;
  onCancel: () => void;
}) {
  const { muted } = useGameStore();
  const [section, setSection] = useState<'listening' | 'reading' | 'writing' | 'speaking' | 'report'>(
    'listening'
  );

  // Listening data
  const clips = useMemo(
    () =>
      examSet.listeningClipIds
        .map((id) => LISTENING_75.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => ({ clip: c, options: shuffleArray([c.answer, ...c.distractors]) })),
    [examSet.listeningClipIds]
  );
  const [listenAns, setListenAns] = useState<Record<string, string>>({});

  // Reading data
  const passage = useMemo(
    () => READING_PASSAGES.find((p) => p.id === examSet.readingPassageId) ?? READING_PASSAGES[0],
    [examSet.readingPassageId]
  );
  const [readAns, setReadAns] = useState<Record<string, string>>({});

  // Writing data
  const writingItems = useMemo(
    () =>
      examSet.writingTaskIds
        .map((id) => WRITING_TASKS.find((w) => w.id === id))
        .filter((w): w is NonNullable<typeof w> => Boolean(w))
        .map((w) => ({ task: w, options: shuffleArray([w.answer, ...w.distractors]) })),
    [examSet.writingTaskIds]
  );
  const [writeAns, setWriteAns] = useState<Record<string, string>>({});

  // Speaking data
  const speakingPrompt = useMemo(
    () => SPEAKING_PROMPTS.find((s) => s.id === examSet.speakingPromptId) ?? SPEAKING_PROMPTS[0],
    [examSet.speakingPromptId]
  );
  const [speakDraft, setSpeakDraft] = useState('');

  const [finalReport, setFinalReport] = useState<MockExamRecord | null>(null);

  const computeAndShowReport = () => {
    let lRight = 0;
    clips.forEach(({ clip }) => {
      if (listenAns[clip.id] === clip.answer) lRight++;
      else onRecordWrong(clip.id, 'listening');
    });

    let rRight = 0;
    passage.questions.forEach((q) => {
      if (readAns[q.id] === q.answer) rRight++;
    });

    let wRight = 0;
    writingItems.forEach(({ task }) => {
      if (writeAns[task.id] === task.answer) wRight++;
    });

    const hitTargetCount = speakingPrompt.targetPhrases.filter((tp) =>
      speakDraft.toLowerCase().includes(tp.phrase.split(' ')[0].toLowerCase())
    ).length;
    const wordLenBonus = speakDraft.trim().split(/\s+/).filter(Boolean).length >= 18 ? 0.35 : 0.15;
    const sRatio = Math.min(1, wordLenBonus + (hitTargetCount / speakingPrompt.targetPhrases.length) * 0.65);

    const listeningBand = scoreToHalfBand(lRight / Math.max(1, clips.length));
    const readingBand = scoreToHalfBand(rRight / Math.max(1, passage.questions.length));
    const writingBand = scoreToHalfBand(wRight / Math.max(1, writingItems.length));
    const speakingBand = scoreToHalfBand(sRatio);
    const overallBand =
      Math.round(((listeningBand + readingBand + writingBand + speakingBand) / 4) * 2) / 2;

    const d = new Date();
    const rec: MockExamRecord = {
      setId: examSet.id,
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      listeningBand,
      readingBand,
      writingBand,
      speakingBand,
      overallBand,
    };
    playSfx('complete', muted);
    setFinalReport(rec);
    setSection('report');
  };

  return (
    <div className="rounded-3xl bg-slate-950 border-2 border-amber-400/40 text-white p-5 sm:p-6 space-y-5 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800">
        <div>
          <span className="text-xs font-extrabold text-amber-300">威斯敏斯特全真模拟考场</span>
          <h2 className="text-lg font-black">{examSet.titleZh}</h2>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-black">
          {(['listening', 'reading', 'writing', 'speaking'] as const).map((sec, i) => (
            <span
              key={sec}
              className={`px-2.5 py-1 rounded-full border ${
                section === sec
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              {i + 1}. {sec === 'listening' ? '听力' : sec === 'reading' ? '阅读' : sec === 'writing' ? '写作' : '口语'}
            </span>
          ))}
          <button
            type="button"
            onClick={onCancel}
            className="ml-2 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            退考
          </button>
        </div>
      </div>

      {/* Section 1: Listening */}
      {section === 'listening' && (
        <div className="space-y-4">
          {clips.map(({ clip, options }, idx) => (
            <div key={clip.id} className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-emerald-300">
                  Part {clip.part} · {clip.sceneTitle} ({clip.accent === 'au' ? '澳音' : '英音'})
                </span>
                <AudioButton
                  mp3Path={`./audio/listening/${clip.id}.mp3`}
                  text={clip.audioScript}
                  accent={clip.accent}
                  label="播放考场原音"
                  compact
                />
              </div>
              <p className="text-sm font-bold text-white">
                Q{idx + 1}. {clip.questionEn} ({clip.questionZh})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setListenAns((prev) => ({ ...prev, [clip.id]: opt }))}
                    className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-bold transition-all ${
                      listenAns[clip.id] === opt
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setSection('reading');
            }}
            className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            听力交卷 → 进入阅读部分 <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Section 2: Reading */}
      {section === 'reading' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-2.5">
            <h3 className="font-serif font-bold text-lg text-amber-200">{passage.titleEn}</h3>
            {passage.paragraphs.map((p, i) => (
              <p key={i} className="font-serif text-sm text-slate-200 leading-relaxed">
                {p}
              </p>
            ))}
          </div>
          {passage.questions.map((q, qi) => (
            <div key={q.id} className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-2.5">
              <p className="text-sm font-serif text-white">
                Q{qi + 1}. {q.statementEn}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['TRUE', 'FALSE', 'NOT GIVEN'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setReadAns((prev) => ({ ...prev, [q.id]: opt }))}
                    className={`py-2.5 rounded-xl border text-xs font-black ${
                      readAns[q.id] === opt
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-slate-950 border-slate-700 text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setSection('writing')}
            className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            阅读交卷 → 进入写作部分 <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Section 3: Writing */}
      {section === 'writing' && (
        <div className="space-y-4">
          {writingItems.map(({ task, options }, i) => (
            <div key={task.id} className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3">
              <div className="text-xs font-bold text-purple-300">
                {task.taskType} · {task.topicZh}
              </div>
              <p className="font-serif text-sm text-red-200">草稿：{task.weakDraftEn}</p>
              <p className="text-xs font-bold text-amber-200">
                Q{i + 1}. {task.questionZh}
              </p>
              <div className="space-y-2">
                {options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setWriteAns((prev) => ({ ...prev, [task.id]: opt }))}
                    className={`w-full p-3 rounded-xl border text-left font-serif text-xs sm:text-sm ${
                      writeAns[task.id] === opt
                        ? 'bg-purple-500/25 border-purple-400 text-purple-100'
                        : 'bg-slate-950 border-slate-700 text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setSection('speaking')}
            className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
          >
            写作交卷 → 进入最终口语考官问答 <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Section 4: Speaking */}
      {section === 'speaking' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-amber-300">
                Speaking Part {speakingPrompt.part} · {speakingPrompt.topicZh}
              </span>
              <button
                type="button"
                onClick={() =>
                  playIeltsAudio({
                    text: speakingPrompt.questionEn,
                    accent: speakingPrompt.examinerAccent,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-400/20 text-amber-200 text-xs font-bold"
              >
                <Volume2 className="w-3.5 h-3.5" /> 听考官提问
              </button>
            </div>
            <p className="font-serif text-base sm:text-lg text-white">“{speakingPrompt.questionEn}”</p>
            <p className="text-xs text-slate-400">{speakingPrompt.questionZh}</p>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="text-emerald-300 font-bold">建议融入词汇：</span>
              {speakingPrompt.targetPhrases.map((tp) => (
                <span key={tp.phrase} className="px-2 py-0.5 rounded bg-slate-800 text-amber-200 font-bold">
                  {tp.phrase}
                </span>
              ))}
            </div>
            <textarea
              rows={4}
              value={speakDraft}
              onChange={(e) => setSpeakDraft(e.target.value)}
              placeholder="输入你的英文口语作答（尽量自然融入上方 7.5+ 表达）..."
              className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm text-white"
            />
          </div>

          <button
            type="button"
            onClick={computeAndShowReport}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 font-black text-base inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" /> 全科交卷 · 生成官方格式 IELTS Band 成绩单！
          </button>
        </div>
      )}

      {/* Official Style 4-Skill Band Score Report */}
      {section === 'report' && finalReport && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-5 py-4"
        >
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-black">
            <CheckCircle2 className="w-4 h-4" /> 模考成绩单已生成 · +120 伦敦币 & +200 XP
          </span>

          <div>
            <div className="text-xs uppercase tracking-widest text-slate-400 font-bold">
              OVERALL BAND SCORE
            </div>
            <div className="text-6xl font-black text-amber-400 mt-1">
              {finalReport.overallBand.toFixed(1)}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
            {[
              { label: 'Listening 听力', val: finalReport.listeningBand },
              { label: 'Reading 阅读', val: finalReport.readingBand },
              { label: 'Writing 写作', val: finalReport.writingBand },
              { label: 'Speaking 口语', val: finalReport.speakingBand },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-slate-900 border border-slate-700 p-3.5">
                <div className="text-[11px] text-slate-400 font-bold">{item.label}</div>
                <div className="text-2xl font-black text-white mt-1">{item.val.toFixed(1)}</div>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-300">
            本场模考中答错的听力题已自动转化为红色诅咒卡，记得去「诅咒祭坛」或「野外刷词区」巩固斩杀！
          </p>

          <button
            type="button"
            onClick={() => onFinish(finalReport)}
            className="px-8 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
          >
            保存成绩单并返回考场大厅
          </button>
        </motion.div>
      )}
    </div>
  );
}
