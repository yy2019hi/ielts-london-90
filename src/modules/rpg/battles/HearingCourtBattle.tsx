import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Scale,
  Headphones,
  Eye,
  EyeOff,
  Gavel,
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { LISTENING_75 } from '../../../data';
import { getHeroPortrait, useGameStore } from '../../../store/useGameStore';
import { shuffleArray } from '../../../engine/fsrs';
import { playIeltsAudio, playSfx, stopSpeaking } from '../../../engine/audio';
import { AudioButton } from '../../../components/AudioButton';
import type { ListeningClip } from '../../../types/ielts';
import type { BattleResult } from './CafeRushBattle';

interface HearingCourtBattleProps {
  sceneImage?: string;
  partnerPortrait?: string;
  partnerName?: string;
  listeningPool?: ListeningClip[];
  onFinish: (result: BattleResult) => void;
  onExit: () => void;
}

export function HearingCourtBattle({
  sceneImage = './art/scene_hearing.jpg',
  partnerPortrait = './art/char_arthur.jpg',
  partnerName = 'Arthur Sterling',
  listeningPool,
  onFinish,
  onExit,
}: HearingCourtBattleProps) {
  const { muted, heroGender, heroName, recordAnswer } = useGameStore();
  const heroPortrait = getHeroPortrait(heroGender);
  const [seed, setSeed] = useState(0);

  const sourcePool = listeningPool && listeningPool.length >= 4 ? listeningPool : LISTENING_75;

  // Pick 1 case each from IELTS Part 1, 2, 3, 4 for a thrilling 4-case trial!
  const cases = useMemo(() => {
    const picked: ListeningClip[] = [];
    ([1, 2, 3, 4] as const).forEach((part) => {
      const pool = sourcePool.filter((c) => c.part === part);
      if (pool.length > 0) {
        const chosen = shuffleArray(pool)[0];
        picked.push(chosen);
      }
    });
    return picked.map((clip) => ({
      clip,
      options: shuffleArray([clip.answer, ...clip.distractors]),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, sourcePool]);

  const [caseIdx, setCaseIdx] = useState(0);
  const [trustHp, setTrustHp] = useState(100);
  const [stagedChoice, setStagedChoice] = useState<string | null>(null);
  const [submittedChoice, setSubmittedChoice] = useState<string | null>(null);
  const [peekScript, setPeekScript] = useState(false);
  const [objectionBurst, setObjectionBurst] = useState<'win' | 'miss' | null>(null);

  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [purifiedIds, setPurifiedIds] = useState<string[]>([]);

  const current = cases[caseIdx];
  const isSubmitted = submittedChoice !== null;
  const isDefeated = trustHp <= 0;

  const playWitnessTape = useCallback(
    (rate = 1.0) => {
      if (!current) return;
      playIeltsAudio({
        mp3Path: `./audio/listening/${current.clip.id}.mp3`,
        text: current.clip.audioScript,
        accent: current.clip.accent,
        rate,
      });
    },
    [current]
  );

  useEffect(() => {
    if (current && !isDefeated) {
      playWitnessTape(1.0);
    }
    return () => stopSpeaking();
  }, [caseIdx, current, isDefeated, playWitnessTape]);

  const handleObjection = useCallback(() => {
    if (!stagedChoice || isSubmitted || !current) return;
    stopSpeaking();
    setSubmittedChoice(stagedChoice);

    const isCorrect = stagedChoice === current.clip.answer;
    const nextCombo = isCorrect ? combo + 1 : 0;
    const outcome = recordAnswer(current.clip.id, 'listening', isCorrect, nextCombo >= 2);

    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      if (outcome.justPurified) setPurifiedIds((p) => [...p, current.clip.id]);
      setObjectionBurst('win');
      playSfx('combo', muted);
    } else {
      setTrustHp((hp) => Math.max(0, hp - 35));
      setCombo(0);
      setWrongIds((prev) => (prev.includes(current.clip.id) ? prev : [...prev, current.clip.id]));
      setObjectionBurst('miss');
      playSfx('wrong', muted);
    }

    setTimeout(() => setObjectionBurst(null), 950);
  }, [stagedChoice, isSubmitted, current, combo, recordAnswer, muted]);

  const handleNextCase = useCallback(() => {
    stopSpeaking();
    setPeekScript(false);
    if (caseIdx + 1 >= cases.length) {
      playSfx('complete', muted);
      onFinish({
        victory: true,
        correctCount,
        totalCount: cases.length,
        maxCombo,
        coinsEarned: correctCount * 18 + maxCombo * 6,
        xpEarned: correctCount * 30 + maxCombo * 8,
        wrongIds,
        purifiedIds,
      });
      return;
    }
    setCaseIdx((i) => i + 1);
    setStagedChoice(null);
    setSubmittedChoice(null);
  }, [caseIdx, cases.length, muted, onFinish, correctCount, maxCombo, wrongIds, purifiedIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isDefeated || !current) return;
      if (e.key === ' ') {
        e.preventDefault();
        playWitnessTape(1.0);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        playWitnessTape(0.78);
      } else if (!isSubmitted && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = current.options[Number(e.key) - 1];
        if (opt) setStagedChoice(opt);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!isSubmitted && stagedChoice) handleObjection();
        else if (isSubmitted) handleNextCase();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDefeated, current, isSubmitted, stagedChoice, handleObjection, handleNextCase, playWitnessTape]);

  const handleRetry = () => {
    setTrustHp(100);
    setCaseIdx(0);
    setStagedChoice(null);
    setSubmittedChoice(null);
    setPeekScript(false);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setWrongIds([]);
    setSeed((s) => s + 1);
  };

  if (!current) return null;

  return (
    <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-emerald-400/35 bg-slate-950 text-white">
      {/* Ace-Attorney style OBJECTION! Dramatic Burst Overlay */}
      <AnimatePresence>
        {objectionBurst && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1.08 }}
            exit={{ opacity: 0, scale: 1.25 }}
            className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center bg-slate-950/45 backdrop-blur-[2px]"
          >
            <div
              className={`px-8 py-5 rounded-3xl border-4 shadow-2xl -rotate-3 text-center ${
                objectionBurst === 'win'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 border-white text-slate-950'
                  : 'bg-red-600 border-red-200 text-white'
              }`}
            >
              <div className="text-3xl sm:text-5xl font-black tracking-tight">
                {objectionBurst === 'win' ? '异议成立！OBJECTION!' : '证词误判！'}
              </div>
              <div className="text-xs sm:text-sm font-extrabold mt-1">
                {objectionBurst === 'win' ? '精准抓出同义替换与改口陷阱！' : '陪审团信任度下降 -35'}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Illustrated Courtroom Header */}
      <div className="relative p-4 sm:p-6 overflow-hidden">
        <img
          src={sceneImage}
          alt={partnerName}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-emerald-950/50" />

        <div className="relative z-10 flex items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onExit();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/75 border border-white/15 text-xs font-bold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            休庭返回
          </button>

          <span className="px-3 py-1 rounded-full bg-emerald-950/85 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
            卷宗 {caseIdx + 1} / {cases.length} · IELTS Part {current.clip.part}
          </span>
        </div>

        {/* Hero + Arthur Partner + Jury Trust + Tape Deck */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-2xl overflow-hidden border-2 border-amber-400/75 shrink-0 shadow-xl bg-slate-900">
              <img
                src={heroPortrait}
                alt={heroName}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-2xl overflow-hidden border-2 border-emerald-400/70 shrink-0 shadow-xl hidden sm:block">
              <img
                src={partnerPortrait}
                alt={partnerName}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-emerald-300 flex items-center gap-1.5">
                  <Scale className="w-4 h-4" />
                  陪审团信任值
                </span>
                <span className="font-black text-white">{trustHp} / 100</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    trustHp > 40 ? 'bg-gradient-to-r from-emerald-500 to-teal-300' : 'bg-red-500'
                  }`}
                  style={{ width: `${trustHp}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-blue-500/25 border border-blue-400/35 text-blue-200 font-bold">
                  {current.clip.accent === 'au' ? 'AU 澳洲口音证人' : 'UK 英式口音证人'}
                </span>
                <span className="text-slate-300 font-medium">{current.clip.speakerRole}</span>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <AudioButton
              mp3Path={`./audio/listening/${current.clip.id}.mp3`}
              text={current.clip.audioScript}
              accent={current.clip.accent}
              label="播放证人录音"
            />
          </div>
        </div>
      </div>

      {/* Witness Case Board */}
      <div className="p-4 sm:p-6 bg-slate-950 border-t border-emerald-400/25 space-y-4">
        {isDefeated ? (
          <div className="py-10 text-center space-y-4">
            <h3 className="text-xl font-extrabold text-red-400">陪审团信任崩盘，案件延期重审！</h3>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              重新开庭听证
            </button>
          </div>
        ) : (
          <>
            {/* Case Question Box */}
            <div className="rounded-2xl bg-slate-900 border border-emerald-400/30 p-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5" />
                  案卷：{current.clip.sceneTitle} (Band {current.clip.band.toFixed(1)})
                </span>
                {!isSubmitted && (
                  <button
                    type="button"
                    onClick={() => setPeekScript((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:underline"
                  >
                    {peekScript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {peekScript ? '隐藏录音稿' : '调取录音文字稿'}
                  </button>
                )}
              </div>

              <h2 className="text-base sm:text-lg font-extrabold text-white">{current.clip.questionEn}</h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">{current.clip.questionZh}</p>

              {(peekScript || isSubmitted) && (
                <div className="mt-3 p-3 rounded-xl bg-slate-950/90 border border-slate-700 text-xs sm:text-sm text-emerald-100 leading-relaxed font-serif">
                  “{current.clip.audioScript}”
                </div>
              )}
            </div>

            {/* Evidence Options */}
            <div className="space-y-2.5">
              {current.options.map((opt, idx) => {
                const isCorrect = opt === current.clip.answer;
                const isStaged = stagedChoice === opt;
                const isSubSel = submittedChoice === opt;

                let cls =
                  'bg-slate-900 border-slate-700 hover:border-emerald-400/70 text-white';

                if (!isSubmitted && isStaged) {
                  cls = 'bg-amber-400/15 border-amber-400 text-amber-100 ring-2 ring-amber-400/30';
                } else if (isSubmitted) {
                  if (isCorrect) {
                    cls = 'bg-emerald-950/90 border-emerald-400 text-emerald-100';
                  } else if (isSubSel && !isCorrect) {
                    cls = 'bg-red-950/90 border-red-500 text-red-100';
                  } else {
                    cls = 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-60';
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={isSubmitted}
                    onClick={() => setStagedChoice(opt)}
                    className={`w-full p-3.5 sm:p-4 rounded-xl border-2 text-left font-bold flex items-center justify-between gap-3 transition-all ${cls}`}
                  >
                    <span className="text-sm sm:text-base">{opt}</span>
                    <span className="shrink-0">
                      {isSubmitted && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                      {isSubmitted && isSubSel && !isCorrect && <XCircle className="w-5 h-5 text-red-400" />}
                      {!isSubmitted && (
                        <span className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-800 border border-slate-600 text-[11px] text-slate-300">
                          {idx + 1}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Big OBJECTION Slam Button OR Verdict Breakdown */}
            {!isSubmitted ? (
              <button
                type="button"
                disabled={!stagedChoice}
                onClick={handleObjection}
                className={`w-full py-4 px-5 rounded-2xl font-black text-base inline-flex items-center justify-center gap-2 transition-all ${
                  stagedChoice
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 hover:brightness-105 text-slate-950 shadow-xl shadow-amber-500/25 active:scale-[0.98]'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Gavel className="w-5 h-5" />
                <span>{stagedChoice ? '拍案指认！异议 OBJECTION!' : '请先在上方锁定一条真凶证词'}</span>
              </button>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-slate-900 border border-emerald-400/35 space-y-2.5"
              >
                <div className="text-xs sm:text-sm text-blue-200">
                  <strong className="inline-flex items-center gap-1 text-amber-300 mr-1">
                    <Sparkles className="w-3.5 h-3.5" /> 同义替换密码：
                  </strong>
                  {current.clip.paraphraseNoteZh}
                </div>
                <div className="text-xs sm:text-sm text-amber-100/90">
                  <strong>干扰项防坑复盘：</strong>
                  {current.clip.trapNoteZh}
                </div>

                <button
                  type="button"
                  onClick={handleNextCase}
                  className="w-full mt-2 py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>{caseIdx + 1 >= cases.length ? '四案全破！听取最终裁决' : '调阅下一宗听证卷宗'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
