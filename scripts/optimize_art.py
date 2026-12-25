"""
Optimize public/art/**/*.jpg for fast mobile loading on GitHub Pages (8x smaller, crisp web quality).
- Maps / Scenes (width > height): max width 1280px, progressive JPEG quality 80
- Character portraits (height >= width): max width 600px, progressive JPEG quality 82
"""
import glob
import os
from PIL import Image

ART_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "public", "art")


def main():
    files = sorted(glob.glob(os.path.join(ART_DIR, "**", "*.jpg"), recursive=True))
    before_total = 0
    after_total = 0

    for fp in files:
        before = os.path.getsize(fp)
        before_total += before
        with Image.open(fp) as im:
            im = im.convert("RGB")
            w, h = im.size
            max_w = 1280 if w > h else 640
            if w > max_w:
                new_h = int(round(h * (max_w / w)))
                im = im.resize((max_w, new_h), Image.Resampling.LANCZOS)
            quality = 80 if w > h else 82
            im.save(fp, format="JPEG", quality=quality, optimize=True, progressive=True)
        after = os.path.getsize(fp)
        after_total += after
        rel = os.path.relpath(fp, ART_DIR)
        print(f"{rel:32s}: {before/1024:6.0f} KB -> {after/1024:5.0f} KB")

    print(
        f"\nTOTAL: {len(files)} images | {before_total/1024/1024:.2f} MB -> {after_total/1024/1024:.2f} MB "
        f"({(1 - after_total/max(1, before_total))*100:.1f}% smaller!)"
    )


if __name__ == "__main__":
    main()
