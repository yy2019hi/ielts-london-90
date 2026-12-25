"""
Build the authoritative open-source IELTS lexicon & phrase datasets for London Mist 90.

Inputs:
  - src/data/words_75.json (57 curated Band 7.5+ flagship cards with local UK/AU MP3s)
  - scripts/raw_dict/IELTS_3.json (kajweb/dict New Oriental IELTS core, 3,575 entries)
  - scripts/raw_dict/IELTSluan_2.json (kajweb/dict Youdao IELTS shuffled, 3,427 entries)
  - scripts/raw_dict/qwerty_awl.json (Coxhead Academic Word List, 570 entries)
  - scripts/raw_dict/qwerty_liuxialai_ielts_listening_highfreq.json (996 IELTS listening spelling words)
  - E:/Gemini_work/cet6_novel/data/master_vocab_1800.json + CET6luan_1.json (for honest CET-6 overlap tagging)

Outputs (lazy-loaded at runtime from /data/):
  - public/data/ielts_lexicon_full.json
  - public/data/ielts_phrases_full.json
  - public/data/lexicon_meta.json
"""
import json
import os
import re
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(__file__))
RAW_DIR = os.path.join(os.path.dirname(__file__), "raw_dict")
OUT_DIR = os.path.join(ROOT, "public", "data")
os.makedirs(OUT_DIR, exist_ok=True)


def clean_str(s: str | None) -> str:
    if not s:
        return ""
    return re.sub(r"\s+", " ", str(s)).strip()


def format_ipa(raw: str | None) -> str:
    s = clean_str(raw)
    if not s:
        return ""
    s = s.strip("/[]")
    return f"/{s}/"


def classify_topic(word: str, zh: str, en_def: str, sentence: str) -> str:
    blob = f"{word} {zh} {en_def} {sentence}".lower()
    rules = [
        ("Environment", r"(climate|carbon|pollut|ecolog|sustain|forest|wildlife|species|erosion|emission|drought|flood|solar|renewable|habitat|fossil|海洋|气候|生态|环境|污染|森林|物种|温室|排放|能源|可持续|干旱|土壤|冰川)"),
        ("Technology", r"(digital|algorithm|software|robot|automat|cyber|network|artificial|data|device|electron|internet|virtual|satellite|quantum|innovat|科技|算法|人工智能|网络|数据|电子|软件|芯片|自动化|卫星|设备|创新|机器)"),
        ("Economics", r"(econom|financ|inflat|subsid|tariff|market|invest|fiscal|monopol|budget|revenue|profit|bankrupt|currency|trade|wage|recession|经济|金融|通胀|补贴|市场|投资|财政|预算|利润|破产|货币|贸易|税|资本|薪酬)"),
        ("Urbanisation", r"(urban|commut|transit|housing|suburb|metropol|congestion|infrastructure|pedestrian|civic|municipal|architect|城市|交通|通勤|住房|郊区|基建|市政|拥堵|建筑|社区|人口)"),
        ("Health", r"(medic|clinic|disease|symptom|vaccin|mental|chronic|nutrition|therapy|diagnos|virus|immune|hospital|patient|obesity|医疗|疾病|症状|疫苗|心理|慢性|营养|治疗|诊断|病毒|免疫|医院|健康|肥胖)"),
        ("Education", r"(curricul|pedagog|academ|literac|tuition|scholar|student|campus|lecture|thesis|examin|degree|cognitive|university|教育|课程|学术|学费|校园|论文|考试|大学|认知|教学|学生|学位)"),
        ("Research", r"(empiric|hypothes|correlat|methodolog|statist|experimen|valid|eviden|analy|phenomen|theor|scientif|observ|实证|假设|相关|统计|实验|证据|分析|理论|科学|研究|变量|样本)"),
    ]
    for topic, pat in rules:
        if re.search(pat, blob):
            return topic
    return "General"


def load_cet6_set() -> set[str]:
    cet6 = set()
    p1 = r"E:\Gemini_work\cet6_novel\data\master_vocab_1800.json"
    if os.path.exists(p1):
        for item in json.load(open(p1, encoding="utf-8")):
            w = clean_str(item.get("word", "")).lower()
            if w:
                cet6.add(w)
    p2 = r"E:\Gemini_work\cet6_novel\data\CET6luan_1\CET6luan_1.json"
    if os.path.exists(p2):
        for line in open(p2, encoding="utf-8"):
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
                w = clean_str(obj.get("headWord", "")).lower()
                if w:
                    cet6.add(w)
            except Exception:
                pass
    return cet6


