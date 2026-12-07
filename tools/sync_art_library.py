# -*- coding: utf-8 -*-
import re
import shutil
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
assets = [
    "assets/resources/art/islands/s1.png",
    "assets/resources/art/islands/s2.png",
    "assets/resources/art/islands/s3.png",
    "assets/resources/art/islands/s4.png",
    "assets/resources/art/islands/s5.png",
    "assets/resources/art/islands/s6.png",
    "assets/resources/art/pages/home.png",
    "assets/resources/art/tiles/grass.png",
    "assets/resources/art/tiles/fog.png",
    "assets/resources/art/tiles/water.png",
    "assets/resources/art/props/keep.png",
    "assets/resources/art/props/gate.png",
]
lib = root / "library"
for rel in assets:
    meta = root / (rel + ".meta")
    if not meta.exists():
        print("no meta", rel)
        continue
    uuid = re.search(r'"uuid": "([^"]+)"', meta.read_text(encoding="utf-8")).group(1)
    src = root / rel
    cands = list(lib.rglob(uuid + ".*"))
    pngs = [c for c in cands if c.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")]
    if not pngs:
        pngs = list(lib.rglob(f"{uuid}.png"))
    if pngs:
        for d in pngs:
            shutil.copy2(src, d)
            print("synced", rel, "->", d.relative_to(root))
    else:
        print("NO LIB", rel, uuid)
