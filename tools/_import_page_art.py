# -*- coding: utf-8 -*-
from pathlib import Path
import shutil
import json

src = Path(r"D:\赚钱公式及总结、软件学习、设计学习、\个人游戏项目\风吟九州_远古魔法风格_页面优化")
dst = Path(r"E:\华为电脑\Cocos Creator项目\NewProject\assets\resources\art\pages")
dst.mkdir(parents=True, exist_ok=True)

rename = {
    "01_首页_远古魔法风格.png": "home.png",
    "02_战斗页_远古魔法风格.png": "explore.png",
    "03_商店页_远古魔法风格.png": "shop.png",
    "04_精灵页_远古魔法风格.png": "spirit.png",
    "05_龙蛋页_远古魔法风格.png": "eggs.png",
    "06_角色页_远古魔法风格.png": "role.png",
    "07_装备锻造页_远古魔法风格.png": "forge.png",
    "08_藏品页_远古魔法风格.png": "collection.png",
    "09_坐骑页_远古魔法风格.png": "mount.png",
    "10_武器页_远古魔法风格.png": "weapon.png",
    "11_图腾页_远古魔法风格.png": "totem.png",
    "12_皮肤页_远古魔法风格.png": "skin.png",
}
for old, new in rename.items():
    s = src / old
    if s.exists():
        shutil.copy2(s, dst / new)
        print("copied", new, s.stat().st_size)

stages = Path(r"E:\华为电脑\Cocos Creator项目\NewProject\assets\resources\config\stages.json")
data = json.loads(stages.read_text(encoding="utf-8"))
for s in data["stages"]:
    s["rewards"]["gems"] = 2 + s["index"]
    s["rewards"]["exp"] = 30 + s["index"] * 8
stages.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("stages rewards patched")

maps = Path(r"E:\华为电脑\Cocos Creator项目\NewProject\assets\resources\config\maps.json")
mdata = json.loads(maps.read_text(encoding="utf-8"))
extra = {
    "map_fog_valley": [
        {"id": "poi_treasure_chest", "type": "treasure", "name": "古木宝箱", "tile": [24, 32], "required": False, "payload": {"item": "treasure", "amount": 1}},
        {"id": "poi_herb", "type": "material", "name": "雾谷灵草", "tile": [14, 42], "required": False, "payload": {"item": "herb", "amount": 6}},
    ]
}
for m in mdata["maps"]:
    adds = extra.get(m["id"], [])
    ids = {p["id"] for p in m["pois"]}
    for p in adds:
        if p["id"] not in ids:
            m["pois"].append(p)
            print("poi", m["id"], p["id"])
maps.write_text(json.dumps(mdata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("maps patched")
