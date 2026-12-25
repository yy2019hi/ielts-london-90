"""
Download authoritative open-source IELTS vocabulary dictionaries into scripts/raw_dict/.
Sources:
  1. kajweb/dict (Youdao IELTS shuffled & full decks: IELTSluan_2.zip, IELTS_3.zip)
  2. Kaiyiwing/qwerty-learner (IELTS Wang Lu listening & academic lists if available)
"""
import json
import os
import urllib.request
import urllib.error
import zipfile

RAW_DIR = os.path.join(os.path.dirname(__file__), "raw_dict")
os.makedirs(RAW_DIR, exist_ok=True)

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) IELTS-Lexicon-Builder/1.0"}


def fetch_bytes(url: str, timeout: int = 30) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def try_download(name: str, urls: list[str], extract_zip: bool = False) -> str | None:
    for url in urls:
        try:
            print(f"[TRY] {name} <- {url}")
            data = fetch_bytes(url, timeout=35)
            out_path = os.path.join(RAW_DIR, name)
            with open(out_path, "wb") as f:
                f.write(data)
            print(f"[OK]  Saved {name} ({len(data):,} bytes)")
            if extract_zip and name.endswith(".zip"):
                with zipfile.ZipFile(out_path, "r") as zf:
                    zf.extractall(RAW_DIR)
                    print(f"      Extracted: {zf.namelist()}")
            return out_path
        except Exception as exc:
            print(f"[ERR] {url} -> {exc}")
    return None


def main():
    # 1. Inspect kajweb/dict book directory via GitHub API to be 100% certain of filenames
    kajweb_ielts = []
    try:
        api_raw = fetch_bytes("https://api.github.com/repos/kajweb/dict/contents/book", timeout=20)
        entries = json.loads(api_raw.decode("utf-8"))
        for e in entries:
            nm = e.get("name", "")
            if "ielts" in nm.lower():
                kajweb_ielts.append((nm, e.get("download_url")))
        print("kajweb/dict IELTS files found:", [x[0] for x in kajweb_ielts])
    except Exception as exc:
        print("GitHub API kajweb check failed (using fallback URLs):", exc)

    if kajweb_ielts:
        for nm, dl in kajweb_ielts:
            if dl:
                try_download(nm, [dl], extract_zip=nm.endswith(".zip"))
    else:
        try_download(
            "IELTSluan_2.zip",
            [
                "https://raw.githubusercontent.com/kajweb/dict/master/book/IELTSluan_2.zip",
                "https://ghfast.top/https://raw.githubusercontent.com/kajweb/dict/master/book/IELTSluan_2.zip",
            ],
            extract_zip=True,
        )
        try_download(
            "IELTS_3.zip",
            [
                "https://raw.githubusercontent.com/kajweb/dict/master/book/IELTS_3.zip",
                "https://ghfast.top/https://raw.githubusercontent.com/kajweb/dict/master/book/IELTS_3.zip",
            ],
            extract_zip=True,
        )

    # 2. Check Kaiyiwing/qwerty-learner public/dicts for IELTS listening / Wang Lu / AWL dicts
    try:
        api_raw = fetch_bytes(
            "https://api.github.com/repos/Kaiyiwing/qwerty-learner/contents/public/dicts",
            timeout=20,
        )
        entries = json.loads(api_raw.decode("utf-8"))
        interesting = [
            e
            for e in entries
            if any(
                k in e.get("name", "").lower()
                for k in ("ielts", "wanglu", "awl", "listening")
            )
        ]
        print("qwerty-learner IELTS/AWL files:", [e["name"] for e in interesting])
        for e in interesting:
            nm = e["name"]
            dl = e.get("download_url")
            # Download up to 4 most authoritative compact JSONs (WangLu listening, AWL, IELTS_3_T, IELTS_2_T)
            low = nm.lower()
            if dl and any(
                k in low
                for k in (
                    "ielts_3_t.json",
                    "ielts_2_t.json",
                    "ieltswang",
                    "ielts_listening",
                    "awl",
                )
            ):
                try_download(f"qwerty_{nm}", [dl], extract_zip=False)
    except Exception as exc:
        print("qwerty-learner API check failed:", exc)

    print("\nFiles currently in scripts/raw_dict:")
    for fn in sorted(os.listdir(RAW_DIR)):
        p = os.path.join(RAW_DIR, fn)
        print(f"  - {fn}: {os.path.getsize(p):,} bytes")


if __name__ == "__main__":
    main()
