import type { AccentType } from '../types/ielts';
import { bgmEngine } from './bgm';

/**
 * Bulletproof Cross-Platform IELTS Audio Engine (PC + iOS Safari + Android + WeChat)
 *
 * Playback priority:
 *  1. Local pre-generated UK/AU neural MP3 (/audio/words|colloc|listening/*.mp3)
 *  2. Online Studio UK Word MP3 (Youdao dictvoice, type=1, direct China access)
 *  3. Online UK Sentence/Phrase MP3 (Baidu gettts, lan=uk, direct China access with no-referrer)
 *  4. Browser Web Speech API fallback (fixed Chrome/Safari cancel-then-speak bug)
 *
 * Uses a single persistent unlocked HTMLAudioElement so iOS/Android allow playback
 * even after async transitions or card switches.
 */

// 1-sample silent WAV data URI for unlocking iOS/Android HTMLAudioElement on first tap
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let sharedAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let activePlayToken = 0;
let audioCtx: AudioContext | null = null;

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

/**
 * Call once inside the very first user gesture (pointerdown / touchstart / click)
 * to unlock both HTMLAudioElement and Web Audio API on iOS Safari & mobile browsers.
 */
export function unlockMobileAudio(): void {
  if (typeof window === 'undefined') return;
  getAudioContext();

  // Warm up browser speech voices in background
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

    // Guard against hanging network fetches (e.g., offline mobile)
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

    el.muted = false;
    el.volume = 1.0;
    el.onended = () => finish(true);
    el.onerror = () => finish(false);
    el.src = url;
    try {
      el.playbackRate = Math.max(0.65, Math.min(1.5, rate));
    } catch {
      // ignore unsupported playbackRate
    }

    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          audioUnlocked = true;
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

function buildFallbackAudioUrls(text: string, accent: AccentType, rate: number): string[] {
  const cleaned = cleanTextForOnlineTts(text);
  if (!cleaned) return [];

  const urls: string[] = [];
  const isSingleWord = /^[A-Za-z][A-Za-z-]{0,30}$/.test(cleaned);

  // Tier 2: Studio UK pronunciation for single words (Youdao type=1 = British English)
  if (isSingleWord) {
    urls.push(
      `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(cleaned)}&type=${
        accent === 'au' ? 1 : 1
      }`
    );
  }

  // Tier 3: Baidu UK English TTS MP3 (works cleanly in mainland China for both words & sentences!)
  const baiduText = cleaned.length > 260 ? cleaned.slice(0, 260) : cleaned;
  const spd = rate < 0.88 ? 2 : 3;
  urls.push(
    `https://fanyi.baidu.com/gettts?lan=uk&text=${encodeURIComponent(
      baiduText
    )}&spd=${spd}&source=web`
  );

  return urls;
}

function speakWithWebSpeech(
  text: string,
  accent: AccentType,
  rate: number,
  token: number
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
      utterance.rate = rate;

      const voices = window.speechSynthesis.getVoices();
      const exactVoice =
        voices.find(
          (v) =>
            v.lang.toLowerCase() === targetLang.toLowerCase() &&
            /natural|neural|google|daniel|serena|karen|gordon|libby|sonia/i.test(v.name)
        ) ||
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));

      if (exactVoice) {
        utterance.voice = exactVoice;
      }

      let done = false;
      const safeResolve = () => {
        if (done) return;
        done = true;
        resolve();
      };

      utterance.onend = safeResolve;
      utterance.onerror = safeResolve;
      // Failsafe so UI never sticks in "playing" state if browser silently drops speech
      window.setTimeout(safeResolve, Math.min(18000, Math.max(3000, text.length * 110)));

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        safeResolve();
      }
    };

    // Classic Chrome/Safari fix: only cancel if active, and yield briefly before speak()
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
 */
export async function playIeltsAudio(options: {
  mp3Path?: string;
  text: string;
  accent?: AccentType;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<void> {
  const { mp3Path, text, accent = 'uk', rate = 1.0, onStart, onEnd } = options;
  stopSpeaking();
  const token = activePlayToken;
  bgmEngine.setDucked(true);
  onStart?.();

  const finish = () => {
    if (token === activePlayToken) {
      bgmEngine.setDucked(false);
    }
    onEnd?.();
  };

  // Tier 1: Local pre-synthesized neural MP3
  if (mp3Path) {
    const ok = await playUrlOnSharedAudio(mp3Path, rate, token);
    if (ok || token !== activePlayToken) {
      finish();
      return;
    }
  }

  // Tier 2 & 3: Direct UK MP3 audio (Youdao for single words -> Baidu UK TTS for phrases/sentences)
  const fallbackUrls = buildFallbackAudioUrls(text, accent, rate);
  for (const url of fallbackUrls) {
    if (token !== activePlayToken) {
      finish();
      return;
    }
    const ok = await playUrlOnSharedAudio(url, rate, token);
    if (ok) {
      finish();
      return;
    }
  }

  // Tier 4: Browser Web Speech API fallback (offline mode)
  if (token === activePlayToken) {
    await speakWithWebSpeech(text, accent, rate, token);
  }
  finish();
}

/**
 * Crisp tactile Web Audio sound effects (zero external assets).
 */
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
    playTone(587.33, now, 0.12, 0.08, 'triangle'); // D5
    playTone(880, now + 0.07, 0.16, 0.09, 'triangle'); // A5
  } else if (kind === 'combo') {
    playTone(523.25, now, 0.1, 0.08, 'triangle'); // C5
    playTone(659.25, now + 0.06, 0.1, 0.08, 'triangle'); // E5
    playTone(783.99, now + 0.12, 0.12, 0.09, 'triangle'); // G5
    playTone(1046.5, now + 0.18, 0.2, 0.1, 'triangle'); // C6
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
