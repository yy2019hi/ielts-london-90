import { useState } from 'react';
import { Volume2, Turtle } from 'lucide-react';
import { playIeltsAudio } from '../engine/audio';
import type { AccentType } from '../types/ielts';

interface AudioButtonProps {
  mp3Path?: string;
  text: string;
  accent: AccentType;
  label?: string;
  compact?: boolean;
  showSlow?: boolean;
}

export function AudioButton({
  mp3Path,
  text,
  accent,
  label,
  compact = false,
  showSlow = true,
}: AudioButtonProps) {
  const [playingRate, setPlayingRate] = useState<number | null>(null);

  const handlePlay = async (rate: number) => {
    await playIeltsAudio({
      mp3Path,
      text,
      accent,
      rate,
      onStart: () => setPlayingRate(rate),
      onEnd: () => setPlayingRate(null),
    });
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => handlePlay(1.0)}
        className={`inline-flex items-center gap-1.5 rounded-xl border font-medium transition-all active:scale-95 ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
        } ${
          playingRate === 1.0
            ? 'bg-london text-white border-london shadow-sm'
            : 'bg-white text-london border-blue-200 hover:bg-blue-50'
        }`}
        title="播放原音 (快捷键 Space)"
      >
        <Volume2 className={`w-4 h-4 ${playingRate === 1.0 ? 'animate-pulse' : ''}`} />
        <span>{label ?? (accent === 'au' ? '澳音' : '英音')}</span>
        {!compact && <span className="kbd-pill ml-0.5">Space</span>}
      </button>

      {showSlow && (
        <button
          type="button"
          onClick={() => handlePlay(0.78)}
          className={`inline-flex items-center gap-1 rounded-xl border font-medium transition-all active:scale-95 ${
            compact ? 'px-2 py-1.5 text-xs' : 'px-3 py-2 text-sm'
          } ${
            playingRate === 0.78
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
          }`}
          title="0.8x 慢速精听 (快捷键 R)"
        >
          <Turtle className="w-3.5 h-3.5" />
          <span>0.8x</span>
          {!compact && <span className="kbd-pill ml-0.5">R</span>}
        </button>
      )}
    </div>
  );
}
