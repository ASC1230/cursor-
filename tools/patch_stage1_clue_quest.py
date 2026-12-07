# -*- coding: utf-8 -*-
import json
import re
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
p = root / "assets/resources/config/stages.json"
d = json.loads(p.read_text(encoding="utf-8"))
s = d["stages"][0]
s["quests"] = [
    {"id": "q_clue", "type": "clue", "required": True, "count": 5, "desc": "收集五片线索碎片并拼图"},
    {"id": "q_castle", "type": "castle", "required": True, "count": 1, "desc": "守关击退波次与首领"},
]
s["rescueHeroIds"] = ["hero_dun", "hero_gugu", "hero_bengbeng"]
p.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
meta = (root / "assets/resources/config/stages.json.meta").read_text(encoding="utf-8")
uuid = re.search(r'"uuid": "([^"]+)"', meta).group(1)
payload = {"__type__": "cc.JsonAsset", "_name": "", "_objFlags": 0, "_native": "", "json": d}
for c in (root / "library").rglob(uuid + ".json"):
    c.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    print("lib", c)
print("ok", s["quests"])
