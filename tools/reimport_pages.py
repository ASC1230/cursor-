# -*- coding: utf-8 -*-
"""Copy source art into already-registered resource slots and sync library"""
import re
import shutil
import time
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
lib = root / "library"

battle_ui = art / "游戏战斗页面/战斗界面"
castle_dir = battle_ui / "守关关卡战斗页"
hud_dir = battle_ui / "HUD控件_透明底"
run_dir = art / "游戏战斗页面/跑图收集物/雾灵谷"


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
    # 守关页（底板占位 v2：包含标题木牌 / 波次 pill / 暂停 / 统 / 头像 / 9格 / 强化 / 召唤 / 防守点）
    "tiles/castle.png": castle_dir / "164_守关防御界面_幻雾迷津_底板占位_v2.png",
    "ui/castle_bg.png": castle_dir / "164_守关防御界面_幻雾迷津_底板占位_v2.png",
    # 探索页整页（含 HUD 折叠态）
    "pages/explore.png": battle_ui / "143_战斗界面_探索主界面_折叠态_v6.png",
    # 暂停弹窗 / 任务面板 / 背包面板 / 解救提示
    "pages/mount.png": battle_ui / "144_战斗界面_暂停弹窗_v2.png",
    "pages/totem.png": battle_ui / "145_战斗界面_任务面板展开_v3.png",
    "pages/eggs.png": battle_ui / "146_战斗界面_背包面板展开_v3.png",
    # 守关成功 / 失败
    "pages/skin.png": battle_ui / "150_战斗界面_守关成功结算_v3.png",
    "pages/collection.png": battle_ui / "149_战斗界面_守关失败弹窗_v3.png",
}

ok = 0
for rel, src in pairs.items():
    if robust_copy(src, res / rel):
        sync_lib(rel, src)
        ok += 1
        print("OK", rel, "<-", src.name)
    else:
        print("FAIL", rel)
print("done", ok, "/", len(pairs))
