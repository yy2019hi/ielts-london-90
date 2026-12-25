import { useState, useRef } from 'react';
import {
  Mic,
  MicOff,
  PenTool,
  BookOpenCheck,
  Sparkles,
  CheckCircle2,
  XCircle,
  Volume2,
  Coffee,
} from 'lucide-react';
import {
  READING_PASSAGES,
  SPEAKING_PROMPTS,
  WRITING_TASKS,
} from '../../data/full_skills_mock';
import { playIeltsAudio, playSfx } from '../../engine/audio';
import { shuffleArray } from '../../engine/fsrs';
import { useGameStore } from '../../store/useGameStore';

type StudioTab = 'speaking' | 'writing' | 'reading';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function FullSkillsHub() {
  const [studio, setStudio] = useState<StudioTab>('speaking');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white">伦敦全科专项工坊</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            不同伦敦场景对应不同雅思科目：苏活区练口语 · 舰队街改写作 · 大英图书馆破阅读 T/F/NG
          </p>
        </div>

        <div className="inline-flex rounded-2xl bg-slate-900 border border-amber-400/30 p-1 text-xs font-black">
          <button
            type="button"
            onClick={() => setStudio('speaking')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all ${
              studio === 'speaking' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" /> 苏活口语
          </button>
          <button
            type="button"
            onClick={() => setStudio('writing')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all ${
              studio === 'writing' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" /> 舰队街写作
          </button>
          <button
            type="button"
            onClick={() => setStudio('reading')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all ${
              studio === 'reading' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpenCheck className="w-3.5 h-3.5" /> 图书馆阅读
          </button>
        </div>
      </div>

      {studio === 'speaking' && <SpeakingStudio />}
      {studio === 'writing' && <WritingStudio />}
      {studio === 'reading' && <ReadingStudio />}
    </div>
  );
}

/* ==================== 1. 苏活区口语沙龙 (Speaking Part 1-3 + Mic STT) ==================== */
function SpeakingStudio() {
  const { muted, recordWildHuntVictory } = useGameStore();
  const [idx, setIdx] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [recording, setRecording] = useState(false);
  const [evaluated, setEvaluated] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const prompt = SPEAKING_PROMPTS[idx];
  const matchedPhrases = prompt.targetPhrases.filter((tp) =>
    transcript.toLowerCase().includes(tp.phrase.split(' ')[0].toLowerCase())
  );

  const toggleMic = () => {
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }
    const Win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecCtor = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!RecCtor) {
      alert('当前浏览器暂不支持麦克风语音识别，你可以直接在下方输入英文作答，或使用 Chrome / Edge 浏览器开启语音识别！');
      return;
    }
    const rec = new RecCtor();
    rec.lang = 'en-GB';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let full = '';
      for (let i = 0; i < ev.results.length; i++) {
        full += ev.results[i][0].transcript + ' ';
      }
      setTranscript(full.trim());
    };
    rec.onend = () => setRecording(false);
    rec.onerror = () => setRecording(false);
    recRef.current = rec;
    setRecording(true);
    rec.start();
  };

  const handleGrade = () => {
    setEvaluated(true);
    playSfx(matchedPhrases.length > 0 ? 'combo' : 'correct', muted);
    recordWildHuntVictory(20 + matchedPhrases.length * 10, 35);
  };

  return (
    <div className="rounded-3xl overflow-hidden border border-amber-400/35 bg-slate-950 text-white shadow-2xl">
      <div className="relative p-5 overflow-hidden border-b border-amber-400/20">
        <img src="./art/scene_cafe.jpg" alt="Soho Speaking Cafe" className="absolute inset-0 w-full h-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/60" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-16 rounded-xl overflow-hidden border-2 border-amber-400/70 shrink-0">
              <img
                src={prompt.examinerAccent === 'au' ? './art/char_claire.jpg' : './art/char_arthur.jpg'}
                alt={prompt.examinerName}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-black">
                Speaking Part {prompt.part} · {prompt.topicZh}
              </span>
              <h2 className="text-base sm:text-lg font-serif font-bold text-white mt-1">
                “{prompt.questionEn}”
              </h2>
              <p className="text-xs text-slate-300">{prompt.questionZh}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => playIeltsAudio({ text: prompt.questionEn, accent: prompt.examinerAccent })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs shrink-0"
          >
            <Volume2 className="w-4 h-4" /> 听考官发问
          </button>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Prompt switcher */}
        <div className="flex flex-wrap gap-2">
          {SPEAKING_PROMPTS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setIdx(i);
                setTranscript('');
                setEvaluated(false);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-bold ${
                i === idx ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 border border-slate-700 text-slate-300'
              }`}
            >
              Part {p.part} · {p.topicZh}
            </button>
          ))}
        </div>

        {/* Target 7.5+ Phrases to try weaving in */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-amber-300">尝试在回答中融入 7.5+ 加分词块：</span>
          {prompt.targetPhrases.map((tp) => {
            const hit = transcript.toLowerCase().includes(tp.phrase.split(' ')[0].toLowerCase());
            return (
              <span
                key={tp.phrase}
                className={`px-2.5 py-1 rounded-lg border font-bold ${
                  hit
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                {hit ? '✓ ' : ''}
                {tp.phrase} ({tp.zh})
              </span>
            );
          })}
        </div>

        {/* Mic Recording + Textarea */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={toggleMic}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm transition-all ${
                recording
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{recording ? '正在聆听中 · 点击结束录音' : '开启麦克风开口练英语'}</span>
            </button>

            <button
              type="button"
              onClick={handleGrade}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm"
            >
              提交口语评估 & 看 7.5+ 范例
            </button>
          </div>

          <textarea
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="按下绿色麦克风直接开口说英语（自动转文字），或在此直接键入你的口语回答..."
            className="w-full p-3.5 rounded-2xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm text-white"
          />
        </div>

        {/* Band 5.5 vs 7.5+ Side-by-Side Comparison */}
        {evaluated && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-xs sm:text-sm text-emerald-200">
              <strong className="text-amber-300">评估反馈：</strong>
              你的回答命中了 <strong>{matchedPhrases.length} / {prompt.targetPhrases.length}</strong> 个 Band 7.5+ 靶向表达！获得 +{20 + matchedPhrases.length * 10} 金币。
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-slate-900 border border-red-500/30">
                <div className="text-xs font-extrabold text-red-300 mb-1.5">普通 Band 5.5 回答</div>
                <p className="text-xs sm:text-sm text-slate-400 italic">“{prompt.band55Sample}”</p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 border border-emerald-400/45 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-300">地道 Band 7.5+ 示范</span>
                  <button
                    type="button"
                    onClick={() => playIeltsAudio({ text: prompt.band75Model, accent: prompt.examinerAccent })}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:underline"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> 跟读示范
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-white font-serif leading-relaxed">
                  “{prompt.band75Model}”
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-950/60 border border-blue-400/30 text-xs text-blue-100">
              <strong>考官秘籍：</strong>
              {prompt.tipZh}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== 2. 舰队街写作审稿厅 (Writing Task 1 & 2 Surgery) ==================== */
function WritingStudio() {
  const { muted, recordWildHuntVictory } = useGameStore();
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const task = WRITING_TASKS[idx];
  const [options, setOptions] = useState<string[]>(() =>
    shuffleArray([task.answer, ...task.distractors])
  );

  const switchTask = (nextIdx: number) => {
    const t = WRITING_TASKS[nextIdx];
    setIdx(nextIdx);
    setSelected(null);
    setOptions(shuffleArray([t.answer, ...t.distractors]));
  };

  const handlePick = (opt: string) => {
    if (selected) return;
    setSelected(opt);
    const ok = opt === task.answer;
    playSfx(ok ? 'combo' : 'wrong', muted);
    if (ok) recordWildHuntVictory(25, 40);
  };

  return (
    <div className="rounded-3xl overflow-hidden border border-purple-400/35 bg-slate-950 text-white shadow-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap gap-2">
        {WRITING_TASKS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchTask(i)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              i === idx ? 'bg-purple-500 text-white' : 'bg-slate-900 border border-slate-700 text-slate-300'
            }`}
          >
            {t.taskType} · {t.topicZh}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-2.5">
        <div className="text-xs font-bold text-purple-300">写作原题背景：{task.promptEn}</div>
        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-400/30 font-serif text-base text-red-100">
          <span className="text-[11px] font-sans font-extrabold text-red-300 block mb-1">
            待升级 Band 5.5 病句草稿：
          </span>
          {task.weakDraftEn}
        </div>
        <p className="text-xs sm:text-sm font-bold text-amber-200">{task.questionZh}</p>
      </div>

      <div className="space-y-2.5">
        {options.map((opt) => {
          const isRight = opt === task.answer;
          const isSel = selected === opt;
          let cls = 'bg-slate-900 border-slate-700 hover:border-purple-400 text-white';
          if (selected) {
            if (isRight) cls = 'bg-emerald-950/90 border-emerald-400 text-emerald-100';
            else if (isSel && !isRight) cls = 'bg-red-950/90 border-red-500 text-red-100';
            else cls = 'bg-slate-900/50 border-slate-800 text-slate-500';
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={Boolean(selected)}
              onClick={() => handlePick(opt)}
              className={`w-full p-4 rounded-xl border-2 text-left font-serif text-sm sm:text-base flex items-center justify-between gap-2 transition-all ${cls}`}
            >
              <span>{opt}</span>
              {selected && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
              {selected && isSel && !isRight && <XCircle className="w-5 h-5 text-red-400 shrink-0" />}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-purple-400/40 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-black text-emerald-300">
            <Sparkles className="w-4 h-4" /> Band 7.5–8.0 审稿定稿句：
          </div>
          <p className="font-serif text-base text-white">{task.band75RewriteEn}</p>
          <p className="text-xs text-slate-300">{task.examinerNoteZh}</p>
        </div>
      )}
    </div>
  );
}

/* ==================== 3. 大英图书馆阅读室 (Academic Reading T/F/NG) ==================== */
function ReadingStudio() {
  const { muted, recordWildHuntVictory } = useGameStore();
  const [pIdx, setPIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const passage = READING_PASSAGES[pIdx];

  const handleAnswer = (qId: string, choice: 'TRUE' | 'FALSE' | 'NOT GIVEN', correct: string) => {
    if (answers[qId]) return;
    setAnswers((prev) => ({ ...prev, [qId]: choice }));
    const ok = choice === correct;
    playSfx(ok ? 'correct' : 'wrong', muted);
    if (ok) recordWildHuntVictory(20, 30);
  };

  return (
    <div className="rounded-3xl overflow-hidden border border-blue-400/35 bg-slate-950 text-white shadow-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap gap-2">
        {READING_PASSAGES.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setPIdx(i);
              setAnswers({});
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              i === pIdx ? 'bg-blue-500 text-white' : 'bg-slate-900 border border-slate-700 text-slate-300'
            }`}
          >
            Band {p.band.toFixed(1)} · {p.titleZh.slice(0, 14)}...
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Academic Reading Passage */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-900/95 border border-slate-700 p-5 space-y-3">
          <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 text-xs font-bold">
            Academic Reading · Band {passage.band.toFixed(1)}
          </span>
          <h2 className="text-lg font-serif font-bold text-amber-200">{passage.titleEn}</h2>
          <p className="text-xs text-slate-400">{passage.titleZh}</p>
          <div className="space-y-3 pt-2 font-serif text-sm sm:text-[15px] text-slate-200 leading-relaxed">
            {passage.paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </div>

        {/* T / F / NG Questions */}
        <div className="lg:col-span-5 space-y-3.5">
          {passage.questions.map((q, qi) => {
            const picked = answers[q.id];
            return (
              <div key={q.id} className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3">
                <div className="text-xs font-extrabold text-blue-300">Q{qi + 1} · TRUE / FALSE / NOT GIVEN</div>
                <p className="text-sm font-serif text-white leading-snug">{q.statementEn}</p>

                <div className="grid grid-cols-3 gap-2">
                  {(['TRUE', 'FALSE', 'NOT GIVEN'] as const).map((opt) => {
                    const isRight = opt === q.answer;
                    const isSel = picked === opt;
                    let cls = 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200';
                    if (picked) {
                      if (isRight) cls = 'bg-emerald-600 border-emerald-300 text-white';
                      else if (isSel && !isRight) cls = 'bg-red-600 border-red-300 text-white';
                      else cls = 'bg-slate-900 border-slate-800 text-slate-500';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(picked)}
                        onClick={() => handleAnswer(q.id, opt, q.answer)}
                        className={`py-2 px-1 rounded-xl border text-[11px] font-black transition-all ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {picked && (
                  <div className="p-3 rounded-xl bg-slate-950/90 border border-amber-400/30 text-xs space-y-1">
                    <div className="text-amber-300 font-bold">原文证据定位：</div>
                    <div className="italic font-serif text-slate-200">“{q.evidenceQuote}”</div>
                    <div className="text-blue-200 pt-1">{q.paraphraseNoteZh}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
