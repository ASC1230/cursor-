# -*- coding: utf-8 -*-
"""Rewrite home UI overlay (remove baked text), stage names, and result buttons."""
import json
import re
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
p = root / "assets/resources/config/stages.json"
d = json.loads(p.read_text(encoding="utf-8"))
d["stages"][0]["name"] = "幻雾迷津"
d["stages"][0]["style"] = "山谷风小"
d["stages"][1]["name"] = "紫电云崖"
p.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
uuid = re.search(r'"uuid": "([^"]+)"', (root / "assets/resources/config/stages.json.meta").read_text(encoding="utf-8")).group(1)
payload = {"__type__": "cc.JsonAsset", "_name": "", "_objFlags": 0, "_native": "", "json": d}
for c in (root / "library").rglob(uuid + ".json"):
    c.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
print("stage1 ->", d["stages"][0]["name"])
