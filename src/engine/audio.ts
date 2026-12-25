import type { AccentType } from '../types/ielts';
import { bgmEngine } from './bgm';

/**
 * Bulletproof Cross-Platform IELTS Audio Engine (PC + iOS Safari + Android + WeChat)
 *
 * Playback priority:
 *  1. Local pre-generated UK/AU multi-cast neural MP3 (./audio/dialogue|words|colloc|listening/*.mp3)
 *  2. Online Studio UK Word MP3 (Youdao dictvoice, type=1, direct China access)
 *  3. Online UK/EN Sentence MP3 (Baidu gettts, direct China access with no-referrer)
 *  4. Browser Web Speech API fallback (fixed Chrome/Safari cancel-then-speak bug)
 *
 * Supports global user-controlled speech speed (0.75x ~ 1.3x) across every module!
 */

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let sharedAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let activePlayToken = 0;
let audioCtx: AudioContext | null = null;
let globalSpeechRate = 1.0;

export function setGlobalSpeechRate(rate: number): void {
  globalSpeechRate = Math.max(0.65, Math.min(1.4, rate));
  if (sharedAudio && !sharedAudio.paused) {
    try {
      sharedAudio.playbackRate = globalSpeechRate;
    } catch {
      // ignore
    }
  }
}

export function getGlobalSpeechRate(): number {
  return globalSpeechRate;
}

/** Deterministic FNV-1a 32-bit hash matching scripts/generate_dialogue_audio.py */
function normalizeDialogueText(s: string): string {
  return s
    .replace(/“/g, '"')
    .replace(/”/g, '"')
    .replace(/’/g, "'")
    .replace(/‘/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function fnv1a32Hex(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function getDialogueMp3Path(voiceRole: string, text: string): string {
  const norm = normalizeDialogueText(text);
  const hash = fnv1a32Hex(`${voiceRole}|${norm}`);
  return `./audio/dialogue/dlg_${voiceRole}_${hash}.mp3`;
}

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
    sharedAudio.setAttribute('playsinline', 'true');
  }
  return sharedAudio;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockMobileAudio(): void {
  if (typeof window === 'undefined') return;
  getAudioContext();

  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // ignore
    }
  }

  if (audioUnlocked) return;
  const el = getSharedAudio();
  if (!el) return;

  const unlockToken = activePlayToken;
  try {
    el.muted = true;
    el.src = SILENT_WAV_DATA_URI;
    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (activePlayToken === unlockToken) {
          el.pause();
          el.currentTime = 0;
        }
        el.muted = false;
        audioUnlocked = true;
      }).catch(() => {
        el.muted = false;
      });
    } else {
      el.muted = false;
      audioUnlocked = true;
    }
  } catch {
    el.muted = false;
  }
}

export function stopSpeaking(): void {
  activePlayToken += 1;
  if (sharedAudio) {
    try {
      sharedAudio.onended = null;
      sharedAudio.onerror = null;
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }
  bgmEngine.setDucked(false);
}

function playUrlOnSharedAudio(url: string, rate: number, token: number): Promise<boolean> {
  return new Promise((resolve) => {
    const el = getSharedAudio();
    if (!el || token !== activePlayToken) {
      resolve(false);
      return;
    }

    let settled = false;
    let timeoutId: number | null = null;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (el.onended) el.onended = null;
      if (el.onerror) el.onerror = null;
      resolve(ok);
    };

    timeoutId = window.setTimeout(() => {
      if (el.readyState < 2 && el.currentTime === 0) {
        try {
          el.pause();
        } catch {
          // ignore
        }
        finish(false);
      }
    }, 6500);

    const clampedRate = Math.max(0.55, Math.min(1.6, rate));
    el.muted = false;
    el.volume = 1.0;
    el.onended = () => finish(true);
    el.onerror = () => finish(false);
    el.src = url;
    try {
      el.defaultPlaybackRate = clampedRate;
      el.playbackRate = clampedRate;
    } catch {
      // ignore unsupported playbackRate
    }

    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          audioUnlocked = true;
          try {
            el.playbackRate = clampedRate;
          } catch {
            // ignore
          }
        })
        .catch(() => finish(false));
    }
  });
}

