# -*- coding: utf-8 -*-
"""回填菜单页 + 闲置槽导入结算/弹层/守关空场（不覆盖菜单槽）。"""
import re
import shutil
import time
from pathlib import Path

from PIL import Image

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
lib = root / "library"
battle = art / "游戏战斗页面/战斗界面"
hud = battle / "HUD控件_透明底"
castle_dir = battle / "守关关卡战斗页"
collect = art / "游戏战斗页面/跑图收集物/雾灵谷"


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


def put(rel: str, src: Path) -> None:
    src = Path(src)
    if not src.exists():
        print("MISS", rel, src)
        return
    if robust_copy(src, res / rel):
        sync_lib(rel, src)
        print("OK", rel, "<-", src.name, Image.open(src).size)
    else:
        print("FAIL", rel)


# ---- 菜单整页回填 ----
pages = {
    "pages/shop.png": art / "商店页面/73_商店页面_风吟九州_商店页_石头手绘版_v4.png",
    "pages/role.png": art / "角色页面/131_角色页面_天空净化更蓝_v21.png",
    "pages/eggs.png": art / "龙蛋页面/87_龙蛋页面_风吟九州_坐骑孵化页_灵泉生命风_定稿.png",
    "pages/weapon.png": art / "武器页面/176_武器页面_风吟九州_武器页_v1.png",
    "pages/totem.png": art / "图腾页面/177_图腾页面_风吟九州_图腾页_v1.png",
    "pages/collection.png": art / "藏品页面/178_藏品页面_风吟九州_藏品页_v1.png",
    "pages/mount.png": art / "坐骑页面/179_坐骑页面_风吟九州_坐骑页_v1.png",
    "pages/forge.png": art / "材料页面/180_材料页面_风吟九州_材料页_v1.png",
    "pages/skin.png": art / "皮肤页面/181_皮肤页面_风吟九州_皮肤页_v1.png",
    "pages/spirit.png": art / "精灵页面/64_精灵页面_风吟九州_精灵页_墨绿明艳版_定稿.png",
    "pages/explore.png": battle / "143_战斗界面_探索主界面_折叠态_v6.png",
}

# ---- 闲置槽：结算 / 弹层 / 装备 ----
spares = {
    "stages/s6.png": battle / "150_战斗界面_守关成功结算_v3.png",
    "tiles/gate.png": battle / "149_战斗界面_守关失败弹窗_v3.png",
    "ui/btn_explore.png": battle / "144_战斗界面_暂停弹窗_v2.png",
    "ui/nav_role.png": hud / "157_HUD控件_任务面板.png",
    "ui/nav_spirit.png": hud / "158_HUD控件_背包面板.png",
    "ui/gold.png": collect / "04_装备/166_装备_朴刀_v1.png",
    "ui/gem.png": collect / "04_装备/167_装备_长剑_v1.png",
}

# ---- 守关：幻雾空场（图3）→ tiles/castle；紫电单独放 castle_bg ----
# 用底板占位 v2 作「空场含 UI」整页，或用无单位空场 + 浮层。图3 是含 UI 空场 → 用 v2 作底也可。
# 计划：空场无单位图 164 + 浮层 HUD。清场后的 tiles/castle 已有；再导入标准 164 空场。
fog_empty = castle_dir / "164_守关防御界面_幻雾迷津.png"
# 若用户图3是带 UI 的初始空场，优先用底板占位 v2 作为「初始入图」整页底，浮层可叠透明热区。
fog_plate = castle_dir / "164_守关防御界面_幻雾迷津_底板占位_v2.png"
purple = castle_dir / "159_守关防御界面_紫电云崖.png"
if not purple.exists():
    purple = list(castle_dir.glob("159*紫电*"))[0]

castle = {
    "tiles/castle.png": fog_plate if fog_plate.exists() else fog_empty,
    "ui/castle_bg.png": purple,
}

# ---- HUD 控件保持透明底 ----
hud_keep = {
    "ui/avatar.png": hud / "151_HUD控件_头像生命体力条组.png",
    "ui/settings.png": hud / "152_HUD控件_暂停按钮.png",
    "ui/task.png": hud / "153_HUD控件_任务按钮.png",
    "ui/bag.png": hud / "154_HUD控件_背包按钮.png",
    "ui/nav_map.png": hud / "155_HUD控件_罗盘地图指示器.png",
}

# 雾灵谷五联图
fog_maps = {
    "tiles/grass.png": art / "游戏战斗页面/96_战斗地图_雾灵谷(水雾)_中央_v2.png",
    "tiles/fog.png": art / "游戏战斗页面/100_战斗地图_雾灵谷(水雾)_北_灵泉神像_v1.png",
    "props/keep.png": art / "游戏战斗页面/97_战斗地图_雾灵谷(水雾)_东_山林堡垒_v1.png",
    "tiles/water.png": art / "游戏战斗页面/99_战斗地图_雾灵谷(水雾)_南_高瀑水潭_v1.png",
    "props/gate.png": art / "游戏战斗页面/98_战斗地图_雾灵谷(水雾)_西_农家菜园_v1.png",
}

all_pairs = {}
all_pairs.update(pages)
all_pairs.update(spares)
all_pairs.update(castle)
all_pairs.update(hud_keep)
all_pairs.update(fog_maps)

for rel, src in all_pairs.items():
    put(rel, src)

print("total", len(all_pairs))
