# -*- coding: utf-8 -*-
import re
import shutil
import time
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
lib = root / "library"


def robust_copy(src: Path, dst: Path) -> bool:
    if not src.exists():
        print("MISS", src)
        return False
    for attempt in range(6):
        try:
            shutil.copy2(src, dst)
            return True
        except OSError:
            time.sleep(0.35)
    return False


def sync_lib(rel: str, src: Path) -> None:
    meta = res / (rel + ".meta")
    if not meta.exists():
        print("no meta", rel)
        return
    uuid = re.search(r'"uuid": "([^"]+)"', meta.read_text(encoding="utf-8")).group(1)
    pngs = [c for c in lib.rglob(uuid + ".*") if c.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")]
    for d in pngs:
        try:
            shutil.copy2(src, d)
        except OSError:
            pass


stage = art / "首页/关卡确定稿件"
castle_dir = art / "游戏战斗页面/战斗界面/守关关卡战斗页"
spirit_dir = art / "精灵页面"

copies = {
    # 首页 7 关
    "islands/s1.png": stage / "01首页_幻雾迷津-确认稿.png",
    "islands/s2.png": stage / "03首页_紫电云崖-确定稿.png",
    "islands/s3.png": stage / "04首页_涟妖海湾-确定稿.png",
    "islands/s4.png": stage / "05首页_瘴雾沼泽-确定稿.png",
    "islands/s5.png": stage / "02首页_霜鹿冰原(冰)-确定稿.png",
    "islands/s6.png": stage / "06首页_幽冥洞窟-确定稿.png",
    "pages/home.png": stage / "07首页_旧日王殿-确定稿.png",
    "ui/home_bg.png": stage / "01首页_风吟九州-确认稿.png",
    # 精灵页
    "pages/spirit.png": spirit_dir / "64_精灵页面_风吟九州_精灵页_墨绿明艳版_定稿.png",
    "pages/eggs.png": spirit_dir / "65_精灵页面_风吟九州_精灵页_石牌灰棕版_定稿.png",
    # 守关
    "tiles/castle.png": castle_dir / "164_守关防御界面_幻雾迷津.png",
    "ui/castle_bg.png": castle_dir / "164_守关防御界面_幻雾迷津.png",
    # 精灵立绘
    "heroes/spirit_wind.png": spirit_dir / "97_主图_精灵_雾灵(风).png",
    "heroes/spirit_water.png": spirit_dir / "95_主图_精灵_涟妖(水).png",
    "heroes/spirit_wood.png": spirit_dir / "96_主图_精灵_苔痕小妖(木).png",
    "heroes/spirit_deer.png": spirit_dir / "98_主图_精灵_雾角鹿(王).png",
    "props/spirit_stand.png": spirit_dir / "63_素材_精灵台子.png",
}

ok = 0
for rel, src in copies.items():
    dst = res / rel
    if robust_copy(src, dst):
        sync_lib(rel, src)
        ok += 1
        print("OK", rel)
    else:
        print("FAIL", rel)
print(f"done {ok}/{len(copies)}")
