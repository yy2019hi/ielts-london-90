"""
Batch-generate authentic British (en-GB) and Australian (en-AU) MP3 audio
for London 90 IELTS datasets using edge-tts (free, zero API key required).

Usage:
  pip install edge-tts
  python scripts/generate_audio.py
"""
import asyncio
import json
from pathlib import Path

try:
    import edge_tts
except ImportError:
    raise SystemExit("Please install edge-tts first: pip install edge-tts")

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "src" / "data"
AUDIO_DIR = ROOT / "public" / "audio"

VOICE_UK_F = "en-GB-SoniaNeural"
VOICE_UK_M = "en-GB-RyanNeural"
VOICE_AU_F = "en-AU-NatashaNeural"
VOICE_AU_M = "en-AU-WilliamNeural"


async def synth(
    text: str,
    voice: str,
    out_path: Path,
    semaphore: asyncio.Semaphore,
    fallback_voice: str | None = None,
) -> None:
    if out_path.exists() and out_path.stat().st_size > 1000:
        return
    out_path.parent.mkdir(parents=True, exist_ok=True)
    async with semaphore:
        voices_to_try = [voice] + ([fallback_voice] if fallback_voice else [])
        last_err: Exception | None = None
        for v in voices_to_try:
            try:
                communicate = edge_tts.Communicate(text=text, voice=v)
                await asyncio.wait_for(communicate.save(str(out_path)), timeout=20)
                print(f"Generated: {out_path.relative_to(ROOT)} ({v})", flush=True)
                return
            except Exception as exc:
                last_err = exc
                if out_path.exists():
                    out_path.unlink(missing_ok=True)
        if last_err:
            raise last_err


async def main() -> None:
    semaphore = asyncio.Semaphore(4)
    tasks = []

    # 1. Word cards (UK + AU word pronunciation & UK example sentence)
    words = json.loads((DATA_DIR / "words_75.json").read_text(encoding="utf-8"))
    for idx, w in enumerate(words):
        uk_voice = VOICE_UK_F if idx % 2 == 0 else VOICE_UK_M
        au_voice = VOICE_AU_F if idx % 2 == 0 else VOICE_AU_M
        tasks.append(synth(w["word"], uk_voice, AUDIO_DIR / "words" / f"{w['id']}_uk.mp3", semaphore))
        tasks.append(synth(w["word"], au_voice, AUDIO_DIR / "words" / f"{w['id']}_au.mp3", semaphore))

    # 2. Collocations (UK pronunciation)
    collocs = json.loads((DATA_DIR / "collocations_75.json").read_text(encoding="utf-8"))
    for idx, c in enumerate(collocs):
        voice = VOICE_UK_M if idx % 2 == 0 else VOICE_UK_F
        tasks.append(synth(c["fullPhrase"], voice, AUDIO_DIR / "colloc" / f"{c['id']}.mp3", semaphore))

    # 3. Listening clips (Part 1-4 UK / AU scripts)
    clips = json.loads((DATA_DIR / "listening_75.json").read_text(encoding="utf-8"))
    for idx, clip in enumerate(clips):
        if clip["accent"] == "uk":
            voice = VOICE_UK_F if idx % 2 == 0 else VOICE_UK_M
            fallback = VOICE_UK_M if voice == VOICE_UK_F else VOICE_UK_F
        else:
            voice = VOICE_AU_F
            fallback = VOICE_AU_M
        tasks.append(synth(clip["audioScript"], voice, AUDIO_DIR / "listening" / f"{clip['id']}.mp3", semaphore, fallback))

    print(f"Starting synthesis of up to {len(tasks)} audio tracks...")
    await asyncio.gather(*tasks)
    print("All audio tracks ready!")


if __name__ == "__main__":
    asyncio.run(main())
