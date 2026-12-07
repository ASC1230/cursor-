# -*- coding: utf-8 -*-
"""Spirit art into already-registered paths (avoids new-asset import delay)."""
import re
import shutil
import time
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
lib = root / "library"
spirit = art / "精灵页面"

pairs = {
    "heroes/tuantuan.png": spirit / "97_主图_精灵_雾灵(风).png",
    "heroes/wengweng.png": spirit / "95_主图_精灵_涟妖(水).png",
    "heroes/dada.png": spirit / "96_主图_精灵_苔痕小妖(木).png",
    "props/totem.png": spirit / "98_主图_精灵_雾角鹿(王).png",
}

for rel, src in pairs.items():
    dst = res / rel
    for _ in range(6):
        try:
            shutil.copy2(src, dst)
            break
        except OSError:
            time.sleep(0.3)
    meta = res / (rel + ".meta")
    uuid = re.search(r'"uuid": "([^"]+)"', meta.read_text(encoding="utf-8")).group(1)
    for d in lib.rglob(uuid + ".png"):
        try:
            shutil.copy2(src, d)
        except OSError:
            pass
    print("OK", rel)
