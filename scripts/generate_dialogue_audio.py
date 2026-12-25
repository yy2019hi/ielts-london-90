"""
Synthesize distinct multi-cast UK/AU/Commonwealth neural voice acting MP3s
for ALL RPG visual novel dialogues (London Prologue + 4 chapters, Embervale 3 chapters,
Cloudpeak 404 3 chapters), including separate Boy & Girl hero voices!

Uses deterministic FNV-1a 32-bit hash matching src/engine/audio.ts::getDialogueMp3Path().
"""
import asyncio
import os
import re
import edge_tts

ROOT = os.path.dirname(os.path.dirname(__file__))
OUT_DIR = os.path.join(ROOT, "public", "audio", "dialogue")
os.makedirs(OUT_DIR, exist_ok=True)

# Distinct neural voice actor per character!
CAST_VOICES = {
    "hero_boy": ("en-GB-OliverNeural", "+4%", "+6Hz"),
    "hero_girl": ("en-GB-HollieNeural", "+4%", "+6Hz"),
    "arthur": ("en-IE-ConnorNeural", "+0%", "+0Hz"),
    "claire": ("en-AU-NatashaNeural", "+2%", "+0Hz"),
    "warden": ("en-GB-OliverNeural", "-6%", "-16Hz"),
    "barnaby": ("en-AU-WilliamMultilingualNeural", "+2%", "+0Hz"),
    "shenyan": ("en-NZ-MitchellNeural", "+4%", "+2Hz"),
    "lyra": ("en-IE-EmilyNeural", "+0%", "+0Hz"),
    "linmo": ("en-CA-LiamNeural", "+5%", "+2Hz"),
    "suwan": ("en-NZ-MollyNeural", "+0%", "+0Hz"),
    "narrator": ("en-GB-HollieNeural", "-4%", "-6Hz"),
}


def normalize_text(s: str) -> str:
    return re.sub(r"\s+", " ", s.replace("“", '"').replace("”", '"').replace("’", "'").replace("‘", "'")).strip()


def fnv1a_32(s: str) -> str:
    h = 0x811C9DC5
    for ch in s:
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def extract_dialogue_pairs(ts_path: str) -> list[tuple[str, str]]:
    text = open(ts_path, encoding="utf-8").read()
    pairs: list[tuple[str, str]] = []

    # 1. speaker: 'xxx', en: '...'
    for m in re.finditer(
        r"speaker:\s*'([a-z_]+)'\s*,\s*\n\s*en:\s*'((?:\\'|[^'])+)'",
        text,
    ):
        spk = m.group(1)
        en = m.group(2).replace("\\'", "'")
        pairs.append((spk, en))

    # 2. replySpeaker: 'xxx', replyEn: '...'
    for m in re.finditer(
        r"replySpeaker:\s*'([a-z_]+)'\s*,\s*\n\s*replyEn:\s*'((?:\\'|[^'])+)'",
        text,
    ):
        spk = m.group(1)
        en = m.group(2).replace("\\'", "'")
        pairs.append((spk, en))

    return pairs


async def synth_one(role: str, raw_en: str, sem: asyncio.Semaphore):
    norm = normalize_text(raw_en)
    h = fnv1a_32(f"{role}|{norm}")
    out_path = os.path.join(OUT_DIR, f"dlg_{role}_{h}.mp3")
    if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
        return "cached"

    voice, rate, pitch = CAST_VOICES.get(role, CAST_VOICES["narrator"])
    async with sem:
        for attempt_voice, attempt_rate, attempt_pitch in (
            (voice, rate, pitch),
            ("en-GB-OliverNeural" if role in ("hero_boy", "arthur", "warden", "shenyan", "linmo") else "en-GB-HollieNeural", "+0%", "+0Hz"),
        ):
            try:
                comm = edge_tts.Communicate(norm, attempt_voice, rate=attempt_rate, pitch=attempt_pitch)
                await asyncio.wait_for(comm.save(out_path), timeout=25)
                print(f"[OK] {role:10s} -> dlg_{role}_{h}.mp3 ({attempt_voice})")
                return "ok"
            except Exception as exc:
                print(f"[RETRY] {role} ({attempt_voice}): {exc}")
        return "fail"


async def main():
    files = [
        os.path.join(ROOT, "src", "data", "story_quests.ts"),
        os.path.join(ROOT, "src", "data", "multiverse_worlds.ts"),
    ]
    jobs: list[tuple[str, str]] = []
    seen = set()

    for fp in files:
        for spk, en in extract_dialogue_pairs(fp):
            roles = ["hero_boy", "hero_girl"] if spk == "player" else [spk]
            for r in roles:
                key = (r, normalize_text(en))
                if key not in seen:
                    seen.add(key)
                    jobs.append((r, en))

    print(f"Found {len(jobs)} unique multi-cast dialogue voice lines to synthesize...")
    sem = asyncio.Semaphore(4)
    results = await asyncio.gather(*(synth_one(r, en, sem) for r, en in jobs))
    ok = sum(1 for x in results if x in ("ok", "cached"))
    fail = sum(1 for x in results if x == "fail")
    print(f"\nDONE! {ok}/{len(jobs)} dialogue voice files ready (failed={fail}).")


if __name__ == "__main__":
    asyncio.run(main())
