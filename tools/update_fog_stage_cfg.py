# -*- coding: utf-8 -*-
import json
import re
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
stages_path = root / "assets/resources/config/stages.json"
maps_path = root / "assets/resources/config/maps.json"
heroes_path = root / "assets/resources/config/heroes.json"
stages = json.loads(stages_path.read_text(encoding="utf-8"))

# Keep original ids for waves/maps compatibility; append stage_07
names = [
    ("stage_01_fog_valley", "雾灵谷", "山谷风小", "map_fog_valley"),
    ("stage_02_wind_corridor", "紫电云崖", "雷雨双峰", "map_wind_corridor"),
    ("stage_03_spore_woods", "涟妖海湾", "潮光浅滩", "map_spore_woods"),
    ("stage_04_dark_canyon", "瘴雾沼泽", "紫菌毒境", "map_dark_canyon"),
    ("stage_05_ruin_gate", "霜鹿冰原", "雪境灵鹿", "map_ruin_gate"),
    ("stage_06_pupil_nest", "幽冥洞窟", "暗境幽墟", "map_pupil_nest"),
    ("stage_07_old_palace", "旧日王殿", "血色魔境", "map_old_palace"),
]

templates = stages["stages"]
# ensure we have at least 6 templates
while len(templates) < 6:
    templates.append(json.loads(json.dumps(templates[-1])))

new_stages = []
for i, (sid, name, style, map_id) in enumerate(names):
    src = json.loads(json.dumps(templates[min(i, len(templates) - 1)]))
    src["id"] = sid
    src["index"] = i + 1
    src["name"] = name
    src["style"] = style
    src["mapId"] = map_id
    if i == 0:
        src["unlock"] = {"type": "start"}
        src["rescueHeroIds"] = [
            "hero_tuantuan",
            "hero_dun",
            "hero_gugu",
            "hero_bengbeng",
            "hero_wengweng",
            "hero_dada",
        ]
        src["quests"] = [
            {"id": "q_rescue", "type": "rescue", "required": True, "count": 6, "desc": "解救全部六个同伴"},
            {"id": "q_castle", "type": "castle", "required": True, "count": 1, "desc": "守备北门古关"},
        ]
        src["clueId"] = "clue_01"
        src["castleHp"] = 100
        src["castleEncounterId"] = "enc_castle_s1"
        src["bossEncounterId"] = "enc_boss_s1"
        src["rewards"] = {
            "wood": 24,
            "ore": 16,
            "herb": 8,
            "gold": 90,
            "clueId": "clue_01",
            "gems": 3,
            "exp": 38,
        }
    else:
        src["unlock"] = {"type": "stageClear", "stageId": names[i - 1][0]}
        clue_n = min(i + 1, 6)
        src["clueId"] = f"clue_0{clue_n}"
        if "rewards" in src:
            src["rewards"]["clueId"] = src["clueId"]
        # ensure encounter ids exist-ish
        if i == 6:
            src["castleEncounterId"] = templates[-1].get("castleEncounterId", "enc_castle_s6")
            src["bossEncounterId"] = templates[-1].get("bossEncounterId", "enc_boss_s6")
            src["bossId"] = templates[-1].get("bossId", "enemy_pupil_wing")
    new_stages.append(src)

stages["stages"] = new_stages
stages_path.write_text(json.dumps(stages, ensure_ascii=False, indent=2), encoding="utf-8")
print("stages", [s["name"] for s in new_stages])

maps = json.loads(maps_path.read_text(encoding="utf-8"))
fv = next(m for m in maps["maps"] if m["id"] == "map_fog_valley")
pois = [p for p in fv["pois"] if p["type"] != "rescue"]
rescues = [
    ("poi_rescue_tuantuan", "团团", "hero_tuantuan", [16, 28]),
    ("poi_rescue_dun", "敦", "hero_dun", [8, 36]),
    ("poi_rescue_gugu", "咕咕", "hero_gugu", [30, 34]),
    ("poi_rescue_bengbeng", "蹦蹦", "hero_bengbeng", [12, 18]),
    ("poi_rescue_wengweng", "嗡嗡", "hero_wengweng", [28, 16]),
    ("poi_rescue_dada", "达达", "hero_dada", [20, 40]),
]
for rid, name, hid, tile in rescues:
    pois.append(
        {
            "id": rid,
            "type": "rescue",
            "name": f"倒下的{name}",
            "tile": tile,
            "required": True,
            "payload": {"heroId": hid},
        }
    )
# keep route nodes valid: ensure rescue ids referenced exist
fv["pois"] = pois
fv["name"] = "雾灵谷"
fv["stageId"] = "stage_01_fog_valley"

id_map = {
    "map_fog_valley": "stage_01_fog_valley",
    "map_wind_corridor": "stage_02_wind_corridor",
    "map_spore_woods": "stage_03_spore_woods",
    "map_dark_canyon": "stage_04_dark_canyon",
    "map_ruin_gate": "stage_05_ruin_gate",
    "map_pupil_nest": "stage_06_pupil_nest",
}
for m in maps["maps"]:
    if m["id"] in id_map:
        m["stageId"] = id_map[m["id"]]

if not any(m["id"] == "map_old_palace" for m in maps["maps"]):
    last = json.loads(json.dumps(maps["maps"][-1]))
    last["id"] = "map_old_palace"
    last["stageId"] = "stage_07_old_palace"
    last["name"] = "旧日王殿"
    maps["maps"].append(last)

maps_path.write_text(json.dumps(maps, ensure_ascii=False, indent=2), encoding="utf-8")
print("maps fog rescues", sum(1 for p in fv["pois"] if p["type"] == "rescue"))

heroes = json.loads(heroes_path.read_text(encoding="utf-8"))
heroes["rosterCap"] = 6
heroes_path.write_text(json.dumps(heroes, ensure_ascii=False, indent=2), encoding="utf-8")


def write_lib(uuid: str, data: dict) -> None:
    lib = root / "library"
    payload = {"__type__": "cc.JsonAsset", "_name": "", "_objFlags": 0, "_native": "", "json": data}
    text = json.dumps(payload, ensure_ascii=False)
    candidates = list(lib.rglob(f"{uuid}.json"))
    if candidates:
        for c in candidates:
            c.write_text(text, encoding="utf-8")
            print("wrote", c)
    else:
        folder = lib / uuid[:2]
        folder.mkdir(exist_ok=True)
        p = folder / f"{uuid}.json"
        p.write_text(text, encoding="utf-8")
        print("created", p)


def uuid_of(meta_path: Path) -> str:
    return re.search(r'"uuid": "([^"]+)"', meta_path.read_text(encoding="utf-8")).group(1)


write_lib(uuid_of(root / "assets/resources/config/stages.json.meta"), stages)
write_lib(uuid_of(root / "assets/resources/config/maps.json.meta"), maps)
write_lib(uuid_of(root / "assets/resources/config/heroes.json.meta"), heroes)
print("done")
