# -*- coding: utf-8 -*-
"""恢复方形跑图大地图（不要裁成竖条）。预览框仍是 750×1334，只显示窗口。"""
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
    ok = False
    for _ in range(10):
        try:
            shutil.copy2(src, res / rel)
            ok = True
            break
        except OSError:
            time.sleep(0.3)
    if not ok:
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


maps = {
    "tiles/grass.png": art / "游戏战斗页面/96_战斗地图_雾灵谷(水雾)_中央_v2.png",
    "tiles/fog.png": art / "游戏战斗页面/100_战斗地图_雾灵谷(水雾)_北_灵泉神像_v1.png",
    "props/keep.png": art / "游戏战斗页面/97_战斗地图_雾灵谷(水雾)_东_山林堡垒_v1.png",
    "tiles/water.png": art / "游戏战斗页面/99_战斗地图_雾灵谷(水雾)_南_高瀑水潭_v1.png",
    "props/gate.png": art / "游戏战斗页面/98_战斗地图_雾灵谷(水雾)_西_农家菜园_v1.png",
}
for rel, src in maps.items():
    put(rel, src)

castle = art / "游戏战斗页面/战斗界面/守关关卡战斗页/164_守关防御界面_幻雾迷津_底板占位_v2.png"
if castle.exists():
    put("tiles/castle.png", castle)
