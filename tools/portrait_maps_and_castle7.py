# -*- coding: utf-8 -*-
"""方形跑图裁成 9:16 竖图，灌进五联槽；确认守关 7 格底板。"""
import re
import shutil
import time
from pathlib import Path

from PIL import Image

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
lib = root / "library"
out = root / "tools/_portrait_maps"
out.mkdir(parents=True, exist_ok=True)

TARGET_W, TARGET_H = 750, 1334  # 导出尺寸
SRC_RATIO = TARGET_W / TARGET_H  # 0.5622


def robust_copy(src: Path, dst: Path) -> bool:
    for _ in range(10):
        try:
            shutil.copy2(src, dst)
            return True
        except OSError:
            time.sleep(0.3)
    return False


def sync_lib(rel: str, src: Path) -> None:
    meta = res / (rel + ".meta")
    if not meta.exists():
        print("no meta", rel)
        return
    uuid = re.search(r'"uuid": "([^"]+)"', meta.read_text(encoding="utf-8")).group(1)
    for d in lib.rglob(uuid + ".*"):
        if d.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
            try:
                shutil.copy2(src, d)
            except OSError:
                pass


def to_portrait(src: Path, name: str) -> Path:
    """从方形地图取中间竖条（9:16），缩到 750×1334。"""
    im = Image.open(src).convert("RGB")
    w, h = im.size
    # 竖条宽 = h * 750/1334
    crop_w = int(round(h * SRC_RATIO))
    crop_w = min(crop_w, w)
    x0 = (w - crop_w) // 2
    cropped = im.crop((x0, 0, x0 + crop_w, h))
    final = cropped.resize((TARGET_W, TARGET_H), Image.Resampling.LANCZOS)
    path = out / f"{name}.png"
    final.save(path)
    print("portrait", name, im.size, "->", final.size, "crop_w", crop_w)
    return path


maps = {
    "tiles/grass.png": art / "游戏战斗页面/96_战斗地图_雾灵谷(水雾)_中央_v2.png",
    "tiles/fog.png": art / "游戏战斗页面/100_战斗地图_雾灵谷(水雾)_北_灵泉神像_v1.png",
    "props/keep.png": art / "游戏战斗页面/97_战斗地图_雾灵谷(水雾)_东_山林堡垒_v1.png",
    "tiles/water.png": art / "游戏战斗页面/99_战斗地图_雾灵谷(水雾)_南_高瀑水潭_v1.png",
    "props/gate.png": art / "游戏战斗页面/98_战斗地图_雾灵谷(水雾)_西_农家菜园_v1.png",
}

for rel, src in maps.items():
    if not src.exists():
        print("MISS", src)
        continue
    p = to_portrait(src, Path(rel).stem)
    if robust_copy(p, res / rel):
        sync_lib(rel, p)
        print("OK", rel)
    else:
        print("FAIL", rel)

# 守关 7 格空场底板
castle = art / "游戏战斗页面/战斗界面/守关关卡战斗页/164_守关防御界面_幻雾迷津_底板占位_v2.png"
if castle.exists():
    if robust_copy(castle, res / "tiles/castle.png"):
        sync_lib("tiles/castle.png", castle)
        print("OK castle 7-slot", Image.open(castle).size)
else:
    print("MISS castle")

# 探索参考整页（仅作对照资源，跑图仍用五联竖图+浮层 HUD）
ex = art / "游戏战斗页面/战斗界面/143_战斗界面_探索主界面_折叠态_v6.png"
if ex.exists():
    robust_copy(ex, res / "pages/explore.png")
    sync_lib("pages/explore.png", ex)
    print("OK explore ref")
