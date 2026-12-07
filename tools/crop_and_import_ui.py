# -*- coding: utf-8 -*-
"""清场守关底图 + 矩形裁切独立 UI，灌进已注册槽位。"""
import re
import shutil
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
art = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\art")
res = root / "assets/resources/art"
lib = root / "library"
out = root / "tools/_ui_crops"
out.mkdir(parents=True, exist_ok=True)

castle_dir = art / "游戏战斗页面/战斗界面/守关关卡战斗页"
hud_dir = art / "游戏战斗页面/战斗界面/HUD控件_透明底"
battle_ui = art / "游戏战斗页面/战斗界面"

fog_ui = Image.open(castle_dir / "164_守关防御界面_幻雾迷津_底板占位_v2.png").convert("RGBA")
fog_base = Image.open(castle_dir / "164_守关防御界面_幻雾迷津.png").convert("RGBA")
W, H = fog_ui.size  # 1152 x 2048


def robust_copy(src: Path, dst: Path) -> bool:
    for _ in range(8):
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
    for d in lib.rglob(uuid + ".*"):
        if d.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
            try:
                shutil.copy2(src, d)
            except OSError:
                pass


def crop_rgba(im: Image.Image, box, name: str, pad=2) -> Path:
    x0, y0, x1, y1 = box
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(W, x1 + pad)
    y1 = min(H, y1 + pad)
    piece = im.crop((x0, y0, x1, y1)).convert("RGBA")
    path = out / f"{name}.png"
    piece.save(path)
    print("crop", name, piece.size)
    return path


def erase_rects(im: Image.Image, rects, blur=18) -> Image.Image:
    """用周边像素模糊填补，抹掉烘焙 UI。"""
    arr = np.asarray(im).copy()
    for x0, y0, x1, y1 in rects:
        # 取环带采样
        band = 28
        xa0, ya0 = max(0, x0 - band), max(0, y0 - band)
        xa1, ya1 = min(W, x1 + band), min(H, y1 + band)
        patch = im.crop((xa0, ya0, xa1, ya1)).filter(ImageFilter.GaussianBlur(blur))
        # 再取中心附近偏下/偏上的色填
        fill = patch.resize((x1 - x0, y1 - y0), Image.Resampling.BILINEAR)
        arr[y0:y1, x0:x1] = np.asarray(fill)
    return Image.fromarray(arr)


# ---- 独立 UI 裁切（设计稿 1152×2048 像素框）----
# 按效果图热区估算，保证浮层与中间按钮同视觉量级
boxes = {
    "title_sign": (340, 8, 812, 128),
    "wave_pill": (400, 118, 752, 178),
    "pause_btn": (18, 148, 150, 290),
    "stats_btn": (18, 300, 150, 440),
    "avatar_sq": (990, 155, 1140, 310),
    "horn": (20, 1540, 210, 1755),
    "drum": (940, 1535, 1135, 1755),
    "enhance": (185, 1745, 480, 1895),
    "summon": (670, 1745, 970, 1895),
    "defend_bar": (30, 1880, 1120, 1995),
}
made = {k: crop_rgba(fog_ui, box, k) for k, box in boxes.items()}

# ---- 清场底图：抹掉顶部 HUD + 底部按钮条 ----
erase = [
    (300, 0, 860, 190),  # 标题+波次
    (0, 120, 180, 460),  # 暂停/统
    (960, 120, 1152, 340),  # 头像
    (0, 1520, 250, 1780),  # 号角
    (900, 1510, 1152, 1780),  # 擂鼓
    (150, 1720, 1000, 1910),  # 强化/召唤
    (0, 1860, 1152, 2048),  # 防守点条
]
clean = erase_rects(fog_base, erase, blur=22)
clean_path = out / "castle_clean_fog.png"
clean.convert("RGB").save(clean_path)
print("clean fog", clean.size)

# 紫电云崖：有则清场，无则用雾谷
purple_src = castle_dir / "159_守关防御界面_紫电云崖_底板占位_v4.png"
if not purple_src.exists():
    purple_src = castle_dir / "159_守关防御界面_紫电云崖.png"
purple = Image.open(purple_src).convert("RGBA")
purple_clean = erase_rects(purple, erase, blur=22)
purple_path = out / "castle_clean_purple.png"
purple_clean.convert("RGB").save(purple_path)
print("clean purple", purple.size)

# ---- 灌槽 ----
# 跑图五联图源（勿被守关图覆盖）
fog_maps = {
    "tiles/grass.png": art / "游戏战斗页面/96_战斗地图_雾灵谷(水雾)_中央_v2.png",
    "tiles/fog.png": art / "游戏战斗页面/100_战斗地图_雾灵谷(水雾)_北_灵泉神像_v1.png",
    "props/keep.png": art / "游戏战斗页面/97_战斗地图_雾灵谷(水雾)_东_山林堡垒_v1.png",
    "tiles/water.png": art / "游戏战斗页面/99_战斗地图_雾灵谷(水雾)_南_高瀑水潭_v1.png",
    "props/gate.png": art / "游戏战斗页面/98_战斗地图_雾灵谷(水雾)_西_农家菜园_v1.png",
}

pairs = {
    # 空场背景
    "tiles/castle.png": clean_path,
    "ui/castle_bg.png": clean_path,
    "pages/shop.png": purple_path,  # 紫电云崖空场
    # 浮层 UI
    "ui/load_full.png": made["title_sign"],
    "tiles/nest.png": made["wave_pill"],
    "ui/load_empty.png": made["stats_btn"],
    "ui/load_half.png": made["avatar_sq"],
    "props/spirit_stand.png": made["horn"],
    "stages/s1.png": made["drum"],
    "stages/s2.png": made["enhance"],
    "stages/s3.png": made["summon"],
    "stages/s4.png": made["defend_bar"],
    "stages/s5.png": made["pause_btn"],
    # 跑图 HUD / 面板（独立控件，勿用整页效果图）
    "ui/avatar.png": hud_dir / "151_HUD控件_头像生命体力条组.png",
    "ui/settings.png": hud_dir / "152_HUD控件_暂停按钮.png",
    "ui/task.png": hud_dir / "153_HUD控件_任务按钮.png",
    "ui/bag.png": hud_dir / "154_HUD控件_背包按钮.png",
    "ui/nav_map.png": hud_dir / "155_HUD控件_罗盘地图指示器.png",
    "pages/totem.png": hud_dir / "157_HUD控件_任务面板.png",
    "pages/eggs.png": hud_dir / "158_HUD控件_背包面板.png",
    "pages/mount.png": battle_ui / "144_战斗界面_暂停弹窗_v2.png",
    "props/windmill.png": battle_ui / "147_战斗界面_解救完成提示_v1.png",
}
pairs.update(fog_maps)

ok = 0
for rel, src in pairs.items():
    src = Path(src)
    if not src.exists():
        print("MISS", rel, src)
        continue
    if robust_copy(src, res / rel):
        sync_lib(rel, src)
        ok += 1
        print("OK", rel, "<-", src.name, Image.open(src).size)
    else:
        print("FAIL", rel)
print("done", ok, "/", len(pairs))
