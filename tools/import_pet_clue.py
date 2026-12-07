# -*- coding: utf-8 -*-
"""灵宠页、线索页灌入闲置槽。"""
import re
import shutil
import time
from pathlib import Path

from PIL import Image

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
lib = root / "library"


def put(rel: str, src: Path) -> None:
    src = Path(src)
    if not src.exists():
        print("MISS", src)
        return
    for _ in range(10):
        try:
            shutil.copy2(src, res / rel)
            break
        except OSError:
            time.sleep(0.3)
    else:
        print("FAIL", rel)
        return
    meta = res / (rel + ".meta")
    uuid = re.search(r'"uuid": "([^"]+)"', meta.read_text(encoding="utf-8")).group(1)
    for d in lib.rglob(uuid + ".*"):
        if d.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
            try:
                shutil.copy2(src, d)
            except OSError:
                pass
    print("OK", rel, Image.open(src).size)


put("ui/nav_shop.png", art / "灵宠页面/183_灵宠页面_风吟九州_灵宠页_v1.png")
put("player/child.png", art / "线索页面/182_线索页面_风吟九州_线索页_v1.png")
