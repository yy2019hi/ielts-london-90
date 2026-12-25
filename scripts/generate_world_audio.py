"""
Synthesize UK/AU neural MP3 audio for the new world-native Embervale & Cloudpeak 404
IELTS Listening clips (8 files) and Academic Collocations (16 files) via edge-tts.
"""
import asyncio
import os
import re
import edge_tts

ROOT = os.path.dirname(os.path.dirname(__file__))
AUDIO_DIR = os.path.join(ROOT, "public", "audio")
os.makedirs(os.path.join(AUDIO_DIR, "listening"), exist_ok=True)
os.makedirs(os.path.join(AUDIO_DIR, "colloc"), exist_ok=True)

UK_VOICE = "en-GB-SoniaNeural"
AU_VOICE = "en-AU-NatashaNeural"

LISTENING_CLIPS = [
    ("ev_l1", "uk", "Hello Shen Yan, I checked the warehouse quote for our luminous crystal salt. The guild broker originally asked for forty-eight gold coins per crate, and last winter we paid forty-two. However, since we are ordering twelve crates ahead of the IPO bell, he knocked six coins off last winter's rate, bringing it down to thirty-six coins per crate."),
    ("ev_l2", "au", "Attention evening visitors to the Embervale Lantern Market! Because cobblers are repairing the stone bridge by the south archway, Puff's popular zero-calorie mana tea stall will not operate near the hotpot cauldron tonight. We initially planned to place it beside the blacksmith anvil, yet the smoke was too heavy, so you will now find it right opposite the western spice fountain."),
    ("ev_l3", "uk", "Wait a moment, Shen Yan. The ledger dates looked suspicious at first, though a clerical typo could explain that. True, and the black soot near the jetty might have drifted from passing barges. Exactly. What cannot be dismissed is the saffron-scented alchemical dye found exclusively inside Vane's hidden brass conduit—your herbal tea factory never uses mineral dye. Spot on. That chemical match settles it."),
    ("ev_l4", "au", "In closing our environmental audit of the Embervale River, many engineers assumed volcanic gravel beds were installed merely to slow boat traffic or trap visible leaves. In reality, their primary ecological function is far more subtle: their porous surfaces host naturally occurring microbes that break down dissolved alchemical runoff long before it reaches downstream farmland."),
    ("cp_l1", "uk", "Hi Lin Mo, regarding your room booking for the Dorm 404 coffee club briefing. You originally requested four thirty in the afternoon, and I temporarily pencilled you in for five fifteen. However, Dean Ma's tortoise-care seminar runs late, so we have officially moved your slot forward by half an hour from five fifteen to four forty-five in Room 208."),
    ("cp_l2", "au", "Welcome to the newly renovated Cloudpeak Campus Radio Tower! As you step off the lift on the second floor, the live mixing booth is straight ahead. Previously, our backup tape archive occupied the tiny cupboard beside the vending machine, which caused heat damage. This semester, we shifted all archival reels into the climate-controlled room directly behind the glass interview lounge."),
    ("cp_l3", "uk", "Su Wan, do you think my questionnaire is too long? There are twenty questions. Twenty items is actually fine for undergraduates, and the layout looks neat enough. What worries me is that five of your questions use leading wording, like asking students why they hate boring lectures, which practically forces a biased answer. Oh! Right, I should rewrite those neutrally before we distribute it."),
    ("cp_l4", "au", "During last term's campus study, students who reread highlighted chapters felt remarkably confident—yet their retention collapsed within seventy-two hours. By contrast, when learners deliberately retrieve a word right as it begins to fade, that brief mental struggle strengthens neural pathways far more durably than passive familiarity ever could."),
]

COLLOCATIONS = [
    ("ev_c01", "curb river contamination"),
    ("ev_c02", "scrutinise quarterly ledgers"),
    ("ev_c03", "mitigate supply bottlenecks"),
    ("ev_c04", "abolish monopolistic clauses"),
    ("ev_c05", "corroborate audit testimony"),
    ("ev_c06", "bolster investor confidence"),
    ("ev_c07", "allocate emergency capital"),
    ("ev_c08", "disseminate fabricated rumours"),
    ("cp_c01", "alleviate exam anxiety"),
    ("cp_c02", "conduct an empirical survey"),
    ("cp_c03", "refute a flawed allegation"),
    ("cp_c04", "foster autonomous learning"),
    ("cp_c05", "yield reliable findings"),
    ("cp_c06", "remedy structural flaws"),
    ("cp_c07", "reach a unanimous verdict"),
    ("cp_c08", "bridge the knowledge gap"),
]


async def synth(text: str, voice: str, out_path: str):
    if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
        return
    for attempt_voice in (voice, UK_VOICE):
        try:
            comm = edge_tts.Communicate(text, attempt_voice, rate="-2%")
            await asyncio.wait_for(comm.save(out_path), timeout=25)
            print(f"[OK] {os.path.relpath(out_path, ROOT)} ({attempt_voice})")
            return
        except Exception as exc:
            print(f"[RETRY] {out_path} ({attempt_voice}): {exc}")


async def main():
    sem = asyncio.Semaphore(3)

    async def run_one(text: str, voice: str, path: str):
        async with sem:
            await synth(text, voice, path)

    tasks = []
    for cid, acc, script in LISTENING_CLIPS:
        voice = AU_VOICE if acc == "au" else UK_VOICE
        path = os.path.join(AUDIO_DIR, "listening", f"{cid}.mp3")
        tasks.append(run_one(script, voice, path))

    for cid, phrase in COLLOCATIONS:
        path = os.path.join(AUDIO_DIR, "colloc", f"{cid}.mp3")
        tasks.append(run_one(phrase, UK_VOICE, path))

    await asyncio.gather(*tasks)
    print("All world-native audio files complete!")


if __name__ == "__main__":
    asyncio.run(main())
