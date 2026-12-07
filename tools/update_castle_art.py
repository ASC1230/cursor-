# -*- coding: utf-8 -*-
"""Overwrite already-registered art slots with new source images, and sync library copies."""
import re
import shutil
import time
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
lib = root / "library"

castle = art / "游戏战斗页面/战斗界面/守关关卡战斗页"


def robust_copy(src: Path, dst: Path) -> bool:
    if not src.exists():
        print("MISS", src)
        return False
    for _ in range(8):
        try:
            shutil.copy2(src, dst)
            return True
        except OSError:
            time.sleep(0.4)
    return False


def sync_lib(rel: str, src: Path) -> None:
    meta = res / (rel + ".meta")
    if not meta.exists():
        print("  no meta", rel)
        return
    uuid = re.search(r'"uuid": "([^"]+)"', meta.read_text(encoding="utf-8")).group(1)
    for d in lib.rglob(uuid + ".*"):
        if d.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
            try:
                shutil.copy2(src, d)
            except OSError:
                pass


pairs = {
    "tiles/castle.png": castle / "164_守关防御界面_幻雾迷津_底板占位_v2.png",
    "ui/castle_bg.png": castle / "164_守关防御界面_幻雾迷津_底板占位_v2.png",
}

for rel, src in pairs.items():
    if robust_copy(src, res / rel):
        sync_lib(rel, src)
        print("OK", rel)
    else:
        print("FAIL", rel)
