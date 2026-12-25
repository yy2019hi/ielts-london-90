import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, FastForward, ChevronRight, Sparkles, Languages, Gauge } from 'lucide-react';
import { CHARACTERS } from '../../data/story_quests';
import { getDialogueMp3Path, playIeltsAudio, playSfx, stopSpeaking } from '../../engine/audio';
import { getHeroPortrait, useGameStore } from '../../store/useGameStore';
import type { CharacterId, DialogueChoice, DialogueLine, VocabHighlight } from '../../types/rpg';

const SPEED_STEPS = [0.75, 0.9, 1.0, 1.15, 1.3];

interface VisualNovelSceneProps {
  sceneImage: string;
  locationBadge: string;
  lines: DialogueLine[];
  defaultPartnerId?: CharacterId;
  onComplete: (bonusCoins: number) => void;
}

export function VisualNovelScene({
  sceneImage,
  locationBadge,
  lines,
  defaultPartnerId = 'arthur',
  onComplete,
}: VisualNovelSceneProps) {
  const {
    muted,
    heroGender,
    heroName,
    immersionMode,
    toggleImmersionMode,
    speechRate,
    setSpeechRate,
  } = useGameStore();
  const [lineIdx, setLineIdx] = useState(0);
  const [choiceReply, setChoiceReply] = useState<{
    speaker: CharacterId;
    en: string;
    zh: string;
  } | null>(null);
  const [earnedBonus, setEarnedBonus] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);
  const [revealedZh, setRevealedZh] = useState(false);
  const [activeVocab, setActiveVocab] = useState<VocabHighlight | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);

  const currentLine = lines[lineIdx];
  const activeSpeakerId: CharacterId = choiceReply
    ? choiceReply.speaker
    : currentLine?.speaker ?? 'narrator';
  const activeEn = choiceReply ? choiceReply.en : currentLine?.en ?? '';
  const activeZh = choiceReply ? choiceReply.zh : currentLine?.zh ?? '';

  const speakerMeta = CHARACTERS[activeSpeakerId];
  const heroPortrait = getHeroPortrait(heroGender);

  // Track last non-player NPC portrait so they stay standing on the right side
  const [partnerId, setPartnerId] = useState<CharacterId>(defaultPartnerId);
  useEffect(() => {
    if (
      activeSpeakerId !== 'player' &&
      activeSpeakerId !== 'narrator' &&
      CHARACTERS[activeSpeakerId]?.portrait
    ) {
      setPartnerId(activeSpeakerId);
    }
  }, [activeSpeakerId]);

  const partnerMeta = CHARACTERS[partnerId];
  const isPlayerSpeaking = activeSpeakerId === 'player';
  const isNpcSpeaking = activeSpeakerId !== 'player' && activeSpeakerId !== 'narrator';

  const isTypingDone = visibleChars >= activeEn.length;
  const hasPendingChoices = Boolean(
    !choiceReply && currentLine?.choices && currentLine.choices.length > 0
  );

  useEffect(() => {
    setVisibleChars(0);
    setRevealedZh(false);
    setActiveVocab(null);
    if (!activeEn) return;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= activeEn.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 3;
      });
    }, 16);
    return () => window.clearInterval(timer);
  }, [activeEn, lineIdx, choiceReply]);

  const activeVoiceRole =
    activeSpeakerId === 'player'
      ? heroGender === 'girl'
        ? 'hero_girl'
        : 'hero_boy'
      : activeSpeakerId;

  const speakCurrentLine = useCallback(() => {
    if (!activeEn) return;
    const voiceAccent = speakerMeta.accent ?? 'uk';
    playIeltsAudio({
      mp3Path: getDialogueMp3Path(activeVoiceRole, activeEn),
      text: activeEn,
      accent: voiceAccent,
      voiceRole: activeVoiceRole,
      rate: 1.0,
    });
  }, [activeEn, speakerMeta.accent, activeVoiceRole]);

  const cycleSpeechSpeed = () => {
    const idx = SPEED_STEPS.findIndex((s) => Math.abs(s - speechRate) < 0.03);
    const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
    setSpeechRate(next);
  };

  // Auto-read English dialogue lines in each character's distinct voice
  useEffect(() => {
    if (autoSpeak && activeEn) {
      const t = window.setTimeout(() => {
        speakCurrentLine();
      }, 140);
      return () => {
        window.clearTimeout(t);
        stopSpeaking();
      };
    }
    return () => stopSpeaking();
  }, [lineIdx, choiceReply, autoSpeak, activeEn, speakCurrentLine]);

  const advance = useCallback(() => {
    if (!isTypingDone) {
      setVisibleChars(activeEn.length);
      return;
    }
    if (hasPendingChoices) return;

    stopSpeaking();
    if (choiceReply) {
      setChoiceReply(null);
      if (lineIdx + 1 >= lines.length) {
        onComplete(earnedBonus);
      } else {
        setLineIdx((i) => i + 1);
      }
      return;
    }

    if (lineIdx + 1 >= lines.length) {
      onComplete(earnedBonus);
    } else {
      setLineIdx((i) => i + 1);
    }
  }, [
    isTypingDone,
    activeEn.length,
    hasPendingChoices,
    choiceReply,
    lineIdx,
    lines.length,
    onComplete,
    earnedBonus,
  ]);

  const handleChoice = (choice: DialogueChoice) => {
    playSfx('correct', muted);
    if (choice.bonusCoins) {
      setEarnedBonus((b) => b + choice.bonusCoins!);
    }
    setChoiceReply({
      speaker: choice.replySpeaker,
      en: choice.replyEn,
      zh: choice.replyZh,
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (!hasPendingChoices) {
          e.preventDefault();
          advance();
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        speakCurrentLine();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, hasPendingChoices, speakCurrentLine]);

  const showChineseNow = !immersionMode || revealedZh;

  return (
    <div className="vn-stage relative w-full min-h-[78vh] sm:min-h-[82vh] rounded-3xl overflow-hidden shadow-2xl border border-amber-400/25 bg-slate-950 flex flex-col justify-between select-none">
      {/* Full-bleed Illustrated Scene Background */}
      <motion.img
        src={sceneImage}
        alt={locationBadge}
        initial={{ scale: 1.05 }}
        animate={{ scale: 1.0 }}
        transition={{ duration: 6, ease: 'easeOut' }}
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-slate-950/35" />

      {/* Top Controls Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 p-3.5 sm:p-5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-amber-300/35 text-amber-200 text-xs sm:text-sm font-bold shadow-lg">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>{locationBadge}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleImmersionMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md border text-xs font-bold transition-colors ${
              immersionMode
                ? 'bg-emerald-600/85 border-emerald-300/60 text-white'
                : 'bg-slate-950/75 border-white/15 text-slate-200 hover:text-white'
            }`}
            title="切换纯英沉浸或中英双语字幕"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{immersionMode ? '纯英沉浸(点译)' : '中英双语字幕'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onComplete(earnedBonus);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900 backdrop-blur-md border border-white/15 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
          >
            <span>跳过</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Dual Character Portrait Stage: Protagonist (Left) vs NPC/Boss (Right) */}
      <div className="relative z-10 flex-1 flex items-end justify-between px-4 sm:px-10 pb-2 pointer-events-none gap-4">
        {/* Hero Portrait (Left) */}
        <motion.div
          animate={{
            scale: isPlayerSpeaking ? 1.04 : 0.93,
            opacity: isPlayerSpeaking ? 1 : 0.65,
            y: isPlayerSpeaking ? -6 : 4,
          }}
          transition={{ duration: 0.28 }}
          className="relative"
        >
          <div
            className={`vn-portrait w-32 sm:w-52 aspect-[3/4] rounded-2xl overflow-hidden border-2 shadow-[0_18px_45px_rgba(0,0,0,0.75)] bg-slate-900 ${
              isPlayerSpeaking ? 'border-emerald-400 ring-2 ring-emerald-400/30' : 'border-white/20'
            }`}
          >
            <img
              src={heroPortrait}
              alt={heroName}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-emerald-400/50 text-[11px] font-bold text-emerald-200">
            {heroName}
          </div>
        </motion.div>

        {/* Partner / NPC / Boss Portrait (Right) */}
        <AnimatePresence mode="wait">
          {partnerMeta?.portrait && (
            <motion.div
              key={partnerMeta.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{
                opacity: isNpcSpeaking ? 1 : 0.65,
                x: 0,
                scale: isNpcSpeaking ? 1.04 : 0.93,
                y: isNpcSpeaking ? -6 : 4,
              }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.28 }}
              className="relative"
            >
              <div
                className={`vn-portrait w-32 sm:w-52 aspect-[3/4] rounded-2xl overflow-hidden border-2 shadow-[0_18px_45px_rgba(0,0,0,0.75)] bg-slate-900 ${
                  isNpcSpeaking ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-white/20'
                }`}
              >
                <img
                  src={partnerMeta.portrait}
                  alt={partnerMeta.nameZh}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-amber-400/50 text-[11px] font-bold text-amber-200">
                {partnerMeta.nameEn}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Bilingual RPG Dialogue Box */}
      <div className="relative z-20 p-3 sm:p-5">
        <div
          onClick={advance}
          className="vn-dialogue-box cursor-pointer rounded-2xl bg-slate-950/90 backdrop-blur-xl border border-amber-400/35 p-4 sm:p-5 shadow-[0_14px_45px_rgba(0,0,0,0.7)]"
        >
          {/* Speaker Header + Voice Play */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-lg text-xs sm:text-sm font-black text-white ${speakerMeta.badgeBg}`}
              >
                {isPlayerSpeaking ? `${heroName} (你)` : speakerMeta.nameZh}
              </span>
              <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                {speakerMeta.nameEn} · {speakerMeta.titleZh}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  cycleSpeechSpeed();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-400/40 text-sky-200 text-[11px] font-bold transition-colors"
                title="点击切换全局语速 (0.75x ~ 1.3x)"
              >
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                <span>语速 {speechRate.toFixed(2).replace(/\.00$/, '.0')}x</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setAutoSpeak((v) => !v);
                }}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                  autoSpeak
                    ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
                title="切换翻页自动朗读英文台词"
              >
                {autoSpeak ? '自动朗读:开' : '自动朗读:关'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakCurrentLine();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold transition-colors"
                title="朗读本句英文台词 (快捷键 Space)"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{speakerMeta.accent === 'au' ? '听澳音台词' : '听英音台词'}</span>
                <span className="hidden sm:inline text-[10px] opacity-75 ml-0.5">Space</span>
              </button>
            </div>
          </div>

          {/* Primary English Dialogue Line */}
          <p className="text-base sm:text-lg font-serif font-medium text-white leading-relaxed min-h-[48px]">
            {activeEn.slice(0, visibleChars)}
            {!isTypingDone && (
              <span className="inline-block w-2 h-4 ml-1 bg-amber-400 animate-pulse align-middle" />
            )}
          </p>

          {/* Secondary Chinese Translation Subtitle */}
          <div
            onClick={(e) => {
              if (immersionMode && !revealedZh) {
                e.stopPropagation();
                setRevealedZh(true);
              }
            }}
            className="mt-2 pt-2 border-t border-white/10"
          >
            {showChineseNow ? (
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{activeZh}</p>
            ) : (
              <p className="text-xs text-amber-300/80 italic hover:text-amber-200">
                [纯英沉浸中 · 点击此处查看中文对照]
              </p>
            )}
          </div>

          {/* Tappable Band 7.5+ Vocabulary Highlights inside Dialogue */}
          {!choiceReply && currentLine?.vocabHints && currentLine.vocabHints.length > 0 && (
            <div
              className="mt-2.5 flex flex-wrap items-center gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[11px] font-bold text-amber-400">台词 7.5+ 词卡：</span>
              {currentLine.vocabHints.map((vh) => (
                <button
                  key={vh.word}
                  type="button"
                  onClick={() => {
                    setActiveVocab(activeVocab?.word === vh.word ? null : vh);
                    playIeltsAudio({ text: vh.word, accent: speakerMeta.accent ?? 'uk' });
                  }}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold border transition-colors ${
                    activeVocab?.word === vh.word
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-amber-400/15 text-amber-200 border-amber-400/40 hover:bg-amber-400/25'
                  }`}
                >
                  ✦ {vh.word}
                </button>
              ))}
              {activeVocab && (
                <span className="text-xs text-emerald-200 bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-0.5 rounded-lg">
                  {activeVocab.word} {activeVocab.ipa} — {activeVocab.zh}
                </span>
              )}
            </div>
          )}

          {/* Bilingual Player Dialogue Choices */}
          {isTypingDone && hasPendingChoices && currentLine?.choices && (
            <div
              className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              onClick={(e) => e.stopPropagation()}
            >
              {currentLine.choices.map((ch) => (
                <button
                  key={ch.labelEn}
                  type="button"
                  onClick={() => handleChoice(ch)}
                  className="text-left px-4 py-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/50 transition-all active:scale-[0.98] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-amber-100">{ch.labelEn}</div>
                    <div className="text-[11px] text-slate-300 mt-0.5">{ch.labelZh}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* Continue Hint */}
          {isTypingDone && !hasPendingChoices && (
            <div className="mt-2.5 flex items-center justify-end gap-1.5 text-xs font-bold text-amber-300">
              <span className="animate-pulse">
                {lineIdx + 1 >= lines.length ? '进入下一步冒险' : '点击或按 Enter 继续'}
              </span>
              <ChevronRight className="w-4 h-4" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