function cleanTextForOnlineTts(raw: string): string {
  return raw
    .replace(/[“”‘’]/g, "'")
    .replace(/—/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildFallbackAudioUrls(
  text: string,
  accent: AccentType,
  effectiveRate: number,
  voiceRole?: string
): string[] {
  const cleaned = cleanTextForOnlineTts(text);
  if (!cleaned) return [];

  const urls: string[] = [];
  const isSingleWord = /^[A-Za-z][A-Za-z-]{0,30}$/.test(cleaned);

  if (isSingleWord) {
    urls.push(
      `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(cleaned)}&type=${
        accent === 'au' ? 1 : 1
      }`
    );
  }

  const baiduText = cleaned.length > 260 ? cleaned.slice(0, 260) : cleaned;
  // Distinguish male/hero vs NPC voices even in dynamic online fallback via uk vs en voice
  const lan = voiceRole === 'hero_boy' || voiceRole === 'arthur' || voiceRole === 'warden' ? 'en' : 'uk';
  const spd = effectiveRate < 0.85 ? 2 : effectiveRate > 1.15 ? 4 : 3;
  urls.push(
    `https://fanyi.baidu.com/gettts?lan=${lan}&text=${encodeURIComponent(
      baiduText
    )}&spd=${spd}&source=web`
  );

  return urls;
}

function speakWithWebSpeech(
  text: string,
  accent: AccentType,
  rate: number,
  token: number,
  voiceRole?: string
): Promise<void> {
  return new Promise((resolve) => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      token !== activePlayToken
    ) {
      resolve();
      return;
    }

    const doSpeak = () => {
      if (token !== activePlayToken) {
        resolve();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      const targetLang = accent === 'au' ? 'en-AU' : 'en-GB';
      utterance.lang = targetLang;
      utterance.rate = Math.max(0.55, Math.min(1.6, rate));

      const wantsMale =
        voiceRole === 'hero_boy' ||
        voiceRole === 'arthur' ||
        voiceRole === 'warden' ||
        voiceRole === 'shenyan' ||
        voiceRole === 'linmo';

      const voices = window.speechSynthesis.getVoices();
      const exactVoice =
        (wantsMale
          ? voices.find(
              (v) =>
                v.lang.toLowerCase().startsWith('en') &&
                /daniel|oliver|ryan|george|male|gordon|arthur|alex|guy|andrew/i.test(v.name)
            )
          : voices.find(
              (v) =>
                v.lang.toLowerCase().startsWith('en') &&
                /sonia|libby|hollie|serena|karen|natasha|female|samantha|ava/i.test(v.name)
            )) ||
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));

      if (exactVoice) {
        utterance.voice = exactVoice;
      }
      if (voiceRole === 'warden') utterance.pitch = 0.8;
      else if (voiceRole === 'hero_boy') utterance.pitch = 1.08;

      let done = false;
      const safeResolve = () => {
        if (done) return;
        done = true;
        resolve();
      };

      utterance.onend = safeResolve;
      utterance.onerror = safeResolve;
      window.setTimeout(safeResolve, Math.min(18000, Math.max(3000, text.length * 110)));

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        safeResolve();
      }
    };

    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
      window.setTimeout(doSpeak, 40);
    } else {
      doSpeak();
    }
  });
}

/**
 * Play high-quality IELTS English pronunciation across PC & mobile browsers.
 * Automatically respects global user speed setting (speechRate).
 */
export async function playIeltsAudio(options: {
  mp3Path?: string;
  text: string;
  accent?: AccentType;
  rate?: number; // relative multiplier (e.g. 0.78 for slow button, 1.0 normal)
  voiceRole?: string;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<void> {
  const { mp3Path, text, accent = 'uk', rate = 1.0, voiceRole, onStart, onEnd } = options;
  stopSpeaking();
  const token = activePlayToken;
  const effectiveRate = Math.max(0.55, Math.min(1.6, rate * globalSpeechRate));
  bgmEngine.setDucked(true);
  onStart?.();

  const finish = () => {
    if (token === activePlayToken) {
      bgmEngine.setDucked(false);
    }
    onEnd?.();
  };

  // Tier 1: Local pre-synthesized multi-cast neural MP3
  if (mp3Path) {
    const ok = await playUrlOnSharedAudio(mp3Path, effectiveRate, token);
    if (ok || token !== activePlayToken) {
      finish();
      return;
    }
  }

  // Tier 2 & 3: Direct UK/EN MP3 audio (Youdao words -> Baidu TTS sentences)
  const fallbackUrls = buildFallbackAudioUrls(text, accent, effectiveRate, voiceRole);
  for (const url of fallbackUrls) {
    if (token !== activePlayToken) {
      finish();
      return;
    }
    const ok = await playUrlOnSharedAudio(url, effectiveRate, token);
    if (ok) {
      finish();
      return;
    }
  }

  // Tier 4: Browser Web Speech API fallback (offline mode)
  if (token === activePlayToken) {
    await speakWithWebSpeech(text, accent, effectiveRate, token, voiceRole);
  }
  finish();
}

export function playSfx(kind: 'correct' | 'combo' | 'wrong' | 'complete', muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    start: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'sine'
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (kind === 'correct') {
    playTone(587.33, now, 0.12, 0.08, 'triangle');
    playTone(880, now + 0.07, 0.16, 0.09, 'triangle');
  } else if (kind === 'combo') {
    playTone(523.25, now, 0.1, 0.08, 'triangle');
    playTone(659.25, now + 0.06, 0.1, 0.08, 'triangle');
    playTone(783.99, now + 0.12, 0.12, 0.09, 'triangle');
    playTone(1046.5, now + 0.18, 0.2, 0.1, 'triangle');
  } else if (kind === 'wrong') {
    playTone(240, now, 0.14, 0.08, 'sawtooth');
    playTone(190, now + 0.08, 0.18, 0.07, 'sawtooth');
  } else if (kind === 'complete') {
    playTone(523.25, now, 0.14, 0.09, 'triangle');
    playTone(659.25, now + 0.1, 0.14, 0.09, 'triangle');
    playTone(783.99, now + 0.2, 0.14, 0.09, 'triangle');
    playTone(1046.5, now + 0.3, 0.32, 0.11, 'triangle');
  }
}
