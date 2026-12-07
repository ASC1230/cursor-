# -*- coding: utf-8 -*-
import re
import shutil
import time
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
col = art / "游戏战斗页面/跑图收集物/雾灵谷"
hud = art / "游戏战斗页面/战斗界面/HUD控件_透明底"
battle = art / "游戏战斗页面/战斗界面"
castle_dir = battle / "守关关卡战斗页"
lib = root / "library"


def robust_copy(src: Path, dst: Path) -> bool:
    if not src.exists():
        print("MISS", src)
        return False
    try:
        shutil.copy2(src, dst)
        return True
    except OSError:
        tmp = dst.with_suffix(".tmp.png")
        shutil.copy2(src, tmp)
        for _ in range(6):
            try:
                if dst.exists():
                    dst.unlink()
                tmp.replace(dst)
                return True
            except OSError as e:
                print("retry", dst.name, e)
                time.sleep(0.4)
        # last resort: alternate registered path
        return False


def sync_lib(rel: str, src: Path) -> None:
    meta = res / (rel + ".meta")
    if not meta.exists():
        return
    uuid = re.search(r'"uuid": "([^"]+)"', meta.read_text(encoding="utf-8")).group(1)
    pngs = [c for c in lib.rglob(uuid + ".*") if c.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")]
    if not pngs:
        pngs = list(lib.rglob(f"{uuid}.png"))
    for d in pngs:
        try:
            shutil.copy2(src, d)
        except OSError:
            pass


copies = {
    "items/clues.png": col / "01_线索碎片/158_线索拼图_完整守关地图_v1.png",
    "heroes/dun.png": col / "02_队友头像/159_队友头像_盾卫少女_v1.png",
    "heroes/gugu.png": col / "02_队友头像/160_队友头像_药童少年_v1.png",
    "heroes/bengbeng.png": col / "02_队友头像/161_队友头像_弓手壮汉_v1.png",
    "items/herb.png": col / "03_材料/162_材料_草药束_v1.png",
    "items/ore.png": col / "03_材料/163_材料_灵石_v1.png",
    "items/wood.png": col / "03_材料/164_材料_机关匣_v1.png",
    "player/staffs.png": col / "04_装备/165_装备_法杖_v1.png",
    "pages/forge.png": col / "04_装备/166_装备_朴刀_v1.png",
    "pages/weapon.png": col / "04_装备/167_装备_长剑_v1.png",
    "ui/avatar.png": hud / "151_HUD控件_头像生命体力条组.png",
    "ui/settings.png": hud / "152_HUD控件_暂停按钮.png",
    "ui/task.png": hud / "153_HUD控件_任务按钮.png",
    "ui/bag.png": hud / "154_HUD控件_背包按钮.png",
    "ui/nav_map.png": hud / "155_HUD控件_罗盘地图指示器.png",
    "pages/totem.png": hud / "157_HUD控件_任务面板.png",
    "pages/eggs.png": hud / "158_HUD控件_背包面板.png",
    "pages/mount.png": hud / "156_HUD弹窗_暂停_独立弹窗.png",
    "pages/explore.png": battle / "143_战斗界面_探索主界面_折叠态_v6.png",
    "tiles/castle.png": castle_dir / "164_守关防御界面_幻雾迷津.png",
    "pages/skin.png": battle / "150_战斗界面_守关成功结算_v3.png",
    "pages/collection.png": battle / "149_战斗界面_守关失败弹窗_v3.png",
    "pages/spirit.png": battle / "147_战斗界面_解救完成提示_v1.png",
}

ok = 0
for rel, src in copies.items():
    dst = res / rel
    if robust_copy(src, dst):
        sync_lib(rel, src)
        ok += 1
        print("OK", rel)
    else:
        # clues locked → ui/load_full
        if rel.endswith("clues.png"):
            alt = "ui/load_full.png"
            if robust_copy(src, res / alt):
                sync_lib(alt, src)
                print("OK clues ->", alt)
        else:
            print("FAIL", rel)

print(f"done {ok}/{len(copies)}")