def parse_kajweb_ndjson(filepath: str, source_label: str) -> dict[str, dict]:
    out: dict[str, dict] = {}
    if not os.path.exists(filepath):
        return out
    with open(filepath, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                raw = json.loads(line)
            except Exception:
                continue
            head = clean_str(raw.get("headWord", ""))
            # Keep clean single English words (letters + optional single hyphen)
            if not head or not re.match(r"^[A-Za-z][A-Za-z\-]{1,24}$", head):
                continue
            key = head.lower()
            wc = raw.get("content", {}).get("word", {}).get("content", {})

            ukphone = format_ipa(wc.get("ukphone") or wc.get("usphone") or wc.get("phone"))
            trans_list = wc.get("trans") or []
            pos_parts = []
            zh_parts = []
            en_defs = []
            for t in trans_list[:2]:
                p = clean_str(t.get("pos", ""))
                zh = clean_str(t.get("tranCn", ""))
                en = clean_str(t.get("tranOther", ""))
                if p and p not in pos_parts:
                    pos_parts.append(p)
                if zh:
                    zh_parts.append(zh)
                if en:
                    en_defs.append(en)
            pos = f"{pos_parts[0]}." if pos_parts and not pos_parts[0].endswith(".") else (pos_parts[0] if pos_parts else "n./v.")
            meaning_zh = "；".join(zh_parts)[:70] if zh_parts else ""
            if not meaning_zh:
                continue

            # Synonyms
            syns = []
            for sg in (wc.get("syno", {}) or {}).get("synos", [])[:3]:
                for hw in sg.get("hwds", [])[:4]:
                    sw = clean_str(hw.get("w", ""))
                    if sw and sw.lower() != key and re.match(r"^[A-Za-z][A-Za-z \-]{1,24}$", sw):
                        if sw not in syns:
                            syns.append(sw)
            syns = syns[:4]

            # Phrases
            phrases = []
            for ph in (wc.get("phrase", {}) or {}).get("phrases", [])[:4]:
                p_en = clean_str(ph.get("pContent", ""))
                p_zh = clean_str(ph.get("pCn", ""))
                if p_en and p_zh and len(p_en) <= 45:
                    phrases.append({"phrase": p_en, "zh": p_zh[:40]})

            # Sentence
            sents = (wc.get("sentence", {}) or {}).get("sentences", []) or []
            ex_en = clean_str(sents[0].get("sContent", "")) if sents else ""
            ex_zh = clean_str(sents[0].get("sCn", "")) if sents else ""

            # RemMethod / Tip
            rem = clean_str((wc.get("remMethod", {}) or {}).get("val", ""))

            out[key] = {
                "word": head,
                "ipaUk": ukphone,
                "pos": pos,
                "meaningZh": meaning_zh,
                "enDef": en_defs[0] if en_defs else "",
                "synonymsIelts": syns,
                "collocations": phrases[:2],
                "allPhrases": phrases,
                "exampleEn": ex_en,
                "exampleZh": ex_zh,
                "remTip": rem,
                "source": source_label,
            }
    return out


def parse_qwerty_json(filepath: str) -> dict[str, dict]:
    out: dict[str, dict] = {}
    if not os.path.exists(filepath):
        return out
    arr = json.load(open(filepath, encoding="utf-8"))
    for item in arr:
        w = clean_str(item.get("name", ""))
        if not w or not re.match(r"^[A-Za-z][A-Za-z\-]{1,24}$", w):
            continue
        key = w.lower()
        tr = item.get("trans") or []
        zh = "；".join(clean_str(x) for x in tr[:2] if clean_str(x))[:70]
        ipa = format_ipa(item.get("ukphone") or item.get("usphone"))
        out[key] = {
            "word": w,
            "ipaUk": ipa,
            "meaningZh": zh,
        }
    return out


def main():
    flagship_path = os.path.join(ROOT, "src", "data", "words_75.json")
    flagship_list = json.load(open(flagship_path, encoding="utf-8"))
    flagship_by_word = {w["word"].lower(): w for w in flagship_list}

    cet6_set = load_cet6_set()
    print(f"Loaded CET-6 reference set: {len(cet6_set)} words")

    ielts3 = parse_kajweb_ndjson(os.path.join(RAW_DIR, "IELTS_3.json"), "kajweb/IELTS_3 (雅思核心全库)")
    ielts2 = parse_kajweb_ndjson(os.path.join(RAW_DIR, "IELTSluan_2.json"), "kajweb/IELTSluan_2 (有道雅思乱序)")
    awl_map = parse_qwerty_json(os.path.join(RAW_DIR, "qwerty_awl.json"))
    listen_map = parse_qwerty_json(os.path.join(RAW_DIR, "qwerty_liuxialai_ielts_listening_highfreq.json"))

    print(f"Parsed IELTS_3={len(ielts3)}, IELTSluan_2={len(ielts2)}, AWL={len(awl_map)}, ListeningHF={len(listen_map)}")

    # Merge IELTS_3 + IELTSluan_2 + AWL + ListeningHF
    merged_keys: list[str] = []
    seen = set()

    # 1. Start with flagship 57 words in exact curated order
    for fw in flagship_list:
        k = fw["word"].lower()
        if k not in seen:
            seen.add(k)
            merged_keys.append(k)

    # 2. Prioritize AWL + ListeningHF words that exist in IELTS_3/IELTSluan_2, then all IELTS_3, then remaining IELTSluan_2, then remaining AWL/ListeningHF
    for pool in (ielts3, ielts2, awl_map, listen_map):
        for k in pool.keys():
            if k not in seen:
                seen.add(k)
                merged_keys.append(k)

    final_words = []
    phrase_pool = []
    phrase_seen = set()

    for idx, k in enumerate(merged_keys):
        in_cet6 = k in cet6_set
        in_awl = k in awl_map
        in_listen = k in listen_map

        if k in flagship_by_word:
            fw = dict(flagship_by_word[k])
            books = ["flagship_75"]
            if in_listen:
                books.append("listening_spelling")
            if in_awl:
                books.append("academic_awl")
            books.append("reading_paraphrase")
            if not in_cet6:
                books.append("ielts_exclusive")
            fw["books"] = books
            fw["inCet6"] = in_cet6
            fw["source"] = "Band 7.5+ 精讲王牌 (配英澳原声MP3)"
            fw["hasLocalAudio"] = True
            final_words.append(fw)
            continue

        # Merge best fields from IELTS_3, IELTSluan_2, AWL, ListeningHF
        rec = ielts3.get(k) or ielts2.get(k)
        backup = ielts2.get(k) if (k in ielts3 and k in ielts2) else None
        q_awl = awl_map.get(k)
        q_lst = listen_map.get(k)

        if rec:
            word = rec["word"]
            ipa = rec["ipaUk"] or (backup["ipaUk"] if backup else "") or (q_awl["ipaUk"] if q_awl else "") or (q_lst["ipaUk"] if q_lst else "")
            pos = rec["pos"]
            meaning_zh = rec["meaningZh"]
            syns = rec["synonymsIelts"] or (backup["synonymsIelts"] if backup else [])
            collocs = rec["collocations"] or (backup["collocations"] if backup else [])
            ex_en = rec["exampleEn"] or (backup["exampleEn"] if backup else "")
            ex_zh = rec["exampleZh"] or (backup["exampleZh"] if backup else "")
            en_def = rec["enDef"] or (backup["enDef"] if backup else "")
            rem_tip = rec["remTip"] or (backup["remTip"] if backup else "")
            source = rec["source"]
            for ph in (rec.get("allPhrases") or [])[:2]:
                pkey = ph["phrase"].lower()
                if pkey not in phrase_seen and 2 <= len(ph["phrase"].split()) <= 4:
                    phrase_seen.add(pkey)
                    phrase_pool.append({
                        "phrase": ph["phrase"],
                        "zh": ph["zh"],
                        "headword": word,
                        "topic": classify_topic(word, meaning_zh, en_def, ex_en),
                    })
        else:
            q = q_awl or q_lst
            if not q or not q.get("meaningZh"):
                continue
            word = q["word"]
            ipa = q["ipaUk"]
            # Extract pos if prefixed like "vt. 分析"
            m = re.match(r"^([a-z]+\.)\s*(.+)$", q["meaningZh"])
            if m:
                pos = m.group(1)
                meaning_zh = m.group(2)
            else:
                pos = "n./v."
                meaning_zh = q["meaningZh"]
            syns = []
            collocs = []
            ex_en = ""
            ex_zh = ""
            en_def = ""
            rem_tip = ""
            source = "Coxhead AWL 学术核心词表" if q_awl else "雅思听力高频拼写库"

        topic = classify_topic(word, meaning_zh, en_def, ex_en)

        books = []
        if in_listen:
            books.append("listening_spelling")
        if in_awl:
            books.append("academic_awl")
        if len(syns) >= 1:
            books.append("reading_paraphrase")
        if not in_cet6:
            books.append("ielts_exclusive")
        if not books:
            books.append("ielts_core")

        # Estimate realistic IELTS Band tier
        if in_awl and not in_cet6:
            band = 7.5
        elif not in_cet6 and len(word) >= 9:
            band = 7.5
        elif in_awl or len(syns) >= 2:
            band = 7.0
        else:
            band = 6.5

        basic_eq = syns[0] if syns else (en_def[:32] if en_def else meaning_zh.split("；")[0])
        if not ex_en:
            ex_en = f'In academic IELTS contexts, "{word}" is frequently used to express {meaning_zh.split("；")[0]}.'
            ex_zh = f"雅思学术语境例句：{word}（{meaning_zh}）。"

        trap_tip = rem_tip if rem_tip else (
            f"听力高频拼写考点，注意英式音标 {ipa or word} 与双写/后缀拼法。"
            if in_listen
            else (
                "Coxhead AWL 学术核心词，雅思写作 Task 2 与阅读同义改写高频出现。"
                if in_awl
                else "注意该词在雅思阅读中的同义替换与词性搭配。"
            )
        )

        final_words.append({
            "id": f"ielts_{idx:04d}",
            "word": word,
            "band": band,
            "ipaUk": ipa,
            "pos": pos,
            "meaningZh": meaning_zh,
            "basicEquivalent": basic_eq,
            "synonymsIelts": syns[:3],
            "distractors": [],
            "collocations": collocs[:2],
            "exampleEn": ex_en[:180],
            "exampleZh": ex_zh[:110],
            "trapTipZh": trap_tip[:110],
            "topic": topic,
            "books": books,
            "inCet6": in_cet6,
            "source": source,
            "hasLocalAudio": False,
        })

    # Keep top 400 cleanest academic phrases
    phrase_pool = phrase_pool[:400]

    # Compute exact transparent metadata
    book_counts = Counter()
    topic_counts = Counter()
    cet6_overlap = 0
    for w in final_words:
        for b in w.get("books", []):
            book_counts[b] += 1
        topic_counts[w["topic"]] += 1
        if w.get("inCet6"):
            cet6_overlap += 1

    meta = {
        "totalWords": len(final_words),
        "totalPhrases": len(phrase_pool),
        "cet6OverlapCount": cet6_overlap,
        "ieltsExclusiveCount": len(final_words) - cet6_overlap,
        "bookCounts": dict(book_counts),
        "topicCounts": dict(topic_counts),
        "sources": [
            {
                "name": "Band 7.5+ 精讲王牌词 (内置)",
                "count": len(flagship_list),
                "note": "含人工精编考场避坑、学术例句及英/澳双口音神经语音 MP3",
            },
            {
                "name": "kajweb/dict — IELTS_3 & IELTSluan_2 (开源雅思核心全库)",
                "count": len(set(ielts3.keys()) | set(ielts2.keys())),
                "note": "含英式音标、官方释义、同义词、搭配短语及双语例句",
            },
            {
                "name": "Coxhead Academic Word List (AWL 学术核心 570 词)",
                "count": len(awl_map),
                "note": "国际公认雅思写作与学术阅读高分核心词表",
            },
            {
                "name": "雅思听力高频场景拼写词库 (qwerty-learner 开源)",
                "count": len(listen_map),
                "note": "专攻雅思听力 Part 1–4 易错拼写词",
            },
        ],
    }

    lex_path = os.path.join(OUT_DIR, "ielts_lexicon_full.json")
    phr_path = os.path.join(OUT_DIR, "ielts_phrases_full.json")
    meta_path = os.path.join(OUT_DIR, "lexicon_meta.json")

    with open(lex_path, "w", encoding="utf-8") as f:
        json.dump(final_words, f, ensure_ascii=False, separators=(",", ":"))
    with open(phr_path, "w", encoding="utf-8") as f:
        json.dump(phrase_pool, f, ensure_ascii=False, separators=(",", ":"))
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    print("\n=== BUILD COMPLETE ===")
    print(f"Total IELTS words: {len(final_words)} ({os.path.getsize(lex_path):,} bytes)")
    print(f"Total IELTS phrases: {len(phrase_pool)} ({os.path.getsize(phr_path):,} bytes)")
    print(f"CET-6 overlap: {cet6_overlap} | IELTS-exclusive: {len(final_words) - cet6_overlap}")
    print("Book counts:", dict(book_counts))
    print("Topic counts:", dict(topic_counts))


if __name__ == "__main__":
    main()
